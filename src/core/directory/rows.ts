import { z } from "zod";

/** Same limits as the check constraints on `pub_directory`. */
const UK = { south: 49, north: 61.5, west: -9, east: 2.5 };

export const COLUMNS = [
  "name", "lat", "lng", "address", "locality", "postcode", "website",
  "confidence", "overture_id", "fhrs_id", "basis",
] as const;

const optional = z.string().transform((s) => s.trim() || null);
const coordinate = z.string().trim().min(1).pipe(z.coerce.number().finite());

const rowSchema = z
  .object({
    name: z.string().trim().min(1, "blank name"),
    lat: coordinate,
    lng: coordinate,
    address: optional,
    locality: optional,
    postcode: optional,
    website: optional,
    confidence: z.enum(["confirmed", "strong", "likely", "hygiene_only"]),
    overture_id: optional,
    fhrs_id: optional,
    basis: optional,
  })
  .refine((r) => r.lat >= UK.south && r.lat <= UK.north && r.lng >= UK.west && r.lng <= UK.east, "pin outside the UK")
  .refine((r) => r.overture_id !== null || r.fhrs_id !== null, "no source ID");

export type DirectoryRow = z.infer<typeof rowSchema>;

export interface ParsedDirectory {
  rows: DirectoryRow[];
  /** Why rows were dropped, and how many. */
  dropped: Record<string, number>;
}

/** Minimal RFC 4180 reader: quoted fields, doubled quotes, line breaks inside quotes. */
export function parseCsv(text: string): string[][] {
  const out: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = text.charCodeAt(0) === 0xfeff ? 1 : 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') field += c;
      else if (text[i + 1] === '"') { field += '"'; i++; }
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n") { row.push(field); out.push(row); row = []; field = ""; }
    else if (c !== "\r") field += c;
  }
  if (quoted) throw new Error("the file ends inside a quoted field, so it is probably cut short");
  if (field !== "" || row.length > 0) { row.push(field); out.push(row); }
  return out;
}

/**
 * Check every row of a built directory file. A few bad rows are dropped and
 * counted. A missing column, or more than 1% bad, means the builder or a source
 * changed shape, so nothing is returned.
 */
export function parseDirectory(text: string): ParsedDirectory {
  const [header, ...lines] = parseCsv(text);
  const missing = COLUMNS.filter((c) => !header?.includes(c));
  if (!header || missing.length > 0) throw new Error(`missing columns: ${missing.join(", ")}`);

  const rows: DirectoryRow[] = [];
  const dropped: Record<string, number> = {};
  const drop = (why: string) => { dropped[why] = (dropped[why] ?? 0) + 1; };
  const seen = new Set<string>();

  for (const line of lines) {
    if (line.length !== header.length) { drop("wrong number of fields"); continue; }
    const parsed = rowSchema.safeParse(Object.fromEntries(header.map((h, i) => [h, line[i]])));
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      drop(issue?.code === "custom" || issue?.message === "blank name" ? issue.message : `bad ${issue?.path.join(".") ?? "row"}`);
      continue;
    }
    const row = parsed.data;
    const ids = [row.overture_id && `o:${row.overture_id}`, row.fhrs_id && `f:${row.fhrs_id}`].filter((x): x is string => !!x);
    if (ids.some((id) => seen.has(id))) { drop("repeated source ID"); continue; }
    ids.forEach((id) => seen.add(id));
    rows.push(row);
  }

  const bad = Object.values(dropped).reduce((a, b) => a + b, 0);
  if (bad > lines.length * 0.01) {
    throw new Error(`${bad} of ${lines.length} rows are bad (${JSON.stringify(dropped)})`);
  }
  return { rows, dropped };
}
