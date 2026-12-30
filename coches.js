'use strict';
// =====================================================================================
//  LOS COCHES Y LAS MOTOS DE LA CALLE: utilitario de rally de los 80, furgoneta de reparto, compacto deportivo, furgoneta
//  familiar, moto, ciclomotor de pedales, minimoto y patinete. Hechos aquí, sin marcas ni logotipos.
//  Ejes: +X = hacia delante, +Z = su derecha, y = 0 en el suelo. Cada modelo se calcula una vez y se repite cambiando el color.
//  K.bike: dos ruedas (se tumba en las curvas) · K.quad: postura de quien lo monta (jeep.js, poseSeat)
// =====================================================================================
const COCHES = (() => {
  const NEG = 0x17191b, GOMA = 0x1b1c1e, GRIS = 0x2c2f33, ACE = 0xb9bec2, BLA = 0xf3f4f2;
  const rb = (w, h, d, r = 0.03) => { const s = new T.Shape(), a = w / 2 - r, b = h / 2 - r; s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 2 }); g.translate(0, 0, -d / 2 + r); return g; };
  const ex = (s, W, r = 0.05) => { const g = new T.ExtrudeGeometry(s, { depth: W - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.6, bevelSegments: 3, curveSegments: 12 }); g.translate(0, 0, -W / 2 + r); return g; };
  const poli = (P, W, r) => ex(new T.Shape(P.map(p => new T.Vector2(...p))), W, r);
  const bar = (a, b, r, c, n = 8) => { const A = V3(...a), B = V3(...b), d = B.clone().sub(A), L = d.length(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(UP, d.normalize())); return [new T.CylinderGeometry(r, r, L, n), c, A.add(B).multiplyScalar(0.5).toArray(), [e.x, e.y, e.z]]; };
  const cil = (r, l, n = 18) => new T.CylinderGeometry(r, r, l, n), MZ = [Math.PI / 2, 0, 0], MX = [0, 0, Math.PI / 2];
  const cara = (...p) => { const g = new T.BufferGeometry(), v = []; for (const i of [0, 1, 2, 0, 2, 3]) v.push(...p[i]); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; };
  const mB = MAT(0xffffff, 0.72, 0.05, { vertexColors: true }), mS = MAT(0xffffff, 0.2, 0.3, { vertexColors: true }), mG = MAT(0x26343b, 0.05, 0.2, { transparent: true, opacity: 0.42, side: T.DoubleSide, depthWrite: false }), PM = new Map();
  const pint = c => { if (!PM.has(c)) PM.set(c, new T.MeshPhysicalMaterial({ color: c, vertexColors: true, roughness: 0.4, metalness: 0.08, clearcoat: 0.8, clearcoatRoughness: 0.12, side: T.DoubleSide })); return PM.get(c); };
  const dec = (w, h, f) => MAT(0xffffff, 0.5, 0, { map: canvasTex(w, h, (c, a, b) => { c.clearRect(0, 0, a, b); c.textAlign = 'center'; c.textBaseline = 'middle'; f(c, a, b); }), transparent: true, polygonOffset: true, polygonOffsetFactor: -3 });
  // ---- ruedas de coche: neumático y llanta (estrella de radios, chapa con agujeros o tapacubos)
  const rueda = (r, w, tipo, col) => {
    const q = r * 0.66, P = [[(() => { const g = new T.LatheGeometry([[q, -w / 2], [r * 0.93, -w / 2], [r, -w * 0.36], [r, w * 0.36], [r * 0.93, w / 2], [q, w / 2]].map(p => new T.Vector2(...p)), 28); g.rotateX(Math.PI / 2); return g; })(), GOMA]];
    for (const s of [-1, 1]) {
      P.push([new T.TorusGeometry(q, r * 0.05, 6, 26), col, [0, 0, s * w * 0.42]], [cil(q, 0.02, 24), tipo === 'chapa' ? col : 0x3a3d41, [0, 0, s * w * (tipo === 'chapa' ? 0.32 : 0.14)], MZ], [cil(r * 0.17, 0.05, 12), tipo === 'chapa' ? 0xc9cdd0 : col, [0, 0, s * w * 0.36], MZ]);
      const n = tipo === 'chapa' ? 10 : tipo === 'rally' ? 15 : 5; for (let i = 0; i < n; i++) { const a = i / n * TAU; P.push(tipo === 'chapa' ? [cil(r * 0.06, 0.012, 8), 0x202225, [Math.cos(a) * q * 0.7, Math.sin(a) * q * 0.7, s * (w * 0.32 + 0.011)], MZ] : [new T.BoxGeometry(q * 0.86, tipo === 'rally' ? r * 0.06 : r * 0.24, 0.022), col, [Math.cos(a) * q * 0.53, Math.sin(a) * q * 0.53, s * w * 0.34], [0, 0, a]]); }
    } return mergeParts(P);
  };
  const silueta = (xr, xf, yb, ys, r, ejes, ar = 0.065) => { const s = new T.Shape(), q = r + ar, a0 = Math.asin((yb - r) / q); s.moveTo(xr, yb); for (const x of ejes) { s.lineTo(x - q * Math.cos(a0), yb); s.absarc(x, r, q, Math.PI - a0, a0, true); } s.lineTo(xf, yb); s.lineTo(xf, ys); s.lineTo(xr, ys); s.closePath(); return s; };
  const asiento = (P, x, y, s) => P.push([rb(0.46, 0.14, 0.46, 0.05), GRIS, [x, y + 0.4, s * 0.35]], [rb(0.12, 0.56, 0.45, 0.05), GRIS, [x - 0.27, y + 0.7, s * 0.35], [0, 0, 0.18]], [rb(0.09, 0.15, 0.25, 0.035), GRIS, [x - 0.36, y + 1.07, s * 0.35]]);

  // =====================================================================================
  //  COCHES
  //  e = { l: [cola, morro], w, yb, ys (cintura de abajo), cap: contorno de arriba del capó a la cola, r, ax: [atrás, delante],
  //        cab: [parabrisas abajo, arriba, luneta arriba, abajo], h: [cintura, techo], wt: media anchura del techo, mon: montantes, sx, sy: asiento, abajo: color de la mitad de abajo }
  // =====================================================================================
  function coche(e) {
    const P = [], N = [], S = [], G = [], W = e.w, hw = W / 2, [xr, xf] = e.l, [A, B, C, D] = e.cab, [yc, yt] = e.h, wb = hw - 0.05, wt = e.wt, LOW = e.abajo ?? 0xffffff;
    P.push([ex(silueta(xr, xf, e.yb, e.ys, e.r, e.ax), W), LOW], [poli([[xr, e.ys], [xf - 0.01, e.ys], ...e.cap], W - 0.02, 0.06), 0xffffff]);
    N.push([rb(D - A < 0 ? A - D - 0.06 : 0.1, 0.03, W - 0.22, 0.01), 0x26282b, [(A + D) / 2, yc + 0.012, 0]]);   // el habitáculo por dentro
    // techo, montantes y cristales
    P.push([rb(B - C + 0.12, 0.06, wt * 2 + 0.03, 0.026), 0xffffff, [(B + C) / 2, yt - 0.02, 0]]);
    for (const s of [-1, 1]) {
      P.push(bar([A, yc, s * wb], [B, yt - 0.03, s * wt], 0.03, 0xffffff), bar([D, yc, s * wb], [C, yt - 0.03, s * wt], e.gor || 0.045, 0xffffff)); for (const m of e.mon) P.push(bar([m, yc, s * wb], [m - 0.04, yt - 0.03, s * wt], 0.032, 0xffffff)); if (!e.caja) G.push([cara([A, yc, s * wb], [B, yt - 0.03, s * wt], [C, yt - 0.03, s * wt], [D, yc, s * wb]), 0xffffff]); else G.push([cara([A, yc, s * wb], [B, yt - 0.03, s * wt], [e.mon[0], yt - 0.03, s * wt], [e.mon[0], yc, s * wb]), 0xffffff]);
      N.push(bar([A - 0.04, yc + 0.02, s * (wb + 0.012)], [D + 0.03, yc + 0.02, s * (wb + 0.012)], 0.014, NEG));   // junquillo
      N.push([rb(0.13, 0.11, 0.17, 0.03), e.retro ?? NEG, [A - 0.12, yc + 0.1, s * (hw + 0.07)]]);   // retrovisores
      N.push([rb(0.15, 0.03, 0.02, 0.008), NEG, [e.man ?? -0.35, yc - 0.12, s * (hw + 0.004)]], [rb(0.012, e.ys > 0.6 ? 0.5 : 0.4, 0.012, 0.004), 0x33363a, [(e.mon[0] ?? 0) - 0.02, yc - 0.27, s * (hw - 0.002)]], [rb(0.012, 0.5, 0.012, 0.004), 0x33363a, [A - 0.18, yc - 0.27, s * (hw - 0.002)]]);   // tirador y rendijas de la puerta
      asiento(N, e.sx, e.sy, s);
      S.push([rb(0.05, e.fa[1], e.fa[2], 0.014), e.fa[3] ?? 0xf5f3e6, [xf + 0.005, e.fa[0], s * (hw - e.fa[2] / 2 - 0.09)]], [rb(0.045, e.fa[1] * 0.8, 0.07, 0.012), 0xf0921e, [xf - 0.01, e.fa[0], s * (hw - 0.05)]], [rb(0.045, e.pi[1], e.pi[2], 0.014), 0xb31714, [xr - 0.022, e.pi[0], s * (hw - e.pi[2] / 2 - 0.05)]], [rb(0.047, e.pi[1] * 0.28, e.pi[2] * 0.9, 0.01), 0xf0921e, [xr - 0.025, e.pi[0] + e.pi[1] * 0.3, s * (hw - e.pi[2] / 2 - 0.05)]]);
    }
    G.push([cara([A, yc, -wb], [A, yc, wb], [B, yt - 0.03, wt], [B, yt - 0.03, -wt]), 0xffffff]); if (!e.caja) G.push([cara([D, yc, -wb], [D, yc, wb], [C, yt - 0.03, wt], [C, yt - 0.03, -wt]), 0xffffff]);
    // parachoques, rejilla, matrículas en blanco, salpicadero, volante, limpias y bajos
    N.push([rb(0.17, 0.19, W + 0.02, 0.05), e.pc ?? NEG, [xf + 0.04, e.yb + 0.17, 0]], [rb(0.17, 0.19, W + 0.02, 0.05), e.pc ?? NEG, [xr - 0.05, e.yb + 0.19, 0]], [rb(0.03, e.fa[1] * 0.9, W - 2 * e.fa[2] - 0.24, 0.01), NEG, [xf + 0.012, e.fa[0], 0]], [rb(0.24, 0.2, W - 0.26, 0.06), GRIS, [A - 0.16, yc + 0.04, 0]], [rb(xf - xr - 0.5, 0.12, W - 0.4, 0.03), 0x101113, [(xf + xr) / 2, e.yb + 0.03, 0]]);
    S.push([rb(0.012, 0.11, 0.5, 0.004), BLA, [xf + 0.13, e.yb + 0.17, 0]], [rb(0.012, 0.11, 0.5, 0.004), BLA, [xr - 0.142, e.yb + 0.21 + (e.ma || 0), 0]], [cil(0.024, 0.2, 10), ACE, [xr - 0.06, e.yb + 0.02, 0.45], MX]);
    { const g = new T.TorusGeometry(0.175, 0.016, 8, 24), x = e.sx + 0.42, y = e.sy + 0.78; N.push([g, NEG, [x, y, -0.35], [0, Math.PI / 2, 0]], [new T.BoxGeometry(0.02, 0.03, 0.32), NEG, [x, y, -0.35]], bar([x, y, -0.35], [x + 0.25, y - 0.08, -0.35], 0.02, NEG)); }
    for (const z of [-0.3, 0.18]) { const k = 0.5; N.push(bar([A + 0.02, yc + 0.02, z], [lerp(A, B, k) + 0.02, lerp(yc, yt, k), z + 0.3], 0.008, NEG)); }
    if (e.mas) e.mas(P, N, S, G);
    return { P: mergeParts(P), N: mergeParts(N), S: mergeParts(S), G: mergeParts(G), R: rueda(e.r, e.rw || 0.18, e.ll || 'chapa', e.lc ?? 0xb7bbbe), e };
  }
  const arco = (cx, cy, r0, r1, a0, a1, w, z, c) => { const s = new T.Shape(); s.absarc(0, 0, r1, a0, a1, false); s.absarc(0, 0, r0, a1, a0, true); return [ex(s, w, 0.03), c, [cx, cy, z]]; };
  const AMA = 0xf4c20d;
  const MOD = {
    cinco: () => coche({ l: [-1.72, 1.78], w: 1.62, yb: 0.2, ys: 0.68, r: 0.29, rw: 0.24, ax: [-1.18, 1.2], cap: [[1.72, 0.74], [0.72, 0.9], [-1.64, 0.92], [-1.74, 0.8]], cab: [0.72, 0.2, -1.32, -1.66], h: [0.9, 1.36], wt: 0.6, mon: [-0.42], gor: 0.075, sx: -0.22, sy: -0.13, fa: [0.62, 0.17, 0.27, 0xffe9a0], pi: [0.74, 0.26, 0.15], pc: 0xe4e6e6, retro: NEG, ll: 'rally', lc: 0xf4f4f1, abajo: AMA, mas: (P, N, S) => {
      for (const s of [-1, 1]) { P.push(arco(-1.18, 0.29, 0.36, 0.54, -0.1, Math.PI + 0.1, 0.17, s * 0.8, AMA), arco(1.2, 0.29, 0.36, 0.46, -0.1, Math.PI + 0.1, 0.13, s * 0.79, AMA)); for (let i = 0; i < 5; i++) N.push([rb(0.13, 0.025, 0.03, 0.008), NEG, [-0.66, 0.5 + i * 0.055, s * 0.815]]); N.push([rb(1.5, 0.035, 0.012, 0.004), NEG, [0.16, 0.7, s * 0.816]]);
        S.push([cil(0.085, 0.07, 18), 0xfff6d8, [1.92, 0.5, s * 0.24], MX], [new T.TorusGeometry(0.088, 0.012, 6, 20), 0x202225, [1.955, 0.5, s * 0.24], [0, Math.PI / 2, 0]]); }
      N.push([rb(0.26, 0.05, 1.5, 0.02), 0xd9dbdb, [1.8, 0.2, 0]]); P.push([rb(0.3, 0.035, 1.26, 0.014), 0xffffff, [-1.4, 1.38, 0], [0, 0, 0.1]]); N.push([rb(0.62, 0.012, 0.42, 0.004), AMA, [1.2, 0.845, 0], [0, 0, -0.16]], [rb(0.3, 0.02, 0.28, 0.006), NEG, [1.24, 0.848, 0], [0, 0, -0.16]]); } }),
    cincoB: () => coche({ l: [-1.72, 1.78], w: 1.54, yb: 0.2, ys: 0.68, r: 0.29, rw: 0.17, ax: [-1.18, 1.2], cap: [[1.72, 0.74], [0.72, 0.9], [-1.64, 0.92], [-1.74, 0.8]], cab: [0.72, 0.2, -1.32, -1.66], h: [0.9, 1.36], wt: 0.6, mon: [-0.42], gor: 0.075, sx: -0.22, sy: -0.13, fa: [0.62, 0.17, 0.27, 0xffe9a0], pi: [0.74, 0.26, 0.15], pc: 0x3a3d41, retro: NEG, ll: 'chapa', lc: 0xc3c7ca, mas: (P, N) => { for (const s of [-1, 1]) N.push([rb(2.2, 0.07, 0.02, 0.008), NEG, [0, 0.5, s * 0.772]]); } }),
    quince: () => coche({ l: [-1.95, 1.98], w: 1.58, yb: 0.26, ys: 0.74, r: 0.29, rw: 0.16, ax: [-1.28, 1.24], cap: [[1.94, 0.84], [0.98, 1.0], [-1.95, 1.0]], cab: [0.98, 0.5, -0.02, -0.06], h: [1.0, 1.52], wt: 0.62, mon: [-0.02], sx: 0.12, sy: 0, fa: [0.72, 0.17, 0.27], pi: [0.92, 0.26, 0.09], caja: 1, ma: 0.24, man: 0.1, mas: (P, N, S) => {
      P.push([rb(1.92, 0.88, 1.56, 0.06), 0xffffff, [-1.0, 1.36, 0]], [rb(0.3, 0.2, 1.4, 0.07), 0xffffff, [0.02, 1.68, 0], [0, 0, -0.35]]); for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) N.push([rb(1.62, 0.014, 0.014, 0.004), 0xc6c8c6, [-1.0, 1.12 + i * 0.13, s * 0.782]]); N.push([rb(3.0, 0.07, 0.02, 0.008), NEG, [-0.1, 0.62, s * 0.79]], [rb(0.012, 0.42, 0.5, 0.004), 0x1c262c, [-1.968, 1.45, s * 0.36]], [rb(0.014, 0.1, 0.03, 0.004), NEG, [-1.97, 1.02, s * 0.08]]); } N.push([rb(0.014, 1.0, 0.016, 0.004), 0x33363a, [-1.968, 1.25, 0]]); } }),
    escolta: () => coche({ l: [-1.96, 2.02], w: 1.66, yb: 0.22, ys: 0.7, r: 0.3, rw: 0.2, ax: [-1.24, 1.26], cap: [[1.96, 0.76], [0.86, 0.92], [-1.8, 0.94], [-1.98, 0.86]], cab: [0.86, 0.26, -1.12, -1.7], h: [0.93, 1.38], wt: 0.58, mon: [-0.44], gor: 0.085, sx: -0.2, sy: -0.11, fa: [0.66, 0.15, 0.36], pi: [0.78, 0.17, 0.32], pc: 0xf0f0ee, ll: 'estrella', lc: 0xdadddf, mas: (P, N, S) => {
      N.push([rb(0.3, 0.05, 1.46, 0.02), NEG, [-1.86, 1.06, 0], [0, 0, -0.12]]); for (const s of [-1, 1]) { N.push([rb(0.08, 0.13, 0.05, 0.01), NEG, [-1.84, 0.98, s * 0.6]], [rb(2.4, 0.05, 0.016, 0.006), 0x9c1f1f, [0, 0.47, s * 0.834]]); S.push([cil(0.07, 0.04, 16), 0xfff6d8, [2.12, 0.33, s * 0.5], MX]); } } }),
    berli: () => coche({ l: [-2.0, 2.06], w: 1.72, yb: 0.26, ys: 0.76, r: 0.31, rw: 0.18, ax: [-1.3, 1.36], cap: [[2.02, 0.84], [1.72, 1.0], [1.12, 1.1], [-2.0, 1.1]], cab: [1.12, 0.42, -1.76, -1.98], h: [1.1, 1.76], wt: 0.68, mon: [0.02, -0.98], gor: 0.09, sx: 0.05, sy: 0.1, fa: [0.8, 0.22, 0.32], pi: [1.02, 0.42, 0.11], ma: 0.2, man: 0.16, lc: 0xc3c7ca, mas: (P, N) => { for (const s of [-1, 1]) { N.push([rb(2.4, 0.12, 0.03, 0.012), NEG, [0, 0.62, s * 0.862]], [rb(1.7, 0.035, 0.03, 0.012), NEG, [-0.7, 1.8, s * 0.56]], [rb(1.1, 0.02, 0.014, 0.004), 0x33363a, [-1.3, 0.98, s * 0.862]]); } } }),
  };
  // berlina deportiva de los 80, de tres cuerpos y tracción trasera: cuatro faros redondos y alerón pequeño
  MOD.trasera = () => coche({ l: [-2.14, 2.12], w: 1.68, yb: 0.2, ys: 0.68, r: 0.31, rw: 0.24, ax: [-1.26, 1.32], cap: [[2.08, 0.76], [0.7, 0.92], [-1.24, 0.94], [-2.1, 0.93], [-2.16, 0.8]], cab: [0.7, 0.16, -0.82, -1.3], h: [0.93, 1.37], wt: 0.58, mon: [-0.36], gor: 0.06, sx: -0.16, sy: -0.11, fa: [0.64, 0.17, 0.42, 0x1b1d20], pi: [0.77, 0.17, 0.42], pc: 0x24272a, ll: 'estrella', lc: 0xd6d9dc, mas: (P, N, S) => {
    P.push([rb(0.2, 0.035, 1.42, 0.014), 0xffffff, [-2.04, 1.01, 0], [0, 0, -0.1]], [rb(0.22, 0.07, 1.6, 0.03), 0xffffff, [2.08, 0.22, 0]]); N.push([rb(0.06, 0.05, 1.3, 0.01), NEG, [-2.03, 0.965, 0]]);
    for (const s of [-1, 1]) { P.push([rb(2.0, 0.1, 0.06, 0.02), 0xffffff, [0.03, 0.24, s * 0.83]], arco(-1.26, 0.31, 0.38, 0.45, -0.1, Math.PI + 0.1, 0.09, s * 0.81, 0xffffff), arco(1.32, 0.31, 0.38, 0.45, -0.1, Math.PI + 0.1, 0.09, s * 0.81, 0xffffff)); N.push([rb(3.6, 0.035, 0.014, 0.004), NEG, [0, 0.6, s * 0.842]]); for (const z of [0.4, 0.58]) S.push([cil(0.072, 0.03, 18), 0xfff6d8, [2.155, 0.64, s * z], MX], [new T.TorusGeometry(0.074, 0.009, 6, 20), ACE, [2.168, 0.64, s * z], [0, Math.PI / 2, 0]]); }
  } });
  // los dos de la policía (control.js): un utilitario alto de morro corto y un todoterreno, con bajos de plástico negro
  const bajos = (e, P, N, alto) => { for (const s of [-1, 1]) { const z = s * (e.w / 2 - 0.02); for (const x of e.ax) N.push(arco(x, e.r, e.r + 0.055, e.r + 0.125, -0.12, Math.PI + 0.12, 0.09, z, NEG)); N.push([rb(e.ax[1] - e.ax[0] - 2 * e.r - 0.16, 0.13, 0.06, 0.02), NEG, [(e.ax[0] + e.ax[1]) / 2, e.yb + 0.06, z]]); if (alto) { N.push(bar([0.2, e.h[1] + 0.07, s * (e.wt - 0.06)], [-1.6, e.h[1] + 0.07, s * (e.wt - 0.06)], 0.022, NEG)); for (const x of [0.2, -0.7, -1.6]) N.push(bar([x, e.h[1] + 0.07, s * (e.wt - 0.06)], [x, e.h[1], s * (e.wt - 0.06)], 0.018, NEG)); } } };
  const PAT = { l: [-1.98, 2.08], w: 1.76, yb: 0.28, ys: 0.78, r: 0.33, rw: 0.2, ax: [-1.24, 1.3], cap: [[2.05, 0.84], [1.84, 1.0], [1.02, 1.12], [-1.86, 1.14], [-2.0, 1.02]], cab: [1.02, 0.3, -1.42, -1.84], h: [1.13, 1.62], wt: 0.63, mon: [-0.08, -0.98], gor: 0.085, sx: -0.06, sy: 0.05, fa: [0.86, 0.11, 0.42], pi: [0.96, 0.15, 0.36], ma: 0.2, man: -0.02, ll: 'estrella', lc: 0x9ea3a8 };
  const TOD = { l: [-2.1, 2.14], w: 1.82, yb: 0.32, ys: 0.84, r: 0.36, rw: 0.22, ax: [-1.3, 1.36], cap: [[2.12, 0.94], [1.96, 1.08], [1.04, 1.18], [-2.04, 1.2], [-2.12, 1.08]], cab: [1.04, 0.42, -1.72, -2.02], h: [1.19, 1.73], wt: 0.68, mon: [0, -0.94], gor: 0.08, sx: 0, sy: 0.12, fa: [0.94, 0.17, 0.34], pi: [1.02, 0.26, 0.2], ma: 0.22, man: 0.06, ll: 'estrella', lc: 0x5c6166 };
  MOD.patrulla = () => coche({ ...PAT, mas: (P, N) => bajos(PAT, P, N, 0) }); MOD.todo = () => coche({ ...TOD, mas: (P, N, S) => { bajos(TOD, P, N, 1); for (const s of [-1, 1]) N.push([rb(0.05, 0.03, 0.5, 0.01), NEG, [2.13, 0.99, s * 0.24]]); } });
  // quien va dentro (de lejos y tras el cristal basta con esto): se quita cuando lo conduces tú
  const DRV = [[0xc98f68, 0x2a1c14, 0x3a5f8a], [0xdcae8a, 0x8a5a2c, 0xb04a3a], [0x8a5a3c, 0x15100d, 0xe6e3d8], [0xc08a62, 0xb9b4ae, 0x4f6b4a]].map(([p, h, r]) => mergeParts([[new T.CapsuleGeometry(0.17, 0.3, 4, 10), r, [-0.05, 0.72, 0], [0, 0, 0.12], [0.75, 1, 1.12]], [cil(0.05, 0.1, 8), p, [-0.06, 1.05, 0]], [new T.SphereGeometry(0.105, 14, 10), p, [-0.03, 1.19, 0], [0, 0, 0], [1, 1.14, 0.9]], [new T.SphereGeometry(0.115, 14, 8, 0, TAU, 0, 1.75), h, [-0.05, 1.215, 0], [0, 0, 0.22], [1, 1.02, 0.95]], ...[-1, 1].flatMap(s => [bar([-0.05, 0.92, s * 0.2], [0.14, 0.72, s * 0.25], 0.048, r), bar([0.14, 0.72, s * 0.25], [0.38, 0.84, s * 0.13], 0.036, p)])]));
  const HECHO = {}, mod = n => HECHO[n] ||= MOD[n]();
  const D9 = dec(256, 300, (c, w, h) => { c.fillStyle = '#f7f7f4'; c.fillRect(8, 8, w - 16, h - 16); c.strokeStyle = '#15171a'; c.lineWidth = 8; c.strokeRect(12, 12, w - 24, h - 24); c.fillStyle = '#15171a'; c.font = '900 230px Arial'; c.fillText('9', w / 2, h / 2 + 12); });
  function haz(n, col, quien = 0) {
    const M = mod(n), e = M.e, g = new T.Group(), P = new T.Mesh(M.P, pint(col)), N = new T.Mesh(M.N, mB), S = new T.Mesh(M.S, mS), G = new T.Mesh(M.G, mG); for (const o of [P, N]) o.castShadow = o.receiveShadow = true; g.add(P, N, S, G);
    const wheels = [[e.ax[1], -1], [e.ax[1], 1], [e.ax[0], -1], [e.ax[0], 1]].map(([x, s]) => { const p = new T.Group(), m = new T.Mesh(M.R, mB); p.position.set(x, e.r, s * (e.w / 2 - (e.rw || 0.18) / 2 - (n === 'cinco' ? -0.03 : 0.015))); m.castShadow = true; p.add(m); g.add(p); return p; });
    const drv = new T.Mesh(DRV[quien % DRV.length], mB); drv.position.set(e.sx, e.sy, -0.35); g.add(drv);
    if (n === 'cinco') for (const s of [-1, 1]) { const d = new T.Mesh(new T.PlaneGeometry(0.4, 0.47), D9); d.position.set(0.16, 0.6, s * 0.8175); if (s < 0) d.rotation.y = Math.PI; g.add(d); }
    scene.add(g); return { g, wheels, drv, e, dress(st, spin) { wheels.forEach((w, i) => { w.rotation.y = i < 2 ? -st : 0; w.children[0].rotation.z = -spin; }); } };
  }
  const KC = (n, nom, vm, eng, ac, art = 'EL') => { const e = ({ cincoB: { l: 1.86, w: 0.78, ax: 1.19, tk: 0.68, r: 0.29, s: [-0.22, -0.13] }, cinco: { l: 1.86, w: 0.82, ax: 1.19, tk: 0.7, r: 0.29, s: [-0.22, -0.13] }, quince: { l: 2.04, w: 0.8, ax: 1.26, tk: 0.68, r: 0.29, s: [0.12, 0] }, escolta: { l: 2.08, w: 0.84, ax: 1.25, tk: 0.7, r: 0.3, s: [-0.2, -0.11] }, trasera: { l: 2.2, w: 0.86, ax: 1.29, tk: 0.72, r: 0.31, s: [-0.16, -0.11] }, berli: { l: 2.12, w: 0.87, ax: 1.33, tk: 0.72, r: 0.31, s: [0.05, 0.1] } })[n]; return { n: nom, art, l: e.l, w: e.w, ax: e.ax, tk: e.tk, r: e.r, seat: [e.s[0], e.s[1], -0.35], door: [e.s[0], e.w + 0.5], vm, eng, ac, pl: n === 'quince' ? 1 : 3 }; };

  // =====================================================================================
  //  DOS RUEDAS
  // =====================================================================================
  const rmoto = (r, w, col, radios) => { const P = [[(() => { const g = new T.TorusGeometry(r - w / 2, w / 2, 10, 30); g.scale(1, 1, 1); return g; })(), GOMA], [new T.TorusGeometry(r - w * 0.95, w * 0.16, 6, 26), col], [cil(r * 0.16, w * 1.3, 12), ACE, [0, 0, 0], MZ]]; if (radios) for (let i = 0; i < radios; i++) { const a = i / radios * TAU; P.push([new T.BoxGeometry(r - w, radios > 8 ? 0.006 : r * 0.13, radios > 8 ? 0.006 : w * 0.4), radios > 8 ? ACE : col, [Math.cos(a) * (r - w) / 2, Math.sin(a) * (r - w) / 2, 0], [0, 0, a]]); } else P.push([cil(r - w * 0.9, w * 0.5, 22), col, [0, 0, 0], MZ]); return mergeParts(P); };
  const DOS = {
    // moto de calle: depósito, asiento corrido, motor a la vista, escape y faro redondo
    moto: { r: 0.31, ax: [-0.72, 0.74], ej: [0.52, 0.86, 0.34], ru: () => rmoto(0.31, 0.13, 0x2a2d30, 5), P: () => [[poli([[-0.02, 0.8], [0.06, 0.98], [0.34, 1.02], [0.5, 0.9], [0.46, 0.78], [0.1, 0.74]], 0.3, 0.07), 0xffffff], [poli([[-0.95, 0.9], [-0.5, 0.8], [-0.2, 0.74], [-0.26, 0.68], [-0.6, 0.72], [-0.92, 0.84]], 0.2, 0.04), 0xffffff]],
      N: () => [[poli([[-0.84, 0.9], [-0.42, 0.84], [-0.02, 0.84], [0.02, 0.78], [-0.4, 0.74], [-0.84, 0.82]], 0.26, 0.05), NEG], [rb(0.42, 0.34, 0.3, 0.05), 0x3a3d41, [0.08, 0.46, 0]], [rb(0.2, 0.3, 0.24, 0.03), 0x8b9094, [0.24, 0.62, 0], [0, 0, -0.35]], bar([0.5, 0.86, 0], [-0.1, 0.36, 0], 0.03, NEG), bar([-0.1, 0.4, 0.09], [-0.72, 0.31, 0.11], 0.028, 0x8b9094), bar([-0.1, 0.4, -0.09], [-0.72, 0.31, -0.11], 0.028, 0x8b9094), bar([-0.3, 0.74, 0.1], [-0.6, 0.36, 0.12], 0.022, 0xd8a31c), bar([0.3, 0.42, 0.12], [-0.2, 0.26, 0.15], 0.024, ACE), bar([-0.2, 0.27, 0.16], [-0.86, 0.44, 0.19], 0.05, ACE), ...[-1, 1].map(s => bar([-0.08, 0.36, s * 0.13], [-0.08, 0.35, s * 0.26], 0.012, ACE)), [rb(0.03, 0.08, 0.16, 0.01), 0xb31714, [-0.98, 0.86, 0]], [rb(0.012, 0.14, 0.2, 0.004), BLA, [-1.0, 0.66, 0], [0, 0, 0.3]]],
      F: f => [...[-1, 1].flatMap(s => [bar([0.02, 0.1, s * 0.085], [0.24, -0.55, s * 0.085], 0.024, ACE), bar([-0.02, 0.14, s * 0.02], [-0.1, 0.17, s * 0.34], 0.012, NEG), bar([-0.085, 0.168, s * 0.27], [-0.105, 0.172, s * 0.38], 0.018, GRIS), bar([-0.03, 0.15, s * 0.18], [0.0, 0.34, s * 0.26], 0.006, NEG), [rb(0.02, 0.07, 0.11, 0.01), NEG, [0, 0.36, s * 0.28]]]), [new T.SphereGeometry(0.095, 16, 12), NEG, [0.13, 0.02, 0]], [cil(0.082, 0.03, 18), 0xfff6d8, [0.215, 0.02, 0], MX], arcoN(0.22, -0.55, 0.33, 0.35, 0.7, 2.6, 0.11, GRIS)] },
    // ciclomotor: cuadro de una pieza, motor bajo el asiento, pedales, portabultos y faro cuadrado
    vesp: { r: 0.29, ax: [-0.56, 0.6], ej: [0.43, 0.78, 0.32], ru: () => rmoto(0.29, 0.065, 0xc9cdd0, 18), P: () => [[poli([[-0.62, 0.62], [-0.2, 0.66], [0.02, 0.5], [0.24, 0.42], [0.4, 0.74], [0.46, 0.73], [0.3, 0.34], [0.0, 0.32], [-0.2, 0.34], [-0.44, 0.44]], 0.12, 0.03), 0xffffff], [poli([[-0.42, 0.44], [-0.12, 0.5], [0.06, 0.38], [0.0, 0.24], [-0.28, 0.22], [-0.44, 0.32]], 0.2, 0.05), 0xffffff], [rb(0.3, 0.03, 0.09, 0.01), 0xffffff, [-0.58, 0.61, 0]]],
      N: () => [[poli([[-0.5, 0.74], [-0.38, 0.81], [-0.12, 0.79], [-0.08, 0.74], [-0.42, 0.7]], 0.22, 0.05), NEG], bar([-0.26, 0.5, 0], [-0.28, 0.74, 0], 0.016, ACE), [cil(0.09, 0.05, 16), 0x55595d, [-0.12, 0.31, 0.1], MZ], ...[-1, 1].flatMap(s => [bar([-0.08, 0.3, 0], [-0.08 + s * 0.13, 0.27, s * 0.13], 0.01, ACE), [rb(0.1, 0.03, 0.09, 0.01), NEG, [-0.08 + s * 0.13, 0.27, s * 0.18]], bar([-0.44, 0.62, s * 0.08], [-0.86, 0.68, s * 0.08], 0.008, ACE), bar([-0.86, 0.68, s * 0.08], [-0.56, 0.3, s * 0.08], 0.008, ACE)]), bar([-0.6, 0.66, -0.08], [-0.6, 0.66, 0.08], 0.008, ACE), bar([-0.8, 0.675, -0.08], [-0.8, 0.675, 0.08], 0.008, ACE), bar([-0.16, 0.24, 0.12], [-0.72, 0.26, 0.13], 0.028, ACE), [rb(0.03, 0.06, 0.08, 0.01), 0xb31714, [-0.86, 0.6, 0]]],
      F: () => [...[-1, 1].flatMap(s => [bar([0.0, 0.02, s * 0.05], [0.17, -0.49, s * 0.055], 0.017, 0xd9dcde), bar([-0.02, 0.2, 0], [-0.08, 0.28, s * 0.28], 0.011, ACE), bar([-0.075, 0.275, s * 0.22], [-0.11, 0.28, s * 0.33], 0.017, NEG), bar([-0.05, 0.27, s * 0.18], [-0.03, 0.42, s * 0.24], 0.005, ACE)]), bar([0, 0, 0], [-0.03, 0.22, 0], 0.018, ACE), [rb(0.1, 0.1, 0.13, 0.025), 0x2a2d30, [0.07, 0.1, 0]], [rb(0.012, 0.075, 0.1, 0.006), 0xfff6d8, [0.125, 0.1, 0]], [cil(0.05, 0.004, 14), ACE, [-0.04, 0.435, 0.25], MX], arcoN(0.17, -0.49, 0.3, 0.315, 0.8, 2.7, 0.075, 0xd9dcde)] },
    // minimoto: carenado con dorsal, ruedas de 26 cm y estriberas altas
    mini: { r: 0.14, ax: [-0.36, 0.36], ej: [0.25, 0.42, 0.18], ru: () => rmoto(0.14, 0.085, 0xc9cdd0, 5), P: () => [[poli([[0.1, 0.18], [-0.12, 0.2], [-0.06, 0.4], [0.18, 0.5], [0.36, 0.44], [0.44, 0.32], [0.36, 0.26], [0.28, 0.32], [0.2, 0.2]], 0.24, 0.05), 0xffffff], [poli([[-0.5, 0.5], [-0.2, 0.36], [-0.16, 0.3], [-0.3, 0.32], [-0.5, 0.44]], 0.15, 0.03), 0xffffff]],
      N: () => [[poli([[-0.36, 0.45], [-0.14, 0.41], [-0.1, 0.37], [-0.34, 0.39]], 0.17, 0.03), NEG], [rb(0.2, 0.13, 0.19, 0.03), 0x55595d, [-0.12, 0.22, 0]], bar([-0.36, 0.14, 0.07], [-0.06, 0.2, 0.07], 0.016, ACE), bar([-0.36, 0.14, -0.07], [-0.06, 0.2, -0.07], 0.016, ACE), bar([-0.1, 0.17, 0.11], [-0.46, 0.3, 0.12], 0.025, ACE), ...[-1, 1].map(s => bar([-0.14, 0.2, s * 0.1], [-0.14, 0.2, s * 0.2], 0.009, ACE)), [cil(0.075, 0.262, 18), BLA, [0.16, 0.36, 0], MZ]],
      F: () => [...[-1, 1].flatMap(s => [bar([0, 0, s * 0.055], [0.1, -0.27, s * 0.055], 0.014, 0xd8a31c), bar([0, 0.03, s * 0.03], [-0.05, 0.05, s * 0.2], 0.009, NEG), bar([-0.045, 0.05, s * 0.14], [-0.06, 0.05, s * 0.23], 0.014, GRIS)])] },
    // patinete: plataforma, mástil con manillar y ruedas rojas
    patin: { r: 0.11, ax: [-0.46, 0.46], ej: [0.38, 0.4, 0.13], ru: () => rmoto(0.11, 0.05, 0xc42a22, 0), P: () => [[rb(0.78, 0.055, 0.17, 0.02), 0xffffff, [-0.06, 0.135, 0]], bar([0.26, 0.15, 0], [0.4, 0.34, 0], 0.03, 0xffffff)], N: () => [[rb(0.62, 0.008, 0.14, 0.003), 0x1c1e20, [-0.08, 0.166, 0]], arcoN(-0.46, 0.11, 0.125, 0.138, 0.5, 2.5, 0.07, NEG), [rb(0.02, 0.03, 0.06, 0.006), 0xb31714, [-0.6, 0.16, 0]]],
      F: () => [bar([0.06, -0.25, 0], [-0.1, 0.66, 0], 0.022, 0xaab0b4), ...[-1, 1].flatMap(s => [bar([0.05, -0.1, s * 0.04], [0.08, -0.29, s * 0.04], 0.012, 0xaab0b4), bar([-0.1, 0.65, 0], [-0.12, 0.66, s * 0.24], 0.013, 0xaab0b4), bar([-0.115, 0.66, s * 0.13], [-0.122, 0.66, s * 0.25], 0.018, NEG)]), [rb(0.05, 0.04, 0.08, 0.012), NEG, [-0.09, 0.69, 0]], [rb(0.05, 0.05, 0.04, 0.012), 0xfff6d8, [-0.05, 0.56, 0]]] },
  };
  function arcoN(cx, cy, r0, r1, a0, a1, w, c) { const s = new T.Shape(); s.absarc(0, 0, r1, a0, a1, false); s.absarc(0, 0, r0, a1, a0, true); const g = new T.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, curveSegments: 14 }); g.translate(0, 0, -w / 2); return [g, c, [cx, cy, 0]]; }
  const H2 = {};
  function dos(n, col) {
    const d = DOS[n], q = H2[n] ||= { P: mergeParts(d.P()), N: mergeParts(d.N()), F: mergeParts(d.F()), R: d.ru() }, g = new T.Group(), P = new T.Mesh(q.P, pint(col)), N = new T.Mesh(q.N, mB), f = new T.Group(), fm = new T.Mesh(q.F, mB), eje = new T.Group(); for (const o of [P, N, fm]) o.castShadow = true;
    eje.position.set(d.ej[0], d.ej[1], 0); eje.rotation.z = d.ej[2] * 0; eje.add(f); f.add(fm); g.add(P, N, eje); const w = [d.ax[1], d.ax[0]].map((x, i) => { const m = new T.Mesh(q.R, mB); m.castShadow = true; if (i) { m.position.set(x, d.r, 0); g.add(m); } else { m.position.set(x - d.ej[0], d.r - d.ej[1], 0); f.add(m); } return m; });
    scene.add(g); return { g, wheels: w, dress(st, spin) { f.rotation.y = -st; for (const m of w) m.rotation.z = -spin; } };
  }
  // hy, hz: cadera · fy, fz, fw: pies · ay, az, aw: manos · le: cuánto se echa adelante · kx: rodillas abiertas
  const K2 = {
    moto: { n: 'MOTO', art: 'LA', l: 1.05, w: 0.24, ax: 0.73, tk: 0.3, r: 0.31, seat: [-0.3, 0, 0], door: [-0.2, 0.72], vm: [26, 5, 11], eng: 'motoc', ac: 8.5, bike: true, quad: { hy: 0.93, hz: 0, fy: 0.42, fz: 0.18, fw: 0.2, ay: 1.05, az: 0.72, aw: 0.32, le: 0.2, kx: 0.1, cu: 0.6 } },
    vesp: { n: 'CICLOMOTOR', art: 'EL', l: 0.9, w: 0.22, ax: 0.58, tk: 0.3, r: 0.29, seat: [-0.28, 0, 0], door: [-0.2, 0.7], vm: [14, 4, 6.5], eng: 'ciclo', ac: 3.2, bike: true, quad: { hy: 0.87, hz: 0, fy: 0.36, fz: 0.22, fw: 0.19, ay: 1.07, az: 0.61, aw: 0.28, le: 0.06, kx: 0.05 } },
    mini: { n: 'MINIMOTO', art: 'LA', l: 0.55, w: 0.2, ax: 0.36, tk: 0.25, r: 0.14, seat: [-0.24, 0, 0], door: [-0.1, 0.65], vm: [15, 2, 7], eng: 'mini', ac: 5, bike: true, quad: { hy: 0.55, hz: 0, fy: 0.27, fz: 0.12, fw: 0.22, ay: 0.5, az: 0.44, aw: 0.19, le: 0.25, kx: 0.2, cu: 1 } },
    patin: { n: 'PATINETE', art: 'EL', l: 0.6, w: 0.22, ax: 0.46, tk: 0.25, r: 0.11, seat: [-0.05, 0, 0], door: [0, 0.6], vm: [8.5, 1, 2.6], eng: 'patin', ac: 3, bike: true, pie: true, quad: { hy: 1.05, hz: -0.02, fy: 0.25, fz: 0.02, fw: 0.05, ay: 1.07, az: 0.31, aw: 0.2, le: 0.02, kx: 0.02, pie: 1 } },
  };
  return { haz, dos, K2, KC, PAT, TOD, dec, bar, rb, cil, poli, mB, mS, MZ, MX };
})();
// a horcajadas, o de pie en el patinete (la llama poseSeat cuando K.quad trae las medidas)
// tumbando de verdad: el cuerpo se descuelga hacia dentro de la curva y la rodilla de ese lado se abre hasta rozar el asfalto
const CUELGA = { v: V3(), u: V3(), p: V3() };
function cuelga(P, c) {
  const l = -Math.asin(clamp(CUELGA.v.set(0, 0, 1).applyQuaternion(c.q).y, -1, 1)), k = P.cu * smooth(0.26, 0.62, Math.abs(l)), s = l > 0 ? -1 : 1;
  if (k < 0.02) return;
  const co = Math.cos(l), si = Math.sin(Math.abs(l)), [H, F, K, To, H2, K2] = s > 0 ? [J.hF, J.fF, J.kF, J.toeF, J.hB, J.kB] : [J.hB, J.fB, J.kB, J.toeB, J.hF, J.kF];
  for (const h of [H, H2]) h.x += s * 0.14 * k;
  K2.x += s * 0.05 * k;
  F.x -= s * 0.05 * k;   // el pie de dentro, recogido: tumbada, la estribera casi toca
  F.y += 0.07 * k;
  To.x += s * 0.02 * k;
  To.y += 0.07 * k;
  for (const [v, x, y] of [[J.ch, 0.2, -0.05], [J.sF, 0.2, -0.05], [J.sB, 0.2, -0.05], [J.hd, 0.33, -0.08], [J.eF, 0.1, -0.03], [J.eB, 0.1, -0.03]]) {
    v.x += s * x * k;
    v.y += y * k;
  }
  J.fw.x += s * 0.3 * k;
  J.fw.normalize();
  const { u, p, v } = CUELGA, a = 0.43;
  u.subVectors(F, H);
  const d = Math.min(u.length(), 2 * a - 0.01), r = Math.sqrt(a * a - (d * d) / 4);
  u.normalize();
  for (let e = -0.5; e < 1.2; e += 0.12) {   // sube la rodilla hasta que no se meta en el suelo
    p.set(s * Math.cos(e), Math.sin(e), 0.45);
    p.addScaledVector(u, -p.dot(u)).normalize();
    v.copy(H).addScaledVector(u, d / 2).addScaledVector(p, r);
    if (v.y * co - v.x * s * si > 0.115) break;   // lo que abulta la rodilla con su deslizadera
  }
  K.lerp(v, k);
}
function poseRide(P, st, t, c_ = CAR) {
  const v = Math.min(1, Math.abs(CAR.v) / 6), b = 0.008 * Math.sin(t * 19) * v; let i = 0;
  for (const [H, F, K, To, s] of [[J.hF, J.fF, J.kF, J.toeF, 1], [J.hB, J.fB, J.kB, J.toeB, -1]]) {
    H.set(s * 0.095, P.hy + b, P.hz); F.set(s * P.fw, P.fy, P.fz + (P.pie ? s * 0.17 : 0)); if (!P.pie && v < 0.1 && s > 0) F.set(0.24, 0.09 - 0.0, P.fz * 0.5);   // parado, un pie en el suelo
    kneeIK(H, F, 0.43, 0.43, K); K.x += s * P.kx; To.set(F.x + s * 0.03, F.y - 0.04, F.z + 0.17); }
  const L = Math.sin(st) * 0.12; J.ch.set(-L, P.hy + 0.45 - P.le * 0.2 + b, P.hz + P.le); J.fw.set(-L, 0, 1).normalize(); J.sF.set(J.ch.x + 0.185, J.ch.y + 0.04, J.ch.z); J.sB.set(J.ch.x - 0.185, J.ch.y + 0.04, J.ch.z); J.hd.set(J.ch.x * 1.2, J.ch.y + 0.27, J.ch.z + 0.05 + P.le * 0.3);
  const c = Math.cos(st), n = Math.sin(st); for (const [A, E, S, s] of [[J.aF, J.eF, J.sF, 1], [J.aB, J.eB, J.sB, -1]]) { const x = s * P.aw; A.set(c * x, P.ay, P.az + n * x); E.lerpVectors(S, A, 0.5); E.x += s * 0.1; E.y -= 0.07; } J.gF = J.gB = 1;
  if (P.cu) cuelga(P, c_);
}
