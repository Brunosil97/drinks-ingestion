import type { ServingType } from "../../providers/types.js";

/**
 * Infer serving type and size (ml) from a raw drink name / hints, so we can
 * store them structurally even when the source only encodes them in the name.
 */

const ML_PER_PINT = 568;
const ML_PER_HALF = 284;

/** Detect draught/bottle/can/glass from the raw name. Defaults to "unknown". */
export function inferServingType(rawName: string): ServingType {
  const s = rawName.toLowerCase();
  if (/\b(draught|draft|on tap|keg|cask|pint|half|schooner)\b/.test(s)) return "draught";
  if (/\bbottle|bottled\b/.test(s)) return "bottle";
  if (/\bcan|canned\b/.test(s)) return "can";
  if (/\b(glass|175ml|250ml|125ml)\b/.test(s)) return "glass";
  return "unknown";
}

/**
 * Extract an explicit serving size in ml from the raw name when present,
 * or infer it from pint/half wording. Returns null when unknown.
 */
export function inferServingSizeMl(rawName: string): number | null {
  const s = rawName.toLowerCase();

  const ml = s.match(/\b(\d+(?:\.\d+)?)\s?ml\b/);
  if (ml?.[1]) return Math.round(parseFloat(ml[1]));

  const cl = s.match(/\b(\d+(?:\.\d+)?)\s?cl\b/);
  if (cl?.[1]) return Math.round(parseFloat(cl[1]) * 10);

  const litre = s.match(/\b(\d+(?:\.\d+)?)\s?(?:l|litre|liter)\b/);
  if (litre?.[1]) return Math.round(parseFloat(litre[1]) * 1000);

  if (/\bhalf\b/.test(s)) return ML_PER_HALF;
  if (/\bpint\b/.test(s)) return ML_PER_PINT;

  return null;
}
