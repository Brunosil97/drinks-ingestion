import {
  getMenus,
  searchStores,
  WOOSMAP_MAX_RESPONSES,
  type GreeneKingMenu,
  type StoreFeature,
} from "./client.js";
import { portionDisplayName, resolvePortion } from "./portions.js";
import { toMinorUnits } from "../money.js";
import type {
  DrinksProvider,
  ProviderDrinksResult,
  ProviderVenue,
  RawVenueDrink,
} from "../types.js";

/**
 * Greene King provider.
 *
 * Venues come from the Woosmap store locator; drinks from the site's own menu
 * API, which tags every product `productType: "Drink"` or `"Other"`. That flag
 * removes the food/drink guessing QikServe needs (see qikserve/sections.ts) —
 * classification is the source's, not ours.
 *
 * Two things to know about the data:
 *  - Roughly 30% of venues publish a drinks menu; the rest list food only.
 *    That is the source's choice, not a fetch failure.
 *  - It is a wine and cocktail feed. Draught beer is almost entirely absent,
 *    because Greene King does not publish per-pub draught prices anywhere
 *    outside its authenticated app.
 *
 * Prices are taken verbatim: this source states serving sizes, so unlike
 * Wetherspoons there is nothing to infer (ADR-0005) and `toPintPrice` is not
 * involved.
 */
export class GreeneKingProvider implements DrinksProvider {
  readonly name = "greeneking";

  /**
   * Enumerate the estate by sweeping a national grid.
   *
   * Woosmap returns at most 100 venues per search, so a saturated point is
   * hiding venues behind it and gets subdivided into four tighter searches.
   * Sweeping until nothing saturates is what makes this complete rather than
   * "however many the first pass happened to return".
   */
  async listVenues(): Promise<ProviderVenue[]> {
    const stores = new Map<string, ProviderVenue>();

    const absorb = (features: StoreFeature[]): boolean => {
      for (const f of features) {
        const v = toProviderVenue(f);
        if (v && !stores.has(v.externalVenueId)) stores.set(v.externalVenueId, v);
      }
      return features.length >= WOOSMAP_MAX_RESPONSES;
    };

    // Coarse pass: a grid covering Great Britain and Northern Ireland.
    const coarse: GridPoint[] = [];
    for (let lat = 49.9; lat <= 59.0; lat += 0.35) {
      for (let lng = -7.5; lng <= 2.0; lng += 0.5) coarse.push({ lat, lng, radius: 30_000 });
    }
    let { saturated, failed } = await this.sweep(coarse, absorb);
    const failureRate = failed / coarse.length;
    if (failureRate > MAX_GRID_FAILURE_RATE) {
      throw new Error(
        `GreeneKing enumeration unreliable: ${failed}/${coarse.length} grid searches failed ` +
          `(${(failureRate * 100).toFixed(0)}%). Refusing to report a partial estate as complete.`
      );
    }

    // Subdivide anything that hit the cap. Three rounds takes a 30km cell to
    // under 4km, which cleared every UK city in testing.
    for (let round = 1; round <= 3 && saturated.length > 0; round++) {
      const next: GridPoint[] = [];
      const offset = 0.35 / 2 ** round;
      const radius = Math.round(30_000 / 2 ** round);
      for (const p of saturated) {
        for (const dlat of [-offset, offset]) {
          for (const dlng of [-offset, offset]) {
            next.push({ lat: p.lat + dlat, lng: p.lng + dlng, radius });
          }
        }
      }
      ({ saturated } = await this.sweep(next, absorb));
    }

    return [...stores.values()];
  }

  /**
   * Run grid points with bounded concurrency; returns the saturated ones.
   *
   * Failures are counted and reported rather than swallowed. A silently
   * ignored failure here does not look like an error — it looks like a smaller
   * estate, which is how an early run enumerated 57 venues and reported
   * success. If a large share of the grid fails, the enumeration is not
   * trustworthy and the caller is told.
   */
  private async sweep(
    points: GridPoint[],
    absorb: (features: StoreFeature[]) => boolean
  ): Promise<{ saturated: GridPoint[]; failed: number }> {
    const saturated: GridPoint[] = [];
    let failed = 0;
    let cursor = 0;
    const workers = Array.from({ length: GRID_CONCURRENCY }, async () => {
      for (;;) {
        const i = cursor++;
        const point = points[i];
        if (!point) return;
        try {
          const features = await searchStores(point.lat, point.lng, point.radius);
          if (absorb(features)) saturated.push(point);
        } catch {
          // Already retried in the client; count it so the caller can judge.
          failed++;
        }
      }
    });
    await Promise.all(workers);
    return { saturated, failed };
  }

  async getDrinks(venue: ProviderVenue): Promise<ProviderDrinksResult> {
    let menus: GreeneKingMenu[];
    try {
      menus = await getMenus(venue.externalVenueId);
    } catch (err) {
      return {
        status: "unavailable",
        reason: `fetch-failed: ${err instanceof Error ? err.message : String(err)}`,
        drinks: [],
      };
    }

    if (menus.length === 0) {
      return { status: "unavailable", reason: "no-menus", drinks: [] };
    }

    const drinks: RawVenueDrink[] = [];
    // One product can appear on several menus (lunch, main, Sunday) at the same
    // price; key on product + measure so each distinct serving lands once.
    const seen = new Set<string>();

    for (const menu of menus) {
      for (const category of menu.categories ?? []) {
        for (const product of category.products ?? []) {
          // The source's own classification — no name heuristics needed.
          if (product.productType !== "Drink") continue;

          for (const portion of product.portions ?? []) {
            const resolved = resolvePortion(portion.portionName, category.name);
            const key = `${product.id}|${portion.portionName ?? ""}`;
            if (seen.has(key)) continue;
            seen.add(key);

            const hasPrice = portion.price != null && portion.price > 0;
            drinks.push({
              // Product id alone is not unique once a wine has four measures.
              externalProductId: `${product.id}-${portion.id ?? resolved.label ?? "std"}`,
              name: portionDisplayName(product.name, resolved.label),
              category: category.name,
              ...(hasPrice ? { pricePence: toMinorUnits(portion.price!) } : {}),
              currency: "GBP",
              servingType: resolved.servingType,
              ...(resolved.servingSizeMl != null
                ? { servingSizeMl: resolved.servingSizeMl }
                : {}),
              sourceUrl: `https://www.greeneking.co.uk/api/menus/getmenus/${venue.externalVenueId}`,
              raw: { menu: menu.name, category: category.name, product, portion },
            });
          }
        }
      }
    }

    if (drinks.length === 0) {
      // Common and expected: ~70% of venues publish food menus only.
      return { status: "unavailable", reason: "no-drinks-on-menu", drinks: [] };
    }
    return { status: "available", drinks, partial: false };
  }
}

interface GridPoint {
  lat: number;
  lng: number;
  radius: number;
}

/**
 * Politeness bound for the locator sweep. Woosmap throttles above this: at 8,
 * 77% of grid searches failed even with retries in place.
 */
const GRID_CONCURRENCY = 3;

/**
 * Above this share of failed grid searches the enumeration is treated as
 * broken rather than merely incomplete — a partial sweep looks exactly like a
 * smaller estate, and silently ingesting 4% of Greene King would be worse than
 * failing loudly.
 */
const MAX_GRID_FAILURE_RATE = 0.1;

function toProviderVenue(f: StoreFeature): ProviderVenue | null {
  const p = f.properties;
  if (!p?.store_id || !p.name) return null;

  // GeoJSON is [lng, lat].
  const coords = f.geometry?.coordinates;
  const lng = coords?.[0] ?? null;
  const lat = coords?.[1] ?? null;

  // Brand ("Hungry Horse", "Chef & Brewer") disambiguates same-named pubs and
  // is worth keeping in the venue name for matching.
  const brand = p.types?.find((t) => t && t !== "Local Pubs") ?? null;
  const name = p.name.trim();

  return {
    externalVenueId: p.store_id,
    name: brand && !name.toLowerCase().includes(brand.toLowerCase()) ? `${name} ${brand}` : name,
    lat: typeof lat === "number" ? lat : null,
    lng: typeof lng === "number" ? lng : null,
    postcode: p.address?.zipcode?.trim() || null,
    isClosed: false, // the locator lists trading venues only
    raw: p,
  };
}
