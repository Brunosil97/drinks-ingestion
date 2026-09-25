/**
 * One-off cleanup: remove the "Dash …" modifier rows from the first QikServe run.
 *
 * Yates and Walkabout sell a "Dash" — a 20p splash of cordial or mixer added to
 * a spirit — from inside their drinks sections. They are not orderable drinks,
 * and because the pub profile sorts by price ascending they led every Yates and
 * Walkabout card. The adapter now filters them (see `isModifierItem`); this
 * removes the 240 rows written before that filter existed.
 *
 * Scope is deliberately narrow:
 *   - only provider = 'qikserve'
 *   - only names matching /^dash\b/i
 *   - price history deleted first (FK child), then the venue_drinks row
 *   - raw_venue_drinks is LEFT INTACT — immutable provenance, per ADR-0004
 *
 * Run:  npx tsx --env-file=.env scripts/cleanup-qikserve-dash.ts [--apply]
 * Without --apply it only reports what it would delete.
 */
import { getServiceClient } from "../src/db/client.js";
import { isModifierItem } from "../src/providers/qikserve/sections.js";

const apply = process.argv.includes("--apply");

/** PostgREST caps a response at 1,000 rows, so every scan here must paginate. */
async function allQikServeRows(
  db: ReturnType<typeof getServiceClient>
): Promise<{ id: string; raw_name: string; drink_id: string | null; place_id: string | null }[]> {
  const page = 1000;
  const out: { id: string; raw_name: string; drink_id: string | null; place_id: string | null }[] = [];
  for (let from = 0; ; from += page) {
    const { data, error } = await db
      .from("venue_drinks")
      .select("id, raw_name, drink_id, place_id")
      .eq("source_provider", "qikserve")
      .order("id")
      .range(from, from + page - 1);
    if (error) throw error;
    const batch = data ?? [];
    out.push(...batch);
    if (batch.length < page) return out;
  }
}

async function main(): Promise<void> {
  const db = getServiceClient();

  // Pull every qikserve row and let the adapter's own rule decide, so this
  // stays in step with `isModifierItem` rather than duplicating its patterns.
  const targets = await allQikServeRows(db);
  const safe = targets.filter((r) => isModifierItem(r.raw_name));

  console.log(`qikserve rows      : ${targets.length}`);
  console.log(`modifier rows      : ${safe.length}`);
  console.log(`  linked to a place   : ${safe.filter((r) => r.place_id).length}`);
  console.log(`  matched to a drink  : ${safe.filter((r) => r.drink_id).length}`);
  console.log(`  distinct names      : ${new Set(safe.map((r) => r.raw_name)).size}`);

  if (!apply) {
    console.log("\nDry run. Re-run with --apply to delete.");
    return;
  }

  const ids = safe.map((r) => r.id);
  let prices = 0;
  let drinks = 0;
  for (let i = 0; i < ids.length; i += 100) {
    const batch = ids.slice(i, i + 100);

    const { error: pErr, count: pCount } = await db
      .from("venue_drink_prices")
      .delete({ count: "exact" })
      .in("venue_drink_id", batch);
    if (pErr) throw pErr;
    prices += pCount ?? 0;

    const { error: dErr, count: dCount } = await db
      .from("venue_drinks")
      .delete({ count: "exact" })
      .in("id", batch);
    if (dErr) throw dErr;
    drinks += dCount ?? 0;
  }

  console.log(`\ndeleted venue_drink_prices : ${prices}`);
  console.log(`deleted venue_drinks       : ${drinks}`);

  const after = await allQikServeRows(db);
  const left = after.filter((r) => isModifierItem(r.raw_name)).length;
  console.log(`remaining modifier rows    : ${left} (expect 0)`);
  console.log(`qikserve venue_drinks      : ${after.length}`);
}

main().catch((err) => {
  console.error("Cleanup failed:", err instanceof Error ? err.stack : err);
  process.exit(1);
});
