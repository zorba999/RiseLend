import { useUserStats } from "../hooks/useLendingPool";
import { useEffect } from "react";

export default function UserPosition() {
  const { stats, refetch } = useUserStats();

  useEffect(() => {
    const id = setInterval(refetch, 5000);
    return () => clearInterval(id);
  }, [refetch]);

  if (!stats) return null;

  const hf = stats.healthFactor;
  const hfNum = hf === "∞" ? Infinity : parseFloat(hf);
  const hfColor = hfNum >= 2 ? "#4ade80" : hfNum >= 1.2 ? "#fb923c" : "#f87171";

  return (
    <div className="card">
      <h2>Your Position</h2>
      <div className="stats-grid">
        <StatItem label="Collateral (ETH)" value={`${Number(stats.collateralETH).toFixed(6)} ETH`} />
        <StatItem label="Collateral (USD)" value={`$${Number(stats.collateralUSD).toFixed(2)}`} />
        <StatItem label="Borrowed" value={`$${Number(stats.borrowBalance).toFixed(2)} USDC`} />
        <StatItem label="Max Borrow" value={`$${Number(stats.maxBorrow).toFixed(2)} USDC`} />
        <StatItem label="Lent" value={`$${Number(stats.liquidityBalance).toFixed(2)} USDC`} />
        <div className="stat-item">
          <span className="stat-label">Health Factor</span>
          <span className="stat-value" style={{ color: hfColor, fontWeight: "bold" }}>
            {hf}
            {hfNum < 1.2 && hf !== "∞" && <span className="warning-badge"> ⚠ DANGER</span>}
          </span>
        </div>
      </div>

      {/* Health bar */}
      {hf !== "∞" && (
        <div className="health-bar-wrap">
          <div
            className="health-bar"
            style={{
              width: `${Math.min(hfNum / 3 * 100, 100)}%`,
              background: hfColor,
            }}
          />
        </div>
      )}
    </div>
  );
}

function StatItem({ label, value }) {
  return (
    <div className="stat-item">
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
    </div>
  );
}
