import { describe, it, expect } from "vitest";
import { COLUMNS, parseCsv, parseDirectory, type DirectoryRow } from "../src/core/directory/rows.js";
import { coverageFailures, missedByChain } from "../src/core/directory/coverage.js";
import { importDirectory } from "../src/core/directory/import.js";
import { linkDirectory } from "../src/core/directory/link.js";
import type { ServiceClient } from "../src/db/client.js";

const HEADER = COLUMNS.join(",");
const line = (n: number, over: Partial<Record<(typeof COLUMNS)[number], string>> = {}) => {
  const row: Record<string, string> = {
    name: `Pub ${n}`, lat: "53.8", lng: "-1.5", address: "1 High St", locality: "Leeds", postcode: "LS1 1AA",
    website: "", confidence: "confirmed", overture_id: `o${n}`, fhrs_id: `f${n}`, basis: "pub+hygiene", ...over,
  };
  return COLUMNS.map((c) => row[c]).join(",");
};
/** 200 good rows, so one or two bad ones stay under the 1% limit. */
const file = (...extra: string[]) => [HEADER, ...Array.from({ length: 200 }, (_, i) => line(i)), ...extra].join("\n");

describe("parseCsv", () => {
  it("reads quotes, commas, doubled quotes and line breaks inside a field", () => {
    expect(parseCsv('a,b\r\n"3, Palace Gate","The ""Swan""\nInn"\n')).toEqual([["a", "b"], ["3, Palace Gate", 'The "Swan"\nInn']]);
  });
  it("refuses a file cut off inside a quoted field", () => {
    expect(() => parseCsv('a\n"half')).toThrow(/cut short/);
  });
});

describe("parseDirectory", () => {
  it("keeps good rows, trims them and turns blanks into null", () => {
    const { rows, dropped } = parseDirectory(file(line(900, { name: "  The Swan " })));
    expect(rows).toHaveLength(201);
    expect(rows.at(-1)).toMatchObject({ name: "The Swan", lat: 53.8, website: null, basis: "pub+hygiene" });
    expect(dropped).toEqual({});
  });
  it.each([
    ["a blank name", { name: "  " }, "blank name"],
    ["a pin outside the UK", { lat: "48.8", lng: "2.3" }, "pin outside the UK"],
    ["a blank pin, which must not become 0", { lat: "" }, "bad lat"],
    ["an unknown confidence", { confidence: "sure" }, "bad confidence"],
    ["no source ID", { overture_id: "", fhrs_id: "" }, "no source ID"],
    ["a source ID already used", { overture_id: "o1" }, "repeated source ID"],
  ])("drops and counts %s", (_what, over, reason) => {
    const { rows, dropped } = parseDirectory(file(line(900, over)));
    expect(rows).toHaveLength(200);
    expect(dropped).toEqual({ [reason]: 1 });
  });
  it("refuses the file when more than 1% is bad", () => {
    expect(() => parseDirectory(file(...Array.from({ length: 5 }, (_, i) => line(900 + i, { name: "" }))))).toThrow(/5 of 205 rows are bad/);
  });
  it("refuses a file with a missing column", () => {
    expect(() => parseDirectory("name,lat,lng\nA,53,-1")).toThrow(/missing columns: address/);
  });
});

describe("coverage", () => {
  const pins = [
    { name: "The Red Lion", lat: 53.8, lng: -1.5 },
    { name: "Old Name Bar", lat: 52, lng: -1 },
  ];
  const at = (name: string, lat: number, lng: number, provider = "greeneking") => ({ provider, name, lat, lng });

  it("counts the same name nearby, or a renamed pub at the same spot", () => {
    const c = missedByChain(pins, [
      at("Red Lion Hungry Horse", 53.801, -1.5), // about 110 m
      at("New Name", 52.0001, -1), //               about 11 m
      at("Red Lion", 53.81, -1.5), //               about 1.1 km
      at("Another Pub", 53.801, -1.5),
    ]);
    expect(c.greeneking).toEqual({ venues: 4, missed: 2, share: 0.5 });
  });
  it("fails a chain over its limit, and one that was never checked", () => {
    const c = { greeneking: { venues: 100, missed: 13, share: 0.13 } };
    expect(coverageFailures(c, { greeneking: 0.126 })).toEqual(["greeneking: misses 13.0%, the limit is 12.6%"]);
    expect(coverageFailures(c, { greeneking: 0.13 })).toEqual([]);
    expect(coverageFailures({}, { wetherspoons: 0.08 })).toEqual(["wetherspoons: no venues to compare with"]);
  });
});

describe("importDirectory", () => {
  const rows = parseDirectory(file()).rows as DirectoryRow[];
  const RESULT = { rows: 200, new: 200, updated: 0, missed: 0, merged: 0, id_clashes: 0 };

  function fakeDb(opts: { failBatch?: number; rpcError?: string } = {}) {
    const calls: string[] = [];
    const staged: { run_id: string; row_no: number }[] = [];
    let batches = 0;
    const db = {
      from: () => ({
        upsert: async (b: typeof staged) => {
          calls.push(`stage ${b.length}`);
          if (++batches === opts.failBatch) return { error: { message: "disk full" } };
          staged.push(...b);
          return { error: null };
        },
        delete: () => ({ eq: async (_c: string, id: string) => { calls.push(`clear ${id}`); return { error: null }; } }),
      }),
      rpc: async (fn: string, args: { p_run_id: string }) => {
        calls.push(`${fn} ${args.p_run_id}`);
        return opts.rpcError ? { data: null, error: { message: opts.rpcError } } : { data: RESULT, error: null };
      },
    } as unknown as ServiceClient;
    return { db, calls, staged };
  }
  const opts = { runId: "run", batchSize: 90, log: () => {} };

  it("stages every row once in batches, then applies", async () => {
    const { db, calls, staged } = fakeDb();
    expect(await importDirectory(db, rows, opts)).toEqual(RESULT);
    expect(calls).toEqual(["stage 90", "stage 90", "stage 20", "apply_directory_import run"]);
    expect(staged.map((r) => r.row_no)).toEqual(Array.from({ length: 200 }, (_, i) => i + 1));
    expect(new Set(staged.map((r) => r.run_id))).toEqual(new Set(["run"]));
  });
  it("stops at a failed batch, clears it up and never applies", async () => {
    const { db, calls } = fakeDb({ failBatch: 2 });
    await expect(importDirectory(db, rows, opts)).rejects.toThrow(/row 91: disk full\. Nothing was applied/);
    expect(calls).toEqual(["stage 90", "stage 90", "clear run"]);
  });
  it("keeps the staged rows when applying fails, and says how to finish", async () => {
    const { db, calls } = fakeDb({ rpcError: "statement timeout" });
    await expect(importDirectory(db, rows, opts)).rejects.toThrow(/select apply_directory_import\('run'\)/);
    expect(calls).not.toContain("clear run");
  });
});

describe("linkDirectory", () => {
  const CHAINS = { matched: 2, brand_rows_named: 0, new_feed_only: 1, places_taken_from_venues: 0, venues_given_a_place: 1 };
  const DATA: Record<string, unknown> = {
    apply_directory_place_links: 3, link_directory_chain_venues_to_pubs: CHAINS, refresh_directory_drink_flags: 4,
  };
  function fakeDb(failing?: string) {
    const calls: string[] = [];
    const rpc = async (fn: string) => {
      calls.push(fn);
      return fn === failing ? { data: null, error: { message: "statement timeout" } } : { data: DATA[fn], error: null };
    };
    return { db: { rpc } as unknown as ServiceClient, calls };
  }

  it("links places, then chain venues, then the drink flags", async () => {
    const { db, calls } = fakeDb();
    expect(await linkDirectory(db)).toEqual({ placesLinked: 3, chains: CHAINS, drinkFlagsChanged: 4 });
    expect(calls).toEqual(Object.keys(DATA));
  });
  it("stops at a failed step, and says the drinks are safe and how to finish", async () => {
    const { db, calls } = fakeDb("link_directory_chain_venues_to_pubs");
    await expect(linkDirectory(db)).rejects.toThrow(
      /statement timeout\. The drinks are saved .*select link_directory_chain_venues_to_pubs\(\);/
    );
    expect(calls).toEqual(Object.keys(DATA).slice(0, 2));
  });
});
