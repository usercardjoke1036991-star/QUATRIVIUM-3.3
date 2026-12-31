// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {QuatriviumCredit} from "../QuatriviumCredit.sol";

/// @dev Tests only: forces progress levels to exercise milestone bonuses.
contract QuatriviumCreditHarness is QuatriviumCredit {
    constructor(
        address usdt,
        address[] memory admins_,
        address famaHermano_,
        address sequencerFeed_,
        address ranking_,
        address cobro_
    ) QuatriviumCredit(usdt, admins_, famaHermano_, sequencerFeed_, ranking_, cobro_) {}

    function forceLevel(address user, uint256 level) external {
        progress[user].currentLevel = level;
    }

    function forceMilestone(address user, uint256 milestone) external {
        milestoneClaimed[user] = milestone;
    }

    /// @dev Marks the loan current and advances the level as a real on-time repayment would.
    function forceOnTimePayment(address borrower, uint256 requests, uint256 amount, uint256 dueAt)
        external
    {
        progress[borrower].completedRequests = requests;
        accounts[borrower].activePrincipal = amount;
        accounts[borrower].dueAt = dueAt;
        _advanceLevelIfOnTime(borrower, true);
    }
}
