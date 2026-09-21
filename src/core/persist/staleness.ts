export type Availability = "available" | "stale" | "unavailable" | "unknown";

/**
 * Staleness state machine. Maps a count of consecutive syncs in which a drink
 * was absent to the availability we show users:
 *   0-1 misses -> available   (a single absence is noise: temporarily 86'd,
 *                              a menu hiccup, etc.)
 *   2 misses   -> stale
 *   >=3 misses -> unavailable
 *
 * Pure and exported so the thresholds are unit-testable without a DB. The
 * driver that applies it lives in ./batch.ts (persistVenueBatch), which bumps
 * the miss count only for drinks absent from a SUCCESSFUL, non-partial sync —
 * a failed or partial fetch must never mark drinks gone.
 */
export function availabilityForMisses(misses: number): Availability {
  if (misses >= 3) return "unavailable";
  if (misses === 2) return "stale";
  return "available";
}
