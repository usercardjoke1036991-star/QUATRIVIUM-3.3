/** Fama de caja: donar o aportar al pool (no la puerta de 2+1), racha y red gen 2+. */

export const FAMA_PER_LUSD = 100;
/** Escala de fama de red (gen 1 no cobra: cobra el 1 LUSD). */
export const FAMA_PER_REFERRAL_L1 = 100;
/** 500 fama de red = 1 LUSD de canje. Siempre menor que lo metido. */
export const FAMA_CANJE_POR_LUSD = 500;
export const CANJE_LUSD_BUTTONS = [1, 2, 5, 10, 25, 50, 100, 250, 500, 1000] as const;

export function famaFromUsd(usd: number): number {
  if (!Number.isFinite(usd) || usd <= 0) return 0;
  return Math.floor(usd * FAMA_PER_LUSD);
}

export function famaNeededForLusd(lusd: number): number {
  if (!Number.isFinite(lusd) || lusd <= 0) return 0;
  return Math.floor(lusd) * FAMA_CANJE_POR_LUSD;
}

export function lusdFromFama(fama: number): number {
  if (!Number.isFinite(fama) || fama < FAMA_CANJE_POR_LUSD) return 0;
  return Math.floor(fama / FAMA_CANJE_POR_LUSD);
}

export function maxCanjeLusd(famaDisponible: number): number {
  return lusdFromFama(famaDisponible);
}
