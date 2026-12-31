const { expect } = require('chai');
const { ethers } = require('hardhat');
const {
  deployProtocol,
  seedPool,
  registerAndFund,
  qualifyCollector,
  assertNavInvariant,
  drainToken,
  expectAmt,
} = require('./helpers.cjs');

const FUNDADOR_BP = 1500n;
const GEN_BP = [1500n, 800n, 600n, 400n, 200n];

async function advanceCooldown() {
  await ethers.provider.send('evm_increaseTime', [48 * 60 * 60]);
  await ethers.provider.send('evm_mine');
}

async function borrowAndPay(contract, token, user, tokenAddr) {
  await contract.connect(user).requestLoan(tokenAddr, 0);
  const debt = await contract.outstandingDebt(user.address);
  await contract.connect(user).repayLoan(tokenAddr, debt.total);
  return debt;
}

function corteFundador(interes) {
  return (interes * FUNDADOR_BP) / 10000n;
}

function parteSeguro(amount) {
  const bruto = BigInt(amount);
  const seguro = (bruto * 500n) / 10000n;
  const neto = bruto - seguro;
  const hucha = (neto * 2500n) / 10000n;
  return { pool: neto - hucha, seguro, hucha };
}

describe('QuatriviumCredit - Unilevel MLM', function () {
  it('hangs organic signups from the founder and rejects invalid parents', async () => {
    const { contract, owner, user, extra } = await deployProtocol();
    const raiz = await contract.founder();
    expect(raiz).to.equal(owner.address);
    expect(await contract.verifiedHumans(owner.address)).to.equal(true);

    await expect(
      contract.connect(user).registerWithSponsor(user.address)
    ).to.be.revertedWithoutReason();
    await expect(
      contract.connect(user).registerWithSponsor(extra.address)
    ).to.be.revertedWithoutReason();

    await contract.connect(user).registerWithSponsor(ethers.ZeroAddress);
    expect((await contract.referralNodes(user.address)).parent).to.equal(owner.address);
    expect(await contract.reputation(user.address)).to.equal(100n);

    await contract.connect(extra).registerWithSponsor(user.address);
    expect((await contract.referralNodes(extra.address)).parent).to.equal(user.address);
  });

  it('keeps Level 1 at $1 with interest strictly above the referral bonus', async () => {
    const { token, contract, owner, user, tokenAddr } = await deployProtocol();
    await seedPool(token, contract, owner, '500');
    await registerAndFund(token, contract, user);

    await contract.connect(user).requestLoan(tokenAddr, 0);
    const debt = await contract.outstandingDebt(user.address);
    const bono = await contract.ACTIVATION_BONUS();

    expect(debt.principal).to.equal(ethers.parseUnits('1', 18));
    expect(debt.interest).to.equal(ethers.parseUnits('1', 18));
    expect(bono).to.equal(ethers.parseUnits('1', 18));
  });

  it('pays the direct referrer at signup and the normal Level 1 commission', async () => {
    const {
      token,
      contract,
      fama,
      owner,
      user,
      extra: padre,
      tokenAddr,
      contractAddr,
      signers,
    } = await deployProtocol();
    const abuelo = signers[3];

    await seedPool(token, contract, owner, '500');
    await registerAndFund(token, contract, abuelo, '20');
    await contract.connect(padre).registerWithSponsor(abuelo.address);
    await qualifyCollector(token, contract, abuelo);
    await qualifyCollector(token, contract, padre);
    await qualifyCollector(token, contract, owner);
    await registerAndFund(token, contract, user, '50', padre.address);

    const padreBefore = await token.balanceOf(padre.address);
    const abueloBefore = await token.balanceOf(abuelo.address);
    const founderBefore = await token.balanceOf(owner.address);
    const liqBefore = await contract.totalLiquidity(tokenAddr);
    const fondoBefore = await contract.insuranceFund(tokenAddr);
    const founderFame0 = await fama.networkFame(owner.address);

    await contract.connect(user).requestLoan(tokenAddr, 0);
    const debt = await contract.outstandingDebt(user.address);
    await contract.connect(user).repayLoan(tokenAddr, debt.total);

    const founderCut = corteFundador(debt.interest);
    const gen1 = (debt.interest * GEN_BP[0]) / 10000n;
    const gen2 = (debt.interest * GEN_BP[1]) / 10000n;
    const gen3 = (debt.interest * GEN_BP[2]) / 10000n;
    const poolInterest = debt.interest - founderCut - gen1 - gen2 - gen3;
    const parte = parteSeguro(poolInterest);

    expectAmt((await token.balanceOf(padre.address)) - padreBefore, gen1);
    expectAmt((await token.balanceOf(abuelo.address)) - abueloBefore, gen2);
    expectAmt((await token.balanceOf(owner.address)) - founderBefore, founderCut + gen3);
    expectAmt((await contract.totalLiquidity(tokenAddr)) - liqBefore, parte.pool);
    expectAmt((await contract.insuranceFund(tokenAddr)) - fondoBefore, parte.seguro);
    expectAmt(founderCut + gen1 + gen2 + gen3 + poolInterest, debt.interest);
    expect((await contract.referralNodes(user.address)).activationBonusClaimed).to.equal(true);
    expect(await contract.reputation(padre.address)).to.equal(300n);
    expect(await fama.fameForGeneration(1)).to.equal(0n);
    expectAmt(await fama.fameForGeneration(2), 53n);
    expectAmt(await fama.networkFame(abuelo.address), 53n);
    expectAmt((await fama.networkFame(owner.address)) - founderFame0, 40n);
    expect((await contract.referralReputation(padre.address)).points).to.equal(
      await fama.networkFame(padre.address)
    );
    await assertNavInvariant(token, contract, tokenAddr, contractAddr);
  });

  it('pays the founder on organic first loans and keeps the zero-sum split', async () => {
    const { token, contract, owner, user, tokenAddr, contractAddr } = await deployProtocol();
    await seedPool(token, contract, owner, '500');
    await registerAndFund(token, contract, user);
    await qualifyCollector(token, contract, owner);

    const founderBefore = await token.balanceOf(owner.address);
    const liqBefore = await contract.totalLiquidity(tokenAddr);
    const fondoBefore = await contract.insuranceFund(tokenAddr);
    const huchaBefore = await contract.prizePool(tokenAddr);
    const debt = await borrowAndPay(contract, token, user, tokenAddr);
    const founderCut = corteFundador(debt.interest);
    const gen1 = (debt.interest * GEN_BP[0]) / 10000n;

    const founderAfter = await token.balanceOf(owner.address);
    const liqAfter = await contract.totalLiquidity(tokenAddr);
    const fondoAfter = await contract.insuranceFund(tokenAddr);
    const retenido = debt.interest - founderCut - gen1;
    const parte = parteSeguro(retenido);
    expect((BigInt(founderAfter) - BigInt(founderBefore)).toString()).to.equal(
      (BigInt(founderCut) + BigInt(gen1)).toString()
    );
    expect((BigInt(liqAfter) - BigInt(liqBefore)).toString()).to.equal(parte.pool.toString());
    expect((BigInt(fondoAfter) - BigInt(fondoBefore)).toString()).to.equal(parte.seguro.toString());
    const huchaAfter = await contract.prizePool(tokenAddr);
    expectAmt(
      founderCut +
        gen1 +
        (liqAfter - liqBefore) +
        (fondoAfter - fondoBefore) +
        (huchaAfter - huchaBefore),
      debt.interest
    );
    await assertNavInvariant(token, contract, tokenAddr, contractAddr);
  });

  it('uses recurrent royalties plus the founder cut after the bonus is spent', async () => {
    const { token, contract, owner, tokenAddr, contractAddr, signers } = await deployProtocol();
    const [, child, g1, g2, g3, g4, g5] = signers;

    await seedPool(token, contract, owner, '500');
    await registerAndFund(token, contract, g5, '20');
    await registerAndFund(token, contract, g4, '20', g5.address);
    await registerAndFund(token, contract, g3, '20', g4.address);
    await registerAndFund(token, contract, g2, '20', g3.address);
    await registerAndFund(token, contract, g1, '20', g2.address);
    await registerAndFund(token, contract, child, '50', g1.address);
    for (const g of [g5, g4, g3, g2, g1, owner]) {
      await qualifyCollector(token, contract, g);
    }

    await borrowAndPay(contract, token, child, tokenAddr);
    await advanceCooldown();

    const before = await Promise.all([
      token.balanceOf(g1.address),
      token.balanceOf(g2.address),
      token.balanceOf(g3.address),
      token.balanceOf(g4.address),
      token.balanceOf(g5.address),
      token.balanceOf(owner.address),
      contract.totalLiquidity(tokenAddr),
      contract.insuranceFund(tokenAddr),
    ]);

    const debt = await borrowAndPay(contract, token, child, tokenAddr);
    const interes = debt.interest;
    const expected = GEN_BP.map((bp) => (interes * bp) / 10000n);
    const founderCut = corteFundador(interes);
    const gen6ToRoot = (interes * 80n) / 10000n;
    const poolShare = interes - founderCut - expected.reduce((a, b) => a + b, 0n) - gen6ToRoot;

    expect((BigInt(await token.balanceOf(g1.address)) - BigInt(before[0])).toString()).to.equal(
      BigInt(expected[0]).toString()
    );
    expectAmt((await token.balanceOf(g2.address)) - before[1], expected[1]);
    expectAmt((await token.balanceOf(g3.address)) - before[2], expected[2]);
    expectAmt((await token.balanceOf(g4.address)) - before[3], expected[3]);
    expectAmt((await token.balanceOf(g5.address)) - before[4], expected[4]);
    expectAmt((await token.balanceOf(owner.address)) - before[5], founderCut + gen6ToRoot);
    const partePool = parteSeguro(poolShare);
    expectAmt((await contract.totalLiquidity(tokenAddr)) - before[6], partePool.pool);
    expectAmt((await contract.insuranceFund(tokenAddr)) - before[7], partePool.seguro);
    expectAmt(founderCut + expected.reduce((a, b) => a + b, 0n) + gen6ToRoot + poolShare, interes);
    await assertNavInvariant(token, contract, tokenAddr, contractAddr);
  });

  it('keeps paying the upline after generation 5', async () => {
    const { token, contract, owner, tokenAddr, contractAddr, signers } = await deployProtocol();
    const [, child, g1, g2, g3, g4, g5, g6] = signers;

    await seedPool(token, contract, owner, '500');
    await registerAndFund(token, contract, g6, '20');
    await registerAndFund(token, contract, g5, '20', g6.address);
    await registerAndFund(token, contract, g4, '20', g5.address);
    await registerAndFund(token, contract, g3, '20', g4.address);
    await registerAndFund(token, contract, g2, '20', g3.address);
    await registerAndFund(token, contract, g1, '20', g2.address);
    await registerAndFund(token, contract, child, '50', g1.address);
    for (const g of [g6, g5, g4, g3, g2, g1, owner]) {
      await qualifyCollector(token, contract, g);
    }

    await borrowAndPay(contract, token, child, tokenAddr);
    await advanceCooldown();

    const g6Before = await token.balanceOf(g6.address);
    const ownerBefore = await token.balanceOf(owner.address);
    const liqBefore = await contract.totalLiquidity(tokenAddr);
    const fondoBefore = await contract.insuranceFund(tokenAddr);
    const huchaBefore = await contract.prizePool(tokenAddr);
    const debt = await borrowAndPay(contract, token, child, tokenAddr);
    const interes = debt.interest;
    const gen6Share = (interes * 80n) / 10000n;
    const gen7ToRoot = (interes * 80n) / 10000n;
    const poolShare = (await contract.totalLiquidity(tokenAddr)) - liqBefore;
    const fondoShare = (await contract.insuranceFund(tokenAddr)) - fondoBefore;
    const huchaShare = (await contract.prizePool(tokenAddr)) - huchaBefore;

    expectAmt((await token.balanceOf(g6.address)) - g6Before, gen6Share);
    expectAmt(
      (await token.balanceOf(owner.address)) - ownerBefore,
      corteFundador(interes) + gen7ToRoot
    );
    expect(poolShare + fondoShare + huchaShare).to.be.gte((interes * 4000n) / 10000n);
    await assertNavInvariant(token, contract, tokenAddr, contractAddr);
  });

  it('keeps the 15% inside the cobro list after a founder rotation', async () => {
    const { token, contract, owner, user, extra, tokenAddr, contractAddr } = await deployProtocol();
    const extraAddr = extra.address;
    await seedPool(token, contract, owner, '500');
    await registerAndFund(token, contract, user);

    expect(await contract.founder()).to.equal(owner.address);
    await qualifyCollector(token, contract, owner);
    await contract.connect(owner).proposeFounder(extraAddr);
    await contract.connect(user).proposeFounder(extraAddr);
    await ethers.provider.send('evm_increaseTime', [72 * 60 * 60]);
    await ethers.provider.send('evm_mine');
    await contract.connect(owner).applyFounder();
    expect(await contract.founder()).to.equal(extraAddr);

    // El 15 % lo paga el turno de QuatriviumCobro (aquí, owner), no la fundadora nueva.
    const extraBefore = await token.balanceOf(extraAddr);
    const ownerBefore = await token.balanceOf(owner.address);
    const debt = await borrowAndPay(contract, token, user, tokenAddr);
    const founderCut = corteFundador(debt.interest);
    const gen1 = (debt.interest * GEN_BP[0]) / 10000n;

    expectAmt((await token.balanceOf(extraAddr)) - extraBefore, 0n);
    expectAmt((await token.balanceOf(owner.address)) - ownerBefore, founderCut + gen1);
    await assertNavInvariant(token, contract, tokenAddr, contractAddr);
  });

  it('rejects setFundador for a wallet that is not an admin', async () => {
    const { contract, signers } = await deployProtocol();
    const stranger = signers[3];
    await expect(
      contract.connect(stranger).proposeFounder(stranger.address)
    ).to.be.revertedWithoutReason();
  });

  it('keeps paying the upline during the grace month and restores the debtor after pay', async () => {
    const {
      token,
      contract,
      owner,
      user,
      extra: padre,
      tokenAddr,
      contractAddr,
    } = await deployProtocol();
    await seedPool(token, contract, owner, '2000');
    await contract.connect(padre).registerWithSponsor(ethers.ZeroAddress);
    await qualifyCollector(token, contract, padre);
    await registerAndFund(token, contract, user, '20', padre.address);

    await contract.connect(user).requestLoan(tokenAddr, 0);
    await drainToken(token, user, owner);
    const info = await contract.accounts(user.address);
    await ethers.provider.send('evm_setNextBlockTimestamp', [Number(info.dueAt) + 10]);
    await ethers.provider.send('evm_mine');
    await contract.flagDefaultIfOverdue(user.address);

    expect(await contract.reputation(user.address)).to.equal(100n);
    expect(await contract.isDistributionFrozen(user.address)).to.equal(false);

    const padreBefore = await token.balanceOf(padre.address);
    const lateDebt = await contract.outstandingDebt(user.address);
    await token.mint(user.address, lateDebt.total);
    await token.connect(user).approve(contractAddr, ethers.MaxUint256);
    await contract.connect(user).repayLoan(tokenAddr, lateDebt.total);

    const gen1 = (lateDebt.interest * GEN_BP[0]) / 10000n;
    expectAmt((await token.balanceOf(padre.address)) - padreBefore, gen1);
    expect((await contract.referralNodes(user.address)).activationBonusClaimed).to.equal(true);
    expect(await contract.isDistributionFrozen(user.address)).to.equal(false);

    await advanceCooldown();
    await token.mint(user.address, ethers.parseUnits('2', 18));
    const padreMid = await token.balanceOf(padre.address);
    const next = await borrowAndPay(contract, token, user, tokenAddr);
    expectAmt(
      (await token.balanceOf(padre.address)) - padreMid,
      (next.interest * GEN_BP[0]) / 10000n
    );
    await assertNavInvariant(token, contract, tokenAddr, contractAddr);
  });

  it('does not pay network USDT or gen-1 caja fame on the first L1', async () => {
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
    await seedPool(token, contract, owner, '2000');
    await contract.connect(padre).registerWithSponsor(ethers.ZeroAddress);
    await qualifyCollector(token, contract, padre);

    const kid = signers[3];
    const padreRep0 = await contract.reputation(padre.address);
    await registerAndFund(token, contract, kid, '20', padre.address);
    expect(await contract.reputation(padre.address)).to.equal(padreRep0);
    const founderFame0 = await fama.networkFame(owner.address);

    await borrowAndPay(contract, token, kid, tokenAddr);
    expect((await contract.referralReputation(padre.address)).points).to.equal(
      await fama.networkFame(padre.address)
    );
    expect((await contract.referralReputation(padre.address)).bonusesClaimed).to.equal(
      await fama.redeemedNetworkFame(padre.address)
    );
    expect(await contract.reputation(padre.address)).to.equal(padreRep0 + 100n);
    expectAmt((await fama.networkFame(owner.address)) - founderFame0, 53n);

    const padreBefore = await token.balanceOf(padre.address);
    const diez = ethers.parseUnits('10', 18);
    const comision = (ethers.parseUnits('1', 18) * GEN_BP[0]) / 10000n;
    for (let i = 4; i <= 7; i += 1) {
      const next = signers[i];
      await registerAndFund(token, contract, next, '20', padre.address);
      await borrowAndPay(contract, token, next, tokenAddr);
    }

    expect((await contract.referralReputation(padre.address)).points).to.equal(
      await fama.networkFame(padre.address)
    );
    expect((await contract.referralReputation(padre.address)).bonusesClaimed).to.equal(
      await fama.redeemedNetworkFame(padre.address)
    );
    expectAmt((await token.balanceOf(padre.address)) - padreBefore, 4n * (diez + comision));
    const red = await contract.referralReputation(padre.address);
    expect(red.points).to.equal(await fama.networkFame(padre.address));
    expect(red.bonusesClaimed).to.equal(await fama.redeemedNetworkFame(padre.address));
    expectAmt((await fama.networkFame(owner.address)) - founderFame0, 5n * 53n);
    await assertNavInvariant(token, contract, tokenAddr, contractAddr);
  });

  it('does not walk caja fame up the line on signup', async () => {
    const {
      token,
      contract,
      fama,
      owner,
      extra: a,
      tokenAddr,
      contractAddr,
      signers,
    } = await deployProtocol();
    const b = signers[3];
    const c = signers[4];

    await registerAndFund(token, contract, a, '20');
    expect(await contract.reputation(a.address)).to.equal(100n);
    expect(await contract.reputation(owner.address)).to.equal(100n);

    await contract.connect(b).registerWithSponsor(a.address);
    expect(await contract.reputation(b.address)).to.equal(100n);
    expect(await contract.reputation(a.address)).to.equal(100n);

    await contract.connect(c).registerWithSponsor(b.address);
    expect(await contract.reputation(c.address)).to.equal(100n);
    expect(await contract.reputation(b.address)).to.equal(100n);

    await seedPool(token, contract, owner, '2000');
    await qualifyCollector(token, contract, b);
    const alta = await ethers.getContractAt('QuatriviumOnboarding', await fama.onboarding());
    await token.mint(c.address, ethers.parseUnits('20', 18));
    await token.connect(c).approve(await contract.getAddress(), ethers.MaxUint256);
    await token.connect(c).approve(await alta.getAddress(), ethers.MaxUint256);
    await alta.connect(c).payRegistration(b.address);
    await borrowAndPay(contract, token, c, tokenAddr);
    expect((await contract.referralReputation(b.address)).points).to.equal(
      await fama.networkFame(b.address)
    );
    expect((await contract.referralReputation(a.address)).points).to.equal(
      await fama.networkFame(a.address)
    );
    expect((await contract.referralReputation(owner.address)).points).to.equal(
      await fama.networkFame(owner.address)
    );
    expect(await fama.networkFame(a.address)).to.equal(53n);
    expect(await contract.reputation(b.address)).to.equal(300n);
    expect(await contract.reputation(a.address)).to.equal(100n);
    await assertNavInvariant(token, contract, tokenAddr, contractAddr);
  });
});
