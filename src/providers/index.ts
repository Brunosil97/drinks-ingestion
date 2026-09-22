import type { DrinksProvider } from "./types.js";
import { WetherspoonsProvider } from "./wetherspoons/index.js";

export * from "./types.js";
export { WetherspoonsProvider, toMinorUnits } from "./wetherspoons/index.js";

/** All registered providers, keyed by their stable name. */
export const providers: Record<string, () => DrinksProvider> = {
  wetherspoons: () => new WetherspoonsProvider(),
};

export function getProvider(name: string): DrinksProvider {
  const factory = providers[name];
  if (!factory) {
    throw new Error(
      `Unknown provider "${name}". Known: ${Object.keys(providers).join(", ")}`
    );
  }
  return factory();
}
