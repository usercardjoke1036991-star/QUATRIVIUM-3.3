/**
 * useHomeHandlers — lógica de cada acción del usuario en la pantalla principal.
 * Extraído de app/index.tsx para reducir complejidad del componente raíz.
 * Cada handler valida precondiciones y delega al hook useWeb3Transactions.
 */
import { useRef, useState } from 'react';
import {
  Contract,
  Interface,
  ZeroAddress,
  formatUnits,
  parseEther,
  parseUnits,
  type Signer,
} from 'ethers';
import { Alert } from 'react-native';
import { CONTRACT_ABI, ERC20_ABI } from '../constants/contractConfig';
import { getTokenMeta, isOfficialWorldToken } from '../constants/tokens';
import { setWalletSigner, QuatriviumCreditService } from '../services/quatriviumCreditService';
import { aportarReservaBote, reservaErrorKey } from '../services/reservaService';
import { recordMovement } from '../services/movementHistory';
import { useWeb3Transactions } from './useWeb3Transactions';
import { lockSponsorOnce } from '../services/sponsorLock';
import {
  getProviderWithFallback,
  isAccessPaymentEnabled,
  isCreditReady,
  isDonationEnabled,
  isDonationVisible,
  getContractAddress,
} from '../constants/rpcConfig';
import { showNotice } from '../utils/appNotice';
import { ALTA_ABI, getAltaAddress, isAltaConfigured } from '../constants/altaConfig';
import {
  accessPayUsdt,
  creditNeedsAccess,
  creditNeedsPhrase,
  hasCreditAccess,
} from '../utils/creditGates';
import { isPhraseBackedUp } from '../services/appWallet';
import { copyText } from '../utils/copyText';
import { esperaParaVolverAPedir } from '../utils/creditCooldown';
import { markLoanFullyPaid } from '../utils/loanPaidMark';
import { formatCooldown, formatUSD, parsePositiveDecimal } from '../utils/formatters';
import { milestoneBonusUsd } from '../constants/loanTiers';
import { FAMA_CANJE_POR_LUSD, lusdFromFama } from '../constants/fama';
import { FAMA_ABI } from '../constants/famaConfig';
import { RANKING_UNLOCK_LEVEL } from '../utils/rankingPoints';
import { useI18n } from '../i18n/LanguageContext';
import { humanizeTxError } from '../utils/txErrors';
import type { FundsConfirmPurpose } from '../services/fundsConfirm';
import { approveFollows, fundsTx, quoteNetworkFee } from '../utils/fundsConfirmGate';
import { getReservaAddress, RESERVA_ABI } from '../constants/reservaConfig';
import { getRealDonationWallet } from '../constants/deployedAddresses';
import type { LoanTier, UserInfo } from './useWeb3Balances';
import type { Token } from '../constants/tokens';

const MIN_GAS_WEI = parseEther('0.0001');

async function quotedFunds(
  amount: string,
  destination: string,
  call?: { to: string; abi: string[]; method: string; args?: unknown[] },
  from?: string | null,
  approve?: { token: string; spender: string; amount: bigint } | null
) {
  let fee = 'no disponible';
  const provider = getProviderWithFallback();
  try {
    const data = call
      ? new Interface(call.abi).encodeFunctionData(call.method, call.args ?? [])
      : '0x';
    fee = await quoteNetworkFee(provider, { from, to: call?.to || destination, data });
  } catch {
    fee = 'no disponible';
  }
  const twoSignatures =
    approve && from
      ? await approveFollows(async () => {
          const token = new Contract(approve.token, ERC20_ABI, provider);
          return BigInt(await token.allowance(from, approve.spender));
        }, approve.amount)
      : false;
  return { ...fundsTx(amount, destination, fee), twoSignatures };
}

async function famaContract(): Promise<string | null> {
  try {
    const credit = new Contract(getContractAddress(), CONTRACT_ABI, getProviderWithFallback());
    const addr = String(await credit.famaHermano());
    if (!/^0x[a-fA-F0-9]{40}$/.test(addr) || /^0x0{40}$/i.test(addr)) return null;
    return addr;
  } catch {
    return null;
  }
}

async function readOnChainEth(address: string): Promise<bigint | null> {
  try {
    return await getProviderWithFallback().getBalance(address);
  } catch {
    return null;
  }
}

async function tokenBalanceOf(token: string, wallet: string): Promise<bigint | null> {
  try {
    const erc20 = new Contract(token, ERC20_ABI, getProviderWithFallback());
    return BigInt(await erc20.balanceOf(wallet));
  } catch {
    return null;
  }
}

export interface HomeHandlersParams {
  walletAddress: string | null | undefined;
  userInfo: UserInfo;
  balances: { tokenBalance: string; bnbBalance: string };
  selectedToken: Token;
  appSigner: Signer | null | undefined;
  confirmFunds: (
    purpose?: FundsConfirmPurpose,
    details?: ReturnType<typeof fundsTx>
  ) => Promise<boolean>;
  refetch: () => void;
  clearPendingInvite: () => Promise<void>;
  loanReadsReady?: boolean;
}

export const useHomeHandlers = ({
  walletAddress,
  userInfo,
  balances,
  selectedToken,
  appSigner,
  confirmFunds,
  refetch,
  clearPendingInvite,
  loanReadsReady = false,
}: HomeHandlersParams) => {
  const { t } = useI18n();
  const accesoBusy = useRef(false);
  const busyDepth = useRef(0);
  const [actionBusy, setActionBusy] = useState(false);

  const {
    isLoading: txLoading,
    registrarHumano,
    solicitarPrestamo,
    cobrarBonoHito,
    donarProyecto,
    canjearFamaRed,
    cobrarBonoRacha,
    reclamarPremioRanking,
    entrarRanking,
    cerrarPeriodoRanking,
    liberarSelloPrimera,
    pagarPrestamo,
    pagarCuotas,
    depositarLiquidez,
    cancelAdminAction,
    executeAdminAction,
    confirmAdminAction,
    proposeAddAdmin,
    proposeRemoveAdmin,
    proposeFundador,
    applyFundador,
    cancelFundador,
    liquidarDeudor,
    marcarMorosoSiVencido,
  } = useWeb3Transactions();

  /** Ejecuta una acción admin con la billetera de la app. Una Safe firma fuera de la app. */
  const runAsAdmin = async (fn: (signer: Signer) => Promise<void>) => {
    const appIsSeat = Boolean(
      userInfo.isAdmin || userInfo.isOwner || userInfo.referral?.isFundador
    );
    if (!appIsSeat || !appSigner || !walletAddress) {
      Alert.alert(t('admin'), t('appWalletAdminConnect'));
      return;
    }
    try {
      const adminEth = await readOnChainEth(walletAddress);
      if (adminEth === null || adminEth < MIN_GAS_WEI) {
        Alert.alert(t('errNeedGas'), t('errNeedGas'));
        return;
      }
      setWalletSigner(appSigner);
      await fn(appSigner);
    } catch (error) {
      Alert.alert(t('admin'), humanizeTxError(error));
    } finally {
      setWalletSigner(appSigner);
    }
  };

  const ensureGasForTx = async (): Promise<boolean> => {
    if (!walletAddress) return false;
    let onChain = await readOnChainEth(walletAddress);
    if (onChain === null) {
      const parsed = Number.parseFloat(balances.bnbBalance);
      onChain = Number.isFinite(parsed) && parsed > 0 ? parseEther(parsed.toFixed(6)) : 0n;
    }
    if (onChain < MIN_GAS_WEI) {
      showNotice(t('errNeedGas'), t('errNeedGas'));
      return false;
    }
    return true;
  };

  const ensureCreditReady = (): boolean => {
    if (isCreditReady()) return true;
    showNotice(t('noticeTitle'), t('liveCreditNotReady'));
    return false;
  };

  /** El pago sale de la billetera de la app. Si no alcanza, se explica cómo recargarla. */
  const ensureInternalFunds = async (amountWei: string, tokenAddress: string): Promise<boolean> => {
    if (!walletAddress) return false;
    const need = BigInt(amountWei);
    if (need <= 0n) return false;
    let internalBal = await tokenBalanceOf(tokenAddress, walletAddress);
    if (internalBal !== null && internalBal >= need) {
      return true;
    }
    if (internalBal === null) {
      showNotice(t('error'), t('appWalletBalanceUnread'));
      return false;
    }
    const address = walletAddress;
    showNotice(
      t('amountExceedsBalance'),
      t('poolNeedInternalFunds', { symbol: selectedToken.symbol }),
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('copyAddress'),
          onPress: () =>
            void copyText(address).then((result) => {
              if (result === 'copied') showNotice(t('ready'), t('addressCopied'));
              else if (result === 'failed') showNotice(t('wallet'), address);
            }),
        },
      ]
    );
    return false;
  };

  const handleRegistrarHumano = async () => {
    if (userInfo.isRegistered || userInfo.referral?.isFundador) return;
    if (!ensureCreditReady()) return;
    if (!walletAddress) {
      showNotice(t('connect'), t('appWalletNotReady'));
      return;
    }

    if (!(await ensureGasForTx())) return;
    let padre: string | undefined;
    try {
      const locked = await lockSponsorOnce(walletAddress, '');
      padre = locked.padre || undefined;
    } catch {
      padre = undefined;
    }
    const result = await registrarHumano(walletAddress, padre);
    if (result.success) {
      await clearPendingInvite();
      refetch();
    }
  };

  const handleSolicitarCredito = async (tier: LoanTier) => {
    if (!walletAddress) {
      Alert.alert(t('connect'), t('appWalletNotReady'));
      return;
    }
    if (!ensureCreditReady()) return;
    if (!loanReadsReady) {
      Alert.alert(t('register'), t('identityChecking'));
      return;
    }
    if (!userInfo.isRegistered) {
      Alert.alert(t('register'), t('activateBeforeLoan'));
      return;
    }
    const phraseOk = await isPhraseBackedUp().catch(() => false);
    if (creditNeedsPhrase(phraseOk)) {
      Alert.alert(t('seedBannerTitle'), t('seedNeedBeforeLoan'));
      return;
    }
    if (creditNeedsAccess(userInfo.donatedUsd || 0, Boolean(userInfo.altaPagada))) {
      Alert.alert(t('creditAccessTitle'), t('creditAccessNeed'));
      return;
    }
    if (userInfo.hasActiveLoan) {
      Alert.alert(t('activeLoan'), t('loanBusy'));
      return;
    }
    if (tier.id > userInfo.userProgress.nivelActual) {
      Alert.alert(t('loanLockedTitle'), t('loanLockedBody'));
      return;
    }
    if (userInfo.isDelinquent) {
      Alert.alert(t('delinquent'), t('moraBlocked'));
      return;
    }
    const wait = esperaParaVolverAPedir(
      userInfo.userProgress.ultimoPrestamoTimestamp,
      userInfo.userProgress.cooldownAncla
    );
    if (wait > 0) {
      Alert.alert(
        t('cooldownTitle'),
        t('cooldownWait', {
          time: formatCooldown(wait, t('available')),
        })
      );
      return;
    }
    if (!userInfo.isTokenSupported && !isOfficialWorldToken(selectedToken.address)) {
      Alert.alert(t('token'), t('tokenNotEnabledAlert'));
      return;
    }
    const tasaTopeBps = Math.max(tier.interestBps, userInfo.curveRateBps || 0);
    if (
      !(await confirmFunds(
        'loanRequest',
        await quotedFunds(
          String(tier.usdAmount),
          getContractAddress(),
          {
            to: getContractAddress(),
            abi: CONTRACT_ABI,
            method: 'solicitarPrestamoConTope',
            args: [selectedToken.address, tier.id, tasaTopeBps],
          },
          walletAddress,
          {
            token: selectedToken.address,
            spender: getContractAddress(),
            amount: parseUnits(String(tier.usdAmount), 18),
          }
        )
      ))
    )
      return;
    if (!(await ensureGasForTx())) return;
    const result = await solicitarPrestamo(selectedToken.address, tier.id, tasaTopeBps);
    if (!result.success) {
      refetch();
      return;
    }
    refetch();
  };

  const handleCobrarBonoHito = async () => {
    if (!walletAddress) {
      Alert.alert(t('connect'), t('appWalletNotReady'));
      return;
    }
    if (!ensureCreditReady()) return;
    if (userInfo.isDelinquent) {
      Alert.alert(t('delinquent'), t('moraBlocked'));
      return;
    }
    if (!userInfo.canClaimHitos) return;
    if (!userInfo.userProgress.bonusPending) {
      Alert.alert(
        t('toPoolBonus'),
        t('milestoneBonusHint', {
          amount: formatUSD(milestoneBonusUsd(userInfo.userProgress.nextMilestone || 100)),
          level: userInfo.userProgress.nextMilestone || 100,
        })
      );
      return;
    }
    if (!(await ensureGasForTx())) return;
    const result = await cobrarBonoHito(selectedToken.address);
    if (result.success) {
      const level = userInfo.userProgress.bonusPending;
      void recordMovement(walletAddress, {
        kind: 'bonus',
        from: selectedToken.address,
        to: walletAddress,
        amountLabel: formatUSD(milestoneBonusUsd(level)),
        tokenSymbol: selectedToken.symbol,
        platform: 'Quatrivium',
        timestamp: Date.now(),
      });
      refetch();
    }
  };

  const handleCanjearFamaRed = async (fama: number) => {
    if (!walletAddress) {
      Alert.alert(t('connect'), t('appWalletNotReady'));
      return;
    }
    if (!ensureCreditReady()) return;
    if (userInfo.isDelinquent) {
      Alert.alert(t('delinquent'), t('moraBlocked'));
      return;
    }
    if (!userInfo.isRegistered) {
      Alert.alert(t('sectionCreditLine'), t('creditAccessNeed'));
      return;
    }
    if (!userInfo.canCanjearFama) {
      Alert.alert(t('hubCanje'), t('canjeLegacy'));
      return;
    }
    if (!Number.isInteger(fama) || fama < FAMA_CANJE_POR_LUSD || fama % FAMA_CANJE_POR_LUSD !== 0) {
      Alert.alert(t('amount'), t('invalidAmount'));
      return;
    }
    if (fama > (userInfo.famaRedDisponible || 0)) {
      Alert.alert(
        t('hubCanje'),
        t('canjeNeed', { points: String(fama - (userInfo.famaRedDisponible || 0)) })
      );
      return;
    }
    const famaRed = await famaContract();
    if (
      !(await confirmFunds(
        'movement',
        await quotedFunds(
          String(fama / 250),
          walletAddress,
          famaRed
            ? { to: famaRed, abi: FAMA_ABI, method: 'canjearFamaRed', args: [fama] }
            : undefined,
          walletAddress
        )
      ))
    )
      return;
    if (!(await ensureGasForTx())) return;
    const result = await canjearFamaRed(fama);
    if (result.success) {
      void recordMovement(walletAddress, {
        kind: 'bonus',
        from: '',
        to: walletAddress,
        amountLabel: formatUSD(lusdFromFama(fama)),
        tokenSymbol: selectedToken.symbol,
        platform: 'Quatrivium',
        timestamp: Date.now(),
      });
      refetch();
    }
  };

  const handleCobrarBonoRacha = async () => {
    if (!walletAddress) {
      Alert.alert(t('connect'), t('appWalletNotReady'));
      return;
    }
    if (!ensureCreditReady()) return;
    if (userInfo.isDelinquent) {
      Alert.alert(t('delinquent'), t('moraBlocked'));
      return;
    }
    if (!userInfo.isRegistered) {
      Alert.alert(t('sectionCreditLine'), t('creditAccessNeed'));
      return;
    }
    if (!userInfo.canRacha) {
      Alert.alert(t('rachaTitle'), t('rachaLegacy'));
      return;
    }
    if (!(userInfo.racha?.bonoPendienteUsd > 0)) {
      Alert.alert(t('rachaTitle'), t('rachaNothing'));
      return;
    }
    const rachaAddr = await famaContract();
    if (
      !(await confirmFunds(
        'movement',
        await quotedFunds(
          String(userInfo.racha.bonoPendienteUsd),
          walletAddress,
          rachaAddr ? { to: rachaAddr, abi: FAMA_ABI, method: 'cobrarBonoRacha' } : undefined,
          walletAddress
        )
      ))
    )
      return;
    if (!(await ensureGasForTx())) return;
    const result = await cobrarBonoRacha();
    if (result.success) {
      void recordMovement(walletAddress, {
        kind: 'bonus',
        from: '',
        to: walletAddress,
        amountLabel: formatUSD(userInfo.racha.bonoPendienteUsd),
        tokenSymbol: selectedToken.symbol,
        platform: 'Quatrivium',
        timestamp: Date.now(),
      });
      refetch();
    }
  };

  const handlePagar = async (kind: 'installment' | 'all' | number) => {
    if (!walletAddress) {
      Alert.alert(t('connect'), t('appWalletNotReady'));
      return;
    }
    if (!ensureCreditReady()) return;

    if (!userInfo.activeLoan || userInfo.activeLoan.totalDueWei === '0') {
      Alert.alert(t('noDebt'), t('noActiveLoan'));
      return;
    }
    const loanToken = userInfo.activeLoan.token;
    const remainingWei = userInfo.activeLoan.remainingWei || userInfo.activeLoan.totalDueWei;
    const remainingLabel = userInfo.activeLoan.remainingLabel || userInfo.activeLoan.totalDueLabel;
    const left = Math.max(
      1,
      (userInfo.activeLoan.cuotasTotales || 1) - (userInfo.activeLoan.cuotasPagadas || 0)
    );
    const count = kind === 'all' ? left : kind === 'installment' ? 1 : kind;
    const cuotaWei = userInfo.activeLoan.cuotaWei || remainingWei;
    const meta = getTokenMeta(loanToken) || selectedToken;
    // El monto que se muestra en la confirmación es el que se va a cobrar, no la deuda total.
    let payWei = remainingWei;
    let payLabel = remainingLabel;
    if (count >= left) {
      payWei = remainingWei;
      payLabel = remainingLabel;
    } else if (count <= 1) {
      payWei = cuotaWei;
      payLabel = userInfo.activeLoan.cuotaLabel || remainingLabel;
    } else {
      try {
        const planned = BigInt(cuotaWei) * BigInt(count);
        const remaining = BigInt(remainingWei);
        const amount = planned > 0n && planned < remaining ? planned : remaining;
        payWei = amount.toString();
        payLabel = `${formatUnits(amount, meta.decimals)} ${meta.symbol}`;
      } catch {
        payWei = remainingWei;
        payLabel = remainingLabel;
      }
    }

    if (
      !(await confirmFunds(
        'loanPay',
        await quotedFunds(
          payLabel,
          getContractAddress(),
          {
            to: getContractAddress(),
            abi: CONTRACT_ABI,
            method: 'pagarPrestamo',
            args: [loanToken, payWei],
          },
          walletAddress,
          {
            token: loanToken,
            spender: getContractAddress(),
            amount: BigInt(payWei),
          }
        )
      ))
    )
      return;
    if (!(await ensureGasForTx())) return;

    const assertEnoughToPay = async (amountWei: string) => {
      if (!walletAddress) return true;
      const raw = await tokenBalanceOf(loanToken, walletAddress);
      let available: bigint | null = raw;
      if (available === null && loanToken.toLowerCase() === selectedToken.address.toLowerCase()) {
        try {
          available = parseUnits(balances.tokenBalance || '0', meta.decimals);
        } catch {
          available = null;
        }
      }
      if (available === null) {
        Alert.alert(t('error'), t('errRpcNoContract'));
        return false;
      }
      const needed = BigInt(amountWei);
      if (needed > available) {
        Alert.alert(t('amount'), t('amountExceedsBalance'));
        return false;
      }
      return true;
    };

    if (count >= left) {
      if (!(await assertEnoughToPay(payWei))) return;
      const result = await pagarPrestamo(payWei, loanToken);
      if (result.success) {
        try {
          await markLoanFullyPaid(walletAddress);
        } catch {
          // El pago ya quedó en la cadena. Si el teléfono no guarda la marca, el reloj usa el pedido.
        }
        refetch();
      }
      return;
    }

    if (count <= 1) {
      if (!(await assertEnoughToPay(payWei))) return;
      const result = await pagarPrestamo(payWei, loanToken);
      if (result.success) refetch();
      return;
    }

    if (!(await assertEnoughToPay(payWei))) return;
    const result = await pagarCuotas(count, loanToken);
    if (result.success) refetch();
  };

  const handleDepositarPool = async (amountHuman: string) => {
    if (!walletAddress) {
      Alert.alert(t('connect'), t('appWalletNotReady'));
      return;
    }
    if (!ensureCreditReady()) return;
    if (!userInfo.isTokenSupported && !isOfficialWorldToken(selectedToken.address)) {
      Alert.alert(t('token'), t('tokenNotEnabledAlert'));
      return;
    }
    const parsed = parsePositiveDecimal(amountHuman);
    if (!parsed) {
      Alert.alert(t('amount'), t('amountGreaterZero'));
      return;
    }
    if (
      !(await confirmFunds(
        'movement',
        await quotedFunds(
          parsed,
          getContractAddress(),
          {
            to: getContractAddress(),
            abi: CONTRACT_ABI,
            method: 'depositarLiquidez',
            args: [selectedToken.address, parseUnits(parsed, selectedToken.decimals)],
          },
          walletAddress,
          {
            token: selectedToken.address,
            spender: getContractAddress(),
            amount: parseUnits(parsed, selectedToken.decimals),
          }
        )
      ))
    )
      return;
    try {
      const amountWei = parseUnits(parsed, selectedToken.decimals).toString();
      if (!(await ensureInternalFunds(amountWei, selectedToken.address))) return;
      if (!(await ensureGasForTx())) return;
      const result = await depositarLiquidez(amountWei, selectedToken.address);
      if (result.success) refetch();
    } catch {
      Alert.alert(t('amount'), t('invalidAmount'));
    }
  };

  const handlePagarAcceso = async () => {
    if (accesoBusy.current) return;
    accesoBusy.current = true;
    try {
      if (!walletAddress) {
        Alert.alert(t('connect'), t('appWalletNotReady'));
        return;
      }
      if (!userInfo.founderAddress) {
        Alert.alert(t('creditAccessTitle'), t('creditAccessPending'));
        return;
      }
      if (!isAltaConfigured() && !isAccessPaymentEnabled()) {
        Alert.alert(t('creditAccessTitle'), t('liveCreditNotReady'));
        return;
      }
      if (!ensureCreditReady()) return;
      if (hasCreditAccess(Number(userInfo.donatedUsd || 0), Boolean(userInfo.altaPagada))) return;
      if (walletAddress) {
        try {
          if (await QuatriviumCreditService.altaPagada(walletAddress)) return;
        } catch {
          // La lectura no llegó. pagarRegistro vuelve a consultar el contrato antes de firmar.
        }
      }
      if (!isAltaConfigured() && !userInfo.canDonate) {
        Alert.alert(t('creditAccessTitle'), t('liveCreditNotReady'));
        return;
      }
      if (!userInfo.isTokenSupported && !isOfficialWorldToken(selectedToken.address)) {
        Alert.alert(t('token'), t('tokenNotEnabledAlert'));
        return;
      }
      let invitador = ZeroAddress;
      if (isAltaConfigured() && walletAddress) {
        try {
          const locked = await lockSponsorOnce(walletAddress, '');
          if (locked.padre) invitador = locked.padre;
        } catch {
          invitador = ZeroAddress;
        }
      }
      const amount = String(accessPayUsdt());
      const amountWei = parseUnits(amount, selectedToken.decimals).toString();
      const accessTo = isAltaConfigured() ? getAltaAddress() : getContractAddress();
      if (
        !(await confirmFunds(
          'movement',
          await quotedFunds(
            amount,
            accessTo,
            {
              to: accessTo,
              abi: isAltaConfigured() ? ALTA_ABI : CONTRACT_ABI,
              method: isAltaConfigured() ? 'pagarRegistro' : 'pagarVerificacion',
              args: isAltaConfigured() ? [invitador] : [selectedToken.address, amountWei],
            },
            walletAddress,
            {
              token: selectedToken.address,
              spender: isAltaConfigured() ? getAltaAddress() : getContractAddress(),
              amount: BigInt(amountWei),
            }
          )
        ))
      )
        return;
      if (!(await ensureInternalFunds(amountWei, selectedToken.address))) return;
      if (!(await ensureGasForTx())) return;
      try {
        const result = isAltaConfigured()
          ? {
              success: Boolean(
                await QuatriviumCreditService.pagarRegistroAlta(selectedToken.address, invitador)
              ),
            }
          : await donarProyecto(amountWei, selectedToken.address);
        if (result.success) {
          void recordMovement(walletAddress, {
            kind: 'access',
            from: walletAddress,
            to: '',
            amountLabel: `${amount} ${selectedToken.symbol}`,
            tokenSymbol: selectedToken.symbol,
            platform: 'Quatrivium',
            timestamp: Date.now(),
          });
          await QuatriviumCreditService.notificarRacha(walletAddress);
          refetch();
          Alert.alert(t('creditAccessTitle'), t('creditAccessDone'));
        }
      } catch {
        Alert.alert(t('amount'), t('invalidAmount'));
      }
    } finally {
      accesoBusy.current = false;
    }
  };

  const handleAportarReserva = async (amountHuman: string) => {
    const parsed = parsePositiveDecimal(amountHuman);
    if (!parsed) {
      Alert.alert(t('amount'), t('amountGreaterZero'));
      return;
    }
    if (
      !(await confirmFunds(
        'movement',
        await quotedFunds(
          parsed,
          getReservaAddress(),
          {
            to: getReservaAddress(),
            abi: RESERVA_ABI,
            method: 'aportarBote',
            args: [parseUnits(parsed, 18)],
          },
          walletAddress,
          {
            token: selectedToken.address,
            spender: getReservaAddress(),
            amount: parseUnits(parsed, 18),
          }
        )
      ))
    )
      return;
    try {
      await runAsAdmin(async (signer) => {
        await aportarReservaBote(signer, parsed);
        showNotice(t('ready'), t('reservaAdminPotOk'));
        refetch();
      });
    } catch (error) {
      Alert.alert(t('error'), t(reservaErrorKey(error)));
    }
  };

  const handleDonar = async (amountHuman: string) => {
    if (!isDonationVisible()) {
      Alert.alert(t('donateTitle'), t('donateRealOnly'));
      return;
    }
    if (!userInfo.founderAddress) {
      Alert.alert(t('donateTitle'), t('donateWalletPending'));
      return;
    }
    if (!isDonationEnabled()) {
      Alert.alert(t('donateTitle'), t('liveCreditNotReady'));
      return;
    }
    if (!walletAddress) {
      Alert.alert(t('connect'), t('appWalletNotReady'));
      return;
    }
    if (!ensureCreditReady()) return;
    if (!userInfo.canDonate) return;
    if (!userInfo.isTokenSupported && !isOfficialWorldToken(selectedToken.address)) {
      Alert.alert(t('token'), t('tokenNotEnabledAlert'));
      return;
    }
    const parsed = parsePositiveDecimal(amountHuman);
    if (!parsed) {
      Alert.alert(t('amount'), t('amountGreaterZero'));
      return;
    }
    if (
      !(await confirmFunds(
        'movement',
        await quotedFunds(
          parsed,
          getRealDonationWallet() || userInfo.founderAddress,
          {
            to: getContractAddress(),
            abi: CONTRACT_ABI,
            method: 'donar',
            args: [selectedToken.address, parseUnits(parsed, selectedToken.decimals)],
          },
          walletAddress,
          {
            token: selectedToken.address,
            spender: getContractAddress(),
            amount: parseUnits(parsed, selectedToken.decimals),
          }
        )
      ))
    )
      return;
    try {
      const amountWei = parseUnits(parsed, selectedToken.decimals).toString();
      if (!(await ensureInternalFunds(amountWei, selectedToken.address))) return;
      if (!(await ensureGasForTx())) return;
      const result = await donarProyecto(amountWei, selectedToken.address);
      if (result.success) {
        void recordMovement(walletAddress, {
          kind: 'donation',
          from: walletAddress,
          to: '',
          amountLabel: `${parsed} ${selectedToken.symbol}`,
          tokenSymbol: selectedToken.symbol,
          platform: 'Quatrivium',
          timestamp: Date.now(),
        });
        refetch();
      }
    } catch {
      Alert.alert(t('amount'), t('invalidAmount'));
    }
  };

  const handleExecuteProposal = async (id: number) => {
    await runAsAdmin(async () => {
      const result = await executeAdminAction(id);
      if (result.success) refetch();
    });
  };

  const handleConfirmProposal = async (id: number) => {
    await runAsAdmin(async () => {
      const result = await confirmAdminAction(id);
      if (result.success) refetch();
    });
  };

  const handleProposeAddAdmin = async (address: string) => {
    await runAsAdmin(async () => {
      const result = await proposeAddAdmin(address);
      if (result.success) refetch();
    });
  };

  const handleProposeRemoveAdmin = async (address: string) => {
    await runAsAdmin(async () => {
      const result = await proposeRemoveAdmin(address);
      if (result.success) refetch();
    });
  };

  const handleProposeFundador = async (address: string) => {
    await runAsAdmin(async () => {
      const result = await proposeFundador(address);
      if (result.success) refetch();
    });
  };

  const handleApplyFundador = async () => {
    await runAsAdmin(async () => {
      const result = await applyFundador();
      if (result.success) refetch();
    });
  };

  const handleCancelFundador = async () => {
    await runAsAdmin(async () => {
      const result = await cancelFundador();
      if (result.success) refetch();
    });
  };

  const handleCancelProposal = async (id: number) => {
    await runAsAdmin(async () => {
      const result = await cancelAdminAction(id);
      if (result.success) refetch();
    });
  };

  const handleLiquidarDeudor = async (debtorAddress: string, tokenAddr: string) => {
    await runAsAdmin(async () => {
      const result = await liquidarDeudor(debtorAddress, tokenAddr);
      if (result.success) refetch();
    });
  };

  /** Liquida un préstamo vencido desde cualquier billetera; el contrato lo permite pasada la gracia. */
  const handleLiquidarDeudorAbierto = async (debtorAddress: string, tokenAddr: string) => {
    if (!walletAddress) {
      Alert.alert(t('connect'), t('appWalletNotReady'));
      return;
    }
    if (!ensureCreditReady()) return;
    if (!(await ensureGasForTx())) return;
    const result = await liquidarDeudor(debtorAddress, tokenAddr);
    if (result.success) refetch();
  };

  const handleMarcarMorosoSiVencido = async (debtorAddress: string) => {
    await runAsAdmin(async () => {
      const result = await marcarMorosoSiVencido(debtorAddress);
      if (result.success) refetch();
    });
  };

  const confirmarCobroPorOtro = (who: string) =>
    new Promise<boolean>((resolve) => {
      Alert.alert(t('fameBoardTitle'), t('fameClaimOtherConfirm'), [
        { text: t('cancel'), style: 'cancel', onPress: () => resolve(false) },
        { text: t('ready'), onPress: () => resolve(true) },
      ]);
      void who;
    });

  /** Reclama el bote del mes en la clasificación. Solo nivel 15 en adelante y sin mora. */
  const handleReclamarPremioRanking = async (periodo: number, paraQuien?: string) => {
    if (!walletAddress) {
      Alert.alert(t('connect'), t('appWalletNotReady'));
      return;
    }
    if (!ensureCreditReady()) return;
    if (!paraQuien) {
      if (userInfo.isDelinquent) {
        Alert.alert(t('delinquent'), t('famePrizeMora'));
        return;
      }
      if (userInfo.userProgress.nivelActual < RANKING_UNLOCK_LEVEL) {
        Alert.alert(t('fameBoardTitle'), t('fameBelowLevel'));
        return;
      }
    }
    if (!(await ensureGasForTx())) return;
    if (paraQuien && !(await confirmarCobroPorOtro(paraQuien))) return;
    const result = await reclamarPremioRanking(periodo, paraQuien);
    if (result.success) refetch();
  };

  /** Anota el puesto de la billetera en el contrato de clasificación. */
  const handleEntrarRanking = async () => {
    if (!walletAddress) {
      Alert.alert(t('connect'), t('appWalletNotReady'));
      return;
    }
    if (!ensureCreditReady()) return;
    if (!(await ensureGasForTx())) return;
    const result = await entrarRanking();
    if (result.success) refetch();
  };

  /** Cierra el mes vencido en el contrato de clasificación. Lo puede hacer cualquiera. */
  const handleCerrarPeriodoRanking = async (periodo: number) => {
    if (!walletAddress) {
      Alert.alert(t('connect'), t('appWalletNotReady'));
      return;
    }
    if (!ensureCreditReady()) return;
    if (!(await ensureGasForTx())) return;
    const result = await cerrarPeriodoRanking(periodo);
    if (result.success) refetch();
  };

  /** Libera el sello de primera vencido de la propia billetera (vuelve a la caja general). */
  const handleLiberarSelloPrimera = async () => {
    if (!walletAddress) {
      Alert.alert(t('connect'), t('appWalletNotReady'));
      return;
    }
    if (!ensureCreditReady()) return;
    if (!(await ensureGasForTx())) return;
    const result = await liberarSelloPrimera(selectedToken.address);
    if (result.success) refetch();
  };

  const track = <T extends (...args: never[]) => Promise<unknown>>(fn: T): T =>
    (async (...args: never[]) => {
      busyDepth.current += 1;
      setActionBusy(true);
      try {
        return await fn(...args);
      } finally {
        busyDepth.current = Math.max(0, busyDepth.current - 1);
        if (busyDepth.current === 0) setActionBusy(false);
      }
    }) as T;

  return {
    txLoading: txLoading || actionBusy,
    handleRegistrarHumano: track(handleRegistrarHumano),
    handleSolicitarCredito: track(handleSolicitarCredito),
    handleCobrarBonoHito: track(handleCobrarBonoHito),
    handleCanjearFamaRed: track(handleCanjearFamaRed),
    handleCobrarBonoRacha: track(handleCobrarBonoRacha),
    handlePagar: track(handlePagar),
    handleDepositarPool: track(handleDepositarPool),
    handlePagarAcceso: track(handlePagarAcceso),
    handleDonar: track(handleDonar),
    handleAportarReserva: track(handleAportarReserva),
    handleExecuteProposal,
    handleConfirmProposal,
    handleProposeAddAdmin,
    handleProposeRemoveAdmin,
    handleProposeFundador,
    handleApplyFundador,
    handleCancelFundador,
    handleCancelProposal,
    handleLiquidarDeudor,
    handleLiquidarDeudorAbierto,
    handleMarcarMorosoSiVencido,
    handleReclamarPremioRanking,
    handleEntrarRanking,
    handleCerrarPeriodoRanking,
    handleLiberarSelloPrimera,
  };
};
