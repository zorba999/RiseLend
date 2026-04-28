import { ConnectButton } from "./ConnectButton";
import { Zap, Shield, TrendingUp } from "lucide-react";

export function Hero() {
  return (
    <section className="relative min-h-[calc(100vh-4rem)] grid place-items-center overflow-hidden">
      {/* Animated grid */}
      <div className="absolute inset-0 grid-bg pointer-events-none" />
      {/* Floating orbs */}
      <div className="absolute -top-20 left-1/4 h-72 w-72 rounded-full bg-primary/30 blur-3xl animate-float" />
      <div className="absolute bottom-10 right-1/4 h-80 w-80 rounded-full bg-accent/20 blur-3xl animate-float" style={{ animationDelay: "2s" }} />
      <div className="absolute top-40 right-10 h-60 w-60 rounded-full bg-blue-500/20 blur-3xl animate-float" style={{ animationDelay: "4s" }} />

      <div className="relative z-10 container text-center max-w-3xl py-20">
        <div className="inline-flex items-center gap-2 glass rounded-full px-4 py-1.5 mb-8 animate-fade-in">
          <span className="h-2 w-2 rounded-full bg-success animate-pulse" />
          <span className="text-xs uppercase tracking-widest text-muted-foreground">Live on Rise Testnet · 1ms latency</span>
        </div>

        <h1 className="font-display font-bold text-7xl sm:text-8xl md:text-9xl tracking-tight mb-6 animate-slide-up">
          <span className="text-gradient text-glow">Rise</span>
          <span className="text-foreground">Lend</span>
        </h1>

        <p className="text-lg sm:text-xl text-muted-foreground mb-10 max-w-xl mx-auto animate-slide-up" style={{ animationDelay: "0.1s" }}>
          Borrow at the speed of light — a futuristic money market powered by Rise Chain.
        </p>

        <div className="flex items-center justify-center gap-3 animate-slide-up" style={{ animationDelay: "0.2s" }}>
          <ConnectButton size="lg" className="h-14 px-8 text-base" />
        </div>

        <div className="mt-20 grid grid-cols-1 sm:grid-cols-3 gap-4 animate-fade-in" style={{ animationDelay: "0.4s" }}>
          <Feature icon={<Zap className="h-5 w-5" />} title="1ms latency" desc="Near-instant settlement on Rise Chain" />
          <Feature icon={<Shield className="h-5 w-5" />} title="75% LTV" desc="Borrow USDC against your ETH safely" />
          <Feature icon={<TrendingUp className="h-5 w-5" />} title="Earn yield" desc="Supply USDC and earn passive income" />
        </div>
      </div>
    </section>
  );
}

function Feature({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="glass rounded-2xl p-5 text-left">
      <div className="h-10 w-10 rounded-xl bg-primary/15 text-primary-glow grid place-items-center mb-3">{icon}</div>
      <div className="font-display font-semibold mb-1">{title}</div>
      <div className="text-sm text-muted-foreground">{desc}</div>
    </div>
  );
}
