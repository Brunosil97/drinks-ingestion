# ADR-0006: Adapters return verbatim source data; the core normalises

**Status:** Accepted · 2026-09-06

## Context

Two bugs pointed at the same design question — *where does interpretation
belong?*

1. The Wetherspoon's feed pads some names (`"Hooch "`, `"Archers peach
   schnapps "`). Untrimmed, these split one product into two catalogue entries
   and left ~2,700 rows unmatched. The fix was `.trim()` — added inside the
   Wetherspoon's adapter, where the bug was observed.
2. Pint normalisation was also in the adapter. But it needs the drink's
   **category**, which is only known *after* matching, which happens in the
   core. The adapter was making a decision it lacked the information to make —
   and got it wrong for 8,719 rows (see [ADR-0005](0005-price-normalisation-to-pints.md)).

Padded names are not a Wetherspoon's quirk; every feed does it. Fixing it per
adapter means every future provider re-learns the same lesson.

## Decision

**Adapters map, they do not interpret.** A `DrinksProvider` returns the source's
values as faithfully as the type allows:

- the source's own price, in integer minor units (the only conversion an adapter
  does, because it's a lossless unit change)
- the source's currency
- `alcoholUnits` when the source reports it
- a trimmed name (whitespace only — a transport artefact, not a judgement)

Everything else is the core's job: name normalisation, serving inference, ABV
extraction, alcohol-free detection, drink matching, and pint normalisation —
which now runs in `prepareDrinks()`, where both the raw drink *and* its matched
category are in scope.

## Consequences

**Good**
- Provider #2 inherits every normalisation rule for free instead of rediscovering
  them.
- Interpretation happens where the information exists. The pint bug was
  structurally impossible to fix in the adapter.
- Adapters stay small and easy to review — the Wetherspoon's one is ~80 lines and
  contains no business rules.
- `raw_venue_drinks` stores genuinely verbatim values, which is what makes
  [ADR-0004](0004-immutable-provenance-derived-canonical.md) work.

**Costs**
- `RawVenueDrink` needs fields that only some sources populate (`alcoholUnits`,
  `brand`, `abv`), so the type is partly aspirational. `brand` is currently
  populated by no provider, which means ladder steps 4–5 never fire.
- A source-specific quirk that genuinely *is* unique to one feed now has a less
  obvious home. Acceptable: none has appeared yet, and the trim case proves the
  instinct to localise is usually wrong.

## Rule of thumb

If the fix would be needed by a second provider, it belongs in the core. If it
requires information the adapter doesn't have, it *must* be in the core.
