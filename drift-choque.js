'use strict';
// =====================================================================================
//  EL CHOQUE CON EL RIVAL DEL DRIFT: dos coches que pesan lo mismo. Se tocan por la carrocería (dos rectángulos girados), y según a cuánto y por dónde
//  se den, cada uno se lleva su parte del empujón y del giro. Al rival lo descoloca unos palmos y él solo, con su muelle, vuelve a su trazada.
//    golpea(b, …): lo llama rivales.js con el sitio que le toca al rival; devuelve el sitio donde está de verdad: [x, z, rumbo]
//    b.g: lo que lleva movido: ox, oz (metros), vx, vz (m/s), a (rumbo) y w (lo que gira)
// =====================================================================================
const CHOQUE = (() => {
  const L = 2.12, A = 0.88, I = 1.8, REBOTE = 0.22, ROCE = 0.3, S = { n: 0, t: -9, f: 0 };
  const ejes = h => [[Math.cos(h), Math.sin(h)], [-Math.sin(h), Math.cos(h)]];
  const esquinas = (x, z, [f, r]) => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => [x + f[0] * L * a + r[0] * A * b, z + f[1] * L * a + r[1] * A * b]);
  // ¿se tocan? la salida más corta: { n: [x, z] del primero al segundo, p: cuánto se meten, c: el punto de contacto }
  function toca(x1, z1, h1, x2, z2, h2) {
    const dx = x2 - x1, dz = z2 - z1;
    if (Math.hypot(dx, dz) > 2 * Math.hypot(L, A)) return null;
    const E1 = ejes(h1), E2 = ejes(h2);
    let p = 1e9, n = null;
    for (const e of [...E1, ...E2]) {
      const medio = E => L * Math.abs(E[0][0] * e[0] + E[0][1] * e[1]) + A * Math.abs(E[1][0] * e[0] + E[1][1] * e[1]), d = dx * e[0] + dz * e[1], q = medio(E1) + medio(E2) - Math.abs(d);
      if (q <= 0) return null;
      if (q < p) [p, n] = [q, d < 0 ? [-e[0], -e[1]] : [e[0], e[1]]];
    }
    const C = [], mete = (P, x, z, E) => {
      for (const [a, b] of P) if (Math.abs((a - x) * E[0][0] + (b - z) * E[0][1]) < L + 0.05 && Math.abs((a - x) * E[1][0] + (b - z) * E[1][1]) < A + 0.05) C.push([a, b]);
    };
    mete(esquinas(x1, z1, E1), x2, z2, E2);
    mete(esquinas(x2, z2, E2), x1, z1, E1);
    const c = C.length ? [C.reduce((s, q) => s + q[0], 0) / C.length, C.reduce((s, q) => s + q[1], 0) / C.length] : [(x1 + x2) / 2, (z1 + z2) / 2];
    return { n, p, c };
  }
  // va: rumbo de su trazada · v: a cuánto va · d: lo que está a un lado · W: media pista · yo: tu coche, si está a su altura
  function golpea(b, x, z, h, va, v, d, W, yo, dt, alDar) {
    const g = b.g ||= { ox: 0, oz: 0, vx: 0, vz: 0, a: 0, w: 0 }, c = Math.cos(va), s = Math.sin(va);
    if (dt <= 0) {
      Object.assign(g, { ox: 0, oz: 0, vx: 0, vz: 0, a: 0, w: 0 });
      return [x, z, h];
    }
    // el muelle que lo devuelve a su sitio: tarda un par de segundos, como quien corrige el volante
    g.vx += (-2 * g.ox - 2.3 * g.vx) * dt;
    g.vz += (-2 * g.oz - 2.3 * g.vz) * dt;
    g.w += (-11 * g.a - 4.6 * g.w) * dt;
    g.ox += g.vx * dt;
    g.oz += g.vz * dt;
    g.a = clamp(g.a + g.w * dt, -0.8, 0.8);
    if (yo) {
      const X = x + g.ox, Z = z + g.oz, t = toca(yo.x, yo.z, yo.h, X, Z, h + g.a);
      if (t) {
        const { n, p } = t, r1 = [t.c[0] - yo.x, t.c[1] - yo.z], r2 = [t.c[0] - X, t.c[1] - Z];
        let ux = Math.cos(yo.vh) * yo.v, uz = Math.sin(yo.vh) * yo.v, w1 = yo.dw || 0;
        const rx = c * v + g.vx - g.w * r2[1] - ux + w1 * r1[1], rz = s * v + g.vz + g.w * r2[0] - uz - w1 * r1[0], vn = rx * n[0] + rz * n[1];
        if (vn < 0) {
          const c1 = r1[0] * n[1] - r1[1] * n[0], c2 = r2[0] * n[1] - r2[1] * n[0], j = -(1 + REBOTE) * vn / (2 + (c1 * c1 + c2 * c2) / I);
          const tx = rx - vn * n[0], tz = rz - vn * n[1], q = Math.hypot(tx, tz) || 1, f = Math.min(ROCE * j, q * 0.25), jx = n[0] * j - tx / q * f, jz = n[1] * j - tz / q * f;
          ux -= jx;
          uz -= jz;
          g.vx += jx;
          g.vz += jz;
          w1 = clamp(w1 - clamp((r1[0] * jz - r1[1] * jx) / I, -1.1, 1.1), -4, 4);
          g.w += clamp((r2[0] * jz - r2[1] * jx) / I, -2.4, 2.4);
          const V = Math.hypot(ux, uz), atras = ux * Math.cos(yo.h) + uz * Math.sin(yo.h) < 0;
          Object.assign(yo, { v: atras ? -V : V, vh: V < 0.02 ? yo.h : atras ? Math.atan2(-uz, -ux) : Math.atan2(uz, ux), dw: w1 });
          Object.assign(S, { n: S.n + 1, f: j });
          alDar(j, t.c);
        }
        // y nadie se queda metido dentro del otro: la mitad cada uno, salvo que detrás tengas un muro
        const m = p * 0.5, nx = yo.x - n[0] * m, nz = yo.z - n[1] * m, libre = carHit(nx, nz, yo.h) === 0;
        if (libre) [yo.x, yo.z] = [nx, nz];
        g.ox += n[0] * (libre ? m : p);
        g.oz += n[1] * (libre ? m : p);
      }
    }
    // que no lo saques de la pista ni lo dejes atrás
    let a = g.ox * c + g.oz * s, l = -g.ox * s + g.oz * c;
    const l1 = clamp(l, -W + 0.4 - d, W - 0.4 - d), a1 = clamp(a, -4, 4);
    if (l1 !== l || a1 !== a) {
      const vl = -g.vx * s + g.vz * c, vv = g.vx * c + g.vz * s, l2 = l1 !== l ? -0.2 * vl : vl, a2 = a1 !== a ? 0 : vv;
      [a, l] = [a1, l1];
      Object.assign(g, { ox: a * c - l * s, oz: a * s + l * c, vx: a2 * c - l2 * s, vz: a2 * s + l2 * c });
    }
    return [x + g.ox, z + g.oz, h + g.a];
  }
  return { toca, golpea, S };
})();
