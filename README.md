# QUATRIVIUM

App de microcrédito descentralizada en Arbitrum One (`chainId` 42161) con LUSD `0x93b346b6BC2548dA6A1E7d98E9a421B42541425b`. La paridad es 1:1. No hay oráculo de precio, ni servidor, ni configuración para el usuario. La billetera se crea en el teléfono. Los avisos son locales.

El alta son 15 LUSD en `QuatriviumAlta.pagarRegistro(invitador)`. Con código: 10 al invitador, 2 al fondo de crédito, 1 al fundador, 1 de bienvenida al nuevo usuario y 1 al bote de Reserva. Sin código (dirección cero): 12 al fundador, 2 al fondo de crédito y 1 al bote de Reserva. Los 2 del fondo pasan por `pagarVerificacion`: el 5 % queda en el fondo de seguro, el 95 % en la liquidez y se sella la primera de 1 LUSD; de ese neto, una cuarta parte se aparta en la hucha de premios del ranking. El invitador debe ser el padre registrado en Credit y tener el alta pagada, o ser el fundador. El crédito es opcional: no hace falta pedir un préstamo para activarse. El fundador cobra el 15 % del interés. El pool no se puede retirar. Tres admins votan 2 de 3, con 72 h de espera y sin caducidad. La pausa de préstamos nuevos usa esa misma votación, se levanta sola a los 7 días y no puede repetirse hasta pasar otros 7 días. Pagos, liquidaciones y Reserva no se pausan.

Reserva: nivel 10 o más, bloqueo de 30 días, tope del 12 % anual pagado del bote, capital siempre devuelto. El fondo de seguro es el 5 % de lo que entra al pool y cubre la deuda de un impago. Si no alcanza, esa pérdida baja la liquidez del pool. La liquidación espera 30 días de mora más la caída que muestra el feed del sequencer y 1 h después de que vuelve. El liquidador no pone el principal: cobra el 5 % de lo cubierto, con tope en lo que quede del fondo de seguro, y el principal castigado sigue en `castigado[deudor]`. Para cobrar unilevel, fama o racha hay que tener el alta y el L1 pagados. El día de racha lo suma un invitado directo al pagar el alta con código. El canje de fama de red es a 500 por LUSD; la fama de donar o aportar no se canjea y el fundador no cobra fama de red.

Clasificación (`QuatriviumRanking`): cuatro tablas de cuatrocientos puestos, repartidos en cuatro divisiones de cien (I a IV), de las cuales puntúan Referidos, Préstamos, Racha y Nivel. La métrica solo ordena y abre las marcas de la división del puesto (la base de la división I y ×2 por cada división hacia abajo); los puntos salen del puesto (401 − puesto) y cada umbral alcanzado multiplica los de esa tabla (+0,25 · +0,25 · +0,5 · +0,5 · +0,5, hasta ×3). La tabla General es la suma de las cuatro. Solo cobra desde el nivel 15 y sin mora. El bote del mes es el 0,5 % de la caja libre por encima del 20 %, con tope en la hucha de premios (el 25 % del neto que entra al fondo, tanto del alta como del interés). Se reclama con un botón: a los 30 días de cerrar el mes otro puede cobrarlo y se queda el 10 %, y a los 60 días ese premio queda en la hucha. Sin administradores. Debajo del nivel 15 el puesto se ve pero no suma.

Sin Rust y sin pruebas de conocimiento cero. Sin servidor y sin tienda de aplicaciones. El mensaje privado por Nostr está oculto: no hay cifrado NIP-17/44.

El detalle cerrado, el mapa y lo que falta están en `HANDOFF.md`. Hardhat 526 en verde. Foundry 94 en verde con `FOUNDRY_PROFILE=ci --fuzz-runs 64`. El mismo bytecode en Forge y en Hardhat (Paris, sin CBOR): Credit 23520 bytes, 1056 libres de 24576, sha256 `fd1cbdb227b93cdb`; Reserva 10307, 14269 libres, sha256 `86d9936bc2958316`; FamaCaja 7724, sha256 `3baf1e2ed97c0e71`; Alta 4103, sha256 `44a61a5ee58c7806`; Ranking 8688, sha256 `7939e2c8f650f58e`; Apk 789. El harness mide 24533, 43 libres, sha256 `73717e6aeb74b34c`.

## Probar

Node 22.

```bash
npm ci --ignore-scripts
npm test
forge test --fuzz-runs 256
npm run typecheck
npm run lint
npm run format:check
```

`npm run typecheck` revisa los 17 idiomas y rechaza servicios que esta app ya no usa. Foundry necesita `lib/forge-std` (no está en git).

## Abierto

- Bajo: una segunda cuenta puede nombrar a la primera como invitadora y pagarle 10 LUSD de sus 15. Cuesta los otros 5 LUSD del alta más el interés del nivel 1. No es ganancia.
- Bajo: algunos tests de dinero todavía leen texto. La lista está en `AUDITORIA.md`.
- Alto, aceptado: `npm audit` deja 33 avisos (5 bajos, 27 moderados, 1 alto, 0 críticos) con `pbkdf2` en 3.1.7. El alto es `image-size@1.2.1` (`expo` → `@expo/metro` → `metro@0.83.3`). La 2.0.3 rompe `metro/src/Assets.js:173` porque recibe una ruta.
- Medio: el cifrado NIP-17/44 no está implementado.
- La tabla de la app muestra el tope del bote con el 0,5 % del excedente; el tope real lo pone la hucha, que la app todavía no lee de la cadena.

## Pendiente antes de dinero real

Auditoría externa de los contratos. En Arbitrum One el fundador (admin 0) tiene que ser un contrato. Si responde como Safe, el umbral es al menos 2 y hay al menos 3 firmantes. El despliegue no sigue sin `CONFIRM_FOUNDER_WALLET=yes`.

El 25 % de la hucha baja el colchón del fondo: a nivel 15 el acumulado pasa de ~0,99× a ~0,74× el préstamo medio. El bote está taponado por la hucha y por el 0,5 % del excedente sobre el 20 %, así que no se come el capital, pero conviene mirarlo con los números del despliegue.

## Pendiente cuando Jose lo ordene

Nada de esto se ha hecho. El orden es: 1) compilar el APK y calcular su SHA-256, 2) desplegar en Arbitrum One (Credit, FamaCaja, Reserva, Alta y Ranking) y escribir las direcciones en `constants/deployedAddresses.ts`, 3) publicar la huella del certificado y el hash en `QuatriviumApk`, 4) IPFS, 5) ENS.

La clave que estuvo en el historial (commits `10553d4` y `dc40f15`, archivo `.env.worker.example`) ya fue revocada. El valor no se copia.

## Pendiente de despliegue

Los contratos no están desplegados. En `constants/deployedAddresses.ts` las direcciones de Credit, Reserva, fama, alta y ranking siguen vacías. La app lee la del ranking de `EXPO_PUBLIC_RANKING_ADDRESS_MAINNET` o de esa constante; mientras esté vacía, la tabla muestra el cálculo y avisa de que nadie cobra.

La dirección de fundador tiene que ser una billetera de varias firmas o una billetera física con respaldo. Si esa llave se pierde, nadie publica hashes ni cobra la parte del fundador. El despliegue lo avisa y no sigue sin `CONFIRM_FOUNDER_WALLET=yes`.

La app compara la huella del certificado con el que está firmada contra el publicado en `QuatriviumApk`. Esa lectura nativa se prueba al compilar el APK. Mientras tanto, cualquier persona puede comparar a mano el hash del archivo descargado con el registro de la red. Si el registro está vacío o la lectura falla, la app dice «versión no verificada».
