import type { SetData } from "@tftalent/core";
import { COLS, MAX_ITEMS, MAX_STAR, ROWS, newUid, syncClones, type PlacedUnit } from "./board";

// A board in a link: [championId, row, col, itemIds, star, clone] per unit, as JSON in URL-safe base64.
// Older links have fewer values: a missing star loads as 1 star, a missing clone flag as a champion
type Packed = [string, number, number, string[], number?, number?][];

export function encodeBoard(units: PlacedUnit[]): string {
  const packed: Packed = units.map((u) =>
    u.clone ? [u.championId, u.row, u.col, [], 1, 1] : [u.championId, u.row, u.col, u.itemIds, u.star ?? 1],
  );
  return btoa(JSON.stringify(packed)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// Read a board back from a link. Anything that doesn't fit this set's data is dropped
export function decodeBoard(code: string, data: SetData): PlacedUnit[] {
  try {
    const json = atob(code.replace(/-/g, "+").replace(/_/g, "/"));
    const packed = JSON.parse(json) as Packed;
    const units: PlacedUnit[] = [];
    for (const [championId, row, col, itemIds, star, clone] of packed) {
      const champ = data.champions[championId];
      if (!champ) continue;
      if (!Number.isInteger(row) || !Number.isInteger(col) || row < 0 || row >= ROWS || col < 0 || col >= COLS) continue;
      if (units.some((u) => u.row === row && u.col === col)) continue;
      if (clone === 1) {
        // Clones keep their hex; syncClones below drops any the board doesn't call for
        if (champ.clones) units.push({ uid: newUid(), championId, row, col, itemIds: [], clone: true });
        continue;
      }
      const items = (Array.isArray(itemIds) ? itemIds : []).filter((id) => data.items[id]).slice(0, MAX_ITEMS);
      const stars = Number.isInteger(star) ? Math.min(Math.max(star!, 1), MAX_STAR) : 1;
      units.push({ uid: newUid(), championId, row, col, itemIds: items, star: stars });
    }
    return syncClones(units, data);
  } catch {
    return []; // Broken or edited link: start with an empty board
  }
}
