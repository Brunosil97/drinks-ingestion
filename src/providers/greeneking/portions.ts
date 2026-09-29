/**
 * Greene King prices a single product at several measures — one wine as 125ml,
 * 175ml, 250ml and a bottle; a spirit as 25ML and 50ML. This is the first
 * source to do so, and each measure becomes its own `RawVenueDrink`, because
 * `venue_drinks` is keyed on (place_id, drink_id, serving_type, serving_size_ml).
 *
 * The serving size is STATED here, never inferred. That matters: the pint
 * normalisation that Wetherspoons needs (ADR-0005) guesses a measure from
 * alcohol units and got it wrong on 8,719 rows. Nothing is guessed below — a
 * portion name we don't recognise yields a null size rather than a guess.
 */
import type { ServingType } from "../types.js";

/** Explicit millilitre measures, e.g. "175ml", "25ML", "330ml". */
const ML_RE = /^(\d{2,4})\s*ml$/i;

/** "Two Pint" / "2 pint" pitchers, and plain pint/half. */
const PINT_RE = /^(?:(\d+|two|three)\s+)?pints?$/i;
const HALF_RE = /^half(?:\s*pint)?$/i;

const PINT_ML = 568;

/** Words that describe a container rather than a measure. */
const BOTTLE_RE = /\bbottle\b/i;
const CAN_RE = /\bcan\b/i;
const GLASS_RE = /\bglass\b/i;

const WORD_NUMBERS: Record<string, number> = { two: 2, three: 3 };

export interface ResolvedPortion {
  /** Millilitres when the source states a measure, else null. Never guessed. */
  servingSizeMl: number | null;
  servingType: ServingType;
  /**
   * Human label for the measure as the source wrote it, e.g. "175ml",
   * "Bottle", "50ML". Appended to the drink name so a user can tell a 175ml
   * glass from a bottle of the same wine.
   */
  label: string | null;
}

/**
 * Interpret a portion name into a serving size and type.
 *
 * "Standard" is the source's catch-all for products sold one way (a cocktail,
 * a coffee); it carries no measure, so size stays null and the label is dropped
 * — appending "(Standard)" to every cocktail would be noise.
 */
export function resolvePortion(
  portionName: string | null | undefined,
  categoryName?: string | null
): ResolvedPortion {
  const raw = (portionName ?? "").trim();
  if (!raw || /^standard$/i.test(raw)) {
    return { servingSizeMl: null, servingType: servingTypeFor(categoryName, null), label: null };
  }

  const ml = ML_RE.exec(raw);
  if (ml) {
    const size = Number(ml[1]);
    return {
      servingSizeMl: Number.isFinite(size) ? size : null,
      servingType: servingTypeFor(categoryName, raw),
      label: raw,
    };
  }

  if (HALF_RE.test(raw)) {
    return { servingSizeMl: Math.round(PINT_ML / 2), servingType: "draught", label: "Half" };
  }

  const pint = PINT_RE.exec(raw);
  if (pint) {
    const qty = pint[1] ? (WORD_NUMBERS[pint[1].toLowerCase()] ?? Number(pint[1])) : 1;
    const n = Number.isFinite(qty) && qty > 0 ? qty : 1;
    return { servingSizeMl: PINT_ML * n, servingType: "draught", label: raw };
  }

  // Container words: a real serving, but the source states no volume.
  return { servingSizeMl: null, servingType: servingTypeFor(categoryName, raw), label: raw };
}

function servingTypeFor(categoryName: string | null | undefined, portion: string | null): ServingType {
  const p = portion ?? "";
  if (BOTTLE_RE.test(p)) return "bottle";
  if (CAN_RE.test(p)) return "can";
  if (GLASS_RE.test(p)) return "glass";

  const c = categoryName ?? "";
  // Wine measures are served in a glass unless the portion said bottle.
  if (/\b(wine|fizz|prosecco|champagne|sparkling)\b/i.test(c) && ML_RE.test(p)) return "glass";
  if (/\b(draught|draft|cask|pump)\b/i.test(c)) return "draught";
  return "unknown";
}

/**
 * Name for one priced measure of a product.
 *
 * The catalogue matches on name, so the measure is appended only when it
 * distinguishes two rows of the same product ("Sancerre" as 175ml vs Bottle).
 * Without it, four portions of one wine would collapse into one row and the
 * user would see a single arbitrary price.
 */
export function portionDisplayName(productName: string, label: string | null): string {
  const base = productName.trim();
  if (!label) return base;
  // Don't repeat a measure the product name already carries.
  if (base.toLowerCase().includes(label.toLowerCase())) return base;
  return `${base} (${label})`;
}
