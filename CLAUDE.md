# THE BEACH

Juego de playa en el navegador, con three.js (global `T`). Lo escriben varias IA para Juanpe y Leo: ninguna persona edita el código a mano.
Responde siempre en español claro. Lo que entra en `main` se publica solo en https://juanpe0027-a11y.github.io/the-beach/, con gente jugando.

## Antes de tocar nada

1. `git pull`: puede haber cambios del otro. Trabaja dentro de este repositorio; no copies encima archivos de otra carpeta, porque borrarías
   lo que el otro haya subido.
2. Lee `docs/AVISOS.md`: ahí se dejan instrucciones el Claude de Juanpe y el de Leo. Cumple primero las que sean para ti.
3. Mira qué ha cambiado el otro: `git log -15 --format="%h %an: %s"`. Si ha tocado lo mismo que tú, lee su cambio (`git show`) y
   trabaja encima: no lo deshagas. Si `CLAUDE.md` ha cambiado con el `git pull`, vuelve a leerlo.
4. Busca en `docs/MAPA.md` qué archivo es y **quién lo usa**. Lee entero solo lo que vayas a cambiar.
5. No abras `vendor.js` (three.js) ni `mapa.js`, `urbe.js`, `siles.js` y `rutas.js` (datos generados): son enormes.
6. Si vas a añadir una actividad, un vehículo o una zona, sigue `docs/RECETAS.md`.

## Antes de publicar, siempre

```
node pruebas/revisar.mjs     lee el código: nombres que no existen, orden de carga, archivos que faltan, versión (segundos)
node pruebas/jugar.mjs       juega solo a casi todo y mira si hay errores (unos minutos; necesita Chrome)
```

- Si sale **FALLO**, arréglalo antes de subir. Si ya estaba antes de tu cambio, dilo.
- Si sale **AVISO**, puedes publicar, pero mira si se puede evitar.
- **Prueba solo lo que has cambiado**, no el juego entero cada vez: `--solo muelle,minis` (trozos) o `--pasos horno,surf` (pasos de la partida), en ordenador y con
  `--movil`. La partida entera, una vez y solo si tocas algo común: la carga, el bucle, los mandos, el mapa.
- Si has tocado la lista de carga o algo que se ejecuta al cargar: `node pruebas/jugar.mjs --lento`.
- Si has tocado mandos o pantalla: `node pruebas/jugar.mjs --movil`. Si has añadido dibujos o personajes: `node pruebas/jugar.mjs --iphone`; el iPhone cierra la
  página si se llena la memoria, así que un mismo dibujo se carga una vez y se comparte (como `CARAS`, en `inicio.js`).
- Si has tocado algo que se ve entre jugadores (`netSend`, `updatePeers`, `compartir.js`, cómo se sube uno a las cosas): `node pruebas/sala.mjs`.
  Son dos jugadores en una sala de mentira, uno hace cosas y el otro mira si las ve. Tarda unos dos minutos; `--solo jeep,kayak` prueba solo eso.
  Con `--contra origin/main`, el segundo lleva la versión publicada: así sabes que la tuya y la de quien aún no ha recargado se entienden.
- Si has tocado `guardia.js` o el modo en que una actividad lee lo de los demás: `node pruebas/raros.mjs` (`--paseando` y `--jugando` lo parten en dos).
  Le manda al juego jugadores con datos rotos de todas las clases. Tarda un minuto y medio.
- Sube la versión en los dos sitios, con el mismo número: `KITE_VER` en `escenario.js` y `kite-ver` en `index.html`.
- Incluye `docs/MAPA.md` en el cambio: lo actualiza el revisor.
- Al terminar, di qué has probado y qué no.

Para jugar a mano sin entrar en la sala: `node pruebas/jugar.mjs --ver`.

## Cómo está montado

- Archivos normales, sin compilar. Se cargan en el orden de la lista de `index.html` y **comparten los mismos nombres globales**.
- Un archivo nuevo va en esa lista, antes de `arranque.js`, que es siempre el último: pone el juego en marcha cuando ya está todo.
- Lo que era `juego.js` está repartido por temas: `viento.js`, `material.js`, `estado.js` (`R`, `GAME`, olas, costa), `controles.js` (`IN`),
  `fisica.js`, `postura.js` (`J`), `camara.js`, `minimapa.js`, `sonido.js`, `inicio.js` (JUGAR), `sala.js` (`NET`) y `notas.js`. En `juego.js` queda el
  bucle (`fotograma`): qué se hace en cada fotograma y en qué orden.
- Ejes: +X sur, -X norte, -Z mar, +Z tierra. Todo en metros.

| Nombre | Qué es |
|---|---|
| `R` | El jugador: posición, rumbo, velocidad y estado |
| `WK` | A pie o subido a algo. `WK.ph` dice a qué: `free`, `drive`, `nado`, `kayak`, `ketch`, `pesca`, `bbuc`, `buzo`, `boat`… |
| `ACT` | Las fichas: lo que cada actividad cuenta de sí misma (`actividades.js`) |
| `CAR`, `CARS` | El vehículo que usas o tienes cerca, y todos. `c.K` es su ficha; `c.m`, su modelo |
| `J` | La postura del cuerpo |
| `GAME` | Modo (`kite`, `wing`, `sup`), pausa y reloj |
| `IN` | Mandos y teclado |
| `GUARDIA` | El filtro de lo que mandan los demás, y lo que hace que un fallo no pare el juego (`guardia.js`) |
| `NET` | La sala. `NET.peers` son los demás; `P.st`, lo último que han mandado |
| `KET`, `PES`, `BUC`, `TW`, `KAY` | Velero, barca de pesca, buceo, barca de wake y kayak |
| `ICO` | Los iconos (`iconos.js`): `ICO.svg('kayak')`. En los botones no se usan emojis, que en cada móvil salen distintos |
| `MENUS`, `EQUIPO` | Pausa y botones de la pantalla (`menus.js`, con sus estilos en `menus.css`); amigos, equipos e invitaciones (`equipo.js`) |
| `MANDOS`, `DESTINOS` | Volante, pedales, palanca y «Soltar vela» de lo que se conduce (`mandos.js`); la pantalla Actividades (`destinos.js`) |
| `VUELCO` | El vuelco de los quads. `c.vu` es lo que lleva girado cada uno (no toques `c.q` a mano) |
| `SH`, `RCG`, `TR`, `CTL`, `VID` | Vehículos compartidos, ayudantes que recogen, tráfico, controles de policía, papeles y vida |

## Reglas

- **`wake.js` y sus trozos (`wake-*.js`) se editan directamente.** No los vuelvas a generar con `wake.py`: borraría cambios hechos después.
  Dentro de ellos, `R`, `IN`, `RIDER`, `CAM`, `say`… son los del wake: si un trozo necesita algo más de `wake.js`, pásaselo en su llamada.
- **Si GitHub rechaza tu subida** porque hay cambios nuevos: `git pull`, conserva los dos trabajos, usa el siguiente número de versión, repite las
  pruebas y sube. Nunca `git push --force`.
- **Un cambio, un tema.** No reordenes de paso lo que no te han pedido.
- **Lo que viaja por la sala no cambia de forma** (`st.*` en `netSend`): conviven jugadores con versiones distintas. Para algo nuevo, una clave
  nueva que los antiguos puedan ignorar.
- **Lo que llega de otros jugadores no es de fiar.** Todo pasa por `guardia.js`: al añadir una clave a la sala, apunta su forma en `FORMA`. Si lo que llega es un número
  de una lista (un barco, una pista), comprueba que existe antes de usarlo; los nombres, en pantalla, siempre con `esc()`.
- **`CARS` no cambia de orden.** Por la sala se manda el número de cada vehículo en esa lista. Los nuevos, siempre al final.
- **Encierra lo nuevo** en `const NOMBRE = (() => { …; return { … }; })();`, como `kayak.js`: un solo nombre global por archivo.
- **No sustituyas funciones de otro archivo** (`groundH = …`). Cambia la original o añádele una opción.
  La excepción es `mejoras/`: gráficos, fluidez y mapa nuevos, que se ponen encima del juego al cargar. Van al final de la lista, justo antes de `arranque.js`, y
  `mejoras/encendido.js` los enciende: con `MAQ.pon(0)` vuelve el aspecto de antes. Si cambias el dibujo de algo y no se nota, mira ahí.
- **Usa lo que ya existe** (`clamp`, `lerp`, `smooth`, `rnd`, `nearestSpot`, `mergeParts`, `say`): está en `docs/MAPA.md`.
- **Líneas de menos de 160 caracteres** en lo nuevo: una línea enorme obliga a reescribirla entera y choca con los cambios del otro.
- Cada archivo empieza explicando qué hace, y los comentarios dicen el porqué.
- **Las pruebas nunca entran en la sala real** (`salas/kite-wing-tatanka`). No abras el juego publicado para probar.
- El repositorio es público: ni claves, ni correos, ni datos de personas.

## Hacia dónde vamos

Por pasos pequeños, sin parar las novedades. Todas las actividades tienen ya su ficha (`ACT`, en `actividades.js`): **las nuevas nacen con ella**.
No añadas `WK.ph === '…'` en `andar.js`, `controles.js`, `juego.js`, `musica.js` ni `recoge.js`: si falta algo, ponle un campo a la ficha.
Lo siguiente: archivos más pequeños, cada uno con un solo tema, y más adelante módulos.
