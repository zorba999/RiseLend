import { defineChain } from "viem";

export const riseTestnet = defineChain({
  id: 11155931,
  name: "Rise Testnet",
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  rpcUrls: {
    default: { http: ["https://testnet.riselabs.xyz"] },
    public: { http: ["https://testnet.riselabs.xyz"] },
  },
  blockExplorers: {
    default: { name: "Rise Explorer", url: "https://explorer.testnet.riselabs.xyz" },
  },
  testnet: true,
});

export const CONTRACTS = {
  lendingPool: "0xb235D0268758800a64a1484ABa5554d41B4cf57C" as `0x${string}`,
  usdc: "0x53A65102aD0630e9811eFF6900e841435aAB0c33" as `0x${string}`,
  oracle: "0x7114E2537851e727678DE5a96C8eE5d0Ca14f03D" as `0x${string}`,
} as const;

export const EXPLORER = "https://explorer.testnet.riselabs.xyz";
