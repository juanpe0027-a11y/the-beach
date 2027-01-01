'use strict';
// =====================================================================================
//  EL ESCARABAJO DE TREPAR: carrocería negra de escarabajo, recortada por abajo, subida sobre ruedas enormes de barro. Brazos, manguetas y estribos
//  morados, amortiguadores largos con el pie dorado, luz morada dentro y los dos faros redondos blancos azulados. Sin marcas ni letras.
//  La carrocería son dos superficies: la baja (capó, costados y cola) y la cúpula de los cristales, con las ventanas recortadas en la misma curva.
//  Ejes: +X = hacia delante, +Z = su derecha, y = 0 en el suelo. Las ruedas salen de trepador-modelo.js. Lo conduce trepador.js.
// =====================================================================================
const ESCARA = (() => {
  const { rb, bar, cil, mB, mS, MZ, MX } = COCHES, { piel, tubo } = FORMAS, Q = (a, b) => (IS_MOBILE ? b : a);
  const NEG = 0x131416, MATE = 0x202326, MOR = 0x9a24b8, MOR2 = 0x6c1690, ORO = 0xc9973a, ACE = 0x9aa0a5, CRO = 0xd3d8dc;
  const AX = 1.42, TK = 0.92, RAD = 0.56, CX = -0.35, BY = 1.5, CROWN = 0.63, E = 2.8;
  const pot = (c, e) => Math.sign(c) * Math.pow(Math.abs(c), 2 / e);
  // ---- las dos superficies. t da la vuelta al coche: 0 es delante, media vuelta es atrás
  const talle = t => [CX + (Math.cos(t) > 0 ? 0.95 : 1.36) * pot(Math.cos(t), E), 0.645 * pot(Math.sin(t), E)];
  const redon = t => {   // lo cuadrada que es la cúpula: los costados, rectos; el culo, una sola curva
    const c = Math.cos(t);
    return c > 0 ? lerp(3.1, 2.5, c * c) : lerp(3.1, 1.8, c * c);
  };
  const cupula = (t, f, o = 0) => {   // f: lo alto, de 0 (la cintura) a 1 (lo más alto)
    const [x, z] = talle(t), p = redon(t), H = Math.pow(Math.max(0, 1 - Math.pow(f, p)), 1 / p);
    return [CX + 0.1 * f + (x - CX) * H * (1 + o), BY + CROWN * f * (1 + o * 0.5), z * H * (1 + o)];
  };
  const baja = (t, w, o = 0) => {   // w: de la cintura (0) al borde de abajo (1)
    const [x, z] = talle(t), c = Math.cos(t), a = w * Math.PI / 2, X = CX + (c > 0 ? 1.9 : 1.47) * pot(c, 2.5);
    const Z = 0.7 * pot(Math.sin(t), 2.5) * (1 - 0.34 * smooth(0.6, 1.6, X)) * (1 - 0.24 * smooth(-1.05, -1.8, X));
    const k = Math.sin(a), y = lerp(0.9, c > 0 ? 1.0 : 0.98, c * c);
    return [lerp(x, X, k) * (1 + o * 0.5), lerp(y, BY, Math.pow(Math.max(0, Math.cos(a)), lerp(1.05, c > 0 ? 0.74 : 0.85, c * c))) + o * 0.4, lerp(z, Z, k) * (1 + o)];
  };
  const tDe = x => Math.acos(clamp(pot((x - CX) / (x > CX ? 0.95 : 1.36), 4 / E), -1, 1));   // qué vuelta cae en esa x, por la derecha
  const tuboP = (P, r, n = Q(28, 14)) => tubo(P, () => r, n, Q(10, 7));
  // un trozo de cúpula entre dos vueltas con su ventana: el marco, el cristal y la goma
  function ventana(P, G, N, t0, t1, f0, f1, mt, mf, ex = 4) {
    const pt = (a, b, o) => cupula(lerp(t0, t1, (a + 1) / 2), lerp(f0, f1, (b + 1) / 2), o);
    const fuera = u => {
      const q = (u % 1) * 4, i = Math.floor(q), k = (q - i) * 2 - 1;
      return [[1, k], [-k, 1], [-1, -k], [k, -1]][i];
    };
    const hueco = u => {
      const [a, b] = fuera(u), l = Math.pow(Math.abs(a) ** ex + Math.abs(b) ** ex, -1 / ex);
      return [a * l * mt, b * l * mf];
    };
    P.push([piel(Q(64, 40), 3, (u, v) => {
      const a = fuera(u), b = hueco(u);
      return pt(lerp(a[0], b[0], v), lerp(a[1], b[1], v));
    }), 0xffffff]);
    G.push([piel(Q(40, 24), 5, (u, v) => {
      const b = hueco(u);
      return pt(b[0] * v, b[1] * v, -0.004);
    }), 0xffffff]);
    const n = Q(48, 32), L = [];
    for (let i = 0; i <= n; i++) L.push(pt(...hueco(i / n), 0.003));
    N.push([tubo(L, () => 0.011, Q(96, 48), 6), 0x0a0a0b]);
  }
  // una aleta recortada: un arco ancho que nace del costado y cae redondo por fuera
  function aleta(P, N, x, y, rx, ry, a0, a1, zi, zo, s) {
    const pt = (u, v) => {
      const a = lerp(a0, a1, u), k = v * Math.PI / 2, m = 1 + 0.17 * Math.cos(k), fin = 1 - 0.12 * smooth(0.75, 1, u);
      return [x + Math.cos(a) * rx * m, y + Math.sin(a) * ry * m, s * lerp(zi, zo * fin, Math.pow(Math.sin(k), 0.85))];
    };
    P.push([piel(Q(40, 22), Q(12, 8), pt), 0xffffff]);
    const L = [];
    for (let i = 0; i <= 24; i++) L.push(pt(i / 24, 1));
    P.push([tubo(L, () => 0.014, Q(40, 24), 7), 0xffffff]);
  }
  function carroceria() {
    const P = [], N = [], S = [], G = [], M = [], F = [];   // chapa, negro mate, brillante, cristal, morado y lo que luce
    // ---- la baja
    P.push([piel(Q(120, 72), Q(26, 16), (u, v) => baja(u * TAU, v)), 0xffffff]);
    // ---- la cúpula: la cintura, los marcos con sus ventanas y el techo
    const f0 = 0.05, f1 = 0.84, A = 0.9, B = tDe(-0.5), C = tDe(-1.22);
    P.push([piel(Q(110, 64), 2, (u, v) => cupula(u * TAU, v * f0)), 0xffffff]);
    ventana(P, G, N, -A, A, f0, f1, 0.94, 0.92, 5.5);
    for (const s of [1, -1]) {
      ventana(P, G, N, s * A, s * B, f0, f1, 0.92, 0.9, 5);
      ventana(P, G, N, s * B, s * C, f0, f1, 0.88, 0.86, 3.6);
    }
    ventana(P, G, N, C, TAU - C, f0, f1, 0.52, 0.62, 3.2);
    P.push([piel(Q(110, 64), Q(16, 10), (u, v) => {
      const t = u * TAU, p = redon(t), a = lerp(Math.asin(Math.pow(f1, p / 2)), Math.PI / 2, v);
      return cupula(t, Math.pow(Math.sin(a), 2 / p));
    }), 0xffffff]);
    // ---- los nervios del capó, que se juntan hacia el morro, y su junta
    const capo = (z0, z1, r, o) => {
      const L = [];
      for (let i = 0; i <= 14; i++) {
        const w = lerp(0.04, 0.97, i / 14), zz = lerp(z0, z1, Math.pow(i / 14, 0.9));
        let a = 0, b = Math.sign(z0 || 1) * 1.2;   // la vuelta en la que la chapa pasa por esa z
        for (let k = 0; k < 18; k++) {
          const m = (a + b) / 2;
          if (Math.abs(baja(m, w)[2]) < Math.abs(zz)) a = m;
          else b = m;
        }
        L.push(baja(a, w, o));
      }
      return tubo(L, u => r * Math.min(1, 6 * u + 0.25, 6 * (1 - u) + 0.3), Q(34, 20), 8);
    };
    for (const s of [-1, 1]) {
      P.push([capo(s * 0.17, s * 0.1, 0.02, -0.004), 0xffffff]);
      P.push([capo(s * 0.44, s * 0.2, 0.012, 0), 0xffffff]);
    }
    P.push([capo(0.0001, 0.0001, 0.012, -0.002), 0xffffff]);
    // ---- puertas: la raya, el tirador y la bisagra
    for (const s of [-1, 1]) {
      const L = [[0.42, 0.06], [0.43, 0.5], [0.38, 0.8], [0.25, 0.93], [-0.35, 0.93], [-0.47, 0.8], [-0.5, 0.45], [-0.5, 0.06]].map(([x, w]) => {
        let a = 0.3, b = Math.PI - 0.3;
        for (let k = 0; k < 18; k++) {
          const m = (a + b) / 2;
          if (baja(m, w)[0] > x) a = m;
          else b = m;
        }
        const q = baja(a, w, 0.003);
        return [q[0], q[1], q[2] * s];
      });
      N.push([tubo(L, () => 0.006, Q(50, 28), 6), 0x000000]);
      N.push([tuboP([[-0.27, 1.43, s * 0.668], [-0.28, 1.435, s * 0.7], [-0.38, 1.435, s * 0.7], [-0.4, 1.43, s * 0.668]], 0.011, 12), 0x2b2e31]);
      // ---- las aletas, la raja de atrás y el retrovisor
      aleta(P, N, 1.06, 0.98, 0.58, 0.41, 0.34, Math.PI + 0.1, 0.34, 0.84, s);
      aleta(P, N, -1.3, 1.0, 0.55, 0.42, -0.05, Math.PI - 0.75, 0.44, 0.86, s);
      N.push([tuboP([[0.38, 1.56, s * 0.62], [0.42, 1.6, s * 0.74], [0.42, 1.63, s * 0.8]], 0.009, 10), NEG]);
      P.push([new T.SphereGeometry(0.075, Q(20, 12), Q(14, 9)), 0xffffff, [0.43, 1.68, s * 0.83], [0, 0, 0], [0.45, 0.85, 1.1]]);
      // ---- el faro: la barquilla que sale del capó, el aro y la lente encendida
      const fa = (r, x) => [r, x], an = [0, 0, -Math.PI / 2 - 0.12];
      P.push([new T.LatheGeometry([fa(0.001, -0.34), fa(0.045, -0.3), fa(0.09, -0.2), fa(0.116, -0.08), fa(0.124, 0), fa(0.12, 0.015), fa(0.106, 0.012)].map(q => new T.Vector2(...q)), Q(34, 20)), 0xffffff, [1.47, 1.245, s * 0.27], an]);
      S.push([new T.TorusGeometry(0.108, 0.009, 8, Q(36, 22)), CRO, [1.482, 1.243, s * 0.27], [0, Math.PI / 2, 0.0]]);
      F.push([new T.SphereGeometry(0.104, Q(26, 16), 10, 0, TAU, 0, Math.PI / 2), 0xd9ecff, [1.468, 1.244, s * 0.27], an, [1, 0.34, 1]],
        [new T.TorusGeometry(0.086, 0.009, 6, Q(30, 18)), 0x5fb0ff, [1.492, 1.241, s * 0.27], [0, Math.PI / 2, 0]]);
      // pilotos redondos, en la aleta de atrás
      S.push([new T.SphereGeometry(0.05, 18, 10, 0, TAU, 0, Math.PI / 2), 0xd01820, [-1.69, 1.2, s * 0.5], [0, 0, Math.PI / 2], [1, 0.5, 1]], [new T.TorusGeometry(0.05, 0.007, 6, 22), CRO, [-1.69, 1.2, s * 0.5], [0, Math.PI / 2, 0]]);
    }
    // ---- la tapa del motor con sus rejillas, y el escape subido
    for (let i = 0; i < 7; i++) {
      const w = 0.16 + i * 0.05, L = [-0.2, -0.1, 0, 0.1, 0.2].map(d => baja(Math.PI + d, w, 0.003));
      N.push([tubo(L, () => 0.009, 12, 6), 0x000000]);
    }
    N.push([tuboP([[-1.5, 0.82, 0.12], [-1.82, 0.84, 0.14], [-1.98, 0.95, 0.15], [-2.02, 1.2, 0.15]], 0.038, 20), 0x3a3d40], [tuboP([[-2.02, 1.2, 0.15], [-2.03, 1.42, 0.15]], 0.052, 6), 0x1c1e20]);
    // ---- el bastidor: dos largueros, travesaños, cubrecárter, paragolpes de tubo con su aro y estribos
    for (const s of [-1, 1]) {
      N.push([tuboP([[1.74, 0.9, s * 0.25], [1.2, 0.9, s * 0.27], [0.75, 0.78, s * 0.32], [-0.7, 0.78, s * 0.32], [-1.1, 0.88, s * 0.28], [-1.8, 0.9, s * 0.25]], 0.036, 34), NEG]);
      for (const f of [1, -1]) N.push([tuboP([[f * 1.18, 0.9, s * 0.29], [f * 1.26, 1.15, s * 0.36], [f * 1.3, 1.34, s * 0.34]], 0.026, 12), NEG]);   // las torres de los amortiguadores
      N.push([tuboP([[0.62, 0.86, s * 0.34], [0.56, 0.82, s * 0.7], [0.4, 0.8, s * 0.81], [-0.55, 0.8, s * 0.81], [-0.72, 0.82, s * 0.7], [-0.78, 0.86, s * 0.34]], 0.028, 32), NEG]);
      N.push([tuboP([[0.44, 0.93, s * 0.66], [0.4, 0.9, s * 0.74], [-0.56, 0.9, s * 0.74], [-0.6, 0.93, s * 0.66]], 0.02, 22), NEG]);
      for (const x of [0.25, -0.1, -0.45]) N.push(bar([x, 0.8, s * 0.81], [x, 0.9, s * 0.73], 0.014, NEG));
      M.push([rb(0.3, 0.075, 0.03, 0.012), MOR, [1.33, 0.9, s * 0.305]], [rb(0.3, 0.075, 0.03, 0.012), MOR, [-1.33, 0.9, s * 0.305]], [rb(0.9, 0.05, 0.02, 0.01), MOR2, [0, 0.8, s * 0.36]]);
      N.push([cil(0.03, 0.05, 12), 0xb02020, [1.79, 0.84, s * 0.2], MX]);
    }
    N.push([rb(1.5, 0.05, 0.62, 0.02), MATE, [0, 0.76, 0]], [rb(0.5, 0.22, 0.34, 0.06), 0x26292c, [1.05, 0.98, 0]], [rb(0.5, 0.3, 0.42, 0.08), 0x26292c, [-1.25, 1.02, 0]]);
    N.push([tuboP([[1.55, 0.94, -0.62], [1.78, 0.93, -0.5], [1.86, 0.92, -0.3], [1.86, 0.92, 0.3], [1.78, 0.93, 0.5], [1.55, 0.94, 0.62]], 0.03, 34), NEG],
      [tuboP([[1.86, 0.92, -0.27], [1.84, 1.03, -0.23], [1.83, 1.06, -0.16], [1.83, 1.06, 0.16], [1.84, 1.03, 0.23], [1.86, 0.92, 0.27]], 0.024, 26), NEG],
      [tuboP([[1.74, 0.8, -0.3], [1.82, 0.79, -0.2], [1.82, 0.79, 0.2], [1.74, 0.8, 0.3]], 0.022, 18), NEG]);
    M.push([cil(0.06, 0.24, 20), MOR, [1.72, 0.95, 0], MZ], [cil(0.082, 0.02, 20), 0x1c1e20, [1.72, 0.95, 0.125], MZ], [cil(0.082, 0.02, 20), 0x1c1e20, [1.72, 0.95, -0.125], MZ]);   // el cabrestante
    N.push([tuboP([[-1.7, 0.92, -0.55], [-1.9, 0.9, -0.42], [-1.94, 0.9, 0], [-1.9, 0.9, 0.42], [-1.7, 0.92, 0.55]], 0.03, 26), NEG]);
    // ---- por dentro: suelo, salpicadero redondo, asientos, barras y la tira morada
    N.push([rb(1.75, 0.04, 1.16, 0.02), 0x151618, [-0.3, 0.95, 0]], [FORMAS.cuerpo([[-0.56, 0, 0.1, 0.05, 0.05], [-0.5, 0, 0.13, 0.08, 0.07], [0.5, 0, 0.13, 0.08, 0.07], [0.56, 0, 0.1, 0.05, 0.05]], Q(18, 10), Q(18, 12)), 0x1a1b1e, [0.46, 1.44, 0], [0, Math.PI / 2, 0]]);
    for (const z of [-0.31, 0.31]) {
      N.push([FORMAS.cuerpo([[-0.52, 1.14, 0.18, 0.07, 0.1], [-0.46, 1.15, 0.225, 0.085, 0.1], [-0.16, 1.16, 0.23, 0.09, 0.1], [-0.02, 1.16, 0.22, 0.08, 0.1], [0.03, 1.14, 0.18, 0.04, 0.07]], Q(12, 7), Q(16, 9)), 0x1f2023, [0, 0.04, z]],
        [FORMAS.cuerpo([[0, 0, 0.18, 0.05, 0.05], [0.06, 0, 0.22, 0.075, 0.07], [0.35, 0, 0.215, 0.075, 0.065], [0.52, 0, 0.17, 0.06, 0.055], [0.62, 0, 0.11, 0.03, 0.03]], Q(12, 7), Q(16, 9)), 0x1f2023, [-0.47, 1.22, z], [0, 0, Math.PI / 2 + 0.17]]);
      M.push([rb(0.02, 0.36, 0.06, 0.008), MOR, [-0.47, 1.42, z], [0, 0, 0.17]]);
    }
    M.push([tuboP([[-0.66, 0.95, -0.54], [-0.66, 1.55, -0.52], [-0.64, 1.88, -0.42], [-0.62, 2.0, -0.3], [-0.62, 2.0, 0.3], [-0.64, 1.88, 0.42], [-0.66, 1.55, 0.52], [-0.66, 0.95, 0.54]], 0.026, Q(40, 24)), MOR2]);
    F.push([tuboP([[0.3, 1.36, -0.5], [0.34, 1.37, 0], [0.3, 1.36, 0.5]], 0.008, 12), 0xe05cff], [tuboP([[-0.64, 1.9, -0.36], [-0.62, 1.965, -0.2], [-0.62, 1.965, 0.2], [-0.64, 1.9, 0.36]], 0.008, 14), 0xe05cff]);
    return { P: mergeParts(P), N: mergeParts(N), S: mergeParts(S), G: mergeParts(G), M: mergeParts(M), F: mergeParts(F) };
  }
  // ---- lo que va con cada eje: la funda negra, el diferencial, las manguetas moradas y la barra de la dirección
  const puente = f => mergeParts([[cil(0.05, 2 * TK - 0.4, 14), 0x17191b, [0, 0, 0], MZ], [new T.SphereGeometry(0.14, Q(18, 12), Q(14, 9)), 0x1c1e21, [0, 0, f * 0.12], [0, 0, 0], [0.95, 1.08, 0.82]],
    [cil(0.1, 0.03, 18), ACE, [f * 0.122, 0, f * 0.12], MX],
    ...[-1, 1].flatMap(s => [[new T.SphereGeometry(0.088, 16, 12), MOR, [0, 0, s * (TK - 0.25)]], [cil(0.1, 0.05, 18), MOR2, [0, 0, s * (TK - 0.2)], MZ], [rb(0.07, 0.24, 0.06, 0.02), MOR, [0, 0, s * (TK - 0.27)]],
      [rb(0.07, 0.13, 0.05, 0.018), MOR, [0, 0.05, s * 0.52]]]),
    ...(f > 0 ? [bar([0.15, 0.03, -TK + 0.28], [0.15, 0.03, TK - 0.28], 0.018, 0x202326)] : [])]);
  // de alto 1, de abajo arriba: el pie dorado, el vástago, el muelle negro y el depósito
  const amor = (() => {
    const L = [], v = 9, n = Q(150, 90);
    for (let i = 0; i <= n; i++) L.push([Math.cos(i / n * v * TAU) * 0.052, 0.2 + 0.58 * i / n, Math.sin(i / n * v * TAU) * 0.052]);
    return mergeParts([[new T.SphereGeometry(0.034, 12, 9), ORO, [0, 0.02, 0]], [cil(0.03, 0.13, 14), ORO, [0, 0.1, 0]], [cil(0.056, 0.025, 16), ORO, [0, 0.19, 0]], [cil(0.015, 0.4, 10), CRO, [0, 0.36, 0]],
      [cil(0.036, 0.46, 16), 0x141517, [0, 0.74, 0]], [cil(0.056, 0.03, 16), 0x1c1e20, [0, 0.79, 0]], [cil(0.042, 0.06, 16), 0x26292c, [0, 0.95, 0]], [tubo(L, () => 0.0085, n, 6), 0x0d0e0f]]);
  })();
  const brazo = mergeParts([[cil(0.024, 0.86, 12), MOR, [0, 0.5, 0]], [new T.SphereGeometry(0.036, 12, 9), 0x24272a, [0, 0.03, 0]], [new T.SphereGeometry(0.036, 12, 9), 0x24272a, [0, 0.97, 0]]]);
  const buje = mergeParts([-1, 1].flatMap(s => [[cil(0.062, 0.05, 6), MOR, [0, 0, s * 0.115], MZ], [new T.TorusGeometry(0.232, 0.012, 8, Q(36, 22)), 0xc4cbd2, [0, 0, s * 0.146]],
    ...Array.from({ length: 6 }, (_, i) => [rb(0.13, 0.034, 0.016, 0.006), 0xaeb6bd, [Math.cos(i * TAU / 6) * 0.13, Math.sin(i * TAU / 6) * 0.13, s * 0.075], [0, 0, i * TAU / 6]])]));
  const volG = mergeParts([[new T.TorusGeometry(0.175, 0.014, 10, 34), 0x17191b], [cil(0.04, 0.03, 18), MOR, [0, 0, 0], MZ], ...[0.25, Math.PI - 0.25, -Math.PI / 2].map(a => [rb(0.14, 0.022, 0.012, 0.005), 0x2a2d30, [Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0], [0, 0, a]])]);

  const mP = new T.MeshPhysicalMaterial({ color: 0x08080a, roughness: 0.2, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05, side: T.DoubleSide });
  const mN = MAT(0xffffff, 0.6, 0.1, { vertexColors: true, side: T.DoubleSide }), mM = MAT(0xffffff, 0.3, 0.55, { vertexColors: true });
  const mV = MAT(0x3a0a48, 0.08, 0, { transparent: true, opacity: 0.42, depthWrite: false, side: T.DoubleSide, emissive: new T.Color(0xb020d0), emissiveIntensity: 0.36 });
  const mF = new T.MeshBasicMaterial({ vertexColors: true });
  const vp = V3(), va = V3(), vb = V3(), qi = new T.Quaternion(), ALTO = V3(0, 1, 0);

  function haz() {
    const C = carroceria(), g = new T.Group(), pon = (q, m, s = true, r = g) => {
      const o = new T.Mesh(q, m);
      o.castShadow = s;
      o.receiveShadow = true;
      r.add(o);
      return o;
    };
    pon(C.P, mP);
    pon(C.N, mN);
    pon(C.M, mM);
    pon(C.S, mS, false);
    pon(C.F, mF, false);
    const cris = pon(C.G, mV, false);
    cris.renderOrder = 2;
    const wheels = [], ejes = [1, -1].map(f => {
      const e = new T.Group();
      e.position.set(f * AX, RAD, 0);
      pon(puente(f), mM, true, e);
      for (const s of [-1, 1]) {
        const p = new T.Group(), r = new T.Group();
        p.position.z = s * TK;
        r.scale.set(RAD / TREPAMOD.RAD, RAD / TREPAMOD.RAD, 1.3);
        pon(TREPAMOD.rueda, mB, true, r);
        pon(buje, mM, false, r);
        p.add(r);
        e.add(p);
        wheels.push(p);
      }
      g.add(e);
      return e;
    });
    // lo que une cada eje con el bastidor y se estira o gira con él: [malla, en el bastidor, en el eje, delante o atrás]
    const UNE = [1, -1].flatMap((f, i) => [-1, 1].flatMap(s => [
      [pon(amor, mM), [f * 1.27, 1.33, s * 0.37], [0, 0.09, s * 0.53], i],
      [pon(brazo, mM), [f * 0.3, 0.74, s * 0.34], [-f * 0.05, -0.05, s * 0.5], i],
      [pon(brazo, mM, false), [f * 0.45, 0.86, s * 0.16], [-f * 0.04, 0.13, s * 0.2], i],
    ]));
    const sw = new T.Group(), swm = new T.Mesh(volG, mM);
    sw.position.set(0.24, 1.47, -0.31);
    sw.rotation.set(0, -Math.PI / 2, 0);
    sw.rotateX(0.5);
    sw.add(swm);
    g.add(sw);
    scene.add(g);
    const S = { e: [[0, 0], [0, 0]], ya: false };
    function viste(st, spin) {   // cada eje, apoyado en lo que pisan sus dos ruedas
      qi.copy(g.quaternion).invert();
      ejes.forEach((e, i) => {
        const h = [-1, 1].map(s => {
          vp.set((i ? -1 : 1) * AX, 0, s * TK).applyQuaternion(g.quaternion).add(g.position);
          // volcado, los ejes no buscan el suelo
          return window.__TRE ? clamp(TREPA.pisa(vp.x, vp.z, g, ESCARA) - vp.y, -TREPA.BAJA, TREPA.SUBE) * smooth(0.3, 0.55, g.matrixWorld.elements[5]) : 0;
        });
        e.position.y = RAD + (h[0] + h[1]) / 2;
        e.rotation.x = -Math.atan2(h[1] - h[0], 2 * TK);
        S.e[i] = h;
      });
      wheels.forEach((w, i) => {
        w.rotation.y = i < 2 ? -st : 0;
        w.children[0].rotation.z = -spin;
      });
      for (const [o, a, b, i] of UNE) {
        va.set(...a);
        vb.set(...b).applyEuler(ejes[i].rotation).add(ejes[i].position);
        o.position.copy(vb);
        va.sub(vb);
        const l = va.length();
        o.scale.set(1, l, 1);
        o.quaternion.setFromUnitVectors(ALTO, va.divideScalar(l));
      }
      swm.rotation.z = -st * 4;
    }
    return { g, wheels, swm, dress: viste, S, cris };
  }
  return { haz, AX, TK, RAD };
})();
