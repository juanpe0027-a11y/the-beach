'use strict';
// =====================================================================================
//  EL MAREO DE LA CERVEZA: un minuto justo desde el último trago. La cámara se balancea, a pie vas haciendo eses y al volante el coche se te va.
//  Si te paran en un control (control.js), das positivo; pasado el minuto, como si nada.
//    gira   cuánto se te va el rumbo ahora mismo, de -1 a 1 (0 sin mareo). Lo suman andar.js al andar y jeep.js al volante
// =====================================================================================
const MAREO = (() => {
  const DURA = 60, S = { t: 0, gira: 0, k: 0, bebe, tick, camara };
  let av = null, ve = '';
  function bebe() {
    S.t = DURA;
    VOZ.pre(['a', 'b'].flatMap(k => ['sopla', 'posi', 'libre'].map(n => 'ctl-' + k + '-' + n)));
  }
  function tick(dt) {
    const iba = S.t > 0, t = GAME.t;
    S.t = Math.max(0, S.t - dt);
    S.k = lerp(S.k, S.t > 0 ? Math.min(1, 0.35 + S.t / 25) : 0, 1 - Math.exp(-dt * 0.8));
    if (S.k < 0.005) S.k = 0;
    S.gira = S.k * (0.62 * Math.sin(t * 0.9) + 0.38 * Math.sin(t * 2.1 + 1));
    if (iba && !S.t) say('YA SE TE HA PASADO', 'clean', 1.8);
    if (!av) {
      av = document.createElement('div');
      av.id = 'marAv';
      $('hud').append(av);
    }
    const q = S.t > 0 ? `Mareo · ${Math.ceil(S.t)} s` : '';
    if (q === ve) return;
    ve = q;
    av.textContent = q;
    av.classList.toggle('ve', !!q);
  }
  function camara() {   // después de colocar la cámara de siempre
    if (!S.k || !GAME.running) return;
    const t = GAME.t;
    camera.rotateZ(S.k * 0.13 * Math.sin(t * 0.85));
    camera.rotateY(S.k * 0.05 * Math.sin(t * 1.3 + 1));
    camera.rotateX(S.k * 0.03 * Math.sin(t * 1.7));
  }
  return S;
})();
