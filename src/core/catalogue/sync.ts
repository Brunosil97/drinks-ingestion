import type { ServiceClient } from "../../db/client.js";
import type { CanonicalDrink } from "../match/index.js";
import { decideCatalogue } from "./autocreate.js";

export interface SyncCatalogueResult {
  distinctUnmatched: number;
  autoCreated: number;
  linked: number;
  queuedForReview: number;
}

/**
 * Grow the master `drinks` catalogue from unmatched ingested drinks.
 *
 * For each DISTINCT unmatched raw_name (drink_id IS NULL) currently in
 * venue_drinks: decide auto-create vs review vs skip. Auto-created drinks are
 * provisional (is_verified = false), carry the raw name as an alias, and every
 * matching venue_drink row is linked to the new canonical drink. Uncertain ones
 * are queued in drink_match_reviews for an admin (dedup by name).
 *
 * Idempotent: re-running only acts on drinks still unmatched.
 */
export async function syncCatalogue(
  db: ServiceClient,
  opts: { provider?: string; dryRun?: boolean; log?: (m: string) => void } = {}
): Promise<SyncCatalogueResult> {
  const log = opts.log ?? ((m: string) => console.log(m));

  // Load catalogue once (for dup detection + AF guard).
  const { data: catRows, error: catErr } = await db
    .from("drinks")
    .select("id, name, category, subcategory, brand, abv, aliases");
  if (catErr) throw catErr;
  const catalogue = (catRows ?? []) as CanonicalDrink[];

  // Distinct unmatched names among ingested venue_drinks.
  let q = db.from("venue_drinks").select("raw_name").is("drink_id", null);
  if (opts.provider) q = q.eq("provider", opts.provider);
  const { data: rows, error } = await q;
  if (error) throw error;

  const names = [...new Set((rows ?? []).map((r) => r.raw_name))];
  log(`[catalogue] ${names.length} distinct unmatched drink names`);

  const result: SyncCatalogueResult = {
    distinctUnmatched: names.length,
    autoCreated: 0,
    linked: 0,
    queuedForReview: 0,
  };

  // Names already pending review — don't re-queue.
  const pending = new Set<string>();
  {
    const { data } = await db.from("drink_match_reviews").select("raw_name").eq("status", "pending");
    for (const r of data ?? []) pending.add(r.raw_name.toLowerCase());
  }

  for (const rawName of names) {
    const decision = decideCatalogue(rawName, catalogue);

    if (decision.action === "skip") continue;

    if (decision.action === "review") {
      if (!pending.has(rawName.toLowerCase())) {
        if (!opts.dryRun) {
          await db.from("drink_match_reviews").insert({
            raw_name: rawName,
            candidate_drink_id: null,
            confidence: null,
          });
        }
        pending.add(rawName.toLowerCase());
        result.queuedForReview++;
      }
      continue;
    }

    // auto_create
    if (opts.dryRun) {
      result.autoCreated++;
      log(`  would create: "${rawName}" (${decision.category}/${decision.subcategory})`);
      continue;
    }

    // Insert provisional canonical drink; UNIQUE(name,category) guards dupes.
    const { data: created, error: insErr } = await db
      .from("drinks")
      .insert({
        name: rawName.trim(),
        category: decision.category,
        subcategory: decision.subcategory,
        is_verified: false,
        aliases: [rawName.trim()],
      })
      .select("id")
      .maybeSingle();

    // If a race/dup hit the unique constraint, fall back to review and move on.
    if (insErr || !created) {
      log(`  create skipped for "${rawName}" (${insErr?.message ?? "conflict"})`);
      continue;
    }

    result.autoCreated++;
    // Add to in-memory catalogue so later names in this run dedupe against it.
    catalogue.push({
      id: created.id,
      name: rawName.trim(),
      category: decision.category,
      subcategory: decision.subcategory,
      brand: null,
      abv: null,
      aliases: [rawName.trim()],
    });

    // Link every matching unmatched venue_drink to the new canonical drink.
    // Returning ids gives us the number linked without a second query.
    let link = db
      .from("venue_drinks")
      .update({ drink_id: created.id })
      .is("drink_id", null)
      .eq("raw_name", rawName);
    if (opts.provider) link = link.eq("provider", opts.provider);
    const { data: linked, error: linkErr } = await link.select("id");
    if (linkErr) throw linkErr;
    result.linked += linked?.length ?? 0;
  }

  log(
    `[catalogue] created ${result.autoCreated} provisional drinks, ` +
      `queued ${result.queuedForReview} for review`
  );
  return result;
}
