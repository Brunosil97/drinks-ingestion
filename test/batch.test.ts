import { describe, it, expect } from "vitest";
import { prepareDrinks, identityKey } from "../src/core/persist/batch.js";
import type { RawVenueDrink } from "../src/providers/types.js";
import type { DrinkMatch } from "../src/core/match/index.js";

const noMatch: DrinkMatch = { drinkId: null, method: "none", confidence: 0, autoAccept: false };
const matched = (id: string): DrinkMatch => ({ drinkId: id, method: "alias", confidence: 0.98, autoAccept: true });

describe("identityKey", () => {
  it("keys by drink_id when present, else raw_name", () => {
    expect(identityKey("d1", "Guinness", "draught", 568)).toBe("draught|d1|568");
    expect(identityKey(null, "Guinness", "draught", null)).toBe("draught|Guinness|-1");
  });
});

describe("prepareDrinks", () => {
  const drinks: RawVenueDrink[] = [
    { name: "Guinness", pricePence: 415 },
    { name: "Guinness", pricePence: 415 }, // duplicate within one feed
    { name: "Neck Oil", pricePence: 590 },
  ];

  it("collapses duplicate identities within a single feed", () => {
    const prepared = prepareDrinks(
      drinks,
      (raw) => (raw.name === "Guinness" ? matched("guinness") : noMatch),
      () => ({ servingType: "draught", servingSizeMl: null })
    );
    // 2 Guinness collapse to 1; Neck Oil separate => 2 total
    expect(prepared.length).toBe(2);
    expect(prepared.map((p) => p.raw.name).sort()).toEqual(["Guinness", "Neck Oil"]);
  });

  it("collapses CASE-VARIANT duplicates within one feed", () => {
    // Regression: "Flävar blueberry & Lemon" vs "& lemon" became two canonical
    // drinks, splitting venues and favourites across both.
    const prepared = prepareDrinks(
      [
        { name: "Flävar blueberry & Lemon", pricePence: 300 },
        { name: "Flävar blueberry & lemon", pricePence: 300 },
      ],
      () => noMatch,
      () => ({ servingType: "draught", servingSizeMl: null })
    );
    expect(prepared.length).toBe(1);
  });

  it("carries the match + serving through", () => {
    const prepared = prepareDrinks(
      [{ name: "Guinness", pricePence: 415 }],
      () => matched("guinness"),
      () => ({ servingType: "draught", servingSizeMl: 568 })
    );
    expect(prepared[0]!.match.drinkId).toBe("guinness");
    expect(prepared[0]!.servingSizeMl).toBe(568);
    expect(prepared[0]!.identityKey).toBe("draught|guinness|568");
  });
});
