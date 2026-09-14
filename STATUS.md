# Build status

All phases of the drinks-ingestion platform are implemented and tested.

This doc is the running record of **what is true now** — coverage, bugs found,
follow-ups. For **why** the system is shaped the way it is, see
[docs/adr](docs/adr/README.md); ADR-0005 (price normalisation) and ADR-0006
(adapters don't interpret) are worth reading before touching price logic.

## Phases

| Phase | What | State |
|-------|------|-------|
| PR1 | Repo scaffold (TS, vitest, ESLint, CI) | done |
| PR2 | Migrations `035_drinks_ingestion`, `036_venue_name_normalizer` | applied to prod |
| PR3 | Core engine: normalise / match / persist | done, unit-tested |
| PR4 | `WetherspoonsProvider` + `ingest` CLI | done, live-validated |
| PR5 | Mobile `useIngestedDrinks` + `IngestedDrinksCard` on pub profile | done |
| PR6 | Reverse-match trigger (place insert → link chain venue) | proven E2E |
| PR7 | Catalogue growth via alias-back on review accept | done (in admin) |
| PR8 | Admin review UI (drinks + venues) in the website | done, typechecks |
| PR9 | Staleness state machine + GitHub Actions schedule | done |
| Batch | Per-venue bulk writes (~15× faster, idempotent) | done |

## Architecture recap

External feed → `WetherspoonsProvider` → `RawVenueDrink[]`
→ normalise (drink/venue name, serving, ABV) → match (venue: geo+trgm tiered;
drink: deterministic ladder) → persist (raw → venue_drinks → price history) →
`get_ingested_drinks_for_place` RPC → mobile pub profile.

- **One platform, many providers.** Sources implement `DrinksProvider`; the
  engine is source-agnostic. Add a chain = add an adapter.
- **Prices are integer minor units** (pence/cents). GBP + EUR supported (ROI
  Spoons return EUR).
- **Never calls Google.** Matching reads only cached `places` + the feed.
- **Trigram similarity matches Postgres pg_trgm exactly** (verified), so the
  batch forward-matcher and the SQL reverse-match trigger score identically.
- **Venue-name normalisation** strips operator suffixes ("… - JD Wetherspoon")
  on both sides — in TS and in SQL (`fn_normalize_venue_name`), kept in sync.

## Tables (all new, RLS on)

`provider_venues`, `venue_external_ids` (nullable place_id link),
`raw_venue_drinks` (immutable provenance), `venue_drinks` (derived current fact),
`venue_drink_prices` (append-only history), `provider_sync_jobs`,
`drink_match_reviews`, `venue_match_reviews`.
Public SELECT only on `venue_drinks` / `venue_drink_prices` (matched rows).
`drinks` gained `brand, abv, manufacturer, country, image_url, aliases`.

## Audit checkpoint (2026-09-06)

Full audit of data + code after the catalogue import. Result: **clean**.

| Check | Result |
|---|---|
| Catalogue match rate | **99.4%** (was 29% pre-import) |
| Master catalogue | 1,408 drinks |
| Duplicate names (case-insensitive) | 0 |
| venue_drinks identity duplicates | 0 |
| Orphan FKs (drink / place) | 0 / 0 |
| Non-positive prices | 0 |
| Pending review queue | 0 |
| Price-history rows | 117,490 |
| Tests / typecheck / lint (all 3 repos) | 62 tests pass, 0 TS errors |
| Reverse-match trigger E2E | auto-links at 0.9286, RPC returns £5.10/pt |
| Security advisor (my objects) | no WARN/ERROR; 6 INFO are intentional service-role-only tables |

Bugs found **by this audit** and fixed:
6. £0.00 price on a can was doubled and mislabelled a pint — `toPintPrice` now
   rejects non-positive prices (regression test added).
7. Case-variant duplicate drinks ("Flävar … & Lemon" vs "& lemon") split one
   product across two catalogue rows — merged in prod; `prepareDrinks` now
   collapses case variants via a dedicated `dedupeKey` (the DB-mirroring
   `identityKey` stays verbatim). Regression test added.
8. Trailing whitespace in feed names ("Hooch ") blocked matching for ~2,700 rows
   — adapter now trims; existing rows relinked.
9. Migration 038 existed in prod but not as a local file — written and synced.
10. `fn_normalize_venue_name` had a mutable search_path — pinned.

## Bugs caught by testing against real data

1. `round(double precision, int)` in the trigger — swallowed by the safety
   handler, silently broke all matching. Fixed (cast to numeric).
2. Brand-name match miss ("Punk IPA" vs "BrewDog Punk IPA"). Fixed (strip brand
   from both sides before compare).
3. Operator-suffix mismatch — would have broken all 25 suffixed Spoons in prod.
   Fixed (`fn_normalize_venue_name` + TS `normalizeVenueName`).
4. Duplicate review flooding on re-runs (900 dupes). Fixed (skip names already
   pending) + cleaned prod.
5. EUR prices for ROI venues were hardcoded GBP. Fixed (carry feed currency
   through raw → venue_drinks → price history → UI symbol).

## Pint-normalisation correction (2026-09-06)

Found via a user report: Ruddles Best showed £1.10 where the Wetherspoon's app
showed £2.20. Root cause was **two** defects in the unit-band heuristic:

1. **The 1.0 floor was too high.** Ruddles is 3.4% ABV, so a half is 0.966 units
   — just under the old `HALF_MIN = 1.0`, leaving it unclassified at the half
   price. Weak halves (2.4–3.5% ale) all fell in this hole.
2. **Units alone cannot classify a serving.** A 25ml spirit (~0.9u) and a half of
   weak ale (~0.97u) are indistinguishable by units. The original code ran on
   *every* drink, so the earlier backfill wrongly doubled **8,719 spirits/RTD/
   wine rows** — Disaronno showed £9.20 instead of £4.60.

**Fix — gate on category, then widen the bands.** Measured across ~46k beer/cider
rows, the unit distribution has a genuine empty gap at 1.72–1.76 with no overlap,
so within draught the split is unambiguous:
  - half: 0.6–1.72 units, pint: 1.76–3.6 units (below 0.6 = alcohol-free)
  - `toPintPrice` now requires the drink's category and returns null for anything
    that isn't beer/cider.

**Architectural correction:** normalisation moved out of the Wetherspoons adapter
into `prepareDrinks`, because the category is only known *after* matching. The
adapter now returns the verbatim price plus `alcoholUnits`; the core decides.
`raw_venue_drinks` keeps the untouched source price either way, so provenance is
unaffected and the backfill was reversible.

Production data corrected: 8,719 wrongly-doubled non-draught rows reverted to
source price, 718 duplicate rows removed, and the missed beer/cider halves and
weak pints normalised. Verified: Ruddles £2.20/pt, Guinness £5.10/pt, Bud Light
£2.49/pt (real pint, not doubled), Disaronno £5.10 (no pint label).

## Matching performance (2026-09-06)

`matchDrink` re-derived the whole catalogue's normalised names, brands, aliases
and AF flags on **every call** — ~1,400 entries × ~117,000 drinks per run.
Measured at ~6.9 minutes of pure CPU per full ingest.

Fixed with `buildCatalogueIndex()` (core/match/catalogue-index.ts), built once
per run in the engine. It precomputes only **catalogue-side** derivations —
normalised name/brand/aliases, AF flag, trigram set — plus name/alias lookup
Maps and a brand bucket. Steps 2–3 of the ladder become O(1) Map hits instead of
linear scans; step 4/5 iterate only same-brand entries; step 6 reuses cached
trigram sets and exits early on a perfect match.

**Measured: 37× faster** (3,524 µs → 96 µs per call; ~6.9 min → ~11 s per run),
for a 3 ms one-time index build.

Deliberately provider-agnostic: it caches values derived purely from the
catalogue, so nothing about it depends on what shape a future provider returns.
`matchDrink` still accepts a plain array (tests, one-off calls) and 10
equivalence tests assert the index and array paths return identical results, so
the optimisation can never silently change WHAT matches.

Not done (waits for real provider #2 data): brand-bucket tuning and ladder
reordering, since `brand` is currently populated by no provider and the right
shape depends on what Greene King/QikServe actually supply.

## Cleanup pass (2026-09-06)

Four parallel quality reviews (reuse / simplification / efficiency / altitude).
Applied:

- **Deleted the shadow persistence path.** `writers.ts`'s `insertRawVenueDrink`,
  `upsertVenueDrink`, `appendPrice` and `staleness.ts`'s `reconcileMissingDrinks`
  were dead — `batch.ts` had replaced all of them. ~200 lines removed; the one
  live function moved to `persist/provider-venue.ts`.
- **Fixed a real TS/SQL divergence.** `fn_normalize_venue_name` and
  `normalizeVenueName` were documented as "byte-identical" but weren't: both had
  a *second*, narrower operator list for the parenthesised form, so
  "The Foo (Stonegate)" normalised differently on each side. Both now build the
  paren and dash patterns from ONE shared operator alternation (migration 039),
  and 7 parity cases were added to the test suite — the mechanism a comment was
  previously doing.
- **Fixed taxonomy drift.** `derive-category.ts` emitted `ale` and `hard_seltzer`,
  which aren't in the live taxonomy (it uses `bitter` and `rtd`), so the ingest
  path and the admin UI disagreed on the same drink name. Aligned, plus a guard
  test asserting every derived pair exists in the taxonomy.
- **Removed billions of RegExp constructions.** `normalizeDrinkName` compiled 13
  regexes *per call* in a loop; it runs millions of times per ingest. Now one
  precompiled alternation at module load.
- **Stopped a per-render merge on the pub screen.** `= []` destructuring defaults
  allocated a fresh array each render while react-query data was undefined,
  invalidating `PubDrinksCard`'s merge memo every render. Now a shared stable
  `EMPTY_ARRAY`. `lastVerified` also split into its own memo.
- **Website:** dropped the `requireAdmin` passthrough, the unused
  `adminConfigured`/`isAdminEmail`, and the duplicated admin-email literal in the
  login page — which also fixed a live bug where an admin added via `ADMIN_EMAILS`
  passed the server gate but was rejected by the client's hardcoded check.

Deliberately NOT done (needs a product call):
- `VenueTapsCard`/`SpottedTapsCard` are now orphaned but **not deleted** —
  `VenueTapsCard` had an interactive favourite toggle that `PubDrinksCard` only
  renders statically. Deleting them would lock in that regression.
- `matchDrink` still re-scans the catalogue per drink. The precomputed-index
  optimisation is real but is a behaviour-visible refactor of the matcher; worth
  doing before the next provider, not during a cleanup pass.

## Known follow-ups (not blockers)

- Cross-venue review de-dup within a single run has a rare case-variant edge
  (self-heals next run).
- `needs_confirmation` venue links show drinks + are reversible but don't yet
  appear in a dedicated admin "confirm/unlink" list (drinks-visible was the
  explicit product decision).
- Old single-row writers (`upsertVenueDrink`, etc.) remain exported but the
  engine uses the batch path.

## Running

```bash
npm run ingest:wetherspoons              # full run
tsx src/cli/ingest.ts wetherspoons --limit 5 --dry-run
```
Scheduled weekly via `.github/workflows/ingest.yml` (needs `SUPABASE_URL` +
`SUPABASE_SERVICE_ROLE_KEY` repo secrets).
