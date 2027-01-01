import { clearBiometricWrap, wipeLockRecords } from './appLock';
import { wipeAppWallet } from './appWallet';
import { clearClaimedUsername } from './accountUsername';
import { clearOwnProfile } from './userProfile';
import { clearFameLeaderboardCache } from './fameLeaderboard';
import { clearReferralNetworkCache } from './referralNetwork';
import { signOutSavedSession } from './savedSession';

/**
 * Salir de la cuenta en este teléfono.
 * Borra la bóveda, la sesión, los candados y las cachés locales. La cuenta sigue en la cadena:
 * para volver hace falta la frase de 12/24 palabras y la contraseña.
 * `signOutSavedSession` va al final porque avisa al candado para que vuelva a la pantalla de entrada.
 */
export async function signOutAccountOnDevice(): Promise<void> {
  await clearBiometricWrap();
  await wipeLockRecords().catch(() => undefined);
  await wipeAppWallet();
  await clearClaimedUsername().catch(() => undefined);
  await clearOwnProfile().catch(() => undefined);
  clearFameLeaderboardCache();
  clearReferralNetworkCache();
  await signOutSavedSession();
}
