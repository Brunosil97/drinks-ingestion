import type { ServiceClient } from "../../db/client.js";
import { similarity } from "../match/similarity.js";
import { normalizeVenueName } from "../normalize/venue-name.js";

interface Pin { name: string; lat: number; lng: number }
export interface ChainVenue extends Pin { provider: string }

/**
 * The largest share of a chain's own pubs a build may miss: what the
 * 26 December 2026 build missed, plus 3 points. This is the check that showed the
 * first version of the list missed one Wetherspoon's in seven. Lower these when a
 * build does better. Never raise one to get a file through.
 */
export const MAX_MISSED: Record<string, number> = { wetherspoons: 0.082, greeneking: 0.126 };

const NAME_M = 250;
const SAME_SPOT_M = 30;
const CELL = 0.004;
const NOISE = /\b(the|pub|bar|inn|and|hotel|restaurant|hungry horse|chef brewer|farmhouse inns|mpco|crafted pubs)\b/g;

function key(name: string): string {
  const base = normalizeVenueName(name).replace(/['’]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  return base.replace(NOISE, " ").replace(/\s+/g, " ").trim() || base;
}

function sameName(a: string, b: string): boolean {
  const [x, y] = [new Set(a.split(" ")), new Set(b.split(" "))];
  const [small, large] = x.size <= y.size ? [x, y] : [y, x];
  return [...small].every((w) => large.has(w)) || similarity(a, b) >= 0.6;
}

function metres(a: Pin, b: Pin): number {
  return 111320 * Math.hypot(a.lat - b.lat, (a.lng - b.lng) * Math.cos((a.lat * Math.PI) / 180));
}

/** Share of each chain's venues with no listed pub: same name within 250 m, or any pub within 30 m. */
export function missedByChain(rows: Pin[], venues: ChainVenue[]): Record<string, { venues: number; missed: number; share: number }> {
  const cell = (n: number) => Math.floor(n / CELL);
  const grid = new Map<string, { pin: Pin; key: string }[]>();
  for (const pin of rows) {
    const k = `${cell(pin.lat)},${cell(pin.lng)}`;
    const list = grid.get(k);
    const item = { pin, key: key(pin.name) };
    if (list) list.push(item);
    else grid.set(k, [item]);
  }

  const out: Record<string, { venues: number; missed: number; share: number }> = {};
  for (const v of venues) {
    const vKey = key(v.name);
    let found = false;
    for (let i = -1; i <= 1 && !found; i++) {
      for (let j = -2; j <= 2 && !found; j++) {
        found = (grid.get(`${cell(v.lat) + i},${cell(v.lng) + j}`) ?? []).some(({ pin, key: k }) => {
          const m = metres(v, pin);
          return m <= SAME_SPOT_M || (m <= NAME_M && sameName(vKey, k));
        });
      }
    }
    const c = (out[v.provider] ??= { venues: 0, missed: 0, share: 0 });
    c.venues++;
    if (!found) c.missed++;
    c.share = c.missed / c.venues;
  }
  return out;
}

/** Chains this build covers too poorly to load. A chain with no venues counts, since it was never checked. */
export function coverageFailures(coverage: ReturnType<typeof missedByChain>, limits = MAX_MISSED): string[] {
  return Object.entries(limits).flatMap(([provider, max]) => {
    const c = coverage[provider];
    if (!c) return [`${provider}: no venues to compare with`];
    return c.share > max ? [`${provider}: misses ${(c.share * 100).toFixed(1)}%, the limit is ${(max * 100).toFixed(1)}%`] : [];
  });
}

/** Open chain venues in the UK, from the chains' own lists. Ireland and the Isle of Man are not in the sources. */
export async function loadChainVenues(db: ServiceClient): Promise<ChainVenue[]> {
  const out: ChainVenue[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db
      .from("provider_venues")
      .select("provider, name, lat, lng")
      .in("provider", Object.keys(MAX_MISSED))
      .eq("is_closed", false)
      .order("provider").order("external_venue_id")
      .range(from, from + 999);
    if (error) throw error;
    for (const v of data) {
      if (v.lat === null || v.lng === null) continue;
      const ireland = v.lat < 54 && v.lng < -5.9;
      const isleOfMan = v.lat > 54 && v.lat < 54.45 && v.lng > -4.9 && v.lng < -4.2;
      if (!ireland && !isleOfMan) out.push({ provider: v.provider, name: v.name, lat: v.lat, lng: v.lng });
    }
    if (data.length < 1000) return out;
  }
}
