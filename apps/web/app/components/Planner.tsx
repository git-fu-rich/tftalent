"use client";

import { useMemo, useState } from "react";
import { COMPS, CURRENT_SET, SETS, calcTraits, matchComp, recommendComps, type BoardUnit } from "@tftalent/core";
import { Board } from "./Board";
import { ChampionPool } from "./ChampionPool";
import { RecommendPanel } from "./RecommendPanel";
import { TraitPanel } from "./TraitPanel";

const MAX_UNITS = 10;
const SHOWN_COMPS = 3;

export function Planner() {
  const data = SETS[CURRENT_SET];
  const comps = COMPS[CURRENT_SET];
  const [board, setBoard] = useState<BoardUnit[]>([]);

  // Recalculate traits only when the board changes
  const traits = useMemo(() => calcTraits(board, data), [board, data]);

  // Closest comps to the board. With an empty board, suggest the easiest well-ranked comps instead
  const matches = useMemo(() => {
    if (board.length > 0) return recommendComps(board, comps, data, SHOWN_COMPS);
    return [...comps]
      .sort((a, b) => a.difficulty - b.difficulty) // Stable sort: keeps the ranking within each difficulty
      .slice(0, SHOWN_COMPS)
      .map((comp) => matchComp(board, comp, data));
  }, [board, comps, data]);

  // Click a champion in the pool: add it, or remove it if it is already on the board
  function toggleChampion(championId: string) {
    if (board.some((u) => u.championId === championId)) {
      setBoard(board.filter((u) => u.championId !== championId));
    } else if (board.length < MAX_UNITS) {
      setBoard([...board, { championId, itemIds: [] }]);
    }
  }

  // Add a champion from a recommendation (never removes, unlike the pool)
  function addChampion(championId: string) {
    if (board.length < MAX_UNITS && !board.some((u) => u.championId === championId)) {
      setBoard([...board, { championId, itemIds: [] }]);
    }
  }

  function removeUnit(index: number) {
    setBoard(board.filter((_, i) => i !== index));
  }

  function addItem(index: number, itemId: string) {
    if (!itemId) return;
    setBoard(board.map((u, i) => (i === index ? { ...u, itemIds: [...u.itemIds, itemId] } : u)));
  }

  function removeItem(index: number, itemId: string) {
    setBoard(board.map((u, i) => (i === index ? { ...u, itemIds: u.itemIds.filter((id) => id !== itemId) } : u)));
  }

  return (
    <div className="flex gap-6">
      <aside className="w-64 shrink-0">
        <h2 className="mb-2 text-sm font-semibold text-neutral-300">Traits</h2>
        <TraitPanel results={traits} data={data} />
      </aside>

      <main className="flex flex-1 flex-col gap-6">
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-neutral-300">
              Board ({board.length}/{MAX_UNITS})
            </h2>
            {board.length > 0 && (
              <button onClick={() => setBoard([])} className="text-xs text-neutral-400 hover:text-white">
                Clear
              </button>
            )}
          </div>
          <Board
            board={board}
            data={data}
            maxUnits={MAX_UNITS}
            onRemove={removeUnit}
            onAddItem={addItem}
            onRemoveItem={removeItem}
          />
        </section>

        <section>
          <h2 className="mb-2 text-sm font-semibold text-neutral-300">Champions</h2>
          <ChampionPool data={data} board={board} onToggle={toggleChampion} />
        </section>
      </main>

      <aside className="w-80 shrink-0">
        <h2 className="mb-2 text-sm font-semibold text-neutral-300">Recommended comps</h2>
        <RecommendPanel matches={matches} data={data} boardEmpty={board.length === 0} onAdd={addChampion} />
      </aside>
    </div>
  );
}
