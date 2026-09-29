/**
 * Typed client for the two public Greene King endpoints this provider needs.
 *
 * Venues — Woosmap store locator, the same service greeneking.co.uk's own pub
 * finder calls. The key is embedded in their page; it is domain-restricted, so
 * the Referer must be sent or the API returns a permission error.
 *
 *   GET api.woosmap.com/stores/search/?key=…&lat=&lng=&radius=&max_responses=
 *
 * Menus — the site's own menu API, unauthenticated JSON:
 *
 *   GET www.greeneking.co.uk/api/menus/getmenus/{storeId}
 *
 * Both are public and unauthenticated. The estate's mobile BFF
 * (prod-mobile-bff.greeneking.co.uk) holds richer data but is Akamai-protected
 * and returns 403 to everything — deliberately not used.
 */

const WOOSMAP_BASE = "https://api.woosmap.com";
const GK_BASE = "https://www.greeneking.co.uk";
const REQUEST_TIMEOUT_MS = 25_000;

/**
 * Domain-restricted Woosmap key, published in greeneking.co.uk's own markup.
 * Paired with the Referer below, which the restriction requires.
 */
const WOOSMAP_KEY = "woos-bc5bdec5-08ff-3db9-9de3-50f0cc740a10";
const REFERER = "https://www.greeneking.co.uk/";

const HEADERS = {
  Accept: "application/json",
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
};

/** Woosmap caps every search response at this many venues. */
export const WOOSMAP_MAX_RESPONSES = 100;

export interface GreeneKingStore {
  store_id: string;
  name: string;
  types?: string[] | null;
  address?: {
    lines?: string[] | null;
    zipcode?: string | null;
    city?: string | null;
  } | null;
  contact?: { website?: string | null } | null;
}

export interface StoreFeature {
  properties: GreeneKingStore;
  /** GeoJSON point: coordinates are [lng, lat]. */
  geometry?: { coordinates?: [number, number] | null } | null;
}

export interface GreeneKingPortion {
  id?: number;
  name?: string | null;
  /** e.g. "175ml", "Bottle", "25ML", "Standard". */
  portionName?: string | null;
  calories?: number | null;
  /** Major units (e.g. 5.15). Null for products with no published price. */
  price?: number | null;
}

export interface GreeneKingProduct {
  id: number;
  name: string;
  description?: string | null;
  /** "Drink" or "Other" — the source's own food/drink split. */
  productType?: string | null;
  portions?: GreeneKingPortion[] | null;
}

export interface GreeneKingCategory {
  id: number;
  name: string;
  products?: GreeneKingProduct[] | null;
}

export interface GreeneKingMenu {
  id: number;
  name: string;
  categories?: GreeneKingCategory[] | null;
}

async function getJson<T>(url: string, extraHeaders: Record<string, string> = {}): Promise<T> {
  const res = await fetch(url, {
    headers: { ...HEADERS, ...extraHeaders },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!res.ok) {
    throw new Error(`GreeneKing ${new URL(url).pathname} → HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

/**
 * Venues near a point. `radius` is metres. Returns at most
 * WOOSMAP_MAX_RESPONSES — a full response means the caller must subdivide.
 *
 * Woosmap throttles a sustained sweep: an unretried run of the national grid
 * lost 401 of 520 points (and, because the sweep ignored failures, silently
 * enumerated 57 venues instead of 1,566). Retries with backoff are what make
 * enumeration complete, so they are the client's job, not the caller's.
 */
export async function searchStores(
  lat: number,
  lng: number,
  radiusMetres: number,
  retries = 3
): Promise<StoreFeature[]> {
  const url =
    `${WOOSMAP_BASE}/stores/search/?key=${WOOSMAP_KEY}` +
    `&lat=${lat}&lng=${lng}&radius=${radiusMetres}&max_responses=${WOOSMAP_MAX_RESPONSES}`;

  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const data = await getJson<{ features?: StoreFeature[] | null }>(url, { Referer: REFERER });
      return data.features ?? [];
    } catch (err) {
      lastErr = err;
      if (attempt < retries) await sleep(500 * (attempt + 1));
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}

/**
 * All menus for one venue — food and drink together; callers filter on
 * `productType`. Roughly 3% of venues return a transient HTTP 500, so this is
 * retried; a persistent failure throws and the engine records it per venue.
 */
export async function getMenus(storeId: string, retries = 2): Promise<GreeneKingMenu[]> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const data = await getJson<GreeneKingMenu[]>(`${GK_BASE}/api/menus/getmenus/${storeId}`);
      // A venue with no menus can legitimately return a non-array body.
      return Array.isArray(data) ? data : [];
    } catch (err) {
      lastErr = err;
      if (attempt < retries) await sleep(400 * (attempt + 1));
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
