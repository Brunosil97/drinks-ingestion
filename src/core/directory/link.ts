import { z } from "zod";
import type { ServiceClient } from "../../db/client.js";

const count = z.number();
const chainsSchema = z.object({
  matched: count, brand_rows_named: count, new_feed_only: count,
  places_taken_from_venues: count, venues_given_a_place: count,
});
export type LinkResult = { placesLinked: number; chains: z.infer<typeof chainsSchema>; drinkFlagsChanged: number };

/**
 * Tie what was just collected to our own pub list: Google places first, so a chain
 * venue can take its pub's place, then the venues, then the "has drinks" flags.
 * Safe to repeat: each step only touches what isn't tied yet.
 */
export async function linkDirectory(db: ServiceClient): Promise<LinkResult> {
  const failed = (step: string, message: string) =>
    new Error(
      `${step} failed: ${message}. The drinks are saved and later steps were skipped. ` +
        `The next ingest runs these steps again, or run this in the SQL Editor: select ${step}();`
    );

  const places = await db.rpc("apply_directory_place_links");
  if (places.error) throw failed("apply_directory_place_links", places.error.message);

  const chains = await db.rpc("link_directory_chain_venues_to_pubs");
  if (chains.error) throw failed("link_directory_chain_venues_to_pubs", chains.error.message);

  const flags = await db.rpc("refresh_directory_drink_flags");
  if (flags.error) throw failed("refresh_directory_drink_flags", flags.error.message);

  return {
    placesLinked: count.parse(places.data),
    chains: chainsSchema.parse(chains.data),
    drinkFlagsChanged: count.parse(flags.data),
  };
}
