import { cn } from "@/lib/utils";

interface Props {
  /** 0..1 */
  value: number;
  className?: string;
}

export function UtilizationBar({ value, className }: Props) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  const color =
    pct < 60 ? "from-success to-success" :
    pct < 85 ? "from-warning to-warning" :
                "from-danger to-danger";
  return (
    <div className={cn("w-full", className)}>
      <div className="h-2 rounded-full bg-secondary/60 overflow-hidden">
        <div
          className={cn("h-full bg-gradient-to-r rounded-full transition-all duration-700", color)}
          style={{ width: `${pct}%`, boxShadow: "0 0 12px currentColor" }}
        />
      </div>
      <div className="flex justify-between text-xs text-muted-foreground mt-1.5 tabular-nums">
        <span>Utilization</span>
        <span className="font-mono">{pct.toFixed(2)}%</span>
      </div>
    </div>
  );
}
