import { useReadContract, useReadContracts, useWriteContract, useAccount, usePublicClient } from "wagmi";
import { parseEther, formatEther, formatUnits, parseUnits } from "viem";
import { useState, useEffect } from "react";
import addresses from "../contracts/addresses.json";
import LendingPoolABI from "../contracts/LendingPool.json";
import MockUSDCABI from "../contracts/MockUSDC.json";

const poolContract = {
  address: addresses.LendingPool,
  abi: LendingPoolABI.abi,
};

const usdcContract = {
  address: addresses.MockUSDC,
  abi: MockUSDCABI.abi,
};

export function usePoolStats() {
  const { data, refetch } = useReadContract({
    ...poolContract,
    functionName: "getPoolStats",
  });

  const stats = data
    ? {
        totalLiquidity: formatUnits(data[0], 6),
        totalBorrowed: formatUnits(data[1], 6),
        utilization: (Number(data[2]) / 1e18 * 100).toFixed(2),
        borrowRate: (Number(data[3]) / 1e18 * 100).toFixed(2),
        supplyRate: (Number(data[4]) / 1e18 * 100).toFixed(2),
        ethPrice: (Number(data[5]) / 1e8).toFixed(2),
      }
    : null;

  return { stats, refetch };
}

export function useUserStats() {
  const { address } = useAccount();

  const { data, refetch } = useReadContract({
    ...poolContract,
    functionName: "getUserStats",
    args: [address],
    query: { enabled: !!address },
  });

  const stats = data
    ? {
        collateralETH: formatEther(data[0]),
        collateralUSD: formatUnits(data[1], 6),
        borrowBalance: formatUnits(data[2], 6),
        liquidityBalance: formatUnits(data[3], 6),
        healthFactor: data[4] === BigInt("0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff")
          ? "∞"
          : (Number(data[4]) / 1e18).toFixed(4),
        maxBorrow: formatUnits(data[5], 6),
      }
    : null;

  return { stats, refetch };
}

export function useLendingActions() {
  const { writeContractAsync } = useWriteContract();

  const depositCollateral = (ethAmount) =>
    writeContractAsync({
      ...poolContract,
      functionName: "depositCollateral",
      value: parseEther(ethAmount),
    });

  const withdrawCollateral = (ethAmount) =>
    writeContractAsync({
      ...poolContract,
      functionName: "withdrawCollateral",
      args: [parseEther(ethAmount)],
    });

  const borrow = (usdcAmount) =>
    writeContractAsync({
      ...poolContract,
      functionName: "borrow",
      args: [parseUnits(usdcAmount, 6)],
    });

  const repay = (usdcAmount) =>
    writeContractAsync({
      ...poolContract,
      functionName: "repay",
      args: [parseUnits(usdcAmount, 6)],
    });

  const depositLiquidity = async (usdcAmount) => {
    const amount = parseUnits(usdcAmount, 6);
    // Approve first
    await writeContractAsync({
      ...usdcContract,
      functionName: "approve",
      args: [addresses.LendingPool, amount],
    });
    return writeContractAsync({
      ...poolContract,
      functionName: "depositLiquidity",
      args: [amount],
    });
  };

  const withdrawLiquidity = (shares) =>
    writeContractAsync({
      ...poolContract,
      functionName: "withdrawLiquidity",
      args: [parseUnits(shares, 6)],
    });

  const liquidate = (borrowerAddress) =>
    writeContractAsync({
      ...poolContract,
      functionName: "liquidate",
      args: [borrowerAddress],
    });

  const faucetUSDC = (amount, userAddress) =>
    writeContractAsync({
      ...usdcContract,
      functionName: "faucet",
      args: [userAddress, parseUnits(amount, 6)],
    });

  return {
    depositCollateral,
    withdrawCollateral,
    borrow,
    repay,
    depositLiquidity,
    withdrawLiquidity,
    liquidate,
    faucetUSDC,
  };
}
