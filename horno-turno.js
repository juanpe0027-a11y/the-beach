'use strict';
// =====================================================================================
//  EL TURNO DEL ALTO HORNO: los obreros hacen la colada ellos solos, paso tras paso y sin parar (los pasos están en horno.js; los hombres, en
//  horno-gente.js). A cada paso le toca al que trabaja más cerca: va a su sitio, lo hace y vuelve a lo suyo.
//  El jugador se puede meter cuando quiera: si se acerca al sitio del paso, el obrero se aparta y se lo deja; si no lo hace, lo hace él.
//  tick() lo llama horno.js en cada fotograma y devuelve si el obrero tiene apretado el mando (para perforar, tapar o dar aire).
// =====================================================================================
const HORNOT = (() => {
  // a quién le toca cada paso, hacia dónde mira al hacerlo y dónde espera si se lo dejas a él
  const TOCA = [null, ['manda', Math.PI], ['manda', 0], ['valvula', Math.PI], ['vara', -1.3], ['vara', -1.1], ['vara', -0.4], ['maza', -1.35]];
  const ESPERA = 3.5, PACIENCIA = 9;   // segundos que tarda en ir, y lo que te aguarda si estás delante sin hacer nada
  const S = { f: null, t: 0, paso: -1, dp: 99, cerca: 0, obra: 0, ap: false };
  function libera() {
    if (S.f) S.f.turno = S.f.hace = null;
    if (S.f && S.f.ap && !S.f.cede) S.f.ap.visible = true;
    S.f = null;
    S.obra = 0;
    S.ap = false;
  }
  const lado = p => [[1.5, 0.6], [-1.5, 0.6], [0.4, 1.6], [0, -1.6]].map(([a, b]) => [p[0] + a, p[1] + b]).find(q => HORNOM.libre(...q, 0.25)) || p;
  // C es la colada de horno.js; x, z: el jugador; hazlo(): lo mismo que si se pulsara el botón del paso
  function tick(dt, C, P, x, z, hazlo) {
    const clave = C.f * 10 + C.cargas;
    if (S.paso !== clave) {
      libera();
      Object.assign(S, { paso: clave, t: 0, cerca: 0, dp: 99 });
    }
    if (!P.p || C.sube || C.e) {   // no hay nada que hacer: se queda un momento mirando y se va
      if (S.f && (S.obra += dt) > 2.5) libera();
      S.ap = false;
      return false;
    }
    S.t += dt;
    const d = Math.hypot(P.p[0] - x, P.p[1] - z), delante = d < 2.1, viene = d < 28 && d < S.dp - 0.4 * dt;
    S.dp = d;
    S.cerca = delante ? S.cerca + dt : 0;
    if (C.mio && delante) {   // lo estás haciendo tú: si paras un buen rato, sigue él
      if (C.ap) S.cerca = 0;
      if (S.cerca > PACIENCIA) C.mio = false;
    } else if (!delante) C.mio = false;
    if (viene && S.t > ESPERA - 0.6 && S.t < 20) S.t = Math.min(S.t, ESPERA - 0.5);   // te ve venir: te espera
    const [of, h] = TOCA[C.f];
    if (!S.f && S.t > ESPERA) {
      S.f = HORNOG.FIG.find(f => f.w.of === of && !f.cede) || null;
      S.obra = 0;
      if (!S.f && S.t > ESPERA + 14) hazlo();   // no hay nadie en ese puesto: que no se pare la fábrica
    }
    const f = S.f;
    S.ap = false;
    if (!f) return false;
    if (f.cede) {   // le has cogido el puesto
      libera();
      return false;
    }
    const mira = C.mio || delante && S.cerca < PACIENCIA;
    const q = delante || mira ? lado(P.p) : P.p;   // contigo en el sitio, lo hace desde al lado
    f.turno = [q[0], q[1], h];
    const ya = !mira && Math.hypot(f.x - HORNOM.O[0] - q[0], f.z - HORNOM.O[2] - q[1]) < 0.34;
    f.hace = ya ? 'valvula' : null;
    if (f.ap) f.ap.visible = false;
    S.obra = ya ? S.obra + dt : 0;
    if (S.obra < 1.2) return false;
    if (P.man) S.ap = C.f !== 3 || C.temp < 1050;   // el aire, en su punto
    else {
      hazlo();
      S.obra = 0;
    }
    return S.ap;
  }
  return { S, TOCA, tick, libera };
})();
window.__HOT = HORNOT;
