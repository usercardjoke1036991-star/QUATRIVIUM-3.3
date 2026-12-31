// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IQuatriviumFame {
    function creditVisibleFame(address who, uint256 pts) external;
    function creditNetworkFame(address borrower) external;
    function wipe(address who) external;
}
