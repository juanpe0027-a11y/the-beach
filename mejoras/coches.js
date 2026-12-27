'use strict';
// LOS COCHES APARCADOS. Pieza de los gráficos nuevos: se carga detrás de graficos.js.
// Tres carrocerías curvas (compacto, familiar y todoterreno). Solo se dibujan así los que están cerca de la cámara; de lejos quedan los de siempre.
// Cada coche es una sola malla: el color de la chapa, el brillo y el metal van en cada vértice.
(() => {
  //            color (lineal)            chapa  rugosidad  metal
  const M = {
    chapa: [1, 1, 1, 1, 0.26, 0.12], cristal: [0.012, 0.017, 0.02, 0, 0.05, 0], negro: [0.018, 0.019, 0.021, 0, 0.62, 0], brillo: [0.012, 0.012, 0.014, 0, 0.14, 0], junta: [0.01, 0.01, 0.011, 0, 0.9, 0],
    faro: [0.3, 0.34, 0.37, 0, 0.06, 0.55], rojo: [0.36, 0.008, 0.008, 0, 0.12, 0], goma: [0.022, 0.022, 0.024, 0, 0.92, 0], llanta: [0.46, 0.48, 0.5, 0, 0.32, 0.75], disco: [0.09, 0.09, 0.1, 0, 0.6, 0.4], placa: [0.8, 0.8, 0.77, 0, 0.5, 0],
  };
  class Malla {
    constructor() { this.p = []; this.n = []; this.c = []; this.m = []; }
    v(p, n, m) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.c.push(m[0], m[1], m[2]); this.m.push(m[3], m[4], m[5]); }
    tri(a, b, c, m) {   // a, b, c = [punto, normal]; se ordena para que mire hacia su normal
      const u = b[0].clone().sub(a[0]), w = c[0].clone().sub(a[0]).cross(u).negate(); if (w.lengthSq() < 1e-12) return; if (w.dot(a[1]) + w.dot(b[1]) + w.dot(c[1]) < 0) [b, c] = [c, b]; for (const q of [a, b, c]) this.v(q[0], q[1], m);
    }
    // una superficie dada por una rejilla de puntos; mat(i, j) dice de qué es cada cuadro. Se hace también su reflejo en el otro costado
    piel(R, mat, cen, eje) {
      const I = R.length, J = R[0].length, N = R.map((f, i) => f.map((p, j) => {
        if (eje && j === J - 1) return eje(p);
        const a = R[Math.min(I - 1, i + 1)][j].clone().sub(R[Math.max(0, i - 1)][j]), b = f[Math.min(J - 1, j + 1)].clone().sub(f[Math.max(0, j - 1)]), n = a.cross(b); if (n.lengthSq() < 1e-14) n.copy(p).sub(cen); if (Math.abs(p.z) < 1e-4) n.z = 0; n.normalize(); return n.dot(p.clone().sub(cen)) < 0 ? n.negate() : n;
      }));
      for (const s of [1, -1]) { const q = (i, j) => [V3(R[i][j].x, R[i][j].y, R[i][j].z * s), V3(N[i][j].x, N[i][j].y, N[i][j].z * s)]; for (let i = 0; i < I - 1; i++) for (let j = 0; j < J - 1; j++) { const m = mat(i, j); if (!m) continue; const a = q(i, j), b = q(i + 1, j), c = q(i + 1, j + 1), d = q(i, j + 1); this.tri(a, b, c, m); this.tri(a, c, d, m); } }
    }
    pieza(g, m, pos = [0, 0, 0], rot = [0, 0, 0], esc = [1, 1, 1]) {
      g = g.index ? g.toNonIndexed() : g.clone(); g.applyMatrix4(new T.Matrix4().compose(V3(...pos), new T.Quaternion().setFromEuler(new T.Euler(...rot)), V3(...esc))); const P = g.attributes.position, N = g.attributes.normal;
      for (let i = 0; i < P.count; i++) this.v({ x: P.getX(i), y: P.getY(i), z: P.getZ(i) }, { x: N.getX(i), y: N.getY(i), z: N.getZ(i) }, m);
    }
    hecha() { const g = new T.BufferGeometry(); for (const [k, a] of [['position', this.p], ['normal', this.n], ['color', this.c], ['aMat', this.m]]) g.setAttribute(k, new T.Float32BufferAttribute(a, 3)); return g; }
  }
  // curva suave que pasa por unos puntos
  const curva = P => x => { if (x <= P[0][0]) return P[0][1]; let i = 0; while (i < P.length - 2 && x > P[i + 1][0]) i++; const [x0, y0] = P[i], [x1, y1] = P[i + 1], k = clamp((x - x0) / (x1 - x0), 0, 1), s = j => { const a = P[Math.max(0, j - 1)], b = P[Math.min(P.length - 1, j + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); }, h = x1 - x0, k2 = k * k, k3 = k2 * k; return (2 * k3 - 3 * k2 + 1) * y0 + (k3 - 2 * k2 + k) * h * s(i) + (3 * k2 - 2 * k3) * y1 + (k3 - k2) * h * s(i + 1); };

  const LIG = IS_MOBILE, Q = (a, b) => LIG ? b : a;   // Q(ordenador, móvil)
  function rueda(G, e, x, y, z, s) {   // s: de qué lado
    const r = e.r;
    const goma = new T.LatheGeometry([[0.66, -0.5], [0.93, -0.5], [0.99, -0.36], [1, 0], [0.99, 0.36], [0.93, 0.5], [0.66, 0.5]].map(p => new T.Vector2(p[0] * r, p[1] * e.rw)), Q(26, 16)); goma.rotateX(Math.PI / 2);
    const f = z + s * e.rw * 0.34; G.pieza(goma, M.goma, [x, y, z]); G.pieza(new T.CylinderGeometry(r * 0.68, r * 0.68, 0.02, Q(22, 12)), M.disco, [x, y, z + s * e.rw * 0.14], [Math.PI / 2, 0, 0]); G.pieza(new T.TorusGeometry(r * 0.66, r * 0.045, Q(6, 3), Q(26, 16)), M.llanta, [x, y, z + s * e.rw * 0.44]); G.pieza(new T.CylinderGeometry(r * 0.15, r * 0.17, 0.05, Q(12, 6)), M.llanta, [x, y, f], [Math.PI / 2, 0, 0]);
    for (let k = 0; k < e.radios; k++) { const a = k / e.radios * TAU + x; G.pieza(new T.BoxGeometry(r * 0.56, r * (e.radios > 6 ? 0.075 : 0.17), 0.025), M.llanta, [x + Math.cos(a) * r * 0.38, y + Math.sin(a) * r * 0.38, f], [0, 0, a]); }
  }
  function coche(e, parte) {   // entero, o por partes para los que se conducen: 'cuerpo', o la rueda de un lado (-1 o 1)
    const G = new Malla(), { X, hw, r, ej, bajo } = e, arc = r + 0.055, alto = curva(e.hombro), an = x => hw * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x) / X, 8)), 1 / 3.6), CO = X * 0.86;
    if (typeof parte === 'number') { rueda(G, e, 0, 0, 0, parte); return G.hecha(); }
    // ---- el contorno en planta, del centro del morro al centro de la cola
    const xs = new Set(); for (let x = CO; x >= -CO; x -= Q(0.075, 0.2)) xs.add(+x.toFixed(3)); for (const j of e.juntas) for (const d of [-0.007, 0.007]) xs.add(+(j + d).toFixed(3)); for (const w of ej) for (let k = 0; k <= Q(12, 7); k++) xs.add(+(w + arc * Math.cos(k / Q(12, 7) * Math.PI)).toFixed(3));
    const lado = [...xs].sort((a, b) => b - a).filter((x, i, L) => !i || L[i - 1] - x > 0.006), PL = [], punta = z => X * Math.pow(Math.max(0, 1 - Math.pow(z / hw, 3.6)), 1 / 8);
    const EQ = Q(13, 7); for (let i = 0; i <= EQ; i++) { const z = an(CO) * i / EQ; PL.push([punta(z), z]); } for (const x of lado) if (Math.abs(x) < CO - 0.004) PL.push([x, an(x)]); for (let i = EQ; i >= 0; i--) { const z = an(CO) * i / EQ; PL.push([-punta(z), z]); }
    const suelo = x => { let y = bajo + 0.05 * smooth(X - 0.5, X, Math.abs(x)); for (const w of ej) { const d = Math.abs(x - w); if (d < arc) y = Math.max(y, r + Math.sqrt(arc * arc - d * d)); } return y; };
    const NB = Q(13, 9), RED = Q(3, 2), TAP = Q(4, 2), piel = PL.map(([x, z], i) => {
      const a = PL[Math.max(0, i - 1)], b = PL[Math.min(PL.length - 1, i + 1)]; let nx = -(b[1] - a[1]), nz = b[0] - a[0]; const l = Math.hypot(nx, nz) || 1; nx = Math.sign(x || 1) * Math.abs(nx / l); nz = Math.abs(nz / l); if (i === 0) { nx = 1; nz = 0; } if (i === PL.length - 1) { nx = -1; nz = 0; }
      const h = alto(x), y0 = suelo(x), fin = smooth(X * 0.8, X * 0.97, Math.abs(x)), F = [], en = (y, o) => V3(x + nx * o, y, Math.max(0, z + nz * o));
      const vuelo = y => { const k = (y - e.medio) / (y > e.medio ? h - e.medio : e.medio - bajo); let o = k > 0 ? -(0.05 + 0.07 * fin) * k * k : -(0.045 + 0.03 * fin) * k * k; for (const w of ej) o += 0.022 * Math.exp(-(((Math.hypot(x - w, y - r) - arc - 0.02) / 0.06) ** 2)) * (1 - fin); return o + 0.012 * (1 - fin) * Math.exp(-(((y - e.nervio) / 0.022) ** 2)); };   // nervio: la línea marcada del costado
      for (let j = 0; j <= NB; j++) { const y = lerp(y0, h - 0.045, j / NB); F.push(en(y, vuelo(y))); }
      const o = vuelo(h - 0.045); for (let j = 1; j <= RED; j++) { const t = j / RED * Math.PI / 2; F.push(en(h - 0.045 + 0.045 * Math.sin(t), o - 0.06 * (1 - Math.cos(t)))); }
      const q = F[F.length - 1], cx = clamp(x, -X + 0.42, X - 0.42); for (let j = 1; j <= TAP; j++) { const t = j / TAP, X2 = lerp(q.x, cx, t); F.push(V3(X2, lerp(q.y, alto(X2), t) + 0.028 * (1 - (1 - t) ** 2), q.z * (1 - t))); }
      return F;
    });
    const esJunta = i => { const x = (PL[i][0] + PL[i + 1][0]) / 2; return PL[i][0] - PL[i + 1][0] < 0.02 && e.juntas.some(j => Math.abs(j - x) < 0.006); };
    G.piel(piel, (i, j) => {
      const a = piel[i][j], b = piel[i + 1][j + 1], y = (a.y + b.y) / 2, z = (a.z + b.z) / 2, x = (a.x + b.x) / 2, frente = x > X * 0.8, cola = x < -X * 0.8; if (j >= NB) return M.chapa;
      if (esJunta(i) && y > bajo + 0.12) return M.junta;
      const fila = Y => Math.round((Y - bajo - 0.05) / (alto(Math.sign(x) * X) - 0.095 - bajo) * NB); const f = e.luz; if (frente) { const a0 = NB - 4, zi = piel[i][j].z; if (j >= a0 && j < NB - 1 && zi > f[2]) return j === a0 || zi < f[2] + 0.05 ? M.brillo : M.faro; if (j >= a0 + 1 && j < NB - 1 && e.parrilla) return M.brillo; if (j >= 1 && j < 4 && z < hw * 0.72) return M.negro; if (j < 1) return M.negro; return M.chapa; }
      if (cola) { const t = e.piloto; if (j >= fila(t[0]) && j < Math.min(NB, fila(t[1]) + 1) && z > t[2]) return M.rojo; return j < 2 ? M.negro : M.chapa; }
      if (y < bajo + e.plastico) return M.negro; if (e.plastico > 0.09) for (const w of ej) if (Math.hypot(x - w, y - r) < arc + 0.055) return M.negro; return M.chapa;
    }, V3(0, 0.6, 0), p => V3(-(alto(p.x + 0.03) - alto(p.x - 0.03)) / 0.06, 1, 0).normalize());

    // ---- el habitáculo: cristales, montantes y techo en una sola piel
    const [xa, xb, xc, xd] = e.cab, [wb, wt] = e.an, yt = e.techo, C = []; { const p = [], A = Q(9, 4), TE = Q(26, 14); for (let i = 0; i <= A; i++) p.push([1, i / A * 0.8]); for (let i = 1; i < 6; i++) { const t = i / 6 * Math.PI / 2; p.push([1 - 0.09 * (1 - Math.cos(t)), 0.8 + 0.2 * Math.sin(t)]); } for (let i = 0; i <= TE; i++) p.push([0.91 - 1.82 * i / TE, 1]); for (let i = 5; i > 0; i--) { const t = i / 6 * Math.PI / 2; p.push([-1 + 0.09 * (1 - Math.cos(t)), 0.8 + 0.2 * Math.sin(t)]); } for (let i = A; i >= 0; i--) p.push([-1, i / A * 0.8]); C.push(...p); }
    const filas = [0, 0.05, 0.3, 0.6, 0.86, 0.93], cab = C.map(([u, w]) => {
      const F = [], P = v => { const x = lerp((xa + xd) / 2 + u * (xa - xd) / 2, (xb + xc) / 2 + u * (xb - xc) / 2, v), z = w * lerp(wb, wt, v), g = 0.022 * Math.sin(v * Math.PI); return V3(x + g * u * (w < 0.95 ? 2.2 : 0), lerp(alto(clamp(x, -X, X)) - 0.02, yt - 0.05, v), z + g * w); };
      for (const v of filas) F.push(P(v)); const q = P(1), cx = (xb + xc) / 2, k = lerp(0.96, 1, 0); F.push(q); F.push(V3(lerp(q.x, cx, 0.035), yt - 0.018, q.z * 0.965)); F.push(V3(lerp(q.x, cx, 0.09), yt, q.z * 0.91 * k)); for (const t of [0.3, 0.65, 1]) F.push(V3(lerp(q.x, cx, 0.09 + 0.6 * t), yt + 0.03 * (1 - (1 - t) ** 2), q.z * 0.91 * (1 - t))); return F;
    });
    G.piel(cab, (i, j) => {
      if (j >= 5) return M.chapa; const u = (C[i][0] + C[i + 1][0]) / 2, w = (C[i][1] + C[i + 1][1]) / 2; if (j === 0) return M.negro; if (Math.abs(u) > 0.9 && w > 0.8 && w < 0.999) return u > 0 ? M.chapa : M.chapa; if (w > 0.99) { if (u < e.trasero) return M.chapa; if (e.mont.some(m => Math.abs(u - m) < 0.036)) return M.brillo; }
      return j === 4 && w < 0.99 ? M.brillo : M.cristal;
    }, V3((xa + xd) / 2, 0.8, 0));

    // ---- bajos, ruedas, retrovisores, tiradores, matrículas y barras
    G.pieza(new T.BoxGeometry(X * 1.66, 0.4, hw * 2 - 0.52), M.junta, [0, bajo + 0.22, 0]); const caja = LIG ? (a, b, c) => new T.BoxGeometry(a, b, c) : COCHES.rb;
    if (parte !== 'cuerpo') for (const x of ej) for (const s of [-1, 1]) rueda(G, e, x, r, s * (hw - e.rw / 2 - 0.02), s);
    const bola = new T.SphereGeometry(1, Q(14, 8), Q(10, 6)); for (const s of [-1, 1]) {
      const x = xa - 0.28, y = alto(x) + 0.09; G.pieza(bola, M.chapa, [x, y, s * (hw + 0.075)], [0, s * 0.18, 0], [0.075, 0.068, 0.115]); G.pieza(caja(0.05, 0.025, 0.12, 0.01), M.negro, [x + 0.01, y - 0.05, s * (hw - 0.02)]); G.pieza(caja(0.012, 0.1, 0.17, 0.004), M.cristal, [x - 0.068, y, s * (hw + 0.075)], [0, s * 0.18, 0]);
      for (const t of e.tiradores) G.pieza(caja(0.17, 0.024, 0.03, 0.01), M.chapa, [t, e.nervio + 0.045, s * (an(t) + 0.002)]); if (e.barras) G.pieza(caja(Math.abs(xb - xc) * 0.9, 0.028, 0.03, 0.01), M.negro, [(xb + xc) / 2, yt + 0.035, s * wt * 0.84]);
    }
    for (const [s, y] of [[1, bajo + 0.24], [-1, e.placa]]) { G.pieza(caja(0.014, 0.115, 0.52, 0.004), M.placa, [s * (X + 0.012), y, 0]); }
    G.pieza(bola, M.brillo, [xc + 0.12, yt + 0.045, 0], [0, 0, -0.35], [0.075, 0.022, 0.02]);   // la antena
    return G.hecha();
  }
  const FICHAS = [
    { X: 2.0, hw: 0.88, r: 0.315, rw: 0.205, ej: [1.24, -1.27], bajo: 0.2, medio: 0.52, nervio: 0.74, plastico: 0.05, hombro: [[-2, 0.93], [-1.7, 0.99], [-0.8, 0.965], [0.3, 0.935], [1.0, 0.9], [1.5, 0.82], [1.85, 0.72], [2, 0.66]], cab: [1.12, 0.24, -1.42, -1.84], an: [0.8, 0.585], techo: 1.46, trasero: -0.66, mont: [0.06], juntas: [0.78, -0.3, -0.98], tiradores: [-0.16, -0.86], luz: [0.6, 0.72, 0.42], parrilla: false, piloto: [0.74, 0.92, 0.5], placa: 0.62, radios: 10 },
    { X: 2.25, hw: 0.9, r: 0.325, rw: 0.215, ej: [1.36, -1.38], bajo: 0.19, medio: 0.52, nervio: 0.73, plastico: 0.05, hombro: [[-2.25, 0.93], [-1.9, 0.99], [-0.8, 0.96], [0.3, 0.925], [1.0, 0.89], [1.6, 0.81], [2.05, 0.71], [2.25, 0.64]], cab: [1.16, 0.26, -1.68, -2.08], an: [0.82, 0.6], techo: 1.47, trasero: -0.84, mont: [0.12, -0.48], juntas: [0.82, -0.26, -1.08], tiradores: [-0.12, -0.94], luz: [0.59, 0.7, 0.4], parrilla: true, piloto: [0.73, 0.89, 0.38], placa: 0.6, radios: 5, barras: true },
    { X: 2.18, hw: 0.94, r: 0.36, rw: 0.235, ej: [1.32, -1.34], bajo: 0.27, medio: 0.64, nervio: 0.88, plastico: 0.16, hombro: [[-2.18, 1.04], [-1.85, 1.13], [-0.8, 1.1], [0.3, 1.075], [1.0, 1.05], [1.6, 0.98], [2.0, 0.87], [2.18, 0.79]], cab: [1.14, 0.34, -1.56, -1.98], an: [0.86, 0.65], techo: 1.67, trasero: -0.76, mont: [0.1, -0.46], juntas: [0.82, -0.24, -1.04], tiradores: [-0.1, -0.92], luz: [0.74, 0.86, 0.46], parrilla: true, piloto: [0.84, 1.02, 0.52], placa: 0.72, radios: 5, barras: true },
  ], MODELOS = FICHAS.map(e => coche(e));
  const mat = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: 1.15 });
  mat.onBeforeCompile = sh => {   // el color de cada coche solo tiñe la chapa
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aMat; varying vec2 vRM;').replace('#include <color_vertex>', 'vColor = vec4(color, 1.0); vRM = aMat.yz;\n#ifdef USE_INSTANCING_COLOR\n vColor.rgb *= mix(vec3(1.0), instanceColor.rgb, aMat.x);\n#endif');
    if (!/varying vec4 vColor|vec4 vColor/.test(T.ShaderChunk.color_pars_vertex)) sh.vertexShader = sh.vertexShader.replace('vColor = vec4(color, 1.0);', 'vColor = color;').replace('vColor.rgb *=', 'vColor *=');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRM;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vRM.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vRM.y;');
  };

  MAQ.taller = { Malla, curva, mat };   // para las demás piezas (vehiculos.js)

  // ---- dónde están: se leen de los que ya hay; los cercanos se cambian por los nuevos
  const buenos = URB.near.filter(q => q[0].material.clearcoat === 0.6).map(q => q[0]), geos = [...new Set(buenos.map(m => m.geometry))].sort((a, b) => { const l = g => { g.computeBoundingBox(); return g.boundingBox.max.y; }; return l(a) - l(b); }), todos = new Map(), A = new T.Matrix4(), K = m => m.elements[12].toFixed(1) + '_' + m.elements[14].toFixed(1);
  for (const m of buenos) { const tipo = geos.indexOf(m.geometry); for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, A); const c = new T.Color(1, 1, 1); if (m.instanceColor) m.getColorAt(i, c); todos.set(K(A), { tipo, M: A.clone(), c, en: [[m, i]], x: A.elements[12], z: A.elements[14], cerca: false }); } }
  world.traverse(o => { if (!o.isInstancedMesh || buenos.includes(o) || o.material.roughness !== 0.5 || o.material.metalness !== 0.1) return; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, A); const q = todos.get(K(A)); if (q) q.en.push([o, i]); } });
  const L = [...todos.values()], CABEN = 70, LEJOS = IS_MOBILE ? 42 : 62, NADA = new T.Matrix4().makeScale(0, 0, 0), nuevos = MODELOS.map(g => { const m = new T.InstancedMesh(g, mat, CABEN); m.setColorAt(0, new T.Color(1, 1, 1)); m.count = 0; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; world.add(m); return m; });
  let si = false; function reparte() {
    const p = camera.position, d = si ? LEJOS : 0, n = [0, 0, 0], sucio = new Set();
    for (const q of L) { const e = Math.hypot(q.x - p.x, q.z - p.z), c = si && !q.fuera && p.y < 60 && e < d + (q.cerca ? 4 : 0) && n[q.tipo] < CABEN; if (c) { const m = nuevos[q.tipo]; m.setMatrixAt(n[q.tipo], q.M); m.setColorAt(n[q.tipo]++, q.c); } if (c !== q.cerca) { q.cerca = c; for (const [m, i] of q.en) { m.setMatrixAt(i, c ? NADA : q.M); sucio.add(m); } } }
    nuevos.forEach((m, i) => { m.count = n[i]; m.visible = n[i] > 0; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; }); for (const m of sucio) m.instanceMatrix.needsUpdate = true;
  }
  setInterval(() => { if (si) reparte(); }, 250); MAQ.al(n => { si = n > 0; reparte(); });
  // para los que se conducen (aparcados.js): sus piezas sueltas, y quitar o volver a poner el dibujado
  const PIEZAS = [];
  MAQ.autos = {
    mat,
    modelo: k => PIEZAS[k] ||= (e => ({ cuerpo: coche(e, 'cuerpo'), ruedas: [coche(e, -1), coche(e, 1)], ej: e.ej, r: e.r, z: e.hw - e.rw / 2 - 0.02 }))(FICHAS[k]),
    quita(x, z, fuera) {
      const q = todos.get(x.toFixed(1) + '_' + z.toFixed(1));
      if (!q) return false;
      q.fuera = fuera;
      q.cerca = false;
      for (const [m, i] of q.en) { m.setMatrixAt(i, fuera ? NADA : q.M); m.instanceMatrix.needsUpdate = true; }
      if (si) reparte();
      return true;
    },
  };
  MAQ.info.coches = { total: L.length, tipos: geos.length, triangulos: MODELOS.map(g => g.attributes.position.count / 3), lista: L };
})();
