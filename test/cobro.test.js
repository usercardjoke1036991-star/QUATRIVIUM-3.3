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
      payees: [owner.address, user.address, extra.address],
    });
    const gift = ethers.parseUnits('1', 18);
    await token.mint(user.address, ethers.parseUnits('10', 18));
    await token.connect(user).approve(await contract.getAddress(), ethers.MaxUint256);
    const antes = {
      owner: await token.balanceOf(owner.address),
      user: await token.balanceOf(user.address),
      extra: await token.balanceOf(extra.address),
    };
    expect(await cobro.currentPayee(2)).to.equal(owner.address);
    for (let i = 0; i < 4; i++) {
      await contract.connect(user).donate(tokenAddr, gift);
    }
    // Turnos: owner, user, extra, owner.
    const deltaOwner = (await token.balanceOf(owner.address)) - antes.owner;
    const deltaExtra = (await token.balanceOf(extra.address)) - antes.extra;
    const deltaUser = antes.user - (await token.balanceOf(user.address));
    expect(String(deltaOwner)).to.equal(String(2n * gift));
    expect(String(deltaExtra)).to.equal(String(gift));
    expect(String(deltaUser)).to.equal(String(3n * gift));
    expect(await cobro.turns(2)).to.equal(1n);
    expect(await cobro.currentPayee(2)).to.equal(user.address);
  });

  it('paga las altas de 12 LUSD por turno (vía 0)', async () => {
    const signers = await ethers.getSigners();
    const cobradores = [signers[0], signers[1], signers[2]];
    const { token, contract, alta } = await deployProtocol({
      payees: cobradores.map((s) => s.address),
    });
    const antes = [];
    for (const c of cobradores) antes.push(await token.balanceOf(c.address));
    const nuevos = signers.slice(5, 8);
    for (const nuevo of nuevos) {
      await contract.connect(nuevo).registerWithSponsor(ethers.ZeroAddress);
      await token.mint(nuevo.address, ethers.parseUnits('20', 18));
      await token.connect(nuevo).approve(await alta.getAddress(), ethers.MaxUint256);
      await alta.connect(nuevo).payRegistration(ethers.ZeroAddress);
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
      payees: [owner.address, user.address, extra.address],
    });
    await seedPool(token, contract, owner, '500');
    const a = signers[5];
    const b = signers[6];
    await registerAndFund(token, contract, a);
    await registerAndFund(token, contract, b);

    await contract.connect(a).requestLoan(tokenAddr, 0);
    const deudaA = await contract.outstandingDebt(a.address);
    const ownerAntes = await token.balanceOf(owner.address);
    await contract.connect(a).repayLoan(tokenAddr, deudaA.total);
    // El corte de la fundadora (15 %) lo cobra el primer turno de la vía 1.
    const corteFundadoraA = (await token.balanceOf(owner.address)) - ownerAntes;
    expect(String(corteFundadoraA)).to.equal(String((deudaA.interest * 1500n) / 10000n));
    expect(await cobro.turns(1)).to.equal(1n);

    await contract.connect(b).requestLoan(tokenAddr, 0);
    const deudaB = await contract.outstandingDebt(b.address);
    const userAntes = await token.balanceOf(user.address);
    await contract.connect(b).repayLoan(tokenAddr, deudaB.total);
    // b no cuelga de user: user solo cobra el corte del turno.
    const corteTurnoB = (await token.balanceOf(user.address)) - userAntes;
    expect(String(corteTurnoB)).to.equal(String((deudaB.interest * 1500n) / 10000n));
    expect(await cobro.turns(1)).to.equal(2n);
  });

  it('el corte de Reserva va al turno de la vía 3 (desbloqueo)', async () => {
    const signers = await ethers.getSigners();
    const [owner, user, extra, founder] = signers;
    const c0 = signers[8];
    const c1 = signers[9];
    const c2 = signers[10];
    const Token = await ethers.getContractFactory('ERC20Mock');
    const Mock = await ethers.getContractFactory('CreditViewMock');
    const Reserva = await ethers.getContractFactory('QuatriviumReserve');
    const Cobro = await ethers.getContractFactory('QuatriviumCollections');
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
    await credit.setCollections(await cobro.getAddress());
    await credit.setFounder(founder.address);
    await token.connect(founder).approve(await reserva.getAddress(), ethers.MaxUint256);
    await token.mint(founder.address, ethers.parseUnits('20', 18));
    await reserva.connect(founder).fundPot(ethers.parseUnits('10', 18));

    const lockers = [owner, user];
    for (const locker of lockers) {
      await credit.setLevel(locker.address, 10);
      await token.mint(locker.address, ethers.parseUnits('120', 18));
      await token.connect(locker).approve(await reserva.getAddress(), ethers.MaxUint256);
      await reserva.connect(locker).lock(ethers.parseUnits('100', 18));
    }
    await warp(30 * 24 * 60 * 60);
    const destinos = [c0, c1];
    for (let i = 0; i < lockers.length; i++) {
      const tx = await reserva.connect(lockers[i]).unlock();
      const receipt = await tx.wait();
      const ev = receipt.logs
        .map((log) => {
          try {
            return reserva.interface.parseLog(log);
          } catch {
            return null;
          }
        })
        .find((row) => row && row.name === 'Unlocked');
      const corte = ev.args[3];
      expect(corte).to.be.gt(0n);
      expect(await token.balanceOf(destinos[i].address)).to.equal(corte);
    }
    expect(await token.balanceOf(c2.address)).to.equal(0n);
    expect(await cobro.turns(3)).to.equal(2n);
  });

  it('solo los contratos que pagan pueden pedir el turno', async () => {
    const { contract, cobro, owner } = await deployProtocol();
    expect(await cobro.payer(await contract.getAddress())).to.equal(true);
    await expect(cobro.connect(owner).nextPayee(0)).to.be.revertedWithCustomError(
      cobro,
      'Unauthorized'
    );
    await expect(cobro.currentPayee(4)).to.be.revertedWithCustomError(cobro, 'InvalidChannel');
    void contract;
  });

  it('cambia la lista de cobradoras con 2 de 3 admins y 72 h', async () => {
    const signers = await ethers.getSigners();
    const [owner, user, extra] = signers;
    const { cobro } = await deployProtocol({
      payees: [owner.address, user.address, extra.address],
    });
    const stranger = signers[4];
    const nueva = [extra.address, user.address, owner.address];

    await expect(cobro.connect(stranger).propose(nueva)).to.be.revertedWithCustomError(
      cobro,
      'Unauthorized'
    );
    await expect(
      cobro.connect(owner).propose([ethers.ZeroAddress, user.address, extra.address])
    ).to.be.revertedWithCustomError(cobro, 'InvalidPayees');

    await cobro.connect(owner).propose(nueva);
    expect(await cobro.changeCount()).to.equal(1n);
    await expect(cobro.connect(owner).confirm(1)).to.be.revertedWithCustomError(
      cobro,
      'AlreadyConfirmed'
    );
    await cobro.connect(user).confirm(1);
    await expect(cobro.connect(owner).execute(1)).to.be.revertedWithCustomError(cobro, 'TooEarly');
    await warp(72 * 60 * 60);
    await cobro.connect(owner).execute(1);
    expect(await cobro.payees(0)).to.equal(extra.address);
    expect(await cobro.payees(1)).to.equal(user.address);
    expect(await cobro.payees(2)).to.equal(owner.address);
    await expect(cobro.connect(owner).execute(1)).to.be.revertedWithCustomError(
      cobro,
      'ProposalClosed'
    );

    // Un solo voto no cambia nada, aunque pasen las 72 h.
    await cobro.connect(owner).propose([owner.address, user.address, extra.address]);
    await warp(72 * 60 * 60);
    await expect(cobro.connect(owner).execute(2)).to.be.revertedWithCustomError(
      cobro,
      'InsufficientVotes'
    );
    await cobro.connect(user).cancel(2);
    expect((await cobro.changes(2)).cancelled).to.equal(true);
  });
});
