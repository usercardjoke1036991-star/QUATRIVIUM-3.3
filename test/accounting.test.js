const { expect } = require('chai');
const { ethers } = require('hardhat');
const { deployProtocol, seedPool, registerAndFund, assertNavInvariant } = require('./helpers.cjs');

describe('QuatriviumCredit - Accounting', function () {
  let token, contract, owner, user, tokenAddr, contractAddr;

  beforeEach(async () => {
    ({ token, contract, owner, user, tokenAddr, contractAddr } = await deployProtocol());
    await seedPool(token, contract, owner, '500');
  });

  it('keeps cash + outstanding == liquidity + fees + insurance across deposit, borrow and repay', async () => {
    await assertNavInvariant(token, contract, tokenAddr, contractAddr);

    await registerAndFund(token, contract, user);
    await contract.connect(user).requestLoan(tokenAddr, 0);
    await assertNavInvariant(token, contract, tokenAddr, contractAddr);

    const loan = await contract.accounts(user.address);
    expect(loan.activePrincipal).to.equal(ethers.parseUnits('1', 18));

    const debt = await contract.outstandingDebt(user.address);
    await contract.connect(user).repayLoan(tokenAddr, debt.total);

    const after = await contract.accounts(user.address);
    expect(after.activePrincipal).to.equal(0n);
    await assertNavInvariant(token, contract, tokenAddr, contractAddr);
  });

  it('records LP shares but does not let anyone redeem the pool', async () => {
    const value = await contract.lpValue(owner.address, tokenAddr);
    const pool = ethers.parseUnits('475', 18);
    expect(value).to.equal(pool);

    await expect(
      contract.connect(owner).withdrawLiquidity(tokenAddr, value)
    ).to.be.revertedWithoutReason();
    expect(await contract.lpValue(owner.address, tokenAddr)).to.equal(pool);
    expect(await contract.lpShares(owner.address, tokenAddr)).to.equal(pool);
    expect(await contract.insuranceFund(tokenAddr)).to.equal(ethers.parseUnits('25', 18));
    await assertNavInvariant(token, contract, tokenAddr, contractAddr);
  });

  it('does not let a depositor pull cash while loans are outstanding', async () => {
    await registerAndFund(token, contract, user);
    await contract.connect(user).requestLoan(tokenAddr, 0);

    const lpValue = await contract.lpValue(owner.address, tokenAddr);
    await expect(
      contract.connect(owner).withdrawLiquidity(tokenAddr, lpValue)
    ).to.be.revertedWithoutReason();
  });
});
