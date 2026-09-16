import { describe, it, expect } from "vitest";
import {
  matchVenue,
  scorePair,
  similarity,
  type PlaceCandidate,
} from "../src/core/match/index.js";
import type { ProviderVenue } from "../src/providers/types.js";

const venue = (over: Partial<ProviderVenue> = {}): ProviderVenue => ({
  externalVenueId: "1",
  name: "The Moon Under Water",
  lat: 51.501,
  lng: -0.1305,
  postcode: "SW1A 1AA",
  ...over,
});

const place = (over: Partial<PlaceCandidate> = {}): PlaceCandidate => ({
  place_id: "p1",
  name: "The Moon Under Water",
  lat: 51.5011,
  lng: -0.1306,
  ...over,
});

describe("similarity == pg_trgm (verified against production)", () => {
  it("matches known pg_trgm values", () => {
    expect(similarity("The Moon Under Water", "The Moon Under Water")).toBeCloseTo(1, 6);
    expect(similarity("The Moon Under Water", "Moon Under Water Pub")).toBeCloseTo(0.666667, 5);
    expect(similarity("Guinness", "Guinness Draught")).toBeCloseTo(0.529412, 5);
    expect(similarity("The Red Lion", "Red Lion")).toBeCloseTo(0.692308, 5);
  });
});

describe("matchVenue tiers", () => {
  it("auto-links a near-identical name a few metres away (>= 0.92)", () => {
    const m = matchVenue(venue(), [place()]);
    expect(m.tier).toBe("auto");
    expect(m.score).toBeGreaterThanOrEqual(0.92);
    expect(m.placeId).toBe("p1");
  });

  it("needs_confirmation for a similar-but-not-identical name (0.75..0.92)", () => {
    const m = matchVenue(venue(), [place({ name: "Moon Under Water Pub" })]);
    expect(m.tier).toBe("needs_confirmation");
    expect(m.score).toBeGreaterThanOrEqual(0.75);
    expect(m.score).toBeLessThan(0.92);
  });

  it("does NOT auto-match a duplicate name that is far away", () => {
    // Same name but ~2km away: geo component collapses to 0, so name-only can't
    // reach auto. This is the dup-name safety case.
    const far = place({ place_id: "far", lat: 51.52, lng: -0.15 });
    const m = matchVenue(venue(), [far]);
    expect(m.tier).not.toBe("auto");
  });

  it("returns no_match when nothing clears the name floor", () => {
    const m = matchVenue(venue(), [place({ name: "Completely Different Bar" })]);
    expect(m.placeId).toBeNull();
    expect(m.tier).toBe("no_match");
  });

  it("picks the closest strong candidate among several", () => {
    const m = matchVenue(venue(), [
      place({ place_id: "near", lat: 51.5011, lng: -0.1306 }),
      place({ place_id: "farish", name: "The Moon Under Water", lat: 51.503, lng: -0.133 }),
    ]);
    expect(m.placeId).toBe("near");
  });

  it("scorePair reports distance and name similarity", () => {
    const m = scorePair(venue(), place());
    expect(m.distanceM).toBeLessThan(30);
    expect(m.nameSim).toBeCloseTo(1, 6);
  });
});
