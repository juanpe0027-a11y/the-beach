'use strict';
// =====================================================================================
//  EL MAPA EN GRANDE: se abre al tocar el pequeño. Se arrastra, se acerca con dos dedos (o la rueda, o + y −) y, al
//  pinchar un sitio, te lleva: a la arena o a la calle, andando y con tu material; al agua, en electrofoil si ibas a pie; y si vas en el
//  jeep o en el quad, con él.
// =====================================================================================
const BIG = { on: false, z: 0, x: 0, m: 3, pts: new Map(), was: false };   // z, x: el centro; m: metros por punto
const PLACES = [['Material Puerto', BASE.x, BASE.z + 7], ['Material Canet', BASE2.x, BASE2.z + 7], ['Tablas de surf', BASE3.x, BASE3.z + 7], ['Tablas Pantalán', BASE4.x, BASE4.z + 7], ['Moto de agua Canet', MOTO_HOME.x + 1.2, MOTO_HOME.z + 2.4], ['Moto de agua Puerto', MOTO2_HOME.x + 1.2, MOTO2_HOME.z + 2.4], ['Olas Pantalán', 1650, -40], ['Olas Náutico', -330, -150], ['Playa del Puerto', 911, 165], ['Playa sur', 1469, 100], ['Desembocadura', 60, 40], ['Náutico', -640, -8], ['Motos de agua Náutico', ...MAR.plat[0].b[1].pie, 1], ['Barca de wake', MAR.dock[1][0] + MAR.n[0] * 9, MAR.dock[1][1] + MAR.n[1] * 9, 1], ['Canet · torre 1', -880, -66], ['Canet · torre 2', -1306, -17], ['Canet · torre 3', -1747, 32], ['Almardà', -2300, 60], ['Paseo del Pantalán', ...PASEO.at(22, 0)], ['Escaleras Pantalán', ...pw(911, 38), () => pierArriba(LADS[1])], ['Mar adentro', 400, -2350]];
const bigEl = document.createElement('div'); bigEl.id = 'bigmap'; bigEl.hidden = true;
bigEl.innerHTML = `<canvas></canvas><div class="bmT"><b>¿Adónde vas?</b><span>Pincha en el mapa y te lleva</span></div><button class="bmX" aria-label="Cerrar el mapa">${ICO.svg('x')}</button><div class="bmZ"><button aria-label="Acercar">+</button><button aria-label="Alejar">−</button></div><div class="bmP">${PLACES.map((p, i) => `<button data-i="${i}">${p[0]}</button>`).join('')}</div>`;
document.body.appendChild(bigEl);
const bigCv = bigEl.querySelector('canvas'), bigG = bigCv.getContext('2d');

const bigXY = (x, z) => [innerWidth / 2 + (BIG.z - z) / BIG.m, innerHeight / 2 + (x - BIG.x) / BIG.m];
const bigInv = (u, v) => [BIG.x + (v - innerHeight / 2) * BIG.m, BIG.z - (u - innerWidth / 2) * BIG.m];
function bigClamp() { BIG.m = clamp(BIG.m, 0.35, 9); BIG.x = clamp(BIG.x, -3300, 3300); BIG.z = clamp(BIG.z, -3300, 1050); }
setInterval(() => { if (BIG.on && !BIG.pts.size) drawBig(); }, 400);   // las olas del mapa se mueven
const BIGT = [];   // cada foto, con el mar recortado
function bigTile(t, i) {
  if (BIGT[i]) return BIGT[i]; const im = t.image; if (!im || !im.width) return null;
  const n = FLOJO ? 512 : 1024, c = document.createElement('canvas'), k = document.createElement('canvas'), q = 512; c.width = c.height = n; k.width = k.height = q;
  const g = c.getContext('2d'), h = k.getContext('2d'), d = h.createImageData(q, q); g.drawImage(im, 0, 0, n, n);
  for (let v = 0; v < q; v++) for (let u = 0; u < q; u++) { const x = TERR.x0 + i * 1024 + (u + 0.5) * 2, z = TERR.z0 + (v + 0.5) * 2; d.data[(v * q + u) * 4 + 3] = marAt(x, z) === 1 || marAt(x, z) === 4 ? 255 : groundC(x, z) === G_.SEA && x < TERR.x1 && z < TERR.z1 ? clamp(-groundH(x, z) * 380, 0, 255) : 0; }
  h.putImageData(d, 0, 0); g.globalCompositeOperation = 'destination-out'; g.drawImage(k, 0, 0, n, n); return BIGT[i] = c;
}
function drawBig() {
  if (!BIG.on) return; const g = bigG, D = Math.min(devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight, m = BIG.m;
  if (bigCv.width !== Math.round(W * D) || bigCv.height !== Math.round(H * D)) { bigCv.width = Math.round(W * D); bigCv.height = Math.round(H * D); }
  g.setTransform(D, 0, 0, D, 0, 0); g.fillStyle = '#0e4a63'; g.fillRect(0, 0, W, H);
  { const [u, v] = bigXY(MAP.x0, MAP.z1); g.drawImage(mapBg, u, v, MAP.W * MAP.m / m, MAP.H * MAP.m / m); }
  // la foto aérea de verdad, solo sobre tierra y orilla
  MAPALEJOS.dibuja(g, bigXY, m);
  TILES.forEach((t, i) => { const im = bigTile(t, i); if (!im) return; const s = 1024 / im.width / m, [u, v] = bigXY(TERR.x0 + i * 1024, TERR.z0); g.save(); g.transform(0, s, -s, 0, u, v); g.drawImage(im, 0, 0); g.restore(); });
  if (window.__MNU) MUNUEVO.mapa(g, bigXY, m);
  marDibuja(g, bigXY, m);
  const dot = (x, z, r, c, txt, sq) => { const [u, v] = bigXY(x, z); if (u < -40 || v < -40 || u > W + 40 || v > H + 40) return; g.fillStyle = c; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); if (sq) g.rect(u - r, v - r * 0.75, r * 2, r * 1.5); else g.arc(u, v, r, 0, TAU); g.fill(); g.stroke(); if (txt) label(txt, u + r + 5, v + 4); };
  const label = (t, u, v) => { g.font = '700 13px system-ui, Arial'; g.lineWidth = 3.5; g.strokeStyle = 'rgba(8,20,30,.85)'; g.strokeText(t, u, v); g.fillStyle = '#fff'; g.fillText(t, u, v); };
  g.strokeStyle = '#e9e2d0'; g.lineWidth = Math.max(2, 14 / m); { const pt = u => bigXY(PIER.x + PIER.ax * u, PIER.z + PIER.az * u), seg = (a, b) => { g.beginPath(); g.moveTo(...pt(a)); g.lineTo(...pt(b)); g.stroke(); }; for (const q of PIER.bents) seg(q - 1.5, q + 1.5); for (const d of PIER.decks) seg(...d); seg(PIER.h0, PIER.h1); const w = u => { const [x, z] = [PIER.x + PIER.ax * u - PIER.az * 7.6, PIER.z + PIER.az * u + PIER.ax * 7.6]; return bigXY(x, z); }, lw = g.lineWidth; g.lineWidth = Math.max(1.5, 3 / m); g.beginPath(); g.moveTo(...w(PIER.h1)); g.lineTo(...w(PIER.h1 + 104)); g.stroke(); g.lineWidth = lw; const [fu, fv] = w(PIER.h1 + 104); g.fillStyle = '#e2473a'; g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.arc(fu, fv, 5, 0, TAU); g.fill(); g.stroke(); if (m < 2.5) label('Faro', fu + 9, fv + 4); }
  // las olas que hay ahora mismo: la cresta y, en blanco, lo que ya ha roto
  { const now = Date.now() / 1000, cy = Math.floor(now / WAVES.cyc); g.lineCap = 'round'; for (const P of SPOTS) for (const v of [...waveSet(P, cy - 2), ...waveSet(P, cy - 1), ...waveSet(P, cy)]) { const t = now - v.at; if (t < 0.5 || t > P.life - 3) continue; const s = P.s0 + P.c * t, pp = SURF_VP * (t - SURF_TB), ln = (a, b, c, k) => { let on = false; g.strokeStyle = c; g.lineWidth = k; g.beginPath(); for (let al = a; al <= b; al += 5) { const L = P.l0 + P.sd * al, x = P.dx * s + P.lx * L, z = P.dz * s + P.lz * L; if (groundC(x, z) !== G_.SEA) { on = false; continue; } const p = bigXY(x, z); on ? g.lineTo(...p) : g.moveTo(...p); on = true; } g.stroke(); }; ln(pp, pp + 130, 'rgba(120,235,225,.8)', Math.max(1.5, 4 / m)); ln(pp - 60, pp, '#fff', Math.max(2.5, 7 / m)); } g.lineCap = 'butt'; }
  for (const [n, x, z] of PLACES.slice(6)) { if (n === 'El velero') continue; const [u, v] = bigXY(x, z); g.fillStyle = '#fff'; g.beginPath(); g.arc(u, v, 3, 0, TAU); g.fill(); label(n, u + 8, v + 4); }
  for (const [x, z] of TOWERS) dot(x, z, 4, '#7a4a30');
  for (const [x, z] of [[-1291, 18], [907, 247]]) dot(x, z, 7, '#d3222a', m < 2.5 ? 'Socorristas' : '', true); dot(-1279, -20, 7, '#1c57a5', m < 1.6 ? 'Punto accesible' : '', true);
  for (const P of POSTS) dot(P.x, P.z, 7, '#ffc56b', m < 2.5 ? P.surf ? 'Tablas de surf' : 'Material' : '');
  PLAT.draw(g, bigXY); for (const M of [...SILMOT.L, ...(window.__ZOD ? [ZOD.c] : [])]) dot(M.x, M.z, 5, '#19c2d8', m < 0.4 ? M.K.nm : '', true);
  for (const M of MOTOS) dot(M.x, M.z, 7, '#ffd100', m < 1.6 ? 'Moto de agua' : '', true);
  for (const C of CARS) if (C.pol) dot(C.x, C.z, 6, '#2563ff', m < 1.6 && C.pol.cars[0] === C ? 'Policía' : '', true);
  if (VID.rol() === 'poli') for (const c of UNITS.filter(u => u.m === 'ser' && u.c).map(u => u.c)) dot(c.x, c.z, 6, '#7fb2ff', m < 1.6 ? 'Tu ' + c.K.n.toLowerCase() : '', true);
  for (const S of CTL.SITIOS) dot(S.x, S.z, 7, '#2563ff', m < 2.4 ? 'Control de policía' : '', true);
  dot(JEEP.x, JEEP.z, 7, '#e2582a', m < 1.2 ? 'Jeep' : '', true); for (const C of CARS) if (C.K === QUAD.K || C === QCA) dot(C.x, C.z, 6, '#d01c20', m < 1.2 ? 'Quad' : '', true);
  PARTIDA.dibuja(g, bigXY); CETA.dibuja(g, bigXY, m);
  for (const id in NET.peers) { const P = NET.peers[id]; if (!PARTIDA.rival(id) && P.st && P.st.p && performance.now() - P.seen < 6000) { const eq = window.__EQ && __EQ.color(id); dot(P.st.x, P.st.z, eq ? 10 : 7, eq || '#ff9a3c', P.st.n || 'Rider'); } }
  for (const L of LADS) dot(...pw(L.u, L.e + 3), 5, '#f2c21a', m < 1.6 ? 'Escalera' : '');
  if (window.__GEN) __GEN.draw(g, bigXY, W, H, 4);
  if (window.__KET && !KET.on.v) KET.draw(g, bigXY, 11); if (window.__PES && !PES.on.v) PES.draw(g, bigXY, 9); if (window.__BUC) BUC.draw(g, bigXY, 10);
  vicDots(g, bigXY, W, H, 10, label);
  const [u, v] = bigXY(R.x, R.z); g.save(); g.translate(u, v); g.rotate(Math.atan2(Math.cos(R.h), -Math.sin(R.h))); g.fillStyle = '#c6f432'; g.strokeStyle = '#0d1620'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(17, 0); g.lineTo(-11, 10); g.lineTo(-6, 0); g.lineTo(-11, -10); g.closePath(); g.fill(); g.stroke(); g.restore(); label('Tú', u + 16, v - 10);
}
function openMap() {
  if (!GAME.running || BIG.on) return; BIG.on = true; BIG.was = GAME.paused; GAME.paused = true; sfxUpdate(); BIG.pts.clear();
  for (const t of touches.values()) { IN[t.side].on = false; IN[t.side].x = IN[t.side].y = 0; } touches.clear();
  BIG.m = 1700 / Math.min(innerWidth, innerHeight); BIG.x = R.x; BIG.z = R.z > -500 ? Math.min(R.z, 150) - innerWidth * BIG.m * 0.08 : R.z; bigClamp(); bigEl.hidden = false; drawBig();
}
function closeMap() { if (!BIG.on) return; BIG.on = false; GAME.paused = BIG.was; bigEl.hidden = true; sfxUpdate(); }
setInterval(drawBig, 300); addEventListener('resize', drawBig);

// ---- el mapa pequeño, como botón
mapCv.addEventListener('pointerdown', e => e.stopPropagation()); mapCv.addEventListener('click', openMap);
addEventListener('keydown', e => { if (e.code === 'KeyG' && !e.repeat && !e.target.closest('input')) BIG.on ? closeMap() : openMap(); if (e.code === 'Escape') closeMap(); });
// ---- arrastrar, pellizcar y pinchar
for (const n of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) bigEl.addEventListener(n, e => e.stopPropagation());
bigCv.addEventListener('pointerdown', e => { try { bigCv.setPointerCapture(e.pointerId); } catch (q) {} if (!BIG.pts.size) BIG.mv = 0; BIG.pts.set(e.pointerId, [e.clientX, e.clientY]); });
const bigZoom = (k, u, v) => { const [x, z] = bigInv(u, v); BIG.m = clamp(BIG.m * k, 0.35, 9); const [x2, z2] = bigInv(u, v); BIG.x += x - x2; BIG.z += z - z2; bigClamp(); drawBig(); };
bigCv.addEventListener('pointermove', e => {
  const p = BIG.pts.get(e.pointerId); if (!p) return; const q = [e.clientX, e.clientY];
  if (BIG.pts.size === 1) { BIG.mv += Math.hypot(q[0] - p[0], q[1] - p[1]); if (BIG.mv > 9) { BIG.z += (q[0] - p[0]) * BIG.m; BIG.x -= (q[1] - p[1]) * BIG.m; bigClamp(); drawBig(); } }
  else { BIG.mv = 99; const o = [...BIG.pts].find(([k]) => k !== e.pointerId)[1], d0 = Math.hypot(p[0] - o[0], p[1] - o[1]), d1 = Math.hypot(q[0] - o[0], q[1] - o[1]); if (d1 > 10) bigZoom(d0 / d1, (q[0] + o[0]) / 2, (q[1] + o[1]) / 2); }
  BIG.pts.set(e.pointerId, q);
});
bigCv.addEventListener('pointerup', e => { const had = BIG.pts.delete(e.pointerId); if (!had || BIG.pts.size || BIG.mv > 9) return;
  if (window.__KET && GAME.running && !KET.on.v) { const [u, v] = bigXY(KET.S.x, KET.S.z); if (Math.hypot(u - e.clientX, v - e.clientY) < 20) { BIG.was = false; closeMap(); KET.salta(); return; } }   // si tocas el velero, a bordo
  travel(...bigInv(e.clientX, e.clientY)); });
bigCv.addEventListener('pointercancel', e => { BIG.pts.delete(e.pointerId); BIG.mv = 99; });
bigCv.addEventListener('wheel', e => { e.preventDefault(); bigZoom(e.deltaY > 0 ? 1.2 : 1 / 1.2, e.clientX, e.clientY); }, { passive: false });
bigEl.querySelector('.bmX').onclick = closeMap;
{ const [a, b] = bigEl.querySelectorAll('.bmZ button'); a.onclick = () => bigZoom(1 / 1.5, innerWidth / 2, innerHeight / 2); b.onclick = () => bigZoom(1.5, innerWidth / 2, innerHeight / 2); }
// ir a un sitio de PLACES por su número: lo usan los botones de aquí y el IR del mapa nuevo (mejoras/mapa.js)
function irSitio(i) {
  const p = PLACES[i];
  if (!p || !GAME.running || PARTIDA.quieto()) return;
  if (!p[3]) return travel(p[1], p[2]);
  BIG.was = false;
  closeMap();
  if (typeof p[3] === 'function') return p[3]();
  landAt(p[1], p[2]);   // los del pantalán, directos
  WK.cy = R.h = Math.atan2(MAR.n[1], MAR.n[0]) + (p[3] - 1) * 0.5;
  say('EL NÁUTICO<small>acércate y súbete</small>', 'info', 2);
}
bigEl.querySelector('.bmP').onclick = e => { const b = e.target.closest('button'); if (b) irSitio(b.dataset.i); };

// =====================================================================================
//  VIAJAR
// =====================================================================================
// el sitio bueno más cercano al que se ha pinchado
function nearestSpot(x, z, ok, max = 700, step = 3) {
  if (ok(x, z)) return [x, z];
  for (let r = step; r < max; r += step * (r > 60 ? 2 : 1)) for (let i = 0, n = Math.max(8, Math.round(r * 0.8)); i < n; i++) { const a = i / n * TAU, u = x + Math.cos(a) * r, v = z + Math.sin(a) * r; if (ok(u, v)) return [u, v]; }
  return null;
}
const inTerr = (x, z, m = 14) => ESPIGON.pasa(x, z) || z >= TERR.z1 - m && x > 1474 && BORDE.dentro(x, z) || x > TERR.x0 + m && x < TERR.x1 - m && z > TERR.z0 + m && z < TERR.z1 - m;
const footOK = (x, z) => inTerr(x, z) && groundH(x, z) > 0.3 && groundC(x, z) !== G_.LAG && [[0, 0], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]].every(([a, b]) => canWalk(x + a, z + b));
const seaOK = (x, z) => groundC(x, z) === G_.SEA && groundH(x, z) < -1.2 && [0, 1, 2, 3, 4, 5, 6, 7].every(k => [12, 25].every(r => !solidAt(x + Math.cos(k * TAU / 8) * r, z + Math.sin(k * TAU / 8) * r, GAME.mode)));
const carOK = (x, z) => { if (!inTerr(x, z, 20) || groundH(x, z) < 0.3) return false; CAR.near = OBST.filter(o => Math.abs(o[0] - x) < 8 && Math.abs(o[1] - z) < 8); for (const it of BASE.items) if (it.g.visible) CAR.near.push([it.x, it.z, 0.8]); for (const o of CARS) if (o !== CAR) CAR.near.push([o.x, o.z, o.K.l + 0.5]); return carHit(x, z, CAR.h) === 0; };
function travel(x, z) {
  if (!GAME.running || PARTIDA.quieto()) return; x = clamp(x, -3350, ESPIGON.pasa(x, z) ? 4300 : 3350); z = clamp(z, -3350, 1105);
  if (WK.ph === 'drive' && CAR.K.ski) { const q = nearestSpot(x, z, seaOK, 1500); if (!q) return; Object.assign(MOTO, { x: q[0], z: q[1], v: 0, vy: 0, air: false, off: false }); MOTO.h = MOTO.vh = groundC(x, z) === G_.SEA && z < -900 ? MOTO.h : seaward(q[0], q[1]); settleMoto(-1); WK.look = null; WK.cy = MOTO.h; trail.pts.length = 0; BIG.was = false; closeMap(); say(zoneName(...q), 'info', 1.6); return; }
  // en la barca de wake o en el velero, si pinchas en el mar vas con ellos
  if (window.__PES && PES.on.v && !PES.on.seat && groundC(x, z) === G_.SEA && groundH(x, z) < -0.3) { const q = nearestSpot(x, z, seaOK, 1500); if (q) { PES.put(...q); BIG.was = false; closeMap(); say(zoneName(...q), 'info', 2); return; } }
  if (window.__KET && (KET.on.v && !KET.on.seat || __TW.on.v && __TW.on.mode === 'pilot') && groundC(x, z) === G_.SEA && groundH(x, z) < -0.3) { const q = nearestSpot(x, z, seaOK, 1500); if (q) { KET.on.v ? KET.put(...q) : __TW.put(...q); BIG.was = false; closeMap(); say(zoneName(...q), 'info', 2); return; } }
  const arriba = Math.abs(pl(x, z)[1]) < 40 && nearestSpot(x, z, pisoPier, clamp(4 * BIG.m, 3, 12), 1);   // encima del Pantalán
  if (arriba) { BIG.was = false; closeMap(); pierSobre(...arriba); return; }
  const c = groundC(x, z), land = c !== G_.SEA || groundH(x, z) > -0.3, drv = WK.ph === 'drive' && land; let p;   // conduciendo, si tocas el agua, el coche se queda
  if (land && !ESPIGON.pasa(x, z)) { x = clamp(x, TERR.x0 + 25, TERR.x1 - 25); z = clamp(z, TERR.z0 + 25, x > 1474 ? 1105 : TERR.z1 - 25); }
  if (drv) { p = nearestSpot(x, z, carOK, 1500, 4); if (p) { CAR.x = p[0]; CAR.z = p[1]; CAR.v = CAR.st = 0; CAR.vh = CAR.h; WK.look = null; WK.cy = CAR.h; const C = CAR; settleCar(-1); CAR = C; } }
  else if (land) { p = nearestSpot(x, z, footOK); if (p) landAt(...p); }
  else {
    p = nearestSpot(x, z, seaOK);
    if (p && R.state === 'walk') {   // si ibas andando o en coche, siempre en electrofoil
      if (!isFoilE(GEAR.sb)) setSup(EFOIL.IDS[0]);
      setMode('sup');
    }
    if (p) sailAt(...p);
  }
  if (!p) { bigEl.querySelector('.bmT span').textContent = 'Ahí no se puede ir: prueba un poco más al lado'; return; }
  bigEl.querySelector('.bmT span').textContent = 'Pincha en el mapa y te lleva'; BIG.was = false; closeMap();
  const far = land && !drv && WK.gear && Math.hypot(WK.gear.x - R.x, WK.gear.z - R.z); say(zoneName(p[0], p[1]) + (far > 40 ? '<small>tu material te espera en la arena, a ' + far.toFixed(0) + ' m</small>' : ''), 'info', 2);
}
function landAt(x, z) {
  $('trick').style.opacity = 0;   // el saludo del principio no viaja contigo
  const none = !!(WK.none && R.state === 'walk'); walkOff(); trail.pts.length = 0;
  Object.assign(WK, { mix: 1, sp: 0, cr: 0, carry: 0, right: 0, kg: 1, side: 0, bar: none ? 'hand' : 'ground', gear: null, ks: BASE.ks || null, bd: { to: none ? 'feet' : 'ground', t: 0, d: 0 }, wg: { to: none ? 'ride' : 'ground', t: 0, d: 0 }, stuck: 0, none, item: null, near: false, car: false, arr: false, press: true, camT: 9, cp: 0.2, look: null });
  Object.assign(R, { state: 'walk', x, z, y: groundH(x, z), v: 0, air: null, vy: 0, toShore: false, leave: 0, gybe: 0, charge: 0, surf: 0, surfOn: false, foilOn: false, foil: 0, wave: 0, yaw: Math.PI / 2, h: -Math.PI / 2 });
  trick.rotation.set(0, 0, 0); WK.in = Math.PI / 2; WK.cy = R.h; setPh('free'); if (none) { nude(); return; }
  // el material viaja contigo: se queda en la arena más cercana
  const q = nearestSpot(x + 2.6, z - 1.6, (a, b) => groundC(a, b) === G_.SAND && groundH(a, b) > 0.6 && footOK(a, b) && Math.hypot(a - x, b - z) > 1.8, 900, 2) || [BASE.x + 20, BASE.z - 8], a = -1.4, w = GAME.mode === 'wing';
  WK.gear = { x: q[0], z: q[1], a, wx: q[0] + (w ? 2.4 : 0.75), wz: q[1] + (w ? 0.3 : 0.1), bx: q[0] + Math.cos(a) * 0.75, bz: q[1] + Math.sin(a) * 0.75 }; WK.in = inland(q[0], q[1]);
  boardGroup.visible = true; showGear(true); if (GAME.mode === 'kite') { R.x = q[0]; R.z = q[1]; WK.ks = kiteSpot(); R.x = x; R.z = z; }
}
function sailAt(x, z) {
  walkOff(); const phi = Math.atan2(WIND.F.z, WIND.F.x), free = s => { const h = phi + s * 100 * DEG; let d = 0; while (d < 200 && !solidAt(x + Math.cos(h) * d, z + Math.sin(h) * d, GAME.mode)) d += 5; return d; };
  if (free(-R.s) > free(R.s)) R.s = -R.s;
  Object.assign(R, { x, z, y: 0, vy: 0, air: null, state: 'ride', v: GAME.mode === 'sup' ? 0.5 : 6, charge: 0, gybe: 0, foil: 0, foilOn: false, leave: 0, toShore: false, surf: 0, surfOn: false, yr: 0, turn: 0, h: GAME.mode === 'sup' ? -Math.PI / 2 : phi + R.s * 100 * DEG });
  trick.rotation.set(0, 0, 0); trail.pts.length = 0; CAM.off = CAM.lookOff = null; CAM.h = R.h; snapKite(); KITE.prev = null;
}
