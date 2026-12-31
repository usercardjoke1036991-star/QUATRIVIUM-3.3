// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {QuatriviumFameLib} from "../libraries/QuatriviumFameLib.sol";

/// @notice The notice is not exposed as an external function of the production library.
contract QuatriviumAvisoHarness {
    function aviso(
        address reserve,
        address beneficiary,
        uint256 amount,
        address borrower,
        uint8 generation,
        uint256 remaining
    ) external {
        QuatriviumFameLib._notifyReserve(reserve, beneficiary, amount, borrower, generation, remaining);
    }
}
