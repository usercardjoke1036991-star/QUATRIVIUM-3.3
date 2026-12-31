import { isAddress } from 'ethers';
import { ZERO_ADDRESS } from './arbitrum';
import { DEPLOYED_MAINNET } from './deployedAddresses';

export const RESERVA_ABI = [
  'function LOCK() view returns (uint256)',
  'function MAX_APY_BP() view returns (uint256)',
  'function token() view returns (address)',
  'function credit() view returns (address)',
  'function pot() view returns (uint256)',
  'function founder() view returns (address)',
  'function positions(address) view returns (uint256 principal, uint256 since, bool active, bool inNetwork)',
  'function unlockAt(address) view returns (uint256)',
  'function yieldCap(uint256 principal, uint256 elapsed) view returns (uint256)',
  'function tier(uint256 principal) view returns (uint256)',
  'function networkBoostBps(uint256 t) view returns (uint256)',
  'function founderFeeBps(uint256 t) view returns (uint256)',
  'function boostPaid(address) view returns (uint256)',
  'function commissionExtra(address beneficiary, uint256 baseAmount) view returns (uint256 extra, uint256 founderCut)',
  'function lock(uint256 amount)',
  'function unlock()',
  'function renew()',
  'function fundPot(uint256 amount)',
  'error TimelockActive()',
  'error SameKey()',
  'error OnlyAdmin()',
  'error ZeroAmount()',
  'error NothingToMove()',
  'function currentApyBps() view returns (uint256)',
  'function reserveHealth() view returns (uint256 bote_, uint256 bloqueado_, uint256 apyBps)',
  'function totalLocked() view returns (uint256)',
  'function admins(address) view returns (bool)',
  'function adminList(uint256) view returns (address)',
  'function requiredConfirmations() view returns (uint256)',
  'function MIN_LEVEL() view returns (uint256)',
  'function boostId(address beneficiary, uint256 baseAmount, bytes32 salt) view returns (bytes32)',
  'function lastBoostAt(address) view returns (uint256)',
  'function boostUsedToday() view returns (uint256)',
];

function envAddr(name: string): string {
  return String(process.env[name] || '').trim();
}

export function getReservaAddress(): string {
  return envAddr('EXPO_PUBLIC_RESERVA_ADDRESS_MAINNET') || DEPLOYED_MAINNET.reserva || '';
}

export function isReservaConfigured(): boolean {
  const address = getReservaAddress();
  if (!address || !isAddress(address) || address.toLowerCase() === ZERO_ADDRESS.toLowerCase()) {
    return false;
  }
  const official = String(DEPLOYED_MAINNET.reserva || '').toLowerCase();
  if (!official || official === ZERO_ADDRESS.toLowerCase()) return false;
  return address.toLowerCase() === official;
}
