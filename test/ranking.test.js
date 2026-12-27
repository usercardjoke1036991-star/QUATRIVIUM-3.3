const { expect } = require('chai');
const { ethers } = require('hardhat');
const { deployProtocol, seedPool, registerAndFund, expectAmt } = require('./helpers.cjs');

const REFERIDOS = 0;
const PRESTAMOS = 1;
const RACHA = 2;
const NIVEL = 3;

describe('QuatriviumRanking - tablas, puntos, hucha y reclamo', function () {
  it('anota las métricas por el puesto y no cuenta dos veces a la misma persona', async () => {
    const { token, contract, ranking, owner, user, extra } = await deployProtocol();
    await seedPool(token, contract, owner, '500');
    await registerAndFund(token, contract, user);
    await registerAndFund(token, contract, extra, '20', user.address);

    await ranking.connect(user).entrar();
    expect(await ranking.puestoDe(user.address, REFERIDOS)).to.equal(1n);
    expect(await ranking.puestoDe(user.address, PRESTAMOS)).to.equal(0n);
    expect(await ranking.puestoDe(user.address, NIVEL)).to.equal(1n);
    expect(await ranking.puntosDe(user.address)).to.equal(1200n);
    expect(await ranking.participantes()).to.equal(1n);

    await ranking.connect(user).entrar();
    expect(await ranking.puestoDe(user.address, REFERIDOS)).to.equal(1n);
    expect(await ranking.puntosDe(user.address)).to.equal(1200n);
    expect(await ranking.participantes()).to.equal(1n);
  });

  it('multiplica los puntos con cada umbral alcanzado hasta por tres', async () => {
    const { ranking } = await deployProtocol();
    expect(await ranking.umbral(REFERIDOS, 0, 0)).to.equal(5n);
    expect(await ranking.umbral(REFERIDOS, 0, 4)).to.equal(1000n);
    expect(await ranking.umbral(PRESTAMOS, 0, 0)).to.equal(ethers.parseUnits('100', 18));
    expect(await ranking.umbral(RACHA, 0, 2)).to.equal(100n);
    expect(await ranking.umbral(NIVEL, 0, 4)).to.equal(200n);
    expect(await ranking.multiplicadorBp(REFERIDOS, 0, 4n)).to.equal(10000n);
    expect(await ranking.multiplicadorBp(REFERIDOS, 0, 5n)).to.equal(12500n);
    expect(await ranking.multiplicadorBp(REFERIDOS, 0, 25n)).to.equal(15000n);
    expect(await ranking.multiplicadorBp(REFERIDOS, 0, 100n)).to.equal(20000n);
    expect(await ranking.multiplicadorBp(REFERIDOS, 0, 400n)).to.equal(25000n);
    expect(await ranking.multiplicadorBp(REFERIDOS, 0, 1000n)).to.equal(30000n);
    expect(await ranking.multiplicadorBp(PRESTAMOS, 0, ethers.parseUnits('500', 18))).to.equal(
      15000n
    );
  });

  it('reparte cada tabla en cuatro divisiones de cien puestos con sus propias marcas', async () => {
    const { ranking } = await deployProtocol();
    expect(await ranking.TAMANO()).to.equal(400n);
    expect(await ranking.DIVISION()).to.equal(100n);
    expect(await ranking.DIVISIONES()).to.equal(4n);
    expect(await ranking.divisionDe(0)).to.equal(4n);
    expect(await ranking.divisionDe(1)).to.equal(0n);
    expect(await ranking.divisionDe(100)).to.equal(0n);
    expect(await ranking.divisionDe(101)).to.equal(1n);
    expect(await ranking.divisionDe(200)).to.equal(1n);
    expect(await ranking.divisionDe(201)).to.equal(2n);
    expect(await ranking.divisionDe(300)).to.equal(2n);
    expect(await ranking.divisionDe(301)).to.equal(3n);
    expect(await ranking.divisionDe(400)).to.equal(3n);
    expect(await ranking.divisionDe(401)).to.equal(4n);
    expect(await ranking.umbral(REFERIDOS, 1, 0)).to.equal(10n);
    expect(await ranking.umbral(REFERIDOS, 2, 0)).to.equal(20n);
    expect(await ranking.umbral(REFERIDOS, 3, 0)).to.equal(40n);
    expect(await ranking.umbral(REFERIDOS, 3, 4)).to.equal(8000n);
    expect(await ranking.umbral(REFERIDOS, 4, 0)).to.equal(0n);
    expect(await ranking.umbral(NIVEL, 3, 0)).to.equal(120n);
    expect(await ranking.multiplicadorBp(REFERIDOS, 0, 5n)).to.equal(12500n);
    expect(await ranking.multiplicadorBp(REFERIDOS, 1, 5n)).to.equal(10000n);
    expect(await ranking.multiplicadorBp(REFERIDOS, 1, 10n)).to.equal(12500n);
    expect(await ranking.multiplicadorBp(PRESTAMOS, 1, ethers.parseUnits('500', 18))).to.equal(
      12500n
    );
  });

  it('guarda el 25 % del alta en la hucha y el bote nunca pasa de ella', async () => {
    const { token, contract, ranking, owner, user } = await deployProtocol();
    await seedPool(token, contract, owner, '500');
    await registerAndFund(token, contract, user);

    const dos = ethers.parseUnits('2', 18);
    const hucha = (dos - dos / 20n) / 4n;
    expectAmt(await contract.huchaPremios(await token.getAddress()), hucha);
    expectAmt(await ranking.hucha(), hucha);
    expectAmt(await ranking.bote(), hucha);
  });

  it('no cobra quien no llega al nivel 15', async () => {
    const { token, contract, ranking, owner, user } = await deployProtocol();
    await seedPool(token, contract, owner, '500');
    await registerAndFund(token, contract, user);
    await ranking.connect(user).entrar();
    const periodo = await ranking.periodoActual();
    expect(await ranking.elegible(user.address)).to.equal(false);
    expect(await ranking.premioDe(user.address, periodo)).to.equal(0n);
    await expect(ranking.connect(user).reclamar(periodo)).to.be.revertedWithCustomError(
      ranking,
      'NoElegible'
    );
  });

  it('cobra el nivel 15 una sola vez y el rescate espera 30 días y vence a los 60', async () => {
    const { token, contract, ranking, owner, user, extra } = await deployProtocol({
      harness: true,
    });
    await seedPool(token, contract, owner, '500');
    await registerAndFund(token, contract, user);
    await registerAndFund(token, contract, extra, '20', user.address);
    await contract.forceNivel(user.address, 15);
    await ranking.connect(user).entrar();
    expect(await ranking.elegible(user.address)).to.equal(true);

    const periodo = await ranking.periodoActual();
    const premio = await ranking.premioDe(user.address, periodo);
    expect(premio).to.be.greaterThan(0n);

    await expect(
      ranking.connect(extra).reclamarPor(user.address, periodo)
    ).to.be.revertedWithCustomError(ranking, 'FueraDePlazo');

    const antes = await token.balanceOf(user.address);
    await ranking.connect(user).reclamar(periodo);
    expectAmt((await token.balanceOf(user.address)) - antes, premio);
    expect(await ranking.reclamado(periodo, user.address)).to.equal(true);
    await expect(ranking.connect(user).reclamar(periodo)).to.be.revertedWithCustomError(
      ranking,
      'YaReclamado'
    );

    // Cerrado el mes, el rescate todavía no abre: son 30 días de margen para el ganador.
    await ethers.provider.send('evm_increaseTime', [30 * 24 * 60 * 60 + 1]);
    await ethers.provider.send('evm_mine');
    await expect(
      ranking.connect(extra).reclamarPor(user.address, periodo)
    ).to.be.revertedWithCustomError(ranking, 'FueraDePlazo');

    await ethers.provider.send('evm_increaseTime', [30 * 24 * 60 * 60]);
    await ethers.provider.send('evm_mine');
    await expect(
      ranking.connect(extra).reclamarPor(user.address, periodo)
    ).to.be.revertedWithCustomError(ranking, 'YaReclamado');

    await ethers.provider.send('evm_increaseTime', [30 * 24 * 60 * 60]);
    await ethers.provider.send('evm_mine');
    await expect(
      ranking.connect(extra).reclamarPor(user.address, periodo)
    ).to.be.revertedWithCustomError(ranking, 'FueraDePlazo');
  });

  it('el rescate de otro deja el 10 % al que cobra y el bote se fija al cerrar el mes', async () => {
    const { token, contract, ranking, owner, user, extra } = await deployProtocol({
      harness: true,
    });
    await seedPool(token, contract, owner, '500');
    await registerAndFund(token, contract, user);
    await registerAndFund(token, contract, extra, '20', user.address);
    await contract.forceNivel(user.address, 15);
    await ranking.connect(user).entrar();

    const periodo = await ranking.periodoActual();
    await ethers.provider.send('evm_increaseTime', [31 * 24 * 60 * 60]);
    await ethers.provider.send('evm_mine');
    await ranking.cerrarPeriodo(periodo);
    expect(await ranking.boteFijado(periodo)).to.be.greaterThan(0n);
    expect(await ranking.puntosFijados(periodo)).to.be.greaterThan(0n);

    await ethers.provider.send('evm_increaseTime', [30 * 24 * 60 * 60 + 1]);
    await ethers.provider.send('evm_mine');
    const premio = await ranking.premioDe(user.address, periodo);
    const comision = (premio * 1000n) / 10000n;
    const antesGanador = await token.balanceOf(user.address);
    const antesCobrador = await token.balanceOf(extra.address);
    await ranking.connect(extra).reclamarPor(user.address, periodo);
    expectAmt((await token.balanceOf(user.address)) - antesGanador, premio - comision);
    expectAmt((await token.balanceOf(extra.address)) - antesCobrador, comision);
  });
});
