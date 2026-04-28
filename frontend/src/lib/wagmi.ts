import { http, createConfig } from "wagmi";
import { injected } from "wagmi/connectors";
import { riseTestnet } from "./chain";

export const wagmiConfig = createConfig({
  chains: [riseTestnet],
  connectors: [injected({ shimDisconnect: true })],
  transports: {
    [riseTestnet.id]: http("https://testnet.riselabs.xyz"),
  },
});
