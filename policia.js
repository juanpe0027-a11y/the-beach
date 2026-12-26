'use strict';
// =====================================================================================
//  LA POLICÍA DE LA PLAYA: un buggy con dos agentes en Canet y dos quads azules en el Puerto. Patrullan de un lado a otro;
//  si te acercas, frenan. ROBAR: abres la puerta, los sacas y te lo llevas. Te persiguen corriendo; si te paras y te alcanzan,
//  te detienen. Si lo dejas tirado, vuelven a por él y siguen patrullando. Agentes inventados.
//  La patrulla va con la hora, así que todos los de la sala la ven en el mismo sitio; si alguien roba, manda dónde está todo.
//  u.m: 'pat' patrullando · 'rob' los están sacando · 'chase' a pie, persiguiendo o yendo a por lo suyo
//  agente.s: 'seat' sentado · 'out' por los suelos · 'step' bajándose · 'run' corriendo · 'board' subiéndose · 'hold' deteniendo
// =====================================================================================
const POL_K = { n: 'BUGGY', l: 1.62, w: 0.8, ax: 1.02, tk: 0.66, r: 0.37, seat: [-0.2, 0.43, -0.34], door: [-0.1, 1.3], vm: [19, 5, 15] };
const PQ_K = { ...QUAD.K, vm: [17, 5, 15.5] };
const [makeBuggy, makePQ] = (() => {
  const BLK = 0x16181a, DRK = 0x2a2d30, WHT = 0xf1f3f4, YEL = 0xd8ec1a, NAVY = 0x18233f, STEEL = 0xb9bec2;
  const rbox = (w, h, d, r = 0.04) => { const s = new T.Shape(), a = w / 2 - r, b = h / 2 - r; s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 2 }); g.translate(0, 0, -d / 2 + r); return g; };
  const plate = (pts, th) => { const s = new T.Shape(pts.map(p => new T.Vector2(...p))), g = new T.ExtrudeGeometry(s, { depth: th, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2 }); g.translate(0, 0, -th / 2); return g; };
  const bar = (a, b, r, c) => { const A = V3(...a), B = V3(...b), d = B.clone().sub(A), L = d.length(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(UP, d.normalize())); return [new T.CylinderGeometry(r, r, L, 8), c, A.add(B).multiplyScalar(0.5).toArray(), [e.x, e.y, e.z]]; };
  const paint = [], black = [], glass = [], shine = [];
  // capó: azul marino arriba, morro blanco y amarillo
  paint.push([plate([[0.52, 0.66], [0.52, 1.13], [0.95, 1.1], [1.34, 0.98], [1.46, 0.84], [1.4, 0.66]], 0.94), NAVY], [plate([[0.75, 1.13], [0.98, 1.115], [1.3, 1.015], [1.29, 0.99], [0.97, 1.09], [0.75, 1.1]], 0.56), YEL], [rbox(0.1, 0.17, 1.02, 0.03), WHT, [1.45, 0.77, 0]]);
  for (const s of [-1, 1]) {
    paint.push([plate([[0.56, 0.7], [0.56, 1.0], [1.16, 0.96], [1.42, 0.86], [1.42, 0.7], [1.3, 0.8], [0.76, 0.8]], 0.05), WHT, [0, 0, s * 0.53]], [plate([[1.18, 0.95], [1.5, 0.86], [1.5, 0.62], [1.38, 0.64], [1.36, 0.8], [1.2, 0.84]], 0.14), YEL, [0, 0, s * 0.56]]);
    paint.push([plate([[-1.6, 0.9], [-1.6, 1.24], [-0.56, 1.24], [-0.56, 0.9]], 0.04), WHT, [0, 0, s * 0.72]], [plate([[-0.72, 0.42], [-0.56, 1.22], [-0.42, 1.22], [-0.42, 0.42]], 0.05), YEL, [0, 0, s * 0.7]]);
    for (const ax of [1.02, -1.02]) black.push([plate([[ax - 0.52, 0.66], [ax - 0.42, 0.88], [ax + 0.42, 0.88], [ax + 0.52, 0.66], [ax + 0.46, 0.64], [ax + 0.37, 0.82], [ax - 0.37, 0.82], [ax - 0.46, 0.64]], 0.22), BLK, [0, 0, s * 0.68]]);
    // cabina: montantes, marco de la ventanilla y umbral
    black.push(bar([0.56, 1.12, s * 0.62], [0.2, 1.96, s * 0.56], 0.042, BLK), bar([-0.5, 0.6, s * 0.66], [-0.5, 1.96, s * 0.58], 0.05, BLK), bar([0.2, 1.96, s * 0.56], [-0.5, 1.97, s * 0.57], 0.045, BLK), [rbox(1.0, 0.09, 0.16, 0.03), BLK, [0.02, 0.46, s * 0.64]]);
    black.push([rbox(0.05, 0.18, 0.14, 0.02), BLK, [0.52, 1.24, s * 0.78]], bar([0.54, 1.16, s * 0.62], [0.52, 1.22, s * 0.74], 0.014, BLK));   // retrovisores
    black.push(bar([0.95, 0.42, s * 0.28], [1.02, 0.37, s * 0.6], 0.03, BLK), bar([-0.95, 0.42, s * 0.28], [-1.02, 0.37, s * 0.6], 0.03, BLK), bar([0.9, 0.86, s * 0.34], [1.0, 0.42, s * 0.46], 0.045, 0x2563ff), bar([-0.9, 0.86, s * 0.34], [-1.0, 0.42, s * 0.46], 0.045, 0x2563ff));   // brazos y amortiguadores azules
    black.push([rbox(0.46, 0.14, 0.5, 0.05), DRK, [-0.22, 0.84, s * 0.34]], [rbox(0.12, 0.6, 0.48, 0.05), DRK, [-0.46, 1.16, s * 0.34], [0, 0, 0.14]], [rbox(0.09, 0.15, 0.26, 0.035), DRK, [-0.53, 1.52, s * 0.34]]);   // asientos
    black.push(bar([1.5, 0.42, s * 0.36], [1.64, 0.92, s * 0.36], 0.028, BLK), bar([1.3, 0.44, s * 0.3], [1.56, 0.44, s * 0.36], 0.028, BLK), [rbox(0.09, 0.09, 0.13, 0.02), DRK, [1.6, 0.98, s * 0.4]]);   // defensa
    shine.push([rbox(0.05, 0.09, 0.26, 0.02), 0xf6f5ee, [1.475, 0.86, s * 0.34], [0, s * -0.25, 0.2]], [rbox(0.03, 0.2, 0.09, 0.01), 0xb01512, [-1.625, 1.07, s * 0.69]], [rbox(0.02, 0.04, 0.12, 0.006), 0x3f7dff, [1.515, 0.77, s * 0.42]]);
    black.push(bar([0.3, 1.975, s * 0.45], [0.95, 1.16, s * 0.5], 0.012, BLK), bar([0.24, 1.98, s * 0.55], [1.02, 2.0, s * 0.55], 0.018, BLK));   // el parabrisas, levantado
    black.push([rbox(0.5, 0.2, 0.44, 0.03), BLK, [-1.0, 1.1, s * 0.25]]);   // cajones de atrás
  }
  black.push([rbox(2.3, 0.2, 0.6, 0.04), BLK, [0, 0.46, 0]], [rbox(1.1, 0.05, 1.3, 0.02), DRK, [0, 0.56, 0]], [rbox(0.06, 0.55, 1.2, 0.02), BLK, [0.56, 0.86, 0]], [rbox(0.24, 0.2, 1.16, 0.05), BLK, [0.46, 1.06, 0]], [rbox(0.88, 0.07, 1.24, 0.03), BLK, [-0.14, 2.0, 0]], [rbox(0.05, 0.62, 1.24, 0.02), BLK, [-0.54, 0.9, 0]],
    [rbox(1.06, 0.05, 1.42, 0.02), DRK, [-1.08, 0.9, 0]], [rbox(0.04, 0.34, 1.42, 0.015), WHT, [-1.6, 1.07, 0]], [rbox(0.1, 0.08, 0.86, 0.02), BLK, [1.64, 0.62, 0]], [rbox(0.08, 0.06, 0.8, 0.02), BLK, [1.64, 0.92, 0]], [rbox(0.4, 0.05, 0.9, 0.02), BLK, [-0.1, 2.06, 0]], [rbox(0.06, 0.06, 0.9, 0.02), BLK, [0.26, 2.06, 0]], bar([1.03, 2.0, -0.56], [1.03, 2.0, 0.56], 0.02, BLK), bar([0.56, 1.13, -0.6], [0.56, 1.13, 0.6], 0.03, BLK));
  glass.push([new T.PlaneGeometry(0.78, 1.08), 0xffffff, [0.63, 1.995, 0], [Math.PI / 2, 0, 0]], [new T.PlaneGeometry(1.08, 0.55), 0xffffff, [-0.52, 1.62, 0], [0, Math.PI / 2, 0]]);
  const wheelG = JEEP.m.wheels[0].children[0].geometry, mB = MAT(0xffffff, 0.75, 0.05, { vertexColors: true }), mP = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.08, clearcoat: 0.8, clearcoatRoughness: 0.12 }), mS = MAT(0xffffff, 0.22, 0.3, { vertexColors: true }), mG = MAT(0xbfe3ee, 0.05, 0.1, { transparent: true, opacity: 0.2, side: T.DoubleSide, depthWrite: false });
  const steer = mergeParts([[new T.TorusGeometry(0.17, 0.018, 8, 26), BLK], ...[0.3, Math.PI - 0.3, -Math.PI / 2].map(a => [new T.BoxGeometry(0.15, 0.03, 0.016), DRK, [Math.cos(a) * 0.085, Math.sin(a) * 0.085, 0], [0, 0, a]])]);
  const chk = (c, x, y, n, m, s) => { for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { c.fillStyle = (i + j) % 2 ? '#15171a' : '#f4f6f7'; c.fillRect(x + i * s, y + j * s, s + 0.5, s + 0.5); } };
  const dec = (w, h, f) => MAT(0xffffff, 0.5, 0, { map: canvasTex(w, h, (c, a, b) => { c.clearRect(0, 0, a, b); c.textAlign = 'center'; c.textBaseline = 'middle'; f(c, a, b); }), transparent: true, polygonOffset: true, polygonOffsetFactor: -3 });
  const star = (c, x, y, r) => { c.fillStyle = '#d8ec1a'; c.beginPath(); for (let i = 0; i < 32; i++) { const a = i / 32 * TAU, q = i % 2 ? r * 0.82 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); c.strokeStyle = '#15171a'; c.lineWidth = r * 0.06; c.stroke(); c.fillStyle = '#18233f'; c.beginPath(); c.arc(x, y, r * 0.55, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.font = `900 ${r * 0.6}px Arial`; c.fillText('P', x, y + r * 0.04); };
  const DB = [0, 1].map(pto => { const CI = pto ? 'PUERTO' : 'CANET'; const dDoor = dec(512, 384, (c, w, h) => { c.fillStyle = '#f4f6f7'; c.fillRect(0, 0, w, h); chk(c, 0, 226, 13, 4, 39.5); c.fillStyle = '#d8ec1a'; c.fillRect(0, 210, w, 14); star(c, 250, 106, 76); c.fillStyle = '#15171a'; c.font = 'italic 900 78px Arial'; c.font = 'italic 900 50px Arial'; c.fillText('POLICÍA', 416, 48, 180); c.font = 'italic 900 36px Arial'; c.fillText(CI + ' CITY', 416, 98, 176); });
  const dBed = dec(768, 192, (c, w, h) => { c.font = 'italic 900 58px Arial'; c.fillStyle = '#15171a'; c.fillText('POLICÍA ' + CI + ' CITY', w / 2, 52, 720); chk(c, 24, 100, 24, 2, 30); });
  const dHood = dec(256, 192, (c, w, h) => { star(c, 78, h / 2, 56); c.save(); c.fillStyle = '#15171a'; c.font = '900 70px Arial'; c.font = '900 40px Arial'; c.fillText(CI, 192, h / 2 - 20, 116); c.fillText('CITY', 192, h / 2 + 26, 116); c.restore(); }); return { dDoor, dBed, dHood }; });
  const dBug = dec(384, 96, (c, w, h) => { c.fillStyle = '#fff'; c.font = 'italic 900 62px Arial'; c.fillText('BUGGY', w / 2, h / 2); }), d112 = dec(256, 96, (c, w, h) => { c.fillStyle = '#15171a'; c.font = 'italic 900 74px Arial'; c.fillText('112', w / 2, h / 2 + 4); });
  const gP = mergeParts(paint), gB = mergeParts(black), gG = mergeParts(glass), gS = mergeParts(shine);
  const pl = (g, m, w, h, x, y, z, s) => { const o = new T.Mesh(new T.PlaneGeometry(w, h), m); o.position.set(x, y, z); if (s < 0) o.rotation.y = Math.PI; g.add(o); return o; };
  const lamp = () => MAT(0x1d4fff, 0.15, 0.1, { transparent: true, opacity: 0.92, emissive: 0x1f55ff, emissiveIntensity: 0.15 });
  const makeBuggy = (pto = 0) => { const { dDoor, dBed, dHood } = DB[pto];
    const g = new T.Group(); for (const [a, m, sh] of [[gP, mP, 1], [gB, mB, 1], [gS, mS, 0], [gG, mG, 0]]) { const o = new T.Mesh(a, m); o.castShadow = o.receiveShadow = !!sh; g.add(o); }
    const wheels = [[1.02, -0.66], [1.02, 0.66], [-1.02, -0.66], [-1.02, 0.66]].map(([x, z]) => { const p = new T.Group(), m = new T.Mesh(wheelG, mB); p.position.set(x, 0.37, z); m.scale.setScalar(0.88); m.castShadow = true; p.add(m); g.add(p); return p; });
    for (const s of [-1, 1]) { pl(g, dBed, 0.98, 0.25, -1.08, 1.08, s * 0.756, s); pl(g, dBug, 0.42, 0.105, 0.9, 1.0, s * 0.485, s); }
    { const o = pl(g, dHood, 0.42, 0.3, 1.02, 1.112, 0, 1); o.rotation.set(-Math.PI / 2, 0, Math.PI / 2); o.rotation.order = 'YXZ'; o.rotation.set(-Math.PI / 2 + 0.24, Math.PI / 2, 0); }
    // las puertas, con la bisagra delante
    const doors = [-1, 1].map(s => { const d = new T.Group(); d.position.set(0.5, 0, s * 0.68); const P = [[plate([[0, 0.54], [0.02, 1.12], [-0.92, 1.18], [-0.92, 0.54]], 0.045), WHT], bar([0.0, 1.12, 0], [-0.32, 1.92, s * -0.09], 0.026, BLK), bar([-0.32, 1.92, s * -0.09], [-0.92, 1.92, s * -0.08], 0.026, BLK), bar([-0.92, 1.92, s * -0.08], [-0.94, 1.15, 0], 0.03, BLK), bar([0.01, 1.14, 0], [-0.94, 1.2, 0], 0.03, BLK), [rbox(0.16, 0.06, 0.04, 0.015), DRK, [-0.78, 1.03, s * 0.035]]]; const m = new T.Mesh(mergeParts(P), mB); m.castShadow = true; d.add(m); pl(d, dDoor, 0.86, 0.6, -0.46, 0.84, s * 0.037, s); g.add(d); return d; });
    const L = lamp(), lb = new T.Mesh(new T.BoxGeometry(0.26, 0.1, 0.92), L); lb.position.set(-0.1, 2.13, 0); g.add(lb);
    const sw = new T.Group(), swm = new T.Mesh(steer, mB); sw.position.set(0.285, 1.215, -0.34); sw.rotation.set(0, -Math.PI / 2, 0); sw.rotateX(0.42); sw.add(swm); g.add(sw);
    scene.add(g); return { g, wheels, swm, bk: {}, bw: {}, doors, lamp: L };
  };
  // el quad azul: el mismo de socorrismo con otra pintura, damero, caja delante y rotativo en un mástil
  const src = QUAD.m.g.children, BLU = 0x1f3fae, gQ = recolor(src[0].geometry, [[0xd01c20, BLU]]), gQS = recolor(src[2].geometry, [[0xd01c20, 0x2563ff], [0xf2641c, 0x24272a], [0xf2d12c, 0x24272a]]);
  const pk = mergeParts([[rbox(0.52, 0.17, 0.86, 0.05), 0x24272a, [0.7, 1.09, 0]], bar([-1.02, 0.8, -0.42], [-1.02, 1.62, -0.42], 0.014, BLK), ...[-1, 1].map(s => [rbox(0.06, 0.06, 0.14, 0.015), 0x2563ff, [0.97, 0.93, s * 0.34]])]);
  const dQ = dec(384, 96, (c, w, h) => { c.fillStyle = '#d8ec1a'; c.fillRect(0, 0, w, 20); chk(c, 0, 24, 16, 3, 24); }), QB = ['CANET', 'PUERTO'].map(q => dec(384, 96, (c, w, h) => { c.fillStyle = '#fff'; c.font = '900 50px Arial'; c.fillText('POLICÍA', w / 2, 28, 370); c.font = '900 40px Arial'; c.fillText(q + ' CITY', w / 2, 72, 370); }));
  const makePQ = (pto = 1) => { const dQB = QB[pto];
    const m = makeQuad(), g = m.g; g.children[0].geometry = gQ; g.children[2].geometry = gQS; for (const o of g.children.filter(o => o.geometry && o.geometry.type === 'PlaneGeometry')) g.remove(o);
    const o = new T.Mesh(pk, mB); o.castShadow = true; g.add(o); const L = lamp(), b = new T.Mesh(new T.CylinderGeometry(0.045, 0.05, 0.1, 12), L); b.position.set(-1.02, 1.67, -0.42); g.add(b);
    for (const s of [-1, 1]) { pl(g, dQ, 0.36, 0.09, 0.56, 0.86, s * 0.226, s); pl(g, dQB, 0.44, 0.11, -0.76, 1.06, s * 0.457, s); } const q = pl(g, dQB, 0.5, 0.125, -1.108, 1.06, 0, 1); q.rotation.y = -Math.PI / 2; m.lamp = L; return m;
  };
  return [makeBuggy, makePQ];
})();
const MAKES = [makeJeep, makeQuad, makeMoto, makeMoto2, makeBuggy, makePQ, makePQ, makeQuad, makeQuad];
const [BUGGY, PQ1, PQ2] = [POL_K, PQ_K, PQ_K].map((K, i) => { const c = mkCar({ x: 0, z: 0, h: 0 }, K); c.m = i ? makePQ() : makeBuggy(); CARS.push(c); return c; });
for (const H of SOC_QUADS) { const c = mkCar(H, QUAD.K); c.m = makeQuad(); CARS.push(c); }   // los del puesto del Puerto
const mkCop = (car, seat, look) => ({ car, seat, look, x: 0, z: 0, h: 0, s: 'seat', t: 0, sp: 0, gait: 0, stuck: 0, fig: null });
const UNITS = [
  { id: 0, x0: -2060, x1: -835, speed: 4.6, cars: [BUGGY], cops: [mkCop(BUGGY, -1, 0), mkCop(BUGGY, 1, 1)], at: 'canet' },
  { id: 1, x0: 548, x1: 1585, speed: 5, cars: [PQ1, PQ2], cops: [mkCop(PQ1, 0, 2), mkCop(PQ2, 0, 3)], at: 'puerto' },
];
for (const u of UNITS) { Object.assign(u, { m: 'pat', s: 0, v: 0, L: null, near: false, imm: 0, c: null, hid: null, t: 0, shout: 0, off: u.cars.map(() => [0, 0]), dg: u.cars.map(() => 0) }); for (const c of u.cars) c.pol = u; }
const polOcc = c => !!c.pol && c.pol.cops.some(p => p.car === c && p.s === 'seat');

// =====================================================================================
//  EL CAMINO: ida cerca de la orilla y vuelta un poco más arriba, esquivando sombrillas, gente y torres
// =====================================================================================
function polRoute(u) {
  const N = Math.round((u.x1 - u.x0) / 2), D0 = 7, ND = 40, X = i => u.x0 + i * 2, ob = [...OBST, ...BASE.items.map(i => [i.x, i.z, 1.4]), ...POSTS.filter(p => p.ks).map(p => [p.ks.p.x, p.ks.p.z, 4.5]), ...[JEEP_HOME, QUAD_HOME, QCA_HOME, ...SOC_QUADS, MOTO_HOME, MOTO2_HOME].map(h => [h.x, h.z, 2.2])];
  const lane = (ideal, A) => {
    let C = new Float64Array(ND), from = []; const ob2 = i => { const x = X(i); return ob.filter(o => Math.abs(o[0] - x) < o[2] + 2.4); };
    for (let i = 0; i <= N; i++) {
      const x = X(i), sz = shoreZ(x), O = ob2(i), n = new Float64Array(ND), f = new Int8Array(ND);
      for (let j = 0; j < ND; j++) {
        const z = sz + D0 + j; let c = Math.abs(D0 + j - ideal) * 0.35; if (groundC(x, z) !== G_.SAND || groundH(x, z) < 0.3) c += 500; for (const o of O) { const d = Math.hypot(o[0] - x, o[1] - z) - o[2]; if (d < 2.4) c += 60 * (2.6 - d); }
        if (A && (i < 14 || i > N - 14)) c += 12 * Math.abs(D0 + j - A[i] - 9);
        let b = 1e18, k = 0; if (i === 0) b = 0; else for (let q = -2; q <= 2; q++) if (j + q >= 0 && j + q < ND) { const e = C[j + q] + q * q * 1.6; if (e < b) { b = e; k = q; } } n[j] = b + c; f[j] = k;
      } C = n; from.push(f);
    }
    let j = 0; for (let k = 1; k < ND; k++) if (C[k] < C[j]) j = k; const out = []; for (let i = N; i >= 0; i--) { out[i] = D0 + j; j += from[i][j]; } return out;
  };
  const A = lane(13), B = lane(21, A), P = []; for (let i = 0; i <= N; i++) P.push([X(i), shoreZ(X(i)) + A[i]]);
  const arc = (i, dir) => { const x = X(i), a = shoreZ(x) + A[i], b = shoreZ(x) + B[i], r = (b - a) / 2, l = []; for (let k = 1; k < 10; k++) { const q = k / 10 * Math.PI; l.push([x + dir * Math.max(3.5, Math.abs(r)) * Math.sin(q), (a + b) / 2 - r * Math.cos(q)]); } return dir > 0 ? l : l.reverse(); };
  P.push(...arc(N, 1)); for (let i = N; i >= 0; i--) P.push([X(i), shoreZ(X(i)) + B[i]]); P.push(...arc(0, -1));
  let Q = P; for (let k = 0; k < 4; k++) Q = Q.map((_, i) => { let x = 0, z = 0; for (let q = -2; q <= 2; q++) { const p = Q[(i + q + Q.length) % Q.length]; x += p[0]; z += p[1]; } return [x / 5, z / 5]; });
  const pts = [], cum = [0]; for (let i = 0; i < Q.length; i++) { const b = Q[(i + 1) % Q.length]; cum.push(cum[i] + Math.hypot(b[0] - Q[i][0], b[1] - Q[i][1])); }
  const tot = cum[Q.length]; for (let s = 0, i = 0; s < Math.floor(tot); s++) { while (cum[i + 1] < s) i++; const f = (s - cum[i]) / (cum[i + 1] - cum[i] || 1), a = Q[i], b = Q[(i + 1) % Q.length]; pts.push([lerp(a[0], b[0], f), lerp(a[1], b[1], f)]); } u.P = pts; u.L = pts.length;
}
const polAt = (u, s) => { s = (s % u.L + u.L) % u.L; const i = Math.floor(s), f = s - i, a = u.P[i], b = u.P[(i + 1) % u.L]; return [lerp(a[0], b[0], f), lerp(a[1], b[1], f)]; };
const polDir = (u, s) => { const a = polAt(u, s - 1.5), b = polAt(u, s + 1.5); return Math.atan2(b[1] - a[1], b[0] - a[0]); };
const polSlot = (u, i) => u.cars.length > 1 ? [-i * 2.4, i ? 1.05 : -1.05] : [0, 0];   // los quads, casi a la par
const polClock = u => Date.now() / 1000 * u.speed % u.L;
const polPlantilla = u => { u.tr = null; u.cops.forEach((p, i) => { p.oc = p.tr = 0; p.car = u.cars[Math.min(i, u.cars.length - 1)]; p.seat = u.cars.length > 1 ? 0 : i ? 1 : -1; }); };   // cada agente, en su asiento de siempre
function polSnap(u) {   // a su sitio según la hora, los dos montados
  polPlantilla(u); u.tc = 0; u.paz = false; u.s = polClock(u); u.apo = false; u.ap = null; u.m = 'pat'; u.v = u.speed; u.c = null; u.near = false; u.t = 0; for (const p of u.cops) { p.s = 'seat'; p.em = 0; p.t = 0; p.sp = 0; }
  u.cars.forEach((c, i) => { u.off[i] = [0, 0]; u.dg[i] = 0; const [ds, dl] = polSlot(u, i), h = polDir(u, u.s + ds), [x, z] = polAt(u, u.s + ds); Object.assign(c, { x: x - Math.sin(h) * dl, z: z + Math.cos(h) * dl, h, vh: h, v: u.v, st: 0, pit: 0, seat: 0, used: false, off: false }); });
  const C = CAR; for (CAR of u.cars) settleCar(-1); CAR = C;
}

// =====================================================================================
//  LO QUE HACEN
// =====================================================================================
const thief = u => u.c && CAR === u.c && (WK.ph === 'sit' || WK.ph === 'drive' || WK.ph === 'off');
const copDoor = (c, side, dx = 0) => { const h = Math.cos(c.h), s = Math.sin(c.h), a = c.K.door[0] + dx, b = side * (c.K.door[1] + 0.15); return [c.x + h * a - s * b, c.z + s * a + h * b]; };
const copSide = p => p.seat || -1, setCop = (p, s) => { p.s = s; p.t = 0; };
const polWalk = (x, z) => { const c = groundC(x, z); if (c === G_.BUILD || c === G_.ROCK || c === G_.BASIN || groundH(x, z) < -0.75) return false; for (const o of OBST) { const dx = o[0] - x, dz = o[1] - z; if (Math.abs(dx) < 5 && dx * dx + dz * dz < (o[2] + 0.25) ** 2) return false; } return true; };
function copGo(p, tx, tz, sp, dt) {   // corre hacia un punto esquivando; true al llegar
  const d = Math.hypot(tx - p.x, tz - p.z); if (d < 0.35) { p.sp = lerp(p.sp, 0, clamp(dt * 8, 0, 1)); return true; }
  const a = Math.atan2(tz - p.z, tx - p.x), v = Math.min(sp, 0.8 + d * 2.5), q = v * dt; p.sp = lerp(p.sp, Math.min(v, 5.2), clamp(dt * 6, 0, 1)); let ok = false;
  for (const k of [0, 0.5, -0.5, 1, -1, 1.45, -1.45]) { const x = p.x + Math.cos(a + k) * q, z = p.z + Math.sin(a + k) * q; if (polWalk(x, z) || p.stuck > 1.2 || !polWalk(p.x, p.z)) { p.x = x; p.z = z; p.h += clamp(angDiff(p.h, a + k), -9 * dt, 9 * dt); ok = Math.abs(k) < 1.2; break; } }
  p.stuck = ok ? Math.max(0, p.stuck - dt * 0.5) : p.stuck + dt; return false;
}
function copFace(p, x, z, dt) { p.h += clamp(angDiff(p.h, Math.atan2(z - p.z, x - p.x)), -6 * dt, 6 * dt); p.sp = lerp(p.sp, 0, clamp(dt * 8, 0, 1)); }
function polSay(u, txt, voz) {   // grita el agente que tengas más cerca
  if (u.shout > 0) return; u.shout = 5; u.bub = { t: 2.6, txt }; const at = c => c.s === 'seat' ? c.car : c, d = c => Math.hypot(at(c).x - R.x, at(c).z - R.z), p = u.cops.reduce((a, b) => d(b) < d(a) ? b : a); VOZ.di('pol-' + 'ab'[p.look % 2] + '-' + voz, at(p));
}
// quien va a pie llega a la puerta: se los roba (true) o, si está vacío, se sube sin más
function polRob(c) {
  const u = c.pol; if (!u) return false; if (VID.rol() === 'poli') { polSirve(c); return false; } if (u.hid) { polToma(c); return false; } if (!polOcc(c)) { if (u.m === 'apoyo') { apVuelve(u); u.free = false; u.imm = 6; } if (u.m === 'chase') { u.c = c; u.apo = false; } return false; }
  u.apo = false; u.ap = null; u.m = 'rob'; u.c = c; u.t = 0; u.pull = null; u.v = 0; c.used = true; for (const k of u.cars) k.v = 0; WK.mix = 1; WK.sp = 0; for (const p of u.cops) if (p.s !== 'seat') setCop(p, 'run'); setPh('steal'); polSay(u, '¡EH! ¡QUIETO!', 'quieto'); return true;
}
// otro de la sala lo había robado y ahora lo coges tú: los agentes van a por ti
function polToma(c) { const u = c.pol; if (VID.rol() === 'poli') { polSirve(c); return; } u.hid = null; for (const k of u.cars) k.hid = false; Object.assign(u, { m: 'chase', c, t: 0, tc: 0, paz: false, imm: 6, free: false, apo: false, ap: null, near: false }); for (const p of u.cops) if (p.s === 'hold') { p.stuck = 0; setCop(p, 'run'); } }
// ---- el jugador es de los suyos: coge la patrulla que hay y su compañero va con él. p.oc: el agente al que sustituyes (no se ve)
function polSirve(c, sale) {
  const u = c.pol; if (u.m === 'ser') { u.c = c; return; } if (u.hid || u.m === 'pat') polPlantilla(u); u.hid = null; for (const k of u.cars) { k.hid = false; if (k !== c) k.v = 0; } Object.assign(u, { m: 'ser', c, t: 0, v: 0, apo: false, ap: null, free: false, near: false, pull: null, tr: [], lejos: 0 });
  const D = u.cops.find(p => p.car === c && p.seat <= 0), K = u.cars.find(k => k !== c); if (D) { if (sale) D.oc = 1; else if (K) { D.car = K; D.seat = 0; D.tr = 1; if (D.s === 'seat') { [D.x, D.z] = copDoor(c, 1); setCop(D, 'run'); } } else { D.tr = 1; } }   // al salir ocupas tú su sitio; si subes en la playa, te lo deja y pasa atrás
  for (const p of u.cops) { p.em = 0; if (p.s !== 'seat' && p.s !== 'run') setCop(p, 'run'); } if (!sale) say('VAS CON LOS TUYOS<small>son tus compañeros · la sirena, junto al corazón</small>', 'clean', 2.6);
}
function polServicio(u, dt) {
  const c = u.c, dentro = CAR === c && inCar(), dc = Math.hypot(R.x - c.x, R.z - c.z), pie = !dentro && R.state === 'walk' && WK.ph === 'free' && dc < 60, conmigo = Object.values(NET.peers).some(P => P.st && P.st.pa && P.st.pa[0] === NET.id && performance.now() - P.seen < 4000);
  if (!dentro && (VID.rol() !== 'poli' || dc > 230 && Math.hypot(camera.position.x - c.x, camera.position.z - c.z) > 150)) { polSnap(u); return; } if (!dentro) c.v = 0;
  const T_ = u.tr, e = T_[T_.length - 1]; if (dentro && (!e || Math.hypot(c.x - e[0], c.z - e[1]) > 1.4)) { T_.push([c.x, c.z]); if (T_.length > 400) { T_.splice(0, 100); for (const k of u.cars) k.it = Math.max(0, (k.it || 0) - 100); } }
  for (const k of u.cars) if (k !== c && !k.who && !(CAR === k && inCar())) {   // el otro quad va detrás, por donde pasas
    const L = u.cops.filter(p => p.car === k && !p.oc), va = L.length && L.every(p => p.s === 'seat'), d = Math.hypot(k.x - c.x, k.z - c.z); if (d > 90 && T_.length > 9 && Math.hypot(k.x - camera.position.x, k.z - camera.position.z) > 70) { k.it = Math.max(0, T_.length - 9); [k.x, k.z] = T_[k.it]; k.h = k.vh = c.h; for (const p of L) if (p.s !== 'seat') setCop(p, 'seat'); }
    if (!T_.length) { k.v = 0; continue; } if (k.it === undefined || k.it >= T_.length) { let b = 1e9; T_.forEach((q, i) => { const w = Math.hypot(q[0] - k.x, q[1] - k.z); if (w < b) { b = w; k.it = i; } }); } while (k.it < T_.length - 1 && Math.hypot(T_[k.it][0] - k.x, T_[k.it][1] - k.z) < 2.4) k.it++;
    const gap = (T_.length - 1 - k.it) * 1.4 + Math.hypot(T_[k.it][0] - k.x, T_[k.it][1] - k.z), v = Math.abs(c.v); CTL.rueda(k, T_[k.it][0], T_[k.it][1], !va || d < 4.6 ? 0 : gap < 6 ? Math.min(v * 0.9, Math.max(0, gap - 4.2) * 2) : Math.min(20, v + (gap - 6) * 0.9), dt);
  }
  u.cops.forEach((p, i) => {
    if (p.oc) return; if (p.car === c && u.cars.length < 2 && p.seat > 0) p.tr = conmigo && p.s === 'seat' ? 1 : 0; const mio = p.car === c;
    if (p.s === 'step') { copPull(p); if (p.t > OUT_T(p)) { p.stuck = 0; p.bk = 0; setCop(p, 'run'); } return; } if (p.s === 'board') { if (p.t > 1) setCop(p, 'seat'); return; }
    if (p.s === 'seat') { if (pie && dc < 25 && WK.t > 0.7 && Math.abs(p.car.v) < 0.4) { p.quick = true; setCop(p, 'step'); copOut(p, p.seat || (i ? 1 : -1)); } return; }
    if (pie) { const a = R.h + Math.PI + (i ? 0.75 : -0.75), d = Math.hypot(p.x - R.x, p.z - R.z); if (d > 50) [p.x, p.z] = copDoor(p.car, copSide(p)); if (d > 3.4 || d > 1.9 && p.sp > 0.6) copGo(p, R.x + Math.cos(a) * 1.7, R.z + Math.sin(a) * 1.7, d > 7 ? 4.8 : 2.4, dt); else copFace(p, WK.col ? WK.col.x : R.x + Math.cos(R.h) * 6, WK.col ? WK.col.z : R.z + Math.sin(R.h) * 6, dt); return; }
    const [x, z] = copDoor(p.car, copSide(p), p.tr && !p.car.K.quad ? -0.92 : 0), d = Math.hypot(x - p.x, z - p.z); if (d > 45 && Math.hypot(p.x - camera.position.x, p.z - camera.position.z) > 40) { setCop(p, 'seat'); return; }
    if (mio && dentro && WK.ph !== 'drive' && copDodge(p, 0)) return; if ((copGo(p, x, z, 4.8, dt) || d < 0.9) && Math.abs(p.car.v) < 3) { p.f0 = [p.x, p.z]; setCop(p, 'board'); }
  });
}
function copOut(p, side) {   // de dónde sale, dónde pisa y hasta dónde llega dando traspiés
  const c = p.car, h = Math.cos(c.h), s = Math.sin(c.h), pt = (a, b) => [c.x + h * a - s * b, c.z + s * a + h * b], w = c.K.door[1]; p.side = side; p.f = pt(c.K.seat[0] - (p.tr ? 0.92 : 0), (p.seat || 0) * 0.34); p.m = p.quick ? pt(p.tr ? -1.2 : -0.3, side * w) : pt(-1.05, side * (w + 0.1));
  [p.tx, p.tz] = p.quick ? p.m : pt(-2.75, side * (w + 0.75)); p.h = p.quick ? c.h : Math.atan2(p.m[1] - p.tz, p.m[0] - p.tx); p.x = p.f[0]; p.z = p.f[1];
}
function copPull(p) {   // lo sacan de un tirón: cae de pie y se va hacia atrás frenando con los pies
  const q = ease(p.t / 0.5), w = clamp((p.t - 0.42) / 1.0, 0, 1), k = p.quick ? 0 : 1 - (1 - w) ** 2; p.x = lerp(lerp(p.f[0], p.m[0], q), p.tx, k); p.z = lerp(lerp(p.f[1], p.m[1], q), p.tz, k); p.sp = 0; p.bk = p.quick ? 0 : 3.6 * (1 - w) * q;
}
const OUT_T = p => p.s === 'step' ? 0.8 : 2.15;
// el coche se le viene encima: se quita de un salto, de pie, y sigue corriendo
function copDodge(p, dt) {
  p.jig = Math.max(0, (p.jig || 0) - dt); const c = CAR, h = Math.cos(c.h), s = Math.sin(c.h), g = c.v < 0 ? -1 : 1, v = Math.abs(c.v); let [a, b] = carLocal(p.x, p.z), hit = false; const f = a * g, W = c.K.w + 0.45, L = c.K.l + 0.35;
  if (!p.jig) p.js = b < 0 ? -1 : 1;
  if (v > 2.5 && f > -c.K.l && f < c.K.l + 1.5 + v * 0.8 && Math.abs(b) < W + 0.7) { b += p.js * 5.2 * dt; if (!p.jig) p.jig = 0.55; hit = true; }
  if (Math.abs(a) < L && Math.abs(b) < W) { b = p.js * Math.min(W, Math.abs(b) + 9 * dt); hit = true; if (v > 2.5 && !p.jig) p.jig = 0.55; }
  if (!hit) return false; const x = c.x + h * a - s * b, z = c.z + s * a + h * b; if (polWalk(x, z) || Math.abs(a) < L) { p.x = x; p.z = z; }
  p.h += clamp(angDiff(p.h, Math.atan2(h * p.js, -s * p.js)), -11 * dt, 11 * dt); p.sp = lerp(p.sp, v > 2.5 ? 4.6 : 0.8, clamp(dt * 9, 0, 1)); p.stuck = 0; return v > 2.5;
}
function updateRobo(dt) {   // el jugador, mientras saca a los agentes o lo detienen
  WK.t += dt; const t = WK.t, c = CAR, u = window.__CTL && CTL.preso || c.pol || UNITS[0]; WK.cr = 0; WK.near = WK.car = false; WK.item = null; Object.assign(R, { v: 0, turn: 0, yr: 0, kiteIn: 0, foil: 0, surge: 0, yaw: Math.PI / 2 }); RIDER.pos.set(R.x, 0, R.z); RIDER.vel.set(0, 0, 0); RIDER.edge = 0; RIDER.state = 'walk'; WK.press = true;
  const k = IN.kb, cx = IN.R.x + (k.KeyE ? 1 : 0) - (k.KeyQ ? 1 : 0); WK.cy += cx * 2.4 * dt; WK.cp = clamp(WK.cp - IN.R.y * 1.4 * dt, 0, 1.1); WK.sp = lerp(WK.sp, 0, clamp(dt * 8, 0, 1));
  if (WK.ph === 'steal') {
    const pu = u.pull, on = pu && t > 0.62 && t < 1.35 && pu.car === c, m = on ? Math.atan2(pu.z - R.z, pu.x - R.x) : Math.atan2(c.z - R.z, c.x - R.x); R.h += clamp(angDiff(R.h, m), -7 * dt, 7 * dt); R.y = groundH(R.x, R.z); WK.cy += angDiff(WK.cy, Math.atan2(c.z - R.z, c.x - R.x) + 0.7) * clamp(dt * 1.4, 0, 1); WK.pu = 0;
    if (t > 2.2) { c.p0 = [R.x, R.z]; WK.pu = 0; u.m = 'chase'; u.imm = 6; setPh('sit'); say('¡ES TUYO, CORRE!<small>si te paras y te cogen, te detienen</small>', 'clean', 2.8); }
  } else {
    if (c.seat > 0) { c.v = 0; c.seat = Math.max(0, c.seat - dt / 0.9); if (c.seat === 0) { [R.x, R.z] = c.p0; WK.mix = 1; } else { const [x, z] = carPt(c.K.seat[0], c.K.seat[2]); R.x = x; R.z = z; } }
    R.y = groundH(R.x, R.z); const p = u.cops.find(q => q.s === 'hold'); if (p && !c.seat) R.h += angDiff(R.h, p.h) * clamp(dt * 5, 0, 1);
    if (t > 5.2) { WK.sp = 0; setPh('free'); WK.camT = 9; for (const q of u.cops) if (q.s === 'hold') setCop(q, 'run'); u.imm = 14; u.free = true; say(u.fin || 'TE DEJAN IR<small>esta vez…</small>', 'info', 2.6); }
  }
}
function polArrest(u, p) {
  const inC = thief(u); if (inC) { CAR.v = 0; CAR.gas = 0; CAR.st = 0; const s = carLocal(p.x, p.z)[1] < 0 ? -1 : 1, d = [s, -s].map(q => copDoor(CAR, q)).find(q => canWalk(...q)) || copDoor(CAR, s); CAR.p0 = d; } else { CAR = u.cars[0]; CAR.seat = 0; }
  for (const q of u.cops) if (q.s === 'run' || q.s === 'step') setCop(q, q === p ? 'hold' : 'run'); p.at = inC ? CAR.p0 : [R.x, R.z]; u.free = false; WK.mix = 1; WK.press = true; setPh('arrest'); polSay(u, '¡DETENIDO!', 'preso'); say('¡DETENIDO!<small>' + (inC ? 'te han sacado del ' + CAR.K.n.toLowerCase() : 'te han cogido') + '</small>', 'fall', 3.4); sfxThump(80, 0.4, 0.25);
}
function polHost(u) { if (u.m !== 'pat') return null; for (const id of Object.keys(NET.peers).sort((a, b) => u.cars.some(c => c.who === b) - u.cars.some(c => c.who === a) || (a < b ? -1 : 1))) { const P = NET.peers[id], q = P.st && P.st.p && performance.now() - P.seen < 4000 && P.st.pc; if (q && q[0] === u.id) return P; } return null; }
function polMueve(u, dt, want, dist, ac = 2.4) {   // por el camino, rodeando lo que haya aparcado
    u.v += clamp(want - u.v, -7 * dt, ac * dt); u.s = (u.s + u.v * dt) % u.L;
    u.cars.forEach((c, i) => {
      const [ds, dl] = polSlot(u, i), s = u.s + ds, th = polDir(u, s), [px, pz] = polAt(u, s), o = u.off[i], ol = Math.hypot(...o), cs = Math.cos(th), sn = Math.sin(th);
      if (ol > 0.01) { const q = Math.max(0, ol - Math.max(0.2, u.v * 0.75) * dt) / ol; o[0] *= q; o[1] *= q; } else o[0] = o[1] = 0;
      let dw = 0; for (const e of CARS) if (!u.cars.includes(e) && !e.hid && !(e.tra && e.onT)) { const dx = e.x - px, dz = e.z - pz, f = cs * dx + sn * dz, l = -sn * dx + cs * dz; if (f > -4 && f < 13 && Math.abs(l) < 3.2 + dl * 0) dw = l > 0 ? l - 3.3 : l + 3.3; }   // rodea lo que haya aparcado
      u.dg[i] += clamp(dw - u.dg[i], -1.6 * dt, 1.6 * dt) * Math.min(1, u.v / 2); const L = dl + u.dg[i], x = px - sn * L + o[0], z = pz + cs * L + o[1], mx = x - c.x, mz = z - c.z, mv = Math.hypot(mx, mz);
      if (mv > 0.4 * dt && u.v > 0.3) { const a = Math.atan2(mz, mx), t = clamp(angDiff(c.h, a), -1.7 * dt, 1.7 * dt); c.h += t; c.st = lerp(c.st, clamp(t / dt / Math.max(1, u.v) * 2.2, -0.5, 0.5), clamp(dt * 5, 0, 1)); }
      const v1 = mv / Math.max(dt, 1e-3); c.pit = lerp(c.pit, clamp((u.v - want) * -0.006, -0.03, 0.03), clamp(dt * 4, 0, 1)); c.x = x; c.z = z; c.v = Math.min(v1, 14); c.vh = c.h; c.spin += c.v * dt / c.K.r; c.gas = 0;
      if (dist < 90 && c.v > 1.5 && Math.random() < dt * 5) emit(c.x - Math.cos(c.h) * 1.1, groundH(c.x, c.z) + 0.1, c.z - Math.sin(c.h) * 1.1, (Math.random() - 0.5), 0.6 + Math.random() * 0.6, (Math.random() - 0.5), 0.26, 0.45);
    });
}
// si se le acerca otro de la sala también frena aquí: así los dos ven la patrulla en el mismo sitio
const polCerca = (u, d) => Object.values(NET.peers).some(P => { const s = P.st; return s && s.p && s.s === 3 && !s.sw && !s.pa && !(s.j && s.j[14]) && performance.now() - P.seen < 4000 && u.cars.some(c => Math.hypot(s.x - c.x, s.z - c.z) < d); });
function updateUnit(u, dt) {
  if (!u.L) { if (!BASE.items.length) return; polRoute(u); polSnap(u); }
  u.t += dt; u.imm = Math.max(0, u.imm - dt); u.shout = Math.max(0, u.shout - dt); for (const p of u.cops) p.t += dt;
  // lo ha robado otro de la sala: aquí se ve lo que él manda
  const otro = u.cars.some(c => c.who); if (otro && u.m !== 'pat' && !thief(u) && !(CAR.pol === u && (WK.ph === 'steal' || WK.ph === 'arrest'))) { if (u.m === 'apoyo') apVuelve(u); if (u.m === 'ser') polPlantilla(u); u.m = 'pat'; u.apo = false; u.ap = null; u.c = null; u.v = 0; }   // se lo ha llevado otro: ahora manda él
  const H = polHost(u), was = u.hid; u.hid = H; for (const c of u.cars) c.hid = !!H;
  if (H) {
    const q = H.st.pc, k = clamp(dt * 7, 0, 1), k0 = was ? k : 1; u.cars.forEach((c, i) => { if (c.who) return; const d = q[1][i]; if (Math.hypot(d[0] - c.x, d[1] - c.z) > 25) { c.x = d[0]; c.z = d[1]; } c.x = lerp(c.x, d[0], k0); c.z = lerp(c.z, d[1], k0); c.h += angDiff(c.h, d[2]) * k0; c.v = 0; });
    u.cops.forEach((p, i) => { const d = q[2][i]; p.oc = d[6] || 0; p.tr = d[7] || 0; if (d[8] !== undefined) { p.car = u.cars[d[8]] || p.car; p.seat = d[9]; } const st = ['seat', 'out', 'step', 'run', 'board', 'hold'][d[3]]; if (p.s !== st) { setCop(p, st); if (st === 'out' || st === 'step') { p.quick = st === 'step'; copOut(p, d[4]); } if (st === 'board') p.f0 = [p.x, p.z]; } if (st === 'run' || st === 'hold') { if (Math.hypot(d[0] - p.x, d[1] - p.z) > 12) { p.x = d[0]; p.z = d[1]; } p.x = lerp(p.x, d[0], k); p.z = lerp(p.z, d[1], k); p.h += angDiff(p.h, d[2]) * k; p.sp = d[5]; } else if (st === 'out' || st === 'step') copPull(p); }); return;
  }
  if (otro && u.m === 'pat') return; if (was && WK.ph === 'pass' && CAR.pol === u) { u.hid = was; return; } if (was) { polSnap(u); return; }
  const c0 = u.cars[0], dist = Math.min(...u.cars.map(c => Math.hypot(R.x - c.x, R.z - c.z)));
  if (!GAME.running && u.m !== 'pat') { polSnap(u); return; }
  if (u.m === 'ser') { polServicio(u, dt); return; } if (VID.rol() === 'poli' && (u.m === 'chase' || u.m === 'rob') && WK.ph !== 'steal' && WK.ph !== 'arrest') { if (thief(u)) { polSirve(u.c); return; } u.free = true; u.imm = Math.max(u.imm, 2); }   // a un compañero no se le detiene
  if (u.m === 'pat') {
    if (dist > 320) { if (Math.abs(((polClock(u) - u.s + u.L * 1.5) % u.L) - u.L / 2) > 12 || u.off.some(o => o[0] || o[1])) polSnap(u); }
    const diff = ((polClock(u) - u.s + u.L * 1.5) % u.L) - u.L / 2, gt = WK.ph === 'geton' && u.cars.includes(CAR);
    u.near = GAME.running && u.imm === 0 && R.state === 'walk' && !inPolSea() && dist < (u.near ? 14 : 11) || u.imm === 0 && polCerca(u, u.near ? 14 : 11) || gt; const want = u.near ? 0 : u.speed * clamp(1 + diff * 0.02, 0.75, 1.45);
    polMueve(u, dt, want, dist);
    if (u.near && !u.hey && dist < 11 && !thief(u)) { u.hey = true; polSay(u, '¡Buenas!', 'hola'); } if (dist > 40) u.hey = false; return;
  }
  if (u.m === 'apoyo') { apStep(u, dt, dist); return; }   // en un rescate (apoyo.js)
  // ---- a pie
  // las persecuciones duran un minuto como mucho: después lo dejan estar
  u.tc = u.m === 'chase' ? (u.tc || 0) + dt : 0;
  if (u.tc > 60 && !u.paz && WK.ph !== 'arrest') {
    if (!u.free) say('¡LOS HAS DESPISTADO!<small>lo dejan estar</small>', 'clean', 3);
    u.paz = true;
  }
  if (u.m !== 'chase') u.paz = false;
  const T0 = u.t, th = thief(u), c = u.c; for (const k of u.cars) if (!(k === CAR && th) && !k.who) k.v = 0;
  if (u.m === 'rob') {
    if (WK.ph !== 'steal') { u.m = 'chase'; }
    for (const p of u.cops) if (p.s === 'seat') { const mine = p.car === c, first = p.seat === 0 || p.seat === CAR.side; if (T0 > (mine ? first ? 0.55 : 1.05 : 0.5)) { const pull = mine && first; p.quick = !pull; setCop(p, pull ? 'out' : 'step'); copOut(p, p.seat || (mine ? CAR.side || 1 : 1)); if (pull) { u.pull = p; sfxThump(90, 0.35, 0.18); sfxBurst(0.2, 900, 200, 0.2); } } }
  }
  for (const p of u.cops) {
    if (p.s === 'out' || p.s === 'step') { copPull(p); if (p.bk > 1.2 && Math.random() < dt * 14) emit(p.x, groundH(p.x, p.z) + 0.05, p.z, Math.random() - 0.5, 0.5 + Math.random() * 0.5, Math.random() - 0.5, 0.2, 0.4); if (p.t > OUT_T(p)) { p.stuck = 0; p.bk = 0; setCop(p, 'run'); } continue; }
    if (p.s === 'board') { if (p.t > 1) setCop(p, 'seat'); continue; }
    if (p.s === 'hold') { const [ax, az] = p.at, a = Math.atan2(p.z - az, p.x - ax); if (copGo(p, ax + Math.cos(a) * 0.62, az + Math.sin(a) * 0.62, 3, dt) || p.t > 1.6) copFace(p, R.x, R.z, dt); continue; }
    if (p.s !== 'run') continue;
    if (WK.ph === 'steal') { if (Math.hypot(R.x - p.x, R.z - p.z) > 2.6) copGo(p, R.x, R.z, 3.5, dt); else copFace(p, R.x, R.z, dt); continue; }
    const dp = Math.hypot(R.x - p.x, R.z - p.z), far = Math.min(dp, Math.hypot(camera.position.x - p.x, camera.position.z - p.z)), vel = 4.7 + (far > 75 ? Math.min(34, (far - 75) * 0.3) : 0);   // si te vas lejísimos, atajan sin que se vea
    if (th && u.paz) {   // se quedan mirando cómo te vas
      if (!copDodge(p, dt)) copFace(p, R.x, R.z, dt);
      continue;
    }
    if (th) {
      if (dp < 40 && u.shout <= 0) { u.k = !u.k; if (u.k) polSay(u, '¡ALTO, POLICÍA!', 'alto'); else polSay(u, '¡BÁJATE DE AHÍ!', 'baja'); }
      if (copDodge(p, dt)) continue;
      if (dp < 2.4 && Math.abs(CAR.v) < 2.6 && WK.ph === 'drive' && u.imm === 0 && u.t > 3.5) { polArrest(u, p); return; }
      if (dp > 1.7) copGo(p, R.x, R.z, vel, dt); else copFace(p, R.x, R.z, dt);
    } else if (WK.ph === 'arrest' && CAR.pol === u && !u.free) copFace(p, R.x, R.z, dt);
    else {   // está abandonado: a por él
      if (dp < 1.5 && WK.ph === 'free' && u.imm === 0 && !u.paz) { polArrest(u, p); return; }
      const sd = copSide(p), [x, z] = copDoor(p.car, sd); if (copGo(p, x, z, u.free ? Math.min(vel, 3) : vel, dt) || Math.hypot(x - p.x, z - p.z) < 0.9) { if (!(WK.ph === 'geton' && CAR === p.car)) { p.f0 = [p.x, p.z]; setCop(p, 'board'); } }
    }
  }
  if (u.m === 'chase' && !th && WK.ph !== 'arrest' && u.cops.every(p => p.s === 'seat')) {   // montados: siguen patrullando desde donde estén
    let b = 1e18; for (let i = 0; i < u.L; i += 2) { const d = (u.P[i][0] - c0.x) ** 2 + (u.P[i][1] - c0.z) ** 2; if (d < b) { b = d; u.s = i; } }
    u.cars.forEach((k, i) => { const [ds, dl] = polSlot(u, i), h = polDir(u, u.s + ds), [x, z] = polAt(u, u.s + ds); u.off[i] = [k.x - x + Math.sin(h) * dl, k.z - z - Math.cos(h) * dl]; u.dg[i] = 0; k.used = false; k.off = false; }); u.m = 'pat'; u.apo = false; u.v = 0; u.c = null; u.imm = Math.max(u.imm, 8); u.free = false; u.near = false;
  } else if (!th && WK.ph !== 'arrest' && WK.ph !== 'steal' && dist > 420) { for (const k of u.cars) k.used = false; polSnap(u); }
}
const inPolSea = () => groundH(R.x, R.z) < -0.7;
const POL_V = ['a', 'b'].flatMap(k => ['hola', 'quieto', 'alto', 'baja', 'preso'].map(n => 'pol-' + k + '-' + n)); let polCaras = false;
function updatePolicia(dt) { if (GAME.running && SFX.ctx && UNITS.some(u => Math.abs(u.cars[0].x - R.x) < 150)) VOZ.pre(POL_V); if (GAME.running && !polCaras) { polCaras = true; for (let i = 1; i < 5; i++) new Image().src = 'cara-pol' + i + '.jpg?v=1'; } for (const u of UNITS) updateUnit(u, dt); sirena(dt); }
// lo que se manda a la sala mientras me persiguen: [unidad, coches [x, z, h], agentes [x, z, h, estado, lado, paso]]
function polNet() { const u = UNITS.find(q => q.m !== 'pat' && !q.apo); if (!u) return null; const r = v => Math.round(v * 100) / 100; return [u.id, u.cars.map(c => [r(c.x), r(c.z), r(c.h % TAU)]), u.cops.map(p => { const o = p.s === 'out' || p.s === 'step'; return [r(o ? p.tx : p.x), r(o ? p.tz : p.z), r(p.h % TAU), ['seat', 'out', 'step', 'run', 'board', 'hold'].indexOf(p.s), p.side || copSide(p), r(p.sp), p.oc ? 1 : 0, p.tr ? 1 : 0, u.cars.indexOf(p.car), p.seat]; }), u.m === 'ser' ? 1 : 0, VID.sir() ? 1 : 0]; }

// =====================================================================================
//  LOS AGENTES: el cuerpo de los riders con uniforme corto, chaleco antibalas, gorra, gafas, cinturón y botas
// =====================================================================================
function copBuild(p) {
  const pto = p.look > 1, src = RIDERS.kai || RIDERS.leo; if (!src) return null; const h = p.base || setupHuman({ scene: T.SkeletonUtils.clone(src.sc0 || src.sc) }); if (!h) return null;   // base: otro cuerpo ya vestido (chicas.js)
  const top = pto ? 'vec3(0.014, 0.015, 0.018)' : 'vec3(0.012, 0.02, 0.055)', bot = pto ? 'vec3(0.010, 0.011, 0.013)' : 'vec3(0.009, 0.014, 0.036)';
  h.sc.traverse(o => {
    if (!o.isMesh) return; if (/^(arnes|barra_arnes|dilatacion|ceja_|cartilago|casco|mo[ñn])/.test(o.name) || /short0|hair|pelo/.test(o.name)) o.visible = false;
    if (o.name === 'neopreno') { const m = o.material = MAT(0xffffff, 0.85, 0); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('void main() {', 'varying float vHy; void main() { vHy = position.y;'); s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float vHy; void main() {').replace('#include <color_fragment>', `#include <color_fragment>\n diffuseColor.rgb = vHy > -0.1 ? ${top} : ${bot};`); }; m.customProgramCacheKey = () => 'poli' + (pto ? 1 : 0); }
  });
  if (!p.base) faceSkin(h.sc, p.cara || 'pol' + (p.look + 1)); const inn = new T.Group(), body = new T.Group(); inn.add(body); body.add(h.root); scene.add(inn); inn.updateMatrixWorld(true);
  const W = n => h.b[n].getWorldPosition(V3()), DK = 0x141619, BASEC = pto ? 0x15171a : 0x16203a, mk = MAT(0xffffff, 0.7, 0, { vertexColors: true }), hang = (bone, at, parts, more = []) => { const g = new T.Group(), m = new T.Mesh(mergeParts(parts), mk); m.castShadow = true; g.add(m, ...more); g.position.copy(at); body.add(g); body.updateMatrixWorld(true); h.b[bone].attach(g); return g; };
  const checker = n => canvasTex(16 * n, 32, (c, w, q) => { for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? '#0d0e10' : '#f3f4f5'; c.fillRect(i * 16, j * 16, 16, 16); } });
  // gorra con damero y gafas
  { const G = GRD_FIT, ps = [[new T.SphereGeometry(0.108, 22, 12, 0, TAU, 0, Math.PI / 2), BASEC, [0, 0.098, 0.006], [0, 0, 0], [0.95, 0.78, 1.12]], [new T.CylinderGeometry(0.108, 0.106, 0.03, 26, 1, true), BASEC, [0, 0.086, 0.006], [0, 0, 0], [0.945, 1, 1.105]], [new T.CylinderGeometry(0.088, 0.088, 0.009, 22, 1, false, -Math.PI / 2, Math.PI), DK, [0, 0.07, 0.1], [0.24, 0, 0], [1, 1, 1.05]], [new T.CylinderGeometry(0.012, 0.012, 0.012, 10), BASEC, [0, 0.188, 0.006]]];
    for (const s of [-1, 1]) ps.push([new T.SphereGeometry(1, 12, 8), 0x0c0d0f, [s * 0.034, G.ey, G.ez], [0, s * 0.24, 0], [0.029, 0.021, 0.006]], [new T.BoxGeometry(0.004, 0.006, 0.1), 0x0c0d0f, [s * 0.071, G.ey + 0.013, G.ez - 0.055], [0, s * -0.1, 0]]); ps.push([new T.BoxGeometry(0.018, 0.006, 0.006), 0x0c0d0f, [0, G.ey + 0.008, G.ez + 0.004]]);
    const ck = new T.Mesh(new T.CylinderGeometry(0.1095, 0.1085, 0.024, 26, 1, true), MAT(0xffffff, 0.6, 0, { map: checker(26) })); ck.scale.set(0.95, 1, 1.105); ck.position.set(0, 0.089, 0.006); hang('Head', W('Head'), ps, [ck]); }
  // chaleco antibalas: dos placas curvas, hombreras y bolsillos; el del Puerto, con la parte de arriba amarilla
  { const N = W('Neck'), HP = W('Hips'), cy = lerp(HP.y, N.y, 0.6), H = (N.y - HP.y) * 0.66, YL = 0xcdf01a, up = pto ? YL : 0x0c1220, shell = (y, q, c, r0 = 1, r1 = 1) => [new T.CylinderGeometry(0.17 * r1, 0.17 * r0, q, 28, 1, true), c, [0, y, 0], [0, 0, 0], [1.1, 1, 0.98]], ps = [shell(-H * 0.27, H * 0.46, pto ? 0x15171a : 0x0c1220, 0.93, 1), shell(H * 0.22, H * 0.54, up, 1, 0.95)];
    for (const y of [-H * 0.27]) for (const x of [-0.09, 0, 0.09]) ps.push([new T.BoxGeometry(0.07, 0.085, 0.03), DK, [x, y, 0.168 - Math.abs(x) * 0.22], [0, x * 1.6, 0]]);
    for (const s of [-1, 1]) ps.push([new T.TorusGeometry(0.135, 0.013, 6, 16, Math.PI), up, [s * 0.1, H * 0.45, 0.0], [0, Math.PI / 2, 0], [1, 0.46, 2.4]]); ps.push([new T.BoxGeometry(0.035, 0.075, 0.03), DK, [0.115, H * 0.36, 0.145]], [new T.CylinderGeometry(0.004, 0.004, 0.09, 6), DK, [0.125, H * 0.36 + 0.075, 0.145]]);
    const txt = canvasTex(256, 192, (c, w, q) => { c.clearRect(0, 0, w, q); c.fillStyle = pto ? '#4a5058' : '#f3f4f5'; c.textAlign = 'center'; c.font = '900 56px Arial'; c.fillText('POLICÍA', w / 2, 62, 240); c.font = '900 40px Arial'; c.font = '900 50px Arial'; c.fillText(pto ? 'PUERTO' : 'CANET', w / 2, 114, 240); c.fillText('CITY', w / 2, 164, 240); }), tm = MAT(0xffffff, 0.6, 0, { map: txt, transparent: true, polygonOffset: true, polygonOffsetFactor: -3 });
    const a = 0.72, tb = new T.Mesh(new T.CylinderGeometry(0.1725, 0.1725, 0.17, 16, 1, true, Math.PI - a, 2 * a), tm), tf = new T.Mesh(new T.CylinderGeometry(0.173, 0.173, 0.075, 10, 1, true, -0.62, 0.52), tm); for (const o of [tb, tf]) o.scale.set(1.1, 1, 0.98); tb.position.y = H * 0.2; tf.position.y = H * 0.24;
    const ck = new T.Mesh(new T.CylinderGeometry(0.172, 0.171, 0.03, 28, 1, true), MAT(0xffffff, 0.6, 0, { map: checker(40), side: T.DoubleSide })); ck.scale.set(1.1, 1, 0.98); ck.position.y = -H * 0.045; ck.visible = pto; mk.side = T.DoubleSide;
    const cha = hang('Spine2', V3(N.x, cy, N.z + 0.012), ps, [tb, tf, ck]); if (p.base) cha.scale.z *= 1.2;   // el de ella, con más sitio delante
    const q = [[new T.TorusGeometry(0.158, 0.021, 8, 28), DK, [0, 0.055, 0], [Math.PI / 2, 0, 0], [1.05, 0.84, 1]], [new T.BoxGeometry(0.05, 0.16, 0.075), DK, [-0.19, -0.02, 0.0]], [new T.BoxGeometry(0.032, 0.06, 0.04), 0x0c0d0f, [-0.195, 0.075, -0.012], [0.25, 0, 0]], [new T.CylinderGeometry(0.014, 0.014, 0.3, 8), 0x0c0d0f, [0.19, -0.03, 0.02], [0.1, 0, 0]], [new T.BoxGeometry(0.045, 0.08, 0.05), DK, [0.165, 0.03, 0.07]], [new T.BoxGeometry(0.06, 0.05, 0.035), DK, [0.05, 0.05, -0.135]]]; hang('Hips', V3(HP.x, HP.y + 0.02, HP.z), q); }
  for (const s of ['Left', 'Right']) { const a = W(s + 'Foot'), b = W(s + 'ToeBase'), y = Math.min(a.y, b.y), L = b.z - a.z; hang(s + 'Foot', V3(a.x, y, a.z), [[new T.SphereGeometry(1, 14, 10), DK, [(b.x - a.x) * 0.6, 0.008, L * 0.6], [0, 0, 0], [0.06, 0.066, 0.165]], [new T.CylinderGeometry(0.056, 0.062, 0.15, 14), DK, [0, 0.06, -0.008]]]); }
  body.rotation.y = Math.PI / 2; { const [a, b] = [[1, 1], [0.97, 1.05], [1.02, 1.04], [0.985, 0.98]][p.look]; body.scale.set(b, a, b); } const label = makeLabel('¡ALTO!'); label.visible = false; scene.add(label); return { h, inn, body, label };
}
const pS = { p: V3(), q: new T.Quaternion(), a: V3(), b: V3(), y: new T.Quaternion(), z: new T.Quaternion(), Z: V3(0, 0, 1), sj: {} };
function copShow(p, u, dt, t) {
  const c = p.car, I = p.fig.inn, st = p.s, quad = c.K.quad, k = st === 'seat' ? 1 : st === 'board' ? ease(p.t / 0.95) : 0; p.gait += gaitRate(p.sp) * dt * (p.sp > 0.05 ? 1 : 0);
  pS.p.set(c.K.seat[0] - (p.tr ? quad ? 0.42 : 0.92 : 0), c.K.seat[1], quad ? 0 : p.seat * -c.K.seat[2]).applyQuaternion(c.q).add(pS.a.set(c.x, c.y, c.z));
  const CS = CAR, seat = () => { CAR = c; poseSeat(c.st, t, quad); CAR = CS; if (!quad && p.seat > 0) { J.aF.set(0.16, 0.66, 0.34); J.aB.set(-0.16, 0.66, 0.34); J.eF.set(0.3, 0.8, 0.08); J.eB.set(-0.3, 0.8, 0.08); J.gF = J.gB = 0.3; } };
  if (st === 'seat') { I.position.copy(pS.p); I.quaternion.copy(c.q); seat(); }
  else if (st === 'out' || st === 'step') {
    // sale a tirones, da traspiés de espaldas con los brazos abiertos, se apoya en la rodilla y se rehace
    const pull = st === 'out', q = ease(p.t / 0.5), w = pull ? ease((p.t - 0.3) / 0.25) * (1 - ease((p.t - 1.05) / 0.35)) : 0, dn = pull ? ease((p.t - 1.0) / 0.35) * (1 - ease((p.t - 1.55) / 0.55)) : 0, bk = p.bk || 0; p.gait -= gaitRate(bk) * dt * (bk > 0.05 ? 1 : 0);
    pS.b.set(p.x, groundH(p.x, p.z), p.z); I.position.set(p.x, lerp(pS.p.y, pS.b.y, q) + 0.22 * Math.sin(Math.PI * q), p.z); if (q >= 1) I.position.copy(pS.b);
    pS.y.setFromAxisAngle(UP, -p.h).multiply(pS.z.setFromAxisAngle(pS.Z, 0.3 * w + 0.05 * w * Math.sin(p.t * 13) - 0.3 * dn)); I.quaternion.copy(c.q).slerp(pS.y, q); seat(); saveJ(); poseWalk({ ...STILL, sp: bk, gait: p.gait, cr: 0.12 * w + 0.5 * dn }, p.fig.h, 'kite', t);
    if (w > 0) { const y = Math.sin(p.t * 11) * 0.13; J.aF.lerp(pS.a.set(0.56, 1.28 + y, 0.2), w); J.aB.lerp(pS.a.set(-0.56, 1.34 - y, 0.16), w); }
    if (dn > 0) { J.aF.lerp(pS.a.set(J.kF.x, J.kF.y + 0.09, J.kF.z + 0.03), dn); J.aB.lerp(pS.a.set(-0.4, J.ch.y - 0.42, 0.26), dn); }
    if (w + dn > 0) { const k2 = Math.min(1, w + dn); J.eF.lerp(pS.a.lerpVectors(J.sF, J.aF, 0.5).add(pS.p.set(0.07, -0.05, -0.05)), k2); J.eB.lerp(pS.a.lerpVectors(J.sB, J.aB, 0.5).add(pS.p.set(-0.07, -0.05, -0.05)), k2); }
    if (!pull) { const g = Math.sin(Math.PI * clamp(p.t / 0.8, 0, 1)) * q; J.ch.z += 0.05 * g; } mixJ(q);
  } else {
    pS.b.set(p.x, Math.max(groundH(p.x, p.z), -0.8), p.z); pS.y.setFromAxisAngle(UP, -p.h);
    if (st === 'board') { I.position.copy(pS.b).lerp(pS.p, k); I.position.y += 0.35 * Math.sin(Math.PI * k); I.quaternion.copy(pS.y).slerp(c.q, k); poseWalk(STILL, p.fig.h, 'kite', t); saveJ(); seat(); mixJ(k); }
    else {
      const jg = st === 'run' && p.jig > 0 ? Math.sin(Math.PI * (1 - p.jig / 0.55)) : 0; I.position.copy(pS.b); I.position.y += 0.2 * jg; I.quaternion.copy(pS.y).multiply(pS.z.setFromAxisAngle(pS.Z, -0.16 * jg)); poseWalk({ ...STILL, sp: p.sp, gait: p.gait }, p.fig.h, 'kite', t); if (jg) { J.aF.lerp(pS.a.set(0.42, 1.35, 0.3), jg); J.aB.lerp(pS.a.set(-0.42, 1.35, 0.3), jg); J.eF.lerpVectors(J.sF, J.aF, 0.5); J.eB.lerpVectors(J.sB, J.aB, 0.5); } const near = st === 'hold' && p.t > 0.8 ? 1 : 0, pt = !near && u.bub && u.bub.t > 0 && st === 'run' ? 1 : 0;
      if (near) { J.aF.set(0.12, 1.3, 0.5); J.aB.set(-0.1, 1.0, 0.46); } else if (pt) J.aB.set(-0.2, 1.42 + 0.03 * Math.sin(t * 12), 0.58);   // lo sujeta, o señala mientras grita
      if (near) { J.eF.lerpVectors(J.sF, J.aF, 0.5); J.eF.y -= 0.08; J.gF = 0.8; } if (near || pt) { J.eB.lerpVectors(J.sB, J.aB, 0.5); J.eB.y -= 0.06; } if (p.em) apPosa(p, t); if (p.pose) p.pose(p, t);
    }
  }
  if (!p.em && p.fig.em) p.fig.em.visible = false; I.updateMatrixWorld(true); poseHuman(p.fig.h, J);
}
function showPolicia(dt, t) {
  for (const u of UNITS) {
    if (!u.L) continue; const d = Math.min(...u.cars.map(c => Math.hypot(camera.position.x - c.x, camera.position.z - c.z)), ...u.cops.map(p => p.s === 'seat' ? 1e9 : Math.hypot(camera.position.x - p.x, camera.position.z - p.z)));
    const al = u.m === 'ser' ? !!VID.sir() : u.hid && u.hid.st.pc && u.hid.st.pc[3] ? !!u.hid.st.pc[4] : u.m !== 'pat' || !!u.hid; apLetreros(u, dt); if (u.bub) { u.bub.t -= dt; }
    u.cars.forEach((c, i) => {
      const L = c.m.lamp; L.emissiveIntensity = al ? (Math.sin(t * 17 + i * 2) > 0 ? 3.2 : 0.2) : u.near ? 1.2 + Math.sin(t * 6) : 0.15; c.m.g.visible = true;
      if (c.m.doors) { const mine = CAR === c && (WK.ph === 'steal' && WK.t > 0.15 || WK.ph === 'sit' && c.seat < 0.75 || WK.ph === 'off' || WK.ph === 'arrest' && WK.t < 1.6); c.m.doors.forEach((o, k) => { const sd = k ? 1 : -1, op = mine && (WK.ph === 'steal' || sd === (WK.ph === 'arrest' ? Math.sign(carSideOf(c)) : c.side)) || u.cops.some(p => p.car === c && p.seat === sd && (p.s === 'board' || p.s === 'out' && p.t < 0.8)); o.rotation.y = lerp(o.rotation.y, op ? -sd * 1.15 : 0, clamp(dt * 8, 0, 1)); }); }
    });
    for (const p of u.cops) {
      if (!p.fig) { if (d < 230 && !u.wait) { p.fig = copBuild(p); u.wait = 12; if (!p.fig) continue; } else { u.wait = Math.max(0, (u.wait || 0) - 1); continue; } }
      const I = p.fig.inn, on = d < 380 && !p.oc; I.visible = on; p.fig.label.visible = false; if (!on) continue; copShow(p, u, dt, t);
    }
    if (u.bub && u.bub.t > 0) { const p = u.cops.filter(q => q.fig && q.fig.inn.visible).sort((a, b) => Math.hypot(a.fig.inn.position.x - R.x, a.fig.inn.position.z - R.z) - Math.hypot(b.fig.inn.position.x - R.x, b.fig.inn.position.z - R.z))[0]; if (p) { if (u.bub.txt !== p.txt) { scene.remove(p.fig.label); p.fig.label = makeLabel(u.bub.txt); scene.add(p.fig.label); p.txt = u.bub.txt; } const L = p.fig.label, q = p.fig.inn.position, ds = clamp(q.distanceTo(camera.position) / 9, 0.8, 3); L.visible = true; L.position.set(q.x, q.y + 2.25, q.z); L.scale.set(2.4 * ds, 0.6 * ds, 1); } }
  }
}
const carSideOf = c => { const h = Math.cos(c.h), s = Math.sin(c.h), p = c.p0 || [c.x, c.z]; return -s * (p[0] - c.x) + h * (p[1] - c.z); };
// el jugador: tira de los agentes, o manos arriba
function poseRobo(t) {
  const w = WK.t; if (WK.ph === 'steal') {   // agarra, tira echando el cuerpo atrás y lo aparta de un empujón
    const k = ease(w / 0.4) * (1 - ease((w - 1.2) / 0.4)), pl = ease((w - 0.5) / 0.3) * (1 - ease((w - 0.82) / 0.16)), ps = ease((w - 0.82) / 0.16) * (1 - ease((w - 1.12) / 0.3)), z = 0.5 - 0.24 * pl + 0.12 * ps, y = 1.24 - 0.1 * pl + 0.06 * ps;
    J.ch.z += -0.1 * pl + 0.1 * ps; J.hd.z += -0.1 * pl + 0.09 * ps; for (const S of [J.sF, J.sB]) S.z += -0.1 * pl + 0.1 * ps;
    for (const [A, E, S, s] of [[J.aF, J.eF, J.sF, 1], [J.aB, J.eB, J.sB, -1]]) { A.lerp(pS.a.set(s * 0.15, y, z), k); E.lerp(pS.b.lerpVectors(S, A, 0.5).add(pS.a.set(s * 0.11, -0.08, -0.05)), k); } J.gF = J.gB = lerp(0.35, 1, k * (1 - ps)); return;
  }
  const k = ease((w - 0.9) / 0.35); for (const [A, E, S, s] of [[J.aF, J.eF, J.sF, 1], [J.aB, J.eB, J.sB, -1]]) { A.lerp(pS.a.set(s * 0.3, 1.82, 0.08), k); E.lerp(pS.b.set(s * 0.4, 1.52, 0.04), k); } J.gF = J.gB = lerp(0.35, 0.05, k);
}
// ---- mapa y marcador
function polDots(g, xy, W, H) { for (const u of UNITS) if (u.m !== 'ser' && (u.m !== 'pat' || u.hid && !(u.hid.st.pc && u.hid.st.pc[3]))) for (const p of u.cops) if (p.s !== 'seat') { const [a, b] = xy(p.x, p.z); if (a < 0 || b < 0 || a > W || b > H) continue; g.fillStyle = Math.sin(performance.now() / 90) > 0 ? '#2563ff' : '#ff2a2a'; g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.arc(a, b, 4, 0, TAU); g.fill(); g.stroke(); } }
const polHud = () => { const u = CAR.pol; if (!u || u.m === 'ser') return ''; const d = Math.min(...u.cops.map(p => p.s === 'seat' ? 1e9 : Math.hypot(p.x - R.x, p.z - R.z))); return d < 1e8 ? ' ROBADO · POLICÍA A ' + d.toFixed(0) + ' M' : ''; };
