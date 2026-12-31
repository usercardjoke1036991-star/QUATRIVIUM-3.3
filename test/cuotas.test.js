const { expect } = require('chai');
const { ethers } = require('hardhat');
const {
  deployProtocol,
  seedPool,
  registerAndFund,
  assertNavInvariant,
  expectAmt,
} = require('./helpers.cjs');

function montoCuota(total, pagado, totales, pagadas) {
  const restante = total - pagado;
  const left = totales > pagadas ? totales - pagadas : 1n;
  if (left <= 1n) return restante;
  return restante / left;
}

async function advanceCooldown() {
  await ethers.provider.send('evm_increaseTime', [48 * 60 * 60]);
  await ethers.provider.send('evm_mine');
}

async function borrowAndPay(contract, user, tokenAddr) {
  await advanceCooldown();
  await contract.connect(user).requestLoan(tokenAddr, 0);
  const debt = await contract.outstandingDebt(user.address);
  await contract.connect(user).repayLoan(tokenAddr, debt.total);
}

describe('QuatriviumCredit - cuotas desde $50', function () {
  it('keeps Level 1 as a single payment and splits $50 into two installments', async () => {
    const { token, contract, owner, user, tokenAddr, contractAddr } = await deployProtocol({
      harness: true,
    });
    await seedPool(token, contract, owner, '500');
    await registerAndFund(token, contract, user, '200');

    await contract.connect(user).requestLoan(tokenAddr, 0);
    const l1Plan = await contract.repaymentPlans(user.address);
    const debt = await contract.outstandingDebt(user.address);
    expect(l1Plan.totalInstallments).to.equal(1);
    expect(
      montoCuota(debt.total, l1Plan.paid, l1Plan.totalInstallments, l1Plan.paidInstallments)
    ).to.equal(debt.total);
    await contract.connect(user).repayLoan(tokenAddr, debt.total);

    await borrowAndPay(contract, user, tokenAddr);
    await borrowAndPay(contract, user, tokenAddr);

    await contract.forceLevel(user.address, 7);

    await advanceCooldown();
    await contract.connect(user).requestLoan(tokenAddr, 0);
    const full = await contract.outstandingDebt(user.address);
    const plan = await contract.repaymentPlans(user.address);
    expect(plan.totalInstallments).to.equal(2);
    expect(plan.paidInstallments).to.equal(0);
    const cuota = montoCuota(full.total, plan.paid, plan.totalInstallments, plan.paidInstallments);
    expect(cuota).to.equal(full.total / 2n);

    await expect(
      contract.connect(user).repayLoan(tokenAddr, cuota - 1n)
    ).to.be.revertedWithoutReason();

    await contract.connect(user).repayLoan(tokenAddr, cuota);
    expect((await contract.accounts(user.address)).activePrincipal).to.equal(
      ethers.parseUnits('50', 18)
    );

    const midDebt = await contract.outstandingDebt(user.address);
    const mid = await contract.repaymentPlans(user.address);
    expect(mid.paidInstallments).to.equal(1);
    const segunda = montoCuota(
      midDebt.total,
      mid.paid,
      mid.totalInstallments,
      mid.paidInstallments
    );
    expect(segunda).to.equal(full.total - cuota);

    await contract.connect(user).repayLoan(tokenAddr, segunda);
    expect((await contract.accounts(user.address)).activePrincipal).to.equal(0n);
    const done = await contract.repaymentPlans(user.address);
    expect(done.paid).to.equal(0n);
    await assertNavInvariant(token, contract, tokenAddr, contractAddr);
  });

  it('pays referral commissions on each installment, adding up to the full share', async () => {
    const {
      token,
      contract,
      owner,
      user,
      extra: padre,
      tokenAddr,
    } = await deployProtocol({ harness: true });
    await seedPool(token, contract, owner, '500');
    await registerAndFund(token, contract, padre, '20');
    await contract.connect(padre).requestLoan(tokenAddr, 0);
    await contract
      .connect(padre)
      .repayLoan(tokenAddr, (await contract.outstandingDebt(padre.address)).total);
    await advanceCooldown();
    await registerAndFund(token, contract, user, '200', padre.address);

    await contract.connect(user).requestLoan(tokenAddr, 0);
    const first = await contract.outstandingDebt(user.address);
    await contract.connect(user).repayLoan(tokenAddr, first.total);
    await borrowAndPay(contract, user, tokenAddr);
    await borrowAndPay(contract, user, tokenAddr);

    await contract.forceLevel(user.address, 7);

    await advanceCooldown();
    const padreBefore = await token.balanceOf(padre.address);
    await contract.connect(user).requestLoan(tokenAddr, 0);
    const debt = await contract.outstandingDebt(user.address);
    const plan = await contract.repaymentPlans(user.address);
    const fullShare = (debt.interest * 1500n) / 10000n;
    const cuota = montoCuota(debt.total, plan.paid, plan.totalInstallments, plan.paidInstallments);

    await contract.connect(user).repayLoan(tokenAddr, cuota);
    const afterFirst = await token.balanceOf(padre.address);
    const firstSlice = afterFirst - padreBefore;
    expect(firstSlice).to.be.gt(0n);
    expect(firstSlice).to.be.lt(fullShare);

    const mid = await contract.repaymentPlans(user.address);
    const midDebt = await contract.outstandingDebt(user.address);
    await contract
      .connect(user)
      .repayLoan(
        tokenAddr,
        montoCuota(midDebt.total, mid.paid, mid.totalInstallments, mid.paidInstallments)
      );
    const afterAll = await token.balanceOf(padre.address);
    expectAmt(afterAll - padreBefore, fullShare);
  });

  it('lets an unlocked user keep requesting any lower level and rejects locked levels', async () => {
    const { token, contract, owner, user, tokenAddr } = await deployProtocol({ harness: true });
    await seedPool(token, contract, owner, '500');
    await registerAndFund(token, contract, user, '200');

    await expect(contract.connect(user).requestLoan(tokenAddr, 2)).to.be.revertedWithoutReason();

    await contract.connect(user).requestLoan(tokenAddr, 1);
    let debt = await contract.outstandingDebt(user.address);
    await contract.connect(user).repayLoan(tokenAddr, debt.total);
    await borrowAndPay(contract, user, tokenAddr);
    await borrowAndPay(contract, user, tokenAddr);

    await advanceCooldown();
    await contract.connect(user).requestLoan(tokenAddr, 1);
    expect((await contract.accounts(user.address)).activePrincipal).to.equal(
      ethers.parseUnits('1', 18)
    );
    debt = await contract.outstandingDebt(user.address);
    await contract.connect(user).repayLoan(tokenAddr, debt.total);
  });

  it('keeps on-time ranking if installments are skipped and the loan is paid before the final due date', async () => {
    const { token, contract, owner, user, tokenAddr } = await deployProtocol({ harness: true });
    await seedPool(token, contract, owner, '500');
    await registerAndFund(token, contract, user, '200');

    await contract.connect(user).requestLoan(tokenAddr, 0);
    let debt = await contract.outstandingDebt(user.address);
    await contract.connect(user).repayLoan(tokenAddr, debt.total);
    await borrowAndPay(contract, user, tokenAddr);
    await borrowAndPay(contract, user, tokenAddr);

    await contract.forceLevel(user.address, 7);

    await advanceCooldown();
    const before = await contract.progressOf(user.address);
    await contract.connect(user).requestLoan(tokenAddr, 0);
    const plan = await contract.repaymentPlans(user.address);
    const info = await contract.accounts(user.address);
    expect(plan.totalInstallments).to.equal(2);
    expect(plan.installmentDueAt).to.be.lt(info.dueAt);

    await ethers.provider.send('evm_setNextBlockTimestamp', [Number(plan.installmentDueAt) + 10]);
    await ethers.provider.send('evm_mine');
    await expect(contract.flagDefaultIfOverdue(user.address)).to.be.revertedWithoutReason();

    debt = await contract.outstandingDebt(user.address);
    await contract.connect(user).repayLoan(tokenAddr, debt.total);
    expect((await contract.accounts(user.address)).activePrincipal).to.equal(0n);
    const after = await contract.progressOf(user.address);
    expect(after[1]).to.equal(before[1] + 1n);
  });
});
