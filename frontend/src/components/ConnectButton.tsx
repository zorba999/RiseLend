import { useAccount, useChainId, useConnect, useDisconnect, useSwitchChain } from "wagmi";
import { Button } from "@/components/ui/button";
import { riseTestnet } from "@/lib/chain";
import { shortAddr } from "@/lib/format";
import { Wallet, LogOut, Zap } from "lucide-react";
import { toast } from "sonner";

async function addRiseChain() {
  const eth = (window as any).ethereum;
  if (!eth) return;
  try {
    await eth.request({
      method: "wallet_addEthereumChain",
      params: [
        {
          chainId: "0x" + riseTestnet.id.toString(16),
          chainName: riseTestnet.name,
          nativeCurrency: riseTestnet.nativeCurrency,
          rpcUrls: riseTestnet.rpcUrls.default.http,
          blockExplorerUrls: [riseTestnet.blockExplorers.default.url],
        },
      ],
    });
  } catch (e: any) {
    if (e?.code !== 4001) console.warn(e);
  }
}

export function ConnectButton({ size = "default", className }: { size?: "default" | "lg"; className?: string }) {
  const { address, isConnected } = useAccount();
  const { connectors, connectAsync, isPending } = useConnect();
  const { disconnect } = useDisconnect();
  const chainId = useChainId();
  const { switchChainAsync } = useSwitchChain();

  const onConnect = async () => {
    const injected = connectors.find((c) => c.id === "injected") ?? connectors[0];
    if (!injected) {
      toast.error("No wallet detected. Install MetaMask.");
      return;
    }
    try {
      await addRiseChain();
      await connectAsync({ connector: injected, chainId: riseTestnet.id });
      if (chainId !== riseTestnet.id) {
        try { await switchChainAsync({ chainId: riseTestnet.id }); } catch { /* ignore */ }
      }
      toast.success("Wallet connected");
    } catch (e: any) {
      toast.error(e?.shortMessage ?? e?.message ?? "Connection failed");
    }
  };

  if (isConnected && address) {
    return (
      <div className={"flex items-center gap-2 " + (className ?? "")}>
        <div className="glass rounded-full px-4 py-2 flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-success shadow-[0_0_8px_hsl(var(--success))]" />
          <span className="font-mono text-sm">{shortAddr(address)}</span>
        </div>
        <Button variant="ghost" size="icon" onClick={() => disconnect()} title="Disconnect">
          <LogOut className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  return (
    <Button
      onClick={onConnect}
      disabled={isPending}
      size={size}
      className={"gradient-border bg-gradient-primary text-primary-foreground font-display font-semibold shadow-glow hover:shadow-glow-sm hover:opacity-95 transition-all " + (className ?? "")}
    >
      {isPending ? <Zap className="h-4 w-4 mr-2 animate-pulse" /> : <Wallet className="h-4 w-4 mr-2" />}
      {isPending ? "Connecting…" : "Connect Wallet"}
    </Button>
  );
}
