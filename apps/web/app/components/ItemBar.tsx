import type { Item, ItemKind, SetData } from "@tftalent/core";
import { useState } from "react";
import { startDrag } from "./dnd";
import { Icon } from "./Icon";

const TABS: { kind: ItemKind; label: string }[] = [
  { kind: "normal", label: "Normal" },
  { kind: "emblem", label: "Emblems" },
  { kind: "artifact", label: "Artifacts" },
  { kind: "radiant", label: "Radiant" },
  { kind: "support", label: "Support" },
];

// Items imported before kinds existed: emblems grant a trait, everything else counts as normal
const kindOf = (i: Item): ItemKind => i.kind ?? (i.grantsTrait ? "emblem" : "normal");

// Items to drag onto units on the board
export function ItemBar({ data }: { data: SetData }) {
  const [tab, setTab] = useState<ItemKind>("normal");
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const all = Object.values(data.items);
  // While searching, look through every tab
  const items = all
    .filter((i) => (q ? i.name.toLowerCase().includes(q) : kindOf(i) === tab))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="rounded-lg border border-neutral-800 bg-neutral-900/60 p-3">
      <div className="mb-2 flex flex-wrap items-center gap-1">
        {TABS.filter((t) => all.some((i) => kindOf(i) === t.kind)).map((t) => (
          <button
            key={t.kind}
            onClick={() => {
              setTab(t.kind);
              setQuery("");
            }}
            className={`rounded px-2 py-1 text-xs ${t.kind === tab && !q ? "bg-neutral-700 text-white" : "text-neutral-400 hover:text-white"}`}
          >
            {t.label}
          </button>
        ))}
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search all items"
          className="ml-auto w-40 rounded bg-neutral-800 px-2 py-1 text-xs outline-none placeholder:text-neutral-500"
        />
      </div>
      <p className="mb-2 text-xs text-neutral-500">Drag an item onto a unit on the board.</p>
      <div className="flex flex-wrap gap-1.5">
        {items.length === 0 && <span className="text-xs text-neutral-500">No items found.</span>}
        {items.map((i) => (
          <div
            key={i.id}
            draggable
            onDragStart={(e) => startDrag(e, { kind: "item", itemId: i.id })}
            title={i.name}
            className="cursor-grab rounded ring-1 ring-neutral-700 hover:ring-white"
          >
            <Icon src={i.icon} alt={i.name} size={36} />
          </div>
        ))}
      </div>
    </div>
  );
}
