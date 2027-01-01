const { expect } = require('chai');
const { ethers } = require('hardhat');
const { deployProtocol, seedPool, registerAndFund, expectAmt } = require('./helpers.cjs');

const UNO = () => ethers.parseUnits('1', 18);
const ALTA = () => ethers.parseUnits('15', 18);

async function deployAltaStack() {
  const ctx = await deployProtocol();
  const { token, user, contractAddr, alta } = ctx;
  await token.mint(user.address, ethers.parseUnits('40', 18));
  await token.connect(user).approve(await alta.getAddress(), ethers.MaxUint256);
  await token.connect(user).approve(contractAddr, ethers.MaxUint256);
  return ctx;
}

describe('Alta 15 LUSD', function () {
  it('sin código parte 12 fundador, 2 fondo, 1 Reserva y deja Alta en cero', async () => {
    const { token, contract, reserva, alta, owner, user, tokenAddr } = await deployAltaStack();
    await contract.connect(user).registerWithSponsor(ethers.ZeroAddress);
    const fundadorAntes = await token.balanceOf(owner.address);
    const boteAntes = await reserva.pot();
    const liqAntes = await contract.totalLiquidity(tokenAddr);
    const seguroAntes = await contract.insuranceFund(tokenAddr);
    const userAntes = await token.balanceOf(user.address);

    await alta.connect(user).payRegistration(ethers.ZeroAddress);

    expect(await alta.registered(user.address)).to.equal(true);
    const dos = ethers.parseUnits('2', 18);
    expectAmt((await token.balanceOf(owner.address)) - fundadorAntes, ethers.parseUnits('12', 18));
    expectAmt((await reserva.pot()) - boteAntes, UNO());
    expectAmt((await token.balanceOf(await reserva.getAddress())) - boteAntes, UNO());
    expectAmt((await contract.totalLiquidity(tokenAddr)) - liqAntes, ((dos - dos / 20n) * 3n) / 4n);
    expectAmt((await contract.insuranceFund(tokenAddr)) - seguroAntes, dos / 20n);
    expectAmt(await contract.prizePool(tokenAddr), (dos - dos / 20n) / 4n);
    expectAmt(await token.balanceOf(await alta.getAddress()), 0n);
    expectAmt(userAntes - (await token.balanceOf(user.address)), ALTA());
    expectAmt(await contract.verificationToPool(user.address), dos);
    expectAmt(await contract.firstSeal(user.address), UNO());
  });

  it('con código paga 10 al invitador, 1 de bienvenida al usuario, 1 al fundador, 2 al fondo y 1 a Reserva', async () => {
    const { token, contract, reserva, alta, owner, user, extra, tokenAddr } =
      await deployAltaStack();
    await seedPool(token, contract, owner, '500');
    await registerAndFund(token, contract, extra, '20');
    await contract.connect(user).registerWithSponsor(extra.address);

    const invitadorAntes = await token.balanceOf(extra.address);
    const fundadorAntes = await token.balanceOf(owner.address);
    const boteAntes = await reserva.pot();
    const liqAntes = await contract.totalLiquidity(tokenAddr);
    const seguroAntes = await contract.insuranceFund(tokenAddr);
    const userAntes = await token.balanceOf(user.address);

    await alta.connect(user).payRegistration(extra.address);

    const dos = ethers.parseUnits('2', 18);
    const pagadoAlInvitador = (await token.balanceOf(extra.address)) - invitadorAntes;
    const pagadoPorElUsuario = userAntes - (await token.balanceOf(user.address));
    expect(String(pagadoAlInvitador)).to.equal(String(ethers.parseUnits('10', 18)));
    expect(String(pagadoPorElUsuario)).to.equal(String(ethers.parseUnits('14', 18)));
    expectAmt((await token.balanceOf(owner.address)) - fundadorAntes, UNO());
    expectAmt((await reserva.pot()) - boteAntes, UNO());
    expectAmt((await contract.totalLiquidity(tokenAddr)) - liqAntes, ((dos - dos / 20n) * 3n) / 4n);
    expectAmt((await contract.insuranceFund(tokenAddr)) - seguroAntes, dos / 20n);
    expectAmt(await contract.prizePool(tokenAddr), ((dos - dos / 20n) / 4n) * 2n);
    expectAmt(await token.balanceOf(await alta.getAddress()), 0n);
    expectAmt(await contract.verificationToPool(user.address), dos);
    expectAmt(await contract.firstSeal(user.address), UNO());
  });

  it('el invitador cobra sin que el usuario pida crédito y no hay bono de 1 LUSD en el primer L1', async () => {
    const { token, contract, alta, owner, user, extra, tokenAddr } = await deployAltaStack();
    await seedPool(token, contract, owner, '500');
    await registerAndFund(token, contract, extra, '20');
    await contract.connect(user).registerWithSponsor(extra.address);
    await alta.connect(user).payRegistration(extra.address);
    const invitadorTrasAlta = await token.balanceOf(extra.address);

    await contract.connect(user).requestLoan(tokenAddr, 0);
    const deuda = await contract.outstandingDebt(user.address);
    await token.mint(user.address, deuda.total);
    await contract.connect(user).repayLoan(tokenAddr, deuda.total);

    // extra no ha pagado su L1: no cobra comisión ni el antiguo bono de activación.
    expect(await token.balanceOf(extra.address)).to.equal(invitadorTrasAlta);
  });

  it('rechaza un invitador sin alta, una autoinvitación y un padre de Credit distinto', async () => {
    const { token, contract, alta, owner, user, extra } = await deployAltaStack();
    await seedPool(token, contract, owner, '500');
    await contract.connect(extra).registerWithSponsor(ethers.ZeroAddress);
    await contract.connect(user).registerWithSponsor(extra.address);

    await expect(alta.connect(user).payRegistration(extra.address)).to.be.revertedWithCustomError(
      alta,
      'InvalidSponsor'
    );
    await expect(alta.connect(user).payRegistration(user.address)).to.be.revertedWithCustomError(
      alta,
      'InvalidSponsor'
    );
    await expect(
      alta.connect(user).payRegistration(ethers.ZeroAddress)
    ).to.be.revertedWithCustomError(alta, 'InvalidSponsor');
  });

  it('rechaza pago sin registro en Credit y con padre de Credit que no coincide con un invitador con alta', async () => {
    const { token, contract, alta, owner, user, extra } = await deployAltaStack();
    await seedPool(token, contract, owner, '500');
    await registerAndFund(token, contract, extra, '20');

    await expect(
      alta.connect(user).payRegistration(ethers.ZeroAddress)
    ).to.be.revertedWithCustomError(alta, 'NotRegistered');

    await contract.connect(user).registerWithSponsor(ethers.ZeroAddress);
    await expect(alta.connect(user).payRegistration(extra.address)).to.be.revertedWithCustomError(
      alta,
      'InvalidSponsor'
    );
  });

  it('el fundador paga su alta como orgánico y no puede usar código', async () => {
    const { token, contract, alta, owner, tokenAddr } = await deployAltaStack();
    await seedPool(token, contract, owner, '500');
    await token.connect(owner).approve(await alta.getAddress(), ethers.MaxUint256);
    const reserva = await ethers.getContractAt('QuatriviumReserve', await alta.reserve());

    await expect(alta.connect(owner).payRegistration(owner.address)).to.be.revertedWithCustomError(
      alta,
      'InvalidSponsor'
    );

    const boteAntes = await reserva.pot();
    const liqAntes = await contract.totalLiquidity(tokenAddr);
    await alta.connect(owner).payRegistration(ethers.ZeroAddress);
    expect(await alta.registered(owner.address)).to.equal(true);
    const dos = ethers.parseUnits('2', 18);
    expectAmt((await reserva.pot()) - boteAntes, UNO());
    expectAmt((await contract.totalLiquidity(tokenAddr)) - liqAntes, ((dos - dos / 20n) * 3n) / 4n);
  });

  it('con Alta el sello no entra por pagarVerificacion directo', async () => {
    const { contract, user, tokenAddr } = await deployAltaStack();
    await expect(
      contract.connect(user).payVerification(tokenAddr, ethers.parseUnits('2', 18))
    ).to.be.revertedWithoutReason();
  });

  it('onAlta solo lo llama el contrato Alta y exige tokens en caja', async () => {
    const { reserva, owner } = await deployAltaStack();
    await expect(
      reserva.connect(owner).onOnboarding(ethers.parseUnits('1', 18))
    ).to.be.revertedWithCustomError(reserva, 'OnlyAdmin');
  });

  it('con Alta, sin pagarRegistro el préstamo revierte', async () => {
    const { token, contract, owner, user, extra, tokenAddr } = await deployAltaStack();
    await seedPool(token, contract, owner, '500');
    await registerAndFund(token, contract, extra, '20');
    await contract.connect(user).registerWithSponsor(extra.address);
    await expect(contract.connect(user).requestLoan(tokenAddr, 0)).to.be.revertedWithoutReason();
  });

  it('tras el primer L1 no se puede pagar el alta otra vez', async () => {
    const { token, contract, alta, owner, user, extra, tokenAddr } = await deployAltaStack();
    await seedPool(token, contract, owner, '500');
    await registerAndFund(token, contract, extra, '20');
    await registerAndFund(token, contract, user, '20', extra.address);
    await contract.connect(user).requestLoan(tokenAddr, 0);
    const deuda = await contract.outstandingDebt(user.address);
    await contract.connect(user).repayLoan(tokenAddr, deuda.total);
    expect(await alta.registered(user.address)).to.equal(true);
    await expect(alta.connect(user).payRegistration(extra.address)).to.be.revertedWithCustomError(
      alta,
      'AlreadyRegistered'
    );
  });
});
