import type { BoardUnit, Comp, SetData } from "./types";

// How much each kind of unit counts towards a match
const WEIGHTS = { carry: 3, core: 2, flex: 1 };
// Score multiplier per difficulty: easier comps win close calls
const DIFFICULTY_FACTOR: Record<Comp["difficulty"], number> = { 1: 1, 2: 0.95, 3: 0.9 };

export interface CompMatch {
  comp: Comp;
  score: number; // 0 to 1, higher is closer
  have: string[]; // Comp units already on the board
  missing: string[]; // Carries and core units not on the board yet, cheapest first
  missingLocked: string[]; // Missing units that must be unlocked first
}

// How close a board is to one comp
export function matchComp(board: BoardUnit[], comp: Comp, data: SetData): CompMatch {
  const onBoard = new Set(board.filter((u) => !u.clone).map((u) => u.championId));
  const groups: [string[], number][] = [
    [comp.carries, WEIGHTS.carry],
    [comp.core, WEIGHTS.core],
    [comp.flex, WEIGHTS.flex],
  ];

  let total = 0;
  let hit = 0;
  for (const [ids, weight] of groups) {
    for (const id of ids) {
      total += weight;
      if (onBoard.has(id)) hit += weight;
    }
  }

  const all = [...comp.carries, ...comp.core, ...comp.flex];
  const missing = [...comp.carries, ...comp.core]
    .filter((id) => !onBoard.has(id))
    .sort((a, b) => (data.champions[a]?.cost ?? 0) - (data.champions[b]?.cost ?? 0));

  return {
    comp,
    score: total ? (hit / total) * DIFFICULTY_FACTOR[comp.difficulty] : 0,
    have: all.filter((id) => onBoard.has(id)),
    missing,
    missingLocked: missing.filter((id) => data.champions[id]?.unlock),
  };
}

// The comps a board is closest to, best first. Comps with nothing on the board are left out
export function recommendComps(board: BoardUnit[], comps: Comp[], data: SetData, limit = 3): CompMatch[] {
  return comps
    .map((comp) => matchComp(board, comp, data))
    .filter((m) => m.have.length > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
