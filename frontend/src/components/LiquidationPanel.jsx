import { useState } from "react";
import { useLendingActions } from "../hooks/useLendingPool";
import { useReadContract } from "wagmi";
import { isAddress } from "viem";
import addresses from "../contracts/addresses.json";
import LendingPoolABI from "../contracts/LendingPool.json";

export default function LiquidationPanel({ onSuccess }) {
  const [target, setTarget] = useState("");
  const [checked, setChecked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const { liquidate } = useLendingActions();

  const { data: healthData, refetch: checkHealth } = useReadContract({
    address: addresses.LendingPool,
    abi: LendingPoolABI.abi,
    functionName: "getHealthFactor",
    args: [target],
    query: { enabled: false },
  });

  const { data: userStats, refetch: checkStats } = useReadContract({
    address: addresses.LendingPool,
    abi: LendingPoolABI.abi,
    functionName: "getUserStats",
    args: [target],
    query: { enabled: false },
  });

  const handleCheck = async () => {
    if (!isAddress(target)) {
      setError("Invalid address");
      return;
    }
    setError("");
    await checkHealth();
    await checkStats();
    setChecked(true);
  };

  const handleLiquidate = async () => {
    setError("");
    setLoading(true);
    try {
      await liquidate(target);
      onSuccess?.();
      setChecked(false);
      setTarget("");
    } catch (e) {
      setError(e.shortMessage || e.message || "Liquidation failed");
    } finally {
      setLoading(false);
    }
  };

  const hf = healthData
    ? healthData === BigInt("0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff")
      ? Infinity
      : Number(healthData) / 1e18
    : null;

  const isLiquidatable = hf !== null && hf < 1;

  return (
    <div className="card">
      <h2>Liquidation</h2>
      <p className="tab-desc">
        Liquidate undercollateralized positions (Health Factor &lt; 1.0).
        You earn a <strong>5% bonus</strong> on seized collateral.
      </p>

      <div className="action-row">
        <input
          className="input"
          placeholder="Borrower address (0x...)"
          value={target}
          onChange={(e) => { setTarget(e.target.value); setChecked(false); }}
        />
        <button className="btn secondary" onClick={handleCheck}>
          Check
        </button>
      </div>

      {checked && hf !== null && (
        <div className={`health-check ${isLiquidatable ? "danger" : "safe"}`}>
          <div className="hc-row">
            <span>Health Factor</span>
            <span style={{ color: isLiquidatable ? "#f87171" : "#4ade80", fontWeight: "bold" }}>
              {isFinite(hf) ? hf.toFixed(4) : "∞"}
            </span>
          </div>
          {userStats && (
            <>
              <div className="hc-row">
                <span>Collateral</span>
                <span>{(Number(userStats[0]) / 1e18).toFixed(6)} ETH</span>
              </div>
              <div className="hc-row">
                <span>Debt</span>
                <span>{(Number(userStats[2]) / 1e6).toFixed(2)} USDC</span>
              </div>
            </>
          )}

          {isLiquidatable ? (
            <button
              className="btn danger full-width"
              onClick={handleLiquidate}
              disabled={loading}
            >
              {loading ? "Liquidating..." : "⚡ Liquidate"}
            </button>
          ) : (
            <p className="safe-msg">Position is healthy — cannot liquidate.</p>
          )}
        </div>
      )}

      {error && <p className="error">{error}</p>}
    </div>
  );
}
