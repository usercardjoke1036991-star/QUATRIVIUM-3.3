// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {console2} from "forge-std/console2.sol";
import {QuatriviumCreditHarness} from "../contracts/test/QuatriviumCreditHarness.sol";
import {QuatriviumCredit} from "../contracts/QuatriviumCredit.sol";
import {QuatriviumFame} from "../contracts/QuatriviumFame.sol";
import {QuatriviumCollections} from "../contracts/QuatriviumCollections.sol";
import {QuatriviumReserve} from "../contracts/QuatriviumReserve.sol";
import {QuatriviumOnboarding} from "../contracts/QuatriviumOnboarding.sol";
import {QuatriviumReleases} from "../contracts/QuatriviumReleases.sol";
import {ERC20Mock} from "../contracts/mocks/ERC20Mock.sol";
import {MockV3Aggregator} from "../contracts/mocks/MockV3Aggregator.sol";

/// Full deployment mirroring deploy-arbitrum-sovereign (Fame -> Credit -> Reserve -> Onboarding).
abstract contract Tanda1Base is Test {
    ERC20Mock internal token;
    MockV3Aggregator internal feed;
    QuatriviumCreditHarness internal credit;
    QuatriviumFame internal fame;
    QuatriviumReserve internal reserve;
    QuatriviumOnboarding internal onboarding;
    address internal owner;
    address internal adminB;
    address internal adminC;
    address internal tok;

    function _deploy(bool withFeed) internal {
        vm.warp(1_704_000_000);
        owner = makeAddr("owner");
        adminB = makeAddr("admin-b");
        adminC = makeAddr("admin-c");
        token = new ERC20Mock();
        tok = address(token);
        if (withFeed) {
            feed = new MockV3Aggregator(0, 0);
        }
        address[] memory admins = new address[](3);
        admins[0] = owner;
        admins[1] = adminB;
        admins[2] = adminC;
        uint64 nonce = vm.getNonce(owner);
        address pCredit = vm.computeCreateAddress(owner, nonce + 2);
        address pReserva = vm.computeCreateAddress(owner, nonce + 3);
        address pAlta = vm.computeCreateAddress(owner, nonce + 4);
        vm.startPrank(owner, owner);
        fame = new QuatriviumFame(tok, pCredit, pAlta, pReserva);
        QuatriviumCollections collections = new QuatriviumCollections(
            pCredit,
            [owner, owner, owner],
            [pCredit, pAlta, pReserva]
        );
        credit = new QuatriviumCreditHarness(
            tok,
            admins,
            address(fame),
            withFeed ? address(feed) : address(0),
            address(0),
            address(collections)
        );
        reserve = new QuatriviumReserve(tok, owner, address(credit), address(fame), pAlta, admins);
        onboarding = new QuatriviumOnboarding(tok, address(credit), address(reserve), address(fame));
        vm.stopPrank();
        require(address(credit) == pCredit && address(reserve) == pReserva && address(onboarding) == pAlta, "pred");
        token.mint(owner, 1_000_000 ether);
        vm.startPrank(owner, owner);
        token.approve(address(credit), type(uint256).max);
        token.approve(address(reserve), type(uint256).max);
        vm.stopPrank();
    }

    function _seed(uint256 amount) internal {
        vm.prank(owner, owner);
        credit.depositLiquidity(tok, amount);
    }

    function _user(string memory name, address parent) internal returns (address who) {
        who = makeAddr(name);
        _onboard(who, parent);
    }

    function _onboard(address who, address parent) internal {
        vm.prank(who, who);
        credit.registerWithSponsor(parent);
        token.mint(who, 15 ether);
        vm.startPrank(who);
        token.approve(address(credit), type(uint256).max);
        token.approve(address(onboarding), type(uint256).max);
        token.approve(address(reserve), type(uint256).max);
        vm.stopPrank();
        vm.prank(who, who);
        onboarding.payRegistration(parent);
    }

    function _borrow(address who, uint256 level) internal {
        (,, uint256 last) = credit.progressOf(who);
        if (last != 0 && vm.getBlockTimestamp() < last + 48 hours) vm.warp(last + 48 hours + 1);
        vm.prank(who, who);
        credit.requestLoan(tok, level);
    }

    function _payAll(address who) internal {
        (,, uint256 total,) = credit.outstandingDebt(who);
        (uint128 paid,,,,) = credit.repaymentPlans(who);
        uint256 rest = total - paid;
        token.mint(who, rest);
        vm.prank(who, who);
        credit.repayLoan(tok, rest);
    }

    function _nav() internal view returns (uint256 lhs, uint256 rhs) {
        lhs = token.balanceOf(address(credit)) + credit.outstandingLoans(tok);
        rhs = credit.totalLiquidity(tok) + credit.insuranceFund(tok);
    }

    function _assertNav() internal view {
        (uint256 l, uint256 r) = _nav();
        assertEq(l, r, "NAV");
    }
}

contract QuatriviumTanda1Test is Tanda1Base {
    function setUp() public {
        _deploy(false);
        _seed(100_000 ether);
    }

    /// QA-C-02: the founder handover asks 2 of 3 admins and 72 h, and does not change who collects:
    /// the Reserve cut is paid by the QuatriviumCollections turn (here, owner).
    function test_reserva_corte_sigue_rotacion_fundador() public {
        address nuevo = makeAddr("founder-nuevo");
        vm.prank(owner);
        credit.proposeFounder(nuevo);
        vm.warp(vm.getBlockTimestamp() + 72 hours);
        vm.prank(owner);
        vm.expectRevert();
        credit.applyFounder();
        vm.prank(adminB);
        credit.proposeFounder(nuevo);
        vm.prank(owner);
        credit.applyFounder();
        assertEq(credit.founder(), nuevo);

        address ana = makeAddr("ana");
        _onboard(ana, address(0));
        vm.prank(owner, owner);
        reserve.fundPot(100 ether);
        credit.forceLevel(ana, 10);
        token.mint(ana, 600 ether);
        vm.prank(ana, ana);
        reserve.lock(600 ether);
        vm.warp(vm.getBlockTimestamp() + 30 days);
        uint256 viejoAntes = token.balanceOf(owner);
        uint256 nuevoAntes = token.balanceOf(nuevo);
        vm.prank(ana, ana);
        reserve.unlock();
        assertEq(token.balanceOf(owner) - viejoAntes, 710136986301369862, "cobra el turns de Reserva");
        assertEq(token.balanceOf(nuevo) - nuevoAntes, 0, "el founder nuevo no entra al collections solo");
        assertEq(reserve.founder(), nuevo, "Reserva.founder sigue a Credit");
    }

    /// QA-C-03: level 8 (82.8 LUSD, 3 installments) paid in 3 fixed parts. With witness b
    /// (1 LUSD open), outstandingLoans must go back to exactly 1e18 and NAV must match to the wei.
    function test_redondeo_3_cuotas_sin_polvo() public {
        address a = _user("a", address(0));
        address b = _user("b", a);
        _borrow(a, 1);
        _payAll(a);
        _borrow(b, 1);
        assertEq(credit.outstandingLoans(tok), 1 ether, "testigo");
        credit.forceLevel(a, 8);
        _borrow(a, 8);
        (,, uint256 total,) = credit.outstandingDebt(a);
        assertEq(total, 82800000000000000000);
        token.mint(a, total);
        vm.startPrank(a, a);
        credit.repayLoan(tok, 79096335011713081324);
        credit.repayLoan(tok, 3352767742771378858);
        (uint128 pag,,,,) = credit.repaymentPlans(a);
        credit.repayLoan(tok, total - pag);
        vm.stopPrank();
        (, uint256 activo,,,,) = credit.accounts(a);
        assertEq(activo, 0, "cerrado");
        assertEq(credit.outstandingLoans(tok), 1 ether, "outstanding returnsToPool exacto al testigo");
        _assertNav();
    }

    /// QA-S-01: replacing an admin with a Safe = removeAdmin(old) and then addAdmin(safe).
    function test_reemplazo_admin_por_safe() public {
        address safe = makeAddr("safe");
        uint256 id = _votar(abi.encodeWithSignature("addAdmin(address)", safe), adminB);
        vm.prank(owner);
        vm.expectRevert();
        credit.executeAdminAction(id);
        uint256 r = _votar(abi.encodeWithSignature("removeAdmin(address)", adminC), adminB);
        vm.prank(owner);
        credit.executeAdminAction(r);
        uint256 a2 = _votar(abi.encodeWithSignature("addAdmin(address)", safe), adminB);
        vm.prank(owner);
        credit.executeAdminAction(a2);
        assertTrue(credit.admins(safe));
        assertFalse(credit.admins(adminC));
    }

    function _votar(bytes memory data, address segundo) internal returns (uint256 id) {
        vm.prank(owner);
        id = credit.proposeAdminAction(data);
        vm.prank(segundo);
        credit.confirmAdminAction(id);
        vm.warp(vm.getBlockTimestamp() + 72 hours);
    }
}
