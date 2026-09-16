import { describe, it, expect } from "vitest";
import { servingFromUnits, toPintPrice, isDraughtCategory } from "../src/core/normalize/pint.js";

describe("servingFromUnits", () => {
  it("classifies a standard half (~1.16 units, e.g. Guinness half)", () => {
    expect(servingFromUnits(1.1644)).toBe("half");
  });
  it("classifies a WEAK-beer half (~0.97 units, e.g. Ruddles Best 3.4%)", () => {
    // Regression: the old 1.0 floor excluded this, leaving Ruddles at the
    // half price (£1.10) while the Wetherspoon's app showed the pint (£2.20).
    expect(servingFromUnits(0.9656)).toBe("half");
  });
  it("classifies a standard pint (~2.3 units)", () => {
    expect(servingFromUnits(2.33)).toBe("pint");
  });
  it("classifies a weak pint (~1.93 units, e.g. Bud Light / Worthington's)", () => {
    expect(servingFromUnits(1.9312)).toBe("pint");
  });
  it("leaves genuinely ambiguous / out-of-range values unclassified", () => {
    expect(servingFromUnits(1.74)).toBeNull(); // in the observed empty gap
    expect(servingFromUnits(0.03)).toBeNull(); // 0.0 alcohol-free
    expect(servingFromUnits(9.0)).toBeNull(); // sharer / bottle of wine
    expect(servingFromUnits(null)).toBeNull();
  });
});

describe("isDraughtCategory", () => {
  it("only beer and cider are sold by the half/pint", () => {
    expect(isDraughtCategory("beer")).toBe(true);
    expect(isDraughtCategory("cider")).toBe(true);
    expect(isDraughtCategory("spirits")).toBe(false);
    expect(isDraughtCategory("wine")).toBe(false);
    expect(isDraughtCategory("cocktails_rtds")).toBe(false);
    expect(isDraughtCategory(null)).toBe(false);
  });
});

describe("toPintPrice", () => {
  it("doubles a half to a pint and flags it approximate", () => {
    // Guinness half £2.55 @ 1.16 units -> pint £5.10, approx.
    expect(toPintPrice(255, 1.1644, "beer")).toEqual({
      pricePence: 510,
      servingSizeMl: 568,
      approxPint: true,
    });
  });

  it("doubles a WEAK-beer half (Ruddles £1.10 @ 0.97u -> £2.20)", () => {
    expect(toPintPrice(110, 0.9656, "beer")).toEqual({
      pricePence: 220,
      servingSizeMl: 568,
      approxPint: true,
    });
  });

  it("passes a pint through unchanged, not approximate", () => {
    expect(toPintPrice(510, 2.33, "beer")).toEqual({
      pricePence: 510,
      servingSizeMl: 568,
      approxPint: false,
    });
    // Bud Light: a weak pint, must NOT be doubled.
    expect(toPintPrice(249, 1.9312, "beer")).toEqual({
      pricePence: 249,
      servingSizeMl: 568,
      approxPint: false,
    });
  });

  it("NEVER normalises non-draught categories, even at half-like unit counts", () => {
    // A 25ml Malibu (~0.9u) and a half of weak ale (~0.97u) are indistinguishable
    // by units alone — only the category separates them. Doubling a spirit into a
    // "per pint" price would be nonsense.
    expect(toPintPrice(460, 0.9, "spirits")).toBeNull();
    expect(toPintPrice(210, 0.75, "spirits")).toBeNull(); // Limoncello
    expect(toPintPrice(395, 0.875, "cocktails_rtds")).toBeNull(); // Strikabomb
    expect(toPintPrice(384, 1.925, "wine")).toBeNull(); // Prosecco
    expect(toPintPrice(300, 1.2, null)).toBeNull(); // unmatched drink
  });

  it("applies to cider as well as beer", () => {
    expect(toPintPrice(249, 1.28, "cider")?.approxPint).toBe(true);
  });

  it("returns null when the serving can't be classified", () => {
    expect(toPintPrice(325, 0.0269, "beer")).toBeNull(); // alcohol-free
    expect(toPintPrice(1734, 9.0, "beer")).toBeNull(); // sharer
  });

  it("returns null when there is no price", () => {
    expect(toPintPrice(null, 2.3, "beer")).toBeNull();
  });

  it("rejects zero/negative prices (feed uses 0 for unpurchasable items)", () => {
    expect(toPintPrice(0, 1.2, "beer")).toBeNull();
    expect(toPintPrice(0, 2.3, "beer")).toBeNull();
    expect(toPintPrice(-100, 2.3, "beer")).toBeNull();
  });
});
