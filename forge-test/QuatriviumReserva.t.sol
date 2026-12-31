// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {QuatriviumReserve} from "../contracts/QuatriviumReserve.sol";
import {ERC20Mock} from "../contracts/mocks/ERC20Mock.sol";
import {CreditViewMock} from "../contracts/mocks/CreditViewMock.sol";
import {QuatriviumCollections} from "../contracts/QuatriviumCollections.sol";

contract ReservaHandler is Test {
    QuatriviumReserve public reserve;
    ERC20Mock public token;
    address public founder;
    uint256 public ghostLocked;
    address[] public actors;

    constructor(QuatriviumReserve reserve_, ERC20Mock token_, address founder_, CreditViewMock credit_) {
        reserve = reserve_;
        token = token_;
        founder = founder_;
        actors.push(makeAddr("reserve-a1"));
        actors.push(makeAddr("reserve-a2"));
        actors.push(makeAddr("reserve-a3"));
        credit_.setAdmin(founder, true);
        for (uint256 i; i < actors.length; ++i) {
            credit_.setLevel(actors[i], 10);
            token.mint(actors[i], 10_000 ether);
            vm.prank(actors[i], actors[i]);
            token.approve(address(reserve), type(uint256).max);
        }
        token.mint(founder, 10_000 ether);
        vm.prank(founder, founder);
        token.approve(address(reserve), type(uint256).max);
    }

    function lock(uint256 actorSeed, uint96 amount) public {
        address actor = actors[actorSeed % actors.length];
        (, , bool active,) = reserve.positions(actor);
        if (active) return;
        amount = uint96(bound(amount, 1 ether, 200 ether));
        if (token.balanceOf(actor) < amount) token.mint(actor, amount);
        vm.prank(actor, actor);
        reserve.lock(amount);
        ghostLocked += amount;
    }

    function aportar(uint96 amount) public {
        amount = uint96(bound(amount, 1 ether, 50 ether));
        if (token.balanceOf(founder) < amount) token.mint(founder, amount);
        vm.prank(founder, founder);
        reserve.fundPot(amount);
    }

    function unlock(uint256 actorSeed) public {
        address actor = actors[actorSeed % actors.length];
        (uint256 principal, uint256 since, bool active,) = reserve.positions(actor);
        if (!active) return;
        if (block.timestamp < since + 30 days) {
            vm.warp(since + 30 days + 1);
        }
        vm.prank(actor, actor);
        reserve.unlock();
        ghostLocked -= principal;
    }
}

contract QuatriviumReservaForgeTest is Test {
    ReservaHandler internal handler;
    QuatriviumReserve internal reserve;
    ERC20Mock internal token;

    function setUp() public {
        token = new ERC20Mock();
        CreditViewMock credit = new CreditViewMock();
        address founder = makeAddr("reserve-founder");
        address[] memory radmins = new address[](3);
        radmins[0] = founder;
        radmins[1] = address(0xB0B);
        radmins[2] = address(0xB0C);
        credit.setFounder(founder);
        reserve = new QuatriviumReserve(address(token), founder, address(credit), address(credit), address(1), radmins);
        address[3] memory cob = [founder, founder, founder];
        address[3] memory pag = [address(credit), address(reserve), address(1)];
        credit.setCollections(address(new QuatriviumCollections(address(credit), cob, pag)));
        handler = new ReservaHandler(reserve, token, founder, credit);
        targetContract(address(handler));
    }

    function invariant_tokenBalanceMatchesLockedPlusPot() public view {
        assertEq(token.balanceOf(address(reserve)), handler.ghostLocked() + reserve.pot());
    }

    function test_techo_never_exceeds_period_cap() public view {
        uint256 principal = 100 ether;
        uint256 cap = reserve.yieldCap(principal, 30 days);
        assertLe(cap, (principal * 1200 * 30 days) / (10000 * 365 days));
    }

    function test_boost_comision_pays_user_and_founder() public {
        address locker = makeAddr("reserve-locker");
        address founder = makeAddr("reserve-founder-pay");
        CreditViewMock credit = new CreditViewMock();
        address[] memory localAdmins = new address[](3);
        localAdmins[0] = founder;
        localAdmins[1] = locker;
        localAdmins[2] = address(1);
        credit.setFounder(founder);
        QuatriviumReserve local = new QuatriviumReserve(address(token), founder, address(credit), address(credit), address(1), localAdmins);
        address[3] memory cob = [founder, founder, founder];
        address[3] memory pag = [address(credit), address(local), address(1)];
        credit.setCollections(address(new QuatriviumCollections(address(credit), cob, pag)));
        credit.setLevel(locker, 10);
        credit.setPayToken(address(token));
        token.mint(address(credit), 50 ether);
        address pot = makeAddr("reserve-pot");
        token.mint(pot, 200 ether);
        token.mint(locker, 200 ether);
        vm.prank(pot, pot);
        token.approve(address(local), type(uint256).max);
        vm.prank(locker, locker);
        token.approve(address(local), type(uint256).max);
        vm.prank(pot, pot);
        local.fundPot(20 ether);
        vm.prank(locker, locker);
        local.lock(100 ether);
        bytes32 id = keccak256("comision-1");
        require(id != bytes32(0), "salt");
        (uint256 extra, uint256 founderCut) = local.commissionExtra(locker, 5 ether);
        uint256 userBefore = token.balanceOf(locker);
        uint256 founderBefore = token.balanceOf(founder);
        uint256 poolBefore = token.balanceOf(address(credit));
        credit.triggerBoost(address(local), locker, 5 ether, id);
        assertEq(token.balanceOf(locker) - userBefore, extra - founderCut);
        assertEq(token.balanceOf(founder) - founderBefore, founderCut);
        assertEq(poolBefore - token.balanceOf(address(credit)), extra);
        assertEq(token.balanceOf(address(local)), 100 ether + 20 ether);
    }
}
