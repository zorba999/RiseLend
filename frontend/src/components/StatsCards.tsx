import { useAccount } from "wagmi";
import { Activity, TrendingUp, TrendingDown, DollarSign } from "lucide-react";
import { usePoolStats, useUserStats, useEthPrice } from "@/hooks/useProtocol";
import { fmtETH, fmtPriceFromOracle, fmtRate, fmtUSD, fmtHealthFactor } from "@/lib/format";
import { UtilizationBar } from "./UtilizationBar";
import { HealthRing } from "./HealthRing";
import { Skeleton } from "@/components/ui/skeleton";
import { formatUnits } from "viem";
import { AnimatedNumber } from "./AnimatedNumber";

export function PoolStatsCard() {
  const { data: pool } = usePoolStats();
  const { data: price } = useEthPrice();

  if (!pool) return <Skeleton className="h-72 w-full rounded-3xl" />;

  const [totalLiq, totalBorrowed, util, borrowRate, supplyRate] = pool;
  const utilNum = Number(util) / 1e18;

  return (
    <div className="glass-strong gradient-border rounded-3xl p-6 shadow-card">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-primary-glow" />
          <h3 className="font-display font-semibold text-lg">Pool</h3>
        </div>
        <div className="text-right">
          <div className="text-[10px] uppercase tracking-widest text-muted-foreground">ETH price</div>
          <div className="font-mono text-lg font-semibold text-gradient">
            <AnimatedNumber value={price ? Number(price) / 1e8 : 0} prefix="$" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-5">
        <Tile label="Total supplied" value={`$${fmtUSD(totalLiq)}`} icon={<TrendingUp className="h-4 w-4 text-success" />} />
        <Tile label="Total borrowed" value={`$${fmtUSD(totalBorrowed)}`} icon={<TrendingDown className="h-4 w-4 text-warning" />} />
        <Tile label="Supply APY" value={fmtRate(supplyRate)} accent="text-success" />
        <Tile label="Borrow APY" value={fmtRate(borrowRate)} accent="text-primary-glow" />
      </div>

      <UtilizationBar value={utilNum} />
    </div>
  );
}

export function PositionCard() {
  const { address } = useAccount();
  const { data: stats } = useUserStats(address);
  if (!address) return null;
  if (!stats) return <Skeleton className="h-80 w-full rounded-3xl" />;

  const [collETH, collUSD, debt, , hf, maxBorrow] = stats;
  const hfInfo = fmtHealthFactor(hf);

  return (
    <div className="glass-strong gradient-border rounded-3xl p-6 shadow-card">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <DollarSign className="h-5 w-5 text-primary-glow" />
          <h3 className="font-display font-semibold text-lg">Your Position</h3>
        </div>
      </div>

      <div className="flex items-center gap-6">
        <HealthRing value={hfInfo.value} />
        <div className="flex-1 space-y-3">
          <Row label="Collateral" value={`${fmtETH(collETH, 4)} ETH`} sub={`$${(Number(formatUnits(collUSD, 6))).toLocaleString(undefined, { maximumFractionDigits: 2 })}`} />
          <Row label="Debt" value={`$${fmtUSD(debt)}`} sub="USDC" />
          <Row label="Max borrow" value={`$${fmtUSD(maxBorrow)}`} sub="available" />
        </div>
      </div>
    </div>
  );
}

function Tile({ label, value, icon, accent }: { label: string; value: string; icon?: React.ReactNode; accent?: string }) {
  return (
    <div className="rounded-2xl bg-secondary/30 border border-border/50 p-3">
      <div className="flex items-center justify-between">
        <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</div>
        {icon}
      </div>
      <div className={"font-mono text-lg font-semibold mt-1 " + (accent ?? "")}>{value}</div>
    </div>
  );
}

function Row({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="flex items-baseline justify-between border-b border-border/40 pb-2 last:border-0 last:pb-0">
      <span className="text-sm text-muted-foreground">{label}</span>
      <div className="text-right">
        <div className="font-mono font-semibold">{value}</div>
        {sub && <div className="text-[11px] text-muted-foreground font-mono">{sub}</div>}
      </div>
    </div>
  );
}
