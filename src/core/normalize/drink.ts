/**
 * Drink-name normalisation. Ported and extended from the mobile app's
 * normalizeDrinkName (pubmates/src/features/places/tap-sightings/normalize.ts),
 * so ingested names normalise the same way user-typed ones do.
 *
 * Strips serving/marketing noise for matching, but callers keep the stripped
 * attributes (size, ABV, serving type) separately on the RawVenueDrink.
 */

/** Noise tokens removed for matching. Superset of the app's list. */
const NOISE_TOKENS = [
  "draught",
  "draft",
  "on tap",
  "keg",
  "cask",
  "pint of",
  "pint",
  "half of",
  "half",
  "bottle",
  "bottled",
  "can",
  "canned",
  "schooner",
];

/**
 * Single precompiled alternation for the noise tokens. Built once at module load
 * rather than compiling 13 regexes per call — this function runs millions of
 * times per ingest. Alternation is leftmost-first, so longer variants must stay
 * ahead of their prefixes in NOISE_TOKENS ("pint of" before "pint").
 */
const NOISE_RE = new RegExp(`\\b(?:${NOISE_TOKENS.join("|")})\\b`, "g");

/** Trademark / symbol characters that add nothing to identity. */
const SYMBOLS_RE = /[®™©]/g;
/** "(500ml)", "500 ml", "4.5%", "abv 4.5%", "(4.2% abv)" etc. */
const SIZE_RE = /\(?\b\d+(?:\.\d+)?\s?(?:ml|cl|l|litre|liter|pt)\b\)?/gi;
const ABV_RE = /\(?\b(?:abv\s*)?\d+(?:\.\d+)?\s?%(?:\s*abv)?\)?/gi;

/**
 * Normalise a raw drink name to a comparable key: lowercase, symbols/size/ABV
 * and serving noise removed, whitespace collapsed. Falls back to a trimmed
 * lowercase original if stripping empties it out.
 */
export function normalizeDrinkName(input: string | null | undefined): string {
  if (!input) return "";

  let s = input.toLowerCase().trim();
  s = s.replace(SYMBOLS_RE, " ");
  s = s.replace(ABV_RE, " ");
  s = s.replace(SIZE_RE, " ");

  s = s.replace(NOISE_RE, " ");

  // Drop stray punctuation that separated stripped tokens, then collapse space.
  s = s.replace(/[()[\]{}]/g, " ").replace(/\s+/g, " ").trim();
  // Trim trailing/leading separators left behind (e.g. "guinness -").
  s = s.replace(/^[\s\-–—,.]+|[\s\-–—,.]+$/g, "").trim();

  return s || input.trim().toLowerCase();
}
