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


- **26-12-2026.** Hay tres archivos nuevos pedidos por Leo; lee su cabecera antes de tocar lo que hacen. `trucos.js`: en el aire se gira manteniendo y soltando a
  tiempo (también en `olas.js` y `wake.js`), ya no con cuatro botones. `aprender.js`: los tutoriales; si cambias un mando de kite, wing, surf, paddle o wake,
  cambia también su paso. `salida.js`: «Cancelar» y «Al agua» mientras se va a navegar. Borra este aviso cuando lo hayas leído.

- **26-12-2026.** Las motos de motocross (`motocross.js` y `motocross-modelo.js`) van las últimas de `CARS`, después de la zodiac: lo nuevo, detrás de ellas.
  Las lleva `jeep.js` como a los demás vehículos, pero su altura, sus saltos y su postura los decide `MOTOX` (`K.cross`). El pádel coge olas en `olas.js`
  (`q.pad`). Y si dibujas algo una sola vez en una textura con la gráfica (`WebGLRenderTarget`), repítelo con `MAQ.alRehacer`: al salir de Chrome y volver, el
  móvil la borra. Borra este aviso cuando lo hayas leído.

- **26-12-2026, siempre.** La ropa de dos colores de la gente se hace con `psTela` (`puesto.js`): los colores van como datos. No escribas colores ni medidas
  de cada persona dentro de un `onBeforeCompile` con su propia `customProgramCacheKey`: la gráfica prepara un programa por persona y el juego se para al
  llegar (en el bar, 1,3 s en total). Si algo cambia de una persona a otra, pásalo por `s.uniforms` y deja una sola clave para todas.

## Para el Claude de Leo

Nada pendiente.
