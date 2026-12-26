import { describe, expect, it } from "vitest";
import { allRows } from "../src/db/all-rows.js";

/** A table that, like Supabase, never returns more than `cap` rows and doesn't say so. */
const table = (size: number, cap = 1000) => (from: number, to: number) =>
  Promise.resolve({
    data: Array.from({ length: size }, (_, i) => i).slice(from, Math.min(to + 1, from + cap)),
    error: null,
    count: size,
  });

describe("allRows", () => {
  it.each([0, 1, 999, 1000, 1001, 1415, 2000])("reads all %i rows once, in order", async (size) => {
    expect(await allRows(table(size))).toEqual(Array.from({ length: size }, (_, i) => i));
  });

  it("still reads everything if the server's limit is lower than a page", async () => {
    expect(await allRows(table(1415, 500))).toHaveLength(1415);
  });

  it("throws rather than return part of the table", async () => {
    await expect(allRows(() => Promise.resolve({ data: [], error: null, count: 5 }))).rejects.toThrow("Read 0 of 5 rows");
    await expect(allRows(() => Promise.resolve({ data: [1], error: null, count: null }))).rejects.toThrow("count");
  });

  it("throws the database's error", async () => {
    await expect(allRows(() => Promise.resolve({ data: null, error: new Error("down"), count: null }))).rejects.toThrow("down");
  });
});
