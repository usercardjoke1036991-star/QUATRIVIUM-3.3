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
    await contract.connect(user).registrarHumanoConPadre(ethers.ZeroAddress);
    const fundadorAntes = await token.balanceOf(owner.address);
    const boteAntes = await reserva.bote();
    const liqAntes = await contract.totalLiquidity(tokenAddr);
    const seguroAntes = await contract.fondoSeguro(tokenAddr);
    const userAntes = await token.balanceOf(user.address);

    await alta.connect(user).pagarRegistro(ethers.ZeroAddress);

    expect(await alta.registroHecho(user.address)).to.equal(true);
    const dos = ethers.parseUnits('2', 18);
    expectAmt((await token.balanceOf(owner.address)) - fundadorAntes, ethers.parseUnits('12', 18));
    expectAmt((await reserva.bote()) - boteAntes, UNO());
    expectAmt((await token.balanceOf(await reserva.getAddress())) - boteAntes, UNO());
    expectAmt((await contract.totalLiquidity(tokenAddr)) - liqAntes, ((dos - dos / 20n) * 3n) / 4n);
    expectAmt((await contract.fondoSeguro(tokenAddr)) - seguroAntes, dos / 20n);
    expectAmt(await contract.huchaPremios(tokenAddr), (dos - dos / 20n) / 4n);
    expectAmt(await token.balanceOf(await alta.getAddress()), 0n);
    expectAmt(userAntes - (await token.balanceOf(user.address)), ALTA());
    expectAmt(await contract.verificadoAlPool(user.address), dos);
    expectAmt(await contract.reservaPrimera(user.address), UNO());
  });

  it('con código paga 10 al invitador, 1 de bienvenida al usuario, 1 al fundador, 2 al fondo y 1 a Reserva', async () => {
    const { token, contract, reserva, alta, owner, user, extra, tokenAddr } =
      await deployAltaStack();
    await seedPool(token, contract, owner, '500');
    await registerAndFund(token, contract, extra, '20');
    await contract.connect(user).registrarHumanoConPadre(extra.address);

    const invitadorAntes = await token.balanceOf(extra.address);
    const fundadorAntes = await token.balanceOf(owner.address);
    const boteAntes = await reserva.bote();
    const liqAntes = await contract.totalLiquidity(tokenAddr);
    const seguroAntes = await contract.fondoSeguro(tokenAddr);
    const userAntes = await token.balanceOf(user.address);

    await alta.connect(user).pagarRegistro(extra.address);

    const dos = ethers.parseUnits('2', 18);
    expectAmt((await token.balanceOf(extra.address)) - invitadorAntes, ethers.parseUnits('10', 18));
    expectAmt(userAntes - (await token.balanceOf(user.address)), ethers.parseUnits('14', 18));
    expectAmt((await token.balanceOf(owner.address)) - fundadorAntes, UNO());
    expectAmt((await reserva.bote()) - boteAntes, UNO());
    expectAmt((await contract.totalLiquidity(tokenAddr)) - liqAntes, ((dos - dos / 20n) * 3n) / 4n);
    expectAmt((await contract.fondoSeguro(tokenAddr)) - seguroAntes, dos / 20n);
    expectAmt(await contract.huchaPremios(tokenAddr), ((dos - dos / 20n) / 4n) * 2n);
    expectAmt(await token.balanceOf(await alta.getAddress()), 0n);
    expectAmt(await contract.verificadoAlPool(user.address), dos);
    expectAmt(await contract.reservaPrimera(user.address), UNO());
  });

  it('el invitador cobra sin que el usuario pida crédito y no hay bono de 1 LUSD en el primer L1', async () => {
    const { token, contract, alta, owner, user, extra, tokenAddr } = await deployAltaStack();
    await seedPool(token, contract, owner, '500');
    await registerAndFund(token, contract, extra, '20');
    await contract.connect(user).registrarHumanoConPadre(extra.address);
    await alta.connect(user).pagarRegistro(extra.address);
    const invitadorTrasAlta = await token.balanceOf(extra.address);

    await contract.connect(user).solicitarPrestamo(tokenAddr, 0);
    const deuda = await contract.obtenerDeuda(user.address);
    await token.mint(user.address, deuda.total);
    await contract.connect(user).pagarPrestamo(tokenAddr, deuda.total);

    // extra no ha pagado su L1: no cobra comisión ni el antiguo bono de activación.
    expect(await token.balanceOf(extra.address)).to.equal(invitadorTrasAlta);
  });

  it('rechaza un invitador sin alta, una autoinvitación y un padre de Credit distinto', async () => {
    const { token, contract, alta, owner, user, extra } = await deployAltaStack();
    await seedPool(token, contract, owner, '500');
    await contract.connect(extra).registrarHumanoConPadre(ethers.ZeroAddress);
    await contract.connect(user).registrarHumanoConPadre(extra.address);

    await expect(alta.connect(user).pagarRegistro(extra.address)).to.be.revertedWithCustomError(
      alta,
      'InvitadorInvalido'
    );
    await expect(alta.connect(user).pagarRegistro(user.address)).to.be.revertedWithCustomError(
      alta,
      'InvitadorInvalido'
    );
    await expect(
      alta.connect(user).pagarRegistro(ethers.ZeroAddress)
    ).to.be.revertedWithCustomError(alta, 'InvitadorInvalido');
  });

  it('rechaza pago sin registro en Credit y con padre de Credit que no coincide con un invitador con alta', async () => {
    const { token, contract, alta, owner, user, extra } = await deployAltaStack();
    await seedPool(token, contract, owner, '500');
    await registerAndFund(token, contract, extra, '20');

    await expect(
      alta.connect(user).pagarRegistro(ethers.ZeroAddress)
    ).to.be.revertedWithCustomError(alta, 'SinRegistro');

    await contract.connect(user).registrarHumanoConPadre(ethers.ZeroAddress);
    await expect(alta.connect(user).pagarRegistro(extra.address)).to.be.revertedWithCustomError(
      alta,
      'InvitadorInvalido'
    );
  });

  it('el fundador paga su alta como orgánico y no puede usar código', async () => {
    const { token, contract, alta, owner, tokenAddr } = await deployAltaStack();
    await seedPool(token, contract, owner, '500');
    await token.connect(owner).approve(await alta.getAddress(), ethers.MaxUint256);
    const reserva = await ethers.getContractAt('QuatriviumReserva', await alta.reserva());

    await expect(alta.connect(owner).pagarRegistro(owner.address)).to.be.revertedWithCustomError(
      alta,
      'InvitadorInvalido'
    );

    const boteAntes = await reserva.bote();
    const liqAntes = await contract.totalLiquidity(tokenAddr);
    await alta.connect(owner).pagarRegistro(ethers.ZeroAddress);
    expect(await alta.registroHecho(owner.address)).to.equal(true);
    const dos = ethers.parseUnits('2', 18);
    expectAmt((await reserva.bote()) - boteAntes, UNO());
    expectAmt((await contract.totalLiquidity(tokenAddr)) - liqAntes, ((dos - dos / 20n) * 3n) / 4n);
  });

  it('con Alta el sello no entra por pagarVerificacion directo', async () => {
    const { contract, user, tokenAddr } = await deployAltaStack();
    await expect(
      contract.connect(user).pagarVerificacion(tokenAddr, ethers.parseUnits('2', 18))
    ).to.be.revertedWithoutReason();
  });

  it('onAlta solo lo llama el contrato Alta y exige tokens en caja', async () => {
    const { reserva, owner } = await deployAltaStack();
    await expect(
      reserva.connect(owner).onAlta(ethers.parseUnits('1', 18))
    ).to.be.revertedWithCustomError(reserva, 'SoloAdmin');
  });

  it('con Alta, sin pagarRegistro el préstamo revierte', async () => {
    const { token, contract, owner, user, extra, tokenAddr } = await deployAltaStack();
    await seedPool(token, contract, owner, '500');
    await registerAndFund(token, contract, extra, '20');
    await contract.connect(user).registrarHumanoConPadre(extra.address);
    await expect(
      contract.connect(user).solicitarPrestamo(tokenAddr, 0)
    ).to.be.revertedWithoutReason();
  });

  it('tras el primer L1 no se puede pagar el alta otra vez', async () => {
    const { token, contract, alta, owner, user, extra, tokenAddr } = await deployAltaStack();
    await seedPool(token, contract, owner, '500');
    await registerAndFund(token, contract, extra, '20');
    await registerAndFund(token, contract, user, '20', extra.address);
    await contract.connect(user).solicitarPrestamo(tokenAddr, 0);
    const deuda = await contract.obtenerDeuda(user.address);
    await contract.connect(user).pagarPrestamo(tokenAddr, deuda.total);
    expect(await alta.registroHecho(user.address)).to.equal(true);
    await expect(alta.connect(user).pagarRegistro(extra.address)).to.be.revertedWithCustomError(
      alta,
      'YaRegistro'
    );
  });
});
