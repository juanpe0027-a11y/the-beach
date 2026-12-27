'use strict';
// =====================================================================================
//  LAS ESCALERAS DEL PANTALÁN: te acercas con lo que lleves (kite, wing, tabla o moto de agua), SUBIR, y amarras al lado,
//  nadas hasta la escalera y trepas. Arriba se anda por el tablero, la plataforma y la pasarela hasta el faro; en el borde te
//  asomas y SALTAR AL AGUA, de cabeza o con un mortal (mortales.js). Al caer te quedas nadando, libre: tu material flota donde lo
//  dejaste y, si te acercas, VOLVER A LA TABLA. Nadando por tu cuenta también sale SUBIR (PL.libre).
//  Desde el mapa: pierSobre, tocando encima del Pantalán.
//  WK.ph === 'pier' y PL.s: moor → hop → swim → climb → over → top → dive → back → board (→ mount o sit, de andar.js y moto.js)
//  u: a lo largo del Pantalán; v: a lo ancho (+v, el lado de las escaleras). La altura del tablero va en y.
// =====================================================================================
const LADS = [{ u: 465, e: 4, y: 7.5, round: true }, { u: 911, e: 10, y: 7.7 }, { u: 1031, e: 10, y: 7.7 }];
const PL = { on: false, s: '', t: 0, L: null, moto: false, libre: false, wet: false, near: null, wait: 0, edge: null, lean: 0, cph: 0, th: 0, way: [], left: 0, keep: false, craft: null };
const pw = (u, v) => [PIER.x + PIER.ax * u - PIER.az * v, PIER.z + PIER.az * u + PIER.ax * v], pl = (x, z) => { const a = x - PIER.x, b = z - PIER.z; return [a * PIER.ax + b * PIER.az, b * PIER.ax - a * PIER.az]; };
const VDIR = Math.atan2(PIER.ax, -PIER.az), UDIR = Math.atan2(PIER.az, PIER.ax);   // hacia dónde miran +v y +u
const gearH = (x, z) => PL.wet ? surfaceH(x, z, GAME.t) : groundH(x, z);   // el material: en la arena o flotando
const vLad = L => L.e + 3.05, mooring = L => [L.u + 3.3, L.e + 5.9];

// ---- los bloques con su escalera
{
  const g = new T.Group(); g.position.set(PIER.x, 0, PIER.z); g.rotation.y = -Math.asin(PIER.ax); world.add(g);
  const RU = 0x8a4a2a, RD = 0x6b3820, YE = 0xf2c21a, BK = 0x1c1d1f, CE = 0xb9b2a0, ps = [];
  const sign = canvasTex(256, 96, (c, w, h) => { c.fillStyle = '#f2c21a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#15171a'; c.lineWidth = 8; c.strokeRect(6, 6, w - 12, h - 12); c.fillStyle = '#15171a'; c.font = '900 42px Arial'; c.textAlign = 'center'; c.fillText('ESCALERA', w / 2, 63); });
  for (const L of LADS) {
    const x = L.e + 1.6, z = -L.u, H = L.y + 5, B = (w, h, d, c, a, y, b, r) => ps.push([new T.BoxGeometry(w, h, d), c, [a, y, b], r || [0, 0, 0]]);
    if (L.round) {   // el pilote redondo, de tablestacas oxidadas
      ps.push([new T.CylinderGeometry(1.3, 1.3, H, 24), RU, [x, L.y - H / 2 - 0.1, z]]);
      for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; B(0.12, H - 0.1, 0.24, i % 2 ? RD : RU, x + 1.33 * Math.cos(a), L.y - H / 2 - 0.12, z + 1.33 * Math.sin(a), [0, -a, 0]); }
      ps.push([new T.CylinderGeometry(1.45, 1.45, 0.2, 24), CE, [x, L.y - 0.1, z]]);
    } else {   // las defensas: cuatro tubos con su marco y las gomas negras por fuera
      for (const a of [-1.1, 1.1]) for (const b of [-1.1, 1.1]) ps.push([new T.CylinderGeometry(0.2, 0.2, H, 12), RU, [x + a, L.y - H / 2 - 0.1, z + b]]);
      for (const y of [0.9, 3.2, 5.4]) for (const b of [-1.1, 1.1]) { B(2.4, 0.26, 0.2, RD, x, y, z + b); B(0.2, 0.26, 2.4, RD, x + b, y, z); }
      for (const b of [-0.85, 0.85]) B(0.34, 5.6, 0.42, BK, x + 1.3, 3.1, z + b);
      B(2.9, 0.2, 2.9, CE, x, L.y - 0.1, z);
    }
    B(2.4, 0.12, 1.7, CE, L.e + 0.4, L.y - 0.07, z);   // la plancha hasta el tablero
    for (const b of [-0.27, 0.27]) { B(0.07, L.y + 2.5, 0.07, YE, vLad(L), (L.y - 0.3) / 2, z + b); B(0.9, 0.06, 0.06, YE, vLad(L) - 0.45, L.y + 1.1, z + b); B(0.06, 1.1, 0.06, YE, vLad(L) - 0.9, L.y + 0.55, z + b); }
    for (let y = -1.3; y < L.y + 0.1; y += 0.3) B(0.05, 0.05, 0.54, YE, vLad(L), y, z);
    for (const y of [1.6, 4.4, L.y - 0.3]) for (const b of [-0.27, 0.27]) B(0.6, 0.05, 0.05, YE, vLad(L) - 0.3, y, z + b);
    { const s = new T.Mesh(new T.PlaneGeometry(1.7, 0.64), MAT(0xffffff, 0.6, 0, { map: sign, side: T.DoubleSide })); s.position.set(vLad(L) - 0.1, L.y - 1.6, z + 1.35); s.rotation.y = Math.PI / 2; g.add(s); }
  }
  const m = new T.Mesh(mergeParts(ps), MAT(0xffffff, 0.85, 0.1, { vertexColors: true })); m.castShadow = m.receiveShadow = true; g.add(m);
}

// ---- por dónde se anda arriba: devuelve la altura del suelo, o null
function topH(u, v) {
  for (const L of LADS) if (Math.abs(u - L.u) < 1.1 && v > L.e - 1 && v < L.e + 2.75) return L.y;
  if (u > 354.4 && u < 473.6 && Math.abs(v) < 3.72) return u > 362 && u < 437.2 && v > 1.2 && v < 3.2 ? null : 7.5;
  if (u > PIER.h0 + 0.3 && u < PIER.h1 - 0.3 && Math.abs(v) < 9.72) return 7.7;
  if (u > PIER.h1 - 2 && u < PIER.h1 + 104 && Math.abs(v - 7.6) < 0.7) return 7.58;
  { const a = u - PIER.h1 - 105, b = v - 7.6, d = Math.hypot(a, b); if (d < 2.55 && Math.hypot(a + 0.2, b) > 0.75) return 7.4; }
  return null;
}
const deckOver = (u, v) => u > 353 && u < 475 && Math.abs(v) < 4.6 ? 7.5 : u > PIER.h0 - 0.5 && u < PIER.h1 + 0.5 && Math.abs(v) < 10.8 ? 7.7 : u > PIER.h1 && u < PIER.h1 + 109 && Math.abs(v - 7.6) < 3 ? 7.5 : null;
function edgeAt() {   // hacia dónde se puede saltar: sin suelo delante y con agua libre debajo
  const [u0] = pl(R.x, R.z); if (u0 > PIER.h1 + 0.4 && u0 < PIER.h1 + 102.3) return null;   // la pasarela va cerrada por los lados
  for (const k of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2]) {
    const a = R.h + k, c = Math.cos(a), s = Math.sin(a), at = d => pl(R.x + c * d, R.z + s * d);
    if (topH(...at(0.95)) !== null || deckOver(...at(3.4)) !== null) continue;
    if (![3.6, 4.6, 5.6].every(d => !solidAt(R.x + c * d, R.z + s * d, 'sup'))) continue;
    if (!LADS.every(L => { const [p, q] = at(4.6); return Math.hypot(p - L.u, q - L.e - 1.6) > 2.3; })) continue;
    if (PL.craft && Math.hypot(R.x + c * 4.6 - PL.craft[0], R.z + s * 4.6 - PL.craft[1]) < 2) continue;
    return a;
  }
  return null;
}

// =====================================================================================
//  LLEGAR
// =====================================================================================
const riding = () => R.state === 'ride' && !R.toShore && GAME.running, onMoto = () => WK.ph === 'drive' && CAR === MOTO && !MOTO.air;
const bLad = document.getElementById('bLad');
function pierWatch(dt) {   // el botón SUBIR y los bloques, que no se atraviesan
  PL.wait = Math.max(0, PL.wait - dt); const mo = onMoto(), ok = riding() || mo, X = mo ? MOTO : R; PL.near = null;
  if (!PL.on && !PL.wait && GAME.running && NAD.on() && !NAD.S.clava) {   // nadando
    const [u, v] = pl(R.x, R.z);
    PL.near = LADS.find(L => v > L.e - 1 && Math.hypot(u - L.u, v - vLad(L)) < 14) || null;
  }
  if (ok) {
    const [u, v] = pl(X.x, X.z);
    if (u > 420 && u < 1080 && Math.abs(v) < 60) for (const L of LADS) {
      const a = u - L.u, b = v - L.e - 1.6, d = Math.hypot(a, b), r = mo ? 2.5 : 2.1;
      if (d < r && d > 0.01) { [X.x, X.z] = pw(L.u + a / d * r, L.e + 1.6 + b / d * r); X.v *= Math.exp(-3 * dt); }
      if (!PL.wait && v > L.e + 1 && d < 26) PL.near = L;
    }
  }
  const lab = PL.near ? 'SUBIR AL PANTALÁN' : PL.on && PL.s === 'back' && PL.left > 9 ? 'LLEGAR YA' : '';
  if (lab !== PL.lab) { PL.lab = lab; bLad.textContent = lab; bLad.hidden = !lab; }
}
function ladPress() {
  if (GAME.paused || !GAME.running) return; if (PL.near) { if (NAD.on()) pierNada(PL.near); else pierBegin(PL.near); return; }
  if (PL.on && PL.s === 'back' && PL.way.length) { const q = PL.way[PL.way.length - 1]; [R.x, R.z] = pw(q[0], q[1] + 2.5); PL.way = [q]; WK.look = null; }
}
bLad.onclick = ladPress; addEventListener('keydown', e => { if (e.code === 'KeyT' && !e.repeat && !e.target.closest('input')) ladPress(); });
const setPl = s => { PL.s = s; PL.t = 0; };
function pierNada(L) {   // ya estás en el agua: vas a la escalera, rodeando el bloque si hace falta, y trepas
  const [u, v] = pl(R.x, R.z), way = [[L.u, vLad(L) + 1]];
  if (v < vLad(L) + 0.6) way.unshift([L.u + (u < L.u ? -3 : 3), vLad(L) + 0.8]);
  IN.btn.jump = false;
  Object.assign(PL, { on: true, L, moto: false, libre: true, near: null, lean: 0, edge: null, th: Math.PI / 2, craft: null, way, left: 0, wt: 0 });
  Object.assign(WK, { near: false, car: false, item: null, ns: null, press: true, camT: 9, look: null });
  setPh('pier');
  setPl('swim');
}
function pierBegin(L) {
  const mo = onMoto(), X = mo ? MOTO : R, a0 = X.h, [mx, mz] = pw(...mooring(L)), al = Math.cos(a0 - UDIR) >= 0 ? UDIR : UDIR + Math.PI; IN.btn.jump = false;
  Object.assign(PL, { on: true, L, moto: mo, libre: false, wet: false, near: null, lean: 0, edge: null, th: 0, x0: X.x, z0: X.z, h0: a0, h1: al, mx, mz, craft: [mx, mz], d: clamp(Math.hypot(X.x - mx, X.z - mz) / 5.5, 0.9, 4.5), way: [], left: 0, wt: 0 });
  if (mo) { MOTO.v = 0; MOTO.gas = 0; MOTO.st = 0; MOTO.lean = 0; MOTO.pit = 0; MOTO.seat = 1; }
  else { R.air = null; trick.rotation.set(0, 0, 0); Object.assign(WK, { mix: 0, sp: 0, cr: 0, carry: 0, right: 0, kg: 0, pu: 0, side: 0, bar: 'hand', gear: null, ks: null, none: false, bd: { to: 'feet' }, wg: { to: 'ride' }, stuck: 0 }); Object.assign(R, { toShore: false, gybe: 0, charge: 0, surf: 0, surfOn: false, foilOn: false, state: 'walk' }); }
  Object.assign(WK, { near: false, car: false, item: null, ns: null, press: true, camT: 9, cy: VDIR + Math.PI + 0.55, cp: 0.16, cd: 9, look: null }); setPh('pier'); setPl('moor'); say('AL PANTALÁN<small>amarras y nadas hasta la escalera</small>', 'info', 2);
}
const pierArriba = L => pierSobre(...pw(L.u, L.e + 1.1));
const pisoPier = (x, z) => [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].every(([a, b]) => topH(...pl(x + a, z + b)) !== null);
function pierSobre(x, z) {   // desde el mapa: ya arriba, a pie; el coche o la moto se quedan donde estén y el material, en la arena
  landAt(x, z);
  Object.assign(PL, { on: true, L: LADS.reduce((a, b) => Math.abs(b.u - pl(x, z)[0]) < Math.abs(a.u - pl(x, z)[0]) ? b : a), moto: false, libre: true, wet: false,
    near: null, lean: 0, edge: null, th: 0, craft: null, way: [], left: 0, wt: 0 });
  Object.assign(R, { x, z, y: topH(...pl(x, z)) ?? 7.6, h: VDIR + Math.PI });
  Object.assign(WK, { mix: 1, sp: 0, cy: R.h, press: true });
  setPh('pier');
  setPl('top');
  say('ESTÁS ARRIBA<small>anda hasta el borde, asómate y salta al agua</small>', 'clean', 3);
}
function pierQuit() { PL.on = PL.wet = false; PL.lean = 0; PL.edge = null; PL.s = ''; PL.craft = null; PL.wait = 6; }

// ---- el material se queda flotando junto a la escalera; la cometa, tumbada en el agua lejos del Pantalán
function dropAfloat() {
  PL.wet = true; const a = R.h, s = Math.sin(a), c = Math.cos(a), x = R.x, z = R.z, sup = GAME.mode === 'sup', vx = Math.cos(VDIR), vz = Math.sin(VDIR);
  WK.gear = { x, z, a, wx: sup ? x - s * 0.7 : x + vx * 2.4, wz: sup ? z + c * 0.7 : z + vz * 2.4, bx: x + vx * 0.8, bz: z + vz * 0.8 };
  WK.mix = 1; moveGear('bd', boardGroup, 'ground', 0.4); if (GAME.mode !== 'kite') moveGear('wg', handObj(), 'ground', 0.7);
  if (GAME.mode === 'kite') { WK.bar = 'ground'; const D = WIND.D, F = WIND.F, k = clamp(angDiff(VDIR, Math.atan2(D.z, D.x)), -1, 1); WK.ks = { p: V3(x + Math.cos(VDIR + k) * 20, 0.3, z + Math.sin(VDIR + k) * 20), q: COMETAS.qSuelo(F, new T.Quaternion()) }; }
}
function swimTo(dt, sp) {   // nada hacia el siguiente punto; true al llegar al último
  const [x, z] = pw(...PL.way[0]), d = Math.hypot(x - R.x, z - R.z), a = Math.atan2(z - R.z, x - R.x), n = PL.way.length; PL.left = d; for (let i = 1; i < n; i++) PL.left += Math.hypot(PL.way[i][0] - PL.way[i - 1][0], PL.way[i][1] - PL.way[i - 1][1]);
  if (d < (n > 1 ? 1.2 : 0.35)) { PL.way.shift(); return !PL.way.length; }
  R.h += clamp(angDiff(R.h, a), -3.2 * dt, 3.2 * dt); const v = Math.min(sp, 0.5 + d * (n > 1 ? 9 : 1.6)), q = Math.min(d, v * dt * clamp(Math.cos(angDiff(R.h, a)), 0.15, 1)); R.x += Math.cos(a) * q; R.z += Math.sin(a) * q;
  if (Math.random() < dt * 16) { const s = Math.random() < 0.5 ? 1 : -1; emit(R.x + Math.cos(R.h) * 0.5 - Math.sin(R.h) * 0.35 * s, R.y + 1.1, R.z + Math.sin(R.h) * 0.5 + Math.cos(R.h) * 0.35 * s, Math.cos(R.h) * 0.4, 0.8 + Math.random(), Math.sin(R.h) * 0.4, 0.16, 0.5); }
  if (Math.random() < dt * 2.4) sfxBurst(0.2, 1600, 400, 0.06); return false;
}

// =====================================================================================
//  PASO A PASO
// =====================================================================================
function updatePier(dt) {
  WK.t += dt; PL.t += dt; const t = PL.t, L = PL.L, k = IN.kb, sy = surfaceH(R.x, R.z, GAME.t), cx = IN.R.x + (k.KeyE ? 1 : 0) - (k.KeyQ ? 1 : 0), manual = Math.abs(cx) + Math.abs(IN.R.y) > 0.05; let cyT = null, cpT = null;
  Object.assign(R, { turn: 0, yr: 0, kiteIn: 0, surge: 0, v: 0 }); R.foil = lerp(R.foil, 0, clamp(dt * 4, 0, 1)); R.power = lerp(R.power, 0.35, clamp(dt * 2, 0, 1)); RIDER.pos.set(R.x, 0, R.z); RIDER.vel.set(0, 0, 0); RIDER.edge = 0; RIDER.state = 'walk'; WK.cr = 0; WK.near = false; PL.edge = null;
  if (PL.s !== 'moor') R.yaw += clamp(Math.PI / 2 - R.yaw, -dt * 4, dt * 4);   // en la tabla ibas de lado: otra vez de frente, o andarías así
  const act = !!(IN.btn.jump || k.Enter || k.Space), hit = act && !WK.press; WK.press = act;
  if (WK.ks && PL.wet) WK.ks.p.y = surfaceH(WK.ks.p.x, WK.ks.p.z, GAME.t) - 0.05;
  if (manual) WK.camT = 0; else WK.camT += dt;
  if (PL.s === 'moor') {
    const q = ease(t / PL.d), x = lerp(PL.x0, PL.mx, q), z = lerp(PL.z0, PL.mz, q), h = PL.h0 + angDiff(PL.h0, PL.h1) * ease(t / PL.d * 1.1); R.h = h; R.x = x; R.z = z; R.y = 0;
    if (PL.moto) { MOTO.x = x; MOTO.z = z; MOTO.h = MOTO.vh = h; MOTO.v = 0; R.y = MOTO.y; }
    cyT = VDIR + Math.PI + 0.55; cpT = 0.16;
    if (t > PL.d + 0.15) { const p = riderRoot.position; PL.p0 = [p.x, PL.moto ? p.y - 0.2 : p.y, p.z]; if (!PL.moto) dropAfloat(); const [u, v] = pl(R.x, R.z); [PL.hx, PL.hz] = pw(u - 0.4, v - 1.9); R.h = VDIR + Math.PI; setPl('hop'); sfxBurst(0.2, 900, 300, 0.12); }
  } else if (PL.s === 'hop') {   // al agua
    const q = clamp(t / 0.65, 0, 1); R.x = lerp(PL.p0[0], PL.hx, q); R.z = lerp(PL.p0[2], PL.hz, q); R.y = lerp(PL.p0[1], sy - 1, q) + 0.5 * Math.sin(Math.PI * q); PL.th = ease(q) * Math.PI / 2;
    if (q >= 1) { splash(0.6); PL.way = [[L.u, vLad(L) + 1]]; setPl('swim'); }
  } else if (PL.s === 'swim') {
    R.y = lerp(R.y, sy - 1, clamp(dt * 8, 0, 1)); PL.th = lerp(PL.th, Math.PI / 2, clamp(dt * 5, 0, 1)); cyT = VDIR + Math.PI + 0.7; cpT = 0.2;
    if (swimTo(dt, 1.8)) { PL.cx = R.x; PL.cz = R.z; PL.cy0 = R.y; PL.cph = 0; setPl('climb'); }
  } else if (PL.s === 'climb') {   // de nadar a colgado de la escalera, y para arriba
    const q = ease(t / 0.7), [x, z] = pw(L.u, vLad(L) + 0.4); PL.th = (1 - q) * Math.PI / 2; R.x = lerp(PL.cx, x, q); R.z = lerp(PL.cz, z, q); R.h += angDiff(R.h, VDIR + Math.PI) * clamp(dt * 9, 0, 1);
    if (t > 0.7) { const v = 1.75 * ease((t - 0.7) / 0.5), s0 = Math.floor(PL.cph / Math.PI); PL.cph += v * dt / 0.6 * Math.PI; R.y += v * dt; if (Math.floor(PL.cph / Math.PI) !== s0) { sfxThump(190, 0.1, 0.07); if (R.y < 1) for (let i = 0; i < 5; i++) emit(R.x, R.y + 0.4, R.z, Math.random() - 0.5, -0.4, Math.random() - 0.5, 0.12, 0.6); } } else R.y = lerp(PL.cy0, -1.05, q);
    cyT = VDIR + Math.PI + 0.95; cpT = 0.05; if (R.y > L.y - 0.02) { R.y = L.y; PL.v0 = vLad(L) + 0.4; setPl('over'); }
  } else if (PL.s === 'over') {   // pasa por encima
    const q = clamp(t / 1.1, 0, 1); [R.x, R.z] = pw(L.u, lerp(PL.v0, L.e + 1.1, q)); R.y = L.y + (q < 0.77 ? 0.28 * Math.sin(Math.PI * q / 0.77) : 0); WK.mix = 1; WK.sp = 1.4; WK.gait += gaitRate(1.4) * dt; PL.th = 0; R.h = VDIR + Math.PI;
    if (q >= 1) { WK.sp = 0; R.y = L.y; setPl('top'); WK.camT = 9; say('ESTÁS ARRIBA<small>anda hasta el borde, asómate y salta al agua</small>', 'clean', 3); }
  } else if (PL.s === 'top') { pierTop(dt, hit, cx); return; }
  else if (PL.s === 'dive') pierDive(dt);
  else if (PL.s === 'back') {
    R.y = lerp(R.y, sy - 1, clamp(dt * 6, 0, 1)); PL.th = lerp(PL.th, Math.PI / 2, clamp(dt * 4, 0, 1)); if (t > 0.4 && swimTo(dt, 3)) { setPl('board'); if (!PL.moto && GAME.mode === 'kite') { WK.bar = 'hand'; snapKite(); KITE.el = 0.9; } }
    cyT = R.h + 0.35; cpT = 0.24;
  } else if (PL.s === 'board') {   // se sube: a la moto, o levanta la cometa y a la tabla
    PL.th = lerp(PL.th, 0, clamp(dt * 5, 0, 1)); R.y = lerp(R.y, sy - 1.05, clamp(dt * 6, 0, 1));
    if (PL.moto) { R.h += angDiff(R.h, Math.atan2(MOTO.z - R.z, MOTO.x - R.x)) * clamp(dt * 8, 0, 1); if (t > 0.6) { MOTO.p0 = [R.x, R.z]; MOTO.seat = 0; CAR = MOTO; pierQuit(); PL.wait = 9; PL.keep = true; setPh('sit'); sfxSplash(0.3); return; } }
    else {
      const T0 = GAME.mode === 'kite' ? 2.5 : 0.5;
      if (GAME.mode === 'kite') { WK.kg = 1 - ease((t - 0.2) / 2.1); R.h += angDiff(R.h, Math.atan2(WK.ks.p.z - R.z, WK.ks.p.x - R.x)) * clamp(dt * 4, 0, 1); if (t < 0.5 && Math.random() < dt * 60) emit(WK.ks.p.x + (Math.random() - 0.5) * 6, 0.3, WK.ks.p.z + (Math.random() - 0.5) * 2, 0, 1.5, 0, 0.3, 0.8); }
      if (t > T0) {   // sale hacia fuera, por la amura que más se aleja del Pantalán
        const phi = Math.atan2(WIND.F.z, WIND.F.x); let best = null; for (const [d, p] of [[100, 0], [85, 0.12], [68, 0.3], [125, 0.25]]) for (const s of [1, -1]) { const a = phi + s * d * DEG, sc = Math.min(Math.cos(angDiff(a, VDIR)), 0.75) - p; if (!best || sc > best.sc) best = { sc, s, a }; }
        R.s = WK.side = best.s; WK.leaveH = GAME.mode === 'sup' ? VDIR : best.a; WK.in = VDIR + Math.PI; WK.kg = 0; KITE.qSave = null; WK.bar = 'hand'; R.x = WK.gear.x; R.z = WK.gear.z; R.y = WK.yg = sy - 0.95; setPh('mount'); moveGear('bd', boardGroup, 'feet', 0.75); if (GAME.mode !== 'kite') WK.wg = { to: 'ride' }; pierQuit(); PL.wait = 16; return;
      }
    }
  }
  WK.cy += cx * 2.4 * dt; WK.cp = clamp(WK.cp - IN.R.y * 1.4 * dt, 0, 1.1);
  if (WK.camT > 0.8) { if (cyT !== null) WK.cy += angDiff(WK.cy, cyT) * clamp(dt * 1.8, 0, 1); if (cpT !== null) WK.cp = lerp(WK.cp, cpT, clamp(dt * 1.5, 0, 1)); }
}
// ---- arriba, andando libre
function pierTop(dt, hit, cx) {
  const k = IN.kb, ix = clamp(IN.L.x + (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), -1, 1), iy = clamp(IN.L.y + (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0), -1, 1), m = Math.min(1, Math.hypot(ix, iy)); let want = 0, dir = R.h;
  WK.mix = 1; PL.th = 0; WK.cy += cx * 2.4 * dt; WK.cp = clamp(WK.cp - IN.R.y * 1.4 * dt, -0.05, 1.1); PL.edge = edgeAt();
  const tr = PL.edge !== null ? MORTAL.toma() : null;
  if ((hit || tr) && PL.edge !== null) { PL.a = PL.edge; NADO.salta(PL.a, (x, z) => surfaceH(x, z, GAME.t), tr ? { hondo: 2, tr, vy: tr.vy, sp: tr.sp } : { hondo: 2 }); PL.wt = 0; PL.lean = 0; PL.edge = null; WK.sp = 0; R.h = PL.a; setPl('dive'); sfxBurst(0.25, 700, 200, 0.12); return; }
  if (m > 0.12) { dir = WK.cy + Math.atan2(ix, iy); want = k.ShiftLeft || k.ShiftRight || IN.btn.corre || IN.btn.jump && PL.edge === null ? 4.3 : 0.5 + 1.25 * m; if (WK.camT > 1.2 && Math.abs(angDiff(WK.cy, dir)) < 2.2) WK.cy += angDiff(WK.cy, dir) * clamp(dt * 0.9, 0, 1) * smooth(0.22, 0.6, Math.abs(ix)); }
  R.h += clamp(angDiff(R.h, dir), -6 * dt, 6 * dt); WK.sp = lerp(WK.sp, want, clamp(dt * 6, 0, 1)); if (WK.sp < 0.03) WK.sp = 0;
  if (WK.sp > 0.05) {
    let ok = false; const d = WK.sp * dt, a = m > 0.12 ? dir : R.h; for (const q of [0, 0.5, -0.5, 1, -1, 1.45, -1.45]) { const x = R.x + Math.cos(a + q) * d, z = R.z + Math.sin(a + q) * d; if (topH(...pl(x, z)) !== null) { R.x = x; R.z = z; ok = true; break; } }
    if (!ok) WK.sp *= Math.exp(-14 * dt);
    const g0 = WK.gait; WK.gait += gaitRate(WK.sp) * dt; if (Math.floor(g0 / Math.PI) !== Math.floor(WK.gait / Math.PI)) sfxBurst(0.08, 1500, 300, 0.04 + 0.012 * WK.sp);
  }
  R.y = lerp(R.y, topH(...pl(R.x, R.z)) ?? R.y, clamp(dt * 14, 0, 1));
  const le = PL.edge !== null && WK.sp < 0.6 && Math.abs(angDiff(R.h, PL.edge)) < 0.9; if (le) R.h += angDiff(R.h, PL.edge) * clamp(dt * 3, 0, 1); PL.lean = clamp(PL.lean + (le ? dt / 0.7 : -dt / 0.35), 0, 1);
  if (PL.lean > 0.5 && WK.camT > 0.8) { WK.cp = lerp(WK.cp, 0.72, clamp(dt * 1.6, 0, 1)); WK.cy += angDiff(WK.cy, R.h) * clamp(dt * 1.5, 0, 1); }
  else if (WK.camT > 1.2 && WK.sp > 0.5) WK.cp = lerp(WK.cp, 0.2, clamp(dt, 0, 1));
}
// ---- el salto, de cabeza
function splash(k) { sfxSplash(k); for (let i = 0; i < 46 * k; i++) { const a = Math.random() * TAU, r = Math.random() * 1.6 * k; emit(R.x + Math.cos(a) * 0.3, 0.1, R.z + Math.sin(a) * 0.3, Math.cos(a) * r, 2 + Math.random() * 4 * k, Math.sin(a) * r, 0.3, 0.9); } }
function pierDive(dt) {   // lo lleva nado.js
  const q = NADO.paso(dt);
  WK.mix = 1;
  PL.th = NADO.C.th;
  PL.wt = NADO.C.f === 2 ? NADO.C.w : 0;
  const tr = NADO.C.tr;
  if (q === 'agua') {
    if (tr && GAME.running) R.score += 150;
    say(tr ? '¡' + tr.nom + '!<small>+150</small>' : '¡AL AGUA!', 'clean', 2.2);
  }
  if (q === 'fin') {
    PL.th = Math.PI / 2;
    const w = PL.wet;   // y te quedas nadando, donde quieras: antes volvías solo a la tabla
    pierQuit();
    PL.wet = w;
    PL.wait = 1;
    if (!NAD.entra(R.x, R.z, R.h, '', 0)) landAt(R.x, R.z);
    return;
  }
  if (tr && WK.camT > 0.8) {   // el mortal se ve de lado
    WK.cy += angDiff(WK.cy, R.h + 1.15) * clamp(dt * 2.6, 0, 1);
    WK.cp = lerp(WK.cp, 0.16, clamp(dt * 2.5, 0, 1));
    return;
  }
  if (WK.camT > 0.8) WK.cp = lerp(WK.cp, PL.wt ? 0.25 : 0.6, clamp(dt * 1.6, 0, 1));
}

// =====================================================================================
//  POSTURAS
// =====================================================================================
function poseClimb(h, ph, t) {   // de cara a la escalera: mano y pie contrarios a la vez
  poseWalk(STILL, h, 'kite', t); const a = (h && h.thigh) || 0.43, b = (h && h.shin) || 0.43, tri = x => { x = ((x / TAU) % 1 + 1) % 1; return x < 0.5 ? x * 4 - 1 : 3 - x * 4; };
  for (const [A, E, S, F, K, H, To, s, o] of [[J.aF, J.eF, J.sF, J.fF, J.kF, J.hF, J.toeF, 1, 0], [J.aB, J.eB, J.sB, J.fB, J.kB, J.hB, J.toeB, -1, Math.PI]]) {
    const w = 0.24 * tri(ph + o), f = 0.24 * tri(ph + o + Math.PI); H.set(s * 0.095, 0.96, 0.03); S.set(s * 0.19, 1.42, 0.1); A.set(s * 0.2, 1.62 + w, 0.38); E.lerpVectors(S, A, 0.5); E.x += s * 0.12; E.y -= 0.12; E.z -= 0.04; F.set(s * 0.13, 0.36 + f, 0.26); kneeIK(H, F, a, b, K); K.x += s * 0.07; To.set(s * 0.15, F.y - 0.03, F.z + 0.16);
  }
  J.ch.set(0, 1.4, 0.08); J.hd.set(0, 1.68, 0.09); J.fw.set(0, 0.1, 1).normalize(); J.gF = J.gB = 1;
}
const pdv = V3();
function poseLean(k, t) {   // asomado al borde, mirando abajo
  if (k <= 0) return; k = ease(k); const b = 0.01 * Math.sin(t * 1.9), L = (p, x, y, z) => p.lerp(pdv.set(x, y, z), k); for (const H of [J.hF, J.hB]) { H.z -= 0.13 * k; H.y -= 0.04 * k; } J.kF.z -= 0.03 * k; J.kB.z -= 0.03 * k;
  L(J.ch, 0, 1.25 + b, 0.24); L(J.hd, 0, 1.4 + b, 0.47); L(J.sF, 0.19, 1.28 + b, 0.25); L(J.sB, -0.19, 1.28 + b, 0.25); L(J.aF, 0.17, 0.86, 0.3); L(J.eF, 0.38, 1.05, 0.16); L(J.aB, -0.17, 0.86, 0.3); L(J.eB, -0.38, 1.05, 0.16); J.gF = J.gB = 0.3;
}
function posePL(kind, a, h, t) { if (kind === 1) poseSwim(h, t); else if (kind === 2) poseClimb(h, a, t); else if (kind === 3) poseDive(h, a, t); else poseLean(a, t); }
// lo que ven los demás: [postura, dato]
const pierNet = () => { if (!PL.on) return null; const r = v => Math.round(v * 100) / 100; return PL.s === 'hop' || PL.s === 'swim' || PL.s === 'back' ? [1, 0] : PL.s === 'climb' ? [2, r(PL.cph % TAU)] : PL.s === 'dive' ? [3, r(PL.th)] : PL.lean > 0.02 ? [4, r(PL.lean)] : null; };
const pqt = { y: new T.Quaternion(), z: new T.Quaternion(), v: V3(), Z: V3(0, 0, 1) };
function placePier(t) {   // true si ya lo ha colocado; si no, sigue placeWalk (navegando o andando)
  const s = PL.s; if (s === 'moor' && PL.moto) { placeDriver(t); return true; } if (s === 'moor' || s === 'over' || s === 'top') return false;
  const dt = clamp(t - wkLast, 0, 0.05); wkLast = t; pqt.y.setFromAxisAngle(UP, -R.h).multiply(pqt.z.setFromAxisAngle(pqt.Z, -PL.th));
  const up = 0.95, lift = s === 'dive' ? 0 : 0.08 * Math.sin(clamp(PL.th, 0, Math.PI / 2)); riderRoot.position.set(R.x, R.y + up + lift, R.z).sub(pqt.v.set(0, up, 0).applyQuaternion(pqt.y)); riderRoot.quaternion.copy(pqt.y);   // gira por la cintura; en horizontal, a ras de agua
  inner.position.y = -0.9; trick.rotation.set(0, 0, 0); body.rotation.y = Math.PI / 2; bodyLie(body, 0); riderRoot.updateMatrixWorld(true);
  if (s === 'climb') { poseSwim(HUMAN, t); saveJ(); poseClimb(HUMAN, PL.cph, t); mixJ(ease(PL.t / 0.6)); }
  else if (s === 'dive') NADO.pose(HUMAN, t);
  else if (s === 'board') { poseSwim(HUMAN, t); saveJ(); poseWalk(STILL, HUMAN, 'kite', t); mixJ(ease(PL.t / 0.5)); }
  else poseSwim(HUMAN, t);
  placeGear(dt); if (HUMAN) poseHuman(HUMAN, J); return true;
}
// lo más bajo que puede ir la cámara: por encima del agua, y del tablero si vas arriba
function pierCamMin(x, z) { const w = surfaceH(x, z, GAME.t) + 0.35, d = R.y > 5 ? deckOver(...pl(x, z)) : null; return d === null ? w : d + 0.35; }
// ---- por debajo: lo que hay encima de ese punto, con margen m (el velero no cabe, por los palos), y la cámara que se agacha para no salir entre el hormigón
function pierTecho(x, z, m = 0) {
  const [u, v] = pl(x, z), w = Math.abs(v);
  if (w > 10.8 + m || u < 0 || u > PIER.h1 + 4) return false;
  return u > PIER.h0 - 0.5 - m && u < PIER.h1 + 0.5 + m || w < 4.6 + m && PIER.decks.some(d => u > d[0] - m && u < d[1] + m);
}
const PBAJO = { k: 0, d: V3() };
function pierCam(dt) {
  const c = camera.position, hay = R.y < 4 && c.y > -0.3 && (pierTecho(R.x, R.z, 1) || pierTecho(c.x, c.z, 1.5)), y = 3.4;
  PBAJO.k = clamp(PBAJO.k + (hay ? dt : -dt) / 0.7, 0, 1);
  if (!PBAJO.k || c.y <= y || R.y >= 4) return;
  const q = ease(PBAJO.k), d = Math.max(4, Math.hypot(R.x - c.x, R.z - c.z));
  camera.getWorldDirection(PBAJO.d).multiplyScalar(d).add(c);
  c.y = lerp(c.y, y, q);
  if (pierTecho(c.x, c.z, 0.5)) c.y = Math.min(c.y, 4.7);
  camera.lookAt(PBAJO.d);
}
const pierHud = () => ({ moor: 'AMARRANDO', hop: 'AL AGUA', swim: 'NADANDO', climb: 'SUBIENDO', over: 'SUBIENDO', dive: 'SALTANDO', back: 'NADANDO HACIA ' + (PL.moto ? 'LA MOTO' : 'TU MATERIAL'), board: PL.moto ? 'A LA MOTO' : 'A NAVEGAR' }[PL.s] || (PL.lean > 0.5 ? 'ASOMADO AL BORDE' : 'ENCIMA DEL PANTALÁN'));
