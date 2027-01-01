# HANDOFF — QUATRIVIUM

Documento para otro asistente, sin contexto previo. El dueño es Jose. Habla español. Las respuestas hacia él van en español, cortas.

## 1. Qué es

QUATRIVIUM es una app de microcrédito descentralizada. Corre en Arbitrum One con LUSD. No hay servidor de la empresa, no hay mantenimiento y el usuario no configura nada: la billetera nace en el teléfono, los RPC públicos ya vienen puestos y las reglas viven en los contratos.

Paquete Android: `com.quatrivium.sovereign`. Esquema: `quatrivium-sovereign://`. App: Expo 54, React Native 0.81.5, TypeScript. Contratos: Solidity 0.8.24, Hardhat y Foundry. Licencia del `package.json`: 0BSD. Los contratos, sus funciones, eventos y errores están en inglés.

## 2. Decisiones cerradas

No reabrirlas.

- Red: Arbitrum One, chainId `42161`. LUSD `0x93b346b6BC2548dA6A1E7d98E9a421B42541425b`, 18 decimales, paridad 1:1. No hay oráculo de precio.
- WalletConnect/Reown: la app ya no lo usa (se quitó en `370b961`) y la cuenta se cerró; el identificador viejo (`54…ec`) solo queda en el historial de git y ya no sirve. No vuelvas a escribir el valor completo.
- Sin Rust y sin pruebas de conocimiento cero.
- Tres admins en `QuatriviumCredit`. La votación es fija: 2 de 3. Espera de 72 h (`TIMELOCK_DELAY`). La propuesta no caduca. Votan `addAdmin`, `removeAdmin` y `pauseNewLoans`. Nadie pausa solo. La pausa dura 7 días y se levanta sola; después hay 7 días de descanso antes de votar otra. Pagos, liquidaciones y Reserva siguen.
- El pool está cerrado para siempre: `withdrawLiquidity` revierte. Ni un admin lo retira.
- **Cobro (`QuatriviumCollections`)**: las ganancias del fundador se reparten en tres billeteras por turno fijo (`payees[3]`, `turns[4]`), nunca se dividen. Cuatro vías: 0 onboarding, 1 interés, 2 donaciones y 3 Reserva. La rotación es 1 → 2 → 3 → 1 en cada vía. Solo los contratos que pagan (Credit, Onboarding, Reserve) pueden avanzar el turno con `nextPayee(via)`. Cambiar las billeteras exige 2 de 3 admins de Credit y 72 h (`propose`, `confirm`, `cancel`, `execute`). Va aparte de Credit por el límite EIP-170.
- **Alta (`QuatriviumOnboarding`, 15 LUSD en `payRegistration(sponsor)`)**: con código, 10 al invitador, 2 al fondo de crédito, 1 al fundador, 1 de bienvenida al nuevo usuario y 1 al bote de Reserva. Sin código (dirección cero): 12 al fundador, 2 al fondo de crédito y 1 al bote de Reserva. Los 2 del fondo pasan por `Credit.payVerification`: el 5 % va a `insuranceFund`, el 95 % a la liquidez y deja el sello de 1 LUSD de la primera; de ese neto una cuarta parte se aparta en `prizePool` para los premios de la clasificación. El invitador debe ser el padre registrado en Credit y tener el alta pagada, o ser el fundador; una cuenta no puede nombrarse a sí misma. El crédito es opcional: no hace falta pedir un préstamo para activarse.
- **Fundador**: cobra el 1 LUSD del alta y el 15 % del interés (`FOUNDER_BPS = 1500`), en la misma transacción y a través del turno de `QuatriviumCollections`. Solo el fundador rota su billetera: `proposeFounder` / `cancelFounder` / `applyFounder`, con 2 de 3 admins y 72 h. No necesita alta ni L1 pagado. En Arbitrum One su billetera debe ser una billetera normal, sin código (`assertFounderWallet` del despliegue); el despliegue exige `CONFIRM_FOUNDER_WALLET=yes`.
- **Fondo de seguro**: 5 % de lo que entra al pool (`insuranceFund`). Solo absorbe el principal de un impago castigado. Nadie lo retira.
- **Reserva (`QuatriviumReserve`)**: nivel 10 o más (`MIN_LEVEL`), bloqueo 30 días (`LOCK`), tope 12 % anual (`MAX_APY_BP = 1200`) pagado del bote, principal siempre devuelto. Sin owner y sin retiro del bote. Los 3 admins (quórum 2, 72 h) solo votan su propia entrada o salida (`proposeAdmin`, `confirmAdmin`, `executeAdmin`, `addAdmin`, `removeAdmin`). Tramos en `MID_TIER = 50e18` y `HIGH_TIER = 500e18`; corte del fundador `founderFeeBps`: 5 % (menos de 50 LUSD), 8 % (desde 50 y menos de 500) o 12 % (≥ 500) del rendimiento pagado del bote y del extra de comisión (`commissionExtra` / `payCommissionBoost`).
- **EIP-7702**: las entradas exigen `msg.sender == tx.origin` y `msg.sender.code.length == 0` (`Credit.registerWithSponsor`, `Credit.requestLoan`, `Onboarding.payRegistration`, `Fame.claimStreakReward` / `redeemNetworkFame`, `Reserve.lock` / `renew` / `fundPot`); las salidas aceptan a cualquiera y solo mueven lo de `msg.sender` (`repayLoan`, `Reserve.unlock`); la verificación no usa `tx.origin` (exige `verificationToPool` distinto de cero). Sin chequeo EOA quedan las de mantenimiento: `flagDefaultIfOverdue` y `releaseFirstSealIfExpired` (cualquiera, solo si vencido o expirado).
- **Liquidación**: 30 días de gracia (`DEFAULT_GRACE`) más la caída leída de la ronda anterior del feed y 1 h después de que vuelve (`SEQUENCER_GRACE`). El feed de uptime solo publica cuando el sequencer cambia de estado: `answer == 0` es arriba aunque `updatedAt` tenga meses. No hay tope de 24 h. Si el feed falla, `startedAt` es cero o la llamada revierte, se posponen las liquidaciones. Sin feed (Hardhat) solo aplica la gracia de 30 días. El liquidador no pone el principal y cobra `LIQUIDATION_REWARD_BPS` = 5 % de lo cubierto, con tope en lo que quede del fondo de seguro. `liquidate` es un castigo contable: el fondo y, si no alcanza, el pool reconocen la pérdida, y el principal queda en `castigado` (`reputationPunished` / deuda). La deuda no se borra: el deudor sigue moroso y sin préstamos nuevos hasta pagarla. Las 24 h entre préstamos (`LOAN_COOLDOWN`) cuentan desde el pago que cierra. A los 30 días del vencimiento sus comisiones y bonos van al pool. Feed obligatorio en chainId 42161: `0xFdB631F5EE196F0ED6FAa767959853A9F217697D`. El constructor revierte `SequencerFeedRequired` si en 42161 el feed es cero.
- **Niveles**: un solo préstamo activo a la vez (`activePrincipal == 0`) y 24 h entre el pago que cierra uno y la solicitud del siguiente. Cada nivel pide 5 solicitudes puntuales del 1 al 500 y 3 del 501 al 1000 (`REQUESTS_PER_LEVEL`, `REQUESTS_PER_LEVEL_HIGH`, `REQUEST_LEVEL_THRESHOLD`); cuenta solo el pago entero y a tiempo del préstamo de ese nivel. El hito del nivel 1000 (20.000 LUSD) se repite cada 5 pagos puntuales (`MAX_LEVEL_REPEAT_EVERY`).
- Para cobrar unilevel, fama o racha hay que tener alta y L1 pagados (`Credit.isCommissionReady`). Si no, esa parte entra al pool. El día de racha lo suma el invitado directo al pagar el alta con código: `Onboarding.payRegistration` llama a `Fame.creditOnboardingStreak` en la misma transacción. `streakDays` decae; la mejor métrica queda guardada en la clasificación.
- **Canje de fama de red** (`QuatriviumFame`): 500 fama = 1 LUSD (`FAME_PER_LUSD_REDEEM = 500`); `FAME_PER_L1_REFERRAL = 100`, `FAME_PER_STREAK_DAY = 100`. El fundador no cobra fama de red: cobra el 15 % en dinero. Los tramos de generación 2–40 no cambian. La fama visible (`visibleFame`, de donar o aportar) no se canjea. `addFame` con 0 puntos no toca el saldo (no existe `wipe`).
- **Clasificación (`QuatriviumRanking`)**: cuatro tablas de 400 puestos en cuatro divisiones de cien (I a IV), `BOARD_SIZE = 400`, `DIVISION_SIZE = 100`, `DIVISION_COUNT = 4`. La métrica solo ordena y abre las marcas de su división: la base de la división I y cada división hacia abajo la duplica (II ×2, III ×4, IV ×8); los puntos son (401 − puesto) × multiplicador, con tramos aditivos de +0,25 · +0,25 · +0,5 · +0,5 · +0,5 (tope ×3 por tabla). Solo cobra desde el nivel 15 (`MIN_LEVEL`) y sin mora. Bote del mes (`pot` / `prizePool`) = mínimo entre el 0,5 % de la caja libre por encima del 20 % (`POT_BPS = 50`, `FLOOR_BPS = 2000`) y la hucha de premios (`prizePool`, 25 % del neto que entra al fondo, `PRIZE_POOL_BPS = 2500`). Se reclama con un botón (`claim`); a los 30 días de cerrar el mes cualquiera puede cobrar por el ganador con el 10 % de comisión (`claimFor`, `CLAIM_WINDOW_DAYS = 30`, `COMMISSION_BPS = 1000`), y a los 60 días el premio deja de existir y queda en la hucha (`CLAIM_DAYS = 60`). `closePeriod` lo puede llamar cualquiera y cierra por páginas de 200 participantes (`PAGE_SIZE`); `claim` y `claimFor` solo valen para un mes ya cerrado (`periodClosed(period)`; si falta, `closePeriod`, y si sigue abierto revierte `NotClosed`). Sin administradores.
- **Avisos**: notificaciones locales del teléfono (`expo-notifications`). El mensaje privado por Nostr está oculto hasta que exista cifrado (NIP-17/44). La mora no se publica. Perfiles, usernames y leaderboard salen de la cadena, no de un servidor.
- **APK (`QuatriviumReleases`)**: solo el fundador publica (`publish(versionCode, hash, certificate)`). La huella del certificado de firma queda fija en la primera versión y es la misma en todas; no se borra. `total()` y `version(i)` leen el historial. La app lee la huella con el módulo nativo `modules/quatrivium-signing-cert` (no se compila en los tests). Vacío o sin lectura: «versión no verificada». Igual: coincide. Distinta: aviso fuerte.
- Prohibido en código, config, CI y textos: Play Store, Expo OTA, Render, Fly, Hetzner, Telegram, Binance, Resend, Namecheap, Textbelt, Twilio, WhatsApp y Sumsub. El escáner es `scripts/check-external-services.mjs`.

La escalera de 1000 niveles, las tasas, el reparto del alta de 15 LUSD y los porcentajes de fundador, unilevel, fama y Reserva no se cambian salvo que Jose lo pida por escrito.

## 3. Mapa del repo

| Ruta | Qué es |
| --- | --- |
| `contracts/QuatriviumCredit.sol` | Núcleo: préstamos, pool, interés, liquidación, admins, sequencer, seguro y hucha de premios. |
| `contracts/QuatriviumCollections.sol` | Reparto del cobro en tres billeteras por turno fijo y gobernanza de esas billeteras. |
| `contracts/QuatriviumOnboarding.sol` | Alta de 15 LUSD y pago inmediato al invitador. |
| `contracts/QuatriviumReserve.sol` | Bote, bloqueos de 30 días y boost de comisión. |
| `contracts/QuatriviumFame.sol` | Fama visible y de red, canje y racha. |
| `contracts/libraries/QuatriviumFameLib.sol` | Reparto de interés, seguro y fama. Vive en librería por el límite EIP-170. |
| `contracts/QuatriviumRanking.sol` | Clasificación: tablas de 400 puestos, puntos, hucha y reclamo. Sin administradores. |
| `contracts/QuatriviumReleases.sol` | Historial de hashes del APK. Aparte de Credit a propósito. |
| `contracts/QuatriviumLeveling.sol`, `contracts/LoanLadder.sol`, `contracts/libraries/LoanTierSeed.sol` | Hitos, niveles 101–1000 y la tabla de los niveles 1–100, fuera de Credit. |
| `contracts/libraries/ReferralNode.sol` | Estructura del nodo de referidos. |
| `app/`, `components/`, `hooks/`, `services/`, `constants/`, `utils/`, `i18n/` | App. Entrada: `app/index.tsx`. Billetera: `services/appWallet.ts`. Ranking: `services/fameLeaderboard.ts`. Superficie soberana (RPC, Nostr, APK, alta): `utils/sovereignSurface.ts`. |
| `constants/deployedAddresses.ts` | Arbitrum One: LUSD y la billetera de donación `0x5023bf46dB7458B9bb9152a7ffE64f195CD1a047`. `contract`, `collections`, `reserva`, `fama`, `alta`, `ranking` y `apk` están vacíos. No inventar direcciones. |
| `test/` | Tests Hardhat (Mocha). |
| `forge-test/` | Tests Foundry. `lib/forge-std` está versionado. |
| `scripts/deploy-arbitrum-sovereign.cjs`, `scripts/deploySovereign.cjs`, `scripts/linkCredit.cjs` | Despliegue cuando Jose lo autorice. |
| `scripts/check-i18n.mjs`, `scripts/check-external-services.mjs`, `scripts/check-production.mjs` | Los usa `typecheck` y CI. |
| `.github/workflows/ci.yml` | Hardhat, TypeScript, Foundry, Slither, Solhint, Semgrep, OSV, Snyk y SonarCloud. Snyk y SonarCloud usan los secretos `QUATRIVIUMSNYK` y `QUATRIVIUMSONARQUBECLOUD`. El escáner de SonarCloud corre con la variable del repositorio `SONAR_CI_SCAN=1`; el Análisis Automático de SonarCloud está desactivado desde el 1 de enero de 2027 para que el escaneo lo haga el CI con `sonar-project.properties`. |
| `.solhint.json`, `osv-scanner.toml`, `sonar-project.properties` | Política de las herramientas nuevas. |
| `.github/workflows/ci.yml` | En `main` y en pull requests: Hardhat, typecheck, lint, format, escáner y `production:check:ci`. Node 22. No compila APK. |
| `web/` | Página estática de invitación y de descarga. Sin hosts de terceros. Los tests la leen. |
| `foundry.toml`, `hardhat.config.cjs` | Optimizer runs 1, viaIR, `bytecodeHash` none, revert strings strip. |

Compilador Hardhat: `metadata.appendCBOR: false` y `bytecodeHash: "none"`. Por eso el tamaño que cuenta para EIP-170 es el `deployedBytecode` del artifact de Hardhat.

## 4. Números (medidos en Hardhat, Paris, sin CBOR)

- `QuatriviumCredit`: 23.894 bytes, 682 libres de 24.576.
- `QuatriviumFame`: 7.506. `QuatriviumReserve`: 10.547. `QuatriviumOnboarding`: 4.358. `QuatriviumRanking`: 8.975. `QuatriviumCollections`: 3.093. `QuatriviumReleases`: 790. `QuatriviumFameLib`: 6.591.
- `contracts/test/QuatriviumCreditHarness.sol`: 24.187, 389 libres.
- Hardhat: 535 pruebas en verde. Foundry (`FOUNDRY_PROFILE=ci --fuzz-runs 64`): 94 en verde.
- `npm audit`: volver a medirlo antes de citarlo. El alto aceptado es `image-size` (la 2.0.3 rompe el empaquetado de Android).

## 5. Lo que falta (único sitio)

1. **Cuando Jose lo ordene**, en este orden: compilar el APK firmado y calcular su SHA-256; desplegar en Arbitrum One (`QuatriviumFame`, `QuatriviumCollections`, `QuatriviumCredit`, `QuatriviumReserve`, `QuatriviumOnboarding`, `QuatriviumRanking` y `QuatriviumReleases`) con las tres billeteras cobradoras (`COBRADORES`) y escribir las direcciones reales en `constants/deployedAddresses.ts` y en las variables `EXPO_PUBLIC_*`; publicar la huella del certificado y el hash en `QuatriviumReleases`; IPFS; ENS.
2. **Antes de dinero real**: auditoría externa de los contratos; comprobar en vivo el feed del sequencer al desplegar; pasar al `.env` del despliegue las tres admins y las tres cobradoras ya acordadas en `plans/fundadoras.md` (B1 fundadora principal y admin; B2 y B3 admins; turno de cobro B1 → B4 → B5). El repo no guarda esas direcciones todavía.
3. **Abierto y aceptado en el código**: el cifrado NIP-17/44 no está hecho (`prepareNostrPayload` devuelve null); el hash del APK instalado no se calcula en el teléfono; la app no lee la hucha de premios de la cadena (`huchaUsd` sin pasar, muestra el cálculo con el 0,5 % del excedente); `image-size` alto; algunos tests todavía leen texto en vez de ejecutar el contrato.
4. **De Jose, sin tocar por nuestra cuenta**: pasar el repositorio a privado; el vídeo del recorrido sigue pausado; las capturas viejas se borraron y se regeneran cuando haya APK nuevo.

## 6. Cómo continuar

Instalar y probar (no compila APK ni despliega):

```bash
npm ci --ignore-scripts
npm test
FOUNDRY_PROFILE=ci forge test
npm run typecheck
npm run lint
npm run format:check
```

Despliegue, solo cuando Jose lo autorice, con `PRIVATE_KEY` fuera del repo y `CONFIRM_MAINNET=yes`:

```bash
CONFIRM_MAINNET=yes npm run deploy:arbitrum
```

Eso llama a `scripts/deploy-arbitrum-sovereign.cjs` en la red `arbitrumOne` de `hardhat.config.cjs`. Después hay que escribir las direcciones reales en `constants/deployedAddresses.ts` y publicar el hash del APK ya firmado. Hasta esa orden: no desplegar, no `eas build`, no `expo prebuild`, no gradle.

## 7. Reglas de trabajo con Jose

- Respuestas cortas, en español.
- Él pega el prompt. No adelantes la fase siguiente.
- No force-push. No inventes direcciones. No copies secretos del historial.
- No cambies la escalera, las tasas, el alta de 15 LUSD ni los porcentajes cerrados.
