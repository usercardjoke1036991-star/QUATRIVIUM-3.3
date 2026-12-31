# QUATRIVIUM

App de microcrédito descentralizada en Arbitrum One (`chainId` 42161) con LUSD `0x93b346b6BC2548dA6A1E7d98E9a421B42541425b`. La paridad es 1:1. No hay oráculo de precio, ni servidor, ni configuración para el usuario. La billetera se crea en el teléfono. Los avisos son locales.

El alta son 15 LUSD en `QuatriviumOnboarding.payRegistration(sponsor)`. Con código: 10 al invitador, 2 al fondo de crédito, 1 al fundador, 1 de bienvenida al nuevo usuario y 1 al bote de Reserva. Sin código (dirección cero): 12 al fundador, 2 al fondo de crédito y 1 al bote de Reserva. Los 2 del fondo pasan por `payVerification`: el 5 % queda en el fondo de seguro, el 95 % en la liquidez y se sella la primera de 1 LUSD; de ese neto, una cuarta parte se aparta en la hucha de premios del ranking. El invitador debe ser el padre registrado en Credit y tener el alta pagada, o ser el fundador. El crédito es opcional: no hace falta pedir un préstamo para activarse.

El fundador cobra el 15 % del interés y el 1 LUSD del alta, repartidos en tres billeteras por turno fijo en `QuatriviumCollections` (vías: altas, interés, donaciones y Reserva; rotación 1 → 2 → 3 → 1). Las billeteras se cambian con 2 de 3 admins y 72 h. El pool no se puede retirar. Tres admins votan 2 de 3, con 72 h de espera y sin caducidad. La pausa de préstamos nuevos usa esa misma votación, se levanta sola a los 7 días y no puede repetirse hasta pasar otros 7 días. Pagos, liquidaciones y Reserva no se pausan.

Reserva: nivel 10 o más, bloqueo de 30 días, tope del 12 % anual pagado del bote, capital siempre devuelto. El fondo de seguro es el 5 % de lo que entra al pool y cubre la deuda de un impago. Si no alcanza, esa pérdida baja la liquidez del pool. La liquidación espera 30 días de mora más la caída que muestra el feed del sequencer y 1 h después de que vuelve. El liquidador no pone el principal: cobra el 5 % de lo cubierto, con tope en lo que quede del fondo de seguro, y el principal castigado sigue como deuda. Para cobrar unilevel, fama o racha hay que tener el alta y el L1 pagados (`isCommissionReady`). El día de racha lo suma un invitado directo al pagar el alta con código. El canje de fama de red es a 500 por LUSD; la fama de donar o aportar no se canjea y el fundador no cobra fama de red.

Clasificación (`QuatriviumRanking`): cuatro tablas de cuatrocientos puestos, repartidos en cuatro divisiones de cien (I a IV), de las cuales puntúan Referidos, Préstamos, Racha y Nivel. La métrica solo ordena y abre las marcas de la división del puesto (la base de la división I y ×2 por cada división hacia abajo); los puntos salen del puesto (401 − puesto) y cada umbral alcanzado multiplica los de esa tabla (+0,25 · +0,25 · +0,5 · +0,5 · +0,5, hasta ×3). La tabla General es la suma de las cuatro. Solo cobra desde el nivel 15 y sin mora. El bote del mes es el 0,5 % de la caja libre por encima del 20 %, con tope en la hucha de premios (el 25 % del neto que entra al fondo, tanto del alta como del interés). Se reclama con un botón: a los 30 días de cerrar el mes otro puede cobrarlo y se queda el 10 %, y a los 60 días ese premio queda en la hucha. Sin administradores. Debajo del nivel 15 el puesto se ve pero no suma.

Sin Rust y sin pruebas de conocimiento cero. Sin servidor y sin tienda de aplicaciones. El mensaje privado por Nostr está oculto: no hay cifrado NIP-17/44.

El detalle cerrado, el mapa y lo que falta están en `HANDOFF.md`. Hardhat 535 en verde (incluye el candado app↔contratos que valida cada método, cadena y campo de `Result` contra la ABI). Foundry 94 en verde con `FOUNDRY_PROFILE=ci --fuzz-runs 64`. Mismo bytecode en Forge y en Hardhat (Paris, sin CBOR): Credit 23.894 bytes, 682 libres de 24.576; Collections 3.093; Reserve 10.547; Onboarding 4.358; Fame 7.506; Ranking 8.975; Releases 790; harness 24.187, 389 libres.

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

`npm run typecheck` revisa los 17 idiomas y rechaza servicios que esta app ya no usa. Foundry necesita `lib/forge-std`, que está versionado en este repositorio.

## Abierto

- Bajo: una segunda cuenta puede nombrar a la primera como invitadora y pagarle 10 LUSD de sus 15. Cuesta los otros 5 LUSD del alta más el interés del nivel 1. No es ganancia.
- Bajo: algunos tests de dinero todavía leen texto en vez de ejecutar el contrato.
- Alto, aceptado: `image-size` sigue en la versión que trae Metro (la 2.0.3 rompe el empaquetado de Android). `npm audit` se vuelve a medir antes de citarlo.
- Medio: el cifrado NIP-17/44 no está implementado.
- La tabla de la app muestra el tope del bote con el 0,5 % del excedente; el tope real lo pone la hucha, que la app todavía no lee de la cadena.

## Pendiente antes de dinero real

Auditoría externa de los contratos. La billetera del fundador (admin 0) tiene que ser una billetera normal, sin código, con respaldo; el despliegue lo exige con `CONFIRM_FOUNDER_WALLET=yes`.

El 25 % de la hucha baja el colchón del fondo: a nivel 15 el acumulado pasa de ~0,99× a ~0,74× el préstamo medio. El bote está taponado por la hucha y por el 0,5 % del excedente sobre el 20 %, así que no se come el capital, pero conviene mirarlo con los números del despliegue.

## Pendiente cuando Jose lo ordene

Nada de esto se ha hecho. El orden es: 1) compilar el APK y calcular su SHA-256, 2) desplegar en Arbitrum One (Fame, Collections, Credit, Reserve, Onboarding, Ranking y Releases) y escribir las direcciones en `constants/deployedAddresses.ts`, 3) publicar la huella del certificado y el hash en `QuatriviumReleases`, 4) IPFS, 5) ENS.

La clave que estuvo en el historial (commits `10553d4` y `dc40f15`, archivo `.env.worker.example`) ya fue revocada. El valor no se copia.

## Pendiente de despliegue

Los contratos no están desplegados. En `constants/deployedAddresses.ts` las direcciones de Credit, Collections, Reserva, Fame, Onboarding, Ranking y Releases siguen vacías. La app lee la del ranking de `EXPO_PUBLIC_RANKING_ADDRESS_MAINNET` o de esa constante; mientras esté vacía, la tabla muestra el cálculo y avisa de que nadie cobra.

Si la llave del fundador se pierde, nadie publica hashes ni cobra su parte. El despliegue lo avisa y no sigue sin `CONFIRM_FOUNDER_WALLET=yes`.

La app compara la huella del certificado con el que está firmada contra el publicado en `QuatriviumReleases`. Esa lectura nativa se prueba al compilar el APK. Mientras tanto, cualquier persona puede comparar a mano el hash del archivo descargado con el registro de la red. Si el registro está vacío o la lectura falla, la app dice «versión no verificable / no verificada».
