import type { BoardUnit } from "./types";

// The in-game team planner holds up to 10 champions; positions, items and stars are not part of a code
export const TEAM_CODE_SLOTS = 10;

export interface TeamCodeResult {
  code: string; // Paste into the game's team planner (Import), e.g. "02...TFTSet19"
  included: string[]; // Champion IDs in the code, in board order
  unknown: string[]; // Champions left out because their team planner number is not known yet
  overflow: string[]; // Champions left out because the planner was already full
}

// Build a team planner code: "02" + 10 slots of 3 hex digits ("000" = empty) + "TFTSet<n>".
// Clones and repeated champions are skipped, since the planner lists each champion once.
export function encodeTeamCode(
  units: BoardUnit[],
  numbers: Record<string, number>, // Champion ID -> team planner number
  setId: number,
): TeamCodeResult {
  const included: string[] = [];
  const unknown: string[] = [];
  const overflow: string[] = [];
  const seen = new Set<string>();
  for (const unit of units) {
    if (unit.clone || seen.has(unit.championId)) continue;
    seen.add(unit.championId);
    if (numbers[unit.championId] === undefined) unknown.push(unit.championId);
    else if (included.length >= TEAM_CODE_SLOTS) overflow.push(unit.championId);
    else included.push(unit.championId);
  }
  const slots = included.map((id) => numbers[id]);
  while (slots.length < TEAM_CODE_SLOTS) slots.push(0);
  const body = slots.map((n) => n.toString(16).padStart(3, "0")).join("");
  return { code: `02${body}TFTSet${setId}`, included, unknown, overflow };
}

// Read a team planner code back into its numbers (empty slots dropped); null if it is not one
export function decodeTeamCode(code: string): { setId: number; numbers: number[] } | null {
  const match = /^02([0-9a-f]{30})TFTSet(\d+)$/i.exec(code.trim());
  if (!match) return null;
  const numbers = match[1].match(/.{3}/g)!.map((h) => parseInt(h, 16)).filter((n) => n > 0);
  return { setId: Number(match[2]), numbers };
}
