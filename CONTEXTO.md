# CONTEXTO — QUATRIVIUM

## Qué es

Protocolo y app de microcrédito sin colateral en Arbitrum One (chainId 42161) con LUSD `0x93b346b6BC2548dA6A1E7d98E9a421B42541425b`, 18 decimales, paridad 1:1 y sin oráculo de precio. Solidity 0.8.24. App Expo 54 / React Native 0.81 / TypeScript. Paquete `com.quatrivium.sovereign`.

No hay servidor de la empresa. La billetera nace en el teléfono (`services/appWallet.ts`). No hay conexión de billeteras externas: se deposita enviando a la dirección de la app y se retira a la billetera vinculada. Los RPC públicos están en `constants/rpcConfig.ts`.

## Reglas cerradas

- Tres admins, votación fija 2 de 3, espera 72 h, sin caducidad. Votan su entrada, su salida y la pausa de préstamos nuevos. Nadie pausa solo. La pausa se levanta sola a los 7 días y después hay 7 días de descanso. No frena pagos ni liquidaciones.
- `retirarLiquidez` revierte. Nadie saca el pool.
- Alta de 15 LUSD en `QuatriviumAlta.pagarRegistro(invitador)`: con código, 10 al invitador, 2 al fondo de crédito, 1 al fundador, 1 de bienvenida al nuevo usuario y 1 al bote de Reserva; sin código (dirección cero), 12 al fundador, 2 al fondo de crédito y 1 al bote de Reserva. Los 2 del fondo pasan por `Credit.pagarVerificacion`: el 5 % va al fondo de seguro, el 95 % a la liquidez y deja el sello de 1 LUSD de la primera. El invitador debe ser el padre registrado en Credit y tener el alta pagada, o ser el fundador; una cuenta no puede ser su propio invitador. El crédito es opcional. El fundador cobra además el 15 % del interés en la misma transacción. Solo él rota su billetera, con 72 h. No necesita alta ni L1.
- Donar y aportar dan fama visible y no se canjean por LUSD del pool. Solo la fama de red se convierte, a 500 fama por 1 LUSD. El fundador no cobra fama de red.
- Fondo de seguro: 5 % de las entradas al pool. Solo absorbe el principal de un impago castigado.
- Reserva: nivel ≥ 10, 30 días, tope 12 % anual del bote, principal siempre devuelto. Sin owner ni retiro del bote.
- El fundador cobra 5 % (menos de 50 LUSD), 8 % (desde 50 y menos de 500) o 12 % (≥500) del rendimiento pagado del bote y del extra de comisión, según el tramo del principal (corteFundadorBp).
- EIP-7702 (decisión de Jose, 15 nov, 9e6525c): las entradas exigen msg.sender == tx.origin y msg.sender.code.length == 0 (QuatriviumCredit._soloEOA :245, QuatriviumAlta.pagarRegistro :67, QuatriviumFamaCaja :267/:278/:301/:322, QuatriviumReserva.onlyEOA :112); las salidas aceptan a cualquiera y solo mueven lo de msg.sender (QuatriviumCredit.pagarPrestamo :714, QuatriviumReserva.desbloquear :203); la verificación no usa tx.origin (QuatriviumFamaLib.usuarioVerificacion :486, exige cargoDe distinto de cero). Sin chequeo EOA, por diseño, quedan también las de mantenimiento: QuatriviumCredit.marcarMorosoSiVencido :878 (cualquiera, solo si está vencido) y QuatriviumCredit.liberarSelloPrimeraSiExpiro :1067 (cualquiera, solo si expiró).
- Liquidación: 30 días de gracia más la caída leída de la ronda anterior del feed y 1 h tras volver. El liquidador cobra el 5 % de lo cubierto, con tope en el fondo de seguro. `answer == 0` es sequencer arriba aunque la ronda tenga meses. Si el feed falla o `startedAt` es cero, se pospone la liquidación. El liquidador no pone el principal: es un castigo contable y la deuda sigue hasta que el deudor la paga. Las 24 h entre préstamos cuentan desde el pago que cierra; a los 30 días del vencimiento se congelan comisiones y bonos. Feed `0xFdB631F5EE196F0ed6FAa767959853A9F217697D`, obligatorio si chainId es 42161.
- Niveles: un solo préstamo activo a la vez y 24 h (`COOLDOWN_PRESTAMO`) entre el pago que cierra uno y la solicitud del siguiente. Cada nivel pide 5 solicitudes puntuales del 1 al 500 y 3 del 501 al 1000; cuenta solo el pago entero y a tiempo del préstamo de ese nivel. El hito del nivel 1000 (20.000 LUSD) se repite cada 5 pagos puntuales.
- Unilevel, fama y racha exigen alta y L1 (`cobradorListo`). Si no, esa parte entra al pool. El día de racha lo suma el invitado directo al pagar el alta con código.
- Clasificación (`QuatriviumRanking`): cuatro tablas de 400 puestos en cuatro divisiones de cien (I a IV), puntos por el puesto (401 − puesto) multiplicados por las marcas de su división (la base de la división I y ×2 por cada división hacia abajo, hasta ×3), tabla General = suma. Solo cobra desde el nivel 15 y sin mora. Bote = 0,5 % de la caja libre sobre el 20 %, con tope en la hucha de premios (25 % del neto que entra al fondo). Reclamo con botón; rescate de otro a los 30 días con 10 % de comisión; a los 60 días el premio queda en la hucha. Sin administradores.
- Avisos locales. No hay mensaje privado por Nostr: el cifrado NIP-17/44 no está hecho y `prepareNostrPayload` devuelve null. La mora no se publica. Ranking leído de eventos de la cadena.
- Sin Rust y sin pruebas de conocimiento cero. Sin servidor y sin tienda de aplicaciones. La lista de nombres prohibidos está en `HANDOFF.md`.
- Distribución: APK firmado, con huella del certificado y hash en `QuatriviumApk`. Nada de eso está publicado.

La escalera de 1000 niveles y los porcentajes de arriba no se tocan sin una orden nueva.

## Contratos

| Archivo | Rol |
| --- | --- |
| `contracts/QuatriviumCredit.sol` | Préstamos, pool, interés, liquidación, admins, sequencer, fondo y hucha de premios. Paris, el mismo bytecode en Forge y Hardhat: 23520 bytes, 1056 libres de 24576, sha256 `fd1cbdb227b93cdb`. |
| `contracts/QuatriviumAlta.sol` | Alta de 15 LUSD. |
| `contracts/QuatriviumReserva.sol` | Bloqueos y bote. Mismo bytecode en Forge y Hardhat: 10307 bytes, 14269 libres de 24576, sha256 `86d9936bc2958316`. |
| `contracts/QuatriviumFamaCaja.sol` | Fama, canje y racha. |
| `contracts/libraries/QuatriviumFamaLib.sol` | Reparto y seguro. |
| `contracts/QuatriviumApk.sol` | Historial de hashes. Solo el fundador publica. |
| `contracts/QuatriviumLeveling.sol`, `contracts/LoanLadder.sol` | Hitos y niveles 101–1000, fuera de Credit. Leveling es la calculadora vieja de divisiones. |
| `contracts/QuatriviumRanking.sol` | Clasificación: cuatro tablas de 400 puestos en cuatro divisiones, puntos, hucha y reclamo. 8688 bytes, sha256 `7939e2c8f650f58e`. |

Direcciones de despliegue: vacías en `constants/deployedAddresses.ts` (`contract`, `reserva`, `fama`, `alta` y `ranking`), salvo el LUSD y la billetera de donación `0x5023bf46dB7458B9bb9152a7ffE64f195CD1a047`. No inventar las otras.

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

Rama `main`. Hardhat 526 en verde. Foundry 94 en verde con `FOUNDRY_PROFILE=ci --fuzz-runs 64` (invariantes 256 / 204800 / 0 reversiones). El mapa de commits está en `HANDOFF.md`.

Abierto, sin arreglar: NIP-17/44 sigue sin hacerse: `prepareNostrPayload` en `utils/sovereignSurface.ts` devuelve null. `tmp` quedó en 0.2.7. `image-size` sigue alto: la 2.0.3 rompe el paquete de Android.

Pendiente antes de dinero real: auditoría externa de los contratos, y que la billetera del fundador sea de varias firmas o física, con `CONFIRM_FOUNDER_WALLET=yes`.

Pendiente cuando Jose lo ordene, y nada de esto se ha hecho: 1) compilar el APK y calcular su SHA-256, 2) desplegar en Arbitrum One y escribir las direcciones en `constants/deployedAddresses.ts`, 3) publicar la huella del certificado y el hash en `QuatriviumApk`, 4) IPFS, 5) ENS.

La clave que estuvo en el historial (commits `10553d4` y `dc40f15`, archivo `.env.worker.example`) ya fue revocada. El valor no se copia.
