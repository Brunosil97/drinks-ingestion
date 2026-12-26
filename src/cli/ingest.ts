/**
 * Ingestion CLI.
 *
 *   npm run ingest:wetherspoons             # full run
 *   tsx src/cli/ingest.ts wetherspoons --dry-run
 *   tsx src/cli/ingest.ts wetherspoons --limit 5
 *   tsx src/cli/ingest.ts all
 *
 * Requires SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY in the environment
 * (unless --dry-run, which still needs them to read the catalogue + places).
 */
import { getServiceClient } from "../db/client.js";
import { getProvider, providers } from "../providers/index.js";
import { ingestProvider } from "../core/ingest/index.js";
import { linkDirectory } from "../core/directory/index.js";

interface Args {
  target: string;
  dryRun: boolean;
  limit?: number;
}

function parseArgs(argv: string[]): Args {
  const [target = "", ...rest] = argv;
  let dryRun = false;
  let limit: number | undefined;
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (a === "--dry-run") dryRun = true;
    else if (a === "--limit") {
      const n = Number(rest[++i]);
      if (!Number.isFinite(n) || n <= 0) throw new Error("--limit needs a positive number");
      limit = n;
    }
  }
  return { target, dryRun, limit };
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  if (!args.target) {
    console.error(`Usage: ingest <provider|all> [--dry-run] [--limit N]`);
    console.error(`Providers: ${Object.keys(providers).join(", ")}`);
    process.exit(1);
  }

  const db = getServiceClient();
  const names = args.target === "all" ? Object.keys(providers) : [args.target];

  for (const name of names) {
    const provider = getProvider(name);
    console.log(
      `\n=== ingest ${name}${args.dryRun ? " (DRY RUN)" : ""}${args.limit ? ` limit=${args.limit}` : ""} ===`
    );
    const started = Date.now();
    const res = await ingestProvider(db, provider, {
      dryRun: args.dryRun,
      limit: args.limit,
    });
    const secs = ((Date.now() - started) / 1000).toFixed(1);
    console.log(
      `--- ${name} done in ${secs}s: venues=${res.venuesProcessed} found=${res.itemsFound} created=${res.itemsCreated} updated=${res.itemsUpdated} (job ${res.jobId})`
    );
  }

  // Once, after every provider, so new venues join our own pub list (ADR-0012).
  if (args.dryRun) return;
  const { placesLinked, chains, drinkFlagsChanged } = await linkDirectory(db);
  console.log(
    `\n--- directory: places linked=${placesLinked} venues matched=${chains.matched} new pubs=${chains.new_feed_only} ` +
      `named=${chains.brand_rows_named} venues given a place=${chains.venues_given_a_place} drink flags changed=${drinkFlagsChanged}`
  );
}

main().catch((err) => {
  console.error("Ingestion failed:", err instanceof Error ? err.stack : err);
  process.exit(1);
});
