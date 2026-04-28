import { useMemo, useState } from "react";
import { useAccount } from "wagmi";
import { formatUnits, parseEther, parseUnits } from "viem";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ArrowDownToLine, ArrowUpFromLine, Coins, Droplets, Loader2 } from "lucide-react";
import { CONTRACTS } from "@/lib/chain";
import { lendingPoolAbi, erc20Abi } from "@/lib/abis";
import { useTx } from "@/hooks/useTx";
import { fmtETH, fmtUSD, fmtHealthFactor } from "@/lib/format";
import { useUserStats, useEthPrice, useUsdcBalanceAndAllowance } from "@/hooks/useProtocol";
import { Skeleton } from "@/components/ui/skeleton";

function NumInput({ value, onChange, placeholder, suffix, onMax, disabled }: {
  value: string; onChange: (v: string) => void; placeholder?: string; suffix?: string; onMax?: () => void; disabled?: boolean;
}) {
  return (
    <div className="relative">
      <Input
        inputMode="decimal"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value.replace(/[^0-9.]/g, ""))}
        placeholder={placeholder}
        className="h-14 pr-24 text-lg font-mono bg-secondary/40 border-border/60 focus-visible:ring-primary"
      />
      <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
        {onMax && (
          <Button type="button" size="sm" variant="ghost" onClick={onMax} className="h-8 px-2 text-xs text-primary hover:bg-primary/10">MAX</Button>
        )}
        {suffix && <span className="text-sm text-muted-foreground pr-2 font-mono">{suffix}</span>}
      </div>
    </div>
  );
}

export function ActionPanel() {
  const { address } = useAccount();
  const { data: userStats } = useUserStats(address);
  const { data: ethPriceRaw } = useEthPrice();
  const { data: usdcData } = useUsdcBalanceAndAllowance(address);
  const { send, pending } = useTx();

  const ethPriceUSD = ethPriceRaw ? Number(ethPriceRaw) / 1e8 : 0;

  const collateralETH = userStats?.[0] ?? 0n;
  const debt = userStats?.[2] ?? 0n;
  const liquidity = userStats?.[3] ?? 0n;
  const maxBorrow = userStats?.[5] ?? 0n;
  const collateralUSD = userStats?.[1] ?? 0n;

  const usdcBalance = usdcData?.[0]?.result as bigint | undefined;
  const allowance = usdcData?.[1]?.result as bigint | undefined;

  // ----- Inputs
  const [depColl, setDepColl] = useState("");
  const [wdColl, setWdColl] = useState("");
  const [borrow, setBorrow] = useState("");
  const [repayAmt, setRepayAmt] = useState("");
  const [lendAmt, setLendAmt] = useState("");
  const [wdLend, setWdLend] = useState("");
  const [faucetAmt, setFaucetAmt] = useState("1000");

  const previewBorrowableUSD = useMemo(() => {
    const ethNum = Number(depColl || 0);
    if (!ethNum || !ethPriceUSD) return 0;
    const newCollateralUsd = Number(formatUnits(collateralUSD, 6)) + ethNum * ethPriceUSD;
    return newCollateralUsd * 0.75 - Number(formatUnits(debt, 6));
  }, [depColl, ethPriceUSD, collateralUSD, debt]);

  const previewHF = useMemo(() => {
    const borrowNum = Number(borrow || 0);
    if (!borrowNum) return null;
    const newDebt = Number(formatUnits(debt, 6)) + borrowNum;
    if (newDebt <= 0) return { value: 999, tone: "infinite" as const };
    const liqValue = Number(formatUnits(collateralUSD, 6)) * 0.8;
    const v = liqValue / newDebt;
    let tone: "safe" | "warn" | "danger" = "safe";
    if (v < 1.2) tone = "danger";
    else if (v < 2) tone = "warn";
    return { value: v, tone };
  }, [borrow, debt, collateralUSD]);

  const overMax = useMemo(() => {
    const v = Number(borrow || 0);
    if (!v) return false;
    return parseUnits(borrow as `${number}`, 6) > maxBorrow;
  }, [borrow, maxBorrow]);

  // ----- Actions
  const doDepositCollateral = async () => {
    if (!depColl) return;
    await send({
      address: CONTRACTS.lendingPool, abi: lendingPoolAbi, functionName: "depositCollateral",
      value: parseEther(depColl),
    }, "Deposit collateral");
    setDepColl("");
  };
  const doWithdrawCollateral = async () => {
    if (!wdColl) return;
    await send({
      address: CONTRACTS.lendingPool, abi: lendingPoolAbi, functionName: "withdrawCollateral",
      args: [parseEther(wdColl)],
    }, "Withdraw collateral");
    setWdColl("");
  };
  const doBorrow = async () => {
    if (!borrow) return;
    await send({
      address: CONTRACTS.lendingPool, abi: lendingPoolAbi, functionName: "borrow",
      args: [parseUnits(borrow as `${number}`, 6)],
    }, "Borrow");
    setBorrow("");
  };
  const ensureAllowance = async (amount: bigint) => {
    if ((allowance ?? 0n) >= amount) return;
    await send({
      address: CONTRACTS.usdc, abi: erc20Abi, functionName: "approve",
      args: [CONTRACTS.lendingPool, (1n << 255n)],
    }, "Approve USDC");
  };
  const doRepay = async (full = false) => {
    const amt = full ? debt : (repayAmt ? parseUnits(repayAmt as `${number}`, 6) : 0n);
    if (!amt) return;
    await ensureAllowance(amt);
    await send({
      address: CONTRACTS.lendingPool, abi: lendingPoolAbi, functionName: "repay",
      args: [amt],
    }, "Repay");
    setRepayAmt("");
  };
  const doLend = async () => {
    if (!lendAmt) return;
    const amt = parseUnits(lendAmt as `${number}`, 6);
    await ensureAllowance(amt);
    await send({
      address: CONTRACTS.lendingPool, abi: lendingPoolAbi, functionName: "depositLiquidity",
      args: [amt],
    }, "Lend USDC");
    setLendAmt("");
  };
  const doWithdrawLend = async () => {
    if (!wdLend) return;
    await send({
      address: CONTRACTS.lendingPool, abi: lendingPoolAbi, functionName: "withdrawLiquidity",
      args: [parseUnits(wdLend as `${number}`, 6)],
    }, "Withdraw liquidity");
    setWdLend("");
  };
  const doFaucet = async () => {
    if (!faucetAmt || !address) return;
    await send({
      address: CONTRACTS.usdc, abi: erc20Abi, functionName: "faucet",
      args: [address, parseUnits(faucetAmt as `${number}`, 6)],
    }, "Faucet");
  };

  if (!userStats) {
    return (
      <div className="glass-strong gradient-border rounded-3xl p-6 space-y-4">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    );
  }

  return (
    <div className="glass-strong gradient-border rounded-3xl p-6 shadow-card">
      <Tabs defaultValue="collateral" className="w-full">
        <TabsList className="grid grid-cols-4 w-full bg-secondary/40 h-12 p-1 rounded-xl">
          <TabsTrigger value="collateral" className="data-[state=active]:bg-gradient-primary data-[state=active]:text-primary-foreground rounded-lg gap-1.5"><Coins className="h-4 w-4" />Collateral</TabsTrigger>
          <TabsTrigger value="borrow" className="data-[state=active]:bg-gradient-primary data-[state=active]:text-primary-foreground rounded-lg gap-1.5"><ArrowDownToLine className="h-4 w-4" />Borrow</TabsTrigger>
          <TabsTrigger value="lend" className="data-[state=active]:bg-gradient-primary data-[state=active]:text-primary-foreground rounded-lg gap-1.5"><ArrowUpFromLine className="h-4 w-4" />Lend</TabsTrigger>
          <TabsTrigger value="faucet" className="data-[state=active]:bg-gradient-primary data-[state=active]:text-primary-foreground rounded-lg gap-1.5"><Droplets className="h-4 w-4" />Faucet</TabsTrigger>
        </TabsList>

        {/* COLLATERAL */}
        <TabsContent value="collateral" className="space-y-5 mt-6 animate-fade-in">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Deposit ETH</Label>
              <span className="text-xs text-muted-foreground">Current: {fmtETH(collateralETH)} ETH</span>
            </div>
            <NumInput value={depColl} onChange={setDepColl} placeholder="0.0" suffix="ETH" />
            {Number(depColl) > 0 && (
              <div className="text-sm text-muted-foreground rounded-lg bg-primary/5 border border-primary/20 px-3 py-2 animate-fade-in">
                With <span className="text-foreground font-mono">{depColl} ETH</span> you can borrow up to{" "}
                <span className="text-primary-glow font-mono">${previewBorrowableUSD.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span> USDC
              </div>
            )}
            <Button onClick={doDepositCollateral} disabled={pending || !depColl} className="w-full h-12 bg-gradient-primary shadow-glow-sm font-semibold">
              {pending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null} Deposit Collateral
            </Button>
          </div>

          <div className="h-px bg-border/60" />

          <div className="space-y-2">
            <Label>Withdraw ETH</Label>
            <NumInput
              value={wdColl} onChange={setWdColl} placeholder="0.0" suffix="ETH"
              onMax={() => setWdColl(formatUnits(collateralETH, 18))}
            />
            <Button onClick={doWithdrawCollateral} variant="outline" disabled={pending || !wdColl || collateralETH === 0n} className="w-full h-12 border-primary/30 hover:bg-primary/10">
              Withdraw
            </Button>
          </div>
        </TabsContent>

        {/* BORROW */}
        <TabsContent value="borrow" className="space-y-5 mt-6 animate-fade-in">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Borrow USDC</Label>
              <span className="text-xs text-muted-foreground">Max: ${fmtUSD(maxBorrow)}</span>
            </div>
            <NumInput
              value={borrow} onChange={setBorrow} placeholder="0.0" suffix="USDC"
              onMax={() => setBorrow(formatUnits(maxBorrow, 6))}
            />
            <div className="h-2 rounded-full bg-secondary/60 overflow-hidden">
              <div
                className="h-full bg-gradient-primary rounded-full transition-all"
                style={{ width: `${Math.min(100, (Number(borrow || 0) / Math.max(0.0001, Number(formatUnits(maxBorrow, 6)))) * 100)}%` }}
              />
            </div>

            {previewHF && (
              <div className="rounded-lg bg-secondary/30 border border-border/60 px-3 py-2 flex items-center justify-between animate-fade-in">
                <span className="text-sm text-muted-foreground">Health factor after</span>
                <span className={
                  "font-mono text-lg font-semibold " +
                  (previewHF.tone === "danger" ? "text-danger" : previewHF.tone === "warn" ? "text-warning" : "text-success")
                }>
                  {previewHF.value >= 100 ? "∞" : previewHF.value.toFixed(2)}
                </span>
              </div>
            )}

            <Tooltip>
              <TooltipTrigger asChild>
                <span className="block">
                  <Button onClick={doBorrow} disabled={pending || !borrow || overMax || maxBorrow === 0n}
                    className="w-full h-12 bg-gradient-primary shadow-glow-sm font-semibold disabled:opacity-40">
                    {pending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
                    {overMax ? "Exceeds max borrow" : "Borrow USDC"}
                  </Button>
                </span>
              </TooltipTrigger>
              {overMax && <TooltipContent>Amount exceeds your borrowing capacity. Add collateral or borrow less.</TooltipContent>}
            </Tooltip>
          </div>

          <div className="h-px bg-border/60" />

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Repay USDC</Label>
              <span className="text-xs text-muted-foreground">Debt: ${fmtUSD(debt)}</span>
            </div>
            <NumInput
              value={repayAmt} onChange={setRepayAmt} placeholder="0.0" suffix="USDC"
              onMax={() => setRepayAmt(formatUnits(debt, 6))}
            />
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={() => doRepay(false)} variant="outline" disabled={pending || !repayAmt || debt === 0n} className="h-12 border-primary/30 hover:bg-primary/10">Repay</Button>
              <Button onClick={() => doRepay(true)} disabled={pending || debt === 0n} className="h-12 bg-success/20 text-success border border-success/40 hover:bg-success/30">
                Repay All
              </Button>
            </div>
          </div>
        </TabsContent>

        {/* LEND */}
        <TabsContent value="lend" className="space-y-5 mt-6 animate-fade-in">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Deposit USDC liquidity</Label>
              <span className="text-xs text-muted-foreground">Wallet: ${fmtUSD(usdcBalance)}</span>
            </div>
            <NumInput
              value={lendAmt} onChange={setLendAmt} placeholder="0.0" suffix="USDC"
              onMax={() => usdcBalance && setLendAmt(formatUnits(usdcBalance, 6))}
            />
            <Button onClick={doLend} disabled={pending || !lendAmt} className="w-full h-12 bg-gradient-primary shadow-glow-sm font-semibold">
              {pending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null} Lend USDC
            </Button>
          </div>

          <div className="h-px bg-border/60" />

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Withdraw liquidity</Label>
              <span className="text-xs text-muted-foreground">Supplied: ${fmtUSD(liquidity)}</span>
            </div>
            <NumInput
              value={wdLend} onChange={setWdLend} placeholder="0.0" suffix="USDC"
              onMax={() => setWdLend(formatUnits(liquidity, 6))}
            />
            <Button onClick={doWithdrawLend} variant="outline" disabled={pending || !wdLend || liquidity === 0n} className="w-full h-12 border-primary/30 hover:bg-primary/10">
              Withdraw
            </Button>
          </div>
        </TabsContent>

        {/* FAUCET */}
        <TabsContent value="faucet" className="space-y-5 mt-6 animate-fade-in">
          <div className="rounded-xl bg-primary/5 border border-primary/20 p-4">
            <p className="text-sm text-muted-foreground">
              Mint free testnet USDC to play with. Default: <span className="text-foreground font-mono">1,000 USDC</span>.
            </p>
          </div>
          <NumInput value={faucetAmt} onChange={setFaucetAmt} suffix="USDC" />
          <Button onClick={doFaucet} disabled={pending || !faucetAmt} className="w-full h-12 bg-gradient-primary shadow-glow-sm font-semibold">
            {pending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Droplets className="h-4 w-4 mr-2" />}
            Claim USDC
          </Button>
        </TabsContent>
      </Tabs>
    </div>
  );
}
