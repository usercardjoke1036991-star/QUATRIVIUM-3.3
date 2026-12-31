// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

interface ICreditAlta {
    function fundador() external view returns (address);
    function cobro() external view returns (address);
    function pagarVerificacion(address token_, uint256 amount) external;
    function humanosVerificados(address) external view returns (bool);
    function redGenealogica(address usuario)
        external
        view
        returns (address padre, bool bonoActivacionCobrado);
}

interface IReservaAlta {
    function onAlta(uint256 monto) external;
}

interface ICobroAlta {
    function siguiente(uint8 via) external returns (address);
}

interface IFamaRachaAlta {
    function acreditarRachaAlta(address hijo) external;
}

/// @title QuatriviumAlta
/// @notice Alta única de 15 LUSD. Con código: 10 al invitador, 2 al fondo de crédito,
///         1 al fundador, 1 de bienvenida al nuevo usuario y 1 a Reserva.
///         Sin código: 12 al fundador, 2 al fondo de crédito y 1 a Reserva.
///         Sin pausa ni attester.
contract QuatriviumAlta is ReentrancyGuard {
    using SafeERC20 for IERC20;

    uint256 public constant TOTAL_ALTA = 15e18;
    uint256 public constant AL_INVITADOR = 10e18;
    uint256 public constant AL_FUNDADOR_CON_CODIGO = 1e18;
    uint256 public constant AL_FUNDADOR_SIN_CODIGO = 12e18;
    uint256 public constant BIENVENIDA = 1e18;
    uint256 public constant AL_FONDO = 2e18;
    uint256 public constant AL_RESERVA = 1e18;

    IERC20 public immutable token;
    ICreditAlta public immutable credit;
    address public immutable reserva;
    mapping(address => bool) public registroHecho;
    /// @notice Mientras se llama a Credit, el sello se anota a este usuario y no a quien llama.
    address public cargoDe;
    /// @notice El alta se pagó con código de invitación; habilita el día de racha del invitador.
    mapping(address => bool) public altaConCodigo;
    /// @notice FamaCaja enlazada: suma el día de racha del invitador en la misma transacción.
    address public immutable famaCaja;

    error DestinoCero();
    error SoloEOA();
    error YaRegistro();
    error SinRegistro();
    error InvitadorInvalido();

    event RegistroPagado(address indexed usuario);
    event InvitadorPagado(
        address indexed invitador,
        address indexed usuario,
        uint256 monto,
        address indexed token
    );
    event BienvenidaPagada(address indexed usuario, uint256 monto, address indexed token);

    constructor(address token_, address credit_, address reserva_, address famaCaja_) {
        if (
            token_ == address(0) || credit_ == address(0) || reserva_ == address(0)
                || famaCaja_ == address(0)
        ) revert DestinoCero();
        token = IERC20(token_);
        credit = ICreditAlta(credit_);
        reserva = reserva_;
        famaCaja = famaCaja_;
    }

    function pagarRegistro(address invitador) external nonReentrant {
        if (msg.sender != tx.origin || msg.sender.code.length != 0) revert SoloEOA();
        if (registroHecho[msg.sender]) revert YaRegistro();
        address fundador = credit.fundador();
        if (fundador == address(0)) revert DestinoCero();

        bool conCodigo = invitador != address(0);
        if (msg.sender == fundador) {
            if (conCodigo) revert InvitadorInvalido();
        } else {
            if (!credit.humanosVerificados(msg.sender)) revert SinRegistro();
            (address padre, ) = credit.redGenealogica(msg.sender);
            if (conCodigo) {
                if (invitador == msg.sender) revert InvitadorInvalido();
                if (invitador != fundador && !registroHecho[invitador]) revert InvitadorInvalido();
                if (padre != invitador) revert InvitadorInvalido();
            } else if (padre != fundador) {
                revert InvitadorInvalido();
            }
        }

        token.safeTransferFrom(msg.sender, address(this), TOTAL_ALTA);
        registroHecho[msg.sender] = true;
        // El 1 o 12 LUSD de la fundadora lo cobra el turno de altas en QuatriviumCobro (via 0).
        address cobrador = ICobroAlta(credit.cobro()).siguiente(0);
        if (cobrador == address(0)) revert DestinoCero();
        if (conCodigo) {
            token.safeTransfer(invitador, AL_INVITADOR);
            token.safeTransfer(msg.sender, BIENVENIDA);
            token.safeTransfer(cobrador, AL_FUNDADOR_CON_CODIGO);
        } else {
            token.safeTransfer(cobrador, AL_FUNDADOR_SIN_CODIGO);
        }
        token.safeTransfer(reserva, AL_RESERVA);
        IReservaAlta(reserva).onAlta(AL_RESERVA);
        cargoDe = msg.sender;
        token.forceApprove(address(credit), AL_FONDO);
        credit.pagarVerificacion(address(token), AL_FONDO);
        cargoDe = address(0);

        if (conCodigo) altaConCodigo[msg.sender] = true;
        if (conCodigo && famaCaja != address(0)) {
            // El día de racha del invitador se suma aquí, sin depender de la app.
            try IFamaRachaAlta(famaCaja).acreditarRachaAlta(msg.sender) {} catch {}
        }
        emit RegistroPagado(msg.sender);
        if (conCodigo) {
            emit InvitadorPagado(invitador, msg.sender, AL_INVITADOR, address(token));
            emit BienvenidaPagada(msg.sender, BIENVENIDA, address(token));
        }
    }
}
