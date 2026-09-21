import type { ServiceClient } from "../../db/client.js";
import type { ProviderVenue } from "../../providers/types.js";

/**
 * Service-role writer for provider venue identity. All writes bypass RLS.
 * Per-drink writes live in ./batch.ts (persistVenueBatch).
 */

/** Upsert a provider venue identity + its unmatched external-id link row. */
export async function upsertProviderVenue(
  db: ServiceClient,
  provider: string,
  venue: ProviderVenue
): Promise<void> {
  const { error: pvErr } = await db.from("provider_venues").upsert(
    {
      provider,
      external_venue_id: venue.externalVenueId,
      name: venue.name,
      lat: venue.lat,
      lng: venue.lng,
      postcode: venue.postcode,
      source_url: venue.sourceUrl ?? null,
      is_closed: venue.isClosed ?? false,
      raw: (venue.raw ?? null) as never,
      last_synced_at: new Date().toISOString(),
    },
    { onConflict: "provider,external_venue_id" }
  );
  if (pvErr) throw pvErr;

  // Ensure a link row exists (starts unmatched; forward/reverse match fills it).
  // Do not clobber an existing match_status/place_id — ignore on conflict.
  const { error: linkErr } = await db.from("venue_external_ids").upsert(
    {
      provider,
      external_venue_id: venue.externalVenueId,
      external_url: venue.sourceUrl ?? null,
    },
    { onConflict: "provider,external_venue_id", ignoreDuplicates: true }
  );
  if (linkErr) throw linkErr;
}
