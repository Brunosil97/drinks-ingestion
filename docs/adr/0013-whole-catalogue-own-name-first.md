# ADR-0013: Match against the whole catalogue, and a drink's own name first

**Status:** Accepted · 2026-12-26 · changes the order of steps 2 and 3 in ADR-0003

## Context

On 26 December 2026 a Wetherspoon's run was stopped after 40 pubs because every pub
was gaining and losing about 65 drinks. "Budweiser" had become "Budweiser Budvar"
and "Camden Hells" had become "Camden Hells 0.5". Greene King and QikServe had
already been collected the same way that day. Checking why
turned up three faults:

1. **The catalogue was read in part.** Supabase returns at most 1,000 rows and says
   nothing about the rest. The catalogue passed 1,000 on 6 September; by December the
   collector saw 1,000 of 1,415, without Guinness or Budweiser. A missing drink is
   worse than no match, because its name is then compared with whatever is left.
2. **37 names were both a drink and another drink's alias.** Accepting a review adds
   its name as an alias (ADR-0003). On 6 September some of those names also became
   drinks of their own, and the alias was checked first.
3. **"0%" was never read as alcohol free.** The rule needed a letter straight after
   the `%`, so "Birra Moretti 0%" was stored as Birra Moretti, against the guard in
   ADR-0003.

## Decision

- **`allRows()` (`src/db/all-rows.ts`) for any read that could pass 1,000 rows.** It
  asks for the total and throws if it can't read them all, so a run stops instead of
  saving wrong matches.
- **A drink's own name is checked before any alias**: first as written, then
  normalised. An alias can add a name to a drink, never take one from another.
- **An ordinary drink can't answer to an alcohol-free name**, even if a review said
  so ("San Miguel 0,0" was an alias of San Miguel). A drink in an alcohol-free
  category whose name doesn't say so, like "Corona Cero", matches either way.
- **The oldest drink wins a tie**, so two drinks that normalise to the same name
  resolve the same way on every run.

The confidence floors are unchanged.

## Consequences

- A review accepted onto the wrong drink no longer matters once the right drink exists.
- The 37 pairs are still in the catalogue. Some are one drink listed twice ("The
  Kraken Black Spiced Rum" and "Kraken Black Spiced"), so a drink search can miss some
  pubs until a person merges them.
- After changing matching, compare the result with what is stored before collecting.
  A run that adds and marks missing the same number of drinks in every pub is a
  matching fault, not a menu change.
