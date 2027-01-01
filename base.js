'use strict';
// =====================================================================================
//  LA BASE EN LA ARENA: aquí empieza el juego, a pie, con todo el material delante: tablas de kite con su cometa,
//  equipos de wing foil, tablas de pádel surf con su remo y, al lado, el jeep. Te acercas a algo y lo coges.
//  Y EL PÁDEL SURF: remar de pie, girar y surfear las olas.
// =====================================================================================
const BASE = { x: BASE_AT.x, z: BASE_AT.z, out: BASE_AT.out, lane: BASE_AT.lane, items: [], kite: null, w: '', mine: null };   // items: lo de todos los puestos
const BASE2 = { ...BASE2_AT, kite: null }, POSTS = [BASE, BASE2, BASE3, BASE4], postNear = () => POSTS.reduce((a, b) => Math.hypot(R.x - b.x, R.z - b.z) < Math.hypot(R.x - a.x, R.z - a.z) ? b : a);

// ---- el remo (a lo largo de Y: empuñadura arriba, pala abajo) y las tablas de pádel surf
const PADDLE = (() => {
  const blade = new T.SphereGeometry(1, 14, 10), g = new T.Group();
  const m = new T.Mesh(mergeParts([[new T.CylinderGeometry(0.014, 0.014, 1.62, 10), 0x1b1d1f, [0, 0.12, 0]], [new T.CapsuleGeometry(0.018, 0.09, 4, 8), 0xe2582a, [0, 0.95, 0], [0, 0, Math.PI / 2]], [blade, 0xf2efe6, [0, -0.83, 0.015], [0.12, 0, 0], [0.1, 0.23, 0.012]], [new T.CylinderGeometry(0.018, 0.018, 0.16, 10), 0xe2582a, [0, -0.6, 0]]]), MAT(0xffffff, 0.45, 0.1, { vertexColors: true }));
  m.castShadow = true; g.add(m); g.visible = false; return g;
})();
const SUPS = { menta: ['Menta', '#e9f3ef', '#35b9a6', '#c99a5e'], coral: ['Coral', '#f7efe2', '#ef6a4c', '#24434f'], sol: ['Sol', '#fbf3d8', '#f2b52c', '#1f5f86'] };
if (!SUPS[GEARS()]) try { localStorage.removeItem('kite-sup'); } catch (e) {}
function GEARS() { try { return localStorage.getItem('kite-sup') || 'menta'; } catch (e) { return 'menta'; } }
function makeSup(id) {
  if (isSurf(id)) return makeSurf(id);
  if (isFoilE(id)) return EFOIL.haz(id);
  const [, base, c1, c2] = SUPS[id] || SUPS.menta, L = 1.6, W = 0.39, sh = new T.Shape();
  sh.moveTo(-L, -0.13); sh.bezierCurveTo(-L + 0.25, -W * 0.85, -0.7, -W, 0, -W); sh.bezierCurveTo(0.75, -W, L - 0.3, -W * 0.72, L, 0); sh.bezierCurveTo(L - 0.3, W * 0.72, 0.75, W, 0, W); sh.bezierCurveTo(-0.7, W, -L + 0.25, W * 0.85, -L, 0.13); sh.closePath();
  const g = new T.Group(), geo = new T.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.03, bevelSegments: 4, curveSegments: 20 }); geo.rotateX(-Math.PI / 2); geo.translate(0, -0.065, 0);
  const p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i); uv.setXY(i, x / 3.3 + 0.5, p.getZ(i) / 0.86 + 0.5); p.setY(i, p.getY(i) + 0.13 * Math.max(0, x / L) ** 3 + 0.03 * Math.max(0, -x / L) ** 3); } geo.computeVertexNormals();
  const tex = canvasTex(1024, 256, (c, w, h) => {
    c.fillStyle = base; c.fillRect(0, 0, w, h); c.fillStyle = c1; c.beginPath(); c.moveTo(w * 0.72, 0); c.quadraticCurveTo(w * 0.8, h / 2, w * 0.72, h); c.lineTo(w, h); c.lineTo(w, 0); c.fill(); c.fillRect(0, 0, w * 0.06, h);
    c.fillStyle = c2; c.beginPath(); c.moveTo(w * 0.69, 0); c.quadraticCurveTo(w * 0.77, h / 2, w * 0.69, h); c.lineTo(w * 0.705, h); c.quadraticCurveTo(w * 0.785, h / 2, w * 0.705, 0); c.fill();
    c.fillStyle = 'rgba(40,48,52,.88)'; c.beginPath(); c.roundRect(w * 0.2, h * 0.14, w * 0.44, h * 0.72, 26); c.fill(); c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 2; for (let k = -10; k < 60; k++) { c.beginPath(); c.moveTo(w * 0.2 + k * 14, h * 0.14); c.lineTo(w * 0.2 + k * 14 + 70, h * 0.86); c.stroke(); }
    c.fillStyle = base; c.font = 'italic 900 44px Arial'; c.fillText('LEVANTE', w * 0.82, h * 0.56);
  });
  const m = new T.Mesh(geo, MAT(0xffffff, 0.35, 0, { map: tex })); m.castShadow = m.receiveShadow = true; g.add(m); box(0.2, 0.2, 0.015, MAT(0x202325, 0.5), -1.2, -0.17, 0, g); return g;
}
let supBoard = makeSup(GEARS());
function setSup(id) { boardGroup.remove(supBoard); supBoard = makeSup(id); boardGroup.add(supBoard); supBoard.visible = GAME.mode === 'sup'; GEAR.sb = id; try { localStorage.setItem('kite-sup', id); } catch (e) {} }
const handObj = () => GAME.mode === 'sup' ? PADDLE : WING.g;   // lo que va en las manos: el ala o el remo

// ---- montar el puesto: cada cosa en su sitio y una banderola por deporte
function flagSign(text, color, x, z) {
  const g = new T.Group(); g.position.set(x, groundH(x, z), z); world.add(g); rod(V3(0, 0, 0), V3(0, 3.5, 0), 0.022, MAT(0xd8dadb, 0.4, 0.5), g);
  const t = canvasTex(128, 512, (c, w, h) => { c.fillStyle = color; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(0, 0, 14, h); c.save(); c.translate(w / 2 + 24, h - 24); c.rotate(-Math.PI / 2); c.fillStyle = '#fff'; c.font = '900 72px Arial'; c.fillText(text, 0, 0, h - 60); c.restore(); });
  const s = new T.Shape(); s.moveTo(0, 0); s.lineTo(0.72, 0.12); s.lineTo(0.72, 2.2); s.quadraticCurveTo(0.6, 2.85, 0, 2.9); s.closePath(); const fg = new T.ShapeGeometry(s, 10), uv = fg.attributes.uv, p = fg.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 0.72, p.getY(i) / 2.9);
  for (const b of [0, Math.PI]) { const f = new T.Mesh(fg, MAT(0xffffff, 0.8, 0, { map: t, side: b ? T.BackSide : T.FrontSide })); f.position.y = 0.55; f.castShadow = true; g.add(f); if (b) { const m = t.clone(); m.wrapS = T.RepeatWrapping; m.repeat.x = -1; m.offset.x = 1; m.needsUpdate = true; f.material.map = m; } }
  g.rotation.y = Math.PI * 0.12; OBST.push([x, z, 0.12]); suelto(g, { x, y: groundH(x, z), z }, { r: 0.25, ma: 6, tu: 1.2, al: 0.06, pie: 1 });
}
function initBase() {
  for (const P of POSTS) {
  const add = (m, id, id2, dx, dz, a, kd) => {
    const x = P.x + dx, z = P.z + dz, g = new T.Group(); scene.add(g); const it = { post: P, m, id, id2, kd, x, z, a, g, wx: x + (m === 'wing' ? 2.4 : 0.75), wz: z + (m === 'wing' ? 0.3 : 0.1) }, G = WK.gear, md = GAME.mode;
    // con las mismas cuentas con las que se deja el material en la arena: así al cogerlo no se mueve nada
    WK.gear = it; GAME.mode = m; const b = m === 'kite' ? makeKiteBoard(id) : m === 'wing' ? makeFoilBoard(1.4, 0.6, 0.1, id) : makeSup(id); b.visible = true; g.add(b); boardTarget('ground', b.position, b.quaternion);
    if (m !== 'kite' && !sinRemo(id)) { const w = m === 'wing' ? makeWingFor(id2) : PADDLE.clone(true); w.visible = true; g.add(w); wingTarget('ground', w.position, w.quaternion); it.wo = w; }
    WK.gear = G; GAME.mode = md; it.bx = x + Math.cos(a) * 0.75; it.bz = z + Math.sin(a) * 0.75; BASE.items.push(it); it.mu = suelto(g, { x: x + 0.2, y: groundH(x, z), z }, { r: 0.8, ma: 9, tu: 99, al: 0, it });
  };
  if (P.surf) {
    P.ids.forEach((id, i) => add('sup', id, '', (i - 2) * 1.9, 0.25 * (i % 2), -1.5 - 0.06 * (i - 2))); flagSign('SURF', '#1d6fa8', P.x - 6, P.z + 1.5);
    const x = (P.ids.length - 2) * 1.9 + 2;   // y al lado, los de pádel con su remo
    ['menta', 'coral', 'sol'].forEach((id, i) => add('sup', id, '', x + 1.8 + 2.4 * i, 0.2 * (i % 2), -1.5 - 0.05 * i)); flagSign('PÁDEL SURF', '#1f8f86', P.x + x, P.z + 1.5); continue;
  }
  add('kite', 'lima', '', -15, 0, -1.2); add('kite', 'roja', '', -12.2, 0.3, -1.35); add('kite', 'blanca', '', -9.4, 0, -1.15);
  // las cometas nuevas: cada una con su tabla, tumbada en la arena y lista para cogerla
  [['picos', 'violeta'], ['aurora', 'noche'], ['marea', 'turquesa'], ['roja', 'naranja'], ['blanca', 'marina'], ['lima', 'negra']].slice(0, FLOJO ? 4 : 6).forEach(([b, k], i) => {
    add('kite', b, '', -19.2 - 2.7 * i, 0.3 * (i % 2), -1.2 - 0.05 * i, k);
  });
  add('wing', 'turquesa', 'roja', -4, 0, -1.4); add('wing', 'blanca', 'verde', 2.2, 0.2, -1.5);
  add('sup', 'menta', '', 9, 0, -1.5); add('sup', 'coral', '', 11.4, 0.2, -1.6); add('sup', 'sol', '', 13.8, 0, -1.45);
  EFOIL.IDS.forEach((id, i) => add('sup', id, '', 17 + 2.4 * i, 0.2 * (i % 2), -1.5 - 0.06 * i));
  flagSign('ELECTROFOIL', '#2b3a4a', P.x + 15.4, P.z + 1.5);
  flagSign('KITE', '#7ea81a', P.x - 17, P.z + 1.5); flagSign('WING FOIL', '#c22f2b', P.x - 6, P.z + 2); flagSign('PÁDEL SURF', '#1f8f86', P.x + 7, P.z + 1.5);
  P.kite = COMETAS.viste(KITE.g.clone(true), ''); KITE.forma(P.kite, 1); P.kite.visible = true; { const g = new T.Group(); g.add(P.kite); scene.add(g); P.km = suelto(g, { x: P.x, y: 0, z: P.z }, { r: 2, ma: 7, tu: 99, al: 0, it: { g: P.kite } }); }
  }
  flagSign('SOCORRISMO', '#c4211f', QUAD_HOME.x + 1.5, QUAD_HOME.z + 2.6); flagSign('JEEP', '#d8602c', JEEP_HOME.x + 2, JEEP_HOME.z + 4);
  for (const M of MOTOS) flagSign('MOTO', '#e0a800', M.home.x - 2.4, M.home.z + 3);
}
// la cometa del puesto, tumbada a sotavento de las tablas (cambia de sitio con el viento)
function layKites() {
  const x = R.x, z = R.z, ya = [...(window.__KTR ? KITERS.sitios() : []), ...POSTS.filter(p => p.ks).map(p => p.ks.p)];
  for (const it of BASE.items) if (it.kd) {
    it.kt ||= COMETAS.nueva(it.kd); R.x = it.x; R.z = it.z; it.ks = kiteSpot(ya); ya.push(it.ks.p); KITE.forma(it.kt, 1); it.kt.quaternion.copy(it.ks.q); it.kt.position.copy(it.ks.p);
  }
  R.x = x; R.z = z;
}
function layKite() { const x = R.x, z = R.z; BASE.w = WIND.lay; for (const P of POSTS) { if (P.surf) continue; { const i1 = BASE.items.filter(i => i.post === P)[1]; R.x = i1.x; R.z = i1.z; P.ks = kiteSpot(); P.kite.position.copy(P.ks.p); P.kite.quaternion.copy(P.ks.q); if (P.km.ob) { TR.MU.pon(P.km); P.km.ob = null; } P.km.o.x = P.ks.p.x; P.km.o.y = groundH(P.ks.p.x, P.ks.p.z); P.km.o.z = P.ks.p.z; } } R.x = x; R.z = z; for (const it of BASE.items) if (it.m === 'wing') { const G = WK.gear; WK.gear = it; const md = GAME.mode; GAME.mode = 'wing'; wingTarget('ground', it.wo.position, it.wo.quaternion); GAME.mode = md; WK.gear = G; } layKites(); }
const itemOf = () => BASE.mine && BASE.mine.m === GAME.mode ? BASE.mine : BASE.items.find(i => i.m === GAME.mode && i.id === (i.m === 'kite' ? GEAR.kb : i.m === 'wing' ? GEAR.fb : GEAR.sb)) || BASE.items[0];
function updateBase() {
  if (BASE.w !== WIND.lay) layKite();
  const mine = WK.none ? null : itemOf(); for (const it of BASE.items) { it.g.visible = it !== mine; if (it.kt) it.kt.visible = it !== mine && Math.abs(camera.position.x - it.x) < 420; } if (sinRemo(GEAR.sb)) PADDLE.visible = false; for (const P of POSTS) if (P.kite) P.kite.visible = !mine || mine.m !== 'kite' || mine.post !== P || !!mine.kd;
}
function nearItem() { let b = null, bd = 2.6; if (Math.abs(R.x - postNear().x) < 40) for (const it of BASE.items) if (it.g.visible) { const d = Math.hypot(R.x - it.x, R.z - it.z); if (d < bd) { bd = d; b = it; } } return PRESTA.cerca(b && { it: b, d: bd }); }

// ---- empezar a pie en la base, sin nada en las manos
function goBase(P = BASE) { R.x = P.x - 1; R.z = P.z + 7; R.h = -Math.PI / 2; R.y = groundH(R.x, R.z); WK.cy = -1.2; WK.cp = 0.2; WK.camT = 9; WK.sp = 0; WK.look = null; }
function beginShore() {
  walkOff(); motoHome(); Object.assign(WK, { mix: 1, sp: 0, cr: 0, carry: 0, right: 0, kg: 1, side: 0, bar: 'hand', gear: null, ks: BASE.ks || null, bd: { to: 'feet' }, wg: { to: 'ride' }, stuck: 0, none: true, item: null, near: false, car: false });
  Object.assign(R, { state: 'walk', v: 0, air: null, vy: 0, toShore: false, leave: 0, gybe: 0, charge: 0, surf: 0, surfOn: false, foilOn: false, foil: 0, wave: 0, yaw: Math.PI / 2 }); trick.rotation.set(0, 0, 0); setPh('free'); goBase(); nude();
}
function nude() { boardGroup.visible = false; showGear(false); }
// coger algo del puesto: lo que tuvieras vuelve a su sitio
function takeItem(it) {
  SALIDA.guarda();   // por si cancela de camino al agua (salida.js)
  if (it.mu) TR.MU.pon(it.mu); if (it.m === 'kite' && !it.kd) TR.MU.pon(it.post.km);   // si lo habían tirado, aparece en su sitio
  BASE.mine = it;
  if (it.m === 'kite') { setBoard('k', it.id); COMETAS.pon(it.kd); } else if (it.m === 'wing') { setBoard('f', it.id); WING.setDesign(it.id2); } else setSup(it.id);
  CAR.load = false; setMode(it.m); boardGroup.visible = true; showGear(true); WK.none = false;
  WK.gear = { x: it.x, z: it.z, a: it.a, wx: it.wx, wz: it.wz, bx: it.bx, bz: it.bz }; WK.bd = { to: 'ground', t: 0, d: 0 }; WK.wg = { to: 'ground', t: 0, d: 0 }; WK.bar = 'ground'; WK.kg = 1; if (it.m === 'kite') { WK.ks = it.ks || it.post.ks; }
  WK.arr = false; updateBase(); beginBack();
}
// si te vas al agua con un botón (olas, mar adentro…) sin haber cogido nada, sales con lo último que usaste
function equip() { if (WK.none) { WK.none = false; boardGroup.visible = true; } }

// =====================================================================================
//  PÁDEL SURF
// =====================================================================================
const supIn = () => { const k = IN.kb; return [clamp(IN.L.x + (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), -1, 1), clamp(IN.L.y + (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0), -1, 1)]; };
function updateSup(dt, S, surf, H) {
  if (foilE()) { EFOIL.paso(dt, surf, H); return; }
  const led = !!(R.toShore || R.leave > 0); let [ix, iy] = GAME.running ? supIn() : [0, 0.5]; const fast = IN.btn.jump || IN.kb.Space || IN.kb.ShiftLeft || IN.kb.KeyT;
  if (led) { R.leave = Math.max(0, (R.leave || 0) - dt); ix = clamp(angDiff(R.h, R.toShore ? R.toShore.a : WK.leaveH) * 2, -1, 1); iy = 1; }
  R.noW = Math.max(0, (R.noW || 0) - dt);
  if (R.wipe > 0) { R.wipe = Math.max(0, R.wipe - dt); R.x += SPOT.dx * 1.6 * dt; R.z += SPOT.dz * 1.6 * dt; R.padK = 0; R.yr = 0; R.surf = 0; R.y = surf; if (!R.wipe) R.noW = 0.5; return; }
  // recién acabada una ola, el botón te pone en la siguiente (hay que soltarlo antes)
  if (R.otra > 0 && !R.sw) {
    R.otra = Math.max(0, R.otra - dt); if (!fast) R.otraL = true; else if (R.otraL && !led && !(R.wipe > 0)) { R.otra = 0; R.otraL = false; toWaves(true); return; }
  } else R.otraL = false;
  if (R.sw) { surfRide(dt, ix, iy, !!fast); if (R.sw || R.wipe > 0) return; }
  const go = Math.abs(iy) > 0.12 || Math.abs(ix) > 0.2, surfing = (R.surf || 0) > 0.5; R.power = clamp(Math.abs(iy) * (fast ? 1 : 0.7), 0.15, 1); R.charge = 0; R.foilOn = false; R.foil = 0;
  if (go && !surfing) { const p0 = R.pad || 0; R.pad = p0 + dt * (fast ? 6.6 : 4.6) * (iy < -0.12 ? -1 : 1); R.padK = lerp(R.padK || 0, 1, clamp(dt * 5, 0, 1)); if (Math.floor(p0 / TAU) !== Math.floor(R.pad / TAU)) { R.padS = Math.abs(ix) > 0.35 ? -Math.sign(ix) : Math.floor(R.pad / TAU) % 4 === 0 ? -(R.padS || 1) : R.padS || 1; sfxBurst(0.3, 1300, 350, 0.07); } }   // remada; para girar, rema por el lado contrario
  else R.padK = lerp(R.padK || 0, 0, clamp(dt * 3, 0, 1));
  const ola = led || surfing ? null : PICO.ayuda(H, iy); PICO.cuenta();   // esperando una ola, la tabla se pone sola (pico.js)
  const push = Math.max(0, Math.sin(R.pad || 0)), rema = iy > 0.12 ? Math.max(fast || led ? 3.3 : 1.2 + 1.2 * iy, PICO.sale(H, fast || led) * iy)
    : iy < -0.12 ? -0.9 : 0, vT = ola ? Math.max(rema, ola[1]) : rema;
  if (!surfing) R.v += (vT - R.v) * dt * (vT ? 0.5 + 1.3 * push : 0.45);
  if (!surfing) { R.yr += ((ola ? ola[0] : ix * 0.95) - R.yr) * clamp(dt * (ola ? 5 : 3), 0, 1); }
  // la ola te coge si vas hacia la playa con algo de velocidad; de lado a lado con la dirección
  const wu = waveUnder(R.x, R.z), can = !!wu && !led && !(R.noW > 0) && waveTo(H) > (surfing ? -0.5 : -0.3) && (R.v > (ola ? 0.5 : 1.1) || surfing); R.surf = lerp(R.surf || 0, can ? 1 : 0, clamp(dt * 2.5, 0, 1));
  if (surfing) { if (!R.surfDir) R.surfDir = waveSide(H) || 1; if (Math.abs(ix) > 0.3) { const c = tmp.d.setFromMatrixColumn(camera.matrixWorld, 0); R.surfDir = waveSide(c) * Math.sign(ix) || R.surfDir; } R.yr = clamp(angDiff(R.h, SPOT.rot + Math.atan2(0.55 - iy * 0.4, R.surfDir * (Math.abs(ix) > 0.1 ? 1 : 0.55))) * 1.8, -1.3, 1.3); }
  if (wu && R.surf > 0.02) { waveRide({ dt, w: wu.w }, 0.9); R.v = lerp(R.v, 6, clamp(dt * R.surf, 0, 1)); }
  R.wave = R.surf; if (R.surf > 0.45 && wu && !R.sw && can) { surfStart(wu); return; }
  if (R.surf > 0.5 && !R.surfOn) { R.surfOn = true; R.surfDir = 0; R.waveT = 0; say('¡OLA COGIDA!<small>izquierda y derecha para ir de lado a lado</small>', 'clean', 1.6); }
  if (R.surf > 0.4) R.waveT = (R.waveT || 0) + dt; else if (R.surf < 0.2 && R.surfOn) { R.surfOn = false; R.surfDir = 0; const pts = Math.round((R.waveT || 0) * 100); if (R.waveT > 1 && GAME.running) { R.score += pts; say((surfB() ? 'OLA SURFEADA' : 'OLA EN PÁDEL') + '<small>' + R.waveT.toFixed(1) + ' S · +' + pts + '</small>', 'clean', 1.6); } }
  R.h += R.yr * dt; R.turn = R.yr; const sf = R.surf > 0.5 ? surfB() ? 0.85 : 0.55 : 1;   // en la tabla de surf se corre más la ola
  const wz = R.surf > 0.5 ? 0.8 * waveTo(H) : 0;   // en la ola, casi todo el avance es de lado
  R.x += ((H.x - wz * SPOT.dx) * R.v * sf + WIND.D.x * WIND.ms * 0.012) * dt; R.z += ((H.z - wz * SPOT.dz) * R.v * sf + WIND.D.z * WIND.ms * 0.012) * dt; R.y = surf;
}
// postura: de pie, pies en paralelo, y el remo entrando delante y saliendo a la altura de los pies
const pdT = { b: V3(), d: V3(), x: V3(), z: V3(), m: new T.Matrix4() };
function poseSup(t) {
  if (surfB()) { poseSurf(t); return; }
  if (foilE()) { EFOIL.pose(t); return; }
  const surf = R.surf || 0, k = (R.padK || 0) * (1 - surf), p = R.pad || 0, s = R.padS || 1, c = Math.cos(p), pull = Math.max(0, Math.sin(p));
  // en la ola: más agachado cuanto más gira, y mete la pala por el lado de la pared (con REMO, a fondo)
  const q = R.sw, tn = surf * clamp(Math.abs(R.yr || 0), 0, 1.3), tk = q ? q.tk || 0 : 0, hinca = q && q.pala ? surf : 0;
  poseWalk({ sp: 0, gait: 0, cr: 0.16 + 0.1 * pull * k + 0.24 * surf + 0.16 * tn + 0.4 * tk, carry: 0, right: 0, kg: 0 }, HUMAN, 'sup', t);
  for (const [F, K, Hp, To, x, z] of [[J.fF, J.kF, J.hF, J.toeF, 0.2, 0.05 + 0.25 * surf], [J.fB, J.kB, J.hB, J.toeB, -0.2, -0.05 - 0.3 * surf]]) { F.set(x, 0.1, z); kneeIK(Hp, F, 0.43, 0.43, K); K.x += x * 0.25; To.set(x * 1.12, 0.08, z + 0.16); }
  J.ch.z += 0.1 * pull * k; J.hd.z += 0.12 * pull * k; const tw = -s * 0.14 * c * k; J.fw.set(-tw * 1.6, 0, 1).normalize(); J.sF.z -= tw * 0.5; J.sB.z += tw * 0.5; J.sF.y += 0; J.ch.x += s * 0.03 * k;
  // pala: en el agua mientras tira (de delante a los pies) y por el aire al volver. En reposo, el remo cruzado delante
  const zb = lerp(0.3, 0.28 + 0.62 * c, k), yb = lerp(0.28, pull > 0 ? -0.34 * Math.min(1, pull * 2.4) : 0.3 * Math.max(0, -Math.sin(p)), k); pdT.b.set(s * lerp(0.5, 0.47, k), yb, zb);
  pdT.d.set(-s * lerp(0.62, 0.3, k), 1.7, lerp(0.15, 0.52 - 0.46 * (zb - 0.28), k)).normalize();
  if (surf > 0.01) { pdT.b.lerp(V3(s * 0.75, 0.05 - 0.12 * tn - 0.22 * hinca, -0.75 + 0.35 * hinca), surf); pdT.d.lerp(V3(-s * 0.55, 0.95, 0.72).normalize(), surf).normalize(); }
  pdT.z.set(0, 0, 1).addScaledVector(pdT.d, -pdT.d.z).normalize(); pdT.x.crossVectors(pdT.d, pdT.z); PADDLE.quaternion.setFromRotationMatrix(pdT.m.makeBasis(pdT.x, pdT.d, pdT.z)); PADDLE.position.copy(pdT.b).addScaledVector(pdT.d, 0.95);
  const top = V3().copy(PADDLE.position).addScaledVector(pdT.d, 0.95), mid = V3().copy(PADDLE.position).addScaledVector(pdT.d, 0.05), [A1, E1, S1, A2, E2, S2] = s > 0 ? [J.aF, J.eF, J.sF, J.aB, J.eB, J.sB] : [J.aB, J.eB, J.sB, J.aF, J.eF, J.sF];
  A1.copy(mid); A2.copy(top); E1.lerpVectors(S1, A1, 0.5); E1.x += s * 0.07; E1.y -= 0.05; E2.lerpVectors(S2, A2, 0.5); E2.x -= s * 0.09; E2.y -= 0.04; J.gF = J.gB = 1;
}
