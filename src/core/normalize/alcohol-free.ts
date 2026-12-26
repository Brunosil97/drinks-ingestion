/**
 * Alcohol-free detection. Alcohol-free drinks are DISTINCT products from their
 * alcoholic namesakes ("Guinness 0.0" is not "Guinness"), so matching and
 * auto-create must never merge across this boundary. Used as a hard guard in the
 * drink matcher and the catalogue auto-create path.
 */

const AF_MARKERS = [
  // "0.0", "0,0", "0.00"
  /(?<![\d.,])0[.,]0+(?!\d)/,
  // "0%", but not the end of "40%" or "5.0%"
  /(?<![\d.,])0\s?%/,
  /\balcohol[\s-]?free\b/i,
  /\bnon[\s-]?alcoholic\b/i,
  /\bno[\s-]?alcohol\b/i,
  /\blow[\s-]?alcohol\b/i,
  /\bzero\b/i,
  /\bde-?alcoholi[sz]ed\b/i,
];

/**
 * True if the name signals an alcohol-free / 0.0 product.
 * Note: brand-specific AF names (e.g. "Beck's Blue", "Nanny State") are handled
 * by aliases in the catalogue, not here — this covers the generic markers.
 */
export function isAlcoholFree(name: string): boolean {
  return AF_MARKERS.some((re) => re.test(name));
}

/**
 * True when two names disagree on alcohol-free status — i.e. one is AF and the
 * other is not. Such a pair must never be treated as the same drink, regardless
 * of how similar the names look.
 */
export function alcoholFreeMismatch(a: string, b: string): boolean {
  return isAlcoholFree(a) !== isAlcoholFree(b);
}
