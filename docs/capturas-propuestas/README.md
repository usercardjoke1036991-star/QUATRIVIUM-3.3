# Capturas de propuesta (textos aprobados, aún sin aplicar a la app)

Estas imágenes son **maquetas de referencia**, no capturas del teléfono. Se generaron con
un script que imita el tema oscuro de la app (colores reales de `theme/palette.ts`) para
mostrar cómo se verían las pantallas con los textos aprobados el 2026-12-24.

- Las capturas reales de la app no se tocaron: siguen en `docs/capturas-pantallas/`.
- Las maquetas no llevan la barra de estado ni la barra de navegación de Android.
- Los textos de las maquetas son los aprobados en `plans/textos-pendientes.md`; al aplicar
  los cambios a la app se reemplazarán las capturas reales por nuevas capturas del APK.

## Archivos

| Archivo | Pantalla | Cambios que muestra |
|---|---|---|
| `04-bienvenida.png` | Bienvenida | solo marca y botones «Abrir cuenta» y «Recuperar cuenta» |
| `05-abrir-cuenta-credenciales.png` | Datos de inicio de sesión | título nuevo, rótulo «Código de referido (opcional)» y campo «Código de invitación» |
| `06-frase-recuperacion.png` | Frase de recuperación | «Son la llave de acceso a su cuenta.» |
| `07-identidad-publica.png` | Identidad pública | texto nuevo y «Nombre público de la red» |
| `09-vincular-billetera.png` | Vincular billetera | texto nuevo, «Monto mínimo: 0,01 LUSD.» y botón «Generar monto de verificación» |
| `19-bonos.png` | Bonos | entrada corta y catálogo en una sola frase |
| `20-canje.png` | Canje de fama | entrada nueva y tarjeta «Cuenta en Arbitrum One.» |
| `21-red-referidos.png` | Red de referidos | «paga» en lugar de «cancela», sin la línea de invitación y comisiones sin la lista repetida |
| `23-fondo-credito.png` | Fondo de crédito | sin la entrada, «Financia créditos y suma fama.» y sin «no se retira» |
| `24-reserva.png` | Reserva | entrada y texto nuevos, sin «no garantizado» |
| `25-donar-proyecto.png` | Donar al proyecto | «Donar suma fama.» |
| `26-racha.png` | Racha diaria | racha al pagar el alta |
| `27-alta.png` | Alta | «Para acceder a las funciones...» y reparto corto |
| `28-cuenta.png` | Cuenta | «Cuenta» y «Cuenta en Arbitrum One.» |
| `29-linea-credito.png` | Línea de crédito | «Pague en la fecha pactada.» y «...cuando su red pague crédito...» |
| `30-niveles-prestamo.png` | Niveles de préstamo | nivel sin los textos quitados y «paga este nivel» |
| `31-billetera.png` | Inicio con Billetera abierta | tarjeta con el texto de vincular aprobado y la red una sola vez |
| `32-configuracion.png` | Configuración | sin la entrada |
| `33-configuracion-seguridad.png` | Seguridad | sin la entrada y resumen de Candado con «inactiva» |
| `36-seguridad-frase.png` | Frase secreta | «Anótela en un lugar seguro y personal.» |
| `39-seguridad-autenticador.png` | Autenticador | sin la entrada del QR |
| `42-como-funciona.png` … `46-como-funciona-5.png` | Cómo funciona | versión nueva, con Red y Bonos en filas |

## Cómo se regeneran

```bash
python3 plans/propuestas/spec_a.py
python3 plans/propuestas/spec_b.py
```

El motor de dibujo está en `plans/propuestas/render.py`. Requiere Python 3 y Pillow, y las
fuentes Noto Sans del sistema.
