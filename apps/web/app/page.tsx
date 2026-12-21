import { Logo } from "./components/Logo";
import { Planner } from "./components/Planner";

export default function Home() {
  return (
    <div className="flex min-h-full flex-col bg-neutral-950 p-6 text-neutral-100">
      <header className="mb-6 flex items-end gap-4 border-b border-neutral-800 pb-4">
        <h1 aria-label="tftalent">
          <Logo />
        </h1>
        <p className="pb-0.5 text-sm text-neutral-400">Set 19 team planner · new set, no panic</p>
        <span className="mb-0.5 rounded bg-amber-500/15 px-1.5 py-0.5 text-[11px] font-semibold text-amber-300">Demo</span>
      </header>

      {/* The planner is built for a mouse and a wide screen; say so on phones and small windows */}
      <p className="mb-4 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-200 xl:hidden">
        tftalent works best on a computer with a wide window for now. A phone version is coming.
      </p>

      <Planner />

      {/* Required by Riot's developer policies: visible to every player */}
      <footer className="mt-8 border-t border-neutral-800 pt-4 text-xs leading-relaxed text-neutral-500">
        <p>
          tftalent isn&apos;t endorsed by Riot Games and doesn&apos;t reflect the views or opinions of Riot Games or anyone
          officially involved in producing or managing Riot Games properties. Riot Games, Teamfight Tactics, and all
          associated properties are trademarks or registered trademarks of Riot Games, Inc.
        </p>
        <p className="mt-1">Comps and stats come from ranked games through the official Riot Games API.</p>
      </footer>
    </div>
  );
}
