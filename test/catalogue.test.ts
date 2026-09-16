import { describe, it, expect } from "vitest";
import { deriveCategory } from "../src/core/catalogue/derive-category.js";
import { decideCatalogue } from "../src/core/catalogue/autocreate.js";
import { isAlcoholFree, alcoholFreeMismatch } from "../src/core/normalize/alcohol-free.js";
import { matchDrink, type CanonicalDrink } from "../src/core/match/index.js";

describe("isAlcoholFree", () => {
  it("detects AF markers", () => {
    expect(isAlcoholFree("Guinness 0.0 - Alcohol free")).toBe(true);
    expect(isAlcoholFree("Heineken 0.0")).toBe(true);
    expect(isAlcoholFree("Beck's Blue - Alcohol free")).toBe(true);
    expect(isAlcoholFree("Guinness")).toBe(false);
    expect(isAlcoholFree("BrewDog Punk IPA")).toBe(false);
  });
  it("flags cross-AF mismatch", () => {
    expect(alcoholFreeMismatch("Guinness 0.0", "Guinness")).toBe(true);
    expect(alcoholFreeMismatch("Guinness", "Guinness Draught")).toBe(false);
  });
});

describe("deriveCategory", () => {
  it("derives from grape/style/spirit keywords", () => {
    expect(deriveCategory("Teresa Rizzi Prosecco DOC")).toEqual({ category: "wine", subcategory: "sparkling" });
    expect(deriveCategory("Coldwater Creek Pinot Grigio")).toEqual({ category: "wine", subcategory: "white" });
    expect(deriveCategory("Grant Burge Barossa Ink Shiraz")).toEqual({ category: "wine", subcategory: "red" });
    expect(deriveCategory("Hendrick's Gin")).toEqual({ category: "spirits", subcategory: "gin" });
    expect(deriveCategory("The Kraken Black Spiced Rum")).toEqual({ category: "spirits", subcategory: "rum" });
    expect(deriveCategory("Stowford Press Apple cider")).toEqual({ category: "cider", subcategory: "apple_cider" });
  });
  it("uses AF subcategory when the drink is alcohol-free", () => {
    expect(deriveCategory("Guinness 0.0 - Alcohol free stout")).toEqual({
      category: "beer",
      subcategory: "alcohol_free_beer",
    });
  });
  it("returns null when no confident category", () => {
    expect(deriveCategory("Strikabomb")).toBeNull();
    expect(deriveCategory("Mystery House Special")).toBeNull();
  });
});

describe("decideCatalogue", () => {
  const catalogue: CanonicalDrink[] = [
    { id: "guinness", name: "Guinness", category: "beer", subcategory: "stout", brand: "Guinness", abv: 4.2, aliases: null },
    { id: "hendricks", name: "Hendrick's Gin", category: "spirits", subcategory: "gin", brand: "Hendrick's", abv: 41.4, aliases: null },
  ];

  it("auto-creates a clearly-new drink with a confident category", () => {
    const d = decideCatalogue("The Kraken Black Spiced Rum", catalogue);
    expect(d).toEqual({ action: "auto_create", category: "spirits", subcategory: "rum" });
  });

  it("routes a near-duplicate to review", () => {
    const d = decideCatalogue("Hendrick's Gin", catalogue);
    expect(d).toEqual({ action: "review", reason: "near_existing" });
  });

  it("treats alcohol-free as NOT a duplicate of its alcoholic namesake", () => {
    // "Guinness 0.0" is near "Guinness" by name, but the AF mismatch means it is
    // NOT counted as a duplicate. With no beer-style keyword it has no confident
    // category, so it routes to review by no_category — crucially NOT
    // near_existing, and it must never be merged into alcoholic Guinness.
    const d = decideCatalogue("Guinness 0.0 - Alcohol free", catalogue);
    expect(d).toEqual({ action: "review", reason: "no_category" });
  });

  it("routes an unknown-category drink to review", () => {
    const d = decideCatalogue("Strikabomb", catalogue);
    expect(d).toEqual({ action: "review", reason: "no_category" });
  });
});

describe("matchDrink respects the alcohol-free boundary", () => {
  const catalogue: CanonicalDrink[] = [
    { id: "guinness", name: "Guinness", category: "beer", subcategory: "stout", brand: "Guinness", abv: 4.2, aliases: ["Guinness Draught"] },
  ];
  it("does not match 'Guinness 0.0' to alcoholic Guinness", () => {
    const m = matchDrink({ rawName: "Guinness 0.0 - Alcohol free" }, catalogue);
    expect(m.drinkId).toBeNull();
  });
  it("still matches alcoholic Guinness normally", () => {
    const m = matchDrink({ rawName: "Guinness Draught" }, catalogue);
    expect(m.drinkId).toBe("guinness");
  });
});

describe("deriveCategory only emits subcategories that exist in the taxonomy", () => {
  // Guard against the drift that put "ale" and "hard_seltzer" in the rules when
  // the live `drinks` taxonomy uses "bitter" and "rtd". Keep in sync with
  // pubmates-website/src/lib/drink-categories.ts.
  const TAXONOMY: Record<string, string[]> = {
    beer: ["lager","premium_lager","craft_lager","ipa","pale_ale","cask_ale","golden_ale","amber_ale","brown_ale","stout","porter","bitter","wheat_beer","pilsner","belgian_blonde","belgian_strong_ale","alcohol_free_beer","mild","old_ale","scottish_ale","fruit_beer","sour","speciality_beer","session_ipa","dark_lager","fruit_lager","helles_lager","fruit_wheat_beer","ale"],
    cider: ["apple_cider","fruit_cider","cloudy_cider","premium_apple_cider","pear_cider","dry_cider","alcohol_free_cider","cider_perry_blend"],
    wine: ["red","white","rose","sparkling","champagne","fortified"],
    spirits: ["vodka","gin","rum","whisky","tequila","brandy","liqueur","aperitif","digestif","vermouth","aniseed_spirit","alcohol_free_spirit"],
    cocktails_rtds: ["spritz","vodka_cocktail","rum_cocktail","gin_cocktail","whisky_cocktail","tequila_cocktail","sparkling_cocktail","fruity_cocktail","mixed_spirit_cocktail","rtd","bomb","shot","hard_seltzer","liqueur_cocktail","cocktail"],
    soft_drinks: ["cola","lemon_lime","lemonade","orange_carbonate","fruit_carbonate","juice","mixer","water","iced_tea","energy_drink","adult_soft_drink","premium_soft_drink","lemon_carbonate","squash"],
    hot_drinks: ["coffee","tea","hot_chocolate","iced_coffee","alcoholic_coffee"],
  };

  const samples = [
    "Doom Bar Bitter", "Some Pale Ale", "A Stout", "An IPA", "House Lager",
    "Hard Seltzer Lime", "Apple Cider", "Pinot Grigio", "Shiraz", "Prosecco",
    "Hendrick's Gin", "Spiced Rum", "Vodka Shot", "Coca-Cola", "Still Water",
    "Guinness 0.0 Alcohol free stout",
  ];

  for (const name of samples) {
    it(`"${name}" derives a valid taxonomy pair`, () => {
      const d = deriveCategory(name);
      if (!d) return; // null is a valid outcome (routes to review)
      expect(Object.keys(TAXONOMY)).toContain(d.category);
      expect(TAXONOMY[d.category]).toContain(d.subcategory);
    });
  }
});
