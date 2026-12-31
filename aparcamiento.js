'use strict';
// =====================================================================================
//  EL PARKING DE LA AVENIDA DEL PUERTO (39.665786, -0.208043): la isleta de asfalto con sus plazas en diagonal, como en la foto
//  aérea, y lo que hay aparcado: autocaravanas, campers tipo furgón y coches. Modelos hechos aquí, sin marcas.
//  Y los otros dos parkings: el de las pistas de tenis (pintado) y el de tierra que hay junto al parque.
//  Y el de la travesía, junto a la última rotonda: coches en batería a los dos lados, con la furgoneta del surfista (rotondas.js).
//  Se carga tras calles.js: la cuadrícula de la calle se cambia al cargar y calles.js pinta lo demás llamando a APARCA.
//  Medidas a lo largo de la avenida: u hacia el norte, v hacia el mar, desde el punto del mapa que dio Juanpe.
// =====================================================================================
const APARCA = (() => {
  const O = [399, 191], U = [-0.9548, -0.2972], V = [0.2972, -0.9548], at = (u, v) => [O[0] + U[0] * u + V[0] * v, O[1] + U[1] * u + V[1] * v];
  const uv = (x, z) => { x -= O[0]; z -= O[1]; return [U[0] * x + U[1] * z, V[0] * x + V[1] * z]; };
  // el contorno de la isleta, con la banda donde se aparcaba alrededor
  const POL = [[389.2, 182.7], [387.9, 186.5], [386.5, 192.2], [385, 198], [384.3, 201.5], [384.6, 205.8], [387.5, 206.6], [394.3, 204.5], [399.1, 202.2], [405, 200.2], [411, 199.8], [418, 200.2], [424, 201.8], [430.3, 201.3], [430.8, 198], [429.5, 195.3], [422.5, 192.6], [406.7, 187.6]];
  const enPol = enContorno;
  const X0 = 380, X1 = 434, Z0 = 178, Z1 = 210; for (let x = X0 + 0.5; x < X1; x++) for (let z = Z0 + 0.5; z < Z1; z++) if (enPol(POL, x, z) || x > 423 && URB.cls(x, z) === 2 && z > 190 && z < 203) URB.inCell(x, z, 1);   // y la punta de la isleta, que dejaba una palmera en medio de la calle
  // las filas: [u, v del centro, giro respecto a la avenida]; a = hacia dónde mira el morro
  const FILA = { mar: Array.from({ length: 13 }, (_, i) => [8.2 - i * 2.75, 2.7]), sur: [], este: [] }, GI = { mar: 1.16, sur: 1.72, este: 0.5 };
  for (const [u, v] of [[1.4, -12.2], [-1.5, -9.7], [-4.4, -7.4], [-7.3, -5.3], [-10.2, -3.8], [-13.1, -2.7]]) FILA.sur.push([u, v]);
  for (let i = 0; i < 4; i++) FILA.este.push([8.9, -14.9 + i * 3.1]);
  // los otros dos, junto a las pistas de tenis (39.660657, -0.210680) y al lado del parque (39.659466, -0.211656), sacados de la foto aérea
  const PB = [[990, 289], [1012.5, 291], [1013.5, 297], [1027, 299.5], [1027, 312], [1041, 313], [1043.5, 320], [1041.5, 331], [1034.5, 368], [1012, 371.5], [1000, 366], [984, 357], [976, 350], [977, 340], [985, 293]];
  const PC = [[1113, 324], [1150, 332], [1174, 337], [1171, 352], [1168, 374], [1186, 380], [1229, 384], [1230, 400], [1234, 440], [1212, 438], [1190, 434], [1165, 428], [1148, 421], [1120, 410], [1102, 404], [1104, 385], [1109, 350]];
  // el de la travesía (39.655868, -0.212427), sacado de la foto aérea: u a lo largo de la calle, v hacia tierra
  const eb = (u, v) => [1547 + 0.918 * u + 0.396 * v, 357.8 - 0.396 * u + 0.918 * v], LIN = u => 6.2 + 0.13 * u;   // LIN: el centro de la fila de tierra
  const PD = [eb(1.6, -2.9), eb(29.2, -2.9), eb(29.2, -8.4), eb(1.6, -8.4)], PE = [eb(-1.8, 2.9), eb(31, 2.9), eb(31, LIN(31) + 3), eb(-1.8, LIN(-1.8) + 3)];
  const ARB = []; for (let i = 0; i < TERR.T.length; i += 3) { const x = TERR.T[i] / 4, z = TERR.T[i + 1] / 4; if (enPol(PC, x, z) && !(TERR.T[i + 2] >> 8)) ARB.push([x, z]); }   // sus árboles se quedan
  for (const [P, a, b, c, d] of [[PB, 975, 1045, 288, 373], [PC, 1101, 1236, 322, 442], [PD, 1540, 1590, 330, 372], [PE, 1540, 1590, 330, 372]]) for (let x = a + 0.5; x < b; x++) for (let z = c + 0.5; z < d; z++) if (enPol(P, x, z)) URB.inCell(x, z, P === PC && ARB.some(q => Math.hypot(q[0] - x, q[1] - z) < 1.3) ? 0 : 1);
  const dentro = (x, z) => enPol(POL, x, z) || x > 970 && x < 1240 && (enPol(PB, x, z) || enPol(PC, x, z)) || x > 1540 && x < 1590 && (enPol(PD, x, z) || enPol(PE, x, z));
  const rumbo = f => { const c = Math.cos(GI[f]), s = Math.sin(GI[f]); return Math.atan2(U[1] * c + V[1] * s, U[0] * c + V[0] * s); };
  // qué hay en cada plaza: [fila, plaza, qué, color, cuánto se mete hacia dentro, al revés]
  const AUTOS = [['mar', 1, 'auto', 0, 0.9], ['mar', 4, 'auto', 1, 0.9], ['mar', 0, 'capu', 0, 0.9], ['mar', 3, 'integral', 0, 0.9], ['mar', 6, 'camper', 0xffffff, 0.3], ['mar', 8, 'camper', 0xb9bfc3, 0.3], ['sur', 0, 'camper', 0xffffff, 0, 1], ['este', 3, 'camper', 0x6f777c, 0, 1],
    ['mar', 2, 0, 0], ['mar', 5, 1, 8], ['mar', 9, 0, 7], ['sur', 3, 2, 9], ['sur', 4, 1, 2], ['este', 1, 'venta', 0, 0.5, 1]].map(([f, i, k, c, m = 0, r]) => {
    const [u, v] = FILA[f][i], h = rumbo(f), [x, z] = at(u, v); return { k, c, x: x - Math.cos(h) * m, z: z - Math.sin(h) * m, h: h + (r ? Math.PI : 0), l: k === 'camper' ? 2.75 : k === 'venta' ? 2.2 : k.length ? 3.3 : 2.1, w: k === 'camper' ? 1.03 : k === 'venta' ? 0.9 : k.length ? 1.14 : 0.88 };
  });

  // las plazas de los dos nuevos. S: hacia tierra; T: a lo largo de la playa
  const HS = 1.772, HT = 0.201, S_ = [-0.2, 0.98], T_ = [0.98, 0.2], RND = (() => { let q = 4711; return () => (q = q * 16807 % 2147483647) / 2147483647; })(), RAY = [];
  const mete = (k, c, x, z, h) => AUTOS.push({ k, c, x, z, h, l: k === 'camper' ? 2.75 : k.length ? 3.3 : 2.1, w: k === 'camper' ? 1.03 : k.length ? 1.14 : 0.88, n: 1 });
  const CAMC = [0xffffff, 0xb9bfc3, 0x6f777c, 0xffffff, 0x8f979b, 0xffffff], CASAS = ['auto', 'capu', 'integral']; let nc = 0, nm = 0;
  const suelta = (x, z, h, ta) => { const r = RND(); let k = r < 0.5 ? 0 : r < 0.8 ? 1 : 2; if (ta === 1) { mete('camper', CAMC[nc++ % 6], x, z, h); return; } if (ta === 2) { const q = CASAS[nm++ % 3]; mete(q, q === 'auto' ? nm % 2 : 0, x, z, h); return; } mete(k, RND() * 12 | 0, x, z, h); };
  {
    // el de las pistas: siete filas pintadas; los coches, a lo ancho
    const FB = [[-17.3, -22, 28], [-7.4, -18, 33], [-1.8, -18, 33], [7.9, -16, 36], [13.3, -16, 36], [22.8, -2, 40], [28.2, -2, 40]], en = (s, t) => [1000.5 + S_[0] * s + T_[0] * t, 320 + S_[1] * s + T_[1] * t];
    FB.forEach(([t, a, b], f) => {
      let salta = 0; for (let s = a; s < b; s += 2.5) {
        const q = [[-1.2, -2.5], [1.2, -2.5], [1.2, 2.5], [-1.2, 2.5]].map(([u, v]) => en(s + u, t + v)); if (!q.every(p => enPol(PB, ...p))) continue; RAY.push([en(s - 1.25, t - 2.4), en(s - 1.25, t + 2.4)], [en(s + 1.25, t - 2.4), en(s + 1.25, t + 2.4)]);
        if (salta) { salta = 0; continue; } const al = f % 2 ? 0 : Math.PI, r = RND(), gr = f >= 5 || f === 0; if (r > (IS_MOBILE ? 0.38 : 0.62)) continue; const [x, z] = en(s, t), ta = gr && r < 0.1 ? 1 : gr && r < 0.17 && f === 6 ? 2 : 0; if (ta === 2) { suelta(...en(s + 0.6, t), HT + Math.PI, 2); salta = 1; } else suelta(x, z, HT + al, ta);
      }
    });
    // el de tierra: filas a lo largo, sin pintar, con las autocaravanas hacia el parque y el seto
    const ec = (s, t) => [1106 + S_[0] * s + T_[0] * t, 322 + S_[1] * s + T_[1] * t], libre = p => enPol(PC, ...p) && !ARB.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1.6);
    [8, 19, 24.4, 35.4, 40.8, 51.8, 57.2, 68.2, 73.6, 84.6, 90].forEach((s, f) => {
      let salta = 0; for (let t = 1; t < 150; t += 2.65) {
        if (salta) { salta = 0; continue; } const q = [[-2.7, -1.2], [-2.7, 1.2], [2.7, 1.2], [2.7, -1.2], [0, 0]].map(([u, v]) => ec(s + u, t + v)); if (!q.every(libre)) continue; const r = RND(), x = q[4][0], gr = f < 1 || x > 1180 || f === 5; if (r > (IS_MOBILE ? 0.24 : gr ? 0.5 : 0.42)) continue;
        const ta = gr ? r < 0.1 ? 1 : r < 0.19 ? 2 : 0 : r < 0.02 ? 1 : 0; if (ta === 2 && ![[-3.4, 0], [3.4, 0], [-3.4, 2.6], [3.4, 2.6]].every(([u, v]) => libre(ec(s + u, t + v)))) continue; suelta(...ec(s, t + (ta === 2 ? 0.7 : 0) + (r - 0.2) * 0.5), HS + (f % 2 ? Math.PI : 0) + (r - 0.2) * 0.12, ta); if (ta === 2) salta = 1;
      }
    });
  }
  const SURF = { h: 0 };
  {   // el de la travesía: once plazas pintadas hacia el mar y otra fila, sin pintar, en la tierra
    const HB = Math.atan2(-0.918, -0.396), HL = Math.atan2(0.918, 0.396) + 0.13;
    for (let i = 0; i <= 11; i++) RAY.push([eb(1.65 + i * 2.5, -3.2), eb(1.65 + i * 2.5, -8.2)]);
    for (let i = 0; i < 11; i++) {
      if (i === 4 || IS_MOBILE && i % 3 === 0) continue;
      mete([0, 1, 0, 2, 0, 1, 1, 0, 2, 0, 1][i], [0, 3, 0, 5, 0, 8, 2, 6, 1, 4, 9][i], ...eb(2.9 + i * 2.5, -5.6 - 0.3 * RND()), HB + (i % 4 ? 0 : Math.PI));
    }
    // la fila de tierra es de las furgonetas de surf: la del surfista (rotondas.js) y otras cinco (furgos.js). [u, tipo, medio largo, medio ancho, morro a la calle]
    const pone = (u, o, r) => { const [x, z] = eb(u, LIN(u) + 0.1); AUTOS.push(Object.assign(o, { k: 'furgo', c: 0, x, z, h: HL + (r ? Math.PI : 0), n: 1 })); return o; }, HU = eb(4.95, LIN(4.95));
    Object.assign(SURF, { x: HU[0], z: HU[1], h: HL + Math.PI, furgo: pone(7.5, { l: 2.35, w: 0.95 }) });
    SURF.mas = [[2.75, 'clasica', 2.15, 0.88, 1], [12.35, 'moderna', 2.75, 1.03], [18.0, 'techo', 2.25, 0.91, 1], [22.6, 'chapa', 2.08, 0.95, 1], [27.2, 'noventa', 2.35, 0.94]].map(([u, t, l, w, r]) => pone(u, { t, l, w }, r));
  }
  AUTOS.push({ k: 'furgo', c: 0, x: MCIR.PQ.en(4.6, 11.6)[0], z: MCIR.PQ.en(4.6, 11.6)[1], h: MCIR.PQ.h, l: 2.35, w: 0.95, n: 1 });   // el de la carrera de minimotos
  for (const o of AUTOS) if (o.k === 'camper') o.v = 0; AUTOS.find(o => o.k === 'camper').v = 1;   // solo una lleva la rosa de los vientos

  // =====================================================================================
  //  LAS CARROCERÍAS: un perfil (alto, trasera, morro), un ancho en cada punto y cantos redondos. El dibujo va en una textura por costados
  // =====================================================================================
  const lin = (P, y, k) => { let i = 1; while (i < P.length - 1 && y > P[i][0]) i++; const a = P[i - 1], b = P[i]; return a[k] + (b[k] - a[k]) * clamp((y - a[0]) / (b[0] - a[0]), 0, 1); };
  const TIPO = {
    camper: { esp: 1.86, cl: [[-0.75, 0.5], [-2.05, 0.42]], sol: 0.05, L: 2.8, H: 2.6, r: 0.15, ejes: [1.77, -1.68], rr: 0.35, ancho: (x, y) => 1.025 + 0.03 * smooth(0.62, 0.5, Math.abs(x - 1.77)) * smooth(0.95, 0.75, y) + 0.03 * smooth(0.62, 0.5, Math.abs(x + 1.68)) * smooth(0.95, 0.75, y), cx: [0.95, 2.3],
      P: [[0.28, -2.64, 2.56], [0.42, -2.71, 2.7], [0.6, -2.73, 2.735], [0.8, -2.73, 2.72], [0.96, -2.72, 2.66], [1.08, -2.72, 2.54], [1.2, -2.72, 2.36], [1.32, -2.72, 2.15], [1.42, -2.72, 1.97], [2.1, -2.71, 1.34], [2.26, -2.7, 1.16], [2.38, -2.67, 0.96], [2.46, -2.62, 0.7], [2.52, -2.5, 0.25]] },
    auto: { esp: 2.22, cl: [[-0.6, 0.5], [-2.7, 0.5]], sol: -1.65, L: 3.4, H: 3, r: 0.13, ejes: [2.12, -1.75], rr: 0.35, ancho: (x, y) => 1.0 + 0.15 * Math.max(1 - smooth(1.12, 1.3, x), smooth(1.98, 2.1, y)), cx: [1.02, 1.5],
      P: [[0.32, -3.3, 3.12], [0.5, -3.32, 3.24], [0.85, -3.32, 3.26], [1.02, -3.32, 3.16], [1.14, -3.32, 2.9], [1.3, -3.32, 2.44], [1.98, -3.32, 1.66], [2.04, -3.32, 1.8], [2.12, -3.32, 1.92], [2.24, -3.32, 1.86], [2.5, -3.31, 1.4], [2.7, -3.28, 0.95], [2.79, -3.24, 0.55], [2.84, -3.16, -0.1]] },
    // integral: el frontal recto, de una pieza con la vivienda
    integral: { esp: 2.95, cl: [[1.2, 0.6], [-2.5, 0.5]], sol: -0.7, L: 3.4, H: 3, r: 0.17, ejes: [2.0, -1.6], rr: 0.35, ancho: () => 1.13, cx: [9, 9],
      P: [[0.32, -3.24, 3.08], [0.5, -3.28, 3.2], [0.9, -3.28, 3.26], [1.2, -3.28, 3.22], [1.32, -3.28, 3.14], [2.05, -3.28, 2.82], [2.3, -3.28, 2.66], [2.55, -3.27, 2.4], [2.7, -3.24, 2.08], [2.79, -3.18, 1.6], [2.83, -3.08, 0.9]] },
    // capuchina: la cama encima de la cabina
    capu: { esp: 2.3, cl: [[0.5, 0.5], [-2.6, 0.5]], sol: -1.1, L: 3.4, H: 3.05, r: 0.12, ejes: [2.12, -1.6], rr: 0.35, ancho: (x, y) => 1.0 + 0.14 * Math.max(1 - smooth(1.12, 1.3, x), smooth(1.96, 2.06, y)), cx: [1.02, 1.5],
      P: [[0.32, -3.2, 3.1], [0.5, -3.22, 3.2], [0.85, -3.22, 3.22], [1.0, -3.22, 3.1], [1.12, -3.22, 2.85], [1.28, -3.22, 2.48], [1.94, -3.22, 1.76], [1.99, -3.22, 2.3], [2.05, -3.22, 2.56], [2.2, -3.22, 2.7], [2.5, -3.22, 2.72], [2.68, -3.22, 2.6], [2.8, -3.2, 2.35], [2.87, -3.16, 1.95], [2.91, -3.08, 1.3]] }
  };
  function cuerpo(e, F = IS_MOBILE ? 2 : 1) {
    const { P, L, H, r } = e, ys = new Set(P.map(p => p[0])), lo = P[0][0], hi = P[P.length - 1][0]; for (let y = lo; y < hi; y += 0.075 * F) ys.add(+y.toFixed(3)); for (let y = hi - 0.16; y < hi; y += 0.02 * F) ys.add(+y.toFixed(3));
    const Y = [...ys].sort((a, b) => a - b).filter((y, i, l) => !i || y - l[i - 1] > 0.008), xs = []; for (let x = -L; x <= L; x += Math.abs(x) > L - 1.4 || x > e.cx[0] && x < e.cx[1] ? 0.045 * F : 0.1 * F) xs.push(x); xs.push(L);
    const C = [...P.map(p => [p[2], p[0]]), ...P.map(p => [p[1], p[0]]).reverse()], n = C.length;
    const dist = (x, y) => { let m = 9; for (let i = 0; i < n - 1; i++) { const [a, b] = C[i], [c, d] = C[i + 1], u = c - a, v = d - b, k = clamp(((x - a) * u + (y - b) * v) / (u * u + v * v || 1), 0, 1); m = Math.min(m, Math.hypot(a + u * k - x, b + v * k - y)); } return m; };
    const ancho = (x, y) => { const d = Math.min(r, dist(x, y)); return e.ancho(x, y) * (1 - 0.035 * Math.max(0, y - 1.1)) * (1 - 0.09 * smooth(L - 0.9, L, x) ** 2) - (r - Math.sqrt(Math.max(0, r * r - (r - d) ** 2))); };
    const BO = [0, 0.004, 0.015, 0.035, 0.065, 0.105, 0.15], NX = xs.length + 2 * BO.length; const M = Y.map(y => { const a = lin(P, y, 1), b = lin(P, y, 2); return [...BO.map(d => a + d), ...xs.map(x => clamp(x, a + 0.2, b - 0.2)), ...BO.map(d => b - d).reverse()].map(x => [x, y, ancho(x, y)]); });
    const p = [], t = [], N = new Map(), key = (x, y, z) => Math.round(x * 500) + '_' + Math.round(y * 500) + '_' + Math.round(z * 500);
    // zonas de la textura: arriba el costado, abajo el frontal, la trasera y el techo
    const UVS = { lado: (x, y) => [(x + L) / (2 * L), 1 - (H - y) / H * 0.5], frente: (x, y, z) => [(z + 1.2) / 2.4 / 3, y / H * 0.5], cola: (x, y, z) => [1 / 3 + (1.2 - z) / 2.4 / 3, y / H * 0.5], techo: (x, y, z) => [2 / 3 + (z + 1.2) / 2.4 / 3, (x + L) / (2 * L) * 0.5] };
    const tri = (A, B, D, zona, dir) => {
      let q = [A, B, D]; const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [D[0] - A[0], D[1] - A[1], D[2] - A[2]]; let m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (Math.hypot(...m) < 1e-7) return;
      if (m[0] * dir[0] + m[1] * dir[1] + m[2] * dir[2] < 0) { q = [A, D, B]; m = m.map(k => -k); }
      for (const c of q) { p.push(...c); t.push(...UVS[zona](...c)); const k = key(...c), o = N.get(k) || [0, 0, 0]; for (let i = 0; i < 3; i++) o[i] += m[i]; N.set(k, o); }
    };
    const cu = (A, B, D, E, z, d) => { tri(A, B, D, z, d); tri(A, D, E, z, d); };
    for (let j = 0; j < Y.length - 1; j++) for (let i = 0; i < NX - 1; i++) for (const s of [1, -1]) { const f = q => [q[0], q[1], q[2] * s]; cu(f(M[j][i]), f(M[j][i + 1]), f(M[j + 1][i + 1]), f(M[j + 1][i]), 'lado', [0, 0, s]); }
    const Q = 6, cruz = (a, b, zona, dir) => { for (let k = 0; k < Q; k++) { const z = q => m => [q[0], q[1], q[2] * (m / Q * 2 - 1)], A = z(a), B = z(b); cu(A(k), A(k + 1), B(k + 1), B(k), zona, dir); } };
    for (let j = 0; j < Y.length - 1; j++) { const y = Y[j]; cruz(M[j][NX - 1], M[j + 1][NX - 1], 'frente', [1, 0, 0]); cruz(M[j][0], M[j + 1][0], 'cola', [-1, y > hi - 0.1 ? 0.6 : 0, 0]); }
    const T0 = M[Y.length - 1], B0 = M[0]; for (let i = 0; i < NX - 1; i++) { cruz(T0[i], T0[i + 1], 'techo', [0, 1, 0]); cruz(B0[i], B0[i + 1], 'techo', [0, -1, 0]); }
    const nn = []; for (let i = 0; i < p.length; i += 3) { const o = N.get(key(p[i], p[i + 1], p[i + 2])), l = Math.hypot(...o) || 1; nn.push(o[0] / l, o[1] / l, o[2] / l); }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(t, 2)); return G;
  }
  // ---- el dibujo, dos veces: el color y lo que brilla cada cosa
  const COL = { chapa: ['#f0f1f0', 0.3], negro: ['#101214', 0.32], luna: ['#0b1216', 0.05], cerco: ['#050607', 0.5], plas: ['#1d1f21', 0.72], junta: ['#6d7376', 0.7], faro: ['#dfe8ec', 0.08], farod: ['#4a5459', 0.1], rojo: ['#a80f12', 0.12], ambar: ['#e07a12', 0.2], placa: ['#f1f1ec', 0.5], plata: ['#b9bfc2', 0.3], blanco: ['#f7f8f8', 0.35], gris: ['#5a6166', 0.35], naranja: ['#e2902a', 0.4], tela: ['#2c3236', 0.12], crema: ['#e9dfc6', 0.4], tierra: ['#7a5236', 0.4], ocre: ['#c99a5b', 0.4], hueco: ['#040405', 0.95], hueso: ['#ebe6d6', 0.3], granate: ['#a02a22', 0.3], carbon: ['#2c2d2f', 0.35] };
  function hoja(e, dib, b, fondo = 'chapa') {   // b: lo que brilla, en vez del color. fondo: null, transparente (venta.js)
    const W = IS_MOBILE ? 1024 : 2048, k = W / 2; return canvasTex(W, W, c => {
      const f = n => b ? `rgb(0,${COL[n][1] * 255 | 0},0)` : COL[n][0]; c.clearRect(0, 0, W, W); if (fondo) { c.fillStyle = f(fondo); c.fillRect(0, 0, W, W); }
      const D = {
        zona(x, y, w, h, fn) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); fn(); c.restore(); },
        pol(n, P, g = 0, m) { c.beginPath(); P.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](...q)); c.closePath(); if (g) { c.lineWidth = g; c.lineJoin = 'round'; c.strokeStyle = f(m || n); c.stroke(); } c.fillStyle = f(n); c.fill(); },
        caja(n, x, y, w, h, r = 0.05) { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = f(n); c.fill(); },
        cir(n, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = f(n); c.fill(); },
        lin(n, P, g = 0.012) { c.beginPath(); P.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](...q)); c.strokeStyle = f(n); c.lineWidth = g; c.lineJoin = 'round'; c.stroke(); },
        aro(n, x, y, r, g) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.strokeStyle = f(n); c.lineWidth = g; c.stroke(); },
        libre(fn) { c.save(); fn(c); c.restore(); }, quita(P) { c.save(); c.globalCompositeOperation = 'destination-out'; D.pol('chapa', P); c.restore(); },
        mancha(x, y, w) { const g = c.createRadialGradient(x, y, 0, x, y, w); g.addColorStop(0, 'rgba(92,80,62,.34)'); g.addColorStop(1, 'rgba(92,80,62,0)'); c.fillStyle = g; c.fillRect(x - w, y - w, 2 * w, 2 * w); },
        vent(x, y, w, h) { D.caja('cerco', x - 0.03, y - 0.03, w + 0.06, h + 0.06, 0.09); D.caja('luna', x, y, w, h, 0.07); if (!b) { const g = c.createLinearGradient(x, y + h, x + w, y); g.addColorStop(0, 'rgba(150,185,205,.05)'); g.addColorStop(0.45, 'rgba(170,205,225,.32)'); g.addColorStop(0.6, 'rgba(150,185,205,.06)'); c.fillStyle = g; c.beginPath(); c.roundRect(x, y, w, h, 0.07); c.fill(); } }
      };
      const { L, H } = e, lado = (fn, x0, y0, sx, sy, ox) => { c.save(); c.translate(x0 + ox * sx, y0); c.scale(sx, -sy); fn(D); c.restore(); };
      D.zona(0, 0, W, k, () => lado(dib.lado, 0, k, W / (2 * L), k / H, L)); D.zona(0, k, W / 3, k, () => lado(dib.frente, 0, W, W / 3 / 2.4, k / H, 1.2));
      D.zona(W / 3, k, W / 3, k, () => { c.save(); c.translate(W / 3 + W / 6, W); c.scale(-W / 3 / 2.4, -k / H); dib.cola(D); c.restore(); });
      if (dib.techo) D.caja(dib.techo, 2 * W / 3, k, W / 3, k, 0);
    }, { data: !!b });
  }
  function pinta(e, dib) {
    const map = hoja(e, dib, 0), rug = hoja(e, dib, 1); return MAT(0xffffff, 1, 0, { map, roughnessMap: rug });
  }
  const ruedas = (D, e) => { for (const x of e.ejes) { D.cir('plas', x, e.rr, e.rr + 0.12); D.cir('hueco', x, e.rr, e.rr + 0.075); D.caja('hueco', x - e.rr - 0.075, 0, 2 * e.rr + 0.15, e.rr, 0); } };
  // una rosa de los vientos, dibujada aquí
  const rosa = (D, x, y, R) => { D.aro('plata', x, y, R * 0.62, 0.014); D.aro('plata', x, y, R * 0.3, 0.008); for (const [n, a0, r1, r0] of [[4, Math.PI / 4, 0.62, 0.17], [4, 0, 1, 0.2]]) for (let i = 0; i < n; i++) { const a = a0 + i * Math.PI / 2, q = (b, r) => [x + Math.cos(b) * r * R, y + Math.sin(b) * r * R]; D.pol('blanco', [[x, y], q(a - 0.6, r0), q(a, r1)]); D.pol('gris', [[x, y], q(a + 0.6, r0), q(a, r1)]); } };
  const DIB = {
    camper: v => { const e = TIPO.camper; return {
      lado(D) {
        // paragolpes y bajos negros, con la moldura entre ruedas
        D.caja('plas', -2.9, 0.2, 5.8, 0.17, 0); D.pol('plas', [[2.16, 0.2], [2.9, 0.2], [2.9, 0.9], [2.62, 0.86], [2.3, 0.62]]); D.pol('plas', [[-2.9, 0.2], [-2.08, 0.2], [-2.2, 0.6], [-2.42, 0.78], [-2.9, 0.8]]); D.caja('plas', -1.18, 0.5, 2.44, 0.19, 0.03);
        if (v) { D.caja('negro', -2.52, 1.38, 3.3, 0.68, 0.04); D.vent(-0.5, 1.47, 0.94, 0.5); D.vent(-1.36, 1.5, 0.38, 0.46); rosa(D, -1.98, 1.69, 0.36); } else { D.vent(-0.62, 1.45, 1.06, 0.52); D.vent(-2.2, 1.5, 0.78, 0.44); }
        // la ventanilla: el escalón de delante, su quicio y la puerta
        const V = [[0.98, 1.36], [1.52, 1.36], [1.64, 1.27], [2.03, 1.27], [1.38, 2.02], [0.98, 2.02]]; D.pol('cerco', V, 0.07); D.pol('luna', V); D.lin('cerco', [[1.62, 1.27], [1.62, 1.76]], 0.05); D.pol('plas', [[1.7, 1.24], [2.08, 1.24], [1.94, 1.42], [1.7, 1.42]]);
        D.lin('junta', [[0.88, 0.48], [0.88, 2.12], [1.36, 2.12], [2.12, 1.28], [2.18, 1.0], [2.24, 0.78]], 0.014); D.lin('junta', [[-0.94, 0.45], [-0.94, 2.2]], 0.012); D.lin('junta', [[0.8, 0.45], [0.8, 2.2], [-2.62, 2.2]], 0.012); D.lin('junta', [[-2.66, 1.12], [2.12, 1.12]], 0.01); D.lin('junta', [[-0.94, 1.22], [-2.6, 1.22]], 0.02); D.lin('junta', [[-2.6, 0.86], [-2.6, 2.3]], 0.012);
        D.caja('plas', 0.93, 1.0, 0.1, 0.24, 0.05); D.caja('plas', 0.66, 1.0, 0.09, 0.24, 0.04); D.caja('cerco', -0.5, 0.74, 0.8, 0.33, 0.03); D.caja('chapa', -0.46, 0.77, 0.72, 0.27, 0.02); D.caja('plas', -0.78, 0.9, 0.12, 0.13, 0.02); D.cir('plas', -2.38, 0.98, 0.07);
        D.pol('rojo', [[-2.9, 0.84], [-2.6, 0.84], [-2.62, 1.5], [-2.9, 1.5]]); D.caja('ambar', -2.9, 1.24, 0.29, 0.1, 0);
        // el faro, alto y echado hacia atrás por la aleta
        D.pol('farod', [[2.9, 0.94], [2.56, 0.98], [2.34, 1.12], [2.2, 1.29], [2.4, 1.24], [2.9, 1.16]], 0.02); D.pol('faro', [[2.9, 1.0], [2.6, 1.02], [2.44, 1.12], [2.6, 1.14], [2.9, 1.1]]); D.caja('ambar', 1.98, 0.88, 0.1, 0.05, 0.02);
        for (const x of e.ejes) D.aro('junta', x, e.rr, e.rr + 0.15, 0.012); ruedas(D, e);
      },
      frente(D) {
        D.caja('plas', -1.2, 0.2, 2.4, 0.3, 0); D.pol('cerco', [[-0.96, 1.4], [0.96, 1.4], [0.84, 2.18], [-0.84, 2.18]], 0.05); D.pol('luna', [[-0.92, 1.45], [0.92, 1.45], [0.81, 2.14], [-0.81, 2.14]]); D.caja('plas', -0.94, 1.36, 1.88, 0.07, 0.02); D.lin('cerco', [[-0.74, 1.43], [-0.04, 1.54]], 0.028); D.lin('cerco', [[0.05, 1.43], [0.76, 1.54]], 0.028);
        // la calandra: una boca ancha y oscura que sube hacia los faros, con el capó por encima
        D.pol('plas', [[-0.7, 0.5], [0.7, 0.5], [0.86, 0.72], [0.74, 0.92], [0.5, 0.99], [-0.5, 0.99], [-0.74, 0.92], [-0.86, 0.72]], 0.03); D.pol('hueco', [[-0.6, 0.72], [0.6, 0.72], [0.66, 0.84], [0.46, 0.94], [-0.46, 0.94], [-0.66, 0.84]], 0.02); for (let i = 0; i < 3; i++) D.lin('gris', [[-0.6, 0.77 + i * 0.055], [0.6, 0.77 + i * 0.055]], 0.012);
        D.lin('junta', [[-0.62, 1.03], [-0.6, 1.12], [-0.78, 1.36]], 0.014); D.lin('junta', [[0.62, 1.03], [0.6, 1.12], [0.78, 1.36]], 0.014); D.lin('junta', [[-0.62, 1.03], [0.62, 1.03]], 0.014);
        for (const s of [-1, 1]) { D.pol('farod', [[s * 0.74, 0.96], [s * 1.2, 0.92], [s * 1.2, 1.28], [s * 0.94, 1.27], [s * 0.76, 1.08]], 0.02); D.cir('faro', s * 0.87, 1.05, 0.062); D.cir('faro', s * 0.93, 1.18, 0.045); D.pol('plas', [[s * 0.92, 0.44], [s * 1.2, 0.44], [s * 1.2, 0.82], [s * 0.98, 0.74]]); D.cir('faro', s * 0.9, 0.56, 0.045); } D.caja('placa', -0.26, 0.55, 0.52, 0.11, 0.01);
      },
      cola(D) {
        D.caja('plas', -1.2, 0.2, 2.4, 0.42, 0); if (v) D.caja('negro', -0.86, 1.36, 1.72, 0.72, 0.04); D.vent(-0.74, 1.45, 0.6, 0.52); D.vent(0.14, 1.45, 0.6, 0.52); D.lin('junta', [[0, 0.62], [0, 2.36]], 0.018); D.lin('junta', [[-0.88, 0.62], [-0.88, 2.3], [0.88, 2.3], [0.88, 0.62]], 0.014);
        for (const s of [-1, 1]) { D.caja('rojo', s > 0 ? 0.9 : -1.1, 0.84, 0.2, 0.66, 0.02); D.caja('ambar', s > 0 ? 0.9 : -1.1, 1.24, 0.2, 0.1, 0.01); for (const y of [0.8, 1.2, 2.1]) D.caja('plas', s > 0 ? 0.8 : -0.92, y, 0.12, 0.05, 0.01); } D.caja('placa', -0.7, 0.76, 0.52, 0.11, 0.01); D.caja('plas', 0.05, 1.0, 0.09, 0.22, 0.03); D.caja('rojo', -0.2, 2.36, 0.4, 0.04, 0.01);
      } }; },
    auto: osc => { const e = TIPO.auto, cab = osc ? 'tela' : 'chapa'; return {
      lado(D) {
        D.caja(cab, 1.14, 0.2, 3, 1.86, 0); D.caja('plas', -3.5, 0.2, 7, 0.2, 0); D.pol('plas', [[2.86, 0.2], [3.5, 0.2], [3.5, 0.66], [2.95, 0.6]]);
        // la franja oscura que baja de la ventana de atrás a la cabina, con su hilo naranja
        D.pol('negro', [[-3.2, 2.12], [-1.55, 2.12], [-1.55, 1.42], [-0.6, 1.2], [1.14, 1.0], [1.14, 1.14], [0.62, 1.22], [0.62, 2.12], [1.14, 2.12], [1.14, 1.2], [1.14, 0.94], [-0.7, 1.12], [-2.2, 1.44], [-3.2, 1.44]]); D.lin('naranja', [[-2.2, 1.4], [-0.7, 1.08], [1.14, 0.9]], 0.03);
        D.pol('gris', [[1.9, 2.24], [1.5, 2.24], [0.3, 2.76], [0.7, 2.76]]); D.lin('negro', [[1.9, 2.16], [0.6, 2.2], [-0.4, 2.62], [-3.4, 2.62]], 0.03);
        D.vent(-3.0, 1.52, 1.2, 0.5); D.vent(0.16, 1.5, 0.72, 0.52); D.caja('junta', -0.82, 0.48, 0.74, 2.02, 0.07); D.caja('chapa', -0.8, 0.5, 0.7, 1.98, 0.06); D.vent(-0.56, 1.16, 0.2, 1.06); D.caja('plas', -0.77, 1.12, 0.08, 0.22, 0.03); D.caja('plas', -0.86, 2.56, 0.82, 0.05, 0.02);
        D.lin('junta', [[0.12, 0.52], [0.98, 0.52], [0.98, 0.96], [0.12, 0.96], [0.12, 0.52]], 0.014); D.caja('plas', 0.2, 0.68, 0.06, 0.06, 0.01); D.caja('plas', 0.84, 0.68, 0.06, 0.06, 0.01); D.lin('junta', [[-3.1, 0.6], [-2.5, 0.6], [-2.5, 1.26], [-3.1, 1.26], [-3.1, 0.6]], 0.014); D.cir('plas', -1.06, 1.0, 0.06);
        for (const x of [-2.9, -0.9, 1.0]) D.caja('ambar', x, 0.42, 0.09, 0.05, 0.02); D.lin('junta', [[1.14, 0.4], [1.14, 2.06]], 0.02);
        D.pol('cerco', [[1.3, 1.32], [2.34, 1.32], [1.72, 1.94], [1.3, 1.94]], 0.05); D.pol('luna', [[1.32, 1.34], [2.28, 1.34], [1.7, 1.92], [1.32, 1.92]]); D.lin('cerco', [[1.98, 1.32], [1.98, 1.66]], 0.04); D.lin('junta', [[1.22, 0.46], [1.22, 1.98]], 0.014); D.lin('junta', [[2.36, 1.3], [2.4, 0.98]], 0.014); D.caja('plas', 1.28, 1.14, 0.16, 0.05, 0.02);
        D.pol('faro', [[2.8, 0.88], [3.5, 0.82], [3.5, 1.06], [2.86, 1.12]]); D.caja('rojo', -3.5, 0.72, 0.24, 0.5, 0.02); ruedas(D, e);
      },
      frente(D) {
        D.caja(cab, -1.2, 0.2, 2.4, 1.82, 0); D.pol('plas', [[-0.8, 0.2], [0.8, 0.2], [0.66, 0.6], [-0.66, 0.6]]); D.caja('plas', -1.2, 0.2, 2.4, 0.18, 0);
        D.pol('cerco', [[-0.9, 1.28], [0.9, 1.28], [0.8, 2.0], [-0.8, 2.0]], 0.05); D.pol('luna', [[-0.87, 1.32], [0.87, 1.32], [0.78, 1.96], [-0.78, 1.96]]); D.lin('cerco', [[-0.72, 1.32], [-0.06, 1.41]], 0.025); D.lin('cerco', [[0.05, 1.32], [0.72, 1.41]], 0.025); for (const s of [-1, 1]) D.caja('plas', s > 0 ? 0.2 : -0.62, 1.2, 0.42, 0.03, 0.01);
        D.pol('plata', [[-0.48, 0.68], [0.48, 0.68], [0.58, 1.02], [-0.58, 1.02]], 0.04); D.pol('plas', [[-0.47, 0.69], [0.47, 0.69], [0.56, 1.01], [-0.56, 1.01]]); for (let i = 0; i < 4; i++) D.lin('gris', [[-0.48, 0.74 + i * 0.07], [0.48, 0.74 + i * 0.07]], 0.016);
        for (const s of [-1, 1]) { D.pol('farod', [[s * 0.6, 0.86], [s * 1.0, 0.84], [s * 1.0, 1.1], [s * 0.66, 1.06]]); D.cir('faro', s * 0.74, 0.95, 0.055); D.cir('faro', s * 0.88, 0.97, 0.05); D.caja('plas', s > 0 ? 0.68 : -0.92, 0.5, 0.24, 0.13, 0.04); D.cir('faro', s * 0.8, 0.565, 0.035); } D.caja('placa', -0.26, 0.55, 0.52, 0.11, 0.01);
        // la claraboya grande de encima de la cabina y las dos bandas oscuras
        D.pol('cerco', [[-0.56, 2.28], [0.56, 2.28], [0.68, 2.72], [-0.68, 2.72]], 0.06); D.pol('luna', [[-0.55, 2.3], [0.55, 2.3], [0.66, 2.7], [-0.66, 2.7]]); for (const s of [-1, 1]) D.pol('gris', [[s * 0.78, 2.26], [s * 0.98, 2.26], [s * 1.04, 2.76], [s * 0.84, 2.76]]); D.lin('negro', [[-1.1, 2.17], [1.1, 2.17]], 0.03);
      },
      cola(D) {
        D.caja('plas', -1.2, 0.2, 2.4, 0.4, 0); D.vent(-0.5, 1.5, 1.0, 0.52); D.pol('negro', [[-1.2, 1.44], [-0.62, 1.44], [-0.62, 2.12], [-1.2, 2.12]]); D.pol('negro', [[1.2, 1.44], [0.62, 1.44], [0.62, 2.12], [1.2, 2.12]]); for (const s of [-1, 1]) { D.caja('rojo', s > 0 ? 0.86 : -1.06, 0.72, 0.2, 0.34, 0.03); D.caja('ambar', s > 0 ? 0.86 : -1.06, 1.06, 0.2, 0.12, 0.03); } D.caja('placa', -0.26, 0.68, 0.52, 0.11, 0.01); D.caja('rojo', -0.22, 2.66, 0.44, 0.04, 0.01);
      } }; },
    integral: () => { const e = TIPO.integral; return {
      lado(D) {
        D.caja('plas', -3.5, 0.2, 7, 0.2, 0); D.caja('plata', -3.5, 0.4, 7, 0.3, 0); D.lin('junta', [[-3.5, 0.7], [3.5, 0.7]], 0.014); D.pol('gris', [[-3.5, 1.2], [-1.4, 1.08], [3.4, 1.08], [3.4, 1.14], [-1.4, 1.16], [-3.5, 1.36]]); D.lin('naranja', [[-3.5, 1.14], [-1.4, 1.03], [3.4, 1.03]], 0.02);
        D.pol('cerco', [[1.72, 1.32], [2.86, 1.32], [2.62, 1.98], [1.72, 1.98]], 0.06); D.pol('luna', [[1.76, 1.35], [2.8, 1.35], [2.58, 1.95], [1.76, 1.95]]); D.lin('cerco', [[2.3, 1.32], [2.3, 1.98]], 0.03); D.vent(-0.1, 1.5, 1.1, 0.54); D.vent(-2.9, 1.54, 0.8, 0.46);
        D.caja('junta', -1.12, 0.48, 0.72, 2.0, 0.07); D.caja('chapa', -1.1, 0.5, 0.68, 1.96, 0.06); D.vent(-0.92, 1.6, 0.32, 0.5); D.caja('plas', -1.06, 1.18, 0.09, 0.2, 0.03); D.lin('junta', [[-3.05, 0.76], [-2.2, 0.76], [-2.2, 1.0], [-3.05, 1.0], [-3.05, 0.76]], 0.014); D.lin('junta', [[0.2, 0.44], [1.1, 0.44], [1.1, 0.98], [0.2, 0.98], [0.2, 0.44]], 0.014);
        D.caja('rojo', -3.5, 0.74, 0.26, 0.42, 0.02); D.pol('faro', [[2.92, 0.84], [3.5, 0.8], [3.5, 1.02], [2.98, 1.04]]); for (const x of [-2.8, -0.2, 1.3]) D.caja('ambar', x, 0.54, 0.09, 0.05, 0.02); D.lin('plata', [[-3.4, 2.6], [2.2, 2.6]], 0.04); ruedas(D, e);
      },
      frente(D) {
        D.caja('plas', -1.2, 0.2, 2.4, 0.2, 0); D.caja('plata', -1.2, 0.4, 2.4, 0.18, 0); D.pol('cerco', [[-1.0, 1.24], [1.0, 1.24], [0.96, 2.1], [-0.96, 2.1]], 0.08); D.pol('luna', [[-0.98, 1.28], [0.98, 1.28], [0.94, 2.07], [-0.94, 2.07]]); D.lin('cerco', [[-0.8, 1.27], [-0.05, 1.42]], 0.028); D.lin('cerco', [[0.05, 1.27], [0.82, 1.42]], 0.028);
        D.caja('plas', -0.42, 0.84, 0.84, 0.2, 0.06); for (let i = 0; i < 3; i++) D.lin('plata', [[-0.4, 0.89 + i * 0.05], [0.4, 0.89 + i * 0.05]], 0.012); for (const s of [-1, 1]) { D.caja('farod', s > 0 ? 0.5 : -0.98, 0.8, 0.48, 0.22, 0.09); D.cir('faro', s * 0.64, 0.91, 0.08); D.cir('faro', s * 0.83, 0.91, 0.065); D.cir('faro', s * 0.78, 0.5, 0.045); D.caja('ambar', s > 0 ? 0.86 : -1.0, 0.68, 0.14, 0.05, 0.02); } D.caja('placa', -0.26, 0.5, 0.52, 0.11, 0.01); D.pol('gris', [[-1.1, 2.24], [1.1, 2.24], [1.06, 2.3], [-1.06, 2.3]]);
      },
      cola(D) { D.caja('plas', -1.2, 0.2, 2.4, 0.2, 0); D.caja('plata', -1.2, 0.4, 2.4, 0.3, 0); D.vent(-0.55, 1.5, 1.1, 0.5); for (const s of [-1, 1]) { D.cir('rojo', s * 0.94, 0.86, 0.09); D.cir('ambar', s * 0.94, 1.07, 0.08); D.cir('faro', s * 0.94, 1.25, 0.06); } D.pol('gris', [[-1.2, 1.36], [1.2, 1.36], [1.2, 1.2], [-1.2, 1.2]]); D.caja('placa', -0.26, 0.76, 0.52, 0.11, 0.01); D.caja('rojo', -0.22, 2.62, 0.44, 0.04, 0.01); }
    }; },
    capu: () => { const e = TIPO.capu; return {
      lado(D) {
        D.caja('plas', -3.5, 0.2, 7, 0.2, 0); D.pol('plas', [[2.86, 0.2], [3.5, 0.2], [3.5, 0.66], [2.95, 0.6]]); D.caja('crema', -3.5, 2.5, 7, 0.6, 0); D.lin('junta', [[-3.5, 2.5], [3, 2.5]], 0.014);
        D.pol('tierra', [[-3.5, 1.3], [1.14, 1.3], [2.8, 2.14], [2.8, 2.24], [1.1, 1.38], [-3.5, 1.38]]); D.pol('ocre', [[-3.5, 1.2], [1.14, 1.2], [1.14, 1.26], [-3.5, 1.26]]);
        D.vent(-2.9, 1.56, 0.95, 0.5); D.vent(-0.5, 1.56, 1.1, 0.5); D.vent(1.5, 2.16, 0.62, 0.3); D.caja('junta', -1.62, 0.48, 0.72, 1.92, 0.07); D.caja('chapa', -1.6, 0.5, 0.68, 1.88, 0.06); D.vent(-1.42, 1.62, 0.32, 0.42); D.caja('plas', -1.56, 1.1, 0.09, 0.2, 0.03);
        D.lin('junta', [[-3.0, 0.52], [-2.2, 0.52], [-2.2, 1.1], [-3.0, 1.1], [-3.0, 0.52]], 0.014); D.lin('junta', [[0.1, 0.52], [0.9, 0.52], [0.9, 1.0], [0.1, 1.0], [0.1, 0.52]], 0.014); D.lin('junta', [[1.14, 0.4], [1.14, 1.96]], 0.02);
        D.pol('cerco', [[1.3, 1.28], [2.36, 1.28], [1.82, 1.88], [1.3, 1.88]], 0.05); D.pol('luna', [[1.32, 1.3], [2.3, 1.3], [1.8, 1.86], [1.32, 1.86]]); D.lin('cerco', [[2.02, 1.28], [2.02, 1.6]], 0.04); D.lin('junta', [[1.22, 0.46], [1.22, 1.92]], 0.014); D.lin('junta', [[2.4, 1.26], [2.44, 0.94]], 0.014); D.caja('plas', 1.28, 1.1, 0.16, 0.05, 0.02);
        D.pol('faro', [[2.84, 0.8], [3.5, 0.8], [3.5, 1.0], [2.9, 1.0]]); D.caja('rojo', -3.5, 0.66, 0.24, 0.36, 0.02); for (const x of [-2.6, -0.3]) D.caja('ambar', x, 0.44, 0.09, 0.05, 0.02); ruedas(D, e);
      },
      frente(D) {
        D.caja('plas', -1.2, 0.2, 2.4, 0.4, 0); D.pol('cerco', [[-0.9, 1.24], [0.9, 1.24], [0.8, 1.94], [-0.8, 1.94]], 0.05); D.pol('luna', [[-0.87, 1.28], [0.87, 1.28], [0.78, 1.91], [-0.78, 1.91]]); D.lin('cerco', [[-0.72, 1.28], [-0.06, 1.38]], 0.025); D.lin('cerco', [[0.05, 1.28], [0.72, 1.38]], 0.025);
        D.caja('plas', -0.5, 0.74, 1.0, 0.24, 0.03); for (let i = 0; i < 4; i++) D.lin('gris', [[-0.48, 0.78 + i * 0.05], [0.48, 0.78 + i * 0.05]], 0.012); for (const s of [-1, 1]) { D.caja('faro', s > 0 ? 0.55 : -0.87, 0.76, 0.32, 0.22, 0.03); D.caja('ambar', s > 0 ? 0.88 : -0.99, 0.76, 0.11, 0.22, 0.02); } D.caja('placa', -0.26, 0.48, 0.52, 0.11, 0.01);
        D.caja('crema', -1.3, 2.5, 2.6, 0.6, 0); D.pol('tierra', [[-1.3, 2.12], [1.3, 2.12], [1.3, 2.22], [-1.3, 2.22]]); D.pol('ocre', [[-1.3, 2.28], [1.3, 2.28], [1.3, 2.33], [-1.3, 2.33]]);
      },
      cola(D) { D.caja('plas', -1.2, 0.2, 2.4, 0.38, 0); D.caja('crema', -1.3, 2.5, 2.6, 0.6, 0); D.vent(-0.6, 1.56, 1.2, 0.5); D.pol('tierra', [[-1.2, 1.3], [1.2, 1.3], [1.2, 1.38], [-1.2, 1.38]]); for (let i = 0; i < 6; i++) D.lin('plata', [[0.62, 0.8 + i * 0.28], [0.92, 0.8 + i * 0.28]], 0.03); for (const z of [0.62, 0.92]) D.lin('plata', [[z, 0.7], [z, 2.7]], 0.035); for (const s of [-1, 1]) { D.caja('rojo', s > 0 ? 0.86 : -1.06, 0.62, 0.2, 0.2, 0.03); D.caja('ambar', s > 0 ? 0.86 : -1.06, 0.84, 0.2, 0.1, 0.03); } D.caja('placa', -0.26, 0.68, 0.52, 0.11, 0.01); }
    }; }
  };
  // ---- lo que va aparte: ruedas, espejos, y en el techo la placa solar y las claraboyas
  const placaT = () => canvasTex(256, 512, (c, w, h) => { c.fillStyle = '#c9ced1'; c.fillRect(0, 0, w, h); c.fillStyle = '#0c1424'; c.fillRect(8, 8, w - 16, h - 16); for (let i = 0; i < 4; i++) for (let j = 0; j < 9; j++) { const x = 12 + i * 58.5, y = 12 + j * 54.5, g = c.createLinearGradient(x, y, x + 55, y + 51); g.addColorStop(0, '#16264a'); g.addColorStop(1, '#0b142b'); c.fillStyle = g; c.fillRect(x, y, 55, 51); c.strokeStyle = 'rgba(190,205,225,.35)'; c.lineWidth = 1; for (const q of [14, 28, 42]) { c.beginPath(); c.moveTo(x + q, y); c.lineTo(x + q, y + 51); c.stroke(); } } });
  function extras(n) {
    const e = TIPO[n], y = e.P[e.P.length - 1][0], A = n !== 'camper', w = A ? 1.015 : 1.045, L = [], cil = (r, h, k = 22) => new T.CylinderGeometry(r, r, h, k), caja = (a, b, c) => new T.BoxGeometry(a, b, c), X = [Math.PI / 2, 0, 0], NG = 0x15171a, LL = 0xb4b9bc;
    for (const x of e.ejes) for (const s of [-1, 1]) {
      const z = s * ((A && x < 0 || n === 'integral' ? 1.155 : w) - 0.09); L.push([cil(e.rr, 0.22), NG, [x, e.rr, z], X], [cil(e.rr * 0.68, 0.225), LL, [x, e.rr, z], X], [cil(e.rr * 0.6, 0.23), 0x0c0d0e, [x, e.rr, z], X], [cil(e.rr * 0.2, 0.24, 12), LL, [x, e.rr, z], X]);
      for (let i = 0; i < 6; i++) L.push([caja(0.055, e.rr * 0.62, 0.236), LL, [x + Math.sin(i * Math.PI / 3) * e.rr * 0.34, e.rr + Math.cos(i * Math.PI / 3) * e.rr * 0.34, z], [0, 0, -i * Math.PI / 3]]);
    }
    if (!A) for (const s of [-1, 1]) L.push([caja(0.1, 0.05, 0.2), NG, [1.84, 1.36, s * 1.1]], [caja(0.13, 0.36, 0.2), NG, [1.82, 1.52, s * 1.22]], [caja(0.02, 0.2, 0.16), 0x9fb2bd, [1.75, 1.59, s * 1.22]], [caja(0.02, 0.09, 0.16), 0x9fb2bd, [1.75, 1.42, s * 1.22]]);
    else for (const s of [-1, 1]) { const x = e.esp; L.push([caja(0.1, 0.06, 0.24), NG, [x, 1.38, s * 1.06]], [caja(0.12, 0.32, 0.2), NG, [x, 1.5, s * 1.2]], [caja(0.02, 0.26, 0.16), 0x9fb2bd, [x - 0.065, 1.5, s * 1.2]]); }
    L.push([caja(4.2, 0.3, 1.5), 0x0c0d0e, [0, 0.36, 0]]);   // los bajos
    const clara = (x, a, b) => L.push([caja(a + 0.1, 0.07, b + 0.1), 0xe9ecec, [x, y + 0.02, 0]], [caja(a, 0.09, b), 0x59646b, [x, y + 0.055, 0]], [caja(a * 0.8, 0.12, b * 0.8), 0x6d7a82, [x, y + 0.06, 0]]);
    for (const [x, a] of e.cl) clara(x, a, a); if (!A) L.push([caja(3.1, 0.13, 0.13), 0x2b2f33, [-0.85, 2.44, 1.0]], [cil(0.03, 0.12, 8), 0xe9ecec, [0.62, y - 0.02, 0.66]], [cil(0.16, 0.05), 0xe9ecec, [0.62, y + 0.06, 0.66]]);
    for (const dz of [-0.36, 0.36]) L.push([caja(1.3, 0.03, 0.03), 0xc3c8cb, [e.sol, y + 0.03, dz * 0.9]]);
    return mergeParts(L);
  }

  // el portabicis de la trasera, con dos bicis (la camper blanca)
  function bicis() {
    const L = [], tubo = (a, b, r, c) => { const A = V3(...a), B = V3(...b), d = B.clone().sub(A), l = d.length(), q = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(UP, d.normalize())); L.push([new T.CylinderGeometry(r, r, l, 7), c, A.add(B).multiplyScalar(0.5).toArray(), [q.x, q.y, q.z]]); };
    for (const s of [-1, 1]) { tubo([-2.76, 0.75, s * 0.5], [-2.76, 1.75, s * 0.5], 0.018, 0x2b2f33); tubo([-2.76, 0.78, s * 0.5], [-3.2, 0.74, s * 0.5], 0.018, 0x2b2f33); tubo([-2.76, 1.6, s * 0.3], [-3.15, 1.5, s * 0.3], 0.014, 0x2b2f33); }
    [[-2.92, 0xb3262a, 1], [-3.12, 0x2f6f9e, -1]].forEach(([x, c, k]) => {
      tubo([x, 0.76, -0.85], [x, 0.76, 0.85], 0.022, 0x2b2f33); const y = 1.1, P = (z, h) => [x, y + h, z * k]; for (const z of [-0.52, 0.52]) { L.push([new T.TorusGeometry(0.31, 0.022, 6, 26), 0x17191b, P(z, 0), [0, Math.PI / 2, 0]]); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 6; tubo(P(z - Math.cos(a) * 0.3, -Math.sin(a) * 0.3), P(z + Math.cos(a) * 0.3, Math.sin(a) * 0.3), 0.003, 0xb9bec2); } }
      for (const [a, b] of [[[-0.05, -0.02], [-0.17, 0.42]], [[-0.05, -0.02], [0.34, 0.36]], [[-0.14, 0.36], [0.33, 0.44]], [[-0.52, 0], [-0.05, -0.02]], [[-0.52, 0], [-0.14, 0.36]], [[0.52, 0], [0.32, 0.5]]]) tubo(P(...a), P(...b), 0.017, c); L.push([new T.BoxGeometry(0.13, 0.04, 0.24), 0x17191b, P(-0.18, 0.47)]); tubo([x - 0.09, y + 0.54, 0.32 * k], [x + 0.09, y + 0.54, 0.32 * k], 0.014, 0x17191b);
    }); return mergeParts(L);
  }

  // =====================================================================================
  //  EL SUELO Y LAS PLAZAS. Lo llama buildCalles (calles.js)
  // =====================================================================================
  function pon(asfalto, raya) {
    const tierra = canvasTex(512, 512, c => { c.fillStyle = '#a39a8f'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 30000; i++) { const g = 110 + Math.random() * 110 | 0, q = 1 + Math.random() * 2.4; c.fillStyle = `rgba(${g},${g * 0.95 | 0},${g * 0.87 | 0},.3)`; c.fillRect(Math.random() * 512, Math.random() * 512, q, q); } for (let i = 0; i < 26; i++) { const x = Math.random() * 512, y = Math.random() * 512, q = 30 + Math.random() * 90, g = c.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, `rgba(${Math.random() < 0.5 ? '96,88,78' : '196,186,170'},.22)`); g.addColorStop(1, 'rgba(120,110,100,0)'); c.fillStyle = g; c.fillRect(x - q, y - q, 2 * q, 2 * q); } }, { repeat: true });
    for (const P of [POL, PB, PD, ...PLAZAS.CALLES]) suelo(P, asfalto, 4);
    const mt = MAT(0xffffff, 0.98, 0, { map: tierra, envMapIntensity: 0.4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    for (const P of [PC, PE]) suelo(P, mt, 4);
    tapia();
    // los troncos que marcan el borde del de tierra
    { const L = []; for (const [i, j] of [[0, 1], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13], [13, 14]]) { const [a, b] = PC[i], [c, d] = PC[j], l = Math.hypot(c - a, d - b), h = -Math.atan2(d - b, c - a); for (let q = 1.2; q < l - 1; q += 2.4) { const x = a + (c - a) * q / l, z = b + (d - b) * q / l; L.push({ x, y: gH0(x, z) + 0.17, z, ry: h }); } } inst(new T.BoxGeometry(2.1, 0.3, 0.24), MAT(0xb8a184, 0.95), L, world); }
    resto(raya);
  }
  function tapia() {   // la del fondo, con sus pintadas
    const A = eb(-2, LIN(-2) + 3.3), B = eb(33, LIN(33) + 3.3), L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    const TXT = [['MAR', '#e2603a', '#1c2f5a'], ['OLAS', '#37a3c8', '#0f2230'], ['¡SURF!', '#f2c230', '#8a1f3a'], ['PUERTO', '#6fbf5a', '#17301a'], ['LEVANTE', '#d44a86', '#f4f0e6'], ['SAL Y SOL', '#8a62c4', '#1a1226'], ['VERANO', '#f08a2c', '#27303a']];
    const map = canvasTex(2048, 128, (c, w, h) => {
      c.fillStyle = '#cfc6b4';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 500; i++) {
        c.fillStyle = `rgba(${Math.random() < 0.5 ? '110,98,82' : '236,230,218'},.12)`;
        c.fillRect(Math.random() * w, Math.random() * h, 20 + Math.random() * 60, 4 + Math.random() * 22);
      }
      c.textBaseline = 'middle';
      c.lineJoin = 'round';
      TXT.forEach(([t, a, b], i) => {
        c.save();
        c.translate(60 + i * 285, 70);
        c.rotate((i % 2 ? 1 : -1) * 0.04);
        c.font = `italic 900 ${78 - 3 * t.length}px Impact, Arial`;
        c.lineWidth = 14;
        c.strokeStyle = b;
        c.strokeText(t, 0, 0, 240);
        c.fillStyle = a;
        c.fillText(t, 0, 0, 240);
        c.restore();
      });
    }), x = (A[0] + B[0]) / 2, z = (A[1] + B[1]) / 2, liso = MAT(0xb9b09e, 0.95), pi = MAT(0xffffff, 0.95, 0, { map }), m = new T.Mesh(new T.BoxGeometry(L, 2.3, 0.2), [liso, liso, liso, liso, pi, pi]);
    m.position.set(x, gH0(x, z) + 0.95, z);
    m.rotation.y = -Math.atan2(B[1] - A[1], B[0] - A[0]);
    m.castShadow = m.receiveShadow = true;
    world.add(m);
    for (let q = 0; q <= L; q += 0.6) OBST.push([A[0] + (B[0] - A[0]) * q / L, A[1] + (B[1] - A[1]) * q / L, 0.34]);
    OBST.push([SURF.x, SURF.z, 0.4]);
  }
  function suelo(POL, asfalto, K, sube = 0, uv = 7) {
    const G = new Geo(), n = POL.length, F = T.ShapeUtils.triangulateShape(POL.map(p => new T.Vector2(...p)), []), alto = (x, z) => gH0(x, z) + 0.052 + sube;
    const parte = (a, b, c, k) => { if (k) { const m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], d = m(a, b), e = m(b, c), f = m(c, a); parte(a, d, f, k - 1); parte(d, b, e, k - 1); parte(f, e, c, k - 1); parte(d, e, f, k - 1); return; } const s = G.p.length / 3; for (const [x, z] of [a, b, c]) G.v(x, alto(x, z), z, 0, 1, 0, x / uv, z / uv); G.i.push(s, ...((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0 ? [s + 2, s + 1] : [s + 1, s + 2])); };
    for (const f of F) parte(POL[f[0]], POL[f[1]], POL[f[2]], K); const m = new T.Mesh(G.build(), asfalto); m.receiveShadow = true; world.add(m);
  }
  function resto(raya) {
    // las rayas: una a cada lado de cada plaza y la del fondo de la fila
    const seg = ([a, b], [c, d]) => { const l = Math.hypot(c - a, d - b), N = Math.ceil(l / 1.2); for (let i = 0; i < N; i++) raya(a + (c - a) * (i + 0.5) / N, b + (d - b) * (i + 0.5) / N, Math.atan2(d - b, c - a), l / N / 2, 0.05); };
    for (const f in FILA) { const h = rumbo(f), c = Math.cos(h), s = Math.sin(h), Q = FILA[f], paso = i => { const a = at(...Q[Math.max(0, i - 1)]), b = at(...Q[Math.min(Q.length - 1, Math.max(0, i - 1) + 1)]); return [(b[0] - a[0]) / 2, (b[1] - a[1]) / 2]; }; for (let i = 0; i <= Q.length; i++) { const [px, pz] = paso(i), q = at(...Q[Math.min(i, Q.length - 1)]), k = i < Q.length ? -1 : 1, x = q[0] + px * k, z = q[1] + pz * k; seg([x - c * 2.4, z - s * 2.4], [x + c * 2.4, z + s * 2.4]); } }
    for (const [a, b] of [...RAY, ...PLAZAS.RAYAS]) seg(a, b); for (const [a, b] of [[[991.5, 290.5], [1011, 295.5]], [[995, 290.5], [1009, 296.5]], [[1000, 291], [1011.5, 293]]]) seg(a, b);
    // ---- autocaravanas y campers (los coches los pone calles.js con los demás). Las de los dos parkings nuevos, con menos detalle de lejos
    const y = o => { let a = -9; for (const u of [-1, 0, 1]) a = Math.max(a, gH0(o.x + Math.cos(o.h) * u * o.l * 0.6, o.z + Math.sin(o.h) * u * o.l * 0.6)); return a + 0.055; }, L = AUTOS.filter(o => o.k in TIPO).map(o => ({ ...o, y: y(o), ry: -o.h })), sm = !IS_MOBILE, xm = MAT(0xffffff, 0.45, 0.1, { vertexColors: true }), pm = MAT(0xffffff, 0.15, 0.1, { map: placaT() }), PI = {};
    inst(bicis(), xm, [{ ...L.find(o => o.v), c: 0xffffff }], world, sm);
    const cerca = (m, l) => { const x = l.reduce((a, o) => a + o.x, 0) / l.length, z = l.reduce((a, o) => a + o.z, 0) / l.length; m.visible = false; URB.near.push([m, x, z, IS_MOBILE ? 95 : 190]); };
    for (const k in TIPO) {
      const g = cuerpo(TIPO[k]), gn = cuerpo(TIPO[k], IS_MOBILE ? 4 : 2), gl = cuerpo(TIPO[k], 9), ex = extras(k), top = TIPO[k].P[TIPO[k].P.length - 1][0], ps = new T.PlaneGeometry(0.72, 1.36); ps.rotateX(-Math.PI / 2); ps.rotateY(Math.PI / 2); ps.translate(TIPO[k].sol, top + 0.062, 0);
      const grupos = {}; for (const o of L) if (o.k === k) (grupos[(k === 'camper' ? o.v : o.c) + '|' + (!o.n ? 0 : o.x < 1050 ? 1 : o.x < 1170 ? 2 : 3)] ||= []).push(o);
      for (const id in grupos) {
        const [v, sitio] = id.split('|'), l = grupos[id].map(o => k === 'camper' ? o : { ...o, c: 0xffffff }), w = l.map(o => ({ ...o, c: 0xffffff })), M = PI[k + v] ||= pinta(TIPO[k], DIB[k](+v));
        if (sitio === '0' && !IS_MOBILE) { inst(g, M, l, world, sm); inst(ex, xm, w, world, sm); inst(ps, pm, w, world); } else { inst(gl, M, l, world); cerca(inst(gn, M, l, world, sm), l); cerca(inst(ex, xm, w, world, sm), l); cerca(inst(ps, pm, w, world), l); }
      }
    }
  }
  return { SURF, PD, PE, COL, LIN, eb, SITIO: AUTOS.find(o => o.k === 'venta'), cuerpo, hoja, POL, PB, PC, enPol, dentro, AUTOS, FILA, at, uv, pon, suelo };
})();
