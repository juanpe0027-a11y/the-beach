'use strict';
// =====================================================================================
//  EL MINIMAPA de la esquina. El mapa grande está en viaje.js.
// =====================================================================================
const mapCv = $('map'), mapCtx = mapCv.getContext('2d');
const MAP = { m: 6.4, x0: -3400, z1: 1120, W: 715, H: 1060 };   // metros por punto; el dibujo va de x -3400 a 3384 y de z 1120 (tierra) a -3456 (mar)
const mapBg = (() => {
  const c = document.createElement('canvas'); c.width = MAP.W; c.height = MAP.H; const g = c.getContext('2d'), im = g.createImageData(c.width, c.height), d = im.data;
  const col = [[14, 74, 99], [226, 205, 160], [120, 110, 98], [178, 173, 164], [150, 140, 126], [116, 138, 88], [196, 120, 92], [40, 92, 96], [30, 104, 130]];
  for (let v = 0; v < c.height; v++) for (let u = 0; u < c.width; u++) {
    const x = MAP.x0 + (v + 0.5) * MAP.m, z = MAP.z1 - (u + 0.5) * MAP.m, h = groundH(x, z), q = groundC(x, z), k = (v * c.width + u) * 4; let p = col[q];
    if (z > 640 && h > 0) p = [150, 146, 128];   // lo de fuera de la valla y el muelle de tierra adentro
    if (q === G_.SEA && h > -2.9) p = [34, 124, 140];
    d[k] = p[0]; d[k + 1] = p[1]; d[k + 2] = p[2]; d[k + 3] = 255;
  }
  g.putImageData(im, 0, 0); g.fillStyle = '#e9e2d0';
  for (const s2 of PIER.bents) g.fillRect((MAP.z1 - PIER.z - PIER.az * s2) / MAP.m, (PIER.x + PIER.ax * s2 - MAP.x0) / MAP.m, 1.5, 1.5);
  g.strokeStyle = '#e9e2d0'; for (const [w, a, b] of [[3, PIER.h0, PIER.h1], [1, PIER.h1, PIER.h1 + 106], ...PIER.decks.map(d => [1.6, ...d])]) { g.lineWidth = w; g.beginPath(); for (const s2 of [a, b]) { const o = a === PIER.h1 ? 7.6 : 0; g.lineTo((MAP.z1 - PIER.z - PIER.az * s2 - PIER.ax * o) / MAP.m, (PIER.x + PIER.ax * s2 - PIER.az * o - MAP.x0) / MAP.m); }; g.stroke(); }
  return c;
})();
const mp = (x, z) => [mapCv.width * 0.5 + (R.z - z) / MAP.m + MAP.ox, mapCv.height * 0.5 + (x - R.x) / MAP.m];
function drawMap() {
  const g = mapCtx, W = mapCv.width;
  // cerca de la costa el mapa se corre para que se vea más tierra; mar adentro, el rider en el centro
  MAP.ox = 0; const z0 = (MAP.z1 - R.z) / MAP.m - W / 2; if (z0 < 0) MAP.ox = z0;
  g.fillStyle = '#0e4a63'; g.fillRect(0, 0, W, mapCv.height); g.drawImage(mapBg, Math.round(-z0 + MAP.ox), Math.round(-((R.x - MAP.x0) / MAP.m - mapCv.height / 2)));
  let [u, v] = mp(R.x, R.z); u = clamp(u, 6, W - 6); v = clamp(v, 6, mapCv.height - 6);
  // el rumbo en el mapa: u = -z, v = +x
  const hu = -Math.sin(R.h), hv = Math.cos(R.h);
  g.save(); g.translate(u, v); g.rotate(Math.atan2(hv, hu));
  g.fillStyle = '#c6f432'; g.strokeStyle = '#0d1620'; g.lineWidth = 2; g.beginPath(); g.moveTo(11, 0); g.lineTo(-7, 6); g.lineTo(-4, 0); g.lineTo(-7, -6); g.closePath(); g.fill(); g.stroke(); g.restore();
  g.fillStyle = '#fff'; g.font = 'bold 15px Arial'; g.fillText('N', 6, 18);
  for (const C of CARS) if (C.apa && !C.used) continue; else if (C.tra && C.onT) { const [a, b] = mp(C.x, C.z); if (a > 0 && a < W && b > 0 && b < mapCv.height) { g.fillStyle = '#cfd8dc'; g.fillRect(a - 2, b - 2, 4, 4); } } else { const [a, b] = mp(C.x, C.z); if (a > 0 && a < W && b > 0 && b < mapCv.height) { g.fillStyle = C.pol || C.ctl ? '#2563ff' : C.K.zod ? '#ff5a1f' : C.K.ski ? '#ffd100' : C.K.quad ? '#d01c20' : '#e2582a'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); if (C !== JEEP) g.rect(a - 4, b - 4, 8, 8); else g.rect(a - 7, b - 5, 14, 10); g.fill(); g.stroke(); } }   // el jeep
  if (R.state === 'walk' && WK.gear && !CAR.load) { const [a, b] = mp(WK.gear.x, WK.gear.z); g.fillStyle = '#ffc56b'; g.strokeStyle = '#0d1620'; g.lineWidth = 2; g.beginPath(); g.rect(clamp(a, 6, W - 6) - 5, clamp(b, 6, mapCv.height - 6) - 5, 10, 10); g.fill(); g.stroke(); }   // tu material
  // los demás de la sala: puntos naranjas con la inicial
  PARTIDA.dibuja(g, mp);
  for (const id in NET.peers) {
    const P = NET.peers[id]; if (PARTIDA.rival(id) || !P.st || !P.st.p || performance.now() - P.seen > 6000) continue;
    let [pu, pv] = mp(P.st.x, P.st.z); pu = clamp(pu, 5, W - 5); pv = clamp(pv, 5, mapCv.height - 5);
    const eq = window.__EQ && __EQ.color(id);   // los de tu equipo, con su color y más grandes
    g.fillStyle = eq || '#ff9a3c'; g.strokeStyle = eq ? '#fff' : '#0d1620'; g.lineWidth = 2; g.beginPath(); g.arc(pu, pv, eq ? 8 : 5, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = '#fff'; g.font = '700 10px system-ui'; g.fillText((P.st.n || '?')[0].toUpperCase(), pu + 7, pv + 4);
  }
  for (const L of LADS) { const [a, b] = mp(...pw(L.u, L.e + 3)); if (a > 0 && a < W && b > 0 && b < mapCv.height) { g.fillStyle = '#f2c21a'; g.strokeStyle = '#0d1620'; g.lineWidth = 1.5; g.beginPath(); g.arc(a, b, 4, 0, TAU); g.fill(); g.stroke(); } }   // las escaleras del Pantalán
  if (window.__GEN) __GEN.draw(g, mp, W, mapCv.height, 2.6);
  if (window.__KET && !KET.on.v) KET.draw(g, mp, 7); if (window.__PES && !PES.on.v) PES.draw(g, mp, 6); if (window.__BUC) BUC.draw(g, mp, 6);
  vicDots(g, mp, W, mapCv.height, 7); polDots(g, mp, W, mapCv.height);
  // flecha del viento (hacia dónde sopla)
  const wu = -WIND.D.z, wv = WIND.D.x;
  g.save(); g.translate(W - 26, 26); g.rotate(Math.atan2(wv, wu));
  g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(-14, 0); g.lineTo(12, 0); g.moveTo(5, -6); g.lineTo(12, 0); g.lineTo(5, 6); g.stroke(); g.restore();
}
