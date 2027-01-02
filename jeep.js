'use strict';
// =====================================================================================
//  EL JEEP DE LA PLAYA: aparcado junto al espigón. Te acercas andando, subes, conduces por la arena, las dunas y
//  las calles, y te bajas donde quieras. Si tu material está al lado, se carga en la baca y viaja contigo.
//  Fases (WK.ph): geton (ir a la puerta) → sit → drive → off → free
//  Ejes del jeep: +X = hacia delante, +Z = su derecha, el conductor va a la izquierda (z = -0.36)
// =====================================================================================
const mkCar = (home, K) => ({ K, ...home, y: 0, v: 0, vh: home.h, st: 0, spin: 0, gas: 0, pit: 0, get load() { return LOAD.on; }, set load(v) { LOAD.on = v; }, used: false, q: new T.Quaternion(), seat: 0, side: -1, near: [], cam: 0, tr: 0 });
// medidas: media longitud, media anchura, ejes, ancho de vía, radio de rueda, asiento, puerta y velocidad (calle, agua, arena)
const LOAD = { on: false };   // el material va en la baca del jeep
const JEEP = mkCar(JEEP_HOME, { n: 'JEEP', l: 2, w: 0.86, ax: 1.25, tk: 0.8, r: 0.42, seat: [-0.25, 0.45, -0.36], door: [-0.25, 1.36], vm: [17, 5, 12.5], cap: true });
const QUAD = mkCar(QUAD_HOME, { n: 'QUAD', l: 1.08, w: 0.6, ax: 0.64, tk: 0.44, r: 0.32, seat: [-0.1, 0, 0], door: [-0.1, 1.0], vm: [16, 5, 14.5], quad: true });
const CARS = [JEEP, QUAD]; let CAR = JEEP;   // CAR = el que usas (o el que tienes más cerca)
const inCar = () => WK.ph === 'geton' || WK.ph === 'sit' || WK.ph === 'drive' || WK.ph === 'off' || WK.ph === 'push' || WK.ph === 'flip';
const carPt = (lx, lz) => { const c = Math.cos(CAR.h), s = Math.sin(CAR.h); return [CAR.x + c * lx - s * lz, CAR.z + s * lx + c * lz]; };
const carLocal = (x, z) => { const c = Math.cos(CAR.h), s = Math.sin(CAR.h), dx = x - CAR.x, dz = z - CAR.z; return [c * dx + s * dz, -s * dx + c * dz]; };
const inCarBox = (x, z, m) => { const C = CAR; let r = false; for (CAR of CARS) { const [a, b] = carLocal(x, z); if (!(CAR.K.para && PARA.enAire(CAR)) && Math.abs(a) < CAR.K.l + m && Math.abs(b) < CAR.K.w + m) r = true; } CAR = C; return r; };

// ---- el modelo: carrocería abierta, barras, baca, asientos y ruedas de tacos
const [makeJeep, makeQuad] = (() => {
  const PAINT = 0xe2582a, BLACK = 0x17191b, DARK = 0x2a2d30, SEAT = 0x4a3c30, STEEL = 0xb9bec2;
  const rbox = (w, h, d, r = 0.04) => {   // caja con cantos redondeados
    const s = new T.Shape(), a = w / 2 - r, b = h / 2 - r; s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 3 }); g.translate(0, 0, -d / 2 + r); return g;
  };
  const plate = (pts, th) => { const s = new T.Shape(pts.map(p => new T.Vector2(...p))), g = new T.ExtrudeGeometry(s, { depth: th, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2 }); g.translate(0, 0, -th / 2); return g; };
  const bar = (a, b, r, c) => { const A = V3(...a), B = V3(...b), d = B.clone().sub(A), L = d.length(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(UP, d.normalize())); return [new T.CylinderGeometry(r, r, L, 8), c, A.add(B).multiplyScalar(0.5).toArray(), [e.x, e.y, e.z]]; };
  const cyl = (r, l, n = 20) => new T.CylinderGeometry(r, r, l, n);
  const side = [[-1.86, 0.58], [-1.78, 0.58], [-1.72, 0.86], [-1.5, 0.98], [-1.0, 0.98], [-0.78, 0.86], [-0.7, 0.56], [0.62, 0.56], [0.66, 1.16], [0.5, 1.2], [0.42, 0.84], [-0.42, 0.84], [-0.56, 1.18], [-1.86, 1.18]];
  const paint = [], black = [], glassP = [], shine = [];
  for (const s of [-1, 1]) {
    paint.push([plate(side, 0.05), PAINT, [0, 0, s * 0.77]]);
    paint.push([plate([[0.62, 0.62], [0.72, 0.9], [0.62, 1.16], [1.74, 1.1], [1.74, 0.72], [1.68, 0.62]].slice(1), 0.05), PAINT, [0, 0, s * 0.6]]);   // costados del capó
    for (const ax of [1.25, -1.25]) black.push([plate([[ax - 0.62, 0.7], [ax - 0.5, 0.96], [ax - 0.4, 1.0], [ax + 0.4, 1.0], [ax + 0.52, 0.94], [ax + 0.62, 0.68], [ax + 0.57, 0.66], [ax + 0.46, 0.88], [ax + 0.36, 0.94], [ax - 0.36, 0.94], [ax - 0.45, 0.9], [ax - 0.57, 0.68]], 0.26), BLACK, [0, 0, s * 0.86]]);   // aletas
    black.push([rbox(1.3, 0.07, 0.2, 0.025), BLACK, [-0.02, 0.5, s * 0.88]]);                             // estribos
    black.push(bar([0.56, 1.2, s * 0.72], [0.4, 1.96, s * 0.66], 0.03, BLACK), bar([0.4, 1.96, s * 0.66], [-0.55, 2.02, s * 0.66], 0.03, BLACK), bar([-0.55, 1.1, s * 0.7], [-0.55, 2.02, s * 0.66], 0.035, BLACK), bar([-0.55, 2.02, s * 0.66], [-1.72, 1.94, s * 0.66], 0.03, BLACK), bar([-1.72, 1.15, s * 0.7], [-1.72, 1.94, s * 0.66], 0.03, BLACK));   // barras
    black.push([rbox(0.05, 0.16, 0.2, 0.02), BLACK, [0.52, 1.36, s * 0.96]], bar([0.55, 1.26, s * 0.76], [0.52, 1.32, s * 0.92], 0.012, BLACK));   // retrovisores
    shine.push([cyl(0.105, 0.05), 0xf6f5ee, [1.8, 0.93, s * 0.44], [0, 0, Math.PI / 2]], [new T.TorusGeometry(0.11, 0.016, 8, 22), STEEL, [1.815, 0.93, s * 0.44], [0, Math.PI / 2, 0]], [cyl(0.045, 0.04), 0xf0921e, [1.8, 0.76, s * 0.44], [0, 0, Math.PI / 2]], [rbox(0.04, 0.16, 0.1, 0.012), 0xc01f1a, [-1.9, 0.98, s * 0.66]]);
    // asientos: cojín, respaldo y reposacabezas
    black.push([rbox(0.5, 0.16, 0.46, 0.05), SEAT, [-0.28, 0.86, s * 0.36]], [rbox(0.13, 0.62, 0.44, 0.05), SEAT, [-0.55, 1.2, s * 0.36], [0, 0, 0.16]], [rbox(0.09, 0.16, 0.26, 0.035), SEAT, [-0.62, 1.58, s * 0.36], [0, 0, 0.1]]);
    black.push(bar([1.0, 2.0, s * 0.66], [0.42, 1.99, s * 0.66], 0.001, BLACK));
    black.push([rbox(0.1, 0.05, 0.1, 0.015), BLACK, [1.86, 0.44, s * 0.4]]);
  }
  paint.push([rbox(1.14, 0.06, 1.24, 0.028), PAINT, [1.18, 1.15, 0], [0, 0, -0.045]], [rbox(0.42, 0.04, 0.5, 0.018), PAINT, [1.2, 1.19, 0], [0, 0, -0.045]], [rbox(0.05, 0.56, 1.56, 0.02), PAINT, [-1.86, 0.88, 0]], [rbox(0.06, 0.5, 1.22, 0.02), PAINT, [1.75, 0.87, 0]], [rbox(0.16, 0.16, 1.5, 0.05), PAINT, [0.58, 1.13, 0]]);
  black.push([rbox(2.5, 0.05, 1.5, 0.02), DARK, [-0.6, 0.6, 0]], [rbox(0.05, 0.56, 1.4, 0.02), DARK, [0.6, 0.86, 0]], [rbox(0.2, 0.26, 1.36, 0.05), DARK, [0.46, 1.06, 0]], [rbox(3.5, 0.1, 0.72, 0.03), BLACK, [0, 0.46, 0]],
    [rbox(0.05, 0.3, 0.62, 0.02), BLACK, [1.785, 0.88, 0]], ...[0.79, 0.86, 0.93, 1.0].map(y => [rbox(0.02, 0.022, 0.58, 0.008), STEEL, [1.815, y - 0.01, 0]]),                    // rejilla de lamas
    [rbox(0.16, 0.15, 1.62, 0.05), BLACK, [1.92, 0.56, 0]], [rbox(0.14, 0.14, 1.56, 0.05), BLACK, [-1.98, 0.56, 0]], [cyl(0.09, 0.3), DARK, [1.93, 0.68, 0], [Math.PI / 2, 0, 0]],   // parachoques y cabrestante
    [rbox(0.46, 0.14, 1.14, 0.05), SEAT, [-1.2, 0.86, 0]], [rbox(0.12, 0.46, 1.12, 0.05), SEAT, [-1.46, 1.12, 0], [0, 0, 0.14]],                                                    // banco de atrás
    bar([0.4, 1.96, -0.66], [0.4, 1.96, 0.66], 0.03, BLACK), bar([-0.55, 2.02, -0.66], [-0.55, 2.02, 0.66], 0.035, BLACK), bar([-1.72, 1.94, -0.66], [-1.72, 1.94, 0.66], 0.03, BLACK), bar([0.56, 1.22, -0.72], [0.56, 1.22, 0.72], 0.03, BLACK), bar([0.48, 1.58, 0.0], [0.55, 1.24, 0.0], 0.001, BLACK));
  // baca: marco y travesaños
  for (const s of [-1, 1]) { black.push(bar([0.45, 2.16, s * 0.68], [-1.78, 2.16, s * 0.68], 0.022, BLACK)); for (const x of [0.4, -0.55, -1.7]) black.push(bar([x, 1.96, s * 0.66], [x, 2.16, s * 0.68], 0.018, BLACK)); }
  for (let x = 0.45; x > -1.8; x -= 0.372) black.push(bar([x, 2.12, -0.68], [x, 2.12, 0.68], 0.016, BLACK));
  glassP.push([new T.PlaneGeometry(1.3, 0.72), 0xffffff, [0.475, 1.6, 0], [0, Math.PI / 2, 0]]);
  shine.push([rbox(0.012, 0.11, 0.42, 0.004), 0xf2f2ee, [2.005, 0.56, 0]], [rbox(0.012, 0.11, 0.42, 0.004), 0xf2f2ee, [-2.055, 0.56, 0.45]], [cyl(0.03, 0.3, 10), STEEL, [-1.95, 0.42, -0.55], [0, 0, Math.PI / 2]], bar([0.62, 1.2, 0.66], [0.55, 2.5, 0.66], 0.006, BLACK));
  // rueda: cubierta con tacos, llanta y tuercas (el eje, a lo largo de Z)
  const wheel = (() => {
    const prof = [[0.23, -0.12], [0.33, -0.135], [0.395, -0.125], [0.41, -0.09], [0.41, 0.09], [0.395, 0.125], [0.33, 0.135], [0.23, 0.12]].map(p => new T.Vector2(...p)), ty = new T.LatheGeometry(prof, 30); ty.rotateX(Math.PI / 2);
    const P = [[ty, 0x1b1c1d]], lug = new T.BoxGeometry(0.03, 0.055, 0.1); for (let i = 0; i < 26; i++) for (const s of [-1, 1]) { const a = (i + (s > 0 ? 0.5 : 0)) / 26 * TAU; P.push([lug, 0x202122, [Math.cos(a) * 0.415, Math.sin(a) * 0.415, s * 0.072], [0, 0, a]]); }
    for (const s of [-1, 1]) { P.push([new T.TorusGeometry(0.225, 0.02, 8, 26), 0x8f9498, [0, 0, s * 0.1]], [cyl(0.215, 0.03, 26), 0x54585c, [0, 0, s * 0.055], [Math.PI / 2, 0, 0]], [cyl(0.05, 0.05, 14), 0x1a1a1a, [0, 0, s * 0.085], [Math.PI / 2, 0, 0]]); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; P.push([new T.BoxGeometry(0.17, 0.055, 0.03), 0xa7acb0, [Math.cos(a) * 0.12, Math.sin(a) * 0.12, s * 0.08], [0, 0, a]]); } }
    return mergeParts(P);
  })();
  const steer = mergeParts([[new T.TorusGeometry(0.175, 0.017, 8, 28), BLACK], [cyl(0.045, 0.04, 14), DARK, [0, 0, 0], [Math.PI / 2, 0, 0]], ...[0.3, Math.PI - 0.3, -Math.PI / 2].map(a => [new T.BoxGeometry(0.16, 0.028, 0.014), DARK, [Math.cos(a) * 0.09, Math.sin(a) * 0.09, 0], [0, 0, a]])]);
  // el material plegado encima: la bolsa de la cometa o el ala, con sus correas
  const bagK = mergeParts([[new T.CapsuleGeometry(0.17, 1.35, 6, 14), 0xb9e82e, [-0.65, 2.35, 0.42], [0, 0, Math.PI / 2]], ...[-0.45, 0, 0.45].map(d => [new T.TorusGeometry(0.178, 0.014, 6, 18), BLACK, [-0.65 + d, 2.35, 0.42], [0, Math.PI / 2, 0]])]);
  const bagW = mergeParts([[new T.CapsuleGeometry(0.15, 1.35, 6, 14), 0xd23a34, [-0.65, 2.33, 0.45], [0, 0, Math.PI / 2]], ...[-0.45, 0, 0.45].map(d => [new T.TorusGeometry(0.158, 0.014, 6, 18), BLACK, [-0.65 + d, 2.33, 0.45], [0, Math.PI / 2, 0]])]);
  const gP = mergeParts(paint), gB = mergeParts(black), gS = mergeParts(shine), gG = mergeParts(glassP);
  const mP = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.1, clearcoat: 0.8, clearcoatRoughness: 0.12 }), mB = MAT(0xffffff, 0.75, 0.05, { vertexColors: true }), mS = MAT(0xffffff, 0.22, 0.35, { vertexColors: true }), mG = MAT(0xbfe3ee, 0.04, 0.1, { transparent: true, opacity: 0.16, side: T.DoubleSide, depthWrite: false });

  // ---- el quad rojo de socorrismo: aletas, asiento, baúl negro, parrillas, manillar y la boya de rescate
  const RED = 0xd01c20, arch = (cx, cy, r0, r1, a0, a1, w, z, c) => { const s = new T.Shape(); s.absarc(0, 0, r1, a0, a1, false); s.absarc(0, 0, r0, a1, a0, true); const g = new T.ExtrudeGeometry(s, { depth: w, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2, curveSegments: 14 }); g.translate(0, 0, -w / 2); return [g, c, [cx, cy, z]]; };
  const qp = [], qb = [], qs = [];
  for (const s of [-1, 1]) {
    qp.push(arch(0.64, 0.32, 0.41, 0.455, 0.35, 2.75, 0.26, s * 0.43, RED), arch(-0.64, 0.32, 0.41, 0.455, 0.4, 2.6, 0.26, s * 0.43, RED));   // pasos de rueda
    qp.push([plate([[0.3, 0.52], [0.24, 0.9], [0.02, 0.86], [-0.14, 0.72], [-0.1, 0.52]], 0.03), RED, [0, 0, s * 0.2]], [plate([[-0.28, 0.5], [-0.36, 0.78], [-0.24, 0.84], [-0.12, 0.7], [-0.14, 0.5]], 0.03), RED, [0, 0, s * 0.27]]);   // costados
    qb.push([rbox(0.62, 0.04, 0.25, 0.015), BLACK, [0, 0.37, s * 0.35]], bar([0.3, 0.38, s * 0.45], [-0.3, 0.38, s * 0.45], 0.016, BLACK), [plate([[0.3, 0.36], [0.36, 0.66], [0.28, 0.66], [0.2, 0.36]], 0.24), DARK, [0, 0, s * 0.35]]);   // estriberas y guardabarros
    qb.push(bar([0.7, 0.36, 0], [0.64, 0.32, s * 0.4], 0.025, BLACK), bar([-0.64, 0.32, 0], [-0.64, 0.32, s * 0.4], 0.03, BLACK), bar([0.6, 0.72, s * 0.16], [0.64, 0.38, s * 0.28], 0.032, 0xc8ccd0), bar([-0.6, 0.72, s * 0.16], [-0.64, 0.38, s * 0.28], 0.032, 0xc8ccd0));   // trapecios y amortiguadores
    for (const [x0, x1, y] of [[0.4, 1.0, 0.99], [-0.98, -0.36, 0.92]]) { qb.push(bar([x0, y, s * 0.42], [x1, y, s * 0.42], 0.014, BLACK), bar([(x0 + x1) / 2 + 0.1, y, s * 0.3], [(x0 + x1) / 2 + 0.1, 0.72, s * 0.22], 0.013, BLACK)); }
    qb.push(bar([1.04, 0.42, s * 0.2], [1.1, 0.78, s * 0.24], 0.02, BLACK), bar([0.9, 0.42, s * 0.2], [1.04, 0.42, s * 0.2], 0.02, BLACK));   // defensa
    qs.push([new T.SphereGeometry(1, 14, 10), 0xf6f5ee, [0.97, 0.76, s * 0.2], [0, 0, 0], [0.05, 0.055, 0.085]], [rbox(0.03, 0.06, 0.1, 0.01), 0xb01512, [-1.03, 0.74, s * 0.36]]);
  }
  qp.push([plate([[0.98, 0.64], [1.0, 0.8], [0.8, 0.91], [0.3, 1.0], [0.16, 0.95], [0.16, 0.6]], 0.42), RED], [rbox(0.4, 0.07, 1.12, 0.03), RED, [0.62, 0.775, 0]], [rbox(0.42, 0.07, 1.12, 0.03), RED, [-0.65, 0.775, 0]], [rbox(0.7, 0.1, 0.62, 0.04), RED, [-0.66, 0.77, 0]]);
  qb.push([plate([[0.2, 0.93], [0.06, 0.9], [-0.12, 0.85], [-0.36, 0.86], [-0.42, 0.9], [-0.42, 0.76], [0.2, 0.76]], 0.28), 0x1f2123], [rbox(0.62, 0.36, 0.34, 0.05), DARK, [0, 0.52, 0]], [rbox(1.5, 0.12, 0.2, 0.03), BLACK, [0, 0.4, 0]], [rbox(0.06, 0.14, 0.36, 0.02), BLACK, [1.0, 0.62, 0]],
    bar([1.1, 0.78, -0.24], [1.1, 0.78, 0.24], 0.02, BLACK), bar([1.04, 0.42, -0.2], [1.04, 0.42, 0.2], 0.02, BLACK), ...[0.4, 0.55, 0.7, 0.85, 1.0].map(x => bar([x, 0.99, -0.42], [x, 0.99, 0.42], 0.012, BLACK)), ...[-0.98, -0.67, -0.36].map(x => bar([x, 0.92, -0.42], [x, 0.92, 0.42], 0.012, BLACK)),
    [rbox(0.68, 0.24, 0.9, 0.05), 0x222426, [-0.76, 1.06, 0]], [rbox(0.72, 0.13, 0.94, 0.05), 0x2b2e30, [-0.76, 1.25, 0]], [rbox(0.1, 0.24, 0.6, 0.04), 0x2b2e30, [-0.42, 1.24, 0]], [cyl(0.045, 0.4, 12), DARK, [-0.85, 0.5, 0.2], [0, 0, 1.45]]);   // baúl con respaldo y escape
  qs.push([rbox(0.02, 0.05, 0.34, 0.008), 0xd01c20, [-1.125, 1.22, 0]], [rbox(0.012, 0.15, 0.22, 0.004), 0xf2f2ee, [-1.05, 0.62, 0]], [new T.CapsuleGeometry(0.085, 0.42, 6, 14), 0xf2641c, [0.72, 1.09, 0], [Math.PI / 2, 0, 0], [1.25, 1, 1]], ...[-0.13, 0.13].map(z => [new T.TorusGeometry(0.094, 0.012, 6, 16), 0xf2d12c, [0.72, 1.09, z], [0, 0, 0], [1.25, 1, 1]]));
  const qh = [bar([0, -0.3, 0], [0, 0.02, 0], 0.025, BLACK), [rbox(0.1, 0.09, 0.16, 0.03), DARK, [0.02, 0.05, 0]]];   // manillar
  for (const s of [-1, 1]) qh.push(bar([0, 0.02, 0], [0, 0.13, s * 0.16], 0.014, BLACK), bar([0, 0.13, s * 0.16], [-0.05, 0.14, s * 0.42], 0.014, BLACK), bar([-0.032, 0.137, s * 0.3], [-0.052, 0.141, s * 0.43], 0.021, DARK), bar([0.04, 0.14, s * 0.24], [0.02, 0.14, s * 0.4], 0.007, STEEL), bar([0, 0.14, s * 0.22], [0.02, 0.36, s * 0.34], 0.008, BLACK), [rbox(0.03, 0.09, 0.14, 0.012), BLACK, [0.02, 0.38, s * 0.38]]);
  const gQP = mergeParts(qp), gQB = mergeParts(qb), gQS = mergeParts(qs), gQH = mergeParts(qh);
  const sosM = MAT(0xffffff, 0.6, 0, { map: canvasTex(256, 96, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '900 84px Arial'; c.textAlign = 'center'; c.fillText('S.O.S', w / 2, 78); }), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 });
  const mQ = MAT(0x6a6a6a, 0.75, 0.05, { vertexColors: true });   // llantas negras
  const makeQuad = () => {
    const g = new T.Group(); for (const [a, m] of [[gQP, mP], [gQB, mB], [gQS, mS]]) { const o = new T.Mesh(a, m); o.castShadow = o.receiveShadow = true; g.add(o); }
    for (const s of [-1, 1]) { const o = new T.Mesh(new T.PlaneGeometry(0.36, 0.13), sosM); o.position.set(0.52, 0.875, s * 0.2235); if (s < 0) o.rotation.y = Math.PI; g.add(o); }
    const wheels = [[0.64, -0.44], [0.64, 0.44], [-0.64, -0.44], [-0.64, 0.44]].map(([x, z]) => { const p = new T.Group(), m = new T.Mesh(wheel, mB); p.position.set(x, 0.32, z); m.material = mQ; m.scale.set(0.76, 0.76, 0.92); m.castShadow = true; p.add(m); g.add(p); return p; });
    const swm = new T.Mesh(gQH, mB); swm.position.set(0.24, 1.0, 0); swm.castShadow = true; g.add(swm); scene.add(g); return { g, wheels, swm, quad: true };
  };
  const makeJeep = () => {
    const g = new T.Group(); for (const [a, m, sh] of [[gP, mP, 1], [gB, mB, 1], [gS, mS, 0], [gG, mG, 0]]) { const o = new T.Mesh(a, m); o.castShadow = !!sh; o.receiveShadow = !!sh; g.add(o); }
    const wheels = [[1.25, -0.8], [1.25, 0.8], [-1.25, -0.8], [-1.25, 0.8]].map(([x, z]) => { const p = new T.Group(), m = new T.Mesh(wheel, mB); p.position.set(x, 0.42, z); m.castShadow = true; p.add(m); g.add(p); return p; });
    const sp = new T.Mesh(wheel, mB); sp.position.set(-2.06, 1.02, 0.1); sp.rotation.y = Math.PI / 2; sp.castShadow = true; g.add(sp);   // la de repuesto
    const sw = new T.Group(), swm = new T.Mesh(steer, mB); sw.position.set(0.235, 1.235, -0.36); sw.rotation.set(0, -Math.PI / 2, 0); sw.rotateX(0.42); sw.add(swm); g.add(sw);
    const bk = new T.Mesh(bagK, mB), bw = new T.Mesh(bagW, mB); bk.castShadow = bw.castShadow = true; bk.visible = bw.visible = false; g.add(bk, bw);
    scene.add(g); return { g, wheels, swm, bk, bw };
  };
  return [makeJeep, makeQuad];
})();
JEEP.m = makeJeep(); QUAD.m = makeQuad();
function dressJeep(m, st, spin, bag) {   // ruedas, volante y bolsa
  if (m.dress) { m.dress(st, spin); return; }   // los de la calle (coches.js)
  m.wheels.forEach((w, i) => { w.rotation.y = i < 2 ? -st : 0; for (const o of w.children) o.rotation.z = -spin; }); if (m.quad) { m.swm.rotation.y = -st; return; } m.swm.rotation.z = -st * 3; m.bk.visible = bag === 'kite'; m.bw.visible = bag === 'wing';
}
// lo apoya sobre el terreno con sus cuatro ruedas
let CARU = null;   // el que se usa de verdad mientras se repasan todos
function settleJeep(dt) { const C = CARU = CAR; for (CAR of CARS) settleCar(dt); CAR = C; }
// uno aparcado, que lleva 90 imágenes sin que nadie lo toque, ya está bien apoyado: no se vuelve a calcular
function aparcadoYa(c) {
  const f = [c.x, c.z, c.h, c.v, c.st, c.spin, c.pit, c.lean, c.wh, c.vu, c.load, c.m.g.visible], p = c.m.g.position, q = c.quieto ||= { f: [], n: 0, p: V3() };
  if (!c.v && !c.vu && q.p.equals(p) && f.every((x, i) => x === q.f[i])) return ++q.n > 90;
  q.f = f;
  q.n = 0;
  q.p.copy(p);
  return false;
}
function settleCar(dt) {
  if (CAR.apa && !CAR.pk) return;   // un hueco vacío (aparcados.js)
  if (CAR.who && CAR.fol) { SH.pinta(CAR); return; }   // lo conduce otro de la sala (compartir.js)
  if (CAR.K.bug) { BUGGYS.posa(CAR, dt, CAR === CARU && WK.ph === 'drive'); return; }   // los del circuito llevan su suspensión (buggys.js)
  if (CAR.K.cross) { MOTOX.posa(CAR, dt, CAR === CARU && WK.ph === 'drive'); return; }   // las de motocross saltan (motocross.js)
  if (CAR.K.roca && !(dt > 0 && CAR !== CARU && aparcadoYa(CAR))) { TREPA.posa(CAR, dt); return; } else if (CAR.K.roca) return;   // trepan por las rocas (trepador.js)
  if (CAR.K.para && PARA.posa(CAR)) return;   // el paramotor, en el aire o flotando (paramotor.js)
  if (CAR.K.ski) { settleMoto(dt, CAR); return; } if (CAR.tra && CAR !== CARU && !CAR.m.g.visible) return;
  if (dt > 0 && CAR !== CARU && aparcadoYa(CAR)) return;
  const DP = !!window.__DRF && Math.abs(CAR.x - 1557) < 60 && Math.abs(CAR.z - 495) < 105; if (DP) DRPISTA.como(CAR);   // en el puente del circuito hay dos suelos
  const { ax, tk } = CAR.K, w = [[ax, -tk], [ax, tk], [-ax, -tk], [-ax, tk]].map(([a, b]) => { const [x, z] = carPt(a, b); return groundH(x, z); });
  if (DP) DRPISTA.como(null);
  if (CAR.wh && !(CAR === CARU && WK.ph === 'drive')) CAR.wh = CAR.wm = 0;
  if (CAR.vu) VUELCO.antes(CAR); CAR.ox = CAR.oz = 0;   // los quads pueden ir a dos ruedas o volcados (vuelco.js)
  const wh = CAR.wh || 0, p = (w[0] + w[1] - w[2] - w[3]) / 2 / (2 * ax) + CAR.pit + Math.tan(wh), r = (w[1] + w[3] - w[0] - w[2]) / 2 / (2 * tk) + (CAR.K.bike ? -Math.tan(CAR.lean || 0) : CAR.K.dft && CAR.df ? clamp(CAR.df.ay * 0.006, -0.055, 0.055) : clamp(CAR.v * CAR.st * 0.012, -0.05, 0.05)), c = Math.cos(CAR.h), s = Math.sin(CAR.h);
  const X = V3(c, p, s).normalize(), Z = V3(-s, r, c).normalize(), Y = V3().crossVectors(Z, X).normalize(); Z.crossVectors(X, Y);
  const q = basisQ(X, Y, Z), y = (w[0] + w[1] + w[2] + w[3]) / 4 - 0.015 + (wh ? ax * Math.sin(Math.abs(wh)) + CAR.K.r * (1 - Math.cos(wh)) : 0), k = dt < 0 ? 1 : clamp(dt * (DP ? 40 : 11), 0, 1); CAR.y = lerp(CAR.y, y, k); CAR.q.slerp(q, k);
  if (CAR.vu) VUELCO.despues(CAR, dt, r);
  CAR.m.g.position.set(CAR.x + CAR.ox, CAR.y, CAR.z + CAR.oz); CAR.m.g.quaternion.copy(CAR.q); dressJeep(CAR.m, CAR.st, CAR.spin, CAR.load ? GAME.mode : ''); CAR.m.g.updateMatrixWorld(true);
}
settleJeep(-1);

// ---- choques: cuánto se mete en algo (0 = libre)
const CARPTS = [[1, 1], [1, 0], [1, -1], [0.5, 1], [0.5, -1], [0, 1], [0, -1], [-0.5, 1], [-0.5, -1], [-1, 1], [-1, 0], [-1, -1]];
function carHit(x, z, h) {
  const c = Math.cos(h), s = Math.sin(h); let p = 0;
  for (const [a1, b1] of CARPTS) { const a = a1 * CAR.K.l, b = b1 * CAR.K.w; const X = x + c * a - s * b, Z = z + s * a + c * b, k = groundC(X, Z); if (k === G_.BUILD || k === G_.BASIN || k === G_.LAG || CALLEJA.roza(X, Z) || (CAR.K.roca && window.__TRE ? TREPA.corta(X, Z, CAR) : k === G_.ROCK || window.__ROC && ROCAS.alto(X, Z) > 0.6 || groundH(X, Z) < -0.4) || X < TERR.x0 + 10 || X > TERR.x1 - 10 && !ESPIGON.pasa(X, Z) || !BORDE.dentro(X, Z)) p += 1; }
  for (const o of CAR.near) { if (o[3] === 1 || o[3] === 2 && Math.abs(CAR.v) > 3.4) continue; const dx = o[0] - x, dz = o[1] - z, a = Math.max(0, Math.abs(c * dx + s * dz) - CAR.K.l), b = Math.max(0, Math.abs(-s * dx + c * dz) - CAR.K.w), d = Math.hypot(a, b); if (d < o[2]) p += 0.05 + o[2] - d; }
  return p;
}

// ---- cargar y descargar el material
function showGear(on) { const k = GAME.mode === 'kite'; KITE.g.visible = KITE.lines.visible = KITE.bar.visible = on && k; WING.g.visible = on && GAME.mode === 'wing'; PADDLE.visible = on && GAME.mode === 'sup'; }
function loadGear() { if (!WK.gear || CAR.load) return; CAR.load = true; moveGear('bd', boardGroup, 'rack', 0.9); showGear(false); sfxBurst(0.25, 700, 200, 0.14); say('MATERIAL EN LA BACA', 'clean', 1.4); }
function unloadGear() {
  let p = null; for (const [a, b] of [[-0.6, -2.7], [-0.6, 2.7], [-4, 0], [3.8, 0]]) { const [x, z] = carPt(a, b); if (groundC(x, z) === G_.SAND && groundH(x, z) > 0.4 && canWalk(x, z)) { p = [x, z]; break; } }
  if (!p) return false;   // en la calle se queda en la baca
  const a = CAR.h + 0.4; Object.assign(WK.gear, { x: p[0], z: p[1], a, wx: p[0] - Math.cos(CAR.h) * 2.3, wz: p[1] - Math.sin(CAR.h) * 2.3, bx: p[0] + Math.cos(a) * 0.75, bz: p[1] + Math.sin(a) * 0.75 });
  CAR.load = false; WK.bar = 'ground'; WK.kg = 1; showGear(true); moveGear('bd', boardGroup, 'ground', 0.9); WK.wg = { to: 'ground', t: 0, d: 0 }; if (GAME.mode === 'sup') { WK.gear.wx = p[0] + Math.sin(a) * 0.75; WK.gear.wz = p[1] - Math.cos(a) * 0.75; } if (GAME.mode === 'kite') WK.ks = kiteSpot(); return true;
}
function carReset() { CAR.load = false; for (const c of CARS) { VUELCO.quita(c); if (c.K.cross) MOTOX.quita(c); if (c.K.para) PARA.quita(c); c.v = 0; c.gas = 0; c.near = []; } motoHome([...MOTOS, ...SILMOT.L, ...(window.__ZOD ? [ZOD.c] : []), ...(window.__REM ? REM.sueltos : [])].filter(M => !M.onT && groundH(M.x, M.z) < -1.2 && !(M.agua && SILMOT.enCasa(M)))); showGear(true); }   // al irse al menú, al agua…

// ---- subir y bajar
function carNear() {   // el más cercano que se pueda coger: ni los que lleva otro ni una patrulla que otro esté robando
  if (WK.ph !== 'free') return false; const d = c => Math.hypot(R.x - c.x, R.z - c.z) + 1 - c.K.l / 2 + (c.tra && c.onT && Math.abs(c.v) > 1 ? 1.5 : 0) - (c === CAR ? 0.5 : 0), L = CARS.filter(c => !c.who && !VUELCO.suelto(c) && (!c.ctl || CTL.deja(c)) && VID.puede(c) && !c.gast && !(window.__REM && REM.atada(c)) && !(c.hid && (!c.pol || polOcc(c)))); if (!L.length) return false; CAR = L.reduce((a, b) => d(b) < d(a) ? b : a); return Math.hypot(R.x - CAR.x, R.z - CAR.z) < CAR.K.l + 1.4;
}
function beginCar() { if (WK.ph !== 'free') return; if (CAR.K.ski) MOTO = CAR; CAR.n = (CAR.n || 0) + 1; CAR.tgt = null; CAR.side = carLocal(R.x, R.z)[1] < 0 ? -1 : 1; if (Math.abs(carLocal(R.x, R.z)[1]) < 0.9) CAR.side = -1; if (CAR.tra && CAR.onT) { TR.coge(CAR); PEL.roba(CAR); } setPh('geton'); WK.stuck = 0; fija(CAR); WK.pe = true; }
// la tecla V: te lleva hasta el jeep; en el agua, sales a la arena por el pasillo más cercano a él
function toJeep() {
  if (!GAME.running || PARTIDA.quieto()) return;
  if (WK.ph === 'free') {
    CAR = JEEP; if (Math.hypot(R.x - CAR.x, R.z - CAR.z) > 3.4) { const s = [-1, 1].find(k => { const [x, z] = carPt(-0.3, k * 1.8); return canWalk(x, z); }) || -1; [R.x, R.z] = carPt(-0.3, s * 1.8); if (WK.gear && !CAR.load) loadGear(); }
    say('EL JEEP<small>toca SUBIR AL JEEP</small>', 'info', 1.8);
  } else if (R.state !== 'walk') { toBeach(JEEP.x); say('A POR EL JEEP<small>sales a la arena y búscalo en el mapa</small>', 'info', 2.4); }
}

// los mandos de todo lo que se conduce: izquierda gira · círculo derecho pulsado, gas (y arrastrando, la vista) · FRENAR: frena (y cruza el culo) y, si sigues pisando ya parado, marcha atrás · BAJAR · en las motos, pisando el gas y tirando del dedo hacia abajo, caballito
// en el teclado: flechas o WASD (S frena y, parado, marcha atrás), espacio freno de mano, Intro bajar
// la vista al conducir: el dedo está pisando el gas, así que los movimientos pequeños no cuentan, y arranca y para con suavidad
const LOOK = { x: 0, y: 0 };
function carLook(dt) {
  const k = IN.kb, tira = WK.ph === 'drive' && CAR.K.bike && !CAR.K.pie && IN.R.gas && IN.R.y < 0, f = (v, d) => Math.sign(v) * (Math.max(0, Math.abs(v) - d) / (1 - d)) ** 1.7, q = clamp(dt * 6, 0, 1);
  LOOK.x = lerp(LOOK.x, clamp(f(IN.R.x, IN.R.gas ? 0.35 : 0.12) + (k.KeyE ? 1 : 0) - (k.KeyQ ? 1 : 0), -1, 1), q); LOOK.y = lerp(LOOK.y, tira ? 0 : f(IN.R.y, IN.R.gas ? 0.5 : 0.2), q);
  return [Math.abs(LOOK.x) < 0.02 ? 0 : LOOK.x, Math.abs(LOOK.y) < 0.02 ? 0 : LOOK.y];
}
// caballito en las motos, la bici y el patinete: el gas pisado y, sin soltarlo, el dedo hacia abajo (mandos.js) (en el teclado, gas y abajo a la vez, o Mayús)
function caba(C) {
  const k = IN.kb; if (!C.K.bike) return false;
  return !!(IN.R.gas && Math.min(IN.R.y, IN.L.y + 0.1) < (C.up ? -0.3 : -0.5) || (k.KeyW || k.ArrowUp) && (k.KeyS || k.ArrowDown) || k.ShiftLeft || IN.btn.baja);
}
// y el invertido: frenando y con el círculo hacia delante (en el teclado, espacio y arriba), se levanta de atrás
const inver = (C, bk) => !!(bk && C.K.bike && !C.K.pie && (Math.max(IN.L.y, IN.R.y) > (C.inv ? 0.3 : 0.5) || IN.kb.KeyW || IN.kb.ArrowUp));
const PED = { gas: 0, stop: false, rev: false, q: 0 };
function pedals(C, dt) {
  const k = IN.kb, b = IN.btn, ix = clamp(IN.L.x + (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + MAREO.gira * 0.5, -1, 1), dn = (k.KeyS || k.ArrowDown) && !caba(C), slow = Math.abs(C.v) < 0.7 || C.v < 0;
  PED.gas = IN.R.gas || b.gas || b.caba && !(C.K.roca && !TREPA.W.on) || k.KeyW || k.ArrowUp ? Math.min(1, PED.gas + dt * 4) : 0;
  // el mismo botón: frena y, parado del todo un momento, marcha atrás hasta que lo sueltas
  PED.q = b.jump && slow ? PED.q + dt : 0; if (!b.jump) PED.rev = false; else if (PED.q > 0.3 || !PED.b && slow) PED.rev = true; PED.b = !!b.jump;
  const brake = !!(b.jump && !PED.rev || k.Space || dn && C.v > 0.7 && !PED.kr); PED.kr = !!dn && (PED.kr || slow);
  PED.stop = slow; const rev = !brake && !PED.gas && slow && !!(PED.rev || PED.kr);
  return { ix, brake, iy: brake ? 0 : PED.gas ? PED.gas : rev ? -1 : 0, exit: !!(b.exit || k.Enter) };
}
// encajonado: si llevas un rato dándole y no se mueve del sitio, se desliza solo hasta el hueco más cercano por el que ya pueda salir
function atasco(dt, quiere) {
  const C = CAR, S = C.sal; if (S) {
    S.t += dt; const d = Math.hypot(S.x - C.x, S.z - C.z), s = Math.min(d, 4 * dt); if (d > 0.01) { C.x += (S.x - C.x) / d * s; C.z += (S.z - C.z) / d * s; } C.h += clamp(angDiff(C.h, S.h), -2.5 * dt, 2.5 * dt); C.vh = C.h; C.v = 0; C.rx = C.rzz = C.dz = C.dw = 0; if (d < 0.05 && Math.abs(angDiff(C.h, S.h)) < 0.03 || S.t > 5) { C.sal = null; C.at = 0; } return true;
  }
  if (!C.ap || Math.hypot(C.x - C.ap[0], C.z - C.ap[1]) > 1.3) { C.ap = [C.x, C.z]; C.at = C.an = 0; return false; } if (!quiere) return false; C.at = (C.at || 0) + dt; if (C.at < 1.7) return false; const n = C.an || 0, van = n === 1 ? [quiere] : [1, -1]; C.an = n + 1;   // la segunda vez, el hueco tiene que estar hacia donde quieres ir; la tercera, a un sitio despejado
  const libre = (x, z, h) => { const N = C.near; C.near = OBST.filter(o => Math.abs(o[0] - x) < 9 && Math.abs(o[1] - z) < 9); for (const o of CARS) if (o !== C) C.near.push([o.x, o.z, o.K.w + 0.5]); let ok = carHit(x, z, h) === 0; if (ok) ok = van[n > 1 ? 'every' : 'some'](s => [1.2, 2.4, 3.6].every(k => carHit(x + Math.cos(h) * k * s, z + Math.sin(h) * k * s, h) === 0)); C.near = N; return ok; };
  for (let r = n > 1 ? 3 : 0; r < 16; r += r < 4 ? 0.5 : 1) for (let i = 0; i < (r ? 16 : 1); i++) for (const g of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.57]) { const a = C.h + i * Math.PI / 8, x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r; if (libre(x, z, C.h + g)) { C.sal = { x, z, h: C.h + g, t: 0 }; return true; } }
  C.at = 0; return false;
}
// el rebote: una velocidad aparte que lo separa de lo que ha tocado y se va gastando
const bota = (x, z, m) => { const l = Math.hypot(x, z) || 1, k = Math.min(l, 5) / l; CAR.rx = x * k; CAR.rzz = z * k; CAR.rw = m || 0; };
function rebota(dt) {
  if (!CAR.rx && !CAR.rzz) return; const x = CAR.x + CAR.rx * dt, z = CAR.z + CAR.rzz * dt, h = CAR.h + (CAR.rw || 0) * dt, k = Math.exp(-3.6 * dt);
  if (carHit(x, z, h) === 0) { CAR.x = x; CAR.z = z; CAR.vh += h - CAR.h; CAR.h = h; } else if (carHit(x, z, CAR.h) === 0) { CAR.x = x; CAR.z = z; } else CAR.rx = CAR.rzz = 0;
  CAR.rx *= k; CAR.rzz *= k; CAR.rw *= k; if (Math.hypot(CAR.rx, CAR.rzz) < 0.15) CAR.rx = CAR.rzz = CAR.rw = 0;
}
// los choques: de refilón, resbala a lo largo de lo que toca; de frente, rebota un poco
function roza(nx, nz, nh) {
  const v = Math.abs(CAR.v), dx = nx - CAR.x, dz = nz - CAR.z, D = Math.hypot(dx, dz); if (carHit(nx, nz, CAR.h) === 0) { CAR.x = nx; CAR.z = nz; CAR.dw = 0; return; }
  for (const q of [0.35, 0.7, 1.05, 1.3]) for (const s of [1, -1]) {
    const c = Math.cos(q), n = Math.sin(q) * s, x = CAR.x + (dx * c - dz * n) * c, z = CAR.z + (dz * c + dx * n) * c; for (const h of [nh, CAR.h, CAR.h + q * s * 0.12, CAR.h + q * s * 0.05]) if (carHit(x, z, h) === 0) {
      const golpe = v * Math.sin(q); if (golpe > 2.5 && !(CAR.rz > GAME.t)) { CAR.rz = GAME.t + 0.4; sfxThump(60, 0.3, 0.2); sfxBurst(0.2, 1800, 300, 0.12); } CAR.x = x; CAR.z = z; CAR.h = h; CAR.vh = CAR.K.mini ? h : CAR.vh + q * s * 0.5; CAR.v *= 1 - 0.25 * (1 - c); CAR.dw = 0; if (golpe > 1.2 && !CAR.K.mini) { const a = Math.atan2(dz, dx) + s * Math.PI / 2; bota(Math.cos(a) * golpe * 0.4, Math.sin(a) * golpe * 0.4, s * Math.min(0.8, golpe * 0.09)); } return;
    }
  }
  if (v > 2.5) { sfxThump(60, 0.5, 0.25); sfxBurst(0.25, 900, 150, 0.25); say('¡CUIDADO!', 'fall', 0.9); } if (v > 1 && D > 0) bota(-dx / D * v * 0.42, -dz / D * v * 0.42, (Math.random() - 0.5) * Math.min(1, v * 0.08)); CAR.v *= 0.12; CAR.vh = CAR.h; CAR.dz = CAR.dw = 0; if (D < 0.02 && carHit(CAR.x, CAR.z, nh) === 0) CAR.h = nh;
}
function suelta(dt, nx, nz, nh, now) {   // busca el hueco libre más cercano y lo lleva hacia él; mientras, tú también mandas si eso lo saca
  if (carHit(nx, nz, nh) < now) { CAR.x = nx; CAR.z = nz; CAR.h = nh; } else CAR.v *= Math.exp(-4 * dt);
  for (let r = 0.15; r < 6; r += r < 1.5 ? 0.15 : 0.4) for (let i = 0; i < 16; i++) {
    const a = CAR.h + (i % 2 ? -1 : 1) * Math.ceil(i / 2) / 8 * Math.PI, x = CAR.x + Math.cos(a) * r, z = CAR.z + Math.sin(a) * r; if (carHit(x, z, CAR.h) !== 0) continue; const s = Math.min(r, 3.2 * dt); CAR.x += Math.cos(a) * s; CAR.z += Math.sin(a) * s; return;
  }
}
// EL DERRAPE del cupé, como en los juegos de derrapes: el volante manda el ángulo del coche y el ángulo manda la curva.
//  · a gas y con el volante girado el culo se va; el dedo elige cuánto cruzas y, sin girar, aguanta un poco cruzado. Cuanto más cruzado, más cierra y más frena
//  · el contravolante lo pone el coche solo; al llevar el dedo al otro lado, el peso pasa de golpe y encadena la curva siguiente
//  · FRENAR con el volante girado es el freno de mano: lo cruza de golpe. Al soltar el gas, agarra y sale recto
//  C.da: cuánto va cruzado el morro respecto a por dónde corre (+, a la derecha) · C.dw: con qué rapidez cambia · C.dz: 0 agarrado, 1 derrapando
//  Cada coche lleva sus números en K.dv: cuánto volante hace falta para cruzarlo (entra), hasta cuánto se cruza (ang), lo que frena cruzado (fre),
//  lo rápido que se mueve (k), cuánto cierra la curva (cur) y cuánto aguanta cruzado sin girar (ag)
//  y para que sea fácil de llevar: amo, lo que se amortigua el coletazo (1, nada) · sal, qué parte del motor da al arrancar · emp, cuánto empuja cruzado
const DV0 = { entra: 0.55, ang: 0.68, fre: 5.4, k: 4, cur: 1.2, ag: 0.7, amo: 0.88, sal: 0.72, emp: 1.15 };
function deriva(C, dt, ix, iy, bk, vm, g, ac, vuela) {
  const DV = C.K.dv || DV0;
  let v = Math.max(0, C.v), d = -angDiff(C.h, C.vh), w = C.dw || 0, z = C.dz || 0; const N = 3, q = dt / N, gas = Math.max(0, iy), ai = Math.abs(ix);
  if (C.dl !== undefined && Math.abs(d - C.dl) > 0.5) w = 0;
  if (vuela) {   // en el aire sigue por donde iba y acaba de girar lo que llevaba
    w *= Math.exp(-2.6 * dt); d = clamp(d + w * dt, -1.1, 1.1); C.h = C.vh + d; C.st = lerp(C.st, ix * 0.4, clamp(dt * 6, 0, 1)); C.dw = w; C.dl = C.slip = d;
    return;
  }
  const mano = bk && v > 3 && (ai > 0.2 || Math.abs(d) > 0.2), sigue = z > 0.3 && Math.abs(d) > 0.1, on = mano || gas > 0.2 && !bk && (sigue || ai > DV.entra && v > 2.4);
  ac *= lerp(DV.sal, 1, smooth(0, 8, v)) * (1 - 0.3 * Math.min(1, ai) * (1 - smooth(5, 12, v)));   // al salir, menos motor: así no se cruza al pisar el gas
  if (ai > 0.15) C.dd = Math.sign(ix); else if (Math.abs(d) > 0.08) C.dd = Math.sign(d);
  C.dn = ai > 0.08 ? 0 : (C.dn || 0) + dt;   // sin girar aguanta un momento y luego se endereza
  for (let i = 0; i < N; i++) {
    const s = Math.abs(d), sn = Math.sin(s), rap = smooth(1, 5, v);
    z = clamp(z + q * (on ? 5 : s < 0.12 ? -5 : -1.5), 0, 1);
    const T = on ? (mano ? (C.dd || 1) * (0.6 + 0.3 * ai) : ai > 0.08 ? Math.sign(ix) * DV.ang * Math.pow(ai, 0.8) : 0.24 * (C.dd || 1) * clamp(DV.ag - C.dn, 0, 1)) * rap : ix * 0.05 * smooth(4, 14, v), k = mano ? DV.k + 1.1 : on ? DV.k : DV.k + 0.9;
    w += (k * k * (T - d) - 2 * (on ? DV.amo : 1) * k * w) * q; w = clamp(w, -3.6, 3.6); d += w * q;
    const dT = clamp(-d * 0.85 * z + ix * lerp(0.6 / (1 + v * 0.055), 0.3, z), -0.72, 0.72); C.st = lerp(C.st, dT, clamp(q * 10, 0, 1));
    const lim = 9.5 * DV.cur * g / Math.max(v, 2.2), rueda = clamp(v * Math.tan(C.st) / 2.6, -lim, lim), corre = clamp(Math.sign(d) * 11.5 * DV.cur * g * Math.sin(Math.min(s * 1.9, Math.PI / 2)) / Math.max(v, 3.5), -2.6, 2.6), p = lerp(rueda, corre, z * smooth(0.03, 0.2, s));
    v += (mano ? -4.2 : bk ? -7.4 : gas ? ac * gas * (1 - v / vm) * lerp(1, DV.emp, z) * (1 - 0.25 * sn) - DV.fre * sn * sn * smooth(3, 9, v) * z : -1 - 3.5 * sn) * q; if (v < 0) v = 0;
    C.vh += p * q;
  }
  C.v = v; C.h = C.vh + d; C.dw = w; C.dz = z; C.dl = d; C.slip = v > 1.5 ? d : 0;
}
// fin de la deriva
function updateJeep(dt) {
  if (CAR.K.ski) { updateMoto(dt); return; }
  if (CAR.K.para && WK.ph === 'drive') { PARA.vuela(dt); return; }
  WK.t += dt; const t = WK.t, k = IN.kb; WK.cr = 0; WK.near = false;
  R.kiteIn = 0; R.foil = 0; R.turn = 0; R.yr = 0; R.yaw = Math.PI / 2;
  if (WK.ph === 'geton') {   // va andando a la puerta
    const [x, z] = carPt(CAR.K.door[0], CAR.side * CAR.K.door[1]), d = Math.hypot(x - R.x, z - R.z), a = Math.atan2(z - R.z, x - R.x);
    if (d > 0.2 && t < 3) { R.h += clamp(angDiff(R.h, a), -9 * dt, 9 * dt); WK.sp = lerp(WK.sp, Math.min(3, d * 2.8 + 0.4), clamp(dt * 7, 0, 1)); stepTo(a, Math.min(d, WK.sp * dt)); WK.gait += gaitRate(WK.sp) * dt; }
    else { WK.sp = 0; R.h += clamp(angDiff(R.h, CAR.h), -7 * dt, 7 * dt); if ((Math.abs(angDiff(R.h, CAR.h)) < 0.1 || t > 4) && !(CAR.K.cross ? MOTOX : VUELCO).levanta(CAR, dt)) { if (CAR.K.cap && WK.gear && !CAR.load && Math.hypot(WK.gear.x - CAR.x, WK.gear.z - CAR.z) < 12) loadGear(); CAR.p0 = [R.x, R.z]; if (!polRob(CAR)) setPh('sit'); CTL.roba(CAR); } }
    R.y = groundH(R.x, R.z);
  } else if (WK.ph === 'sit') {
    CAR.seat = ease(t / 1.0); if (t > 1.05) { CAR.seat = 1; setPh('drive'); CAR.used = true; WK.camT = 9; CAR.off = false; CAR.hb = 0; CAR.wh = CAR.wm = CAR.dm = 0; CAR.ap = CAR.sal = null; CAR.rx = CAR.rzz = CAR.rw = CAR.dz = CAR.dw = 0; CAR.df = null; WK.press = true; sfxThump(70, 0.35, 0.3);
    if (CAR.K.cross) say('EN MARCHA<small>mantén IMPULSO y suéltalo en el borde de la rampa · en el aire, la palanca mueve tu peso</small>', 'clean', 3.8);
    else if (CAR.K.para) say('A LOS MANDOS<small>mantén MÁS POTENCIA para rodar: la vela sube sola y despegas hacia el mar</small>', 'clean', 4);
    else if (CAR.K.bug) say('AL VOLANTE<small>a gas y con el volante girado, derrapa · llévalo al otro lado y enlazas la curva siguiente · suelta y se endereza</small>', 'clean', 3.8);
    else if (CAR.K.dft) say(`AL VOLANTE<small>${DRPISTA.dentro(CAR.x, CAR.z) ? 'va recto; gira con gas y se cruza hacia donde mandes' : 'girando con el FRENO DE MANO, se cruza'}</small>`, 'clean', 2.6);
    else say((CAR.K.bike ? 'EN MARCHA' : 'AL VOLANTE') + '<small>derecha: pulsa para acelerar y ' + (CAR.K.bike ? 'arrastra el dedo hacia abajo, caballito' : 'arrastra para mirar') + ' · izquierda: gira</small>', 'clean', 3.2); }
  } else if (WK.ph === 'drive') {
    const P = pedals(CAR, dt), ix = CAR.K.mini ? MINI.guia(CAR, P.ix, dt) : CALLEJA.ayuda(CAR, P.ix, dt); let iy = P.iy, bk = P.brake;
    const [cx, cy] = carLook(dt); WK.cy += cx * 1.25 * dt; WK.cp = clamp(WK.cp - cy * 0.6 * dt, -0.02, 1.1); WK.camT = Math.abs(cx) + Math.abs(cy) > 0.05 ? 0 : WK.camT + dt;
    const lado = CAR.K.cross && MOTOX.volando(CAR) ? 0.45 : 0;   // saltando en moto, la cámara se abre a un lado: se ve mejor cómo va girando
    if (WK.camT > 1.2) { WK.cy += angDiff(WK.cy, CAR.h + lado - (CAR.dz ? CAR.slip * 0.6 * CAR.dz : 0)) * clamp(dt * Math.min(1, WK.camT - 1.2) * (0.8 + Math.min(2.2, Math.abs(CAR.v) * 0.4)), 0, 1); WK.cp = lerp(WK.cp, 0.2, clamp(dt * 0.8, 0, 1)); }
    if (P.exit && !WK.press) CAR.off = true; WK.press = P.exit; if (iy > 0.4 && Math.abs(CAR.v) < 0.3 && !P.exit && !CAR.gast) CAR.off = false;
    if (CAR.off) { iy = 0; bk = false; }
    CAR.bk = bk;
    // motor, freno y rozamiento: por la arena corre menos que por la calle; por el agua, casi nada
    const c = groundC(CAR.x, CAR.z), via = URB.cls(CAR.x, CAR.z), lib = via === 7, hard = c === G_.TOWN || c === G_.QUAY || via === 1 || lib, wet = !lib && groundH(CAR.x, CAR.z) < 0.05, vm = CAR.K.roca && (TREPA.redu(CAR) || TREPA.M.g === 'corta') ? TREPA.tope(CAR, CAR.K.vm[hard ? 0 : wet ? 1 : 2]) : (CAR.K.mini && hard ? MINI.tope(CAR) : CAR.K.vm[hard ? 0 : wet ? 1 : 2]) * (lib ? CAR.K.pie ? 1.1 : CAR.K.dri ? 1.3 : 1.45 : 1) * (1 - (CAR.K.bug ? 0.24 : 0.42) * TRAZO.barro(CAR.x, CAR.z)), v0 = CAR.v, x0 = CAR.x, z0 = CAR.z, hh = CAR.h, vuela = CAR.K.bug ? BUGGYS.volando(CAR) : !!CAR.K.cross && MOTOX.volando(CAR);   // la carretera de Canet al Puerto (lib) es despejada: ahí se corre más
    CAR.gas = iy; const fis = !!CAR.K.dft && !wet, toc = TOQUE.on(CAR), der = toc || fis || CAR.K.dri && !CAR.K.dft && !wet && !CAR.off && iy >= 0 && CAR.v >= 0 && (CAR.v > 0.3 || iy > 0), h0 = CAR.h; if (toc) TOQUE.lleva(CAR, dt, ix); else if (fis) DRIFT.conduce(CAR, dt, P, hard, c === G_.SAND, lib); else if (der) deriva(CAR, dt, ix, iy, bk, vm, CAR.K.bug ? BUGGYS.agarre(CAR) / 11 : hard ? 1 : 0.65, (CAR.K.ac || 5) * (lib ? 1.5 : 1), vuela); else CAR.dz = CAR.dw = 0; const h1 = CAR.h, st1 = CAR.st; CAR.h = h0;
    if (der || vuela); else if (CAR.off) CAR.v -= Math.sign(CAR.v) * Math.min(Math.abs(CAR.v), (CAR.gast ? 4.5 : 9) * dt);
    else if (bk) CAR.v -= Math.sign(CAR.v) * Math.min(Math.abs(CAR.v), (CAR.v > 0 ? (hard ? 7.2 : 6.4) * (CAR.inv ? 0.6 : 1) : 9) * dt);
    else if (iy > 0) CAR.v += (CAR.v < 0 ? 9 : (CAR.K.ac || (CAR.K.quad ? 6 : 4.6)) * (lib ? 1.5 : 1) * (1 - CAR.v / vm)) * iy * dt;
    else if (iy < 0) CAR.v += (CAR.v > 0.2 ? 9.5 : 3.2 * (1 + CAR.v / 4.5)) * iy * dt;
    else CAR.v -= Math.sign(CAR.v) * Math.min(Math.abs(CAR.v), (hard ? 1 : 2.2) * dt);
    if (CAR.pw && !der) CAR.v -= (CAR.K.dri ? 3 : 4.5) * Math.abs(CAR.slip || 0) * dt;
    if (Math.abs(CAR.v) > vm) CAR.v -= Math.sign(CAR.v) * 6 * dt;
    // caballito: se levanta de delante y se aguanta sobre la rueda de atrás; al subir el dedo, soltar el gas o frenar, baja
    if (CAR.K.bike && !CAR.K.cross) {   // las de motocross se levantan con el peso (motocross.js)
      const up = CAR.up = caba(CAR) && CAR.v > 2.2 && !bk && !CAR.off && !vuela, inv = CAR.inv = inver(CAR, bk) && !CAR.off && !vuela && CAR.v > (CAR.inv ? 1.2 : 4), w0 = CAR.wh || 0; CAR.wh = lerp(w0, inv ? (-0.62 - 0.05 * Math.sin(t * 2.6) - 0.025 * Math.sin(t * 5.7)) * smooth(0.8, 3, CAR.v) : up ? 0.74 + 0.07 * Math.sin(t * 2.3) + 0.03 * Math.sin(t * 5.1) + (iy > 0 ? 0.06 : -0.05) : 0, clamp(dt * (inv ? 4.5 : up ? 3.4 : 5), 0, 1)); if (Math.abs(CAR.wh) < 0.004) CAR.wh = 0; const aw = Math.abs(CAR.wh), sw = Math.sign(CAR.wh);
      if (aw > 0.3 && (!CAR.wm || sw === CAR.wd)) { CAR.wm = (CAR.wm || 0) + CAR.v * dt; CAR.wd = sw; } else if (CAR.wm) { if (aw < 0.08 || sw !== CAR.wd) { sfxThump(95, 0.22, 0.1); if (CAR.wm > (CAR.wd < 0 ? 5 : 8)) { const n = Math.round(CAR.wm); if (GAME.running) R.score += n; say((CAR.wd < 0 ? '¡INVERTIDO DE ' : '¡CABALLITO DE ') + n + ' METROS!<small>+' + n + '</small>', 'clean', 1.8); } CAR.wm = 0; } }
    }
    const stT = ix * 0.6 / (1 + Math.abs(CAR.v) * 0.09) * (1 - 0.5 * clamp(Math.abs(CAR.wh || 0) / 0.7, 0, 1)); CAR.st = lerp(CAR.st, stT, clamp(dt * 5, 0, 1)); if (der) CAR.st = st1;
    const yr = CAR.K.mini ? MINI.giro(CAR, ix, dt) : (vuela ? 0.12 : 1) * CAR.v * Math.tan(CAR.st) / (CAR.K.bike ? Math.max(1.5, CAR.K.ax * 2.2) : CAR.K.quad ? 1.7 : 2.5), ym = (CAR.K.bug || CAR.K.cross ? BUGGYS.agarre(CAR) : CAR.K.agarra || 0) / Math.max(1, Math.abs(CAR.v)) || VUELCO.agarre(CAR, Math.abs(CAR.v), hard, CAR.st * (1 + Math.abs(CAR.v) * 0.09) / 0.6, iy) / Math.max(1, Math.abs(CAR.v));
    // freno de mano: se bloquean las ruedas de atrás y el culo se cruza hacia fuera hasta un ángulo que manda el volante; al soltar, agarra y se endereza solo
    const dri = CAR.K.dri && (hard || c !== G_.SAND), pw = !der && !(vuela && CAR.K.cross) && !!CAR.K.rwd && !bk && !CAR.off && iy > (dri ? 0.25 : 0.5) && CAR.v > (dri ? CAR.pw ? 2.4 : 3.6 : CAR.pw ? 3.2 : 5) && Math.abs(ix) > (CAR.pw ? dri ? 0.07 : 0.12 : dri ? 0.3 : 0.5); CAR.pw = pw;   // tracción trasera: a gas y con el volante girado, el culo se va solo y se aguanta cruzado
    const dr = bk && CAR.v > 1.5 && !CAR.inv && !CAR.K.mini || pw; if (dr && !CAR.dr) CAR.ds = Math.abs(ix) > 0.12 ? Math.sign(ix) : Math.sign(CAR.st) || (Math.random() < 0.5 ? -1 : 1); CAR.dr = dr; if (Math.abs(ix) > 0.12) CAR.ds = Math.sign(ix);
    CAR.hb = clamp((CAR.hb || 0) + dt * (pw ? Math.sign((CAR.K.cross ? 0.6 : 0.8) - (CAR.hb || 0)) * 3 : dr ? 6 : CAR.K.rwd ? -1.7 : -2.4), 0, 1); const sl = Math.max(dri ? 0.12 : 0.3, Math.abs(ix)) * CAR.ds * (CAR.K.cross ? 0.74 : pw ? 0.98 : 0.95) * smooth(1, 8, CAR.v), yd = clamp(angDiff(CAR.h, CAR.vh + sl) * 4.5, -2.6, 2.6), yn = clamp(yr, -ym, ym), hb = CAR.hb;
    const nh = der ? h1 : CAR.h + (hb > 0 && CAR.v > 0 ? dr ? lerp(yn, yd, hb) : yn : yn) * dt;
    if (der) { CAR.hb = 0; CAR.pw = false; CAR.dr = CAR.dz > 0.4; } else CAR.vh = CAR.vh + angDiff(CAR.vh, nh) * clamp(dt * lerp(hard ? 12 : 5, CAR.K.cross ? 2.2 : 0.95, Math.sqrt(hb)), 0, 1); if (Math.abs(CAR.v) < 0.15 && !der) CAR.vh = nh;   // en la arena derrapa un poco
    CAR.slip = Math.abs(CAR.v) > 1.5 ? angDiff(CAR.vh, nh) : 0; if (CAR.v < 0) CAR.slip = 0;
    if (CAR.K.rwd) { if (CAR.slip && Math.abs(CAR.slip) > 0.2 && CAR.v > 4) { CAR.dm = (CAR.dm || 0) + CAR.v * dt; CAR.dq = 0; } else if (CAR.dm) { CAR.dq = (CAR.dq || 0) + dt; if (CAR.dq > 0.7) { if (CAR.dm > 12) { const n = Math.round(CAR.dm); if (GAME.running) R.score += n; say('¡DERRAPE DE ' + n + ' METROS!<small>+' + n + '</small>', 'clean', 1.8); } CAR.dm = 0; } } }
    CAR.pit = lerp(CAR.pit, clamp((CAR.v - v0) / dt * 0.004, -0.045, 0.03), clamp(dt * 5, 0, 1));
    TR.choca(dt); CAR.near = OBST.filter(o => Math.abs(o[0] - CAR.x) < 7 && Math.abs(o[1] - CAR.z) < 7); for (const o of CARS) if (o !== CAR && !(o.K.dft && Math.abs(o.y - CAR.y) > 2.5) && !(o.K.para && PARA.enAire(o)) && !TR.empuja(o) && !(window.__CAC && CACOS.on && CACHOQ.es(o))) CAR.near.push([o.x, o.z, o.K.w + 0.5]);
    rebota(dt); const nx = CAR.x + Math.cos(CAR.vh) * CAR.v * dt, nz = CAR.z + Math.sin(CAR.vh) * CAR.v * dt, now = carHit(CAR.x, CAR.z, CAR.h);
    if (!(CAR.K.roca && TREPA.redu(CAR)) && atasco(dt, CAR.off ? 0 : Math.sign(iy)));
    else if (carHit(nx, nz, nh) === 0) { CAR.x = nx; CAR.z = nz; CAR.h = nh; }
    else if (now > 0) suelta(dt, nx, nz, nh, now);   // ya estaba metido en algo: que salga siempre
    else roza(nx, nz, nh);
    if (CAR.K.roca) TREPA.conduce(CAR, x0, z0, hh, dt);
    CAR.spin += CAR.v * dt / CAR.K.r; if (CAR.K.cross) { MOTOX.conduce(CAR); if (WK.ph !== 'drive') return; }
    if (VUELCO.vale(CAR)) { VUELCO.conduce(CAR, dt, CAR.sal ? 0 : angDiff(h0, CAR.h), ym * Math.abs(CAR.v)); if (WK.ph !== 'drive') return; }
    tracks(dt, c, wet);
    if (CAR.K.cap && Math.abs(CAR.v) < 1.2 && WK.gear && !CAR.load && Math.hypot(WK.gear.x - CAR.x, WK.gear.z - CAR.z) < 8 && !CAR.off) loadGear();   // al parar junto al material, se carga
    if (CAR.off && Math.abs(CAR.v) < 0.1) {
      CAR.v = 0; CAR.wh = CAR.wm = CAR.dm = 0; CAR.side = [-1, 1].find(s => { const [x, z] = carPt(CAR.K.door[0], s * (CAR.K.door[1] + 0.04)); return canWalk(x, z, CAR.K.roca); }) || -1; CAR.p0 = carPt(CAR.K.door[0], CAR.side * (CAR.K.door[1] + 0.04)); setPh('off');
    }
  } else if (WK.ph === 'off') {
    CAR.seat = 1 - ease(t / 0.95); if (t > 1) {
      CAR.seat = 0; [R.x, R.z] = CAR.p0; R.h = CAR.h; R.y = CAR.K.roca ? PISA(R.x, R.z) : groundH(R.x, R.z); setPh('free'); WK.sp = 0; WK.press = true; const was = CAR.load && CAR.K.cap, ok = was && unloadGear();
      if (was) say(ok ? 'MATERIAL EN LA ARENA<small>cógelo para volver al agua</small>' : 'A PIE<small>tu material sigue en la baca: aparca en la arena para bajarlo</small>', 'info', 2.4);
    }
  }
  if (WK.ph !== 'geton' && WK.ph !== 'free') { const [x, z] = carPt(CAR.K.seat[0], CAR.K.seat[2]); R.x = x; R.z = z; R.h = CAR.h; R.y = CAR.K.cross ? MOTOX.alto(CAR) : CAR.K.roca && CAR.vu ? CAR.ys ?? CAR.y : CAR.y; R.v = Math.abs(CAR.v); }
  if (CAR.load && WK.gear) { WK.gear.x = WK.gear.bx = JEEP.x; WK.gear.z = WK.gear.bz = JEEP.z; }
  RIDER.pos.set(R.x, 0, R.z); RIDER.vel.set(0, 0, 0); RIDER.edge = 0; RIDER.state = 'walk';
}

// ---- rodadas en la arena, polvo y salpicaduras
const TRACKS = (() => {
  const N = IS_MOBILE ? 420 : 900, tex = canvasTex(64, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(58,44,24,.55)'; c.fillRect(6, 0, w - 12, h); c.fillStyle = 'rgba(30,22,12,.8)'; for (let y = 0; y < h; y += 16) { c.fillRect(8, y, 20, 8); c.fillRect(36, y + 8, 20, 8); } });
  const g = new T.PlaneGeometry(0.24, 0.52); g.rotateX(-Math.PI / 2); g.rotateY(-Math.PI / 2);
  const m = new T.InstancedMesh(g, new T.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), N); m.count = 0; m.frustumCulled = false; scene.add(m); return { m, N, i: 0 };
})();
function tracks(dt, c, wet) {
  CAR.tr += Math.abs(CAR.v) * dt; const sand = (c === G_.SAND || c === G_.SCRUB) && URB.cls(CAR.x, CAR.z) !== 1 && !(CAR.K.dft && DRPISTA.asfalto(CAR.x, CAR.z)), sk = Math.abs(CAR.slip || 0) > 0.16 || CAR.dr && CAR.v > 2;
  if (sk && !wet) {   // derrapando: polvo en la arena, humo en el asfalto, y se oye
    if (!CAR.K.bug && !CAR.K.cross && !CAR.K.dft && Math.random() < dt * CAR.v * 5) for (const s of [-CAR.K.tk, CAR.K.tk]) { const [x, z] = carPt(-CAR.K.ax, s); emit(x, groundH(x, z) + 0.12, z, Math.cos(CAR.vh) * CAR.v * 0.35 + (Math.random() - 0.5) * 1.6, 0.8 + Math.random() * 1.1, Math.sin(CAR.vh) * CAR.v * 0.35 + (Math.random() - 0.5) * 1.6, 0.5, 0.75); }
    if (CAR.K.dri && !CAR.K.bug && !CAR.K.dft && !sand && Math.random() < dt * 26) for (const s of [-CAR.K.tk, CAR.K.tk]) { const [x, z] = carPt(-CAR.K.ax - 0.2, s); emit(x, groundH(x, z) + 0.2, z, Math.cos(CAR.vh) * CAR.v * 0.2 + (Math.random() - 0.5) * 1.4, 0.7 + Math.random() * 0.9, Math.sin(CAR.vh) * CAR.v * 0.2 + (Math.random() - 0.5) * 1.4, 1.1, 1.5); }   // la humareda de las ruedas
    CAR.sq = (CAR.sq || 0) - dt; if (CAR.sq <= 0) { CAR.sq = 0.11; const f = clamp(CAR.v / 14, 0.2, 1); if (sand) sfxBurst(0.2, 1500, 500, 0.2 * f); else sfxSkid(0.2, 0.12 * f); }
  }
  while (CAR.tr > 0.5) {
    CAR.tr -= 0.5; if ((sand || sk) && !wet) for (const s of CAR.K.bike ? [0] : [-CAR.K.tk, CAR.K.tk]) { const [x, z] = carPt(-CAR.K.ax - Math.sign(CAR.v) * CAR.tr, s); Obj.position.set(x, groundH(x, z) + 0.014, z); Obj.rotation.set(0, -CAR.h, 0); Obj.scale.set(1, 1, 1); Obj.updateMatrix(); TRACKS.m.setMatrixAt(TRACKS.i, Obj.matrix); TRACKS.i = (TRACKS.i + 1) % TRACKS.N; TRACKS.m.count = Math.min(TRACKS.N, TRACKS.m.count + 1); TRACKS.m.instanceMatrix.needsUpdate = true; }
  }
  if (Math.abs(CAR.v) > 3 && (wet || sand && !CAR.K.bug && !CAR.K.cross) && Math.random() < dt * Math.abs(CAR.v) * (wet ? 5 : 1.6)) for (const s of [-CAR.K.tk, CAR.K.tk]) { const [x, z] = carPt(-CAR.K.ax - 0.1, s), b = -Math.sign(CAR.v) * (wet ? 2.5 : 1.2); emit(x, groundH(x, z) + 0.08 + (wet ? 0.1 : 0), z, Math.cos(CAR.h) * b + (Math.random() - 0.5) * 2, (wet ? 2 : 0.7) + Math.random(), Math.sin(CAR.h) * b + (Math.random() - 0.5) * 2, wet ? 0.3 : 0.35, wet ? 0.7 : 0.5); }
}

// ---- postura al volante (mismo espacio del cuerpo que al andar: mira a +Z, izquierda = +X)
function poseSeat(st, t, quad, c = CAR) {   // c: en qué va (el de otro jugador, desde sala.js)
  if (quad && quad.pose) {   // la zodiac (zodiac.js)
    quad.pose(st, t, c);
    return;
  }
  if (quad && quad.hy) { poseRide(quad, st, t, c); return; }   // las motos y el patinete (coches.js)
  if (quad) {   // a horcajadas, inclinado hacia el manillar
    const b = 0.012 * Math.sin(t * 19) * Math.min(1, Math.abs(CAR.v) / 6), L = Math.sin(st) * 0.16;
    for (const [H, F, K, To, s] of [[J.hF, J.fF, J.kF, J.toeF, 1], [J.hB, J.fB, J.kB, J.toeB, -1]]) { H.set(s * 0.095, 0.97 + b, -0.12); F.set(s * 0.33, 0.47, 0.02); kneeIK(H, F, 0.43, 0.43, K); K.x += s * 0.1; To.set(s * 0.36, 0.42, 0.19); }
    J.ch.set(-L * 0.5, 1.4 + b, 0.04); J.fw.set(-L * 0.6, 0, 1).normalize(); J.sF.set(J.ch.x + 0.185, 1.44 + b, 0.05 + L * 0.4); J.sB.set(J.ch.x - 0.185, 1.44 + b, 0.05 - L * 0.4); J.hd.set(-L * 0.7, 1.68 + b, 0.13);
    for (const [A, E, S, s] of [[J.aF, J.eF, J.sF, 1], [J.aB, J.eB, J.sB, -1]]) { const c = Math.cos(st), n = Math.sin(st), z = -0.045, x = s * 0.37; A.set(c * x - n * z, 1.15, 0.34 + n * x + c * z); E.lerpVectors(S, A, 0.5); E.x += s * 0.1; E.y -= 0.04; }
    J.gF = J.gB = 1; return;
  }
  const b = 0.006 * Math.sin(t * 21) * Math.min(1, Math.abs(CAR.v) / 6), a = 0.43;
  J.hF.set(0.095, 0.56, 0); J.hB.set(-0.095, 0.56, 0); J.fF.set(0.13, 0.27, 0.6); J.fB.set(-0.1, 0.29, 0.64); kneeIK(J.hF, J.fF, a, a, J.kF); kneeIK(J.hB, J.fB, a, a, J.kB); J.kF.x += 0.05; J.toeF.set(0.14, 0.31, 0.76); J.toeB.set(-0.1, 0.35, 0.79);
  J.ch.set(-st * 0.05, 1.01 + b, -0.09); J.fw.set(0, 0, 1); J.sF.set(J.ch.x + 0.19, 1.05 + b, -0.08); J.sB.set(J.ch.x - 0.19, 1.05 + b, -0.08); J.hd.set(J.ch.x * 1.4 - st * 0.03, 1.29 + b, -0.05);
  const w = st * 3, h = (s, A, E, S) => { const an = (s > 0 ? 0.35 : Math.PI - 0.35) - w; A.set(Math.cos(an) * 0.19, 0.77 + Math.sin(an) * 0.17, 0.4 + Math.sin(an) * 0.06); E.lerpVectors(S, A, 0.5); E.x += s * 0.09; E.y -= 0.12; };
  h(1, J.aF, J.eF, J.sF); h(-1, J.aB, J.eB, J.sB); J.gF = J.gB = 1;
}
const sq = { p: V3(), q: new T.Quaternion(), a: V3() };
function placeDriver(t) {
  const dt = clamp(t - wkLast, 0, 0.05), k = CAR.seat; wkLast = t;
  sq.p.set(...CAR.K.seat).applyQuaternion(CAR.q).add(sq.a.set(CAR.x + (CAR.ox || 0), CAR.y, CAR.z + (CAR.oz || 0)));
  if (k < 1) { const g = Math.max(groundH(CAR.p0[0], CAR.p0[1]), -1.05); sq.a.set(CAR.p0[0], g, CAR.p0[1]).lerp(sq.p, k); sq.a.y += 0.42 * Math.sin(Math.PI * k); sq.p.copy(sq.a); sq.q.setFromAxisAngle(UP, -CAR.h).slerp(CAR.q, k); } else sq.q.copy(CAR.q);
  riderRoot.position.copy(sq.p); riderRoot.quaternion.copy(sq.q); inner.position.y = -0.9; trick.rotation.set(0, 0, 0); body.rotation.y = Math.PI / 2; riderRoot.updateMatrixWorld(true);
  if (k < 1) { poseWalk({ sp: 0, gait: 0, cr: 0, carry: 0, right: 0, kg: 0 }, HUMAN, GAME.mode, t); for (const n in J) if (J[n].isVector3) (JR[n] ||= V3()).copy(J[n]); }
  poseSeat(CAR.st, t, CAR.K.quad); if (k < 1) for (const n in JR) J[n].lerpVectors(JR[n], sq.a.copy(J[n]), ease(k * 1.15));
  placeGear(dt); if (HUMAN) poseHuman(HUMAN, J);
}
// la tabla en la baca (la de foil, boca abajo con el foil hacia arriba)
function rackTarget(P, Q) { const kite = GAME.mode !== 'wing'; P.set(GAME.mode === 'sup' ? -0.3 : -0.65, kite ? 2.2 : 2.25, -0.18).applyQuaternion(JEEP.q).add(wkT.a.set(JEEP.x, JEEP.y, JEEP.z)); Q.copy(JEEP.q); if (!kite) Q.multiply(wkT.q2.setFromAxisAngle(V3(1, 0, 0), Math.PI)); }
// la ficha de conducir (actividades.js): coches, quads y motos. Subirse, sentarse y bajarse siguen en updateJeep
ACT.drive = {
  paso: updateJeep, pon: placeDriver,
  cam: () => (CAR.K.para ? 8.5 + 8 * PARA.de(CAR).k - Math.abs(CAR.v) * 0.12 : CAR.K.ski ? 6.6 : CAR.K.mini ? CAR.K.cam || 4.4 : CAR.K.quad ? 5.4 : 7.4) + (window.__REM && REM.lleva(CAR) ? 4.5 : 0) + Math.abs(CAR.v) * 0.12 + (CAR.K.cross && MOTOX.volando(CAR) ? 1.6 : 0),   // saltando, más lejos
  ojos: () => R.y + 1.85 - WK.cr * 0.4,
  sobre: () => PARA.enAire(CAR),   // volando, la cámara puede estar encima de un edificio
  camAgua: () => CAR.K.ski, mando: 'GIRAR', bajar: () => (CAR.K.para && PARA.enAire(CAR) ? '' : 'BAJAR'), musica: () => PL.on && PL.moto ? 'moto' : musCoche(),
  marcador() {
    const que = CAR.K.ski ? (vicHud().slice(3) || 'EN LA ' + (CAR.K.nm || 'MOTO DE AGUA')) : (CAR.K.art === 'LA' ? 'EN LA ' : 'EN EL ') + CAR.K.n + (CAR.K.roca ? TREPA.hud(CAR) : '') + polHud() + CTL.hud();
    kmh(Math.abs(CAR.v)); puntos(); marca(CAR.K.para ? PARA.hud(CAR) : que + (CAR.load && CAR.K.cap ? ' · CON EL MATERIAL' : ''));
  },
};
