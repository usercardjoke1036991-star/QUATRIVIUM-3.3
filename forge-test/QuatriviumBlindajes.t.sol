// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {QuatriviumCreditHarness} from "../contracts/test/QuatriviumCreditHarness.sol";
import {QuatriviumFame} from "../contracts/QuatriviumFame.sol";
import {QuatriviumCollections} from "../contracts/QuatriviumCollections.sol";
import {QuatriviumReserve} from "../contracts/QuatriviumReserve.sol";
import {QuatriviumOnboarding} from "../contracts/QuatriviumOnboarding.sol";
import {ERC20Mock} from "../contracts/mocks/ERC20Mock.sol";
/// @notice Three cases the big Handler does not cover: sponsor without onboarding, installments and seal vs big run.
contract QuatriviumBlindajesTest is Test {
    QuatriviumCreditHarness internal credit;
    QuatriviumFame internal fame;
    QuatriviumReserve internal reserve;
    QuatriviumOnboarding internal onboarding;
    ERC20Mock internal token;
    address internal owner;
    uint256 internal ownerPk;
    address internal parent;
    address internal child;
    address internal ballena;

    function setUp() public {
        vm.warp(1_704_000_000);
        ownerPk = 0xA11CE;
        owner = vm.addr(ownerPk);
        parent = makeAddr("parent");
        child = makeAddr("child");
        ballena = makeAddr("ballena");
        token = new ERC20Mock();
        address[] memory admins = new address[](3);
        admins[0] = owner;
        admins[1] = makeAddr("admin-b");
        admins[2] = makeAddr("admin-c");
        uint64 nonce = vm.getNonce(owner);
        address predictedCredit = vm.computeCreateAddress(owner, nonce + 2);
        address predictedReserva = vm.computeCreateAddress(owner, nonce + 3);
        address predictedAlta = vm.computeCreateAddress(owner, nonce + 4);
        vm.startPrank(owner, owner);
        fame = new QuatriviumFame(address(token), predictedCredit, predictedAlta, predictedReserva);
        QuatriviumCollections collections = new QuatriviumCollections(
            predictedCredit,
            [owner, owner, owner],
            [predictedCredit, predictedAlta, predictedReserva]
        );
        credit = new QuatriviumCreditHarness(
            address(token),
            admins,
            address(fame),
            address(0),
            address(0),
            address(collections)
        );
        reserve = new QuatriviumReserve(address(token), owner, address(credit), address(fame), predictedAlta, admins);
        onboarding = new QuatriviumOnboarding(address(token), address(credit), address(reserve), address(fame));
        token.mint(owner, 50_000 ether);
        token.approve(address(credit), type(uint256).max);
        credit.depositLiquidity(address(token), 20_000 ether);
        vm.stopPrank();
    }

    function test_con_alta_el_sello_no_entra_por_verificar() public {
        _onboard(child, address(0));
        vm.prank(child, child);
        vm.expectRevert(bytes(""));
        credit.payVerification(address(token), 1 ether);
    }

    function test_sin_registro_el_prestamo_revierte() public {
        _onboard(parent, address(0));
        _onboard(child, parent);
        vm.prank(child, child);
        vm.expectRevert(bytes(""));
        credit.requestLoan(address(token), 1);
    }

    function test_cuotas_mantienen_nav() public {
        _onboard(child, address(0));
        credit.forceLevel(child, 15);
        _pagarAlta(child, address(0));
        vm.prank(child, child);
        credit.requestLoan(address(token), 15);
        (uint256 principal, uint256 interest, uint256 total,) = credit.outstandingDebt(child);
        assertGt(total, principal);
        (, , uint8 totalInstallments,,) = credit.repaymentPlans(child);
        uint256 primera = totalInstallments > 1 ? total / uint256(totalInstallments) : total;
        vm.prank(child, child);
        credit.repayLoan(address(token), primera);
        _assertNav();
        vm.prank(child, child);
        credit.repayLoan(address(token), primera);
        _assertNav();
        (,, uint256 resto,) = credit.outstandingDebt(child);
        if (resto > 0) {
            vm.prank(child, child);
            credit.repayLoan(address(token), resto);
        }
        _assertNav();
        assertGt(interest, 0);
    }

    function test_sello_y_grande_no_pasan_el_80() public {
        _onboard(child, address(0));
        _onboard(ballena, address(0));
        credit.forceLevel(ballena, 10);
        _pagarAlta(child, address(0));
        _pagarAlta(ballena, address(0));
        vm.prank(ballena, ballena);
        credit.requestLoan(address(token), 10);
        vm.prank(child, child);
        credit.requestLoan(address(token), 1);
        uint256 liq = credit.totalLiquidity(address(token));
        uint256 out = credit.outstandingLoans(address(token));
        assertLe(out * 10000, liq * 8000, "uso > 80%");
        _assertNav();
    }

    function _pagarAlta(address who, address padreRef) internal {
        vm.prank(who, who);
        token.approve(address(onboarding), type(uint256).max);
        vm.prank(who, who);
        onboarding.payRegistration(padreRef);
    }

    function _onboard(address who, address padreRef) internal {
        vm.prank(who, who);
        credit.registerWithSponsor(padreRef);
        token.mint(who, 5_000 ether);
        vm.prank(who);
        token.approve(address(credit), type(uint256).max);
    }

    function _assertNav() internal view {
        assertEq(
            token.balanceOf(address(credit)) + credit.outstandingLoans(address(token)),
            credit.totalLiquidity(address(token)) + credit.insuranceFund(address(token)),
            "NAV"
        );
    }
}
