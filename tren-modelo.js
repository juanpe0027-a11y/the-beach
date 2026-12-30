'use strict';
// =====================================================================================
//  EL TREN DEL MINERAL, su forma: locomotora de vapor de vía estrecha con su ténder y los vagones tolva. La usan el alto horno (horno-modelo.js)
//  y la vía del muelle (muelle-tren.js). Todo a torno y con curvas: caldera con remaches y zunchos, domos, chimenea, cilindros, bielas y cruceta
//  que se mueven con las ruedas, carbón de verdad y las chapas gastadas. Sin nombres ni escudos: el número es inventado.
//  Medidas en metros: x hacia delante, y hacia arriba, z a la derecha; el cero, en el suelo. La cabeza del carril está a 0,19 y el ancho es 1,12.
// =====================================================================================
const TREN = (() => {
  const { rb, bar, cil } = COCHES, { tubo, piel } = FORMAS, NM = IS_MOBILE, Q = (a, b) => (NM ? b : a), PI = Math.PI, LADOS = [-1, 1], VIA = 0.19, AN = 0.56;
  const NEG = 0x2f3132, HUMO = 0x211f1e, ROJO = 0x5c211b, LATON = 0x8a7040, ACERO = 0x94938e, OXI = 0x5d4034, GRIS = 0x44494d;
  const R1 = 0.56, R2 = 0.36, MOT = [2, 0.85, -0.3, -1.45], CIG = 0.26, BIELA = 1.62, YE = VIA + R1;
  const Z = [PI / 2, 0, 0], X = [0, 0, PI / 2];
  const v2 = L => L.map(p => new T.Vector2(...p));
  const torno = (L, n = Q(32, 20)) => new T.LatheGeometry(v2(L), n);
  // el mismo torno, pero tumbado a lo largo de x: cada punto es [radio, x]
  const eje = (L, c, y, z = 0, n) => [torno(L.map(([r, x]) => [r, -x]), n), c, [0, y, z], X];
  let MT = null, G = null;
  const mats = () => MT ||= {   // con la mugre del horno por encima; el acero de las bielas, limpio y engrasado
    P: HORNOM.sucio(MAT(0xffffff, 0.66, 0.3, { vertexColors: true, side: T.DoubleSide, envMapIntensity: 1.35 }), 0.3, 'tren'),
    M: HORNOM.sucio(MAT(0xffffff, 0.44, 0.75, { vertexColors: true }), 0.5, 'tren-m'),
    C: MAT(0x1b1b1d, 0.62, 0.15, { flatShading: true }),
    L: new T.MeshPhysicalMaterial({ color: 0xfff1c8, roughness: 0.12, clearcoat: 1, emissive: 0xffd58a, emissiveIntensity: 0.25 }),
  };
  // una hilera de remaches: medias bolas pequeñas, todas en una malla
  const remache = new T.SphereGeometry(0.0165, 6, 3, 0, TAU, 0, PI / 2);
  const remaches = (P, n, f, c = NEG) => {
    if (NM) return;
    for (let i = 0; i < n; i++) {
      const [p, r] = f(i, n);
      P.push([remache, c, p, r]);
    }
  };

  // ---- un eje con sus dos ruedas: llanta con pestaña, radios que se ensanchan hacia el cubo y, en las motrices, contrapeso
  function rueda(r, radios, motriz) {
    const P = [[cil(0.07, AN * 2 + 0.1, 14), GRIS, [0, 0, 0], Z]];
    for (const s of LADOS) {
      const L = [[r - 0.085, -0.05], [r - 0.02, -0.055], [r, -0.045], [r + 0.004, 0.03], [r + 0.032, 0.042], [r + 0.03, 0.062], [r - 0.02, 0.066], [r - 0.085, 0.06], [r - 0.085, -0.05]];
      P.push([torno(L.map(([a, b]) => [a, -s * b]), Q(44, 26)), 0x8b8e90, [0, 0, s * AN], Z], [torno([[r - 0.1, -0.035], [r - 0.083, -0.045], [r - 0.083, 0.045], [r - 0.1, 0.035], [r - 0.1, -0.035]], Q(44, 26)), ROJO, [0, 0, s * AN], Z],
        [torno([[0, 0.085], [0.07, 0.085], [0.1, 0.07], [0.125, 0.03], [0.125, -0.03], [0.1, -0.07], [0, -0.07]], 22), ROJO, [0, 0, s * AN], Z]);
      for (let i = 0; i < radios; i++) {
        const a = i / radios * TAU, m = (r - 0.02) / 2 + 0.02, g = new T.CylinderGeometry(0.02, 0.034, r - 0.17, 8);
        g.scale(1, 1, 0.72);
        P.push([g, ROJO, [Math.cos(a) * m, Math.sin(a) * m, s * AN], [0, 0, a - PI / 2]]);
      }
      if (!motriz) continue;
      const w = s > 0 ? PI / 2 : 0, K = new T.Shape();   // el contrapeso, al otro lado de la muñequilla
      K.absarc(0, 0, r - 0.09, w + PI - 0.62, w + PI + 0.62, false);
      K.absarc(0, 0, r - 0.27, w + PI + 0.42, w + PI - 0.42, true);
      P.push([new T.ExtrudeGeometry(K, { depth: 0.07, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2, curveSegments: 12 }), ROJO, [0, 0, s * AN - 0.035]],
        [cil(0.055, 0.2, 16), ACERO, [Math.cos(w) * CIG, Math.sin(w) * CIG, s * (AN + 0.1)], Z]);
    }
    return mergeParts(P);
  }
  const tope = (P, x, y, z, s) => P.push(eje([[0, x + s * 0.34], [0.1, x + s * 0.335], [0.165, x + s * 0.315], [0.17, x + s * 0.295], [0.06, x + s * 0.28], [0.055, x + s * 0.18], [0.085, x + s * 0.17], [0.095, x], [0, x]], 0x3a3d40, y, z, 20));
  // el gancho y sus eslabones
  const gancho = (P, x, s) => P.push([tubo([[x, 1.03, 0], [x + s * 0.13, 1.03, 0], [x + s * 0.2, 0.99, 0], [x + s * 0.17, 0.94, 0], [x + s * 0.12, 0.95, 0]], u => 0.034 - 0.014 * u, 14, 8), GRIS],
    [new T.TorusGeometry(0.055, 0.013, 7, 16), GRIS, [x + s * 0.13, 0.9, 0], [0, PI / 2, 0]], [new T.TorusGeometry(0.055, 0.013, 7, 16), GRIS, [x + s * 0.13, 0.81, 0]]);
  const ballesta = (P, x, y, z, l = 0.42) => {
    for (let i = 0; i < 5; i++) {
      const k = l * (1 - i * 0.17);
      P.push([piel(8, 1, (u, v) => {
        const q = u * 2 - 1;
        return [x + q * k, y - i * 0.021 + q * q * 0.06, z + (v - 0.5) * 0.075];
      }), HUMO], [piel(8, 1, (u, v) => {
        const q = u * 2 - 1;
        return [x + q * k, y - i * 0.021 + q * q * 0.06 - v * 0.016, z + 0.0375];
      }), GRIS], [piel(8, 1, (u, v) => {
        const q = u * 2 - 1;
        return [x + q * k, y - i * 0.021 + q * q * 0.06 - v * 0.016, z - 0.0375];
      }), GRIS]);
    }
    P.push([rb(0.07, 0.13, 0.095, 0.012), GRIS, [x, y - 0.045, z]]);
  };

  function maquina() {
    const P = [], M = [], yc = 2.02;
    // la caldera: virolas, caja de humos más ancha y su puerta abombada con bisagras y volante
    P.push(eje([[0, -1.72], [0.7, -1.72], [0.72, -1.7], [0.72, 0.42], [0.705, 0.44], [0.705, 2.62], [0.775, 2.64], [0.785, 2.67], [0.785, 3.74], [0.77, 3.79], [0.7, 3.8]], NEG, yc, 0, Q(48, 28)));
    P.push(eje([[0.7, 3.79], [0.66, 3.82], [0.64, 3.83], [0.56, 3.87], [0.36, 3.935], [0.12, 3.96], [0, 3.963]], HUMO, yc, 0, Q(40, 24)));
    M.push([new T.TorusGeometry(0.655, 0.013, 8, Q(48, 28)), GRIS, [3.822, yc, 0], [0, PI / 2, 0]]);
    P.push([tubo([[3.86, yc + 0.17, -0.6], [3.93, yc + 0.17, -0.3], [3.965, yc + 0.17, 0.1]], u => 0.022 - 0.01 * u, 12, 8), GRIS], [tubo([[3.86, yc - 0.17, -0.6], [3.93, yc - 0.17, -0.3], [3.965, yc - 0.17, 0.1]], u => 0.022 - 0.01 * u, 12, 8), GRIS],
      bar([3.88, yc - 0.26, -0.6], [3.88, yc + 0.26, -0.6], 0.018, GRIS, 8));
    M.push([new T.TorusGeometry(0.1, 0.013, 8, 22), ACERO, [4.04, yc, 0], [0, PI / 2, 0]], bar([3.95, yc, 0], [4.07, yc, 0], 0.022, ACERO, 10), bar([4.04, yc - 0.1, 0], [4.04, yc + 0.1, 0], 0.009, ACERO, 6), bar([4.04, yc, -0.1], [4.04, yc, 0.1], 0.009, ACERO, 6));
    for (const [x, r] of [[-1.15, 0.727], [-0.35, 0.727], [0.42, 0.727], [1.2, 0.712], [1.95, 0.712]]) M.push([new T.CylinderGeometry(r, r, 0.055, Q(44, 26), 1, true), LATON, [x, yc, 0], X]);
    for (const [x, r] of [[2.67, 0.786], [3.72, 0.785], [3.05, 0.785], [0.36, 0.72]]) remaches(P, 44, (i, n) => {
      const a = i / n * TAU;
      return [[x, yc + Math.cos(a) * r, Math.sin(a) * r], [a, 0, 0]];
    }, r > 0.75 ? HUMO : NEG);
    // chimenea con su labio, domo del vapor, arenero y las válvulas de seguridad
    P.push([torno([[0.34, 0], [0.3, 0.06], [0.235, 0.16], [0.21, 0.3], [0.225, 0.62], [0.255, 0.8], [0.29, 0.86], [0.3, 0.89], [0.285, 0.92], [0.25, 0.92], [0.2, 0.86], [0.18, 0.4], [0.18, 0.1]], Q(34, 20)), HUMO, [3.2, yc + 0.72, 0]]);
    M.push([new T.TorusGeometry(0.286, 0.02, 10, Q(34, 20)), LATON, [3.2, yc + 1.6, 0], [PI / 2, 0, 0]]);
    const domo = (x, r, h, c) => [torno([[r * 1.42, 0], [r * 1.2, 0.05], [r * 1.04, 0.14], [r, 0.22], [r, h - r * 0.7], [r * 0.96, h - r * 0.45], [r * 0.8, h - r * 0.2], [r * 0.5, h - r * 0.05], [0, h]], Q(34, 20)), c, [x, yc + 0.64, 0]];
    P.push(domo(1.55, 0.31, 0.78, NEG), domo(0.42, 0.27, 0.6, NEG));
    M.push([new T.TorusGeometry(0.313, 0.012, 8, Q(34, 20)), LATON, [1.55, yc + 1.14, 0], [PI / 2, 0, 0]], [cil(0.05, 0.05, 14), LATON, [0.42, yc + 1.25, 0]]);
    for (const z of LADOS) {
      M.push([torno([[0.06, 0], [0.06, 0.05], [0.036, 0.07], [0.036, 0.22], [0.048, 0.24], [0.03, 0.28], [0, 0.29]], 16), LATON, [-0.72, yc + 0.7, z * 0.1]]);
      P.push([tubo([[0.42, yc + 0.8, z * 0.25], [0.5, yc + 0.5, z * 0.62], [0.55, yc, z * 0.76], [0.6, 1.4, z * 0.74], [0.62, 0.85, z * 0.6]], () => 0.019, Q(24, 14), 8), HUMO],   // el tubo de la arena
        [tubo([[3.05, yc + 0.35, z * 0.74], [3.1, yc - 0.1, z * 0.86], [3.2, yc - 0.55, z * 0.86], [3.3, 1.12, z * 0.88]], () => 0.075, Q(20, 12), 14), HUMO],   // el del vapor, a los cilindros
        [tubo([[-1.6, yc + 0.42, z * 0.7], [-0.4, yc + 0.38, z * 0.75], [1.6, yc + 0.3, z * 0.745], [2.5, yc + 0.05, z * 0.76], [2.6, yc - 0.28, z * 0.72]], () => 0.022, Q(30, 16), 8), GRIS]);
      M.push(bar([-1.7, yc + 0.62, z * 0.56], [3.72, yc + 0.62, z * 0.56], 0.015, ACERO, 8));   // el pasamanos y sus soportes
      for (const x of [-1.2, 0.1, 1.2, 2.3, 3.5]) M.push([new T.SphereGeometry(0.024, 10, 8), ACERO, [x, yc + 0.62, z * 0.56]], bar([x, yc + 0.62, z * 0.56], [x, yc + 0.5, z * 0.5], 0.01, ACERO, 6));
    }
    M.push([torno([[0, 0], [0.032, 0], [0.026, 0.05], [0.026, 0.16], [0.038, 0.17], [0, 0.2]], 12), LATON, [-1.35, yc + 0.7, 0]]);   // el silbato
    // el hogar, por debajo, y el cenicero
    P.push([rb(1.5, 0.9, 0.98, 0.07), NEG, [-1.05, 1.42, 0]]);
    // bastidor de chapa con sus aligeramientos, y la placa de andar, que sube en curva sobre los cilindros
    for (const z of LADOS) {
      const F = new T.Shape(v2([[-3.05, 0.86], [-2.9, 1.18], [3.9, 1.18], [4.02, 1.06], [4.02, 0.92], [2.8, 0.78], [-2.3, 0.72]]));
      for (const x of [2.72, 1.43, 0.28, -0.88, -2.2]) F.holes.push(new T.Path().absellipse(x, 0.96, 0.2, 0.1, 0, TAU));
      P.push([new T.ExtrudeGeometry(F, { depth: 0.035, bevelEnabled: false, curveSegments: 12 }), ROJO, [0, 0, z * 0.42 - 0.0175]]);
      P.push([piel(Q(34, 20), 3, (u, v) => {
        const x = lerp(-3.1, 4.05, u), y = 1.4 + 0.11 * smooth(2.3, 2.75, x) - 0.32 * smooth(3.72, 4.05, x);
        return [x, y - (v > 0.5 ? (v - 0.5) * 0.16 : 0), z * (v < 0.5 ? lerp(0.5, 1.09, v * 2) : 1.09)];
      }), HUMO]);
      M.push([piel(Q(34, 20), 1, (u, v) => {
        const x = lerp(-3.1, 4.05, u), y = 1.4 + 0.11 * smooth(2.3, 2.75, x) - 0.32 * smooth(3.72, 4.05, x);
        return [x, y - 0.075 - v * 0.022, z * 1.094];
      }), 0x8c2a22]);
      for (const x of MOT) ballesta(P, x, YE + 0.36, z * 0.6);
      // cilindro y caja de vapor, con sus tapas atornilladas; las guías de la cruceta
      P.push(eje([[0, 2.86], [0.09, 2.86], [0.1, 2.9], [0.25, 2.91], [0.265, 2.93], [0.265, 2.98], [0.235, 3], [0.235, 3.62], [0.265, 3.64], [0.265, 3.69], [0.25, 3.71], [0.12, 3.74], [0, 3.75]], NEG, YE, z * 0.9, Q(28, 18)),
        eje([[0, 2.92], [0.14, 2.93], [0.15, 2.96], [0.125, 3], [0.125, 3.6], [0.15, 3.64], [0.14, 3.67], [0, 3.69]], NEG, YE + 0.36, z * 0.86, 22), [rb(0.62, 0.34, 0.3, 0.05), HUMO, [3.3, YE + 0.18, z * 0.84]]);
      if (!NM) for (const x of [2.9, 3.72]) for (let i = 0; i < 10; i++) M.push([cil(0.014, 0.03, 6), GRIS, [x, YE + Math.cos(i / 10 * TAU) * 0.2, z * 0.9 + Math.sin(i / 10 * TAU) * 0.2], X]);
      M.push(bar([2.12, YE + 0.1, z * 0.9], [2.9, YE + 0.1, z * 0.9], 0.021, ACERO, 10), bar([2.12, YE - 0.1, z * 0.9], [2.9, YE - 0.1, z * 0.9], 0.021, ACERO, 10));
      P.push([rb(0.05, 0.34, 0.12, 0.015), GRIS, [2.1, YE, z * 0.9]], bar([2.1, YE + 0.15, z * 0.88], [2.1, 1.38, z * 0.8], 0.026, GRIS, 8));
      P.push([cil(0.115, 0.62, 18), HUMO, [1.35, 1.6, z * 0.98], X]);   // depósito del aire, sobre la placa
      for (const x of [1.13, 1.57]) M.push([new T.TorusGeometry(0.117, 0.01, 6, 20), GRIS, [x, 1.6, z * 0.98], [0, PI / 2, 0]]);
      // estribos de atrás y de delante
      for (const y of [0.52, 0.9]) P.push([rb(0.42, 0.03, 0.2, 0.012), HUMO, [-2.55, y, z * 1.06]]);
      for (const x of [-2.75, -2.35]) P.push(bar([x, 1.36, z * 1.02], [x, 0.5, z * 1.05], 0.014, HUMO, 7));
      tope(P, 4.12, 1.05, z * 0.62, 1);
      M.push(bar([4.02, 1.35, z * 0.92], [4.02, 1.75, z * 0.92], 0.014, ACERO, 8));
    }
    P.push([rb(0.09, 0.46, 2.16, 0.03), ROJO, [4.09, 1.05, 0]], [rb(0.2, 0.03, 1.1, 0.01), HUMO, [4.0, 1.42, 0]]);
    remaches(P, 14, i => [[4.137, 1.05 + (i % 2 ? 0.17 : -0.17), (i >> 1) * 0.31 - 0.93], [0, 0, -PI / 2]], ROJO);
    gancho(P, 4.13, 1);
    // las estufas del quitapiedras
    for (const z of LADOS) P.push([tubo([[3.95, 0.86, z * 0.5], [4.12, 0.6, z * 0.54], [4.2, 0.3, z * 0.56]], u => 0.03 - 0.008 * u, 10, 8), ROJO]);
    P.push(bar([4.16, 0.42, -0.55], [4.16, 0.42, 0.55], 0.02, ROJO, 8));
    // cabina: frente con dos ventanas redondas, costados con su hueco de borde curvo y techo abombado con alero
    const FR = new T.Shape(v2([[-1.09, 1.4], [-1.09, 3], [-0.7, 3.2], [0, 3.3], [0.7, 3.2], [1.09, 3], [1.09, 1.4]]));
    for (const z of LADOS) FR.holes.push(new T.Path().absarc(z * 0.78, 2.62, 0.17, 0, TAU));
    const pared = new T.ExtrudeGeometry(FR, { depth: 0.04, bevelEnabled: false, curveSegments: 20 }).rotateY(PI / 2);
    P.push([pared, NEG, [-1.72, 0, 0]]);
    for (const z of LADOS) {
      M.push([new T.TorusGeometry(0.175, 0.016, 8, 26), LATON, [-1.67, 2.62, z * 0.78], [0, PI / 2, 0]]);
      const C = new T.Shape();
      C.moveTo(-1.7, 1.38);
      C.lineTo(-1.7, 3.02);
      C.lineTo(-3.02, 3.02);
      C.lineTo(-3.02, 2.95);
      C.bezierCurveTo(-2.72, 2.8, -2.8, 2.2, -3.02, 2.16);
      C.lineTo(-3.02, 1.38);
      const V = new T.Path();   // la ventanilla
      V.moveTo(-1.95, 2.2);
      V.lineTo(-1.95, 2.72);
      V.quadraticCurveTo(-1.95, 2.84, -2.07, 2.84);
      V.lineTo(-2.43, 2.84);
      V.quadraticCurveTo(-2.55, 2.84, -2.55, 2.72);
      V.lineTo(-2.55, 2.2);
      C.holes.push(V);
      P.push([new T.ExtrudeGeometry(C, { depth: 0.035, bevelEnabled: false, curveSegments: 12 }), NEG, [0, 0, z * 1.09 - 0.0175]], [rb(0.66, 0.035, 0.1, 0.014), 0x6a4a2c, [-2.25, 2.19, z * 1.09]]);
      remaches(P, 14, i => [[-1.78 - i * 0.092, 1.5, z * 1.11], [z * PI / 2, 0, 0]]);
      M.push(bar([-3.06, 1.55, z * 1.12], [-3.06, 2.25, z * 1.12], 0.014, ACERO, 8), [rb(0.42, 0.2, 0.012, 0.005), 0x9c2a22, [-2.35, 1.82, z * 1.115]]);
    }
    P.push([piel(4, Q(20, 12), (u, v) => {
      const q = v * 2 - 1;
      return [lerp(-1.5, -3.25, u), 3.3 - 0.3 * Math.pow(Math.abs(q), 2.2), q * 1.2];
    }), HUMO], [piel(4, Q(20, 12), (u, v) => {
      const q = v * 2 - 1;
      return [lerp(-1.5, -3.25, u), 3.345 - 0.3 * Math.pow(Math.abs(q), 2.2), q * 1.215];
    }), HUMO], [rb(1.45, 0.06, 2.1, 0.02), 0x4a3524, [-2.4, 1.38, 0]], [rb(0.5, 0.05, 0.6, 0.02), HUMO, [-2.3, 3.36, 0]]);
    // dentro: la puerta del hogar, el nivel del agua, los relojes y la palanca del regulador
    P.push([new T.CylinderGeometry(0.62, 0.62, 0.06, 26), HUMO, [-1.76, 2.02, 0], X], [cil(0.2, 0.04, 20), OXI, [-1.8, 1.72, 0], X]);
    for (const [y, z] of [[2.5, -0.2], [2.5, 0.2], [2.3, 0.42]]) M.push([cil(0.075, 0.04, 18), LATON, [-1.81, y, z], X], [cil(0.062, 0.043, 18), 0xf0ece0, [-1.812, y, z], X]);
    M.push(bar([-1.82, 2.2, -0.12], [-1.95, 2.28, 0.3], 0.014, ACERO, 8), bar([-1.83, 1.95, -0.42], [-1.83, 2.35, -0.42], 0.012, 0xe8e8e2, 8));
    // los dos faroles
    for (const [x, y, z] of [[3.72, yc + 0.98, 0], [4.02, 1.6, 0.55], [4.02, 1.6, -0.55]]) {
      const k = z ? 0.72 : 1;
      P.push(eje([[0, x - 0.15 * k], [0.1 * k, x - 0.14 * k], [0.15 * k, x - 0.04 * k], [0.16 * k, x + 0.1 * k], [0.145 * k, x + 0.11 * k]], HUMO, y, z, 24), [cil(0.04 * k, 0.07 * k, 12), HUMO, [x, y + 0.18 * k, z]], [rb(0.12 * k, 0.16 * k, 0.1 * k, 0.02), HUMO, [x - 0.02, y - 0.2 * k, z]]);
      M.push([new T.TorusGeometry(0.15 * k, 0.014, 8, 26), LATON, [x + 0.105 * k, y, z], [0, PI / 2, 0]]);
    }
    return [P, M];
  }
  // el ténder: caja con las esquinas redondas y el borde que se abre, carbón, dos boogies y escalera
  function tender(P, M) {
    const x0 = -7.02, x1 = -3.62, y0 = 1.16, contorno = (e, n) => {
      const a = n * TAU, c = Math.cos(a), s = Math.sin(a), q = 0.22, w = 1.05 + e, l = (x1 - x0) / 2 + e;
      return [(x0 + x1) / 2 + Math.sign(c) * Math.pow(Math.abs(c), q) * l, Math.sign(s) * Math.pow(Math.abs(s), q) * w];
    };
    P.push([piel(8, Q(72, 44), (u, v) => {
      const y = u * 1.42, [x, z] = contorno(u > 0.86 ? (u - 0.86) * 0.75 : 0, v);
      return [x, y0 + y, z];
    }), NEG], [piel(1, Q(72, 44), (u, v) => {
      const [x, z] = contorno(-0.03 - u * 0.6, v);
      return [x, y0 + 1.16, z];
    }), HUMO], [rb(3.5, 0.2, 1.7, 0.04), ROJO, [-5.32, 1.06, 0]], [rb(0.09, 0.42, 2.1, 0.03), ROJO, [-7.12, 1.05, 0]]);
    for (const z of LADOS) {
      remaches(P, 32, i => [[-3.85 - i * 0.094, y0 + 0.1, z * 1.052], [z * PI / 2, 0, 0]]);
      remaches(P, 32, i => [[-3.85 - i * 0.094, y0 + 1.08, z * 1.052], [z * PI / 2, 0, 0]]);
      for (const x of [-4.75, -5.9]) remaches(P, 9, i => [[x, y0 + 0.2 + i * 0.1, z * 1.052], [z * PI / 2, 0, 0]]);
      tope(P, -7.16, 1.05, z * 0.62, -1);
      M.push(bar([-3.56, 1.5, z * 1.06], [-3.56, 2.35, z * 1.06], 0.014, ACERO, 8), bar([-7.13, 1.3, z * 0.78], [-7.13, 2.7, z * 0.78], 0.013, ACERO, 8));
      const B = new T.Shape(v2([[-0.95, 0.62], [-0.75, 0.66], [-0.5, 0.42], [0.5, 0.42], [0.75, 0.66], [0.95, 0.62], [0.95, 0.54], [0.72, 0.5], [0.5, 0.33], [-0.5, 0.33], [-0.72, 0.5], [-0.95, 0.54]]));
      for (const x of [-4.55, -6.1]) {
        P.push([new T.ExtrudeGeometry(B, { depth: 0.05, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1 }), GRIS, [x, 0.1, z * 0.72 - 0.025]]);
        for (const e of [-0.5, 0.5]) P.push([rb(0.2, 0.2, 0.12, 0.04), HUMO, [x + e, VIA + R2, z * 0.74]], [cil(0.06, 0.04, 14), GRIS, [x + e, VIA + R2, z * 0.81], Z]);
        ballesta(P, x, 0.72, z * 0.74, 0.34);
      }
    }
    for (let i = 0; i < 5; i++) M.push(bar([-7.15, 1.4 + i * 0.27, 0.62], [-7.15, 1.4 + i * 0.27, 0.92], 0.011, ACERO, 6));
    gancho(P, -7.16, -1);
    P.push([tubo([[-3.1, 1.12, 0.3], [-3.35, 1.0, 0.3], [-3.6, 1.1, 0.3]], () => 0.035, 10, 9), HUMO], [tubo([[-3.1, 1.12, -0.3], [-3.35, 1.0, -0.3], [-3.6, 1.1, -0.3]], () => 0.035, 10, 9), HUMO], [rb(0.75, 0.035, 1.5, 0.01), GRIS, [-3.38, 1.4, 0]]);
  }
  // un montón de trozos: carbón o piedra. Cada uno es una bola abollada; f(i) da su sitio y su tamaño
  function trozos(n, f, sem = 7) {
    let q = sem;
    const az = () => (q = q * 16807 % 2147483647) / 2147483647, P = [];
    const V = [0, 1, 2, 3].map(() => {
      const g = new T.IcosahedronGeometry(1, 0), p = g.attributes.position, K = {};
      for (let i = 0; i < p.count; i++) {
        const k = [p.getX(i), p.getY(i), p.getZ(i)].map(a => a.toFixed(2)).join(), m = K[k] ||= 0.72 + az() * 0.5;
        p.setXYZ(i, p.getX(i) * m, p.getY(i) * m, p.getZ(i) * m);
      }
      g.computeVertexNormals();
      return g;
    });
    for (let i = 0; i < n; i++) {
      const [x, y, z, r] = f(az), k = 0.7 + az() * 0.5;
      P.push([V[i % 4], new T.Color().setScalar(k).getHex(), [x, y, z], [az() * 6, az() * 6, az() * 6], [r, r * (0.7 + az() * 0.4), r]]);
    }
    return mergeParts(P);
  }

  // ---- las bielas de un lado: la de acoplar los cuatro ejes, la motriz, la cruceta con su vástago
  function varillas() {
    const barra = (a, b, h, ojo) => {   // un pletina de cantos redondos entre dos ojos
      const s = new T.Shape(), L = b - a;
      s.moveTo(0.02, h);
      s.quadraticCurveTo(L / 2, h * 1.5, L - 0.02, h);
      s.lineTo(L - 0.02, -h);
      s.quadraticCurveTo(L / 2, -h * 1.5, 0.02, -h);
      return [[new T.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 }), ACERO, [a, 0, -0.015]], ...[a, b].map(x => [torno([[0, 0.038], [ojo, 0.038], [ojo + 0.01, 0.028], [ojo + 0.01, -0.028], [ojo, -0.038], [0, -0.038]], 22), ACERO, [x, 0, 0], Z])];
    };
    const A = [];
    for (let i = 0; i < 3; i++) A.push(...barra(MOT[i + 1], MOT[i], 0.042, 0.082));
    for (const x of MOT) A.push([cil(0.04, 0.09, 14), LATON, [x, 0, 0], Z]);
    return { A: mergeParts(A), B: mergeParts([...barra(0, BIELA, 0.05, 0.095), [cil(0.045, 0.1, 14), LATON, [0, 0, 0], Z]]),
      C: mergeParts([[rb(0.24, 0.24, 0.1, 0.02), GRIS, [0, 0, 0]], [cil(0.05, 0.13, 16), ACERO, [0, 0, 0], Z], bar([0.1, 0, 0], [0.98, 0, 0], 0.027, ACERO, 14)]) };
  }
  function locomotora() {
    if (!G) {
      const [P, M] = maquina();
      tender(P, M);
      G = { P: mergeParts(P), M: mergeParts(M), r1: rueda(R1, 11, true), r2: rueda(R2, 8, false), v: varillas(),
        carbon: trozos(Q(420, 170), az => {
          const x = lerp(-6.55, -3.95, az()), z = (az() * 2 - 1) * 0.86, y = 2.3 + 0.42 * (1 - Math.pow(Math.abs(z) / 0.95, 2)) * (0.75 + 0.35 * Math.sin((x + 3.9) * -1.15));
          return [x, y, z, 0.075 + az() * 0.075];
        }), luz: mergeParts([[3.835, 3, 0, 0.14], [4.1, 1.6, 0.55, 0.1], [4.1, 1.6, -0.55, 0.1]].map(([x, y, z, r]) => [new T.SphereGeometry(r, 18, 8, 0, TAU, 0, PI / 2), 0xffffff, [x, y, z], [0, 0, -PI / 2], [1, 0.32, 1]])) };
    }
    const m = mats(), o = new T.Group(), pone = (g, k, en = o) => {
      const e = new T.Mesh(g, k);
      e.castShadow = e.receiveShadow = true;
      en.add(e);
      return e;
    };
    for (const [g, k] of [[G.P, m.P], [G.M, m.M], [G.carbon, m.C], [G.luz, m.L]]) pone(g, k);
    const ejes = (L, g, r) => L.map(x => {
      const e = pone(g, m.P);
      e.position.set(x, VIA + r, 0);
      return e;
    });
    const E1 = ejes(MOT, G.r1, R1), E2 = ejes([3.3, -4.05, -5.05, -5.6, -6.6], G.r2, R2);
    const V = LADOS.map(z => ({ z, a: pone(G.v.A, m.M), b: pone(G.v.B, m.M), c: pone(G.v.C, m.M) }));
    o.rueda = d => {   // d: metros andados hacia delante
      const a = d / R1;
      for (const e of E1) e.rotation.z = -a;
      for (const e of E2) e.rotation.z = -d / R2;
      for (const v of V) {
        const w = -a + (v.z > 0 ? PI / 2 : 0), x = Math.cos(w) * CIG, y = Math.sin(w) * CIG, q = Math.sqrt(BIELA * BIELA - y * y);
        v.a.position.set(x, YE + y, v.z * 0.745);
        v.b.position.set(MOT[1] + x, YE + y, v.z * 0.83);
        v.b.rotation.z = Math.atan2(-y, q);
        v.c.position.set(MOT[1] + x + q, YE, v.z * 0.9);
      }
    };
    o.rueda(0);
    o.humo = [3.2, 3.75];
    return o;
  }

  // ---- el vagón tolva: costados de chapa con nervios, testeros inclinados, las bocas con su palanca, bastidor, topes y ejes con ballestas
  let W = null;
  function tolva() {
    if (!W) {
      const P = [], c = 0x7a4c3c, c2 = 0x633f33, w = 1.05;
      for (const z of LADOS) {
        const F = new T.Shape(v2([[-2.42, 3.02], [2.42, 3.02], [2.42, 2.3], [0.95, 1.12], [-0.95, 1.12], [-2.42, 2.3]]));
        P.push([new T.ExtrudeGeometry(F, { depth: 0.03, bevelEnabled: false }), c, [0, 0, z * w - 0.015]]);
        for (const x of [-2.36, -1.42, -0.48, 0.48, 1.42, 2.36]) {   // nervios en U, con remaches
          const y = Math.abs(x) > 0.95 ? lerp(1.12, 2.3, (Math.abs(x) - 0.95) / 1.47) : 1.12;
          P.push([rb(0.085, 3 - y, 0.07, 0.022), c2, [x, (3 + y) / 2, z * (w + 0.045)]]);
          remaches(P, Math.round((3 - y) / 0.13), i => [[x, y + 0.08 + i * 0.13, z * (w + 0.082)], [z * PI / 2, 0, 0]], c);
        }
        P.push([tubo([[-2.44, 3.03, z * (w + 0.03)], [0, 3.035, z * (w + 0.03)], [2.44, 3.03, z * (w + 0.03)]], () => 0.045, 4, 10), c2], [rb(4.9, 0.17, 0.08, 0.02), HUMO, [0, 0.96, z * 0.78]], [rb(4.9, 0.03, 0.17, 0.01), HUMO, [0, 1.05, z * 0.78]], [rb(4.9, 0.03, 0.17, 0.01), HUMO, [0, 0.87, z * 0.78]]);
        for (const x of LADOS) {
          tope(P, x * 2.62, 0.98, z * 0.62, x);
          P.push([rb(0.09, 1.5, 0.12, 0.02), HUMO, [x * 2.36, 1.72, z * 0.86]], [rb(0.2, 0.22, 0.14, 0.04), HUMO, [x * 1.7, VIA + R2, z * 0.76]], [cil(0.065, 0.04, 14), GRIS, [x * 1.7, VIA + R2, z * 0.84], Z],
            bar([x * 1.55, 0.88, z * 0.78], [x * 1.62, 0.5, z * 0.78], 0.024, HUMO, 7), bar([x * 1.85, 0.88, z * 0.78], [x * 1.78, 0.5, z * 0.78], 0.024, HUMO, 7),
            [tubo([[x * 1.12, 0.86, z * 0.56], [x * 1.18, 0.6, z * 0.56], [x * 1.27, 0.42, z * 0.56]], () => 0.045, 8, 9), GRIS]);   // la zapata
          ballesta(P, x * 1.7, 0.82, z * 0.76);
        }
        // la boca, su compuerta y la palanca que la abre
        P.push([rb(1.5, 0.34, 0.03, 0.01), c2, [0, 0.98, z * 0.93], [z * 0.5, 0, 0]], bar([-0.8, 1.13, z * 1], [0.8, 1.13, z * 1], 0.03, GRIS, 10), [tubo([[0.75, 1.12, z * 1.04], [0.85, 1.4, z * 1.16], [0.98, 1.72, z * 1.18]], u => 0.022 - u * 0.005, 12, 8), GRIS], [new T.SphereGeometry(0.03, 10, 8), GRIS, [0.985, 1.74, z * 1.18]]);
      }
      for (const x of LADOS) {
        P.push([rb(0.035, 0.74, w * 2, 0.01), c, [x * 2.42, 2.66, 0]], [rb(1.9, 0.035, w * 2, 0.01), c2, [x * 1.685, 1.71, 0], [0, 0, x * 0.677]], [rb(0.09, 0.05, w * 2 + 0.12, 0.015), c2, [x * 2.43, 3.03, 0]], [rb(0.1, 0.3, 1.86, 0.03), HUMO, [x * 2.57, 0.98, 0]]);
        for (const z of [-0.5, 0, 0.5]) P.push([rb(0.07, 0.72, 0.075, 0.02), c2, [x * 2.465, 2.66, z]]);
        gancho(P, x * 2.62, x);
        for (let i = 0; i < 4; i++) P.push(bar([x * 2.52, 1.5 + i * 0.32, -0.92], [x * 2.52, 1.5 + i * 0.32, -0.62], 0.012, GRIS, 6));
      }
      W = mergeParts(P);
    }
    const m = mats(), o = new T.Group(), caja = new T.Mesh(W, m.P);
    caja.castShadow = caja.receiveShadow = true;
    o.add(caja);
    const E = [-1.7, 1.7].map(x => {
      const e = new T.Mesh(W.eje ||= rueda(R2, 8, false), m.P);
      e.castShadow = true;
      e.position.set(x, VIA + R2, 0);
      o.add(e);
      return e;
    });
    o.ej = E;
    o.rueda = d => { for (const e of E) e.rotation.z = -d / R2; };
    return o;
  }
  // el mineral del vagón: un lomo de piedras
  let CG = null;
  const carga = () => CG ||= trozos(Q(320, 130), az => {
    const x = (az() * 2 - 1), z = (az() * 2 - 1), k = Math.sqrt(Math.max(0, 1 - x * x * 0.75)) * Math.sqrt(Math.max(0, 1 - z * z * 0.6));
    return [x * 2.2, k * 0.42, z * 0.93, 0.07 + az() * 0.09];
  }, 31);
  return { locomotora, tolva, carga, trozos };
})();
