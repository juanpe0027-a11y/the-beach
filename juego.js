'use strict';
// =====================================================================================
//  THE BEACH — kitesurf, wing foil y mucho más, en mundo libre por la bahía del Puerto de Sagunto.
//  El escenario es el real a escala 1:1 (mapa.js, escenario.js y tierra.js); andar por la arena está en andar.js. Mar en -Z.
//  Rumbos: +X = sur (Pantalán), -X = norte (Puerto Siles, Canet), -Z = este (mar abierto), +Z = oeste (tierra).
//
//  AQUÍ ESTÁ EL BUCLE (frame): lo que pasa en cada fotograma y en qué orden; y la pantalla completa. Lo demás, que antes estaba en este
//  archivo, va justo delante en la lista de carga: viento, material, estado, controles, fisica, postura, camara, minimapa, sonido, inicio, sala y notas.
// =====================================================================================
// ---- pantalla completa. El navegador solo deja entrar cuando tocas la pantalla y se sale solo al cambiar de aplicación: por eso, jugando, se vuelve a pedir en el
// siguiente toque. El iPhone no deja a las páginas: hay que añadirlo a la pantalla de inicio (la guía)
const PANT = {
  t: 0, fuera: false, ev: null, ios: /iPhone|iPad|iPod/i.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1, puede: !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen),
  el: () => document.fullscreenElement || document.webkitFullscreenElement, app: () => navigator.standalone === true || matchMedia('(display-mode: fullscreen)').matches && !PANT.el() || matchMedia('(display-mode: standalone)').matches,
  entra(si) {
    if (!si && (!IS_MOBILE || PANT.ios && innerWidth > 1000 || PANT.fuera) || !PANT.puede || PANT.el() || matchMedia('(display-mode: fullscreen)').matches && !si || performance.now() - PANT.t < 900) return; PANT.t = performance.now(); const d = document.documentElement;
    try { const p = d.requestFullscreen ? d.requestFullscreen({ navigationUI: 'hide' }) : d.webkitRequestFullscreen(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
  },
  visto: () => { try { return localStorage.getItem('kite-guia') === '1'; } catch (e) { return false; } },
  guia(entrando) { if (entrando) GAME.paused = true; PANT.pa = !!entrando; $('guia').hidden = false; $('guiaIos').hidden = !PANT.ios; $('guiaAnd').hidden = PANT.ios; },
  cierra() { $('guia').hidden = true; if (PANT.pa) GAME.paused = false; PANT.pa = false; if ($('guiaNo').checked) try { localStorage.setItem('kite-guia', '1'); } catch (e) {} },
  mide() { const v = renderer.getSize(new T.Vector2()); if (v.x === innerWidth && v.y === innerHeight) return; renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); sprayMat.uniforms.uScale.value = innerHeight * 0.5; },
};
for (const n of ['pointerup', 'touchend', 'click']) addEventListener(n, e => { if (GAME.running && !(e.target.closest && e.target.closest('#menu, #guia'))) PANT.entra(); }, true);
setInterval(PANT.mide, 400);   // si se gira el móvil mientras carga no llega ningún aviso, y se quedaba dibujado a medias
for (const n of ['fullscreenchange', 'webkitfullscreenchange', 'orientationchange']) (n[0] === 'o' ? window : document).addEventListener(n, () => { for (const t of [80, 350, 900]) setTimeout(PANT.mide, t); QUAL.z = 2.5; });
const vuelve = () => { if (document.hidden) return; qualVuelve(); for (const t of [80, 500]) setTimeout(PANT.mide, t); for (const s of [IN.L, IN.R, IN.M]) { s.on = false; s.x = s.y = 0; } touches.clear(); IN.btn = Object.fromEntries(Object.keys(IN.btn).map(k => [k, false])); };
document.addEventListener('visibilitychange', vuelve); addEventListener('pageshow', e => { if (e.persisted) vuelve(); });
$('guiaOk').onclick = PANT.cierra;
// instalarlo como una aplicación: así se abre siempre a pantalla completa
addEventListener('beforeinstallprompt', e => { e.preventDefault(); PANT.ev = e; $('instBtn').hidden = PANT.app(); }); addEventListener('appinstalled', () => { $('instBtn').hidden = true; });
if (PANT.ios && !PANT.app()) $('instBtn').hidden = false; if (PANT.app()) $('fsBtn').hidden = true;
$('instBtn').onclick = async () => { if (!PANT.ev) { PANT.guia(); return; } const e = PANT.ev; PANT.ev = null; $('instBtn').hidden = true; e.prompt(); try { await e.userChoice; } catch (q) {} };
$el('fsBtn').onclick = () => {
  if (!PANT.puede) { PANT.guia(); return; }
  if (PANT.el()) { PANT.fuera = true; (document.exitFullscreen || document.webkitExitFullscreen).call(document); } else { PANT.fuera = false; PANT.t = 0; PANT.entra(true); }
};

// =====================================================================================
//  BUCLE
// =====================================================================================
const clock = new T.Clock();
function hud() {
  $('spd').innerHTML = `${(R.v / 0.5144).toFixed(0)}<em>NUDOS · ${(R.v * 3.6).toFixed(0)} KM/H</em>`;
  $('windLbl').textContent = `VIENTO ${WIND.name.toUpperCase()} ${WIND.knNow.toFixed(0)} KN`;
  if (R.state === 'walk') {
    const F = ficha(); if (F) { F.marcador(); return; }
    if (PL.on) { $('spd').innerHTML = PL.s === 'back' ? `${PL.left.toFixed(0)}<em>M</em>` : 'A PIE'; $('sail').textContent = pierHud(); $('sail').className = ''; $('place').textContent = 'EL PANTALÁN'; return; }
    const d = WK.gear ? Math.hypot(R.x - WK.gear.x, R.z - WK.gear.z) : 0; $('spd').innerHTML = WK.gear && !CAR.load ? `${d.toFixed(0)}<em>M HASTA TU MATERIAL</em>` : 'A PIE'; $('sail').textContent = WK.sp > 2.6 ? 'CORRIENDO' : WK.sp > 0.1 ? 'ANDANDO' : groundC(R.x, R.z) === G_.SAND ? 'EN LA ARENA' : 'A PIE'; $('sail').className = '';
    $('place').textContent = zoneName(R.x, R.z); $('score').textContent = R.score.toLocaleString('es-ES'); return;
  }
  if (GAME.mode === 'sup') { $('sail').textContent = foilE() ? EFOIL.letrero() : R.sw ? surfWord() : R.surf > 0.5 ? 'SURFEANDO' : R.padK > 0.3 ? 'REMANDO' : surfB() ? 'TABLA DE SURF' : 'PÁDEL SURF'; $('sail').className = ''; $('place').textContent = zoneName(R.x, R.z); $('powM').style.width = (R.power * 100).toFixed(0) + '%'; $('score').textContent = R.score.toLocaleString('es-ES'); return; }
  const sn = sailName(R.twa), el = $('sail'); el.textContent = R.state === 'fallen' ? 'EN EL AGUA' : MODES[GAME.mode].foil && R.state === 'ride' ? sn + (R.foilOn ? ' · VOLANDO' : '') : sn; el.className = R.twa < 30 ? 'nogo' : '';
  $('place').textContent = zoneName(R.x, R.z);
  $('powM').style.width = (R.power * 100).toFixed(0) + '%';
  $('score').textContent = R.score.toLocaleString('es-ES');
}
// si el móvil o el ordenador no llega, baja un poco la resolución hasta que vaya fluido
const QUAL = { t: 0, n: 0, pr: renderer.getPixelRatio(), pr0: renderer.getPixelRatio(), z: 0, k: 0 };
function quality(dt) {
  if (document.hidden || dt > 0.25) { QUAL.t = QUAL.n = 0; QUAL.z = 2.5; return; }
  if (QUAL.z > 0) { QUAL.z -= dt; return; }   // recién vuelto o recién cargado: aún no se mide
  QUAL.t += dt; QUAL.n++; if (QUAL.t < 2.5) return;
  const fps = QUAL.n / QUAL.t; QUAL.t = QUAL.n = 0;
  if (fps < 40 && QUAL.pr > 0.8) { QUAL.pr = Math.max(0.8, QUAL.pr - (fps < 25 ? 0.4 : 0.2)); renderer.setPixelRatio(QUAL.pr); }
  else if (fps < 34 && QUAL.k < 2) { QUAL.k++; if (QUAL.k === 1) canvas.style.filter = 'none'; }   // lo último: sin el retoque de color y con las sombras más espaciadas
}
// al volver al juego se empieza de nuevo con la calidad buena: lo lento que fue mientras volvía no cuenta
function qualVuelve() { QUAL.t = QUAL.n = 0; QUAL.z = 3; clock.getDelta(); if (QUAL.pr < QUAL.pr0 || QUAL.k) { QUAL.pr = QUAL.pr0; QUAL.k = 0; canvas.style.filter = ''; renderer.setPixelRatio(QUAL.pr); } }
let somN = 0; function sombras() {   // en el móvil las sombras se recalculan un fotograma sí y otro no
  if (!IS_MOBILE) return; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = ++somN % (QUAL.k > 1 ? 4 : 2) === 0;
}
// lo que aún no se ha dibujado se prepara antes y poco a poco: así no hay parones al llegar a un sitio nuevo
const PREP = { m: new Set(), x: new Set(), q: [], t: 2, i: 0, max: FLOJO ? 0 : IS_MOBILE ? 512 : 1024 }   // en los justos, cada dibujo se manda cuando se ve;
function prepara(dt) {
  if ((PREP.t -= dt) < 0) {
    PREP.t = 4; let n = 0; scene.traverse(o => { if (!o.material) return; for (const m of Array.isArray(o.material) ? o.material : [o.material]) { if (!m || PREP.m.has(m)) continue; PREP.m.add(m); n++; for (const k in m) { const x = m[k]; if (x && x.isTexture && !x.isRenderTargetTexture && !x.isVideoTexture && !PREP.x.has(x)) { PREP.x.add(x); PREP.q.push(x); } } } });
    if (n && renderer.compileAsync) renderer.compileAsync(scene, camera).catch(() => {});
  }
  if (PREP.q.length && ++PREP.i % (GAME.running ? 3 : 1) === 0) { const x = PREP.q.shift(), im = x.image, w = im && (im.width || im.naturalWidth) || 0; if (w && w <= PREP.max && im.complete !== false && x.version > 0) try { renderer.initTexture(x); } catch (e) {} }
}
function frame() {
  try { fotograma(); } catch (e) {   // un fallo no para el juego (guardia.js)
    GUARDIA.mal(e);
    try { renderer.render(scene, camera); } catch (q) { /* la gráfica no está: al siguiente */ }
  }
  requestAnimationFrame(frame);
}
function fotograma() {
  if (TELON.espera()) return;
  const rawDt = clock.getDelta(), dt = Math.min(rawDt, 0.05); if (TELON.puesto()) QUAL.z = 2.5; quality(rawDt); prepara(rawDt); TELON.tick();   // con el telón echado no se juzga la fluidez
  if (!GAME.paused) {
    GAME.t += dt;
    const t = GAME.t;
    GUARDIA.firme();
    U.uTime.value = t; skyMat.uniforms.uTime.value = t;
    updateWind(Date.now() / 1000 % 100000);   // las rachas van con la hora: las mismas para todos
    updateWaves();
    const S = readSticks();
    if (window.__APA) APARCADOS.tick(dt);
    if (window.__SH) SH.tick(dt); VUELCO.sala();
    updateRider(dt, S);
    GUARDIA.firme();
    pierWatch(dt); if (surfB() || foilE()) WK.right = 0;   // la tabla de surf y el electrofoil no llevan remo
    placeRider(t); if (window.__TW) __TW.tick(dt, t); SILMOT.tick(); if (window.__ZOD) ZOD.tick(); MAREO.tick(dt); if (window.__SEN) SENTAR.tick(); TERRAZA.tick(dt, t); ROTONDAS.tick(dt, t); FURGOS.tick(dt, t); MALABARES.tick(dt, t); if (window.__KET) { KET.tick(dt, t); PIR.tick(dt, t); } if (window.__FI) __FI.tick(dt, t); if (window.__PES) PES.tick(dt, t); if (window.__BUC) BUC.tick(dt, t); if (NAUT.near) NAUT.near();
    updateKite(dt);
    netSend(dt); updatePeers(dt, t); PARTIDA.tick(dt); MORTAL.mira(); EFOIL.guarda(); if (window.__KTR) KITERS.tick(dt, t); if (window.__GEN) __GEN.tick(dt, t); if (window.__FUT) FUT.tick(dt, t); if (window.__TEN) TENIS.tick(dt, t); if (window.__VOL) { VOLEY.tick(dt, t); PERROS.tick(dt, t); ESCUELA.tick(dt, t); } if (window.__GOL) MINIGOLF.tick(dt, t); if (window.__COM) { COMPLEJO.tick(dt, t); NADO.tick(dt); } if (window.__BAS) BASQUET.tick(dt, t);
    if (window.__ANC) { ANCLA.tick(dt, t); APN.tick(dt, t); FUSIL.tick(dt); TUBOS.tick(dt, t); }
    CRONO.tick(dt); MINI.tick(dt); RESLUZ.tick(GAME.t);
    if (window.__HOR) HORNO.tick(dt, t);
    if (window.__PMO) PARA.tick(dt);
    if (window.__CET) CETA.tick(dt);
    if (window.__MTR) MUTREN.tick(dt, t);
    if (window.__GRU) { MUELLE.tick(dt); BORDE.tick(dt); ASTILLERO.tick(dt, t); ESPDIB.tick(dt); if (window.__CUC) CUCANA.tick(dt, t); if (window.__PUB) PUBLICO.tick(dt, t); if (window.__MUR) MURO.tick(t); if (window.__PTI) PESTI.tick(dt, t); PRACTICOS.tick(dt); GRUAS.tick(dt, t); }
    if (window.__CAR) CARRES.tick(dt, t); if (window.__PUE) PUENTE.tick(dt, t);
    if (window.__VAR) VARADERO.tick(dt, t); if (window.__SKA) SKATE.tick(dt, t); if (window.__PAS) PASEANTES.tick(dt, t);
    if (window.__EST) ESTIB.tick(dt, t);
    if (window.__VEN) VENTA.tick(dt, t);
    if (window.__PJA) PAREJA.tick(dt, t);
    PUERTAS.tick(dt);
    updatePolicia(dt); CTL.tick(dt); TR.tick(dt, t); VID.tick(dt, t); if (window.__RCG) { RCG.tick(dt, t); ARR.tick(dt); } settleJeep(dt); if (window.__REM) REM.tras(dt); if (window.__ELE) ELEC.tick(dt, t);
    if (window.__DRF) DRIFT.tick(dt);
    if (window.__TRE) TREPA.tick(t, dt);
    if (window.__MON) MONTED.tick();
    if (window.__BIC) BICI.tick();
    BUGGYS.tick(dt); MOTOX.tick(dt); if (window.__RIV) RIVAL.tick(dt, t); PISTA.tick(dt); TR.tras(dt, t); if (window.__RCG) RCG.tras(dt, t); placeSleds(t); updateRescue(dt, t); updateTorre(dt, t); updatePuesto(dt, t); showPolicia(dt, t); CTL.show(dt, t); VID.show(dt, t); sfxJeep(dt); updateCalles(); updateBase(); updateTubes(dt, t);
    updateSpray(dt); ESTELA.tick(dt);
    updateTrail(dt, t);
    if (GAME.running) { hud(); drawSticks(); SALIDA.tick(); PASA.tick(dt); SALTO.tick(dt); TRUCO.tick(); RUMBO.tick(dt); APRENDER.tick(dt); if (window.__MAN) __MAN.tick(); drawMap(); }
    sfxUpdate(); VOZ.sigue();
  } else netSend(dt);   // en pausa también: así los demás te siguen viendo y te llegan las invitaciones
  if (!window.__freeCam) {
    updateCamera(dt); pierCam(dt);
    MAREO.camara();
  }
  const rp = window.__SOC && SOCO.cine ? camera.position : riderRoot.position;   // durante la avioneta, el agua fina va con la cámara
  waterNear.position.set(Math.round(rp.x / 2) * 2, 0, Math.round(rp.z / 2) * 2);
  waterFar.position.set(Math.round(rp.x / 100) * 100, 0, Math.round(rp.z / 100) * 100);
  U.uNear.value.set(waterNear.position.x, waterNear.position.z);
  sombraDelante(rp);
  sky.position.copy(camera.position); sombras();
  try {
    if (window.__HOR && HORNO.dentro()) HORNO.pinta(); else if (window.__BUC && BUC.bajo()) BUC.pintaTodo(); else renderer.render(scene, camera);   // bajo el agua se dibuja el fondo del mar
  } catch (e) {   // si el móvil acaba de apagar la gráfica, se espera a que vuelva (mejoras/memoria.js)
    if (!renderer.getContext().isContextLost()) throw e;
  }
}
setMode(GAME.mode); setCam(CAM.mode);
updateWind(0);
R.h = Math.atan2(WIND.F.z, WIND.F.x) + 100 * DEG * R.s; snapKite();
initBase(); layKite(); beginShore();
loadModels();   // el bucle lo pone en marcha arranque.js, cuando ya está todo cargado
window.__game = { WK, R, WIND, KITE, CAM, GAME, setMode, setCam, scene, camera, J, solidAt, getUp };
