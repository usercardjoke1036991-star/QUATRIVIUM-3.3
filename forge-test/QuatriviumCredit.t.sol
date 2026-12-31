// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {QuatriviumCredit} from "../contracts/QuatriviumCredit.sol";
import {QuatriviumFame} from "../contracts/QuatriviumFame.sol";
import {QuatriviumCollections} from "../contracts/QuatriviumCollections.sol";
import {QuatriviumReserve} from "../contracts/QuatriviumReserve.sol";
import {QuatriviumOnboarding} from "../contracts/QuatriviumOnboarding.sol";
import {QuatriviumLeveling} from "../contracts/QuatriviumLeveling.sol";
import {ERC20Mock} from "../contracts/mocks/ERC20Mock.sol";
import {MockV3Aggregator} from "../contracts/mocks/MockV3Aggregator.sol";

contract QuatriviumCreditForgeTest is Test {
    uint256 internal constant EIP170 = 24576;
    ERC20Mock internal token;
    MockV3Aggregator internal feed;
    QuatriviumCredit internal credit;
    QuatriviumOnboarding internal onboarding;
    address internal owner;
    uint256 internal ownerPk;
    address internal user;

    function setUp() public {
        vm.warp(1_704_000_000);
        ownerPk = 0xA11CE;
        owner = vm.addr(ownerPk);
        user = makeAddr("user");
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
        QuatriviumFame fame = new QuatriviumFame(address(token), predictedCredit, predictedAlta, predictedReserva);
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
        require(credit.fameContract() == address(fame), "fame fameContract");

        token.mint(owner, 10_000 ether);
        vm.startPrank(owner, owner);
        token.approve(address(credit), type(uint256).max);
        credit.depositLiquidity(address(token), 500 ether);
        vm.stopPrank();
    }

    function test_runtime_fits_eip170() public view {
        assertLe(address(credit).code.length, EIP170, "QuatriviumCredit exceeds EIP-170");
    }

    function test_nav_holds_across_borrow_and_repay() public {
        _onboard(user);
        vm.prank(user, user);
        credit.requestLoan(address(token), 0);
        _assertNav();

        (,, uint256 total,) = credit.outstandingDebt(user);
        vm.prank(user, user);
        credit.repayLoan(address(token), total);
        _assertNav();

        (, uint256 activePrincipal,,,,) = credit.accounts(user);
        assertEq(activePrincipal, 0);
    }

    function test_lp_cannot_redeem() public {
        uint256 value = credit.lpValue(owner, address(token));
        vm.prank(owner, owner);
        vm.expectRevert(bytes(""));
        credit.withdrawLiquidity(address(token), value);
        assertEq(credit.lpValue(owner, address(token)), 475 ether);
        assertEq(credit.insuranceFund(address(token)), 25 ether);
        assertEq(credit.totalLiquidity(address(token)) + credit.insuranceFund(address(token)), 500 ether);
    }

    function test_contract_cannot_register() public {
        RegistrarProxy proxy = new RegistrarProxy(credit);
        vm.expectRevert(QuatriviumCredit.NotEOA.selector);
        proxy.registrar();
    }

    function test_stranger_cannot_repay_victim_loan() public {
        address stranger = makeAddr("stranger");
        _onboard(user);
        vm.prank(user, user);
        credit.requestLoan(address(token), 0);

        token.mint(stranger, 50 ether);
        vm.prank(stranger, stranger);
        token.approve(address(credit), type(uint256).max);
        vm.prank(stranger, stranger);
        vm.expectRevert(bytes(""));
        credit.repayLoan(address(token), 1 ether);

        (, uint256 activePrincipal,,,,) = credit.accounts(user);
        assertGt(activePrincipal, 0);
        _assertNav();
    }

    function testFuzz_nav_after_deposit(uint96 amount) public {
        amount = uint96(bound(amount, 1 ether, 1_000 ether));
        token.mint(owner, amount);
        vm.prank(owner, owner);
        credit.depositLiquidity(address(token), amount);
        _assertNav();
    }

    function _onboard(address who) internal {
        vm.prank(who, who);
        credit.registerWithSponsor(address(0));
        token.mint(who, 54 ether);
        vm.prank(who);
        token.approve(address(credit), type(uint256).max);
        vm.prank(who);
        token.approve(address(onboarding), type(uint256).max);
        vm.prank(who, who);
        onboarding.payRegistration(address(0));
    }

    function _assertNav() internal view {
        uint256 cash = token.balanceOf(address(credit));
        uint256 outstanding = credit.outstandingLoans(address(token));
        uint256 liquidity = credit.totalLiquidity(address(token));
        uint256 fund = credit.insuranceFund(address(token));
        assertEq(cash + outstanding, liquidity + fund, "NAV broken");
    }
}

contract QuatriviumLevelingForgeTest is Test {
    function test_premio_asiento_matches_multiply_first() public {
        QuatriviumLeveling leveling = new QuatriviumLeveling();
        uint256 cash = 20_000 ether;
        uint256 budget = leveling.monthlyPrizeBudget(cash, cash);
        uint256 sumaPesos = 5050;
        uint256 firstSeat = leveling.seatPrize(cash, cash, 1, 2, 1, sumaPesos);
        assertEq(firstSeat, (budget * 2 * 100) / (3 * sumaPesos));
        uint256 lastSeat = leveling.seatPrize(cash, cash, 2, 2, 100, sumaPesos);
        assertEq(lastSeat, (budget * 1 * 1) / (3 * sumaPesos));
        assertGt(firstSeat, lastSeat);
    }

    function testFuzz_division_weight_sum_is_exact(uint8 nRaw) public pure {
        uint256 n = bound(nRaw, 1, 200);
        uint256 sumDiv = (n * (n + 1)) / 2;
        if (n % 2 == 0) {
            assertEq(sumDiv, (n / 2) * (n + 1));
        } else {
            assertEq(sumDiv, n * ((n + 1) / 2));
        }
    }
}

contract RegistrarProxy {
    QuatriviumCredit internal immutable credit;

    constructor(QuatriviumCredit credit_) {
        credit = credit_;
    }

    function registrar() external {
        credit.registerWithSponsor(address(0));
    }
}
