/**
 * QikServe menus mix drinks and food in one item list, separated only by
 * section ("Margaritas", "Wine & Fizz", "Bar Bites"). Wetherspoon's exposed a
 * drinks-only endpoint, so this is the first provider that has to decide what
 * counts as a drink.
 *
 * The decision is made on the SECTION rather than the item, because section
 * names are curated and few (~10 per menu) while item names are long-tail. It is
 * deliberately conservative: a section we don't recognise is treated as food and
 * skipped, so an unknown section costs coverage, never correctness.
 */

/**
 * Section-name fragments that clearly denote food, checked first.
 *
 * These are matched as whole words (see `containsWord`), not substrings:
 * "Main Spirits" is a real Walkabout drinks section that a bare `includes`
 * on "main" would silently discard, and "Crisps & Snacks" must not drag in
 * a drinks section that merely happens to contain those letters.
 */
const FOOD_MARKERS = [
  "bar bites", "food", "bites", "snack", "snacks", "sharer", "sharers",
  "sharing", "burger", "burgers", "wings", "pizza", "starter", "starters",
  "dessert", "desserts", "side", "sides", "kids", "breakfast", "brunch",
  "grill", "salad", "salads", "sandwich", "sandwiches", "wrap", "wraps",
  "nachos", "fries", "platter", "platters", "pudding", "puddings", "extras",
  "dips", "loaded", "mains", "parmi", "parmi's", "strips",
  // Stonegate's traditional pubs mix food into otherwise drink-named sections:
  // "The Classics & Bowls" reads as cocktails via "classic" but serves fish
  // and chips, and a meal-deal section is food and drink in one list. Both are
  // skipped rather than half-ingested.
  "bowl", "bowls", "meal", "meals", "combo", "roast", "roasts", "sunday",
];

/** Section-name fragments that denote drinks. */
const DRINK_MARKERS = [
  // cocktails and serves
  "cocktail", "margarita", "martini", "mojito", "spritz", "shooter", "shot",
  "highball", "punch", "twist", "classic", "icon", "collab", "signature",
  "caviar bump", "pitcher", "jug",
  // beer / cider
  "beer", "lager", "ale", "ipa", "cider", "draught", "draft", "tap", "pint",
  "stout", "craft",
  // wine
  "wine", "fizz", "prosecco", "champagne", "bubbles", "red", "white", "rosé",
  "rose", "sparkling",
  // spirits
  "spirit", "gin", "vodka", "rum", "whisky", "whiskey", "tequila", "bourbon",
  "brandy", "cognac", "liqueur", "aperitif", "sambuca",
  // soft / hot
  "soft", "mixer", "juice", "cola", "lemonade", "water", "coffee", "tea",
  "hot drink", "milkshake", "smoothie", "energy",
  // generic
  "drink", "drinks", "alcohol", "alcohol-free", "alcohol free", "no & low",
  "low & no", "zero", "bottle", "bottles", "can", "cans", "bump", "bumps",
  // brand- and house-specific section names seen across the live estate
  "schweppes", "bartender", "bartenders", "frozen", "bomb", "bombs",
];

/**
 * Sections that name a drink AND a food marker. The food check runs first and
 * would otherwise discard them, so these are resolved as drinks explicitly.
 * "Cocktail Sharers" is a sharing cocktail, not a sharing platter.
 */
const DRINK_OVERRIDES = [
  "cocktail sharers", "cocktails & sharers", "cocktail sharer",
];

/**
 * Word-anchored containment: a marker must match from the START of a word, but
 * may run past its end, so "margarita" matches "Margaritas" and "pint" matches
 * "Pints" without listing every plural.
 *
 * Plain substring matching was the original approach and it was wrong in both
 * directions: it read Walkabout's "Main Spirits" as food (via "main") and would
 * read "Candy Shots" as a drink (via "can"). Anchoring to word starts keeps the
 * useful plural tolerance while killing the mid-word false positives.
 *
 * Multi-word markers ("bar bites") match as a phrase on the same rule.
 */
function containsWord(haystack: string, needles: string[]): boolean {
  const words = haystack.split(/[^a-z0-9&'-]+/).filter(Boolean);
  // Leading space makes " <needle>" an unambiguous word-start anchor.
  const joined = ` ${words.join(" ")}`;
  return needles.some((n) => joined.includes(` ${n}`));
}

/**
 * True when a section should be ingested as drinks.
 *
 * Food is checked first so "Bar Bites" doesn't match on "bar", and a section
 * matching neither list returns false — unknown means skip.
 */
export function isDrinkSection(sectionName: string | null | undefined): boolean {
  return classifySection(sectionName) === true;
}

/**
 * Three-way classification: true = drink, false = food, null = no opinion.
 *
 * The null case matters for nested menus, where a child ("Lager") should
 * inherit its parent ("Pints, Bottles & Cans") rather than be judged alone.
 */
function classifySection(name: string | null | undefined): boolean | null {
  if (!name) return null;
  const s = name.toLowerCase();
  if (DRINK_OVERRIDES.includes(s.trim())) return true;
  if (containsWord(s, FOOD_MARKERS)) return false;
  if (containsWord(s, DRINK_MARKERS)) return true;
  return null;
}

/**
 * True for items that are modifiers rather than drinks in their own right.
 *
 * Yates and Walkabout sell add-ons from inside their drinks sections: a "Dash"
 * (a splash of cordial in a spirit), an "ADD EXTRA SHOT", and bare cordials
 * priced at 20p. Structurally these are identical to drinks, but nobody orders
 * one on its own, and because the pub profile sorts by price ascending they
 * fill the top of the card ahead of everything real.
 *
 * Two rules, both narrow:
 *  - a leading "dash"/"add" word, so a real drink merely containing the word
 *    (a "Dashboard Punch") is unaffected;
 *  - a bare cordial or squash, which is only ever a mixer. Priced soft drinks
 *    that happen to be cheap (Schweppes tonics, Capri Sun) are NOT modifiers
 *    and are deliberately kept.
 */
export function isModifierItem(itemName: string | null | undefined): boolean {
  if (!itemName) return false;
  const s = itemName.trim().toLowerCase();
  if (/^(dash|add)\b/.test(s)) return true;
  // "Lime Cordial", "Blackcurrant Cordial", "Lemonade Spritz" — mixer splashes.
  if (/\b(cordial|squash)$/.test(s)) return true;
  if (/\bspritz$/.test(s) && /^(lemonade|soda|lime|orange)\b/.test(s)) return true;
  return false;
}

/** A section in the flattened tree, with its inherited classification. */
export interface FlatSection {
  id: number;
  name: string;
  isDrink: boolean;
}

interface SectionNode {
  id: number;
  name: string;
  sections?: SectionNode[] | null;
}

/**
 * Flatten a nested section tree, resolving each node's drink/food nature.
 *
 * A node with no opinion of its own inherits its parent's — "Lager" and
 * "Craft" carry no marker but sit under "Pints, Bottles & Cans", while
 * "HOT DRINKS" under "Food" is still a drink because it states so itself.
 * A root with no opinion stays food, preserving the conservative default.
 */
export function flattenSections(
  nodes: readonly SectionNode[],
  inherited = false
): FlatSection[] {
  const out: FlatSection[] = [];
  for (const node of nodes) {
    const own = classifySection(node.name);
    const isDrink = own ?? inherited;
    out.push({ id: node.id, name: node.name, isDrink });
    if (node.sections?.length) {
      out.push(...flattenSections(node.sections, isDrink));
    }
  }
  return out;
}
