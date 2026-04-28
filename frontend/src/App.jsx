import { WagmiProvider, useAccount, useConnect, useDisconnect, useBalance, useSwitchChain } from "wagmi";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { wagmiConfig, riseTestnet } from "./config";
import PoolStats from "./components/PoolStats";
import UserPosition from "./components/UserPosition";
import ActionPanel from "./components/ActionPanel";
import LiquidationPanel from "./components/LiquidationPanel";
import { useState } from "react";
import "./App.css";

const queryClient = new QueryClient();

export default function App() {
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <Inner />
      </QueryClientProvider>
    </WagmiProvider>
  );
}

function Inner() {
  const { address, isConnected, chain } = useAccount();
  const { connect, connectors } = useConnect();
  const { disconnect } = useDisconnect();
  const { data: balance } = useBalance({ address });
  const { switchChain, isPending: isSwitching } = useSwitchChain();
  const [tick, setTick] = useState(0);

  const wrongNetwork = isConnected && chain?.id !== riseTestnet.id;
  const refresh = () => setTick((t) => t + 1);

  // Connect then immediately switch/add Rise Testnet
  const handleConnect = async () => {
    connect(
      { connector: connectors[0] },
      {
        onSuccess() {
          switchChain({ chainId: riseTestnet.id });
        },
      }
    );
  };

  return (
    <div className="app">
      <header className="header">
        <div className="logo">
          <span className="logo-icon">⚡</span>
          <span>Rise Lend</span>
        </div>
        <div className="header-right">
          {isConnected ? (
            <>
              <span className="address-badge">
                {address.slice(0, 6)}...{address.slice(-4)}
                {balance && <> · {Number(balance.formatted).toFixed(4)} ETH</>}
              </span>
              {wrongNetwork && (
                <button
                  className="btn warning small"
                  onClick={() => switchChain({ chainId: riseTestnet.id })}
                  disabled={isSwitching}
                >
                  {isSwitching ? "Switching..." : "Switch to Rise"}
                </button>
              )}
              <button className="btn secondary small" onClick={() => disconnect()}>
                Disconnect
              </button>
            </>
          ) : (
            <button className="btn primary" onClick={handleConnect}>
              Connect Wallet
            </button>
          )}
        </div>
      </header>

      {wrongNetwork && (
        <div className="network-banner">
          Wrong network detected —{" "}
          <button
            className="banner-link-btn"
            onClick={() => switchChain({ chainId: riseTestnet.id })}
            disabled={isSwitching}
          >
            {isSwitching ? "Adding network..." : "Click here to add & switch to RISE Testnet"}
          </button>
        </div>
      )}

      {!isConnected ? (
        <div className="connect-prompt">
          <div className="connect-card">
            <div className="connect-icon">⚡</div>
            <h1>Rise Lend</h1>
            <p>Decentralized lending powered by Rise Chain — real-time liquidations, 1ms latency</p>
            <button className="btn primary large" onClick={handleConnect}>
              Connect Wallet
            </button>
            <p className="connect-hint">Rise Testnet will be added to your wallet automatically</p>
          </div>
        </div>
      ) : wrongNetwork ? (
        <div className="connect-prompt">
          <div className="connect-card">
            <div className="connect-icon">🔗</div>
            <h1>Wrong Network</h1>
            <p>You need to switch to <strong>RISE Testnet</strong> to use this app.</p>
            <button
              className="btn primary large"
              onClick={() => switchChain({ chainId: riseTestnet.id })}
              disabled={isSwitching}
            >
              {isSwitching ? "Adding network..." : "Add & Switch to RISE Testnet"}
            </button>
            <div className="network-info">
              <span>Chain ID: 11155931</span>
              <span>RPC: testnet.riselabs.xyz</span>
            </div>
          </div>
        </div>
      ) : (
        <main className="main">
          <div className="col col-left">
            <PoolStats key={`pool-${tick}`} />
            <UserPosition key={`user-${tick}`} />
          </div>
          <div className="col col-right">
            <ActionPanel onSuccess={refresh} />
            <LiquidationPanel onSuccess={refresh} />
          </div>
        </main>
      )}

      <footer className="footer">
        Built on{" "}
        <a href="https://explorer.testnet.riselabs.xyz" target="_blank" rel="noreferrer">
          RISE Testnet
        </a>{" "}
        · Chain ID: 11155931
      </footer>
    </div>
  );
}
