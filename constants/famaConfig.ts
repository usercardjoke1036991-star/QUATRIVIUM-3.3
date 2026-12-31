import { isAddress } from 'ethers';
import { ZERO_ADDRESS } from './arbitrum';
import { DEPLOYED_MAINNET } from './deployedAddresses';

export const FAMA_ABI = [
  'function FAME_PER_L1_REFERRAL() view returns (uint256)',
  'function fameForGeneration(uint8 gen) view returns (uint256)',
  'function FAME_PER_LUSD_REDEEM() view returns (uint256)',
  'function FAME_PER_STREAK_DAY() view returns (uint256)',
  'function credit() view returns (address)',
  'function token() view returns (address)',
  'function visibleFame(address) view returns (uint256)',
  'function networkFame(address) view returns (uint256)',
  'function streakFame(address) view returns (uint256)',
  'function redeemedNetworkFame(address) view returns (uint256)',
  'function availableNetworkFame(address) view returns (uint256)',
  'function profileFame(address) view returns (uint256)',
  'function redeemNetworkFame(uint256 points)',
  'function creditOnboardingStreak(address child)',
  'function onboardingStreakCounted(address) view returns (bool)',
  'function claimStreakReward()',
  'function streakDays(address) view returns (uint32)',
  'function getStreak(address) view returns (uint32 dayCount, uint32 maxDayCount, uint32 lastDay, uint32 dayFame, uint32 milestoneClaimed, uint256 nextMilestone, uint256 pendingBonus, bool graceActive)',
];

function envAddr(name: string): string {
  return String(process.env[name] || '').trim();
}

/** Dirección conocida (env / deploy). El canje real se habilita con credit.fameContract(). */
export function getKnownFamaAddress(): string {
  return envAddr('EXPO_PUBLIC_FAMA_ADDRESS_MAINNET') || String(DEPLOYED_MAINNET.fama || '');
}

export function isFamaAddress(addr: string): boolean {
  const value = String(addr || '').trim();
  if (!value || !isAddress(value)) return false;
  return value.toLowerCase() !== ZERO_ADDRESS.toLowerCase();
}
