'use strict';
// =====================================================================================
//  QUIEN RETIRA LAS CARRETILLAS que se dejan por ahí: pasado un rato, viene uno andando, se sube, la lleva a su sitio y se marcha.
//  En la sala lo hace uno solo (el mismo que devuelve los coches, recoge.js) y los demás la ven moverse (st.cz: número, u, v, h, y).
//  Si alguien se quiere subir, se la deja. Si no lo ve nadie, aparece aparcada.
// =====================================================================================
const RETIRA = (() => {
  const { L, E } = CARRES, { mundo, local, TRU } = MUELLE, ESPERA = 30, CERCA = 13, r2 = n => Math.round(n * 100) / 100;
  const A = { c: null, f: null, st: 0, t: 0, ca: null, P: null, s: 0, v: 0, alto: 0, casa: null }, solo = L.map(() => 0), O = { e: null };
  const usa = c => (E.on && E.k === c.k) || CARRES.ocupa(c.k), ve = (c, d) => RCG.cerca(...mundo(c.u, c.v), d);
  const fuera = c => Math.hypot(c.u - c.q.u, c.v - c.q.v) > 1.5 || Math.abs(angDiff(c.h, Math.PI / 2)) > 0.25;
  function sitio(c) {   // el suyo, o al lado si han dejado algo encima
    const H = { u: c.q.u, v: c.q.v, h: Math.PI / 2 };
    for (const d of [0, 4, -4, 8, -8, 12, -12]) if (!CARRES.topa(c, H.u + d, H.v, H.h)) return { ...H, u: H.u + d };
    return H;
  }
  function termina(c, H) {
    Object.assign(c, { u: H.u, v: H.v, h: H.h, vel: 0, st: 0, y: c.q.cont ? 4.6 : 0.3 });
    CARRES.aparca(c);
    solo[c.k] = 0;
  }
  function baja(dice) {   // se baja y se va andando
    const { c, f } = A;
    if (f) {
      if (A.st === 2) [f.x, f.z] = nearestSpot(...mundo(c.u - Math.sin(c.h) * 3, c.v + Math.cos(c.h) * 3), canWalk, 12) || mundo(c.u, c.v);
      f.inn.visible = true;
      if (dice) TR.habla(f, dice);
      RCG.seva(f, f.a + 2);
    }
    Object.assign(A, { c: null, f: null, st: 0, ca: null, P: null });
  }
  function empieza(c) {
    const H = sitio(c), [x, z] = mundo(c.u, c.v);
    if (!ve(c, 170) && !RCG.cerca(...mundo(H.u, H.v), 170)) return termina(c, H);
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * TAU, d = 14 + Math.random() * 16, p = [x + Math.cos(a) * d, z + Math.sin(a) * d];
      if (!TR.pisa(...p) || RCG.mira(...p) || Math.hypot(p[0] - R.x, p[1] - R.z) < 8) continue;
      const f = RCG.fig();
      if (!f) break;
      Object.assign(f, { x: p[0], z: p[1], a: a + Math.PI, sp: 0, lb: 0 });
      return Object.assign(A, { c, f, casa: H, st: 1, t: 0 });
    }
    solo[c.k] = ESPERA - 5;   // ahora no puede venir nadie: se prueba luego
  }
  function ruta(c) {
    const H = A.casa, B = [H.u, H.v - 7], coste = (u, v) => (CARRES.topa(c, u, v, 0) || CARRES.topa(c, u, v, Math.PI / 2) ? 1000 : v > -34 && v < 0 ? 1.6 : 1);
    A.pre = !CARRES.topa(c, ...B, Math.PI / 2);   // si puede, entra de frente en su sitio
    A.ca = RCG.camino(c.u, c.v, ...(A.pre ? B : [H.u, H.v]), 2, coste);
  }
  const en = s => {
    const { P, S } = A.P;
    let i = 1;
    while (i < S.length - 1 && S[i] < s) i++;
    const k = clamp((s - S[i - 1]) / (S[i] - S[i - 1] || 1), 0, 1);
    return [lerp(P[i - 1][0], P[i][0], k), lerp(P[i - 1][1], P[i][1], k)];
  };
  function conduce(c, dt) {
    const H = A.casa, nadie = !ve(c, 190) && !RCG.cerca(...mundo(H.u, H.v), 190);
    A.t += dt;
    if (!A.P) {
      A.ca.paso(2);
      if (!A.ca.fin) return;
      if (A.ca.P) A.P = RCG.alisa([...A.ca.P, ...(A.pre ? [[H.u, H.v]] : [])]);
      else if (ve(c, 60) && A.t < 25) return;   // no hay por dónde pasar: aparece en su sitio cuando te alejas
    }
    if (!A.P || A.t > 240 || nadie) {
      termina(c, H);
      return baja();
    }
    const p = en(A.s), q = en(A.s + 1 + A.v * 0.4), z = en(A.s + 4 + A.v), quedan = A.P.T - A.s, h = quedan > 0.6 ? Math.atan2(q[1] - p[1], q[0] - p[0]) : H.h;
    const yo = local(R.x, R.z), pasa = !E.on && !inCar() && Math.hypot(yo[0] - z[0], yo[1] - z[1]) < 4.5;
    const camion = TRU.some(t => t.T2.some(o => Math.hypot(o.cc[0] - z[0], o.cc[1] - z[1]) < 7));
    const otra = L.some(o => o !== c && Math.hypot(o.u - z[0], o.v - z[1]) < c.q.R + o.q.R + 1.2), topa = pasa || camion || otra;
    A.alto = topa ? A.alto + dt : Math.max(0, A.alto - dt);
    const g = angDiff(c.h, h), vm = topa && A.alto < 7 ? 0 : Math.min(4.6 / (1 + 2.5 * Math.abs(g)), Math.max(0.5, Math.sqrt(1.6 * quedan)));
    A.v += clamp(vm - A.v, -6 * dt, 2 * dt);
    A.s = Math.min(A.P.T, A.s + A.v * dt);
    c.h += clamp(g, -0.9 * dt, 0.9 * dt);
    [c.u, c.v] = en(A.s);
    c.giro += (A.v * dt) / 0.8;
    c.st += (clamp(g * 1.2, -0.6, 0.6) - c.st) * clamp(dt * 5, 0, 1);
    c.y += ((c.q.cont ? 4.6 : 0.3) - c.y) * clamp(dt * 1.5, 0, 1);
    if (quedan > 0.05 || Math.abs(angDiff(c.h, H.h)) > 0.05) return;
    termina(c, H);
    baja(['¡Aparcada!', 'Cada cosa en su sitio', 'Siempre las dejan por ahí…']);
  }
  function trabaja(dt, t) {
    const manda = RCG.mando();
    if (A.c && (!manda || !GAME.running || usa(A.c))) {
      const c = A.c, suya = usa(c);
      if (!suya && A.st === 2) CARRES.aparca(c);
      baja(suya ? ['¡Toda tuya!', 'Vale, vale, llévala tú'] : null);
      solo[c.k] = 0;
    }
    if (!manda || !GAME.running) return;
    for (const c of L) solo[c.k] = usa(c) || !fuera(c) || ve(c, CERCA) ? 0 : solo[c.k] + dt;
    if (!A.c) {
      const c = L.find(o => solo[o.k] > ESPERA);
      if (c) empieza(c);
      return;
    }
    const c = A.c, f = A.f;
    if (A.st === 1) {   // viene andando
      A.t += dt;
      const lado = c.q.R + 0.7, d = RCG.va(f, ...mundo(c.u - Math.sin(c.h) * lado, c.v + Math.cos(c.h) * lado), 2.6, dt, O);
      f.inn.visible = true;
      f.inn.rotation.set(0, 0, 0);
      TR.pinta(f, dt, t);
      if (d > 1 && A.t < 30) return;
      Object.assign(A, { st: 2, t: 0, s: 0, v: 0, alto: 0, P: null });
      TR.habla(f, ['¡Esta, a su sitio!', '¿Quién ha dejado esto aquí?', 'Venga, a aparcarla']);
      f.inn.visible = false;
      if (f.label) f.label.visible = false;
      ruta(c);
    }
    c.quien = 'aparca';
    conduce(c, dt);
  }
  function recibe(dt) {   // la que está aparcando otro
    for (const id in NET.peers) {
      const st = NET.peers[id].st, q = st && st.p && st.cz, c = q && L[q[0]];
      if (!c || usa(c) || c === A.c) continue;
      const k = clamp(dt * 7, 0, 1), u0 = c.u, v0 = c.v;
      c.quien = id;
      c.u += (q[1] - c.u) * k;
      c.v += (q[2] - c.v) * k;
      c.h += angDiff(c.h, q[3]) * k;
      c.y += (q[4] - c.y) * k;
      c.giro += ((c.u - u0) * Math.cos(c.h) + (c.v - v0) * Math.sin(c.h)) / 0.8;
    }
  }
  function net(st) {
    const c = A.st === 2 && A.c;
    if (c) st.cz = [c.k, r2(c.u), r2(c.v), r2(c.h), r2(c.y)];
  }
  function tick(dt, t) {
    recibe(dt);
    trabaja(dt, t);
  }
  return { A, solo, tick, net, fuera };
})();
window.__RET = RETIRA;
