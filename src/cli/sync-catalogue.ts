/**
 * Grow the master `drinks` catalogue from unmatched ingested drinks.
 *
 *   tsx src/cli/sync-catalogue.ts               # all providers
 *   tsx src/cli/sync-catalogue.ts wetherspoons  # one provider
 *   tsx src/cli/sync-catalogue.ts wetherspoons --dry-run
 *
 * Auto-creates provisional (is_verified=false) canonical drinks for clearly-new
 * drinks with a confident category; queues the rest for admin review. Never
 * merges alcohol-free with alcoholic products.
 */
import { getServiceClient } from "../db/client.js";
import { syncCatalogue } from "../core/catalogue/index.js";

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const provider = args.find((a) => !a.startsWith("--"));

  const db = getServiceClient();
  console.log(`=== sync catalogue${provider ? ` (${provider})` : ""}${dryRun ? " DRY RUN" : ""} ===`);
  const res = await syncCatalogue(db, { provider, dryRun });
  console.log(
    `--- done: ${res.distinctUnmatched} unmatched names, ` +
      `+${res.autoCreated} provisional drinks, ${res.linked} venue_drinks linked, ` +
      `${res.queuedForReview} queued for review`
  );
}

main().catch((err) => {
  console.error("Catalogue sync failed:", err instanceof Error ? err.stack : err);
  process.exit(1);
});
