'use strict';
// =====================================================================================
//  LAS CUATRO MOTOS DE AGUA DE PUERTO SILES: amarradas en el agua, en la punta de un pantalán que no es el de la barca de wake. Cuatro marcas inventadas y
//  cuatro formas distintas. Se sube desde el pantalán, salen solas por la bocana y se bajan en la arena o al lado de cualquier pantalán.
// =====================================================================================
const SILMOT = (() => {
  const { loft, dome, bar } = MOTO_T, BLK = 0x15171a, GRY = 0x3a3e42;
  // cada una: el casco [x, manga, quilla, codo, borda], el morro, la cubierta, el sillín, colores y lo que corre
  const HUL = (b, l, d) => [[-1.65 * l, 0.5 * b, 0.06, 0.14, 0.34], [-1.0 * l, 0.58 * b, 0.02, 0.14, 0.38 + d], [0, 0.6 * b, 0, 0.15, 0.43 + d], [0.7 * l, 0.55 * b, 0.02, 0.2, 0.52 + d], [1.2 * l, 0.38 * b, 0.12, 0.32, 0.6 + d], [1.55 * l, 0.17 * b, 0.34, 0.48, 0.66 + d], [1.74 * l, 0.02, 0.58, 0.6, 0.68 + d]];
  const M = [
    { nm: 'TIBURA', sub: 'RX', hull: HUL(1, 1, 0), c: [0xd3161c, 0x17191c, 0xf2f3f2, 0x24272b], hood: [[0.1, 0.2, 0.36, 0.9], [0.4, 0.3, 0.38, 0.99], [0.75, 0.3, 0.5, 0.93], [1.2, 0.2, 0.58, 0.8], [1.62, 0.05, 0.63, 0.7]], hp: 0.95, seat: [[-0.95, 0.13, 0.62, 0.86], [-0.7, 0.18, 0.62, 0.84], [-0.2, 0.17, 0.62, 0.8], [0.12, 0.12, 0.66, 0.88]], tail: 1, mv: 27, ma: 9.6 },
    { nm: 'MARENGO', sub: 'GT', hull: HUL(1.08, 1.06, 0.03), c: [0xf4f5f3, 0x143a72, 0x143a72, 0xc9a06a], hood: [[0.06, 0.24, 0.34, 0.96], [0.4, 0.38, 0.38, 1.03], [0.8, 0.39, 0.52, 0.98], [1.25, 0.3, 0.6, 0.88], [1.66, 0.1, 0.66, 0.76]], hp: 0.6, seat: [[-1.42, 0.15, 0.66, 1.06], [-1.28, 0.21, 0.65, 0.96], [-0.85, 0.22, 0.65, 0.9], [-0.7, 0.2, 0.65, 0.82], [-0.2, 0.18, 0.65, 0.81], [0.12, 0.14, 0.68, 0.87]], glass: 1, rack: 1, mv: 24, ma: 8 },
    { nm: 'CHISPA', sub: '90', hull: HUL(0.9, 0.9, -0.03), c: [0xff7a12, 0x12b5b0, 0xffe04a, 0x20242a], hood: [[0.1, 0.15, 0.36, 0.84], [0.32, 0.19, 0.38, 0.93], [0.6, 0.22, 0.46, 0.8], [0.95, 0.2, 0.54, 0.7], [1.35, 0.08, 0.6, 0.67]], hp: 0.8, seat: [[-0.72, 0.13, 0.5, 0.78], [-0.5, 0.17, 0.55, 0.81], [-0.1, 0.15, 0.6, 0.8], [0.12, 0.1, 0.64, 0.85]], open: 1, mv: 21, ma: 9 },
    { nm: 'KRAKEN', sub: '300', hull: HUL(1.05, 1.03, 0.02), c: [0x4a1f86, 0x111214, 0xd7b23a, 0xd7b23a], hood: [[0.06, 0.22, 0.36, 0.92], [0.35, 0.34, 0.38, 1.02], [0.62, 0.38, 0.48, 1.0], [0.95, 0.33, 0.55, 0.88], [1.3, 0.22, 0.6, 0.8], [1.66, 0.06, 0.65, 0.71]], hp: 0.45, seat: [[-1.2, 0.12, 0.64, 0.84], [-1.0, 0.18, 0.64, 0.9], [-0.68, 0.19, 0.64, 0.86], [-0.2, 0.17, 0.64, 0.81], [0.12, 0.13, 0.68, 0.88]], scoop: 1, wing: 1, mv: 29.5, ma: 11 },
  ];
  const two = m => { m.side = T.DoubleSide; return m; }, mP = two(new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.08, clearcoat: 1, clearcoatRoughness: 0.07 })), mB = two(MAT(0xffffff, 0.6, 0.05, { vertexColors: true }));
  function build(o) {
    const [C1, C2, C3, CS] = o.c, h = o.hull, H = q => x => { let i = 0; while (i < h.length - 2 && h[i + 1][0] < x) i++; const A = h[i], B = h[i + 1]; return lerp(A[q], B[q], clamp((x - A[0]) / (B[0] - A[0]), 0, 1)); }, x0 = h[0][0], x1 = h[6][0], P = [], K = [];
    const wide = (x, y) => H(1)(x) * lerp(0.84, 1, clamp((y - H(3)(x)) / (H(4)(x) - H(3)(x)), 0, 1)) + 0.007, band = (a, b, d0, d1, s) => { const L = []; for (let i = 0; i <= 22; i++) { const u = i / 22, x = lerp(a, b, u), lo = lerp(H(3)(x), H(4)(x), d0(u)), hi = lerp(H(3)(x), H(4)(x), Math.max(d0(u) + 0.01, d1(u))), w = y => wide(x, y); L.push([x, s > 0 ? [[w(hi), hi], [w(lo), lo]] : [[-w(lo), lo], [-w(hi), hi]]]); } return loft(L); };
    P.push([loft(h.map(([x, b, k, c, d]) => [x, [[b, d], [b * 0.84, c], [0, k], [-b * 0.84, c], [-b, d]]])), C1]);
    K.push([loft([x0, -1, 0, 0.5].map(x => [x, [[-H(1)(x) + 0.01, 0.335], [H(1)(x) - 0.01, 0.335]]])), GRY]);
    for (const s of [-1, 1]) {
      P.push([band(x0 + 0.02, x1 - 0.1, () => 0, u => 0.18 + 0.12 * u, s), BLK], [band(x0 + 0.05, x1 - 0.12, u => o.open ? 0.62 : 0.86 - 0.55 * u, () => 1, s), C2], [band(o.wing ? -0.9 : -0.2, x1 - 0.35, u => 0.5 - 0.16 * u, u => 0.5 - 0.16 * u + 0.18 * Math.sin(Math.PI * Math.min(1, u * 1.02)), s), C3]);
      for (let x = x0 + 0.03; x < 0.6; x += 0.27) P.push(bar([x, H(4)(x) + 0.005, s * (H(1)(x) - 0.04)], [x + 0.28, H(4)(x + 0.28) + 0.005, s * (H(1)(x + 0.28) - 0.04)], o.wing ? 0.062 : 0.046, o.open ? C2 : C1));
      if (!o.open) K.push(bar([0.42, 1.02, s * 0.3], [0.36, 0.92, s * 0.24], 0.018, BLK), [new T.SphereGeometry(0.09, 12, 8), o.glass ? C2 : C1, [0.4, 1.04, s * 0.38], [0, 0, 0], [0.5, 0.75, 1.15]], [new T.BoxGeometry(0.012, 0.08, 0.15), 0x9fb6c2, [0.352, 1.04, s * 0.38]]);
      K.push([dome([[0.9, 0.02, 0, 0.02], [1.05, 0.06, 0, 0.03], [1.36, 0.035, 0, 0.02], [1.46, 0.01, 0, 0.01]]), 0xf4f6f4, [0, o.hood.at(-2)[3] - 0.13, s * (o.hood.at(-2)[1] * 0.85)], [s * 0.7, s * 0.2, -0.22]]);
      if (o.scoop) K.push([new T.BoxGeometry(0.3, 0.09, 0.1), BLK, [0.62, 0.86, s * 0.33], [0, s * 0.25, -0.12]]);
      if (o.wing) K.push([dome([[-1.6, 0.05, 0, 0.1], [-1.2, 0.1, 0, 0.16], [-0.7, 0.07, 0, 0.1]]), C3, [0, 0.12, s * 0.56]]);
      if (o.tail) K.push([new T.BoxGeometry(0.36, 0.13, 0.025), C1, [-1.36, 0.63, s * 0.2], [0, 0, 0.35]]);
      if (o.rack) K.push(bar([-1.62, 0.36, s * 0.3], [-1.66, 0.64, s * 0.3], 0.02, 0xc9cdd0), bar([-1.66, 0.64, s * 0.3], [-1.35, 0.7, s * 0.26], 0.02, 0xc9cdd0));
    }
    P.push([dome(o.hood, o.hp), C1], [dome([[0.4, 0.5, 0.34, 0.58], [0.7, 0.54, 0.45, 0.7], [1.0, 0.46, 0.5, 0.74], [1.3, 0.33, 0.56, 0.73], [1.6, 0.13, 0.6, 0.7], [1.72, 0.03, 0.64, 0.68]].map(([x, b, y, t]) => [x * x1 / 1.74, b * h[2][1] / 0.6, y, t + h[2][4] - 0.43]), 0.55), C2]);
    P.push([dome([[o.open ? -0.95 : -1.5, 0.17, 0.33, 0.52], [o.open ? -0.7 : -1.2, 0.21, 0.33, 0.66], [-0.4, 0.2, 0.33, 0.66], [0.15, 0.19, 0.33, 0.73]], 0.5), o.open ? C1 : C2]); K.push([dome(o.seat, 0.55), CS === 0xd7b23a ? 0x1b1c20 : CS]); if (o.wing) K.push([dome(o.seat.map(([x, b, y0, y1]) => [x, b * 0.35, y1 - 0.01, y1 + 0.012]), 0.5), C3]);
    if (o.glass) K.push([dome([[0.42, 0.2, 0, 0.2], [0.55, 0.27, 0, 0.2], [0.75, 0.24, 0, 0.08], [0.95, 0.08, 0, 0.02]], 0.7), 0x2b3b48, [0.0, 0.98, 0]]);
    if (o.tail) K.push([new T.BoxGeometry(0.2, 0.025, 0.46), C1, [-1.5, 0.71, 0], [0, 0, 0.18]]); K.push([new T.CylinderGeometry(0.1, 0.12, 0.16, 14), GRY, [x0 - 0.05, 0.16, 0], [0, 0, Math.PI / 2]], [new T.BoxGeometry(0.12, 0.1, 0.24), GRY, [0.28, 0.97, 0], [0, 0, 0.5]]);
    const hb = [bar([-0.02, -0.16, 0], [0, 0.04, 0], 0.04, BLK), [new T.BoxGeometry(0.1, 0.07, 0.2), C3, [0.01, 0.06, 0]]]; for (const s of [-1, 1]) hb.push(bar([0, 0.05, s * 0.05], [-0.03, 0.14, s * 0.26], 0.017, BLK), bar([-0.03, 0.137, s * 0.26], [-0.052, 0.141, s * 0.44], 0.022, GRY));
    const g = new T.Group(); for (const [a, m] of [[P, mP], [K, mB]]) { const q = new T.Mesh(mergeParts(a), m); q.castShadow = q.receiveShadow = true; g.add(q); }
    const lum = c => { const k = new T.Color(c); return k.r * 0.3 + k.g * 0.6 + k.b * 0.1; }, ink = lum(C1) > 0.3 ? '#15233a' : '#ffffff', tx = canvasTex(512, 96, (c, w, hh) => { c.clearRect(0, 0, w, hh); c.fillStyle = ink; c.font = 'italic 900 74px Arial'; c.textBaseline = 'middle'; c.fillText(o.nm, 6, 50, 370); c.fillStyle = '#' + C3.toString(16).padStart(6, '0'); c.fillText(o.sub, 390, 50, 116); }), mT = MAT(0xffffff, 0.45, 0, { map: tx, transparent: true, polygonOffset: true, polygonOffsetFactor: -4, side: T.DoubleSide });
    for (const s of [-1, 1]) { const x = o.open ? -0.62 : -0.72, y = lerp(H(3)(x), H(4)(x), 0.42), q = new T.Mesh(new T.PlaneGeometry(1.1, 0.19), mT); q.position.set(x, y, s * (wide(x, y) + 0.03)); q.rotation.order = 'YXZ'; q.rotation.y = s < 0 ? Math.PI : 0; q.rotation.x = 0.36; g.add(q); }
    const swm = new T.Mesh(mergeParts(hb), mB); swm.position.set(0.12, 0.93, 0); swm.castShadow = true; g.add(swm); scene.add(g); return { g, wheels: [], swm, quad: true };
  }
  // el sitio: cuatro plazas seguidas en la punta del pantalán, de popa a él (nautico.js las deja libres)
  const S = MAR.sil4, L = M.map((o, i) => {
    const K = { ...MOTO_K, n: 'MOTO', nm: o.nm + ' ' + o.sub, vm: [o.mv, o.mv, o.mv], mv: o.mv, ma: o.ma, agua: true }, home = { x: S.p[i][0], z: S.p[i][1], h: S.h }, c = mkCar(home, K);
    return Object.assign(c, { home, m: build(o), onT: false, vy: 0, air: false, lean: 0, say: 0, fold: 0, agua: true });
  });
  CARS.push(...L);
  // las amarras: dos cabos a las cornamusas, solo mientras está en su sitio
  const rope = L.map((c, i) => { const g = new T.Group(); for (const s of [-1, 1]) { const m = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 6), MAT(0xe9e2c8, 0.8)), a = S.w(i, s * 0.75, 0), b = [c.x - Math.cos(c.h) * 1.45 - Math.sin(c.h) * s * 0.4, c.z - Math.sin(c.h) * 1.45 + Math.cos(c.h) * s * 0.4]; setRod(m, 0.014, V3(a[0], MAR.P + 0.06, a[1]), V3(b[0], 0.32, b[1])); g.add(m); } scene.add(g); return g; });
  { const k = []; L.forEach((c, i) => { for (const s of [-1, 1]) { const a = S.w(i, s * 0.75, 0.05); k.push([new T.CylinderGeometry(0.03, 0.04, 0.08, 8), 0x8d9296, [a[0], MAR.P + 0.05, a[1]]], [new T.CylinderGeometry(0.018, 0.018, 0.24, 8), 0x8d9296, [a[0], MAR.P + 0.09, a[1]], [0, -S.h, Math.PI / 2]]); } }); const m = new T.Mesh(mergeParts(k), MAT(0xffffff, 0.4, 0.6, { vertexColors: true })); m.castShadow = true; world.add(m); }
  const enCasa = c => Math.hypot(c.x - c.home.x, c.z - c.home.z) < 0.6 && !c.who && !(CAR === c && inCar());
  function tick() { L.forEach((c, i) => { rope[i].visible = enCasa(c); c.m.g.visible = Math.hypot(c.x - camera.position.x, c.z - camera.position.z) < 1500; }); }
  return { L, tick, enCasa };
})();
