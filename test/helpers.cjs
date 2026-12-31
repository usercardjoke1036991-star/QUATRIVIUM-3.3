const { ethers } = require('hardhat');
const { getLinkedCreditFactory } = require('../scripts/linkCredit.cjs');

async function deployFamaAndCredit(
  factory,
  tokenAddr,
  owner,
  feeBp,
  admins,
  confirms,
  sequencerOpt,
  cobradoresOpt
) {
  let sequencerAddress = sequencerOpt;
  let sequencer = null;
  if (sequencerAddress == null) {
    const Aggregator = await ethers.getContractFactory('MockV3Aggregator');
    sequencer = await Aggregator.deploy(0, 0);
    const block = await ethers.provider.getBlock('latest');
    // Ronda real: answer 0 (arriba) con marcas en el pasado, no "ahora" disfrazado de cero.
    const marca = block.timestamp - 7200;
    await sequencer.setRound(1, 0, marca, marca, 1);
    sequencerAddress = await sequencer.getAddress();
  }
  const nonce = await ethers.provider.getTransactionCount(owner.address);
  const famaAddr = ethers.getCreateAddress({ from: owner.address, nonce });
  const cobroAddr = ethers.getCreateAddress({ from: owner.address, nonce: nonce + 1 });
  const creditAddr = ethers.getCreateAddress({ from: owner.address, nonce: nonce + 2 });
  const reservaAddr = ethers.getCreateAddress({ from: owner.address, nonce: nonce + 3 });
  const altaAddr = ethers.getCreateAddress({ from: owner.address, nonce: nonce + 4 });
  const rankingAddr = ethers.getCreateAddress({ from: owner.address, nonce: nonce + 5 });
  const cobradores = cobradoresOpt || [owner.address, owner.address, owner.address];
  const Fama = await ethers.getContractFactory('QuatriviumFamaCaja');
  const fama = await Fama.deploy(tokenAddr, creditAddr, altaAddr, reservaAddr);
  await fama.waitForDeployment();
  const Cobro = await ethers.getContractFactory('QuatriviumCobro');
  const cobro = await Cobro.deploy(creditAddr, cobradores, [creditAddr, altaAddr, reservaAddr]);
  await cobro.waitForDeployment();
  if ((await cobro.getAddress()).toLowerCase() !== cobroAddr.toLowerCase()) {
    throw new Error('predicted Cobro address mismatch');
  }
  const contract = await factory.deploy(
    tokenAddr,
    admins,
    await fama.getAddress(),
    sequencerAddress,
    rankingAddr,
    cobroAddr
  );
  void feeBp;
  void confirms;
  await contract.waitForDeployment();
  if ((await contract.getAddress()).toLowerCase() !== creditAddr.toLowerCase()) {
    throw new Error('predicted Credit address mismatch');
  }
  const Reserva = await ethers.getContractFactory('QuatriviumReserva');
  const reserva = await Reserva.deploy(
    tokenAddr,
    owner.address,
    creditAddr,
    famaAddr,
    altaAddr,
    admins
  );
  await reserva.waitForDeployment();
  const Alta = await ethers.getContractFactory('QuatriviumAlta');
  const alta = await Alta.deploy(tokenAddr, creditAddr, reservaAddr, famaAddr);
  await alta.waitForDeployment();
  const Ranking = await ethers.getContractFactory('QuatriviumRanking');
  const ranking = await Ranking.deploy(tokenAddr, creditAddr, famaAddr);
  await ranking.waitForDeployment();
  if ((await ranking.getAddress()).toLowerCase() !== rankingAddr.toLowerCase()) {
    throw new Error('predicted Ranking address mismatch');
  }
  return { contract, fama, cobro, reserva, alta, ranking, sequencer };
}

async function deployProtocol(opts = {}) {
  const pegAnswer = opts.pegAnswer ?? 100000000;
  const feeBp = opts.feeBp ?? 500;
  const signers = await ethers.getSigners();
  const owner = signers[0];
  const user = signers[1];
  const extra = signers[2];

  const Token = await ethers.getContractFactory('ERC20Mock');
  const Aggregator = await ethers.getContractFactory('MockV3Aggregator');
  const QuatriviumCredit = await getLinkedCreditFactory(
    ethers,
    opts.harness ? 'QuatriviumCreditHarness' : 'QuatriviumCredit'
  );

  const token = await Token.deploy();
  const feed = await Aggregator.deploy(8, pegAnswer);
  const tokenAddr = await token.getAddress();
  const feedAddr = await feed.getAddress();
  const admins = opts.admins || [owner.address, user.address, extra.address];
  if (admins.length !== 3) {
    throw new Error('QuatriviumCredit exige exactamente 3 admins');
  }
  const confirms = 2;

  const { contract, fama, cobro, reserva, alta, ranking, sequencer } = await deployFamaAndCredit(
    QuatriviumCredit,
    tokenAddr,
    owner,
    feeBp,
    admins,
    confirms,
    undefined,
    opts.cobradores
  );

  const contractAddr = await contract.getAddress();
  return {
    token,
    feed,
    contract,
    fama,
    cobro,
    reserva,
    alta,
    ranking,
    sequencer,
    owner,
    user,
    extra,
    tokenAddr,
    feedAddr,
    contractAddr,
    signers,
  };
}

async function seedPool(token, contract, owner, amount = '500') {
  const contractAddr = await contract.getAddress();
  const tokenAddr = await token.getAddress();
  await token.mint(owner.address, ethers.parseUnits('10000', 18));
  await token.connect(owner).approve(contractAddr, ethers.MaxUint256);
  await contract.connect(owner).depositarLiquidez(tokenAddr, ethers.parseUnits(amount, 18));
}

async function qualifyCollector(token, contract, user) {
  const fama = await ethers.getContractAt('QuatriviumFamaCaja', await contract.famaHermano());
  const alta = await ethers.getContractAt('QuatriviumAlta', await fama.alta());
  const tokenAddr = await token.getAddress();
  const contractAddr = await contract.getAddress();
  if (!(await contract.humanosVerificados(user.address))) {
    await contract.connect(user).registrarHumanoConPadre(ethers.ZeroAddress);
  }
  await token.mint(user.address, ethers.parseUnits('20', 18));
  await token.connect(user).approve(contractAddr, ethers.MaxUint256);
  if (!(await alta.registroHecho(user.address))) {
    const nodo = await contract.redGenealogica(user.address);
    const padreReg = String(nodo.padre ?? nodo[0] ?? '');
    const fundador = await contract.fundador();
    const invitador =
      padreReg && padreReg.toLowerCase() !== String(fundador).toLowerCase()
        ? padreReg
        : ethers.ZeroAddress;
    await token.connect(user).approve(await alta.getAddress(), ethers.MaxUint256);
    await alta.connect(user).pagarRegistro(invitador);
  }
  if (!(await contract.l1Pagado(user.address))) {
    await contract.connect(user).solicitarPrestamo(tokenAddr, 1);
    const debt = await contract.obtenerDeuda(user.address);
    await contract.connect(user).pagarPrestamo(tokenAddr, debt.total);
    await ethers.provider.send('evm_increaseTime', [48 * 60 * 60]);
    await ethers.provider.send('evm_mine');
  }
}

async function registerAndFund(token, contract, user, amount = '50', padre = ethers.ZeroAddress) {
  const contractAddr = await contract.getAddress();
  await contract.connect(user).registrarHumanoConPadre(padre);
  await token.mint(user.address, ethers.parseUnits(amount, 18));
  await token.connect(user).approve(contractAddr, ethers.MaxUint256);
  const fama = await ethers.getContractAt('QuatriviumFamaCaja', await contract.famaHermano());
  const alta = await ethers.getContractAt('QuatriviumAlta', await fama.alta());
  if (!(await alta.registroHecho(user.address))) {
    const invitador =
      padre && String(padre).toLowerCase() !== ethers.ZeroAddress.toLowerCase()
        ? padre
        : ethers.ZeroAddress;
    await token.mint(user.address, ethers.parseUnits('15', 18));
    await token.connect(user).approve(await alta.getAddress(), ethers.MaxUint256);
    await alta.connect(user).pagarRegistro(invitador);
  }
}

async function proposeAndExecute(contract, signer, fragment, args = [], extraConfirmers = []) {
  const data = contract.interface.encodeFunctionData(fragment, args);
  const tx = await contract.connect(signer).proposeAdminAction(data);
  const receipt = await tx.wait();
  const parsed = receipt.logs
    .map((log) => {
      try {
        return contract.interface.parseLog(log);
      } catch {
        return null;
      }
    })
    .find((e) => e && e.name === 'AdminActionProposed');
  const id = parsed.args.id;
  for (const extra of extraConfirmers) {
    await contract.connect(extra).confirmAdminAction(id);
  }
  await ethers.provider.send('evm_increaseTime', [72 * 60 * 60]);
  await ethers.provider.send('evm_mine');
  await contract.connect(signer).executeAdminAction(id);
  return id;
}

async function drainToken(token, from, to) {
  const bal = await token.balanceOf(from.address);
  if (bal > 0n) {
    await token.connect(from).transfer(to.address, bal);
  }
}

async function assertNavInvariant(token, contract, tokenAddr, contractAddr) {
  const cash = await token.balanceOf(contractAddr);
  const outstanding = await contract.outstandingLoans(tokenAddr);
  const liquidity = await contract.totalLiquidity(tokenAddr);
  const fondo = await contract.fondoSeguro(tokenAddr);
  const hucha = await contract.huchaPremios(tokenAddr);
  expectAmt(cash + outstanding, liquidity + fondo + hucha);
}

function expectAmt(actual, expected) {
  const { expect } = require('chai');
  expect(BigInt(actual)).to.equal(BigInt(expected));
}

module.exports = {
  deployFamaAndCredit,
  deployProtocol,
  seedPool,
  registerAndFund,
  qualifyCollector,
  proposeAndExecute,
  drainToken,
  assertNavInvariant,
  expectAmt,
};
