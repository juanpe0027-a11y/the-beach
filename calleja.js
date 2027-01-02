'use strict';
// =====================================================================================
//  LO QUE ROZA EL COCHE al pasar por una calle: tapias, vallas y coches aparcados. Lo llama jeep.js al conducir.
//  La forma de los aparcados es la suya, no la de la cuadrícula de 1 m: por ella se perdía hasta un metro de paso a cada lado.
//  Aquí no hay ninguna ayuda al volante: la hubo, giraba el coche sola y se quitó. El coche solo gira con lo que manda el jugador.
// =====================================================================================
const CALLEJA = (() => {
  const roza = (x, z) => { const c = URB.cls(x, z); return c === 3 || c === 6 && enAuto(x, z, -0.05) || MCIR.valla(x, z); };
  return { roza };
})();
