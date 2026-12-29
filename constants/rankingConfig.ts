import { isAddress } from 'ethers';
import { ZERO_ADDRESS } from './arbitrum';
import { DEPLOYED_MAINNET } from './deployedAddresses';

export const RANKING_ABI = [
  'function entrar()',
  'function puntosDe(address usuario) view returns (uint256)',
  'function puestoDe(address usuario, uint8 tabla) view returns (uint256)',
  'function elegible(address usuario) view returns (bool)',
  'function periodoActual() view returns (uint256)',
  'function bote() view returns (uint256)',
  'function boteFijado(uint256 periodo) view returns (uint256)',
  'function puntosFijados(uint256 periodo) view returns (uint256)',
  'function premioDe(address usuario, uint256 periodo) view returns (uint256)',
  'function reclamado(uint256 periodo, address usuario) view returns (bool)',
  'function reclamar(uint256 periodo)',
  'function reclamarPor(address usuario, uint256 periodo)',
  'function cerrarPeriodo(uint256 periodo)',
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
