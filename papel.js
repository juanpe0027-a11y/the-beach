'use strict';
// =====================================================================================
//  EL PAPEL DE CADA UNO, LA VIDA Y LOS OBJETOS
//  - Se puede salir de socorrista (desde la torre o desde la posta) o de policía (al volante del buggy o del quad).
//  - Vida de 0 a 100: la quitan los golpes. Con poca, viene un socorrista y te cura; a cero, despiertas en el puesto más cercano.
//  - Por la playa hay palas, raquetas, palos… (y cadenas en el Náutico): se guardan en «Objetos» y se pega con ellos.
//  - A quien tumbas, los socorristas van y lo levantan. Si eres socorrista, lo curas tú; si eres policía, detienes.
//  En la sala: st.vd (vida), st.ob (lo que llevas en la mano) y los avisos de TR.manda: 'c' golpe, 'd' detención, 's' y 'h' curas
// =====================================================================================
const RPOLIS = { bruno: ['Bruno', { look: 0, cara: 'pol1' }], dani: ['Dani', { look: 1, cara: 'leo' }], ivan: ['Iván', { look: 2, cara: 'pol3' }], oscar: ['Óscar', { look: 3, cara: 'soc' }], vera: ['Vera', { look: 0, chica: 1 }] };
const poliViste = p => { const base = p.chica && CHICAS.agente(); if (p.chica && !base) return null; const f = CTL.viste({ ...p, base, tipo: { w: 1, h: 1, b: p.chica ? -1 : 0 } }); if (!f) return null; scene.remove(f.inn, f.label); return f.h; };
const VID = (() => {
  const V = { v: 100, k: 0, cae: 0, m: 0, inm: 0, tor: null, ag: 0, cu: null, pr: false, prT: 0, inv: [], mano: 0, sir: false, sal: 0, fx: 0, fa: 0, solto: {} }, el = id => document.getElementById(id), r2 = v => Math.round(v * 100) / 100;
  const X1 = V3(), X2 = V3(), X3 = V3(), Q1 = new T.Quaternion(), Q2 = new T.Quaternion(), M1 = new T.Matrix4(), S1 = V3(), dR = (x, z) => Math.hypot(R.x - x, R.z - z), sel = l => l[Math.random() * l.length | 0];
  const rol = () => RPOLIS[RIDER_NAME] ? 'poli' : RSOCOS[RIDER_NAME] ? 'soc' : null, delPuerto = () => ['alex', 'rafa', 'lucas', 'ivan', 'oscar'].includes(RIDER_NAME);
  try { V.sal = +localStorage.getItem('kite-sal') || 0; } catch (e) {}

  // =====================================================================================
  //  DE DÓNDE SE SALE: las postas, las torres y los vehículos de la policía
  // =====================================================================================
  const POSTAS = [[-1288.5, 13.5], [907, 238]], pieT = i => { const [x, z] = TOWERS[i]; return i < 3 ? enTorre(i, 1.17, 4.4) : enTorre(i, 0, -2.6); };
  function enTorre(i, a, b) { const [x, z] = TOWERS[i], ry = -Math.atan2(shoreZ(x + 25) - shoreZ(x - 25), 50), c = Math.cos(ry), s = Math.sin(ry); return [x + a * c + b * s, z - a * s + b * c]; }
  let PTS = null; const puestos = () => PTS ||= [...POSTAS, ...TOWERS.map((_, i) => pieT(i))], cercano = (x, z) => puestos().map(p => [Math.hypot(p[0] - x, p[1] - z), p]).sort((a, b) => a[0] - b[0])[0];
  // el buggy de Canet y el quad del Puerto de quien juega de policía: solo están cuando alguien sale de servicio; si no, guardados
  const FUERA = 6000, guarda = c => Object.assign(c, { x: c.casa0.x, z: FUERA, v: 0, st: 0, seat: 0, used: false, gas: 0, off: false });
  const PV = [[[-1297, 3, -Math.PI / 2]], [[921, 232, -Math.PI / 2]]].map((L, pto) => L.map(([x, z, h], i) => { const c = mkCar({ x, z, h }, pto ? PQ_K : POL_K); c.m = pto ? makePQ(pto) : makeBuggy(pto); c.papel = 1; c.pto = pto; c.casa0 = { x, z, h }; guarda(c); CARS.push(c); return c; }));
  const aCasa = c => Object.assign(c, { ...c.casa0, vh: c.casa0.h, v: 0, st: 0, seat: 0, used: false, gas: 0, off: false });
  function ponte(p) { const q = canWalk(...p) ? p : nearestSpot(p[0], p[1], canWalk, 400, 0.5) || p; [R.x, R.z] = q; R.y = groundH(...q); R.h = -Math.PI / 2; Object.assign(WK, { cy: -1.2, cp: 0.2, camT: 9, sp: 0, look: null, press: true, pe: true }); }
  function sale() {
    V.v = 100; V.k = V.cae = V.m = V.ag = 0; V.tor = V.cu = null; V.inm = 3; const r = rol(), p = delPuerto() ? 1 : 0; if (!r) return;
    if (r === 'soc') { if (V.sal) { ponte(POSTAS[p]); say('EN LA POSTA<small>acércate a quien esté en el suelo y cúralo</small>', 'clean', 3); } else torre(p ? 1 : 4); return; }
    V.serv = 0.01; servicio(0);
  }
  function servicio(dt) {   // a la patrulla que ya está en la playa, al volante y con tu compañero al lado. Si la lleva otro jugador, apareces a su lado para subirte con él
    V.serv += dt; const p = delPuerto() ? 1 : 0, u = UNITS[p], c = u.cars[0]; if (!u.L) { if (V.serv > 12) V.serv = 0; return; } V.serv = 0; if (rol() !== 'poli' || WK.ph !== 'free' || R.state !== 'walk') return;
    const lib = u.cars.find(k => !k.who), otro = u.cars.find(k => k.who); if (!lib || otro || u.hid) { const k = otro || c; ponte([k.x - Math.cos(k.h) * 3, k.z - Math.sin(k.h) * 3]); say('DE SERVICIO<small>la patrulla la lleva un compañero: súbete con él</small>', 'clean', 3); return; }
    if (u.m !== 'pat') polSnap(u); else for (const q of u.cops) if (q.s !== 'seat') setCop(q, 'seat'); c.n = (c.n || 0) + 1; CAR = c; polSirve(c, true); settleCar(-1); [R.x, R.z] = [c.x, c.z]; c.p0 = copDoor(c, -1); c.seat = 1; c.used = true; c.off = false; c.hb = 0; c.wh = c.wm = c.dm = 0; c.side = -1; WK.look = null; WK.cy = c.h; WK.camT = 9; WK.press = true; setPh('drive'); say('DE SERVICIO<small>tu compañero va contigo · la sirena, junto al corazón</small>', 'clean', 3.4);
  }
  function torre(i) {   // baja por la escalera hasta la arena
    const [x, z] = TOWERS[i], y = groundH(x, z), L = i < 3 ? [[1.17, 3.15, 0.75, 0.9], [1.17, 3.15, 1.75, 0.8], [1.17, 0, 3.15, 2.6], [1.17, 0, 4.4, 0.8]] : [[0, 2.1, -0.62, 0.9], [0, 0.35, -1.35, 2], [0, 0, -2.7, 0.8]];
    ponte(enTorre(i, L[L.length - 1][0], L[L.length - 1][2])); V.tor = { t: 0, i: 0, L: L.map(([a, b, c, s]) => [...enTorre(i, a, c), y + b, s]), x, z }; [R.x, R.z, R.y] = V.tor.L[0]; say('EN LA TORRE<small>acércate a quien esté en el suelo y cúralo</small>', 'clean', 3);
  }

  // =====================================================================================
  //  LA VIDA
  // =====================================================================================
  function dano(n, a) {
    if (V.m > 0 || !GAME.running || n <= 0) return; V.v = Math.max(0, V.v - n); V.fx = 1; if (V.v > 0) return;
    V.m = 3; V.cae = 99; if (a !== undefined) R.h = a + Math.PI; if (inCar()) CAR.v = 0; sfxThump(55, 0.5, 0.4); say('TE HAN TUMBADO<small>despiertas con los socorristas</small>', 'fall', 3);
  }
  function renace() {
    const [, p] = cercano(R.x, R.z); V.m = V.cae = V.k = 0; beginShore(); ponte(p); V.v = 100; V.inm = 4; WK.look = null; say('COMO NUEVO<small>los socorristas te han curado</small>', 'clean', 2.8);
  }
  function cae(s, a, v = 0) { V.cae = Math.max(V.cae, s); if (a !== undefined) { R.h = a + Math.PI; V.fa = a; V.fv = v; } }
  // mientras estás en el suelo, agachado o bajando de la torre no mandas tú (lo llama andar.js en la fase de ir libre)
  function quieto(dt) {
    const lib = V.cae <= 0 && V.k < 0.3 && V.ag <= 0 && !V.cu && !V.tor; if (lib) return false;
    const k = IN.kb; WK.cy += (IN.R.x + (k.KeyE ? 1 : 0) - (k.KeyQ ? 1 : 0)) * 2.4 * dt; WK.cp = clamp(WK.cp - IN.R.y * 1.4 * dt, -0.12, 1.1); WK.camT = 0; WK.near = WK.car = false; WK.item = WK.col = WK.ps = WK.ns = WK.obj = null; WK.press = WK.pe = true; WK.sp = 0; WK.sl = 0; WK.cr = 0;
    if (V.tor && V.tor.p && Math.hypot(R.x - V.tor.p[0], R.z - V.tor.p[1]) > 3) { V.tor = null; return false; }   // se ha ido a otro sitio con un botón
    if (V.tor) {
      const A = V.tor; A.t += dt; const a = A.L[A.i], b = A.L[A.i + 1], u = clamp(A.t / a[3], 0, 1), esc = Math.abs(a[2] - b[2]) > 0.5; for (const [i, q] of [[0, 'x'], [1, 'z'], [2, 'y']]) R[q] = lerp(a[i], b[i], u); A.p = [R.x, R.z]; WK.gait += dt * (esc ? 5.5 : 4.5); A.esc = lerp(A.esc || 0, esc ? 1 : 0, clamp(dt * 6, 0, 1));
      const h = esc ? Math.atan2(A.z - R.z, A.x - R.x) : Math.atan2(b[1] - a[1], b[0] - a[0]); R.h += clamp(angDiff(R.h, h), -6 * dt, 6 * dt); WK.sp = esc ? 0.7 : 1.2; if (u >= 1) { A.i++; A.t = 0; if (A.i >= A.L.length - 1) { V.tor = null; WK.sp = 0; } }
    } else {
      if (V.cae > 0 && V.fv > 0.1) { stepTo(V.fa, V.fv * dt); V.fv *= Math.exp(-4 * dt); } if (V.ag > 0) { V.ag -= dt; WK.cr = 0.8 * Math.sin(Math.PI * clamp(1 - V.ag / 0.6, 0, 1)); } if (V.cu) curando(dt); R.y = Math.max(groundH(R.x, R.z), -0.8);
    }
    R.yaw = Math.PI / 2; Object.assign(R, { v: 0, turn: 0, yr: 0 }); RIDER.pos.set(R.x, 0, R.z); RIDER.vel.set(0, 0, 0); RIDER.edge = 0; RIDER.state = 'walk'; return true;
  }
  const manos = k => { for (const [A, E, s] of [[J.aF, J.eF, 1], [J.aB, J.eB, -1]]) { A.lerp(X1.set(s * 0.3, 1.82, 0.08), k); E.lerp(X2.set(s * 0.4, 1.52, 0.04), k); } J.gF = J.gB = lerp(J.gF, 0.1, k); };
  const delante = (k, y, z, t, f = 6) => { for (const [A, E, S, s] of [[J.aF, J.eF, J.sF, 1], [J.aB, J.eB, J.sB, -1]]) { A.lerp(X1.set(s * 0.12, y + 0.05 * Math.sin(t * f + s), z), k); E.lerp(X2.lerpVectors(S, A, 0.5).add(X3.set(s * 0.08, -0.06, -0.03)), k); } J.gF = J.gB = lerp(J.gF, 0.6, k); };
  function pose(t) {   // encima de la de andar
    if (V.tor && V.tor.esc > 0.02) { const k = V.tor.esc; for (const [A, E, S, s] of [[J.aF, J.eF, J.sF, 1], [J.aB, J.eB, J.sB, -1]]) { A.lerp(X1.set(s * 0.24, 1.4 + 0.16 * Math.sin(WK.gait + (s > 0 ? 0 : Math.PI)), 0.36), k); E.lerp(X2.lerpVectors(S, A, 0.5).add(X3.set(s * 0.12, -0.08, 0)), k); } J.gF = J.gB = 1; }
    if (V.cu) delante(ease(V.cu.t / 0.4) * (1 - ease((V.cu.t - 2.1) / 0.4)), 0.42, 0.5, t);
    else if (V.k > 0.3) dolor(V.k); if (V.alto > GAME.t) { const k = clamp((V.alto - GAME.t) * 4, 0, 1); J.aF.lerp(X1.set(0.2, 1.5, 0.5), k); J.eF.lerp(X2.set(0.27, 1.3, 0.24), k); J.gF = lerp(J.gF, 0.05, k); }
  }
  const dolor = k => { J.aB.lerp(X1.set(J.hd.x - 0.06, J.hd.y - 0.02, J.hd.z + 0.13), k); J.eB.lerp(X2.set(J.sB.x - 0.16, J.sB.y + 0.02, J.sB.z + 0.24), k); J.kF.z += 0.22 * k; J.kF.y += 0.03 * k; J.fF.z += 0.05 * k; J.fF.y += 0.2 * k; J.toeF.y += 0.16 * k; J.aF.lerp(X1.set(0.42, 0.95, -0.08), k); J.gB = 0.3; };

  // =====================================================================================
  //  A QUIEN SE TUMBA: los que pasean (f) y los fijos de la playa (g)
  // =====================================================================================
  const KG = [], SUELO = ['¡Ay, ay, ay!', '¡Mi espalda!', '¡Un socorrista!', '¿Qué ha pasado?', '¡Que me levanten!'], GRAC = ['¡Gracias! Ya estoy mejor', '¡Como nuevo!', '¡Menos mal que estabais!'], lug = e => e === V ? [R.x, R.z] : e.o ? [e.o.x, e.o.z] : [e.x, e.z];
  function tumbado(f, dt, t) { const I = f.inn; I.position.set(f.x, Math.max(groundH(f.x, f.z), -0.8) + 0.05 * f.kk, f.z); I.rotation.set(0, -f.a, 1.5 * ease(f.kk)); poseWalk({ ...STILL, cr: 0.6 * Math.sin(Math.PI * f.kk) }, f.h, 'kite', t); dolor(f.kk); I.updateMatrixWorld(true); poseHuman(f.h, J); }
  function tumba(e, a, v = 0, seg = 0) {   // seg: si se levanta solo, a los cuántos segundos
    if (e.ko > 0) return; e.ko = seg || 45; e.ka = a; e.kv = Math.min(5, v * 0.5); e.vi = 0; e.go = 0; e.man = 0; if (e.o) { if (!KG.includes(e)) { KG.push(e); e.kk = 0; } if (!e.ob0) e.ob0 = OBST.find(o => Math.abs(o[0] - e.o.x) < 0.05 && Math.abs(o[1] - e.o.z) < 0.05) || []; e.ob0[2] = 0; } else { e.kk = e.kk || 0; e.a = a + Math.PI; e.ride = tumbado; }
    e.lt = 0; TR.habla(e, SUELO); const [x, z] = lug(e); for (let i = 0; i < 8; i++) emit(x, groundH(x, z) + 0.2, z, (Math.random() - 0.5) * 2.5, 0.8 + Math.random(), (Math.random() - 0.5) * 2.5, 0.25, 0.5); if (!seg) pide(e);
  }
  const levanta = e => { if (!(e.ko > 0)) return; e.ko = 0; e.vi = 100; e.lt = 0; TR.habla(e, GRAC); };
  function npc(f, dt) {   // true = no hace nada más (lo llama trafico.js antes de que ande)
    if (f.ko > 0) { f.ko -= dt; f.sp = 0; f.kk = Math.min(1, f.kk + dt * 3.4); if (f.kv > 0.2) { TR.anda(f, f.ka, f.kv * dt); f.kv *= Math.exp(-4 * dt); } if (f.ko <= 0) { f.ko = 0; f.vi = 100; } return true; }
    if (f.kk > 0) { f.kk = Math.max(0, f.kk - dt * 1.2); f.sp = 0; if (!f.kk) f.ride = null; return true; }
    if (f.man > 0) { f.man -= dt; f.sp = 0; psTurn(f, Math.atan2(R.z - f.z, R.x - f.x), dt, 5); return true; } return false;
  }
  const limpia = f => { Object.assign(f, { ko: 0, kk: 0, vi: 100, man: 0, pre: 0, ride: null, torpe: undefined }); };
  function fijos(dt) {
    for (let i = KG.length; i--;) {
      const g = KG[i], o = g.o, s = o.s ?? 1; if (g.ko > 0) { g.ko -= dt; g.kk = Math.min(1, g.kk + dt * 3.4); if (g.ko <= 0) { g.ko = 0; g.vi = 100; } } else g.kk = Math.max(0, g.kk - dt * 1.2); const k = ease(g.kk); if (!(g.ko > 0) && !g.kk) { g.ob0[2] = 0.35; KG.splice(i, 1); }
      X1.set(Math.sin(g.ka), 0, -Math.cos(g.ka)); Q1.setFromAxisAngle(UP, o.ry || 0); if (g.la) Q2.setFromAxisAngle(X1.set(Math.sin(o.ry || 0), 0, Math.cos(o.ry || 0)), Math.PI * k); else Q2.setFromAxisAngle(X1, -1.5 * k); Q1.premultiply(Q2); M1.compose(X2.set(o.x, o.y + (g.la ? 0.14 * (1 - Math.cos(Math.PI * k)) + 0.25 * Math.sin(Math.PI * k) : 0.16 * k), o.z), Q1, S1.set(s, s, s)); g.m.setMatrixAt(g.i, M1); g.m.instanceMatrix.needsUpdate = true;
    }
  }
  // ---- los coches: a nadie se le atropella, la gente se aparta (los que tienen cuerpo, en TR.aparta)
  const HUIDOS = new Map();
  function seAparta(g) {   // un muñeco fijo de la playa: si le viene el coche, salta a un lado; cuando ha pasado, vuelve
    if (g.no || g.ko > 0 || g.kk > 0 || HUIDOS.has(g) || Math.abs(g.o.x - CAR.x) > 26 || Math.abs(g.o.z - CAR.z) > 26) return;
    const c = CAR, [a, b] = carLocal(g.o.x, g.o.z), v = Math.abs(c.v), u = a * Math.sign(c.v), W = c.K.w + (g.la ? 1.7 : 1.1);
    if (u < -c.K.l || u > c.K.l + 2 + v * 0.8 || Math.abs(b) > W) return;
    const l0 = b < 0 ? -1 : 1;
    for (const l of [l0, -l0]) {
      const m = l * (W + 0.3) - b, X = g.o.x - Math.sin(c.h) * m, Z = g.o.z + Math.cos(c.h) * m;
      if (!TR.pisa(X, Z)) continue;
      if (!g.ob0) g.ob0 = OBST.find(o => Math.abs(o[0] - g.o.x) < 0.05 && Math.abs(o[1] - g.o.z) < 0.05) || [];
      HUIDOS.set(g, { x: g.o.x, y: g.o.y, z: g.o.z, X, Z, k: 0 });
      return;
    }
  }
  function coches(dt) {
    const va = WK.ph === 'drive' && !CAR.K.ski;
    if (va && Math.abs(CAR.v) > 2.5) for (const g of GENTE) seAparta(g);
    if (va && window.__RCG) for (const O of RCG.OS) if (O.f && O.f.oc && !(O.f.ko > 0)) TR.aparta(O.f, dt);
    for (const [g, q] of HUIDOS) {
      const o = g.o, cerca = va && Math.hypot(CAR.x - q.x, CAR.z - q.z) < CAR.K.l + 3 + Math.abs(CAR.v) * 0.8;
      q.k = clamp(q.k + dt * (cerca ? 4 : -0.7), 0, 1);
      const k = ease(q.k), fin = !cerca && !q.k || g.no;
      o.x = fin ? q.x : lerp(q.x, q.X, k);
      o.z = fin ? q.z : lerp(q.z, q.Z, k);
      o.y = fin ? q.y : q.y + 0.22 * Math.sin(Math.PI * q.k);
      g.ob0[0] = o.x;
      g.ob0[1] = o.z;
      if (!g.no) TR.planta(g);
      if (fin) HUIDOS.delete(g);
    }
    if (V.inm > 0 || V.cae > 0 || WK.ph !== 'free' || R.state !== 'walk') return;
    const C = CAR;   // y a ti, si te viene otro de la sala, te echa a un lado sin hacerte daño
    for (const c of CARS) {
      if (!c.who || c.K.ski || dR(c.x, c.z) > 7) continue;
      CAR = c;
      const [a, b] = carLocal(R.x, R.z), W = c.K.w + 0.4, [x, z] = carPt(a, (b < 0 ? -1 : 1) * W);
      CAR = C;
      if (Math.abs(a) < c.K.l + 0.4 && Math.abs(b) < W && canWalk(x, z)) [R.x, R.z] = [x, z];
    }
  }

  // =====================================================================================
  //  LOS OBJETOS
  // =====================================================================================
  const B = (w, h, d) => new T.BoxGeometry(w, h, d), C = (r, h, n = 12, r1 = r) => new T.CylinderGeometry(r1, r, h, n), bm = MAT(0xffffff, 0.7, 0.05, { vertexColors: true }), mm = MAT(0xffffff, 0.35, 0.7, { vertexColors: true });
  // el mango en el origen y hacia arriba; d = daño, g = lo que se dice al dar
  const OB = [null,
    { n: 'PALA DE PLAYA', d: 34, g: 'PALAZO', p: [[B(0.034, 0.17, 0.028), 0x9c5a2a, [0, 0, 0]], [C(0.098, 0.014, 26), 0xe0ac6a, [0, 0.19, 0], [Math.PI / 2, 0, 0], [1, 1, 1.12]], [C(0.1, 0.009, 26), 0xc63a2c, [0, 0.19, 0], [Math.PI / 2, 0, 0], [1, 1, 1.12]]] },
    { n: 'RAQUETA', d: 30, g: 'RAQUETAZO', p: [[C(0.017, 0.2, 10), 0x1b1d20, [0, 0, 0]], [C(0.01, 0.2, 8), 0x1f6fc4, [0, 0.19, 0]], [new T.TorusGeometry(0.125, 0.011, 8, 30), 0x1f6fc4, [0, 0.42, 0], [0, 0, 0], [1, 1.22, 1]], ...[-3, -2, -1, 0, 1, 2, 3].flatMap(k => [[B(0.003, 0.3 * Math.sqrt(1 - (k / 3.7) ** 2), 0.003), 0xf2f2ea, [k * 0.033, 0.42, 0]], [B(0.245 * Math.sqrt(1 - (k / 3.7) ** 2), 0.003, 0.003), 0xf2f2ea, [0, 0.42 + k * 0.04, 0]]])] },
    { n: 'PALO', d: 42, g: 'GARROTAZO', p: [[C(0.021, 0.5, 8, 0.026), 0x9a8468, [0, 0.12, 0], [0, 0, 0.03]], [C(0.026, 0.42, 8, 0.03), 0x8a7458, [-0.022, 0.55, 0.01], [0.03, 0, 0.08]], [C(0.012, 0.13, 6, 0.007), 0x8a7458, [0.03, 0.46, 0], [0, 0, -0.8]], [new T.SphereGeometry(0.032, 8, 6), 0x8a7458, [-0.04, 0.76, 0.015]]] },
    { n: 'CADENA', d: 55, g: 'CADENAZO', met: 1, p: Array.from({ length: 13 }, (_, k) => [new T.TorusGeometry(0.026, 0.0085, 6, 14), k % 4 ? 0x9aa1a6 : 0x8b5a3a, [0.012 * Math.sin(k), -0.05 + k * 0.053, 0], [0, k % 2 ? Math.PI / 2 : 0, 0], [0.75, 1.35, 1]]) },
    { n: 'CHANCLA', d: 14, g: 'CHANCLAZO', p: [[C(0.05, 0.022, 20), 0x1f8f86, [0, 0.24, 0], [Math.PI / 2, 0, 0], [1, 1, 1.5]], [C(0.042, 0.022, 20), 0x1f8f86, [0, 0.04, 0], [Math.PI / 2, 0, 0], [1, 1, 1.5]], [B(0.075, 0.2, 0.022), 0x1f8f86, [0, 0.14, 0]], [new T.TorusGeometry(0.045, 0.008, 6, 14, Math.PI), 0xf2c21a, [0, 0.17, 0.01], [-0.9, 0, 0]]] },
    { n: 'BARRA DE PAN', d: 18, g: 'BARRAZO', p: [[new T.CapsuleGeometry(0.036, 0.5, 6, 12), 0xc98a45, [0, 0.2, 0]], ...[0, 1, 2, 3, 4].map(k => [B(0.05, 0.012, 0.01), 0xf0d9a8, [0, 0.02 + k * 0.09, 0.034], [0, 0, 0.5]])] },
    { n: 'CUBO', d: 24, g: 'CUBAZO', p: [[C(0.085, 0.2, 18, 0.11), 0xe2582a, [0, 0.27, 0]], [C(0.116, 0.02, 18), 0xf2c21a, [0, 0.37, 0]], [new T.TorusGeometry(0.11, 0.006, 6, 18, Math.PI), 0xf4f3ee, [0, 0.36, 0], [Math.PI, 0, 0], [1, 3.1, 1]]] },
    { n: 'REMO ROTO', d: 46, g: 'REMAZO', p: [[C(0.016, 0.62, 10), 0xd8b070, [0, 0.16, 0]], [B(0.15, 0.36, 0.014), 0xf4f3ee, [0, 0.62, 0]], [B(0.152, 0.09, 0.016), 0xd3222a, [0, 0.7, 0]], [C(0.02, 0.05, 6, 0.004), 0xe8cf9a, [0, -0.17, 0], [Math.PI, 0, 0.2]]] },
  ]; for (const o of OB) if (o) { o.geo = mergeParts(o.p); o.mat = o.met ? mm : bm; }
  let SIT = null; const LAB = {};
  function reparte() {   // siempre en los mismos sitios: sale de una semilla
    let s = 4242; const rn = (a, b) => { s = (s * 16807) % 2147483647; return a + (b - a) * s / 2147483647; }, L = OB.map(() => []); SIT = [];
    const pon = (k, x, z, lib) => { if (!lib && groundC(x, z) !== G_.SAND || !polWalk(x, z) || SIT.some(q => Math.hypot(q.x - x, q.z - z) < 2.5) || CARS.some(c => !c.tra && Math.hypot(c.x - x, c.z - z) < 3)) return false; const e = { k, x, z, y: groundH(x, z) + (k === 7 ? 0.1 : 0.035), rx: Math.PI / 2, rz: rn(0, TAU), out: 0, i: L[k].length }; L[k].push(e); SIT.push(e); return true; };
    const cerca = (k, x, z, r0, r1, lib) => { for (let i = 0; i < 40; i++) { const a = rn(0, TAU), r = rn(r0, r1); if (pon(k, x + Math.cos(a) * r, z + Math.sin(a) * r, lib)) return; } };
    for (const [x, z] of [[-575, 22], [-520, 24], [-610, 20]]) cerca(4, x, z, 0, 16, true); for (const P of POSTS) { cerca(1, P.x, P.z + 6, 5, 15); cerca(3, P.x, P.z + 4, 6, 18); cerca(5, P.x, P.z + 8, 6, 18); } for (const t of TOWERS) { cerca(3, ...t, 7, 16); cerca(8, ...t, 8, 22); } for (const p of POSTAS) { cerca(1, ...p, 7, 20); cerca(2, ...p, 8, 24); }
    const R0 = [1, 2, 3, 7, 5, 1, 2, 6, 3, 8]; for (let i = 0; i < 170 && SIT.length < 95; i++) { const x = i % 2 ? rn(-1690, -790) : rn(470, 1495); pon(R0[i % 10], x, shoreZ(x) + rn(3, 46)); }
    OB.forEach((o, k) => { if (o && L[k].length) o.im = inst(o.geo, o.mat, L[k], world, false); });
  }
  const pinta = (e, on) => { Obj.position.set(e.x, e.y, e.z); Obj.rotation.set(e.rx, 0, e.rz); Obj.scale.setScalar(on ? 1 : 0); Obj.updateMatrix(); OB[e.k].im.setMatrixAt(e.i, Obj.matrix); OB[e.k].im.instanceMatrix.needsUpdate = true; };
  let lb = null; function objetos(dt) {
    if (!SIT) { if (!GAME.running || !BASE.items.length) return; reparte(); } let b = null, bd = 9; const lib = WK.ph === 'free' && R.state === 'walk' && GAME.running;
    for (const e of SIT) { if (e.out) { if (GAME.t > e.out && dR(e.x, e.z) > 25) { e.out = 0; pinta(e, true); } continue; } if (!lib) continue; const d = dR(e.x, e.z); if (d < bd) { bd = d; b = e; } }
    WK.obj = b && bd < 1.5 && V.cae <= 0 ? b : null; const l = b ? LAB[b.k] ||= (() => { const q = makeLabel(OB[b.k].n); scene.add(q); return q; })() : null; if (lb && lb !== l) lb.visible = false; lb = l; if (l) { const s = clamp(bd / 6, 0.7, 1.5); l.visible = true; l.position.set(b.x, b.y + 0.55, b.z); l.scale.set(1.7 * s, 0.42 * s, 1); }
  }
  function coge(e) {
    if (e.out) return; e.out = GAME.t + 90; pinta(e, false); V.ag = 0.6; if (!V.inv.includes(e.k)) V.inv.push(e.k); V.mano = e.k; caja(); sfxBurst(0.1, 1400, 500, 0.12); say(OB[e.k].n + '<small>guardado en la mochila · pégale a quien tengas delante</small>', 'clean', 2.2);
  }
  const kind = () => OB[V.mano] && OB[V.mano].agua ? 0 : V.mano;   // con lo que se pega: el fusil de pesca solo vale debajo del agua (fusil.js)
  const empuna = k => { V.mano = V.mano === k ? 0 : k; caja(); };
  // en la mano derecha: perpendicular al antebrazo, un poco hacia fuera
  function enMano(m, h, q) {
    const a = h.b.RightForeArm, b = h.b.RightHand; if (!a || !b) { m.visible = false; return; } a.getWorldPosition(X1); b.getWorldPosition(X2); const d = X2.clone().sub(X1).normalize(), lado = X3.set(0, 0, 1).applyQuaternion(q).normalize(), y = V3().crossVectors(lado, d).normalize().multiplyScalar(0.86).addScaledVector(d, 0.5).normalize(), x = V3().crossVectors(y, lado).normalize(), z = V3().crossVectors(x, y);
    m.quaternion.setFromRotationMatrix(M1.makeBasis(x, y, z)); if (h.knuckR) h.knuckR.getWorldPosition(X2); m.position.copy(X2); m.visible = true;
  }
  const nueva = k => { const m = new T.Mesh(OB[k].geo, OB[k].mat); m.castShadow = true; m.frustumCulled = false; m.k = k; scene.add(m); return m; }; let mia = null;
  function armas() {
    const k = V.mano && R.state === 'walk' && WK.ph === 'free' && !V.tor && GAME.running ? V.mano : 0; if (mia && mia.k !== k) { scene.remove(mia); mia = null; } if (k && HUMAN) { mia ||= nueva(k); enMano(mia, HUMAN, riderRoot.quaternion); }
    for (const id in NET.peers) { const P = NET.peers[id], W = P.vis, q = W && P.st && P.st.s === 3 && !P.st.ap && !P.st.bu && OB[P.st.ob] ? P.st.ob : 0; if (P.arma && P.arma.k !== q) { scene.remove(P.arma); P.arma = null; } if (q) { P.arma ||= nueva(q); enMano(P.arma, W.h, W.inn.quaternion); if (P.st.hid) P.arma.visible = false; } }
    for (const m of PAR) if (!NET.peers[m.id]) { scene.remove(m.m); PAR.delete(m); } for (const id in NET.peers) { const P = NET.peers[id]; if (P.arma && ![...PAR].some(m => m.m === P.arma)) PAR.add({ id, m: P.arma }); }
  }
  const PAR = new Set();

  // =====================================================================================
  //  LO QUE SE HACE CON QUIEN TIENES DELANTE: pegar, dar un puñetazo, curar o detener (TR.blanco pregunta aquí)
  // =====================================================================================
  const enSuelo = o => o.id ? (NET.peers[o.id].st.vd ?? 100) < 60 : (o.f || o.g).ko > 0;
  const fuera = o => o.c || o.k ? false : rol() !== 'soc' && !o.id && (o.f || o.g).ko > 0 || (o.f || {}).kk > 0 && !(o.f.ko > 0);
  function verbo(b) {
    if (!b) return null; if (b.ctl) return b; const pg = kind() ? 'PEGAR' : 'PUÑETAZO'; b.q = pg; if (b.c || b.k || b.f && b.f.cop) return b; const e = b.f || b.g; if (rol() === 'soc' && enSuelo(b)) b.q = 'CURAR'; else if (rol() === 'poli' && !(b.id && esPoli(b.id)) && !((b.id ? V.solto[b.id] || 0 : e.pre || 0) > GAME.t)) b.q = 'DETENER'; return b;
  }
  function conCoche(ve) { if (rol() !== 'poli') return; for (const id in NET.peers) { if (esPoli(id)) continue; const P = NET.peers[id], s = P.st; if (s && s.p && s.s === 3 && s.j && s.j[14] && s.j[10] > 0.5 && Math.abs(s.j[8]) < 2.5 && performance.now() - P.seen < 4000 && dR(s.x, s.z) < 3.2) ve(R.x + (s.x - R.x) * 0.4, R.z + (s.z - R.z) * 0.4, { id }); } }
  function actua(b, ya) {   // un toque detiene o cura; dos o más seguidos, a pegar: por eso espera un momento
    if (b.ctl) { CTL.manda(b); return; } if (!ya && (b.q === 'DETENER' || b.q === 'CURAR' && b.id)) { if (!(V.pel > GAME.t) && !V.esp) V.esp = { b, t: 0.36 }; return; }
    if (b.q === 'DETENER') detiene(b); else if (b.q === 'CURAR') { V.cu = { b, t: 0 }; WK.press = true; } else TR.colleja(b);
  }
  const NOM = k => OB[k] ? OB[k].g : 'PUÑETAZO', dn = k => OB[k] ? OB[k].d : 12;
  function toque() {   // un toque en el botón grande o en el círculo de mirar: dos o más seguidos, a pegar
    const t = performance.now(), d = t - (V.tl || 0); V.tl = t; if (!GAME.running || WK.ph !== 'free' && WK.ph !== 'nado' || R.state !== 'walk' || PL.on || WK.near || WK.item || V.cu || WK.col && (WK.col.ctl || WK.col.q === 'CURAR' && !WK.col.id)) { V.tl = 0; return; } if (d < 480) { V.pgq = 1; V.esp = null; V.pel = GAME.t + 1.2; }
  }
  function golpe(b, k, a, mio) {   // la mano ha llegado (también las de los demás de la sala)
    const e = b.f || b.g; if (!e) return; e.vi = (e.vi ?? 100) - dn(k); if (e.vi <= 0) { tumba(e, a, k ? 4 : 2); if (mio) say('¡' + NOM(k) + '!<small>al suelo · ahora vienen los socorristas</small>', 'fall', 2); } else if (e.vi < 50) pide(e);
  }
  function detiene(b) {
    const a = Math.atan2(b.z - R.z, b.x - R.x); R.h += angDiff(R.h, a); WK.sp = 0; sfxBurst(0.05, 5200, 2400, 0.2); setTimeout(() => sfxBurst(0.05, 4600, 2000, 0.2), 140);
    if (b.id) { V.solto[b.id] = GAME.t + 25; TR.manda('d', b.id); R.score += 200; say('DETIENES A ' + SH.nom(b.id).toUpperCase() + '<small>+200</small>', 'clean', 2.2); return; }
    const e = b.f || b.g; e.pre = GAME.t + 75; e.lt = 0; if (b.f) { b.f.man = 5; b.f.go = b.f.pro = 0; } else TR.apunta(e); TR.habla(e, ['¡Vale, vale, agente!', '¡Que yo no he sido!', '¡No dispare la multa!', '¡Si solo tomaba el sol!'], 3.4); R.score += 100; say('DETENIDO<small>multa puesta · +100</small>', 'clean', 2);
  }
  const esPoli = id => !!(NET.peers[id] && RPOLIS[NET.peers[id].ch]);   // a un compañero no se le detiene
  function detenido(id) {   // te detiene otro que juega de policía
    if (rol() === 'poli' || V.pr || V.prT > 0 || V.m > 0 || R.state !== 'walk' || CTL.preso) return; const en = ['drive', 'sit', 'off'].includes(WK.ph) && !CAR.K.ski; if (!en && WK.ph !== 'free') return;
    if (en) { CAR.v = 0; CAR.gas = 0; CAR.st = 0; if (WK.ph !== 'drive') CAR.seat = Math.max(CAR.seat, 0.01); CAR.p0 = [-1, 1].map(s => copDoor(CAR, s)).find(q => canWalk(...q)) || copDoor(CAR, -1); } else CAR.seat = 0;
    V.tor = V.cu = null; V.cae = V.ag = 0; V.pr = true; CTL.preso = { cops: [], imm: 0, free: false, fin: 'TE SUELTAN<small>pórtate bien</small>' }; WK.mix = 1; WK.press = true; setPh('arrest'); sfxThump(80, 0.4, 0.25); say('¡TE DETIENE ' + SH.nom(id).toUpperCase() + '!', 'fall', 3.2);
  }
  function curando(dt) {
    const U = V.cu, b = U.b; U.t += dt; WK.cr = 0.66 * ease(U.t / 0.4) * (1 - ease((U.t - 2) / 0.5)); const p = b.id ? NET.peers[b.id] && [NET.peers[b.id].st.x, NET.peers[b.id].st.z] : lug(b.f || b.g); if (!p) { V.cu = null; return; } R.h += clamp(angDiff(R.h, Math.atan2(p[1] - R.z, p[0] - R.x)), -6 * dt, 6 * dt);
    if (U.t > 2 && !U.ya) { U.ya = 1; if (b.id) TR.manda('s', b.id); else { levanta(b.f || b.g); TR.manda('h', r2(p[0]), r2(p[1])); } R.score += 200; sfxBurst(0.12, 2400, 1800, 0.12); say('¡CURADO!<small>+200</small>', 'clean', 2); } if (U.t > 2.5) V.cu = null;
  }
  const busca = (x, z) => [...TR.CUERPO, ...TR.ECH, ...PEL.VIVO].find(f => f && (f.w || f.est) && Math.hypot(f.x - x, f.z - z) < 3) || GENTE.find(g => Math.abs(g.o.x - x) < 0.2 && Math.abs(g.o.z - z) < 0.2);
  function oye(id, k, a, b, c) {   // avisos de los demás
    if (k === 'a') { const e = busca(a, b); if (e) { if (e.o) TR.recibeG(e, c); tumba(e, c, 6); } } else if (k === 'h') { const e = busca(a, b); if (e) levanta(e); }
    else if (k === 'd' && a === NET.id) { if (esPoli(id) && GUARDIA.alcanza(id, 'd', 12, 1)) detenido(id); } else if (k === 's' && a === NET.id && V.m <= 0 && GUARDIA.alcanza(id, 's', 12, 1)) { V.v = 100; V.cae = 0; say('TE HA CURADO ' + SH.nom(id).toUpperCase(), 'clean', 2.2); }
  }
  function mePegan(id, k, a) { dano(dn(k), a); if (R.state === 'ride' || R.state === 'air') fall('¡AL AGUA!'); if (k && V.v > 0) cae(OB[k].d > 40 ? 1.1 : 0, a, 2); say('¡' + NOM(k) + ' DE ' + SH.nom(id).toUpperCase() + '!<small>−' + dn(k) + ' de vida</small>', 'fall', 2); }

  // =====================================================================================
  //  LOS SOCORRISTAS QUE ACUDEN: uno por playa. Sale corriendo del puesto más cercano, se agacha, lo cura y se vuelve
  // =====================================================================================
  const MED = [{ w: { top: PS_ROSA, bot: PS_MAR, face: 'pol4', src: 'kai', gorra: 0xff4f7d, sz: [1, 1] } }, { w: { top: SOC_LIMA, bot: SOC_NEG, face: 'pol2', src: 'leo', hair: [0.05, 0.03, 0.018], sz: [1.01, 1.02] } }]; for (const m of MED) Object.assign(m, { f: null, st: null, L: [], t: 0, p: { x: 0, z: 0, h: 0, sp: 0, stuck: 0 } });
  // tres más de refuerzo por playa: si hay varios en el suelo, o cae el que venía, sale otro corriendo a por ellos
  for (const [i, face, src, hair] of [[0, 'nico', 'leo', [0.2, 0.11, 0.05]], [1, 'pol3', 'kai', [0.03, 0.022, 0.018]], [0, 'pol1', 'kai', [0.1, 0.06, 0.03]], [1, 'pol4', 'leo', [0.3, 0.2, 0.1]], [0, 'pol2', 'kai', [0.02, 0.015, 0.012]], [1, 'nico', 'kai', [0.14, 0.08, 0.04]]]) MED.push({ w: { top: MED[i].w.top, bot: MED[i].w.bot, face, src, hair, sz: [1, 1] } });
  MED.forEach((m, i) => { m.pl = i % 2; if (m.p === undefined) Object.assign(m, { f: null, st: null, L: [], t: 0, p: { x: 0, z: 0, h: 0, sp: 0, stuck: 0 } }); });
  const caido = M => M.f && M.st && (M.f.ko > 0 || M.f.kk > 0), quien = (e, x) => MED.filter(M => M.pl === (x < 100 ? 0 : 1) && M.f !== e && !caido(M)).sort((a, b) => a.L.length - b.L.length || (b.st ? 1 : 0) - (a.st ? 1 : 0))[0];
  const medPose = (f, h, t) => { if (f.cr > 0.1) delante(clamp(f.cr / 0.5, 0, 1), 0.42, 0.52, t); };
  function pide(e) {
    const [x, z] = lug(e), [d] = cercano(x, z); if (d > 460) { if (e.ko > 0) e.ko = Math.min(e.ko, 10); return; } if (MED.some(m => m.L.some(j => j.e === e))) return; const M = quien(e, x); if (!M) return; M.L.push({ e, w: rol() === 'soc' && e !== V ? 12 : 1.2 });
  }
  const vale = e => e === V ? V.v < 60 && V.m <= 0 && WK.ph === 'free' && R.state === 'walk' : (e.o || e.w || e.est || e.ps || e.oc || e.med) && (e.ko > 0 || (e.vi ?? 100) < 50);
  function medicos(dt, t) {
    if (V.v < 45 && V.m <= 0 && WK.ph === 'free' && R.state === 'walk' && groundH(R.x, R.z) > 0) pide(V);
    for (const M of MED) if (M.L.length && caido(M)) { const L = M.L; M.L = []; for (const j of L) pide(j.e); }   // si cae él, sus heridos pasan a los demás
    for (const M of MED) {
      M.L = M.L.filter(j => vale(j.e)); const j = M.L[0]; M.t += dt; if (!M.st && !j) continue; if (j) j.w -= dt;
      if (!M.st) {
        if (j.w > 0) continue; if (!M.f) { M.f = psBuild({ k: 'bot', ...M.w, pose: medPose }); if (!M.f) continue; M.f.med = 1; limpia(M.f); } const [x, z] = lug(j.e), [d, q] = cercano(x, z), k = Math.min(1, 38 / Math.max(d, 1)), de = MED.indexOf(M) >> 1, s = nearestSpot(x + (q[0] - x) * k + (de % 2 ? 1 : -1) * (de + 1 >> 1) * 1.7, z + (q[1] - z) * k + de * 0.8, polWalk, 60, 0.7) || q; Object.assign(M.p, { x: s[0], z: s[1], h: Math.atan2(z - s[1], x - s[0]), sp: 0, stuck: 0 }); M.o = s; M.st = 'ven'; M.t = 0; M.f.cr = 0; psSay(M.f, j.e.med ? sel(['¡Han atropellado a un compañero!', '¡Aguanta, compañero!', '¡Refuerzos, vamos!']) : '¡Voy, voy!', 2.4);
      }
      if (PEL.med(M, dt, t)) continue; const p = M.p, f = M.f; if (j && M.st === 'va') { M.st = 'ven'; M.t = 0; }
      if (M.st === 'ven') { if (!j) { M.st = 'va'; M.t = 0; } else { const [x, z] = lug(j.e), d = Math.hypot(x - p.x, z - p.z); if (d < 1.05) { M.st = 'cura'; M.t = 0; psSay(f, j.e === V ? 'Quieto, que te miro eso' : sel(['A ver, déjame ver', 'Tranquilo, ya estoy aquí', 'Esto no es nada']), 2.6); } else { copGo(p, x, z, 4.9, dt); if (p.stuck > 3 || M.t > 26) { [p.x, p.z] = [x + 0.8, z + 0.3]; p.stuck = 0; } } } }
      else if (M.st === 'cura') {
        if (!j) { M.st = 'va'; M.t = 0; } else { const [x, z] = lug(j.e); p.sp = lerp(p.sp, 0, clamp(dt * 8, 0, 1)); p.h += clamp(angDiff(p.h, Math.atan2(z - p.z, x - p.x)), -5 * dt, 5 * dt); if (Math.hypot(x - p.x, z - p.z) > 2.4) { M.st = 'ven'; M.t = 0; } else if (M.t > 3.2) { if (j.e === V) { V.v = 100; say('CURADO<small>los socorristas te han dejado como nuevo</small>', 'clean', 2.4); } else if (j.e.ko > 0) levanta(j.e); else j.e.vi = 100; M.L.shift(); psSay(f, sel(['¡Listo! Con cuidado, ¿eh?', 'Ya está. ¡Bebe agua!', 'Como nuevo']), 2.6); M.st = M.L.length ? 'ven' : 'va'; M.t = 0; } }
      } else if (M.st === 'va') { if (M.t > 0.9 && (copGo(p, M.o[0], M.o[1], 1.9, dt) || M.t > 30) || Math.hypot(camera.position.x - p.x, camera.position.z - p.z) > 110) { M.st = null; f.inn.visible = false; if (f.label) f.label.visible = false; continue; } }
      Object.assign(f, { x: p.x, z: p.z, a: p.h, sp: p.sp }); f.cr = lerp(f.cr || 0, M.st === 'cura' && M.t < 2.9 ? !j || j.e === V && V.k < 0.3 ? 0.12 : 0.66 : 0, clamp(dt * 5, 0, 1)); f.inn.visible = Math.hypot(camera.position.x - p.x, camera.position.z - p.z) < 300; if (f.inn.visible) psPose(f, dt, t); TR.rotulo(f, f.x, f.inn.position.y + 2.1, f.z, dt);
    }
  }

  // =====================================================================================
  //  CADA FOTOGRAMA
  // =====================================================================================
  function tick(dt, t) {
    V.inm = Math.max(0, V.inm - dt); V.prT = Math.max(0, V.prT - dt); V.fx = Math.max(0, V.fx - dt * 1.6); if (V.pr && WK.ph !== 'arrest') { V.pr = false; V.prT = 20; CTL.preso = null; }
    if (!GAME.running) { V.m = V.cae = V.k = 0; } if (V.m > 0) { V.m -= dt; if (inCar()) { CAR.v = 0; CAR.gas = 0; } if (V.m <= 0) renace(); } else if (V.cae > 0) V.cae -= dt; V.k = clamp(V.k + (V.cae > 0 ? 3.4 : -1.3) * dt, 0, 1);
    if (GAME.running && R.state === 'walk' && V.v < 100 && V.m <= 0) { if (POSTAS.some(p => dR(...p) < 8)) V.v = Math.min(100, V.v + 12 * dt); }
    coches(dt); fijos(dt); objetos(dt); medicos(dt, t);
    for (const c of PV.flat()) if (c.z < 3000 && !c.who && !(CAR === c && inCar()) && dR(c.x, c.z) > 220 && SH.solo(c.x, c.z, 200)) { if (rol() !== 'poli' || +delPuerto() !== c.pto) guarda(c); else if (Math.hypot(c.x - c.casa0.x, c.z - c.casa0.z) > 1) aCasa(c); else continue; c.n = (c.n || 0) + 1; }
    if (V.serv && GAME.running) servicio(dt); if (V.esp) { V.esp.t -= dt; const { b, t: q } = V.esp, e = b.f || b.g; if (WK.ph !== 'free' || !GAME.running) V.esp = null; else if (q <= 0) { V.esp = null; const s = b.id && NET.peers[b.id] ? NET.peers[b.id].st : null; if (b.id ? s && dR(s.x, s.z) < 4 : dR(...lug(e)) < 3) actua(b, true); } }
    if (V.pgq && (WK.ph === 'free' || WK.ph === 'nado') && !(WK.sl > 0)) { V.pgq = 0; TR.pega(); }
    barra();
  }
  function show(dt, t) { armas(); for (const c of PV.flat()) c.m.lamp.emissiveIntensity = c.who || CAR === c && inCar() ? Math.sin(t * (V.sir ? 17 : 8)) > 0 ? 3 : 0.2 : 0.15; for (const c of PV) if (c[0].m.doors) { const k = c[0], ab = CAR === k && (WK.ph === 'sit' && k.seat < 0.75 || WK.ph === 'off'); k.m.doors.forEach((o, i) => { const s = i ? 1 : -1; o.rotation.y = lerp(o.rotation.y, ab && s === k.side ? -s * 1.15 : 0, clamp(dt * 8, 0, 1)); }); } }
  const patrulla = () => WK.ph === 'drive' && !!(CAR.papel || CAR.cac === 'poli' || rol() === 'poli' && (CAR.pol || CAR.ctl));
  // ---- la barra de vida, los objetos y la sirena
  let ant = ''; function barra() {
    const on = R.state === 'walk', q = [on, Math.round(V.v), V.inv.length, patrulla(), V.sir, V.fx > 0].join(); if (q === ant) return; ant = q; el('vid').style.display = on ? 'flex' : 'none'; const b = el('vidB'); b.style.width = V.v + '%'; b.style.background = V.v > 60 ? '#7bd84a' : V.v > 30 ? '#ffb52e' : '#ff4a3d'; el('vid').classList.toggle('golpe', V.fx > 0); el('bObj').hidden = !V.inv.length; el('bSir').hidden = !patrulla(); if (!patrulla()) V.sir = false; el('bSir').classList.toggle('on', V.sir); if (!on) el('objs').hidden = true;
  }
  function caja() { ICO.pon(el('bObj'), 'backpack', V.mano ? OB[V.mano].n.toLowerCase() : String(V.inv.length)); el('objs').innerHTML = '<b>OBJETOS</b>' + V.inv.map(k => `<button data-k="${k}" class="${k === V.mano ? 'on' : ''}">${OB[k].n}</button>`).join('') + `<button data-k="0" class="${V.mano ? '' : 'on'}">SIN NADA</button>`; ant = ''; }
  const toca = (id, f) => el(id).addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); f(e); }); toca('bObj', () => { caja(); el('objs').hidden = !el('objs').hidden; }); toca('bSir', () => { V.sir = !V.sir; ant = ''; }); toca('objs', e => { const b = e.target.closest('button'); if (!b) return; V.mano = +b.dataset.k; caja(); el('objs').hidden = true; });
  addEventListener('keydown', e => { if (e.repeat || !window.__game || !GAME.running || /INPUT|TEXTAREA/.test(document.activeElement?.tagName || '')) return; if (e.code === 'Enter') toque(); if (e.code === 'KeyX' && V.inv.length) { const L = [0, ...V.inv]; V.mano = L[(L.indexOf(V.mano) + 1) % L.length]; caja(); } if (e.code === 'KeyU' && patrulla()) { V.sir = !V.sir; ant = ''; } });
  // ---- en el menú: de dónde sales. Si a media partida eliges policía o socorrista (o cambias el sitio), se sale de nuevo
  let ab = null; const abre = () => { ab = [rol(), delPuerto(), V.sal]; }, nuevo = () => !!ab && !!rol() && (rol() !== ab[0] || delPuerto() !== ab[1] || V.sal !== ab[2]);
  function menu() { if (typeof goTxt === 'function' && ab) goTxt(); const r = rol(), d = el('salida'); d.hidden = r !== 'soc'; if (!r) return; const t = ['Torre', 'Posta']; d.querySelectorAll('button').forEach((b, i) => { b.textContent = t[i]; b.classList.toggle('sel', i === (V.sal ? 1 : 0)); }); el('riderSub').hidden = false; el('riderSub').textContent = r === 'poli' ? 'Policía de ' + (delPuerto() ? 'Puerto City' : 'Canet City') : 'Socorrista de ' + (delPuerto() ? 'Puerto City' : 'Canet City'); }
  el('salida').querySelectorAll('button').forEach((b, i) => b.onclick = () => { V.sal = i; try { localStorage.setItem('kite-sal', i); } catch (e) {} menu(); });
  const sir = () => V.sir && patrulla() ? { cars: [CAR] } : null, puede = c => !c.papel && (!c.cac || !!window.__CAC && CACOS.mio(c));
  return { V, OB, abre, nuevo, PV, MED, rol, sale, torre, dano, cae, quieto, manos, pose, npc, limpia, tumba, levanta, verbo, fuera, conCoche, actua, golpe, toque, mePegan, oye, coge, empuna, tick, show, menu, sir, puede, NOM, caja, renace, puestos, sitios: () => SIT, get k() { return V.k; }, kind, vista: () => Math.round(V.v) };
})();
window.__VID = VID;
