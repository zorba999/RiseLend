import { useChainId, useSwitchChain } from "wagmi";
import { riseTestnet } from "@/lib/chain";
import { Button } from "@/components/ui/button";
import { AlertTriangle } from "lucide-react";

export function WrongNetworkOverlay() {
  const chainId = useChainId();
  const { switchChainAsync, isPending } = useSwitchChain();

  if (chainId === riseTestnet.id) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-background/80 backdrop-blur-md animate-fade-in">
      <div className="glass-strong gradient-border rounded-3xl p-8 max-w-md text-center shadow-glow">
        <div className="mx-auto h-14 w-14 rounded-full bg-warning/15 grid place-items-center mb-4">
          <AlertTriangle className="h-7 w-7 text-warning" />
        </div>
        <h2 className="text-2xl font-display font-bold mb-2">Wrong Network</h2>
        <p className="text-muted-foreground mb-6">
          RiseLend runs on the Rise Testnet. Switch networks to continue.
        </p>
        <Button
          size="lg"
          className="bg-gradient-primary shadow-glow w-full"
          disabled={isPending}
          onClick={() => switchChainAsync({ chainId: riseTestnet.id })}
        >
          {isPending ? "Switching…" : "Switch to Rise Testnet"}
        </Button>
      </div>
    </div>
  );
}
