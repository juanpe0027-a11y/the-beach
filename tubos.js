'use strict';
// =====================================================================================
//  LOS DOS SOCORRISTAS DE LA MOTO ROJA: entran por debajo del Pantalán desde la punta, se comen un pilar, salen los dos por el aire,
//  se parten de risa, vuelven a la moto y se van. La primera vez al acercarte y luego cada 5 minutos por el reloj, así los amigos lo ven a la vez.
//  Son inventados, sin camiseta y con chaleco rojo. La moto: blanca y roja, asiento negro y camilla negra y amarilla. No se avisa ni sale en el mapa.
//  Todo va en medidas del Pantalán: u a lo largo y v a lo ancho (pw, en pantalan.js).
//  S.f: 0 nadie · 1 vienen · 2 por el aire · 3 riéndose en el agua · 4 nadan a la moto · 5 suben · 6 se van
// =====================================================================================
const TUBOS = (() => {
  const CADA = 300, PILAR = [1097, -4], G = 9.8;
  const S = { f: 0, t: 0, s: 0, vez: -1, n: 0, M: null, L: [], dt: 0 };
  const P2 = (u, v) => { const [x, z] = pw(u, v); return V3(x, 0, z); };
  const curva = L => new T.CatmullRomCurve3(L.map(q => P2(...q)), false, 'centripetal');
  const VAN = curva([[1335, -96], [1270, -58], [1215, -24], [1165, -1], [1136, 3.2], [1118, 0.6], [1099.15, -3.52]]);
  const SALE = curva([[1102.4, -2.9], [1108.5, -0.9], [1120, 1], [1150, -2.5], [1195, -17], [1250, -50], [1335, -110]]);
  const LARGO = VAN.getLength(), LSALE = SALE.getLength(), rumbo = (c, k) => { const d = c.getTangentAt(k); return Math.atan2(d.z, d.x); };
  const H0 = rumbo(VAN, 1), H1 = rumbo(SALE, 0), GIRO = angDiff(H0, H1), CAEN = [P2(1091.6, -0.6), P2(1098.2, 1.9)];
  const v0 = V3(), v1 = V3(), q0 = new T.Quaternion(), q1 = new T.Quaternion(), EZ = V3(0, 0, 1);
  const DICE = [['¡JAJAJA!', '¡El pilar ese no estaba ayer!'], ['¡JAJAJA!', '¡Que te he dicho a la derecha!'], ['¡JAJAJA!', '¡Pero si lo has visto venir!'], ['¡JAJAJA!', '¡Otra vez el mismo pilar!']];

  // ---- la moto: la de siempre con otros colores, sus franjas rojas en el capó y la camilla grande de tubo amarillo
  function camilla(mat) {
    const NE = 0x1b1c1f, AM = 0xf2c414, tubo = (p, r, n = 40, c = false) => new T.TubeGeometry(new T.CatmullRomCurve3(p.map(q => V3(...q)), c, 'catmullrom', 0.35), n, r, 9, c), P = [];
    P.push([new T.BoxGeometry(1.72, 0.07, 1.12), NE, [-1.06, -0.3, 0]]);
    for (let i = -4; i < 5; i++) P.push([new T.BoxGeometry(1.6, 0.016, 0.03), 0x34363b, [-1.06, -0.258, i * 0.115]]);
    P.push([tubo([[-0.22, -0.28, 0.56], [-1.0, -0.29, 0.62], [-1.82, -0.29, 0.58], [-1.96, -0.29, 0.44], [-1.97, -0.29, 0], [-1.96, -0.29, -0.44], [-1.82, -0.29, -0.58], [-1.0, -0.29, -0.62], [-0.22, -0.28, -0.56]], 0.095, 70), AM]);
    for (const s of [-1, 1]) {
      const L = []; for (let i = 0; i <= 8; i++) L.push([-0.25 - i * 0.2, i % 2 ? -0.03 : -0.19, s * (0.56 + (i % 2 ? 0.03 : 0))]);   // las asas, de goma, en ondas
      P.push([tubo(L, 0.026, 90), AM], [tubo([[0, 0, s * 0.12], [-0.12, -0.16, s * 0.24], [-0.26, -0.27, s * 0.4]], 0.02, 12), 0xb9bec2]);
    }
    P.push([new T.CylinderGeometry(0.13, 0.13, 0.46, 16), 0xb9ee1c, [-0.62, -0.13, 0.12], [0, 0.5, Math.PI / 2]], [new T.CylinderGeometry(0.132, 0.132, 0.03, 16), 0x3c4046, [-0.62, -0.13, 0.12], [0, 0.5, Math.PI / 2]]);   // la bolsa estanca
    const m = new T.Mesh(mergeParts(P), mat); m.castShadow = m.receiveShadow = true; return m;
  }
  function moto() {
    const b = MOTOS[0].m, [a, n] = b.g.children, RO = 0xd41f26, BL = 0xf4f5f3, g = new T.Group(), pon = (geo, mat) => { const o = new T.Mesh(geo, mat); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    pon(recolor(a.geometry, [[0xd2ea1c, BL], [0xf0f3f2, BL]]), a.material);
    pon(recolor(n.geometry, [[0xd2ea1c, RO], [0x5fcf2e, 0x17181b], [0x15171a, RO, (x, y, z) => y > 1.07 && x > -0.3 && Math.abs(z) < 0.27]]), n.material);
    // la uve roja del capó, pegada a su curva
    const CAP = [[0.4, 0.27, 0.36, 0.953], [0.6, 0.33, 0.48, 0.97], [0.9, 0.34, 0.54, 0.91], [1.25, 0.25, 0.59, 0.82], [1.46, 0.13, 0.62, 0.755]], en = ([x, b, y0, y1], k) => { const c = Math.cos(k), s = Math.sin(k); return [Math.sign(c) * Math.pow(Math.abs(c), 0.7) * (b + 0.008), y0 + (y1 - y0 + 0.008) * Math.pow(s, 0.7)]; };
    const uve = [-1, 1].map(s => [MOTO_T.loft(CAP.map((q, i) => { const k0 = lerp(0.62, 1.05, i / 4), k1 = k0 + 0.34; return [q[0], [0, 0.25, 0.5, 0.75, 1].map(e => en(q, lerp(k0, k1, e))).map(([z, y]) => [s * z, y])]; })), RO]);
    pon(mergeParts(uve), a.material);
    const swm = new T.Mesh(b.swm.geometry, n.material); swm.position.copy(b.swm.position); swm.castShadow = true; g.add(swm);
    const sled = camilla(n.material); sled.position.copy(b.sled.position); g.add(sled); scene.add(g); return { g, wheels: [], swm, sled, quad: true };
  }

  // ---- ellos: el cuerpo de los rescates, en bañador, con el chaleco puesto encima de la piel
  function chaleco(h, body) {
    const W = n => h.b[n].getWorldPosition(V3()), N = W('Neck'), HP = W('Hips'), H = (N.y - HP.y) * 0.62, RO = 0xd3222a, NE = 0x17181b, P = [];
    P.push([new T.CylinderGeometry(0.172, 0.166, H * 0.82, 30, 4, true), RO, [0, -H * 0.06, 0], [0, 0, 0], [1.13, 1, 1]], [new T.CylinderGeometry(0.15, 0.172, H * 0.2, 30, 1, true), RO, [0, H * 0.45, 0], [0, 0, 0], [1.13, 1, 1]]);
    for (const y of [-H * 0.3, H * 0.02]) P.push([new T.CylinderGeometry(0.1735, 0.1735, 0.026, 30, 1, true), NE, [0, y, 0], [0, 0, 0], [1.135, 1, 1.01]], [new T.BoxGeometry(0.05, 0.034, 0.014), 0x2b2d31, [0, y, 0.176]]);
    P.push([new T.BoxGeometry(0.008, H * 0.78, 0.006), NE, [0, -H * 0.05, 0.171]]);
    for (const s of [-1, 1]) P.push([new T.TorusGeometry(0.135, 0.026, 8, 18, Math.PI), RO, [s * 0.105, H * 0.46, 0], [0, Math.PI / 2, 0], [1, 0.42, 1.5]]);
    const g = new T.Mesh(mergeParts(P), MAT(0xffffff, 0.75, 0, { vertexColors: true, side: T.DoubleSide })); g.castShadow = true;
    const t = new T.Mesh(new T.CylinderGeometry(0.175, 0.175, 0.075, 14, 1, true, Math.PI - 0.55, 1.1), MAT(0xffffff, 0.6, 0, { transparent: true, polygonOffset: true, polygonOffsetFactor: -3, map: canvasTex(256, 64, (c, w, q) => { c.clearRect(0, 0, w, q); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '900 46px Arial'; c.fillText('SOCORRISTA', w / 2, 48, 244); }) }));
    t.scale.set(1.13, 1, 1); t.position.y = H * 0.2; const o = new T.Group(); o.add(g, t); o.position.set(N.x, lerp(HP.y, N.y, 0.6), N.z + 0.006); body.add(o); body.updateMatrixWorld(true); h.b.Spine2.attach(o);
  }
  function monta() {
    if (S.M) return true; if (!BANISTA || !BANISTA.torso) return false;
    const L = [0, 4].map(cap => { const h = banBuild(cap); if (!h) return null; const inn = new T.Group(), body = new T.Group(); inn.add(body); body.add(h.root); scene.add(inn); inn.updateMatrixWorld(true); chaleco(h, body); body.rotation.y = Math.PI / 2; inn.visible = false; return { h, inn, x: 0, z: 0, a: 0, sp: 0, th: 0, label: null, lt: 0 }; });
    if (!L[0] || !L[1]) return false; S.L = L; S.M = mkCar({ x: 0, z: 0, h: 0 }, MOTO_K); Object.assign(S.M, { m: moto(), npc: 2, fold: 0, vy: 0, lean: 0 }); S.M.m.g.visible = false; return true;
  }
  const ve = v => { S.M.m.g.visible = v; for (const f of S.L) { f.inn.visible = v; if (!v && f.label) { scene.remove(f.label); f.label = null; } } };
  const fase = n => { S.f = n; S.t = 0; };
  const cerca = d => Math.hypot(S.M.x - camera.position.x, S.M.z - camera.position.z) < d;
  const chof = (x, z, k) => { if (Math.hypot(x - camera.position.x, z - camera.position.z) > 110) return; sfxSplash(k); for (let i = 0; i < 50 * k; i++) { const a = Math.random() * TAU, r = Math.random() * 2 * k; emit(x + Math.cos(a) * 0.3, 0.1, z + Math.sin(a) * 0.3, Math.cos(a) * r, 2 + Math.random() * 4 * k, Math.sin(a) * r, 0.28, 0.9); } };
  function empieza() { if (!monta()) return; S.n++; S.s = 0; S.fr = DICE[(S.n - 1) % DICE.length]; Object.assign(S.M, { v: 15, st: 0, pit: 0, lean: 0 }); const p = VAN.getPointAt(0); S.M.x = p.x; S.M.z = p.z; S.M.h = S.M.vh = rumbo(VAN, 0); settleMoto(-1, S.M); for (const f of S.L) { f.ok = 0; f.mk = 1; f.th = 0.4; } fase(1); ve(true); }

  // ---- por dónde va la moto
  function sigue(c, L, dt) {   // por su curva, inclinándose en los giros; true al llegar
    const M = S.M; S.s = Math.min(L, S.s + M.v * dt); const k = S.s / L, p = c.getPointAt(k), h = rumbo(c, k), w = clamp(angDiff(M.h, h) / Math.max(dt, 0.004), -1.6, 1.6); M.x = p.x; M.z = p.z; M.h = M.vh = h;
    M.st = lerp(M.st, clamp(w * 0.35, -0.45, 0.45), clamp(dt * 6, 0, 1)); M.lean = lerp(M.lean, M.st * 0.7 * smooth(2, 10, M.v), clamp(dt * 4, 0, 1)); svEspuma(M, dt); return S.s >= L;
  }
  function mueve(dt) {
    const M = S.M, L = S.L; S.t += dt;
    if (S.f === 1) { M.v = lerp(M.v, 14, clamp(dt, 0, 1)); if (sigue(VAN, LARGO, dt)) choca(); }
    else if (S.f === 2) {   // la moto rebota dando la vuelta y ellos vuelan
      const q = 1 - Math.pow(1 - clamp(S.t / 1.7, 0, 1), 3), a = VAN.getPointAt(1), b = SALE.getPointAt(0); M.x = lerp(a.x, b.x, q); M.z = lerp(a.z, b.z, q); M.h = M.vh = H0 + GIRO * q; M.v = 0; M.pit = 0.42 * Math.sin(Math.min(Math.PI, S.t * 5)) * Math.exp(-S.t * 1.4); M.lean = 0.35 * Math.sin(S.t * 6) * Math.exp(-S.t * 1.8); M.st *= Math.exp(-3 * dt);
      L.forEach((f, i) => { const T0 = f.tv; if (!f.plof && S.t >= T0) { f.plof = 1; chof(f.x, f.z, 1); } }); if (S.t > 2.6) { L.forEach((f, i) => { f.th = 0.4; f.sp = 0; psSay(f, S.fr[i], 3.6); }); fase(3); }
    } else if (S.f === 3) { M.pit = M.lean = 0; L.forEach((f, i) => { const o = L[1 - i]; f.a += clamp(angDiff(f.a, Math.atan2(o.z - f.z, o.x - f.x)), -3 * dt, 3 * dt); f.sp = 0; }); if (S.t > 3.4 && !S.dos) { S.dos = 1; psSay(L[0], '¡JAJAJA! ¡Anda, sube!', 2.2); } if (S.t > 5.6) { S.dos = 0; fase(4); } }
    else if (S.f === 4 || S.f === 5) {
      const c = Math.cos(M.h), s = Math.sin(M.h); let ya = 0;
      L.forEach((f, i) => {
        if (f.ok) { f.mk = Math.min(1, f.mk + dt / 1.3); if (f.mk >= 1) ya++; return; } const b = i ? -1.15 : 1.15, a = i ? -0.7 : -0.1, x = M.x + c * a - s * b, z = M.z + s * a + c * b, dx = x - f.x, dz = z - f.z, d = Math.hypot(dx, dz), v = Math.min(2.6, 0.4 + d * 1.5);
        f.sp = lerp(f.sp, v, clamp(dt * 3, 0, 1)); f.a += clamp(angDiff(f.a, Math.atan2(dz, dx)), -4 * dt, 4 * dt); const q = Math.min(d, f.sp * dt); if (d > 1e-3) { f.x += dx / d * q; f.z += dz / d * q; }
        if (d < 0.3 && (!i || L[0].mk > 0.6 && L[0].ok)) { f.ok = 1; f.mk = 0; f.sp = 0; if (cerca(70)) sfxSplash(0.3); } else if (d < 0.3) f.sp = 0;
      });
      if (ya === 2 || S.t > 25) { for (const f of L) { f.ok = 1; f.mk = 1; } S.s = 0; M.v = 0; psSay(L[1], '¡Hasta luego!', 2.6); fase(6); }
    } else if (S.f === 6) { M.v = lerp(M.v, 16, clamp(dt * (S.t < 2 ? 0.35 : 0.7), 0, 1)); if (sigue(SALE, LSALE, dt)) { fase(0); ve(false); } }
  }
  function choca() {
    const M = S.M, L = S.L; M.v = 0; if (cerca(120)) { sfxThump(55, 0.8, 0.35); sfxBurst(0.3, 500, 120, 0.3); } chof(M.x + Math.cos(H0) * 1.6, M.z + Math.sin(H0) * 1.6, 0.9);
    L.forEach((f, i) => { asiento(f, i); f.p0 = v0.clone(); f.q0 = q0.clone(); f.p1 = CAEN[i]; f.plof = 0; f.tv = i ? 1.15 : 1.3; f.ok = 0; f.vy = (0 - 0.6 - f.p0.y + G / 2 * f.tv * f.tv) / f.tv; f.a = H0; }); fase(2);
  }
  function asiento(f, i) { const M = S.M; v0.set(M.K.seat[0] - (i ? 0.52 : 0), M.K.seat[1] + (i ? 0.05 : 0), 0).applyQuaternion(M.m.g.quaternion).add(M.m.g.position); q0.copy(M.m.g.quaternion); }

  // ---- posturas
  function pSentado(f, i, t) {   // el de delante, al manillar; el otro, agarrado a él, y al irse dice adiós con la mano
    poseSeat(S.M.st, t, true, S.M); if (!i) return; for (const [A, E, s] of [[J.aF, J.eF, 1], [J.aB, J.eB, -1]]) { A.set(s * 0.17, 1.14, 0.44); E.set(s * 0.36, 1.2, 0.2); }
    if (S.f === 6 && S.t > 1 && S.t < 5) { const k = smooth(1, 1.5, S.t) * smooth(5, 4.4, S.t); J.aF.lerp(v1.set(0.42 + 0.14 * Math.sin(t * 9), 1.98, 0.04), k); J.eF.lerp(v1.set(0.36, 1.68, 0.03), k); }
    J.gF = J.gB = 0.5;
  }
  function vuela(f, i, t) {   // dando vueltas, con brazos y piernas abiertos
    const u = Math.min(S.t, f.tv), k = u / f.tv, I = f.inn, up = 0.95; f.x = lerp(f.p0.x, f.p1.x, k); f.z = lerp(f.p0.z, f.p1.z, k); const y = S.t < f.tv ? f.p0.y + f.vy * u - G / 2 * u * u : lerp(-0.6, -1.42, smooth(0, 1, S.t - f.tv)) - 1.1 * Math.sin(Math.PI * clamp((S.t - f.tv) / 1.1, 0, 1));
    const g = i ? -TAU * 0.8 * ease(k) : -TAU * 1.1 * k; q1.setFromAxisAngle(UP, -f.a).multiply(AQ.setFromAxisAngle(EZ, (S.t < f.tv ? g : g * (1 - smooth(0, 0.8, S.t - f.tv))))); if (i) q1.multiply(AQ.setFromAxisAngle(V3(1, 0, 0), 0.9 * Math.sin(Math.PI * k)));
    I.position.set(f.x, y + up, f.z).sub(v1.set(0, up, 0).applyQuaternion(q1)); I.quaternion.copy(f.q0).slerp(q1, smooth(0, 0.12, S.t)); I.updateMatrixWorld(true);
    pSentado(f, i, t); saveJ(); poseWalk({ ...STILL }, f.h, 'kite', t);
    for (const [A, E, S_, F, K, s] of [[J.aF, J.eF, J.sF, J.fF, J.kF, 1], [J.aB, J.eB, J.sB, J.fB, J.kB, -1]]) { const w = t * 13 + s * 1.3; A.set(s * (0.62 + 0.08 * Math.cos(w)), 1.6 + 0.2 * Math.sin(w), 0.12 * Math.cos(w)); E.lerpVectors(S_, A, 0.5); F.x += s * 0.16; F.y += 0.12; F.z += 0.22 * Math.sin(w * 0.8); K.x += s * 0.1; K.z += 0.12; }
    J.gF = J.gB = 0.15; mixJ(smooth(0, 0.22, S.t)); poseHuman(f.h, J);
  }
  function rie(f, i, t) {   // a flote, la cabeza atrás y a carcajadas, dando palmadas en el agua
    const w = t * 11 + i * 2, b = Math.abs(Math.sin(w)), k = smooth(0, 0.6, S.t); f.inn.position.y += (0.24 + 0.035 * b) * k; f.inn.updateMatrixWorld(true); J.hd.z -= (0.07 + 0.025 * b) * k; J.hd.y += 0.02 * b * k; J.fw.set(0.1 * Math.sin(t * 2 + i), 0.45 * k, 1).normalize(); J.sF.y += 0.025 * b * k; J.sB.y += 0.025 * b * k;
    if (i) { J.aF.set(0.34, 1.3 + 0.3 * Math.max(0, Math.sin(t * 7)), 0.42); J.eF.lerpVectors(J.sF, J.aF, 0.5); if (Math.sin(t * 7) < -0.96 && Math.random() < 0.3) emit(f.x + Math.cos(f.a) * 0.5, 0.15, f.z + Math.sin(f.a) * 0.5, Math.random() - 0.5, 1.4, Math.random() - 0.5, 0.18, 0.5); }
    else { J.aB.lerp(v1.set(-0.1, 1.5, 0.62), k); J.eB.lerp(v1.set(-0.26, 1.3, 0.34), k); }   // señala al otro
    poseHuman(f.h, J);
  }
  function pinta(dt, t) {
    S.L.forEach((f, i) => {
      if (f.label) { f.lt -= dt; const e = clamp(f.inn.position.distanceTo(camera.position) / 11, 0.7, 5); f.label.scale.set(4.8 * e, 0.6 * e, 1); f.label.position.set(f.inn.position.x, Math.max(f.inn.position.y, -0.9) + (i ? 2.3 : 2.3 + 0.75 * e), f.inn.position.z); if (f.lt < 0) { scene.remove(f.label); f.label = null; } }
      if (S.f === 2) { vuela(f, i, t); return; }
      if ((S.f === 3 || S.f === 4 || S.f === 5) && !f.ok) { nadaFig(f, dt, t); if (S.f === 3) rie(f, i, t); return; }
      asiento(f, i); const k = ease(f.mk), I = f.inn; if (k < 1) { v1.set(f.x, -1.05, f.z); I.position.copy(v1).lerp(v0, k); I.position.y += 0.4 * Math.sin(Math.PI * k); I.quaternion.setFromAxisAngle(UP, -f.a).slerp(q0, k); } else { I.position.copy(v0); I.quaternion.copy(q0); }
      I.updateMatrixWorld(true); if (k < 1) { poseWalk({ ...STILL }, f.h, 'kite', t); saveJ(); pSentado(f, i, t); mixJ(k); } else pSentado(f, i, t); poseHuman(f.h, J);
    });
  }

  function tick(dt, t) {
    const [u, v] = pl(R.x, R.z), d = Math.hypot(u - PILAR[0], v - PILAR[1]);
    if (!S.f) {
      if (!GAME.running || d > 170) return; const s = Date.now() / 1000, vez = Math.floor(s / CADA); if (S.vez < 0 ? (S.dt += dt) > 3 : vez !== S.vez && s % CADA < 20) { empieza(); if (S.f) S.vez = vez; } else if (vez !== S.vez && S.vez >= 0 && s % CADA >= 20) S.vez = vez; return;
    }
    if (d > 420) { fase(0); ve(false); return; }
    mueve(dt); if (!S.f) return; settleMoto(dt, S.M); pinta(dt, t);
  }
  return { S, tick, empieza, PILAR, VAN, SALE };
})();
window.__TUB = TUBOS;
