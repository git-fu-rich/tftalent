import type { BoardUnit, SetData } from "./types";

// Most team slots a board may use, the same as the highest player level
export const MAX_TEAM_SIZE = 10;

// Team slots one champion takes: most take 1, some take more
export function slotsOf(championId: string, data: SetData): number {
  return data.champions[championId]?.teamSlots ?? 1;
}

// Keep units in order while they fit in maxSlots; clones always fit, they take no slot
export function fitTeam<T extends BoardUnit>(board: T[], data: SetData, maxSlots = MAX_TEAM_SIZE): T[] {
  let used = 0;
  return board.filter((u) => {
    if (u.clone) return true;
    const need = slotsOf(u.championId, data);
    if (used + need > maxSlots) return false;
    used += need;
    return true;
  });
}

// Team slots the board uses. Most champions take 1, some take more; clones take none
export function teamSize(board: BoardUnit[], data: SetData): number {
  return board.reduce((sum, u) => (u.clone ? sum : sum + (data.champions[u.championId]?.teamSlots ?? 1)), 0);
}

// How many clones of a champion belong on the board. Placing the champion twice doesn't add
// more clones: the count follows its highest star level on the board
export function cloneCount(board: BoardUnit[], championId: string, data: SetData): number {
  const rule = data.champions[championId]?.clones;
  if (!rule) return 0;
  const stars = board.filter((u) => !u.clone && u.championId === championId).map((u) => u.star ?? 1);
  if (stars.length === 0) return 0;
  const star = Math.max(...stars);
  return rule.count[Math.min(star, rule.count.length) - 1] ?? 0;
}
