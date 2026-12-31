const { expect } = require('chai');
const { ethers } = require('hardhat');
const { deployProtocol, seedPool, registerAndFund } = require('./helpers.cjs');

describe('Fase 1 — soberanía de cobros, racha, alta, liquidación y oráculo', function () {
  it('sums milestone bonuses to 107900 LUSD', async () => {
    const Leveling = await ethers.getContractFactory('QuatriviumLeveling');
    const leveling = await Leveling.deploy();
    let sum = 0n;
    for (let h = 100; h <= 1000; h += 100) {
      sum += await leveling.milestoneBonus(h);
    }
    expect(await leveling.TOTAL_MILESTONE_BONUS()).to.equal(sum);
    expect(sum).to.equal(ethers.parseUnits('107900', 18));
  });

  it('drops setNivel, setMorosidad, attester and the price feed', async () => {
    const { contract, reserva } = await deployProtocol();
    for (const name of ['setLevel', 'setMorosidad', 'vincularIdentidad', 'attester', 'assertPeg']) {
      expect(contract.interface.hasFunction(name), name).to.equal(false);
    }
    expect(reserva.interface.hasFunction('pausarBoost')).to.equal(false);
    expect(reserva.interface.hasFunction('setAltaFuente')).to.equal(false);
  });

  it('reverts a loan when Alta was not paid and cannot be skipped', async () => {
    const { contract, user, tokenAddr, owner, token } = await deployProtocol();
    await seedPool(token, contract, owner, '50');
    await contract.connect(user).registerWithSponsor(ethers.ZeroAddress);
    await expect(contract.connect(user).requestLoan(tokenAddr, 0)).to.be.revertedWithoutReason();
  });

  it('sums the streak day only when the invitee paid the fee with code, and only once', async () => {
    const {
      token,
      contract,
      fama,
      owner,
      extra: padre,
      signers,
    } = await deployProtocol({
      harness: true,
    });
    const hijo = signers[3];
    const sinCodigo = signers[4];
    await seedPool(token, contract, owner, '100');
    await registerAndFund(token, contract, padre, '20');
    await registerAndFund(token, contract, hijo, '20', padre.address);
    await registerAndFund(token, contract, sinCodigo, '20');
    // El alta con código ya suma el día del invitador en la misma transacción.
    expect((await fama.getStreak(padre.address)).dayCount).to.equal(1);

    await expect(
      fama.connect(hijo).creditOnboardingStreak(hijo.address)
    ).to.be.revertedWithCustomError(fama, 'NotClosed');
    await expect(
      fama.connect(sinCodigo).creditOnboardingStreak(sinCodigo.address)
    ).to.be.revertedWithCustomError(fama, 'NotClosed');
    expect((await fama.getStreak(owner.address)).dayCount).to.equal(0);
  });

  it('sends an unilevel share to the pool when the payee has not paid L1', async () => {
    const { token, contract, owner, user, extra: padre, tokenAddr } = await deployProtocol();
    await seedPool(token, contract, owner, '100');
    await registerAndFund(token, contract, padre, '20');
    await registerAndFund(token, contract, user, '20', padre.address);
    const padreBefore = await token.balanceOf(padre.address);
    const liqBefore = await contract.totalLiquidity(tokenAddr);
    await contract.connect(user).requestLoan(tokenAddr, 0);
    const debt = await contract.outstandingDebt(user.address);
    await contract.connect(user).repayLoan(tokenAddr, debt.total);
    expect(await token.balanceOf(padre.address)).to.equal(padreBefore);
    expect(await contract.totalLiquidity(tokenAddr)).to.be.gt(liqBefore - debt.principal);
  });

  it('does not pay an activation bonus on the first L1 when the sponsor has not paid L1', async () => {
    const { token, contract, owner, user, extra: padre, tokenAddr } = await deployProtocol();
    await seedPool(token, contract, owner, '100');
    await registerAndFund(token, contract, padre, '20');
    await registerAndFund(token, contract, user, '20', padre.address);
    const padreBefore = await token.balanceOf(padre.address);
    const liqBefore = await contract.totalLiquidity(tokenAddr);
    await contract.connect(user).requestLoan(tokenAddr, 0);
    const debt = await contract.outstandingDebt(user.address);
    await contract.connect(user).repayLoan(tokenAddr, debt.total);
    expect(await token.balanceOf(padre.address)).to.equal(padreBefore);
    expect(await contract.totalLiquidity(tokenAddr)).to.be.gte(liqBefore);
  });

  it('keeps fame redeem and the streak prize in the pool until the collector paid L1', async () => {
    const { token, contract, fama, owner, user, tokenAddr } = await deployProtocol({
      harness: true,
    });
    await seedPool(token, contract, owner, '500');
    await contract.connect(user).registerWithSponsor(ethers.ZeroAddress);
    await token.mint(user.address, ethers.parseUnits('20', 18));
    await token.connect(user).approve(await contract.getAddress(), ethers.MaxUint256);
    const alta = await ethers.getContractAt('QuatriviumOnboarding', await fama.onboarding());
    await token.connect(user).approve(await alta.getAddress(), ethers.MaxUint256);
    await alta.connect(user).payRegistration(ethers.ZeroAddress);
    await contract.connect(user).donate(tokenAddr, ethers.parseUnits('5', 18));
    const liq = await contract.totalLiquidity(tokenAddr);
    await expect(fama.connect(user).redeemNetworkFame(250n)).to.be.revertedWithCustomError(
      fama,
      'NotVerified'
    );
    expect(await contract.totalLiquidity(tokenAddr)).to.equal(liq);
    await expect(fama.connect(user).claimStreakReward()).to.be.revertedWithCustomError(
      fama,
      'NotVerified'
    );
    expect(await contract.totalLiquidity(tokenAddr)).to.equal(liq);
  });

  it('waits 30 days after due before the write-off', async () => {
    const {
      token,
      contract,
      owner,
      user,
      extra: liquidator,
      tokenAddr,
      contractAddr,
    } = await deployProtocol({ harness: true });
    await token.mint(owner.address, ethers.parseUnits('2000000', 18));
    await token.connect(owner).approve(contractAddr, ethers.MaxUint256);
    await contract.connect(owner).depositLiquidity(tokenAddr, ethers.parseUnits('1510000', 18));
    await registerAndFund(token, contract, user, '20');
    await contract.forceLevel(user.address, 1000);
    await contract.connect(user).requestLoan(tokenAddr, 1000);
    const info = await contract.accounts(user.address);
    const debt = await contract.outstandingDebt(user.address);
    await ethers.provider.send('evm_setNextBlockTimestamp', [Number(info.dueAt) + 10]);
    await ethers.provider.send('evm_mine');
    const minted = ethers.parseUnits('1200000', 18);
    await token.mint(liquidator.address, minted);
    await token.connect(liquidator).approve(contractAddr, ethers.MaxUint256);
    await expect(
      contract.connect(liquidator).liquidate(user.address, tokenAddr)
    ).to.be.revertedWithCustomError(contract, 'LiquidationGrace');
    await ethers.provider.send('evm_setNextBlockTimestamp', [
      Number(info.dueAt) + 30 * 24 * 60 * 60 + 10,
    ]);
    await ethers.provider.send('evm_mine');
    await contract.connect(liquidator).liquidate(user.address, tokenAddr);
    expect(await token.balanceOf(liquidator.address)).to.equal(minted);
    expect(await contract.outstandingLoans(tokenAddr)).to.equal(0n);
    expect(await contract.reputationPunished(user.address)).to.equal(debt.principal);
  });
});
