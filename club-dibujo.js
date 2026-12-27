'use strict';
// =====================================================================================
//  EL NÁUTICO, lo que se ve del recinto: el muro blanco con su valla, el espaldón del dique, las puertas abiertas, el patio de hormigón, la terraza
//  de losa de barro con sus mesas, los toldos azules, los kayaks, las porterías del césped y las marcas de la calzada.
//  Por dónde va cada cosa está en club.js; los muelles, los barcos y las marquesinas, en nautico.js.
// =====================================================================================
const CLUBD = (() => {
  const g = new T.Group(), { Y } = CLUB, B = (w, h, d) => new T.BoxGeometry(w, h, d), C = (a, b, h, n = 8) => new T.CylinderGeometry(a, b, h, n);
  world.add(g);
  const mota = (c, n, v) => { for (let i = 0; i < n; i++) { const k = v + Math.random() * 60 | 0; c.fillStyle = `rgba(${k},${k - 4},${k - 14},.3)`; c.fillRect(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 4, 1 + Math.random() * 3); } };
  const conc = canvasTex(512, 512, c => {
    c.fillStyle = '#b4b0a5'; c.fillRect(0, 0, 512, 512); mota(c, 6000, 140);
    c.strokeStyle = 'rgba(70,66,58,.45)'; c.lineWidth = 3; c.strokeRect(0, 0, 512, 512);
  }, { repeat: true });
  const barro = canvasTex(512, 512, c => {
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      const k = 0.94 + Math.random() * 0.1;
      c.fillStyle = `rgb(${206 * k | 0},${158 * k | 0},${124 * k | 0})`; c.fillRect(i * 64, j * 64, 64, 64);
      c.strokeStyle = 'rgba(120,84,60,.35)'; c.lineWidth = 2; c.strokeRect(i * 64, j * 64, 64, 64);
    }
    mota(c, 2500, 130);
  }, { repeat: true });

  // ---- suelos: a filas de un metro, desde el muro hasta donde ya hay calzada, acera o muelle
  const tapa = (x, z, ac) => { const c = URB.cls(x, z); return marAt(x, z) > 0 || c === 1 || !ac && c === 2; };
  const suelo = (map, k, alza, filas) => {
    const G = new Geo();
    for (const F of filas) {
      const s = G.p.length / 3;
      // la última de cada fila se mete por debajo de la calzada o del muelle, para que no se vea el corte
      const n = F.length / 2, bajo = i => F.tope && i % n === n - 1;
      F.forEach(([x, z], i) => G.v(x, bajo(i) ? gH0(x, z) - 0.04 : groundH(x, z) + alza, z, 0, 1, 0, x / k, z / k));
      const [a, b, c] = [F[0], F[n], F[1]], gira = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) < 0;   // que la cara buena mire arriba
      for (let i = 0; i < n - 1; i++) if (gira) G.quad(s + i, s + i + 1, s + n + i + 1, s + n + i); else G.quad(s + i, s + n + i, s + n + i + 1, s + i + 1);
    }
    const m = new T.Mesh(G.build(), MAT(0xffffff, 0.93, 0, { map, envMapIntensity: 0.6, polygonOffset: true, polygonOffsetFactor: -0.5, polygonOffsetUnits: -1 }));
    m.material.userData.muelle = true;
    m.receiveShadow = true;
    g.add(m);
  };
  const fila = (z, lado, ac, tope = 40) => {   // lado 1: desde el muro de levante hacia dentro; -1: desde el de poniente
    const e0 = CLUB.lim(z)[lado > 0 ? 1 : 0], e1 = CLUB.lim(z + 1)[lado > 0 ? 1 : 0];
    if (e0 === null || e1 === null) return null;
    let w = 0.5;
    while (w < tope && !tapa(e0 - lado * w, z + 0.5, ac)) w += 0.5;
    if (w < 1.5) return null;
    const n = Math.max(1, Math.round(w / 2)), F = [];
    F.tope = w < tope;
    for (const [e, q] of [[e0, z], [e1, z + 1]]) {
      for (let i = 0; i <= n; i++) F.push([e - lado * w * i / n, q]);
      if (F.tope) F.push([e - lado * (w + 1.2), q]);
    }
    return F;
  };
  const H = [], TE = [];
  for (let z = -188; z < -11; z++) {
    if (z < -58) H.push(fila(z, 1)); else if (z < -31) TE.push(fila(z, 1, true, 31));
    H.push(fila(z, -1));
  }
  for (let x = -732; x < -468; x++) {   // la calle del dique, entre el muelle y el espaldón
    const a = CLUB.fondo(x), b = CLUB.fondo(x + 1);
    let w = 0.5;
    while (w < 18 && marAt(x + 0.5, a + w) !== 2) w += 0.5;
    if (w > 1 && w < 18) { const n = Math.ceil(w / 3), F = []; F.tope = true; for (const [e, q] of [[a, x], [b, x + 1]]) { for (let i = 0; i <= n; i++) F.push([q, e + w * i / n]); F.push([q, e + w + 1.2]); } H.push(F); }
  }
  suelo(conc, 5, 0.03, H.filter(Boolean));
  suelo(barro, 3.2, 0.035, TE.filter(Boolean));

  // ---- los muros y las vallas, a tramos de tres metros como mucho
  const muro = [], tapeta = [], diq = [], poste = [], malla = [], verde = [], postV = [];
  for (const { k, p } of CLUB.LINEAS) for (let i = 1; i < p.length; i++) {
    const [a, b] = p[i - 1], [c, d] = p[i], L = Math.hypot(c - a, d - b), n = Math.max(1, Math.round(L / 3)), ry = -Math.atan2(d - b, c - a), l = L / n;
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n, x = a + (c - a) * t, z = b + (d - b) * t, o = { x, z, ry, sx: l + 0.04 }, px = a + (c - a) * j / n, pz = b + (d - b) * j / n;
      if (k === 'dique') { diq.push({ ...o, sx: l + 0.3, y: Y - 0.4 + 1.25, sy: 2.5 }); continue; }
      if (groundC(x, z) === G_.BUILD) continue;
      if (k === 'muro') {
        muro.push({ ...o, sx: l + 0.12, y: Y - 0.25, sy: 2.1 });   // por fuera baja hasta la arena
        tapeta.push({ ...o, sx: l + 0.16, y: Y + 0.83 });
        malla.push({ ...o, y: Y + 0.86 + 0.5 });
        poste.push({ x: px, y: Y + 0.86 + 0.53, z: pz });
        if (j === n - 1 && i === p.length - 1) poste.push({ x: c, y: Y + 1.39, z: d });
      } else {
        const h = gH0(x, z);
        verde.push({ ...o, y: h + 1 });
        postV.push({ x: px, y: gH0(px, pz) + 1.05, z: pz });
      }
    }
  }
  const reja = (col, cols, rows) => canvasTex(512, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h); c.fillStyle = col;
    for (let i = 0; i <= cols; i++) c.fillRect(i * w / cols - 2, 0, 4, h);
    for (let j = 0; j <= rows; j++) c.fillRect(0, clamp(j * h / rows - 3, 0, h - 6), w, 6);
  });
  const tela = map => MAT(0xffffff, 0.5, 0.2, { map, transparent: true, depthWrite: false, side: T.DoubleSide });
  inst(B(1, 1, 0.3), MAT(0xf0ece2, 0.9), muro, g, true);
  inst(B(1, 0.08, 0.42), MAT(0xffffff, 0.8), tapeta, g);
  inst(B(1, 1, 0.7), MAT(0xb7b2a6, 0.95, 0, { map: conc }), diq, g, true);
  inst(new T.PlaneGeometry(1, 1), tela(reja('#f4f5f3', 24, 3)), malla, g);
  inst(C(0.035, 0.035, 1.08), MAT(0xf4f5f3, 0.45, 0.2), poste, g);
  inst(new T.PlaneGeometry(1, 2), tela(reja('#3f6b4c', 30, 10)), verde, g);
  inst(C(0.04, 0.04, 2.1), MAT(0x3f6b4c, 0.5, 0.2), postV, g);

  // ---- las puertas, abiertas de par en par hacia dentro
  const hoja = (w, h) => {
    const P = [[B(w, 0.07, 0.06), 0xf4f5f3, [w / 2, 0.14, 0]], [B(w, 0.07, 0.06), 0xf4f5f3, [w / 2, h, 0]], [B(w, 0.05, 0.05), 0xf4f5f3, [w / 2, h * 0.55, 0]]];
    for (let x = 0.03; x <= w; x += w > 3 ? 0.17 : 0.15) P.push([B(0.03, h - 0.14, 0.03), 0xf4f5f3, [Math.min(x, w - 0.03), h / 2 + 0.07, 0]]);
    return mergeParts(P);
  };
  const blanco = MAT(0xffffff, 0.45, 0.2, { vertexColors: true });
  function puerta(x, z, a, m, h, abre) {   // a: rumbo de la línea de la puerta; abre: hacia qué lado
    const o = new T.Group();
    o.position.set(x, Math.max(gH0(x, z), Y), z);
    o.rotation.y = -a;
    g.add(o);
    for (const s of [-1, 1]) {
      const p = new T.Mesh(mergeParts([[B(0.46, h + 0.5, 0.46), 0xf0ece2, [0, (h + 0.5) / 2 - 0.2, 0]], [B(0.6, 0.1, 0.6), 0xffffff, [0, h + 0.34, 0]]]), MAT(0xffffff, 0.85, 0, { vertexColors: true }));
      p.position.x = s * (m + 0.1);
      const e = new T.Mesh(hoja(m - 0.25, h - 0.1), blanco);
      e.position.set(s * (m - 0.15), 0, abre * 0.2);
      e.rotation.y = s > 0 ? -Math.PI / 2 * abre - 0.12 * abre + (abre > 0 ? 0 : 0) : -Math.PI / 2 * abre + 0.12 * abre;
      p.castShadow = e.castShadow = true;
      o.add(p, e);
      const px = x + Math.cos(a) * s * (m + 0.1), pz = z + Math.sin(a) * s * (m + 0.1), q = m - 0.3;
      OBST.push([px, pz, 0.35]);
      for (let t = 0.6; t < q; t += 0.6) OBST.push([px - Math.sin(a) * abre * t, pz + Math.cos(a) * abre * t, 0.12]);
    }
    return o;
  }
  const PP = CLUB.PERROS, A = Math.atan2(25.9, 3.2);
  puerta(PP.x, PP.z, A, PP.m, 1.75, 1);
  puerta(CLUB.PUERTA[0].x, CLUB.PUERTA[0].z + 0.4, 0, CLUB.PUERTA[0].m + 0.1, 2, -1);
  puerta(CLUB.PUERTA[1].x, CLUB.PUERTA[1].z, 0.4, CLUB.PUERTA[1].m, 2, -1);
  {   // el cartel de la puerta de la playa, por los dos lados
    const t = canvasTex(512, 160, (c, w, h) => {
      c.fillStyle = '#1f5f8f'; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = 8; c.strokeRect(8, 8, w - 16, h - 16);
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 58px Arial'; c.fillText('PLAYA DE PERROS', w / 2, h / 2 + 3, w - 50);
    }), u = [Math.cos(A), Math.sin(A)];
    for (const s of [0, 1]) {
      const o = new T.Mesh(new T.PlaneGeometry(1.5, 0.47), MAT(0xffffff, 0.6, 0, { map: t }));
      o.position.set(PP.x + u[0] * -4.1 + (s ? 0.25 : -0.25), Y + 0.45, PP.z + u[1] * -4.1);
      o.rotation.y = -A + (s ? Math.PI : 0);
      g.add(o);
    }
  }

  // ---- la terraza: nueve mesas largas con sus sillas blancas y dos sombrillas cuadradas junto al muro
  const mesa = [], silla = [], ang = 0.135, en = (u, v) => [-453 + u * Math.cos(ang) + v * Math.sin(ang), -49.5 - u * Math.sin(ang) + v * Math.cos(ang)];
  const alto = (x, z) => groundH(x, z) + 0.035;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const [x, z] = en(-12 + i * 6.6, -3.2 + j * 3.2);
    mesa.push({ x, y: alto(x, z), z, ry: ang });
    for (let q = -2; q < 2.1; q += 0.67) for (const s of [-1, 1]) { const [a, b] = en(-12 + i * 6.6 + q, -3.2 + j * 3.2 + s * 0.72); silla.push({ x: a, y: alto(a, b), z: b, ry: ang + (s > 0 ? 0 : Math.PI) }); }
    for (const q of [-1.8, -0.6, 0.6, 1.8]) OBST.push([...en(-12 + i * 6.6 + q, -3.2 + j * 3.2), 0.75]);
  }
  const vc = MAT(0xffffff, 0.6, 0, { vertexColors: true });
  inst(mergeParts([[B(4.6, 0.05, 0.9), 0xfafaf7, [0, 0.74, 0]], [B(4.62, 0.2, 0.92), 0xf2f1ec, [0, 0.66, 0]], ...[-2, 0, 2].flatMap(x => [-0.35, 0.35].map(z => [B(0.06, 0.6, 0.06), 0xd9dbda, [x, 0.3, z]]))]), vc, mesa, g, true);
  inst(mergeParts([[B(0.42, 0.04, 0.42), 0xffffff, [0, 0.45, 0]], [B(0.42, 0.42, 0.04), 0xffffff, [0, 0.68, 0.2]], ...[-0.18, 0.18].flatMap(x => [-0.18, 0.18].map(z => [B(0.035, 0.45, 0.035), 0xf0f0ee, [x, 0.22, z]]))]), vc, silla, g);
  const somb = [[-438.6, -58.6], [-438.2, -53.6]].map(([x, z]) => { OBST.push([x, z, 0.3]); return { x, y: alto(x, z), z, ry: ang }; });
  inst(mergeParts([[C(0.05, 0.05, 2.7), 0xe8e4da, [0, 1.35, 0]], [B(0.8, 0.12, 0.8), 0xb9b4a8, [0, 0.06, 0]], [new T.ConeGeometry(2.85, 0.75, 4), 0xd8b98a, [0, 2.75, 0], [0, Math.PI / 4, 0]]]), MAT(0xffffff, 0.8, 0, { vertexColors: true, flatShading: true }), somb, g, true);

  // ---- los dos toldos azules junto a las casetas y los kayaks apoyados en el muro
  {
    const P = [], z0 = -70.5, x0 = -446.5;
    for (const [dx, dz] of [[0, 0], [5.1, 0]]) {
      P.push([B(4.9, 0.05, 5.2), 0x1f62ae, [dx, 2.7, dz], [0.09, 0, 0]]);
      for (const a of [-2.35, 2.35]) for (const b of [-2.45, 2.45]) P.push([C(0.045, 0.045, 2.7), 0xdfe2e2, [dx + a, 1.35, dz + b]]);
    }
    const o = new T.Mesh(mergeParts(P), MAT(0xffffff, 0.75, 0.05, { vertexColors: true, side: T.DoubleSide }));
    o.position.set(x0, Y, z0 - 34);
    o.rotation.y = 0.135;
    o.castShadow = o.receiveShadow = true;
    g.add(o);
    for (const a of [-2.35, 2.35, 7.45]) for (const b of [-2.45, 2.45]) OBST.push([x0 + a * Math.cos(0.135) + b * Math.sin(0.135), z0 - 34 - a * Math.sin(0.135) + b * Math.cos(0.135), 0.12]);
    const K = new T.SphereGeometry(1, 14, 8), kay = [];
    for (const [i, c] of [0xe23b2a, 0xf0c22c, 0x2f8f5a, 0xe23b2a, 0x2f79c0].entries()) kay.push({ x: -441.4 - i * 0.12, y: Y + 0.22, z: -66 + i * 1.05, ry: 0.13, sx: 1.75, sy: 0.2, sz: 0.36, c });
    inst(K, MAT(0xffffff, 0.45), kay, g, true);
    for (const k of kay) for (const d of [-1.1, 0, 1.1]) OBST.push([k.x + d, k.z, 0.35]);
  }
  // ---- el campo de césped: líneas blancas y dos porterías pequeñas
  {
    const arco = mergeParts([[B(0.08, 1.9, 0.08), 0xffffff, [0, 0.95, -1.5]], [B(0.08, 1.9, 0.08), 0xffffff, [0, 0.95, 1.5]], [B(0.08, 0.08, 3.08), 0xffffff, [0, 1.9, 0]],
      [B(0.05, 0.05, 3), 0xffffff, [-1, 0.05, 0]], [C(0.03, 0.03, 2.1), 0xffffff, [-0.5, 0.97, -1.5], [0, 0, -0.49]], [C(0.03, 0.03, 2.1), 0xffffff, [-0.5, 0.97, 1.5], [0, 0, -0.49]]]);
    const L = [[-497, -36.5, 0.13 + Math.PI], [-477, -39, 0.13]].map(([x, z, ry]) => { for (const s of [-1.5, 1.5]) OBST.push([x + Math.sin(ry) * s, z + Math.cos(ry) * s, 0.12]); return { x, y: groundH(x, z), z, ry: ry + Math.PI }; });
    inst(arco, vc, L, g, true);
  }

  // ---- la calzada: eje a trazos, flechas y el bordillo a cuadros blancos y negros del muelle
  const M = new Geo(), N_ = new Geo();
  const raya = (G, x, z, a, l, w, y = 0.075) => {
    const c = Math.cos(a), s = Math.sin(a), k = G.p.length / 3;
    for (const [u, v] of [[-l, -w], [-l, w], [l, w], [l, -w]]) { const X = x + c * u - s * v, Z = z + s * u + c * v; G.v(X, groundH(X, Z) + y, Z, 0, 1, 0, 0, 0); }
    G.quad(k, k + 1, k + 2, k + 3);
  };
  const flecha = (x, z, a) => {
    raya(M, x - Math.cos(a) * 0.6, z - Math.sin(a) * 0.6, a, 1.3, 0.09);
    const c = Math.cos(a), s = Math.sin(a), k = M.p.length / 3;
    for (const [u, v] of [[0.6, -0.42], [0.6, 0.42], [2, 0]]) { const X = x + c * u - s * v, Z = z + s * u + c * v; M.v(X, groundH(X, Z) + 0.075, Z, 0, 1, 0, 0, 0); }
    M.i.push(k, k + 1, k + 2);
  };
  const Q = SILES.q, borde = [[Q[12], Q[11]], [Q[11], Q[10]], [Q[12], Q[13]]];   // el muelle de tierra, el de levante y el de poniente
  for (const [i, [p, q]] of borde.entries()) {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]), u = (q[0] - p[0]) / L, v = (q[1] - p[1]) / L, s = i === 0 ? 1 : i === 1 ? 1 : -1, n = [-v * s, u * s], a = Math.atan2(v, u), OF = [6.3, 5.2, 4.6][i], EJ = [10.6, 9.6, 9][i];
    for (let t = OF, k = 0; t < L - OF; t += 0.8, k++) { const x = p[0] + u * t + n[0] * OF, z = p[1] + v * t + n[1] * OF; raya(k % 2 ? M : N_, x, z, a, 0.4, 0.17, 0.085); }
    for (let t = 12; t < L - 8; t += 7) raya(M, p[0] + u * t + n[0] * EJ, p[1] + v * t + n[1] * EJ, a, 1.4, 0.06);
    for (const f of [0.3, 0.72]) for (const [o, w] of [[-1.8, 0], [1.8, Math.PI]]) flecha(p[0] + u * L * f + n[0] * (EJ + o), p[1] + v * L * f + n[1] * (EJ + o), a + w);
  }
  const pinta = (G, c) => { const m = new T.Mesh(G.build(), MAT(c, 0.85, 0, { side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })); m.receiveShadow = true; g.add(m); };
  pinta(M, 0xf0f0ea);
  pinta(N_, 0x1d1e20);
  return { g, raya, flecha };
})();
