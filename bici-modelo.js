'use strict';
// =====================================================================================
//  LA BICI DE MONTAÑA, su forma: una enduro eléctrica negra, de doble suspensión, con el muelle naranja, cubiertas gordas de tacos, discos y tija baja.
//  Sin marcas. Las dos suspensiones se mueven de verdad: la horquilla se mete en sus barras y el basculante gira y aprieta el muelle.
//  Medidas en metros: x hacia delante, y hacia arriba, z a la derecha; el cero, en el suelo y entre los dos ejes.
//    const b = BICIMOD.haz();  b.g va a la escena;  b.pon({ giro, del, tra, ped, rd, rt })  = manillar, lo que se hunden las suspensiones (m), pedales y ruedas (rad)
// =====================================================================================
const BICIMOD = (() => {
  const { bar, cil, MZ } = COCHES, { cuerpo, tubo, piel } = FORMAS, NM = IS_MOBILE, Q = (a, b) => (NM ? b : a), LADOS = [-1, 1];
  const RR = 0.368, BAT = 1.24, TRA = [-BAT / 2, RR], DEL = [BAT / 2, RR], PED = [-0.172, 0.35], BIELA = 0.168, ZP = 0.13;   // ejes de las ruedas y de los pedales
  const DIR = [-Math.cos(65 * Math.PI / 180), Math.sin(65 * Math.PI / 180)], A0 = [DEL[0] - 0.041, DEL[1] - 0.019], eje = k => [A0[0] + DIR[0] * k, A0[1] + DIR[1] * k];   // la dirección, a 65°
  const CAB = eje(0.655), INC = Math.PI / 2 - 65 * Math.PI / 180;   // el centro de la pipa, y lo que se tumba hacia atrás
  const PIV = [-0.118, 0.43], AM0 = [0.035, 0.655], AM1 = [-0.15, 0.53];   // dónde gira el basculante, y las dos puntas del amortiguador
  const NEG = 0x15171b, GOMA = 0x1d1d1e, GRIS = 0x3b3f45, ALU = 0xa9aeb3, CROMO = 0xd9dcdf, COBRE = 0xa9713c, NAR = 0xff8a12;
  let PINT = null, METAL = null, MATE = null, MU = null, GEO = null;
  const mats = () => {
    PINT = new T.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.42, metalness: 0.25, clearcoat: 0.55, clearcoatRoughness: 0.3, side: T.DoubleSide });
    METAL = MAT(0xffffff, 0.34, 0.7, { vertexColors: true });
    MATE = MAT(0xffffff, 0.86, 0, { vertexColors: true });
    MU = MAT(0xffffff, 0.3, 0.15, { vertexColors: true });
  };
  const p3 = (p, z = 0) => [p[0], p[1], z];

  // ---- la rueda: cubierta con sus tres filas de tacos, llanta, radios cruzados, buje y disco
  function rueda(tras) {
    const N = [], M = [], w = 0.035, R0 = RR - 0.007, perfil = [], n = Q(14, 9);
    for (let i = 0; i <= n; i++) {
      const a = lerp(-2.3, 2.3, i / n);
      perfil.push(new T.Vector2(R0 - w + Math.cos(a) * w, Math.sin(a) * w));
    }
    N.push([new T.LatheGeometry(perfil, Q(56, 32)), GOMA, [0, 0, 0], MZ]);
    const K = Q(44, 26), taco = (a, b, c) => {   // un taco: más estrecho por arriba
      const g = new T.CylinderGeometry(0.62, 0.8, 1, 4, 1);
      g.rotateY(Math.PI / 4);
      g.scale(a, b, c);
      return g;
    };
    const T1 = taco(0.03, 0.012, 0.017), T2 = taco(0.024, 0.012, 0.015), pone = (g, a, z, inc) => {   // z, a lo ancho; inc, hacia fuera
      const ry = R0 - w + Math.cos(inc) * (w + 0.003), h = new T.Object3D();
      h.position.set(Math.cos(a) * ry, Math.sin(a) * ry, z);
      h.quaternion.setFromEuler(new T.Euler(0, 0, a - Math.PI / 2)).multiply(new T.Quaternion().setFromEuler(new T.Euler(inc, 0, 0)));
      N.push([g, 0x232324, h.position.toArray(), [h.rotation.x, h.rotation.y, h.rotation.z]]);
    };
    for (let i = 0; i < K; i++) {
      const a = i / K * TAU, d = TAU / K / 2;
      pone(T1, a, i % 2 ? 0.0075 : -0.0075, i % 2 ? 0.2 : -0.2);
      for (const s of LADOS) {
        if (i % 2) pone(T2, a + d, s * 0.0215, s * 0.66);
        pone(T2, a + (i % 2 ? d : 0), s * 0.032, s * 1.14);
      }
    }
    const ll = [[0.288, -0.0185], [0.31, -0.02], [0.312, -0.016], [0.3, -0.012], [0.3, 0.012], [0.312, 0.016], [0.31, 0.02], [0.288, 0.0185], [0.277, 0.006], [0.277, -0.006], [0.288, -0.0185]].map(p => new T.Vector2(...p));
    N.push([new T.LatheGeometry(ll, Q(56, 32)), 0x17181a, [0, 0, 0], MZ]);
    const nr = Q(32, 20);
    for (let i = 0; i < nr; i++) {
      const a = i / nr * TAU, s = i % 2 ? 1 : -1, c = a + (i % 4 < 2 ? 0.85 : -0.85);
      M.push(bar([Math.cos(c) * 0.026, Math.sin(c) * 0.026, s * 0.027], [Math.cos(a) * 0.28, Math.sin(a) * 0.28, s * 0.003], 0.0011, 0x4a4d52, 4));
    }
    M.push([cil(0.018, 0.075, 16), GRIS, [0, 0, 0], MZ], [cil(0.03, 0.005, 20), GRIS, [0, 0, 0.028], MZ], [cil(0.03, 0.005, 20), GRIS, [0, 0, -0.028], MZ], [cil(0.008, tras ? 0.16 : 0.12, 10), 0x1d1f22, [0, 0, 0], MZ]);
    const disco = new T.Shape(), hu = new T.Path();   // el disco, calado, con sus brazos
    disco.absarc(0, 0, 0.1, 0, TAU, false);
    hu.absarc(0, 0, 0.082, 0, TAU, true);
    disco.holes.push(hu);
    for (let i = 0; i < 18; i++) {
      const o = new T.Path(), a = i / 18 * TAU;
      o.absarc(Math.cos(a) * 0.091, Math.sin(a) * 0.091, 0.0032, 0, TAU, true);
      disco.holes.push(o);
    }
    M.push([new T.ExtrudeGeometry(disco, { depth: 0.002, bevelEnabled: false, curveSegments: Q(36, 20) }), CROMO, [0, 0, -0.042]]);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * TAU;
      M.push(bar([Math.cos(a) * 0.022, Math.sin(a) * 0.022, -0.041], [Math.cos(a + 0.35) * 0.084, Math.sin(a + 0.35) * 0.084, -0.041], 0.0032, 0x2a2c30, 6));
    }
    if (tras) for (let i = 0; i < 9; i++) {   // los piñones, de mayor a menor hacia fuera
      const r = 0.083 - i * 0.0076, D = Q(26, 16), s = new T.Shape();
      for (let k = 0; k < D * 2; k++) s[k ? 'lineTo' : 'moveTo'](Math.cos(k / D / 2 * TAU) * (r + (k % 2 ? 0.003 : -0.002)), Math.sin(k / D / 2 * TAU) * (r + (k % 2 ? 0.003 : -0.002)));
      const o = new T.Path();
      o.absarc(0, 0, r * 0.66, 0, TAU, true);
      s.holes.push(o);
      M.push([new T.ExtrudeGeometry(s, { depth: 0.0018, bevelEnabled: false, curveSegments: 12 }), i % 2 ? 0x54585d : 0x3f4347, [0, 0, 0.034 + i * 0.0042]]);
    }
    return [mergeParts(N), mergeParts(M)];
  }

  // un perfil gordo que sigue un camino en el plano de la bici: cada punto, [x, y, medio alto, medio ancho]. Redondeado, con el canto marcado
  function viga(F, z = 0, I = Q(30, 16), J = Q(20, 12)) {
    const c = new T.CatmullRomCurve3(F.map(f => V3(f[0], f[1], f[4] || 0))), al = FORMAS.curva(F.map((f, i) => [i / (F.length - 1), f[2]])), an = FORMAS.curva(F.map((f, i) => [i / (F.length - 1), f[3]])), p = V3(), t = V3();
    const g = piel(I, J, (u, v) => {
      c.getPoint(u, p);
      c.getTangent(u, t);
      const a = v * TAU, r = q => Math.sign(q) * Math.pow(Math.abs(q), 0.72), k = u < 0.03 || u > 0.97 ? 0.82 : 1, h = al(u) * r(Math.cos(a)) * k, w = an(u) * r(Math.sin(a)) * k, l = Math.hypot(t.x, t.y) || 1;
      return [p.x - t.y / l * h, p.y + t.x / l * h, p.z + w + z];
    });
    const N = g.attributes.normal;
    for (let i = 0; i <= I; i++) {
      const a = i * (J + 1), b = a + J, n = V3().fromBufferAttribute(N, a).add(V3().fromBufferAttribute(N, b)).normalize();
      for (const k of [a, b]) N.setXYZ(k, n.x, n.y, n.z);
    }
    return g;
  }

  function geos() {
    const C = { p: [], m: [], n: [] }, pipa = [eje(0.6), eje(0.715)];
    // ---- el cuadro: diagonal gorda con la batería dentro, tubo de arriba, sillín, y el puente que sujeta el amortiguador
    C.p.push([viga([[0.318, 0.9, 0.04, 0.03], [0.275, 0.845, 0.058, 0.034], [0.19, 0.72, 0.062, 0.04], [0.1, 0.585, 0.064, 0.044], [0.02, 0.455, 0.066, 0.047], [-0.055, 0.345, 0.05, 0.045], [-0.09, 0.305, 0.03, 0.036]]), NEG],
      [viga([[0.3, 0.945, 0.032, 0.028], [0.22, 0.9, 0.034, 0.027], [0.06, 0.815, 0.025, 0.024], [-0.12, 0.72, 0.02, 0.021], [-0.245, 0.655, 0.022, 0.02]]), NEG],
      [viga([[0.165, 0.7, 0.026, 0.03], [0.07, 0.674, 0.018, 0.024], [-0.09, 0.662, 0.014, 0.019], [-0.228, 0.652, 0.017, 0.019]]), NEG],   // el puente
      [viga([[-0.272, 0.735, 0.021, 0.021], [-0.244, 0.64, 0.021, 0.021], [-0.205, 0.53, 0.021, 0.022], [-0.165, 0.43, 0.028, 0.032], [-0.15, 0.37, 0.034, 0.04]]), NEG],
      [new T.CylinderGeometry(0.03, 0.033, 0.13, 22), NEG, [(pipa[0][0] + pipa[1][0]) / 2, (pipa[0][1] + pipa[1][1]) / 2, 0], [0, 0, INC]]);
    // el motor, redondo, en el centro, y su tapa
    C.p.push([cuerpo([[-0.262, 0.352, 0.02, 0.02, 0.02], [-0.245, 0.352, 0.045, 0.045, 0.045], [-0.17, 0.353, 0.06, 0.075, 0.07], [-0.07, 0.35, 0.056, 0.07, 0.066], [0.01, 0.365, 0.046, 0.05, 0.05], [0.035, 0.372, 0.02, 0.02, 0.02]]), 0x1b1d21]);
    for (const s of LADOS) C.p.push([cil(0.055, 0.012, 30), 0x23262b, [PED[0], PED[1], s * 0.058], MZ], [cil(0.014, 0.012, 14), GRIS, [PIV[0], PIV[1], s * 0.05], MZ], [cil(0.011, 0.014, 12), GRIS, [-0.03, 0.37, s * 0.053], MZ]);
    // tija baja, con su anillo, y el sillín
    C.m.push(bar([-0.268, 0.72, 0], [-0.305, 0.87, 0], 0.0152, 0x1a1c1f, 16), [cil(0.0235, 0.022, 18), 0x26292d, [-0.274, 0.742, 0], [0, 0, 0.25]], [cil(0.02, 0.03, 18), 0x0e0f11, [-0.283, 0.78, 0], [0, 0, 0.25]]);
    for (const s of LADOS) C.m.push([tubo([[-0.395, 0.908, s * 0.02], [-0.35, 0.892, s * 0.022], [-0.29, 0.89, s * 0.022], [-0.22, 0.912, s * 0.008]], () => 0.0035, 14, 6), ALU]);
    C.n.push([piel(Q(30, 18), Q(18, 12), (u, v) => {
      const x = lerp(-0.44, -0.165, u), w = FORMAS.curva([[0, 0.03], [0.06, 0.06], [0.22, 0.072], [0.45, 0.052], [0.7, 0.025], [0.93, 0.019], [1, 0.004]])(u), a = v * TAU, top = 0.925 + 0.012 * Math.cos(u * 5.2), c = Math.cos(a), s = Math.sin(a);
      return [x, top + (c > 0 ? 0.014 * c : 0.026 * c) * (u < 0.03 || u > 0.97 ? 0.4 : 1) - 0.1 * s * s * w - 0.012 * Math.exp(-((s * w * 90) ** 2)) * (c > 0 ? 1 : 0), s * w];
    }), 0x202226], [cuerpo([[-0.335, 0.893, 0.012, 0.01, 0.014], [-0.31, 0.89, 0.026, 0.014, 0.02], [-0.285, 0.893, 0.012, 0.01, 0.014]], 8, 12), 0x202226]);
    // portabidones, en la diagonal
    for (const s of LADOS) C.n.push([tubo([[0.028, 0.565, s * 0.02], [-0.01, 0.6, s * 0.04], [-0.035, 0.57, s * 0.037], [-0.032, 0.5, s * 0.034], [-0.055, 0.47, s * 0.028], [-0.035, 0.445, 0]], () => 0.0035, 20, 6), 0x111214]);
    // cables por fuera, hasta la pipa
    for (const [z, a] of [[0.03, 0], [-0.03, 0.03]]) C.n.push([tubo([[0.33, 1.03, z * 4], [0.4, 1.02 - a, z * 2.5], [0.37, 0.93 - a, z * 1.3], [0.29, 0.87, z * 1.1]], () => 0.0026, 18, 5), 0x0f1011]);

    // ---- el basculante, medido desde su giro
    const B = { p: [], m: [], n: [] }, b = (x, y, z) => [x - PIV[0], y - PIV[1], z];
    for (const s of LADOS) {
      B.p.push([viga([[-0.11, 0.425, 0.022, 0.011, 0.045], [-0.2, 0.405, 0.016, 0.01, 0.055], [-0.33, 0.395, 0.012, 0.009, 0.064], [-0.5, 0.382, 0.012, 0.008, 0.073], [-0.615, 0.37, 0.018, 0.007, 0.075]].map(f => [f[0] - PIV[0], f[1] - PIV[1], f[2], f[3], f[4] * s]), 0, Q(20, 12), Q(12, 8)), NEG],
        [viga([[-0.615, 0.37, 0.012, 0.007, 0.075], [-0.5, 0.435, 0.0105, 0.008, 0.071], [-0.34, 0.522, 0.011, 0.009, 0.058], [-0.235, 0.56, 0.013, 0.01, 0.046], [-0.14, 0.535, 0.016, 0.011, 0.034]].map(f => [f[0] - PIV[0], f[1] - PIV[1], f[2], f[3], f[4] * s]), 0, Q(20, 12), Q(12, 8)), NEG],
        [viga([[-0.118, 0.43, 0.018, 0.008, 0.042], [-0.14, 0.485, 0.014, 0.008, 0.038], [-0.15, 0.53, 0.016, 0.009, 0.032]].map(f => [f[0] - PIV[0], f[1] - PIV[1], f[2], f[3], f[4] * s]), 0, 10, 10), 0x22252a],
        [cil(0.013, 0.012, 14), GRIS, b(-0.235, 0.56, s * 0.056), MZ], [cil(0.016, 0.01, 14), GRIS, b(TRA[0], TRA[1], s * 0.083), MZ]);
    }
    B.p.push([viga([[-0.235, 0.56, 0.01, 0.045], [-0.2, 0.553, 0.012, 0.042]].map(f => [f[0] - PIV[0], f[1] - PIV[1], f[2], f[3]]), 0, 6, 12), NEG]);
    B.m.push([cuerpo([[-0.03, 0, 0.008, 0.008, 0.008], [-0.02, 0, 0.017, 0.02, 0.02], [0.02, 0, 0.017, 0.02, 0.02], [0.03, 0, 0.008, 0.008, 0.008]], 8, 12), 0x202327, b(-0.555, 0.443, -0.05), [0, 0, -0.5]]);   // la pinza
    // cambio y cadena
    B.m.push([viga([[-0.617, 0.35, 0.014, 0.008, 0.095], [-0.6, 0.315, 0.016, 0.01, 0.104], [-0.575, 0.285, 0.014, 0.01, 0.1], [-0.56, 0.235, 0.013, 0.005, 0.09], [-0.572, 0.19, 0.012, 0.004, 0.088]].map(f => [f[0] - PIV[0], f[1] - PIV[1], f[2], f[3], f[4]]), 0, 16, 10), 0x24272b],
      [cil(0.019, 0.006, 16), 0x111214, b(-0.573, 0.272, 0.084), MZ], [cil(0.019, 0.006, 16), 0x111214, b(-0.572, 0.196, 0.084), MZ]);
    const cad = P => [tubo(P.map(q => b(...q)), () => 0.0036, Q(24, 14), 5), COBRE];
    B.n.push(cad([[-0.16, 0.404, 0.066], [-0.4, 0.408, 0.062], [-0.61, 0.415, 0.055]]), cad([[-0.61, 0.322, 0.056], [-0.585, 0.292, 0.072], [-0.592, 0.262, 0.082], [-0.556, 0.235, 0.084], [-0.553, 0.196, 0.084], [-0.57, 0.177, 0.084], [-0.4, 0.225, 0.075], [-0.17, 0.297, 0.066]]));

    // ---- lo que gira con el manillar, en el eje de la dirección: el cero, en el centro de la pipa; y, hacia arriba por el eje; x, hacia delante
    const D = { p: [], m: [], n: [] }, L = { p: [], m: [], n: [] }, HY = -0.655, zh = 0.066, XO = 0.045;   // las barras van algo adelantadas
    D.p.push([cuerpo([[-0.02, 0, 0.02, 0.012, 0.014], [0.005, 0, 0.05, 0.02, 0.022], [0.04, 0, 0.083, 0.021, 0.024], [0.062, 0, 0.07, 0.01, 0.014]], 12, 20), 0x101114, [0, -0.085, 0]]);
    for (const s of LADOS) D.m.push(bar([XO, -0.07, s * zh], [XO, -0.45, s * zh], 0.0178, 0x24211f, 20), [cil(0.0225, 0.045, 20), 0x101114, [XO, -0.083, s * zh]], [cil(0.0184, 0.005, 20), 0xc8202a, [XO, -0.235, s * zh]]);
    D.m.push([cil(0.019, 0.05, 18), 0x17191b, [0, 0.083, 0]], [cil(0.02, 0.008, 18), GRIS, [0, 0.112, 0]]);
    D.p.push([viga([[-0.02, 0.09, 0.019, 0.021], [0.012, 0.09, 0.019, 0.02], [0.05, 0.084, 0.02, 0.024], [0.072, 0.08, 0.016, 0.022]], 0, 10, 14), 0x17191b]);   // la potencia, corta
    const MX = 0.056, MY = 0.083, hz = s => [[MX, MY, 0], [MX, MY, s * 0.04], [MX - 0.004, MY + 0.014, s * 0.1], [MX - 0.014, MY + 0.027, s * 0.17], [MX - 0.03, MY + 0.031, s * 0.27], [MX - 0.055, MY + 0.035, s * 0.39]];
    for (const s of LADOS) {
      D.m.push([tubo(hz(s), u => 0.0112 + 0.0045 * (1 - smooth(0.08, 0.3, u)), Q(26, 16), Q(12, 8)), 0x1b1d20]);
      D.n.push([tubo([[MX - 0.032, MY + 0.0315, s * 0.28], [MX - 0.043, MY + 0.033, s * 0.33], [MX - 0.0555, MY + 0.035, s * 0.392]], u => 0.0158 + 0.0009 * Math.cos(u * 60), Q(34, 10), 14), 0x121314], [new T.SphereGeometry(0.0165, 12, 8), 0x121314, [MX - 0.0557, MY + 0.035, s * 0.392]]);
      // la maneta, con su bomba
      D.m.push([cuerpo([[-0.03, 0, 0.005, 0.005, 0.005], [-0.018, 0, 0.011, 0.011, 0.011], [0.025, 0, 0.01, 0.01, 0.01], [0.034, 0, 0.004, 0.004, 0.004]], 8, 10), 0x1a1c1f, [MX - 0.004, MY + 0.022, s * 0.235], [0, s * 1.25, 0]],
        [tubo([[MX + 0.014, MY + 0.016, s * 0.235], [MX + 0.034, MY + 0.013, s * 0.262], [MX + 0.026, MY + 0.014, s * 0.31], [MX + 0.012, MY + 0.014, s * 0.335]], u => 0.005 - 0.0012 * u, 14, 7), 0x8b9095]);
    }
    D.n.push([tubo([[MX + 0.02, MY + 0.02, -0.215], [MX + 0.12, MY + 0.0, -0.16], [MX + 0.1, MY - 0.16, -0.09], [XO + 0.03, MY - 0.33, -0.085], [XO - 0.02, -0.42, -0.088]], () => 0.0026, 26, 5), 0x0e0f10],   // el latiguillo del freno
      [tubo([[MX + 0.02, MY + 0.02, 0.215], [MX + 0.1, MY + 0.01, 0.13], [MX + 0.07, MY - 0.07, 0.05], [0.018, -0.03, 0.024]], () => 0.0026, 20, 5), 0x0e0f10]);
    // las botellas: suben y bajan por las barras
    for (const s of LADOS) L.p.push([viga([[XO + 0.004, -0.315, 0.0215, 0.0235], [XO + 0.002, -0.42, 0.0215, 0.0225], [XO, -0.53, 0.02, 0.0205], [XO - 0.001, -0.62, 0.0185, 0.0185], [XO - 0.001, -0.672, 0.021, 0.015]], s * zh, Q(20, 12), Q(16, 10)), 0x131418],
      [cil(0.0235, 0.012, 20), 0x0d0e10, [XO + 0.004, -0.312, s * zh]], [cil(0.014, 0.018, 14), GRIS, [XO, HY, s * (zh + 0.014)], MZ]);
    L.p.push([tubo([[XO + 0.014, -0.335, -zh], [XO + 0.034, -0.285, -zh * 0.72], [XO + 0.042, -0.262, 0], [XO + 0.034, -0.285, zh * 0.72], [XO + 0.014, -0.335, zh]], u => 0.0125 + 0.004 * Math.cos(u * TAU), Q(26, 14), 12), 0x131418]);   // el puente
    L.m.push([cuerpo([[-0.032, 0, 0.008, 0.008, 0.008], [-0.02, 0, 0.017, 0.02, 0.02], [0.02, 0, 0.017, 0.02, 0.02], [0.032, 0, 0.008, 0.008, 0.008]], 8, 12), 0x202327, [XO - 0.052, HY + 0.085, -0.05], [0, 0, 1.25]]);

    const guar = new T.PlaneGeometry(1, 1, Q(30, 18), 10), GP = guar.attributes.position;   // el guardabarros: corto, con el pico hacia delante y los lados caídos
    for (let i = 0; i < GP.count; i++) {
      const a = lerp(0.72, 2.35, GP.getX(i) + 0.5), t = GP.getY(i) * 2, an = 0.056 * (1 - 0.5 * smooth(1.35, 0.72, a) + 0.1 * smooth(1.8, 2.35, a)) * (1 - 0.35 * smooth(0.9, 1, Math.abs(a - 1.535) / 0.815));
      const r = RR + 0.024 - 0.03 * t * t + 0.012 * smooth(1.1, 0.72, a);
      GP.setXYZ(i, XO + Math.cos(a) * r, HY + Math.sin(a) * r, t * an);
    }
    guar.computeVertexNormals();
    L.p.push([guar, 0x3c4046]);
    for (const s of LADOS) for (let k = 0; k < 6; k++) {   // las pegatinas naranjas de la horquilla: solo rayas, sin letras
      const g = new T.CylinderGeometry(0.0232, 0.0222, 0.019 + 0.008 * (k % 2), 10, 1, true, s > 0 ? -0.55 : Math.PI - 0.55, 1.1), q = g.attributes.position;
      for (let i = 0; i < q.count; i++) q.setY(i, q.getY(i) + 0.35 * q.getX(i));
      g.computeVertexNormals();
      L.p.push([g, 0xe8641c, [XO + 0.001, -0.4 - 0.032 * k, s * zh]]);
    }

    // ---- bielas, plato y pedales
    const P = { m: [], n: [] }, D2 = 32, pl = new T.Shape(), pa = new T.Path();
    for (let k = 0; k < D2 * 2; k++) pl[k ? 'lineTo' : 'moveTo'](Math.cos(k / D2 / 2 * TAU) * (k % 2 ? 0.068 : 0.0625), Math.sin(k / D2 / 2 * TAU) * (k % 2 ? 0.068 : 0.0625));
    pa.absarc(0, 0, 0.045, 0, TAU, true);
    pl.holes.push(pa);
    P.m.push([new T.ExtrudeGeometry(pl, { depth: 0.003, bevelEnabled: false, curveSegments: 16 }), 0x17181b, [0, 0, 0.065]], [cil(0.011, 0.19, 14), GRIS, [0, 0, 0], MZ]);
    for (let i = 0; i < 4; i++) P.m.push(bar([0, 0, 0.068], [Math.cos(i * TAU / 4 + 0.6) * 0.052, Math.sin(i * TAU / 4 + 0.6) * 0.052, 0.067], 0.006, 0x1b1d20, 8));
    for (const s of LADOS) P.m.push([viga([[-s * 0.018, 0, 0.017, 0.009, s * 0.084], [s * 0.03, 0, 0.0155, 0.009, s * 0.086], [s * 0.1, 0, 0.012, 0.008, s * 0.091], [s * (BIELA + 0.012), 0, 0.013, 0.008, s * 0.095]], 0, 16, 12), 0x24272b], [cil(0.013, 0.01, 14), ALU, [0, 0, s * 0.092], MZ]);
    const pe = { m: [], n: [] }, hu2 = new T.Shape();   // un pedal de plataforma, calado, con sus pinchos
    hu2.moveTo(-0.046, -0.04);
    for (const [x, y] of [[0.046, -0.04], [0.052, 0], [0.046, 0.04], [-0.046, 0.04], [-0.052, 0]]) hu2.lineTo(x, y);
    for (const s of LADOS) {
      const o = new T.Path();
      o.moveTo(s * 0.011, -0.029);
      for (const [x, y] of [[s * 0.037, -0.029], [s * 0.041, 0], [s * 0.037, 0.029], [s * 0.011, 0.029]]) o.lineTo(x, y);
      hu2.holes.push(o);
    }
    const pg = new T.ExtrudeGeometry(hu2, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2 });
    pg.translate(0, 0, -0.004);
    pg.rotateX(Math.PI / 2);
    pe.m.push([pg, 0x1e2024], [cil(0.0085, 0.1, 12), 0x35383d, [0, 0, 0], MZ]);
    for (const x of [-0.042, 0.042]) for (const z of [-0.032, 0, 0.032]) pe.m.push([cil(0.0018, 0.024, 6), ALU, [x, 0, z]]);

    // ---- el amortiguador: el muelle mide 1 de largo y se estira o se aprieta; cuerpo y vástago, aparte
    const mu = [], V = 6.2, PT = [];
    for (let i = 0; i <= 74; i++) PT.push([Math.cos(i / 74 * V * TAU) * 0.028, i / 74, Math.sin(i / 74 * V * TAU) * 0.028]);
    mu.push([tubo(PT, () => 0.0086, Q(150, 90), Q(9, 6)), NAR]);
    const am = [[cil(0.0165, 0.085, 18), 0x1b1d20, [0, -0.045, 0]], [cil(0.031, 0.008, 22), 0x24272b, [0, -0.032, 0]], [cil(0.014, 0.05, 14), 0x26292e, [0, 0.0, 0], MZ], [cuerpo([[-0.055, 0, 0.012, 0.012, 0.012], [-0.045, 0, 0.018, 0.018, 0.018], [0.01, 0, 0.018, 0.018, 0.018], [0.02, 0, 0.012, 0.012, 0.012]], 8, 14), 0xc98a1c, [0.035, 0.008, 0], [0, 0, 0.55]]];
    const va = [[cil(0.0065, 0.12, 12), CROMO, [0, 0.06, 0]], [cil(0.03, 0.007, 22), 0x24272b, [0, 0.026, 0]], [cil(0.012, 0.06, 14), 0x26292e, [0, 0, 0], MZ]];
    const une = o => Object.fromEntries(Object.entries(o).filter(e => e[1].length).map(([k, L2]) => [k, mergeParts(L2)]));
    return { C: une(C), B: une(B), D: une(D), L: une(L), P: une(P), pe: une(pe), rd: rueda(false), rt: rueda(true), mu: mergeParts(mu), am: mergeParts(am), va: mergeParts(va) };
  }

  function haz() {
    if (!GEO) {
      mats();
      GEO = geos();
    }
    const g = new T.Group(), M = { p: PINT, m: METAL, n: MATE };
    const mete = (o, p) => {
      for (const k in o) {
        const m = new T.Mesh(o[k], M[k]);
        m.castShadow = m.receiveShadow = true;
        p.add(m);
      }
      return p;
    };
    const gr = (p, x = 0, y = 0, z = 0) => {
      const q = new T.Group();
      q.position.set(x, y, z);
      p.add(q);
      return q;
    };
    mete(GEO.C, g);
    const bas = mete(GEO.B, gr(g, ...PIV)), ladea = gr(g, ...CAB), dir = mete(GEO.D, gr(ladea)), bot = mete(GEO.L, gr(dir));
    ladea.rotation.z = INC;
    const rt = gr(bas, TRA[0] - PIV[0], TRA[1] - PIV[1]), ro = gr(bot, 0.045, -0.655), rd = gr(ro);
    mete({ n: GEO.rt[0], m: GEO.rt[1] }, rt);
    mete({ n: GEO.rd[0], m: GEO.rd[1] }, rd);
    const bie = mete(GEO.P, gr(g, ...PED)), pes = LADOS.map(s => mete(GEO.pe, gr(bie, s * BIELA, 0, s * (ZP + 0.022))));
    const am = new T.Mesh(GEO.am, METAL), va = new T.Mesh(GEO.va, METAL), mu = new T.Mesh(GEO.mu, MU), cru = gr(g, ...AM0), d = V3(), q1 = V3(...p3(AM1)).sub(V3(...p3(PIV)));
    for (const o of [am, va, mu]) {
      o.castShadow = true;
      cru.add(o);
    }
    const RT = Math.hypot(TRA[0] - PIV[0], TRA[1] - PIV[1]);
    function pon({ giro = 0, del = 0, tra = 0, ped = 0, rd: a = 0, rt: b = 0 }) {
      const k = -tra / RT * 1.03;   // la rueda sube: el basculante gira
      dir.rotation.y = -giro;
      bot.position.y = del / Math.sin(65 * Math.PI / 180);
      bas.rotation.z = k;
      rd.rotation.z = -a;
      rt.rotation.z = -b - k;
      bie.rotation.z = -ped;
      for (const p of pes) p.rotation.z = ped;
      d.copy(q1).applyAxisAngle(V3(0, 0, 1), k).add(bas.position).sub(cru.position);   // del anclaje fijo al del basculante
      const L = d.length();
      cru.rotation.z = Math.atan2(d.x, -d.y);
      va.position.y = -L;
      mu.position.y = -L + 0.029;
      mu.scale.y = L - 0.029 - 0.036;
    }
    pon({});
    return { g, pon, dir, bas };
  }
  // dónde van las manos y los pies, en los ejes de la bici (para la postura). s: 1 derecha, -1 izquierda
  const H1 = V3(), EJ = V3(0, 1, 0);
  function puno(s, giro, o) {
    H1.set(0.056 - 0.045, 0.083 + 0.0335, s * 0.335).applyAxisAngle(EJ, -giro);
    const c = Math.cos(INC), n = Math.sin(INC);
    return o.set(CAB[0] + H1.x * c - H1.y * n, CAB[1] + H1.x * n + H1.y * c, H1.z);
  }
  const pedal = (s, ped, o) => o.set(PED[0] + Math.cos(ped) * BIELA * s, PED[1] - Math.sin(ped) * BIELA * s, s * (ZP + 0.022));
  return { haz, puno, pedal, RR, BAT, EJE: PED, TRA, DEL };
})();
