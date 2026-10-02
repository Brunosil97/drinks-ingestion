/**
 * Minimal typed client for the QikServe (Preoday) ordering API used by several
 * Stonegate brands. Public, unauthenticated, JSON over HTTPS:
 *
 *   GET /api/venues?name=<brand>     → venues (id, name, postcode, lat/lng, liveFlag)
 *   GET /api/menus?venueId=<id>      → menus for a venue
 *   GET /api/menus/<menuId>/sections → sections ("Margaritas", "Bar Bites", …)
 *   GET /api/items?menuId=<menuId>   → items with venue-specific prices
 *
 * Only the fields this service actually uses are typed; the API returns many
 * more (ordering flags, notification emails, slot times) that are irrelevant
 * here and deliberately not modelled.
 */

const API_BASE = "https://order.withqikserve.com/api";
const REQUEST_TIMEOUT_MS = 25_000;

/** Browser-ish UA: the endpoint is public, but a default agent invites blocking. */
const HEADERS = {
  Accept: "application/json",
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
};

export interface QikServeVenue {
  id: number;
  name: string;
  internalName?: string | null;
  /** 1 when the venue is trading; demo/decommissioned venues are 0. */
  liveFlag?: number | null;
  demoFlag?: number | null;
  postcode?: string | null;
  address1?: string | null;
  city?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  /** ISO 4217, e.g. "GBP". */
  ccy?: string | null;
}

export interface QikServeMenu {
  id: number;
  venueId: number;
  name: string;
}

export interface QikServeSection {
  id: number;
  name: string;
  /** Child sections. Menus nest one level deep in practice ("Pints" → "Lager"). */
  sections?: QikServeSection[] | null;
}

/** The full menu tree. `sections` here is nested; the flat endpoint is not. */
export interface QikServeMenuDetail {
  id: number;
  name: string;
  sections?: QikServeSection[] | null;
}

export interface QikServeItem {
  id: number;
  menuId?: number | null;
  sectionId?: number | null;
  name: string;
  description?: string | null;
  /** Major units (e.g. 4.75). Absent/0 for non-purchasable rows (images, headers). */
  price?: number | null;
  calories?: string | null;
  externalId?: string | null;
}

/** Retries per request, with linear backoff between attempts. */
const REQUEST_RETRIES = 2;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * GET with retries.
 *
 * Retrying is not optional at this size. The venue list grew from 134 to ~450
 * when the pub-name sweep was added, and a single slow response — one timeout
 * on one menu — aborted an entire dry run after 29 venues. Transient failures
 * are a property of the endpoint, so they are absorbed here rather than left
 * for each caller.
 */
async function getJson<T>(path: string): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= REQUEST_RETRIES; attempt++) {
    try {
      const res = await fetch(`${API_BASE}${path}`, {
        headers: HEADERS,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (!res.ok) {
        throw new Error(`QikServe ${path} → HTTP ${res.status}`);
      }
      return (await res.json()) as T;
    } catch (err) {
      lastErr = err;
      if (attempt < REQUEST_RETRIES) await sleep(500 * (attempt + 1));
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}

/** Venues matching a brand name. Includes non-live venues; caller filters. */
export function searchVenues(brand: string): Promise<QikServeVenue[]> {
  return getJson<QikServeVenue[]>(`/venues?name=${encodeURIComponent(brand)}`);
}

export function getMenus(venueId: number): Promise<QikServeMenu[]> {
  return getJson<QikServeMenu[]>(`/menus?venueId=${venueId}`);
}

/**
 * Sections as a NESTED tree, via the full menu object.
 *
 * `/menus/{id}/sections` returns only top-level sections for menus that nest
 * (Walkabout Watford: 10 returned, 60 real), and items reference the *child*
 * ids — so that endpoint silently yields zero matchable drinks there. The full
 * menu object is the only view that carries the whole tree.
 */
export async function getSections(menuId: number): Promise<QikServeSection[]> {
  const menu = await getJson<QikServeMenuDetail>(`/menus/${menuId}`);
  return menu.sections ?? [];
}

export function getItems(menuId: number): Promise<QikServeItem[]> {
  return getJson<QikServeItem[]>(`/items?menuId=${menuId}`);
}
