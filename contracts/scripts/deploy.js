const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

// Rise Testnet ETH oracle address
const ETH_ORACLE = "0x7114E2537851e727678DE5a96C8eE5d0Ca14f03D";

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying with:", deployer.address);
  console.log("Balance:", hre.ethers.formatEther(await hre.ethers.provider.getBalance(deployer.address)), "ETH");

  // 1. Deploy MockUSDC
  console.log("\n1. Deploying MockUSDC...");
  const MockUSDC = await hre.ethers.getContractFactory("MockUSDC");
  const usdc = await MockUSDC.deploy();
  await usdc.waitForDeployment();
  console.log("   MockUSDC:", await usdc.getAddress());

  // 2. Deploy LendingPool
  console.log("\n2. Deploying LendingPool...");
  const LendingPool = await hre.ethers.getContractFactory("LendingPool");
  const pool = await LendingPool.deploy(ETH_ORACLE, await usdc.getAddress());
  await pool.waitForDeployment();
  console.log("   LendingPool:", await pool.getAddress());

  // 3. Grant LendingPool mint/burn rights on USDC
  console.log("\n3. Transferring USDC ownership to LendingPool...");
  const tx = await usdc.transferOwnership(await pool.getAddress());
  await tx.wait();
  console.log("   Done.");

  // 4. Save addresses for frontend
  const addresses = {
    network: "rise_testnet",
    chainId: 11155931,
    MockUSDC: await usdc.getAddress(),
    LendingPool: await pool.getAddress(),
    ETH_Oracle: ETH_ORACLE,
  };

  const outPath = path.join(__dirname, "../../frontend/src/contracts/addresses.json");
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(addresses, null, 2));
  console.log("\nAddresses saved to frontend/src/contracts/addresses.json");

  // Also save ABIs
  const poolArtifact = await hre.artifacts.readArtifact("LendingPool");
  const usdcArtifact = await hre.artifacts.readArtifact("MockUSDC");

  fs.writeFileSync(
    path.join(__dirname, "../../frontend/src/contracts/LendingPool.json"),
    JSON.stringify({ abi: poolArtifact.abi }, null, 2)
  );
  fs.writeFileSync(
    path.join(__dirname, "../../frontend/src/contracts/MockUSDC.json"),
    JSON.stringify({ abi: usdcArtifact.abi }, null, 2)
  );
  console.log("ABIs saved.\n");

  console.log("=== Deployment Complete ===");
  console.log("MockUSDC :", addresses.MockUSDC);
  console.log("LendingPool:", addresses.LendingPool);
}

main().catch((e) => { console.error(e); process.exit(1); });
