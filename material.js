'use strict';
// =====================================================================================
//  EL MATERIAL QUE SE VE: el esqueleto de grupos del rider, las tablas, el ala de mano y la cometa con sus líneas.
//  Solo los modelos; cómo se mueven está en fisica.js y postura.js.
//  EL RIDER: riderRoot (posición y rumbo) → trick (giros en el aire) → inner (altura del foil) → tabla y cuerpo
//  riderRoot: +X = hacia donde navega, +Z = su derecha. El cuerpo mira a sotavento (hacia la cometa o el ala)
//  y se da la vuelta (yaw 0 ↔ π) al virar o trasluchar, pasando por mirar hacia delante.
// =====================================================================================
const riderRoot = new T.Group(); scene.add(riderRoot);
const trick = new T.Group(); trick.position.y = 0.9; riderRoot.add(trick);
const inner = new T.Group(); inner.position.y = -0.9; trick.add(inner);
const boardGroup = new T.Group(); inner.add(boardGroup);
const body = new T.Group(); inner.add(body);

// ---- tablas: la de wake (para el kite) y las de foil
// el material elegido (tabla de kite y tabla de foil); el ala del wing la guarda WING
const GEAR = { kb: 'lima', fb: 'turquesa' };
try { Object.assign(GEAR, JSON.parse(localStorage.getItem('kite-gear') || '{}')); } catch (e) {}
const KITE_BOARDS = {
  lima: { name: 'Negra', sub: 'Línea verde lima', sw: 'linear-gradient(90deg,#121314 0 60%,#c3f53a 60% 66%,#121314 66%)' },
  roja: { name: 'Roja', sub: 'Franjas blancas', sw: 'linear-gradient(110deg,#d9302c 0 30%,#fff 30% 34%,#d9302c 34% 38%,#fff 38% 42%,#d9302c 42%)' },
  blanca: { name: 'Blanca', sub: 'Franja turquesa', sw: 'linear-gradient(180deg,#eeeeea 0 40%,#1fb3c8 40% 60%,#eeeeea 60%)' },
  aurora: { name: 'Aurora', sub: 'Blanca y negra', sw: 'linear-gradient(90deg,#f1f1ee 0 48%,#a6d21c 48% 58%,#0d1a17 58%)' },
  marea: { name: 'Marea', sub: 'Azul y coral', sw: 'linear-gradient(90deg,#2b5f7c 0 25%,#b9a9b8 25% 75%,#2b5f7c 75%)' },
  picos: { name: 'Picos', sub: 'Marino y rojo', sw: 'linear-gradient(90deg,#d8262e 0 18%,#14204a 18% 82%,#d8262e 82%)' },
};
// los dibujos de las tablas: colores de las fotos, sin marcas. Todo en proporción, para que valga a cualquier tamaño
const KB_BASE = { lima: 0x0c0d0e, roja: 0x1a1c1f, blanca: 0x0f5a68, aurora: 0x0d1a17, marea: 0xd9673a, picos: 0xb81f27 };
const KB_CANTO = { lima: 0x9ed41f, roja: 0xf2f2ee, blanca: 0x1fb3c8, aurora: 0x101413, marea: 0xe07a48, picos: 0xe9eae6 };
const KB_DIBUJO = (() => {
  const G = (c, x0, y0, x1, y1, L) => { const g = c.createLinearGradient(x0, y0, x1, y1); for (const [q, k] of L) g.addColorStop(q, k); return g; };
  const poli = (c, w, h, P, f) => { c.fillStyle = f; c.beginPath(); P.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x * w, y * h)); c.closePath(); c.fill(); };
  // líneas finas como curvas de nivel, de punta a punta
  const ondas = (c, w, h, col, n, x0, x1, amp = 0.09) => {
    c.strokeStyle = col; c.lineWidth = h * 0.0035; for (let i = 0; i < n; i++) { c.beginPath(); for (let k = 0; k <= 60; k++) { const x = x0 + (x1 - x0) * k / 60, y = (i + 0.5) / n + amp * Math.sin(x * 9 + i * 0.35) * Math.sin(x * 3.1 + i * 0.16); c[k ? 'lineTo' : 'moveTo'](x * w, y * h); } c.stroke(); }
  };
  const carbono = (c, w, h, a) => { const s = h / 80; for (let y = 0; y < 80; y++) for (let x = (y % 4); x < w / s; x += 4) { c.fillStyle = `rgba(255,255,255,${a})`; c.fillRect(x * s, y * s, s * 2, s); } };
  const veta = (c, w, h, a) => { let q = 5; for (let i = 0; i < 90; i++) { q = (q * 9301 + 49297) % 233280; c.fillStyle = `rgba(${q % 2 ? '0,0,0' : '255,255,255'},${a})`; c.fillRect(0, q / 233280 * h, w, h * 0.004); } };
  const nombre = (c, w, h, x, col, lado = 1) => { c.save(); c.translate(w * x, h * 0.5); c.rotate(lado * Math.PI / 2); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.font = `italic 800 ${Math.round(h * 0.075)}px Segoe UI, sans-serif`; c.letterSpacing = Math.round(h * 0.02) + 'px'; c.fillText('LEVANTE', 0, 0); c.restore(); };
  return {
    lima: (c, w, h) => {
      c.fillStyle = G(c, 0, 0, w, 0, [[0, '#16181a'], [0.5, '#0b0c0d'], [1, '#16181a']]); c.fillRect(0, 0, w, h); carbono(c, w, h, 0.035); ondas(c, w, h, 'rgba(195,245,58,.16)', 16, 0, 1);
      poli(c, w, h, [[0, 0.70], [0.42, 0.60], [1, 0.64], [1, 0.67], [0.42, 0.64], [0, 0.76]], '#c3f53a'); poli(c, w, h, [[0, 0.79], [0.42, 0.665], [1, 0.69], [1, 0.70], [0.42, 0.68], [0, 0.81]], 'rgba(195,245,58,.55)'); nombre(c, w, h, 0.085, '#c3f53a'); nombre(c, w, h, 0.915, '#5d6268', -1);
    },
    roja: (c, w, h) => {
      c.fillStyle = G(c, 0, 0, w, h, [[0, '#e2382f'], [0.5, '#b9201f'], [1, '#7d1218']]); c.fillRect(0, 0, w, h); veta(c, w, h, 0.025); ondas(c, w, h, 'rgba(255,255,255,.10)', 14, 0, 1);
      for (const [x, g] of [[0.17, 0.035], [0.225, 0.016], [0.255, 0.007], [0.80, 0.035], [0.765, 0.016], [0.745, 0.007]]) poli(c, w, h, [[x + 0.05, 0], [x + 0.05 + g, 0], [x - 0.05 + g, 1], [x - 0.05, 1]], '#f6f4ef'); nombre(c, w, h, 0.075, '#fff'); nombre(c, w, h, 0.925, '#fff', -1);
    },
    blanca: (c, w, h) => {
      c.fillStyle = G(c, 0, 0, w, 0, [[0, '#f5f4f0'], [0.5, '#dfe2e2'], [1, '#f5f4f0']]); c.fillRect(0, 0, w, h); veta(c, w, h, 0.02);
      c.fillStyle = G(c, 0, 0, w, 0, [[0, '#0c6f86'], [0.5, '#25c3d2'], [1, '#0c6f86']]); c.beginPath(); c.moveTo(0, h * 0.34); c.bezierCurveTo(w * 0.35, h * 0.2, w * 0.6, h * 0.62, w, h * 0.42); c.lineTo(w, h * 0.66); c.bezierCurveTo(w * 0.6, h * 0.86, w * 0.35, h * 0.42, 0, h * 0.62); c.fill(); ondas(c, w, h, 'rgba(13,60,72,.13)', 18, 0, 1); nombre(c, w, h, 0.075, '#0d2c36'); nombre(c, w, h, 0.925, '#0d2c36', -1);
    },
    aurora: (c, w, h) => {   // blanca y verde casi negra, con la aurora en medio
      c.fillStyle = G(c, 0, 0, w * 0.5, 0, [[0, '#fafaf7'], [1, '#e3e5e1']]); c.fillRect(0, 0, w * 0.5, h); c.fillStyle = G(c, w * 0.5, 0, w, 0, [[0, '#0a1512'], [1, '#12251f']]); c.fillRect(w * 0.5, 0, w * 0.5, h);
      veta(c, w * 0.48, h, 0.012); ondas(c, w, h, 'rgba(120,190,150,.13)', 18, 0.58, 1); c.fillStyle = '#0a1512'; c.fillRect(w * 0.455, 0, w * 0.14, h);
      for (let i = 0; i < 90; i++) { const u = i / 89, y = u * h, a = 0.78 + 0.22 * Math.sin(u * 23 + 2 * Math.sin(u * 9)), x = w * (0.525 + 0.022 * Math.sin(u * 8) + 0.01 * Math.sin(u * 21)), r = w * (0.05 + 0.02 * Math.sin(u * 13 + 1)); c.fillStyle = G(c, x - r, 0, x + r, 0, [[0, 'rgba(60,110,20,0)'], [0.35, `rgba(150,205,40,${0.8 * a})`], [0.5, `rgba(228,255,120,${a})`], [0.7, `rgba(60,170,90,${0.55 * a})`], [1, 'rgba(20,90,70,0)']]); c.fillRect(x - r, y, r * 2, h / 88); }
      c.strokeStyle = 'rgba(16,24,22,.55)'; c.lineWidth = h * 0.005; c.strokeRect(w * 0.045, h * 0.13, w * 0.03, h * 0.74); c.strokeStyle = 'rgba(230,240,235,.4)'; c.strokeRect(w * 0.925, h * 0.13, w * 0.03, h * 0.74); nombre(c, w, h, 0.06, '#16211d'); nombre(c, w, h, 0.94, '#e6eee8', -1);
    },
    marea: (c, w, h) => {   // azul en las puntas, arena rosada en medio y el filo coral
      c.fillStyle = G(c, 0, 0, w, 0, [[0, '#2c8795'], [0.18, '#23566f'], [0.33, '#8f8ba0'], [0.42, '#cdb6b4'], [0.58, '#d3bbb2'], [0.67, '#8f8ba0'], [0.82, '#23566f'], [1, '#2c8795']]); c.fillRect(0, 0, w, h); ondas(c, w, h, 'rgba(255,255,255,.17)', 20, 0, 1, 0.13);
      for (const [x, s] of [[0.13, 1], [0.165, 1], [0.87, -1], [0.835, -1]]) poli(c, w, h, [[x, 0.12], [x + 0.035 * s, 0.5], [x, 0.88], [x + 0.009 * s, 0.88], [x + 0.044 * s, 0.5], [x + 0.009 * s, 0.12]], '#f0905a');
      for (const [x, a] of [[0.44, 0.9], [0.475, 0.7], [0.51, 0.5], [0.545, 0.3]]) poli(c, w, h, [[x - 0.012, 0.24], [x + 0.022, 0.5], [x - 0.012, 0.76], [x, 0.76], [x + 0.034, 0.5], [x, 0.24]], `rgba(32,44,70,${a})`); nombre(c, w, h, 0.065, '#f4ece6'); nombre(c, w, h, 0.935, '#f4ece6', -1);
    },
    picos: (c, w, h) => {
      c.fillStyle = G(c, 0, 0, w, 0, [[0, '#0f1838'], [0.5, '#1b2b63'], [1, '#0f1838']]); c.fillRect(0, 0, w, h); ondas(c, w, h, 'rgba(150,175,255,.12)', 18, 0, 1);
      for (const s of [0, 1]) { const X = x => s ? 1 - x : x; poli(c, w, h, [[X(0), 0], [X(0.10), 0], [X(0.17), 0.5], [X(0.10), 1], [X(0), 1]], '#d3262d'); for (const [x, g, a] of [[0.125, 0.018, 1], [0.16, 0.012, 0.8], [0.19, 0.007, 0.55]]) poli(c, w, h, [[X(x), 0], [X(x + g), 0], [X(x + g + 0.07), 0.5], [X(x + g), 1], [X(x), 1], [X(x + 0.07), 0.5]], `rgba(244,245,240,${a})`); }
      nombre(c, w, h, 0.06, '#fff'); nombre(c, w, h, 0.94, '#fff', -1);
    },
  };
})();
if (!KITE_BOARDS[GEAR.kb]) GEAR.kb = 'lima';
// la tabla de kite: 1,38 m, canto fino, puntas vivas, base cóncava, quillas, asa y ataduras con su almohadilla
const KB_GEO = (() => {
  const L = 0.69, W = 0.205, NX = FLOJO ? 36 : 64, NZ = 14, ali = x => 0.052 * Math.pow(Math.abs(x) / L, 2.3);
  const ancho = s => { const e = Math.max(0, (s - 0.84) / 0.16); return W * (1 - 0.10 * s * s) * (0.60 + 0.40 * Math.pow(Math.max(0, 1 - Math.pow(e, 2.6)), 1 / 2.2)); };
  const en = (u, v) => { const s = Math.abs(u), z = v * ancho(s); return [u * L * (1 - 0.045 * v * v * smooth(0.55, 1, s)), z]; };   // la punta, un poco redonda
  function cara(arriba) {
    const p = [], uv = [], ix = []; for (let i = 0; i <= NX; i++) for (let j = 0; j <= NZ; j++) {
      const a = i / NX * 2 - 1, u = Math.sin(a * 1.42) / Math.sin(1.42), v = j / NZ * 2 - 1, [x, z] = en(u, v * 0.985), b = 1 - v * v;
      p.push(x, ali(x) + (arriba ? 0.0205 + 0.0055 * smooth(0, 0.45, b) * (1 - 0.6 * u * u) + 0.0016 * (smooth(0.5, 0.56, Math.abs(v)) - smooth(0.62, 0.7, Math.abs(v))) : 0.0105 + 0.0045 * b), z); uv.push(x / (2 * L) + 0.5, 0.5 - (arriba ? z : -z) / (2 * W));
      if (i < NX && j < NZ) { const k = i * (NZ + 1) + j, n = k + NZ + 1; ix.push(...(arriba ? [k, k + 1, n, n, k + 1, n + 1] : [k, n, k + 1, n, n + 1, k + 1])); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }
  function canto() {   // el borde, redondeado, todo alrededor
    const B = []; for (let i = 0; i <= NX; i++) B.push([Math.sin((i / NX * 2 - 1) * 1.42) / Math.sin(1.42), 1]); for (let j = 1; j < NZ; j++) B.push([1, 1 - j / NZ * 2]); for (let i = NX; i >= 0; i--) B.push([Math.sin((i / NX * 2 - 1) * 1.42) / Math.sin(1.42), -1]); for (let j = 1; j < NZ; j++) B.push([-1, -1 + j / NZ * 2]);
    const S = [[0.985, 0.0205], [0.997, 0.0188], [1, 0.0155], [0.997, 0.0122], [0.985, 0.0105]], p = [], ix = [], n = B.length, m = S.length;
    B.forEach(([u, v], i) => S.forEach(([k, y], j) => { const tip = Math.abs(u) === 1, [x, z] = en(u, v * k); p.push(x + (tip ? Math.sign(u) * (k - 0.985) * W : 0), ali(x) + y, z); if (j < m - 1) { const a = i * m + j, b = ((i + 1) % n) * m + j; ix.push(a, a + 1, b, b, a + 1, b + 1); } }));
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }
  // una tira de sección redondeada que sigue unos puntos (la atadura y el asa). A: ancho, e: grueso
  function tira(P, A, e, z0 = 0) {
    const p = [], ix = [], S = [[-1, 0.2], [-0.86, 1], [0, 1.12], [0.86, 1], [1, 0.2], [0.86, -0.7], [0, -0.7], [-0.86, -0.7]], m = S.length; P.forEach(([x, y], i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / -l, ny = (b[0] - a[0]) / l, an = typeof A === 'function' ? A(i / (P.length - 1)) : A; for (const [c, d] of S) p.push(x + nx * d * e, y + ny * d * e, z0 + c * an); if (i < P.length - 1) for (let k = 0; k < m; k++) { const q = i * m + k, r = i * m + (k + 1) % m; ix.push(q, r, q + m, q + m, r, r + m); } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }
  const alma = (a, b, h, r) => { const s = new T.Shape(); s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.quadraticCurveTo(a * 0.86, 0, a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.quadraticCurveTo(-a * 0.86, 0, -a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); const g = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.006, bevelSegments: 3, curveSegments: 8 }); g.rotateX(-Math.PI / 2); return g; };
  function piezas(c) {
    const N = 0x17181a, M = 0x24262a, P = [], col = new T.Color(c).getHex(), Q = new T.Matrix4(), pon = (g, k, sx) => { g.applyMatrix4(Q.makeRotationY(sx * -0.2).setPosition(sx * 0.27, ali(0.27) + 0.026, 0)); P.push([g, k]); };
    for (const sx of [-1, 1]) {
      pon(alma(0.066, 0.142, 0.012, 0.04), M, sx); { const g = alma(0.05, 0.05, 0.004, 0.03); g.translate(0, 0.015, -0.082); pon(g, N, sx); const d = alma(0.052, 0.022, 0.006, 0.018); d.translate(0, 0.016, 0.108); pon(d, N, sx); }
      const arco = (r, h, k = 0) => Array.from({ length: 17 }, (_, i) => { const a = Math.PI * i / 16, q = Math.cos(a); return [-Math.sign(q) * Math.pow(Math.abs(q), 0.72) * (r + k), 0.012 + Math.pow(Math.sin(a), 0.62) * (h + k)]; });
      pon(tira(arco(0.078, 0.082), u => 0.040 + 0.012 * Math.sin(u * Math.PI), 0.0055, 0.052), N, sx); pon(tira(arco(0.078, 0.082, 0.006).slice(3, 14), u => 0.020 + 0.006 * Math.sin(u * Math.PI), 0.0028, 0.052), col, sx); pon(tira(arco(0.078, 0.082, 0.0085).slice(6, 11), 0.013, 0.002, 0.052), M, sx);
      for (const s of [-1, 1]) for (const z of [0.03, 0.074]) { const g = new T.CylinderGeometry(0.007, 0.008, 0.004, 10); g.translate(s * 0.083, 0.008, z); pon(g, 0xb9bec2, sx); }
      for (const z of [-0.158, 0.158]) {   // las quillas, finas y echadas hacia atrás
        const s = new T.Shape(); s.moveTo(-0.045, 0); s.quadraticCurveTo(-0.028, 0.034, 0.012, 0.043); s.quadraticCurveTo(0.036, 0.04, 0.042, 0); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: 0.003, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.0015, bevelSegments: 2, curveSegments: 8 }); g.applyMatrix4(Q.makeRotationX(Math.PI)); if (sx < 0) g.applyMatrix4(Q.makeRotationY(Math.PI)); g.translate(sx * 0.575, ali(0.575) + 0.013, z); P.push([g, col]);
      }
    }
    const asa = tira(Array.from({ length: 13 }, (_, i) => { const q = i / 6 - 1; return [q * 0.082, 0.026 + 0.027 * Math.pow(1 - Math.pow(Math.abs(q), 3.2), 0.7)]; }), 0.012, 0.004); P.push([asa, N]); return mergeParts(P);
  }
  return { cara, canto, piezas };
})(), KB_MAPA = {};
function makeKiteBoard(id) {
  if (!KB_DIBUJO[id]) id = 'lima';
  const Z = KB_GEO.z ||= [KB_GEO.cara(true), KB_GEO.cara(false), KB_GEO.canto()], g = new T.Group();
  const q = KB_MAPA[id] ||= (() => {
    const map = canvasTex(2048, 608, KB_DIBUJO[id]), brillo = { roughness: 0.34, metalness: 0, clearcoat: 0.55, clearcoatRoughness: 0.14 }, F = e => FLOJO ? MAT(0xffffff, 0.35, 0, e) : new T.MeshPhysicalMaterial({ ...brillo, ...e });
    return [F({ map }), F({ map, color: new T.Color(KB_BASE[id]).lerp(new T.Color(0xffffff), 0.5) }), MAT(KB_CANTO[id], 0.4), KB_GEO.piezas(KB_CANTO[id]), MAT(0xffffff, 0.72, 0, { vertexColors: true, side: T.DoubleSide })];
  })();
  for (const m of [new T.Mesh(Z[0], q[0]), new T.Mesh(Z[1], q[1]), new T.Mesh(Z[2], q[2]), new T.Mesh(q[3], q[4])]) { m.castShadow = m.receiveShadow = true; g.add(m); } return g;
}
let kiteBoard = makeKiteBoard(GEAR.kb);
const FOIL_BOARDS = {
  turquesa: { name: 'Turquesa', sub: 'Azules', base: '#143f5c', sp: ['#1f7193', '#2f8fae', '#0f2c42', '#48b3cc', '#1a4d6b'], sw: 'repeating-linear-gradient(35deg,#143f5c 0 4px,#2f8fae 4px 6px,#0f2c42 6px 9px,#48b3cc 9px 10px)' },
  blanca: { name: 'Blanca', sub: 'Jaspeada gris', base: '#dfe3e0', sp: ['#b9c4c4', '#8fb7bf', '#f4f6f4', '#c9d3d2', '#9fc9d0'], sw: 'repeating-linear-gradient(35deg,#dfe3e0 0 4px,#b9c4c4 4px 6px,#f4f6f4 6px 9px,#9fc9d0 9px 10px)' },
};
if (!FOIL_BOARDS[GEAR.fb]) GEAR.fb = 'turquesa';
// la de foil, como las de verdad: corta y ancha, punta redondeada y cola recta, cantos y fondo azul turquesa
// jaspeado, pad negro en toda la cubierta, dos footstraps negros y el foil de carbono negro
function makeFoilBoard(len, wid, thick, design = 'turquesa') {
  const FD = FOIL_BOARDS[design] || FOIL_BOARDS.turquesa;
  const g = new T.Group(), sh = new T.Shape(), L = len / 2, W = wid / 2;
  sh.moveTo(-L, -W * 0.8); sh.quadraticCurveTo(-L, -W, -L + 0.08, -W); sh.lineTo(L * 0.2, -W);
  sh.bezierCurveTo(L * 0.75, -W, L, -W * 0.62, L, 0); sh.bezierCurveTo(L, W * 0.62, L * 0.75, W, L * 0.2, W);
  sh.lineTo(-L + 0.08, W); sh.quadraticCurveTo(-L, W, -L, W * 0.8); sh.lineTo(-L, -W * 0.8);
  const geo = new T.ExtrudeGeometry(sh, { depth: thick, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.03, bevelSegments: 3, curveSegments: 16 });
  geo.rotateX(-Math.PI / 2); geo.translate(0, -thick + 0.02, 0);
  // azul turquesa jaspeado (fibra de vidrio con pintura salpicada)
  const jas = canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = FD.base; c.fillRect(0, 0, w, h);
    let sd = 11; const rr = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
    for (let k = 0; k < 2600; k++) {
      const x = rr() * w, y = rr() * h, l = 2 + rr() * 9, a = rr() * TAU;
      c.strokeStyle = FD.sp[k % 5]; c.globalAlpha = 0.35 + rr() * 0.5; c.lineWidth = 1 + rr() * 1.5;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
    }
    c.globalAlpha = 1;
  });
  jas.wrapS = jas.wrapT = T.RepeatWrapping; jas.repeat.set(1.6, 1.6);
  const m = new T.Mesh(geo, MAT(0xffffff, 0.3, 0.05, { map: jas })); m.castShadow = true; g.add(m);
  // pad negro de cubierta (casi toda la tabla)
  const pad = new T.Shape(), pl = L - 0.05, pw = W - 0.04;
  pad.moveTo(-pl, -pw * 0.8); pad.quadraticCurveTo(-pl, -pw, -pl + 0.06, -pw); pad.lineTo(pl * 0.2, -pw);
  pad.bezierCurveTo(pl * 0.62, -pw, pl * 0.82, -pw * 0.62, pl * 0.82, 0); pad.bezierCurveTo(pl * 0.82, pw * 0.62, pl * 0.62, pw, pl * 0.2, pw);
  pad.lineTo(-pl + 0.06, pw); pad.quadraticCurveTo(-pl, pw, -pl, pw * 0.8); pad.lineTo(-pl, -pw * 0.8);
  const pg = new T.ShapeGeometry(pad, 16); pg.rotateX(-Math.PI / 2);
  const pm = new T.Mesh(pg, MAT(0x16181b, 0.95)); pm.position.y = 0.047; pm.receiveShadow = true; g.add(pm);
  // dos footstraps negros, por encima de cada pie
  const strapM = MAT(0x111214, 0.7);
  for (const sx of [-1, 1]) {
    const st = new T.Mesh(new T.TorusGeometry(0.07, 0.02, 6, 16, Math.PI), strapM);
    st.scale.set(1, 0.85, 2.2); st.position.set(sx * 0.28, 0.05, 0.02); g.add(st);
    box(0.05, 0.03, 0.06, strapM, sx * 0.28 - 0.07, 0.06, 0.02, g); box(0.05, 0.03, 0.06, strapM, sx * 0.28 + 0.07, 0.06, 0.02, g);
  }
  // foil: mástil, fuselaje, ala delantera y estabilizador (de carbono negro)
  const carb = MAT(0x15171a, 0.35, 0.4), y0 = -thick;
  box(0.035, 0.85, 0.12, carb, -0.05, y0 - 0.425, 0, g);
  const fus = new T.Mesh(new T.CylinderGeometry(0.022, 0.016, 0.95, 10), carb); fus.rotation.z = Math.PI / 2; fus.position.set(-0.05, y0 - 0.86, 0); g.add(fus);
  const fw = new T.Mesh(new T.SphereGeometry(1, 20, 6), carb); fw.scale.set(0.09, 0.012, 0.45); fw.position.set(0.32, y0 - 0.86, 0); g.add(fw);
  const st = new T.Mesh(new T.SphereGeometry(1, 16, 6), carb); st.scale.set(0.05, 0.01, 0.18); st.position.set(-0.5, y0 - 0.86, 0); g.add(st);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
let wingBoard = makeFoilBoard(1.4, 0.6, 0.1, GEAR.fb);
boardGroup.add(kiteBoard, wingBoard, supBoard);

// ---- el ala de mano (wing): borde de ataque hinchable, tela y botavara central con dos asas
// ---- el ala del wing (como la del usuario): borde de ataque hinchable, strut con asas, dos ventanas a cada lado,
//      tela roja o verde lima con chevrones grandes, la talla en las puntas y remates cian. Se elige en Material
const WING_DESIGNS = {
  roja: { name: 'Roja', sub: '3.5 · la tuya', size: '3.5', cloth: '#e3302c', dark: '#b51f1d', ink: '#ffffff', num: '#e9f25a', dots: 'rgba(255,255,255,.55)', le: 0x24282c, mid: 0x24282c },
  verde: { name: 'Verde', sub: '4.5 · lima', size: '4.5', cloth: '#a6e34a', dark: '#7fbf2b', ink: '#0d1620', num: '#0d1620', dots: 'rgba(13,22,32,.25)', le: 0x3a2f7a, mid: 0xf2c400 },
};
// dibujo de la tela: u a lo largo de la envergadura (0 → 1), v del borde de ataque (0) al de salida (1)
function drawWing(c, w, h, d) {
  c.clearRect(0, 0, w, h);
  c.fillStyle = d.cloth; c.fillRect(0, 0, w, h);
  // degradados de puntos junto al borde de ataque
  c.fillStyle = d.dots;
  for (const u0 of [0.12, 0.3, 0.62, 0.8]) for (let y = 0; y < h * 0.14; y += 7) for (let x = 0; x < w * 0.08; x += 7) { const r = 2.2 * (1 - y / (h * 0.14)); if (r > 0.3) { c.beginPath(); c.arc(w * u0 + x, y + 4, r, 0, TAU); c.fill(); } }
  // costuras de los paneles
  c.strokeStyle = d.dark; c.lineWidth = 3;
  for (const u of [0.1, 0.2, 0.3, 0.4, 0.6, 0.7, 0.8, 0.9]) { c.beginPath(); c.moveTo(w * u, 0); c.lineTo(w * u, h); c.stroke(); }
  for (const v of [0.35, 0.68]) { c.beginPath(); c.moveTo(0, h * v); c.lineTo(w, h * v); c.stroke(); }
  // las dos diagonales grandes desde el centro
  c.strokeStyle = 'rgba(13,22,32,.75)'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(w * 0.36, h * 0.12); c.lineTo(w * 0.22, h * 0.86); c.moveTo(w * 0.64, h * 0.12); c.lineTo(w * 0.78, h * 0.86); c.stroke();
  // ventanas transparentes, dos a cada lado del strut
  const win = (a, b, c2, d2) => { c.beginPath(); c.moveTo(w * a[0], h * a[1]); c.lineTo(w * b[0], h * b[1]); c.lineTo(w * c2[0], h * c2[1]); c.lineTo(w * d2[0], h * d2[1]); c.closePath(); };
  c.save(); c.globalCompositeOperation = 'destination-out';
  for (const s of [-1, 1]) {
    const m = x => 0.5 + s * x;
    win([m(0.015), 0.16], [m(0.13), 0.16], [m(0.1), 0.48], [m(0.015), 0.48]); c.fill();
    win([m(0.015), 0.58], [m(0.08), 0.58], [m(0.065), 0.8], [m(0.015), 0.8]); c.fill();
  }
  c.restore();
  c.save(); c.fillStyle = 'rgba(225,235,240,.28)'; c.strokeStyle = d.dark; c.lineWidth = 3;
  for (const s of [-1, 1]) {
    const m = x => 0.5 + s * x;
    win([m(0.015), 0.16], [m(0.13), 0.16], [m(0.1), 0.48], [m(0.015), 0.48]); c.fill(); c.stroke();
    win([m(0.015), 0.58], [m(0.08), 0.58], [m(0.065), 0.8], [m(0.015), 0.8]); c.fill(); c.stroke();
  }
  c.restore();
  // chevrones grandes (en hueco) a cada lado
  c.strokeStyle = d.ink; c.lineWidth = 7; c.lineJoin = 'round';
  const chev = (cx, cy, s, up) => { const k = up ? -1 : 1; c.beginPath(); c.moveTo(cx - 0.06 * w, cy - k * s); c.lineTo(cx, cy + k * s); c.lineTo(cx + 0.06 * w, cy - k * s); c.stroke();
    c.beginPath(); c.moveTo(cx - 0.035 * w, cy - k * s * 1.9); c.lineTo(cx + 0.035 * w, cy - k * s * 1.9); c.stroke(); };
  chev(w * 0.16, h * 0.5, h * 0.09, false); chev(w * 0.84, h * 0.5, h * 0.09, true);
  // talla junto a las puntas y el nombre en las diagonales
  c.fillStyle = d.num; c.font = `900 ${h * 0.09}px Arial, sans-serif`; c.textAlign = 'center';
  c.fillText(d.size, w * 0.05, h * 0.6); c.fillText(d.size, w * 0.95, h * 0.6);
  c.fillStyle = d.ink; c.font = `900 ${h * 0.055}px Arial, sans-serif`;
  for (const [x, y, a] of [[0.27, 0.62, -1.38], [0.71, 0.38, 1.38]]) { c.save(); c.translate(w * x, h * y); c.rotate(a); c.fillText('LEVANTE', 0, 0); c.restore(); }
  // remates cian en las puntas y en el centro del borde de salida
  c.fillStyle = '#25c4e6';
  for (const s of [0, 1]) { c.beginPath(); c.moveTo(w * s, h * 0.78); c.lineTo(w * s, h); c.lineTo(w * (s ? 0.955 : 0.045), h); c.closePath(); c.fill(); }
  c.fillRect(w * 0.485, h * 0.93, w * 0.03, h * 0.07);
}
const WING = (() => {
  const g = new T.Group(), S = 1.9, NS = 28, NC = 6;
  // planta: borde de ataque en arco, puntas anchas y el de salida en V hacia el centro
  const le = x => 0.75 * (1 - 0.72 * (x / S) ** 2), te = x => -0.88 + 0.6 * Math.abs(x / S), ar = x => -0.5 * (x / S) ** 2;
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= NC; j++) for (let i = 0; i <= NS; i++) {
    const x = (i / NS * 2 - 1) * S, v = j / NC, y = lerp(le(x), te(x), v);
    pos.push(x, y, ar(x) + 0.12 * Math.sin(Math.PI * v) * (1 - (x / S) ** 2)); uv.push(i / NS, 1 - v);
  }
  for (let j = 0; j < NC; j++) for (let i = 0; i < NS; i++) { const a = j * (NS + 1) + i, b = a + 1, c = a + NS + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512;
  const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
  const canopy = new T.Mesh(geo, MAT(0xffffff, 0.6, 0, { map: tex, side: T.DoubleSide, transparent: true, alphaTest: 0.05 })); canopy.castShadow = true; g.add(canopy);
  const lePts = []; for (let i = 0; i <= 20; i++) { const x = (i / 20 * 2 - 1) * S; lePts.push(V3(x, le(x), ar(x))); }
  const leMat = MAT(0x24282c, 0.5), midMat = MAT(0x24282c, 0.5), cyan = MAT(0x25c4e6, 0.5);
  const tube = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(lePts), 48, 0.09, 8), leMat); tube.castShadow = true; g.add(tube);
  const mid = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 0.5, 10), midMat); mid.rotation.z = Math.PI / 2; mid.position.set(0, le(0), 0); g.add(mid);   // la parte central (amarilla en la verde)
  for (const x of [-1.5, -1.1, -0.7, 0.7, 1.1, 1.5]) { const r = new T.Mesh(new T.TorusGeometry(0.095, 0.014, 6, 12), cyan); r.position.set(x, le(x), ar(x)); r.rotation.y = Math.PI / 2 + Math.atan(-1.44 * x / S / S * 0.75); g.add(r); }
  const strut = new T.Mesh(new T.TubeGeometry(new T.LineCurve3(V3(0, le(0), 0.02), V3(0, te(0), 0.02)), 4, 0.065, 8), leMat); g.add(strut);
  const handles = [];
  for (const y of [0.3, -0.35]) { const hm = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, 0.22, 8), MAT(0x15171a, 0.5)); hm.position.set(0, y, 0); g.add(hm); handles.push(hm); }
  function setDesign(id) {
    const d = WING_DESIGNS[id] || WING_DESIGNS.roja; W.design = WING_DESIGNS[id] ? id : 'roja';
    drawWing(cv.getContext('2d'), cv.width, cv.height, d); tex.needsUpdate = true;
    leMat.color.setHex(d.le); midMat.color.setHex(d.mid);
    try { localStorage.setItem('kite-wing-design', W.design); } catch (e) {}
  }
  const W = { g, handles, hz: 0.13, setDesign, design: 'roja' };
  let saved = 'roja'; try { saved = localStorage.getItem('kite-wing-design') || 'roja'; } catch (e) {}
  setDesign(saved);
  return W;
})();
body.add(WING.g, PADDLE); GEAR.sb = GEARS();

// ---- la cometa (inventada): de arco, tubo de ataque y costillas, colores de la barca de wake. Líneas de 22 m
const LINE = 22;
const KITE = (() => {
  const g = new T.Group(), Rk = 4.3, A = 1.12, NS = 40, NC = 6, ST = [-0.6, -0.3, 0, 0.3, 0.6];
  const chord = u => lerp(2.5, 0.85, Math.pow(Math.abs(u), 1.6));
  const P = (u, v) => { const ph = u * A, c = chord(u); return V3(Rk * Math.sin(ph), c * 0.42 - v * c, Rk * (Math.cos(ph) - 1) + 0.25 * Math.sin(Math.PI * v) * (1 - Math.abs(u))); };
  // la misma, posada en la arena: el borde de ataque entero en el suelo, en herradura, y la tela hacia arriba, con picos en los listones y caída entre ellos
  const Q = (u, v) => {
    const ph = u * 1.5, c = chord(u), th = lerp(0.8, 1.25, u * u), n = [...ST, -1, 1].reduce((a, s) => Math.min(a, Math.abs(u - s)), 1), hu = Math.sin(Math.PI * clamp(n / (Math.abs(u) > 0.6 ? 0.4 : 0.3), 0, 0.5)) * v * v;
    const h = 0.16 + v * c * Math.sin(th) * (1 - 0.34 * hu) + 0.025 * v * Math.sin(u * 37 + v * 6), d = v * c * Math.cos(th) * (1 + 0.25 * hu) + 0.18 * Math.sin(Math.PI * v) * (1 - Math.abs(u)), r = 3.2 - d;
    return V3(r * Math.sin(ph), -h, r * Math.cos(ph) - 3.2);
  };
  const pos = [], uv = [], idx = [], posQ = [];
  for (let j = 0; j <= NC; j++) for (let i = 0; i <= NS; i++) { const u = i / NS * 2 - 1, p = P(u, j / NC), q = Q(u, j / NC); posQ.push(q.x, q.y, q.z); pos.push(p.x, p.y, p.z); uv.push(1 - i / NS, 1 - j / NC); }   // el rótulo se lee bien desde el rider
  for (let j = 0; j < NC; j++) for (let i = 0; i < NS; i++) { const a = j * (NS + 1) + i, b = a + 1, c = a + NS + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const morfa = (g, q) => { if (!q.attributes.normal) q.computeVertexNormals(); g.morphAttributes.position = [q.attributes.position]; g.morphAttributes.normal = [q.attributes.normal]; return g; };
  { const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(posQ, 3)); q.setIndex(idx); morfa(geo, q); }
  const tex = canvasTex(1024, 256, (c, w, h) => {
    c.fillStyle = '#c6f432'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#0d1620'; c.fillRect(0, 0, w * 0.14, h); c.fillRect(w * 0.86, 0, w * 0.14, h);
    c.fillStyle = '#ff5a4e'; c.fillRect(w * 0.14, 0, w * 0.08, h); c.fillRect(w * 0.78, 0, w * 0.08, h);
    c.fillStyle = '#0d1620'; c.font = 'italic 900 92px Segoe UI, sans-serif'; c.fillText('LEVANTE', w * 0.29, h * 0.62);
    const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,.22)');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(13,22,32,.35)'; c.lineWidth = 3;
    for (let i = 1; i < 12; i++) { c.beginPath(); c.moveTo(w * i / 12, 0); c.lineTo(w * i / 12, h); c.stroke(); }
    c.strokeStyle = 'rgba(13,22,32,.6)'; c.lineWidth = 8; c.strokeRect(0, 0, w, h);
  });
  const canopy = new T.Mesh(geo, MAT(0xffffff, 0.6, 0, { map: tex, side: T.DoubleSide })); g.add(canopy);
  const borde = F => new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => F(i / 12 - 1, 0))), 48, 0.16, 8), liston = (F, u) => new T.TubeGeometry(new T.LineCurve3(F(u, 0), F(u, 0.85)), 2, 0.07, 6);
  g.add(new T.Mesh(morfa(borde(P), borde(Q)), MAT(0x0d1620, 0.5)));
  for (const u of ST) g.add(new T.Mesh(morfa(liston(P, u), liston(Q, u)), MAT(0x0d1620, 0.5)));
  // k: 0 volando, 1 posada en la arena. o: la cometa que sea (la tuya, la de otro o una de la playa)
  const forma = (o, k) => { for (const c of o.children) if (c.morphTargetInfluences) c.morphTargetInfluences[0] = k; };
  scene.add(g);
  // puntos de las líneas: delanteras en el borde de ataque, traseras en las puntas
  const at = { fl: P(-0.45, 0.1), fr: P(0.45, 0.1), bl: P(-1, 0.9), br: P(1, 0.9) }, atQ = { fl: Q(-0.45, 0.1), fr: Q(0.45, 0.1), bl: Q(-1, 0.9), br: Q(1, 0.9) };
  const ancla = (o, a) => V3().copy(at[a]).lerp(atQ[a], o.children[0].morphTargetInfluences[0]);   // de dónde salen las líneas
  const SEG = 18, NV = (4 * SEG + 2) * 2, lineGeo = new T.BufferGeometry();
  lineGeo.setAttribute('position', new T.BufferAttribute(new Float32Array(NV * 3), 3));
  lineGeo.setAttribute('color', new T.BufferAttribute(new Float32Array(NV * 3), 3));
  const lines = new T.LineSegments(lineGeo, new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9 })); lines.frustumCulled = false; scene.add(lines);
  const COLS = [[0.92, 0.93, 0.9], [1, 0.3, 0.25], [0.2, 0.5, 1]];   // centrales claras, mando izquierdo rojo, derecho azul
  // una línea de a a b que cuelga (y se la lleva un poco el viento) y vibra un poco
  const pt = V3();
  function line(a, b, sag, ph, col) {
    const n = sag ? SEG : 1, P = lineGeo.attributes.position, C = lineGeo.attributes.color, cc = COLS[col];
    for (let k = 0; k < n; k++) for (const s of [k / n, (k + 1) / n]) {
      const bow = 4 * s * (1 - s), vib = 0.03 * Math.sin(ph + s * 9) * bow;
      pt.lerpVectors(a, b, s); pt.y -= sag * bow; pt.addScaledVector(WIND.D, sag * 0.25 * bow); pt.x += vib; pt.z += vib;
      if (WK.kg > 0) pt.y = Math.max(pt.y, groundH(pt.x, pt.z) + 0.03);   // en la playa, las líneas quedan por la arena
      const i = KITE.ln++; P.setXYZ(i, pt.x, pt.y, pt.z); C.setXYZ(i, cc[0], cc[1], cc[2]);
    }
  }
  const bar = new T.Mesh(new T.CylinderGeometry(0.018, 0.018, 0.52, 8), MAT(0x15171a, 0.4)); bar.castShadow = true; scene.add(bar);
  return { g, forma, ancla, baseQ: Float32Array.from(posQ), at, lines, lineGeo, bar, line, ln: 0, cgeo: geo, base: Float32Array.from(pos), NS, NC, az: 0.8, el: 0.6, side: 1, loop: 0, pos: V3(), barC: V3() };
})();

// por si el móvil trae un index.html viejo: lo que falte no para el juego
const DUMMY = {};
const $el = id => $(id) || DUMMY[id] || (DUMMY[id] = document.createElement('div'));
let HUMAN = null;   // el rider elegido cuando ha cargado
const RIDERS = {}, RNAMES = { kai: 'Kai', leo: 'Leo', nico: 'Nico' }; for (const v of VLOOK) RNAMES[v.id] = v.nm;
const RSOCOS = { pau: ['Pau', PS_WHO[0]], nando: ['Nando', PS_WHO.find(w => w.k === 'dentro')], alex: ['Álex', SOC_WHO[1]], rafa: ['Rafa', SOC_WHO[0]], lucas: ['Lucas', SOC_WHO[4]] }; for (const k in RSOCOS) RNAMES[k] = RSOCOS[k][0];   for (const k in RPOLIS) RNAMES[k] = RPOLIS[k][0];   // socorristas y policías de cada playa
const RESTIB = { tono: ['Toño', 'pol2', 0, 0xf2c21a] }; for (const k in RESTIB) RNAMES[k] = RESTIB[k][0];   // los portuarios: nombre, cara, fuerte y casco. El Cuello solo está en el muelle (estibadores.js)
for (const k in CHICAS.QUIEN) RNAMES[k] = CHICAS.QUIEN[k][0];
let RIDER_NAME = 'kai';
try { const r = localStorage.getItem('kite-rider'); if (RNAMES[r]) RIDER_NAME = r; } catch (e) {}
