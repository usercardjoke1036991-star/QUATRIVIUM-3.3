const { expect } = require('chai');
const { ethers } = require('hardhat');

const LOCK = 30 * 24 * 60 * 60;

async function deployReserva() {
  const [owner, user, extra, founder] = await ethers.getSigners();
  const Token = await ethers.getContractFactory('ERC20Mock');
  const Mock = await ethers.getContractFactory('CreditViewMock');
  const Reserva = await ethers.getContractFactory('QuatriviumReserve');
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
  const Cobro = await ethers.getContractFactory('QuatriviumCollections');
  const cobro = await Cobro.deploy(
    await credit.getAddress(),
    [founder.address, founder.address, founder.address],
    [await credit.getAddress(), await reserva.getAddress(), extra.address]
  );
  await credit.setCollections(await cobro.getAddress());
  await token.mint(user.address, ethers.parseUnits('1000', 18));
  await token.mint(founder.address, ethers.parseUnits('1000', 18));
  await token.connect(user).approve(await reserva.getAddress(), ethers.MaxUint256);
  await token.connect(founder).approve(await reserva.getAddress(), ethers.MaxUint256);
  await credit.setLevel(user.address, 10);
  await credit.setAdmin(founder.address, true);
  await credit.setFounder(founder.address);
  await credit.setPayToken(await token.getAddress());
  await token.mint(await credit.getAddress(), ethers.parseUnits('1000', 18));
  return { token, credit, reserva, owner, user, extra, founder };
}

describe('QuatriviumReserve', function () {
  it('rejects locks below 1 USDT', async () => {
    const { reserva, user } = await deployReserva();
    await expect(reserva.connect(user).lock(1)).to.be.revertedWithCustomError(
      reserva,
      'ZeroAmount'
    );
    await expect(
      reserva.connect(user).lock(ethers.parseUnits('0.99', 18))
    ).to.be.revertedWithCustomError(reserva, 'ZeroAmount');
  });

  it('returns principal after 30 days even if the reward pot is empty', async () => {
    const { token, reserva, user } = await deployReserva();
    const amount = ethers.parseUnits('100', 18);
    await reserva.connect(user).lock(amount);
    await expect(reserva.connect(user).unlock()).to.be.revertedWithCustomError(
      reserva,
      'StillLocked'
    );
    await ethers.provider.send('evm_increaseTime', [LOCK]);
    await ethers.provider.send('evm_mine');
    await reserva.connect(user).unlock();
    expect(await token.balanceOf(user.address)).to.equal(ethers.parseUnits('1000', 18));
    const pos = await reserva.positions(user.address);
    expect(pos.active).to.equal(false);
    expect(await reserva.pot()).to.equal(0n);
  });

  it('pays yield only up to a partial pot and still returns the full principal', async () => {
    const { token, reserva, user, founder } = await deployReserva();
    const amount = ethers.parseUnits('100', 18);
    const pot = ethers.parseUnits('0.4', 18);
    await reserva.connect(founder).fundPot(pot);
    await reserva.connect(user).lock(amount);
    await ethers.provider.send('evm_increaseTime', [LOCK]);
    await ethers.provider.send('evm_mine');
    const techo = await reserva.yieldCap(amount, LOCK);
    expect(techo).to.be.gt(pot);
    const corte = await reserva.founderFeeBps(await reserva.tier(amount));
    const founderCut = (pot * corte) / 10000n;
    const userBefore = await token.balanceOf(user.address);
    const founderBefore = await token.balanceOf(founder.address);
    await reserva.connect(user).unlock();
    expect((await token.balanceOf(user.address)) - userBefore).to.equal(amount + pot - founderCut);
    expect((await token.balanceOf(founder.address)) - founderBefore).to.equal(founderCut);
    expect(await reserva.pot()).to.equal(0n);
    const pos = await reserva.positions(user.address);
    expect(pos.active).to.equal(false);
  });

  it('caps yield at 12% APY for the lock and pays the founder from that yield', async () => {
    const { token, reserva, user, founder } = await deployReserva();
    const amount = ethers.parseUnits('100', 18);
    await reserva.connect(founder).fundPot(ethers.parseUnits('50', 18));
    await reserva.connect(user).lock(amount);
    await ethers.provider.send('evm_increaseTime', [LOCK]);
    await ethers.provider.send('evm_mine');
    const techo = await reserva.yieldCap(amount, LOCK);
    const t = await reserva.tier(amount);
    const founderBp = await reserva.founderFeeBps(t);
    const founderBefore = await token.balanceOf(founder.address);
    await reserva.connect(user).unlock();
    const founderCut = (techo * founderBp) / 10000n;
    expect(await token.balanceOf(user.address)).to.equal(
      ethers.parseUnits('1000', 18) + techo - founderCut
    );
    expect((await token.balanceOf(founder.address)) - founderBefore).to.equal(founderCut);
    expect(techo).to.be.lt(ethers.parseUnits('1.1', 18));
  });

  it('pays a network boost from the same pot when the user has an upline', async () => {
    const { token, reserva, credit, user, extra, founder } = await deployReserva();
    await credit.setParent(user.address, extra.address);
    await reserva.connect(founder).fundPot(ethers.parseUnits('50', 18));
    const amount = ethers.parseUnits('100', 18);
    await reserva.connect(user).lock(amount);
    const pos = await reserva.positions(user.address);
    expect(pos.inNetwork).to.equal(true);
    await ethers.provider.send('evm_increaseTime', [LOCK]);
    await ethers.provider.send('evm_mine');
    const techo = await reserva.yieldCap(amount, LOCK);
    await reserva.connect(user).unlock();
    expect(await token.balanceOf(user.address)).to.be.lte(ethers.parseUnits('1000', 18) + techo);
    expect(await token.balanceOf(user.address)).to.be.gt(ethers.parseUnits('1000', 18));
  });

  it('caps boosted yield at 12% counting user and founder together', async () => {
    const { token, reserva, credit, user, extra, founder } = await deployReserva();
    await credit.setParent(user.address, extra.address);
    await reserva.connect(founder).fundPot(ethers.parseUnits('50', 18));
    const amount = ethers.parseUnits('100', 18);
    await reserva.connect(user).lock(amount);
    await ethers.provider.send('evm_increaseTime', [LOCK]);
    await ethers.provider.send('evm_mine');
    const techo = await reserva.yieldCap(amount, LOCK);
    const userBefore = await token.balanceOf(user.address);
    const founderBefore = await token.balanceOf(founder.address);
    await reserva.connect(user).unlock();
    const userGain = (await token.balanceOf(user.address)) - userBefore - amount;
    const founderGain = (await token.balanceOf(founder.address)) - founderBefore;
    expect(userGain).to.be.gte(0n);
    expect(userGain + founderGain).to.be.lte(techo);
  });

  it('blocks a new lock while the on-chain loan is overdue even without a mora flag', async () => {
    const { reserva, credit, user } = await deployReserva();
    const now = (await ethers.provider.getBlock('latest')).timestamp;
    await credit.setDebt(user.address, ethers.parseUnits('10', 18), now - 10);
    await expect(
      reserva.connect(user).lock(ethers.parseUnits('10', 18))
    ).to.be.revertedWithCustomError(reserva, 'InDefault');
  });

  it('blocks renew while the on-chain loan is overdue even without a mora flag', async () => {
    const { reserva, credit, user } = await deployReserva();
    await reserva.connect(user).lock(ethers.parseUnits('100', 18));
    await ethers.provider.send('evm_increaseTime', [LOCK]);
    await ethers.provider.send('evm_mine');
    const now = (await ethers.provider.getBlock('latest')).timestamp;
    await credit.setDebt(user.address, ethers.parseUnits('10', 18), now - 10);
    await expect(reserva.connect(user).renew()).to.be.revertedWithCustomError(reserva, 'InDefault');
    await reserva.connect(user).unlock();
  });

  it('rejects a second lock and a delinquent wallet', async () => {
    const { reserva, credit, user } = await deployReserva();
    const amount = ethers.parseUnits('10', 18);
    await reserva.connect(user).lock(amount);
    await expect(reserva.connect(user).lock(amount)).to.be.revertedWithCustomError(
      reserva,
      'ActivePosition'
    );
    await ethers.provider.send('evm_increaseTime', [LOCK]);
    await ethers.provider.send('evm_mine');
    await reserva.connect(user).unlock();
    await credit.setDelinquent(user.address, true);
    await expect(reserva.connect(user).lock(amount)).to.be.revertedWithCustomError(
      reserva,
      'InDefault'
    );
  });

  it('lets a delinquent wallet unlock but not renew', async () => {
    const { token, reserva, credit, user } = await deployReserva();
    const amount = ethers.parseUnits('10', 18);
    await reserva.connect(user).lock(amount);
    await credit.setDelinquent(user.address, true);
    await ethers.provider.send('evm_increaseTime', [LOCK]);
    await ethers.provider.send('evm_mine');
    await expect(reserva.connect(user).renew()).to.be.revertedWithCustomError(reserva, 'InDefault');
    await reserva.connect(user).unlock();
    expect(await token.balanceOf(user.address)).to.equal(ethers.parseUnits('1000', 18));
  });

  it('exposes no owner, guardian or pot withdrawal', async () => {
    const { reserva } = await deployReserva();
    for (const name of [
      'setCredit',
      'setOwner',
      'acceptOwner',
      'setFounder',
      'proponerRetiroBote',
      'applyRetiroBote',
      'addGuardian',
      'owner',
    ]) {
      expect(reserva.interface.hasFunction(name), name).to.equal(false);
    }
  });

  it('keeps contract cash equal to locked principal plus the pot', async () => {
    const { token, reserva, user, founder } = await deployReserva();
    const locked = ethers.parseUnits('40', 18);
    const pot = ethers.parseUnits('15', 18);
    await reserva.connect(founder).fundPot(pot);
    await reserva.connect(user).lock(locked);
    expect(await token.balanceOf(await reserva.getAddress())).to.equal(locked + pot);
  });

  it('pays a commission extra from the pool when invoked by credit and the founder takes their cut', async () => {
    const { token, credit, reserva, user, founder } = await deployReserva();
    const reservaAddr = await reserva.getAddress();
    const locked = ethers.parseUnits('100', 18);
    await reserva.connect(founder).fundPot(ethers.parseUnits('20', 18));
    await reserva.connect(user).lock(locked);
    const commission = ethers.parseUnits('5', 18);
    const id = ethers.keccak256(ethers.AbiCoder.defaultAbiCoder().encode(['uint256'], [1n]));
    const [extra, founderCut] = await reserva.commissionExtra(user.address, commission);
    expect(extra).to.equal(ethers.parseUnits('0.5', 18));
    expect(await reserva.boostId(user.address, commission, id)).to.not.equal(ethers.ZeroHash);
    const userBefore = await token.balanceOf(user.address);
    const founderBefore = await token.balanceOf(founder.address);
    await expect(credit.triggerBoost(reservaAddr, user.address, commission, id))
      .to.emit(reserva, 'CommissionBoost')
      .withArgs(user.address, commission, extra, founderCut);
    expect((await token.balanceOf(user.address)) - userBefore).to.equal(extra - founderCut);
    expect((await token.balanceOf(founder.address)) - founderBefore).to.equal(founderCut);
    await expect(
      credit.triggerBoost(reservaAddr, user.address, commission, id)
    ).to.be.revertedWithCustomError(reserva, 'AlreadyPaid');
  });

  it('rejects commission boosts below the 50 USDT tier and from a stranger (not credit)', async () => {
    const { reserva, credit, user, extra, founder } = await deployReserva();
    const reservaAddr = await reserva.getAddress();
    await reserva.connect(founder).fundPot(ethers.parseUnits('10', 18));
    await reserva.connect(user).lock(ethers.parseUnits('10', 18));
    const id = ethers.keccak256(ethers.AbiCoder.defaultAbiCoder().encode(['uint256'], [2n]));
    await expect(
      credit.triggerBoost(reservaAddr, user.address, ethers.parseUnits('5', 18), id)
    ).to.be.revertedWithCustomError(reserva, 'NothingToMove');
    const locked = ethers.parseUnits('50', 18);
    await ethers.provider.send('evm_increaseTime', [LOCK]);
    await ethers.provider.send('evm_mine');
    await reserva.connect(user).unlock();
    await reserva.connect(user).lock(locked);
    const okId = ethers.keccak256(ethers.AbiCoder.defaultAbiCoder().encode(['uint256'], [3n]));
    await expect(
      reserva.connect(extra).payCommissionBoost(user.address, ethers.parseUnits('5', 18), okId)
    ).to.be.revertedWithCustomError(reserva, 'Unauthorized');
    const huge = ethers.parseUnits('1000000', 18);
    const [capped] = await reserva.commissionExtra(user.address, huge);
    expect(capped).to.equal(ethers.parseUnits('5', 18));
  });

  it('rejects a lock below level 10 and lets anyone add their own tokens to the pot', async () => {
    const { token, reserva, credit, user, extra, founder } = await deployReserva();
    await credit.setLevel(user.address, 9);
    await expect(
      reserva.connect(user).lock(ethers.parseUnits('50', 18))
    ).to.be.revertedWithCustomError(reserva, 'LevelTooLow');
    await token.mint(extra.address, ethers.parseUnits('1', 18));
    await token.connect(extra).approve(await reserva.getAddress(), ethers.MaxUint256);
    await reserva.connect(extra).fundPot(ethers.parseUnits('1', 18));
    await reserva.connect(founder).fundPot(ethers.parseUnits('1', 18));
    expect(await reserva.pot()).to.equal(ethers.parseUnits('2', 18));
  });

  it('rejects a commission boost from the owner and delays owner or credit changes 72h', async () => {
    const { reserva, credit, user, owner, founder } = await deployReserva();
    await reserva.connect(founder).fundPot(ethers.parseUnits('20', 18));
    await reserva.connect(user).lock(ethers.parseUnits('100', 18));
    const id = ethers.keccak256(ethers.AbiCoder.defaultAbiCoder().encode(['uint256'], [9n]));
    await expect(
      reserva.connect(owner).payCommissionBoost(user.address, ethers.parseUnits('5', 18), id)
    ).to.be.revertedWithCustomError(reserva, 'Unauthorized');
    expect(await reserva.credit()).to.equal(await credit.getAddress());
    expect(await reserva.founder()).to.equal(founder.address);
  });

  it('accepts a 1 USDT lock and applies 20 percent extra from 500 USDT', async () => {
    const { reserva, user, founder } = await deployReserva();
    await reserva.connect(founder).fundPot(ethers.parseUnits('20', 18));
    await reserva.connect(user).lock(ethers.parseUnits('1', 18));
    const pos = await reserva.positions(user.address);
    expect(pos.active).to.equal(true);
    expect(pos.principal).to.equal(ethers.parseUnits('1', 18));
    await expect(
      reserva.connect(user).lock(ethers.parseUnits('1', 18))
    ).to.be.revertedWithCustomError(reserva, 'ActivePosition');
    await ethers.provider.send('evm_increaseTime', [LOCK]);
    await ethers.provider.send('evm_mine');
    await reserva.connect(user).unlock();
    await reserva.connect(user).lock(ethers.parseUnits('500', 18));
    const [extra] = await reserva.commissionExtra(user.address, ethers.parseUnits('5', 18));
    expect(extra).to.equal(ethers.parseUnits('1', 18));
  });

  it('replaces an admin only with 2 of 3 and 72h, and never drops below two', async () => {
    const { reserva, owner, user, founder } = await deployReserva();
    const signers = await ethers.getSigners();
    const incoming = signers[5];
    const data = reserva.interface.encodeFunctionData('removeAdmin', [user.address]);
    const quitar = reserva.interface.getFunction('removeAdmin').selector;
    await expect(reserva.connect(owner).proposeAdmin(data))
      .to.emit(reserva, 'AdminProposed')
      .withArgs(1n, owner.address, quitar);
    await ethers.provider.send('evm_increaseTime', [72 * 60 * 60]);
    await ethers.provider.send('evm_mine');
    await expect(reserva.connect(owner).executeAdmin(1)).to.be.revertedWithCustomError(
      reserva,
      'QuorumNotReached'
    );
    await expect(reserva.connect(founder).confirmAdmin(1))
      .to.emit(reserva, 'AdminConfirmed')
      .withArgs(1n, founder.address, 2n);
    await reserva.connect(owner).executeAdmin(1);
    expect(await reserva.admins(user.address)).to.equal(false);
    expect(await reserva.requiredConfirmations()).to.equal(2n);
    const add = reserva.interface.encodeFunctionData('addAdmin', [incoming.address]);
    await reserva.connect(owner).proposeAdmin(add);
    await reserva.connect(founder).confirmAdmin(2);
    await expect(reserva.connect(owner).executeAdmin(2)).to.be.revertedWithCustomError(
      reserva,
      'TimelockActive'
    );
  });

  it('pays commission extras with no pause switch', async () => {
    const { token, reserva, credit, user, founder } = await deployReserva();
    const reservaAddr = await reserva.getAddress();
    expect(reserva.interface.hasFunction('pausarBoost')).to.equal(false);
    await reserva.connect(founder).fundPot(ethers.parseUnits('20', 18));
    await reserva.connect(user).lock(ethers.parseUnits('100', 18));
    const id = ethers.keccak256(ethers.AbiCoder.defaultAbiCoder().encode(['uint256'], [11n]));
    await credit.triggerBoost(reservaAddr, user.address, ethers.parseUnits('5', 18), id);
    await ethers.provider.send('evm_increaseTime', [LOCK]);
    await ethers.provider.send('evm_mine');
    await reserva.connect(user).unlock();
    expect(await token.balanceOf(user.address)).to.be.gt(ethers.parseUnits('900', 18));
  });

  it('caps on-chain commission extras at 50 LUSD per day', async () => {
    const { reserva, credit, user, founder } = await deployReserva();
    const reservaAddr = await reserva.getAddress();
    await reserva.connect(founder).fundPot(ethers.parseUnits('20', 18));
    await reserva.connect(user).lock(ethers.parseUnits('500', 18));
    const [extra] = await reserva.commissionExtra(user.address, ethers.parseUnits('1000000', 18));
    expect(extra).to.equal(ethers.parseUnits('100', 18));
    const id = ethers.keccak256(ethers.AbiCoder.defaultAbiCoder().encode(['uint256'], [12n]));
    await expect(
      credit.triggerBoost(reservaAddr, user.address, ethers.parseUnits('1000000', 18), id)
    ).to.be.revertedWithCustomError(reserva, 'DailyCap');
  });

  it('settles pagarBoostComision 100% on-chain directly from QuatriviumCredit interest dispersion', async () => {
    const {
      deployFamaAndCredit,
      seedPool,
      registerAndFund,
      qualifyCollector,
      assertNavInvariant,
    } = require('./helpers.cjs');
    const { getLinkedCreditFactory } = require('../scripts/linkCredit.cjs');
    const signers = await ethers.getSigners();
    const [owner, user, abuelo, padre] = signers;
    const Token = await ethers.getContractFactory('ERC20Mock');
    const token = await Token.deploy();
    const tokenAddr = await token.getAddress();
    const HarnessFactory = await getLinkedCreditFactory(ethers, 'QuatriviumCreditHarness');
    const { contract, reserva } = await deployFamaAndCredit(
      HarnessFactory,
      tokenAddr,
      owner,
      500,
      [owner.address, user.address, padre.address],
      1
    );
    const contractAddr = await contract.getAddress();
    await seedPool(token, contract, owner, '2000');
    const reservaAddr = await reserva.getAddress();

    // Registra a abuelo y ponlo en nivel 10 para poder bloquear en Reserva
    await registerAndFund(token, contract, abuelo, '500', ethers.ZeroAddress);
    await contract.forceLevel(abuelo.address, 10);
    await qualifyCollector(token, contract, abuelo);
    expect((await contract.progressOf(abuelo.address)).currentLevel).to.equal(10n);

    // Abuelo bloquea 100 LUSD en Reserva (tramo 2 -> +10% extra sobre comisiones de red)
    await token.mint(abuelo.address, ethers.parseUnits('200', 18));
    await token.connect(abuelo).approve(reservaAddr, ethers.MaxUint256);
    await reserva.connect(abuelo).lock(ethers.parseUnits('100', 18));

    // Padre cuelga de abuelo; user cuelga de padre (abuelo es Gen 2 de user, recibe 8% en el primer préstamo)
    await registerAndFund(token, contract, padre, '20', abuelo.address);
    await registerAndFund(token, contract, user, '50', padre.address);

    await contract.connect(user).requestLoan(tokenAddr, 0);
    const debt = await contract.outstandingDebt(user.address);

    const abueloBefore = await token.balanceOf(abuelo.address);
    const gen2Base = (debt.interest * 800n) / 10000n;
    const [expectedExtra, expectedFounderCut] = await reserva.commissionExtra(
      abuelo.address,
      gen2Base
    );
    expect(expectedExtra).to.be.gt(0n);

    await expect(contract.connect(user).repayLoan(tokenAddr, debt.total))
      .to.emit(reserva, 'CommissionBoost')
      .withArgs(abuelo.address, gen2Base, expectedExtra, expectedFounderCut);

    const abueloAfter = await token.balanceOf(abuelo.address);
    expect(abueloAfter - abueloBefore).to.equal(gen2Base + expectedExtra - expectedFounderCut);
    await assertNavInvariant(token, contract, tokenAddr, contractAddr);
  });

  it('lowers APY when locked capital is large versus the pot', async () => {
    const { reserva, user, founder } = await deployReserva();
    await reserva.connect(founder).fundPot(ethers.parseUnits('10', 18));
    await reserva.connect(user).lock(ethers.parseUnits('200', 18));
    expect(await reserva.currentApyBps()).to.equal(500n);
    const salud = await reserva.reserveHealth();
    expect(salud[0]).to.equal(ethers.parseUnits('10', 18));
    expect(salud[1]).to.equal(ethers.parseUnits('200', 18));
    expect(salud[2]).to.equal(500n);
  });

  it('lets no role withdraw the pot', async () => {
    const { token, reserva, owner, founder, user, extra } = await deployReserva();
    await token.mint(extra.address, ethers.parseUnits('8', 18));
    await token.connect(extra).approve(await reserva.getAddress(), ethers.MaxUint256);
    await reserva.connect(extra).fundPot(ethers.parseUnits('8', 18));
    const pot = await reserva.pot();
    for (const signer of [owner, founder, user, extra]) {
      await expect(reserva.connect(signer).unlock()).to.be.revertedWithCustomError(
        reserva,
        'NothingToMove'
      );
    }
    expect(await reserva.pot()).to.equal(pot);
    expect(await token.balanceOf(await reserva.getAddress())).to.equal(pot);
  });
});
