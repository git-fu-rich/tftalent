import { describe, expect, it } from "vitest";
import { calcTraits } from "./traits";
import type { SetData } from "./types";

// Made-up data so the tests check the rules, not any real set
const data: SetData = {
  traits: {
    Rock: { id: "Rock", setId: 0, name: "Rock", description: "", icon: "",
      breakpoints: [{ minUnits: 2, style: "bronze" }, { minUnits: 4, style: "gold" }] },
    Pop: { id: "Pop", setId: 0, name: "Pop", description: "", icon: "",
      breakpoints: [{ minUnits: 2, style: "bronze" }] },
  },
  champions: {
    A: { id: "A", setId: 0, name: "A", cost: 1, traits: ["Rock"], icon: "" },
    B: { id: "B", setId: 0, name: "B", cost: 1, traits: ["Rock", "Pop"], icon: "" },
    C: { id: "C", setId: 0, name: "C", cost: 2, traits: ["Pop"], icon: "" },
  },
  items: {
    RockEmblem: { id: "RockEmblem", setId: 0, name: "Rock Emblem", icon: "", grantsTrait: "Rock" },
    Sword: { id: "Sword", setId: 0, name: "Sword", icon: "" },
  },
};

const find = (results: ReturnType<typeof calcTraits>, id: string) =>
  results.find((r) => r.traitId === id);

describe("calcTraits", () => {
  it("counts each trait across the board", () => {
    const r = calcTraits([{ championId: "A", itemIds: [] }, { championId: "B", itemIds: [] }], data);
    expect(find(r, "Rock")?.count).toBe(2);
    expect(find(r, "Rock")?.active?.minUnits).toBe(2);
    expect(find(r, "Rock")?.next?.minUnits).toBe(4);
    expect(find(r, "Pop")?.active).toBeNull();
  });

  it("counts the same champion only once", () => {
    const r = calcTraits([{ championId: "A", itemIds: [] }, { championId: "A", itemIds: [] }], data);
    expect(find(r, "Rock")?.count).toBe(1);
  });

  it("adds the trait from an emblem", () => {
    const r = calcTraits([{ championId: "A", itemIds: [] }, { championId: "C", itemIds: ["RockEmblem"] }], data);
    expect(find(r, "Rock")?.count).toBe(2);
  });

  it("ignores an emblem on a champion that already has the trait", () => {
    const r = calcTraits([{ championId: "A", itemIds: ["RockEmblem"] }], data);
    expect(find(r, "Rock")?.count).toBe(1);
  });

  it("ignores normal items and unknown champions", () => {
    const r = calcTraits([{ championId: "A", itemIds: ["Sword"] }, { championId: "Nope", itemIds: [] }], data);
    expect(r).toHaveLength(1);
    expect(find(r, "Rock")?.count).toBe(1);
  });

  it("lists active traits first", () => {
    const r = calcTraits([{ championId: "A", itemIds: [] }, { championId: "B", itemIds: [] }], data);
    expect(r.map((t) => t.traitId)).toEqual(["Rock", "Pop"]);
  });
});
