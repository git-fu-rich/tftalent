import type { SetData, TraitResult } from "@tftalent/core";
import { Icon } from "./Icon";
import { TIER_BADGE } from "./styles";

export function TraitPanel({ results, data }: { results: TraitResult[]; data: SetData }) {
  if (results.length === 0) {
    return <p className="text-sm text-neutral-500">Add champions to see traits.</p>;
  }

  return (
    <ul className="flex flex-col gap-1">
      {results.map((r) => {
        const trait = data.traits[r.traitId];
        const steps = trait.breakpoints.map((b) => b.minUnits).join(" / ");
        return (
          <li
            key={r.traitId}
            className={`flex items-center gap-2 rounded px-2 py-1 ${r.active ? "bg-neutral-800" : "opacity-50"}`}
            title={trait.countBy === "stars" ? `${trait.name}: counts the total star level of its champions` : trait.description || trait.name}
          >
            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded text-xs font-bold ${
                r.active ? TIER_BADGE[r.active.style] : "bg-neutral-700 text-neutral-300"
              }`}
            >
              {r.count}
            </span>
            <Icon src={trait.icon} alt={trait.name} size={20} />
            <span className="flex-1 truncate text-sm">
              {trait.name}
              {trait.countBy === "stars" && (
                <span className="ml-1 text-xs text-yellow-300" title="Counts total star level, not champions">
                  ★
                </span>
              )}
            </span>
            <span className="text-xs text-neutral-400">{steps}</span>
          </li>
        );
      })}
    </ul>
  );
}
