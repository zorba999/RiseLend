import { useReadContract, useReadContracts } from "wagmi";
import { CONTRACTS } from "@/lib/chain";
import { lendingPoolAbi, oracleAbi, erc20Abi } from "@/lib/abis";

export function usePoolStats() {
  return useReadContract({
    address: CONTRACTS.lendingPool,
    abi: lendingPoolAbi,
    functionName: "getPoolStats",
    query: { refetchInterval: 8000 },
  });
}

export function useEthPrice() {
  return useReadContract({
    address: CONTRACTS.oracle,
    abi: oracleAbi,
    functionName: "latestAnswer",
    query: { refetchInterval: 5000 },
  });
}

export function useUserStats(user?: `0x${string}`) {
  return useReadContract({
    address: CONTRACTS.lendingPool,
    abi: lendingPoolAbi,
    functionName: "getUserStats",
    args: user ? [user] : undefined,
    query: { enabled: !!user, refetchInterval: 8000 },
  });
}

export function useUsdcBalanceAndAllowance(owner?: `0x${string}`) {
  return useReadContracts({
    contracts: [
      { address: CONTRACTS.usdc, abi: erc20Abi, functionName: "balanceOf", args: owner ? [owner] : undefined },
      { address: CONTRACTS.usdc, abi: erc20Abi, functionName: "allowance", args: owner ? [owner, CONTRACTS.lendingPool] : undefined },
    ],
    query: { enabled: !!owner, refetchInterval: 10000 },
  });
}

export function useHealthFactor(user?: `0x${string}`) {
  return useReadContract({
    address: CONTRACTS.lendingPool,
    abi: lendingPoolAbi,
    functionName: "getHealthFactor",
    args: user ? [user] : undefined,
    query: { enabled: !!user },
  });
}
