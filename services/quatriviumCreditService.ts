/**
 * QuatriviumCredit Service — operaciones on-chain con ethers v6.
 */

import {
  Contract,
  Interface,
  ZeroAddress,
  formatUnits,
  id,
  isAddress,
  type AbstractProvider,
  type Signer,
} from 'ethers';
import {
  ALTA_ABI,
  CREDIT_ALTA_LUSD,
  getAltaAddress,
  isAltaConfigured,
} from '../constants/altaConfig';
import { CONTRACT_ABI, ERC20_ABI, getContractAddress } from '../constants/contractConfig';
import { FAMA_ABI, isFamaAddress } from '../constants/famaConfig';
import { FAMA_CANJE_POR_LUSD } from '../constants/fama';
import {
  RANKING_ABI,
  getKnownRankingAddress,
  isRankingConfigured,
} from '../constants/rankingConfig';
import {
  assertTrustedRpc,
  getProviderWithFallback,
  isAccessPaymentEnabled,
  isContractConfigured,
  publicRpcList,
} from '../constants/rpcConfig';
import { getTokenMeta } from '../constants/tokens';
import { isAllowedWei } from '../utils/sanitize';
import { agreedCallData } from '../utils/broadcastRpc';
import {
  CORE_LOAN_LEVEL,
  MAX_LOAN_LEVEL,
  nextClaimableMilestone,
  nextUpcomingMilestone,
} from '../constants/loanTiers';
import { cooldownRestanteDesdeTimestamp } from '../utils/creditCooldown';
import { cobrarComisionIntermediario, isPhraseBackedUp, loadAppWallet } from './appWallet';
import { waitMined } from '../utils/waitMined';

const logWarn = __DEV__ ? console.warn : () => {};
const logInfo = __DEV__ ? console.log : () => {};

let walletSigner: Signer | null = null;

export const setWalletSigner = (signer: Signer) => {
  if (walletSigner === signer) return;
  walletSigner = signer;
};

export const clearWalletSigner = () => {
  walletSigner = null;
};

export const getWalletSigner = () => walletSigner;

const assertContractConfigured = () => {
  if (!isContractConfigured() || !isAddress(getContractAddress())) {
    throw new Error('Contrato no configurado. Define EXPO_PUBLIC_CONTRACT_ADDRESS_MAINNET.');
  }
};

const recoverAppSigner = async (): Promise<Signer | null> => {
  const app = await loadAppWallet();
  if (!app) return null;
  setWalletSigner(app);
  return app;
};

const getProviderAndSigner = async () => {
  const provider = await assertTrustedRpc(getProviderWithFallback());
  let signer = walletSigner;
  if (!signer || !signer.provider) {
    signer = await recoverAppSigner();
    return { provider, signer };
  }
  const connected = await signer.provider.getNetwork().catch(() => null);
  const expected = Number((await provider.getNetwork()).chainId);
  if (connected && Number(connected.chainId) !== expected) {
    signer = await recoverAppSigner();
  }
  return { provider, signer };
};

const requireSigner = async () => {
  const { signer, provider } = await getProviderAndSigner();
  if (!signer) {
    throw new Error('no-wallet');
  }
  return { signer, provider };
};

const requireInternalSigner = async () => {
  const pair = await requireSigner();
  const app = await loadAppWallet();
  const current = (await pair.signer.getAddress()).toLowerCase();
  if (!app || app.address.toLowerCase() !== current) {
    throw new Error('internal-wallet-only');
  }
  return pair;
};

const assertToken = (tokenAddress: string) => {
  if (!getTokenMeta(tokenAddress)) {
    throw new Error('token-not-in-app');
  }
};

const assertAmount = (amountWei: string) => {
  if (!isAllowedWei(amountWei)) {
    throw new Error('invalid-amount');
  }
};

const contractWith = (runner: Signer | AbstractProvider) => {
  assertContractConfigured();
  return new Contract(getContractAddress(), CONTRACT_ABI, runner);
};

export type ProtocolCaps = {
  maxLevel: number;
  canClaimHitos: boolean;
  canDonate: boolean;
  canCanjearFama: boolean;
  canRacha: boolean;
  canPagarVerificacion: boolean;
};

const DEFAULT_CAPS: ProtocolCaps = {
  maxLevel: CORE_LOAN_LEVEL,
  canClaimHitos: false,
  canDonate: false,
  canCanjearFama: false,
  canRacha: false,
  canPagarVerificacion: false,
};

export function cachedProtocolCaps(): ProtocolCaps {
  return capsCache?.caps || DEFAULT_CAPS;
}

/** Un revert del contrato es “eso no está”. Timeout o red caída no lo son. */
export function isUnreadRpc(error: unknown): boolean {
  const code = String((error as { code?: string } | null)?.code || '');
  return code !== 'CALL_EXCEPTION';
}

let capsCache: { addr: string; caps: ProtocolCaps } | null = null;

export function asWeiString(value: unknown): string {
  try {
    if (typeof value === 'bigint') return value.toString();
    const text = String(value ?? '0').trim();
    return /^\d+$/.test(text) ? text : '0';
  } catch {
    return '0';
  }
}

function asFamePoints(value: unknown): number {
  try {
    const n = Number(typeof value === 'bigint' ? value : String(value ?? '0'));
    if (!Number.isFinite(n) || n < 0) return 0;
    return Math.floor(n);
  } catch {
    return 0;
  }
}

async function readFamaHermano(credit: Contract): Promise<string | null> {
  try {
    const hermano = await credit.fameContract();
    return isFamaAddress(String(hermano || '')) ? String(hermano) : '';
  } catch (error) {
    if (isUnreadRpc(error)) return null;
    return '';
  }
}

const proposeAdmin = async (fragment: string, args: unknown[]) => {
  const { signer } = await requireSigner();
  const contract = contractWith(signer);
  const data = contract.interface.encodeFunctionData(fragment, args);
  const tx = await contract.proposeAdminAction(data);
  return waitMined(tx);
};

const assertProposalId = (id: number) => {
  if (!Number.isInteger(id) || id < 1) throw new Error('no-admin-proposal');
};

async function agreedUintAt(
  contract: Contract,
  method: string,
  args: readonly unknown[],
  index = 0
): Promise<bigint> {
  const data = contract.interface.encodeFunctionData(method, [...args]);
  const agreed = await agreedCallData(publicRpcList(), await contract.getAddress(), data);
  if (agreed.kind !== 'value') throw new Error('rpc-money-mismatch');
  const decoded = contract.interface.decodeFunctionResult(method, agreed.value);
  return BigInt(decoded[index]);
}

const asegurarAprobacionToken = async (
  signer: Signer,
  userAddress: string,
  tokenAddress: string,
  amountWei: string,
  spender = getContractAddress()
) => {
  const tokenContract = new Contract(tokenAddress, ERC20_ABI, signer);
  const allowance = await agreedUintAt(tokenContract, 'allowance', [userAddress, spender]);
  const required = BigInt(amountWei);

  if (allowance < required) {
    logInfo('Aprobando token para el contrato...');
    const txApprove = await tokenContract.approve(spender, required);
    await waitMined(txApprove);
    logInfo('Token aprobado');
  }
};

export const QuatriviumCreditService = {
  detectarCapacidadProtocolo: async (): Promise<ProtocolCaps> => {
    if (!isContractConfigured() || !isAddress(getContractAddress())) {
      return DEFAULT_CAPS;
    }
    const addr = getContractAddress().toLowerCase();
    if (capsCache?.addr === addr) return capsCache.caps;
    const { provider } = await getProviderAndSigner();
    const credit = contractWith(provider);
    let maxLevel = CORE_LOAN_LEVEL;
    let canClaimHitos = false;
    let canDonate = false;
    let canCanjearFama = false;
    let canRacha = false;
    let canPagarVerificacion = false;
    let unread = false;
    const miss = (error: unknown) => {
      if (isUnreadRpc(error)) unread = true;
    };
    try {
      const row = await credit.loanTier(CORE_LOAN_LEVEL + 1);
      if (BigInt(row[0] ?? 0) > 0n) maxLevel = MAX_LOAN_LEVEL;
    } catch (error) {
      miss(error);
    }
    try {
      await credit.milestoneClaimed(ZeroAddress);
      canClaimHitos = true;
    } catch (error) {
      miss(error);
    }
    try {
      await credit.donated(ZeroAddress);
      canDonate = true;
    } catch (error) {
      miss(error);
    }
    const hermano = await readFamaHermano(credit);
    if (hermano === null) unread = true;
    else canCanjearFama = Boolean(hermano);
    if (canCanjearFama && hermano) {
      try {
        const fama = new Contract(hermano, FAMA_ABI, provider);
        await fama.FAME_PER_STREAK_DAY();
        canRacha = true;
      } catch (error) {
        miss(error);
      }
    }
    try {
      const code = await provider.getCode(addr);
      const sel = id('payVerification(address,uint256)').slice(2, 10).toLowerCase();
      canPagarVerificacion = Boolean(code) && code.toLowerCase().includes(sel);
    } catch (error) {
      miss(error);
    }
    if (unread) {
      if (capsCache?.addr === addr) return capsCache.caps;
      throw new Error('caps-unread');
    }
    const caps = {
      maxLevel,
      canClaimHitos,
      canDonate,
      canCanjearFama,
      canRacha,
      canPagarVerificacion,
    };
    capsCache = { addr, caps };
    return caps;
  },

  connectWallet: async () => {
    const { signer } = await getProviderAndSigner();
    if (!signer) {
      throw new Error('no-wallet');
    }
    return signer.getAddress();
  },

  depositar: async (amountInWei: string, tokenAddress: string) => {
    assertToken(tokenAddress);
    assertAmount(amountInWei);
    const { signer } = await requireInternalSigner();
    const userAddress = await signer.getAddress();
    await asegurarAprobacionToken(signer, userAddress, tokenAddress, amountInWei);
    const tx = await contractWith(signer).depositLiquidity(tokenAddress, amountInWei);
    return waitMined(tx);
  },

  retirar: async (_amountInWei: string, _tokenAddress: string) => {
    throw new Error('pool locked');
  },

  solicitar: async (tokenAddress: string, nivel = 0, tasaMaximaBP?: number) => {
    assertToken(tokenAddress);
    if (!Number.isInteger(nivel) || nivel < 0 || nivel > MAX_LOAN_LEVEL) {
      throw new Error('invalid-level');
    }
    const { signer } = await requireInternalSigner();
    const phraseOk = await isPhraseBackedUp().catch(() => false);
    if (!phraseOk) {
      throw new Error('phrase-required');
    }
    const userAddressForGate = await signer.getAddress();
    if (isAltaConfigured()) {
      let altaPaid = false;
      try {
        const alta = new Contract(getAltaAddress(), ALTA_ABI, signer);
        altaPaid = Boolean(await alta.registered(userAddressForGate));
      } catch {
        altaPaid = false;
      }
      if (!altaPaid) throw new Error('access-required');
    }
    if (!isAltaConfigured()) {
      const credit = contractWith(signer);
      const donated = await credit.donated(userAddressForGate).catch(() => 0n);
      if (BigInt(donated.toString()) < 2n * 10n ** 18n) {
        throw new Error('access-required');
      }
    }
    const credit = contractWith(signer);
    const cap =
      typeof tasaMaximaBP === 'number' && Number.isFinite(tasaMaximaBP) && tasaMaximaBP > 0
        ? Math.round(tasaMaximaBP)
        : 0;
    if (cap > 0) {
      await credit.requestLoanWithCap.staticCall(tokenAddress, nivel, cap);
    } else {
      await credit.requestLoan.staticCall(tokenAddress, nivel);
    }
    await cobrarComisionIntermediario(signer, true);
    const tx =
      cap > 0
        ? await credit.requestLoanWithCap(tokenAddress, nivel, cap)
        : await credit.requestLoan(tokenAddress, nivel);
    const receipt = await waitMined(tx);
    const userAddress = await signer.getAddress();
    const remaining = await agreedUintAt(credit, 'outstandingDebt', [userAddress], 2);
    if (remaining > 0n) {
      await asegurarAprobacionToken(signer, userAddress, tokenAddress, remaining.toString());
    }
    return receipt;
  },

  cobrarBonoHito: async (tokenAddress: string) => {
    assertToken(tokenAddress);
    const { signer } = await requireInternalSigner();
    const credit = contractWith(signer);
    await credit.claimMilestoneBonus.staticCall(tokenAddress);
    const tx = await credit.claimMilestoneBonus(tokenAddress);
    return waitMined(tx);
  },

  donar: async (amountInWei: string, tokenAddress: string) => {
    if (!isAccessPaymentEnabled()) {
      throw new Error('donate-real-only');
    }
    assertToken(tokenAddress);
    assertAmount(amountInWei);
    const { signer } = await requireInternalSigner();
    const userAddress = await signer.getAddress();
    await asegurarAprobacionToken(signer, userAddress, tokenAddress, amountInWei);
    const credit = contractWith(signer);
    await credit.donate.staticCall(tokenAddress, amountInWei);
    const tx = await credit.donate(tokenAddress, amountInWei);
    return waitMined(tx);
  },

  pagarVerificacion: async (amountInWei: string, tokenAddress: string) => {
    if (!isAccessPaymentEnabled()) {
      throw new Error('donate-real-only');
    }
    assertToken(tokenAddress);
    assertAmount(amountInWei);
    const { signer } = await requireInternalSigner();
    const userAddress = await signer.getAddress();
    await asegurarAprobacionToken(signer, userAddress, tokenAddress, amountInWei);
    const credit = contractWith(signer);
    await credit.payVerification.staticCall(tokenAddress, amountInWei);
    const tx = await credit.payVerification(tokenAddress, amountInWei);
    return waitMined(tx);
  },

  pagarRegistroAlta: async (tokenAddress: string, invitador?: string) => {
    if (!isAltaConfigured()) {
      throw new Error('access-not-ready');
    }
    assertToken(tokenAddress);
    const amountInWei = (BigInt(CREDIT_ALTA_LUSD) * 10n ** 18n).toString();
    const sponsor = invitador && isAddress(invitador) ? invitador : ZeroAddress;
    const { signer } = await requireInternalSigner();
    const userAddress = await signer.getAddress();
    await asegurarAprobacionToken(signer, userAddress, tokenAddress, amountInWei, getAltaAddress());
    const alta = new Contract(getAltaAddress(), ALTA_ABI, signer);
    await alta.payRegistration.staticCall(sponsor);
    const tx = await alta.payRegistration(sponsor);
    return waitMined(tx);
  },

  altaPagada: async (userAddress: string) => {
    if (!isAltaConfigured() || !isAddress(userAddress)) return false;
    try {
      const { provider } = await getProviderAndSigner();
      const alta = new Contract(getAltaAddress(), ALTA_ABI, provider);
      return Boolean(await alta.registered(userAddress));
    } catch (error) {
      throw error;
    }
  },

  /** Alta pagada y nivel 1 pagado: requisito para canjear fama de red y cobrar bonos. */
  cobradorListo: async (userAddress: string) => {
    if (!isContractConfigured() || !isAddress(userAddress)) return false;
    try {
      const { provider } = await getProviderAndSigner();
      const credit = contractWith(provider);
      return Boolean(await credit.isCommissionReady(userAddress));
    } catch {
      return false;
    }
  },

  obtenerSaludAdmin: async (tokenAddress: string) => {
    if (!isContractConfigured() || !isAddress(tokenAddress)) return null;
    try {
      const { provider } = await getProviderAndSigner();
      const credit = contractWith(provider);
      const token = new Contract(tokenAddress, ERC20_ABI, provider);
      const [cash, outstanding, liquidity] = await Promise.all([
        token.balanceOf(getContractAddress()),
        credit.outstandingLoans(tokenAddress),
        credit.totalLiquidity(tokenAddress),
      ]);
      let reservaBote: bigint | null = null;
      let reservaLocked: bigint | null = null;
      let reservaApyBps: number | null = null;
      try {
        const { getReservaAddress, isReservaConfigured, RESERVA_ABI } = await import(
          '../constants/reservaConfig'
        );
        if (!isReservaConfigured()) {
          reservaBote = 0n;
          reservaLocked = 0n;
          reservaApyBps = 0;
        } else {
          const reserva = new Contract(getReservaAddress(), RESERVA_ABI, provider);
          const salud = await reserva.reserveHealth();
          reservaBote = BigInt(salud.bote_ ?? salud[0] ?? 0n);
          reservaLocked = BigInt(salud.bloqueado_ ?? salud[1] ?? 0n);
          reservaApyBps = Number(salud.apyBps ?? salud[2] ?? 0);
        }
      } catch {
        reservaBote = null;
        reservaLocked = null;
        reservaApyBps = null;
      }
      return {
        cash: BigInt(cash),
        outstanding: BigInt(outstanding),
        liquidity: BigInt(liquidity),
        fees: 0n,
        reservaBote,
        reservaLocked,
        reservaApyBps,
      };
    } catch {
      return null;
    }
  },

  obtenerFama: async (userAddress: string) => {
    const empty = {
      visible: 0,
      red: 0,
      racha: 0,
      redCanjeada: 0,
      redDisponible: 0,
    };
    if (!isAddress(userAddress) || !isContractConfigured()) return null;
    const { provider } = await getProviderAndSigner();
    const hermano = await readFamaHermano(contractWith(provider));
    if (hermano === null) return null;
    if (!hermano) return empty;
    const lane = async (work: Promise<unknown>, optional: boolean): Promise<number | null> => {
      try {
        return asFamePoints(await work);
      } catch (error) {
        if (isUnreadRpc(error) || !optional) return null;
        return 0;
      }
    };
    try {
      const fama = new Contract(hermano, FAMA_ABI, provider);
      const [visible, red, racha, redCanjeada, redDisponible] = await Promise.all([
        lane(fama.visibleFame(userAddress), true),
        lane(fama.networkFame(userAddress), true),
        lane(fama.streakFame(userAddress), true),
        lane(fama.redeemedNetworkFame(userAddress), true),
        lane(fama.availableNetworkFame(userAddress), true),
      ]);
      if ([visible, red, racha, redCanjeada, redDisponible].some((value) => value === null)) {
        return null;
      }
      return {
        visible: visible ?? 0,
        red: red ?? 0,
        racha: racha ?? 0,
        redCanjeada: redCanjeada ?? 0,
        redDisponible: redDisponible ?? 0,
      };
    } catch {
      return null;
    }
  },

  obtenerRacha: async (userAddress: string) => {
    const empty = {
      dias: 0,
      diasMax: 0,
      ultimoDia: 0,
      famaDias: 0,
      hitoCobrado: 0,
      siguienteHito: 0,
      bonoPendienteUsd: 0,
      graciaVigente: false,
    };
    if (!isAddress(userAddress) || !isContractConfigured()) return null;
    const { provider } = await getProviderAndSigner();
    const hermano = await readFamaHermano(contractWith(provider));
    if (hermano === null) return null;
    if (!hermano) return empty;
    try {
      const fama = new Contract(hermano, FAMA_ABI, provider);
      const row = await fama.getStreak(userAddress);
      const pendingWei = BigInt(row.pendingBonus ?? row[6] ?? 0);
      return {
        dias: Number(row.dayCount ?? row[0] ?? 0) || 0,
        diasMax: Number(row.maxDayCount ?? row[1] ?? 0) || 0,
        ultimoDia: Number(row.lastDay ?? row[2] ?? 0) || 0,
        famaDias: Number(row.dayFame ?? row[3] ?? 0) || 0,
        hitoCobrado: Number(row.milestoneClaimed ?? row[4] ?? 0) || 0,
        siguienteHito: Number(row.nextMilestone ?? row[5] ?? 0) || 0,
        bonoPendienteUsd: Number(formatUnits(pendingWei, 18)) || 0,
        graciaVigente: Boolean(row.graceActive ?? row[7]),
      };
    } catch {
      return null;
    }
  },

  /** Suma el día de racha del invitador cuando el invitado pagó el alta con código. */
  notificarRacha: async (hijo: string) => {
    if (!isAddress(hijo)) return;
    const { signer } = await requireInternalSigner();
    const credit = contractWith(signer);
    const hermano = await readFamaHermano(credit);
    if (!hermano) return;
    const caja = new Contract(hermano, FAMA_ABI, signer);
    try {
      await caja.creditOnboardingStreak.staticCall(hijo);
      const tx = await caja.creditOnboardingStreak(hijo);
      await waitMined(tx);
    } catch {
      /* sin alta con código, ya contado o hermano legado */
    }
  },

  cobrarBonoRacha: async () => {
    const { signer } = await requireInternalSigner();
    const credit = contractWith(signer);
    const hermano = await readFamaHermano(credit);
    if (!hermano) throw new Error('racha-legacy');
    const caja = new Contract(hermano, FAMA_ABI, signer);
    await caja.claimStreakReward.staticCall();
    const tx = await caja.claimStreakReward();
    return waitMined(tx);
  },

  canjearFamaRed: async (fama: number) => {
    if (!Number.isInteger(fama) || fama < FAMA_CANJE_POR_LUSD || fama % FAMA_CANJE_POR_LUSD !== 0) {
      throw new Error('invalid-amount');
    }
    const { signer } = await requireInternalSigner();
    const credit = contractWith(signer);
    const hermano = await readFamaHermano(credit);
    if (!hermano) throw new Error('canje-legacy');
    const caja = new Contract(hermano, FAMA_ABI, signer);
    await caja.redeemNetworkFame.staticCall(fama);
    const tx = await caja.redeemNetworkFame(fama);
    return waitMined(tx);
  },

  /** Reclama el premio del mes de la clasificación. Sin argumento cobra el suyo. */
  reclamarPremioRanking: async (periodo: number, paraQuien?: string) => {
    const rankingAddr = getKnownRankingAddress();
    if (!isRankingConfigured() || !isAddress(rankingAddr)) throw new Error('ranking-no-publicado');
    if (!Number.isInteger(periodo) || periodo < 0) throw new Error('invalid-amount');
    const { signer } = await requireInternalSigner();
    const ranking = new Contract(rankingAddr, RANKING_ABI, signer);
    const actual = Number(await ranking.currentPeriod());
    if (periodo >= actual) throw new Error('invalid-amount');
    const yo = (await signer.getAddress()).toLowerCase();
    const otro = paraQuien && isAddress(paraQuien) && paraQuien.toLowerCase() !== yo;
    if (otro) {
      await ranking.claimFor.staticCall(paraQuien, periodo);
      const tx = await ranking.claimFor(paraQuien, periodo);
      return waitMined(tx);
    }
    await ranking.claim.staticCall(periodo);
    const tx = await ranking.claim(periodo);
    return waitMined(tx);
  },

  /** Anota la métrica actual de la billetera en las cuatro tablas del contrato de clasificación. */
  entrarRanking: async () => {
    const rankingAddr = getKnownRankingAddress();
    if (!isRankingConfigured() || !isAddress(rankingAddr)) throw new Error('ranking-no-publicado');
    const { signer } = await requireInternalSigner();
    const ranking = new Contract(rankingAddr, RANKING_ABI, signer);
    await ranking.join.staticCall();
    const tx = await ranking.join();
    return waitMined(tx);
  },

  /** Fija el bote y los puntos de un mes vencido. Lo puede llamar cualquiera. */
  cerrarPeriodoRanking: async (periodo: number) => {
    const rankingAddr = getKnownRankingAddress();
    if (!isRankingConfigured() || !isAddress(rankingAddr)) throw new Error('ranking-no-publicado');
    if (!Number.isInteger(periodo) || periodo < 0) throw new Error('invalid-amount');
    const { signer } = await requireInternalSigner();
    const ranking = new Contract(rankingAddr, RANKING_ABI, signer);
    const actual = Number(await ranking.currentPeriod());
    if (periodo >= actual) throw new Error('invalid-amount');
    // El cierre va por paginas (200 participantes por transaccion): se insiste hasta que el mes quede cerrado.
    let receipt: unknown = null;
    for (let i = 0; i < 12; i += 1) {
      const closed = await ranking.periodClosed(periodo).catch(() => null);
      if (closed === true) break;
      await ranking.closePeriod.staticCall(periodo);
      receipt = await waitMined(await ranking.closePeriod(periodo));
    }
    if (receipt === null) throw new Error('ranking-no-publicado');
    return receipt;
  },

  /** Lectura: periodo actual, si la billetera está anotada y si el mes anterior quedó sin cerrar. */
  rankingStatus: async (wallet: string) => {
    const rankingAddr = getKnownRankingAddress();
    if (!isRankingConfigured() || !isAddress(rankingAddr) || !isAddress(wallet)) return null;
    try {
      const provider = await assertTrustedRpc(getProviderWithFallback());
      const ranking = new Contract(rankingAddr, RANKING_ABI, provider);
      const actual = Number(await ranking.currentPeriod());
      const prev = actual > 0 ? actual - 1 : 0;
      const puestos = await Promise.all([0, 1, 2, 3].map((t) => ranking.placeOf(wallet, t)));
      const entered = puestos.some((p) => Number(p) > 0);
      const [botePrev, puntosPrev, closedPrev] = await Promise.all([
        ranking.lockedPot(prev),
        ranking.lockedPoints(prev),
        ranking.periodClosed(prev).catch(() => null),
      ]);
      const needsClose =
        actual > 0 &&
        (closedPrev === null ? Number(botePrev) === 0 && Number(puntosPrev) === 0 : !closedPrev);
      return {
        period: actual,
        previousPeriod: prev,
        entered,
        needsClose,
      };
    } catch {
      return null;
    }
  },

  /** Lectura: recompensas del mes anterior sin reclamar, por dirección, para cobrar por otro. */
  rankingPreviousClaims: async (addresses: string[]) => {
    const rankingAddr = getKnownRankingAddress();
    const out: Record<string, { prizeUsd: number; claimed: boolean }> = {};
    if (!isRankingConfigured() || !isAddress(rankingAddr) || !addresses.length) return out;
    try {
      const provider = await assertTrustedRpc(getProviderWithFallback());
      const ranking = new Contract(rankingAddr, RANKING_ABI, provider);
      const actual = Number(await ranking.currentPeriod());
      const prev = actual > 0 ? actual - 1 : 0;
      const rows = await Promise.all(
        addresses.map(
          async (address): Promise<[string, { prizeUsd: number; claimed: boolean }] | null> => {
            if (!isAddress(address)) return null;
            try {
              const [monto, ya] = await Promise.all([
                ranking.prizeOf(address, prev),
                ranking.claimed(prev, address),
              ]);
              return [
                address.toLowerCase(),
                { prizeUsd: Number(formatUnits(BigInt(monto), 18)) || 0, claimed: Boolean(ya) },
              ];
            } catch {
              return null;
            }
          }
        )
      );
      for (const row of rows) {
        if (row) out[row[0]] = row[1];
      }
      return out;
    } catch {
      return out;
    }
  },

  pagar: async (amountInWei: string, tokenAddress: string) => {
    assertToken(tokenAddress);
    assertAmount(amountInWei);
    const { signer } = await requireInternalSigner();
    const userAddress = await signer.getAddress();
    await asegurarAprobacionToken(signer, userAddress, tokenAddress, amountInWei);
    const credit = contractWith(signer);
    await credit.repayLoan.staticCall(tokenAddress, amountInWei);
    await cobrarComisionIntermediario(signer, true);
    // Sin gasLimit fijo. ethers estima el gas: el aviso a la Reserva revierte el pago
    // si el límite no cubre el mínimo, y la estimación incluye las 40 generaciones.
    const tx = await credit.repayLoan(tokenAddress, amountInWei);
    const receipt = await waitMined(tx);
    return receipt;
  },

  pagarCuotas: async (tokenAddress: string, count: number) => {
    assertToken(tokenAddress);
    if (!Number.isInteger(count) || count < 1 || count > 12) {
      throw new Error('invalid-amount');
    }
    const { signer } = await requireInternalSigner();
    const userAddress = await signer.getAddress();
    const credit = contractWith(signer);
    await cobrarComisionIntermediario(signer, true);
    let last: unknown = null;
    for (let i = 0; i < count; i += 1) {
      const totalDue = await agreedUintAt(credit, 'outstandingDebt', [userAddress], 2);
      const plan = await credit.repaymentPlans(userAddress);
      const pagado = plan[0] as bigint;
      if (totalDue <= pagado) break;
      const restantes = totalDue - pagado;
      const totales = Number(plan[2]) || 1;
      const pagadas = Number(plan[3]);
      const left = Math.max(1, totales - pagadas);
      const leftover = count - i;
      const amount = leftover >= left || left <= 1 ? restantes : restantes / BigInt(left);
      if (amount <= 0n) break;
      await asegurarAprobacionToken(signer, userAddress, tokenAddress, amount.toString());
      await credit.repayLoan.staticCall(tokenAddress, amount);
      const tx = await credit.repayLoan(tokenAddress, amount);
      last = await waitMined(tx);
      if (leftover >= left || left <= 1) break;
    }
    return last;
  },

  registrarHumano: async (_userAddress: string, padre?: string) => {
    const { signer } = await requireInternalSigner();
    const sponsor = padre && isAddress(padre) ? padre : ZeroAddress;
    const tx = await contractWith(signer).registerWithSponsor(sponsor);
    return waitMined(tx);
  },

  proposeAddAdmin: async (address: string) => {
    if (!isAddress(address)) throw new Error('invalid address');
    return proposeAdmin('addAdmin', [address]);
  },

  proposeRemoveAdmin: async (address: string) => {
    if (!isAddress(address)) throw new Error('invalid address');
    return proposeAdmin('removeAdmin', [address]);
  },

  proposeFundador: async (address: string) => {
    if (!isAddress(address)) throw new Error('invalid address');
    const { signer } = await requireSigner();
    const credit = contractWith(signer);
    await credit.proposeFounder.staticCall(address);
    const tx = await credit.proposeFounder(address);
    return waitMined(tx);
  },

  applyFundador: async () => {
    const { signer } = await requireSigner();
    const credit = contractWith(signer);
    await credit.applyFounder.staticCall();
    const tx = await credit.applyFounder();
    return waitMined(tx);
  },

  cancelFundador: async () => {
    const { signer } = await requireSigner();
    const credit = contractWith(signer);
    await credit.cancelFounder.staticCall();
    const tx = await credit.cancelFounder();
    return waitMined(tx);
  },

  confirmAdminAction: async (id: number) => {
    assertProposalId(id);
    const { signer } = await requireSigner();
    const credit = contractWith(signer);
    await credit.confirmAdminAction.staticCall(id);
    const tx = await credit.confirmAdminAction(id);
    return waitMined(tx);
  },

  executeAdminAction: async (id: number) => {
    assertProposalId(id);
    const { signer } = await requireSigner();
    const tx = await contractWith(signer).executeAdminAction(id);
    return waitMined(tx);
  },

  obtenerDatosUsuario: async (userAddress: string, tokenAddress: string) => {
    const { provider } = await getProviderAndSigner();
    const contract = contractWith(provider);
    try {
      const lpValue = await contract.lpValue(userAddress, tokenAddress);
      return { liquidezDepositada: lpValue.toString() };
    } catch (e) {
      logWarn('lpValue falló:', e);
      return { liquidezDepositada: '0' };
    }
  },

  disconnect: async () => {
    clearWalletSigner();
  },

  obtenerProgresoUsuario: async (userAddress: string) => {
    const { provider } = await getProviderAndSigner();
    const progress = await contractWith(provider).progressOf(userAddress);
    const nivelActual = Number(progress.currentLevel ?? progress[0]);
    const solicitudesCompletadas = Number(progress.completedRequests ?? progress[1]);
    const ultimoPrestamoTimestamp = Number(progress.lastLoanAt ?? progress[2]);
    let lastHito = 0;
    let hitoSupported = false;
    let donatedWei: string | null = '0';
    const caps = await QuatriviumCreditService.detectarCapacidadProtocolo();
    if (caps.canClaimHitos) {
      try {
        lastHito = Number(await contractWith(provider).milestoneClaimed(userAddress));
        hitoSupported = true;
      } catch {
        lastHito = 0;
      }
    }
    if (caps.canDonate) {
      try {
        donatedWei = (await contractWith(provider).donated(userAddress)).toString();
      } catch {
        donatedWei = null;
      }
    }
    return {
      nivelActual,
      solicitudesCompletadas,
      ultimoPrestamoTimestamp,
      lastHito,
      bonusPending: hitoSupported ? nextClaimableMilestone(nivelActual, lastHito) : 0,
      nextMilestone: nextUpcomingMilestone(nivelActual, lastHito),
      donatedWei: donatedWei == null ? null : asWeiString(donatedWei),
    };
  },

  obtenerCooldownRestante: async (userAddress: string) => {
    const progress = await QuatriviumCreditService.obtenerProgresoUsuario(userAddress);
    return cooldownRestanteDesdeTimestamp(progress.ultimoPrestamoTimestamp);
  },

  obtenerOwner: async () => {
    const { provider } = await getProviderAndSigner();
    try {
      return await contractWith(provider).founder();
    } catch (e) {
      logWarn('owner falló:', e);
      return '0x0000000000000000000000000000000000000000';
    }
  },

  cancelAdminAction: async (id: number) => {
    assertProposalId(id);
    const { signer } = await requireSigner();
    const tx = await contractWith(signer).cancelAdminAction(id);
    return waitMined(tx);
  },

  /** Lectura: si la billetera tiene un sello de primera vencido (7 días) sin usar. */
  selloVencido: async (wallet: string) => {
    if (!isContractConfigured() || !isAddress(getContractAddress()) || !isAddress(wallet)) {
      return false;
    }
    try {
      const provider = await assertTrustedRpc(getProviderWithFallback());
      const credit = contractWith(provider);
      const [reservado, expira] = await Promise.all([
        credit.firstSeal(wallet),
        credit.firstSealExpiry(wallet),
      ]);
      const ahora = Math.floor(Date.now() / 1000);
      return Number(reservado) > 0 && Number(expira) > 0 && ahora > Number(expira);
    } catch {
      return false;
    }
  },

  /** Libera el sello de primera vencido de la propia billetera. Lo puede llamar cualquiera. */
  liberarSelloPrimera: async (tokenAddress: string) => {
    assertToken(tokenAddress);
    const { signer } = await requireInternalSigner();
    const credit = contractWith(signer);
    const yo = await signer.getAddress();
    const tx = await credit.releaseFirstSealIfExpired(tokenAddress, yo);
    return waitMined(tx);
  },

  liquidar: async (debtorAddress: string, tokenAddress: string) => {
    if (!isAddress(debtorAddress)) throw new Error('invalid address');
    assertToken(tokenAddress);
    const { signer } = await requireSigner();
    const credit = contractWith(signer);
    const totalDue = await agreedUintAt(credit, 'outstandingDebt', [debtorAddress], 2);
    if (totalDue <= 0n) throw new Error('no-active-debt');
    const plan = await credit.repaymentPlans(debtorAddress);
    const pagado = plan[0] as bigint;
    const remaining = totalDue > pagado ? totalDue - pagado : 0n;
    if (remaining <= 0n) throw new Error('no-active-debt');
    const tx = await credit.liquidate(debtorAddress, tokenAddress);
    return waitMined(tx);
  },

  marcarMorosoSiVencido: async (debtorAddress: string) => {
    if (!isAddress(debtorAddress)) throw new Error('invalid address');
    const { signer } = await requireSigner();
    const tx = await contractWith(signer).flagDefaultIfOverdue(debtorAddress);
    return waitMined(tx);
  },

  prepareDeposit: async (tokenAddress: string, amountInWei: string) => {
    assertContractConfigured();
    const iface = new Interface(CONTRACT_ABI);
    const data = iface.encodeFunctionData('depositLiquidity', [tokenAddress, amountInWei]);
    return { to: getContractAddress(), data, value: '0x0' };
  },

  prepareRegistrarHumano: async (_userAddress: string, padre?: string) => {
    assertContractConfigured();
    const iface = new Interface(CONTRACT_ABI);
    const sponsor = padre && isAddress(padre) ? padre : ZeroAddress;
    const data = iface.encodeFunctionData('registerWithSponsor', [sponsor]);
    return { to: getContractAddress(), data, value: '0x0' };
  },
};
