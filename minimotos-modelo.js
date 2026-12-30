'use strict';
// =====================================================================================
//  LAS MINIMOTOS, su forma: carenado de curvas con su cúpula, dorsal pegado a la chapa, colín, ruedas lisas y gordas, horquilla, motor de dos
//  tiempos con su tubarro y chasis de tubo. Cómo se corre con ellas está en minimotos-carrera.js. Sin marcas: los dibujos son inventados.
//  Medidas en metros: x hacia delante, y hacia arriba, z a la derecha; el cero, en el suelo y entre los dos ejes.
// =====================================================================================
const MINIMOD = (() => {
  const { rb, bar, cil, dec, mB, MZ } = COCHES, NM = IS_MOBILE, Q = (a, b) => (NM ? b : a), LADOS = [-1, 1];
  const NEG = 0x17191b, ALU = 0xb6bbbf, GRIS = 0x55595d, CROMO = 0xdfe2e4;
  const DEL = [0.36, 0.14], TRA = [-0.36, 0.14], EJE = [0.25, 0.42], CAIDA = Math.atan2(DEL[0] - EJE[0], EJE[1] - DEL[1]), LAR = Math.hypot(0.11, 0.28);
  const CHAPA = new T.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.3, clearcoat: 0.85, clearcoatRoughness: 0.12, side: T.DoubleSide });
  const METAL = MAT(0xffffff, 0.34, 0.75, { vertexColors: true });
  const CUPULA = new T.MeshPhysicalMaterial({ color: 0x2a3238, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.5, side: T.DoubleSide, depthWrite: false });

  // una curva suave que pasa por esos puntos [x, valor], en orden de x
  const curva = P => x => {
    if (x <= P[0][0]) return P[0][1];
    let i = 0;
    while (i < P.length - 2 && x > P[i + 1][0]) i++;
    const [x0, y0] = P[i], [x1, y1] = P[i + 1], k = clamp((x - x0) / (x1 - x0), 0, 1), D = x1 - x0;
    const pen = j => {
      const a = P[Math.max(0, j - 1)], b = P[Math.min(P.length - 1, j + 1)];
      return (b[1] - a[1]) / (b[0] - a[0]);
    };
    const q = k * k, c = q * k;
    return (2 * c - 3 * q + 1) * y0 + (c - 2 * q + k) * D * pen(i) + (3 * q - 2 * c) * y1 + (c - q) * D * pen(i + 1);
  };
  // una superficie de I × J cuadros: f(u, v) da el punto, con u y v de 0 a 1
  function piel(I, J, f, uv) {
    const g = new T.BufferGeometry(), p = [], t = [], ix = [];
    for (let i = 0; i <= I; i++) for (let j = 0; j <= J; j++) {
      const a = f(i / I, j / J);
      p.push(...a);
      t.push(...(uv ? uv(a, i / I, j / J) : [i / I, j / J]));
    }
    for (let i = 0; i < I; i++) for (let j = 0; j < J; j++) {
      const a = i * (J + 1) + j;
      ix.push(a, a + 1, a + J + 1, a + 1, a + J + 2, a + J + 1);
    }
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(t, 2));
    g.setIndex(ix);
    g.computeVertexNormals();
    return g;
  }
  // un cuerpo redondeado a lo largo de x: cada fila es [x, centro, medio ancho, alto hacia arriba, alto hacia abajo]
  function cuerpo(F, I = Q(22, 12), J = Q(20, 14)) {
    const c = [1, 2, 3, 4].map(k => curva(F.map(f => [f[0], f[k]]))), x0 = F[0][0], x1 = F[F.length - 1][0];
    const g = piel(I, J, (u, v) => {
      const x = lerp(x0, x1, u), a = v * TAU, s = Math.sin(a), q = Math.cos(a), r = w => Math.sign(w) * Math.pow(Math.abs(w), 0.82);
      return [x, c[0](x) + r(q) * (q > 0 ? c[2](x) : c[3](x)), r(s) * c[1](x)];
    });
    const N = g.attributes.normal;   // que no se note la costura
    for (let i = 0; i <= I; i++) {
      const a = i * (J + 1), b = a + J, n = V3(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), 0).normalize();
      for (const k of [a, b]) N.setXYZ(k, n.x, n.y, 0);
    }
    return g;
  }
  // un tubo que engorda y adelgaza por el camino
  function tubo(P, radio, I = Q(40, 22), J = Q(12, 8)) {
    const c = new T.CatmullRomCurve3(P.map(p => V3(...p))), F = c.computeFrenetFrames(I, false), p = V3();
    return piel(I, J, (u, v) => {
      const k = Math.round(u * I), a = v * TAU, r = radio(u);
      c.getPointAt(u, p);
      p.addScaledVector(F.normals[k], Math.cos(a) * r).addScaledVector(F.binormals[k], Math.sin(a) * r);
      return p.toArray();
    });
  }

  // ---- el carenado. A lo largo de x: lo alto, por dónde se abre arriba, el ancho, a qué altura es más ancho, y por dónde acaba abajo
  const ALTO = curva([[-0.03, 0.335], [0.06, 0.385], [0.16, 0.44], [0.25, 0.487], [0.32, 0.497], [0.39, 0.474], [0.44, 0.436], [0.462, 0.407], [0.474, 0.372]]);
  const ABRE = curva([[-0.03, 0.098], [0.16, 0.1], [0.235, 0.088], [0.285, 0.036], [0.305, 0], [0.472, 0]]);
  const ANCHO = curva([[-0.03, 0.108], [0.08, 0.122], [0.2, 0.13], [0.3, 0.122], [0.38, 0.1], [0.44, 0.068], [0.462, 0.038], [0.474, 0.002]]);
  const PANZA = curva([[-0.03, 0.28], [0.1, 0.32], [0.24, 0.385], [0.34, 0.4], [0.44, 0.378], [0.474, 0.37]]);
  const BAJO = curva([[-0.03, 0.2], [0.03, 0.135], [0.1, 0.118], [0.155, 0.15], [0.2, 0.225], [0.26, 0.293], [0.34, 0.326], [0.42, 0.34], [0.462, 0.352], [0.474, 0.368]]);
  const METE = curva([[-0.03, 0.095], [0.1, 0.07], [0.2, 0.098], [0.32, 0.098], [0.44, 0.052], [0.462, 0.028], [0.474, 0.001]]);
  function costado(x, t, s, sube = 0) {   // t: 0 arriba, 1 abajo; s: el lado
    const z0 = ABRE(x), w = ANCHO(x), m = PANZA(x);
    let y, z;
    if (t < 0.5) {
      const a = t * Math.PI;
      z = z0 + (w - z0) * Math.sin(a);
      y = m + (ALTO(x) - m) * Math.cos(a);
    } else {
      const u = (t - 0.5) * 2;
      z = lerp(w, METE(x), u * u);
      y = lerp(m, BAJO(x), u);
    }
    if (sube) {   // un pelo por fuera de la chapa, para lo pegado
      const e = 0.004, a = costado(x + e, t, 1), b = costado(x - e, t, 1), c = costado(x, Math.min(1, t + 0.01), 1), d = costado(x, Math.max(0, t - 0.01), 1);
      const n = V3(a[0] - b[0], a[1] - b[1], a[2] - b[2]).cross(V3(c[0] - d[0], c[1] - d[1], c[2] - d[2])).normalize();
      if (n.z < 0 || Math.abs(n.z) < 0.05 && n.y < 0) n.negate();
      return [x + n.x * sube, y + n.y * sube, (z + n.z * sube) * s];
    }
    return [x, y, z * s];
  }
  // una banda del carenado, de x0 a x1 y entre dos alturas (números o funciones de x)
  const banda = (s, x0, x1, t0, t1, sube, I = Q(26, 14), J = Q(18, 10)) => {
    const de = (t, x) => (typeof t === 'function' ? t(x) : t);
    const g = piel(I, J, (u, v) => {
      const x = lerp(x0, x1, u);
      return costado(x, lerp(de(t0, x), de(t1, x), v), s, sube);
    });
    const P = g.attributes.position, N = g.attributes.normal;
    for (let i = 0; i < P.count; i++) {
      if (Math.abs(P.getZ(i)) > 2e-3) continue;   // en el centro las dos mitades comparten normal
      const n = V3(N.getX(i), N.getY(i), 0).normalize();
      N.setXYZ(i, n.x, n.y, 0);
    }
    return g;
  };

  // ---- la rueda: goma lisa y redonda, llanta de cinco palos y el disco
  function rueda(w, aro) {
    const h = w / 2, G = [], perfil = Q(14, 9), P = [];
    for (let i = 0; i <= perfil; i++) {
      const a = lerp(-1.95, 1.95, i / perfil);
      G.push(new T.Vector2(0.14 - h * 0.82 + Math.cos(a) * h * 0.82, Math.sin(a) * h));
    }
    const llanta = [[0.079, -h * 0.86], [0.087, -h * 0.9], [0.088, -h * 0.72], [0.077, -h * 0.56], [0.073, 0], [0.077, h * 0.56], [0.088, h * 0.72], [0.087, h * 0.9],
      [0.079, h * 0.86], [0.069, h * 0.5], [0.066, 0], [0.069, -h * 0.5], [0.079, -h * 0.86]].map(p => new T.Vector2(...p));
    P.push([new T.LatheGeometry(G, Q(40, 24)), 0x1b1b1c, [0, 0, 0], MZ]);
    const M = [[new T.LatheGeometry(llanta, Q(36, 22)), aro, [0, 0, 0], MZ], [cil(0.02, w * 0.92, 16), GRIS, [0, 0, 0], MZ], [cil(0.007, w * 1.5, 10), ALU, [0, 0, 0], MZ]];
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * TAU, C = (r, d) => [Math.cos(a + d) * r, Math.sin(a + d) * r, 0];
      for (const d of [-0.16, 0.16]) M.push([tubo([C(0.014, d * 3), C(0.042, d * 0.7), C(0.071, d * 1.5)], u => 0.0085 - 0.0025 * Math.sin(u * Math.PI), 6, 8), aro]);
    }
    const disco = new T.Shape();
    disco.absarc(0, 0, 0.058, 0, TAU, false);
    const hu = new T.Path();
    hu.absarc(0, 0, 0.036, 0, TAU, true);
    disco.holes.push(hu);
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * TAU, o = new T.Path();
      o.absarc(Math.cos(a) * 0.047, Math.sin(a) * 0.047, 0.0035, 0, TAU, true);
      disco.holes.push(o);
    }
    M.push([new T.ExtrudeGeometry(disco, { depth: 0.003, bevelEnabled: false, curveSegments: Q(20, 12) }), CROMO, [0, 0, -h - 0.004]]);
    return [mergeParts(P), mergeParts(M)];
  }

  // ---- lo que no va pintado: goma, plástico y asiento (N) y metal (M)
  function fijo() {
    const M = [], N = [];
    // chasis de tubo: dos largueros que bajan de la dirección, la cuna y el subchasis
    for (const s of LADOS) {
      M.push([tubo([[0.235, 0.415, s * 0.018], [0.14, 0.365, s * 0.066], [-0.02, 0.3, s * 0.078], [-0.13, 0.215, s * 0.072]], () => 0.0125), ALU],
        [tubo([[0.245, 0.375, s * 0.016], [0.19, 0.24, s * 0.052], [0.1, 0.13, s * 0.062], [-0.05, 0.122, s * 0.064], [-0.13, 0.2, s * 0.07]], () => 0.009), ALU],
        [tubo([[-0.02, 0.3, s * 0.074], [-0.16, 0.355, s * 0.06], [-0.36, 0.425, s * 0.04]], () => 0.008), ALU],
        [tubo([[-0.12, 0.205, s * 0.07], [-0.24, 0.335, s * 0.056], [-0.28, 0.392, s * 0.05]], () => 0.0075), ALU],
        // basculante, con sus tensores
        [tubo([[-0.11, 0.185, s * 0.07], [-0.22, 0.165, s * 0.074], [-0.375, 0.14, s * 0.074]], u => 0.016 - u * 0.004), 0x9aa0a5], [cil(0.017, 0.016, 14), GRIS, [-0.36, 0.14, s * 0.079], MZ],
        // estribera y pedal, hacia atrás como en las de carreras
        bar([-0.13, 0.215, s * 0.075], [-0.14, 0.245, s * 0.135], 0.007, ALU), bar([-0.14, 0.245, s * 0.135], [-0.14, 0.245, s * 0.215], 0.0095, CROMO, 10),
        bar([-0.13, 0.225, s * 0.1], [-0.06, 0.235, s * 0.15], 0.0045, ALU, 6));
    }
    M.push(bar([-0.17, 0.31, 0], [-0.23, 0.185, 0], 0.011, 0x2c2f33), [cil(0.022, 0.05, 14), ALU, [0.247, 0.41, 0], [0, 0, CAIDA]]);
    // motor: cárter redondeado, cilindro con sus aletas y culata, la tapa del tirador, embrague y carburador con su filtro
    M.push([cuerpo([[-0.115, 0.205, 0.02, 0.02, 0.02], [-0.1, 0.205, 0.058, 0.05, 0.045], [-0.02, 0.2, 0.07, 0.066, 0.055], [0.05, 0.195, 0.056, 0.05, 0.04], [0.068, 0.195, 0.02, 0.02, 0.02]]), 0x868b90],
      [cil(0.054, 0.02, 24), GRIS, [-0.02, 0.2, 0.078], MZ], [new T.TorusGeometry(0.05, 0.005, 8, 24), ALU, [-0.02, 0.2, 0.087]], [cil(0.018, 0.012, 14), 0xb8322a, [-0.02, 0.2, 0.092], MZ],
      [cil(0.042, 0.022, 22), ALU, [-0.05, 0.2, -0.076], MZ], bar([0.02, 0.23, 0], [0.055, 0.345, 0], 0.03, 0x9aa0a5, 18));
    for (let i = 0; i < 7; i++) M.push([cil(0.047 - Math.abs(i - 3) * 0.0015, 0.0042, 20), i > 4 ? 0x7d8287 : ALU, [0.026 + i * 0.0045, 0.25 + i * 0.0145, 0], [0, 0, -0.295]]);
    M.push(bar([0.057, 0.35, 0], [0.066, 0.38, 0], 0.007, 0xf0f0ec), [cil(0.009, 0.022, 10), NEG, [0.068, 0.387, 0], [0, 0, -0.295]],
      [cil(0.016, 0.05, 14), ALU, [-0.03, 0.268, 0], [0, 0, 1.25]]);
    N.push([cuerpo([[-0.115, 0.285, 0.008, 0.008, 0.008], [-0.1, 0.285, 0.03, 0.03, 0.03], [-0.06, 0.277, 0.031, 0.03, 0.03], [-0.045, 0.274, 0.012, 0.012, 0.012]], 12, 14), 0x8f1f1a]);
    // el tubarro: sale del cilindro, engorda por la derecha y acaba en su silencioso
    const pipa = curva([[0, 0.012], [0.22, 0.015], [0.45, 0.033], [0.62, 0.035], [0.8, 0.014], [1, 0.012]]);
    M.push([tubo([[0.065, 0.27, 0.01], [0.115, 0.235, 0.035], [0.1, 0.165, 0.075], [0.0, 0.14, 0.108], [-0.12, 0.165, 0.118], [-0.22, 0.225, 0.112], [-0.28, 0.27, 0.1]], pipa), 0xa79a8b]);
    M.push([tubo([[-0.265, 0.258, 0.103], [-0.36, 0.33, 0.097], [-0.43, 0.383, 0.093]], u => (u < 0.06 ? 0.014 : u > 0.94 ? 0.017 : 0.024), Q(24, 14)), CROMO],
      [cil(0.009, 0.02, 12), NEG, [-0.437, 0.388, 0.0925], [0, 0, 0.92]]);
    // transmisión: piñón, corona y las dos hebras de la cadena
    M.push([cil(0.05, 0.004, 28), CROMO, [TRA[0], TRA[1], -0.061], MZ], [cil(0.017, 0.006, 14), GRIS, [-0.05, 0.2, -0.066], MZ]);
    for (const [a, b] of [[0.016, 0.049], [-0.016, -0.049]]) N.push(bar([-0.05, 0.2 + a, -0.066], [TRA[0], TRA[1] + b, -0.062], 0.0042, 0x6a6048, 6));
    // asiento, con su tope, y cables
    N.push([cuerpo([[-0.375, 0.468, 0.018, 0.006, 0.02], [-0.355, 0.462, 0.058, 0.016, 0.03], [-0.25, 0.436, 0.071, 0.018, 0.03], [-0.13, 0.42, 0.062, 0.017, 0.03], [-0.075, 0.425, 0.034, 0.012, 0.03],
      [-0.062, 0.427, 0.01, 0.004, 0.02]]), 0x232528]);
    for (const s of LADOS) N.push([tubo([[0.2, 0.46, s * 0.11], [0.27, 0.45, s * 0.07], [0.2, 0.37, s * 0.045], [0.05, 0.3, s * 0.045]], () => 0.0032, 16, 6), NEG]);
    return [mergeParts(N), mergeParts(M)];
  }
  // lo que gira con el manillar. La horquilla baja recta desde la tija; aquí ya va en su propio eje, con y hacia arriba
  function direccion() {
    const M = [], N = [];
    for (const s of LADOS) {
      M.push(bar([0, 0.045, s * 0.066], [0, -0.13, s * 0.066], 0.0155, 0xc9a437, 16), bar([0, -0.12, s * 0.066], [0, -LAR, s * 0.066], 0.0105, CROMO, 14),
        [cil(0.0185, 0.012, 16), GRIS, [0, -0.128, s * 0.066]], [cuerpo([[-0.02, 0, 0.004, 0.006, 0.006], [-0.012, 0, 0.013, 0.022, 0.018], [0.012, 0, 0.013, 0.022, 0.018],
          [0.02, 0, 0.004, 0.006, 0.006]], 8, 12), 0x8f959a, [0, -LAR, s * 0.066]]);
      // semimanillar, puño con su tope, y maneta con el codo curvado
      const p = (x, y, z) => [x, y, s * z];
      M.push([cil(0.021, 0.022, 16), GRIS, p(0, 0.028, 0.066)], [tubo([p(-0.012, 0.03, 0.075), p(-0.028, 0.034, 0.12), p(-0.062, 0.028, 0.232)], () => 0.0095, 12, 10), 0x3a3d41],
        [tubo([p(-0.018, 0.036, 0.143), p(0.012, 0.034, 0.156), p(0.008, 0.03, 0.195), p(-0.012, 0.026, 0.236)], () => 0.0042, 14, 7), CROMO], [new T.SphereGeometry(0.0065, 10, 8), CROMO, p(-0.012, 0.026, 0.237)]);
      N.push([tubo([p(-0.036, 0.033, 0.142), p(-0.05, 0.031, 0.185), p(-0.063, 0.028, 0.236)], u => 0.0152 + 0.0008 * Math.cos(u * 44), Q(30, 10), 12), NEG], [new T.SphereGeometry(0.016, 14, 10), NEG, p(-0.064, 0.028, 0.237)]);
    }
    for (const y of [0.012, -0.075]) M.push([cuerpo([[-0.026, 0, 0.03, 0.004, 0.004], [-0.016, 0, 0.078, 0.009, 0.009], [0.014, 0, 0.086, 0.009, 0.009], [0.024, 0, 0.07, 0.004, 0.004]], 8, 14), GRIS, [0, y, 0]]);
    // la pinza del freno
    M.push([rb(0.034, 0.046, 0.022, 0.009), 0xb8322a, [-0.036, -LAR + 0.042, -0.058], [0, 0, 0.5]]);
    return [mergeParts(N), mergeParts(M)];
  }
  // guardabarros: una lámina curva pegada a la rueda, con los costados caídos
  const alero = (r, a0, a1, w) => piel(Q(24, 14), 12, (u, v) => {
    const q = v * 2 - 1, a = lerp(a0, a1, u), pico = 1 - 0.45 * Math.pow(Math.abs(u * 2 - 1), 4), R = r - 0.032 * Math.pow(Math.abs(q), 3);
    return [Math.cos(a) * R, Math.sin(a) * R, q * w * pico];
  });

  // ---- lo pintado. Dos colores: el de la moto y el de los dibujos
  function pintura(A, B) {
    const P = [];
    for (const s of LADOS) {
      P.push([banda(s, -0.03, 0.474, 0, 1, 0, Q(44, 24), Q(26, 14)), A]);
      // dos trazos que bajan en curva desde el morro, y la quilla
      P.push([banda(s, -0.028, 0.4, x => 0.5 + 0.16 * smooth(0.36, 0.02, x), x => 0.53 + 0.24 * smooth(0.4, 0.04, x), 0.0016), B],
        [banda(s, -0.028, 0.2, 0.83, 1, 0.0016), B]);
    }
    // depósito y colín, con su entrada de aire marcada
    P.push([cuerpo([[-0.085, 0.4, 0.02, 0.012, 0.03], [-0.065, 0.402, 0.05, 0.024, 0.045], [0.0, 0.408, 0.078, 0.042, 0.05], [0.08, 0.41, 0.084, 0.052, 0.05], [0.15, 0.405, 0.07, 0.042, 0.045],
      [0.185, 0.4, 0.034, 0.018, 0.03], [0.195, 0.398, 0.01, 0.006, 0.01]]), A], [cil(0.021, 0.008, 20), 0x2a2d30, [0.07, 0.4625, 0]],
    [cuerpo([[-0.51, 0.51, 0.008, 0.005, 0.006], [-0.49, 0.504, 0.032, 0.014, 0.02], [-0.42, 0.482, 0.056, 0.028, 0.042], [-0.36, 0.45, 0.07, 0.03, 0.05], [-0.24, 0.41, 0.077, 0.025, 0.04],
      [-0.12, 0.392, 0.066, 0.02, 0.03], [-0.07, 0.392, 0.03, 0.012, 0.014]], Q(30, 16)), A]);
    return mergeParts(P);
  }
  const numero = (n, fondo) => {   // el dorsal: su óvalo claro y el número, para pegarlo curvado
    const m = dec(256, 200, (c, w, h) => {
      c.fillStyle = fondo;
      c.beginPath();
      c.ellipse(w / 2, h / 2, w * 0.47, h * 0.47, 0, 0, TAU);
      c.fill();
      c.fillStyle = '#14161a';
      c.font = '900 150px Impact, Arial';
      c.fillText(n, w / 2, h / 2 + 8, w * 0.7);
    });
    m.side = T.DoubleSide;
    return m;
  };
  function pegatina() {   // el sitio del dorsal: uno en el morro y otro en cada costado
    const G = [];
    G.push(piel(16, 20, (u, v) => {
      const q = v * 2 - 1, x = lerp(0.355, 0.457, u);
      return costado(x, Math.abs(q) * 0.36, q < 0 ? -1 : 1, 0.0024);
    }, ([x, y, z], u, v) => [0.5 - (v - 0.5), 1 - u]));
    for (const s of LADOS) G.push(piel(14, 10, (u, v) => costado(lerp(0.03, 0.175, u), lerp(0.2, 0.58, v), s, 0.0028), (p, u, v) => [s > 0 ? u : 1 - u, 1 - v]));
    const p = [], n = [], t = [], ix = [];
    for (const g of G) {
      const b = p.length / 3;
      p.push(...g.attributes.position.array);
      n.push(...g.attributes.normal.array);
      t.push(...g.attributes.uv.array);
      ix.push(...[...g.index.array].map(i => i + b));
    }
    const g = new T.BufferGeometry();
    for (const [k, a, d] of [['position', p, 3], ['normal', n, 3], ['uv', t, 2]]) g.setAttribute(k, new T.Float32BufferAttribute(a, d));
    g.setIndex(ix);
    return g;
  }
  const cupula = () => piel(Q(14, 8), Q(22, 12), (u, v) => {   // la burbuja transparente, que nace del morro
    const q = v * 2 - 1, x = 0.408 - 0.165 * u - 0.075 * q * q * (1 - u * 0.4), w = Math.min(ANCHO(x), 0.096) * (1 - 0.18 * u);
    return [x, ALTO(clamp(x, 0.25, 0.41)) - 0.004 + 0.075 * Math.sin(u * 1.75) * (1 - 0.72 * q * q) - 0.02 * q * q, q * w];
  });

  let G = null;
  function haz(A, B, n) {
    if (!G) {
      const [fN, fM] = fijo(), [dN, dM] = direccion();
      G = { fN, fM, dN, dM, r1: rueda(0.088, 0xd9dcde), r2: rueda(0.104, 0xd9dcde), num: pegatina(), cup: cupula(), al1: alero(0.158, 0.35, 2.75, 0.05), al2: alero(0.16, 0.9, 2.6, 0.056) };
    }
    const g = new T.Group(), eje = new T.Group(), dir = new T.Group();
    const pone = (en, geo, m, sombra = true) => {
      const o = new T.Mesh(geo, m);
      o.castShadow = sombra;
      o.receiveShadow = sombra && !NM;
      en.add(o);
      return o;
    };
    pone(g, G.fN, mB);
    pone(g, G.fM, METAL);
    pone(g, pintura(A, B), CHAPA);
    pone(g, G.num, numero(n, '#f6f5f0'), false);
    pone(g, G.cup, CUPULA, false).renderOrder = 2;
    eje.position.set(EJE[0], EJE[1], 0);
    eje.rotation.z = CAIDA;
    eje.add(dir);
    g.add(eje);
    pone(dir, G.dN, mB);
    pone(dir, G.dM, METAL);
    const al = mergeParts([[G.al1, A]]), al2 = mergeParts([[G.al2, NEG]]);
    pone(dir, al, CHAPA).position.y = -LAR;
    pone(g, al2, CHAPA).position.set(TRA[0], TRA[1], 0);
    const wheels = [[dir, G.r1, 0, -LAR], [g, G.r2, ...TRA]].map(([en, [a, b], x, y]) => {
      const w = new T.Group();
      w.position.set(x, y, 0);
      pone(w, a, mB);
      pone(w, b, METAL);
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
  // el casco integral, redondo, con su pantalla oscura. Medidas desde el hueso de la cabeza: x a los lados, y arriba, z hacia la cara
  let CAS = null;
  function casco() {
    if (CAS) return CAS;
    const en = (a, f, e = 0) => {   // a: de la coronilla (0) al cuello; f: alrededor, con el cero en la cara
      const s = Math.sin(a), c = Math.cos(a), z = Math.cos(f), men = Math.max(0, z) * smooth(1.6, 2.15, a);
      return [s * Math.sin(f) * (0.133 + e), 0.1 + c * ((c > 0 ? 0.146 : 0.19) + e), -0.004 + s * z * ((z > 0 ? 0.156 : 0.152) + 0.042 * men + e)];
    };
    const zona = (a0, a1, f0, f1, e, I, J) => piel(I, J, (u, v) => {
      const f = lerp(f0, f1, v), de = q => (typeof q === 'function' ? q(f) : q);
      return en(lerp(de(a0), de(a1), u), f, e);
    });
    const vis = [f => 1.17 + 0.12 * f * f, f => 1.86 - 0.14 * f * f], P = [
      [zona(0.001, 2.4, -Math.PI, Math.PI, 0, Q(26, 16), Q(40, 24)), 0xf4f3ee],
      [zona(f => vis[0](f) - 0.05, f => vis[1](f) + 0.05, -1.3, 1.3, 0.0015, 8, Q(26, 16)), 0x15171a],
      [zona(vis[0], vis[1], -1.24, 1.24, 0.004, 8, Q(26, 16)), 0x1d2c38],
      [zona(2.36, 2.44, -Math.PI, Math.PI, 0.003, 3, Q(36, 22)), 0x17191b]];
    for (const s of LADOS) {
      P.push([zona(f => 0.62 + 0.16 * Math.abs(f), f => 0.8 + 0.2 * Math.abs(f), s * 0.12, s * 2.9, 0.0012, 5, Q(26, 14)), 0xd8261c],
        [zona(f => 2.0 - 0.1 * Math.abs(f), f => 2.18 - 0.03 * Math.abs(f), s * 0.3, s * 2.7, 0.0012, 5, Q(24, 14)), 0x1c2f52],
        [cil(0.017, 0.007, 18), 0x2a2d30, [s * 0.1315, 0.092, 0.035], [0, 0, Math.PI / 2]]);
    }
    return CAS = mergeParts(P);
  }
  return { haz, casco };
})();
