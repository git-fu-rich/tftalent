import type { Comp, CompMatch, SetData } from "@tftalent/core";
import { Icon } from "./Icon";
import { COST_BORDER } from "./styles";

const DIFFICULTY: Record<Comp["difficulty"], { label: string; className: string }> = {
  1: { label: "Easy", className: "bg-green-700 text-green-100" },
  2: { label: "Medium", className: "bg-yellow-600 text-yellow-50" },
  3: { label: "Hard", className: "bg-red-700 text-red-100" },
};

interface Props {
  matches: CompMatch[];
  data: SetData;
  boardEmpty: boolean;
  onAdd: (championId: string) => void;
}

export function RecommendPanel({ matches, data, boardEmpty, onAdd }: Props) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-neutral-400">
        {boardEmpty ? "Beginner-friendly comps to aim for:" : "Comps your board is closest to:"}
      </p>
      {matches.length === 0 && <p className="text-sm text-neutral-500">No comp matches these champions yet.</p>}
      {matches.map((m) => (
        <CompCard key={m.comp.id} match={m} data={data} showScore={!boardEmpty} onAdd={onAdd} />
      ))}
    </div>
  );
}

function CompCard({ match, data, showScore, onAdd }: { match: CompMatch; data: SetData; showScore: boolean; onAdd: (id: string) => void }) {
  const { comp, score, have, missing } = match;
  const difficulty = DIFFICULTY[comp.difficulty];
  const stats = comp.stats;

  return (
    <div className="rounded-lg border border-neutral-800 bg-neutral-900 p-3">
      <div className="mb-1 flex items-center justify-between gap-2">
        <h3 className="truncate text-sm font-semibold">{comp.name}</h3>
        <span className={`shrink-0 rounded px-1.5 py-0.5 text-xs ${difficulty.className}`}>{difficulty.label}</span>
      </div>

      <p className="mb-2 text-xs text-neutral-400">
        {stats && `Avg #${stats.avgPlacement.toFixed(2)} · Top 4 ${Math.round(stats.top4Rate * 100)}% · `}
        Level {comp.level}
        {stats && ` · ${stats.games} games`}
      </p>

      {showScore && (
        <div className="mb-2 h-1.5 overflow-hidden rounded bg-neutral-800" title={`${Math.round(score * 100)}% match`}>
          <div className="h-full bg-sky-500" style={{ width: `${Math.round(score * 100)}%` }} />
        </div>
      )}

      {have.length > 0 && (
        <UnitRow label="Have" ids={have} data={data} carries={comp.carries} />
      )}
      {missing.length > 0 && (
        <UnitRow label="Need" ids={missing} data={data} carries={comp.carries} onClick={onAdd} />
      )}
    </div>
  );
}

interface UnitRowProps {
  label: string;
  ids: string[];
  data: SetData;
  carries: string[];
  onClick?: (id: string) => void;
}

function UnitRow({ label, ids, data, carries, onClick }: UnitRowProps) {
  return (
    <div className="mb-1 flex items-start gap-2">
      <span className="w-9 shrink-0 pt-1 text-xs text-neutral-500">{label}</span>
      <div className="flex flex-wrap gap-1">
        {ids.map((id) => {
          const c = data.champions[id];
          if (!c) return null;
          const tip = [c.name, carries.includes(id) ? "carry" : "", c.unlock ? `unlock: ${c.unlock.description}` : "", onClick ? "click to add" : ""]
            .filter(Boolean)
            .join(" · ");
          return (
            <button
              key={id}
              onClick={onClick ? () => onClick(id) : undefined}
              disabled={!onClick}
              title={tip}
              className={`relative rounded border-2 ${COST_BORDER[c.cost]} ${carries.includes(id) ? "ring-2 ring-amber-300" : ""} ${
                onClick ? "opacity-60 hover:opacity-100" : "cursor-default"
              }`}
            >
              <Icon src={c.icon} alt={c.name} size={28} />
              {c.unlock && <span className="absolute -right-1 -top-1 text-[10px]">🔒</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
