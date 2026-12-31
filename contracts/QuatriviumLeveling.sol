// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title QuatriviumLeveling
 * @notice Helper contract, never deployed by the deployment script: it mirrors the request curve
 *         and the milestone table of QuatriviumCredit. Monthly ranking prizes live in QuatriviumRanking;
 *         the prize helpers at the bottom are kept only as a reference of the old design.
 * @notice Same request curve as the core plus milestone bonuses every 100 levels.
 *         L1-500 -> 5 requests; L501-1000 -> 3; L1000 does not advance.
 *         At L1000 requests accumulate; every 5 on-time repayments the 1000 milestone can be claimed again.
 *         Proportional bonus: 400 / 4k / 7k / 8.5k / 9k / 11.5k / 13.5k / 16k / 18k / 20k.
 */
contract QuatriviumLeveling {
    uint256 public constant MILESTONE_STEP = 100;
    uint256 public constant MAX_LEVEL_BONUS = 20000e18;
    uint256 public constant TOTAL_MILESTONE_BONUS = 107900e18;
    uint256 public constant MAX_LEVEL = 1000;
    uint256 public constant DIVISION_SIZE = 100;
    uint256 public constant MAX_LEVEL_REPEAT_EVERY = 5;
    uint256 public constant RANKING_PRIZE_BPS = 150;
    uint256 internal constant CASH_FLOOR_BPS = 2000;

    /// @notice 5 requests per level from 1 to 500 and 3 from 501 to 1000.
    function requiredCount(uint256 level) public pure returns (uint256) {
        if (level < 1 || level > MAX_LEVEL) return 0;
        return level <= 500 ? 5 : 3;
    }

    function milestoneReached(uint256 level) public pure returns (uint256) {
        if (level < MILESTONE_STEP) return 0;
        uint256 h = level - (level % MILESTONE_STEP);
        return h > MAX_LEVEL ? MAX_LEVEL : h;
    }

    function nextMilestone(uint256 cobrado, uint256 level) public pure returns (uint256) {
        uint256 next = cobrado + MILESTONE_STEP;
        uint256 reached = milestoneReached(level);
        if (next < MILESTONE_STEP || next > MAX_LEVEL || next > reached) return 0;
        return next;
    }

    function milestoneBonus(uint256 milestone) public pure returns (uint256) {
        if (milestone < MILESTONE_STEP || milestone > MAX_LEVEL || milestone % MILESTONE_STEP != 0) return 0;
        if (milestone == 100) return 400e18;
        if (milestone == 200) return 4000e18;
        if (milestone == 300) return 7000e18;
        if (milestone == 400) return 8500e18;
        if (milestone == 500) return 9000e18;
        if (milestone == 600) return 11500e18;
        if (milestone == 700) return 13500e18;
        if (milestone == 800) return 16000e18;
        if (milestone == 900) return 18000e18;
        return 20000e18;
    }

    function canPayMilestone(uint256 freeCash, uint256 totalLiquidityAmount, uint256 milestone) public pure returns (bool) {
        uint256 bono = milestoneBonus(milestone);
        if (bono == 0) return false;
        uint256 floor = (totalLiquidityAmount * CASH_FLOOR_BPS) / 10000;
        return freeCash > floor && freeCash - floor >= bono;
    }

    function canPayMaxLevelBonus(uint256 freeCash, uint256 totalLiquidityAmount) public pure returns (bool) {
        return canPayMilestone(freeCash, totalLiquidityAmount, MAX_LEVEL);
    }

    function monthlyPrizeBudget(uint256 freeCash, uint256 totalLiquidityAmount) public pure returns (uint256) {
        uint256 floor = (totalLiquidityAmount * CASH_FLOOR_BPS) / 10000;
        if (freeCash <= floor) return 0;
        unchecked {
            return ((freeCash - floor) * RANKING_PRIZE_BPS) / 10000;
        }
    }

    function divisionWeight(uint256 division, uint256 totalDivisions) public pure returns (uint256) {
        if (division < 1 || division > totalDivisions) return 0;
        return totalDivisions - division + 1;
    }

    function seatPrize(
        uint256 freeCash,
        uint256 totalLiquidityAmount,
        uint256 division,
        uint256 totalDivisions,
        uint256 seatInDivision,
        uint256 eligibleWeightSum
    ) public pure returns (uint256) {
        if (
            seatInDivision < 1
            || seatInDivision > DIVISION_SIZE
            || eligibleWeightSum == 0
            || totalDivisions == 0
        ) return 0;
        uint256 budget = monthlyPrizeBudget(freeCash, totalLiquidityAmount);
        uint256 wDiv = divisionWeight(division, totalDivisions);
        // n(n+1) is always even: the /2 is exact and sumDiv goes in the denominator, never multiplying the pot.
        // Integer division is intentional and exact: the divisor already includes the seat sum.
        uint256 sumDiv = (totalDivisions * (totalDivisions + 1)) / 2;
        if (budget == 0 || wDiv == 0 || sumDiv == 0) return 0;
        uint256 wSeat = DIVISION_SIZE - seatInDivision + 1;
        // A single floor: do not divide the pot before applying the seat weight.
        return (budget * wDiv * wSeat) / (sumDiv * eligibleWeightSum);
    }
}
