import { cloneCount, type BoardUnit, type SetData } from "@tftalent/core";

// The board is 4 rows of 7 hexes, like the game's own board
export const ROWS = 4;
export const COLS = 7;
export const MAX_ITEMS = 3;
export const MAX_STAR = 3;

// A unit placed on the board. Each one has its own id, so the same champion can be placed twice
export interface PlacedUnit extends BoardUnit {
  uid: string;
  row: number;
  col: number;
}

export function newUid(): string {
  return Math.random().toString(36).slice(2, 10);
}

// First empty hex, front row first, left to right
export function firstFreeHex(units: PlacedUnit[]): { row: number; col: number } | null {
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      if (!units.some((u) => u.row === row && u.col === col)) return { row, col };
    }
  }
  return null;
}

// Keep each champion's clones in step with the board: as many as its highest star level gives,
// none once the champion is gone. Existing clones keep their hexes; new ones go in the first free hex
export function syncClones(units: PlacedUnit[], data: SetData): PlacedUnit[] {
  let next = units.filter((u) => !u.clone || data.champions[u.championId]?.clones);
  const withClones = new Set(next.map((u) => u.championId).filter((id) => data.champions[id]?.clones));
  // Also clean up clones whose champion left the board
  for (const u of next) if (u.clone) withClones.add(u.championId);

  for (const championId of withClones) {
    const want = cloneCount(next, championId, data);
    const have = next.filter((u) => u.clone && u.championId === championId);
    if (have.length > want) {
      const extra = new Set(have.slice(want));
      next = next.filter((u) => !extra.has(u));
    }
    for (let i = have.length; i < want; i++) {
      const hex = firstFreeHex(next);
      if (!hex) break; // Board full: the rest don't fit
      next = [...next, { uid: newUid(), championId, itemIds: [], clone: true, ...hex }];
    }
  }
  return next;
}

// The unit a clone copies: the champion's highest-star copy on the board
export function cloneLeader(units: PlacedUnit[], championId: string): PlacedUnit | undefined {
  return units
    .filter((u) => !u.clone && u.championId === championId)
    .reduce<PlacedUnit | undefined>((best, u) => (!best || (u.star ?? 1) > (best.star ?? 1) ? u : best), undefined);
}

// The leader's items a clone copies, by the kinds its rule names
export function cloneItems(units: PlacedUnit[], clone: PlacedUnit, data: SetData): string[] {
  const rule = data.champions[clone.championId]?.clones;
  const leader = cloneLeader(units, clone.championId);
  if (!rule || !leader) return [];
  return leader.itemIds.filter((id) => {
    const kind = data.items[id]?.kind;
    return kind && rule.copies.includes(kind);
  });
}
