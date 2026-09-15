# ADR-0008: Scheduling deliberately undecided — ingestion is manual for now

**Status:** Open · 2026-09-06

## Context

Drinks prices go stale. The platform has everything needed to refresh them —
idempotent runs, a staleness state machine, `provider_sync_jobs` for
observability — but nothing currently triggers a run. A GitHub Actions cron was
written and then **removed**, because committing to a mechanism before
understanding the operational shape would be deciding by default.

What's known about the workload today:

- A full Wetherspoon's run takes ~29 minutes, almost all of it network latency —
  ~800 venues processed sequentially with ~8–10 round-trips each.
- Matching CPU is no longer a factor (~11 seconds per run since the catalogue
  index, ADR-0009).
- Runs are idempotent and safe to repeat: a re-run creates nothing new and only
  updates changed prices.
- The service needs the Supabase **service-role key**, so wherever it runs must
  hold a high-privilege secret.

## Decision

**No scheduler. Ingestion is run manually via the CLI**, and the choice is
recorded as open rather than silently deferred.

`.github/workflows/ci.yml` runs typecheck/lint/tests only. It does not ingest.

## Options, with the trade-offs as understood today

**GitHub Actions cron** — zero new infrastructure, free at this scale, secrets
already have a home. But a 29-minute job in CI is an odd fit, the 6-hour job cap
becomes a real ceiling with several providers, and CI outages silently mean stale
prices.

**Supabase Edge Function + `pg_cron`** — matches the pattern the app already uses
for push notifications, and keeps everything in one platform. But Edge Functions
have short execution limits, so a full run would need chunking into per-venue
jobs drained from `provider_sync_jobs` — which is what that table was designed
for, but it's meaningful extra machinery.

**A small always-on worker** (Fly/Railway/Render) — the most natural fit for a
long-running job with a queue, and no execution-time ceiling. But it's the first
piece of persistent infrastructure this project would own, with the cost and
maintenance that implies.

**Manual (today)** — zero cost, full control, correct while there is one provider
and no user expectation of freshness. Doesn't scale past that.

## Open questions to settle first

1. **How fresh do prices need to be?** Chains change prices infrequently; weekly
   is probably ample, but nobody has validated that against real price-change
   frequency — the `venue_drink_prices` history can now answer it empirically.
2. **Whole estate or only linked venues?** Only 84 of 793 venues are linked to a
   PubMates pub. Refreshing just those is ~10% of the work for ~100% of the
   current user-visible value.
3. **How does this compose across providers?** Cadence, rate-limit etiquette and
   failure isolation all get harder with several sources, which is the main
   reason to decide *before* provider #2 rather than after.
4. **Where does the service-role key live**, and who can trigger a run?

## Recommendation when this is picked up

Decide **before adding provider #2**. Likely shape: refresh only linked venues on
a weekly cadence, which cuts the run to a few minutes and makes almost any option
viable — at which point GitHub Actions is probably sufficient, and the decision
becomes cheap to reverse.
