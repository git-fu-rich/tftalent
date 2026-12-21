import type { Comp, CompPositions, Role, SetData } from "./types";

export const BOARD_ROWS = 4; // Row 0 is the front row, row 3 the back row
export const BOARD_COLS = 7;

// A unit as a comp puts it on the board
export interface PlannedUnit {
  championId: string;
  itemIds: string[];
  star: number;
  row: number;
  col: number;
}

// Hexes to try for each kind of unit, best first. Carries and their tanks start on the left side,
// so the front line stands in front of the carries; mirror flips everything to the right
const SPOTS: Record<"carry" | "meleeCarry" | "tank" | "melee" | "ranged", [number, number][]> = {
  carry: [[3, 0], [3, 1], [3, 6], [3, 2]],
  meleeCarry: [[1, 1], [1, 2], [1, 3], [0, 2]],
  tank: [[0, 1], [0, 2], [0, 0], [0, 3], [0, 4], [0, 5], [0, 6]],
  melee: [[1, 2], [1, 1], [1, 3], [0, 3], [1, 0], [1, 4], [0, 4]],
  ranged: [[3, 2], [3, 1], [2, 1], [3, 3], [2, 0], [2, 2], [3, 4]],
};

// Where a unit belongs: carries in the back corners (melee carries in the second row, so they
// reach the fight fast), tanks in front, other melee units just behind them, the rest at the back
function kind(role: Role, range: "melee" | "ranged" | undefined): keyof typeof SPOTS {
  if (role === "carry") return range === "melee" ? "meleeCarry" : "carry";
  if (role === "tank") return "tank";
  return range === "melee" ? "melee" : "ranged";
}

// Put a comp's board at one level onto the hex board: with its usual items and star levels,
// on hand-tuned hexes where someone saved them, otherwise by the rules above
export function placeComp(
  comp: Comp,
  units: string[],
  level: number,
  data: SetData,
  positions?: CompPositions,
  mirror = false,
): PlannedUnit[] {
  const taken = new Set<string>();
  const key = (r: number, c: number) => `${r},${c}`;
  const placed: PlannedUnit[] = [];

  const info = (id: string) => {
    const u = comp.units?.[id];
    const role: Role = comp.carries.includes(id) ? "carry" : (u?.role ?? "flex");
    return { role, star: u?.star ?? 1, items: (u?.items ?? []).filter((i) => data.items[i]) };
  };
  const put = (id: string, row: number, col: number) => {
    const { star, items } = info(id);
    taken.add(key(row, col));
    placed.push({ championId: id, itemIds: items, star, row, col });
  };

  // Hand-tuned hexes first
  const saved = positions?.[comp.id]?.[String(level)] ?? [];
  const left = [...units];
  for (const [id, row, col] of saved) {
    const i = left.indexOf(id);
    if (i < 0 || taken.has(key(row, col))) continue;
    left.splice(i, 1);
    put(id, row, col);
  }

  // The rest by the rules: carries first, then tanks, then everyone else
  const order: Record<Role, number> = { carry: 0, tank: 1, flex: 2 };
  left.sort((a, b) => order[info(a).role] - order[info(b).role]);
  for (const id of left) {
    const spots = SPOTS[kind(info(id).role, data.champions[id]?.range)];
    const spot = spots.find(([r, c]) => !taken.has(key(r, c))) ?? anyFree(taken, key);
    if (spot) put(id, ...spot);
  }

  if (mirror) for (const u of placed) u.col = BOARD_COLS - 1 - u.col;
  return placed;
}

// Back rows first when the preferred hexes are full
function anyFree(taken: Set<string>, key: (r: number, c: number) => string): [number, number] | undefined {
  for (let r = BOARD_ROWS - 1; r >= 0; r--) for (let c = 0; c < BOARD_COLS; c++) if (!taken.has(key(r, c))) return [r, c];
  return undefined;
}
