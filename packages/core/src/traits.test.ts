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
    Star: { id: "Star", setId: 0, name: "Star", description: "", icon: "", countBy: "stars",
      breakpoints: [{ minUnits: 3, style: "bronze" }, { minUnits: 5, style: "silver" }] },
  },
  champions: {
    A: { id: "A", setId: 0, name: "A", cost: 1, traits: ["Rock"], icon: "" },
    B: { id: "B", setId: 0, name: "B", cost: 1, traits: ["Rock", "Pop"], icon: "" },
    C: { id: "C", setId: 0, name: "C", cost: 2, traits: ["Pop"], icon: "" },
    S1: { id: "S1", setId: 0, name: "S1", cost: 1, traits: ["Star"], icon: "" },
    S2: { id: "S2", setId: 0, name: "S2", cost: 2, traits: ["Star"], icon: "" },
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

  it("counts total star level for star-counted traits", () => {
    const r = calcTraits([{ championId: "S1", itemIds: [], star: 2 }, { championId: "S2", itemIds: [], star: 3 }], data);
    expect(find(r, "Star")?.count).toBe(5);
    expect(find(r, "Star")?.active?.minUnits).toBe(5);
  });

  it("treats a unit without a star level as 1 star", () => {
    const r = calcTraits([{ championId: "S1", itemIds: [] }, { championId: "S2", itemIds: [], star: 2 }], data);
    expect(find(r, "Star")?.count).toBe(3);
  });

  it("counts a duplicated champion once, at its highest star level", () => {
    const r = calcTraits([{ championId: "S1", itemIds: [], star: 1 }, { championId: "S1", itemIds: [], star: 3 }], data);
    expect(find(r, "Star")?.count).toBe(3);
  });

  it("ignores star level for traits that count units", () => {
    const r = calcTraits([{ championId: "A", itemIds: [], star: 3 }, { championId: "B", itemIds: [], star: 2 }], data);
    expect(find(r, "Rock")?.count).toBe(2);
  });
});
