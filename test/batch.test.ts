import { describe, it, expect } from "vitest";
import { prepareDrinks, identityKey } from "../src/core/persist/batch.js";
import type { RawVenueDrink } from "../src/providers/types.js";
import type { DrinkMatch } from "../src/core/match/index.js";

const noMatch: DrinkMatch = { drinkId: null, method: "none", confidence: 0, autoAccept: false };
const matched = (id: string): DrinkMatch => ({ drinkId: id, method: "alias", confidence: 0.98, autoAccept: true });

describe("identityKey", () => {
  it("keys by drink_id when present, else raw_name", () => {
    expect(identityKey("d1", "Guinness", "draught", 568)).toBe("draught|d1|568");
    expect(identityKey(null, "Guinness", "draught", null)).toBe("draught|Guinness|-1");
  });
});

describe("prepareDrinks", () => {
  const drinks: RawVenueDrink[] = [
    { name: "Guinness", pricePence: 415 },
    { name: "Guinness", pricePence: 415 }, // duplicate within one feed
    { name: "Neck Oil", pricePence: 590 },
  ];

  it("collapses duplicate identities within a single feed", () => {
    const prepared = prepareDrinks(
      drinks,
      (raw) => (raw.name === "Guinness" ? matched("guinness") : noMatch),
      () => ({ servingType: "draught", servingSizeMl: null })
    );
    // 2 Guinness collapse to 1; Neck Oil separate => 2 total
    expect(prepared.length).toBe(2);
    expect(prepared.map((p) => p.raw.name).sort()).toEqual(["Guinness", "Neck Oil"]);
  });

  it("collapses CASE-VARIANT duplicates within one feed", () => {
    // Regression: "Flävar blueberry & Lemon" vs "& lemon" became two canonical
    // drinks, splitting venues and favourites across both.
    const prepared = prepareDrinks(
      [
        { name: "Flävar blueberry & Lemon", pricePence: 300 },
        { name: "Flävar blueberry & lemon", pricePence: 300 },
      ],
      () => noMatch,
      () => ({ servingType: "draught", servingSizeMl: null })
    );
    expect(prepared.length).toBe(1);
  });

  it("carries the match + serving through", () => {
    const prepared = prepareDrinks(
      [{ name: "Guinness", pricePence: 415 }],
      () => matched("guinness"),
      () => ({ servingType: "draught", servingSizeMl: 568 })
    );
    expect(prepared[0]!.match.drinkId).toBe("guinness");
    expect(prepared[0]!.servingSizeMl).toBe(568);
    expect(prepared[0]!.identityKey).toBe("draught|guinness|568");
  });
});

describe("review re-queue guard", () => {
  /**
   * Mirrors the guard in prepareVenueDrinks: a name is skipped if ANY review
   * exists for it, whatever its status.
   */
  function shouldQueue(name: string, existing: { raw_name: string; status: string }[]): boolean {
    const seen = new Set(existing.map((r) => r.raw_name.toLowerCase()));
    return !seen.has(name.toLowerCase());
  }

  it("does not re-queue a name whose review was already accepted", () => {
    // The bug: the guard filtered on status = 'pending', so accepting a review
    // made the name eligible again and the next venue re-queued it.
    // "Passionfruit Martini" was queued 11 times in 16 minutes.
    const existing = [{ raw_name: "Passionfruit Martini", status: "accepted" }];
    expect(shouldQueue("Passionfruit Martini", existing)).toBe(false);
  });

  it("does not re-queue a rejected name either", () => {
    // A rejection is a decision too — re-asking wastes the admin's time.
    expect(shouldQueue("Some Odd Drink", [{ raw_name: "Some Odd Drink", status: "rejected" }])).toBe(false);
  });

  it("still skips names already pending", () => {
    expect(shouldQueue("Mojito", [{ raw_name: "Mojito", status: "pending" }])).toBe(false);
  });

  it("queues a genuinely new name", () => {
    expect(shouldQueue("Espresso Martini", [{ raw_name: "Mojito", status: "accepted" }])).toBe(true);
  });

  it("keeps an alcohol-free variant separate from its namesake", () => {
    // "0% Passionfruit Martini" is a different drink and must still be asked
    // about, even once the alcoholic one is resolved.
    const existing = [{ raw_name: "Passionfruit Martini", status: "accepted" }];
    expect(shouldQueue("0% Passionfruit Martini", existing)).toBe(true);
  });
});

describe("per-venue failure isolation", () => {
  /** Mirrors the engine loop: one venue throwing must not end the run. */
  async function runAll(
    venues: string[],
    fetchDrinks: (v: string) => Promise<number>
  ): Promise<{ processed: number; failed: number; drinks: number }> {
    let processed = 0, failed = 0, drinks = 0;
    for (const v of venues) {
      processed++;
      try {
        drinks += await fetchDrinks(v);
      } catch {
        failed++;
      }
    }
    return { processed, failed, drinks };
  }

  it("keeps going when one venue times out", async () => {
    // The real failure: a single TimeoutError aborted a 448-venue sweep after
    // 29 venues, and the process still exited 0 — indistinguishable from a
    // genuinely small estate.
    const venues = ["a", "b", "c", "d"];
    const res = await runAll(venues, async (v) => {
      if (v === "b") throw new Error("The operation was aborted due to timeout");
      return 100;
    });
    expect(res.processed).toBe(4);
    expect(res.failed).toBe(1);
    expect(res.drinks).toBe(300); // a, c and d all still ingested
  });

  it("reports how many venues were skipped", async () => {
    const res = await runAll(["a", "b", "c"], async (v) => {
      if (v !== "a") throw new Error("boom");
      return 50;
    });
    expect(res.failed).toBe(2);
    expect(res.drinks).toBe(50);
  });
});
