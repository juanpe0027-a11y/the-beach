'use strict';
// =====================================================================================
//  LA PANTALLA DE INICIO: elegir modo, material y personaje, y el botón JUGAR. Cargar los personajes (loadModels).
//  La pausa y los botones de la partida están en menus.js.
// =====================================================================================
function applyWind(id, kn) { WCH.off = true; const p = WINDS.find(x => x[0] === id); if (p) [WIND.id, WIND.name, WIND.dir] = p; if (kn) WIND.kn = kn; WIND.lay = id; }   // viento fijo: solo para las pruebas
const windLine = () => { const el = $('windNow'), h = `${ICO.svg('wind')} ${WIND.name}, ${WIND.kn.toFixed(0)} nudos <span>${ICO.svg('ripple')} Olas de ${Math.max(0, ...SPOTS.flatMap(P => waveSet(P, Math.floor(Date.now() / 1000 / WAVES.cyc)).map(v => v.amp))).toFixed(1).replace('.', ',')} m</span>`; if (windLine.h !== h) el.innerHTML = windLine.h = h; }; setInterval(() => { if (!GAME.running) windLine(); }, 1000);
document.querySelectorAll('#modes .opt').forEach(b => b.onclick = () => setMode(b.dataset.m));
function showPanel(id) { for (const p of ['pMain', 'pControls', 'pGear', 'pStats']) if ($(p)) $(p).hidden = p !== id; }
// material: diseñador del ala (como el de las caras del wake), con una vista de cada diseño
for (const [id, d] of Object.entries(WING_DESIGNS)) {
  const b = document.createElement('button'); b.className = 'opt card' + (id === WING.design ? ' sel' : ''); b.dataset.w = id;
  const cv = document.createElement('canvas'); cv.width = 320; cv.height = 150; cv.className = 'wingPrev';
  const tx = document.createElement('canvas'); tx.width = 512; tx.height = 256; drawWing(tx.getContext('2d'), 512, 256, d);
  const c = cv.getContext('2d'), L = 10, Rr = 310, top = 10, bot = 140;
  c.beginPath(); c.moveTo(L, 70); c.quadraticCurveTo(160, -40, Rr, 70); c.lineTo(Rr, 92); c.lineTo(160, bot); c.lineTo(L, 92); c.closePath();
  c.save(); c.clip(); c.drawImage(tx, L, top, Rr - L, bot - top); c.restore();
  c.lineWidth = 7; c.strokeStyle = '#' + d.le.toString(16).padStart(6, '0'); c.beginPath(); c.moveTo(L, 70); c.quadraticCurveTo(160, -40, Rr, 70); c.stroke();
  c.strokeStyle = '#' + d.mid.toString(16).padStart(6, '0'); c.beginPath(); c.moveTo(140, 16); c.lineTo(180, 16); c.stroke();
  b.appendChild(cv); b.insertAdjacentHTML('beforeend', `<b>${d.name}</b><em>${d.sub}</em>`); $('wings').appendChild(b);
  b.onclick = () => { WING.setDesign(id); document.querySelectorAll('#wings .opt').forEach(x => x.classList.toggle('sel', x === b)); gearSum(); };
}
// las tablas: una tarjeta por diseño con su color
function setBoard(kind, id) {
  if (kind === 'k') { GEAR.kb = id; boardGroup.remove(kiteBoard); kiteBoard = makeKiteBoard(id); boardGroup.add(kiteBoard); }
  else { GEAR.fb = id; boardGroup.remove(wingBoard); wingBoard = makeFoilBoard(1.4, 0.6, 0.1, id); boardGroup.add(wingBoard); }
  kiteBoard.visible = GAME.mode === 'kite'; wingBoard.visible = GAME.mode === 'wing'; if (WK.none) nude();
  try { localStorage.setItem('kite-gear', JSON.stringify(GEAR)); } catch (e) {}
  document.querySelectorAll('#kboards .opt').forEach(x => x.classList.toggle('sel', x.dataset.b === GEAR.kb));
  document.querySelectorAll('#fboards .opt').forEach(x => x.classList.toggle('sel', x.dataset.b === GEAR.fb));
  gearSum();
}
for (const [box, kind, list] of [['kboards', 'k', KITE_BOARDS], ['fboards', 'f', FOIL_BOARDS]]) {
  for (const [id, d] of Object.entries(list)) {
    const b = document.createElement('button'); b.className = 'opt card' + (id === (kind === 'k' ? GEAR.kb : GEAR.fb) ? ' sel' : ''); b.dataset.b = id;
    b.innerHTML = `<span class="swatch" style="background:${d.sw}"></span><b>${d.name}</b><em>${d.sub}</em>`;
    b.onclick = () => setBoard(kind, id); $(box).appendChild(b);
  }
}
// en el menú principal: con quién y con qué material sales
function gearSum() {
  if (!$('riderName')) return;
  $('avatar').style.backgroundImage = `url(rider-${RIDER_NAME}.jpg?v=3)`;
  $('riderName').textContent = RNAMES[RIDER_NAME];
  $('riderSub').hidden = true; VID.menu(); return; GAME.mode === 'kite' ? 'Tabla ' + KITE_BOARDS[GEAR.kb].name.toLowerCase() + ' · cometa Levante'
    : 'Foil ' + FOIL_BOARDS[GEAR.fb].name.toLowerCase() + ' · ala ' + WING_DESIGNS[WING.design].name.toLowerCase();
}
$el('toGear').onclick = () => showPanel('pGear'); $el('gearOk').onclick = () => showPanel('pMain');
$el('toControls').onclick = () => showPanel('pControls'); $el('controlsOk').onclick = () => showPanel('pMain');
$el('camBtn').onclick = () => setCam((CAM.mode + 1) % CAM.names.length);
function togglePause() { if (!GAME.running || GAME.menu) return; if (window.__MEN) { __MEN.pausa(); return; } GAME.paused = !GAME.paused; msg(GAME.paused ? 'PAUSA' : ''); sfxUpdate(); }
$el('bPause').onclick = togglePause; $el('bCam').onclick = nextCam;
// mar adentro: te lleva al punto del mapa más lejos de la costa, navegando al través
function toOpenSea() {
  if (window.__PDA && PARTIDA.quieto()) return;
  if (!GAME.running) return;
  walkOff(); const phi = Math.atan2(WIND.F.z, WIND.F.x);
  R.x = 400; R.z = -2350; R.y = 0; R.vy = 0; R.air = null; R.state = 'ride'; R.v = 6; R.charge = 0; R.gybe = 0; R.foil = 0; R.foilOn = false;
  R.h = phi + R.s * 100 * DEG; R.yr = 0; R.turn = 0; trick.rotation.set(0, 0, 0);
  trail.pts.length = 0; CAM.off = CAM.lookOff = null; CAM.h = R.h; snapKite(); KITE.prev = null;
  say('MAR ADENTRO<small>a 2,4 km de la playa</small>', 'info', 1.8);
}
$el('bSea').onclick = toOpenSea;
// ---- A LAS OLAS: te pone en el pico más cercano, justo delante de la ola que viene (o donde nacen, si hay calma)
function toWaves(quiet) {
  if (window.__PDA && PARTIDA.quieto()) return;
  walkOff();
  updateWaves();
  const w = WAVES.list.filter(v => v.t > 2 && v.t < SPOT.life - 14).sort((a, b) => a.t - b.t)[0];   // una ola ya formada
  const phi = Math.atan2(WIND.F.z, WIND.F.x);
  { const al = Math.max(0, w ? w.pp : 0) + 10, L = SPOT.l0 + SPOT.sd * al, S = w ? w.s + 0.75 * swShape(w.amp, w.pp, SPOT.w, al).wf : SPOT.s0 + SPOT.c * SURF_TB + 6; R.x = SPOT.dx * S + SPOT.lx * L; R.z = SPOT.dz * S + SPOT.lz * L; R.sw = null; R.wipe = R.noW = 0; }   // ya en su cara: la coges al momento
  R.leave = 0; R.y = 0; R.vy = 0; R.air = null; R.state = 'ride'; R.v = 8; R.charge = 0; R.gybe = 0;
  if (GAME.mode === 'wing') { R.foilOn = true; R.foil = 1; }   // ya volando: así la coges a la primera
  { const to = q => Math.cos(phi + q * 100 * DEG - SPOT.rot - Math.PI / 2); if (to(-R.s) > to(R.s)) R.s = -R.s; }   // de los dos rumbos, el que va hacia la playa
  R.h = phi + R.s * 100 * DEG; R.yr = 0; R.turn = 0; trick.rotation.set(0, 0, 0); if (GAME.mode === 'sup') { R.h = Math.PI / 2 + SPOT.rot; R.v = foilE() ? 5 : 3; }
  trail.pts.length = 0; CAM.off = CAM.lookOff = null; CAM.h = R.h; snapKite(); KITE.prev = null;
  if (quiet) return;
  if (w) say('¡A LAS OLAS!<small>círculo derecho: ◀ SURF ▶</small>', 'info', 2);
  else { const now = Date.now() / 1000, c = Math.floor(now / WAVES.cyc), v = [0, 1, 2, 3, 4].flatMap(k => waveSet(SPOT, c + k)).find(q => q.at > now); say('OLAS DE ' + SPOT.n + (v ? '<small>la próxima llega en ' + Math.ceil(v.at - now) + ' s</small>' : ''), 'info', 2.2); }
}
$el('bWaves').onclick = () => { if (GAME.running) toWaves(false); };
addEventListener('keydown', e => { if (e.code === 'KeyO' && GAME.running) toWaves(false); });
$el('bBeach').onclick = () => toBeach(); $el('bJeep').onclick = toJeep;
// el menú es una pausa: la partida se queda donde estaba y con «Continuar» sigues desde ahí
$el('bMenu').onclick = () => { try { recSave(); } catch (e) {} GAME.menu = GAME.paused = true; VID.abre(); $('hud').hidden = true; $('menu').hidden = false; document.body.classList.add('enmenu'); showPanel('pMain'); msg(''); goTxt(); sfxUpdate(); };
function goTxt() { const s = GAME.menu && !VID.nuevo(); $('go').textContent = s ? 'Seguir' : 'Jugar'; $('otra').hidden = !s; }
function sigue() { GAME.menu = GAME.paused = false; $('menu').hidden = true; $('hud').hidden = false; document.body.classList.remove('enmenu'); touches.clear(); IN.kb = {}; clock.getDelta(); if (SFX.ctx && SFX.ctx.state === 'suspended') SFX.ctx.resume(); sfxUpdate(); PANT.entra(); }
$el('otra').onclick = () => { if (window.__PDA && PARTIDA.quieto()) return; deNuevo(); $('go').onclick(); };
function deNuevo() { GAME.menu = GAME.paused = GAME.running = false; document.body.classList.remove('enmenu'); beginShore(); goTxt(); }
addEventListener('keydown', e => { if (!GAME.menu) return; if (e.code === 'Escape' && !VID.nuevo()) sigue(); if (!/INPUT|TEXTAREA/.test(e.target.tagName || '')) e.stopImmediatePropagation(); }, true);
// la cámara y los mandos, ya en su sitio antes de enseñarlos: si no, por un momento salía la barra del kite y la cámara venía desde lejos
function salen() {
  if (WK.ph === 'free') { WK.look = null; camWalk(9); }
  hud(); drawSticks(); SALIDA.tick(); RUMBO.tick(0); drawMap(); $('hud').hidden = false; MENUS.mira();
}
$el('go').onclick = () => {
  if (window.__PDA && PARTIDA.espera()) { PARTIDA.abre('sala'); return; }   // en la sala de una partida se empieza todos a la vez
  if (!$('nick').value.trim()) {   // sin nombre no se entra: lo ven los demás encima de tu personaje
    const r = $('nick').closest('.nickrow'); r.classList.remove('falta'); void r.offsetWidth; r.classList.add('falta'); $('nick').placeholder = 'Pon tu nombre para entrar'; $('nick').focus(); return;
  }
  if (GAME.menu) { if (!VID.nuevo()) { sigue(); return; } deNuevo(); }
  if (!deNuevo.ya) TELON.echa(); deNuevo.ya = true;   // solo la primera vez: después ya está todo preparado
  sfxInit(); if (SFX.ctx && SFX.ctx.state === 'suspended') SFX.ctx.resume();
  $('menu').hidden = true; GAME.running = true; GAME.paused = false;
  try { roomJoinOrCreate(); } catch (e) {}
  beginShore(); R.score = 0; CAM.off = null; CAM.h = R.h; setCam(CAM.mode); stickWords(); snapKite();
  REC.lastScore = 0; REC.counted = false; REC.bestTrick = ''; REC.bestTrickPts = 0; REC.saveT = 10;
  say('COGE TU MATERIAL<small>kite · wing foil · pádel surf · jeep · quad</small>', 'clean', 3); VID.sale(); msg('VIENTO ' + WIND.name.toUpperCase() + ' ' + WIND.kn.toFixed(0) + ' KN', 2.2);
  if (GAME.listo) salen();   // con mala conexión se puede entrar antes de que llegue todo: entonces los enseña arranque.js
  PANT.entra(); if (PANT.ios && !PANT.app() && !PANT.puede && !PANT.visto()) PANT.guia(true);
};
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); sprayMat.uniforms.uScale.value = innerHeight * 0.5; });

// ---- los riders: tres con neopreno, ocho bañistas y cinco socorristas, todos inventados (se elige en el menú). Los bañistas se montan la primera vez que alguien los lleva. Sin
VLOOK.forEach((v, i) => { let h = null; Object.defineProperty(RIDERS, v.id, { get: () => h ||= BANISTA && RIDERS.kai ? banBuild(i) : null }); });
for (const k in RSOCOS) { let h = null; Object.defineProperty(RIDERS, k, { get: () => h ||= RIDERS.kai ? psViste(RSOCOS[k][1]) : null }); }
for (const k in RPOLIS) { let h = null; Object.defineProperty(RIDERS, k, { get: () => h ||= RIDERS.kai ? poliViste(RPOLIS[k][1]) : null }); }
// fotos ni nombres de personas reales
for (const k in RESTIB) {
  let h = null;
  Object.defineProperty(RIDERS, k, { get: () => {
    if (!h && window.__MOD && RIDERS.leo) h = GRUMOD.estibador(...RESTIB[k].slice(1))?.h;
    return h;
  } });
}
for (const k in CHICAS.QUIEN) {
  let h = null;
  Object.defineProperty(RIDERS, k, { get: () => h ||= RIDERS.kai ? CHICAS.QUIEN[k][1]() : null });
}
function setRider(n) {
  if (CHICAS.es(n) && !RIDERS[n]) {   // aún se está descargando: sigues con el de antes hasta que llegue
    document.querySelectorAll('#riders .opt').forEach(b => b.classList.toggle('sel', b.dataset.r === n));
    CHICAS.espera(n);
    return;
  }
  CHICAS.espera(null);
  RIDER_NAME = n; try { localStorage.setItem('kite-rider', n); } catch (e) {}
  document.querySelectorAll('#riders .opt').forEach(b => b.classList.toggle('sel', b.dataset.r === n));
  const h = RIDERS[n]; if (!h) return;
  if (HUMAN && HUMAN !== h) body.remove(HUMAN.root);
  HUMAN = h; body.add(h.root);
  $('modeLbl').textContent = (WK.none ? 'EN LA PLAYA' : MODES[GAME.mode].name) + ' · ' + RNAMES[n].toUpperCase(); if (!WK.none && (surfB() || foilE())) $('modeLbl').textContent = (foilE() ? 'ELECTROFOIL · ' : 'SURF · ') + RNAMES[n].toUpperCase();
  gearSum();
}
document.querySelectorAll('#riders .opt').forEach(b => b.onclick = () => setRider(b.dataset.r));
setRider(RIDER_NAME);
// la cara, en alta definición: ocupa muy poco en la textura del cuerpo, así que lleva la suya encima (cara-<id>.jpg)
const CARAS = {};   // una por foto, para todos los que la llevan: si cada personaje carga la suya, el iPhone se queda sin memoria y se cierra
function laCara(id) {
  if (CARAS[id]) return CARAS[id];
  const kc = { value: 0 }, x = new T.TextureLoader().load('cara-' + id + '.jpg?v=1', () => {
    if (FLOJO) encogeDibujo(x);
    kc.value = 1;
  }, undefined, () => { delete CARAS[id]; });
  x.colorSpace = T.SRGBColorSpace;
  x.anisotropy = 8;
  return CARAS[id] = { kc, x };
}
function faceSkin(sc, id) {
  const { kc, x } = laCara(id);
  sc.traverse(o => { if (!o.isMesh || o.material.name !== 'piel') return; const m = o.material = o.material.clone(); m.name = 'piel'; m.roughness = 0.62;
    m.onBeforeCompile = s => { s.uniforms.tCara = { value: x }; s.uniforms.kCara = kc; s.fragmentShader = 'uniform sampler2D tCara; uniform float kCara;\n' + s.fragmentShader.replace('#include <map_fragment>', `vec3 dc0 = diffuseColor.rgb;
      #include <map_fragment>
      { vec2 f = vec2(1.0 - (vMapUv.y * 700.0 - 262.0) / 200.0, (vMapUv.x * 700.0 - 480.0) / 220.0), e = smoothstep(vec2(0.0), vec2(0.05), f) * smoothstep(vec2(0.0), vec2(0.05), 1.0 - f); vec3 c = texture2D(tCara, vec2(f.x, 1.0 - f.y)).rgb; diffuseColor.rgb = mix(diffuseColor.rgb, dc0 * c, e.x * e.y * kCara); }`); };
    m.customProgramCacheKey = () => 'cara'; });
}
// si algo falla al montar un personaje, se dice y se puede reintentar: antes el botón se quedaba apagado para siempre
async function loadModels() {
  try { await montaModelos(); } catch (e) {
    console.warn('personajes', e); if (RIDERS.kai || RIDERS.leo) try { if (!RIDERS[RIDER_NAME]) RIDER_NAME = RIDERS.kai ? 'kai' : 'leo'; setRider(RIDER_NAME); } catch (q) {}
    finCarga(!!HUMAN, false, String(e && e.message || e).slice(0, 80));
  }
}
function finCarga(puede, todos, por = '') {
  $('go').disabled = !puede; const l = $('loadLine');
  l.classList.toggle('mal', !todos);   // si algo ha fallado, el aviso se queda a la vista (menus.css)
  l.textContent = todos ? 'Personajes listos' : puede ? 'No han cargado todos los personajes' : 'No se han podido cargar los personajes. ';
  if (puede) return;
  const b = document.createElement('button'); b.className = 'bo'; b.textContent = 'Reintentar'; b.onclick = () => location.reload(); l.append(b);
  if (por) l.append(' (' + por + ')');
}
async function montaModelos() {
  const [gj, gd] = await Promise.all([loadGLB('rider1.glb?v=2', 1.54e6), loadGLB('rider2.glb?v=2', 1.44e6), BAN_P, CHICAS.antes(RIDER_NAME)]);
  const hj = gj && setupHuman(gj), hd = gd && setupHuman(gd);
  if (hj) { faceSkin(hj.sc, 'kai'); hj.sc.traverse(o => { if (o.isMesh && /^(dilatacion|ceja_|cartilago)/.test(o.name)) o.visible = false; }); }
  if (hj) hj.sc0 = T.SkeletonUtils.clone(hj.sc);   // una copia sin posturas, para vestir a los demás
  if (hj) ponPelo(hj, { c: [0.045, 0.026, 0.015], top: 2.8, lad: 0.9, atras: 0.7 });
  if (hj) RIDERS.kai = hj; if (hd) RIDERS.leo = hd;
  if (hd) {   // el tercero: el mismo cuerpo que el segundo, sin casco, más moreno y con otro neopreno
    const hn = setupHuman({ scene: T.SkeletonUtils.clone(hd.sc) }); if (hn) { hn.sc.traverse(o => { if (!o.isMesh) return; const n = o.material.name; if (n === 'casco') o.visible = false; else if (n === 'piel') { o.material = o.material.clone(); const x = new T.TextureLoader().load('rider3.jpg?v=1'); x.colorSpace = T.SRGBColorSpace; x.flipY = false; o.material.map = x; } else if (n === 'neopreno') o.material = MAT(0xc8412b, 0.6, 0); }); RIDERS.nico = hn; }
    faceSkin(hd.sc, 'leo'); hd.sc0 = T.SkeletonUtils.clone(hd.sc); if (hn) { faceSkin(hn.sc, 'nico'); ponPelo(hn, { c: [0.022, 0.016, 0.012], top: 0.9, lad: 0.4 }); }
  }
  const quiero = RIDER_NAME;
  if (!RIDERS[RIDER_NAME]) RIDER_NAME = hj ? 'kai' : 'leo';
  setRider(RIDER_NAME);
  if (quiero !== RIDER_NAME && CHICAS.es(quiero)) setRider(quiero);
  finCarga(!!(hj || hd), !!(hj && hd));
}
