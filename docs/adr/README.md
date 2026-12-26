# Architecture Decision Records

Why this service is shaped the way it is. Each record states the context, the
decision, and — importantly — what it costs, so a future change can weigh the
trade-off rather than rediscover it.

Several of these were written *after* a decision proved wrong in production. Those
are the most useful ones.

| # | Decision | Status |
|---|---|---|
| [0001](0001-provider-adapter-architecture.md) | One ingestion engine, sources as provider adapters | Accepted |
| [0002](0002-drinks-keyed-to-chain-venue-identity.md) | Key drinks to a chain-venue identity, not a `place_id` | Accepted |
| [0003](0003-deterministic-matching-with-human-review.md) | Deterministic matching ladders, humans for the uncertain tail | Accepted |
| [0004](0004-immutable-provenance-derived-canonical.md) | Immutable provenance, derived canonical rows | Accepted |
| [0005](0005-price-normalisation-to-pints.md) | Normalise draught prices to a pint, gated on category | Accepted |
| [0006](0006-normalise-in-core-not-adapters.md) | Adapters return verbatim data; the core normalises | Accepted |
| [0007](0007-schema-lives-in-the-mobile-repo.md) | This service owns no migrations | Accepted |
| [0008](0008-scheduling-is-undecided.md) | Scheduling deliberately undecided — ingestion is manual | **Open** |
| [0009](0009-precomputed-catalogue-index.md) | Precompute a catalogue index once per run | Accepted |
| [0010](0010-greene-king-json-not-pdfs.md) | Greene King: ingest the JSON menu API, not the PDFs | Accepted |
| [0011](0011-qikserve-pub-classification.md) | Classifying which QikServe venues are pubs | Accepted |
| [0012](0012-directory-import.md) | The UK pub list is built from open data and imported here | Accepted |
| [0013](0013-whole-catalogue-own-name-first.md) | Match against the whole catalogue, and a drink's own name first | Accepted |

## Read these first if you are…

- **adding a provider** → 0001 (the contract), 0006 (what an adapter may and may
  not do), 0003 (how matching will treat your data), 0010 (how a source was
  assessed, and why enumeration must fail loudly)
- **touching price logic** → 0005 (the category gate exists for a reason), 0004
  (why the raw price is still there)
- **changing the schema** → 0007 (migrations live elsewhere), 0002 (why
  `place_id` is nullable)
- **making it run on a schedule** → 0008 (the open questions to settle first)
