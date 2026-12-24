'use strict';
// =====================================================================================
//  EL QUAD DE LA POSTA DE CANET: grande, de dos plazas, blanco y negro, con damero, bandas amarillas y baúl con respaldo.
//  Aparcado delante de la caseta de los socorristas. Se coge como los demás. Rótulos y emblema inventados.
//  Ejes: +X = hacia delante, +Z = su derecha
// =====================================================================================
const QCA_K = { ...QUAD.K, l: 1.2, w: 0.66, ax: 0.7, tk: 0.48, r: 0.34, door: [-0.1, 1.05], vm: [18, 5, 15.5] };
const QCA = (() => {
  const BLK = 0x17191b, DRK = 0x26292c, WHT = 0xf2f4f5, YEL = 0xf0e020, STEEL = 0xb9bec2, AX = 0.7, R0 = 0.34;
  const ext = (s, d, b, n = 2) => { const g = new T.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: n, curveSegments: 14 }); g.translate(0, 0, -d / 2 + b); return g; };
  const rbox = (w, h, d, r = 0.03) => { const s = new T.Shape(), a = w / 2 - r, b = h / 2 - r; s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); s.closePath(); return ext(s, d, r, 3); };
  const plate = (pts, th) => ext(new T.Shape(pts.map(p => new T.Vector2(...p))), th, 0.012);
  const bar = (a, b, r, c) => { const A = V3(...a), B = V3(...b), d = B.clone().sub(A), L = d.length(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(UP, d.normalize())); return [new T.CylinderGeometry(r, r, L, 8), c, A.add(B).multiplyScalar(0.5).toArray(), [e.x, e.y, e.z]]; };
  const cyl = (r, l, n = 16) => new T.CylinderGeometry(r, r, l, n);
  const arco = (cx, r, a0, a1, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [cx + Math.cos(a) * r, R0 + Math.sin(a) * r]; });
  const P = [], B = [], S = [];
  for (const s of [-1, 1]) {
    // aletas: el costado con el hueco de la rueda, el canto de arriba y el labio negro del paso
    P.push([plate([[1.17, 0.6], [1.19, 0.76], [1.1, 0.9], [0.62, 0.93], [0.3, 0.88], [0.17, 0.62], ...arco(AX, 0.46, 2.62, 0.55)], 0.05), WHT, [0, 0, s * 0.6]], [plate([[-1.16, 0.66], [-1.19, 0.86], [-0.78, 0.9], [-0.36, 0.86], [-0.2, 0.6], ...arco(-AX, 0.46, 0.52, 2.45)], 0.05), WHT, [0, 0, s * 0.6]]);
    P.push([plate([[1.17, 0.74], [1.1, 0.9], [0.62, 0.93], [0.3, 0.88], [0.22, 0.72], [0.3, 0.76], [0.62, 0.86], [1.06, 0.83]], 0.34), WHT, [0, 0, s * 0.42]], [plate([[-1.18, 0.8], [-1.19, 0.86], [-0.78, 0.9], [-0.36, 0.86], [-0.28, 0.72], [-0.4, 0.78], [-0.78, 0.83]], 0.34), WHT, [0, 0, s * 0.42]]);
    for (const cx of [AX, -AX]) B.push([plate([...arco(cx, 0.475, 2.6, 0.55), ...arco(cx, 0.445, 0.55, 2.6)], 0.09), BLK, [0, 0, s * 0.615]]);
    // el cuerpo: costados blancos alrededor del depósito y tapa negra del motor
    P.push([plate([[0.42, 0.66], [0.44, 0.98], [0.26, 1.0], [0.04, 0.88], [-0.16, 0.76], [-0.3, 0.74], [-0.26, 0.6], [0.1, 0.56]], 0.04), WHT, [0, 0, s * 0.215]]);
    B.push([plate([[0.24, 0.42], [0.22, 0.6], [-0.26, 0.62], [-0.3, 0.42]], 0.05), DRK, [0, 0, s * 0.21]]);
    // plataformas para los pies, con el resalte y las estrías
    B.push([rbox(0.66, 0.045, 0.3, 0.015), BLK, [-0.03, 0.375, s * 0.4]], [rbox(0.68, 0.08, 0.035, 0.012), BLK, [-0.03, 0.4, s * 0.56]], [plate([[0.24, 0.36], [0.32, 0.72], [0.24, 0.72], [0.16, 0.36]], 0.32), DRK, [0, 0, s * 0.4]], [plate([[-0.32, 0.36], [-0.34, 0.68], [-0.27, 0.68], [-0.24, 0.36]], 0.3), DRK, [0, 0, s * 0.42]]); for (let i = 0; i < 6; i++) B.push([new T.BoxGeometry(0.02, 0.012, 0.24), DRK, [-0.24 + i * 0.085, 0.402, s * 0.4]]);
    // suspensión
    B.push(bar([0.78, 0.38, s * 0.12], [AX, R0, s * 0.44], 0.026, BLK), bar([0.62, 0.38, s * 0.12], [AX, R0, s * 0.44], 0.026, BLK), bar([0.72, 0.52, s * 0.14], [AX, R0 + 0.1, s * 0.4], 0.02, BLK), bar([-0.6, 0.38, s * 0.12], [-AX, R0, s * 0.44], 0.026, BLK), bar([-0.8, 0.38, s * 0.12], [-AX, R0, s * 0.44], 0.026, BLK), bar([0.66, 0.78, s * 0.2], [AX, 0.4, s * 0.32], 0.036, STEEL), bar([-0.66, 0.78, s * 0.2], [-AX, 0.4, s * 0.32], 0.036, STEEL));
    // parrillas: bordes levantados de la tapa de delante y agarraderas de atrás
    B.push(bar([0.42, 1.0, s * 0.5], [1.06, 0.985, s * 0.47], 0.016, BLK), bar([0.42, 1.0, s * 0.5], [0.4, 0.94, s * 0.5], 0.016, BLK), bar([-0.44, 0.97, s * 0.47], [-0.62, 0.97, s * 0.52], 0.016, BLK), bar([-0.44, 0.97, s * 0.47], [-0.42, 0.88, s * 0.44], 0.016, BLK));
    // faros, pilotos y las tiras de luz de las aletas
    S.push([rbox(0.05, 0.09, 0.2, 0.02), 0xf6f5ee, [1.155, 0.79, s * 0.34], [0, s * -0.3, 0.25]], [rbox(0.03, 0.06, 0.14, 0.01), 0xb01512, [-1.2, 0.8, s * 0.46]]); for (const x of [0.98, -1.03]) { B.push([rbox(0.17, 0.05, 0.02, 0.008), BLK, [x, 0.845, s * 0.628]]); for (let i = 0; i < 5; i++) S.push([new T.BoxGeometry(0.02, 0.022, 0.008), 0xf6f5ee, [x - 0.056 + i * 0.028, 0.845, s * 0.642]]); }
    B.push(bar([1.1, 0.42, s * 0.24], [1.24, 0.72, s * 0.3], 0.022, BLK), bar([0.9, 0.4, s * 0.2], [1.1, 0.42, s * 0.24], 0.022, BLK));   // defensa
  }
  // tapa negra de delante con sus nervios, morro, depósito, asiento largo, bandeja de atrás y baúl con respaldo
  B.push([rbox(0.72, 0.06, 1.04, 0.025), BLK, [0.74, 0.945, 0], [0, 0, -0.03]], ...[-0.36, -0.24, -0.12, 0, 0.12, 0.24, 0.36].map(z => [rbox(0.58, 0.018, 0.045, 0.007), DRK, [0.76, 0.982, z], [0, 0, -0.03]]), bar([1.06, 0.985, -0.47], [1.06, 0.985, 0.47], 0.016, BLK), [rbox(0.14, 0.3, 0.86, 0.05), BLK, [1.13, 0.67, 0], [0, 0, 0.1]], ...[0.6, 0.66, 0.72].map(y => [rbox(0.02, 0.022, 0.5, 0.007), DRK, [1.206, y, 0]]), bar([1.24, 0.72, -0.3], [1.24, 0.72, 0.3], 0.022, BLK), bar([1.1, 0.42, -0.24], [1.1, 0.42, 0.24], 0.022, BLK), [cyl(0.05, 0.22, 12), DRK, [1.18, 0.5, 0], [Math.PI / 2, 0, 0]],
    [rbox(0.9, 0.34, 0.4, 0.05), DRK, [0.02, 0.56, 0]], [rbox(1.7, 0.12, 0.26, 0.03), BLK, [0, 0.4, 0]], [rbox(0.3, 0.12, 0.34, 0.04), BLK, [0.2, 0.93, 0], [0, 0, -0.35]],
    [plate([[0.14, 0.93], [0.02, 0.9], [-0.14, 0.87], [-0.3, 0.89], [-0.36, 0.96], [-0.62, 0.98], [-0.66, 0.8], [0.12, 0.76]], 0.34), 0x1f2123], [rbox(0.68, 0.06, 1.0, 0.025), BLK, [-0.82, 0.9, 0]], ...[-0.44, -0.3, 0.3, 0.44].map(z => [rbox(0.56, 0.02, 0.05, 0.007), DRK, [-0.84, 0.935, z]]),
    [rbox(0.5, 0.26, 0.74, 0.05), 0x1c1e20, [-0.92, 1.06, 0]], [rbox(0.56, 0.12, 0.82, 0.05), 0x222427, [-0.92, 1.22, 0]], [rbox(0.44, 0.03, 0.66, 0.012), DRK, [-0.92, 1.285, 0]], [rbox(0.12, 0.3, 0.62, 0.05), 0x222427, [-0.66, 1.32, 0], [0, 0, 0.2]], [rbox(0.03, 0.06, 0.1, 0.01), STEEL, [-1.2, 1.16, 0]], [cyl(0.05, 0.4, 12), 0x55595d, [-0.98, 0.52, 0.2], [0, 0, 1.45]], [rbox(0.1, 0.14, 0.7, 0.03), BLK, [-1.13, 0.68, 0]]);
  S.push([rbox(0.02, 0.05, 0.3, 0.008), 0xd01c20, [-1.205, 1.22, 0]], [rbox(0.012, 0.13, 0.22, 0.004), 0xf2f2ee, [-1.19, 0.66, 0]]);
  // la caperuza blanca de delante del manillar
  P.push([plate([[0.5, 0.96], [0.47, 1.08], [0.3, 1.16], [0.24, 1.12], [0.26, 0.96]], 0.27), WHT]); B.push([rbox(0.03, 0.1, 0.18, 0.01), DRK, [0.255, 1.13, 0], [0, 0, 0.5]]);

  const dec = (w, h, f) => MAT(0xffffff, 0.5, 0, { map: canvasTex(w, h, (c, a, b) => { c.clearRect(0, 0, a, b); c.textAlign = 'center'; c.textBaseline = 'middle'; f(c, a, b); }), transparent: true, polygonOffset: true, polygonOffsetFactor: -3 });
  const dam = (c, x, y, n, m, s) => { for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { c.fillStyle = (i + j) % 2 ? '#f4f6f7' : '#1b2a52'; c.fillRect(x + i * s, y + j * s, s + 0.5, s + 0.5); } };
  const banda = (a, b) => dec(384, 128, (c, w, h) => { c.fillStyle = '#f0e020'; c.beginPath(); c.moveTo(18, 6); c.lineTo(w - 4, 6); c.lineTo(w - 18, h - 6); c.lineTo(4, h - 6); c.fill(); c.fillStyle = '#1b1d20'; c.font = '900 54px Arial'; c.fillText(a, w / 2, b ? 40 : h / 2 + 3, w - 50); if (b) { c.font = '900 42px Arial'; c.fillText(b, w / 2, 92, w - 60); } });
  const D = { del: banda('CANET', 'CITY'), tra: banda('SOCORRISMO'), n112: banda('112'), dam: dec(240, 120, (c) => dam(c, 0, 0, 8, 4, 30)),
    sos: dec(256, 96, (c, w, h) => { c.fillStyle = '#fff'; c.font = 'italic 900 80px Arial'; c.fillText('S.O.S.', w / 2, h / 2 + 4, 246); }),
    emb: dec(128, 128, (c, w) => { const m = w / 2; c.fillStyle = '#f0e020'; c.beginPath(); c.arc(m, m, 60, 0, TAU); c.fill(); for (let i = 0; i < 4; i++) { c.fillStyle = '#d01c20'; c.beginPath(); c.arc(m, m, 54, i * TAU / 4 + 0.35, i * TAU / 4 + 1.2); c.arc(m, m, 32, i * TAU / 4 + 1.2, i * TAU / 4 + 0.35, true); c.fill(); } c.strokeStyle = '#1d5fae'; c.lineWidth = 8; for (const y of [-7, 9]) { c.beginPath(); for (let x = -22; x <= 22; x += 2) c.lineTo(m + x, m + y + 5 * Math.sin(x / 5)); c.stroke(); } }) };
  const c = mkCar(QCA_HOME, QCA_K), m = c.m = makeQuad(), g = m.g; for (const o of g.children.filter(o => o.geometry && o.geometry.type === 'PlaneGeometry')) g.remove(o);
  g.children[0].geometry = mergeParts(P); g.children[1].geometry = mergeParts(B); g.children[2].geometry = mergeParts(S);
  m.wheels.forEach((w, i) => { w.position.set(i < 2 ? AX : -AX, R0, i % 2 ? 0.46 : -0.46); w.children[0].scale.set(0.81, 0.81, 1.02); });
  const pl = (mt, w, h, x, y, z, s) => { const o = new T.Mesh(new T.PlaneGeometry(w, h), mt); o.position.set(x, y, z); if (s < 0) o.rotation.y = Math.PI; g.add(o); return o; };
  for (const s of [-1, 1]) {
    const z = s * 0.627; pl(D.del, 0.27, 0.09, 0.42, 0.845, z, s).rotation.z = s * 0.12; pl(D.dam, 0.12, 0.06, 1.125, 0.79, z, s); pl(D.tra, 0.36, 0.05, -0.78, 0.868, z, s); pl(D.n112, 0.13, 0.06, -0.37, 0.81, z, s).rotation.z = s * -0.25; pl(D.dam, 0.3, 0.15, -0.04, 0.7, s * 0.237, s); pl(D.sos, 0.32, 0.12, -0.92, 1.06, s * 0.373, s); pl(D.emb, 0.1, 0.1, 0.37, 1.06, s * 0.137, s);
  }
  { const o = pl(D.emb, 0.15, 0.15, 0.395, 1.127, 0, 1); o.rotation.order = 'YXZ'; o.rotation.set(-Math.PI / 2 + 0.44, Math.PI / 2, 0); }
  CARS.push(c); { const C = CAR; CAR = c; settleCar(-1); CAR = C; } return c;
})();
