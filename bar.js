'use strict';
// =====================================================================================
//  EL BAR DE LA ESQUINA, en la avenida del Puerto: la finca de franjas rosas y crema, el toldo granate, las tres sombrillas blancas, las mesas de madera con sus
//  sillas negras (se vuelcan si les das), el bordillo amarillo, la gente de la terraza y la camarera, que sale cuando te sientas (sentarse.js), te toma nota y te sirve.
//  Todos los personajes son inventados.
// =====================================================================================
const TERRAZA = (() => {
  const F = BARF, { W, L } = F, YG = groundH(...W(9, 1)), RY = Math.atan2(-F.t[1], F.t[0]), g = new T.Group(), VC = { vertexColors: true }; world.add(g);
  const B = (a, b, c) => new T.BoxGeometry(a, b, c), C = (r, h, n = 10, r2 = r) => new T.CylinderGeometry(r2, r, h, n), GRANA = 0x8f1622;
  // piezas en los ejes del bar: x = a, y = altura sobre la acera, z = d (hacia la carretera). El grupo lleva el giro y el espejo no hace falta: a × y × d es zurdo, así que d va en −z
  const add = (parts, mat = MAT(0xffffff, 0.8, 0, VC), sh = true) => { const m = new T.Mesh(mergeParts(parts), mat); m.castShadow = sh; m.receiveShadow = true; g.add(m); return m; };
  g.position.set(F.O[0], YG, F.O[1]); g.rotation.y = RY;   // local (a, y, −d)
  const plano = (w, h, x, y, d, map, o = {}) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), MAT(0xffffff, 0.75, 0, { map, ...o })); m.position.set(x, y, -d); m.rotation.y = Math.PI; m.receiveShadow = true; g.add(m); return m; };

  // ---- la fachada: seis plantas pintadas (vista desde la calle, la esquina queda a la derecha)
  const FH = 3.05, Y0 = 4.2, NF = 6;
  {
    const tx = canvasTex(1024, 1032, (c, w, h) => {
      const m = w / L, X = a => w - a * m, rc = (a, y, l, al, col) => { c.fillStyle = col; c.fillRect(X(a + l), y, l * m, al); }, fh = h / NF, u = fh / FH; c.fillStyle = '#f1e0c3'; c.fillRect(0, 0, w, h); rc(2.1, 0, 3.0, h, '#e8bda8'); rc(5.1, 0, 2.6, h, '#f1e0c3'); rc(7.7, 0, 5.3, h, '#e8bda8'); rc(13, 0, 5.2, h, '#f0dcb4');
      for (const a of [2.1, 5.1, 7.7, 13]) rc(a, 0, 0.05, h, 'rgba(90,60,40,.28)'); for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${Math.random() < 0.5 ? '90,70,50' : '255,255,255'},.035)`; c.fillRect(Math.random() * w, Math.random() * h, 3 + Math.random() * 9, 10 + Math.random() * 40); }
      const win = (a, y, l, al, dn) => { rc(a - 0.08, y - 0.06 * u, l + 0.16, al + 0.14 * u, 'rgba(70,50,40,.25)'); rc(a - 0.04, y, l + 0.08, al, '#fbfaf6'); const q = c.createLinearGradient(0, y, 0, y + al); q.addColorStop(0, '#2b3a45'); q.addColorStop(1, '#4b5f6c'); rc(a + 0.04, y + 4, l - 0.08, al - 8, q); rc(a + l / 2 - 0.03, y, 0.06, al, '#fbfaf6'); rc(a, y, l, al * dn, '#f7f6f1'); for (let r = y + 4; r < y + al * dn; r += 5) rc(a, r, l, 1, 'rgba(0,0,0,.10)'); rc(a - 0.12, y + al, l + 0.24, 0.1 * u, '#d9c6a8'); };
      for (let f = 0; f < NF; f++) { const y = f * fh; rc(0, y + fh - 3, L, 3, 'rgba(90,60,40,.16)'); win(2.7, y + 0.8 * u, 1.35, 1.35 * u, [0.9, 0.3, 0.55, 0.15, 0.7, 0.4][f]); win(5.6, y + 0.8 * u, 1.55, 1.35 * u, [0.25, 0.8, 0.12, 0.6, 0.35, 0.75][f]); win(8.9, y + 0.75 * u, 2.7, 1.45 * u, [0.5, 0.15, 0.7, 0.3, 0.1, 0.05][f]); rc(13.4, y + 0.55 * u, 3.7, 2.3 * u, 'rgba(40,30,25,.55)'); win(13.7, y + 0.72 * u, 3.1, 2.0 * u, [0.3, 0.55, 0.1, 0.4, 0.2, 0.08][f]); rc(0.2, y + 0.55 * u, 1.7, 2.3 * u, 'rgba(40,30,25,.5)'); win(0.35, y + 0.75 * u, 1.35, 1.95 * u, [0.6, 0.2, 0.8, 0.4, 0.15, 0.5][f]); }
      c.strokeStyle = 'rgba(40,35,30,.55)'; c.lineWidth = 2; c.beginPath(); c.moveTo(X(7.75), 0); c.lineTo(X(7.7), h); c.stroke();
    }); plano(L, NF * FH, L / 2, Y0 + NF * FH / 2, 0.035, tx);
  }
  {   // balcones de la esquina y de la izquierda, aires acondicionados y toldos de rayas del primero
    const P = [], R = []; for (let f = 0; f < NF; f++) { const y = Y0 + f * FH; for (const [a, l] of [[-0.9, 2.9], [13.3, 3.9]]) { P.push([B(l, 0.16, 1.15), 0xf6f3ea, [a + l / 2, y + 0.06, -0.58]], [B(l, 0.55, 0.09), a < 0 ? 0xf8f6f0 : 0xf0dcb4, [a + l / 2, y + 0.38, -1.12]]); for (const s of [0, 1]) P.push([B(0.09, 0.55, 1.1), a < 0 ? 0xf8f6f0 : 0xf0dcb4, [a + s * l, y + 0.38, -0.56]]); R.push([C(0.025, l, 8), 0xe9ecec, [a + l / 2, y + 1.02, -1.12], [0, 0, Math.PI / 2]], [C(0.015, l, 6), 0xe9ecec, [a + l / 2, y + 0.84, -1.12], [0, 0, Math.PI / 2]]); for (let k = 0; k <= 4; k++) R.push([C(0.015, 0.42, 6), 0xe9ecec, [a + k * l / 4, y + 0.83, -1.12]]); } }
    for (const y of [Y0 + 1.05, Y0 + 1.95]) P.push([B(0.86, 0.66, 0.34), 0xe9e7e0, [17.75, y, -0.24]], [C(0.26, 0.03, 20), 0x53585c, [17.68, y, -0.42], [Math.PI / 2, 0, 0]], [C(0.07, 0.04, 12), 0xb9bdbf, [17.68, y, -0.43], [Math.PI / 2, 0, 0]]);
    P.push([B(L, 0.22, 0.12), 0xead7b6, [L / 2, Y0 + 0.02, -0.06]], [B(L + 0.1, 0.5, 0.2), 0xf1e0c3, [L / 2, Y0 + NF * FH + 0.2, -0.08]]); add([...P, ...R]);
    const ry = canvasTex(256, 64, (c, w, h) => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#f3efe4' : '#cf8a45'; c.fillRect(i * 16, 0, 16, h); } }), M = MAT(0xffffff, 0.9, 0, { map: ry, side: T.DoubleSide });
    for (const [a, l, y, o] of [[13.5, 3.5, Y0 + 2.75, 1.5], [8.8, 2.9, Y0 + 2.45, 0.95], [13.5, 3.5, Y0 + FH * 3 + 2.75, 1.3]]) { const G = new T.BufferGeometry(), dy = o * 0.95; G.setAttribute('position', new T.Float32BufferAttribute([a, y, -0.05, a + l, y, -0.05, a, y - dy, -o, a + l, y - dy, -o, a, y - dy - 0.2, -o, a + l, y - dy - 0.2, -o], 3)); G.setAttribute('uv', new T.Float32BufferAttribute([0, 1, 1, 1, 0, 0.2, 1, 0.2, 0, 0, 1, 0], 2)); G.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4]); G.computeVertexNormals(); const m = new T.Mesh(G, M); m.castShadow = true; g.add(m); }
  }
  // ---- el bajo: a la izquierda el bar; a la derecha, el restaurante japonés de al lado, con su frente de madera
  {
    const tx = canvasTex(1536, 354, (c, w, h) => {
      const m = w / L, u = h / Y0, X = a => w - a * m, rc = (a, y, l, al, col) => { c.fillStyle = col; c.fillRect(X(a + l), h - (y + al) * u, l * m, al * u); }; rc(0, 0, L, Y0, '#e9dcc6'); rc(0, 0, 1.0, Y0, '#dccbb0');
      rc(1.0, 0, 5.0, 3.7, '#6a3d22'); for (let i = 0; i < 26; i++) rc(1 + i * 0.193, 0, 0.012, 3.7, 'rgba(0,0,0,.28)'); const gl = (a, y, l, al) => { const q = c.createLinearGradient(0, h - (y + al) * u, 0, h - y * u); q.addColorStop(0, '#11181d'); q.addColorStop(0.6, '#3a3128'); q.addColorStop(1, '#1b1714'); rc(a, y, l, al, q); }; gl(1.35, 0.6, 2.2, 2.1); gl(4.0, 0.1, 1.5, 2.6); rc(4.72, 0.1, 0.05, 2.6, '#8a5a35'); rc(1.35, 0.55, 2.2, 0.06, '#8a5a35'); for (const [a, r] of [[1.9, 0.12], [2.5, 0.12], [3.1, 0.12]]) { c.fillStyle = '#ffcf7d'; c.beginPath(); c.arc(X(a), h - 2.35 * u, r * m, 0, 7); c.fill(); }
      rc(6.0, 0, L - 6, Y0, '#f0e9da'); rc(6.0, 0, 0.35, Y0, '#cdbb9b'); gl(6.6, 0, 5.4, 2.75); rc(6.6, 2.7, 5.4, 0.08, '#2a2d30'); for (const a of [6.6, 8.4, 10.2, 11.93]) rc(a, 0, 0.07, 2.75, '#2a2d30'); gl(12.9, 0.95, 3.6, 1.75); for (const a of [12.9, 14.7, 16.45]) rc(a, 0.95, 0.06, 1.75, '#2a2d30'); rc(12.9, 0.9, 3.65, 0.07, '#2a2d30');
      rc(10.35, 0.0, 1.55, 1.12, '#6b4a2e'); rc(10.35, 1.1, 1.55, 0.07, '#c69a62'); for (let i = 0; i < 9; i++) rc(10.45 + i * 0.16, 1.55, 0.07, 0.26 + (i % 3) * 0.05, ['#3f7a4a', '#a8632c', '#d9c06a', '#7a2b2b'][i % 4]); rc(10.4, 1.5, 1.45, 0.04, '#c69a62'); rc(16.9, 0, 1.0, 2.5, '#b9b2a4');
    }); plano(L, Y0, L / 2, Y0 / 2, 0.045, tx);
    const sg = (t1, t2, w, h, bg, fg, a, y, d) => plano(w, h, a, y, d, canvasTex(512, Math.round(512 * h / w), (c, W2, H2) => { c.fillStyle = bg; c.fillRect(0, 0, W2, H2); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 ${H2 * (t2 ? 0.48 : 0.62)}px Georgia, serif`; c.fillText(t1, W2 / 2, H2 * (t2 ? 0.36 : 0.54), W2 * 0.94); if (t2) { c.font = `600 ${H2 * 0.22}px system-ui, sans-serif`; c.fillText(t2, W2 / 2, H2 * 0.78, W2 * 0.9); } }));
    sg('SUSHI', 'COCINA JAPONESA', 2.4, 0.62, '#4b2a17', '#f3d9a4', 3.5, 3.2, 0.09); sg('BAR', 'TAPAS · ALMUERZOS · CAFÉ', 5.6, 0.66, '#8f1622', '#fff6e0', 10.2, 3.83, 0.14);
    // el toldo granate, con su faldón, y sus brazos
    const G = new T.BufferGeometry(), a0 = 6.4, a1 = 17.4, y = 3.45, o = 2.7, yb = 2.72, p = [], ix = [], n = 22; for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n), s = 0.03 * Math.sin(i * 1.7); p.push(a, y, -0.05, a, lerp(y, yb, 0.5) - 0.05, -o * 0.5, a, yb, -o, a, yb - 0.24 - (i % 2) * 0.045, -o + s * 0.4); if (i < n) for (let k = 0; k < 3; k++) { const q = i * 4 + k; ix.push(q, q + 1, q + 4, q + 1, q + 5, q + 4); } } for (const e of [a0, a1]) { const q = p.length / 3; p.push(e, y, -0.05, e, yb, -o, e, yb, -0.05); ix.push(q, q + 1, q + 2); }
    G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.setIndex(ix); G.computeVertexNormals(); const m = new T.Mesh(G, MAT(GRANA, 0.92, 0, { side: T.DoubleSide, emissive: GRANA, emissiveIntensity: 0.16 })); m.castShadow = true; g.add(m); add([[C(0.03, a1 - a0, 8), 0xd9d9d6, [(a0 + a1) / 2, yb, -o], [0, 0, Math.PI / 2]], [B(0.9, 1.25, 0.06), 0x2a211a, [12.45, 1.25, -0.1]], [B(0.8, 1.12, 0.02), 0x17231c, [12.45, 1.27, -0.14]]]);
    plano(0.78, 1.1, 12.45, 1.27, 0.155, canvasTex(256, 360, (c, w, h) => { c.fillStyle = '#17231c'; c.fillRect(0, 0, w, h); c.fillStyle = '#f2efe2'; c.textAlign = 'center'; c.font = '700 34px Georgia, serif'; c.fillText('HOY', w / 2, 44); c.font = '600 23px system-ui, sans-serif'; ['Calamares', 'Bravas', 'Clóchinas', 'Ensaladilla', 'Tortilla', 'Horchata'].forEach((t, i) => c.fillText(t, w / 2, 94 + i * 43)); }));
  }
  // ---- el suelo de la terraza, el bordillo amarillo y el zigzag de la calzada
  {
    const til = canvasTex(256, 256, (c, w) => { c.fillStyle = '#b9aa97'; c.fillRect(0, 0, w, w); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const k = 168 + Math.random() * 26 | 0; c.fillStyle = `rgb(${k},${k * 0.92 | 0},${k * 0.82 | 0})`; c.fillRect(i * 32 + 1, j * 32 + 1, 30, 30); } }, { repeat: true });
    const G = new Geo(), na = 72, nd = 30, D1 = 7.55; for (let i = 0; i <= na; i++) for (let j = 0; j <= nd; j++) { const a = -0.3 + i * (L + 0.6) / na, d = j * D1 / nd, [x, z] = W(a, d); G.v(a, groundH(x, z) - YG + 0.035, -d, 0, 1, 0, a / 1.6, d / 1.6); } for (let i = 0; i < na; i++) for (let j = 0; j < nd; j++) { const k = i * (nd + 1) + j; G.i.push(k, k + nd + 1, k + 1, k + 1, k + nd + 1, k + nd + 2); } const m = new T.Mesh(G.build(), MAT(0xffffff, 0.92, 0, { map: til, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -40 })); m.receiveShadow = true; g.add(m);
    const yl = 0xe0a91c, K = []; for (let a = 0.5; a < L; a += 1.5) { const [x, z] = W(a + 0.75, 7.6); K.push([B(1.49, 0.16, 0.2), a > 2.5 && a < 15 ? yl : 0xb8b3aa, [a + 0.75, groundH(x, z) - YG + 0.0, -7.65]]); } add(K, MAT(0xffffff, 0.8, 0, VC), false);
    const Z = new Geo(), pt = [[3.2, 8.05], [5.2, 10.0], [7.2, 8.05], [9.2, 10.0], [11.2, 8.05], [13.2, 10.0], [15.2, 8.05]], v = (a, d) => { const [x, z] = W(a, d); Z.v(a, groundH(x, z) - YG + 0.055, -d, 0, 1, 0, 0, 0); }; const ln = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / l * 0.055, nd2 = (q[0] - p[0]) / l * 0.055; for (let k = 0; k < 4; k++) { const s = Z.p.length / 3, e = u => [lerp(p[0], q[0], u), lerp(p[1], q[1], u)], a = e(k / 4), b = e((k + 1) / 4); v(a[0] + nx, a[1] + nd2); v(a[0] - nx, a[1] - nd2); v(b[0] - nx, b[1] - nd2); v(b[0] + nx, b[1] + nd2); Z.i.push(s, s + 1, s + 2, s, s + 2, s + 3); } }; for (let i = 0; i < pt.length - 1; i++) ln(pt[i], pt[i + 1]); ln([3.2, 8.05], [15.2, 8.05]);
    const zm = new T.Mesh(Z.build(), MAT(0xd8a21e, 0.85, 0, { side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -6 })); zm.receiveShadow = true; g.add(zm);
  }
  // ---- mesas, sillas y sombrillas: van sueltas (MUEB) para que se puedan volcar
  const mesas = [[4.3, 3.0], [4.3, 5.6], [7.6, 3.0], [7.6, 5.6], [10.9, 3.0], [10.9, 5.6], [14.2, 3.0], [14.2, 5.6], [17.0, 4.3]], pon = (a, d, ry = 0) => { const [x, z] = W(a, d); return { x, y: Math.max(groundH(x, z), YG) + 0.03, z, ry: RY + ry }; };
  const mesa = [[B(0.76, 0.045, 0.76), 0xc79a68, [0, 0.74, 0]], [B(0.7, 0.03, 0.7), 0x33363a, [0, 0.71, 0]], [C(0.035, 0.7, 10), 0x2a2d30, [0, 0.36, 0]], [B(0.5, 0.03, 0.07), 0x2a2d30, [0, 0.02, 0]], [B(0.07, 0.03, 0.5), 0x2a2d30, [0, 0.02, 0]]];
  const silla = [[B(0.47, 0.05, 0.46), 0x1a1c1e, [0, 0.44, 0]], [B(0.47, 0.44, 0.04), 0x1a1c1e, [0, 0.68, -0.23], [-0.13, 0, 0]], [B(0.04, 0.035, 0.42), 0x1a1c1e, [-0.24, 0.65, -0.02]], [B(0.04, 0.035, 0.42), 0x1a1c1e, [0.24, 0.65, -0.02]]]; for (const s of [-1, 1]) for (const f of [-1, 1]) silla.push([C(0.016, f > 0 ? 0.65 : 0.44, 8), 0xc3c8cb, [s * 0.22, f > 0 ? 0.325 : 0.22, f * 0.2]]); for (let i = 0; i < 5; i++) silla.push([B(0.44, 0.012, 0.012), 0x2f3336, [0, 0.52 + i * 0.075, -0.186 - i * 0.01], [0, 0, 0]]);
  const lm = mesas.map(([a, d]) => pon(a, d)), ls = [], asientos = []; mesas.forEach(([a, d], i) => { for (const [k, da, dd, ry] of [[0, -0.74, 0, Math.PI / 2], [1, 0.74, 0, -Math.PI / 2], [2, 0, -0.74, Math.PI], [3, 0, 0.74, 0]]) { if (i === 8 && k === 1) continue; const s = pon(a + da, d + dd, ry); ls.push(s); asientos.push({ i, k, a: a + da, d: d + dd, x: s.x, y: lm[i].y - 0.03, z: s.z, ma: mesas[i][0], md: mesas[i][1] }); } });
  const VM = MAT(0xffffff, 0.7, 0.05, VC); lm.mv = { r: 0.42, ma: 22, tu: 3, al: 0.3 }; ls.mv = { r: 0.26, ma: 6, tu: 1.6, al: 0.25 }; for (const o of lm) OBST.push([o.x, o.z, 0.42]); for (const o of ls) OBST.push([o.x, o.z, 0.26]); inst(mergeParts(mesa), VM, lm, world, true); inst(mergeParts(silla), VM, ls, world, true);
  const som = [[C(0.032, 2.55, 10), 0xe8e8e4, [0, 1.28, 0]], [B(0.55, 0.07, 0.55), 0x8d9093, [0, 0.04, 0]]], cp = new T.ConeGeometry(2.13, 0.62, 4, 1, true), fl = []; cp.rotateY(Math.PI / 4); som.push([cp, 0xfbfaf6, [0, 2.76, 0]], [C(0.05, 0.12, 8), 0xe8e8e4, [0, 3.08, 0]]); for (let k = 0; k < 4; k++) { const q = k * Math.PI / 2; fl.push([B(3.02, 0.2, 0.015), 0xf3f1ea, [Math.sin(q) * 1.505, 2.37, Math.cos(q) * 1.505], [0, q, 0]]); }
  const lp = [[5.9, 4.4], [9.25, 4.4], [12.6, 4.4]].map(([a, d]) => pon(a, d)); lp.mv = { r: 0.3, ma: 40, tu: 4, al: 1.2 }; for (const o of lp) OBST.push([o.x, o.z, 0.3]); inst(mergeParts([...som, ...fl]), MAT(0xffffff, 0.85, 0, { ...VC, side: T.DoubleSide }), lp, world, true);
  // lo que hay en las mesas ocupadas
  const cosas = [], vaso = (o, x, z, c) => cosas.push([[C(0.032, 0.11, 10, 0.026), c, [x, 0.82, z]], o], [[C(0.034, 0.012, 10), 0xf6f2e6, [x, 0.876, z]], o]);

  // =====================================================================================
  //  LA GENTE DE LA TERRAZA
  // =====================================================================================
  let CAMA = null, cargando = false; const FIG = [], psR = (h, s) => { h.sc.traverse(o => { if (o.isMesh) s(o, o.material.name); }); };
  const col = (r, c, bt) => { const m = MAT(0xffffff, r, 0); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('void main() {', 'varying float vHy; void main() { vHy = position.y;'); s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float vHy; void main() {').replace('#include <color_fragment>', `#include <color_fragment>\n diffuseColor.rgb = vHy > ${CINT.toFixed(3)} ? vec3(${c.join(',')}) : vec3(${bt.join(',')});`); }; m.customProgramCacheKey = () => 'bar' + c + bt; return m; }; let CINT = 0.98;
  function mujer(w) {   // el cuerpo de camarera.glb: de uniforme, o de calle para las clientas
    const h = humanoDe(CAMA); if (!h) return null; const inn = new T.Group(), body = new T.Group(); inn.add(body); body.add(h.root); body.rotation.y = Math.PI / 2; body.scale.setScalar(w.s || 0.93); scene.add(inn);
    psR(h, (o, n) => {   // el pelo, tupido también de lejos; y el mandil, un poco separado del pantalón para que no asome al andar
      if (n === 'melena') { o.material = o.material.clone(); o.material.alphaTest = 0.14; }
      if (n === 'mandil') { const q = o.geometry = o.geometry.clone(), p = q.attributes.position; q.computeBoundingBox(); const b = q.boundingBox, x0 = (b.min.x + b.max.x) / 2; for (let i = 0; i < p.count; i++) { p.setZ(i, p.getZ(i) + 0.03); p.setX(i, x0 + (p.getX(i) - x0) * 1.09); } p.needsUpdate = true; }
    });
    if (w.ropa) psR(h, (o, n) => { if (n === 'mandil') o.visible = false; else if (n === 'uniforme') o.material = col(0.85, w.ropa, w.bajo); else if (n === 'melena') { o.material = o.material.clone(); o.material.color.setRGB(...w.pelo); } else if (n === 'piel') { o.material = o.material.clone(); o.material.color.setRGB(...w.tz); } });
    if (w.gafas) { inn.updateMatrixWorld(true); const e = new T.Mesh(mergeParts([[B(0.055, 0.036, 0.008), 0x15110f, [-0.034, 0, 0]], [B(0.055, 0.036, 0.008), 0x15110f, [0.034, 0, 0]], [B(0.14, 0.007, 0.007), w.gafas, [0, 0.014, 0]]]), MAT(0xffffff, 0.2, 0.1, VC)), q = h.b.Head.getWorldPosition(V3()); h.root.worldToLocal(q); e.position.copy(q).add(V3(0, 0.082, 0.118)); h.root.add(e); inn.updateMatrixWorld(true); h.b.Head.attach(e); }
    return { h, inn, body, x: 0, z: 0, a: 0, t: Math.random() * 9, gait: 0, sp: 0, cr: 0, hop: 0, sk: 0, label: null, lt: 0, k: w.k, say: 0 };
  }
  // quién se sienta: [mesa, silla, quién]. Los de una mesa se miran y charlan
  const quien = [
    [1, 0, { top: [0.05, 0.13, 0.34], bot: [0.03, 0.05, 0.11], face: 'pol4', src: 'leo', gorra: 0x23324a, sz: [1.04, 1] }], [1, 1, { m: 1, ropa: [0.62, 0.2, 0.16], bajo: [0.05, 0.08, 0.17], pelo: [4.6, 2.7, 1.5], tz: [0.9, 0.8, 0.74], gafas: 0x8a5a2c, s: 0.95 }],
    [3, 0, { top: [0.62, 0.6, 0.55], bot: [0.1, 0.09, 0.07], face: 'pol1', src: 'kai', hair: [0.23, 0.215, 0.19], sz: [1.05, 0.98] }], [3, 2, { top: [0.1, 0.24, 0.14], bot: [0.03, 0.04, 0.09], face: 'soc', src: 'kai', hair: [0.03, 0.02, 0.014], sz: [1, 1] }],
    [5, 1, { m: 1, ropa: [0.72, 0.72, 0.68], bajo: [0.42, 0.33, 0.22], pelo: [9, 6.6, 3.8], tz: [1, 0.93, 0.88], gafas: 0x20242a, s: 0.97 }], [5, 3, { top: [0.5, 0.36, 0.06], bot: [0.03, 0.05, 0.11], face: 'nico', src: 'kai', hair: [0.09, 0.05, 0.024], sz: [0.99, 1] }],
    [6, 0, { top: [0.3, 0.05, 0.07], bot: [0.02, 0.02, 0.03], face: 'pol2', src: 'leo', hair: [0.16, 0.08, 0.035], sz: [1.02, 1.01], phone: 1 }], [8, 0, { m: 1, ropa: [0.08, 0.2, 0.3], bajo: [0.6, 0.58, 0.52], pelo: [1, 1, 1], tz: [0.72, 0.6, 0.54], s: 0.94 }],
  ], lista = IS_MOBILE ? quien.filter((q, i) => i !== 3 && i !== 6 && i !== 7) : quien;
  // ---- la comida: cada plato, sus piezas en (x, z) de la mesa
  const CP = 0.765, fuente = (x, z, r = 0.11) => [[C(r, 0.014, 20, r * 0.8), 0xf7f6f1, [x, CP + 0.007, z]]], bola = (r, c, x, y, z, s) => [new T.SphereGeometry(r, 8, 6), c, [x, y, z], [0, 0, 0], s || [1, 1, 1]];
  const COME = {
    olivas(x, z) {
      const p = [[C(0.07, 0.035, 16, 0.045), 0xf2efe6, [x, CP + 0.018, z]]];
      for (let i = 0; i < 9; i++) p.push(bola(0.0155, i % 3 ? 0x7d8f2a : 0x5f7420, x + Math.cos(i * 2.4) * 0.016 * Math.sqrt(i), CP + 0.043 + (i < 3 ? 0.012 : 0), z + Math.sin(i * 2.4) * 0.016 * Math.sqrt(i), [1.2, 1, 1]));
      return p;
    },
    bravas(x, z) {
      const p = fuente(x, z);
      for (let i = 0; i < 11; i++) p.push([B(0.032, 0.03, 0.032), i % 2 ? 0xe2a83c : 0xd2912c, [x + Math.cos(i * 2.4) * 0.024 * Math.sqrt(i), CP + 0.03 + (i < 4 ? 0.022 : 0), z + Math.sin(i * 2.4) * 0.024 * Math.sqrt(i)], [i, i * 2, i * 0.7]]);
      p.push(bola(0.05, 0xc23a1c, x, CP + 0.052, z, [1, 0.35, 0.9]), bola(0.026, 0xf6eccb, x + 0.012, CP + 0.068, z, [1.2, 0.4, 1]));
      return p;
    },
    calamares(x, z) {
      const p = fuente(x, z);
      for (let i = 0; i < 8; i++) p.push([new T.TorusGeometry(0.024, 0.0095, 6, 12), i % 2 ? 0xe0a544 : 0xcf8f34, [x + Math.cos(i * 2.4) * 0.025 * Math.sqrt(i), CP + 0.026 + (i < 3 ? 0.018 : 0), z + Math.sin(i * 2.4) * 0.025 * Math.sqrt(i)], [1.57 + 0.3 * Math.sin(i * 3), 0.3 * Math.cos(i * 5), 0]]);
      p.push([new T.CylinderGeometry(0.03, 0.03, 0.016, 12, 1, false, 0, 2.1), 0xf2d84a, [x + 0.07, CP + 0.024, z - 0.04]]);
      return p;
    },
    tortilla(x, z) {
      return [...fuente(x, z), [new T.CylinderGeometry(0.088, 0.09, 0.042, 22, 1, false, 0, 5.1), 0xe3b13f, [x, CP + 0.035, z]], [new T.CylinderGeometry(0.078, 0.078, 0.004, 20, 1, false, 0, 5.1), 0xb8782a, [x, CP + 0.057, z]]];
    },
    jamon(x, z) {
      const p = fuente(x, z);
      for (let i = 0; i < 7; i++) p.push([C(0.036, 0.005, 9), i % 2 ? 0xa3282c : 0xbb4038, [x + Math.cos(i * 0.9) * 0.05, CP + 0.018 + i * 0.002, z + Math.sin(i * 0.9) * 0.05], [0.15, i, 0.1], [1, 1, 0.7]]);
      return p;
    },
  };
  const TAPAS = [['bravas', 'calamares'], ['tortilla', 'olivas'], ['jamon', 'bravas'], ['calamares', 'olivas']];
  [...new Set(lista.map(q => q[0]))].forEach((i, n) => {   // cada mesa, sus bebidas, dos platos y las servilletas
    vaso(i, 0.24, 0.1, i % 2 ? 0xd98c1f : 0x7a2f12);
    vaso(i, -0.24, -0.1, i % 3 ? 0xe2a93a : 0xf2f3ee);
    const [a, b] = TAPAS[n % 4];
    for (const p of [...COME[a](-0.08, 0.12), ...COME[b](0.1, -0.12)]) cosas.push([p, i]);
    cosas.push([[B(0.1, 0.07, 0.07), 0xe9e6dc, [-0.27, 0.8, 0.27]], i]);
  });
  const vaj = new Map(); for (const [p, i] of cosas) { if (!vaj.has(i)) vaj.set(i, []); vaj.get(i).push(p); } const vajM = [...vaj].map(([i, p]) => { const m = new T.Mesh(mergeParts(p), VM), o = lm[i]; m.position.set(o.x, o.y, o.z); m.rotation.y = o.ry; m.castShadow = true; world.add(m); return { m, i }; });
  const CH = ['¡Qué bien se está aquí!', 'Ponme otra, por favor', '¿Has visto el velero?', 'Esas bravas, de escándalo', 'Hoy hace un día redondo', '¡Vaya solecito!', 'Luego nos damos un baño', '¿Pedimos unos calamares?'];
  function sienta() {   // va creando a la gente poco a poco, para no dar tirones
    const [i, k, w] = lista[FIG.length], s = asientos.find(q => q.i === i && q.k === k); let f; if (w.m) f = mujer({ ...w, k: 'sit' }); else f = psBuild({ k: 'sit', ...w, x: s.x, z: s.z }); if (!f) return; if (IS_MOBILE) f.inn.traverse(o => { if (o.isMesh) o.castShadow = false; }); const [mx, mz] = W(s.ma, s.md); Object.assign(f, { x: s.x, z: s.z, i, a: Math.atan2(mz - s.z, mx - s.x), h0: 0, say: 5 + Math.random() * 14, fase: Math.random() * 20 }); f.obS = MUEB.find(e => Math.abs(e.o.x - s.x) < 0.02 && Math.abs(e.o.z - s.z) < 0.02); FIG.push(f);
  }
  function pose(f, dt, t) {   // sentado a la mesa: bebe, gesticula y, si le tiras la silla, se levanta
    const h = f.h, T1 = (t + f.fase) % 14, cerca = Math.hypot(R.x - f.x, R.z - f.z) < 5 && R.state === 'walk'; const caida = f.obS && f.obS.ob && Math.hypot(f.obS.x - f.obS.x0, f.obS.z - f.obS.z0) > 0.35; f.pie = clamp((f.pie || 0) + (caida ? dt : -dt) * 1.6, 0, 1); if (caida && !f.qj) { f.qj = true; psSay(f, ['¡Eh, mi silla!', '¡Pero bueno! ¿Qué haces?', '¡La terraza no es un circuito!'][Math.random() * 3 | 0], 3); } if (!caida) f.qj = false;
    if (f.pie > 0) { PSV.W.sp = 0; PSV.W.cr = 0; PSV.W.pu = 0; PSV.W.gait = 0; poseWalk(PSV.W, h, 'kite', t); saveJ(); } psChair(f, h, t);
    if (f.phone) { J.aF.set(0.05, 0.86, 0.22); J.aB.set(-0.05, 0.86, 0.22); psElb(J.eF, J.sF, J.aF, 1, 0.12); psElb(J.eB, J.sB, J.aB, -1, 0.12); J.gF = J.gB = 0.75; J.hd.z += 0.03; if (f.tel) { f.tel.position.set(0, 0.93, 0.25); f.tel.rotation.set(-0.7, 0, 0); } }
    else { J.aF.set(0.17, 0.79, 0.28); J.aB.set(-0.17, 0.79, 0.28); const b = ease(clamp(T1 / 0.8, 0, 1)) * (1 - ease(clamp((T1 - 2.6) / 0.8, 0, 1))), ge = T1 > 6 && T1 < 10 ? Math.sin((T1 - 6) / 4 * Math.PI) : 0; J.aF.lerp(PSV.a.set(0.04, 1.2, 0.13), b); J.aB.y += ge * (0.16 + 0.05 * Math.sin(t * 6)); J.aB.x -= ge * 0.1; psElb(J.eF, J.sF, J.aF, 1, 0.12, -0.1); psElb(J.eB, J.sB, J.aB, -1, 0.12, -0.1); J.gF = lerp(0.3, 0.8, b); J.gB = 0.25; J.hd.x += 0.02 * Math.sin(t * 0.7 + f.fase); }
    if (f.pie > 0) mixJ(1 - ease(f.pie) < 0 ? 0 : 1 - ease(f.pie)); f.inn.position.set(f.x, YG + 0.03, f.z); f.inn.rotation.set(0, -f.a, 0); f.inn.updateMatrixWorld(true); poseHuman(h, J);
    if ((f.say -= dt) < 0) { f.say = 16 + Math.random() * 22; if (Math.hypot(R.x - f.x, R.z - f.z) < 14 && !(f.lt > 0)) psSay(f, CH[Math.random() * CH.length | 0], 3); }
  }

  // =====================================================================================
  //  LA CAMARERA
  // =====================================================================================
  const PTA = [11.1, 0.12], K = { st: 'dentro', t: 0, n: 0, ped: null, cam: [], wait: 0, mesa: 0 }, CARTA = [['cafe', 'CAFÉ', 'café'], ['cerveza', 'CERVEZA', 'una cerveza'], ['horchata', 'HORCHATA', 'una horchata']]; let M = null;
  const bandeja = add([[C(0.19, 0.018, 26), 0x24272a, [0, 0, 0]], [C(0.195, 0.012, 26), 0xb9bdc0, [0, -0.008, 0]]]), libreta = add([[B(0.09, 0.13, 0.012), 0xf4f1e6, [0, 0, 0]], [B(0.092, 0.03, 0.014), GRANA, [0, 0.055, 0]], [C(0.004, 0.13, 6), 0x1b3f8a, [0.07, 0.02, 0.02], [0.4, 0, -0.5]]]); g.remove(bandeja, libreta); bandeja.visible = libreta.visible = false;
  // lo que se pide: a, lo que se coge con la mano, con el pie en su origen (liq, lo que se va bebiendo); b, lo que se queda en la mesa. Siempre con olivas
  const CRIS = MAT(0xffffff, 0.08, 0, { transparent: true, opacity: 0.3, depthWrite: false }), GEO = {}, geo = (k, f) => GEO[k] ||= mergeParts(f());
  const baja = L => L.map(([g, c, [x, y, z], ...r]) => [g, c, [x, y - CP, z], ...r]);
  function plato(k) {
    const a = new T.Group(), b = new T.Mesh(geo('b' + k, () => [...baja(COME.olivas(k === 'cafe' ? -0.06 : -0.02, 0.06)), ...(k === 'cafe' ? [[C(0.07, 0.01, 18), 0xf7f6f1, [0.23, 0.005, -0.03]]] : [[C(0.05, 0.004, 14), GRANA, [0.23, 0.002, -0.03]]])]), VM);
    let liq = null;
    if (k === 'cafe') a.add(new T.Mesh(geo('cafe', () => [[C(0.036, 0.06, 16, 0.026), 0xf7f6f1, [0, 0.04, 0]], [C(0.032, 0.004, 14), 0x3a2014, [0, 0.07, 0]], [new T.TorusGeometry(0.018, 0.005, 6, 12), 0xf7f6f1, [0.042, 0.042, 0]]]), VM));
    else {
      const ce = k === 'cerveza', h = ce ? 0.17 : 0.15;
      liq = new T.Mesh(geo(k, () => ce ? [[C(0.036, 0.125, 16, 0.029), 0xe8a21c, [0, 0.0625, 0]], [C(0.037, 0.025, 16, 0.036), 0xfffaf0, [0, 0.137, 0]]] : [[C(0.034, 0.13, 16, 0.029), 0xf1e8d2, [0, 0.065, 0]]]), VM);
      liq.position.y = 0.006;
      const v = new T.Mesh(geo('v' + k, () => [[new T.CylinderGeometry(0.041, 0.033, h, 18, 1, true), 0xffffff, [0, h / 2, 0]], [C(0.033, 0.006, 16), 0xffffff, [0, 0.003, 0]]]), CRIS);
      a.add(liq, v);
    }
    b.castShadow = true;
    return { a, b, liq };
  }
  const lejos = () => { const [a, d] = F.inv(R.x, R.z), x = Math.max(0, 3 - a, a - 17.5), z = Math.max(0, -d, d - 7.4); return R.state === 'walk' && !__TW.on.v && WK.ph === 'free' ? Math.hypot(x, z) : sen() ? 0 : 99; };
  // camino: dos pasillos (pegado a la pared y junto al bordillo) unidos por los huecos entre mesas
  const HUE = [2.7, 5.95 + 0.0, 9.25, 12.55, 15.75], via = (p, q) => { const pa = p[1] < 4.3 ? 1.45 : 7.0, qa = q[1] < 4.3 ? 1.45 : 7.0, o = [[p[0], pa]]; if (pa !== qa) { const h = HUE.reduce((a, b) => Math.abs(b - p[0]) + Math.abs(b - q[0]) < Math.abs(a - p[0]) + Math.abs(a - q[0]) ? b : a); const w = Math.abs(h - 9.25) < 0.1 || Math.abs(h - 5.95) < 0.1 || Math.abs(h - 12.55) < 0.1 ? h + 0.55 : h; o.push([w, pa], [w, qa]); } o.push([q[0], qa], q); return o.filter((e, i, l) => !i || Math.hypot(e[0] - l[i - 1][0], e[1] - l[i - 1][1]) > 0.05); };
  const pos = () => F.inv(M.x, M.z), ve = q => { K.cam = via(pos(), q); }, anda = (dt, v = 1.35) => { if (!K.cam.length) { M.sp = lerp(M.sp, 0, clamp(dt * 6, 0, 1)); return true; } const p = W(...K.cam[0]); if (psGo(M, p, v, dt) || Math.hypot(p[0] - M.x, p[1] - M.z) < 0.22 && K.cam.length > 1) K.cam.shift(); return !K.cam.length; }, mira = dt => psTurn(M, Math.atan2(R.z - M.z, R.x - M.x), dt, 4);
  const junto = () => { let [a, d] = F.inv(R.x, R.z); a = clamp(a, 2.8, 17.2); d = d < 4.3 ? 1.45 : 7.0; const p = F.inv(R.x, R.z), s = pos(); if (Math.abs(p[0] - a) + Math.abs(p[1] - d) < 1.4) a += (s[0] < a ? -1 : 1) * 1.5; return [clamp(a, 2.4, 17.6), d]; };
  const pasa = (s, t = 0) => { K.st = s; K.t = t; };
  const pide = document.createElement('div'); pide.id = 'barPide'; pide.hidden = true; pide.innerHTML = CARTA.map(q => `<button data-k="${q[0]}">${q[1]}</button>`).join(''); $('hud').append(pide);
  { const s = document.createElement('style'); s.textContent = '#barPide { position: absolute; left: 50%; transform: translateX(-50%); bottom: calc(176px + env(safe-area-inset-bottom)); display: flex; gap: 8px; pointer-events: auto; z-index: 3; } #barPide[hidden] { display: none; } #barPide button { border: 2px solid #fff; background: rgba(143,22,34,.92); color: #fff; font: 900 13px/1 system-ui, sans-serif; padding: 13px 14px; border-radius: 24px; touch-action: none; white-space: nowrap; } @media (max-width: 520px) and (orientation: portrait) { #barPide { bottom: calc(300px + env(safe-area-inset-bottom)); } }'; document.head.appendChild(s); }
  function encarga(k) { if (K.st !== 'nota') return; const q = CARTA.find(e => e[0] === k); K.ped = q; psSay(M, '¡Marchando! Te traigo ' + q[2] + ' y olivas', 3.4); VOZ.di('bar-' + k, M); K.n++; pasa('apunta'); sfxThump(400, 0.05, 0.05); }
  pide.addEventListener('click', e => { const b = e.target.closest('button'); if (b && !GAME.paused) encarga(b.dataset.k); });
  function sirve() {   // la mesa libre más cercana a ti que siga en pie
    if (sen()) return SENTAR.S.s.i; const oc = lista.map(q => q[0]); let b = 0, bd = 1e9; mesas.forEach(([a, d], i) => { if (oc.includes(i)) return; const [x, z] = W(a, d), e = MUEB.find(m => Math.abs(m.o.x - lm[i].x) < 0.02 && Math.abs(m.o.z - lm[i].z) < 0.02); if (e && e.ob && Math.hypot(e.x - e.x0, e.z - e.z0) > 0.3) return; const q = Math.hypot(R.x - x, R.z - z); if (q < bd) { bd = q; b = i; } }); return b;
  }
  const sen = () => !!window.__SEN && SENTAR.S.on;
  function ojo() {   // después de la primera cerveza
    if (!M || K.st === 'nota') return;
    VOZ.di('bar-ojo', M);
    if (M.inn.visible) psSay(M, 'Y ahora no cojas el coche, ¿eh?', 3.4);
  }
  function vive(dt, t) {
    K.t += dt; const n = lejos(), dR = Math.hypot(R.x - M.x, R.z - M.z), s = K.st; M.inn.visible = s !== 'dentro'; bandeja.visible = s === 'trae' || s === 'deja' && K.t < 0.7; libreta.visible = s === 'nota' || s === 'apunta';
    if (s === 'dentro') { [M.x, M.z] = W(...PTA); M.a = Math.atan2(F.n[1], F.n[0]); M.sp = 0; if (K.wait > 0) K.wait -= dt; else if (K.ped) { if (K.t > 3.2) { K.mesa = sirve(); const [a, d] = mesas[K.mesa]; ve([a + (a > 9 ? -0.0 : 0.0), d < 4.3 ? 1.75 : 6.7]); if (K.lleva) K.lleva.removeFromParent(); const p = plato(K.ped[0]), g = K.lleva = new T.Group(); p.a.position.set(0.09, 0.008, -0.03); p.b.position.set(-0.14, 0.008, 0); g.add(p.a, p.b); g.scale.setScalar(0.85); bandeja.add(g); pasa('trae'); } } else if (sen() && SENTAR.espera()) { ve(junto()); pasa('sale'); } }
    else if (s === 'sale') { if (n > 13 || !sen()) { ve([PTA[0], 0.5]); pasa('entra'); return; } if (anda(dt, 1.5) || dR < 1.7) { K.cam = []; pasa('saluda'); K.otra = sen() && SENTAR.S.veces > 0; psSay(M, K.otra ? '¿Qué? ¿Te pongo otra cosa, ca*****?' : '¡Hola! ¿Cómo estás, ca*****?', 2.6); VOZ.di(K.otra ? 'bar-otra' : 'bar-hola', M); } }
    else if (s === 'saluda') { anda(dt); mira(dt); if (K.t > 2.4) { pasa('nota'); if (!K.otra) psSay(M, '¿Qué quieres tomar, hijo de p***?', 4); } }
    else if (s === 'nota') { anda(dt); mira(dt); if (dR > 3.6 && K.t > 1.2 && n < 4) { ve(junto()); pasa('sigue'); } else if (n > 9 || K.t > 45 || !sen()) { psSay(M, '¡Hasta luego! ¡Aquí estamos!', 2.4); ve([PTA[0], 0.5]); pasa('entra'); } }
    else if (s === 'sigue') { if (n > 9) { ve([PTA[0], 0.5]); pasa('entra'); } else if (anda(dt, 1.4) || dR < 1.8) { K.cam = []; pasa('nota'); } }
    else if (s === 'apunta') { M.sp = 0; mira(dt); if (K.t > 1.5) { ve([PTA[0], 0.5]); pasa('entra'); } }
    else if (s === 'entra') { if (anda(dt, 1.55)) { pasa('dentro'); K.wait = K.ped ? 0 : 5; } }
    else if (s === 'trae') { if (anda(dt, 1.15)) pasa('deja'); }
    else if (s === 'deja') { const [x, z] = W(...mesas[K.mesa]); M.sp = 0; psTurn(M, Math.atan2(z - M.z, x - M.x), dt, 5); if (K.t > 0.7 && K.ped) { const p = K.lleva, o = lm[K.mesa]; K.lleva = null; if (sen()) { p.removeFromParent(); SENTAR.sirve(K.ped[0]); } else { p.position.set(o.x, o.y + 0.765, o.z); p.rotation.set(0, o.ry, 0); world.add(p); K.pu = { p, t: 0 }; } if (n < 12) { psSay(M, '¡Aquí tienes, ca*****! ¡Que aproveche!', 3); VOZ.di('bar-toma', M); R.score += 50;  } K.ped = null; } if (K.t > 2.2) { ve([PTA[0], 0.5]); K.n++; pasa('entra'); } }
    if (K.pu && (K.pu.t += dt) > 60) { world.remove(K.pu.p); K.pu = null; }
    if (n > 25 && s !== 'dentro' && s !== 'entra') { K.ped = null; ve([PTA[0], 0.5]); pasa('entra'); }
  }
  const poseCam = (f, h, t) => {
    const s = K.st; if (bandeja.visible) { J.aF.set(0.2, 1.13, 0.3); psElb(J.eF, J.sF, J.aF, 1, 0.1, -0.1); J.gF = 0.15; if (s === 'deja') { const q = ease(K.t / 0.7); J.aF.lerp(PSV.a.set(0.12, 0.95, 0.5), q); } bandeja.position.set(J.aF.x - 0.02, J.aF.y + 0.055, J.aF.z + 0.06); }
    else if (libreta.visible) { const w = s === 'apunta' ? 0.012 * Math.sin(t * 22) : 0; J.aB.set(-0.09, 1.1, 0.27); J.aF.set(0.05 + w, 1.13, 0.27 + w); psElb(J.eB, J.sB, J.aB, -1, 0.12, -0.12); psElb(J.eF, J.sF, J.aF, 1, 0.12, -0.12); J.gB = 0.5; J.gF = 0.7; if (s === 'apunta') { J.hd.z += 0.03; J.hd.y -= 0.01; } libreta.position.set(-0.06, 1.15, 0.31); libreta.rotation.set(-0.9, 0, 0.1); }
    else if (s === 'saluda' && K.t < 1.9) { const u = ease(K.t / 0.35) * (1 - ease((K.t - 1.5) / 0.4)); J.aF.lerp(PSV.a.set(0.34 + 0.07 * Math.sin(t * 10), 1.5, 0.14), u); J.eF.lerp(PSV.a.set(0.36, 1.18, 0.04), u); J.gF = lerp(0.3, 0.05, u); }
  };

  // ---- cada fotograma
  let ck = 0; const cx = W(10, 4);
  function tick(dt, t) {
    const d = Math.hypot(camera.position.x - cx[0], camera.position.z - cx[1]); if (d > 420) { if (FIG.on !== false) { FIG.on = false; for (const f of FIG) { f.inn.visible = false; if (f.label) f.label.visible = false; } if (M) { M.inn.visible = false; if (M.label) M.label.visible = false; } } if (!pide.hidden) pide.hidden = true; return; } FIG.on = true;
    if (!cargando && d < 330 && RIDERS.kai) { cargando = true; VOZ.pre(['hola', 'otra', 'cafe', 'cerveza', 'horchata', 'toma', 'ojo'].map(k => 'bar-' + k)); loader.load('camarera.glb?v=1', q => { CAMA = q.scene; }, undefined, () => setTimeout(() => { cargando = false; }, 9000)); }
    if (CAMA && RIDERS.kai && RIDERS.leo && d < 260 && ck++ % 12 === 0) { if (!M) { M = mujer({ k: 'cam', s: 0.94 }); if (M) { M.pose = poseCam; M.inn.visible = false; M.body.add(bandeja, libreta); } } else if (FIG.length < lista.length) sienta(); }
    for (const v of vajM) { const e = v.e ||= MUEB.find(m => Math.abs(m.o.x - lm[v.i].x) < 0.02 && Math.abs(m.o.z - lm[v.i].z) < 0.02); v.m.visible = !(e && e.ob && Math.hypot(e.x - e.x0, e.z - e.z0) + Math.abs(e.fa || 0) > 0.12); }
    for (const f of [...FIG, M]) {
      if (!f) continue; const q = Math.hypot(camera.position.x - f.x, camera.position.z - f.z), on = q < 170; f.lt -= dt; if (f === M) { if (GAME.running) vive(dt, t); } else f.inn.visible = on; if (f.label) f.label.visible = on && f.inn.visible && f.lt > 0; if (!on || !f.inn.visible) continue;
      f.sk++; if (q > 45 && f.sk % 3) continue; f === M ? psPose(f, dt * (q > 45 ? 3 : 1), t) : pose(f, dt * (q > 45 ? 3 : 1), t); if (f.label && f.label.visible) { const s = clamp(q / 9, 0.3, 2.2); f.label.position.set(f.x, f.inn.position.y + (f === M ? 1.95 : 1.6), f.z); f.label.scale.set(3.6 * s, 0.45 * s, 1); }
    }
    const v = !(M && K.st === 'nota' && lejos() < 5 && Math.hypot(R.x - M.x, R.z - M.z) < 5); if (pide.hidden !== v) pide.hidden = v;
  }
  const solido = (x, z) => [...FIG, M].some(f => f && f.inn.visible && Math.hypot(f.x - x, f.z - z) < 0.42 && Math.hypot(f.x - R.x, f.z - R.z) > Math.hypot(f.x - x, f.z - z));
  return { tick, FIG, K, encarga, W, solido, lista, cam: () => M, asientos, quien, plato, ojo };
})();
