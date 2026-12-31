const { expect } = require('chai');
const { ethers } = require('hardhat');
const {
  assertDeployConfig,
  assertFounderWallet,
  deploySovereign,
  ZERO,
  SEQUENCER_ARBITRUM_ONE,
} = require('../scripts/deploySovereign.cjs');
const {
  assertOfficialLusd,
  assertOfficialSequencerCode,
  LUSD_ARBITRUM_ONE,
} = require('../scripts/deploy-arbitrum-sovereign.cjs');

describe('Despliegue soberano local', function () {
  it('en 42161 no sigue sin la confirmación del fundador ni sin el feed', function () {
    const founder = '0x5023bf46dB7458B9bb9152a7ffE64f195CD1a047';
    const admins = [
      founder,
      '0x0000000000000000000000000000000000000002',
      '0x0000000000000000000000000000000000000003',
    ];
    const cobradores = [
      founder,
      '0x0000000000000000000000000000000000000005',
      '0x0000000000000000000000000000000000000006',
    ];
    expect(() =>
      assertDeployConfig({
        chainId: 42161,
        founder,
        admins,
        payees: cobradores,
        sequencerFeed: '0xFdB631F5EE196F0ed6FAa767959853A9F217697D',
        confirmFounder: 'no',
        token: '0x93b346b6BC2548dA6A1E7d98E9a421B42541425b',
      })
    ).to.throw(/CONFIRM_FOUNDER_WALLET/);
    expect(() =>
      assertDeployConfig({
        chainId: 42161,
        founder,
        admins,
        payees: cobradores,
        sequencerFeed: ZERO,
        confirmFounder: 'yes',
        token: '0x93b346b6BC2548dA6A1E7d98E9a421B42541425b',
      })
    ).to.throw(/feed/);
    const other = '0x0000000000000000000000000000000000000004';
    expect(() =>
      assertDeployConfig({
        chainId: 42161,
        founder,
        admins,
        payees: cobradores,
        sequencerFeed: other,
        confirmFounder: 'yes',
      })
    ).to.throw(/feed oficial/);
    expect(() =>
      assertDeployConfig({
        chainId: 42161,
        founder,
        admins,
        payees: cobradores.slice(0, 2),
        sequencerFeed: SEQUENCER_ARBITRUM_ONE.toLowerCase(),
        confirmFounder: 'yes',
      })
    ).to.throw(/3 billeteras cobradoras/);
    expect(() =>
      assertDeployConfig({
        chainId: 42161,
        founder,
        admins,
        payees: [founder, founder, founder],
        sequencerFeed: SEQUENCER_ARBITRUM_ONE.toLowerCase(),
        confirmFounder: 'yes',
      })
    ).to.throw(/distintas/);
    expect(() =>
      assertDeployConfig({
        chainId: 42161,
        founder,
        admins,
        payees: [cobradores[1], cobradores[0], cobradores[2]],
        sequencerFeed: SEQUENCER_ARBITRUM_ONE.toLowerCase(),
        confirmFounder: 'yes',
      })
    ).to.throw(/fundadora/);
    assertDeployConfig({
      chainId: 42161,
      founder,
      admins,
      payees: cobradores,
      sequencerFeed: SEQUENCER_ARBITRUM_ONE.toLowerCase(),
      confirmFounder: 'yes',
    });
  });

  it('en 42161 aborta si el LUSD no es el oficial', function () {
    expect(() => assertOfficialLusd(42161, '0x0000000000000000000000000000000000000001')).to.throw(
      /LUSD oficial/
    );
    assertOfficialLusd(42161, LUSD_ARBITRUM_ONE);
    assertOfficialLusd(421614, '0x0000000000000000000000000000000000000001');
  });

  it('despliega en local con el fundador distinto de quien despliega y todo enlazado', async () => {
    const signers = await ethers.getSigners();
    const deployer = signers[0];
    const founder = signers[4];
    const admins = [founder.address, signers[1].address, signers[2].address];
    const cobradores = [founder.address, signers[3].address, signers[5].address];
    const Token = await ethers.getContractFactory('ERC20Mock');
    const token = await Token.deploy();
    const Feed = await ethers.getContractFactory('MockV3Aggregator');
    const feed = await Feed.deploy(0, 0);
    const now = (await ethers.provider.getBlock('latest')).timestamp;
    await feed.setRound(1, 0, now - 7200, now - 7200, 1);
    const out = await deploySovereign({
      chainId: 31337,
      signer: deployer,
      founder: founder.address,
      admins,
      payees: cobradores,
      sequencerFeed: await feed.getAddress(),
      token: await token.getAddress(),
      confirmFounder: 'no',
    });
    expect(await out.credit.founder()).to.equal(founder.address);
    expect(deployer.address.toLowerCase()).to.not.equal(founder.address.toLowerCase());
    expect(await out.credit.sequencerFeed()).to.equal(await feed.getAddress());
    expect(await out.credit.fameContract()).to.equal(await out.fama.getAddress());
    expect(await out.fama.onboarding()).to.equal(await out.alta.getAddress());
    expect(await out.fama.reserve()).to.equal(await out.reserva.getAddress());
    expect(await out.reserva.onboardingSource()).to.equal(await out.alta.getAddress());
    expect(await out.alta.credit()).to.equal(await out.credit.getAddress());
    expect(await out.apk.founder()).to.equal(founder.address);
    expect(await out.credit.adminList(2)).to.equal(signers[2].address);
    expect(await out.credit.collections()).to.equal(await out.cobro.getAddress());
    expect(await out.cobro.payees(0)).to.equal(founder.address);
    expect(await out.cobro.payees(1)).to.equal(signers[3].address);
    expect(await out.cobro.payees(2)).to.equal(signers[5].address);
    expect(await out.cobro.payer(await out.credit.getAddress())).to.equal(true);
    expect(await out.cobro.payer(await out.alta.getAddress())).to.equal(true);
    expect(await out.cobro.payer(await out.reserva.getAddress())).to.equal(true);
  });

  function sequencerProvider({ code = '0x6001600055', round = `0x${'ab'.repeat(160)}` } = {}) {
    return {
      async getCode() {
        return code;
      },
      async call() {
        return round;
      },
    };
  }

  it('exige código y una respuesta de latestRoundData de cinco palabras', async function () {
    await expect(assertOfficialSequencerCode(sequencerProvider({ code: '0x' }))).to.be.rejectedWith(
      /feed oficial/
    );
    await expect(
      assertOfficialSequencerCode(sequencerProvider({ round: '0x' }))
    ).to.be.rejectedWith(/feed oficial/);
    await expect(
      assertOfficialSequencerCode(sequencerProvider({ round: `0x${'11'.repeat(32)}` }))
    ).to.be.rejectedWith(/feed oficial/);
    await expect(assertOfficialSequencerCode(sequencerProvider())).to.not.be.rejected;
  });

  function codeProvider(code) {
    return {
      async getCode() {
        return code;
      },
    };
  }

  it('en 42161 el fundador es una billetera normal, sin código', async function () {
    const eoa = '0x5023bf46dB7458B9bb9152a7ffE64f195CD1a047';
    const contrato = '0x1111111111111111111111111111111111111111';
    await expect(assertFounderWallet(codeProvider('0x'), eoa)).to.not.be.rejected;
    await expect(assertFounderWallet(codeProvider('0x6001600055'), contrato)).to.be.rejectedWith(
      /sin código/
    );
    await expect(assertFounderWallet(null, eoa)).to.be.rejectedWith(/proveedor/);
  });
});
