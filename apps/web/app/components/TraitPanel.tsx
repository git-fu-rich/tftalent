import type { SetData, TraitResult } from "@tftalent/core";
import { useI18n } from "./i18n";
import { Icon } from "./Icon";
import { TIER_BADGE } from "./styles";

// Each trait takes two lines: its full name, then its breakpoints with the reached ones lit,
// so long names like "Ionic Spark" never get cut off
export function TraitPanel({ results, data }: { results: TraitResult[]; data: SetData }) {
  const { t, name } = useI18n();
  if (results.length === 0) {
    return <p className="text-sm text-neutral-500">{t("noTraits")}</p>;
  }

  return (
    <ul className="flex flex-col gap-1">
      {results.map((r) => {
        const trait = data.traits[r.traitId];
        const steps = [...trait.breakpoints].sort((a, b) => a.minUnits - b.minUnits);
        const toNext = r.next ? r.next.minUnits - r.count : 0;
        return (
          <li
            key={r.traitId}
            className={`flex items-center gap-2 rounded-md px-2 py-1.5 ${r.active ? "bg-neutral-800" : "opacity-60"}`}
            title={[
              trait.countBy === "stars" ? t("starTraitTip", { name: name(trait) }) : trait.description || name(trait),
              r.next ? t("toNext", { n: toNext, next: r.next.minUnits }) : "",
            ]
              .filter(Boolean)
              .join("\n")}
          >
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded text-xs font-bold ${
                r.active ? TIER_BADGE[r.active.style] : "bg-neutral-700 text-neutral-300"
              }`}
            >
              {r.count}
            </span>
            <Icon src={trait.icon} alt="" size={20} />
            <div className="min-w-0 flex-1">
              <p className="text-sm leading-tight hyphens-auto [overflow-wrap:anywhere]">
                {name(trait)}
                {trait.countBy === "stars" && (
                  <span className="ml-1 text-xs text-yellow-300" title={t("starTrait")}>
                    ★
                  </span>
                )}
              </p>
              <p className="text-[11px] leading-tight text-neutral-500">
                {steps.map((b, i) => (
                  <span key={b.minUnits}>
                    {i > 0 && " · "}
                    <span className={b.minUnits <= r.count ? "font-semibold text-neutral-100" : ""}>{b.minUnits}</span>
                  </span>
                ))}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
