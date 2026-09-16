import { describe, it, expect } from "vitest";
import { normalizeVenueName } from "../src/core/normalize/venue-name.js";
import { matchVenue, type PlaceCandidate } from "../src/core/match/index.js";
import type { ProviderVenue } from "../src/providers/types.js";

/**
 * These expected values are byte-identical to the SQL fn_normalize_venue_name
 * output (verified against production), keeping batch + trigger matching in sync.
 */
describe("normalizeVenueName (parity with SQL)", () => {
  const cases: [string, string][] = [
    ["Penderel's Oak - JD Wetherspoon", "penderel's oak"],
    ["The Ice Wharf - JD Wetherspoon", "ice wharf"],
    ["The Captain Flinders", "captain flinders"],
    ["J.J. Moon's - JD Wetherspoon", "j.j. moon's"],
    ["The Moon Under Water (JD Wetherspoon)", "moon under water"],
    ["The Red Lion", "red lion"],
    ["The Robert Pocock - JD Wetherspoon", "robert pocock"],
    // Non-Wetherspoons operators — these must strip in BOTH the dash and the
    // parenthesised form. The paren form previously omitted these operators,
    // so "The Foo (Stonegate)" silently disagreed with SQL.
    ["The Foo (Stonegate)", "foo"],
    ["The Spot (Greene King)", "spot"],
    ["The Bar - Ember Inns", "bar"],
    ["The Baz - Vintage Inn", "baz"],
    ["The Qux - Mitchells & Butlers", "qux"],
    ["The Red Lion - Harvester", "red lion"],
    ["The Grill - Toby Carvery", "grill"],
  ];
  for (const [input, expected] of cases) {
    it(`${input} -> ${expected}`, () => {
      expect(normalizeVenueName(input)).toBe(expected);
    });
  }
});

describe("operator suffix no longer breaks auto-match", () => {
  it("feed 'Penderel's Oak' auto-matches place 'Penderel's Oak - JD Wetherspoon'", () => {
    const venue: ProviderVenue = {
      externalVenueId: "SFX1",
      name: "Penderel's Oak",
      lat: 51.5179516,
      lng: -0.11558,
      postcode: "WC1V",
    };
    const place: PlaceCandidate = {
      place_id: "p",
      name: "Penderel's Oak - JD Wetherspoon",
      lat: 51.5179516,
      lng: -0.11558,
    };
    const m = matchVenue(venue, [place]);
    expect(m.tier).toBe("auto");
    expect(m.nameSim).toBeCloseTo(1, 6);
  });
});
