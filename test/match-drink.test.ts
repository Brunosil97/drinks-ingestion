import { describe, it, expect } from "vitest";
import { matchDrink, buildCatalogueIndex, type CanonicalDrink } from "../src/core/match/index.js";

const catalogue: CanonicalDrink[] = [
  { id: "guinness", name: "Guinness", category: "beer", subcategory: "stout", brand: "Guinness", abv: 4.2, aliases: ["Guinness Draught", "Guinness Stout"] },
  { id: "neck-oil", name: "Beavertown Neck Oil", category: "beer", subcategory: "ipa", brand: "Beavertown", abv: 4.3, aliases: null },
  { id: "peroni", name: "Peroni Nastro Azzurro", category: "beer", subcategory: "premium_lager", brand: "Peroni", abv: 5.1, aliases: null },
  { id: "punk", name: "BrewDog Punk IPA", category: "beer", subcategory: "ipa", brand: "BrewDog", abv: 5.4, aliases: null },
];

describe("matchDrink deterministic ladder", () => {
  it("uses a known external_product mapping first", () => {
    const m = matchDrink({ rawName: "anything", knownDrinkId: "guinness" }, catalogue);
    expect(m.method).toBe("external_product_map");
    expect(m.drinkId).toBe("guinness");
    expect(m.autoAccept).toBe(true);
  });

  it("matches a known alias (after noise stripping)", () => {
    const m = matchDrink({ rawName: "Guinness Stout (Pint)" }, catalogue);
    expect(m.drinkId).toBe("guinness");
    expect(m.method).toBe("alias");
    expect(m.autoAccept).toBe(true);
  });

  it("matches normalised exact name", () => {
    const m = matchDrink({ rawName: "beavertown neck oil" }, catalogue);
    expect(m.drinkId).toBe("neck-oil");
    expect(m.method).toBe("normalized_exact");
  });

  it("matches brand + name when brand is present", () => {
    const m = matchDrink({ rawName: "Punk IPA", brand: "BrewDog" }, catalogue);
    expect(m.drinkId).toBe("punk");
    expect(m.method).toBe("brand_name");
  });

  it("handles the misspelling case as fuzzy (Azurro -> Azzurro)", () => {
    // The classic example: "Peroni Nastro Azurro 5%" should resolve to Peroni.
    const m = matchDrink({ rawName: "Peroni Nastro Azurro 5%" }, catalogue);
    expect(m.drinkId).toBe("peroni");
    // 0.86 similarity -> below FUZZY_AUTO(0.9): a review candidate, not auto.
    expect(m.autoAccept).toBe(false);
    expect(m.method).toBe("fuzzy");
  });

  it("returns none for an unknown drink", () => {
    const m = matchDrink({ rawName: "Kombucha Sparkle 0%" }, catalogue);
    expect(m.drinkId).toBeNull();
    expect(m.method).toBe("none");
    expect(m.autoAccept).toBe(false);
  });
});

describe("catalogue index produces identical results to a plain-array scan", () => {
  // The index precomputes catalogue-side normalisation for speed (~37x). It must
  // never change WHAT matches — only how fast. Guard against the two drifting.
  const bigCatalogue: CanonicalDrink[] = [
    ...catalogue,
    { id: "af-guinness", name: "Guinness 0.0", category: "beer", subcategory: "alcohol_free_beer", brand: "Guinness", abv: 0, aliases: ["Guinness Zero"] },
    { id: "stella", name: "Stella Artois", category: "beer", subcategory: "premium_lager", brand: "Stella Artois", abv: 4.6, aliases: null },
    { id: "kopp", name: "Kopparberg Mango", category: "cider", subcategory: "fruit_cider", brand: "Kopparberg", abv: 4, aliases: null },
  ];

  const probes: { rawName: string; brand?: string; abv?: number }[] = [
    { rawName: "Guinness" },
    { rawName: "Guinness Draught (Pint)" },
    { rawName: "Guinness 0.0 - Alcohol free" },
    { rawName: "Guinness Zero" },
    { rawName: "Stella Artois 330ml" },
    { rawName: "Punk IPA", brand: "BrewDog" },
    { rawName: "Kopparberg Mango" },
    { rawName: "Peroni Nastro Azurro 5%" },
    { rawName: "Totally Unknown Drink 12345" },
    { rawName: "" },
  ];

  const index = buildCatalogueIndex(bigCatalogue);

  for (const p of probes) {
    it(`"${p.rawName}" matches identically via array and index`, () => {
      expect(matchDrink(p, index)).toEqual(matchDrink(p, bigCatalogue));
    });
  }
});

describe("a drink's own name beats another drink's alias", () => {
  // Accepted reviews of 6 September 2026 left names like these on the wrong drink.
  const drink = (id: string, name: string, aliases: string[] | null = null): CanonicalDrink =>
    ({ id, name, category: "beer", subcategory: "lager", brand: null, abv: null, aliases });
  const clashing = [
    drink("budvar", "Budweiser Budvar", ["Budweiser"]),
    drink("bud", "Budweiser"),
    drink("guinness-00", "Guinness 0.0"),
    drink("guinness-draught-00", "Guinness Draught 0.0"),
  ];

  it.each([
    ["Budweiser", "bud"],
    ["Budweiser (Pint)", "bud"],
    ["Budweiser Budvar", "budvar"],
    ["GUINNESS DRAUGHT 0.0", "guinness-draught-00"], // as written, before normalising drops "draught"
    ["Guinness 0.0 Can", "guinness-00"], // a tie goes to the first
  ])("%s -> %s", (rawName, id) => {
    expect(matchDrink({ rawName }, clashing)).toMatchObject({ drinkId: id, autoAccept: true });
  });
});

describe("0% and 0.0 never cross over to the ordinary drink", () => {
  const drink = (id: string, name: string, subcategory: string, aliases: string[] | null = null): CanonicalDrink =>
    ({ id, name, category: "beer", subcategory, brand: null, abv: null, aliases });
  const mixed = [
    drink("moretti", "Birra Moretti", "premium_lager"),
    drink("san-miguel", "San Miguel", "premium_lager", ["San Miguel 0,0"]),
    drink("cero", "Corona Cero", "alcohol_free_beer"),
    drink("martini-00", "0% Passionfruit Martini", "cocktail"),
    drink("martini", "Passion Fruit Martini", "cocktail", ["Passionfruit Martini"]),
  ];

  it.each([
    ["Birra Moretti 0%", null],
    ["Birra Moretti 0 % Bottle", null],
    ["Birra Moretti 4.0%", "moretti"],
    ["San Miguel 0,0", null],
    ["San Miguel", "san-miguel"], // one alcohol-free alias doesn't make the drink alcohol free
    ["Corona Cero", "cero"],
    ["Corona Cero 0%", "cero"],
    ["Passionfruit Martini", "martini"],
    ["0% Passionfruit Martini", "martini-00"],
  ])("%s -> %s", (rawName, id) => {
    const m = matchDrink({ rawName }, mixed);
    expect(m.autoAccept ? m.drinkId : null).toBe(id);
  });
});
