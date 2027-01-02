'use strict';
// =====================================================================================
//  LA CALLE: calzadas, aceras, los dos paseos marítimos, tapias, piscinas, coches aparcados y terrazas, con sus medidas
//  reales (urbe.js). Va antes de tierra.js: el suelo sube en las aceras y las tapias y los coches paran a quien anda y conduce.
//  cuadrícula de 1 m: 1 calzada · 2 acera o paseo · 3 tapia · 4 piscina · 5 pasarela · 6 coche aparcado · 7 la pista de grava del Puerto a Canet
// =====================================================================================
const URB = (() => {
  const D = URBE_DATA, W = 5120, HH = 1024, by = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); return a; };
  const i16 = s => new Int16Array(by(s).buffer), u32 = s => new Uint32Array(by(s).buffer), G = new Uint8Array(W * HH), b = by(D.r);
  for (let i = 0, k = 0; i < b.length;) { const v = b[i++]; let c = 0, sh = 0, q; do { q = b[i++]; c |= (q & 127) << sh; sh += 7; } while (q & 128); G.fill(v, k, k + c); k += c; }
  const cls = (x, z) => { const i = Math.floor(x + 2560), j = Math.floor(z + 384); return i < 0 || j < 0 || i >= W || j >= HH ? 0 : G[j * W + i]; };
  const inCell = (x, z, v) => { const i = Math.floor(x + 2560), j = Math.floor(z + 384); if (i >= 0 && j >= 0 && i < W && j < HH) G[j * W + i] = v; };
  // las tejas: qué edificios las llevan
  const tq = u32(D.tej.q), roof = new Map(); for (let i = 0, a = 0; i < tq.length; i += 4) { roof.set(tq[i], { a: a * 3, b: tq[i + 1] * 3, c: [(tq[i + 2] & 255) / 255, (tq[i + 2] >> 8 & 255) / 255, tq[i + 3] / 255] }); a = tq[i + 1]; }
  const len = l => { let L = 0; for (let i = 1; i < l.length; i++) L += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); return L; };
  return { near: [], D, i16, u32, cls, inCell, roof, pc: D.pc, pp: D.pp, acc: D.acc.filter(l => len(l) < 215 && (l[0][0] < -700 || l[0][0] > 380)) };
})();
for (let i = 0; i < URBE_DATA.pista.length; i++) { const q = URBE_DATA.pista[i]; for (const f of [-0.2, 0, 0.25, 0.5, 0.75, 1, 1.2]) for (const d of [-2, 0, 2]) { const k = Math.floor((q[1] + (q[3] - q[1]) * f + d - TERR.z0) / 2) * TERR.CX + Math.floor((q[0] + (q[2] - q[0]) * f + d - TERR.x0) / 2); if (TERR.C[k] === G_.LAG) TERR.C[k] = G_.SCRUB; } }   // la pista pasa por la orilla de la laguna: firme
VIAS.calza(URB.cls, URB.inCell);   // la carretera de dos alturas y el camino del mar
const PAVE = [0, 0.04, 0.12, 0, 0, 0.05, 0.04, 0.03], gH0 = (f => (x, z) => VIAS.alto(x, z, f(x, z)))(groundH);
MCIR.nivela(gH0);   // el circuito de minimotos pone su asfalto por encima
groundH = (x, z) => MCIR.alto(x, z, gH0(x, z) + (z > -120 ? PAVE[URB.cls(x, z)] : 0));
// los coches aparcados con su forma entera: la cuadrícula solo marca lo que pisa la calzada, y por la acera te metías dentro
URB.autos = new Map(); URB.kAuto = (x, z) => Math.floor(x / 8) * 10000 + Math.floor(z / 8);
const enAuto = (x, z, m = 0) => {
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const [X, Z, c, s, l = 2.1, w = 0.88] of URB.autos.get(URB.kAuto(x + i * 8, z + j * 8)) || [])
    if (Math.abs(c * (x - X) + s * (z - Z)) < l + m && Math.abs(c * (z - Z) - s * (x - X)) < w + m) return true;
  return false;
};
const urbSolid = (x, z) => { const c = URB.cls(x, z); return c === 3 || c === 6; };
const nearAcc = (x, z, r) => URB.acc.some(l => { for (let i = 1; i < l.length; i++) { const [a, b] = l[i - 1], [c, d] = l[i], u = c - a, v = d - b, k = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v), 0, 1); if (Math.hypot(a + u * k - x, b + v * k - z) < r) return true; } return false; });

const HUECO = [-1273.9, -1265.2]; for (let x = Math.ceil(HUECO[0]) - 0.5; x < HUECO[1]; x++) for (let z = 97.5; z < 104; z++) if (URB.cls(x, z) === 3) URB.inCell(x, z, 2);
// las dos entradas de coches de la urbanización de la avenida: hueco en el seto y la puerta de reja abierta hacia dentro
const PORTONES = [[470.3, 216.63, 477.6, 218.71], [540.6, 236.7, 548.6, 238.97]];
for (const [a, b, c, d] of PORTONES) {
  const L = Math.hypot(c - a, d - b), u = (c - a) / L, v = (d - b) / L;
  for (let t = 0.2; t < L - 0.2; t += 0.25) for (let o = -1.2; o <= 1.2; o += 0.3) {
    const x = a + u * t - v * o, z = b + v * t + u * o;
    if (URB.cls(x, z) === 3) URB.inCell(x, z, 1);
  }
}
// por el circuito de buggys (pista-trazado.js) no pasa ningún camino
for (let x = -140.5; x < 70; x++) for (let z = 95.5; z < 225; z++) {
  const c = URB.cls(x, z);
  if (c && c !== 7 && TRAZO.en(x, z, 3)) URB.inCell(x, z, 0);
}
// ni nada por el de minimotos: es calzada de lado a lado, sin aceras, sin coches y sin la esquina de ninguna finca
for (let i = 0; i < MCIR.M; i++) for (let d = -3.6; d <= 3.6; d += 0.6) {
  const [x, z] = MCIR.punto(i * MCIR.PASO, d), k = Math.floor((z - TERR.z0) / 2) * TERR.CX + Math.floor((x - TERR.x0) / 2);
  if (Math.abs(d) < 3.2) URB.inCell(x, z, 1);
  if (TERR.C[k] === G_.BUILD) TERR.C[k] = G_.TOWN;
}
// el redondel suelto que quedaba en mitad de la calzada del Puerto, con una palmera encima: es calle
const enRedondel = (x, z) => Math.hypot(x - 622, z - 245) < 5;
for (let x = 616.5; x < 628; x++) for (let z = 239.5; z < 251; z++) if (enRedondel(x, z) && URB.cls(x, z) === 2) URB.inCell(x, z, 1);
const anteEntrada = (x, z) => PORTONES.some(([a, b, c, d]) => {   // ahí no aparca nadie
  const L = Math.hypot(c - a, d - b), u = (c - a) / L, v = (d - b) / L, t = (x - a) * u + (z - b) * v, o = (z - b) * u - (x - a) * v;
  return t > -1.5 && t < L + 1.5 && o > -17 && o < 5;
});
function buildCalles() {
  const { D, i16, u32, cls } = URB, K = i => clamp(Math.floor((i + 2560) / 512), 0, 9);
  const shade = (c, n, a) => motas(c, n, a, 1024), RP = { repeat: true };
  // ---- suelos
  const tex = {
    asfalto: canvasTex(512, 512, c => { c.fillStyle = '#6a6b6c'; c.fillRect(0, 0, 512, 512); shade(c, 40000, 0.13); for (let i = 0; i < 7; i++) { c.fillStyle = `rgba(40,40,42,${0.04 + Math.random() * 0.07})`; c.fillRect(Math.random() * 400, Math.random() * 400, 40 + Math.random() * 160, 30 + Math.random() * 90); } c.strokeStyle = 'rgba(30,30,30,.35)'; for (let i = 0; i < 5; i++) { let x = Math.random() * 512, y = Math.random() * 512; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 9; k++) c.lineTo(x += Math.random() * 46 - 23, y += Math.random() * 40); c.stroke(); } }, RP),
    acera: canvasTex(512, 512, c => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const g = 178 + Math.random() * 16 | 0; c.fillStyle = `rgb(${g},${g * 0.96 | 0},${g * 0.89 | 0})`; c.fillRect(i * 64, j * 64, 64, 64); c.strokeStyle = 'rgba(80,72,62,.5)'; c.lineWidth = 2; c.strokeRect(i * 64, j * 64, 64, 64); } shade(c, 16000, 0.08); }, RP),
    carril: canvasTex(512, 512, c => { c.fillStyle = '#918f8a'; c.fillRect(0, 0, 512, 512); shade(c, 36000, 0.1); c.fillStyle = 'rgba(50,48,44,.4)'; c.fillRect(0, 0, 512, 2); }, RP),
    // Canet: baldosa crema de lamas con la escalera de baldosas granates en diagonal (6 × 6 de 40 cm)
    canet: canvasTex(768, 768, c => { for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const r = ((i + j) % 6) < 2, g = 0.95 + Math.random() * 0.07; c.fillStyle = r ? `rgb(${172 * g | 0},${116 * g | 0},${104 * g | 0})` : `rgb(${232 * g | 0},${219 * g | 0},${196 * g | 0})`; c.fillRect(i * 128, j * 128, 128, 128);
      c.strokeStyle = r ? 'rgba(90,48,42,.3)' : 'rgba(120,102,80,.28)'; c.lineWidth = 2; for (let y = 26; y < 128; y += 26) { c.beginPath(); c.moveTo(i * 128, j * 128 + y); c.lineTo(i * 128 + 128, j * 128 + y); c.stroke(); }
      c.strokeStyle = 'rgba(96,78,62,.4)'; c.lineWidth = 2.5; c.strokeRect(i * 128, j * 128, 128, 128); } shade(c, 9000, 0.08); }, RP),
    // Puerto: losa clara con las franjas grises que cruzan el paseo cada seis metros
    puerto: canvasTex(1024, 512, c => { for (let i = 0; i < 12; i++) for (let j = 0; j < 6; j++) { const k = 0.96 + Math.random() * 0.06, b = i === 0 || i === 2, p = i > 5 && i < 9; const [r, g, l] = b ? [150, 146, 142] : p ? [214, 184, 164] : [220, 204, 182]; c.fillStyle = `rgb(${r * k | 0},${g * k | 0},${l * k | 0})`; c.fillRect(i * 85.33, j * 85.33, 86, 86); c.strokeStyle = 'rgba(96,82,66,.42)'; c.lineWidth = 2; c.strokeRect(i * 85.33, j * 85.33, 85.33, 85.33); } shade(c, 12000, 0.07); }, RP),
  };
  tex.cesped = canvasTex(512, 512, c => { c.fillStyle = '#5f7d3c'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 26000; i++) { const g = Math.random(); c.strokeStyle = `rgba(${70 + g * 70 | 0},${105 + g * 65 | 0},${40 + g * 34 | 0},.55)`; const x = Math.random() * 512, y = Math.random() * 512; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (Math.random() - 0.5) * 5, y - 3 - Math.random() * 6); c.stroke(); } }, RP);
  tex.albero = canvasTex(512, 512, c => { c.fillStyle = '#cdb995'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 9000; i++) { const g = Math.random(); c.fillStyle = `rgba(${165 + g * 70 | 0},${142 + g * 66 | 0},${105 + g * 60 | 0},.5)`; c.fillRect(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 3, 1 + Math.random() * 3); } }, RP);
  tex.azul = canvasTex(256, 256, c => { c.fillStyle = '#4a86b8'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { const g = Math.random(); c.fillStyle = `rgba(${40 + g * 90 | 0},${95 + g * 80 | 0},${140 + g * 70 | 0},.4)`; c.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 3, 1 + Math.random() * 3); } }, RP);
  const lift = { albero: 0.03, azul: 0.05, cesped: 0.03, asfalto: 0.04, acera: 0.12, carril: 0.115, canet: 0.12, puerto: 0.12 };
  for (const L of D.cap) {
    const v = i16(L.v), ix = u32(L.i), uv = L.u && i16(L.u), y = lift[L.n], Gs = new Map(), m = MAT(0xffffff, L.n === 'asfalto' ? 0.95 : 0.88, 0, { map: tex[L.n], envMapIntensity: 0.5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    for (let t = 0; t < ix.length; t += 3) {   // en trozos de medio kilómetro
      if (L.n !== 'asfalto' && [0, 1, 2].every(q => enRedondel(v[ix[t + q] * 2] / 10, v[ix[t + q] * 2 + 1] / 10))) continue;
      if (L.n === 'acera' && APARCA.dentro((v[ix[t] * 2] + v[ix[t + 1] * 2] + v[ix[t + 2] * 2]) / 30, (v[ix[t] * 2 + 1] + v[ix[t + 1] * 2 + 1] + v[ix[t + 2] * 2 + 1]) / 30)) continue;   // el parking no tiene acera
      if (L.n !== 'asfalto' && PASEO.dentro((v[ix[t] * 2] + v[ix[t + 1] * 2] + v[ix[t + 2] * 2]) / 30, (v[ix[t] * 2 + 1] + v[ix[t + 1] * 2 + 1] + v[ix[t + 2] * 2 + 1]) / 30)) continue;
      if ([0, 1, 2].every(q => VIAS.zona(v[ix[t + q] * 2] / 10, v[ix[t + q] * 2 + 1] / 10, 1)) && (L.n === 'asfalto' || L.n === 'acera')) continue;   // aquí la calzada es nueva (vias.js)
      const k = K(v[ix[t] * 2] / 10); let g = Gs.get(k); if (!g) Gs.set(k, g = { G: new Geo(), M: new Map() });
      for (let q = 0; q < 3; q++) {
        const i = ix[t + q]; let j = g.M.get(i);
        if (j === undefined) { const x = v[i * 2] / 10, z = v[i * 2 + 1] / 10, s = uv ? uv[i * 2] / 10 : x, o = uv ? uv[i * 2 + 1] / 100 : z, P = L.n === 'asfalto' ? [x / 7, z / 7] : L.n === 'canet' ? [s / 2.4, -Math.abs(o) / 2.4] : L.n === 'puerto' ? [s / 6, o / 3] : L.n === 'carril' ? [o / 4.5, s / 6] : [x / 3.2, z / 3.2]; g.M.set(i, j = g.G.v(x, gH0(x, z) + y, z, 0, 1, 0, ...P)); }
        g.G.i.push(j);
      }
    }
    if (L.n === 'canet') CANET.baldosa = m; else if (L.n === 'carril') CANET.carril = m;
    for (const g of Gs.values()) { const o = new T.Mesh(g.G.build(), m); o.receiveShadow = true; world.add(o); }
  }
  {   // el asfalto donde estaba el redondel suelto
    const g = new Geo(), n = 24;
    g.v(622, gH0(622, 245) + 0.045, 245, 0, 1, 0, 622 / 7, 245 / 7);
    for (let i = 0; i <= n; i++) {
      const a = i / n * TAU, x = 622 + 3.6 * Math.cos(a), z = 245 + 3.6 * Math.sin(a);
      g.v(x, gH0(x, z) + 0.045, z, 0, 1, 0, x / 7, z / 7);
      if (i) g.i.push(0, i + 1, i);
    }
    const o = new T.Mesh(g.build(), MAT(0xffffff, 0.95, 0, { map: tex.asfalto, envMapIntensity: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
    o.receiveShadow = true;
    world.add(o);
  }
  {   // ---- la pista de grava blanca, pegada a la playa: seis metros, con las rodadas de los coches y los bordes comidos por la arena
    const tp = canvasTex(1024, 1024, (c, w, h) => {
      c.clearRect(0, 0, w, h); for (let y = 0; y < h; y += 2) { const e = 70 + 16 * Math.sin(y / h * TAU * 2) + 9 * Math.sin(y / h * TAU * 5 + 1), g = c.createLinearGradient(0, 0, w, 0); for (const [p, a] of [[0, 0], [e * 0.4 / w, 0.12], [e * 1.5 / w, 1], [1 - e * 1.4 / w, 1], [1 - e * 0.35 / w, 0.12], [1, 0]]) g.addColorStop(p, `rgba(222,214,198,${a})`); c.fillStyle = g; c.fillRect(0, y, w, 2); }
      c.globalCompositeOperation = 'source-atop'; for (const [x, d] of [[0.3, 0.1], [0.43, 0.1], [0.58, 0.1], [0.71, 0.1]]) { const g = c.createLinearGradient((x - d / 2) * w, 0, (x + d / 2) * w, 0); g.addColorStop(0, 'rgba(255,250,238,0)'); g.addColorStop(0.5, 'rgba(255,250,238,.55)'); g.addColorStop(1, 'rgba(255,250,238,0)'); c.fillStyle = g; c.fillRect((x - d / 2) * w, 0, d * w, h); }
      for (let i = 0; i < 90; i++) { const x = Math.random() * w, y = Math.random() * h, r = 20 + Math.random() * 60, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(165,148,122,${0.08 + Math.random() * 0.12})`); g.addColorStop(1, 'rgba(165,148,122,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
      for (let i = 0; i < 34000; i++) { const g = 120 + Math.random() * 130 | 0, s = 1 + Math.random() * 3.2; c.fillStyle = `rgba(${g},${g * 0.95 | 0},${g * 0.86 | 0},${0.25 + Math.random() * 0.5})`; c.fillRect(Math.random() * w, Math.random() * h, s, s); }
    }, RP), n = 8, Gs = new Map(); let u = 0, last = null;
    D.pista.forEach(([a, b, c, d], i) => {   // [borde del mar, borde de tierra] cada 4 m; se afina a 2 m para pegarse al suelo
      const nx = D.pista[i + 1], S = nx ? 2 : 1; for (let q = 0; q < S; q++) {
        const f = q / 2, L = nx ? [a + (nx[0] - a) * f, b + (nx[1] - b) * f, c + (nx[2] - c) * f, d + (nx[3] - d) * f] : [a, b, c, d], w = Math.hypot(L[2] - L[0], L[3] - L[1]), o = 0.7 / w, k = K(L[0]), P = []; if (last) u += Math.hypot(L[0] - last[0], L[1] - last[1]); 
        for (let j = 0; j <= n; j++) { const v = -o + (1 + 2 * o) * j / n, x = L[0] + (L[2] - L[0]) * v, z = L[1] + (L[3] - L[1]) * v; P.push([x, gH0(x, z) + 0.03, z, j / n, u / 7]); }
        if (last) { let G = Gs.get(k); if (!G) Gs.set(k, G = new Geo()); const s = G.p.length / 3; for (const p of [...last[2], ...P]) G.v(p[0], p[1], p[2], 0, 1, 0, p[3], p[4]); for (let j = 0; j < n; j++) G.quad(s + j, s + j + 1, s + n + 2 + j, s + n + 1 + j); } last = [L[0], L[1], P];
      }
    });
    const m = MAT(0xffffff, 0.96, 0, { map: tp, transparent: true, depthWrite: false, side: T.DoubleSide, envMapIntensity: 0.5, polygonOffset: true, polygonOffsetFactor: -0.5, polygonOffsetUnits: -1 }); for (const G of Gs.values()) { const o = new T.Mesh(G.build(), m); o.receiveShadow = true; world.add(o); }
  }
  const parts = new Map(), part = (n, x) => { const id = n + K(x); let g = parts.get(id); if (!g) parts.set(id, g = Object.assign(new Geo(), { tipo: n })); return g; };
  // ---- bordillos
  const B0 = i16(D.bor);
  for (let i = 0; i < B0.length; i += 4) {
    const [a, b, c, d] = [B0[i] / 10, B0[i + 1] / 10, B0[i + 2] / 10, B0[i + 3] / 10]; if (APARCA.dentro((a + c) / 2, (b + d) / 2) || CANET.dentro((a + c) / 2, (b + d) / 2) || enRedondel(a, b) && enRedondel(c, d) || VIAS.zona((a + c) / 2, (b + d) / 2, 0.5) || Math.hypot((a + c) / 2 - VIAS.ROT.x, (b + d) / 2 - VIAS.ROT.z) < 12.5 || MCIR.en((a + c) / 2, (b + d) / 2, 0.5)) continue; const L = Math.hypot(c - a, d - b), nx = (d - b) / L, nz = -(c - a) / L, G = part('muro', a), y0 = gH0(a, b), y1 = gH0(c, d), w = 0.16;
    let s = G.p.length / 3; for (const [x, y, z] of [[c, y1 - 0.02, d], [a, y0 - 0.02, b], [a, y0 + 0.135, b], [c, y1 + 0.135, d]]) G.v(x + nx * 0.02, y, z + nz * 0.02, nx, 0, nz, 0, 0, 0.62, 0.61, 0.58); G.quad(s, s + 1, s + 2, s + 3);
    s = G.p.length / 3; for (const [x, y, z, o] of [[c, y1, d, -0.02], [a, y0, b, -0.02], [a, y0, b, w], [c, y1, d, w]]) G.v(x - nx * o, y + 0.135, z - nz * o, 0, 1, 0, 0, 0, 0.72, 0.71, 0.68); G.quad(s, s + 1, s + 2, s + 3);
  }
  // ---- marcas viales
  const B1 = i16(D.mar);
  const raya = (x, z, a, l, w) => { const c = Math.cos(a), s = Math.sin(a), G = part('marca', x), k = G.p.length / 3; for (const [u, v] of [[-l, -w], [-l, w], [l, w], [l, -w]]) { const X = x + c * u - s * v, Z = z + s * u + c * v; G.v(X, gH0(X, Z) + 0.068, Z, 0, 1, 0, 0, 0); } G.quad(k, k + 1, k + 2, k + 3); };
  for (let i = 0; i < B1.length; i += 5) if (!APARCA.dentro(B1[i] / 10, B1[i + 1] / 10) && !CANET.dentro(B1[i] / 10, B1[i + 1] / 10) && !MCIR.libre(B1[i] / 10, B1[i + 1] / 10, 1) && !VIAS.zona(B1[i] / 10, B1[i + 1] / 10)) raya(B1[i] / 10, B1[i + 1] / 10, B1[i + 2] / 1000, B1[i + 3] / 200, B1[i + 4] / 200);
  VIADIB.pon(tex.asfalto, raya);
  APARCA.pon(MAT(0xffffff, 0.95, 0, { map: tex.asfalto, envMapIntensity: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), raya);   // el de la avenida del Puerto
  // ---- tapias: zócalo de obra y encima seto o verja; entre vecinos, muro; en la calle, la puerta
  const COL = [[0.93, 0.92, 0.88], [0.86, 0.77, 0.62], [0.95, 0.94, 0.92], [0.72, 0.47, 0.36], [0.88, 0.83, 0.74]], DOOR = [[0.16, 0.17, 0.18], [0.9, 0.9, 0.88], [0.13, 0.27, 0.2], [0.42, 0.28, 0.18], [0.3, 0.32, 0.34]];
  const slab = (G, a, b, c, d, y, h, t, col, u = 1, vv = 1) => {   // prisma de a-b a c-d
    const L = Math.hypot(c - a, d - b) || 1, nx = (d - b) / L * t, nz = -(c - a) / L * t;
    const F = (P, n, U, V) => { const s = G.p.length / 3, k = n[1] ? 1 : 0.92; P.forEach((e, i) => G.v(...e, ...n, i === 1 || i === 2 ? 0 : U, i > 1 ? V : 0, col[0] * k, col[1] * k, col[2] * k)); G.quad(s, s + 1, s + 2, s + 3); };
    const A = [a + nx, b + nz], B = [c + nx, d + nz], C = [c - nx, d - nz], E = [a - nx, b - nz], U = L / u, V = h / vv, ex = (c - a) / L, ez = (d - b) / L, Y = y + h;
    F([[B[0], y, B[1]], [A[0], y, A[1]], [A[0], Y, A[1]], [B[0], Y, B[1]]], [nx / t, 0, nz / t], U, V); F([[E[0], y, E[1]], [C[0], y, C[1]], [C[0], Y, C[1]], [E[0], Y, E[1]]], [-nx / t, 0, -nz / t], U, V);
    F([[B[0], Y, B[1]], [A[0], Y, A[1]], [E[0], Y, E[1]], [C[0], Y, C[1]]], [0, 1, 0], U, 0.3); F([[A[0], y, A[1]], [E[0], y, E[1]], [E[0], Y, E[1]], [A[0], Y, A[1]]], [-ex, 0, -ez], 0.2, V); F([[C[0], y, C[1]], [B[0], y, B[1]], [B[0], Y, B[1]], [C[0], Y, C[1]]], [ex, 0, ez], 0.2, V);
  };
  const B2 = i16(D.tap);
  const TP = []; for (let i = 0; i < B2.length; i += 5) {   // sin tapia donde aparca la ambulancia de Canet
    const [a, b, c, d] = [B2[i] / 10, B2[i + 1] / 10, B2[i + 2] / 10, B2[i + 3] / 10], t = B2[i + 4], u0 = Math.min(a, c), u1 = Math.max(a, c), [g0, g1] = HUECO; if (b < 97 || b > 103.5 || d < 97 || d > 103.5 || u1 < g0 || u0 > g1 || u1 - u0 < 1) { TP.push([a, b, c, d, t, i]); continue; }
    const at = x => [x, b + (d - b) * (x - a) / (c - a)], [l, r] = a < c ? [[a, b], [c, d]] : [[c, d], [a, b]]; if (u0 < g0 - 0.3) TP.push([...l, ...at(g0), t, i]); if (u1 > g1 + 0.3) TP.push([...at(g1), ...r, t, i]);
  }
  for (const [a, b, c, d] of PORTONES) {   // se parte la tapia que pasa por ahí y se ponen los pilares y las dos hojas
    const L = Math.hypot(c - a, d - b), u = (c - a) / L, v = (d - b) / L, H = L / 2 - 0.3, y = gH0((a + c) / 2, (b + d) / 2), V = [0.05, 0.24, 0.13], B = [0.93, 0.92, 0.88];
    const k = TP.findIndex(([p, q, r, s, t]) => {
      const m = Math.hypot(r - p, s - q), w = ((a - p) * (r - p) + (b - q) * (s - q)) / m;
      return (t & 15) === 1 && w > 0 && w < m && Math.abs((a - p) * (s - q) - (b - q) * (r - p)) / m < 0.6;
    });
    if (k >= 0) {
      const [p, q, r, s, t, i] = TP.splice(k, 1)[0], alReves = (r - p) * u + (s - q) * v < 0;
      TP.push([p, q, ...(alReves ? [c, d] : [a, b]), t, i], [...(alReves ? [a, b] : [c, d]), r, s, t, i]);
    }
    for (const [x, z, s] of [[a, b, 1], [c, d, -1]]) {
      const M = part('muro', x), X = x + u * s * 0.3, Z = z + v * s * 0.3;
      slab(M, x - u * 0.28, z - v * 0.28, x + u * 0.28, z + v * 0.28, y - 0.2, 2.5, 0.28, B);
      slab(M, x - u * 0.34, z - v * 0.34, x + u * 0.34, z + v * 0.34, y + 2.3, 0.1, 0.34, B);
      const e = [X, Z, X - v * H, Z + u * H];
      slab(M, ...e, y + 0.12, 0.38, 0.03, V);
      slab(M, ...e, y + 1.75, 0.06, 0.03, V);
      for (let q = 0; q <= H; q += 0.17) slab(M, X - v * q - u * 0.012, Z + u * q - v * 0.012, X - v * q + u * 0.012, Z + u * q + v * 0.012, y + 0.5, 1.25, 0.012, V);
      for (let q = 0.4; q <= H; q += 0.8) OBST.push([X - v * q, Z + u * q, 0.12]);
      OBST.push([x, z, 0.35]);
    }
  }
  TP.push(...FINCAS.TAPIAS);   // las que les faltaban a las fincas
  for (const [a, b, c, d, B24, i] of TP) {
    if (CANET.dentro((a + c) / 2, (b + d) / 2) || CENTRO.sinTapia((a + c) / 2, (b + d) / 2)) continue;   // ahí no hay tapias: jardines, setos y paso abierto
    if (FARO.suyo(a, b, c, d)) continue;   // el muro del faro lo pone faro.js
    const ty = B24 & 15, k = B24 >> 4; if (IS_MOBILE && ty === 0 && b > 300) continue;
    const y = Math.min(gH0(a, b), gH0(c, d)) - 0.1, M = part('muro', a), col = COL[k];
    if (ty === 2) { slab(part('puerta', a), a, b, c, d, y + 0.12, 1.85, 0.03, DOOR[k], 1.2, 1.85); const L = Math.hypot(c - a, d - b), u = (c - a) / L * 0.2, v = (d - b) / L * 0.2; slab(M, a - u, b - v, a + u, b + v, y, 2.25, 0.2, col); slab(M, c - u, d - v, c + u, d + v, y, 2.25, 0.2, col); }
    else if (ty === 0) slab(M, a, b, c, d, y, 1.75, 0.09, col);
    else { const h = [1.0, 0.8, 1.15, 0.9, 1.7][k]; slab(M, a, b, c, d, y, h, 0.12, col); if (k === 0 || k === 1 || k === 3) slab(part('seto', a), a, b, c, d, y + h - 0.12, 2.0 - h + (i % 3) * 0.14, 0.3, [1, 1, 1], 1.6, 1.6); else if (k === 2) slab(part('verja', a), a, b, c, d, y + h, 0.85, 0.02, [0.95, 0.95, 0.95], 1, 0.85); }
  }
  // ---- piscinas: borde de piedra y agua
  const B3n = i16(D.pis).length, B3 = [...i16(D.pis), ...CAMINOS.PIS.flatMap(P => [P.length, ...P.flat().map(v => Math.round(v * 10))])];
  for (let q = 0; q < B3.length;) {
    const n = B3[q++], P = []; for (let i = 0; i < n; i++) P.push(new T.Vector2(B3[q++] / 10, B3[q++] / 10)); if (P[0].x > 478 && P[0].x < 510 && P[0].y > 235 && P[0].y < 260) continue;   // la del complejo la hace complejo.js
    if (q <= B3n && CAMINOS.repite(P)) continue;
    if (T.ShapeUtils.area(P) < 0) P.reverse(); const y = gH0(P[0].x, P[0].y), cx = P[0].x;
    for (const [nm, e, h] of [['piedra', 0.55, 0.06], ['agua', -0.05, 0.09]]) {
      const G = part(nm, cx), s = G.p.length / 3;
      P.forEach((p, i) => { const a = P[(i + n - 1) % n], b = P[(i + 1) % n], t1 = V3(p.x - a.x, 0, p.y - a.y).normalize(), t2 = V3(b.x - p.x, 0, b.y - p.y).normalize(), nx = t1.z + t2.z, nz = -t1.x - t2.x, l = Math.hypot(nx, nz) || 1, f = e / Math.max(0.5, l / 2); G.v(p.x + nx / l * f, y + h, p.y + nz / l * f, 0, 1, 0, p.x / 3, p.y / 3); });
      for (const f of T.ShapeUtils.triangulateShape(P, [])) G.i.push(s + f[0], s + f[2], s + f[1]);
    }
  }
  // ---- velas de sombra: las azules y blancas de la plaza del Puerto y las blancas de Canet
  const sail = (x, z, a, w, l, h, col) => {
    const G = part('vela', x), c = Math.cos(a), s = Math.sin(a), y = gH0(x, z), n = 5, k = G.p.length / 3;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const u = i / n * 2 - 1, v = j / n * 2 - 1; G.v(x + c * u * w / 2 - s * v * l / 2, y + h - 0.55 * (1 - u * u) * (1 - v * v), z + s * u * w / 2 + c * v * l / 2, 0, 1, 0, 0, 0, ...col); }
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = k + i * (n + 1) + j; G.quad(q, q + 1, q + n + 2, q + n + 1); }
    for (const u of [-1, 1]) for (const v of [-1, 1]) { const X = x + c * u * w / 2 - s * v * l / 2, Z = z + s * u * w / 2 + c * v * l / 2; slab(part('muro', X), X - 0.05, Z, X + 0.05, Z, y, h + 0.2, 0.05, [0.85, 0.86, 0.87]); OBST.push([X, Z, 0.12]); }
  };
  const BL = [0.1, 0.2, 0.62], WH = [0.95, 0.95, 0.93]; for (let i = 0; i < 5; i++) sail(901.5 + i * 5.8, 284.5, 0, 5.6, 5.4, 4, i % 2 ? WH : BL); for (let i = 0; i < 3; i++) sail(912 + i * 5.8, 304 - i * 0.9, -0.15, 5.6, 5, 4, i % 2 ? WH : BL);
  const leaf = canvasTex(256, 256, c => { c.fillStyle = '#2f4a22'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { const g = 60 + Math.random() * 90; c.save(); c.translate(Math.random() * 256, Math.random() * 256); c.rotate(Math.random() * 7); c.fillStyle = `rgb(${g * 0.62 | 0},${g | 0},${g * 0.38 | 0})`; c.beginPath(); c.ellipse(0, 0, 6, 2.6, 0, 0, TAU); c.fill(); c.restore(); } }, RP);
  const bars = canvasTex(128, 128, c => { c.clearRect(0, 0, 128, 128); c.fillStyle = '#fff'; for (let i = 0; i < 8; i++) c.fillRect(i * 16 + 5, 0, 4, 128); c.fillRect(0, 8, 128, 7); c.fillRect(0, 108, 128, 7); }, RP);
  const slat = canvasTex(128, 128, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 128, 128); c.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < 8; i++) c.fillRect(i * 16, 0, 2, 128); c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 6; c.strokeRect(0, 0, 128, 128); }, RP);
  const pool = canvasTex(256, 256, c => { c.fillStyle = '#58c4dc'; c.fillRect(0, 0, 256, 256); c.strokeStyle = 'rgba(235,255,255,.5)'; for (let i = 0; i < 70; i++) { c.lineWidth = 1 + Math.random() * 2; c.beginPath(); c.arc(Math.random() * 256, Math.random() * 256, 8 + Math.random() * 20, Math.random() * 6, Math.random() * 6 + 1); c.stroke(); } }, RP);
  const V = { vertexColors: true }, PM = {
    muro: MAT(0xffffff, 0.92, 0, V), marca: MAT(0xe9e9e4, 0.8, 0, { polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -14 }), puerta: MAT(0xffffff, 0.5, 0.2, { ...V, map: slat }), seto: MAT(0xffffff, 0.95, 0, { ...V, map: leaf }),
    verja: MAT(0xffffff, 0.5, 0.2, { ...V, map: bars, alphaTest: 0.5, side: T.DoubleSide }), piedra: MAT(0xd9cfbd, 0.9), agua: MAT(0xffffff, 0.08, 0, { map: pool }), vela: MAT(0xffffff, 0.8, 0, { ...V, side: T.DoubleSide }) };
  for (const g of parts.values()) { if (!g.i.length) continue; const o = new T.Mesh(g.build(), PM[g.tipo]); o.receiveShadow = true; o.castShadow = g.tipo === 'vela' || !IS_MOBILE && (g.tipo === 'seto' || g.tipo === 'muro'); world.add(o); }
  // ---- pasarelas de tablas del paseo a la arena
  const wt = canvasTex(128, 128, (c, w, h) => { for (let y = 0; y < h; y += 16) { const g = 150 + Math.random() * 40 | 0; c.fillStyle = `rgb(${g},${g * 0.84 | 0},${g * 0.66 | 0})`; c.fillRect(0, y, w, 15); c.fillStyle = '#5a4936'; c.fillRect(0, y + 15, w, 1.5); } }, RP), WG = new Geo();
  for (const l of URB.acc) {
    let last = -1, d = 0;
    for (const o of along(l, 2)) {
      if (cls(o.x, o.z) === 1 || cls(o.x, o.z) === 2 || gH0(o.x, o.z) < 0.5) { last = -1; continue; }
      const k = WG.p.length / 3; d++; for (const s of [-1, 1]) { const x = o.x - Math.sin(o.a) * s, z = o.z + Math.cos(o.a) * s; WG.v(x, Math.max(gH0(x, z), gH0(o.x, o.z)) + 0.09, z, 0, 1, 0, (s + 1) / 2, d); }
      if (last >= 0) WG.i.push(k - 2, k - 1, k, k - 1, k + 1, k); last = k;
    }
  }
  { const o = new T.Mesh(WG.build(), MAT(0xffffff, 0.9, 0, { map: wt, side: T.DoubleSide })); o.receiveShadow = true; world.add(o); }
  // ---- coches aparcados: compacto, familiar y todoterreno
  const car = (P, W, [x0, x1, x2, x3, y0, y1], wh, r) => {
    const s = new T.Shape(P.map(p => new T.Vector2(...p))), b = new T.ExtrudeGeometry(s, { depth: W - 0.16, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.05, bevelSegments: 1 }); b.translate(0, 0, -W / 2 + 0.08);
    const g = new T.Shape([[x0, y0], [x3, y0], [x2, y1], [x1, y1]].map(p => new T.Vector2(...p))), c = new T.ExtrudeGeometry(g, { depth: W - 0.3, bevelEnabled: false }); c.translate(0, 0, -W / 2 + 0.15);
    const L = [[b, 0xffffff], [c, 0x141a20], [new T.BoxGeometry(x2 - x1 + 0.1, 0.05, W - 0.34), 0xffffff, [(x1 + x2) / 2, y1 + 0.015, 0]]], xs = P.map(p => p[0]), hi = Math.max(...xs), lo = Math.min(...xs);
    for (const x of wh) for (const k of [-1, 1]) L.push([new T.CylinderGeometry(r, r, 0.2, 14), 0x15161a, [x, r, k * (W / 2 - 0.08)], [Math.PI / 2, 0, 0]], [new T.CylinderGeometry(r * 0.6, r * 0.6, 0.21, 10), 0x9a9da2, [x, r, k * (W / 2 - 0.075)], [Math.PI / 2, 0, 0]]);
    for (const k of [-1, 1]) L.push([new T.BoxGeometry(0.1, 0.13, 0.34), 0xe9eef0, [hi - 0.03, 0.66, k * (W / 2 - 0.3)]], [new T.BoxGeometry(0.1, 0.16, 0.28), 0xa01414, [lo + 0.03, 0.78, k * (W / 2 - 0.28)]], [new T.BoxGeometry(0.12, 0.1, 0.18), 0x202327, [x3 - 0.2, y0 + 0.05, k * (W / 2 + 0.06)]]);
    for (const e of [hi + 0.04, lo - 0.04]) L.push([new T.BoxGeometry(0.02, 0.11, 0.5), 0xf2f2ee, [e, 0.42, 0]]); return mergeParts(L);
  };
  const CG = [car([[-1.95, 0.3], [2.0, 0.3], [2.02, 0.72], [1.2, 0.94], [-1.85, 0.98], [-1.98, 0.7]], 1.74, [-1.78, -1.3, 0.35, 1.15, 0.96, 1.45], [-1.25, 1.28], 0.31), car([[-2.2, 0.3], [2.2, 0.3], [2.2, 0.7], [1.2, 0.92], [-2.1, 0.96], [-2.2, 0.7]], 1.8, [-2.08, -1.75, 0.3, 1.15, 0.94, 1.47], [-1.35, 1.38], 0.33), car([[-2.1, 0.38], [2.12, 0.38], [2.15, 0.9], [1.25, 1.08], [-2.05, 1.1], [-2.12, 0.8]], 1.86, [-2.0, -1.7, 0.4, 1.15, 1.08, 1.68], [-1.3, 1.35], 0.38)];
  const PC = [0xf2f3f3, 0xf2f3f3, 0xeceeee, 0xb9bdc0, 0xa3a8ac, 0x6c7277, 0x33373b, 0x1a1c1f, 0x9c1f1f, 0x243f6b, 0x3e6f8c, 0x8a7a62], cl = [[], [], []], B4 = i16(D.car);
  const RPT = Object.values(RUTAS).flatMap(r => { const o = []; for (let i = 0; i < r.length; i += 2) o.push([r[i] / 10, r[i + 1] / 10]); return o; }), estorba = (x, z, a) => { const c = Math.cos(a), s = Math.sin(a); return RPT.some(p => { const dx = p[0] - x; if (dx >= 5 || dx <= -5) return false; const dz = p[1] - z; return Math.abs(dx) < 5 && Math.abs(dz) < 5 && Math.hypot(Math.max(0, Math.abs(c * dx + s * dz) - 2.1), Math.max(0, Math.abs(-s * dx + c * dz) - 0.88)) < 1.0; }); };   // los aparcados que pisan el carril del tráfico (rutas.js), fuera
  // algunos de los sitios son para el cupé de derrapes, que se puede coger (trafico.js); se le deja hueco delante y detrás para salir
  const CUPES = [[-1341.7, 112.7, 1.451], [-1197.4, 97.2, -1.477], [-904.7, 169.3, 1.536], [-502.2, -53.3, 1.447], [707.9, 289.6, -1.366], [889.3, 329.6, -2.729], [1107.5, 322.9, 1.789],
    [1228.2, 485.9, 2.008], [1358.1, 359.3, 1.544]];
  URB.cup = CUPES.map(([x, z, h]) => ({ x, z, h }))
    .map(q => CANET.dentro(q.x, q.z) ? { x: -1271, z: 122, h: 0.05 } : q).filter(q => !estorba(q.x, q.z, q.h)); const deCupe = (x, z) => URB.cup.some(q => { const dx = x - q.x, dz = z - q.z, c = Math.cos(q.h), s = Math.sin(q.h); return Math.abs(-s * dx + c * dz) < 1.3 && Math.abs(c * dx + s * dz) < 7; });
  // se queda uno de cada dos coches normales; de los que quedan, uno de cada cinco se puede coger (aparcados.js)
  const enMedio = (x, z) => Math.hypot(x - 428.6, z - 226.5) < 8;   // cerraba la calle de la pizzería, al lado del espigón
  let turno = 0;
  const falta = () => turno++ % 2 === 1;
  const libre = (o, k, h, c, sitio) => { if (turno % 10 === 3) URB.libres.push({ x: o.x, z: o.z, h, k, c, ...sitio }); };
  URB.libres = [];
  URB.PC = PC;
  const aparcado = (x, z, a, l = 2.1, w = 0.88) => {   // para que nadie lo atraviese
    const au = [x, z, Math.cos(a), Math.sin(a), l, w], cel = [];
    const k = URB.kAuto(x, z), c = Math.cos(a), s = Math.sin(a); if (!URB.autos.has(k)) URB.autos.set(k, []); URB.autos.get(k).push(au);
    for (let u = 0.4 - l; u <= l - 0.3; u += 0.85) for (const v of [-0.45, 0.45]) { const X = x + c * u - s * v, Z = z + s * u + c * v; if (cls(X, Z) === 1) { URB.inCell(X, Z, 6); cel.push([X, Z]); } }
    return { au: [URB.autos.get(k), au], cel };
  };
  for (const o of [...APARCA.AUTOS, ...CANET.AUTOS]) {
    if (CANET.salida(o.x, o.z) || o.k in cl && falta()) continue;
    if (enMedio(o.x, o.z) || o.k !== 'furgo' && CALLEMOTO.aparca(o.x, o.z) || FACHADAS.aparca(o.x, o.z)) continue;
    const sitio = aparcado(o.x, o.z, o.h, o.l, o.w);
    if (!(o.k in cl)) continue;
    cl[o.k].push({ x: o.x, y: gH0(o.x, o.z) + 0.05, z: o.z, ry: -o.h, c: PC[o.c] });
    libre(o, o.k, o.h, o.c, sitio);
  }
  for (let i = 0; i < B4.length; i += 5) {
    const x = B4[i] / 10, z = B4[i + 1] / 10, a = B4[i + 2] / 1000; if (estorba(x, z, a) || anteEntrada(x, z) || deCupe(x, z) || APARCA.dentro(x, z) || CANET.dentro(x, z) || CANET.salida(x, z)) continue; { const [q, d] = BARF.inv(x, z); if (d > 0 && d < 11.5 && q > 0.5 && q < 18.5) continue; }
    if (falta() || enMedio(x, z) || CALLEMOTO.aparca(x, z) || FACHADAS.aparca(x, z)) continue;   // en las calles de la carrera no aparca nadie
    cl[B4[i + 3]].push({ x, y: gH0(x, z) + 0.04, z, ry: -a, c: PC[B4[i + 4]] });
    libre({ x, z }, B4[i + 3], a, B4[i + 4], aparcado(x, z, a));
  }
  const cm = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.15, clearcoat: 0.6, clearcoatRoughness: 0.15 }); 
  // de lejos, un coche sencillo (cabe dentro del bueno); el bueno solo se dibuja a menos de cien y pico metros
  const lo = [[3.9, 0.6, 1.62, 0.95, 1.5, 0.4], [4.3, 0.58, 1.68, 0.93, 1.9, 0.44], [4.1, 0.64, 1.74, 1.06, 1.8, 0.52]].map(([l, h, w, y, c, k]) => mergeParts([[new T.BoxGeometry(l, h, w), 0xffffff, [0, y - h / 2 - 0.03, 0]], [new T.BoxGeometry(c + 0.5, k, w - 0.25), 0x232a31, [-0.45, y + k / 2 - 0.05, 0]], [new T.BoxGeometry(c, 0.05, w - 0.35), 0xffffff, [-0.6, y + k - 0.04, 0]], [new T.BoxGeometry(l * 0.8, 0.3, w - 0.15), 0x15161a, [0, 0.18, 0]]]));
  const lm = MAT(0xffffff, 0.5, 0.1, { vertexColors: true });
  cl.forEach((l, i) => { instChunks(lo[i], lm, l); const by = {}; for (const o of l) (by[Math.floor(o.x / 96) + '_' + Math.floor(o.z / 96)] ||= []).push(o); for (const [k, q] of Object.entries(by)) { const m = inst(CG[i], cm, q, world, true), [a, b] = k.split('_'); m.visible = false; URB.near.push([m, a * 96 + 48, b * 96 + 48]); } });
  // ---- el seto bajo que separa el paseo de la arena, con sus huecos en las pasarelas
  const hg = []; for (const [P, off] of [[URB.pc, -6.1], [URB.pp, -5.3]]) for (const q of along(P, 1.15, off)) { const k = Math.abs(q.x * 7.31 % 1); if (cls(q.x, q.z) || nearAcc(q.x, q.z, 2.4) || k > 0.93 || P === URB.pp && q.x < 640) continue; hg.push({ x: q.x, y: gH0(q.x, q.z) + 0.32, z: q.z + (k - 0.5) * 0.3, ry: k * 6, sx: 0.85, sy: 0.55 + 0.35 * k, sz: 0.62, c: [0xe2ecc2, 0xd2e0b0, 0xc4d8b4][k * 3 | 0] }); }
  // ---- terrazas: mesa, cuatro sillas y sombrilla blanca
  const st = [[new T.CylinderGeometry(0.4, 0.4, 0.04, 14), 0xe8e6e0, [0, 0.74, 0]], [new T.CylinderGeometry(0.03, 0.03, 0.74, 6), 0x55585c, [0, 0.37, 0]], [new T.CylinderGeometry(0.03, 0.03, 2.5, 6), 0xdddad2, [0.62, 1.25, 0.62]], [new T.ConeGeometry(2.05, 0.55, 4), 0xf7f5ef, [0.62, 2.6, 0.62], [0, Math.PI / 4, 0]]];
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, c = Math.cos(a), s = Math.sin(a); st.push([new T.BoxGeometry(0.42, 0.05, 0.42), 0x4a3524, [c * 0.78, 0.45, s * 0.78]], [new T.BoxGeometry(k % 2 ? 0.42 : 0.05, 0.45, k % 2 ? 0.05 : 0.42), 0x4a3524, [c * 0.98, 0.7, s * 0.98]], [new T.CylinderGeometry(0.17, 0.2, 0.44, 6), 0x33363a, [c * 0.78, 0.22, s * 0.78]]); }
  const tt = [];
  for (const [P, xa, xb, off] of [[URB.pc, -1366, -1354, 6.1], [URB.pc, -1745, -1700, 6.1], [URB.pc, -1010, -985, 6.1], [URB.pc, -1160, -1125, 6.1], [URB.pp, 806, 830, 12], [URB.pp, 868, 892, 9], [URB.pp, 1120, 1178, 9.5], [URB.pp, 1455, 1485, 10]])
    for (const q of along(P, 3.6, off)) if (q.x > xa && q.x < xb && cls(q.x, q.z) === 2 && groundC(q.x, q.z) !== G_.BUILD && !OBST.some(o => Math.hypot(o[0] - q.x, o[1] - q.z) < 1.4)) { tt.push({ x: q.x, y: groundH(q.x, q.z), z: q.z, ry: -q.a }); OBST.push([q.x, q.z, 1.05]); }
  tt.mv = { r: 1, ma: 34, tu: 4, al: 0.4 }; instChunks(mergeParts(st), MAT(0xffffff, 0.75, 0, V), tt, true); return hg;
}
function updateCalles() { const p = camera.position, d = IS_MOBILE ? 135 : 210, h = p.y > 60; for (const [m, x, z, r = d] of URB.near) m.visible = !h && Math.abs(x - p.x) < r && Math.abs(z - p.z) < r; }
