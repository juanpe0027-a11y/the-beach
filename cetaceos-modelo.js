'use strict';
// =====================================================================================
//  LOS DELFINES Y EL RORCUAL COMÚN, el dibujo. El cuerpo es una sola piel redonda, con las aletas en hoja (gordas delante y finas detrás) y el color por
//  zonas: el delfín, lomo oscuro, costado gris y panza clara; el rorcual, pizarra por arriba, blanco por abajo, con los surcos de la garganta, la
//  mandíbula derecha blanca y la aleta pequeña muy atrás, como los de verdad. Miran a +Z y miden unos 2,4 (el rorcual se dibuja ocho veces mayor).
//  Se usan en la superficie (cetaceos.js) y buceando (fondo.js): los dos ponen su propia manera de mover la cola.
// =====================================================================================
const CETAMOD = (() => {
  const Q = (a, b) => (IS_MOBILE ? b : a), { cuerpo, piel, curva } = FORMAS, LADOS = [-1, 1];
  const C0 = new T.Color(), C1 = new T.Color(), mez = (a, b, k) => C0.set(a).lerp(C1.set(b), clamp(k, 0, 1));
  // une las piezas: [geometría, color(x, y, z, nx, ny, nz)]
  function junta(L) {
    const p = [], n = [], c = [], I = [];
    for (const [g, col] of L) {
      const b = p.length / 3, P = g.attributes.position, N = g.attributes.normal;
      for (let i = 0; i < P.count; i++) {
        const v = [P.getX(i), P.getY(i), P.getZ(i)], w = [N.getX(i), N.getY(i), N.getZ(i)], k = typeof col === 'function' ? col(...v, ...w) : C0.set(col);
        p.push(...v); n.push(...w); c.push(k.r, k.g, k.b);
      }
      for (let i = 0; i < g.index.count; i++) I.push(b + g.index.getX(i));
    }
    const G = new T.BufferGeometry();
    G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
      G.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    G.setIndex(I); G.rotateY(-Math.PI / 2);
    return G;
  }
  // una aleta: A, el borde de delante y B, el de detrás, de la raíz a la punta; e, lo gorda que es; N, hacia dónde engorda
  function aleta(A, B, e, N, I = Q(12, 8), J = Q(14, 8)) {
    const a = new T.CatmullRomCurve3(A.map(q => V3(...q))), b = new T.CatmullRomCurve3(B.map(q => V3(...q))), p = V3(), q = V3();
    return piel(I, J, (u, v) => {
      a.getPoint(u, p); b.getPoint(u, q);
      const s = (1 - Math.cos(v * TAU)) / 2, g = Math.sin(v * TAU) * e * (1 - 0.85 * u) * Math.pow(1 - s, 0.5);
      return [lerp(p.x, q.x, s) + N[0] * g, lerp(p.y, q.y, s) + N[1] * g, lerp(p.z, q.z, s) + N[2] * g];
    });
  }
  const cola = (x, l, w, e) => LADOS.map(s => aleta([[x + 0.1, 0, 0], [x - 0.02 * l, 0, s * w * 0.4], [x - 0.42 * l, 0, s * w * 0.8], [x - 0.8 * l,
    0.004, s * w]],
    [[x - 0.42 * l, 0, 0], [x - 0.5 * l, 0, s * w * 0.35], [x - 0.68 * l, 0, s * w * 0.75], [x - 0.86 * l, 0.004, s * w]], e, [0, 1, 0]));

  function delfin() {
    const F = [[-1.17, 0, 0.004, 0.012, 0.012], [-1.1, 0, 0.018, 0.034, 0.034], [-0.92, 0, 0.042, 0.075, 0.07], [-0.68, 0.005, 0.092, 0.118, 0.108],
      [-0.35, 0.01, 0.158, 0.17, 0.163], [0, 0, 0.2, 0.202, 0.205],
      [0.3, -0.005, 0.202, 0.205, 0.212], [0.58, -0.015, 0.17, 0.176, 0.178], [0.78, -0.03, 0.118, 0.14, 0.112], [0.875, -0.05, 0.078, 0.104, 0.062],
        [0.93, -0.062, 0.062, 0.062, 0.052], [1.02, -0.072, 0.047, 0.037, 0.04], [1.08, -0.074, 0.032, 0.026, 0.028], [1.105, -0.075, 0.005, 0.006, 0.006]];
    const G = cuerpo(F, Q(54, 34), Q(34, 22)), ce = curva(F.map(f => [f[0], f[1]])), al = curva(F.map(f => [f[0], f[3]])), LO = 0x2f3b45,
      CO = 0x788790, PA = 0xe6e9ea;
    const col = (x, y, z) => {
      const h = (y - ce(x)) / Math.max(0.01, al(x)), on = 0.16 * Math.sin(x * 2.6 + 0.9);   // la capa del lomo baja en curva por debajo de la aleta
      let c = h > 0.32 - on ? mez(CO, LO, (h - 0.32 + on) / 0.22) : mez(PA, CO, (h + 0.5 - on * 0.6) / 0.3);
      if (x > 0.86 && Math.abs(y + 0.07 - 0.004) < 0.007) c = C0.set(0x20262b);   // la boca
      if (Math.hypot(x - 0.79, (y - 0.0) * 1.3) < 0.036) c = mez(0x2a333b, CO, 0.15);   // la sombra del ojo
      return c;
    };
    const L = [[G, col], [aleta([[0.16, 0.18, 0], [0.02, 0.3, 0], [-0.14, 0.41, 0], [-0.3, 0.455, 0]], [[-0.26, 0.17, 0], [-0.22, 0.24, 0], [-0.23,
      0.33, 0], [-0.315, 0.45, 0]], 0.028, [0, 0, 1]), 0x2c3740]];
    for (const s of LADOS) {
      L.push([aleta([[0.55, -0.1, s * 0.13], [0.46, -0.17, s * 0.24], [0.31, -0.23, s * 0.34], [0.14, -0.26, s * 0.39]], [[0.32, -0.12, s * 0.13],
        [0.28, -0.18, s * 0.21], [0.2, -0.23, s * 0.3], [0.12, -0.262, s * 0.385]], 0.022, [0, 0.85, s * 0.5]), 0x38444d]);
      const ojo = new T.SphereGeometry(0.014, 10, 8); ojo.translate(0.79, 0.0, s * 0.108); L.push([ojo, 0x07090a]);
    }
    for (const g of cola(-1.02, 0.42, 0.33, 0.016)) L.push([g, 0x2f3a43]);
    return junta(L);
  }

  function rorcual() {
    const F = [[-1.17, 0, 0.003, 0.008, 0.008], [-1.08, 0, 0.012, 0.03, 0.028], [-0.9, 0, 0.026, 0.058, 0.05], [-0.65, 0, 0.056, 0.088, 0.072],
      [-0.35, 0, 0.098, 0.108, 0.1], [0, 0, 0.13, 0.12, 0.128], [0.32, 0, 0.138, 0.118, 0.148], [0.6, 0, 0.128, 0.1, 0.15],
      [0.82, -0.004, 0.106, 0.08, 0.13], [1, -0.012, 0.074, 0.054, 0.092], [1.12, -0.022, 0.04, 0.028, 0.046], [1.18, -0.028, 0.016, 0.011, 0.015],
        [1.195, -0.029, 0.003, 0.003, 0.003]];
    const G = cuerpo(F, Q(96, 54), Q(72, 44)), P = G.attributes.position, ce = curva(F.map(f => [f[0], f[1]])), an = curva(F.map(f => [f[0], f[2]]));
    const surco = (x, y, z) => { const a = Math.atan2(z / Math.max(0.01, an(x)), -(y - ce(x)) / 0.12);
      return Math.abs(a) < 1.28 ? Math.sin(a * 23) * smooth(-0.12, 0.06, x) * smooth(1.2, 1.0, x) : null; };
    for (let i = 0; i < P.count; i++) {   // los surcos, también hundidos, y la quilla del lomo
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), s = y < ce(x) ? surco(x, y, z) : null, k = s === null ? 1 : 1 + 0.013 * s;
      P.setXYZ(i, x, ce(x) + (y - ce(x)) * k + (y > ce(x) && x < -0.45 ? 0.012 * Math.exp(-((z / 0.012) ** 2)) * smooth(-1.1, -0.8, x) : 0), z * k);
    }
    G.computeVertexNormals();
    const LO = 0x474d52, CO = 0x6b7276, PA = 0xe9ebe8;
    const col = (x, y, z) => {
      const h = (y - ce(x)) / 0.12, s = surco(x, y, z), m = 0.05 * Math.sin(x * 31 + z * 40) * Math.sin(x * 17 - z * 55),
        ch = 0.35 * Math.exp(-(((x - 0.62 + Math.abs(z) * 1.6) / 0.05) ** 2));   // las manchas, y el galón claro de detrás de la cabeza
      if (h > -0.1) return mez(CO, LO, (h + 0.1) / 0.35 + m).lerp(C1.set(0xaeb4b4), ch);
      const der = z > 0 && x > 0.62;   // solo la mandíbula derecha es blanca por fuera
      const c = mez(PA, der ? 0xdfe2df : CO, (h + (der ? 0.1 : 0.55)) / 0.4);
      return s !== null && s < -0.25 ? c.multiplyScalar(0.62) : c;
    };
    const L = [[G, col], [aleta([[-0.55, 0.085, 0], [-0.62, 0.115, 0], [-0.69, 0.142, 0], [-0.755, 0.155, 0]], [[-0.74, 0.07, 0], [-0.73, 0.095, 0],
      [-0.735, 0.125, 0], [-0.762, 0.152, 0]], 0.012, [0, 0, 1]), 0x3f454a]];
    for (const s of LADOS) {
      L.push([aleta([[0.56, -0.07, s * 0.12], [0.48, -0.1, s * 0.17], [0.38, -0.125, s * 0.205], [0.28, -0.14, s * 0.225]], [[0.46, -0.08, s * 0.12],
        [0.41, -0.105, s * 0.155], [0.34, -0.127, s * 0.19], [0.272, -0.141, s * 0.222]], 0.012, [0, 0.8, s * 0.6]),
        (x, y, z, a, b) => mez(b * 1 < 0 ? 0xd5d8d6 : 0x4d5358, 0x4d5358, 0)]);
      const ojo = new T.SphereGeometry(0.0055, 8, 6); ojo.translate(0.79, -0.028, s * 0.107); L.push([ojo, 0x08090a]);
    }
    const res = new T.SphereGeometry(1, 16, 10); res.scale(0.07, 0.016, 0.022); res.translate(0.8, 0.078, 0); L.push([res, 0x40464b]);
      // el morrillo del soplo
    for (const g of cola(-1.06, 0.3, 0.3, 0.012)) L.push([g, (x, y, z, a, b) => C0.set(b < 0 ? 0xc9cdcc : 0x43494e)]);
    return junta(L);
  }
  const G = {};
  return { delfin: () => G.d ||= delfin(), rorcual: () => G.r ||= rorcual() };
})();
