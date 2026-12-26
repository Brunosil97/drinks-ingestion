import { similarity, similarityOfTrigrams, trigrams } from "./similarity.js";
import { normalizeDrinkName } from "../normalize/drink.js";
import { isAlcoholFree } from "../normalize/alcohol-free.js";
import { buildCatalogueIndex, type CatalogueIndex } from "./catalogue-index.js";

/** A canonical drink from the `drinks` catalogue. */
export interface CanonicalDrink {
  id: string;
  name: string;
  category: string;
  subcategory: string;
  brand: string | null;
  abv: number | null;
  aliases: string[] | null;
}

export type DrinkMatchMethod =
  | "external_product_map"
  | "alias"
  | "normalized_exact"
  | "brand_name"
  | "brand_abv"
  | "fuzzy"
  | "none";

export interface DrinkMatch {
  drinkId: string | null;
  method: DrinkMatchMethod;
  confidence: number;
  /** True when the result is strong enough to use without human review. */
  autoAccept: boolean;
}

/** Fuzzy acceptance floors. Below FUZZY_REVIEW → treat as no match. */
export const FUZZY_AUTO = 0.9;
export const FUZZY_REVIEW = 0.55;

export interface DrinkMatchInput {
  rawName: string;
  brand?: string | null;
  abv?: number | null;
  /** Prior provider product-id → drink_id mapping, if one exists. */
  knownDrinkId?: string | null;
}

/**
 * Deterministic-first drink matcher. AI is intentionally NOT here — anything the
 * ladder can't resolve confidently returns a low-confidence/`none` result for
 * the caller to queue in `drink_match_reviews`.
 */
export function matchDrink(
  input: DrinkMatchInput,
  catalogue: CanonicalDrink[] | CatalogueIndex
): DrinkMatch {
  // 1. Existing provider product-id mapping wins outright.
  if (input.knownDrinkId) {
    return { drinkId: input.knownDrinkId, method: "external_product_map", confidence: 1, autoAccept: true };
  }

  const normRaw = normalizeDrinkName(input.rawName);
  if (!normRaw) return none();

  // Accept a plain array for convenience (tests, one-off calls). Ingest runs
  // pass a prebuilt index so the catalogue is normalised once, not per drink.
  const index: CatalogueIndex = Array.isArray(catalogue)
    ? buildCatalogueIndex(catalogue)
    : catalogue;

  // Alcohol-free guard: an AF drink ("Guinness 0.0") is a DISTINCT product from
  // its alcoholic namesake, so candidates are restricted to the same AF status.
  // The index is pre-partitioned, so this is a pick rather than a filter.
  const rawAF = isAlcoholFree(input.rawName);
  const candidates = rawAF ? index.alcoholFree : index.alcoholic;
  const exactNameToId = rawAF ? index.exactNameToIdAF : index.exactNameToId;
  const nameToId = rawAF ? index.nameToIdAF : index.nameToId;
  const aliasToId = rawAF ? index.aliasToIdAF : index.aliasToId;
  const byBrand = rawAF ? index.byBrandAF : index.byBrand;

  // 2. The drink's own name, before any alias: accepted reviews had made
  // "Budweiser" an alias of "Budweiser Budvar" while "Budweiser" was a drink too
  // (ADR-0013). The name as written comes first, then the normalised one.
  const nameHit = exactNameToId.get(input.rawName.trim().toLowerCase()) ?? nameToId.get(normRaw);
  if (nameHit) {
    return { drinkId: nameHit, method: "normalized_exact", confidence: 0.95, autoAccept: true };
  }

  // 3. Known alias exact hit.
  const aliasHit = aliasToId.get(normRaw);
  if (aliasHit) {
    return { drinkId: aliasHit, method: "alias", confidence: 0.98, autoAccept: true };
  }

  // 4. Brand + product name (brand present on both). Sources often omit the
  // brand the canonical name carries ("Punk IPA" vs "BrewDog Punk IPA"), so
  // compare the canonical name both as-is and with the brand prefix stripped.
  // Only same-brand entries are considered, not the whole catalogue.
  if (input.brand) {
    const brandNorm = normalizeDrinkName(input.brand);
    const sameBrand = byBrand.get(brandNorm);
    if (sameBrand) {
      const rawNoBrand = stripBrand(normRaw, brandNorm);
      for (const e of sameBrand) {
        const canonNoBrand = stripBrand(e.normName, brandNorm);
        const sim = Math.max(
          similarity(normRaw, e.normName),
          similarity(rawNoBrand, canonNoBrand)
        );
        if (sim >= 0.6) {
          return { drinkId: e.drink.id, method: "brand_name", confidence: 0.9, autoAccept: true };
        }
      }

      // 5. Brand + ABV bucket.
      if (input.abv != null) {
        for (const e of sameBrand) {
          if (e.drink.abv != null && Math.abs(e.drink.abv - input.abv) <= 0.2) {
            return { drinkId: e.drink.id, method: "brand_abv", confidence: 0.85, autoAccept: true };
          }
        }
      }
    }
  }

  // 6. Fuzzy trigram over names — best candidate. The raw name's trigrams are
  // built once here and each candidate's are precomputed in the index.
  const rawTrigrams = trigrams(normRaw);
  let best: { id: string; sim: number } | null = null;
  for (const e of candidates) {
    const sim = similarityOfTrigrams(rawTrigrams, e.nameTrigrams);
    if (!best || sim > best.sim) {
      best = { id: e.drink.id, sim };
      if (sim === 1) break; // cannot be beaten
    }
  }
  if (best && best.sim >= FUZZY_AUTO) {
    return { drinkId: best.id, method: "fuzzy", confidence: best.sim, autoAccept: true };
  }
  if (best && best.sim >= FUZZY_REVIEW) {
    // Candidate exists but not confident enough → review, do NOT auto-link.
    return { drinkId: best.id, method: "fuzzy", confidence: best.sim, autoAccept: false };
  }

  return none();
}

function none(): DrinkMatch {
  return { drinkId: null, method: "none", confidence: 0, autoAccept: false };
}

/** Remove a leading brand token from an already-normalised name. */
function stripBrand(normName: string, normBrand: string): string {
  if (!normBrand) return normName;
  if (normName.startsWith(normBrand + " ")) {
    return normName.slice(normBrand.length + 1).trim();
  }
  return normName;
}
