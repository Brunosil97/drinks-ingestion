import { allRows } from "../../db/all-rows.js";
import type { ServiceClient } from "../../db/client.js";
import type { Database } from "../../db/database.types.js";
import type { RawVenueDrink } from "../../providers/types.js";
import type { DrinkMatch } from "../match/index.js";
import { hashPayload } from "./hash.js";
import { availabilityForMisses } from "./staleness.js";
import { toPintPrice } from "../normalize/pint.js";

type VenueDrinkInsert = Database["public"]["Tables"]["venue_drinks"]["Insert"];
type DrinkReviewInsert = Database["public"]["Tables"]["drink_match_reviews"]["Insert"];

/**
 * Batched per-venue persistence:
 *   1. one bulk upsert of raw_venue_drinks (unchanged payloads are skipped)
 *   2. one SELECT of existing venue_drinks
 *   3. in-memory diff -> bulk INSERT (new), per-row UPDATE (price changed),
 *      bulk UPDATE (unchanged — timestamps only)
 *   4. one bulk INSERT of price history + one bulk INSERT of drink reviews
 *
 * The venue_drinks unique index is an expression index (coalesce(...)), which
 * PostgREST cannot target with onConflict, so we diff in memory rather than
 * relying on a single upsert.
 *
 * **Write volume is the constraint here, not speed.** A re-run mostly finds
 * data it already has: prices move rarely, so the great majority of rows need
 * only their "last seen" timestamps moved. Writing every row every run cost a
 * Disk IO Budget alert after ~190k rows a day, so the diff distinguishes three
 * cases and only pays full price for genuinely new or changed data.
 */

export interface PreparedDrink {
  raw: RawVenueDrink;
  match: DrinkMatch;
  servingType: "draught" | "bottle" | "can" | "glass" | "unknown";
  servingSizeMl: number | null;
  identityKey: string;
  /** Price to store: pint-normalised for draught, else the source's verbatim price. */
  pricePence: number | null;
  /** True when pricePence was derived by doubling a half (show as approximate). */
  priceIsDerived: boolean;
}

export interface BatchResult {
  created: number;
  updated: number;
  staleMarked: number;
  reviewsQueued: number;
}

/**
 * In-memory identity key mirroring venue_drinks_identity_uniq. Must match the
 * DB index exactly (which compares raw_name verbatim), so this is NOT
 * case-folded — use `dedupeKey` for collapsing feed-level case variants.
 */
export function identityKey(
  drinkId: string | null,
  rawName: string,
  servingType: string,
  servingSizeMl: number | null
): string {
  return [servingType, drinkId ?? rawName, servingSizeMl ?? -1].join("|");
}

/**
 * Case-insensitive key used only to collapse duplicates WITHIN one feed
 * response. Sources sometimes list the same product twice with different
 * capitalisation ("Flävar blueberry & Lemon" vs "… & lemon"); without this they
 * would become two separate canonical drinks.
 */
function dedupeKey(
  drinkId: string | null,
  rawName: string,
  servingType: string,
  servingSizeMl: number | null
): string {
  return [servingType, (drinkId ?? rawName).toLowerCase(), servingSizeMl ?? -1].join("|");
}

export function prepareDrinks(
  drinks: RawVenueDrink[],
  match: (raw: RawVenueDrink) => DrinkMatch,
  serving: (raw: RawVenueDrink) => {
    servingType: "draught" | "bottle" | "can" | "glass" | "unknown";
    servingSizeMl: number | null;
  },
  /**
   * Resolve a matched drink's category (e.g. "beer"), used to decide whether a
   * price may be pint-normalised. Returns null when the drink is unmatched — in
   * which case the source price is kept verbatim.
   */
  categoryOf: (m: DrinkMatch) => string | null = () => null
): PreparedDrink[] {
  const seen = new Set<string>();
  const out: PreparedDrink[] = [];
  for (const raw of drinks) {
    const m = match(raw);
    const s = serving(raw);
    const drinkId = m.autoAccept ? m.drinkId : null;
    // Collapse case-variant duplicates within one feed, but keep the verbatim
    // identityKey (which mirrors the DB unique index) on the surviving row.
    const dk = dedupeKey(drinkId, raw.name, s.servingType, s.servingSizeMl);
    if (seen.has(dk)) continue;
    seen.add(dk);

    // Pint-normalise only once the category is known: a 25ml spirit and a half
    // of weak ale share a unit count, so units alone cannot classify a serving.
    const pint = toPintPrice(raw.pricePence ?? null, raw.alcoholUnits, categoryOf(m));

    out.push({
      raw,
      match: m,
      servingType: pint ? "draught" : s.servingType,
      servingSizeMl: pint ? pint.servingSizeMl : s.servingSizeMl,
      identityKey: identityKey(drinkId, raw.name, pint ? "draught" : s.servingType, pint ? pint.servingSizeMl : s.servingSizeMl),
      pricePence: pint ? pint.pricePence : raw.pricePence ?? null,
      priceIsDerived: pint?.approxPint ?? false,
    });
  }
  return out;
}

interface ExistingRow {
  id: string;
  drink_id: string | null;
  raw_name: string;
  serving_type: string;
  serving_size_ml: number | null;
  current_price_pence: number | null;
  missing_sync_count: number;
}

export async function persistVenueBatch(
  db: ServiceClient,
  params: {
    provider: string;
    externalVenueId: string;
    placeId: string | null;
    prepared: PreparedDrink[];
    jobId: string;
    partial: boolean;
  }
): Promise<BatchResult> {
  const { provider, externalVenueId, placeId, prepared, jobId, partial } = params;
  const now = new Date().toISOString();

  // 1. Bulk upsert raw_venue_drinks.
  const rawIdByKey = new Map<string, string>();
  if (prepared.length) {
    const rawRows = prepared.map((p) => ({
      provider,
      external_venue_id: externalVenueId,
      external_product_id: p.raw.externalProductId ?? null,
      raw_name: p.raw.name,
      raw_price_pence: p.raw.pricePence ?? null,
      currency: p.raw.currency ?? "GBP",
      raw_serving_type: p.servingType,
      raw_serving_size_ml: p.servingSizeMl,
      abv: p.raw.abv ?? null,
      raw_payload: (p.raw.raw ?? null) as never,
      raw_payload_hash: hashPayload(p.raw.raw ?? p.raw),
      sync_job_id: jobId,
    }));
    // `ignoreDuplicates: true` is the point: the conflict target includes
    // raw_payload_hash, so an identical payload is already stored and there is
    // nothing to learn by rewriting it. Rewriting cost a full row + index write
    // per drink per run — ~190k pointless writes a day at current volume, and
    // the direct cause of a Disk IO Budget alert.
    //
    // Provenance is immutable (ADR-0004), so an unchanged row NEEDS no update.
    // The trade-off: ignoreDuplicates returns only newly-inserted rows, so the
    // ids of unchanged rows must be read back separately (below).
    const { data, error } = await db
      .from("raw_venue_drinks")
      .upsert(rawRows, {
        onConflict: "provider,external_venue_id,external_product_id,raw_payload_hash",
        ignoreDuplicates: true,
      })
      .select("id, external_product_id, raw_name");
    if (error) throw error;
    for (const r of data ?? []) rawIdByKey.set(r.external_product_id ?? r.raw_name, r.id);

    // Rows that already existed were not returned; fetch their ids so reviews
    // and price history can still reference provenance.
    if (rawIdByKey.size < rawRows.length) {
      const { data: existingRaw, error: rErr } = await db
        .from("raw_venue_drinks")
        .select("id, external_product_id, raw_name, raw_payload_hash")
        .eq("provider", provider)
        .eq("external_venue_id", externalVenueId)
        .in("raw_payload_hash", rawRows.map((r) => r.raw_payload_hash));
      if (rErr) throw rErr;
      for (const r of existingRaw ?? []) {
        const key = r.external_product_id ?? r.raw_name;
        if (!rawIdByKey.has(key)) rawIdByKey.set(key, r.id);
      }
    }
  }

  // 2. Existing venue_drinks for this venue.
  const existingRows = await allRows((from, to) =>
    db
      .from("venue_drinks")
      .select("id, drink_id, raw_name, serving_type, serving_size_ml, current_price_pence, missing_sync_count", { count: "exact" })
      .eq("provider", provider)
      .eq("external_venue_id", externalVenueId)
      .order("id")
      .range(from, to)
  );

  const existingByKey = new Map<string, ExistingRow>();
  for (const r of existingRows) {
    existingByKey.set(identityKey(r.drink_id, r.raw_name, r.serving_type, r.serving_size_ml), r);
  }

  // Names that must not be queued for review again — those already awaiting a
  // decision, AND those an admin has already decided on.
  //
  // Checking only `pending` was a bug: accepting a review moves it out of
  // pending, so the next venue selling the same product queued it afresh.
  // "Pinot Grigio, VOGA" reached 22 accepted reviews for one wine. A resolved
  // name is resolved for good — accepted names are aliased in the catalogue
  // (so they now match automatically), and rejected ones were judged not worth
  // re-asking.
  const pendingReviewNames = new Set<string>();
  {
    const names = [...new Set(prepared.filter((p) => !p.match.autoAccept).map((p) => p.raw.name))];
    if (names.length) {
      const reviewed = await allRows((from, to) =>
        db
          .from("drink_match_reviews")
          .select("raw_name", { count: "exact" })
          .in("raw_name", names)
          .order("id")
          .range(from, to)
      );
      for (const r of reviewed) pendingReviewNames.add(r.raw_name.toLowerCase());
    }
  }

  // 3. Diff in memory.
  const inserts: { row: VenueDrinkInsert; rawId: string | null }[] = [];
  const updates: { id: string; price: number | null; priceIsDerived: boolean }[] = [];
  const priceRows: { venue_drink_id: string; price_pence: number; currency: string; raw_venue_drink_id: string | null }[] = [];
  const reviews: DrinkReviewInsert[] = [];
  const queuedReviewNames = new Set<string>();
  const seenIds = new Set<string>();
  /** Rows present and unchanged — only their freshness timestamps move. */
  const unchangedIds: string[] = [];

  for (const p of prepared) {
    const drinkId = p.match.autoAccept ? p.match.drinkId : null;
    const price = p.pricePence;
    const rawId = rawIdByKey.get(p.raw.externalProductId ?? p.raw.name) ?? null;
    const existing = existingByKey.get(p.identityKey);

    if (existing) {
      seenIds.add(existing.id);
      if (price != null && price !== existing.current_price_pence) {
        // Price moved: this row needs a real UPDATE and a history entry.
        updates.push({ id: existing.id, price, priceIsDerived: p.priceIsDerived });
        priceRows.push({ venue_drink_id: existing.id, price_pence: price, currency: p.raw.currency ?? "GBP", raw_venue_drink_id: rawId });
      } else {
        // Nothing changed but the drink is still on sale, so only the "seen"
        // timestamps need moving. Collected for one bulk touch rather than an
        // UPDATE per row — most rows on most runs land here.
        unchangedIds.push(existing.id);
      }
    } else {
      inserts.push({
        rawId,
        row: {
          provider,
          external_venue_id: externalVenueId,
          place_id: placeId,
          drink_id: drinkId,
          raw_name: p.raw.name,
          serving_type: p.servingType,
          serving_size_ml: p.servingSizeMl,
          current_price_pence: price,
          price_is_derived: p.priceIsDerived,
          currency: p.raw.currency ?? "GBP",
          availability: "available",
          source_provider: provider,
          source_confidence: p.match.autoAccept ? p.match.confidence : null,
          first_seen_at: now,
          last_seen_at: now,
          last_verified_at: now,
        },
      });
    }

    if (!p.match.autoAccept && p.match.method !== "external_product_map" && rawId) {
      const key = p.raw.name.toLowerCase();
      // Skip if a pending review already exists (DB) or was just queued (batch).
      if (!pendingReviewNames.has(key) && !queuedReviewNames.has(key)) {
        queuedReviewNames.add(key);
        reviews.push({
          raw_venue_drink_id: rawId,
          raw_name: p.raw.name,
          candidate_drink_id: p.match.drinkId,
          confidence: p.match.confidence,
        });
      }
    }
  }

  // Bulk INSERT new venue_drinks; returned order matches inserts[].
  if (inserts.length) {
    const { data, error } = await db
      .from("venue_drinks")
      .insert(inserts.map((i) => i.row))
      .select("id, current_price_pence");
    if (error) throw error;
    const rows = data ?? [];
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]!;
      seenIds.add(row.id);
      if (row.current_price_pence != null) {
        priceRows.push({
          venue_drink_id: row.id,
          price_pence: row.current_price_pence,
          currency: (inserts[i]!.row.currency as string | undefined) ?? "GBP",
          raw_venue_drink_id: inserts[i]!.rawId,
        });
      }
    }
  }

  // Rows whose price actually changed — one UPDATE each, since each carries a
  // different value. Typically a small fraction of a venue.
  for (const chunk of chunks(updates, 50)) {
    await Promise.all(
      chunk.map((u) =>
        db
          .from("venue_drinks")
          .update({
            current_price_pence: u.price,
            price_is_derived: u.priceIsDerived,
            place_id: placeId,
            availability: "available",
            missing_sync_count: 0,
            last_seen_at: now,
            last_verified_at: now,
          })
          .eq("id", u.id)
      )
    );
  }

  // Unchanged rows all get the SAME values, so they go in one statement per
  // chunk instead of one per row. This is the bulk of the work on a repeat run:
  // a Wetherspoons sync touches ~116k rows, of which only a handful have moved
  // in price. Previously that was 116k individual UPDATE round-trips.
  for (const chunk of chunks(unchangedIds, 500)) {
    const { error } = await db
      .from("venue_drinks")
      .update({
        place_id: placeId,
        availability: "available",
        missing_sync_count: 0,
        last_seen_at: now,
        last_verified_at: now,
      })
      .in("id", chunk);
    if (error) throw error;
  }

  if (priceRows.length) {
    const { error } = await db.from("venue_drink_prices").insert(
      priceRows.map((r) => ({
        venue_drink_id: r.venue_drink_id,
        price_pence: r.price_pence,
        currency: r.currency,
        provider,
        raw_venue_drink_id: r.raw_venue_drink_id,
      }))
    );
    if (error) throw error;
  }
  if (reviews.length) {
    const { error } = await db.from("drink_match_reviews").insert(reviews);
    if (error) throw error;
  }

  // 4. Staleness (successful full sync only).
  let staleMarked = 0;
  if (!partial) {
    const missing = existingRows.filter((r) => !seenIds.has(r.id));

    // Rows sharing a miss count get identical new values, so they update
    // together. There are only ever a handful of distinct counts (0,1,2,3…),
    // which turns a per-row loop into a couple of statements.
    const byMissCount = new Map<number, string[]>();
    for (const r of missing) {
      const next = (r.missing_sync_count ?? 0) + 1;
      if (!byMissCount.has(next)) byMissCount.set(next, []);
      byMissCount.get(next)!.push(r.id);
    }

    for (const [nextMiss, ids] of byMissCount) {
      for (const chunk of chunks(ids, 500)) {
        const { error } = await db
          .from("venue_drinks")
          .update({
            missing_sync_count: nextMiss,
            availability: availabilityForMisses(nextMiss),
            last_seen_at: now,
          })
          .in("id", chunk);
        if (error) throw error;
        staleMarked += chunk.length;
      }
    }
  }

  return { created: inserts.length, updated: updates.length, staleMarked, reviewsQueued: reviews.length };
}

function chunks<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}
