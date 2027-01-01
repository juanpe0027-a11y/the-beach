'use strict';
// =====================================================================================
//  LOS DE LA MÁQUINA EN «EL MERCANTE» (mercante.js), cuando estás solo en la sala: cómo van por el agua, cómo vuelcan y cómo saltan al muelle y se suben al
//  coche. En tierra conducen igual que en polis y cacos: los lleva cacos-bots.js, que también los dibuja.
//    b.mar: 'moto', por el agua · 'nada', lo han volcado · 'pie', del muelle al coche · sin nada, ya conduce
// =====================================================================================
const MERBOT = (() => {
  const solido = (x, z) => { const h = solidAt(x, z, 'moto'); return !!h; };
  const entre = (a, b, c, d) => {   // ¿agua limpia de aquí a allí?
    const l = Math.hypot(c - a, d - b), n = Math.ceil(l / 4);
    for (let i = 1; i < n; i++) if (solido(lerp(a, c, i / n), lerp(b, d, i / n))) return false;
    return true;
  };
  function nace(b, n) {
    const c = MERC.pon(MERC.moto(b.e, n), ...MERC.salida(b.e, n, 0));
    b.coche = b.c; b.c = c; b.mar = 'moto'; b.num = n;
    MERC.aparca(b.e, n);
    b.coche.npc = 0; c.npc = 2; c.used = true;
    b.p = mkCop(c, 0, n);
    b.P = MERC.mar(c.x, c.z); b.i = 0;
  }
  function mueve(b, dt) {
    const c = b.c, x = c.x + Math.cos(c.vh) * c.v * dt, z = c.z + Math.sin(c.vh) * c.v * dt;
    if (solido(x + Math.cos(c.vh) * 1.4, z + Math.sin(c.vh) * 1.4) && !solido(c.x, c.z)) { c.v *= -0.3; b.mal += 0.6; return; }
    c.x = x; c.z = z;
  }
  function navega(b, x, z, v, dt) {
    const c = b.c;
    b.aton -= dt; b.gol -= dt;
    svEspuma(c, dt);
    if (TOQUE.on(c)) { TOQUE.lleva(c, dt); mueve(b, dt); return; }
    const quiere = Math.atan2(z - c.z, x - c.x);
    let a = quiere, e = 0;
    if ((b.son = (b.son || 0) - dt) < 0) {   // por dónde está libre: mira cada poco, que mirar cuesta
      b.son = 0.12; b.gir = 0;
      for (const g of [0, 0.35, -0.35, 0.7, -0.7, 1.15, -1.15, 1.7, -1.7, 2.4, -2.4]) {
        const q = quiere + g;
        if ([2.5, 5, 8, 12].every(k => k > Math.hypot(x - c.x, z - c.z) + 1 || !solido(c.x + Math.cos(q) * k, c.z + Math.sin(q) * k))) { b.gir = g; break; }
      }
    }
    a += b.gir || 0;
    e = angDiff(c.h, a);
    const w = clamp(e * 2.6, -2, 2), m = b.aton > 0 ? 0 : v / (1 + Math.max(0, Math.abs(e) - 0.12) * 1.5);
    c.v += clamp(m - c.v, -9 * dt, 8 * dt);
    c.h += w * dt * smooth(-0.5, 2, Math.abs(c.v)); c.vh += angDiff(c.vh, c.h) * clamp(dt * 4, 0, 1);
    c.st = lerp(c.st, clamp(w * 0.3, -0.45, 0.45), clamp(dt * 6, 0, 1));
    c.lean = lerp(c.lean, c.st * 0.7 * smooth(2, 10, c.v), clamp(dt * 4, 0, 1));
    c.gas = b.aton > 0 ? 0 : 0.6;
    mueve(b, dt);
    b.mal = v > 2 && Math.abs(c.v) < 1 && b.aton <= 0 ? b.mal + dt : Math.max(0, b.mal - dt);
    if (b.mal > 4) {   // se ha quedado trabado: sigue por la ruta
      b.mal = 0;
      const p = b.P[Math.min(b.P.length - 1, b.i + 3)];
      [c.x, c.z] = p;
    }
  }
  function ruta(b, v, dt) {   // por el camino de siempre, frenando en las curvas del puerto
    const c = b.c, P = b.P;
    let m = 1e9, j = b.i;
    for (let k = Math.max(0, b.i - 3); k < Math.min(P.length, b.i + 40); k++) { const d = Math.hypot(P[k][0] - c.x, P[k][1] - c.z); if (d < m) { m = d; j = k; } }
    b.i = j;
    const q = P[Math.min(P.length - 1, j + 2 + Math.round(Math.abs(c.v) * 0.14))], f = P.length - 1 - j;
    navega(b, q[0], q[1], Math.min(CACOBOT.curva(P, j, Math.abs(c.v) * 0.6, v), f < 14 ? 5 + f * 0.9 : 99), dt);
  }

  // =====================================================================================
  //  EL CACO: al muelle. Y los polis: a por ti
  // =====================================================================================
  function huye(b, dt) {
    const d = Math.hypot(R.x - b.c.x, R.z - b.c.z);
    ruta(b, d < 30 ? 25.5 : d > 260 ? 15 : d > 130 ? 20 : 23.5, dt);
    if (MERC.enMuelle(b.c.x, b.c.z)) salta(b);
  }
  function caza(b, dt, n) {
    const c = b.c, tr = MERC.tramo(), enT = tr === 'pie' || tr === 'tierra', d = Math.hypot(R.x - c.x, R.z - c.z), mv = inCar() ? Math.abs(CAR.v) : 0;
    if ((b.mira = (b.mira || 0) - dt) < 0) { b.mira = 0.3 + n * 0.07; b.ve = !enT && d < 260 && entre(c.x, c.z, R.x, R.z); }
    if (enT && d > 260 && Math.hypot(camera.position.x - c.x, camera.position.z - c.z) > 200 && b.i < b.P.length - 30) {   // se quedó muy atrás: ya entra en el puerto
      b.i = b.P.length - 30; [c.x, c.z] = b.P[b.i]; c.h = c.vh = Math.PI / 2; c.v = 10;
    }
    if (!b.ve) { ruta(b, 24 + clamp((d - 45) / 14, 0, 7), dt); if (enT && MERC.enMuelle(c.x, c.z)) salta(b); return; }
    const a = Math.min(d / 24, 1.2), lado = (n ? 1 : -1) * (d > 9 ? 1.6 : 0);
    let [x, z] = [R.x + Math.cos(R.h) * mv * a - Math.sin(R.h) * lado, R.z + Math.sin(R.h) * mv * a + Math.cos(R.h) * lado];
    const enM = tr === 'mar';
    if (enM && d < 15 && mv > 5 && b.aton <= 0 && b.gol < 1) { b.ld = TOQUE.lado(c, CAR, b.ld || (n ? 1 : -1)); [x, z] = TOQUE.cola(c, CAR, b.ld); } else b.ld = 0;
    navega(b, x, z, d < 6.5 && mv < 2 ? 0 : enM ? Math.min(30, mv + 3.2 + d * 0.12) : Math.min(20, 2 + d * 0.5), dt);
    if (enM && b.gol <= 0 && CACOS.toca(c, CAR, 0.3)) {
      if (CACOS.choque(c, CAR) > 2.5) {
        const mas = !CAR.tq && Math.random() < 0.45;   // a veces insiste, y entonces vuelcas
        CACOS.dado(c);
        if (MERC.tramo() === 'agua') { b.gol = 6; b.aton = 2.5; c.v *= 0.5; return; }   // te ha volcado: te deja volver a subir
        b.gol = mas ? 0.75 : 4.5; b.aton = mas ? 0 : 1.6; c.v *= mas ? 0.9 : 0.55;
      } else if (mv > 2) c.v = Math.min(c.v, mv * 0.85);
    }
    if (Math.hypot(c.x - R.x, c.z - R.z) < (enM ? 2 : 4.5)) { const k = 3 * dt / (d || 1); if (!solido(c.x - (R.x - c.x) * k, c.z - (R.z - c.z) * k)) { c.x -= (R.x - c.x) * k; c.z -= (R.z - c.z) * k; } }
  }
  function golpe(b) {   // le he dado yo al caco: se cruza, y a la siguiente vuelca
    if (b.mar !== 'moto' || b.gol > 0) return;
    b.gol = 0.6; b.n = (b.n || 0) + 1;
    const q = b.c.tq;
    if (!(q && q.t > 0.15) && b.n % 3 && TOQUE.da(CAR, b.c)) { MERC.salpica(b.c); return; }
    MERC.vuelca(b.c, 1);
    b.mar = 'nada'; b.tn = 0; b.c.npc = 1;
    b.F = { x: b.c.x + Math.sin(b.c.h) * 2, z: b.c.z - Math.cos(b.c.h) * 2, a: b.c.h, sp: 0, th: 0.4 };
    say('¡HA VOLCADO!<small>quédate a su lado antes de que se suba</small>', 'clean', 2);
  }
  function nada(b, dt) {
    const F = b.F, c = b.c;
    b.tn += dt;
    c.v = 0;
    if (b.tn > 3.2) {   // vuelve a la moto
      const d = Math.hypot(c.x - F.x, c.z - F.z);
      F.a = Math.atan2(c.z - F.z, c.x - F.x); F.sp = d > 1.2 ? 1 : 0;
      if (d > 1.2) { F.x += Math.cos(F.a) * dt; F.z += Math.sin(F.a) * dt; }
    }
    if (b.tn > 6) { b.mar = 'moto'; c.npc = 2; b.p.s = 'seat'; b.gol = 1.5; sfxSplash(0.4); }
  }

  // =====================================================================================
  //  DEL AGUA AL COCHE
  // =====================================================================================
  function salta(b) {
    const c = b.c, D = MERC.DES;
    Object.assign(c, { v: 0, npc: 0, gas: 0 });
    b.mar = 'pie'; b.tp = 0;
    Object.assign(b.p, { s: 'run', t: 0, sp: 4.6, x: clamp(c.x, -594, -582), z: D.pie, h: Math.PI / 2 });
    if (b.e) msg('El caco ha saltado al muelle', 2.4);
  }
  function pie(b, dt) {
    const p = b.p, c = b.coche, [x, z] = copDoor(c, -1), d = Math.hypot(x - p.x, z - p.z);
    b.tp += dt;
    b.c = { ...c, x: p.x, z: p.z, v: p.s === 'run' ? p.sp : 0, K: { ...c.K, l: 0.3, w: 0.3 }, tq: null };   // mientras corre, lo que se mira es a él
    if (p.s === 'run') {
      p.h += clamp(angDiff(p.h, Math.atan2(z - p.z, x - p.x)), -9 * dt, 9 * dt);
      const s = Math.min(d, p.sp * dt);
      if (d > 0.01) { p.x += (x - p.x) / d * s; p.z += (z - p.z) / d * s; }
      if (d < 0.25) { Object.assign(p, { s: 'board', t: 0, sp: 0, car: c, seat: -1 }); c.npc = 1; }
      return;
    }
    p.t += dt;
    if (p.t < 0.95) return;
    Object.assign(b, { c, mar: '', i: 0, aton: 0, gol: 1, mal: 0, des: 0, lej: 0, ve: false });
    p.s = 'seat';
    if (b.e) { b.metas = CACOS.escondites(CACOS.D.sem + 5).slice(0, 2); b.k = 0; b.P = MERC.tierra(c.x, c.z + 3, b.metas[0]); }
  }
  function tick(b, dt, n) {
    const c = b.c;
    if (b.e && !b.pr) {   // ¿lo tengo cogido?
      const P = CACOS.polis(), cer = P.some(p => Math.hypot(p.x - c.x, p.z - c.z) < (b.mar === 'pie' ? 3.2 : 9)), q = b.mar !== 'moto' || Math.abs(c.v) < 1.2;
      b.sin = cer && q && CACOS.yo.t > 8 ? b.sin + dt : Math.max(0, b.sin - dt * 2);
      if (b.sin > (b.mar === 'pie' ? 0.9 : 2.6)) { b.pr = true; VOZ.di('pol-a-preso', R); CACOS.D.gana(0, CACOS.D.nombre(NET.id)); return; }
    }
    if (b.mar === 'moto') { if (b.e) huye(b, dt); else caza(b, dt, n); } else if (b.mar === 'nada') nada(b, dt); else pie(b, dt);
  }
  function pinta(b, dt, t) {   // solo cuando nada; lo demás lo hace cacos-bots.js
    if (b.mar !== 'nada') return false;
    Object.assign(b.F, { h: b.p.fig.h, inn: b.p.fig.inn });
    nadaFig(b.F, dt, t);
    return true;
  }
  return { nace, tick, golpe, pinta };
})();
window.__MER = MERC;   // ya está todo lo del mercante
