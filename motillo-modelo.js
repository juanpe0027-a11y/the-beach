'use strict';
// =====================================================================================
//  LA MOTO PEQUEÑA DE CHASIS DE CHAPA, su forma: cuadro negro de una pieza que hace de depósito, asiento largo con costuras, faro redondo, manillar
//  alto con espejos, guardabarros y portabultos cromados, ruedas de doce pulgadas y el escape alto con su rejilla por la derecha.
//  Dónde están y quién las lleva, en motillo.js. Sin marcas: el dibujo del costado es inventado.
//  Medidas en metros: x hacia delante, y hacia arriba, z a la derecha; el cero, en el suelo y entre los dos ejes.
// =====================================================================================
const MOTILLOMOD = (() => {
  const { rb, bar, cil, dec, mB, MZ } = COCHES, { curva, piel, cuerpo, tubo } = FORMAS, NM = IS_MOBILE, Q = (a, b) => (NM ? b : a), LADOS = [-1, 1];
  const NEG = 0x141517, OSC = 0x232528, GRIS = 0x565a5f, ALU = 0xb4b9bd, CRO = 0xeef0f2, ORO = 0xd2a02c, AMB = 0xf07a12, ROJO = 0xb31714;
  const RAD = 0.235, DEL = [0.6, RAD], TRA = [-0.58, RAD], EJE = [0.285, 0.8];
  const CAIDA = Math.atan2(DEL[0] - EJE[0], EJE[1] - DEL[1]), LAR = Math.hypot(DEL[0] - EJE[0], EJE[1] - DEL[1]);
  const PINTURA = new T.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.08, side: T.DoubleSide });
  const CROMO = MAT(0xffffff, 0.16, 0.92, { vertexColors: true, side: T.DoubleSide }), METAL = MAT(0xffffff, 0.42, 0.6, { vertexColors: true, side: T.DoubleSide });
  const FARO = new T.MeshPhysicalMaterial({ color: 0xfdf6e2, roughness: 0.08, clearcoat: 1, emissive: 0x6a5f45 });

  // ---- el cuadro de chapa: por arriba casi recto, por abajo se descuelga hasta el eje del basculante y vuelve a subir bajo el asiento
  const ARR = curva([[-0.79, 0.628], [-0.6, 0.642], [-0.35, 0.655], [-0.12, 0.672], [0.05, 0.705], [0.2, 0.745], [0.262, 0.755], [0.288, 0.735]]);
  const ABA = curva([[-0.79, 0.6], [-0.62, 0.562], [-0.52, 0.515], [-0.45, 0.43], [-0.39, 0.352], [-0.32, 0.325], [-0.25, 0.35], [-0.17, 0.43], [-0.07, 0.515],
    [0.06, 0.56], [0.2, 0.6], [0.262, 0.625], [0.288, 0.66]]);
  const ANC = curva([[-0.79, 0.012], [-0.765, 0.05], [-0.6, 0.078], [-0.35, 0.082], [-0.1, 0.07], [0.08, 0.06], [0.2, 0.052], [0.262, 0.038], [0.288, 0.01]]);
  const RE = w => Math.sign(w) * Math.pow(Math.abs(w), 0.62);   // la chapa: costados planos y cantos redondos
  const chapa = (x, a, e = 0) => {
    const y0 = ABA(x), y1 = ARR(x), m = (y0 + y1) / 2, h = (y1 - y0) / 2;
    return [x, m + RE(Math.cos(a)) * (h + e), RE(Math.sin(a)) * (ANC(x) + e)];
  };
  const cuadro = () => {
    const J = Q(24, 16), g = piel(Q(52, 32), J, (u, v) => chapa(lerp(-0.79, 0.288, u), v * TAU)), N = g.attributes.normal;
    for (let i = 0; i <= Q(52, 32); i++) for (const k of [i * (J + 1), i * (J + 1) + J]) N.setXYZ(k, 0, 1, 0);   // que no se note la costura
    return g;
  };
  // el reborde donde se sueldan las dos mitades
  const reborde = () => {
    const P = [];
    for (let i = 0; i <= 26; i++) {
      const x = lerp(0.262, -0.77, i / 26);
      P.push([x, ABA(x) - 0.002, 0]);
    }
    return tubo(P, () => 0.0055, Q(70, 36), 8);
  };
  const pega = (s, x0, x1, y0, y1, I = 12, J = 8) => piel(I, J, (u, v) => {   // algo pegado al costado, entre esas medidas
    const x = lerp(x0, x1, u), y = lerp(y1, y0, v), b = ABA(x), t = ARR(x), m = (b + t) / 2, h = (t - b) / 2;
    const c = clamp(Math.abs(y - m) / h, 0, 0.995) ** (1 / 0.62);
    return [x, y, s * (Math.pow(Math.sqrt(1 - c * c), 0.62) * ANC(x) + 0.0022)];
  }, (p, u, v) => [s > 0 ? u : 1 - u, 1 - v]);

  // ---- el asiento: largo, más gordo por el medio, con sus costuras, la correa y los remaches de abajo
  const AS = { c: curva([[-0.77, 0.735], [-0.72, 0.735], [-0.45, 0.72], [-0.2, 0.715], [-0.1, 0.712], [-0.085, 0.71]]),
    up: curva([[-0.77, 0.01], [-0.755, 0.065], [-0.68, 0.098], [-0.45, 0.085], [-0.2, 0.08], [-0.12, 0.062], [-0.085, 0.01]]),
    dn: curva([[-0.77, 0.01], [-0.755, 0.05], [-0.68, 0.072], [-0.45, 0.062], [-0.2, 0.05], [-0.12, 0.045], [-0.085, 0.01]]),
    w: curva([[-0.77, 0.03], [-0.755, 0.085], [-0.68, 0.122], [-0.45, 0.126], [-0.25, 0.112], [-0.12, 0.078], [-0.085, 0.02]]) };
  const asi = (x, a, e = 0) => {
    const c = Math.cos(a), s = Math.sin(a), r = w => Math.sign(w) * Math.pow(Math.abs(w), 0.72);
    return [x, AS.c(x) + r(c) * ((c > 0 ? AS.up(x) : AS.dn(x)) + e), r(s) * (AS.w(x) + e)];
  };
  function asiento(N) {
    const J = Q(28, 18), I = Q(72, 34), ONDA = x => (x < -0.33 && x > -0.72 ? 0.0055 * Math.abs(Math.sin((x + 0.33) / 0.048 * Math.PI)) - 0.003 : 0);
    const g = piel(I, J, (u, v) => {
      const x = lerp(-0.77, -0.085, u), a = v * TAU;
      return asi(x, a, ONDA(x) * smooth(0.1, 0.6, Math.cos(a)));
    });
    const M = g.attributes.normal;
    for (let i = 0; i <= I; i++) for (const k of [i * (J + 1), i * (J + 1) + J]) M.setXYZ(k, M.getX(k), Math.abs(M.getY(k)), 0);
    N.push([g, NEG]);
    const arco = (x, a0, a1, r, c, e = 0.001) => N.push([tubo(Array.from({ length: 13 }, (_, i) => asi(x, lerp(a0, a1, i / 12), e)), () => r, Q(28, 14), 6), c]);
    arco(-0.335, -1.9, 1.9, 0.0075, 0x1d1f21, 0.004);   // la correa de agarrarse
    arco(-0.327, -1.9, 1.9, 0.0025, 0x3a3d40, 0.0075);
    for (const s of LADOS) {   // el vivo del canto
      N.push([tubo(Array.from({ length: 15 }, (_, i) => asi(lerp(-0.752, -0.105, i / 14), s * 1.32, 0.002)), () => 0.0034, Q(50, 24), 6), 0x2c2f32]);
      for (let i = 0; i < 9; i++) N.push([new T.SphereGeometry(0.0062, 6, 4), 0xc4c8cb, asi(lerp(-0.72, -0.14, i / 8), s * 1.98, 0.001)]);
    }
  }

  // ---- la rueda: goma con su dibujo, llanta negra de palos anchos y el disco
  function rueda(w, delante) {
    const h = w / 2, G = [], n = Q(16, 10), P = [], M = [], C = [];
    for (let i = 0; i <= n; i++) {
      const a = lerp(-2.0, 2.0, i / n);
      G.push(new T.Vector2(RAD - h * 0.9 + Math.cos(a) * h * 0.9, Math.sin(a) * h));
    }
    P.push([new T.LatheGeometry(G, Q(40, 26)), 0x1a1a1b, [0, 0, 0], MZ]);
    const k = Q(20, 10);
    for (let i = 0; i < k; i++) for (const s of LADOS) {   // los surcos, en espiga
      const a = i / k * TAU + (s > 0 ? 0.06 : 0), L = [];
      for (let j = 0; j < 5; j++) {
        const q = lerp(0.06, 1.02, j / 4), r = RAD - h * 0.9 + Math.cos(q) * h * 0.9 + 0.0004, b = a + q * 0.11;
        L.push([Math.cos(b) * r, Math.sin(b) * r, s * Math.sin(q) * h]);
      }
      P.push([tubo(L, () => 0.0026, 4, 4), 0x070708]);
    }
    const q = RAD - w * 0.72, ll = [[q - 0.012, -h * 0.74], [q + 0.006, -h * 0.8], [q + 0.007, -h * 0.62], [q - 0.012, -h * 0.46], [q - 0.02, 0], [q - 0.012, h * 0.46],
      [q + 0.007, h * 0.62], [q + 0.006, h * 0.8], [q - 0.012, h * 0.74], [q - 0.03, 0], [q - 0.012, -h * 0.74]].map(p => new T.Vector2(...p));
    M.push([new T.LatheGeometry(ll, Q(36, 24)), 0x1d1f21, [0, 0, 0], MZ], [cil(0.034, w * 0.72, 20), 0x24272a, [0, 0, 0], MZ]);
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * TAU + 0.4, E = (r, d) => [Math.cos(a + d) * r, Math.sin(a + d) * r, 0];
      for (const d of [-0.17, 0.17]) M.push([tubo([E(0.024, d * 2.2), E(q * 0.5, d * 1.05), E(q - 0.01, d * 1.5)], u => 0.0155 - 0.005 * Math.sin(u * Math.PI), Q(10, 6), 9), 0x1d1f21]);
    }
    const rd = delante ? 0.098 : 0.088, D = new T.Shape(), hu = new T.Path();
    D.absarc(0, 0, rd, 0, TAU, false);
    hu.absarc(0, 0, rd * 0.6, 0, TAU, true);
    D.holes.push(hu);
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * TAU, r = rd * (i % 2 ? 0.72 : 0.87), o = new T.Path();
      o.absarc(Math.cos(a) * r, Math.sin(a) * r, 0.0042, 0, TAU, true);
      D.holes.push(o);
    }
    const lado = delante ? -1 : 1;   // delante, el disco va por la izquierda; detrás, por la derecha, que por la izquierda va la cadena
    C.push([new T.ExtrudeGeometry(D, { depth: 0.0035, bevelEnabled: false, curveSegments: Q(24, 14) }), 0xc9cdd0, [0, 0, lado * (h * 0.78) - 0.002]]);
    for (let i = 0; i < 5; i++) M.push([cil(0.006, 0.012, 8), 0xc9cdd0, [Math.cos(i / 5 * TAU) * 0.048, Math.sin(i / 5 * TAU) * 0.048, lado * h * 0.8], MZ],
      bar([Math.cos(i / 5 * TAU) * 0.03, Math.sin(i / 5 * TAU) * 0.03, lado * h * 0.72], [Math.cos(i / 5 * TAU) * rd * 0.66, Math.sin(i / 5 * TAU) * rd * 0.66, lado * h * 0.77], 0.006, 0x2a2d30, 6));
    C.push([cil(0.009, w * 1.5, 12), ALU, [0, 0, 0], MZ]);
    return [mergeParts(P), mergeParts(M), mergeParts(C)];
  }
  // guardabarros: una lámina que abraza la rueda, con su canto vuelto
  function aleta(a0, a1, w, r) {
    const pt = (a, q, e = 0) => {
      const R = r - 0.03 * Math.pow(Math.abs(q), 2.6) + e, k = w * (1 - 0.3 * smooth(0.82, 1, Math.abs((a - a0) / (a1 - a0) * 2 - 1)));
      return [Math.cos(a) * R, Math.sin(a) * R, q * k];
    };
    const P = [[piel(Q(26, 16), Q(10, 8), (u, v) => pt(lerp(a0, a1, u), v * 2 - 1)), CRO]];
    for (const s of LADOS) P.push([tubo(Array.from({ length: 13 }, (_, i) => pt(lerp(a0, a1, i / 12), s)), () => 0.0035, Q(24, 14), 5), CRO]);
    return P;
  }

  // ---- lo que no gira. N: goma y plástico; M: metal mate; C: cromado; P: pintado
  function fijo() {
    const N = [], M = [], C = [], P = [[cuadro(), NEG], [reborde(), NEG]];
    asiento(N);
    N.push([cuerpo([[-0.74, 0.665, 0.02, 0.03, 0.02], [-0.7, 0.67, 0.088, 0.035, 0.035], [-0.4, 0.668, 0.092, 0.03, 0.03], [-0.16, 0.682, 0.066, 0.025, 0.03], [-0.12, 0.69, 0.02, 0.02, 0.02]], 12, 14), 0x0e0f10]);   // la base del asiento
    P.push([cil(0.032, 0.15, 22), NEG, [EJE[0], 0.735, 0], [0, 0, CAIDA]]);   // la pipa de la dirección
    for (const y of [0.078, -0.075]) C.push([cil(0.036, 0.014, 24), CRO, [EJE[0] - Math.sin(CAIDA) * y, 0.735 + Math.cos(CAIDA) * y, 0], [0, 0, CAIDA]]);
    C.push([cil(0.03, 0.014, 22), CRO, [0.08, 0.722, 0], [0, 0, 0.2]]);   // el tapón de la gasolina
    // el motor tumbado: cárter, cilindro hacia delante con sus aletas, culata y las tapas redondas
    M.push([cuerpo([[-0.2, 0.3, 0.02, 0.03, 0.03], [-0.185, 0.3, 0.085, 0.075, 0.07], [-0.1, 0.305, 0.102, 0.095, 0.082], [0.0, 0.31, 0.1, 0.09, 0.08], [0.06, 0.32, 0.078, 0.06, 0.062],
      [0.075, 0.322, 0.03, 0.03, 0.03]]), 0x1c1e20],
      [cil(0.083, 0.03, 30), 0x26282b, [-0.1, 0.305, -0.1], MZ], [new T.TorusGeometry(0.077, 0.006, 8, 30), 0x3a3d41, [-0.1, 0.305, -0.114]], [cil(0.03, 0.012, 20), GRIS, [-0.1, 0.305, -0.117], MZ],
      [cil(0.075, 0.03, 30), 0x26282b, [-0.06, 0.305, 0.1], MZ], [new T.TorusGeometry(0.069, 0.006, 8, 30), 0x3a3d41, [-0.06, 0.305, 0.114]], [cil(0.042, 0.014, 22), 0x2f3236, [-0.15, 0.325, 0.104], MZ],
      bar([0.05, 0.335, 0], [0.2, 0.362, 0], 0.046, 0x1f2124, 20), [cuerpo([[0.165, 0.362, 0.03, 0.03, 0.03], [0.175, 0.364, 0.058, 0.058, 0.056], [0.215, 0.37, 0.06, 0.06, 0.058], [0.232, 0.373, 0.034, 0.034, 0.034]], 12, 16), 0x25282b],
      [cil(0.03, 0.014, 18), GRIS, [0.197, 0.368, -0.062], MZ]);
    for (let i = 0; i < 7; i++) M.push([rb(0.005, 0.128 - Math.abs(i - 3) * 0.003, 0.124, 0.002), i % 2 ? 0x2b2e31 : 0x222528, [0.072 + i * 0.0145, 0.339 + i * 0.0026, 0], [0, 0, 0.178]]);
    for (const [x, y] of [[-0.16, 0.36], [-0.04, 0.37], [-0.03, 0.245], [-0.165, 0.245]]) C.push([cil(0.0065, 0.008, 8), 0xc4c8cb, [x, y, -0.116], MZ]);
    M.push([tubo([[0.13, 0.4, -0.01], [0.13, 0.47, -0.03], [0.06, 0.485, -0.05]], () => 0.015, 14, 10), ALU], [rb(0.06, 0.06, 0.05, 0.016), 0x8d9297, [0.04, 0.48, -0.055]]);
    // el filtro del aire, ovalado y cromado, por la izquierda
    C.push([piel(Q(18, 12), Q(28, 18), (u, v) => {
      const a = v * TAU, k = Math.sin(Math.min(1, u * 1.25) * Math.PI / 2), z = u < 0.8 ? 0.032 * (1 - Math.pow(u / 0.8, 3)) : 0;
      return [-0.065 + Math.cos(a) * 0.085 * k, 0.478 + Math.sin(a) * 0.044 * k, -0.098 - z];
    }), CRO], [tubo([[-0.13, 0.498, -0.128], [-0.065, 0.502, -0.131], [0.0, 0.498, -0.128]], () => 0.0022, 10, 5), GRIS], [tubo([[-0.13, 0.46, -0.128], [-0.065, 0.456, -0.131], [0.0, 0.46, -0.128]], () => 0.0022, 10, 5), GRIS]);
    N.push([cil(0.04, 0.07, 18), OSC, [-0.065, 0.478, -0.062], MZ]);
    // cunas que sujetan el motor, estriberas, pata de cabra, palancas y la cadena con su tapa cromada
    M.push(bar([0.02, 0.56, 0], [0.03, 0.4, 0], 0.014, NEG), [tubo([[-0.26, 0.36, 0], [-0.2, 0.25, 0], [-0.13, 0.205, 0]], () => 0.013, 12, 8), NEG], bar([-0.12, 0.2, -0.24], [-0.12, 0.2, 0.24], 0.0095, 0x2b2e31, 10));
    for (const s of LADOS) {
      N.push([tubo([[-0.12, 0.202, s * 0.185], [-0.12, 0.202, s * 0.24], [-0.12, 0.202, s * 0.305]], u => 0.0165 + 0.001 * Math.cos(u * 50), Q(22, 8), 12), NEG]);
      // basculante y amortiguador con su muelle
      M.push([tubo([[-0.32, 0.35, s * 0.075], [-0.45, 0.3, s * 0.088], [TRA[0] - 0.01, RAD, s * 0.09]], u => 0.019 - u * 0.004, 16, 10), NEG], [cil(0.024, 0.016, 16), GRIS, [TRA[0], RAD, s * 0.102], MZ], [cil(0.022, 0.19, 16), GRIS, [-0.32, 0.35, 0], MZ]);
      const A = [-0.505, 0.595, s * 0.108], B = [-0.6, 0.27, s * 0.112], en = u => [lerp(A[0], B[0], u), lerp(A[1], B[1], u), lerp(A[2], B[2], u)];
      M.push(bar(en(0), en(0.3), 0.02, NEG, 14), bar(en(0.25), en(1), 0.0095, ALU, 10), [cil(0.017, 0.022, 14), GRIS, A, MZ], [cil(0.016, 0.022, 14), GRIS, B, MZ], [cil(0.026, 0.01, 16), NEG, en(0.86), [0, 0, 0.285]]);
      const R = [], V = 7.5, k = Q(64, 44);
      for (let i = 0; i <= k; i++) {
        const u = i / k, c = en(lerp(0.2, 0.84, u)), a = u * V * TAU;
        R.push([c[0] + Math.cos(a) * 0.025, c[1] + Math.cos(a) * 0.007, c[2] + Math.sin(a) * 0.025]);
      }
      M.push([tubo(R, () => 0.0042, k, 5), 0x191b1d]);
    }
    M.push([tubo([[-0.2, 0.2, -0.11], [-0.225, 0.17, -0.145], [-0.33, 0.13, -0.17]], () => 0.0085, 10, 8), NEG], [tubo([[0.0, 0.25, -0.118], [0.05, 0.235, -0.15], [0.1, 0.24, -0.165]], () => 0.006, 10, 7), ALU], [cil(0.01, 0.05, 10), NEG, [0.1, 0.24, -0.185], MZ],
      [tubo([[-0.1, 0.215, 0.13], [0.0, 0.19, 0.165], [0.06, 0.205, 0.17]], () => 0.0065, 10, 7), ALU], [rb(0.045, 0.012, 0.05, 0.005), NEG, [0.065, 0.212, 0.18]]);
    C.push([piel(Q(26, 16), 10, (u, v) => {   // la tapa de la cadena: una funda larga que envuelve la corona por detrás
      const x = lerp(-0.285, -0.735, u), m = 0.352 - 0.1 * smooth(0, 0.75, u) - 0.01 * u, h = 0.042 * Math.pow(Math.sin(Math.PI * clamp(u * 0.93 + 0.06, 0, 1)), 0.35), a = lerp(0.1, 3.0, v);
      return [x, m + Math.cos(a) * h, -0.108 - Math.sin(a) * 0.012];
    }), CRO]);
    for (const x of [-0.4, -0.6]) M.push([cil(0.007, 0.01, 10), GRIS, [x, 0.318 + (x + 0.4) * 0.28, -0.121], MZ]);
    M.push([cil(0.07, 0.005, 30), 0x85898d, [TRA[0], RAD, -0.092], MZ]);
    for (const d of [0.026, -0.05]) N.push(bar([-0.24, 0.33 + d * 0.5, -0.095], [TRA[0], RAD + d * 1.35, -0.093], 0.005, 0x3b372f, 6));
    // el escape: sale de la culata, da la vuelta por la derecha y sube bajo el asiento, con su rejilla de agujeros
    const E = [[0.2, 0.32, 0.03], [0.235, 0.27, 0.07], [0.19, 0.3, 0.13], [0.06, 0.42, 0.138], [-0.12, 0.485, 0.138], [-0.4, 0.525, 0.138], [-0.79, 0.575, 0.138]];
    C.push([tubo(E, u => (u < 0.44 ? 0.0155 : u > 0.985 ? 0.02 : lerp(0.0155, 0.036, smooth(0.44, 0.54, u))), Q(52, 30), Q(14, 9)), 0xd8dadb]);
    N.push([cil(0.013, 0.02, 14), 0x0a0a0b, [-0.796, 0.576, 0.138], [0, 0, Math.PI / 2 - 0.13]]);
    const REJ = (u, v, e = 0) => {   // por fuera del silencioso
      const x = lerp(-0.1, -0.72, u), y = 0.484 + (-0.1 - x) * 0.147, a = lerp(-1.15, 1.15, v), k = 0.045 * Math.pow(Math.sin(Math.PI * clamp(u * 0.94 + 0.03, 0, 1)), 0.22);
      return [x, y + Math.sin(a) * k, 0.138 + Math.cos(a) * (k + 0.003) + e];
    };
    C.push([piel(Q(30, 18), 12, (u, v) => REJ(u, v)), CRO]);
    for (let i = 0; i < 13; i++) for (const s of [0.34, 0.66]) {
      const p = REJ(0.07 + i * 0.0715, s, 0.0006), a = lerp(-1.15, 1.15, s);
      N.push([cil(0.0088, 0.0012, 8), 0x0c0d0e, p, [Math.PI / 2 - a, 0, 0]]);
    }
    for (const s of LADOS) C.push([tubo(Array.from({ length: 9 }, (_, i) => REJ(0.02 + i * 0.12, s > 0 ? 1 : 0)), () => 0.0035, Q(30, 16), 6), CRO]);
    // detrás: guardabarros, asa, portabultos de varilla, piloto, intermitentes y una placa lisa
    for (const [g, c] of aleta(0.42, 2.68, 0.068, RAD + 0.062)) C.push([g, c, [...TRA, 0]]);
    for (const s of LADOS) {
      C.push([tubo([[-0.66, 0.655, s * 0.1], [-0.76, 0.69, s * 0.112], [-0.815, 0.79, s * 0.108], [-0.842, 0.858, s * 0.085], [-0.848, 0.87, 0]], () => 0.0088, Q(34, 18), 9), 0x1b1d1f],
        [tubo([[-0.74, 0.668, s * 0.09], [-0.86, 0.735, s * 0.09], [-1.02, 0.752, s * 0.09], [-1.055, 0.754, s * 0.07], [-1.062, 0.754, 0]], () => 0.0062, Q(30, 16), 8), 0x1b1d1f],
        bar([-0.86, 0.735, s * 0.03], [-1.06, 0.754, s * 0.03], 0.0045, 0x1b1d1f));
      M.push(bar([-0.83, 0.625, 0], [-0.84, 0.622, s * 0.11], 0.006, NEG));
      N.push([cuerpo([[-0.875, 0.622, 0.004, 0.004, 0.004], [-0.865, 0.622, 0.024, 0.024, 0.024], [-0.84, 0.622, 0.026, 0.026, 0.026], [-0.815, 0.622, 0.012, 0.012, 0.012]], 10, 12), AMB, [0, 0, s * 0.125]]);
    }
    for (const x of [-0.87, -0.93, -0.99]) C.push(bar([x, 0.737 + (-0.87 - x) * 0.09, -0.09], [x, 0.737 + (-0.87 - x) * 0.09, 0.09], 0.0045, 0x1b1d1f));
    M.push([tubo([[-0.77, 0.61, 0], [-0.85, 0.585, 0], [-0.93, 0.44, 0], [-0.955, 0.36, 0]], u => 0.016 - u * 0.006, 16, 8), NEG]);
    N.push([cuerpo([[-0.905, 0.615, 0.006, 0.006, 0.006], [-0.895, 0.615, 0.046, 0.026, 0.026], [-0.86, 0.615, 0.046, 0.028, 0.028], [-0.845, 0.615, 0.03, 0.02, 0.02]], 10, 16), ROJO], [rb(0.006, 0.12, 0.15, 0.002), 0xe9e9e4, [-0.938, 0.47, 0], [0, 0, 0.45]],
      [rb(0.008, 0.03, 0.05, 0.003), ROJO, [-0.964, 0.385, 0], [0, 0, 0.45]]);
    for (const s of LADOS) N.push([tubo([[0.3, 0.9, s * 0.05], [0.37, 0.78, s * 0.06], [0.27, 0.64, s * 0.055], [0.12, 0.5, s * 0.045]], () => 0.0042, 18, 6), NEG]);   // cables
    N.push([tubo([[0.38, 0.74, -0.07], [0.33, 0.55, -0.075], [0.37, 0.44, -0.085], [0.5, 0.36, -0.09]], () => 0.0042, 20, 6), NEG]);
    return { P: mergeParts(P), N: mergeParts(N), M: mergeParts(M), C: mergeParts(C) };
  }

  // ---- lo que gira con el manillar, en su propio eje: y hacia arriba, x hacia delante
  function direccion() {
    const N = [], M = [], C = [], F = [], co = Math.cos(CAIDA), si = Math.sin(CAIDA);
    const en = (x, y, z = 0) => [(x - EJE[0]) * co + (y - EJE[1]) * si, -(x - EJE[0]) * si + (y - EJE[1]) * co, z];   // de las medidas de la moto a este eje
    for (const s of LADOS) {
      C.push(bar([0.03, 0.06, s * 0.085], [0.03, -0.34, s * 0.085], 0.0165, CRO, 18), [cil(0.0225, 0.014, 18), CRO, [0.03, -0.3, s * 0.085]]);
      M.push([tubo([[0.03, -0.31, s * 0.085], [0.029, -0.45, s * 0.085], [0.012, -LAR + 0.03, s * 0.085], [0, -LAR, s * 0.085]], u => 0.0245 - 0.004 * smooth(0.6, 1, u), 18, 14), NEG],
        [cil(0.021, 0.022, 16), GRIS, [0, -LAR, s * 0.093], MZ]);
      // los intermitentes, redondos y ámbar
      const p = en(0.395, 0.585, s * 0.145);
      M.push(bar([0.04, p[1], s * 0.1], p, 0.007, NEG));
      N.push([cuerpo([[-0.03, 0, 0.012, 0.012, 0.012], [-0.012, 0, 0.033, 0.033, 0.033], [0.006, 0, 0.033, 0.033, 0.033]], 10, 16), NEG, p], [cuerpo([[0.004, 0, 0.031, 0.031, 0.031], [0.014, 0, 0.027, 0.027, 0.027], [0.021, 0, 0.004, 0.004, 0.004]], 8, 16), AMB, p]);
      // manillar alto: sube, se abre y vuelve hacia atrás
      C.push([tubo([en(0.255, 0.86, s * 0.03), en(0.262, 0.93, s * 0.06), en(0.245, 1.01, s * 0.13), en(0.19, 1.045, s * 0.21), en(0.1, 1.045, s * 0.3), en(0.055, 1.04, s * 0.355)], () => 0.0112, Q(26, 16), Q(10, 8)), CRO]);
      N.push([tubo([en(0.14, 1.047, s * 0.262), en(0.098, 1.045, s * 0.303), en(0.048, 1.039, s * 0.365)], u => 0.0178 + 0.0011 * Math.cos(u * 60), Q(34, 10), 14), 0x2d3033], [new T.SphereGeometry(0.019, 14, 10), 0x2d3033, en(0.047, 1.039, s * 0.367)],
        [rb(0.05, 0.045, 0.05, 0.014), NEG, en(0.165, 1.048, s * 0.235), [0, s * 0.7, -CAIDA]]);
      C.push([tubo([en(0.185, 1.045, s * 0.24), en(0.2, 1.04, s * 0.275), en(0.14, 1.03, s * 0.35), en(0.12, 1.028, s * 0.37)], () => 0.0055, Q(18, 10), 8), CRO], [new T.SphereGeometry(0.0085, 10, 8), CRO, en(0.118, 1.028, s * 0.372)]);
      // espejos: la varilla acodada y la carcasa redondeada
      M.push([tubo([en(0.175, 1.06, s * 0.225), en(0.2, 1.11, s * 0.25), en(0.19, 1.17, s * 0.28), en(0.175, 1.2, s * 0.29)], () => 0.0055, 18, 8), NEG]);
      N.push([piel(Q(16, 10), Q(24, 16), (u, v) => {   // por detrás, abombada
        const a = v * TAU, r = Math.sin(u * Math.PI / 2), c = Math.cos(a), t = Math.sin(a), q = w => Math.sign(w) * Math.pow(Math.abs(w), 0.7);
        return en(0.168 + 0.026 * Math.cos(u * Math.PI / 2), 1.225 + q(t) * 0.042 * r, s * 0.3 + q(c) * 0.06 * r);
      }), NEG]);
      C.push([piel(8, Q(24, 16), (u, v) => {
        const a = v * TAU, q = w => Math.sign(w) * Math.pow(Math.abs(w), 0.7);
        return en(0.167, 1.225 + q(Math.sin(a)) * 0.039 * u, s * 0.3 + q(Math.cos(a)) * 0.057 * u);
      }), 0xcfe0ec]);
    }
    for (const [y, c] of [[0.05, CRO], [-0.13, NEG]]) (c === CRO ? C : M).push([cuerpo([[-0.03, 0, 0.03, 0.005, 0.005], [-0.018, 0, 0.09, 0.011, 0.011], [0.035, 0, 0.113, 0.011, 0.011], [0.058, 0, 0.09, 0.005, 0.005]], 10, 16), c, [0, y, 0]]);
    for (const s of LADOS) C.push([cil(0.016, 0.05, 16), CRO, en(0.255, 0.852, s * 0.03), [0, 0, -CAIDA]]);
    // el faro: cubo negro redondo, aro cromado, cristal; encima, el reloj
    const f = en(0.455, 0.775), giro = -CAIDA;
    N.push([cuerpo([[-0.085, 0, 0.012, 0.012, 0.012], [-0.075, 0, 0.045, 0.045, 0.045], [-0.03, 0, 0.082, 0.082, 0.082], [0.03, 0, 0.09, 0.09, 0.09], [0.045, 0, 0.09, 0.09, 0.09]], Q(20, 12), Q(28, 18)), NEG, f, [0, 0, giro]]);
    const q = d => [f[0] + Math.cos(giro) * d, f[1] + Math.sin(giro) * d, 0];
    C.push([new T.TorusGeometry(0.087, 0.0085, 10, Q(40, 24)), CRO, q(0.046), [0, Math.PI / 2, giro, 'ZYX']]);
    F.push([piel(8, Q(32, 20), (u, v) => {
      const r = u * 0.083, d = 0.046 + 0.018 * (1 - u * u), a = v * TAU, p = q(d);
      return [p[0] - Math.sin(giro) * Math.sin(a) * r, p[1] + Math.cos(giro) * Math.sin(a) * r, Math.cos(a) * r];
    }), 0xffffff]);
    for (const s of LADOS) M.push(bar([0.03, f[1] + 0.02, s * 0.085], [f[0], f[1], s * 0.088], 0.01, NEG));
    N.push([cil(0.04, 0.05, 26), NEG, en(0.37, 0.895), [0, 0, 0.35 - CAIDA]], [cil(0.033, 0.003, 24), 0xf0f0ec, en(0.361, 0.92), [0, 0, 0.35 - CAIDA]], bar(en(0.361, 0.923), en(0.375, 0.929, 0.016), 0.002, ROJO, 5));
    C.push([new T.TorusGeometry(0.037, 0.0035, 8, 28), CRO, en(0.361, 0.92), [Math.PI / 2, 0.35 - CAIDA, 0]]);
    // guardabarros de delante con su faldón de goma, y la pinza dorada
    const gr = CAIDA;   // los ángulos, medidos con la moto derecha
    for (const [g, c] of aleta(0.5 - gr, 3.0 - gr, 0.062, RAD + 0.034)) C.push([g, c, [0, -LAR, 0]]);
    N.push([piel(10, 8, (u, v) => {
      const a = 3.0 - gr + u * 0.34, r = RAD + 0.032 + u * 0.016, z = (v * 2 - 1) * (0.05 + 0.006 * u);
      return [Math.cos(a) * r, -LAR + Math.sin(a) * r, z];
    }), NEG]);
    for (const s of LADOS) C.push([tubo([[0, -LAR + 0.02, s * 0.082], [-0.06, -LAR + 0.13, s * 0.078], [-0.13, -LAR + 0.215, s * 0.055]], () => 0.0055, 14, 7), CRO]);
    M.push([cuerpo([[-0.03, 0, 0.012, 0.03, 0.03], [-0.018, 0, 0.022, 0.05, 0.046], [0.018, 0, 0.022, 0.05, 0.046], [0.032, 0, 0.012, 0.03, 0.03]], 12, 14), ORO, [-0.088, -LAR - 0.012, -0.066], [0, 0, 0.1]], [cil(0.012, 0.008, 12), 0x8a6a1c, [-0.09, -LAR + 0.012, -0.089], MZ],
      [cil(0.012, 0.008, 12), 0x8a6a1c, [-0.088, -LAR - 0.036, -0.089], MZ]);
    return { N: mergeParts(N), M: mergeParts(M), C: mergeParts(C), F: mergeParts(F) };
  }
  // el dibujo del costado: un rombo blanco de cantos redondos con olas dentro, y el escudito
  const rombo = () => dec(256, 128, (c, w, h) => {
    const r = (k, f) => {
      c.beginPath();
      c.moveTo(w / 2 - w * 0.47 * k, h / 2);
      c.quadraticCurveTo(w / 2 - w * 0.34 * k, h / 2 - h * 0.46 * k, w / 2 - w * 0.08 * k, h / 2 - h * 0.46 * k);
      c.lineTo(w / 2 + w * 0.2 * k, h / 2 - h * 0.46 * k);
      c.quadraticCurveTo(w / 2 + w * 0.4 * k, h / 2 - h * 0.4 * k, w / 2 + w * 0.47 * k, h / 2);
      c.quadraticCurveTo(w / 2 + w * 0.34 * k, h / 2 + h * 0.46 * k, w / 2 + w * 0.08 * k, h / 2 + h * 0.46 * k);
      c.lineTo(w / 2 - w * 0.2 * k, h / 2 + h * 0.46 * k);
      c.quadraticCurveTo(w / 2 - w * 0.4 * k, h / 2 + h * 0.4 * k, w / 2 - w * 0.47 * k, h / 2);
      c.closePath();
      c[f]();
    };
    c.fillStyle = '#f2f2ee';
    r(1, 'fill');
    c.fillStyle = '#141517';
    r(0.9, 'fill');
    c.save();
    r(0.8, 'clip');
    c.strokeStyle = '#f2f2ee';
    c.lineWidth = 9;
    for (let j = 0; j < 5; j++) {
      c.beginPath();
      for (let x = 0; x <= w; x += 4) c.lineTo(x, 22 + j * 21 + Math.sin(x / 19 + j * 1.3) * 8);
      c.stroke();
    }
    c.restore();
  });

  let G = null;
  function haz() {
    if (!G) {
      const m = rombo();
      m.side = T.DoubleSide;
      G = { f: fijo(), d: direccion(), r1: rueda(0.104, true), r2: rueda(0.112, false), pe: LADOS.map(s => pega(s, -0.06, 0.155, 0.59, 0.69)), m };
    }
    const g = new T.Group(), eje = new T.Group(), dir = new T.Group();
    const pone = (en, geo, m, sombra = true) => {
      const o = new T.Mesh(geo, m);
      o.castShadow = sombra;
      o.receiveShadow = sombra && !NM;
      en.add(o);
      return o;
    };
    pone(g, G.f.P, PINTURA);
    pone(g, G.f.N, mB);
    pone(g, G.f.M, METAL);
    pone(g, G.f.C, CROMO);
    for (const p of G.pe) pone(g, p, G.m, false);
    eje.position.set(EJE[0], EJE[1], 0);
    eje.rotation.z = CAIDA;
    eje.add(dir);
    g.add(eje);
    pone(dir, G.d.N, mB);
    pone(dir, G.d.M, METAL);
    pone(dir, G.d.C, CROMO);
    pone(dir, G.d.F, FARO, false);
    const wheels = [[dir, G.r1, 0, -LAR], [g, G.r2, ...TRA]].map(([en, [a, b, c], x, y]) => {
      const w = new T.Group();
      w.position.set(x, y, 0);
      pone(w, a, mB);
      pone(w, b, METAL);
      pone(w, c, CROMO, false);
      en.add(w);
      return w;
    });
    scene.add(g);
    return { g, wheels, dress(st, spin) {
      dir.rotation.y = -st;
      wheels[0].rotation.z = -spin - CAIDA;
      wheels[1].rotation.z = -spin;
    } };
  }
  return { haz, RAD };
})();
