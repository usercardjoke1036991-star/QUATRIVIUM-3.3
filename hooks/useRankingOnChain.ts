import { useEffect, useState } from 'react';
import { QuatriviumCreditService } from '../services/quatriviumCreditService';

export interface RankingOnChainStatus {
  period: number;
  previousPeriod: number;
  entered: boolean;
  needsClose: boolean;
}

export interface RankingPreviousClaim {
  prizeUsd: number;
  claimed: boolean;
}

const EMPTY_CLAIMS: Record<string, RankingPreviousClaim> = {};

/**
 * Lecturas del contrato de clasificación: si la billetera está anotada en las tablas,
 * si el mes anterior quedó sin cerrar y qué recompensas del mes anterior siguen sin reclamar.
 */
export const useRankingOnChain = (
  enabled: boolean,
  walletAddress: string,
  claimAddresses: string[],
  refreshToken: unknown
) => {
  const [status, setStatus] = useState<RankingOnChainStatus | null>(null);
  const [claims, setClaims] = useState<Record<string, RankingPreviousClaim>>(EMPTY_CLAIMS);
  const key = claimAddresses.join(',');

  useEffect(() => {
    let alive = true;
    if (!enabled || !walletAddress) {
      setStatus(null);
      return () => {
        alive = false;
      };
    }
    void refreshToken;
    void QuatriviumCreditService.rankingStatus(walletAddress)
      .then((value) => {
        if (alive) setStatus(value);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
    // refreshToken cambia tras cada transacción y obliga a releer.
  }, [enabled, walletAddress, refreshToken]);

  useEffect(() => {
    let alive = true;
    if (!enabled || !key) {
      setClaims(EMPTY_CLAIMS);
      return () => {
        alive = false;
      };
    }
    void refreshToken;
    void QuatriviumCreditService.rankingPreviousClaims(key.split(','))
      .then((rows) => {
        if (alive) setClaims(rows);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
    // refreshToken cambia tras cada transacción y obliga a releer.
  }, [enabled, key, refreshToken]);

  return { status, claims };
};
