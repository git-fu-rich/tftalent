import set19 from "../data/set19.json";
import set19Comps from "../data/set19.comps.json";
import set19Positions from "../data/set19.positions.json";
import type { Comp, CompPositions, SetData } from "./types";

// Every set the app supports, keyed by set number
export const SETS: Record<number, SetData> = {
  19: set19 as unknown as SetData,
};

// Comps built from match data, best ranked first
export const COMPS: Record<number, Comp[]> = {
  19: set19Comps as unknown as Comp[],
};

// Hand-tuned unit positions, saved from the planner while developing (npm run dev)
export const POSITIONS: Record<number, CompPositions> = {
  19: set19Positions as unknown as CompPositions,
};

export const CURRENT_SET = 19;
