'use strict';
// =====================================================================================
//  EL QUE PATINA: las zapatillas (nadie va en skate descalzo) y la cabeza, que mira hacia donde va y no hacia donde apunta el pecho
// =====================================================================================
//  zapatillas(h, sí, color): se las pone o se las quita a un cuerpo; se hacen una vez y van cosidas al hueso del pie.
//  mira(h, a): gira la cabeza a radianes hacia la izquierda, después de colocar el cuerpo con poseHuman.
const SKFIG = (() => {
  // cada corte, del talón a la punta, medido sobre el pie del muñeco: [z, por dentro, por fuera, alto por arriba]. El tobillo es el (0, 0, 0)
  const C = [[-0.082, 0, 0.012, 0.012], [-0.077, -0.016, 0.026, 0.036], [-0.066, -0.028, 0.035, 0.05], [-0.045, -0.036, 0.042, 0.052], [-0.02, -0.04, 0.047, 0.05], [0.01, -0.041, 0.051, 0.044],
    [0.035, -0.041, 0.053, 0.05], [0.055, -0.041, 0.056, 0.042], [0.08, -0.044, 0.061, 0.022], [0.105, -0.049, 0.065, 0.002], [0.13, -0.053, 0.064, -0.01], [0.155, -0.052, 0.062, -0.018],
    [0.18, -0.049, 0.053, -0.024], [0.2, -0.042, 0.038, -0.032], [0.214, -0.028, 0.02, -0.042], [0.221, -0.012, 0.004, -0.054]];
  const N = 24, PISO = -0.09, SUELA = -0.063, HQ = new T.Quaternion(), H2 = new T.Quaternion(), UP = V3(0, 1, 0);
  function geo(lado, col) {
    const P = [], K = [], I = [], a = new T.Color(col), b = new T.Color(0xe9e6dc);
    // parte 0: la tela, abombada por arriba · parte 1: la suela de goma, un pelo más ancha
    for (const s of [0, 1]) {
      const o0 = P.length / 3;
      C.forEach(([z, d, f, top], j) => {
        const cx = (d + f) / 2, w = (f - d) / 2 + (s ? 0.003 : 0), y0 = s ? PISO + (j > 13 ? 0.004 * (j - 13) : 0) : SUELA - 0.008, y1 = s ? SUELA : top, zz = z * (s ? 1.012 : 1);
        for (let i = 0; i < N; i++) {
          const q = i / N * TAU, co = Math.cos(q), si = Math.sin(q), e = s ? 0.3 : si > 0 ? 0.8 : 0.4, m = s ? (y0 + y1) / 2 : y0 + 0.02, h = si > 0 ? y1 - m : m - y0;
          P.push(lado * (cx + Math.sign(co) * Math.pow(Math.abs(co), s ? 0.6 : 0.75) * w), m + Math.sign(si) * Math.pow(Math.abs(si), e) * h, zz);
          const c = s || si > 0.8 && j > 6 && j < 11 && j % 2 ? b : a; K.push(c.r, c.g, c.b);   // los cordones, claros
          if (j) { const o = o0 + j * N + i, r = o0 + j * N + (i + 1) % N; I.push(o - N, o, r - N, r - N, o, r); }
        }
      });
    }
    // tapas de la punta y del talón
    for (const s of [0, 1]) for (const j of [0, C.length - 1]) {
      const o = (s * C.length + j) * N, c = P.length / 3; let x = 0, y = 0;
      for (let i = 0; i < N; i++) { x += P[(o + i) * 3] / N; y += P[(o + i) * 3 + 1] / N; }
      P.push(x, y, P[o * 3 + 2] + (j ? 0.004 : -0.003)); K.push(K[o * 3], K[o * 3 + 1], K[o * 3 + 2]);
      for (let i = 0; i < N; i++) I.push(o + i, o + (i + 1) % N, c);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals();
    return g;
  }
  let mt = null; const G = {};
  function zapatillas(h, si, col = 0x23262b) {
    if (!h || !h.b) return; if (!h.zap) {
      if (!si) return;
      for (const k in h.b) h.b[k].quaternion.copy(h.rest[k]);   // derecho, como lo dibujaron: ahí el pie mira al frente
      h.root.updateMatrixWorld(true); mt ||= MAT(0xffffff, 0.75, 0, { vertexColors: true, side: T.DoubleSide }); h.zap = [];
      for (const [n, l] of [['Left', 1], ['Right', -1]]) {
        const p = h.root.worldToLocal(h.b[n + 'Foot'].getWorldPosition(V3())), q = h.root.worldToLocal(h.b[n + 'ToeBase'].getWorldPosition(V3()));
        const m = new T.Mesh(G[col + n] ||= geo(l, col), mt); m.castShadow = !IS_MOBILE; m.position.copy(p); h.pieS = (p.y - q.y) / Math.max(0.05, Math.hypot(q.x - p.x, q.z - p.z));   // lo que baja del tobillo a los dedos con el pie plano
        h.root.add(m); h.root.updateMatrixWorld(true); h.b[n + 'Foot'].attach(m); h.zap.push(m);
      }
    }
    if (h.zapV !== si) { h.zapV = si; for (const m of h.zap) m.visible = si; }
  }
  function mira(h, a, c = 0) {   // a: hacia el lado; c: hacia abajo
    if (Math.abs(a) + Math.abs(c) < 0.02) return; const b = h.b.Head;
    b.getWorldQuaternion(HQ); h.root.getWorldQuaternion(H2); const e = V3().copy(UP).applyQuaternion(H2);
    const l = V3(1, 0, 0).applyQuaternion(H2).applyAxisAngle(e, a);
    HQ.premultiply(H2.setFromAxisAngle(e, a)).premultiply(H2.setFromAxisAngle(l, c)); b.parent.getWorldQuaternion(H2); b.quaternion.copy(H2.invert()).multiply(HQ); b.updateMatrixWorld(true);
  }
  return { zapatillas, mira };
})();
