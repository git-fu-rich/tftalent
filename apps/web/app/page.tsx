import { Logo } from "./components/Logo";
import { Planner } from "./components/Planner";

export default function Home() {
  return (
    <div className="min-h-full bg-neutral-950 p-6 text-neutral-100">
      <header className="mb-6 flex items-end gap-4 border-b border-neutral-800 pb-4">
        <h1 aria-label="tftalent">
          <Logo />
        </h1>
        <p className="pb-0.5 text-sm text-neutral-400">Set 19 team planner · new set, no panic</p>
      </header>
      <Planner />
    </div>
  );
}
