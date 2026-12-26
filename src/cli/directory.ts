/**
 * Load a built pub list into `pub_directory`.
 *
 *   npm run directory:import -- --file directory.csv --dry-run   # check only, writes nothing
 *   npm run directory:import -- --file directory.csv
 *
 * Build the file first with scripts/directory/build_directory.py. A dry run still
 * reads the chains' venue lists, to measure how many of their pubs the file misses.
 */
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { getServiceClient } from "../db/client.js";
import { coverageFailures, importDirectory, loadChainVenues, missedByChain, parseDirectory } from "../core/directory/index.js";

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: { file: { type: "string" }, "dry-run": { type: "boolean", default: false } },
  });
  if (!values.file) throw new Error("Usage: directory:import -- --file <csv> [--dry-run]");

  const { rows, dropped } = parseDirectory(await readFile(values.file, "utf8"));
  const by: Record<string, number> = {};
  for (const r of rows) by[r.confidence] = (by[r.confidence] ?? 0) + 1;
  console.log(`${rows.length} pubs`, by, "dropped", dropped);

  const db = getServiceClient();
  const coverage = missedByChain(rows, await loadChainVenues(db));
  for (const [chain, c] of Object.entries(coverage)) {
    console.log(`${chain}: misses ${c.missed} of ${c.venues} (${(c.share * 100).toFixed(1)}%)`);
  }
  const failures = coverageFailures(coverage);
  if (failures.length > 0) throw new Error(`the list misses too many pubs. ${failures.join("; ")}`);

  if (values["dry-run"]) {
    console.log("Dry run: nothing written.");
    return;
  }
  console.log("Done:", await importDirectory(db, rows, { runId: randomUUID() }));
}

main().catch((err) => {
  console.error("Directory import failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
