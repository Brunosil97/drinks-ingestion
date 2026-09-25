/**
 * Convert a major-unit price float (e.g. 2.99) to integer minor units (299)
 * without float drift — `2.99 * 100` is 298.99999999999994 in IEEE 754.
 *
 * Works for GBP pence and EUR cents alike (both /100). Shared by all providers:
 * every feed quotes money in major units, so this is not a per-source concern.
 */
export function toMinorUnits(major: number): number {
  return Math.round(major * 100);
}
