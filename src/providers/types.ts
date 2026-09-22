/**
 * Provider contract — the seam that keeps this a *platform*, not a scraper.
 *
 * Every external source (Wetherspoons, Greene King, QikServe, ...) is an
 * isolated adapter that implements `DrinksProvider`. The ingestion engine
 * (src/core/ingest) knows only these types, never a specific source. Adding a
 * source means adding an adapter, not touching the engine.
 */

/**
 * ISO 4217. UK sources are GBP, but some chains (e.g. Wetherspoon's Republic of
 * Ireland pubs) return EUR — carry the source's real currency rather than
 * assuming GBP, so euro prices aren't mislabelled as pounds.
 */
export type Currency = "GBP" | "EUR";

export type ServingType = "draught" | "bottle" | "can" | "glass" | "unknown";

/**
 * A chain's own identity for one physical venue, independent of whether a
 * PubMates `places` row exists yet. Pre-seeded into `provider_venues` so the
 * reverse-match trigger can link it when a user later views that pub.
 */
export interface ProviderVenue {
  /** Stable per-provider venue id (e.g. Wetherspoons venueRef). */
  externalVenueId: string;
  name: string;
  /** WGS84. Chains publish accurate coords — primary matching signal. */
  lat: number | null;
  lng: number | null;
  /** UK postcode when the source provides it — strong matching booster. */
  postcode: string | null;
  /** Public URL for this venue on the source, when one exists. */
  sourceUrl?: string;
  /** Whether the source currently reports this venue as orderable/open. */
  isClosed?: boolean;
  /** Untyped source payload, preserved for provenance/debugging. */
  raw?: unknown;
}

/**
 * One drink as the source describes it, before any normalisation or matching.
 * This is exactly what lands (hashed) in `raw_venue_drinks`.
 */
export interface RawVenueDrink {
  /** Stable per-provider product id (e.g. Wetherspoons productId). */
  externalProductId?: string;

  /** Source's raw display name, e.g. "Guinness Draught (Pint)". */
  name: string;
  brand?: string;

  category?: string;
  subcategory?: string;

  abv?: number;

  /** Integer pence. NEVER a float. `undefined` when the source omits price. */
  pricePence?: number;
  currency?: Currency;

  /**
   * True when pricePence was derived rather than taken verbatim from the source
   * (e.g. a pint price computed by doubling a half). Surfaced to users as
   * approximate. Set by the core during preparation, not by providers.
   */
  priceIsDerived?: boolean;

  /**
   * UK alcohol units for the serving the source priced (= litres × ABV), when
   * the source reports it. The core uses this — together with the matched
   * drink's category — to tell a half from a pint for draught beer/cider.
   */
  alcoholUnits?: number;

  servingType?: ServingType;
  servingSizeMl?: number;

  sourceUrl?: string;

  /** Untyped source payload for provenance + hashing. */
  raw?: unknown;
}

/** Result of pulling drinks for one venue — distinguishes "no data" reasons. */
export type ProviderDrinksResult =
  | { status: "available"; drinks: RawVenueDrink[]; partial: boolean }
  | { status: "unavailable"; reason: string; drinks: [] };

export interface DrinksProvider {
  /** Stable provider key, stored on every row (e.g. "wetherspoons"). */
  readonly name: string;

  /** List every venue the source knows about (for pre-seeding + matching). */
  listVenues(): Promise<ProviderVenue[]>;

  /** Pull the drinks (with prices) for one venue. */
  getDrinks(venue: ProviderVenue): Promise<ProviderDrinksResult>;
}
