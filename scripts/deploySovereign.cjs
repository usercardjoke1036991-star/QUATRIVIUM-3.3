const { ethers } = require('hardhat');
const { getLinkedCreditFactory } = require('./linkCredit.cjs');

const ZERO = '0x0000000000000000000000000000000000000000';
const SEQUENCER_ARBITRUM_ONE = '0xFdB631F5EE196F0ed6FAa767959853A9F217697D';

function hasCode(code) {
  return Boolean(code) && code !== '0x' && code !== '0x0';
}

/**
 * En Arbitrum One el fundador (admin 0) tiene que ser una billetera normal, sin código.
 * Nada de Safe: el relevo de la fundadora y los cambios de la lista del cobro
 * los votan 2 de 3 admins con 72 h. Sepolia y la red local no llaman a esta función.
 */
async function assertFounderWallet(provider, founder) {
  if (!provider || typeof provider.getCode !== 'function') {
    throw new Error(
      'Arbitrum One exige un proveedor para comprobar que la billetera del fundador no es un contrato.'
    );
  }
  const code = await provider.getCode(founder);
  if (hasCode(code)) {
    throw new Error(
      'Arbitrum One exige que el fundador (admin 0) sea una billetera normal, sin código.'
    );
  }
}

function assertDeployConfig(cfg) {
  const chainId = Number(cfg.chainId);
  const founder = String(cfg.founder || '');
  const admins = cfg.admins || [];
  const cobradores = cfg.cobradores || [];
  if (!ethers.isAddress(founder) || founder === ZERO) {
    throw new Error('La billetera del fundador es obligatoria.');
  }
  if (admins.length !== 3) {
    throw new Error('Hacen falta exactamente 3 admins.');
  }
  if (admins[0].toLowerCase() !== founder.toLowerCase()) {
    throw new Error('El primer admin es la billetera del fundador, no quien despliega.');
  }
  if (admins.some((row) => !ethers.isAddress(row) || row === ZERO)) {
    throw new Error('Admin inválido.');
  }
  if (cobradores.length !== 3) {
    throw new Error('Hacen falta exactamente 3 billeteras cobradoras.');
  }
  if (cobradores.some((row) => !ethers.isAddress(row) || row === ZERO)) {
    throw new Error('Billetera cobradora inválida.');
  }
  if (new Set(cobradores.map((row) => row.toLowerCase())).size !== 3) {
    throw new Error('Las 3 billeteras cobradoras tienen que ser distintas.');
  }
  if (cobradores[0].toLowerCase() !== founder.toLowerCase()) {
    throw new Error('La primera billetera cobradora es la de la fundadora.');
  }
  const feed = cfg.sequencerFeed == null ? '' : String(cfg.sequencerFeed);
  if (chainId === 42161) {
    if (cfg.confirmFounder !== 'yes') {
      throw new Error('Arbitrum One exige CONFIRM_FOUNDER_WALLET=yes.');
    }
    if (!ethers.isAddress(feed) || feed.toLowerCase() !== SEQUENCER_ARBITRUM_ONE.toLowerCase()) {
      throw new Error('Arbitrum One exige el feed oficial del sequencer.');
    }
  } else if (chainId !== 31337 && chainId !== 421614) {
    throw new Error('Red no soportada.');
  } else if (feed && feed !== ZERO && !ethers.isAddress(feed)) {
    throw new Error('Feed del sequencer inválido.');
  }
  return {
    chainId,
    founder,
    admins,
    cobradores,
    sequencerFeed: feed || ZERO,
    token: cfg.token,
    feeCollector: cfg.feeCollector || founder,
  };
}

async function deploySovereign(cfg) {
  const ready = assertDeployConfig(cfg);
  if (ready.chainId === 42161) {
    const provider = cfg.provider || cfg.signer?.provider;
    await assertFounderWallet(provider, ready.founder);
  }
  const signer = cfg.signer;
  const nonce = await ethers.provider.getTransactionCount(signer.address);
  // Nonce +0 es la librería QuatriviumFamaLib (linkCredit.cjs la despliega primero).
  const famaAddr = ethers.getCreateAddress({ from: signer.address, nonce: nonce + 1 });
  const cobroAddr = ethers.getCreateAddress({ from: signer.address, nonce: nonce + 2 });
  const creditAddr = ethers.getCreateAddress({ from: signer.address, nonce: nonce + 3 });
  const reservaAddr = ethers.getCreateAddress({ from: signer.address, nonce: nonce + 4 });
  const altaAddr = ethers.getCreateAddress({ from: signer.address, nonce: nonce + 5 });
  const rankingAddr = ethers.getCreateAddress({ from: signer.address, nonce: nonce + 6 });

  const factory = await getLinkedCreditFactory(ethers);
  const Fama = await ethers.getContractFactory('QuatriviumFamaCaja', signer);
  const fama = await Fama.deploy(ready.token, creditAddr, altaAddr, reservaAddr);
  await fama.waitForDeployment();
  const Cobro = await ethers.getContractFactory('QuatriviumCobro', signer);
  const cobro = await Cobro.deploy(creditAddr, ready.cobradores, [
    creditAddr,
    altaAddr,
    reservaAddr,
  ]);
  await cobro.waitForDeployment();
  const credit = await factory
    .connect(signer)
    .deploy(
      ready.token,
      ready.admins,
      await fama.getAddress(),
      ready.sequencerFeed,
      rankingAddr,
      cobroAddr
    );
  await credit.waitForDeployment();
  const Reserva = await ethers.getContractFactory('QuatriviumReserva', signer);
  const reserva = await Reserva.deploy(
    ready.token,
    ready.founder,
    creditAddr,
    famaAddr,
    altaAddr,
    ready.admins
  );
  await reserva.waitForDeployment();
  const Alta = await ethers.getContractFactory('QuatriviumAlta', signer);
  const alta = await Alta.deploy(ready.token, creditAddr, reservaAddr, famaAddr);
  await alta.waitForDeployment();
  const Ranking = await ethers.getContractFactory('QuatriviumRanking', signer);
  const ranking = await Ranking.deploy(ready.token, creditAddr, famaAddr);
  await ranking.waitForDeployment();
  const Apk = await ethers.getContractFactory('QuatriviumApk', signer);
  const apk = await Apk.deploy(ready.founder);
  await apk.waitForDeployment();

  if ((await fama.getAddress()).toLowerCase() !== famaAddr.toLowerCase()) {
    throw new Error('la dirección de fama no coincide');
  }
  if ((await cobro.getAddress()).toLowerCase() !== cobroAddr.toLowerCase()) {
    throw new Error('la dirección de Cobro no coincide');
  }
  if ((await credit.getAddress()).toLowerCase() !== creditAddr.toLowerCase()) {
    throw new Error('la dirección de Credit no coincide');
  }
  if ((await ranking.getAddress()).toLowerCase() !== rankingAddr.toLowerCase()) {
    throw new Error('la dirección de Ranking no coincide');
  }
  return { credit, fama, cobro, reserva, alta, ranking, apk, sequencerFeed: ready.sequencerFeed };
}

module.exports = {
  assertDeployConfig,
  assertFounderWallet,
  deploySovereign,
  SEQUENCER_ARBITRUM_ONE,
  ZERO,
};
