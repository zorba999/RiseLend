import { useState } from "react";
import { useLendingActions, useUserStats, usePoolStats } from "../hooks/useLendingPool";
import { useAccount } from "wagmi";

const TABS = ["Collateral", "Borrow", "Lend", "Faucet"];

export default function ActionPanel({ onSuccess }) {
  const [tab, setTab] = useState("Collateral");

  return (
    <div className="card">
      <div className="tabs">
        {TABS.map((t) => (
          <button
            key={t}
            className={`tab-btn ${tab === t ? "active" : ""}`}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="tab-content">
        {tab === "Collateral" && <CollateralTab onSuccess={onSuccess} />}
        {tab === "Borrow" && <BorrowTab onSuccess={onSuccess} />}
        {tab === "Lend" && <LendTab onSuccess={onSuccess} />}
        {tab === "Faucet" && <FaucetTab onSuccess={onSuccess} />}
      </div>
    </div>
  );
}

// ─── Collateral Tab ───────────────────────────────────────────
function CollateralTab({ onSuccess }) {
  const { depositCollateral, withdrawCollateral } = useLendingActions();
  const { stats: poolStats } = usePoolStats();
  const { stats: userStats } = useUserStats();

  const [depositVal, setDepositVal] = useState("");
  const [withdrawVal, setWithdrawVal] = useState("");
  const [loading, setLoading] = useState(null);
  const [error, setError] = useState("");

  // Preview: max borrow if user deposits X ETH on top of existing collateral
  const ethPrice = poolStats ? parseFloat(poolStats.ethPrice) : 0;
  const existingCollateralUSD = userStats ? parseFloat(userStats.collateralUSD) : 0;
  const existingDebt = userStats ? parseFloat(userStats.borrowBalance) : 0;

  const previewDepositUSD = depositVal ? parseFloat(depositVal) * ethPrice : 0;
  const totalCollateralUSD = existingCollateralUSD + previewDepositUSD;
  const previewMaxBorrow = Math.max(0, totalCollateralUSD * 0.75 - existingDebt);

  const handleDeposit = async () => {
    setError("");
    setLoading("deposit");
    try {
      await depositCollateral(depositVal);
      setDepositVal("");
      onSuccess?.();
    } catch (e) {
      setError(e.shortMessage || e.message || "Transaction failed");
    } finally {
      setLoading(null);
    }
  };

  const handleWithdraw = async () => {
    setError("");
    setLoading("withdraw");
    try {
      await withdrawCollateral(withdrawVal);
      setWithdrawVal("");
      onSuccess?.();
    } catch (e) {
      setError(e.shortMessage || e.message || "Transaction failed");
    } finally {
      setLoading(null);
    }
  };

  return (
    <div>
      <p className="tab-desc">Deposit ETH as collateral to unlock borrowing power (75% LTV).</p>

      {/* Deposit row */}
      <div className="action-row">
        <input
          type="number"
          placeholder="ETH amount (e.g. 0.01)"
          value={depositVal}
          onChange={(e) => setDepositVal(e.target.value)}
          className="input"
          min="0"
        />
        <button
          className="btn primary"
          onClick={handleDeposit}
          disabled={!!loading || !depositVal}
        >
          {loading === "deposit" ? "..." : "Deposit ETH"}
        </button>
      </div>

      {/* Preview borrow power */}
      {depositVal && parseFloat(depositVal) > 0 && ethPrice > 0 && (
        <div className="borrow-preview">
          <div className="preview-row">
            <span>Collateral value</span>
            <span>${previewDepositUSD.toLocaleString(undefined, { maximumFractionDigits: 2 })} USDC</span>
          </div>
          <div className="preview-row highlight-row">
            <span>Max you can borrow</span>
            <span className="preview-value">
              ${previewMaxBorrow.toLocaleString(undefined, { maximumFractionDigits: 2 })} USDC
            </span>
          </div>
          <div className="preview-row muted-row">
            <span>ETH price used</span>
            <span>${ethPrice.toLocaleString()}</span>
          </div>
        </div>
      )}

      {/* Withdraw row */}
      <div className="action-row" style={{ marginTop: 12 }}>
        <input
          type="number"
          placeholder="ETH amount to withdraw"
          value={withdrawVal}
          onChange={(e) => setWithdrawVal(e.target.value)}
          className="input"
          min="0"
        />
        <button
          className="btn secondary"
          onClick={handleWithdraw}
          disabled={!!loading || !withdrawVal}
        >
          {loading === "withdraw" ? "..." : "Withdraw ETH"}
        </button>
      </div>

      {error && <p className="error">{error}</p>}
    </div>
  );
}

// ─── Borrow Tab ───────────────────────────────────────────────
function BorrowTab({ onSuccess }) {
  const { borrow, repay } = useLendingActions();
  const { stats: userStats, refetch } = useUserStats();

  const [borrowVal, setBorrowVal] = useState("");
  const [repayVal, setRepayVal] = useState("");
  const [loading, setLoading] = useState(null);
  const [error, setError] = useState("");

  const maxBorrow = userStats ? parseFloat(userStats.maxBorrow) : 0;
  const currentDebt = userStats ? parseFloat(userStats.borrowBalance) : 0;
  const collateralUSD = userStats ? parseFloat(userStats.collateralUSD) : 0;

  // Health factor preview after borrow
  const borrowAmount = parseFloat(borrowVal) || 0;
  const newDebt = currentDebt + borrowAmount;
  const liquidationThreshold = collateralUSD * 0.80;
  const previewHF = newDebt > 0 ? liquidationThreshold / newDebt : Infinity;
  const hfColor = previewHF >= 2 ? "#4ade80" : previewHF >= 1.2 ? "#fb923c" : "#f87171";

  const handleBorrow = async () => {
    setError("");
    setLoading("borrow");
    try {
      await borrow(borrowVal);
      setBorrowVal("");
      refetch();
      onSuccess?.();
    } catch (e) {
      setError(e.shortMessage || e.message || "Transaction failed");
    } finally {
      setLoading(null);
    }
  };

  const handleRepay = async () => {
    setError("");
    setLoading("repay");
    try {
      await repay(repayVal);
      setRepayVal("");
      refetch();
      onSuccess?.();
    } catch (e) {
      setError(e.shortMessage || e.message || "Transaction failed");
    } finally {
      setLoading(null);
    }
  };

  return (
    <div>
      <p className="tab-desc">Borrow USDC against your ETH collateral. Liquidation at 80% LTV.</p>

      {/* Max borrow info bar */}
      <div className="borrow-limit-bar">
        <div className="limit-row">
          <span className="limit-label">Available to borrow</span>
          <span className="limit-value">
            ${maxBorrow.toLocaleString(undefined, { maximumFractionDigits: 2 })} USDC
          </span>
        </div>
        {currentDebt > 0 && (
          <div className="limit-row">
            <span className="limit-label">Current debt</span>
            <span className="limit-value debt-value">
              ${currentDebt.toLocaleString(undefined, { maximumFractionDigits: 2 })} USDC
            </span>
          </div>
        )}
        {/* Usage bar */}
        {collateralUSD > 0 && (
          <div className="usage-wrap">
            <div
              className="usage-fill"
              style={{
                width: `${Math.min((newDebt / (collateralUSD * 0.75)) * 100, 100)}%`,
                background: hfColor,
              }}
            />
          </div>
        )}
      </div>

      {/* Borrow input */}
      <div className="action-row">
        <input
          type="number"
          placeholder="USDC amount"
          value={borrowVal}
          onChange={(e) => setBorrowVal(e.target.value)}
          className="input"
          min="0"
          max={maxBorrow}
        />
        <button
          className="btn primary"
          onClick={handleBorrow}
          disabled={!!loading || !borrowVal || borrowAmount > maxBorrow || borrowAmount <= 0}
        >
          {loading === "borrow" ? "..." : "Borrow"}
        </button>
      </div>

      {/* MAX button */}
      {maxBorrow > 0 && (
        <button
          className="max-btn"
          onClick={() => setBorrowVal(maxBorrow.toFixed(2))}
        >
          Max: ${maxBorrow.toFixed(2)}
        </button>
      )}

      {/* Health factor preview */}
      {borrowVal && borrowAmount > 0 && collateralUSD > 0 && (
        <div className="borrow-preview" style={{ marginTop: 10 }}>
          <div className="preview-row">
            <span>Health factor after borrow</span>
            <span style={{ color: hfColor, fontWeight: 600 }}>
              {isFinite(previewHF) ? previewHF.toFixed(3) : "∞"}
              {previewHF < 1.1 && " ⚠ Risky!"}
            </span>
          </div>
          {borrowAmount > maxBorrow && (
            <p className="error" style={{ marginTop: 4 }}>
              Exceeds max borrow (${maxBorrow.toFixed(2)} USDC)
            </p>
          )}
        </div>
      )}

      {/* Repay */}
      <div className="action-row" style={{ marginTop: 12 }}>
        <input
          type="number"
          placeholder="USDC to repay"
          value={repayVal}
          onChange={(e) => setRepayVal(e.target.value)}
          className="input"
          min="0"
        />
        <button
          className="btn secondary"
          onClick={handleRepay}
          disabled={!!loading || !repayVal}
        >
          {loading === "repay" ? "..." : "Repay"}
        </button>
      </div>

      {currentDebt > 0 && (
        <button
          className="max-btn"
          onClick={() => setRepayVal(currentDebt.toFixed(6))}
        >
          Repay all: ${currentDebt.toFixed(2)}
        </button>
      )}

      {error && <p className="error">{error}</p>}
    </div>
  );
}

// ─── Lend Tab ─────────────────────────────────────────────────
function LendTab({ onSuccess }) {
  const { depositLiquidity, withdrawLiquidity } = useLendingActions();
  const [loading, setLoading] = useState(null);
  const [error, setError] = useState("");
  const [inputs, setInputs] = useState({});

  const handle = async (key, fn) => {
    setError("");
    setLoading(key);
    try {
      await fn(inputs[key]);
      setInputs((p) => ({ ...p, [key]: "" }));
      onSuccess?.();
    } catch (e) {
      setError(e.shortMessage || e.message || "Transaction failed");
    } finally {
      setLoading(null);
    }
  };

  return (
    <div>
      <p className="tab-desc">Lend USDC to the pool and earn interest from borrowers.</p>
      <div className="action-row">
        <input
          type="number"
          placeholder="USDC amount"
          value={inputs.lendDeposit || ""}
          onChange={(e) => setInputs((p) => ({ ...p, lendDeposit: e.target.value }))}
          className="input"
        />
        <button
          className="btn primary"
          onClick={() => handle("lendDeposit", depositLiquidity)}
          disabled={!!loading || !inputs.lendDeposit}
        >
          {loading === "lendDeposit" ? "..." : "Deposit USDC"}
        </button>
      </div>
      <div className="action-row" style={{ marginTop: 10 }}>
        <input
          type="number"
          placeholder="Share amount"
          value={inputs.lendWithdraw || ""}
          onChange={(e) => setInputs((p) => ({ ...p, lendWithdraw: e.target.value }))}
          className="input"
        />
        <button
          className="btn secondary"
          onClick={() => handle("lendWithdraw", withdrawLiquidity)}
          disabled={!!loading || !inputs.lendWithdraw}
        >
          {loading === "lendWithdraw" ? "..." : "Withdraw"}
        </button>
      </div>
      {error && <p className="error">{error}</p>}
    </div>
  );
}

// ─── Faucet Tab ───────────────────────────────────────────────
function FaucetTab({ onSuccess }) {
  const { faucetUSDC } = useLendingActions();
  const { address } = useAccount();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [amount, setAmount] = useState("1000");

  const handleMint = async () => {
    setError("");
    setLoading(true);
    try {
      await faucetUSDC(amount, address);
      onSuccess?.();
    } catch (e) {
      setError(e.shortMessage || e.message || "Failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <p className="tab-desc">Get free testnet USDC to try the protocol.</p>
      <div className="action-row">
        <input
          type="number"
          className="input"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="USDC amount"
        />
        <button className="btn primary" onClick={handleMint} disabled={loading}>
          {loading ? "Minting..." : "Get USDC"}
        </button>
      </div>
      {error && <p className="error">{error}</p>}
    </div>
  );
}
