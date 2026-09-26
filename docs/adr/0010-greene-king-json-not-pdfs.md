# 0010 — Greene King: ingest the JSON menu API, not the PDFs

Status: **Accepted**

## Context

Greene King is the largest single UK opportunity by venue count. Three routes to
its drinks data were investigated, and only one is viable.

**1. Mobile BFF** (`prod-mobile-bff.greeneking.co.uk`) — referenced in the
site's own config, and carries the richest data. Akamai returns `403` on every
path; it is authenticated. Not pursued.

**2. Site menu API** (`www.greeneking.co.uk/api/menus/getmenus/{storeId}`) —
public, unauthenticated JSON. Tags every product `productType: "Drink"` or
`"Other"`, and prices each portion separately with a stated measure.

**3. PDF menus** on Content Hub — some venues link a drinks PDF.

The estate is **1,566 venues**, not the 2,700 Greene King quotes: the larger
figure counts tenanted and leased pubs, which the store locator does not list
and which publish no menus centrally.

### Why not the PDFs

Measured, not assumed:

- Across 100 sampled venues, **zero** drinks PDFs. All 44 Content Hub assets
  found were images shared by 6–40 venues (brand furniture).
- Three of four sampled Farmhouse Inns venues return a byte-identical 56,677-byte
  page with no menu at all.
- In the one drinks PDF we did examine, the beer and cider section carries **no
  printed prices**. Coordinate analysis put the nearest price token 607–789
  points away — it belonged to the Hot Drinks column on the far side of the page.

So PDFs are rare, individually curated, and thin on exactly the prices we want.
An extractor would need per-layout coordinate heuristics and would confidently
mis-attribute a cappuccino's price to a cider. Given the platform's provenance
guarantee (ADR-0004), a plausible-but-wrong price is worse than no price.

## Decision

Ingest via the **JSON menu API only**. Enumerate venues from the Woosmap store
locator the pub finder uses. Do not parse PDFs.

## Consequences

**What this yields.** Roughly 30% of venues publish a drinks menu; the rest are
food-only. That is the source's editorial choice, not a fetch failure, so
`no-drinks-on-menu` is an expected outcome rather than an error.

**It is a wine and cocktail feed.** Draught beer is almost entirely absent —
Greene King does not publish per-pub draught prices outside its app. Coverage
skews to the branded food-led formats (Hungry Horse ~68%, Chef & Brewer ~53%)
and is near zero for Farmhouse Inns, MPCo and Belhaven.

**Prices are genuinely per-venue** — 96% of products priced at three or more
venues vary between them. This is real local price data, not a brand template.

**Serving sizes are stated, never inferred.** This is the first source to price
one product at several measures (125/175/250ml/bottle, 25/50ml). Each measure
becomes its own row, which is what `venue_drinks`'s
`(place_id, drink_id, serving_type, serving_size_ml)` key exists for. Unlike
Wetherspoons (ADR-0005) nothing is derived, so `price_is_derived` is always
false and pint normalisation is not involved.

**Unpriced drinks are kept.** About 0.9% of products have no published price.
They are still ingested: knowing a pub serves Bollinger is worth surfacing even
without the price.

## Rate limiting, and a bug worth remembering

Woosmap throttles a sustained sweep. The first implementation used concurrency 8
with no retries and a `catch {}` that ignored failures: **401 of 520 grid
searches failed and the provider reported 57 venues instead of 1,566** — with no
error. A partial sweep is indistinguishable from a smaller estate.

Two guards came out of that, both load-bearing:

- retries with backoff live in the client, since completeness depends on them;
- `listVenues()` **throws** if more than 10% of grid searches fail, rather than
  returning a partial estate that looks like a successful run.

The menu API also returns a transient `500` on roughly 3% of requests, retried
in the client.
