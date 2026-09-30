import {
  getItems,
  getMenus,
  getSections,
  searchVenues,
  type QikServeVenue,
} from "./client.js";
import { flattenSections, isModifierItem } from "./sections.js";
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

  /** Only live, non-demo venues with usable coordinates. */
  async listVenues(): Promise<ProviderVenue[]> {
    const seen = new Set<number>();
    const out: ProviderVenue[] = [];

    for (const brand of QIKSERVE_BRANDS) {
      const venues = await searchVenues(brand);
      for (const v of venues) {
        if (seen.has(v.id)) continue; // a venue can match several brand searches
        if (v.liveFlag !== 1 || v.demoFlag === 1) continue;
        if (CLOSED_VENUE_IDS.has(v.id)) continue;
        seen.add(v.id);
        out.push(toProviderVenue(v, brand));
      }
    }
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

    for (const menu of menus) {
      // Sections tell us which items are drinks; without them we cannot
      // distinguish a cocktail from a burger, so skip the menu rather than
      // ingest food.
      // Sections nest ("Pints, Bottles & Cans" → "Lager"), and items reference
      // the deepest id, so the tree must be flattened before matching.
      const sections = flattenSections(await getSections(menu.id));
      if (sections.length === 0) continue;

      const drinkSectionIds = new Set(
        sections.filter((s) => s.isDrink).map((s) => s.id)
      );
      if (drinkSectionIds.size === 0) continue;

      const items = await getItems(menu.id);
      for (const item of items) {
        if (item.sectionId == null || !drinkSectionIds.has(item.sectionId)) continue;
        // Unpriced rows are layout artefacts (images, section headers).
        if (item.price == null || item.price <= 0) continue;
        // "Dash" rows are add-on splashes, not drinks anyone orders.
        if (isModifierItem(item.name)) continue;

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
    return { status: "available", drinks, partial: false };
  }
}

function toProviderVenue(v: QikServeVenue, brand: string): ProviderVenue {
  // The API returns the bare brand for some venues ("Walkabout"); qualify it
  // with the town so venue matching has something distinctive to work with.
  const name =
    v.name.trim().toLowerCase() === brand.toLowerCase() && v.city
      ? `${v.name.trim()} ${v.city.trim()}`
      : v.name.trim();

  return {
    externalVenueId: String(v.id),
    name,
    lat: v.latitude ?? null,
    lng: v.longitude ?? null,
    postcode: v.postcode?.trim() || null,
    isClosed: false, // only live venues reach here
    raw: v,
  };
}
