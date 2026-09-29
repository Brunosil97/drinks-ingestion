import type { DrinksProvider } from "./types.js";
import { WetherspoonsProvider } from "./wetherspoons/index.js";
import { QikServeProvider } from "./qikserve/index.js";
import { GreeneKingProvider } from "./greeneking/index.js";

export * from "./types.js";
export { WetherspoonsProvider } from "./wetherspoons/index.js";
export { QikServeProvider, QIKSERVE_BRANDS } from "./qikserve/index.js";
export { GreeneKingProvider } from "./greeneking/index.js";
export { toMinorUnits } from "./money.js";

/** All registered providers, keyed by their stable name. */
export const providers: Record<string, () => DrinksProvider> = {
  wetherspoons: () => new WetherspoonsProvider(),
  qikserve: () => new QikServeProvider(),
  greeneking: () => new GreeneKingProvider(),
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
