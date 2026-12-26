# ADR-0003: Deterministic matching ladders, with humans for the uncertain tail

**Status:** Accepted · 2026-09-05 · steps 2 and 3 swapped by [ADR-0013](0013-whole-catalogue-own-name-first.md)

## Context

Two matching problems, both fuzzy:

1. **Venue matching** — is the chain's "Penderel's Oak" the same pub as
   PubMates' "Penderel's Oak - JD Wetherspoon"? The available signals are weak:
   only ~4% of `places` rows have a parseable postcode, ~5% a website, and there
   are 270 duplicate pub names in the table.
2. **Drink matching** — is `"Guinness Draught (Pint)"` the catalogue's
   `"Guinness"`? Sources describe the same product many ways.

An LLM would handle both. It would also be non-deterministic, unauditable, cost
money per row across ~117k rows, and make a wrong answer indistinguishable from a
right one.

## Decision

**Deterministic rules first, ordered by confidence. AI is not in the loop.**
Anything the rules can't resolve goes to a human review queue rather than a
guess.

**Drink ladder** (`core/match/drink.ts`), each step returning a confidence:

1. known external product-id mapping → 1.00
2. catalogue alias exact → 0.98
3. normalised name exact → 0.95
4. brand + product name → 0.90
5. brand + ABV bucket → 0.85
6. fuzzy trigram → its similarity; ≥0.90 auto-accepts, ≥0.55 becomes a review
   candidate, below that is no match

**Venue matching** (`core/match/venue.ts`) scores `0.6 × geo + 0.4 × name`
similarity in a ~110m window, then tiers:

- **≥0.92 → auto-link**
- **0.75–0.92 → link but flag `needs_confirmation`** (drinks show; reversible)
- **<0.75 → review queue, no link**

The tiering is deliberate: chains publish accurate coordinates and distinctive
names, so a strict bar is *easy to clear* for exactly the venues we want wide
coverage on. Independents — dup names, no postcode — correctly fall to review.

Accepting a drink review writes the raw name back as an **alias**, so the same
name resolves deterministically next time. The catalogue teaches itself.

## Consequences

**Good**
- Every match is explainable and reproducible. `source_confidence` and
  `match_method` record how a link was made.
- No per-row inference cost.
- Errors are correctable at the data layer (add an alias) rather than by prompt
  tuning.
- Measured on the real feed: 99.4% of ~117k rows matched, 0 pending reviews after
  one admin pass.

**Costs**
- The rules are hand-maintained and will need extending per provider.
- The `needs_confirmation` band shows drinks before a human confirms, so a rare
  wrong match is user-visible — accepted deliberately in exchange for coverage,
  and always reversible.
- A human has to work the queue. The bulk import made this concrete: ~950 drinks
  needed categorising in one pass.

## Notes

The alcohol-free guard is a hard override on this ladder: a drink whose name
signals 0.0/alcohol-free can never match an alcoholic candidate at *any* step,
regardless of name similarity. "Guinness 0.0" and "Guinness" are different
products, and conflating them would corrupt favourites and price comparisons.
See [ADR-0005](0005-price-normalisation-to-pints.md) for the related case where
a heuristic ran on data it shouldn't have.
