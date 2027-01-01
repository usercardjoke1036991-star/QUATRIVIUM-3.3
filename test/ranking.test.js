const { expect } = require('chai');
const { ethers } = require('hardhat');
const { deployProtocol, seedPool, registerAndFund, expectAmt } = require('./helpers.cjs');

const REFERIDOS = 0;
const PRESTAMOS = 1;
const RACHA = 2;
const NIVEL = 3;
const PERIOD = 30 * 24 * 60 * 60;

/** Salta al primer segundo del periodo siguiente: el mes queda cerrado y la ventana de rescate aún no abre. */
async function jumpToNextPeriod(periodo) {
  const latest = await ethers.provider.getBlock('latest');
  const target = (Number(periodo) + 1) * PERIOD + 1;
  const delta = target - Number(latest.timestamp);
  if (delta > 0) {
    await ethers.provider.send('evm_increaseTime', [delta]);
    await ethers.provider.send('evm_mine');
  }
}

describe('QuatriviumRanking - tablas, puntos, hucha y reclamo', function () {
  it('anota las métricas por el puesto y no cuenta dos veces a la misma persona', async () => {
    const { token, contract, ranking, owner, user, extra } = await deployProtocol();
    await seedPool(token, contract, owner, '500');
    await registerAndFund(token, contract, user);
    await registerAndFund(token, contract, extra, '20', user.address);

    await ranking.connect(user).join();
    expect(await ranking.placeOf(user.address, REFERIDOS)).to.equal(1n);
    expect(await ranking.placeOf(user.address, PRESTAMOS)).to.equal(0n);
    expect(await ranking.placeOf(user.address, NIVEL)).to.equal(1n);
    expect(await ranking.pointsOf(user.address)).to.equal(1200n);
    expect(await ranking.participantCount()).to.equal(1n);

    await ranking.connect(user).join();
    expect(await ranking.placeOf(user.address, REFERIDOS)).to.equal(1n);
    expect(await ranking.pointsOf(user.address)).to.equal(1200n);
    expect(await ranking.participantCount()).to.equal(1n);
  });

  it('multiplica los puntos con cada umbral alcanzado hasta por tres', async () => {
    const { ranking } = await deployProtocol();
    expect(await ranking.threshold(REFERIDOS, 0, 0)).to.equal(5n);
    expect(await ranking.threshold(REFERIDOS, 0, 4)).to.equal(1000n);
    expect(await ranking.threshold(PRESTAMOS, 0, 0)).to.equal(ethers.parseUnits('100', 18));
    expect(await ranking.threshold(RACHA, 0, 2)).to.equal(100n);
    expect(await ranking.threshold(NIVEL, 0, 4)).to.equal(200n);
    expect(await ranking.multiplierBps(REFERIDOS, 0, 4n)).to.equal(10000n);
    expect(await ranking.multiplierBps(REFERIDOS, 0, 5n)).to.equal(12500n);
    expect(await ranking.multiplierBps(REFERIDOS, 0, 25n)).to.equal(15000n);
    expect(await ranking.multiplierBps(REFERIDOS, 0, 100n)).to.equal(20000n);
    expect(await ranking.multiplierBps(REFERIDOS, 0, 400n)).to.equal(25000n);
    expect(await ranking.multiplierBps(REFERIDOS, 0, 1000n)).to.equal(30000n);
    expect(await ranking.multiplierBps(PRESTAMOS, 0, ethers.parseUnits('500', 18))).to.equal(
      15000n
    );
  });

  it('reparte cada tabla en cuatro divisiones de cien puestos con sus propias marcas', async () => {
    const { ranking } = await deployProtocol();
    expect(await ranking.BOARD_SIZE()).to.equal(400n);
    expect(await ranking.DIVISION_SIZE()).to.equal(100n);
    expect(await ranking.DIVISION_COUNT()).to.equal(4n);
    expect(await ranking.divisionOf(0)).to.equal(4n);
    expect(await ranking.divisionOf(1)).to.equal(0n);
    expect(await ranking.divisionOf(100)).to.equal(0n);
    expect(await ranking.divisionOf(101)).to.equal(1n);
    expect(await ranking.divisionOf(200)).to.equal(1n);
    expect(await ranking.divisionOf(201)).to.equal(2n);
    expect(await ranking.divisionOf(300)).to.equal(2n);
    expect(await ranking.divisionOf(301)).to.equal(3n);
    expect(await ranking.divisionOf(400)).to.equal(3n);
    expect(await ranking.divisionOf(401)).to.equal(4n);
    expect(await ranking.threshold(REFERIDOS, 1, 0)).to.equal(10n);
    expect(await ranking.threshold(REFERIDOS, 2, 0)).to.equal(20n);
    expect(await ranking.threshold(REFERIDOS, 3, 0)).to.equal(40n);
    expect(await ranking.threshold(REFERIDOS, 3, 4)).to.equal(8000n);
    expect(await ranking.threshold(REFERIDOS, 4, 0)).to.equal(0n);
    expect(await ranking.threshold(NIVEL, 3, 0)).to.equal(120n);
    expect(await ranking.multiplierBps(REFERIDOS, 0, 5n)).to.equal(12500n);
    expect(await ranking.multiplierBps(REFERIDOS, 1, 5n)).to.equal(10000n);
    expect(await ranking.multiplierBps(REFERIDOS, 1, 10n)).to.equal(12500n);
    expect(await ranking.multiplierBps(PRESTAMOS, 1, ethers.parseUnits('500', 18))).to.equal(
      12500n
    );
  });

  it('guarda el 25 % del alta en la hucha y el bote nunca pasa de ella', async () => {
    const { token, contract, ranking, owner, user } = await deployProtocol();
    await seedPool(token, contract, owner, '500');
    await registerAndFund(token, contract, user);

    const dos = ethers.parseUnits('2', 18);
    const hucha = (dos - dos / 20n) / 4n;
    const enCredit = await contract.prizePool(await token.getAddress());
    expect(String(enCredit)).to.equal(String(hucha));
    expectAmt(await ranking.prizePool(), hucha);
    expectAmt(await ranking.pot(), hucha);
  });

  it('no cobra quien no llega al nivel 15', async () => {
    const { token, contract, ranking, owner, user } = await deployProtocol();
    await seedPool(token, contract, owner, '500');
    await registerAndFund(token, contract, user);
    await ranking.connect(user).join();
    const periodo = await ranking.currentPeriod();
    expect(await ranking.isEligible(user.address)).to.equal(false);
    expect(await ranking.prizeOf(user.address, periodo)).to.equal(0n);
    // El mes en curso no se reclama: primero tiene que cerrar.
    await expect(ranking.connect(user).claim(periodo)).to.be.revertedWithCustomError(
      ranking,
      'InvalidPeriod'
    );
    await jumpToNextPeriod(periodo);
    await expect(ranking.connect(user).claim(periodo)).to.be.revertedWithCustomError(
      ranking,
      'NotEligible'
    );
  });

  it('cobra el nivel 15 una sola vez y el rescate espera 30 días y vence a los 60', async () => {
    const { token, contract, ranking, owner, user, extra } = await deployProtocol({
      harness: true,
    });
    await seedPool(token, contract, owner, '500');
    await registerAndFund(token, contract, user);
    await registerAndFund(token, contract, extra, '20', user.address);
    await contract.forceLevel(user.address, 15);
    await ranking.connect(user).join();
    expect(await ranking.isEligible(user.address)).to.equal(true);

    const periodo = await ranking.currentPeriod();
    // El mes se cierra antes de reclamar: en curso no se paga.
    await jumpToNextPeriod(periodo);
    await ranking.closePeriod(periodo);
    const premio = await ranking.prizeOf(user.address, periodo);
    expect(premio).to.be.greaterThan(0n);

    await expect(
      ranking.connect(extra).claimFor(user.address, periodo)
    ).to.be.revertedWithCustomError(ranking, 'ClaimWindowClosed');

    const antes = await token.balanceOf(user.address);
    await ranking.connect(user).claim(periodo);
    expectAmt((await token.balanceOf(user.address)) - antes, premio);
    expect(await ranking.claimed(periodo, user.address)).to.equal(true);
    await expect(ranking.connect(user).claim(periodo)).to.be.revertedWithCustomError(
      ranking,
      'AlreadyClaimed'
    );

    // Pasados 30 días del cierre, el rescate ya puede entrar y encuentra el premio cobrado.
    await ethers.provider.send('evm_increaseTime', [30 * 24 * 60 * 60 + 1]);
    await ethers.provider.send('evm_mine');
    await expect(
      ranking.connect(extra).claimFor(user.address, periodo)
    ).to.be.revertedWithCustomError(ranking, 'AlreadyClaimed');

    // A los 60 días el premio caduca y la ventana se cierra.
    await ethers.provider.send('evm_increaseTime', [30 * 24 * 60 * 60]);
    await ethers.provider.send('evm_mine');
    await expect(
      ranking.connect(extra).claimFor(user.address, periodo)
    ).to.be.revertedWithCustomError(ranking, 'ClaimWindowClosed');
  });

  it('el rescate de otro deja el 10 % al que cobra y el bote se fija al cerrar el mes', async () => {
    const { token, contract, ranking, owner, user, extra } = await deployProtocol({
      harness: true,
    });
    await seedPool(token, contract, owner, '500');
    await registerAndFund(token, contract, user);
    await registerAndFund(token, contract, extra, '20', user.address);
    await contract.forceLevel(user.address, 15);
    await ranking.connect(user).join();

    const periodo = await ranking.currentPeriod();
    await ethers.provider.send('evm_increaseTime', [31 * 24 * 60 * 60]);
    await ethers.provider.send('evm_mine');
    await ranking.closePeriod(periodo);
    expect(await ranking.lockedPot(periodo)).to.be.greaterThan(0n);
    expect(await ranking.lockedPoints(periodo)).to.be.greaterThan(0n);

    await ethers.provider.send('evm_increaseTime', [30 * 24 * 60 * 60 + 1]);
    await ethers.provider.send('evm_mine');
    const premio = await ranking.prizeOf(user.address, periodo);
    const comision = (premio * 1000n) / 10000n;
    const antesGanador = await token.balanceOf(user.address);
    const antesCobrador = await token.balanceOf(extra.address);
    await ranking.connect(extra).claimFor(user.address, periodo);
    expectAmt((await token.balanceOf(user.address)) - antesGanador, premio - comision);
    expectAmt((await token.balanceOf(extra.address)) - antesCobrador, comision);
  });
});
