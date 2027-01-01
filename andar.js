'use strict';
// =====================================================================================
//  A LA ARENA: al llegar a la playa el rider se baja de la tabla, sube andando con el material, posa la cometa
//  (o el ala), deja la tabla en la arena y pasea a pie. Al volver, lo recoge todo, levanta la cometa y entra al agua.
//  Se carga antes que estado.js, postura.js y material.js: aquí solo hay funciones que usan R, KITE, WING… cuando ya existen.
//  Fases (WK.ph): glide → up → kite → drop → free (andar libre) → go → pick → launch → in → mount
// =====================================================================================
const WK = { ph: null, t: 0, mix: 0, sp: 0, gait: 0, cr: 0, carry: 0, right: 0, kg: 0, bar: 'hand', grace: 0, gear: null, ks: null, bd: null, wg: null, cy: 0, cp: 0.2, cd: 6, camT: 9, stuck: 0 };
const ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const AUTO = () => WK.ph && !ficha() && WK.ph !== 'free' && WK.ph !== 'pier';
// hacia dónde está la tierra desde un punto de la orilla (ángulo)
function inland(x, z) {
  let sx = 0, sz = 0;
  for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, h = clamp(groundH(x + Math.cos(a) * 14, z + Math.sin(a) * 14), -2, 1.5); sx += Math.cos(a) * h; sz += Math.sin(a) * h; }
  return Math.abs(sx) + Math.abs(sz) < 1e-3 ? Math.PI / 2 : Math.atan2(sz, sx);
}
// trepa: true solo para el jugador, que puede ir por encima de las piedras (los demás dan la vuelta)
function canWalk(x, z, trepa) {
  const c = groundC(x, z); if (trepa && c === G_.SEA && ESPIGON.piedra(x, z) > -0.7) return true;
  if (c === G_.BUILD || c === G_.ROCK && !trepa || c === G_.BASIN || (trepa ? PISA(x, z) : groundH(x, z)) < -0.8 || urbSolid(x, z) || MCIR.corta(x, z) || !BORDE.dentro(x, z)) return false;
  if (!inCar() && inCarBox(x, z, 0.25) || WK.ph === 'geton' && inCarBox(x, z, 0.1)) return false;
  for (const o of OBST) { const dx = o[0] - x, dz = o[1] - z; if (Math.abs(dx) < 5 && dx * dx + dz * dz < (o[2] + 0.28) ** 2) return false; }
  return !(WK.ph === 'free' && (enAuto(x, z, 0.15) || psSolid(x, z) || window.__TR && TR.solido(x, z) || TERRAZA.solido(x, z)));
}
// un paso en la dirección a: si hay algo delante, resbala por el lado
const escalon = (x, z) => window.__ROC && ROCAS.cerca(x, z) && groundH(x, z) - R.y > 0.75 || (groundC(x, z) === G_.ROCK || ESPIGON.pasa(x, z)) && PISA(x, z) - R.y > (groundC(x, z) === G_.ROCK && ESPIGON.piedra(x, z) > -5 ? 1 : 0.66);   // demasiado alto para subirlo andando: hay que trepar (salto-pie.js)
function stepTo(a, d) {
  for (const k of [0, 0.5, -0.5, 1.0, -1.0, 1.45, -1.45]) { const x = R.x + Math.cos(a + k) * d, z = R.z + Math.sin(a + k) * d; if (canWalk(x, z, true) && !escalon(x, z) || !canWalk(R.x, R.z, true)) { R.x = x; R.z = z; WK.stuck = 0; return a + k; } }
  WK.stuck += 1; return a;
}
// ¿es un hueco cerrado entre vehículos? Se recorre lo que se puede andar desde ahí: si son menos de cuatro metros cuadrados, no hay salida
function encerrado(x, z) {
  if (!canWalk(x, z) || !inCarBox(x, z, 1.5) && !enAuto(x, z, 1.5)) return false; const P = 0.3, V = new Set(['0,0']), L = [[0, 0]];
  while (L.length) { const [i, j] = L.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (i + a) + ',' + (j + b); if (V.has(k) || !canWalk(x + (i + a) * P, z + (j + b) * P)) continue; V.add(k); L.push([i + a, j + b]); if (V.size > 44) return false; } }
  return true;
}
// si te has quedado en uno, te deja en el sitio libre más cercano
function libera() {
  if (!encerrado(R.x, R.z)) return; const p = nearestSpot(R.x, R.z, (a, b) => canWalk(a, b) && !encerrado(a, b), 15, 0.4); if (p) { [R.x, R.z] = p; R.y = groundH(...p); }
}
// hacia qué lado sale: la amura que más se aleja de la playa
function leaveSide(s) { const phi = Math.atan2(WIND.F.z, WIND.F.x), sc = sd => Math.cos(angDiff(phi + sd * 100 * DEG, s + Math.PI)); return sc(1) > sc(-1) ? 1 : -1; }
const setPh = p => { WK.ph = p; WK.t = 0; };

// ---- llegar a la arena
function beginBeach() {
  if (R.air) { R.air = null; R.vy = 0; } trick.rotation.set(0, 0, 0);
  Object.assign(WK, { mix: 0, sp: 0, cr: 0, carry: 0, right: 0, kg: 0, side: 0, bar: 'hand', gear: null, ks: null, none: false, item: null, bd: { to: 'feet' }, wg: { to: 'ride' }, v: Math.min(Math.max(R.v, 1.5), 7), in: inland(R.x, R.z), x0: R.x, z0: R.z, camT: 9, stuck: 0, y0: riderRoot.position.y });
  WK.cy = WK.in + 0.75; WK.cp = 0.16; WK.cd = 9;
  R.state = 'walk'; R.toShore = false; R.gybe = 0; R.charge = 0; R.surf = 0; R.surfOn = false; R.foilOn = false; R.wave = 0;
  setPh('glide'); sfxSplash(0.35); say('A LA ARENA', 'info', 1.4);
}
// ---- volver al agua: ir hasta el material y recogerlo
function beginBack() { if (WK.ph !== 'free') return; if (!SALIDA.hay()) SALIDA.guarda(); setPh('go'); WK.plazo = PRESTA.plazo(); WK.stuck = 0; say('A NAVEGAR', 'info', 1.2); }
// dejarlo todo como navegando (al irse al menú, a las olas, mar adentro…)
function walkOff() { if (!WK.ph && R.state !== 'walk') return; if (PL.on) pierQuit(); equip(); R.state = 'ride'; WK.ph = null; WK.kg = 0; WK.mix = 0; WK.bar = 'hand'; WK.grace = 0; boardGroup.position.set(0, 0, 0); boardGroup.quaternion.identity(); R.toShore = false; KITE.qSave = null; CAM.off = CAM.lookOff = null; carReset(); }

// toBeach (la B): te acerca a la playa más próxima y sales solo a la arena; andando, te lleva a tu material
const SANDS = [[-2480, -810], [-300, 320], [540, 1600]];
function toBeach(fx) {
  if (!GAME.running || (R.state === 'walk' || PL.on) && PARTIDA.quieto()) return;
  if (PL.on) { if (WK.none) { beginShore(); say('LA BASE', 'info', 1.4); return; } walkOff(); }
  if (R.state === 'walk' && WK.ph === 'free' && (!WK.gear || CAR.load || Math.hypot(R.x - WK.gear.x, R.z - WK.gear.z) < 4)) { goBase(postNear()); say('LA BASE<small>acércate a lo que quieras y cógelo</small>', 'info', 1.8); return; }
  if (R.state === 'walk') { if (WK.ph === 'free' && WK.gear && !CAR.load) { R.x = WK.gear.x + 1.6; R.z = WK.gear.z + 1.6; say('TU MATERIAL', 'info', 1.2); } return; }
  let bx = 0, bd = 1e9; for (const [a, b] of SANDS) { const rx = typeof fx === 'number' ? fx : R.x, x = clamp(laneX(clamp(rx, a, b)), a, b), d = Math.abs(x - rx); if (d < bd) { bd = d; bx = x; } }
  { const rx = typeof fx === 'number' ? fx : R.x; for (const P of POSTS) if (Math.abs(P.lane - rx) < bd) { bd = Math.abs(P.lane - rx); bx = P.lane; } }   // el pasillo de la base
  bd = Math.abs(bx - R.x);
  const sz = shoreZ(bx), off = sz - R.z, a = inland(bx, sz);
  if (bd > 95 || off > 90 || off < 8 || solidAt(R.x, R.z, GAME.mode)) { if ((bd > 95 || off > 90) && PARTIDA.quieto()) return; const of = GAME.mode === 'sup' ? 26 : 60; R.x = bx - Math.cos(a) * of; R.z = sz - Math.sin(a) * of; trail.pts.length = 0; CAM.off = CAM.lookOff = null; }
  R.state = 'ride'; R.air = null; R.vy = 0; trick.rotation.set(0, 0, 0); R.v = Math.max(R.v, 7); R.h = a; R.yr = 0; R.turn = 0; R.gybe = 0; R.charge = 0; R.surf = 0; CAM.h = R.h; R.toShore = { a }; snapKite();
  say('A LA PLAYA<small>sales solo a la arena</small>', 'info', 1.8);
}

// ---- dónde se posa la cometa: a un lado del rider, dentro de la ventana de viento, sobre arena y sin sombrillas
function kiteSpot(ya) {   // ya: sitios que ya tienen cometa
  const D = WIND.D, E = WIND.E0; let best = null;
  const cerca = OBST.filter(o => Math.abs(o[0] - R.x) < 34 + o[2] && Math.abs(o[1] - R.z) < 34 + o[2]);   // hay miles: solo los que pueden estorbar
  for (const [a, pen] of [[1.45, 0], [-1.45, 0], [1.15, 1], [-1.15, 1], [0.8, 2], [-0.8, 2], [0.4, 3], [-0.4, 3], [1.9, 3], [-1.9, 3], [2.5, 5], [-2.5, 5]]) for (const L of ya ? [20.5, 17.5, 15, 13, 11, 24, 28] : [20.5, 15, 11]) {
    const x = R.x + (D.x * Math.cos(a) + E.x * Math.sin(a)) * L, z = R.z + (D.z * Math.cos(a) + E.z * Math.sin(a)) * L; let s = pen + (L < 20 ? 2 : 0);
    for (const [u, v] of [[0, 0], [4, 0], [-4, 0], [0, 3], [0, -3]]) { const h = groundH(x + u, z + v), c = groundC(x + u, z + v); if (h < 0.35 || c === G_.BUILD || c === G_.ROCK) s += 20; }
    for (const o of cerca) if ((o[0] - x) ** 2 + (o[1] - z) ** 2 < (o[2] + 4.6) ** 2) s += 3;
    for (const o of [...BASE.items, ...CARS]) if ((o.x - x) ** 2 + (o.z - z) ** 2 < 36) s += 4;
    if (ya) for (const o of ya) { const d = Math.hypot(o.x - x, o.z - z); if (d < 9) s += 2 * (9 - d); }
    if (!best || s < best.s) best = { s, x, z };
  }
  // apoyada en todo el borde de ataque, con la tela y las puntas hacia arriba
  return { p: V3(best.x, groundH(best.x, best.z), best.z), q: COMETAS.qSuelo(WIND.F, new T.Quaternion()) };
}

// =====================================================================================
//  EL MATERIAL: la tabla y el ala pasan de los pies (o las manos) a la mano, a la arena y al revés, sin saltos
// =====================================================================================
const wkT = { p: V3(), q: new T.Quaternion(), m: new T.Matrix4(), a: V3(), b: V3(), q2: new T.Quaternion() };
function setWorld(o, p, q) { const pa = o.parent; pa.updateWorldMatrix(true, false); o.position.copy(pa.worldToLocal(wkT.a.copy(p))); o.quaternion.copy(pa.getWorldQuaternion(wkT.q2).invert()).multiply(q); o.updateMatrixWorld(true); }
function moveGear(key, o, to, d) { WK[key] = { to, t: 0, d, p: o.getWorldPosition(V3()), q: o.getWorldQuaternion(new T.Quaternion()) }; }
const basisQ = (X, Y, Z) => new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X, Y, Z));
const Q_KHAND = basisQ(V3(0, 0, 1), V3(1, 0, 0), V3(0, 1, 0)), Q_FHAND = basisQ(V3(0, 0, 1), V3(-1, 0, 0), V3(0, -1, 0)), Q_WHAND = basisQ(V3(-1, 0, 0), V3(0, 0, 1), V3(0, 1, 0));
const bocaAbajo = G => GAME.mode === 'sup' && isFoilE(G && G.id || GEAR.sb);   // el electrofoil se deja boca abajo, como la tabla del wing
function boardTarget(to, P, Q) {
  const kite = GAME.mode !== 'wing', sup = GAME.mode === 'sup', G = WK.gear;   // la de pádel se lleva y se deja como la de kite
  if (to === 'rack') { rackTarget(P, Q); return; }
  if (to === 'hand') { body.localToWorld(P.set(sup ? 0.43 : kite ? 0.36 : 0.37, (sup ? 0.82 : kite ? 0.66 : 0.8) - WK.cr * 0.3, 0.05 + 0.05 * Math.sin(WK.gait))); body.getWorldQuaternion(Q).multiply(kite ? Q_KHAND : Q_FHAND); }
  else if (to === 'ground') { const c = Math.cos(G.a), s = Math.sin(G.a); P.set(G.x, gearH(G.x, G.z) + (PL.wet ? 0.02 : sup ? bocaAbajo(G) ? 0.06 : GEAR.sb && isSurf(G.id || GEAR.sb) ? 0.035 : 0.12 : kite ? 0.05 : 0.13), G.z); Q.copy(kite && !bocaAbajo(G) || PL.wet ? basisQ(V3(c, 0, s), V3(0, 1, 0), V3(-s, 0, c)) : basisQ(V3(c, 0, s), V3(0, -1, 0), V3(s, 0, -c))); }
  else { inner.getWorldPosition(P); inner.getWorldQuaternion(Q); }
}
function wingTarget(to, P, Q) {
  if (GAME.mode === 'sup') {   // el remo: en vertical en la mano, o tumbado junto a la tabla
    if (to === 'hand') { body.localToWorld(P.set(-0.34, 1.12 - WK.cr * 0.45, 0.16)); body.getWorldQuaternion(Q).multiply(wkT.q2.setFromEuler(new T.Euler(0.12, 0, 0))); }
    else { const G = WK.gear, c = Math.cos(G.a), s = Math.sin(G.a), Y = V3(c, 0, s), Z = V3(0, 1, 0); P.set(G.wx, gearH(G.wx, G.wz) + 0.05, G.wz); Q.copy(basisQ(V3().crossVectors(Y, Z), Y, Z)); }
    return;
  }
  if (to === 'hand') { body.localToWorld(P.set(-0.34, 1.98 - WK.cr * 0.4, -0.12)); body.getWorldQuaternion(Q).multiply(Q_WHAND); }
  else { const G = WK.gear, F = WIND.F, Y = V3(F.x, 0, F.z).normalize(), Z = V3(0, 1, 0); P.set(G.wx, gearH(G.wx, G.wz) + 0.6, G.wz); Q.copy(basisQ(V3().crossVectors(Y, Z), Y, Z)); }
}
function placeGear(dt) {
  for (const [key, o, tgt] of [['bd', boardGroup, boardTarget], ['wg', handObj(), wingTarget]]) {
    const M = WK[key]; if (!M || key === 'wg' && (GAME.mode === 'kite' || M.to === 'ride')) continue;
    if (M.to === 'feet' && !M.d) { o.position.set(0, 0, 0); o.quaternion.identity(); continue; }
    tgt(M.to, wkT.p, wkT.q);
    if (M.d) { M.t += dt; const k = ease(M.t / M.d); wkT.p.lerpVectors(M.p, wkT.b.copy(wkT.p), k); wkT.p.y += 0.12 * Math.sin(Math.PI * k); wkT.q.copy(M.q.clone().slerp(wkT.q, k)); if (M.t >= M.d) M.d = 0; }
    setWorld(o, wkT.p, wkT.q);
  }
}

// =====================================================================================
//  EL PASO: se mueve solo en las transiciones y con el círculo izquierdo cuando vas libre
// =====================================================================================
function updateWalk(dt, S) {
  const F = ficha(); if (F) { F.paso(dt); return; }   // lo que tiene ficha (actividades.js)
  if (anula()) return;   // CANCELAR mientras vas a subirte a algo
  if (WK.ph === 'pier') { updatePier(dt); return; }
  if (WK.ph === 'steal' || WK.ph === 'arrest') { updateRobo(dt); return; }
  if (inCar()) { updateJeep(dt); return; }
  WK.t += dt; const t = WK.t, kite = GAME.mode === 'kite', H = tmp.H.set(Math.cos(R.h), 0, Math.sin(R.h));
  let want = 0, dir = R.h, turn = 6;
  R.power = lerp(R.power, 0.35, clamp(dt * 2, 0, 1)); R.foil = lerp(R.foil, 0, clamp(dt * 4, 0, 1)); R.surge = 0; R.kiteIn = 0; R.turn = 0; R.yr = 0;
  if (WK.ph === 'glide') {   // la tabla se frena en la arena mojada
    WK.v = Math.max(0, WK.v - (4 + 6 * smooth(-0.2, 0.15, groundH(R.x, R.z))) * dt); const nx = R.x + H.x * WK.v * dt, nz = R.z + H.z * WK.v * dt;
    if (groundC(nx, nz) !== G_.ROCK && groundC(nx, nz) !== G_.BUILD) { R.x = nx; R.z = nz; } R.v = WK.v;
    if (WK.v > 1 && Math.random() < dt * 30) emit(R.x, 0.1, R.z, (Math.random() - 0.5) * 2, 1 + Math.random(), (Math.random() - 0.5) * 2, 0.25, 0.7);
    if (WK.v < 0.5 || t > 1.3) { R.v = 0; setPh('up'); WK.x0 = R.x; WK.z0 = R.z; moveGear('bd', boardGroup, 'hand', 0.9); if (!kite) moveGear('wg', handObj(), 'hand', 0.9); }
  } else if (WK.ph === 'up') {   // coge la tabla y sube por la playa
    WK.mix = ease(t / 0.8); WK.carry = ease((t - 0.2) / 0.6); WK.right = WK.carry; WK.cr = 0.75 * Math.sin(Math.PI * clamp(t / 0.95, 0, 1));
    dir = WK.in; if (t > 0.8) want = 2.0; if (kite && t > 1 && t - dt <= 1 && window.__KTR) KITERS.llama(kiteSpot().p); const far = Math.hypot(R.x - WK.x0, R.z - WK.z0);
    if (t > 2 && (groundH(R.x, R.z) > 0.85 && far > 5 || far > 24 || WK.stuck > 20 || t > 14)) { if (kite) { WK.ks = kiteSpot(); setPh('kite'); } else { setPh('drop'); } }
  } else if (WK.ph === 'kite') {   // baja la cometa: quien ayuda la coge por el borde de ataque y la deja en la arena
    if (t <= dt * 1.5) { WK.esp = 0; if (window.__KTR) KITERS.llama(WK.ks.p); } if (t > 0.2 && t < 0.35 && window.__KTR && !KITERS.listo() && (WK.esp += dt) < 5) WK.t = 0.2;
    dir = Math.atan2(WK.ks.p.z - R.z, WK.ks.p.x - R.x); turn = 3; WK.kg = COMETAS.baja(Math.max(0, WK.t - 0.3)) / 2;
    if (WK.kg > 0.9 && !WK.dust) { WK.dust = true; for (let i = 0; i < 26; i++) emit(WK.ks.p.x + (Math.random() - 0.5) * 6, WK.ks.p.y, WK.ks.p.z + (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, 0.6 + Math.random() * 1.2, (Math.random() - 0.5) * 2, 0.3, 0.8); sfxBurst(0.4, 900, 200, 0.18); }
    if (WK.t > 5.5) { WK.dust = false; WK.kg = 1; if (window.__KTR) { KITERS.dice(['¡Buena sesión!', '¡Ya la tienes!', '¡Vaya saltos!']); KITERS.suelta(); } setPh('drop'); }
  } else if (WK.ph === 'drop') {   // se agacha y lo deja todo en el suelo
    if (!WK.gear) {
      const s = Math.sin(R.h), c = Math.cos(R.h), x = R.x + c * 0.55 + s * 0.35, z = R.z + s * 0.55 - c * 0.35;
      WK.gear = { x, z, a: R.h + 0.5, ...(GAME.mode === 'sup' ? { wx: x - s * 0.75, wz: z + c * 0.75 } : { wx: R.x - s * 1.9 + c * 0.6, wz: R.z + c * 1.9 + s * 0.6 }), bx: x + c * 0.75, bz: z + s * 0.75 };
    }
    WK.cr = Math.sin(Math.PI * clamp(t / 1.7, 0, 1));
    if (t > 0.55 && WK.bd.to === 'hand') { moveGear('bd', boardGroup, 'ground', 0.4); if (!kite) moveGear('wg', handObj(), 'ground', 0.6); WK.bar = 'ground'; sfxBurst(0.2, 700, 200, 0.12); }
    if (t > 0.8) { WK.carry = Math.max(0, WK.carry - dt * 3); WK.right = Math.max(0, WK.right - dt * 3); }
    if (t > 1.75) { WK.cr = 0; WK.carry = WK.right = 0; setPh('free'); WK.camT = 9; say('MATERIAL EN LA ARENA<small>círculo izquierdo para andar · derecho para mirar</small>', 'clean', 2.6); }
  } else if (WK.ph === 'free') {
    if (VID.quieto(dt)) return;
    const k = IN.kb, ix = clamp(IN.L.x + (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), -1, 1), iy = clamp(IN.L.y + (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0), -1, 1), m = Math.min(1, Math.hypot(ix, iy));
    const cx = IN.R.x + (k.KeyE ? 1 : 0) - (k.KeyQ ? 1 : 0), cy = IN.R.y; WK.cy += cx * 2.4 * dt; WK.cp = clamp(WK.cp - cy * 1.4 * dt, -0.12, 1.1); WK.camT = Math.abs(cx) + Math.abs(cy) > 0.05 ? 0 : WK.camT + dt;
    const nit = nearItem(), dg = WK.gear && !CAR.load ? Math.hypot(R.x - WK.gear.x, R.z - WK.gear.z) : 99, dc = carNear() ? Math.hypot(R.x - CAR.x, R.z - CAR.z) - 1 : 99, item = nit && nit.d < dg && nit.d < dc ? nit.it : null, car = !item && dc < 90 && dc < dg; WK.car = car; WK.item = item; WK.ps = window.__SH ? SH.cerca() : null; if (WK.ps && car && dc + 1 < Math.hypot(R.x - CARS[WK.ps.i].x, R.z - CARS[WK.ps.i].z) + 1.5) WK.ps = null;   // primero, lo que tienes al lado; no el que pasa con otro
     WK.ns = WK.ps ? null : nearSled();
    const near = !item && !car && dg < 3.2; WK.near = near; const col = WK.col = !near && !item && window.__CTL && CTL.turno() || (near || car || item || WK.ps && VID.rol() !== 'poli' || WK.ns ? null : TR.blanco());   // alguien a mano: colleja
    WK.ky = near || item || car || WK.ps || WK.ns ? null : KAY.cerca();
    if (m > 0.12) { dir = WK.cy + Math.atan2(ix, iy) + MAREO.gira * 0.85; const run = k.ShiftLeft || k.ShiftRight || IN.btn.corre || IN.btn.jump && !near && !item && !((col || WK.obj) && !WK.press) || m > 0.97 && IN.L.on && WK.push > 1.2; want = run ? 4.3 : 0.5 + 1.25 * m; WK.push = m > 0.97 ? (WK.push || 0) + dt : 0; if (WK.camT > 1.2) WK.cy += angDiff(WK.cy, dir) * clamp(dt * 0.9, 0, 1) * (Math.abs(angDiff(WK.cy, dir)) < 2.2 ? smooth(0.22, 0.6, Math.abs(ix)) : 0); }
    const deep = PISA(R.x, R.z); if (deep < -0.15) want *= 0.62;   // por el agua se anda más despacio
    if (want > 0.3 && deep < -0.55 && !marAt(R.x, R.z)) { const x = R.x + Math.cos(dir) * 0.7, z = R.z + Math.sin(dir) * 0.7; if (PISA(x, z) < -0.78 && NAD.agua(x, z)) { NAD.entra(R.x, R.z, dir, 'A NADAR', 0); return; } }   // donde cubre, nada
    const sube = !!(IN.btn.exit || k.Enter), se = sube && !WK.pe && WK.t > 0.25; WK.pe = sube; if (se) { if (WK.ps) { SH.empieza(WK.ps); return; } if (WK.ns) { beginSled(WK.ns); return; } if (WK.ky) { KAY.coge(WK.ky); return; } if (car) { beginCar(); WK.press = true; return; } if (window.__VAL && VALLAS.salta()) return; if (window.__CUC && CUCANA.pulsa() || window.__MUR && MURO.pulsa() || window.__PTI && PESTI.coge()) return; if (window.__BRI && BRINCO.pulsa()) return; }   // el botón naranja: subir, o saltar la valla
    const act = IN.btn.jump || k.Enter; if (act && !WK.press) { if (near) { beginBack(); fija(null); WK.pe = true; } else if (item) takeItem(item); else if (col) VID.actua(col); else if (WK.obj) VID.coge(WK.obj); } WK.press = act; if (WK.sl > 0) want = 0; if (WK.gp > 0.5) want = Math.min(want, 0.6);
  } else if (WK.ph === 'go') {
    if (kite && t <= dt * 1.5 && window.__KTR) KITERS.llama(WK.ks.p);
    const G = WK.gear, c = Math.cos(G.a - 0.5), s = Math.sin(G.a - 0.5), gx = G.x - c * 0.55 - s * 0.35, gz = G.z - s * 0.55 + c * 0.35, d = Math.hypot(gx - R.x, gz - R.z);
    if (d < 0.2 || t > (WK.plazo || 4)) WK.arr = true;
    if (WK.arr) { dir = Math.atan2(G.z - R.z, G.x - R.x); if (Math.abs(angDiff(R.h, dir)) < 0.25 || t > 5 + (WK.plazo || 4)) { WK.arr = false; setPh('pick'); } }
    else { dir = Math.atan2(gz - R.z, gx - R.x); want = Math.min(3.4, d * 2.5 + 0.25); turn = 9; }
  } else if (WK.ph === 'pick') {
    WK.cr = Math.sin(Math.PI * clamp(t / 1.6, 0, 1)); if (t > 0.6 && WK.bar === 'ground') { if (!kite) { moveGear('bd', boardGroup, 'hand', 0.7); moveGear('wg', handObj(), 'hand', 0.8); } WK.bar = 'hand'; }   // con la cometa, primero la barra
    if (t > 0.6) { WK.right = ease((t - 0.6) / 0.6); WK.carry = kite ? 0 : WK.right; }
    if (t > 1.65) { WK.cr = 0; WK.in = inland(R.x, R.z); if (Math.abs(groundH(R.x, R.z)) > 1.3) { const z = shoreZ(R.x); WK.in = z < 400 ? Math.PI / 2 : WK.in; } if (kite) { setPh('launch'); snapKite(); KITE.el = 0.9; } else setPh('in'); }
  } else if (WK.ph === 'launch') {   // entre dos: la sujetan de pie, le haces la señal con el pulgar, la sueltan y sube
    if (t <= dt * 1.5) { WK.esp = 0; if (window.__KTR) KITERS.llama(WK.ks.p); } if (t > 0.2 && t < 0.35 && window.__KTR && !KITERS.listo() && (WK.esp += dt) < 6) WK.t = 0.2;
    const q = WK.t - 0.3, S = (a, b) => smooth(a, a + 0.4, q) * (1 - smooth(b, b + 0.4, q)); dir = Math.atan2(WK.ks.p.z - R.z, WK.ks.p.x - R.x); turn = 3; WK.kg = COMETAS.sube(Math.max(0, q)) / 2; WK.pul = S(2.1, 3.5);
    if (window.__KTR) KITERS.senal(S(1.7, 3.1));
    if (q > 3.6 && !WK.dust) { WK.dust = true; if (window.__KTR) { KITERS.suelta(); KITERS.dice(['¡Arriba!', '¡Va!', '¡Buen viento!']); } for (let i = 0; i < 22; i++) emit(WK.ks.p.x + (Math.random() - 0.5) * 6, WK.ks.p.y, WK.ks.p.z + (Math.random() - 0.5) * 2, WIND.D.x * 2, 0.8 + Math.random() * 1.4, WIND.D.z * 2, 0.3, 0.9); sfxBurst(0.7, 1400, 300, 0.2); }
    WK.cr = Math.sin(Math.PI * clamp((q - 4.8) / 1.2, 0, 1)); if (q > 5.3 && WK.bd.to === 'ground') moveGear('bd', boardGroup, 'hand', 0.6); WK.carry = ease((q - 5.3) / 0.6);   // y recoge la tabla del suelo
    if (q > 6.1) { WK.kg = WK.cr = WK.pul = 0; WK.carry = 1; WK.dust = false; KITE.qSave = null; setPh('in'); }
  } else if (WK.ph === 'in') {   // baja hasta el agua
    if (!WK.side) WK.side = leaveSide(WK.in);
    { const P = postNear(); if (Math.hypot(R.x - P.x, R.z - P.z) < 45) WK.in = Math.atan2(R.z - P.out[1], R.x - P.out[0]); }   // desde la base, directo al agua
    const s = inland(R.x, R.z), a = groundH(R.x, R.z) > 1.1 ? WK.in : s; dir = a + Math.PI; want = groundH(R.x, R.z) < -0.1 ? 1.6 : GAME.mode === 'sup' && PICO.cerca() ? 4.4 : 2.55;   // a las olas se va corriendo
    if (groundH(R.x, R.z) < -0.42 || t > 60) {
      const F = WIND.F, phi = Math.atan2(F.z, F.x), sea = s + Math.PI, sd = WK.side;
      R.s = sd; WK.leaveH = GAME.mode === 'sup' ? PICO.rumbo(sea) : sea + clamp(angDiff(sea, phi + sd * 100 * DEG), -0.75, 0.75); setPh('mount'); moveGear('bd', boardGroup, 'feet', 0.75); if (!kite) WK.wg = { to: 'ride' }; WK.yg = R.y;
    }
  } else if (WK.ph === 'mount') {   // tabla al agua, se sube y sale navegando
    dir = WK.leaveH; turn = 5; WK.mix = 1 - ease(t / 0.8); WK.carry = WK.right = 1 - ease(t / 0.5); WK.cr = 0.6 * Math.sin(Math.PI * clamp(t / 0.9, 0, 1));
    if (t > 0.95) {
      walkOff(); R.v = GAME.mode === 'sup' ? 1.4 : 3.6; R.h = WK.leaveH; R.leave = 7; WK.grace = 14; if (sideOfS(R.s) !== Math.sign(KITE.kx)) KITE.kx *= -0.3; R.yr = R.turn = 0; R.lowT = -9; CAM.h = R.h; const rp = V3(R.x, riderRoot.position.y, R.z);
      CAM.off = camera.position.clone().sub(rp); CAM.lookOff = WK.look ? WK.look.clone().sub(rp) : null; sfxSplash(0.5); say('¡AL AGUA!', 'clean', 1.4); return;
    }
  }
  // giro del cuerpo y avance
  R.h += clamp(angDiff(R.h, dir), -turn * dt, turn * dt); WK.sp = lerp(WK.sp, want, clamp(dt * (want > 1 && WK.sp > 1 ? 4 : 6), 0, 1)); if (WK.sp < 0.03) WK.sp = 0;
  if (WK.sp > 0.05) {
    if (WK.ph === 'free' && (WK.enT = (WK.enT || 0) + dt) > 0.8) { if (WK.en && Math.hypot(R.x - WK.en[0], R.z - WK.en[1]) < 0.4) libera(); WK.en = [R.x, R.z]; WK.enT = 0; }   // empujas y no avanzas
    const a = stepTo(AUTO() ? dir : R.h, WK.sp * dt); if (WK.stuck > 0) WK.sp *= 0.6; else if (AUTO()) R.h += angDiff(R.h, a) * clamp(dt * 4, 0, 1);
    const g0 = WK.gait; WK.gait += gaitRate(WK.sp) * dt; if (Math.floor(g0 / Math.PI) !== Math.floor(WK.gait / Math.PI)) footfall(Math.floor(WK.gait / Math.PI) % 2 ? 1 : -1);
  }
  const g1 = Math.max(PISA(R.x, R.z), -1), g = groundC(R.x, R.z) === G_.ROCK && WK.mix === 1 ? R.y + clamp(g1 - R.y, -7 * dt, 4.5 * dt) : g1, sy = surfaceH(R.x, R.z, GAME.t);   // por las piedras, el pie sube y baja sin saltos
  R.y = WK.ph === 'glide' ? Math.max(sy, g + 0.03) : lerp(Math.max(sy, g + 0.03), g, WK.mix);
  R.yaw += clamp(Math.PI / 2 * (WK.ph === 'glide' ? 0 : 1) + (WK.ph === 'glide' ? R.yaw : 0) - R.yaw, -dt * 4, dt * 4);
  if (WK.ph === 'mount') R.yaw = GAME.mode === 'sup' ? Math.PI / 2 : lerp(R.s > 0 ? 0 : Math.PI, Math.PI / 2, WK.mix);
  RIDER.pos.set(R.x, 0, R.z); RIDER.vel.set(0, 0, 0); RIDER.edge = 0; RIDER.state = 'walk';
}
const gaitRate = sp => sp > 2.6 ? 7.24 + sp * 0.546 : 3.2 + sp * 2.1;   // radianes por segundo (un ciclo son dos pasos)

// ---- huellas en la arena, chapoteo en el agua y el sonido de cada paso
const PRINTS = (() => {
  const N = 160, s = new T.Shape(); s.absellipse(0, 0.07, 0.048, 0.075, 0, TAU); const g = new T.ShapeGeometry(s, 10), s2 = new T.Shape(); s2.absellipse(0, -0.075, 0.036, 0.055, 0, TAU);
  const G = mergeParts([[g, 0xffffff], [new T.ShapeGeometry(s2, 8), 0xffffff]]); G.rotateX(-Math.PI / 2);
  const m = new T.InstancedMesh(G, new T.MeshBasicMaterial({ color: 0x3a2c18, transparent: true, opacity: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), N); m.count = 0; m.frustumCulled = false; scene.add(m); return { m, N, i: 0 };
})();
function footfall(side) {
  const x = R.x + Math.sin(R.h) * 0.1 * side, z = R.z - Math.cos(R.h) * 0.1 * side, h = groundH(x, z), c = groundC(x, z);
  if (h < 0.04) { for (let i = 0; i < 5; i++) emit(x, 0.06, z, (Math.random() - 0.5) * 1.6 + Math.cos(R.h) * 0.6, 0.8 + Math.random() * 1.2, (Math.random() - 0.5) * 1.6 + Math.sin(R.h) * 0.6, 0.12, 0.5); sfxBurst(0.16, 1800, 500, 0.06 + 0.02 * WK.sp); return; }
  sfxBurst(0.09, c === G_.SAND ? 900 : 1500, 250, 0.035 + 0.012 * WK.sp);
  if (c !== G_.SAND) return;
  Obj.position.set(x, h + 0.012, z); Obj.rotation.set(0, -R.h - Math.PI / 2 - 0.12 * side, 0); Obj.scale.set(1, 1, 1); Obj.updateMatrix(); const P = PRINTS; P.m.setMatrixAt(P.i, Obj.matrix); P.i = (P.i + 1) % P.N; P.m.count = Math.max(P.m.count, P.i || P.N); P.m.instanceMatrix.needsUpdate = true;
}

// =====================================================================================
//  POSTURA A PIE (en el espacio del cuerpo: mira a +Z, su izquierda es +X; F = lado izquierdo, B = derecho)
// =====================================================================================
function kneeIK(hip, foot, a, b, out) {   // rodilla hacia delante, con las longitudes de sus huesos
  const dx = foot.x - hip.x, dy = foot.y - hip.y, dz = foot.z - hip.z, d = Math.min(Math.hypot(dx, dy, dz), a + b - 0.004), k = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - k * k)), l = Math.hypot(dx, dy, dz) || 1;
  const ux = dx / l, uy = dy / l, uz = dz / l; let px = 0 - uz * ux, py = 0 - uz * uy, pz = 1 - uz * uz; const pl = Math.hypot(px, py, pz) || 1; px /= pl; py /= pl; pz /= pl;
  out.set(hip.x + ux * k + px * h, hip.y + uy * k + py * h, hip.z + uz * k + pz * h);
}
function poseWalk(W, h, mode, t) {
  const a = (h && h.thigh) || 0.43, b = (h && h.shin) || 0.43, sp = W.sp, run = smooth(2.4, 3.6, sp), amp = clamp(sp / 1.6, 0, 1), S = lerp(0.3, 0.42, run) * amp, cr = W.cr, ph = W.gait;
  const hipY = 0.09 + (a + b) * lerp(0.985, 0.94, Math.max(amp * 0.5, run)) - 0.46 * cr + (0.018 + 0.03 * run) * amp * Math.cos(2 * ph + 0.6), hz = -0.16 * cr;
  const leg = (p, sx, F, K, Hp, toe) => {
    const s = Math.sin(p), lift = Math.max(0, -s); F.set(sx * 0.1, 0.09 + (0.13 + 0.2 * run) * amp * lift, S * Math.cos(p) + 0.03 - 0.12 * run * lift + (sx < 0 ? -0.16 : 0.1) * cr);
    Hp.set(sx * 0.095, hipY, hz); kneeIK(Hp, F, a, b, K); toe.set(F.x + sx * 0.025, F.y - 0.03 + 0.05 * amp * Math.cos(p) * (Math.cos(p) > 0 ? 1 : 0.6) - 0.07 * amp * lift, F.z + 0.16);
  };
  leg(ph, 1, J.fF, J.kF, J.hF, J.toeF); leg(ph + Math.PI, -1, J.fB, J.kB, J.hB, J.toeB);
  const sway = 0.02 * amp * Math.sin(ph), lean = 0.03 + 0.03 * amp + 0.12 * run + 0.42 * cr, br = Math.sin(t * 1.7) * 0.004;
  J.ch.set(sway, hipY + 0.46 - 0.17 * cr + br, hz + lean); J.fw.set(-0.12 * amp * Math.cos(ph), 0, 1).normalize();
  const tw = 0.035 * amp * Math.cos(ph); J.sF.set(J.ch.x + 0.19, J.ch.y + 0.04, J.ch.z - tw); J.sB.set(J.ch.x - 0.19, J.ch.y + 0.04, J.ch.z + tw);
  J.hd.copy(J.ch); J.hd.y += 0.27 - 0.04 * cr; J.hd.z += 0.035 + 0.08 * cr;
  // brazos: al compás contrario de las piernas; corriendo, doblados
  const arm = (p, sx, A, E, Sh) => {
    const sw = Math.cos(p + Math.PI) * amp, y = lerp(Sh.y - 0.53, Sh.y - 0.3, run), z = Sh.z + 0.03 + lerp(0.2, 0.26, run) * sw + 0.2 * run; A.set(Sh.x + sx * (0.08 - 0.04 * run), y + 0.05 * Math.abs(sw), z);
    if (cr > 0.02) A.lerp(wkT.a.set(sx * 0.2, 0.22, hz + 0.62), Math.min(1, cr * 1.1));
    E.lerpVectors(Sh, A, 0.5); E.x += sx * 0.035; E.z -= 0.05 + 0.1 * run; E.y -= 0.02 + 0.06 * run;
  };
  arm(ph, 1, J.aF, J.eF, J.sF); arm(ph + Math.PI, -1, J.aB, J.eB, J.sB);
  if (W.pu > 0.01) for (const [A, E, S, s] of [[J.aF, J.eF, J.sF, 1], [J.aB, J.eB, J.sB, -1]]) { A.lerp(wkT.a.set(s * 0.2, 0.92, J.ch.z + 0.42), W.pu); E.lerp(wkT.b.lerpVectors(S, A, 0.5).add(wkT.a.set(s * 0.09, -0.06, -0.03)), W.pu); }   // empujando la moto
  J.gF = lerp(0.35, 1, W.carry); J.gB = lerp(0.35, 1, W.right);
  if (W.carry > 0.01) { J.aF.lerp(wkT.a.set(0.36 + (mode === 'wing' ? 0.05 : 0), (mode === 'wing' ? 0.84 : 0.87) - cr * 0.3, 0.05 + 0.05 * Math.sin(ph)), W.carry); J.eF.lerp(wkT.b.copy(J.sF).lerp(J.aF, 0.5).add(wkT.a.set(0.05, 0, -0.06)), W.carry); }
  if (W.right > 0.01) { J.aB.lerp(mode === 'wing' ? wkT.a.set(-0.34, 1.86 - cr * 0.4, 0.16) : mode === 'sup' ? wkT.a.set(-0.34, 1.02 - cr * 0.4, 0.16) : wkT.a.set(-0.16, J.ch.y - 0.06 + 0.2 * (1 - (W.kg || 0)), J.ch.z + 0.4), W.right); J.eB.lerp(wkT.b.copy(J.sB).lerp(J.aB, 0.5).add(wkT.a.set(-0.08, mode === 'wing' ? 0.02 : -0.08, mode === 'wing' ? 0.1 : -0.02)), W.right); }
  if (W.sl > 0 && !W.hob) {   // puñetazo: guardia arriba, un puño sale recto con el hombro y vuelve
    const u = W.sl, a = u < 0.2 ? ease(u / 0.2) : u < 0.55 ? 1 : 1 - ease((u - 0.55) / 0.45), k = u < 0.2 ? 0 : u < 0.36 ? ease((u - 0.2) / 0.16) : 1 - ease(clamp((u - 0.42) / 0.3, 0, 1)), F = W.pz ? 1 : 0;
    for (const [A, E, S, s, d] of [[J.aF, J.eF, J.sF, 1, F], [J.aB, J.eB, J.sB, -1, !F]]) { const q = d ? k : 0; A.lerp(wkT.a.set(s * lerp(0.13, 0.03, q), lerp(1.42, 1.5, q), J.ch.z + lerp(0.26, 0.64, q)), a); E.lerp(wkT.b.set(s * lerp(0.3, 0.17, q), lerp(1.16, 1.42, q), J.ch.z + lerp(0.1, 0.34, q)), a); S.z += (d ? 0.13 : -0.07) * k * a; }
    J.gF = lerp(J.gF, 1, a); J.gB = lerp(J.gB, 1, a); const z = 0.07 * k * a; J.ch.z += z; J.hd.z += z; J.hd.y -= 0.02 * a;
  } else if (W.sl > 0) {   // con algo en la mano: la mano atrás, de golpe adelante, y vuelve
    const u = W.sl, a = u < 0.26 ? ease(u / 0.26) : u < 0.4 ? 1 : 1 - ease((u - 0.4) / 0.6), k = u < 0.26 ? 0 : clamp((u - 0.26) / 0.12, 0, 1); J.aB.lerp(wkT.a.set(lerp(-0.5, 0.04, k), lerp(1.56, 1.5, k), lerp(-0.12, 0.62, k)), a); J.eB.lerp(wkT.b.set(lerp(-0.42, -0.24, k), lerp(1.36, 1.36, k), lerp(-0.12, 0.3, k)), a); J.gB = lerp(J.gB, 0.05, a); const z = (k - 0.4) * 0.09 * a; J.ch.z += z; J.hd.z += z; J.sB.z += z * 2;
  }
  if (W.hu > 0) VID.manos(W.hu);
}
const JR = {};
function poseShore(t) {   // la de a pie, mezclada con la de navegar al bajarse y al subirse
  if (WK.mix < 0.999) { R.state = 'ride'; computePose(t); R.state = 'walk'; for (const k in J) if (J[k].isVector3) (JR[k] ||= V3()).copy(J[k]); }
  poseWalk(WK, HUMAN, GAME.mode, t); VID.pose(t); if (WK.pul > 0.01 && WK.ph === 'launch') { J.aF.lerp(wkT.a.set(0.36, 1.62, 0.4), WK.pul); J.eF.lerp(wkT.b.lerpVectors(J.sF, J.aF, 0.5).add(wkT.a.set(0.08, -0.13, 0)), WK.pul); J.gF = lerp(J.gF, 1, WK.pul); } if (PL.lean > 0) poseLean(PL.lean, t); if (WK.ph === 'steal' || WK.ph === 'arrest') poseRobo(t);
  if (WK.mix < 0.999) for (const k in JR) J[k].lerpVectors(JR[k], wkT.b.copy(J[k]), WK.mix);
}
let wkLast = 0;
function placeWalk(t) {
  const F = ficha(); if (F && F.pon) { F.pon(t); return; }
  if (F) { wkLast = t; riderRoot.position.set(R.x, R.y, R.z); riderRoot.rotation.set(0, -R.h, 0); inner.position.y = 0; return; }
  if (WK.ph === 'pier' && placePier(t)) return;
  if (WK.ph === 'arrest' && CAR.seat > 0) { placeDriver(t); return; }
  if (inCar() && WK.ph !== 'geton' && WK.ph !== 'push' && WK.ph !== 'flip') { placeDriver(t); return; }
  const dt = clamp(t - wkLast, 0, 0.05); wkLast = t;
  riderRoot.position.set(R.x, R.y + 0.05 * VID.k, R.z); riderRoot.rotation.set(0, -R.h, 1.5 * ease(VID.k)); inner.position.y = -0.9 + lerp(0.02 + FOIL_H * R.foil, 0, WK.mix); trick.rotation.set(0, 0, 0); body.rotation.y = R.yaw; bodyLie(body, surfB() && WK.ph !== 'free' ? 1 - WK.mix : 0);
  computePose(t); riderRoot.updateMatrixWorld(true);
  const wr = GAME.mode !== 'kite' && WK.wg && WK.wg.to === 'ride' && WK.ph === 'mount';
  if (wr) { const k = ease(WK.t / 0.9), o = handObj(), p = o.position.clone(), q = o.quaternion.clone(), sup = GAME.mode === 'sup'; wkT.p.set(-0.34, sup ? 1.12 : 1.98, sup ? 0.16 : -0.12); o.position.lerpVectors(wkT.p, p, k); o.quaternion.copy(sup ? wkT.q2.identity() : Q_WHAND).slerp(q, k); }
  placeGear(dt);
  if (HUMAN) { poseHuman(HUMAN, J); if (WK.pul > 0.3 && WK.ph === 'launch' && window.__KTR) KITERS.pulgar(HUMAN, 'l'); }
}

// ---- la cometa en tierra: se llama desde updateKite cuando ya está calculada la posición de vuelo
function kiteToGround() {
  if (WK.kg <= 0 || !WK.ks) return;
  const k = WK.kg, C = KITE.barC, g = KITE.g, a = wkT.a.subVectors(g.position, C), b = wkT.b.subVectors(WK.ks.p, C), L = lerp(a.length(), b.length(), k);
  KITE.qSave = g.quaternion.clone();   // la orientación de vuelo sigue su cuenta por debajo
  if (WK.ph === 'kite' || WK.ph === 'launch') { COMETAS.posa(g, k * 2, C, WK.ks.p, WIND.F); KITE.pos.copy(g.position); return; }
  if (k >= 0.999) g.position.copy(WK.ks.p); else { a.normalize().lerp(b.normalize(), k).normalize(); g.position.copy(C).addScaledVector(a, L); }
  g.quaternion.slerp(WK.ks.q, ease(k * 1.15 - 0.1)); KITE.pos.copy(g.position); g.updateMatrixWorld(true);
}

// =====================================================================================
//  CÁMARA A PIE: por detrás del hombro; en las transiciones se abre para que se vea todo
// =====================================================================================
function camWalk(dt) {
  const auto = AUTO(), kp = WK.ph === 'kite' || WK.ph === 'launch';
  if (auto) {
    const want = kp ? Math.atan2(WK.ks.p.z - R.z, WK.ks.p.x - R.x) + 0.45 : WK.ph === 'in' || WK.ph === 'mount' ? WK.in + Math.PI + 0.5 : WK.ph === 'go' || WK.ph === 'pick' || WK.ph === 'steal' || WK.ph === 'arrest' || inCar() ? WK.cy : WK.in + 0.75;
    WK.cy += angDiff(WK.cy, want) * clamp(dt * 1.6, 0, 1); WK.cp = lerp(WK.cp, kp ? 0.1 : 0.2, clamp(dt * 1.6, 0, 1));
  }
  const F = ficha(), port = camera.aspect < 1, dist = (kp ? 10 : auto ? 7 : F && actTexto(F.cam) || 4.6) * (port ? 1.35 : 1); WK.cd = lerp(WK.cd, dist, clamp(dt * 1.8, 0, 1));
  const tx = R.x, ty = F && F.ojos ? F.ojos() : R.y + (kp ? 2 : 1.42) - WK.cr * 0.4, tz = R.z, c = Math.cos(WK.cp), dx = -Math.cos(WK.cy) * c, dy = Math.sin(WK.cp), dz = -Math.sin(WK.cy) * c;
  let L = WK.cd; for (let s = 0.6; s < L; s += 0.25) if (groundC(tx + dx * s, tz + dz * s) === G_.BUILD && !(F && F.sobre && F.sobre()) || window.__DRF && DRPISTA.corta(tx, tz, tx + dx * s, tz + dz * s)) { L = Math.max(1, s - 0.6); break; }   // no se mete en los edificios
  if (!(WK.cl > 0) || !WK.look) WK.cl = L; L = WK.cl = Math.min(WK.cd, lerp(WK.cl, L, amort(dt, L < WK.cl ? 11 : 2.2)));   // se acerca deprisa y se separa despacio, sin saltos
  const px = tx + dx * L, pz = tz + dz * L, py = Math.max(ty + dy * L, Math.max(groundH(px, pz), F && actTexto(F.camAgua) ? surfaceH(px, pz, GAME.t) + 0.35 : 0) + 0.45, PL.on ? pierCamMin(px, pz) : -9), M_ = window.__TRE && inCar() && CAR.K.roca ? TREPA.mira(tx, ty, tz, px, py, pz) : null, pt = window.__DRF ? DRPISTA.techo(px, pz, py) : py, kc = auto ? 3 : WK.t < 1.2 ? 4 : 14; WK.ck = kc < (WK.ck || 14) ? kc : lerp(WK.ck || kc, kc, amort(dt, 2.5)); const k = amort(dt, WK.ck);
  engancha(R.x, R.z, camera.position, WK.look);
  CAM.pos.copy(camera.position).lerp(M_ ? wkT.a.set(...M_) : wkT.a.set(px, pt, pz), k); WK.look = (WK.look || V3(tx, ty, tz)).lerp(wkT.b.set(tx, ty, tz), amort(dt, auto ? 5 : 16));
  if (WK.look.distanceTo(wkT.b) > 30) { WK.look.copy(wkT.b); CAM.pos.set(px, py, pz); }
  camera.position.copy(CAM.pos); camera.lookAt(WK.look);
}
