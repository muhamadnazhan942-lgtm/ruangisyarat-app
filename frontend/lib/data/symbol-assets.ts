import assets from "./symbol-assets.json";

export type SymbolAsset = { image: string; steps: string[] };

const table = assets as Record<string, SymbolAsset | undefined>;

export function getSymbolAsset(symbol: string): SymbolAsset | null {
  return table[symbol] ?? null;
}
