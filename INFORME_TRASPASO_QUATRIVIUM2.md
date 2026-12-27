# QUATRIVIUM-2: informe de traspaso completo

**Fecha:** domingo 29 de noviembre de 2026, 1:10 p. m., hora de Caracas (UTC-4).
**Para:** el asistente que continúe el trabajo con Jose Maria Toledo.
**Dónde quedamos:** hay cinco PR abiertos y apilados en QUATRIVIUM-2. Ninguno está fusionado. El último es el PR #5 (`463438a`), con el CI en verde (12 de 12 checks). El repositorio original QUATRIVIUM no se ha modificado. La edición de textos (QUA-7) está pausada en la pantalla **Inicio**, a la espera de que Jose diga «siguiente».

> **Fuentes y nivel de verificación**
>
> Cada dato lleva su origen. Lo marcado con ⚠️ **NO VERIFICADO** no se pudo comprobar en una fuente primaria.
>
> 1. **Repositorios (verificado hoy, 29 nov, alrededor de la 1:05 p. m. hora de Caracas):** API pública de GitHub (PR, cuerpos, check-runs) y clones espejo en `/workspace/verify/QUATRIVIUM.git` y `/workspace/verify/QUATRIVIUM-2.git`, actualizados hoy con `git fetch`. Sirven para las SHA, los diffs, los commits y el estado del CI.
> 2. **Registros locales de verificación:** `/workspace/verify/logs/<sha>/` (pruebas, compilación, auditoría npm, forge) y `/workspace/verify/review.md` (revisión línea por línea).
> 3. **Transcripción del primer agente en la nube** (`bc-0e4acedf-79ef-5ad9-8b81-6bca6c5f3d2a`, ramas `*-3d2a`): `/workspace/cloud-agent-transcripts/bc-0e4acedf-79ef-5ad9-8b81-6bca6c5f3d2a.jsonl`. Contiene las instrucciones textuales que se le dieron y sus informes.
> 4. **Archivos de textos:** `/workspace/textos_chat/parte_01..11.md`, los artefactos del agente `bc-47da4d75` en `/cursor/stores/bc-47da4d75-b89a-531e-9279-6ab11c6efe63/artifacts/` y los adjuntos del bot.
> 5. **Memoria del bot (RecallMemory).**
> 6. **Resumen del chat principal que recibí del agente padre.**
>    - ⚠️ **No pude leer la transcripción literal del chat principal con Jose**: la herramienta solo da acceso a la sesión propia.
>    - ⚠️ **Tampoco tuve la herramienta de tareas** (ListTrackedTasks).
>    - Por eso, los estados de QUA-1…QUA-11 y las frases textuales de Jose (t70u–t95u) salen de ese resumen, no de la fuente.
>    - Los textos aprobados de QUA-7 están copiados palabra por palabra en la sección 7.3. Hay que aplicarlos por clave, no por número de fila.
>
> No incluye secretos. El ID de WalletConnect/Reown aparece solo como `54…ec`.

> **Nota de estado (26 de diciembre de 2026).** Este informe es una foto del 29 de noviembre: los cinco PR apilados y las ramas `cursor/*` son historia. La rama de trabajo es `main`. Desde entonces el alta es de 15 LUSD, la mora y la liquidación esperan 30 días (la liquidación cobra el 5 % de lo cubierto, con tope en el fondo de seguro), el canje de fama de red es a 500 por 1 LUSD, el fundador no cobra fama de red, y la clasificación vive en `contracts/QuatriviumRanking.sol` con cuatro tablas de 400 puestos en divisiones de cien, puntos por el puesto, hucha de premios (25 % del neto que entra al fondo) y reclamo por botón. Los números vigentes están en `README.md`, `HANDOFF.md` y en la «Quinta pasada» de `AUDITORIA.md`: Credit 23515 bytes (1061 libres), Hardhat 526 en verde, Foundry 94 en verde. Nada está desplegado.

---

## Índice

0. Instrucciones rápidas para quien continúe
1. Contexto del proyecto
2. Reglas permanentes de Jose
3. Decisiones de negocio (y dónde están en el código)
4. Mapa de ramas y PR, con SHA, cambios y CI
5. Verificaciones hechas y resultados
6. Detalle de la limpieza (PR #4)
7. Edición de textos (QUA-7)
8. Pendientes que dependen de Jose
9. Rutas, IDs y herramientas
10. Próximos pasos recomendados
11. Huecos de este informe

---

## 0. Instrucciones rápidas para quien continúe

1. Escribe a Jose **siempre en español**, también en los avisos que llegan después de una tarea en segundo plano. Ya corrigió dos o tres respuestas en inglés (t98u y t100u). Sé breve y concreto.
2. **No modifiques QUATRIVIUM** (`usercardjoke1036991-star/QUATRIVIUM`). Solo se lee. Todo se hace en **QUATRIVIUM-2**.
3. **No fusiones, no despliegues, no toques mainnet y no crees la Safe real** sin una orden explícita de Jose. Nada de force-push ni de reescribir historial.
4. **Verifica todo antes de afirmarlo**. Jose insiste: «todo antes de nada debe ser verificado para estar seguro nada de supocisiones».
5. Lo siguiente según el chat:
   - **a)** Jose revisa el [PR #5](https://github.com/usercardjoke1036991-star/QUATRIVIUM-2/pull/5) (CI 12/12 en verde) y los PR #1–#4.
   - **b)** Retomar los textos (QUA-7) en **Inicio (filas 262–370)**, pero solo cuando Jose diga «siguiente». No pases de pantalla sin preguntar.
6. La rama de trabajo más avanzada es `cursor/mora-diaria-safe-fe63` (PR #5, `463438a`). Cualquier rama nueva debe salir de ahí, salvo que Jose diga otra cosa.

---

## 1. Contexto del proyecto

| Elemento | Valor (verificado en `463438a` salvo indicación) |
|---|---|
| Producto | **Quatrivium Finance**: app de línea de crédito en **LUSD** sobre **Arbitrum One** (chainId **42161**). Prueba en **Arbitrum Sepolia** (421614). |
| App | Expo / React Native / TypeScript. `app.json`: name «Quatrivium Finance», slug y scheme `quatrivium-sovereign`, **owner `magnotechnologies`**, versión 1.0.2, paquete Android `com.quatrivium.sovereign`. Arranque: `index.js` → `App.js` → `app/index.tsx` (HomeScreen). No usa expo-router: es una sola pantalla con «salas». |
| Esquema `exp+magno` | El plugin `plugins/withQuatriviumAndroidSecurity.js:172` lo **elimina** del manifiesto (`tools:node="remove"`). Jose decidió no tocar el owner ni ese esquema. |
| Bloqueo y desbloqueo | `components/AppLockGate.tsx` (PIN, huella o rostro, contraseña, autenticador, frase de recuperación). |
| Idiomas | `i18n/locales/*.json`: **17 idiomas**, **890 claves** iguales en todos (tras el PR #4; eran 966 en `9a9153c` y 926 tras el PR #3). |
| Contratos | `contracts/QuatriviumCredit.sol` (núcleo), `QuatriviumLeveling.sol`, `QuatriviumReserva.sol`, `QuatriviumAlta.sol`, `QuatriviumApk.sol`, `QuatriviumFamaCaja.sol`, `LoanLadder.sol` (no se despliega; solo lo usa un test), librerías e interfaces. `scripts/deploySovereign.cjs` despliega Fama, Credit, Reserva, Alta y Apk. |
| Compilación | Hardhat y Foundry en **EVM `paris`** (sin PUSH0), con `cbor_metadata=false` en Foundry. Mismo hash de `deployedBytecode` en los dos. |
| Token | **Solo LUSD**, fijado en el constructor. LUSD en Arbitrum One: `0x93b346b6BC2548dA6A1E7d98E9a421B42541425b` (comentario del contrato, línea 31). |
| Billetera | La billetera nace en el teléfono (BIP-39, 24 palabras). Se quitó WalletConnect/Reown en el original (commit `370b961`). La dirección de retiro se vincula con una **transferencia de prueba de LUSD** que confirman **2 RPC** con **20 confirmaciones** (`services/linkChallenge.ts`, `LINK_CONFIRMATIONS = 20`). |
| Feed del sequencer | `0xFdB631F5EE196F0ed6FAa767959853A9F217697D` (Chainlink L2 Sequencer Uptime, Arbitrum One). El despliegue lo valida con `assertOfficialSequencerCode`. |

### Historia breve de los repos

- **QUATRIVIUM** (original, solo lectura): `main` = `e0e321c` (8 nov 2026), una referencia antigua. La rama más avanzada es `cursor/soberania-contratos-8e15` = `9a9153c` (27 nov 2026, 1:15 a. m., hora de Caracas). Hay respaldos `respaldo/2026-11-19-main-e0e321c` y `respaldo/2026-11-19-pr1-d7bff24` y dos tags `respaldo-*`. En el original hay un PR #1 abierto (`cursor/soberania-contratos-8e15` → `main`).
- **QUATRIVIUM-2** (de trabajo): creado el 25 nov 2026.
  - El agente en la nube `bc-0e4acedf` copió todas las ramas y tags con su historial.
  - `main` se reemplazó a la fuerza una sola vez, en la copia inicial, para quitar el README autogenerado `169391a`, con permiso dentro de la tarea de copia. Árbol de `main` = `8aa1d6d…`, idéntico al original.
  - El 28 nov se trajo en fast-forward el avance `d7bff24` → `9a9153c` (3 commits: `370b961`, `028d6d5`, `9a9153c`).
- **Verificado hoy:** las 6 refs de QUATRIVIUM (4 ramas y 2 tags) son **idénticas** en QUATRIVIUM-2. QUATRIVIUM no tiene commits nuevos después de `9a9153c`. QUATRIVIUM-2 solo añade las 5 ramas de los PR #1–#5.

---

## 2. Reglas permanentes de Jose

| # | Regla | Origen |
|---|---|---|
| 1 | «Quatrivium se puede leer y analizar pero no tocar todo se hará en quatrivium 2». «Pero no modifiques quatrivium solo analiza» (t93u). | Chat y memoria del bot |
| 2 | «Todo antes de nada debe ser verificado para estar seguro nada de supocisiones» (t85u). «Verifica eso en profundidad sin supocisiones» (t89u). | Chat |
| 3 | Fusionar a `main`, desplegar, operar en mainnet y crear la Safe real: **solo por orden de Jose**. | Chat e instrucciones a los agentes |
| 4 | Nunca imprimir el ID completo de WalletConnect/Reown. Solo `54…ec`. Ya es público en el historial de `main` (antes de `370b961`). | Chat e instrucciones |
| 5 | Sin force-push y sin reescribir historial. | Chat e instrucciones |
| 6 | `main` es solo una referencia antigua: «no significa que Main del pasado mande» (t91u). Se trabaja sobre la cadena de ramas más avanzada. | Chat |
| 7 | No pasar a la siguiente pantalla de textos sin preguntar. Jose se quejó: «estamos avanzado por las pantallas sin que me preguntarás?» (t83u). Hay que esperar «siguiente». | Chat |
| 8 | Responder **siempre en español**. | Memoria (`/bot/rules`) y t98u/t100u |
| 9 | Owner de Expo `magnotechnologies` y esquema `exp+magno`: no se cambian (decidido el 28 nov). | Memoria |
| 10 | No preparar un paquete de auditoría externa (instrucción al agente del 28 nov). La auditoría externa sigue pendiente como recomendación antes de usar dinero real. | Transcripción del agente |
| 11 | Trabajo de vídeo **pausado** por Jose. No se retoma sin que lo pida. | Transcripción del agente |

### Reglas de redacción de textos (QUA-7)

- Los textos deben coincidir con lo que hace el código y sonar profesionales.
- Nunca decir «anónimo/anónima» ni «descentralizada».
- No mencionar funciones que la app no tiene, ni ausencias (por ejemplo «no pedimos correo», verificación de edad o foto de documento).
- No mencionar «cuentas antiguas de 12 palabras».
- No usar redacción de seguridad alarmista (t70u).
- Las menciones al teléfono se deciden caso por caso: «Depende ahí vamos viendo lo del teléfono».
- Las ediciones se reúnen pantalla a pantalla y **se aplican todas juntas al final, palabra por palabra**, en una rama aparte sobre la punta más reciente. Hoy esa punta es el PR #5.

---

## 3. Decisiones de negocio

| Decisión | Estado en el código (`463438a`) |
|---|---|
| Quien no paga **no puede volver a pedir** mientras tenga deuda. | `QuatriviumCredit.sol:506` `require(!_inhabilitado(msg.sender), "usuario moroso")`. |
| **Un crédito activo** a la vez. | `:507` `require(montoActivo == 0, "loan already active")`. |
| **48 h** entre créditos. | `:40` `COOLDOWN_PRESTAMO = 48 hours`. |
| **No se baja de nivel** al moroso. | Sin código que reduzca el nivel (verificado en la revisión). |
| **30 días de gracia** desde el vencimiento. Después, **200 puntos de reputación una sola vez** y luego **10 puntos por día y por nivel**. | `:43` `GRACIA_MORA = 30 days`. `:44` `FAMA_POR_DIA_MORA = 10`. `:297` `penalizacionPorMora = 200`. La quita fija está en `_aplicarCastigoReputacionMora` (~`:864-871`), con la marca `castigoReputacionHecho`. La diaria está en `_aplicarPenalizacionDiaria` (~`:840-847`), con `moraDiasCobrados`. Pagar todo antes del día 30 evita la quita. |
| **Liquidación a las 48 h**, sin premio para quien liquida. **La deuda sigue.** | `:41` `LIQUIDACION_GRACIA = 48 hours`, más el tiempo caído del sequencer y una hora (`:934`). En `:961`, la quita de 200 no sale a las 48 h. |
| Cambio aprobado el 28 nov: la quita de 200 pasa de la liquidación (48 h) al día 30. | Hecho en el PR #1. |
| **Solo LUSD.** | Token fijado en el constructor. El selector de la app devuelve solo LUSD (PR #4). |
| `LINK_CONFIRMATIONS = 20` | Se mantiene. `services/linkChallenge.ts:19`, con un comentario: en Arbitrum, más bloques L2 no añaden finalidad. La defensa es que 2 RPC coincidan en el `Transfer` exacto. |
| Fundador en 42161 = **Safe 2 de 3**. | `scripts/deploySovereign.cjs` `assertFounderWallet`. Tras el PR #5 exige umbral **2** y **exactamente 3** firmantes, y aborta si no responde como Safe. En 31337 y 421614 no se aplica. |
| **1000 niveles**, de 1 a 1 000 000 LUSD. | `:18`, `:47` `MAX_NIVEL_TOTAL = 1000`. |
| **Alta de 4 LUSD**, una vez (1 fundador, 1 Reserva, 1 apartado del invitador, 1 sello). | `:19`. `constants/altaConfig.ts` `CREDIT_ALTA_LUSD = 4`. |
| **Reserva**: desde el nivel 10, 30 días, hasta el 12 % anual (no garantizado). | `QuatriviumReserva.sol:33` `LOCK = 30 days`, `:34` `MAX_APY_BP = 1200`, `:38` `NIVEL_MINIMO = 10`. |
| Quita perezosa: la de 200 solo se aplica cuando alguien llama al contrato después del día 30. No hay keeper. | Aceptado como regla de negocio en el PR #3 (Jose no pidió un keeper). ⚠️ Decisión no reconfirmada explícitamente. |

---

## 4. Mapa de ramas y PR (QUATRIVIUM-2)

Todos los PR están **abiertos y sin fusionar** (verificado con la API hoy). Cada uno apunta a la rama del anterior. La cadena parte de `cursor/soberania-contratos-8e15` (`9a9153c`).

```
main (e0e321c, referencia antigua; no se usa como base)
cursor/soberania-contratos-8e15  9a9153c  (idéntica al original)
 └─ PR #1 cursor/paris-mora-safe-3d2a         4d498d2
     └─ PR #2 cursor/scans-sepolia-3d2a       cdfb110
         └─ PR #3 cursor/auditoria-completa-3d2a  1c66cf2
             └─ PR #4 cursor/limpieza-restos-antiguos-fe63  6c23b5d
                 └─ PR #5 cursor/mora-diaria-safe-fe63      463438a   ← punta de trabajo
```

| PR | Título | Creado (hora de Caracas) | Commits | Archivos | +/− | CI de la punta |
|---|---|---|---|---|---|---|
| [#1](https://github.com/usercardjoke1036991-star/QUATRIVIUM-2/pull/1) | Paris único, quita de reputación a los 30 días y fundador contrato | 28 nov, 12:16 p. m. | 2 (`6db3ab0`, `4d498d2`) | 17 | +301/−751 | 4/4 verdes. Solo Gitleaks y TruffleHog: el CI principal no corría en esa base. |
| [#2](https://github.com/usercardjoke1036991-star/QUATRIVIUM-2/pull/2) | Slither, pbkdf2 3.1.7 y script de Sepolia | 28 nov, 1:05 p. m. | 1 (`cdfb110`) | 6 | +169/−8 | 4/4 verdes (solo escaneos de secretos). |
| [#3](https://github.com/usercardjoke1036991-star/QUATRIVIUM-2/pull/3) | Auditoría: liquidación del día 30, claves muertas y esquema de la app | 28 nov, 1:26 p. m. | 7 | 36 | +159/−760 | 8/8 verdes (Hardhat, TypeScript, Foundry, Slither y escaneos). |
| [#4](https://github.com/usercardjoke1036991-star/QUATRIVIUM-2/pull/4) | Quita restos que la app ya no usa | 29 nov, 9:39 a. m. | 1 (`6c23b5d`) | 86 | +135/−3198 | 4/4 verdes (solo escaneos: el CI principal no corría en esa base). |
| [#5](https://github.com/usercardjoke1036991-star/QUATRIVIUM-2/pull/5) | Cobra la mora diaria al pagar y exige el Safe 2 de 3 | 29 nov, 11:55 a. m. | 3 (`b541dc6`, `d5d0847`, `463438a`) | 8 | +144/−53 | **12/12 verdes**: Hardhat, TypeScript, Foundry, Slither, Gitleaks y TruffleHog, en push y en PR. Terminó a las 12:53 p. m. |

Los PR #1–#3 los hizo el agente `bc-0e4acedf` (sufijo `3d2a`). Los PR #4–#5 los hizo el agente `bc-47da4d75` (sufijo `fe63`).

### 4.1 PR #1: `cursor/paris-mora-safe-3d2a` (`9a9153c` → `4d498d2`)

- **Mismo bytecode:**
  - `hardhat.config.cjs` fija `evmVersion: 'paris'`.
  - `foundry.toml` pasa de `cancun` a `evm_version = "paris"` y `cbor_metadata = false`.
  - El hash del `deployedBytecode` coincide en Credit, Reserva y el harness.
- **Quita de 200 al día 30:**
  - En `contracts/QuatriviumCredit.sol` hay un nuevo mapping `castigoReputacionHecho` y una nueva función `_aplicarCastigoReputacionMora`.
  - Se llama desde `_pagarComo`, `_aplicarPenalizacionDiaria`, `marcarMorosoSiVencido` y `liquidate`.
  - `_limpiarPrestamo` borra la marca.
  - La quita ya no ocurre a las 48 h dentro de `liquidate`.
  - El contrato no es actualizable (no hay proxy), así que el layout de almacenamiento no importa.
- **Fundador en 42161:** `scripts/deploySovereign.cjs` exige que el admin 0 tenga código. Si respondía como Safe, pedía umbral de al menos 2 y al menos 3 firmantes; un contrato que no respondía como Safe se aceptaba. Ese chequeo blando se corrigió en el PR #5.
- **Pruebas:**
  - El feed del sequencer tiene pruebas (`test/deploy-sovereign.test.js`): sin código, respuesta corta y respuesta válida.
  - La regla de mora tiene pruebas en `test/morosity.test.js`, `forge-test/QuatriviumTanda2.t.sol` y `QuatriviumPolvo.t.sol`.
- **`LINK_CONFIRMATIONS`:** sigue en 20, con un comentario que explica el motivo.
- **Limpieza:**
  - `.gitleaks.toml` admite el LUSD público y los nombres de casilla `qc_totp_…`. `.gitleaksignore` ya no usa fingerprints.
  - `i18n/gap-translations.json` −56 claves (quedan 286).
  - `scripts/run-slither.mjs` ya no habla de Magno.
  - Se actualizaron AUDITORIA, HANDOFF, CONTEXTO y README. El ID `54…ec` se trata como público.
- **Medición del agente:** Hardhat 515/0, Forge 93/0, invariantes 256 corridas, 204 800 llamadas, 0 reversiones. Credit 23 151 bytes (1425 libres de 24 576), Reserva 10 114, harness 24 356 (220 libres). Gas de un pago de 40 generaciones: 1 253 797.

### 4.2 PR #2: `cursor/scans-sepolia-3d2a` (`4d498d2` → `cdfb110`)

- Slither 0.11.6 sobre el bytecode Paris: **25 hallazgos, 0 altos, 0 medios** (15 bajos y 10 de optimización), todos clasificados.
  - Aceptados: `missing-zero-check` 3, `calls-loop` 2, `reentrancy-events` 5 y `return-bomb` 1.
  - Falso positivo: `reentrancy-benign` 4.
  - Optimizaciones sin aplicar: `constable-states` 2 e `immutable-states` 8.
- `pbkdf2` 3.1.6 → **3.1.7** (override). `npm audit` pasa de 34 a **33** (5 bajos, 27 moderados, 1 alto, 0 críticos). El alto es `image-size`: subirlo rompe Metro. No se aplicó `npm audit fix` completo porque subiría Hardhat a 2.30 y movería Expo.
- Nuevo `scripts/deploy-sepolia-trial.cjs`:
  - Solo funciona en 421614 y aborta si `chainId` = 42161.
  - Despliega un ERC20 de prueba, un feed de prueba, una Safe 2 de 3 de ensayo y el protocolo con el script soberano.
  - Las claves de prueba están en `.env.sepolia.keys.json`, ignorado por `.gitignore:40` y nunca impreso.
- **Sepolia no se pudo ejecutar:**
  - El deployer `0x7B333BCCAb4af336D4588c7A5B8fBA8d9B617248` tiene **0 wei**. Comprobado hoy por RPC público: `0x0`.
  - Faucets probados sin éxito: QuickNode, Triangle (503), Chainlink (pide sesión), Bware (530), Thirdweb y pk910 (no es de Arbitrum).
  - Safe 1.4.1 sí existe en Arbitrum Sepolia (factory `0x4e1DCf7AD4e460CfD30791CCC4F9c8a4f820ec67`).
  - Las partes que dependen del tiempo (48 h y 30 días) no se pueden adelantar en Sepolia. Están cubiertas en Hardhat y Forge.

### 4.3 PR #3: `cursor/auditoria-completa-3d2a` (`cdfb110` → `1c66cf2`)

Commits:

- `0b85adb`: prueba de la primera liquidación pasado el día 30 sin marca previa (Hardhat y Forge). Aplica los 200 una vez, el nivel no baja y no se duplica.
- `8c10a0c`: borra **40 claves i18n** sin uso en los 17 idiomas (966 → **926**).
- `3eb417a`:
  - Quita `android.usesCleartextTraffic` de `app.json`, porque el esquema de Expo no lo admite. El manifiesto sigue con `false` gracias a `plugins/withQuatriviumAndroidSecurity.js`.
  - Actualiza los conteos de la documentación.
  - El CI también corre en PR contra `cursor/scans-sepolia-3d2a`, una rama fija que se corrigió en el PR #5.
- `788321d`: formato Prettier de scripts.
- `0e4b378`: corrige 3 comentarios con mojibake (UTF-8 doble) en `QuatriviumCredit.sol`. El bytecode no cambia.
- `7b40f5b`:
  - El idioma se guarda al tocarlo (`components/LanguageSelector.tsx` → `setLang`). El arranque relee `quatrivium.lang` (`i18n/LanguageContext.tsx` y el nuevo `i18n/languageStore.ts`).
  - `components/AppWindow.tsx` deja un hueco inferior `bottomGap` (al menos 24 px más el inset) para que el botón de crédito no quede pegado al borde.
- `1c66cf2`: el idioma sale de la lista de borradores que se guardan con «Guardar».

Medición del agente: Hardhat 516, Forge 94, `tsc`, ESLint, `check-i18n`, `check-external-services` y `production:check:ci` en verde. `expo-doctor` da 16/18 (el aviso de Metro es intencional).

**Decisiones que el agente dejó abiertas en el PR #3:**

- Subir `image-size`: no se hizo porque rompe Metro.
- Quita automática (keeper): no hay.
- Sepolia: sigue sin saldo.

### 4.4 PR #4: `cursor/limpieza-restos-antiguos-fe63` (`1c66cf2` → `6c23b5d`)

Ver la sección 6.

### 4.5 PR #5: `cursor/mora-diaria-safe-fe63` (`6c23b5d` → `463438a`)

- **`b541dc6`, mora diaria:** en `_pagarComo` y `marcarMorosoSiVencido`, `_aplicarMoraSiVencido` (la marca) va ahora **antes** de `_aplicarPenalizacionDiaria`.
  - Antes, un pago total el día 45 sin marca previa solo perdía los 200 y se saltaba 15 días × 10 × nivel.
  - `castigoReputacionHecho` y `moraDiasCobrados` siguen impidiendo cobrar dos veces.
  - Las constantes no cambian. `liquidate` sigue sin llamar a la quita diaria, igual que antes.
- **`b541dc6`, Safe:** en 42161, `assertFounderWallet` exige `threshold == 2` y **exactamente 3** firmantes. Si no responde como Safe, aborta con el mensaje «Arbitrum One exige un Safe con umbral 2 y exactamente 3 firmantes.».
- **Pruebas nuevas** (verificadas en el diff):
  - Forge: `test_pago_dia_45_sin_marca_cobra_fija_y_diaria` y `test_marcar_dia_45_y_pagar_no_duplica_la_quita`.
  - Hardhat: «paying in full on day 45 without a prior mark takes 200 plus 150 per level» y «marking mora on day 45 before repayment charges the same total once», en `test/morosity.test.js`.
  - Prueba de despliegue: «en 42161 el fundador es un Safe de umbral 2 y exactamente 3 firmantes».
- **`d5d0847`, CI:** `.github/workflows/ci.yml` corre en push a `main` y a `cursor/**`, y en **todo** pull request (`branches: ["**"]`). Antes la rama era fija.
- **`463438a`:** formato Prettier de `components/AppLockGate.tsx` y `scripts/patch-i18n-leftovers.mjs`. Solo formato, venía del PR #4.
- **Medición del agente:** `npm test` **520** (antes 518), Forge **96** (antes 94), typecheck y lint en verde, `npx expo export --platform android` en verde. Credit **23 151 bytes** (sin cambio de tamaño).
  - ⚠️ En el chat se le dijo a Jose «build de Android». Lo que se ejecutó fue el **bundle de Expo** (`expo export`), **no un build nativo con Gradle**.

---

## 5. Verificaciones hechas y resultados

### 5.1 ¿La copia tiene todas las ramas y trabajamos sobre la más nueva? (t88u–t92u y t96u)

- Sí. Todas las refs de QUATRIVIUM están idénticas en QUATRIVIUM-2 (verificado otra vez hoy).
- La más avanzada del original es `cursor/soberania-contratos-8e15` (`9a9153c`). `main` (`e0e321c`) y los respaldos son más viejos.
- La rama en la que se trabaja (PR #4 en su momento y hoy PR #5) **desciende de `9a9153c`** y le añade nuestros cambios. A Jose se le confirmó en t96u.

### 5.2 Comparación de calidad de las 7 puntas

Registros locales en `/workspace/verify/logs/<sha>/`, generados con `verify/run.sh`: `npm ci`, typecheck, lint, compile, `npm test`, `expo export android` y `npm audit`, más forge.

| Punta | Qué es | JS (mocha) | Fallos JS | Forge | npm audit (total / crít. / altos) | typecheck, lint, compile, export |
|---|---|---|---|---|---|---|
| `e0e321c` | main del original (8 nov) | 270 ok | 0 | 44 | 48 / 1 / 11 | ok |
| `d7bff24` | respaldo PR1 (19 nov) | 495 ok | 1 (timeout) | 91 | 34 / 0 / 1 | ok |
| `9a9153c` | punta del original (27 nov) | 508 ok | 3 (timeout) | 92 | 34 / 0 / 1 | ok |
| `4d498d2` | PR #1 | 513 ok | 2 (timeout) | 93 | 34 / 0 / 1 | ok |
| `cdfb110` | PR #2 | 513 ok | 2 (timeout) | 93 | 33 / 0 / 1 | ok |
| `1c66cf2` | PR #3 | 516 ok | 2 (timeout) | 94 | 33 / 0 / 1 | ok |
| `6c23b5d` | PR #4 | **518 ok** | **0** | **94** | 33 / 0 / 1 | ok |
| `463438a` | PR #5 | 520 (según el agente) | 0 | 96 (según el agente) | no medido localmente | CI 12/12 en verde |

- Todos los fallos JS son **timeouts de `test/app-lock-kdf.test.js`** (PBKDF2 pesado con la CPU cargada), no errores de lógica. En CI esas pruebas pasan.
- `463438a` no se volvió a ejecutar en el box. Sus cifras vienen del agente, del CI en verde y de las 2+2 pruebas nuevas vistas en el diff.
- **Conclusión dada a Jose:** la cadena de QUATRIVIUM-2 es la mejor y la más avanzada. Hoy la punta es el PR #5.

### 5.3 Revisión línea por línea (`9a9153c` → `6c23b5d`), QUA-9

Notas en `/workspace/verify/review.md`. Veredicto: **sin hallazgos críticos ni altos** introducidos por la cadena.

- **Medio 1, corregido en el PR #5:** se perdía la mora diaria si el deudor pagaba todo después del día 30 sin marca previa. Venía del original.
- **Medio 2, corregido en el PR #5:** el chequeo de la Safe del fundador era blando y aceptaba cualquier contrato.
- **Bajos y observaciones, abiertos:**
  - `test/language-store.test.js` copia la lógica en vez de importarla, así que es una prueba débil.
  - El CI tenía una rama fija. Corregido en el PR #5.
  - `scripts/seed-testnet.cjs` todavía escribe `USDT_ADDRESS` y `USDT_FEED`, que no parecen tener lector.
  - En `deploy-sepolia-trial.cjs`, admins = [safe, owner2, owner3]: owner2 y owner3 suman 2 de 3 sin la Safe. Solo es de ensayo.
  - La quita de 200 y la diaria son perezosas: no hay keeper.
  - `marcarMorosoSiVencido` en la primera llamada: se recupera en la siguiente.
- **Verificado OK:**
  - Los contratos cumplen las reglas de negocio.
  - Los borrados del PR #4 son seguros: el export de Metro funciona y nada los importaba.
  - **No se perdieron pruebas**: JS pasó de 511 títulos a 518 con 0 eliminados. Forge pasó de 92 a 94 con 0 omitidas.
  - Solo cambiaron 2 expectativas, a propósito: la de 200 a las 48 h.
- Tamaño de Credit: 22 999 → **23 151 bytes** (límite 24 576).

### 5.4 Lo que NO está verificado

- ⚠️ **Build nativo con Gradle** de las puntas del PR #4 y del PR #5. El único `assembleRelease` real lo hizo el agente `bc-0e4acedf` sobre el código del PR #3: APK `quatrivium-finance-1.0.2-standalone.apk`, 92 MB, en su VM, no en el box.
- ⚠️ **Flujos en un dispositivo**: pedir y pagar un préstamo, Reserva y el vínculo real en la app. En los vídeos la cuenta Real decía «Pronto». La demo con un nodo local quedó a medias y luego Jose pausó el vídeo.
- ⚠️ Sepolia: nunca se desplegó porque no hay ETH de prueba.
- ⚠️ Auditoría externa: no se hizo.

---

## 6. Detalle de la limpieza (PR #4, `6c23b5d`)

Origen: la auditoría de restos antiguos (`01M8KPR9P9HYSDVGTVMAD51A7X.md`, sobre `1c66cf2`), enviada a Jose. Él respondió «Limpia todo lo anterior» (t84u). 86 archivos, +135/−3198.

**Borrado:**

- **Claves i18n:** 36 claves × 17 idiomas (926 → **890**).
- **Archivos de la app que nadie importaba:**
  - `app/_layout.tsx`: era un stub `export {}`.
  - Componentes: `components/NetworkStatusBanner.tsx`, `ProfileSettings.tsx`, `PublicFacePicker.tsx` y `WalletMark.tsx`.
  - Constantes: `constants/compatibleWallets.ts` y `constants/feeConfig.ts`.
  - Hook: `hooks/useSendCooldown.ts`.
  - Servicios: `services/contactLock.ts` y `services/walletAuth.ts`.
  - Utilidades: `utils/safeFetch.ts` y `utils/safeOpenUrl.ts`.
  - Script: `scripts/simulateTx.js`.
- **Assets sin referencia:** `assets/favicon.png`, `logo-source.png`, `snack-icon.png`, `splash-icon.png` y 10 logos de `assets/wallets/*.png`.
- **Flujo falso de recuperación por correo/OTP** en `AppLockGate.tsx`: `sendRecover` y `submitRecover` siempre fallaban con `lockRecoverFail`. Ahora «Olvidé la contraseña» lleva siempre a restaurar con la frase. `restoreAccountOnDevice` valida la frase y el vínculo antes de escribir.
- `utils/txErrors.ts`: se quitaron los mapeos `notify→otpNeedApi` y `rate→otpRate`.
- **Dependencias sin import:** `@react-native-community/netinfo`, `expo-router`, `react-native-modal`, `react-native-paper`, `stream` y `zustand`. `package-lock` −1317 líneas.
- **Selector de tokens:** solo LUSD. USDC y FDUSD salen de `getSupportedTokens`.
- **Variables de entorno:** `EXPO_PUBLIC_USDT_ADDRESS` → `EXPO_PUBLIC_LUSD_ADDRESS` en `eas.json`, `contractConfig`, `check-production` y `seed-testnet`.
- **Constantes de TypeScript renombradas** (`FAMA_PER_USDT` → `FAMA_PER_LUSD`, etc.) sin cambiar valores.
- Se quitó la constante local `kycExigido` (siempre `false`).
- Se quitaron líneas de scripts de despliegue retirados (`deploy-mainnet-nuevo`, `deploy-testnet-nuevo`, `deploy`, `deploy-reserva`) y de los parches i18n.
- Se quitaron los correos del HTML de términos (`store-assets/terms-of-service.html`).
- Las pruebas afectadas se ajustaron (`cyber-hardening`, `screen-copy`, etc.).

**Conservado a propósito**, según el cuerpo del PR:

- `i18n/gap-translations.json`: lo leen un script y un test.
- `scripts/seed-testnet.cjs`, `scripts/patch-i18n-leftovers*.mjs` y `scripts/fetch-wallet-logos.py`.
- Nombres de Solidity y del ABI: `BONO_RED_USDT`, `FAMA_CANJE_POR_USDT`, `FAMA_POR_USDT` y `deployedAddresses.usdt`. Cambiarlos tocaría el bytecode.
- `kycDeclarado` e `identidadExigida`.
- El alias `symbol==='USDT'` del logo.
- Los correos `soporte@` y `privacidad@` dentro de la app (`legalCopy`/`legalExtras`), porque se están reescribiendo en QUA-7.
- `expo-dev-client` y `react-native-screens` (runtime nativo).
- `AUDITORIA.md`, como inventario histórico.
- `QuatriviumLeveling.sol`: los hitos sí se pagan.
- **Foto y permisos:**
  - Sigue la foto de galería en `PublicIdentityForm`, que se monta en `setupStage === 'publicIdentity'` y exige la foto.
  - No hay `launchCamera`. El texto del permiso de cámara en `app.json` no lo dispara ninguna pantalla.
  - Las notificaciones son locales (`useLoanPaymentReminders`), sin token push.

Verificación: typecheck con 890 claves iguales, lint 0, `npm test` 518, export de Android con 1659 módulos. Local: 518/0 y forge 94.

---

## 7. Edición de textos (QUA-7)

### 7.1 Materiales

- **Inventario completo:** 1053 filas, sacadas de la rama `cursor/auditoria-completa-3d2a` (`1c66cf2`, 926 claves). Están en los artefactos del agente `textos_quatrivium_es.{md,csv,xlsx}` y en la copia del bot `01M8JWTXNZE9VVGN3RE2YW65P8.md` / `01M8JWTXNZKS76T9EA0N3DS5QF.xlsx` / `01M8JWTXNZ9G8P4HJFEEG2ZNS1.csv`.
- **Trozos para el chat:** `/workspace/textos_chat/`

| Archivo | Pantallas | Filas |
|---|---|---|
| parte_01 | Arranque, Idioma | 1–60 |
| parte_02 | Legal | 61–99 |
| parte_03 | Abrir cuenta, Desbloqueo, Frase de recuperación, Identidad, Vincular cartera | 100–261 |
| parte_04 | **Inicio (262–370)**, Alta (371–379), Línea de crédito (380–413) | 262–413 |
| parte_05 | Niveles, Marcos, Clasificación, Bonos, Canje | 414–541 |
| parte_06 | Red de referidos, Historial, Fondo de crédito | 542–676 |
| parte_07 | Reserva, Donar, Racha, Ajustes | 677–752 |
| parte_08 | Seguridad, Apariencia, Ajustes > Cuenta | 753–863 |
| parte_09 | Ajustes > Guía | 864–905 |
| parte_10 | Errores, avisos y notificaciones, Confirmación de fondos | 906–1001 |
| parte_11 | Administración, Permisos del sistema, claves idénticas al inglés, claves que faltan, claves sin referencia | 1002–1053 |

- **Propuesta de textos ajustados** (59 filas con cambio): `…/assets/01M8JXZMNECP9D452AMQ6J85NT.md`, igual a `textos_ajustados_es.md/.xlsx` del agente.
- **Propuesta legal** (filas 61–98): `…/assets/01M8JXZMNEY8DCF4FCVYEYABZ8.md`, igual a `legal_propuesta_es.md`.
- ⚠️ Esas propuestas son **anteriores** a varias reglas de Jose y las incumplen en algunos puntos: mencionan «12 si la cuenta es antigua», usan frases del tipo «No pedimos correo…» o «no comprueba la edad» y nombran funciones ausentes. **No son los textos aprobados.**
- ⚠️ **Los números de fila salen de `1c66cf2`.** El PR #4 borró 36 claves, así que algunas filas (por ejemplo, las marcadas «no usado») ya no existen en el código. Al aplicar los cambios hay que buscar **por clave**, no por número de fila.

### 7.2 Estado por pantalla

| Pantalla | Filas | Estado (según el resumen del chat) |
|---|---|---|
| Arranque, Idioma | 1–60 | ⚠️ El resumen no lo indica explícitamente. Confirmar con Jose o con el chat. |
| **Legal** (privacidad y términos) | 61–99 | **Aprobado** |
| **Abrir cuenta** | 100–… | **Aprobado** |
| **Desbloqueo** | parte_03 | **Aprobado** |
| **Frase de recuperación** | parte_03 | **Aprobado** |
| **Identidad** | parte_03 | **Aprobado**. Jose editó la lista él mismo y respondió «Y asi» (t79u) y «Mejor» (t80u). |
| **Vincular cartera** | parte_03, hasta la 261 | **Aprobado** («Perfecto», t82u). Algún punto quedó como «No se puede cambiar» (t81u). |
| **Inicio** | 262–370 | **Propuestas presentadas, NO aprobadas.** Aquí se paró por t83u. |
| Alta | 371–379 | Pendiente |
| Línea de crédito | 380–413 | Pendiente. La propuesta dice: 380 «Mes de gracia» → «30 días de gracia». |
| parte_05 a parte_11 | 414–1053 | Pendiente |

### 7.3 Textos aprobados palabra por palabra

Copiados del chat principal por el asistente QUATRIVIUM 2. Los números de fila son los del inventario de `1c66cf2`. Como el PR #4 eliminó 36 claves, al aplicarlos hay que localizar cada texto **por su clave** en `es.json`, no por el número de fila.

#### Textos legales (aprobados en t62u–t64u: versión de Jose pulida, con el permiso de notificaciones restituido)

**Política de privacidad**

**Qué es Quatrivium**
Quatrivium ofrece líneas de crédito en LUSD sobre Arbitrum One, una red pública. Las condiciones de cada crédito se ejecutan automáticamente en esa red. La cuenta Demo permite practicar y es independiente de la cuenta Real.

**Información registrada en la red**
Sus créditos, su reputación, sus invitaciones y sus bloqueos de Reserva quedan registrados en la red pública, donde son visibles.

**Permisos**
La aplicación puede solicitar acceso a la galería para la foto de perfil, a las notificaciones para los avisos de pago y a la biometría (huella o rostro) para desbloquearla.

**Términos y condiciones**

**El crédito**
El sistema cuenta con mil niveles, que avanzan a medida que paga a tiempo. Puede mantener un crédito activo a la vez, y entre el pago que cierra uno y la solicitud del siguiente deben pasar 48 horas. Antes de confirmar, la aplicación le muestra el monto, el plazo y el interés. El alta de 4 LUSD se paga una sola vez.

**Su billetera**
Los créditos se reciben y se pagan desde la billetera de la aplicación. Los retiros se envían a la dirección que haya vinculado.

**Pagos y retrasos**
Si no paga a tiempo, a las 48 horas el crédito puede cerrarse como impagado. La deuda queda pendiente y no podrá solicitar un nuevo crédito hasta saldarla. Dispone de 30 días desde el vencimiento para pagar sin afectar su reputación. Después se descuentan 200 puntos una sola vez y, por cada día adicional sin pagar, 10 puntos por nivel.

**Invitaciones, bonos, fondo y Reserva**
Puede invitar a otras personas, obtener comisiones y reclamar bonos al alcanzar hitos. Los aportes al fondo común se destinan a financiar préstamos. Reserva permite bloquear LUSD durante 30 días a partir del nivel 10, con un rendimiento estimado de hasta el 12 % anual.

**Riesgos**
El valor de LUSD y las comisiones de la red pueden variar con el tiempo.

#### Abrir cuenta (aprobado en t66u–t67u)
- 122: «Únicamente al abrir la cuenta.»
- 125: «Vincúlela.»
- 126 y 127: se eliminan.
- 130: «Identidad pública»
- 131: «Credenciales»
- 140: «Anote estas 24 palabras en un lugar privado. Son la llave de su cuenta.»
- 141: «Defina un usuario y una contraseña de 8 a 66 caracteres.»
- 143: «Introduzca el usuario y la contraseña»
- 144: «Introduzca la contraseña para continuar»
- 156: «Este usuario solo existe en su teléfono. No se publica en la red.»
- 132 («Restablecer contraseña») y 149 («Crear una cuenta nueva») se mantienen, porque `AppLockGate` los usa.

#### Desbloqueo (final)
- 162: «No se pudo acceder a sus datos de seguridad. Inténtelo de nuevo.»
- 164: «Acceder con Face ID»
- 171: «No se pudo configurar la contraseña. Inténtelo de nuevo o use otro método de desbloqueo.»
- 173: «Código incorrecto.»
- El resto de filas no cambia.

#### Frase de recuperación (final, t76u)
- 177: «Vuelva a escribir la contraseña»
- 180: «Restablecer contraseña»
- 181: «24 palabras»
- 182: «Entrar»
- 183: «He registrado las 24 palabras»
- 184: «Continuar»
- 185: «Clave»
- 187: «Código»
- 188: «Por anotar»
- 189: «Espere {seconds} s»
- 190: «Frase no válida. Use sus 24 palabras.»
- 191: sin cambios.
- 178, 179 y 186: se eliminan.

#### Identidad (final)
- 194: «Imagen»
- 195: «Nombre público»
- 196: «Cómo lo verán sus invitados»
- 197: «Elegir imagen»
- 198: «No se puede cambiar.» (final según t81u)
- 199: «Imagen»
- 201: «Elegir foto»
- 202: «Foto»
- 212: «No se pudo cargar la imagen. Inténtelo de nuevo o elija otra.»
- 205 y 206: se eliminan.
- El resto de filas no cambia.

#### Vincular cartera (aprobado en t82u)
- 216, 217 y 250: se eliminan.
- 249: «Vincule una billetera para recibir sus retiros.»
- 229: «Vincule una billetera para retirar fondos.»
- El resto de filas no cambia.

#### Puntos sin resolver
- En Abrir cuenta se propusieron tres cambios: 119 («nombre público»), 121 («Código de invitación (opcional)») y 137/139 (usar «Introduzca» en ambas). En su lista de t66u Jose dejó los textos originales, así que se mantienen salvo que diga otra cosa. Conviene confirmarlo con él.
- Las menciones al teléfono se deciden caso por caso («Depende, ahí vamos viendo lo del teléfono»).

### 7.4 Inicio: textos actuales y observaciones (sin aprobar)

Algunas filas actuales de `parte_04` chocan con las reglas o con el código (observaciones de este informe; hay que validarlas con Jose):

- **263** «Saldos», **264** «Su progreso», **273** «En Demo solo opera LUSD de práctica. USDC y FDUSD…» y **274** «…LUSD, USDC o FDUSD…»: **ya no existen** en `es.json` de `463438a`; el PR #4 los borró (verificado con grep). No hace falta editarlos.
- **292** «El crédito no está disponible. Contacte a soporte.» (clave `configureContract`, sigue en el código): la app no tiene canal de soporte propio, salvo el correo escrito en los textos legales.
- Propuestas de Inicio que se mostraron a Jose en el chat (filas de `1c66cf2`, **sin aprobar**): eliminar 263 y 264; 273 «En Demo opera con LUSD de práctica.»; 274 «El crédito se expresa en dólares y se opera en LUSD.»; 292 «El crédito no está disponible en este momento.»; 336 «Divisiones de 100 niveles.»; 362 usar «0,0001»; y pulir 277, 282, 298 y 351. Antes de avanzar hay que esperar a que Jose las apruebe y diga «siguiente».

### 7.5 Cómo aplicar al final

Cuando terminen todas las pantallas:

1. Crear una rama nueva sobre la **punta más reciente** (hoy `cursor/mora-diaria-safe-fe63` @ `463438a`). Antes, pedir confirmación a Jose sobre la base.
2. Aplicar los textos **palabra por palabra** en `i18n/locales/es.json`, en `i18n/legalCopy.ts` / `legalExtras.ts` (legal) y en `app.json` (permisos), buscando por clave.
3. Decidir con Jose qué hacer con los otros 16 idiomas para que `check-i18n` siga pasando (mismas claves). Traducir o no traducir es una decisión pendiente ⚠️.
4. Hacerlo a través del agente en la nube `bc-47da4d75`, sin fusionar, con un PR apilado y el CI en verde.

---

## 8. Pendientes que dependen de Jose

| Tarea | Qué falta |
|---|---|
| QUA-3/4/5 (según el resumen) | Revisar y aprobar los **PR #1–#5**. Fusionar solo por su orden y en el orden de la pila. |
| Sepolia | Enviar ETH de prueba de Arbitrum Sepolia a **`0x7B333BCCAb4af336D4588c7A5B8fBA8d9B617248`**. Hoy tiene 0 wei, comprobado por RPC. Después se ejecuta `scripts/deploy-sepolia-trial.cjs`. |
| Reown | **Rotar el ID de Reown/WalletConnect** `54…ec`, que es público en el historial. La app ya no lo usa. |
| Safe real | Crear la Safe 2 de 3 en Arbitrum One (con Ledger como firmante) y pasarla como admin 0 con `CONFIRM_FOUNDER_WALLET=yes`. |
| Auditoría externa | Antes de usar dinero real. |
| Despliegue | APK y su SHA-256, direcciones en `constants/deployedAddresses.ts`, huella en `QuatriviumApk`, IPFS y ENS (pendientes que ya lista `CONTEXTO.md`). Releer el feed del sequencer en vivo al desplegar. |
| QUA-6 vídeo | **Pausado**. |
| QUA-7 textos | Seguir con Inicio cuando diga «siguiente». |
| QUA-8 | El PR #4, en revisión. |
| QUA-9 | La revisión línea por línea se entregó. Los medios se corrigieron en el PR #5. ⚠️ Hay que poner el estado final de la tarea, porque no tengo acceso a ella. |
| Decisiones abiertas | Subir `image-size` (rompe Metro). Keeper para la quita automática al día 30. Corregir los bajos de la sección 5.3. Qué hacer con los otros 16 idiomas al aplicar los textos. |
| No verificado | Build nativo con Gradle de las puntas del PR #4 y del PR #5, y pruebas en un dispositivo. |

---

## 9. Rutas, IDs y herramientas

| Cosa | Dónde |
|---|---|
| Repo de trabajo | https://github.com/usercardjoke1036991-star/QUATRIVIUM-2 |
| Repo original (solo lectura) | https://github.com/usercardjoke1036991-star/QUATRIVIUM |
| Agente en la nube actual (PR #4–#5) | `bc-47da4d75-b89a-531e-9279-6ab11c6efe63`, https://cursor.com/agents/bc-47da4d75-b89a-531e-9279-6ab11c6efe63. Se le habla con CloudAgent `reply`, no con MessageSubagent. Artefactos en `/cursor/stores/bc-47da4d75-b89a-531e-9279-6ab11c6efe63/artifacts/`. |
| Agente en la nube anterior (copia y PR #1–#3, vídeos) | `bc-0e4acedf-79ef-5ad9-8b81-6bca6c5f3d2a`. Transcripción en `/workspace/cloud-agent-transcripts/bc-0e4acedf-….jsonl`. |
| Clon local | `/workspace/q2` (rama `cursor/auditoria-completa-3d2a`). ⚠️ Está desactualizado frente al PR #5. |
| Espejos y verificación | `/workspace/verify/` contiene `QUATRIVIUM.git`, `QUATRIVIUM-2.git`, `wt/<sha>`, `logs/<sha>/summary.txt`, `run.sh`, `review.md`. |
| Textos | `/workspace/textos_chat/parte_01..11.md`. Adjuntos del bot en `/cursor/stores/user/grok-bot/agents/cb12dda7-e20d-4f1c-a049-77dee628c12b/assets/`: `01M8JXZMNECP9D452AMQ6J85NT.md` (propuesta), `01M8JXZMNEY8DCF4FCVYEYABZ8.md` (legal) y `01M8KPR9P9HYSDVGTVMAD51A7X.md` (restos). |
| Vídeos del recorrido (pausado) | `…/assets/01M8J1YKVTMX15VHM0W1HB7KET.mp4` y `…/assets/8fff9643…mp4` (28 nov). |
| Informe anterior (otra etapa, sobre QUATRIVIUM original, 16 nov) | `/workspace/QUATRIVIUM-INFORME-TRASPASO.md`. Útil como historia, pero no describe QUATRIVIUM-2. |
| Deployer de Sepolia | `0x7B333BCCAb4af336D4588c7A5B8fBA8d9B617248`. La clave solo está en `.env.sepolia.keys.json` en la VM del agente, ignorado por git. |
| Feed del sequencer | `0xFdB631F5EE196F0ed6FAa767959853A9F217697D` |
| LUSD (Arbitrum One) | `0x93b346b6BC2548dA6A1E7d98E9a421B42541425b` |
| ID de WalletConnect/Reown | Solo `54…ec`. **Nunca completo.** |

Comandos útiles (solo lectura):

```bash
cd /workspace/verify/QUATRIVIUM-2.git && git fetch origin '+refs/heads/*:refs/heads/*'
git log --oneline cursor/soberania-contratos-8e15..cursor/mora-diaria-safe-fe63
curl -s https://api.github.com/repos/usercardjoke1036991-star/QUATRIVIUM-2/commits/<sha>/check-runs
bash /workspace/verify/run.sh <sha>   # requiere el worktree en verify/wt/<sha>
```

---

## 10. Próximos pasos recomendados

1. **Esperar la revisión de Jose** de los PR #1–#5. Si aprueba, fusionar **solo con su orden**, de abajo arriba (#1 → #2 → … → #5) o como él indique, sin force-push.
2. Los textos aprobados de QUA-7 ya están en la sección 7.3. Se aplican al final, por clave, en una rama sobre la última rama apilada (hoy la del PR #5).
3. Cuando Jose diga «siguiente», **retomar Inicio (262–370)**. Presentar las propuestas cumpliendo todas las reglas de redacción y esperar su aprobación pantalla a pantalla. Después: Alta → Línea de crédito → parte_05…11.
4. Ofrecer, sin hacerlo hasta que lo pida, la corrección de los bajos de la sección 5.3: prueba de idioma que importe el módulo y `seed-testnet` sin `USDT_*`.
5. Ofrecer un build nativo con Gradle (`assembleRelease`) de la punta del PR #5 y una prueba en un emulador para cerrar el hueco de la sección 5.4.
6. Recordar los pendientes de Jose: ETH de Sepolia, rotar Reown, Safe real y auditoría externa.

---

## 11. Huecos de este informe

- ⚠️ Los **textos aprobados palabra por palabra** de QUA-7 y las **propuestas de Inicio** mostradas en el chat no están en el box. Hay que copiarlas del chat principal.
- ⚠️ Los **estados y cuerpos de las tareas QUA-1…QUA-11** no se leyeron: no tuve la herramienta. Lo que se dice de ellas sale del resumen del chat.
- ⚠️ Las citas textuales de Jose (tNNu) salen del resumen del chat, no de la transcripción.
- ⚠️ No se ejecutaron localmente las pruebas de `463438a`. Se usan el informe del agente, el CI 12/12 y el diff.
- ⚠️ No hay transcripción local del agente `bc-47da4d75`. Se usaron los cuerpos de sus PR y sus commits.
