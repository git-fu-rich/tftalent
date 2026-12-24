import { describe, expect, it } from "vitest";
import { MAX_TEAM_SIZE, cloneCount, fitTeam, teamSize } from "./team";
import { SETS } from "./sets";
import { calcTraits } from "./traits";
import { matchComp } from "./recommend";
import type { Comp, SetData } from "./types";

// Made-up data: Big takes 2 team slots, Lead brings clones (2 / 2 / 9 by star level)
const data: SetData = {
  traits: {
    Band: { id: "Band", setId: 0, name: "Band", description: "", icon: "",
      breakpoints: [{ minUnits: 2, style: "bronze" }] },
  },
  champions: {
    A: { id: "A", setId: 0, name: "A", cost: 1, traits: ["Band"], icon: "" },
    Big: { id: "Big", setId: 0, name: "Big", cost: 7, traits: [], icon: "", teamSlots: 2 },
    Lead: { id: "Lead", setId: 0, name: "Lead", cost: 7, traits: ["Band"], icon: "",
      clones: { count: [2, 2, 9], copies: ["normal"] } },
  },
  items: {},
};

describe("teamSize", () => {
  it("counts 1 slot per champion", () => {
    expect(teamSize([{ championId: "A", itemIds: [] }, { championId: "Lead", itemIds: [] }], data)).toBe(2);
  });

  it("counts a 2-slot champion as 2", () => {
    expect(teamSize([{ championId: "A", itemIds: [] }, { championId: "Big", itemIds: [] }], data)).toBe(3);
  });

  it("doesn't count clones", () => {
    const board = [
      { championId: "Lead", itemIds: [] },
      { championId: "Lead", itemIds: [], clone: true },
      { championId: "Lead", itemIds: [], clone: true },
    ];
    expect(teamSize(board, data)).toBe(1);
  });
});

describe("cloneCount", () => {
  it("is 0 without the champion", () => {
    expect(cloneCount([{ championId: "A", itemIds: [] }], "Lead", data)).toBe(0);
  });

  it("follows the star level", () => {
    expect(cloneCount([{ championId: "Lead", itemIds: [], star: 1 }], "Lead", data)).toBe(2);
    expect(cloneCount([{ championId: "Lead", itemIds: [], star: 3 }], "Lead", data)).toBe(9);
  });

  it("doesn't double when the champion is placed twice", () => {
    const board = [{ championId: "Lead", itemIds: [] }, { championId: "Lead", itemIds: [] }];
    expect(cloneCount(board, "Lead", data)).toBe(2);
  });

  it("is 0 for champions without clones", () => {
    expect(cloneCount([{ championId: "A", itemIds: [] }], "A", data)).toBe(0);
  });
});

describe("clones elsewhere", () => {
  it("add no traits", () => {
    const r = calcTraits([{ championId: "Lead", itemIds: [] }, { championId: "A", itemIds: [], clone: true }], data);
    expect(r.find((t) => t.traitId === "Band")?.count).toBe(1);
  });

  it("don't count as having the champion for a comp", () => {
    const comp: Comp = { id: "c", setId: 0, name: "c", difficulty: 1, carries: ["Lead"], core: [], flex: [], level: 8 };
    expect(matchComp([{ championId: "Lead", itemIds: [], clone: true }], comp, data).have).toEqual([]);
  });
});

describe("fitTeam", () => {
  it("drops units past 10 slots and keeps clones", () => {
    const data = SETS[19];
    const ids = Object.values(data.champions).filter((c) => !c.teamSlots && !c.clones).slice(0, 12).map((c) => c.id);
    const board = [...ids.map((championId) => ({ championId, itemIds: [] })), { championId: ids[0], itemIds: [], clone: true }];
    const kept = fitTeam(board, data);
    expect(kept.filter((u) => !u.clone)).toHaveLength(MAX_TEAM_SIZE);
    expect(kept.some((u) => u.clone)).toBe(true);
  });
});
