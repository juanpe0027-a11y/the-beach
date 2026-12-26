'use strict';
// =====================================================================================
//  EL DEL QUAD: los remolques que se quedan tirados
//  Si dejas por ahí un remolque (con la zodiac, con la moto o vacío) y te apartas un poco, viene alguien en otro quad, se pone delante,
//  lo engancha y se lo lleva a su aparcamiento. Es un quad de los de siempre que estaba en su sitio sin que nadie lo viera, así que en la sala
//  lo ven todos sin mandar nada nuevo (st.cs, st.rg y st.rm). Lo hace uno solo, el que manda en recoge.js; quien recoge lo demás es RCG.
//  S.f: 0, nadie · 1, buscando camino · 2, viene · 3, marcha atrás hasta la lanza · 4, engancha · 5, se lo lleva · 6, lo suelta en su sitio
// =====================================================================================
const ARR = (() => {
  const ESPERA = 25, CERCA = 14, VE = 170, S = { f: 0, t: 0, x: null, q: null, ca: null, m: 0 };
  const DICE = ['¡Otra vez en medio de la playa!', 'Esto se viene conmigo', 'Siempre me toca a mí recogerlo', '¿Quién ha dejado esto aquí?'];
  const libre = (x, z) => RCG.tierra(x, z) < 99, dista = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const punta = x => [x.x + Math.cos(x.h) * x.L, x.z + Math.sin(x.h) * x.L];
  const delante = (x, d) => { const [a, b] = punta(x); return [a + Math.cos(x.h) * d, b + Math.sin(x.h) * d]; };

  // ---- cuál hace falta recoger y quién va
  const suelto = x => x.nuevo && x.tug < 0 && !x.va && dista(x, x.home) > 2.5 && !(x.c.onT && (x.c.who || CAR === x.c && inCar()));
  function quad() {   // uno que esté aparcado en su sitio y que ahora no vea nadie
    return RCG.L.find(q => REM.TUG.includes(q.c) && q.c.K.quad && !q.v && !q.f && !RCG.pillado(q.c) && RCG.enCasa(q) && !REM.lleva(q.c) && !RCG.cerca(q.c.x, q.c.z, VE));
  }
  function sale(x) {   // por dónde aparece: a un rato de aquí y sin que lo veas aparecer
    for (let k = 0; k < 60; k++) {
      const a = Math.random() * TAU, r = 60 + Math.random() * 70, p = [x.x + Math.cos(a) * r, x.z + Math.sin(a) * r];
      if (libre(...p) && !RCG.mira(...p) && !RCG.cerca(...p, 30)) return p;
    }
    return null;
  }
  function empieza(x) {
    const q = quad();
    if (!q) return false;
    RCG.estorbos([q.c, x.c]);
    const p = sale(x);
    if (!p) return false;
    // se arrima por el lado que tenga sitio, adelanta al remolque y se queda delante de la lanza
    const co = Math.cos(x.h), si = Math.sin(x.h), lado = s => [[x.x - si * 3.6 * s, x.z + co * 3.6 * s], [x.x + co * x.L - si * 3.2 * s, x.z + si * x.L + co * 3.2 * s]];
    const L = [1, -1].sort((a, b) => Math.hypot(lado(a)[0][0] - p[0], lado(a)[0][1] - p[1]) - Math.hypot(lado(b)[0][0] - p[0], lado(b)[0][1] - p[1])).map(lado).find(l => l.every(e => libre(...e)));
    const fin = [delante(x, 4.4), delante(x, 6.2)], recto = fin.every(e => libre(...e));
    let cola = L && recto ? [...L, ...fin] : recto ? fin : null;
    if (!cola) { const e = nearestSpot(...punta(x), libre, 9, 1); if (!e) return false; cola = [e]; }
    const c = q.c;
    Object.assign(c, { x: p[0], z: p[1], v: 0, st: 0, used: true, tgt: null, n: (c.n || 0) + 1 });
    c.h = c.vh = Math.atan2(cola[0][1] - p[1], cola[0][0] - p[0]);
    Object.assign(S, { f: 1, t: 0, x, q, cola, recto, ca: RCG.camino(...p, ...cola[0], 2, RCG.tierra) });
    q.v = { quieto: 1, s: 0, v: 0, t: 0, rem: x, pausa: 1e9, ca: { paso() {} } };   // subido y parado mientras busca por dónde
    return true;
  }

  // ---- los tramos: el quad lo mueve recoge.js por el camino que se le da
  const anda = (P, vm) => { S.q.v = { A: RCG.alisa(P), ida: 1, s: 0, v: 0, t: 0, rem: S.x, vm }; };
  function tramo() {   // hacia el aparcamiento: del tirón si está cerca; si no, hasta perderlo de vista
    const H = S.x.home, c = S.q.c, D = Math.hypot(H.x - c.x, H.z - c.z), b = REM.bolaDe(c), ch = Math.cos(H.h), sh = Math.sin(H.h);
    RCG.estorbos([c, S.x.c]);
    S.ult = D < 330;
    if (S.ult) {
      const e = [H.x + ch * (S.x.L - b), H.z + sh * (S.x.L - b)], a = [H.x - ch * 9, H.z - sh * 9];
      S.cola = libre(...a) && libre(...e) ? [a, e] : [nearestSpot(...e, libre, 20, 1) || e];
    } else {
      const k = Math.atan2(H.z - c.z, H.x - c.x);
      let e = null;
      for (const g of [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.6, -1.6, 2.4, -2.4, Math.PI]) { e = nearestSpot(c.x + Math.cos(k + g) * 240, c.z + Math.sin(k + g) * 240, libre, 30, 3); if (e) break; }
      S.cola = [e || [c.x, c.z]];
    }
    S.ca = RCG.camino(c.x, c.z, ...S.cola[0], 2, RCG.tierra);
  }
  function guarda() {   // ya no lo ve nadie: cada cosa en su sitio
    const { x, q } = S;
    if (x && x.tug === CARS.indexOf(q.c)) REM.aCasa(x);
    RCG.llega(q);
    quita();
  }
  function quita() { if (S.q) { S.q.v = null; S.q.sol = 0; if (S.q.f) { RCG.deja(S.q.f); S.q.f = null; } } Object.assign(S, { f: 0, t: 0, x: null, q: null, ca: null, m: 0 }); }
  function abandona() { const q = S.q, x = S.x; if (x && q && x.tug === CARS.indexOf(q.c) && !(CAR === q.c && inCar()) && !q.c.who) REM.desata(x); quita(); }

  function busca(dt) {
    if ((S.m -= dt) > 0) return;
    S.m = 0.5;
    for (const x of REM.L) {
      const c = x.tug >= 0 ? CARS[x.tug] : null;
      if (c && (c.who || c.npc || CAR === c && inCar() || Math.abs(c.v) > 0.2) || !c && !suelto(x) || RCG.cerca(x.x, x.z, CERCA)) { x.tir = 0; continue; }
      x.tir = (x.tir || 0) + 0.5;
      if (x.tir < ESPERA) continue;
      if (c) { if (RCG.L.some(q => q.c === c && RCG.enCasa(q))) { REM.desata(x); x.tir = 0; } continue; }   // su coche ya está aparcado: se queda el remolque
      if (!RCG.cerca(x.x, x.z, VE)) continue;   // no lo ve nadie: ya vuelve solo (remolques.js)
      x.tir = empieza(x) ? 0 : ESPERA - 4;
      return;
    }
  }
  function tick(dt) {
    if (!S.f) { if (GAME.running && RCG.mando()) busca(dt); return; }
    const { x, q } = S, c = q.c, mia = x.tug === CARS.indexOf(c);
    S.t += dt;
    if (!q.v || RCG.pillado(c) || S.f < 5 && !suelto(x) || S.f === 5 && !mia || !RCG.mando()) { abandona(); return; }
    if (S.f < 5 && !RCG.cerca(x.x, x.z, VE + 40) || S.f >= 5 && !RCG.cerca(c.x, c.z, VE) && (!S.ult || !RCG.cerca(x.home.x, x.home.z, VE)) || S.t > 240) { guarda(); return; }
    if (S.ca) {   // el camino, a ratos
      S.ca.paso(2.5);
      if (!S.ca.fin) return;
      const P = S.ca.P;
      S.ca = null;
      if (!P) { if (S.f === 1) guarda(); else if (S.ult && S.f === 5) { S.f = 7; S.t = 0; } return; }
      anda([[c.x, c.z], ...P.slice(1), ...S.cola.slice(1)], S.f === 1 ? 9 : 5.5);
      if (S.f === 1) S.f = 2;
      return;
    }
    if (S.f === 2 && q.v.listo) {
      S.f = 3;
      S.t = 0;
      S.p0 = [c.x, c.z, c.h];
      S.p1 = S.recto ? [...delante(x, -REM.bolaDe(c)), x.h] : S.p0;
      if (q.f) TR.habla(q.f, DICE, 2.6);
    } else if (S.f === 3) {   // marcha atrás, despacio, hasta que la bola queda bajo la lanza
      const d = Math.hypot(S.p1[0] - S.p0[0], S.p1[1] - S.p0[1]), k = d < 0.1 ? 1 : ease(clamp(S.t / (d / 1.1), 0, 1));
      c.x = lerp(S.p0[0], S.p1[0], k);
      c.z = lerp(S.p0[1], S.p1[1], k);
      c.h = c.vh = S.p0[2] + angDiff(S.p0[2], S.p1[2]) * k;
      c.spin -= (k < 1 ? 1.1 : 0) * dt / c.K.r;
      if (k >= 1) { S.f = 4; S.t = 0; }
    } else if (S.f === 4) {
      if (S.t > 1.4 && x.tug < 0) { REM.ata(x, CARS.indexOf(c)); if (Math.hypot(R.x - c.x, R.z - c.z) < 60) sfxThump(120, 0.35, 0.12); S.f = 5; S.t = 0; tramo(); }
    } else if (S.f === 5 && q.v.listo) {
      if (!S.ult) { S.t = 0; tramo(); return; }
      S.f = 6;
      S.t = 0;
      S.o = [x.x, x.z, x.h];
      REM.desata(x);
      if (q.f) TR.habla(q.f, ['¡Hala, en su sitio!', 'Aparcado. Y que no se mueva'], 2.4);
    } else if (S.f === 6) {   // lo acaba de colocar a mano
      const H = x.home, k = ease(clamp(S.t / 1.6, 0, 1)), o = x.c.onT ? x.c : x;
      Object.assign(o, { x: lerp(S.o[0], H.x, k), z: lerp(S.o[1], H.z, k), h: S.o[2] + angDiff(S.o[2], H.h) * k });
      if (k >= 1) { REM.aCasa(x); S.f = 7; S.t = 0; }
    } else if (S.f === 7 && S.t > 2 && !RCG.mira(c.x, c.z) || S.f === 7 && S.t > 25) guarda();   // y el quad se va cuando no miras
  }
  return { S, tick, empieza, quad };
})();
window.__ARR = ARR;
