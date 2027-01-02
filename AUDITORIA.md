# Auditoría de QUATRIVIUM

Estado a 31 de diciembre de 2026. Este archivo resume lo que está en pie; las pasadas anteriores, con nombres y cifras viejas, se borraron al depurar el repositorio.

## Verificación automática

- Hardhat: 535 pruebas en verde. Incluye `test/app-contract-calls.test.js`: candado que exige que todo método, cadena de método y campo de `Result` que la app usa exista en la ABI de su contrato, y que no queden nombres retirados.
- Foundry (`FOUNDRY_PROFILE=ci --fuzz-runs 64`): 94 pruebas en verde, incluidas las invariantes de préstamos, Reserva y polvo.
- `npm run typecheck`: `check-i18n` (17 idiomas), escáner de servicios prohibidos y `tsc --noEmit`.
- `npm run lint` y `npm run format:check`.
- `npm run security:slither`: Slither 0.11.6 con `slither.config.json` (`fail_on: high`). Los detectores excluidos son de estilo (`naming-convention`, `solc-version`, `timestamp`) y los avisos medios que quedan son de división entera acotada, reentradas benignas y llamadas con retorno ignorado a contratos propios.
- `npm run security:snyk` y `npm run security:trivy` con los archivos `.snyk`, `.trivyignore` y `trivy.yaml`.

## Bytecode (Hardhat, Paris, sin CBOR)

| Contrato | Bytes | Libres de 24.576 |
| --- | --- | --- |
| `QuatriviumCredit` | 23.894 | 682 |
| `QuatriviumCreditHarness` (pruebas) | 24.187 | 389 |
| `QuatriviumReserve` | 10.547 | 14.029 |
| `QuatriviumRanking` | 8.975 | 15.601 |
| `QuatriviumFame` | 7.506 | 17.070 |
| `QuatriviumFameLib` | 6.591 | 17.985 |
| `QuatriviumOnboarding` | 4.358 | 20.218 |
| `QuatriviumCollections` | 3.093 | 21.483 |
| `QuatriviumReleases` | 790 | 23.786 |

`QuatriviumCredit` tiene poco aire: cualquier lógica nueva debe ir en un contrato hermano.

## Hallazgos abiertos, aceptados

| Severidad | Qué pasa | Estado |
| --- | --- | --- |
| Bajo | Una segunda cuenta puede nombrar a la primera como invitadora y, si esa ya pagó alta y nivel 1, cobrar el 1 LUSD apartado y el día de racha. El costo es la mayor parte del alta de la segunda cuenta más el interés del nivel 1. No es ganancia. | Documentado y cubierto en `test/alta-invitacion.test.js`. No se cambia. |
| Bajo | Algunos tests de dinero todavía leen texto en vez de ejecutar el contrato. | Sin reescribir; los arreglos nuevos sí ejecutan el contrato. |
| Alto, aceptado | `image-size` sigue en la versión que trae Metro. La 2.0.3 rompe el empaquetado de Android. | Solo afecta a desarrollo y empaquetado. `tmp` quedó en 0.2.7. No se subió Expo, Metro, Hardhat ni solc. `npm audit` se vuelve a medir antes de citarlo. |
| Medio | El cifrado NIP-17/44 del mensaje privado no está implementado: `prepareNostrPayload` devuelve null y no hay pantalla de mensaje privado. | Oculto a propósito. La mora no se publica. |
| Medio | La app no lee la hucha de premios de la cadena: `huchaUsd` no se pasa a la tabla, que muestra el tope con el 0,5 % del excedente. | Pendiente; no toca los contratos. |

## Notas de diseño que conviene no reabrir

- El pool y el fondo de seguro no tienen retiro: `withdrawLiquidity` revierte y nadie puede sacar el bote.
- **Clasificación**: `claim` y `claimFor` solo valen para un mes vencido. `closePeriod` fija el bote y los puntos por páginas de 200 participantes (`PAGE_SIZE`) y es idempotente; `periodClosed(period)` dice si terminó. `_potAndTotal` devuelve (0,0) para meses sin cerrar.
- **Fama**: `addFame` con 0 puntos no toca el saldo. Se retiró `wipe`.
- `QuatriviumLeveling` y `LoanLadder` se conservan (los usan pruebas de Hardhat y Forge) pero no se despliegan: los premios viven en `QuatriviumRanking`.
- La liquidación es un castigo contable: el fondo, y si no alcanza el pool, reconocen la pérdida; la deuda sigue hasta que el deudor paga.
- Las entradas rechazan cuentas con código y llamadas indirectas (`msg.sender == tx.origin` y `code.length == 0`); las salidas aceptan a cualquiera y solo mueven lo de `msg.sender`.
- En Arbitrum One, el fundador (admin 0) debe ser una billetera normal, sin código (`assertFounderWallet` en el despliegue). Los otros dos admins pueden ser contratos.

## Lo que no se revisó

- No se compiló el APK ni se probó en un teléfono o emulador.
- Sin auditoría externa. Este documento lo escribieron herramientas de IA y no sustituye a una firma de auditoría.
- No se corrieron las variantes largas de fuzz ni las invariantes con más corridas que las del perfil de CI.
- No se midió el contraste en pantalla ni el diseño a 320 dp.

## Depuración hecha (31 de diciembre de 2026)

Se borraron: el informe de traspaso (`.md` y `.pdf`), la auditoría completa vieja, las capturas y maquetas de etapas cerradas, los scripts temporales de i18n (`tmp-i18n-add.mjs`, `apply-i18n-leftovers.mjs` y los `patch-i18n-leftovers*.mjs`), el arnés de WSL, Sonar y MobSF (`run-full-cyber-audit.sh`, `zap-health-wsl.sh`, `run-slither-wsl.sh`, `fetch-wallet-logos.py`, `run-sonar.mjs`, `scan-mobile.mjs`, `docker-compose.sonar.yml`, `sonar-project.properties`, `.sonarcloud.properties`, `tsconfig.sonar.json`) y los scripts de la prueba de Sepolia (`deploy-sepolia-trial.cjs`, `seed-testnet.cjs`). La app se sincronizó con los nombres en inglés de los contratos (ABI y llamadas) y `constants/deployedAddresses.ts` pasó de la clave `usdt` a `lusd` y estrena la de `collections`.

## Segunda pasada (31 de diciembre de 2026, tarde)

Auditoría completa y arreglos, con todo en verde: Hardhat 535, Foundry 94, `tsc`, `check-i18n` (17 idiomas, 849 claves), `check-external-services`, `check-production --ci`, `eslint` y `prettier`.

- **App ↔ contratos**: renombrados a los nombres reales los métodos y campos viejos de `useWeb3Balances`, `useHomeHandlers`, `quatriviumCreditService`, `referralNetwork` y `fameLeaderboard`; pausa visible con `loansPausedUntil()`; `valorLp` → `lpValue`; `loan.vencimiento` (struct) → `loan.dueAt`; campos de `positions()` de Reserva (`since`, `active`, `inNetwork`); huella del APK leída con `signingCertificate()` mediante `RELEASES_ABI` (antes un selector inexistente).
- **Textos**: `utils/txErrors.ts` reescrito con los errores reales; `reservaErrorKey` reescrita; resta de restos `bnb` → `eth`; `LIQUIDATION_GRACE_HOURS` retirado; 255 claves i18n sin uso borradas y 4 errores nuevos traducidos a los 17 idiomas.
- **Config**: `.env.example`, `eas.json` y scripts sin `FEE_COLLECTOR` ni `REQUIRED_CONFIRMATIONS`; `EXPO_PUBLIC_RANKING_ADDRESS_MAINNET` en `eas.json`.
- **Contratos**: Ranking exige mes cerrado y cierre paginado; `addFame` seguro; `wipe` fuera; comentarios de donaciones y liquidación corregidos.
- **Verificación de la app**: leídos y revisados `services/appLock.ts` (bloques críticos), `components/AppLockGate.tsx`, `hooks/useWeb3Balances.ts`, `useHomeHandlers.ts`, `useWeb3Transactions.ts` y los hooks, servicios y utilidades de seguridad, vínculo y sesión. No se encontraron fallos nuevos en `appLock` ni en `AppLockGate`.

## Pasada con analizadores (31 de diciembre de 2026, noche)

Se instalaron y corrieron las herramientas de auditoría. Nada de esto añade dependencias a la app.

| Herramienta | Resultado | Lectura |
| --- | --- | --- |
| **Semgrep 1.190.0** (`p/typescript`, `p/javascript`, `p/github-actions`, `p/secrets`; 123 reglas) | 305 archivos, **0 hallazgos** | Sin reglas propias todavía; entra en el CI (`--error`). |
| **Slither 0.11.6** | **62 resultados, 0 altos** | Marcaba un alto falso positivo (`uninitialized-state` en `_boards` del Ranking, escrito por asiento a través de una referencia de storage). Silenciado con `// slither-disable-next-line` y justificación. Ese alto era la causa de que el job de Slither del CI fallara. |
| **Solhint 6.2.5** con `.solhint.json` | **0 errores** | Con `solhint:recommended` a pelo salían 1.347 avisos de estilo y NatSpec; se filtraron de forma justificada (incluido `avoid-tx-origin`, que es la decisión EIP-7702). |
| **OSV-Scanner 2.8.1** | 72 avisos (34 altos) en 1.228 paquetes → **0** con `osv-scanner.toml` | Todos de dependencias de Expo 54 / Metro 0.83: `image-size`, `tar`, `node-forge`, `js-yaml`, `domutils`. El fix exige Expo 55, que rompe el stack. Política explícita con caducidad 30-09-2027. |
| **Trivy** (`vuln,secret`) | 30 vulnerabilidades (8 altas), **0 secretos** | Mismo conjunto que `npm audit`. |
| **npm audit** | 30 avisos (1 bajo, 23 moderados, 6 altos) | Ya medido. |
| **Gitleaks** | 45 commits, **0 fugas** | Historial completo. |
| **TruffleHog** | **0** en el árbol versionado | El único aviso fue una URL de ejemplo dentro de `node_modules/ethers` (no versionado). |
| **Aderyn** | **Retirado por Cyfrin** | El instalador oficial responde «Aderyn has been retired» y no publica binarios. Se sustituyó por Solhint. |
| **Halmos 0.3.3 + z3** | No ejecuta los tests actuales | Fallan en `setUp()` porque usan `deployCode(string)`, cheatcode no soportado. Hace falta escribir propiedades simbólicas propias. |
| **Echidna 2.4.0** | Sin contratos de propiedades | No hay `echidna_*` en el repo; el fuzzing de hoy es Forge (256 ejecuciones, invariantes 204.800). |
| **MobSF, apktool 3.1.0, jadx 1.5.7, frida-tools 14.13.2, objection 1.12.5, adb, apksigner, zipalign** | **Instalados, sin APK** | Se corren cuando exista el APK. Con Hermes, MobSF/jadx no verán el TypeScript: solo nativo y cadenas. |

**CI ampliado**: `Semgrep`, `Solhint`, `OSV`, `Snyk` y `SonarCloud` en `.github/workflows/ci.yml`. Snyk y SonarCloud usan los secretos `QUATRIVIUMSNYK` y `QUATRIVIUMSONARQUBECLOUD` y se saltan solos si faltan. `sonar-project.properties` usa la clave `usercardjoke1036991-star_QUATRIVIUM-3.3` y la organización `usercardjoke1036991-star`; si en SonarCloud son otras, se cambian esas dos líneas.

En el primer run real quedaron en verde Hardhat, Foundry, TypeScript, Slither, Semgrep, Solhint y OSV. Snyk y SonarCloud fallaron por motivo explicado y enmendado:

| Herramienta | Resultado del run | Lectura |
| --- | --- | --- |
| **Snyk** (CI, `QUATRIVIUMSNYK`) | 51 avisos altos, 49 IDs de Snyk no cubiertos | Son los mismos paquetes de Expo 54 (`tar`, `node-forge`, `undici`, `image-size`, `js-yaml`, `minimatch`, `css-select`, `domutils`, `open`, `plist`). La política `.snyk` tenía IDs viejos; se añadieron los 49 con caducidad 30-09-2027 y se quitaron 3 ignores de scripts ya borrados. |
| **SonarCloud** (CI, `QUATRIVIUMSONARQUBECLOUD`) | Token y proyecto correctos (`BOUND`), rechaza el escaneo desde CI | El proyecto tiene activado el Análisis Automático y SonarCloud no admite las dos cosas a la vez. El paso queda condicionado a la variable del repositorio `SONAR_CI_SCAN=1`, que se crea cuando se desactive Automatic Analysis (Administration > Analysis Method). Jose desactivó Automatic Analysis y creó la variable `SONAR_CI_SCAN=1` (1 de enero de 2027); desde entonces el escaneo lo hace el CI con `sonar-project.properties`. |

**Arreglo de esta pasada**: `.gitignore` ignora ya los reportes de auditoría (`mobsf-report.json` incluido), con lo que `npm run security:check` vuelve a pasar (antes fallaba).

## Revisión de SonarCloud y Snyk (31 de diciembre de 2026, noche)

Se revisaron las capturas de SonarCloud (41 issues, Quality Gate en rojo) y de Snyk (29 abiertas: 0 altas, 26 medias, 3 bajas; 53 ignoradas; 0 con arreglo). Arreglos aplicados:

- **Borrado `i18n/gap-translations.json`**: volcado de traducciones de 306 KB sin uso (0 referencias en código). Era el origen de 24 avisos de SonarCloud («"password" detected…») y de 57k líneas infladas. El test de `cyber-hardening` ahora comprueba que el archivo no vuelva.
- **`components/UsernameSection.tsx`**: dos ramas iguales en el `catch`; queda una sola línea.
- **`.github/workflows/ci.yml`**: los `curl` del OSV exigen HTTPS también en redirecciones (`--proto '=https' --proto-redir '=https' --tlsv1.2`); `npx --yes` sustituido por instalación local con `npm i --no-save --no-package-lock --ignore-scripts` (Solhint, Snyk, `@sonar/scan`) y el binario de `node_modules/.bin`; el escáner de SonarCloud se salta hasta que exista `vars.SONAR_CI_SCAN=1`.
- **Resto de SonarCloud**: `lib/forge-std` (3 avisos) es librería vendorizada y queda fuera con `sonar-project.properties`; `test/cobro.test.js` y los tests sin aserción son falsos positivos (`expectAmt` y comparaciones BigInt); `test/app-tasa-canje-frase.test.js:36` es el `expect(section, key)` intencional.
- **Snyk**: las 29 abiertas son de Expo SDK 54 (`tar@7.5.22`, `glob@14.0.9`, `undici`, `node-forge`…), sin arreglo compatible hasta Expo 55; siguen cubiertas por `.snyk`.

### Reparto de los 41 avisos de SonarCloud

Tras los arreglos, 31 quedan en `Fixed` (24 de `i18n/gap-translations.json`, 4 de `npx` y 2 de `curl` en `ci.yml`, 1 de `components/UsernameSection.tsx`). Los 10 que seguían en `Open`:

- 2 en `lib/forge-std/scripts/vm.py` (líneas 41 y 128): librería de tests versionada; queda fuera con `sonar.exclusions` (`lib/**`) al escanear desde CI.
- 4 en `test/cobro.test.js` (líneas 30, 32, 76, 86): falso positivo de tipos (`bigint` contra `bigint`).
- 1 en `test/app-tasa-canje-frase.test.js:36`: el `expect(section, key)` con mensaje es intencional.
- 3 en `test/alta-invitacion.test.js:123`, `test/alta-registro.test.js:43` y `test/ranking.test.js:89`: falso positivo de «sin aserción»; usan el helper `expectAmt` de `test/helpers.cjs`.

Ninguno es un fallo real ni toca contratos. Al reanalizar desde CI (commit `10d89ce`) cayeron los 31 `Fixed` y los 2 de `forge-std` y quedaron 8. Los 8 de tests se corrigieron en el commit `e7098c6`: las comparaciones de BigInt se hacen como texto, el mensaje de `expect(section, ...)` es una plantilla y los tres tests usan `expect` directo en vez de solo `expectAmt`.

Resultado en SonarCloud el 1 de enero de 2027 (revisión `e7098c6`): 0 violaciones, 0 bugs, 0 code smells, 0 vulnerabilidades, Security/Reliability/Maintainability en A, hotspots revisados 100 %, líneas 34.504 (antes ~57k, por excluir `lib/` y `contracts/`), Quality Gate **en verde**. La cobertura de la app no se mide (0 %) y no hay reporte LCOV: la condición de cobertura solo se evaluará cuando entre código nuevo sin tests.

### README

Las secciones «Abierto», «Pendiente antes de dinero real», «Pendiente cuando Jose lo ordene» y «Pendiente de despliegue» se fundieron en una sola lista «Lo que falta para terminar la app» (7 puntos) con las condiciones de dinero real debajo. Lo aceptado remite a `HANDOFF.md`, sección 5.

## APK y desbloqueo (1 de enero de 2027)

- **MobSF v4.7.2** sobre el APK `1.0.2` (versionCode 4, build `69e10d30`, SHA-256 `3a604a77…298d1a`): 48/100 (grado B). Sin secretos, sin WebView, sin `TrustManager` permisivo y sin módulo de actualizaciones por aire en el APK. Falsos positivos: `eval` (0 en el bundle), los `http://` de librerías (CSS, SVG, `localhost:8545`), SMS/contactos, «RNG inseguro»/SHA-1/MD5/logs y el AES/CBC de la librería de biometría. Se aceptan `libc++_shared.so` sin stack canary (React Native) y el `ClipboardFileProvider` exportado (expone solo `cache/.clipboard/`). apktool/aapt2/apksigner/zipalign: `allowBackup=false`, sin texto claro, firma v2, alineación 16 KB correcta.
- **`web/.well-known/assetlinks.json`**: la huella no era la del certificado del APK; ahora es `97:0D:3F:4E:BD:9A:97:D6:53:63:DA:7D:FD:55:A3:C5:74:22:9D:1F:CA:98:10:52:9A:AE:22:73:1B:6F:11:69`. Falta publicar la web: hoy `/.well-known/assetlinks.json` devuelve 503.
- **`plugins/withQuatriviumAndroidSecurity.js`**: sin `pin-set` (los pines de Cloudflare caducaban el 2027-10-01 y rotan; queda solo HTTPS obligatorio) y arquitecturas fijadas a `arm64-v8a` y `armeabi-v7a` por `android/gradle.properties` (`reactNativeArchitectures`); la inyección anterior en `app/build.gradle` no coincidía con la plantilla de SDK 54 y el APK traía x86/x86_64 (91 MB; quedará en ~54 MB).
- **Desbloqueo en frío**: `boot` de `AppLockGate` pasaba `bioEnabled: bioReadyNow` con `bioReadyNow = false`, así que la huella se descartaba al abrir la app (con huella marcada pedía la contraseña; con solo huella nunca la ofrecía). Ahora pasa `bioEnabled: enabled`; el diálogo de huella sigue sin lanzarse solo (MIUI). El vigilante de 20 s (`failOpen`) usa también `startMethodQueue`. «Usar la contraseña» y «Usar el PIN de 6 dígitos» se ofrecen siempre desde la pantalla de bloqueo aunque solo haya un método marcado. `authMethodsLead` aclara (17 idiomas) que la contraseña no se puede eliminar y que el arranque siempre pide el candado.
- **Recuperación**: si se olvida el PIN, a los 10 fallos queda bloqueado y la pantalla pasa a contraseña; si tampoco se recuerda, «Recuperar cuenta» (frase de 12/24 palabras + usuario + contraseña nueva) restaura la cuenta.
- **Textos**: `liquidarLead` pasa a «No paga el usuario principal, quien liquida recibe 5 % como recompensa del fondo de crédito.» y `canjeCondBlocked` a «Aún faltan requisitos para canjear.», en los 17 idiomas.
- **Tests**: 538 en verde (535 + 3 nuevos que sellan el arreglo del desbloqueo).

## Auditoría completa del repositorio (1 de enero de 2027, tarde)

Revisión end-to-end de contratos, app, scripts, textos y matemática con todo el arsenal que no es de APK.

### Herramientas y resultado

| Herramienta | Resultado |
| --- | --- |
| `npm run typecheck` (check-i18n + check-external-services + tsc) | OK. 849 claves en 17 idiomas, 0 copiadas de `en`, 0 servicios prohibidos. |
| ESLint y Prettier | 0 avisos. |
| Solhint 6.2.5 | 0 avisos. |
| Semgrep 1.190.0 (`p/typescript`, `p/javascript`, `p/github-actions`, `p/secrets`) | 0 hallazgos (123 reglas, 304 archivos). |
| OSV-Scanner 2.8.1 | 0 (72 avisos filtrados por decisión documentada en `osv-scanner.toml`). |
| Trivy fs | 30 (8 altas, 13 medias, 9 bajas), todas en herramientas de desarrollo: `js-yaml`, `node-forge`, `glob`, `minimatch`, `tar`. Ninguna se empaqueta en el APK. |
| `npm audit` | 27 en dependencias declaradas de producción y 30 con las de desarrollo; mismo origen (CLI de Expo, Metro, Hardhat). |
| Gitleaks | 54 commits, 7,62 MB, 0 secretos. |
| TruffleHog 3.97.9 | 0 en el repo (se excluyó `node_modules`). |
| Slither 0.11.6 | 62 avisos, 0 altos (`fail_on: high` no dispara): 14 `unused-return`, 10 `incorrect-equality`, 10 `calls-loop`, 8 `immutable-states`, 4 `reentrancy-benign`, 3 `shadowing-local`, 3 `missing-zero-check`, 3 `reentrancy-events`, 2 `divide-before-multiply`, 2 `reentrancy-no-eth`, 2 `constable-states`, 1 `return-bomb`. Ya clasificados. |
| Hardhat | 538 pruebas en verde (≈10 min). |
| Foundry (`FOUNDRY_PROFILE=ci`) | 94 pruebas en verde, incluidas las invariantes (256 corridas, 204.800 llamadas, 0 revertidas). |
| `security:check` | OK. |
| `production:check` | 1/6: solo `eas-store`. Faltan despliegue, admins, quórum, dominio de invitación y RPC. |
| SonarCloud | Quality Gate en verde (último análisis de CI). |

### Matemática y matemática financiera: comprobación cruzada

- **Escalera L1–L100**: `LoanTierSeed.sol` y `constants/loanTiers.ts` coinciden en los 100 niveles (importe, tasa y plazo) y en las cuotas (50 / 60 / 25 000 / 100 000 LUSD). 0 diferencias.
- **L101–L1000**: `LoanLadder.params` es la misma fórmula que la app: 10 000 + 1 100·t, tasa 800 − min(t, 394) pb, plazo 90 + t/10 días.
- **Solicitudes**: 5 por nivel hasta 500 y 3 de 501 a 1000; el bono del nivel 1000 se repite cada 5 pagos a tiempo. Igual en app y contrato.
- **Comisiones**: 15 / 8 / 6 / 4 / 2 / 0,8 / 0,4 % en `QuatriviumFameLib.generationBps` y en `constants/commissions.ts`. La fama de red por generación (100·bps/1500 → 0, 53, 40, 26, 13, 5, 2) coincide en `QuatriviumFame.fameForGeneration` y en `constants/reputation.ts`.
- **Reparto del interés**: 15 % fundador, 35 % generaciones 1–5 y, desde la 6, solo lo que sobre por encima del 40 % reservado al fondo. El fondo retiene siempre ≥ 40 % del interés y las comisiones no pasan del 60 %. Cuadra con `POOL_FLOOR_BP = 4000`.
- **Interés retenido**: 5 % al seguro de crédito (`splitInsurance`), 25 % del neto a la hucha de premios (`PRIZE_POOL_BPS = 2500`) y el resto al fondo. La app usa los mismos números.
- **Alta**: 10 invitador + 2 fondo + 1 fundador + 1 bienvenida + 1 Reserva = 15 LUSD; orgánico 12 + 2 + 1 = 15 LUSD. Contrato y `constants/altaConfig.ts` iguales.
- **Fama**: 100 por LUSD donado o aportado, canje 500 de red por 1 LUSD, racha 100 por día con hitos 7 / 30 / 100 / 365 → 5 / 25 / 100 / 500 LUSD. Igual en contrato y app.
- **Reserva**: 30 días, techo 12 % anual, tramos 50 y 500, extra 10 % / 20 % con corte del fundador 5 % / 8 % / 12 %, nivel mínimo 10. Igual.
- **Ranking**: 400 puestos en 4 divisiones de 100, nivel mínimo 15, base (401 − puesto) por multiplicador de 1,00 a 3,00 (pasos 0,25 / 0,25 / 0,5 / 0,5 / 0,5) y umbrales que doblan por división (referidos 5/25/100/400/1000, préstamos 100…50 000, racha 7/30/100/200/365, nivel 15/30/60/100/200). Igual en `QuatriviumRanking` y `utils/rankingPoints.ts`. Bote 0,5 % sobre el suelo del 20 %, hucha 25 %, reclamo ajeno a los 30 días con 10 % para quien reclama y caducidad a los 60.
- **Hitos de nivel**: 400 / 4 000 / 7 000 / 8 500 / 9 000 / 11 500 / 13 500 / 16 000 / 18 000 / 20 000 = 107 900 LUSD (igual que `QuatriviumLeveling.TOTAL_MILESTONE_BONUS`).
- **Mora**: 30 días de gracia, luego 10 de fama por día y por nivel, más la quita fija de 200 al marcar moroso. La app usa 30 y 10·nivel.
- **Curva de tasa**: base 100 pb, óptimo 8 000 pb, pendientes 400 y 2 000 → del 1 % al 5 % hasta el 80 % de utilización y hasta el 9 % al 100 %; se aplica el máximo entre curva y tasa del nivel, con tope global del 80 % y del 70 % en préstamos grandes.
- **Liquidación**: 5 % de lo que cubre el fondo de seguro (`LIQUIDATION_REWARD_BPS = 500`).
- **Redondeo**: `utils/rankingPoints.ts` redondea (`Math.round`) y el contrato trunca (`/10000`). Puede diferir en 1 punto de pantalla; no toca dinero.

### Hallazgos abiertos (sin tocar)

1. **No hay cerrar sesión ni cambio de cuenta en el mismo teléfono**: `signOutSavedSession`, `clearSavedSession` y `hasWalletSession` no se usan en ninguna pantalla y no existe texto de cerrar sesión. «Recuperar cuenta» tampoco sirve para cambiar de cuenta, porque `restorePasswordForPhrase` rechaza otra billetera en el mismo aparato (`wallet-other-app`). Decidir: agregar «Salir» o documentar que hay que borrar los datos de la app.
2. **`QuatriviumLeveling.sol` no se despliega ni lo usa la app**: solo lo usan las pruebas. Sus constantes duplican lo que ya hace `QuatriviumCredit`. Decidir si queda como documentación o se retira.
3. **`REFERRAL_BONUS` (0,5 LUSD)**: se expone en `referralReputation()` pero ninguna transferencia la paga; solo se usa para el anti-sybil de L1 y como suelo de caja del 20 %. La app muestra 0 y el contrato devuelve 0,5. Unificar.
4. **`withdrawLiquidity` siempre revierte** y `lpShares`/`totalShares` se acumulan sin poder canjearse nunca. Es coherente con «el fondo no es un LP», pero el aporte es a fondo perdido y el texto debería decirlo.
5. **`FundsConfirmHost` con huella corta la cola** de métodos en Transferir / Pedir / Pagar (`return true`), mientras la pantalla dice que se piden todos. Pendiente de decisión.
6. **70 exportados de la app sin un solo uso**, entre ellos los trozos del alta (`CREDIT_ALTA_*`, `CREDIT_SELLO_LUSD`), `formatPoolBonus`, `referralsForNextBonus`, `founderFamePoints`, `famaFromUsd`, `reservaExtraComisionWei`, `rachaBonusUsd`, `nextRachaHito`, `POOL_FLOOR_BP`, `MAX_LOAN_USD`, `MAX_LEVEL_BONUS_USD`, `MILESTONE_BONUS_TOTAL_USD`, `APP_ENV`, `isStoreProduction`, `CREDIT_ACCESS_LUSD`, `creditAccessPaidUsd`, `liveCreditBlockReason`, `loanGateBannerRows`, `calculateLoanWithInterest`, `shouldSendDebtReminder`, `generateMasterPassword`, `setBiometricEnabled`, `biometricAvailable`, `anchorLockAttempt`, `isLockOnOpenEnabled`, `getAuthMethod`, `setAuthMethod`, `setAuthMethods`, `clearOwnProfile`, `rememberProfile`, `initialsFromName`, `avatarColorForWallet`, `PUBLIC_PROFILE_BATCH`, `checkUsernameAvailable`, `clearClaimedUsername`, `cachedProtocolCaps`, `getWalletSigner`, `setTxErrorLang`, `moraBenefitsBlocked`, `RANKING_RESCUE_BP`, `IconBadge`, `RANK_LADDER`, `startWait`, `PIN_SPLIT_WIDE`, `extractInviteNameFromUrl`, `takeDeviceRetry`, `getConfigurableStables`, `isZeroAddress`, `getKnownFamaAddress`, `withCurrentRpc`, `clearFameLeaderboardCache`, `clearReferralNetworkCache`, `setInterReady`, `getDeviceHash`, `claimDeviceWallet`, `signOutSavedSession`, `subscribeSessionCleared`, `hasWalletSession`.
7. **`services/fundsConfirm.ts`**: los cuatro envoltorios de interruptores son funciones vacías con parámetro `_enabled` sin usar; nadie las llama porque los interruptores viven en `authPrefs`.
8. **`utils/creditGates.ts`**: queda la puerta vieja de «acceso 2 LUSD legado» y `isHiddenVerificationDonation` (siempre `false`), sin uso en pantalla.
9. **Comentarios desactualizados con «USDT»** en `QuatriviumFameLib` (líneas 33 y 190) y `QuatriviumFame` (línea 38); `ERC20Mock` usa el símbolo `USDT`. `test/identity.test.js` nombra `QuatriviumAlta` (hoy `QuatriviumOnboarding`).
10. **Textos**: 849 claves por idioma, 0 claves usadas sin definir y 1 sola clave definida sin uso (`rtlNeedsRestart`). Sin `TODO` ni `FIXME` en el código.

### Cierre: decisiones tomadas y lo aplicado (misma tarde)

Jose ordenó aplicar la Tanda 1 (contratos, textos y comentarios) y la Tanda 2 (app), con pruebas nuevas.

1. **Bono de 0,5 LUSD**: no se paga. `referralReputation()` devuelve `bono = 0`; la constante `REFERRAL_BONUS` se queda porque se usa para el anti-sybil del nivel 1 y para el suelo de caja del 20 %.
2. **Aporte al fondo**: se quedan `lpShares` y `lpValue` (la app los muestra como «su posición») y se añade el aviso `poolNoWithdrawNote` en la pantalla del fondo, en los 17 idiomas: el aporte queda en el fondo y no se retira; a cambio se recibe fama de caja. `withdrawLiquidity` sigue con su `revert`.
3. **Puntos del ranking**: `boardPoints` de `utils/rankingPoints.ts` trunca igual que `QuatriviumRanking.pointsOf` (bps enteros y división entera, sin `Math.round`). Casos de prueba actualizados: 571, 586 y 592.
4. **«Salir de esta cuenta»** (nuevo): `services/signOut.ts` con `signOutAccountOnDevice()` borra la huella, los candados locales (`wipeLockRecords()` en `appLock`), la bóveda (`wipeAppWallet`), el usuario reclamado, el perfil propio y las cachés, y al final avisa con `signOutSavedSession()`. Fila con confirmación destructiva en Ajustes → Seguridad y `AppLockGate` escuchando `subscribeSessionCleared` para volver a la pantalla de entrada. Para regresar hacen falta la frase de 12/24 palabras y la contraseña.
5. **Confirmación de fondos**: se quitó el atajo silencioso de huella del propósito «seguridad» (ahora pide el primer método disponible en la ventana visible). Transferir, Pedir y Pagar ya pedían todos los métodos marcados en serie; queda sellado con prueba.
6. **Código muerto retirado**: `creditAccessPaidUsd`, `loanGateBannerRows`, `liveCreditBlockReason`, `CREDIT_ACCESS_LUSD`; los cuatro envoltorios vacíos de `fundsConfirm.ts`; `formatPoolBonus`, `referralsForNextBonus`, `founderFamePoints`, `REFERRAL_NETWORK_POINTS`; `rachaBonusUsd`, `nextRachaHito`; `calculateLoanWithInterest`; `shouldSendDebtReminder`; `moraBenefitsBlocked`; `hasWalletSession`. Se conservan a propósito las constantes del dinero (`CREDIT_ALTA_*`, `CREDIT_SELLO_LUSD`, `POOL_FLOOR_BP`, `MAX_LOAN_USD`, `MAX_LEVEL_BONUS_USD`, `MILESTONE_BONUS_TOTAL_USD`, `famaFromUsd`, `reservaExtraComisionWei`) como espejo de las reglas del contrato.
7. **Textos de los contratos**: «USDT» pasa a «LUSD» en `QuatriviumFame` y `QuatriviumFamaLib`; `ERC20Mock` usa el símbolo `LUSD`; `test/identity.test.js` nombra `QuatriviumOnboarding`.
8. **`rtlNeedsRestart` se conserva**: lo usa `LanguageContext` por variable (`lookup(next, 'rtlNeedsRestart')`), así que el escáner de claves no lo veía. Igual pasó con `isHiddenVerificationDonation`, que usa `movementHistory`. Los dos avisos se detectaron con `tsc` y se restauraron.

**Verificación de cierre**: `typecheck` OK (855 claves × 17 idiomas, 0 copiadas), ESLint 0, Prettier OK, Hardhat **554** (538 + 16 nuevas en `test/auditoria-cierre.test.js`), Foundry **94**, Slither 64 avisos con 0 altos, `security:check` OK.

## Segunda vuelta del APK (2 de enero de 2027)

APK nuevo: build EAS `afb25b0a-beab-4e7d-aa69-321f068aec11`, versión 1.0.2 (versionCode 4), **56.385.163 bytes** (antes 95.480.212), SHA-256 `9a9e2d32d512e825afb3402705e4f1634836f9227b4dae4f2ede48143297aa7d`.

Arsenal ejecutado sobre ese binario:

- **MobSF 4.7.2**: **48/100 (grado B)**, 2 altas, 15 medias y 1 informativa, igual que la primera vuelta. Las dos altas son (1) `https://quatriviumcredit.app/.well-known/assetlinks.json` devuelve **503** —es el pendiente de publicar la web; la huella ya es la correcta— y (2) `ClipboardFileProvider` exportado, aceptado porque solo expone `cache/.clipboard/`. Informe en `/appsec_dashboard/384d97417744341e0fe3fdaf06b69322/` y PDF en `~/Escritorio/auditoria 2.pdf`.
- **aapt2**: paquete `com.quatrivium.sovereign`, versionCode 4, targetSdk 36; `native-code` solo `arm64-v8a` y `armeabi-v7a`.
- **apksigner**: firma v2 con la misma llave; SHA-256 del certificado `97:0D:3F:4E…6F:11:69`, igual que `assetlinks.json`.
- **zipalign -c -P 16 -v 4**: exit 0.
- **apktool**: `network_security_config.xml` sin `pin-set` y con `cleartextTrafficPermitted="false"` en base y en `quatriviumcredit.app`; sin `google_app_id`, `gcm_defaultSenderId`, `google_api_key` ni `firebase_database_url`; sin cadenas `AIza…`, `BEGIN PRIVATE` ni `api_key`.
- **Manifiesto**: `allowBackup=false`, `usesCleartextTraffic=false`, `extractNativeLibs=false`, sin `debuggable`, sin `QUERY_ALL_PACKAGES`; `autoVerify=true` en `/invite`, `/history` y `/room` más el esquema `quatrivium-sovereign`; el único proveedor exportado es `ClipboardFileProvider`.
- **strings**: solo documentación de librerías (MDN, w3.org, react.dev), la pool de RPC de Arbitrum One, hosts de blockscout y `exp.host` de la librería de notificaciones.
- **jadx (6.750 clases)**: 0 `setJavaScriptEnabled`, 0 `addJavascriptInterface`, 0 `TrustManager` propio, 0 `getImei`. `getDeviceId` es solo `KeyCharacterMap.getDeviceId()` (teclado); `READ_SMS` solo aparece como texto dentro del bundle; `Runtime.exec` es el `getprop metro.host` del soporte de desarrollo de React Native, inactivo en release.
- **Textos nuevos dentro del bundle**: «Salir de esta cuenta», «Cerrar su sesión de este teléfono», «Cerrar sesión en este teléfono…», «Ha cerrado sesión en este teléfono» y «…no se retira».

Hallazgos nuevos de esta vuelta (los tres son recortes, no riesgos):

1. **`CAMERA` y el escáner de códigos de Google (ML Kit) viajan en el APK sin usarse**: la app solo abre la galería (`launchImageLibraryAsync` en `components/PublicIdentityForm.tsx`). El plugin de `expo-image-picker` pide el permiso con el texto «para escanear códigos QR» y arrastra `libbarhopper_v3.so` (4,9 MB arm64 + 3,2 MB armv7) y `assets/mlkit_barcode_models` (≈ 9 MB en total). Arreglo: quitar `cameraPermission` del plugin, bloquear `android.permission.CAMERA` y dejar solo galería.
2. **`expo-dev-client` está en `dependencies`**: mete `expo.modules.devlauncher` y `devmenu` entre las clases, aunque sin actividad en el manifiesto (queda inerte). Pasarlo a `devDependencies` recorta el APK.
3. **`expo-notifications`** arrastra `com.google.android.c2dm.permission.RECEIVE`, `RECEIVE_BOOT_COMPLETED` y clases de Firebase; sin `google-services.json` no se envía nada a Google y las notificaciones son locales (recordatorios de pago). Se queda, pero conviene saberlo.

Conclusión: los arreglos de la primera vuelta (huella, sin `pin-set`, dos ABIs) y todo lo nuevo del código no añaden ningún hallazgo. Lo único real que sigue abierto es publicar `quatriviumcredit.app` con `/.well-known/assetlinks.json`.

### Recortes aplicados (2 de enero de 2027)

1. **Cámara fuera**: `app.json` ya no pide `CAMERA` en `android.permissions` (queda en `blockedPermissions` con prefijo completo) y el plugin de `expo-image-picker` lleva `cameraPermission: false`. La app solo usa `launchImageLibraryAsync` (galería) para la foto de perfil.
2. **`expo-dev-client` pasa a `devDependencies`** en `package.json` (y en `package-lock.json`, con `dev: true`). Era él quien metía **ML Kit** (`com.google.mlkit:barcode-scanning` en `expo-dev-launcher/android/build.gradle`), de donde venían `libbarhopper_v3.so` (4,9 + 3,2 MB), `assets/mlkit_barcode_models` y el `CAMERA` heredado. El perfil `development` de `eas.json` conserva `developmentClient: true`; `preview` y `production` no lo piden.
3. **`expo-notifications` se queda**: solo se usan notificaciones locales (recordatorios de pago) y, sin `google-services.json`, el permiso `c2dm` y las clases de Firebase quedan inertes.

### Portada, salida y frase numerada (2 de enero de 2027)

Tres arreglos salidos de las pruebas de Jose en el teléfono:

1. **La portada ya no se queda colgada.** En `useWeb3Balances`, el `finally` marca `setGatesReady(true)` siempre que la vuelta siga viva (antes solo si `accountKnown`), y sin billetera se libera de inmediato. En `app/index.tsx` hay vigilante de **8 s**: si la cadena no responde, la portada muestra **Reintentar** (`appWalletRetry`), que relanza `refetch()`.
2. **«Salir» borra también el autenticador**: `wipeLockRecords()` llama a `clearAuthenticator()` (secreto, wrap e intentos), con `import()` dinámico para no crear ciclo con `appLock`.
3. **Frase numerada**: nuevo componente `PhraseWords` en `AppLockGate`, que pinta las palabras como fichas con su número (1…24 o 1…12). Se usa al entregar la frase y como vista de lo que se va escribiendo en «Recuperar cuenta», para no tener que contar palabras.

3 pruebas nuevas en `test/auditoria-cierre.test.js` (22 en ese archivo). `typecheck`, ESLint, Prettier y **560** pruebas de Hardhat en verde.

Pruebas nuevas en `test/auditoria-cierre.test.js` (3): que `CAMERA` no está en `permissions` y sí en `blockedPermissions` con `cameraPermission: false`; que la app solo abre la galería; y que `expo-dev-client` está en `devDependencies` y no en `dependencies`, con `developmentClient: true` solo en el perfil de desarrollo. `typecheck`, ESLint, Prettier y **557** pruebas de Hardhat en verde.

## Ensayo en Arbitrum Sepolia (2 de enero de 2027)

Antes de desplegar en Arbitrum One se hizo la prueba completa en la red de prueba **Arbitrum Sepolia**
(chainId 421614). Firmó una billetera de prueba nueva, cuya llave vive en `.env` (fuera de git); no se
pidió ni se copió la llave de ninguna billetera real. El fundador y las 3 admins y 3 cobradoras son las
billeteras previstas (B1 como fundadora, `admins[0]` y `cobradores[0]`).

### Direcciones (8 transacciones: librería + 7 contratos)
| # | Contrato | Dirección |
|---|---|---|
| 0 | ERC20Mock (LUSD del ensayo) | `0x0d441b6a5541BB8fEfa5Bba16bFd9888a13141Bf` |
| 1 | QuatriviumFameLib (librería enlazada) | `0x71e89680811CbE4838E9666246096c4244B7337b` |
| 2 | QuatriviumFame | `0x471c138eC53c3a9b265435Fb34De206d020B1F1B` |
| 3 | QuatriviumCollections | `0x0AE596300ACbdA3362d55EE3B1e20dd711F0631B` |
| 4 | QuatriviumCredit | `0xB1f6731C3a2C2226EB3841A5A27Cb66511CC74E9` |
| 5 | QuatriviumReserve | `0xC4Cf97b133d0Bccc924dF47e82f3f3B0FA18ca92` |
| 6 | QuatriviumOnboarding | `0x09ECC8739a7EB4C9c6E45313E8897e55D7Ff5576` |
| 7 | QuatriviumRanking | `0x11231ef1C71330e322E467c12FEBbEE4561CEbA9` |
| 8 | QuatriviumReleases | `0x184df98b1415283f0dC19cAf2E328C5BB8e4E75e` |

### Cableado comprobado en la cadena
- Código presente en las 8 direcciones (790 a 23.887 bytes).
- `Credit.founder()` = fundadora y `adminList(0..2)` = las 3 admins configuradas.
- `Credit` apunta a Fame, Ranking y Collections; `Fame` apunta a Credit, Onboarding y Reserve; Reserve y Ranking apuntan al Credit y al token; `Releases.founder()` = fundadora.
- `Credit.sequencerFeed()` = `0x000…000`: en Sepolia no hay feed (el contrato solo lo exige en 42161).
- `loanTier(1)` = 1 LUSD, 7 días, 10.000 bps y `loanTier(100)` = 10.000 LUSD, 90 días, 800 bps: la escalera real quedó en el contrato.
- `REFERRAL_BONUS` sigue en 0,5 LUSD como constante; el bono de reputación ya se paga en 0.

### Recorrido funcional (20 caminos con efecto y 13 rechazos correctos)
- Alta sin código (15 LUSD) → fondo +2, reserva +1, cobrador 0 +12. Cuadra.
- Préstamo nivel 1 → capital 1 + interés 1 = 2 LUSD; al pagar: deuda 0, nivel 1, pagos a tiempo 1.
- Donación de 5 LUSD → 100 de fama por LUSD (100.000 → 100.500).
- Depósito de liquidez de 1000 LUSD → `lpValue` 950 (5 % de seguro), tasa base 100 bps, utilización 0.
- Aporte al bote de la reserva, entrada al ranking (400 → 800 puntos).
- Segundo usuario con código de referido: alta con código (10 al padrino, 1 de bienvenida, 1 a la fundadora, 2 al fondo, 1 a la reserva), préstamo y pago; **comisión de 0,15 LUSD al padrino** (15 % del interés).
- Rechazos correctos: acciones de admin desde una cuenta normal, publicar versión sin ser fundadora, hito inexistente, premio de racha antes de 7 días, canje de fama de red sin tenerla, registro y alta repetidos, nivel bloqueado, segundo préstamo activo, reserva con nivel 1 (`LevelTooLow()`, `MIN_LEVEL` = 10), desbloqueo antes de 30 días (`LOCK` = 2.592.000 s) y `flagDefaultIfOverdue` sin deuda vencida (`not due`).
- No se puede recorrer en la red lo que depende del reloj o de los admins (mora de 30 días, penalización diaria de fama, quita de 200, `liquidate`, racha de 7/30/100/365 días, hitos por nivel, desbloqueo de la reserva, `closePeriod`/`claim` del ranking, gobernanza de 2 de 3 admins con 72 h y comisiones de generaciones 2 a 5). Eso lo cubren las 560 pruebas de Hardhat y las 94 de Foundry con invariantes.

### Gas del ensayo
0,0004596 ETH de prueba gastados en los 8 despliegues (≈22,5 M de gas a 0,02 gwei). En Arbitrum One el mismo despliegue se estima en ≈0,000451 ETH.

### Para Arbitrum One
`npm run deploy:arbitrum` con `LUSD_ADDRESS=0x93b346b6BC2548dA6A1E7d98E9a421B42541425b`,
`SEQUENCER_FEED=0xFdB631F5EE196F0ed6FAa767959853A9F217697D`, `CONFIRM_MAINNET=yes` y
`CONFIRM_FOUNDER_WALLET=yes`. Solo hace falta ETH en Arbitrum One en la billetera que firma (no en
Ethereum, y nada de LUSD); la firmante no tiene que ser la fundadora, y la fundadora debe ser una
billetera normal sin código. Comprobado en Arbitrum One: el feed oficial tiene código, el LUSD oficial
existe y las 6 billeteras tienen saldo 0 en esa red. Después: pegar las 7 direcciones en `eas.json`
(production y preview) y `constants/deployedAddresses.ts`, y compilar el APK una sola vez.

Los seis scripts temporales del ensayo se borraron; el `.env` con la llave de prueba queda fuera de git.
