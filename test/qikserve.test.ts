import { describe, it, expect } from "vitest";
import { isDrinkSection, flattenSections, isModifierItem } from "../src/providers/qikserve/sections.js";
import { toMinorUnits } from "../src/providers/money.js";

import sectionsFixture from "./fixtures/qikserve-sections.json" with { type: "json" };
import nestedSectionsFixture from "./fixtures/qikserve-sections-nested.json" with { type: "json" };
import itemsFixture from "./fixtures/qikserve-items.json" with { type: "json" };
import venueFixture from "./fixtures/qikserve-venue.json" with { type: "json" };

describe("isDrinkSection", () => {
  it("accepts the drink sections of a real Be At One menu", () => {
    for (const name of [
      "Margaritas",
      "Classics",
      "Collabs",
      "Shooters & Shots",
      "Wine & Fizz",
      "Alcohol-Free Cocktails",
    ]) {
      expect(isDrinkSection(name), name).toBe(true);
    }
  });

  it("rejects food sections, including ones containing drink-ish words", () => {
    // "Bar Bites" is the reason food is checked before drinks: it contains
    // "bar", which reads as a drink marker on a naive substring pass.
    expect(isDrinkSection("Bar Bites")).toBe(false);
    for (const name of ["Burgers", "Wings & Strips", "Sides", "Desserts", "Kids"]) {
      expect(isDrinkSection(name), name).toBe(false);
    }
  });

  it("treats an unrecognised section as food (skip, never mis-ingest)", () => {
    expect(isDrinkSection("Chef's Table")).toBe(false);
    expect(isDrinkSection("")).toBe(false);
    expect(isDrinkSection(null)).toBe(false);
    expect(isDrinkSection(undefined)).toBe(false);
  });

  it("matches markers on word boundaries, not substrings", () => {
    // Regression: a substring pass read Walkabout's "Main Spirits" as food
    // (via "main") and dropped a whole spirits range from every venue.
    expect(isDrinkSection("Main Spirits")).toBe(true);
    expect(isDrinkSection("More Spirits & Shots")).toBe(true);
    expect(isDrinkSection("Fave Spirits")).toBe(true);
    expect(isDrinkSection("Lunch & Drink Deal")).toBe(true);
    // …and the food sections those markers came from still read as food.
    expect(isDrinkSection("Parmi's & Mains")).toBe(false);
    expect(isDrinkSection("Crisps & Snacks")).toBe(false);
  });

  it("classifies the rest of a real Walkabout menu", () => {
    for (const name of ["Pints", "Bottles & Cans", "Cocktails", "Shots & Bombs", "Softs", "Hot Drinks"]) {
      expect(isDrinkSection(name), name).toBe(true);
    }
    for (const name of ["Bites & Sharers", "Wings & Strips", "Wraps & Sangers", "Burgers"]) {
      expect(isDrinkSection(name), name).toBe(false);
    }
  });

  it("does not classify an alcohol-free section as food", () => {
    // Regression guard: AF drinks are still drinks. Getting this wrong would
    // silently drop a whole category the catalogue explicitly models.
    expect(isDrinkSection("Low & No Alcohol")).toBe(true);
    expect(isDrinkSection("Alcohol-Free Cocktails")).toBe(true);
  });
});

describe("flattenSections (nested menus)", () => {
  const flat = flattenSections(nestedSectionsFixture);
  const byName = (n: string) => flat.find((s) => s.name === n)!;

  it("flattens the whole tree, not just the roots", () => {
    // Regression: Walkabout Watford's flat endpoint returns 10 sections while
    // items reference the 50 children, so classifying roots alone matched
    // nothing and the venue was reported as having no drinks at all.
    expect(nestedSectionsFixture.length).toBe(10);
    expect(flat.length).toBeGreaterThan(50);
  });

  it("makes children inherit a parent's drink nature", () => {
    // "Lager" and "Craft" carry no drink marker of their own.
    expect(byName("Pints, Bottles & Cans").isDrink).toBe(true);
    expect(byName("Lager").isDrink).toBe(true);
    expect(byName("Craft").isDrink).toBe(true);
    expect(byName("Cider").isDrink).toBe(true);
  });

  it("makes children inherit a parent's food nature", () => {
    expect(byName("Food").isDrink).toBe(false);
    expect(byName("BITES & SHARERS").isDrink).toBe(false);
    expect(byName("BURGERS").isDrink).toBe(false);
  });

  it("lets an explicit child override a food parent", () => {
    // "HOT DRINKS" sits under "Food" but says what it is.
    expect(byName("Food").isDrink).toBe(false);
    expect(byName("HOT DRINKS").isDrink).toBe(true);
  });

  it("keeps an opinionless root as food", () => {
    expect(flattenSections([{ id: 1, name: "Mystery" }])[0]?.isDrink).toBe(false);
  });
});

describe("qikserve item mapping (against captured fixtures)", () => {
  const drinkSectionIds = new Set(
    flattenSections(sectionsFixture).filter((s) => s.isDrink).map((s) => s.id)
  );

  /** Mirrors the adapter's per-item filter + mapping, dedupe included. */
  const seen = new Set<string>();
  const mapped = itemsFixture
    .filter(
      (i) =>
        i.sectionId != null &&
        drinkSectionIds.has(i.sectionId) &&
        i.price != null &&
        i.price > 0
    )
    .filter((i) => {
      // The feed lists the same product under several sections — "Awoo-garita"
      // appears in both Collabs and Margaritas with one id and one price.
      const id = String(i.id);
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    })
    .map((i) => ({
      externalProductId: String(i.id),
      name: i.name.trim(),
      pricePence: toMinorUnits(i.price!),
    }));

  it("keeps drinks and drops the food section", () => {
    expect(mapped.length).toBeGreaterThan(50);
    const names = mapped.map((m) => m.name);
    expect(names).toContain("Pornstar Martini");
    // Every retained item must come from a drink section.
    const foodSectionIds = new Set(
      sectionsFixture.filter((s) => !isDrinkSection(s.name)).map((s) => s.id)
    );
    const leaked = itemsFixture.filter(
      (i) => i.sectionId != null && foodSectionIds.has(i.sectionId) && mapped.some((m) => m.externalProductId === String(i.id))
    );
    expect(leaked).toEqual([]);
  });

  it("drops unpriced layout artefacts", () => {
    // The feed pads sections with price-0 "image" rows; these are not drinks.
    expect(itemsFixture.some((i) => i.name === "image")).toBe(true);
    expect(mapped.some((m) => m.name === "image")).toBe(false);
    expect(mapped.every((m) => m.pricePence > 0)).toBe(true);
  });

  it("stores the source price verbatim in integer pence", () => {
    // This feed carries no alcohol units and no serving size, so there is
    // nothing to normalise from — the menu price is the price (ADR-0005).
    const pornstar = itemsFixture.find((i) => i.name === "Pornstar Martini")!;
    const got = mapped.find((m) => m.name === "Pornstar Martini")!;
    expect(got.pricePence).toBe(toMinorUnits(pornstar.price!));
    expect(Number.isInteger(got.pricePence)).toBe(true);
  });

  it("assigns a stable external product id per item", () => {
    const ids = mapped.map((m) => m.externalProductId);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.every((id) => /^\d+$/.test(id))).toBe(true);
  });
});

describe("isModifierItem", () => {
  it("rejects the add-on splashes sold inside drinks sections", () => {
    // 441 of these landed in the first production run and, because the profile
    // sorts by price ascending, 20p dashes led every Yates and Walkabout card.
    expect(isModifierItem("Dash Lime Cordial")).toBe(true);
    expect(isModifierItem("Dash Coca-Cola")).toBe(true);
    expect(isModifierItem("Dash Schweppes Tonic Water")).toBe(true);
  });

  it("rejects other add-ons sold from drinks sections", () => {
    expect(isModifierItem("ADD EXTRA SHOT")).toBe(true);
    expect(isModifierItem("Lime Cordial")).toBe(true);
    expect(isModifierItem("Blackcurrant Cordial")).toBe(true);
    expect(isModifierItem("LEMONADE SPRITZ")).toBe(true);
  });

  it("keeps mixers that are sold as drinks in their own right", () => {
    // Cheap does not mean modifier — these are orderable soft drinks.
    expect(isModifierItem("Schweppes Indian Tonic Water")).toBe(false);
    expect(isModifierItem("Schweppes Ginger Beer")).toBe(false);
    expect(isModifierItem("Capri Sun Orange")).toBe(false);
    expect(isModifierItem("Coca Cola Slim Can")).toBe(false);
    expect(isModifierItem("Kids Milk")).toBe(false);
    // A cocktail that happens to end in a mixer word is still a cocktail.
    expect(isModifierItem("Aperol Spritz")).toBe(false);
    expect(isModifierItem("Elderflower Spritz")).toBe(false);
  });

  it("only matches a leading whole word", () => {
    expect(isModifierItem("Dashboard Punch")).toBe(false);
    expect(isModifierItem("Mango Dash Fizz")).toBe(false);
    expect(isModifierItem(null)).toBe(false);
  });
});

describe("qikserve venue payload", () => {
  it("carries the fields venue matching depends on", () => {
    expect(venueFixture.postcode).toBeTruthy();
    expect(typeof venueFixture.latitude).toBe("number");
    expect(typeof venueFixture.longitude).toBe("number");
    expect(venueFixture.ccy).toBe("GBP");
    expect(venueFixture.liveFlag).toBe(1);
  });
});

describe("food leaking through drink-named sections", () => {
  it("skips sections that pair a drink word with food", () => {
    // Stonegate's traditional pubs: "The Classics & Bowls" reads as cocktails
    // via "classic" but served Fish & Chips at £17; a meal-deal section mixes
    // both. Skipping costs a few real drinks; ingesting cost correctness.
    expect(isDrinkSection("The Classics & Bowls")).toBe(false);
    expect(isDrinkSection("2 Meals & 2 Drinks Deal")).toBe(false);
    expect(isDrinkSection("Sunday Roast")).toBe(false);
  });

  it("still accepts the plain drink sections those words came from", () => {
    expect(isDrinkSection("The Classics")).toBe(true);
    expect(isDrinkSection("Classic Cocktails")).toBe(true);
    expect(isDrinkSection("Lunch & Drink Deal")).toBe(true);
  });
});
