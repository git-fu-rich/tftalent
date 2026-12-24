import type { TraitBreakpoint } from "@tftalent/core";

// Border colour by champion cost, roughly matching the game
export const COST_BORDER: Record<number, string> = {
  1: "border-neutral-400",
  2: "border-green-500",
  3: "border-sky-500",
  4: "border-fuchsia-500",
  5: "border-amber-400",
  7: "border-rose-500",
};

// Badge colour by active trait tier
export const TIER_BADGE: Record<TraitBreakpoint["style"], string> = {
  bronze: "bg-amber-800 text-amber-100",
  silver: "bg-slate-400 text-slate-900",
  gold: "bg-yellow-400 text-yellow-950",
  prismatic: "bg-gradient-to-r from-pink-400 via-sky-300 to-lime-300 text-neutral-900",
  unique: "bg-orange-500 text-orange-950",
};

// Hex badge colour by active trait tier, for the trait list
export const TIER_HEX: Record<TraitBreakpoint["style"], string> = {
  bronze: "bg-amber-700",
  silver: "bg-slate-300",
  gold: "bg-yellow-400",
  prismatic: "bg-gradient-to-br from-pink-400 via-sky-300 to-lime-300",
  unique: "bg-orange-500",
};
