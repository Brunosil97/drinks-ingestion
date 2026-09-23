import { distanceMetres } from "./geo.js";
import { similarity } from "./similarity.js";
import { normalizeVenueName } from "../normalize/venue-name.js";
import type { ProviderVenue } from "../../providers/types.js";

/** Name similarity after stripping operator suffixes / leading "The". */
function venueNameSim(a: string, b: string): number {
  return similarity(normalizeVenueName(a), normalizeVenueName(b));
}

/** A PubMates place candidate to match a provider venue against. */
export interface PlaceCandidate {
  place_id: string;
  name: string | null;
  lat: number | null;
  lng: number | null;
}

export type MatchTier = "auto" | "needs_confirmation" | "review" | "no_match";

export interface VenueMatch {
  placeId: string | null;
  score: number;
  tier: MatchTier;
  distanceM: number | null;
  nameSim: number;
}

/**
 * Scoring window: geo component decays to 0 at this distance. Kept identical to
 * the SQL trigger (110m) so batch + reverse matching agree.
 */
export const GEO_WINDOW_M = 110;
export const AUTO_THRESHOLD = 0.92;
export const CONFIRM_THRESHOLD = 0.75;
/** Cheap floor: below this name similarity a candidate isn't considered at all. */
export const NAME_FLOOR = 0.3;

/** Combined score for one venue/place pair. Mirrors the SQL trigger formula. */
export function scorePair(venue: ProviderVenue, place: PlaceCandidate): VenueMatch {
  const nameSim =
    venue.name && place.name ? venueNameSim(venue.name, place.name) : 0;

  let distanceM: number | null = null;
  let geoComponent = 0;
  if (
    venue.lat != null &&
    venue.lng != null &&
    place.lat != null &&
    place.lng != null
  ) {
    distanceM = distanceMetres(venue.lat, venue.lng, place.lat, place.lng);
    geoComponent = Math.max(0, 1 - distanceM / GEO_WINDOW_M);
  }

  const score = Number((0.6 * geoComponent + 0.4 * nameSim).toFixed(4));
  return { placeId: place.place_id, score, tier: tierFor(score), distanceM, nameSim };
}

export function tierFor(score: number): MatchTier {
  if (score >= AUTO_THRESHOLD) return "auto";
  if (score >= CONFIRM_THRESHOLD) return "needs_confirmation";
  if (score > 0) return "review";
  return "no_match";
}

/**
 * Pick the best matching place for a provider venue from a candidate list
 * (already geo-prefiltered by the caller for efficiency). Returns a `no_match`
 * result with placeId=null when nothing clears the name floor.
 */
export function matchVenue(
  venue: ProviderVenue,
  candidates: PlaceCandidate[]
): VenueMatch {
  let best: VenueMatch = {
    placeId: null,
    score: 0,
    tier: "no_match",
    distanceM: null,
    nameSim: 0,
  };

  for (const place of candidates) {
    if (!venue.name || !place.name) continue;
    if (venueNameSim(venue.name, place.name) < NAME_FLOOR) continue;
    const m = scorePair(venue, place);
    if (m.score > best.score) best = m;
  }

  return best;
}
