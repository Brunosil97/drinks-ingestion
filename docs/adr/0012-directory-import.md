# ADR-0012: The UK pub list is built from open data and imported here

**Status:** Accepted · 2026-12-26

## Context

pubmates now keeps its own list of UK pubs in `pub_directory` (ADR-0069 in the
mobile repo). Something has to build it, check it and load it. This service already
has the service-role key, the chains' own venue lists and the name matching.

The first version of the list looked fine on its own terms, with tidy counts and no
repeats, and still missed about one Wetherspoon's in seven. Only comparing it with an
independent list showed that.

## Decision

- **Building and importing are separate steps.** `scripts/directory/build_directory.py`
  writes a CSV from Overture Maps and the food hygiene register.
  `npm run directory:import -- --file <csv> [--dry-run]` checks and loads it.
- **The import refuses a bad file** instead of loading part of it: a missing column,
  more than 1% bad rows, or too many missing chain pubs.
- **The chains' own lists are the yardstick.** `MAX_MISSED` in
  `src/core/directory/coverage.ts` holds the limits. Lower them when a build does
  better. Never raise one to get a file through.
- **All or nothing.** Rows are staged in batches, then `apply_directory_import` applies
  them in one transaction. A failed batch clears up and applies nothing.
- **Every ingest ends by linking.** After the last provider, `linkDirectory` ties new venues
  to `pub_directory` and refreshes its drinks flags. It runs once, never on a dry run, and is
  safe to repeat. If it fails the drinks are already saved and the next run picks it up.
- **Still never calls Google.** The app links a pub to Google when somebody opens it.

## Consequences

**Good**
- A source changing shape stops the import instead of emptying the map.
- Running the same file again writes nothing to `pub_directory`.

**Costs**
- A Python script in a TypeScript repo, needing `pyarrow` and `duckdb`, about 1 GB of
  memory and a download of roughly 500 MB.
- The yardstick only covers chains. Independent pubs are missed more often, and nothing
  here measures that.
- Nothing runs the import yet. It is manual until scheduling is settled (ADR-0008).
- Every import stages the whole list, about 20 MB of writes, even when little changed.
