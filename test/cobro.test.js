const { expect } = require('chai');
const { ethers } = require('hardhat');
const { deployProtocol, seedPool, registerAndFund } = require('./helpers.cjs');

async function warp(seconds) {
  await ethers.provider.send('evm_increaseTime', [seconds]);
  await ethers.provider.send('evm_mine');
}

describe('QuatriviumCobro — turno fijo por vía', function () {
  it('rota las donaciones 1 -> 2 -> 3 -> 1 y nunca al azar', async () => {
    const signers = await ethers.getSigners();
    const [owner, user, extra] = signers;
    const { token, contract, cobro, tokenAddr } = await deployProtocol({
      cobradores: [owner.address, user.address, extra.address],
    });
    const gift = ethers.parseUnits('1', 18);
    await token.mint(user.address, ethers.parseUnits('10', 18));
    await token.connect(user).approve(await contract.getAddress(), ethers.MaxUint256);
    const antes = {
      owner: await token.balanceOf(owner.address),
      user: await token.balanceOf(user.address),
      extra: await token.balanceOf(extra.address),
    };
    expect(await cobro.actual(2)).to.equal(owner.address);
    for (let i = 0; i < 4; i++) {
      await contract.connect(user).donar(tokenAddr, gift);
    }
    // Turnos: owner, user, extra, owner.
    expect((await token.balanceOf(owner.address)) - antes.owner).to.equal(2n * gift);
    expect((await token.balanceOf(extra.address)) - antes.extra).to.equal(gift);
    expect(antes.user - (await token.balanceOf(user.address))).to.equal(3n * gift);
    expect(await cobro.turno(2)).to.equal(1n);
    expect(await cobro.actual(2)).to.equal(user.address);
  });

  it('paga las altas de 12 LUSD por turno (vía 0)', async () => {
    const signers = await ethers.getSigners();
    const cobradores = [signers[0], signers[1], signers[2]];
    const { token, contract, alta } = await deployProtocol({
      cobradores: cobradores.map((s) => s.address),
    });
    const antes = [];
    for (const c of cobradores) antes.push(await token.balanceOf(c.address));
    const nuevos = signers.slice(5, 8);
    for (const nuevo of nuevos) {
      await contract.connect(nuevo).registrarHumanoConPadre(ethers.ZeroAddress);
      await token.mint(nuevo.address, ethers.parseUnits('20', 18));
      await token.connect(nuevo).approve(await alta.getAddress(), ethers.MaxUint256);
      await alta.connect(nuevo).pagarRegistro(ethers.ZeroAddress);
    }
    for (let i = 0; i < 3; i++) {
      expect((await token.balanceOf(cobradores[i].address)) - antes[i]).to.equal(
        ethers.parseUnits('12', 18)
      );
    }
  });

  it('el 15 % del interés va al turno de la vía 1 y avanza', async () => {
    const signers = await ethers.getSigners();
    const [owner, user, extra] = signers;
    const { token, contract, cobro, tokenAddr } = await deployProtocol({
      cobradores: [owner.address, user.address, extra.address],
    });
    await seedPool(token, contract, owner, '500');
    const a = signers[5];
    const b = signers[6];
    await registerAndFund(token, contract, a);
    await registerAndFund(token, contract, b);

    await contract.connect(a).solicitarPrestamo(tokenAddr, 0);
    const deudaA = await contract.obtenerDeuda(a.address);
    const ownerAntes = await token.balanceOf(owner.address);
    await contract.connect(a).pagarPrestamo(tokenAddr, deudaA.total);
    // El corte de la fundadora (15 %) lo cobra el primer turno de la vía 1.
    expect((await token.balanceOf(owner.address)) - ownerAntes).to.equal(
      (deudaA.interes * 1500n) / 10000n
    );
    expect(await cobro.turno(1)).to.equal(1n);

    await contract.connect(b).solicitarPrestamo(tokenAddr, 0);
    const deudaB = await contract.obtenerDeuda(b.address);
    const userAntes = await token.balanceOf(user.address);
    await contract.connect(b).pagarPrestamo(tokenAddr, deudaB.total);
    // b no cuelga de user: user solo cobra el corte del turno.
    expect((await token.balanceOf(user.address)) - userAntes).to.equal(
      (deudaB.interes * 1500n) / 10000n
    );
    expect(await cobro.turno(1)).to.equal(2n);
  });

  it('el corte de Reserva va al turno de la vía 3 (desbloqueo)', async () => {
    const signers = await ethers.getSigners();
    const [owner, user, extra, founder] = signers;
    const c0 = signers[8];
    const c1 = signers[9];
    const c2 = signers[10];
    const Token = await ethers.getContractFactory('ERC20Mock');
    const Mock = await ethers.getContractFactory('CreditViewMock');
    const Reserva = await ethers.getContractFactory('QuatriviumReserva');
    const Cobro = await ethers.getContractFactory('QuatriviumCobro');
    const token = await Token.deploy();
    const credit = await Mock.deploy();
    const reserva = await Reserva.deploy(
      await token.getAddress(),
      founder.address,
      await credit.getAddress(),
      await credit.getAddress(),
      extra.address,
      [founder.address, owner.address, user.address]
    );
    const cobro = await Cobro.deploy(
      await credit.getAddress(),
      [c0.address, c1.address, c2.address],
      [await credit.getAddress(), await reserva.getAddress(), extra.address]
    );
    await credit.setCobro(await cobro.getAddress());
    await credit.setFundador(founder.address);
    await token.connect(founder).approve(await reserva.getAddress(), ethers.MaxUint256);
    await token.mint(founder.address, ethers.parseUnits('20', 18));
    await reserva.connect(founder).aportarBote(ethers.parseUnits('10', 18));

    const lockers = [owner, user];
    for (const locker of lockers) {
      await credit.setNivel(locker.address, 10);
      await token.mint(locker.address, ethers.parseUnits('120', 18));
      await token.connect(locker).approve(await reserva.getAddress(), ethers.MaxUint256);
      await reserva.connect(locker).bloquear(ethers.parseUnits('100', 18));
    }
    await warp(30 * 24 * 60 * 60);
    const destinos = [c0, c1];
    for (let i = 0; i < lockers.length; i++) {
      const tx = await reserva.connect(lockers[i]).desbloquear();
      const receipt = await tx.wait();
      const ev = receipt.logs
        .map((log) => {
          try {
            return reserva.interface.parseLog(log);
          } catch {
            return null;
          }
        })
        .find((row) => row && row.name === 'Desbloqueado');
      const corte = ev.args[3];
      expect(corte).to.be.gt(0n);
      expect(await token.balanceOf(destinos[i].address)).to.equal(corte);
    }
    expect(await token.balanceOf(c2.address)).to.equal(0n);
    expect(await cobro.turno(3)).to.equal(2n);
  });

  it('solo los contratos que pagan pueden pedir el turno', async () => {
    const { contract, cobro, owner } = await deployProtocol();
    expect(await cobro.pagador(await contract.getAddress())).to.equal(true);
    await expect(cobro.connect(owner).siguiente(0)).to.be.revertedWithCustomError(
      cobro,
      'NoAutorizado'
    );
    await expect(cobro.actual(4)).to.be.revertedWithCustomError(cobro, 'ViaInvalida');
    void contract;
  });

  it('cambia la lista de cobradoras con 2 de 3 admins y 72 h', async () => {
    const signers = await ethers.getSigners();
    const [owner, user, extra] = signers;
    const { cobro } = await deployProtocol({
      cobradores: [owner.address, user.address, extra.address],
    });
    const stranger = signers[4];
    const nueva = [extra.address, user.address, owner.address];

    await expect(cobro.connect(stranger).proponer(nueva)).to.be.revertedWithCustomError(
      cobro,
      'NoAutorizado'
    );
    await expect(
      cobro.connect(owner).proponer([ethers.ZeroAddress, user.address, extra.address])
    ).to.be.revertedWithCustomError(cobro, 'ListaInvalida');

    await cobro.connect(owner).proponer(nueva);
    expect(await cobro.cambioCount()).to.equal(1n);
    await expect(cobro.connect(owner).confirmar(1)).to.be.revertedWithCustomError(
      cobro,
      'YaConfirmo'
    );
    await cobro.connect(user).confirmar(1);
    await expect(cobro.connect(owner).ejecutar(1)).to.be.revertedWithCustomError(cobro, 'AunNo');
    await warp(72 * 60 * 60);
    await cobro.connect(owner).ejecutar(1);
    expect(await cobro.cobradores(0)).to.equal(extra.address);
    expect(await cobro.cobradores(1)).to.equal(user.address);
    expect(await cobro.cobradores(2)).to.equal(owner.address);
    await expect(cobro.connect(owner).ejecutar(1)).to.be.revertedWithCustomError(
      cobro,
      'PropuestaCerrada'
    );

    // Un solo voto no cambia nada, aunque pasen las 72 h.
    await cobro.connect(owner).proponer([owner.address, user.address, extra.address]);
    await warp(72 * 60 * 60);
    await expect(cobro.connect(owner).ejecutar(2)).to.be.revertedWithCustomError(
      cobro,
      'VotosInsuficientes'
    );
    await cobro.connect(user).cancelar(2);
    expect((await cobro.cambios(2)).cancelado).to.equal(true);
  });
});
