import {
  getItems,
  getMenus,
  getSections,
  searchVenues,
  type QikServeVenue,
} from "./client.js";
import { flattenSections, isModifierItem } from "./sections.js";
import {
  isFoodItem,
  isPubVenue,
  nameIsExcluded,
  nameLooksLikePub,
  sectionReadsAsPubDrinks,
} from "./pub-filter.js";
import { toMinorUnits } from "../money.js";
import type {
  DrinksProvider,
  ProviderDrinksResult,
  ProviderVenue,
  RawVenueDrink,
} from "../types.js";

/**
 * Brands served by the QikServe (Preoday) ordering platform. One adapter covers
 * all of them — this is the "one provider, many chains" case the platform was
 * built for. The API has no brand/account filter that returns UK estates
 * cleanly, so venues are enumerated by brand name search.
 */
export const QIKSERVE_BRANDS = [
  "Be At One",
  "Walkabout",
  "Yates",
  "Popworld",
  "Common Room",
  // Slug & Lettuce searches as "Slug"; the ampersand form returns nothing.
  "Slug",
  "Tank",
] as const;

/**
 * Venues the feed still reports as live but which have actually closed.
 *
 * QikServe leaves a decommissioned venue's `liveFlag` at 1 with its full menu
 * intact — Walkabout Bristol still serves 536 items — so nothing in the data
 * distinguishes it from a trading pub. Closure is out-of-band knowledge, and
 * this is the only place to encode it.
 *
 * Keep this list short. If it grows, that is a signal to find a real liveness
 * check (e.g. cross-referencing the brand's own store locator) instead.
 */
const CLOSED_VENUE_IDS = new Set<number>([
  16528, // Walkabout Bristol — closed, reported live (user-confirmed 2026-09)
]);

/**
 * Search terms for pubs listed under their OWN name rather than a brand.
 *
 * Stonegate's traditional estate is on QikServe as "The Bricklayers Arms",
 * "Famous Cock Tavern", "Mermaid Tavern" — no brand prefix, so the brand
 * search above never sees them. `/api/venues?name=` is a substring match, so
 * sweeping common pub-sign words enumerates them.
 *
 * This casts a deliberately wide net and lets `isPubVenue` reject the
 * non-pubs it drags in (Wendy's, Bella Italia, bowling alleys); classifying
 * on the name alone is not safe (see pub-filter.ts).
 */
const PUB_NAME_TERMS = [
  "tavern", "arms", "inn", "alehouse", "taproom", "vaults",
  "head", "lion", "crown", "swan", "bell", "horse", "hart", "george",
  "king", "queen", "rose", "royal", "ship", "star", "bull", "fox",
  "eagle", "anchor", "castle", "cross", "oak", "plough", "angel",
  "griffin", "falcon", "bear", "hound", "stag", "boar", "wheatsheaf",
  "windmill", "mill", "bridge", "gate", "white", "black", "red", "green",
  "golden", "old", "jolly", "bluebell", "hope", "station", "farmhouse",
] as const;

/** Politeness bound for the venue sweep. */
const SEARCH_CONCURRENCY = 4;

/** A drink section naming alcohol — a pub always has at least one. */
const ALCOHOL_SECTION =
  /\b(lager|ale|ales|bitter|stout|beer|beers|cider|ciders|spirit|spirits|gin|vodka|rum|whisk(y|ey)|tequila|cocktail|cocktails|wine|wines|pint|pints|draught|draft|prosecco|champagne)\b/i;

/**
 * QikServe / Stonegate provider.
 *
 * Unlike Wetherspoon's, this feed reports **no alcohol units and no serving
 * size**, so prices are stored verbatim as the source states them — there is
 * nothing to infer a half from, and `toPintPrice` correctly declines to
 * normalise without units (see ADR-0005). Note some prices are per bottle
 * (wine), which is faithful to the menu.
 *
 * Menus mix food and drink, so items are filtered by section (./sections.ts).
 */
export class QikServeProvider implements DrinksProvider {
  readonly name = "qikserve";

  /**
   * Live, non-demo UK venues, found two ways:
   *
   *  1. by brand, for the chains (Be At One, Slug & Lettuce, …);
   *  2. by pub-sign words, for pubs listed under their own name.
   *
   * Brand hits are trusted — we know those estates are pubs. Name hits are
   * not: the sweep drags in cafés and fast food from this global platform, so
   * each is admitted only if `getDrinks` later shows a pub-shaped menu
   * (see `isPubVenue`). Filtering there rather than here is deliberate — the
   * menu is the reliable signal, and it is not available until it is fetched.
   */
  async listVenues(): Promise<ProviderVenue[]> {
    const seen = new Set<number>();
    const out: ProviderVenue[] = [];

    const absorb = (venues: QikServeVenue[], brand: string | null): void => {
      for (const v of venues) {
        if (seen.has(v.id)) continue; // a venue can match several searches
        if (v.liveFlag !== 1 || v.demoFlag === 1) continue;
        if (CLOSED_VENUE_IDS.has(v.id)) continue;
        // This platform serves several countries; UK pubs only.
        if ((v.ccy ?? "GBP") !== "GBP") continue;
        // Reject the obvious non-pubs by name now; the rest are judged on
        // their menu once fetched.
        if (!brand && nameIsExcluded(v.name)) continue;
        seen.add(v.id);
        out.push(toProviderVenue(v, brand));
      }
    };

    for (const brand of QIKSERVE_BRANDS) {
      absorb(await searchVenues(brand), brand);
    }

    let cursor = 0;
    await Promise.all(
      Array.from({ length: SEARCH_CONCURRENCY }, async () => {
        for (;;) {
          const term = PUB_NAME_TERMS[cursor++];
          if (!term) return;
          try {
            absorb(await searchVenues(term), null);
          } catch {
            // One dead search term costs a few venues, not the run.
          }
        }
      })
    );

    return out;
  }

  async getDrinks(venue: ProviderVenue): Promise<ProviderDrinksResult> {
    const venueId = Number(venue.externalVenueId);
    const menus = await getMenus(venueId);
    if (menus.length === 0) {
      return { status: "unavailable", reason: "no-menus", drinks: [] };
    }

    const drinks: RawVenueDrink[] = [];
    const seenProductIds = new Set<string>();
    // Signals for the pub test below, gathered while walking the menu.
    let pubSections = 0;
    let servesAlcohol = false;

    for (const menu of menus) {
      // Sections tell us which items are drinks; without them we cannot
      // distinguish a cocktail from a burger, so skip the menu rather than
      // ingest food.
      // Sections nest ("Pints, Bottles & Cans" → "Lager"), and items reference
      // the deepest id, so the tree must be flattened before matching.
      const sections = flattenSections(await getSections(menu.id));
      if (sections.length === 0) continue;

      const drinkSections = sections.filter((s) => s.isDrink);
      const drinkSectionIds = new Set(drinkSections.map((s) => s.id));
      if (drinkSectionIds.size === 0) continue;

      for (const s of drinkSections) {
        if (sectionReadsAsPubDrinks(s.name)) pubSections++;
        if (ALCOHOL_SECTION.test(s.name)) servesAlcohol = true;
      }

      const items = await getItems(menu.id);
      for (const item of items) {
        if (item.sectionId == null || !drinkSectionIds.has(item.sectionId)) continue;
        // Unpriced rows are layout artefacts (images, section headers).
        if (item.price == null || item.price <= 0) continue;
        // "Dash" rows are add-on splashes, not drinks anyone orders.
        if (isModifierItem(item.name)) continue;
        // Food sold from inside a drinks section — "Ale Battered Fish &
        // Chips" leads with a drink word, so the section check cannot catch it.
        if (isFoodItem(item.name)) continue;

        const productId = String(item.id);
        if (seenProductIds.has(productId)) continue; // same item across menus
        seenProductIds.add(productId);

        drinks.push({
          externalProductId: productId,
          name: item.name.trim(),
          // Verbatim source price. This feed carries no alcohol units or serving
          // size, so the core leaves it un-normalised rather than guessing.
          pricePence: toMinorUnits(item.price),
          currency: venue.raw && (venue.raw as QikServeVenue).ccy === "EUR" ? "EUR" : "GBP",
          sourceUrl: `https://order.withqikserve.com/api/items?menuId=${menu.id}`,
          raw: item,
        });
      }
    }

    if (drinks.length === 0) {
      return { status: "unavailable", reason: "no-usable-drinks", drinks: [] };
    }

    // Venues found by brand are known pubs. Venues found by name sweep are not:
    // the menu decides, because a name alone admits cafés and fast food.
    if (!isBrandVenue(venue)) {
      const pub = isPubVenue({
        nameLooksPub: nameLooksLikePub(venue.name),
        nameExcluded: nameIsExcluded(venue.name),
        pubSections,
        drinkCount: drinks.length,
        servesAlcohol,
      });
      if (!pub) {
        return { status: "unavailable", reason: "not-a-pub", drinks: [] };
      }
    }

    return { status: "available", drinks, partial: false };
  }
}

/**
 * True when a venue came from a brand search rather than the name sweep.
 *
 * Brand estates are known pubs, so they skip the pub test. The flag is stamped
 * on the raw payload at discovery because `getDrinks` receives only a
 * `ProviderVenue` and cannot otherwise tell how it was found.
 */
function isBrandVenue(venue: ProviderVenue): boolean {
  const raw = venue.raw as (QikServeVenue & { __brand?: string | null }) | undefined;
  return typeof raw?.__brand === "string";
}

function toProviderVenue(v: QikServeVenue, brand: string | null): ProviderVenue {
  // The API returns the bare brand for some venues ("Walkabout"); qualify it
  // with the town so venue matching has something distinctive to work with.
  const name =
    brand && v.name.trim().toLowerCase() === brand.toLowerCase() && v.city
      ? `${v.name.trim()} ${v.city.trim()}`
      : v.name.trim();

  return {
    externalVenueId: String(v.id),
    name,
    lat: v.latitude ?? null,
    lng: v.longitude ?? null,
    postcode: v.postcode?.trim() || null,
    isClosed: false, // only live venues reach here
    // `__brand` records how this venue was discovered; see isBrandVenue.
    raw: { ...v, __brand: brand },
  };
}
