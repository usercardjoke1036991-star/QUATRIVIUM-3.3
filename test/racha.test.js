const { expect } = require('chai');
const { ethers } = require('hardhat');
const { deployProtocol, seedPool, registerAndFund } = require('./helpers.cjs');

async function advance(seconds) {
  await ethers.provider.send('evm_increaseTime', [seconds]);
  await ethers.provider.send('evm_mine');
}

// registerAndFund ya paga el alta: con padre, el alta queda con código.
async function sumarDiaPorAlta(fama, hijo) {
  await fama.connect(hijo).creditOnboardingStreak(hijo.address);
}

describe('QuatriviumFamaCaja - racha diaria', function () {
  this.timeout(120000);

  it('exposes streak fame and milestone bonuses', async () => {
    const { fama } = await deployProtocol();
    expect(await fama.FAME_PER_STREAK_DAY()).to.equal(100n);
    expect(await fama.STREAK_GRACE_DAYS()).to.equal(1n);
    expect(await fama.streakMilestoneReward(7)).to.equal(ethers.parseUnits('5', 18));
    expect(await fama.streakMilestoneReward(30)).to.equal(ethers.parseUnits('25', 18));
    expect(await fama.streakMilestoneReward(100)).to.equal(ethers.parseUnits('100', 18));
    expect(await fama.streakMilestoneReward(365)).to.equal(ethers.parseUnits('500', 18));
    expect(await fama.nextStreakMilestone(0)).to.equal(7n);
    expect(await fama.nextStreakMilestone(7)).to.equal(30n);
    expect(await fama.nextStreakMilestone(100)).to.equal(365n);
  });

  it('adds a ranking day and 100 fame when a direct invitee pays the fee with code', async () => {
    const {
      token,
      contract,
      fama,
      owner,
      extra: padre,
      signers,
    } = await deployProtocol({ harness: true });
    const hijo = signers[3];
    await seedPool(token, contract, owner, '500');
    await registerAndFund(token, contract, padre, '20');
    await registerAndFund(token, contract, hijo, '20', padre.address);

    const row = await fama.getStreak(padre.address);
    expect(row.dayCount).to.equal(1);
    expect(row.maxDayCount).to.equal(1);
    expect(row.dayFame).to.equal(1);
    expect(await fama.streakFame(padre.address)).to.equal(100n);

    await expect(sumarDiaPorAlta(fama, hijo)).to.be.revertedWithCustomError(fama, 'NotClosed');
  });

  it('does not count an alta without code', async () => {
    const { token, contract, fama, owner, signers } = await deployProtocol({ harness: true });
    const sinCodigo = signers[3];
    await seedPool(token, contract, owner, '500');
    await registerAndFund(token, contract, sinCodigo, '20');
    await expect(sumarDiaPorAlta(fama, sinCodigo)).to.be.revertedWithCustomError(fama, 'NotClosed');
    expect((await fama.getStreak(owner.address)).dayCount).to.equal(0);
  });

  it('does not add two ranking days on the same calendar day', async () => {
    const {
      token,
      contract,
      fama,
      owner,
      extra: padre,
      signers,
    } = await deployProtocol({ harness: true });
    const hijoA = signers[3];
    const hijoB = signers[4];
    await seedPool(token, contract, owner, '500');
    await registerAndFund(token, contract, padre, '20');
    await registerAndFund(token, contract, hijoA, '20', padre.address);
    await registerAndFund(token, contract, hijoB, '20', padre.address);
    expect((await fama.getStreak(padre.address)).dayCount).to.equal(1);
    expect((await fama.getStreak(padre.address)).dayFame).to.equal(1);
  });

  it('keeps the streak through one grace day and decays ranking, not fame, after that', async () => {
    const {
      token,
      contract,
      fama,
      owner,
      extra: padre,
      signers,
    } = await deployProtocol({ harness: true });
    const hijoA = signers[3];
    const hijoB = signers[4];
    await seedPool(token, contract, owner, '500');
    await registerAndFund(token, contract, padre, '20');
    await registerAndFund(token, contract, hijoA, '20', padre.address);
    await advance(24 * 60 * 60);
    await registerAndFund(token, contract, hijoB, '20', padre.address);
    expect((await fama.getStreak(padre.address)).dayCount).to.equal(2);
    expect((await fama.getStreak(padre.address)).dayFame).to.equal(2);

    await advance(4 * 24 * 60 * 60);
    const faded = await fama.getStreak(padre.address);
    expect(faded.dayCount).to.equal(0);
    expect(faded.dayFame).to.equal(2);
    expect(await fama.streakFame(padre.address)).to.equal(200n);
  });

  it('lets the padrino accumulate and claim the 7-day streak bonus from the pool', async () => {
    const {
      token,
      contract,
      fama,
      owner,
      extra: padre,
      tokenAddr,
      signers,
    } = await deployProtocol({ harness: true });
    await seedPool(token, contract, owner, '500');
    await registerAndFund(token, contract, padre, '20');
    const hijos = signers.slice(3, 10);
    for (const hijo of hijos) {
      await registerAndFund(token, contract, hijo, '20', padre.address);
      await advance(24 * 60 * 60);
    }
    const row = await fama.getStreak(padre.address);
    expect(row.dayCount).to.equal(7);
    expect(row.maxDayCount).to.equal(7);
    expect(row.pendingBonus).to.equal(ethers.parseUnits('5', 18));

    await token.mint(padre.address, ethers.parseUnits('10', 18));
    await token.connect(padre).approve(await contract.getAddress(), ethers.MaxUint256);
    await contract.connect(padre).requestLoan(tokenAddr, 0);
    await contract
      .connect(padre)
      .repayLoan(tokenAddr, (await contract.outstandingDebt(padre.address)).total);
    const before = await token.balanceOf(padre.address);
    await fama.connect(padre).claimStreakReward();
    expect(await token.balanceOf(padre.address)).to.equal(before + ethers.parseUnits('5', 18));
    expect((await fama.getStreak(padre.address)).milestoneClaimed).to.equal(7);
    expect((await fama.getStreak(padre.address)).pendingBonus).to.equal(0n);
  });
});
