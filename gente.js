'use strict';
// =====================================================================================
//  LA GENTE DEL MAR: riders de cometa, de wing, surfistas y motos de agua que andan solos por toda la costa. Su sitio sale
//  de la hora (y del viento, que también sale de la hora): en todos los móviles de la sala se ven en el mismo punto.
//  Los de cometa y wing van y vienen de través, trasluchan y a veces saltan; los surfistas esperan su turno, cogen una ola
//  y vuelven remando; las motos dan vueltas a su aire. Se apartan de ti y de los barcos. En Canet no hay olas: no hay surfistas.
//  De lejos, un muñeco sencillo; solo los más cercanos llevan un cuerpo de verdad (gente inventada).
// =====================================================================================
const GMAR = (() => {
  const rnd1 = (i, k) => windRnd(i * 7919 + 31, 300 + k), NB = IS_MOBILE ? 4 : 9, LEJOS = IS_MOBILE ? 850 : 1300, CUERPO = IS_MOBILE ? 60 : 95;
  // ---- quién anda por dónde: x del centro, metros desde la orilla, media bordada (A), lo que se abre el ocho (B) y velocidad
  const L = [], pon = (m, cx, off, A, B, v) => L.push({ m, i: L.length, cx, off, A, B, v });
  for (const [x, o, A] of [[-1900, 170, 95], [-1560, 150, 80], [-1420, 250, 120], [-1010, 190, 95], [420, 210, 105], [640, 330, 130], [930, 200, 100], [1230, 270, 110]]) pon('kite', x, o, A, 9, 8.6);
  for (const [x, o, A] of [[-1740, 260, 95], [-1230, 160, 75], [-860, 260, 80], [1370, 200, 75], [780, 170, 85], [1090, 160, 75]]) pon('wing', x, o, A, 8, 6.6);
  for (const [x, o, A, B, v] of [[-1650, 420, 230, 90, 13], [-1120, 390, 190, 80, 11], [-300, 430, 170, 90, 12], [600, 520, 260, 100, 14], [1130, 440, 200, 90, 12]]) pon('moto', x, o, A, B, v);
  // surfistas: ocho por zona de olas; cada uno coge una de cada ocho
  const NS = 8, T0 = 6, DUR = 20, VUELTA = 76;
  for (const P of SPOTS) for (let k = 0; k < NS; k++) L.push({ m: 'surf', i: L.length, sp: P, k, e0: 9 + 9 * rnd1(L.length, 1), fuera: 6 + 14 * rnd1(L.length, 2), lado: -14 + 30 * rnd1(L.length, 3) });

  // ---- el recorrido en ocho, con la distancia ya medida: así van a la velocidad que toca y frenan en las trasluchadas
  const N = 160;
  function ocho(k) {
    const M = new Float32Array(N + 1); let s = 0, px = 0, py = 0;
    for (let i = 1; i <= N; i++) { const f = i / N * TAU, x = k.A * Math.sin(f), y = -k.B * Math.sin(2 * f), v = k.v * (1 - 0.42 * Math.pow(Math.abs(Math.sin(f)), 14)); s += Math.hypot(x - px, y - py) / v; M[i] = s; px = x; py = y; }
    k.T = M; k.per = s; k.f0 = rnd1(k.i, 4) * s;
  }
  function fase(k, t) { const u = (((t + k.f0) % k.per) + k.per) % k.per; let a = 0, b = N; while (b - a > 1) { const m = (a + b) >> 1; if (k.T[m] <= u) a = m; else b = m; } return (a + (u - k.T[a]) / (k.T[b] - k.T[a])) / N * TAU; }
  for (const k of L) { if (k.m === 'surf') continue; const z = shoreZ(k.cx); k.cz = (z > 900 ? 0 : z) - k.off; if (k.m !== 'moto') ocho(k); }
  // el punto de cada uno a una hora: deja en o la x, la z y lo que esté haciendo
  function lugar(k, t, o) {
    if (k.m === 'surf') return olas(k, t, o);
    const i = k.i, ox = 45 * Math.sin(t / 83 + i * 1.7) + 25 * Math.sin(t / 37 + i), oz = 16 * Math.sin(t / 71 + i * 2.3);
    if (k.m === 'moto') { const a = t * k.v / k.A + i * 2; o.x = k.cx + ox + k.A * (0.7 * Math.sin(a) + 0.3 * Math.sin(2.3 * a + i)); o.z = k.cz + oz + k.B * (0.7 * Math.sin(1.6 * a + i) + 0.3 * Math.sin(3.1 * a)); return o; }
    const f = fase(k, t), u = k.A * Math.sin(f), w = -k.B * Math.sin(2 * f); o.x = k.cx + ox + WIND.E0.x * u + WIND.D.x * w; o.z = k.cz + oz + WIND.E0.z * u + WIND.D.z * w; return o;
  }
  const pico = (P, age, e) => { const s = P.s0 + P.c * age + 1.6, l = P.l0 + P.sd * (SURF_VP * (age - SURF_TB) + e); return [P.dx * s + P.lx * l, P.dz * s + P.lz * l]; };
  const toca = (k, c, j) => (((c * 3 + j) % NS) + NS) % NS === k.k;
  function olas(k, t, o) {
    const P = k.sp, n0 = Math.floor(t / WAVES.cyc), e0 = k.e0; let t0 = -1e9;
    for (let c = n0 - 4; c <= n0; c++) { const W = waveSet(P, c); for (let j = 0; j < 3; j++) if (toca(k, c, j) && W[j].at + T0 <= t) t0 = Math.max(t0, W[j].at + T0); }
    const q = t - t0; k.A0 ||= pico(P, T0, e0); k.B0 ||= pico(P, T0 + DUR, e0); const A = k.A0, B = k.B0; o.w = null; o.sf = 0; o.rema = 1;
    const wx = A[0] - P.dx * k.fuera + P.lx * k.lado, wz = A[1] - P.dz * k.fuera + P.lz * k.lado;   // donde espera, detrás del pico
    if (q < DUR) {   // en la ola: sube y baja por la pared, siempre por delante de la rotura
      const at = t0 - T0, w = WAVES.on && SPOT === P ? WAVES.list.find(v => Math.abs(v.at - at) < 0.01) : null, age = T0 + q, in1 = smooth(0, 1.6, q), out = 1 - smooth(DUR - 3, DUR, q), e = e0 + 3.2 * in1 * out * Math.sin(q * 0.55 + k.k), al = SURF_VP * (age - SURF_TB) + e, s = P.s0 + P.c * age;
      const wall = w ? swShape(w.amp, w.pp, P.w, al).wf * (1 + 0.3 * smooth(6, 20, e)) : 3, ph = q * 1.75 + k.k, am = 0.3 * in1 * out, d = lerp(1.6, wall * (0.62 + am * Math.sin(ph)), in1 * out), l = P.l0 + P.sd * al;
      o.dd = wall * am * 1.75 * Math.cos(ph); o.w = w; o.sf = w ? smooth(0.4, 1.3, q) * (1 - smooth(DUR - 1.2, DUR, q)) : 0; o.rema = 1 - smooth(0, 1, q); o.x = P.dx * (s + d) + P.lx * l; o.z = P.dz * (s + d) + P.lz * l; return o;
    }
    const v = (q - DUR) / VUELTA;
    if (v < 1) {   // vuelve remando, dando un rodeo por donde la ola no ha roto
      const b = v * v * (3 - 2 * v) * 0.4 + v * 0.6, c = 1 - b, mx = (B[0] + wx) / 2 + P.lx * P.sd * 55 - P.dx * 30, mz = (B[1] + wz) / 2 + P.lz * P.sd * 55 - P.dz * 30;
      o.x = c * c * B[0] + 2 * c * b * mx + b * b * wx; o.z = c * c * B[1] + 2 * c * b * mz + b * b * wz; return o;
    }
    // esperando; los últimos segundos, a por ella
    let nx = Infinity; for (let c = n0; c <= n0 + 3; c++) { const W = waveSet(P, c); for (let j = 0; j < 3; j++) if (toca(k, c, j) && W[j].at + T0 > t) nx = Math.min(nx, W[j].at + T0); }
    const g = 1 - smooth(0, 7, nx - t); o.rema = 1 - smooth(6, 8, nx - t); o.x = lerp(wx, A[0], g); o.z = lerp(wz, A[1], g); return o;
  }

  // ---- los modelos: lo que se ve siempre (cometa, ala, tabla, moto y un muñeco) y los cuerpos, que se reparten
  const CK = [['#e8452c', '#ffffff', '#14202b'], ['#1c9fd8', '#ffd23a', '#0d1620'], ['#ffc21c', '#17324a', '#ffffff'], ['#f4f5f2', '#e02d6b', '#1c2430'], ['#7a3fc4', '#ffb21e', '#ffffff'], ['#18b48a', '#f4f5f2', '#0d2a2b'], ['#ff7a1a', '#1d2b6b', '#ffffff'], ['#2b46c8', '#ff5a4e', '#ffffff']];
  const CW = [['#1c9fd8', '#0f6f9c', 0xf2f4f3, 0x15324a], ['#ffc21c', '#d99a00', 0x24282c, 0x24282c], ['#ff7a1a', '#cc5808', 0xf2f4f3, 0x24282c], ['#f4f5f2', '#c9d0cf', 0xe02d6b, 0xe02d6b], ['#7a3fc4', '#56269a', 0xffb21e, 0x24282c], ['#18b48a', '#0f8464', 0x24282c, 0xf2c400]];
  const ROPA = [   // neopreno o licra: arriba y abajo; caras inventadas
    { top: [0.02, 0.03, 0.05], bot: [0.02, 0.03, 0.05], face: 'nico', src: 'kai', hair: [0.2, 0.11, 0.04] }, { top: [0.55, 0.06, 0.03], bot: [0.02, 0.025, 0.03], face: 'pol2', src: 'leo', hair: [0.04, 0.026, 0.017], lad: 1 },
    { top: [0.02, 0.28, 0.5], bot: [0.015, 0.02, 0.05], face: 'soc', src: 'kai', hair: [0.03, 0.026, 0.024] }, { top: [0.7, 0.5, 0.02], bot: [0.02, 0.03, 0.04], face: 'pol3', src: 'leo', hair: [0.075, 0.038, 0.018] },
    { top: [0.02, 0.35, 0.25], bot: [0.02, 0.03, 0.03], face: 'kai', src: 'kai', hair: [0.3, 0.2, 0.09] }, { top: [0.65, 0.65, 0.63], bot: [0.02, 0.05, 0.12], face: 'pol4', src: 'leo', hair: [0.05, 0.03, 0.018] },
    { top: [0.3, 0.05, 0.35], bot: [0.02, 0.02, 0.04], face: 'leo', src: 'leo', hair: [0.04, 0.03, 0.02], lad: 1, tz: [0.72, 0.6, 0.52] }, { top: [0.03, 0.03, 0.035], bot: [0.45, 0.09, 0.02], face: 'pol1', src: 'kai', hair: [0.22, 0.2, 0.18] },
    { top: [0.75, 0.3, 0.02], bot: [0.02, 0.03, 0.06], face: 'nico', src: 'leo', gorra: 0xf2f2ee },
  ];
  const SK = 0xb98262, MM = MAT(0xffffff, 0.75, 0, { vertexColors: true }), GM = {}, cap = (r, l, c, p, q = [0, 0, 0]) => [new T.CapsuleGeometry(r, l, 3, 7), c, p, q];
  const muneco = (c1, c2, sit) => mergeParts(sit
    ? [cap(0.15, 0.32, c1, [0, 1.2, -0.02]), [new T.SphereGeometry(0.115, 9, 7), SK, [0, 1.66, 0.08]], ...[-1, 1].flatMap(s => [cap(0.075, 0.34, c2, [s * 0.19, 0.86, 0.06], [-0.9, 0, s * 0.35]), cap(0.055, 0.32, c2, [s * 0.3, 0.6, 0.12]), cap(0.045, 0.42, c1, [s * 0.28, 1.27, 0.18], [-1.0, 0, s * 0.2])])]
    : [cap(0.15, 0.34, c1, [0, 1.12, -0.1]), [new T.SphereGeometry(0.115, 9, 7), SK, [0, 1.55, -0.04]], ...[-1, 1].flatMap(s => [cap(0.08, 0.66, c2, [s * 0.2, 0.5, 0], [0, 0, s * 0.28]), cap(0.045, 0.42, c1, [s * 0.2, 1.28, 0.22], [-1.25, 0, s * 0.15])])]);
  const figura = (i, sit) => { const j = i % 4; return GM[(sit ? 's' : 'p') + j] ||= muneco([0x20262c, 0xc8322a, 0x1f7fd0, 0xe0a81c][j], 0x20262c, sit); };
  let marco = null; const TK = {}, TW = {}, TB = {};
  function telaK(q) {
    const j = q % CK.length, C = CK[j]; return TK[j] ||= MAT(0xffffff, 0.6, 0, { side: T.DoubleSide, map: canvasTex(512, 128, (c, w, h) => {
      c.fillStyle = C[0]; c.fillRect(0, 0, w, h); c.fillStyle = C[1]; c.fillRect(0, 0, w * 0.13, h); c.fillRect(w * 0.87, 0, w * 0.13, h);
      if (j % 2) { c.beginPath(); c.moveTo(w * 0.3, 0); c.lineTo(w * 0.42, 0); c.lineTo(w * 0.34, h); c.lineTo(w * 0.22, h); c.closePath(); c.moveTo(w * 0.7, 0); c.lineTo(w * 0.58, 0); c.lineTo(w * 0.66, h); c.lineTo(w * 0.78, h); c.closePath(); c.fill(); } else c.fillRect(w * 0.4, 0, w * 0.2, h);
      c.fillStyle = C[2]; c.fillRect(0, h * 0.9, w, h * 0.1); c.strokeStyle = 'rgba(13,22,32,.3)'; c.lineWidth = 2; for (let i = 1; i < 12; i++) { c.beginPath(); c.moveTo(w * i / 12, 0); c.lineTo(w * i / 12, h); c.stroke(); }
    }) });
  }
  function cometa(j) {   // la misma forma que la tuya, en dos piezas para que cueste poco dibujarla
    const src = KITE.g.children; marco ||= mergeParts(src.slice(1).map(o => [o.geometry, 0x14181d])); const g = new T.Group(); g.add(new T.Mesh(src[0].geometry, telaK(j)), new T.Mesh(marco, MM)); scene.add(g); return g;
  }
  function ala(q) {
    const j = q % CW.length, C = CW[j], ink = j === 1 || j === 3 ? '#0d1620' : '#ffffff'; if (!TW[j]) { WING_DESIGNS.__g = { size: ['4', '5', '3.5', '4.5', '5.5', '6'][j], cloth: C[0], dark: C[1], ink, num: ink, dots: 'rgba(255,255,255,.3)', le: C[2], mid: C[3] }; try { TW[j] = makeWingFor('__g'); } finally { delete WING_DESIGNS.__g; } }
    return TW[j].clone(true);
  }
  function tabla(m, j) { const id = m === 'kite' ? ['roja', 'blanca', 'lima'][j % 3] : m === 'wing' ? ['turquesa', 'blanca'][j % 2] : Object.keys(SURFS)[(j * 5) % 12], q = TB[m + id] ||= m === 'kite' ? makeKiteBoard(id) : m === 'wing' ? makeFoilBoard(1.4, 0.6, 0.1, id) : makeSurf(id), o = q.clone(true); o.visible = true; return o; }
  function monta(k) {
    const j = k.i, V = k.V = { inn: new T.Group(), body: new T.Group() }; V.inn.add(V.body); V.body.rotation.order = 'YXZ'; V.far = new T.Mesh(figura(j, k.m === 'moto'), MM); V.body.add(V.far);
    if (k.m === 'kite') V.kite = cometa(j); else if (k.m === 'wing') { V.wing = ala(j); V.wing.visible = true; V.body.add(V.wing); }
    if (k.m === 'moto') { const c = SILMOT.L[(j + 1) % 4]; V.moto = c.m.g.clone(true); V.moto.visible = true; V.swm = V.moto.children[V.moto.children.length - 1]; V.K = c.K; V.body.rotation.y = Math.PI / 2; scene.add(V.moto); V.car = { K: c.K, q: new T.Quaternion(), x: 0, y: 0, z: 0, h: 0, v: 0, st: 0, lean: 0 }; }
    else { V.board = tabla(k.m, j); V.inn.add(V.board); }
    if (IS_MOBILE) for (const o of [V.inn, V.kite, V.moto]) if (o) o.traverse(q => { q.castShadow = false; });
    scene.add(V.inn);
  }
  const ver = (V, v) => { V.inn.visible = v; if (V.kite) V.kite.visible = v; if (V.moto) V.moto.visible = v; };
  const POOL = [];   // los cuerpos: { h, k } — se dan a los que tienes más cerca
  function cuerpo() { const h = psViste(ROPA[POOL.length % ROPA.length]); if (!h) return; if (IS_MOBILE) h.root.traverse(o => { if (o.isMesh) o.castShadow = false; }); POOL.push({ h, k: null }); }

  // ---- las líneas de todas las cometas y las estelas de todos: un dibujo cada cosa
  const lg = new T.BufferGeometry(), lp = new Float32Array(L.filter(k => k.m === 'kite').length * 24); lg.setAttribute('position', new T.BufferAttribute(lp, 3)); const lines = new T.LineSegments(lg, new T.LineBasicMaterial({ color: 0xe9e9e2, transparent: true, opacity: 0.8 })); lines.frustumCulled = false; scene.add(lines);
  const EN = 14, EM = 12, eg = new T.BufferGeometry(), ep = new Float32Array(EM * EN * 6), ec = new Float32Array(EM * EN * 8).fill(1), ei = [];
  for (let m = 0; m < EM; m++) for (let i = 0; i < EN - 1; i++) { const a = (m * EN + i) * 2; ei.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  eg.setAttribute('position', new T.BufferAttribute(ep, 3)); eg.setAttribute('color', new T.BufferAttribute(ec, 4)); eg.setIndex(ei);
  const est = new T.Mesh(eg, new T.MeshBasicMaterial({ color: 0xf4fbfc, vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })); est.frustumCulled = false; est.renderOrder = 2; scene.add(est);
  const o1 = {}, o2 = {}, o3 = {};
  function estela(m, k, t, T1) {   // por donde ha pasado: basta con preguntar dónde estaba hace un momento
    const mo = k.m === 'moto', st = mo ? 0.2 : 0.16, w0 = mo ? 0.35 : 0.12, w1 = mo ? 1.9 : 0.8, a0 = (mo ? 0.6 : 0.42) * clamp(k.vv / 5, 0, 1) * (k.air > 0 ? 0 : 1), back = mo ? 1.5 : 0.5; let px = k.x, pz = k.z;
    for (let i = 0; i < EN; i++) {
      lugar(k, T1 - back / Math.max(3, k.vv) - i * st, o3); const x = o3.x + k.ox, z = o3.z + k.oz; let dx = px - x, dz = pz - z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const f = i / (EN - 1), w = lerp(w0, w1, Math.sqrt(f)), y = surfaceH(x, z, t) + 0.045, q = (m * EN + i) * 6, c = (m * EN + i) * 8;
      ep[q] = x - dz * w; ep[q + 1] = y; ep[q + 2] = z + dx * w; ep[q + 3] = x + dz * w; ep[q + 4] = y; ep[q + 5] = z - dx * w; ec[c + 3] = ec[c + 7] = a0 * (1 - f) * (1 - f); px = x; pz = z;
    }
  }

  // ---- la postura: la misma que la tuya, con sus datos (y dejando la tuya como estaba)
  const RK = ['yaw', 'power', 'v', 'charge', 'state', 'air', 'surge', 'surf', 'pad', 'padK', 'padS', 'sw', 'yr', 'wipe'], sv = {}, hz = [0, 0], wp = V3(), wq = new T.Quaternion(), pp = V3(), pq = new T.Quaternion();
  function postura(k, h, t) {
    const V = k.V; for (const q of RK) sv[q] = R[q]; const sm = GAME.mode, gsb = GEAR.sb, mx = WK.mix; wp.copy(WING.g.position); wq.copy(WING.g.quaternion); pp.copy(PADDLE.position); pq.copy(PADDLE.quaternion); WING.handles.forEach((o, i) => { hz[i] = o.position.z; });
    try {
      if (k.m === 'moto') { const c = CAR; CAR = V.car; try { poseSeat(V.car.st, t, V.K.quad); } finally { CAR = c; } }
      else {
        const air = k.air > 0; Object.assign(R, { yaw: k.yaw, power: air ? 0.9 : 0.75, v: k.vv, charge: k.chg || 0, state: air ? 'air' : 'ride', air: air ? { grab: 0 } : null, surge: 0, surf: k.sf || 0, pad: k.pad, padK: k.rema || 0, padS: 1, sw: null, yr: k.yr, wipe: 0 }); GAME.mode = k.m === 'surf' ? 'sup' : k.m; if (k.m === 'surf') GEAR.sb = 's_fina';
        computePose(t + k.i); if (V.wing) { V.wing.position.copy(WING.g.position); V.wing.quaternion.copy(WING.g.quaternion); }
      }
      if (h) poseHuman(h, J);
    } finally { for (const q of RK) R[q] = sv[q]; GAME.mode = sm; GEAR.sb = gsb; WK.mix = mx; WING.g.position.copy(wp); WING.g.quaternion.copy(wq); PADDLE.position.copy(pp); PADDLE.quaternion.copy(pq); WING.handles.forEach((o, i) => { o.position.z = hz[i]; }); }
  }
  // ---- los saltos: en medio de la bordada, algunas sí y otras no (lo decide la hora)
  function salto(k, T1) {
    k.air = k.roll = k.chg = 0; const kt = k.m === 'kite', u = (T1 + k.f0) / k.per * 2 + 0.5, h = Math.floor(u), q = (u - h) * k.per / 2, r = windRnd(h * 5 + k.i * 101, 77); if (r > (kt ? 0.62 : 0.34)) return 0;   // q: segundos desde la última trasluchada
    const H = kt ? 2.5 + 5.5 * windRnd(h + k.i * 13, 78) : 0.9 + 2.5 * r, D = kt ? 1.5 + 0.34 * H : 1.25, t0 = k.per / 4 - D / 2 + (r - 0.3) * 6, a = (q - t0) / D; if (a <= 0) k.chg = smooth(-0.6, -0.05, q - t0); if (a <= 0 || a >= 1) return 0;
    k.air = a; if (kt && H > 4 && r < 0.4) k.roll = TAU * smooth(0.12, 0.85, a); return 4 * H * a * (1 - a);
  }
  // ---- se apartan: de ti, de los demás jugadores, de los barcos y entre ellos. EV: [x, z, radio]
  const EV = [], add = (x, z, r) => EV.push([x, z, r]);
  function estorbos() {
    EV.length = 0; if (R.state !== 'walk' || inCar()) add(R.x, R.z, 7);
    { const q = __TW.TRK; add(q.x, q.z, 11); if (Math.abs(q.v || 0) > 1) for (const d of [10, 19]) add(q.x - Math.sin(q.h) * d, q.z - Math.cos(q.h) * d, 8); } add(KET.S.x, KET.S.z, 15); if (window.__PES) add(PES.S.x, PES.S.z, 9); if (window.__BUC) for (const b of BUC.B) add(b.x, b.z, 12);
    for (const M of MOTOS) if (!M.onT) add(M.x, M.z, 6); for (const M of SILMOT.L) if (M.who) add(M.x, M.z, 6); for (const p of PIR.L) add(p.x, p.z, 5);
    for (const id in NET.peers) { const s = NET.peers[id].st; if (s && s.p && s.s !== 3) add(s.x, s.z, 6); }
  }
  function empuja(k, dx, dz, r, hx, hy, dt) {
    const d = Math.hypot(dx, dz), Z = r + (k.m === 'surf' ? 1 : k.vv * 1.3); if (d > Z || d < 1e-3) return; const ah = -(dx * hx + dz * hy), la = -dx * hy + dz * hx; if (ah < -r && k.m !== 'surf') return;   // ya lo ha pasado
    const p = 9 * dt * (1 - d / Z), s = Math.abs(la) < r ? Math.sign(la) || 1 : 0; k.ox -= hy * s * p * 1.4; k.oz += hx * s * p * 1.4; if (d < r) { k.ox += dx / d * p; k.oz += dz / d * p; }
  }
  function aparta(k, dt) {
    const f = Math.exp(-dt * 0.35), hx = Math.cos(k.h), hy = Math.sin(k.h); k.ox *= f; k.oz *= f; const x = k.px + k.ox, z = k.pz + k.oz;
    for (const [bx, bz, r] of EV) empuja(k, x - bx, z - bz, r, hx, hy, dt);
    for (const q of L) if (q !== k && q.on) empuja(k, x - q.x, z - q.z, q.m === 'surf' || k.m === 'surf' ? 2.2 : 6, hx, hy, dt);
    const l = Math.hypot(k.ox, k.oz); if (l > 26) { k.ox *= 26 / l; k.oz *= 26 / l; }
  }

  // ---- cada fotograma
  const P1 = V3(), P2 = V3(), Q1 = new T.Quaternion(), Q2 = new T.Quaternion(), E1 = new T.Euler(0, 0, 0, 'YXZ'), M1 = new T.Matrix4(), X1 = V3(), Y1 = V3(), Z1 = V3(), rn = a => (Math.random() - 0.5) * a;
  for (const k of L) Object.assign(k, { ox: 0, oz: 0, h: 0, yaw: 0, yr: 0, vv: 0, x: 0, z: 0, pad: rnd1(k.i, 9) * 6, on: false, nuevo: true, b: null });
  let nf = 0;
  function tick(dt, t) {
    if (dt <= 0) return; nf++; const T1 = Date.now() / 1000, cx = camera.position.x, cz = camera.position.z; let hecho = false, nl = 0; estorbos();
    for (const k of L) {
      if (k.m === 'surf' && (SPOT !== k.sp || !WAVES.on)) { if (k.on) { k.on = false; ver(k.V, false); } k.nuevo = true; continue; }
      lugar(k, T1, o1); k.px = o1.x; k.pz = o1.z; k.dist = Math.hypot(o1.x + k.ox - cx, o1.z + k.oz - cz);
      if (k.dist > LEJOS * (k.m === 'surf' ? 0.55 : 1)) { if (k.on) { k.on = false; ver(k.V, false); } k.nuevo = true; k.ox = k.oz = 0; continue; }
      if (!k.V) { if (hecho || !RIDERS.kai && !RIDERS.leo) continue; hecho = true; monta(k); }   // uno por fotograma, para que no dé tirones
      if (!k.on) { ver(k.V, true); k.on = true; }
      k.sf = o1.sf; k.rema = o1.rema; k.w = o1.w; k.dd = o1.dd;
      // rumbo y velocidad: de dónde está a dónde estará
      lugar(k, T1 + 0.12, o2); const vx = (o2.x - k.px) / 0.12, vz = (o2.z - k.pz) / 0.12, v = Math.hypot(vx, vz); k.vv = v; let h = v > 0.25 ? Math.atan2(vz, vx) : k.h;
      if (k.m === 'surf') { const q = k.sp; if (k.w) { const sh = clamp(1.1 + k.dd * 1.3, -3.4, 5.5); h = Math.atan2(q.sd * 5 * q.lz + sh * q.dz, q.sd * 5 * q.lx + sh * q.dx); } else if (v < 0.25) h = Math.atan2(-q.dz, -q.dx); }
      const mr = k.m === 'moto' ? 2.2 : k.m === 'surf' ? k.w ? 7 : 1.6 : 1.9, dh = k.nuevo ? angDiff(k.h, h) : clamp(angDiff(k.h, h) * clamp(dt * 7, 0, 1), -mr * dt, mr * dt); k.h += dh; k.yr = k.nuevo ? 0 : lerp(k.yr, clamp(dh / dt, -2.5, 2.5), clamp(dt * 6, 0, 1));
      aparta(k, dt); PEL.marQuieto(k, dt); let x = k.px + k.ox, z = k.pz + k.oz; if (groundH(x, z) > -0.7) { x = k.px; z = k.pz; k.ox *= 0.8; k.oz *= 0.8; } k.x = x; k.z = z;
      if (k.m === 'moto') moto(k, dt, t); else if (k.m === 'surf') surfista(k, dt, t); else vela(k, dt, t, T1); PEL.marPose(k, dt);
      k.nuevo = false; if (k.V.kite) nl = lineas(k, nl);
    }
    lg.setDrawRange(0, nl); lg.attributes.position.needsUpdate = true; lines.visible = nl > 0;
    const E = L.filter(k => k.on && k.m !== 'surf' && k.dist < (IS_MOBILE ? 260 : 480)).sort((a, b) => a.dist - b.dist).slice(0, IS_MOBILE ? 6 : EM); E.forEach((k, m) => estela(m, k, t, T1)); eg.setDrawRange(0, E.length * (EN - 1) * 6); est.visible = E.length > 0; eg.attributes.position.needsUpdate = eg.attributes.color.needsUpdate = true;
    if (nf % 20 === 0) reparte();
  }
  function reparte() {   // los cuerpos de verdad, para los que están más cerca
    const C = L.filter(k => k.on && k.dist < CUERPO).sort((a, b) => a.dist - b.dist).slice(0, NB); if (C.length > POOL.length) cuerpo();
    for (const p of POOL) if (p.k && !C.includes(p.k)) { p.k.b = null; p.k.V.body.remove(p.h.root); p.k = null; }
    for (const k of C) if (!k.b) { const p = POOL.find(q => !q.k); if (!p) break; p.k = k; k.b = p; k.V.body.add(p.h.root); }
    for (const k of L) if (k.V) k.V.far.visible = !k.b;
  }
  function vela(k, dt, t, T1) {
    const V = k.V, kt = k.m === 'kite', H = P1.set(Math.cos(k.h), 0, Math.sin(k.h)), cr = H.x * WIND.D.z - H.z * WIND.D.x; if (Math.abs(cr) > 0.1 || !k.s) k.s = Math.sign(cr) || 1;
    const yT = k.s > 0 ? 0 : Math.PI, was = k.air > 0, up = salto(k, T1), sy = surfaceH(k.x, k.z, t), y = sy + 0.02 + (kt ? 0 : FOIL_H * smooth(3.0, 4.2, k.vv)) + up; k.yaw = k.nuevo ? yT : k.yaw + clamp(yT - k.yaw, -dt * 5, dt * 5);
    E1.set((-k.s * 0.12 * clamp(k.vv / 10, 0, 1) * (kt ? 1 : 0.5) + k.yr * 0.22) * (up ? 0.3 : 1) - k.s * k.roll, 0, up ? 0.16 : 0); Q1.setFromAxisAngle(UP, -k.h).multiply(Q2.setFromEuler(E1));
    V.inn.quaternion.copy(Q1); V.inn.position.set(k.x, y + 0.9, k.z).sub(P2.set(0, 0.9, 0).applyQuaternion(Q1)); V.body.rotation.y = k.yaw; V.board.visible = k.dist < 380; V.inn.updateMatrixWorld(true);
    if (k.b || k.dist < 260 && (nf + k.i) % 3 === 0 || k.nuevo) postura(k, k.b && k.b.h, t);
    if (k.dist < 140) {
      if (kt && !up && Math.random() < dt * (12 + k.vv * 2.4)) emit(k.x - H.x * 0.6 - WIND.D.x * 0.2, sy + 0.05, k.z - H.z * 0.6 - WIND.D.z * 0.2, -WIND.D.x + rn(1), 1 + Math.random() * 1.5, -WIND.D.z + rn(1), 0.28, 0.8);
      if (was && !up) { for (let i = 0; i < 26; i++) emit(k.x + rn(1), sy + 0.1, k.z + rn(1), rn(4) + H.x * 2, 1 + Math.random() * 2.4, rn(4) + H.z * 2, 0.32, 0.8); if (k.dist < 60 && GAME.running) sfxSplash(0.35 * (1 - k.dist / 60)); }
    }
    if (!kt) return;   // la cometa, en su lado de la ventana; en la trasluchada pasa por arriba y en el salto sube
    const c = clamp((H.x * WIND.E0.x + H.z * WIND.E0.z) * 1.7, -1, 1), q = k.kx = k.nuevo ? c : lerp(k.kx, c, clamp(dt * 1.6, 0, 1)), a1 = k.air ? Math.sin(Math.PI * k.air) : 0, a = q * 0.74 * (1 - 0.45 * a1) * Math.PI / 3, el = Math.min(1.5, lerp(1.15, 0.52, Math.abs(q)) + 0.03 * Math.sin(t * 0.9 + k.i) + 0.55 * a1 + 0.12 * k.chg), psi = q * 1.25 * (1 - 0.7 * a1), B = k.mano ||= V3();
    if (k.b && k.b.h.knuckL) { k.b.h.knuckL.getWorldPosition(B); B.add(k.b.h.knuckR.getWorldPosition(P2)).multiplyScalar(0.5); } else V.body.localToWorld(B.set(0, 1.28, 0.42));
    V.kite.position.copy(B).addScaledVector(WIND.D, Math.cos(a) * LINE * Math.cos(el)).addScaledVector(WIND.E0, Math.sin(a) * LINE * Math.cos(el)); V.kite.position.y += LINE * Math.sin(el);
    Z1.subVectors(V.kite.position, B).normalize(); X1.copy(WIND.E0).addScaledVector(Z1, -WIND.E0.dot(Z1)).normalize(); Y1.crossVectors(X1, Z1).multiplyScalar(Math.cos(psi)).addScaledVector(X1, Math.sin(psi)).normalize(); X1.crossVectors(Y1, Z1); Y1.crossVectors(Z1, X1); V.kite.quaternion.setFromRotationMatrix(M1.makeBasis(X1, Y1, Z1)); V.kite.updateMatrixWorld(true);
  }
  function lineas(k, n) { if (k.dist > 420) return n; const B = k.mano; for (const a of ['fl', 'fr', 'bl', 'br']) { const e = k.V.kite.localToWorld(P2.copy(KITE.at[a])), i = n * 3; lp[i] = B.x; lp[i + 1] = B.y; lp[i + 2] = B.z; lp[i + 3] = e.x; lp[i + 4] = e.y; lp[i + 5] = e.z; n += 2; } return n; }
  function moto(k, dt, t) {
    const V = k.V, C = V.car, c = Math.cos(k.h), s = Math.sin(k.h), at = (a, b) => surfaceH(k.x + c * a - s * b, k.z + s * a + c * b, t) - 0.2, f = at(1.2, 0), b = at(-1.2, 0), l = at(0, -0.5), r = at(0, 0.5), pl = smooth(3, 13, k.vv), hop = pl * 0.16 * Math.max(0, Math.sin(t * 3.1 + k.i) * Math.sin(t * 1.7 + k.i * 2)), y = (f + b + l + r) / 4 + 0.1 * pl + hop;
    C.st = lerp(C.st, clamp(k.yr * 0.5, -0.45, 0.45), clamp(dt * 6, 0, 1)); C.lean = lerp(C.lean, C.st * 0.7 * smooth(2, 10, k.vv), clamp(dt * 4, 0, 1)); C.y = k.nuevo ? y : lerp(C.y, y, clamp(dt * 9, 0, 1)); C.x = k.x; C.z = k.z; C.h = k.h; C.v = k.vv;
    X1.set(c, (f - b) / 2.4 + 0.06 * pl + hop * 0.5, s).normalize(); Z1.set(-s, (r - l) - C.lean, c).normalize(); Y1.crossVectors(Z1, X1).normalize(); Z1.crossVectors(X1, Y1); C.q.slerp(Q2.setFromRotationMatrix(M1.makeBasis(X1, Y1, Z1)), k.nuevo ? 1 : clamp(dt * 9, 0, 1));
    V.moto.position.set(C.x, C.y, C.z); V.moto.quaternion.copy(C.q); V.swm.rotation.y = -C.st; V.inn.position.set(...V.K.seat).applyQuaternion(C.q).add(V.moto.position); V.inn.quaternion.copy(C.q); V.inn.updateMatrixWorld(true); if (k.b) postura(k, k.b.h, t);
    if (k.dist < 160 && k.vv > 5) for (let n = dt * k.vv * 3.2 + Math.random(); n > 1; n--) emit(k.x - c * 1.7 + rn(0.4), y + 0.2, k.z - s * 1.7 + rn(0.4), -c * 1.5 + rn(1.6), 1 + Math.random() * 1.6, -s * 1.5 + rn(1.6), 0.3, 0.7);
  }
  function surfista(k, dt, t) {
    const V = k.V, c = Math.cos(k.h), sn = Math.sin(k.h), y0 = surfaceH(k.x, k.z, t); let y = y0, tr = 0, tp = 0; k.pad = (k.pad + dt * 4.4 * k.rema) % (TAU * 100);
    if (k.w) {   // pegado a la pared de la ola, con la misma cuenta que cuando surfeas tú
      const P = k.sp, w = k.w, S1 = swShape(w.amp, w.pp, P.w, (k.x * P.lx + k.z * P.lz - P.l0) * P.sd), d = k.x * P.dx + k.z * P.dz - w.s; y = Math.max(y0, wallY(w.amp, S1, P.w, d) * smooth(0.1, 1.3, -groundH(k.x, k.z)) + chopH(k.x, k.z, t));
      const hd = e => Math.max(swellH(k.x + P.dx * (e - d), k.z + P.dz * (e - d)), wallY(w.amp, S1, P.w, e)), g = clamp((hd(d + 0.35) - hd(d - 0.35)) / 0.7, -1.1, 1.1), gx = g * P.dx, gz = g * P.dz; tp = Math.atan(gx * c + gz * sn); tr = -Math.atan(-gx * sn + gz * c) * 0.8 + clamp(k.yr * 0.24, -0.6, 0.6);
      if (k.dist < 120 && k.sf > 0.5 && Math.random() < dt * (18 + 30 * Math.min(1.5, Math.abs(k.yr)))) emit(k.x - c * 0.8, y + 0.06, k.z - sn * 0.8, -P.dx * 1.2 + rn(1), 0.8 + Math.random() * 1.4 * (1 + Math.abs(k.yr)), -P.dz * 1.2 + rn(1), 0.22, 0.6);
    } else tp = clamp(Math.atan((surfaceH(k.x + c * 0.7, k.z + sn * 0.7, t) - surfaceH(k.x - c * 0.7, k.z - sn * 0.7, t)) / 1.4), -0.6, 0.6);
    const z = k.nuevo ? 1 : clamp(dt * 7, 0, 1), yT = k.sf > 0.3 ? 0 : Math.PI / 2; if (!k.w && !k.nuevo) y = Math.max(y0 - 0.35, lerp(k.yy, y0, clamp(dt * 5, 0, 1))); k.yy = y; k.tp = lerp(k.tp || 0, tp, z); k.tr = lerp(k.tr || 0, tr, z); E1.set(k.tr, 0, k.tp); V.inn.quaternion.setFromAxisAngle(UP, -k.h).multiply(Q2.setFromEuler(E1)); V.inn.position.set(k.x, y + 0.02, k.z);
    k.yaw = k.nuevo ? yT : k.yaw + clamp(yT - k.yaw, -dt * 6, dt * 6); V.body.rotation.y = k.yaw; bodyLie(V.body, surfLie(k.sf)); V.inn.updateMatrixWorld(true); if (k.b) postura(k, k.b.h, t);
  }
  // los puntitos del mapa: verde, cometa · rosa, ala · blanco, surf · turquesa, moto
  const CM = { kite: '#8fe36a', wing: '#ff8f7a', surf: '#ffffff', moto: '#19c2d8' };
  function draw(g, m, W, H, r) { const T1 = Date.now() / 1000; g.lineWidth = 1; g.strokeStyle = '#0d1620'; for (const k of L) { if (k.m === 'surf' && (SPOT !== k.sp || !WAVES.on)) continue; const o = k.on ? k : lugar(k, T1, o3), [a, b] = m(o.x, o.z); if (a < 0 || b < 0 || a > W || b > H) continue; g.fillStyle = CM[k.m]; g.beginPath(); g.arc(a, b, r, 0, TAU); g.fill(); g.stroke(); } }
  return { L, tick, draw, lugar, POOL, salto };
})();
window.__GEN = GMAR;
window.__GMAR = GMAR;
