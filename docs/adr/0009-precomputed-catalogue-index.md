# ADR-0009: Precompute a catalogue index once per run

**Status:** Accepted · 2026-09-06

## Context

`matchDrink` compares an incoming drink against the whole canonical catalogue.
For each call it re-derived, for every catalogue entry: the normalised name, the
normalised brand, normalised aliases, an alcohol-free flag, and (in the fuzzy
step) a trigram set.

Those values depend only on the catalogue row. They are **constant for an entire
run**. They were being recomputed ~1,400 times per drink, across ~117,000
drinks.

Measured cost: `normalizeDrinkName` ~0.48 µs and `similarity` ~1.97 µs, giving
~4.8 ms per drink and **~6.9 minutes of pure CPU per full ingest** — on top of
network time.

A related waste sat in `normalizeDrinkName` itself: it compiled 13 regexes *per
call* in a loop over noise tokens.

## Decision

Build a `CatalogueIndex` **once per run** (`core/match/catalogue-index.ts`),
holding only catalogue-side derivations:

- per entry: `normName`, `normBrand`, `normAliases`, `isAF`, `nameTrigrams`
- lookup maps: normalised name → id, alias → id
- a brand bucket: normalised brand → entries
- entries pre-partitioned by alcohol-free status

`matchDrink` then becomes: steps 2–3 are O(1) map lookups instead of linear
scans; steps 4–5 iterate only same-brand entries; step 6 reuses cached trigram
sets and exits early on a perfect match. The alcohol-free guard becomes a
partition pick rather than a filter over the whole catalogue.

Separately, the noise-token regexes were hoisted to a single precompiled
alternation at module load.

`matchDrink` still accepts a plain `CanonicalDrink[]` (building an index
internally) so tests and one-off calls stay simple.

## Consequences

**Good**
- **37× faster**: 3,524 µs → 96 µs per call; ~6.9 min → ~11 s per run, for a 3 ms
  one-time build.
- Provider-agnostic. It caches values derived purely from the catalogue, so
  nothing about it depends on what shape a future provider returns — which is
  why this was safe to do *before* provider #2 rather than after.

**Costs**
- Two code paths (index and plain array) that must agree. Mitigated by 10
  equivalence tests asserting identical results across aliases, the AF boundary,
  brand matching, fuzzy, unknowns and empty input — the index may change *how
  fast* matching is, never *what* matches.
- The index is built per run and held in memory; at ~1,400 entries this is
  trivial, but it is not free at a much larger catalogue.

## Deliberately not done

Brand-bucket tuning and ladder reordering. `brand` is currently populated by **no
provider**, so steps 4–5 never fire — optimising an unexecuted path would be
guessing. Revisit when a real second provider shows actual field availability.
