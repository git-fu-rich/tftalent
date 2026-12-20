import type { BoardUnit, SetData, TraitBreakpoint } from "./types";

export interface TraitResult {
  traitId: string;
  count: number; // Unique champions with this trait, or their total star level for star-counted traits
  active: TraitBreakpoint | null; // Current active tier, null if inactive
  next: TraitBreakpoint | null; // Next tier, null if already at the highest
}

export function calcTraits(board: BoardUnit[], data: SetData): TraitResult[] {
  // Trait ID -> champion ID -> that champion's highest star level on the board.
  // Keyed by champion, so two copies of the same champion count once
  const holders = new Map<string, Map<string, number>>();

  for (const unit of board) {
    if (unit.clone) continue; // Clones add no traits
    const champion = data.champions[unit.championId];
    if (!champion) continue; // Skip unknown champions
    const star = unit.star ?? 1;

    // All traits of this unit: its own plus any granted by emblems
    const unitTraits = new Set(champion.traits);
    for (const itemId of unit.itemIds) {
      const granted = data.items[itemId]?.grantsTrait;
      if (granted) unitTraits.add(granted);
    }

    for (const traitId of unitTraits) {
      if (!holders.has(traitId)) holders.set(traitId, new Map());
      const champs = holders.get(traitId)!;
      champs.set(champion.id, Math.max(champs.get(champion.id) ?? 0, star));
    }
  }

  const results: TraitResult[] = [];
  for (const [traitId, champs] of holders) {
    const trait = data.traits[traitId];
    if (!trait) continue;

    const count = trait.countBy === "stars" ? [...champs.values()].reduce((sum, s) => sum + s, 0) : champs.size;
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
