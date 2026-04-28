import { cn } from "@/lib/utils";

interface Props {
  /** numeric health factor; 999 = infinite */
  value: number;
  size?: number;
  thickness?: number;
  className?: string;
}

export function HealthRing({ value, size = 140, thickness = 10, className }: Props) {
  const infinite = value >= 100;
  const tone =
    infinite ? "text-success" :
    value >= 2 ? "text-success" :
    value >= 1.2 ? "text-warning" : "text-danger";

  // map value to fill ratio (clamped 0..1) — beyond 3 = full
  const ratio = infinite ? 1 : Math.max(0, Math.min(1, value / 3));
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - ratio);

  return (
    <div className={cn("relative", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="hsl(var(--border))" strokeWidth={thickness} fill="none" />
        <circle
          cx={size / 2} cy={size / 2} r={r}
          stroke="currentColor" strokeWidth={thickness} strokeLinecap="round" fill="none"
          strokeDasharray={c} strokeDashoffset={offset}
          className={cn(tone, "transition-all duration-700 ease-out")}
          style={{ filter: "drop-shadow(0 0 8px currentColor)" }}
        />
      </svg>
      <div className={cn("absolute inset-0 flex flex-col items-center justify-center", tone)}>
        <div className="text-3xl font-display font-bold tabular-nums">
          {infinite ? "∞" : value.toFixed(2)}
        </div>
        <div className="text-[10px] uppercase tracking-widest text-muted-foreground mt-1">Health</div>
      </div>
    </div>
  );
}
