'use strict';
// =====================================================================================
//  LAS CARROCERÍAS DE LAS FURGONETAS DE SURF: de la clásica redonda a la camper moderna. Cada una es una pila de anillos con las esquinas,
//  el morro y el techo curvos, y encima lleva pintados sus costados (el dibujo lo hace APARCA.hoja). Inventadas, sin marcas.
//  Ejes: +X hacia delante, +Z su derecha, el suelo en y = 0. Dónde se ponen y su gente, en furgos.js
// =====================================================================================
const FURGOCHAPA = (() => {
  Object.assign(APARCA.COL, { turq: ['#2f9a98', 0.3], butano: ['#d8672a', 0.32], azulg: ['#8fa7b8', 0.42], oliva: ['#79806a', 0.55], mosta: ['#e0a62c', 0.3],
    marron: ['#7d3a22', 0.35], cort: ['#8d6f52', 0.14], cort2: ['#5b7f86', 0.14], arena: ['#d9cba8', 0.35], oscuro: ['#241d18', 0.9] });

  // ---- entre fila y fila, una curva suave
  function fila(F, y) {
    const n = F.length; let i = 1; while (i < n - 1 && y > F[i][0]) i++;
    const a = F[i - 1], b = F[i], h = b[0] - a[0], t = clamp((y - a[0]) / h, 0, 1), o = [];
    const p = (j, k) => j <= 0 || j >= n - 1 ? 0 : ((F[j][k] - F[j - 1][k]) / (F[j][0] - F[j - 1][0]) + (F[j + 1][k] - F[j][k]) / (F[j + 1][0] - F[j][0])) / 2;
    for (let k = 1; k < 4; k++) {
      const t2 = t * t, t3 = t2 * t;
      o.push((2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * h * p(i - 1, k) + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * h * p(i, k));
    }
    return o;   // trasera, morro y media anchura
  }
  // un anillo: desde el centro de la trasera, por la derecha, hasta el centro del morro. q: cuánto se mete hacia dentro
  function anillo(e, y, q = 0) {
    const [x0, x1, w0] = fila(e.F, Math.min(y, e.F[e.F.length - 1][0])), w = w0 - q, a = x0 + q, b = x1 - q, P = [];
    const rd = Math.max(0.05, e.rd - q * 0.5), rt = Math.max(0.05, e.rt - q * 0.5), cd = e.cd, ct = e.ct;
    for (let i = 0; i < 4; i++) { const z = (w - rt) * i / 4; P.push([a + ct * (z / w) ** 2, z]); }
    const at = a + ct * ((w - rt) / w) ** 2, bd = b - cd * ((w - rd) / w) ** 2;
    for (let i = 0; i < 6; i++) { const g = i / 6 * Math.PI / 2; P.push([at + rt * (1 - Math.cos(g)), w - rt + rt * Math.sin(g)]); }
    const N = IS_MOBILE ? 20 : 34;
    for (let i = 0; i <= N; i++) {
      const x = lerp(at + rt, bd - rd, i / N), pasa = e.ejes.reduce((m, c) => Math.max(m, smooth(0.62, 0.36, Math.abs(x - c))), 0);
      P.push([x, w * (1 - 0.018 * (x / e.L) ** 2) + (e.al || 0) * pasa * smooth(0.95, 0.6, y) + (e.onda ? e.onda(x, y) : 0)]);
    }
    for (let i = 5; i >= 0; i--) { const g = i / 6 * Math.PI / 2; P.push([bd - rd * (1 - Math.cos(g)), w - rd + rd * Math.sin(g)]); }
    for (let i = 4; i >= 0; i--) { const z = (w - rd) * i / 5; P.push([b - cd * (z / w) ** 2, z]); }
    return P;
  }
  const morro = (e, y, z = 0) => { const [, b, w] = fila(e.F, y); return b - e.cd * (z / w) ** 2 - e.rd * (1 - Math.sqrt(Math.max(0, 1 - Math.max(0, (Math.abs(z) - w + e.rd) / e.rd) ** 2))); };
  function casco(e) {
    const Y = [], lo = e.F[0][0], hi = e.F[e.F.length - 1][0], M = [], paso = e.paso || (IS_MOBILE ? 0.085 : 0.055);
    for (let y = lo; y < hi - 0.01; y += paso) Y.push([y, 0]);
    Y.push([hi, 0]);
    for (let k = 1; k <= 7; k++) { const g = k / 7 * Math.PI / 2; Y.push([hi + e.R * Math.sin(g), e.R * (1 - Math.cos(g))]); }
    const cierra = l => [...l, ...l.slice(1, -1).reverse().map(([x, z]) => [x, -z])];
    for (const [y, q] of Y) M.push(cierra(anillo(e, y, q)).map(([x, z]) => [x, y, z]));
    const U = M[M.length - 1], cx = (e.F[e.F.length - 1][1] + e.F[e.F.length - 1][2]) / 2;
    for (const s of [0.8, 0.55, 0.28, 0.02]) M.push(U.map(([x, y, z]) => [cx + (x - cx) * s, y + e.bom * (1 - s * s), z * s]));
    const n = U.length, m = M.length, A = V3(), B = V3(), N = M.map((r, j) => r.map((p, i) => {
      const a = r[(i + 1) % n], b = r[(i + n - 1) % n], c = M[Math.min(m - 1, j + 1)][i], d = M[Math.max(0, j - 1)][i];
      if (j > m - 2) return [0, 1, 0];
      A.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]).cross(B.set(c[0] - d[0], c[1] - d[1], c[2] - d[2])).normalize();
      return [A.x, A.y, A.z];
    }));
    // el lado bueno de las normales: hacia fuera
    if (N[2][8][2] < 0) for (const r of N) for (const v of r) if (v[0] || v[2]) { v[0] *= -1; v[1] *= -1; v[2] *= -1; }
    const { L, H } = e, UV = { lado: (x, y) => [(x + L) / (2 * L), 1 - (H - y) / H * 0.5], frente: (x, y, z) => [(z + 1.2) / 2.4 / 3, y / H * 0.5],
      cola: (x, y, z) => [1 / 3 + (1.2 - z) / 2.4 / 3, y / H * 0.5], techo: (x, y, z) => [2 / 3 + (z + 1.2) / 2.4 / 3, (x + L) / (2 * L) * 0.5] };
    const p = [], nn = [], t = [], K = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]];
    for (let j = 0; j < m - 1; j++) for (let i = 0; i < n; i++) {
      const v = [0, 0, 0]; for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) N[j + b][(i + a) % n].forEach((q, k) => { v[k] += q / 4; });
      const zona = j >= Y.length - 4 ? 'techo' : Math.abs(v[2]) > Math.abs(v[0]) * 1.05 ? 'lado' : v[0] > 0 ? 'frente' : 'cola';
      const T3 = K.map(([a, b]) => [M[j + b][(i + a) % n], N[j + b][(i + a) % n]]), g = q => {
        A.set(q[1][0][0] - q[0][0][0], q[1][0][1] - q[0][0][1], q[1][0][2] - q[0][0][2]);
        B.set(q[2][0][0] - q[0][0][0], q[2][0][1] - q[0][0][1], q[2][0][2] - q[0][0][2]);
        return A.cross(B).dot(B.set(...v)) < 0 ? [q[0], q[2], q[1]] : q;
      };
      for (const tr of [T3.slice(0, 3), T3.slice(3)]) for (const [a, b] of g(tr)) { p.push(...a); nn.push(...b); t.push(...UV[zona](...a)); }
    }
    const G = new T.BufferGeometry();
    G.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    G.setAttribute('normal', new T.Float32BufferAttribute(nn, 3));
    G.setAttribute('uv', new T.Float32BufferAttribute(t, 2));
    return G;
  }

  // =====================================================================================
  //  LAS CINCO. F: filas [alto, trasera, morro, media anchura]; rd, rt: radio de las esquinas; cd, ct: lo que se comban; R: el canto del techo
  // =====================================================================================
  const bici = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));   // puntos de una curva
  const arcos = (D, e, n, hue = 0.42) => { for (const x of e.ejes) { D.cir(n, x, e.rr, hue + 0.05); D.cir('hueco', x, e.rr, hue); D.caja('hueco', x - hue, 0, 2 * hue, e.rr, 0); } };
  const cortina = (D, n, x, y, w, h) => { for (let i = 0; i < 3; i++) for (const q of [x + i * w * 0.075, x + w - (i + 1) * w * 0.075]) D.caja(n, q, y + 0.02, w * 0.06, h - 0.04, 0.02); };
  const luces = (D, y, z = 0.8) => { for (const s of [-1, 1]) { D.caja('rojo', s * z - 0.06, y, 0.12, 0.2, 0.05); D.caja('ambar', s * z - 0.06, y + 0.14, 0.12, 0.08, 0.04); } D.caja('placa', -0.26, y - 0.16, 0.52, 0.11, 0.02); };
  const TIPO = {
    // la de toda la vida, turquesa y crema, con el morro en V y el parabrisas partido
    clasica: { L: 2.2, H: 2, rr: 0.33, ejes: [1.28, -1.12], rd: 0.42, rt: 0.36, cd: 0.17, ct: 0.08, R: 0.26, bom: 0.06, al: 0.02, llanta: 0xe9e2cf, tapa: 0xdfe3e5,
      F: [[0.3, -2.0, 2.0, 0.8], [0.45, -2.07, 2.1, 0.86], [0.8, -2.1, 2.15, 0.885], [1.05, -2.1, 2.13, 0.88], [1.35, -2.06, 2.0, 0.85], [1.66, -1.99, 1.83, 0.8]], fondo: 'hueso', techo: 'hueso',
      dib: e => ({ techo: 'hueso',
        lado(D) {
          D.caja('turq', -2.4, 0, 4.8, 1.03, 0);
          for (const y of [1.0, 1.06]) D.lin('plata', [[-2.3, y], [2.3, y]], 0.018);
          D.lin('junta', [[-2.3, 0.44], [2.3, 0.44]], 0.01);
          for (const [x, w] of [[1.2, 0.5], [0.42, 0.62], [-0.32, 0.62], [-1.06, 0.62], [-1.72, 0.5]]) { D.vent(x, 1.17, w, 0.41); if (x < 1) cortina(D, 'cort', x, 1.17, w, 0.41); }
          D.lin('plata', [[1.46, 1.18], [1.46, 1.57]], 0.018);
          for (const x of [1.13, 0.38, -0.36]) D.lin('junta', [[x, 0.42], [x, 1.64]], 0.012);
          D.lin('junta', [[1.76, 1.62], [1.8, 1.05], [1.66, 0.72], [1.62, 0.44]], 0.012);
          for (let i = 0; i < 9; i++) D.caja('cerco', -1.72 + i * 0.06, 0.86, 0.032, 0.1, 0.014);
          arcos(D, e, 'turq'); D.caja('rojo', -2.2, 0.72, 0.17, 0.16, 0.05);
        },
        frente(D) {
          // la V: el turquesa sube hasta el parabrisas por el centro y la crema baja por las esquinas
          D.pol('turq', [[-1.2, 0], [1.2, 0], [1.2, 1.03], ...bici(14, t => [0.96 - 0.96 * t, 1.03 - 0.53 * smooth(0, 1, t)]), ...bici(14, t => [-0.96 * t, 0.5 + 0.53 * smooth(0, 1, t)]), [-1.2, 1.03]]);
          D.lin('plata', [[1.2, 1.03], ...bici(14, t => [0.96 - 0.96 * t, 1.03 - 0.53 * smooth(0, 1, t)]), ...bici(14, t => [-0.96 * t, 0.5 + 0.53 * smooth(0, 1, t)]), [-1.2, 1.03]], 0.026);
          for (const s of [-1, 1]) {
            D.pol('cerco', [[s * 0.04, 1.2], [s * 0.72, 1.2], [s * 0.66, 1.6], [s * 0.04, 1.62]], 0.07);
            D.pol('luna', [[s * 0.05, 1.21], [s * 0.71, 1.21], [s * 0.65, 1.59], [s * 0.05, 1.61]], 0.02);
            D.lin('cerco', [[s * 0.16, 1.2], [s * 0.5, 1.32]], 0.018);
          }
          D.lin('junta', [[-0.86, 0.42], [0.86, 0.42]], 0.012);
        },
        cola(D) {
          D.caja('turq', -1.2, 0, 2.4, 1.03, 0); for (const y of [1.0, 1.06]) D.lin('plata', [[-1.2, y], [1.2, y]], 0.018);
          D.vent(-0.5, 1.2, 1, 0.38); cortina(D, 'cort', -0.5, 1.2, 1, 0.38); D.lin('junta', [[-0.56, 0.98], [-0.56, 0.52], [0.56, 0.52], [0.56, 0.98]], 0.012); luces(D, 0.68, 0.68);
        } }) },
    // naranja y crema, con el parabrisas de una pieza y el techo levantado
    techo: { L: 2.3, H: 2.05, rr: 0.33, ejes: [1.3, -1.14], rd: 0.36, rt: 0.32, cd: 0.15, ct: 0.08, R: 0.17, bom: 0.03, al: 0.03, llanta: 0xd9dcdc, tapa: 0xe4e7e8,
      F: [[0.3, -2.1, 2.08, 0.82], [0.46, -2.17, 2.19, 0.885], [0.8, -2.2, 2.22, 0.905], [1.08, -2.2, 2.18, 0.9], [1.4, -2.15, 1.99, 0.865], [1.74, -2.07, 1.76, 0.81]], fondo: 'butano', techo: 'hueso',
      dib: e => ({ techo: 'hueso',
        lado(D) {
          D.caja('hueso', -2.4, 1.08, 4.8, 1.2, 0); D.lin('plata', [[-2.35, 1.07], [2.35, 1.07]], 0.03);
          for (const [x, w] of [[1.12, 0.62], [0.2, 0.8], [-0.72, 0.8], [-1.72, 0.86]]) { D.vent(x, 1.19, w, 0.46); if (x < 1) cortina(D, 'cort2', x, 1.19, w, 0.46); }
          D.lin('cerco', [[1.5, 1.2], [1.5, 1.64]], 0.022);
          for (const x of [1.05, 0.08, -0.82]) D.lin('junta', [[x, 0.42], [x, 1.7]], 0.012);
          D.lin('junta', [[0.08, 1.0], [-2.0, 1.0]], 0.016);
          for (let i = 0; i < 8; i++) D.caja('cerco', -2.0 + i * 0.052, 1.72, 0.026, 0.07, 0.01);
          D.caja('plata', 0.95, 0.9, 0.09, 0.03, 0.01); D.caja('plata', 0.16, 0.9, 0.09, 0.03, 0.01);
          arcos(D, e, 'butano'); D.caja('rojo', -2.3, 0.7, 0.16, 0.28, 0.05); D.caja('ambar', 2.0, 0.62, 0.12, 0.07, 0.03);
        },
        frente(D) {
          D.pol('hueso', [[-1.2, 2.2], [-1.2, 1.08], ...bici(16, t => [-0.86 + 1.72 * t, 1.08 - 0.13 * Math.sin(Math.PI * t)]), [1.2, 1.08], [1.2, 2.2]]);
          D.lin('plata', [[-1.2, 1.08], ...bici(16, t => [-0.86 + 1.72 * t, 1.08 - 0.13 * Math.sin(Math.PI * t)]), [1.2, 1.08]], 0.026);
          D.pol('cerco', [[-0.76, 1.22], [0.76, 1.22], [0.66, 1.7], [-0.66, 1.7]], 0.1); D.pol('luna', [[-0.75, 1.23], [0.75, 1.23], [0.65, 1.69], [-0.65, 1.69]], 0.05);
          for (const s of [-1, 0]) D.lin('cerco', [[s * 0.62 + 0.08, 1.2], [s * 0.62 + 0.52, 1.31]], 0.02);
          for (let i = 0; i < 5; i++) D.lin('cerco', [[-0.42, 1.0 + i * 0.022], [0.42, 1.0 + i * 0.022]], 0.008);
        },
        cola(D) {
          D.caja('hueso', -1.2, 1.08, 2.4, 1.2, 0); D.lin('plata', [[-1.2, 1.07], [1.2, 1.07]], 0.03); D.vent(-0.6, 1.2, 1.2, 0.44); cortina(D, 'cort2', -0.6, 1.2, 1.2, 0.44);
          D.lin('junta', [[-0.68, 1.02], [-0.66, 0.56], [0.66, 0.56], [0.68, 1.02]], 0.012); luces(D, 0.68, 0.74);
        } }) },
    // la de chapa ondulada, azul gris, alta y con el morro chato
    chapa: { L: 2.15, H: 2.4, rr: 0.32, ejes: [1.24, -1.2], rd: 0.2, rt: 0.12, cd: 0.13, ct: 0.03, R: 0.22, bom: 0.07, al: 0, llanta: 0xece6d4, tapa: 0x8fa7b8, paso: IS_MOBILE ? 0.034 : 0.022,
      onda: (x, y) => y > 0.44 && y < 1.98 ? 0.007 * Math.sin(y * TAU / 0.1) * smooth(1.15, 0.95, x) : 0,
      F: [[0.36, -2.0, 1.97, 0.9], [0.5, -2.02, 2.04, 0.93], [0.85, -2.03, 2.07, 0.94], [1.1, -2.03, 2.0, 0.94], [1.24, -2.03, 1.76, 0.94], [1.36, -2.03, 1.55, 0.94], [1.9, -2.02, 1.42, 0.92], [2.06, -2.0, 1.38, 0.9]], fondo: 'azulg', techo: 'hueso',
      dib: e => ({ techo: 'hueso',
        lado(D) {
          D.caja('hueso', -2.4, 2.02, 4.8, 0.6, 0);
          for (let y = 0.5; y < 1.98; y += 0.1) D.lin('junta', [[-2.2, y], [0.98, y]], 0.006);
          D.vent(0.66, 1.36, 0.62, 0.5); D.lin('cerco', [[0.98, 1.37], [0.98, 1.85]], 0.02);
          D.vent(-0.5, 1.36, 0.6, 0.46); D.vent(-1.62, 1.36, 0.6, 0.46); cortina(D, 'cort', -0.5, 1.36, 0.6, 0.46); cortina(D, 'cort', -1.62, 1.36, 0.6, 0.46);
          for (const x of [1.36, 0.58, -0.62]) D.lin('oscuro', [[x, 0.44], [x, 1.96]], 0.012); D.caja('cerco', 0.64, 1.06, 0.12, 0.04, 0.02);
          // una ola pintada a lo largo, abajo
          D.pol('hueso', [[-2.2, 0.36], ...bici(60, t => [-2.2 + 3.6 * t, 0.66 + 0.09 * Math.sin(t * 22) + 0.03 * Math.sin(t * 44 + 1)]), [1.4, 0.36]]);
          D.lin('turq', bici(60, t => [-2.2 + 3.6 * t, 0.73 + 0.09 * Math.sin(t * 22) + 0.03 * Math.sin(t * 44 + 1)]), 0.03);
          arcos(D, e, 'azulg', 0.4); D.lin('oscuro', [[1.44, 0.8], [2.0, 0.84]], 0.01); for (let i = 0; i < 5; i++) D.caja('cerco', 1.5 + i * 0.07, 0.92, 0.035, 0.14, 0.014);
        },
        frente(D) {
          D.caja('hueso', -1.2, 2.02, 2.4, 0.6, 0);
          for (const s of [-1, 1]) { D.pol('cerco', [[s * 0.03, 1.4], [s * 0.76, 1.4], [s * 0.74, 1.88], [s * 0.03, 1.9]], 0.05); D.pol('luna', [[s * 0.04, 1.41], [s * 0.75, 1.41], [s * 0.73, 1.87], [s * 0.04, 1.89]], 0.02); D.lin('cerco', [[s * 0.2, 1.9], [s * 0.46, 1.6]], 0.018); }
          D.pol('oscuro', [[-0.4, 0.56], [0.4, 0.56], [0.44, 1.02], [-0.44, 1.02]], 0.05); for (let i = 0; i < 9; i++) D.lin('plata', [[-0.42, 0.58 + i * 0.054], [0.42, 0.58 + i * 0.054]], 0.012);
          D.lin('oscuro', [[-0.52, 0.5], [-0.54, 1.12], [0.54, 1.12], [0.52, 0.5]], 0.012);
        },
        cola(D) {
          D.caja('hueso', -1.2, 2.02, 2.4, 0.6, 0); for (let y = 0.5; y < 1.98; y += 0.1) D.lin('junta', [[-0.9, y], [0.9, y]], 0.006);
          D.lin('oscuro', [[0, 0.44], [0, 1.96]], 0.016); for (const s of [-1, 1]) D.vent(s > 0 ? 0.12 : -0.68, 1.36, 0.56, 0.44); luces(D, 0.66, 0.78); D.caja('cerco', 0.05, 1.08, 0.05, 0.16, 0.02);
        } }) },
    // la camper moderna, alta, verde mate, con su toldo sacado
    moderna: { L: 2.8, H: 2.7, rr: 0.36, ejes: [1.78, -1.62], rd: 0.42, rt: 0.13, cd: 0.17, ct: 0.04, R: 0.15, bom: 0.05, al: 0.03, llanta: 0x1a1c1e, tapa: 0x2a2d30, aros: 1,
      F: [[0.3, -2.6, 2.5, 0.95], [0.5, -2.68, 2.66, 1.0], [0.85, -2.7, 2.7, 1.02], [1.05, -2.7, 2.6, 1.02], [1.24, -2.7, 2.3, 1.01], [1.42, -2.7, 1.98, 1.0], [2.1, -2.69, 1.26, 0.96], [2.42, -2.66, 0.86, 0.92]], fondo: 'oliva', techo: 'oliva',
      dib: e => ({ techo: 'oliva',
        lado(D) {
          D.caja('plas', -2.9, 0, 5.8, 0.5, 0); D.caja('plas', -1.1, 0.56, 2.4, 0.12, 0.05);
          // el monte y las olas, en claro, por todo el costado
          D.pol('arena', [[-2.6, 0.74], ...bici(70, t => [-2.6 + 3.3 * t, 0.98 + 0.13 * Math.sin(t * 9 + 0.5) + 0.05 * Math.sin(t * 23)]), ...bici(70, t => [0.7 - 3.3 * t, 0.9 + 0.13 * Math.sin((1 - t) * 9 + 0.5) + 0.05 * Math.sin((1 - t) * 23)])]);
          D.lin('hueso', bici(70, t => [-2.6 + 3.3 * t, 0.8 + 0.1 * Math.sin(t * 9 + 0.9) + 0.03 * Math.sin(t * 25)]), 0.025);
          D.pol('cerco', [[0.94, 1.34], [1.98, 1.3], [1.4, 2.02], [0.94, 2.04]], 0.07); D.pol('luna', [[0.95, 1.36], [1.95, 1.32], [1.38, 2.0], [0.95, 2.02]], 0.02); D.lin('cerco', [[1.55, 1.32], [1.55, 1.8]], 0.04);
          D.vent(-0.5, 1.46, 1.06, 0.5); D.vent(-2.1, 1.5, 0.8, 0.44);
          D.lin('oscuro', [[0.85, 0.5], [0.85, 2.14]], 0.014); D.lin('oscuro', [[-0.72, 0.5], [-0.72, 2.2]], 0.012); D.lin('oscuro', [[-0.72, 1.16], [-2.55, 1.16]], 0.022); D.lin('oscuro', [[1.42, 2.06], [2.02, 1.3], [2.12, 0.86]], 0.012);
          D.caja('plas', 0.9, 1.04, 0.09, 0.22, 0.03); D.caja('plas', 0.7, 1.04, 0.08, 0.22, 0.03);
          arcos(D, e, 'plas', 0.44); D.pol('farod', [[2.34, 1.16], [2.75, 0.98], [2.75, 1.14], [2.28, 1.26]], 0.03); D.caja('rojo', -2.75, 0.86, 0.16, 0.6, 0.03);
        },
        frente(D) {
          D.caja('plas', -1.2, 0, 2.4, 0.62, 0); D.pol('cerco', [[-0.88, 1.46], [0.88, 1.46], [0.78, 2.16], [-0.78, 2.16]], 0.08); D.pol('luna', [[-0.86, 1.48], [0.86, 1.48], [0.77, 2.14], [-0.77, 2.14]], 0.03);
          for (const s of [-1, 0]) D.lin('cerco', [[s * 0.74 + 0.04, 1.46], [s * 0.74 + 0.7, 1.56]], 0.026);
          D.pol('plas', [[-0.6, 0.66], [0.6, 0.66], [0.7, 0.98], [-0.7, 0.98]], 0.05); for (let i = 0; i < 4; i++) D.lin('gris', [[-0.6, 0.71 + i * 0.075], [0.6, 0.71 + i * 0.075]], 0.016);
          D.lin('oscuro', [[-0.74, 1.4], [-0.6, 1.06], [0.6, 1.06], [0.74, 1.4]], 0.012); D.caja('placa', -0.26, 0.5, 0.52, 0.11, 0.02);
          for (const s of [-1, 1]) { D.pol('farod', [[s * 0.72, 0.94], [s * 1.04, 0.92], [s * 1.04, 1.22], [s * 0.8, 1.16]], 0.05); D.cir('faro', s * 0.84, 1.03, 0.06); D.cir('faro', s * 0.95, 1.11, 0.045); D.cir('faro', s * 0.8, 0.5, 0.045); }
        },
        cola(D) {
          D.caja('plas', -1.2, 0, 2.4, 0.6, 0); D.lin('oscuro', [[0, 0.6], [0, 2.4]], 0.018); for (const s of [-1, 1]) { D.vent(s > 0 ? 0.12 : -0.72, 1.46, 0.6, 0.5); D.caja('rojo', s > 0 ? 0.84 : -1, 0.86, 0.16, 0.6, 0.03); D.caja('ambar', s > 0 ? 0.84 : -1, 1.2, 0.16, 0.1, 0.02); }
          D.caja('placa', -0.7, 0.8, 0.52, 0.11, 0.02);
        } }) },
    // la de los noventa, mostaza con franjas de verano, de culo y con el portón abierto
    noventa: { L: 2.4, H: 2.05, rr: 0.32, ejes: [1.55, -1.32], rd: 0.34, rt: 0.2, cd: 0.16, ct: 0.05, R: 0.17, bom: 0.04, al: 0.025, llanta: 0xb9bec1, tapa: 0x8d9396, aros: 1,
      F: [[0.28, -2.2, 2.2, 0.86], [0.46, -2.27, 2.33, 0.915], [0.78, -2.3, 2.36, 0.93], [0.98, -2.3, 2.2, 0.925], [1.1, -2.29, 1.86, 0.92], [1.22, -2.28, 1.56, 0.905], [1.72, -2.2, 0.98, 0.84], [1.78, -2.18, 0.9, 0.83]], fondo: 'mosta', techo: 'mosta',
      dib: e => ({ techo: 'mosta',
        lado(D) {
          D.caja('plas', -2.5, 0, 5, 0.42, 0);
          // tres franjas que suben en curva hacia atrás
          [['butano', 0], ['granate', 0.075], ['marron', 0.15]].forEach(([n, d]) => D.lin(n, bici(40, t => [2.4 - 4.8 * t, 0.56 + d + 0.62 * smooth(0.55, 0.95, t) * (1 - 0.2 * d)]), 0.066));
          D.pol('cerco', [[0.72, 1.2], [1.46, 1.18], [0.94, 1.7], [0.72, 1.71]], 0.06); D.pol('luna', [[0.73, 1.21], [1.44, 1.19], [0.93, 1.69], [0.73, 1.7]], 0.02); D.lin('cerco', [[1.12, 1.2], [1.12, 1.55]], 0.03);
          D.vent(-0.42, 1.2, 1.04, 0.5); D.vent(-1.86, 1.2, 1.34, 0.5); cortina(D, 'cort2', -0.42, 1.2, 1.04, 0.5); cortina(D, 'cort2', -1.86, 1.2, 1.34, 0.5);
          for (const x of [0.64, -0.46]) D.lin('junta', [[x, 0.42], [x, 1.74]], 0.012); D.lin('junta', [[1.55, 1.16], [1.66, 0.86]], 0.012); D.lin('junta', [[-0.46, 1.08], [-2.1, 1.08]], 0.018);
          D.caja('plas', 0.7, 1.02, 0.12, 0.045, 0.02); D.caja('plas', 0.48, 1.02, 0.12, 0.045, 0.02); arcos(D, e, 'mosta', 0.41); D.caja('rojo', -2.4, 0.74, 0.16, 0.34, 0.04); D.caja('ambar', 2.12, 0.72, 0.2, 0.12, 0.03);
        },
        frente(D) {
          D.caja('plas', -1.2, 0, 2.4, 0.5, 0); D.pol('cerco', [[-0.8, 1.2], [0.8, 1.2], [0.68, 1.72], [-0.68, 1.72]], 0.08); D.pol('luna', [[-0.79, 1.21], [0.79, 1.21], [0.67, 1.71], [-0.67, 1.71]], 0.03);
          D.caja('plas', -0.8, 0.66, 1.6, 0.2, 0.04); for (let i = 0; i < 3; i++) D.lin('gris', [[-0.44, 0.71 + i * 0.05], [0.44, 0.71 + i * 0.05]], 0.012);
          for (const s of [-1, 1]) { D.caja('plata', s > 0 ? 0.48 : -0.78, 0.68, 0.3, 0.165, 0.03); D.caja('faro', s > 0 ? 0.5 : -0.76, 0.695, 0.26, 0.135, 0.03); D.caja('ambar', s > 0 ? 0.79 : -0.92, 0.68, 0.13, 0.165, 0.03); } D.caja('placa', -0.26, 0.5, 0.52, 0.11, 0.02);
        },
        cola(D) {
          D.caja('plas', -1.2, 0, 2.4, 0.5, 0); D.caja('mosta', -0.78, 0.58, 1.56, 1.16, 0.12); D.caja('oscuro', -0.72, 0.64, 1.44, 1.08, 0.1); D.caja('hueco', -0.66, 0.72, 1.32, 0.98, 0.1);
          for (const s of [-1, 1]) { D.caja('rojo', s > 0 ? 0.8 : -0.94, 0.72, 0.14, 0.36, 0.03); D.caja('ambar', s > 0 ? 0.8 : -0.94, 0.98, 0.14, 0.1, 0.02); } D.caja('placa', -0.26, 0.51, 0.52, 0.1, 0.02);
        } }) }
  };
  const hoja = n => APARCA.hoja(TIPO[n], TIPO[n].dib(TIPO[n]), 0, TIPO[n].fondo), brillo = n => APARCA.hoja(TIPO[n], TIPO[n].dib(TIPO[n]), 1, TIPO[n].fondo);
  const carro = n => { const m = new T.Mesh(casco(TIPO[n]), MAT(0xffffff, 1, 0, { map: hoja(n), roughnessMap: brillo(n) })); m.castShadow = m.receiveShadow = true; return m; };
  return { TIPO, casco, morro, fila, carro, hoja };
})();
