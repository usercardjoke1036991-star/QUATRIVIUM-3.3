# QUATRIVIUM

App de microcrédito descentralizada en Arbitrum One (`chainId` 42161) con LUSD `0x93b346b6BC2548dA6A1E7d98E9a421B42541425b`. La paridad es 1:1. No hay oráculo de precio, ni servidor, ni configuración para el usuario. La billetera se crea en el teléfono. Los avisos son locales.

El alta son 15 LUSD en `QuatriviumAlta.pagarRegistro(invitador)`. Con código: 10 al invitador, 2 al fondo de crédito, 1 al fundador, 1 de bienvenida al nuevo usuario y 1 al bote de Reserva. Sin código (dirección cero): 12 al fundador, 2 al fondo de crédito y 1 al bote de Reserva. Los 2 del fondo pasan por `pagarVerificacion`: el 5 % queda en el fondo de seguro, el 95 % en la liquidez y se sella la primera de 1 LUSD. El invitador debe ser el padre registrado en Credit y tener el alta pagada, o ser el fundador. El crédito es opcional: no hace falta pedir un préstamo para activarse. El fundador cobra el 15 % del interés en la misma transacción. El pool no se puede retirar. Tres admins votan 2 de 3, con 72 h de espera y sin caducidad. La pausa de préstamos nuevos usa esa misma votación, se levanta sola a los 7 días y no puede repetirse hasta pasar otros 7 días. Pagos, liquidaciones y Reserva no se pausan.

Reserva: nivel 10 o más, bloqueo de 30 días, tope del 12 % anual pagado del bote, capital siempre devuelto. El fondo de seguro es el 5 % de lo que entra al pool y cubre la deuda de un impago. Si no alcanza, esa pérdida baja la liquidez del pool. La liquidación espera 48 h más la caída que muestra el feed del sequencer y 1 h después de que vuelve. El liquidador no pone el principal. Para cobrar unilevel, fama o racha hay que tener el alta y el L1 pagados.

Sin Rust y sin pruebas de conocimiento cero. Sin servidor y sin tienda de aplicaciones. El mensaje privado por Nostr está oculto: no hay cifrado NIP-17/44.

El detalle cerrado, el mapa y lo que falta están en `HANDOFF.md`. Hardhat 523 en verde, Foundry 96 en verde (`FOUNDRY_PROFILE=ci`, invariantes 256 corridas, 204800 llamadas, 0 reversiones). Credit y Reserva salen iguales en Forge y en Hardhat (Paris, sin CBOR): Credit 23151 bytes, 1425 libres de 24576, sha256 `1aa9f9293a331b7b`. Reserva 10114 bytes, 14462 libres, sha256 `d05b0fb2254ec6b5`. Alta 3717 bytes. El harness mide 24356, sha256 `fe7f12b6b9c80ef7`. Un pago de 40 generaciones usó 1252242 de gas.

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

## Pendiente antes de dinero real

Auditoría externa de los contratos. En Arbitrum One el fundador (admin 0) tiene que ser un contrato. Si responde como Safe, el umbral es al menos 2 y hay al menos 3 firmantes. El despliegue no sigue sin `CONFIRM_FOUNDER_WALLET=yes`.

## Pendiente cuando Jose lo ordene

Nada de esto se ha hecho. El orden es: 1) compilar el APK y calcular su SHA-256, 2) desplegar en Arbitrum One y escribir las direcciones en `constants/deployedAddresses.ts`, 3) publicar la huella del certificado y el hash en `QuatriviumApk`, 4) IPFS, 5) ENS.

La clave que estuvo en el historial (commits `10553d4` y `dc40f15`, archivo `.env.worker.example`) ya fue revocada. El valor no se copia.

## Pendiente de despliegue

Los contratos no están desplegados. En `constants/deployedAddresses.ts` las direcciones de Credit, Reserva, fama y alta siguen vacías.

La dirección de fundador tiene que ser una billetera de varias firmas o una billetera física con respaldo. Si esa llave se pierde, nadie publica hashes ni cobra la parte del fundador. El despliegue lo avisa y no sigue sin `CONFIRM_FOUNDER_WALLET=yes`.

La app compara la huella del certificado con el que está firmada contra la publicada en `QuatriviumApk`. Esa lectura nativa se prueba al compilar el APK. Mientras tanto, cualquier persona puede comparar a mano el hash del archivo descargado con el registro de la red. Si el registro está vacío o la lectura falla, la app dice «versión no verificada».
