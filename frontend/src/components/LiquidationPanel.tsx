import { useState } from "react";
import { isAddress } from "viem";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skull, Search, Loader2 } from "lucide-react";
import { useReadContract } from "wagmi";
import { CONTRACTS } from "@/lib/chain";
import { lendingPoolAbi } from "@/lib/abis";
import { fmtETH, fmtHealthFactor, fmtUSD } from "@/lib/format";
import { useTx } from "@/hooks/useTx";
import { toast } from "sonner";

export function LiquidationPanel() {
  const [addr, setAddr] = useState("");
  const [target, setTarget] = useState<`0x${string}` | undefined>();
  const { send, pending } = useTx();

  const valid = isAddress(addr);
  const { data: stats, isFetching } = useReadContract({
    address: CONTRACTS.lendingPool, abi: lendingPoolAbi, functionName: "getUserStats",
    args: target ? [target] : undefined,
    query: { enabled: !!target },
  });

  const hf = fmtHealthFactor(stats?.[4]);
  const liquidatable = stats && stats[4] < 10n ** 18n && stats[2] > 0n;

  const onCheck = () => {
    if (!valid) { toast.error("Invalid address"); return; }
    setTarget(addr as `0x${string}`);
  };

  const onLiquidate = async () => {
    if (!target) return;
    await send({
      address: CONTRACTS.lendingPool, abi: lendingPoolAbi, functionName: "liquidate",
      args: [target],
    }, "Liquidate");
  };

  return (
    <div className="glass rounded-3xl p-6 border border-border/60">
      <div className="flex items-center gap-2 mb-4">
        <Skull className="h-5 w-5 text-danger" />
        <h3 className="font-display font-semibold text-lg">Liquidation</h3>
      </div>

      <div className="space-y-3">
        <Label className="text-xs uppercase tracking-wider text-muted-foreground">Borrower address</Label>
        <div className="flex gap-2">
          <Input
            value={addr}
            onChange={(e) => setAddr(e.target.value)}
            placeholder="0x…"
            className="h-11 font-mono bg-secondary/40"
          />
          <Button onClick={onCheck} disabled={!valid || isFetching} variant="outline" className="h-11 border-primary/30">
            {isFetching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          </Button>
        </div>

        {stats && (
          <div className="grid grid-cols-3 gap-3 mt-3 animate-fade-in">
            <Stat label="Health" value={hf.text}
              tone={hf.tone === "danger" ? "text-danger" : hf.tone === "warn" ? "text-warning" : "text-success"} />
            <Stat label="Debt" value={`$${fmtUSD(stats[2])}`} />
            <Stat label="Coll." value={`${fmtETH(stats[0], 3)} ETH`} />
          </div>
        )}

        {stats && (
          <Button
            onClick={onLiquidate}
            disabled={!liquidatable || pending}
            className="w-full h-12 bg-danger/15 text-danger border border-danger/40 hover:bg-danger/25 disabled:opacity-40 font-semibold"
          >
            {pending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Skull className="h-4 w-4 mr-2" />}
            {liquidatable ? "Liquidate (5% bonus)" : "Not liquidatable"}
          </Button>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, tone = "text-foreground" }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-xl bg-secondary/40 px-3 py-2 border border-border/50">
      <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</div>
      <div className={"font-mono text-sm font-semibold mt-0.5 " + tone}>{value}</div>
    </div>
  );
}
