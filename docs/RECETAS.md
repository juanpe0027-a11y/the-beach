# Recetas

Para lo que se añade a menudo. Los números de línea cambian: busca por el nombre.

## Un vehículo

Ejemplo pequeño y completo: `quad.js`.

1. Archivo nuevo con su ficha (`K`), su modelo y `CARS.push(…)`. Copia la ficha de uno parecido con `{ ...QUAD.K, … }`.
2. `index.html`: en la lista de carga, **detrás de todos los que hacen `CARS.push`**. `quad.js` no cumple esto y no se debe mover:
   la sala usa el número de cada vehículo en `CARS`, y cambiarlo mezclaría vehículos entre versiones distintas.
3. Su sitio (`…_HOME`): añádelo en `policia.js`, en la lista de obstáculos de la ronda (busca `QCA_HOME`).
4. `viaje.js`: su punto en el mapa grande (busca `QCA`).
5. `index.html`: la ayuda, si se explica allí.
6. Prueba: subir, acelerar, bajar, y que al irte lejos no se pierda (`recoge.js`).

## Una actividad en la que el jugador va subido a algo

Ejemplo: `kayak.js`. Elige un valor nuevo para `WK.ph` y busca `'kayak'` en todo el código. **Si te dejas un sitio no sale ningún error**:
solo falla un botón, la cámara o la música.

| Archivo | Dónde | Para qué |
|---|---|---|
| `andar.js` | `AUTO` | Que no lo trate como un movimiento automático |
| `andar.js` | `updateWalk` | Moverse: llama a tu `step(dt)`. El orden importa: lo que va detrás de `anula()` se puede cancelar |
| `andar.js` | `placeWalk` | Colocar el cuerpo: `place(t)` |
| `andar.js` o `juego.js` | cámara de a pie o `updateCamera` | Distancia y altura, o tu propia cámara |
| `juego.js` | `drawSticks` | Texto del mando y de los botones de acción y de bajar |
| `juego.js` | `hud` | Marcador |
| `juego.js` | `frame` | Si algo se mueve aunque no vayas subido: `tick(dt, t)` |
| `juego.js` | `netSend` | Lo que mandas a los demás, con una clave nueva |
| `juego.js` | `MOV`, dentro de `NTX` | Añade la clave si cambia sin parar: así gasta menos datos |
| `juego.js` | `posePeer` | Cómo te ven los demás |
| `musica.js` | `mood` | Qué música suena |
| `recoge.js` | lista que empieza por `'free', 'drive'` | Que te traigan el material |
| `barcos.js` | `NAD.step`, `ABO` | Subirse desde el agua o desde otro barco |
| `viaje.js` | `travel`, `drawBig` | Viajar con el mapa mientras vas subido, y su punto |

Después, una línea en la lista `P` de `pruebas/jugar.mjs` para que se pruebe siempre.

## Una zona o un sitio al que viajar

1. `viaje.js`, `PLACES`: el destino del mapa. La prueba rápida lo visita sola.
2. `juego.js`, `zoneName`: el nombre que sale en el marcador.
3. Lo que choca va en `OBST`; por dónde se puede andar lo decide `canWalk`.

## Un modelo, una foto o un sonido

1. Archivo en la raíz, en minúsculas y sin espacios: GitHub distingue mayúsculas y Windows no.
2. Cuanto menos pese, mejor: se descarga en el móvil.
3. Música o sonidos de otros: mira la licencia y pon el autor donde están los demás.
