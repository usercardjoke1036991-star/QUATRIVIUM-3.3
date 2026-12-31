/** Direcciones públicas desplegadas. Mainnet (Arbitrum One) se rellena tras `npm run deploy:arbitrum`. */

export const DEPLOYED_MAINNET = {
  chainId: 42161,
  contract: '',
  lusd: '0x93b346b6BC2548dA6A1E7d98E9a421B42541425b',
  /** Contrato de cobro: reparto por turno entre tres billeteras. */
  collections: '',
  reserva: '',
  fama: '',
  alta: '',
  /** Contrato de la clasificación (tablas de 100, hucha de premios y reclamos). */
  ranking: '',
  /** Registro del APK. Vacío hasta el despliegue: la app dice versión no verificada. */
  apk: '',
  /** Billetera personal Real (donaciones). */
  founder: '0x5023bf46dB7458B9bb9152a7ffE64f195CD1a047',
  startBlock: 0,
} as const;

export function getRealDonationWallet(): string {
  return String(DEPLOYED_MAINNET.founder || '').trim();
}

export function getKnownStartBlock(contractAddress: string): number {
  const addr = String(contractAddress || '').toLowerCase();
  if (!addr) return 0;
  const official = String(DEPLOYED_MAINNET.contract || '').toLowerCase();
  if (official && addr === official) return DEPLOYED_MAINNET.startBlock;
  return 0;
}
