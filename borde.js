'use strict';
// =====================================================================================
//  LA VALLA DEL FINAL DEL MAPA: malla de metal con postes por todo el borde de tierra, y por detrás de los muelles del puerto.
//  Donde corta una calle lleva un panel de rayas. Los camiones del muelle (muelle.js) salen por tres puertas: cada una tiene su garita
//  y dos barreras que se levantan solas cuando se acerca uno.
//
//  dentro(x, z) lo preguntan andar.js (a pie) y jeep.js (en coche): fuera de la valla no se pasa. tick() lo llama juego.js.
// =====================================================================================
const BORDE = (() => {
  const Z = 633, X0 = -2552, X1 = 2551;
  // de la playa del norte, por detrás del pueblo y de los muelles, hasta la punta del sur
  // (detrás del circuito de minimotos se aparta: la calle de Córcega y sus casas quedan dentro)
  const L = [[X0, -40], [X0, Z], [545, Z], [545, 650], [712, 650], [712, Z], ...PLANOM.VALLA, [X1, 1060], [X1, -140]];
  // las puertas: [x, z, media anchura, rumbo de la valla]
  const { PUERTA, PASO: TREN_ } = PLANOM;   // y los dos huecos por los que pasa el tren
  const ZONA = [[X0, -5000], ...L.slice(1, -1), [X1, -5000]];
  // las naves del muelle de tierra adentro: están cerradas, y sin esto se podía aparecer dentro desde el mapa
  const MACIZOS = [...PLANOM.NAVES.map(n => n.P), PLANOM.OFI, PLANOM.TALLER].map(P => [P, cajaDe(P)]);
  const dentro = (x, z) => {
    if (x > X0 + 0.5 && x < X1 - 0.5 && z < Z - 0.5) return true;
    if (window.__MON && MONTE.dentro(x, z)) return true;   // la montaña de las bicis, lejos del pueblo
    if (ESPIGON.pasa(x, z)) return true;   // por el espigón se sigue hasta la punta
    return CASAS.dentro(ZONA, x, z) && !MACIZOS.some(([P, c]) => enCaja(c, x, z) && CASAS.dentro(P, x, z));
  };
  const enPuerta = (x, z) => [...PUERTA, ...TREN_].some(([a, b, m]) => Math.hypot(x - a, z - b) < m);

  // =====================================================================================
  //  LA MALLA, en tramos de 3 m pegados al suelo
  // =====================================================================================
  const H = 2.3, PASO = 3, trozos = new Map(), PIES = [], PANEL = [];
  const trozo = (x, z) => {
    const k = Math.floor(x / 256) + '|' + Math.floor(z / 256);
    if (!trozos.has(k)) trozos.set(k, [new Geo(), new Geo()]);
    return trozos.get(k);
  };
  const lado = (G, a, b, ya, yb, alto, u, c) => {
    const s = G.p.length / 3, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l;
    G.v(a[0], ya, a[1], nx, 0, nz, 0, 0, c);
    G.v(b[0], yb, b[1], nx, 0, nz, u, 0, c);
    G.v(b[0], yb + alto, b[1], nx, 0, nz, u, 1, c);
    G.v(a[0], ya + alto, a[1], nx, 0, nz, 0, 1, c);
    G.quad(s, s + 1, s + 2, s + 3);
  };
  for (let i = 1; i < L.length; i++) {
    const [a, b] = [L[i - 1], L[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(d / PASO), h = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const en = k => [lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)];
    for (let k = 0; k <= n; k++) {
      const p = en(k), q = en(k + 1), y = groundH(...p), y2 = groundH(...q);
      if (y < -0.9 || enPuerta(...p) || p[0] > 2540 && p[1] < -80) continue;   // en el agua no hay
      if (k % 2 === 0) PIES.push({ x: p[0], y: y - 0.1, z: p[1], ry: -h });
      if (k === n || y2 < -0.9 || enPuerta(...q)) continue;
      const [M, B] = trozo(...p);
      lado(M, p, q, y + 0.3, y2 + 0.3, H - 0.3, 1.5, 1);
      lado(B, p, q, y - 0.3, y2 - 0.3, 0.6, 1, 0.62);
      if (URB.cls(p[0], p[1] - 2) === 1 && URB.cls(q[0], q[1] - 2) === 1) PANEL.push({ x: (p[0] + q[0]) / 2, y: (y + y2) / 2 + 1.25, z: (p[1] + q[1]) / 2 - 0.12, ry: -h });
    }
  }
  {
    const malla = canvasTex(256, 256, c => {   // rombos de alambre, con el tubo de arriba
      c.clearRect(0, 0, 256, 256);
      c.strokeStyle = '#b9c0c2';
      c.lineWidth = 3.4;
      for (let i = -8; i < 17; i++) for (const s of [1, -1]) {
        c.beginPath();
        c.moveTo(i * 32, s > 0 ? 0 : 256);
        c.lineTo(i * 32 + 256, s > 0 ? 256 : 0);
        c.stroke();
      }
      c.fillStyle = '#c9cfd1';
      c.fillRect(0, 0, 256, 9);
    }, { repeat: true });
    const mm = MAT(0xffffff, 0.5, 0.35, { map: malla, vertexColors: true, alphaTest: 0.4, side: T.DoubleSide }), mb = MAT(0xffffff, 0.95, 0, { vertexColors: true, side: T.DoubleSide });
    for (const [M, B] of trozos.values()) for (const [G, m] of [[M, mm], [B, mb]]) if (G.i.length) world.add(new T.Mesh(G.build(), m));
    const poste = new T.CylinderGeometry(0.035, 0.035, H + 0.15, 6);
    poste.translate(0, H / 2 + 0.05, 0);
    instChunks(poste, MAT(0xaeb6b8, 0.5, 0.4), PIES);
    const rayas = canvasTex(256, 64, c => {
      c.fillStyle = '#f2f1ec';
      c.fillRect(0, 0, 256, 64);
      c.fillStyle = '#c4281f';
      for (let i = -1; i < 5; i++) {
        c.beginPath();
        c.moveTo(i * 64, 64);
        c.lineTo(i * 64 + 32, 64);
        c.lineTo(i * 64 + 64, 0);
        c.lineTo(i * 64 + 32, 0);
        c.fill();
      }
    });
    if (PANEL.length) instChunks(new T.BoxGeometry(2.9, 0.62, 0.05), MAT(0xffffff, 0.6, 0, { map: rayas }), PANEL);
  }

  // =====================================================================================
  //  LAS PUERTAS DE LOS CAMIONES
  // =====================================================================================
  const BARR = PUERTA.map(([x, z, m, h]) => {
    const g = new T.Group(), y = Math.max(2.2, groundH(x, z)), P = [], caja = (a, b, c, l, k, w, col) => P.push([new T.BoxGeometry(l, k, w), col, [a, b + k / 2, c]]);
    g.position.set(x, y, z);
    g.rotation.y = -h;
    for (const s of [-1, 1]) {
      caja(s * (m + 0.2), -0.2, 0, 0.45, 3, 0.45, 0xe4e2da);
      caja(s * (m - 0.7), 0, -0.9, 0.5, 1.15, 0.5, 0xe2a11c);
    }
    // la garita: zócalo, cristales y techo con vuelo
    const u = m + 2.2, v = -2.6;
    caja(u, 0, v, 2.6, 1.05, 2.2, 0xf0eee6);
    caja(u, 1.05, v, 2.5, 1.15, 2.1, 0x2a3942);
    for (const a of [-1.24, 1.24]) for (const b of [-1.04, 1.04]) caja(u + a, 1.05, v + b, 0.12, 1.15, 0.12, 0xf0eee6);
    caja(u, 2.2, v, 3.2, 0.18, 2.8, 0x2f6b8a);
    const o = new T.Mesh(mergeParts(P), MAT(0xffffff, 0.6, 0.05, { vertexColors: true }));
    o.castShadow = o.receiveShadow = true;
    g.add(o);
    const brazos = [-1, 1].map(s => {   // cada brazo gira sobre su poste; mide hasta el medio
      const l = m - 1, B = [];
      for (let i = 0; i < l; i++) B.push([new T.BoxGeometry(1, 0.12, 0.07), i % 2 ? 0xc4281f : 0xf4f3ee, [-s * (i + 0.5) * l / Math.ceil(l), 0, 0]]);
      const b = new T.Mesh(mergeParts(B), MAT(0xffffff, 0.5, 0, { vertexColors: true }));
      b.position.set(s * (m - 0.7), 1.05, -0.9);
      b.castShadow = true;
      g.add(b);
      return [b, s];
    });
    world.add(g);
    const c = Math.cos(h), q = Math.sin(h);
    for (const a of [-0.8, 0, 0.8]) OBST.push([x + c * (u + a) - q * v, z + q * (u + a) + c * v, 1.15]);
    return { x, z, brazos, k: 0 };
  });
  function tick(dt) {
    for (const B of BARR) {
      if (Math.hypot(B.x - R.x, B.z - R.z) > 700) continue;
      const pasa = MUELLE.TRU.some(q => q.T2.some(t => t.ob.some(o => Math.hypot(o[0] - B.x, o[1] - B.z) < 26)));
      B.k = clamp(B.k + (pasa ? dt : -dt) / 1.4, 0, 1);
      for (const [b, s] of B.brazos) b.rotation.z = -s * smooth(0, 1, B.k) * 1.42;
    }
  }
  return { dentro, tick, L, PUERTA, BARR };
})();
