/**
 * Serving normalisation from alcohol units, for chains (like Wetherspoon's)
 * whose feed exposes `units` (= volume_litres × ABV) but an inconsistent default
 * serving size — sometimes a half, sometimes a pint. To make prices comparable
 * we classify the serving from its unit count and, for a half, derive the
 * equivalent PINT price (2× the half). The derived pint is an estimate (usually
 * exact; occasionally a pub discounts a pint below 2× a half), so it is flagged
 * approximate.
 *
 * TWO INPUTS ARE REQUIRED: units alone cannot classify a serving, because a 25ml
 * spirit measure (~0.9u) and a half of weak ale (~0.97u) are indistinguishable
 * by units. Only DRAUGHT categories (beer/cider) are pint-normalised; a shot of
 * Malibu must never be doubled into a "per pint" price. Measured against the
 * real feed, category cleanly separates the two: within beer/cider the unit
 * distribution has a genuine empty gap at 1.72–1.76 with no overlap.
 *
 * We use unit-range heuristics rather than volume = units/ABV because the
 * catalogue ABV is not yet populated. Values outside the bands stay unclassified
 * so the caller keeps the raw price rather than publishing a guess.
 */

export type PintServing = "half" | "pint" | null;

/** Categories sold by the half/pint. Anything else is never pint-normalised. */
const DRAUGHT_CATEGORIES = new Set(["beer", "cider"]);

// Unit bands for DRAUGHT beer/cider (UK measures), derived from the observed
// distribution across ~46k Wetherspoon's beer/cider rows:
//   half (284 ml): 0.63 – 1.72 units  (weak 2.4% ale ≈ 0.97, strong 6% ≈ 1.7)
//   pint (568 ml): 1.76 – 3.50 units
// Below 0.6 are alcohol-free/0.0 products, which must not be normalised.
const HALF_MIN = 0.6;
const HALF_MAX = 1.72;
const PINT_MIN = 1.76;
const PINT_MAX = 3.6;

/**
 * Classify a draught serving from its alcohol units. Returns null when the
 * value is outside the known bands (alcohol-free, sharers, bottles of wine).
 * Callers must have already established the drink is draught beer/cider.
 */
export function servingFromUnits(units: number | null | undefined): PintServing {
  if (units == null || !Number.isFinite(units)) return null;
  if (units >= HALF_MIN && units <= HALF_MAX) return "half";
  if (units >= PINT_MIN && units <= PINT_MAX) return "pint";
  return null;
}

/** True when this drink's category is sold by the half/pint. */
export function isDraughtCategory(category: string | null | undefined): boolean {
  return category != null && DRAUGHT_CATEGORIES.has(category);
}

export interface PintPrice {
  /** Price to display, in minor units (pence). */
  pricePence: number;
  /** ml the displayed price corresponds to (568 for a pint). */
  servingSizeMl: number;
  /** True when the pint price was derived by doubling a half (estimate). */
  approxPint: boolean;
}

/**
 * Given a raw price, its unit count and the drink's category, return a
 * PINT-normalised price. Halves are doubled (flagged approx); pints pass
 * through. Returns null — leaving the caller to keep the raw price and serving —
 * when the drink isn't draught, has no usable price, or the units fall outside
 * the bands.
 */
export function toPintPrice(
  rawPricePence: number | null,
  units: number | null | undefined,
  category: string | null | undefined
): PintPrice | null {
  // Only beer/cider are sold by the half/pint. Spirits, wine, RTDs and shots
  // land in the same unit ranges but must never be doubled.
  if (!isDraughtCategory(category)) return null;

  // A zero/negative price is not a real price (the feed uses 0 for items that
  // aren't actually purchasable); never normalise or label it as a pint.
  if (rawPricePence == null || rawPricePence <= 0) return null;

  const serving = servingFromUnits(units);
  if (serving === "pint") {
    return { pricePence: rawPricePence, servingSizeMl: 568, approxPint: false };
  }
  if (serving === "half") {
    return { pricePence: rawPricePence * 2, servingSizeMl: 568, approxPint: true };
  }
  return null;
}
