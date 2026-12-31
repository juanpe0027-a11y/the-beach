'use strict';
// =====================================================================================
//  LAS FURGONETAS DE SURF: cinco, cada una de un tipo, en el aparcamiento de la travesía, junto a la del surfista (rotondas.js), y su gente
//  preparando las tablas: encerándolas en los caballetes o de rodillas, y rascándoles la cera vieja. Nadie habla ni te mira: van a lo suyo.
//  Las carrocerías, en furgos-chapa.js. Todo se hace al acercarse, una cosa cada vez, y se deja de dibujar de lejos.
// =====================================================================================
const FURGOS = (() => {
  const { SURF, LIN, eb } = APARCA, HU = Math.atan2(-0.396, 0.918), VC = { vertexColors: true };   // HU: el rumbo de la calle
  const V_ = (a, b, c) => new T.Vector3(a, b, c), X90 = [Math.PI / 2, 0, 0];

  // ---- piezas curvas
  const tubo = (P, r, n = 4 * P.length, k = 8) => new T.TubeGeometry(new T.CatmullRomCurve3(P.map(p => V_(...p)), false, 'catmullrom', 0.2), n, r, k);
  const barra = (a, b, r) => tubo([a, a.map((v, i) => (v + b[i]) / 2), b], r, 2);
  function blando(a, b, c, r = 0.05) {   // una caja de cantos redondos
    const s = new T.Shape(), x = a / 2 - r, y = b / 2 - r; r = Math.min(r, a / 2 - 0.001, b / 2 - 0.001);
    s.moveTo(-x, -b / 2); s.lineTo(x, -b / 2); s.quadraticCurveTo(a / 2, -b / 2, a / 2, -y); s.lineTo(a / 2, y); s.quadraticCurveTo(a / 2, b / 2, x, b / 2);
    s.lineTo(-x, b / 2); s.quadraticCurveTo(-a / 2, b / 2, -a / 2, y); s.lineTo(-a / 2, -y); s.quadraticCurveTo(-a / 2, -b / 2, -x, -b / 2);
    const q = Math.min(r * 0.5, c * 0.3), g = new T.ExtrudeGeometry(s, { depth: c - 2 * q, bevelEnabled: true, bevelThickness: q, bevelSize: q, bevelOffset: -q, bevelSegments: 3, curveSegments: 5 });
    g.translate(0, 0, -c / 2 + q);
    return g;
  }
  const torno = (P, n = 30) => new T.LatheGeometry(P.map(p => new T.Vector2(...p)), n);

  // =====================================================================================
  //  LAS TABLAS: ocho dibujos en una sola hoja, así todas las de las bacas y las del suelo son un mismo dibujo
  // =====================================================================================
  const MODELO = [   // [media eslora, media anchura, punta: 0 fina, 1 redonda, quillas]
    [1.42, 0.285, 1, 1], [0.93, 0.25, 0, 3], [1.36, 0.28, 1, 1], [1.02, 0.265, 0.35, 3], [0.9, 0.262, 0.2, 3], [1.4, 0.285, 1, 1], [1.12, 0.27, 0.6, 3], [0.95, 0.25, 0, 3]];
  const PINTA = [['#f1e6c8', '#c9543a', '#2d6f86'], ['#f7f6f1', '#2b9db0', '#f2c545'], ['#7fc4bb', '#f4efdf', '#e2703a'], ['#f4c23c', '#ffffff', '#b5342a'],
    ['#fbfaf6', '#e4573d', '#23313d'], ['#d9a86a', '#6b3f22', '#f1e4c5'], ['#f2efe6', '#355f8c', '#8cc0d6'], ['#33414a', '#f0e9d8', '#e59a33']];
  let atlas = null, dorso = null;
  const hojaTablas = () => atlas ||= MAT(0xffffff, 0.24, 0, { map: canvasTex(1024, 1024, c => PINTA.forEach(([a, b, d], i) => {
    const y = i * 128, w = 1024, h = 128;
    c.save(); c.beginPath(); c.rect(0, y, w, h); c.clip(); c.translate(0, y); c.fillStyle = a; c.fillRect(0, 0, w, h);
    const onda = (col, x0, g, k) => { c.strokeStyle = col; c.lineWidth = g; c.beginPath(); for (let q = 0; q <= 20; q++) c[q ? 'lineTo' : 'moveTo'](x0 + k * Math.sin(q / 20 * Math.PI), q / 20 * h); c.stroke(); };
    if (i === 0 || i === 5) { c.fillStyle = b; c.fillRect(0, 12, w, 9); c.fillRect(0, h - 21, w, 9); if (i === 5) for (let q = 0; q < 14; q++) { c.fillStyle = 'rgba(90,50,22,.13)'; c.fillRect(0, q * 9.4, w, 4); } }
    else if (i === 2 || i === 6) [0, 1, 2].forEach(q => onda(q % 2 ? d : b, 640 + q * 62, 34, 70));
    else if (i === 3) for (let q = 0; q < 9; q++) { c.fillStyle = q % 2 ? b : d; c.beginPath(); c.moveTo(880, h / 2); c.arc(880, h / 2, 420, Math.PI - 0.55 + q * 0.122, Math.PI - 0.55 + (q + 1) * 0.122); c.fill(); }
    else { c.fillStyle = b; c.beginPath(); c.moveTo(w, 0); c.lineTo(w * 0.58, 0); c.quadraticCurveTo(w * 0.76, h / 2, w * 0.58, h); c.lineTo(w, h); c.fill(); onda(d, w * 0.56, 16, 92); onda(d, w * 0.16, 12, -40); }
    c.fillStyle = 'rgba(70,55,38,.55)'; c.fillRect(0, h / 2 - 1.5, w, 3);   // el alma de madera
    if (i % 2 && i !== 5) { c.fillStyle = '#23282c'; c.beginPath(); c.roundRect(w * 0.05, h * 0.2, w * 0.13, h * 0.6, 12); c.fill(); }   // la almohadilla de atrás
    c.restore();
  })) });
  // la tabla número m, a lo largo de X con la punta en +X; la cara de arriba, hacia +Y
  const hechas = [];
  function tabla(m) {
    if (hechas[m]) return hechas[m];
    const [L, W, na] = MODELO[m], NX = IS_MOBILE ? 22 : 34, K = 18, p = [], uv = [], ix = [];
    const ancho = u => W * (u > 0 ? (1 - u ** (2 + 1.2 * na)) ** (0.55 + 0.35 * (1 - na)) : (1 - 0.93 * (-u) ** (3 + na)) ** 0.62), alza = u => (u > 0 ? 0.15 * u ** 2.7 : 0.05 * (-u) ** 2.4);
    for (let i = 0; i <= NX; i++) {
      const u = -Math.cos(i / NX * Math.PI) * 0.9995, a = i % NX ? Math.max(0.006, ancho(u)) : 0.004, g = (i % NX ? 1 : 0.1) * 0.033 * (1 - 0.55 * Math.abs(u) ** 3);
      for (let k = 0; k <= K; k++) {
        const q = k / K * TAU, c = Math.cos(q), s = Math.sin(q), z = Math.sign(c) * Math.abs(c) ** 0.7 * a;
        p.push(u * L, alza(u) + 0.034 + Math.sign(s) * Math.abs(s) ** 0.8 * g, z);
        uv.push(u * 0.5 + 0.5, 1 - (m + 0.5 + z / W * 0.46) / 8);
      }
    }
    for (let i = 0; i < NX; i++) for (let k = 0; k < K; k++) { const a = i * (K + 1) + k, b = a + K + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    if (g.attributes.normal.getY((NX >> 1) * (K + 1) + 4) < 0) { for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; g.setIndex(ix); g.computeVertexNormals(); }
    return hechas[m] = g;
  }
  function quillas(m, L_, pos, rot) {   // sueltas, para la que va del revés
    const s = new T.Shape(); s.moveTo(0.09, 0); s.quadraticCurveTo(0.03, -0.14, -0.1, -0.19); s.quadraticCurveTo(-0.055, -0.07, -0.06, 0); s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 1, curveSegments: 8 }), [L, W, , n] = MODELO[m];
    const q = new T.Quaternion().setFromEuler(new T.Euler(...rot));
    for (const [x, z] of n === 1 ? [[-L + 0.28, 0]] : [[-L + 0.14, 0], [-L + 0.34, W * 0.6], [-L + 0.34, -W * 0.6]]) {
      const v = V_(x, 0.012, z).applyQuaternion(q);
      L_.push([g, 0x20262a, [pos[0] + v.x, pos[1] + v.y, pos[2] + v.z], rot]);
    }
  }

  // =====================================================================================
  //  LO QUE LLEVA CADA UNA: ruedas, parachoques, faros, espejos, baca y lo suyo
  // =====================================================================================
  function ruedas(e, L, C) {
    const r = e.rr, go = torno([[r * 0.62, -0.1], [r * 0.86, -0.105], [r * 0.97, -0.085], [r, -0.045], [r, 0.045], [r * 0.97, 0.085], [r * 0.86, 0.105], [r * 0.62, 0.1]]);
    const ll = torno([[0.001, 0.05], [r * 0.3, 0.052], [r * 0.5, 0.035], [r * 0.58, 0.06], [r * 0.66, 0.098]]), ta = torno([[r * 0.34, 0.05], [r * 0.31, 0.082], [r * 0.2, 0.105], [0.001, 0.115]]);
    for (const x of e.ejes) for (const s of [-1, 1]) {
      const z = s * (TIPOW(e) - 0.1), R = [s * Math.PI / 2, 0, 0];
      L.push([go, 0x17181a, [x, r, z], X90], [ll, e.llanta, [x, r, z], R], [new T.TorusGeometry(e.aros ? 0.44 : 0.425, 0.022, 8, 26, Math.PI), e.aros ? 0x1d1f21 : e.arco, [x, r, s * (TIPOW(e) + 0.012)]]);
      C.push([ta, e.tapa, [x, r, z], R]);
      if (e.aros) for (let i = 0; i < 5; i++) { const a = i * TAU / 5; L.push([blando(0.05, r * 0.42, 0.03, 0.02), e.tapa, [x + Math.sin(a) * r * 0.4, r + Math.cos(a) * r * 0.4, z + s * 0.075], [0, 0, -a]]); }
      else L.push([new T.TorusGeometry(r * 0.74, 0.012, 6, 30), 0xe8e4d8, [x, r, z + s * 0.1]]);
    }
  }
  const TIPOW = e => FURGOCHAPA.fila(e.F, 0.5)[2];
  const morro = (e, y, z) => FURGOCHAPA.morro(e, y, z);
  const curvo = (e, y, w, k, sale = 0.05, n = 9) => {   // el parachoques, siguiendo el morro (k 1) o la trasera (-1)
    const P = []; for (let i = 0; i <= n; i++) { const z = (i / n * 2 - 1) * w, d = Math.max(0, Math.abs(z) - w + 0.16) / 0.16; P.push([k > 0 ? morro(e, y, z * 0.93) + sale - d * d * 0.02 : FURGOCHAPA.fila(e.F, y)[0] - sale + d * d * 0.09, 0, z]); } return P;
  };
  const faro = (L, C, V, x, y, z, r, inc = 0) => { const R = [0, 0, -Math.PI / 2 + inc]; C.push([new T.TorusGeometry(r, r * 0.16, 10, 28), 0xe3e6e8, [x + 0.02, y, z], [0, Math.PI / 2, 0]], [torno([[r, -0.06], [r, 0.02], [r * 0.9, 0.02]], 26), 0xc6cbce, [x, y, z], R]); V.push([torno([[r * 0.95, 0.018], [r * 0.7, 0.036], [r * 0.35, 0.046], [0.001, 0.05]], 26), 0xf4f7f5, [x, y, z], R]); };
  const espejos = (L, C, x, y, z, redondo) => { for (const s of [-1, 1]) { C.push([tubo([[x, y - 0.12, s * z], [x + 0.02, y - 0.05, s * (z + 0.1)], [x, y, s * (z + 0.16)]], 0.009), 0xd5d9db]); if (redondo) L.push([torno([[0.001, -0.022], [0.06, -0.015], [0.078, 0.004], [0.07, 0.012], [0.001, 0.012]], 22), 0xdfe3e5, [x, y + 0.02, s * (z + 0.18)], [0, 0, Math.PI / 2]]); else L.push([blando(0.08, 0.3, 0.17, 0.035), 0x1b1d1f, [x, y + 0.04, s * (z + 0.17)]]); } };
  function baca(L, B, e, y, xs, w, tablas, dy = 0.115) {   // las barras y las tablas atadas encima
    for (const x of xs) {
      L.push([tubo([[x, y - 0.1, -w - 0.05], [x, y - 0.01, -w], [x, y + 0.03, -w * 0.8], [x, y + 0.035, 0], [x, y + 0.03, w * 0.8], [x, y - 0.01, w], [x, y - 0.1, w + 0.05]], 0.018, 30), 0x1c1e20]);
      const n = tablas.length, h = y + 0.06 + n * dy, W = 0.31, z = tablas[0][1];
      L.push([tubo([[x, y + 0.04, z - W - 0.03], [x, y + 0.05 + n * dy * 0.5, z - W - 0.02], [x, h - 0.02, z - W * 0.8], [x, h + 0.012, z], [x, h - 0.02, z + W * 0.8], [x, y + 0.05 + n * dy * 0.5, z + W + 0.02], [x, y + 0.04, z + W + 0.03]], 0.011, 34, 6), 0x2766a8]);
    }
    tablas.forEach(([m, z, x = 0, r = 0], i) => B.push([tabla(m), 0xffffff, [x, y + 0.05 + i * dy + (r ? 0.09 : 0), z], [r, 0, 0]]));
  }
  const traje = (L, x, y, z, c, giro = 0) => {   // un neopreno colgado a secar
    const g = Math.cos(giro), s = Math.sin(giro), p = (u, v, w = 0) => [x + u * g - w * s, y + v, z + u * s + w * g], q = (P, r) => tubo(P, r, 14, 9), S = [1, 1, 1];
    L.push([q([p(0, -0.06), p(0, -0.3), p(0, -0.62)], 0.105), c, [0, 0, 0], [0, 0, 0], S]);
    for (const k of [-1, 1]) L.push([q([p(k * 0.06, -0.09), p(k * 0.19, -0.13), p(k * 0.23, -0.4), p(k * 0.22, -0.66, 0.02)], 0.042), c], [q([p(k * 0.06, -0.58), p(k * 0.075, -0.85), p(k * 0.08, -1.2, 0.02)], 0.058), c]);
    L.push([tubo([p(-0.2, -0.13), p(0, -0.03), p(0.2, -0.13)], 0.01), 0xc9a36a], [tubo([p(0, -0.03), p(0.02, 0.03), p(-0.02, 0.05)], 0.006), 0xb9bdc0]);
  };

  // qué lleva cada tipo. L: mate; C: cromado; V: cristal de los faros; B: tablas; g: el grupo, para lo que va aparte
  const LLEVA = {
    clasica(e, L, C, V, B) {
      for (const k of [1, -1]) C.push([tubo(curvo(e, 0.42, 0.9, k), 0.05, 40, 12), 0xe2e5e7, [0, 0.42, 0], [0, 0, 0], [1, 1.5, 1]]);
      for (const s of [-1, 1]) { faro(L, C, V, morro(e, 0.76, 0.6) - 0.02, 0.76, s * 0.6, 0.115); V.push([new T.SphereGeometry(0.035, 14, 8), 0xe88a1c, [morro(e, 0.95, 0.62) - 0.005, 0.965, s * 0.62], [0, 0, 0], [0.6, 1, 1]]); }
      const x = morro(e, 0.82, 0);   // un sol en el morro
      C.push([new T.TorusGeometry(0.15, 0.014, 8, 36), 0xe6e9ea, [x + 0.012, 0.83, 0], [0, Math.PI / 2, 0]], [torno([[0.066, 0], [0.05, 0.014], [0.001, 0.018]], 24), 0xe6e9ea, [x + 0.008, 0.83, 0], [0, 0, -Math.PI / 2]]);
      for (let i = 0; i < 8; i++) { const a = i * TAU / 8; C.push([barra([0, 0.082, 0], [0, 0.125, 0], 0.008), 0xe6e9ea, [x + 0.012, 0.83, 0], [a, 0, 0]]); }
      espejos(L, C, 1.72, 1.24, 0.82, true); baca(L, B, e, 2.02, [0.75, -0.85], 0.66, [[0, 0.02], [2, 0.02, 0.05], [5, 0.02, -0.04]]);
    },
    techo(e, L, C, V, B, g) {
      for (const k of [1, -1]) L.push([tubo(curvo(e, 0.43, 0.92, k), 0.055, 40, 12), 0xf0ece0, [0, 0.43, 0], [0, 0, 0], [1, 1.6, 1]]);
      for (const s of [-1, 1]) { faro(L, C, V, morro(e, 0.8, 0.62) - 0.02, 0.8, s * 0.62, 0.108); V.push([blando(0.03, 0.055, 0.15, 0.02), 0xe88a1c, [morro(e, 0.98, 0.62) + 0.002, 1.0, s * 0.62]]); }
      const x = morro(e, 0.78, 0);   // la de repuesto, delante, con su funda y una flor
      L.push([torno([[0.001, 0.13], [0.2, 0.125], [0.3, 0.1], [0.325, 0.05], [0.32, -0.02], [0.3, -0.04]], 34), 0xf2eee1, [x + 0.02, 0.79, 0], [0, 0, -Math.PI / 2]]);
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6; L.push([new T.SphereGeometry(0.062, 14, 8), 0xe2703a, [x + 0.148, 0.79 + Math.cos(a) * 0.1, Math.sin(a) * 0.1], [0, 0, 0], [0.12, 1, 1]]); }
      L.push([new T.SphereGeometry(0.055, 14, 8), 0xf2c545, [x + 0.152, 0.79, 0], [0, 0, 0], [0.2, 1, 1]]);
      espejos(L, C, 1.66, 1.32, 0.85, true);
      // el techo, levantado por delante, con su lona a rayas
      const x0 = -1.5, x1 = 0.95, y = 1.985, al = [0.1, 0.66], w = 0.6, tapa = u => y + lerp(...al, (u - x0) / (x1 - x0));
      const lona = (a, b, n, c0, c1) => { for (let i = 0; i < n; i++) { const q = [i / n, (i + 1) / n].map(t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]), G = new T.BufferGeometry(), P = [];
        const p = ([u, z], k) => [u + (k === 1 ? 0.02 * Math.sign(b[1] - a[1] || 0) : 0), k ? tapa(u) - 0.01 : y - 0.03, z * (k ? 0.97 : 1)], A = p(q[0], 0), B_ = p(q[1], 0), C_ = p(q[1], 1), D = p(q[0], 1);
        for (const f of [A, B_, C_, A, C_, D, A, C_, B_, A, D, C_]) P.push(...f); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(new Array(24).fill(0), 2)); G.computeVertexNormals(); L.push([G, i % 2 ? c1 : c0]); } };
      lona([x0, w], [x1, w], 15, 0xf4efe0, 0xe07a3a); lona([x0, -w], [x1, -w], 15, 0xf4efe0, 0xe07a3a); lona([x1, -w], [x1, w], 8, 0xf4efe0, 0xe07a3a); lona([x0, -w], [x0, w], 8, 0xf4efe0, 0xe07a3a);
      const a = Math.atan2(al[1] - al[0], x1 - x0), t = blando(2.72, 1.42, 0.11, 0.2); t.rotateX(-Math.PI / 2); L.push([t, 0xf2eee1, [(x0 + x1) / 2, y + (al[0] + al[1]) / 2 + 0.045, 0], [0, 0, a]]);
      const n = V_(-Math.sin(a), Math.cos(a), 0), o = V_((x0 + x1) / 2, y + (al[0] + al[1]) / 2 + 0.045, 0).addScaledVector(n, 0.075); B.push([tabla(3), 0xffffff, [o.x, o.y, 0.24], [0, 0, a]], [tabla(7), 0xffffff, [o.x + 0.08, o.y, -0.3], [0, 0, a]]);
    },
    chapa(e, L, C, V, B) {
      for (const k of [1, -1]) L.push([tubo(curvo(e, 0.44, 0.92, k), 0.045, 40, 12), 0xe9e4d4, [0, 0.44, 0], [0, 0, 0], [1, 1.6, 1]]);
      for (const s of [-1, 1]) { const z = 0.7, x = morro(e, 1.0, z); faro(L, C, V, x + 0.03, 1.0, s * z, 0.115); V.push([new T.SphereGeometry(0.04, 14, 8), 0xe88a1c, [morro(e, 0.72, 0.72) + 0.005, 0.72, s * 0.72], [0, 0, 0], [0.6, 1, 1]]); }
      const x = morro(e, 0.8, 0); C.push([tubo([[x + 0.02, 0.6, -0.42], [x + 0.028, 1.0, -0.4], [x + 0.03, 1.05, 0], [x + 0.028, 1.0, 0.4], [x + 0.02, 0.6, 0.42]], 0.014, 40), 0xd9dddf]);
      espejos(L, C, 1.5, 1.6, 0.94, true); baca(L, B, e, 2.42, [0.7, -0.95], 0.72, [[2, -0.24], [6, -0.24, 0.1]]); B.push([tabla(5), 0xffffff, [-0.08, 2.47, 0.36]]);
    },
    moderna(e, L, C, V, B) {
      espejos(L, C, 1.72, 1.52, 1.02, false); baca(L, B, e, 2.68, [0.35, -1.35], 0.8, [[6, 0.4, -0.5], [1, 0.4, -0.45], [4, 0.4, -0.5]]); B.push([tabla(0), 0xffffff, [-0.55, 2.73, -0.18]]);
      // la escalera de atrás
      for (const z of [0.5, 0.86]) L.push([tubo([[-2.72, 0.75, z], [-2.79, 0.85, z], [-2.79, 2.3, z], [-2.74, 2.6, z], [-2.5, 2.72, z]], 0.017, 30), 0x1f2224]); for (let i = 0; i < 6; i++) L.push([barra([-2.79, 0.95 + i * 0.26, 0.5], [-2.79, 0.95 + i * 0.26, 0.86], 0.014), 0x1f2224]);
      // el toldo, hacia su izquierda: la lona hace panza, con el faldón ondulado y dos patas
      const N = 14, M = 8, a0 = -1.75, a1 = 1.05, zo = -0.98, D = 2.3, P = [], U = [], I = [], alto = (u, v) => 2.44 - 0.3 * v - 0.075 * Math.sin(Math.PI * v) * (0.6 + 0.4 * Math.sin(Math.PI * u));
      for (let i = 0; i <= N; i++) for (let k = 0; k <= M; k++) { P.push(lerp(a0, a1, i / N), alto(i / N, k / M), zo - D * k / M); U.push(i / N, k / M); }
      for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) { const a = i * (M + 1) + k, b = a + M + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
      const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); G.setIndex(I); G.computeVertexNormals();
      e.toldo = G; const zb = zo - D, yb = 2.14;
      L.push([barra([a0, yb, zb], [a1, yb, zb], 0.026), 0xe7e5de], [barra([a0 - 0.02, 2.46, zo + 0.02], [a1 + 0.02, 2.46, zo + 0.02], 0.055), 0x2a2d30]);
      for (const x of [a0 + 0.06, a1 - 0.06]) L.push([barra([x, 0.02, zb], [x, yb, zb], 0.017), 0xd6d8d6], [barra([x, 1.5, zo], [x, yb, zb + 0.03], 0.013), 0xd6d8d6], [torno([[0.07, 0], [0.06, 0.02], [0.02, 0.03]], 14), 0x333638, [x, 0, zb]]);
      traje(L, -1.2, 2.13, zb, 0x1c2328, 0); traje(L, -0.55, 2.13, zb, 0x20454f, 0);
    },
    noventa(e, L, C, V, B, g) {
      espejos(L, C, 1.12, 1.26, 0.86, false);
      for (const k of [1, -1]) L.push([tubo(curvo(e, 0.42, 0.95, k, 0.03), 0.06, 40, 12), 0x232527, [0, 0.42, 0], [0, 0, 0], [1, 1.8, 1]]);
      baca(L, B, e, 1.98, [0.35, -1.1], 0.66, [[5, -0.2, -0.4]]);
      // el portón, levantado: chapa curva por fuera, cristal y sus dos amortiguadores
      const n = 10, P = [], I = [], po = (t, k) => { const a = 0.26, d = t * 1.14; return [-2.16 - Math.cos(a) * d, 1.86 + Math.sin(a) * d + 0.07 * Math.sin(t * Math.PI) + k, 0]; };
      for (const k of [0.028, 0]) for (let i = 0; i <= n; i++) for (let j = 0; j <= 8; j++) { const t = i / n, z = (j / 4 - 1) * 0.76 * (1 - 0.05 * t), q = po(t, k - 0.045 * (j / 4 - 1) ** 2); P.push(q[0], q[1], z); }
      const S = (n + 1) * 9, qd = (a, b, c, d) => I.push(a, b, c, a, c, d);
      for (let i = 0; i < n; i++) for (let j = 0; j < 8; j++) { const a = i * 9 + j; qd(a, a + 1, a + 10, a + 9); qd(S + a, S + a + 9, S + a + 10, S + a + 1); }
      for (let i = 0; i < n; i++) for (const j of [0, 8]) { const a = i * 9 + j; qd(...(j ? [a, S + a, S + a + 9, a + 9] : [a, a + 9, S + a + 9, S + a])); } for (let j = 0; j < 8; j++) { const a = n * 9 + j; qd(a, a + 1, S + a + 1, S + a); }
      const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(new Array(P.length / 3 * 2).fill(0), 2)); G.setIndex(I); G.computeVertexNormals(); L.push([G, 0xe0a62c]);
      const vi = blando(0.56, 1.24, 0.05, 0.09); vi.rotateX(-Math.PI / 2); V.push([vi, 0x10181d, [-2.56, 1.985, 0], [0, 0, -0.27]]);
      for (const s of [-1, 1]) C.push([barra([-2.24, 1.42, s * 0.68], [-2.72, 1.98, s * 0.7], 0.012), 0xb9bec1]);
      // dentro: el colchón, los cojines y dos tablas que asoman
      const col = blando(0.5, 0.14, 1.26, 0.05); L.push([col, 0x3f7f86, [-2.12, 0.82, 0]], [blando(0.34, 0.3, 0.12, 0.09), 0xe9e0c8, [-2.16, 1.03, 0.46], [0.1, 1.2, 0.2]], [blando(0.32, 0.28, 0.12, 0.09), 0xc9543a, [-2.12, 1.02, 0.2], [0, 1.5, -0.2]]);
      B.push([tabla(4), 0xffffff, [-1.8, 0.88, -0.3], [0, Math.PI, 0]], [tabla(1), 0xffffff, [-1.66, 0.955, -0.27], [0, Math.PI + 0.05, 0]]);
    }
  };
  const ARCO = { clasica: 0x2f9a98, techo: 0xd8672a, chapa: 0x8fa7b8, noventa: 0xc98f1e };
  let M1 = null, sombraG = null, sombraM = null;
  const mates = () => M1 ||= { L: MAT(0xffffff, 0.5, 0.04, { ...VC, side: T.DoubleSide }), C: MAT(0xffffff, 0.16, 0.95, VC), V: new T.MeshPhysicalMaterial({ ...VC, roughness: 0.08, metalness: 0.1, clearcoat: 1 }) };
  function monta(o) {
    const e = FURGOCHAPA.TIPO[o.t], g = new T.Group(), L = [], C = [], V = [], B = [], m = mates();
    e.arco = ARCO[o.t]; g.add(FURGOCHAPA.carro(o.t));
    ruedas(e, L, C); L.push([blando(2 * e.L - 0.7, 0.22, 1.5, 0.05), 0x0c0d0e, [0, 0.36, 0]]);
    LLEVA[o.t](e, L, C, V, B, g);
    for (const [l, k] of [[L, 'L'], [C, 'C'], [V, 'V']]) if (l.length) { const q = new T.Mesh(mergeParts(l), m[k]); q.castShadow = q.receiveShadow = k === 'L'; g.add(q); }
    if (B.length) { const q = new T.Mesh(mergeParts(B), hojaTablas()); q.castShadow = q.receiveShadow = true; g.add(q); }
    if (e.toldo) {
      const map = canvasTex(256, 32, (c, w, h) => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#f3eddc' : '#c65a3c'; c.fillRect(i * w / 16, 0, w / 16 + 1, h); } }), q = new T.Mesh(e.toldo, MAT(0xffffff, 0.9, 0, { map, side: T.DoubleSide }));
      q.castShadow = q.receiveShadow = true; g.add(q);
    }
    // la sombra de debajo, que la asienta en el suelo
    const so = new T.Mesh(sombraG ||= new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), sombraM ||= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6,
      map: canvasTex(128, 128, (c, w) => { c.clearRect(0, 0, w, w); c.filter = 'blur(9px)'; c.fillStyle = 'rgba(0,0,0,.72)'; c.beginPath(); c.roundRect(22, 22, 84, 84, 14); c.fill(); }) }));
    so.scale.set(2 * e.L * 1.42, 1, 2.75); so.position.y = 0.012; g.add(so);
    g.position.set(o.x, gH0(o.x, o.z) + 0.055, o.z); g.rotation.y = -o.h; world.add(g);
    URB.near.push([g, o.x, o.z, IS_MOBILE ? 130 : 260]);
  }

  // =====================================================================================
  //  LA GENTE. Cada uno: dónde está (u, v), hacia dónde mira, su tabla y qué hace
  //  Su cuerpo mira a +Z; la tabla va atravesada delante, a lo largo de X
  // =====================================================================================
  const CALLE = HU - Math.PI / 2;   // mirando hacia la calle
  const GENTE = [
    { u: 15.2, v: 5.95, h: CALLE, m: 6, hace: 'encera', w: { top: [0.62, 0.6, 0.55], bot: [0.03, 0.1, 0.16], face: 'pol2', src: 'kai', hair: [0.05, 0.03, 0.018], sz: [1, 1.01] } },
    { u: 19.9, v: 5.35, h: CALLE + 0.1, m: 3, hace: 'suelo', w: { top: [0.05, 0.16, 0.13], bot: [0.42, 0.33, 0.2], face: 'kai', src: 'leo', gorra: 0xc9543a, sz: [0.99, 1] } },
    { u: 24.4, v: 5.6, h: CALLE - 0.08, m: 0, hace: 'encera', ella: 1, w: { top: [0.55, 0.13, 0.08], bot: [0.05, 0.05, 0.06], face: 'pol4', src: 'kai', hair: [0.1, 0.05, 0.02], sz: [0.98, 0.98] } },
    { u: 29.3, v: 6.5, h: CALLE + 0.25, m: 4, hace: 'rasca', w: { top: [0.03, 0.1, 0.24], bot: [0.3, 0.09, 0.05], face: 'pol1', src: 'leo', hair: [0.42, 0.28, 0.13], tz: [0.9, 0.78, 0.68], sz: [1.01, 0.99] } }];
  const ALTO = { encera: 0.86, suelo: 0.075, rasca: 0.645 }, LEJOS = { encera: 0.47, suelo: 0.6, rasca: 0.36 };
  for (const p of GENTE) [p.x, p.z] = eb(p.u, p.v);
  // un ir y venir por la tabla en círculos pequeños, con sus pausas
  const mano = (t, k, r) => { const q = t * 0.33 + k * 2.1, para = smooth(0.75, 0.95, Math.sin(t * 0.21 + k * 1.7)), w = t * (6.2 + k * 0.4); return [Math.sin(q) * 0.36 + (1 - para) * r * Math.cos(w), (1 - para) * r * Math.sin(w), para]; };
  function encera(f, h, t) {   // de pie, inclinado sobre los caballetes
    const [mx, mz, pa] = mano(t, f.k0, 0.075), y = 0.945, inc = 1 - 0.75 * pa, cx = mx * 0.55;
    J.hF.set(0.1 + cx * 0.25, 0.9, -0.1 * inc); J.hB.set(-0.1 + cx * 0.25, 0.9, -0.1 * inc);
    J.fF.set(0.17, 0.09, 0.1); J.fB.set(-0.16, 0.09, -0.17); J.toeF.set(0.21, 0.06, 0.25); J.toeB.set(-0.22, 0.06, -0.03); psKnees(h);
    const sy = lerp(1.42, 1.29, inc), sz = lerp(0, 0.21, inc);
    J.ch.set(cx, sy - 0.04, sz - 0.01); J.sF.set(0.185 + cx, sy - 0.02 * inc, sz + 0.02); J.sB.set(-0.185 + cx, sy, sz - 0.01);
    J.hd.set(cx * 1.15 + 0.02, sy + 0.2, sz + 0.13 * inc + 0.03); J.fw.set(mx * 0.3, -0.25 * inc, 1).normalize();
    J.aF.set(0.13 + mx, y + 0.035, 0.44 + mz); J.aB.set(-0.27 + mx * 0.35, y + 0.02, 0.36);
    psElb(J.eF, J.sF, J.aF, 1, 0.1, 0.02, -0.08); psElb(J.eB, J.sB, J.aB, -1, 0.09, 0, -0.07); J.gF = 0.55; J.gB = 0.12;
  }
  function suelo(f, h, t) {   // de rodillas, con la tabla en la toalla
    const [mx, mz, pa] = mano(t, f.k0, 0.08), cx = mx * 0.5, up = 0.16 * pa;
    for (const [H, K, F, To, s] of [[J.hF, J.kF, J.fF, J.toeF, 1], [J.hB, J.kB, J.fB, J.toeB, -1]]) { H.set(s * 0.1 + cx * 0.15, 0.47, -0.17); K.set(s * 0.17, 0.075, 0.03); F.set(s * 0.13, 0.085, -0.39); To.set(s * 0.13, 0.02, -0.53); }
    const sy = 0.75 + up, sz = 0.26 - up * 1.1;
    J.ch.set(cx, sy - 0.03, sz - 0.03); J.sF.set(0.18 + cx, sy - 0.03, sz + 0.03); J.sB.set(-0.18 + cx, sy, sz); J.hd.set(cx * 1.1, sy + 0.17, sz + 0.18 - up * 0.5); J.fw.set(mx * 0.2, -0.7 + up * 2, 1).normalize();
    J.aF.set(0.13 + mx * 0.9, 0.235, 0.55 + mz * 0.8); J.aB.set(-0.25 + mx * 0.3, 0.19, 0.48); psElb(J.eF, J.sF, J.aF, 1, 0.08, 0.02, -0.07); psElb(J.eB, J.sB, J.aB, -1, 0.06, 0, -0.05); J.gF = 0.55; J.gB = 0.1;
  }
  function rasca(f, h, t) {   // sentado en la nevera, con la tabla en las piernas: tirones largos hacia él
    const q = t * 2.4, a = Math.sin(q), le = a > -0.2 ? 0 : 0.05, x = 0.12 + 0.3 * Math.sin(t * 0.27), cx = x * 0.35;
    J.hF.set(0.095, 0.51, -0.06); J.hB.set(-0.095, 0.51, -0.06); J.fF.set(0.17, 0.09, 0.38); J.fB.set(-0.2, 0.09, 0.3); J.toeF.set(0.21, 0.06, 0.53); J.toeB.set(-0.26, 0.06, 0.45); psKnees(h);
    J.ch.set(cx, 0.95, 0.01 + 0.02 * a); J.sF.set(0.185 + cx, 0.98, 0.06 + 0.025 * a); J.sB.set(-0.185 + cx, 0.99, 0.02); J.hd.set(cx * 1.2, 1.2, 0.13 + 0.02 * a); J.fw.set(x * 0.25, -0.3, 1).normalize();
    J.aF.set(x + 0.1, 0.775 + le, 0.34 + 0.12 * a); J.aB.set(-0.27, 0.75, 0.24); psElb(J.eF, J.sF, J.aF, 1, 0.13, -0.02, -0.09); psElb(J.eB, J.sB, J.aB, -1, 0.12, 0, -0.06); J.gF = 0.65; J.gB = 0.3;
  }
  const HACE = { encera, suelo, rasca };
  function cuerpo(p) {
    if (p.ella && typeof KITERS !== 'undefined') {   // la chica del neopreno: el cuerpo de las que hacen kite
      const h = KITERS.modelo('kitera') && KITERS.cuerpo({ k: 'kitera', sa: 1, t: 'largo', b: [0, 0, 0], b2: [0, 0, 0], l: [0.018, 0.02, 0.024], l2: [0.42, 0.1, 0.07], p: [0.38, 0.22, 0.1] });
      if (!h) return null;
      const inn = new T.Group(), body = new T.Group(); inn.add(body); body.add(h.root); body.rotation.y = Math.PI / 2; scene.add(inn);
      if (h.arnes) h.arnes.g.visible = false;
      return { k: 'bot', h, inn, body, x: p.x, z: p.z, a: p.h, t: 0, gait: 0, sp: 0, cr: 0, hop: 0, lt: 0, label: null };
    }
    return psBuild({ k: 'bot', x: p.x, z: p.z, h: p.h, ...p.w });
  }
  function nace(p, i) {
    const f = cuerpo(p); if (!f) return false;
    f.k0 = i; f.pose = HACE[p.hace];
    const L = [], B = [], y = ALTO[p.hace], z = LEJOS[p.hace], m = p.m;
    if (p.hace === 'encera') {   // dos caballetes con su espuma
      B.push([tabla(m), 0xffffff, [0, y, z]]);
      for (const s of [-1, 1]) {
        const x = s * 0.5; L.push([tubo([[x, y - 0.02, z - 0.27], [x, y - 0.045, z - 0.12], [x, y - 0.05, z], [x, y - 0.045, z + 0.12], [x, y - 0.02, z + 0.27]], 0.034, 20, 10), 0x2c3338]);
        for (const q of [-1, 1]) L.push([barra([x + 0.02 * q, y - 0.07, z - 0.2 * q], [x + 0.17 * q, 0.02, z - 0.25 * q], 0.016), 0xb98a55], [barra([x + 0.02 * q, y - 0.07, z + 0.2 * q], [x + 0.17 * q, 0.02, z + 0.25 * q], 0.016), 0xb98a55], [barra([x + 0.12 * q, 0.3, z - 0.235], [x + 0.12 * q, 0.3, z + 0.235], 0.012), 0xa87843]);
      }
    } else if (p.hace === 'suelo') {
      const N = 16, M = 8, P = [], U = [], I = []; for (let a = 0; a <= N; a++) for (let b = 0; b <= M; b++) { const u = a / N * 2 - 1, v = b / M * 2 - 1; P.push(u * 1.02 + 0.02 * Math.sin(v * 5), 0.035 + 0.013 * Math.sin(u * 9 + v * 3) * Math.abs(u), z + v * 0.44 + 0.02 * Math.sin(u * 6)); U.push(a / N, b / M); }
      for (let a = 0; a < N; a++) for (let b = 0; b < M; b++) { const q = a * (M + 1) + b, r = q + M + 1; I.push(q, q + 1, r, q + 1, r + 1, r); }
      const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); G.setIndex(I); G.computeVertexNormals();
      const to = new T.Mesh(G, MAT(0xffffff, 0.98, 0, { side: T.DoubleSide, map: canvasTex(256, 64, (c, w, h) => { for (let q = 0; q < 12; q++) { c.fillStyle = ['#2f8c94', '#f2ead4', '#e39a35'][q % 3]; c.fillRect(q * w / 12, 0, w / 12 + 1, h); } }) }));
      to.receiveShadow = true; f.body.add(to); B.push([tabla(m), 0xffffff, [0, y, z]]);
    } else {
      B.push([tabla(m), 0xffffff, [0.05, y, z]]);
      // la nevera donde se sienta, con su tapa y su asa
      L.push([blando(0.56, 0.3, 0.36, 0.05), 0x2f7fae, [0, 0.16, -0.1]], [blando(0.59, 0.09, 0.39, 0.04), 0xf1efe8, [0, 0.355, -0.1]], [tubo([[-0.29, 0.24, -0.1], [-0.33, 0.27, -0.1], [-0.33, 0.33, -0.1]], 0.012), 0xf1efe8], [tubo([[0.29, 0.24, -0.1], [0.33, 0.27, -0.1], [0.33, 0.33, -0.1]], 0.012), 0xf1efe8]);
    }
    const g = new T.Group(); if (L.length) { const q = new T.Mesh(mergeParts(L), mates().L); q.castShadow = q.receiveShadow = true; g.add(q); }
    const b = new T.Mesh(mergeParts(B), hojaTablas()); b.castShadow = b.receiveShadow = true; g.add(b); f.body.add(g);
    if (f.body.scale.x !== 1) g.scale.set(1 / f.body.scale.x, 1 / f.body.scale.y, 1 / f.body.scale.z);
    f.cera = cera(p.hace === 'rasca'); f.body.add(f.cera); p.f = f; return true;
  }
  function cera(peine) {   // la pastilla de cera, o el peine de rascar
    const m = new T.Mesh(peine ? blando(0.1, 0.07, 0.008, 0.012) : torno([[0.001, 0], [0.034, 0], [0.038, 0.012], [0.034, 0.024], [0.001, 0.024]], 18), MAT(peine ? 0x39b4c4 : 0xf6f1e2, 0.6)); m.castShadow = true; return m;
  }
  function anima(p, dt, t) { const f = p.f; psPose(f, dt, t); f.cera.position.set(J.aF.x, J.aF.y - (p.hace === 'rasca' ? 0.035 : 0.052), J.aF.z + (p.hace === 'rasca' ? 0.09 : 0.055)); if (p.hace === 'rasca') f.cera.rotation.x = -0.5; }

  // ---- lo que hay por el suelo y contra la tapia, y lo que no se puede atravesar
  function cosas() {
    const L = [], B = [], O = eb(15, 5), y0 = gH0(...O), en = (u, v) => { const [x, z] = eb(u, v); return [x - O[0], z - O[1], gH0(x, z) + 0.055 - y0]; };
    const pon = (u, v, l) => { const [x, z, y] = en(u, v); for (const [g, c, p = [0, 0, 0], r = [0, 0, 0]] of l) L.push([g, c, [x + p[0], y + p[1], z + p[2]], r]); };
    const cubo = [[torno([[0.001, 0.01], [0.105, 0.01], [0.14, 0.27], [0.15, 0.275], [0.133, 0.27], [0.1, 0.03]], 26), 0xe39a35], [new T.TorusGeometry(0.14, 0.006, 6, 24, Math.PI), 0xb9bdc0, [0, 0.27, 0], [0.5, 0.6, 0]]];
    pon(16.35, 5.7, cubo); pon(25.9, 5.9, cubo);
    pon(23.1, 5.9, [[blando(0.42, 0.26, 0.28, 0.07), 0x3c4a35, [0, 0.14, 0], [0, 0.6, 0]], [tubo([[-0.12, 0.26, 0], [-0.05, 0.36, 0.02], [0.05, 0.36, 0.02], [0.12, 0.26, 0]], 0.014), 0x22292d]]);
    // la silla del toldo: tubo y lona
    { const [x, z, y] = en(14.6, 8.6), a = -HU + 0.4, q = (P, r, c) => { const g = tubo(P, r, 22); g.rotateY(a); L.push([g, c, [x, y, z]]); };
      for (const s of [-0.27, 0.27]) { q([[s, 0.02, 0.27], [s, 0.4, 0.22], [s, 0.42, -0.2], [s, 0.95, -0.36]], 0.013, 0x2a2d30); q([[s, 0.02, -0.3], [s, 0.3, -0.05], [s, 0.6, 0.2], [s, 0.62, -0.22]], 0.013, 0x2a2d30); }
      const n = 12, m = 6, P = [], I = [], U = []; for (let i = 0; i <= n; i++) for (let k = 0; k <= m; k++) { const t = i / n, w = k / m * 2 - 1, [Y, Z] = t < 0.5 ? [0.41 - 0.05 * Math.sin(t * 2 * Math.PI) * (1 - w * w), lerp(0.24, -0.18, t * 2)] : [lerp(0.41, 0.95, t * 2 - 1), lerp(-0.18, -0.36, t * 2 - 1) - 0.04 * (1 - w * w)]; P.push(w * 0.27, Y, Z); U.push(0, 0); }
      for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const c = i * (m + 1) + k, d = c + m + 1; I.push(c, c + 1, d, c + 1, d + 1, d); } const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); G.setIndex(I); G.computeVertexNormals(); G.rotateY(a); L.push([G, 0xe2703a, [x, y, z]]); }
    // tres tablas de pie contra la tapia, a la derecha del todo
    [[30.2, 5], [30.85, 2], [31.45, 6]].forEach(([u, m], i) => { const [x, z, y] = en(u, LIN(u) + 2.62), g = tabla(m).clone(); g.rotateZ(Math.PI / 2); g.rotateY(-Math.PI / 2); g.rotateX(0.2); g.rotateY(-HU + Math.PI); B.push([g, 0xffffff, [x, y + MODELO[m][0] * 0.98, z], [0, 0, 0]]); });
    const gr = new T.Group(); for (const [l, m] of [[L, mates().L], [B, hojaTablas()]]) { const q = new T.Mesh(mergeParts(l), m); q.castShadow = q.receiveShadow = true; gr.add(q); }
    gr.position.set(O[0], y0, O[1]); world.add(gr); URB.near.push([gr, ...O, IS_MOBILE ? 90 : 180]);
  }
  for (const p of GENTE) {
    OBST.push([p.x, p.z, 0.3]);
    const L = MODELO[p.m][0] - 0.25, d = LEJOS[p.hace], c = Math.cos(p.h), s = Math.sin(p.h); for (let q = -L; q <= L + 0.01; q += L / 2) OBST.push([p.x + c * d - s * q, p.z + s * d + c * q, 0.2]);
  }
  for (const [u, v] of [[30.2, 0], [30.85, 0], [31.45, 0]]) OBST.push([...eb(u, LIN(u) + 2.6 + v), 0.25]);

  // ---- se hace al acercarse: una furgoneta o una persona cada pocos fotogramas
  const S = { n: 0, k: 0, q: 0 }, PASOS = [...SURF.mas.map(o => () => (monta(o), true)), () => (cosas(), true), ...GENTE.map((p, i) => () => nace(p, i))];
  function tick(dt, t) {
    const d = Math.hypot(camera.position.x - SURF.x, camera.position.z - SURF.z);
    if (d > 330) { for (const p of GENTE) if (p.f) p.f.inn.visible = false; return; }
    if (S.n < PASOS.length && d < (S.n > SURF.mas.length ? 200 : 300) && RIDERS.kai && RIDERS.leo && ++S.k % 9 === 0 && PASOS[S.n]()) S.n++;
    S.q++;
    GENTE.forEach((p, i) => { if (!p.f) return; const v = p.f.inn.visible = d < 170; if (v && (d < 60 || S.q % 3 === i % 3)) anima(p, d < 60 ? dt : dt * 3, t); });
  }
  return { tick, GENTE, S, PASOS, tabla, MODELO };
})();
PLACES.push(['Furgonetas de surf', ...APARCA.eb(14, 3.2), Math.atan2(0.918, 0.396)]);
bigEl.querySelector('.bmP').insertAdjacentHTML('beforeend', `<button data-i="${PLACES.length - 1}">Furgonetas de surf</button>`);
