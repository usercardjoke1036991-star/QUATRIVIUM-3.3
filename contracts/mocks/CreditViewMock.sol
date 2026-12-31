// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

contract CreditViewMock {
    mapping(address => address) public parentOf;
    mapping(address => bool) public delinquent;
    mapping(address => uint256) public nivelOf;
    mapping(address => bool) public adminOf;
    mapping(address => uint256) public activePrincipalOf;
    mapping(address => uint256) public dueAtOf;
    mapping(address => bool) public inDefaultOf;
    bool public paused;
    address public owner;
    IERC20 public payToken;
    address public founder;
    address public collections;

    function setDebt(address user, uint256 amount, uint256 dueAt) external {
        activePrincipalOf[user] = amount;
        dueAtOf[user] = dueAt;
    }

    function setInDefault(address user, bool value) external {
        inDefaultOf[user] = value;
    }

    function accounts(address user)
        external
        view
        returns (
            uint256 currentLevel,
            uint256 activePrincipal,
            uint256 dueAt,
            bool inDefault,
            address activeToken,
            uint256 appliedRateBps
        )
    {
        return (
            nivelOf[user],
            activePrincipalOf[user],
            dueAtOf[user],
            inDefaultOf[user],
            address(0),
            0
        );
    }

    function setFounder(address f) external {
        founder = f;
    }

    function setCollections(address c) external {
        collections = c;
    }

    function referralNodes(address user) external view returns (address parent, bool activationBonusClaimed) {
        return (parentOf[user], false);
    }

    function progressOf(address user)
        external
        view
        returns (uint256 currentLevel, uint256 completedRequests, uint256 lastLoanAt)
    {
        uint256 n = nivelOf[user];
        if (n == 0) n = 1;
        return (n, 0, 0);
    }

    function admins(address account) external view returns (bool) {
        return adminOf[account];
    }

    function setParent(address user, address parent) external {
        parentOf[user] = parent;
    }

    function setDelinquent(address user, bool mora) external {
        delinquent[user] = mora;
    }

    function setPaused(bool value) external {
        paused = value;
    }

    function setLevel(address user, uint256 level) external {
        nivelOf[user] = level;
    }

    function setAdmin(address account, bool value) external {
        adminOf[account] = value;
    }

    function setOwner(address next) external {
        owner = next;
    }

    function setPayToken(address next) external {
        payToken = IERC20(next);
    }

    function payFromPool(address to, uint256 amount) external {
        if (amount == 0 || to == address(0)) return;
        payToken.transfer(to, amount);
    }

    function triggerBoost(
        address reserve,
        address beneficiary,
        uint256 baseAmount,
        bytes32 salt
    ) external {
        (bool ok, bytes memory ret) = reserve.call(
            abi.encodeWithSignature(
                "payCommissionBoost(address,uint256,bytes32)",
                beneficiary,
                baseAmount,
                salt
            )
        );
        if (!ok) {
            assembly {
                revert(add(ret, 32), mload(ret))
            }
        }
    }
}
