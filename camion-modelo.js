'use strict';
// =====================================================================================
//  LOS CAMIONES DEL PUERTO: la cabeza tractora y la plataforma portacontenedores. +X, hacia delante. Sin marcas.
//  La cabina va a lo suyo, sin tocar la caja: por detrás acaba en x = 0,38. Cada pieza lleva su color en los vértices.
//  Dos dibujos: la chapa (con lo mate) y lo que brilla (cristales, faros y cromados)
// =====================================================================================
const CAMOD = (() => {
  const { rb, cil } = COCHES, NG = 0x17181a, GO = 0x1f2124, CH = 0x35393d, CR = 0xc4c9cc, VI = 0x0d151b, LU = 0xf4f6f2, AM = 0xf08a1a, RO = 0xb3141f;
  const ANCHO = 2.42, M = ANCHO / 2;
  // un perfil visto de lado, con su grosor y los cantos redondeados
  const perfil = (P, w, r = 0.07) => {
    const s = new T.Shape(P.map(([x, y]) => new T.Vector2(x, y))), G = new T.ExtrudeGeometry(s, { depth: w - 2 * r, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 3, steps: 1 });
    G.translate(0, 0, -w / 2 + r);
    return G;
  };
  const caja = (a, b, c, col, x, y, z, rz = 0, r = 0) => [r ? rb(a, b, c, r) : new T.BoxGeometry(a, b, c), col, [x, y, z], [0, 0, rz]];
  // una rueda: el neumático con hombros, la llanta con su hueco, el buje y los tornillos. s: hacia qué lado mira
  const rueda = (x, z, s, w, doble) => {
    const e = z + (s * w) / 2, t = [Math.PI / 2, 0, 0], L = [[cil(0.5, w * 0.8, 28), NG, [x, 0.5, z], t], [cil(0.47, w, 28), NG, [x, 0.5, z], t]];
    L.push([new T.TorusGeometry(0.29, 0.03, 8, 26), CR, [x, 0.5, e]], [cil(0.285, 0.02, 24), doble ? 0x6d7276 : 0x9ea4a8, [x, 0.5, e - s * (doble ? 0.03 : 0)], t], [cil(0.1, 0.1, 16), doble ? 0x7d8388 : CR, [x, 0.5, e + s * 0.03], t]);
    for (let i = 0; i < 8; i++) L.push([cil(0.018, 0.03, 6), CR, [x + 0.17 * Math.cos((i * TAU) / 8), 0.5 + 0.17 * Math.sin((i * TAU) / 8), e + s * 0.015], t]);
    return L;
  };
  const guarda = (x, z, w, r = 0.6) => [new T.CylinderGeometry(r, r, w, 20, 1, true, -Math.PI / 2 - 0.15, Math.PI + 0.3), GO, [x, 0.5, z], [Math.PI / 2, 0, 0]];

  // ---- la cabeza tractora, del color c
  function chapa(c) {
    const osc = new T.Color(c).multiplyScalar(0.72).getHex();
    const P = [[perfil([[0.45, 1.02], [2.42, 1.02], [2.6, 1.2], [2.6, 2.02], [2.4, 3.08], [2.18, 3.28], [0.45, 3.36]], ANCHO), c],
      [perfil([[0.5, 3.36], [2.0, 3.3], [1.75, 3.42], [0.95, 3.78], [0.5, 3.82]], ANCHO - 0.3, 0.09), c],   // el deflector del techo
      caja(0.46, 0.44, ANCHO + 0.04, osc, 2.46, 0.72, 0, 0, 0.09), caja(0.4, 0.1, ANCHO - 0.1, GO, 2.42, 0.47, 0, 0, 0.03),   // el parachoques y su labio
      caja(0.05, 0.66, 1.62, GO, 2.665, 1.62, 0, 0, 0.02), caja(0.04, 0.2, 1.5, GO, 2.68, 0.72, 0, 0, 0.02),   // la calandra
      caja(0.34, 0.05, 2.1, GO, 2.56, 3.2, 0, -0.3, 0.02),   // la visera
      ...[0.55, -0.55].map(z => caja(5.9, 0.28, 0.12, CH, -0.35, 0.95, z)), caja(0.3, 0.2, 1.1, CH, -3.2, 0.95, 0), caja(1.2, 0.12, 1.0, CH, -2.1, 1.12, 0),
      [cil(0.46, 0.1, 22), 0x2a2d30, [-2.1, 1.2, 0]], caja(0.6, 0.05, 1.3, 0x5b6064, -0.4, 1.12, 0)];
    for (const s of [-1, 1]) {
      const z = s * (M + 0.005);
      P.push(caja(0.02, 1.95, 0.012, GO, 1.02, 2.0, z), caja(1.38, 0.02, 0.012, GO, 1.71, 1.16, z), caja(0.02, 0.95, 0.012, GO, 2.4, 1.62, z));   // la puerta
      P.push(caja(0.2, 0.05, 0.05, GO, 1.2, 1.88, s * (M + 0.02), 0, 0.015), caja(0.34, 0.42, 0.02, GO, 0.72, 2.75, z, 0, 0.008));   // el tirador y la rejilla
      P.push([perfil([[2.18, 1.06], [2.44, 1.06], [2.44, 0.5], [2.3, 0.5]], 0.3, 0.02), osc, [0, 0, s * (M - 0.15)]]);   // delante de la rueda
      P.push(caja(0.46, 0.08, 0.3, GO, 0.78, 0.92, s * (M - 0.14)), caja(0.42, 0.06, 0.3, CR, 0.78, 0.62, s * (M - 0.12)), caja(0.42, 0.06, 0.28, CR, 0.78, 0.36, s * (M - 0.12)), caja(0.04, 0.62, 0.26, GO, 0.98, 0.66, s * (M - 0.14)));   // los peldaños
      P.push([cil(0.02, 0.52, 8), GO, [2.36, 2.72, s * (M + 0.14)], [s * 1.2, 0, 0]], [cil(0.02, 0.5, 8), GO, [2.36, 2.2, s * (M + 0.12)], [s * 1.35, 0, 0]], caja(0.13, 0.66, 0.24, c, 2.36, 2.5, s * (M + 0.3), 0, 0.045), caja(0.1, 0.2, 0.22, GO, 2.36, 2.04, s * (M + 0.3), 0, 0.04));   // los espejos
      P.push(...rueda(1.6, s * 1.02, s, 0.34), guarda(1.6, s * 1.02, 0.36, 0.62));
      for (const x of [-1.55, -2.72]) P.push(...rueda(x, s * 0.93, s, 0.52, true), guarda(x, s * 0.93, 0.56, 0.58));
      P.push([cil(0.075, 2.3, 12), GO, [0.2, 2.1, s * 0.98]], caja(0.24, 0.5, 0.34, GO, 0.2, 1.2, s * 0.95, 0, 0.04));   // las tomas de aire
    }
    P.push(caja(0.02, 0.13, 0.52, 0xe9ebe6, 2.7, 0.66, 0));   // la matrícula, en blanco
    return mergeParts(P);
  }
  const brillo = (() => {
    const P = [caja(0.03, 0.98, 2.12, VI, 2.592, 2.58, 0, 0.187, 0.012)];   // el parabrisas
    for (const s of [-0.5, 0.35]) P.push([new T.BoxGeometry(0.02, 0.02, 0.8), NG, [2.69, 2.14, s], [0.12, 0, 0]]);
    for (let i = 0; i < 5; i++) P.push(caja(0.03, 0.035, 1.56, CR, 2.69, 1.38 + i * 0.12, 0));
    for (const s of [-1, 1]) {
      P.push([perfil([[1.12, 2.02], [2.28, 1.98], [2.2, 2.9], [1.12, 2.94]], 0.02, 0.006), VI, [0, 0, s * (M + 0.003)]]);
      P.push(caja(0.1, 0.26, 0.4, 0x2b3034, 2.64, 0.98, s * 0.94, 0, 0.03), [cil(0.09, 0.03, 18), LU, [2.7, 1.0, s * 0.86], [0, 0, Math.PI / 2]], [cil(0.07, 0.03, 18), LU, [2.7, 1.0, s * 1.05], [0, 0, Math.PI / 2]], caja(0.03, 0.05, 0.36, AM, 2.69, 0.87, s * 0.94));
      P.push([cil(0.055, 0.03, 14), LU, [2.7, 0.66, s * 0.84], [0, 0, Math.PI / 2]], caja(0.02, 0.56, 0.19, 0x8fa3ad, 2.29, 2.52, s * (M + 0.3)));
      P.push([rb(1.15, 0.6, 0.52, 0.16), 0xaeb4b8, [-0.42, 0.72, s * 0.94]], ...[-0.35, 0.35].map(x => caja(0.05, 0.62, 0.54, CH, -0.42 + x, 0.72, s * 0.94, 0, 0.02)));   // los depósitos
      P.push(caja(0.05, 0.05, 0.12, AM, 2.02, 3.44, s * 0.95), caja(0.06, 0.05, 0.02, AM, 0.6, 1.3, s * (M + 0.005)), caja(0.03, 0.12, 0.3, RO, -3.34, 0.92, s * 0.8));
    }
    P.push([cil(0.06, 0.14, 14), AM, [0.9, 3.9, 0.6]]);
    return mergeParts(P);
  })();

  // ---- la plataforma. La caja va centrada en x = -4,5 y apoya a 1,38
  const plataforma = (() => {
    const P = [];
    for (const z of [0.5, -0.5]) P.push(caja(9.4, 0.34, 0.09, CH, -5.9, 1.08, z), caja(9.4, 0.04, 0.2, CH, -5.9, 1.25, z), caja(9.4, 0.04, 0.2, CH, -5.9, 0.91, z), caja(3, 0.16, 0.14, CH, 0.1, 1.2, z));   // las vigas, y el cuello de cisne
    for (const x of [-10.45, -7.4, -4.5, -1.6, 1.45]) {
      const g = x > -2 || x < -10;
      P.push(caja(g ? 0.3 : 0.16, 0.17, 2.42, g ? 0xc98a1c : CH, x, 1.285, 0, 0, 0.02));
      if (g) for (const s of [-1, 1]) P.push(caja(0.2, 0.06, 0.18, 0x8b8f92, x, 1.36, s * 1.1));   // los anclajes de las esquinas
    }
    for (const s of [-1, 1]) {
      P.push(caja(0.14, 0.72, 0.14, 0x6b7075, -1.9, 0.72, s * 0.72), caja(0.34, 0.05, 0.3, 0x6b7075, -1.9, 0.36, s * 0.72), caja(3.1, 0.05, 0.05, CR, -4.2, 0.62, s * 1.16), caja(3.1, 0.05, 0.05, CR, -4.2, 0.92, s * 1.16));   // las patas y la barrera
      for (const x of [-7.4, -8.7, -10]) P.push(...rueda(x, s * 0.98, s, 0.44, true), guarda(x, s * 0.98, 0.46, 0.57));
      for (const x of [-3, -5.6]) P.push(caja(0.05, 0.36, 0.05, CH, x, 0.8, s * 1.14));
      P.push(caja(0.05, 0.14, 0.44, RO, -10.86, 0.95, s * 0.85, 0, 0.015), caja(0.05, 0.14, 0.12, AM, -10.87, 0.95, s * 1.12), ...[-2.6, -5, -7].map(x => caja(0.09, 0.06, 0.02, AM, x, 1.2, s * 1.215)));
    }
    P.push(caja(0.12, 0.12, 2.36, CH, -10.8, 0.6, 0), caja(0.03, 0.1, 1.1, 0xe8e6df, -10.87, 0.6, 0.55), caja(0.03, 0.1, 1.1, RO, -10.87, 0.6, -0.55), caja(0.08, 0.2, 2.4, CH, -10.8, 0.95, 0), caja(0.02, 0.12, 0.5, 0xe9ebe6, -10.88, 0.8, 0));
    P.push([cil(0.13, 1.1, 14), 0x8d9296, [-6.2, 0.75, 0.0], [0, 0, Math.PI / 2]], caja(0.5, 0.42, 0.3, GO, -3.4, 0.75, -0.95, 0, 0.03));
    return mergeParts(P);
  })();
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.12 }), mb = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0.35, envMapIntensity: 1.3 });
  function cabina(c) {
    const o = new T.Mesh(chapa(c), mat), v = new T.Mesh(brillo, mb);
    o.add(v);
    o.castShadow = o.receiveShadow = true;
    return o;
  }
  return { cabina, plataforma, mat };
})();
