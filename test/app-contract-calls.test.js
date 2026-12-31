const fs = require('fs');
const path = require('path');
const { expect } = require('chai');

/**
 * Candado de la interfaz app ↔ contratos.
 * 1) Todo método invocado sobre una variable que es un Contract debe existir en el ABI con el que se creó.
 * 2) Los métodos que la app pasa como texto a la interfaz (encodeFunctionData, decodeFunctionResult,
 *    getFunction, quotedFunds) deben existir en algún ABI.
 * 3) Ningún nombre de método retirado (del renombrado al inglés o de etapas cerradas) puede volver a
 *    aparecer como acceso sobre un Contract ni como método en texto.
 * 4) Ningún campo de retorno de struct con nombre retirado puede volver a leerse.
 */

const root = path.join(__dirname, '..');
const APP_DIRS = [
  'app',
  'components',
  'hooks',
  'services',
  'utils',
  'constants',
  'theme',
  'profile',
  'wallet',
];

// Métodos propios de ethers v6 Contract (no viven en el ABI).
const ETHERS_CONTRACT_API = new Set([
  'interface',
  'getAddress',
  'connect',
  'target',
  'runner',
  'filters',
  'queryFilter',
  'on',
  'once',
  'off',
  'removeAllListeners',
  'listenerCount',
  'listeners',
  'waitForDeployment',
  'deploymentTransaction',
  'staticCall',
  'send',
  'estimateGas',
  'populateTransaction',
  'getFunction',
  'call',
]);

// Nombres que usaban los contratos antes del renombrado al inglés o en etapas cerradas.
const RETIRED_CONTRACT_NAMES = [
  'valorLp',
  'certificadoFirma',
  'obtenerDeuda',
  'planPago',
  'usuarios',
  'humanosVerificados',
  'ownerList',
  'redGenealogica',
  'obtenerTasaInteresActual',
  'prestamosCerrados',
  'esMoroso',
  'FAMA_POR_DIA_RACHA',
  'FAMA_CANJE_POR_USDT',
  'FAMA_POR_REFERIDO_L1',
  'pagarRegistro',
  'pagarVerificacion',
  'hitoCobrado',
  'pagarPrestamo',
  'pedirPrestamo',
  'cobradorListo',
  'retirarLiquidez',
  'registrarHumanoConPadre',
  'marcarMorosoSiVencido',
  'liberarSelloPrimera',
  'proponerFundador',
  'aplicarFundador',
  'cancelarFundador',
  'pausarPrestamosNuevos',
  'depositarLiquidez',
  'puestoDe',
  'reclamado',
  'cerrarPeriodo',
  'canjearFamaRed',
  'acreditarRachaAlta',
  'cobrarBonoRacha',
  'famaVisible',
  'famaRed',
  'famaRacha',
  'rachaAltaContada',
  'famaRedEstado',
  'boostPausado',
  'guardianes',
  'isGuardian',
  'liquidarBoostComision',
  'setCredit',
  'reservaPrimera',
  'reservaPrimeraExpira',
  'pedirCredito',
  'destroy',
  'setNivel',
  'setMorosidad',
  'pagarHucha',
  'bonoDeHito',
];

const RETIRED_FIELDS = [
  'puntosReputacion',
  'pagadosATiempo',
  'totalPenalizaciones',
  'bonosCobrados',
  'puntosPorReferido',
  'montoActivo',
  'monedaActivo',
  'venceCuota',
  'pagosRealizados',
  'interesPendiente',
  'saldoDeuda',
];

function walk(dir, out = []) {
  const abs = path.join(root, dir);
  if (!fs.existsSync(abs)) return out;
  for (const entry of fs.readdirSync(abs, { withFileTypes: true })) {
    const rel = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(rel, out);
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(rel);
  }
  return out;
}

function read(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

function appFiles() {
  const out = [];
  for (const dir of APP_DIRS) {
    for (const rel of walk(dir)) out.push(rel);
  }
  return [...new Set(out)];
}

/** Nombre del ABI → conjunto de métodos que declara. */
function arrayBody(src, start) {
  let depth = 0;
  for (let i = start; i < src.length; i += 1) {
    if (src[i] === '[') depth += 1;
    else if (src[i] === ']') {
      depth -= 1;
      if (depth === 0) return src.slice(start, i);
    }
  }
  return '';
}

/** Nombre del ABI → conjunto de métodos que declara. */
function loadAbis() {
  const map = new Map();
  for (const rel of [...walk('constants'), ...walk('services')]) {
    const src = read(rel);
    for (const decl of src.matchAll(/(?:export\s+)?const\s+(\w+_ABI)\b[^=]*=\s*\[/g)) {
      const start = src.indexOf('[', decl.index + decl[0].length - 1);
      const body = arrayBody(src, start);
      const names = new Set();
      for (const m of body.matchAll(/'(function\s+)([A-Za-z0-9_]+)\s*\(/g)) names.add(m[2]);
      if (!map.has(decl[1])) map.set(decl[1], new Set());
      for (const n of names) map.get(decl[1]).add(n);
    }
  }
  map.set(
    'ERC20_ABI',
    new Set([
      'balanceOf',
      'allowance',
      'approve',
      'decimals',
      'transfer',
      'transferFrom',
      'totalSupply',
    ])
  );
  return map;
}

/** Variables de contrato del archivo → nombre de su ABI. */
function contractVars(src, abis, rel) {
  const vars = new Map();
  for (const m of src.matchAll(
    /(?:const|let|var)\s+(\w+)\s*=\s*new\s+Contract\(\s*[^,]+,\s*(\w+)\s*,/g
  )) {
    if (abis.has(m[2])) vars.set(m[1], m[2]);
  }
  if (rel.endsWith('services/quatriviumCreditService.ts')) {
    for (const m of src.matchAll(/(?:const|let)\s+(\w+)\s*=\s*contractWith\(/g))
      vars.set(m[1], 'CONTRACT_ABI');
  }
  for (const m of src.matchAll(/\b(\w+Contract)\b/g)) {
    if (!vars.has(m[1]) && abis.has('CONTRACT_ABI')) vars.set(m[1], 'CONTRACT_ABI');
  }
  return vars;
}

describe('interfaz app ↔ contratos', function () {
  const abis = loadAbis();
  const files = appFiles();
  const allNames = new Set();
  for (const set of abis.values()) for (const name of set) allNames.add(name);

  it('todo método invocado sobre un Contract existe en el ABI con el que se creó', function () {
    const problems = [];
    for (const rel of files) {
      const src = read(rel);
      const vars = contractVars(src, abis, rel);
      for (const [varName, abiName] of vars) {
        const abi = abis.get(abiName);
        if (!abi) continue;
        const re = new RegExp(
          `\\b${varName}\\s*\\.\\s*([A-Za-z_][A-Za-z0-9_]*)\\s*(?:\\.\\s*(?:staticCall|send|populateTransaction|estimateGas)\\s*)?\\(`,
          'g'
        );
        for (const m of src.matchAll(re)) {
          const method = m[1];
          if (ETHERS_CONTRACT_API.has(method)) continue;
          if (!abi.has(method))
            problems.push(`${rel}: ${varName}.${method}() no existe en ${abiName}`);
        }
      }
      for (const m of src.matchAll(
        /contractWith\(.*?\)\s*\.\s*([A-Za-z_][A-Za-z0-9_]*)\s*(?:\.\s*(?:staticCall|send|populateTransaction|estimateGas)\s*)?\(/g
      )) {
        const method = m[1];
        if (ETHERS_CONTRACT_API.has(method)) continue;
        if (!abis.get('CONTRACT_ABI').has(method)) {
          problems.push(`${rel}: contractWith().${method}() no existe en CONTRACT_ABI`);
        }
      }
    }
    expect(problems, problems.join('\n')).to.deep.equal([]);
  });

  it('métodos pasados como texto a la interfaz existen en algún ABI y no son nombres retirados', function () {
    const problems = [];
    const patterns = [
      /encodeFunctionData\(\s*'([A-Za-z0-9_]+)'/g,
      /decodeFunctionResult\(\s*'([A-Za-z0-9_]+)'/g,
      /getFunction\(\s*'([A-Za-z0-9_]+)'/g,
      /agreedUint(?:At)?\(\s*[^,]+,\s*'([A-Za-z0-9_]+)'/g,
      /id\(\s*'([A-Za-z0-9_]+)\([^']*\)'\s*\)/g,
      /method:\s*'([A-Za-z0-9_]+)'/g,
    ];
    for (const rel of files) {
      const src = read(rel);
      for (const re of patterns) {
        for (const m of src.matchAll(re)) {
          const name = m[1];
          const isMethodSlot = re.source.startsWith('method');
          if (RETIRED_CONTRACT_NAMES.includes(name)) {
            problems.push(`${rel}: '${name}' es un nombre retirado`);
            continue;
          }
          if (isMethodSlot) {
            // method: 'x' se usa también para cosas que no son contratos (password, pin, POST, eth_*).
            // Solo se vigilan los nombres de método con forma camelCase de contrato.
            if (!/^[a-z][A-Za-z0-9]*$/.test(name) || !/[A-Z]/.test(name)) continue;
          }
          if (!allNames.has(name)) problems.push(`${rel}: '${name}' no existe en ningún ABI`);
        }
      }
    }
    expect(problems, problems.join('\n')).to.deep.equal([]);
  });

  it('no queda ningún nombre retirado como acceso sobre un Contract', function () {
    const problems = [];
    for (const rel of files) {
      const src = read(rel);
      const vars = contractVars(src, abis, rel);
      for (const varName of vars.keys()) {
        for (const name of RETIRED_CONTRACT_NAMES) {
          const re = new RegExp(`\\b${varName}\\s*\\.\\s*${name}\\b`, 'g');
          if (re.test(src)) problems.push(`${rel}: ${varName}.${name} es un nombre retirado`);
        }
      }
    }
    expect(problems, problems.join('\n')).to.deep.equal([]);
  });

  it('no queda ningún campo retirado de struct de contrato', function () {
    const problems = [];
    for (const rel of files) {
      const src = read(rel);
      for (const field of RETIRED_FIELDS) {
        const re = new RegExp(`\\.${field}\\b`, 'g');
        if (re.test(src)) problems.push(`${rel}: .${field} es un campo retirado de contrato`);
      }
    }
    expect(problems, problems.join('\n')).to.deep.equal([]);
  });

  it('los campos leídos de un Result usan los nombres de la ABI', function () {
    const reserva = read('services/reservaService.ts');
    expect(reserva).to.include('pos.since');
    expect(reserva).to.include('pos.active');
    expect(reserva).to.include('pos.inNetwork');
    expect(reserva).to.not.include('pos.desde');
    expect(reserva).to.not.include('pos.activa');
    expect(reserva).to.not.include('pos.enRed');
    const config = read('constants/reservaConfig.ts');
    expect(config).to.include('uint256 principal, uint256 since, bool active, bool inNetwork');
  });
});
