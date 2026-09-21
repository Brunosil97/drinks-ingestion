import { createHash } from "node:crypto";

/**
 * Stable hash of a raw provider payload, used to dedupe identical fetches in
 * `raw_venue_drinks` (unique on provider+venue+product+hash). Keys are sorted so
 * logically-equal payloads hash equal regardless of property order.
 */
export function hashPayload(payload: unknown): string {
  return createHash("sha256").update(stableStringify(payload)).digest("hex");
}

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`).join(",")}}`;
}
