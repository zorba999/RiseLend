import { createConfig, http } from "wagmi";
import { defineChain } from "viem";
import { injected } from "wagmi/connectors";

export const riseTestnet = defineChain({
  id: 11155931,
  name: "RISE Testnet",
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  rpcUrls: {
    default: { http: ["https://testnet.riselabs.xyz"] },
  },
  blockExplorers: {
    default: { name: "Rise Explorer", url: "https://explorer.testnet.riselabs.xyz" },
  },
  testnet: true,
});

export const wagmiConfig = createConfig({
  chains: [riseTestnet],
  connectors: [injected()],
  transports: { [riseTestnet.id]: http() },
});
