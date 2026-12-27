'use strict';
// =====================================================================================
//  EL ARRANQUE: pone el juego en marcha. Es SIEMPRE el último archivo de la lista de index.html: el bucle (frame, en juego.js) usa cosas
//  de todos los demás, y con una conexión lenta empezaba antes de que hubieran llegado los barcos y daba error.
//  Antes de la primera imagen, la tarjeta gráfica prepara todos los materiales a la vez. Si se dibuja sin esperar, los prepara de uno en
//  uno y la página se queda congelada. Si tarda demasiado o falla, se empieza igual.
// =====================================================================================
(async () => {
  GAME.listo = true;   // ya han llegado todos los archivos
  if (GAME.running) salen();   // ha pulsado JUGAR antes de tiempo (inicio.js)
  try { FLU.pronto(); } catch (e) { /* se juntarán después */ }
  const tope = new Promise(ok => setTimeout(ok, 12000));
  try { await Promise.race([renderer.compileAsync(scene, camera), tope]); } catch (e) { /* se prepararán al dibujar */ }
  clock.getDelta();   // lo que ha tardado no cuenta como tiempo de juego
  frame();
})();
