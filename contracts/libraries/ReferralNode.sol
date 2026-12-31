// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @dev Unilevel node. Layout shared between the core and the fame contract.
struct ReferralNode {
    address parent;
    bool activationBonusClaimed;
}
