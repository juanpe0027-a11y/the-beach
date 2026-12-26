'use strict';
// =====================================================================================
//  LA BARCA Y EL WAKE: la barca amarrada en el náutico. Te subes, y o la conduces o haces wake detrás de ella.
//  La física de la estela, la cuerda, los saltos y los trucos es la del juego de wakeboard, tal cual (este archivo lo
//  monta trabajo/mapa/wake.py a partir de aquel). Va todo dentro de TW para no mezclarse con el kite.
// =====================================================================================
const TW_OUT = { U, surfaceH, WK, R, HUMAN: () => HUMAN, SFX, sfxThump, sfxBurst, sfxSplash, nextCam, say, CAM, setPh, body, NET };
const TW = (() => {
  const U = TW_OUT.U, wavesH = TW_OUT.surfaceH, OR = TW_OUT.R, OSFX = TW_OUT.SFX;
  const sfxThump = TW_OUT.sfxThump, sfxBurst = (d, a, b, g) => TW_OUT.sfxBurst(d, a, b, g), sfxSplash = k => TW_OUT.sfxSplash(clamp(k, 0.2, 1.6) * 0.8);
  const $ = id => document.getElementById('w_' + id);
  const on = { bot: 1, v: false, mode: '', idle: true, helm: null, n: 0, last: false };          // mode: '' | 'menu' | 'pilot' | 'wake' | 'pass' (sentado) · helm: quién de la sala manda en la barca (null: tú o nadie) · n: cuántas veces ha cambiado de manos
  const SALA = TW_OUT.NET.peers, NET = { pendingFall: null, pushTarget: null, peers: {} }, ROPES = {}, REC = {}, SESSION = { tricks: 0, bestPts: 0, best: '' }, READY = { on: true }, doPush = () => {};
  const waking = () => on.v && on.mode === 'wake' && GAME.running && !GAME.paused;

  // ---- los mandos y los marcadores, con el mismo aspecto que en el juego de wake
const { HUD, root } = WAKE_PANTALLA();   // wake-pantalla.js
  const MOVX = -410, MOVZ = -210, MODG = new T.Group(); MODG.visible = false; scene.add(MODG);   // el circuito: mar abierto, frente a la bocana de Puerto Siles
const { surfaceH, wakeFrame, wakeAmp, WAKE, wakeProfile, wakeR, surfaceNormal, PATH, pathAt, NPATH, PSTEP, PATHJS } = WAKE_AGUA({ MOVX, MOVZ, U, wavesH });   // wake-agua.js
const boat = new T.Group(); scene.add(boat);
const BOAT = { s: 120, speed: 0, towLocal: V3(0, 2.32, -0.62), transom: 2.65, model: null, bob: 0 };
const riderRoot = new T.Group(); scene.add(riderRoot);   // origen: centro de la tabla; +X = punta, +Y arriba, +Z = lado de los dedos
const boardGroup = new T.Group(); riderRoot.add(boardGroup);
const { BOARDS, equipBoards } = WAKE_TABLA();   // wake-tabla.js
let boardIdx = 0;
boardGroup.add(BOARDS[0]);
function setBoard(i) { boardGroup.remove(BOARDS[boardIdx]); boardIdx = i; boardGroup.add(BOARDS[i]); }

const body = new T.Group(); riderRoot.add(body);   // aquí va el personaje
function setRod(m, r, a, b) { const d = V3().subVectors(b, a), L = d.length(); m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(r, Math.max(L, 1e-3), r); if (L > 1e-6) m.quaternion.setFromUnitVectors(UP, d.normalize()); }
let poseBody = () => {};
const J = {}; for (const k of ['hB', 'hF', 'kB', 'kF', 'fB', 'fF', 'ch', 'hd', 'sB', 'sF', 'eB', 'eF', 'aB', 'aF', 'fw', 'handle', 'toeB', 'toeF']) J[k] = V3();
// c: flexión (0 de pie .. 1 encogido) · lean: + hacia los dedos, - hacia los talones · grab: tipo y fuerza
// movimiento vivo del cuerpo: amortiguación de las piernas (muelle), tensión de la cuerda, giro y respiración
let ROPE = 22.9;   // 75 pies, como en Pocket Shredders (online: cada uno con un largo distinto)
const RIDER = {
  state: 'ride', theta: 0.05, omega: 0, y: 0, vy: 0, pos: V3(), prevPos: V3(), vel: V3(),
  sw: false, yaw: 0, yawAnim: 0, edge: 0, crouch: 0.35, lean: 0,
  charging: false, prevS: 0, prevU: 2, lateWin: 0, lateQ: 0,
  air: null, spaceFlick: 0, ollieArm: 0, fallT: 0, startT: 0,
  armed: false, wrapped: 0, otherHand: false,
  banger: 0, bangerOn: false, twoUp: 0, rollers: null, score: 0, history: {},
};
const tmp = { a: V3(), b: V3(), c: V3(), n: V3(), q: new T.Quaternion(), q2: new T.Quaternion(), m: new T.Matrix4(), e: new T.Euler(), p: {} };
const boatPose = { x: 0, z: 0, hx: 0, hz: 1 };
const towW = V3(), boatVel = V3();
const { DYN, HANDS, updateHands, BOARD_TW, computePose, holdingHand, GRAB_POS } = WAKE_POSTURA({ RIDER, J });   // wake-postura.js

// cuerda y maneta
const ropeMat = MAT(0xf2e9c8, 0.7);
const rope = new T.Mesh(CYL, ropeMat); rope.castShadow = true; scene.add(rope);
const handleMesh = new T.Mesh(new T.CylinderGeometry(0.018, 0.018, 0.36, 10), MAT(0x1a1a1a, 0.5)); handleMesh.castShadow = true; scene.add(handleMesh);
const { splashSheets, emitSheet, trailMesh, trail, updateTrail, updateSheets } = WAKE_EFECTOS({ U, RIDER, surfaceH });   // wake-efectos.js
const { setLandRing, IN, readSticks, drawSticks, stickTouchEnd, touches, STICK_R, stickTouchStart, moveStick } = WAKE_MANDOS({ $, waking, RIDER, getUp });   // wake-mandos.js
function sfxPop(q) { sfxThump(140, 0.18 + 0.12 * q, 0.12); sfxBurst(0.28, 900, 2600, 0.12 + 0.1 * q, 'bandpass', 1.2); }   // el canto suelta el agua y sale volando
const MODULES = [
  { type: 'kicker', x: 260 + MOVX, z: -120 + MOVZ + 9, dir: 1, L: 5, W: 3, H: 1.4 },
  { type: 'rail', x: 470 + MOVX, z: -120 + MOVZ - 9, dir: 1, L: 12, H: 0.8 },
  { type: 'kicker', x: 470 + MOVX, z: -310 + MOVZ - 9, dir: -1, L: 5, W: 3, H: 1.4 },
  { type: 'rail', x: 240 + MOVX, z: -310 + MOVZ + 9, dir: -1, L: 12, H: 0.8 },
];
function modLocal(m, p) { return { u: (p.x - m.x) * m.dir, v: p.z - m.z }; }
{
  const floatM = MAT(0x1f6fb5, 0.55), topM = MAT(0x26292d, 0.6), sideM = MAT(0xf2f2ee, 0.6), pipeM = MAT(0xf2c21b, 0.35, 0.6), legM = MAT(0xd8dadc, 0.4, 0.6);
  const logo = canvasTex(512, 128, (c, w, h) => { c.fillStyle = '#f2f2ee'; c.fillRect(0, 0, w, h); c.fillStyle = '#c8202a'; c.font = 'italic 900 70px Arial Black, sans-serif'; c.fillText('LEVANTE', 40, 92); });
  for (const m of MODULES) {
    const g = new T.Group(); g.position.set(m.x, 0, m.z); g.rotation.y = m.dir > 0 ? 0 : Math.PI; MODG.add(g);
    if (m.type === 'kicker') {
      // perfil curvo de la rampa (sube hacia +x) extruido a lo ancho
      const sh = new T.Shape(); sh.moveTo(-m.L / 2, -0.25);
      for (let i = 0; i <= 16; i++) { const k = i / 16; sh.lineTo(-m.L / 2 + k * m.L, Math.pow(k, 1.7) * m.H); }
      sh.lineTo(m.L / 2, -0.25); sh.lineTo(-m.L / 2, -0.25);
      const geo = new T.ExtrudeGeometry(sh, { depth: m.W, bevelEnabled: false }); geo.translate(0, 0, -m.W / 2);
      const k = new T.Mesh(geo, [topM, sideM]); k.castShadow = true; k.receiveShadow = true; g.add(k);
      const lg = new T.Mesh(new T.PlaneGeometry(2.4, 0.6), MAT(0xffffff, 0.6, 0, { map: logo })); lg.position.set(m.L * 0.18, 0.45, m.W / 2 + 0.01); g.add(lg);
      const lg2 = lg.clone(); lg2.rotation.y = Math.PI; lg2.position.z = -m.W / 2 - 0.01; g.add(lg2);
      for (const zz of [-m.W / 2 + 0.4, m.W / 2 - 0.4]) box(m.L + 0.4, 0.5, 0.7, floatM, 0, -0.1, zz, g);   // flotadores azules
    } else {
      const pipe = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, m.L, 14), pipeM); pipe.rotation.z = Math.PI / 2; pipe.position.y = m.H; pipe.castShadow = true; g.add(pipe);
      for (let x = -m.L / 2 + 0.6; x <= m.L / 2 - 0.5; x += 2.7) {
        rod(V3(x, 0.15, 0), V3(x, m.H - 0.05, 0), 0.05, legM, g);
        box(1.2, 0.45, 1.2, floatM, x, -0.05, 0, g);
      }
      box(m.L, 0.12, 0.5, MAT(0x2a2d31, 0.6), 0, 0.15, 0, g);    // la viga que une los flotadores
    }
  }
}
const balBar = document.createElement('div'); balBar.id = 'w_balBar'; balBar.innerHTML = '<b>EQUILIBRIO</b><i></i>'; HUD.appendChild(balBar);
function startRail(m) {
  const R = RIDER; R.state = 'rail'; R.air = null; R.vy = 0; R.omega = 0; setLandRing(0, false);
  R.rail = { m, t: 0, t0: performance.now(), bal: rnd(-0.12, 0.12), bv: rnd(-0.3, 0.3) };
  balBar.style.display = 'block'; say('BOARDSLIDE', '', 1);
  sfxThump(160, 0.25, 0.1); sfxBurst(0.25, 2600, 1800, 0.08, 'bandpass', 2);   // el golpe metálico al caer en el tubo
}
function endRail(ollie) {
  const R = RIDER, rl = R.rail; R.rail = null; balBar.style.display = 'none';
  const rep = R.history.Rail || 0; R.history.Rail = rep + 1;
  const pts = Math.round((150 + 350 * Math.min(rl.t, 2.5) + (ollie ? 200 : 0)) * Math.pow(0.8, rep) / 10) * 10;
  R.score += pts; $('score').textContent = R.score.toLocaleString('es-ES');
  REC.bestTrickPts < pts && (REC.bestTrickPts = pts, REC.bestTrick = 'Boardslide');
  R.state = 'ride'; pop(ollie ? 0.8 : 0.1, ollie ? 'ollie' : 'hop');
  say(`Boardslide${ollie ? ' to Ollie' : ''}<small>+${pts.toLocaleString('es-ES')}</small>`, '', 1.8);
}
function updateRail(dt, S) {
  const R = RIDER, rl = R.rail, m = rl.m; rl.t += dt;
  R.y = m.H + 0.04; R.vy = 0; R.omega = 0;
  // equilibrio: se va solo hacia un lado (cada vez más) y se corrige con el círculo izquierdo
  rl.bv += (rnd(-1, 1) * 2.4 + rl.bal * 2.2 - S.L.x * 4.2 * (CAM.mode === 2 ? -1 : 1)) * dt; rl.bv *= 1 - 1.2 * dt; rl.bal += rl.bv * dt;
  balBar.querySelector('i').style.left = (50 + clamp(rl.bal, -1, 1) * 50) + '%';
  R.lean = lerp(R.lean, rl.bal * 0.8, clamp(dt * 8, 0, 1)); R.crouch = lerp(R.crouch, 0.5, clamp(dt * 6, 0, 1));
  const { u, v } = modLocal(m, R.pos);
  if (Math.abs(rl.bal) > 1) { R.rail = null; balBar.style.display = 'none'; fall('¡TE HAS CAÍDO DEL RAIL!'); return; }
  // ollie para salir: una pulsación NUEVA (soltar el GRIND con el que entraste no cuenta)
  if (S.R.rel && !S.R.rel.circled && Math.hypot(S.R.rel.x, S.R.rel.y) < 0.35 && IN.R.t0 > rl.t0) { endRail(true); return; }
  if (u > m.L / 2 || Math.abs(v) > 1.4) endRail(false);
}
// en el aire: ¿hay una barandilla debajo para entrar en grind?
function railBelow() {
  const R = RIDER;
  for (const m of MODULES) {
    if (m.type !== 'rail') continue;
    const { u, v } = modLocal(m, R.pos);
    if (u > -m.L / 2 + 0.3 && u < m.L / 2 - 1.2 && Math.abs(v) < 0.9 && R.y > m.H - 0.3 && R.y < m.H + 2.2) return m;
  }
  return null;
}
// en el agua: ¿estamos subiendo una rampa?
function kickerUnder() {
  const R = RIDER;
  for (const m of MODULES) {
    if (m.type !== 'kicker') continue;
    const { u, v } = modLocal(m, R.pos);
    if (u > -m.L / 2 && u < m.L / 2 + 0.3 && Math.abs(v) < m.W / 2 + 0.2) return { m, u, h: u >= m.L / 2 ? m.H : Math.pow((u + m.L / 2) / m.L, 1.7) * m.H };
  }
  return null;
}

function trailDir(out) {
  // dirección desde el punto de remolque hacia donde estaba la barca hace ~20 m (la cuerda sigue la estela)
  trackBack(BOAT.transom + 19, tmp.p);
  out.set(tmp.p.x - towW.x, 0, tmp.p.z - towW.z).normalize();
  return out;
}
function riderFromTheta(theta, out) {
  const d = trailDir(tmp.a), px = -d.z, pz = d.x;
  const Lh = Math.sqrt(Math.max(1, ROPE * ROPE - 1.4 * 1.4));
  return out.set(towW.x + Lh * (Math.cos(theta) * d.x + Math.sin(theta) * px), 0, towW.z + Lh * (Math.cos(theta) * d.z + Math.sin(theta) * pz));
}
function say(html, cls = '', sec = 1.6) { const el = $('trick'); el.innerHTML = html; el.className = cls; el.style.opacity = 1; clearTimeout(say.t); say.t = setTimeout(() => el.style.opacity = 0, sec * 1000); }
function msg(t, sec = 0) { const el = $('msg'); el.textContent = t; el.style.opacity = t ? 1 : 0; clearTimeout(msg.t); if (sec) msg.t = setTimeout(() => el.style.opacity = 0, sec * 1000); }
function landLabel(text, cls) { const el = $('landTxt'); el.textContent = text; el.className = cls; el.style.opacity = 1; clearTimeout(landLabel.t); landLabel.t = setTimeout(() => el.style.opacity = 0, 1500); }
function showPop(pos01, rollerPos) {
  $('popMk').style.left = `calc(${(clamp(pos01, 0, 1) * 100).toFixed(1)}% - 2px)`;
  const rm = $('popRoll'); rm.style.display = rollerPos === undefined ? 'none' : 'block';
  if (rollerPos !== undefined) rm.style.left = `calc(${(clamp(rollerPos, 0, 1) * 100).toFixed(1)}% - 5px)`;
  const el = $('pop'); el.style.opacity = 1; clearTimeout(showPop.t); showPop.t = setTimeout(() => el.style.opacity = 0, 1700);
}
function chestWorld(out) { return out.set(0, 0, 1).applyQuaternion(riderRoot.quaternion).setY(0).normalize(); }
// lado de la pantalla hacia el que viaja el rider (para «hacia donde vas / al contrario»)
function travelScreenSign() {
  // como si se mirara desde detrás (en la lateral la derecha de la pantalla no sirve), y al revés desde la barca
  const d = trailDir(tmp.n), px = -d.z, pz = d.x, lat = RIDER.vel.x * px + RIDER.vel.z * pz;
  return (Math.sign(lat) || 1) * (CAM.mode === 2 ? -1 : 1);
}

// cambio de pie en el agua (surface 180): la tabla gira sobre el agua
function surface180() {
  const R = RIDER; if (R.state !== 'ride') return;
  R.sw = !R.sw; R.yawAnim += Math.PI; say('Surface 180', '', 0.9);
}

// grind en la cresta de la estela: la tabla se cruza y resbala por el labio; cuanto más dura, más puntos
function startGrind() {
  const R = RIDER; if (R.state !== 'ride') return;
  R.grind = { t: 0, dir: Math.sign(R.omega || 1) * (R.sw ? -1 : 1) };
  say('WAKE GRIND', '', 0.9);
}
function endGrind() {
  const R = RIDER, g = R.grind; if (!g) return; R.grind = null;
  if (g.t < 0.25) return;
  const rep = R.history['Wake Grind'] || 0; R.history['Wake Grind'] = rep + 1;
  const pts = Math.round((120 + 320 * Math.min(g.t, 2.2)) * Math.pow(0.75, rep) / 10) * 10;
  R.score += pts; $('score').textContent = R.score.toLocaleString('es-ES');
  say(`Wake Grind<small>+${pts.toLocaleString('es-ES')}</small>`, '', 1.6);
}

function endManual() {
  const R = RIDER, t = R.manualT || 0; R.manualT = 0; R.manualSaid = false;
  if (t < 0.5) return;
  const rep = R.history.Manual || 0; R.history.Manual = rep + 1;
  const pts = Math.round((80 + 180 * Math.min(t, 4)) * Math.pow(0.75, rep) / 10) * 10;
  R.score += pts; $('score').textContent = R.score.toLocaleString('es-ES');
  say(`Manual<small>+${pts.toLocaleString('es-ES')}</small>`, '', 1.5);
}
function pop(q, kind, popPos) {
  sfxPop(kind === 'hop' ? 0.1 : q);
  if (RIDER.manualT) endManual();   // manual to ollie
  const R = RIDER, f = wakeFrame(R.pos.x, R.pos.z), A = wakeAmp(f.d) / WAKE.amp, S = R.lastS;
  const vlat = Math.abs(R.omega) * ROPE;
  const big = R.bangerOn ? 1.15 : 1;
  // Double Up: soltar justo en la cresta de uno de los rodillos grandes
  let du = false, rollerPos;
  if (R.rollers && kind === 'wake') {
    let best = 99; for (const d of R.rollers.d) best = Math.min(best, Math.abs(d - f.d) < Math.abs(best) ? d - f.d : best);
    rollerPos = clamp(0.5 + best / 6, 0, 1);
    if (Math.abs(best) < 1.6) du = true;
  }
  R.vy = (1.7 + 5.0 * q * clamp(A, 0.25, 1.2) * clamp(vlat / 6, 0.3, 1.2)) * big * (du ? 1.5 : 1);
  if (kind === 'ollie') R.vy = 2.4 + 1.3 * q + (R.rollers ? 1 : 0);
  if (kind === 'hop') R.vy = 1.2;
  if (kind === 'kicker') {   // la rampa lanza según la velocidad con la que se llega (inercia), más el OLLIE en la rampa
    const m = RIDER.onKicker || (kickerUnder() || {}).m, along = m ? Math.max(0, R.vel.x * m.dir) : 10;
    R.vy = clamp(6 + 0.45 * along, 8.5, 12.5) + 2.2 * (R.kickBonus || 0) + (R.bangerOn ? 1 : 0);
  }
  R.state = 'air';
  chestWorld(tmp.c);
  // de puntas si se va hacia el lado al que mira el pecho (respecto a la estela; la tabla apunta donde va, así que se mira de lado)
  const dTr = trailDir(tmp.trd || (tmp.trd = V3())), lpx = -dTr.z, lpz = dTr.x;
  const toe = Math.sign(tmp.c.x * lpx + tmp.c.z * lpz) === Math.sign(R.vel.x * lpx + R.vel.z * lpz);
  const heel = !toe;
  const air = {
    t: 0, t0: performance.now(), spin: 0, spinDir: 0, spinning: false, maxSpinAbs: 0, rewound: false,
    flip: 0, flipAxis: 'x', flipDir: 0, flipping: false, flipDone: false, flipName: '', flipKind: '',
    grab: null, grabFirst: null, grabT: 0, grabs: [], tweak: null, tweakT: 0, other: R.otherHand,
    baseQ: riderRoot.quaternion.clone(), toe, kind, quality: q, du, wrapped: R.wrapped, autoSpin: 0,
    raley: 0, raleyOn: false, sbend: 0, sbendOn: false, whirly: false, maxFlips: 1 + (R.bangerOn ? 1 : 0) + (du ? 1 : 0),
  };
  if (kind === 'wake') {
    if (R.armed && S && S.R.y < -0.5) { air.raleyOn = true; R.armed = false; }
    else if (R.armed && S && S.R.y > 0.5 && heel) { air.whirly = true; air.flipName = 'Tantrum'; air.flipAxis = 'z'; air.flipDir = 1; air.flipping = true; air.spinDir = 1; air.autoSpin = TAU; R.armed = false; }
    if (R.wrapped) { air.autoSpin = TAU * R.wrapped; air.spinDir = R.wrapped; R.wrapped = 0; }
  }
  R.otherHand = false;
  R.air = air;
  if (popPos !== undefined) showPop(popPos, rollerPos);
  if (du) say('DOUBLE UP', 'du', 1.2);
  if (kind === 'wake') { emitBurst(R.pos.x, R.pos.z, 26, 2.2); splashSheets(R.pos.x, R.pos.z, 0.6); }
  DYN.absorb = Math.min(DYN.absorb, -0.08); DYN.absVel = -1.2; DYN.pullIn = 1;   // empuja con las piernas (se estiran) y recoge la maneta
}
function emitBurst(x, z, n, up) {
  for (let i = 0; i < n; i++) emit(x + rnd(-0.4, 0.4), 0.1, z + rnd(-0.4, 0.4), rnd(-2, 2), rnd(1, up * 1.6), rnd(-2, 2), rnd(0.18, 0.4), rnd(0.6, 1.1));
}
function getUp() {
  const R = RIDER; R.state = 'start'; R.startT = 0; R.theta = 0.05; R.omega = 0; R.y = 0; R.vy = 0; R.armed = false; R.wrapped = 0; msg('');
}
function fall(reason) {
  sfxSplash(1.5); splashSheets(RIDER.pos.x, RIDER.pos.z, 1.5);
  const R = RIDER; R.state = 'fallen'; R.fallT = 0; R.banger = 0; R.bangerOn = false; R.twoUp = 0; updateMeters();
  R.fallVel = R.vel.clone(); R.fallSpin = rnd(-3, 3);
  say(`<span class="fall">${reason || '¡AL AGUA!'}</span>`, '', 1.8);
  landLabel('FALL', 'fall');
  emitBurst(R.pos.x, R.pos.z, 60, 3);
  setTimeout(() => { if (RIDER.state === 'fallen') msg(IS_MOBILE ? 'TOCA PARA VOLVER' : 'ENTER O TOCA PARA VOLVER'); }, 1100);
}
addEventListener('pointerdown', e => { if (waking() && !e.target.closest('button') && RIDER.state === 'fallen' && RIDER.fallT > 1.0) getUp(); });

const { trickName, trickValue, grabFor, BTN_GRABS, GRAB_NAME } = WAKE_TRUCOS();   // wake-trucos.js

function land() {
  const R = RIDER, a = R.air;
  sfxSplash(0.35 + Math.min(1, Math.abs(R.vy) / 9) * 0.8); splashSheets(R.pos.x, R.pos.z, 0.8 + Math.min(1, Math.abs(R.vy) / 9) * 1.2); emitBurst(R.pos.x, R.pos.z, 18, 1.6 + Math.min(1, Math.abs(R.vy) / 9) * 1.6);
  DYN.absVel += clamp(Math.abs(R.vy) * 0.15, 0.4, 1.5);   // las rodillas absorben el golpe: se hunde y rebota
  CAM.kick = clamp(Math.abs(R.vy) / 8, 0, 1);
  R.armed = false;   // el tip flip armado no pasa al siguiente salto
  R.lastLand = { spin: +a.spin.toFixed(2), flip: +a.flip.toFixed(2), t: +a.t.toFixed(2), spinning: a.spinning, flipping: a.flipping };
  const halfTurns = Math.round(a.spin / Math.PI), spinErr = Math.abs(a.spin - halfTurns * Math.PI);
  const flips = Math.round(a.flip / TAU), flipErr = Math.abs(a.flip - flips * TAU);
  const holding = a.spinning || a.flipping || a.sbendOn;
  const notUnder = a.raley > 0.35;                       // de un raley hay que volver a tener la tabla debajo
  let result;
  if (flipErr > 0.8 || spinErr > 0.8 || notUnder && a.raley > 0.8 || (holding && (flipErr > 0.45 || spinErr > 0.45))) result = 'fall';
  else if (spinErr < 0.26 && flipErr < 0.3 && !a.grab && !holding && !notUnder) result = 'clean';
  else result = 'sketchy';
  setLandRing(0, false);
  if (result === 'fall') { fall(flipErr > 0.8 ? '¡DE CABEZA!' : '¡DE LADO!'); return; }
  // algunas veces (no siempre), tras un giro limpio, cae con la maneta por la espalda y la cambia de mano
  if (result === 'clean' && halfTurns !== 0 && rnd() < 0.35) { HANDS.back = { t: 0, hold: rnd() < 0.5 ? 'F' : 'B' }; HANDS.target = 0; HANDS.one = 0; }
  const deg = Math.abs(halfTurns) * 180;
  if (a.kind === 'hop' && !flips && !halfTurns && !a.grabFirst) { R.state = 'ride'; R.vy = 0; R.air = null; return; }   // un bote sin truco no puntúa
  const name = trickName(a, halfTurns, flips, deg);
  R.lastTrickName = name;
  const value = trickValue(a, halfTurns, flips);
  let pts = value * (0.7 + 0.3 * a.quality);
  if (result === 'sketchy') pts *= 0.9;                  // Sketchy: −10 %
  const rep = R.history[name] || 0; R.history[name] = rep + 1; pts *= Math.pow(0.75, rep);   // cada repetición vale el 75 %
  pts = Math.round(pts / 10) * 10;
  R.score += pts; $('score').textContent = R.score.toLocaleString('es-ES');
  if (pts > (REC.bestTrickPts || 0)) { REC.bestTrickPts = pts; REC.bestTrick = name; }
  SESSION.tricks++; if (pts > SESSION.bestPts) { SESSION.bestPts = pts; SESSION.best = name; }
  // Banger: los trucos de estela lo llenan (los difíciles más rápido, los ollies casi nada)
  if (a.kind === 'wake' || a.kind === 'ollie') R.banger = Math.min(1, R.banger + (a.kind === 'ollie' ? 0.02 : clamp(value / 2400, 0.05, 0.45)));
  if (R.banger >= 1 && !R.bangerOn) { R.bangerOn = true; msg('BANGER', 1.2); }
  // 2UP: solo los trucos de estela hechos con el Banger encendido lo cargan
  if (R.bangerOn && a.kind === 'wake' && !R.rollers) {
    R.twoUp = Math.min(1, R.twoUp + clamp(value / 2200, 0.08, 0.5));
    if (R.twoUp >= 1) startRollers();
  }
  updateMeters();
  say(`${name}<small>+${pts.toLocaleString('es-ES')}</small>`, '', 1.9);
  landLabel(result === 'clean' ? 'CLEAN LANDING' : 'SKETCHY −10%', result);
  if (halfTurns % 2) R.sw = !R.sw;
  DYN.absVel += 1.6 + Math.min(2, -R.vy * 0.15);   // las piernas se comen el golpe
  R.state = 'ride'; R.vy = 0; R.air = null; R.y = 0;
  emitBurst(R.pos.x, R.pos.z, 34, 1.6);
}
function updateMeters() {
  $('banger').style.width = (RIDER.banger * 100).toFixed(0) + '%';
  $('banger').classList.toggle('on', RIDER.bangerOn);
  $('twoup').style.width = (RIDER.twoUp * 100).toFixed(0) + '%';
}
// Double Up: llega una tanda de rodillos grandes que cruzan la estela hacia el rider
function startRollers() { RIDER.rollers = { t: 0, d: [0, 0, 0] }; msg('¡VIENE EL DOUBLE UP!', 1.6); }
function updateRollers(dt) {
  const R = RIDER;
  if (!R.rollers) { U.uRoll.value.set(-99, -99, -99, 0); return; }
  const r = R.rollers; r.t += dt;
  r.d = [0, 1, 2].map(k => 6 + r.t * 4.2 - k * 7.5);
  U.uRoll.value.set(r.d[0], r.d[1], r.d[2], 0.42 * smooth(0, 1.5, r.t));
  if (r.d[2] > 40) { R.rollers = null; R.twoUp = 0; updateMeters(); }
}
function updateRider(dt, t) {
  const R = RIDER, S = readSticks(); R.lastS = S;
  if (NET.pendingFall) { const why = NET.pendingFall; NET.pendingFall = null; pushFall(why); }
  if (R.pendingRail && R.state === 'air') { const m = R.pendingRail; R.pendingRail = null; startRail(m); }   // empujón (se aplica al empezar el fotograma)
  drawSticks(S);
  R.prevPos.copy(R.pos);
  if (R.bangerOn) { R.banger -= dt * 0.025; if (R.banger < 0.75) { R.bangerOn = false; } updateMeters(); }
  // --- horizontal: la cuerda manda (péndulo detrás de la barca)
  if (R.state !== 'fallen') {
    if (R.state === 'rail') R.omega = 0;
    else if (R.grind) R.omega *= Math.max(0, 1 - dt * 7);
    else if (R.state === 'ride' || R.state === 'start') {
      const c = R.state === 'start' ? 0 : S.L.x;          // solo cuenta lo lateral
      // el stick va según la pantalla: a la derecha = hacia la derecha de la cámara (en cualquier pie)
      const d = trailDir(tmp.n); tmp.c.set(1, 0, 0).applyQuaternion(camera.quaternion);
      const proj = -d.z * tmp.c.x + d.x * tmp.c.z;
      const side = CAM.mode === 2 ? -1 : (Math.abs(proj) > 0.4 ? Math.sign(proj) : 1);   // desde la barca se ve al revés; en la lateral, como desde detrás
      const target = c * 0.4 * side - R.theta * 0.16;
      R.omega += (target - R.omega) * clamp(dt * 1.8, 0, 1);
    } else R.omega *= 1 - 0.15 * dt;
    R.theta = clamp(R.theta + R.omega * dt, -1.0, 1.0);
    if (Math.abs(R.theta) >= 1.0) R.omega *= 0.5;
    riderFromTheta(R.theta, R.pos);
  } else {
    R.fallT += dt; R.fallVel.multiplyScalar(1 - 1.6 * dt); R.pos.addScaledVector(R.fallVel, dt);
  }
  R.vel.subVectors(R.pos, R.prevPos).divideScalar(Math.max(dt, 1e-4));
  const f = wakeFrame(R.pos.x, R.pos.z), sH = wavesH(R.pos.x, R.pos.z, t) + wakeProfile(f.d, f.s);
  const r = wakeR(f.d), u = Math.abs(f.s) / r, dsdt = (f.s - R.prevS) / Math.max(dt, 1e-4); R.prevS = f.s;
  const inward = f.s * dsdt < 0, A = wakeAmp(f.d);

  if (R.state === 'start') {
    R.startT += dt; R.y = sH; R.crouch = lerp(1, 0.4, ss(R.startT / 1.4));
    if (R.startT > 1.4) R.state = 'ride';
  } else if (R.state === 'ride') {
    const kk = kickerUnder();
    if (kk) {   // subiendo la rampa: la tabla va por encima de ella y en el borde sale volando
      R.y = Math.max(lerp(R.y, sH, clamp(dt * 14, 0, 1)), kk.h + 0.03); R.onKicker = kk.m;
      if (kk.u >= kk.m.L / 2 - 0.05) { R.onKicker = null; pop(1, 'kicker'); R.kickBonus = 0; }
    } else { R.onKicker = null; R.kickBonus = 0; R.y = lerp(R.y, sH, clamp(dt * 14, 0, 1)); }
    // --- en el agua: tap R arma Flip/Raley, círculo con R = mano envuelta, círculo con L = surface 180, tap L = la otra mano
    if (S.R.circle) { R.wrapped = R.wrapped && Math.sign(S.R.circle) !== R.wrapped ? 0 : S.R.circle; say(R.wrapped ? 'Handle wrapped' : 'Unwrapped', '', 0.9); }
    if (S.L.circle) surface180();
    // círculo izquierdo hacia arriba: cambia la punta de la tabla (surface 180, se invierten los pies)
    const upL = S.L.y > 0.7 && S.L.y > Math.abs(S.L.x) * 1.5;
    if (upL && !R.upHeld) surface180();
    R.upHeld = upL;
    // círculo izquierdo hacia abajo: manual (como en el skate): la cola clavada en el agua y la punta levantada
    const downL = S.L.y < -0.6 && -S.L.y > Math.abs(S.L.x);
    if (downL && R.state === 'ride') { R.manualT = (R.manualT || 0) + dt; if (R.manualT > 0.3 && !R.manualSaid) { R.manualSaid = true; say('Manual', '', 0.8); } }
    else if (R.manualT) endManual();
    if (S.L.tap || IN.kbOther) R.otherHand = !R.otherHand && !IN.kbOther ? true : (IN.kbOther ? true : false);
    // --- pop: mantener el centro del stick derecho (se agacha) y soltarlo. En la cresta salta la estela, en plano es un ollie.
    //     Soltarlo arrastrado abajo = raley, arriba (de talones) = whirly
    const hold = S.R.hold;
    const onOuter = u > 0.94 && u < 1.75 && inward && A > 0.12, onInner = u > 0.5 && u < 1.08 && !inward && A > 0.12;
    if (hold) R.ollieArm = Math.min(1, R.ollieArm + dt * 2.5);
    if (S.R.rel && !S.R.rel.circled) {
      // pop() mira hacia dónde se soltó: abajo raley, arriba whirly, de lado queda armado el tip flip (aro azul en el aire)
      R.armed = Math.abs(S.R.rel.y) > 0.5 || Math.abs(S.R.rel.x) > 0.5; S.R.y = S.R.rel.y;
      const q0 = clamp(R.ollieArm, 0.3, 1);
      if (R.grind) { endGrind(); pop(0.85, 'wake', 0.5); }
      else if (R.onKicker) {   // OLLIE soltado subiendo la rampa: no es un ollie pequeño, se suma al salto del borde (mejor cuanto más arriba)
        const kq = kickerUnder(), up = kq ? clamp((kq.u + kq.m.L / 2) / kq.m.L, 0, 1) : 1;
        R.kickBonus = Math.max(R.kickBonus || 0, q0 * (0.5 + 0.5 * up));
      }
      else if (onOuter) { const q = clamp(1 - (u - 1) / 0.75, 0, 1); pop(clamp(q, 0.2, 1), 'wake', 0.5 - 0.5 * (1 - q)); }
      else if (onInner) { const q = clamp((u - 0.5) / 0.5, 0, 1); pop(clamp(q, 0.2, 1), 'wake', 0.5 - 0.5 * (1 - q)); }
      else if (R.lateWin > 0) { pop(R.lateQ, 'wake', 0.5 + 0.5 * (1 - R.lateQ)); }
      else pop(q0, 'ollie');
      R.ollieArm = 0; R.lateWin = 0;
      if (R.state !== 'air') R.armed = false;
    } else if (!hold) R.ollieArm = Math.max(0, R.ollieArm - dt * 3);
    // --- grind: subir la cara de la estela y, antes de pasar la cresta, volver a bajar por el mismo lado
    // (se nota en el stick: subiendo la cara se lleva hacia un lado; si se cambia al otro cerca de la cresta, grind)
    const nearCrest = u > 0.75 && u < 1.3 && A > 0.15, stk = Math.abs(S.L.x) > 0.5 ? Math.sign(S.L.x) : 0;
    if (R.state === 'ride' && !R.grind && R.climb && nearCrest && stk && stk !== R.climbStick && !hold) startGrind();
    if (inward && u > 0.95 && u < 1.8) { R.climb = true; if (stk) R.climbStick = stk; }
    else if (u > 1.8 || u < 0.75 || (!inward && !R.grind)) R.climb = false;
    if (R.grind) {
      const g = R.grind; g.t += dt;
      R.y = sH + 0.03;
      if (!nearCrest || g.t > 2.2 || (g.t > 0.5 && Math.abs(S.L.x) < 0.2)) { endGrind(); R.climb = false; }   // se acaba al soltar la dirección o al salir de la cresta
    }
    if (R.state === 'ride') {
      const crossed = (R.prevU - 1) * (u - 1) < 0 && A > 0.12;
      if (crossed && hold) { R.lateWin = 0.26; }
      else if (crossed && Math.abs(dsdt) > 2.5 && !R.lateWin && !R.grind) { pop(0.15, 'hop'); }
      if (R.lateWin > 0) {
        R.lateWin -= dt; R.lateQ = clamp(R.lateWin / 0.26, 0, 1) * 0.75;
        if (R.lateWin <= 0 && hold && R.state === 'ride') { pop(0.12, 'hop', 1); say('NO RELEASE', '', 1); R.ollieArm = 0; }
      }
    }
    R.charging = hold && R.state === 'ride';
    updateHands(dt);
    // navegando va más erguido, con las rodillas sueltas; se agacha al cargar el salto
    R.crouch = lerp(R.crouch, 0.43 + R.ollieArm * 0.37 + (R.charging ? 0.18 : 0), clamp(dt * 6, 0, 1));
  } else if (R.state === 'air') {
    const a = R.air; a.t += dt;
    // empujón: si en el aire te cruzas con otro rider que también salta, el OLLIE se pone rojo («EMPUJAR»)
    if (NET.pushTarget && S.R.rel && Math.hypot(S.R.rel.x, S.R.rel.y) < 0.35) doPush(NET.pushTarget);
    R.vy -= 9.8 * dt; R.y += R.vy * dt;
    const fast = R.bangerOn ? 1.25 : 1;
    const rx = S.R.x, ry = S.R.y, rr = Math.hypot(rx, ry);
    const diag = Math.abs(rx) > 0.42 && Math.abs(ry) > 0.42;
    // ---- raley: R abajo mantenido desde la salida; soltar trae la tabla de vuelta. S-Bend: media vuelta con R en el raley
    // botón RALEY (o la R del teclado): en el aire, si no hay otro truco a medias, empieza el raley
    if ((S.R.raleyBtn || S.R.raleyKey) && !a.raleyOn && !a.flipName && !a.spinning && !a.autoSpin && !a.grab && Math.abs(a.spin % Math.PI) < 0.05 && a.raley < 0.05 && !a.didRaley) { a.raleyOn = true; a.raleyAx = null; }
    if (a.raleyOn) {
      if (ry < -0.4 || S.R.raleyKey || S.R.raleyBtn) { a.raley = Math.min(1, a.raley + dt * 3.2); if (a.raley > 0.6) a.didRaley = true; }
      else { a.raleyOn = false; }
      if (S.R.circle && a.raley > 0.6 && !a.sbend) { a.sbend = 1; a.sbendOn = true; a.flipAxis = 'x'; a.flipDir = 1; a.flipName = 'S-Bend'; }
    } else a.raley = Math.max(0, a.raley - dt * 3.5);
    if (a.sbendOn) { a.flip += 7 * dt; if (a.flip >= TAU) { a.flip = TAU; a.sbendOn = false; } }
    // ---- spin con R arriba/abajo (más lejos = más rápido); al soltar acaba la media vuelta en curso. Rewind: volver hacia atrás
    if (a.autoSpin) {
      const st = 7.5 * fast * dt * Math.sign(a.autoSpin); a.spin += st; a.autoSpin -= st;
      if (Math.abs(a.autoSpin) < Math.abs(st)) { a.spin += a.autoSpin; a.autoSpin = 0; }
    }
    if (!a.raleyOn && !a.sbendOn && !a.autoSpin && Math.abs(ry) > 0.35 && !diag && Math.abs(ry) > Math.abs(rx)) {   // el dedo en ROLL no gira también
      const dir = Math.sign(ry);
      if (a.spinDir && dir !== a.spinDir && Math.abs(a.spin) > Math.PI * 0.45) a.rewinding = true;
      if (!a.spinDir) a.spinDir = dir;
      a.vs = (4.6 + 4.2 * clamp((rr - 0.35) / 0.65, 0, 1)) * fast; a.spinning = true; a.spin += dir * a.vs * dt;
      a.maxSpinAbs = Math.max(a.maxSpinAbs, Math.abs(a.spin));
      if (a.rewinding && Math.abs(a.spin) < 0.25) { a.rewound = true; a.spin = 0; }
    } else if (a.spinning && !diag) {
      a.spinning = false;
      const d = a.rewinding ? -a.spinDir : a.spinDir;
      const target = (d > 0 ? Math.ceil(a.spin / Math.PI - 0.08) : Math.floor(a.spin / Math.PI + 0.08)) * Math.PI;
      a.spinTarget = target;
    }
    if (!a.spinning && a.spinTarget !== undefined) {
      // con los trucos de trucos.js, al soltar se abre y frena: si no se suelta a tiempo, no da para llegar derecho
      if (TRUCO.on) a.vs = Math.max(1.7, (a.vs || 7) - 28 * dt);
      const st = (TRUCO.on ? Math.abs(a.spinTarget - a.spin) < 0.4 ? Math.max(a.vs, 5) : a.vs : 7 * fast) * dt; a.spin = Math.abs(a.spinTarget - a.spin) < st ? a.spinTarget : a.spin + Math.sign(a.spinTarget - a.spin) * st;
    }
    // ---- invert con R a los lados (o en diagonal = mobe). Hacia donde vas o al contrario elige el flip.
    //      Armado (aro azul): tip flip, punta sobre cola. Mantener = doble (con Banger) o triple (con Double Up)
    const rollIn = !a.whirly && !a.raleyOn && !a.sbend && Math.abs(rx) > 0.45 && (Math.abs(rx) >= Math.abs(ry) || diag);
    if (rollIn) {
      if (!a.flipName && !a.flipDone) {
        const toward = Math.sign(rx) === travelScreenSign();
        if (R.armed) { a.flipKind = 'tip'; a.flipName = toward ? 'Front Flip' : 'Back Flip'; a.flipAxis = 'z'; a.flipDir = toward ? -1 : 1; R.armed = false; }
        else {
          a.flipKind = 'roll';
          a.flipName = a.toe ? (toward ? 'Front Roll' : 'Backroll') : (toward ? 'Tantrum' : 'Backroll');
          a.flipAxis = a.flipName === 'Tantrum' ? 'z' : 'x'; a.flipDir = a.flipName === 'Front Roll' ? -1 : 1;
        }
        if (diag && !a.spinDir) a.spinDir = Math.sign(ry);
        a.flipTurns = 1;
      }
      if (diag && !a.autoSpin) { a.spinning = true; a.spin += a.spinDir * 5.2 * fast * dt; }
    }
    // la vuelta, una vez empezada, se acaba sola y seguida (soltar el dedo no la para ni la echa atrás).
    // Seguir pulsando al pasar 3/4 de vuelta añade otra (doble con Banger, triple con Double Up)
    // Con los trucos de trucos.js, no: se gira mientras se mantiene y hay que soltar a tiempo (el aro del círculo se pone verde)
    if (TRUCO.on && a.flipName && a.flipTurns && !a.sbend && !a.whirly) {
      const o = a.eje ||= TRUCO.eje(), mas = rollIn && Math.abs(o.a) < a.maxFlips * TAU + 0.3;   // más vueltas de las que tocan, no: te pasas
      if (TRUCO.gira(o, mas ? a.flipDir : 0, dt, TAU, 8.6 * fast, !!a.grab)) a.flipDone = true;
      a.flip = o.a; a.flipping = o.v !== 0; if (a.flipping) a.flipDone = false; a.verde = o.dentro && TRUCO.verde(o, TAU);
    } else if (a.flipName && a.flipTurns && !a.flipDone && !a.sbend && !a.whirly) {
      a.flipping = true;
      if (rollIn && a.flipTurns < a.maxFlips && Math.abs(a.flip) > (a.flipTurns - 0.25) * TAU) a.flipTurns++;
      const ph = (Math.abs(a.flip) % TAU) / TAU;                    // arranca, acelera a media vuelta y frena para caer
      a.flip += a.flipDir * 7.6 * fast * (0.75 + 0.5 * Math.sin(Math.PI * ph)) * dt;
      if (Math.abs(a.flip) >= a.flipTurns * TAU) { a.flip = a.flipDir * a.flipTurns * TAU; a.flipping = false; a.flipDone = true; }
    }
    if (a.whirly) { a.flip = Math.min(TAU, a.flip + 6.5 * dt); if (a.flip >= TAU) a.flipping = false; if (ry < -0.4) { a.spin += 5 * fast * dt; } }
    // ---- grabs con L (y tweak: deslizar a otra dirección sin levantar el dedo). Teclado: Mayús+G y flechas
        let g = IN.kb.KeyG ? grabFor(S.L.x, S.L.y, a.toe !== R.sw) : null;   // en el móvil el grab es solo con el botón GRAB (el círculo izquierdo es para dirigir)
    // solo si se pulsa YA en el aire (el dedo que estaba agachando para saltar no cuenta)
    const freshPress = IN.R.on ? IN.R.t0 > a.t0 : (IN.kb.Space && (IN.spaceT0 || 0) > a.t0);
    R.railNear = railBelow();
    if (R.railNear && S.R.hold && freshPress && R.vy < 2.5) R.pendingRail = R.railNear;
    const centerHold = S.R.hold && freshPress && Math.abs(S.R.x) < 0.01 && Math.abs(S.R.y) < 0.01 && !NET.pushTarget && !R.railNear;
    if (!g && centerHold) {
      if (!a.btnGrab) a.btnGrab = BTN_GRABS[Math.floor(rnd(0, BTN_GRABS.length))];
      g = a.btnGrab;
    }
    if (IN.kb.KeyG && IN.kb.ShiftLeft || IN.kb.KeyG && IN.kb.ShiftRight) {
      const sq = IN.seq.join(',');
      if (/ArrowUp,ArrowRight/.test(sq)) g = 'japan'; else if (/ArrowDown,ArrowLeft/.test(sq)) g = 'method'; else if (/ArrowDown,ArrowRight/.test(sq)) g = 'fashion';
    }
    if (IN.kbOther) a.other = true;
    if (S.L.tap) a.other = !a.other;
    if (g) {
      if (!a.grabFirst) a.grabFirst = g;
      else if (g !== a.grab && a.grab && !a.tweak && GRAB_NAME[a.grabFirst] && !['japan', 'method', 'fashion'].includes(g)) {
        a.tweakT += dt;
        if (a.tweakT > 0.2) a.tweak = (S.L.y > 0.5 && ['indy', 'stale'].includes(a.grabFirst)) ? 'Tuck Knee' : 'Poke';
      }
      if (['japan', 'method', 'fashion'].includes(g)) a.grabFirst = g;
      a.grab = a.grab || g; a.grabT += dt;
      if (centerHold && a.grabT > 0.55 && !a.tweak && ['indy', 'mute', 'melon', 'stale'].includes(g)) a.tweak = rnd() < 0.5 ? 'Tweak' : 'Poke';   // aguantándolo: lo estira
      if (!a.grabs.includes(g)) a.grabs.push(g);
    } else { a.grab = null; }
    R.crouch = lerp(R.crouch, a.grab ? 1 : a.raley > 0.2 ? 0 : (a.flipping || a.flipName && a.flip % TAU) ? (a.flipKind === 'roll' && a.flipAxis === 'x' ? 0.28 : 0.75) : 0.28 + 0.36 * clamp(a.t / 0.38, 0, 1), clamp(dt * 8, 0, 1));   // sale de la estela estirado («stand tall») y recoge las rodillas arriba   // en el roll, estirado (como en Pocket Shredders); en el tantrum, algo recogido
    // aro de aterrizaje del stick R: se llena con la rotación y se pone verde cuando la tabla está alineada
    const spinErr = Math.abs(a.spin - Math.round(a.spin / Math.PI) * Math.PI), flipErr = Math.abs(a.flip - Math.round(a.flip / TAU) * TAU);
    const prog = Math.max((Math.abs(a.spin) % Math.PI) / Math.PI, (Math.abs(a.flip) % TAU) / TAU);
    const ok = spinErr < 0.26 && flipErr < 0.3 && a.raley < 0.35;
    setLandRing(a.spin || a.flip || a.raley ? (ok ? 1 : prog) : 0, ok || !!(a.flipping && a.verde));
    if (R.y <= sH && R.vy < 0) land();
  } else if (R.state === 'rail') {
    updateRail(dt, S);
  } else if (R.state === 'fallen') {
    R.y = lerp(R.y, sH - 0.35, clamp(dt * 3, 0, 1));
  }
  R.prevU = u;
  if (R.spaceFlick > 0) R.spaceFlick -= dt;

  // --- orientación de la tabla
  const vh = tmp.b.copy(R.vel).setY(0);
  R.yawAnim *= Math.max(0, 1 - dt * 7);
  if (vh.lengthSq() > 0.5 && R.state !== 'air' && R.state !== 'fallen') R.yaw = Math.atan2(-vh.z, vh.x) + (R.sw ? Math.PI : 0);
  riderRoot.position.set(R.pos.x, R.y, R.pos.z);
  if (R.state === 'air') {
    const a = R.air;
    tmp.q.setFromAxisAngle(UP, a.spin);
    if (a.flipKind === 'roll' && a.flip) {
      // rolls como en Pocket Shredders: la vuelta es alrededor de la línea de la cuerda (hacia la barca), no de la tabla
      const q0r = tmp.q0r || (tmp.q0r = new T.Quaternion()), ax = tmp.axr || (tmp.axr = V3()), loc = tmp.locr || (tmp.locr = V3());
      q0r.copy(a.baseQ).multiply(tmp.q);
      if (!a.rollAx) {   // el eje y el sentido se fijan al empezar: si se recalculan a cada momento, a media vuelta salta y gira raro
        a.rollAx = V3(towW.x - R.pos.x, 0, towW.z - R.pos.z).normalize();
        if (a.flipAxis === 'z') a.rollAx.set(a.rollAx.z, 0, -a.rollAx.x);   // tantrum: de lado a la cuerda
        ax.copy(a.rollAx);
        loc.set(a.flipAxis === 'x' ? 1 : 0, 0, a.flipAxis === 'x' ? 0 : 1).applyQuaternion(q0r);
        a.rollSg = Math.sign(loc.dot(ax)) || 1;
        if (a.flipAxis === 'x') {   // la cabeza cae hacia los dedos en el front roll y hacia los talones en el backroll
          loc.set(0, 0, 1).applyQuaternion(q0r);
          a.rollSg = (Math.sign(loc.x * -ax.z + loc.z * ax.x) || 1) * (a.flipName === 'Front Roll' ? 1 : -1) * Math.sign(a.flipDir || 1);
        }
      }
      ax.copy(a.rollAx);
      tmp.q2.setFromAxisAngle(ax, a.flip * a.rollSg);
      riderRoot.quaternion.copy(tmp.q2).multiply(q0r);
    } else {
      tmp.q2.setFromAxisAngle(a.flipAxis === 'x' ? V3(1, 0, 0) : V3(0, 0, 1), a.flip);
      riderRoot.quaternion.copy(a.baseQ).multiply(tmp.q).multiply(tmp.q2);
    }
    if (a.raley > 0) {   // raley: el cuerpo estirado a lo largo de la cuerda, la cabeza hacia la barca y las piernas y la tabla atrás, por encima de la cabeza
      if (!a.raleyAx) a.raleyAx = V3().crossVectors(UP, V3(towW.x - R.pos.x, 0, towW.z - R.pos.z).normalize());   // gira en el plano de la cuerda
      tmp.q2.setFromAxisAngle(a.raleyAx, 1.92 * ss(a.raley)); riderRoot.quaternion.premultiply(tmp.q2);
    }
    // los flips giran alrededor de la cintura (el centro de gravedad), no de la tabla: la tabla pasa por encima de la cabeza
    if (a.flip || a.raley) {
      const pv = tmp.pv || (tmp.pv = V3()), q0 = tmp.q0 || (tmp.q0 = new T.Quaternion());
      q0.copy(a.baseQ).multiply(tmp.q);                               // sin el flip
      pv.set(0, 0.82, 0).applyQuaternion(q0); riderRoot.position.add(pv);
      pv.set(0, 0.82, 0).applyQuaternion(riderRoot.quaternion); riderRoot.position.sub(pv);
    }
    // grab con estilo: la tabla tirada hacia un lado (como en las fotos) y más cuanto más se aguanta
    const ST = { indy: [0.35, -0.45], mute: [0.3, 0.45], melon: [-0.4, 0.42], stale: [-0.35, -0.45], nose: [0.1, 0.6], tail: [0.1, -0.6], method: [-0.75, 0.55], japan: [0.6, 0.5], fashion: [-0.4, -0.5] }[a.grab] || [0, 0];   // [de canto, punta arriba/abajo]: con la punta inclinada una pierna sale estirada y la otra recogida
    const kk = a.grab ? (a.tweak ? 1.35 : 1) : 0;
    a.styX = lerp(a.styX || 0, ST[0] * kk, clamp(dt * 7, 0, 1)); a.styZ = lerp(a.styZ || 0, ST[1] * kk, clamp(dt * 7, 0, 1));
    const LIFT = { indy: 0.18, mute: 0.18, melon: 0.16, stale: 0.16, nose: 0.12, tail: 0.12, method: 0.22, japan: 0.2, fashion: 0.16 }[a.grab] || 0;
    a.styL = lerp(a.styL || 0, LIFT * kk, clamp(dt * 7, 0, 1));
    BOARD_TW.on = Math.abs(a.styX) + Math.abs(a.styZ) + a.styL > 0.003;
    BOARD_TW.q.setFromEuler(new T.Euler(a.styX * 1.25 * (R.sw ? -1 : 1), 0, a.styZ)); BOARD_TW.off.set(0, a.styL, 0);
  } else if (R.state === 'rail') {
    riderRoot.rotation.set(0, R.yaw + Math.PI / 2, 0); riderRoot.rotateX(R.rail ? R.rail.bal * 0.25 : 0);
  } else if (R.state === 'fallen') {
    riderRoot.rotation.set(0, R.yaw, 0); riderRoot.rotateX(-1.25); riderRoot.rotateY(R.fallT * R.fallSpin * Math.max(0, 1 - R.fallT));
  } else {
    chestWorld(tmp.c);
    const dT = trailDir(tmp.n), outX = -dT.z * Math.sign(R.theta), outZ = dT.x * Math.sign(R.theta);
    const outChest = outX * tmp.c.x + outZ * tmp.c.z;                         // +1 si el exterior está hacia los dedos
    const hold = outChest * clamp(Math.abs(R.theta) / 0.7, 0, 1) * 0.85;      // cuanto más fuera, más clavado el canto
    // velocidad con la que cruza hacia el lado del pecho (dedos, +) o de la espalda (talones, −): clava ese canto,
    // se echa contra la cuerda y levanta agua. (La tabla apunta siempre hacia donde va, así que hay que medirla
    // respecto al eje de la estela y no respecto a la tabla.)
    const latV = (R.vel.x * -dT.z + R.vel.z * dT.x) * (-dT.z * tmp.c.x + dT.x * tmp.c.z);
    const lt = clamp(latV / 8 + hold, -1, 1);
    // la tabla va siempre algo de canto (de talones cuando va recto) y se clava mucho más al cortar
    R.edge = lerp(R.edge, lt * 0.64 - 0.09 * (1 - Math.min(1, Math.abs(lt) * 3)), clamp(dt * 4, 0, 1));
    // de talones se cuelga de la cuerda sentado hacia atrás; de dedos va más erguido, con el pecho alto y la cadera adelantada
    R.lean = lerp(R.lean, lt * (lt > 0 ? 0.6 : 0.9), clamp(dt * 4, 0, 1));
    // cambio de canto: al pasar de un canto al otro el cuerpo se levanta un instante por encima de la tabla
    if (R.leanSg !== undefined && Math.sign(lt) !== R.leanSg && Math.abs(latV) > 2.5) DYN.absVel -= 0.9;
    R.leanSg = Math.sign(lt);
    surfaceNormal(R.pos.x, R.pos.z, t, tmp.n);
    R.grindYaw = lerp(R.grindYaw || 0, R.grind ? R.grind.dir * 1.1 : 0, clamp(dt * 9, 0, 1));   // grind: la tabla cruzada sobre la cresta
    tmp.q.setFromAxisAngle(UP, R.yaw + R.yawAnim + R.grindYaw);
    tmp.q2.setFromUnitVectors(UP, tmp.n);
    riderRoot.quaternion.copy(tmp.q2).multiply(tmp.q);
    riderRoot.rotateX(R.edge);
    // manual: gira sobre la cola (la punta sube y la cola se queda en el agua)
    //         (la de delante según hacia dónde va: en switch es la cola de la tabla). Más abajo el círculo, más sube
    const mDeep = R.manualT ? clamp((-S.L.y - 0.6) / 0.35, 0, 1) : 0;
    R.manual = lerp(R.manual || 0, R.manualT && R.state === 'ride' ? 0.8 + 0.2 * mDeep : 0, clamp(dt * 8, 0, 1));
    R.manualOne = lerp(R.manualOne || 0, R.manualT && R.state === 'ride' && -S.L.y > 0.9 ? 1 : 0, clamp(dt * 6, 0, 1));   // a fondo: de una mano
    if (R.manual > 0.005) { const m = R.manual * 0.62; riderRoot.rotateZ(m * (R.sw ? -1 : 1)); riderRoot.position.y += Math.sin(m) * 0.6; }
    const sp = Math.abs(latV) + (R.grind ? 6 : 0), n = Math.min(R.grind ? 9 : 7, Math.floor(sp * 0.9 * dt * 60 * 0.25 + rnd()));
    for (let i = 0; i < n; i++) {
      tmp.a.set(rnd(-0.6, 0.6), 0.02, -Math.sign(latV) * 0.2).applyQuaternion(riderRoot.quaternion).add(riderRoot.position);
      emit(tmp.a.x, tmp.a.y, tmp.a.z, -tmp.c.x * latV * 0.35 + rnd(-0.6, 0.6), rnd(0.8, 1.8) + sp * 0.12, -tmp.c.z * latV * 0.35 + rnd(-0.6, 0.6), rnd(0.05, 0.13), rnd(0.4, 0.8));
    }
    // el abanico de agua que levanta el canto: más alto y más ancho cuanto más fuerte corta
    R.shAcc = (R.shAcc || 0) + clamp((sp - 1.2) * 5.5, 0, 40) * dt;
    while (R.shAcc >= 1) {
      R.shAcc -= 1;
      tmp.a.set(rnd(-0.55, 0.45), 0.05, -Math.sign(latV) * 0.22).applyQuaternion(riderRoot.quaternion).add(riderRoot.position);
      emitSheet(tmp.a.x, tmp.a.y, tmp.a.z, -tmp.c.x * latV * 0.5 + R.vel.x * 0.3 + rnd(-0.5, 0.5), 1.7 + sp * 0.45 + rnd(0, 0.9), -tmp.c.z * latV * 0.5 + R.vel.z * 0.3 + rnd(-0.5, 0.5), rnd(0.22, 0.4) + sp * 0.05, rnd(0.45, 0.8));
    }
  }
  // --- movimiento vivo: las piernas absorben la ola como un muelle, la cuerda tira al carvear
  DYN.t += dt;
  const vs = (sH - DYN.prevSH) / Math.max(dt, 1e-4); DYN.prevSH = sH;
  if (R.state === 'ride') DYN.absVel += clamp((vs - DYN.prevVs) * 0.05, -0.6, 0.6);
  DYN.prevVs = vs;
  DYN.absVel += (-55 * DYN.absorb - 9 * DYN.absVel) * dt; DYN.absorb = clamp(DYN.absorb + DYN.absVel * dt, -0.25, 0.45);
  DYN.tension = lerp(DYN.tension, R.state === 'ride' ? clamp(Math.abs(R.omega) * ROPE / 6, 0, 1) : 0, clamp(dt * 3, 0, 1));
  DYN.air = lerp(DYN.air, R.state === 'air' ? 1 : 0, clamp(dt * 8, 0, 1));
  DYN.spin = lerp(DYN.spin, R.state === 'air' && R.air && (R.air.spinning || R.air.flipping || R.air.autoSpin) ? 1 : 0, clamp(dt * 6, 0, 1));
  DYN.pullIn = lerp(DYN.pullIn || 0, 0, clamp(dt * 2.5, 0, 1));
  if (R.state === 'air' && R.air && !R.air.grab && R.vy < 0 && R.y - sH < 0.7) R.crouch = lerp(R.crouch, 0.3, clamp(dt * 10, 0, 1));   // estira las piernas antes de caer
  // --- postura y cuerpo
  const a = R.air;
  const gp = a && a.grab ? ({ japan: 'mute', method: 'melon', fashion: 'stale' }[a.grab] || a.grab) : null;
  riderRoot.updateMatrixWorld(true);
  DYN.ropeL = (tmp.ropeL || (tmp.ropeL = V3())).copy(towW).sub(riderRoot.localToWorld(tmp.wc = (tmp.wc || V3()).set(0, 0.82, 0))).normalize()
    .applyQuaternion((tmp.qInv2 || (tmp.qInv2 = new T.Quaternion())).copy(riderRoot.quaternion).invert());
  DYN.bAngRel = null;
  if (a) {
    const ba = Math.atan2(-DYN.ropeL.z, DYN.ropeL.x * (R.sw ? -1 : 1));
    if (a.bAng0 === undefined) a.bAng0 = ba;
    let d = ba - a.bAng0; d -= TAU * Math.round(d / TAU); DYN.bAngRel = d + 0.3;
  }
  DYN.raley = a ? a.raley : 0; DYN.manual = R.state === 'ride' ? (R.manual || 0) : 0; DYN.manualOne = DYN.manual > 0.1 ? (R.manualOne || 0) : 0;
  computePose(R.crouch, R.state === 'air' ? 0 : R.lean, gp, gp ? 1 : 0, R.state !== 'fallen', a ? a.raley : 0, R.sw ? -1 : 1);
  DYN.holdNow = DYN.hold;
  // las cañas de las botas siguen a las espinillas (del tobillo hacia la rodilla)
  for (const bt of BOARDS[boardIdx].userData.boots || []) {
    const d = (tmp.btd || (tmp.btd = V3())).subVectors(bt.front ? J.kF : J.kB, bt.front ? J.fF : J.fB).normalize();
    if (BOARD_TW.on) d.applyQuaternion((tmp.btq || (tmp.btq = new T.Quaternion())).copy(BOARD_TW.q).invert());
    d.applyAxisAngle(UP, -bt.ry); bt.pivot.quaternion.setFromUnitVectors(UP, d);
  }
  DYN.ropeL = null; DYN.raley = 0; DYN.manual = 0; DYN.manualOne = 0;   // (los demás riders se colocan sin esto)
  (R.headL || (R.headL = V3())).copy(J.hd);   // la cabeza (para la cámara en primera persona)
  poseBody(J);
  boardGroup.quaternion.copy(BOARD_TW.on ? BOARD_TW.q : tmp.qI || (tmp.qI = new T.Quaternion())); boardGroup.position.copy(BOARD_TW.on ? BOARD_TW.off : V3());
  BOARD_TW.on = false;   // (los demás riders se colocan sin esto)
  // --- cuerda: del punto de remolque de la torre a la maneta (que está en las manos de verdad)
  riderRoot.updateMatrixWorld(true);
  const hw = tmp.a;
  if (!handWorld(hw)) hw.copy(J.handle).applyMatrix4(riderRoot.matrixWorld);
  if (R.state === 'fallen') { const k = Math.min(1, R.fallT / 1.5); hw.lerpVectors(hw, V3().lerpVectors(towW, hw, 0.6).setY(0.1), k); }
  setRod(rope, 0.009, towW, hw);
  handleMesh.position.copy(hw);
  handleMesh.quaternion.setFromUnitVectors(UP, tmp.b.subVectors(towW, hw).normalize().cross(V3(0, 1, 0)).normalize());
  $('stance').textContent = `${R.sw ? 'SW' : 'REG'} · ${R.edge < 0 ? 'HS' : 'TS'}`;
  updateRollers(dt);
}
const CAM = { mode: 0, pos: V3(0, 5, 0), look: V3(), names: ['DETRÁS', 'BAJA', 'DESDE LA BARCA', 'LATERAL', 'TODOS', 'CERCA', 'PRIMERA PERSONA'] };
function nextCam() { if (on.mode === 'pilot') { PILOT.cam ^= 1; msg(PILOT.cam ? 'CÁMARA: MIRANDO ATRÁS' : 'CÁMARA: PROA', 1.2); return; } setCam((CAM.mode + 1) % CAM.names.length); msg('CÁMARA: ' + CAM.names[CAM.mode], 1.2); }
function setCam(i) { CAM.mode = i;  }
function updateCamera(dt) {
  // la cámara sigue al rider (no al punto de giro de los flips: si no, se mueve rara al dar la vuelta)
  const R = RIDER, rp = (tmp.camRP || (tmp.camRP = V3())).set(R.pos.x, R.y, R.pos.z);
  const toBoat = tmp.a.set(towW.x - rp.x, 0, towW.z - rp.z).normalize();
  const side = tmp.b.set(-toBoat.z, 0, toBoat.x);
  const want = tmp.c, look = tmp.n;
  // como en Pocket Shredders: detrás y algo ladeada hacia el pecho del rider, para verle los brazos y la maneta
  chestWorld(tmp.p2 = tmp.p2 || V3());
  if (R.state !== 'air' || !CAM.chest) CAM.chest = (CAM.chest || V3()).lerp(tmp.p2, clamp(dt * 1.5, 0, 1));   // en el aire no: al dar la vuelta el pecho gira y la cámara se iría de lado
  const portrait = camera.aspect < 1, far = portrait ? 1.35 : 1;
  // primera persona: la cabeza del rider se encoge a nada (si no, al girar se le vería la cara desde dentro)
  if (SENEN && SENEN.b && SENEN.b.Head) SENEN.b.Head.scale.setScalar(CAM.mode === 6 && GAME.running ? 0.001 : 1);
  if (CAM.mode !== 6) CAM.mode6Off = true;
  // primera persona: gran angular, como una cámara en el casco
  const fov = CAM.mode === 6 && GAME.running ? (portrait ? 106 : 100) : portrait ? 74 : 58; if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  // se mira a un punto delante del rider en la línea hacia la barca: el rider queda en el centro de la pantalla
  if (CAM.mode === 0) { want.copy(rp).addScaledVector(toBoat, -7.2 * far).add(V3(0, 3.2 * far, 0)).addScaledVector(CAM.chest, portrait ? 1.2 : 2.8); look.copy(rp).addScaledVector(toBoat, 5).setY(1.1); }
  else if (CAM.mode === 1) { want.copy(rp).addScaledVector(toBoat, -4.6 * far).add(V3(0, 1.4 * far, 0)).addScaledVector(side, portrait ? 0.5 : 1.2); look.copy(rp).addScaledVector(toBoat, 4).setY(1.0); }
  else if (CAM.mode === 2) { want.copy(towW).add(V3(0, 0.4, 0)).addScaledVector(toBoat, 0.6); look.copy(rp).setY(rp.y + 0.9); }
  else if (CAM.mode === 5) {   // CERCA: justo detrás y un poco por encima del hombro
    want.copy(rp).addScaledVector(toBoat, portrait ? -3.7 : -3.0).add(V3(0, portrait ? 2.0 : 1.75, 0)).addScaledVector(CAM.chest, portrait ? 0.55 : 0.95);
    look.copy(rp).addScaledVector(toBoat, 5).setY(rp.y + (portrait ? 1.25 : 1.05));
  }
  else if (CAM.mode === 6) {   // PRIMERA PERSONA: desde los ojos del rider, mirando a la barca (el horizonte no da vueltas en los flips)
    riderRoot.updateMatrixWorld(true);
    const eye = riderRoot.localToWorld(tmp.eye = (tmp.eye || V3()).copy(R.headL || V3(0, 1.6, 0)).add(V3(0, 0.06, 0)));
    // en los ojos: la cabeza gira hacia la barca, pero como una de verdad (como mucho unos 100° respecto al pecho, con los ojos);
    // en un giro, con la espalda a la barca, mira por encima del hombro y no hacia atrás (si no se vería su espalda)
    const ch = chestWorld(tmp.chE = tmp.chE || V3()), aC = Math.atan2(ch.z, ch.x);
    let dA = Math.atan2(toBoat.z, toBoat.x) - aC; dA -= TAU * Math.round(dA / TAU); dA = clamp(dA, -1.8, 1.8);
    let fa = aC + dA; if (CAM.faceA === undefined || CAM.mode6Off) CAM.faceA = fa;
    let dd = fa - CAM.faceA; dd -= TAU * Math.round(dd / TAU); CAM.faceA += dd * clamp(dt * 7, 0, 1); CAM.mode6Off = false;
    const face = (tmp.face = tmp.face || V3()).set(Math.cos(CAM.faceA), 0, Math.sin(CAM.faceA));
    eye.addScaledVector(face, 0.12).y += 0.05;
    const lat = R.vel.x * side.x + R.vel.z * side.z;
    // mirando hacia abajo (unos 42°): arriba la barca y la estela, abajo los brazos con la maneta, las piernas y la tabla
    look.copy(eye).addScaledVector(face, 6).addScaledVector(side, clamp(lat * 0.2, -2, 2)).setY(eye.y - 5.6);
    CAM.off = null; CAM.lookOff = null; CAM.pos.copy(eye);
    CAM.look1 = (CAM.look1 || look.clone()).lerp(look, clamp(dt * 8, 0, 1)); CAM.look.copy(CAM.look1);
    camera.position.copy(CAM.pos); camera.lookAt(CAM.look); return;
  }
  else if (CAM.mode === 4) {   // TODOS: alta, detrás del rider con la cuerda más larga, para ver a toda la sala y la barca
    const back = Math.max(ROPE, ...Object.values(NET.peers).filter(P => P.st && P.st.p).map(P => ROPES[P.st.ln] || ROPE));
    const bh = tmp.p2b = (tmp.p2b || V3()).set(boatVel.x, 0, boatVel.z).normalize();
    want.copy(boat.position).addScaledVector(bh, -(back + 13 * far)).setY(8.5 * far);
    look.copy(boat.position).addScaledVector(bh, -back * 0.5).setY(0.5);
    CAM.off = null; CAM.lookOff = null; CAM.pos.lerp(want, clamp(dt * 3, 0, 1)); CAM.look.lerp(look, clamp(dt * 4, 0, 1));
    camera.position.copy(CAM.pos); camera.lookAt(CAM.look); return;
  }
  else { want.copy(rp).addScaledVector(side, -9 * far).addScaledVector(toBoat, 2).add(V3(0, 2.0, 0)); look.copy(rp).setY(rp.y + 0.9); }
  if (R.state === 'air' && CAM.mode !== 2) { want.y += R.y * (CAM.mode === 5 ? 0.2 : 0.45); look.y += R.y * (CAM.mode === 5 ? 0.3 : 0.6); }
  // se suaviza la posición RELATIVA al rider: así va siempre centrado aunque cruce rápido de un lado a otro
  const k = clamp(dt * (CAM.mode === 2 ? 10 : CAM.mode === 5 ? 5 : 3.5), 0, 1);
  CAM.off = (CAM.off || want.clone().sub(rp)).lerp(want.sub(rp), k);
  CAM.lookOff = (CAM.lookOff || look.clone().sub(rp)).lerp(look.sub(rp), clamp(dt * 6, 0, 1));
  CAM.pos.copy(rp).add(CAM.off); CAM.look.copy(rp).add(CAM.lookOff);
  camera.position.copy(CAM.pos); camera.lookAt(CAM.look);
}
let SENEN = null;   // el humano del rider elegido
function handWorld(out) {
  if (!SENEN || !SENEN.knuckL) return false;
  const a = RIDER.air, g = a && a.grab;
  const pl = SENEN.knuckL.getWorldPosition(tmp.n), pr = SENEN.knuckR.getWorldPosition(tmp.c);
  const hh = DYN.holdNow || (RIDER.state === 'ride' ? holdingHand() : null);
  if (g && RIDER.state === 'air') { const gg = { japan: 'mute', method: 'melon', fashion: 'stale' }[g] || g, gh = (GRAB_POS[gg] || [0, 'B'])[1], rope = gh === 'F' ? 'B' : 'F'; out.copy((rope === 'F') === !!SENEN.LF ? pl : pr); }   // la otra mano lleva la cuerda
  else if (hh) out.copy((hh === 'F') === !!SENEN.LF ? pl : pr);           // con una mano: la de la maneta
  else out.addVectors(pl, pr).multiplyScalar(0.5);
  return true;
}
const DRIVER = { h: null, at: V3(-0.53, 0, -0.33), steer: 0, J: {} };
for (const k of ['hB', 'hF', 'kB', 'kF', 'fB', 'fF', 'ch', 'hd', 'sB', 'sF', 'eB', 'eF', 'aB', 'aF', 'fw', 'toeB', 'toeF']) DRIVER.J[k] = V3();
function poseDriver(turn, t) {
  if (!DRIVER.h) return;
  const j = DRIVER.J, st = DRIVER.steer = lerp(DRIVER.steer, clamp(turn * 25, -1.2, 1.2), 0.05);
  j.hF.set(0.1, 0.72, 0.0); j.hB.set(-0.1, 0.72, 0.0);                 // sentado sobre el cojín
  j.kF.set(0.13, 0.66, 0.4); j.kB.set(-0.13, 0.66, 0.4);
  j.fF.set(0.14, 0.24, 0.46); j.fB.set(-0.14, 0.24, 0.46); j.toeF.set(0.15, 0.2, 0.62); j.toeB.set(-0.15, 0.2, 0.62);
  j.ch.set(0, 1.18, 0.07 + Math.sin(t * 1.7) * 0.01); j.fw.set(-st * 0.12, 0, 1).normalize();
  j.sF.set(0.19, 1.2, 0.07); j.sB.set(-0.19, 1.2, 0.07); j.hd.set(-st * 0.03, 1.45, 0.1);
  const wc = V3(-0.02, 0.8, 0.47), r = 0.15;                             // centro del volante respecto al asiento
  j.aF.set(wc.x + Math.cos(0.45 + st) * r, wc.y + Math.sin(0.45 + st) * r * 0.55, wc.z - Math.sin(0.45 + st) * r * 0.3);
  j.aB.set(wc.x - Math.cos(0.45 - st) * r, wc.y + Math.sin(0.45 - st) * r * 0.55, wc.z - Math.sin(0.45 - st) * r * 0.3);
  j.eF.set(0.27, 0.92, 0.27); j.eB.set(-0.27, 0.92, 0.27);
  boat.updateMatrixWorld(true);
  poseHuman(DRIVER.h, j);
}

  // =====================================================================================
  //  LA BARCA: siempre va libre. La lleva el jugador (timón y gas) o, cuando hace wake, el patrón, que sigue el circuito
  //  y esquiva lo que tenga delante. La estela y la cuerda salen del rumbo que ha hecho de verdad (un punto por metro)
  // =====================================================================================
  const V_WAKE = 10.3, VMAX = 12.8, HN = MAR.n, DK = MAR.dock[1];
  const HOME = { x: DK[0] + HN[0] * 10.5 + HN[1] * 2.62, z: DK[1] + HN[1] * 10.5 - HN[0] * 2.62, h: Math.atan2(HN[0], HN[1]) };
  const TRK = { pts: [], acc: 0, x: HOME.x, z: HOME.z, h: HOME.h, v: 0, steer: 0 }, PILOT = { cam: 0, vT: 0, look: 0 };
  function trackBack(dist, out) {   // dónde estaba la barca «dist» metros atrás
    const Q = TRK.pts; let ax, az, bx, bz, t;
    if (dist <= TRK.acc || Q.length < 2) { ax = TRK.x; az = TRK.z; bx = Q[0].x; bz = Q[0].z; t = TRK.acc > 1e-4 ? clamp(dist / TRK.acc, 0, 1) : 0; }
    else { const f = dist - TRK.acc, i = Math.min(Math.floor(f), Q.length - 2); ax = Q[i].x; az = Q[i].z; bx = Q[i + 1].x; bz = Q[i + 1].z; t = clamp(f - i, 0, 1); }
    out.x = lerp(ax, bx, t); out.z = lerp(az, bz, t); const l = Math.hypot(ax - bx, az - bz);
    if (l > 1e-3) { out.hx = (ax - bx) / l; out.hz = (az - bz) / l; } else { out.hx = Math.sin(TRK.h); out.hz = Math.cos(TRK.h); } return out;
  }
  function trackSet(x, z, h, v) {   // la pone en un sitio, con la estela recta por detrás
    Object.assign(TRK, { x, z, h, v, steer: 0, acc: 0, pts: [] }); for (let k = 1; k <= 140; k++) TRK.pts.push({ x: x - Math.sin(h) * k, z: z - Math.cos(h) * k });
  }
  trackSet(HOME.x, HOME.z, HOME.h, 0);
  const inPort = () => marAt(TRK.x, TRK.z) > 0 || TRK.x > -745 && TRK.x < -450 && TRK.z > -262 && TRK.z < -40;
  function shut(x, z) {   // ¿ahí no cabe la barca?
    const m = marAt(x, z); if (m) return m !== 1; if (groundC(x, z) !== G_.SEA || groundH(x, z) > -0.55) return true;
    if (MODG.visible) for (const o of MODULES) if (Math.abs(x - o.x) < o.L / 2 + 0.6 && Math.abs(z - o.z) < (o.W || 1.2) / 2 + 0.5) return true;
    return !!solidAt(x, z, 'sup');
  }
  const HULL = [[0, 2.9], [0.8, 1.7], [-0.8, 1.7], [1.05, 0], [-1.05, 0], [0.95, -2.5], [-0.95, -2.5]];
  const hits = (x, z, h) => { const s = Math.sin(h), c = Math.cos(h); for (const [a, b] of HULL) if (shut(x + c * a + s * b, z - s * a + c * b)) return [c * a + s * b, -s * a + c * b]; return null; };
  function skipper() {   // el patrón: hacia el circuito y, si hay algo en medio, por donde esté libre
    let bd = 1e9, bi = 0; for (let i = 0; i < PATH.pts.length; i += 5) { const d = (PATH.pts[i][0] - TRK.x) ** 2 + (PATH.pts[i][1] - TRK.z) ** 2; if (d < bd) { bd = d; bi = i; } }
    const q = pathAt(PATH.cum[bi] + 16 + Math.min(50, Math.sqrt(bd) * 0.6), {}), want = Math.atan2(q.x - TRK.x, q.z - TRK.z); let best = 0, bs = 1e9;
    for (const a of [0, 0.25, -0.25, 0.55, -0.55, 0.9, -0.9, 1.4, -1.4, 2, -2]) { let s = Math.abs(a); for (const d of [12, 26, 42, 60]) if (shut(TRK.x + Math.sin(want + a) * d, TRK.z + Math.cos(want + a) * d)) { s += 40 / d; break; } if (s < bs) { bs = s; best = a; } }
    PILOT.vT = V_WAKE; return clamp(angDiff(TRK.h, want + best) * 2.6, -1, 1);
  }
  // la lleva otro de la sala: va donde él diga, avanzando con su velocidad entre mensaje y mensaje
  function remStep(dt) {
    const q = SALA[on.helm] && SALA[on.helm].st.tw; if (!q) return; const age = Math.min(0.5, (performance.now() - SALA[on.helm].seen) / 1000), px = TRK.x, pz = TRK.z;
    if (Math.hypot(q[1] - px, q[2] - pz) > 30) trackSet(q[1], q[2], q[3], q[4]);
    TRK.steer = lerp(TRK.steer, q[5], clamp(dt * 6, 0, 1)); TRK.v = lerp(TRK.v, q[4], clamp(dt * 5, 0, 1)); const v = TRK.v, rate = v / lerp(7, 26, clamp(Math.abs(v) / 9, 0, 1)), k = clamp(dt * 2.2, 0, 1);
    const h = TRK.h + TRK.steer * rate * dt + angDiff(TRK.h, q[3]) * clamp(dt * 3, 0, 1), x = lerp(TRK.x + Math.sin(h) * v * dt, q[1] + Math.sin(q[3]) * q[4] * age, k), z = lerp(TRK.z + Math.cos(h) * v * dt, q[2] + Math.cos(q[3]) * q[4] * age, k);
    if (v < -0.05) trackSet(x, z, h, v); else { TRK.x = x; TRK.z = z; TRK.h = h; TRK.acc += Math.hypot(x - px, z - pz); while (TRK.acc >= 1) { TRK.acc -= 1; TRK.pts.unshift({ x: x - Math.sin(h) * TRK.acc, z: z - Math.cos(h) * TRK.acc }); if (TRK.pts.length > 140) TRK.pts.pop(); } }
    PILOT.vT = v; Object.assign(boatPose, { x: TRK.x, z: TRK.z, hx: Math.sin(TRK.h), hz: Math.cos(TRK.h) }); BOAT.speed = v; BOAT.turn = Math.abs(v) > 0.5 ? clamp(Math.sin(12 * TRK.steer * rate / Math.max(3, Math.abs(v))), -0.3, 0.3) * clamp(v / 9, 0, 1) : 0;
  }
  // ---- LOS DE SIEMPRE: cuando nadie la lleva sale con su gente, da una vuelta haciendo wake y vuelve al amarre. Va con la hora (barcos.js)
  //      on.bot: 1, en su ruta · 2, la lleva alguien y ellos van sentados · 0, sin ellos
  const RB = (() => {
    const f = (d, l) => BOTB.pto(HOME, d, l), vp = (x, z) => BOTB.puerto(x, z) ? 2.4 : 6.5, P = []; for (let s = 45; s <= PATH.len + 45; s += 14) { const q = pathAt(s, {}); P.push([q.x, q.z]); }
    return BOTB.ruta([{ p: [f(0), f(9), f(19), [-582, -125], [-583, -158], ...BOTB.FUERA, [-335, -222], [-318, -250], [-315, -295], [-300, -323], P[0]], v: vp }, { stop: 9, k: 'sube' }, { p: P, v: V_WAKE, a: 0.9, k: 'wake' }, { stop: 8, k: 'baja' },
      { p: [P[P.length - 1], [-264, -326], [-240, -305], [-239, -272], [-264, -245], [-315, -227], ...BOTB.DENTRO, [-585, -160], [-583, -128], [-581.5, -106], f(17)], v: vp }, { p: [f(17), f(8), f(0)], d: -1, v: 1.3, a: 0.25 }]);
  })(), RO = { x: HOME.x, z: HOME.z, h: HOME.h, v: 0, moor: true, tt: 0 }, R2 = {};
  const toca = o => BOTB.ahora(RB, 3, 330, o), enCasa = () => Math.hypot(TRK.x - HOME.x, TRK.z - HOME.z) < 1.5;
  CRUCE.pon('wake', 1.3, 3.6, toca, () => on.bot === 1 ? null : TRK);
  function botStep(dt) {
    const o = CRUCE.aplica('wake', toca(RO)), px = TRK.x, pz = TRK.z, d = Math.hypot(o.x - px, o.z - pz); if (d > 30 || o.v < -0.05 || o.moor && d > 0.01) trackSet(o.x, o.z, o.h, o.v);
    else { TRK.x = o.x; TRK.z = o.z; TRK.h = o.h; TRK.acc += d; while (TRK.acc >= 1) { TRK.acc -= 1; TRK.pts.unshift({ x: o.x - Math.sin(o.h) * TRK.acc, z: o.z - Math.cos(o.h) * TRK.acc }); if (TRK.pts.length > 140) TRK.pts.pop(); } }
    TRK.v = o.v; TRK.steer = lerp(TRK.steer, o.steer, clamp(dt * 3, 0, 1)); PILOT.vT = o.v; Object.assign(boatPose, { x: o.x, z: o.z, hx: Math.sin(o.h), hz: Math.cos(o.h) }); BOAT.speed = o.v; BOAT.turn = Math.abs(o.v) > 0.5 ? clamp(o.steer * 0.6, -0.3, 0.3) * clamp(o.v / 9, 0, 1) : 0;
    if (on.v && on.mode === 'pass') PILOT.look = PILOT.look || 0;
  }
  const BV = { key: '', tw: null, bodyG: { visible: true } }, bq = { q: new T.Quaternion(), r: new T.Quaternion(), X: V3(1, 0, 0) };
  const enAgua = () => on.bot === 1 && !on.helm && RO.tt > RB.M.sube[0] + 3 && RO.tt < RB.M.baja[1] - 3;   // el que hace wake, en el agua
  function botWake(dt, t, near) {   // cruza la estela de lado a lado y salta en la cresta
    if (!near || !enAgua()) { if (BV.tw) drop(BV); return; } const n = BOTB.nom(1); if (BV.key !== n) { drop(BV); BV.key = n; }
    const tau = RO.tt - RB.M.wake[0], k = smooth(3.5, 9, TRK.v), T_ = 8.6, ph = Math.max(0, tau - 7) / T_ * TAU, A = 0.41 * k, th = A * Math.sin(ph), lp = 23 * A * Math.cos(ph) * TAU / T_ * (tau > 7 ? 1 : 0), L = lerp(6, 23, ease(clamp((RO.tt - RB.M.sube[0] - 3) / 9, 0, 1)) * (1 - 0.7 * ease((RO.tt - RB.M.baja[0]) / 5))), d = trailDir(tmp.a).clone(), px = -d.z, pz = d.x;
    const x = towW.x + L * (Math.cos(th) * d.x + Math.sin(th) * px), z = towW.z + L * (Math.cos(th) * d.z + Math.sin(th) * pz), vx = -d.x * Math.max(1, TRK.v) + px * lp, vz = -d.z * Math.max(1, TRK.v) + pz * lp, i = Math.floor((ph + Math.PI / 2) / Math.PI), q = (ph + Math.PI / 2) % Math.PI - Math.PI / 2, W_ = 0.56, air = k > 0.95 && i > 0 && i % 3 !== 2 && Math.abs(q) < W_, u = air ? (q + W_) / (2 * W_) : 0, h = air ? 1.75 * (1 - (q / W_) ** 2) : 0, giro = air && i % 3 === 1 ? TAU * ease((u - 0.12) / 0.7) * (i % 2 ? 1 : -1) : 0, hund = 1 - smooth(1.2, 6, TRK.v);
    const lean = air ? 0 : clamp(-lp / 9, -1, 1) * 0.62 * k, y = surfaceH(x, z, t) + h - 0.72 * hund, p = bq.q.setFromAxisAngle(UP, Math.atan2(-vz, vx) + giro).multiply(bq.r.setFromAxisAngle(bq.X, lean * 0.64));
    peer(BV, { tw: [2, TRK.x, TRK.z, TRK.h, TRK.v, TRK.steer, x, y, z, p.x, p.y, p.z, p.w, lerp(air ? 0.35 : 0.28 + 0.2 * Math.abs(lean), 1, hund), lean, 1, 2, 0, air && i % 3 === 0 && u > 0.2 && u < 0.8 ? 'indy' : ''] }, dt, t); if (BV.tw) { BV.tw.rp.set(x, y, z); BV.tw.r.position.copy(BV.tw.rp); }
    if (!air && Math.abs(lp) > 4 && Math.random() < dt * 34) emitSheet(x, y + 0.06, z, px * lp * 0.35 + rnd(-0.4, 0.4), 1.6 + Math.abs(lp) * 0.3, pz * lp * 0.35 + rnd(-0.4, 0.4), rnd(0.25, 0.5), rnd(0.45, 0.8));
  }
  function vuelve(dt, d) {   // nadie la usa: cuando toca estar amarrada, o cuando no hay nadie que la vea, sigue su ruta
    const p = toca(R2); if (enCasa() && p.moor) { on.bot = 1; trackSet(HOME.x, HOME.z, HOME.h, 0); return; } const ve = (x, z) => Math.hypot(OR.x - x, OR.z - z) < 260 || Object.values(SALA).some(P => vivo(P) && Math.hypot(P.st.x - x, P.st.z - z) < 260);
    if ((on.t = (on.t || 0) + dt) > 45 && !ve(TRK.x, TRK.z) && !Object.values(SALA).some(P => vivo(P) && P.st.tb && P.st.tb[2] && !on.last) && (p.moor || !ve(p.x, p.z))) { on.bot = 1; on.n++; trackSet(p.x, p.z, p.h, 0); }
  }
  function boatStep(dt) {
    if (on.helm) { remStep(dt); return; } if (on.bot === 1) { botStep(dt); return; }
    let st = 0, gy = 0;
    if (on.v && on.mode === 'pilot' && GAME.running) {
      const k = IN.kb, sx = clamp(IN.L.x + (k.ArrowRight || k.KeyD ? 1 : 0) - (k.ArrowLeft || k.KeyA ? 1 : 0), -1, 1); gy = clamp((window.__MAN ? 0 : IN.R.y) + (k.ArrowUp || k.KeyW ? 1 : 0) - (k.ArrowDown || k.KeyS ? 1 : 0), -1, 1);
      const pl = window.__MAN ? __MAN.palanca(PILOT.vT, VMAX, -2.4, gy) : null;   // la palanca (mandos.js)
      if (pl !== null) PILOT.vT = pl; else if (TRK.v < 0.4 && gy < -0.3) PILOT.vT = -2.4; else if (PILOT.vT < 0) PILOT.vT = gy < -0.3 ? -2.4 : 0; else PILOT.vT = clamp(PILOT.vT + gy * (PILOT.vT < 6 ? 5 : 2.6) * dt, 0, VMAX);   // el gas se queda donde lo dejas
      st = -sx; PILOT.look = lerp(PILOT.look, IN.R.x, clamp(dt * 4, 0, 1));
      if (Math.hypot(TRK.x, TRK.z) > 5200 || TRK.z < -4000) st = clamp(angDiff(TRK.h, Math.atan2(-TRK.x, -400 - TRK.z)) * 2, -1, 1);
    } else if (on.v && on.mode === 'wake') st = skipper(); else PILOT.vT = 0;
    TRK.steer = lerp(TRK.steer, st, clamp(dt * 3.5, 0, 1)); TRK.v = lerp(TRK.v, PILOT.vT, clamp(dt * ((gy < -0.3 || PILOT.vT < TRK.v - 0.5) && TRK.v > 0 ? 1.1 : 0.8), 0, 1)); if (Math.abs(TRK.v) < 0.03 && !PILOT.vT) TRK.v = 0;
    const v = TRK.v, rate = v / lerp(7, 26, clamp(Math.abs(v) / 9, 0, 1));   // planeando gira en 26 m, como siempre; despacio, en mucho menos
    const h = TRK.h + TRK.steer * rate * dt, x = TRK.x + Math.sin(h) * v * dt, z = TRK.z + Math.cos(h) * v * dt, c = v || TRK.steer ? hits(x, z, h) : null;
    if (c) {   // un golpe: rebota un poco y se aparta
      const l = Math.hypot(c[0], c[1]) || 1, k = Math.abs(v), nx = TRK.x - c[0] / l * 0.12, nz = TRK.z - c[1] / l * 0.12; if (!hits(nx, nz, TRK.h)) { TRK.x = nx; TRK.z = nz; }
      if (k > 1.2) { sfxThump(80, clamp(k / 8, 0.15, 0.6), 0.25); sfxBurst(0.3, 700, 200, clamp(k / 14, 0.08, 0.4)); if (k > 4) say('¡GOLPE!', '', 1); } TRK.v = -v * 0.25; PILOT.vT = 0;
    } else {
      TRK.x = x; TRK.z = z; TRK.h = h;
      if (v < -0.05) trackSet(x, z, h, v); else { TRK.acc += v * dt; while (TRK.acc >= 1) { TRK.acc -= 1; TRK.pts.unshift({ x: TRK.x - Math.sin(h) * TRK.acc, z: TRK.z - Math.cos(h) * TRK.acc }); if (TRK.pts.length > 140) TRK.pts.pop(); } }
    }
    Object.assign(boatPose, { x: TRK.x, z: TRK.z, hx: Math.sin(TRK.h), hz: Math.cos(TRK.h) }); BOAT.speed = TRK.v; BOAT.turn = Math.abs(v) > 0.5 ? clamp(Math.sin(12 * TRK.steer * rate / Math.max(3, Math.abs(v))), -0.3, 0.3) * clamp(v / 9, 0, 1) : 0;
  }
  function boatShow(dt, t) {
    const v = Math.max(0, TRK.v), pl = smooth(3, 8.5, v), y = wavesH(TRK.x, TRK.z, t) * lerp(0.9, 0.6, pl);
    boat.position.set(TRK.x, y + 0.02, TRK.z); BOAT.trim = lerp(BOAT.trim || 0, 0.065 * pl + clamp((PILOT.vT - TRK.v) * 0.012, -0.03, 0.05), clamp(dt * 3, 0, 1));
    boat.rotation.set(-BOAT.trim + Math.sin(t * 1.7) * 0.008, TRK.h, -(BOAT.turn || 0) * 0.9 + Math.sin(t * 1.3) * 0.01, 'YXZ'); boat.updateMatrixWorld(true);
    towW.copy(BOAT.towLocal).applyMatrix4(boat.matrixWorld); boatVel.set(boatPose.hx, 0, boatPose.hz).multiplyScalar(TRK.v);
    WAKE.k = smooth(3.5, 9.3, v); U.uAmp.value = WAKE.amp * WAKE.k; const m = trackBack(50, tmp.p); U.uWk.value.set(m.x, m.z, 118, WAKE.k);
    for (let k = 0; k < NPATH; k++) { const q = trackBack(BOAT.transom + k * PSTEP, tmp.p); PATHJS[k * 3] = q.x; PATHJS[k * 3 + 1] = q.z; PATHJS[k * 3 + 2] = k * PSTEP; U.uPath.value[k].set(q.x, q.z, k * PSTEP); }
    if (v < 1 || dt <= 0) return;
    const f = clamp(v / 9, 0, 1);   // la espuma de la hélice y del pantoque
    for (let i = 0; i < 3; i++) if (Math.random() < f * dt * 60) { tmp.a.set(rnd(-0.3, 0.3), 0.05, -BOAT.transom - 0.2).applyMatrix4(boat.matrixWorld); emit(tmp.a.x, 0.05, tmp.a.z, rnd(-0.8, 0.8) - boatPose.hx * 2 * f, rnd(0.4, 1.4) * f, rnd(-0.8, 0.8) - boatPose.hz * 2 * f, rnd(0.2, 0.45), rnd(0.5, 1)); }
    if (pl > 0.1) {
      for (const sx of [-1, 1]) { tmp.a.set(sx, 0.05, rnd(-0.5, 0.8)).applyMatrix4(boat.matrixWorld); tmp.b.set(sx * 2.2 * pl, 0, 0).applyQuaternion(boat.quaternion); if (Math.random() < pl * dt * 60) emit(tmp.a.x, 0.1, tmp.a.z, tmp.b.x + rnd(-0.4, 0.4), rnd(0.6, 1.3) * pl, tmp.b.z + rnd(-0.4, 0.4), rnd(0.15, 0.3), rnd(0.4, 0.7)); if (Math.random() < pl * dt * 26) emitSheet(tmp.a.x, 0.1, tmp.a.z, tmp.b.x * 1.3 + boatVel.x * 0.45, rnd(1.0, 1.9) * pl, tmp.b.z * 1.3 + boatVel.z * 0.45, rnd(0.3, 0.5), rnd(0.4, 0.7)); }
      if (Math.random() < pl * dt * 34) { tmp.a.set(rnd(-0.25, 0.25), 0.1, -BOAT.transom - 0.5).applyMatrix4(boat.matrixWorld); emitSheet(tmp.a.x, 0.15, tmp.a.z, boatVel.x * 0.35 + rnd(-0.5, 0.5), rnd(1.6, 2.8) * pl, boatVel.z * 0.35 + rnd(-0.5, 0.5), rnd(0.4, 0.7), rnd(0.5, 0.85)); }
    }
  }
  // el motor: sube con las vueltas
  let ENG = null;
  function engine() {
    const C = OSFX.ctx; if (!C) return;
    if (!ENG) { if (!on.v) return; const g = C.createGain(), f = C.createBiquadFilter(); g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 300; f.connect(g); g.connect(OSFX.master); ENG = { g, f, o: [[46, 'sawtooth', 0.6], [92, 'square', 0.25], [138, 'sawtooth', 0.15]].map(([fq, ty, v]) => { const o = C.createOscillator(), q = C.createGain(); o.type = ty; o.frequency.value = fq; q.gain.value = v; o.connect(q); q.connect(f); o.start(); return [o, fq]; }) }; }
    const t = C.currentTime, r = clamp(Math.max(Math.abs(TRK.v), Math.abs(PILOT.vT) * 0.8) / VMAX, 0, 1); ENG.g.gain.setTargetAtTime(on.v && on.mode !== 'menu' ? 0.03 + 0.05 * r : 0, t, 0.25); ENG.f.frequency.setTargetAtTime(220 + 420 * r, t, 0.2); for (const [o, fq] of ENG.o) o.frequency.setTargetAtTime(fq * (0.6 + 0.8 * r), t, 0.15);
  }

  // =====================================================================================
  //  LOS PERSONAJES: copias de los de la playa; uno al volante y otro en la tabla
  // =====================================================================================
  function copyOf(n) {   // una copia sin la postura que tenga puesta ahora
    const src = RIDERS[n]; if (!src) return null; const sc = T.SkeletonUtils.clone(src.sc);
    for (const b in src.b) { const o = sc.getObjectByName(src.b[b].name); if (o) o.quaternion.copy(src.rest[b]); } for (const f of src.fingers) { const o = sc.getObjectByName(f.bone.name); if (o) o.quaternion.copy(f.rest); }
    return setupHuman({ scene: sc });
  }
  const CL = {}, clone = (n, k) => CL[k + n] || (CL[k + n] = copyOf(n));
  const mateOf = me => ['leo', 'kai', 'nico', ...Object.keys(RIDERS)].find(n => n !== me && RIDERS[n]) || me;
  function seat(n) { for (const k in CL) if (k[0] === 'p' && CL[k] && CL[k].root.parent === boat) boat.remove(CL[k].root); DRIVER.h = null; if (!n) return; const h = clone(n, 'p'); if (h) { h.root.position.copy(DRIVER.at); boat.add(h.root); DRIVER.h = h; } }
  // quién va en la barca: uno al volante y hasta tres sentados (al lado y en el banco de popa)
  const PAS = [V3(0.53, 0, -0.33), V3(-0.42, 0, -1.8), V3(0.42, 0, -1.8)]; let manK = '', manL = [];
  function man(w, L) {
    const key = (w || '') + '|' + L.join(); if (key === manK || !RIDERS.kai) return; manK = key; seat(w); for (const h of manL) boat.remove(h.root); manL = L.slice(0, 3).map((n, i) => { const h = clone(n, 'q' + i); if (h) { h.root.position.copy(PAS[i]); boat.add(h.root); } return h; }).filter(Boolean);
  }
  function poseCrew(t) {
    if (DRIVER.h) poseDriver(TRK.steer * 0.045 * clamp(1.4 - Math.abs(TRK.v) / 20, 0.6, 1.4), t); if (!manL.length) return; const h = DRIVER.h, st = DRIVER.steer, j = DRIVER.J;
    for (const m of manL) { DRIVER.h = m; DRIVER.steer = 0; poseDriver(0, t); j.aF.set(0.15, 0.78, 0.33); j.aB.set(-0.15, 0.78, 0.33); j.eF.set(0.28, 0.93, 0.14); j.eB.set(-0.28, 0.93, 0.14); poseHuman(m, j); } DRIVER.h = h; DRIVER.steer = st;
  }
  function dressRider() { body.clear(); const h = clone(RIDER_NAME, 'r'); if (!h) return; body.add(h.root); SENEN = h; poseBody = j => poseHuman(h, j); }
  for (const o of [riderRoot, rope, handleMesh]) o.visible = false; boat.visible = false; trailMesh.visible = false;
  try { const b = +localStorage.getItem('kite-wkboard') || 0; if (BOARDS[b]) setBoard(b); } catch (e) {}
  let loaded = false;
  async function load() {
    if (loaded) return; loaded = true; const [a, b] = await Promise.all(['barca.glb?v=1', 'equipo.glb?v=1'].map(u => new Promise(r => loader.load(u, r, undefined, () => r(null)))));
    if (b) equipBoards(b); if (!a) { setTimeout(() => { loaded = false; }, 8000); return; }
    BOAT.model = a.scene; boat.add(a.scene); a.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; const m = o.material, n = m.name || ''; if (/^casco|gelcoat/.test(n)) { m.roughness = 0.2; m.envMapIntensity = 1.1; } else if (n === 'cristal') { m.roughness = 0.03; m.opacity = Math.min(m.opacity, 0.5); m.transparent = true; } } });
    const tp = a.scene.getObjectByName('remolque') || a.scene.getObjectByName('bola_remolque'); if (tp) { boat.updateMatrixWorld(true); BOAT.towLocal.copy(boat.worldToLocal(tp.getWorldPosition(V3()))); }
    BOAT.ready = true;
  }

  // =====================================================================================
  //  SUBIR, ELEGIR, CAMBIAR Y BAJAR
  // =====================================================================================
  const btn = document.createElement('button'); btn.id = 'bWake'; btn.hidden = true; btn.textContent = 'SUBIR A LA BARCA DE WAKE'; document.getElementById('hud').appendChild(btn);
  { const st = document.createElement('style'); st.textContent = '#bWake { position: absolute; left: 50%; transform: translateX(-50%); bottom: calc(112px + env(safe-area-inset-bottom)); padding: 14px 20px; border-radius: 30px; border: 2.5px solid #fff; background: rgba(255,90,78,.92); color: #fff; font: 900 15px/1 system-ui, sans-serif; letter-spacing: .04em; pointer-events: auto; touch-action: none; } #bWake[hidden] { display: none; } @media (max-width: 520px) and (orientation: portrait) { #bWake { bottom: calc(330px + env(safe-area-inset-bottom)); } }'; document.head.appendChild(st); }
  const menu = document.createElement('div'); menu.id = 'wkMenu'; menu.hidden = true; document.body.appendChild(menu);
  const HELP = [['Dirección', 'Círculo izquierdo, a los lados', '← →'], ['Saltar', 'Mantén el centro del círculo derecho (se agacha) y suelta: en la cresta salta la estela; en plano, un ollie', 'Espacio'], ['Manual', 'Círculo izquierdo hacia abajo: la punta levantada. Cuanto más aguantes, más puntos', '↓'], ['Cambiar de pie', 'Círculo izquierdo hacia arriba, o toca REG/SW', 'V'],
    ['Spin', 'En el aire, mantén SPIN arriba o abajo y suelta un poco antes de caer recto', 'W S'], ['Roll y flip', 'En el aire, mantén ROLL a un lado o al otro y suelta cuando el aro se ponga verde. En diagonal, mobe. Con Banger, doble', 'A D'], ['Grab', 'En el aire el botón se pone verde: mantenlo y agarra la tabla (Indy, Mute, Melon, Stalefish, Nose, Tail, Method o Japan)', 'Espacio'], ['Raley', 'En el aire, el botón azul RALEY: mantenlo y suéltalo antes de caer', 'R'], ['Whirly y tip flip', 'Al saltar, suelta el círculo derecho arrastrado: abajo raley, arriba (de talones) whirly, de lado tip flip', ''],
    ['Wake grind', 'Sube la cara de la estela y, antes de pasar la cresta, vuelve: resbala por el labio', ''], ['Rampa', 'Pasa por encima de una de las 2 rampas y sales volando', ''], ['Barandilla', 'Ollie antes de llegar y, encima, el botón naranja GRIND. Equilibrio con el círculo izquierdo', ''], ['Mano envuelta', 'Un círculo con el derecho en el agua: el primer 360 sale solo', ''], ['Aterrizar', 'Suelta los dos círculos antes de caer; aro verde, aterrizaje limpio', ''], ['Banger y 2UP', 'Los trucos llenan el Banger (más salto). Con él encendido se carga el 2UP: llegan rodillos y en su cresta sale el Double Up', '']];
  const BNAMES = ['Negra', 'Azul', 'Roja', 'Blanca'];
  function panel(k) {
    menu.hidden = !k; root.style.visibility = k ? 'hidden' : ''; for (const s of ['L', 'R']) stickTouchEnd(s); IN.L.relEv = IN.R.relEv = null; touches.clear(); if (!k) return;
    menu.innerHTML = k === 'help' ? `<div class="panel wide"><div class="ptitle">Trucos y controles</div><div class="ctl"><span class="h">Truco</span><span class="h">Cómo se hace</span><span class="h">Teclado</span>${HELP.map(q => `<b>${q[0]}</b><span>${q[1]}</span><span>${q[2] ? '<kbd>' + q[2] + '</kbd>' : ''}</span>`).join('')}<b>Llevar la barca</b><span>Izquierda, el timón. Derecha, el gas: arriba acelera, abajo frena y va atrás</span><span><kbd>Flechas</kbd></span></div><button class="btn" data-a="ok">Seguir</button></div>`
      : `<div class="panel wide"><div class="ptitle">La barca de wake${on.helm ? ' · con ' + quien() : ''}</div><div class="row">${on.helm && !pilotada() ? '' : '<button class="btn" data-a="wake">Hacer wake</button>'}${pilotada() ? '' : `<button class="btn" data-a="pilot">${on.helm ? 'Llevar la barca' : 'Conducir la barca'}</button>`}${on.helm || on.bot === 1 ? '<button class="btn" data-a="pass">Ir sentado</button>' : ''}</div><div class="psub">Tabla de wake</div><div class="cards four">${BNAMES.map((n, i) => `<button class="opt card${i === boardIdx ? ' sel' : ''}" data-b="${i}"><canvas width="240" height="75" data-c="${i}"></canvas><b>${n}</b></button>`).join('')}</div><div class="row"><button class="mbtn" data-a="help">Trucos y controles</button><button class="mbtn" data-a="off">Bajar</button></div></div>`;
    menu.querySelectorAll('canvas').forEach(c => { const im = BOARDS[+c.dataset.c].userData.topTex.image; c.getContext('2d').drawImage(im, 0, 0, 240, 75); });
  }
  menu.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a;
    if (b.dataset.b) { setBoard(+b.dataset.b); try { localStorage.setItem('kite-wkboard', b.dataset.b); } catch (q) {} menu.querySelectorAll('.opt').forEach(o => o.classList.toggle('sel', o === b)); return; }
    if (a === 'help') panel('help'); else if (a === 'ok') panel(on.mode === 'menu' ? 'main' : ''); else if (a === 'off') getOff(true); else if (a) mode(a);
  });
  const vivo = P => !!(P && P.st && P.st.p && performance.now() - P.seen < 4500), lleva = () => { const P = on.helm && SALA[on.helm]; return P && P.st && P.st.tw ? P : null; }, pilotada = () => { const P = lleva(); return !!P && P.st.tw[0] === 1; }, quien = () => { const P = lleva(); return esc(P && P.st.n || 'el otro'); };
  const nearBoat = () => { if (on.v || !BOAT.ready) return false; const o = ABO.de('tw'); if (!o) return false; const [x, z] = ABO.pos(o), d = Math.hypot(x - TRK.x, z - TRK.z); return o === 'pie' ? d < 5 && Math.abs(TRK.v) < 2.6 : d < (o === 'ket' ? 13 : 9.5); };   // a pie, solo parada; en el agua o desde otro barco, también en marcha
  function getOn() {
    if (!nearBoat() || GAME.paused) return; ABO.deja(ABO.de('tw')); Object.assign(WK, { near: false, car: false, item: null, ns: null, press: true, look: null, sp: 0, cr: 0 }); setPh('boat'); on.v = true; on.mode = 'menu'; IN.kb = {}; document.body.classList.add('tw'); root.hidden = true;
    TW_OUT.body.visible = false; if (!on.helm && on.bot !== 1) { trackSet(TRK.x, TRK.z, TRK.h, 0); PILOT.vT = 0; } CAM.pos.copy(camera.position); CAM.look.copy(boat.position); sfxThump(120, 0.2, 0.15); panel('main');
  }
  btn.addEventListener('click', getOn);
  const fade = document.createElement('div'); fade.style.cssText = 'position:fixed;inset:0;background:#06141f;opacity:0;pointer-events:none;transition:opacity .35s;z-index:6'; document.body.appendChild(fade);
  const hide = v => { for (const o of [riderRoot, rope, handleMesh, trailMesh]) o.visible = v; }, headOn = () => { if (SENEN && SENEN.b.Head) SENEN.b.Head.scale.setScalar(1); };
  function words(k) {
    for (const [id, w, n] of [['stL', k ? ['', 'DER.', '', 'IZQ.'] : ['180', 'CARVE', 'MANUAL', 'CARVE'], k ? 'TIMÓN' : 'L'], ['stR', k ? ['MÁS GAS', 'MIRAR', 'FRENAR', 'MIRAR'] : ['SPIN', 'ROLL', 'SPIN', 'ROLL'], k ? 'GAS' : 'OLLIE']]) { $(id).querySelectorAll('text').forEach((t, i) => { t.textContent = w[i]; }); $(id).querySelector('.knob').textContent = n; $(id).classList.remove('armed', 'grind', 'grab'); }
    $('stL').querySelector('.knob').style.fontSize = k ? '9px' : '';
  }
  const swapTxt = () => on.mode === 'pilot' ? 'HACER WAKE' : on.mode === 'pass' ? pilotada() ? 'HACER WAKE' : 'LLEVAR LA BARCA' : pilotada() ? 'SENTARME' : 'LLEVAR LA BARCA';
  function mode(m) {
    if (m === 'pilot' && pilotada()) m = 'pass'; if (m === 'wake' && on.helm && inPort()) { TW_OUT.say('PRIMERO, AL MAR<small>que salga del puerto y entonces haces wake</small>', 'info', 2.6); m = 'pass'; }
    if (m === 'pilot' || m === 'wake' && !on.helm) { if (on.bot === 1) { on.bot = enCasa() ? 0 : 2; if (BV.tw) drop(BV); } on.n++; on.last = true; on.helm = null; }
    panel(''); root.hidden = false; root.classList.toggle('pilot', m !== 'wake'); root.classList.toggle('pasa', m === 'pass'); words(m === 'pilot'); $('bRaley').hidden = true; $('bOff').hidden = true; balBar.style.display = 'none'; IN.raleyBtn = false; msg('');
    if (m === 'pass') { on.mode = m; hide(false); headOn(); setLandRing(0, false); PILOT.look = 0; say('VAS SENTADO<small>' + (on.bot === 1 ? RO.moor ? 'ahora salen; ' : 'la llevan ellos; ' : '') + 'arrastra para mirar</small>', '', 2); return; }
    if (m === 'pilot') { on.mode = m; hide(false); headOn(); setLandRing(0, false); PILOT.vT = Math.max(0, TRK.v); PILOT.look = 0; say(inPort() ? 'LLEVAS LA BARCA<small>sal por la bocana al mar</small>' : 'LLEVAS LA BARCA', '', 2.4); return; }
    // a hacer wake: si aún estás en el puerto o pegado a la orilla, sales a mar abierto
    let near = !on.helm && inPort(); for (let a = 0; a < 12 && !near && !on.helm; a++) for (const d of [15, 35, 55]) if (shut(TRK.x + Math.sin(a / 12 * TAU) * d, TRK.z + Math.cos(a / 12 * TAU) * d)) near = true;
    const start = () => {
      if (near) { const q = pathAt(8, {}); trackSet(q.x, q.z, Math.atan2(q.hx, q.hz), 6); } on.mode = 'wake'; MODG.visible = true; dressRider(); hide(true); trail.pts.length = 0;
      Object.assign(RIDER, { score: 0, history: {}, banger: 0, bangerOn: false, twoUp: 0, rollers: null, air: null, rail: null, grind: null, sw: false, manualT: 0, pendingRail: null, wrapped: 0, otherHand: false }); $('score').textContent = '0'; updateMeters();
      Object.assign(boatPose, { x: TRK.x, z: TRK.z, hx: Math.sin(TRK.h), hz: Math.cos(TRK.h) }); boatShow(0, GAME.t); getUp(); riderFromTheta(0.05, RIDER.pos); RIDER.prevPos.copy(RIDER.pos); CAM.off = CAM.lookOff = CAM.chest = null; say('WAKE<small>izquierda: dirección · derecha: mantén y suelta para saltar</small>', '', 3.4);
    };
    if (near) { fade.style.opacity = 1; on.mode = 'menu'; setTimeout(() => { if (on.v) start(); fade.style.opacity = 0; }, 420); } else start();
  }
  function footNear() {   // un sitio para bajar: el pantalán, el muelle o la arena
    for (let r = 1.6; r <= 7.5; r += 0.7) for (let k = 0; k < 24; k++) { const a = k / 24 * TAU, x = TRK.x + Math.cos(a) * r, z = TRK.z + Math.sin(a) * r; if (groundH(x, z) > -0.35 && canWalk(x, z)) return [x, z]; } return null;
  }
  function leave() {   // deja de mandar en la barca
    if (!on.v) return; on.v = false; on.mode = ''; OR.score += RIDER.score; RIDER.score = 0; RIDER.rollers = null; panel(''); root.hidden = true; document.body.classList.remove('tw'); hide(false); headOn(); MODG.visible = false; TW_OUT.body.visible = true; IN.kb = {}; if (!on.helm) PILOT.vT = 0; fade.style.opacity = 0; on.t = 0;
  }
  function toFoot(x, z) { leave(); Object.assign(OR, { x, z, y: groundH(x, z), v: 0, h: Math.atan2(TRK.z - z, TRK.x - x), state: 'walk' }); Object.assign(WK, { press: true, look: null, camT: 9, stuck: 0, cy: OR.h, cp: 0.2 }); setPh('free'); TW_OUT.CAM.off = TW_OUT.CAM.lookOff = null; }
  function getOff(q) { const p = Math.abs(TRK.v) < 2.6 ? footNear() : null; if (!p) { const x = TRK.x + Math.cos(TRK.h) * 2.4, z = TRK.z - Math.sin(TRK.h) * 2.4, h = Math.atan2(-Math.sin(TRK.h), Math.cos(TRK.h)); leave(); if (!NAD.entra(x, z, h)) toFoot(DK[0] + HN[0] * 10.5, DK[1] + HN[1] * 10.5); return; } if (on.helm || otros() || on.bot === 1) TRK.v *= 1; else if (Math.hypot(TRK.x - HOME.x, TRK.z - HOME.z) < 9) trackSet(HOME.x, HOME.z, HOME.h, 0); else trackSet(TRK.x, TRK.z, TRK.h, 0); toFoot(...p); if (!q) TW_OUT.say('EN TIERRA', 'info', 1.2); }
  function toPort() { fade.style.opacity = 1; setTimeout(() => { fade.style.opacity = 0; if (!on.v) return; const s = on.helm || otros() || on.bot === 1; if (!s) trackSet(HOME.x, HOME.z, HOME.h, 0); toFoot(DK[0] + HN[0] * 10.5, DK[1] + HN[1] * 10.5); TW_OUT.say('EL NÁUTICO<small>' + (s ? 'la barca sigue con los demás' : 'la barca, amarrada en su sitio') + '</small>', 'info', 1.8); }, 420); }
  $('bSwap').onclick = () => { if (GAME.paused) return; if (on.mode === 'pilot') mode('wake'); else if (on.mode === 'wake') mode(pilotada() ? 'pass' : 'pilot'); else if (on.mode === 'pass') mode(pilotada() ? 'wake' : 'pilot'); };
  $('bHelp').onclick = () => panel('help'); $('bPort').onclick = toPort; $('bOff').onclick = () => getOff();
  $('stance').addEventListener('click', () => { if (waking()) surface180(); });
  { const b = $('bRaley'), a = e => { e.preventDefault(); IN.raleyBtn = true; b.classList.add('on'); }, z = () => { IN.raleyBtn = false; b.classList.remove('on'); }; b.addEventListener('pointerdown', a); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, z); b.addEventListener('contextmenu', e => e.preventDefault()); }
  function rideBtns() {   // qué pone en el círculo derecho y cuándo sale el RALEY
    const a = RIDER.air, air = RIDER.state === 'air', el = $('stR'), k = el.querySelector('.knob'), w = air ? RIDER.railNear ? 'GRIND' : 'GRAB' : 'OLLIE'; el.classList.toggle('grind', w === 'GRIND'); el.classList.toggle('grab', w === 'GRAB'); if (k.textContent !== w) k.textContent = w;
    const r = !(air && !(a && a.flipName && !a.raleyOn)); if ($('bRaley').hidden !== r) { $('bRaley').hidden = r; if (r) { IN.raleyBtn = false; $('bRaley').classList.remove('on'); } }
  }

  // ---- los dedos y las teclas: mientras vas en la barca, son suyos
  const mine = e => on.v && GAME.running && !BIG.on && !(e.target.closest && e.target.closest('button, input, a, #map, #bigmap, #wkMenu, #menu, #w_stance'));
  addEventListener('pointerdown', e => {
    if (!mine(e)) return; e.stopImmediatePropagation(); if (GAME.paused || !menu.hidden) return; if (waking() && RIDER.state === 'fallen' && RIDER.fallT > 1) getUp();
    const side = e.clientX < innerWidth / 2 ? 'L' : 'R'; for (const [, t] of touches) if (t.side === side) return;
    const b = $('stR').getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2, rad = b.width * 0.47, abs = side === 'R' && on.mode === 'wake' && Math.hypot(e.clientX - cx, e.clientY - cy) < rad * 1.6, t = abs ? { side, x0: cx, y0: cy, rad } : { side, x0: e.clientX, y0: e.clientY, rad: STICK_R };
    touches.set(e.pointerId, t); stickTouchStart(side); if (abs) moveStick(t, e);
  }, true);
  addEventListener('pointermove', e => { const t = touches.get(e.pointerId); if (t) { moveStick(t, e); e.stopImmediatePropagation(); } }, true);
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { const t = touches.get(e.pointerId); if (!t) return; touches.delete(e.pointerId); stickTouchEnd(t.side); }, true);
  addEventListener('keydown', e => {
    if (!on.v) { if (e.code === 'KeyT' && !e.repeat && nearBoat() && !e.target.closest('input')) getOn(); return; } if (!GAME.running || BIG.on || e.target.closest('input') || e.code === 'KeyP' || e.code === 'Escape') return;
    e.stopImmediatePropagation(); if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (e.repeat) return; IN.kb[e.code] = true; if (e.code === 'Space') IN.spaceT0 = performance.now(); if (e.code === 'KeyC') nextCam(); if (on.mode !== 'wake') return;
    if (e.code === 'KeyV') surface180(); if (e.code === 'KeyO') IN.kbOther = true; if (e.code === 'KeyB') IN.kbSBend = true; if (e.code === 'Enter' && RIDER.state === 'fallen') getUp(); if (/^Arrow/.test(e.code) && IN.kb.KeyG) IN.seq.push(e.code);
  }, true);
  addEventListener('keyup', e => { if (IN.kb[e.code]) { IN.kb[e.code] = false; if (e.code === 'KeyG') IN.seq = []; if (e.code === 'KeyO') IN.kbOther = false; } }, true);
  addEventListener('click', e => { if (on.v && e.target.closest && e.target.closest('#bCam')) { e.stopImmediatePropagation(); nextCam(); } }, true);

  // =====================================================================================
  //  CADA FOTOGRAMA
  // =====================================================================================
  function step(dt) {   // en lugar de andar
    if (!menu.hidden && on.mode !== 'menu') return;   // leyendo los trucos: todo espera
    const t = GAME.t; boatStep(dt); boatShow(dt, t);
    if (on.mode === 'wake') { updateRider(dt, t); updateTrail(dt, t); rideBtns(); OR.x = RIDER.pos.x; OR.z = RIDER.pos.z; OR.y = RIDER.y; } else { OR.x = TRK.x; OR.z = TRK.z; OR.y = 0; if (on.mode === 'pilot') { if (window.__MAN) __MAN.x = IN.L.x; else drawSticks({ L: IN.L, R: IN.R }); } else if (on.mode === 'pass') PILOT.look = lerp(PILOT.look, IN.R.x || IN.L.x, clamp(dt * 4, 0, 1)); }
    OR.h = Math.PI / 2 - TRK.h; OR.v = Math.abs(TRK.v);
    if ((step.n = (step.n || 0) + 1) % 6 === 0) { $('speed').textContent = `${(Math.abs(TRK.v) * 3.6).toFixed(0)} KM/H` + (on.mode === 'pass' ? '' : on.mode === 'pilot' ? TRK.v < -0.2 ? ' · ATRÁS' : '' : ' · CUERDA 23 M'); { const b = $('bOff'), v = on.mode === 'pilot' || on.mode === 'pass', w = Math.abs(TRK.v) < 2.6 && footNear() ? 'BAJAR' : 'AL AGUA'; b.hidden = !v; if (b.textContent !== w) b.textContent = w; } if (on.mode !== 'menu') MODG.visible = !inPort(); const w = swapTxt(); if ($('bSwap').textContent !== w) $('bSwap').textContent = w; }
  }
  // ---- una sola barca para toda la sala: manda quien la conduce; si nadie, quien hace wake (con el patrón); si se va, el que quede a bordo
  const otros = () => Object.values(SALA).some(P => vivo(P) && P.st.tw), papel = m => m === 1 ? 2 : m === 2 ? 1 : 0;
  function mando(t) {
    const yo = on.v && on.mode !== 'menu' ? papel({ pilot: 1, wake: 2, pass: 3 }[on.mode]) : -1; let b = null, br = 0, bn = 0;
    for (const id in SALA) { const P = SALA[id]; if (!vivo(P) || !P.st.tw) continue; const r = papel(P.st.tw[0]), n = P.st.tb ? P.st.tb[0] : 0; if (!r || r < br) continue; if (!b || r > br || n > bn || n === bn && id < b) { b = id; br = r; bn = n; } }
    if (b && (yo > br || yo === br && (on.n > bn || on.n === bn && TW_OUT.NET.id < b))) b = null; const was = on.helm; on.helm = b;
    if (b) { on.bot = (SALA[b].st.tb || [])[6] || 0; on.n = Math.max(on.n, bn); on.last = false; if (on.v && on.mode === 'pilot') { mode('pass'); TW_OUT.say('LA LLEVA ' + quien().toUpperCase(), 'info', 2); } }
    else {
      if (was && !on.v) { TRK.v = 0; PILOT.vT = 0; }
      if (was && on.v && on.mode === 'wake') { on.n++; on.last = true; PILOT.vT = V_WAKE; }   // el que conducía se ha ido: sigue el patrón
      if (on.v && on.mode === 'pass' && on.bot !== 1 && !Object.keys(SALA).some(id => vivo(SALA[id]) && SALA[id].st.tw && id < TW_OUT.NET.id)) { const v = TRK.v; mode('pilot'); PILOT.vT = Math.max(0, v); TW_OUT.say('AHORA LA LLEVAS TÚ', 'info', 2.2); }
      if (!on.v) { let q = null; for (const id in SALA) { const P = SALA[id], e = vivo(P) && P.st.tb; if (e && !e[1] && (!q || e[0] > q[0] || e[0] === q[0] && e[2] > q[2])) q = e; } if (q && (q[0] > on.n || q[0] === on.n && q[2] && !on.last)) { if (q[0] > on.n) on.last = false; on.n = q[0]; on.bot = q[6] || 0; if (on.bot !== 1 && Math.hypot(q[3] - TRK.x, q[4] - TRK.z) > 0.25) trackSet(q[3], q[4], q[5], 0); } }
    }
    const L = [], ch = P => RIDERS[P.ch] ? P.ch : 'kai'; let w = null; if (on.helm) { const P = SALA[on.helm]; w = P.st.tw[0] === 1 ? ch(P) : mateOf(ch(P)); } else if (on.v) w = on.mode === 'wake' ? mateOf(RIDER_NAME) : RIDER_NAME;
    if (on.v && (on.mode === 'pass' || on.mode === 'menu' && on.helm)) L.push(RIDER_NAME); for (const id of Object.keys(SALA).sort()) { const P = SALA[id]; if (vivo(P) && P.st.tw && P.st.tw[0] === 3) L.push(ch(P)); }
    if (on.bot === 1 && !on.helm) { w = BOTB.nom(0); if (!enAgua()) L.push(BOTB.nom(1)); } else if (on.bot === 2) { if (!w) w = BOTB.nom(0); else if (on.v && on.mode === 'wake') w = BOTB.nom(0); if (!L.includes(BOTB.nom(1))) L.push(BOTB.nom(1)); if (w !== BOTB.nom(0)) L.push(BOTB.nom(0)); }
    man(w, L);
  }
  const base = () => on.n ? [on.n, on.v && !on.helm ? 1 : 0, on.last ? 1 : 0, Math.round(TRK.x * 100) / 100, Math.round(TRK.z * 100) / 100, Math.round(TRK.h * 1000) / 1000, on.bot] : null;
  function tick(dt, t) {   // siempre: la barca amarrada, el botón de subir y recogerla si se queda lejos
    if (on.v && (WK.ph !== 'boat' || OR.state !== 'walk' || !GAME.running)) { if (WK.ph === 'boat' && OR.state === 'walk') { if (!on.helm && !otros()) trackSet(HOME.x, HOME.z, HOME.h, 0); toFoot(DK[0] + HN[0] * 10.5, DK[1] + HN[1] * 10.5); } else leave(); }
    mando(t); const d = Math.hypot(OR.x - TRK.x, OR.z - TRK.z), v = !!BOAT.ready && d < 1300; if (d < 1500 && !loaded && RIDERS.kai) load(); if (boat.visible !== v) boat.visible = v;
    if (!on.v) { MODG.visible = !!on.helm && !inPort(); if (on.helm || on.bot === 1 || TRK.v || PILOT.vT) boatStep(dt); if (v) { boatShow(dt, t); } else U.uWk.value.w = 0; if (!on.helm && on.bot !== 1) vuelve(dt, d); }
    botWake(dt, t, v && d < 420);
    if (v) poseCrew(t);
    const s = !nearBoat(); if (btn.hidden !== s) btn.hidden = s; updateSheets(dt); engine();
  }
  function cam(dt) {
    if (on.mode === 'wake') { updateCamera(dt); return; }
    const portrait = camera.aspect < 1, fov = portrait ? 74 : 60, want = tmp.c, look = tmp.n; if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    const a = TRK.h + (on.mode === 'menu' ? 2.5 : PILOT.look * -2.2), f = tmp.a.set(Math.sin(a), 0, Math.cos(a));
    if (on.mode === 'menu') { want.copy(boat.position).addScaledVector(f, -8.5).setY(3.6); look.copy(boat.position).setY(portrait ? -0.6 : 0.2); }
    else if (PILOT.cam === 0) { want.copy(boat.position).addScaledVector(f, portrait ? -14 : -10).setY(portrait ? 6.5 : 4.4); look.copy(boat.position).addScaledVector(f, 14).setY(1.2); }
    else { want.copy(boat.position).addScaledVector(f, 1.2).setY(3.5); look.copy(boat.position).addScaledVector(f, -22).setY(0.8); }
    engancha(boat.position.x, boat.position.z, CAM.pos, CAM.look); CAM.pos.lerp(want, amort(dt, 5)); CAM.look.lerp(look, amort(dt, 8)); camera.position.copy(CAM.pos); camera.lookAt(CAM.look);
  }

  // =====================================================================================
  //  LOS DEMÁS DE LA SALA: se ve su barca, quién la lleva y, si hacen wake, al que va detrás
  // =====================================================================================
  const r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000, pw3 = { f: V3(), to: V3(), tw: V3(), hh: V3(), q: new T.Quaternion() };
  function net() {
    if (!on.v) return null; const q = riderRoot.quaternion, p = riderRoot.position, R = RIDER, w = on.mode === 'wake', a = R.air;
    return [w ? 2 : on.mode === 'pilot' ? 1 : 3, r2(TRK.x), r2(TRK.z), r3(TRK.h), r2(TRK.v), r2(TRK.steer), ...(w ? [r2(p.x), r2(p.y), r2(p.z), r3(q.x), r3(q.y), r3(q.z), r3(q.w), r2(R.crouch), r2(R.state === 'air' ? 0 : R.lean), R.sw ? -1 : 1, boardIdx, R.state === 'fallen' ? 1 : 0, a && a.grab || ''] : [])];
  }
  const drop = V => { if (V.tw) { scene.remove(V.tw.b, V.tw.r, V.tw.rope); V.tw = null; V.bodyG.visible = true; } };
  function peer(V, st, dt, t) {   // la barca es la de todos (la mueve mando); aquí, solo el que va detrás con la cuerda
    const q = st.tw; if (!q) { drop(V); return; } if (!BOAT.ready) { load(); return; } if (V.tw && V.tw.m !== q[0]) drop(V); let g = V.tw;
    if (!g) {
      const ch = V.key.split('|')[0], me = RIDERS[ch] ? ch : 'kai'; g = V.tw = { m: q[0], b: new T.Group(), r: new T.Group(), rope: new T.Mesh(CYL, ropeMat), rp: V3(q[6] || 0, q[7] || 0, q[8] || 0) };
      if (q[0] === 2) { g.k = copyOf(me); const ud = BOARDS[q[16] || 0].userData; BOARDS[q[16] || 0].userData = {}; g.r.add(BOARDS[q[16] || 0].clone(true)); BOARDS[q[16] || 0].userData = ud; if (g.k) g.r.add(g.k.root); }
      scene.add(g.r, g.rope); g.r.visible = g.rope.visible = q[0] === 2;
    }
    V.bodyG.visible = false; if (q[0] !== 2) return;
    g.rp.x += Math.sin(q[3]) * q[4] * dt; g.rp.z += Math.cos(q[3]) * q[4] * dt; pw3.to.set(q[6], q[7], q[8]); if (g.rp.distanceTo(pw3.to) > 25) g.rp.copy(pw3.to); else g.rp.lerp(pw3.to, clamp(dt * 5, 0, 1));
    g.r.position.copy(g.rp); g.r.quaternion.slerp(pw3.q.set(q[9], q[10], q[11], q[12]).normalize(), clamp(dt * 9, 0, 1)); g.r.updateMatrixWorld(true);
    const D0 = { ...DYN }, gb = GRAB_POS[q[18]] ? q[18] : null; Object.assign(DYN, { absorb: 0, tension: 0.3, air: 0, spin: 0, raley: 0, ropeL: null, manual: 0, manualOne: 0, bAngRel: null });
    computePose(q[13], q[14], gb, gb ? 1 : 0, !q[17], 0, q[15]); Object.assign(DYN, D0); if (g.k) poseHuman(g.k, J);
    setRod(g.rope, 0.009, pw3.tw.copy(BOAT.towLocal).applyMatrix4(boat.matrixWorld), pw3.hh.copy(J.handle).applyMatrix4(g.r.matrixWorld));
  }
  return { base, on, step, tick, cam, net, peer, drop, mode, getOn, getOff, toPort, load, panel, leave, HOME, TRK, RIDER, IN, PILOT, BOAT, MODULES, CAM: () => CAM, boat, riderRoot, setBoard, inPort, DYN, RB, RO, toca, BV, botWake, shut, pathAt, nearBoat, copyOf, put: (x, z) => { trackSet(x, z, TRK.h, 0); PILOT.vT = 0; } };
})();
window.__TW = TW;
// la ficha (actividades.js)
ACT.boat = { paso: dt => TW.step(dt), musica: () => TW.on.mode === 'wake' ? 'kite' : 'moto', marcador: () => marca('EN LA BARCA DE WAKE') };
