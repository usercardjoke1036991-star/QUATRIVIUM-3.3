// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {QuatriviumCredit} from "../contracts/QuatriviumCredit.sol";
import {QuatriviumFame} from "../contracts/QuatriviumFame.sol";
import {QuatriviumCollections} from "../contracts/QuatriviumCollections.sol";
import {QuatriviumReserve} from "../contracts/QuatriviumReserve.sol";
import {QuatriviumOnboarding} from "../contracts/QuatriviumOnboarding.sol";
import {ERC20Mock} from "../contracts/mocks/ERC20Mock.sol";
import {MockV3Aggregator} from "../contracts/mocks/MockV3Aggregator.sol";
import {CreditViewMock} from "../contracts/mocks/CreditViewMock.sol";

contract LlamaPrestamo {
    constructor(QuatriviumCredit credit_, address token_) {
        credit_.requestLoan(token_, 0);
    }
}

contract LlamaAlta {
    constructor(QuatriviumOnboarding alta_) {
        alta_.payRegistration(address(0));
    }
}

contract LlamaBloquear {
    constructor(QuatriviumReserve reserve_) {
        reserve_.lock(1 ether);
    }
}

contract LlamaCanje {
    constructor(QuatriviumFame fama_) {
        fama_.redeemNetworkFame(1);
    }
}

contract QuatriviumEip7702Test is Test {
    ERC20Mock internal token;
    QuatriviumCredit internal credit;
    QuatriviumOnboarding internal onboarding;
    QuatriviumReserve internal reserve;
    QuatriviumFame internal fame;
    address internal owner;

    function setUp() public {
        vm.warp(1_704_000_000);
        owner = makeAddr("owner");
        vm.deal(owner, 10 ether);
        token = new ERC20Mock();
        MockV3Aggregator feed = new MockV3Aggregator(8, 100000000);
        address[] memory admins = new address[](3);
        admins[0] = owner;
        admins[1] = makeAddr("admin-b");
        admins[2] = makeAddr("admin-c");
        uint64 nonce = vm.getNonce(owner);
        address predictedCredit = vm.computeCreateAddress(owner, nonce + 2);
        address predictedReserva = vm.computeCreateAddress(owner, nonce + 3);
        address predictedAlta = vm.computeCreateAddress(owner, nonce + 4);
        vm.startPrank(owner);
        fame = new QuatriviumFame(address(token), predictedCredit, predictedAlta, predictedReserva);
        QuatriviumCollections collections = new QuatriviumCollections(
            predictedCredit,
            [owner, owner, owner],
            [predictedCredit, predictedAlta, predictedReserva]
        );
        credit = new QuatriviumCredit(
            address(token),
            admins,
            address(fame),
            address(feed),
            address(0),
            address(collections)
        );
        reserve = new QuatriviumReserve(address(token), owner, predictedCredit, address(fame), predictedAlta, admins);
        onboarding = new QuatriviumOnboarding(address(token), predictedCredit, predictedReserva, address(fame));
        vm.stopPrank();
        token.mint(owner, 10_000 ether);
        vm.startPrank(owner, owner);
        token.approve(address(credit), type(uint256).max);
        credit.depositLiquidity(address(token), 500 ether);
        vm.stopPrank();
    }

    function _delegar(address account) internal {
        vm.etch(account, abi.encodePacked(hex"ef0100", address(token)));
    }

    function _fondear(address account, address gasto) internal {
        token.mint(account, 20 ether);
        vm.prank(account, account);
        token.approve(gasto, type(uint256).max);
    }

    function test_delegada_registrar_revierte() public {
        address account = makeAddr("reg");
        _delegar(account);
        vm.prank(account, account);
        vm.expectRevert(QuatriviumCredit.NotEOA.selector);
        credit.registerWithSponsor(address(0));
    }

    function test_delegada_depositar_revierte() public {
        address account = makeAddr("dep");
        _fondear(account, address(credit));
        _delegar(account);
        vm.prank(account, account);
        vm.expectRevert(QuatriviumCredit.NotEOA.selector);
        credit.depositLiquidity(address(token), 1 ether);
    }

    function test_delegada_solicitar_revierte() public {
        address account = makeAddr("sol");
        _delegar(account);
        vm.prank(account, account);
        vm.expectRevert(QuatriviumCredit.NotEOA.selector);
        credit.requestLoan(address(token), 0);
    }

    function test_delegada_solicitar_tope_revierte() public {
        address account = makeAddr("cap");
        _delegar(account);
        vm.prank(account, account);
        vm.expectRevert(QuatriviumCredit.NotEOA.selector);
        credit.requestLoanWithCap(address(token), 0, type(uint256).max);
    }

    function test_delegada_liquidar_revierte() public {
        address account = makeAddr("liq");
        _delegar(account);
        vm.prank(account, account);
        vm.expectRevert(QuatriviumCredit.NotEOA.selector);
        credit.liquidate(owner, address(token));
    }

    function test_delegada_bono_hito_revierte() public {
        address account = makeAddr("milestone");
        _delegar(account);
        vm.prank(account, account);
        vm.expectRevert(QuatriviumCredit.NotEOA.selector);
        credit.claimMilestoneBonus(address(token));
    }

    function test_delegada_donar_revierte() public {
        address account = makeAddr("don");
        _fondear(account, address(credit));
        _delegar(account);
        vm.prank(account, account);
        vm.expectRevert(QuatriviumCredit.NotEOA.selector);
        credit.donate(address(token), 1 ether);
    }

    function test_delegada_pagar_registro_revierte() public {
        address account = makeAddr("onboarding");
        _fondear(account, address(onboarding));
        _delegar(account);
        vm.prank(account, account);
        vm.expectRevert(QuatriviumOnboarding.SoloEOA.selector);
        onboarding.payRegistration(address(0));
    }

    function test_delegada_bloquear_revierte() public {
        address account = makeAddr("bloq");
        _fondear(account, address(reserve));
        _delegar(account);
        vm.prank(account, account);
        vm.expectRevert(QuatriviumReserve.SoloEOA.selector);
        reserve.lock(1 ether);
    }

    function test_delegada_renovar_revierte() public {
        address account = makeAddr("ren");
        _delegar(account);
        vm.prank(account, account);
        vm.expectRevert(QuatriviumReserve.SoloEOA.selector);
        reserve.renew();
    }

    function test_delegada_aportar_revierte() public {
        address account = makeAddr("pot");
        _fondear(account, address(reserve));
        _delegar(account);
        vm.prank(account, account);
        vm.expectRevert(QuatriviumReserve.SoloEOA.selector);
        reserve.fundPot(1 ether);
    }

    function test_delegada_cobrar_bono_racha_revierte() public {
        address account = makeAddr("bonor");
        _delegar(account);
        vm.prank(account, account);
        vm.expectRevert(QuatriviumFame.SoloEOA.selector);
        fame.claimStreakReward();
    }

    function test_delegada_canjear_red_revierte() public {
        address account = makeAddr("network");
        _delegar(account);
        vm.prank(account, account);
        vm.expectRevert(QuatriviumFame.SoloEOA.selector);
        fame.redeemNetworkFame(1);
    }

    function test_constructor_prestamo_revierte() public {
        vm.expectRevert(QuatriviumCredit.NotEOA.selector);
        new LlamaPrestamo(credit, address(token));
    }

    function test_constructor_registro_revierte() public {
        vm.expectRevert(QuatriviumOnboarding.SoloEOA.selector);
        new LlamaAlta(onboarding);
    }

    function test_constructor_bloquear_revierte() public {
        vm.expectRevert(QuatriviumReserve.SoloEOA.selector);
        new LlamaBloquear(reserve);
    }

    function test_constructor_canje_revierte() public {
        vm.expectRevert(QuatriviumFame.SoloEOA.selector);
        new LlamaCanje(fame);
    }

    function test_contrato_distinto_origen_revierte_en_registro() public {
        ContratoPuente puente = new ContratoPuente(onboarding, reserve, fame, credit, address(token));
        vm.startPrank(owner, owner);
        vm.expectRevert(QuatriviumOnboarding.SoloEOA.selector);
        puente.registrar();
        vm.expectRevert(QuatriviumCredit.NotEOA.selector);
        puente.prestar();
        vm.expectRevert(QuatriviumReserve.SoloEOA.selector);
        puente.lock();
        vm.expectRevert(QuatriviumFame.SoloEOA.selector);
        puente.canjear();
        vm.stopPrank();
    }

    function test_salida_pagar_prestamo_delegada() public {
        address account = makeAddr("paga");
        vm.prank(account, account);
        credit.registerWithSponsor(address(0));
        token.mint(account, 54 ether);
        vm.startPrank(account, account);
        token.approve(address(credit), type(uint256).max);
        token.approve(address(onboarding), type(uint256).max);
        onboarding.payRegistration(address(0));
        credit.requestLoan(address(token), 0);
        vm.stopPrank();
        (,, uint256 total,) = credit.outstandingDebt(account);
        _delegar(account);
        vm.prank(account, account);
        credit.repayLoan(address(token), total);
        (, uint256 activo,,,,) = credit.accounts(account);
        assertEq(activo, 0);
    }

    function test_salida_desbloquear_delegada_devuelve_capital() public {
        CreditViewMock creditView = new CreditViewMock();
        address locker = makeAddr("locker");
        address[] memory radmins = new address[](3);
        radmins[0] = owner;
        radmins[1] = locker;
        radmins[2] = address(1);
        QuatriviumReserve local = new QuatriviumReserve(
            address(token), owner, address(creditView), address(creditView), address(1), radmins
        );
        creditView.setFounder(owner);
        creditView.setLevel(locker, 10);
        token.mint(locker, 10 ether);
        vm.prank(locker, locker);
        token.approve(address(local), type(uint256).max);
        vm.prank(locker, locker);
        local.lock(10 ether);
        vm.warp(block.timestamp + 30 days);
        _delegar(locker);
        uint256 antes = token.balanceOf(locker);
        vm.prank(locker, locker);
        local.unlock();
        assertEq(token.balanceOf(locker) - antes, 10 ether);
    }

    function test_verificacion_con_cargo_cero_revierte() public {
        token.mint(address(onboarding), 1 ether);
        vm.prank(address(onboarding), address(onboarding));
        token.approve(address(credit), 1 ether);
        vm.prank(address(onboarding), address(onboarding));
        vm.expectRevert();
        credit.payVerification(address(token), 1 ether);
    }

    function test_sin_delegacion_el_registro_entra() public {
        address account = makeAddr("limpia");
        vm.prank(account, account);
        credit.registerWithSponsor(address(0));
        assertTrue(credit.verifiedHumans(account));
    }
}

contract ContratoPuente {
    QuatriviumOnboarding internal onboarding;
    QuatriviumReserve internal reserve;
    QuatriviumFame internal fame;
    QuatriviumCredit internal credit;
    address internal token;

    constructor(
        QuatriviumOnboarding alta_,
        QuatriviumReserve reserve_,
        QuatriviumFame fama_,
        QuatriviumCredit credit_,
        address token_
    ) {
        onboarding = alta_;
        reserve = reserve_;
        fame = fama_;
        credit = credit_;
        token = token_;
    }

    function registrar() external {
        onboarding.payRegistration(address(0));
    }

    function lock() external {
        reserve.lock(1 ether);
    }

    function prestar() external {
        credit.requestLoan(token, 0);
    }

    function canjear() external {
        fame.redeemNetworkFame(1);
    }
}
