# Capturas de propuesta · Clasificación

Maquetas de referencia (no son capturas del teléfono) del rediseño de la pantalla
**Clasificación**, generadas con el script `plans/propuestas/spec_clasificacion.py`
usando los colores reales de `theme/palette.ts` (tema oscuro), los textos acordados
en la ronda de pantallas y las fórmulas de `utils/rankingPoints.ts` y
`utils/fameRankings.ts`.

- Las capturas reales de la app siguen en `docs/capturas-pantallas/`.
- Las maquetas no llevan la barra de estado ni la barra de navegación de Android.
- Los números de ejemplo salen de simular 400 cuentas con las fórmulas del código:
  puesto 1 a 400 en cuatro divisiones de 100; puntos = (401 − puesto) × multiplicador
  de marcas; suma de Referidos, Préstamos, Racha y Nivel; premio del mes = bote ×
  puntos ÷ puntos de quienes cobran (nivel 15 o más y sin mora), con un máximo de
  ejemplo de $25.00.
- La billetera que mira es «PruebaQC», Usuario 237.
- **Las 7 filas de «Sus resultados» son los botones que eligen la tabla** (en la app
  son `TouchableOpacity` que llaman a `setKind`). La fila activa se marca con borde
  verde y fondo de chip; la tabla de abajo cambia a la elegida.

## Archivos

| Archivo | Pantalla | Qué muestra |
|---|---|---|
| `18-inicio-clasificacion.png` | Inicio (nivel 12) | la ficha «Clasificación» con el candado y «El premio del mes se cobra desde el nivel 15.» |
| `18-clasificacion-bloqueada.png` | Clasificación (nivel 12) | lead con las dos frases y la línea de nombres, candado corto («Cada mes se paga un premio según su puesto, marcas y puntaje.») y «Sus resultados» con las 7 filas, sin botones ni tabla |
| `18-clasificacion-abierta.png` | Clasificación (nivel 15) | todo: lead, tabla viva, «Sus resultados» (Puntos activo), premio del mes (origen, reglas de 30 días / 10 % / 60 días y máximo), página 1 de 40 con los puestos 1 a 10 y sus marcos, paginador, «Reclamar premio del mes», nota y «Actualizar» |
| `18-clasificacion-abierta-pagina-11.png` | Clasificación (página 11 de 40) | puestos 101 a 110 con marcos de División II; filas «En mora: este mes no cobra.», «Su puesto se guarda. Cuenta para el premio desde el nivel 15.» y «PruebaQC · Usted» |
| `18-clasificacion-referidos.png` | Tabla Referidos (fila activa) | ordenada por referidos (304 cuentas, 31 páginas); cada fila lleva «N referidos» y «Puesto N · ×mult · N puntos» |
| `18-clasificacion-prestamos.png` | Tabla Préstamos (fila activa) | ordenada por LUSD pagado (268 cuentas, 27 páginas); «N pagados · N pedidos · $X» y «Puesto N · ×mult · N puntos» |
| `18-clasificacion-racha.png` | Tabla Racha (fila activa) | ordenada por días de racha (307 cuentas, 31 páginas); «N días de racha» y «Puesto N · ×mult · N puntos» |
| `18-clasificacion-nivel.png` | Tabla Nivel (fila activa) | ordenada por nivel (400 cuentas, 40 páginas); «Nivel N» y «Puesto N · ×mult · N puntos» |
| `18-clasificacion-fama.png` | Tabla Fama (fila activa) | vitrina: «N fama», sin línea de puesto ni de premio (se ve, no paga) |
| `18-clasificacion-bonos.png` | Tabla Bonos (fila activa) | vitrina: «N cobrados · $X», sin línea de puesto ni de premio; 234 cuentas con bono, 24 páginas |

En las 6 maquetas por tabla se omite la entrada, la tabla viva y el texto del premio
(quedan arriba, igual que en `18-clasificacion-abierta.png`); se muestra la caja de
«Sus resultados» con la fila que se eligió y la tabla que abre.

## Cómo se regeneran

```bash
python3 plans/propuestas/spec_clasificacion.py
```

Requiere Python 3 y Pillow, y las fuentes Noto Sans del sistema.
