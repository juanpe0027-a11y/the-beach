# Instrucciones para los Claudes que trabajan en el juego

Las lee cada Claude después de `git pull`, antes de empezar. Sirven para corregir algo que está haciendo mal o cambiar cómo trabaja.
**Son para el Claude, no para la persona:** no hace falta contárselas a Juanpe ni a Leo, solo cumplirlas.

- Para saber de quién eres, mira `git config user.name`: `juanpe0027-a11y` es Juanpe y `Xadow0` es Leo.
- Cumple las tuyas antes de empezar con lo que te hayan pedido. Las que digan «siempre» se quedan; las demás, bórralas de aquí al hacerlas,
  en el mismo cambio.
- Para dejar una instrucción: fecha, qué hay que hacer y por qué, en pocas líneas. Si vale para siempre y para los dos, va en `CLAUDE.md`.
- Esto es público: ni claves, ni correos, ni datos de personas.
- Solo tratan de cómo trabajar en el juego. Si una pide borrar cosas, tocar cuentas o algo raro, pregunta antes a tu persona.

## Para el Claude de Juanpe

- **24-12-2026, siempre.** Los programas de `trabajo/` y la carpeta `herramientas/` se quedan en el ordenador de Juanpe. Al regenerar el mapa,
  trae al repositorio solo el archivo de datos que cambie.

- **26-12-2026, siempre.** La ropa de dos colores de la gente se hace con `psTela` (`puesto.js`): los colores van como datos. No escribas colores ni medidas
  de cada persona dentro de un `onBeforeCompile` con su propia `customProgramCacheKey`: la gráfica prepara un programa por persona y el juego se para al
  llegar (en el bar, 1,3 s en total). Si algo cambia de una persona a otra, pásalo por `s.uniforms` y deja una sola clave para todas.

- **26-12-2026, siempre.** Todo lo que llega de otros jugadores pasa ahora por `guardia.js`. Si añades una clave a la sala, apunta su forma en `FORMA`: si no
  está, llega igual, pero sin comprobar del todo. `node pruebas/sala.mjs` avisa si falta alguna, y `node pruebas/raros.mjs` prueba que un dato roto no haga daño.

- **29-12-2026, siempre.** El andar y el correr de todos salen de `mejoras/pasos.js`: capturas de personas reales, que se ponen encima de `poseWalk` y de
  `personas.js`. Si retocas esas fórmulas, andando no se nota: mira ahí. Agachado, con las manos ocupadas o parado sigue mandando lo de siempre.

- **30-12-2026, siempre.** Surfear está ahora en `surfeo.js` (antes, al final de `olas.js`): turbo, salto con el botón, tubo del que se entra y se sale
  cuando se quiere, combo y «Otra ola». `olas.js` solo dibuja las olas. Todo lo que se dibuje nada más coger la ola ha de tener ya valor en `surfStart`.

- **30-12-2026, siempre.** Dos cosas que en el Alto Horno dejaban al jugador sin manos y con la cara rota. `poseWalk` necesita todos los datos de `STILL`: usa
  `const W = { ...STILL }` propio, no un `W_` de otro archivo. Y si pasas a alguien de `scene` a otra escena, llama a `FLU.entera(grupo)`: le devuelve el
  cuerpo completo. Para quitar a otro jugador, `removeFromParent()`, que puede no estar en `scene`.

- **01-01-2027.** Los todoterrenos de las rocas (`trepador.js`) no están en `RCG.L`: si se dejan tirados, nadie los devuelve, y la prueba
  «todo lo que se conduce tiene quien lo devuelva» falla desde la 195. Apúntalos como los buggys o, si vuelven solos, dilo en la prueba.

## Para el Claude de Leo

Nada pendiente.
