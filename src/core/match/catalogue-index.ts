import { normalizeDrinkName } from "../normalize/drink.js";
import { isAlcoholFree } from "../normalize/alcohol-free.js";
import { trigrams } from "./similarity.js";
import type { CanonicalDrink } from "./drink.js";

/**
 * Precomputed view of the canonical catalogue, built ONCE per ingest run.
 *
 * Matching compares every incoming drink against the whole catalogue, so
 * anything derived purely from a catalogue row — its normalised name and brand,
 * its normalised aliases, whether it is alcohol-free, its trigram set — is
 * constant for the run. Deriving those inside `matchDrink` meant recomputing
 * them ~117,000 times over ~1,400 entries.
 *
 * This holds only catalogue-side derivations, so it is independent of what any
 * provider returns and stays valid as new providers are added.
 */

export interface IndexedDrink {
  readonly drink: CanonicalDrink;
  /** normalizeDrinkName(drink.name) */
  readonly normName: string;
  /** normalizeDrinkName(drink.brand), or "" when the drink has no brand. */
  readonly normBrand: string;
  /** normalizeDrinkName of each alias. */
  readonly normAliases: readonly string[];
  /** True when the drink (or any alias) is an alcohol-free product. */
  readonly isAF: boolean;
  /** Trigram set of normName, for fuzzy comparison without rebuilding. */
  readonly nameTrigrams: Set<string>;
}

export interface CatalogueIndex {
  /** Every entry, partitioned by alcohol-free status. */
  readonly alcoholic: readonly IndexedDrink[];
  readonly alcoholFree: readonly IndexedDrink[];
  /** normalised alias -> drink id (alcoholic and AF kept separate). */
  readonly aliasToId: ReadonlyMap<string, string>;
  readonly aliasToIdAF: ReadonlyMap<string, string>;
  /** normalised name -> drink id. */
  readonly nameToId: ReadonlyMap<string, string>;
  readonly nameToIdAF: ReadonlyMap<string, string>;
  /** normalised brand -> entries with that brand. */
  readonly byBrand: ReadonlyMap<string, readonly IndexedDrink[]>;
  readonly byBrandAF: ReadonlyMap<string, readonly IndexedDrink[]>;
}

/** Build the index. O(catalogue); call once per run. */
export function buildCatalogueIndex(catalogue: CanonicalDrink[]): CatalogueIndex {
  const alcoholic: IndexedDrink[] = [];
  const alcoholFree: IndexedDrink[] = [];
  const aliasToId = new Map<string, string>();
  const aliasToIdAF = new Map<string, string>();
  const nameToId = new Map<string, string>();
  const nameToIdAF = new Map<string, string>();
  const byBrand = new Map<string, IndexedDrink[]>();
  const byBrandAF = new Map<string, IndexedDrink[]>();

  for (const drink of catalogue) {
    const normName = normalizeDrinkName(drink.name);
    const normBrand = drink.brand ? normalizeDrinkName(drink.brand) : "";
    const normAliases = (drink.aliases ?? []).map((a) => normalizeDrinkName(a));
    const isAF =
      isAlcoholFree(drink.name) || (drink.aliases ?? []).some((a) => isAlcoholFree(a));

    const entry: IndexedDrink = {
      drink,
      normName,
      normBrand,
      normAliases,
      isAF,
      nameTrigrams: trigrams(normName),
    };

    // First writer wins for the lookup maps, mirroring the original ladder's
    // "return the first catalogue entry that matches" behaviour.
    const names = isAF ? nameToIdAF : nameToId;
    const aliases = isAF ? aliasToIdAF : aliasToId;
    const brands = isAF ? byBrandAF : byBrand;

    (isAF ? alcoholFree : alcoholic).push(entry);
    if (normName && !names.has(normName)) names.set(normName, drink.id);
    for (const a of normAliases) {
      if (a && !aliases.has(a)) aliases.set(a, drink.id);
    }
    if (normBrand) {
      const list = brands.get(normBrand);
      if (list) list.push(entry);
      else brands.set(normBrand, [entry]);
    }
  }

  return {
    alcoholic,
    alcoholFree,
    aliasToId,
    aliasToIdAF,
    nameToId,
    nameToIdAF,
    byBrand,
    byBrandAF,
  };
}
