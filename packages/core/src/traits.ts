import type { BoardUnit, SetData, TraitBreakpoint } from "./types";

export interface TraitResult {
  traitId: string;
  count: number; // Number of unique champions with this trait
  active: TraitBreakpoint | null; // Current active tier, null if inactive
  next: TraitBreakpoint | null; // Next tier, null if already at the highest
}

export function calcTraits(board: BoardUnit[], data: SetData): TraitResult[] {
  // Trait ID -> set of champion IDs that have it
  const holders = new Map<string, Set<string>>();

  for (const unit of board) {
    const champion = data.champions[unit.championId];
    if (!champion) continue; // Skip unknown champions

    // All traits of this unit: its own plus any granted by emblems
    const unitTraits = new Set(champion.traits);
    for (const itemId of unit.itemIds) {
      const granted = data.items[itemId]?.grantsTrait;
      if (granted) unitTraits.add(granted);
    }

    for (const traitId of unitTraits) {
      if (!holders.has(traitId)) holders.set(traitId, new Set());
      holders.get(traitId)!.add(champion.id);
    }
  }

  const results: TraitResult[] = [];
  for (const [traitId, champs] of holders) {
    const trait = data.traits[traitId];
    if (!trait) continue;

    const count = champs.size;
    const steps = [...trait.breakpoints].sort((a, b) => a.minUnits - b.minUnits);
    const active = steps.filter((b) => b.minUnits <= count).at(-1) ?? null;
    const next = steps.find((b) => b.minUnits > count) ?? null;

    results.push({ traitId, count, active, next });
  }

  // Active traits first, then by count
  results.sort(
    (a, b) => Number(b.active !== null) - Number(a.active !== null) || b.count - a.count,
  );
  return results;
}
