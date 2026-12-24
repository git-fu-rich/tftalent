import type { SetData } from "@tftalent/core";
import { useState } from "react";
import { startDrag } from "./dnd";
import { matchesName, useI18n } from "./i18n";
import { Icon } from "./Icon";
import { COST_BORDER } from "./styles";

interface Props {
  data: SetData;
  onBoard: Map<string, number>; // Champion id -> how many are on the board
  onAdd: (championId: string) => void;
}

// Click a champion to place it in the first free hex, or drag it onto a hex.
// The list scrolls inside its own box, so the page stays one screen tall
export function ChampionPool({ data, onBoard, onAdd }: Props) {
  const { t, name, unlockText } = useI18n();
  const [query, setQuery] = useState("");
  const [cost, setCost] = useState<number | null>(null);
  const q = query.trim().toLowerCase();
  // Search by champion name or by trait name, in English or Chinese
  const matches = (id: string) => {
    const c = data.champions[id];
    return !q || matchesName(c, q) || c.traits.some((tr) => matchesName(data.traits[tr], q));
  };
  const allCosts = [...new Set(Object.values(data.champions).map((c) => c.cost))].sort((a, b) => a - b);
  const champions = Object.values(data.champions).filter((c) => matches(c.id) && (cost === null || c.cost === cost));
  const costs = [...new Set(champions.map((c) => c.cost))].sort((a, b) => a - b);

  return (
    <div className="flex flex-col rounded-xl border border-neutral-800 bg-neutral-900/60 p-3">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <h2 className="text-sm font-semibold text-neutral-300">{t("champions")}</h2>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("searchChampions")}
          className="min-w-40 flex-1 rounded bg-neutral-800 px-2 py-1 text-xs outline-none placeholder:text-neutral-500"
        />
        {[null, ...allCosts].map((c) => (
          <button
            key={c ?? "all"}
            onClick={() => setCost(c)}
            className={`rounded-full px-2.5 py-0.5 text-xs ${cost === c ? "bg-amber-500 font-semibold text-black" : "bg-neutral-800 text-neutral-400 hover:text-white"}`}
          >
            {c === null ? t("all") : t("cost", { n: c })}
          </button>
        ))}
      </div>
      <div className="max-h-72 overflow-y-auto pr-1" data-scroll="champions">
        {costs.map((c) => (
          <div key={c} className="mb-2">
            <h3 className="mb-1 text-xs font-semibold text-neutral-400">{t("cost", { n: c })}</h3>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(3.5rem,1fr))] gap-2">
              {champions
                .filter((ch) => ch.cost === c)
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((ch) => {
                  const count = onBoard.get(ch.id) ?? 0;
                  return (
                    <button
                      key={ch.id}
                      draggable
                      onDragStart={(e) => startDrag(e, { kind: "champion", championId: ch.id })}
                      onClick={() => onAdd(ch.id)}
                      className={`relative flex min-w-0 flex-col items-center gap-0.5 ${count ? "" : "opacity-80 hover:opacity-100"}`}
                      title={ch.unlock ? t("unlockTip", { name: name(ch), text: unlockText(ch.unlock) }) : name(ch)}
                    >
                      <span className={`rounded border-2 ${COST_BORDER[ch.cost]} ${count ? "ring-2 ring-white" : ""}`}>
                        <Icon src={ch.icon} alt={name(ch)} size={44} />
                      </span>
                      <span className="w-full truncate text-center text-[10px] text-neutral-300">{name(ch)}</span>
                      {ch.unlock && <span className="absolute -right-1 -top-1 text-xs">🔒</span>}
                      {count > 1 && (
                        <span className="absolute -left-1 -top-1 rounded-full bg-white px-1 text-[10px] font-bold text-black">×{count}</span>
                      )}
                    </button>
                  );
                })}
            </div>
          </div>
        ))}
        {costs.length === 0 && <p className="text-sm text-neutral-500">{t("noChampion", { q: query })}</p>}
      </div>
    </div>
  );
}
