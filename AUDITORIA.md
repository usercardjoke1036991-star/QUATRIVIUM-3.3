# Auditoría de QUATRIVIUM

## Séptima pasada (2026-12-28): solicitudes por nivel, espera de 24 h y repetidor del 1000 cada 5 pagos

Cambio pedido por Jose después de varios análisis de sostenibilidad: subir de nivel ya no pide un
préstamo más por cada nivel desde el 10. El nivel pide 5 solicitudes puntuales del 1 al 500 y 3 del
501 al 1000. La espera entre préstamos pasa de 48 h a 24 h en todos los niveles, y el hito del nivel
1000 (20.000 LUSD) se repite cada 5 pagos puntuales en vez de cada 100.

### App
- `constants/loanTiers.ts`: `requiredCountForLevel` devuelve 5 hasta el nivel 500 y 3 desde el 501;
  `requiredCountForLiveLevel` delega en esa tabla; `MAX_LEVEL_BONUS_EVERY = 5`; la fila del nivel 1
  del catálogo base pasa de 3 a 5 solicitudes. Se quita `USD100_LEVEL`, que ya no se usaba.
- `utils/creditCooldown.ts`: `PRESTAMO_COOLDOWN_SECS = 24 * 60 * 60`.
- `utils/txErrors.ts` y los 17 idiomas: la clave `errCooldown48h` pasa a `errCooldown24h` («Espere
  24 horas…»); `bonusCatalogLead`, `bonusMaxCycle` y la última línea de `guideBonusesBody` hablan de
  5 pagos puntuales. 855 claves, `check-i18n` en verde.
- `i18n/legalCopy.ts`: la frase de los Términos que pedía 48 horas entre préstamos dice 24 horas en
  las 17 lenguas. El resto del texto legal no se tocó.
- `utils/loanPaidMark.ts`: el comentario de la marca de pago cerrado dice 24 h.

### Contrato
- `contracts/QuatriviumCredit.sol`: `COOLDOWN_PRESTAMO = 24 hours` y el mensaje «cooldown 24h»;
  constantes `SOLICITUDES_NIVEL = 5`, `SOLICITUDES_NIVEL_ALTO = 3`,
  `NIVEL_CAMBIO_SOLICITUDES = 500`, `MAX_NIVEL_REPETIR = 5` y `HITO_MAX_PASO = 100`. En
  `_subirNivelSiATiempo`, las solicitudes que pide el nivel son 5 o 3 según el tramo y, en el nivel
  máximo, `hitoCobrado` vuelve a 900 cada 5 pagos puntuales (`% MAX_NIVEL_REPETIR`), no cada 100.
  Se corrigieron dos comentarios que hablaban de 48 h donde ya no las hay.
- `contracts/LoanLadder.sol` y `contracts/QuatriviumLeveling.sol`: `requiredCount` con el mismo 5/3;
  `L1000_BONO_CADA = 5`.
- Siguen intactos el alta, las tasas, el plazo y el monto de cada nivel y el reparto del interés: lo
  único que cambia es cuántos préstamos pide cada nivel, cuánto se espera entre uno y otro y cada
  cuántos pagos se repite el hito del 1000.
- Bytecode (Forge y Hardhat, Paris, sin CBOR): Credit 23520 bytes, 1056 libres de 24576, sha256
  `fd1cbdb227b93cdb`; Ranking 8688, sha256 `7939e2c8f650f58e`; harness 24533, 43 libres, sha256
  `73717e6aeb74b34c`.

### Verificación (sin APK y sin desplegar)
- `check-i18n` verde (855 claves), `tsc --noEmit` limpio, `eslint` sin avisos, `prettier` limpio.
- Hardhat: 526 pruebas en verde.
- Forge (`FOUNDRY_PROFILE=ci --fuzz-runs 64`): 94 pruebas en verde.
- Pruebas retocadas: `test/levelProgress.test.js` (5 y 3, repetidor de 5), `test/loanLevels.test.js`
  (los niveles de la tabla piden 5 o 3), `test/hardening.test.js` (cinco pagos para subir del nivel
  1), `test/cyber-hardening.test.js`, `test/morosity.test.js`, `test/origination-cupo.test.js`,
  `test/liquidation.test.js` y `forge-test/QuatriviumTanda2.t.sol` (espera de 24 h).

### Lo que hay que tener presente
- El nivel 1 pide 5 pagos puntuales de 1 LUSD (con su interés del 100 %): el usuario devuelve 5 veces
  1 LUSD antes de pedir el segundo nivel. No hay dos préstamos a la vez: `montoActivo == 0` en
  `_pedir` y cada pago entero suma una solicitud.
- Los Términos dicen todavía que el crédito «podrá cerrarse como impagado» 48 horas después del
  vencimiento. El contrato espera 30 días (`GRACIA_MORA`). Queda anotado para corregir el texto
  cuando Jose lo decida; no se tocó en esta pasada.
- La maqueta vieja de la escalera y las capturas siguen con las reglas anteriores; se rehacen cuando
  se pida.

## Sexta pasada (2026-12-27): la clasificación pasa a cuatro divisiones de cien puestos

Cambio de diseño pedido por Jose: cada una de las siete clasificaciones pasa de cien a
cuatrocientos puestos, repartidos en cuatro divisiones de cien (I: 1–100, II: 101–200,
III: 201–300, IV: 301–400). Siguen pagando solo las cuatro tablas de puntos (Referidos,
Préstamos, Racha y Nivel) y todo sale del mismo premio del mes.

### App
- `utils/rankingPoints.ts`: `RANKING_TABLE_SIZE = 400`, `RANKING_DIVISION_SIZE = 100`,
  `RANKING_DIVISIONS = 4`; `divisionOfPlace`, `divisionRoman` y `divisionThresholds`. Los puntos
  son (401 − puesto) × multiplicador y el multiplicador usa la escalera de la división del puesto:
  la división I lleva la base de la tabla y cada división hacia abajo la duplica.
- `constants/divisions.ts` y `components/DivisionFrame.tsx` (nuevos): los cuatro marcos de división
  (oro, plata, bronce y hierro) con el número de puesto dentro y sin foto.
- `components/FameLeaderboard.tsx`: la lista «Sus resultados» (siete filas en columna) muestra la
  cantidad y el puesto de la billetera y además elige la tabla; se van las fichas horizontales. Las
  filas no llevan foto: marco de división con el puesto y marco de nivel con la gema al lado. Los
  tres primeros de cada tabla llevan los marcos I, II y III de la última piedra
  (`rankGalleryRow('master')`). Se borraron `PodiumFrame.tsx`, `constants/podium.ts` y los
  ayudantes de podio de `utils/fameRankings.ts`; el lead de la ventana ya no se repite dentro.
- Textos en los 17 idiomas: `fameNoPlace` («Fuera de los cuatrocientos primeros») y `fameBoardLead`
  (cuatrocientos puestos en cuatro divisiones) reescritos; claves nuevas `fameDivision` y
  `fameMyPlace`. 855 claves, `check-i18n` en verde.

### Contrato
- `contracts/QuatriviumRanking.sol` (8.688 bytes): `TAMANO = 400`, `DIVISION = 100`,
  `DIVISIONES = 4`; `divisionDe(puesto)`; `umbralBase(tabla, escalon)` y
  `umbral(tabla, division, escalon)` (la base duplicada por cada división hacia abajo);
  `multiplicadorBp(tabla, division, metrica)`; `puntosDe` usa la división de su puesto. La fila no
  guarda el valor aparte: el valor del puesto es la mejor métrica de `_metrica`. Se añade `_largo`
  (huecos llenos de cada tabla) para que los bucles solo recorran lo ocupado.

### Verificación (sin APK y sin desplegar)
- `check-i18n` verde (855 claves), `tsc --noEmit` limpio, `eslint` sin avisos, `prettier` limpio.
- Hardhat: 526 pruebas en verde.
- Forge: 94 pruebas en verde.
- Gas de `entrar()`: 405.706 la primera vez, 200.557 la segunda y 122.123 al repetir. Antes de
  `_largo` eran 3.553.702 · 1.264.406 · 4.138.861. El peor caso (tabla llena y entrada arriba del
  todo) recorre 400 huecos.

### Lo que hay que tener presente
- El reparto del premio del mes no cambia de fórmula: sigue siendo proporcional a los puntos. Lo
  que cambia es que la división I suma de 301 a 400 de base y tiene la escalera más fácil, así que
  cobra más que la división IV desde el mismo premio.
- La maqueta vieja `docs/capturas-propuestas/18-clasificacion-nivel-15.svg` sigue con cien puestos.

## Quinta pasada (2026-12-26): clasificación con puntos, hucha de premios y 500 de fama

Se implementó el modelo acordado de clasificación y los dos arreglos de sostenibilidad, sin desplegar.

### App
- `utils/rankingPoints.ts` (nuevo): cuatro tablas de 100 puestos (Referidos, Préstamos, Racha y Nivel), escaleras de umbrales acumulados (5/25/100/400/1.000 · 100/500/2.000/10.000/50.000 · 7/30/100/200/365 · 15/30/60/100/200), tramos aditivos (+0,25 · +0,25 · +0,5 · +0,5 · +0,5), puntos = (101 − puesto) × multiplicador, bote = mínimo entre el 0,5 % del excedente sobre el 20 % y la hucha, y reparto proporcional a los puntos.
- `utils/fameRankings.ts`: la tabla General deja de ser un índice normalizado; ahora es la suma de puntos (`points`). Fama y Bonos quedan como vitrina. La tabla Préstamos ordena por LUSD pagado.
- `components/FameLeaderboard.tsx`: sin divisiones; una lista de cien puestos por tabla, multiplicador y puntos visibles, tope del bote del mes, botón de reclamar (solo con el contrato publicado) y aviso de que el premio no se paga hasta el despliegue. `utils/rankingDivisions.ts` se eliminó.
- `constants/ranks.ts` + `components/RankLadder.tsx`: la etiqueta de rango usa el tono claro en tema oscuro (antes el tono oscuro quedaba ilegible).
- `components/icons.tsx`: el logo de LUSD pasa a ser el escudo oficial (celeste y violeta con la ese blanca) en lugar de un círculo azul con una ele.
- `constants/fama.ts`: 500 de fama de red por 1 LUSD (antes 250).
- Textos en los 17 idiomas: 9 claves nuevas y 8 reescritas, incluidas las de «Cómo funciona» (`guideRanksBody`, `guideRanksEarn`, `jobCycle6`), con lenguaje de cliente y sin jerga interna. 858 claves, `check-i18n` en verde.

### Contrato
- `contracts/QuatriviumRanking.sol` (nuevo, 8.367 bytes): mantiene las cuatro tablas de 100 puestos con inserción acotada, guarda la mejor métrica de cada persona (nunca baja), calcula `puntosDe(address)`, fija bote y puntos del mes al cerrarlo, paga al ganador y deja que otro cobre por él a los 30 días con el 10 % de comisión; a los 60 días del cierre el premio deja de existir y queda en la hucha. Sin administradores y sin tocar el capital del fondo.
- `contracts/QuatriviumCredit.sol`: `ranking` inmutable en el constructor, `huchaPremios` (25 % del neto que entra al fondo, tanto del alta como del interés), `pagarHucha` solo para el contrato de la clasificación, y `referidosDirectos` y `pagadoTotal` como métricas de las tablas. Tamaño 23.515 bytes (1.061 libres); el harness de pruebas queda en 24.528.
- `contracts/QuatriviumFamaCaja.sol`: el canje pasa a 500 por LUSD y el fundador ya no cobra 100 de fama de red por cada primer pago (cobra el 15 % en dinero).

### Verificación (sin APK y sin desplegar)
- `npm run typecheck` verde, `eslint` sin avisos, `prettier --check` limpio.
- Hardhat: 525 pruebas en verde (6 nuevas en `test/ranking.test.js`).
- Forge: 94 pruebas en verde.
- Tamaños: Credit 23.515 · FamaCaja 7.724 · Alta 4.103 · Reserva 10.307 · Ranking 8.367 · Apk 789.

### Lo que hay que tener presente
- El 25 % de la hucha reduce el colchón del fondo: a nivel 15 el acumulado pasa de ~0,99× a ~0,74× el préstamo medio. Sigue siendo sustentable porque el bote mensual está taponado por la hucha y por el 0,5 % del excedente sobre el 20 %, pero conviene mirarlo con los números del despliegue.
- El premio no se paga hasta desplegar el contrato de clasificación; la app lo dice en la propia tabla (`fameRankPending`).
- `QuatriviumLeveling` (no desplegado) sigue siendo la calculadora vieja de divisiones: la reemplaza `QuatriviumRanking`.

### Pendiente
- Redesplegar con `QuatriviumRanking` y rellenar `DEPLOYED_MAINNET.ranking` (la app lee `EXPO_PUBLIC_RANKING_ADDRESS_MAINNET` o esa dirección).
- Leer la hucha real en la app para que el tope del bote mostrado sea el de la cadena.

## Auditoría independiente

Esta revisión la hicieron herramientas de IA en el IDE (lectura del código, Hardhat, Foundry, Slither y `npm audit`). No la hizo una firma de auditoría. No sustituye una auditoría externa antes de usar dinero real.

Nota de la edición soberana: el informe se escribió sobre el alta de 4 LUSD con padrino apartado. El alta vigente es de 15 LUSD en `QuatriviumAlta.pagarRegistro(invitador)` (10 al invitador, 2 al fondo de crédito, 1 al fundador, 1 de bienvenida y 1 a Reserva con código; 12 al fundador, 2 al fondo y 1 a Reserva sin código). `soltarPadrino`, `vencerPadrinoAlPool`, `padrinoApartado` y el pago LUSD de activación en el primer L1 ya no existen; el primer L1 paga la comisión normal de generación 1. Las referencias a esos símbolos y a los 4 LUSD son históricas.

| ID | Severidad | Hallazgo | Commit | Test |
| --- | --- | --- | --- | --- |
| R18-1 a R18-6 | reconfirmado | Seis casos del candado que siguen dando el resultado seguro desde `32164f6` | `32164f6` | `test/app-lock-kdf.test.js` |
| A1 | alta | Crear cuenta nueva ya no borra una billetera que existe y no abre | `9e6525c` | `resolveFreshAccount` en `test/app-lock-kdf.test.js` |
| A2 | baja | Si la lectura de la contraseña falla, `checkPassword` devuelve store-unknown | `9e6525c` | `returns store-unknown from checkPassword` |
| A3 | baja | En demo, el respaldo de la contraseña se lee y no se mueve | `9e6525c` | lectura de respaldo en `test/app-lock-kdf.test.js` |
| A4 | baja | En demo, la foto del alta ve el respaldo de la billetera | `9e6525c` | `readSignupPhoto` |
| A5 | media | Una escritura tardía restaura la contraseña anterior | `9e6525c` | `still clears a late password write` |
| A6 | baja | Crear desde la pantalla de fallo guarda usuario e invitación | `9e6525c` | `finishFreshAccount` |
| NEW-A | alta | «Crear nueva» sobre una billetera que no abre | `9e6525c` | `does not offer a new account when a sealed wallet will not open` |
| NEW-B | baja | `checkPassword` lanzaba sin captura | `9e6525c` | `returns store-unknown from checkPassword when the password read throws` |
| NEW-E | baja | Reintento tras una escritura tardía | `9e6525c` | `lets the same session retry after a late password write is cleared` |
| B1 | alta | La entrada rechaza una cuenta con código | `9e6525c` | `forge-test/QuatriviumEip7702.t.sol` |
| B2 | alta | La entrada rechaza una llamada indirecta | `9e6525c` | `test_contrato_distinto_origen_revierte_en_registro` |
| B3 | media | La salida de `pagarPrestamo` acepta una cuenta delegada | `9e6525c` | `test_salida_pagar_prestamo_delegada` |
| B4 | media | La salida de `desbloquear` acepta una cuenta delegada | `9e6525c` | `test_salida_desbloquear_delegada_devuelve_capital` |
| B5 | media | La verificación no usa `tx.origin`; `cargoDe` vuelve a cero | `9e6525c` | `test/alta-registro.test.js` |
| G1 | media | Una lectura fallida no borra la contraseña legítima | `061bfb2` | `does not wipe the old password` |
| G2 | baja | Una escritura que no vuelve se suelta a los 15 s | `061bfb2` | `stops blocking the session` |
| G3 | baja | El alta desde el fallo no fija un invitador vacío | `061bfb2` | `does not freeze an empty inviter` |
| G4 | baja | Slither compila con `npm run compile` | `061bfb2` | `.github/workflows/ci.yml` |
| G5 | baja | El recorte del fee no usa retroceso, y se fue el cobro muerto | `061bfb2` | `test/funds-confirm-gate.test.js` |
| H1 | baja | Una contraseña ya revertida no reaparece con la escritura tardía | `019236b` | `does not bring back a password` |
| H2 | baja | Si la lectura previa falla, no queda copia ni token nuevos | `019236b` | `keeps the previous password copy` |
| I1 | baja | Una nota intermedia impide que la escritura tardía devuelva el registro viejo | `375d24b` | `keeps a migrated password when a late write lands after the migration` |
| J1 | baja | Si la relectura falla, la escritura tardía no deja una contraseña ya revertida ni un alta vacía | `79aaa6e` | `does not keep a reverted late password when the cleanup cannot re-read` |
| K1 | baja-media | La limpieza espera una vez la puerta de la escritura en curso antes de releer, si todavía no pasó esa espera | `77d8196` | `keeps a fresh password saved while a late cleanup cannot re-read` |
| L1 | baja | La exclusión mutua de la clave cubre la limpieza que ya pasó la espera, la relectura que devuelve el valor viejo y dos cambios a la vez. La captura de generación y secuencia se corrigió en M1 | `0def53b` | `keeps the newer password when it starts after the cleanup passed its wait` |
| M1 | media | Una escritura lenta no restaura la contraseña anterior si otra se confirmó mientras esperaba el turno | `1a55c0b` | `keeps a password committed while a slower change waited for the key` |
| M2 | baja | El llavero lento, el almacén desconocido y un guardado fallido muestran su texto, y una contraseña débil sigue en el aviso de validación. El fallo anterior se demostró con la lógica vieja de passwordFail trasplantada, porque `utils/lockErrors.ts` no existía en `0def53b` | `1a55c0b` | `names a slow keychain, an unknown store and a failed save, and keeps a weak password weak` |
| N1 | baja | En Ajustes, `passwordFailText` (`utils/lockErrors.ts:21`, usado por `LockSettings`) muestra `lockPasswordLocked`. Al restaurar con la frase, `restoreFailText` (`utils/lockErrors.ts:35-36`, usado en `components/AppLockGate.tsx:1019`) muestra `emailExpired`, corregido por O1 en `9ac28b2`. Las fuentes siguen siendo `appLock.ts:1758` (token local vencido) y `appLock.ts:1808` (sin sesión y token inválido) | `8246cf6` | `names a slow keychain, an unknown store and a failed save, and keeps a weak password weak` |
| N2 | baja | El drenaje de tests espera todas las limpiezas armadas, también la que empezó antes de otra más corta | `8246cf6` | `waits for every armed password cleanup before the drain returns` |
| O1 | baja | Al restaurar, una contraseña cerrada dice que la solicitud local caducó. En ajustes sigue el texto de bloqueo. El fallo previo demostrado con los archivos commiteados es `test/lock-errors.test.js:32`, caso `cerrada`: sobre `8246cf6`, `lockStoreFailureText('password-locked')` devolvía el texto de bloqueo en vez de null. El caso `restaurar` sobre `8246cf6` da TypeError porque `restoreFailText` no existía, y su fallo por comportamiento solo se mostró copiando localmente la cascada vieja | `9ac28b2` | `says a locked password expired when restoring` |

NEW-A, NEW-B y NEW-E son los de la ronda de la app. B1 a B5 son la entrada y la salida EIP-7702. Los casos R18-1 a R18-6 no tienen otra ficha en este árbol: quedaron reconfirmados.

M-HANG queda aceptado. Si el almacenamiento del dueño del turno se cuelga, los demás cambios de contraseña reciben `keychain-timeout` hasta que termine.

Riesgo aceptado solo de tests: `app-lock-kdf` usa ventanas de reloj absolutas y, en una máquina saturada (por ejemplo dos suites en paralelo), puede dar timeouts sueltos; en solitario da 135/135. Los tests usan `Date.now()`, y si la máquina se suspende, un salto del reloj de pared puede dar timeouts sueltos que no son defectos del código.

## Medición de esta rama

Rama `main`. La medición de este apartado se actualizó el 26 de diciembre de 2026; el detalle de los últimos cambios está en «Quinta pasada», arriba.

`allowUnlimitedContractSize` está en `false`. El tamaño es el `deployedBytecode` del artifact de Hardhat, sin el hash de metadata (`bytecodeHash: none`, `appendCBOR: false`). Límite EIP-170: 24576.

| Pieza | Bytes | Libres |
| --- | --- | --- |
| QuatriviumCredit (Forge y Hardhat, mismo bytecode Paris, sha256 `fd1cbdb227b93cdb`) | 23520 | 1056 |
| QuatriviumReserva (Forge y Hardhat, mismo bytecode, sha256 `86d9936bc2958316`) | 10307 | 14269 |
| QuatriviumFamaCaja (sha256 `3baf1e2ed97c0e71`) | 7724 | 16852 |
| QuatriviumAlta (sha256 `44a61a5ee58c7806`) | 4103 | 20473 |
| QuatriviumRanking (sha256 `7939e2c8f650f58e`) | 8688 | 15888 |
| QuatriviumCreditHarness (sha256 `73717e6aeb74b34c`) | 24533 | 43 |

Un pago de 40 generaciones sigue por debajo de 3 000 000 de gas (el test lo imprime y lo exige). Foundry con `FOUNDRY_PROFILE=ci --fuzz-runs 64`: 94 pruebas en verde, 0 fallos. Los invariantes corrieron 256 veces, 204800 llamadas y 0 reversiones. Hardhat: 525 pruebas en verde, 0 fallos.

Slither 0.11.6 sobre el bytecode Paris de esta rama: 25 resultados, 0 altos, 0 medios, 15 bajos, 10 optimizaciones. Los medios que no eran un fallo llevan `slither-disable-next-line` con el motivo en la misma línea. Los 15 bajos, uno por uno:

1. `missing-zero-check` en `QuatriviumReserva.constructor`, `famaCaja`. Aceptado. Token, fundador, credit y alta ya revierten si son cero. La caja de fama puede ir vacía en el deploy. No se toca Reserva.
2. `missing-zero-check` en `QuatriviumFamaLib.altaRegistrada`, el usuario. Aceptado. Es una lectura: si el usuario es cero, `registroHecho` no está y la función devuelve false. No escribe.
3. `missing-zero-check` en `QuatriviumCredit.obtenerRedReputacion`, el usuario. Aceptado. Es `view`. Un usuario cero solo lee fama vacía y no mueve fondos.
4. `calls-loop` en `acreditarFamaRed`, la llamada a `dispersionCongelada`. Aceptado. El bucle corta a las 40 generaciones y solo lo llama Credit.
5. `calls-loop` en `acreditarFamaRed`, la llamada a `redGenealogica`. Aceptado. La misma cota de 40. Solo sigue al padre.
6. `reentrancy-benign` en `QuatriviumCredit._pagarComo`. Aceptado. `pagarPrestamo` ya lleva `nonReentrant`. Lo que se escribe después limpia el préstamo ya cobrado. No se reordena el pago.
7. `reentrancy-benign` en `QuatriviumAlta.vencerPadrinoAlPool`. Aceptado. La función es `nonReentrant` y el apartado pasa a cero antes de la llamada. `cargoDe` se borra al volver. No se toca Alta.
8. `reentrancy-events` en `QuatriviumFamaLib._avisarReserva`. Aceptado. `ReservaBoostFallido` sale después de la llamada y no mueve saldo.
9. `reentrancy-events` en `dispersarInteres`, la comisión y la reputación del padre. Aceptado. El evento registra el pago ya hecho.
10. `reentrancy-events` en `dispersarInteres`, `BonoActivacionPagado`. Aceptado. Cuenta el bono ya calculado y no cambia el token.
11. `reentrancy-events` en `dispersarInteres`, la comisión generacional y lo retenido al pool. Aceptado. El evento sigue al pago ya hecho.
12. `reentrancy-events` en `QuatriviumAlta.soltarPadrino`. Aceptado. El apartado ya está en cero antes de `ingresarAlPool`. El evento no mueve el LUSD. No se toca Alta.
13. `return-bomb` en `QuatriviumFamaLib._avisarReserva`. Aceptado. La llamada lleva tope de gas (180000) y no decodifica el retorno. Una bomba solo puede gastar ese estipendio.
14. `reentrancy-benign` en `QuatriviumAlta.pagarRegistro`, la escritura de `cargoDe` antes de `pagarVerificacion` (línea 65). Aceptado. `cargoDe` se fija y se limpia alrededor de esa llamada. No hay fondos en juego por esa reentrada. No se toca Alta.
15. `reentrancy-benign` en `QuatriviumAlta.pagarRegistro`, la limpieza de `cargoDe` al volver (línea 68). Aceptado. El mismo motivo: el cargo vuelve a cero y la reentrada no mueve un saldo distinto. No se toca Alta.

Ninguno de los 15 se marcó como arreglado: cambiarlos o reordenar el cobro movería Alta, Reserva o el pago. Los 10 de optimización (`constant` / `immutable`) no cambian el comportamiento.

`npm audit` del árbol completo: 33 avisos (5 bajos, 27 moderados, 1 alto, 0 críticos) después de fijar `pbkdf2` en 3.1.7. El alto que queda es `image-size` (0.6.3–2.0.2): la 2.0.3 rompe la lectura de PNG al exportar Android, así que no hay override. `tmp` quedó en 0.2.7. Expo, Metro, Hardhat y solc no subieron de versión mayor. `handlebars` de desarrollo está en 4.7.10, fuera del rango vulnerable.

### Dependencias (2026-12-25)

Endurecimiento con `overrides` sin subir de versión mayor a Expo, Metro ni Hardhat. `npm audit` de producción (`--omit=dev`) bajó de 21 avisos (6 altos, 1 crítico) a 9 (4 altos, 5 moderados, 0 críticos); el árbol completo bajó de 36 a 15 (4 altos, 10 moderados, 1 bajo, 0 críticos). Fijados: `ws` 8.23.4, `cross-spawn` 7.1.2, `node-forge` 1.4.5, `terser` 5.51.4, `semver` 5.7.3 / 6.3.2 / 7.8.6, `axios` 1.23.0, `cookie` 0.7.2, `serialize-javascript` 7.1.6, `minimatch` 11.0.23 y `glob` 14.0.9 en la cadena de Expo. Validado con `npx expo config`, `npx expo export --platform android` y `npx expo-doctor` (17/18; el único aviso es el filtro intencional de `assetExts` de `metro.config.js`, que quita pdf/html/yaml/yml/zip/db/psd; `sourceExts` no se tocó).

Quedan aceptados y documentados en `.trivyignore`: `tar` 7.5.22 de `@expo/cli` (el fix pide `tar` 8, solo ESM y Node 22; el CLI es CommonJS), `css-what`/`domutils` de `react-native-svg` (solo procesan CSS de `<style>` en SVG; la app usa SVG locales; `css-select` 7 es solo ESM) y `image-size` 1.2.1 de Metro (la 2.x no exporta la función que Metro llama). Todo eso es de empaquetado o de SVG local, no del runtime de la app ni de los contratos. `uuid` 7 de `xcode` sigue igual, a la espera de Expo 55. Gitleaks sin fugas (14 commits), `security:check` en verde y Slither sin altos ni medios.

### Candado

Una contraseña mal no borra la billetera. La espera crece: 30 s, 1 min, 5 min, 15 min, 1 h y después 24 h en cada fallo extra. `Date.now()` solo no la cumple. Con red, manda el timestamp del último bloque de Arbitrum si 2 de los RPC públicos coinciden con un margen de tres minutos; al fallar se guarda esa hora. Sin red, solo cuenta `performance.now()` con la app abierta y lo que queda se guarda en el llavero. El PIN se bloquea a los 10 fallos (`PIN_FAIL_LIMIT`) y no hay borrado. El secreto del teléfono no se lee para pintar el aviso: bastan las marcas guardadas (`deviceAuth` y la de reparación). En demo el aviso no sale. Si la protección se reintenta con éxito, se genera un secreto nuevo y se vuelve a sellar el PIN, porque los bytes viejos estuvieron sin candado. Si el usuario cancela la huella, el desbloqueo ya hecho sigue y la marca de reintento vuelve. Quien solo tiene contraseña también dispara ese reintento. Si no hay billetera ligada, el contador global no se mueve a `none`.

### 9000 vueltas

`PIN_PBKDF2_ROUNDS` es 9000. En un Android API 27, sjcl midió 5431,5 ms para 10001 vueltas de SHA-256 (nota de Joplin). 9000 quedan cerca de 4,9 s en ese JavaScript. 100000 vueltas en el mismo motor serían cerca de un minuto, no 2 a 5 s. No está medido en el teléfono de Jose. El registro guarda las vueltas para poder subirlas. El PIN se mezcla con un secreto de 32 bytes del llavero del teléfono.

### Recibos

Un recibo cuenta cuando 2 de los N RPC propios coinciden en hash, bloque y estado, no solo los dos primeros. Si no hay par que coincida, o uno está caído, el envío sigue pendiente. No se descarta el pendiente por un recibo suelto.

### Pendiente

- Decisión de Jose: entrada rechaza cuentas con código y llamadas indirectas (`msg.sender == tx.origin` y `code.length == 0`); salida libre en `pagarPrestamo` y `desbloquear`; verificación sin `tx.origin`. Credit mide 23132 bytes, 1444 libres de 24576. Antes de este cambio medía 23127.
- El enlace de SonarCloud lo cambia el dueño en el panel. El análisis del PR #1 está en el proyecto `usercardjoke1036991-star_Magno-copia`; en `034fdba` el quality gate pasó con 0 issues y 0 hotspots.
- `image-size` sigue alto. La versión parcheada 2.0.3 rompe la lectura de PNG en el paquete de Android, así que no hay override. Solo afecta a desarrollo y al empaquetado, no a los contratos. `tmp` quedó en 0.2.7.

Arbitrum One ya acepta EIP-7702 (ArbOS 40, según el blog de la fundación y la lista de autorizaciones de Arbiscan). Decisión de Jose: entrada rechaza cuentas con código y llamadas indirectas (`msg.sender == tx.origin` y `code.length == 0`); salida libre en `pagarPrestamo` y `desbloquear`; verificación sin `tx.origin`. Fuente: https://blog.arbitrum.foundation/the-smartest-wallet-you-already-own-is-on-arbitrum/ y https://eips.ethereum.org/EIPS/eip-7702.

Un PIN de 6 dígitos solo tiene 1 000 000 de combinaciones. La protección real es el almacén de hardware, cuando el teléfono lo tiene, y el bloqueo creciente tras cada fallo (30 s, 1 min, 5 min, 15 min, 1 h). El PIN puede tener de 6 a 12 dígitos. Si no hay hardware, la clave queda en el almacén del sistema y la app lo avisa.

Fecha de la revisión inicial: 10 de noviembre de 2026 (America/Caracas).

Fecha de la revisión de la última medición: 28 de noviembre de 2026, rama `cursor/paris-mora-safe-3d2a` sobre `9a9153c`. Medición de ahora: Hardhat 516 en verde, Foundry 94 en verde. Los 17 idiomas tienen 926 claves iguales. Credit 23151 bytes (1425 libres, sha256 `d07ea902a85e4b00`). Reserva 10114 bytes (sha256 `d05b0fb2254ec6b5`). El harness 24356 (sha256 `12015fb27b30b223`). Tres comentarios con UTF-8 doble no movieron esos hashes. El identificador de 32 hex que empieza por 54 y acaba en ec es público y sigue en el historial de `main`; no está en esta punta y no se reescribe aquí.

La clave del historial (commits `10553d4` y `dc40f15`, archivo `.env.worker.example`) ya fue revocada. No está en el árbol. El valor no se copia y la historia no se reescribe.

Sigue abierto: los dos hallazgos bajos del alta (S-01 y S-02), los tests que solo leen texto y cubren dinero (lista en la segunda auditoría), `image-size` (hace falta un SDK de Expo nuevo) y el cifrado NIP-17/44, que no se ha implementado. Ya no hay críticos: `handlebars` está en 4.7.10.

Antes de dinero real hace falta una auditoría externa y una billetera de fundador de varias firmas o física (`CONFIRM_FOUNDER_WALLET=yes`). Cuando Jose lo ordene, y nada de esto se ha hecho: compilar el APK y su SHA-256, desplegar en Arbitrum One y llenar `constants/deployedAddresses.ts`, publicar huella y hash en `QuatriviumApk`, IPFS y ENS.

## Cuarta pasada (2026-12-26): tope de tasa, canje, frase y tres cambios de contrato

Sin desplegar (orden del dueño: todavía no se despliega). Todo verificado en local.

### App

| Punto | Qué se hizo | Dónde |
| --- | --- | --- |
| A1 · Tope de tasa | La app pide el préstamo con `solicitarPrestamoConTope(token, nivel, tasa)` pasando **la misma tasa que muestra la tarjeta** (`max(tasa del nivel, curva)`). Se añadió `error TasaSubio()` al ABI y el texto `errRateChanged` en 17 idiomas. | `constants/contractConfig.ts`, `services/quatriviumCreditService.ts`, `hooks/useWeb3Transactions.ts`, `hooks/useHomeHandlers.ts`, `utils/txErrors.ts`, locales |
| A2 · Canje con condiciones | `FameCanjeSection` muestra las 4 condiciones con ✓/✗ (alta pagada, nivel 1 pagado, sin mora/congelado/vencido, 250 de fama o más) y apaga el botón y las fichas si falta una. Datos nuevos: `cobradorListo` en el servicio y en `useWeb3Balances`. `canjeNoLevelLock` se retiró y entraron `canjeCondTitle`, `canjeCondAlta`, `canjeCondNivel1`, `canjeCondLimpio`, `canjeCondFama`, `canjeCondBlocked` (17 idiomas). El piso del 20 % sigue solo en el contrato. | `components/FameCanjeSection.tsx`, `app/index.tsx`, `hooks/useWeb3Balances.ts`, `services/quatriviumCreditService.ts`, `constants/contractConfig.ts`, locales |
| A3 · Frase en desorden | Nuevo `utils/phraseQuiz.ts` (barajar, 4 posiciones, distractores de la misma frase, `isPhraseQuizSolved`) y `components/PhraseQuiz.tsx`. Se pide antes de marcar la frase como respaldada, en el alta (`AppLockGate`) y en Seguridad (`SecuritySettings`); la frase se oculta antes del quiz. Sirve para 12 y 24 palabras. Claves `phraseQuizTitle/Lead/Slot/Wrong/Done` en 17 idiomas. | `utils/phraseQuiz.ts`, `components/PhraseQuiz.tsx`, `components/AppLockGate.tsx`, `components/SecuritySettings.tsx`, locales |

### Contrato

| Punto | Qué se hizo | Dónde |
| --- | --- | --- |
| C1 · Fama de caja muerta | Se eliminaron `acreditar`, `canjearFama`, `famaDisponible`, `famaCaja`, `famaCanjeada` y la constante `FAMA_POR_USDT`. `famaPerfil` queda `visible + red + racha`. ABI de Fama y pruebas actualizadas: el camino ya no existe (se comprueba con `interface.hasFunction`). FamaCaja baja a 8 124 bytes. | `contracts/QuatriviumFamaCaja.sol`, `contracts/interfaces/IQuatriviumFamaCaja.sol`, `constants/famaConfig.ts`, pruebas |
| C2 · Racha en cadena desde el Alta | `QuatriviumAlta` recibe `famaCaja` en el constructor y, al pagar con código, llama a `acreditarRachaAlta(hijo)` en la misma transacción (con `try/catch`, para que un fallo no bloquee el alta). `acreditarRachaAlta` acepta al Alta como llamador; el EOA (invitado o invitador) sigue pudiendo llamar si hiciera falta. El día ya no depende de la app. | `contracts/QuatriviumAlta.sol`, `contracts/QuatriviumFamaCaja.sol`, `scripts/deploySovereign.cjs`, `test/helpers.cjs`, pruebas de racha y de fase 1 |
| C3 · Liquidación a 30 días con premio | `liquidate` exige `vencimiento + GRACIA_MORA` (30 días) + la gracia del secuenciador; se retiró `LIQUIDACION_GRACIA` (48 h). Premio: `PREMIO_LIQUIDACION_BP = 500` (5 % de lo que cubra el seguro), pagado del `fondoSeguro` con tope en lo que sobre del seguro tras cubrir; el evento `LiquidationExecuted` lleva el premio real. Textos `liquidarLead/Confirm/Done` reescritos en 17 idiomas. | `contracts/QuatriviumCredit.sol`, locales, pruebas Hardhat y Forge |

### Verificación (2026-12-26, sin APK y sin desplegar)

- `npm run typecheck` (i18n 852 claves, 17 idiomas, `copiedLongEn=0`, servicios externos): verde.
- `npm run lint` y Prettier: verde.
- Hardhat: 517 pruebas verdes.
- Forge (`--fuzz-runs 64`, invariantes): 94 verdes.
- Tamaños: Credit 22 603 (1 973 libres), FamaCaja 8 124, Alta 4 330, Reserva 10 307.
- Prueba nueva: `test/app-tasa-canje-frase.test.js`.

Pendiente y decidido con el dueño: `aportar`/`donar` se queda solo como estatus (sin dividendo ni canje), el ranking no se toca, el fundador sigue con una sola llave, y los textos de Reserva, identidad, comisiones congeladas y alta no reembolsable se quedan como están.

## Tercera pasada (2026-12-26): arreglos y auditoría de honestidad

No se creó APK en esta pasada (pedido expreso). Todo lo demás se corrigió y se verificó con las suites locales.

### Arreglos aplicados

| ID | Qué se cambió | Dónde |
| --- | --- | --- |
| P-01 | El tope del periodo ahora compara el total (`grosso + extra <= techo`, no `userPay + extra`). Prueba nueva que suma usuario + fundador. | `contracts/QuatriviumReserva.sol` (`_pagarRendimiento`), `test/reserva.test.js` |
| P-05 | `_exigirNuevoPeriodo` lee `usuarios(msg.sender)` y bloquea bloquear/renovar si el préstamo está vencido aunque no tenga marca de mora. `CreditViewMock` expone `usuarios`, `setDeuda` y `setEnMora`; el handler de invariantes omite el caso vencido. El parámetro `fundador_` del constructor se conserva sin uso (compatibilidad de despliegue; el fundador se lee de Credit). | `contracts/QuatriviumReserva.sol`, `contracts/mocks/CreditViewMock.sol`, `forge-test/QuatriviumInvariant.t.sol`, `test/reserva.test.js` |
| P-04 | Código muerto retirado: `FamaLib.pagarBonosRed` (y su evento), `FamaLib.cubrirImpago`, `FamaLib.onCierre`; `FamaCaja.notificarRacha`, `onCierrePrestamo`, `_contarCierre`, `cierreContado` y funciones de interfaz sin uso; `Credit.ingresarAlPool`, `_altaHermano`, `cierreNivel`, `cierreATiempo`; `CreditHarness.forceTickRacha`; ABI de Fama sin `notificarRacha`; prueba EIP-7702 de `notificarRacha` retirada. Credit pasó de 23 151 a 22 393 bytes. | contratos, `constants/famaConfig.ts`, harness, prueba EIP-7702 |
| P-02 | El botón de fundador usa la ruta real: `proponerFundador` (solo fundador, 72 h). Se añadieron `applyFundador` y `cancelFundador` en servicio, hook y `AdminPanel`, con claves i18n nuevas en 17 idiomas. | `services/quatriviumCreditService.ts`, `hooks/useWeb3Transactions.ts`, `hooks/useHomeHandlers.ts`, `components/AdminPanel.tsx`, `app/index.tsx`, locales |
| P-03 | La confirmación de pago calcula antes la cuota o el monto múltiple y muestra y firma ese monto real, no la deuda total. | `hooks/useHomeHandlers.ts` (`handlePagar`) |
| QA-APP-1 | `expo-clipboard` ~8.0.8 añadido. `copyText` solo copia al portapapeles; ya no abre la hoja de compartir (los botones de compartir propios siguen en `ReferralSection`). | `package.json`, `utils/copyText.ts`, `test/clipboard-copy.test.js` |
| QA-UI-1 | Tema claro `onPrimary` pasa a `#FFFFFF` (6,55:1 sobre `#1B6B3A`). La prueba calcula el contraste WCAG y exige ≥ 4,5 en vez de fijar `#111111`. | `theme/palette.ts`, `test/cyber-hardening.test.js` |
| QA-LOG-1 | Tope del árbol de referidos 12 → 40, con prueba. | `utils/referralTree.ts`, `test/cyber-hardening.test.js` |
| P-06 | `requiredCountForLiveLevel(100, 100)` devuelve 5 (`id > CORE_LOAN_LEVEL`). | `constants/loanTiers.ts` |
| Textos «Real» | `appModeLive` renombrada a `noticeTitle` con valor neutro en 17 idiomas. | 17 locales, `hooks/useHomeHandlers.ts` |
| P-07 | No se cambió el contrato de racha: `acreditarRachaAlta` suma el día al invocarse y la app lo invoca justo después de pagar el alta. Queda como residual aceptado; cerrarlo exige guardar la fecha del alta y un cambio de diseño. | documentado |

### Textos contra el código: lo falso encontrado y corregido

| Texto | Qué decía | Qué hace el código | Corrección |
| --- | --- | --- | --- |
| `referralEarnFirst` | El bono directo se paga «al registrarse». | `QuatriviumAlta.pagarRegistro` paga 10 LUSD al invitador cuando el invitado paga el alta de 15 LUSD. | «cuando paga el alta» (17 idiomas). |
| `liquidarLead`, `liquidarConfirm`, `liquidarDone` | Quien liquida recibe el menor entre el 5 % y el interés; «premio enviado». | `QuatriviumCredit.liquidate` no transfiere nada; el evento lleva premio 0; el seguro cubre hasta donde alcanza y el resto sale del fondo común. | Explícito: quien liquida no recibe pago ni premio (17 idiomas). |
| `canjeLead`, `canjeHow`, `guideCanjeBody`, `guideCanjeEarn`, `guideDonateEarn`, `guidePoolEarn`, `hubCanjeLead`, `canjeNoLevelLock`, `sectionCanjeLead`, `canjeViaCaja` | La fama de donar/aportar se convierte, o se convierte la «fama de intereses». | Solo se convierte `famaRed` (`canjearFamaRed`, 250 = 1 LUSD). Donar o aportar suma `famaVisible` (no canjeable); la racha paga hitos en Racha. | Textos reescritos para decir la única vía real (17 idiomas). |
| `moraBlocked` | Tras la gracia «se bloquean ganancias y reputación». | Retiene comisiones y bonos (`dispersionCongelada`) y **descuenta** reputación (−200 fijo y −10 × nivel por día). | «se retienen comisiones y bonos y baja la reputación» (17 idiomas). |
| `historyMoraFame` | «Fama quitada». | `penalizacionesAcumuladas` resta reputación, no fama. | «Reputación quitada» (17 idiomas). |
| `referralRepScoreShort` | «Red», sin número, aunque el código pasaba `{network}`. | — | «Red: {network}» (17 idiomas). |
| `referralRepLead` | 100 puntos sin condiciones. | `FamaLib.dispersarInteres` exige `cobradorListo(padre)` (alta y primer nivel 1 pagados) y que no esté congelado. | Usa `{points}` y añade la condición (17 idiomas). |

Cifras y promesas verificadas como ciertas: alta 15 = 10/2/1/1/1 con código y 12/2/1 sin código; 15 % fundador; 5 % seguro; 24 h de cooldown (eran 48 h en las pasadas anteriores); 30 días de gracia de mora; hitos 100–1000 (400/4 000/7 000/8 500/9 000/11 500/13 500/16 000/18 000/20 000) con repetición del 1000 (el contrato devuelve `hitoCobrado` a 900 cada 5 pagos puntuales en el nivel máximo); racha 7/30/100/365 → 5/25/100/500; 100 de fama por LUSD; 250 fama = 1 LUSD; 100 de fama por día de racha; requisitos 5 (nivel 1–500) y 3 (nivel 501–1000) y 1 000 niveles; Reserva 30 días, 12 % máximo, tramos 50/500, boost 10/20 %, tope diario 50 LUSD; comisiones 15/8/6/4/2 % y 0,8/0,4 % hasta 40 generaciones; «si Arbitrum se cae no se liquida» (feed obligatorio en 42161 y `SequencerNoListo`); solo dos `fetch` en la app (hora de cadena y JSON-RPC).

### Hallazgo de diseño abierto: fama de caja sin fuente

`QuatriviumFamaCaja.acreditar()` (la que incrementa `famaCaja`, única balance que `canjearFama` puede redimir) no se llama desde ningún contrato. `FamaLib.tocar` usa `acreditarVisible` (fama no canjeable) y `dispersarInteres` usa `acreditarFamaRed`. En los contratos actuales `famaCaja` siempre es 0: `canjearFama` no puede tener éxito y `famaDisponible` siempre es 0 (lo confirman `test/fama-donacion-no-canje.test.js` y las aserciones `famaCaja == 0` de las otras pruebas). La app ya no ofrece esa vía: `FameCanjeSection` muestra `famaVisible` (no canjeable), `famaRed` y `famaRacha`, y solo convierte la de red; `obtenerFama` lee `famaVisible` (ABI nuevo) y `canjearFama` se retiró de la UI, del hook y del servicio. Decisión pendiente del dueño: retirar también `acreditar`/`canjearFama` del contrato o definir una fuente de fama de caja. No se cambió la tokenomía.

### Código y cosas que no se usan (inventario)

- Archivos de app: ninguno huérfano. `stubs/ws-stub.js` y `stubs/zlib-stub.js` los usa `metro.config.js`; `utils/earlyShims.js` lo carga `index.js`; `utils/secretBoxAes.js` y su `.d.ts` los importa `utils/secretBox.ts`. Recursos de `assets/`: todos referenciados.
- Scripts: todos están en `package.json`, usados por pruebas o documentados como herramientas manuales en HANDOFF/AUDITORIA (despliegue, preflight, verificación de TOTP, Sonar/Snyk/ZAP/Slither y parches de i18n de una sola vez). No hay scripts huérfanos.
- Claves i18n: de 862 a 841. Se eliminaron 21 sin uso: 18 de pantallas retiradas (`profileLead`, `profileNamePlaceholder`, `profilePhoto`, `profilePickPhoto`, `profileRemovePhoto`, `profileSave`, `profileSaved`, `profilePhotoPrivate`, `publicFaceLocked`, `networkLive`, `networkMainnet`, `networkContract`, `securityLead`, `accountWorldLiveTag`, `settingsAccountNow`, `bonusLegacyContract`, `errNeedGasAdmin`, `referralHint`) y 3 del selector de canje (`canjePickCaja`, `canjePickRed`, `canjeAvailable`). Quedan 5 claves sin uso literal que se conservan a propósito: `notApplicable`, `settingsLead`, `authenticatorLead` (las lee `i18n/gap-translations.json`) y `sectionPoolLead`, `reservaPotDepends` (las citan pruebas).
- Contratos: se retiraron las funciones muertas de P-04. Se conservan a propósito `maxOriginationsPerWindow` (marcado en el contrato como conservado en ABI), `liberarSelloPrimeraSiExpiro` (mantenimiento público), `BONO_RED_USDT`/`UMBRAL_BONO_RED` (se usan en `_assertAntiSybilNivel1` y `obtenerRedReputacion`, no en pagos) y `FamaCaja.acreditar` (ver el hallazgo abierto).
- Exportaciones TS sin uso en todo el repositorio (solo aparecen en su definición, 71): `components/icons.tsx:IconBadge`; `constants/altaConfig.ts:CREDIT_ALTA_INVITADOR_LUSD, CREDIT_ALTA_FUNDADOR_LUSD, CREDIT_ALTA_BIENVENIDA_LUSD, CREDIT_ALTA_FONDO_LUSD, CREDIT_ALTA_RESERVA_LUSD, CREDIT_ALTA_ORGANICO_FUNDADOR_LUSD, CREDIT_SELLO_LUSD`; `constants/arbitrum.ts:isZeroAddress`; `constants/commissions.ts:POOL_FLOOR_BP`; `constants/fama.ts:famaFromUsd`; `constants/famaConfig.ts:getKnownFamaAddress`; `constants/loanTiers.ts:MAX_LOAN_USD, MAX_LEVEL_BONUS_USD, MILESTONE_BONUS_TOTAL_USD`; `constants/racha.ts:rachaBonusUsd, nextRachaHito`; `constants/ranks.ts:RANK_LADDER`; `constants/reputation.ts:REFERRAL_NETWORK_POINTS, founderFamePoints, referralsForNextBonus, formatPoolBonus`; `constants/reserva.ts:reservaExtraComisionWei`; `constants/rpcConfig.ts:isStoreProduction, APP_ENV`; `constants/tokens.ts:getConfigurableStables`; `services/accountUsername.ts:clearClaimedUsername`; `services/appLock.ts:anchorLockAttempt, generateMasterPassword, setBiometricEnabled, isLockOnOpenEnabled, biometricAvailable`; `services/appWallet.ts:withCurrentRpc`; `services/authPrefs.ts:getAuthMethod, setAuthMethod, setAuthMethods`; `services/deviceBinding.ts:getDeviceHash, claimDeviceWallet`; `services/fameLeaderboard.ts:clearFameLeaderboardCache`; `services/fundsConfirm.ts:isFundsConfirmEnabled, isLoanConfirmEnabled, setFundsConfirmEnabled, setLoanConfirmEnabled`; `services/quatriviumCreditService.ts:getWalletSigner, cachedProtocolCaps`; `services/referralNetwork.ts:clearReferralNetworkCache`; `services/savedSession.ts:subscribeSessionCleared, signOutSavedSession`; `services/userProfile.ts:PUBLIC_PROFILE_BATCH, initialsFromName, avatarColorForWallet, clearOwnProfile, rememberProfile`; `services/walletSession.ts:hasWalletSession`; `theme/androidText.ts:setInterReady`; `utils/accountEntry.ts:signInEmailAllowed`; `utils/creditGates.ts:loanGateBannerRows, liveCreditBlockReason, CREDIT_ACCESS_LUSD, creditAccessPaidUsd`; `utils/debtReminders.ts:shouldSendDebtReminder`; `utils/deviceSecret.ts:takeDeviceRetry`; `utils/fameRankings.ts:podiumPlayers, rankedFameRows`; `utils/formatters.ts:calculateLoanWithInterest`; `utils/inviteCode.ts:extractInviteNameFromUrl`; `utils/moraHistory.ts:moraBenefitsBlocked`; `utils/pinKdf.ts:PIN_SPLIT_WIDE`; `utils/pinPolicy.ts:startWait`; `utils/rankingDivisions.ts:divisionCountFor`; `utils/sovereignSurface.ts:LIQUIDATION_GRACE_HOURS`. Se dejan inventariadas; no se borraron para no tocar API interna sin pruebas que la cubran.

### Verificación (2026-12-26, sin compilar APK)

- `npm run typecheck`: i18n 17 × 841 ok, `copiedLongEn=0`, servicios externos ok, `tsc` 0.
- `npm run lint`: 0 errores y 0 avisos. Prettier: todos los archivos coinciden.
- Hardhat `npm test`: 517 passing, 0 fallando (9 min).
- Forge (`FOUNDRY_PROFILE=ci`, `--fuzz-runs 64`): 95 passed, 0 failed (13 suites; invariantes 2/2, 204 800 llamadas, 0 reversiones).
- Tamaños Forge: Credit 22 393 (2 183 libres), Harness 23 414 (1 162 libres), Reserva 10 307, FamaCaja 9 487, Alta 3 832.
- Pruebas nuevas o actualizadas: tope de boost en Reserva, mora viva al bloquear y renovar, portapapeles (`expo-clipboard` resuelto, sin `Share`), contraste WCAG del tema claro, profundidad 40 del árbol, textos de canje/liquidación/mora y ciclo del fundador.
- Pendiente de teléfono: `expo-clipboard` exige recompilar el APK en el próximo build; 320 dp, RTL y áreas táctiles siguen sin medirse; la celda de Nivel 1 cortada en `ReferralSection.tsx` no se cambió (depende de medir el layout).

## Estado de los hallazgos

El quinto punto grave del resumen (feed viejo) era **B-01, Medio**, no Alto. Tras los arreglos quedan **0 altos abiertos en el código**. A-04 está cerrado por el dueño: la clave del historial ya fue revocada. No está en la app. Credit en forge (runtime): 23132 bytes, 1444 libres de 24576. En Hardhat (`deployedBytecode`): 23322 bytes, 1254 libres.

| ID | Era | Estado |
| --- | --- | --- |
| A-01 | Alto | Arreglado. `QuatriviumApk` guarda la huella del certificado. `apkCertCheck` cubre los tres estados. La lectura nativa está en `modules/quatrivium-signing-cert` y se prueba al compilar. |
| A-02 | Alto | Arreglado. La pausa entra por el voto 2 de 3 y 72 h, con 7 días de descanso. Tests en `test/pausa-quorum.test.js`. |
| A-03 | Alto | Documentado, sin cambio de contrato. README, HANDOFF y `CONFIRM_FOUNDER_WALLET=yes` en el despliegue. La llave perdida sigue sin relevo dentro del contrato: es la decisión tomada. |
| A-04 | Alto | Cerrado por el dueño. La clave estaba en el historial, commits `10553d4` y `dc40f15`, archivo `.env.worker.example`. Ya fue revocada. No está en la app. El valor no se copia. El historial no se reescribe. |
| B-01 | Medio | El tope de 24 h se quitó. Ese feed no late cada día: con `answer == 0` se liquida aunque la ronda tenga meses. La caída se lee de la ronda anterior. |
| B-02 | Medio | Arreglado en la superficie: `prepareNostrPayload` devuelve null en todos los caminos. No hay pantalla de mensaje privado. Cifrar NIP-17/44 sigue sin hacerse. La mora no se publica. |
| B-03 | Medio | Abierto en parte. Ya no hay críticos. `npm audit`: 34 avisos (5 bajos, 28 moderados, 1 alto, 0 críticos). `handlebars` quedó en 4.7.10. El alto que queda es `image-size`: 2.0.3 rompe el paquete de Android. `tmp` quedó en 0.2.7. |
| C-01 | Bajo | Arreglado. El comentario de `pagarVerificacion` ya no dice 0.50 LUSD. El comportamiento no cambió. |
| C-02 | Bajo | Pendiente. Reescribir cada test que lee fuente sería un refactor. Los arreglos de esta ronda sí ejecutan el contrato. |
| C-03 | Bajo | Arreglado. `web/invite/index.html` ya no muestra un hash inventado. |
| C-04 | Informativo | Aplicado solo en texto. El alta sigue siendo 1 fundador, 1 Reserva, 1 padrino y 1 sello. README lo dice. |

## Segunda auditoría

Revisión de `60a9654` y `960f446`, más el comportamiento real del alta. No se cambió la lógica de los contratos.

### Alta

`QuatriviumAlta.pagarRegistro` (líneas 53-67) siempre aparta 1 LUSD, invite o no. `registrarHumanoConPadre` (Credit, líneas 441-449) convierte la invitación vacía en el fundador y rechaza una cuenta que se nombre a sí misma o un invitador que no esté registrado. Al pagar el primer nivel 1, `soltarPadrino` (Alta, líneas 70-84) entrega ese 1 a quien invitó si `cobradorListo` (Credit, líneas 1100-1101). Si no, lo mete al pool y el 5 % de esa entrada va al seguro (`ingresarAlPool`, líneas 1106-1110). Si pasan 7 días sin ese pago, `vencerPadrinoAlPool` (Alta, líneas 88-100) lo manda al pool. El 5 % de 1 LUSD es exacto: `1e18 * 500 / 10000 = 0.05e18`, sin polvo. La suma de saldos no cambia: el mock no crea tokens en el alta.

| ID | Severidad | Qué pasa | Qué se hizo |
| --- | --- | --- | --- |
| S-01 | Bajo | Una segunda cuenta puede nombrar a la primera y, si esa ya pagó alta y nivel 1, cobrar el 1 apartado. El costo es los otros 3 LUSD del alta de la segunda cuenta, más el interés del nivel 1. No es ganancia. | Nada en el contrato. Quedó descrito en los textos y en `test/alta-invitacion.test.js`. No hace falta decisión. |
| S-02 | Bajo | Si `soltarPadrino` recibiera padre cero o igual al deudor, devuelve sin soltar el 1 (Alta, línea 73). El registro normal no produce ese padre. | No se cambió. El camino de la app no lo alcanza. |

### Lo revisado en los dos commits

- Pausa: solo el contrato, tras 2 de 3 y `block.timestamp >= eta` (72 h justas sí valen, Credit líneas 364-372 y 385-389). A los 7 días justos el préstamo nuevo vuelve (`>= pausaPrestamosHasta`). El descanso usa `< pausaReposoHasta`, así que el instante exacto ya permite votar otra. `p.executed = true` va antes de la llamada interna; si esa llamada falla, toda la transacción revierte. No hay reentrada hacia fuera.
- APK: solo el fundador publica. La huella del certificado queda fija en la primera versión. No hay borrado ni llamada externa.
- Feed: no hay tope por antigüedad. `answer == 0` permite liquidar si ya pasó más de 1 h desde `startedAt` y la gracia del préstamo. Una ronda vacía (`startedAt == 0`) o un feed que revierte pospone solo la liquidación.
- Nostr: `prepareNostrPayload` devuelve null siempre (`utils/sovereignSurface.ts`, línea 123). Ningún componente ni idioma ofrece mensaje privado. `nostrMayPublish` también es falso, incluida la mora.
- Residuos: `scripts/check-external-services.mjs` pasa. `scripts/run-full-cyber-audit.sh` ya no excluye `Groth16Verifier` ni `zk-contracts`: esas carpetas no existen.
- Credit en forge (runtime): 23132 bytes, 1444 libres de 24576. En Hardhat (`deployedBytecode`): 23322 bytes, 1254 libres.

### Tests que aún leen texto y tocan dinero

No se reescribieron en esta pasada.

- `test/fase3-seguro-apk.test.js`: el rechazo de ETH lee el fuente y también envía ETH.
- `test/cyber-hardening.test.js`: «gates Alta loans…» lee el fuente del alta. «offers canje…» y «reads alta and reserve rate…» leen textos de Reserva y fama. «blocks Solicitar in Real…» lee compuertas de alta. El del pool bloqueado ahora también llama a `retirarLiquidez`.
- `test/security-audit-fixes.test.js`: lee `QuatriviumReserva.sol` para comprobar que no hay retiro del bote.
- `test/screen-copy.test.js`: el splash y el alta vieja siguen leyendo texto. Pool y Reserva ya ejecutan el contrato.
- `test/fase4-app.test.js`: el 15 %, el 5 %, la gracia y el aviso de Reserva leen textos. El alta ya ejecuta el contrato.

## Informe original

Solo lectura en su origen. Los arreglos posteriores están en la tabla de arriba. Las cifras de esta sección (tamaños de la tabla de bytecode, 2807 libres, conteos) son de entonces; las actuales están en «Medición de esta rama».

No se compiló la app, no se generó un APK y no se desplegó nada. La interfaz se leyó en el código, no en un teléfono.

## Resumen ejecutivo

Este texto es la primera pasada. La pausa de un solo admin, el hash del APK y el feed viejo ya están corregidos en la tabla de estado y en la segunda auditoría.

El proyecto no está listo para dinero real. Los contratos de préstamo, el pool, la Reserva y el fondo de seguro coinciden con las reglas de dinero en lo esencial, y las pruebas automáticas pasan, pero falta una auditoría externa y el despliegue.

Un solo administrador puede congelar los préstamos nuevos de inmediato y volver a hacerlo sin límite. La app no calcula el hash del APK instalado, así que no puede avisar si el archivo es otro. Si se pierde la llave del fundador, nadie más puede cobrar su parte ni publicar un hash nuevo. El feed del sequencer, si se queda viejo pero dice que Arbitrum está arriba, no frena las liquidaciones.

Nada de lo leído permite que un extraño vacíe el pool, el bote de Reserva o el fondo de seguro. Eso no sustituye la auditoría externa.

## Cómo se midió

- Hardhat: 486 pruebas, todas en verde, una sola corrida.
- Foundry: 80 pruebas, todas en verde, con `FOUNDRY_PROFILE=ci` y `--fuzz-runs 256`. Los 3 invariantes, 0 reversiones.
- `node scripts/check-external-services.mjs`: sin nombres prohibidos en el árbol actual.
- `node scripts/check-i18n.mjs`: 17 idiomas, 1288 claves cada uno, sin copias largas del inglés.
- `npm audit` antes: 37 avisos (15 bajos, 20 moderados, 2 altos, 0 críticos). Después de fijar `tmp` en 0.2.7: 35 avisos (14 bajos, 20 moderados, 1 alto, 0 críticos). El alto que queda es `image-size`, porque 2.0.3 rompe el paquete. Expo, Metro, Hardhat y solc no subieron de versión mayor. Hoy 34 por cambios en la base de avisos, sin cambio del árbol.
- Slither de esta rama está en «Medición de esta rama»: 0 altos y 0 medios. La frase vieja de que Slither no estaba instalado ya no vale.

Tamaños de bytecode desplegado (artifact de Hardhat, límite EIP-170 = 24576):

| Contrato | Bytes | Libres |
| --- | --- | --- |
| QuatriviumCredit | 21769 | 2807 |
| QuatriviumReserva | 9765 | 14811 |
| QuatriviumFamaCaja | 9658 | 14918 |
| QuatriviumFamaLib | 8653 | 15923 |
| QuatriviumAlta | 3536 | 21040 |
| QuatriviumLeveling | 1744 | 22832 |
| LoanLadder | 889 | 23687 |
| QuatriviumApk | 656 | 23920 |

`LoanTierSeed` sale en 4 bytes porque es una librería enlazada dentro de Credit, no un contrato que se despliega solo.

## Hallazgos

### A-01 · Alto · seguridad / despliegue

La app no mira el APK que está instalado.

- Archivo: `app/index.tsx`, línea 1042. Llama `<ApkIntegrityNote />` sin hash local ni hash publicado.
- Archivo: `components/ApkIntegrityNote.tsx`, líneas 15-31. Si `publishedHash` llega vacío, trata el registro como vacío y muestra «versión no verificada». Nunca lee un archivo.
- Cómo reproducirlo: abrir la sala de admin en el código. El componente no recibe props. `apkCheck` en `utils/sovereignSurface.ts` (líneas 61-72) compara solo los textos que le pasan.
- Impacto: un APK distinto puede instalarse y la app no tiene con qué compararlo. El aviso fuerte de hash distinto no puede aparecer en el flujo real.
- Arreglo: leer el SHA-256 del APK instalado y el último hash de `QuatriviumApk`, y pasar ambos al componente. Hasta el despliegue, el texto «no verificada» es honesto, pero no protege.

### A-02 · Alto · lógica / seguridad

Un solo admin pausa los préstamos nuevos, sin votación y sin las 72 horas, y puede repetirlo para siempre.

- Archivo: `contracts/QuatriviumCredit.sol`, líneas 374-376.

```solidity
function pausarPrestamosNuevos() external onlyAdmin {
    pausaPrestamosHasta = block.timestamp + PAUSA_PRESTAMOS;
}
```

`PAUSA_PRESTAMOS` es 7 días (línea 41). `solicitarPrestamo` exige `block.timestamp >= pausaPrestamosHasta` (línea 477). No hay quórum ni espera.

- La regla cerrada pide 2 de 3 y 72 horas. El código solo usa 2 de 3 y 72 horas para `addAdmin` y `removeAdmin` (`allowedAdminSelector`, líneas 306-307 y 320-364). La pausa queda fuera.
- Cómo reproducirlo: con una de las tres llaves, llamar `pausarPrestamosNuevos`. Al día 6, llamarla otra vez. `solicitarPrestamo` sigue revirtiendo. Pagos y liquidaciones no se frenan.
- Impacto: una llave robada o un admin en desacuerdo apaga los préstamos nuevos sin límite. No saca dinero.
- Arreglo: si la pausa debe ser de emergencia de una sola llave, escribirlo así en `HANDOFF.md` y poner un tope (por ejemplo, no renovar hasta que venza). Si debe ser 2 de 3, moverla al mismo candado que `addAdmin`. Cabe en los 2807 bytes si solo se reutiliza `proposeAdminAction`, pero hay que medir el bytecode después.

### A-03 · Alto · despliegue

Si se pierde la llave del fundador, no hay relevo.

- `aplicarFundador` solo la llama el fundador actual, tras 72 horas (`QuatriviumCredit.sol`, líneas 379-401).
- `QuatriviumApk.publicar` solo la llama el fundador fijado en el constructor (`QuatriviumApk.sol`, líneas 23-30). Ese valor es `immutable`. Cambiar el fundador en Credit no cambia quién publica hashes.
- Impacto: se dejan de cobrar el 1 LUSD del alta y el 15 % del interés, y no se puede publicar otro hash. El pool, los pagos y la Reserva siguen. Es aceptable solo si el dueño guarda esa llave fuera del teléfono y acepta que perderla es definitivo.
- Arreglo: antes de desplegar, decidir si el fundador de `QuatriviumApk` será la misma billetera y dónde se guarda la copia. No hace falta cambiar Credit si esa decisión se acepta.

### A-04 · Alto · seguridad

En el historial de git hay una clave de Resend. No está en el árbol actual.

- Archivo histórico: `.env.worker.example`, commits `10553d4` y `dc40f15`. Ese archivo ya no existe en la rama.
- El valor no se copia aquí. Hay que revocarla en Resend. No reescribir la historia.
- No apareció otra clave asignada de mensajería en el árbol actual. El escáner de servicios prohibidos pasa.

### B-01 · Medio · dinero / lógica

Si el feed del sequencer responde «arriba» pero el dato es viejo, la liquidación sigue.

- Archivo: `contracts/QuatriviumCredit.sol`, líneas 863-889.
- Si `latestRoundData` revierte, o `answer != 0`, o las marcas de tiempo son cero o futuras, la liquidación se pospone. Si `answer == 0` y `updatedAt` es antiguo pero no cero, no hay tope de antigüedad: se liquida.
- En chainId 42161 el constructor rechaza el feed `address(0)` (línea 253). En otras redes, feed cero no pospone liquidaciones (línea 865). Eso coincide con Hardhat y Sepolia.
- El margen de 1 hora tras volver está en las líneas 888-889 (`SEQUENCER_GRACIA`).
- Cómo reproducirlo: un mock con `answer = 0` y `updatedAt` de hace varios días. `liquidate` no revierte por sequencer.
- Ese arreglo propuesto (tope de 24 horas) no vale: el feed real de uptime no late cada día. Una ronda vieja con `answer == 0` significa que el sequencer sigue arriba.

### B-02 · Medio · seguridad

Nostr no cifra y no se conecta. La mora sí está bloqueada.

- `utils/sovereignSurface.ts`. `prepareNostrPayload` devuelve null y Nostr está apagado. No hay cifrado ni websocket. La mora no se publica.
- Hoy nadie envía ese objeto a un relé. El riesgo aparece si más adelante se publica `body` creyendo que ya va cifrado.
- Arreglo: no enviar `body` a la red hasta que exista cifrado de verdad, o quitar las etiquetas NIP hasta entonces.

### B-03 · Medio · dependencia

Ya no hay críticos. `npm audit`: 34 avisos (5 bajos, 28 moderados, 1 alto, 0 críticos). `handlebars` de desarrollo está en 4.7.10, fuera del rango vulnerable. El alto que queda es `image-size` (`expo` → `@expo/metro` → `metro`): la 2.0.3 rompe la lectura de PNG y no se subió Expo. `tmp` quedó en 0.2.7, sin subir solc. Se fijaron dentro de Expo 54: `decode-uri-component` 0.5.1, `node-forge` 1.4.3, `undici` 6.29.1, `source-map-js` 1.2.2, `axios` 1.21.1 y `fast-uri` 3.1.9.

### C-01 · Bajo · texto

El comentario de `pagarVerificacion` todavía dice «0.50 o 1 LUSD» (`QuatriviumCredit.sol`, línea 1053). La función solo acepta 0.5 o 1 porque `alimentarPool` lo exige (`QuatriviumFamaLib.sol`, línea 471), y solo la llama el contrato Alta. El alta real transfiere 1 LUSD (`QuatriviumAlta.sol`, línea 66). No es un camino abierto al usuario. El comentario sobra.

### C-02 · Bajo · prueba

Varias pruebas de la app leen el texto del fuente (`test/fase4-app.test.js` y partes de `test/cyber-hardening.test.js`) en lugar de ejecutar la pantalla. Sirven para que no vuelva un servicio prohibido. No prueban un toque ni una transacción.

### C-03 · Bajo · documentación

`web/invite/index.html` trae un SHA-256 escrito a mano (línea 180) y un enlace a `/apk/quatrivium-sovereign.apk`. No es el registro on-chain. Hasta que exista el APK firmado, ese número puede no coincidir con ningún archivo.

### C-04 · Informativo · dinero

El alta on-chain no manda «el resto» al pool de préstamos en el mismo momento. `QuatriviumAlta.pagarRegistro` (líneas 58-66) parte 4 LUSD así: 1 al fundador, 1 al bote de Reserva, 1 apartado para el padrino y 1 de sello al pool. La frase corta de la regla («1 al fundador y el resto al pool») es el resumen de pantalla (`altaSplitNote`). El padrino cobra su 1 solo si tiene alta y L1; si no, entra al pool (`soltarPadrino`, líneas 76-80). No es un robo. Conviene no simplificarlo en documentos legales.

## Lo que está correcto

- El pool no se retira: `retirarLiquidez` revierte (`QuatriviumCredit.sol`, líneas 816-817).
- El fondo de seguro es el 5 % (`SEGURO_BP = 500`) y `cubrirImpago` solo mueve contabilidad hacia el pool. No hay función para sacarlo.
- El fundador cobra el 15 % del interés en el mismo pago (`FUNDADOR_BP = 1500`, `dispersarInteres`, líneas 354-356). La generación 0 no exige alta ni L1. El resto de la línea sí (`_pagarCapped`, líneas 425-427).
- `liquidate` no paga premio. Es un castigo contable: pasa el principal restante a pérdida (primero el fondo de seguro y, si no alcanza, el pool) y lo anota en `castigado[deudor]`. La deuda no se borra. Lo que el deudor paga de principal después vuelve al pool. Un préstamo se castiga una sola vez.
- La liquidación espera 48 horas más el tiempo caído más 1 hora. Entrar a liquidar exige `msg.sender == tx.origin` y `code.length == 0`. Nadie se liquida a sí mismo.
- Reserva: nivel 10, 30 días, tope 12 % (`MAX_APY_BP = 1200`), el principal se transfiere al desbloquear (`_cerrar`, líneas 345-365). Si el bote no alcanza, el rendimiento se recorta y no revierte. No hay función para sacar el bote. Los admins solo votan su entrada o salida, 2 de 3 y 72 horas, y no pueden bajar de 2.
- El quórum de Credit está fijo en 2 (`_requiredConfirms`). Un voto no se repite (`already confirmed`). La propuesta no caduca. No se puede proponer otra función que `addAdmin` o `removeAdmin`.
- LUSD está fijado en el código a `0x93b346b6BC2548dA6A1E7d98E9a421B42541425b`. No hay oráculo de precio. Solo hay un token soportado, el del constructor.
- La aprobación de la app es por el monto exacto, no infinita (`services/quatriviumCreditService.ts`, líneas 204-206).
- Entrar a un préstamo exige `msg.sender == tx.origin` y `code.length == 0`. `pagarPrestamo` solo cobra la deuda de `msg.sender` y acepta una cuenta delegada, para que nadie quede atrapado.
- `allowBackup` es false y `usesCleartextTraffic` es false (`app.json`, líneas 32-33).
- La frase de la billetera vive en el almacenamiento seguro del teléfono (`services/appWallet.ts`). Hay guarda de captura (`components/ScreenGuard.tsx`).
- Los botones de pago usan un candado de reentrada (`hooks/useWeb3Transactions.ts`, líneas 24-28).
- La mora no pasa el filtro de Nostr.
- CI pide solo `contents: read` y fija el SHA de las acciones (`ci.yml`).
- Los 17 idiomas tienen las mismas 1298 claves. El árbol actual no nombra los servicios prohibidos.

## Ataques económicos

| Ataque | Qué gana | Qué lo frena |
| --- | --- | --- |
| Muchas cuentas para cobrar el 1 del padrino | El 1 LUSD sale del alta que la misma persona pagó | Alta de 4 LUSD por cuenta. El neto no es ganancia. |
| Inflar la racha con préstamos de nivel 1 | Nada | La racha solo cuenta nivel 2 o más y a tiempo (`QuatriviumFamaCaja.sol`, comentario de línea 321 y `_contarCierre`). |
| No pagar a propósito | Nada: el principal sigue como deuda | La deuda no se borra. A las 48 horas más la gracia del sequencer, cualquiera puede castigarla en la contabilidad (`liquidate`), sin premio. El deudor sigue moroso, no puede pedir otro préstamo ni bloquear en la Reserva, y a los 30 días del vencimiento se congelan sus comisiones y bonos. Puede pagar cuando quiera, en cuotas o completo. Lo que paga vuelve al pool y las 48 horas para volver a pedir cuentan desde el pago que cierra. Conserva su nivel (QA-C-01). |
| Préstamo relámpago | — | Entrada (alta, depósito, préstamo y liquidación): `msg.sender == tx.origin` y `code.length == 0`. `pagarPrestamo` solo cobra la deuda de `msg.sender`. |
| Vaciar el fondo de seguro | Nada: `liquidate` no paga premio | `cubrirImpago` no transfiere a una billetera arbitraria. |
| Spam de altas | Cada alta cuesta 4 LUSD al atacante | No quema el gas de otro. |
| Dos admins echan al tercero | Controlan quién entra | Es el diseño de 2 de 3. No pueden bajar de dos. |
| Un admin pausa para siempre | Nadie pide préstamos nuevos | Ver A-02. No toca el dinero ya prestado. |

## Pantallas

La app entra por `app/index.tsx`. Cada sala es un panel. No se dibujó en un dispositivo.

| Sala | Qué hace | Carga / error / vacío |
| --- | --- | --- |
| Inicio | Billetera, modo demo o real, acceso a las salas | Si no hay frase, pide crearla o importarla |
| wallet | Crear, importar, ver la frase | Candado local |
| alta | Approve y `pagarRegistro` de 4 LUSD | El cobro directo a `pagarVerificacion` ya no tiene pantalla. El alta entra por `pagarRegistro`. |
| credit | Estado del alta | Vacío si el contrato no está desplegado |
| loans | Pedir y pagar | Pausa on-chain y falta de saldo revierten |
| ranks, fame, bonuses, canje | Fama y canje | Leen la cadena; si el nodo calla, las pruebas de lectura dicen que no se borra el último dato |
| donate | Donación al fundador | Cerrada en demo |
| network, people | Referidos | Lista paginada |
| history | Movimientos | Depende del RPC |
| admin | Pausa, admins, aviso de APK | Sin props de hash: siempre «no verificada» (A-01) |

Modo oscuro: `userInterfaceStyle` es `automatic` y hay `ThemeContext`. No se midió contraste en un teléfono. El teclado de Android usa `softwareKeyboardLayoutMode: resize`.

## Flujos

Crear e importar billetera: `services/appWallet.ts` genera 24 palabras y guarda la clave en el almacenamiento seguro. Importar usa la misma caja. Borrar llama a `wipeAppWallet`. No se encontró un `console.log` de la frase.

Alta, préstamo, pago, liquidación, nivel, comisiones, padrino y racha: el camino de la app llama a `services/quatriviumCreditService.ts`, que aprueba el monto justo y firma con la billetera interna. Los números de interés y de gracia los calcula el contrato; la pantalla muestra 15 %, 5 % y 48 horas con textos de idioma. No se ejecutó una transacción real, así que la coincidencia exacta de una cuota en pantalla contra el contrato queda en las pruebas de Hardhat y Foundry, no en un teléfono.

Reserva: `bloquear` exige nivel 10 y 1 LUSD mínimo. `desbloquear` devuelve el principal aunque el bote esté vacío. Con bote parcial, `_pagarRendimiento` paga `min(techo, bote)`.

Pausa y votación: ver A-02 y la sección de lo correcto.

Avisos: `hooks/useLoanPaymentReminders.ts` programa avisos locales. No pide token de push.

Perfil y ranking: el ranking ordena eventos `AfiliadoRegistrado` y lecturas de estado (`services/fameLeaderboard.ts`). Dos teléfonos con el mismo nodo ven el mismo orden. Un nodo mentiroso puede mostrar otra cosa; no hay una segunda fuente.

Invitación: `web/invite/index.html` abre `quatrivium-sovereign://invite?c=` y copia el código. El código se filtra a letras y números. El SHA de esa página es fijo (C-03).

Idioma: 17 archivos, mismas claves, sin textos vacíos según `check-i18n.mjs`. No se leyó cada una de las 1256 frases en los 17 idiomas palabra por palabra. Se buscó el nombre viejo del proyecto, la tienda de aplicaciones, un oráculo y «1 USDT» / «2 USDT» en `es.json` y no aparecieron.

## Despliegue, sin ejecutarlo

`scripts/deploy-arbitrum-sovereign.cjs` exige el feed `0xFdB631F5EE196F0ed6FAa767959853A9F217697D` en chainId 42161 y el LUSD oficial. Si el script se corta a mitad, pueden quedar contratos desplegados sin enlazar. No hay que rellenar `constants/deployedAddresses.ts` hasta tener las direcciones reales. El script no debe imprimir `PRIVATE_KEY`. No se encontró una clave privada escrita en los scripts actuales.

Si LUSD se detiene o un RPC miente, la app rota RPC públicos (`constants/rpcConfig.ts`) pero no puede inventar otro estado. Si todos fallan, las lecturas quedan en el último valor o en error. Si el pool se vacía, no salen préstamos nuevos. El castigo de un impago no mueve LUSD: la deuda queda hasta que el deudor la paga.

## Qué no se pudo revisar

- Slither sí corrió en esta rama. Los 15 bajos están en «Medición de esta rama», cada uno aceptado con su motivo. Los 10 de optimización no se tocan.
- No hay cobertura instrumentada de Credit. `solidity-coverage` 0.8.17 compila y escribe el informe, pero el Credit instrumentado no cabe en el gas de despliegue. No es un fallo de `handlebars`.
- Ninguna pantalla en un teléfono, ni modo oscuro, ni contraste, ni un dedo sobre un botón. El usuario prohibió compilar la app.
- Los 17 idiomas, frase por frase.
- Cada PNG de `assets/` como imagen. Se contaron como archivos del repo, sin lógica.
- `node_modules`, `artifacts`, `cache`, `forge-out` y `forge-cache`: no están en git. No se listan uno a uno.
- Comportamiento real de LUSD, de Chainlink y de los RPC en Arbitrum One. No se llamó a la red.
- Si la clave histórica de Resend sigue activa. Solo se señala el commit.

## Pruebas que faltan (no se añadieron)

1. Un admin no puede dejar `pausaPrestamosHasta` movido para siempre, o el test documenta que sí puede y que eso es aceptado.
2. Feed con `answer = 0` y `updatedAt` viejo: la liquidación debe posponerse si se adopta el tope de antigüedad.
3. `ApkIntegrityNote` sin props queda en «no verificada» y no hay lectura de archivo. Cuando exista el hash del APK, un test con hash distinto debe exigir el aviso fuerte.
4. `prepareNostrPayload('mora', ...)` sigue en null, y el cuerpo de un aviso no se considera cifrado.
5. Perder la llave del fundador deja `publicar` inutilizable. Test de documento, no de contrato, hasta que haya un relevo.

## Plan, sin tocar nada todavía

1. Revocar la clave de Resend (A-04). No cambia Credit.
2. Decidir si la pausa de un solo admin es aceptada. Si no, moverla al voto 2 de 3. Puede gastar unos cientos de bytes de los 2807 libres. Hay que medir.
3. No desplegar hasta la auditoría externa.
4. Al firmar el APK, calcular su SHA-256 en el teléfono y compararlo con `QuatriviumApk` (A-01). Eso es código de app, no de Credit.
5. Guardar la llave del fundador y aceptar que `QuatriviumApk` no tiene relevo (A-03), o redesplegar ese contrato si aún no se ha publicado.
6. Tope de antigüedad del feed (B-01), corto, medido contra EIP-170.
7. No presentar Nostr como cifrado hasta que lo sea (B-02).

## Antes de dinero real

Contratos desplegados en Arbitrum One, direcciones escritas en `constants/deployedAddresses.ts`, APK firmado con hash publicado, IPFS y ENS si se van a usar, y una auditoría externa de los contratos. Este archivo no es esa auditoría: lo escribieron herramientas de IA, no una firma. Siguen pendientes el enlace de SonarCloud (lo cambia el dueño en el panel) e `image-size` (pide un SDK de Expo nuevo). Decisión de Jose: entrada rechaza cuentas con código y llamadas indirectas (`msg.sender == tx.origin` y `code.length == 0`); salida libre en `pagarPrestamo` y `desbloquear`; verificación sin `tx.origin`.

## Inventario

Cada archivo seguido de git en esta rama se revisó al menos por nombre, tipo y, si era código o texto, por búsqueda de dinero, secretos, servicios prohibidos o reglas rotas. Los contratos de dinero y los flujos de la lista se leyeron con detalle. Los binarios no se abrieron como imagen.

)
- `.dockerignore` — revisado: sí
- `.env.example` — revisado: sí
- `.github/workflows/ci.yml` — revisado: sí
- `.github/workflows/gitleaks.yml` — revisado: sí
- `.github/workflows/trufflehog.yml` — revisado: sí
- `.gitignore` — revisado: sí
- `.npmrc` — revisado: sí
- `.prettierignore` — revisado: sí
- `.prettierrc.json` — revisado: sí
- `.snyk` — revisado: sí
- `.sonarcloud.properties` — revisado: sí
- `.trivyignore` — revisado: sí
- `.vscode/settings.json` — revisado: sí
- `App.js` — revisado: sí
- `CONTEXTO.md` — revisado: sí
- `HANDOFF.md` — revisado: sí
- `README.md` — revisado: sí
- `app.json` — revisado: sí
- `app/_layout.tsx` — revisado: sí
- `app/index.tsx` — revisado: sí
- `assets/adaptive-icon.png` — revisado: sí
- `assets/favicon.png` — revisado: sí
- `assets/gems/amethyst.png` — revisado: sí
- `assets/gems/aquamarine.png` — revisado: sí
- `assets/gems/citrine.png` — revisado: sí
- `assets/gems/diamond.png` — revisado: sí
- `assets/gems/emerald.png` — revisado: sí
- `assets/gems/garnet.png` — revisado: sí
- `assets/gems/onyx.png` — revisado: sí
- `assets/gems/peridot.png` — revisado: sí
- `assets/gems/ruby.png` — revisado: sí
- `assets/gems/sapphire.png` — revisado: sí
- `assets/gems/topaz.png` — revisado: sí
- `assets/gems/tourmaline.png` — revisado: sí
- `assets/icon.png` — revisado: sí
- `assets/logo-source.png` — revisado: sí
- `assets/logo.png` — revisado: sí
- `assets/ranks/1.png` — revisado: sí
- `assets/ranks/10.png` — revisado: sí
- `assets/ranks/2.png` — revisado: sí
- `assets/ranks/3.png` — revisado: sí
- `assets/ranks/4.png` — revisado: sí
- `assets/ranks/5.png` — revisado: sí
- `assets/ranks/6.png` — revisado: sí
- `assets/ranks/7.png` — revisado: sí
- `assets/ranks/8.png` — revisado: sí
- `assets/ranks/9.png` — revisado: sí
- `assets/snack-icon.png` — revisado: sí
- `assets/splash-blank.png` — revisado: sí
- `assets/splash-icon.png` — revisado: sí
- `assets/wallets/bitget.png` — revisado: sí
- `assets/wallets/coinbase.png` — revisado: sí
- `assets/wallets/metamask.png` — revisado: sí
- `assets/wallets/okx.png` — revisado: sí
- `assets/wallets/other.png` — revisado: sí
- `assets/wallets/rabby.png` — revisado: sí
- `assets/wallets/rainbow.png` — revisado: sí
- `assets/wallets/safepal.png` — revisado: sí
- `assets/wallets/tokenpocket.png` — revisado: sí
- `assets/wallets/trust.png` — revisado: sí
- `babel.config.js` — revisado: sí
- `components/AccountOnboarding.tsx` — revisado: sí
- `components/AccountWorldCard.tsx` — revisado: sí
- `components/ActivateCreditSection.tsx` — revisado: sí
- `components/AdminAccess.tsx` — revisado: sí
- `components/AdminPanel.tsx` — revisado: sí
- `components/AdminStatusReadout.tsx` — revisado: sí
- `components/ApkIntegrityNote.tsx` — revisado: sí
- `components/AppLockGate.tsx` — revisado: sí
- `components/AppSection.tsx` — revisado: sí
- `components/AppText.tsx` — revisado: sí
- `components/AppWindow.tsx` — revisado: sí
- `components/AuthMethodPicker.tsx` — revisado: sí
- `components/AuthenticatorSetup.tsx` — revisado: sí
- `components/BalanceDisplay.tsx` — revisado: sí
- `components/BiometricLockSection.tsx` — revisado: sí
- `components/BrandLogo.tsx` — revisado: sí
- `components/BrandSplash.tsx` — revisado: sí
- `components/BusyLogo.tsx` — revisado: sí
- `components/CreditAccessBanner.tsx` — revisado: sí
- `components/CreditAccessGate.tsx` — revisado: sí
- `components/DemoModeBanner.tsx` — revisado: sí
- `components/DonateFounderSection.tsx` — revisado: sí
- `components/FameCanjeSection.tsx` — revisado: sí
- `components/FameLeaderboard.tsx` — revisado: sí
- `components/FundsConfirmHost.tsx` — revisado: sí
- `components/GraceMoraClock.tsx` — revisado: sí
- `components/HomeHub.tsx` — revisado: sí
- `components/HowTheAppWorks.tsx` — revisado: sí
- `components/LanguageSelector.tsx` — revisado: sí
- `components/LanguageWelcome.tsx` — revisado: sí
- `components/LegalDocuments.tsx` — revisado: sí
- `components/LegalWelcome.tsx` — revisado: sí
- `components/LinkWalletForm.tsx` — revisado: sí
- `components/LinkedWalletCard.tsx` — revisado: sí
- `components/LoanTierCard.tsx` — revisado: sí
- `components/LockSettings.tsx` — revisado: sí
- `components/LockedLoanCatalog.tsx` — revisado: sí
- `components/MilestoneBonusCatalog.tsx` — revisado: sí
- `components/ModeToggle.tsx` — revisado: sí
- `components/MovementHistory.tsx` — revisado: sí
- `components/NetworkStatusBanner.tsx` — revisado: sí
- `components/PasswordRulesHint.tsx` — revisado: sí
- `components/PodiumFrame.tsx` — revisado: sí
- `components/PoolSupportSection.tsx` — revisado: sí
- `components/ProfileAvatar.tsx` — revisado: sí
- `components/ProfileSettings.tsx` — revisado: sí
- `components/PublicFacePicker.tsx` — revisado: sí
- `components/PublicIdentityForm.tsx` — revisado: sí
- `components/RachaSection.tsx` — revisado: sí
- `components/RankFrame.tsx` — revisado: sí
- `components/RankGem.tsx` — revisado: sí
- `components/RankLadder.tsx` — revisado: sí
- `components/RankMedal.tsx` — revisado: sí
- `components/ReferralBranch.tsx` — revisado: sí
- `components/ReferralHistory.tsx` — revisado: sí
- `components/ReferralSection.tsx` — revisado: sí
- `components/ReservaSection.tsx` — revisado: sí
- `components/ScreenGuard.tsx` — revisado: sí
- `components/SecretInput.tsx` — revisado: sí
- `components/SecuritySettings.tsx` — revisado: sí
- `components/SettingsButton.tsx` — revisado: sí
- `components/SponsorPoolButton.tsx` — revisado: sí
- `components/ThemeToggle.tsx` — revisado: sí
- `components/TokenSelector.tsx` — revisado: sí
- `components/TransferWalletsModal.tsx` — revisado: sí
- `components/UserMetrics.tsx` — revisado: sí
- `components/UsernameSection.tsx` — revisado: sí
- `components/WalletFailedEscape.tsx` — revisado: sí
- `components/WalletMark.tsx` — revisado: sí
- `components/WalletSection.tsx` — revisado: sí
- `components/icons.tsx` — revisado: sí
- `constants/altaConfig.ts` — revisado: sí
- `constants/appLinks.ts` — revisado: sí
- `constants/brand.ts` — revisado: sí
- `constants/arbitrum.ts` — revisado: sí
- `constants/commissions.ts` — revisado: sí
- `constants/compatibleWallets.ts` — revisado: sí
- `constants/contractConfig.ts` — revisado: sí
- `constants/deployedAddresses.ts` — revisado: sí
- `constants/fama.ts` — revisado: sí
- `constants/famaConfig.ts` — revisado: sí
- `constants/feeConfig.ts` — revisado: sí
- `constants/loanTiers.ts` — revisado: sí
- `constants/podium.ts` — revisado: sí
- `constants/racha.ts` — revisado: sí
- `constants/ranks.ts` — revisado: sí
- `constants/reputation.ts` — revisado: sí
- `constants/reserva.ts` — revisado: sí
- `constants/reservaConfig.ts` — revisado: sí
- `constants/rpcConfig.ts` — revisado: sí
- `constants/support.ts` — revisado: sí
- `constants/tokens.ts` — revisado: sí
- `contracts/LoanLadder.sol` — revisado: sí
- `contracts/QuatriviumAlta.sol` — revisado: sí
- `contracts/QuatriviumApk.sol` — revisado: sí
- `contracts/QuatriviumCredit.sol` — revisado: sí
- `contracts/QuatriviumFamaCaja.sol` — revisado: sí
- `contracts/QuatriviumLeveling.sol` — revisado: sí
- `contracts/QuatriviumReserva.sol` — revisado: sí
- `contracts/interfaces/AggregatorV3Interface.sol` — revisado: sí
- `contracts/interfaces/IQuatriviumFamaCaja.sol` — revisado: sí
- `contracts/libraries/LoanTierSeed.sol` — revisado: sí
- `contracts/libraries/QuatriviumFamaLib.sol` — revisado: sí
- `contracts/libraries/Usuario.sol` — revisado: sí
- `contracts/mocks/CreditViewMock.sol` — revisado: sí
- `contracts/mocks/ERC20Mock.sol` — revisado: sí
- `contracts/mocks/MockV3Aggregator.sol` — revisado: sí
- `contracts/test/QuatriviumCreditHarness.sol` — revisado: sí
- `docker-compose.sonar.yml` — revisado: sí
- `eas.json` — revisado: sí
- `eslint.config.js` — revisado: sí
- `forge-test/QuatriviumAudit.t.sol` — revisado: sí
- `forge-test/QuatriviumBlindajes.t.sol` — revisado: sí
- `forge-test/QuatriviumCredit.t.sol` — revisado: sí
- `forge-test/QuatriviumFase3.t.sol` — revisado: sí
- `forge-test/QuatriviumInvariant.t.sol` — revisado: sí
- `forge-test/QuatriviumReserva.t.sol` — revisado: sí
- `foundry.toml` — revisado: sí
- `hardhat.config.cjs` — revisado: sí
- `hooks/useEquippedFrame.ts` — revisado: sí
- `hooks/useFameLeaderboard.ts` — revisado: sí
- `hooks/useHomeHandlers.ts` — revisado: sí
- `hooks/useLiveCooldown.ts` — revisado: sí
- `hooks/useLoanPaymentReminders.ts` — revisado: sí
- `hooks/usePendingInvite.ts` — revisado: sí
- `hooks/useReferralNetwork.ts` — revisado: sí
- `hooks/useScreenScroll.ts` — revisado: sí
- `hooks/useSendCooldown.ts` — revisado: sí
- `hooks/useVerificationFee.ts` — borrado: nadie lo importaba y `pagarVerificacion` solo acepta a Alta.
- `hooks/useWalletLevel.ts` — revisado: sí
- `hooks/useWeb3Balances.ts` — revisado: sí
- `hooks/useWeb3Transactions.ts` — revisado: sí
- `i18n/LanguageContext.tsx` — revisado: sí
- `i18n/gap-translations.json` — revisado: sí
- `i18n/languages.ts` — revisado: sí
- `i18n/legalCopy.ts` — revisado: sí
- `i18n/legalExtras.ts` — revisado: sí
- `i18n/locales/ar.json` — revisado: sí
- `i18n/locales/bn.json` — revisado: sí
- `i18n/locales/de.json` — revisado: sí
- `i18n/locales/en.json` — revisado: sí
- `i18n/locales/es.json` — revisado: sí
- `i18n/locales/fr.json` — revisado: sí
- `i18n/locales/hi.json` — revisado: sí
- `i18n/locales/id.json` — revisado: sí
- `i18n/locales/it.json` — revisado: sí
- `i18n/locales/ja.json` — revisado: sí
- `i18n/locales/ko.json` — revisado: sí
- `i18n/locales/pt.json` — revisado: sí
- `i18n/locales/ru.json` — revisado: sí
- `i18n/locales/tr.json` — revisado: sí
- `i18n/locales/ur.json` — revisado: sí
- `i18n/locales/vi.json` — revisado: sí
- `i18n/locales/zh.json` — revisado: sí
- `i18n/translations.ts` — revisado: sí
- `index.js` — revisado: sí
- `metro.config.js` — revisado: sí
- `package-lock.json` — revisado: sí
- `package.json` — revisado: sí
- `plugins/withQuatriviumAndroidSecurity.js` — revisado: sí
- `polyfills.js` — revisado: sí
- `profile/ProfileContext.tsx` — revisado: sí
- `remappings.txt` — revisado: sí
- `scripts/_preflight_mainnet.cjs` — revisado: sí
- `scripts/adminTotp.mjs` — revisado: sí
- `scripts/apply-i18n-leftovers.mjs` — revisado: sí
- `scripts/arbitrumNetworks.cjs` — revisado: sí
- `scripts/check-external-services.mjs` — revisado: sí
- `scripts/check-i18n.mjs` — revisado: sí
- `scripts/check-production.mjs` — revisado: sí
- `scripts/deploy-arbitrum-sovereign.cjs` — revisado: sí
- `scripts/deploy-mainnet-nuevo.cjs` — revisado: sí
- `scripts/deploy-reserva.cjs` — revisado: sí
- `scripts/deploy-testnet-nuevo.cjs` — revisado: sí
- `scripts/deploy.cjs` — revisado: sí
- `scripts/fetch-wallet-logos.py` — revisado: sí
- `scripts/linkCredit.cjs` — revisado: sí
- `scripts/patch-i18n-leftovers-asia.mjs` — revisado: sí
- `scripts/patch-i18n-leftovers-east.mjs` — revisado: sí
- `scripts/patch-i18n-leftovers-rtl.mjs` — revisado: sí
- `scripts/patch-i18n-leftovers.mjs` — revisado: sí
- `scripts/prepare-production-local.mjs` — revisado: sí
- `scripts/run-full-cyber-audit.sh` — revisado: sí
- `scripts/run-slither-wsl.sh` — revisado: sí
- `scripts/run-slither.mjs` — revisado: sí
- `scripts/run-snyk.mjs` — revisado: sí
- `scripts/run-sonar.mjs` — revisado: sí
- `scripts/scan-mobile.mjs` — revisado: sí
- `scripts/security-check.mjs` — revisado: sí
- `scripts/seed-testnet.cjs` — revisado: sí
- `scripts/setup-safe-admin.cjs` — revisado: sí
- `scripts/simulateTx.js` — revisado: sí
- `scripts/spawnEnv.mjs` — revisado: sí
- `scripts/trivy-lock.sh` — revisado: sí
- `scripts/verify-totp.mjs` — revisado: sí
- `scripts/zap-health-wsl.sh` — revisado: sí
- `services/accountReset.ts` — revisado: sí
- `services/accountUsername.ts` — revisado: sí
- `services/appLock.ts` — revisado: sí
- `services/appWallet.ts` — revisado: sí
- `services/authPrefs.ts` — revisado: sí
- `services/authenticator.ts` — revisado: sí
- `services/contactLock.ts` — revisado: sí
- `services/deviceBinding.ts` — revisado: sí
- `services/deviceClaim.ts` — revisado: sí
- `services/equippedFrame.ts` — revisado: sí
- `services/fameLeaderboard.ts` — revisado: sí
- `services/fundsConfirm.ts` — revisado: sí
- `services/linkedWallet.ts` — revisado: sí
- `services/movementHistory.ts` — revisado: sí
- `services/padrinoSettle.ts` — revisado: sí
- `services/quatriviumCreditService.ts` — revisado: sí
- `services/referralNetwork.ts` — revisado: sí
- `services/reservaDemoStore.ts` — revisado: sí
- `services/reservaService.ts` — revisado: sí
- `services/savedSession.ts` — revisado: sí
- `services/sponsorLock.ts` — revisado: sí
- `services/userProfile.ts` — revisado: sí
- `services/verificationFeeReceipt.ts` — borrado: solo lo usaba ese hook.
- `services/walletAuth.ts` — revisado: sí
- `services/walletHandoff.ts` — borrado: la app ya no abre una billetera externa.
- `services/walletOpenEscape.ts` — revisado: sí
- `services/walletSession.ts` — revisado: sí
- `slither.config.json` — revisado: sí
- `sonar-project.properties` — revisado: sí
- `store-assets/.well-known/assetlinks.json` — revisado: sí
- `store-assets/privacy-policy.html` — revisado: sí
- `store-assets/terms-of-service.html` — revisado: sí
- `stubs/ws-stub.js` — revisado: sí
- `stubs/zlib-stub.js` — revisado: sí
- `test/accountWorld.test.js` — revisado: sí
- `test/accounting.test.js` — revisado: sí
- `test/alta-registro.test.js` — revisado: sí
- `test/audit-fixes.test.js` — revisado: sí
- `test/audit-reads.test.js` — revisado: sí
- `test/brand-splash.test.js` — revisado: sí
- `test/circuitBreaker.test.js` — revisado: sí
- `test/commission-levels.test.js` — revisado: sí
- `test/contract-abi.test.js` — revisado: sí
- `test/cuotas.test.js` — revisado: sí
- `test/cyber-hardening.test.js` — revisado: sí
- `test/destroy.test.js` — revisado: sí
- `test/equipped-frame.test.js` — revisado: sí
- `test/fama-canje.test.js` — revisado: sí
- `test/fame-rankings.test.js` — revisado: sí
- `test/fase3-seguro-apk.test.js` — revisado: sí
- `test/fase4-app.test.js` — revisado: sí
- `test/fundador-cobro.test.js` — revisado: sí
- `test/hardening-security.test.js` — revisado: sí
- `test/hardening.test.js` — revisado: sí
- `test/helpers.cjs` — revisado: sí
- `test/identity.test.js` — revisado: sí
- `test/invite-code.test.js` — revisado: sí
- `test/kyc.test.js` — revisado: sí
- `test/legal-consent.test.js` — revisado: sí
- `test/levelProgress.test.js` — revisado: sí
- `test/liquidation.test.js` — revisado: sí
- `test/loanLevels.test.js` — revisado: sí
- `test/mlm.test.js` — revisado: sí
- `test/money-invariants.test.js` — revisado: sí
- `test/morosity.test.js` — revisado: sí
- `test/network-worlds.test.js` — revisado: sí
- `test/origination-cupo.test.js` — revisado: sí
- `test/peg.test.js` — revisado: sí
- `test/racha.test.js` — revisado: sí
- `test/referral-earnings.test.js` — revisado: sí
- `test/reserva.test.js` — revisado: sí
- `test/save-changes.test.js` — revisado: sí
- `test/screen-copy.test.js` — revisado: sí
- `test/secret-box.test.js` — revisado: sí
- `test/security-audit-fixes.test.js` — revisado: sí
- `test/security.test.js` — revisado: sí
- `test/sequencer-gracia.test.js` — revisado: sí
- `test/soberania-fase1.test.js` — revisado: sí
- `test/sponsor-lock.test.js` — revisado: sí
- `test/wallet-link-reject.test.js` — revisado: sí
- `test/wallet-link-sign.test.js` — revisado: sí
- `theme/ThemeContext.tsx` — revisado: sí
- `theme/androidText.ts` — revisado: sí
- `theme/palette.ts` — revisado: sí
- `theme/patchAndroidText.ts` — revisado: sí
- `trivy.yaml` — revisado: sí
- `tsconfig.json` — revisado: sí
- `tsconfig.sonar.json` — revisado: sí
- `utils/accountEntry.ts` — revisado: sí
- `utils/adminProposal.ts` — revisado: sí
- `utils/appDeepLink.ts` — revisado: sí
- `utils/appNotice.ts` — revisado: sí
- `utils/biometricStatus.ts` — revisado: sí
- `utils/copyText.ts` — revisado: sí
- `utils/creditCooldown.ts` — revisado: sí
- `utils/creditGates.ts` — revisado: sí
- `utils/debtReminders.ts` — revisado: sí
- `utils/emailPolicy.ts` — revisado: sí
- `utils/fameRankings.ts` — revisado: sí
- `utils/fameRoster.ts` — revisado: sí
- `utils/formatters.ts` — revisado: sí
- `utils/founderWallet.ts` — revisado: sí
- `utils/graceClock.ts` — revisado: sí
- `utils/historyWorld.ts` — revisado: sí
- `utils/inviteCode.ts` — revisado: sí
- `utils/legacyStorage.ts` — revisado: sí
- `utils/legalConsent.ts` — revisado: sí
- `utils/loanPaidMark.ts` — revisado: sí
- `utils/moraHistory.ts` — revisado: sí
- `utils/passwordPolicy.ts` — revisado: sí
- `utils/pendingDeepLink.ts` — revisado: sí
- `utils/pickerHold.ts` — revisado: sí
- `utils/pinPolicy.ts` — revisado: sí
- `utils/rankingDivisions.ts` — revisado: sí
- `utils/referralEarnings.ts` — revisado: sí
- `utils/referralPages.ts` — revisado: sí
- `utils/referralSearch.ts` — revisado: sí
- `utils/referralTree.ts` — revisado: sí
- `utils/safeFetch.ts` — revisado: sí
- `utils/safeOpenUrl.ts` — revisado: sí
- `utils/sanitize.ts` — revisado: sí
- `utils/secretBox.ts` — revisado: sí
- `utils/secretBoxAes.d.ts` — revisado: sí
- `utils/secretBoxAes.js` — revisado: sí
- `utils/sovereignSurface.ts` — revisado: sí
- `utils/sponsorLock.ts` — revisado: sí
- `utils/storeSlot.ts` — revisado: sí
- `utils/totp.ts` — revisado: sí
- `utils/txErrors.ts` — revisado: sí
- `utils/unsavedChanges.ts` — revisado: sí
- `utils/usernamePolicy.ts` — revisado: sí
- `utils/waitMined.ts` — revisado: sí
- `utils/walletVaultPolicy.ts` — revisado: sí
- `wallet/AppModeContext.tsx` — revisado: sí
- `wallet/AppWalletContext.tsx` — revisado: sí
- `wallet/appModePersist.ts` — revisado: sí
- `web/.well-known/assetlinks.json` — revisado: sí
- `web/icon.png` — revisado: sí
- `web/index.html` — revisado: sí
- `web/invite/index.html` — revisado: sí
