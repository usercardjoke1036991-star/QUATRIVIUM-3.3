// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface ICreditCobro {
    function admins(address) external view returns (bool);
}

/**
 * @title QuatriviumCobro
 * @notice Reparte lo que cobra la fundadora entre 3 billeteras por turno fijo por vía:
 *         altas (0), interés (1), donaciones (2) y Reserva (3). El turno gira 1 -> 2 -> 3 -> 1.
 *         Sin azar y sin tercios: cada pago va a una sola billetera.
 *         Solo el contrato que paga (Credit, Alta o Reserva) puede pedir el turno.
 *         Cambiar la lista: 2 de 3 admins de Credit y 72 h (las mismas firmas de Credit).
 *         Vive aparte de Credit por EIP-170.
 */
contract QuatriviumCobro {
    uint8 public constant VIAS = 4;
    uint256 public constant ESPERA = 72 hours;
    uint256 public constant CONFIRMAS = 2;

    ICreditCobro public immutable credit;
    /// @notice Las 3 billeteras que cobran por turno: [fundadora, receptora 2, receptora 3].
    address[3] public cobradores;
    /// @notice Turno actual de cada vía: 0 altas, 1 interés, 2 donaciones, 3 Reserva.
    uint8[4] public turno;
    /// @notice Contratos que pueden avanzar el turno: Credit, Alta y Reserva.
    mapping(address => bool) public pagador;

    struct Cambio {
        address[3] cobradores;
        uint256 eta;
        uint256 confirmaciones;
        bool ejecutado;
        bool cancelado;
    }

    uint256 public cambioCount;
    mapping(uint256 => Cambio) public cambios;
    mapping(uint256 => mapping(address => bool)) public confirmado;

    event TurnoCobrado(uint8 indexed via, address indexed cobrador, uint8 siguiente);
    event CobroPropuesto(uint256 indexed id, address indexed quien, uint256 eta);
    event CobroConfirmado(uint256 indexed id, address indexed quien, uint256 confirmaciones);
    event CobroCancelado(uint256 indexed id, address indexed quien);
    event CobradoresCambiados(uint256 indexed id);

    error NoAutorizado();
    error ViaInvalida();
    error ListaInvalida();
    error PropuestaCerrada();
    error AunNo();
    error VotosInsuficientes();
    error YaConfirmo();

    modifier onlyAdmin() {
        if (!ICreditCobro(credit).admins(msg.sender)) revert NoAutorizado();
        _;
    }

    constructor(address credit_, address[3] memory inicial, address[3] memory pagadores_) {
        if (credit_ == address(0)) revert ListaInvalida();
        credit = ICreditCobro(credit_);
        for (uint256 i; i < 3; ++i) {
            if (inicial[i] == address(0)) revert ListaInvalida();
            if (pagadores_[i] == address(0)) revert ListaInvalida();
            cobradores[i] = inicial[i];
            pagador[pagadores_[i]] = true;
        }
    }

    /// @notice Quién cobraría ahora por esa vía, sin avanzar el turno.
    function actual(uint8 via) external view returns (address) {
        if (via >= VIAS) revert ViaInvalida();
        return cobradores[turno[via]];
    }

    /// @notice Avanza el turno de la vía y devuelve a quién hay que pagarle.
    ///         Solo lo llama el contrato que paga (Credit, Alta o Reserva).
    function siguiente(uint8 via) external returns (address destino) {
        if (!pagador[msg.sender]) revert NoAutorizado();
        if (via >= VIAS) revert ViaInvalida();
        uint8 t = turno[via];
        destino = cobradores[t];
        uint8 siguienteTurno = t == 2 ? 0 : t + 1;
        turno[via] = siguienteTurno;
        emit TurnoCobrado(via, destino, siguienteTurno);
    }

    function proponer(address[3] calldata nuevos) external onlyAdmin returns (uint256 id) {
        _validar(nuevos);
        id = ++cambioCount;
        uint256 eta = block.timestamp + ESPERA;
        cambios[id] = Cambio({
            cobradores: nuevos,
            eta: eta,
            confirmaciones: 1,
            ejecutado: false,
            cancelado: false
        });
        confirmado[id][msg.sender] = true;
        emit CobroPropuesto(id, msg.sender, eta);
    }

    function confirmar(uint256 id) external onlyAdmin {
        Cambio storage c = cambios[id];
        if (c.eta == 0 || c.ejecutado || c.cancelado) revert PropuestaCerrada();
        if (confirmado[id][msg.sender]) revert YaConfirmo();
        confirmado[id][msg.sender] = true;
        c.confirmaciones += 1;
        emit CobroConfirmado(id, msg.sender, c.confirmaciones);
    }

    function cancelar(uint256 id) external onlyAdmin {
        Cambio storage c = cambios[id];
        if (c.eta == 0 || c.ejecutado || c.cancelado) revert PropuestaCerrada();
        c.cancelado = true;
        emit CobroCancelado(id, msg.sender);
    }

    function ejecutar(uint256 id) external onlyAdmin {
        Cambio storage c = cambios[id];
        if (c.eta == 0 || c.ejecutado || c.cancelado) revert PropuestaCerrada();
        if (block.timestamp < c.eta) revert AunNo();
        if (c.confirmaciones < CONFIRMAS) revert VotosInsuficientes();
        c.ejecutado = true;
        for (uint256 i; i < 3; ++i) {
            cobradores[i] = c.cobradores[i];
        }
        emit CobradoresCambiados(id);
    }

    function _validar(address[3] calldata lista) internal pure {
        for (uint256 i; i < 3; ++i) {
            if (lista[i] == address(0)) revert ListaInvalida();
        }
    }
}
