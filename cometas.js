'use strict';
// =====================================================================================
//  LAS COMETAS: los diseños de la tela (colores inventados, sin marcas), las tablas nuevas y cómo se posa una cometa:
//  tumbada en la arena sobre el borde de ataque, de pie mientras alguien la sujeta, y volando. Lo usan la tuya y las de los kiters.
// =====================================================================================
const COMETAS = (() => {
  // id: [nombre, dibujo]. El lienzo va de punta a punta (x) y del borde de ataque, arriba, al de salida (y)
  const raya = (c, w, h, col, x0, x1, inc = 0) => {
    c.fillStyle = col; c.beginPath(); c.moveTo(w * x0, 0); c.lineTo(w * x1, 0); c.lineTo(w * (x1 + inc), h); c.lineTo(w * (x0 + inc), h); c.closePath(); c.fill();
  };
  const D = {
    naranja: ['Naranja', (c, w, h) => {
      c.fillStyle = '#c9cccb'; c.fillRect(0, 0, w, h);
      for (const [a, b, k] of [[0, 0.16, 0.05], [0.84, 1, -0.05]]) raya(c, w, h, '#f47a16', a, b, k);
      raya(c, w, h, '#15181b', 0.21, 0.27, 0.05); raya(c, w, h, '#15181b', 0.73, 0.79, -0.05); raya(c, w, h, '#f47a16', 0.4, 0.6);
      c.fillStyle = '#15181b'; c.fillRect(0, 0, w, h * 0.13);
    }],
    negra: ['Negra', (c, w, h) => {
      c.fillStyle = '#1a1d20'; c.fillRect(0, 0, w, h); raya(c, w, h, '#f3f3ef', 0.3, 0.44, -0.05); raya(c, w, h, '#f3f3ef', 0.56, 0.7, 0.05);
      raya(c, w, h, '#f47a16', 0.12, 0.17, -0.04); raya(c, w, h, '#f47a16', 0.83, 0.88, 0.04); c.fillStyle = '#8d9396'; c.fillRect(w * 0.44, h * 0.3, w * 0.12, h * 0.4);
    }],
    turquesa: ['Turquesa', (c, w, h) => {
      c.fillStyle = '#19a9c4'; c.fillRect(0, 0, w, h); raya(c, w, h, '#f4f5f2', 0.36, 0.64); raya(c, w, h, '#f47a16', 0.3, 0.36, -0.03); raya(c, w, h, '#f47a16', 0.64, 0.7, 0.03);
      raya(c, w, h, '#14181c', 0, 0.08, 0.03); raya(c, w, h, '#14181c', 0.92, 1, -0.03); c.fillStyle = '#0f7f97'; c.fillRect(0, h * 0.78, w, h * 0.08);
    }],
    marina: ['Marina', (c, w, h) => {
      c.fillStyle = '#eef0ec'; c.fillRect(0, 0, w, h); for (const x of [0.1, 0.32, 0.6, 0.82]) raya(c, w, h, '#17284f', x, x + 0.08, 0.02);
      raya(c, w, h, '#a8e02c', 0, 0.045); raya(c, w, h, '#a8e02c', 0.955, 1); c.fillStyle = '#a8e02c'; c.fillRect(w * 0.42, h * 0.8, w * 0.16, h * 0.09);
    }],
    rayo: ['Rayo', (c, w, h) => {
      c.fillStyle = '#f2f2ee'; c.fillRect(0, 0, w, h); raya(c, w, h, '#141a2a', 0, 0.5, 0.08); raya(c, w, h, '#d9262c', 0.49, 0.56, 0.08); raya(c, w, h, '#d9262c', 0.9, 0.93, 0.03);
    }],
    violeta: ['Violeta', (c, w, h) => {
      c.fillStyle = '#3a2bb0'; c.fillRect(0, 0, w, h); raya(c, w, h, '#f4f5f2', 0.34, 0.68, -0.04); raya(c, w, h, '#7fc4ee', 0.3, 0.34, -0.04); raya(c, w, h, '#7fc4ee', 0.68, 0.71, -0.04);
      c.fillStyle = '#dc2430'; c.beginPath(); c.moveTo(w * 0.4, h * 0.85); c.lineTo(w * 0.5, h * 0.12); c.lineTo(w * 0.6, h * 0.85); c.lineTo(w * 0.55, h * 0.85); c.lineTo(w * 0.5, h * 0.45);
      c.lineTo(w * 0.45, h * 0.85); c.closePath(); c.fill();
    }],
    noche: ['Noche', (c, w, h) => {
      c.fillStyle = '#1b1f27'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2f7fe0'; c.lineWidth = 6; c.beginPath();
      for (let i = 0; i < 6; i++) { c.moveTo(w * i / 6, 0); c.lineTo(w * (i + 1) / 6, h); c.moveTo(w * (i + 1) / 6, 0); c.lineTo(w * i / 6, h); } c.stroke();
      c.fillStyle = '#ee6a2a'; c.beginPath(); c.moveTo(w * 0.56, h * 0.2); c.lineTo(w * 0.7, h * 0.2); c.lineTo(w * 0.66, h * 0.8); c.lineTo(w * 0.52, h * 0.8); c.closePath(); c.fill();
      c.fillStyle = '#f3f3ef'; c.fillRect(w * 0.3, h * 0.3, w * 0.16, h * 0.4);
    }],
    mandarina: ['Mandarina', (c, w, h) => {
      c.fillStyle = '#f79a1c'; c.fillRect(0, 0, w, h); raya(c, w, h, '#e27d08', 0.2, 0.32, 0.04); raya(c, w, h, '#e27d08', 0.68, 0.8, -0.04); raya(c, w, h, '#1c1f24', 0, 0.06); raya(c, w, h, '#1c1f24', 0.94, 1);
      c.strokeStyle = '#1d2b5e'; c.lineWidth = 20; c.beginPath(); c.arc(w * 0.5, h * 0.5, h * 0.27, 0.6, 5.2); c.stroke();
    }],
  };
  const M = {}, orig = KITE.g.children[0].material;
  function tela(id) {   // la tela de cada una; la de siempre es «levante»
    const d = D[id]; if (!d) return orig;
    return M[id] ||= MAT(0xffffff, 0.6, 0, { side: T.DoubleSide, map: canvasTex(FLOJO ? 512 : 1024, FLOJO ? 128 : 256, (c, w, h) => {
      d[1](c, w, h); c.strokeStyle = 'rgba(13,22,32,.28)'; c.lineWidth = w / 340; for (let i = 1; i < 12; i++) { c.beginPath(); c.moveTo(w * i / 12, 0); c.lineTo(w * i / 12, h); c.stroke(); }
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,.14)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.2)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    }) });
  }
  const viste = (g, id) => { g.children[0].material = tela(id); return g; };
  function pon(id) { GEAR.kd = D[id] ? id : ''; viste(KITE.g, GEAR.kd); try { localStorage.setItem('kite-gear', JSON.stringify(GEAR)); } catch (e) { /* sin memoria */ } }
  let marco = null; const MM = MAT(0xffffff, 0.6, 0, { vertexColors: true });
  function nueva(id) {   // una para la playa o para un kiter: dos piezas nada más
    const s = KITE.g.children, g = new T.Group();
    if (!marco) {
      marco = mergeParts(s.slice(1).map(o => [o.geometry, 0x14181d]));
      const q = mergeParts(s.slice(1).map(o => { const r = new T.BufferGeometry(); r.setIndex(o.geometry.index); r.setAttribute('position', o.geometry.morphAttributes.position[0]); r.setAttribute('normal', o.geometry.morphAttributes.normal[0]); return [r, 0]; }));
      marco.morphAttributes.position = [q.attributes.position]; marco.morphAttributes.normal = [q.attributes.normal];
    }
    g.add(new T.Mesh(s[0].geometry, tela(id)), new T.Mesh(marco, MM)); if (!IS_MOBILE) g.children[0].castShadow = true; scene.add(g); return g;
  }
  viste(KITE.g, GEAR.kd);

  // ---- las posturas de la cometa en tierra
  const X = V3(), Y = V3(), Z = V3(), P = V3(), Q = new T.Quaternion(), mt = new T.Matrix4(), a = V3(), b = V3(), base = KITE.base, bq = KITE.baseQ, NS = KITE.NS, NV = base.length / 3;
  const SUE = []; for (let i = 0; i < NV; i += 1) { const c = i % (NS + 1), f = Math.floor(i / (NS + 1)); if ((c % 5 === 0) && (f === 0 || f === 3 || f === KITE.NC)) SUE.push(i * 3); }   // con estos puntos basta para saber lo más bajo
  const bajo = (q, k = 0) => { let l = 9; for (const i of SUE) l = Math.min(l, P.set(lerp(base[i], bq[i], k), lerp(base[i + 1], bq[i + 1], k), lerp(base[i + 2], bq[i + 2], k)).applyQuaternion(q).y); return l - 0.12; };
  const suelo = (x, z) => Math.max(groundH(x, z), groundH(x, z) < 0.02 ? surfaceH(x, z, GAME.t) : -9);
  function qSuelo(F, q) { Z.set(F.x, 0, F.z).normalize(); Y.set(0, -1, 0); X.crossVectors(Y, Z); return q.setFromRotationMatrix(mt.makeBasis(X, Y, Z)); }
  function qPie(F, B, x, z, q) {   // de pie sobre una punta: el borde de ataque mira al viento y las líneas van hacia el rider
    Z.set(x - B.x, 0, z - B.z).normalize(); Y.set(F.x, 0, F.z).addScaledVector(Z, -(F.x * Z.x + F.z * Z.z)); if (Y.lengthSq() < 0.02) Y.set(-Z.z, 0, Z.x); Y.normalize(); X.crossVectors(Y, Z);
    return q.setFromRotationMatrix(mt.makeBasis(X, Y, Z));
  }
  // m: 0 volando (como venga en g), 1 de pie y sujeta, 2 tumbada. B: la barra. s: dónde se posa. F: de dónde viene el viento
  function posa(g, m, B, s, F) {
    if (m <= 0) { KITE.forma(g, 0); return; } const y0 = suelo(s.x, s.z);
    if (m >= 1) { qPie(F, B, s.x, s.z, Q); g.quaternion.copy(Q).slerp(qSuelo(F, Q), m - 1); g.position.set(s.x, y0, s.z); }
    else {
      qPie(F, B, s.x, s.z, Q); a.subVectors(g.position, B); b.set(s.x, y0 - bajo(Q), s.z).sub(B); const L = lerp(a.length(), b.length(), m); a.normalize().lerp(b.normalize(), m).normalize();
      g.quaternion.slerp(Q, ease(Math.min(1, m * 1.25))); g.position.copy(B).addScaledVector(a, L);
    }
    const k = clamp(m - 1, 0, 1), l = y0 - bajo(g.quaternion, k); KITE.forma(g, k); if (m >= 1) g.position.y = l; else if (g.position.y < l) g.position.y = l; g.updateMatrixWorld(true);
  }
  // por dónde la coge el que ayuda: el punto del borde de ataque que le queda a la altura del pecho. Deja en o el sitio y hacia dónde mira
  const LE = (i, k = 0) => P.set(lerp(base[i * 3], bq[i * 3], k), lerp(base[i * 3 + 1], bq[i * 3 + 1], k), lerp(base[i * 3 + 2], bq[i * 3 + 2], k));
  function agarre(B, s, F, o) {
    qPie(F, B, s.x, s.z, Q); const y0 = -bajo(Q); let bi = 0, bd = 9; for (let i = 0; i <= NS; i++) { const d = Math.abs(LE(i).applyQuaternion(Q).y + y0 - 1.25); if (d < bd) { bd = d; bi = i; } }
    LE(bi).applyQuaternion(Q); Y.set(0, 1, 0).applyQuaternion(Q); o.i = bi; o.x = s.x + P.x + Y.x * 0.5; o.z = s.z + P.z + Y.z * 0.5; o.h = Math.atan2(-Y.z, -Y.x); return o;
  }
  const mano = (g, i, out) => g.localToWorld(out.copy(LE(i, g.children[0].morphTargetInfluences[0])));
  // los tiempos: lanzarla y recogerla, los dos a la vez
  const sube = t => t < 1.5 ? 2 - ease(t / 1.5) : t < 3.5 ? 1 : 1 - ease((t - 3.5) / 2.4), baja = t => t < 2.6 ? ease(t / 2.6) : t < 3.3 ? 1 : 1 + ease((t - 3.3) / 1.6);
  return { D, tela, viste, pon, nueva, posa, agarre, mano, sube, baja, T_SUBE: 6, T_BAJA: 5, suelo, bajo, qSuelo };
})();
window.__COM = COMETAS;
