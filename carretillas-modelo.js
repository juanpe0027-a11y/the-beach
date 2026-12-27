'use strict';
// =====================================================================================
//  CÓMO SON LAS CARRETILLAS DEL MUELLE (las que se conducen están en carretillas.js). Miran a +X, con el origen en el suelo.
//  pesada: la frontal grande, de mástil, con espolón para bobinas o con uñas para palés. brazo: la de brazo telescópico, con marco o gancho.
//  Siguen las fotos del puerto, sin nombres de marcas. Cada una devuelve { G, cab, rs, alza(y) }: el grupo, dónde va el conductor, las ruedas
//  y la función que pone la herramienta a la altura y.
// =====================================================================================
const CARMOD = (() => {
  const { rb, poli, bar, cil } = COCHES, NG = 0x1a1c1e, OS = 0x2b3036, AC = 0x3a4047, GR = 0xb7bcbf, CR = 0xd6dbde, AM = 0xe0b01c, PI2 = Math.PI / 2;
  const VC = MAT(0xffffff, 0.42, 0.14, { vertexColors: true });
  const CRI = MAT(0x9fc0cc, 0.05, 0.15, { transparent: true, opacity: 0.24, side: T.DoubleSide, depthWrite: false });
  const caja = (w, h, d, c, x, y, z, rz = 0, ry = 0) => [new T.BoxGeometry(w, h, d), c, [x, y, z], [0, ry, rz]];
  const pon = (P, padre, m = VC) => {
    const o = new T.Mesh(mergeParts(P), m);
    o.castShadow = m === VC;
    o.receiveShadow = true;
    padre.add(o);
    return o;
  };
  const tubo = (P, r, c) => [new T.TubeGeometry(new T.CatmullRomCurve3(P.map(p => V3(...p))), 14, r, 6), c];   // manguitos y barandillas curvas
  // contorno de un costado con sus pasos de rueda: por abajo de atrás adelante, y luego lo de arriba
  function costado(yb, xr, xf, ejes, arriba, W, r) {
    const s = new T.Shape();
    s.moveTo(xr, yb);
    for (const [x, q, ho] of ejes) {
      const R = q + ho, a = Math.asin(clamp((yb - q) / R, -1, 1));
      s.lineTo(x - R * Math.cos(a), yb);
      s.absarc(x, q, R, Math.PI - a, a, true);
    }
    s.lineTo(xf, yb);
    for (const p of arriba) s.lineTo(...p);
    s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth: W - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.6, bevelSegments: 3, curveSegments: 10 });
    g.translate(0, 0, -W / 2 + r);
    return g;
  }

  // ---- las ruedas: goma con sus tacos y llanta hundida con los tornillos. doble: dos juntas, como lleva delante la del brazo
  function rueda(r, w, doble, col) {
    const P = [], an = doble ? w * 0.46 : w, q = r * 0.58;
    for (const z of doble ? [-w * 0.27, w * 0.27] : [0]) {
      const pf = [[q, -an / 2], [r * 0.9, -an / 2], [r * 0.965, -an * 0.42], [r * 0.965, an * 0.42], [r * 0.9, an / 2], [q, an / 2]];
      P.push([new T.LatheGeometry(pf.map(p => new T.Vector2(...p)), 28).rotateX(PI2), NG, [0, 0, z]]);
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * TAU, s = i % 2 ? 1 : -1;
        P.push([new T.BoxGeometry(r * 0.1, r * 0.13, an * 0.5), 0x232528, [Math.cos(a) * r * 0.955, Math.sin(a) * r * 0.955, z + s * an * 0.24], [0, 0, a]]);
      }
      for (const s of [-1, 1]) {
        P.push([new T.TorusGeometry(q, r * 0.045, 6, 26), col, [0, 0, z + s * an * 0.46]], [cil(q, 0.03, 24), 0x2e3236, [0, 0, z + s * an * 0.2], [PI2, 0, 0]]);
        P.push([new T.CylinderGeometry(r * 0.24, r * 0.3, an * 0.3, 16), col, [0, 0, z + s * an * 0.3], [s * PI2, 0, 0]]);
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * TAU;
          P.push([cil(r * 0.035, 0.05, 6), GR, [Math.cos(a) * r * 0.4, Math.sin(a) * r * 0.4, z + s * an * 0.22], [PI2, 0, 0]]);
        }
      }
    }
    return mergeParts(P);
  }
  const ruedas = (padre, L) => L.map(([x, z, r, w, doble, col = 0x4a4f54]) => {
    const e = new T.Group(), o = new T.Mesh(rueda(r, w, doble, col), VC);
    o.castShadow = true;
    e.position.set(x, r, z);
    e.add(o);
    padre.add(e);
    return { e, o, r, gira: x < 0 };
  });

  // ---- la cabina: montantes inclinados, cristales, techo con sus focos y, dentro, asiento, volante y palancas
  function cabina(c, padre, x, y, z) {
    const g = new T.Group(), P = [], S = [[-0.98, 0], [-0.98, 2.06], [0.72, 2.12], [1.12, 1.18], [1, 0]], an = 0.83;
    for (const s of [-1, 1]) {
      S.forEach((p, i) => {
        const n = S[(i + 1) % 5];
        P.push(bar([...p, s * an], [...n, s * an], i === 0 ? 0.06 : 0.045, c, 6));
      });
      P.push(bar([-0.42, 0, s * an], [-0.42, 2.08, s * an], 0.035, c, 6), caja(1.4, 0.42, 0.04, c, 0.28, 0.22, s * an), caja(0.5, 0.95, 0.04, c, -0.7, 0.5, s * an));
      P.push(caja(0.16, 0.04, 0.05, CR, -0.24, 0.95, s * (an + 0.03)), tubo([[0.95, 1.5, s * an], [1.15, 1.72, s * 1.08], [1.12, 1.66, s * 1.2]], 0.02, NG));
      P.push(caja(0.05, 0.36, 0.2, NG, 1.12, 1.45, s * 1.2), caja(0.012, 0.3, 0.16, 0x9fb6c0, 1.09, 1.45, s * 1.2));
      P.push([rb(0.12, 0.13, 0.2, 0.03), NG, [0.86, 2.22, s * 0.58]], caja(0.02, 0.1, 0.16, 0xfff6d8, 0.93, 2.22, s * 0.58));
    }
    P.push([rb(2.02, 0.12, 1.84, 0.05), c, [-0.1, 2.14, 0]], [rb(1.5, 0.06, 1.3, 0.025), NG, [-0.15, 2.21, 0]]);
    P.push(caja(2, 0.12, 1.68, 0x2b2f33, 0, 0, 0), caja(0.05, 0.9, 1.62, c, -0.98, 0.5, 0));
    for (const [a, b] of [[S[2], S[3]], [S[3], S[4]]]) P.push(bar([...a, -an], [...a, an], 0.04, c, 6), bar([...b, -an], [...b, an], 0.04, c, 6));
    P.push(bar([1.15, 1.2, 0.1], [0.9, 1.75, -0.25], 0.012, NG, 4));   // el limpiaparabrisas
    P.push([cil(0.07, 0.05, 12), NG, [-0.55, 2.27, 0.45]], [cil(0.055, 0.14, 12), 0xf0861c, [-0.55, 2.36, 0.45]]);
    P.push([rb(0.56, 0.14, 0.54, 0.05), NG, [-0.35, 0.5, 0]], [rb(0.14, 0.72, 0.52, 0.05), NG, [-0.66, 0.88, 0], [0, 0, 0.12]]);
    P.push([rb(0.1, 0.18, 0.3, 0.04), NG, [-0.73, 1.33, 0]], caja(0.4, 0.4, 0.34, 0x24272a, -0.35, 0.24, 0), [rb(0.42, 0.07, 0.1, 0.03), NG, [-0.25, 0.74, 0.34]]);
    for (let i = 0; i < 3; i++) P.push(bar([-0.12 + i * 0.05, 0.76, 0.34], [-0.1 + i * 0.05, 0.92, 0.34], 0.014, i ? 0xc2202a : GR, 5));
    P.push(bar([0.78, 0.1, 0], [0.42, 0.72, 0], 0.045, NG, 8), [new T.TorusGeometry(0.19, 0.022, 6, 22), NG, [0.4, 0.75, 0], [PI2, 0.4, 0]], [rb(0.2, 0.3, 0.5, 0.04), 0x24272a, [0.9, 0.7, 0]]);
    pon(P, g);
    const lado = new T.ShapeGeometry(new T.Shape([[-0.42, 0.42], [-0.42, 2.05], [0.7, 2.08], [1.1, 1.18], [1.03, 0.42]].map(p => new T.Vector2(...p))));
    const V = [[lado, 0xffffff, [0, 0, an]], [lado, 0xffffff, [0, 0, -an]], [new T.PlaneGeometry(1.62, 1.1), 0xffffff, [-0.98, 1.5, 0], [0, PI2, 0]]];
    for (const [a, b] of [[S[2], S[3]], [S[3], S[4]]]) {
      const l = Math.hypot(a[0] - b[0], a[1] - b[1]);
      V.push(caja(0.012, l, 1.64, 0xffffff, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0, Math.atan2(b[0] - a[0], a[1] - b[1])));
    }
    pon(V, g, CRI);
    g.position.set(x, y, z);
    padre.add(g);
    return g;
  }
  // un cilindro hidráulico entre dos puntos que se mueven: camisa de color y vástago cromado que entra y sale
  function piston(padre, r, l, c) {
    const g = new T.Group(), v = pon([[cil(r * 0.6, 1, 12), CR, [0, 0.5, 0]]], g), a = V3(), b = V3();
    pon([[cil(r, l, 14), c, [0, l / 2, 0]], [cil(r * 1.18, 0.12, 14), NG, [0, l, 0]], [cil(r * 1.2, r * 2.2, 12), NG, [0, 0, 0], [PI2, 0, 0]],
      bar([r * 1.1, 0.1, 0], [r * 1.1, l - 0.1, 0], 0.022, NG, 5)], g);
    padre.add(g);
    return (p, q) => {
      a.set(...p);
      b.set(...q).sub(a);
      g.position.copy(a);
      v.scale.y = b.length();
      g.quaternion.setFromUnitVectors(UP, b.normalize());
    };
  }
  const rayas = (P, x, y, w, h, n) => {   // franjas amarillas y negras de aviso, a lo ancho
    for (let i = 0; i < n; i++) P.push(caja(0.012, h, w / n, i % 2 ? NG : AM, x, y, -w / 2 + (i + 0.5) * w / n));
  };

  // =====================================================================================
  //  LA FRONTAL
  // =====================================================================================
  function pesada({ c, d, k = 1, t }) {
    const G = new T.Group(), B = new T.Group(), P = [], X = 2.78, D = d / k;
    B.scale.setScalar(k);
    G.add(B);
    const arriba = [[2.3, 1.05], [2.36, 1.72], [2.2, 1.98], [0.95, 2.12], [-1.2, 2.14], [-1.42, 2.44], [-3.25, 2.36], [-3.62, 2.2], [-3.78, 1.95], [-3.74, 1.25]];
    P.push([costado(0.72, -3.35, 2.2, [[-2.35, 0.76, 0.12], [1.55, 0.9, 0.12]], arriba, 2.5, 0.13), c], [rb(4.6, 0.6, 1.25, 0.08), NG, [-0.4, 0.95, 0]]);
    P.push([cil(0.16, 2.3, 10), NG, [-2.35, 0.76, 0], [PI2, 0, 0]], [cil(0.24, 2.1, 12), NG, [1.55, 0.9, 0], [PI2, 0, 0]]);
    for (const s of [-1, 1]) {
      for (const [x, r, y] of [[1.55, 1.05, 0.9], [-2.35, 0.91, 0.76]]) P.push([new T.TorusGeometry(r, 0.06, 6, 18, Math.PI), c, [x, y, s * 1.25]]);
      // el estribo, los peldaños y el pasamanos
      P.push(caja(2.05, 0.06, 0.34, GR, -0.5, 0.62, s * 1.34), caja(2.05, 0.12, 0.03, GR, -0.5, 0.6, s * 1.5));
      P.push(caja(0.8, 0.05, 0.2, GR, -0.1, 1.12, s * 1.33), caja(0.8, 0.05, 0.16, GR, -0.1, 1.6, s * 1.31));
      for (const x of [-0.75, 0.42]) {
        P.push(tubo([[x, 1.7, s * 1.27], [x, 2.55, s * 1.27], [x + 0.12, 2.7, s * 1.27], [x + 0.43, 2.7, s * 1.27], [x + 0.55, 2.55, s * 1.27], [x + 0.55, 1.9, s * 1.27]], 0.028, 0xeceeec));
      }
      // las rejillas del motor, la franja negra y las juntas de las tapas
      for (let i = 0; i < 6; i++) P.push(caja(0.4, 0.035, 0.02, NG, -2.95 + i * 0.03, 1.8 + i * 0.075, s * 1.253, 0.04));
      P.push(caja(0.9, 0.12, 0.02, NG, -1.9, 2.16, s * 1.253, 0.02), caja(0.35, 0.12, 0.02, NG, -2.25, 2.03, s * 1.253, 0.9));
      P.push(caja(0.018, 1.1, 0.02, 0x5a5f64, -1.3, 1.5, s * 1.254));
      P.push([rb(0.08, 0.2, 0.34, 0.03), 0xc2202a, [-3.82, 1.95, s * 0.92]], [rb(0.08, 0.1, 0.34, 0.03), 0xf0861c, [-3.83, 1.78, s * 0.92]]);
      P.push(bar([2.1, 1.9, s * 1.1], [2.1, 2.45, s * 1.1], 0.03, NG, 6), [rb(0.14, 0.24, 0.3, 0.05), NG, [2.14, 2.5, s * 1.1]], caja(0.02, 0.18, 0.24, 0xfff6d8, 2.215, 2.5, s * 1.1));
    }
    rayas(P, -3.845, 1.48, 1.7, 0.2, 10);
    for (let i = 0; i < 8; i++) P.push(caja(0.06, 0.03, 1.2, NG, -3.1 + i * 0.14, 2.45 + i * 0.006, 0));
    // el escape con su codo y el filtro del aire
    P.push([cil(0.075, 0.9, 12), CR, [-1.62, 2.85, 0.78]], [cil(0.12, 0.45, 12), GR, [-1.62, 2.75, 0.78]], tubo([[-1.62, 3.28, 0.78], [-1.65, 3.44, 0.78], [-1.84, 3.52, 0.78]], 0.075, CR));
    P.push([cil(0.19, 0.5, 14), NG, [-1.66, 2.66, -0.72]], [new T.CylinderGeometry(0.13, 0.24, 0.12, 14), NG, [-1.66, 2.95, -0.72]]);
    // el mástil: dos perfiles en U, sus travesaños, los cilindros de subir y los de inclinar
    const U = (z, w, y0, y1, x, q, col) => [caja(q, y1 - y0, 0.05, col, x, (y0 + y1) / 2, z),
      ...[-1, 1].map(s => caja(0.05, y1 - y0, w, col, x + s * (q / 2 - 0.025), (y0 + y1) / 2, z - Math.sign(z) * w / 2))];
    for (const s of [-1, 1]) {
      P.push(...U(s * 0.8, 0.17, 0.32, 5.35, X, 0.3, OS), [cil(0.085, 2.9, 12), OS, [X - 0.06, 1.95, s * 0.42]], [cil(0.05, 2.3, 10), CR, [X - 0.06, 4.35, s * 0.42]]);
      P.push([cil(0.1, 0.1, 12), NG, [X - 0.06, 3.4, s * 0.42]], bar([1.25, 1.95, s * 0.62], [2.05, 2.65, s * 0.68], 0.12, c, 12), bar([2.05, 2.65, s * 0.68], [X - 0.1, 3.3, s * 0.72], 0.065, CR, 10));
      P.push([cil(0.13, 0.16, 10), NG, [X - 0.12, 3.32, s * 0.74], [PI2, 0, 0]], [rb(0.42, 0.5, 0.12, 0.03), OS, [X - 0.12, 0.85, s * 0.84]]);
    }
    P.push([poli([[X - 0.2, 5.12], [X + 0.2, 5.02], [X + 0.2, 5.42], [X - 0.2, 5.52]], 1.86, 0.02), OS]);
    for (const [y, h] of [[2.9, 0.3], [0.55, 0.3], [4.2, 0.2]]) P.push(caja(0.12, h, 1.6, OS, X - 0.13, y, 0));
    pon(P, B);
    const cab = cabina(OS, B, -0.28, 2.16, 0), rs = ruedas(B, [[1.55, 0.98, 0.9, 0.6], [1.55, -0.98, 0.9, 0.6], [-2.35, 0.94, 0.76, 0.5], [-2.35, -0.94, 0.76, 0.5]]);
    // la parte que sube: el mástil de dentro con las poleas y las cadenas
    const movil = new T.Group(), un = new T.Group(), M = [], N = [];
    for (const s of [-1, 1]) {
      M.push(...U(s * 0.6, 0.14, 0.5, 5.2, X + 0.02, 0.24, AC), [cil(0.13, 0.09, 16), 0x8d7f52, [X + 0.05, 5, s * 0.27], [PI2, 0, 0]]);
      for (let i = 0; i < 26; i++) M.push(caja(i % 2 ? 0.05 : 0.035, 0.15, i % 2 ? 0.035 : 0.06, i % 2 ? 0x57504a : 0x3a3632, X + 0.19, 1.25 + i * 0.145, s * 0.27));
      M.push(tubo([[X + 0.12, 1.4, s * 0.42], [X + 0.14, 3.4, s * 0.43], [X + 0.05, 5, s * 0.42]], 0.026, NG));
    }
    M.push(caja(0.18, 0.2, 1.2, AC, X + 0.02, 5.1, 0), caja(0.12, 0.2, 1.2, AC, X - 0.02, 2.5, 0));
    pon(M, movil);
    // el carro
    for (const y of [0.55, 1.62]) N.push([rb(0.13, 0.22, 2.05, 0.03), OS, [X + 0.32, y, 0]]);
    for (const s of [-1, 1]) {
      N.push(caja(0.2, 1.4, 0.1, OS, X + 0.24, 1.1, s * 0.5));
      for (const y of [0.65, 1.55]) N.push([cil(0.09, 0.2, 12), GR, [X + 0.18, y, s * 0.56], [PI2, 0, 0]]);
    }
    if (t === 2) {   // las uñas en L, afiladas en la punta, y la reja que aguanta la carga
      const f = X + 0.4, fin = D + 0.62 / k;
      const L = [[f, 0.04], [fin - 0.5, 0.04], [fin, 0.06], [fin, 0.09], [fin - 0.7, 0.13], [f + 0.13, 0.15], [f + 0.13, 1.78], [f, 1.78]];
      for (const s of [-1, 1]) N.push([poli(L, 0.24, 0.012), 0x565c62, [0, 0, s * 0.4]]);
      for (const y of [1.82, 2.75]) N.push(caja(0.06, 0.07, 1.8, OS, X + 0.34, y, 0));
      for (let i = 0; i < 8; i++) N.push(caja(0.045, 0.95, 0.045, OS, X + 0.34, 2.28, -0.875 + i * 0.25));
    } else {   // el espolón: la placa, las dos garras con sus cilindros y la barra que entra por la bobina
      N.push([poli([[X + 0.36, 0.42], [X + 0.72, 0.3], [X + 0.78, 0.5], [X + 0.74, 1.4], [X + 0.6, 1.62], [X + 0.36, 1.62]], 1.1, 0.05), OS]);
      for (const s of [-1, 1]) {
        N.push([poli([[X + 0.32, 0.5], [X + 0.6, 0.55], [X + 0.62, 1.75], [X + 0.5, 1.95], [X + 0.32, 1.95]], 0.2, 0.03), AC, [0, 0, s * 0.78]]);
        N.push([cil(0.075, 0.8, 12), NG, [X + 0.52, 1.82, s * 0.55], [PI2, 0, 0]]);
        N.push([cil(0.11, 0.26, 12), GR, [X + 0.5, 1.75, s * 0.78], [PI2, 0, 0]], [cil(0.11, 0.26, 12), GR, [X + 0.46, 0.68, s * 0.78], [PI2, 0, 0]]);
      }
      const a = X + 0.7, b = D + 1.05;
      N.push([cil(0.235, b - a, 22), 0x323b4a, [(a + b) / 2, 0.97, 0], [0, 0, PI2]], [cil(0.33, 0.1, 22), OS, [a + 0.08, 0.97, 0], [0, 0, PI2]]);
      N.push([new T.CylinderGeometry(0.17, 0.235, 0.2, 22), 0x4c586a, [b + 0.1, 0.97, 0], [0, 0, -PI2]], [new T.TorusGeometry(0.238, 0.012, 5, 22), 0x596476, [b - 0.05, 0.97, 0], [0, PI2, 0]]);
    }
    pon(N, un);
    B.add(movil, un);
    return { G, cab, rs, alza(y) {
      un.position.y = y / k;
      movil.position.y = Math.max(0, (y / k) * 0.55);
    } };
  }

  // =====================================================================================
  //  LA DEL BRAZO
  // =====================================================================================
  function gancho() {   // el gancho en C: la barra de abajo entra por el agujero de la bobina y arriba cuelga del brazo
    const o = new T.Group(), H = 0x3a332c;
    const perfil = [[0.7, 0.82], [0.7, 1.12], [-0.85, 1.14], [-1.08, 1.4], [-1.08, 2.4], [-0.8, 2.82], [0.4, 2.82], [0.4, 3.24], [-1, 3.24], [-1.5, 2.62], [-1.5, 1.2], [-1.12, 0.8]];
    pon([[poli(perfil, 0.4, 0.04), H], [poli([[-1.34, 1.5], [-1.24, 1.5], [-1.24, 2.3], [-1.34, 2.3]], 0.46, 0.01), 0x51483d], [cil(0.09, 0.5, 12), GR, [0, 3.05, 0], [PI2, 0, 0]],
      bar([0, 3.1, 0], [0, 3.62, 0], 0.15, NG, 10)], o);
    return o;
  }
  function brazo({ c, d, br = c, gan, num }) {
    const G = new T.Group(), P = [], Z = -0.75;
    // el contrapeso con las ruedas de atrás, el costado con el depósito y el morro estrecho entre las ruedas dobles
    P.push([costado(0.78, -4.05, -1.3, [[-2.6, 0.8, 0.13]], [[-1.2, 0.9], [-1.2, 2.06], [-2.35, 2.12], [-2.5, 2.72], [-4.2, 2.72], [-4.42, 2.5], [-4.42, 1.3]], 2.6, 0.14), c]);
    P.push([poli([[-1.3, 0.72], [1.35, 0.72], [1.6, 1.1], [1.6, 1.95], [1.4, 2.1], [-1.3, 2.1]], 2.7, 0.08), c]);
    P.push([poli([[1.4, 0.95], [3.5, 1.0], [3.86, 1.3], [3.86, 1.95], [3.6, 2.12], [1.4, 2.12]], 1.45, 0.08), c]);
    P.push([rb(6.6, 0.5, 1.2, 0.06), NG, [-0.4, 1, 0]], [cil(0.3, 3.1, 14), NG, [2.7, 0.95, 0], [PI2, 0, 0]], [cil(0.2, 2.5, 12), NG, [-2.6, 0.8, 0], [PI2, 0, 0]]);
    P.push(caja(2.6, 0.03, 2.5, 0x4c5257, 0.15, 2.17, 0));
    for (const s of [-1, 1]) {
      // la escala, las barandillas negras y las rejillas
      for (const y of [0.42, 0.78, 1.16, 1.54]) P.push(caja(0.62, 0.05, 0.22, GR, 0.95, y, s * 1.46));
      for (const x of [0.62, 1.28]) P.push(bar([x, 0.35, s * 1.52], [x, 2.05, s * 1.44], 0.03, NG, 6));
      P.push(tubo([[0.45, 2.1, s * 1.3], [0.45, 2.85, s * 1.3], [0.3, 3, s * 1.3], [-0.9, 3, s * 1.3], [-1.05, 2.85, s * 1.3], [-1.05, 2.1, s * 1.3]], 0.03, NG));
      P.push(bar([-1.05, 2.55, s * 1.3], [0.45, 2.55, s * 1.3], 0.024, NG, 6));
      for (let i = 0; i < 7; i++) P.push(caja(0.95, 0.035, 0.02, NG, -3.6, 1.98 + i * 0.09, s * 1.305));
      P.push(caja(1.1, 0.02, 0.02, 0x5a5f64, -0.6, 1.95, s * 1.354), caja(0.5, 0.3, 0.02, NG, -0.95, 1, s * 1.352));
      P.push([rb(0.08, 0.22, 0.34, 0.03), 0xc2202a, [-4.5, 2.42, s * 0.95]], [rb(0.08, 0.1, 0.34, 0.03), 0xf0861c, [-4.51, 2.22, s * 0.95]], [rb(0.12, 0.24, 0.3, 0.04), 0xfff6d8, [3.9, 1.68, s * 0.45]]);
      P.push([new T.TorusGeometry(0.96, 0.05, 6, 16, Math.PI), c, [-2.6, 0.8, s * 1.3]]);
      // las chapas que aguantan el brazo por detrás
      P.push([poli([[-4.15, 2.6], [-2.2, 2.6], [-2.95, 4.28], [-3.65, 4.36]], 0.12, 0.02), br, [0, 0, Z + s * 0.56]], [cil(0.2, 0.12, 14), NG, [-3.4, 4, Z + s * 0.66], [PI2, 0, 0]]);
    }
    P.push([cil(0.14, 1.36, 14), GR, [-3.4, 4, Z], [PI2, 0, 0]]);
    rayas(P, -4.51, 1.75, 2, 0.24, 12);
    P.push([cil(0.09, 1.1, 12), CR, [-2.85, 3.2, 0.95]], [cil(0.14, 0.5, 12), GR, [-2.85, 3.05, 0.95]], tubo([[-2.85, 3.72, 0.95], [-2.88, 3.86, 0.95], [-3.08, 3.93, 0.95]], 0.09, CR));
    P.push([cil(0.2, 0.6, 14), NG, [-3.4, 2.95, 0.6]]);
    pon(P, G);
    if (num) {   // su número, pintado en los costados
      const mt = MAT(0xffffff, 0.7, 0, { transparent: true, map: canvasTex(64, 64, (x, w, h) => {
        x.clearRect(0, 0, w, h);
        x.fillStyle = '#f2f2ee';
        x.font = 'bold 50px Arial';
        x.textAlign = 'center';
        x.fillText(num, w / 2, h * 0.76);
      }) });
      for (const s of [-1, 1]) {
        const o = new T.Mesh(new T.PlaneGeometry(0.8, 0.8), mt);
        o.position.set(0.05, 1.4, s * 1.36);
        if (s < 0) o.rotation.y = Math.PI;
        G.add(o);
      }
    }
    const cab = cabina(c, G, -0.3, 2.18, 0.55), rs = ruedas(G, [[2.7, 1.42, 0.95, 1.2, true], [2.7, -1.42, 0.95, 1.2, true], [-2.6, 1.0, 0.8, 0.58], [-2.6, -1.0, 0.8, 0.58]]);
    // el brazo: el tramo gordo con sus refuerzos, y el que sale de dentro
    const bm = new T.Group(), pun = new T.Group(), E = [], F = [];
    E.push([poli([[-0.35, -0.28], [0.6, -0.5], [7.2, -0.42], [7.2, 0.42], [0.8, 0.5], [-0.3, 0.3]], 0.86, 0.04), br], [rb(0.34, 1.02, 1.02, 0.04), br, [7.05, 0, 0]], [rb(0.5, 0.36, 1.06, 0.04), br, [4.6, -0.42, 0]]);
    for (const s of [-1, 1]) {
      for (const x of [2.4, 5.6]) E.push([rb(0.12, 0.96, 0.05, 0.02), br, [x, 0, s * 0.44]]);
      E.push(tubo([[-0.2, 0.36, s * 0.3], [2, 0.56, s * 0.3], [6.8, 0.5, s * 0.3]], 0.03, NG), [cil(0.13, 0.2, 12), NG, [4.6, -0.48, s * 0.54], [PI2, 0, 0]]);
    }
    pon(E, bm);
    F.push([rb(5.6, 0.6, 0.6, 0.03), OS, [-2.8, 0, 0]], [rb(0.5, 0.78, 0.72, 0.05), br, [-0.1, 0, 0]], [cil(0.17, 0.95, 14), GR, [0, 0, 0], [PI2, 0, 0]], bar([-4.5, 0.36, 0], [-0.5, 0.36, 0], 0.04, NG, 6));
    pon(F, pun);
    bm.add(pun);
    bm.position.set(-3.4, 4, Z);
    G.add(bm);
    const pis = [-0.56, 0.56].map(q => [q, piston(G, 0.15, 1.9, OS)]), mk = gan ? gancho() : GRUMOD.marco(), up = gan ? 2.4 : 0, cz = new T.Group(), zb = Z * 0.6;
    mk.rotation.y = gan ? 0 : PI2;
    // la cabeza que cuelga del brazo: los dos brazos, el giratorio y los manguitos
    pon([[rb(0.5, 1.0, 0.16, 0.04), br, [0, 1.5, zb - 0.42]], [rb(0.5, 1.0, 0.16, 0.04), br, [0, 1.5, zb + 0.42]], [rb(0.9, 0.34, 1.7, 0.05), br, [0, 1.1, 0]],
      [cil(0.52, 0.3, 24), NG, [0, 0.86, 0]], [cil(0.42, 0.16, 24), GR, [0, 0.68, 0]],
      ...[-0.25, 0.25].map(x => tubo([[x, 1.9, zb], [x - 0.75, 1.75, zb], [x - 0.8, 1.15, zb * 0.5], [x - 0.3, 0.8, 0]], 0.035, NG))], cz);
    G.add(mk, cz);
    return { G, cab, rs, alza(y) {   // y: a qué altura va el marco, encima del contenedor
      const dx = d + 3.4, dy = y + 1.7 + up - 4, L = Math.hypot(dx, dy), k = Math.atan2(dy, dx), C = Math.cos(k), N = Math.sin(k);
      bm.rotation.z = k;
      pun.position.x = L;
      for (const [q, f] of pis) f([1.75, 2.05, Z + q], [-3.4 + 4.6 * C + 0.48 * N, 4 + 4.6 * N - 0.48 * C, Z + q]);
      mk.position.set(d, y, 0);
      cz.position.set(d, y + up, Z * 0.4);
    } };
  }
  return { pesada, brazo, cabina, rueda };
})();
