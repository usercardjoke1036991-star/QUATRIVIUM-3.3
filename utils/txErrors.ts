import type { Lang } from '../i18n/languages';
import { translations, type TranslationKey } from '../i18n/translations';

function emptyRevertKey(): TranslationKey {
  return 'errEmptyRevert';
}

function extractRawError(error: unknown): string {
  const err = error as {
    shortMessage?: string;
    reason?: string;
    message?: string;
    info?: { error?: { message?: string } };
  };

  return String(
    err?.shortMessage || err?.reason || err?.info?.error?.message || err?.message || ''
  );
}

/**
 * Tabla de traducción de errores. Los errores con nombre de los contratos van primero
 * (son únicos y no se confunden); después los `require` de texto de los contratos y, al final,
 * los códigos que lanzan los servicios de la app. El orden importa: gana la primera coincidencia.
 */
const REVERT_KEYS: [string, TranslationKey][] = [
  // --- Errores con nombre de los contratos (Credit, Onboarding, Fame, Reserve, Collections, Ranking, Releases) ---
  ['RateExceeded', 'errRateChanged'],
  ['InvalidFame', 'errInvalidAmount'],
  ['NoFame', 'canjeNeedPoints'],
  ['NotEOA', 'errInternalOnly'],
  ['SoloEOA', 'errInternalOnly'],
  ['NotVerified', 'errNotVerified'],
  ['NotClosed', 'errNotVerified'],
  ['NoStreakReward', 'errNotVerified'],
  ['InvalidSponsor', 'errNotVerified'],
  ['AlreadyRegistered', 'errAlreadyRegistered'],
  ['AlreadyPaid', 'errAlreadyRegistered'],
  ['AlreadyConfirmed', 'errConfirmations'],
  ['InsufficientVotes', 'errConfirmations'],
  ['QuorumNotReached', 'errConfirmations'],
  ['PauseCooldown', 'errPauseCooldown'],
  ['LiquidationGrace', 'errLiquidationGrace'],
  ['SequencerUnavailable', 'errSequencer'],
  ['SequencerFeedRequired', 'errSequencer'],
  ['PoolLoss', 'errInsufficientPool'],
  ['Unauthorized', 'errOnlyAdmin'],
  ['OnlyAdmin', 'errOnlyAdmin'],
  ['OnlyCredit', 'errOnlyAdmin'],
  ['OnlyReserve', 'errOnlyAdmin'],
  ['OnlyFounder', 'errOnlyAdmin'],
  ['TimelockActive', 'errTimelock'],
  ['TooEarly', 'errTimelock'],
  ['NotEligible', 'errNotVerified'],
  ['NothingToPay', 'errNoActiveLoan'],
  ['InvalidPeriod', 'errInvalidAmount'],
  ['ClaimWindowClosed', 'errExpired'],
  ['ActivePosition', 'errLoanAlreadyActive'],
  ['StillLocked', 'errTimelock'],
  ['NothingToMove', 'errNoActiveLoan'],
  ['ZeroAmount', 'errInvalidAmount'],
  ['ZeroAddress', 'errInvalidAmount'],
  ['InDefault', 'errDelinquent'],
  ['LevelTooLow', 'errInvalidLevel'],
  ['SameKey', 'errInvalidAmount'],
  ['DailyCap', 'errInsufficientPool'],
  ['BoostClosed', 'errPaused'],
  ['CertificateMismatch', 'errInvalidAmount'],
  ['InvalidVersion', 'errInvalidAmount'],
  ['InsufficientVotes()', 'errConfirmations'],
  ['ReentrancyGuardReentrantCall', 'txFailed'],
  // --- require de texto de los contratos ---
  ['only admin', 'errOnlyAdmin'],
  ['only timelock', 'errOnlyTimelock'],
  ['unsupported token', 'errUnsupportedToken'],
  ['already registered', 'errAlreadyRegistered'],
  ['self referral', 'errSelfRegister'],
  ['parent not registered', 'errPadreNotRegistered'],
  ['invalid parent', 'errPadreNotRegistered'],
  ['loans paused', 'errPaused'],
  ['not verified', 'errNotVerified'],
  ['user delinquentNow', 'errDelinquent'],
  ['loan already active', 'errLoanAlreadyActive'],
  ['level locked', 'errInvalidLevel'],
  ['tier not set', 'errInvalidLevel'],
  ['cooldown 24h', 'errCooldown24h'],
  ['insufficient liquidity', 'errInsufficientLiquidity'],
  ['utilization cap', 'errUtilizationCap'],
  ['insufficient amount', 'errInsufficientAmount'],
  ['no active loan', 'errNoActiveLoan'],
  ['token mismatch', 'errTokenMismatch'],
  ['pool locked', 'poolLockedNote'],
  ['fee exceeds pool', 'errInsufficientPool'],
  ['prizePool', 'errInsufficientPool'],
  ['selector not allowed', 'errSelector'],
  ['not enough votes', 'errConfirmations'],
  ['only proposer', 'errOnlyAdmin'],
  ['not admin', 'errOnlyAdmin'],
  ['already admin', 'errOnlyAdmin'],
  ['max owners reached', 'errOnlyAdmin'],
  ['vacancy', 'errOnlyAdmin'],
  ['amount>0', 'errInvalidAmount'],
  ['already paid', 'errInvalidAmount'],
  ['already confirmed', 'errConfirmations'],
  ['timelock', 'errTimelock'],
  ['closed', 'errOnlyAdmin'],
  // --- Errores que lanzan los servicios de la app ---
  ['access-required', 'creditAccessNeed'],
  ['phrase-required', 'seedNeedBeforeLoan'],
  ['device-bound', 'errDeviceBound'],
  ['wallet-persist', 'errWalletPersist'],
  ['password-persist', 'errWalletPersist'],
  ['wallet-other-app', 'errWalletOtherApp'],
  ['device-mismatch', 'seedNeedDevice'],
  ['already bound', 'errAlreadyBound'],
  ['device taken', 'errDeviceTaken'],
  ['email-required', 'errEmailRequired'],
  ['internal-wallet-only', 'errInternalOnly'],
  ['no-admin-proposal', 'errNoAdminProposal'],
  ['no contracts', 'errNoContracts'],
  ['no-wallet', 'errNoWallet'],
  ['invalid-amount', 'errInvalidAmount'],
  ['invalid-level', 'errInvalidLevel'],
  ['invalid address', 'adminInvalidAddress'],
  ['invalid feed', 'adminInvalidAddress'],
  ['token-not-in-app', 'errTokenNotInApp'],
  ['donate-real-only', 'donateRealOnly'],
  ['access-not-ready', 'creditAccessPending'],
  ['canje-legacy', 'canjeLegacy'],
  ['rpc-money-mismatch', 'rpcMoneyUnconfirmed'],
  ['pending-nonce', 'rpcSendPending'],
  ['nonce-unconfirmed', 'rpcNonceUnconfirmed'],
  ['broadcast-unseen', 'rpcSendUnseen'],
  ['tx-pending', 'rpcSendPending'],
  ['tx-timeout', 'rpcSendPending'],
  ['tx-reverted', 'txFailed'],
  ['RPC chain mismatch', 'errRpcMismatch'],
  ['El RPC no ve el contrato', 'errRpcNoContract'],
  ['wrong-network', 'errWrongNetwork'],
  ['La billetera está en otra red', 'errWrongNetwork'],
  ['La billetera no reporta red', 'errWrongNetwork'],
  ['INSUFFICIENT_FUNDS', 'errNeedGas'],
  ['insufficient funds', 'errNeedGas'],
  ['no data present', 'errEmptyRevert'],
  ['missing revert data', 'errEmptyRevert'],
  ['require(false)', 'errEmptyRevert'],
  ['weak-pin', 'lockPinWeak'],
  ['pbkdf2-missing', 'lockKdfMissing'],
  ['weak-password', 'lockPasswordWeak'],
  ['password-key', 'lockPasswordPrivateKey'],
  ['wrong-pin', 'lockPinWrong'],
  ['appWalletNotReady', 'appWalletNotReady'],
  ['appWalletBadAddress', 'appWalletBadAddress'],
  ['Contrato no configurado', 'configureContract'],
  ['user rejected', 'errRejected'],
  ['User rejected', 'errRejected'],
  ['User denied', 'errRejected'],
  ['user denied', 'errRejected'],
  ['denied transaction', 'errRejected'],
  ['ACTION_REJECTED', 'errRejected'],
  ['rejected methods', 'errRejected'],
  ['4001', 'errRejected'],
];

let errorLang: Lang = 'es';

export function setTxErrorLang(lang: Lang) {
  errorLang = lang;
}

export function humanizeTxError(error: unknown): string {
  const raw = extractRawError(error);
  const table = translations[errorLang] || translations.es;
  const match = REVERT_KEYS.find(([needle]) => raw.includes(needle));
  if (match) {
    const key = match[1] === 'errEmptyRevert' ? emptyRevertKey() : match[1];
    const text = table[key];
    const hash = (error as { hash?: string }).hash || '';
    if (key === 'rpcSendPending' && /^0x[0-9a-fA-F]{64}$/.test(hash)) return `${text} ${hash}`;
    return text;
  }
  if (/execution reverted/i.test(raw) && !/execution reverted:\s+\S/i.test(raw)) {
    return table[emptyRevertKey()];
  }
  const trimmed = raw.replace(/^Error:\s*/i, '').trim();
  return trimmed.slice(0, 280) || table.txFailed;
}
