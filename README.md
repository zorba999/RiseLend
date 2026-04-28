# RiseLend ⚡

A decentralized lending & borrowing protocol built on [Rise Testnet](https://testnet.riselabs.xyz) — featuring real-time liquidations powered by Rise's 1ms latency and on-chain price oracles.

## Features

- **Deposit ETH** as collateral and unlock borrowing power (75% LTV)
- **Borrow USDC** against your collateral with dynamic interest rates
- **Real-time health factor** — live liquidation risk indicator
- **Instant liquidations** — powered by Rise's on-chain ETH/USD oracle
- **Lend USDC** to the pool and earn yield from borrowers
- **Auto network switch** — adds Rise Testnet to MetaMask automatically

## Protocol Parameters

| Parameter | Value |
|---|---|
| Loan-to-Value (LTV) | 75% |
| Liquidation Threshold | 80% |
| Liquidation Bonus | 5% |
| Base Borrow Rate | 2% APY |
| Optimal Utilization | 80% |

## Tech Stack

- **Smart Contracts:** Solidity 0.8.24 + Hardhat
- **Frontend:** React + Viem + Wagmi
- **Oracle:** Rise Chain internal ETH/USD price feed
- **Network:** Rise Testnet (Chain ID: 11155931)

## Deployed Contracts (Rise Testnet)

| Contract | Address |
|---|---|
| MockUSDC | `0x53A65102aD0630e9811eFF6900e841435aAB0c33` |
| LendingPool | `0xb235D0268758800a64a1484ABa5554d41B4cf57C` |
| ETH Oracle | `0x7114E2537851e727678DE5a96C8eE5d0Ca14f03D` |

## Getting Started

### Prerequisites
- Node.js v20+
- MetaMask

### Run locally

```bash
# Install & run frontend
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) — MetaMask will prompt you to add Rise Testnet automatically.

### Deploy contracts

```bash
cd contracts
npm install
cp .env.example .env
# Add your private key to .env
npx hardhat run scripts/deploy.js --network rise_testnet
```

## Rise Testnet Info

| | |
|---|---|
| Chain ID | `11155931` |
| RPC URL | `https://testnet.riselabs.xyz` |
| Explorer | https://explorer.testnet.riselabs.xyz |
| Faucet | https://faucet.testnet.riselabs.xyz |
