'use strict';
// =====================================================================================
//  CÓMO ES EL TODOTERRENO DE TREPAR: el moderno de cuatro puertas, cuadrado pero con todo redondeado: frente negro con los faros de aro metidos dentro
//  y la barra blanca que los une, aletas de goma negra, paragolpes de acero, techo negro y la de repuesto colgada atrás. Sin marcas ni letras.
//  Dos: el rojo y el gris plata con la tienda en la baca. La chapa son superficies curvas calculadas (FORMAS), con sus pasos de rueda y sus puertas.
//  Los ejes son rígidos y van aparte de la carrocería: cada uno sube, baja y se inclina con lo que pisa, y los muelles se estiran (viste).
//  Ejes: +X = hacia delante, +Z = su derecha, y = 0 en el suelo.
// =====================================================================================
const TREPAMOD = (() => {
  const { rb, bar, cil, mB, mS, MZ, MX } = COCHES, { curva, piel, tubo } = FORMAS, Q = (a, b) => (IS_MOBILE ? b : a);
  const NEG = 0x17191b, MATE = 0x232629, CRO = 0xd3d8dc, ACE = 0x9aa0a5, GOM = 0x1b1c1d;
  const AX = 1.46, TK = 0.86, RAD = 0.47, ARC = 0.61, YC = 0.74, XF = 2.2, XR = -2.16, HW = 0.93;   // ejes, vía, rueda, hueco de la rueda y medidas de la chapa
  const arriba = curva([[XR, 1.4], [-1, 1.4], [0.6, 1.39], [0.95, 1.385], [1.7, 1.37], [XF, 1.34]]);
  const planta = x => {   // media anchura: recta por en medio y redonda en las esquinas
    const k = x > 0 ? x / XF : x / XR;
    return HW * Math.pow(Math.max(0, 1 - Math.pow(k, 13)), 1 / 3.4) * (1 - 0.05 * smooth(0.7, XF, x));
  };
  const abajo = x => {
    let y = 0.8 + 0.07 * smooth(1.45, XF, x) + 0.05 * smooth(-1.5, XR, x);
    for (const e of [AX, -AX]) {
      const d = Math.abs(x - e);
      if (d < ARC) y = Math.max(y, YC + 0.02 + Math.pow(1 - Math.pow(d / ARC, 2.6), 1 / 2.6) * 0.36);
    }
    return y;
  };
  // un punto de la chapa del costado: algo barriguda, con el nervio que la recorre y el hombro vuelto hacia dentro
  const chapa = (x, y, s, o = 0) => {
    const t = arriba(x), k = (y - 1.08) / 0.3, z = planta(x) * (1 - 0.022 * k * k) + 0.014 * smooth(1.2, 1.245, y) - 0.05 * smooth(t - 0.05, t, y) ** 2;
    return [x, y, s * (z + o)];
  };
  // un trozo de costado entre x0 y x1, desde lo de abajo (ya) hasta lo de arriba (yb)
  const panel = (x0, x1, ya, yb, n, m, s, o = 0) => piel(n, m, (u, v) => {
    const x = lerp(x0, x1, u), a = ya(x);
    return chapa(x, lerp(a, Math.max(a + 0.001, yb(x)), v), s, o);
  });
  const raya = (S, pts, s, r = 0.0045) => S.push([tubo(pts.map(([x, y]) => chapa(x, y, s, 0.001)), () => r, Q(26, 12), 5), 0x0c0d0e]);
  const tuboP = (P, r, n = Q(28, 14)) => tubo(P, () => r, n, Q(10, 7));
  const anillo = (r, g, n = Q(30, 18)) => new T.TorusGeometry(r, g, Q(9, 6), n);

  // ---- la rueda de barro: balón ancho con los flancos redondos, tacos y llanta de chapa con su aro atornillado (eje a lo largo de z)
  const rueda = (() => {
    const w = 0.155, R = [], torno = (p, n = Q(40, 24)) => new T.LatheGeometry(p.map(q => new T.Vector2(...q)), n).rotateX(Math.PI / 2);
    R.push([torno([[0.235, -w * 0.72], [0.3, -w * 0.98], [0.37, -w * 1.04], [0.425, -w * 0.94], [0.447, -w * 0.7], [0.452, 0], [0.447, w * 0.7], [0.425, w * 0.94], [0.37, w * 1.04], [0.3, w * 0.98], [0.235, w * 0.72]]), GOM]);
    const taco = (a, z, l, an, g, r = 0.455) => R.push([new T.BoxGeometry(0.036, l, an), 0x202123, [Math.cos(a) * r, Math.sin(a) * r, z], [g, 0, a]]), n = Q(20, 15);
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
      const a = (i + (s > 0 ? 0.5 : 0)) / n * TAU;
      taco(a, s * 0.1, 0.07, 0.085, s * 0.25);
      taco(a + 0.1, s * 0.034, 0.075, 0.052, -s * 0.5);
      if (!IS_MOBILE) R.push([new T.BoxGeometry(0.06, 0.05, 0.016), 0x1e1f20, [Math.cos(a) * 0.418, Math.sin(a) * 0.418, s * 0.149], [0, s * 0.35, a]]);
    }
    for (const s of [-1, 1]) {
      R.push([torno([[0.238, s * w * 0.7], [0.245, s * w * 0.86], [0.226, s * w * 0.9], [0.205, s * w * 0.7], [0.19, s * 0.05], [0.13, s * 0.035], [0.075, s * 0.065], [0.05, s * 0.07], [0.0, s * 0.072]], Q(34, 20)), 0x2f3337]);
      R.push([anillo(0.232, 0.013), 0x8d9499, [0, 0, s * w * 0.9]], [cil(0.045, 0.07, 14), MATE, [0, 0, s * 0.09], MZ]);
      for (let i = 0; i < Q(16, 8); i++) {   // los tornillos del aro
        const a = i / Q(16, 8) * TAU;
        R.push([new T.SphereGeometry(0.009, 6, 4), CRO, [Math.cos(a) * 0.232, Math.sin(a) * 0.232, s * w * 0.97]]);
      }
      for (let i = 0; i < 8; i++) {   // los agujeros de la llanta
        const a = (i + 0.5) / 8 * TAU;
        R.push([cil(0.024, 0.012, 12), 0x141516, [Math.cos(a) * 0.158, Math.sin(a) * 0.158, s * 0.047], MZ]);
      }
      for (let i = 0; i < 5; i++) {
        const a = i / 5 * TAU;
        R.push([cil(0.011, 0.02, 6), CRO, [Math.cos(a) * 0.066, Math.sin(a) * 0.066, s * 0.075], MZ]);
      }
    }
    return mergeParts(R);
  })();
  // ---- el eje rígido: la funda, la calabaza del diferencial, las manguetas y los apoyos de los muelles
  const puente = f => mergeParts([[cil(0.048, 2 * TK - 0.2, 14), MATE, [0, 0, 0], MZ], [new T.SphereGeometry(0.135, Q(18, 12), Q(14, 9)), 0x2c3034, [0, 0, f * 0.16], [0, 0, 0], [0.95, 1.08, 0.82]],
    [cil(0.105, 0.03, 18), ACE, [f * 0.118, 0, f * 0.16], MX], [cil(0.05, 0.16, 12), MATE, [-f * 0.16, 0.02, f * 0.16], MX],
    ...[-1, 1].flatMap(s => [[new T.SphereGeometry(0.082, 14, 10), 0x2c3034, [0, 0, s * (TK - 0.17)]], [cil(0.075, 0.03, 14), MATE, [0, 0.075, s * 0.47]], [rb(0.05, 0.12, 0.05, 0.015), MATE, [-f * 0.05, -0.06, s * 0.42]]]),
    ...(f > 0 ? [bar([0.14, -0.01, -TK + 0.2], [0.14, -0.01, TK - 0.2], 0.017, ACE)] : [])]);
  const ejeG = [puente(1), puente(-1)];
  const muelle = (() => {   // de alto 1: se estira con la escala
    const P = [];
    for (let i = 0; i <= 60; i++) P.push(V3(Math.cos(i / 60 * TAU * 5.5) * 0.062, i / 60, Math.sin(i / 60 * TAU * 5.5) * 0.062));
    return mergeParts([[new T.TubeGeometry(new T.CatmullRomCurve3(P), Q(90, 44), 0.011, Q(7, 5)), 0xc9302a], [cil(0.022, 1, 10), CRO, [0, 0.5, 0]], [cil(0.034, 0.55, 12), NEG, [0, 0.72, 0]]]);
  })();

  // =====================================================================================
  function fuera(g) {   // los cristales, todos mirando hacia fuera
    const A = g.attributes.position, I = g.index.array, a = V3(), b = V3(), c = V3();
    for (let i = 0; i < I.length; i += 3) {
      a.fromBufferAttribute(A, I[i]);
      b.fromBufferAttribute(A, I[i + 1]).sub(a);
      c.fromBufferAttribute(A, I[i + 2]).sub(a);
      if (b.cross(c).dot(a.sub(c.set(-0.5, 1.5, 0))) < 0) [I[i], I[i + 1]] = [I[i + 1], I[i]];
    }
    g.computeVertexNormals();
    return g;
  }
  const HE = {};
  const YT = 1.99, wz = y => lerp(HW - 0.05, 0.775, smooth(1.4, YT - 0.02, y)), TU = 0.19;   // el techo y cuánto cae la cabina hacia dentro
  const XG = XF + 0.024, XT = XR - 0.022;   // el frente y el portón van por fuera de la chapa, que dobla las esquinas
  function cuerpo(tipo) {
    if (HE[tipo]) return HE[tipo];
    const P = [], B = [], N = [], S = [], G = [], c = 0xffffff;
    // la aleta: el arco algo cuadrado, como el hueco
    const arco = (e, k, r) => {
      const a = lerp(Math.PI * 1.04, -Math.PI * 0.04, k), q = Math.cos(a), w = Math.sin(a);
      return [e + Math.sign(q) * Math.pow(Math.abs(q), 2 / 2.6) * (ARC + r), YC + 0.02 + Math.sign(w) * Math.pow(Math.abs(w), 2 / 2.6) * (0.36 + r * 0.9)];
    };
    const lat = (s, x0, x1, y0, y1, n, m, L_, col_, o = 0) => L_.push([piel(n, m, (u, v) => {   // un trozo del costado de la cabina
      const y = lerp(y0, y1, v), f = q => (typeof q === 'function' ? q(y) : q);
      return [lerp(f(x0), f(x1), u), y, s * (wz(y) + o)];
    }), col_]);
    const pA = y => 0.86 - (y - 1.4) * 0.62, pD = y => XR + 0.06 + (y - 1.4) * TU;   // por dónde van el montante de delante y el de atrás
    for (const s of [-1, 1]) {
      P.push([panel(XR, XF, abajo, arriba, Q(130, 70), Q(16, 10), s), c]);
      for (const e of [AX, -AX]) {
        N.push([piel(Q(36, 20), Q(8, 6), (u, v) => {
          const [x, y] = arco(e, u, lerp(-0.015, 0.1, v)), z = planta(clamp(x, XR + 0.04, XF - 0.04));
          return [x, y, s * (z - 0.02 + 0.135 * Math.pow(Math.sin(Math.min(1, (1 - v) * 1.5) * Math.PI / 2), 0.7))];
        }), MATE], [piel(Q(30, 18), 3, (u, v) => {
          const [x, y] = arco(e, u, 0);
          return [x, y, s * lerp(HW - 0.02, 0.44, v)];
        }), 0x0e0f10]);
      }
      // las puertas: dos por lado, con sus tiradores negros, las bisagras a la vista y el plástico de abajo
      raya(S, [[0.78, 1.38], [0.78, 1.1], [0.76, 0.92], [0.68, 0.86], [0.3, 0.85], [-0.14, 0.85], [-0.2, 0.9], [-0.21, 1.1], [-0.21, 1.38]], s);
      raya(S, [[-0.21, 0.9], [-0.28, 0.85], [-0.7, 0.85], [-0.84, 0.92], [-0.95, 1.06], [-1.05, 1.2], [-1.08, 1.38]], s);
      raya(S, [[0.9, 1.38], [0.93, 1.25], [0.9, 1.14]], s, 0.0035);
      N.push([panel(-0.86, 0.86, () => 0.775, () => 0.865, 24, 4, s, 0.012), MATE]);
      for (const x of [0.02, -0.86]) N.push([tuboP([[x - 0.1, 1.275, s * (HW + 0.006)], [x - 0.085, 1.28, s * (HW + 0.032)], [x + 0.085, 1.28, s * (HW + 0.032)], [x + 0.1, 1.275, s * (HW + 0.006)]], 0.014, 12), NEG]);
      for (const x of [0.8, -0.2]) for (const y of [0.98, 1.3]) N.push([cil(0.015, 0.075, 10), NEG, [x, y, s * (HW + 0.004)]]);
      // el retrovisor, redondeado, con su intermitente
      N.push([FORMAS.cuerpo([[0, 0, 0.1, 0.07, 0.08], [0.03, 0, 0.14, 0.1, 0.1], [0.09, 0, 0.13, 0.085, 0.09], [0.13, 0, 0.08, 0.04, 0.05]], 8, 14), NEG, [0.6, 1.53, s * 1.07]], [tuboP([[0.66, 1.43, s * 0.86], [0.66, 1.46, s * 0.95], [0.655, 1.5, s * 1.02]], 0.022, 8), NEG]);
      S.push([FORMAS.cuerpo([[0, 0, 0.1, 0.07, 0.075], [0.004, 0, 0.1, 0.07, 0.075]], 2, 14), 0xa9bcc8, [0.593, 1.53, s * 1.07]]);
      // las estriberas de tubo que aguantan los roces, el chasis y los brazos
      N.push([tuboP([[0.74, 0.7, s * 0.74], [0.68, 0.69, s * 0.96], [0.45, 0.685, s * 1.0], [-0.45, 0.685, s * 1.0], [-0.68, 0.69, s * 0.96], [-0.74, 0.7, s * 0.74]], 0.036), NEG]);
      for (const x of [-0.4, 0, 0.4]) N.push(bar([x, 0.69, s * 0.98], [x, 0.77, s * 0.6], 0.022, NEG));
      N.push([rb(4.0, 0.12, 0.08, 0.02), 0x1d1f21, [-0.02, 0.77, s * 0.44]], bar([0.35, 0.72, s * 0.38], [AX - 0.1, 0.5, s * 0.44], 0.028, MATE), bar([-0.35, 0.72, s * 0.38], [-AX + 0.1, 0.5, s * 0.44], 0.028, MATE));
      // el faro: el aro blanco encendido, el ojo de dentro y la barra que va hacia el centro
      const xf = XG - 0.004, zf = s * 0.645, yf = 1.215;
      N.push([cil(0.125, 0.03, Q(30, 20)), 0x0b0c0d, [xf - 0.012, yf, zf], MX]);
      S.push([anillo(0.1, 0.013, Q(34, 22)), 0xffffff, [xf + 0.004, yf, zf], [0, Math.PI / 2, 0]], [new T.SphereGeometry(0.06, 18, 12, 0, TAU, 0, Math.PI / 2), 0xdfe8ee, [xf, yf, zf], [0, 0, -Math.PI / 2], [1, 0.5, 1]], [anillo(0.124, 0.007, Q(34, 22)), 0x4a4f54, [xf + 0.002, yf, zf], [0, Math.PI / 2, 0]]);
      S.push([FORMAS.cuerpo([[0, 0, 0.01, 0.013, 0.013], [0.02, 0, 0.012, 0.016, 0.016], [0.25, 0, 0.01, 0.01, 0.01], [0.27, 0, 0.004, 0.005, 0.005]], 8, 8), 0xffffff, [xf + 0.008, yf, s * 0.55], [0, s * Math.PI / 2, 0]]);
      S.push([rb(0.05, 0.1, 0.018, 0.007), 0xe98a1c, [XF - 0.1, 1.2, s * (planta(XF - 0.1) + 0.002)], [0, s * 0.35, 0]]);
      // los pilotos de atrás, altos, con su marco negro
      N.push([rb(0.05, 0.38, 0.15, 0.022), NEG, [XT + 0.012, 1.17, s * 0.8]]);
      S.push([tuboP([[XT - 0.016, 1.03, s * 0.76], [XT - 0.016, 1.32, s * 0.76], [XT - 0.016, 1.325, s * 0.83], [XT - 0.016, 1.03, s * 0.83], [XT - 0.016, 1.03, s * 0.76]], 0.013, 30), 0xd01a16], [rb(0.014, 0.09, 0.035, 0.006), 0xf4f1ea, [XT - 0.012, 1.17, s * 0.795]]);
      // ganchos rojos y antiniebla en el paragolpes
      S.push([anillo(0.045, 0.014, 18), 0xc9302a, [2.47, 0.8, s * 0.36], [Math.PI / 2, 0, 0]], [anillo(0.045, 0.014, 18), 0xc9302a, [-2.36, 0.78, s * 0.45], [Math.PI / 2, 0, 0]]);
      S.push([new T.SphereGeometry(0.05, 16, 10, 0, TAU, 0, Math.PI / 2), tipo === 'gris' ? 0xffb02e : 0xe9eef0, [2.335, 0.93, s * 0.68], [0, 0, -Math.PI / 2], [1, 0.5, 1]], [anillo(0.055, 0.01, 20), 0x2c3034, [2.335, 0.93, s * 0.68], [0, Math.PI / 2, 0]]);
      // la cabina: montantes, ventanas y marco
      lat(s, pD, y => pA(y) - 0.02, 1.39, 1.425, 30, 2, N, NEG);
      lat(s, pD, pA, 1.865, 1.95, 30, 4, B, c);
      for (const [x0, x1] of [[y => pA(y) - 0.085, pA], [-0.28, -0.15], [-1.16, -1.05], [pD, y => pD(y) + 0.16]]) lat(s, x0, x1, 1.42, 1.87, 3, 8, B, c);
      lat(s, -0.15, y => pA(y) - 0.085, 1.425, 1.865, 8, 6, G, c, -0.012);
      lat(s, -1.05, -0.28, 1.425, 1.865, 8, 6, G, c, -0.012);
      lat(s, y => pD(y) + 0.16, -1.16, 1.425, 1.865, 8, 6, G, c, -0.012);
      N.push([tuboP([[0.5, 1.95, s * 0.79], [0.3, 1.957, s * 0.795], [-1.2, 1.955, s * 0.795], [-2, 1.93, s * 0.79]], 0.012, 20), NEG]);   // el vierteaguas
    }
    // el capó: plano con dos lomos a los lados, que es por donde se mira al trepar, y sus dos asas
    const capo = (x, k) => arriba(x) + 0.022 * (1 - k * k) + 0.032 * smooth(0.62, 0.74, Math.abs(k)) * smooth(0.99, 0.86, Math.abs(k)) * smooth(0.86, 1, x) + 0.018 * smooth(0.4, 0.3, Math.abs(k)) * smooth(0.95, 1.1, x) * smooth(1.95, 1.8, x) - 0.035 * smooth(XF - 0.2, XF, x) ** 2;
    P.push([piel(Q(32, 18), Q(36, 20), (u, v) => {
      const x = lerp(0.82, XF - 0.02, u), k = v * 2 - 1;
      return [x, capo(x, k) - 0.006, (planta(x) - 0.048) * k];
    }), c]);
    for (const s of [-1, 1]) {
      S.push([tubo([0.9, 1.3, 1.7, 2.02, XF - 0.05].map((x, i) => [x, capo(x, 0.8) + 0.001 - (i === 4 ? 0.006 : 0), s * 0.8 * (planta(x) - 0.048)]), () => 0.004, 20, 5), 0x0c0d0e]);
      N.push([tuboP([[1.86, capo(1.86, 0.8) - 0.005, s * 0.69], [1.89, capo(1.9, 0.8) + 0.035, s * 0.69], [2.0, capo(2, 0.8) + 0.035, s * 0.69], [2.03, capo(2.03, 0.8) - 0.005, s * 0.69]], 0.011, 10), NEG]);
    }
    // el frente: todo negro, hundido, con su panal; encima, la visera del color del coche
    P.push([piel(Q(30, 18), 5, (u, v) => {
      const k = u * 2 - 1, e = Math.abs(k) ** 11, y = lerp(1.322, 1.352, v);
      return [XG - 0.055 * e - 0.05 * v * v, y - 0.012 * v, k * 0.86];
    }), c], [piel(Q(30, 18), 5, (u, v) => {
      const k = u * 2 - 1, e = Math.abs(k) ** 11;
      return [XG - 0.055 * e - 0.01 * (1 - v), lerp(1.0, 1.085, v), k * 0.86];
    }), c]);
    for (const s of [-1, 1]) P.push([piel(4, 8, (u, v) => [XG - lerp(0.055, 0.02, u), lerp(1.08, 1.326, v), s * lerp(0.86, 0.79, u)]), c]);
    N.push([piel(Q(26, 14), 8, (u, v) => {
      const k = u * 2 - 1, q = Math.max(Math.abs(k) ** 12, Math.abs(v * 2 - 1) ** 12);
      return [XG - 0.022 + 0.018 * q, lerp(1.085, 1.325, v), k * 0.795];
    }), 0x0c0d0e]);
    const hex = new T.TorusGeometry(0.021, 0.0042, 4, 6);
    for (let j = 0; j < 6; j++) for (let i = 0; i < 24; i++) {
      const z = (i - 11.5 + (j % 2) * 0.5) * 0.0395, y = 1.118 + j * 0.0345;
      if (Math.abs(z) < 0.47 && (!IS_MOBILE || Math.abs(y - 1.2) > 0.02)) N.push([hex, 0x34383c, [XG - 0.016, y, z], [Math.PI / 6, Math.PI / 2, 0]]);
    }
    N.push([rb(0.02, 0.03, 0.62, 0.009), 0xd9dcde, [XG, 1.215, 0]]);   // donde iría el nombre, una barra lisa
    // el paragolpes de acero: ancho, con los extremos hacia arriba, el cabrestante dentro y la placa de abajo
    N.push([piel(Q(40, 22), Q(14, 9), (u, v) => {
      const k = u * 2 - 1, a = lerp(-0.5, Math.PI + 0.2, v), e = Math.abs(k), y0 = 0.89 + 0.03 * smooth(0.55, 1, e);
      return [2.3 - 0.24 * smooth(0.6, 1, e) ** 2 + Math.sin(a) * 0.1 - 0.05, y0 - Math.cos(a) * lerp(0.085, 0.075, e), k * 0.93];
    }), 0x202326], [tuboP([[2.3, 0.97, -0.46], [2.36, 1.05, -0.42], [2.365, 1.065, -0.34], [2.365, 1.065, 0.34], [2.36, 1.05, 0.42], [2.3, 0.97, 0.46]], 0.026), NEG], [piel(10, 8, (u, v) => [lerp(2.32, 1.9, u), lerp(0.8, 0.6, u), (v * 2 - 1) * lerp(0.5, 0.42, u)]), 0x6d7378]);
    N.push([rb(0.05, 0.1, 0.34, 0.02), 0x0c0d0e, [2.345, 0.9, 0]], [rb(0.02, 0.075, 0.24, 0.01), ACE, [2.375, 0.9, 0]]);
    S.push([tuboP([[2.38, 0.9, 0], [2.42, 0.87, 0.02], [2.41, 0.81, 0.04], [2.37, 0.81, 0.03]], 0.012, 14), 0xc9302a]);
    // la trasera: portón, paragolpes y luna
    P.push([piel(Q(26, 14), 8, (u, v) => {
      const k = u * 2 - 1;
      return [XT + 0.01 + 0.05 * Math.abs(k) ** 9, lerp(0.86, 1.4, v), k * 0.86];
    }), c]);
    S.push([tubo([[XT, 1.39, -0.66], [XT, 0.95, -0.66], [XT, 0.92, -0.63], [XT, 0.92, 0.63], [XT, 0.95, 0.66], [XT, 1.39, 0.66]], () => 0.0045, Q(40, 22), 5), 0x0c0d0e]);
    N.push([piel(Q(34, 18), Q(12, 8), (u, v) => {
      const k = u * 2 - 1, a = lerp(-0.5, Math.PI + 0.4, v), e = Math.abs(k);
      return [-2.2 + 0.2 * smooth(0.65, 1, e) ** 2 - Math.sin(a) * 0.1, 0.85 - Math.cos(a) * 0.08, k * 0.92];
    }), 0x202326]);
    const luna = (ya, yb, q, w, L_, m = 10) => L_.push([piel(5, m, (u, v) => {
      const y = lerp(ya, yb, u), k = lerp(q, w, v);
      return [pD(y) - 0.015 + 0.03 * Math.abs(k) ** 8, y, k * wz(y)];
    }), c]);
    luna(1.38, 1.45, -1, 1, B);
    luna(1.85, 1.97, -1, 1, B);
    luna(1.44, 1.86, -1, -0.86, B, 3);
    luna(1.44, 1.86, 0.86, 1, B, 3);
    luna(1.45, 1.85, -0.86, 0.86, G);
    // el techo, con los cantos redondos y sus dos juntas
    B.push([piel(Q(44, 24), Q(28, 16), (u, v) => {
      const x = lerp(pA(1.95) + 0.03, pD(1.95) - 0.02, u), k = v * 2 - 1, e = Math.abs(u * 2 - 1) ** 16, q = Math.abs(k);
      return [x, 1.985 + 0.03 * (1 - q ** 2.5) - 0.055 * q ** 10 - 0.035 * e - 0.006 * Math.exp(-(((x + 0.2) / 0.012) ** 2)), k * (0.79 - 0.03 * e)];
    }), c]);
    // el parabrisas, tumbado lo justo, con su marco del color del coche y los limpias
    const pb = (y, k, o = 0) => [pA(y) + 0.03 + o + 0.05 * (1 - k * k), y, k * (wz(y) - 0.02)];
    P.push([tuboP([pb(1.39, -1), pb(1.6, -1), pb(1.84, -0.995), pb(1.935, -0.95), pb(1.955, -0.8), pb(1.965, 0), pb(1.955, 0.8), pb(1.935, 0.95), pb(1.84, 0.995), pb(1.6, 1), pb(1.39, 1)], 0.036, Q(64, 36)), c]);
    N.push([piel(4, 14, (u, v) => {
      const k = v * 2 - 1;
      return [lerp(pA(1.4) + 0.09, 0.97, u) + 0.05 * (1 - k * k) * (1 - u), 1.405 - 0.005 * u, k * 0.86];
    }), 0x131415]);
    G.push([piel(12, 12, (u, v) => pb(lerp(1.41, 1.945, v), (u * 2 - 1) * 0.97, -0.005), undefined), c]);
    for (const z of [-0.62, 0.05]) N.push([tuboP([[0.95, 1.42, z], [0.91, 1.47, z + 0.2], [0.885, 1.49, z + 0.55]], 0.008, 10), NEG]);
    // por dentro: suelo, salpicadero con su pantalla, volante, cuatro asientos y las barras forradas
    N.push([rb(3.0, 0.05, 1.66, 0.02), 0x1c1d1f, [-0.55, 0.84, 0]], [rb(0.05, 0.6, 1.66, 0.02), 0x1d1f21, [0.84, 1.08, 0]]);
    N.push([piel(Q(24, 12), Q(10, 7), (u, v) => {
      const a = lerp(-0.4, Math.PI * 0.95, v), k = Math.abs(u * 2 - 1) ** 8;
      return [0.7 - Math.cos(a) * 0.12 * (1 - 0.4 * k), 1.33 + Math.sin(a) * 0.1 * (1 - 0.4 * k), (u * 2 - 1) * 0.82];
    }), 0x26292c], [rb(0.02, 0.15, 0.27, 0.01), 0x0a1016, [0.57, 1.42, 0.02], [0, 0, -0.12]]);
    S.push([rb(0.008, 0.11, 0.23, 0.003), 0x2f6f8c, [0.558, 1.42, 0.02], [0, 0, -0.12]]);
    N.push([FORMAS.cuerpo([[-0.35, 1.0, 0.1, 0.06, 0.16], [-0.3, 1.02, 0.12, 0.08, 0.16], [0.4, 1.03, 0.12, 0.07, 0.16], [0.6, 1.08, 0.12, 0.06, 0.2]], 10, 12), 0x202224]);
    const cu = tipo === 'rojo' ? 0x2b2c2e : 0x7a4f31;
    for (const x0 of [0.25, -0.75]) for (const s of [-1, 1]) {
      const z = s * 0.4;
      N.push([FORMAS.cuerpo([[-0.56, 1.08, 0.2, 0.07, 0.1], [-0.5, 1.09, 0.245, 0.085, 0.1], [-0.2, 1.1, 0.25, 0.09, 0.1], [-0.05, 1.1, 0.24, 0.08, 0.1], [0, 1.08, 0.2, 0.04, 0.07]], Q(12, 7), Q(16, 9)), cu, [x0, 0, z]],
        [FORMAS.cuerpo([[0, 0, 0.2, 0.05, 0.05], [0.06, 0, 0.24, 0.075, 0.07], [0.35, 0, 0.235, 0.075, 0.065], [0.52, 0, 0.19, 0.06, 0.055], [0.56, 0, 0.12, 0.03, 0.03]], Q(12, 7), Q(16, 9)), cu, [x0 - 0.5, 1.12, z], [0, 0, Math.PI / 2 + 0.17]],
        [FORMAS.cuerpo([[0, 0, 0.09, 0.03, 0.03], [0.05, 0, 0.13, 0.045, 0.045], [0.14, 0, 0.12, 0.045, 0.04], [0.18, 0, 0.07, 0.02, 0.02]], 8, 10), cu, [x0 - 0.62, 1.68, z], [0, 0, Math.PI / 2 + 0.1]]);
    }
    for (const [x, z, h, b] of [[0.42, 0.0, 0.3, 0x111213], [0.3, 0.06, 0.2, 0xb3261f]]) S.push([tuboP([[x + 0.03, 1.05, z], [x + 0.02, 1.05 + h * 0.5, z], [x - 0.03, 1.05 + h, z]], 0.011, 10), CRO], [new T.SphereGeometry(0.03, 14, 10), b, [x - 0.035, 1.07 + h, z]]);   // la roja es la reductora
    N.push([tuboP([[-0.33, 0.9, -0.78], [-0.33, 1.5, -0.76], [-0.33, 1.84, -0.7], [-0.33, 1.93, -0.58], [-0.33, 1.94, 0], [-0.33, 1.93, 0.58], [-0.33, 1.84, 0.7], [-0.33, 1.5, 0.76], [-0.33, 0.9, 0.78]], 0.036, Q(46, 26)), 0x1a1c1e]);
    if (tipo === 'gris') {   // la baca con la tienda plegada en su funda
      for (const s of [-1, 1]) N.push([tuboP([[0.4, 2.0, s * 0.7], [0.34, 2.07, s * 0.69], [0.1, 2.085, s * 0.69], [-1.7, 2.085, s * 0.69], [-1.88, 2.07, s * 0.69], [-1.93, 1.99, s * 0.7]], 0.02, 26), NEG]);
      for (let i = 0; i < 6; i++) N.push([tuboP([[0.12 - i * 0.36, 2.085, -0.69], [0.12 - i * 0.36, 2.09, 0], [0.12 - i * 0.36, 2.085, 0.69]], 0.014, 8), NEG]);
      N.push([FORMAS.cuerpo([[-1.72, 2.25, 0.5, 0.06, 0.1], [-1.67, 2.25, 0.63, 0.1, 0.14], [-1.5, 2.25, 0.655, 0.115, 0.14], [-0.1, 2.25, 0.655, 0.115, 0.14], [0.06, 2.25, 0.63, 0.1, 0.14], [0.11, 2.25, 0.5, 0.06, 0.1]], Q(24, 14), Q(28, 18)), 0x1b1d1f]);
      for (const x of [-1.25, -0.35]) N.push([tuboP([[x, 2.1, -0.67], [x, 2.25, -0.668], [x, 2.35, -0.56], [x, 2.372, 0], [x, 2.35, 0.56], [x, 2.25, 0.668], [x, 2.1, 0.67]], 0.011, 30), 0x6b6f72]);
    } else {   // las asas del techo y la barra de luces baja
      N.push([tuboP([[0.45, 2.02, -0.5], [0.46, 2.045, 0], [0.45, 2.02, 0.5]], 0.03, 16), NEG]);
      for (let i = 0; i < 9; i++) S.push([new T.SphereGeometry(0.02, 10, 8, 0, TAU, 0, Math.PI / 2), 0xf6f6ee, [0.487 - Math.abs(i - 4) * 0.001, 2.036, (i - 4) * 0.105], [0, 0, -Math.PI / 2]]);
    }
    // el soporte de la de repuesto, el escape y la matrícula lisa
    N.push(bar([XR, 1.18, 0.05], [XR - 0.12, 1.2, 0.05], 0.05, NEG), [tuboP([[-0.9, 0.72, -0.3], [-1.7, 0.74, -0.56], [-2.18, 0.72, -0.62]], 0.03, 14), ACE]);
    S.push([rb(0.012, 0.11, 0.36, 0.005), 0xf2f0e8, [-2.315, 0.87, -0.5]]);
    // el polvo del camino: la chapa, más terrosa cuanto más abajo
    const polvo = (g, f = 1) => {
      const A = g.attributes.position, C = g.attributes.color, t = new T.Color(0xb98a68), k = new T.Color();
      for (let i = 0; i < A.count; i++) {
        const y = A.getY(i), x = A.getX(i), q = clamp(smooth(1.12, 0.76, y + 0.06 * Math.sin(x * 9) * Math.sin(A.getZ(i) * 7 + x * 3)) * 0.5 * f, 0, 1);
        k.fromBufferAttribute(C, i).lerp(t, q);
        C.setXYZ(i, k.r, k.g, k.b);
      }
      return g;
    };
    return HE[tipo] = { P: polvo(mergeParts(P)), B: mergeParts(B), N: polvo(mergeParts(N), 0.1), S: mergeParts(S), G: fuera(mergeParts(G)) };
  }
  const volG = mergeParts([[new T.TorusGeometry(0.19, 0.014, 10, 34), 0x17191b], [cil(0.045, 0.03, 18), MATE, [0, 0, 0], MZ], ...[0.25, Math.PI - 0.25, -Math.PI / 2].map(a => [rb(0.15, 0.022, 0.012, 0.005), CRO, [Math.cos(a) * 0.11, Math.sin(a) * 0.11, 0], [0, 0, a]])]);
  const COL = { rojo: 0xc8141c, gris: 0x879194 }, pint = new Map();
  const mate = k => {
    if (!pint.has(k)) pint.set(k, new T.MeshPhysicalMaterial({ color: k, vertexColors: true, roughness: 0.38, metalness: 0.06, clearcoat: 0.7, clearcoatRoughness: 0.18, side: T.DoubleSide }));
    return pint.get(k);
  };
  const mV = MAT(0x10181c, 0.06, 0, { transparent: true, opacity: 0.5, depthWrite: false });
  const mN = MAT(0xffffff, 0.72, 0.08, { vertexColors: true, side: T.DoubleSide }), vp = V3(), qi = new T.Quaternion(), EJY = V3(0, 1, 0);

  function haz(tipo) {
    const C = cuerpo(tipo), g = new T.Group(), pon = (q, m, s = true, r = g) => {
      const o = new T.Mesh(q, m);
      o.castShadow = s;
      o.receiveShadow = true;
      r.add(o);
      return o;
    };
    pon(C.P, mate(COL[tipo]));
    pon(C.B, mate(0x17191b));
    pon(C.N, mN);
    pon(C.S, mS, false);
    const cris = pon(C.G, mV, false);
    cris.renderOrder = 2;
    const rep = pon(rueda, mB);
    rep.position.set(XR - 0.25, 1.2, 0.05);
    rep.rotation.y = Math.PI / 2;
    const wheels = [], ejes = [1, -1].map((f, i) => {
      const e = new T.Group();
      e.position.set(f * AX, RAD, 0);
      pon(ejeG[i], mN, true, e);
      for (const s of [-1, 1]) {
        const p = new T.Group();
        p.position.z = s * TK;
        pon(rueda, mB, true, p);
        e.add(p);
        wheels.push(p);
      }
      g.add(e);
      return e;
    });
    const mu = [1, -1].flatMap(f => [-1, 1].map(s => ({ o: pon(muelle, mN, false), f, s })));
    const sw = new T.Group(), swm = new T.Mesh(volG, mS);
    sw.position.set(0.47, 1.42, -0.4);
    sw.rotation.set(0, -Math.PI / 2, 0);
    sw.rotateX(0.5);
    sw.add(swm);
    g.add(sw);
    scene.add(g);
    const S = { e: [[0, 0], [0, 0]], ya: false };
    // cada eje, apoyado en lo que pisan sus dos ruedas: lo alto que va y lo que se inclina respecto a la carrocería
    function viste(st, spin) {
      qi.copy(g.quaternion).invert();
      ejes.forEach((e, i) => {
        const h = [-1, 1].map(s => {
          vp.set((i ? -1 : 1) * AX, 0, s * TK).applyQuaternion(g.quaternion).add(g.position);
          // volcado, los ejes no buscan el suelo
          return window.__TRE ? clamp(TREPA.pisa(vp.x, vp.z, g) - vp.y, -TREPA.BAJA, TREPA.SUBE) * smooth(0.3, 0.55, g.matrixWorld.elements[5]) : 0;
        });
        e.position.y = RAD + (h[0] + h[1]) / 2;
        e.rotation.x = -Math.atan2(h[1] - h[0], 2 * TK);
        S.e[i] = h;
      });
      wheels.forEach((w, i) => {
        w.rotation.y = i < 2 ? -st : 0;
        w.children[0].rotation.z = -spin;
      });
      for (const { o, f, s } of mu) {
        const e = ejes[f > 0 ? 0 : 1], y = e.position.y + 0.07 - Math.sin(e.rotation.x) * s * 0.47;
        vp.set(-f * 0.08, 1.02 - y, -s * 0.03);
        o.position.set(f * AX, y, s * 0.47);
        o.scale.set(1, vp.length(), 1);
        o.quaternion.setFromUnitVectors(EJY, vp.normalize());
      }
      swm.rotation.z = -st * 4;
    }
    return { g, wheels, swm, dress: viste, S, cris };
  }
  return { haz, rueda, AX, TK, RAD };
})();
