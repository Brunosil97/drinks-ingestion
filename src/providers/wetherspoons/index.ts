import { venues as fetchVenues, getDrinks } from "wetherspoons-api";
import type { HighLevelVenue } from "wetherspoons-api";
import type {
  DrinksProvider,
  ProviderDrinksResult,
  ProviderVenue,
  RawVenueDrink,
} from "../types.js";

/**
 * Convert a major-unit price float (e.g. 2.99) to integer minor units (299)
 * without float drift. Works for GBP pence and EUR cents alike (both /100).
 */
export function toMinorUnits(major: number): number {
  return Math.round(major * 100);
}

const REQUEST_TIMEOUT_MS = 25_000;

/**
 * Wetherspoons provider. Thin adapter over the maintained `wetherspoons-api`
 * package (host ca.jdw-apps.net; public app token). Prices are venue-specific.
 * Wetherspoons exposes alcohol `units`, not ABV — ABV is left for the engine to
 * extract from the drink name where possible.
 */
export class WetherspoonsProvider implements DrinksProvider {
  readonly name = "wetherspoons";

  async listVenues(): Promise<ProviderVenue[]> {
    const raw = await fetchVenues({ timeoutMs: REQUEST_TIMEOUT_MS });
    return raw.map(toProviderVenue);
  }

  async getDrinks(venue: ProviderVenue): Promise<ProviderDrinksResult> {
    const result = await getDrinks(
      { venueRef: Number(venue.externalVenueId) },
      { timeoutMs: REQUEST_TIMEOUT_MS }
    );

    if (result.status !== "available") {
      return { status: "unavailable", reason: result.reason, drinks: [] };
    }

    const drinks: RawVenueDrink[] = result.drinks.map((d) => {
      return {
        externalProductId: String(d.productId),
        // Trim: the feed sometimes pads names ("Hooch ", "Archers peach schnapps "),
        // which would otherwise split one product into two catalogue entries.
        name: d.name.trim(),
        // Raw, verbatim price. Pint-normalisation happens in the core once the
        // drink is matched to a category — a 25ml spirit and a half of weak ale
        // have the same unit count, so units alone can't classify a serving.
        pricePence: toMinorUnits(d.price),
        // Alcohol units, used by the core to infer half vs pint for draught.
        alcoholUnits: d.units,
        // Carry the feed's real currency; ROI venues return EUR.
        currency: d.currency === "EUR" ? "EUR" : "GBP",
        raw: d,
      };
    });

    return { status: "available", drinks, partial: result.partial === true };
  }
}

function toProviderVenue(v: HighLevelVenue): ProviderVenue {
  const loc = v.address?.location;
  return {
    externalVenueId: String(v.venueRef),
    name: v.name,
    lat: loc?.latitude ?? null,
    lng: loc?.longitude ?? null,
    postcode: v.address?.postcode ?? null,
    isClosed: v.isClosed === true,
    raw: v,
  };
}
