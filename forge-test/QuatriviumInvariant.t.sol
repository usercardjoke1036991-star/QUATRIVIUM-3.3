// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {console2} from "forge-std/console2.sol";
import {QuatriviumCreditHarness} from "../contracts/test/QuatriviumCreditHarness.sol";
import {QuatriviumFame} from "../contracts/QuatriviumFame.sol";
import {QuatriviumCollections} from "../contracts/QuatriviumCollections.sol";
import {QuatriviumReserve} from "../contracts/QuatriviumReserve.sol";
import {QuatriviumOnboarding} from "../contracts/QuatriviumOnboarding.sol";
import {ERC20Mock} from "../contracts/mocks/ERC20Mock.sol";
/// @dev Mezcla depósito, crédito, donar, Alta y Reserva. No se despliega.
contract QuatriviumMoneyHandler is Test {
    QuatriviumCreditHarness public credit;
    QuatriviumReserve public reserve;
    QuatriviumOnboarding public onboarding;
    ERC20Mock public token;
    address public owner;
    uint256 public ownerPk;
    address[] public actors;
    uint256 public okDeposit;
    uint256 public okDonate;
    uint256 public okVerify;
    uint256 public okAlta;
    uint256 public okBorrow;
    uint256 public okRepay;
    uint256 public okAportar;
    uint256 public okBloquear;
    uint256 public okDesbloquear;
    uint256 public okLiquidate;

    constructor(
        QuatriviumCreditHarness credit_,
        QuatriviumReserve reserve_,
        QuatriviumOnboarding alta_,
        ERC20Mock token_,
        address owner_,
        uint256 ownerPk_
    ) {
        credit = credit_;
        reserve = reserve_;
        onboarding = alta_;
        token = token_;
        owner = owner_;
        ownerPk = ownerPk_;
        actors.push(makeAddr("inv-a"));
        actors.push(makeAddr("inv-b"));
        actors.push(makeAddr("inv-c"));
        for (uint256 i; i < actors.length; ++i) {
            _ready(actors[i]);
        }
    }

    function deposit(uint96 amount) public {
        amount = uint96(bound(amount, 1 ether, 200 ether));
        token.mint(owner, amount);
        vm.prank(owner, owner);
        credit.depositLiquidity(address(token), amount);
        okDeposit += 1;
    }

    function donate(uint256 actorSeed, uint96 amount) public {
        address actor = _actor(actorSeed);
        amount = uint96(bound(amount, 1, 20 ether));
        if (token.balanceOf(actor) < amount) token.mint(actor, amount);
        vm.prank(actor, actor);
        credit.donate(address(token), amount);
        okDonate += 1;
    }

    function verifyStamp(uint256 actorSeed) public {
        address actor = _actor(actorSeed);
        token.mint(address(onboarding), 1 ether);
        vm.prank(address(onboarding));
        token.approve(address(credit), 1 ether);
        // cargoDe es el slot 1 tras retirar los dos mappings del padrino.
        vm.store(address(onboarding), bytes32(uint256(1)), bytes32(uint256(uint160(actor))));
        vm.prank(address(onboarding), actor);
        credit.payVerification(address(token), 1 ether);
        vm.store(address(onboarding), bytes32(uint256(1)), bytes32(uint256(0)));
        okVerify += 1;
    }

    function altaRegistro(uint256 actorSeed) public {
        address actor = _actor(actorSeed);
        if (onboarding.registered(actor)) return;
        if (token.balanceOf(actor) < 15 ether) token.mint(actor, 15 ether);
        vm.prank(actor, actor);
        onboarding.payRegistration(address(0));
        okAlta += 1;
    }

    function borrow(uint256 actorSeed, bool small) public {
        address actor = _actor(actorSeed);
        (, uint256 activo,,,,) = credit.accounts(actor);
        if (activo > 0 || credit.delinquent(actor) || !onboarding.registered(actor)) return;
        (,, uint256 lastTs) = credit.progressOf(actor);
        if (lastTs != 0 && block.timestamp < lastTs + 48 hours) {
            vm.warp(lastTs + 48 hours + 1);
        }
        uint256 level = small ? uint256(1) : uint256(1);
        vm.prank(actor, actor);
        credit.requestLoan(address(token), level);
        okBorrow += 1;
    }

    function repay(uint256 actorSeed) public {
        address actor = _actor(actorSeed);
        (, uint256 activo,,,,) = credit.accounts(actor);
        if (activo == 0) borrow(actorSeed, true);
        (,, uint256 total,) = credit.outstandingDebt(actor);
        if (total == 0) return;
        if (token.balanceOf(actor) < total) token.mint(actor, total);
        vm.prank(actor, actor);
        credit.repayLoan(address(token), total);
        okRepay += 1;
    }

    function reservaAportar(uint96 amount) public {
        amount = uint96(bound(amount, 1 ether, 50 ether));
        token.mint(owner, amount);
        vm.prank(owner, owner);
        reserve.fundPot(amount);
        okAportar += 1;
    }

    function reservaBloquear(uint256 actorSeed, uint96 amount) public {
        address actor = _actor(actorSeed);
        (uint256 level,,) = credit.progressOf(actor);
        if (level < 10 || credit.delinquent(actor)) return;
        (, uint256 activePrincipal, uint256 dueAt,,,) = credit.accounts(actor);
        if (activePrincipal > 0 && dueAt > 0 && block.timestamp > dueAt) return;
        (,, bool active,) = reserve.positions(actor);
        if (active) return;
        amount = uint96(bound(amount, 1 ether, 80 ether));
        if (token.balanceOf(actor) < amount) token.mint(actor, amount);
        vm.prank(actor, actor);
        reserve.lock(amount);
        okBloquear += 1;
    }

    function liquidateLoan(uint256 actorSeed) public {
        address actor = _actor(actorSeed);
        (, uint256 activo, uint256 dueAt,,,) = credit.accounts(actor);
        if (activo == 0) {
            borrow(actorSeed, true);
            (, activo, dueAt,,,) = credit.accounts(actor);
        }
        if (activo == 0 || dueAt == 0 || credit.reputationPunished(actor) > 0) return;
        if (block.timestamp <= dueAt + 30 days + 1 hours) {
            vm.warp(dueAt + 30 days + 1 hours + 1);
        }
        vm.prank(address(0x1111), address(0x1111));
        credit.liquidate(actor, address(token));
        okLiquidate += 1;
    }

    function reservaDesbloquear(uint256 actorSeed) public {
        address actor = _actor(actorSeed);
        (, uint256 since, bool active,) = reserve.positions(actor);
        if (!active) {
            reservaBloquear(actorSeed, 1 ether);
            (, since, active,) = reserve.positions(actor);
        }
        if (!active) return;
        if (block.timestamp < since + 30 days) vm.warp(since + 30 days + 1);
        vm.prank(actor, actor);
        reserve.unlock();
        okDesbloquear += 1;
    }

    function _actor(uint256 seed) internal view returns (address) {
        return actors[seed % actors.length];
    }

    function _ready(address who) internal {
        vm.prank(who, who);
        credit.registerWithSponsor(address(0));
        token.mint(who, 10_000 ether);
        vm.prank(who);
        token.approve(address(credit), type(uint256).max);
        vm.prank(who);
        token.approve(address(onboarding), type(uint256).max);
        vm.prank(who);
        token.approve(address(reserve), type(uint256).max);
        credit.forceLevel(who, 10);
    }
}

contract QuatriviumInvariantTest is Test {
    QuatriviumMoneyHandler internal handler;
    QuatriviumCreditHarness internal credit;
    QuatriviumReserve internal reserve;
    ERC20Mock internal token;

    function setUp() public {
        vm.warp(1_704_000_000);
        uint256 ownerPk = 0xA11CE;
        address owner = vm.addr(ownerPk);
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
        QuatriviumFame fame = new QuatriviumFame(address(token), predictedCredit, predictedAlta, predictedReserva);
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
        require(address(credit) == predictedCredit, "credit pred");
        reserve = new QuatriviumReserve(address(token), owner, address(credit), address(fame), predictedAlta, admins);
        QuatriviumOnboarding onboarding = new QuatriviumOnboarding(address(token), address(credit), address(reserve), address(fame));
        token.mint(owner, 20_000 ether);
        token.approve(address(credit), type(uint256).max);
        token.approve(address(reserve), type(uint256).max);
        credit.depositLiquidity(address(token), 8_000 ether);
        vm.stopPrank();

        handler = new QuatriviumMoneyHandler(credit, reserve, onboarding, token, owner, ownerPk);

        bytes4[] memory selectors = new bytes4[](10);
        selectors[0] = QuatriviumMoneyHandler.deposit.selector;
        selectors[1] = QuatriviumMoneyHandler.donate.selector;
        selectors[2] = QuatriviumMoneyHandler.verifyStamp.selector;
        selectors[3] = QuatriviumMoneyHandler.altaRegistro.selector;
        selectors[4] = QuatriviumMoneyHandler.borrow.selector;
        selectors[5] = QuatriviumMoneyHandler.repay.selector;
        selectors[6] = QuatriviumMoneyHandler.reservaAportar.selector;
        selectors[7] = QuatriviumMoneyHandler.reservaBloquear.selector;
        selectors[8] = QuatriviumMoneyHandler.reservaDesbloquear.selector;
        selectors[9] = QuatriviumMoneyHandler.liquidateLoan.selector;
        targetSelector(FuzzSelector({addr: address(handler), selectors: selectors}));
        targetContract(address(handler));
    }

    /// @notice Caja + prestado == liquidez + comisiones. El USDT del núcleo no se inventa ni desaparece.
    function invariant_creditNav() public view {
        uint256 cash = token.balanceOf(address(credit));
        uint256 outstanding = credit.outstandingLoans(address(token));
        uint256 liquidity = credit.totalLiquidity(address(token));
        uint256 fund = credit.insuranceFund(address(token));
        assertEq(cash + outstanding, liquidity + fund, "NAV Credit");
    }

    /// @notice Reserva es otra caja: saldo == bote + lo bloqueado. No es el pool de préstamos.
    function invariant_reservaCaja() public view {
        assertEq(
            token.balanceOf(address(reserve)),
            reserve.pot() + reserve.totalLocked(),
            "cash Reserva"
        );
    }

    function test_invariants_hold_at_setup() public view {
        invariant_creditNav();
        invariant_reservaCaja();
    }

    bool private loggedCounts;

    /// Cada corrida tiene profundidad de sobra para tocar las diez acciones.
    /// Un try/catch ya no puede dejar el contador en cero.
    function afterInvariant() public {
        assertGe(handler.okDeposit(), 1, "deposit");
        assertGe(handler.okDonate(), 1, "donate");
        assertGe(handler.okVerify(), 1, "verify");
        assertGe(handler.okAlta(), 1, "onboarding");
        assertGe(handler.okBorrow(), 1, "borrow");
        assertGe(handler.okRepay(), 1, "repay");
        assertGe(handler.okAportar(), 1, "aportar");
        assertGe(handler.okBloquear(), 1, "lock");
        assertGe(handler.okDesbloquear(), 1, "unlock");
        assertGe(handler.okLiquidate(), 1, "liquidar");
        if (loggedCounts) return;
        loggedCounts = true;
        console2.log("okDeposit", handler.okDeposit());
        console2.log("okDonate", handler.okDonate());
        console2.log("okVerify", handler.okVerify());
        console2.log("okAlta", handler.okAlta());
        console2.log("okBorrow", handler.okBorrow());
        console2.log("okRepay", handler.okRepay());
        console2.log("okAportar", handler.okAportar());
        console2.log("okBloquear", handler.okBloquear());
        console2.log("okDesbloquear", handler.okDesbloquear());
        console2.log("okLiquidate", handler.okLiquidate());
    }
}
