import { useEffect, useState } from 'react';
import { QuatriviumCreditService } from '../services/quatriviumCreditService';

/** Lectura del contrato: si la billetera tiene un sello de primera vencido sin liberar. */
export const useExpiredSeal = (enabled: boolean, walletAddress: string, refreshToken: unknown) => {
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    let alive = true;
    if (!enabled || !walletAddress) {
      setExpired(false);
      return () => {
        alive = false;
      };
    }
    void refreshToken;
    void QuatriviumCreditService.selloVencido(walletAddress)
      .then((value) => {
        if (alive) setExpired(value);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
    // refreshToken cambia tras cada transacción y obliga a releer.
  }, [enabled, walletAddress, refreshToken]);

  return expired;
};
