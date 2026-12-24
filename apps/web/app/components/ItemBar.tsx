import type { Item, ItemKind, SetData } from "@tftalent/core";
import { useState } from "react";
import { startDrag } from "./dnd";
import { matchesName, useI18n, type StringKey } from "./i18n";
import { Icon } from "./Icon";

const TABS: { kind: ItemKind; label: StringKey }[] = [
  { kind: "normal", label: "tabNormal" },
  { kind: "emblem", label: "tabEmblem" },
  { kind: "artifact", label: "tabArtifact" },
  { kind: "radiant", label: "tabRadiant" },
  { kind: "support", label: "tabSupport" },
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
  const { t, name } = useI18n();
  const [tab, setTab] = useState<ItemKind>("normal");
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const all = Object.values(data.items);
  // While searching, look through every tab
  const items = all
    .filter((i) => (q ? matchesName(i, q) : kindOf(i) === tab))
    .sort((a, b) => name(a).localeCompare(name(b)));

  return (
    <div className="flex h-full flex-col rounded-xl border border-neutral-800 bg-neutral-900/60 p-3">
      <h2 className="text-sm font-semibold text-neutral-300">{t("items")}</h2>
      <p className={`mb-2 text-[11px] ${target ? "text-amber-300" : "text-neutral-500"}`}>
        {target ? t("itemsTarget", { name: target }) : t("itemsHint")}
      </p>
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t("searchItems")}
        className="mb-2 w-full rounded bg-neutral-800 px-2 py-1 text-xs outline-none placeholder:text-neutral-500"
      />
      <div className="mb-2 flex flex-wrap gap-1">
        {TABS.filter((tb) => all.some((i) => kindOf(i) === tb.kind)).map((tb) => (
          <button
            key={tb.kind}
            onClick={() => {
              setTab(tb.kind);
              setQuery("");
            }}
            className={`rounded px-1.5 py-0.5 text-[11px] ${tb.kind === tab && !q ? "bg-amber-500 font-semibold text-black" : "bg-neutral-800 text-neutral-400 hover:text-white"}`}
          >
            {t(tb.label)}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto pr-1" data-scroll="items">
        {items.length === 0 && <span className="text-xs text-neutral-500">{t("noItems")}</span>}
        <div className="grid grid-cols-[repeat(auto-fill,minmax(40px,1fr))] gap-1.5">
          {items.map((i) => (
            <div
              key={i.id}
              draggable
              onDragStart={(e) => startDrag(e, { kind: "item", itemId: i.id })}
              onClick={onPick ? () => onPick(i.id) : undefined}
              title={target ? t("itemGiveTip", { name: name(i), target }) : t("itemDragTip", { name: name(i) })}
              className={`flex justify-center rounded ring-1 hover:ring-white ${target ? "cursor-pointer ring-amber-500/60" : "cursor-grab ring-neutral-700"}`}
            >
              <Icon src={i.icon} alt={name(i)} size={36} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
