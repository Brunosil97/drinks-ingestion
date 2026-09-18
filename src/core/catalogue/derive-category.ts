import { isAlcoholFree } from "../normalize/alcohol-free.js";

/**
 * Derive a { category, subcategory } for a new canonical drink from its raw
 * name, using keyword rules against the existing PubMates taxonomy (7 categories
 * / 80 subcategories). Returns null when no confident category can be assigned —
 * the caller then routes the drink to human review instead of auto-creating it.
 *
 * These map to real subcategories present in the `drinks` table.
 */

export interface DerivedCategory {
  category: string;
  subcategory: string;
}

// Ordered rules: first match wins. Keep specific before generic.
const RULES: { re: RegExp; category: string; subcategory: string }[] = [
  // Wine (grape/style keywords)
  { re: /\bprosecco\b/i, category: "wine", subcategory: "sparkling" },
  { re: /\bchampagne\b/i, category: "wine", subcategory: "champagne" },
  { re: /\b(pinot grigio|sauvignon|chardonnay|pinot blanc|white wine)\b/i, category: "wine", subcategory: "white" },
  { re: /\b(shiraz|merlot|malbec|cabernet|pinot noir|rioja|red wine)\b/i, category: "wine", subcategory: "red" },
  { re: /\b(ros[eé]|blush|zinfandel ros)/i, category: "wine", subcategory: "rose" },
  // Cider
  { re: /\bcider\b/i, category: "cider", subcategory: "apple_cider" },
  // Spirits (specific spirit types)
  { re: /\b(gin)\b/i, category: "spirits", subcategory: "gin" },
  { re: /\b(vodka)\b/i, category: "spirits", subcategory: "vodka" },
  { re: /\b(rum)\b/i, category: "spirits", subcategory: "rum" },
  { re: /\b(tequila)\b/i, category: "spirits", subcategory: "tequila" },
  { re: /\b(whisky|whiskey|bourbon|scotch)\b/i, category: "spirits", subcategory: "whisky" },
  { re: /\b(brandy|cognac)\b/i, category: "spirits", subcategory: "brandy" },
  { re: /\b(schnapps|liqueur|amaretto|limoncello|triple sec|chambord|disaronno|baileys)\b/i, category: "spirits", subcategory: "liqueur" },
  // Beer styles
  { re: /\b(ipa)\b/i, category: "beer", subcategory: "ipa" },
  { re: /\b(stout)\b/i, category: "beer", subcategory: "stout" },
  { re: /\b(porter)\b/i, category: "beer", subcategory: "porter" },
  { re: /\b(pale ale)\b/i, category: "beer", subcategory: "pale_ale" },
  { re: /\b(pilsner)\b/i, category: "beer", subcategory: "pilsner" },
  { re: /\b(lager)\b/i, category: "beer", subcategory: "lager" },
  { re: /\b(bitter|ale)\b/i, category: "beer", subcategory: "bitter" },
  // Soft drinks
  { re: /\b(cola|coke|pepsi)\b/i, category: "soft_drinks", subcategory: "cola" },
  { re: /\b(lemonade)\b/i, category: "soft_drinks", subcategory: "lemonade" },
  { re: /\b(j2o|fruit shoot|juice|orange juice|apple juice)\b/i, category: "soft_drinks", subcategory: "juice" },
  { re: /\b(monster|red bull|energy)\b/i, category: "soft_drinks", subcategory: "energy_drink" },
  { re: /\b(water|aqua)\b/i, category: "soft_drinks", subcategory: "water" },
  // Cocktails / RTDs
  { re: /\b(cocktail|mojito|margarita|spritz|negroni|daiquiri)\b/i, category: "cocktails_rtds", subcategory: "fruity_cocktail" },
  { re: /\b(seltzer|hard seltzer)\b/i, category: "cocktails_rtds", subcategory: "rtd" },
];

// Alcohol-free equivalents for categories that have a dedicated AF subcategory.
const AF_SUBCATEGORY: Record<string, string> = {
  beer: "alcohol_free_beer",
  cider: "alcohol_free_cider",
  spirits: "alcohol_free_spirit",
};

export function deriveCategory(rawName: string): DerivedCategory | null {
  for (const rule of RULES) {
    if (rule.re.test(rawName)) {
      // If the drink is alcohol-free and the category has an AF subcategory, use it.
      if (isAlcoholFree(rawName) && AF_SUBCATEGORY[rule.category]) {
        return { category: rule.category, subcategory: AF_SUBCATEGORY[rule.category]! };
      }
      return { category: rule.category, subcategory: rule.subcategory };
    }
  }
  return null; // no confident category → caller routes to review
}
