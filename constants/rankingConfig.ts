import { isAddress } from 'ethers';
import { ZERO_ADDRESS } from './arbitrum';
import { DEPLOYED_MAINNET } from './deployedAddresses';

export const RANKING_ABI = [
  'function join()',
  'function pointsOf(address user) view returns (uint256)',
  'function placeOf(address user, uint8 board) view returns (uint256)',
  'function isEligible(address user) view returns (bool)',
  'function currentPeriod() view returns (uint256)',
  'function pot() view returns (uint256)',
  'function lockedPot(uint256 period) view returns (uint256)',
  'function lockedPoints(uint256 period) view returns (uint256)',
  'function prizeOf(address user, uint256 period) view returns (uint256)',
  'function claimed(uint256 period, address user) view returns (bool)',
  'function claim(uint256 period)',
  'function claimFor(address user, uint256 period)',
  'function closePeriod(uint256 period)',
  'function periodClosed(uint256 period) view returns (bool)',
];

function envAddr(name: string): string {
  return String(process.env[name] || '').trim();
}

/** Dirección del contrato de clasificación. Vacía hasta el despliegue. */
export function getKnownRankingAddress(): string {
  return envAddr('EXPO_PUBLIC_RANKING_ADDRESS_MAINNET') || String(DEPLOYED_MAINNET.ranking || '');
}

export function isRankingConfigured(): boolean {
  const value = getKnownRankingAddress();
  if (!value || !isAddress(value)) return false;
  return value.toLowerCase() !== ZERO_ADDRESS.toLowerCase();
}
