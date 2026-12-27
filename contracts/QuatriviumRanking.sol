// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

interface ICreditRanking {
    function referidosDirectos(address usuario) external view returns (uint32);
    function pagadoTotal(address usuario) external view returns (uint256);
    function progresoUsuarios(address usuario)
        external
        view
        returns (uint256 nivelActual, uint256 solicitudesCompletadas, uint256 ultimoPrestamoTimestamp);
    function esMoroso(address usuario) external view returns (bool);
    function totalLiquidity(address token) external view returns (uint256);
    function outstandingLoans(address token) external view returns (uint256);
    function huchaPremios(address token) external view returns (uint256);
    function pagarHucha(address token, address to, uint256 amount) external;
}

interface IFamaRachaRanking {
    function diasRacha(address usuario) external view returns (uint32);
}

/// @title QuatriviumRanking
/// @notice Clasificación de cuatro tablas de cuatrocientos puestos. Cada tabla tiene cuatro
///         divisiones de cien puestos: I (1–100), II (101–200), III (201–300) y IV (301–400).
///         La métrica solo ordena y abre marcas; los puntos salen del puesto (401 − puesto) y
///         las marcas alcanzadas multiplican los puntos de esa tabla. Cada división tiene su
///         propia escalera de marcas: la división I usa la base de la tabla y cada división
///         hacia abajo la duplica. El premio del mes se reparte en proporción a los puntos de
///         quien puede cobrar (nivel 15 en adelante y sin mora).
/// @dev Sin administradores. El dinero del premio vive en la hucha del núcleo
///      (`QuatriviumCredit.huchaPremios`), que se llena con el 25 % de lo que entra al fondo.
///      Nada de este contrato puede tocar el capital del fondo de préstamos.
contract QuatriviumRanking is ReentrancyGuard {
    uint8 public constant TABLA_REFERIDOS = 0;
    uint8 public constant TABLA_PRESTAMOS = 1;
    uint8 public constant TABLA_RACHA = 2;
    uint8 public constant TABLA_NIVEL = 3;
    uint256 public constant TABLAS = 4;
    /// @notice Puestos de cada tabla: cuatro divisiones de cien.
    uint256 public constant TAMANO = 400;
    /// @notice Puestos de cada división.
    uint256 public constant DIVISION = 100;
    /// @notice Divisiones de cada tabla: I, II, III y IV.
    uint256 public constant DIVISIONES = 4;
    /// @notice Debajo de este nivel el puesto se guarda pero no suma para el premio.
    uint256 public constant NIVEL_MINIMO = 15;
    /// @notice 0,5 % de la caja libre por encima del suelo del 20 %.
    uint256 public constant BOTE_BP = 50;
    uint256 public constant PISO_BP = 2000;
    /// @notice Días tras cerrar el mes antes de que otro pueda cobrar por usted.
    uint256 public constant RESCATE_DIAS = 30;
    /// @notice Días tras cerrar el mes en que el premio deja de existir y queda en la hucha.
    uint256 public constant VENCE_DIAS = 60;
    /// @notice Comisión del que cobra por otro, descontada del premio del ganador.
    uint256 public constant COMISION_BP = 1000;
    /// @notice El mes del ranking son 30 días exactos.
    uint256 public constant PERIODO = 30 days;

    address public immutable token;
    address public immutable credit;
    address public immutable fama;

    mapping(uint8 => address[400]) private _tablas;
    /// @notice Huecos llenos de cada tabla: los puestos 1..largo están ocupados.
    uint256[4] private _largo;
    /// @notice Puesto 1..400 de cada persona en cada tabla. Cero si está fuera.
    mapping(address => mapping(uint8 => uint256)) public puestoDe;
    /// @notice Mejor métrica vista de cada persona en cada tabla. Nunca baja.
    mapping(address => uint256[4]) private _metrica;
    mapping(address => bool) private _enAlguna;
    address[] private _participantes;
    /// @notice Premio del mes ya cobrado.
    mapping(uint256 => mapping(address => bool)) public reclamado;
    /// @notice Bote del mes, fijado cuando alguien reclama después de cerrar el mes.
    mapping(uint256 => uint256) public boteFijado;
    mapping(uint256 => uint256) public puntosFijados;
    mapping(uint256 => bool) private _cerrado;

    event RankingEntrada(address indexed usuario, uint256 referidos, uint256 pagado, uint256 racha, uint256 nivel);
    event TablaActualizada(uint8 indexed tabla, address indexed usuario, uint256 metrica, uint256 puesto);
    event PeriodoCerrado(uint256 indexed periodo, uint256 bote, uint256 puntos);
    event PremioReclamado(
        uint256 indexed periodo,
        address indexed ganador,
        address indexed cobrador,
        uint256 monto,
        uint256 comision
    );

    error DestinoCero();
    error PeriodoInvalido();
    error FueraDePlazo();
    error YaReclamado();
    error NoElegible();
    error NadaQuePagar();

    constructor(address token_, address credit_, address fama_) {
        if (token_ == address(0) || credit_ == address(0) || fama_ == address(0)) revert DestinoCero();
        token = token_;
        credit = credit_;
        fama = fama_;
    }

    // ---------------------------------------------------------------- divisiones

    /// @notice División de un puesto: 0 = I (1–100), 1 = II, 2 = III y 3 = IV (301–400).
    /// @dev Fuera de la tabla devuelve DIVISIONES, que no tiene marcas ni puntos.
    function divisionDe(uint256 puesto) public pure returns (uint8) {
        if (puesto == 0 || puesto > TAMANO) return uint8(DIVISIONES);
        return uint8((puesto - 1) / DIVISION);
    }

    // ---------------------------------------------------------------- umbrales

    /// @notice Escalera base de marcas de cada tabla: la de la división I.
    function umbralBase(uint8 tabla, uint8 escalon) public pure returns (uint256) {
        if (escalon > 4) return 0;
        if (tabla == TABLA_REFERIDOS) {
            uint256[5] memory t = [uint256(5), 25, 100, 400, 1000];
            return t[escalon];
        }
        if (tabla == TABLA_PRESTAMOS) {
            uint256[5] memory t = [uint256(100e18), 500e18, 2000e18, 10000e18, 50000e18];
            return t[escalon];
        }
        if (tabla == TABLA_RACHA) {
            uint256[5] memory t = [uint256(7), 30, 100, 200, 365];
            return t[escalon];
        }
        uint256[5] memory t = [uint256(15), 30, 60, 100, 200];
        return t[escalon];
    }

    /// @notice Marca de una división: la base de la tabla se duplica por cada división hacia abajo.
    function umbral(uint8 tabla, uint8 division, uint8 escalon) public pure returns (uint256) {
        if (division >= DIVISIONES) return 0;
        return umbralBase(tabla, escalon) << division;
    }

    /// @notice Tramo que suma cada marca alcanzada: +0,25 · +0,25 · +0,5 · +0,5 · +0,5.
    function escalonBp(uint8 escalon) public pure returns (uint256) {
        if (escalon == 0) return 2500;
        if (escalon == 1) return 2500;
        if (escalon == 2 || escalon == 3 || escalon == 4) return 5000;
        return 0;
    }

    /// @notice Multiplicador en puntos básicos: 10.000 (×1) hasta 30.000 (×3).
    function multiplicadorBp(uint8 tabla, uint8 division, uint256 metrica) public pure returns (uint256 mult) {
        mult = 10000;
        for (uint8 i = 0; i < 5; ++i) {
            uint256 u = umbral(tabla, division, i);
            if (u != 0 && metrica >= u) mult += escalonBp(i);
        }
    }

    // ------------------------------------------------------------------ tablas

    /// @notice Lectura de las cuatro métricas en los contratos de origen.
    function metricaDe(address usuario)
        public
        view
        returns (uint32 referidos, uint256 pagado, uint32 racha, uint256 nivel, bool moroso)
    {
        ICreditRanking nucleo = ICreditRanking(credit);
        referidos = nucleo.referidosDirectos(usuario);
        pagado = nucleo.pagadoTotal(usuario);
        (uint256 n, , ) = nucleo.progresoUsuarios(usuario);
        nivel = n == 0 ? 1 : n;
        moroso = nucleo.esMoroso(usuario);
        racha = IFamaRachaRanking(fama).diasRacha(usuario);
    }

    /// @notice Anota la métrica de quien llama y lo coloca en las cuatro tablas.
    function entrar() external nonReentrant {
        (uint32 refs, uint256 pagado, uint32 dias, uint256 nivel, ) = metricaDe(msg.sender);
        uint256[4] memory m = [uint256(refs), pagado, uint256(dias), nivel];
        for (uint8 t = 0; t < TABLAS; ++t) {
            if (m[t] > _metrica[msg.sender][t]) _metrica[msg.sender][t] = m[t];
            if (_metrica[msg.sender][t] > 0) _colocar(t, msg.sender, _metrica[msg.sender][t]);
        }
        emit RankingEntrada(msg.sender, m[0], m[1], m[2], m[3]);
    }

    /// @dev La fila siempre queda llena desde el puesto 1: el hueco se corre para abajo.
    ///      El valor de cada puesto es la mejor métrica guardada, así que no se repite aparte;
    ///      el bucle solo recorre los huecos llenos (`_largo`), no los cuatrocientos.
    function _colocar(uint8 t, address who, uint256 valor) internal {
        address[400] storage fila = _tablas[t];
        uint256 largo = _largo[t];
        uint256 actual = puestoDe[who][t];
        uint256 desde = TAMANO;
        if (actual != 0) {
            uint256 idx = actual - 1;
            for (uint256 i = idx; i + 1 < largo; ++i) {
                fila[i] = fila[i + 1];
            }
            fila[largo - 1] = address(0);
            largo -= 1;
            puestoDe[who][t] = 0;
            desde = idx;
        }

        uint256 pos = largo;
        for (uint256 i = 0; i < largo; ++i) {
            if (_metrica[fila[i]][t] < valor) {
                pos = i;
                break;
            }
        }
        if (pos >= TAMANO) {
            _largo[t] = largo;
            _reindexar(t, desde, largo);
            _revisarParticipacion(who);
            return;
        }
        if (pos < desde) desde = pos;

        address salio = largo == TAMANO ? fila[TAMANO - 1] : address(0);
        uint256 fin = largo < TAMANO ? largo : TAMANO - 1;
        for (uint256 i = fin; i > pos; --i) {
            fila[i] = fila[i - 1];
        }
        fila[pos] = who;
        if (largo < TAMANO) largo += 1;
        _largo[t] = largo;
        if (salio != address(0) && salio != who) puestoDe[salio][t] = 0;
        _reindexar(t, desde, largo);
        _revisarParticipacion(salio);
        _revisarParticipacion(who);
        emit TablaActualizada(t, who, valor, pos + 1);
    }

    function _reindexar(uint8 t, uint256 desde, uint256 largo) internal {
        address[400] storage fila = _tablas[t];
        for (uint256 i = desde; i < largo; ++i) {
            puestoDe[fila[i]][t] = i + 1;
        }
    }

    function _estaEnTabla(address who) internal view returns (bool) {
        for (uint8 t = 0; t < TABLAS; ++t) {
            if (puestoDe[who][t] != 0) return true;
        }
        return false;
    }

    function _revisarParticipacion(address who) internal {
        if (who == address(0)) return;
        bool dentro = _estaEnTabla(who);
        if (dentro && !_enAlguna[who]) {
            _enAlguna[who] = true;
            _participantes.push(who);
        } else if (!dentro && _enAlguna[who]) {
            _enAlguna[who] = false;
            uint256 n = _participantes.length;
            for (uint256 i = 0; i < n; ++i) {
                if (_participantes[i] == who) {
                    _participantes[i] = _participantes[n - 1];
                    _participantes.pop();
                    break;
                }
            }
        }
    }

    /// @notice La fila de una tabla, del puesto 1 al 400.
    function tabla(uint8 t) external view returns (address[400] memory) {
        return _tablas[t];
    }

    function participantes() external view returns (uint256) {
        return _participantes.length;
    }

    // ------------------------------------------------------------------ puntos

    /// @notice (401 − puesto) × multiplicador de la división de ese puesto. Fuera del top 400: cero.
    function puntosDe(address who) public view returns (uint256 total) {
        for (uint8 t = 0; t < TABLAS; ++t) {
            uint256 p = puestoDe[who][t];
            if (p == 0 || p > TAMANO) continue;
            uint8 division = divisionDe(p);
            uint256 mult = multiplicadorBp(t, division, _metrica[who][t]);
            total += ((TAMANO + 1 - p) * mult) / 10000;
        }
    }

    /// @notice Solo cobra desde el nivel 15 y sin mora.
    function elegible(address who) public view returns (bool) {
        ICreditRanking nucleo = ICreditRanking(credit);
        (uint256 nivel, , ) = nucleo.progresoUsuarios(who);
        return nivel >= NIVEL_MINIMO && !nucleo.esMoroso(who);
    }

    function puntosElegibles() public view returns (uint256 total) {
        uint256 n = _participantes.length;
        for (uint256 i = 0; i < n; ++i) {
            address who = _participantes[i];
            if (!elegible(who)) continue;
            total += puntosDe(who);
        }
    }

    // ------------------------------------------------------------------- bote

    function hucha() public view returns (uint256) {
        return ICreditRanking(credit).huchaPremios(token);
    }

    function _cajaLibre() internal view returns (uint256) {
        ICreditRanking nucleo = ICreditRanking(credit);
        uint256 liq = nucleo.totalLiquidity(token);
        uint256 out = nucleo.outstandingLoans(token);
        return liq > out ? liq - out : 0;
    }

    /// @notice Bote del mes: 0,5 % de la caja libre sobre el 20 %, nunca más que la hucha.
    function bote() public view returns (uint256) {
        uint256 caja = _cajaLibre();
        uint256 piso = (ICreditRanking(credit).totalLiquidity(token) * PISO_BP) / 10000;
        if (caja <= piso) return 0;
        uint256 tope = ((caja - piso) * BOTE_BP) / 10000;
        uint256 h = hucha();
        return tope < h ? tope : h;
    }

    function periodoActual() public view returns (uint256) {
        return block.timestamp / PERIODO;
    }

    /// @dev Fija el bote y los puntos de un mes ya cerrado. Lo puede llamar cualquiera.
    function cerrarPeriodo(uint256 periodo) public {
        if (periodo >= periodoActual()) revert PeriodoInvalido();
        if (_cerrado[periodo]) return;
        _cerrado[periodo] = true;
        boteFijado[periodo] = bote();
        puntosFijados[periodo] = puntosElegibles();
        emit PeriodoCerrado(periodo, boteFijado[periodo], puntosFijados[periodo]);
    }

    function _boteYTotal(uint256 periodo) internal view returns (uint256 boteP, uint256 totalP) {
        if (periodo == periodoActual()) return (bote(), puntosElegibles());
        return (boteFijado[periodo], puntosFijados[periodo]);
    }

    /// @notice Lo que le toca a una persona en un mes, en LUSD (18 decimales).
    function premioDe(address who, uint256 periodo) public view returns (uint256) {
        if (periodo > periodoActual()) return 0;
        if (block.timestamp >= (periodo + 1) * PERIODO + VENCE_DIAS * 1 days) return 0;
        if (!elegible(who)) return 0;
        (uint256 boteP, uint256 totalP) = _boteYTotal(periodo);
        if (boteP == 0 || totalP == 0) return 0;
        uint256 monto = (boteP * puntosDe(who)) / totalP;
        uint256 h = hucha();
        return monto > h ? h : monto;
    }

    /// @notice Cobra el premio del mes. Solo el propio ganador.
    function reclamar(uint256 periodo) external nonReentrant {
        if (periodo > periodoActual()) revert PeriodoInvalido();
        if (block.timestamp >= (periodo + 1) * PERIODO + VENCE_DIAS * 1 days) revert FueraDePlazo();
        if (periodo < periodoActual()) cerrarPeriodo(periodo);
        if (reclamado[periodo][msg.sender]) revert YaReclamado();
        if (!elegible(msg.sender)) revert NoElegible();
        uint256 monto = premioDe(msg.sender, periodo);
        if (monto == 0) revert NadaQuePagar();
        reclamado[periodo][msg.sender] = true;
        ICreditRanking(credit).pagarHucha(token, msg.sender, monto);
        emit PremioReclamado(periodo, msg.sender, msg.sender, monto, 0);
    }

    /// @notice Cobra por otro a los 30 días sin reclamar. La comisión sale de su premio.
    function reclamarPor(address who, uint256 periodo) external nonReentrant {
        if (periodo > periodoActual()) revert PeriodoInvalido();
        uint256 desde = (periodo + 1) * PERIODO + RESCATE_DIAS * 1 days;
        if (block.timestamp < desde) revert FueraDePlazo();
        if (block.timestamp >= (periodo + 1) * PERIODO + VENCE_DIAS * 1 days) revert FueraDePlazo();
        if (periodo < periodoActual()) cerrarPeriodo(periodo);
        if (reclamado[periodo][who]) revert YaReclamado();
        uint256 monto = premioDe(who, periodo);
        if (monto == 0) revert NadaQuePagar();
        uint256 comision = (monto * COMISION_BP) / 10000;
        reclamado[periodo][who] = true;
        ICreditRanking(credit).pagarHucha(token, who, monto - comision);
        if (comision > 0) ICreditRanking(credit).pagarHucha(token, msg.sender, comision);
        emit PremioReclamado(periodo, who, msg.sender, monto, comision);
    }
}
