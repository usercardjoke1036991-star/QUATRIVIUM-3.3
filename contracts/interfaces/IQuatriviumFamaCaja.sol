// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IQuatriviumFamaCaja {
    function acreditarVisible(address who, uint256 pts) external;
    function acreditarFamaRed(address deudor) external;
    function wipe(address who) external;
}
