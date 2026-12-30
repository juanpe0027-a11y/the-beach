'use strict';
// =====================================================================================
//  LAS ESCOLLERAS: el espigón de Canet, las dos del Náutico y la del Pantalán, piedra a piedra y sin huecos (las del puerto, en espigon.js).
//    El espigón de Canet va por donde está de verdad en la foto aérea: sale de la playa, tuerce y acaba en gancho. La acequia desemboca por fuera, por
//    el lado de Canet, entre el espigón y un morro corto de piedras.
//  Aquí están el relieve de debajo, el tipo de suelo y las piedras. Se dibujan en acequia-dibujo.js. LLANAS: piedras planas donde se ponen a pescar.
//  Va después de espigon.js (usa sus líneas) y antes de acequia.js, que abre el canal.
// =====================================================================================
const ESCOLL = (() => {
  const { az, linea } = ESPIGON, ROCAS = [];
  const CANAL = linea([[339, 150.5], [375, 100], [385, 87], [392, 77], [396.5, 66], [397, 54]]);   // el eje de la acequia
  const CANET = linea([[400, 79], [405, 68], [411, 59], [421, 46], [432, 30], [443, 20], [456, 12.5], [470, 9.5], [483, 9.5], [492, 13], [497, 19]]);
  const MORRO = linea([[366, 89], [371, 78], [378, 68], [385, 63.5], [389.5, 68], [387.5, 77]]), VIEJO = linea([[350, 102], [378, 70], [400, 44], [430, 14], [455, 3], [480, 3], [496, 14], [499, 26]]);
  const PANT = linea([[1690, 95], [1700, 60], [1822, -248], [1850, -258]]), NAUT = linea([[-776, -200], [-735, -221], [-600, -250], [-480, -270], [-405, -276]]);
  const NAUT2 = linea([[-466, -200], [-452, -140], [-380, -134]]), NAUT3 = linea([[-776, -204], [-742, -185], [-738, -150]]);
  const NAUTI = linea([[-456, -256], [-440, -258], [-424, -259.5], [-409, -264]]);   // la punta del Náutico, por dentro
  const wC = d => lerp(4.2, 6.2, clamp(d / 70, 0, 1)), en = (x, z) => x > 340 && x < 524 && z > -16 && z < 112;

  // =====================================================================================
  //  EL RELIEVE Y EL TIPO DE SUELO: se quita el lomo que había mar adentro y se pone donde toca
  // =====================================================================================
  {
    const { H, NX, C, CX, x0, z0 } = TERR, px = TERR.tex.image.data, I0 = (340 - x0) / 4, I1 = (524 - x0) / 4, J0 = (-16 - z0) / 4, J1 = (112 - z0) / 4;
    const W = I1 - I0 + 1, h = new Float32Array(W * (J1 - J0 + 1)), libre = [], P = (i, j) => [x0 + i * 4, z0 + j * 4];
    for (let j = J0; j <= J1; j++) for (let i = I0; i <= I1; i++) {
      const [x, z] = P(i, j), k = (j - J0) * W + i - I0, v = VIEJO.de(x, z), n = CANET.de(x, z), a = Math.abs(n[1]);
      h[k] = H[j * NX + i] * 0.04 - 3;
      if (i === I0 || i === I1 || j === J0 || j === J1 || Math.abs(v[1]) > 15 || n[1] < -wC(n[0]) && x < 488) continue;
      if (a < wC(n[0]) + 2.5) h[k] = -1.3;   // al pie de las piedras ya cubre
      else {
        h[k] = -1;
        libre.push(k);
      }
    }
    for (let q = 0; q < 160; q++) for (const k of libre) h[k] = (h[k - 1] + h[k + 1] + h[k - W] + h[k + W]) / 4;   // el fondo que queda, liso
    for (let j = J0; j <= J1; j++) for (let i = I0; i <= I1; i++) {
      const [x, z] = P(i, j), k = (j - J0) * W + i - I0;
      let y = h[k];
      for (const [l, w, t] of [[CANET, wC, 0.9], [MORRO, () => 3.4, 0.7]]) {
        const [d, v] = l.de(x, z), a = Math.abs(v) / w(d);
        if (a < 1) y = Math.max(y, lerp(t, -1.2, a ** 1.5));
      }
      const m = j * NX + i, v = Math.max(0, Math.round((y + 3) / 0.04));
      H[m] = px[m * 4] = px[m * 4 + 1] = px[m * 4 + 2] = v;
    }
    TERR.tex.needsUpdate = true;
    for (let z = -15; z < 111; z += 2) for (let x = 341; x < 523; x += 2) {
      const k = Math.floor((z - z0) / 2) * CX + Math.floor((x - x0) / 2), c = C[k];
      if (c !== G_.SEA && c !== G_.SAND && c !== G_.ROCK) continue;
      const n = CANET.de(x, z), m = MORRO.de(x, z);
      if (Math.abs(n[1]) < wC(n[0]) - 0.4 || Math.abs(m[1]) < 2.8) C[k] = G_.ROCK;
      else if (c === G_.ROCK || Math.abs(VIEJO.de(x, z)[1]) < 15) C[k] = groundH(x, z) < -0.05 ? G_.SEA : G_.SAND;
    }
  }

  // =====================================================================================
  //  LAS PIEDRAS
  // =====================================================================================
  const paso = IS_MOBILE ? 2.05 : 1.7, CAS = new Map();
  let nr = 9000;
  const hay = (x, z, r) => {   // ¿ya hay otra pegada?
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const o of CAS.get((Math.floor(x / 2) + i) * 100003 + Math.floor(z / 2) + j) || []) if (Math.hypot(o.x - x, o.z - z) < r) return true;
    return false;
  };
  const fuera = (x, z) => {
    if (x > 1846 && z < -90 || CLUB.dentro(x, z, 0.4) || PASEO.dentro(x, z) && PASEO.de(x, z)[1] > -9.5) return true;
    if (!en(x, z)) return false;
    const [d, v] = CANAL.de(x, z);
    return Math.abs(v) < (d < 84 ? 6.4 : 2.7);
  };
  const mete = o => {
    const k = Math.floor(o.x / 2) * 100003 + Math.floor(o.z / 2);
    if (!CAS.has(k)) CAS.set(k, []);
    CAS.get(k).push(o);
    ROCAS.push(o);
    ESPIGON.apunta(o);
    return o;
  };
  function piedra(x, z, y, p, llana = 0) {
    const q = nr++, r = p * (0.64 + 0.3 * az(q, 3));
    if (fuera(x, z) || hay(x, z, p * 0.52)) return;
    const o = { x, y: y - r * 0.42 + (az(q, 4) - 0.5) * 0.5, z, tipo: 0, sx: r * (0.85 + 0.45 * az(q, 5)), sy: r * (0.72 + 0.3 * az(q, 6)), sz: r * (0.85 + 0.45 * az(q, 7)), ry: az(q, 8) * TAU,
      rx: (az(q, 9) - 0.5) * 0.5, rz: (az(q, 10) - 0.5) * 0.5, t: az(q, 11) };
    for (const l of LLANAS) if (Math.hypot(l.x - x, l.z - z) < 1.1 + r) o.y = Math.min(o.y, l.y - 0.06 - o.sy * 0.93);   // que no tape las losas
    if (o.y + o.sy > groundH(x, z) - 0.05) mete(o);
  }
  // una losa grande y plana para ponerse encima: [x, z, lo alto que quedan los pies]
  const LLANAS = [];
  function losa(l, d, v, y, mira) {
    const [x, z, a] = l.en(d, v), h = a + mira * -Math.PI / 2, sy = 1.15;
    mete({ x, y: y - sy * 0.925, z, tipo: 0, sx: 2, sy, sz: 2, ry: 0.4 + d, rx: 0, rz: 0, t: az(Math.round(d), 77) });
    LLANAS.push({ x, z, y, h, l, d });
  }
  for (const d of [62, 96, 128]) losa(CANET, d, 1.6, 2.15, 1);
  for (const d of [16, 46, NAUT.L - 46, NAUT.L - 26, NAUT.L - 6]) losa(NAUT, d, 4.6, 2.9, 1);
  for (const d of [150, 176, 204, 236]) losa(PANT, d, 4.4, 2.9, 1);
  for (const d of [84, 106]) losa(NAUT2, d, 2.4, 2, 1);
  function lomo(l, w, h, tam = 1) {   // toda la línea de lado a lado, y redonda en las puntas y en los codos
    const p = paso * tam, W = typeof w === 'function' ? w : () => w, y = o => h * (1 - Math.min(1, Math.abs(o)) ** 1.6) - 0.95;
    let fila = 0;
    for (let d = 0; d <= l.L; d += p * 0.94, fila++) {
      const a = W(d), n = Math.ceil(a / p);
      for (let i = -n; i <= n; i++) {
        const q = nr++, o = clamp((i + (fila % 2) * 0.5) / n, -1, 1), [x, z] = l.en(clamp(d + (az(q, 1) - 0.5) * p * 0.55, 0, l.L), o * a + (az(q, 2) - 0.5) * p * 0.5);
        piedra(x, z, y(o), p);
      }
    }
    l.P.forEach(([X, Z], i) => {
      const a = W(i ? i === l.P.length - 1 ? l.L : l.T_[i].d0 : 0), n = Math.ceil(a * a * 3.6 / (p * p));
      for (let k = 0; k < n; k++) {
        const r = a * Math.sqrt((k + 0.5) / n), u = k * 2.39996 + i;
        piedra(X + Math.cos(u) * r, Z + Math.sin(u) * r, y(r / a), p);
      }
    });
  }
  lomo(CANET, wC, 3);
  lomo(MORRO, 3.3, 2.5, 0.86);
  lomo(NAUT, 12.6, 4.2, 1.12);
  lomo(NAUTI, 6, 2.9, 0.95);
  lomo(NAUT2, 8, 3, 1);
  lomo(NAUT3, 6.4, 2.5, 0.95);
  lomo(PANT, 12.4, 4.2, 1.12);
  for (let u = 206; u < 594; u += paso * 0.92) for (let k = 0; k < 4; k++) {   // las que arriman al muro del paseo del Pantalán
    if (u > 224 && u < 238) continue;
    const q = nr++, v = -9.3 - k * 1.5 + (az(q, 1) - 0.5) * 0.7, [x, z] = PASEO.at(u + (k % 2) * paso * 0.5 + (az(q, 2) - 0.5) * 0.8, v), r = 0.85 + 0.4 * az(q, 3);
    if (hay(x, z, 0.85) || x > 1846 && z < -90) continue;
    mete({ x, y: 1.55 + (-9 - v) * 0.16 - r * 0.5 + (az(q, 4) - 0.5) * 0.4, z, tipo: 0, sx: r * 1.15, sy: r * 0.85, sz: r, ry: az(q, 8) * TAU, rx: (az(q, 9) - 0.5) * 0.5,
      rz: (az(q, 10) - 0.5) * 0.5, t: az(q, 11) });
  }
  return { CANAL, CANET, MORRO, NAUT, NAUT2, PANT, ROCAS, LLANAS };
})();
