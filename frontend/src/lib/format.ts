import { formatUnits } from "viem";

export const MAX_UINT256 = (1n << 256n) - 1n;

export function fmtUSD(value: bigint | undefined, decimals = 6, digits = 2) {
  if (value === undefined) return "—";
  const n = Number(formatUnits(value, decimals));
  return n.toLocaleString(undefined, { maximumFractionDigits: digits, minimumFractionDigits: digits });
}

export function fmtETH(value: bigint | undefined, digits = 4) {
  if (value === undefined) return "—";
  const n = Number(formatUnits(value, 18));
  return n.toLocaleString(undefined, { maximumFractionDigits: digits });
}

export function fmtPct(bps: bigint | undefined, scale: bigint = 10000n, digits = 2) {
  if (bps === undefined) return "—";
  const n = Number(bps) / Number(scale) * 100;
  return n.toFixed(digits) + "%";
}

// rate from contract is per-second 1e18-scaled APR; convert to APY-ish percent
export function fmtRate(rate: bigint | undefined) {
  if (rate === undefined) return "—";
  // assume rate is APR in 1e18 (e.g. 5% = 5e16). Display directly as percent.
  const pct = Number(formatUnits(rate, 16));
  return pct.toFixed(2) + "%";
}

export function fmtPriceFromOracle(answer: bigint | undefined) {
  if (answer === undefined) return "—";
  return (Number(answer) / 1e8).toLocaleString(undefined, { maximumFractionDigits: 2, minimumFractionDigits: 2 });
}

export function fmtHealthFactor(hf: bigint | undefined): { text: string; value: number; tone: "infinite" | "safe" | "warn" | "danger" } {
  if (hf === undefined) return { text: "—", value: 0, tone: "safe" };
  if (hf >= MAX_UINT256 / 2n) return { text: "∞", value: 999, tone: "infinite" };
  const n = Number(formatUnits(hf, 18));
  let tone: "safe" | "warn" | "danger" = "safe";
  if (n < 1.2) tone = "danger";
  else if (n < 2) tone = "warn";
  return { text: n.toFixed(2), value: n, tone };
}

export function shortAddr(addr?: string) {
  if (!addr) return "";
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}
