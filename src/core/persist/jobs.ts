import type { ServiceClient } from "../../db/client.js";
import type { Json } from "../../db/database.types.js";

export interface JobCounters {
  itemsFound: number;
  itemsCreated: number;
  itemsUpdated: number;
}

/** Open a provider_sync_jobs row (status='running'). Returns the job id. */
export async function startJob(
  db: ServiceClient,
  provider: string,
  meta?: Json
): Promise<string> {
  const { data, error } = await db
    .from("provider_sync_jobs")
    .insert({ provider, status: "running", meta: meta ?? null })
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
}

/** Close a job with a terminal status + counters (and optional error text). */
export async function finishJob(
  db: ServiceClient,
  jobId: string,
  status: "succeeded" | "failed" | "partial",
  counters: JobCounters,
  errorText?: string
): Promise<void> {
  const { error } = await db
    .from("provider_sync_jobs")
    .update({
      status,
      finished_at: new Date().toISOString(),
      items_found: counters.itemsFound,
      items_created: counters.itemsCreated,
      items_updated: counters.itemsUpdated,
      error: errorText ?? null,
    })
    .eq("id", jobId);
  if (error) throw error;
}
