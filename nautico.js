'use strict';
// =====================================================================================
//  EL NÁUTICO: Puerto Siles por dentro, con las medidas de verdad. Muelles de hormigón a plomo con sus norays, los cinco
//  pantalanes por los que se puede andar, los barcos amarrados como en la foto aérea, el varadero con su grúa y el
//  pantalán de la barca de wake (la barca y el wake están en wake.js).
// =====================================================================================
const NAUT = { boats: [], g: new T.Group() }; world.add(NAUT.g);
{
  let sd = 77; const rn = (a = 0, b = 1) => { sd = (sd * 16807) % 2147483647; return a + (b - a) * sd / 2147483647; };   // azar propio: no mueve lo demás del mapa
  const conc = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#b9b4a8'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = 150 + rn(0, 60) | 0; c.fillStyle = `rgba(${v},${v - 4},${v - 14},.35)`; c.fillRect(rn(0, w), rn(0, h), rn(1, 5), rn(1, 4)); } c.strokeStyle = 'rgba(70,66,58,.5)'; c.lineWidth = 2; c.strokeRect(1, 1, w - 2, h - 2); }, { repeat: true });
  const planks = canvasTex(256, 256, (c, w, h) => { for (let i = 0; i < 16; i++) { const v = rn(-16, 16); c.fillStyle = `rgb(${158 + v},${136 + v},${106 + v})`; c.fillRect(0, i * 16, w, 15); c.fillStyle = 'rgba(50,38,26,.65)'; c.fillRect(0, i * 16 + 15, w, 1); for (let k = 0; k < 9; k++) { c.fillStyle = `rgba(90,68,44,${rn(0.05, 0.25)})`; c.fillRect(rn(0, w), i * 16 + rn(1, 13), rn(20, 90), 1); } } }, { repeat: true });

  // hormigón: el color de la foto aérea, con grano, manchas y las juntas de las losas cada 5 m
  const slabMat = map => { const m = new T.MeshStandardMaterial({ map, roughness: 0.93, envMapIntensity: 0.6 }); m.userData.muelle = true;   // hormigón: que no le pongan arena (mejoras/graficos.js)
    m.onBeforeCompile = sh => { sh.uniforms.tNoise = U.tNoise; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vG = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG; uniform sampler2D tNoise;').replace('#include <color_fragment>', `#include <color_fragment>
        { float k = 1.0 - smoothstep(20.0, 120.0, length(vG - cameraPosition)); float a = texture2D(tNoise, vG.xz * 0.09).r, b = texture2D(tNoise, vG.xz * 1.7).r;
          float g = dot(diffuseColor.rgb, vec3(0.33)), c = 1.0 - smoothstep(60.0, 260.0, length(vG - cameraPosition));   // de cerca, hormigón: la foto se ve borrosa
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.405, 0.37) + (g - 0.35) * 0.12, 0.88 * c);
          float l = dot(diffuseColor.rgb, vec3(0.33)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(l) * vec3(1.02, 1.0, 0.95), 0.6 + 0.3 * k) * (1.0 + k * ((a - 0.5) * 0.35 + (b - 0.5) * 0.3));
          vec2 q = mat2(0.9914, -0.131, 0.131, 0.9914) * vG.xz / 5.0, f = abs(fract(q) - 0.5); float j = smoothstep(0.494, 0.499, max(f.x, f.y)); diffuseColor.rgb *= 1.0 - 0.45 * j * k; }`); }; return m; };
  // ---- la losa de los muelles, con la foto aérea encima
  for (const P of SILES.s) {
    const t = Math.floor((P.reduce((s, p) => s + p[0], 0) / P.length - TERR.x0) / TILE), G = new Geo(), c = P.map(p => new T.Vector2(p[0], p[1])); if (T.ShapeUtils.area(c) < 0) c.reverse();
    for (const p of c) G.v(p.x, MAR.H, p.y, 0, 1, 0, (p.x - TERR.x0 - t * TILE) / TILE, 1 - (p.y - TERR.z0) / TILE);
    for (const f of T.ShapeUtils.triangulateShape(c, [])) G.i.push(f[0], f[2], f[1]);
    const m = new T.Mesh(G.build(), slabMat(TILES[t])); m.receiveShadow = true; NAUT.g.add(m);
    const W = new Geo(); c.forEach((p, i) => { const q = c[(i + 1) % c.length], k = W.p.length / 3, l = Math.hypot(q.x - p.x, q.y - p.y) || 1, nx = (q.y - p.y) / l, nz = -(q.x - p.x) / l; for (const [a, y, u] of [[q, 0.2, l], [p, 0.2, 0], [p, MAR.H, 0], [q, MAR.H, l]]) W.v(a.x, y, a.y, nx, 0, nz, u / 4, y / 4, 0.8); W.quad(k, k + 1, k + 2, k + 3); });
    NAUT.g.add(new T.Mesh(W.build(), MAT(0xffffff, 0.95, 0, { map: conc, vertexColors: true, side: T.DoubleSide })));
  }
  // ---- la pared del muelle (con la franja de verdín), el canto claro, las defensas de goma y los norays
  {
    const W = new Geo(), q = SILES.q, nor = [], def = [], lamp = [], cap = [];
    for (let i = 0; i < q.length - 1; i++) {
      const [a, b] = q[i], [c, d] = q[i + 1], L = Math.hypot(c - a, d - b), ux = (c - a) / L, uz = (d - b) / L, mx = (a + c) / 2, mz = (b + d) / 2, s = marAt(mx - uz * 1.2, mz + ux * 1.2) === 1 ? 1 : -1, nx = -uz * s, nz = ux * s;   // n: hacia el agua
      for (const [y0, y1, c0, c1] of [[-3, 0.15, [0.16, 0.2, 0.15], [0.2, 0.26, 0.17]], [0.15, 0.6, [0.2, 0.26, 0.17], [0.62, 0.6, 0.54]], [0.6, MAR.H, [0.72, 0.7, 0.65], [0.9, 0.88, 0.83]]]) { const k = W.p.length / 3; for (const [x, z, y, u, e] of [[a, b, y0, 0, c0], [c, d, y0, L, c0], [c, d, y1, L, c1], [a, b, y1, 0, c1]]) W.v(x, y, z, nx, 0, nz, u / 4, y / 4, ...e); W.quad(k, k + 1, k + 2, k + 3); }
      const ry = -Math.atan2(uz, ux); cap.push({ x: mx - nx * 0.3, y: MAR.H + 0.03, z: mz - nz * 0.3, ry, sx: L + 0.3, sy: 1, sz: 1 });
      for (let t = 3; t < L - 2; t += 7) { nor.push({ x: a + ux * t - nx * 0.45, y: MAR.H + 0.14, z: b + uz * t - nz * 0.45 }); def.push({ x: a + ux * (t + 2) + nx * 0.12, y: 1.25, z: b + uz * (t + 2) + nz * 0.12, ry }); }
      if (L > 30) for (let t = 12; t < L; t += 30) { const x = a + ux * t - nx * 3.2, z = b + uz * t - nz * 3.2; lamp.push({ x, y: MAR.H, z, ry: Math.atan2(nx, nz) }); OBST.push([x, z, 0.12]); }
    }
    const w = new T.Mesh(W.build(), MAT(0xffffff, 0.92, 0, { map: conc, vertexColors: true, side: T.DoubleSide })); w.receiveShadow = true; NAUT.g.add(w);
    inst(new T.BoxGeometry(1, 0.14, 0.62), MAT(0xd9d4c8, 0.9), cap, NAUT.g);
    inst(mergeParts([[new T.CylinderGeometry(0.11, 0.15, 0.3, 10), 0xffffff, [0, 0.12, 0]], [new T.CylinderGeometry(0.2, 0.16, 0.1, 10), 0xffffff, [0, 0.3, 0]]]), MAT(0x2b2d30, 0.55, 0.4), nor, NAUT.g);
    inst(new T.BoxGeometry(0.3, 1.5, 0.24), MAT(0x17181a, 0.9), def, NAUT.g);
    lamp.mv = { r: 0.2, ma: 70, tu: 4, al: 0.12 }; inst(mergeParts([[new T.CylinderGeometry(0.06, 0.09, 6.5, 8), 0xcfd3d5, [0, 3.25, 0]], [new T.BoxGeometry(0.1, 0.1, 1.5), 0xcfd3d5, [0, 6.45, 0.6]], [new T.BoxGeometry(0.28, 0.12, 0.62), 0xf2f2ee, [0, 6.4, 1.35]]]), MAT(0xffffff, 0.45, 0.3, { vertexColors: true }), lamp, NAUT.g);
  }

  // ---- los pantalanes: tablero de madera, flotadores, pilotes, pasarela con barandilla y torretas de luz y agua
  {
    const dk = [], side = [], pil = [], tor = [], ramp = [], cle = [];
    MAR.pont.forEach((p, n) => {
      const [tip, root, w] = p, sh = w < 1.5, r = sh ? 3 : 6, ry = -Math.atan2(p.uz, p.ux), at = u => [root[0] + p.ux * u, root[1] + p.uz * u], L = p.L - r, [cx, cz] = at(r + L / 2), sl = Math.hypot(r + 0.4, MAR.H - MAR.P), [rx, rz] = at(r / 2 - 0.1);
      dk.push({ x: cx, y: MAR.P - 0.04, z: cz, ry, sx: L, sy: 1, sz: w }); side.push({ x: cx, y: MAR.P - 0.36, z: cz, ry, sx: L, sy: 1, sz: w - 0.16 });
      { const g = new T.Group(); g.position.set(rx, (MAR.H + MAR.P) / 2 - 0.02, rz); g.rotation.y = ry; NAUT.g.add(g); const a = -Math.atan2(MAR.H - MAR.P, r + 0.4), m = new T.Mesh(mergeParts([[new T.BoxGeometry(sl, 0.09, sh ? 0.9 : 1.5), 0x9d8f78], ...[-1, 1].flatMap(s => [[new T.BoxGeometry(sl, 0.05, 0.05), 0xdfe3e4, [0, 0.95, s * (sh ? 0.43 : 0.73)]], [new T.BoxGeometry(sl, 0.04, 0.04), 0xdfe3e4, [0, 0.5, s * (sh ? 0.43 : 0.73)]], ...[-0.46, -0.15, 0.15, 0.46].map(t => [new T.BoxGeometry(0.05, 0.95, 0.05), 0xdfe3e4, [t * sl, 0.48, s * (sh ? 0.43 : 0.73)]])])]), MAT(0xffffff, 0.6, 0.15, { vertexColors: true })); m.rotation.z = a; m.castShadow = true; g.add(m); }
      for (let u = r + 5; u < p.L; u += sh ? 9 : 17) { const [x, z] = at(u); for (const s of [-1, 1]) pil.push({ x: x - p.uz * s * (w / 2 + 0.16), y: 0, z: z + p.ux * s * (w / 2 + 0.16) }); }
      if (!sh) for (let u = r + 3, k = 0; u < p.L - 1; u += 9, k++) { const [x, z] = at(u), s = k % 2 ? 1 : -1; tor.push({ x: x - p.uz * s * (w / 2 - 0.2), y: MAR.P, z: z + p.ux * s * (w / 2 - 0.2), ry }); }
      for (let u = r + 1.5; u < p.L; u += 3) { const [x, z] = at(u); for (const s of [-1, 1]) cle.push({ x: x - p.uz * s * (w / 2 - 0.1), y: MAR.P + 0.05, z: z + p.ux * s * (w / 2 - 0.1), ry }); }
    });
    const dg = new T.BoxGeometry(1, 0.08, 1), dm = MAT(0xffffff, 0.85, 0, { map: planks });
    dm.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n { vec2 l = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[2].xyz)); vMapUv = vec2(position.z * l.y / 2.2, position.x * l.x / 2.2); }'); };
    inst(dg, dm, dk, NAUT.g, true); inst(new T.BoxGeometry(1, 0.62, 1), MAT(0x77736a, 0.95), side, NAUT.g);
    inst(mergeParts([[new T.CylinderGeometry(0.15, 0.15, 6, 10), 0xffffff, [0, -0.4, 0]], [new T.ConeGeometry(0.17, 0.25, 10), 0xffffff, [0, 2.72, 0]]]), MAT(0xe7e8e4, 0.5, 0.2), pil, NAUT.g, true);
    inst(mergeParts([[new T.BoxGeometry(0.24, 0.9, 0.24), 0xf1f1ee, [0, 0.45, 0]], [new T.BoxGeometry(0.26, 0.14, 0.26), 0x3c78b4, [0, 0.95, 0]], [new T.BoxGeometry(0.02, 0.26, 0.16), 0x2a2d30, [0.13, 0.6, 0]]]), MAT(0xffffff, 0.5, 0, { vertexColors: true }), tor, NAUT.g);
    inst(new T.BoxGeometry(0.34, 0.09, 0.07), MAT(0xb8bdc0, 0.3, 0.8), cle, NAUT.g);
  }

  // =====================================================================================
  //  LOS BARCOS: cuatro clases (velero, crucero, lancha abierta y lancha con su funda). La proa, hacia +Z; a = 1: del color de cada barco
  // =====================================================================================
  const ST = IS_MOBILE ? 7 : 11, WHITE = [0.96, 0.96, 0.94], NAVY = [0.07, 0.12, 0.2];
  class BG { constructor() { this.p = []; this.c = []; this.a = []; this.o = []; }
    tri(a, b, c, col, t) { for (const v of [a, b, c]) { this.p.push(...v); this.c.push(...col); this.a.push(t ? 1 : 0); this.o.push(0, 0, 0); } }
    // aO: de los tubos y cables finos, lo que se aparta cada punto de su eje; con eso se engordan de lejos para que no se rompan en puntitos
    ejes(geo, rot) {
      const q = geo.parameters || {}, r = geo.type === 'CylinderGeometry' ? Math.max(q.radiusTop, q.radiusBottom) : geo.type === 'BoxGeometry' && q.width < 0.03 ? q.width : 1;
      const P = (geo.index ? geo.toNonIndexed() : geo).attributes.position, e = new T.Euler(...rot), v = V3();
      for (let i = 0; i < P.count; i++) { v.set(P.getX(i), 0, P.getZ(i)).applyEuler(e); if (r < 0.1) this.o.push(v.x, v.y, v.z); else this.o.push(0, 0, 0); }
    }
    add(geo, col, pos = [0, 0, 0], rot = [0, 0, 0], sc = [1, 1, 1], t = 0) { this.ejes(geo, rot); const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(new T.Matrix4().compose(V3(...pos), new T.Quaternion().setFromEuler(new T.Euler(...rot)), V3(...sc))); const P = g.attributes.position, k = new T.Color(col); for (let i = 0; i < P.count; i++) { this.p.push(P.getX(i), P.getY(i), P.getZ(i)); this.c.push(k.r, k.g, k.b); this.a.push(t); } return this; }
    build() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('aT', new T.Float32BufferAttribute(this.a, 1)); g.setAttribute('aO', new T.Float32BufferAttribute(this.o, 3)); this.suave(g); return g; }
    // los cascos y las fundas, redondeados: se promedian las caras que casi miran al mismo lado; las esquinas de verdad siguen vivas
    suave(g) {
      g.computeVertexNormals(); const P = g.attributes.position, N = g.attributes.normal, por = new Map(), out = new Float32Array(P.count * 3), v = V3(), w = V3(), s = V3();
      const k = i => [P.getX(i), P.getY(i), P.getZ(i)].map(q => Math.round(q * 500)).join(); for (let i = 0; i < P.count; i++) { const q = k(i); if (!por.has(q)) por.set(q, []); por.get(q).push(i); }
      for (const L of por.values()) for (const i of L) { v.fromBufferAttribute(N, i); s.set(0, 0, 0); for (const j of L) { w.fromBufferAttribute(N, j); if (w.dot(v) > 0.78) s.add(w); } s.normalize().toArray(out, i * 3); }
      g.setAttribute('normal', new T.BufferAttribute(out, 3));
    } }
  function hull(B, L, W, H, o = {}) {   // casco: quilla, flotación, regala y cubierta o bañera
    const R = []; for (let i = 0; i <= ST; i++) { const t = i / ST, f = t < 0.55 ? lerp(o.st ?? 0.86, 1, Math.sin(t / 0.55 * Math.PI / 2)) : Math.pow(1 - Math.pow((t - 0.55) / 0.45, o.sharp ?? 2.1), 0.75), w = Math.max(0.03, W / 2 * f), y = H * (1 + 0.3 * t * t), z = (t - 0.5) * L, zz = z + (t > 0.9 ? (t - 0.9) * L * 0.5 : 0), well = o.w0 !== undefined && t > o.w0 && t < o.w1 ? o.wd : 0.02;
      R.push([[0, -0.4 * (1 - t * t), z], [w * 0.8, 0.1, z], [w * 0.93, H * 0.55 + 0.1, z + (zz - z) * 0.6], [w * 0.97, H * 0.72 + 0.1, z + (zz - z) * 0.75], [w, y, zz], [w * 0.88, y, zz], [w * 0.84, y - well, zz], [0, y - well, zz]]); }
    const cols = [NAVY, WHITE, [1, 1, 1], WHITE, WHITE, [0.86, 0.85, 0.82], [0.8, 0.77, 0.7]];
    for (let i = 0; i < ST; i++) for (let k = 0; k < 7; k++) { const a = R[i][k], b = R[i][k + 1], c = R[i + 1][k + 1], d = R[i + 1][k], m = v => [-v[0], v[1], v[2]], t = k === 2; B.tri(a, d, c, cols[k], t); B.tri(a, c, b, cols[k], t); B.tri(m(a), m(c), m(d), cols[k], t); B.tri(m(a), m(b), m(c), cols[k], t); }
    const S = R[0]; for (let k = 0; k < 4; k++) { const a = S[k], b = S[k + 1], m = v => [-v[0], v[1], v[2]]; B.tri(a, b, m(b), k ? WHITE : NAVY, 0); B.tri(a, m(b), m(a), k ? WHITE : NAVY, 0); }
  }
  const bx = (w, h, d) => new T.BoxGeometry(w, h, d), cy = (a, b, h, n = 6) => new T.CylinderGeometry(a, b, h, n), prism = (w0, w1, h, d0, d1, dz = 0) => { const g = new T.BoxGeometry(1, 1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) > 0; p.setXYZ(i, p.getX(i) * (t ? w1 : w0), (p.getY(i) + 0.5) * h, p.getZ(i) * (t ? d1 : d0) + (t ? dz : 0)); } return g; };
  const outb = (B, y, z, s = 1) => { B.add(prism(0.4 * s, 0.34 * s, 0.6 * s, 0.6 * s, 0.5 * s), 0x1b1d20, [0, y, z]); B.add(bx(0.14, 1.1, 0.24), 0x2b2e32, [0, y - 0.5, z]); };
  const rail = (B, L, W, H) => { for (const s of [-1, 1]) { B.add(cy(0.02, 0.02, L * 0.3, 4), 0xd8dcdf, [s * W * 0.3, H * 1.25 + 0.55, L * 0.27], [Math.PI / 2 - 0.02, 0, -s * -0.33]); for (const t of [0.13, 0.27, 0.4]) B.add(cy(0.018, 0.018, 0.55, 4), 0xd8dcdf, [s * W * (0.47 - t * 0.62), H * 1.2 + 0.28, L * t]); } };
  const KIND = {
    vela: (() => { const B = new BG(), L = 10, W = 3.2, H = 1.05; hull(B, L, W, H, { sharp: 1.8, st: 0.72, w0: 0.03, w1: 0.3, wd: 0.5 });
      B.add(prism(1.9, 1.5, 0.5, 4.2, 3.6, -0.15), 0xf4f3ee, [0, H * 1.04, 0.7]); for (const s of [-1, 1]) B.add(bx(0.03, 0.2, 2.9), 0x18222b, [s * 0.88, H + 0.32, 0.6], [0, 0, s * 0.38]);
      B.add(cy(0.055, 0.075, 13.2, 6), 0xc9ced1, [0, 7.6, 0.95]); B.add(bx(1.7, 0.05, 0.07), 0xc9ced1, [0, 7.4, 0.95]); B.add(bx(1.2, 0.05, 0.07), 0xc9ced1, [0, 10.6, 0.95]);
      B.add(cy(0.2, 0.13, 4, 7), 0xffffff, [0, 2.45, -1.15], [Math.PI / 2, 0, 0], [1, 1, 1.25], 1);   // la vela, recogida en la botavara con su funda
      B.add(cy(0.06, 0.09, 13.1, 6), 0xf2f0ea, [0, 7.5, 2.95], [-0.315, 0, 0]); for (const s of [-1, 1]) B.add(bx(0.014, 12, 0.014), 0x9aa0a4, [s * 0.72, 7.25, 0.85], [0, 0, s * 0.12]); B.add(bx(0.014, 13.4, 0.014), 0x9aa0a4, [0, 7.6, -1.9], [0.44, 0, 0]);
      B.add(new T.TorusGeometry(0.42, 0.03, 4, 12), 0xc9ced1, [0, 1.35, -3.5]); B.add(prism(2, 1.7, 0.75, 1.1, 0.7, 0.1), 0xffffff, [0, H + 0.35, -1.5], [0, 0, 0], [1, 1, 1], 1); rail(B, L, W, H); return { g: B.build(), L, W }; })(),
    crucero: (() => { const B = new BG(), L = 9.4, W = 3.3, H = 1.25; hull(B, L, W, H, { w0: 0.04, w1: 0.3, wd: 0.6 });
      B.add(prism(2.6, 2.1, 1.25, 4.6, 2.7, -0.5), 0xf7f6f2, [0, H, 0.3]); B.add(prism(2.52, 2.2, 0.62, 4.2, 3.1, -0.42), 0x141d25, [0, H + 0.45, 0.32]); B.add(bx(2.3, 0.1, 3.5), 0xf7f6f2, [0, H + 1.32, -0.55]);
      B.add(prism(1.9, 1.7, 0.45, 1.9, 1.5, -0.1), 0xf0efea, [0, H + 1.36, -0.4]); B.add(prism(1.7, 1.5, 0.34, 0.3, 0.1, -0.2), 0x26333d, [0, H + 1.8, 0.4]); B.add(bx(2.3, 0.08, 1.5), 0xffffff, [0, H + 1.3, -2.6], [0.06, 0, 0], [1, 1, 1], 1); for (const s of [-1, 1]) B.add(cy(0.03, 0.03, 1.6, 5), 0xd8dcdf, [s * 1.05, H + 0.55, -3.2]);
      B.add(bx(2.1, 0.42, 0.55), 0xf3f1ea, [0, H - 0.3, -3.9]); B.add(bx(2.9, 0.1, 0.7), 0xa98a62, [0, 0.45, -5]); B.add(cy(0.02, 0.02, 2.2, 4), 0xe5e8ea, [0.5, H + 2.4, -1.1], [-0.2, 0, 0]); rail(B, L, W, H); return { g: B.build(), L, W }; })(),
    lancha: (() => { const B = new BG(), L = 6.4, W = 2.4, H = 0.85; hull(B, L, W, H, { w0: 0.06, w1: 0.72, wd: 0.5 });
      B.add(prism(0.8, 0.66, 0.85, 0.8, 0.6), 0xf4f3ee, [0, 0.42, 0.1]); B.add(prism(0.8, 0.62, 0.42, 0.06, 0.05, -0.18), 0x33424d, [0, 1.25, 0.36]); B.add(bx(0.9, 0.45, 0.42), 0xe9e4d8, [0, 0.62, -0.85]); B.add(bx(1.7, 0.4, 0.45), 0xe9e4d8, [0, 0.62, -2.35]);
      B.add(bx(1.9, 0.07, 1.8), 0xffffff, [0, 2.2, -0.3], [0.03, 0, 0], [1, 1, 1], 1); for (const s of [-1, 1]) for (const z of [-1, 0.45]) B.add(cy(0.022, 0.022, 1.45, 4), 0xd8dcdf, [s * 0.9, 1.47, z]); outb(B, 0.95, -3.45); return { g: B.build(), L, W }; })(),
    funda: (() => { const B = new BG(), L = 6.2, W = 2.35, H = 0.85; hull(B, L, W, H);   // con la funda puesta, tensa sobre un caballete
      const n = 6, R = []; for (let i = 0; i <= n; i++) { const t = 0.02 + 0.93 * i / n, f = t < 0.55 ? lerp(0.88, 1, t / 0.55) : Math.pow(1 - Math.pow((t - 0.55) / 0.45, 2.1), 0.75), z = (t - 0.5) * L + (t > 0.9 ? 0.15 : 0), y = H * (1 + 0.3 * t * t); R.push([[W / 2 * f * 1.02, y + 0.01, z], [W / 4 * f, y + 0.3 + 0.32 * Math.sin(Math.PI * clamp(t * 1.1, 0, 1)), z], [0, y + 0.34 + 0.5 * Math.sin(Math.PI * clamp(t * 1.1, 0, 1)), z]]); }
      const one = [1, 1, 1]; for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { const a = R[i][k], b = R[i][k + 1], c = R[i + 1][k + 1], d = R[i + 1][k], m = v => [-v[0], v[1], v[2]]; B.tri(a, d, c, one, 1); B.tri(a, c, b, one, 1); B.tri(m(a), m(c), m(d), one, 1); B.tri(m(a), m(b), m(c), one, 1); } B.tri(R[0][0], R[0][1], [-R[0][1][0], R[0][1][1], R[0][1][2]], one, 1); B.tri(R[0][0], [-R[0][1][0], R[0][1][1], R[0][1][2]], [-R[0][0][0], R[0][0][1], R[0][0][2]], one, 1); outb(B, 0.95, -3.35); return { g: B.build(), L, W }; })(),
  };
  // ---- dónde va cada uno: [puntos, separación, largo mínimo y máximo, qué clases, lado]
  const put = (x, z, ux, uz, len, kind, y = 0.02) => {   // u: hacia la proa
    const K = KIND[kind], s = len / K.L, blue = ['#23508f', '#1d4684', '#2a5fa6', '#23508f', '#1b3358', '#8f2a2c', '#d9d4c6', '#3a3f45', '#2f6f73'][Math.floor(rn(0, 9))];
    if (y < 1) { if (marAt(x, z) !== 1) return; if (MAR.sil4.en(x, z, len) || MAR.pes.en(x, z) || MAR.buc.en(x, z)) { rn(-0.025, 0.025); return; } MAR.stamp(x, z, ux, uz, len, K.W * s, 4); }
    NAUT.boats.push({ kind, x, y, z, ry: Math.atan2(ux, uz) + rn(-0.025, 0.025), s, c: blue, L: len, W: K.W * s, ux, uz });
  };
  const pick = m => { let r = rn(0, 1); for (const k in m) { if ((r -= m[k]) < 0) return k; } return 'lancha'; };
  const row = (a, b, step, l0, l1, mix, side, off, r0 = 1, gap = 0.13) => {   // barcos atravesados a una línea: a → b, por el lado «side»
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, nx = -uz * side, nz = ux * side;
    for (let t = r0 + step / 2; t < L - 0.8; t += step) { if (rn() < gap) { if (rn() < 0.5) t += step * rn(0.5, 2); continue; } const k = pick(mix), len = lerp(l0, l1, rn()) * (k === 'vela' ? 1.12 : 1), d = off + len / 2 + 0.5, f = rn() < 0.8 ? 1 : -1; put(a[0] + ux * t + nx * d, a[1] + uz * t + nz * d, nx * f, nz * f, len, k); }
  };
  const P = MAR.pont, DEEP = { vela: 0.5, crucero: 0.42, lancha: 0.08 }, MED = { vela: 0.3, crucero: 0.35, lancha: 0.2, funda: 0.15 }, SMALL = { crucero: 0.12, lancha: 0.5, funda: 0.38 };
  for (const [i, st, l0, l1, mx] of [[0, 3.3, 6.6, 8.6, MED], [1, 3.4, 7, 9, MED], [2, 3.2, 6.4, 8, MED], [3, 2.9, 5.6, 7, SMALL], [4, 4.1, 9, 10.8, DEEP]]) for (const s of [-1, 1]) row(P[i][1], P[i][0], st, l0, l1, mx, s, 1.1, i === 4 && s === 1 ? 16 : 6.5);
  const Q = SILES.q, dir = (i, j, o = 0) => [Q[i], Q[j]];
  row(Q[12], Q[13], 2.9, 5.2, 6.4, SMALL, 1, 0.3, 3);                       // muelle de poniente
  row(Q[16], [-648, -217.4], 4.6, 9, 11, { vela: 0.6, crucero: 0.4 }, 1, 0.4, 5, 0.06); put(-636.5, -211.8, 0.13, 0.99, 11, 'crucero'); put(-618, -214.4, 0.13, 0.99, 11.5, 'vela');   // el dique
  row([-562, -65.4], Q[11], 3.5, 6, 7.4, MED, -1, 0.3, 1, 0.3);             // muelle de tierra
  row(Q[9], Q[10], 2.8, 5, 6.2, SMALL, 1, 0.3, 1, 0.2);                      // el costado del varadero
  put(-503, -242, 0.99, -0.14, 13, 'crucero');
  for (const [x, len, k] of [[-566, 8.6, 'vela'], [-558, 7, 'crucero'], [-546, 9, 'crucero'], [-539.5, 9, 'vela'], [-532, 7, 'lancha'], [-525, 7.4, 'vela'], [-518, 6.6, 'funda'], [-510, 6.4, 'lancha'], [-503, 6.4, 'funda'], [-497, 6.6, 'crucero'], [-491, 6.6, 'funda'], [-485, 6.4, 'lancha'], [-479, 6.6, 'crucero']]) { const z = -191.5 - (x + 566) * 0.006; put(x, z, 0.25, 0.968, len, k, MAR.H + 0.95); for (const t of [-2, 2]) OBST.push([x + 0.25 * t, z + t, 1.1]); }   // en seco, en el varadero
  for (const [i, x] of [-618, -611, -604, -597, -590, -583, -577].entries()) { const z = -230.5 - (x + 610) * 0.145; put(x, z, 0.3, 0.954, 4.6, i % 3 ? 'funda' : 'lancha', MAR.H + 0.55); OBST.push([x, z, 1.4]); }   // las lanchas del dique, en sus remolques
  for (const [x, z, len, k] of [[-458, -131, 7, 'crucero'], [-455.4, -126, 7.4, 'vela'], [-454.6, -120.4, 6.4, 'lancha'], [-452.6, -114.8, 6.6, 'funda']]) { put(x, z, -0.985, 0.17, len, k, groundH(x, z) + 0.55); OBST.push([x, z, 1.5]); }   // los que esperan en seco, junto a la escollera
  // caballetes y calzos de los que están en seco
  inst(mergeParts([[bx(0.2, 0.9, 0.5), 0x8a6a48, [0, 0.1, 0]], ...[-1, 1].flatMap(s => [[cy(0.05, 0.05, 1.5, 5), 0x2c5fa0, [s * 0.95, 0.35, 0.9], [0, 0, s * 0.35]], [cy(0.05, 0.05, 1.5, 5), 0x2c5fa0, [s * 0.95, 0.35, -0.9], [0, 0, s * 0.35]]])]), MAT(0xffffff, 0.7, 0.1, { vertexColors: true }), NAUT.boats.filter(b => b.y > 1).map(b => ({ x: b.x, y: b.y > 3 ? MAR.H + 0.35 : b.y - 0.55, z: b.z, ry: b.ry, s: b.L / 8 })), NAUT.g);
  // ---- las mallas: por clases y por zonas, para no dibujar lo que no se ve
  const bm = new T.MeshStandardMaterial({ roughness: 0.32, metalness: 0.03, vertexColors: true, side: T.DoubleSide, envMapIntensity: 0.9 });
  bm.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aT; attribute vec3 aO; uniform float uPx;').replace('#include <color_vertex>', 'vColor.xyz = aT > 0.5 ? instanceColor.xyz : color.xyz;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float lo = length(aO); if (lo > 0.0) {   // nunca más finos que un punto de la pantalla; los cables, además, desaparecen de lejos
          float d = distance((modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz, cameraPosition), m = d * uPx / length(instanceMatrix[0].xyz);
          transformed += aO * (lo < 0.03 && d > 60.0 ? -1.0 : max(0.0, m / lo - 1.0)); }`); sh.uniforms.uPx = PX; };
  const PX = { value: 0.001 }; NAUT.px = () => { PX.value = 0.9 * Math.tan(camera.fov * Math.PI / 360) / (innerHeight * Math.max(1, renderer.getPixelRatio())); };
  const by = {}; for (const b of NAUT.boats) (by[b.kind + (b.x < -625 ? 0 : b.x < -545 ? 1 : 2)] ||= []).push(b);
  for (const k in by) { const m = inst(KIND[k.slice(0, -1)].g, bm, by[k], NAUT.g, !IS_MOBILE); m.receiveShadow = false; }

  // ---- la grúa azul del varadero, las marquesinas blancas y el cartel de la barca de wake
  { const B = [], bl = 0x2458a6; for (const s of [-1, 1]) { for (const e of [-1, 1]) { B.push([bx(0.35, 5.2, 0.35), bl, [e * 2.6, 3, s * 2.9]], [cy(0.55, 0.55, 0.4, 14), 0x1a1b1d, [e * 2.6, 0.55, s * 2.9], [Math.PI / 2, 0, 0]]); } B.push([bx(5.8, 0.45, 0.4), bl, [0, 5.6, s * 2.9]]); } B.push([bx(0.4, 0.5, 6.2), bl, [-2.6, 5.7, 0]], [bx(1.1, 1.3, 0.9), 0xe9e6da, [-2.6, 2.6, 3.4]]); for (const e of [-1, 1]) B.push([bx(0.3, 0.06, 5.6), 0xf0c33a, [e * 1.5, 2.6, 0]], [bx(0.3, 2.9, 0.05), 0xf0c33a, [e * 1.5, 4.1, 2.7]], [bx(0.3, 2.9, 0.05), 0xf0c33a, [e * 1.5, 4.1, -2.7]]);
    const m = new T.Mesh(mergeParts(B), MAT(0xffffff, 0.5, 0.2, { vertexColors: true })); m.position.set(-561.5, MAR.H, -180); m.rotation.y = 0.13; m.castShadow = true; NAUT.g.add(m); for (const [a, b] of [[-2.6, -2.9], [2.6, -2.9], [-2.6, 2.9], [2.6, 2.9]]) OBST.push([-561.5 + a, -180 + b, 0.6]); }
  for (const [x, z, L] of [[-685, -31, 26], [-642, -36.6, 44]]) {
    const g = new T.Group(); g.position.set(x, 2.2, z); g.rotation.y = 0.135; NAUT.g.add(g); const s = new T.Shape(); s.moveTo(-5.6, 0); s.lineTo(-5.6, 0.25); s.quadraticCurveTo(0, 2.4, 5.6, 0.25); s.lineTo(5.6, 0);
    const r = new T.Mesh(new T.ExtrudeGeometry(s, { depth: L, bevelEnabled: false, curveSegments: 10 }), MAT(0xf6f6f3, 0.6, 0, { side: T.DoubleSide })); r.rotation.y = Math.PI / 2; r.position.set(-L / 2, 3.4, 0); r.castShadow = true; g.add(r);
    const ps = []; for (let k = 0; k <= Math.round(L / 6.5); k++) for (const e of [-5.4, 5.4]) { const q = -L / 2 + 0.3 + k * (L - 0.6) / Math.round(L / 6.5); ps.push([cy(0.09, 0.09, 3.5, 8), 0xe4e6e6, [q, 1.75, e]]); OBST.push([x + q * Math.cos(0.135) + e * Math.sin(0.135), z - q * Math.sin(0.135) + e * Math.cos(0.135), 0.15]); }
    g.add(new T.Mesh(mergeParts(ps), MAT(0xffffff, 0.5, 0.2, { vertexColors: true })));
  }
  const sign = (txt, sub, x, z, ry, w = 3.4) => { const g = new T.Group(); g.position.set(x, MAR.H, z); g.rotation.y = ry; NAUT.g.add(g); for (const e of [-1, 1]) box(0.1, 2.9, 0.1, MAT(0xe4e6e6, 0.4, 0.3), e * w * 0.46, 1.45, 0, g); const m = MAT(0xffffff, 0.6, 0, { side: T.DoubleSide, map: canvasTex(768, 256, (c, a, b) => { c.fillStyle = '#121a22'; c.fillRect(0, 0, a, b); c.fillStyle = '#c6f432'; c.fillRect(0, b - 22, a, 22); c.textAlign = 'center'; c.fillStyle = '#fff'; c.font = 'italic 900 104px Arial'; c.fillText(txt, a / 2, 122); c.font = '700 46px Arial'; c.fillStyle = '#c6f432'; c.fillText(sub, a / 2, 192); }) }); for (const f of [0, Math.PI]) { const p = new T.Mesh(new T.PlaneGeometry(w, w / 3), m); p.position.set(0, 2.35, f ? -0.03 : 0.03); p.rotation.y = f; g.add(p); } for (const e of [-1, 1]) OBST.push([x + Math.cos(ry) * e * w * 0.46, z - Math.sin(ry) * e * w * 0.46, 0.12, 1]); suelto(g, { x, y: MAR.H, z }, { r: w * 0.4, ma: 40, tu: 2, al: 0.1 }); };
  {   // ---- el aparcamiento: setos que lo separan del parque, farolas entre las filas y la barrera de la entrada (siempre levantada)
    const N = URBE_DATA.nau, hj = [], fa = []; for (const S of N.seto) for (let i = 0; i < S.length - 1; i++) { const [a, b] = S[i], [c, d] = S[i + 1], L = Math.hypot(c - a, d - b), ry = -Math.atan2(d - b, c - a); for (let t = 0.6; t < L; t += 1.1) { const x = a + (c - a) * t / L, z = b + (d - b) * t / L, k = rn(); if (URB.cls(x, z)) continue; hj.push({ x, y: gH0(x, z) + 0.4, z, ry: ry + k * 0.4, sx: 0.85, sy: 0.6 + 0.25 * k, sz: 0.62, c: [0xc9d9a6, 0xb4c98f, 0xd6cfa0][k * 3 | 0] }); if (hj.length % 2) OBST.push([x, z, 0.55, 1]); } }
    inst(new T.IcosahedronGeometry(0.8, 1), MAT(0x5d7a38, 0.95), hj, NAUT.g);
    fa.mv = { r: 0.2, ma: 70, tu: 4, al: 0.12 }; for (const [x, z] of N.faro) { fa.push({ x, y: gH0(x, z), z, ry: 0.13 }); OBST.push([x, z, 0.16]); }
    inst(mergeParts([[cy(0.22, 0.26, 0.5, 10), 0xb9b4a8, [0, 0.25, 0]], [cy(0.05, 0.09, 7.4, 8), 0x59636b, [0, 3.9, 0]], [bx(0.08, 0.08, 2.4), 0x59636b, [0, 7.5, 0]], [bx(0.3, 0.1, 0.62), 0xf2f2ee, [0, 7.46, 1.25]], [bx(0.3, 0.1, 0.62), 0xf2f2ee, [0, 7.46, -1.25]]]), MAT(0xffffff, 0.45, 0.3, { vertexColors: true }), fa, NAUT.g);
    const B = []; for (const [e, s] of [[-3.7, 1], [3.7, -1]]) { B.push([bx(0.36, 1.05, 0.36), 0xe9b52c, [e, 0.52, 0]]); for (let k = 0; k < 6; k++) B.push([bx(0.07, 0.46, 0.1), k % 2 ? 0xc42a22 : 0xf4f4f0, [e + s * (0.05 + k * 0.05), 1.25 + k * 0.45, 0]]); }
    const m = new T.Mesh(mergeParts(B), MAT(0xffffff, 0.5, 0.1, { vertexColors: true })); m.position.set(-600.3, gH0(-600.3, -16), -16); m.castShadow = true; NAUT.g.add(m); for (const e of [-3.7, 3.7]) OBST.push([-600.3 + e, -16, 0.25]);
  }
  sign('LEVANTE', 'WAKEBOARD · LA BARCA', MAR.dock[1][0] + 4, MAR.dock[1][1] + 1.4, 0.13); sign('NÁUTICO', 'PUERTO DEPORTIVO', -592, -46.6, 0.13, 4.2);
}
// ---- los barcos: de lejos no hacen sombra y, muy lejos, no se dibujan
{
  let n = 0, st = -1; const L = []; NAUT.g.traverse(o => { if (o.isMesh && o.castShadow) L.push(o); });
  NAUT.near = () => { if (n++ % 30) return; NAUT.px(); const d = Math.hypot(R.x + 605, R.z + 150), s = d < 260 ? 0 : d < 1500 ? 1 : 2; if (s === st) return; st = s; for (const o of L) { o.castShadow = s === 0; o.visible = s < 2; } };
}
// ---- el puerto en el mapa grande: pantalanes y barcos
function marDibuja(g, XY, m) {
  const a = XY(MAR.x0, MAR.z0), b = XY(MAR.x0 + 300, MAR.z0 + 240); if (Math.max(a[0], b[0]) < 0 || Math.min(a[0], b[0]) > innerWidth || Math.max(a[1], b[1]) < 0 || Math.min(a[1], b[1]) > innerHeight) return;
  g.lineCap = 'butt'; g.strokeStyle = '#d9d0bd'; for (const p of MAR.pont) { g.lineWidth = Math.max(1, p[2] / m); g.beginPath(); g.moveTo(...XY(...p[0])); g.lineTo(...XY(...p[1])); g.stroke(); }
  if (m > 3) return; g.fillStyle = '#fbfaf6'; g.strokeStyle = 'rgba(20,50,70,.55)'; g.lineWidth = 0.7;
  for (const q of NAUT.boats) { const l = q.L / 2, w = q.W / 2, P = (u, v) => XY(q.x + q.ux * u - q.uz * v, q.z + q.uz * u + q.ux * v); g.beginPath(); g.moveTo(...P(-l, -w)); g.lineTo(...P(l * 0.3, -w)); g.lineTo(...P(l, 0)); g.lineTo(...P(l * 0.3, w)); g.lineTo(...P(-l, w)); g.closePath(); g.fill(); if (m < 1.2) g.stroke(); }
}
