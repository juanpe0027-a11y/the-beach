'use strict';
// =====================================================================================
//  LA DESEMBOCADURA DE LA SALIDA DEL PUERTO HACIA CANET (39.665929, -0.207173): el suelo. Una acequia recta con piedras a los lados, desde el paso de
//  la carretera hasta la playa, y el muro bajo donde se sienta la gente. Trazada sobre la foto aérea. El dibujo y el sentarse, en acequia-dibujo.js.
//  Su eje está en escolleras.js: sale por fuera del espigón, por el lado de Canet.
//  Va después de espigon.js y escolleras.js (usa sus piedras) y antes de tierra.js, que dibuja el relieve ya retocado y los árboles que quedan.
//  d: metros desde la carretera hacia el mar; v: a la izquierda (Canet) positivo, y hacia el muro (el Puerto) negativo.
// =====================================================================================
const ACEQUIA = (() => {
  const { az } = ESPIGON, l = ESCOLL.CANAL, AG = 1.9, OR = 6.5, MU = 7.1, M0 = 4, M1 = 69, V0 = 71, V1 = 82;   // V0-V1: el vado, por donde se cruza andando o en coche
  const h0 = groundH, c0 = groundC, ROCAS = [];
  const top = d => 2.52 - 0.0075 * d;   // lo alto del muro
  function suelo(x, z) {
    if (!(x >= 326 && x <= 408 && z >= 52 && z <= 160)) return null;   // así también deja fuera un número roto
    const [d, v, o] = l.de(x, z), a = Math.abs(v);
    if (Math.abs(o) > 0.3 && (d < 1 || d > l.L - 1) || a > MU + 0.3) return null;
    if (d > V0 && d < V1) return a < 2.4 ? [-0.2, G_.SAND] : a < 7 ? [lerp(-0.2, Math.max(0.3, h0(x, z)), (a - 2.4) / 4.6), G_.SAND] : null;
    if (d > V1) return a < AG ? [-0.9, G_.SEA] : null;
    if (a < AG) return [-1, G_.SEA];
    if (a < OR) return [lerp(-0.35, Math.max(0.9, h0(x, z) - 0.2), (a - AG) / (OR - AG)), G_.ROCK];
    return v < 0 && d > M0 && d < M1 && a > MU - 0.27 ? a < MU + 0.27 ? [top(d), G_.ROCK] : null : null;
  }
  {
    const { H, NX, x0, z0 } = TERR, px = TERR.tex.image.data;
    for (let j = 109; j < 138; j++) for (let i = 721; i < 743; i++) {
      const x = x0 + i * 4, z = z0 + j * 4, [d, v, o] = l.de(x, z), a = Math.abs(v), k = j * NX + i;
      if (Math.abs(o) > 0.5 || a > (v < 0 ? 7.1 : 6.2)) continue;
      const h = d > V0 && d < V1 ? -0.25 : a < 4.2 ? -1.5 : a < 6.2 ? -0.2 : 0.8, q = Math.min(H[k], Math.round((h + 3) / 0.04));
      H[k] = px[k * 4] = px[k * 4 + 1] = px[k * 4 + 2] = q;
    }
    TERR.tex.needsUpdate = true;
  }
  // las piedras de las dos orillas
  let n = 5000;
  for (const s of [-1, 1]) for (let d = 1; d < l.L - 14; d += 1.12) {
    if (d > V0 - 1.5 && d < V1 + 1) continue;
    for (let i = 0; i < 5; i++) {
      const q = n++, k = i / 4, D = d + (i % 2) * 0.55 + (az(q, 1) - 0.5) * 0.5, v = s * (lerp(AG + 0.35, OR - 0.5, k) + (az(q, 2) - 0.5) * 0.5), [x, z] = l.en(D, v), r = 0.62 + 0.34 * az(q, 3);
      if (D > V1 && Math.abs(v) > 4.4) continue;
      const o = { x, y: lerp(-0.15, Math.max(0.8, h0(x, z) - 0.25), k) - r * 0.3 + (az(q, 4) - 0.5) * 0.3, z, tipo: 0, sx: r * (0.85 + 0.5 * az(q, 5)), sy: r * (0.62 + 0.3 * az(q, 6)), sz: r * (0.85 + 0.5 * az(q, 7)), ry: az(q, 8) * TAU, rx: (az(q, 9) - 0.5) * 0.6, rz: (az(q, 10) - 0.5) * 0.6, t: az(q, 11) };
      ROCAS.push(o);
      ESPIGON.apunta(o);
    }
  }
  groundH = (x, z) => (suelo(x, z) || [h0(x, z)])[0];
  groundC = (x, z) => {
    const s = suelo(x, z);
    return s ? s[1] : c0(x, z);
  };
  {   // los árboles del cauce, fuera; y los tamariscos de las dos orillas
    const T_ = [];
    for (let i = 0; i < TERR.T.length; i += 3) {
      const x = TERR.T[i] / 4, z = TERR.T[i + 1] / 4;
      if (x > 326 && x < 408 && z > 56 && z < 160) {
        const [d, v, o] = l.de(x, z);
        if (Math.abs(o) < 2 && v < 7.6 && v > -8.4) continue;
      }
      T_.push(TERR.T[i], TERR.T[i + 1], TERR.T[i + 2]);
    }
    for (const [d, v, r, mata] of [[4, 9, 2.4, 1], [7.5, 10.4, 2.8, 1], [11, 8.8, 2.2, 1], [15, 10, 2.6, 1], [20, 9, 1.8, 1], [6, -9.8, 3, 0], [12, -10.4, 3.4, 0], [18.5, -9.9, 3.1, 0], [25, -10.8, 2.9, 0], [53, -8.9, 1.9, 0]]) {
      const [x, z] = l.en(d, v);
      T_.push(Math.round(x * 4), Math.round(z * 4), Math.round(r * 20) + (mata ? 256 : 0));
    }
    TERR.T = Int16Array.from(T_);
  }
  return { l, AG, OR, MU, M0, M1, V0, V1, top, suelo, ROCAS };
})();
window.__ACE = ACEQUIA;
