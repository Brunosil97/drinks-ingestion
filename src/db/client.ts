import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types.js";

/**
 * Service-role Supabase client — bypasses RLS. CLI/worker only, never a client.
 * Mirrors the website's getSupabaseAdmin() pattern (pubmates-website/src/lib/supabase/admin.ts).
 *
 * Typed against the generated `Database` schema (src/db/database.types.ts),
 * regenerate with `npm run gen:types` after any migration.
 */
export type ServiceClient = SupabaseClient<Database>;

let _client: ServiceClient | null = null;

export function getServiceClient(): ServiceClient {
  if (_client) return _client;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url) throw new Error("SUPABASE_URL is not set");
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set");

  _client = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return _client;
}
