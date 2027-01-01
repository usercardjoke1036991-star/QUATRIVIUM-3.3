const { expect } = require('chai');
const { ethers } = require('hardhat');
const { deployProtocol, seedPool, qualifyCollector, expectAmt } = require('./helpers.cjs');

const UNO = () => ethers.parseUnits('1', 18);

async function caja(token, addrs) {
  let total = 0n;
  for (const addr of addrs) total += await token.balanceOf(addr);
  return total;
}

async function titulares(token, contract, alta, reserva, personas) {
  return [
    ...personas,
    await alta.getAddress(),
    await reserva.getAddress(),
    await contract.getAddress(),
  ];
}

describe('Alta: invitación, sin invitación y conservación', function () {
  it('con invitación válida el invitador cobra 10 al instante y no se crea LUSD', async () => {
    const { token, contract, alta, reserva, owner, user, extra: padre } = await deployProtocol();
    await seedPool(token, contract, owner, '100');
    await qualifyCollector(token, contract, padre);
    await contract.connect(user).registerWithSponsor(padre.address);

    await token.mint(user.address, ethers.parseUnits('20', 18));
    await token.connect(user).approve(await alta.getAddress(), ethers.MaxUint256);
    await token.connect(user).approve(await contract.getAddress(), ethers.MaxUint256);
    const quienes = await titulares(token, contract, alta, reserva, [
      owner.address,
      user.address,
      padre.address,
    ]);
    const antes = await caja(token, quienes);
    const padreAntes = await token.balanceOf(padre.address);
    const userAntes = await token.balanceOf(user.address);

    await alta.connect(user).payRegistration(padre.address);

    expect(await caja(token, quienes)).to.equal(antes);
    expectAmt((await token.balanceOf(padre.address)) - padreAntes, ethers.parseUnits('10', 18));
    expectAmt(userAntes - (await token.balanceOf(user.address)), ethers.parseUnits('14', 18));
    expectAmt(await token.balanceOf(await alta.getAddress()), 0n);
    expect((await contract.referralNodes(user.address)).parent).to.equal(padre.address);
  });

  it('sin invitación el alta orgánica manda 12 al fundador, 2 al fondo y 1 a Reserva', async () => {
    const { token, contract, alta, reserva, owner, user, tokenAddr } = await deployProtocol();
    await contract.connect(user).registerWithSponsor(ethers.ZeroAddress);
    await token.mint(user.address, ethers.parseUnits('20', 18));
    await token.connect(user).approve(await alta.getAddress(), ethers.MaxUint256);
    const fundadorAntes = await token.balanceOf(owner.address);
    const antes = await caja(
      token,
      await titulares(token, contract, alta, reserva, [owner.address, user.address])
    );

    await alta.connect(user).payRegistration(ethers.ZeroAddress);

    expect(
      await caja(
        token,
        await titulares(token, contract, alta, reserva, [owner.address, user.address])
      )
    ).to.equal(antes);
    expectAmt((await token.balanceOf(owner.address)) - fundadorAntes, ethers.parseUnits('12', 18));
    expectAmt(await reserva.pot(), UNO());
    const dos = ethers.parseUnits('2', 18);
    expectAmt(await contract.totalLiquidity(tokenAddr), ((dos - dos / 20n) * 3n) / 4n);
    expectAmt(await contract.insuranceFund(tokenAddr), dos / 20n);
  });

  it('un invitador no registrado revierte y no mueve LUSD', async () => {
    const { token, contract, owner, user, extra } = await deployProtocol();
    await token.mint(user.address, ethers.parseUnits('15', 18));
    const antesUser = await token.balanceOf(user.address);
    const quienes = [user.address, extra.address, owner.address];
    const antes = await caja(token, quienes);
    await expect(
      contract.connect(user).registerWithSponsor(extra.address)
    ).to.be.revertedWithoutReason();
    expect(await contract.verifiedHumans(user.address)).to.equal(false);
    expect(await token.balanceOf(user.address)).to.equal(antesUser);
    expect(await caja(token, quienes)).to.equal(antes);
  });

  it('no deja invitarse a sí mismo', async () => {
    const { contract, user } = await deployProtocol();
    await expect(
      contract.connect(user).registerWithSponsor(user.address)
    ).to.be.revertedWithoutReason();
    expect(await contract.verifiedHumans(user.address)).to.equal(false);
  });

  it('una segunda cuenta puede nombrar a la primera y esa cobra 10, pagando los otros 5', async () => {
    const { token, contract, alta, reserva, owner, user, extra: primero } = await deployProtocol();
    await seedPool(token, contract, owner, '200');
    await qualifyCollector(token, contract, primero);
    await contract.connect(user).registerWithSponsor(primero.address);
    await token.mint(user.address, ethers.parseUnits('20', 18));
    await token.connect(user).approve(await alta.getAddress(), ethers.MaxUint256);

    const primeroAntes = await token.balanceOf(primero.address);
    const userAntes = await token.balanceOf(user.address);
    const quienes = await titulares(token, contract, alta, reserva, [
      owner.address,
      user.address,
      primero.address,
    ]);
    const antes = await caja(token, quienes);

    await alta.connect(user).payRegistration(primero.address);

    expect(await caja(token, quienes)).to.equal(antes);
    expectAmt((await token.balanceOf(primero.address)) - primeroAntes, ethers.parseUnits('10', 18));
    expectAmt(userAntes - (await token.balanceOf(user.address)), ethers.parseUnits('14', 18));
    expectAmt(await token.balanceOf(await alta.getAddress()), 0n);
  });

  it('el primer L1 de un invitado no paga el bono de 1 LUSD y sí la comisión normal si el invitador está listo', async () => {
    const { token, contract, alta, owner, user, extra: padre, tokenAddr } = await deployProtocol();
    await seedPool(token, contract, owner, '500');
    await qualifyCollector(token, contract, padre);
    await contract.connect(user).registerWithSponsor(padre.address);
    await token.mint(user.address, ethers.parseUnits('25', 18));
    await token.connect(user).approve(await alta.getAddress(), ethers.MaxUint256);
    await token.connect(user).approve(await contract.getAddress(), ethers.MaxUint256);
    await alta.connect(user).payRegistration(padre.address);

    await contract.connect(user).requestLoan(tokenAddr, 0);
    const deuda = await contract.outstandingDebt(user.address);
    const padreAntes = await token.balanceOf(padre.address);

    await contract.connect(user).repayLoan(tokenAddr, deuda.total);

    const comision = (deuda.interest * 1500n) / 10000n;
    const pagadoAlPadre = (await token.balanceOf(padre.address)) - padreAntes;
    expect(String(pagadoAlPadre)).to.equal(String(comision));
  });
});
