'use strict';
// EL 4x4 DE LA PLAYA. Pieza de los gráficos nuevos: se carga detrás de vehiculos.js.
// Carrocería curva en lugar de planchas, aletas que abrazan la rueda, barras dobladas, asientos con forma, bajos y ruedas nuevas.
// Respeta las medidas del de siempre (jeep.js): asiento, volante, baca y ruedas caen en el mismo sitio. MAQ.pon(0) lo devuelve.
// Ejes: +X delante, +Z derecha, y = 0 el suelo.
(() => {
  const { Malla, curva, mat } = MAQ.taller, LIG = IS_MOBILE, Q = (a, b) => LIG ? b : a;   // Q(ordenador, móvil)
  const pinta = (hex, r = 0.2, m = 0.05) => { const c = new T.Color(hex); return [c.r, c.g, c.b, 0, r, m]; };   // color, rugosidad y metal
  const CH = pinta(0xe2582a, 0.2, 0.08), NEG = pinta(0x15171a, 0.55), MATE = pinta(0x1d1f22, 0.82), GOMA = pinta(0x17181a, 0.93), HIE = pinta(0x24272b, 0.45, 0.4),
    ACE = pinta(0xc4c9ce, 0.25, 0.9), LLA = pinta(0x8c9297, 0.35, 0.7), FARO = pinta(0xe6eef2, 0.05, 0.45), AMB = pinta(0xf0921e, 0.15), ROJ = pinta(0xc01414, 0.12), PIEL = pinta(0x5b4735, 0.78), PIEL2 = pinta(0x3a2e24, 0.85), HUE = pinta(0x08090a, 0.8), PLA = pinta(0xeeeeea, 0.5);
  const MX = [0, 0, Math.PI / 2], MZ = [Math.PI / 2, 0, 0], cil = (r, l, n = Q(20, 10)) => new T.CylinderGeometry(r, r, l, n), bola = new T.SphereGeometry(1, Q(18, 9), Q(12, 6));
  // caja con todos los cantos redondos
  function caja(w, h, d, r) {
    const n = Q(Math.min(w, h, d) > 0.09 ? 5 : 3, 3), g = new T.BoxGeometry(1, 1, 1, n, n, n).toNonIndexed(), P = g.attributes.position, N = g.attributes.normal, v = V3(), u = V3(), k = 0.5 / n; r = Math.min(r, w / 2, h / 2, d / 2);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); u.set(v.x - Math.sign(v.x) * k, v.y - Math.sign(v.y) * k, v.z - Math.sign(v.z) * k).normalize(); P.setXYZ(i, (w / 2 - r) * Math.sign(v.x) + u.x * r, (h / 2 - r) * Math.sign(v.y) + u.y * r, (d / 2 - r) * Math.sign(v.z) + u.z * r); N.setXYZ(i, u.x, u.y, u.z); }
    return g;
  }
  const tubo = (G, P, r, m, n = Q(9, 5), t = 0.3) => { G.pieza(new T.TubeGeometry(new T.CatmullRomCurve3(P.map(p => V3(...p)), false, 'catmullrom', t), Math.max(2, (P.length - 1) * Q(5, 3)), r, n), m); for (const p of [P[0], P[P.length - 1]]) G.pieza(new T.SphereGeometry(r, n, 5), m, p); };
  const pasos = (a, b, d) => { const n = Math.max(2, Math.round(Math.abs(b - a) / d)); return Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n)); };
  // media sección, del borde de abajo al centro de arriba; e = lo cuadrada que es
  const loma = (x, w, y0, y1, n, e) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI / 2; return V3(x, y0 + (y1 - y0) * Math.pow(Math.sin(a), e), i === n ? 0 : w * Math.pow(Math.cos(a), e)); });
  const EJE = 1.25, RU = 0.42;

  function carroceria() {
    const G = new Malla();
    // ---- el capó y el morro: una sola chapa que cae hacia delante y se cierra redonda en la parrilla
    const an = curva([[0.5, 0.75], [0.9, 0.735], [1.35, 0.685], [1.7, 0.63], [1.8, 0.6]]), al = curva([[0.5, 1.2], [0.8, 1.185], [1.2, 1.155], [1.6, 1.095], [1.8, 1.045]]), xs = pasos(0.5, 1.74, Q(0.06, 0.15)), N = Q(16, 9);
    const CP = xs.map(x => loma(x, an(x), 0.64, al(x), N, 0.3)); for (const [d, k] of [[0.03, 0.985], [0.05, 0.95], [0.058, 0.9]]) CP.push(loma(1.74 + d, an(1.74 + d) * k, 0.64 + (1 - k) * 0.4, al(1.74 + d) - (1 - k) * 0.42, N, 0.3));
    CP.push(CP[CP.length - 1].map(p => V3(1.8, lerp(p.y, 0.86, 0.98), p.z * 0.02))); G.piel(CP, () => CH, V3(1.0, 0.8, 0));
    const junta = (x, k = 1.002) => { const L = loma(x, an(x) * k, 0.64, al(x) + 0.0015, Q(14, 8), 0.3), P = [...L, ...L.slice(0, -1).reverse().map(p => V3(p.x, p.y, -p.z))]; G.pieza(new T.TubeGeometry(new T.CatmullRomCurve3(P), P.length * 2, 0.0045, 4), HUE); }; junta(0.64);
    for (const s of [-1, 1]) { const L = pasos(0.64, 1.78, 0.12).map(x => [x, al(x) - 0.125, s * (an(x) + 0.0015)]); tubo(G, L, 0.0042, HUE, 4); G.pieza(caja(0.05, 0.075, 0.022, 0.009), NEG, [1.5, al(1.5) - 0.12, s * (an(1.5) + 0.006)]); }   // el corte y los cierres
    { const x0 = 0.82, x1 = 1.52, B = pasos(x0, x1, Q(0.05, 0.12)).map(x => { const e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs((x - 1.17) / 0.351), 6)), 0.5); return loma(x, 0.27 * lerp(0.75, 1, e), al(x) - 0.012, al(x) - 0.004 + 0.05 * e, Q(9, 5), 0.5); }); G.piel(B, () => CH, V3(1.17, 1.0, 0)); }   // el lomo del capó
    for (const s of [-1, 1]) G.pieza(caja(0.2, 0.012, 0.09, 0.005), NEG, [0.72, al(0.72) + 0.006, s * 0.42], [0, 0, -0.03]);

    // ---- la cara: siete ranuras, faros redondos, intermitentes, parachoques con cabrestante, antinieblas y ganchos
    G.pieza(caja(0.035, 0.3, 0.6, 0.015), HUE, [1.795, 0.86, 0]); for (let i = 0; i < 8; i++) G.pieza(caja(0.05, 0.31, 0.026, 0.012), CH, [1.806, 0.86, -0.301 + i * 0.086]); for (const y of [0.7, 1.015]) G.pieza(caja(0.05, 0.03, 0.64, 0.013), CH, [1.804, y, 0]);
    for (const s of [-1, 1]) {
      const z = s * 0.435; G.pieza(cil(0.112, 0.05, Q(28, 14)), NEG, [1.79, 0.905, z], MX); G.pieza(new T.TorusGeometry(0.108, 0.014, 8, Q(30, 16)), ACE, [1.816, 0.905, z], [0, Math.PI / 2, 0]); G.pieza(bola, FARO, [1.806, 0.905, z], [0, 0, 0], [0.034, 0.097, 0.097]); G.pieza(bola, ACE, [1.822, 0.905, z], [0, 0, 0], [0.022, 0.03, 0.03]);
      G.pieza(cil(0.042, 0.03, Q(18, 10)), AMB, [1.795, 0.73, z], MX); G.pieza(cil(0.062, 0.05, Q(20, 10)), NEG, [1.99, 0.665, s * 0.3], MX); G.pieza(bola, FARO, [2.012, 0.665, s * 0.3], [0, 0, 0], [0.016, 0.05, 0.05]);
      tubo(G, [[1.985, 0.5, s * 0.5], [2.06, 0.5, s * 0.5], [2.07, 0.54, s * 0.5], [2.0, 0.56, s * 0.5]], 0.013, ROJ);
      G.pieza(caja(0.17, 0.15, 0.36, 0.06), MATE, [1.9, 0.56, s * 0.72], [0, s * 0.3, 0]); G.pieza(caja(0.13, 0.13, 0.34, 0.05), MATE, [-1.97, 0.55, s * 0.66], [0, s * -0.16, 0]);
    }
    G.pieza(caja(0.19, 0.17, 1.24, 0.065), MATE, [1.935, 0.56, 0]); G.pieza(caja(0.15, 0.15, 1.2, 0.055), MATE, [-1.99, 0.55, 0]); G.pieza(caja(0.5, 0.03, 0.62, 0.014), HIE, [1.72, 0.45, 0], [0, 0, 0.42]);
    G.pieza(cil(0.058, 0.26), ACE, [1.95, 0.705, 0], MZ); for (const s of [-1, 1]) G.pieza(cil(0.085, 0.045), NEG, [1.95, 0.705, s * 0.15], MZ); G.pieza(caja(0.014, 0.1, 0.42, 0.005), PLA, [2.035, 0.565, 0]);
    tubo(G, [[1.95, 0.6, 0.34], [2.0, 0.84, 0.31], [1.985, 0.93, 0.2], [1.985, 0.93, -0.2], [2.0, 0.84, -0.31], [1.95, 0.6, -0.34]], 0.024, NEG);   // la defensa

    // ---- la bañera: costado, esquina redonda y portón en una sola piel, con el hueco de la puerta y el canto doblado hacia dentro
    const PL = []; for (const x of pasos(0.56, -1.73, Q(0.035, 0.08))) PL.push([x, 0.765]); for (let i = 1; i <= Q(8, 5); i++) { const a = i / Q(8, 5) * Math.PI / 2; PL.push([-1.73 - 0.15 * Math.sin(a), 0.615 + 0.15 * Math.cos(a)]); } for (const z of pasos(0.6, 0, 0.12).slice(1)) PL.push([-1.88, z]);
    const arc = RU + 0.1, borde = x => 0.83 + 0.37 * smooth(0.34, 0.54, x) + 0.35 * smooth(-0.36, -0.62, x), bajo = x => { const d = Math.abs(x + EJE), e = Math.abs(x - EJE); return Math.max(0.55, d < arc ? RU + Math.sqrt(arc * arc - d * d) : 0, e < arc ? RU + Math.sqrt(arc * arc - e * e) : 0); };
    const B = PL.map(([x, z], i) => {
      const p = PL[Math.max(0, i - 1)], q = PL[Math.min(PL.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(p[1] - q[1]) / l, nz = (p[0] - q[0]) / l, y0 = bajo(x), y1 = borde(x);   // (nx, nz) mira hacia fuera
      const f = (d, y) => V3(x + nx * d, y, i === PL.length - 1 ? 0 : z + nz * d), F = [f(-0.03, y0), f(-0.006, y0 + 0.004)]; for (const v of [0.12, 0.35, 0.6, 0.85]) F.push(f(0.016 * Math.sin(v * Math.PI), lerp(y0, y1, v))); for (let k = 0; k <= Q(5, 3); k++) { const a = k / Q(5, 3) * Math.PI; F.push(f(-0.022 + 0.022 * Math.cos(a), y1 - 0.01 + 0.022 * Math.sin(a))); } F.push(f(-0.046, Math.min(y1 - 0.03, 0.8)), f(-0.05, 0.62)); return F;
    });
    const nB = B[0].length; { const fuera = B.map(f => f.slice(0, nB - 2)), dentro = B.map(f => f.slice(nB - 3)); G.piel(fuera, () => CH, V3(-0.65, 0.75, 0)); G.piel(dentro.map(f => f.map(p => p)), () => CH, V3(-0.65, 4, 0)); for (const f of dentro) f.reverse(); }
    for (const s of [-1, 1]) {   // la cara de dentro, que se ve por el hueco
      G.pieza(caja(1.24, 0.5, 0.03, 0.012), MATE, [-1.24, 0.87, s * 0.705]); G.pieza(caja(0.66, 0.24, 0.13, 0.05), MATE, [-1.25, 0.86, s * 0.63]);
      G.pieza(caja(0.05, 0.17, 0.1, 0.02), ROJ, [-1.875, 0.98, s * 0.655]); G.pieza(caja(0.052, 0.05, 0.09, 0.018), AMB, [-1.877, 0.865, s * 0.655]); G.pieza(caja(0.03, 0.27, 0.13, 0.014), NEG, [-1.862, 0.945, s * 0.655]);
    }
    G.pieza(caja(0.02, 0.05, 0.16, 0.009), NEG, [-1.9, 1.05, 0.42]); G.pieza(caja(0.014, 0.1, 0.4, 0.005), PLA, [-2.07, 0.56, 0.3]); G.pieza(cil(0.055, 0.02, Q(20, 10)), NEG, [-1.56, 1.06, 0.782], MZ);
    G.pieza(caja(2.44, 0.05, 1.46, 0.02), MATE, [-0.63, 0.61, 0]); G.pieza(caja(0.05, 0.56, 1.4, 0.02), MATE, [0.57, 0.86, 0]);

    // ---- las aletas: nacen de la chapa, abrazan la rueda y rematan en un labio de plástico negro
    const aleta = (cx, zi, a0, a1) => {
      const A = pasos(a0, a1, Q(0.1, 0.22)), W = [0, 0.15, 0.4, 0.62, 0.66, 0.85, 0.96, 1, 0.99], H = [0.02, 0.016, 0.012, 0.006, 0.014, 0.01, -0.004, -0.03, -0.065], n = 3.2;
      const f = (a, w, h) => { const c = Math.cos(a), s = Math.sin(a), r = (0.535 + h) / Math.pow(Math.pow(Math.abs(c), n) + Math.pow(Math.abs(s), n), 1 / n), e = Math.sin((a - a0) / (a1 - a0) * Math.PI); return V3(cx + c * r * 1.02, RU + 0.02 + s * r, zi + (0.965 - zi) * w * lerp(0.93, 1, Math.pow(Math.max(0, e), 0.3))); };
      G.piel(A.map(a => W.map((w, i) => f(a, w, H[i]))), (i, j) => j < 3 ? CH : NEG, V3(cx, RU, 0.7)); G.piel(A.map(a => [0, 0.3, 0.6, 0.97].map(w => f(a, w, -0.02))).reverse(), () => HUE, V3(cx, RU + 4, 0.7));
    };
    aleta(EJE, 0.6, 0.16, Math.PI - 0.12); aleta(-EJE, 0.72, 0.12, Math.PI - 0.16);
    for (const s of [-1, 1]) for (const cx of [EJE, -EJE]) G.pieza(caja(0.9, 0.5, 0.02, 0.008), HUE, [cx, 0.72, s * (cx > 0 ? 0.5 : 0.56)]);   // el fondo del paso de rueda
    for (const s of [-1, 1]) { tubo(G, [[0.7, 0.5, s * 0.74], [0.64, 0.42, s * 0.92], [0.5, 0.41, s * 0.95], [-0.5, 0.41, s * 0.95], [-0.64, 0.42, s * 0.92], [-0.7, 0.5, s * 0.74]], 0.034, NEG); for (const x of [-0.3, 0.3]) G.pieza(caja(0.4, 0.02, 0.1, 0.008), HIE, [x, 0.446, s * 0.945]); }   // estriberas

    // ---- parabrisas, barras antivuelco, baca, barra de luces, retrovisores, respiradero y antena
    const marco = (P, r, m) => tubo(G, P, r, m, Q(9, 6), 0.22);
    marco([[0.565, 1.17, 0.7], [0.53, 1.36, 0.695], [0.415, 1.9, 0.66], [0.4, 1.955, 0.6], [0.4, 1.96, 0], [0.4, 1.955, -0.6], [0.415, 1.9, -0.66], [0.53, 1.36, -0.695], [0.565, 1.17, -0.7]], 0.031, NEG); G.pieza(caja(0.1, 0.07, 1.46, 0.03), NEG, [0.565, 1.21, 0]);
    for (const [x, y] of [[-0.55, 2.01], [-1.7, 1.94]]) marco([[x, 0.8, 0.68], [x, 1.2, 0.68], [x, y - 0.13, 0.66], [x, y, 0.54], [x, y, 0], [x, y, -0.54], [x, y - 0.13, -0.66], [x, 1.2, -0.68], [x, 0.8, -0.68]], 0.036, NEG);
    for (const s of [-1, 1]) {
      marco([[0.41, 1.935, s * 0.62], [-0.1, 1.985, s * 0.61], [-0.55, 1.99, s * 0.6], [-1.1, 1.975, s * 0.6], [-1.7, 1.92, s * 0.6]], 0.03, NEG); G.pieza(cil(0.046, 0.5, Q(12, 7)), MATE, [-0.05, 1.98, s * 0.61], MX); marco([[-0.55, 1.62, s * 0.67], [-1.1, 1.36, s * 0.68], [-1.66, 1.18, s * 0.68]], 0.026, NEG);
      tubo(G, [[0.6, 1.28, s * 0.74], [0.6, 1.32, s * 0.86], [0.57, 1.36, s * 0.93]], 0.013, NEG); G.pieza(caja(0.085, 0.17, 0.2, 0.038), CH, [0.545, 1.4, s * 0.98], [0, s * 0.12, 0]); G.pieza(caja(0.01, 0.13, 0.16, 0.004), pinta(0x8fa3ad, 0.03, 0.9), [0.501, 1.4, s * 0.978], [0, s * 0.12, 0]);
      for (const x of [0.4, -0.55, -1.7]) tubo(G, [[x, 1.96, s * 0.56], [x, 2.15, s * 0.66]], 0.016, NEG);
    }
    { const y = 2.16; marco([[0.38, y, 0.68], [-0.6, y, 0.68], [-1.68, y, 0.68], [-1.78, y, 0.58], [-1.78, y, 0], [-1.78, y, -0.58], [-1.68, y, -0.68], [-0.6, y, -0.68], [0.38, y, -0.68], [0.48, y, -0.58], [0.48, y, 0], [0.48, y, 0.58], [0.38, y, 0.68]], 0.022, NEG); for (let x = 0.3; x > -1.75; x -= Q(0.225, 0.4)) G.pieza(caja(0.05, 0.016, 1.34, 0.007), MATE, [x, 2.135, 0]); }
    G.pieza(caja(0.075, 0.085, 1.06, 0.03), NEG, [0.53, 2.08, 0]); for (let i = 0; i < 10; i++) G.pieza(caja(0.02, 0.05, 0.085, 0.01), FARO, [0.566, 2.08, -0.459 + i * 0.102]);
    tubo(G, [[1.0, 1.0, 0.75], [0.74, 1.13, 0.785], [0.62, 1.3, 0.78], [0.5, 1.88, 0.745], [0.5, 2.02, 0.745]], 0.034, NEG, Q(12, 7)); G.pieza(caja(0.13, 0.11, 0.1, 0.035), NEG, [0.525, 2.06, 0.745]); tubo(G, [[0.72, 1.19, -0.62], [0.68, 1.8, -0.625], [0.6, 2.62, -0.63]], 0.0055, NEG, 5);

    // ---- por dentro: salpicadero con relojes, palancas y asientos con forma
    G.pieza(caja(0.24, 0.26, 1.4, 0.085), MATE, [0.47, 1.1, 0]); G.pieza(caja(0.16, 0.05, 1.34, 0.02), CH, [0.4, 1.02, 0]); for (const [z, r] of [[-0.44, 0.05], [-0.29, 0.05], [-0.02, 0.034], [0.07, 0.034]]) { G.pieza(cil(r, 0.02), ACE, [0.348, 1.135, z], MX); G.pieza(cil(r * 0.86, 0.022), HUE, [0.346, 1.135, z], MX); }
    G.pieza(caja(0.62, 0.14, 0.2, 0.05), MATE, [0.05, 0.69, 0]); tubo(G, [[0.12, 0.74, 0], [0.09, 0.98, 0.01]], 0.011, ACE); G.pieza(bola, HUE, [0.088, 1.0, 0.01], [0, 0, 0], [0.028, 0.032, 0.028]); tubo(G, [[0.235, 1.235, -0.36], [0.44, 1.14, -0.36]], 0.022, NEG);
    const asiento = z => {
      G.pieza(caja(0.52, 0.15, 0.34, 0.06), PIEL, [-0.27, 0.85, z]); G.pieza(caja(0.12, 0.6, 0.33, 0.055), PIEL, [-0.555, 1.19, z], [0, 0, 0.16]); for (const s of [-1, 1]) { G.pieza(caja(0.5, 0.16, 0.09, 0.043), PIEL2, [-0.27, 0.875, z + s * 0.2], [s * 0.12, 0, 0]); G.pieza(caja(0.17, 0.54, 0.085, 0.04), PIEL2, [-0.525, 1.18, z + s * 0.195], [0, 0, 0.16]); }
      G.pieza(caja(0.1, 0.17, 0.25, 0.048), PIEL, [-0.625, 1.6, z], [0, 0, 0.12]); for (const s of [-1, 1]) G.pieza(cil(0.009, 0.14, 8), ACE, [-0.61, 1.5, z + s * 0.06], [0, 0, 0.14]); G.pieza(caja(0.42, 0.16, 0.36, 0.03), HUE, [-0.27, 0.71, z]);
    }; asiento(-0.36); asiento(0.36);
    G.pieza(caja(0.44, 0.16, 1.02, 0.06), PIEL, [-1.2, 0.86, 0]); for (const z of [-0.26, 0.26]) G.pieza(caja(0.13, 0.46, 0.49, 0.055), PIEL, [-1.45, 1.1, z], [0, 0, 0.14]);

    // ---- los bajos: largueros, ejes, muelles y escape
    for (const s of [-1, 1]) G.pieza(caja(3.7, 0.12, 0.09, 0.03), HIE, [0, 0.5, s * 0.36]);
    for (const x of [EJE, -EJE]) { G.pieza(cil(0.045, 1.34), HIE, [x, RU, 0], MZ); G.pieza(bola, HIE, [x, RU, x > 0 ? 0.2 : 0], [0, 0, 0], [0.13, 0.13, 0.15]); for (const s of [-1, 1]) { const P = [], n = Q(40, 24); for (let i = 0; i <= n; i++) { const t = i / n, w = t * TAU * 5; P.push(V3(x + Math.cos(w) * 0.055, RU + 0.04 + t * 0.3, s * 0.46 + Math.sin(w) * 0.055)); } G.pieza(new T.TubeGeometry(new T.CatmullRomCurve3(P), n, 0.011, 5), ROJ); tubo(G, [[x - 0.13, RU, s * 0.5], [x - 0.17, 0.82, s * 0.47]], 0.024, ACE); tubo(G, [[x, RU - 0.03, s * 0.42], [x - Math.sign(x) * 0.62, 0.47, s * 0.36]], 0.026, HIE); } }
    G.pieza(cil(0.026, 1.7, Q(12, 7)), HIE, [-0.2, 0.42, -0.2], MX); G.pieza(cil(0.075, 0.46), ACE, [-1.55, 0.47, -0.3], MX); tubo(G, [[-1.78, 0.46, -0.32], [-1.95, 0.42, -0.45], [-2.05, 0.42, -0.5]], 0.03, ACE);
    return G.hecha();
  }

  // ---- la rueda: neumático de barro con tacos en dos filas y en el hombro, llanta de seis radios con aro atornillado
  function rueda() {
    const G = new Malla(), r = RU - 0.018, w = 0.27, P = [[0.58, -0.40], [0.63, -0.49], [0.78, -0.53], [0.92, -0.49], [0.975, -0.38], [0.985, 0], [0.975, 0.38], [0.92, 0.49], [0.78, 0.53], [0.63, 0.49], [0.58, 0.40]], g = new T.LatheGeometry(P.map(p => new T.Vector2(p[0] * r, p[1] * w)), Q(44, 20)); g.rotateX(Math.PI / 2); G.pieza(g, GOMA);
    const eul = m => { const e = new T.Euler().setFromRotationMatrix(m); return [e.x, e.y, e.z]; }, R = (a, f, b) => eul(new T.Matrix4().makeRotationZ(a).multiply(new T.Matrix4()[f](b))), n = Q(22, 15), taco = new T.BoxGeometry(0.03, 0.062, 0.086), hombro = new T.BoxGeometry(0.05, 0.056, 0.03);
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const a = (i + (s > 0 ? 0.5 : 0)) / n * TAU; G.pieza(taco, GOMA, [Math.cos(a) * r * 0.995, Math.sin(a) * r * 0.995, s * 0.056], R(a, 'makeRotationX', s * 0.32)); G.pieza(hombro, GOMA, [Math.cos(a + 0.1) * r * 0.945, Math.sin(a + 0.1) * r * 0.945, s * 0.128], R(a + 0.1, 'makeRotationY', -s * 0.55)); }
    for (const s of [-1, 1]) {
      G.pieza(new T.TorusGeometry(r * 0.585, 0.017, Q(8, 5), Q(36, 18)), LLA, [0, 0, s * w * 0.41]); G.pieza(new T.CylinderGeometry(r * 0.58, r * 0.46, 0.07, Q(32, 16), 1, true), HIE, [0, 0, s * w * 0.29], [s * Math.PI / 2, 0, 0]); G.pieza(cil(r * 0.47, 0.014, Q(28, 14)), HUE, [0, 0, s * w * 0.13], MZ);
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, c = Math.cos(a), d = Math.sin(a); G.pieza(caja(0.17, 0.062, 0.034, 0.014), LLA, [c * r * 0.37, d * r * 0.37, s * w * 0.27], [0, 0, a]); if (!LIG) G.pieza(caja(0.1, 0.02, 0.012, 0.005), HUE, [c * r * 0.42, d * r * 0.42, s * (w * 0.27 + 0.016)], [0, 0, a]); }
      G.pieza(cil(r * 0.17, 0.05), LLA, [0, 0, s * w * 0.28], MZ); G.pieza(cil(r * 0.1, 0.03), NEG, [0, 0, s * (w * 0.28 + 0.03)], MZ); if (!LIG) for (let i = 0; i < 18; i++) { const a = (i + 0.5) / 18 * TAU; G.pieza(cil(0.007, 0.012, 6), ACE, [Math.cos(a) * r * 0.585, Math.sin(a) * r * 0.585, s * (w * 0.41 + 0.018)], MZ); }
    }
    return G.hecha();
  }

  // ---- se cambian las piezas; el volante, el cristal, las bolsas y todo lo que se mueve siguen siendo los del juego
  const m = JEEP.m, k = m.g.children, cambios = [], pon = (grupo, viejas, geo) => { const o = new T.Mesh(geo, mat); o.castShadow = o.receiveShadow = true; o.visible = false; grupo.add(o); cambios.push([viejas, o]); return o; };
  const gR = rueda(), repuesto = k.find(o => o.isMesh && o.geometry === m.wheels[0].children[0].geometry), gC = carroceria(); pon(m.g, [k[0], k[1], k[2]], gC);
  for (const w of m.wheels) pon(w, [w.children[0]], gR); if (repuesto) { const o = pon(m.g, [repuesto], gR); o.position.copy(repuesto.position); o.rotation.copy(repuesto.rotation); }
  MAQ.al(n => { for (const [V, o] of cambios) { o.visible = n > 0; for (const v of V) v.visible = !(n > 0); } });
  MAQ.info.todoterreno = { carroceria: gC.attributes.position.count / 3, rueda: gR.attributes.position.count / 3 };
})();
