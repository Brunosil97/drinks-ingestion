# drinks-ingestion

Curates structured drinks data — what each UK pub serves, at what price, in what
measure — and feeds it into PubMates.

**One engine, many providers.** Each external source (Wetherspoon's first, then
Greene King, QikServe, Marston's, …) is an isolated adapter that returns
`RawVenueDrink[]`. The engine normalises those drinks against the canonical
`drinks` catalogue, matches venues to PubMates `places`, and persists prices,
provenance and price history into Supabase.

**Not a scraper.** Sources sit behind the `DrinksProvider` interface
([src/providers/types.ts](src/providers/types.ts)); the engine never knows about
a specific chain. Adding a source means adding an adapter, not touching the
engine.

## Principles

These are load-bearing — most were learned the hard way. See [docs/adr](docs/adr)
for the reasoning behind each.

- **Service-role writes only.** Ingestion writes with the Supabase service-role
  key, bypassing RLS. It never runs in an app or client context.
- **Money is integer minor units.** Pence and cents, never floats.
- **Never calls Google.** Venue matching reads only the already-cached `places`
  table and the chain feed, so ingestion adds no Places API cost.
- **Provenance is immutable.** Verbatim source payloads land in
  `raw_venue_drinks` and are never overwritten. `venue_drinks` is *derived*,
  which is what makes a bad backfill reversible.
- **Drinks are keyed to a chain-venue identity, not a `place_id`.** A venue links
  to a PubMates pub when one exists (forward match at ingest) or when a user
  later views that pub (reverse-match DB trigger).
- **Deterministic before clever.** Matching is an ordered ladder of exact rules;
  anything uncertain goes to a human review queue rather than being guessed.

## How it works

```
provider.listVenues()          provider.getDrinks(venue)
        │                                │
        ▼                                ▼
  provider_venues              RawVenueDrink[]  (verbatim price + units)
        │                                │
        │                                ▼
        │                    prepareDrinks(): normalise → match → pint-normalise
        │                                │
        ▼                                ▼
  venue_external_ids  ◄── match ──►  raw_venue_drinks (immutable, hashed)
   (place_id NULLABLE)                   │
        │                                ▼
        │                          venue_drinks  ──append──► venue_drink_prices
        │                                │
        └──── reverse-match trigger ─────┘
              (fires when a place is first cached)
                                         │
                                         ▼
                        get_ingested_drinks_for_place() → pub profile
```

Two ways a chain venue becomes visible in the app:

1. **Forward match** — at ingest, if the pub already exists in `places`, a
   tiered geo + trigram match links it (auto ≥0.92, needs-confirmation ≥0.75,
   else review queue).
2. **Reverse match** — most chain pubs *aren't* in `places` yet, because places
   are only cached when a user first views one. Those venues sit pre-ingested
   with their drinks waiting; a DB trigger on `places` insert links them the
   moment someone opens that pub.

## Layout

```
src/
  providers/         source adapters + the DrinksProvider contract
    wetherspoons/
    qikserve/
    greeneking/
  core/
    normalize/       drink names, venue names, serving size, ABV, alcohol-free,
                     pint normalisation
    match/           venue matching (geo + trigram, tiered),
                     drink matching (deterministic ladder), catalogue index
    ingest/          the provider-agnostic engine
    persist/         batched service-role writers, staleness, job records
    catalogue/       category derivation + provisional-drink creation
  db/                service-role client + generated database.types.ts
  cli/               ingest, sync-catalogue
```

## Setup

```bash
npm install
cp .env.example .env     # fill in SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY
npm run typecheck && npm run lint && npm test
```

## Providers

| Provider | Venues | What it gives | Notes |
|---|---|---|---|
| `wetherspoons` | ~800 | Full range incl. draught | Reports alcohol units, not serving size — pints are *inferred* (ADR-0005) |
| `qikserve` | ~450 | Full range incl. beer | Be At One, Walkabout, Yates, Popworld, Slug & Lettuce, Tank & Paddle, plus independently-named Stonegate pubs. Menus mix food and drink (ADR-0011) |
| `greeneking` | 1,566 | **Wine and cocktails only** | ~30% of venues publish drinks at all; draught essentially absent (ADR-0010) |

QikServe is a global hospitality platform, not a pub one — cafés, airports and
fast food share it. Venues found by brand are trusted; venues found by the
pub-name sweep must pass a name + menu-shape test before ingest
([ADR-0011](docs/adr/0011-qikserve-pub-classification.md)).

Two things differ per source and are worth knowing before reading the data:

- **Serving size** is *stated* by QikServe and Greene King, but *inferred* from
  alcohol units for Wetherspoons. Only inferred prices set `price_is_derived`.
- **Multi-measure pricing** (one wine at 125/175/250ml and a bottle) is Greene
  King only; each measure is its own `venue_drinks` row.

## Commands

```bash
npm run ingest:wetherspoons                    # full run, all venues
npm run ingest:qikserve
npm run ingest:greeneking
tsx src/cli/ingest.ts wetherspoons --limit 5   # smoke run
tsx src/cli/ingest.ts wetherspoons --dry-run   # no writes

npm run directory:import -- --file directory.csv --dry-run   # check a built pub list (ADR-0012)
npm run directory:import -- --file directory.csv             # load it into pub_directory
npm run ingest:all                             # every registered provider
npm run sync:catalogue                         # grow the catalogue from unmatched drinks
npm run gen:types                              # regenerate src/db/database.types.ts
```

## Adding a provider

1. Implement `DrinksProvider` in `src/providers/<name>/` — `listVenues()` and
   `getDrinks(venue)`. Return **verbatim** source values; normalisation is the
   core's job (see [ADR-0006](docs/adr/0006-normalise-in-core-not-adapters.md)).
2. Register it in `src/providers/index.ts`.
3. Add fixtures under `test/fixtures/` and unit-test the mapping offline.

The engine, matching, persistence, staleness and review queues all work
unchanged. Everything else is a data question, not a code one.

## Database

Shares a Supabase project with the PubMates mobile app and venue website; the
project ref lives in `.env`, never in the repo. Schema and migrations live in the
mobile repo under `supabase/migrations/` (this service owns no migrations of its
own — see [ADR-0007](docs/adr/0007-schema-lives-in-the-mobile-repo.md)).

Tables this service writes: `provider_venues`, `venue_external_ids`,
`raw_venue_drinks`, `venue_drinks`, `venue_drink_prices`, `provider_sync_jobs`,
`drink_match_reviews`, `venue_match_reviews`, plus catalogue growth in `drinks`.

## Scheduling — TODO

Ingestion is **manual today**: run the CLI when you want fresh prices. There is
deliberately no scheduled job yet, because how this should run in production is
an open question. Options and trade-offs are written up in
[ADR-0008](docs/adr/0008-scheduling-is-undecided.md).

This is now the most overdue decision in the repo: three providers are live with
different natural cadences (Greene King re-syncs the whole estate in minutes;
Wetherspoons is far heavier), and staleness only advances when a run happens.

`.github/workflows/ci.yml` runs typecheck, lint and tests only — it does not
ingest anything.

## Status

See [STATUS.md](STATUS.md) for current coverage, known follow-ups and the bugs
found in production (worth reading before changing the price or matching logic).
