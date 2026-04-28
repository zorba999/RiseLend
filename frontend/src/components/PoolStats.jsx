import { usePoolStats } from "../hooks/useLendingPool";
import { useEffect } from "react";

export default function PoolStats() {
  const { stats, refetch } = usePoolStats();

  useEffect(() => {
    const id = setInterval(refetch, 5000);
    return () => clearInterval(id);
  }, [refetch]);

  if (!stats) return (
    <div className="card">
      <h2>Pool Stats</h2>
      <p className="muted">Loading...</p>
    </div>
  );

  return (
    <div className="card">
      <h2>Pool Stats</h2>
      <div className="stats-grid">
        <StatItem label="ETH Price" value={`$${stats.ethPrice}`} highlight />
        <StatItem label="Total Liquidity" value={`$${Number(stats.totalLiquidity).toLocaleString()} USDC`} />
        <StatItem label="Total Borrowed" value={`$${Number(stats.totalBorrowed).toLocaleString()} USDC`} />
        <StatItem label="Utilization" value={`${stats.utilization}%`} color={getUtilColor(stats.utilization)} />
        <StatItem label="Borrow APY" value={`${stats.borrowRate}%`} color="red" />
        <StatItem label="Supply APY" value={`${stats.supplyRate}%`} color="green" />
      </div>
    </div>
  );
}

function StatItem({ label, value, highlight, color }) {
  return (
    <div className="stat-item">
      <span className="stat-label">{label}</span>
      <span className={`stat-value ${highlight ? "highlight" : ""}`} style={color ? { color: getColor(color) } : {}}>
        {value}
      </span>
    </div>
  );
}

function getUtilColor(util) {
  if (util < 60) return "green";
  if (util < 80) return "orange";
  return "red";
}

function getColor(c) {
  return c === "green" ? "#4ade80" : c === "red" ? "#f87171" : c === "orange" ? "#fb923c" : "inherit";
}
