# ADR-0002: Key drinks to a chain-venue identity, not a `place_id`

**Status:** Accepted · 2026-09-05 · the map being 100% Google-driven changes with [ADR-0012](0012-directory-import.md)

## Context

PubMates' `places` table is **lazy**: a pub only gets a row after a user views
it. At the time of this decision it held ~6,900 rows — a small fraction of UK
pubs, and only ~28 of Wetherspoon's ~800.

That creates a problem for ingestion. Pulling every Wetherspoon's venue produces
drinks for ~800 pubs, but ~770 of them have no `places` row to attach to. The
naive model — `venue_drinks.place_id NOT NULL` — would mean either discarding
most of what we ingest, or pre-inserting 800 pubs into `places` from a
non-Google source and inheriting a dedupe problem when a user later views one.

## Decision

Drinks belong to a **chain-venue identity**, and the PubMates pub is a *late,
optional* attachment.

- `provider_venues` holds the chain's own venue (its `venueRef`, name, postcode,
  coordinates) independent of PubMates.
- `venue_external_ids` links that venue to a `places` row, with
  **`place_id` NULLABLE**.
- `venue_drinks.place_id` is likewise nullable and gets backfilled on link.

Two paths to becoming visible:

1. **Forward match** at ingest, for pubs already in `places`.
2. **Reverse match** — an `AFTER INSERT` trigger on `places` links a waiting
   chain venue the moment a user first views that pub.

The trigger is the only reliable hook because `places` is written from 4+ call
sites across two repos; application-level code would miss some of them.

## Consequences

**Good**
- Ingest the full national estate up front. Coverage is not limited by what users
  happen to have browsed.
- A user opening a chain pub for the first time sees a full drinks list
  immediately — verified in production: Beckett's Bank linked at 0.9739
  confidence and surfaced 164 drinks on first view.
- The discovery map stays 100% Google-driven; nothing about ingestion changes how
  pubs are found.

**Costs**
- Most ingested rows are invisible until someone visits that pub, so a large part
  of the dataset does no user-facing work yet (84 of 793 venues linked at time of
  writing).
- The trigger sits on a hot path — every first-view of any pub. Mitigated by a
  partial index limiting candidates to unlinked chain venues, and by wrapping the
  whole trigger body in an exception handler so a matching failure can never
  block a `places` insert.
- Nullable `place_id` means every consumer must handle unlinked rows. The public
  read policy filters on `place_id IS NOT NULL` so unlinked drinks are never
  exposed.

## Alternatives rejected

- **Pre-seed `places` from chain data** — makes ingestion a writer of the
  discovery dataset and creates dedupe work when Google later caches the same
  pub. Rejected as too invasive for the benefit.
- **Batch re-matching on a schedule** — simpler, but a newly-viewed pub would
  show nothing until the next run. The whole point is that drinks are *already
  there*.
