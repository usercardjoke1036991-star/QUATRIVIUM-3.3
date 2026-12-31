# CONTEXTO — QUATRIVIUM

## Qué es

Protocolo y app de microcrédito sin colateral en Arbitrum One (chainId 42161) con LUSD `0x93b346b6BC2548dA6A1E7d98E9a421B42541425b`, 18 decimales, paridad 1:1 y sin oráculo de precio. Solidity 0.8.24. App Expo 54 / React Native 0.81 / TypeScript. Paquete `com.quatrivium.sovereign`.

No hay servidor de la empresa. La billetera nace en el teléfono (`services/appWallet.ts`). No hay conexión de billeteras externas: se deposita enviando a la dirección de la app y se retira a la billetera vinculada. Los RPC públicos están en `constants/rpcConfig.ts`.

## Reglas cerradas

- Tres admins, votación fija 2 de 3, espera 72 h, sin caducidad. Votan su entrada, su salida y la pausa de préstamos nuevos. Nadie pausa solo. La pausa se levanta sola a los 7 días y después hay 7 días de descanso. No frena pagos ni liquidaciones.
- `withdrawLiquidity` revierte. Nadie saca el pool.
- Cobro: `QuatriviumCollections` reparte en tres billeteras por turno fijo (vías: altas, interés, donaciones y Reserva). Cambiar las billeteras exige 2 de 3 admins y 72 h.
- Alta de 15 LUSD en `QuatriviumOnboarding.payRegistration(sponsor)`: con código, 10 al invitador, 2 al fondo de crédito, 1 al fundador, 1 de bienvenida al nuevo usuario y 1 al bote de Reserva; sin código (dirección cero), 12 al fundador, 2 al fondo de crédito y 1 al bote de Reserva. Los 2 del fondo pasan por `Credit.payVerification`: el 5 % va al fondo de seguro, el 95 % a la liquidez y deja el sello de 1 LUSD de la primera. El invitador debe ser el padre registrado en Credit y tener el alta pagada, o ser el fundador; una cuenta no puede ser su propio invitador. El crédito es opcional. El fundador cobra además el 15 % del interés en la misma transacción y rota su billetera con 72 h (`proposeFounder` / `cancelFounder` / `applyFounder`). No necesita alta ni L1.
- Donar y aportar dan fama visible y no se canjean por LUSD del pool. Solo la fama de red se convierte, a 500 fama por 1 LUSD (`FAME_PER_LUSD_REDEEM`). El fundador no cobra fama de red.
- Fondo de seguro: 5 % de las entradas al pool. Solo absorbe el principal de un impago castigado.
- Reserva: nivel ≥ 10, 30 días, tope 12 % anual del bote, principal siempre devuelto. Sin owner ni retiro del bote. Corte del fundador: 5 % (menos de 50 LUSD), 8 % (desde 50 y menos de 500) o 12 % (≥ 500) del rendimiento pagado del bote y del extra de comisión.
- EIP-7702: las entradas exigen `msg.sender == tx.origin` y `msg.sender.code.length == 0`; las salidas aceptan a cualquiera y solo mueven lo de `msg.sender` (`repayLoan`, `unlock`); la verificación no usa `tx.origin`. Sin chequeo EOA, por diseño, quedan las de mantenimiento: `flagDefaultIfOverdue` y `releaseFirstSealIfExpired`.
- Liquidación: 30 días de gracia más la caída leída de la ronda anterior del feed y 1 h tras volver. El liquidador cobra el 5 % de lo cubierto, con tope en el fondo de seguro. `answer == 0` es sequencer arriba aunque la ronda tenga meses. Si el feed falla o `startedAt` es cero, se pospone la liquidación. El liquidador no pone el principal: es un castigo contable y la deuda sigue hasta que el deudor la paga. Las 24 h entre préstamos cuentan desde el pago que cierra; a los 30 días del vencimiento se congelan comisiones y bonos. Feed `0xFdB631F5EE196F0ED6FAa767959853A9F217697D`, obligatorio si chainId es 42161.
- Niveles: un solo préstamo activo a la vez y 24 h (`LOAN_COOLDOWN`) entre el pago que cierra uno y la solicitud del siguiente. Cada nivel pide 5 solicitudes puntuales del 1 al 500 y 3 del 501 al 1000; cuenta solo el pago entero y a tiempo del préstamo de ese nivel. El hito del nivel 1000 (20.000 LUSD) se repite cada 5 pagos puntuales.
- Unilevel, fama y racha exigen alta y L1 (`isCommissionReady`). Si no, esa parte entra al pool. El día de racha lo suma el invitado directo al pagar el alta con código.
- Clasificación (`QuatriviumRanking`): cuatro tablas de 400 puestos en cuatro divisiones de cien (I a IV), puntos por el puesto (401 − puesto) multiplicados por las marcas de su división (la base de la división I y ×2 por cada división hacia abajo, hasta ×3), tabla General = suma. Solo cobra desde el nivel 15 y sin mora. Bote = 0,5 % de la caja libre sobre el 20 %, con tope en la hucha de premios (25 % del neto que entra al fondo). Reclamo con botón; rescate de otro a los 30 días con 10 % de comisión; a los 60 días el premio queda en la hucha. Sin administradores.
- Avisos locales. No hay mensaje privado por Nostr: el cifrado NIP-17/44 no está hecho y `prepareNostrPayload` devuelve null. La mora no se publica. Ranking leído de eventos de la cadena.
- Sin Rust y sin pruebas de conocimiento cero. Sin servidor y sin tienda de aplicaciones. La lista de nombres prohibidos está en `HANDOFF.md`.
- Distribución: APK firmado, con huella del certificado y hash en `QuatriviumReleases`. Nada de eso está publicado.

La escalera de 1000 niveles y los porcentajes de arriba no se tocan sin una orden nueva.

## Contratos

| Archivo | Rol | Bytes (Hardhat, Paris, sin CBOR) |
| --- | --- | --- |
| `contracts/QuatriviumCredit.sol` | Préstamos, pool, interés, liquidación, admins, sequencer, seguro y hucha. | 23.894 (682 libres) |
| `contracts/QuatriviumCollections.sol` | Turno del cobro en tres billeteras y su gobernanza. | 3.093 |
| `contracts/QuatriviumReserve.sol` | Bloqueos y bote. | 10.547 |
| `contracts/QuatriviumFame.sol` | Fama, canje y racha. | 7.506 |
| `contracts/libraries/QuatriviumFameLib.sol` | Reparto y seguro. | 6.591 |
| `contracts/QuatriviumRanking.sol` | Clasificación: tablas, puntos, hucha y reclamo (mes cerrado y cierre por páginas de 200). | 8.975 |
| `contracts/QuatriviumReleases.sol` | Historial de hashes del APK. Solo el fundador publica. | 790 |
| `contracts/QuatriviumOnboarding.sol` | Alta de 15 LUSD. | 4.358 |
| `contracts/QuatriviumLeveling.sol`, `contracts/LoanLadder.sol` | Hitos y niveles 101–1000, fuera de Credit. No se despliegan; los premios viven en `QuatriviumRanking`. Se conservan porque los usan las pruebas. | — |

Direcciones de despliegue: vacías en `constants/deployedAddresses.ts` (`contract`, `collections`, `reserva`, `fama`, `alta`, `ranking` y `apk`), salvo el LUSD y la billetera de donación `0x5023bf46dB7458B9bb9152a7ffE64f195CD1a047`. No inventar las otras.

## Cómo probar

```bash
npm ci --ignore-scripts
npm test
forge test --fuzz-runs 256
npm run typecheck
npm run lint
npm run format:check
```

Despliegue, solo con orden explícita: `CONFIRM_MAINNET=yes npm run deploy:arbitrum`.

## Estado

Rama `main`. Hardhat 535 en verde (incluye el candado app↔contratos `test/app-contract-calls.test.js`). Foundry 94 en verde con `FOUNDRY_PROFILE=ci --fuzz-runs 64` (invariantes 256 / 204800 / 0 reversiones).

Abierto, sin arreglar: NIP-17/44 sigue sin hacerse (`prepareNostrPayload` en `utils/sovereignSurface.ts` devuelve null). `image-size` sigue alto: la 2.0.3 rompe el paquete de Android. La app no lee la hucha de premios de la cadena.

Pendiente antes de dinero real: auditoría externa de los contratos, y que la billetera del fundador sea normal, sin código y con respaldo (`CONFIRM_FOUNDER_WALLET=yes`).

Pendiente cuando Jose lo ordene, y nada de esto se ha hecho: 1) compilar el APK y calcular su SHA-256, 2) desplegar en Arbitrum One y escribir las direcciones en `constants/deployedAddresses.ts`, 3) publicar la huella del certificado y el hash en `QuatriviumReleases`, 4) IPFS, 5) ENS.

La clave que estuvo en el historial (commits `10553d4` y `dc40f15`, archivo `.env.worker.example`) ya fue revocada. El valor no se copia.
