# ADR-0005: Normalise draught prices to a pint, gated on category

**Status:** Accepted · 2026-09-06 (supersedes the initial units-only heuristic)

## Context

The Wetherspoon's feed returns one price per product, but **the measure that
price refers to is inconsistent** — for some drinks it's a half, for others a
pint. The feed never states the measure. It does give `units` (UK alcohol units
= litres × ABV).

Showing those prices raw is actively misleading. A user reported Guinness at
£2.55 when the Wetherspoon's app showed £5.10; the £2.55 was a correctly-priced
*half*, displayed unlabelled so it read as a pint. Same again later for Ruddles
Best at £1.10 vs £2.20.

Since `units = volume × ABV`, volume is derivable *if* ABV is known. The
catalogue's `abv` column is empty, so it isn't.

## Decision

Normalise **draught beer and cider** to a comparable **per-pint** price,
classified from `units`, and flag derived prices as approximate.

- half (284 ml): **0.6 – 1.72** units → price × 2, `price_is_derived = true`
- pint (568 ml): **1.76 – 3.6** units → price as-is
- anything else → leave the raw price and serving untouched

**The gate matters more than the bands.** `toPintPrice()` requires the matched
drink's **category** and returns null for anything that isn't beer/cider.

## Why the category gate is essential

The first version classified on units alone. That was wrong in a way that
shipped: a 25 ml spirit measure is ~0.9 units and a half of weak ale is ~0.97
units — **indistinguishable by units**. Running the heuristic on everything
wrongly doubled **8,719 rows** of spirits, RTDs and wine. Disaronno displayed
£9.20 instead of £4.60; Skittlebomb £7.90 instead of £3.95.

Category cleanly separates them. Measured across ~46k beer/cider rows, the unit
distribution has a genuine **empty gap at 1.72–1.76** with no overlap between the
half and pint clusters — so *within* draught the split is unambiguous, which is
also why the bands could then be widened to catch weak ales like Ruddles (0.966
units) that the original 1.0 floor excluded.

This also forced an architectural correction: normalisation moved **out of the
provider adapter into the core**, because the category is only known *after*
matching. See [ADR-0006](0006-normalise-in-core-not-adapters.md).

## Consequences

**Good**
- Prices are comparable across pubs, which is what makes "cheapest pint" possible
  later.
- Verified: Ruddles £2.20/pt, Guinness £5.10/pt, Bud Light £2.49/pt (a real pint,
  correctly *not* doubled), Disaronno £5.10 with no pint label.
- Failure mode is conservative: values outside the bands stay unclassified and
  keep the raw price rather than publishing a guess.

**Costs**
- A doubled half is an **estimate**. A pint is usually exactly 2× a half, but a
  pub can discount it. Surfaced honestly in the UI as `~£5.10/pt`, with the
  notation explained above the drinks list.
- The bands are empirical, derived from one provider's data. Another chain may
  need different ones — a signal to revisit, not to widen blindly.
- Non-draught drinks show the source's own measure with no measure label at all,
  which is a gap (a 25ml vs 50ml spirit is not distinguished).

## When to revisit

Populate `drinks.abv`. Then `volume = units / abv` gives the measure directly and
the whole band heuristic can be replaced with arithmetic. The bands are a
documented stand-in with a named exit condition, not a permanent answer.
