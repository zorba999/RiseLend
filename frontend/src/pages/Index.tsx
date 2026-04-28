import { useAccount } from "wagmi";
import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { WrongNetworkOverlay } from "@/components/WrongNetworkOverlay";
import { PoolStatsCard, PositionCard } from "@/components/StatsCards";
import { ActionPanel } from "@/components/ActionPanel";
import { LiquidationPanel } from "@/components/LiquidationPanel";

const Index = () => {
  const { isConnected } = useAccount();

  return (
    <div className="min-h-screen relative">
      <Header />
      {isConnected && <WrongNetworkOverlay />}

      {!isConnected ? (
        <Hero />
      ) : (
        <main className="container py-10 animate-fade-in">
          <div className="mb-8">
            <h1 className="font-display font-bold text-3xl md:text-4xl tracking-tight">Dashboard</h1>
            <p className="text-muted-foreground mt-1">Manage collateral, borrow USDC and earn yield on Rise.</p>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="space-y-6">
              <PoolStatsCard />
              <PositionCard />
              <LiquidationPanel />
            </div>
            <div>
              <div className="lg:sticky lg:top-24">
                <ActionPanel />
              </div>
            </div>
          </div>

          <footer className="mt-16 text-center text-xs text-muted-foreground">
            <p>RiseLend · Rise Chain Testnet · Demo protocol — testnet funds only</p>
          </footer>
        </main>
      )}
    </div>
  );
};

export default Index;
