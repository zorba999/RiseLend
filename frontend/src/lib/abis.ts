export const lendingPoolAbi = [
  { type: "function", name: "depositCollateral", stateMutability: "payable", inputs: [], outputs: [] },
  { type: "function", name: "withdrawCollateral", stateMutability: "nonpayable", inputs: [{ name: "ethAmount", type: "uint256" }], outputs: [] },
  { type: "function", name: "borrow", stateMutability: "nonpayable", inputs: [{ name: "usdcAmount", type: "uint256" }], outputs: [] },
  { type: "function", name: "repay", stateMutability: "nonpayable", inputs: [{ name: "usdcAmount", type: "uint256" }], outputs: [] },
  { type: "function", name: "depositLiquidity", stateMutability: "nonpayable", inputs: [{ name: "usdcAmount", type: "uint256" }], outputs: [] },
  { type: "function", name: "withdrawLiquidity", stateMutability: "nonpayable", inputs: [{ name: "shares", type: "uint256" }], outputs: [] },
  { type: "function", name: "liquidate", stateMutability: "nonpayable", inputs: [{ name: "borrower", type: "address" }], outputs: [] },
  {
    type: "function",
    name: "getUserStats",
    stateMutability: "view",
    inputs: [{ name: "user", type: "address" }],
    outputs: [
      { name: "collateralETH", type: "uint256" },
      { name: "collateralUSD", type: "uint256" },
      { name: "borrowBalance", type: "uint256" },
      { name: "liquidityBalance", type: "uint256" },
      { name: "healthFactor", type: "uint256" },
      { name: "maxBorrow", type: "uint256" },
    ],
  },
  {
    type: "function",
    name: "getPoolStats",
    stateMutability: "view",
    inputs: [],
    outputs: [
      { name: "totalLiquidity", type: "uint256" },
      { name: "totalBorrowed", type: "uint256" },
      { name: "utilization", type: "uint256" },
      { name: "borrowRate", type: "uint256" },
      { name: "supplyRate", type: "uint256" },
      { name: "ethPrice", type: "uint256" },
    ],
  },
  {
    type: "function",
    name: "getHealthFactor",
    stateMutability: "view",
    inputs: [{ name: "user", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
] as const;

export const erc20Abi = [
  { type: "function", name: "approve", stateMutability: "nonpayable", inputs: [{ name: "spender", type: "address" }, { name: "amount", type: "uint256" }], outputs: [{ name: "", type: "bool" }] },
  { type: "function", name: "allowance", stateMutability: "view", inputs: [{ name: "owner", type: "address" }, { name: "spender", type: "address" }], outputs: [{ name: "", type: "uint256" }] },
  { type: "function", name: "balanceOf", stateMutability: "view", inputs: [{ name: "account", type: "address" }], outputs: [{ name: "", type: "uint256" }] },
  { type: "function", name: "decimals", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint8" }] },
  { type: "function", name: "faucet", stateMutability: "nonpayable", inputs: [{ name: "to", type: "address" }, { name: "amount", type: "uint256" }], outputs: [] },
] as const;

export const oracleAbi = [
  { type: "function", name: "latestAnswer", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "int256" }] },
] as const;
