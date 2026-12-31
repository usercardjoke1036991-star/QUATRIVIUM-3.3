// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {IQuatriviumFame} from "../interfaces/IQuatriviumFame.sol";
import {ReferralNode} from "./ReferralNode.sol";

interface ICreditDisp {
    function isDistributionFrozen(address user) external view returns (bool);
    function isCommissionReady(address who) external view returns (bool);
}

/**
 * @title QuatriviumFameLib
 * @notice Fame hooks. LUSD is fixed at 1 USD: there is no external feed.
 *         Sovereign QUATRIVIUM: no deny list, no attester and no pause. The Reserve
 *         boost is recorded on-chain when each commission is paid (see _notifyReserve).
 */
library QuatriviumFameLib {
    using SafeERC20 for IERC20;

    uint256 internal constant ACTIVATION_BONUS = 1e18;
    uint256 internal constant POOL_FLOOR_BP = 4000;
    uint256 internal constant FOUNDER_BPS = 1500;
    uint256 internal constant INSURANCE_BPS = 500;
    uint8 internal constant MAX_GENERATIONS = 40;
    uint256 internal constant REFERRAL_TIER_BPS = 1000;
    uint256 internal constant SMALL_TIER_FLOOR = 50e18;
    uint256 internal constant LARGE_UTIL_NUM = 7000;
    uint256 internal constant LARGE_UTIL_DEN = 8000;

    /// @notice Small tier if the loan does not exceed max(50 USDT, 0.5% of general cash).
    function smallTierThreshold(uint256 cash) public pure returns (uint256 u) {
        u = (cash * REFERRAL_TIER_BPS) / 200000;
        if (u < SMALL_TIER_FLOOR) u = SMALL_TIER_FLOOR;
    }

    function isSmallTier(uint256 cash, uint256 amount) public pure returns (bool) {
        return amount > 0 && amount <= smallTierThreshold(cash);
    }

    function generalLiquidity(uint256 totalLiq, uint256 reservedAmount) public pure returns (uint256) {
        return totalLiq > reservedAmount ? totalLiq - reservedAmount : 0;
    }

    /// @notice Milestones every 100 up to 1000: about half the interest of that loan (not a fixed 30,000).
    function milestoneBonus(uint256 milestone) external pure returns (uint256) {
        if (milestone == 100) return 400e18;
        if (milestone == 200) return 4000e18;
        if (milestone == 300) return 7000e18;
        if (milestone == 400) return 8500e18;
        if (milestone == 500) return 9000e18;
        if (milestone == 600) return 11500e18;
        if (milestone == 700) return 13500e18;
        if (milestone == 800) return 16000e18;
        if (milestone == 900) return 18000e18;
        if (milestone == 1000) return 20000e18;
        return 0;
    }

    /// @notice Large loans stop at 70% if the global cap is 80% (same ratio if an admin moves the 80%).
    function largeUtilizationCap(uint256 utilMaxBps) public pure returns (uint256) {
        return (utilMaxBps * LARGE_UTIL_NUM) / LARGE_UTIL_DEN;
    }

    function rateCurve(
        uint256 utilBP,
        uint256 baseBP,
        uint256 optimoBP,
        uint256 slope1,
        uint256 slope2
    ) public pure returns (uint256) {
        if (utilBP < 1) return baseBP;
        if (utilBP <= optimoBP) {
            if (optimoBP < 1) return baseBP;
            return baseBP + (slope1 * utilBP) / optimoBP;
        }
        uint256 extraBP = utilBP - optimoBP;
        uint256 denom = 10000 - optimoBP;
        if (denom < 1) return baseBP + slope1 + slope2;
        return baseBP + slope1 + (slope2 * extraBP) / denom;
    }

    function usesFirstSeal(
        uint256 reserved,
        uint256 expires,
        uint256 ts,
        uint256 amount,
        uint256 level,
        bool neverBorrowed
    ) public pure returns (bool) {
        return neverBorrowed && level == 1 && amount == ACTIVATION_BONUS && reserved >= ACTIVATION_BONUS && ts <= expires;
    }

    function requireAccess(
        uint256 totalLiq,
        uint256 reservedAmount,
        uint256 outstanding,
        uint256 amount,
        uint256 utilMaxBps,
        bool esChico
    ) internal pure {
        require(amount > 0);
        uint256 base = generalLiquidity(totalLiq, reservedAmount);
        require(base >= outstanding + amount, "insufficient liquidity");
        uint256 utilAfter = ((outstanding + amount) * 10000) / base;
        if (!esChico) {
            require(utilAfter <= largeUtilizationCap(utilMaxBps), "insufficient liquidity");
        }
        require(utilAfter <= utilMaxBps, "utilization cap");
    }

    function releaseSealIfExpired(
        mapping(address => uint256) storage firstSeal,
        mapping(address => uint256) storage firstSealExpiry,
        mapping(address => address) storage firstSealToken,
        mapping(address => uint256) storage totalFirstSealReserved,
        address tokenHint,
        address user
    ) external {
        uint256 r = firstSeal[user];
        if (r == 0 || block.timestamp <= firstSealExpiry[user]) return;
        address tkn = firstSealToken[user];
        if (tkn == address(0)) tkn = tokenHint;
        firstSeal[user] = 0;
        firstSealExpiry[user] = 0;
        firstSealToken[user] = address(0);
        uint256 tot = totalFirstSealReserved[tkn];
        totalFirstSealReserved[tkn] = tot > r ? tot - r : 0;
    }

    function sealFirst(
        mapping(address => uint256) storage firstSeal,
        mapping(address => uint256) storage firstSealExpiry,
        mapping(address => address) storage firstSealToken,
        mapping(address => uint256) storage totalFirstSealReserved,
        uint256 everBorrowedAt,
        address token,
        address user,
        uint256 sealDuration
    ) public {
        if (everBorrowedAt != 0) return;
        uint256 r = firstSeal[user];
        if (r != 0 && block.timestamp <= firstSealExpiry[user]) return;
        if (r != 0) {
            address tknOld = firstSealToken[user];
            if (tknOld == address(0)) tknOld = token;
            uint256 totOld = totalFirstSealReserved[tknOld];
            totalFirstSealReserved[tknOld] = totOld > r ? totOld - r : 0;
            firstSeal[user] = 0;
            firstSealExpiry[user] = 0;
            firstSealToken[user] = address(0);
        }
        firstSeal[user] = ACTIVATION_BONUS;
        firstSealExpiry[user] = block.timestamp + sealDuration;
        firstSealToken[user] = token;
        totalFirstSealReserved[token] += ACTIVATION_BONUS;
    }

    function consumeSeal(
        mapping(address => uint256) storage firstSeal,
        mapping(address => uint256) storage firstSealExpiry,
        mapping(address => address) storage firstSealToken,
        mapping(address => uint256) storage totalFirstSealReserved,
        address token,
        address user
    ) external {
        uint256 r = firstSeal[user];
        address tkn = firstSealToken[user];
        firstSeal[user] = 0;
        firstSealExpiry[user] = 0;
        firstSealToken[user] = address(0);
        if (tkn == address(0)) tkn = token;
        uint256 tot = totalFirstSealReserved[tkn];
        totalFirstSealReserved[tkn] = tot > r ? tot - r : 0;
    }

    event ReputationUpdated(address indexed user, uint256 newReputation);
    event GenerationalCommission(
        address indexed beneficiary,
        address indexed borrower,
        uint8 generation,
        uint256 amount,
        address indexed token
    );
    event InterestRetained(address indexed token, uint256 amount);
    event ReserveBoostFailed(address indexed reserve, address indexed beneficiary, uint256 amount);

    /// @notice Donations and liquidity: 100 fame per 1 USDT, from the first.
    function donationPoints(uint256, uint256 amount) external pure returns (uint256) {
        if (amount == 0) return 0;
        return (amount * 100) / 1e18;
    }

    function addFame(address fameContract, address who, uint256 pts) external {
        if (fameContract == address(0) || who == address(0)) return;
        if (pts == 0) {
            IQuatriviumFame(fameContract).wipe(who);
            return;
        }
        IQuatriviumFame(fameContract).creditVisibleFame(who, pts);
    }

    function withdrawFromPool(
        mapping(address => uint256) storage totalLiquidity,
        IERC20 token,
        address tokenAddr,
        address to,
        uint256 amount,
        uint256 cash,
        uint256 floor
    ) external {
        require(to != address(0) && to != address(this) && amount > 0);
        require(cash > floor && cash - floor >= amount);
        require(token.balanceOf(address(this)) >= amount);
        totalLiquidity[tokenAddr] -= amount;
        token.safeTransfer(to, amount);
    }

    function generationBps(uint8 generation) public pure returns (uint256) {
        if (generation == 1) return 1500;
        if (generation == 2) return 800;
        if (generation == 3) return 600;
        if (generation == 4) return 400;
        if (generation == 5) return 200;
        if (generation <= 12) return 80;
        return 40;
    }

    function distributeInterest(
        mapping(address => ReferralNode) storage network,
        mapping(address => uint256) storage reputation,
        mapping(address => uint256) storage totalLiquidity,
        mapping(address => uint256) storage,
        IERC20 payment,
        address token,
        address borrower,
        address founder,
        uint256 interest,
        uint256 loanLevel,
        uint256 paymentsBefore,
        address fameContract
    ) external returns (uint256 comisionesRed, uint256 retainedPool, bool usedBonusA) {
        if (interest == 0) return (0, 0, false);
        usedBonusA = false;
        uint256 remaining = interest;
        uint256 corte = (interest * FOUNDER_BPS) / 10000;
        remaining -= _payCapped(payment, token, founder, corte, remaining, borrower, 0, address(0));
        address parent = network[borrower].parent;
        address reserve = _reserveOf(fameContract);
        if (
            paymentsBefore == 0
                && loanLevel == 1
                && !network[borrower].activationBonusClaimed
                && parent != address(0)
                && parent != borrower
                && ICreditDisp(address(this)).isCommissionReady(parent)
                && !ICreditDisp(address(this)).isDistributionFrozen(parent)
        ) {
            network[borrower].activationBonusClaimed = true;
            reputation[parent] += 100;
            emit ReputationUpdated(parent, reputation[parent]);
            if (fameContract != address(0)) {
                IQuatriviumFame(fameContract).creditNetworkFame(borrower);
            }
        }
        uint256 floor = (interest * POOL_FLOOR_BP) / 10000;
        address cursor = parent;
        for (uint8 gen = 1; gen <= MAX_GENERATIONS; gen++) {
            if (cursor == address(0) || cursor == borrower || remaining == 0) break;
            uint256 share = (interest * generationBps(gen)) / 10000;
            if (gen >= 6) {
                if (remaining <= floor) break;
                uint256 room = remaining - floor;
                if (share > room) share = room;
            }
            remaining -= _payCapped(payment, token, cursor, share, remaining, borrower, gen, reserve);
            cursor = network[cursor].parent;
        }
        retainedPool = remaining;
        comisionesRed = interest - retainedPool;
        if (retainedPool > 0) {
            totalLiquidity[token] += retainedPool;
            emit InterestRetained(token, retainedPool);
        }
    }

    function _payCapped(
        IERC20 payment,
        address token,
        address to,
        uint256 amount,
        uint256 remaining,
        address borrower,
        uint8 generation,
        address reserve
    ) private returns (uint256) {
        if (remaining == 0 || amount == 0) return 0;
        if (amount > remaining) amount = remaining;
        if (amount == 0 || to == address(0) || to == borrower) return 0;
        if (generation != 0 && ICreditDisp(address(this)).isDistributionFrozen(to)) return 0;
        // A collector without onboarding and without L1 repaid takes no share: it stays in the pool.
        if (generation != 0 && !ICreditDisp(address(this)).isCommissionReady(to)) return 0;
        payment.safeTransfer(to, amount);
        emit GenerationalCommission(to, borrower, generation, amount, token);
        if (generation != 0) _notifyReserve(reserve, to, amount, borrower, generation, remaining);
        return amount;
    }

    /// @dev Reserve address read from the fame contract. Zero if none.
    function _reserveOf(address fameContract) private view returns (address r) {
        if (fameContract == address(0)) return address(0);
        (bool ok, bytes memory raw) = fameContract.staticcall(abi.encodeWithSignature("reserve()"));
        if (ok && raw.length >= 32) r = abi.decode(raw, (address));
    }

    /// @dev EIP-150 forwards at most gasleft * 63/64. 180000 * 64 / 63 + the CALL.
    uint256 private constant RESERVE_NOTICE_GAS = 180000;
    uint256 private constant MIN_NOTICE_GAS = (RESERVE_NOTICE_GAS * 64) / 63 + 1 + 7000;

    /// @dev Boost 100% on-chain: Reserve settles the extra of this commission (no attester).
    ///      If gas falls below MIN_NOTICE_GAS, this notice reverts the whole payment.
    ///      The app sets no manual cap: ethers estimates gas before each transaction.
    ///      A Reserve failure with enough gas does not block the payment. The call is capped at 180000.
    function _notifyReserve(
        address reserve,
        address beneficiary,
        uint256 amount,
        address borrower,
        uint8 generation,
        uint256 remaining
    ) internal {
        if (reserve == address(0)) return;
        if (gasleft() < MIN_NOTICE_GAS) revert();
        bytes32 salt = keccak256(abi.encode(borrower, generation, block.timestamp, remaining));
        // A failing Reserve notice must not block the payment; the call result is intentionally ignored.
        (bool ok, ) = reserve.call{gas: RESERVE_NOTICE_GAS}(
            abi.encodeWithSignature(
                "payCommissionBoost(address,uint256,bytes32)",
                beneficiary,
                amount,
                salt
            )
        );
        if (!ok) emit ReserveBoostFailed(reserve, beneficiary, amount);
    }

    function feedPool(
        mapping(address => uint256) storage totalLiquidity,
        IERC20 token,
        address tokenAddr,
        uint256 amount
    ) external {
        require(amount == 5e17 || amount == 1e18 || amount == 2e18);
        totalLiquidity[tokenAddr] += amount;
        token.safeTransferFrom(msg.sender, address(this), amount);
    }

    /// @notice Only the Onboarding contract can feed the pool. chargedTo() points to the payer.
    /// Zero is not accepted: tx.origin is not used.
    function verificationPayer(address fameContract, address caller)
        external
        view
        returns (address user)
    {
        address onboarding = _readOnboarding(fameContract);
        require(onboarding != address(0) && onboarding == caller);
        (bool okU, bytes memory rawU) = onboarding.staticcall(abi.encodeWithSignature("chargedTo()"));
        require(okU && rawU.length >= 32);
        user = abi.decode(rawU, (address));
        require(user != address(0));
    }

    /// @notice Borrowing requires registered() on the configured Onboarding contract. Zero or no code reverts.
    function requireOnboardingPaid(address fameContract, address user) external view {
        require(isRegistered(fameContract, user));
    }

    function isRegistered(address fameContract, address user) public view returns (bool) {
        address onboarding = _readOnboarding(fameContract);
        if (onboarding == address(0)) return false;
        (bool ok, bytes memory data) = onboarding.staticcall(
            abi.encodeWithSignature("registered(address)", user)
        );
        return ok && data.length >= 32 && abi.decode(data, (bool));
    }

    /// @notice 5% of each pool inflow. The rest remains lendable.
    function splitInsurance(uint256 amount) public pure returns (uint256 toPool, uint256 toInsurance) {
        toInsurance = (amount * INSURANCE_BPS) / 10000;
        toPool = amount - toInsurance;
    }

    /// @dev `entered` was already added to liquidity. Moves 5% to the insurance fund.
    function reserveInsurance(
        mapping(address => uint256) storage totalLiquidity,
        mapping(address => uint256) storage insuranceFund,
        address token,
        uint256 entered
    ) external {
        if (entered == 0) return;
        (, uint256 insurance) = splitInsurance(entered);
        if (insurance == 0) return;
        require(totalLiquidity[token] >= insurance, "insurance");
        totalLiquidity[token] -= insurance;
        insuranceFund[token] += insurance;
    }

    function _readOnboarding(address fameContract) private view returns (address onboarding) {
        if (fameContract == address(0)) return address(0);
        (bool okA, bytes memory rawA) = fameContract.staticcall(abi.encodeWithSignature("onboarding()"));
        if (okA && rawA.length >= 32) onboarding = abi.decode(rawA, (address));
    }
}
