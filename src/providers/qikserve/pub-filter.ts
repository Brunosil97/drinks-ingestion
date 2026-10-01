/**
 * Decide whether a QikServe venue is a pub or bar.
 *
 * QikServe is a global hospitality platform: of ~3,100 live GBP venues, most
 * are cafés, airport concessions and fast food (Caffè Nero alone has 784).
 * Ingesting those would put burgers and Wendy's frosties into a pub app.
 *
 * Neither signal is sufficient alone:
 *  - NAME alone lets in "Bella Italia", "Wendys Blackpool", "Tenpin", and bare
 *    city listings like "Reading, Market Place";
 *  - MENU SHAPE alone would admit any licensed restaurant, since a Pizza
 *    Express does sell wine and beer.
 *
 * So both are scored and combined: a venue must look like a pub AND serve like
 * one. The bar is deliberately set so that missing a real pub costs coverage,
 * while admitting a restaurant costs correctness — coverage is recoverable, a
 * burger on a pub profile is not.
 */

/** Chains and formats that are definitively not pubs, whatever they serve. */
const NOT_PUB_NAME =
  /\b(caff[eè] nero|costa|starbucks|greggs|pret|tgi friday|kfc|burger king|mcdonald|subway|wendy'?s|domino|papa john|pizza hut|pizza express|bella italia|frankie|harvester|nando|chiquito|dimaggio|zizzi|ask italian|wagamama|yo sushi|itsu|leon|chopstix|gdk|german doner|wingstop|five guys|shake shack|taco bell|krispy|dunkin|cinnabon|barburrito|tortilla|chipotle|freshii|vital ingredient|pod |crussh|joe (and|&) the juice|coffee1|200 degrees|puro gusto|patisserie|bakery|deli\b|tenpin|namco|hollywood bowl|cineworld|odeon|vue |airport|terminal|kiosk|services|motorway|moto |welcome break|roadchef|hospital|university|college|golf club|garden centre|aramark|avolta|compass|sodexo|elior|spar|tesco|sainsbury|asda|morrisons|waitrose|marks (and|&) spencer|hotel .*(reception|lounge bar)|holiday inn|premier inn|travelodge|clayton hotel|test|demo|training|lab\b|sandbox)/i;

/**
 * Words that genuinely suggest a British pub or bar.
 *
 * The second group is the classic sign-name noun. It is matched wherever it
 * appears rather than only directly after "The …", because real names carry
 * any number of words before it ("The Old White Horse", "Three Bulls Heads").
 */
const PUB_NAME = new RegExp(
  "\\b(" +
    "tavern|arms|inn|alehouse|ale house|public house|taproom|tap room|tap house|" +
    "brewhouse|brewery|vaults|cellars?|snug|bar|pub|lounge|social|working men'?s|wmc|" +
    // sign-name nouns
    "heads?|lions?|crowns?|swans?|bells?|horses?|harts?|georges?|kings?|queens?|" +
    "roses?|royal|ships?|stars?|bulls?|foxes|fox|eagles?|anchors?|castles?|cross|" +
    "oaks?|ploughs?|angels?|griffins?|falcons?|bears?|hounds?|stags?|boars?|" +
    "wheatsheafs?|windmills?|mills?|bridges?|gates?|bluebell|hope" +
    ")\\b",
  "i"
);

/** Drink-section vocabulary a pub or bar menu reliably shows. */
const PUB_SECTION =
  /\b(draught|draft|cask|pint|pints|lager|ale|ales|bitter|stout|cider|ipa|beer|beers|spirits?|gin|vodka|rum|whisk(y|ey)|tequila|cocktail|cocktails|shots?|bombs?|wine|wines|fizz|prosecco|champagne|bottles?|cans?|low (and|&) no|alcohol[- ]free)\b/i;

export interface PubSignal {
  /** Venue name looks like a pub. */
  nameLooksPub: boolean;
  /** Name matches a known non-pub chain or format. */
  nameExcluded: boolean;
  /** Count of distinct drink sections whose names read as pub drinks. */
  pubSections: number;
  /** Total priced drinks found. */
  drinkCount: number;
  /** Whether any beer, cider or spirit section is present. */
  servesAlcohol: boolean;
}

/**
 * Minimum drinks for a venue to read as a bar rather than a café counter.
 * Wendy's showed 18 (soft drinks only); real pubs in sampling ran 89–750.
 */
const MIN_DRINKS = 40;

/** A pub's drinks span several sections; a café's sit in one or two. */
const MIN_PUB_SECTIONS = 2;

/**
 * True when a venue should be ingested as a pub.
 *
 * Requires alcohol plus a real drinks range, and then either a pub-like name or
 * an unusually pub-like menu. A name on the exclusion list is never admitted,
 * however its menu looks — a TGI Fridays sells cocktails but is not a pub.
 */
export function isPubVenue(signal: PubSignal): boolean {
  if (signal.nameExcluded) return false;
  if (!signal.servesAlcohol) return false;
  if (signal.drinkCount < MIN_DRINKS) return false;
  if (signal.pubSections < MIN_PUB_SECTIONS) return false;
  // A pub-ish name clears it; otherwise the menu must be emphatically a bar's.
  return signal.nameLooksPub || signal.pubSections >= 4;
}

/**
 * A chain outlet listed as "<City>, <street address>" — e.g. "Cardiff, 140
 * Queen St". These carry a sign-name noun by coincidence of the street, so the
 * address shape is checked before the pub words.
 */
const STREET_LISTING = /^[A-Za-z' ]+,\s*\d+[a-z]?\s+\w/i;

export function nameLooksLikePub(name: string): boolean {
  if (STREET_LISTING.test(name.trim())) return false;
  return PUB_NAME.test(name);
}

export function nameIsExcluded(name: string): boolean {
  return NOT_PUB_NAME.test(name);
}

export function sectionReadsAsPubDrinks(sectionName: string): boolean {
  return PUB_SECTION.test(sectionName);
}

/**
 * Item names that are food even though their section classified as drinks.
 *
 * "Ale Battered Fish & Chips" is the motivating case: it sits in a drinks
 * section and starts with a drink word. Section-level classification cannot
 * catch it, so items are screened too.
 */
const FOOD_ITEM =
  /\b(fish (and|&) chips|chips|burger|pizza|nachos|sandwich|sarnie|pie\b|scampi|fries|roast|curry|lasagne|risotto|steak|salad|wings|wrap|panini|toastie|baguette|jacket potato|sausage|breakfast|brunch|pudding|cake|brownie|sundae|ice cream|platter|sharer|bites|olives|nuts|crisps|popcorn)\b/i;

/** True when an item in a drinks section is actually food. */
export function isFoodItem(itemName: string): boolean {
  return FOOD_ITEM.test(itemName);
}
