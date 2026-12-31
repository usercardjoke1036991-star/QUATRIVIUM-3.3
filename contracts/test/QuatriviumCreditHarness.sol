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
        address ranking_,
        address cobro_
    ) QuatriviumCredit(usdt, admins_, famaHermano_, sequencerFeed_, ranking_, cobro_) {}

    function forceNivel(address usuario, uint256 nivel) external {
        progresoUsuarios[usuario].nivelActual = nivel;
    }

    function forceHito(address usuario, uint256 hito) external {
        hitoCobrado[usuario] = hito;
    }

    /// @dev Deja el préstamo al día y sube el nivel como en un pago a tiempo real.
    function forcePagoATiempo(address deudor, uint256 solicitudes, uint256 monto, uint256 vencimiento)
        external
    {
        progresoUsuarios[deudor].solicitudesCompletadas = solicitudes;
        usuarios[deudor].montoActivo = monto;
        usuarios[deudor].vencimiento = vencimiento;
        _subirNivelSiATiempo(deudor, true);
    }
}
