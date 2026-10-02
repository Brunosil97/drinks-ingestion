# 0011 — Classifying which QikServe venues are pubs

Status: **Accepted**

## Context

QikServe was added as a brand-list provider: search `/api/venues?name=<brand>`
for Be At One, Walkabout, Yates and so on, and ingest everything returned. That
is safe because we know those estates are pubs.

Sweeping the venue namespace showed the brand list was leaving a lot behind.
Stonegate's traditional estate is on the same platform under each pub's **own**
name — "The Bricklayers Arms", "Famous Cock Tavern", "Mermaid Tavern" — with no
brand prefix, so a brand search never sees them. A sweep of pub-sign words found
~326 such candidates, several with very large drink lists (Bell Crown 750, The
Bricklayers Arms 672).

The problem is that QikServe is a **global hospitality platform**, not a pub
platform. Of roughly 3,100 live GBP venues, most are cafés, airport concessions
and fast food — Caffè Nero alone has 784. A name sweep drags all of that in.

## Two signals, neither sufficient

**Name alone** admits "Wendys Blackpool", "Bella Italia", "Tenpin", and bare
chain listings like "Cardiff, 140 Queen St" — which matches on *Queen*.

**Menu alone** admits any licensed restaurant. KOI Ramen has 78 priced drinks;
a Pizza Express sells wine and beer. Serving alcohol does not make a pub.

## Decision

Combine them. A venue found by name sweep is ingested only if it:

1. is not a known non-pub chain (checked on name, and absolute — a TGI Fridays
   sells cocktails across many sections and is still not a pub);
2. serves alcohol (at least one beer/cider/spirit/wine/cocktail section);
3. has at least 40 priced drinks (Wendy's showed 18 soft drinks; sampled pubs
   ran 89–750);
4. spreads them across at least 2 pub-drink sections;
5. and then either has a pub-like name **or** an emphatically bar-like menu
   (4+ pub sections), which admits places like "Bluebell Fulwell Sunderland".

Venues found by **brand** search skip the test entirely — those estates are
known. The discovery route is recorded on the raw payload at enumeration time,
since `getDrinks` otherwise cannot tell how a venue was found.

The test runs in `getDrinks`, not `listVenues`, because the deciding signal is
the menu and the menu is not available until it is fetched.

## An item-level food guard

Section classification cannot catch everything. "Ale Battered Fish & Chips"
sits inside a drinks section and leads with a drink word; "Blue Raspberry Pie"
likewise. A separate item-name check blocks these — 92 such items in a 28-venue
sample.

Two section-level leaks were fixed at the same time: "The Classics & Bowls"
(reads as cocktails via *classic*, serves fish and chips) and
"2 Meals & 2 Drinks Deal".

## Consequences

Validated on 28 live venues: **15 admitted, 13 rejected, no errors either way**.
Projection across the candidate set is ~187 pubs and ~34,000 drinks — comparable
to the entire Greene King haul, on an adapter we already had.

**The thresholds are tuned to prefer missing a pub over admitting a restaurant.**
A missed pub costs coverage and can be recovered by loosening a number; a burger
on a pub profile is a visible correctness failure. That asymmetry is the whole
basis for the settings above, and should survive any retuning.

**Known false positive, accepted:** the food guard blocks "Kraken Roast Coffee",
which is a rum, because of *roast*. Losing one spirit is cheaper than admitting
fish and chips. It is covered by a test so the next person knows it is
deliberate.

**This will need maintenance.** The exclusion list names specific chains, and
new ones will appear on the platform. The failure mode is visible (a café on a
pub profile) rather than silent, which is the right way round.
