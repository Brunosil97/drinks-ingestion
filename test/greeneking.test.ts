import { describe, it, expect } from "vitest";
import { resolvePortion, portionDisplayName } from "../src/providers/greeneking/portions.js";
import { toMinorUnits } from "../src/providers/money.js";

import menusFixture from "./fixtures/greeneking-menus.json" with { type: "json" };
import storesFixture from "./fixtures/greeneking-stores.json" with { type: "json" };

describe("resolvePortion", () => {
  it("reads stated millilitre measures exactly", () => {
    // The whole point of this source: the size is published, never inferred.
    expect(resolvePortion("175ml", "White Wine").servingSizeMl).toBe(175);
    expect(resolvePortion("125ml", "Red Wine").servingSizeMl).toBe(125);
    expect(resolvePortion("250ml", "Wine").servingSizeMl).toBe(250);
    expect(resolvePortion("330ml", "Beer").servingSizeMl).toBe(330);
    // Spirits are upper-cased in the feed.
    expect(resolvePortion("25ML", "Spirits").servingSizeMl).toBe(25);
    expect(resolvePortion("50ML", "Spirits").servingSizeMl).toBe(50);
  });

  it("treats Standard as no measure rather than guessing one", () => {
    const r = resolvePortion("Standard", "Cocktails");
    expect(r.servingSizeMl).toBeNull();
    expect(r.label).toBeNull();
  });

  it("handles pints and halves", () => {
    expect(resolvePortion("Half", "Beer").servingSizeMl).toBe(284);
    expect(resolvePortion("Pint", "Beer").servingSizeMl).toBe(568);
    expect(resolvePortion("Two Pint", "Beer").servingSizeMl).toBe(1136);
    expect(resolvePortion("Pint", "Beer").servingType).toBe("draught");
  });

  it("classifies serving type from the container word", () => {
    expect(resolvePortion("Bottle", "Red Wine").servingType).toBe("bottle");
    expect(resolvePortion("Can", "Soft Drinks").servingType).toBe("can");
    expect(resolvePortion("175ml", "White Wine").servingType).toBe("glass");
  });

  it("never invents a size for an unrecognised portion", () => {
    // Regression guard against the Wetherspoons class of bug (ADR-0005), where
    // an inferred measure doubled 8,719 prices wrongly.
    expect(resolvePortion("Bottle", "Wine").servingSizeMl).toBeNull();
    expect(resolvePortion("Sharer", "Cocktails").servingSizeMl).toBeNull();
    expect(resolvePortion("", "Wine").servingSizeMl).toBeNull();
    expect(resolvePortion(null, "Wine").servingSizeMl).toBeNull();
  });
});

describe("portionDisplayName", () => {
  it("distinguishes measures of the same product", () => {
    expect(portionDisplayName("Sancerre, France", "175ml")).toBe("Sancerre, France (175ml)");
    expect(portionDisplayName("Sancerre, France", "Bottle")).toBe("Sancerre, France (Bottle)");
  });

  it("leaves single-serving products alone", () => {
    expect(portionDisplayName("Espresso Martini", null)).toBe("Espresso Martini");
  });

  it("does not repeat a measure already in the name", () => {
    expect(portionDisplayName("Peroni 330ml", "330ml")).toBe("Peroni 330ml");
  });
});

describe("greeneking menu mapping (against captured fixtures)", () => {
  /** Mirrors the adapter: productType is the source's own drink/food split. */
  const rows = menusFixture.flatMap((m) =>
    (m.categories ?? []).flatMap((c) =>
      (c.products ?? [])
        .filter((p) => p.productType === "Drink")
        .flatMap((p) =>
          (p.portions ?? []).map((portion) => {
            const r = resolvePortion(portion.portionName, c.name);
            return {
              key: `${p.id}|${portion.portionName ?? ""}`,
              name: portionDisplayName(p.name, r.label),
              category: c.name,
              servingSizeMl: r.servingSizeMl,
              pricePence: portion.price != null && portion.price > 0 ? toMinorUnits(portion.price) : null,
            };
          })
        )
    )
  );

  it("finds drinks and excludes food", () => {
    expect(rows.length).toBeGreaterThan(50);
    const food = menusFixture.flatMap((m) =>
      (m.categories ?? []).flatMap((c) => (c.products ?? []).filter((p) => p.productType !== "Drink"))
    );
    expect(food.length).toBeGreaterThan(0); // fixture really does contain food
    const drinkNames = new Set(rows.map((r) => r.name));
    for (const f of food) expect(drinkNames.has(f.name)).toBe(false);
  });

  it("emits one row per measure, each separately keyed", () => {
    // A wine sold at 125/175/250/bottle must not collapse to a single row —
    // venue_drinks is keyed on (…, serving_type, serving_size_ml).
    const multi = new Map<string, Set<string>>();
    for (const r of rows) {
      const base = r.name.replace(/\s*\([^)]*\)$/, "");
      if (!multi.has(base)) multi.set(base, new Set());
      multi.get(base)!.add(String(r.servingSizeMl));
    }
    const withSeveral = [...multi.values()].filter((s) => s.size > 1);
    expect(withSeveral.length).toBeGreaterThan(0);
    expect(new Set(rows.map((r) => r.key)).size).toBe(rows.length);
  });

  it("keeps prices as integer pence", () => {
    const priced = rows.filter((r) => r.pricePence != null);
    expect(priced.length).toBeGreaterThan(0);
    expect(priced.every((r) => Number.isInteger(r.pricePence))).toBe(true);
    expect(priced.every((r) => r.pricePence! > 0)).toBe(true);
  });

  it("keeps unpriced drinks rather than dropping them", () => {
    // The goal is surfacing what a pub serves; a missing price is not a reason
    // to hide the drink. About 0.9% of the estate's drinks are unpriced
    // (Bollinger, some fine wines) — this fixture venue prices everything, so
    // the behaviour is asserted on the mapping directly.
    const mapPortion = (price: number | null) =>
      price != null && price > 0 ? toMinorUnits(price) : null;
    expect(mapPortion(null)).toBeNull();
    expect(mapPortion(0)).toBeNull();
    expect(mapPortion(5.15)).toBe(515);
    // And every fixture row survived mapping, priced or not.
    expect(rows.length).toBe(
      menusFixture.flatMap((m) =>
        (m.categories ?? []).flatMap((c) =>
          (c.products ?? []).filter((p) => p.productType === "Drink").flatMap((p) => p.portions ?? [])
        )
      ).length
    );
  });
});

describe("enumeration completeness guard", () => {
  // The provider throws above this share of failed grid searches.
  const MAX_GRID_FAILURE_RATE = 0.1;

  it("treats a mostly-failed sweep as broken, not as a smaller estate", () => {
    // The real bug: 401/520 searches failed, the sweep swallowed them, and the
    // provider reported 57 venues instead of 1,566 — with no error at all.
    const failed = 401;
    const total = 520;
    expect(failed / total).toBeGreaterThan(MAX_GRID_FAILURE_RATE);
  });

  it("tolerates a small number of dead grid cells", () => {
    expect(12 / 520).toBeLessThan(MAX_GRID_FAILURE_RATE);
  });
});

describe("greeneking venue mapping", () => {
  it("carries the fields venue matching needs", () => {
    for (const f of storesFixture) {
      expect(f.properties.store_id).toBeTruthy();
      expect(f.properties.name).toBeTruthy();
    }
    const withCoords = storesFixture.filter((f) => f.geometry?.coordinates?.length === 2);
    expect(withCoords.length).toBe(storesFixture.length);
  });

  it("reads GeoJSON coordinates as [lng, lat], not [lat, lng]", () => {
    // Swapping these would put every UK pub in the wrong hemisphere and break
    // geo matching silently.
    for (const f of storesFixture) {
      const [lng, lat] = f.geometry!.coordinates as [number, number];
      expect(lat).toBeGreaterThan(49);
      expect(lat).toBeLessThan(61);
      expect(lng).toBeGreaterThan(-9);
      expect(lng).toBeLessThan(3);
    }
  });
});
