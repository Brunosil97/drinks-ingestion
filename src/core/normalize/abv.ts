/**
 * Extract ABV percentage from a raw drink name when the source encodes it there
 * (e.g. "Guinness 4.2%", "Punk IPA (5.4% ABV)"). Returns null when absent or
 * implausible. Sources that provide ABV as a field should prefer that.
 */
export function extractAbv(rawName: string): number | null {
  const m = rawName.match(/\b(?:abv\s*)?(\d+(?:\.\d+)?)\s?%/i);
  if (!m?.[1]) return null;
  const abv = parseFloat(m[1]);
  // Plausible alcoholic-drink range; reject percentages that are clearly not ABV.
  if (abv <= 0 || abv > 70) return null;
  return abv;
}
