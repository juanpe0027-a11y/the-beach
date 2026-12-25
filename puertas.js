'use strict';
// =====================================================================================
//  LAS PUERTAS DE LOS COCHES: al subir o bajar se abre la de tu lado y se cierra sola. La primera vez que se usa un coche se recorta
//  su puerta de la propia carrocería (chapa, cristal, tirador y dibujo) y se cuelga de su bisagra. Los de policía ya traen las suyas.
//  Ejes del coche: +X = hacia delante, +Z = su derecha
// =====================================================================================
const PUERTAS = (() => {
  // el hueco: x de atrás y de delante, y de abajo, cintura y techo, z por dentro abajo, montante [x abajo, x arriba] y z por dentro [cintura, techo]
  const mide = c => {
    if (c.K.dri) return { x0: -0.37, x1: 0.735, y0: 0.28, yc: 0.93, yt: 1.335, z: 0.73, za: 0.72, zb: 0.525, a: 0.84, b: 0.24, w: 0.86 };
    const e = c.m.e; if (!e) return null; const hw = e.w / 2, m = e.mon[0] ?? e.sx - 0.35;
    return { x0: m - 0.03, x1: e.cab[0] - 0.19, y0: e.yb + 0.09, yc: e.h[0], yt: e.h[1] - 0.045, z: hw - 0.14, za: hw - 0.13, zb: e.wt - 0.08, a: e.cab[0] - 0.06, b: e.cab[1] - 0.06, w: hw - 0.01 };
  };
  // un polígono partido por un plano: lo de dentro (n·p <= d) y lo de fuera
  const parte = (P, f) => {
    const D = [], F = [], n = P.length; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], u = f(a), v = f(b); (u <= 0 ? D : F).push(a); if (u <= 0 !== v <= 0) { const k = u / (u - v), q = a.map((x, j) => x + (b[j] - x) * k); D.push(q); F.push(q); } }
    return [D.length > 2 ? D : null, F.length > 2 ? F : null];
  };
  const planos = (h, s) => [
    [q => h.x0 - q[0], q => q[0] - h.x1, q => h.y0 - q[1], q => q[1] - h.yc, q => h.z - q[2] * s],
    [q => h.x0 - q[0], q => q[0] - lerp(h.a, h.b, (q[1] - h.yc) / (h.yt - h.yc)), q => h.yc - q[1], q => q[1] - h.yt, q => lerp(h.za, h.zb, (q[1] - h.yc) / (h.yt - h.yc)) - q[2] * s]
  ];
  function corta(geo, mat4, h) {   // → [lo que se queda, puerta izquierda, puerta derecha]
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(mat4), A = Object.keys(g.attributes), S = A.map(k => g.attributes[k].itemSize), O = [[], [], []], B = [planos(h, -1), planos(h, 1)], ip = A.indexOf('position'), n = g.attributes.position.count;
    const orden = [ip, ...A.map((_, i) => i).filter(i => i !== ip)], va = i => { const q = []; for (const k of orden) for (let j = 0; j < S[k]; j++) q.push(g.attributes[A[k]].array[i * S[k] + j]); return q; }, echa = (L, P) => { for (let i = 1; i < P.length - 1; i++) L.push(P[0], P[i], P[i + 1]); };
    for (let i = 0; i < n; i += 3) {
      const t = [va(i), va(i + 1), va(i + 2)]; let R = [t];
      // el suelo del habitáculo, que taparía el hueco por dentro
      if (t.every(q => Math.abs(q[1] - h.yc - 0.012) < 0.02 && Math.abs(q[2]) < h.z + 0.06) && !t.every(q => Math.abs(q[2]) > h.z)) { const m = (t[0][0] + t[1][0] + t[2][0]) / 3; if (h.tapa !== false && m < 9) { for (const f of [q => h.x0 - q[0], q => q[0] - h.x1]) { const X = []; let D = null; for (const r of R) { const [d, o] = parte(r, f); if (o) X.push(o); if (d) (D ||= []).push(d); } for (const o of X) echa(O[0], o); R = D || []; } } continue; }
      B.forEach((cajas, s) => { for (const F of cajas) { const Q = []; for (const r of R) { let d = r; for (const f of F) { if (!d) break; const [a, b] = parte(d, f); if (b) Q.push(b); d = a; } if (d) echa(O[s + 1], d); } R = Q; } }); for (const r of R) echa(O[0], r);
    }
    return O.map((L, i) => { if (!L.length) return null; const G = new T.BufferGeometry(); let k0 = 0; for (const k of orden) { const a = new Float32Array(L.length * S[k]); L.forEach((q, j) => { for (let m = 0; m < S[k]; m++) a[j * S[k] + m] = q[k0 + m]; }); G.setAttribute(A[k], new T.BufferAttribute(a, S[k])); k0 += S[k]; } return G; });
  }
  const HECHO = new Map(), OSC = MAT(0x17191c, 0.9, 0, { side: T.DoubleSide }), HUE = MAT(0x0e0f11, 0.95, 0, { side: T.BackSide }), I = new T.Matrix4(), M = new T.Matrix4();
  function forro(h, s) {   // la puerta por dentro: panel, bolsa y tirador
    const L = [], z = s * (h.w - 0.075), w = h.x1 - h.x0 - 0.05, x = (h.x0 + h.x1) / 2, a = h.yc - h.y0 - 0.05; L.push([COCHES.rb(w, a, 0.03, 0.012), 0x24272a, [x, h.y0 + a / 2 + 0.02, z]], [COCHES.rb(w * 0.6, 0.12, 0.05, 0.02), 0x15171a, [x - 0.05, h.y0 + 0.13, z - s * 0.03]], [COCHES.rb(0.3, 0.04, 0.06, 0.015), 0x3a3e42, [x - 0.12, h.yc - 0.22, z - s * 0.035]]); return mergeParts(L);
  }
  function monta(c) {
    if (c.pts !== undefined) return c.pts; c.pts = null;
    if (c === JEEP) {   // el todoterreno iba abierto: media puerta de chapa
      const f = new T.Shape([[0.41, 0.86], [0.485, 1.165], [-0.545, 1.145], [-0.41, 0.86]].map(p => new T.Vector2(...p))), g = new T.ExtrudeGeometry(f, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 });
      c.pts = [-1, 1].map(s => { const p = new T.Group(), q = mergeParts([[g.clone().translate(-0.485, 0, -0.0175), 0xe2582a], [COCHES.rb(0.13, 0.03, 0.03, 0.01), 0x17191b, [-0.86, 1.08, s * 0.03]]]), o = new T.Mesh(q, c.m.g.children[0].material); o.castShadow = true; p.position.set(0.485, 0, s * 0.77); p.add(o); c.m.g.add(p); return p; }); return c.pts;
    }
    const h = mide(c); if (!h) return null; const G = c.m.g, hojas = [], fuera = new Set([...c.m.wheels, c.m.drv]);
    const mira = (o, m) => { for (const k of o.children) { if (fuera.has(k)) continue; k.updateMatrix(); const q = new T.Matrix4().multiplyMatrices(m, k.matrix); if (k.isMesh && !k.isInstancedMesh) hojas.push([k, q]); mira(k, q); } }; mira(G, I);
    c.pts = [-1, 1].map(s => { const p = new T.Group(); p.position.set(h.x1, 0, s * h.w); G.add(p); return p; });
    for (const [o, m] of hojas) {
      const id = o.geometry.uuid + m.elements.map(x => x.toFixed(3)).join(); let q = HECHO.get(id); if (!q) { o.geometry.computeBoundingBox(); q = corta(o.geometry, m, h); HECHO.set(id, q); } if (!q[1] && !q[2]) continue;
      const nue = (g, padre, i) => { const n = new T.Mesh(g, o.material); n.castShadow = o.castShadow; n.receiveShadow = o.receiveShadow; n.renderOrder = o.renderOrder; if (i !== undefined) { n.position.set(-h.x1, 0, -(i ? 1 : -1) * h.w); } padre.add(n); };
      if (q[0]) { const inv = M.copy(m).invert(); o.geometry = q[0].clone().applyMatrix4(inv); } else o.visible = false; q.slice(1).forEach((g, i) => { if (g) nue(g, c.pts[i], i); });
    }
    c.pts.forEach((p, i) => { const s = i ? 1 : -1, f = new T.Mesh(forro(h, s), MAT(0xffffff, 0.8, 0, { vertexColors: true })), b = new T.Mesh(new T.BoxGeometry(h.x1 - h.x0, h.yc - h.y0, h.w - 0.05), HUE); f.position.set(-h.x1, 0, -s * h.w); p.add(f); b.position.set((h.x0 + h.x1) / 2, (h.yc + h.y0) / 2, s * ((h.w - 0.05) / 2)); if (!c.K.dri) G.add(b); });
    return c.pts;
  }
  const lleva = c => !c.K.bike && !c.K.quad && !c.K.ski && !c.K.bug && !c.m.doors;
  // qué puerta va abierta: -1 la izquierda, 1 la derecha, 0 ninguna
  function cual(c) {
    if (CAR === c) {
      if (WK.ph === 'geton') { const [x, z] = carPt(c.K.door[0], c.side * c.K.door[1]); return Math.hypot(x - R.x, z - R.z) < 1.5 ? c.side : 0; }
      if (WK.ph === 'sit' && c.seat < 0.8 || WK.ph === 'off') return c.side || -1;
    }
    const P = c.who && NET.peers[c.who], j = P && P.st && P.st.j; if (j && j[10] > 0.01 && j[10] < 0.8) return -1; return 0;
  }
  function tick(dt) {
    for (const c of CARS) {
      if (!c.m || !lleva(c)) continue; const w = cual(c); if (!w && !c.pab) continue; const p = monta(c); if (!p) continue; let ab = 0;
      p.forEach((o, i) => { const s = i ? 1 : -1, d = w === s ? -s * 1.12 : 0, a = o.rotation.y, n = Math.abs(d - a) < 0.012 ? d : lerp(a, d, clamp(dt * (d ? 7 : 11), 0, 1)); if (!a && d) sfxThump(210, 0.07, 0.1); if (a && !n) sfxThump(85, 0.16, 0.28); o.rotation.y = n; if (n) ab = 1; }); c.pab = ab || w;
    }
  }
  return { tick, monta, cual };
})();
if (JEEP.m) PUERTAS.monta(JEEP);
