// Brand font, bundled from npm so the page needs no font server
import "@fontsource/space-grotesk/700.css";

// The six facets of the gold hexagon, clockwise from the top. Each face has its own shade,
// so the gem looks lit from the top right without any gradients
const FACETS: [string, string][] = [
  ["M50 8L86 29 50 50z", "#F5D27A"],
  ["M86 29v42L50 50z", "#E8B23A"],
  ["M86 71L50 92V50z", "#B8862B"],
  ["M50 92L14 71l36-21z", "#8E6519"],
  ["M14 71V29l36 21z", "#B8862B"],
  ["M14 29L50 8v42z", "#E8B23A"],
];

// The tftalent mark on its own: a hexagon cut like a gem
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      {FACETS.map(([d, fill]) => (
        <path key={d} d={d} fill={fill} />
      ))}
    </svg>
  );
}

// Mark plus wordmark, "tf" in white and "talent" in gold
export function Logo({ size = 36 }: { size?: number }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark size={size} />
      <span className="font-['Space_Grotesk'] text-[1.75rem] font-bold leading-none tracking-tight">
        tf<span className="text-[#E8B23A]">talent</span>
      </span>
    </span>
  );
}
