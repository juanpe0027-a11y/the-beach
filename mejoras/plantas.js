'use strict';
// LOS ÁRBOLES. Pieza de los gráficos nuevos: se carga detrás de graficos.js.
// Tres especies en vez de una bola repetida: pino piñonero (copa en sombrilla), árbol de paseo y olmo alto. De cerca, con ramas y movimiento;
// de lejos, una copa irregular con los mismos planos que antes. Y las hojas de las palmeras, más finas.
(() => {
  let s = 99; const az = (a = 0, b = 1) => { s = s * 16807 % 2147483647; return a + (b - a) * s / 2147483647; };

  // ---- dibujos: un ramillete de hojas, otro de agujas de pino, la corteza y la hoja de palmera
  const hoja = (c, x, y, a, l, w, col) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * 0.5, -w, l, 0); c.quadraticCurveTo(l * 0.5, w, 0, 0); c.fill(); c.restore(); };
  const ramo = canvasTex(512, 512, c => {
    c.clearRect(0, 0, 512, 512); c.lineCap = 'round';
    for (let k = 0; k < 15; k++) {
      const a = k / 15 * TAU + az(-0.2, 0.2), L = az(150, 236); let x = 256, y = 256, d = a; const P = []; for (let i = 0; i < 12; i++) { x += Math.cos(d) * L / 12; y += Math.sin(d) * L / 12; d += az(-0.16, 0.16); P.push([x, y, d]); }
      c.strokeStyle = '#4d412f'; c.lineWidth = 3; c.beginPath(); c.moveTo(256, 256); for (const q of P) c.lineTo(q[0], q[1]); c.stroke();
      for (const [X, Y, D] of P) for (const e of [-1, 1]) for (let n = 0; n < 3; n++) { const g = az(112, 225); hoja(c, X + az(-7, 7), Y + az(-7, 7), D + e * az(0.5, 1.25), az(20, 36), az(6, 10), `rgb(${g * 0.72 | 0},${g * 0.92 | 0},${g * 0.44 | 0})`); }
    }
  });
  const agujas = canvasTex(512, 512, c => {
    c.clearRect(0, 0, 512, 512); c.lineCap = 'round';
    for (let k = 0; k < 46; k++) { const r = Math.sqrt(az()) * 188, a = az(0, TAU), X = 256 + Math.cos(a) * r, Y = 256 + Math.sin(a) * r; for (let i = 0; i < 48; i++) { const b = az(0, TAU), l = az(26, 52), g = az(105, 205); c.strokeStyle = `rgb(${g * 0.66 | 0},${g * 0.9 | 0},${g * 0.46 | 0})`; c.lineWidth = az(1.6, 2.8); c.beginPath(); c.moveTo(X, Y); c.lineTo(X + Math.cos(b) * l, Y + Math.sin(b) * l); c.stroke(); } }
  });
  const corteza = canvasTex(256, 512, (c, w, h) => { c.fillStyle = '#7c6a55'; c.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const x = az(0, w), y = az(0, h), l = az(14, 60); c.strokeStyle = az() < 0.6 ? `rgba(48,38,28,${az(0.2, 0.6).toFixed(2)})` : `rgba(172,152,126,${az(0.15, 0.4).toFixed(2)})`; c.lineWidth = az(1.5, 5); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + az(-7, 7), y + l / 2, x + az(-3, 3), y + l); c.stroke(); } }, { repeat: true });
  const palma = canvasTex(256, 1024, (c, w, h) => { c.clearRect(0, 0, w, h); c.lineCap = 'round'; for (let y = 24; y < h - 60; y += 9) { const L = (w / 2 - 8) * Math.pow(Math.sin(Math.PI * clamp(1.02 - y / h, 0, 1)), 0.6) + 5; for (const e of [-1, 1]) { const g = az(140, 232); c.strokeStyle = `rgb(${g * 0.68 | 0},${g * 0.88 | 0},${g * 0.42 | 0})`; c.lineWidth = az(3.6, 5); c.beginPath(); c.moveTo(w / 2, y); c.quadraticCurveTo(w / 2 + e * L * 0.5, y - 26, w / 2 + e * L, y - 34 - az(0, 16)); c.stroke(); } } c.strokeStyle = '#8d9152'; c.lineWidth = 7; c.beginPath(); c.moveTo(w / 2, h); c.lineTo(w / 2, 8); c.stroke(); });

  // las hojas reciben la luz igual por las dos caras y dejan pasar un poco de sol; de cerca se mueven con el viento
  const follaje = (map, viento) => {
    const m = MAT(0xffffff, 0.82, 0, { map, alphaTest: 0.36, side: T.DoubleSide, vertexColors: true, envMapIntensity: 0.7 }); m.alphaToCoverage = true;
    m.onBeforeCompile = sh => {
      sh.uniforms.uTime = U.uTime; if (viento) sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
        { float f = instanceMatrix[3].x * 0.7 + instanceMatrix[3].z * 0.9, k = smoothstep(0.25, 1.0, position.y) * 0.012; transformed.x += k * (sin(uTime * 1.3 + f) + 0.5 * sin(uTime * 3.7 + f + position.z * 9.0)); transformed.z += k * 0.7 * sin(uTime * 1.7 + f + position.x * 8.0); }
        #endif`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
          reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[0].color * vec3(0.85, 1.0, 0.45) * 0.07 * pow(clamp(dot(-normalize(vViewPosition), directionalLights[0].direction) * 0.5 + 0.5, 0.0, 1.0), 2.0);
        #endif`);
    };
    m.customProgramCacheKey = () => 'follaje' + !!viento; return m;
  };

  // ---- cómo es cada especie: 1 = la altura entera del árbol; g: grupos de hojas [x, y, z, radio, achatado]
  const alrededor = (n, R, y, r, ap, da = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU + da + az(-0.25, 0.25), d = R * az(0.82, 1.12); return [Math.cos(a) * d, y + az(-0.03, 0.03), Math.sin(a) * d, r * az(0.85, 1.15), ap]; });
  const ESP = [
    { n: 'pino', tr: 0.7, ro: 0.033, map: agujas, tono: [0.80, 0.90, 0.70], g: [[0, 0.88, 0, 0.17, 0.55], ...alrededor(5, 0.17, 0.85, 0.155, 0.52), ...alrededor(9, 0.33, 0.795, 0.14, 0.5, 0.3)] },
    { n: 'paseo', tr: 0.42, ro: 0.03, map: ramo, tono: [0.98, 1.0, 0.86], g: [[0.02, 0.85, -0.02, 0.16, 0.9], ...alrededor(4, 0.15, 0.74, 0.17, 0.85), ...alrededor(6, 0.25, 0.58, 0.155, 0.8, 0.5), [0, 0.6, 0, 0.2, 0.9]] },
    { n: 'olmo', tr: 0.36, ro: 0.027, map: ramo, tono: [0.86, 0.98, 0.74], g: [[0.03, 0.9, 0, 0.11, 1.05], ...alrededor(3, 0.09, 0.78, 0.13, 1), ...alrededor(5, 0.16, 0.62, 0.135, 1, 0.4), ...alrededor(4, 0.17, 0.47, 0.12, 0.9), [0, 0.6, 0, 0.16, 1.1]] },
  ];
  function copa(E, cartas, tam) {
    const G = new Geo(), n = V3(), X = V3(), Y = V3(), v = V3(), o = V3(), cen = V3(0, E.g.reduce((a, g) => a + g[1], 0) / E.g.length, 0);
    for (const [gx, gy, gz, r, ap] of E.g) for (let k = 0; k < cartas; k++) {
      const y = 1 - 1.75 * (k + 0.5) / cartas, q = Math.sqrt(Math.max(0, 1 - y * y)), a = k * 2.4 + gx * 40; n.set(Math.cos(a) * q, y, Math.sin(a) * q); X.crossVectors(Math.abs(n.y) > 0.9 ? V3(1, 0, 0) : UP, n).normalize(); Y.crossVectors(n, X); const g = az(0, TAU), u = X.clone().multiplyScalar(Math.cos(g)).addScaledVector(Y, Math.sin(g)), w = Y.clone().multiplyScalar(Math.cos(g)).addScaledVector(X, -Math.sin(g)); u.addScaledVector(n, az(-0.45, 0.45)).normalize();
      const i = G.p.length / 3, t = r * tam * az(0.85, 1.2); for (const [p, d] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { v.copy(n).multiplyScalar(r * 0.62).addScaledVector(u, p * t).addScaledVector(w, d * t); v.y *= ap; v.x += gx; v.y += gy; v.z += gz; o.copy(v).sub(cen); o.y *= 1.5; o.normalize().multiplyScalar(0.55).addScaledVector(n, 0.6); o.y += 0.22; o.normalize(); const luz = clamp(0.5 + 0.36 * n.y + 0.75 * (v.y - cen.y) + 0.5 * Math.hypot(v.x, v.z), 0.42, 1.15); G.v(v.x, v.y, v.z, o.x, o.y, o.z, (p + 1) / 2, (d + 1) / 2, luz); } G.quad(i, i + 1, i + 2, i + 3);
    } const g = G.build(), c = g.attributes.color; if (c) for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * E.tono[0], c.getY(i) * E.tono[1], c.getZ(i) * E.tono[2]); return g;
  }
  function madera(E, lt = 9, lr = 5) {   // tronco algo torcido y una rama hasta cada grupo de hojas
    const G = new Geo(), tubo = (P, r0, r1, l) => { const b = G.p.length / 3, d = V3(), X = V3(), Z = V3(), N = P.length; for (let i = 0; i < N; i++) { d.copy(P[Math.min(N - 1, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize(); X.crossVectors(d, Math.abs(d.z) > 0.9 ? UP : V3(0, 0, 1)).normalize(); Z.crossVectors(X, d); const r = lerp(r0, r1, i / (N - 1)); for (let k = 0; k <= l; k++) { const a = k / l * TAU, x = X.x * Math.cos(a) + Z.x * Math.sin(a), y = X.y * Math.cos(a) + Z.y * Math.sin(a), z = X.z * Math.cos(a) + Z.z * Math.sin(a); G.v(P[i].x + x * r, P[i].y + y * r, P[i].z + z * r, x, y, z, k / l * 2, P[i].y * 5, 1); } } for (let i = 0; i < N - 1; i++) for (let k = 0; k < l; k++) { const p = b + i * (l + 1) + k; G.quad(p, p + 1, p + l + 2, p + l + 1); } };
    const cima = V3(0.02, E.tr, -0.015); tubo([V3(0, -0.02, 0), V3(0, 0.03, 0), V3(-0.012, E.tr * 0.45, 0.012), cima], E.ro * 1.35, E.ro * 0.72, lt);
    for (const [x, y, z, r] of E.g) { const f = V3(x, y - r * 0.15, z), a = cima.clone(); a.y -= az(0, 0.1) * E.tr; const m = a.clone().lerp(f, 0.5); m.y -= Math.hypot(x, z) * 0.16; tubo([a, m, f], E.ro * 0.42, E.ro * 0.12, lr); } return G.build();
  }

  // ---- dónde están: se leen de las copas que ya hay (los árboles son los de 14 o 9 planos; el resto son matas y setos)
  const copas = []; world.traverse(o => { if (o.isInstancedMesh && MAQ.copas.has(o.material)) copas.push(o); });
  const NT = Math.max(...copas.map(m => m.geometry.attributes.position.count)), deArbol = copas.filter(m => m.geometry.attributes.position.count === NT), A = new T.Matrix4(), P = V3(), Q = new T.Quaternion(), S = V3(), L = [];
  const troncos = new Map(); world.traverse(o => { if (o.isInstancedMesh && o.material.color && o.material.color.getHex() === 0x6b5641 && o.material.roughness === 0.95) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, A); troncos.set(A.elements[12].toFixed(1) + '_' + A.elements[14].toFixed(1), [o, i, A.clone()]); } });
  const NADA = new T.Matrix4().makeScale(0, 0, 0), LEJOS = IS_MOBILE ? 40 : 85, CABEN = 160;
  // de lejos: una malla por especie y trozo de costa, en el sitio de la de antes
  const lejosG = ESP.map(E => copa(E, IS_MOBILE ? 4 : 5, 0.88)), lejosT = ESP.map(E => madera(E, 5, 3)), lejosM = ESP.map(E => follaje(E.map)), lejos = [], cercaG = ESP.map(E => [copa(E, IS_MOBILE ? 8 : 15, 0.72), madera(E)]);
  const mad = MAT(0xffffff, 0.95, 0, { map: corteza, vertexColors: true });   // el mismo tronco de cerca y de lejos: si no, se ve cambiar al acercarse
  for (const m of deArbol) {
    const por = [[], [], []]; for (let i = 0; i < m.count; i++) {
      m.getMatrixAt(i, A); A.decompose(P, Q, S); const c = new T.Color(1, 1, 1); if (m.instanceColor) m.getColorAt(i, c); const y0 = groundH(P.x, P.z), H = Math.max(2.2, P.y - y0 + S.y * 1.05), k = Math.abs(Math.sin(P.x * 12.9898 + P.z * 78.233) * 43758.5453) % 1, zona = Math.sin(P.x * 0.012) + Math.sin(P.z * 0.021 + P.x * 0.005);
      const e = H < 3.4 || VIAS.talud(P.x, P.z) ? 1 : zona + k > 0.9 ? 0 : k < 0.62 ? 1 : 2, an = clamp(S.x / (H * [0.43, 0.37, 0.27][e]), 0.75, 1.35), q = { e, x: P.x, z: P.z, c, cerca: false, M: new T.Matrix4().compose(V3(P.x, y0, P.z), new T.Quaternion().setFromAxisAngle(UP, k * TAU), V3(H * an, H, H * an)), tr: troncos.get(P.x.toFixed(1) + '_' + P.z.toFixed(1)) }; por[e].push(q); L.push(q);
    }
    por.forEach((l, e) => { if (!l.length) return; const n = new T.InstancedMesh(lejosG[e], lejosM[e], l.length); l.forEach((q, i) => { n.setMatrixAt(i, q.M); n.setColorAt(i, q.c); q.le = [n, i]; });
      const t = new T.InstancedMesh(lejosT[e], mad, l.length);
      l.forEach((q, i) => {
        t.setMatrixAt(i, q.M);
        q.lt = [t, i];
      });
      t.castShadow = t.receiveShadow = true;
      t.visible = false;
      world.add(t);
      lejos.push(t);
      n.castShadow = m.castShadow; n.receiveShadow = m.receiveShadow; n.visible = false; world.add(n); lejos.push(n); });
  }
  const cerca = ESP.map((E, i) => [[cercaG[i][0], follaje(E.map, true)], [cercaG[i][1], mad]].map(([g, m], k) => { const n = new T.InstancedMesh(g, m, CABEN); if (!k) n.setColorAt(0, new T.Color(1, 1, 1)); n.count = 0; n.visible = false; n.frustumCulled = false; n.castShadow = n.receiveShadow = true; world.add(n); return n; }));
  const hojasP = new Set(); world.traverse(o => { if (o.isInstancedMesh && o.material.map && o.material.alphaTest === 0.35 && o.material.roughness === 0.8) hojasP.add(o.material); }); const deP = new Map([...hojasP].map(m => [m, m.map]));

  let viejos = false;
  let si = false; function reparte() {
    const p = camera.position, n = [0, 0, 0], sucio = new Set();
    for (const q of L) {
      const c = si && p.y < 60 && Math.hypot(q.x - p.x, q.z - p.z) < LEJOS + (q.cerca ? 5 : 0) && n[q.e] < CABEN; if (c) { const [a, b] = cerca[q.e], i = n[q.e]++; a.setMatrixAt(i, q.M); a.setColorAt(i, q.c); b.setMatrixAt(i, q.M); }
      if (c !== q.cerca) { q.cerca = c; q.le[0].setMatrixAt(q.le[1], c ? NADA : q.M); sucio.add(q.le[0]); q.lt[0].setMatrixAt(q.lt[1], c ? NADA : q.M); sucio.add(q.lt[0]); }
    }
    if (viejos !== si) {   // los palos de antes, solo si las mejoras están apagadas
      viejos = si;
      for (const q of L) if (q.tr) {
        q.tr[0].setMatrixAt(q.tr[1], si ? NADA : q.tr[2]);
        sucio.add(q.tr[0]);
      }
    }
    cerca.forEach(([a, b], e) => { a.count = b.count = n[e]; a.visible = b.visible = n[e] > 0; a.instanceMatrix.needsUpdate = b.instanceMatrix.needsUpdate = a.instanceColor.needsUpdate = true; }); for (const m of sucio) m.instanceMatrix.needsUpdate = true;
  }
  setInterval(() => { if (si) reparte(); }, 250);
  MAQ.al(n => { si = n > 0; deArbol.forEach(m => m.visible = !si); lejos.forEach(m => m.visible = si); for (const [m, v] of deP) m.map = si ? palma : v; reparte(); });
  MAQ.info.arboles = { total: L.length, pinos: L.filter(q => q.e === 0).length, triangulosCerca: cercaG.map(g => g.reduce((a, q) => a + (q.index ? q.index.count : q.attributes.position.count) / 3, 0)), triangulosLejos: lejosG.map(q => (q.index ? q.index.count : q.attributes.position.count) / 3), antes: deArbol[0] && deArbol[0].geometry.index.count / 3, lista: L };
})();
