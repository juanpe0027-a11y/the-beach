'use strict';
// =====================================================================================
//  LAS HERRAMIENTAS DE HACER CURVAS, para que los modelos no salgan a base de cajas: una curva que pasa por unos puntos, una superficie, un cuerpo
//  redondeado y un tubo que engorda. Las usan las minimotos (minimotos-modelo.js) y el tren (tren-modelo.js). Dan geometrías para mergeParts.
// =====================================================================================
const FORMAS = (() => {
  const Q = (a, b) => (IS_MOBILE ? b : a);   // en el móvil, menos trozos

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
  return { curva, piel, cuerpo, tubo };
})();
