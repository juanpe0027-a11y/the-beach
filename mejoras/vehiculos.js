'use strict';
// LAS MOTOS DE AGUA Y LOS QUADS. Pieza de los gráficos nuevos: se carga detrás de graficos.js.
// Chapas curvas y continuas en lugar de planchas, con las mismas medidas, asiento y manillar que las del juego: el piloto cae en su sitio.
// Ejes: +X delante, +Z derecha, y = 0 el suelo o la línea de flotación.
(() => {
  const { Malla, curva, mat } = MAQ.taller, LIG = IS_MOBILE, Q = (a, b) => LIG ? b : a;
  //                 [r, g, b, tiñe, rugosidad, metal]
  const pinta = (hex, r = 0.2, m = 0.05) => { const c = new T.Color(hex); return [c.r, c.g, c.b, 0, r, m]; };
  const NEG = pinta(0x1a1c1f, 0.6), GOMA = pinta(0x17181a, 0.93), FOAM = pinta(0x33373b, 0.95), CRI = pinta(0x0c1115, 0.05), FARO = pinta(0xdfe8ee, 0.06, 0.4), ACE = pinta(0xc4c9ce, 0.25, 0.9), ROJ = pinta(0xc01414, 0.12), GRI = pinta(0x3b4045, 0.55), HIE = pinta(0x24272b, 0.45, 0.4);
  const tubo = (G, P, r, m, n = Q(8, 5)) => { const c = new T.CatmullRomCurve3(P.map(p => V3(...p)), false, 'catmullrom', 0.35); G.pieza(new T.TubeGeometry(c, Math.max(2, (P.length - 1) * Q(7, 3)), r, n), m); for (const p of [P[0], P[P.length - 1]]) G.pieza(new T.SphereGeometry(r, n, 5), m, p); };
  const bola = new T.SphereGeometry(1, Q(18, 9), Q(12, 6)), caja = (a, b, c, r) => COCHES.rb(a, b, c, r), cil = (r, l, n = Q(20, 10)) => new T.CylinderGeometry(r, r, l, n), MX = [0, 0, Math.PI / 2], MZ = [Math.PI / 2, 0, 0];
  // media sección redondeada (del borde de abajo al centro de arriba); e = lo cuadrada que es
  const loma = (x, w, y0, y1, n, e = 0.62) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI / 2; return V3(x, y0 + (y1 - y0) * Math.pow(Math.sin(a), e), i === n ? 0 : w * Math.pow(Math.cos(a), e)); });
  const pasos = (a, b, d) => { const n = Math.max(2, Math.round((b - a) / d)); return Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n)); };

  // =====================================================================================
  //  LA MOTO DE AGUA
  // =====================================================================================
  function moto(o) {
    const G = new Malla(), [C1, C2, C3, CS] = o.c.map((c, i) => pinta(c, i === 3 ? 0.7 : 0.17)), k = o.k || 1, L = o.l || 1, dy = o.dy || 0;
    const S = [[-1.65, 0.50, 0.06, 0.15, 0.35], [-1.0, 0.575, 0.02, 0.14, 0.38], [0, 0.60, 0, 0.15, 0.43], [0.7, 0.55, 0.02, 0.21, 0.52], [1.2, 0.395, 0.12, 0.33, 0.60], [1.52, 0.205, 0.32, 0.47, 0.655], [1.74, 0.03, 0.57, 0.60, 0.68]], cu = i => curva(S.map(s => [s[0] * L, s[i]])), an = cu(1), qu = cu(2), co = cu(3), bo = cu(4), B = x => Math.max(0.012, an(x) * k), D = x => bo(x) + dy;
    const X0 = -1.65 * L, X1 = 1.74 * L, xs = pasos(X0, X1, Q(0.07, 0.17));
    // la carena: quilla en V con dos aristas que cortan el agua
    G.piel(xs.map(x => [0, 0.28, 0.33, 0.62, 0.67, 1].map((u, i) => V3(x, lerp(qu(x), co(x), u) - (i === 2 || i === 4 ? 0.014 * smooth(X1, 1.0, x) : 0), B(x) * 0.86 * u))), () => o.fondo ? pinta(o.fondo, 0.3) : pinta(0x14161a, 0.3), V3(0, 1.2, 0));
    // el costado: goma en el codo, el color, la banda que sube hacia proa y el filo. Las filas siguen las bandas: bordes limpios
    const u0 = x => (x - X0) / (X1 - X0), fr = x => { const u = u0(x), b = lerp(0.25, 0.46, smooth(0.35, 0.95, u)), g = 0.03 + 0.17 * smooth(0.5, 0.78, u) * (1 - smooth(0.82, 1, u)); return [0, 0.10, 0.17, b * 0.72, b, b + g * 0.5, b + g, (b + g + 0.9) / 2, 0.9, 1]; };
    G.piel(xs.map(x => fr(x).map((v, i) => { const w = lerp(0.86, 1, v) - 0.055 * Math.sin(Math.PI * v) * smooth(-1.4, 0.9, x) + (i === 1 ? 0.03 : 0); return V3(x, lerp(co(x), D(x), v), B(x) * w); })), (i, j) => j < 2 ? NEG : j === 4 || j === 5 ? C3 : j < 4 ? C2 : C1, V3(0, 0.4, 0));
    // la borda, el pasillo hundido de los pies y la cubierta de proa
    const hu = x => 1 - smooth(0.30, 0.62, x), po = x => smooth(X0 + 0.42, X0 + 0.2, x), ce = x => lerp(0.185, 0.21, smooth(-0.9, -0.2, x)) * (o.anc || o.fino || 1);
    const morro = curva([[-0.2, 0.2], [0.25, 0.215], [0.62, 0.31], [1.0, 0.30], [1.35, 0.19], [1.66, 0.05], [1.74, 0.02]].map(([x, w]) => [x * (x > 0 ? L : 1), w * (o.morro || 1)])), P = x => x < 0 ? ce(x) : Math.max(0.01, Math.min(morro(x), B(x) * 0.86)), suelo = x => lerp(D(x) + 0.035, lerp(0.335, D(x) + 0.012, po(x)), hu(x));
    const G1 = x => { const b = B(x), d = D(x), s = suelo(x), p = P(x), h = Math.min(1, b / 0.25), f = Math.max(p + 0.004, b - 0.135 * h); return [[b, d], [b + 0.012 * h, d + 0.018], [b - 0.012 * h, d + 0.042], [b - 0.055 * h, d + 0.046], [Math.max(f, b - 0.095 * h), lerp(d + 0.034, Math.max(s, d + 0.03), hu(x) * 0.4)], [f, s + 0.012], [Math.max(p + 0.002, f - 0.02), s], [lerp(p, f, 0.5), s], [p, s]].map(([z, y]) => V3(x, y, z)); };
    G.piel(xs.map(x => G1(x).slice(0, 4)), () => C1, V3(0, 0.3, 0)); G.piel(xs.map(x => G1(x).slice(3)), (i, j) => { const x = (xs[i] + xs[i + 1]) / 2; return j >= 2 && hu(x) > 0.5 ? FOAM : hu(x) > 0.5 ? NEG : C1; }, V3(0, -2.5, 0));
    G.pieza(bola, C1, [X1 - 0.035, D(X1) + 0.004, 0], [0, 0, -0.2], [0.075, 0.05, 0.05]);
    { const x = X0, R = [V3(x, qu(x), 0), ...[1].map(() => V3(x, co(x), B(x) * 0.86)), V3(x, D(x), B(x)), V3(x, D(x) + 0.03, B(x) - 0.03)], c = V3(x, D(x), 0); for (const s of [1, -1]) for (let i = 0; i < R.length - 1; i++) { const n = V3(-1, 0, 0), q = p => [V3(p.x, p.y, p.z * s), n]; G.tri(q(R[i]), q(R[i + 1]), q(c), NEG); } }   // el espejo de popa
    // el cuerpo central: la columna del sillín y el morro
    const alto = curva([[-1.5, 0.50], [-1.3, 0.62], [-0.9, 0.655], [-0.2, 0.67], [0.05, 0.72], [0.26, 0.87], [0.45, o.alto || 0.96], [0.7, (o.alto || 0.96) - 0.03], [1.05, 0.865 + dy], [1.4, 0.765 + dy], [1.66, 0.705 + dy], [1.735, 0.685 + dy]].map(([x, y]) => [x > 0 ? x * L : x, y])), xc = pasos(-1.46, 1.725 * L, Q(0.055, 0.14)), N = Q(12, 7);
    G.piel(xc.map(x => { const f = smooth(-1.46, -1.3, x); return loma(x, P(x) * lerp(0.55, 1, f), suelo(x) - 0.01, lerp(suelo(x) + 0.03, alto(x), f), N, lerp(0.42, 0.66, smooth(0, 0.6, x))); }), (i, j) => { const x = xc[i]; if (x < 0.1) return j < (o.anc ? 1 : 2) ? NEG : o.base ? C1 : C2; return j >= N - (x > 0.62 * L && x < 1.36 * L ? 2 : 0) ? C3 : j < 2 ? NEG : C1; }, V3(0, 0.3, 0));
    // toberas y rejillas del costado del morro
    for (const s of [-1, 1]) { const x = 0.62 * L; for (let i = 0; i < 3; i++) G.pieza(caja(0.17 - i * 0.03, 0.018, 0.03, 0.007), NEG, [x + 0.06 * i, 0.70 + dy + i * 0.042, s * (P(x) * lerp(0.985, 0.90, i / 2))], [0, s * 0.12, -0.22]);
      const fx = 1.3 * L; G.pieza(bola, NEG, [fx - 0.02, 0.685 + dy, s * (P(fx) * 0.94)], [0, s * 0.62, -0.28], [0.17, 0.034, 0.03]); G.pieza(bola, FARO, [fx, 0.69 + dy, s * (P(fx) * 0.955)], [0, s * 0.62, -0.28], [0.135, 0.021, 0.03]); }
    // el sillín: cojín con su canto y costuras
    const as = curva(o.sillin.map(a => [a[0], a[2]])), aw = curva(o.sillin.map(a => [a[0], a[1]])), a0 = o.sillin[0][0], a1 = o.sillin[o.sillin.length - 1][0], xa = pasos(a0, a1, Q(0.045, 0.1));
    G.piel(xa.map(x => { const e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs((x - (a0 + a1) / 2) / ((a1 - a0) / 2)), 10)), 0.35); return loma(x, aw(x) * lerp(0.5, 1, e), 0.625, lerp(0.64, as(x), e), Q(11, 6), 0.5); }), (i, j) => j < 1 ? NEG : j >= Q(8, 4) ? (o.franja ? pinta(o.franja, 0.72) : CS) : CS, V3((a0 + a1) / 2, 0.55, 0));
    for (const x of o.costuras || [-0.62]) tubo(G, loma(x, aw(x) * 1.012, 0.63, as(x) + 0.003, 8, 0.5).map(p => [p.x, p.y, p.z]).concat(loma(x, aw(x) * 1.012, 0.63, as(x) + 0.003, 8, 0.5).reverse().slice(1).map(p => [p.x, p.y, -p.z])), 0.004, NEG, 4);
    // cuadro de mandos, pantalla, cortavientos, espejos, asas, tobera y defensa
    G.pieza(bola, NEG, [0.30, 0.93, 0], [0, 0, 0.42], [0.15, 0.065, 0.15]); G.pieza(caja(0.012, 0.085, 0.15, 0.004), CRI, [0.215, 0.985, 0], [0, 0, 0.5]);
    if (o.cristal) { const R = pasos(0, 1, 0.1).map(u => pasos(0, 1, 0.125).map(v => { const a = (1 - v) * 1.45, c = Math.cos(a), y = lerp(0.86, 0.985, c); return V3(0.34 + 0.28 * c - 0.17 * u, y + u * (0.07 + 0.13 * c), v === 1 ? 0 : Math.sin(a) * lerp(0.26, 0.205, u)); })); G.piel(R, () => pinta(0x16222b, 0.04), V3(0.1, 0.9, 0)); }
    else G.pieza(bola, NEG, [0.50 * L, (o.alto || 0.96) + 0.012, 0], [0, 0, -0.14], [0.2, 0.032, 0.15]);
    if (!o.fino) for (const s of [-1, 1]) { tubo(G, [[0.46, 0.93, s * 0.22], [0.43, 1.0, s * 0.30], [0.41, 1.03, s * 0.36]], 0.016, NEG); G.pieza(bola, o.cristal ? C2 : C1, [0.42, 1.045, s * 0.41], [0, s * 0.15, 0], [0.055, 0.055, 0.098]); G.pieza(bola, CRI, [0.394, 1.045, s * 0.41], [0, s * 0.15, 0], [0.038, 0.046, 0.086]); }
    tubo(G, [[-1.36, 0.60, 0.15], [-1.47, 0.65, 0.13], [-1.5, 0.66, 0], [-1.47, 0.65, -0.13], [-1.36, 0.60, -0.15]], 0.017, NEG); G.pieza(cil(0.105, 0.17), HIE, [X0 - 0.05, 0.17, 0], MX); G.pieza(new T.TorusGeometry(0.1, 0.017, 8, Q(22, 12)), ACE, [X0 - 0.135, 0.17, 0], [0, Math.PI / 2, 0]); G.pieza(cil(0.078, 0.02), pinta(0x050506, 0.9), [X0 - 0.13, 0.17, 0], MX);
    G.pieza(caja(0.05, 0.05, 0.62 * k, 0.018), NEG, [X0 - 0.012, 0.335, 0]); { const x = 1.62 * L, R = 0.13; tubo(G, [[x - 0.1, D(x) - 0.028, R + 0.045], [x + 0.055, D(x) - 0.02, R * 0.55], [X1 + 0.03, D(x) - 0.01, 0], [x + 0.055, D(x) - 0.02, -R * 0.55], [x - 0.1, D(x) - 0.028, -R - 0.045]], 0.024, NEG); } tubo(G, [[1.62 * L, 0.52, 0], [1.69 * L, 0.47, 0.0], [1.6 * L, 0.42, 0]], 0.011, ACE);
    if (o.aleron) for (const s of [-1, 1]) G.pieza(caja(0.36, 0.022, 0.16, 0.009), C1, [-1.4, 0.65, s * 0.2], [s * -0.35, 0, 0.22]);
    return G.hecha();
  }
  const S1 = [[-0.97, 0.13, 0.85], [-0.8, 0.175, 0.855], [-0.5, 0.18, 0.82], [-0.2, 0.165, 0.80], [0.02, 0.135, 0.835], [0.14, 0.11, 0.875]], S2 = [[-1.36, 0.16, 0.90], [-1.15, 0.195, 0.905], [-0.86, 0.20, 0.89], [-0.7, 0.19, 0.83], [-0.2, 0.17, 0.805], [0.02, 0.145, 0.84], [0.14, 0.12, 0.875]], S3 = [[-1.4, 0.17, 1.03], [-1.24, 0.21, 0.97], [-0.86, 0.215, 0.90], [-0.7, 0.2, 0.825], [-0.2, 0.18, 0.81], [0.02, 0.15, 0.84], [0.14, 0.12, 0.875]];
  const RX = { sillin: S1, aleron: 1, alto: 0.975, franja: 0xb81319 }, GT = { sillin: S3, k: 1.08, l: 1.06, dy: 0.03, alto: 1.0, cristal: 1, costuras: [-0.72, -1.02], base: 1 }, MIN = { sillin: [[-0.74, 0.12, 0.79], [-0.55, 0.16, 0.80], [-0.2, 0.155, 0.795], [0.02, 0.13, 0.82], [0.13, 0.1, 0.85]], k: 0.92, l: 0.91, dy: -0.02, alto: 0.91, morro: 0.82, fino: 0.92, base: 1, costuras: [-0.45] }, SC = { sillin: S2, k: 1.04, l: 1.03, dy: 0.02, alto: 1.0, costuras: [-0.66, -0.95] };
  const FICHA = { 'TIBURA RX': { ...RX, c: [0xd3161c, 0x17191c, 0xf2f3f2, 0x202327] }, 'LAGUNA 3': { ...RX, franja: 0x0f8f9c, c: [0x12b7c4, 0xf4f5f3, 0x17191c, 0x1d2226] }, 'MARENGO GT': { ...GT, c: [0xf4f5f3, 0x143a72, 0xc9a06a, 0xb98f5c] }, 'BRISA SX': { ...GT, c: [0x1f5fc4, 0x15181c, 0xf2f3f2, 0x3a3f45] }, 'CHISPA 90': { ...MIN, c: [0xff7a12, 0x12b5b0, 0xffe04a, 0x20242a] }, 'KRAKEN 300': { ...SC, franja: 0xd7b23a, c: [0x4a1f86, 0x111214, 0xd7b23a, 0x1b1c20] }, 'LIMA 230': { ...SC, franja: 0x6fc21a, c: [0x8fd61e, 0x17191c, 0xf4f5f3, 0x1b1e21] },
    'SOCORRO 0': { anc: 1.22, sillin: S2, costuras: [-0.72], base: 1, alto: 0.965, c: [0xf0f3f2, 0xf0f3f2, 0xd2ea1c, 0x4fb328] }, 'SOCORRO 1': { anc: 1.22, sillin: S2, costuras: [-0.72], base: 1, alto: 0.965, fondo: 0xf0f3f2, c: [0xf0f3f2, 0xf0f3f2, 0x22a9b5, 0xcfd4d6] } };

  // =====================================================================================
  //  EL QUAD DE SOCORRISMO
  // =====================================================================================
  function quad(col, pol) {
    const G = new Malla(), R = pinta(col, 0.24), AX = 0.64, YE = 0.32;
    // cada aleta, una sola chapa que nace del cuerpo, abraza la rueda y remata en un labio
    const aleta = (cx, a0, a1, sx, inc) => { const A = pasos(a0, a1, Q(0.11, 0.28)), W = [0, 0.12, 0.4, 0.7, 0.88, 0.96, 1, 0.985], H = [0.02, 0.035, 0.05, 0.045, 0.025, 0.004, -0.02, -0.045];
      const f = (a, w, h) => { const e = Math.sin((a - a0) / (a1 - a0) * Math.PI), r = 0.415 + h * 0.9 + 0.015 * e, z = 0.2 + 0.395 * w * lerp(0.86, 1, Math.pow(e, 0.4)); return V3(cx + Math.cos(a) * r * sx, YE + 0.03 + Math.sin(a) * (r + inc * Math.max(0, Math.sin(a)) * (1 - w)), z); }; G.piel(A.map(a => W.map((w, i) => f(a, w, H[i]))), () => R, V3(cx, YE, 0.36)); G.piel(A.map(a => W.map((w, i) => { const p = f(a, w, H[i] - 0.014); return p; })).reverse(), () => NEG, V3(cx, YE + 3, 0.36)); };
    aleta(AX, 0.42, 2.7, 1.1, 0.0); aleta(-AX, 0.44, 2.75, 1.1, 0.0);
    // el cuerpo: morro, depósito y trasera
    const an = curva([[-0.98, 0.20], [-0.7, 0.25], [-0.42, 0.21], [-0.15, 0.125], [0.12, 0.15], [0.4, 0.215], [0.7, 0.235], [0.95, 0.185], [1.05, 0.12]]), al = curva([[-0.98, 0.76], [-0.7, 0.815], [-0.42, 0.80], [-0.15, 0.80], [0.12, 0.93], [0.36, 0.975], [0.62, 0.925], [0.9, 0.80], [1.05, 0.69]]), ba = curva([[-0.98, 0.70], [-0.6, 0.66], [-0.2, 0.52], [0.2, 0.50], [0.6, 0.56], [1.05, 0.58]]), xs = pasos(-0.98, 1.05, Q(0.055, 0.13)), N = Q(11, 7);
    G.piel(xs.map(x => { const e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs((x - 0.035) / 1.02), 14)), 0.4); return loma(x, an(x) * lerp(0.6, 1, e), ba(x), lerp(ba(x) + 0.02, al(x), e), N, 0.42); }), (i, j) => { const x = xs[i]; return j < 2 ? NEG : x > -0.3 && x < 0.1 && j < N - 3 ? NEG : R; }, V3(0, 0.6, 0));
    { const c = [V3(1.056, 0.6, 0)], y0 = 0.58, y1 = 0.69; G.pieza(caja(0.05, 0.15, 0.24, 0.02), NEG, [1.03, 0.63, 0], [0, 0, 0.1]); for (let i = 0; i < 4; i++) G.pieza(caja(0.02, 0.012, 0.2, 0.004), HIE, [1.058, 0.585 + i * 0.03, 0]); }
    // el asiento
    const sw = curva([[-0.44, 0.13], [-0.25, 0.155], [0, 0.125], [0.2, 0.09]]), sy = curva([[-0.44, 0.905], [-0.25, 0.875], [-0.05, 0.865], [0.2, 0.955]]), xa = pasos(-0.44, 0.2, Q(0.04, 0.09)); G.piel(xa.map(x => { const e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs((x + 0.12) / 0.321), 9)), 0.35); return loma(x, sw(x) * lerp(0.5, 1, e), 0.77, lerp(0.79, sy(x), e), Q(9, 5), 0.52); }), (i, j) => GOMA, V3(-0.12, 0.72, 0));
    // faros, pilotos, chasis, motor, estriberas
    for (const s of [-1, 1]) {
      G.pieza(bola, NEG, [0.985, 0.73, s * 0.13], [0, s * 0.45, -0.55], [0.062, 0.062, 0.088]); G.pieza(bola, FARO, [1.006, 0.737, s * 0.135], [0, s * 0.45, -0.55], [0.052, 0.047, 0.072]); G.pieza(caja(0.03, 0.05, 0.12, 0.012), ROJ, [-1.02, 0.735, s * 0.13]);
      tubo(G, [[0.98, 0.36, s * 0.13], [0.5, 0.33, s * 0.15], [-0.5, 0.33, s * 0.15], [-0.95, 0.52, s * 0.15], [-0.96, 0.69, s * 0.15]], 0.02, HIE); tubo(G, [[0.98, 0.36, s * 0.13], [1.02, 0.55, s * 0.13], [0.7, 0.85, s * 0.14]], 0.018, HIE);
      G.pieza(caja(0.62, 0.028, 0.21, 0.012), NEG, [-0.01, 0.345, s * 0.36]); for (let i = 0; i < 6; i++) G.pieza(caja(0.022, 0.022, 0.17, 0.005), HIE, [-0.23 + i * 0.09, 0.366, s * 0.36]); tubo(G, [[0.3, 0.36, s * 0.24], [0.3, 0.36, s * 0.47], [-0.3, 0.36, s * 0.47], [-0.3, 0.36, s * 0.24]], 0.015, HIE);
      for (const [cx, d] of [[AX, 1], [-AX, -1]]) {   // brazos de suspensión y amortiguador con su muelle
        for (const y of [0.27, 0.40]) tubo(G, [[cx + 0.14, y + 0.03, s * 0.14], [cx, y - 0.005, s * 0.36], [cx - 0.14, y + 0.03, s * 0.14]], 0.014, HIE); G.pieza(cil(0.028, 0.32, 10), NEG, [cx, YE, s * 0.24], MZ);
        const a = V3(cx - d * 0.02, 0.32, s * 0.33), b = V3(cx - d * 0.09, 0.70, s * 0.19), P = [], n = Q(70, 28), u = b.clone().sub(a).normalize(), p = V3(1, 0, 0).cross(u).normalize(), q = u.clone().cross(p); tubo(G, [a.toArray(), b.toArray()], 0.017, ACE); for (let i = 0; i <= n; i++) { const t = i / n, w = t * TAU * 6; P.push(a.clone().lerp(b, 0.22 + 0.7 * t).addScaledVector(p, Math.cos(w) * 0.036).addScaledVector(q, Math.sin(w) * 0.036)); } G.pieza(new T.TubeGeometry(new T.CatmullRomCurve3(P), n * Q(1, 1), 0.0075, 5), pinta(0xd8dadc, 0.35, 0.3));
      }
      // parrillas portabultos y espejos
      for (const [x0, x1, y, w] of [[0.36, 0.98, 1.005, 0.40], [-1.0, -0.40, 0.925, 0.40]]) { tubo(G, [[x0, y, s * w * 0.55], [x0 + 0.03, y, s * w], [x1 - 0.05, y, s * w], [x1, y, s * w * 0.8]], 0.014, HIE); for (const x of [x0 + 0.12, x1 - 0.14]) tubo(G, [[x, y, s * 0.28], [x, y - 0.17, s * 0.2]], 0.011, HIE); }
      tubo(G, [[0.27, 1.12, s * 0.2], [0.29, 1.26, s * 0.27], [0.27, 1.34, s * 0.33]], 0.008, NEG); G.pieza(bola, NEG, [0.265, 1.365, s * 0.35], [0, s * 0.2, 0], [0.022, 0.036, 0.066]); G.pieza(bola, CRI, [0.25, 1.365, s * 0.35], [0, s * 0.2, 0], [0.016, 0.029, 0.058]);
    }
    for (const x of [0.36, 0.52, 0.68, 0.84, 0.98]) tubo(G, [[x, 1.005, -0.39 * (x > 0.9 ? 0.82 : 1)], [x, 1.005, 0.39 * (x > 0.9 ? 0.82 : 1)]], 0.0105, HIE); for (const x of [-1.0, -0.7, -0.4]) tubo(G, [[x, 0.925, -0.38 * (x < -0.9 ? 0.82 : 1)], [x, 0.925, 0.38 * (x < -0.9 ? 0.82 : 1)]], 0.0105, HIE);
    tubo(G, [[1.0, 0.36, 0.17], [1.13, 0.46, 0.2], [1.15, 0.68, 0.22], [1.12, 0.79, 0.17], [1.12, 0.79, -0.17], [1.15, 0.68, -0.22], [1.13, 0.46, -0.2], [1.0, 0.36, -0.17]], 0.021, HIE); tubo(G, [[1.145, 0.55, 0.205], [1.145, 0.55, -0.205]], 0.016, HIE); G.pieza(caja(0.02, 0.17, 0.3, 0.008), HIE, [1.08, 0.42, 0], [0, 0, -0.45]);
    G.pieza(caja(0.34, 0.26, 0.24, 0.05), GRI, [0.02, 0.48, 0]); for (let i = 0; i < 6; i++) G.pieza(caja(0.2, 0.011, 0.27, 0.004), HIE, [0.08, 0.53 + i * 0.03, 0], [0, 0, 0.25]); for (const s of [-1, 1]) G.pieza(cil(0.085, 0.05), HIE, [-0.04, 0.45, s * 0.145], MZ); tubo(G, [[0.16, 0.55, 0.12], [0.18, 0.42, 0.19], [-0.2, 0.43, 0.2], [-0.5, 0.56, 0.2]], 0.022, ACE); G.pieza(cil(0.052, 0.38), HIE, [-0.74, 0.62, 0.2], [0, 0, 1.35]); G.pieza(cil(0.03, 0.03), pinta(0x050506, 0.9), [-0.935, 0.578, 0.2], [0, 0, 1.35]);
    // el baúl, la matrícula y la boya
    // (el baúl son tres pieles abombadas que se estrechan hacia los extremos: cubeta, junta y tapa con lomo del color del quad)
    const baul = (x0, x1, w, y0, y1, m, k) => {
      const c = (x0 + x1) / 2, l = (x1 - x0) / 2, X = [-1, -0.985, -0.95, -0.88, -0.75, -0.5, 0, 0.5, 0.75, 0.88, 0.95, 0.985, 1];
      G.piel(X.map(t => { const e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 5)), 0.3); return loma(c + t * l, w * lerp(0.62, 1, e), y0, lerp(lerp(y0, y1, 0.35), y1, e), Q(12, 7), k); }), () => m, V3(c, y0, 0));
      for (const t of [x0, x1]) G.pieza(caja(0.02, (y1 - y0) * 0.36, w * 1.2, 0.009), m, [t, lerp(y0, y1, 0.18), 0]);
    };
    baul(-1.07, -0.47, 0.425, 0.935, 1.24, NEG, 0.28); baul(-1.085, -0.455, 0.445, 1.115, 1.165, HIE, 0.2); baul(-1.09, -0.45, 0.455, 1.14, 1.315, pinta(0x26292d, 0.42), 0.42); baul(-1.0, -0.56, 0.2, 1.27, 1.335, R, 0.45);
    for (const s of [-1, 1]) G.pieza(caja(0.2, 0.05, 0.03, 0.013), HIE, [-0.77, 1.08, s * 0.432]);
    G.pieza(caja(0.11, 0.24, 0.44, 0.05), GOMA, [-0.43, 1.12, 0], [0, 0, 0.14]); for (const z of [-0.26, 0.26]) G.pieza(caja(0.022, 0.07, 0.07, 0.008), ACE, [-1.085, 1.15, z]); G.pieza(caja(0.014, 0.05, 0.3, 0.005), ROJ, [-1.09, 1.215, 0]); G.pieza(caja(0.012, 0.14, 0.21, 0.004), pinta(0xeeeeea, 0.5), [-1.03, 0.62, 0]);
    if (!pol) { G.pieza(new T.CapsuleGeometry(0.085, 0.42, Q(8, 4), Q(20, 10)), pinta(0xf2641c, 0.42), [0.70, 1.10, 0], MZ, [1.25, 1, 1]); for (const z of [-0.14, 0.14]) G.pieza(new T.TorusGeometry(0.089, 0.012, 6, Q(22, 12)), pinta(0xf2d12c, 0.7), [0.70, 1.10, z], [0, 0, 0], [1.25, 1, 1]); tubo(G, [[0.70, 1.19, -0.2], [0.70, 1.235, -0.1], [0.70, 1.235, 0.1], [0.70, 1.19, 0.2]], 0.01, NEG); }
    return G.hecha();
  }
  // la rueda de balón, con tacos en espiga (el juego la encoge a 0,76 × 0,76 × 0,92: aquí va a su medida final y se deshace el encogido)
  function rueda() {
    const G = new Malla(), r = 0.318, w = 0.235, P = [[0.60, -0.40], [0.66, -0.5], [0.82, -0.53], [0.93, -0.46], [0.965, -0.3], [0.975, 0], [0.965, 0.3], [0.93, 0.46], [0.82, 0.53], [0.66, 0.5], [0.60, 0.40]], g = new T.LatheGeometry(P.map(p => new T.Vector2(p[0] * r, p[1] * w)), Q(36, 18)); g.rotateX(Math.PI / 2); G.pieza(g, GOMA);
    const taco = caja(0.026, 0.034, 0.088, 0.007), tc = new T.BoxGeometry(0.03, 0.036, 0.09), n = Q(20, 14); for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const a = (i + (s > 0 ? 0.5 : 0)) / n * TAU, m = new T.Euler().setFromRotationMatrix(new T.Matrix4().makeRotationZ(a).multiply(new T.Matrix4().makeRotationX(s * 0.42))); G.pieza(LIG ? tc : taco, GOMA, [Math.cos(a) * r * 0.985, Math.sin(a) * r * 0.985, s * 0.046], [m.x, m.y, m.z]); if (!LIG) { const m2 = new T.Euler().setFromRotationMatrix(new T.Matrix4().makeRotationZ(a).multiply(new T.Matrix4().makeRotationY(-s * 0.75))); G.pieza(taco, GOMA, [Math.cos(a) * r * 0.94, Math.sin(a) * r * 0.94, s * 0.108], [m2.x, m2.y, m2.z], [1, 1, 0.6]); } }
    for (const s of [-1, 1]) { G.pieza(new T.TorusGeometry(r * 0.60, 0.011, 8, Q(30, 16)), ACE, [0, 0, s * w * 0.42]); G.pieza(new T.CylinderGeometry(r * 0.60, r * 0.44, 0.045, Q(26, 14), 1, true), HIE, [0, 0, s * w * 0.32], [s * Math.PI / 2, 0, 0]); G.pieza(cil(r * 0.46, 0.012), HIE, [0, 0, s * w * 0.22], MZ); G.pieza(cil(0.035, 0.04, 12), ACE, [0, 0, s * w * 0.28], MZ); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; G.pieza(caja(0.115, 0.034, 0.02, 0.007), pinta(0x8c9297, 0.35, 0.7), [Math.cos(a) * r * 0.36, Math.sin(a) * r * 0.36, s * w * 0.27], [0, 0, a]); if (!LIG) G.pieza(cil(0.007, 0.012, 6), ACE, [Math.cos(a + 0.5) * r * 0.2, Math.sin(a + 0.5) * r * 0.2, s * w * 0.27], MZ); } }
    const h = G.hecha(); h.scale(1 / 0.76, 1 / 0.76, 1 / 0.92); return h;
  }
  // el manillar, para los dos
  function manillar(col) { const G = new Malla(); tubo(G, [[-0.02, -0.18, 0], [0, 0.04, 0]], 0.036, NEG); G.pieza(caja(0.11, 0.065, 0.21, 0.028), pinta(col, 0.5), [0.0, 0.07, 0]); for (const s of [-1, 1]) { tubo(G, [[0, 0.05, s * 0.04], [-0.005, 0.11, s * 0.13], [-0.03, 0.137, s * 0.24], [-0.052, 0.141, s * 0.44]], 0.0135, HIE); tubo(G, [[-0.034, 0.1375, s * 0.29], [-0.0525, 0.141, s * 0.435]], 0.0205, GOMA); G.pieza(cil(0.027, 0.012, 12), GOMA, [-0.032, 0.1373, s * 0.285], MZ); G.pieza(caja(0.05, 0.036, 0.055, 0.012), NEG, [-0.022, 0.138, s * 0.255]); tubo(G, [[0.012, 0.138, s * 0.25], [0.035, 0.136, s * 0.31], [0.02, 0.136, s * 0.42]], 0.0055, ACE); } return G.hecha(); }

  // ---- se cambian las piezas grandes; las letras, la camilla y todo lo que se mueve siguen siendo las del juego
  const cambios = [], pon = (grupo, viejas, geo) => { const m = new T.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.visible = false; grupo.add(m); cambios.push({ viejas, m }); }, tri = {}, cuenta = (n, g) => { tri[n] = g.attributes.position.count / 3; return g; };
  const rojo = QUAD.m.g.children[0].geometry; let gR = null, gM = null; const quads = new Map(); let ns = 0; for (const c of CARS) {
    const m = c.m; if (!m || !m.g) continue; const k = m.g.children;
    if (c.K.ski) { const n = c.K.nm || 'SOCORRO ' + ns++, f = FICHA[n]; if (!f) continue; pon(m.g, [k[0], k[1]], cuenta(n, moto(f))); }
    else if (c.K.quad && c.K.n === 'QUAD' && m.wheels.length === 4) { const pol = c.K === PQ_K, col = pol ? 0x1f3fae : 0xd01c20; if (pol || k[0].geometry === rojo) { if (!quads.has(col)) quads.set(col, cuenta(pol ? 'QUAD policía' : 'QUAD', quad(col, pol))); pon(m.g, [k[0], k[1], k[2]], quads.get(col)); }   /* el de dos plazas de Canet conserva su carrocería: solo ruedas y manillar */ gR ||= cuenta('rueda', rueda()); for (const w of m.wheels) { const o = w.children[0], nu = new T.Mesh(gR, mat); nu.scale.copy(o.scale); nu.castShadow = true; nu.visible = false; w.add(nu); cambios.push({ viejas: [o], m: nu }); } }
    else continue; if (m.swm) { gM ||= cuenta('manillar', manillar(0x2a2e33)); const a = m.swm.geometry, w = m.swm; cambios.push({ geo: [w, a, w.material, gM, mat] }); }
  }
  MAQ.al(n => { const si = n > 0; for (const c of cambios) if (c.geo) { const [w, a, am, b, bm] = c.geo; w.geometry = si ? b : a; w.material = si ? bm : am; } else { c.m.visible = si; for (const v of c.viejas) v.visible = !si; } });
  MAQ.info.vehiculos = tri;
})();
