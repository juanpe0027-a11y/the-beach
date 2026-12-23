'use strict';
// =====================================================================================
//  EL PUERTO: el puesto de los socorristas, donde está de verdad (39.661405, -0.209716), con la torre de madera enfrente.
//  Módulos blancos con marco gris y techo blanco que hace de porche hacia el mar; fuera, sillas, mesa, camilla, boyas y los
//  quads azules. Gente inventada: camiseta verde lima, uno de rojo y uno de azul. Usa la gente de puesto.js (psBuild, psPose...).
// =====================================================================================
const SOC = { figs: null, todo: [], wait: 0, busy: null, g: new T.Group(), q: new T.Group(), x: 907, z: 245, y: groundH(907, 245) };
{
  const vm = MAT(0xffffff, 0.7, 0, { vertexColors: true }), B = (w, h, d) => new T.BoxGeometry(w, h, d), C = (r, h, n = 12) => new T.CylinderGeometry(r, r, h, n), P = [];
  const WH = 0xf1f2f0, WH2 = 0xdcdfde, FR = 0x454d56, DK = 0x1c1e20, PLS = 0xf4f3ee, ORG = 0xf2581c, RED = 0xd3222a, STL = 0x9aa3a8, VER = 0x2f9a57;
  const beam = (p, q, w, d, c) => { const A = V3(...p), D = V3(...q).sub(A), L = D.length(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(UP, D.clone().normalize())); return [B(w, L, d), c, A.addScaledVector(D, 0.5).toArray(), [e.x, e.y, e.z]]; };
  const at = (x, z, r, l) => { const m = mergeParts(l); m.rotateY(-r); m.translate(x, groundH(x + SOC.x, z + SOC.z) - SOC.y, z); return m; }, L = [];
  // ---- la caseta: dos módulos de 6 m detrás (z 2,7 a 5,3) y el porche delante (z 0 a 2,7), todo con el techo blanco
  const X0 = -6.1, X1 = 6.1, ZF = 2.7, ZB = 5.3, H = 2.62, y0 = 0.14;
  P.push([B(X1 - X0, 0.12, ZB - ZF), STL, [0, 0.08, (ZF + ZB) / 2]], [B(X1 - X0, H, 0.06), WH, [0, y0 + H / 2, ZB - 0.05]], [B(5.95, H, 0.06), WH, [-3.05, y0 + H / 2, ZF + 0.05]]); for (const x of [X0 + 0.05, 0, X1 - 0.05]) P.push([B(0.06, H, ZB - ZF - 0.1), WH, [x, y0 + H / 2, (ZF + ZB) / 2]]);
  for (let u = X0 + 0.5; u < X1; u += 0.5) { P.push([B(0.012, H, 0.01), WH2, [u, y0 + H / 2, ZB - 0.015]]); if (u < -0.1) P.push([B(0.012, H, 0.01), WH2, [u, y0 + H / 2, ZF + 0.015]]); }
  for (const x of [X0, X1]) for (let v = ZF + 0.4; v < ZB; v += 0.45) P.push([B(0.01, H, 0.012), WH2, [x + Math.sign(x) * -0.015, y0 + H / 2, v]]);
  for (const x of [X0 + 0.07, -0.08, 0.08, X1 - 0.07]) for (const z of [0.07, ZF, ZB - 0.07]) P.push([B(0.15, H + 0.1, 0.15), FR, [x, (H + 0.1) / 2 + 0.02, z]], [B(0.26, 0.05, 0.26), STL, [x, 0.03, z]]);
  for (const z of [0.07, ZF, ZB - 0.07]) P.push([B(X1 - X0, 0.2, 0.14), FR, [0, y0 + H, z]]); for (const x of [X0 + 0.07, 0, X1 - 0.07]) P.push([B(0.14, 0.2, ZB), FR, [x, y0 + H, ZB / 2]]); P.push([B(X1 - X0, 0.12, 0.12), FR, [0, 0.1, ZF]], [B(X1 - X0, 0.12, 0.12), FR, [0, 0.1, ZB - 0.07]]);
  for (const [a, b] of [[0, ZF], [ZF, ZB]]) { P.push([B(X1 - X0 + 0.16, 0.09, b - a + 0.1), WH, [0, y0 + H + 0.14, (a + b) / 2]]); for (let u = X0 + 0.3; u < X1; u += 0.6) P.push([B(0.05, 0.035, b - a), WH2, [u, y0 + H + 0.2, (a + b) / 2]]); }
  for (let u = X0 + 0.7; u < X1 - 0.2; u += 0.62) P.push([B(0.03, 0.02, ZF - 0.2), WH2, [u, y0 + H + 0.085, ZF / 2]]);   // el techo del porche por debajo
  // módulo cerrado: puerta blanca, ventana con persiana y aire acondicionado al costado
  P.push([B(1.0, 2.12, 0.05), FR, [-1.3, y0 + 1.06, ZF + 0.0]], [B(0.88, 2.02, 0.05), WH, [-1.3, y0 + 1.04, ZF - 0.012]], [B(0.4, 0.5, 0.05), 0x2b3a44, [-1.3, 1.72, ZF - 0.02]], [B(0.14, 0.025, 0.05), STL, [-1.62, 1.12, ZF - 0.05]], [B(1.4, 1.12, 0.05), FR, [-4, 1.58, ZF]], [B(1.28, 1.0, 0.05), 0x2b3a44, [-4, 1.58, ZF - 0.012]], [B(0.04, 1.0, 0.06), FR, [-4, 1.58, ZF - 0.014]], [B(1.28, 0.34, 0.03), WH2, [-4, 1.92, ZF - 0.04]], [B(1.46, 0.2, 0.12), WH, [-4, 2.2, ZF - 0.03]]);
  P.push([B(0.34, 0.6, 0.85), WH, [X0 - 0.2, 1.95, 4.3]], [C(0.23, 0.02, 20), 0x3a4046, [X0 - 0.375, 1.95, 4.22], [0, 0, Math.PI / 2]], [B(0.3, 0.04, 0.8), STL, [X0 - 0.16, 1.62, 4.3]]);
  // módulo abierto: la persiana subida y el material dentro
  P.push([B(5.8, 0.26, 0.2), WH2, [3.05, y0 + H - 0.2, ZF + 0.06]], [B(5.7, 0.02, 2.4), 0x7d8488, [3.05, 0.15, 4]]);
  for (const y of [0.62, 1.25, 1.88]) P.push([B(3.2, 0.035, 0.5), STL, [1.9, y, 4.9]]); for (const x of [0.35, 1.9, 3.45]) for (const z of [4.67, 5.13]) P.push([B(0.04, 2, 0.04), STL, [x, 1.1, z]]);
  for (let i = 0; i < 6; i++) P.push([B(0.4, 0.3, 0.36), [RED, 0x1f8a4c, 0xf2c21a, 0x24272a, ORG, 0x2563b0][i], [0.62 + i * 0.5, [0.79, 1.42][i % 2], 4.9]], [new T.CapsuleGeometry(0.09, 0.36, 5, 12), i % 2 ? RED : ORG, [0.62 + i * 0.5, [1.37, 0.74][i % 2], 4.88], [Math.PI / 2, 0, 0]]); for (let i = 0; i < 4; i++) P.push([new T.TorusGeometry(0.2, 0.055, 10, 22), i % 2 ? PLS : RED, [0.8 + i * 0.72, 2.12, 4.86]]);
  for (const [i, c] of [0xf2c21a, 0xf4f3ee, 0x1d5fae].entries()) P.push([new T.CapsuleGeometry(0.3, 1.75, 6, 18), c, [4.25 + i * 0.55, 1.32, 4.75], [-0.1, 0, 0], [1, 1, 0.2]], [B(0.42, 0.16, 0.02), [RED, RED, 0xf2c21a][i], [4.25 + i * 0.55, 1.5, 4.66], [-0.1, 0, 0]]);
  L.push(mergeParts(P));
  // ---- sillas de plástico: blancas y una verde
  const silla = K => { const p = [[B(0.44, 0.03, 0.44), K, [0.02, 0.43, 0], [0, 0, -0.05]], [B(0.03, 0.05, 0.44), K, [0.245, 0.41, 0]]]; for (let i = -3; i <= 3; i++) p.push([B(0.028, 0.46 - Math.abs(i) * 0.02, 0.078), K, [-0.265 + 0.007 * i * i, 0.66, i * 0.073], [0, -i * 0.09, 0.2]]); for (const s of [-1, 1]) p.push(beam([0.3, 0, s * 0.27], [0.22, 0.64, s * 0.255], 0.05, 0.035, K), beam([-0.34, 0, s * 0.25], [-0.2, 0.45, s * 0.22], 0.05, 0.035, K), beam([-0.2, 0.42, s * 0.23], [-0.29, 0.68, s * 0.25], 0.045, 0.035, K), [B(0.54, 0.028, 0.065), K, [-0.03, 0.655, s * 0.26]]); return p; };
  const solid = (x, z, r) => OBST.push([x + SOC.x, z + SOC.z, r]);
  for (const [x, z, h, c] of [[-4.6, -1.3, -1.75], [-3.2, -1.45, -1.35], [-1.7, 0.95, -1.57], [-3.2, 1.75, -1.5], [-0.6, 1.9, -1.9], [2.3, -1.6, -1.9, VER], [1.2, 1.5, -1.3]]) { L.push(at(x, z, h, silla(c || PLS))); solid(x, z, 0.26); }
  // ---- mesa plegable con la emisora, agua, gorra y prismáticos
  { const p = [[B(1.8, 0.05, 0.74), PLS, [0, 0.73, 0]]]; for (const s of [-1, 1]) for (const b of [-1, 1]) p.push(beam([s * 0.7, 0, b * 0.3], [s * 0.6, 0.71, b * 0.25], 0.03, 0.03, DK));
    p.push([B(0.07, 0.17, 0.045), DK, [-0.5, 0.84, 0.05]], [C(0.007, 0.16, 6), DK, [-0.48, 0.99, 0.05]], [B(0.4, 0.2, 0.26), RED, [0.55, 0.86, 0.08]], [B(0.15, 0.045, 0.01), 0xffffff, [0.55, 0.87, -0.056]], [B(0.045, 0.15, 0.01), 0xffffff, [0.55, 0.87, -0.057]]); for (const [x, z] of [[0, 0.1], [0.12, -0.12], [-0.2, 0.18]]) p.push([C(0.033, 0.2, 10), 0xbfe0ee, [x, 0.855, z]], [C(0.016, 0.03, 8), 0x2f6fb0, [x, 0.97, z]]); for (const s of [-1, 1]) p.push([C(0.028, 0.12, 10), DK, [-0.25 + s * 0.035, 0.785, -0.15], [Math.PI / 2, 0, 0]]);
    L.push(at(-1.75, 1.75, 0, p)); for (const x of [-2.3, -1.75, -1.2]) solid(x, 1.75, 0.32); }
  // ---- la camilla naranja en sus caballetes, con los tacos para la cabeza y las correas
  { const p = [[new T.CapsuleGeometry(0.24, 1.45, 6, 18), ORG, [0, 0.82, 0], [0, 0, Math.PI / 2], [0.16, 1, 1]], [B(0.26, 0.2, 0.14), 0xe8431a, [-0.66, 0.95, 0.15]], [B(0.26, 0.2, 0.14), 0xe8431a, [-0.66, 0.95, -0.15]]]; for (const s of [-1, 1]) { p.push([C(0.045, 0.012, 14), DK, [-0.66, 0.95, s * 0.222], [Math.PI / 2, 0, 0]]); for (const b of [-1, 1]) p.push(beam([s * 0.6 - 0.12, 0, b * 0.3], [s * 0.6, 0.78, b * 0.16], 0.035, 0.035, STL), beam([s * 0.6 + 0.12, 0, b * 0.3], [s * 0.6, 0.78, b * 0.16], 0.035, 0.035, STL)); }
    for (const x of [-0.3, 0.15, 0.6]) p.push([B(0.06, 0.012, 0.5), 0xf2c21a, [x, 0.865, 0]], [B(0.06, 0.14, 0.012), 0xf2c21a, [x, 0.8, 0.25]], [B(0.06, 0.14, 0.012), 0xf2c21a, [x, 0.8, -0.25]], [B(0.08, 0.02, 0.07), DK, [x, 0.875, 0.05]]);
    p.push([C(0.075, 0.55, 14), PLS, [1.15, 0.28, 0.1]], [C(0.03, 0.1, 10), STL, [1.15, 0.6, 0.1]], [B(0.42, 0.3, 0.26), RED, [1.3, 0.15, -0.35], [0, 0.4, 0]], [B(0.3, 0.03, 0.05), DK, [1.3, 0.32, -0.35], [0, 0.4, 0]]); L.push(at(3.6, -1.3, 0.12, p)); for (const x of [3, 3.6, 4.2, 4.8]) solid(x, -1.3, 0.36); }
  // ---- boyas de rescate clavadas en la arena y apoyadas en el poste, y la sombra de un par de mochilas
  for (const [x, z, r] of [[-5.6, -0.7, 0.3], [-5.95, -1.2, -0.2], [0.35, -0.5, 0.5]]) { L.push(at(x, z, r, [[new T.CapsuleGeometry(0.095, 0.5, 6, 14), RED, [0, 0.4, 0], [0.1, 0, 0.08]], [new T.TorusGeometry(0.1, 0.014, 6, 16), DK, [0, 0.5, 0], [Math.PI / 2 + 0.1, 0, 0]], [new T.TorusGeometry(0.06, 0.015, 6, 14), DK, [0, 0.78, 0]]])); solid(x, z, 0.12); }
  for (const [x, z, c] of [[-5.2, 2.35, 0x6b5a94], [-4.8, 2.4, 0x24272a]]) { L.push(at(x, z, 0, [[new T.CapsuleGeometry(0.15, 0.2, 5, 14), c, [0, 0.26, 0], [0.12, 0, 0], [1.05, 1, 0.7]], [B(0.22, 0.16, 0.06), c, [0, 0.2, -0.11], [0.12, 0, 0]]])); solid(x, z, 0.2); }
  for (const g of L) { const m = new T.Mesh(g, vm); m.castShadow = m.receiveShadow = true; m.position.set(SOC.x, SOC.y, SOC.z); SOC.g.add(m); }
  for (let x = X0 + 1; x < X1; x += 1.45) { solid(x, 4, 1.22); solid(x, 3.3, 0.62); } solid(X1 - 0.7, 4, 1.22); for (const x of [X0 + 0.07, 0, X1 - 0.07]) solid(x, 0.07, 0.13);
  // ---- los dos quads azules
  { const gq = recolor(QUAD.m.g.children[0].geometry, [[0xd01c20, 0x1d2f63]]); for (const [x, z, h] of [[8.1, -0.6, -1.75], [9.9, -0.2, -1.5]]) { const q = QUAD.m.g.clone(); q.children[0].geometry = gq; for (const o of q.children.filter(o => o.geometry && o.geometry.type === 'PlaneGeometry')) q.remove(o); q.position.set(SOC.x + x, groundH(SOC.x + x, SOC.z + z), SOC.z + z); q.rotation.set(0, -h, 0); q.visible = true; SOC.q.add(q); for (const k of [-0.6, 0, 0.6]) solid(x + Math.cos(h) * k, z + Math.sin(h) * k, 0.55); } }
  // ---- los letreros
  const cart = (w, h, draw, x, y, z, ry) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), MAT(0xffffff, 0.6, 0, { map: canvasTex(512, Math.round(512 * h / w), draw), polygonOffset: true, polygonOffsetFactor: -2 })); m.position.set(SOC.x + x, SOC.y + y, SOC.z + z); m.rotation.y = ry; SOC.g.add(m); };
  cart(2.9, 0.42, (c, w, h) => { c.fillStyle = '#c21f2c'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '900 60px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SOCORRISTAS', w / 2, h / 2 + 4, w - 40); }, -3, 2.5, -0.03, Math.PI);
  cart(1.7, 0.36, (c, w, h) => { c.fillStyle = '#1f8a4c'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.fillRect(29, h / 2 - 12, 74, 24); c.fillRect(54, h / 2 - 37, 24, 74); c.font = '900 46px Arial'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('PRIMEROS AUXILIOS', 122, h / 2 + 3, w - 140); }, -1.3, 2.42, ZF - 0.05, Math.PI);
  scene.add(SOC.g, SOC.q);
}
// ---- el cartel de corrientes que lleva el de rojo
function socCartel(f) {
  const pal = new T.Mesh(new T.CylinderGeometry(0.015, 0.015, 1.95, 8), MAT(0xe8e8e4, 0.5)), tx = canvasTex(256, 352, (c, w, h) => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#d3222a'; c.fillRect(8, 8, w - 16, 74); c.fillStyle = '#fff'; c.font = '900 50px Arial'; c.textAlign = 'center'; c.fillText('PELIGRO', w / 2, 63, w - 30);
    c.fillStyle = '#f5c518'; c.strokeStyle = '#15171a'; c.lineWidth = 11; c.lineJoin = 'round'; c.beginPath(); c.moveTo(w / 2, 100); c.lineTo(w - 34, 268); c.lineTo(34, 268); c.closePath(); c.fill(); c.stroke(); c.lineWidth = 8; c.lineCap = 'round'; for (const y of [196, 220, 244]) { c.beginPath(); for (let x = -44; x <= 44; x += 4) c.lineTo(w / 2 + x * (y / 244), y + 6 * Math.sin(x / 9)); c.stroke(); }
    c.fillStyle = '#f5c518'; c.fillRect(8, 284, w - 16, 60); c.fillStyle = '#15171a'; c.font = '900 40px Arial'; c.fillText('CORRIENTES', w / 2, 329, w - 30); });
  pal.position.set(0.36, 0.97, 0.26); pal.castShadow = true; f.body.add(pal); const pm = MAT(0xffffff, 0.6, 0, { map: tx }); for (const s of [1, -1]) { const m = new T.Mesh(new T.PlaneGeometry(0.46, 0.63), pm); m.position.set(0.36, 1.62, 0.26 + s * 0.02); if (s < 0) m.rotation.y = Math.PI; m.castShadow = true; f.body.add(m); }
}
const SOC_LIMA = [0.52, 0.9, 0.03], SOC_NEG = [0.012, 0.013, 0.016], socTalk = (f, dt, near, a, txt) => { f.t += dt; f.lt -= dt; f.say -= dt; f.sp = 0; psTurn(f, near && Math.hypot(R.x - f.x, R.z - f.z) < 9 ? Math.atan2(R.z - f.z, R.x - f.x) : a, dt, 2); if (near && f.say < 0) { f.say = 13 + Math.random() * 8; psSay(f, txt[f.nt = ((f.nt || 0) + 1) % txt.length], 3.2); } };
const SOC_WHO = [
  { k: 'stand', alto: 1, x: 904.9, z: 241.6, h: 0.5, top: [0.62, 0.012, 0.03], bot: SOC_NEG, face: 'pol2', src: 'leo', gorra: 0x1d2c4c, sz: [1.02, 1.03], ini: socCartel,   // el de rojo, con el cartel
    step: (f, dt, near) => socTalk(f, dt, near, 0.45, ['Ojo, que hoy hay corrientes', 'Báñate cerca de la torre']),
    pose: (f, h, t) => { J.aF.set(0.36, 1.12, 0.25); psElb(J.eF, J.sF, J.aF, 1, 0.1, -0.12, -0.05); J.aB.set(-0.19, 0.99, 0.05); J.eB.set(-0.44, 1.13, -0.1); J.gF = 1; J.gB = 0.5; } },
  { k: 'sit', x: 903.79, z: 243.55, h: -1.35, top: SOC_LIMA, bot: SOC_NEG, face: 'leo', src: 'kai', hair: [0.075, 0.038, 0.018], lad: 1, sz: [0.98, 1] },
  { k: 'stand', alto: 1, x: 906.7, z: 242.5, h: 3.6, top: SOC_LIMA, bot: SOC_NEG, face: 'pol3', src: 'kai', hair: [0.03, 0.022, 0.018], sz: [1, 1],   // habla con el de rojo, con la emisora en la mano
    ini: f => { const m = f.radio = new T.Mesh(mergeParts([[new T.BoxGeometry(0.06, 0.15, 0.04), 0x17181b, [0, 0.03, 0]], [new T.CylinderGeometry(0.006, 0.006, 0.14, 6), 0x17181b, [0.02, 0.17, 0]]]), MAT(0xffffff, 0.5, 0, { vertexColors: true })); m.castShadow = true; f.body.add(m); },
    step: (f, dt, near) => socTalk(f, dt, near, 3.6, ['Torre, ¿cómo lo ves?', 'Hoy la gente se porta bien', 'Ponte crema, que quema']),
    pose: (f, h, t) => { const u = 0.5 + 0.5 * Math.sin(t * 0.5), g = ease(clamp(u * 3 - 1, 0, 1)); J.aF.set(0.12, 1.02 + 0.4 * g, 0.34 - 0.08 * g); psElb(J.eF, J.sF, J.aF, 1, 0.12, -0.12 - 0.05 * g, 0.02); J.aB.set(-0.24 - 0.05 * Math.sin(t * 2.1), 1.1 + 0.05 * Math.sin(t * 3.3), 0.34); psElb(J.eB, J.sB, J.aB, -1, 0.08, -0.1, -0.04); J.gF = 0.9; J.gB = 0.2; f.radio.position.copy(J.aF).add(PSV.a.set(0, 0.03, 0.03)); } },
  { k: 'ronda', alto: 1, x: 908.6, z: 240, h: -1.5, top: SOC_LIMA, bot: [0.42, 0.012, 0.012], face: 'pol4', src: 'leo', gorra: 0xc4211f, sz: [0.97, 0.98],   // va y viene de la torre con la boya
    ini: f => { const m = f.boya = new T.Mesh(mergeParts([[new T.CapsuleGeometry(0.085, 0.46, 6, 14), 0xd3222a, [0, -0.06, 0], [Math.PI / 2, 0, 0]], [new T.TorusGeometry(0.06, 0.012, 6, 14, Math.PI), 0x17181b, [0, 0.02, 0], [0, Math.PI / 2, 0]]]), MAT(0xffffff, 0.5, 0, { vertexColors: true })); m.castShadow = true; f.body.add(m); f.n = 1; f.d = 1; },
    step: (f, dt, near) => { f.t += dt; f.lt -= dt; const L = SOC.ronda; if (!f.rest) { if (psGo(f, L[f.n], 1.25, dt)) { f.n += f.d; if (f.n < 0 || f.n >= L.length) { f.d *= -1; f.n = f.d < 0 ? L.length - 2 : 1; f.rest = 14; f.said = false; } } }
      else { f.sp = 0; f.rest = Math.max(0, f.rest - dt); psTurn(f, f.d < 0 ? -Math.PI / 2 : 2.6, dt, 2); if (near && !f.said) { f.said = true; psSay(f, f.d < 0 ? '¿Todo bien ahí arriba?' : 'Sin novedad en la torre'); } } },
    pose: (f, h, t) => { J.aF.set(0.27, 0.8, 0.03 + 0.05 * Math.sin(f.gait)); psElb(J.eF, J.sF, J.aF, 1, 0.07, 0, -0.06); J.gF = 1; f.boya.position.copy(J.aF); } },
  { k: 'sit', x: 905.31, z: 245.99, h: -1.57, top: [0.02, 0.3, 0.72], bot: [0.015, 0.02, 0.05], face: 'soc', src: 'leo', gorra: 0x17181b, tz: [0.85, 0.78, 0.72], phone: 1, sz: [1.04, 1.01] },   // el de azul, con el móvil
  { k: 'sit', x: 909.29, z: 243.44, h: -1.9, top: SOC_LIMA, bot: SOC_NEG, face: 'pol1', src: 'kai', hair: [0.09, 0.045, 0.02], sz: [0.97, 0.97] },   // en la silla verde
];
SOC.ronda = [[908.6, 241], [908.2, 236], [907.6, 200], [908, 184]];
