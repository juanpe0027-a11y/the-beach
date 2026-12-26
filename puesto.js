'use strict';
// =====================================================================================
//  CANET, RACÓ DE MAR: el puesto de los socorristas (el de más arriba) y el punto accesible, para gente con discapacidad
//  (el de junto al agua), donde están de verdad (39.680240, -0.202348). Casetas de franjas rojas, toldos blancos sobre
//  postes de madera, tarima y sillas de plástico. Hay gente sentada, llegan bañistas cojeando a que los curen y alguien
//  baja a la playa en silla de ruedas. Toda la gente es inventada: el cuerpo de los riders con otra ropa.
// =====================================================================================
const PST = { deck: [[-1299.4, -1284.1, 15, 19.9], [-1288.6, -1284.1, 19.9, 22.6]], y: 2.09, figs: null, todo: [], wait: 0, busy: null };
{ const g0 = groundH; groundH = (x, z) => x < -1284.1 && x > -1299.4 && z > 15 && z < 22.6 && (z < 19.9 || x > -1288.6) ? PST.y : g0(x, z); }
{
  const vm = MAT(0xffffff, 0.75, 0, { vertexColors: true }), pm = MAT(0xffffff, 0.42, 0, { vertexColors: true }), B = (w, h, d) => new T.BoxGeometry(w, h, d), C = (r, h, n = 12) => new T.CylinderGeometry(r, r, h, n);
  const RED = 0xb3202e, CRM = 0xece6d6, WHT = 0xf2f1ec, GRY = 0xd3d7d6, BRN = 0x43291f, STL = 0x8d979e, PLS = 0xf4f3ee;
  const beam = (p, q, w, d, c) => { const A = V3(...p), D = V3(...q).sub(A), L = D.length(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(UP, D.clone().normalize())); return [B(w, L, d), c, A.addScaledVector(D, 0.5).toArray(), [e.x, e.y, e.z]]; };
  // ---- la caseta: contenedor de chapa con franjas, marco blanco, puerta y ventana con reja (la cara buena mira a -Z)
  const caseta = (L, W, red) => {
    const H = 2.55, y0 = 0.12, p = [[B(L - 0.1, H, W - 0.1), CRM, [0, y0 + H / 2, 0]], [B(L + 0.16, 0.1, W + 0.16), WHT, [0, y0 + H + 0.05, 0]], [B(L - 0.14, 0.05, W - 0.14), red ? 0xa84450 : 0xe6ebea, [0, y0 + H + 0.12, 0]]];
    for (const a of [-1, 1]) for (const b of [-1, 1]) p.push([B(0.13, H, 0.13), WHT, [a * (L / 2 - 0.05), y0 + H / 2, b * (W / 2 - 0.05)]], [B(0.2, 0.14, 0.2), 0x9aa09f, [a * (L / 2 - 0.08), 0.06, b * (W / 2 - 0.08)]]);
    for (const b of [-1, 1]) p.push([B(L, 0.13, 0.1), WHT, [0, y0 + 0.06, b * (W / 2 - 0.02)]], [B(0.1, 0.13, W), WHT, [b * (L / 2 - 0.02), y0 + 0.06, 0]]);
    const dx = -L * 0.24, wx = L * 0.2, f = -W / 2 + 0.03;
    if (red) for (const [len, side, at] of [[L, 0, -1], [L, 0, 1], [W, 1, -1], [W, 1, 1]]) for (let u = -len / 2 + 0.26; u < len / 2 - 0.16; u += 0.44) {
      const off = (side ? L : W) / 2 - 0.045; let y1 = y0 + 0.13, h = H - 0.15; if (!side && at < 0 && Math.abs(u - dx) < 0.56) { y1 = 2.24; h = y0 + H - 0.02 - y1; }
      p.push([side ? B(0.02, h, 0.22) : B(0.22, h, 0.02), RED, side ? [at * off, y1 + h / 2, u] : [u, y1 + h / 2, at * off]]);
    } else for (let u = -L / 2 + 0.2; u < L / 2 - 0.1; u += 0.2) for (const s of [-1, 1]) p.push([B(0.05, H - 0.2, 0.02), 0xdfe2df, [u, y0 + H / 2, s * (W / 2 - 0.045)]]);
    p.push([B(1.02, 2.12, 0.05), WHT, [dx, y0 + 1.08, f]], [B(0.9, 2.03, 0.06), GRY, [dx, y0 + 1.06, f - 0.012]], [B(0.1, 0.2, 0.02), 0xa9b0b2, [dx + 0.34, 1.12, f - 0.05]], [B(0.15, 0.025, 0.03), 0x6d7577, [dx + 0.3, 1.15, f - 0.075]]); for (const y of [0.4, 1.9]) p.push([C(0.018, 0.16, 8), STL, [dx - 0.45, y, f - 0.05]]);
    if (red) { p.push([B(1.14, 1.14, 0.05), WHT, [wx, 1.52, f]], [B(1.0, 1.0, 0.06), 0x2b3a44, [wx, 1.52, f - 0.008]], [B(0.04, 1.0, 0.07), WHT, [wx, 1.52, f - 0.012]]); for (let i = 0; i < 9; i++) p.push([C(0.011, 1.12, 6), WHT, [wx - 0.52 + i * 0.13, 1.52, f - 0.1]]); for (const y of [0.98, 1.52, 2.06]) p.push([B(1.1, 0.025, 0.02), WHT, [wx, y, f - 0.1]]); }
    return p;
  };
  const cas = (L, W, red, list) => { inst(mergeParts(caseta(L, W, red)), vm, list.map(([x, z, ry]) => ({ x, y: groundH(x, z) - 0.02, z, ry })), world, true); for (const [x, z, ry] of list) for (const k of [-1, 0, 1]) OBST.push([x + Math.cos(ry) * k * (L / 2 - 1.2), z - Math.sin(ry) * k * (L / 2 - 1.2), W / 2 - 0.06]); };
  cas(4.5, 2.7, true, [[-1291.2, 21.4, 0], [-1296.2, 21.4, 0], [-1279.6, -15.6, Math.PI / 2], [-1287, -15.6, -Math.PI / 2]]); cas(5, 2.9, false, [[-1301.9, 21.3, 0], [-1290.6, -15.2, -Math.PI / 2]]);
  // ---- el toldo: panel blanco con nervios sobre postes de madera oscura, con jabalcones y pies de acero
  const toldo = (W, D, nx, H) => {
    const p = [[B(W + 0.7, 0.09, D + 0.7), WHT, [0, H + 0.2, 0], [0.035, 0, 0]]], sx = i => -W / 2 + i * W / (nx - 1);
    for (let u = -W / 2 - 0.25; u < W / 2 + 0.3; u += 0.42) p.push([B(0.05, 0.03, D + 0.7), 0xdfe3e2, [u, H + 0.26, 0], [0.035, 0, 0]], [B(0.015, 0.012, D + 0.6), 0xc9c5b8, [u, H + 0.15, 0], [0.035, 0, 0]]);
    for (const b of [-1, 1]) {
      p.push([B(W + 0.5, 0.17, 0.1), BRN, [0, H + 0.02 - b * 0.035 * D / 2, b * D / 2]]);
      for (let i = 0; i < nx; i++) { const x = sx(i); p.push([B(0.14, H, 0.14), BRN, [x, H / 2, b * D / 2]], [B(0.17, 0.24, 0.17), STL, [x, 0.12, b * D / 2]], [B(0.165, 0.2, 0.165), STL, [x, H - 0.1, b * D / 2]], beam([x, H - 0.75, b * D / 2], [x, H - 0.06, b * (D / 2 - 0.68)], 0.09, 0.09, BRN)); for (const s of [-1, 1]) if (i + s >= 0 && i + s < nx) p.push(beam([x, H - 0.75, b * D / 2], [x + s * 0.68, H - 0.06, b * D / 2], 0.09, 0.09, BRN)); }
    }
    for (let i = 0; i < nx; i++) p.push([B(0.1, 0.17, D), BRN, [sx(i), H + 0.02, 0]]); return p;
  };
  const tol = (x, z, W, D, nx, H) => { inst(mergeParts(toldo(W, D, nx, H)), vm, [{ x, y: groundH(x, z), z }], world, true); for (let i = 0; i < nx; i++) for (const b of [-1, 1]) OBST.push([x - W / 2 + i * W / (nx - 1), z + b * D / 2, 0.12]); };
  tol(-1294.6, 17.3, 6, 3.2, 3, 2.75); tol(-1275, -22.2, 13.4, 5.2, 5, 2.85);
  // ---- la tarima de tablas gastadas
  {
    const p = []; let k = 7; const rn = () => (k = (k * 16807) % 2147483647) / 2147483647;
    for (const [a, b, c, d] of PST.deck) { p.push([B(b - a - 0.06, 0.3, d - c - 0.06), 0x3a2e24, [(a + b) / 2, PST.y - 0.2, (c + d) / 2]]); for (let z = c + 0.07; z < d; z += 0.143) for (let x = a, w; x < b - 0.05; x += w) { w = Math.min(b - x, 2.2 + rn() * 1.6); const g = 0.82 + rn() * 0.3; p.push([B(w - 0.012, 0.04, 0.132), new T.Color(0.42 * g, 0.335 * g, 0.255 * g), [x + w / 2, PST.y - 0.022, z]]); } }
    const o = new T.Mesh(mergeParts(p), MAT(0xffffff, 0.95, 0, { vertexColors: true })); o.receiveShadow = true; world.add(o);
  }
  // ---- sillas blancas de plástico (miran a +X)
  const silla = (y = 0) => {
    const p = [[B(0.44, 0.03, 0.44), PLS, [0.02, y + 0.43, 0], [0, 0, -0.05]], [B(0.03, 0.05, 0.44), PLS, [0.245, y + 0.41, 0]]]; for (let i = -3; i <= 3; i++) p.push([B(0.028, 0.46 - Math.abs(i) * 0.02, 0.078), PLS, [-0.265 + 0.007 * i * i, y + 0.66, i * 0.073], [0, -i * 0.09, 0.2]]);
    for (const s of [-1, 1]) p.push(beam([0.3, y, s * 0.27], [0.22, y + 0.64, s * 0.255], 0.05, 0.035, PLS), beam([-0.34, y, s * 0.25], [-0.2, y + 0.45, s * 0.22], 0.05, 0.035, PLS), beam([-0.2, y + 0.42, s * 0.23], [-0.29, y + 0.68, s * 0.25], 0.045, 0.035, PLS), [B(0.54, 0.028, 0.065), PLS, [-0.03, y + 0.655, s * 0.26]]); return p;
  };
  const CH = [[-1289.4, 16.4, 0], [-1289.4, 18.5, -0.25], [-1294.6, 18.3, -Math.PI / 2], [-1292.75, 17.05, Math.PI], [-1293.9, 16.05, Math.PI / 2], [-1295.2, 16, Math.PI / 2 + 0.2], [-1297.1, 17.6, 0.15], [-1290.3, 19.5, -Math.PI / 2 + 0.1], [-1294, 19.5, -Math.PI / 2 - 0.15]], CH2 = [[-1270.4, -21, 2.4], [-1271.6, -23.2, 1.3], [-1273.2, -20.6, -2], [-1277.6, -23.4, 1.7], [-1279, -21, -0.6]], PIL = [[-1295.1, 19.45, -Math.PI / 2], [-1285.6, 21.9, Math.PI]];
  const put = l => l.map(([x, z, h]) => ({ x, y: groundH(x, z), z, ry: -h })); inst(mergeParts(silla()), pm, put([...CH, ...CH2]), world, true); inst(mergeParts([...silla(), ...silla(0.075), ...silla(0.15), ...silla(0.225)]), pm, put(PIL), world, true); for (const [x, z] of [...CH, ...CH2, ...PIL]) OBST.push([x, z, 0.26]);
  // ---- mesas plegables; en la del puesto, el botiquín abierto, agua y vendas
  const mesa = [[B(1.8, 0.05, 0.74), PLS, [0, 0.73, 0]]]; for (const s of [-1, 1]) { mesa.push([C(0.014, 0.66, 8), 0x1c1e20, [s * 0.66, 0.05, 0], [Math.PI / 2, 0, 0]]); for (const b of [-1, 1]) mesa.push(beam([s * 0.66, 0.05, b * 0.28], [s * 0.6, 0.7, b * 0.24], 0.028, 0.028, 0x1c1e20), beam([s * 0.62, 0.42, b * 0.25], [s * 0.18, 0.71, 0], 0.018, 0.018, 0x1c1e20)); }
  inst(mergeParts(mesa), pm, [[-1294.6, 17.2, 0], [-1272, -21.9, 0.2]].map(([x, z, ry]) => ({ x, y: groundH(x, z), z, ry })), world, true); for (const x of [-1295.1, -1294.6, -1294.1]) OBST.push([x, 17.2, 0.3]); OBST.push([-1272, -21.9, 0.7]);
  const V = [], Y = PST.y, add = (x, y, z, l) => { for (const [g, c, p = [0, 0, 0], r, s] of l) V.push([g, c, [p[0] + x, p[1] + y, p[2] + z], r, s]); };
  const sue = (x, y, z, mv, l) => { const o = [{ x, y, z }]; o.mv = mv; inst(mergeParts(l), vm, o, world, true); };
  add(-1295, Y + 0.76, 17.25, [[B(0.42, 0.13, 0.28), 0x1f8a4c, [0, 0.065, 0]], [B(0.42, 0.28, 0.03), 0x1f8a4c, [0, 0.27, 0.15]], [B(0.17, 0.05, 0.012), 0xffffff, [0, 0.27, 0.13]], [B(0.05, 0.17, 0.012), 0xffffff, [0, 0.27, 0.129]], [B(0.36, 0.02, 0.22), PLS, [0, 0.135, 0]], [C(0.03, 0.07), 0xffffff, [-0.09, 0.17, 0], [Math.PI / 2, 0, 0]], [C(0.026, 0.06), 0xffffff, [0.07, 0.17, 0.04], [0, 0, 1.2]]]);
  for (const [x, z] of [[-1294.2, 17.05], [-1294.05, 17.4], [-1293.95, 17.12]]) add(x, Y + 0.755, z, [[C(0.033, 0.2, 10), 0xbfe0ee, [0, 0.1, 0]], [C(0.016, 0.03, 8), 0x2f6fb0, [0, 0.215, 0]]]);
  // camilla apoyada en la pared, boya, flotador y nevera
  add(-1291.32, Y, 19.86, [[B(0.44, 1.85, 0.05), 0xf0a01c, [0, 0.93, 0], [0.12, 0, 0]], [B(0.3, 0.05, 0.06), 0x1c1e20, [0, 1.45, 0.05], [0.12, 0, 0]], [B(0.3, 0.05, 0.06), 0x1c1e20, [0, 0.6, -0.05], [0.12, 0, 0]]]); OBST.push([-1291.32, 19.8, 0.2]);
  add(-1297.8, Y, 19.7, [[new T.CapsuleGeometry(0.1, 0.5, 6, 14), 0xf2641c, [0, 0.36, 0], [0.1, 0, 0.1]], [new T.TorusGeometry(0.29, 0.075, 10, 26), 0xd3222a, [0.55, 0.36, 0.05], [0.18, 0, 0]], [B(0.55, 0.36, 0.36), 0xd3222a, [1.25, 0.18, -0.05]], [B(0.57, 0.07, 0.38), PLS, [1.25, 0.39, -0.05]]]);
  // bandera roja de pluma, los cubos azules junto a la pasarela, sombrillas de brezo y los lavapiés
  { const s = new T.Shape(); s.moveTo(0, 0.9); s.lineTo(0, 3.5); s.quadraticCurveTo(0.25, 3.85, 0.6, 3.4); s.quadraticCurveTo(0.75, 2.2, 0.5, 1.1); s.closePath(); sue(-1288.4, Y, 15.25, { r: 0.25, ma: 6, tu: 1.2, al: 0.06, pie: 1 }, [[C(0.018, 3.9, 8), 0x2a2c2e, [0, 1.95, 0]], [C(0.2, 0.06, 16), 0x2a2c2e, [0, 0.03, 0]], [new T.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }), 0xd3222a]]); OBST.push([-1288.4, 15.25, 0.12]); }
  for (let i = 0; i < 4; i++) { const z = 33.4 + i * 0.72, x = -1279.4; sue(x, groundH(x, z), z, { r: 0.4, ma: 14, tu: 1.8, al: 0.3 }, [[B(0.6, 0.95, 0.55), 0x1f4fa0, [0, 0.52, 0]], [B(0.64, 0.07, 0.6), 0x173d80, [0, 1.02, 0], [0, 0, 0.08]], [B(0.1, 0.12, 0.3), 0x173d80, [-0.33, 0.92, 0]]]); OBST.push([x, z, 0.4]); }
  for (const z of [25.6, 29.2]) { const x = -1287; sue(x, groundH(x, z), z, { r: 0.4, ma: 26, tu: 2.5, al: 0.2 }, [[C(0.05, 2.4, 8), 0x6b4a33, [0, 1.2, 0]], [new T.ConeGeometry(1.35, 0.75, 18), 0xa98a55, [0, 2.45, 0]], [new T.ConeGeometry(1.42, 0.2, 18, 1, true), 0x8d7042, [0, 2.14, 0]]]); OBST.push([x, z, 0.2]); }
  for (const [x, z] of [[-1293.7, 24.6], [-1288.8, -3.5]]) { sue(x, groundH(x, z), z, { r: 0.4, ma: 30, tu: 3, al: 0.3 }, [[B(1.1, 0.07, 1.1), 0xb0453f, [0, 0.04, 0]], [C(0.055, 1.1, 10), 0xb9bdc0, [0, 0.6, 0]], [C(0.02, 0.2, 8), 0xb9bdc0, [0, 0.95, -0.12], [Math.PI / 2, 0, 0]]]); OBST.push([x, z, 0.15]); }
  { const m = new T.Mesh(mergeParts(V), vm); m.castShadow = m.receiveShadow = true; world.add(m); }
  // ---- las sillas anfibias del punto accesible: ruedas gordas amarillas, flotadores y asiento azul
  const anf = [[B(0.55, 0.04, 0.5), 0x2470b8, [0, 0.5, 0], [0, 0, 0.12]], [B(0.05, 0.75, 0.5), 0x2470b8, [-0.4, 0.82, 0], [0, 0, 0.42]], [B(0.42, 0.04, 0.44), 0x2470b8, [0.5, 0.42, 0], [0, 0, -0.35]], [new T.TorusGeometry(0.13, 0.09, 12, 20), 0xf2c21a, [0.92, 0.22, 0]], [B(0.035, 0.035, 0.52), 0xe6e8e8, [-0.62, 1.25, 0]]];
  for (const s of [-1, 1]) anf.push([new T.TorusGeometry(0.19, 0.115, 12, 24), 0xf2c21a, [-0.35, 0.3, s * 0.46]], [new T.CapsuleGeometry(0.085, 0.6, 6, 12), 0xf2c21a, [0.02, 0.74, s * 0.36], [0, 0, Math.PI / 2]], beam([-0.6, 0.3, s * 0.27], [0.85, 0.32, s * 0.2], 0.035, 0.035, 0xe6e8e8), beam([-0.35, 0.3, s * 0.28], [-0.62, 1.25, s * 0.26], 0.035, 0.035, 0xe6e8e8));
  { const l = [[-1276.6, -20.9, -1.3], [-1275, -20.9, -1.5], [-1285, -24.3, -1.2]]; const q = put(l); q.mv = { r: 0.6, ma: 20, tu: 6, al: 0.3 }; inst(mergeParts(anf), pm, q, world, true); for (const [x, z] of l) OBST.push([x, z, 0.6]); }
  // ---- los letreros
  const cart = (w, h, draw, x, y, z, ry) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), MAT(0xffffff, 0.6, 0, { map: canvasTex(512, Math.round(512 * h / w), draw), polygonOffset: true, polygonOffsetFactor: -2 })); m.position.set(x, y, z); m.rotation.y = ry; world.add(m); };
  const soc = (c, w, h) => { c.fillStyle = '#c21f2c'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '900 62px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SOCORRISTAS', w / 2, h / 2 + 4, w - 40); };
  const aux = (c, w, h) => { c.fillStyle = '#1f8a4c'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.fillRect(29, h / 2 - 12, 74, 24); c.fillRect(54, h / 2 - 37, 24, 74); c.font = '900 46px Arial'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('PRIMEROS AUXILIOS', 122, h / 2 + 3, w - 140); };
  const acc = (c, w, h) => { c.fillStyle = '#1c57a5'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.strokeStyle = '#fff'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.arc(52, 18, 9, 0, TAU); c.fill(); c.beginPath(); c.moveTo(52, 36); c.lineTo(54, 62); c.lineTo(80, 62); c.lineTo(90, 88); c.stroke(); c.beginPath(); c.arc(56, 70, 25, 1, 4.1); c.stroke(); c.font = '900 50px Arial'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('PUNTO ACCESIBLE', 116, h / 2 + 3, w - 132); };
  cart(2.6, 0.42, soc, -1294.6, Y + 2.77, 15.62, Math.PI); cart(1.9, 0.4, aux, -1291.2, Y + 2.47, 19.99, Math.PI);
  { const y = groundH(-1279.6, -15.6); cart(2.4, 0.5, acc, -1281.04, y + 2.42, -15.6, -Math.PI / 2); cart(2.4, 0.5, acc, -1285.56, y + 2.42, -15.6, Math.PI / 2); cart(2.6, 0.54, acc, -1275, groundH(-1275, -22) + 2.86, -24.9, Math.PI); }
}

// =====================================================================================
//  LA GENTE
// =====================================================================================
const PSV = { a: V3(), W: { sp: 0, gait: 0, cr: 0, carry: 0, right: 0, kg: 0 } }, PARM = [['aF', 'eF', 'sF', 1], ['aB', 'eB', 'sB', -1]];
// quién es quién: ropa de arriba y de abajo, cara, sitio y rumbo
const PS_ROSA = [1, 0.078, 0.205], PS_MAR = [0.012, 0.017, 0.03];   // la camiseta de los de Canet: la misma que la del de la silla alta
const PS_WHO = [   // pelo: color [r, g, b], lad = rapado por los lados, gorra = su color; sin nada, la cabeza afeitada. tz = tono de piel, sz = [ancho, alto]
  { k: 'sit', x: -1294.6, z: 18.26, h: -Math.PI / 2, top: PS_ROSA, bot: PS_MAR, face: 'leo', src: 'kai', hair: [0.075, 0.038, 0.018], sz: [1, 1] },
  { k: 'nurse', x: -1287.7, z: 17.9, h: 0.3, top: PS_ROSA, bot: PS_MAR, face: 'pol1', src: 'leo', gorra: 0xf4f3ee, sz: [1.03, 1.03] },
  { k: 'hurt', route: 0, i: 0, top: [0.03, 0.19, 0.5], bot: [0.03, 0.19, 0.5], face: 'nico', src: 'leo', sz: [0.97, 0.98] },
  { k: 'wheel', top: [0.05, 0.3, 0.28], bot: [0.02, 0.03, 0.06], face: 'kai', src: 'kai', hair: [0.035, 0.025, 0.02], sz: [1.02, 1] },
  { k: 'sit', x: -1271.57, z: -23.16, h: 1.3, top: PS_ROSA, bot: PS_MAR, face: 'pol4', src: 'kai', gorra: 0xff4f7d, sz: [0.96, 0.98] },   // quien atiende el punto accesible
  { k: 'sit', x: -1292.79, z: 17.05, h: Math.PI, top: [0.75, 0.75, 0.73], bot: PS_MAR, face: 'pol3', src: 'leo', gorra: 0x1d2c4c, tz: [0.8, 0.72, 0.66], phone: 1, sz: [1.05, 1.02] },
  { k: 'sit', x: -1293.9, z: 16.09, h: Math.PI / 2, top: [0.75, 0.75, 0.73], bot: [0.015, 0.025, 0.07], face: 'soc', src: 'kai', hair: [0.03, 0.026, 0.024], lad: 1, phone: 1, sz: [0.98, 0.99] },
  { k: 'dentro', x: -1292.28, z: 20.7, h: -Math.PI / 2, top: [0.86, 0.6, 0.02], bot: [0.012, 0.017, 0.03], face: 'kai', src: 'kai', hair: [0.05, 0.03, 0.018], sz: [1.01, 1.01], pose: () => { }, ini: f => { f.oculto = true; } },   // el de amarillo, dentro de la caseta: sale para llevar la moto de agua
  { k: 'hurt', route: 1, i: 2, top: [0.6, 0.1, 0.04], bot: [0.02, 0.03, 0.09], face: 'pol2', src: 'kai', hair: [0.1, 0.042, 0.017], sz: [1.01, 1.02] },
];
const PS_ROUTE = [[[-1289, 16.4], [-1286.6, 16.4], [-1283.4, 11], [-1283.3, -8], [-1283.6, -29], [-1288.6, -44], [-1296, -58]], [[-1289, 16.4], [-1286.6, 16.8], [-1283, 21], [-1281.6, 50], [-1280.9, 80]]];
const PS_BAD = [
  { n: 'pie', say: ['¡Ay, mi pie!', '¡He pisado un erizo!'], sp: 0.72, leg: 1 }, { n: 'medusa', say: ['¡Una medusa!', '¡Cómo pica!'], sp: 0.62, leg: 1 },
  { n: 'brazo', say: ['¡Mi brazo!', '¡Vaya revolcón!'], sp: 0.95 }, { n: 'muletas', say: ['Voy, voy...', 'Vaya veranito'], sp: 0.7, leg: 1 }, { n: 'golpe', say: ['¡Qué chichón!', '¡Me dio la tabla!'], sp: 0.6 },
];
const PS_MU = { g: null, m: null };
function ponGorra(h, c, k = 1, dy = 0) {   // gorra de visera, colgada del hueso de la cabeza
  const inn = h.root;
  inn.updateMatrixWorld(true); const g = new T.Mesh(mergeParts([[new T.SphereGeometry(0.108, 22, 12, 0, TAU, 0, Math.PI / 2), c, [0, 0.08, 0.006], [0, 0, 0], [0.95, 0.95, 1.12]], [new T.CylinderGeometry(0.108, 0.108, 0.014, 26, 1, true), c, [0, 0.075, 0.006], [0, 0, 0], [0.95, 1, 1.12]], [new T.CylinderGeometry(0.088, 0.088, 0.009, 22, 1, false, -Math.PI / 2, Math.PI), c, [0, 0.07, 0.1], [0.2, 0, 0], [1, 1, 1.05]], [new T.CylinderGeometry(0.01, 0.01, 0.01, 10), c, [0, 0.184, 0.006]]]), MAT(0xffffff, 0.85, 0, { vertexColors: true })); g.castShadow = true; g.scale.setScalar(k); g.position.copy(h.b.Head.getWorldPosition(V3())); g.position.y += dy; inn.add(g); inn.updateMatrixWorld(true); h.b.Head.attach(g);
}
// La ropa de dos colores: arriba uno y abajo otro, con una raya o sin ella. Los colores van como datos (uniforms), no escritos dentro del
// programa: así toda la gente comparte el mismo. Con uno por persona, la gráfica preparaba cada uno al llegar y el juego se paraba.
function psTela(r, top, bot, raya, corte = -0.1) {
  const m = MAT(0xffffff, r, 0), v = a => ({ value: V3(...a) });
  const u = { uTeA: v(top), uTeB: v(bot), uTeR: v(raya ? raya[2] : [0, 0, 0]), uTeY: { value: V3(corte, raya ? raya[0] : 1e3, raya ? raya[1] : -1e3) } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying float vHy; void main() { vHy = position.y;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float vHy; uniform vec3 uTeA, uTeB, uTeR, uTeY; void main() {')
      .replace('#include <color_fragment>', `#include <color_fragment>
      diffuseColor.rgb = vHy > uTeY.x ? uTeA : uTeB;
      if (vHy > uTeY.y && vHy < uTeY.z) diffuseColor.rgb = vHy > 0.5 * (uTeY.y + uTeY.z) ? vec3(0.8) : uTeR;`);
  };
  m.customProgramCacheKey = () => 'tela';
  return m;
}
function psViste(w) {   // el cuerpo con su ropa, su cara y su gorra: para los puestos y para elegirlo como personaje
  if (w.chica) {   // con cuerpo de chica (chicas.js): mientras se descarga, todavía nadie; y si no llega, un chico
    const c = CHICAS.viste(w.chica);
    if (c || !CHICAS.falla()) return c;
  }
  const src = RIDERS[w.src] || RIDERS.kai || RIDERS.leo; if (!src) return null; const h = setupHuman({ scene: T.SkeletonUtils.clone(src.sc0 || src.sc) }); if (!h) return null;
  h.sc.traverse(o => {
    if (!o.isMesh) return; if (/^(arnes|barra_arnes|dilatacion|ceja_|cartilago|casco|mo[ñn])/.test(o.name)) o.visible = false;
    if (o.name === 'neopreno') o.material = psTela(0.88, w.top, w.bot, w.raya);
  });
  faceSkin(h.sc, w.face); if (w.tz) h.sc.traverse(o => { if (o.isMesh && o.material.name === 'piel') o.material.color.setRGB(...w.tz); });
  if (w.gorra !== undefined) ponPelo(h, { c: w.hair || [0.04, 0.026, 0.017], top: 0.12, lad: 0.5 }); else if (w.hair) ponPelo(h, { c: w.hair, top: w.lad ? 2.8 : 2, lad: w.lad ? 0.3 : 0.8, atras: w.lad ? 0.8 : 0.3 });
  if (w.gorra !== undefined) ponGorra(h, w.gorra);
  return h;
}
function psBuild(w) {
  const h = psViste(w); if (!h) return null; const inn = new T.Group(), body = new T.Group(); inn.add(body); body.add(h.root); scene.add(inn);
  body.rotation.y = Math.PI / 2; if (w.sz) body.scale.set(w.sz[0], w.sz[1], w.sz[0]);
  const f = { ...w, h, a: w.h || 0, inn, body, t: Math.random() * 9, gait: 0, sp: 0, cr: 0, hop: 0, sk: 0, label: null, lt: 0, say: 6 + Math.random() * 6 }, ex = (g, c, r = 0.6) => { const m = new T.Mesh(g, MAT(c, r)); m.castShadow = true; m.visible = false; body.add(m); return m; };
  if (w.k === 'hurt') {   // la venda, el cabestrillo y las muletas, según lo que le pase
    f.band = ex(new T.CylinderGeometry(0.066, 0.058, 0.2, 14), 0xf6f5f0, 0.95); f.sling = ex(new T.CapsuleGeometry(0.062, 0.2, 5, 12), 0xe9ecee, 0.95);
    PS_MU.m ||= MAT(0xffffff, 0.5, 0.2, { vertexColors: true }); PS_MU.g ||= mergeParts([[new T.CylinderGeometry(0.012, 0.012, 1, 8), 0xb9bdc0, [0, -0.45, 0]], [new T.CylinderGeometry(0.02, 0.02, 0.05, 8), 0x1c1e20, [0, -0.96, 0]], [new T.BoxGeometry(0.03, 0.035, 0.13), 0x1c1e20, [0, 0, 0.03]], [new T.CylinderGeometry(0.014, 0.014, 0.3, 8), 0xb9bdc0, [0, 0.15, -0.03], [-0.25, 0, 0]], [new T.TorusGeometry(0.05, 0.012, 6, 14, 4.4), 0x1c1e20, [0, 0.28, -0.07], [Math.PI / 2, 0, 2.3]]]);
    f.mu = [0, 1].map(() => { const m = new T.Mesh(PS_MU.g, PS_MU.m); m.castShadow = true; m.visible = false; body.add(m); return m; }); psTrip(f, w.i); f.st = 'come'; f.n = PS_ROUTE[w.route].length - 2; [f.x, f.z] = PS_ROUTE[w.route][f.n]; f.n--;
  }
  if (w.phone) { f.tel = ex(new T.BoxGeometry(0.075, 0.15, 0.009), 0x15171a, 0.25); f.tel.visible = true; }
  if (w.k === 'wheel') {   // la silla de ruedas, en los ejes del cuerpo (mira a +Z)
    const K = 0x1c1e20, S = 0xb9bdc0, N = 0xb3202e, p = [[new T.BoxGeometry(0.44, 0.05, 0.44), K, [0, 0.47, 0.02]], [new T.BoxGeometry(0.42, 0.42, 0.04), K, [0, 0.74, -0.23], [-0.12, 0, 0]]], cy = (a, b, r, c) => { const A = V3(...a), D = V3(...b).sub(A), L = D.length(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(UP, D.clone().normalize())); p.push([new T.CylinderGeometry(r, r, L, 8), c, A.addScaledVector(D, 0.5).toArray(), [e.x, e.y, e.z]]); };
    for (const s of [-1, 1]) { cy([s * 0.22, 0.45, -0.22], [s * 0.22, 0.98, -0.3], 0.013, N); cy([s * 0.22, 0.45, -0.22], [s * 0.22, 0.45, 0.26], 0.013, N); cy([s * 0.22, 0.45, 0.26], [s * 0.17, 0.14, 0.46], 0.013, N); cy([s * 0.22, 0.98, -0.3], [s * 0.22, 0.98, -0.42], 0.018, K); p.push([new T.BoxGeometry(0.14, 0.02, 0.2), K, [s * 0.09, 0.13, 0.52]], [new T.TorusGeometry(0.065, 0.02, 8, 18), K, [s * 0.2, 0.085, 0.3], [0, Math.PI / 2, 0]]); }
    const gm = MAT(0xffffff, 0.5, 0.1, { vertexColors: true }), c = new T.Mesh(mergeParts(p), gm); c.castShadow = true; body.add(c);
    const q = [[new T.TorusGeometry(0.29, 0.018, 8, 36), K], [new T.TorusGeometry(0.255, 0.009, 6, 32), S], [new T.CylinderGeometry(0.03, 0.03, 0.09, 10), S, [0, 0, 0], [Math.PI / 2, 0, 0]]]; for (let i = 0; i < 9; i++) q.push([new T.BoxGeometry(0.57, 0.004, 0.004), S, [0, 0, 0], [0, 0, i * Math.PI / 9]]); const g = mergeParts(q);
    f.wh = [-1, 1].map(s => { const o = new T.Group(), m = new T.Mesh(g, gm); m.castShadow = true; o.rotation.y = -Math.PI / 2; o.position.set(s * 0.27, 0.31, -0.06); o.add(m); body.add(o); return m; });
    f.st = 'go'; f.R = [[-1280.6, 86], [-1281.6, 50], [-1282.4, 20], [-1283.2, -10], [-1283.4, -21.5], [-1279.4, -22.6]]; [f.x, f.z] = f.R[2]; f.n = 3; f.d = 1; f.a = -1.6; f.roll = 0;
  }
  if (w.ini) w.ini(f); return f;
}
function psTrip(f, i) { f.bad = PS_BAD[i % PS_BAD.length]; f.i = i; f.ok = false; f.band.visible = f.sling.visible = false; }
function psSay(f, txt, sec = 2.6) {   // más ancho que el del nombre, que caben frases
  if (f.label) { scene.remove(f.label); f.label.material.map.dispose(); f.label.material.dispose(); }
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 512; c.height = 64; x.font = '700 36px system-ui, sans-serif'; x.textAlign = 'center'; x.lineWidth = 7; x.strokeStyle = 'rgba(0,0,0,.65)'; x.strokeText(txt, 256, 44, 500); x.fillStyle = '#fff'; x.fillText(txt, 256, 44, 500);
  f.label = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthTest: false, transparent: true })); f.label.renderOrder = 5; scene.add(f.label); f.lt = sec;
}
const psTurn = (f, a, dt, r = 3) => { f.a += clamp(angDiff(f.a, a), -r * dt, r * dt); };
function psGo(f, p, sp, dt) {   // anda hacia un punto; si el jugador se pone delante, espera un poco y luego sigue
  const dx = p[0] - f.x, dz = p[1] - f.z, d = Math.hypot(dx, dz), px = R.x - f.x, pz = R.z - f.z, bl = Math.hypot(px, pz) < 1.5 && px * dx + pz * dz > 0; f.wt = clamp((f.wt || 0) + (bl ? dt : -dt * 0.4), 0, 4.5); if (f.wt > 4) f.by = 2; f.by = Math.max(0, (f.by || 0) - dt); const stop = bl && !f.by; if (d > 0.02) psTurn(f, Math.atan2(dz, dx), dt); f.sp = lerp(f.sp, stop ? 0 : sp, clamp(dt * 5, 0, 1));
  const s = Math.min(d, f.sp * dt); if (d > 1e-4) { f.x += dx / d * s; f.z += dz / d * s; } return d < 0.12;
}
function psStep(f, dt) {
  if (f.cola) return svCola(f, dt);   // de rescate (salvamento.js)
  if (f.step) return f.step(f, dt, Math.hypot(R.x - f.x, R.z - f.z) < 24);   // los del Puerto (socorro.js)
  f.t += dt; f.lt -= dt; f.say -= dt; const near = Math.hypot(R.x - f.x, R.z - f.z) < 24;
  if (f.k === 'nurse') {
    const P = PST.busy, tr = !!P && P.st === 'sit', go = tr ? [-1287.95, 16.4] : [-1287.7, 18.1];
    if (Math.hypot(go[0] - f.x, go[1] - f.z) > 0.12) { psGo(f, go, 1.1, dt); f.cr = lerp(f.cr, 0, clamp(dt * 6, 0, 1)); } else { f.sp = 0; psTurn(f, tr ? Math.PI : near ? Math.atan2(R.z - f.z, R.x - f.x) : -0.5, dt); f.cr = lerp(f.cr, tr ? P.bad.leg ? 0.72 : 0.14 : 0, clamp(dt * 4, 0, 1)); }
    if (tr && !f.said && near) psSay(f, ['A ver qué ha pasado', 'Siéntate, tranquilo', 'Esto no es nada'][P.i % 3]); f.said = tr; return;
  }
  if (f.k === 'wheel') {
    if (f.st === 'go') { if (psGo(f, f.R[f.n], 1.15, dt)) { f.n += f.d; if (f.n < 0 || f.n >= f.R.length) { f.st = 'rest'; f.t = 0; f.d *= -1; f.n = f.d < 0 ? f.R.length - 2 : 1; } } }
    else { f.sp = 0; psTurn(f, f.d < 0 ? -Math.PI / 2 : 1.6, dt, 1.2); if (near && f.t > 3 && !f.said) { f.said = true; psSay(f, f.d < 0 ? '¡Qué buena está el agua!' : '¡Hoy toca playa!'); } if (f.t > 16) { f.st = 'go'; f.said = false; } }
    return;
  }
  if (f.k !== 'hurt') return;
  const L = PS_ROUTE[f.route], last = L.length - 1;
  if (f.st === 'come') {
    if (f.n === 0 && PST.busy && PST.busy !== f) { f.sp = lerp(f.sp, 0, clamp(dt * 6, 0, 1)); psTurn(f, Math.PI, dt); }   // hay otro en la silla: espera su turno
    else { if (f.n === 0) PST.busy = f; if (psGo(f, L[f.n], f.bad.sp, dt)) { if (f.n > 0) f.n--; else { f.st = 'sit'; f.t = 0; f.sp = 0; } } }
    if (near && f.say < 0) { f.say = 7 + Math.random() * 5; psSay(f, f.bad.say[Math.random() * 2 | 0]); }
  } else if (f.st === 'sit') {
    psTurn(f, 0, dt, 4); if (f.t > 6) { if (f.bad.leg) f.band.visible = true; else if (f.bad.n === 'brazo') f.sling.visible = true; }
    if (f.t > 11) { f.st = 'go'; f.ok = true; f.n = 1; f.t = 0; PST.busy = null; if (near) psSay(f, '¡Gracias! ¡Como nuevo!'); }
  } else if (f.st === 'go') { if (psGo(f, L[f.n], 1.2, dt)) { if (f.n < last) f.n++; else { f.st = 'play'; f.t = 0; } } }
  else { f.sp = lerp(f.sp, 0, clamp(dt * 6, 0, 1)); psTurn(f, f.route ? 1.6 : -Math.PI / 2, dt); if (f.t > 8) { psTrip(f, f.i + 1); f.st = 'come'; f.n = last - 1; f.say = 0.5; } }
}
// ---- las posturas
const psElb = (E, S, A, s, x = 0.08, y = -0.08, z = -0.05) => { E.lerpVectors(S, A, 0.5); E.x += s * x; E.y += y; E.z += z; };
const psKnees = h => { kneeIK(J.hF, J.fF, h.thigh || 0.43, h.shin || 0.43, J.kF); kneeIK(J.hB, J.fB, h.thigh || 0.43, h.shin || 0.43, J.kB); };
function psChair(f, h, t, out = 0) {   // sentado: caderas a la altura del asiento y, si le duele una pierna, estirada
  const b = 0.005 * Math.sin(t * 1.8 + f.x); J.hF.set(0.095, 0.53, -0.04); J.hB.set(-0.095, 0.53, -0.04); J.fF.set(0.13, 0.09 + 0.16 * out, 0.42 + 0.33 * out); J.fB.set(-0.13, 0.09, 0.4); psKnees(h); J.toeF.set(0.15, 0.06 + 0.24 * out, 0.58 + 0.24 * out); J.toeB.set(-0.15, 0.06, 0.56);
  J.ch.set(0, 0.99 + b, -0.13); J.fw.set(0, 0, 1); J.sF.set(0.19, 1.03 + b, -0.12); J.sB.set(-0.19, 1.03 + b, -0.12); J.hd.set(0, 1.26 + b, -0.07); J.gF = J.gB = 0.35; for (const [A, E, S, s] of PARM) { J[A].set(s * 0.15, 0.64, 0.2); psElb(J[E], J[S], J[A], s, 0.1); }
}
function psPose(f, dt, t) {
  if (f.ride) { f.ride(f, dt, t); return; } const h = f.h, W = PSV.W; W.pu = f.pu || 0; W.sl = f.sl || 0; W.pz = f.pz || 0; f.gait += gaitRate(f.sp) * dt * (f.sp > 0.05 ? 1 : 0) * (f.k === 'hurt' && !f.ok ? 0.82 : 1); W.sp = f.sp; W.gait = f.gait; W.cr = f.cr; f.hop = 0; f.sw = 0;
  if (f.k === 'sit') {
    psChair(f, h, t);
    if (f.phone) { const q = 0.01 * Math.sin(t * 5 + f.z); J.aF.set(0.05, 0.83 + q, 0.2); J.aB.set(-0.05, 0.83, 0.2); psElb(J.eF, J.sF, J.aF, 1, 0.12); psElb(J.eB, J.sB, J.aB, -1, 0.12); J.gF = J.gB = 0.75; J.hd.z += 0.03; f.tel.position.set(0, 0.9, 0.23); f.tel.rotation.set(-0.7, 0, 0); }
    else { const n = Math.hypot(R.x - f.x, R.z - f.z) < 9, u = f.hi = lerp(f.hi || 0, n && t % 12 < 3 ? 1 : 0, clamp(dt * 5, 0, 1)); J.aB.lerp(PSV.a.set(-0.36 + 0.07 * Math.sin(t * 9), 1.48, 0.12), u); J.eB.lerp(PSV.a.set(-0.4, 1.16, 0.02), u); J.gB = lerp(0.35, 0.05, u); }   // te saluda con la mano
  } else if (f.k === 'wheel') {
    psChair(f, h, t); J.fF.set(0.09, 0.2, 0.5); J.fB.set(-0.09, 0.2, 0.5); psKnees(h); J.toeF.set(0.1, 0.17, 0.66); J.toeB.set(-0.1, 0.17, 0.66); f.roll += f.sp * dt / 0.31; for (const m of f.wh) m.rotation.z = -f.roll;
    const k = clamp(f.sp / 0.6, 0, 1), p = t * 4.2, q = Math.sin(p), up = Math.cos(p) > 0 ? 0 : 1; for (const [A, E, S, s] of PARM) { J[A].lerp(PSV.a.set(s * (0.3 + 0.03 * up), 0.6 + 0.05 * (1 - q * q) + 0.03 * up, 0.02 + 0.2 * q), k); psElb(J[E], J[S], J[A], s, 0.1, -0.02, -0.13); } J.ch.z += 0.04 * k * q; J.hd.z += 0.06 * k * q; J.gF = J.gB = 0.6;
  } else if (f.k === 'hurt' && f.st === 'sit') {
    const k = ease(clamp(f.t / 0.8, 0, 1)) * (1 - ease(clamp((f.t - 10.3) / 0.7, 0, 1))); W.sp = 0; poseWalk(W, h, 'kite', t); saveJ(); psChair(f, h, t, f.bad.leg ? 1 : 0); f.x = lerp(f.x, -1289.36, clamp(dt * 5, 0, 1));
    if (f.bad.leg) { J.aF.set(0.16, 0.7, 0.24); psElb(J.eF, J.sF, J.aF, 1); if (f.t < 5) J.hd.z += 0.03 * Math.abs(Math.sin(f.t * 5)); } else if (f.bad.n === 'brazo') psArm(f, 0); else { J.aF.set(0.14, 1.22, -0.03); psElb(J.eF, J.sF, J.aF, 1, 0.16, 0, 0.06); } mixJ(k);
  } else {
    poseWalk(W, h, 'kite', t);
    if (f.pose) f.pose(f, h, t);
    else if (f.k === 'nurse') { if (f.cr > 0.1) { const lo = f.cr > 0.4 ? 0.36 : 1.02; J.aF.set(0.12 + 0.05 * Math.sin(t * 6), lo + 0.06, 0.52); J.aB.set(-0.1, lo + 0.04 * Math.sin(t * 5), 0.5); psElb(J.eF, J.sF, J.aF, 1); psElb(J.eB, J.sB, J.aB, -1); J.gF = J.gB = 0.7; } }
    else if (!f.ok || f.bad.n === 'muletas') psLimp(f, h, t); else if (f.sling.visible) psArm(f, 0);
  }
  if (f.k === 'hurt') {
    const mu = f.bad.n === 'muletas' && f.st !== 'sit'; f.mu.forEach((m, i) => { m.visible = mu; if (mu) { m.position.copy(i ? J.aB : J.aF); m.rotation.set(f.sw, 0, (i ? -1 : 1) * 0.06); } });
    if (f.band.visible) { PSV.a.subVectors(J.kF, J.fF); f.band.position.copy(J.fF).addScaledVector(PSV.a, 0.42); f.band.quaternion.setFromUnitVectors(UP, PSV.a.normalize()); }
    if (f.sling.visible) { PSV.a.subVectors(J.eB, J.aB); f.sling.position.copy(J.aB).addScaledVector(PSV.a, 0.6); f.sling.quaternion.setFromUnitVectors(UP, PSV.a.normalize()); }
  }
  f.inn.position.set(f.x, Math.max(groundH(f.x, f.z), -1.05) + f.hop, f.z); f.inn.rotation.set(0, -f.a, 0); f.inn.updateMatrixWorld(true); poseHuman(h, J);
}
function psArm(f, w) { J.aB.set(0.07, J.ch.y + 0.04 + w, J.ch.z + 0.25); J.eB.set(-0.27, J.ch.y - 0.17, J.ch.z + 0.07); if (!f.ok) { J.aF.set(-0.05, J.ch.y - 0.05 + w, J.ch.z + 0.29); psElb(J.eF, J.sF, J.aF, 1, 0.12, -0.12, 0.02); } J.gB = 0.5; }   // un brazo doblado, y el otro lo sujeta
function psLimp(f, h, t) {
  const n = f.bad.n, p = f.gait, amp = clamp(f.sp / 0.6, 0, 1), dn = Math.max(0, Math.sin(p)) * amp, UPP = [J.ch, J.hd, J.sF, J.sB, J.aF, J.aB, J.eF, J.eB];
  if (n === 'brazo') { for (const v of UPP) v.z += 0.04; psArm(f, 0.01 * Math.sin(p * 2)); return; }
  if (n === 'golpe') { const w = Math.sin(t * 1.3) * 0.05; for (const v of UPP) v.x += w; for (const [A, E, S, s] of PARM) { J[A].set(J.hd.x + s * 0.13, J.hd.y - 0.07, J.hd.z + 0.03); psElb(J[E], J[S], J[A], s, 0.16, -0.02, 0.06); } J.gF = J.gB = 0.3; return; }
  if (n === 'muletas') {   // las dos muletas delante, el pie malo en el aire y el bueno detrás
    const q = Math.sin(p) * amp; f.sw = -0.3 * q; f.hop = 0.03 * Math.max(0, -q); J.fF.set(0.12, 0.3, -0.2); J.toeF.set(0.13, 0.17, -0.12); J.fB.set(-0.08, 0.09, 0.04 - 0.18 * q); J.toeB.set(-0.09, 0.06, J.fB.z + 0.16); psKnees(h); for (const v of UPP) v.z += 0.07; for (const [A, E, S, s] of PARM) { J[A].set(s * 0.3, 0.98, 0.2 + 0.05 * q); psElb(J[E], J[S], J[A], s, 0.06, -0.02, -0.14); } J.gF = J.gB = 1; return;
  }
  if (n === 'medusa') {   // a la pata coja, agarrándose la pierna
    const b = Math.abs(Math.sin(p)) * amp; f.hop = 0.1 * b; J.fB.set(-0.03, 0.09, 0.02); J.toeB.set(-0.03, 0.05 - 0.05 * b, 0.18); J.fF.set(0.1, 0.42, 0.12); J.toeF.set(0.11, 0.33, 0.25); psKnees(h); for (const v of UPP) { v.z += 0.09; v.y -= 0.05; } J.aF.copy(J.kF).add(PSV.a.set(0.02, -0.08, 0.07)); psElb(J.eF, J.sF, J.aF, 1, 0.1, 0, 0); J.aB.set(-0.52, 1.22 + 0.1 * Math.sin(p * 2), 0.12); psElb(J.eB, J.sB, J.aB, -1, 0.02, -0.06, -0.03); return;
  }
  // cojera: al cargar en la pierna mala se hunde y se echa a ese lado, con el paso corto y la mano en el muslo
  J.fF.z *= 0.55; J.fB.z *= 0.75; for (const v of [J.hF, J.hB]) { v.y -= 0.055 * dn + 0.02; v.x += 0.03 * dn; } for (const v of UPP) { v.y -= 0.07 * dn + 0.03; v.x += 0.085 * dn; v.z += 0.05; } J.hd.x += 0.03 * dn; psKnees(h); J.toeF.z = J.fF.z + 0.15; J.toeB.z = J.fB.z + 0.16; J.aF.copy(J.kF).lerp(J.hF, 0.45).add(PSV.a.set(0.05, 0.05, 0.09)); psElb(J.eF, J.sF, J.aF, 1, 0.12, 0, -0.08); J.gF = 0.2;
}
function updatePuesto(dt, t) {
  psGroup(PST, PS_WHO, -1286, 0, IS_MOBILE ? 8 : 9, dt, t); psGroup(SOC, SOC_WHO, SOC.x, SOC.z - 20, IS_MOBILE ? 5 : 6, dt, t);
  const d = Math.hypot(camera.position.x - SOC.x, camera.position.z - SOC.z); SOC.g.visible = d < 900; updateSalvamento(dt, t);
}
function psGroup(G, who, cx, cz, n, dt, t) {
  const d = Math.hypot(camera.position.x - cx, camera.position.z - cz); if (!G.figs) { if (d > 260 || !(RIDERS.kai || RIDERS.leo)) return; G.figs = []; G.todo = who.slice(0, n); }
  if (G.todo.length && d < 260 && --G.wait < 0) { G.wait = 14; const f = psBuild(G.todo.shift()); if (f) G.figs.push(f); }
  for (const f of G.figs) {
    const q = Math.hypot(camera.position.x - f.x, camera.position.z - f.z), on = q < (f.cola ? 330 : 200) && !f.oculto; f.inn.visible = on; if (d < 320 && !PEL.ps(f, dt)) psStep(f, dt); if (f.label) f.label.visible = on && f.lt > 0; if (!on) continue;
    f.sk++; if (q > 70 && f.sk % 3 && !f.cola) { f.inn.position.x = f.x; f.inn.position.z = f.z; } else psPose(f, q > 70 ? dt * 3 : dt, t);   // de lejos, la postura se calcula menos veces
    if (f.label && f.label.visible) { const s = clamp(q / 9, 0.75, 2.4); f.label.position.set(f.x, f.inn.position.y + (f.k === 'hurt' && f.st !== 'sit' || f.k === 'nurse' || f.alto ? 2.1 : 1.65), f.z); f.label.scale.set(3.6 * s, 0.45 * s, 1); }
  }
}
// ---- no se atraviesa a la gente
const psSolid = (x, z) => [PST, SOC].some(G => !!G.figs && G.figs.some(f => f.inn.visible && Math.hypot(f.x - x, f.z - z) < 0.42 && Math.hypot(f.x - R.x, f.z - R.z) > Math.hypot(f.x - x, f.z - z)));
