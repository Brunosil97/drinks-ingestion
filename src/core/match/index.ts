export { distanceMetres } from "./geo.js";
export { similarity, similarityOfTrigrams, trigrams } from "./similarity.js";
export { buildCatalogueIndex, type CatalogueIndex, type IndexedDrink } from "./catalogue-index.js";
export {
  matchVenue,
  scorePair,
  tierFor,
  GEO_WINDOW_M,
  AUTO_THRESHOLD,
  CONFIRM_THRESHOLD,
  NAME_FLOOR,
  type PlaceCandidate,
  type VenueMatch,
  type MatchTier,
} from "./venue.js";
export {
  matchDrink,
  FUZZY_AUTO,
  FUZZY_REVIEW,
  type CanonicalDrink,
  type DrinkMatch,
  type DrinkMatchInput,
  type DrinkMatchMethod,
} from "./drink.js";
