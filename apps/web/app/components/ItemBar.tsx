import type { Item, ItemKind, SetData } from "@tftalent/core";
import { useState } from "react";
import { startDrag } from "./dnd";
import { Icon } from "./Icon";

const TABS: { kind: ItemKind; label: string }[] = [
  { kind: "normal", label: "Normal" },
  { kind: "emblem", label: "Emblem" },
  { kind: "artifact", label: "Artifact" },
  { kind: "radiant", label: "Radiant" },
  { kind: "support", label: "Support" },
];

// Items imported before kinds existed: emblems grant a trait, everything else counts as normal
const kindOf = (i: Item): ItemKind => i.kind ?? (i.grantsTrait ? "emblem" : "normal");

interface Props {
  data: SetData;
  target?: string; // Name of the unit whose info card is open: clicking an item gives it to that unit
  onPick?: (itemId: string) => void;
}

// Items to drag onto units on the board, or click while a unit's info card is open.
// Fills the height it is given and scrolls inside
export function ItemBar({ data, target, onPick }: Props) {
  const [tab, setTab] = useState<ItemKind>("normal");
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const all = Object.values(data.items);
  // While searching, look through every tab
  const items = all
    .filter((i) => (q ? i.name.toLowerCase().includes(q) : kindOf(i) === tab))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="flex h-full flex-col rounded-xl border border-neutral-800 bg-neutral-900/60 p-3">
      <h2 className="text-sm font-semibold text-neutral-300">Items</h2>
      <p className={`mb-2 text-[11px] ${target ? "text-amber-300" : "text-neutral-500"}`}>
        {target ? `Click an item to give it to ${target}` : "Drag onto a unit, or right-click a unit and click items"}
      </p>
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search all items"
        className="mb-2 w-full rounded bg-neutral-800 px-2 py-1 text-xs outline-none placeholder:text-neutral-500"
      />
      <div className="mb-2 flex flex-wrap gap-1">
        {TABS.filter((t) => all.some((i) => kindOf(i) === t.kind)).map((t) => (
          <button
            key={t.kind}
            onClick={() => {
              setTab(t.kind);
              setQuery("");
            }}
            className={`rounded px-1.5 py-0.5 text-[11px] ${t.kind === tab && !q ? "bg-amber-500 font-semibold text-black" : "bg-neutral-800 text-neutral-400 hover:text-white"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto pr-1" data-scroll="items">
        {items.length === 0 && <span className="text-xs text-neutral-500">No items found.</span>}
        <div className="grid grid-cols-[repeat(auto-fill,minmax(40px,1fr))] gap-1.5">
          {items.map((i) => (
            <div
              key={i.id}
              draggable
              onDragStart={(e) => startDrag(e, { kind: "item", itemId: i.id })}
              onClick={onPick ? () => onPick(i.id) : undefined}
              title={target ? `${i.name} · click to give it to ${target}` : `${i.name} · drag onto a unit`}
              className={`flex justify-center rounded ring-1 hover:ring-white ${target ? "cursor-pointer ring-amber-500/60" : "cursor-grab ring-neutral-700"}`}
            >
              <Icon src={i.icon} alt={i.name} size={36} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
