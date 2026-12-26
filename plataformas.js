'use strict';
// =====================================================================================
//  LAS PLATAFORMAS FLOTANTES de las motos de agua: cubos de plástico enganchados unos a otros y, en cada plaza, una cuna con rodillos rojos.
//  Se entra de proa con un golpe de gas (la cuna la endereza y la sube) y se sale marcha atrás. Hay más plazas que motos: siempre queda alguna vacía.
//  Dónde están y cuánto miden: MAR.plat, en escenario.js. Los bots que devuelven las que se pierden: recoge.js.
// =====================================================================================
const PLAT = (() => {
  const L = MAR.plat.flatMap(G => G.b), FIN = 1.95, FUERA = -2.7;   // u: metros dentro de la cuna, contados desde la boca (FIN = en su sitio)
  const loc = (b, x, z) => { const dx = x - b.x, dz = z - b.z, c = Math.cos(b.h), s = Math.sin(b.h); return [dx * c + dz * s + FIN, -dx * s + dz * c]; };   // [u, a un lado]
  const en = (x, z, r = 0.7) => L.find(b => Math.hypot(b.x - x, b.z - z) < r) || null, motos = () => CARS.filter(c => c.K.ski);
  const libre = (b, c) => !motos().some(o => o !== c && Math.hypot(o.x - b.x, o.z - b.z) < 2);
  // la plaza de cada una: la suya si nadie se la ha quitado; si no, otra vacía
  function plaza(c) { const H = c.home, d = b => Math.hypot(b.x - H.x, b.z - H.z), F = L.filter(b => libre(b, c)); if (!F.length) return L[0]; const de = b => SILMOT.L.some(o => o !== c && Math.hypot(o.home.x - b.x, o.home.z - b.z) < 1) ? 1 : 0; return F.sort((a, b) => (d(b) < 1) - (d(a) < 1) || de(a) - de(b) || d(a) - d(b))[0]; }
  function casa(c, b = plaza(c)) { Object.assign(c.home, { x: b.x, z: b.z, h: b.h }); return b; }
  // la altura a la que apoya el casco sobre la cuna (o −9)
  function sup(x, z) { if (marAt(x, z) !== 1 && marAt(x, z) !== 3) return -9; for (const G of MAR.plat) { if (Math.abs(x - G.cx) > 9 || Math.abs(z - G.cz) > 9) continue; for (const b of G.b) { const [u, v] = loc(b, x, z); if (Math.abs(v) < 0.8 && u > 0 && u < 4.2) return lerp(-0.26, 0.16, smooth(0, 1.5, u)); } } return -9; }
  // conduciendo: cerca de una plaza vacía la cuna la guía, la frena y la para al fondo. Devuelve si va guiada
  function rail(C, dt, gas) {
    if (C.K.zod) return false;   // la zodiac no cabe
    let b = C.ba; if (!b) { if (C.v < -0.05 && !en(C.x, C.z) || C.air || !marAt(C.x, C.z)) return false; b = L.find(q => { const [u, v] = loc(q, C.x, C.z); return u > FUERA && u < FIN + 0.4 && Math.abs(v) < 1.15 && Math.abs(angDiff(C.h, q.h)) < 0.65 && libre(q, C); }); if (!b) return false; C.ba = b; C.ep = loc(b, C.x, C.z)[0] > FIN - 0.25; if (!C.ep && C.v > 1) say('A LA PLATAFORMA<small>dale gas y sube sola</small>', 'info', 1.6); }
    let [u, v] = loc(b, C.x, C.z); const av = Math.abs(C.v), dentro = smooth(-2.6, -0.6, u), f = clamp(dt * (1.5 + 5 * dentro), 0, 1);
    if (C.v > 3.4) C.v = Math.max(3.4, C.v - 16 * dt); C.v -= Math.sign(C.v) * Math.min(av, (u > -1.2 ? gas < 0 ? 0.4 : gas > 0 ? 1.2 : 2.6 : 0.3) * dt); u += C.v * dt; v *= 1 - f; C.h += angDiff(C.h, b.h) * f; C.vh = C.h; C.st *= 1 - f * 0.8;
    if (u > 0.2 && av > 0.6 && Math.random() < dt * 7) sfxBurst(0.12, 240 + Math.random() * 120, 120, 0.05);   // los rodillos
    if (u >= FIN) { u = FIN; if (!C.ep) { C.ep = true; sfxThump(80, 0.35, 0.2); say('EN SU PLATAFORMA<small>BAJAR para dejarla · ATRÁS para volver a sacarla</small>', 'clean', 2.6); } else if (gas > 0 && !(C.say > 0)) { C.say = 3; say('MARCHA ATRÁS<small>mantén ATRÁS para bajarla al agua</small>', 'info', 1.8); } C.v = Math.min(0, C.v); }
    if (u < FIN - 0.5) C.ep = false; const c = Math.cos(b.h), s = Math.sin(b.h); C.x = b.x + c * (u - FIN) - s * v; C.z = b.z + s * (u - FIN) + c * v;
    if (u < FUERA) { C.ba = null; C.ep = false; if (C.v < 0) say('AL AGUA<small>gira y sal por la bocana</small>', 'info', 1.8); } return true;
  }

  // ---- cómo son: los cubos, las cunas y los rodillos
  {
    const tx = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(0,0,0,.13)'; for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) c.fillRect(17 + i * 10.6, 17 + j * 10.6, 7.5, 7.5); const g = c.createRadialGradient(64, 64, 52, 64, 64, 92); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.4)'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 4; c.strokeRect(2, 2, 124, 124); });
    const cub = new T.BoxGeometry(1, 0.46, 1), pin = new T.CylinderGeometry(0.075, 0.075, 0.03, 12), Q = { g: [], b: [] }, pins = [], cor = [], W = (G, e, a) => [G.O[0] + G.E[0] * e + G.D[0] * a, G.O[1] + G.E[1] * e + G.D[1] * a];
    for (const G of MAR.plat) {
      const ry = -Math.atan2(G.E[1], G.E[0]), l = Q[G.k], base = G.k === 'b' ? [0.5, 0.42, 0.3] : [0.27, 0.285, 0.3]; let n = 7;
      for (const [e0, e1, a0, a1] of G.r) { const ne = Math.max(1, Math.round((e1 - e0) / 0.5)), na = Math.max(1, Math.round((a1 - a0) / 0.5)), de = (e1 - e0) / ne, da = (a1 - a0) / na; for (let i = 0; i < ne; i++) for (let j = 0; j < na; j++) { const [x, z] = W(G, e0 + (i + 0.5) * de, a0 + (j + 0.5) * da), t = 0.93 + ((n = n * 73 % 101) / 101) * 0.12; l.push({ x, y: 0.19 + (n % 7) * 0.002, z, ry, sx: de - 0.015, sy: 1, sz: da - 0.015, c: new T.Color(base[0] * t, base[1] * t, base[2] * t) }); if (i && j && (i + j) % 2) { const [u, v] = W(G, e0 + i * de, a0 + j * da); pins.push({ x: u, y: 0.432, z: v, c: new T.Color(base[0] * 0.8, base[1] * 0.8, base[2] * 0.8) }); } } }
    }
    for (const k in Q) if (Q[k].length) { const m = inst(cub, new T.MeshStandardMaterial({ map: tx, roughness: 0.8, envMapIntensity: 0.7 }), Q[k], NAUT.g, !IS_MOBILE); m.receiveShadow = true; } inst(pin, MAT(0xffffff, 0.75), pins, NAUT.g);
    // la cuna: una canal en uve que baja hacia la boca
    const S = [], cr = (x, y) => [[-0.7, 0.42], [-0.62, 0.4], [-0.47, 0.25], [-0.24, 0.12], [0, 0.06], [0.24, 0.12], [0.47, 0.25], [0.62, 0.4], [0.7, 0.42]].map(([z, h]) => [z, h > 0.38 ? h - Math.max(0, y - 0.06) * 0.5 : h - y]);
    for (let i = 0; i <= 32; i++) { const u = i / 32 * 3.9, y = 0.42 * (1 - smooth(0, 1.5, u)) + 0.02 * Math.cos(u / 0.5 * Math.PI * 2); S.push([u - FIN, cr(u, y)]); }
    const cu = MOTO_T.loft(S), rod = []; for (let u = 0.5; u < 3.8; u += 0.52) { const y = 0.1 - 0.42 * (1 - smooth(0, 1.5, u)); rod.push([new T.CylinderGeometry(0.04, 0.04, 0.3, 10), 0xc2182b, [u - FIN, y, 0], [Math.PI / 2, 0, 0]]); for (const s of [-1, 1]) rod.push([new T.CylinderGeometry(0.02, 0.02, 0.4, 6), 0xe9ecee, [u - FIN, y - 0.015, 0], [Math.PI / 2, 0, 0]], [new T.CylinderGeometry(0.05, 0.05, 0.09, 10), 0x9aa0a4, [u - FIN, y + 0.13, s * 0.4], [Math.PI / 2 - s * 0.55, 0, 0]]); }
    const li = L.map(b => ({ x: b.x, y: 0, z: b.z, ry: -b.h })), c1 = inst(cu, MAT(0xa9b4ba, 0.55, 0, { side: T.DoubleSide }), li, NAUT.g); c1.receiveShadow = true; inst(mergeParts(rod), MAT(0xffffff, 0.45, 0, { vertexColors: true }), li, NAUT.g);
    // una cornamusa delante de cada plaza
    inst(mergeParts([[new T.CylinderGeometry(0.03, 0.04, 0.07, 8), 0x8d9296, [2.3, 0.45, 0]], [new T.CylinderGeometry(0.018, 0.018, 0.24, 8), 0x8d9296, [2.3, 0.49, 0], [Math.PI / 2, 0, 0]]]), MAT(0xffffff, 0.4, 0.6, { vertexColors: true }), li, NAUT.g);
  }
  // en el mapa grande
  function draw(g, XY) { for (const G of MAR.plat) { g.fillStyle = G.k === 'b' ? '#d8c39a' : '#aab0b4'; for (const [e0, e1, a0, a1] of G.r) { g.beginPath(); [[e0, a0], [e1, a0], [e1, a1], [e0, a1]].forEach(([e, a], i) => { const p = XY(G.O[0] + G.E[0] * e + G.D[0] * a, G.O[1] + G.E[1] * e + G.D[1] * a); i ? g.lineTo(...p) : g.moveTo(...p); }); g.fill(); } } }
  return { L, FIN, loc, en, libre, plaza, casa, sup, rail, draw };
})();
window.__PLAT = PLAT;
