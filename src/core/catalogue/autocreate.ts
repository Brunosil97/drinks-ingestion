import { similarity } from "../match/similarity.js";
import { normalizeDrinkName } from "../normalize/drink.js";
import { alcoholFreeMismatch } from "../normalize/alcohol-free.js";
import { deriveCategory, type DerivedCategory } from "./derive-category.js";
import type { CanonicalDrink } from "../match/index.js";

/**
 * Decide what to do with an unmatched ingested drink for the master catalogue:
 *   - "auto_create": clearly new, confident category, not near an existing drink
 *     (or only near across the alcohol-free boundary, which means NOT the same
 *     drink) → create a provisional canonical drink (is_verified = false).
 *   - "review": near an existing drink (possible dup) OR no confident category →
 *     leave for a human.
 *   - "skip": nothing to do (already handled elsewhere).
 */

export type CatalogueDecision =
  | { action: "auto_create"; category: string; subcategory: string }
  | { action: "review"; reason: "near_existing" | "no_category" }
  | { action: "skip" };

/** Name-similarity at/above which we treat a drink as a possible duplicate. */
export const DUP_THRESHOLD = 0.7;

export function decideCatalogue(
  rawName: string,
  catalogue: CanonicalDrink[]
): CatalogueDecision {
  const norm = normalizeDrinkName(rawName);
  if (!norm) return { action: "skip" };

  // Possible duplicate? Find the closest canonical whose alcohol-free status
  // MATCHES (a cross-AF near-name is a different product, not a dup).
  let nearest = 0;
  for (const d of catalogue) {
    if (alcoholFreeMismatch(rawName, d.name)) continue; // different product class
    const sim = similarity(norm, normalizeDrinkName(d.name));
    if (sim > nearest) nearest = sim;
  }
  if (nearest >= DUP_THRESHOLD) {
    return { action: "review", reason: "near_existing" };
  }

  const derived: DerivedCategory | null = deriveCategory(rawName);
  if (!derived) return { action: "review", reason: "no_category" };

  return { action: "auto_create", category: derived.category, subcategory: derived.subcategory };
}
