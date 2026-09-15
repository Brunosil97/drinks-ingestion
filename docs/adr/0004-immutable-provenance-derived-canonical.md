# ADR-0004: Immutable provenance, derived canonical rows

**Status:** Accepted · 2026-09-05

## Context

Ingested data is interpreted data. A source gives a name and a number; we then
decide what drink it is, what measure it represents, and what price to display.
Every one of those decisions can be wrong, and some were (see
[ADR-0005](0005-price-normalisation-to-pints.md)).

If interpretation is written over the source values, a wrong interpretation is
unrecoverable — you cannot re-derive from data you overwrote, and you cannot
prove what the source actually said.

## Decision

Separate **what the source said** from **what we concluded**.

- `raw_venue_drinks` stores the verbatim payload per observation — the source's
  own price, product id, name, alcohol units, plus the full JSON blob and a
  hash. Rows are **inserted, never updated**; the hash dedupes identical fetches.
- `venue_drinks` is the **derived** current fact: the matched canonical drink,
  the normalised price, the serving, availability, confidence, freshness.
- `venue_drink_prices` is append-only history; prices are never overwritten in
  place.

Every derived row records how it was derived: `source_provider`,
`source_confidence`, `price_is_derived`, `match_method`.

## Consequences

**Good**
- **Bad interpretations are reversible without re-fetching.** This was not
  theoretical: a pint-normalisation bug wrongly doubled 8,719 spirit/RTD/wine
  prices. Because `raw_venue_drinks.raw_price_pence` still held the verbatim
  value, the fix was one UPDATE — no re-scrape, no data loss.
- Price history accumulates for free, enabling "price changed" and trend
  features later.
- Provenance answers "where did this number come from?" per row, which matters
  for a product that shows people prices.

**Costs**
- Roughly double the row count for drinks data (~117k raw + ~117k derived +
  ~117k price history).
- Two write paths per drink instead of one.
- `raw_venue_drinks` grows monotonically; it will eventually need archiving or
  partitioning. `pg_partman` is available and the table was designed with that in
  mind, but nothing is partitioned yet.

## Notes

The derived row is deliberately *not owned* by a single provider — it is the
current best answer, with `source_confidence` recording how much to trust it.
When a second provider covers the same pub, the intended resolution is
source-priority over observations rather than last-write-wins. That path is
designed for but unexercised, since only one provider exists today.
