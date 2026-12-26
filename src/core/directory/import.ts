import { z } from "zod";
import type { ServiceClient } from "../../db/client.js";
import type { DirectoryRow } from "./rows.js";

const BATCH = 1000;

const resultSchema = z.object({
  rows: z.number(), new: z.number(), updated: z.number(),
  missed: z.number(), merged: z.number(), id_clashes: z.number(),
});
export type ImportResult = z.infer<typeof resultSchema>;

/**
 * Stage a checked list, then apply it in one database transaction. If any batch
 * fails, what was staged is removed and nothing is applied, so `pub_directory`
 * never sees part of a list.
 */
export async function importDirectory(
  db: ServiceClient,
  rows: DirectoryRow[],
  opts: { runId: string; batchSize?: number; log?: (m: string) => void }
): Promise<ImportResult> {
  const { runId, batchSize = BATCH, log = console.log } = opts;

  for (let from = 0; from < rows.length; from += batchSize) {
    const batch = rows.slice(from, from + batchSize).map((r, i) => ({ ...r, run_id: runId, row_no: from + i + 1 }));
    const { error } = await db.from("pub_directory_import").upsert(batch, { onConflict: "run_id,row_no" });
    if (error) {
      const cleanup = await db.from("pub_directory_import").delete().eq("run_id", runId);
      throw new Error(
        `staging failed at row ${from + 1}: ${error.message}. Nothing was applied` +
          (cleanup.error ? `, but staged rows remain for run ${runId}` : "")
      );
    }
    log(`  staged ${Math.min(from + batchSize, rows.length)} / ${rows.length}`);
  }

  const { data, error } = await db.rpc("apply_directory_import", { p_run_id: runId });
  if (error) {
    // The staged rows are kept: a timeout here can be finished in the SQL Editor.
    throw new Error(
      `apply_directory_import failed: ${error.message}. Nothing was applied and the rows are still staged. ` +
        `If it timed out, run this in the SQL Editor: select apply_directory_import('${runId}');`
    );
  }
  return resultSchema.parse(data);
}
