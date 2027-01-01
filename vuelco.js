'use strict';
// =====================================================================================
//  EL VUELCO DE LOS QUADS: si giras fuerte y rápido se levantan dos ruedas, puedes aguantar así contravolanteando y, si te pasas, vuelca.
//  No hay motor de física: el quad es una sección (ruedas, aletas, manillar) que gira apoyada en el punto que toca el suelo. De ahí salen
//  solos el equilibrio a dos ruedas, las vueltas de campana y quedarse de lado o boca abajo. También los saltos en las dunas.
//  c.vu = lo que lleva cada quad: { a: cuánto está girado (+, hacia su derecha), w: con qué rapidez, l: si va suelto dando vueltas,
//         t: si está tumbado en el suelo, y: metros en el aire, q0 y y0: cómo estaría sin nada de esto }
//  En la sala: st.vq = [qué quad, ángulo], solo mientras está tumbado. Las versiones de antes no lo miran y lo ven de pie.
// =====================================================================================
const VUELCO = (() => {
  const G = 9.8, B = 0.55, ALTO = 0.74, INER = 2.1, CAE = 1.05;   // media vía, altura del peso (con piloto), inercia y ángulo del que ya no se vuelve
  const PERFIL = [[0, B], [0.3, 0.6], [0.95, 0.48], [1.27, 0.4]].flatMap(([y, z]) => [[y, z], [y, -z]]);   // [alto, ancho] de lo que puede tocar el suelo
  const vale = c => !!(c.K.quad === true && !c.K.firme && !c.K.ski && !c.K.bike && c.m && c.m.wheels && c.m.wheels.length === 4 && !(window.__REM && REM.lleva(c)));   // con remolque no vuelca
  const nuevo = c => ({ a: 0, w: 0, l: false, t: false, y: 0, vy: 0, n: 0, m: 0, aire: 0, r: 0, q0: c.q.clone(), y0: c.y });
  const X = V3(1, 0, 0), O = V3(), Q = new T.Quaternion();
  // el punto que apoya con ese giro, y a qué altura queda el peso
  function apoyo(a) {
    const c = Math.cos(a), s = Math.sin(a); let m = 9, n = 0, z = 0;
    PERFIL.forEach((p, i) => { const y = p[0] * c - p[1] * s; if (y < m - 1e-6) { m = y; n = i; z = p[0] * s + p[1] * c; } });
    return { y: m, z, n, h: ALTO * c - m };
  }
  // la aceleración del giro: el peso lo devuelve o lo tumba, y la fuerza de la curva (f, hacia su derecha) lo empuja
  function giro(v, f) {
    const d = Math.abs(v.a) < 1e-4 ? Math.sign(f) * 0.004 : 0, u = v.a + d; return (-G * (apoyo(u + 0.003).h - apoyo(u - 0.003).h) / 0.006 + f * apoyo(u).h) / INER;
  }
  const lado = (c, z) => { c.x -= Math.sin(c.h) * z; c.z += Math.cos(c.h) * z; };
  const polvo = (c, n) => { for (let i = 0; i < n; i++) emit(c.x + rnd2(), groundH(c.x, c.z) + 0.15, c.z + rnd2(), rnd2() * 2, 0.6 + Math.random() * 1.4, rnd2() * 2, 0.4, 0.8); };
  const rnd2 = () => (Math.random() - 0.5) * 1.6;

  // Lo bruto que vas, de 0 a 1. Hace falta el volante a fondo y mantenido (un toque o girar un poco no cuentan) y además correr mucho,
  // o ir a medio correr con el gas a fondo. Por debajo de eso el quad gira con normalidad y no levanta ruedas.
  const bruto = (v, giro, gas) => smooth(0.8, 0.97, Math.abs(giro)) * Math.max(smooth(7.5, 10, v), smooth(7.5, 10.5, v) * smooth(0.6, 0.95, gas));
  // cuánto puede tirar de él una curva
  const agarre = (c, v, duro, giro, gas) => vale(c) ? lerp(6.4, duro ? 9.4 : 8.6, c.br = bruto(v, giro, gas)) : 7;

  // ---- conduciendo: dt, cuánto ha girado el morro en esta imagen y lo más que agarran las ruedas (al rozar una pared no gira: no cuenta como curva)
  function conduce(c, dt, dh, tope) {
    if (!vale(c) || dt <= 0) return; const v = c.vu || (c.vu = nuevo(c)); v.t = v.l = false;
    v.yr = lerp(v.yr || 0, v.y > 0 ? 0 : clamp(dh / dt, -4, 4), clamp(dt * 9, 0, 1)); const f = (clamp(-c.v * v.yr, -tope, tope) - G * v.r * 0.8) * lerp(0.4, 1, c.br) - Math.sign(v.a) * 4 * (1 - c.br);   // al aflojar, el piloto lo baja con el cuerpo
    // en el suelo con las cuatro ruedas, solo se levanta si la curva puede con el peso
    if (v.a || Math.abs(f) * ALTO > G * B) {
      const a0 = v.a; v.w += giro(v, f) * dt; v.w *= Math.exp(-1.1 * dt); v.a += v.w * dt;
      if (a0 && a0 * v.a <= 0) { if (Math.abs(v.w) > 0.7) sfxThump(80, 0.25, 0.12); v.a = 0; v.w = 0; }   // vuelve a caer sobre las cuatro
    } else v.w = 0;
    dosRuedas(c, v, dt); salto(c, v, dt); if (Math.abs(v.a) > CAE) tira(c);
  }
  function dosRuedas(c, v, dt) {   // el premio por aguantar
    if (Math.abs(v.a) > 0.14) { v.m += Math.abs(c.v) * dt; return; } if (!v.m || Math.abs(v.a) > 0.03) return;
    const n = Math.round(v.m); v.m = 0; if (n > 7) { if (GAME.running) R.score += n; say('¡A DOS RUEDAS ' + n + ' METROS!<small>+' + n + '</small>', 'clean', 1.8); }
  }
  // en las dunas: si el suelo cae más deprisa que él, va por el aire
  function salto(c, v, dt) {
    const g0 = v.gy ?? c.y, gv = clamp((v.y0 - g0) / dt, -9, 6); v.gy = v.y0;
    if (v.y <= 0) { const b = (v.vg || 0) * dt - 0.5 * G * dt * dt, cae = v.y0 - g0; if ((v.vg || 0) > 1.1 && b > cae + 0.004 && c.v > 7) { v.y = b - cae; v.vy = v.vg * 1.15 - G * dt; v.aire = 0; } else v.vg = lerp(v.vg || 0, gv, clamp(dt * 14, 0, 1)); return; }
    v.aire += dt; v.vy -= G * dt; v.y += v.vy * dt - (v.y0 - g0); if (v.y > 0) return;
    v.y = 0; v.vg = 0; sfxThump(65, clamp(v.aire, 0.2, 0.6), 0.2); polvo(c, 8); if (v.aire > 0.55) { const n = Math.round(v.aire * c.v), p = n * 2; if (GAME.running) R.score += p; say('¡SALTO DE ' + n + ' METROS!<small>+' + p + '</small>', 'clean', 1.8); }
  }
  // ---- se acabó: sale despedido y el quad sigue solo
  function tira(c) {
    const v = c.vu, s = Math.sign(v.a) || 1, k = Math.abs(c.v); lado(c, s * B - apoyo(v.a).z); Object.assign(v, { l: true, t: true, m: 0, y: 0, vy: 0, v: c.v, dir: c.vh, gh: s * 0.09 * k, n: apoyo(v.a).n, q: 0, tt: 0 });
    v.w = s * Math.max(Math.abs(v.w), 1.6 + k * 0.32); c.v = 0; c.gas = 0; c.hb = 0; c.slip = 0; c.st *= 0.4;
    const a = c.vh + s * 0.55 + (v.v < 0 ? Math.PI : 0); let p = null; for (const d of [1.5, 1.1, 2, 0.7]) { const q = carPt(0.2, s * d); if (canWalk(...q) && !enAuto(...q, 0.3) && !encerrado(...q)) { p = q; break; } }
    [R.x, R.z] = p || nearestSpot(c.x, c.z, (x, z) => canWalk(x, z) && !enAuto(x, z, 0.3), 60, 0.5) || [c.x, c.z]; R.y = groundH(R.x, R.z); c.seat = 0; c.p0 = [R.x, R.z]; c.used = true; WK.sp = 0; WK.press = true; WK.look = null; setPh('free'); VID.cae(1.5, a, Math.min(7, k * 0.6)); VID.dano(Math.min(18, k * 1.2), a);
    sfxThump(50, 0.6, 0.35); sfxBurst(0.35, 900, 150, 0.3); polvo(c, 16); say('¡VUELCO!<small>acércate al quad y dale la vuelta</small>', 'fall', 2.4);
  }
  // ---- suelto: resbala, da vueltas y se queda como caiga
  function rueda(c, dt) {
    const v = c.vu; v.tt += dt; if (v.v) {
      const nx = c.x + Math.cos(v.dir) * v.v * dt, nz = c.z + Math.sin(v.dir) * v.v * dt; c.near = OBST.filter(o => Math.abs(o[0] - c.x) < 7 && Math.abs(o[1] - c.z) < 7);
      if (carHit(nx, nz, c.h) <= carHit(c.x, c.z, c.h)) { c.x = nx; c.z = nz; } else { if (Math.abs(v.v) > 2) sfxThump(55, 0.5, 0.25); v.v *= -0.25; }
      v.v -= Math.sign(v.v) * Math.min(Math.abs(v.v), 6.2 * dt); c.h += v.gh * dt; c.vh = c.h; v.gh *= Math.exp(-1.3 * dt); if (Math.random() < Math.abs(v.v) * dt * 5) polvo(c, 1);
    }
    const lat = v.v * Math.sin(angDiff(c.h, v.dir)), a0 = v.a, z0 = apoyo(a0); v.w += giro(v, (Math.abs(lat) > 0.6 ? Math.sign(lat) * 4.5 : 0) - G * v.r) * dt; v.w *= Math.exp(-0.7 * dt); v.a += v.w * dt;
    const z1 = apoyo(v.a), x = c.x, z = c.z; if (z1.n === z0.n) { lado(c, z0.z - z1.z); if (carHit(c.x, c.z, c.h) > carHit(x, z, c.h)) { c.x = x; c.z = z; } }
    else { if (Math.abs(v.w) > 1.2) { sfxThump(60, 0.35, 0.18); polvo(c, 5); } v.w *= 0.62; v.q++; }   // cada canto que golpea se lleva parte del giro
    if (Math.abs(v.w) < 0.35 && Math.abs(v.v) < 0.1) { v.q2 = (v.q2 || 0) + dt; } else v.q2 = 0;
    if (v.q2 > 0.25 || v.tt > 9) { v.l = false; v.w = v.v = 0; v.a = asienta(v.a); v.t = Math.abs(v.a) > 0.05; if (!v.t) { c.vu = null; say('¡HA CAÍDO DE PIE!', 'clean', 1.6); } }
  }
  // el ángulo de reposo más cercano: sobre las ruedas, de lado o boca abajo
  function asienta(a) { a = Math.atan2(Math.sin(a), Math.cos(a)); for (let i = 0; i < 400; i++) { const g = apoyo(a + 0.004).h - apoyo(a - 0.004).h; if (Math.abs(a) < 0.006) return 0; const b = a - Math.sign(g) * 0.004; if (apoyo(b).h >= apoyo(a).h) break; a = b; } return a; }

  // ---- antes de subirse hay que ponerlo de pie: true mientras no lo esté
  function levanta(c, dt) {
    const v = c.vu; if (!v || !v.t) return false; if (v.l) return true; v.w = lerp(v.w, 2.6, clamp(dt * 4, 0, 1)); const s = Math.sign(v.a), z = apoyo(v.a).z; v.a = s * Math.max(0, Math.abs(v.a) - v.w * dt); lado(c, z - apoyo(v.a).z); if (WK.dst && WK.dst.c === c) { WK.dst.x = c.x; WK.dst.z = c.z; }
    WK.cr = 0.6 * Math.sin(Math.min(1, Math.abs(v.a) / 1.5) * Math.PI); if (v.a) return true; c.vu = null; WK.cr = 0; sfxThump(70, 0.4, 0.2); polvo(c, 6); return false;
  }

  // ---- lo que se ve: settleCar (jeep.js) lo apoya en el terreno y aquí se le añade el giro y el salto
  function antes(c) { const v = c.vu; if (!v.q0) Object.assign(v, nuevo(c), { a: v.a, t: v.t, de: v.de }); c.q.copy(v.q0); c.y = v.y0; }
  function despues(c, dt, r) {
    const v = c.vu; v.r = clamp(r, -0.6, 0.6); v.q0.copy(c.q); v.y0 = c.y; if (v.l && dt > 0) rueda(c, dt);
    if (!c.vu) return; if (!v.l && !v.t && (CARU !== c || WK.ph !== 'drive') || v.t && Math.abs(c.v) > 0.3) { c.vu = null; return; }   // te has bajado, o se lo ha llevado una patrulla: de pie
    const p = apoyo(v.a), z = v.t ? 0 : Math.sign(v.a) * B * (1 - Math.cos(v.a)); Q.setFromAxisAngle(X, v.a); O.set(0, -p.y, z).applyQuaternion(c.q); c.q.multiply(Q); c.y += O.y + v.y; c.ox = O.x; c.oz = O.z;
  }
  const quita = c => { c.vu = null; };

  // ---- la sala
  const net = () => { const c = CAR, v = c.vu; return c.used && !c.who && v && v.t ? [CARS.indexOf(c), Math.round(v.a * 100) / 100] : null; };
  function sala() {   // los que han volcado los demás
    const m = new Map(); for (const id in NET.peers) { const P = NET.peers[id], q = P.st && P.st.vq; if (q && CARS[q[0]] && (vale(CARS[q[0]]) || CARS[q[0]].K.roca) && performance.now() - P.seen < 4500) m.set(CARS[q[0]], [id, +q[1] || 0]); }
    for (const c of CARS) { const q = m.get(c), v = c.vu; if (q && !(CAR === c && inCar()) && (!v || v.de)) { if (v) v.a = lerp(v.a, q[1], 0.2); else c.vu = { ...nuevo(c), a: q[1], t: true, de: q[0] }; } else if (v && v.de && !q && !(CAR === c && inCar())) c.vu = null; }
  }
  return { vale, agarre, conduce, levanta, antes, despues, quita, net, sala, suelto: c => !!(c.vu && c.vu.l), tumbado: c => !!(c.vu && c.vu.t) };
})();
