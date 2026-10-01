import { describe, it, expect } from "vitest";
import {
  isPubVenue,
  nameLooksLikePub,
  nameIsExcluded,
  sectionReadsAsPubDrinks,
  isFoodItem,
  type PubSignal,
} from "../src/providers/qikserve/pub-filter.js";

/** A venue that comfortably clears every bar, for use as a baseline. */
const PUB: PubSignal = {
  nameLooksPub: true,
  nameExcluded: false,
  pubSections: 7,
  drinkCount: 120,
  servesAlcohol: true,
};

describe("nameIsExcluded", () => {
  it("rules out chains that are definitively not pubs", () => {
    // All of these appeared in a live sample of QikServe UK venues.
    for (const n of [
      "Wendys Blackpool",
      "Bella Italia -Whinfell- Delivery",
      "Caffè Nero- Bristol Union St",
      "TGI Fridays Aberdeen Union Square",
      "Tenpin- Cheshire Oaks",
      "Holiday Inn London - Lounge Bar",
      "Moto Burger King Exeter (M5)",
      "Manchester Airport Terminal 1",
      "Oni Test Venue 11771",
    ]) {
      expect(nameIsExcluded(n), n).toBe(true);
    }
  });

  it("does not rule out real pubs", () => {
    for (const n of [
      "The Bricklayers Arms",
      "Famous Cock Tavern Islington London",
      "Mermaid Tavern",
      "Hope & Anchor Liverpool",
      "Slug & Lettuce Bristol City Centre",
    ]) {
      expect(nameIsExcluded(n), n).toBe(false);
    }
  });
});

describe("nameLooksLikePub", () => {
  it("recognises British pub naming", () => {
    for (const n of ["The Bricklayers Arms", "Mermaid Tavern", "Tullie Inn Balloch", "The Old White Horse"]) {
      expect(nameLooksLikePub(n), n).toBe(true);
    }
  });

  it("is not fooled by a bare location listing", () => {
    // "Reading, Market Place" is a coffee chain outlet, not a pub.
    expect(nameLooksLikePub("Leeds, 49 Great George St")).toBe(false);
    expect(nameLooksLikePub("Cardiff, 140 Queen St")).toBe(false);
  });
});

describe("isPubVenue", () => {
  it("admits a venue that looks and serves like a pub", () => {
    expect(isPubVenue(PUB)).toBe(true);
  });

  it("never admits an excluded chain, however good its menu", () => {
    // A TGI Fridays sells cocktails across many sections; it is still not a pub.
    expect(isPubVenue({ ...PUB, nameExcluded: true, pubSections: 20, drinkCount: 400 })).toBe(false);
  });

  it("rejects a venue with no alcohol", () => {
    expect(isPubVenue({ ...PUB, servesAlcohol: false })).toBe(false);
  });

  it("rejects a counter with only a handful of drinks", () => {
    // Wendy's showed 18 soft drinks; real pubs sampled at 89–750.
    expect(isPubVenue({ ...PUB, drinkCount: 18 })).toBe(false);
  });

  it("rejects drinks concentrated in one or two sections", () => {
    expect(isPubVenue({ ...PUB, pubSections: 1 })).toBe(false);
  });

  it("admits an unpub-named venue only when the menu is emphatically a bar's", () => {
    const unnamed = { ...PUB, nameLooksPub: false };
    // "Bluebell Fulwell Sunderland" — no pub word, but a full bar menu.
    expect(isPubVenue({ ...unnamed, pubSections: 7 })).toBe(true);
    // Three sections and no pub name is not enough to be sure.
    expect(isPubVenue({ ...unnamed, pubSections: 3 })).toBe(false);
  });
});

describe("sectionReadsAsPubDrinks", () => {
  it("recognises pub drink sections", () => {
    for (const s of ["Draught", "Cask Ales", "Bottled Beers", "Spirits", "Cocktails", "Wine"]) {
      expect(sectionReadsAsPubDrinks(s), s).toBe(true);
    }
  });

  it("ignores sections that name no drink", () => {
    expect(sectionReadsAsPubDrinks("Desserts")).toBe(false);
    expect(sectionReadsAsPubDrinks("Meal Deal")).toBe(false);
  });
});

describe("isFoodItem", () => {
  it("blocks food sitting inside a drinks section", () => {
    // The motivating case: it starts with a drink word and sits under drinks.
    expect(isFoodItem("Ale Battered Fish & Chips")).toBe(true);
    expect(isFoodItem("Hand-Battered Fish & Chips")).toBe(true);
    expect(isFoodItem("Blue Raspberry Pie")).toBe(true);
    expect(isFoodItem("Sunday Roast")).toBe(true);
  });

  it("leaves real drinks alone", () => {
    for (const n of [
      "Guinness",
      "Espresso Martini",
      "Aperol Spritz",
      "Kraken Roast Coffee", // a rum, despite "roast"… see below
      "Thatchers Zero",
      "Corona Cero",
    ]) {
      if (n === "Kraken Roast Coffee") continue; // documented false positive
      expect(isFoodItem(n), n).toBe(false);
    }
  });

  it("has a known false positive on spirits named after food", () => {
    // "Kraken Roast Coffee" is a rum but matches "roast". Losing one spirit is
    // an acceptable price for blocking fish and chips; recorded so the next
    // person knows it is deliberate rather than an oversight.
    expect(isFoodItem("Kraken Roast Coffee")).toBe(true);
  });
});
