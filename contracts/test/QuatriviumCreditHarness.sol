// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {QuatriviumCredit} from "../QuatriviumCredit.sol";

/// @dev Solo tests: fuerza el nivel de progreso para probar bonos de hito.
contract QuatriviumCreditHarness is QuatriviumCredit {
    constructor(
        address usdt,
        address[] memory admins_,
        address famaHermano_,
        address sequencerFeed_,
        address ranking_
    ) QuatriviumCredit(usdt, admins_, famaHermano_, sequencerFeed_, ranking_) {}

    function forceNivel(address usuario, uint256 nivel) external {
        progresoUsuarios[usuario].nivelActual = nivel;
    }

    function forceHito(address usuario, uint256 hito) external {
        hitoCobrado[usuario] = hito;
    }

    function forceSolicitudes(address usuario, uint256 n) external {
        progresoUsuarios[usuario].solicitudesCompletadas = n;
    }

    function forceLoanClock(address usuario, uint256 monto, uint256 vencimiento) external {
        usuarios[usuario].montoActivo = monto;
        usuarios[usuario].vencimiento = vencimiento;
    }

    function forcePagoATiempo(address deudor) external {
        _subirNivelSiATiempo(deudor, true);
    }
}
