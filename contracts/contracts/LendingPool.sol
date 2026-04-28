// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

interface IRiseOracle {
    function latestAnswer() external view returns (int256);
}

interface IMockUSDC {
    function mint(address to, uint256 amount) external;
    function burn(address from, uint256 amount) external;
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
    function transfer(address to, uint256 amount) external returns (bool);
    function balanceOf(address account) external view returns (uint256);
    function decimals() external view returns (uint8);
}

contract LendingPool is ReentrancyGuard, Ownable {
    // ─── Constants ───────────────────────────────────────────────
    uint256 public constant LTV = 75;                  // 75% loan-to-value
    uint256 public constant LIQ_THRESHOLD = 80;        // liquidation at 80%
    uint256 public constant LIQ_BONUS = 5;             // 5% bonus for liquidators
    uint256 public constant PRECISION = 1e18;
    uint256 public constant SECONDS_PER_YEAR = 365 days;

    // Interest rate model (utilization-based)
    uint256 public constant BASE_RATE = 2e16;          // 2% base APY
    uint256 public constant SLOPE1 = 10e16;            // +10% APY up to optimal
    uint256 public constant SLOPE2 = 100e16;           // +100% APY above optimal
    uint256 public constant OPTIMAL_UTILIZATION = 80e16; // 80% optimal

    // ─── State ────────────────────────────────────────────────────
    IRiseOracle public immutable ethOracle;
    IMockUSDC public immutable usdc;

    // Total ETH deposited as collateral
    uint256 public totalCollateral;
    // Total USDC borrowed
    uint256 public totalBorrowed;
    // Total USDC in pool (deposited by lenders)
    uint256 public totalLiquidity;

    // Timestamp of last global interest accrual
    uint256 public lastAccrualTime;
    // Accumulated borrow index (starts at 1e18)
    uint256 public borrowIndex;

    struct UserAccount {
        uint256 collateralETH;       // ETH deposited (in wei)
        uint256 borrowShares;        // share of total debt
        uint256 liquidityShares;     // share of liquidity pool
    }

    mapping(address => UserAccount) public accounts;

    // Total borrow shares issued
    uint256 public totalBorrowShares;
    // Total liquidity shares issued
    uint256 public totalLiquidityShares;

    // ─── Events ───────────────────────────────────────────────────
    event CollateralDeposited(address indexed user, uint256 ethAmount);
    event CollateralWithdrawn(address indexed user, uint256 ethAmount);
    event Borrowed(address indexed user, uint256 usdcAmount);
    event Repaid(address indexed user, uint256 usdcAmount);
    event LiquidityDeposited(address indexed user, uint256 usdcAmount);
    event LiquidityWithdrawn(address indexed user, uint256 usdcAmount);
    event Liquidated(
        address indexed liquidator,
        address indexed borrower,
        uint256 debtRepaid,
        uint256 collateralSeized
    );

    // ─── Constructor ──────────────────────────────────────────────
    constructor(address _ethOracle, address _usdc) Ownable(msg.sender) {
        ethOracle = IRiseOracle(_ethOracle);
        usdc = IMockUSDC(_usdc);
        borrowIndex = PRECISION;
        lastAccrualTime = block.timestamp;
    }

    // ─── Oracle ───────────────────────────────────────────────────

    // Returns ETH price in USD with 8 decimals (Rise oracle format)
    function getETHPrice() public view returns (uint256) {
        int256 price = ethOracle.latestAnswer();
        require(price > 0, "Invalid oracle price");
        return uint256(price);
    }

    // Convert ETH amount (wei) to USD value (6 decimals = USDC decimals)
    function ethToUSD(uint256 ethAmount) public view returns (uint256) {
        uint256 price = getETHPrice(); // 8 decimals
        // ethAmount (18 dec) * price (8 dec) / 1e18 / 1e8 * 1e6 = 6 dec
        return (ethAmount * price) / 1e20;
    }

    // Convert USD value (6 decimals) to ETH amount (wei)
    function usdToETH(uint256 usdAmount) public view returns (uint256) {
        uint256 price = getETHPrice(); // 8 decimals
        // usdAmount (6 dec) * 1e20 / price (8 dec) = 18 dec
        return (usdAmount * 1e20) / price;
    }

    // ─── Interest Rate Model ──────────────────────────────────────

    function getUtilization() public view returns (uint256) {
        if (totalLiquidity == 0) return 0;
        return (totalBorrowed * PRECISION) / totalLiquidity;
    }

    function getBorrowRate() public view returns (uint256) {
        uint256 utilization = getUtilization();
        if (utilization <= OPTIMAL_UTILIZATION) {
            return BASE_RATE + (SLOPE1 * utilization) / OPTIMAL_UTILIZATION;
        } else {
            uint256 excessUtil = utilization - OPTIMAL_UTILIZATION;
            uint256 maxExcess = PRECISION - OPTIMAL_UTILIZATION;
            return BASE_RATE + SLOPE1 + (SLOPE2 * excessUtil) / maxExcess;
        }
    }

    function getSupplyRate() public view returns (uint256) {
        uint256 utilization = getUtilization();
        return (getBorrowRate() * utilization) / PRECISION;
    }

    // ─── Interest Accrual ─────────────────────────────────────────

    modifier accrueInterest() {
        _accrueInterest();
        _;
    }

    function _accrueInterest() internal {
        uint256 elapsed = block.timestamp - lastAccrualTime;
        if (elapsed == 0) return;

        uint256 borrowRate = getBorrowRate();
        uint256 interestFactor = (borrowRate * elapsed) / SECONDS_PER_YEAR;
        uint256 interestAccrued = (totalBorrowed * interestFactor) / PRECISION;

        totalBorrowed += interestAccrued;
        totalLiquidity += interestAccrued;
        borrowIndex += (borrowIndex * interestFactor) / PRECISION;
        lastAccrualTime = block.timestamp;
    }

    // ─── Collateral ───────────────────────────────────────────────

    function depositCollateral() external payable nonReentrant accrueInterest {
        require(msg.value > 0, "Must deposit ETH");
        accounts[msg.sender].collateralETH += msg.value;
        totalCollateral += msg.value;
        emit CollateralDeposited(msg.sender, msg.value);
    }

    function withdrawCollateral(uint256 ethAmount) external nonReentrant accrueInterest {
        UserAccount storage acc = accounts[msg.sender];
        require(acc.collateralETH >= ethAmount, "Insufficient collateral");

        uint256 newCollateral = acc.collateralETH - ethAmount;
        uint256 debt = getBorrowBalance(msg.sender);

        if (debt > 0) {
            uint256 newCollateralUSD = ethToUSD(newCollateral);
            require(
                newCollateralUSD * LTV / 100 >= debt,
                "Withdrawal would undercollateralize"
            );
        }

        acc.collateralETH = newCollateral;
        totalCollateral -= ethAmount;

        (bool ok, ) = msg.sender.call{value: ethAmount}("");
        require(ok, "ETH transfer failed");
        emit CollateralWithdrawn(msg.sender, ethAmount);
    }

    // ─── Borrowing ────────────────────────────────────────────────

    function borrow(uint256 usdcAmount) external nonReentrant accrueInterest {
        require(usdcAmount > 0, "Must borrow > 0");

        uint256 collateralUSD = ethToUSD(accounts[msg.sender].collateralETH);
        uint256 maxBorrow = collateralUSD * LTV / 100;
        uint256 currentDebt = getBorrowBalance(msg.sender);

        require(currentDebt + usdcAmount <= maxBorrow, "Exceeds borrow limit");

        // Mint shares
        uint256 shares = totalBorrowShares == 0
            ? usdcAmount
            : (usdcAmount * totalBorrowShares) / totalBorrowed;

        accounts[msg.sender].borrowShares += shares;
        totalBorrowShares += shares;
        totalBorrowed += usdcAmount;
        // Track virtual liquidity so utilization/APY calculations stay meaningful
        totalLiquidity += usdcAmount;

        usdc.mint(msg.sender, usdcAmount);
        emit Borrowed(msg.sender, usdcAmount);
    }

    function repay(uint256 usdcAmount) external nonReentrant accrueInterest {
        require(usdcAmount > 0, "Must repay > 0");

        uint256 debt = getBorrowBalance(msg.sender);
        require(debt > 0, "No debt to repay");

        uint256 repayAmount = usdcAmount > debt ? debt : usdcAmount;

        // Burn shares proportionally
        uint256 sharesToBurn = (repayAmount * totalBorrowShares) / totalBorrowed;
        if (sharesToBurn > accounts[msg.sender].borrowShares) {
            sharesToBurn = accounts[msg.sender].borrowShares;
        }

        accounts[msg.sender].borrowShares -= sharesToBurn;
        totalBorrowShares -= sharesToBurn;
        totalBorrowed -= repayAmount;
        if (totalLiquidity >= repayAmount) totalLiquidity -= repayAmount;
        else totalLiquidity = 0;

        usdc.burn(msg.sender, repayAmount);
        emit Repaid(msg.sender, repayAmount);
    }

    // ─── Liquidity (Lenders) ──────────────────────────────────────

    function depositLiquidity(uint256 usdcAmount) external nonReentrant accrueInterest {
        require(usdcAmount > 0, "Must deposit > 0");
        usdc.transferFrom(msg.sender, address(this), usdcAmount);

        uint256 shares = totalLiquidityShares == 0
            ? usdcAmount
            : (usdcAmount * totalLiquidityShares) / totalLiquidity;

        accounts[msg.sender].liquidityShares += shares;
        totalLiquidityShares += shares;
        totalLiquidity += usdcAmount;

        emit LiquidityDeposited(msg.sender, usdcAmount);
    }

    function withdrawLiquidity(uint256 shares) external nonReentrant accrueInterest {
        require(accounts[msg.sender].liquidityShares >= shares, "Insufficient shares");

        uint256 usdcAmount = (shares * totalLiquidity) / totalLiquidityShares;
        uint256 available = totalLiquidity - totalBorrowed;
        require(usdcAmount <= available, "Insufficient available liquidity");

        accounts[msg.sender].liquidityShares -= shares;
        totalLiquidityShares -= shares;
        totalLiquidity -= usdcAmount;

        usdc.transfer(msg.sender, usdcAmount);
        emit LiquidityWithdrawn(msg.sender, usdcAmount);
    }

    // ─── Liquidation ─────────────────────────────────────────────

    function getHealthFactor(address user) public view returns (uint256) {
        uint256 debt = getBorrowBalance(user);
        if (debt == 0) return type(uint256).max;

        uint256 collateralUSD = ethToUSD(accounts[user].collateralETH);
        uint256 collateralThreshold = collateralUSD * LIQ_THRESHOLD / 100;

        return (collateralThreshold * PRECISION) / debt;
    }

    function liquidate(address borrower) external nonReentrant accrueInterest {
        require(getHealthFactor(borrower) < PRECISION, "Position is healthy");

        uint256 debt = getBorrowBalance(borrower);
        require(debt > 0, "No debt");

        // Seize collateral: debt value + bonus
        uint256 debtETH = usdToETH(debt);
        uint256 collateralToSeize = debtETH * (100 + LIQ_BONUS) / 100;

        if (collateralToSeize > accounts[borrower].collateralETH) {
            collateralToSeize = accounts[borrower].collateralETH;
        }

        // Clear borrower debt
        totalBorrowShares -= accounts[borrower].borrowShares;
        accounts[borrower].borrowShares = 0;
        totalBorrowed -= debt;

        // Remove seized collateral
        accounts[borrower].collateralETH -= collateralToSeize;
        totalCollateral -= collateralToSeize;

        // Burn debt from liquidator
        usdc.burn(msg.sender, debt);

        // Send seized ETH to liquidator
        (bool ok, ) = msg.sender.call{value: collateralToSeize}("");
        require(ok, "ETH transfer failed");

        emit Liquidated(msg.sender, borrower, debt, collateralToSeize);
    }

    // ─── Views ────────────────────────────────────────────────────

    function getBorrowBalance(address user) public view returns (uint256) {
        if (accounts[user].borrowShares == 0 || totalBorrowShares == 0) return 0;
        return (accounts[user].borrowShares * totalBorrowed) / totalBorrowShares;
    }

    function getLiquidityBalance(address user) public view returns (uint256) {
        if (accounts[user].liquidityShares == 0 || totalLiquidityShares == 0) return 0;
        return (accounts[user].liquidityShares * totalLiquidity) / totalLiquidityShares;
    }

    function getMaxBorrow(address user) public view returns (uint256) {
        uint256 collateralUSD = ethToUSD(accounts[user].collateralETH);
        uint256 maxBorrow = collateralUSD * LTV / 100;
        uint256 currentDebt = getBorrowBalance(user);
        if (currentDebt >= maxBorrow) return 0;
        return maxBorrow - currentDebt;
    }

    function getPoolStats() external view returns (
        uint256 _totalLiquidity,
        uint256 _totalBorrowed,
        uint256 _utilization,
        uint256 _borrowRate,
        uint256 _supplyRate,
        uint256 _ethPrice
    ) {
        return (
            totalLiquidity,
            totalBorrowed,
            getUtilization(),
            getBorrowRate(),
            getSupplyRate(),
            getETHPrice()
        );
    }

    function getUserStats(address user) external view returns (
        uint256 collateralETH,
        uint256 collateralUSD,
        uint256 borrowBalance,
        uint256 liquidityBalance,
        uint256 healthFactor,
        uint256 maxBorrow
    ) {
        return (
            accounts[user].collateralETH,
            ethToUSD(accounts[user].collateralETH),
            getBorrowBalance(user),
            getLiquidityBalance(user),
            getHealthFactor(user),
            getMaxBorrow(user)
        );
    }

    receive() external payable {}
}
