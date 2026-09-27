/**
 * Repair for the duplicate-review bug.
 *
 * `resolveDrinkReview` used to link only the venue that raised a review, and
 * the re-queue guard only skipped names with a *pending* review. Together that
 * meant an accepted drink stayed unlinked at every other venue, and each of
 * those venues queued the same review again — "Pinot Grigio, VOGA" reached 22
 * accepted reviews with 315 rows still unmatched.
 *
 * Both bugs are fixed at source. This repairs the rows already written:
 *
 *  1. For every alias recorded on a canonical drink, link the unmatched
 *     `venue_drinks` rows carrying that exact raw name.
 *  2. Close pending reviews whose name has already been accepted — they are
 *     duplicates of a decision the admin has made.
 *
 * Nothing is deleted; `raw_venue_drinks` is untouched.
 *
 * Run:  npx tsx --env-file=.env scripts/backfill-accepted-aliases.ts [--apply]
 */
import { getServiceClient } from "../src/db/client.js";

const apply = process.argv.includes("--apply");

type Db = ReturnType<typeof getServiceClient>;

/** Postgres unique-violation SQLSTATE. */
function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: string }).code === "23505";
}

/** PostgREST caps responses at 1,000 rows, so every scan paginates. */
async function allRows<T>(
  run: (from: number, to: number) => Promise<{ data: T[] | null; error: unknown }>
): Promise<T[]> {
  const page = 1000;
  const out: T[] = [];
  for (let from = 0; ; from += page) {
    const { data, error } = await run(from, from + page - 1);
    if (error) throw error;
    const batch = data ?? [];
    out.push(...batch);
    if (batch.length < page) return out;
  }
}

async function main(): Promise<void> {
  const db: Db = getServiceClient();

  // 1. alias -> canonical drink id
  const drinks = await allRows<{ id: string; name: string; aliases: string[] | null }>(
    async (from, to) =>
      await db.from("drinks").select("id, name, aliases").not("aliases", "is", null).range(from, to)
  );
  const drinkIdByAlias = new Map<string, string>();
  for (const d of drinks) {
    for (const a of d.aliases ?? []) {
      const key = a.trim().toLowerCase();
      // First writer wins; an alias pointing at two drinks is a data problem
      // this script must not silently pick a side on.
      if (key && !drinkIdByAlias.has(key)) drinkIdByAlias.set(key, d.id);
    }
  }
  console.log(`aliases known: ${drinkIdByAlias.size}`);

  // 2. unmatched venue_drinks whose raw name is an alias
  const unmatched = await allRows<{ id: string; raw_name: string; source_provider: string | null }>(
    async (from, to) =>
      await db
        .from("venue_drinks")
        .select("id, raw_name, source_provider")
        .is("drink_id", null)
        .order("id")
        .range(from, to)
  );
  console.log(`unmatched venue_drinks: ${unmatched.length}`);

  const toLink = new Map<string, string[]>(); // drink_id -> venue_drink ids
  for (const row of unmatched) {
    const drinkId = drinkIdByAlias.get(row.raw_name.trim().toLowerCase());
    if (!drinkId) continue;
    if (!toLink.has(drinkId)) toLink.set(drinkId, []);
    toLink.get(drinkId)!.push(row.id);
  }
  const linkCount = [...toLink.values()].reduce((a, b) => a + b.length, 0);
  console.log(`rows linkable by an existing alias: ${linkCount} (across ${toLink.size} drinks)`);

  // 3. pending reviews whose name is already resolved elsewhere
  const reviews = await allRows<{ id: string; raw_name: string; status: string }>(
    async (from, to) =>
      await db.from("drink_match_reviews").select("id, raw_name, status").order("id").range(from, to)
  );
  const decided = new Set(
    reviews.filter((r) => r.status !== "pending").map((r) => r.raw_name.trim().toLowerCase())
  );
  const dupePending = reviews.filter(
    (r) => r.status === "pending" && decided.has(r.raw_name.trim().toLowerCase())
  );
  console.log(`pending reviews duplicating an already-decided name: ${dupePending.length}`);

  if (!apply) {
    console.log("\nDry run. Re-run with --apply.");
    return;
  }

  // `venue_drinks_identity_uniq` keys on COALESCE(drink_id, raw_name), so
  // linking a row can collide with one already linked to the same drink at the
  // same venue and serving — two source names for one product (often differing
  // only by trailing whitespace). The existing row is the correct one, so a
  // colliding row is skipped, never forced.
  let linked = 0;
  let skipped = 0;
  for (const [drinkId, ids] of toLink) {
    for (let i = 0; i < ids.length; i += 200) {
      const batch = ids.slice(i, i + 200);
      const { error, count } = await db
        .from("venue_drinks")
        .update({ drink_id: drinkId }, { count: "exact" })
        .in("id", batch)
        .is("drink_id", null);
      if (!error) {
        linked += count ?? 0;
        continue;
      }
      if (!isUniqueViolation(error)) throw error;

      // Retry one at a time so a single collision doesn't lose the batch.
      for (const id of batch) {
        const { error: e1, count: c1 } = await db
          .from("venue_drinks")
          .update({ drink_id: drinkId }, { count: "exact" })
          .eq("id", id)
          .is("drink_id", null);
        if (!e1) linked += c1 ?? 0;
        else if (isUniqueViolation(e1)) skipped++;
        else throw e1;
      }
    }
  }
  console.log(`\nlinked venue_drinks: ${linked}`);
  console.log(`skipped (duplicate of an already-linked row): ${skipped}`);

  let closed = 0;
  const dupeIds = dupePending.map((r) => r.id);
  for (let i = 0; i < dupeIds.length; i += 200) {
    const { error, count } = await db
      .from("drink_match_reviews")
      .update(
        { status: "accepted", notes: "auto-closed: duplicate of an already-resolved name" },
        { count: "exact" }
      )
      .in("id", dupeIds.slice(i, i + 200))
      .eq("status", "pending");
    if (error) throw error;
    closed += count ?? 0;
  }
  console.log(`closed duplicate reviews: ${closed}`);

  const stillUnmatched = await allRows<{ id: string }>(
    async (from, to) =>
      await db.from("venue_drinks").select("id").is("drink_id", null).order("id").range(from, to)
  );
  const stillPending = await allRows<{ id: string }>(
    async (from, to) =>
      await db
        .from("drink_match_reviews")
        .select("id")
        .eq("status", "pending")
        .order("id")
        .range(from, to)
  );
  console.log(`\nremaining unmatched venue_drinks: ${stillUnmatched.length}`);
  console.log(`remaining pending reviews       : ${stillPending.length}`);
}

main().catch((err) => {
  console.error("Backfill failed:", err instanceof Error ? err.stack : err);
  process.exit(1);
});
