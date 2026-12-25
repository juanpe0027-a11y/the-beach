'use strict';
// =====================================================================================
//  EL VENDEDOR DE COCHES, un golpe de humor en el parking (aparcamiento.js): le vende a un cliente una furgoneta con el morro roto. Al acercarte
//  empieza la charla; se sube, la arranca, sale humo blanco por todas partes, lo cuenta desde dentro, se baja y descansan un rato.
//  Los dos son inventados (herramientas/trato121.py) y la chapa de PARÍS también. No sale en el mapa. Cada uno lo ve a su aire: no va por la sala.
//  Ejes de la furgoneta: +X hacia delante, +Z su derecha.
// =====================================================================================
const VENTA = (() => {
  const S0 = APARCA.SITIO, C = Math.cos(S0.h), S = Math.sin(S0.h);
  const mundo = (x, z) => [S0.x + C * x - S * z, S0.z + S * x + C * z], ang = (x, z) => Math.atan2(S * x + C * z, C * x - S * z);
  const g = new T.Group(); g.visible = false; let hecho = false, puerta = null, Y0 = 0;

  // =====================================================================================
  //  LA FURGONETA
  // =====================================================================================
  const E = { L: 2.3, H: 1.95, r: 0.1, ejes: [-1.32], rr: 0.31, cx: [9, 9], ancho: () => 0.885,
    P: [[0.27, -2.08, 1.02], [0.45, -2.13, 1.04], [0.95, -2.15, 1.1], [1.04, -2.14, 1.12], [1.1, -2.13, 1.04],
      [1.62, -2.05, 0.4], [1.72, -2, 0.22], [1.79, -1.93, -0.02], [1.83, -1.8, -0.5]] };
  const PUE = [[-0.26, 0.4], [0.86, 0.4], [0.97, 1.0], [0.93, 1.08], [0.36, 1.61], [-0.26, 1.66]], VP = [[-0.18, 1.07], [0.8, 1.07], [0.31, 1.53], [-0.18, 1.57]];
  const VL = [[[-1.2, 1.08], [-0.4, 1.08], [-0.4, 1.58], [-1.2, 1.57]], [[-1.93, 1.09], [-1.32, 1.09], [-1.32, 1.56], [-1.85, 1.53]]];
  const PAR = [[-0.74, 1.08], [0.74, 1.08], [0.62, 1.6], [-0.62, 1.6]], VT = [[-0.6, 1.08], [0.6, 1.08], [0.55, 1.52], [-0.55, 1.52]], NADA = () => {};
  const camino = (c, q) => { c.beginPath(); q.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...p)); };
  function raja(c, cx, cy) {   // el parabrisas estallado: astillas blancas que salen del golpe
    c.lineCap = 'round'; let n = 7; const az = () => (n = (n * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 70; i++) {
      let a = az() * TAU, x = cx, y = cy; c.strokeStyle = `rgba(235,250,245,${0.35 + az() * 0.55})`; c.lineWidth = 0.002 + az() * 0.005; c.beginPath(); c.moveTo(x, y);
      for (let k = 0; k < 9; k++) { const l = 0.03 + az() * 0.09; a += (az() - 0.5) * 0.7; x += Math.cos(a) * l; y += Math.sin(a) * l * 0.7; c.lineTo(x, y); } c.stroke();
    }
    for (let r = 0.04; r < 0.75; r += 0.035 + az() * 0.03) {
      c.strokeStyle = `rgba(225,245,240,${Math.max(0.2, 0.7 - r * 0.6)})`; c.lineWidth = 0.003; c.beginPath();
      for (let a = 0; a <= TAU + 0.1; a += 0.3) { const q = r * (0.85 + az() * 0.3); c[a ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * q, cy + Math.sin(a) * q * 0.6); } c.stroke();
    }
    for (let i = 0; i < 420; i++) {
      const a = az() * TAU, r = az() ** 1.6 * 0.6; c.fillStyle = `rgba(240,255,250,${az() * 0.55})`;
      c.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.55, 0.006 + az() * 0.018, 0.004 + az() * 0.012);
    }
  }
  const CAJA = {
    lado(D) {
      D.pol('plas', [[-2.4, 0.2], [-1.75, 0.2], [-1.85, 0.52], [-2.4, 0.6]]); D.caja('plas', -0.9, 0.6, 0.6, 0.1, 0.02); D.caja('plas', -0.88, 0.2, 1.95, 0.1, 0);
      D.lin('junta', [[-1.27, 0.4], [-1.27, 1.72]], 0.012); D.lin('junta', [[-1.95, 1.0], [-1.3, 1.0]], 0.012); D.lin('plas', [[-2.0, 1.64], [-1.27, 1.66]], 0.014);
      D.caja('plas', -0.42, 0.88, 0.09, 0.05, 0.02); D.pol('rojo', [[-2.4, 0.8], [-2.02, 0.8], [-2.02, 1.3], [-2.4, 1.3]]);
      for (const [x, y, w] of [[-1.7, 0.5, 0.5], [-0.8, 0.34, 0.7], [-2.0, 0.66, 0.3], [0.9, 0.7, 0.2]]) D.mancha(x, y, w);
      for (const q of VL) D.pol('cerco', q, 0.06); D.pol('cerco', PUE, 0.03); for (const q of [...VL, PUE]) D.quita(q);
      D.cir('plas', -1.32, 0.31, 0.4); D.cir('hueco', -1.32, 0.31, 0.365); D.caja('hueco', -1.685, 0, 0.73, 0.31, 0);
    },
    frente(D) { D.caja('plas', -1.2, 0, 2.4, 1.02, 0); D.caja('hueco', -0.7, 0.4, 1.4, 0.5, 0.1); D.pol('cerco', PAR, 0.08); D.quita(PAR); },
    cola(D) {
      D.caja('plas', -1.2, 0.2, 2.4, 0.36, 0); D.pol('cerco', VT, 0.06); D.quita(VT); D.lin('junta', [[-0.78, 0.56], [-0.78, 1.68], [0.78, 1.68], [0.78, 0.56]], 0.014);
      D.caja('plas', -0.3, 0.98, 0.6, 0.05, 0.02); for (const s of [-1, 1]) D.caja('rojo', s > 0 ? 0.8 : -0.98, 0.8, 0.18, 0.5, 0.02); D.caja('placa', -0.26, 0.76, 0.52, 0.11, 0.01); D.mancha(0.3, 0.6, 0.5);
    }
  };
  const HOJA = { frente: NADA, cola: NADA, lado(D) {
    D.pol('chapa', PUE); D.lin('junta', [...PUE, PUE[0]], 0.022); D.pol('cerco', VP, 0.05); D.caja('plas', -0.3, 0.6, 1.2, 0.1, 0.02); D.caja('plas', -0.2, 0.88, 0.17, 0.05, 0.02); D.mancha(0.3, 0.45, 0.5); D.quita(VP);
  } };
  const LUNA = {
    lado(D) { for (const q of VL) D.libre(c => { camino(c, q); c.fillStyle = 'rgba(18,30,34,.62)'; c.fill(); }); },
    cola(D) { D.libre(c => { camino(c, VT); c.fillStyle = 'rgba(18,30,34,.6)'; c.fill(); }); },
    frente(D) { D.libre(c => { camino(c, PAR); c.clip(); c.fillStyle = 'rgba(150,196,186,.42)'; c.fillRect(-1, 1, 2, 1); raja(c, 0.28, 1.2); raja(c, -0.3, 1.16); }); }
  };
  function carroceria() {
    const geo = APARCA.cuerpo(E), M = (d, fondo, x = {}) => new T.MeshStandardMaterial({ map: APARCA.hoja(E, d, 0, fondo), roughness: 0.42, metalness: 0.05, alphaTest: 0.5, ...x });
    const mC = M(CAJA, 'chapa'), mP = M(HOJA, null, { side: T.DoubleSide });
    const sub = (s, dx, dz) => {   // la puerta es el trozo de costado que cae en su hueco
      const P = geo.attributes, o = { position: [], normal: [], uv: [] };
      for (let i = 0; i < P.position.count; i += 3) {
        const x = (P.position.getX(i) + P.position.getX(i + 1) + P.position.getX(i + 2)) / 3, z = P.position.getZ(i) * s; if (z < 0.6 || x < -2 || x > 1.2 || Math.abs(P.normal.getZ(i)) < 0.5) continue;
        for (let k = i; k < i + 3; k++) { o.position.push(P.position.getX(k) - dx, P.position.getY(k), P.position.getZ(k) - dz); o.normal.push(P.normal.getX(k), P.normal.getY(k), P.normal.getZ(k)); o.uv.push(P.uv.getX(k), P.uv.getY(k)); }
      }
      const G = new T.BufferGeometry(); for (const k in o) G.setAttribute(k, new T.Float32BufferAttribute(o[k], k === 'uv' ? 2 : 3)); return new T.Mesh(G, mP);
    };
    const c = new T.Mesh(geo, mC), d = new T.Mesh(geo, M(CAJA, 'chapa', { side: T.BackSide, color: 0x24262a, roughness: 0.9 }));
    const v = new T.Mesh(geo, new T.MeshStandardMaterial({ map: APARCA.hoja(E, LUNA, 0, null), transparent: true, depthWrite: false, roughness: 0.12, side: T.DoubleSide }));
    puerta = new T.Group(); puerta.position.set(0.95, 0, -0.87); const pi = sub(-1, 0.95, -0.87), pd = sub(1, 0, 0); puerta.add(pi);
    const esp = (s, o, dx, dz) => o.add(new T.Mesh(mergeParts([[new T.BoxGeometry(0.1, 0.17, 0.2), 0x17191b, [0.72 - dx, 1.16, s * 1.02 - dz]], [new T.BoxGeometry(0.01, 0.13, 0.16), 0x9fb2bd, [0.665 - dx, 1.16, s * 1.02 - dz]]]), MAT(0xffffff, 0.5, 0.1, { vertexColors: true })));
    esp(-1, puerta, 0.95, -0.87); for (const o of [c, pi, pd]) o.castShadow = o.receiveShadow = true; v.renderOrder = 2; g.add(c, d, pd, puerta, v);
  }
  function morro() {   // lo que queda del morro, y el interior
    const NG = 0x141517, GR = 0x2b2e31, AC = 0x8d9296, L = [], b = (w, h, d, c, p, r) => L.push([new T.BoxGeometry(w, h, d), c, p, r]);
    const cil = (r, h, c, p, q = [0, 0, 0], n = 14) => L.push([new T.CylinderGeometry(r, r, h, n), c, p, q]), X = [Math.PI / 2, 0, 0], Z = [0, 0, Math.PI / 2];
    const tubo = (P, r, c, n = 22) => L.push([new T.TubeGeometry(new T.CatmullRomCurve3(P.map(p => V3(...p))), n, r, 7), c]);
    // largueros, motor, batería, radiador doblado y travesaños colgando
    for (const s of [-1, 1]) b(1.0, 0.11, 0.09, GR, [1.5, 0.42, s * 0.48], [0, s * 0.06, s > 0 ? -0.05 : 0.03]);
    b(0.52, 0.42, 0.62, 0x3a3e42, [1.38, 0.6, 0.02], [0, 0.05, 0.06]); b(0.46, 0.1, 0.5, NG, [1.36, 0.86, 0.02], [0.04, 0.12, 0.1]); b(0.3, 0.05, 0.12, 0x5d6266, [1.34, 0.93, 0.05], [0, 0.3, 0.1]);
    b(0.2, 0.2, 0.26, 0x1d2023, [1.36, 0.82, 0.55], [0.1, 0.2, 0]); b(0.2, 0.03, 0.26, 0xe8e6de, [1.36, 0.93, 0.55], [0.1, 0.2, 0]); b(0.04, 0.05, 0.04, 0xb3202a, [1.32, 0.96, 0.62]);
    for (let i = 0; i < 5; i++) cil(0.028, 0.34, 0x9b8f7c, [1.68, 0.72 + 0.03 * Math.sin(i * 2), -0.24 + i * 0.12], [0, 0, 1.1 + 0.1 * (i % 2)]);
    cil(0.11, 0.08, AC, [1.7, 0.62, 0.3], X); cil(0.075, 0.09, NG, [1.7, 0.44, 0.24], X); cil(0.12, 0.13, 0x6c7175, [1.66, 0.56, -0.38], Z);
    cil(0.07, 0.24, 0xd8d4c4, [1.24, 0.9, -0.56], [0.1, 0, 0.2]); cil(0.045, 0.03, 0x2458a8, [1.27, 1.03, -0.57], [0.1, 0, 0.2]);
    b(0.05, 0.4, 0.9, 0x1c1e20, [1.93, 0.52, 0.08], [0, 0.12, 0.28]); b(0.02, 0.34, 0.8, 0x4b5054, [1.965, 0.53, 0.08], [0, 0.12, 0.28]);
    for (let i = 0; i < 9; i++) b(0.012, 0.012, 0.8, 0x24272a, [2.03 - i * 0.011, 0.39 + i * 0.036, 0.08], [0, 0.12, 0.28]);
    b(0.1, 0.1, 1.5, NG, [2.07, 0.62, 0.04], [0.05, 0.13, 0.1]); b(0.07, 0.05, 1.42, GR, [2.09, 0.4, 0.02], [-0.06, 0.05, 0]); b(0.09, 0.05, 1.5, NG, [2.0, 0.2, -0.04], [0.05, -0.08, 0]);
    for (const z of [-0.5, 0.1, 0.52]) b(0.04, 0.42, 0.04, GR, [2.05 - Math.abs(z) * 0.1, 0.4, z], [0.12 * z, 0, 0.1]);
    b(0.75, 0.05, 0.08, GR, [1.66, 0.99, -0.12], [0.1, 0.62, 0.08]); b(0.62, 0.04, 0.07, NG, [1.62, 0.94, 0.38], [0, -0.45, -0.06]); b(0.12, 0.1, 1.45, 0x101112, [1.13, 1.02, 0], [0, 0, 0.2]);
    for (const [P, r, c] of [
      [[[1.2, 0.95, -0.3], [1.45, 1.02, -0.22], [1.72, 0.85, -0.3], [1.92, 0.7, -0.25]], 0.032, NG], [[[1.25, 0.8, 0.35], [1.6, 0.96, 0.3], [1.85, 0.72, 0.42], [2.05, 0.35, 0.4]], 0.026, NG],
      [[[1.15, 1.0, 0.1], [1.5, 1.0, 0.25], [1.8, 1.02, 0.0], [2.1, 0.62, -0.1], [2.14, 0.24, -0.05]], 0.009, 0xc9a21c], [[[1.15, 1.0, -0.1], [1.55, 1.04, -0.02], [1.95, 0.9, 0.2], [2.12, 0.5, 0.25], [2.18, 0.12, 0.3]], 0.008, 0x9c1f1f],
      [[[1.3, 0.7, -0.6], [1.7, 0.86, -0.55], [2.0, 0.6, -0.6], [2.06, 0.14, -0.62]], 0.01, NG], [[[1.6, 0.4, 0.3], [1.9, 0.16, 0.2], [2.2, 0.03, 0.1], [2.35, 0.025, 0.25]], 0.012, NG]]) tubo(P, r, c);
    // el faro que queda, reventado, y plásticos por el suelo
    b(0.24, 0.2, 0.34, 0x202326, [1.88, 0.76, -0.62], [0.2, 0.5, -0.1]); cil(0.075, 0.05, 0xdfe8ec, [1.99, 0.77, -0.6], [0.2, 0.5, Math.PI / 2]); cil(0.05, 0.05, 0xc7d2d8, [1.95, 0.76, -0.74], [0.2, 0.5, Math.PI / 2]);
    b(0.1, 0.05, 0.16, 0xd86a1c, [1.96, 0.65, -0.72], [0.1, 0.6, 0]);
    for (let i = 0; i < 16; i++) { const q = Math.sin(i * 12.9) * 0.5 + 0.5, w = Math.sin(i * 78.2) * 0.5 + 0.5; b(0.05 + 0.1 * q, 0.012, 0.03 + 0.07 * w, i % 4 ? i % 3 ? NG : 0xe9eaea : 0xbfd8d4, [1.5 + q * 1.3, 0.014, -1.1 + 2.2 * w], [0, i, 0.05]); }
    // ruedas: acero gris. La delantera izquierda, torcida
    for (const [x, s, tr] of [[-1.32, 1], [-1.32, -1], [1.36, 1], [1.36, -1, 1]]) {
      const m = new T.Matrix4().compose(V3(x, 0.31, s * 0.79), new T.Quaternion().setFromEuler(new T.Euler(tr ? 0.16 : 0, tr ? 0.42 : 0, 0)), V3(1, 1, 1));
      const R = (geo, c, z = 0) => { geo.rotateX(Math.PI / 2); geo.translate(0, 0, z * s); geo.applyMatrix4(m); L.push([geo, c]); };
      R(new T.LatheGeometry([[0.2, -0.09], [0.285, -0.095], [0.31, -0.06], [0.31, 0.06], [0.285, 0.095], [0.2, 0.09]].map(p => new T.Vector2(...p)), 26), 0x18191b);
      R(new T.CylinderGeometry(0.205, 0.205, 0.03, 22), 0xa9adb0, 0.045); R(new T.CylinderGeometry(0.16, 0.13, 0.05, 22), 0xbcc0c3, 0.055); R(new T.CylinderGeometry(0.05, 0.05, 0.07, 12), 0x55595d, 0.06);
      for (let i = 0; i < 8; i++) { const h = new T.CylinderGeometry(0.019, 0.019, 0.07, 8); h.translate(Math.cos(i * TAU / 8) * 0.15, 0, Math.sin(i * TAU / 8) * 0.15); R(h, 0x1c1e20, 0.05); }
    }
    cil(0.03, 0.3, 0x6c7175, [-2.1, 0.24, 0.42], Z); b(2.9, 0.06, 1.5, 0x1b1c1e, [-0.5, 0.3, 0]); b(0.9, 0.05, 0.9, 0x202225, [1.5, 0.24, 0]);
    // dentro: salpicadero, volante, asientos y la radio
    b(0.3, 0.26, 1.5, 0x232528, [0.86, 0.94, 0], [0, 0, 0.12]); b(0.02, 0.07, 0.2, 0x0a0b0c, [0.7, 0.93, 0], [0, 0, 0.12]); b(0.012, 0.03, 0.12, 0x3fd07a, [0.688, 0.935, 0], [0, 0, 0.12]);
    L.push([new T.TorusGeometry(0.18, 0.016, 8, 26), 0x111214, [0.5, 1.0, -0.4], [0, Math.PI / 2, 0]]); b(0.02, 0.04, 0.32, 0x1a1b1d, [0.51, 1.0, -0.4]);
    for (const [x, z, w] of [[-0.08, -0.4, 0.5], [-0.08, 0.4, 0.5], [-1.0, 0, 1.3]]) {
      b(0.5, 0.14, w, 0x33373b, [x, 0.52, z]); b(0.13, 0.62, w, 0x33373b, [x - 0.3, 0.86, z], [0, 0, 0.14]); if (w < 1) b(0.09, 0.17, 0.26, 0x2b2e32, [x - 0.36, 1.26, z], [0, 0, 0.14]);
    }
    const m = new T.Mesh(mergeParts(L), MAT(0xffffff, 0.62, 0.15, { vertexColors: true })); m.castShadow = m.receiveShadow = true; g.add(m);
    // chapas arrugadas
    const arruga = (w, h, k, sem) => {
      const G = new T.PlaneGeometry(w, h, 16, 12), P = G.attributes.position;
      for (let i = 0; i < P.count; i++) {
        const x = P.getX(i), y = P.getY(i), n = Math.abs(Math.sin(x * 9 + sem) * 0.5 + Math.sin(y * 13 + sem * 2 + x * 5) * 0.35 + Math.sin((x + y) * 21 + sem) * 0.2), f = clamp((x / w + 0.5) * 1.3, 0, 1);
        P.setXYZ(i, x - n * k * 0.5 * f, y + Math.sin(x * 14 + sem) * 0.03 * f, (n - 0.4) * k * f);
      }
      const F = G.toNonIndexed(); F.computeVertexNormals(); return F;
    };
    const bl = MAT(0xeceeed, 0.4, 0.1, { side: T.DoubleSide }), ne = MAT(0x17191b, 0.75, 0, { side: T.DoubleSide });
    for (const [G, mt, p, r] of [[arruga(0.72, 0.42, 0.2, 1), bl, [1.4, 0.88, -0.84], [0.1, 0.18, -0.12]], [arruga(0.5, 0.3, 0.26, 4), bl, [1.3, 0.98, 0.8], [-0.2, -0.3, -0.2]],
      [arruga(0.3, 0.42, 0.18, 6), bl, [1.98, 0.58, 0.78], [0.2, 0.9, 0.3]], [arruga(0.62, 0.5, 0.14, 9), ne, [1.84, 0.33, -0.92], [0.35, 0.22, 0.35]],
      [arruga(1.0, 0.5, 0.12, 12), ne, [1.24, 1.06, 0], [-1.2, 0, 1.57]], [arruga(0.9, 0.24, 0.1, 15), ne, [2.2, 0.1, -0.2], [-1.2, 0, 1.4]]]) { const o = new T.Mesh(G, mt); o.position.set(...p); o.rotation.set(...r); o.castShadow = true; g.add(o); }
    const aceite = canvasTex(256, 256, c => {
      c.clearRect(0, 0, 256, 256);
      for (const [x, y, r] of [[120, 130, 84], [170, 160, 52], [84, 92, 44], [196, 90, 22], [60, 180, 18]]) { const q = c.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(12,11,12,.75)'); q.addColorStop(0.7, 'rgba(14,13,14,.5)'); q.addColorStop(1, 'rgba(14,13,14,0)'); c.fillStyle = q; c.fillRect(0, 0, 256, 256); }
    });
    const ch = new T.Mesh(new T.PlaneGeometry(1.9, 1.5), MAT(0xffffff, 0.35, 0, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -16, map: aceite })); ch.rotation.x = -Math.PI / 2; ch.position.set(1.5, 0.012, 0); g.add(ch);
  }

  // =====================================================================================
  //  EL HUMO: blanco, por el escape y por el motor
  // =====================================================================================
  const HU = []; let nh = 0, sh = 0;
  const humoT = () => canvasTex(128, 128, c => {
    c.clearRect(0, 0, 128, 128);
    for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 6 + i * 1.6, x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r, q = c.createRadialGradient(x, y, 0, x, y, 34); q.addColorStop(0, 'rgba(255,255,255,.2)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, 128, 128); }
  });
  function humo(dt, on) {
    if (on && !HU.length) { const t = humoT(); for (let i = 0; i < (FLOJO ? 22 : IS_MOBILE ? 40 : 84); i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0, color: 0xf4f6f7 })); s.visible = false; s.t = 9; scene.add(s); HU.push(s); } }
    if (on) {
      sh += dt * HU.length / 3.4;
      while (sh > 1) {
        sh--; const s = HU[nh++ % HU.length], esc = nh % 5 < 2, [x, z] = mundo(esc ? -2.3 : 1.25 + Math.random() * 0.7, esc ? 0.42 : (Math.random() - 0.5) * 1.1), v = esc ? -1.5 - Math.random() * 0.7 : (Math.random() - 0.4) * 0.5;
        s.t = 0; s.vi = 3.2 + Math.random(); s.position.set(x, Y0 + (esc ? 0.26 : 0.9), z); s.vx = C * v; s.vz = S * v; s.vy = esc ? 0.25 : 0.95 + Math.random() * 0.5; s.k = esc ? 0.3 : 0.45; s.material.rotation = Math.random() * 6; s.visible = true;
      }
    }
    for (const s of HU) if (s.visible) {
      s.t += dt; const f = s.t / s.vi; if (f >= 1) { s.visible = false; continue; } const q = Math.exp(-dt * 1.1); s.vx *= q; s.vz *= q; s.vy = lerp(s.vy, 0.5, Math.min(1, dt));
      s.position.x += (s.vx + WIND.F.x * 0.35 * f) * dt; s.position.z += (s.vz + WIND.F.z * 0.35 * f) * dt; s.position.y += s.vy * dt; s.scale.setScalar(s.k + 2.9 * Math.sqrt(f)); s.material.rotation += dt * 0.2; s.material.opacity = 0.95 * smooth(0, 0.1, f) * (1 - f) ** 1.3;
    }
  }

  // =====================================================================================
  //  EL SONIDO: como VOZ (voces.js), pero cada uno por su canal, para que el motor no corte al que habla
  // =====================================================================================
  const CAN = {};
  function calla(k) { const q = CAN[k]; if (q && q.s) try { q.s.stop(); } catch (e) {} delete CAN[k]; }
  function suena(k, n, o) {
    calla(k); if (!SFX.on || !SFX.ctx) return; n = 'venta-' + n; VOZ.pre([n]); if (!VOZ.buf[n]) return; const c = SFX.ctx, t0 = c.currentTime, q = CAN[k] = { o };
    VOZ.buf[n].then(b => {
      if (!b || CAN[k] !== q || c.currentTime - t0 > 1) return; q.s = c.createBufferSource(); q.s.buffer = b; q.g = c.createGain(); q.g.gain.value = 0; q.s.connect(q.g);
      if (c.createStereoPanner) { q.p = c.createStereoPanner(); q.g.connect(q.p); q.p.connect(c.destination); } else q.g.connect(c.destination); q.s.start();
    });
  }
  function oye() {
    for (const k in CAN) {
      const q = CAN[k]; if (!q.g) continue; const t = SFX.ctx.currentTime, d = Math.hypot(q.o.x - R.x, q.o.z - R.z), dx = q.o.x - camera.position.x, dz = q.o.z - camera.position.z, e = camera.matrixWorld.elements;
      q.g.gain.setTargetAtTime(SFX.on && !GAME.paused ? VOZ.vol(d) * (k === 'motor' ? 0.4 : 1) * (MIC.duck ?? 1) : 0, t, 0.06); if (q.p) q.p.pan.setTargetAtTime(clamp((dx * e[0] + dz * e[2]) / Math.max(4, Math.hypot(dx, dz)), -1, 1) * 0.6, t, 0.08);
    }
  }

  // =====================================================================================
  //  ELLOS DOS
  // =====================================================================================
  const SRC = {}, F = {}, PV = [2.35, -1.75], PCL = [3.55, -0.75], ASI = [0.0, -0.4], AN = [[1.3, -1.95], [0.15, -1.45]], OB = [0, 0].map(() => [9e4, 9e4, 0.34]);
  function chapa() {   // la de la camiseta: redonda y negra, con un coche de perfil y PARÍS
    const t = canvasTex(512, 512, c => {
      c.clearRect(0, 0, 512, 512); const q = c.createRadialGradient(230, 190, 20, 256, 256, 250); q.addColorStop(0, '#34373a'); q.addColorStop(1, '#08090a'); c.fillStyle = q; c.beginPath(); c.arc(256, 256, 244, 0, TAU); c.fill();
      const m = c.createLinearGradient(60, 40, 440, 480); m.addColorStop(0, '#f4f6f7'); m.addColorStop(0.5, '#7b8084'); m.addColorStop(1, '#e6e9ea'); c.lineWidth = 9; c.strokeStyle = m; c.beginPath(); c.arc(256, 256, 236, 0, TAU); c.stroke();
      c.lineWidth = 5; c.strokeStyle = '#b3181c'; c.beginPath(); c.arc(256, 256, 222, 0.5, 2.64); c.stroke(); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#eef1f2'; c.lineWidth = 10; c.beginPath(); c.moveTo(78, 226);
      for (const p of [[120, 192, 178, 186], [232, 132, 306, 142], [362, 152, 392, 188], [428, 192, 436, 222]]) c.quadraticCurveTo(...p); c.stroke(); c.strokeStyle = '#c4191d'; c.lineWidth = 7; c.beginPath(); c.moveTo(98, 238); c.quadraticCurveTo(250, 206, 424, 236); c.stroke();
      c.fillStyle = '#eef1f2'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'italic 900 104px Arial'; c.fillText('PARÍS!', 254, 312, 370);
    }); t.flipY = false; return t;
  }
  function carga(n) {
    if (SRC[n] !== undefined) return; SRC[n] = null;
    loader.load(n + '.glb?v=1', q => {
      q.scene.traverse(o => {
        if (o.name === 'piel_base') { const G = o.geometry; G.computeBoundingBox(); const { min, max } = G.boundingBox; G.userData.fino = max.y - (max.y - min.y) * 0.17; }
        if (o.isMesh && o.material.name === 'chapa') Object.assign(o.material, { map: chapa(), alphaTest: 0.5 });
      }); SRC[n] = q.scene;
    }, undefined, () => setTimeout(() => { delete SRC[n]; }, 9000));
  }
  function nace(k, n, p, m, i) {
    const h = humanoDe(SRC[n]); if (!h) return; const inn = new T.Group(), body = new T.Group(); inn.add(body); body.add(h.root); body.rotation.y = Math.PI / 2; scene.add(inn); const [x, z] = mundo(...p);
    F[k] = { h, inn, body, l: [...p], x, z, a: ang(m[0] - p[0], m[1] - p[1]), sp: 0, gait: 0, ha: 0, ja: 0, sen: 0, pul: 0, i, label: null, lt: 0 };
  }
  const W = { sp: 0, gait: 0, cr: 0, carry: 0, right: 0, kg: 0 };
  function pinta(f, dt, t) {
    f.inn.visible = true; f.inn.position.set(f.x, lerp(groundH(f.x, f.z) + 0.01, Y0 + 0.4, f.sen), f.z); f.inn.rotation.y = -f.a; f.inn.updateMatrixWorld(true); Object.assign(W, { sp: f.sp, gait: f.gait });
    KITERS.pose(f.h, f.body, W, { sen: f.sen, ja: f.ja, ha: f.ha, pul: f.pul, i: f.i }, t); if (f.label) TR.rotulo(f, f.x, f.inn.position.y + (f.sen > 0.5 ? 1.75 : 2.1), f.z, dt);
  }
  function anda(f, p, v, dt) {
    const dx = p[0] - f.l[0], dz = p[1] - f.l[1], d = Math.hypot(dx, dz), s = Math.min(d, v * dt); if (d > 1e-3) { f.l[0] += dx / d * s; f.l[1] += dz / d * s; f.a += clamp(angDiff(f.a, ang(dx, dz)), -8 * dt, 8 * dt); }
    f.sp = lerp(f.sp, d > 0.05 ? v : 0, clamp(dt * 8, 0, 1)); return d < 0.06;
  }
  const mira = (f, x, z, dt) => { f.a += clamp(angDiff(f.a, Math.atan2(z - f.z, x - f.x)), -5 * dt, 5 * dt); };

  // =====================================================================================
  //  LA ESCENA: [quién, qué voz, rótulo, segundos] o el nombre de lo que hace
  // =====================================================================================
  const GUION = [['v', 'a', 'Que no, hombre, que la chapa es peso. Ahora va más aligerado', 6.7], ['v', 'b', 'Y desde dentro casi ni se ve el golpe', 2.8], ['c', 'c', 'Ya... pero es que está muy mal el coche, ¿no?', 3.9], ['v', 'd', '¡Qué va, hombre! Espera, que te lo arranco', 4.1],
    ['sube'], ['arranca', 3.7], ['v', 'e', '¡Buah, es una pasada! ¡Y aún tiene la radio de casa!', 3.6], ['humea', 5.4], ['baja'], ['descansa', 45]];
  const Q = { i: -1, t: 0, n: 0, pu: 0 }; let me = 0;
  function pasa() {
    Q.i = (Q.i + 1) % GUION.length; Q.t = 0; Q.n = 0; const p = GUION[Q.i];
    if (p.length === 4) { suena('voz', p[1], F[p[0]]); F[p[0]].lt = 0; psSay(F[p[0]], p[2], p[3]); } else if (p[0] === 'arranca') { suena('motor', 'motor', S0); me = 13.2; }
  }
  function fuera() { for (const k in F) { F[k].inn.visible = false; if (F[k].label) F[k].label.visible = false; } for (const o of OB) o[0] = 9e4; }
  const asiento = (v, k) => { v.l = [lerp(AN[1][0], ASI[0], k), lerp(AN[1][1], ASI[1], k)]; };
  function sube(v, dt) {   // rodea el morro, abre, se sienta y cierra
    if (Q.n < 2) { if (anda(v, AN[Q.n], 1.5, dt)) Q.n++; if (Q.n > 1) Q.t = 0; if (Q.n === 1) Q.pu = 1; return; }
    const f = clamp(Q.t / 1.1, 0, 1); v.sp = 0; asiento(v, ease(f)); v.sen = smooth(0.15, 0.95, f); v.a += clamp(angDiff(v.a, S0.h), -6 * dt, 6 * dt); if (Q.t > 1.2) Q.pu = 0; if (Q.t > 2) pasa();
  }
  function baja(v, dt) {
    if (Q.n === 0) { Q.pu = 1; if (Q.t > 0.7) { Q.n = 1; Q.t = 0; } return; }
    if (Q.n === 1) { const f = clamp(Q.t / 1.1, 0, 1); asiento(v, 1 - ease(f)); v.sen = 1 - smooth(0.05, 0.85, f); if (f >= 1) { Q.n = 2; v.sen = 0; } return; }
    if (Q.t > 1.9) Q.pu = 0; if (anda(v, Q.n === 2 ? AN[0] : PV, 1.3, dt) && Q.n++ > 2) pasa();
  }
  function tick(dt, t) {
    if (dt <= 0) return; const d = Math.hypot(R.x - S0.x, R.z - S0.z), ve = Math.min(d, Math.hypot(camera.position.x - S0.x, camera.position.z - S0.z));
    if (ve > 90 && Q.i >= 0) { calla('voz'); calla('motor'); Q.i = -1; me = 0; Q.pu = 0; Object.assign(F.v, { sen: 0, l: [...PV] }); puerta.rotation.y = 0; for (const s of HU) s.visible = false; }
    if (ve > 260) { if (g.visible) { g.visible = false; fuera(); } return; }
    if (!hecho) { hecho = true; Y0 = groundH(...mundo(-1, 0)); carroceria(); morro(); g.position.set(S0.x, Y0 + 0.012, S0.z); g.rotation.y = -S0.h; scene.add(g); OBST.push(...OB); }
    g.visible = true; if (ve < 130) { carga('vendedor'); if (SRC.vendedor) carga('cliente'); } if (!F.v && SRC.vendedor) nace('v', 'vendedor', PV, PCL, 1); if (!F.c && SRC.cliente) nace('c', 'cliente', PCL, PV, 2);
    if (!F.v || !F.c) return; if (ve > 90) { fuera(); return; }
    const { v, c } = F, p = GUION[Q.i], q = p && p[0]; Q.t += dt; me = Math.max(0, me - dt); if (d < 28) VOZ.pre(['a', 'b', 'c', 'd', 'e', 'motor'].map(n => 'venta-' + n));
    if (Q.i < 0) { if (d < 11 && GAME.running) pasa(); } else if (q === 'sube') sube(v, dt); else if (q === 'baja') baja(v, dt); else if (q === 'descansa') { if (Q.t > p[1] && d < 16) pasa(); } else if (Q.t > p[p.length - 1]) pasa();
    // cada uno, a lo suyo
    const a = (x, y, k = 5) => lerp(x, y, clamp(dt * k, 0, 1)), en = p && p.length === 4, dv = en && q === 'v', dc = en && q === 'c', dentro = v.sen > 0.5; [v.x, v.z] = mundo(...v.l);
    v.ha = a(v.ha, dv && !dentro ? 1 : 0); v.pul = a(v.pul, dentro && dv || dv && p[1] === 'b' && Q.t > 1.6 ? 1 : 0); v.ja = a(v.ja, q === 'descansa' || dc ? 1 : 0, 3); c.ha = a(c.ha, dc || q === 'humea' ? 1 : 0); c.ja = a(c.ja, c.ha < 0.2 ? 1 : 0, 3);
    if (q !== 'sube' && q !== 'baja' && !dentro) { v.sp = a(v.sp, 0, 8); if (dv && p[1] === 'a' && Q.t > 3.2 || q === 'descansa' && Q.t % 14 > 10) mira(v, ...mundo(1.5, 0), dt); else mira(v, c.x, c.z, dt); }
    if (q === 'humea' || dc && Q.t < 1.5 || me > 0 && !dv) mira(c, ...mundo(1.4, -0.1), dt); else if (dentro) mira(c, ...mundo(0.4, -0.5), dt); else mira(c, v.x, v.z, dt);
    v.gait += gaitRate(v.sp) * dt * (v.sp > 0.05 ? 1 : 0); puerta.rotation.y = a(puerta.rotation.y, -1.15 * Q.pu, 6);
    const vib = me > 0.8 && me < 10.2 ? 1 : 0; g.position.y = Y0 + 0.012 + vib * (0.006 * Math.sin(t * 61) + 0.005 * Math.sin(t * 23)); g.rotation.z = vib * 0.005 * Math.sin(t * 37);
    pinta(v, dt, t); pinta(c, dt, t); humo(dt, me > 0 && me < 10.6); oye(); [OB[0][0], OB[0][1]] = dentro ? [9e4, 9e4] : [v.x, v.z]; [OB[1][0], OB[1][1]] = [c.x, c.z];
  }
  return { tick, Q, F, g, S0, mundo, pasa, GUION, puerta: () => puerta };
})();
window.__VEN = VENTA;
