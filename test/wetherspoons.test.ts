import { describe, it, expect } from "vitest";
import { toMinorUnits } from "../src/providers/wetherspoons/index.js";

describe("toMinorUnits", () => {
  it("converts without float drift", () => {
    expect(toMinorUnits(2.99)).toBe(299);
    expect(toMinorUnits(5.3)).toBe(530);
    expect(toMinorUnits(17.34)).toBe(1734);
    expect(toMinorUnits(1.76)).toBe(176);
    expect(toMinorUnits(0.99)).toBe(99);
  });

  it("handles the classic 0.1+0.2 style float traps", () => {
    // 4.10 * 100 in float is 409.99999...; Math.round fixes it.
    expect(toMinorUnits(4.1)).toBe(410);
    expect(toMinorUnits(2.42)).toBe(242);
  });
});

describe("wetherspoons adapter mapping (against captured fixtures)", () => {
  it("maps a real drink payload to RawVenueDrink shape", async () => {
    const fixture = (await import("./fixtures/wetherspoons-drinks.sample.json", {
      with: { type: "json" },
    })) as unknown as {
      default: { result: { drinks: Array<{ name: string; productId: number; price: number; currency: string }> } };
    };
    const drink = fixture.default.result.drinks[0]!;
    // Simulate the adapter's per-drink mapping.
    const mapped = {
      externalProductId: String(drink.productId),
      name: drink.name,
      pricePence: toMinorUnits(drink.price),
      currency: "GBP" as const,
    };
    expect(mapped.externalProductId).toMatch(/^\d+$/);
    expect(mapped.name.length).toBeGreaterThan(0);
    expect(Number.isInteger(mapped.pricePence)).toBe(true);
    expect(mapped.pricePence).toBeGreaterThan(0);
  });
});
