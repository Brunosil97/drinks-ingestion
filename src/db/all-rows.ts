interface Page<T> {
  data: T[] | null;
  error: unknown;
  count: number | null;
}

const PAGE = 1000;

/**
 * Read every row of a query. Supabase returns at most 1,000 rows and says nothing
 * about the rest: once the catalogue passed 1,000 drinks, the collector matched
 * against a random part of it and turned "Budweiser" into "Budweiser Budvar".
 *
 * The query must ask for `{ count: "exact" }` and have an order that never ties,
 * or pages can overlap. A read that comes back incomplete throws, so a run stops
 * rather than saving wrong matches.
 */
export async function allRows<T>(page: (from: number, to: number) => PromiseLike<Page<T>>): Promise<T[]> {
  const out: T[] = [];
  for (;;) {
    const { data, error, count } = await page(out.length, out.length + PAGE - 1);
    if (error) throw error;
    if (count === null) throw new Error('allRows needs a query with { count: "exact" }');
    out.push(...(data ?? []));
    if (out.length >= count) return out;
    if (!data?.length) throw new Error(`Read ${out.length} of ${count} rows`);
  }
}
