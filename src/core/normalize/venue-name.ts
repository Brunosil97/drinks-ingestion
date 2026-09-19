/**
 * Venue-name normalisation for matching. Google/PubMates places often append an
 * operator suffix ("Penderel's Oak - JD Wetherspoon") that the chain feed omits
 * ("Penderel's Oak"), which tanks trigram similarity (1.0 -> 0.5). Strip such
 * suffixes and a leading "The" so both sides compare on the pub's real name.
 *
 * MUST stay in sync with the SQL helper used by the reverse-match trigger
 * (fn_normalize_venue_name) so batch + trigger score identically.
 */

/** Operator / chain suffixes appended after a dash or bullet. */
/**
 * The operator alternation, defined ONCE and shared by both the dash-suffix and
 * parenthesised forms below. Previously these were two hand-maintained lists and
 * they silently diverged (the paren form was missing Stonegate, M&B, Ember Inns
 * etc.), so "The Foo (Stonegate)" normalised differently from "The Foo - Stonegate".
 *
 * MUST stay in sync with the SQL fn_normalize_venue_name (migration 039), which
 * uses the same single-list structure. test/normalize-venue.test.ts asserts the
 * shared cases against SQL-verified expectations.
 */
const OPERATORS =
  "(?:jd\\s*)?(?:wetherspoons?|greene king|marston'?s|mitchells?\\s*&?\\s*butlers|stonegate|ember inns?|all bar one|harvester|toby carvery|vintage inns?)";

/** "<name> - <operator> …" */
const OPERATOR_SUFFIX_RE = new RegExp(`\\s*[-–—•|]\\s*${OPERATORS}\\b.*$`, "i");

/** A trailing "(JD Wetherspoon)" style parenthetical. */
const OPERATOR_PAREN_RE = new RegExp(`\\s*\\(${OPERATORS}\\b[^)]*\\)\\s*$`, "i");

export function normalizeVenueName(input: string | null | undefined): string {
  if (!input) return "";
  let s = input.trim();
  s = s.replace(OPERATOR_PAREN_RE, "");
  s = s.replace(OPERATOR_SUFFIX_RE, "");
  s = s.toLowerCase();
  // Drop a single leading "the ".
  s = s.replace(/^the\s+/, "");
  s = s.replace(/\s+/g, " ").trim();
  return s || input.trim().toLowerCase();
}
