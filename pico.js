'use strict';
// =====================================================================================
//  EL PICO: llegar hasta las olas y cogerlas, con tabla de surf o con pádel. Antes, desde la arena se tardaba más de un minuto en coger una.
//   1. al entrar al agua cerca de las olas se sale ya en dirección a donde rompen, y se rema más deprisa mientras no se vaya hacia la playa
//   2. si esperas sin remar mar adentro y viene una ola que se puede coger, la tabla se gira sola hacia la playa y coge velocidad
//  Remando mar adentro no hace nada: así se pasan las olas. Las olas están en estado.js; subirse y manejarla, en olas.js.
// =====================================================================================
const PICO = (() => {
  const CERCA = 170, ANTES = 3.6, AVISO = 7;   // metros a las olas · segundos antes de que llegue: cuándo ayuda y cuándo avisa
  let aviso = -99, cogidas = 0, antes = null;

  const cerca = () => WAVES.on && WAVES.far < CERCA;
  // dónde esperar: el punto del camino de la rotura más cercano, sin irse ni al principio (las rocas) ni al final (ya sin fuerza)
  function sitio() {
    const P = SPOT, v = P.len / P.life, s = clamp((R.x - P.x0) * P.ux + (R.z - P.z0) * P.uz, 45, v * (P.life - 21));
    return [P.x0 + P.ux * s, P.z0 + P.uz * s];
  }
  function rumbo(mar) {   // mar: hacia dónde se saldría sin olas
    if (!cerca()) return mar;
    const [x, z] = sitio();
    return mar + clamp(angDiff(mar, Math.atan2(z - R.z, x - R.x)), -1.1, 1.1);
  }
  const playa = () => SPOT.rot + Math.PI / 2;

  // la próxima ola que se podría coger desde aquí y los segundos que faltan
  function viene() {
    let b = null;
    const s = R.x * SPOT.dx + R.z * SPOT.dz, al = waveAl(R.x, R.z);
    for (const w of WAVES.list) {
      const t = (s - w.s) / SPOT.c, e = al - w.pp - SURF_VP * t;   // e: metros que le faltarán a la rotura cuando llegue
      if (w.amp > 0.9 && t > 0 && t < AVISO && e > -38 && e < 38 && (!b || t < b.t)) b = { w, t };
    }
    return b;
  }
  // lo que rema la tabla: [giro, velocidad] si hay que ayudar, o nada
  function ayuda(H, iy) {
    if (!GAME.running || !cerca() || R.noW > 0 || iy < -0.12 || iy > 0.12 && waveTo(H) < -0.3) return null;
    const o = viene();
    if (!o) return null;
    if (o.t > ANTES) {
      if (cogidas < 2 && GAME.t - aviso > 25) {
        aviso = GAME.t;
        say('¡VIENE UNA OLA!<small>suelta el círculo: la tabla se gira y la coge sola</small>', 'info', 2.4);
      }
      return null;
    }
    return [clamp(angDiff(R.h, playa()) * 2.4, -1.7, 1.7), 2.6];
  }
  // a qué velocidad se rema hacia las olas
  const sale = (H, deprisa) => cerca() && waveTo(H) < 0.25 ? deprisa ? 5.4 : 4.3 : 0;
  function cuenta() {   // cogidas a la primera: ya no hace falta explicarlo
    if (R.sw && R.sw !== antes) cogidas++;
    antes = R.sw;
  }
  return { cerca, sitio, rumbo, playa, viene, ayuda, sale, cuenta };
})();
