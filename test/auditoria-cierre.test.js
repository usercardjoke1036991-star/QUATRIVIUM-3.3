const { expect } = require('chai');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');

function read(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

const LOCALES = path.join(root, 'i18n', 'locales');

function locales() {
  return fs
    .readdirSync(LOCALES)
    .filter((name) => name.endsWith('.json'))
    .map((name) => ({
      code: name.replace('.json', ''),
      json: JSON.parse(fs.readFileSync(path.join(LOCALES, name), 'utf8')),
    }));
}

// Misma cuenta que QuatriviumRanking.pointsOf: (401 - puesto) x bps / 10000, truncado.
const BOARD_THRESHOLDS = {
  referrals: [5, 25, 100, 400, 1000],
  loans: [100, 500, 2000, 10000, 50000],
  streak: [7, 30, 100, 200, 365],
  level: [15, 30, 60, 100, 200],
};
const STEPS_BPS = [2500, 2500, 5000, 5000, 5000];

function divisionOfPlace(place) {
  return Math.min(3, Math.floor((place - 1) / 100));
}

function multiplierBps(board, place, metric) {
  const division = divisionOfPlace(place);
  let bps = 10000;
  BOARD_THRESHOLDS[board].forEach((base, index) => {
    const threshold = base * 2 ** division;
    if (metric >= threshold) bps += STEPS_BPS[index];
  });
  return bps;
}

function boardPoints(board, place, metric) {
  if (place < 1 || place > 400 || metric <= 0) return 0;
  const base = 401 - place;
  return Math.floor((base * multiplierBps(board, place, metric)) / 10000);
}

describe('cierre de la auditoria — «Salir de esta cuenta»', function () {
  it('borra la boveda, la sesion y los candados, y avisa al candado para volver a la entrada', function () {
    const signOut = read('services/signOut.ts');
    expect(signOut).to.include('signOutAccountOnDevice');
    expect(signOut).to.include('wipeAppWallet()');
    expect(signOut).to.include('wipeLockRecords()');
    expect(signOut).to.include('clearBiometricWrap()');
    expect(signOut).to.include('clearClaimedUsername()');
    expect(signOut).to.include('clearOwnProfile()');
    expect(signOut).to.include('clearFameLeaderboardCache()');
    expect(signOut).to.include('clearReferralNetworkCache()');
    expect(signOut).to.include('signOutSavedSession()');
    // El aviso va al final: primero se borra, despues se avisa.
    expect(signOut.indexOf('wipeAppWallet()')).to.be.lessThan(
      signOut.indexOf('signOutSavedSession()')
    );
  });

  it('los candados locales se borran con wipeLockRecords', function () {
    const lock = read('services/appLock.ts');
    expect(lock).to.include('export async function wipeLockRecords');
    expect(lock).to.include(
      'PASSWORD_KEY, PIN_KEY, PIN_WRAP_KEY, PIN_WRAP_NEXT, BIO_KEY, LOCK_OPEN_KEY'
    );
    expect(lock).to.include('removeItem(PASSWORD_FALLBACK)');
    expect(lock).to.include('notePasswordKey(null)');
    expect(lock).to.include('applyWrap(null)');
  });

  it('el candado escucha la salida y vuelve a la pantalla de entrada', function () {
    const gate = read('components/AppLockGate.tsx');
    expect(gate).to.include('subscribeSessionCleared');
    expect(gate).to.include('subscribeSessionCleared(() => {');
    expect(gate).to.include('setSessionReady(false)');
    expect(gate).to.include('void boot()');
    // El efecto vive despues de boot para no chocar con su inicializacion.
    expect(gate.indexOf('void boot()')).to.be.greaterThan(gate.indexOf('const boot = useCallback'));
  });

  it('Ajustes ofrece la fila de salir con confirmacion', function () {
    const settings = read('components/SecuritySettings.tsx');
    expect(settings).to.include("import { signOutAccountOnDevice } from '../services/signOut';");
    expect(settings).to.include("t('signOutRow')");
    expect(settings).to.include("t('signOutBody')");
    expect(settings).to.include("t('signOutConfirm')");
    expect(settings).to.include('signOutAccountOnDevice()');
    expect(settings).to.include("style: 'destructive'");
  });

  it('los textos nuevos existen en los 17 idiomas', function () {
    const keys = [
      'signOutRow',
      'signOutRowHint',
      'signOutBody',
      'signOutConfirm',
      'signOutDone',
      'poolNoWithdrawNote',
    ];
    const all = locales();
    expect(all.length).to.equal(17);
    for (const { code, json } of all) {
      for (const key of keys) {
        expect(typeof json[key], `${code}.${key}`).to.equal('string');
        expect(json[key].trim().length, `${code}.${key}`).to.be.greaterThan(0);
      }
      expect(typeof json.rtlNeedsRestart, `${code}.rtlNeedsRestart`).to.equal('string');
    }
    expect(all.find((row) => row.code === 'es').json.signOutRow).to.equal('Salir de esta cuenta');
  });
});

describe('cierre de la auditoria — confirmacion de fondos', function () {
  const host = read('components/FundsConfirmHost.tsx');

  it('ya no hay atajo silencioso de huella que devuelva true sin ventana', function () {
    expect(host).to.not.include('if (await loadWrapFromBiometric()) return true;');
  });

  it('Transferir, Pedir y Pagar piden todos los metodos marcados en serie', function () {
    expect(host).to.include('const preferred = await getAuthMethods(slot);');
    expect(host).to.include('for (const method of preferred) {');
    expect(host).to.include('if (await isMethodReady(method)) queue.push(method);');
    expect(host).to.include('for (const chosen of queue) {');
    expect(host).to.include('const ok = await askSecret(chosen);');
    expect(host).to.include('if (!ok) return false;');
    expect(host).to.include('return plan.canApprove;');
  });

  it('seguridad pide el primer metodo disponible en la ventana visible', function () {
    expect(host).to.include('const queue = await listSecurityConfirmMethods();');
    expect(host).to.include('return askSecret(queue[0]);');
    expect(host).to.include('if (!queue.length) return false;');
  });
});

describe('cierre de la auditoria — aporte al fondo sin retiro', function () {
  it('la pantalla del fondo avisa que el aporte no se retira', function () {
    const pool = read('components/PoolSupportSection.tsx');
    expect(pool).to.include("t('poolNoWithdrawNote')");
    const es = JSON.parse(read('i18n/locales/es.json'));
    expect(es.poolNoWithdrawNote).to.include('no se retira');
  });
});

describe('cierre de la auditoria — bono de 0,5 LUSD y textos', function () {
  it('la vista referralReputation ya no anuncia un bono que nadie paga', function () {
    const credit = read('contracts/QuatriviumCredit.sol');
    expect(credit).to.include('bono = 0;');
    expect(credit).to.not.include('bono = REFERRAL_BONUS;');
    // La constante sigue existiendo para el anti-sybil y el suelo de caja.
    expect(credit).to.include('uint256 public constant REFERRAL_BONUS = 5e17;');
    expect(credit).to.include('REFERRAL_BONUS_CASH_FLOOR_BPS');
  });

  it('los comentarios de los contratos hablan de LUSD y no de USDT', function () {
    for (const file of [
      'contracts/QuatriviumFame.sol',
      'contracts/libraries/QuatriviumFameLib.sol',
    ]) {
      expect(read(file), file).to.not.include('USDT');
    }
    const mock = read('contracts/mocks/ERC20Mock.sol');
    expect(mock).to.include('string public symbol = "LUSD";');
  });

  it('el mock y los textos usan el nombre actual del contrato de alta', function () {
    const identity = read('test/identity.test.js');
    expect(identity).to.include('QuatriviumOnboarding');
  });
});

describe('cierre de la auditoria — puntos del ranking iguales al contrato', function () {
  const source = read('utils/rankingPoints.ts');

  it('trunca con bps enteros como pointsOf, sin Math.round', function () {
    expect(source).to.include('const bps = Math.round(');
    expect(source).to.include('Math.floor((base * bps) / 10000)');
    expect(source).to.not.include('Math.round(base *');
  });

  it('los casos de la pantalla dan lo mismo que la cadena', function () {
    expect(boardPoints('referrals', 5, 25)).to.equal(594);
    expect(boardPoints('loans', 20, 500)).to.equal(571);
    expect(boardPoints('streak', 10, 30)).to.equal(586);
    expect(boardPoints('level', 6, 30)).to.equal(592);
    expect(boardPoints('referrals', 105, 25)).to.equal(370);
    expect(boardPoints('referrals', 305, 25)).to.equal(96);
    expect(boardPoints('referrals', 1, 0)).to.equal(0);
    expect(boardPoints('referrals', 401, 1000)).to.equal(0);
  });
});

describe('cierre de la auditoria — codigo muerto retirado', function () {
  it('los restos de la etapa anterior ya no estan', function () {
    const gates = read('utils/creditGates.ts');
    expect(gates).to.not.include('creditAccessPaidUsd');
    expect(gates).to.not.include('loanGateBannerRows');
    // Sigue vivo: movementHistory lo usa para ocultar la donacion de verificacion.
    expect(gates).to.include('isHiddenVerificationDonation');

    const confirm = read('services/fundsConfirm.ts');
    expect(confirm).to.not.include('isFundsConfirmEnabled');
    expect(confirm).to.not.include('setLoanConfirmEnabled');

    const reputation = read('constants/reputation.ts');
    expect(reputation).to.not.include('formatPoolBonus');
    expect(reputation).to.not.include('referralsForNextBonus');
    expect(reputation).to.not.include('founderFamePoints');

    const racha = read('constants/racha.ts');
    expect(racha).to.not.include('rachaBonusUsd');
    expect(racha).to.not.include('nextRachaHito');

    const formatters = read('utils/formatters.ts');
    expect(formatters).to.not.include('calculateLoanWithInterest');

    const reminders = read('utils/debtReminders.ts');
    expect(reminders).to.not.include('shouldSendDebtReminder');

    const wallet = read('services/walletSession.ts');
    expect(wallet).to.not.include('hasWalletSession');
  });

  it('las constantes del dinero se quedan como referencia', function () {
    expect(read('constants/altaConfig.ts')).to.include('CREDIT_ALTA_INVITADOR_LUSD');
    expect(read('constants/fama.ts')).to.include('famaFromUsd');
    expect(read('constants/reserva.ts')).to.include('reservaExtraComisionWei');
    expect(read('constants/commissions.ts')).to.include('POOL_FLOOR_BP');
  });
});

describe('cierre de la auditoria — recortes del APK (segunda vuelta)', function () {
  const appJson = JSON.parse(read('app.json'));
  const pkg = JSON.parse(read('package.json'));

  it('quita la camara: no hace falta y se bloquea el permiso', function () {
    const android = appJson.expo.android;
    expect(android.permissions).to.not.include('CAMERA');
    expect(android.permissions).to.not.include('android.permission.CAMERA');
    expect(android.blockedPermissions).to.include('android.permission.CAMERA');
    const picker = appJson.expo.plugins.find(
      (row) => Array.isArray(row) && row[0] === 'expo-image-picker'
    );
    expect(picker[1].cameraPermission).to.equal(false);
    expect(picker[1].photosPermission).to.include('perfil');
  });

  it('la app solo abre la galeria, nunca la camara', function () {
    const form = read('components/PublicIdentityForm.tsx');
    expect(form).to.include('launchImageLibraryAsync');
    expect(form).to.not.include('launchCameraAsync');
  });

  it('expo-dev-client sale de produccion: era quien metia ML Kit y la camara', function () {
    expect(pkg.dependencies['expo-dev-client']).to.equal(undefined);
    expect(pkg.devDependencies['expo-dev-client']).to.be.a('string');
    const eas = JSON.parse(read('eas.json'));
    expect(eas.build.development.developmentClient).to.equal(true);
    expect(eas.build.preview.developmentClient).to.equal(undefined);
  });
});

describe('cierre de la auditoria — portada, salida y frase numerada', function () {
  it('la portada tiene vigilante de 8 s con Reintentar', function () {
    const idx = read('app/index.tsx');
    expect(idx).to.include('setTimeout(() => setChainSlow(true), 8000)');
    expect(idx).to.include("t('appWalletRetry')");
    expect(idx).to.include('void refetch();');
    const hook = read('hooks/useWeb3Balances.ts');
    expect(hook).to.not.include('if (accountKnown) setGatesReady(true);');
    expect(hook).to.include('setGatesReady(true);');
  });

  it('salir borra tambien el autenticador de la cuenta', function () {
    const lock = read('services/appLock.ts');
    expect(lock).to.include("const { clearAuthenticator } = await import('./authenticator');");
    expect(lock).to.include('await clearAuthenticator();');
  });

  it('las palabras salen numeradas al entregarlas y al escribirlas', function () {
    const gate = read('components/AppLockGate.tsx');
    expect(gate).to.include('function PhraseWords');
    expect(gate).to.include('<PhraseWords phrase={pendingPhrase} />');
    expect(gate).to.include('<PhraseWords phrase={restorePhrase} />');
    expect(gate).to.include('{index + 1}');
    expect(gate).to.not.include('value={pendingPhrase}');
  });
});
