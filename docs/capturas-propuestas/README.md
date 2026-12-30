# Capturas de propuesta

Maquetas de referencia (no son capturas del teléfono) con los textos aplicados en español,
generadas con los scripts `plans/propuestas/spec_clasificacion.py` (Clasificación, 11 imágenes)
y `plans/propuestas/spec_aplicado.py` (Inicio, Bonos, Canje, Red de referidos e Historial,
6 imágenes), usando los colores reales de `theme/palette.ts` (tema oscuro) y los textos
vigentes de `i18n/locales/es.json`.

- Las capturas reales de la app siguen en `docs/capturas-pantallas/`.
- Las maquetas no llevan la barra de estado ni la barra de navegación de Android.
- En la Clasificación, los números de ejemplo salen de simular 400 cuentas con las fórmulas del
  código: puesto 1 a 400 en cuatro divisiones de 100; puntos = (401 − puesto) × multiplicador de
  marcas; suma de Referidos, Préstamos, Racha y Nivel; recompensa del mes = bote × puntos ÷ puntos
  de quienes cobran (nivel 15 o más y sin mora), con un máximo de ejemplo de $25.00.
- La billetera que mira en la Clasificación es «PruebaQC», Usuario 237.
- **Las 7 filas de «Sus resultados» son los botones que eligen la tabla** (en la app son
  `TouchableOpacity` que llaman a `setKind`). La fila activa se marca con borde verde y fondo
  de chip; la tabla de abajo cambia a la elegida.
- La ventanita «Introducción» en la app está cerrada y abre con el «+»; en las maquetas se
  muestra abierta para poder leer el texto.
- En las filas de la Clasificación, la cuenta en mora lleva la etiqueta roja «En mora» junto al
  nombre y, en la tabla Puntos, el aviso «En mora: este mes no puede reclamar.».
- En el Historial, cada sección (Préstamos, Transferencias, Bonos y Apoyo) pagina de 8 en 8 con
  «Página {page} de {pages}» y el paginador ‹ 1 2 … n ›; el paginador solo se pinta si la sección
  tiene más de una página. Mora va dentro de Préstamos y no pagina. «Acceso de pago único» no
  pagina: no crece (un solo pago por cuenta).
- Los montos de la tabla de comisiones de la Red de referidos son del préstamo de ejemplo
  (nivel 10: $100 al 34 % → interés $34).

## Archivos

| Archivo | Pantalla | Qué muestra |
|---|---|---|
| `10-inicio.png` | Inicio | las fichas de Servicios con sus entradas al día (Cuenta, Línea de crédito, Niveles de préstamo, Rangos, Clasificación, Bonos, Canje, Red de referidos, Historial, Fondo de crédito, Reserva de inversión, Donar y Racha) |
| `18-inicio-clasificacion.png` | Inicio (nivel 12) | la ficha «Clasificación» con el candado y «Beneficios y recompensas en LUSD cada mes desde el nivel 15.» |
| `18-clasificacion-bloqueada.png` | Clasificación (nivel 12) | ventanita «Introducción» con el texto nuevo, candado («Desde el nivel 15 accede a la clasificación y a sus beneficios: su progreso queda registrado.») y «Sus resultados» con las 7 filas, sin botones ni tabla |
| `18-clasificacion-abierta.png` | Clasificación (nivel 15) | todo: Introducción, tabla viva, «Sus resultados» (Puntos activo), reglas con «recompensa», «Máximo de la recompensa del mes», página 1 de 40 con los puestos 1 a 10 y sus marcos, paginador, botón verde «Reclamar recompensa en LUSD» y «Actualizar» |
| `18-clasificacion-acciones.png` | Clasificación (puertas al contrato) | «Actualizar mi puesto» (`entrar`), «Cerrar el mes anterior» (`cerrarPeriodo`), «Reclamar por este usuario (10 %)» (`reclamarPor`) en tres filas, «Sus resultados» con el aviso rojo de mora y el botón de reclamar en gris |
| `18-clasificacion-abierta-pagina-11.png` | Clasificación (página 11 de 40) | puestos 101 a 110 con marcos de División II; filas con «En mora» y «En mora: este mes no puede reclamar.», «Su lugar en la clasificación cuenta para la recompensa desde el nivel 15.» y «PruebaQC · Usted» |
| `18-clasificacion-referidos.png` | Tabla Referidos (fila activa) | ordenada por referidos (304 cuentas, 31 páginas); «N referidos» y «Puesto N · ×mult · N puntos» |
| `18-clasificacion-prestamos.png` | Tabla Préstamos (fila activa) | ordenada por LUSD pagado (268 cuentas, 27 páginas); «N pagados · N pedidos · $X» y «Puesto N · ×mult · N puntos» |
| `18-clasificacion-racha.png` | Tabla Racha (fila activa) | ordenada por días de racha (307 cuentas, 31 páginas); «N días de racha» y «Puesto N · ×mult · N puntos» |
| `18-clasificacion-nivel.png` | Tabla Nivel (fila activa) | ordenada por nivel (400 cuentas, 40 páginas); «Nivel N» y «Puesto N · ×mult · N puntos» |
| `18-clasificacion-fama.png` | Tabla Fama (fila activa) | vitrina: «N fama», sin línea de puesto ni de recompensa (se ve, no paga) |
| `18-clasificacion-bonos.png` | Tabla Bonos (fila activa) | vitrina: «N reclamados · $X», sin línea de puesto ni de recompensa; 234 cuentas con bono, 24 páginas |
| `19-bonos.png` | Bonos | catálogo con la entrada nueva («Cada 100 niveles hay un bono del fondo; … cada 5 pagos a tiempo se gana un bono de 20 000 LUSD.»), el nivel 100 listo con «Reclamar bono en LUSD» y los niveles 200 a 600 bloqueados |
| `20-canje.png` | Canje de fama | entrada nueva, condiciones (con «Registro en la red completo»), fama por donar o aportar, fama de red, «Fama de racha: 0. Se reclama en Racha.», red disponible, ya convertida, montos de $1.00 a $1.000.00, importe, «Recibirá …», «Máximo a convertir: …» y el botón «Convertir …» |
| `21-red-referidos.png` | Red de referidos | entrada con «Recibe comisión…», «Invitar», «Historial de referidos» (comisiones, bono por alta y total), «Ver personas», «Puntos de reputación» (sin la frase repetida) y «Comisiones al pagar» con la tabla «Generación · Del interés · Monto al pagar» y los ejemplos por nivel |
| `22-historial.png` | Historial | entrada nueva, «Historial reciente.», Préstamos (Préstamo y Pago) con Mora dentro (sin «Al fondo»), Transferencias, Bonos, Apoyo y Acceso de pago único |
| `22-historial-paginas.png` | Historial con páginas | secciones con más de 8 filas (Préstamos «Página 2 de 3», Transferencias «Página 1 de 2» y Bonos «Página 1 de 4») con su paginador ‹ 1 2 … n › debajo de las tarjetas; «Acceso de pago único» no pagina |
| `22-historial-vacio.png` | Historial (sin movimientos) | los textos de vacío de cada sección: «Sin préstamos.», «Sin mora.», «Sin transferencias.», «Sin bonos.», «Sin donaciones.» y «Sin pagos de acceso.» |

En las 6 maquetas por tabla de la Clasificación se repite la entrada, la tabla viva,
«Sus resultados» con la fila activa, las reglas y la recompensa máxima; abajo va la tabla que
abre.

## Cómo se regeneran

```bash
python3 plans/propuestas/spec_clasificacion.py
python3 plans/propuestas/spec_aplicado.py
```

Requiere Python 3 y Pillow, y las fuentes Noto Sans del sistema. Los scripts antiguos
`plans/propuestas/spec_a.py` y `plans/propuestas/spec_b.py` corresponden a lotes anteriores
sobre pantallas que no se tocaron en esta ronda y no forman parte de este juego.
