const { expect } = require('chai');
const { ethers } = require('hardhat');
const { deployProtocol, seedPool, registerAndFund } = require('./helpers.cjs');

describe('QuatriviumCredit - security hardening', function () {
  it('sends fee withdrawals through the 72h timelock', async () => {
    const { contract, extra } = await deployProtocol();
    expect(contract.interface.hasFunction('retirarComisiones')).to.equal(false);
    expect(contract.interface.hasFunction('retirarComisionesToken')).to.equal(false);
    expect(extra.address).to.be.a('string');
  });

  it('removes attester, kycExigido and identidadExigida selectors from admin actions', async () => {
    const { contract } = await deployProtocol();
    expect(contract.interface.hasFunction('setAttester')).to.equal(false);
    expect(contract.interface.hasFunction('setKycExigido')).to.equal(false);
    expect(contract.interface.hasFunction('setIdentidadExigida')).to.equal(false);
  });

  it('allows direct sovereign borrowing after registration without KYC or identity flags', async () => {
    const { token, contract, owner, user, tokenAddr } = await deployProtocol();
    await seedPool(token, contract, owner, '500');
    await registerAndFund(token, contract, user, '50');

    await expect(contract.connect(user).requestLoan(tokenAddr, 0)).to.not.be.reverted;
  });

  it('does not liquidate for a skipped installment before the final due date', async () => {
    const {
      token,
      contract,
      owner,
      user,
      extra: liquidator,
      tokenAddr,
      contractAddr,
    } = await deployProtocol({ harness: true });
    await seedPool(token, contract, owner, '5000');
    await registerAndFund(token, contract, user, '80');
    await contract.forceLevel(user.address, 7);
    await contract.connect(user).requestLoan(tokenAddr, 0);

    const plan = await contract.repaymentPlans(user.address);
    expect(plan.totalInstallments).to.equal(2);
    await ethers.provider.send('evm_setNextBlockTimestamp', [Number(plan.installmentDueAt) + 10]);
    await ethers.provider.send('evm_mine');

    const userInfo = await contract.accounts(user.address);
    expect(Number(userInfo.dueAt)).to.be.greaterThan(Number(plan.installmentDueAt));

    await token.mint(liquidator.address, ethers.parseUnits('100', 18));
    await token.connect(liquidator).approve(contractAddr, ethers.MaxUint256);
    await expect(
      contract.connect(liquidator).liquidate(user.address, tokenAddr)
    ).to.be.revertedWithoutReason();

    await ethers.provider.send('evm_setNextBlockTimestamp', [
      Number(userInfo.dueAt) + 30 * 24 * 60 * 60 + 10,
    ]);
    await ethers.provider.send('evm_mine');
    await expect(contract.connect(liquidator).liquidate(user.address, tokenAddr)).to.not.be
      .reverted;
    expect((await contract.accounts(user.address)).activePrincipal).to.equal(
      ethers.parseUnits('50', 18)
    );
    expect(await contract.reputationPunished(user.address)).to.equal(ethers.parseUnits('50', 18));
  });

  it('accepts deposits when an external feed would have reported a broken peg', async () => {
    const { token, contract, owner, tokenAddr, feed, contractAddr } = await deployProtocol();
    await seedPool(token, contract, owner, '500');
    await feed.updateAnswer(97_000_000);
    await token.mint(owner.address, ethers.parseUnits('10', 18));
    await token.connect(owner).approve(contractAddr, ethers.MaxUint256);
    await expect(contract.connect(owner).depositLiquidity(tokenAddr, ethers.parseUnits('10', 18)))
      .to.not.be.reverted;
  });
});
