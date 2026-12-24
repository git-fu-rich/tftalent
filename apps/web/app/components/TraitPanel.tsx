import type { SetData, TraitResult } from "@tftalent/core";
import { useI18n } from "./i18n";
import { Icon } from "./Icon";
import { TIER_BADGE, TIER_HEX } from "./styles";

const HEX_SHAPE = "polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%)";

// One card per trait: a hex badge in the tier colour, the count, the full name,
// then the breakpoints as "2 > 4 > 6" with the reached one lit
export function TraitPanel({ results, data }: { results: TraitResult[]; data: SetData }) {
  const { t, name } = useI18n();
  if (results.length === 0) {
    return <p className="text-sm text-neutral-500">{t("noTraits")}</p>;
  }

  return (
    <ul className="flex flex-col gap-1.5">
      {results.map((r) => {
        const trait = data.traits[r.traitId];
        const steps = [...trait.breakpoints].sort((a, b) => a.minUnits - b.minUnits);
        const toNext = r.next ? r.next.minUnits - r.count : 0;
        const stars = trait.countBy === "stars";
        const unique = steps.length === 1 && steps[0].style === "unique";
        return (
          <li
            key={r.traitId}
            className={`flex items-center gap-2 rounded-lg px-2 py-1.5 ${r.active ? "bg-neutral-800" : "bg-neutral-900/60"}`}
            title={[
              stars ? t("starTraitTip", { name: name(trait) }) : trait.description || name(trait),
              r.next ? t("toNext", { n: toNext, next: r.next.minUnits }) : "",
            ]
              .filter(Boolean)
              .join("\n")}
          >
            {/* Hex badge: tier colour with a dark icon when active, grey with a faint icon when not */}
            <div
              className={`flex h-9 w-8 shrink-0 items-center justify-center ${r.active ? TIER_HEX[r.active.style] : "bg-neutral-700"}`}
              style={{ clipPath: HEX_SHAPE }}
            >
              <Icon
                src={trait.icon}
                alt=""
                size={18}
                className={r.active ? "brightness-0" : "opacity-50"}
              />
            </div>
            {r.active && (
              <span className={`shrink-0 rounded px-1.5 text-xs font-bold leading-5 ${TIER_BADGE[r.active.style]}`}>
                {r.count}
                {stars && "★"}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p
                className={`text-sm leading-tight hyphens-auto [overflow-wrap:anywhere] ${r.active ? "text-neutral-100" : "text-neutral-400"}`}
              >
                {name(trait)}
              </p>
              {!unique && (
                <p className="text-[11px] leading-tight text-neutral-500">
                  {steps.map((b, i) => (
                    <span key={b.minUnits}>
                      {i > 0 && " > "}
                      <span className={b.minUnits === r.active?.minUnits ? "font-semibold text-neutral-100" : ""}>
                        {b.minUnits}
                        {stars && "★"}
                      </span>
                    </span>
                  ))}
                  {!r.active && <span className="ml-1.5 text-neutral-400">({r.count})</span>}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
