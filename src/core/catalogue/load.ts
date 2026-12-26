import { allRows } from "../../db/all-rows.js";
import type { ServiceClient } from "../../db/client.js";
import type { CanonicalDrink } from "../match/index.js";

/**
 * Load the whole canonical catalogue. Matching against part of it gives wrong
 * answers, not fewer. Oldest first, because the first drink wins when two share a
 * normalised name, and that must be the same drink on every run.
 */
export function loadCatalogue(db: ServiceClient): Promise<CanonicalDrink[]> {
  return allRows((from, to) =>
    db
      .from("drinks")
      .select("id, name, category, subcategory, brand, abv, aliases", { count: "exact" })
      .order("created_at")
      .order("id")
      .range(from, to)
  );
}
