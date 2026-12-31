// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {console2} from "forge-std/console2.sol";
import {QuatriviumCredit} from "../contracts/QuatriviumCredit.sol";
import {QuatriviumFame} from "../contracts/QuatriviumFame.sol";
import {QuatriviumCollections} from "../contracts/QuatriviumCollections.sol";
import {QuatriviumReserve} from "../contracts/QuatriviumReserve.sol";
import {QuatriviumOnboarding} from "../contracts/QuatriviumOnboarding.sol";
import {QuatriviumReleases} from "../contracts/QuatriviumReleases.sol";
import {ERC20Mock} from "../contracts/mocks/ERC20Mock.sol";

/// @notice Phase 3: mandatory feed on Arbitrum One and simulation of 100 loans.
contract QuatriviumFase3Test is Test {
    function test_arbitrum_one_rejects_zero_sequencer() public {
        vm.chainId(42161);
        address[] memory admins = new address[](3);
        admins[0] = address(this);
        admins[1] = address(0xB0B);
        admins[2] = address(0xB0C);
        vm.expectRevert(QuatriviumCredit.SequencerFeedRequired.selector);
        new QuatriviumCredit(address(1), admins, address(2), address(0), address(0), address(0));
    }

    function test_sepolia_allows_zero_sequencer() public {
        vm.chainId(421614);
        (QuatriviumCredit credit,,,,) = _stack(address(0));
        assertEq(address(credit.sequencerFeed()), address(0));
    }

    function test_hardhat_chain_allows_zero_sequencer() public {
        assertEq(block.chainid, 31337);
        (QuatriviumCredit credit,,,,) = _stack(address(0));
        assertEq(address(credit.sequencerFeed()), address(0));
    }

    function test_apk_history_is_append_only() public {
        QuatriviumReleases apk = new QuatriviumReleases(address(this));
        bytes32 h1 = keccak256("apk-1");
        bytes32 h2 = keccak256("apk-2");
        bytes32 cert = keccak256("cert");
        vm.prank(address(0xBEEF));
        vm.expectRevert(QuatriviumReleases.OnlyFounder.selector);
        apk.publish(1, h1, cert);
        vm.expectRevert(QuatriviumReleases.InvalidVersion.selector);
        apk.publish(1, h1, bytes32(0));
        apk.publish(4, h1, cert);
        apk.publish(5, h2, cert);
        vm.expectRevert(QuatriviumReleases.CertificateMismatch.selector);
        apk.publish(6, h2, keccak256("otro"));
        assertEq(apk.total(), 2);
        (uint256 c0, bytes32 a0,,) = apk.version(0);
        (uint256 c1, bytes32 a1,,) = apk.version(1);
        assertEq(c0, 4);
        assertEq(a0, h1);
        assertEq(c1, 5);
        assertEq(a1, h2);
    }

    /// @dev 100 L1 loans. The "before" figure is the system cash (pool + fund),
    ///      which is what the pool would have kept if the 5 % were not set aside.
    ///      "After" is lendable liquidity only. The quoted -21.75 reference
    ///      was the loss when the unpaid principal did not come back.
    function test_simulacion_5_por_ciento() public {
        _simular(5, 100);
    }

    function test_simulacion_15_por_ciento() public {
        _simular(15, 100);
    }

    function test_simulacion_30_por_ciento() public {
        _simular(30, 100);
    }

    function _simular(uint256 malos, uint256 n) internal {
        vm.chainId(31337);
        vm.warp(1_700_000_000);
        (QuatriviumCredit credit, QuatriviumOnboarding onboarding, ERC20Mock token,,) = _stack(address(0));
        address cash = address(0xCA1A);
        token.mint(cash, 20_000 ether);
        vm.prank(cash);
        token.approve(address(credit), type(uint256).max);
        vm.prank(cash, cash);
        credit.depositLiquidity(address(token), 10_000 ether);

        uint256 liq0 = credit.totalLiquidity(address(token));
        uint256 fondo0 = credit.insuranceFund(address(token));
        uint256 interest;
        uint256 buenos;

        for (uint256 i; i < n; ++i) {
            address caller = address(uint160(0xA000 + i));
            vm.prank(caller, caller);
            credit.registerWithSponsor(address(0));
            token.mint(caller, 30 ether);
            vm.prank(caller, caller);
            token.approve(address(credit), type(uint256).max);
            vm.prank(caller, caller);
            token.approve(address(onboarding), type(uint256).max);
            vm.prank(caller, caller);
            onboarding.payRegistration(address(0));
            vm.prank(caller, caller);
            credit.requestLoan(address(token), 1);
            if (interest == 0) {
                (, interest,,) = credit.outstandingDebt(caller);
            }
            if (i >= malos) {
                (, , uint256 total,) = credit.outstandingDebt(caller);
                vm.prank(caller, caller);
                credit.repayLoan(address(token), total);
                buenos += 1;
            }
        }

        vm.warp(block.timestamp + 7 days + 30 days + 1);
        address liquidator = address(0x1111);
        token.mint(liquidator, malos * 3 ether);
        vm.prank(liquidator, liquidator);
        token.approve(address(credit), type(uint256).max);
        for (uint256 i; i < malos; ++i) {
            vm.prank(liquidator, liquidator);
            credit.liquidate(address(uint160(0xA000 + i)), address(token));
        }

        uint256 liq1 = credit.totalLiquidity(address(token));
        uint256 fondo1 = credit.insuranceFund(address(token));
        int256 sistema = int256(liq1 + fondo1) - int256(liq0 + fondo0);
        uint256 corte = (interest * 1500) / 10000;
        uint256 bueno = interest - corte;
        // Each onboarding adds 2 LUSD to the system and the default writes off 1 LUSD of principal.
        // The liquidator collects 5 % of what the fund covers: 0.05 LUSD per default.
        uint256 prize = token.balanceOf(liquidator) - malos * 3 ether;
        assertEq(prize, (malos * 1 ether * 500) / 10000, "prize liquidator");
        int256 esperado = int256(buenos * (2 ether + bueno) + malos * 1 ether) - int256(prize);
        int256 ganancia = sistema - int256(n * 1 ether + buenos * 1 ether);
        int256 fondoDelta = int256(fondo1) - int256(fondo0);
        int256 poolDelta = int256(liq1) - int256(liq0);

        console2.log("impago", malos);
        console2.log("ganancia antes (pool+fund)", ganancia);
        console2.log("pool despues", poolDelta);
        console2.log("fund", fondoDelta);
        console2.log("cubierto", credit.coveredDefaultTotal());

        assertEq(sistema, esperado, "sistema");
        assertEq(credit.coveredDefaultTotal(), malos * 1 ether, "cobertura");
        assertGt(int256(ganancia), int256(-2175) * int256(1e16), "mejor que -21.75");
        assertEq(credit.outstandingLoans(address(token)), 0);
    }

    function _stack(address feed)
        internal
        returns (
            QuatriviumCredit credit,
            QuatriviumOnboarding onboarding,
            ERC20Mock token,
            QuatriviumReserve reserve,
            QuatriviumFame fame
        )
    {
        token = new ERC20Mock();
        address[] memory admins = new address[](3);
        admins[0] = address(this);
        admins[1] = address(0xB0B);
        admins[2] = address(0xB0C);
        uint64 nonce = vm.getNonce(address(this));
        address predictedCredit = vm.computeCreateAddress(address(this), nonce + 2);
        address predictedReserva = vm.computeCreateAddress(address(this), nonce + 3);
        address predictedAlta = vm.computeCreateAddress(address(this), nonce + 4);
        fame = new QuatriviumFame(address(token), predictedCredit, predictedAlta, predictedReserva);
        QuatriviumCollections collections = new QuatriviumCollections(
            predictedCredit,
            [address(this), address(this), address(this)],
            [predictedCredit, predictedAlta, predictedReserva]
        );
        credit = new QuatriviumCredit(
            address(token),
            admins,
            address(fame),
            feed,
            address(0),
            address(collections)
        );
        reserve = new QuatriviumReserve(
            address(token),
            address(this),
            predictedCredit,
            address(fame),
            predictedAlta,
            admins
        );
        onboarding = new QuatriviumOnboarding(address(token), predictedCredit, predictedReserva, address(fame));
        require(address(credit) == predictedCredit, "pred");
    }

    function test_liquidacion_l1_conserva_saldos() public {
        vm.chainId(31337);
        vm.warp(1_700_000_000);
        (QuatriviumCredit credit, QuatriviumOnboarding onboarding, ERC20Mock token, QuatriviumReserve reserve,) =
            _stack(address(0));
        address cash = address(0xCA1A);
        token.mint(cash, 1000 ether);
        vm.prank(cash);
        token.approve(address(credit), type(uint256).max);
        vm.prank(cash, cash);
        credit.depositLiquidity(address(token), 100 ether);

        address borrower = address(0xD00D);
        vm.prank(borrower, borrower);
        credit.registerWithSponsor(address(0));
        token.mint(borrower, 20 ether);
        vm.prank(borrower);
        token.approve(address(onboarding), type(uint256).max);
        vm.prank(borrower, borrower);
        onboarding.payRegistration(address(0));
        vm.prank(borrower, borrower);
        credit.requestLoan(address(token), 1);

        (, uint256 principal, uint256 dueAt,,,) = credit.accounts(borrower);
        vm.warp(dueAt + 30 days + 2 hours);

        address liq = address(0x1111);
        uint256 suma = _caja(token, credit, onboarding, reserve, borrower, liq);
        uint256 fondoAntes = credit.insuranceFund(address(token));

        vm.prank(liq, liq);
        credit.liquidate(borrower, address(token));

        assertEq(token.balanceOf(liq), (principal * 500) / 10000, "prize del 5 %");
        assertEq(credit.reputationPunished(borrower), principal, "castigo = principal");
        assertEq(credit.outstandingLoans(address(token)), 0);
        assertEq(_caja(token, credit, onboarding, reserve, borrower, liq), suma);
        assertEq(
            token.balanceOf(address(credit)) + credit.outstandingLoans(address(token)),
            credit.totalLiquidity(address(token)) + credit.insuranceFund(address(token))
        );
        assertLe(credit.insuranceFund(address(token)), fondoAntes);
        assertEq(token.balanceOf(address(reserve)), reserve.pot() + reserve.totalLocked());
        (bool ok,) = address(credit).call(
            abi.encodeWithSignature("withdrawLiquidity(address,uint256)", address(token), 1 ether)
        );
        assertFalse(ok);
    }

    function _caja(
        ERC20Mock token,
        QuatriviumCredit credit,
        QuatriviumOnboarding onboarding,
        QuatriviumReserve reserve,
        address borrower,
        address liq
    ) internal view returns (uint256) {
        return token.balanceOf(address(credit)) + token.balanceOf(address(onboarding)) + token.balanceOf(address(reserve))
            + token.balanceOf(borrower) + token.balanceOf(liq) + token.balanceOf(credit.founder());
    }
}
