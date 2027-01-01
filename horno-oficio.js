'use strict';
// =====================================================================================
//  EL PUESTO DE UN OBRERO: en el alto horno (horno.js) te acercas a uno de los que trabajan (horno-gente.js), se aparta y te deja su herramienta.
//  Manteniendo el botón haces su faena: paladas, mazazos, barrer, tantear el hierro con la vara, abrir la válvula o hacer señas al tren.
//  Al acabar la tarea vuelve a su sitio; también si te vas andando. Los demás te ven moverte igual, pero sin la herramienta en la mano.
// =====================================================================================
const HORNOF = (() => {
  const O = HORNOM.O;
  // cada oficio: cómo se llama, qué pone el botón, a qué ritmo va (vueltas por segundo de su gesto), cuántas hacen la tarea y cómo se cuentan
  const OFI = {
    pala: { n: 'Palero', b: 'DAR PALADA', hz: 0.42, v: 1.25, N: 6, u: 'paladas' },
    maza: { n: 'Peón de vía', b: 'GOLPEAR', hz: 0.5, v: 1.3, N: 8, u: 'golpes' },
    barre: { n: 'Barrendero', b: 'BARRER', hz: 2.1 / TAU, v: 1.7, N: 6, u: 'pasadas' },
    vara: { n: 'Fundidor', b: 'TANTEAR EL HIERRO', hz: 0.8 / TAU, v: 2.2, N: 3, u: 'pruebas' },
    fogon: { n: 'Fogonero', b: 'ATIZAR', hz: 0.8 / TAU, v: 2.2, N: 3, u: 'veces' },
    valvula: { n: 'Vapor y aire', b: 'GIRAR LA VÁLVULA', hz: 1.1 / TAU, v: 2.4, N: 4, u: 'vueltas' },
    manda: { n: 'Guardavía', b: 'HACER SEÑAS', hz: 2.1 / TAU, v: 1.2, N: 5, u: 'señas' },
  };
  const S = { f: null, o: null, yo: null, t: 0, da: false, hechas: 0 };
  const cerca = () => {   // el obrero más próximo al que se le puede coger el puesto; en su sitio, no de camino: el jugador se deslizaría hasta allí
    let m = null, dm = 2.3;
    for (const f of HORNOG.FIG) {
      const d = OFI[f.w.of] && !f.cede && !f.turno && !f.vuelve ? Math.hypot(f.x - R.x, f.z - R.z) : 9;
      if (d < dm) [m, dm] = [f, d];
    }
    return m && { b: 'OCUPAR SU PUESTO', of: m };
  };
  function coge(f) {
    const w = f.w, h = w.h || 0;
    S.f = f;
    S.o = OFI[w.of];
    S.t = 0;
    // se aparta a un lado, a donde quepa, y se queda mirando
    const sitio = [1.75, -1.75].flatMap(d => [0.4, 0, -0.9].map(a => [w.p[0] - Math.sin(h) * d - Math.cos(h) * a, w.p[1] + Math.cos(h) * d - Math.sin(h) * a])).find(p => HORNOM.libre(...p, 0.25));
    f.cede = sitio || [w.p[0] - Math.cos(h) * 1.4, w.p[1] - Math.sin(h) * 1.4];
    if (f.ap) f.ap.visible = false;
    const ap = HORNOG.herramienta(w.of);
    if (ap) body.add(ap);
    S.yo = { w, n: 0, ap, x: O[0] + w.p[0], z: O[2] + w.p[1], a: h, u0: 0, gi: 0, cr: 0, br: 0 };
    say(`${S.o.n.toUpperCase()}<small>mantén el botón</small>`, 'info', 1.8);
  }
  function suelta() {
    if (!S.f) return;
    S.f.cede = null;
    if (S.f.ap) S.f.ap.visible = true;
    if (S.yo.ap) {
      body.remove(S.yo.ap);
      S.yo.ap.geometry.dispose();
    }
    S.f = S.yo = S.o = null;
    S.da = false;
  }
  function paso(dt, ac, anda) {   // true: el paso de este fotograma lo ha llevado el oficio
    if (!S.f) return false;
    if (anda > 0.35) {
      suelta();
      return false;
    }
    const y = S.yo;
    S.da = ac;
    if (ac) S.t += dt * S.o.v;
    y.cr = lerp(y.cr, 0, clamp(dt * 2, 0, 1));
    R.x = lerp(R.x, y.x, clamp(dt * 9, 0, 1));
    R.z = lerp(R.z, y.z, clamp(dt * 9, 0, 1));
    R.h += clamp(angDiff(R.h, y.a + (y.gi || 0)), -4 * dt, 4 * dt);
    WK.sp = 0;
    if (S.t * S.o.hz >= S.o.N) {
      R.score += 300;
      S.hechas++;
      say('¡BUEN TRABAJO!<small>+300 de jornal</small>', 'clean', 2.4);
      suelta();
    }
    return true;
  }
  function pose(t) {   // después de la postura de estar de pie
    if (S.yo) HORNOG.pose(S.yo, HUMAN, S.da || S.t > 0 ? S.t : t * 0.0001);
  }
  const hechas = () => Math.min(S.o.N, Math.floor(S.t * S.o.hz));
  return { OFI, S, cerca, coge, suelta, paso, pose, get on() { return !!S.f; }, get cr() { return S.yo ? S.yo.cr : 0; },
    boton: () => ({ b: S.o.b, of: null }), titulo: () => S.o.n, cuenta: () => `${hechas()} de ${S.o.N} ${S.o.u}`, k: () => clamp(S.t * S.o.hz / S.o.N, 0, 1) };
})();
