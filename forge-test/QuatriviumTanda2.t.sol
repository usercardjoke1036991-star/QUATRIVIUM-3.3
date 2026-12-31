// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Tanda1Base} from "./QuatriviumTanda1.t.sol";

/// Batch 2: a default is not erased. The debt stays until the borrower pays it (whenever,
/// in installments or in full); the 24 h count from the payment that closes; 30 days after
/// due date the benefits freeze; `liquidate` only writes off in the accounting.
contract QuatriviumTanda2Test is Tanda1Base {
    address internal complice = address(0xC0FFEE);

    function setUp() public {
        _deploy(false);
        _seed(10_000 ether);
    }

    function _pide(address who, uint256 level) internal returns (bool ok) {
        vm.prank(who, who);
        (ok,) = address(credit).call(abi.encodeWithSignature("requestLoan(address,uint256)", tok, level));
    }

    function _liquida(address caller, address borrower) internal returns (bool ok) {
        vm.prank(caller, caller);
        (ok,) = address(credit).call(abi.encodeWithSignature("liquidate(address,address)", borrower, tok));
    }

    function _vencerMas(address who, uint256 extra) internal {
        (,, uint256 venc,,,) = credit.accounts(who);
        vm.warp(venc + extra);
    }

    function _pool() internal view returns (uint256) {
        return credit.totalLiquidity(tok) + credit.insuranceFund(tok);
    }

    /// QA-C-01: the 3-default PoC at level 10 (+300 LUSD to the borrower, -315 to the pool) no longer pays.
    function test_impago_no_se_borra_con_liquidate() public {
        address ana = _user("ana", address(0));
        credit.forceLevel(ana, 10);
        uint256 poolAntes = _pool();
        uint256 anaAntes = token.balanceOf(ana);
        _borrow(ana, 0);
        (,, uint256 total,) = credit.outstandingDebt(ana);
        assertEq(total, 134 ether);
        _vencerMas(ana, 30 days + 1);
        uint256 c0 = token.balanceOf(complice);
        assertTrue(_liquida(complice, ana), "castigo a los 30 days");
        (,, uint256 sigue,) = credit.outstandingDebt(ana);
        assertEq(sigue, total, "la deuda sigue tras liquidate");
        assertEq(token.balanceOf(complice) - c0, 5 ether, "prize del 5 % del insurance");
        assertTrue(credit.delinquent(ana), "sigue delinquentNow");
        vm.warp(vm.getBlockTimestamp() + 48 hours);
        assertFalse(_pide(ana, 0), "segundo prestamo bloqueado");
        assertFalse(_liquida(complice, ana), "un solo castigo por prestamo");

        token.mint(ana, total);
        vm.prank(ana, ana);
        credit.repayLoan(tok, total);
        assertFalse(credit.delinquent(ana), "paid deja de ser delinquentNow");
        assertEq(int256(token.balanceOf(ana)) - int256(anaAntes) - int256(total), -34 ether, "ana no gana: pierde el interest");
        assertGe(_pool(), poolAntes, "el pool recupera el principal");
        _assertNav();
        assertFalse(_pide(ana, 0), "24 h since el payment");
        vm.warp(vm.getBlockTimestamp() + 24 hours);
        assertTrue(_pide(ana, 0), "pasadas 24 h returnsToPool a pedir");
        (uint256 level,,) = credit.progressOf(ana);
        assertEq(level, 10, "conserva el level");
    }

    /// Self-liquidation from another wallet now collects nothing.
    function test_autoliquidacion_sin_ganancia() public {
        address ana = _user("ana", address(0));
        address otra = makeAddr("ana-2");
        credit.forceLevel(ana, 10);
        _borrow(ana, 0);
        _vencerMas(ana, 30 days + 1);
        uint256 antes = token.balanceOf(otra);
        assertTrue(_liquida(otra, ana));
        assertEq(token.balanceOf(otra) - antes, 5 ether, "prize de la segunda billetera");
    }

    /// The 24 h count from the payment that closes, not from the request.
    function test_cooldown_desde_el_pago() public {
        address bea = _user("bea", address(0));
        _borrow(bea, 1);
        _vencerMas(bea, 0);
        _payAll(bea);
        assertFalse(_pide(bea, 1), "recien paid no pide");
        vm.warp(vm.getBlockTimestamp() + 24 hours - 1);
        assertFalse(_pide(bea, 1), "a 24 h menos 1 s no pide");
        vm.warp(vm.getBlockTimestamp() + 1);
        assertTrue(_pide(bea, 1), "a las 24 h pide");
    }

    /// 30 days after due date the benefits freeze, even if nobody flags it.
    function test_congelado_a_30_dias_sin_marcar() public {
        address parent = _user("parent", address(0));
        _borrow(parent, 1);
        _vencerMas(parent, 30 days);
        assertFalse(credit.isDistributionFrozen(parent), "dentro del mes de gracia");
        vm.warp(vm.getBlockTimestamp() + 1);
        assertTrue(credit.isDistributionFrozen(parent), "congelado a los 30 days del dueAt");
        _payAll(parent);
        assertFalse(credit.isDistributionFrozen(parent), "paid se descongela");
    }

    /// The fixed penalty lands after 30 days, once only, even if it is flagged later.
    function test_castigo_de_moroso_marcado_descuenta_reputacion() public {
        address eva = _user("eva", address(0));
        _borrow(eva, 1);
        _vencerMas(eva, 1);
        credit.flagDefaultIfOverdue(eva);
        assertEq(credit.reputation(eva), 100, "sin penaltyAmount dentro de la gracia");
        assertFalse(_liquida(complice, eva), "liquidate espera los 30 days");
        _vencerMas(eva, 30 days + 1);
        assertTrue(_liquida(complice, eva));
        assertEq(credit.reputation(eva), 0, "penaltyAmount fija pasada la gracia");
        assertEq(credit.penaltiesApplied(eva), credit.defaultPenalty(), "una sola penaltyAmount");
        assertEq(credit.lateRepayments(eva), 1, "un impago contado una vez");
        credit.flagDefaultIfOverdue(eva);
        assertEq(credit.penaltiesApplied(eva), credit.defaultPenalty(), "no se repite");
    }

    /// The first liquidation, after 30 days and with no prior flag, applies the penalty once only.
    function test_liquidacion_pasado_dia_30_sin_marca_previa() public {
        address eva = _user("eva31", address(0));
        _borrow(eva, 1);
        uint256 rep = credit.reputation(eva);
        (,, uint256 venc,,,) = credit.accounts(eva);
        assertEq(credit.lateRepayments(eva), 0);
        vm.warp(venc + 30 days + 1);
        assertFalse(credit.delinquent(eva), "nadie la marco");
        assertTrue(_liquida(complice, eva), "primera liquidacion tardia");
        assertTrue(credit.delinquent(eva));
        assertEq(credit.lateRepayments(eva), 1);
        assertEq(credit.reputation(eva), 0, "penaltyAmount fija en la misma liquidacion");
        assertEq(credit.penaltiesApplied(eva), credit.defaultPenalty());
        (uint256 level,,) = credit.progressOf(eva);
        assertEq(level, 1, "el level no baja");
        assertFalse(_liquida(complice, eva), "no se puede liquidar otra vez");
        assertEq(credit.penaltiesApplied(eva), credit.defaultPenalty(), "la penaltyAmount no se duplica");
        credit.flagDefaultIfOverdue(eva);
        assertEq(credit.penaltiesApplied(eva), credit.defaultPenalty());
        assertEq(rep, 100);
    }

    /// On day 45, with no prior flag, the payment charges 200 plus 15 days x 10 x level.
    function test_pago_dia_45_sin_marca_cobra_fija_y_diaria() public {
        address eva = _user("eva45", address(0));
        credit.forceLevel(eva, 4);
        _borrow(eva, 0);
        (uint256 level,,) = credit.progressOf(eva);
        assertEq(level, 4, "el level del prestamo");
        assertFalse(credit.delinquent(eva));
        uint256 antes = credit.reputation(eva);
        _vencerMas(eva, 45 days);
        uint256 penaltyAmount = credit.defaultPenalty() + 150 * level;
        _payAll(eva);
        assertEq(credit.penaltiesApplied(eva), penaltyAmount, "200 + 150 por level");
        assertEq(credit.reputation(eva), antes > penaltyAmount ? antes - penaltyAmount : 0, "se descuenta la penaltyAmount");
        assertEq(credit.lateRepayments(eva), 1);
        assertFalse(credit.delinquent(eva), "pagar cierra la mora");
    }

    /// Flagging on day 45 and paying later leaves the same penalty, never counted twice.
    function test_marcar_dia_45_y_pagar_no_duplica_la_quita() public {
        address eva = _user("eva45b", address(0));
        credit.forceLevel(eva, 4);
        _borrow(eva, 0);
        (uint256 level,,) = credit.progressOf(eva);
        _vencerMas(eva, 45 days);
        credit.flagDefaultIfOverdue(eva);
        uint256 penaltyAmount = credit.defaultPenalty() + 150 * level;
        assertEq(credit.penaltiesApplied(eva), penaltyAmount, "marca y penaltyAmount diaria juntas");
        assertEq(credit.lateRepayments(eva), 1);
        assertTrue(credit.delinquent(eva));
        _payAll(eva);
        assertEq(credit.penaltiesApplied(eva), penaltyAmount, "el payment no returnsToPool a cobrar");
        assertEq(credit.lateRepayments(eva), 1, "un solo impago");
        assertFalse(credit.delinquent(eva));
    }

    /// Paying the whole debt before day 30 does not apply the fixed penalty.
    function test_pago_antes_de_30_dias_no_quita_reputacion() public {
        address eva = _user("eva30", address(0));
        _borrow(eva, 1);
        (,, uint256 total,) = credit.outstandingDebt(eva);
        (,, uint256 venc,,,) = credit.accounts(eva);
        uint256 rep = credit.reputation(eva);
        _vencerMas(eva, 20 days + 1);
        assertFalse(_liquida(complice, eva), "liquidate espera los 30 days");
        token.mint(eva, total);
        vm.prank(eva, eva);
        credit.repayLoan(tok, total);
        assertEq(credit.reputation(eva), rep, "payment antes de 30 days");
        assertFalse(credit.delinquent(eva));
        vm.warp(venc + 30 days + 7 days);
        assertEq(credit.reputation(eva), rep, "despues de la gracia ya no hay mora que castigar");
        assertEq(credit.penaltiesApplied(eva), 0);
    }

    /// A written-off borrower stays delinquent: cannot enter the Reserve.
    function test_castigado_no_entra_en_reserva() public {
        address ana = _user("ana", address(0));
        credit.forceLevel(ana, 10);
        _borrow(ana, 0);
        _vencerMas(ana, 30 days + 1);
        assertTrue(_liquida(complice, ana));
        token.mint(ana, 10 ether);
        vm.prank(ana, ana);
        (bool ok,) = address(reserve).call(abi.encodeWithSignature("lock(uint256)", 10 ether));
        assertFalse(ok, "delinquentNow reputationPunished no bloquea en Reserva");
    }

    /// Write-off after a partial payment and recovery in two payments: exact outstanding and NAV.
    function test_castigo_tras_parcial_y_recuperacion_exacta() public {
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
        vm.prank(a, a);
        credit.repayLoan(tok, 27600000000000000000);
        _vencerMas(a, 30 days + 1);
        uint256 poolAntes = _pool();
        assertTrue(_liquida(complice, a));
        (,, uint256 sigue,) = credit.outstandingDebt(a);
        assertEq(sigue, total, "la deuda sigue tras liquidate");
        assertEq(poolAntes - _pool(), 42000000000000000000, "castigo 40 + prize 5 % (2)");
        assertEq(credit.outstandingLoans(tok), 1 ether, "outstanding sin el reputationPunished");
        _assertNav();
        vm.startPrank(a, a);
        credit.repayLoan(tok, 27600000000000000000);
        credit.repayLoan(tok, total - 55200000000000000000);
        vm.stopPrank();
        (, uint256 activo,,,,) = credit.accounts(a);
        assertEq(activo, 0, "cerrado");
        assertEq(credit.outstandingLoans(tok), 1 ether, "outstanding exacto");
        _assertNav();
    }

    /// Fuzz: partial payments, write-off and recovery. Zero drift and exact NAV.
    function testFuzz_castigo_y_recuperacion(uint256 level, uint256 s1, uint256 s2) public {
        level = bound(level, 8, 40);
        address w = _user("w", address(0));
        _borrow(w, 1);
        address a = _user("a", address(0));
        credit.forceLevel(a, level);
        _borrow(a, level);
        (,, uint256 total,) = credit.outstandingDebt(a);
        token.mint(a, total);
        (,, uint8 tot,,) = credit.repaymentPlans(a);
        if (s1 % 2 == 0) {
            vm.prank(a, a);
            credit.repayLoan(tok, bound(s1, total / tot, total - 1));
        }
        _vencerMas(a, 30 days + 1);
        assertTrue(_liquida(complice, a));
        (,, uint256 sigue,) = credit.outstandingDebt(a);
        assertEq(sigue, total, "la deuda sigue tras liquidate");
        vm.startPrank(a, a);
        for (uint256 i = 0; i < 14; i++) {
            (, uint256 activo,,,,) = credit.accounts(a);
            if (activo == 0) break;
            (uint128 pag,, uint8 t, uint8 pgs,) = credit.repaymentPlans(a);
            uint256 rest = total - pag;
            uint256 left = t > pgs ? t - pgs : 1;
            uint256 cuota = left <= 1 ? rest : rest / left;
            if (cuota == 0) cuota = 1;
            credit.repayLoan(tok, bound(uint256(keccak256(abi.encode(s2, i))), cuota, rest));
        }
        vm.stopPrank();
        (, uint256 act,,,,) = credit.accounts(a);
        assertEq(act, 0, "cerrado");
        assertEq(credit.outstandingLoans(tok), 1 ether, "deriva");
        _assertNav();
    }
}
