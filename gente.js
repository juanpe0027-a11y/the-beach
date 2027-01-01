'use strict';
// =====================================================================================
//  LA GENTE DEL MAR: riders de cometa, de wing, surfistas y motos de agua que andan solos por toda la costa. Su sitio sale
//  de la hora (y del viento, que también sale de la hora): en todos los móviles de la sala se ven en el mismo punto.
//  Los de cometa y wing van y vienen de través, trasluchan y a veces saltan; los surfistas esperan su turno, cogen una ola
//  y vuelven remando; las motos dan vueltas a su aire. Se apartan de ti y de los barcos. En Canet no hay olas: no hay surfistas.
//  De lejos, un muñeco sencillo; solo los más cercanos llevan un cuerpo de verdad (gente inventada).
// =====================================================================================
const GMAR = (() => {
  const rnd1 = (i, k) => windRnd(i * 7919 + 31, 300 + k), NB = FLOJO ? 4 : IS_MOBILE ? 8 : 15, LEJOS = IS_MOBILE ? 850 : 1300, CUERPO = IS_MOBILE ? 60 : 95;
  // ---- quién anda por dónde: x del centro, metros desde la orilla, media bordada (A), lo que se abre el ocho (B) y velocidad
  const L = [], pon = (m, cx, off, A, B, v) => L.push({ m, i: L.length, cx, off, A, B, v });
  for (const [x, o, A] of [[-1900, 170, 95], [-1560, 150, 80], [-1420, 250, 120], [-1010, 190, 95], [420, 210, 105], [640, 330, 130], [930, 200, 100], [1230, 270, 110]]) pon('kite', x, o, A, 9, 8.6);
  for (const [x, o, A] of [[-1740, 260, 95], [-1230, 160, 75], [-860, 260, 80], [1370, 200, 75], [780, 170, 85], [1090, 160, 75]]) pon('wing', x, o, A, 8, 6.6);
  for (const [x, o, A, B, v] of [[-1650, 420, 230, 90, 13], [-1120, 390, 190, 80, 11], [-300, 430, 170, 90, 12], [600, 520, 260, 100, 14], [1130, 440, 200, 90, 12]]) pon('moto', x, o, A, B, v);
  if (window.__KTR) for (const q of KITERS.lista) L.push({ ...q, k0: L.length, i: L.length, g: q.g, tur: true, cx: KITERS.G[q.g].E[0], off: 0, A: 58, B: 9, v: 8.6 });   // los grupos de la arena (kiters.js)
  // surfistas: ocho por zona de olas; cada uno coge una de cada ocho
  const NS = 8, T0 = 6, DUR = 20, VUELTA = 76;
  for (const P of SPOTS) for (let k = 0; k < NS; k++) L.push({ m: 'surf', i: L.length, sp: P, k, e0: 9 + 9 * rnd1(L.length, 1), fuera: 6 + 14 * rnd1(L.length, 2), lado: -14 + 30 * rnd1(L.length, 3) });

  // ---- el recorrido en ocho, con la distancia ya medida: así van a la velocidad que toca y frenan en las trasluchadas
  const N = 160;
  function ocho(k) {
    const M = new Float32Array(N + 1); let s = 0, px = 0, py = 0;
    for (let i = 1; i <= N; i++) { const f = i / N * TAU, x = k.A * Math.sin(f), y = -k.B * Math.sin(2 * f), v = k.v * (1 - 0.42 * Math.pow(Math.abs(Math.sin(f)), 14)); s += Math.hypot(x - px, y - py) / v; M[i] = s; px = x; py = y; }
    k.T = M; k.per = s; k.f0 = k.tur ? 0 : rnd1(k.i, 4) * s;
  }
  // el reloj de cada kiter: a veces se le cae la cometa al agua (15 s) y mientras no avanza. X: por dónde va del recorrido; k.cae: segundos desde que se cayó, o −1
  const CAE = 15, FR = 1.2, pierde = s => s <= 0 ? 0 : s < FR ? s * s / (2 * FR) : s < CAE - FR ? s - FR / 2 : s < CAE ? CAE - FR - (CAE - s) ** 2 / (2 * FR) : CAE - FR, RJ = { X: 0, cae: -1 };
  function reloj(k, t) {
    RJ.cae = -1; const M = k.per / 2, x = t + k.f0; if (k.m !== 'kite' || k.tur) { RJ.X = x; return x; }
    const V = 5, B = V * k.per + CAE - FR, n = Math.floor(x / B), r = x - n * B, f = M * (2 + Math.floor(windRnd(n * 3 + k.i, 91) * (2 * V - 2)) - 0.25); if (r > f && r < f + CAE) RJ.cae = r - f; return RJ.X = n * V * k.per + r - pierde(r - f);
  }
  function nav(k, t, o) {   // los del grupo, en el agua: salen de la orilla, dan vueltas y vuelven
    const [c, u] = KITERS.vuelta(k, t), s = u - KITERS.T0.nav, S = KITERS.NAV, G = KITERS.G[k.g], w = smooth(0, 22, s) * (1 - smooth(S - 22, S, s)), id = c.n * 7 + k.i; RJ.cae = -1; let x = s;
    if (windRnd(id, 93) < (k.p.sal > 1.5 ? 0.25 : 0.5)) { const f = k.per / 2 * (2 + Math.floor(windRnd(id, 94) * 2) - 0.25); if (s > f && s < f + CAE) RJ.cae = s - f; x = s - pierde(s - f); }
    const f = fase(k, x), a = k.A * Math.sin(f), b = -k.B * Math.sin(2 * f), L = 11 * k.n, i = k.i; k.sem = c.n * 37; k.pw = w; RJ.X = x;
    o.x = G.E[0] + w * (G.mar[0] + G.out[0] * L + 9 * Math.sin(t / 37 + i) + WIND.E0.x * a + WIND.D.x * b); o.z = G.E[1] + w * (G.mar[1] + G.out[1] * L + 5 * Math.sin(t / 71 + i) + WIND.E0.z * a + WIND.D.z * b); return o;
  }
  function fase(k, t) { const u = ((t % k.per) + k.per) % k.per; let a = 0, b = N; while (b - a > 1) { const m = (a + b) >> 1; if (k.T[m] <= u) a = m; else b = m; } return (a + (u - k.T[a]) / (k.T[b] - k.T[a])) / N * TAU; }
  for (const k of L) { if (k.m === 'surf' || k.m === 'ayuda') continue; const z = shoreZ(k.cx); k.cz = (z > 900 ? 0 : z) - k.off; if (k.m !== 'moto') ocho(k); }
  // el punto de cada uno a una hora: deja en o la x, la z y lo que esté haciendo
  function lugar(k, t, o) {
    if (k.m === 'surf') return olas(k, t, o); if (k.tur) return KITERS.lugar(k, t, o) || nav(k, t, o);
    const i = k.i, ox = 45 * Math.sin(t / 83 + i * 1.7) + 25 * Math.sin(t / 37 + i), oz = 16 * Math.sin(t / 71 + i * 2.3);
    if (k.m === 'moto') { const a = t * k.v / k.A + i * 2; o.x = k.cx + ox + k.A * (0.7 * Math.sin(a) + 0.3 * Math.sin(2.3 * a + i)); o.z = k.cz + oz + k.B * (0.7 * Math.sin(1.6 * a + i) + 0.3 * Math.sin(3.1 * a)); return o; }
    const f = fase(k, reloj(k, t)), u = k.A * Math.sin(f), w = -k.B * Math.sin(2 * f); o.x = k.cx + ox + WIND.E0.x * u + WIND.D.x * w; o.z = k.cz + oz + WIND.E0.z * u + WIND.D.z * w; return o;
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
  const CW = [['#1c9fd8', '#0f6f9c', 0xf2f4f3, 0x15324a], ['#ffc21c', '#d99a00', 0x24282c, 0x24282c], ['#ff7a1a', '#cc5808', 0xf2f4f3, 0x24282c], ['#f4f5f2', '#c9d0cf', 0xe02d6b, 0xe02d6b], ['#7a3fc4', '#56269a', 0xffb21e, 0x24282c], ['#18b48a', '#0f8464', 0x24282c, 0xf2c400]];
  const ROPA = [   // el resto de la gente del agua: licra, bañador y arnés; caras inventadas
    { k: 'kitero', t: 'largo', l: [0.02, 0.022, 0.026], l2: [0.02, 0.24, 0.3], b: [0, 0, 0], b2: [0, 0, 0], a: [0.02, 0.3, 0.4], p: [0.3, 0.19, 0.11], c: 'short01' },
    { k: 'kitera', t: 'corto', l: [0.3, 0.03, 0.09], l2: [0.03, 0.03, 0.04], b: [0, 0, 0], b2: [0, 0, 0], a: [0.4, 0.05, 0.12], p: [0.4, 0.24, 0.14], tz: [0.9, 0.8, 0.72] },
    { k: 'kitero', t: 'corta', l: [0.5, 0.3, 0.03], l2: [0.04, 0.045, 0.05], b: [0.04, 0.045, 0.05], b2: [0.5, 0.3, 0.03], a: [0.5, 0.3, 0.03], p: [1.3, 0.8, 0.4], c: 'short02' },
    { k: 'kitero2', t: 'licra', l: [0.04, 0.16, 0.12], l2: [0.03, 0.035, 0.04], b: [0.3, 0.27, 0.2], b2: [0.04, 0.16, 0.12], a: [0.1, 0.3, 0.2], p: [0.5, 0.45, 0.4], c: 'short02' },
    { k: 'kitero', t: 'torso', l: [0, 0, 0], l2: [0, 0, 0], b: [0.03, 0.08, 0.24], b2: [0.5, 0.52, 0.54], z: [0.4, 0.42, 0.44], a: [0.06, 0.16, 0.45], p: [0.16, 0.1, 0.06], c: 'short01', tz: [0.78, 0.66, 0.57] },
  ];
  const SK = 0xb98262, MM = MAT(0xffffff, 0.75, 0, { vertexColors: true }), GM = {}, cap = (r, l, c, p, q = [0, 0, 0]) => [new T.CapsuleGeometry(r, l, 3, 7), c, p, q];
  const muneco = (c1, c2, sit) => mergeParts(sit
    ? [cap(0.15, 0.32, c1, [0, 1.2, -0.02]), [new T.SphereGeometry(0.115, 9, 7), SK, [0, 1.66, 0.08]], ...[-1, 1].flatMap(s => [cap(0.075, 0.34, c2, [s * 0.19, 0.86, 0.06], [-0.9, 0, s * 0.35]), cap(0.055, 0.32, c2, [s * 0.3, 0.6, 0.12]), cap(0.045, 0.42, c1, [s * 0.28, 1.27, 0.18], [-1.0, 0, s * 0.2])])]
    : [cap(0.15, 0.34, c1, [0, 1.12, -0.1]), [new T.SphereGeometry(0.115, 9, 7), SK, [0, 1.55, -0.04]], ...[-1, 1].flatMap(s => [cap(0.08, 0.66, c2, [s * 0.2, 0.5, 0], [0, 0, s * 0.28]), cap(0.045, 0.42, c1, [s * 0.2, 1.28, 0.22], [-1.25, 0, s * 0.15])])]);
  const figura = (i, sit) => { const j = i % 4; return GM[(sit ? 's' : 'p') + j] ||= muneco([0x20262c, 0xc8322a, 0x1f7fd0, 0xe0a81c][j], 0x20262c, sit); };
  const TW = {}, TB = {}, CK = Object.keys(COMETAS.D);
  function ala(q) {
    const j = q % CW.length, C = CW[j], ink = j === 1 || j === 3 ? '#0d1620' : '#ffffff'; if (!TW[j]) { WING_DESIGNS.__g = { size: ['4', '5', '3.5', '4.5', '5.5', '6'][j], cloth: C[0], dark: C[1], ink, num: ink, dots: 'rgba(255,255,255,.3)', le: C[2], mid: C[3] }; try { TW[j] = makeWingFor('__g'); } finally { delete WING_DESIGNS.__g; } }
    return TW[j].clone(true);
  }
  function tabla(m, j, tb) { const id = tb || (m === 'kite') ? tb || Object.keys(KITE_BOARDS)[j % 6] : m === 'wing' ? ['turquesa', 'blanca'][j % 2] : Object.keys(SURFS)[(j * 5) % 12], q = TB[m + id] ||= m === 'kite' ? makeKiteBoard(id) : m === 'wing' ? makeFoilBoard(1.4, 0.6, 0.1, id) : makeSurf(id), o = q.clone(true); o.visible = true; return o; }
  function monta(k) {
    const j = k.i, V = k.V = { inn: new T.Group(), body: new T.Group() }; V.inn.add(V.body); V.body.rotation.order = 'YXZ'; V.far = new T.Mesh(figura(j, k.m === 'moto'), MM); V.body.add(V.far); if (k.sz) V.body.scale.set(k.sz[0], k.sz[1], k.sz[0]);
    if (k.m === 'kite') { V.kite = COMETAS.nueva(k.p ? k.p.cometa : CK[j % CK.length]); V.barra = new T.Mesh(KITE.bar.geometry, KITE.bar.material); V.barra.visible = false; scene.add(V.barra); } else if (k.m === 'wing') { V.wing = ala(j); V.wing.visible = true; V.body.add(V.wing); }
    if (k.m === 'moto') { const c = SILMOT.L[(j + 1) % 4]; V.moto = c.m.g.clone(true); V.moto.visible = true; V.swm = V.moto.children[V.moto.children.length - 1]; V.K = c.K; V.body.rotation.y = Math.PI / 2; scene.add(V.moto); V.car = { K: c.K, q: new T.Quaternion(), x: 0, y: 0, z: 0, h: 0, v: 0, st: 0, lean: 0 }; }
    else if (k.m !== 'ayuda' && k.m !== 'grupo') { V.board = tabla(k.m, j, k.p && k.p.tabla); V.inn.add(V.board); }
    if (IS_MOBILE) for (const o of [V.inn, V.kite, V.moto]) if (o) o.traverse(q => { q.castShadow = false; });
    scene.add(V.inn);
  }
  const ver = (V, v) => { V.inn.visible = v; if (V.kite) { V.kite.visible = v; V.barra.visible = false; } if (V.moto) V.moto.visible = v; };
  const POOL = [];   // los cuerpos: { h, k } — se dan a los que tienes más cerca
  function cuerpo(p) { const h = p ? KITERS.cuerpo(p) : window.__KTR ? KITERS.cuerpo(ROPA[POOL.length % ROPA.length]) : null; if (!h) return null; if (IS_MOBILE) h.root.traverse(o => { if (o.isMesh) o.castShadow = false; }); const q = { h, k: null, p }; POOL.push(q); return q; }

  // ---- las líneas de todas las cometas y las estelas de todos: un dibujo cada cosa
  const LT = 9, lg = new T.BufferGeometry(), lp = new Float32Array(L.filter(k => k.m === 'kite').length * 4 * LT * 6), lc = new Float32Array(lp.length);
    lg.setAttribute('position', new T.BufferAttribute(lp, 3)); lg.setAttribute('color', new T.BufferAttribute(lc, 3));
    const lines = new T.LineSegments(lg, new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.65 })); lines.frustumCulled = false;
    scene.add(lines);
  const EN = 14, EM = 12, eg = new T.BufferGeometry(), ep = new Float32Array(EM * EN * 6), ec = new Float32Array(EM * EN * 8).fill(1), ei = [];
  for (let m = 0; m < EM; m++) for (let i = 0; i < EN - 1; i++) { const a = (m * EN + i) * 2; ei.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  eg.setAttribute('position', new T.BufferAttribute(ep, 3)); eg.setAttribute('color', new T.BufferAttribute(ec, 4)); eg.setIndex(ei);
  const est = new T.Mesh(eg, new T.MeshBasicMaterial({ color: 0xf4fbfc, vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })); est.frustumCulled = false; est.renderOrder = 2; scene.add(est);
  const o1 = {}, o2 = {}, o3 = {}, W = { sp: 0, gait: 0, cr: 0, carry: 0, right: 0, kg: 0 };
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
        const air = k.air > 0; Object.assign(R, { yaw: k.yaw, power: air ? 0.9 : 0.75, v: k.vv, charge: k.chg || 0, state: k.hun > 0.5 ? 'fallen' : air ? 'air' : 'ride', air: air ? { grab: 0 } : null, surge: 0, surf: k.sf || 0, pad: k.pad, padK: k.rema || 0, padS: 1, sw: null, yr: k.yr, wipe: 0 }); GAME.mode = k.m === 'surf' ? 'sup' : k.m; if (k.m === 'surf') GEAR.sb = 's_fina';
        computePose(t + k.i); if (k.grab > 0.01) { const sb = Math.cos(k.yaw) >= 0 ? 1 : -1; J.aB.lerp(V.body.worldToLocal(V.board.localToWorld(P1.set(-0.08 * sb, 0.12, 0.2 * k.s))), k.grab); J.eB.lerpVectors(J.sB, J.aB, 0.5).add(P1.set(-0.04, -0.05, 0)); J.ch.y -= 0.12 * k.grab; J.hd.y -= 0.1 * k.grab; }
        if (V.wing) { V.wing.position.copy(WING.g.position); V.wing.quaternion.copy(WING.g.quaternion); }
      }
      if (h) poseHuman(h, J);
    } finally { for (const q of RK) R[q] = sv[q]; GAME.mode = sm; GEAR.sb = gsb; WK.mix = mx; WING.g.position.copy(wp); WING.g.quaternion.copy(wq); PADDLE.position.copy(pp); PADDLE.quaternion.copy(pq); WING.handles.forEach((o, i) => { o.position.z = hz[i]; }); }
  }
  // ---- los saltos: en medio de la bordada, algunas sí y otras no (lo decide la hora)
  function salto(k, T1) {
    k.air = k.roll = k.chg = k.spin = k.grab = k.loop = 0; k.cae = -1; const kt = k.m === 'kite', X = reloj(k, T1), sal = k.sal || 1; if (k.tur) { nav(k, T1, o3); if (k.pw < 0.97) return 0; } k.cae = RJ.cae; if (RJ.cae >= 0) return 0;
    const u = (k.tur ? RJ.X : X) / k.per * 2 + 0.5, h = Math.floor(u), q = (u - h) * k.per / 2, se = h + (k.sem || 0), r = windRnd(se * 5 + k.i * 101, 77); if (r > (kt ? 0.55 + 0.2 * sal : 0.34)) return 0;   // q: segundos desde la última trasluchada
    const H = kt ? Math.min(15, (2.5 + 5.2 * windRnd(se + k.i * 13, 78)) * sal) : 0.9 + 2.5 * r, D = kt ? 1.5 + 0.34 * H : 1.25, t0 = k.per / 4 - D / 2 + (r - 0.3) * 6, a = (q - t0) / D; if (a <= 0) k.chg = smooth(-0.6, -0.05, q - t0); if (a <= 0 || a >= 1) return 0;
    k.air = a; if (kt) {   // los trucos: mortal atrás o adelante, giro, grab, y kiteloop; siempre una sola vuelta
      const q = Math.floor(windRnd(se * 3 + k.i, 79) * 6), v = smooth(0.12, 0.85, a), g = smooth(0.15, 0.3, a) * (1 - smooth(0.65, 0.82, a));
        if (q === 0 || q === 4) k.roll = TAU * v; else if (q === 1) k.roll = -TAU * v; else if (q === 2) k.spin = TAU * v;
        else if (q === 3 || H < 4) k.grab = g; else { k.loop = v; k.grab = g; }
      if (q === 4) k.grab = g;
    } return 4 * H * a * (1 - a);
  }
  // ---- se apartan: de ti, de los demás jugadores, de los barcos y entre ellos. EV: [x, z, radio]
  const EV = [], add = (x, z, r) => EV.push([x, z, r]);
  function estorbos() {
    EV.length = 0; if (R.state !== 'walk' || inCar()) add(R.x, R.z, 7);
    { const q = __TW.TRK; add(q.x, q.z, 11); if (Math.abs(q.v || 0) > 1) for (const d of [10, 19]) add(q.x - Math.sin(q.h) * d, q.z - Math.cos(q.h) * d, 8); } add(KET.S.x, KET.S.z, 15); if (window.__PES) add(PES.S.x, PES.S.z, 9); if (window.__BUC) for (const b of BUC.B) add(b.x, b.z, 12);
    for (const M of MOTOS) if (!M.onT) add(M.x, M.z, 6); for (const M of [...SILMOT.L, ...(window.__ZOD ? [ZOD.c] : [])]) if (M.who) add(M.x, M.z, 6); for (const p of PIR.L) add(p.x, p.z, 5);
    for (const id in NET.peers) { const s = NET.peers[id].st; if (s && s.p && s.s !== 3) add(s.x, s.z, 6); }
  }
  function empuja(k, dx, dz, r, hx, hy, dt) {
    const d = Math.hypot(dx, dz), Z = r + (k.m === 'surf' ? 1 : k.vv * 1.3); if (d > Z || d < 1e-3) return; const ah = -(dx * hx + dz * hy), la = -dx * hy + dz * hx; if (ah < -r && k.m !== 'surf') return;   // ya lo ha pasado
    const p = 9 * dt * (1 - d / Z), s = Math.abs(la) < r ? Math.sign(la) || 1 : 0; k.ox -= hy * s * p * 1.4; k.oz += hx * s * p * 1.4; if (d < r) { k.ox += dx / d * p; k.oz += dz / d * p; }
  }
  function aparta(k, dt) {
    const f = Math.exp(-dt * 0.35), hx = Math.cos(k.h), hy = Math.sin(k.h); k.ox *= f; k.oz *= f; const x = k.px + k.ox, z = k.pz + k.oz;
    for (const [bx, bz, r] of EV) empuja(k, x - bx, z - bz, r, hx, hy, dt);
    for (const q of L) if (q !== k && q.on && !q.tie) empuja(k, x - q.x, z - q.z, q.m === 'surf' || k.m === 'surf' ? 2.2 : 6, hx, hy, dt);
    const l = Math.hypot(k.ox, k.oz); if (l > 26) { k.ox *= 26 / l; k.oz *= 26 / l; }
  }

  // ---- cada fotograma
  const P1 = V3(), P2 = V3(), Q1 = new T.Quaternion(), Q2 = new T.Quaternion(), E1 = new T.Euler(0, 0, 0, 'YXZ'), M1 = new T.Matrix4(), X1 = V3(), Y1 = V3(), Z1 = V3(), rn = a => (Math.random() - 0.5) * a;
  for (const k of L) Object.assign(k, { sal: k.p ? k.p.sal : 0.8 + 0.5 * rnd1(k.i, 11), sz: k.p ? k.p.sz : [[1, 1], [1.17, 0.93], [0.97, 1.08], [1.04, 0.97], [0.98, 1.03]][k.i % 5], cae: -1, hun: 0, sen: 0, F: V3(1, 0, 0), ox: 0, oz: 0, h: 0, yaw: 0, yr: 0, vv: 0, x: 0, z: 0, pad: rnd1(k.i, 9) * 6, on: false, nuevo: true, b: null });
  let nf = 0;
  function tick(dt, t) {
    if (dt <= 0) return; nf++; const T1 = Date.now() / 1000, cx = camera.position.x, cz = camera.position.z; let hecho = false, nl = 0; estorbos();
    for (const k of L) {
      if (k.m === 'surf' && (SPOT !== k.sp || !WAVES.on)) { if (k.on) { k.on = false; ver(k.V, false); } k.nuevo = true; continue; }
      lugar(k, T1, o1); k.px = o1.x; k.pz = o1.z; k.dist = Math.hypot(o1.x + k.ox - cx, o1.z + k.oz - cz);
      if (k.dist > LEJOS * (k.m === 'surf' ? 0.55 : 1)) { if (k.on) { k.on = false; ver(k.V, false); } k.nuevo = true; k.ox = k.oz = 0; continue; }
      if (!k.V) { if (hecho || !RIDERS.kai && !RIDERS.leo) continue; hecho = true; monta(k); }   // uno por fotograma, para que no dé tirones
      if (!k.on) { ver(k.V, true); k.on = true; } if (k.p && nf % 30 === 0) KITERS.modelo(k.p.k);
      k.sf = o1.sf; k.rema = o1.rema; k.w = o1.w; k.dd = o1.dd;
      // rumbo y velocidad: de dónde está a dónde estará
      lugar(k, T1 + 0.12, o2); const vx = (o2.x - k.px) / 0.12, vz = (o2.z - k.pz) / 0.12, v = Math.hypot(vx, vz); k.vv = v; let h = v > 0.25 ? Math.atan2(vz, vx) : k.h;
      if (k.tur && o1.tie) { tierra(k, dt, t); k.nuevo = false; if (k.V.kite && o1.m < 1.98) nl = lineas(k, nl); continue; } k.tie = false;
      if (k.m === 'surf') { const q = k.sp; if (k.w) { const sh = clamp(1.1 + k.dd * 1.3, -3.4, 5.5); h = Math.atan2(q.sd * 5 * q.lz + sh * q.dz, q.sd * 5 * q.lx + sh * q.dx); } else if (v < 0.25) h = Math.atan2(-q.dz, -q.dx); }
      const mr = k.m === 'moto' ? 2.2 : k.m === 'surf' ? k.w ? 7 : 1.6 : 1.9, dh = k.nuevo ? angDiff(k.h, h) : clamp(angDiff(k.h, h) * clamp(dt * 7, 0, 1), -mr * dt, mr * dt); k.h += dh; k.yr = k.nuevo ? 0 : lerp(k.yr, clamp(dh / dt, -2.5, 2.5), clamp(dt * 6, 0, 1));
      aparta(k, dt); PEL.marQuieto(k, dt); let x = k.px + k.ox, z = k.pz + k.oz; if (k.tur && k.pw < 0.7 || groundH(x, z) > -0.7) { x = k.px; z = k.pz; k.ox *= 0.8; k.oz *= 0.8; } k.x = x; k.z = z;
      if (k.m === 'moto') moto(k, dt, t); else if (k.m === 'surf') surfista(k, dt, t); else vela(k, dt, t, T1); PEL.marPose(k, dt);
      k.nuevo = false; if (k.V.kite) nl = lineas(k, nl);
    }
    lg.setDrawRange(0, nl); lg.attributes.position.needsUpdate = lg.attributes.color.needsUpdate = true; lines.visible = nl > 0;
    const E = L.filter(k => k.on && k.m !== 'surf' && !k.tie && k.dist < (IS_MOBILE ? 260 : 480)).sort((a, b) => a.dist - b.dist).slice(0, IS_MOBILE ? 6 : EM); E.forEach((k, m) => estela(m, k, t, T1)); eg.setDrawRange(0, E.length * (EN - 1) * 6); est.visible = E.length > 0; eg.attributes.position.needsUpdate = eg.attributes.color.needsUpdate = true;
    if (nf % 20 === 0) reparte();
  }
  function reparte() {   // los cuerpos de verdad, para los que están más cerca
    const C = L.filter(k => k.on && k.dist < CUERPO).sort((a, b) => a.dist - b.dist).slice(0, NB); let hecho = false;
    for (const p of POOL) if (p.k && !C.includes(p.k)) { p.k.b = null; p.k.V.body.remove(p.h.root); p.k = null; }
    for (const k of C) if (!k.b) {   // cada uno del grupo tiene el suyo; los demás, el que esté libre
      let p = POOL.find(q => !q.k && q.p === k.p); if (!p && !hecho && (k.p || POOL.filter(q => !q.p).length < NB)) { p = cuerpo(k.p); hecho = true; } if (!p) continue; p.k = k; k.b = p; k.V.body.add(p.h.root); }
    for (const k of L) if (k.V) k.V.far.visible = !k.b;
  }
  function vela(k, dt, t, T1) {
    const V = k.V, kt = k.m === 'kite', H = P1.set(Math.cos(k.h), 0, Math.sin(k.h)), cr = H.x * WIND.D.z - H.z * WIND.D.x; if (Math.abs(cr) > 0.1 || !k.s) k.s = Math.sign(cr) || 1;
    const yT = k.s > 0 ? 0 : Math.PI, was = k.air > 0, up = salto(k, T1), hun = k.hun = k.cae < 0 ? 0 : smooth(0.2, 1.4, k.cae) * (1 - smooth(12.4, 14, k.cae)), sy = surfaceH(k.x, k.z, t), y = sy + 0.02 - 0.72 * hun + (kt ? 0 : FOIL_H * smooth(3.0, 4.2, k.vv)) + up; k.yaw = k.nuevo ? yT : k.yaw + clamp(yT - k.yaw, -dt * 5, dt * 5);
    E1.set((-k.s * 0.12 * clamp(k.vv / 10, 0, 1) * (kt ? 1 : 0.5) + k.yr * 0.22) * (up ? 0.3 : 1) - k.s * k.roll, k.spin, (up ? 0.16 : 0) - 0.5 * k.s * hun); Q1.setFromAxisAngle(UP, -k.h).multiply(Q2.setFromEuler(E1));
    V.inn.quaternion.copy(Q1); V.inn.position.set(k.x, y + 0.9, k.z).sub(P2.set(0, 0.9, 0).applyQuaternion(Q1)); V.body.rotation.y = k.yaw; V.board.visible = k.dist < 380; if (k.tur) { V.board.position.multiplyScalar(k.nuevo ? 0 : Math.exp(-dt * 12)); V.board.quaternion.slerp(Q2.identity(), k.nuevo ? 1 : clamp(dt * 12, 0, 1)); if (V.board.position.lengthSq() > 0.3) { V.board.position.set(0, 0, 0); V.board.quaternion.identity(); } } V.inn.updateMatrixWorld(true);
    if (k.b || k.dist < 260 && (nf + k.i) % 3 === 0 || k.nuevo) postura(k, k.b && k.b.h, t);
    if (k.dist < 140) {
      if (kt && !up && Math.random() < dt * (12 + k.vv * 2.4)) emit(k.x - H.x * 0.6 - WIND.D.x * 0.2, sy + 0.05, k.z - H.z * 0.6 - WIND.D.z * 0.2, -WIND.D.x + rn(1), 1 + Math.random() * 1.5, -WIND.D.z + rn(1), 0.28, 0.8);
      if (was && !up) { for (let i = 0; i < 26; i++) emit(k.x + rn(1), sy + 0.1, k.z + rn(1), rn(4) + H.x * 2, 1 + Math.random() * 2.4, rn(4) + H.z * 2, 0.32, 0.8); if (k.dist < 60 && GAME.running) sfxSplash(0.35 * (1 - k.dist / 60)); }
    }
    k.una = false; if (!kt) return;   // la cometa, en su lado de la ventana; en la trasluchada pasa por arriba y en el salto sube
    const c = clamp((H.x * WIND.E0.x + H.z * WIND.E0.z) * 1.7, -1, 1), q = k.kx = k.nuevo ? c : lerp(k.kx ?? c, c, clamp(dt * 1.6, 0, 1)), a1 = k.air ? Math.sin(Math.PI * k.air) : 0;
    const el = Math.min(1.5, lerp(1.15, 0.52, Math.abs(q)) + 0.03 * Math.sin(t * 0.9 + k.i) + 0.55 * a1 + 0.12 * k.chg) - 0.35 * Math.sin(Math.PI * k.loop); cuelga(k, q * 0.74 * (1 - 0.45 * a1), el, q * 1.25 * (1 - 0.7 * a1) + TAU * k.loop * k.s, dt, t);
    if (k.cae >= 0) {   // se le cae: la cometa se posa en el agua, flota, la pone de lado y la vuelve a subir
      const s = k.cae, m = s < 2.4 ? 2 * ease(s / 2.4) : s < 8.5 ? 2 : s < 10.8 ? 2 - ease((s - 8.5) / 2.3) : 1 - ease((s - 11) / 2.4), B = k.mano, sd = Math.sign(q) || 1; P2.copy(B).addScaledVector(WIND.D, 15).addScaledVector(WIND.E0, sd * 9);
      COMETAS.posa(V.kite, m, B, P2, WIND.F); if (k.dist < 200) { if (k.sp0 !== 1 && s > 1.9 && s < 4) { k.sp0 = 1; salpica(P2.x, P2.z, 40, 6); if (k.dist < 70 && GAME.running) sfxSplash(0.4 * (1 - k.dist / 70)); if (k.dist < 45) TR.habla(k, ['¡Se me ha caído!', '¡Uy, la cometa!', '¡Al agua!']); } if (s > 9 && s < 12 && Math.random() < dt * 40) salpica(P2.x, P2.z, 1, 4); }
    } else k.sp0 = 0;
  }
  const salpica = (x, z, n, r) => { const y = surfaceH(x, z, GAME.t); for (let i = 0; i < n; i++) emit(x + rn(r), y + 0.05, z + rn(r), rn(2), 1 + Math.random() * 2, rn(2), 0.3, 0.8); };
  // la cometa en el aire: a, lado de la ventana (−1 … 1); el, altura; psi, hacia dónde mira el morro. Y la barra, en sus manos
  function cuelga(k, a0, el, psi, dt) {
    const V = k.V, B = k.mano ||= V3(), z = k.nuevo ? 1 : clamp(dt * 3.5, 0, 1), a = (k.ka = lerp(k.ka ?? a0, a0, z)) * Math.PI / 3; el = k.ke = lerp(k.ke ?? el, el, z);
    if (k.b && k.b.h.knuckL) { const h = k.b.h; if (k.una) h.knuckR.getWorldPosition(B); else { h.knuckL.getWorldPosition(B); B.add(h.knuckR.getWorldPosition(P2)).multiplyScalar(0.5); } } else V.body.localToWorld(B.set(0, 1.28, 0.42));
    V.kite.position.copy(B).addScaledVector(WIND.D, Math.cos(a) * LINE * Math.cos(el)).addScaledVector(WIND.E0, Math.sin(a) * LINE * Math.cos(el)); V.kite.position.y += LINE * Math.sin(el);
    Z1.subVectors(V.kite.position, B).normalize(); X1.copy(WIND.E0).addScaledVector(Z1, -WIND.E0.dot(Z1)).normalize(); Y1.crossVectors(X1, Z1).multiplyScalar(Math.cos(psi)).addScaledVector(X1, Math.sin(psi)).normalize(); X1.crossVectors(Y1, Z1); Y1.crossVectors(Z1, X1);
    V.kite.quaternion.setFromRotationMatrix(M1.makeBasis(X1, Y1, Z1)); V.kite.updateMatrixWorld(true); if (k.cae < 0 && !k.tie) KITE.forma(V.kite, 0);
      V.barra.visible = !!k.b && k.dist < 60; if (V.barra.visible) { V.barra.position.copy(B); X1.set(-Math.sin(k.h), 0, Math.cos(k.h));
      if (!k.una) X1.set(Math.cos(k.yaw), 0, -Math.sin(k.yaw)).applyQuaternion(V.inn.quaternion);
      ARNES.giraBarra(V.barra, X1.normalize(), Z1.subVectors(V.kite.position, B)); }
  }
  // ---- en tierra: andando con la tabla, sentado con los demás, subiendo o bajando la cometa, o sujetándosela a otro (kiters.js dice qué toca)
  const TP = V3(), TQ = new T.Quaternion();
  function tierra(k, dt, t) {
    const V = k.V, o = o1; k.zk = Math.max(0, (k.zk || 0) - dt); k.tie = true; k.et = o.et; k.ox = k.oz = 0; k.cae = -1; k.air = k.hun = 0; k.una = true; let x = k.px, z = k.pz; const d = Math.hypot(x - k.x, z - k.z), pas = k.nuevo || d > 3; if (pas) { k.x = x; k.z = z; }
    const ha = o.mira ?? (k.vv > 0.15 ? Math.atan2(o2.z - k.pz, o2.x - k.px) : k.h); k.h += pas ? angDiff(k.h, ha) : clamp(angDiff(k.h, ha) * clamp(dt * 8, 0, 1), -5 * dt, 5 * dt); k.x = x; k.z = z;
    k.vp = lerp(k.vp || 0, k.vv, clamp(dt * 8, 0, 1)); k.gait = (k.gait || 0) + (k.vp > 0.05 ? gaitRate(k.vp) * dt : 0); k.sen = pas ? o.sen : k.sen + clamp(o.sen - k.sen, -dt / 1.1, dt / 1.1); k.cc1 = lerp(k.cc1 || 0, o.cr || 0, clamp(dt * 8, 0, 1));
    const g = groundH(x, z), y = lerp(g, Math.max(g, surfaceH(x, z, t) - 0.9), 0.6) * (1 - o.pie) + o.pie * (surfaceH(x, z, t) + 0.02); k.yaw = lerp(Math.PI / 2, k.s > 0 ? 0 : Math.PI, o.pie || 0); k.s ||= 1;
    V.inn.position.set(x, y, z); V.inn.quaternion.setFromAxisAngle(UP, -k.h); V.body.rotation.y = k.yaw; V.body.position.y = 0; V.inn.updateMatrixWorld(true); if (V.far.visible) V.far.scale.y = 1 - 0.45 * k.sen;
    let oc = null; if (o.ay) oc = L.find(q => q.tur && q.g === k.g && q.n === o.ay.i && q.m === 'kite');
    if (k.b) {
      const kt = oc && oc.V && oc.V.kite, m = oc ? oc.mm ?? 2 : 0; if (oc) k.cc1 = lerp(k.cc1, 0.6 * clamp(m - 1, 0, 1) * (o.ag || 0), clamp(dt * 8, 0, 1)); Object.assign(W, { sp: k.vp, gait: k.gait, cr: k.cc1, kg: o.et === 'aBarra' || o.et === 'aDejar' ? 1 : 0.7, carry: o.tb === 1 ? 1 : 0, right: k.m === 'kite' && /^(aBarra|sube|alAgua|monta|pisa|aTierra|baja|aDejar)$/.test(o.et) ? 1 : 0 });
      k.cy1 = lerp(k.cy1 ?? W.carry, W.carry, clamp(dt * 5, 0, 1)); W.carry = k.cy1; k.cy2 = lerp(k.cy2 ?? W.right, W.right, clamp(dt * 5, 0, 1)); W.right = k.cy2; k.ha = lerp(k.ha || 0, o.ha || 0, clamp(dt * 6, 0, 1)); k.ja = lerp(k.ja || 0, k.vp > 0.2 ? 0 : o.jarra || 0, clamp(dt * 4, 0, 1)); KITERS.pose(k.b.h, V.body, W, { sen: k.sen, ha: k.ha, ja: k.ja, i: k.n, pul: o.pul, ag: o.ay ? o.ag : undefined, idx: o.ay ? o.ay.o.i : 0, kite: kt }, t);
    }
    if (V.board) {   // la tabla: en la mano, en los pies o en la arena
      const G = KITERS.G[k.g], D = G.D[k.n]; if (o.tb === 1) { TP.set(0.36, 0.66 - 0.3 * k.cc1, 0.05).applyQuaternion(V.body.quaternion); TQ.copy(V.body.quaternion).multiply(Q_KHAND); if (o.pie) { TP.multiplyScalar(1 - o.pie); TQ.slerp(Q2.identity(), o.pie); } V.inn.localToWorld(TP); TQ.premultiply(V.inn.quaternion); }
      else { const c = Math.cos(k.h), s = Math.sin(k.h); if (o.tb === 2) TP.set(D[0], 0, D[1]); else TP.set(x + s * 0.75 + c * 0.2, 0, z - c * 0.75 + s * 0.2); TP.y = groundH(TP.x, TP.z) + 0.05; TQ.setFromAxisAngle(UP, o.tb === 2 ? -0.5 * k.n - 1 : -k.h); }
      const r = pas ? 1 : clamp(dt * 9, 0, 1), P = k.bp ||= TP.clone(), Q = k.bq ||= TQ.clone(); if (o.tb === 1 && k.tb1 > 0.5 || pas) { P.copy(TP); Q.copy(TQ); } else { P.lerp(TP, r); Q.slerp(TQ, r); } k.tb1 = o.tb === 1 ? (k.tb1 || 0) + dt : 0; V.board.position.copy(V.inn.worldToLocal(P1.copy(P))); V.board.quaternion.copy(V.inn.quaternion).invert().multiply(Q); V.board.visible = k.dist < 200;
    }
    if (V.kite) {
      const K = KITERS.G[k.g].K[k.n], pr = PRESTA.mia(k) && o.m > 1.98; k.mm = o.m; V.kite.visible = !pr; if (pr && o.tb === 2 && V.board) V.board.visible = false;   // si la llevas tú
      V.barra.visible = false; k.F.lerp(o.m > 1.98 ? WIND.F : o.F, k.nuevo ? 1 : clamp(dt * 2, 0, 1)); P2.set(K[0], 0, K[1]);
      if (o.m < 1.98) { cuelga(k, Math.sign((K[0] - x) * WIND.E0.x + (K[1] - z) * WIND.E0.z) * 0.3 || 0.3, 1.2, 0.15, dt); P2.set(K[0], 0, K[1]); COMETAS.posa(V.kite, o.m, k.mano, P2, k.F); if (o.m > 0.2 && o.m < 0.9 && o.et === 'sube' && k.dist < 80 && Math.random() < dt * 30) emit(K[0] + rn(4), groundH(K[0], K[1]) + 0.1, K[1] + rn(3), WIND.D.x + rn(1), 0.6 + Math.random(), WIND.D.z + rn(1), 0.25, 0.8); }
      else { k.ka = k.ke = undefined; if (k.nuevo || nf % 6 === k.i % 6 && k.dist < 150 || !k.pos1) { k.pos1 = 1; COMETAS.posa(V.kite, 2, P1.set(K[0] + k.F.z * 15, 0, K[1] - k.F.x * 15), P2, k.F); } }
    }
    if (k.label && (k.lt > 0 || k.label.visible)) TR.rotulo(k, x, y + 2.1 - 0.8 * k.sen, z, dt);
    if (k.dist < 40 && GAME.running && !(k.lt > 0) && Math.random() < dt * 0.02) TR.habla(k, o.et === 'grupo' ? ['¿Hoy qué cometa has montado?', 'Está entrando más viento.', 'Luego entro yo.', '¡Menudo salto ha pegado!', 'Una siete va perfecta.'] : o.et === 'des' || o.et === 'ayuda' && k.sen > 0.5 ? ['¡Vaya viento hoy!', '¿Has visto ese salto?', 'Un descanso y otra vez.', '¡Qué baño!'] : o.et === 'aTabla' ? ['¡Me toca!', '¿Me la subes?'] : ['¡Vamos!']);
  }
  // las de delante salen del centro de la barra y las de atrás de las puntas, roja y azul; todas con su curva
  const LQ = [['fl', 0, 0.92, 0.93, 0.89], ['fr', 0, 0.92, 0.93, 0.89], ['bl', -0.25, 0.95, 0.2, 0.16], ['br', 0.25, 0.16, 0.42, 0.95]], LA = V3(), LB = V3(), LP = V3();
  function lineas(k, n) {
    if (k.dist > 420) return n; const V = k.V, N = k.dist < 90 ? LT : 2;
    for (const [a, s, r, g, b] of LQ) {
      const e = V.kite.localToWorld(P2.copy(KITE.ancla(V.kite, a))); LA.copy(k.mano);
        if (s && V.barra.visible) LA.addScaledVector(LB.set(0, 1, 0).applyQuaternion(V.barra.quaternion), s);
      for (let i = 0; i < N; i++) for (const u of [i / N, (i + 1) / N]) { ARNES.curva(LA, e, 0.5, k.i, u, LP); lp.set([LP.x, LP.y, LP.z], n * 3);
        lc.set([r, g, b], n * 3); n++; }
    }
    return n;
  }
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
  function draw(g, m, W, H, r) { const T1 = Date.now() / 1000; g.lineWidth = 1; g.strokeStyle = '#0d1620'; for (const k of L) { if (k.m === 'ayuda' || k.m === 'grupo' || k.m === 'surf' && (SPOT !== k.sp || !WAVES.on)) continue; const o = k.on ? k : lugar(k, T1, o3), [a, b] = m(o.x, o.z); if (a < 0 || b < 0 || a > W || b > H) continue; g.fillStyle = CM[k.m]; g.beginPath(); g.arc(a, b, r, 0, TAU); g.fill(); g.stroke(); } }
  const solido = (x, z) => R.state === 'walk' && L.some(k => k.tie && k.on && k.sen < 0.5 && Math.hypot(k.x - x, k.z - z) < 0.4 && Math.hypot(k.x - R.x, k.z - R.z) > Math.hypot(k.x - x, k.z - z));
  return { L, tick, draw, lugar, POOL, salto, solido };
})();
window.__GEN = GMAR;
window.__GMAR = GMAR;
