/**
 * Trigram similarity compatible with PostgreSQL's pg_trgm `similarity()`, so the
 * TypeScript forward matcher (batch, PR4) and the SQL reverse-match trigger
 * score the same pair the same way.
 *
 * pg_trgm: pads each alnum word with two leading spaces and one trailing space,
 * lowercases, takes the set of 3-grams, and returns
 *   |A ∩ B| / |A ∪ B|.
 */

/** Build pg_trgm's set of trigrams for a string. */
export function trigrams(input: string): Set<string> {
  const out = new Set<string>();
  const lowered = input.toLowerCase();

  // pg_trgm splits on non-alphanumeric, keeps word groups.
  const words = lowered.split(/[^a-z0-9]+/i).filter(Boolean);
  for (const word of words) {
    const padded = `  ${word} `; // two leading spaces, one trailing
    for (let i = 0; i < padded.length - 2; i++) {
      out.add(padded.slice(i, i + 3));
    }
  }
  return out;
}

/** pg_trgm `similarity(a, b)` — Jaccard over trigram sets. Range [0, 1]. */
export function similarity(a: string, b: string): number {
  return similarityOfTrigrams(trigrams(a), trigrams(b));
}

/**
 * Same Jaccard as `similarity`, but over already-built trigram sets. Matching
 * compares one raw name against the whole catalogue, so the catalogue's sets
 * (and the raw name's) are built once and reused instead of per comparison.
 */
export function similarityOfTrigrams(ta: Set<string>, tb: Set<string>): number {
  if (ta.size === 0 && tb.size === 0) return 1;
  if (ta.size === 0 || tb.size === 0) return 0;

  // Iterate the smaller set — the intersection is the same either way.
  const [small, large] = ta.size <= tb.size ? [ta, tb] : [tb, ta];
  let intersection = 0;
  for (const g of small) if (large.has(g)) intersection++;
  const union = ta.size + tb.size - intersection;
  return union === 0 ? 0 : intersection / union;
}
