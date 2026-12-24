'use strict';
// =====================================================================================
//  LOS AYUDANTES: lo que se queda tirado vuelve a su sitio
//  · Motos de agua, jeep, quad y el cupé: si nadie los usa ni está cerca, un ayudante se sube y los lleva de vuelta. En la sala
//    lo hace uno solo (el de menor nombre interno) y los demás lo ven moverse (st.cs, compartir.js) con su ayudante encima (st.rg).
//  · El mobiliario que has tirado lo recoge a mano otro ayudante, y tu material olvidado vuelve al puesto.
// =====================================================================================
const RCG = (() => {
  const ESPERA = 45, VIS = 170, L = CARS.map((c, i) => ({ c, i, casa: c.casa || c.home || { x: c.x, z: c.z, h: c.h }, sol: 0 })).filter(q => !q.c.pol && (!q.c.tra || q.c.casa)), FIG = [], SEVA = [];
  const vivos = () => Object.keys(NET.peers).filter(id => SH.live(NET.peers[id])), mando = () => !vivos().some(id => id < NET.id), cerca = (x, z, d) => Math.hypot(R.x - x, R.z - z) < d || !SH.solo(x, z, d);
  const mira = (x, z) => { const e = camera.matrixWorld.elements, dx = x - camera.position.x, dz = z - camera.position.z, d = Math.hypot(dx, dz) || 1; return d < 90 && (-e[8] * dx - e[10] * dz) / d > 0.35; };
  function fig() { let f = FIG.find(q => !q.oc); if (!f && FIG.length < 3) { f = TR.monta(TR.LOOK[[4, 6, 1][FIG.length]], { pose: TR.pose }); if (!f) return null; FIG.push(f); } if (!f) return null; Object.assign(f, { oc: true, go: 0, pro: 0, lt: 0, nc: 0, sl: 0, pu: 0, sp: 0, sk: 0 }); return f; }
  const deja = f => { if (!f) return; f.oc = false; f.pu = 0; f.inn.visible = false; if (f.label) f.label.visible = false; };
  function seva(f, a) { if (!f) return; f.pu = 0; f.va = 9; f.a = a; SEVA.push(f); }   // ha terminado: se marcha andando

  // ---- el camino: busca por una cuadrícula, a ratos, para que no se note
  function camino(x0, z0, x1, z1, g, coste) {
    const m = Math.max(g * 30, g > 2 ? 260 : 60), X0 = Math.min(x0, x1) - m, Z0 = Math.min(z0, z1) - m, W = Math.ceil((Math.max(x0, x1) + m - X0) / g) + 1, H = Math.ceil((Math.max(z0, z1) + m - Z0) / g) + 1; if (W * H > 400000) return { fin: true, P: null };
    const G = new Float32Array(W * H).fill(1e9), C = new Float32Array(W * H).fill(-1), D = new Int32Array(W * H).fill(-1), Q = [], K = [], at = (x, z) => Math.round((z - Z0) / g) * W + Math.round((x - X0) / g), px = i => X0 + (i % W) * g, pz = i => Z0 + Math.floor(i / W) * g, a = at(x0, z0), b = at(x1, z1);
    const mete = (i, k) => { let j = Q.length; Q.push(i); K.push(k); while (j) { const p = (j - 1) >> 1; if (K[p] <= k) break; Q[j] = Q[p]; K[j] = K[p]; j = p; } Q[j] = i; K[j] = k; }, saca = () => { const r = Q[0], i = Q.pop(), k = K.pop(), n = Q.length; if (n) { let j = 0; for (;;) { let c = 2 * j + 1; if (c >= n) break; if (c + 1 < n && K[c + 1] < K[c]) c++; if (K[c] >= k) break; Q[j] = Q[c]; K[j] = K[c]; j = c; } Q[j] = i; K[j] = k; } return r; };
    G[a] = 0; mete(a, 0); const S = { fin: false, P: null, paso(ms) {
      const t = performance.now(); let n = 0; while (Q.length) {
        if (++n % 24 === 0 && performance.now() - t > ms) return; const i = saca(); if (i === b) { const P = [[x1, z1]]; for (let j = D[b]; j >= 0 && j !== a; j = D[j]) P.push([px(j), pz(j)]); P.push([x0, z0]); S.P = P.reverse(); S.fin = true; return; }
        const u = i % W, v = Math.floor(i / W); for (let dv = -1; dv < 2; dv++) for (let du = -1; du < 2; du++) { if (!du && !dv || u + du < 0 || u + du >= W || v + dv < 0 || v + dv >= H) continue; const j = i + du + dv * W; if (C[j] < 0) C[j] = j === b ? 1 : coste(px(j), pz(j)); if (C[j] > 99) continue; const q = G[i] + (du && dv ? 1.414 : 1) * C[j]; if (q < G[j] - 1e-4) { G[j] = q; D[j] = i; mete(j, q + Math.hypot(px(j) - x1, pz(j) - z1) / g); } }
      } S.fin = true; } }; return S;
  }
  const agua = (x, z) => { const c = groundC(x, z); return (c === G_.SEA || c === G_.BASIN) && !solidAt(x, z, 'moto'); }, libreMar = (x, z) => groundH(x, z) < -0.8 && agua(x, z) && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => { const r = groundC(x, z) === G_.BASIN ? 2 : 5; return agua(x + a * r, z + b * r); }) && !(window.__KET && Math.hypot(KET.S.x - x, KET.S.z - z) < 14);
  const mar = (x, z) => libreMar(x, z) ? 1 : 1000;
  let ESTB = []; const tierra = (x, z) => { for (const [a, b] of [[0, 0], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]]) if (!TR.pisa(x + a, z + b) || groundH(x + a, z + b) < 0.2) return 1000; for (const o of ESTB) if (Math.abs(o[0] - x) < 4 && Math.abs(o[1] - z) < 4 && Math.hypot(o[0] - x, o[1] - z) < o[2] + 1.35) return 1000; const c = URB.cls(x, z); return c === 1 || c === 7 ? 1 : c === 2 ? 3 : 1.7; };
  function alisa(P) { for (let k = 0; k < 3; k++) { const Q = [P[0]]; for (let i = 0; i < P.length - 1; i++) { const [a, b] = P[i], [c, d] = P[i + 1]; Q.push([a * 0.75 + c * 0.25, b * 0.75 + d * 0.25], [a * 0.25 + c * 0.75, b * 0.25 + d * 0.75]); } Q.push(P[P.length - 1]); P = Q; } const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { P, S, T: S[S.length - 1], i: 0 }; }
  const enC = (A, s) => { s = clamp(s, 0, A.T); let a = 0, b = A.S.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (A.S[m] <= s) a = m; else b = m; } const k = (s - A.S[a]) / (A.S[b] - A.S[a] || 1); return [lerp(A.P[a][0], A.P[b][0], k), lerp(A.P[a][1], A.P[b][1], k)]; };

  // ---- los vehículos
  const enCasa = q => Math.hypot(q.c.x - q.casa.x, q.c.z - q.casa.z) < 2.5, mio = c => CAR === c && (inCar() || WK.ph === 'pass' || WK.ph === 'steal'), pillado = c => c.who || c.npc || mio(c) || PL.on && PL.moto === c || LOAD.on && c.K === JEEP.K || window.__KET && KET.on.tow === c;
  function llega(q) { const c = q.c, n = (c.n || 0) + 1; if (c.K.ski) motoHome([c]); else Object.assign(c, { x: q.casa.x, z: q.casa.z, h: q.casa.h, vh: q.casa.h, v: 0, st: 0, gas: 0, spin: 0, bx: 0, bz: 0, bh: 0, tgt: null, dejado: 0 }); c.n = n; c.used = false; q.sol = 0; q.v = null; if (window.SFX && Math.hypot(R.x - c.x, R.z - c.z) < 40) sfxThump(70, 0.2, 0.15); }
  function suelta(q, dice) { const f = q.f; q.v = null; q.sol = 0; q.f = null; if (!f) return; const c = q.c; if (f.inn.visible && (!c.K.ski || groundH(c.x, c.z) > -0.4)) { const a = c.h + Math.PI / 2; f.x = c.x + Math.cos(a) * 1.6; f.z = c.z + Math.sin(a) * 1.6; seva(f, a); if (dice) TR.habla(f, dice); } else deja(f); }
  function vehiculo(q, dt) {
    const c = q.c; if (pillado(c) || !GAME.running) { if (q.v) suelta(q, '¡Toda tuya!'); q.sol = 0; return; } if (c.tgt && q.v) { suelta(q); return; }
    if (!q.v) {
      if (enCasa(q) || !c.n && !c.used) { q.sol = 0; return; } q.sol = cerca(c.x, c.z, c.K.ski ? 45 : 22) ? 0 : q.sol + dt; if (q.sol < ESPERA || !mando()) return;
      if (!cerca(c.x, c.z, VIS)) { llega(q); return; } if (mira(c.x, c.z) && q.sol < ESPERA + 25) return;   // sube cuando no miras
      const H = q.casa; let e, s; if (c.K.ski) { s = libreMar(c.x, c.z) ? [c.x, c.z] : nearestSpot(c.x, c.z, libreMar, 90, 4); e = nearestSpot(H.x, H.z, libreMar, 160, 4); if (!s || !e) { q.sol = 0; return; } } else { ESTB = [...OBST.filter(o => o[2] > 0), ...CARS.filter(o => o !== c && !(o.tra && o.onT)).map(o => [o.x, o.z, o.K.l])]; s = [c.x, c.z]; e = [H.x, H.z]; }
      c.n = (c.n || 0) + 1; c.used = true; q.v = { ca: camino(...s, ...e, c.K.ski ? c.agua ? 3 : 7 : 2, c.K.ski ? mar : tierra), s: 0, v: 0, t: 0 }; return;
    }
    const V = q.v; V.t += dt; if (!V.A) { V.ca.paso(2.5); if (!V.ca.fin) return; if (!V.ca.P) { V.nada = true; if (!cerca(c.x, c.z, VIS)) llega(q); return; } V.A = alisa([[c.x, c.z], ...V.ca.P, [q.casa.x, q.casa.z]]); V.ca = null; }
    if (!cerca(c.x, c.z, VIS) && !cerca(q.casa.x, q.casa.z, 40) || V.t > 420) { llega(q); suelta(q); return; }   // ya no lo ve nadie: está en su sitio
    const seco = c.K.ski && groundH(c.x, c.z) > -0.55, a = enC(V.A, V.s), b = enC(V.A, V.s + 0.6 + V.v * 0.25), d = enC(V.A, V.s + 2 + V.v * 1.3), h1 = Math.atan2(b[1] - a[1], b[0] - a[0]), h2 = Math.atan2(d[1] - b[1], d[0] - b[0]), fin = Math.max(0, V.A.T - V.s), tuyo = Math.hypot(R.x - d[0], R.z - d[1]) < 4 && !inCar() && (V.w = (V.w || 0) + dt) < 5; if (tuyo && V.w < dt * 1.5 && q.f) TR.habla(q.f, ['¿Me dejas pasar?', 'Voy a guardarla', '¡Paso, paso!']);   // te espera un poco y luego sigue
    const vm = tuyo ? 0 : Math.min(seco ? 1.5 : c.K.ski ? 9 : 8, (seco ? 1.5 : c.K.ski ? 9 : 8) / (1 + 3 * Math.abs(angDiff(h1, h2))), Math.max(0.9, Math.sqrt(2 * 1.6 * fin))); V.v += clamp(vm - V.v, -6 * dt, 3 * dt); V.s += V.v * dt; const p = enC(V.A, V.s);
    if (c.K.ski) { c.onT = seco && !!c.trl; if (c.onT) c.fold = 1; } c.x = p[0]; c.z = p[1]; if (fin > 1) c.h += clamp(angDiff(c.h, h1), -2.4 * dt, 2.4 * dt); c.vh = c.h; c.v = V.v; c.spin += V.v * dt / c.K.r; c.st = lerp(c.st, clamp(angDiff(h1, h2) * 0.9, -0.5, 0.5), clamp(dt * 5, 0, 1)); c.gas = V.v > 1 ? 0.4 : 0;
    if (c.K.ski && !seco && V.v > 3 && Math.random() < dt * 30 && Math.hypot(camera.position.x - c.x, camera.position.z - c.z) < 200) emit(c.x - Math.cos(c.h) * 1.8, 0.2, c.z - Math.sin(c.h) * 1.8, -Math.cos(c.h) * 2 + Math.random() - 0.5, 1.2 + Math.random(), -Math.sin(c.h) * 2 + Math.random() - 0.5, 0.3, 0.6);
    if (V.s >= V.A.T - 0.05) { c.h += clamp(angDiff(c.h, q.casa.h), -1.5 * dt, 1.5 * dt); if (Math.abs(angDiff(c.h, q.casa.h)) < 0.04) { const f = q.f; q.f = null; llega(q); if (f && f.inn.visible) { const a = c.h + Math.PI / 2, s = TR.pisa(c.x + Math.cos(a) * 1.7, c.z + Math.sin(a) * 1.7) ? 1 : -1; f.x = c.x + Math.cos(a) * 1.7 * s; f.z = c.z + Math.sin(a) * 1.7 * s; seva(f, a + (s < 0 ? Math.PI : 0)); } else deja(f); } }
  }
  const ajenos = () => { const S = new Set(); for (const id of vivos()) for (const i of NET.peers[id].st.rg || []) S.add(i); return S; };
  function tras(dt, t) {   // cuando los vehículos ya están en su sitio: quién los lleva
    const S = ajenos(); for (const q of L) {
      const c = q.c, on = (q.v && q.v.A || S.has(q.i)) && !pillado(c) && Math.hypot(camera.position.x - c.x, camera.position.z - c.z) < 190; if (!on) { if (q.f) { deja(q.f); q.f = null; } continue; }
      if (!q.f) q.f = fig(); const f = q.f; if (!f) continue; if (c.m.drv) c.m.drv.visible = false;
      if (c.K.ski && groundH(c.x, c.z) > -0.55) { f.pu = 1; f.x = c.x - Math.cos(c.h) * 2.15; f.z = c.z - Math.sin(c.h) * 2.15; f.a = c.h; f.sp = Math.max(0.5, c.v || 1.2); f.inn.visible = true; f.inn.quaternion.identity(); f.inn.rotation.set(0, 0, 0); TR.pinta(f, dt, t); }
      else { f.pu = 0; const r = c.rid; c.rid = f; const v = c.m.g.visible; c.m.g.visible = true; TR.sentado(c, dt, t); c.m.g.visible = v; c.rid = r; }
    }
    for (let i = SEVA.length; i--;) { const f = SEVA[i]; f.va -= dt; f.sp = 1.4; f.inn.rotation.set(0, 0, 0); if (!TR.anda(f, f.a, f.sp * dt)) f.a += 1.3; f.inn.visible = true; TR.pinta(f, dt, t); if (f.va < 0 && !mira(f.x, f.z) || f.va < -25) { SEVA.splice(i, 1); deja(f); } }
  }

  // ---- el mobiliario tirado: lo coge, lo lleva y lo deja como estaba
  const O = { f: null, e: null, t: 0, st: 0, w: 0 };
  function va(f, x, z, v, dt) {
    const a = Math.atan2(z - f.z, x - f.x), d = Math.hypot(x - f.x, z - f.z); f.sp = lerp(f.sp, Math.min(v, d * 2 + 0.3), clamp(dt * 5, 0, 1)); const s = f.sp * dt; f.lb = Math.max(0, (f.lb || 0) - dt);
    for (const q of f.lb > 0 ? [f.ls * 0.9, f.ls * 1.5, f.ls * 2.1, 0] : [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2.1, -2.1]) { const X = f.x + Math.cos(a + q) * (s + 0.35), Z = f.z + Math.sin(a + q) * (s + 0.35); if (!TR.pisa(X, Z) || OBST.some(o => o[2] > 0 && o[2] < 3 && (!O.e || o !== O.e.ob) && Math.hypot(o[0] - X, o[1] - Z) < o[2] + 0.12 && Math.hypot(o[0] - X, o[1] - Z) < Math.hypot(o[0] - f.x, o[1] - f.z))) continue; if (Math.abs(q) > 0.9 && !(f.lb > 0)) { f.lb = 1.2; f.ls = Math.sign(q); } f.x += Math.cos(a + q) * s; f.z += Math.sin(a + q) * s; psTurn(f, a + q, dt, 6); break; } return d;
  }
  function mobiliario(dt, t) {
    const F = TR.MU.fuera, f = O.f; if (!f) {
      if ((O.w -= dt) > 0 || !GAME.running || !F.length) return; O.w = 2; let b = null, bd = 110; for (const e of F) { const d = Math.hypot(e.x - R.x, e.z - R.z); if (e.t > 15 && !TR.MU.act.includes(e) && d < bd && d > 3) { b = e; bd = d; } } if (!b) return;
      for (let k = 0; k < 14; k++) { const a = Math.random() * TAU, r = 14 + Math.random() * 22, x = b.x + Math.cos(a) * r, z = b.z + Math.sin(a) * r; if (!TR.pisa(x, z) || mira(x, z) || Math.hypot(x - R.x, z - R.z) < 8) continue; const g = fig(); if (!g) return; Object.assign(g, { x, z, a: a + Math.PI, sp: 0, lb: 0 }); O.f = g; O.e = b; O.st = 0; O.t = 0; break; } return;
    }
    const e = O.e, lejos = Math.hypot(f.x - R.x, f.z - R.z) > 200; f.inn.rotation.set(0, 0, 0); f.inn.visible = true; O.t += dt;
    if (lejos || !GAME.running || !F.includes(e) || TR.MU.act.includes(e)) { if (O.st === 1 && F.includes(e) && !TR.MU.act.includes(e)) { e.y = groundH(e.x, e.z); e.ob[2] = e.r0; TR.coloca(e); } O.f = O.e = null; O.w = 3; if (lejos) deja(f); else seva(f, f.a); return; }
    if (O.st === 0) { if (va(f, e.x, e.z, 2.6, dt) < 0.75 + e.r * 0.5 || O.t > 35) { O.st = 1; O.t = 0; f.pu = 1; e.ob[2] = 0; TR.habla(f, ['¡Venga, esto a su sitio!', 'Siempre recogiendo yo…', '¿Quién ha sido?', 'Hala, a colocarlo'], 2.2); } }
    else {
      const d = va(f, e.x0, e.z0, 1.9, dt), k = clamp(dt * 6, 0, 1); e.x = lerp(e.x, f.x + Math.cos(f.a) * (0.55 + e.r * 0.5), k); e.z = lerp(e.z, f.z + Math.sin(f.a) * (0.55 + e.r * 0.5), k); e.y = lerp(e.y, groundH(f.x, f.z) + 0.45, k); e.fa = lerp(e.fa, 0, k); e.ob[0] = e.x; e.ob[1] = e.z;
      if (d < 0.7 + e.r * 0.5 || O.t > 45) { Object.assign(e, { x: e.x0, y: e.o.y, z: e.z0, fa: 0, fq: 0, ry: e.o.ry || 0 }); e.ob[0] = e.x; e.ob[1] = e.z; e.ob[2] = e.r0; F.splice(F.indexOf(e), 1); f.pu = 0; O.st = 0; O.t = 0; let b = null, bd = 45; for (const q of F) { const D = Math.hypot(q.x - f.x, q.z - f.z); if (q.t > 12 && !TR.MU.act.includes(q) && D < bd) { b = q; bd = D; } } if (b) O.e = b; else { O.f = O.e = null; seva(f, f.a + 2.6); } }
      TR.coloca(e);
    } TR.pinta(f, dt, t);
  }
  // ---- tu material, si te lo dejas y te vas
  let ol = 0; function material(dt) {
    const g = WK.gear; if (!g || WK.none || LOAD.on || !GAME.running || R.state !== 'walk' || Math.hypot(g.x - R.x, g.z - R.z) < 60 || !['free', 'drive', 'pass', 'ketch', 'boat', 'pesca', 'nado'].includes(WK.ph)) { ol = 0; return; }
    if ((ol += dt) < 60) return; ol = 0; Object.assign(WK, { gear: null, none: true, ks: BASE.ks || null, bd: { to: 'feet' }, wg: { to: 'ride' }, bar: 'hand', kg: 1, carry: 0, right: 0, item: null, near: false }); nude(); say('TU MATERIAL ESTÁ EN EL PUESTO<small>lo ha recogido un ayudante</small>', 'info', 2.6);
  }
  function tick(dt, t) { for (const q of L) vehiculo(q, dt); mobiliario(dt, t); material(dt); }
  return { L, O, FIG, SEVA, tick, tras, act: () => L.some(q => q.v && q.v.A), net: () => { const l = L.filter(q => q.v && q.v.A).map(q => q.i); return l.length ? l : null; } };
})();
window.__RCG = RCG;
