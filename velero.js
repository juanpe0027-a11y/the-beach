'use strict';
// =====================================================================================
//  EL VELERO: un Endurance 44, ketch de dos palos, copiado de las fotos (13,40 × 4,00 m; modelo en trabajo/mapa/ketch_modelo.js). Vive en el náutico, al otro lado del pantalán de la
//  barca de wake: sale marcha atrás, iza las velas, sube hasta Canet, baja por la playa del Puerto, vuelve, arría y amarra.
//  Lo lleva siempre su patrón, solo con el viento. Va con la hora, así que todos lo ven en el mismo sitio; si te chocas con él, protesta, cambia el rumbo
//  y luego vuelve a su ruta. Se puede saltar a bordo desde la moto, desde la barca de wake o navegando, y llevarlo tú: con las velas arriba, sin motor.
//  Y al final, LAS PIRAGUAS: gente remando frente a Puerto Siles.
// =====================================================================================
const KET = (() => {
  const g = new T.Group(); g.visible = false; scene.add(g);
  const S = { x: 0, z: 0, h: 0, v: 0, steer: 0, k: 0, moor: true }, on = { v: false, auto: false, tow: null, jp: null, sh: 0, t: 0, sails: false, vT: 0, look: 0, cam: 0, seat: 0 }, N = MAR.n, DK = MAR.dock[1], E = [-N[1], N[0]];
  const BERTH = [DK[0] + N[0] * 7.6 - E[0] * 8, DK[1] + N[1] * 7.6 - E[1] * 8], DOCK = [DK[0] - N[0] - E[0] * 8, DK[1] - N[1] - E[1] * 8] /* de proa al muelle, al otro lado de la barca de wake: el costado del pantalán es de las plataformas */, H0 = Math.atan2(-N[0], -N[1]);
  const mesh = (geo, mat, p = g, cs = true) => { const m = new T.Mesh(geo, mat); m.castShadow = cs; m.receiveShadow = true; p.add(m); return m; };

  // ---- el casco del Endurance 44, copiado de las fotos del barco: 13,40 m de eslora, 4,00 de manga. Blanco entero, con la
  //      cinta de caoba, la cubierta corrida de teca y la caseta baja de tres ventanas al frente y tres por banda
  const LH = 13.4, tz = z => clamp((z + LH / 2) / LH, 0, 1);
  const smo = smooth, sheer = t => 1.24 + 0.62 * Math.pow(Math.max(0, (t - 0.38) / 0.62), 1.8) + 0.14 * Math.pow(Math.max(0, (0.38 - t) / 0.38), 2), YB = -0.9;
  const beam = t => t < 0.46 ? lerp(1.38, 2.0, smo(-0.12, 0.46, t)) : 2.0 * Math.pow(Math.max(0, 1 - Math.pow((t - 0.46) / 0.54, 2.5)), 0.85) + 0.03;
  const hp = (t, y) => { const w = clamp((y - YB) / (sheer(t) - YB), 0, 1), e = 0.26 + 0.72 * smo(0.5, 1, t) + 0.22 * smo(0.25, 0, t); return [beam(t) * Math.pow(w, e), y, -LH / 2 + LH * t - 2.1 * smo(0.6, 1, t) * Math.pow(1 - w, 1.05) + 1.0 * smo(0.22, 0, t) * Math.pow(1 - w, 1.2)]; };
  const deck = z => sheer(tz(z)) - 0.015, side = z => beam(tz(z));
  const W = 0xf4f5f3, CAO = 0x3b1b12, TK = 0x8a5a36, VAR = 0x7a3c1a, INX = 0xc9cfd3, NAVY = 0x14264a, NEG = 0x0c1116, CZ = -3.95, CA = -6.1, CX = 1.2, DC = 1.24, SOLE = DC - 0.4;
  {
    const P = [], C = [], I = [], NT = 56, col = new T.Color(), band = (a, b, n, c) => { col.set(c); for (const sx of [1, -1]) { const o = P.length / 3; for (let i = 0; i <= NT; i++) for (let j = 0; j <= n; j++) { const t = i / NT, q = hp(t, lerp(a(t), b(t), j / n)); P.push(q[0] * sx, q[1], q[2]); C.push(col.r, col.g, col.b); }
      for (let i = 0; i < NT; i++) for (let j = 0; j < n; j++) { const A = o + i * (n + 1) + j, B = A + 1, D = A + n + 1, F = D + 1; sx > 0 ? I.push(A, D, B, B, D, F) : I.push(A, B, D, B, F, D); } } };
    const k = v => () => v; band(k(YB), k(0.1), 4, 0x10151c); band(k(0.1), sheer, 9, W);
    { col.set(W); const o = P.length / 3; for (let j = 0; j <= 10; j++) { const q = hp(0, lerp(YB, sheer(0), j / 10)); for (const sx of [1, -1]) { P.push(q[0] * sx, q[1], q[2]); C.push(col.r, col.g, col.b); } } for (let j = 0; j < 10; j++) { const a = o + j * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('color', new T.Float32BufferAttribute(C, 3)); G.setIndex(I); G.computeVertexNormals(); mesh(G, MAT(0xffffff, 0.24, 0, { vertexColors: true, envMapIntensity: 0.9, side: T.DoubleSide }));
    // la cubierta: teca oscurecida por el sol con sus juntas negras, un margen blanco por fuera y el hueco de la bañera
    const strip = (x0, x1, dy) => { const D = [], UV = [], DI = []; for (let i = 0; i <= NT; i++) { const t = i / NT, z = -LH / 2 + LH * t, a = x0(t, z), b = Math.max(a, x1(t, z)), y = sheer(t) - 0.015 + dy; for (const sx of [1, -1]) for (const x of [a, b]) { D.push(x * sx, y, z); UV.push(x * sx / 0.88, z / 1.7); } if (i < NT) { const q = i * 4; DI.push(q, q + 4, q + 1, q + 1, q + 4, q + 5, q + 2, q + 3, q + 6, q + 3, q + 7, q + 6); } }
      const g2 = new T.BufferGeometry(); g2.setAttribute('position', new T.Float32BufferAttribute(D, 3)); g2.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); g2.setIndex(DI); g2.computeVertexNormals(); { const n = g2.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); } return g2; };
    const teak = canvasTex(512, 512, (c, w, h) => { let s = 9; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 16; i++) for (let y = -r() * 200; y < h; y += 190 + r() * 200) { const v = r() * 34 - 17; c.fillStyle = `rgb(${122 + v},${88 + v * 0.9},${64 + v * 0.8})`; c.fillRect(i * 32, y, 32, 500); for (let k = 0; k < 10; k++) { c.fillStyle = `rgba(${60 + r() * 100 | 0},${45 + r() * 60 | 0},30,.16)`; c.fillRect(i * 32 + r() * 30, y, 1.5, 480); } c.fillStyle = '#171310'; c.fillRect(i * 32, y, 32, 3); } c.fillStyle = '#14110f'; for (let i = 0; i < 16; i++) c.fillRect(i * 32, 0, 4, h); }); teak.wrapS = teak.wrapT = T.RepeatWrapping; teak.anisotropy = 8;
    const well = z => z < CZ + 0.05 && z > CA - 0.05, edge = t => Math.max(0, beam(t) - 0.2);
    mesh(strip((t, z) => well(z) ? CX + 0.1 : 0, t => edge(t), 0), MAT(0xffffff, 0.78, 0, { map: teak, side: T.DoubleSide }), g, false); mesh(strip(t => edge(t), t => beam(t) * 0.995, 0.012), MAT(W, 0.45, 0, { side: T.DoubleSide }), g, false);
    g.userData.teak = teak;
  }
  const cy = (r, l, n = 10, r2 = r) => new T.CylinderGeometry(r2, r, l, n), bx = (a, b, c) => new T.BoxGeometry(a, b, c), inx = MAT(0xd4d8da, 0.16, 0.95, { envMapIntensity: 1.3 }), line = [], seg = (...p) => line.push(...p.flat());
  const rr = (w, h, r) => { const s = new T.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); return s; };
  const slab = (w, h, d, r = 0.05) => new T.ExtrudeGeometry(rr(w, h, r), { depth: d, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2, curveSegments: 5 });
  const tube = (p, r = 0.016, n = 28, tight = 0.5) => new T.TubeGeometry(new T.CatmullRomCurve3(p.map(q => V3(...q)), false, 'catmullrom', tight), n, r, 7);
  const Bw = [], Gl = [], Wd = [], Ix = [];   // blanco, cristal, madera y acero
  const hF = -1.1, hT = -1.72, HH = 0.95, hy = deck(-2.2), w0 = 1.3, w1 = 1.1, zA = CZ;
  {   // ---- la caseta: paredes inclinadas y todas las esquinas redondeadas
    const P = [], I = [], K = 6, ring = (y, zf, za, hw, r) => { for (const [cx, cz, a0] of [[hw - r, zf - r, 0], [-hw + r, zf - r, 1], [-hw + 0.04, za + 0.04, 2], [hw - 0.04, za + 0.04, 3]]) for (let k = 0; k <= K; k++) { const a = (a0 + k / K) * Math.PI / 2, q = a0 < 2 ? r : 0.04; P.push(cx + Math.cos(a) * q, y, cz + Math.sin(a) * q); } }, M = (K + 1) * 4; let n = 0;
    const put = (y, zf, za, hw, r) => { ring(y, zf, za, hw, r); n++; }; for (let j = 0; j <= 6; j++) { const u = j / 6; put(hy - 0.06 + (HH - 0.03) * u, lerp(hF, hT, u), zA, lerp(w0, w1, u), 0.2); }
    for (let k = 1; k <= 5; k++) { const a = k / 5 * Math.PI / 2, d = 0.09 * (1 - Math.cos(a)); put(hy + HH - 0.09 + 0.09 * Math.sin(a), hT - 0.03 - d * 1.2, zA - 0.12 * (k > 0) , w1 - 0.01 - d, 0.2); }
    for (const [s, y] of [[0.66, 0.035], [0.33, 0.055], [0.01, 0.06]]) { const zc = (hT + zA) / 2 - 0.1; put(hy + HH + y, lerp(zc, hT - 0.14, s), lerp(zc, zA - 0.12, s), Math.max(0.05, 1.0 * s), 0.2 * s + 0.001); }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < M; i++) { const a = j * M + i, b = j * M + (i + 1) % M, c = a + M, d = b + M; I.push(a, c, b, b, c, d); }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setIndex(I); G.computeVertexNormals(); mesh(G, MAT(W, 0.32, 0, { side: T.DoubleSide }));
    // ventanas: marco gris con sus remaches y cristal ahumado
    const win = (w, h, place) => { const f = slab(w, h, 0.016, 0.07), v = slab(w - 0.09, h - 0.09, 0.012, 0.045); f.translate(0, 0, 0.004); v.translate(0, 0, 0.018); place(f); place(v); Bw.push([f, 0xaeb4b6]); Gl.push([v, 0x070c14]); for (let i = 0; i < 14; i++) { const u = i / 14 * 4, a = w / 2 - 0.024, b = h / 2 - 0.024, e = u % 1 * 2 - 1, p = u < 1 ? [e * a * 0.8, -b] : u < 2 ? [a, e * b * 0.7] : u < 3 ? [-e * a * 0.8, b] : [-a, -e * b * 0.7], d = new T.CylinderGeometry(0.007, 0.007, 0.006, 6); d.rotateX(Math.PI / 2); d.translate(p[0], p[1], 0.032); place(d); Bw.push([d, 0x6e7578]); } };
    const af = Math.atan2(hF - hT, HH), as = Math.atan2(w0 - w1, HH), yw = 0.52; for (const x of [-0.72, 0, 0.72]) win(0.6, 0.4, G2 => { G2.rotateX(-af); G2.translate(x, hy + yw, lerp(hF, hT, yw / HH) + 0.005); });
    for (const e of [1, -1]) for (const [z, w] of [[-2.02, 0.46], [-2.68, 0.52], [-3.36, 0.52]]) win(w, 0.42, G2 => { G2.rotateX(-as); G2.rotateY(e * Math.PI / 2); G2.translate(e * (lerp(w0, w1, yw / HH) + 0.002), hy + yw, z); });
    // el techo: tambucho corredero con sus raíles, escotilla ahumada, setas de ventilación, pasamanos, pasarela plegada y cabo
    const ry = hy + HH + 0.04, hatch = (x, y, z, w, d, open) => { Bw.push([bx(w + 0.16, 0.05, d + 0.16), W, [x, y + 0.02, z]], [bx(w + 0.03, 0.06, d + 0.03), 0xe3e6e6, [x, y + 0.065, z]]); const v = slab(w - 0.03, d - 0.03, 0.012, 0.05); v.rotateX(-Math.PI / 2); v.translate(x, y + 0.095, z); Gl.push([v, 0x080d16]); for (const e of [-1, 1]) Ix.push([bx(0.05, 0.02, 0.04), INX, [x + e * w * 0.28, y + 0.1, z + d / 2 + 0.01]]); };
    Bw.push([bx(0.78, 0.1, 0.95), W, [-0.1, ry + 0.07, -3.35]], [bx(0.72, 0.03, 0.88), 0xfafbfa, [-0.1, ry + 0.135, -3.35]]); for (const x of [-0.56, 0.36]) Bw.push([bx(0.035, 0.035, 1.7), 0x23282d, [x, ry + 0.03, -3.0]]); hatch(-0.1, ry, -2.35, 0.55, 0.5);
    for (const e of [1, -1]) { Ix.push([cy(0.12, 0.035, 20), INX, [e * 0.78, ry + 0.005, -2.02]], [new T.SphereGeometry(0.095, 18, 8, 0, TAU, 0, Math.PI / 2), INX, [e * 0.78, ry + 0.04, -2.02], [0, 0, 0], [1, 0.5, 1]]); const x = e * 0.98, y = ry + 0.075; Ix.push([tube([[x, y - 0.1, -2.05], [x, y, -2.15], [x, y, -3.0], [x, y, -3.85], [x, y - 0.1, -3.95]]), INX]); for (const z of [-2.7, -3.3]) Ix.push([cy(0.012, 0.09, 6), INX, [x, y - 0.045, z]]); }
    for (const q of [0.58, 0.82]) Bw.push([bx(0.04, 0.05, 1.15), 0x9aa0a2, [q, ry + 0.05, -2.95]]); for (let i = 0; i < 5; i++) Bw.push([bx(0.26, 0.03, 0.1), 0xb39b7c, [0.7, ry + 0.06, -2.5 - i * 0.22]]); for (let i = 0; i < 5; i++) Bw.push([new T.TorusGeometry(0.13 + i * 0.008, 0.013, 6, 20), 0xd9d2bd, [0.72, ry + 0.09 + i * 0.012, -3.68], [Math.PI / 2 + i * 0.06, i * 0.08, 0]]);
    // el mamparo de popa: cuatro relojes, el cuadro de instrumentos con marco de madera (babor) y las puertas barnizadas
    const zb = zA - 0.005; for (let i = 0; i < 4; i++) { Bw.push([cy(0.068, 0.02, 20), 0x20262b, [0.3 + i * 0.185, hy + 0.76, zb], [Math.PI / 2, 0, 0]]); Gl.push([cy(0.056, 0.006, 20), 0x1d4a55, [0.3 + i * 0.185, hy + 0.76, zb - 0.013], [Math.PI / 2, 0, 0]]); Bw.push([bx(0.006, 0.05, 0.004), 0xf5f5f5, [0.3 + i * 0.185, hy + 0.775, zb - 0.018], [0, 0, i * 0.9]]); }
    Wd.push([bx(0.6, 0.46, 0.04), CAO, [0.6, hy + 0.38, zb]]); Bw.push([bx(0.5, 0.36, 0.02), 0xe9edec, [0.6, hy + 0.38, zb - 0.018]]); for (const [x, y, r] of [[0, 0, 0.075], [-0.16, 0.1, 0.035], [0, 0.13, 0.03], [0.16, 0.1, 0.035], [-0.17, -0.02, 0.03], [0.17, -0.02, 0.03], [-0.12, -0.13, 0.025], [0.1, -0.13, 0.025]]) { Bw.push([cy(r, 0.012, 16), 0x5b6367, [0.6 + x, hy + 0.38 + y, zb - 0.03], [Math.PI / 2, 0, 0]], [cy(r * 0.78, 0.008, 16), 0xf4f6f4, [0.6 + x, hy + 0.38 + y, zb - 0.036], [Math.PI / 2, 0, 0]]); }
    for (const [x, w] of [[-0.34, 0.36], [-0.72, 0.36]]) { Wd.push([bx(w, 1.24, 0.05), VAR, [x, hy + 0.2, zb]]); for (const [y, h] of [[0.6, 0.26], [0.24, 0.3], [-0.16, 0.34]]) { Wd.push([bx(w - 0.1, h, 0.02), 0x572811, [x, hy + y, zb - 0.026]]); for (let k = 0; k < 5; k++) Wd.push([bx(w - 0.12, h / 7, 0.02), 0x8d4a22, [x, hy + y - h / 2 + (k + 0.7) * h / 5.4, zb - 0.036], [0.5, 0, 0]]); } } Wd.push([bx(0.84, 0.05, 0.09), CAO, [-0.53, hy + 0.845, zb]], [bx(0.05, 1.24, 0.08), CAO, [-0.94, hy + 0.2, zb]], [bx(0.05, 1.24, 0.08), CAO, [-0.12, hy + 0.2, zb]]); Bw.push([bx(2.4, 0.5, 0.04), W, [0, hy - 0.2, zA + 0.03]]);
    // ---- la proa: colchoneta con su cabezal, mesita de teca, escotillas, tomas y cornamusas
    const dk = z => deck(z), cu = new T.ExtrudeGeometry(rr(1.02, 1.72, 0.07), { depth: 0.1, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 4 }); cu.rotateX(-Math.PI / 2); cu.translate(0, dk(0) + 0.03, -0.08); Bw.push([cu, 0xf7f8f7]); const cb = new T.CapsuleGeometry(0.13, 0.76, 8, 18); cb.rotateZ(Math.PI / 2); cb.scale(1, 0.85, 1.15); cb.translate(0, dk(0.6) + 0.23, 0.6); Bw.push([cb, 0xf7f8f7]);
    { const x = -0.88, z = 0.05, y = dk(z) + 0.24; for (const e of [-1, 1]) { Wd.push([bx(0.035, 0.06, 0.78), 0xa8683a, [x + e * 0.25, y, z]], [bx(0.5, 0.06, 0.035), 0xa8683a, [x, y, z + e * 0.39]]); for (const f of [-1, 1]) Wd.push([bx(0.03, 0.27, 0.035), 0x9a5d32, [x + e * 0.2, y - 0.12, z + f * 0.3], [f * 0.25, 0, 0]]); } for (let i = 0; i < 9; i++) Wd.push([bx(0.47, 0.018, 0.06), 0xb87643, [x, y + 0.012, z - 0.33 + i * 0.082]]); }
    hatch(0.86, dk(1.15), 1.15, 0.6, 0.6); hatch(-0.86, dk(1.2), 1.2, 0.5, 0.5); hatch(0, dk(3.05), 3.05, 0.62, 0.62); hatch(0.86, dk(-0.55), -0.55, 0.42, 0.3); hatch(-0.86, dk(-0.62), -0.62, 0.42, 0.3);
    for (const e of [1, -1]) { for (const z of [-0.7, 2.3]) { Bw.push([bx(0.05, 0.035, 0.3), 0x3a4046, [e * 1.5, dk(z) + 0.03, z]]); for (const k of [-0.09, 0, 0.09]) Ix.push([cy(0.017, 0.045, 8), INX, [e * 1.5, dk(z) + 0.035, z + k]]); } const t = []; for (let z = -4.6; z <= 3.4; z += 0.5) t.push([e * (side(z) - 0.17), deck(z) + 0.028, z]); Ix.push([tube(t, 0.014, 40), 0x8f979b]);   // el raíl del génova
      for (const z of [4.6, -6.25]) { const x = e * (side(z) - 0.14), y = deck(z) + 0.06; Ix.push([bx(0.035, 0.035, 0.26), INX, [x, y + 0.02, z]], [cy(0.016, 0.06, 6), INX, [x, y, z + 0.05]], [cy(0.016, 0.06, 6), INX, [x, y, z - 0.05]]); } }
    // el molinete blanco, la plataforma, el rodillo y el ancla
    const pz = 5.05, py = dk(pz); Bw.push([bx(0.8, 0.03, 0.85), W, [0, py + 0.02, pz]], [bx(0.3, 0.26, 0.32), W, [0, py + 0.15, pz]], [cy(0.1, 0.16, 18), W, [0.23, py + 0.22, pz], [0, 0, Math.PI / 2]], [cy(0.075, 0.2, 18, 0.1), 0xdfe3e4, [-0.25, py + 0.22, pz], [0, 0, Math.PI / 2]], [cy(0.07, 0.12, 12), W, [0, py + 0.32, pz]]); for (let i = 0; i < 16; i++) Ix.push([new T.TorusGeometry(0.03, 0.009, 5, 8), 0x8d9599, [0.23, py + 0.09 + i * 0.006, pz + 0.12 + i * 0.1], [i % 2 ? Math.PI / 2 : 0, 0, 0]]);
    const by = sheer(1); Wd.push([bx(0.52, 0.06, 1.05), CAO, [0, by + 0.0, 6.75]], [bx(0.36, 0.02, 0.95), TK, [0, by + 0.04, 6.75]]); Ix.push([bx(0.02, 0.14, 0.3), INX, [0.19, by + 0.03, 7.2]], [bx(0.02, 0.14, 0.3), INX, [0.27, by + 0.03, 7.2]], [cy(0.04, 0.08, 12), 0x33383c, [0.23, by + 0.02, 7.28], [0, 0, Math.PI / 2]], [cy(0.026, 1.15, 10), INX, [0.23, by - 0.28, 6.98], [0.75, 0, 0]], [new T.ConeGeometry(0.17, 0.46, 4), 0x6f777b, [0.23, by - 0.62, 6.72], [2.6, 0.78, 0], [1, 1, 0.45]]);
    // ---- la bañera: brazolas blancas con la tapa de teca, bancos, enjaretado, bitácora y los cuatro winches de tapa azul
    for (const e of [1, -1]) { Bw.push([bx(0.05, 0.62, CZ - CA), W, [e * (CX - 0.02), DC - 0.1, (CZ + CA) / 2]], [bx(0.3, 0.42, 2.5), W, [e * (CX + 0.13), DC + 0.17, -4.82]], [bx(0.66, 0.36, CZ - CA), W, [e * 0.86, SOLE + 0.18, (CZ + CA) / 2]]); Wd.push([bx(0.34, 0.035, 2.56), TK, [e * (CX + 0.13), DC + 0.395, -4.82]], [bx(0.62, 0.03, CZ - CA - 0.06), TK, [e * 0.85, SOLE + 0.375, (CZ + CA) / 2]], [bx(0.02, 0.14, 0.16), 0x9c8a62, [e * (CX + 0.29), DC + 0.2, -3.9]]);
      for (const z of [-4.15, -5.05]) { const x = e * (CX + 0.13), y = DC + 0.41; Ix.push([cy(0.115, 0.05, 22), INX, [x, y + 0.025, z]], [cy(0.085, 0.1, 22, 0.07), INX, [x, y + 0.1, z]]); Bw.push([cy(0.08, 0.035, 22), 0x2368a6, [x, y + 0.165, z]], [cy(0.05, 0.012, 14), 0x15191c, [x, y + 0.188, z]]); } }
    Wd.push([bx(1.1, 0.03, CZ - CA), 0x6f4a30, [0, SOLE, (CZ + CA) / 2]]); Bw.push([bx(2.4, 0.5, 0.05), W, [0, DC - 0.22, CA]]); for (let i = 0; i < 10; i++) Wd.push([bx(1.0, 0.012, 0.03), 0x35220f, [0, SOLE + 0.02, CA + 0.2 + i * 0.2]]);
    Bw.push([cy(0.13, 0.7, 18, 0.1), W, [0, SOLE + 0.35, -5.0]], [cy(0.12, 0.16, 18, 0.13), W, [0, SOLE + 0.78, -5.0]], [cy(0.1, 0.09, 18, 0.075), 0xc8a24a, [0, SOLE + 0.9, -5.0]]); Gl.push([new T.SphereGeometry(0.085, 16, 8, 0, TAU, 0, Math.PI / 2), 0x10252c, [0, SOLE + 0.93, -5.0]]); Ix.push([tube([[0.17, SOLE, -4.86], [0.17, SOLE + 0.8, -4.86], [0.1, SOLE + 1.04, -4.88], [-0.1, SOLE + 1.04, -4.88], [-0.17, SOLE + 0.8, -4.86], [-0.17, SOLE, -4.86]], 0.014, 40), INX]);
  }
  const wheel = new T.Group(); wheel.position.set(0, SOLE + 0.82, -5.2); g.add(wheel); mesh(mergeParts([[new T.TorusGeometry(0.4, 0.016, 8, 40), INX], ...[0, 1, 2].map(i => [cy(0.009, 0.8, 6), INX, [0, 0, 0], [0, 0, i * Math.PI / 3]]), [cy(0.05, 0.05, 14), INX, [0, 0, 0], [Math.PI / 2, 0, 0]]]), inx, wheel, false);
  {   // ---- cinta de caoba, candeleros, guardamancebos, púlpitos de proa, de popa y del palo, ojos de buey y salvavidas
    for (const e of [1, -1]) {
      const c = new T.CatmullRomCurve3(Array.from({ length: 29 }, (_, i) => { const t = i / 28, q = hp(t, sheer(t)); return V3((q[0] + 0.012) * e, q[1] + 0.0, q[2]); })), m = new T.TubeGeometry(c, 90, 0.058, 8); Wd.push([m, CAO]);
      let a = null; for (const z of [-4.1, -2.6, -1.1, 0.4, 1.9, 3.3, 4.5]) { const x = e * (side(z) - 0.08), y = deck(z); Ix.push([cy(0.016, 0.72, 8), INX, [x, y + 0.36, z]], [cy(0.03, 0.06, 8), INX, [x, y + 0.03, z]]); const b = [x, y, z]; if (a) for (const k of [0.36, 0.7]) seg([a[0], a[1] + k, a[2]], [b[0], b[1] + k, b[2]]); a = b; }
      const p = (z, k) => [e * (side(z) - 0.08), deck(z) + k, z], yb = sheer(1);
      Ix.push([tube([p(4.5, 0), p(4.62, 0.45), p(4.95, 0.78), [e * 0.68, yb + 0.76, 5.9], [e * 0.36, yb + 0.78, 6.8], [e * 0.2, yb + 0.79, 7.2], [0, yb + 0.79, 7.28]], 0.018, 50), INX], [tube([p(4.72, 0.4), [e * 0.66, yb + 0.38, 5.9], [e * 0.34, yb + 0.4, 6.75], [0, yb + 0.4, 7.12]], 0.013), INX]); for (const [z, x] of [[5.5, 0.92], [6.35, 0.5], [7.05, 0.27]]) Ix.push([cy(0.015, 0.78, 8), INX, [e * x, yb + 0.39, z], [0, 0, 0]]);
      const s0 = [e * (side(-4.1) - 0.08), deck(-4.1), -4.1], q = (z, k) => [e * (side(z) - 0.1), deck(z) + k, z]; for (const k of [0.36, 0.7]) seg([s0[0], s0[1] + k, s0[2]], q(-4.75, k)); Ix.push([tube([q(-4.7, 0), q(-4.78, 0.45), q(-5.0, 0.7), q(-5.7, 0.72), q(-6.45, 0.72), [e * 0.95, deck(-6.6) + 0.72, -6.66], [0, deck(-6.6) + 0.72, -6.68]], 0.018, 50), INX], [tube([q(-4.8, 0.36), q(-5.7, 0.36), q(-6.45, 0.36), [e * 0.95, deck(-6.6) + 0.36, -6.62], [0, deck(-6.6) + 0.36, -6.64]], 0.013), INX]); for (const z of [-5.6, -6.4]) { const u = q(z, 0.36); Ix.push([cy(0.015, 0.72, 8), INX, u]); }
      { const x = e * 0.62, y = deck(1.4); Ix.push([tube([[x, y, 1.72], [x, y + 0.7, 1.68], [x, y + 0.9, 1.5], [x, y + 0.9, 1.28], [x, y + 0.7, 1.1], [x, y, 1.05]], 0.017, 40, 0.3), INX], [tube([[x, y + 0.88, 1.38], [x + e * 0.12, y + 0.5, 1.4], [x + e * 0.3, y, 1.42]], 0.015, 10), INX]); }   // los arcos del palo
      for (const z of [2.0, -1.0]) { const q2 = hp(tz(z), sheer(tz(z)) - 0.42), f = slab(0.52, 0.24, 0.02, 0.06), v = slab(0.44, 0.17, 0.014, 0.04), n = Math.atan2(side(z + 0.3) - side(z - 0.3), 0.6); for (const [G2, d] of [[f, 0], [v, 0.014]]) { G2.rotateY(e * (Math.PI / 2 - 0)); G2.rotateY(-e * n * -1); G2.translate(e * (q2[0] + d - 0.004), q2[1], q2[2]); } Bw.push([f, 0x0b0d10]); Gl.push([v, 0x0a1420]); }
    }
    const r = new T.Group(); r.position.set(-side(-3.4) + 0.03, deck(-3.4) + 0.46, -3.4); r.rotation.y = Math.PI / 2; g.add(r); mesh(new T.TorusGeometry(0.28, 0.07, 12, 28), MAT(0xd9551f, 0.65), r); for (let i = 0; i < 4; i++) { const m = mesh(new T.TorusGeometry(0.28, 0.074, 12, 5, 0.22), MAT(0xf2efe8, 0.6), r, false); m.rotation.z = i * Math.PI / 2 + 0.6; }
  }
  // ---- los palos blancos, sus crucetas y los cables de acero; al pie, los cabos adujados y la bolsa roja
  const M1 = { z: 1.32, y0: deck(1.32), top: 17.2 }, M2 = { z: -4.12, y0: SOLE, top: 11.9 };
  {
    const P = []; for (const [m, r, k] of [[M1, 0.115, 1], [M2, 0.085, 0.72]]) { const l = m.top - m.y0; P.push([cy(r, l, 18, r * 0.72), 0xe8e6de, [0, m.y0 + l / 2, m.z], [0, 0, 0], [0.86, 1, 1.12]], [cy(r * 1.7, 0.05, 18), 0xd8d8d2, [0, m.y0 + 0.03, m.z]]); for (const u of k === 1 ? [0.4, 0.7] : [0.55]) P.push([bx(2.0 * k * (u > 0.5 && k === 1 ? 0.75 : 1), 0.04, 0.1), 0xe8e6de, [0, m.y0 + l * u, m.z]]); P.push([cy(0.006, 0.8, 5), 0x22282c, [0.05, m.top + 0.4, m.z]], [cy(0.05, 0.08, 10), 0xe8e6de, [0, m.top + 0.03, m.z]]); for (const e of [1, -1]) P.push([bx(0.03, 0.2, 0.05), NAVY, [e * r * 0.95, m.y0 + 1.05, m.z]]); }
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, c = [0xd8cba6, 0xe6e2d2, 0xc9d3c4][i % 3]; P.push([new T.TorusGeometry(0.12, 0.028, 6, 16), c, [Math.cos(a) * 0.17, M1.y0 + 0.14 + (i % 3) * 0.05, M1.z + Math.sin(a) * 0.18], [0.3, a, 0.2], [0.8, 1.3, 1]], [cy(0.012, 1.7, 5), c, [Math.cos(a) * 0.135, M1.y0 + 0.95, M1.z + Math.sin(a) * 0.15]]); }
    P.push([new T.CapsuleGeometry(0.11, 0.3, 5, 12), 0xb3202c, [-0.3, M1.y0 + 0.85, M1.z - 0.05]]); mesh(mergeParts(P), MAT(0xffffff, 0.35, 0.1, { vertexColors: true }));
    const top1 = [0, M1.top - 0.15, M1.z], top2 = [0, M2.top - 0.12, M2.z], yb = sheer(1); seg(top1, [0, yb + 0.05, 7.1]); seg([0, 12.2, M1.z], [0, deck(5.6), 5.6]); seg(top1, top2); for (const e of [1, -1]) {
      const y1 = lerp(M1.y0, M1.top, 0.4), y2 = lerp(M1.y0, M1.top, 0.7), y3 = lerp(M2.y0, M2.top, 0.55), c = z => [e * (side(z) - 0.06), deck(z), z]; seg(top1, [e * 0.75, y2, M1.z]); seg([e * 0.75, y2, M1.z], [e, y1, M1.z]); seg([e, y1, M1.z], c(1.32)); for (const z of [1.75, 0.9]) seg(c(z), [0, y1, M1.z]);
      seg(top2, [e * 0.72, y3, M2.z]); seg([e * 0.72, y3, M2.z], c(-4.15)); for (const z of [-3.75, -4.55]) seg(c(z), [0, y3, M2.z]); seg(top2, [e * 1.1, deck(-6.6), -6.55]);
      for (const z of [1.32, 1.75, 0.9, -4.15, -3.75, -4.55]) { const p = c(z); Ix.push([cy(0.017, 0.34, 8), INX, [p[0], p[1] + 0.2, p[2]]]); }   // los tensores
    }
    const L = new T.BufferGeometry(); L.setAttribute('position', new T.Float32BufferAttribute(line, 3)); g.add(new T.LineSegments(L, new T.LineBasicMaterial({ color: 0x7d868b, transparent: true, opacity: 0.85 })));
    mesh(mergeParts(Bw), MAT(0xffffff, 0.38, 0, { vertexColors: true })); mesh(mergeParts(Gl), MAT(0xffffff, 0.05, 0.25, { vertexColors: true, envMapIntensity: 1.5 }), g, false); mesh(mergeParts(Wd), MAT(0xffffff, 0.42, 0, { vertexColors: true })); mesh(mergeParts(Ix), MAT(0xffffff, 0.18, 0.92, { vertexColors: true, envMapIntensity: 1.3 }));
  }
  // ---- las velas: lona cruda con sus costuras y los rizos; cada una gira en su palo o en su estay
  const canvas = canvasTex(256, 512, (c, w, h) => { c.fillStyle = '#efebdd'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(120,110,90,.35)'; c.lineWidth = 1.5; for (let y = 24; y < h; y += 34) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y - 14); c.stroke(); } c.strokeStyle = 'rgba(90,80,62,.8)'; c.lineWidth = 5; for (const y of [h * 0.84, h * 0.7]) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); for (let x = 20; x < w; x += 42) { c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 4, y + 26); c.stroke(); c.lineWidth = 5; } } });
  const sailM = MAT(0xffffff, 0.85, 0, { map: canvas, side: T.DoubleSide, emissive: 0x8a8676, emissiveIntensity: 0.22 });
  const sail = (tack, head, clew, boom) => {
    const O = V3(...tack), Y = V3(...head).sub(O), len = Y.length(); Y.normalize(); const c = V3(...clew).sub(O), cyy = c.dot(Y), X = c.clone().addScaledVector(Y, -cyy), cx = X.length(); X.normalize(); const Z = V3().crossVectors(X, Y), hold = new T.Group(), rot = new T.Group();
    hold.position.copy(O); hold.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(X, Y, Z)); g.add(hold); hold.add(rot); const P = [], U = [], I = [], n = 10, m = 16;
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const v = j / m, u = i / n, ro = boom ? 0.09 * cx * Math.sin(Math.PI * v) : -0.05 * cx * Math.sin(Math.PI * v), lx = cx * (1 - v) + ro + (boom ? 0.12 * v : 0.02), ly = lerp(cyy, len, v), ch = lx; P.push(lx * u, lerp(v * len, ly, u), 0.13 * ch * Math.sin(Math.PI * Math.pow(u, 0.75)) * (boom ? smo(0, 0.12, v) * 0.9 + 0.1 : 1)); U.push(u, v); }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, d = a + n + 1; I.push(a, b, d, b, d + 1, d); }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); G.setIndex(I); G.computeVertexNormals(); const s = mesh(G, sailM, rot); let roll;
    if (boom) {   // la botavara blanca y la funda azul marino: gorda junto al palo, con sus bolsas, y afinando hacia popa
      mesh(mergeParts([[cy(0.065, cx + 0.3, 12), 0xe8e6de, [cx / 2 + 0.08, -0.1, 0], [0, 0, Math.PI / 2]], [bx(0.1, 0.16, 0.06), 0x15191c, [cx + 0.24, -0.1, 0]]]), MAT(0xffffff, 0.35, 0.1, { vertexColors: true }), rot);
      const F = new T.CylinderGeometry(0.12, 0.27, cx * 0.9, 18, 14, false), Q = F.attributes.position; for (let i = 0; i < Q.count; i++) { const u = Q.getY(i) / (cx * 0.9) + 0.5, w = 1 + 0.1 * Math.sin(u * 23) + 0.06 * Math.sin(u * 41 + Q.getX(i) * 9); Q.setX(i, Q.getX(i) * w * 0.8); Q.setZ(i, Q.getZ(i) * w + 0.05 * Math.sin(u * 9) - 0.16 * (1 - u)); }
      F.rotateZ(-Math.PI / 2); F.rotateX(Math.PI / 2); const V = new T.CylinderGeometry(0.15, 0.27, 1.25, 18, 6); V.translate(0.05, 0.42, 0); const VB = new T.CylinderGeometry(0.27, 0.2, 0.5, 18, 3); VB.translate(0.05, -0.36, 0); F.translate(cx * 0.45 + 0.05, 0.0, 0); for (const G3 of [F, V, VB]) G3.computeVertexNormals(); roll = mesh(mergeParts([[F, 0x14264a], [V, 0x14264a], [VB, 0x14264a]]), MAT(0xffffff, 0.9, 0, { vertexColors: true }), rot);
    }
    else { roll = mesh(cy(0.026, len * 0.93, 8, 0.03), MAT(0xd9dcd8, 0.85), rot); roll.position.y = len * 0.48; }
    return { s, rot, roll, boom, a: 0, sd: 1 };
  };
  const BY = deck(0) + 1.95, BY2 = DC + 2.0;
  const SA = [sail([0, BY, M1.z - 0.14], [0, 16.8, M1.z - 0.12], [0, BY + 0.16, -2.95], 1), sail([0, BY2, M2.z - 0.1], [0, 11.5, M2.z - 0.1], [0, BY2 + 0.1, -7.2], 1), sail([0, sheer(1) + 0.35, 7.0], [0, 16.5, 1.68], [0, 3.6, 2.1], 0), sail([0, deck(5.5) + 0.35, 5.45], [0, 11.8, 1.68], [0, 3.1, 2.2], 0)];
  // defensas y amarras, solo en puerto
  const fen = new T.Group(); g.add(fen); for (const e of [1, -1]) for (const z of [-3.2, -0.4, 2.6]) { const x = e * (side(z) + 0.13), y = 0.62; mesh(mergeParts([[new T.CapsuleGeometry(0.13, 0.42, 6, 14), 0xeceae2, [x, y, z]], [cy(0.12, 0.13, 14, 0.06), 0x14264a, [x, y + 0.33, z]], [cy(0.06, 0.1, 14, 0.12), 0x14264a, [x, y - 0.32, z]], [cy(0.009, deck(z) + 0.3 - y, 5), 0x1b2740, [x - e * 0.08, (deck(z) + 0.35 + y + 0.36) / 2, z], [0, 0, e * 0.12]]]), MAT(0xffffff, 0.6, 0, { vertexColors: true }), fen); }
  const ropes = (() => { const L = new T.BufferGeometry(), P = []; const c = Math.cos(H0), s = Math.sin(H0), w = (x, y, z) => [BERTH[0] + c * x + s * z, y, BERTH[1] - s * x + c * z], d = x => [DOCK[0] + c * x, MAR.H + 0.05, DOCK[1] - s * x]; for (const [a, z, y, b] of [[1.0, 4.6, 1.55, 2.6], [-1.0, 4.6, 1.55, -2.6]]) { const A = w(a, y, z), B = d(b); for (let i = 0; i < 8; i++) for (const k of [i, i + 1]) { const u = k / 8; P.push(lerp(A[0], B[0], u), lerp(A[1], B[1], u) - 0.25 * Math.sin(Math.PI * u), lerp(A[2], B[2], u)); } } L.setAttribute('position', new T.Float32BufferAttribute(P, 3)); const m = new T.LineSegments(L, new T.LineBasicMaterial({ color: 0xe8e2cf })); m.visible = false; scene.add(m); return m; })();
  // la estela: una cinta de espuma que sigue el agua por detrás
  const NW = 26, foam = (() => { const G = new T.BufferGeometry(), U = [], I = []; for (let i = 0; i < NW; i++) { U.push(0, i / (NW - 1), 1, i / (NW - 1)); if (i < NW - 1) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } G.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(NW * 6), 3)); G.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); G.setIndex(I);
    const tx = canvasTex(128, 512, (c, w, h) => { c.clearRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = Math.random(), x = Math.random() < 0.55 ? w * (0.5 + (Math.random() - 0.5) * 0.35) : w * (Math.random() < 0.5 ? 0.12 + Math.random() * 0.12 : 0.76 + Math.random() * 0.12); c.fillStyle = `rgba(255,255,255,${(0.5 * (1 - v)).toFixed(2)})`; c.beginPath(); c.arc(x, (1 - v) * h, 1 + Math.random() * 5, 0, 7); c.fill(); } });
    const m = new T.Mesh(G, new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, opacity: 0.7, side: T.DoubleSide })); m.frustumCulled = false; m.renderOrder = 2; scene.add(m); return m; })(), HIS = [];

  // =====================================================================================
  //  LA RUTA, con la hora
  // =====================================================================================
  const ad = k => [BERTH[0] + N[0] * k, BERTH[1] + N[1] * k];
  const LEG = [[-1, [BERTH, ad(10), ad(28), [-582, -128], [-575, -145], [-560, -154], [-546, -156]]], [1, [[-546, -156], [-572, -157], [-588, -167], [-592, -185], [-589, -203], [-568, -214], [-470, -221], [-380, -218], [-325, -232], [-318, -275], [-370, -325], [-600, -335], [-900, -235], [-1300, -190], [-1700, -150], [-1840, -170], [-1850, -225], [-1700, -255], [-1000, -300], [-500, -390], [-150, -365], [150, -210], [500, -105], [900, -20], [1090, -15], [1150, -60], [1090, -110], [800, -125], [400, -140], [0, -180], [-220, -218], [-330, -222], [-470, -217], [-568, -210], [-589, -198], [-592, -180], [-589, -160], [-584, -130], ad(28), ad(10), BERTH]]];
  const RT = [], MOOR = 100; let TT = 0;
  {
    for (const [d, P] of LEG) {   // cada metro, un punto (curva que pasa por todos)
      const A = [], f = (u, v) => Math.sqrt(Math.hypot(u[0] - v[0], u[1] - v[1])) || 1e-3; for (let i = 0; i < P.length - 1; i++) { const b = P[i], c = P[i + 1], a = P[i - 1] || [2 * b[0] - c[0], 2 * b[1] - c[1]], e = P[i + 2] || [2 * c[0] - b[0], 2 * c[1] - b[1]], t0 = 0, t1 = f(a, b), t2 = t1 + f(b, c), t3 = t2 + f(c, e), n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]));
        for (let k = 0; k < n; k++) { const t = t1 + (t2 - t1) * k / n, L = (p, q, x, y) => [(p[0] * (y - t) + q[0] * (t - x)) / (y - x), (p[1] * (y - t) + q[1] * (t - x)) / (y - x)], A1 = L(a, b, t0, t1), A2 = L(b, c, t1, t2), A3 = L(c, e, t2, t3); A.push(L(L(A1, A2, t0, t2), L(A2, A3, t1, t3), t1, t2)); } }
      A.push(P[P.length - 1]); const V = A.map(p => p[0] < -385 && p[0] > -640 && p[1] > -262 ? d < 0 ? 1.1 : 2.4 : 4.8); V[0] = V[A.length - 1] = 0.12; const D = A.map((p, i) => i ? Math.hypot(p[0] - A[i - 1][0], p[1] - A[i - 1][1]) : 0);
      for (let i = 1; i < A.length; i++) V[i] = Math.min(V[i], Math.sqrt(V[i - 1] ** 2 + 0.2 * D[i])); for (let i = A.length - 2; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[i + 1] ** 2 + 0.16 * D[i + 1]));
      A.forEach((p, i) => { if (i) TT += D[i] / ((V[i] + V[i - 1]) / 2); const a = A[Math.max(0, i - 2)], b = A[Math.min(A.length - 1, i + 2)]; RT.push([TT, p[0], p[1], Math.atan2(b[0] - a[0], b[1] - a[1]) + (d < 0 ? Math.PI : 0), V[i] * d]); });
      if (d < 0) TT += 3;
    }
  }
  const PER = TT + MOOR, sea = RT.filter(q => q[4] > 4), tUp = sea[0][0], tDn = sea[sea.length - 1][0];
  // cuando la ruta va de cara al viento, da bordos: se aparta a un lado y a otro lo que quepa hasta la orilla
  let CLR = null; const LT = 330, clr = i => {
    if (!CLR) { const S1 = 12, free = (x, z) => marAt(x, z) === 0 && groundH(x, z) < -2.4, A = RT.map((q, k) => { if (k % S1) return 0; if (q[4] < 4) return 0; let c = 74; for (const e of [1, -1]) for (let d = 14; d <= 84; d += 10) if (!free(q[1] + Math.cos(q[3]) * e * d, q[2] - Math.sin(q[3]) * e * d)) { c = Math.min(c, Math.max(0, d - 20)); break; } return c; }).filter((v, k) => k % S1 === 0), W = 9, M = A.map((v, k) => Math.min(...A.slice(Math.max(0, k - W), k + W + 1))); CLR = M.map((v, k) => { let a = 0, n = 0; for (let j = Math.max(0, k - W); j <= Math.min(M.length - 1, k + W); j++) { a += M[j]; n++; } return a / n; }); CLR.S = S1; }
    const u = i / CLR.S, a = Math.min(CLR.length - 1, Math.floor(u)), b = Math.min(CLR.length - 1, a + 1); return lerp(CLR[a], CLR[b], u - a);
  };
  // cuánto da bordos en cada sitio (de 0 a 1, cada BG puntos). Entra y sale poco a poco: si no, al empezar a darlos se iba de lado volando
  const BG = 13, BN = 24, BQ = new Map(), BF = { x: 9, z: 9 };
  function crudo(g) {
    const a = clamp(g * BG, 0, RT.length - 1), f = WIND.F; if (RT[a][4] <= 4) return 0; let k = 0;
    for (let j = -5; j <= 5; j++) { const h = RT[clamp(a + j * 26, 0, RT.length - 1)][3]; k += (1 - smooth(36, 56, Math.acos(clamp(Math.sin(h) * f.x + Math.cos(h) * f.z, -1, 1)) / DEG)) * (6 - Math.abs(j)) / 36; }
    return k * Math.max(0, 1 - Math.abs(angDiff(RT[Math.max(0, a - 90)][3], RT[Math.min(RT.length - 1, a + 90)][3])) / 0.8);
  }
  function bordo(g) {
    if (Math.abs(WIND.F.x - BF.x) + Math.abs(WIND.F.z - BF.z) > 1e-4) { BQ.clear(); BF.x = WIND.F.x; BF.z = WIND.F.z; }
    let k = 1; for (let j = -BN; j <= BN; j++) { let v = BQ.get(g + j); if (v === undefined) BQ.set(g + j, v = crudo(g + j)); k = Math.min(k, v + Math.abs(j) / BN); } return k;
  }
  function at(t, o) {   // el punto de la ruta que toca en ese segundo, con sus bordos
    t = clamp(t, 0, TT); let a = 0, b = RT.length - 1; while (b - a > 1) { const m = (a + b) >> 1; RT[m][0] <= t ? a = m : b = m; } const p = RT[a], q = RT[b], u = clamp((t - p[0]) / Math.max(1e-3, q[0] - p[0]), 0, 1), h = p[3] + angDiff(p[3], q[3]) * u; o.i = a; o.x = lerp(p[1], q[1], u); o.z = lerp(p[2], q[2], u); o.h = h; o.v = lerp(p[4], q[4], u); o.d = 0;
    if (p[4] > 4) { const w = (a + u) / BG, n = Math.floor(w), k = lerp(bordo(n), bordo(n + 1), w - n); if (k > 0.001) { o.d = k * clr(a + u) * Math.asin(0.97 * Math.sin((a + u) / LT * TAU)) / 1.326; o.x += Math.cos(h) * o.d; o.z -= Math.sin(h) * o.d; } } return o;
  }
  const O1 = {}, O2 = {}, O3 = {};
  function lugar(tt, o) {   // tt: segundos desde que suelta amarras (antes de 0, amarrado)
    o.moor = tt <= 0; if (tt <= 0) { o.x = BERTH[0]; o.z = BERTH[1]; o.h = H0; o.v = 0; o.k = 0; o.steer = 0; return o; }
    at(tt, o); if (o.v > 4) { at(tt - 1.2, O1); at(tt + 1.2, O2); const w = smooth(4, 4.6, o.v), dx = O2.x - O1.x, dz = O2.z - O1.z; o.h += angDiff(o.h, Math.atan2(dx, dz)) * w; o.v = lerp(o.v, Math.hypot(dx, dz) / 2.4, w); }
    const n = RT[Math.min(RT.length - 1, o.i + 12)]; o.steer = o.v > 4.4 ? 0 : clamp(angDiff(o.h, n[3]) * 2, -1, 1); if (Math.abs(o.v) < 0.3) o.steer = 0; o.k = clamp(Math.min((tt - tUp) / 16, (tDn - tt) / 16), 0, 1); return o;
  }
  const reloj = () => (Date.now() / 1000) % PER - MOOR, sched = o => lugar(reloj(), o);   // dónde toca estar ahora mismo

  // =====================================================================================
  //  LLEVARLO TÚ
  // =====================================================================================
  const HULL = [[0, 7.3], [1.2, 4.6], [-1.2, 4.6], [1.95, 1.8], [-1.95, 1.8], [2, -1], [-2, -1], [1.8, -4], [-1.8, -4], [1.35, -6.6], [-1.35, -6.6]]; let self = false;
  function hits(x, z, h) { const s = Math.sin(h), c = Math.cos(h); self = true; let r = null; for (const [a, b] of HULL) { const u = x + c * a + s * b, v = z - s * a + c * b; if (__TW.shut(u, v) || pierTecho(u, v, 1) || marAt(u, v) === 0 && groundH(u, v) > -1.25) { r = [c * a + s * b, -s * a + c * b]; break; } } self = false; return r; }
  const inHull = (x, z, m = 0) => { const dx = x - S.x, dz = z - S.z; if (dx * dx + dz * dz > 170) return false; const s = Math.sin(S.h), c = Math.cos(S.h), a = c * dx - s * dz, b = s * dx + c * dz; return b > -6.8 - m && b < 7 + m && Math.abs(a) < side(clamp(b, -6.7, 6.7)) + m; };
  const enPuerto = () => S.x > -650 && S.x < -385 && S.z > -262;
  const polar = tw => smo(29, 47, tw) * (0.82 + 0.3 * smo(55, 100, tw) - 0.38 * smo(120, 180, tw));
  function step(dt) {
    if (!on.seat && ANCLA.quieto(dt)) { R.x = S.x; R.z = S.z; R.y = 0; R.h = Math.PI / 2 - S.h; R.v = Math.abs(S.v); on.look = lerp(on.look, IN.R.x, clamp(dt * 4, 0, 1)); if ((step.n = (step.n || 0) + 1) % 8 === 0) bar(); return; }
    if (on.seat) { on.look = lerp(on.look, IN.R.x || IN.L.x, clamp(dt * 4, 0, 1)); R.x = S.x; R.z = S.z; R.y = 0; R.h = Math.PI / 2 - S.h; R.v = Math.abs(S.v); if ((step.n = (step.n || 0) + 1) % 8 === 0) bar(); return; }
    const k = IN.kb, sx = clamp(IN.L.x + (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), -1, 1), gy = clamp((window.__MAN ? 0 : IN.R.y) + (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown || IN.btn.vela ? 1 : 0), -1, 1), vela = on.sails && S.k > 0.02;
    on.look = lerp(on.look, IN.R.x, clamp(dt * 4, 0, 1)); S.k = clamp(S.k + (on.sails ? 1 : -1) * dt / 7, 0, 1); const tw = twa(), gust = 1 + 0.13 * Math.sin(GAME.t * 0.31) + 0.07 * Math.sin(GAME.t * 0.83 + 2); let want, ac;
    if (vela) {   // a vela: el motor, apagado. Lo que anda depende del viento, del rumbo y de la escota
      on.vT = 0; on.sh = lerp(on.sh, Math.abs(gy) > 0.2 ? gy : 0, clamp(dt * 2.5, 0, 1)); const p = polar(tw); want = Math.min(6.4, WIND.knNow * 0.5144 * 0.68 * gust * p) * S.k * (on.sh < 0 ? Math.max(0, 1 + on.sh * 1.1) : 1 + 0.07 * on.sh); if (p < 0.02) want = -0.35 * S.k; ac = want > S.v ? 0.2 : on.sh < -0.3 ? 0.28 : 0.13;
    } else { on.sh = 0; const pl = window.__MAN ? __MAN.palanca(on.vT, 4.4, -1.4, gy) : null; on.vT = pl !== null ? pl : Math.abs(gy) > 0.2 ? on.vT < 0.05 && gy < 0 && S.v < 0.4 ? -1.4 : clamp(on.vT + gy * 1.9 * dt, 0, 4.4) : on.vT < 0 ? 0 : on.vT; want = on.vT; ac = (gy < -0.3 || want < S.v - 0.3) && S.v > 0 ? 0.6 : 0.3; }
    S.v = lerp(S.v, want, clamp(dt * ac, 0, 1)); if (Math.abs(S.v) < 0.02 && !want) S.v = 0; S.steer = lerp(S.steer, -sx, clamp(dt * 2, 0, 1));
    if (Math.hypot(S.x, S.z) > 5000 || S.z < -3900) S.steer = clamp(angDiff(S.h, Math.atan2(-S.x, -400 - S.z)) * 2, -1, 1);
    const rate = S.v / lerp(8, 17, clamp(Math.abs(S.v) / 6, 0, 1)) + (Math.abs(on.vT) > 0.4 ? 0.07 * Math.sign(on.vT) : vela && S.v < 1.2 ? 0.075 : 0), h = S.h + S.steer * rate * dt, ab = vela ? 0.3 * S.k * Math.sin(tw * DEG) : 0, x = S.x + Math.sin(h) * S.v * dt + WIND.D.x * ab * dt, z = S.z + Math.cos(h) * S.v * dt + WIND.D.z * ab * dt, c = hits(x, z, h);
    if (c) { const l = Math.hypot(...c) || 1, nx = S.x - c[0] / l * 0.1, nz = S.z - c[1] / l * 0.1; if (!hits(nx, nz, S.h)) { S.x = nx; S.z = nz; } if (Math.abs(S.v) > 0.8) { sfxThump(60, clamp(Math.abs(S.v) / 6, 0.15, 0.6), 0.35); if (Math.abs(S.v) > 2) say(groundH(S.x + c[0], S.z + c[1]) > -1.3 && !marAt(S.x + c[0], S.z + c[1]) ? '¡TOCAS FONDO!' : '¡GOLPE!', 'fall', 1.2); } S.v *= -0.25; on.vT = 0; } else { S.x = x; S.z = z; S.h = h; }
    S.moor = false; R.x = S.x; R.z = S.z; R.y = 0; R.h = Math.PI / 2 - S.h; R.v = Math.abs(S.v); if ((step.n = (step.n || 0) + 1) % 8 === 0) bar();
  }
  const twa = () => { const f = WIND.F; return Math.acos(clamp(Math.sin(S.h) * f.x + Math.cos(S.h) * f.z, -1, 1)) / DEG; };

  // ---- lo que se ve
  function show(dt, t) {
    const y = surfaceH(S.x, S.z, t) * 0.55, tw = twa(), D = WIND.D, lee = Math.sign(D.x * Math.cos(S.h) - D.z * Math.sin(S.h)) || 1, luff = Math.max(1 - smo(24, 34, tw), clamp(-on.sh * 1.4 - 0.5, 0, 1)), heel = clamp(clamp(WIND.knNow / 17, 0.45, 1.2) * 0.36 * (0.25 + 0.75 * Math.sin(tw * DEG)) * smo(22, 44, tw) * (1 - 0.55 * smo(115, 165, tw)) * (1 + 0.1 * Math.sin(t * 0.31) + 0.05 * Math.sin(t * 0.83 + 2)) * (1 + (on.sh < 0 ? 0.9 : 0.28) * on.sh), 0, 0.46) * S.k;
    S.hl = lerp(S.hl || 0, lee * heel, clamp(dt * 0.9, 0, 1)); const a = 1.9, py = surfaceH(S.x + Math.sin(S.h) * a, S.z + Math.cos(S.h) * a, t) - surfaceH(S.x - Math.sin(S.h) * a, S.z - Math.cos(S.h) * a, t);
    g.position.set(S.x, y, S.z); g.rotation.set(-clamp(py * 0.13, -0.09, 0.09) + Math.sin(t * 0.8) * 0.006, S.h, -S.hl + Math.sin(t * 0.63) * 0.012, 'YXZ'); wheel.rotation.z = S.wr = lerp(S.wr || 0, S.steer * 2.2, clamp(dt * 3, 0, 1));
    SA.forEach((s, i) => {
      s.sd = lerp(s.sd, lee, clamp(dt * 1.6, 0, 1)); const w = i === 3 ? 0.9 : 1, aa = clamp((tw - 28) * 0.55, s.boom ? 7 : 10, s.boom ? 78 : 55) * DEG * w + (luff * S.k > 0.01 ? Math.sin(t * 11 + i) * 0.07 * luff : 0); s.a = lerp(s.a, S.k > 0.05 ? -lee * aa : 0, clamp(dt * 1.4, 0, 1)); s.rot.rotation.y = s.a;
      const k = S.k, vis = k > 0.02; s.s.visible = vis; if (vis) { const cam = (Math.abs(s.sd) < 0.15 ? 0.15 * Math.sign(s.sd || 1) : s.sd) * (luff > 0.5 ? 0.4 + 0.3 * Math.sin(t * 9 + i) : 1); s.boom ? s.s.scale.set(1, k, cam) : s.s.scale.set(k, 1, cam); } s.roll.visible = k < 0.95; if (s.boom) s.roll.visible = k < 0.12;
    });
    fen.visible = ropes.visible = S.moor;
    // la estela y los bigotes de la proa
    HIS.ac = (HIS.ac || 0) + Math.abs(S.v) * dt; if (!HIS.length || Math.hypot(HIS[0][0] - S.x, HIS[0][1] - S.z) > 40) { HIS.length = 0; for (let i = 0; i < NW; i++) HIS.push([S.x - Math.sin(S.h) * i, S.z - Math.cos(S.h) * i, Math.sin(S.h), Math.cos(S.h)]); } if (HIS.ac > 1) { HIS.ac = 0; HIS.unshift([S.x, S.z, Math.sin(S.h), Math.cos(S.h)]); HIS.length = NW; }
    const f = smo(1, 5, S.v); foam.visible = f > 0.02; if (foam.visible) { foam.material.opacity = 0.75 * f; const p = foam.geometry.attributes.position; for (let i = 0; i < NW; i++) { const q = i ? HIS[i] : [S.x, S.z, Math.sin(S.h), Math.cos(S.h)], w = 1.5 + i * 0.12, bx0 = q[0] - q[2] * 5.7, bz = q[1] - q[3] * 5.7; for (const e of [0, 1]) { const u = bx0 + (e ? w : -w) * q[3], v = bz - (e ? w : -w) * q[2]; p.setXYZ(i * 2 + e, u, surfaceH(u, v, t) + 0.05, v); } } p.needsUpdate = true; }
    if (S.v > 2.4 && Math.hypot(R.x - S.x, R.z - S.z) < 120) for (const e of [1, -1]) if (Math.random() < dt * 26 * f) { const c = Math.cos(S.h), s = Math.sin(S.h), u = e * 0.4, b = 4.9; emit(S.x + c * u + s * b, 0.12, S.z - s * u + c * b, c * e * rnd(0.6, 1.6) + s * S.v * 0.5, rnd(0.5, 1.3) * f, -s * e * rnd(0.6, 1.6) + c * S.v * 0.5, rnd(0.2, 0.4), rnd(0.4, 0.8)); }
  }
  // ---- quien lo lleva, de pie a la rueda
  // los asientos de los demás: los bancos de la bañera y el borde de la caseta [x, y, z, hacia dónde mira]
  const SEAT = [null, [0.88, SOLE + 0.39, -4.45, -1.57], [-0.88, SOLE + 0.39, -4.6, 1.57], [0.88, SOLE + 0.39, -5.0, -1.57], [-0.88, SOLE + 0.39, -5.15, 1.57], [0.98, hy + HH + 0.02, -2.6, 1.57], [-0.98, hy + HH + 0.02, -2.9, -1.57]];
  // el patrón: moreno, sin camiseta, con el neopreno bajado hasta la cintura (inventado; herramientas/pj70.py)
  let PAT = null; const patLoad = () => { patLoad.go = true; loader.load('patron.glb?v=1', q => { PAT = q.scene; PAT.traverse(o => { if (o.isMesh && o.material.name === 'cejas') o.material.depthWrite = false; }); }, undefined, () => { setTimeout(() => { patLoad.go = false; }, 9000); }); };
  const voz = { x: 0, z: 0, label: null, lt: 0 }, dice = (l, seg = 2.8) => { if (Math.hypot(R.x - S.x, R.z - S.z) < 70) psSay(voz, Array.isArray(l) ? l[Math.random() * l.length | 0] : l, seg); };
  const CP = {}; let crew = []; const JS = {}; for (const k of ['hB', 'hF', 'kB', 'kF', 'fB', 'fF', 'ch', 'hd', 'sB', 'sF', 'eB', 'eF', 'aB', 'aF', 'fw', 'toeB', 'toeF']) JS[k] = V3();
  function man(L) {   // L: [[asiento, personaje], …]; el 0 lleva la rueda
    const want = new Set(), copia = n => n !== 'patron' ? __TW.copyOf(n) : PAT ? humanoDe(PAT) : null; crew = [];
    for (const [s, n] of L) { const id = s + n; if (want.has(id)) continue; if (!CP[id]) { const h = copia(n); if (!h) continue; const o = new T.Group(); o.add(h.root); if (s) { o.position.set(SEAT[s][0], SEAT[s][1], SEAT[s][2]); o.rotation.y = SEAT[s][3]; } else o.position.set(0, SOLE + 0.02, -5.76); CP[id] = { h, o, s }; } want.add(id); crew.push(CP[id]); }
    for (const id in CP) { const w = want.has(id), o = CP[id].o; if (w && o.parent !== g) g.add(o); if (!w && o.parent) g.remove(o); }
  }
  const peersOn = () => Object.values(NET.peers).filter(P => P.st && P.st.p && P.st.vl && performance.now() - P.seen < 6000), chOf = P => RIDERS[P.ch] ? P.ch : 'kai', silla = P => P.st.vl[0] === 2 ? P.st.vl[1] : P.st.vl[0] === 0 && P.st.vl[7] || 0;
  const libre = () => [1, 2, 3].find(s => !peersOn().some(q => silla(q) === s)), otroLleva = () => { const P = driver(); return !!P && P.st.vl[0] === 1; };
  function aboard() { const L = [], P = driver(), h = P && P.st.vl[0] === 1; if (on.v) L.push([on.seat, RIDER_NAME]); if (h) L.push([0, chOf(P)]); L.push([h || on.v && !on.seat ? 5 : 0, 'patron']); for (const q of peersOn()) { const s = silla(q); if (s) L.push([clamp(s, 1, 4), chOf(q)]); } return L; }
  function poseSit(h, t, i) {   // sentado, con las manos en las rodillas
    const j = JS, w = Math.sin(t * 0.8 + i) * 0.012; j.hF.set(0.1, 0.09, 0); j.hB.set(-0.1, 0.09, 0); j.kF.set(0.14, 0.12, 0.43); j.kB.set(-0.14, 0.12, 0.43); j.fF.set(0.14, -0.29, 0.48); j.fB.set(-0.14, -0.29, 0.48); j.toeF.set(0.16, -0.33, 0.64); j.toeB.set(-0.16, -0.33, 0.64);
    j.ch.set(0, 0.55 + w, 0.03); j.fw.set(0, 0, 1); j.sF.set(0.19, 0.58 + w, 0.02); j.sB.set(-0.19, 0.58 + w, 0.02); j.hd.set(0, 0.83 + w, 0.05); j.aF.set(0.15, 0.2, 0.36); j.aB.set(-0.15, 0.2, 0.36); j.eF.set(0.27, 0.32, 0.12); j.eB.set(-0.27, 0.32, 0.12); poseHuman(h, j);
  }
  function poseCrew(t) { crew.forEach((c, i) => c.s ? poseSit(c.h, t, i) : poseHelm(c.h, t)); }
  function poseHelm(h, t) {
    const j = JS, s = S.wr || 0, sw = Math.sin(t * 0.9) * 0.015; j.hF.set(0.1 + sw, 0.93, 0); j.hB.set(-0.1 + sw, 0.93, 0); j.kF.set(0.14, 0.5, 0.06); j.kB.set(-0.14, 0.5, 0.06); j.fF.set(0.16, 0.08, -0.02); j.fB.set(-0.16, 0.08, -0.02); j.toeF.set(0.19, 0.03, 0.15); j.toeB.set(-0.19, 0.03, 0.15);
    j.ch.set(sw, 1.38, 0.05); j.fw.set(-s * 0.08, 0, 1).normalize(); j.sF.set(0.19 + sw, 1.42, 0.05); j.sB.set(-0.19 + sw, 1.42, 0.05); j.hd.set(sw, 1.67, 0.07); const cyw = 0.8, r = 0.38, a = clamp(s * 0.4, -0.7, 0.7);
    j.aF.set(Math.cos(0.35 + a) * r, cyw + Math.sin(0.35 + a) * r, 0.55); j.aB.set(-Math.cos(0.35 - a) * r, cyw + Math.sin(0.35 - a) * r, 0.55); j.eF.set(0.36, 1.08, 0.2); j.eB.set(-0.36, 1.08, 0.2); poseHuman(h, j);
  }

  // =====================================================================================
  //  SUBIR, BAJAR Y LOS BOTONES
  // =====================================================================================
  const btn = document.createElement('button'), barE = document.createElement('div'); btn.id = 'bKet'; btn.hidden = true; btn.textContent = 'SUBIR AL VELERO'; barE.id = 'ketBar'; barE.hidden = true; barE.innerHTML = '<button data-a="sail">IZAR VELAS</button><button data-a="ancla">ECHAR EL ANCLA</button><button data-a="helm">LLEVARLO YO</button><button data-a="tow">A LA MOTO</button><button data-a="port">AL PUERTO</button><button data-a="off">BAJAR</button>'; document.body.append(btn, barE);
  { const st = document.createElement('style'); st.textContent = `#bKet, #ketBar { z-index: 4; } body:not(.jugando) #bKet, body:not(.jugando) #ketBar { display: none; } #bKet { position: fixed; left: 50%; transform: translateX(-50%); bottom: calc(168px + env(safe-area-inset-bottom)); padding: 14px 20px; border-radius: 30px; border: 2.5px solid #fff; background: rgba(22,60,110,.92); color: #fff; font: 900 15px/1 system-ui, sans-serif; letter-spacing: .04em; pointer-events: auto; touch-action: none; } #bKet[hidden], #ketBar[hidden], #ketBar button[hidden] { display: none; }
  #ketBar { position: fixed; justify-content: center; flex-wrap: wrap; width: max-content; max-width: 96vw; left: 50%; top: calc(10px + env(safe-area-inset-top)); transform: translateX(-50%); display: flex; gap: 8px; pointer-events: auto; } #ketBar button { border: 1.5px solid #fff; background: rgba(10,25,36,.6); color: #fff; font: 800 11px system-ui, sans-serif; letter-spacing: .05em; padding: 10px 12px; border-radius: 20px; white-space: nowrap; } #ketBar [data-a=sail] { background: rgba(22,80,150,.9); } #ketBar [data-a=helm] { background: rgba(20,120,84,.92); } #ketBar [data-a=off] { background: rgba(242,194,26,.92); color: #15171a; }
  body.ket #bJump, body.ket #bExit, body.ket #bLad { display: none !important; } @media (max-width: 520px) and (orientation: portrait) { #bKet { bottom: calc(385px + env(safe-area-inset-bottom)); } #ketBar { top: auto; bottom: calc(230px + env(safe-area-inset-bottom)); } }`; document.head.appendChild(st); }
  const fade = document.createElement('div'); fade.style.cssText = 'position:fixed;inset:0;background:#06141f;opacity:0;pointer-events:none;transition:opacity .35s;z-index:6'; document.body.appendChild(fade); const dim = f => { fade.style.opacity = 1; setTimeout(() => { fade.style.opacity = 0; f(); }, 420); };
  const driver = () => { for (const id in NET.peers) { const P = NET.peers[id]; if (P.st && P.st.p && P.st.vl && P.st.vl[0] < 2 && performance.now() - P.seen < 6000) return P; } return null; };
  const TWK = () => { const q = __TW.TRK; return { x: q.x, z: q.z, v: q.v }; }, deMoto = () => R.state === 'walk' && onMoto() && CAR.K.ski, deBarca = () => __TW.on.v && (__TW.on.mode === 'pilot' || __TW.on.mode === 'pass');
  const near = () => { if (on.v || !GAME.running || GAME.paused || BIG.on || PL.on) return false; { const o = ABO.de('ket'); if (o === 'pes' || o === 'nado') { const [x, z] = ABO.pos(o); return Math.hypot(x - S.x, z - S.z) < 20 && inHull(x, z, o === 'pes' ? 5 : 4.5); } if (window.__PES && __PES.on.v) return false; } if (deBarca()) { const q = TWK(); return Math.hypot(q.x - S.x, q.z - S.z) < 20 && inHull(q.x, q.z, 5) && Math.abs(q.v) < 9; } if (__TW.on.v) return false; const w = WK.ph === 'free' && R.state === 'walk', r = R.state === 'ride' && !R.toShore, m = deMoto(); if (!w && !r && !m) return false; return Math.hypot(R.x - S.x, R.z - S.z) < 18 && inHull(R.x, R.z, w ? 3.3 : 6); };
  const lleno = () => !libre();   // el patrón y cuatro más
  function embarca(jp) {
    on.seat = libre(); Object.assign(WK, { near: false, car: false, item: null, ns: null, press: true, look: null, sp: 0, cr: 0 }); setPh('ketch'); Object.assign(on, { v: true, vT: 0, sh: 0, look: 0, cam: 0, sails: S.k > 0.5, jp });
    body.visible = false; man(aboard()); document.body.classList.add('ket'); barE.hidden = false; btn.hidden = true; CAM.pos.copy(camera.position); (WK.look = V3()).copy(g.position); sfxThump(110, 0.2, 0.18); bar();
  }
  function getOn() {
    if (!near()) return; if (lleno()) { say('EL VELERO VA LLENO', 'info', 2); return; }
    const pe_ = ABO.de('ket') === 'pes'; if (pe_) __PES.leave(); const bar_ = deBarca(), mo = !bar_ && deMoto() ? MOTO : null, y0 = R.y || 0, from = bar_ ? [__TW.TRK.x, 1.2, __TW.TRK.z] : [R.x, Math.max(y0, 0) + (mo ? 0.7 : 0), R.z], P = driver();
    if (bar_) { const solo = !__TW.on.helm && __TW.on.bot !== 1 && !Object.values(NET.peers).some(q => q.st && q.st.tw && performance.now() - q.seen < 4500); __TW.leave(); if (solo) { on.tow = __TW; __TW.on.n++; __TW.on.last = true; } R.state = 'walk'; }
    else if (pe_) R.state = 'walk'; else if (mo) { on.tow = mo; mo.n = (mo.n || 0) + 1; Object.assign(mo, { used: true, seat: 0, v: 0, gas: 0, st: 0, lean: 0, pit: 0, tgt: null }); }
    else if (R.state === 'ride') landAt(DOCK[0], DOCK[1]);   // el material se queda en la arena
    embarca({ t: 0, p: from });

    say('¡A BORDO!<small>' + (otroLleva() ? 'lo lleva ' + esc(P.st.n || 'otro jugador') : 'lo lleva el patrón; si quieres, llévalo tú') + (on.tow ? ' · ' + (bar_ ? 'la barca' : 'la moto') + ' va detrás, a remolque' : '') + '</small>', 'info', 3.6); if (!otroLleva()) dice(on.tow ? ['¡Menudo salto! Bienvenido', '¡Agárrate, que ya te tengo!'] : ['¡Bienvenido a bordo!', '¡Sube, que hay buen viento!']);
  }
  function salta() {
    if (PARTIDA.quieto()) return;
     // desde el mapa: apareces ya a bordo, esté donde esté
    if (on.v || !GAME.running) return; if (lleno()) { say('EL VELERO VA LLENO', 'info', 2); return; }
    if (PL.on) pierQuit(); if (R.state !== 'walk' || WK.ph !== 'free') { const o = ABO.de('ket'); if (o) ABO.deja(o); }
    landAt(DOCK[0], DOCK[1]); embarca(null); CAM.pos.set(S.x - Math.sin(S.h) * 12, 7, S.z - Math.cos(S.h) * 12); camera.position.copy(CAM.pos); WK.look = null;
    say('¡A BORDO!<small>' + (otroLleva() ? 'lo lleva otro jugador' : 'lo lleva el patrón; si quieres, llévalo tú') + '</small>', 'info', 3); if (!otroLleva()) dice(['¡Bienvenido a bordo!', '¡Sube, que hay buen viento!']);
  }
  function timon() {   // coger la rueda o devolvérsela al patrón
    if (!on.v || S.anc) return; if (on.seat) { if (otroLleva()) { say('LO LLEVA OTRO JUGADOR', 'info', 1.6); return; } on.seat = 0; on.auto = false; on.sails = S.k > 0.5; on.vT = on.sails ? 0 : Math.max(0, S.v); on.sh = 0; S.moor = false; dice(['Todo tuyo. ¡Con cuidado!', 'Venga, llévalo tú']); say('LLEVAS EL VELERO<small>izquierda, el timón · ' + (on.sails ? 'solo te lleva el viento; para frenar, suelta la vela' : 'derecha, el motor · iza las velas y a navegar') + '</small>', 'info', 3.6); }
    else { on.seat = libre() || 3; toma(); dice(['Ya lo llevo yo', 'Descansa, que sigo yo']); say('LO LLEVA EL PATRÓN', 'info', 1.8); } on.jp = null; man(aboard()); bar();
  }
  // ---- EL PATRÓN al mando fuera de su hora: después de un choque o cuando le devuelves la rueda. Lo calcula uno de la sala y los demás lo siguen
  const A = { tt: 0, i: 0, free: true, ev: 0, h: 0, hold: 0, ox: 0, oz: 0, oh: 0, stk: 0, far: 0, cd: 0, esp: false, mar: 1, nt: 0 }, vuelta = d => ((d + PER / 2) % PER + PER) % PER - PER / 2;
  // Si andas por el puerto y nadie lo usa, está en su amarre: la vuelta dura media hora y casi nunca lo encontrabas. Zarpa al subirte o al irte
  const PTO = 230, cercaDe = (o, x, z, d) => Math.hypot(o.x - x, o.z - z) < d;
  const enVista = () => {   // con margen: los palos asoman antes que el casco
    camera.getWorldDirection(cA); const dx = S.x - camera.position.x, dz = S.z - camera.position.z, d = Math.hypot(dx, dz) || 1;
    return d < 25 || (cA.x * dx + cA.z * dz) / (d * (Math.hypot(cA.x, cA.z) || 1)) > 0.45;
  };
  function espera() {
    if (A.esp) {
      if (on.v || peersOn().length) { A.esp = false; A.tt = -25; alaRuta(); } else if (!cercaDe(R, BERTH[0], BERTH[1], PTO + 70)) A.esp = on.auto = false;
      else { Object.assign(S, { x: BERTH[0], z: BERTH[1], h: H0, v: 0, k: 0, steer: 0, moor: true }); on.auto = true; }
      return A.esp;
    }
    if (on.v || !GAME.running || peersOn().length || !cercaDe(R, BERTH[0], BERTH[1], PTO)) return false;
    const aqui = cercaDe(S, BERTH[0], BERTH[1], 3); if (!aqui && cercaDe(S, R.x, R.z, 300) && enVista()) return false;   // que no desaparezca a la vista
    if (!aqui && Object.values(NET.peers).some(P => P.st && P.st.p && cercaDe(P.st, S.x, S.z, 300))) return false;
    toma(); return A.esp = true;
  }
  function toma() {
    on.auto = true; on.vT = 0; on.sh = 0; Object.assign(A, { ev: 0, hold: 0, stk: 0, far: 0, free: true }); const now = lugar(reloj(), O3);
    if (Math.hypot(now.x - S.x, now.z - S.z) < 9 && Math.abs(angDiff(now.h, S.h)) < 0.6) { A.tt = reloj(); alaRuta(); return; }
    if (Math.hypot(S.x - BERTH[0], S.z - BERTH[1]) < 3) { A.tt = -25; alaRuta(); return; }
    let bd = 1e9; const p = enPuerto(); RT.forEach((q, i) => { if (q[4] < 0 || i % 4 || !p && q[4] < 4) return; const d = Math.hypot(q[1] - S.x, q[2] - S.z) + 14 * Math.abs(angDiff(q[3], S.h)); if (d < bd) { bd = d; A.i = i; } }); A.tt = RT[A.i][0];
  }
  function alaRuta() { const o = lugar(A.tt, O3); A.free = false; A.ox = S.x - o.x; A.oz = S.z - o.z; A.oh = angDiff(o.h, S.h); }
  // Si vas nadando o remando hacia él, el patrón se para y te espera (minuto y medio como mucho); al subirte, sigue
  function teEspera(dt, P) {
    const q = on.v || P || S.moor || S.anc || A.esp || enPuerto() ? null : WK.ph === 'apnea' ? 'nado' : ABO.de('ket'), d = Math.hypot(R.x - S.x, R.z - S.z), si = (q === 'nado' || q === 'tabla' && GAME.mode === 'sup') && d < 55 && A.nt < 90;
    if (si) { if (!A.nt) dice(['¡Nada hasta aquí, que te espero!', '¡Te esperamos! ¡Acércate!']); A.nt += dt; if (!on.auto) { A.tt = reloj(); toma(); } if (A.free) S.v *= Math.exp(-dt); } else if (d > 90 || on.v) A.nt = 0;
    A.mar = clamp(A.mar + (si ? -dt : dt) * 0.3, 0, 1);
  }
  function solo(dt) {
    if (ANCLA.quieto(dt)) return;   // fondeado (ancla.js)
    A.cd -= dt; const v0 = S.v;
    if (!A.free) {   // en su ruta: el desvío se va cerrando y ajusta un poco la marcha hasta ir otra vez con la hora
      A.hold = Math.max(0, A.hold - dt); const e = vuelta(reloj() - A.tt), rt = A.hold ? 0 : clamp(1 + e / 14, 0.85, 1.12) * A.mar; A.tt += rt * dt; if (A.tt > TT) A.tt -= PER; const o = lugar(A.tt, O3), f = Math.exp(-0.13 * dt); A.ox *= f; A.oz *= f; A.oh *= f;
      S.x = o.x + A.ox; S.z = o.z + A.oz; S.h = o.h + A.oh; S.v = lerp(v0, o.v * rt, clamp(dt * 2, 0, 1)); S.steer = lerp(S.steer, A.hold ? 0 : o.steer, clamp(dt * 3, 0, 1)); S.k = clamp(S.k + clamp(o.k - S.k, -dt / 8, dt / 8), 0, 1); S.moor = o.moor && Math.hypot(A.ox, A.oz) < 0.4;
      if (!A.hold && Math.abs(e) < 0.02 && Math.hypot(A.ox, A.oz) < 0.05 && Math.abs(A.oh) < 0.01) on.auto = false; return;
    }
    S.moor = false; let want, vt; const port = enPuerto();
    if (A.ev > 0) { A.ev -= dt; want = A.h; vt = 3.2; if (A.ev <= 0) { const n = A.stk; const t0 = A.tt; toma(); A.stk = n; if (A.free && Math.abs(A.tt - t0) > 200 && RT[A.i][4] > 4 && Math.hypot(at(t0, O3).x - S.x, O3.z - S.z) < 120) { A.tt = t0; A.i = O3.i; } } }
    else {
      let bd = 1e9, bi = A.i; for (let i = Math.max(0, A.i - 20); i < Math.min(RT.length, A.i + 90); i++) { const q = RT[i], d = Math.hypot(q[1] - S.x, q[2] - S.z); if (d < bd) { bd = d; bi = i; } } A.i = bi; const q = RT[bi], far = Math.min(RT.length - 1, bi + (port ? 12 : Math.round(26 + bd * 0.5))); at(RT[far][0], O3); want = Math.atan2(O3.x - S.x, O3.z - S.z); vt = Math.min(4.8, Math.abs(q[4]) + 0.4);
      at(RT[bi][0], O1); const dd = Math.hypot(O1.x - S.x, O1.z - S.z); if (dd < (port ? 7 : 5) && Math.abs(angDiff(S.h, O1.h)) < 0.7 || bi > RT.length - 30 && dd < 12) { A.tt = RT[bi][0]; A.stk = 0; alaRuta(); return; }
    }
    const ghost = A.stk > 5, dh = angDiff(S.h, want); S.steer = lerp(S.steer, clamp(dh * 1.8, -1, 1), clamp(dt * 2, 0, 1)); S.v = lerp(S.v, vt * (Math.abs(dh) > 1.2 ? 0.6 : 1), clamp(dt * 0.35, 0, 1)); S.k = clamp(S.k + (port ? -1 : 1) * dt / 8, 0, 1);
    const h = S.h + S.steer * (S.v / lerp(8, 15, clamp(S.v / 6, 0, 1)) + 0.05) * dt, x = S.x + Math.sin(h) * S.v * dt, z = S.z + Math.cos(h) * S.v * dt, c = ghost ? null : hits(x, z, h); if (ghost) A.stk += dt;
    if (c) { const l = Math.hypot(...c) || 1; A.stk += dt; S.v *= Math.exp(-2.5 * dt); S.h += clamp(dh, -0.3, 0.3) * dt; S.x -= c[0] / l * 0.5 * dt; S.z -= c[1] / l * 0.5 * dt; } else { S.x = x; S.z = z; S.h = h; }
  }
  // ---- EL CHOQUE: protesta, pierde marcha y se aparta hacia el otro lado
  function choque(x, z, quien) {
    if (A.cd > 0) return; const c = Math.cos(S.h), s = Math.sin(S.h), a = c * (x - S.x) - s * (z - S.z), b = s * (x - S.x) + c * (z - S.z); A.cd = 4; const P = driver(); if (P && P.st.vl[0] === 1 || on.v && !on.seat) return; dice(quien === 2 ? ['¡Eh, el de la barca! ¡Mira por dónde vas!', '¡Que soy un velero, dame paso!'] : ['¡Cuidado con la moto!', '¡Eh! ¡Que me rayas el casco!', '¡Que voy a vela, apártate!']);
    if (P && P.id !== NET.id) return; const mv = Math.abs(S.v) > 1.6 && !S.moor; if (!on.auto) { if (S.moor) return; A.tt = reloj(); toma(); } if (!mv || enPuerto()) { A.hold = 3; if (A.free) S.v *= 0.5; return; }
    if (!A.free) A.i = at(A.tt, O3).i; A.free = true; A.ev = 6; A.stk = 0; const sd = Math.abs(a) < 0.4 ? (Math.random() < 0.5 ? 1 : -1) : -Math.sign(a), ab = b > 4 ? 0.95 : b < -4 ? 0.5 : 0.75; A.h = S.h + sd * ab; for (const e of [1, -1, 1.6, -1.6]) { const q = S.h + sd * ab * e; if (![15, 30, 45].some(d => hits(S.x + Math.sin(q) * d, S.z + Math.cos(q) * d, q))) { A.h = q; break; } } S.v *= 0.55; S.steer = sd * 0.6; sfxThump(62, 0.45, 0.35);
  }
  const PT = [2.9, 0, -2.5];
  function roces(dt) {
    A.cd -= on.auto ? 0 : dt; if (on.v || !GAME.running) return; const c = Math.cos(S.h), s = Math.sin(S.h), aparta = (o, x, z, m, f) => { if (!inHull(x, z, m)) return false; const a = c * (x - S.x) - s * (z - S.z) < 0 ? -1 : 1; o.x += c * a * f * dt; o.z -= s * a * f * dt; return true; };
    if (__TW.on.v) { const q = __TW.TRK, qs = Math.sin(q.h), qc = Math.cos(q.h); if (__TW.on.helm) return; for (const l of PT) { const x = q.x + qs * l, z = q.z + qc * l; if (inHull(x, z, 1.6)) { choque(x, z, 2); aparta(q, x, z, 1.1, 2.6); break; } } return; }
    if (deMoto()) { const o = MOTO, hc = Math.cos(o.h), hs = Math.sin(o.h); for (const l of [1.6, 0, -1.5]) { const x = o.x + hc * l, z = o.z + hs * l; if (inHull(x, z, 1.0)) { choque(x, z, 1); aparta(o, x, z, 0.75, 3.2); break; } } return; }
    if (R.state === 'ride') aparta(R, R.x, R.z, 0.3, 3);
  }
  function ajenos() { for (const id in NET.peers) { const P = NET.peers[id], q = P.st; if (!q || !q.p || performance.now() - P.seen > 3000) continue; if (q.tw && q.tw[0] === 1 && inHull(q.tw[1], q.tw[2], 3)) choque(q.tw[1], q.tw[2], 2); else if (q.j && q.j[10] > 0.5 && CARS[q.j[11]] && CARS[q.j[11]].K.ski && inHull(q.j[0], q.j[2], 1.4)) choque(q.j[0], q.j[2], 1); } }
  // ---- a remolque: la moto o la barca de wake con la que has venido
  const cabo = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 6), MAT(0xe9e2c8, 0.8)); cabo.visible = false; cabo.frustumCulled = false; scene.add(cabo); const cA = V3(), cB = V3();
  function remolca(dt) {
    const w = on.tow; cabo.visible = !!w && on.v; if (!w || !on.v) return; if (w !== __TW && (w.who || CAR === w && WK.ph !== 'ketch') || w === __TW && __TW.on.helm) { on.tow = null; cabo.visible = false; bar(); return; }
    const s = Math.sin(S.h), c = Math.cos(S.h), px = S.x - s * 6.9, pz = S.z - c * 6.9, o = w === __TW ? __TW.TRK : w, L = w === __TW ? 6.6 : 4.6; let dx = o.x - px, dz = o.z - pz, d = Math.hypot(dx, dz); if (d < 0.1 || dx * s + dz * c > 0 && d < L) { dx -= s * 4 * dt * L; dz -= c * 4 * dt * L; d = Math.hypot(dx, dz) || 1; } const n = d > L ? L : Math.min(L, d + dt); o.x = lerp(o.x, px + dx / d * n, clamp(dt * 6, 0, 1)); o.z = lerp(o.z, pz + dz / d * n, clamp(dt * 6, 0, 1));
    const al = Math.atan2(-dx, -dz), k = clamp(dt * 2.5, 0, 1); if (w === __TW) { o.h += angDiff(o.h, al) * k; o.v = 0; __TW.PILOT.vT = 0; __TW.on.t = 0; } else { const h = Math.PI / 2 - al; o.h += angDiff(o.h, h) * k; o.vh = o.h; o.v = 0; o.st = 0; }
    cA.set(px + s * 0.5, 1.25, pz + c * 0.5); const r = w === __TW ? 2.7 : 1.4, hx = w === __TW ? Math.sin(o.h) : Math.cos(o.h), hz = w === __TW ? Math.cos(o.h) : Math.sin(o.h); cB.set(o.x + hx * r, 0.55, o.z + hz * r); setRod(cabo, 0.014, cA, cB);
  }
  function aLaMoto() {
    const w = on.tow; if (!w || !on.v) return; on.tow = null; cabo.visible = false; const vv = Math.max(0, S.v); leave(); dice(['¡Hasta luego!', '¡Buena proa!']);
    if (w === __TW) { Object.assign(R, { x: w.TRK.x, z: w.TRK.z, y: 0, v: 0, state: 'walk' }); setPh('free'); w.on.v = false; w.getOn(); if (w.on.v) w.mode('pilot'); return; }
    CAR = MOTO = w; w.n = (w.n || 0) + 1; Object.assign(w, { used: true, seat: 1, v: vv, vh: w.h, off: false, hb: 0, gas: 0, fol: false, tgt: null, lean: 0, vy: 0, say: 0 }); PL.keep = false; Object.assign(R, { x: w.x, z: w.z, y: w.y, state: 'walk' }); Object.assign(WK, { press: true, look: null, camT: 9, cy: w.h, cp: 0.2 }); setPh('drive'); say('¡A FONDO!<small>el botón de la derecha acelera</small>', 'clean', 2);
  }
  const shore = () => { if (Math.abs(S.v) > 1.8) return null; if (Math.hypot(S.x - BERTH[0], S.z - BERTH[1]) < 9) return DOCK; for (let r = 2; r <= 9; r++) for (let k = 0; k < 24; k++) { const a = k / 24 * TAU, x = S.x + Math.cos(a) * r, z = S.z + Math.sin(a) * r; if (groundH(x, z) > 0.2 && canWalk(x, z) && (r < 9 || groundC(x, z) === G_.SAND)) return [x, z]; } return null; };
  const B_ = {}; for (const b of barE.children) B_[b.dataset.a] = b; const pon = (b, w, on_) => { if (b.textContent !== w) b.textContent = w; if (b.hidden !== !on_) b.hidden = !on_; };
  function bar() { const p = !!on.seat; pon(B_.ancla, S.anc ? 'SUBIR EL ANCLA' : 'ECHAR EL ANCLA', S.anc ? S.anc.f < 2 && (!p || !otroLleva()) : !ANCLA.seco() && (!p || !otroLleva())); pon(B_.sail, on.sails ? 'ARRIAR VELAS' : 'IZAR VELAS', !p && !S.anc); pon(B_.helm, p ? 'LLEVARLO YO' : 'AL PATRÓN', !S.anc && (!p || !otroLleva())); pon(B_.tow, on.tow === __TW ? 'A LA BARCA' : 'A LA MOTO', !!on.tow); pon(B_.port, 'AL PUERTO', false); pon(B_.off, shore() ? 'BAJAR' : 'AL AGUA', true); }
  function leave() {   // te vas: el patrón vuelve a la rueda
    if (!on.v) return; const w = on.tow, ll = !on.seat; on.v = false; on.tow = null; cabo.visible = false; on.jp = null; on.seat = 0; on.vT = 0; on.sh = 0; body.visible = true; if (w && w !== __TW && groundH(w.x, w.z) < -1.2) motoHome([w]); if (ll && !otroLleva()) toma(); man(aboard()); document.body.classList.remove('ket'); barE.hidden = true; fade.style.opacity = 0;
  }
  function toFoot(p) { leave(); Object.assign(R, { x: p[0], z: p[1], y: groundH(...p), v: 0, h: Math.atan2(S.z - p[1], S.x - p[0]), state: 'walk' }); Object.assign(WK, { press: true, look: null, camT: 9, stuck: 0, cy: R.h, cp: 0.2 }); setPh('free'); }
  barE.onclick = e => {
    const b = e.target.closest('button'); if (!b || GAME.paused || !on.v) return; const a = b.dataset.a;
    if (a === 'ancla') { ANCLA.pulsa(); bar(); return; }
    if (a === 'sail') { if (S.anc) { ANCLA.pulsa(); bar(); return; } on.sails = !on.sails; on.vT = 0; bar(); say(on.sails ? 'IZANDO LAS VELAS<small>motor apagado: ahora solo te lleva el viento · de cara no anda, busca el viento de lado</small>' : 'ARRIANDO LAS VELAS<small>vuelves a tener motor</small>', 'info', 3); }
    else if (a === 'helm') timon(); else if (a === 'tow') aLaMoto();
    else if (a === 'off') { const p = shore(); if (!p) { const x = S.x + Math.cos(S.h) * 3.4, z = S.z - Math.sin(S.h) * 3.4, h = Math.atan2(-Math.sin(S.h), Math.cos(S.h)); leave(); if (!NAD.entra(x, z, h)) toFoot(DOCK); } else p === DOCK && Math.hypot(S.x - BERTH[0], S.z - BERTH[1]) < 9 || Math.hypot(p[0] - S.x, p[1] - S.z) < 9 ? toFoot(p) : dim(() => on.v && toFoot(p)); }
    else dim(() => { if (!on.v) return; if (on.seat) { toFoot(DOCK); say('EL NÁUTICO<small>el velero sigue su ruta</small>', 'info', 1.8); return; } S.anc = null; Object.assign(S, { x: BERTH[0], z: BERTH[1], h: H0, v: 0, k: 0 }); toFoot(DOCK); say('EL NÁUTICO<small>el velero, en su sitio</small>', 'info', 1.8); });
  };
  btn.addEventListener('click', getOn); addEventListener('keydown', e => { if (e.repeat || !GAME.running || e.target.closest('input')) return; if (e.code === 'KeyT' && near()) getOn(); else if (on.v && !on.seat && e.code === 'Space') B_.sail.click(); else if (on.v && e.code === 'KeyT') timon(); });

  function salto(dt) {   // el salto a bordo: de donde estabas al banco
    const J1 = on.jp, c = CP[on.seat + RIDER_NAME]; if (!c || !on.v || !on.seat) { on.jp = null; return; } const u = Math.min(1, (J1.t += dt) / 0.85), e = ease(u), q = SEAT[on.seat]; cB.set(...J1.p).applyMatrix4(cM.copy(g.matrixWorld).invert()); c.o.position.set(lerp(cB.x, q[0], e), lerp(cB.y, q[1], e) + Math.sin(Math.PI * u) * 1.5, lerp(cB.z, q[2], e)); c.o.updateMatrixWorld(true); if (u >= 1) { on.jp = null; c.o.position.set(q[0], q[1], q[2]); sfxThump(90, 0.35, 0.2); }
  }
  const tg = {}, cM = new T.Matrix4(); let cn = 0;
  function tick(dt, t) {
    const d0 = Math.hypot(R.x - S.x, R.z - S.z);
    if (on.v && (WK.ph !== 'ketch' || R.state !== 'walk' || !GAME.running)) { const w = WK.ph === 'ketch' && R.state === 'walk'; if (w) { Object.assign(S, { x: BERTH[0], z: BERTH[1], h: H0, k: 0 }); toFoot(DOCK); } else leave(); }
    if (!patLoad.go && d0 < 900 && RIDERS.kai) patLoad(); document.body.classList.toggle('jugando', GAME.running && !GAME.paused && !BIG.on);
    const P = driver(), q = P && P.st.vl;
    if (P && q[0] === 1) { on.auto = A.esp = false; if (on.v && !on.seat && P.id < NET.id) { on.seat = libre() || 3; man(aboard()); bar(); say('LO LLEVA ' + esc(P.st.n || 'el otro').toUpperCase(), 'info', 2); } }   // dos al timón a la vez: solo uno
    else if (P && on.auto && P.id < NET.id) on.auto = A.esp = false;
    teEspera(dt, P);
    if (!on.v || on.seat) {
      const mio = on.auto && !(P && q[0] === 1); if (!mio && !P && tick.P && d0 < 2700) { toma(); }   // quien lo mandaba se ha ido: sigue el patrón desde donde está
      if (espera()) ajenos(); else if (on.auto) { solo(dt); ajenos(); if (d0 > 2700 && !on.v && !peersOn().length) { if ((A.far += dt) > 40) on.auto = false; } else A.far = 0; }
      else if (P) { ANCLA.oye(P.st.an); if (Math.hypot(S.x - q[1], S.z - q[2]) > 30) { S.x = q[1]; S.z = q[2]; S.h = q[3]; } S.v = q[4]; S.steer = q[5]; S.k = lerp(S.k, q[6], clamp(dt * 3, 0, 1)); S.h += angDiff(S.h, q[3]) * clamp(dt * 3, 0, 1); S.x = lerp(S.x + Math.sin(S.h) * S.v * dt, q[1], clamp(dt * 1.5, 0, 1)); S.z = lerp(S.z + Math.cos(S.h) * S.v * dt, q[2], clamp(dt * 1.5, 0, 1)); S.moor = !q[0] && Math.hypot(S.x - BERTH[0], S.z - BERTH[1]) < 0.6 && Math.abs(q[4]) < 0.1; }
      else { S.anc = null; sched(tg); for (const n of ['x', 'z', 'h', 'v', 'k', 'moor']) S[n] = tg[n]; S.steer = lerp(S.steer, tg.v > 4.4 ? clamp(angDiff(tick.h || tg.h, tg.h) / Math.max(dt, 0.004) * 4, -1, 1) : tg.steer, clamp(dt * 2, 0, 1)); tick.h = tg.h; }
    }
    tick.P = !!P; roces(dt); remolca(dt);
    const d = Math.hypot(R.x - S.x, R.z - S.z), v = d < 2600; if (g.visible !== v) { g.visible = v; if (!v) foam.visible = ropes.visible = false; } if (v) show(dt, t);
    if (++cn % 20 === 0) { const s = d < 260; if (s !== tick.s) { tick.s = s; g.traverse(o => { if (o.isMesh) { if (o.userData.cs === undefined) o.userData.cs = o.castShadow; o.castShadow = s && o.userData.cs; } }); } man(d < 220 ? aboard() : []); if (on.v) bar(); PLV[1] = S.moor ? DOCK[0] : S.x + Math.cos(S.h) * 17; PLV[2] = S.moor ? DOCK[1] : S.z - Math.sin(S.h) * 17; }
    if (crew.length && v) { g.updateMatrixWorld(true); poseCrew(t); if (on.jp) salto(dt); }
    voz.lt -= dt; if (voz.label) { cA.set(0, 3.2, -5.2).applyMatrix4(g.matrixWorld); voz.label.position.copy(cA); const e = clamp(camera.position.distanceTo(cA) / 9, 0.8, 3); voz.label.scale.set(3.4 * e, 0.42 * e, 1); voz.label.visible = voz.lt > 0 && v; }
    const n = !near(); if (btn.hidden !== n) btn.hidden = n;
  }
  function cam(dt) {
    const port = camera.aspect < 1, fov = port ? 72 : 60; if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); } const c2 = CAM.mode % 2 === 1, a = S.h - on.look * 2.4, sn = Math.sin(a), cs = Math.cos(a), want = wkT.a, look = wkT.b;
    if (c2) { want.set(S.x - sn * 1.0 - Math.sin(S.h) * 5.9, 3.2, S.z - cs * 1.0 - Math.cos(S.h) * 5.9); look.set(S.x + sn * 14, 2.2, S.z + cs * 14); } else { const l = port ? 27 : 20.5; want.set(S.x - sn * l + cs * 4, port ? 10 : 7.6, S.z - cs * l - sn * 4); look.set(S.x + sn * 5, port ? 4 : 4.4, S.z + cs * 5); }
    if (CAM.pos.distanceTo(want) > 60) { CAM.pos.copy(want); WK.look = null; } engancha(S.x, S.z, CAM.pos, WK.look); CAM.pos.lerp(want, amort(dt, c2 ? 9 : 3)); WK.look = (WK.look || look.clone()).lerp(look, amort(dt, 6)); camera.position.copy(CAM.pos); camera.lookAt(WK.look);
  }
  const r2 = v => Math.round(v * 100) / 100, net = () => { const e = [r2(S.x), r2(S.z), Math.round(S.h * 1000) / 1000, r2(S.v), r2(S.steer), r2(S.k)]; return on.v && !on.seat ? [1, ...e] : on.auto ? [0, ...e, on.v ? on.seat : 0] : on.v ? [2, on.seat] : null; };
  const PLV = ['El velero', DOCK[0], DOCK[1], salta];
  const hud = () => { if (on.seat) return otroLleva() ? 'A BORDO DEL VELERO' : 'A BORDO · LO LLEVA EL PATRÓN'; const w = twa(), n = S.anc ? S.anc.f === 2 ? 'SUBIENDO EL ANCLA' : 'ANCLA ECHADA' : S.k > 0.5 ? on.sh < -0.4 ? 'ESCOTA SUELTA' : w < 32 ? 'DE CARA AL VIENTO' : w < 65 ? 'CEÑIDA' : w < 115 ? 'TRAVÉS' : w < 155 ? 'LARGO' : 'EMPOPADA' : on.vT < 0 ? 'MARCHA ATRÁS' : on.vT > 0.1 ? 'A MOTOR' : 'PARADO'; return 'EL VELERO · ' + n + (S.k > 0.5 && !S.anc ? ' · SOLO VIENTO' : ''); };
  function draw(gc, XY, r) { const [u, v] = XY(S.x, S.z); if (u < -20 || v < -20 || u > gc.canvas.width + 20 || v > gc.canvas.height + 20) return; gc.fillStyle = '#fff'; gc.strokeStyle = '#16365e'; gc.lineWidth = 1.8; gc.beginPath(); gc.moveTo(u, v - r * 1.5); gc.lineTo(u + r, v + r * 0.4); gc.lineTo(u, v + r * 0.4); gc.closePath(); gc.fill(); gc.stroke(); gc.fillStyle = '#16365e'; gc.fillRect(u - r, v + r * 0.6, r * 2.1, r * 0.55); }
  const put = (x, z) => { S.x = x; S.z = z; S.v = 0; on.vT = 0; WK.look = null; };
  return { g, S, on, deck, side, toma, bar, techo: hy + HH + 0.05, step, tick, cam, net, hud, draw, near, getOn, salta, toFoot, shore, inHull, A, RELOJ: reloj, lugar, choque, timon, aLaMoto, leave, at, PLV, BERTH, DOCK, PER, RT, MOOR, hits, put, twa, isSelf: () => self };
})();

// =====================================================================================
//  LAS PIRAGUAS
// =====================================================================================
const PIR = (() => {
  const L = [], pad = new T.Group(); const blade = new T.SphereGeometry(1, 12, 8);
  const pg = mergeParts([[new T.CylinderGeometry(0.014, 0.014, 2.0, 8), 0x1b1d1f, [0, 0, 0], [0, 0, Math.PI / 2]], [blade, 0xf4d21f, [1.06, 0, 0], [0, 0, 0], [0.2, 0.085, 0.012]], [blade, 0xf4d21f, [-1.06, 0, 0], [0, 0, 0], [0.2, 0.085, 0.012]]]), pm = MAT(0xffffff, 0.4, 0, { vertexColors: true });
  const vest = new T.CapsuleGeometry(0.155, 0.2, 6, 16);
  // [centro, radios, color, quién, velocidad, fase]
  const D = [[-135, -262, 52, 22, 0xf2b31b, 0, 1.5, 0], [-135, -262, 52, 22, 0xd8351f, 3, 1.5, 0.13], [-128, -258, 30, 14, 0x2a9d5c, 1, 1.25, 2.2], [-178, -268, 34, 18, 0x1f7fd0, 5, 1.35, 4], [-75, -262, 26, 20, 0xe86a1c, 6, 1.4, 5.2], [-1180, -170, 60, 18, 0xf2b31b, 2, 1.4, 1], [-1180, -170, 60, 18, 0x1f7fd0, 7, 1.4, 1.15], [760, 40, 60, 16, 0xd8351f, 4, 1.4, 3]];
  const mk = () => { const j = {}; for (const k of ['hB', 'hF', 'kB', 'kF', 'fB', 'fF', 'ch', 'hd', 'sB', 'sF', 'eB', 'eF', 'aB', 'aF', 'fw', 'toeB', 'toeF']) j[k] = V3(); return j; }, j = mk();
  // y los que esperan en la arena, vacíos: van al final, porque por la sala se manda su número. Cada uno, en [x, z] al lado del agua (ver arena)
  const PLAYA = [[BASE.x + 21, 0], [BASE.x + 23.5, 1], [BASE2.x - 21, 2], [BASE2.x - 23.5, 3], [-880, 4], [-882.5, 0], [911, 1], [913.5, 3]];
  const TONO = [0xd8351f, 0xf2b31b, 0x1f7fd0, 0x2a9d5c, 0xe86a1c];
  for (const [x, c] of PLAYA) D.push([x, 0, 0, 0, TONO[c], 0, 0, 0]);
  const PRIMERO = D.length - PLAYA.length;
  function arena(k) {   // su sitio: subido a la arena, con la punta hacia el mar
    const p = nearestSpot(k.cx, shoreZ(k.cx) + 5, (x, z) => canWalk(x, z) && groundH(x, z) > 0.35 && !marAt(x, z), 40, 1) || [k.cx, shoreZ(k.cx) + 5];
    k.playa = [...p, Math.PI + (k.cx % 1 ? 0.08 : -0.06)];
  }
  function varado(k) {   // en la arena, con la pala apoyada encima
    if (!k.playa) arena(k);
    const [x, z, a] = k.playa, y = groundH(x, z), s = Math.sin(a), c = Math.cos(a);
    Object.assign(k, { x, z, a });
    k.g.visible = Math.hypot(R.x - x, R.z - z) < 300;
    if (!k.g.visible) return;
    k.g.position.set(x, y + 0.08, z);
    k.g.rotation.set(-(groundH(x + s * 1.3, z + c * 1.3) - groundH(x - s * 1.3, z - c * 1.3)) / 2.6, a, 0, 'YXZ');
    k.p.position.set(0.05, 0.31, 0.55);
    k.p.rotation.set(0, 1.25, 0, 'YXZ');
    k.far.visible = k.tw.visible = false;
  }
  for (const [cx, cz, rx, rz, c, who, v, ph] of D) {
    const g = new T.Group(), s = new T.SphereGeometry(1, 28, 16), P = s.attributes.position; for (let i = 0; i < P.count; i++) { const z = P.getZ(i), y = P.getY(i); P.setXYZ(i, P.getX(i) * 0.33 * (1 - 0.15 * z * z), (y > 0 ? y * 0.15 : y * 0.2) + 0.1 + 0.13 * z * z * z * z, z * 2.15); } s.computeVertexNormals();
    const m = new T.Mesh(mergeParts([[s, c], [new T.TorusGeometry(0.24, 0.025, 8, 24), 0x14181c, [0, 0.255, -0.08], [Math.PI / 2, 0, 0], [1, 1.7, 1]], [new T.SphereGeometry(1, 16, 8), 0x14181c, [0, 0.235, -0.08], [0, 0, 0], [0.22, 0.03, 0.38]], [new T.BoxGeometry(0.36, 0.2, 0.05), 0x14181c, [0, 0.36, -0.3], [-0.2, 0, 0]]]), MAT(0xffffff, 0.35, 0, { vertexColors: true })); m.castShadow = true; g.add(m);
    const p = new T.Mesh(pg, pm); g.add(p); const tw = new T.Group(); tw.position.set(0, 0.24, -0.1); g.add(tw); const ve = new T.Mesh(vest, MAT(who % 2 ? 0xf2d21b : 0xe8501f, 0.8)); ve.position.set(0, 0.33, 0.02); ve.scale.set(1.32, 1, 1.02); tw.add(ve);
    const far = new T.Mesh(mergeParts([[new T.SphereGeometry(0.11, 10, 8), 0x8a5a40, [0, 0.95, -0.05]], [new T.CapsuleGeometry(0.03, 0.4, 3, 6), 0xb98262, [0.24, 0.55, 0.1], [-0.6, 0, 0.5]], [new T.CapsuleGeometry(0.03, 0.4, 3, 6), 0xb98262, [-0.24, 0.55, 0.1], [-0.6, 0, -0.5]]]), MAT(0xffffff, 0.8, 0, { vertexColors: true })); g.add(far);
    g.visible = false; world.add(g); L.push({ g, p, tw, far, cx, cz, rx, rz, v, ph, who, solo: L.length >= PRIMERO, h: null, x: cx, z: cz, a: 0, ox: 0, oz: 0 });
  }
  // el kayak sobre el agua y la pala: f, por dónde va la palada; r = 0, la pala cruzada delante
  function pon(k, x, z, a, f, r, t) {
    const y = Math.max(surfaceH(x, z, t), k.solo ? groundH(x, z) + 0.1 : -9), s = Math.sin(f) * r, c = Math.cos(f) * r; k.x = x; k.z = z; k.a = a; k.g.position.set(x, y - 0.02, z); k.g.rotation.set(-(surfaceH(x + Math.sin(a) * 1.5, z + Math.cos(a) * 1.5, t) - y) / 1.5, a, s * 0.035, 'YXZ');
    k.p.position.set(s * 0.05, lerp(k.o && !k.o.on ? 0.4 : 0.55, 0.62 + 0.03 * Math.abs(s), r), 0.36); k.p.rotation.set(0, c * 0.55, s * 0.62, 'YXZ'); k.tw.rotation.y = c * 0.28;
  }
  function postura(k, j) {
      j.hF.set(0.1, 0.27, 0); j.hB.set(-0.1, 0.27, 0); j.kF.set(0.17, 0.45, 0.4); j.kB.set(-0.17, 0.45, 0.4); j.fF.set(0.13, 0.27, 0.78); j.fB.set(-0.13, 0.27, 0.78); j.toeF.set(0.15, 0.4, 0.86); j.toeB.set(-0.15, 0.4, 0.86);
      const q = k.tw.rotation.y, cq = Math.cos(q), sq = Math.sin(q); j.ch.set(0, 0.73, 0.03); j.fw.set(sq * 0.5, 0, 1).normalize(); j.sF.set(0.19 * cq, 0.75, 0.03 - 0.19 * sq); j.sB.set(-0.19 * cq, 0.75, 0.03 + 0.19 * sq); j.hd.set(0, 1.0, 0.06);
      const ax = wkT.a.set(1, 0, 0).applyEuler(k.p.rotation); j.aF.copy(k.p.position).addScaledVector(ax, 0.32); j.aB.copy(k.p.position).addScaledVector(ax, -0.32); j.aF.z += 0.1; j.aB.z += 0.1; j.eF.set(0.36, 0.52, 0.12); j.eB.set(-0.36, 0.52, 0.12);
  }
  let n = 0;
  function tick(dt, t) {
    KAY.tick(dt, t); const T0 = (Date.now() / 1000) % 1e6; n++;
    L.forEach((k, i) => {
      if (k.solo && !k.o) { varado(k); return; }
      const r = Math.sqrt((k.rx ** 2 + k.rz ** 2) / 2), a = k.ph + T0 * k.v / r, x = k.cx + Math.cos(a) * k.rx, z = k.cz + Math.sin(a) * k.rz; k.ox *= 1 - Math.min(1, dt * 0.25); k.oz *= 1 - Math.min(1, dt * 0.25);
      for (const [bx, bz, br] of [[__TW.TRK.x, __TW.TRK.z, 5.5], [KET.S.x, KET.S.z, 9.5], ...(R.state === 'ride' ? [[R.x, R.z, 2.2]] : []), ...(KAY.S.on ? [[R.x, R.z, 5.2]] : [])]) { const dx = k.x - bx, dz = k.z - bz, d = Math.hypot(dx, dz); if (d < br && d > 0.01) { k.ox += dx / d * (br - d) * dt * 5; k.oz += dz / d * (br - d) * dt * 5; } }   // se apartan de los barcos y de tu kayak
      if (k.o) { k.x = k.o.x; k.z = k.o.z; k.a = k.o.a; } else { k.x = x + k.ox; k.z = z + k.oz; k.a = Math.atan2(-Math.sin(a) * k.rx, Math.cos(a) * k.rz); } const d = Math.hypot(R.x - k.x, R.z - k.z), v = d < 1200; if (k.g.visible !== v) k.g.visible = v; if (!v) return;
      const f = 5.2 * T0 % (TAU * 1000) * 0.55 + i * 1.7, s = Math.sin(f); pon(k, k.x, k.z, k.a, k.o ? k.o.f : f, k.o ? k.o.on ? k.o.r ?? 1 : 0 : 1, t); if (k.o) { k.far.visible = false; k.tw.visible = !!k.o.on; if (k.h) k.h.root.visible = false; return; }
      const nr = d < 90; if (nr && !k.h && !k.w && !k.o && n % 12 === i && BANISTA && RIDERS.kai) { k.w = true; const h = banBuild(k.who); if (h) { k.h = h; h.root.position.set(0, 0, -0.1); k.g.add(h.root); } } if (k.h) k.h.root.visible = nr; k.far.visible = !(nr && k.h); k.tw.visible = true;
      if (!nr || !k.h) { return; }
      k.g.updateMatrixWorld(true); postura(k, j); const ax = wkT.a; poseHuman(k.h, j);
      if (Math.abs(s) > 0.93 && Math.random() < dt * 14) { const e = s > 0 ? -1 : 1; ax.set(e * 1.05, 0, 0).applyEuler(k.p.rotation).add(k.p.position).applyMatrix4(k.g.matrixWorld); emit(ax.x, 0.08, ax.z, rnd(-0.4, 0.4), rnd(0.3, 0.8), rnd(-0.4, 0.4), 0.14, 0.4); }
    });
  }
  const at = (x, z) => { for (const k of L) { if (k.o && k.o.on && k.o.mio) continue; const dx = x - k.x, dz = z - k.z; if (dx * dx + dz * dz < 5 && Math.abs(dx * Math.cos(k.a) - dz * Math.sin(k.a)) < 0.8) return true; } return false; };
  return { L, tick, at, pon, postura };
})();
CRUCE.pon('velero', 2.2, 7, null, () => KET.S);
window.__mov = (x, z) => KET.isSelf() ? null : KET.inHull(x, z, 0.4) && !KET.on.v ? 'el velero' : PIR.at(x, z) ? 'una piragua' : null;
window.__KET = KET;
PLACES.push(KET.PLV); bigEl.querySelector('.bmP').insertAdjacentHTML('beforeend', `<button data-i="${PLACES.length - 1}">${KET.PLV[0]}</button>`);
ACT.ketch = { paso: dt => KET.step(dt), mando: 'TIMÓN', musica: 'sup', marcador: () => marca(KET.hud()) };   // su ficha (actividades.js)
