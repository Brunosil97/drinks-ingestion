# ADR-0007: This service owns no migrations; schema lives in the mobile repo

**Status:** Accepted · 2026-09-05

## Context

Three repos share one Supabase project: the PubMates mobile app, the venue
website, and this ingestion service. The mobile repo already held the full
migration history (`supabase/migrations/`, 34 files at the time).

A new service that adds eight tables and several functions could reasonably own
its own migration directory. With one database, that means two independent
sequences applying DDL to the same schema, with no shared ordering.

## Decision

**All migrations live in the mobile repo**, in the existing numbered sequence
(`035_drinks_ingestion.sql` onward). This repo contains no `supabase/` directory
and applies no DDL.

Generated types are pulled from the live database (`npm run gen:types`) rather
than derived from local migration files, so each repo types itself against what
actually exists.

## Consequences

**Good**
- One ordered history for one database. No possibility of two sequences racing.
- Existing conventions carry over — the mobile repo's migrations already use
  detailed header comments explaining *why*, plus defence-in-depth (policy +
  trigger guard), and the ingestion migrations follow the same style.
- Reviewing a schema change means reading one directory.

**Costs**
- A change driven entirely by this service is authored in a different repo,
  which is awkward and easy to forget. It happened once: migration `038` was
  applied to production but never written to a file — caught only by an explicit
  audit comparing `supabase_migrations.schema_migrations` against the local
  directory.
- Cross-repo coupling: this service's tests and code assume schema it cannot
  itself provision.

**Mitigation:** after applying any migration, verify the local file exists and
matches production. Migration parity is an explicit audit step.

## Notes

Migrations are applied via the Supabase MCP tooling and written to a file in the
same change — the file is the record, the MCP call is the application. Both must
happen; neither alone is sufficient.
