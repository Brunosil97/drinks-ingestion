# ADR-0001: One ingestion engine, sources as provider adapters

**Status:** Accepted · 2026-09-05

## Context

PubMates wants structured drinks data (what a pub serves, price, measure, ABV,
when last seen, from which source) across the UK. The data lives in many places:
chain ordering APIs, chain websites, CAMRA, and eventually independents' own
menus. Each source has a different shape, different identifiers, and a different
likelihood of breaking.

The obvious first move — write a Wetherspoon's scraper — would have got prices on
screen fastest. The cost shows up at source #2, when matching, normalisation,
persistence, price history and review queues all have to be either duplicated or
retrofitted into something that was never designed to be shared.

## Decision

Build the ingestion **platform** once, and add each source as an isolated
adapter implementing a single interface:

```ts
interface DrinksProvider {
  readonly name: string;
  listVenues(): Promise<ProviderVenue[]>;
  getDrinks(venue: ProviderVenue): Promise<ProviderDrinksResult>;
}
```

The engine (`core/ingest/engine.ts`) knows only these types. It never references
a specific chain. Everything downstream of the adapter — normalisation, drink
matching, venue matching, persistence, price history, staleness, review queues —
is shared.

## Consequences

**Good**
- Adding a chain is an adapter plus fixtures. Provider #2 exercises the same
  engine, so a bug fixed once is fixed for all sources.
- Source failures are contained: a provider throwing doesn't corrupt state, it
  fails its own `provider_sync_jobs` row.
- The interface documents exactly what a new source must supply, which makes
  feasibility assessment concrete rather than speculative.

**Costs**
- More structure than one source strictly needs. `DrinksProvider` has exactly one
  implementation today, which is the classic premature-abstraction smell.
- The abstraction is unproven until provider #2. It was designed against one real
  feed, so some of it will be wrong.

**Accepted risk.** The seam is the stated product goal, and the interface is
~90 lines of mostly documentation. If provider #2 doesn't fit, the interface
changes — that's cheaper than unpicking a monolithic scraper.

## Notes

The first real test is Greene King (Azure APIM, `menuTree`/`portions`/`price` —
a completely different stack from Wetherspoon's), specifically chosen because it
is unlike the source the abstraction was designed against.
