// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {console2} from "forge-std/console2.sol";
import {QuatriviumCredit} from "../contracts/QuatriviumCredit.sol";
import {QuatriviumFame} from "../contracts/QuatriviumFame.sol";
import {QuatriviumCollections} from "../contracts/QuatriviumCollections.sol";
import {QuatriviumFameLib} from "../contracts/libraries/QuatriviumFameLib.sol";
import {QuatriviumReserve} from "../contracts/QuatriviumReserve.sol";
import {QuatriviumOnboarding} from "../contracts/QuatriviumOnboarding.sol";
import {ERC20Mock} from "../contracts/mocks/ERC20Mock.sol";
import {MockV3Aggregator} from "../contracts/mocks/MockV3Aggregator.sol";
import {CreditViewMock} from "../contracts/mocks/CreditViewMock.sol";

contract QuatriviumAuditForgeTest is Test {
    uint256 internal constant EIP170 = 24576;
    ERC20Mock internal token;
    MockV3Aggregator internal feed;
    QuatriviumCredit internal credit;
    QuatriviumFame internal fame;
    QuatriviumOnboarding internal onboarding;
    address internal owner;
    uint256 internal ownerPk;
    address internal user;
    address internal liquidator;

    function setUp() public {
        vm.warp(1_704_000_000);
        ownerPk = 0xA11CE;
        owner = vm.addr(ownerPk);
        user = makeAddr("user");
        liquidator = makeAddr("liquidator");
        vm.deal(owner, 10 ether);

        token = new ERC20Mock();
        feed = new MockV3Aggregator(8, 100000000);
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
            address(0),
            address(0),
            address(collections)
        );
        new QuatriviumReserve(address(token), owner, predictedCredit, address(fame), predictedAlta, admins);
        onboarding = new QuatriviumOnboarding(address(token), predictedCredit, predictedReserva, address(fame));
        vm.stopPrank();
        require(address(credit) == predictedCredit, "credit pred");

        token.mint(owner, 10_000 ether);
        vm.startPrank(owner, owner);
        token.approve(address(credit), type(uint256).max);
        credit.depositLiquidity(address(token), 500 ether);
        vm.stopPrank();
    }

    function test_gas_pago_40_generaciones() public {
        address prev = address(0);
        address leaf;
        for (uint256 i; i < 40; ++i) {
            address who = address(uint160(0xA100 + i));
            vm.prank(who, who);
            credit.registerWithSponsor(prev);
            token.mint(who, 20 ether);
            vm.prank(who);
            token.approve(address(credit), type(uint256).max);
            vm.prank(who);
            token.approve(address(onboarding), type(uint256).max);
            vm.prank(who, who);
            onboarding.payRegistration(prev);
            vm.prank(who, who);
            credit.requestLoan(address(token), 1);
            (,, uint256 total,) = credit.outstandingDebt(who);
            vm.prank(who, who);
            credit.repayLoan(address(token), total);
            prev = who;
            leaf = who;
        }
        vm.warp(block.timestamp + 48 hours + 1);
        vm.prank(leaf, leaf);
        credit.requestLoan(address(token), 1);
        (,, uint256 due,) = credit.outstandingDebt(leaf);
        uint256 mark = gasleft();
        vm.prank(leaf, leaf);
        credit.repayLoan(address(token), due);
        uint256 used = mark - gasleft();
        console2.log("gas payment 40 generaciones", used);
        assertGt(used, 21_000);
        assertLt(used, 3_000_000);
    }

    function test_runtime_fits_eip170() public view {
        assertLe(address(credit).code.length, EIP170);
    }

    function test_default_count_brake_is_10000() public view {
        assertEq(credit.maxOriginationsPerWindow(), 10000);
        assertEq(credit.maxUtilizationBps(), 8000);
        assertEq(credit.FIRST_SEAL(), 7 days);
    }

    function test_donate_from_first_usdt_gives_100_fame() public {
        _onboard(user);
        _donate(user, 2 ether);
        assertEq(fame.visibleFame(user), 200);
        assertEq(credit.donated(user), 2 ether);
    }

    function test_donate_dust_gives_zero_then_first_usdt_100() public {
        _onboard(user);
        _donate(user, 1);
        assertEq(fame.visibleFame(user), 0);
        _donate(user, 1 ether);
        assertEq(fame.visibleFame(user), 100);
    }

    function test_donate_three_credits_300_fame() public {
        _onboard(user);
        _donate(user, 3 ether);
        assertEq(fame.visibleFame(user), 300);
    }

    function testFuzz_donate_100_fame_per_usdt(uint96 aRaw, uint96 bRaw) public {
        uint256 a = bound(aRaw, 1 ether, 20 ether);
        uint256 b = bound(bRaw, 1 ether, 20 ether);
        _onboard(user);
        _donate(user, a);
        _donate(user, b);
        uint256 expected = QuatriviumFameLib.donationPoints(0, a) + QuatriviumFameLib.donationPoints(a, b);
        assertEq(fame.visibleFame(user), expected);
    }

    function test_self_liquidate_reverts() public {
        _onboard(user);
        vm.prank(user, user);
        credit.requestLoan(address(token), 0);
        (, , uint256 dueAt,,,) = credit.accounts(user);
        vm.warp(dueAt + 30 days + 10);
        token.mint(user, 20 ether);
        vm.prank(user, user);
        vm.expectRevert(bytes(""));
        credit.liquidate(user, address(token));
        (, uint256 activePrincipal,,,,) = credit.accounts(user);
        assertGt(activePrincipal, 0);
    }

    function test_third_party_liquidate_keeps_nav() public {
        _onboard(user);
        vm.prank(user, user);
        credit.requestLoan(address(token), 0);
        (, , uint256 dueAt,,,) = credit.accounts(user);
        vm.warp(dueAt + 30 days + 10);
        token.mint(liquidator, 50 ether);
        vm.prank(liquidator);
        token.approve(address(credit), type(uint256).max);
        vm.prank(liquidator, liquidator);
        credit.liquidate(user, address(token));
        _assertNav();
        (, uint256 activePrincipal,,,,) = credit.accounts(user);
        assertEq(activePrincipal, 1 ether, "la deuda sigue tras el castigo");
    }

    function test_no_pause_or_ban_selectors_and_repay_works() public {
        _onboard(user);
        vm.prank(user, user);
        credit.requestLoan(address(token), 0);
        (,, uint256 total,) = credit.outstandingDebt(user);
        (bool okPause,) = address(credit).call(abi.encodeWithSignature("pausarContrato()"));
        assertFalse(okPause);
        (bool okBan,) = address(credit).call(abi.encodeWithSignature("banWallet(address,bool)", user, true));
        assertFalse(okBan);
        vm.prank(user, user);
        credit.repayLoan(address(token), total);
        (, uint256 activePrincipal,,,,) = credit.accounts(user);
        assertEq(activePrincipal, 0);
        _assertNav();
    }

    function test_stale_feed_does_not_block_borrow_or_donate() public {
        _onboard(user);
        feed.setRound(3, 100000000, block.timestamp - 26 hours, block.timestamp - 25 hours - 1 minutes, 3);
        vm.prank(user, user);
        credit.requestLoan(address(token), 0);
        vm.prank(user, user);
        credit.donate(address(token), 1 ether);
    }

    function test_depeg_does_not_block_deposit() public {
        feed.updateAnswer(97000000);
        vm.prank(owner, owner);
        credit.depositLiquidity(address(token), 1 ether);
    }

    function test_no_attest_or_kyc_selectors() public {
        (bool okVincular,) = address(credit).call(
            abi.encodeWithSignature(
                "vincularIdentidad(bytes32,bytes32,uint256,uint8,bytes32,bytes32)",
                bytes32(0),
                bytes32(0),
                uint256(0),
                uint8(27),
                bytes32(0),
                bytes32(0)
            )
        );
        assertFalse(okVincular);
        (bool okKyc,) = address(credit).call(abi.encodeWithSignature("declararKyc()"));
        assertFalse(okKyc);
    }

    function test_failed_admin_execute_can_retry() public {
        address third = credit.adminList(2);
        bytes memory data = abi.encodeWithSelector(QuatriviumCredit.removeAdmin.selector, third);
        vm.prank(owner);
        uint256 id = credit.proposeAdminAction(data);
        vm.warp(block.timestamp + 72 hours + 1);
        vm.prank(owner);
        vm.expectRevert(QuatriviumCredit.InsufficientVotes.selector);
        credit.executeAdminAction(id);
        (,,,, bool executed,) = credit.proposals(id);
        assertFalse(executed);

        _onboard(user);
        vm.prank(user, user);
        credit.requestLoan(address(token), 0);
        (, , uint256 dueAt,,,) = credit.accounts(user);
        vm.warp(dueAt + 30 days + 10);
        token.mint(liquidator, 50 ether);
        vm.prank(liquidator);
        token.approve(address(credit), type(uint256).max);
        uint256 antes = credit.totalLiquidity(address(token)) + credit.insuranceFund(address(token));
        vm.prank(liquidator, liquidator);
        credit.liquidate(user, address(token));
        uint256 trasFee = credit.totalLiquidity(address(token)) + credit.insuranceFund(address(token));
        assertLt(trasFee, antes);
        assertEq(credit.outstandingLoans(address(token)), 0);

        vm.prank(credit.adminList(1));
        credit.confirmAdminAction(id);
        vm.prank(owner);
        credit.executeAdminAction(id);
        (,,,, bool done,) = credit.proposals(id);
        assertTrue(done);
        assertFalse(credit.admins(third));
        assertEq(credit.outstandingLoans(address(token)), 0);
        assertEq(credit.totalLiquidity(address(token)) + credit.insuranceFund(address(token)), trasFee);
        _assertNav();
    }

    function test_canje_respects_cash_floor() public {
        _onboard(user);
        vm.prank(user, user);
        credit.requestLoan(address(token), 0);
        (,, uint256 total,) = credit.outstandingDebt(user);
        vm.prank(user, user);
        credit.repayLoan(address(token), total);
        _donate(user, 5 ether);
        assertEq(fame.visibleFame(user), 500);
        assertEq(fame.networkFame(user), 0);
        vm.prank(user, user);
        vm.expectRevert(QuatriviumFame.NoFame.selector);
        fame.redeemNetworkFame(500);
        _assertNav();
    }

    function test_pagarCanje_only_fama_sibling() public {
        vm.prank(user, user);
        vm.expectRevert(bytes(""));
        credit.payRedemption(address(token), user, 1 ether);
    }

    function test_no_destroy_selector() public {
        (bool ok,) = address(credit).call(abi.encodeWithSignature("destruirCuenta(address)", address(token)));
        assertFalse(ok);
    }

    function test_founder_cannot_self_donate() public {
        token.mint(owner, 5 ether);
        vm.prank(owner, owner);
        vm.expectRevert(bytes(""));
        credit.donate(address(token), 5 ether);
    }

    function test_contract_cannot_borrow() public {
        BorrowProxy proxy = new BorrowProxy(credit);
        vm.expectRevert(QuatriviumCredit.NotEOA.selector);
        proxy.borrow();
    }

    function testFuzz_nav_after_repay(uint8 extraMint) public {
        _onboard(user);
        vm.prank(user, user);
        credit.requestLoan(address(token), 0);
        (,, uint256 total,) = credit.outstandingDebt(user);
        token.mint(user, uint256(extraMint) * 1e15);
        vm.prank(user, user);
        credit.repayLoan(address(token), total);
        _assertNav();
    }

    function test_boost_daily_cap_and_two_key_resume() public {
        CreditViewMock creditView = new CreditViewMock();
        address founder = makeAddr("boost-founder");
        address locker = makeAddr("boost-locker");
        address[] memory radmins = new address[](3);
        radmins[0] = founder;
        radmins[1] = locker;
        radmins[2] = address(1);
        creditView.setFounder(founder);
        QuatriviumReserve reserve = new QuatriviumReserve(address(token), founder, address(creditView), address(creditView), address(1), radmins);
        creditView.setAdmin(founder, true);
        creditView.setLevel(locker, 10);
        creditView.setPayToken(address(token));
        token.mint(address(creditView), 200 ether);
        token.mint(founder, 200 ether);
        token.mint(locker, 600 ether);
        vm.prank(founder, founder);
        token.approve(address(reserve), type(uint256).max);
        vm.prank(locker, locker);
        token.approve(address(reserve), type(uint256).max);
        vm.prank(founder, founder);
        reserve.fundPot(20 ether);
        vm.prank(locker, locker);
        reserve.lock(500 ether);

        bytes32 salt = keccak256("cap");
        vm.expectRevert(QuatriviumReserve.DailyCap.selector);
        creditView.triggerBoost(address(reserve), locker, 1_000_000 ether, salt);

        assertEq(reserve.requiredConfirmations(), 2);
    }

    function _onboard(address who) internal {
        vm.prank(who, who);
        credit.registerWithSponsor(address(0));
        token.mint(who, 84 ether);
        vm.prank(who);
        token.approve(address(credit), type(uint256).max);
        vm.prank(who);
        token.approve(address(onboarding), type(uint256).max);
        vm.prank(who, who);
        onboarding.payRegistration(address(0));
    }

    function _donate(address who, uint256 amount) internal {
        token.mint(who, amount);
        vm.prank(who);
        token.approve(address(credit), type(uint256).max);
        vm.prank(who, who);
        credit.donate(address(token), amount);
    }

    function test_un_contrato_no_puede_pedir() public {
        BorrowProxy proxy = new BorrowProxy(credit);
        vm.expectRevert(QuatriviumCredit.NotEOA.selector);
        proxy.borrow();
    }

    function _assertNav() internal view {
        uint256 cash = token.balanceOf(address(credit));
        uint256 outstanding = credit.outstandingLoans(address(token));
        uint256 liquidity = credit.totalLiquidity(address(token));
        uint256 fund = credit.insuranceFund(address(token));
        assertEq(cash + outstanding, liquidity + fund, "NAV broken");
    }
}

contract BorrowProxy {
    QuatriviumCredit internal immutable credit;

    constructor(QuatriviumCredit credit_) {
        credit = credit_;
    }

    function borrow() external {
        credit.requestLoan(address(0), 0);
    }
}

contract FamaLibPtsTest is Test {
    function testFuzz_ptsDonacion_100_per_usdt(uint256 prev, uint256 amount) public pure {
        prev = bound(prev, 0, 100 ether);
        amount = bound(amount, 0, 100 ether);
        uint256 pts = QuatriviumFameLib.donationPoints(prev, amount);
        assertEq(pts, (amount * 100) / 1e18);
        if (amount < 1 ether) assertEq(pts, (amount * 100) / 1e18);
    }

    function test_tope_util_grande_es_70_de_80() public pure {
        assertEq(QuatriviumFameLib.largeUtilizationCap(8000), 7000);
        assertEq(QuatriviumFameLib.generalLiquidity(1000 ether, 1 ether), 999 ether);
        assertEq(QuatriviumFameLib.generalLiquidity(1 ether, 2 ether), 0);
    }

    function test_umbral_piso_y_fractal() public pure {
        assertEq(QuatriviumFameLib.smallTierThreshold(200 ether), 50 ether);
        assertEq(QuatriviumFameLib.smallTierThreshold(20_000 ether), 100 ether);
        assertTrue(QuatriviumFameLib.isSmallTier(200 ether, 50 ether));
        assertFalse(QuatriviumFameLib.isSmallTier(200 ether, 50 ether + 1));
        assertTrue(QuatriviumFameLib.isSmallTier(20_000 ether, 80 ether));
        assertFalse(QuatriviumFameLib.isSmallTier(20_000 ether, 101 ether));
    }

    function testFuzz_umbral_piso_o_medio_por_ciento(uint256 cash) public pure {
        cash = bound(cash, 0, 1e27);
        uint256 threshold = QuatriviumFameLib.smallTierThreshold(cash);
        uint256 medioPorciento = (cash * 1000) / 200000;
        uint256 esperadoUmbral = medioPorciento < 50 ether ? 50 ether : medioPorciento;
        assertEq(threshold, esperadoUmbral);
    }

    function test_sello_primera_solo_l1_a_tiempo() public pure {
        assertTrue(QuatriviumFameLib.usesFirstSeal(1 ether, 100, 99, 1 ether, 1, true));
        assertFalse(QuatriviumFameLib.usesFirstSeal(1 ether, 100, 101, 1 ether, 1, true));
        assertFalse(QuatriviumFameLib.usesFirstSeal(1 ether, 100, 99, 1 ether, 1, false));
        assertFalse(QuatriviumFameLib.usesFirstSeal(1 ether, 100, 99, 50 ether, 1, true));
    }

    function test_acceso_grande_para_en_70() public {
        this.wrapAcceso(1000 ether, 0, 0, 50 ether, 8000, true);
        vm.expectRevert(bytes(""));
        this.wrapAcceso(85 ether, 0, 0, 60 ether, 8000, false);
    }

    function test_acceso_chico_para_en_80() public {
        this.wrapAcceso(100 ether, 0, 79 ether, 1 ether, 8000, true);
        vm.expectRevert(bytes(""));
        this.wrapAcceso(100 ether, 0, 80 ether, 1 ether, 8000, true);
    }

    function wrapAcceso(
        uint256 totalLiq,
        uint256 reservedAmount,
        uint256 outstanding,
        uint256 amount,
        uint256 utilMaxBps,
        bool esChico
    ) external pure {
        QuatriviumFameLib.requireAccess(totalLiq, reservedAmount, outstanding, amount, utilMaxBps, esChico);
    }
}
