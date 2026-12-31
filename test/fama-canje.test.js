const { expect } = require('chai');
const { ethers } = require('hardhat');
const {
  deployProtocol,
  seedPool,
  registerAndFund,
  qualifyCollector,
  assertNavInvariant,
  expectAmt,
  drainToken,
} = require('./helpers.cjs');

describe('QuatriviumFamaCaja - fama de red y canje', function () {
  it('exposes the agreed fame and redeem rates and has no caja lane', async () => {
    const { contract, fama } = await deployProtocol();
    expect(await contract.ACTIVATION_BONUS()).to.equal(ethers.parseUnits('1', 18));
    expect(await fama.FAME_PER_L1_REFERRAL()).to.equal(100n);
    expect(await fama.FAME_PER_LUSD_REDEEM()).to.equal(500n);
    expect(await contract.fameContract()).to.equal(await fama.getAddress());
    for (const dead of ['acreditar', 'canjearFama', 'famaDisponible']) {
      expect(fama.interface.hasFunction(dead), dead).to.equal(false);
    }
  });

  it('does not walk fame up the line on signup', async () => {
    const { contract, fama, owner, extra: a, signers } = await deployProtocol();
    const b = signers[3];
    await contract.connect(a).registerWithSponsor(ethers.ZeroAddress);
    await contract.connect(b).registerWithSponsor(a.address);
    expect(await contract.reputation(a.address)).to.equal(100n);
    expect(await contract.reputation(b.address)).to.equal(100n);
    expect(await contract.reputation(owner.address)).to.equal(100n);
    expect(await fama.networkFame(a.address)).to.equal(0n);
    expect(await fama.networkFame(b.address)).to.equal(0n);
  });

  it('splits network fame by generation on the first paid L1', async () => {
    const {
      token,
      contract,
      fama,
      owner,
      extra: padre,
      tokenAddr,
      contractAddr,
      signers,
    } = await deployProtocol();
    const hijo = signers[3];
    const abuelo = signers[4];
    await seedPool(token, contract, owner, '500');
    await contract.connect(abuelo).registerWithSponsor(ethers.ZeroAddress);
    await contract.connect(padre).registerWithSponsor(abuelo.address);
    await qualifyCollector(token, contract, abuelo);
    await qualifyCollector(token, contract, padre);
    await registerAndFund(token, contract, hijo, '20', padre.address);

    expect(await fama.networkFame(padre.address)).to.equal(0n);
    await contract.connect(hijo).requestLoan(tokenAddr, 0);
    const debt = await contract.outstandingDebt(hijo.address);
    const founderFame0 = await fama.networkFame(owner.address);
    await contract.connect(hijo).repayLoan(tokenAddr, debt.total);

    expect(await fama.networkFame(padre.address)).to.equal(0n);
    expectAmt(await fama.networkFame(abuelo.address), 53n);
    expectAmt((await fama.networkFame(owner.address)) - founderFame0, 40n);
    expect(await contract.reputation(padre.address)).to.equal(300n);
    await assertNavInvariant(token, contract, tokenAddr, contractAddr);
  });

  it('rejects a redeem without L1, not a multiple of 500 or bigger than available fame', async () => {
    const { token, contract, fama, owner, user, tokenAddr } = await deployProtocol();
    await seedPool(token, contract, owner, '500');
    await registerAndFund(token, contract, user, '20');
    await contract.connect(user).donate(tokenAddr, ethers.parseUnits('5', 18));
    expect(await fama.visibleFame(user.address)).to.equal(500n);
    await expect(fama.connect(user).redeemNetworkFame(500n)).to.be.revertedWithCustomError(
      fama,
      'NotVerified'
    );

    await contract.connect(user).requestLoan(tokenAddr, 0);
    await contract
      .connect(user)
      .repayLoan(tokenAddr, (await contract.outstandingDebt(user.address)).total);
    const liqBefore = await contract.totalLiquidity(tokenAddr);
    await expect(fama.connect(user).redeemNetworkFame(100n)).to.be.revertedWithCustomError(
      fama,
      'InvalidFame'
    );
    await expect(fama.connect(user).redeemNetworkFame(500n)).to.be.revertedWithCustomError(
      fama,
      'NoFame'
    );
    expect(await contract.totalLiquidity(tokenAddr)).to.equal(liqBefore);
  });

  it('rejects founder self-donate so fame cannot be printed against the pool', async () => {
    const { token, contract, owner, tokenAddr, contractAddr } = await deployProtocol();
    await token.mint(owner.address, ethers.parseUnits('5', 18));
    await token.connect(owner).approve(contractAddr, ethers.MaxUint256);
    await expect(
      contract.connect(owner).donate(tokenAddr, ethers.parseUnits('5', 18))
    ).to.be.revertedWithoutReason();
  });

  it('rejects pagarCanje from anyone but the fame sibling', async () => {
    const { contract, user, tokenAddr } = await deployProtocol();
    await expect(
      contract.connect(user).payRedemption(tokenAddr, user.address, ethers.parseUnits('1', 18))
    ).to.be.revertedWithoutReason();
  });

  it('blocks redeem while the loan is overdue or in mora', async () => {
    const { token, contract, fama, owner, extra, user, tokenAddr } = await deployProtocol();
    await seedPool(token, contract, owner, '500');
    await registerAndFund(token, contract, user, '20');
    await contract.connect(user).requestLoan(tokenAddr, 0);
    await contract
      .connect(user)
      .repayLoan(tokenAddr, (await contract.outstandingDebt(user.address)).total);
    await ethers.provider.send('evm_increaseTime', [48 * 60 * 60]);
    await ethers.provider.send('evm_mine');
    await contract.connect(user).donate(tokenAddr, ethers.parseUnits('5', 18));
    await contract.connect(user).requestLoan(tokenAddr, 0);
    const info = await contract.accounts(user.address);
    await ethers.provider.send('evm_setNextBlockTimestamp', [Number(info.dueAt) + 10]);
    await ethers.provider.send('evm_mine');
    await expect(fama.connect(user).redeemNetworkFame(500n)).to.be.revertedWithCustomError(
      fama,
      'NotVerified'
    );

    await drainToken(token, user, extra);
    await contract.flagDefaultIfOverdue(user.address);
    expect(await contract.delinquent(user.address)).to.equal(true);
    await expect(fama.connect(user).redeemNetworkFame(500n)).to.be.revertedWithCustomError(
      fama,
      'NotVerified'
    );
  });

  it('keeps the 20% cash floor on fame redeem', async () => {
    const {
      token,
      contract,
      fama,
      owner,
      extra: padre,
      tokenAddr,
      signers,
    } = await deployProtocol();
    const abuelo = signers[3];
    const hijo = signers[4];
    await seedPool(token, contract, owner, '500');
    await contract.connect(abuelo).registerWithSponsor(ethers.ZeroAddress);
    await contract.connect(padre).registerWithSponsor(abuelo.address);
    await qualifyCollector(token, contract, abuelo);
    await qualifyCollector(token, contract, padre);
    await registerAndFund(token, contract, hijo, '20', padre.address);
    await contract.connect(hijo).requestLoan(tokenAddr, 0);
    await contract
      .connect(hijo)
      .repayLoan(tokenAddr, (await contract.outstandingDebt(hijo.address)).total);
    expectAmt(await fama.networkFame(abuelo.address), 53n);
    // Con poca caja libre (el piso del 20 %) el canje no sale del fondo.
    await drainToken(token, owner, hijo);
    await expect(fama.connect(abuelo).redeemNetworkFame(50n)).to.be.reverted;
  });

  it('credits 100 fame per donated USDT from the first', async () => {
    const { token, contract, fama, owner, user, tokenAddr, contractAddr } = await deployProtocol();
    await seedPool(token, contract, owner, '50');
    await registerAndFund(token, contract, user, '20');
    const gift = ethers.parseUnits('2', 18);
    await token.mint(user.address, gift);
    await token.connect(user).approve(contractAddr, gift);
    await contract.connect(user).donate(tokenAddr, gift);
    expect(await contract.donated(user.address)).to.equal(gift);
    expect(await fama.visibleFame(user.address)).to.equal(200n);
    expect(await fama.networkFame(user.address)).to.equal(0n);
  });

  it('credits 100 fame on the first full USDT even after dust', async () => {
    const { token, contract, fama, owner, user, tokenAddr, contractAddr } = await deployProtocol();
    await seedPool(token, contract, owner, '50');
    await registerAndFund(token, contract, user, '20');
    await token.mint(user.address, ethers.parseUnits('3', 18));
    await token.connect(user).approve(contractAddr, ethers.MaxUint256);
    await contract.connect(user).donate(tokenAddr, 1n);
    expect(await fama.visibleFame(user.address)).to.equal(0n);
    await contract.connect(user).donate(tokenAddr, ethers.parseUnits('1', 18));
    expect(await fama.visibleFame(user.address)).to.equal(100n);
    await contract.connect(user).donate(tokenAddr, ethers.parseUnits('2', 18));
    expect(await fama.visibleFame(user.address)).to.equal(300n);
    expect(await fama.networkFame(user.address)).to.equal(0n);
  });

  it('sends verification fees to the pool without fame', async () => {
    const { token, contract, fama, owner, user, tokenAddr, contractAddr } = await deployProtocol();
    await seedPool(token, contract, owner, '50');
    await registerAndFund(token, contract, user, '20');
    const fee = ethers.parseUnits('0.5', 18);
    await token.mint(user.address, fee);
    await token.connect(user).approve(contractAddr, fee);
    const liqBefore = await contract.totalLiquidity(tokenAddr);
    await expect(
      contract.connect(user).payVerification(tokenAddr, fee)
    ).to.be.revertedWithoutReason();
    expect(await contract.totalLiquidity(tokenAddr)).to.equal(liqBefore);
    expect(await fama.visibleFame(user.address)).to.equal(0n);
    expect(await contract.donated(user.address)).to.equal(0n);
  });
});
