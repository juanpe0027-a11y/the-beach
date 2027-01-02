'use strict';
// =====================================================================================
//  EL SUELO Y LAS TAPIAS DE LAS FINCAS, en Canet y en el Puerto. Antes, dentro de las parcelas se veía la foto aérea estirada y parecían descampados:
//  aquí se dice dónde hay césped y dónde baldosa, y tierra.js lo pinta con su dibujo y con el color que tiene en la foto.
//  También las tapias que faltaban en la acera y las medianas de las avenidas, con sus árboles recortados.
//
//  FINCAS_D.suelo son tramos seguidos de metros del mismo suelo: dos bits dicen cuál (0 como estaba, 1 césped, 2 baldosa) y seis, cuántos hay menos uno;
//  61, 62 y 63 avisan de que la cuenta sigue en uno, dos o tres bytes más. FINCAS_D.tapias va como las de urbe.js: x, z, x, z (en decímetros) y clase.
// =====================================================================================
const FINCAS = (() => {
  const { x: X0, z: Z0, w: W, h: H } = FINCAS_D;
  const bytes = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); return a; };
  const suelo = new Uint8Array(W * H).fill(128);
  {
    const B = bytes(FINCAS_D.suelo), TONO = [128, 0, 255];   // en medio, nada: así el borde entre dos suelos sale limpio al suavizarlo
    for (let i = 0, k = 0; i < B.length;) {
      const q = B[i] >> 6; let n = B[i++] & 63;
      if (n === 61) n = 61 + B[i++];
      else if (n === 62) { n = B[i] | B[i + 1] << 8; i += 2; }
      else if (n === 63) { n = B[i] | B[i + 1] << 8 | B[i + 2] << 16; i += 3; }
      if (q) suelo.fill(TONO[q], k, k + n + 1);
      k += n + 1;
    }
  }
  FINCAS_D.suelo = '';
  const mapa = new T.DataTexture(suelo, W, H, T.RedFormat);
  mapa.magFilter = mapa.minFilter = T.LinearFilter;
  mapa.unpackAlignment = 1;
  mapa.needsUpdate = true;
  const U = { tFinca: { value: mapa }, uFinca: { value: new T.Vector4(X0, Z0, W, H) } };

  // ---- una casa que no existe: ahí hay tres pistas de tenis (caminos.js)
  const suyo = (x, z) => x > -1885 && x < -1822 && z > 444 && z < 491;
  for (let z = 443; z < 492; z++) for (let x = -1886; x < -1821; x++) {
    const k = Math.floor((z - TERR.z0) / 2) * TERR.CX + Math.floor((x - TERR.x0) / 2);
    if (TERR.C[k] === G_.BUILD) TERR.C[k] = G_.TOWN;
  }

  // ---- las tapias: calles.js las dibuja con las suyas; aquí se marca por dónde no se pasa
  const TAPIAS = (() => {
    const V = new Int16Array(bytes(FINCAS_D.tapias).buffer), o = [];
    for (let i = 0; i < V.length; i += 5) o.push([V[i] / 10, V[i + 1] / 10, V[i + 2] / 10, V[i + 3] / 10, V[i + 4], i / 5]);
    return o.filter(([a, b, c, d]) => !CANET.dentro((a + c) / 2, (b + d) / 2) && !CENTRO.sinTapia((a + c) / 2, (b + d) / 2));
  })();
  for (const [a, b, c, d] of TAPIAS) {
    const n = Math.ceil(Math.hypot(c - a, d - b) / 0.4);
    for (let i = 0; i <= n; i++) { const x = a + (c - a) * i / n, z = b + (d - b) * i / n; if (URB.cls(x, z) === 0) URB.inCell(x, z, 3); }
  }

  // ---- las medianas: por dónde van, a cuánto está cada árbol del principio y dónde hay una jardinera
  const MEDIANAS = [
    { a: [-882, 509.6], b: [-748.5, 492.2], p: [4, 9.8, 23.2, 35, 40.3, 45, 50, 54.8, 59.6, 64.4, 68.6, 73, 82.6, 86, 90.6, 96, 100.4, 109.8, 117.4, 120.4], j: [14, 128] },
    { a: [-724.5, 489.9], b: [-460, 456.9], p: [2.8, 13.6, 18, 22.7, 26.7, 32, 37.8, 48.9, 55.2, 61.5, 68, 73.6, 78.7, 85.2, 91.4, 98.6, 104.5, 109.6, 115.4,
      122.9, 128.5, 133.5, 138.8, 144.6, 150.6, 154.2, 159.7, 164.7, 171.8, 178.2, 183.9, 190, 196.3, 202.1, 207.1, 211.5, 216.2, 220.6, 225.8, 231.3, 236.4, 241.9,
      247, 252.1, 262], j: [43.5] },
  ].map(m => { const L = Math.hypot(m.b[0] - m.a[0], m.b[1] - m.a[1]), t = [(m.b[0] - m.a[0]) / L, (m.b[1] - m.a[1]) / L];
    return { ...m, L, t, W: (u, v) => [m.a[0] + t[0] * u - t[1] * v, m.a[1] + t[1] * u + t[0] * v] }; });
  const ANCHO = 1.55;
  for (const m of MEDIANAS) for (let u = -0.2; u <= m.L + 0.2; u += 0.5) for (let v = -ANCHO; v <= ANCHO; v += 0.5) {
    const [x, z] = m.W(u, v);
    if (URB.cls(x, z) === 1) URB.inCell(x, z, 3);   // un coche choca contra ella y no la cruza
  }

  // =====================================================================================
  //  LO QUE SE VE. Lo llama avenida.js
  // =====================================================================================
  function pon() {
    const S = new Geo(), copas = [], troncos = [], jard = [];
    for (const m of MEDIANAS) {
      // la isla, con las puntas redondas y el bordillo
      const P = [], N = 9;
      for (let i = 0; i <= N; i++) { const a = -Math.PI / 2 + Math.PI * i / N; P.push([m.L - ANCHO + Math.cos(a) * ANCHO, Math.sin(a) * ANCHO]); }
      for (let u = m.L - 6; u > 5; u -= 4) P.push([u, ANCHO]);
      for (let i = 0; i <= N; i++) { const a = Math.PI / 2 + Math.PI * i / N; P.push([ANCHO + Math.cos(a) * ANCHO, Math.sin(a) * ANCHO]); }
      for (let u = 5; u < m.L - 5; u += 4) P.push([u, -ANCHO]);
      const y = (x, z) => gH0(x, z) + 0.05;
      P.forEach((p, i) => {
        const q = P[(i + 1) % P.length], a = m.W(...p), b = m.W(...q), dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, n = [dz / l, 0, -dx / l];
        const s = S.p.length / 3, G = [0.66, 0.65, 0.62];
        for (const [e, h] of [[b, 0], [a, 0], [a, 0.17], [b, 0.17]]) S.v(e[0], y(...e) + h, e[1], ...n, e[0] / 2.4, e[1] / 2.4, ...G);
        S.quad(s, s + 1, s + 2, s + 3);
      });
      // por encima: bordillo claro y, dentro, la baldosa rojiza
      for (let u = ANCHO * 0.5; u < m.L - ANCHO * 0.5; u += 2) {
        const f = Math.min(u + 2, m.L - ANCHO * 0.5), med = e => { const d = Math.min(e, m.L - e); return d >= ANCHO ? ANCHO : Math.sqrt(ANCHO * ANCHO - (ANCHO - d) ** 2); };
        for (const [v0, v1, c] of [[-1, -0.86, [0.7, 0.69, 0.66]], [-0.86, 0.86, [0.62, 0.42, 0.34]], [0.86, 1, [0.7, 0.69, 0.66]]]) {
          const s = S.p.length / 3;
          for (const [e, v] of [[u, v0], [u, v1], [f, v1], [f, v0]]) { const [x, z] = m.W(e, v * med(e)); S.v(x, y(x, z) + 0.17, z, 0, 1, 0, x / 2.4, z / 2.4, ...c); }
          S.quad(s, s + 1, s + 2, s + 3);
        }
      }
      for (const u of m.p) { const [x, z] = m.W(u, 0), k = 0.9 + (u * 7.3 % 1) * 0.2; copas.push([x, y(x, z) + 0.17, z, k, Math.atan2(-m.t[1], m.t[0])]); troncos.push([x, y(x, z), z]); }
      for (const u of m.j) { const [x, z] = m.W(u, 0); jard.push([x, y(x, z) + 0.17, z, Math.atan2(-m.t[1], m.t[0])]); }
    }
    const suelo = new T.Mesh(S.build(), MAT(0xffffff, 0.92, 0, { vertexColors: true }));
    suelo.receiveShadow = true;
    world.add(suelo);
    // ---- la copa: un cubo de hojas recortado a máquina, con las esquinas redondas y algo irregular
    const hoja = canvasTex(256, 256, c => {
      c.fillStyle = '#33521f'; c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 2400; i++) {
        const g = 70 + Math.random() * 105;
        c.save(); c.translate(Math.random() * 256, Math.random() * 256); c.rotate(Math.random() * 7); c.fillStyle = `rgb(${g * 0.68 | 0},${g | 0},${g * 0.36 | 0})`;
        c.beginPath(); c.ellipse(0, 0, 6, 2.8, 0, 0, TAU); c.fill(); c.restore();
      }
    }, T.RepeatWrapping);
    const g = new T.SphereGeometry(1, IS_MOBILE ? 14 : 20, IS_MOBILE ? 10 : 14), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = (Math.abs(x) ** 5 + Math.abs(y) ** 5 + Math.abs(z) ** 5) ** -0.2, r = q * (1 + 0.035 * Math.sin(x * 9 + z * 7) * Math.cos(y * 8));
      p.setXYZ(i, x * r, y * r, z * r);
      uv.setXY(i, uv.getX(i) * 6, uv.getY(i) * 2.4);
    }
    g.computeVertexNormals();
    const M4 = new T.Matrix4(), Q = new T.Quaternion(), muchos = (geo, mat, l, f) => {
      const o = new T.InstancedMesh(geo, mat, l.length);
      l.forEach((e, i) => { f(e); o.setMatrixAt(i, M4); });
      o.castShadow = o.receiveShadow = true;
      o.computeBoundingSphere();
      world.add(o);
      return o;
    };
    const oc = muchos(g, MAT(0xffffff, 0.95, 0, { map: hoja }), copas, ([x, y, z, k, a]) =>
      M4.compose(V3(x, y + 1.75 + 1.15 * k, z), Q.setFromAxisAngle(UP, a), V3(1.25 * k, 1.15 * k, 1.05)));
    copas.forEach((e, i) => oc.setColorAt(i, new T.Color().setHSL(0.24 + (i * 7 % 5) * 0.008, 0.14, 0.72 + (i * 3 % 4) * 0.05)));
    muchos(new T.CylinderGeometry(0.075, 0.11, 2.1, 9).translate(0, 1.05, 0), MAT(0x6d5a47, 0.95), troncos, ([x, y, z]) => M4.makeTranslation(x, y, z));
    // ---- las jardineras: seto bajo y redondo
    muchos(g, MAT(0xdfe8c8, 0.95, 0, { map: hoja }), jard, ([x, y, z, a]) => M4.compose(V3(x, y + 0.36, z), Q.setFromAxisAngle(UP, a), V3(3, 0.42, 0.85)));
  }
  return { U, TAPIAS, suyo, pon, MEDIANAS, ANCHO };
})();
