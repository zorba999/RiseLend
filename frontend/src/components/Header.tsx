import { useEthPrice } from "@/hooks/useProtocol";
import { ConnectButton } from "./ConnectButton";
import { AnimatedNumber } from "./AnimatedNumber";
import { Zap } from "lucide-react";

export function Header() {
  const { data: price } = useEthPrice();
  const eth = price ? Number(price) / 1e8 : 0;
  return (
    <header className="sticky top-0 z-30 backdrop-blur-xl bg-background/60 border-b border-border/40">
      <div className="container flex items-center justify-between h-16">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-gradient-primary grid place-items-center shadow-glow-sm">
            <Zap className="h-4 w-4 text-primary-foreground" />
          </div>
          <span className="font-display font-bold text-lg tracking-tight">RiseLend</span>
          <span className="hidden sm:inline-block text-[10px] uppercase tracking-widest text-muted-foreground border border-border/60 rounded-full px-2 py-0.5 ml-2">
            Testnet
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden md:flex items-center gap-2 glass rounded-full px-3 py-1.5">
            <span className="text-[10px] uppercase tracking-widest text-muted-foreground">ETH</span>
            <span className="font-mono text-sm font-semibold text-gradient">
              <AnimatedNumber value={eth} prefix="$" />
            </span>
            <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
          </div>
          <ConnectButton />
        </div>
      </div>
    </header>
  );
}
