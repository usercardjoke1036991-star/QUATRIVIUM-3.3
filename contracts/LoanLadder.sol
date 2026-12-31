// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title LoanLadder
/// @notice Core sibling: levels 101-1000, upper installments and requiredCount.
///         Deployed with its own bytecode to stay within the EIP-170 limit.
contract LoanLadder {
    uint256 public constant MAX_LEVEL = 1000;
    uint256 public constant CORE_LEVEL = 100;
    uint256 public constant MAX_AMOUNT = 1_000_000 * 1e18;
    uint256 public constant CORE_USD = 10_000;
    uint256 public constant STEP_USD = 1_100;
    uint256 public constant CORE_BPS = 800;
    uint256 public constant RATE_DROPS = 394;

    /// @notice 5 requests per level from 1 to 500 and 3 from 501 to 1000.
    function requiredCount(uint256 id) external pure returns (uint256) {
        if (id < 1 || id > MAX_LEVEL) return 0;
        return id <= 500 ? 5 : 3;
    }

    function params(uint256 id) external pure returns (uint256 amount, uint256 term, uint256 rate) {
        require(id > CORE_LEVEL && id <= MAX_LEVEL);
        uint256 t = id - CORE_LEVEL;
        uint256 usd = CORE_USD + STEP_USD * t;
        uint256 dropped = t > RATE_DROPS ? RATE_DROPS : t;
        rate = CORE_BPS - dropped;
        amount = usd * 1e18;
        term = (90 + t / 10) * 1 days;
    }

    function installments(uint256 amount) external pure returns (uint8) {
        if (amount >= 100000e18) return 12;
        if (amount >= 25000e18) return 6;
        if (amount >= 60e18) return 3;
        if (amount >= 50e18) return 2;
        return 1;
    }
}
