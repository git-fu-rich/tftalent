import type { SetData } from "@tftalent/core";
import { useState } from "react";
import { startDrag } from "./dnd";
import { Icon } from "./Icon";
import { COST_BORDER } from "./styles";

interface Props {
  data: SetData;
  onBoard: Map<string, number>; // Champion id -> how many are on the board
  onAdd: (championId: string) => void;
}

// Click a champion to place it in the first free hex, or drag it onto a hex
export function ChampionPool({ data, onBoard, onAdd }: Props) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  // Search by champion name or by trait name
  const matches = (id: string) => {
    const c = data.champions[id];
    return !q || c.name.toLowerCase().includes(q) || c.traits.some((t) => data.traits[t]?.name.toLowerCase().includes(q));
  };
  const champions = Object.values(data.champions).filter((c) => matches(c.id));
  const costs = [...new Set(champions.map((c) => c.cost))].sort((a, b) => a - b);

  return (
    <div className="flex flex-col gap-3">
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search champions or traits"
        className="w-64 rounded bg-neutral-800 px-2 py-1 text-sm outline-none placeholder:text-neutral-500"
      />
      {costs.map((cost) => (
        <div key={cost}>
          <h3 className="mb-1 text-xs font-semibold text-neutral-400">{cost}-cost</h3>
          <div className="flex flex-wrap gap-2">
            {champions
              .filter((c) => c.cost === cost)
              .sort((a, b) => a.name.localeCompare(b.name))
              .map((c) => {
                const count = onBoard.get(c.id) ?? 0;
                return (
                  <button
                    key={c.id}
                    draggable
                    onDragStart={(e) => startDrag(e, { kind: "champion", championId: c.id })}
                    onClick={() => onAdd(c.id)}
                    className={`relative flex w-14 flex-col items-center gap-0.5 ${count ? "" : "opacity-80 hover:opacity-100"}`}
                    title={c.unlock ? `${c.name} (unlock: ${c.unlock.description})` : c.name}
                  >
                    <span className={`rounded border-2 ${COST_BORDER[c.cost]} ${count ? "ring-2 ring-white" : ""}`}>
                      <Icon src={c.icon} alt={c.name} size={44} />
                    </span>
                    <span className="w-full truncate text-center text-[10px] text-neutral-300">{c.name}</span>
                    {c.unlock && <span className="absolute -right-1 -top-1 text-xs">🔒</span>}
                    {count > 1 && (
                      <span className="absolute -left-1 -top-1 rounded-full bg-white px-1 text-[10px] font-bold text-black">×{count}</span>
                    )}
                  </button>
                );
              })}
          </div>
        </div>
      ))}
      {costs.length === 0 && <p className="text-sm text-neutral-500">No champion matches “{query}”.</p>}
    </div>
  );
}
