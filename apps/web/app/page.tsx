import { Planner } from "./components/Planner";

export default function Home() {
  return (
    <div className="min-h-full bg-neutral-950 p-6 text-neutral-100">
      <header className="mb-6">
        <h1 className="text-xl font-bold">TFTalent</h1>
        <p className="text-sm text-neutral-400">Set 19 team planner</p>
      </header>
      <Planner />
    </div>
  );
}
