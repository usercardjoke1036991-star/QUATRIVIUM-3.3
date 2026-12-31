const { expect } = require('chai');
const { deployProtocol, seedPool, registerAndFund } = require('./helpers.cjs');

describe('Tope de tasa al pedir un préstamo', function () {
  it('revierte TasaSubio si la tasa del momento supera la aceptada y presta si cabe', async () => {
    const { token, contract, owner, user, tokenAddr } = await deployProtocol();
    await seedPool(token, contract, owner, '500');
    await registerAndFund(token, contract, user);
    const tasa = await contract.currentInterestRate(tokenAddr);
    const piso = (await contract.loanTier(1))[2];
    const aplicada = tasa > piso ? tasa : piso;
    await expect(
      contract.connect(user).requestLoanWithCap(tokenAddr, 0, aplicada - 1n)
    ).to.be.revertedWithCustomError(contract, 'RateExceeded');
    expect((await contract.accounts(user.address)).activePrincipal).to.equal(0n);
    await contract.connect(user).requestLoanWithCap(tokenAddr, 0, aplicada);
    expect((await contract.accounts(user.address)).appliedRateBps).to.equal(aplicada);
  });
});
