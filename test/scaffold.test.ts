import { describe, it, expect } from "vitest";
import type { RawVenueDrink, ProviderVenue } from "../src/providers/types.js";
import venuesSample from "./fixtures/wetherspoons-venues.sample.json" with { type: "json" };
import drinksSample from "./fixtures/wetherspoons-drinks.sample.json" with { type: "json" };

/**
 * Scaffold smoke test (PR1). Confirms the toolchain runs and that the captured
 * live Wetherspoons fixtures have the shape the provider contract expects.
 * Real engine/provider tests arrive in PR3/PR4.
 */
describe("scaffold", () => {
  it("provider types are importable", () => {
    const v: ProviderVenue = {
      externalVenueId: "1",
      name: "Test",
      lat: null,
      lng: null,
      postcode: null,
    };
    const d: RawVenueDrink = { name: "Guinness" };
    expect(v.name).toBe("Test");
    expect(d.name).toBe("Guinness");
  });

  it("captured venue fixtures carry postcode + coords (matching signals)", () => {
    expect(venuesSample.length).toBeGreaterThan(0);
    const first = venuesSample[0] as { address?: { postcode?: string; location?: unknown } };
    expect(first.address?.postcode).toBeTruthy();
    expect(first.address?.location).toBeTruthy();
  });

  it("captured drink fixtures carry price + productId + currency", () => {
    const drinks = (drinksSample as { result: { drinks: Array<Record<string, unknown>> } })
      .result.drinks;
    expect(drinks.length).toBeGreaterThan(0);
    for (const drink of drinks) {
      expect(typeof drink.price).toBe("number");
      expect(drink.currency).toBe("GBP");
      expect(drink.productId).toBeDefined();
    }
  });
});
