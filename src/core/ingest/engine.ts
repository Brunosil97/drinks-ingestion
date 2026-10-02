import type { ServiceClient } from "../../db/client.js";
import type { DrinksProvider, ProviderVenue } from "../../providers/types.js";
import type { CanonicalDrink, PlaceCandidate } from "../match/index.js";
import { buildCatalogueIndex, matchDrink, matchVenue } from "../match/index.js";
import {
  inferServingSizeMl,
  inferServingType,
  extractAbv,
} from "../normalize/index.js";
import {
  finishJob,
  persistVenueBatch,
  prepareDrinks,
  startJob,
  upsertProviderVenue,
  type JobCounters,
} from "../persist/index.js";

export interface IngestOptions {
  /** Cap venues processed (for smoke runs). Undefined = all. */
  limit?: number;
  /** When true, do everything except write (dry run). */
  dryRun?: boolean;
  /** Simple logger; defaults to console. */
  log?: (msg: string) => void;
}

/**
 * Provider-agnostic ingestion. For each venue: upsert its identity, forward-match
 * to a PubMates place, then for each drink normalise → match to canonical →
 * persist current fact + price history. Queues uncertain matches for review.
 */
export async function ingestProvider(
  db: ServiceClient,
  provider: DrinksProvider,
  opts: IngestOptions = {}
): Promise<JobCounters & { jobId: string; venuesProcessed: number }> {
  const log = opts.log ?? ((m: string) => console.log(m));
  const counters: JobCounters = { itemsFound: 0, itemsCreated: 0, itemsUpdated: 0 };

  const jobId = opts.dryRun ? "dry-run" : await startJob(db, provider.name);
  let venuesProcessed = 0;
  let venuesFailed = 0;

  try {
    const catalogue = await loadCatalogue(db);
    // Normalise the catalogue ONCE per run. matchDrink compares every incoming
    // drink against the whole catalogue, so deriving normalised names/brands/
    // aliases/trigrams inside it meant redoing that work ~117k times.
    const catalogueIndex = buildCatalogueIndex(catalogue);
    // id -> category, built once per run so pint-normalisation can gate on the
    // matched drink's category without another lookup per drink.
    const categoryById = new Map(catalogue.map((d) => [d.id, d.category]));
    const venues = await provider.listVenues();
    const slice = opts.limit ? venues.slice(0, opts.limit) : venues;
    log(`[${provider.name}] ${venues.length} venues (processing ${slice.length})`);

    for (const venue of slice) {
      venuesProcessed++;
      try {
        await ingestOneVenue(venue);
      } catch (err) {
        // One venue must never end the run. A single request timeout used to
        // abort a 448-venue sweep after 29, losing everything behind it —
        // and the job still exited 0, so it looked like a short estate.
        venuesFailed++;
        log(`  ${venue.name}: FAILED (${err instanceof Error ? err.message : String(err)})`);
      }
    }

    if (venuesFailed) {
      log(`[${provider.name}] ${venuesFailed}/${slice.length} venues failed and were skipped`);
    }

    async function ingestOneVenue(venue: ProviderVenue): Promise<void> {
      if (!opts.dryRun) await upsertProviderVenue(db, provider.name, venue);

      // Forward match: link to a place now if a strong candidate exists.
      const placeId = await forwardMatchPlace(db, provider.name, venue.externalVenueId, venue, opts);

      const result = await provider.getDrinks(venue);
      if (result.status !== "available") {
        log(`  ${venue.name}: ${result.status}${"reason" in result ? " (" + result.reason + ")" : ""}`);
        return;
      }

      counters.itemsFound += result.drinks.length;

      // Prepare all drinks (normalise + match) in memory, then persist the whole
      // venue in a handful of bulk queries instead of ~4 round-trips per drink.
      const prepared = prepareDrinks(
        result.drinks,
        (raw) => {
          const abv = raw.abv ?? extractAbv(raw.name) ?? undefined;
          return matchDrink({ rawName: raw.name, brand: raw.brand, abv, knownDrinkId: null }, catalogueIndex);
        },
        (raw) => ({
          servingType: raw.servingType ?? inferServingType(raw.name),
          servingSizeMl: raw.servingSizeMl ?? inferServingSizeMl(raw.name),
        }),
        // Category of the matched canonical drink — gates pint-normalisation to
        // draught beer/cider. Unmatched drinks keep their verbatim price.
        (m) => (m.drinkId ? categoryById.get(m.drinkId) ?? null : null)
      );

      if (opts.dryRun) {
        log(`  ${venue.name}: ${result.drinks.length} drinks${placeId ? " -> " + placeId : " (unmatched venue)"} (dry run)`);
        return;
      }

      const batch = await persistVenueBatch(db, {
        provider: provider.name,
        externalVenueId: venue.externalVenueId,
        placeId,
        prepared,
        jobId,
        partial: result.partial,
      });
      counters.itemsCreated += batch.created;
      counters.itemsUpdated += batch.updated;

      log(
        `  ${venue.name}: ${result.drinks.length} drinks${placeId ? " -> " + placeId : " (unmatched venue)"}` +
          ` [+${batch.created}/~${batch.updated}` +
          (batch.staleMarked ? `/-${batch.staleMarked}` : "") +
          (batch.reviewsQueued ? ` ?${batch.reviewsQueued}` : "") +
          "]" +
          (result.partial ? " (partial — staleness skipped)" : "")
      );
    }

    if (!opts.dryRun) await finishJob(db, jobId, "succeeded", counters);
    return { ...counters, jobId, venuesProcessed };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (!opts.dryRun) await finishJob(db, jobId, "failed", counters, msg);
    throw err;
  }
}

/** Load the canonical catalogue once per run. */
async function loadCatalogue(db: ServiceClient): Promise<CanonicalDrink[]> {
  const { data, error } = await db
    .from("drinks")
    .select("id, name, category, subcategory, brand, abv, aliases");
  if (error) throw error;
  return data ?? [];
}

/**
 * Forward-match a provider venue to an existing place using a small geo window,
 * scored identically to the SQL reverse-match trigger. Writes the link on a
 * strong/probable match, queues a review otherwise. Reads only cached `places`
 * (never Google).
 */
async function forwardMatchPlace(
  db: ServiceClient,
  provider: string,
  externalVenueId: string,
  venue: { name: string; lat: number | null; lng: number | null },
  opts: IngestOptions
): Promise<string | null> {
  if (venue.lat == null || venue.lng == null) return null;

  // Only match if not already linked.
  const { data: link } = await db
    .from("venue_external_ids")
    .select("place_id, match_status")
    .eq("provider", provider)
    .eq("external_venue_id", externalVenueId)
    .maybeSingle();
  if (link?.place_id) return link.place_id;

  const latDelta = 0.001;
  const lngDelta = latDelta / Math.max(Math.cos((venue.lat * Math.PI) / 180), 0.01);

  const { data: places, error } = await db
    .from("places")
    .select("place_id, name, lat, lng")
    .gte("lat", venue.lat - latDelta)
    .lte("lat", venue.lat + latDelta)
    .gte("lng", venue.lng - lngDelta)
    .lte("lng", venue.lng + lngDelta);
  if (error) throw error;

  const candidates: PlaceCandidate[] = (places ?? []).map((p) => ({
    place_id: p.place_id,
    name: p.name,
    lat: p.lat,
    lng: p.lng,
  }));

  const best = matchVenue(
    { externalVenueId, name: venue.name, lat: venue.lat, lng: venue.lng, postcode: null },
    candidates
  );

  if (opts.dryRun) return best.tier === "auto" || best.tier === "needs_confirmation" ? best.placeId : null;

  if (best.tier === "auto" || best.tier === "needs_confirmation") {
    await db
      .from("venue_external_ids")
      .update({
        place_id: best.placeId,
        match_confidence: best.score,
        match_method: "forward_batch_geo_trgm",
        match_status: best.tier,
        matched_at: new Date().toISOString(),
      })
      .eq("provider", provider)
      .eq("external_venue_id", externalVenueId)
      .is("place_id", null);
    return best.placeId;
  }

  if (best.tier === "review") {
    await db.from("venue_match_reviews").insert({
      provider,
      external_venue_id: externalVenueId,
      candidate_place_id: best.placeId,
      confidence: best.score,
    });
  }
  return null;
}
