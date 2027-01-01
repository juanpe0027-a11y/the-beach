'use strict';
// =====================================================================================
//  LOS CONTROLES: círculos, botones y teclado. Lo apuntan todo en IN, y drawSticks dibuja qué pone en cada botón.
// =====================================================================================
const mkStick = () => ({ x: 0, y: 0, on: false, ang: null, turn: 0, circleEv: 0, relEv: false });
const IN = { L: mkStick(), R: mkStick(), M: mkStick(), kb: {}, btn: {} };
const touches = new Map();
function trackCircle(s) {
  const r = Math.hypot(s.x, s.y);
  if (r > 0.55) {
    const a = Math.atan2(s.y, s.x);
    if (s.ang !== null) { let d = a - s.ang; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; s.turn += d; }
    s.ang = a; if (Math.abs(s.turn) >= TAU * 0.85) { s.circleEv = 1; s.turn = 0; }
  } else if (r < 0.3) { s.ang = null; s.turn = 0; }
}
function moveStick(t, e) {
  if (t.side === 'M') { RUMBO.mira(e.clientX - t.x0, e.clientY - t.y0); t.x0 = e.clientX; t.y0 = e.clientY; return; }   // la cámara
  if (t.side === 'L' && window.__MAN && __MAN.lleva()) { __MAN.gira(e.clientX - t.x0, e.clientY - t.y0); return; }   // el volante (mandos.js)
  if (R.state === 'walk' || GAME.mode === 'sup' && t.side === 'L') { const q = V3((e.clientX - t.x0) / 52, -(e.clientY - t.y0) / 52, 0); if (q.length() > 1) q.normalize(); if (q.length() < 0.15) q.set(0, 0, 0); IN[t.side].x = q.x; IN[t.side].y = q.y; return; }   // andando: círculos normales
  if (t.side === 'L') {   // barra: horizontal = girar (sensible), vertical = potencia (más recorrido)
    const dz = v => Math.sign(v) * Math.max(0, Math.abs(v) - 0.1) / 0.9;
    if (t.end) {   // cogida por un extremo (rojo o azul): tirar de él hacia abajo gira hacia ese lado, como en la barra de verdad
      const dy = e.clientY - t.y0;
      IN.L.x = t.end * clamp(0.35 + Math.max(0, dy) / 45, 0, 1); IN.L.y = clamp(dz(-dy / 80), -1, 1);
      return;
    }
    IN.L.x = clamp(dz((e.clientX - t.x0) / 60), -1, 1); IN.L.y = clamp(dz(-(e.clientY - t.y0) / 80), -1, 1);
    return;
  }
  let dx = (e.clientX - t.x0) / t.rad, dy = -(e.clientY - t.y0) / t.rad;
  const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
  if (l < 0.22) { dx = 0; dy = 0; }
  IN[t.side].x = dx; IN[t.side].y = dy; trackCircle(IN[t.side]);
}
addEventListener('pointerdown', e => {
  if (!GAME.running || GAME.paused || e.target.closest('button')) return;
  const ru = RUMBO.navega(), side = ru ? RUMBO.zona(e.clientX, e.clientY) : e.clientX < innerWidth / 2 ? 'L' : 'R';
  for (const [id, t] of touches) if (t.side === side) touches.delete(id);
  if (side === 'M') { touches.set(e.pointerId, { side, x0: e.clientX, y0: e.clientY }); IN.M.on = true; return; }
  // el dedo va por posición sobre el círculo; si se toca lejos, cuenta desde donde se puso
  const b = $(side === 'L' ? 'stL' : 'stR').getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2, rad = b.width * 0.47;
  const abs = side === 'R' && R.state !== 'walk' && Math.hypot(e.clientX - cx, e.clientY - cy) < rad * 1.5;
  const t = abs ? { side, x0: cx, y0: cy, rad } : { side, x0: e.clientX, y0: e.clientY, rad: 56 };
  // en la barra, tocar en el extremo rojo (izquierda) o azul (derecha) es coger ese lado de la barra
  if (side === 'L' && !ru && R.state !== 'walk' && GAME.mode !== 'sup' && e.clientY > b.top - 20 && e.clientY < b.bottom + 20) { const rel = (e.clientX - b.left) / b.width; if (rel < 0.33) t.end = -1; else if (rel > 0.67) t.end = 1; }
  touches.set(e.pointerId, t);
  const s = IN[side]; s.on = true; s.x = s.y = 0; s.ang = null; s.turn = 0;   // cada dedo empieza de cero
  if (side === 'R') s.gas = !window.__MAN && R.state === 'walk' && WK.ph === 'drive' && Math.hypot(e.clientX - cx, e.clientY - cy) < rad * 1.25;   // al volante, pulsar el círculo es el gas; fuera de él, solo mirar
  $(side === 'L' ? 'stL' : 'stR').classList.add('on');
  if (abs || t.end) moveStick(t, e);
});
addEventListener('pointermove', e => { const t = touches.get(e.pointerId); if (t) moveStick(t, e); });
const endTouch = e => {
  const t = touches.get(e.pointerId); if (!t) return; touches.delete(e.pointerId);
  const s = IN[t.side]; s.on = false; s.x = s.y = 0; s.relEv = true; s.gas = false; if (t.side === 'M') return;
  $(t.side === 'L' ? 'stL' : 'stR').classList.remove('on');
};
addEventListener('pointerup', endTouch); addEventListener('pointercancel', endTouch);
addEventListener('keydown', e => {
  if (e.repeat || !window.__game) return;   // mientras se carga (escribiendo tu nombre), las teclas aún no hacen nada
  IN.kb[e.code] = true;
  if (e.code === 'KeyX' && WK.ph === 'drive' && CAR.K.roca && R.state === 'walk' && !GAME.paused) TREPA.cambia();
  if (e.code === 'KeyC') nextCam();
  if (e.code === 'KeyP') togglePause();
  if (e.code === 'KeyM') toOpenSea();
  if (e.code === 'KeyB') toBeach();
  if (e.code === 'KeyV') toJeep();
  if (e.code === 'KeyL') IN.kbLoop = true;
  if (e.code === 'Enter' && R.state === 'fallen') getUp();
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
});
addEventListener('keyup', e => { IN.kb[e.code] = false; if (e.code === 'Space') IN.kbRel = true; });
function readSticks() {
  const k = IN.kb;
  const b = IN.btn;
  const S = {
    L: { x: IN.L.x, y: -IN.L.y, on: !!b.grab || !!k.KeyG },   // barra: x mueve la cometa, y es la potencia
    C: IN.R.y,                                                  // mando derecho: abajo ceñir más (hacia el viento), arriba ceñir menos
    R: { x: 0, y: 0, hold: !!b.jump || !!k.Space, rel: false, circle: b.loopEv || IN.kbLoop },   // salto y trucos
  };
  const fl = !RUMBO.navega();   // con los mandos de rumbo.js, las flechas llevan la tabla y A y D la cometa
  if (k.KeyA || fl && k.ArrowLeft) S.L.x = -1; if (k.KeyD || fl && k.ArrowRight) S.L.x = 1; if (k.KeyR) S.L.y = 1; if (k.KeyF) S.L.y = -1;
  if (k.ArrowUp) S.C = 1; if (k.ArrowDown) S.C = -1;
  S.SX = IN.R.x; if (k.ArrowLeft) S.SX = -1; if (k.ArrowRight) S.SX = 1;   // surfeando la ola: izquierda o derecha de la pantalla
  if (b.back || k.KeyW) S.R.y = 1; if (b.front || k.KeyS) S.R.y = -1; if (b.spinL || k.KeyQ) S.R.x = -1; if (b.spinR || k.KeyE) S.R.x = 1;
  S.R.rel = (b.jumpRel || IN.kbRel) && R.charge > 0.06;
  b.jumpRel = b.loopEv = false; IN.R.relEv = IN.L.relEv = false; IN.kbRel = false; IN.R.circleEv = 0; IN.kbLoop = false;
  if (!GAME.running) return { L: { x: 0, y: 0 }, C: 0, R: { x: 0, y: 0 } };
  return S;
}
// en el menú navega solo, a un descuartelar, sin acercarse a la costa
function autopilot() {
  const F = WIND.F, phi = Math.atan2(F.z, F.x);
  if (R.state === 'fallen') { if (R.fallT > 2) getUp(); return { L: { x: 0, y: 0 }, C: 0, R: { x: 0, y: 0 } }; }
  let s = R.s;
  const want = sd => { const h = phi + sd * 100 * DEG; return Math.sin(h); };   // componente z del rumbo
  if (R.x < 560 || R.x > 1600 || R.z < -900 || groundH(R.x, R.z) > -1) { R.x = 900; R.z = -40; }   // siempre frente a la playa del Puerto
  if (R.x > 1350 && Math.cos(phi + s * 100 * DEG) > 0) s = -s;
  if (R.x < 760 && Math.cos(phi + s * 100 * DEG) < 0) s = -s;
  if (R.z > shoreZ(R.x) - 130 && want(s) > 0 && want(-s) < want(s)) s = -s;      // hacia el mar
  if (R.z < shoreZ(R.x) - 520 && want(s) < 0 && want(-s) > want(s)) s = -s;      // hacia la costa
  return { L: { x: 0, y: 0.1 }, C: 0, want: s, R: { x: 0, y: 0 } };
}
// dibujo de los sticks
function stickSVG(words, knob) {
  const chev = rot => `<path d="M-7,-62 L0,-69 L7,-62" transform="rotate(${rot})" />`;
  return `<svg viewBox="-70 -70 140 140" aria-hidden="true"><circle r="66" class="rim"/>${chev(0)}${chev(90)}${chev(180)}${chev(270)}
    <text x="0" y="-41">${words[0]}</text><text x="44" y="-18">${words[1]}</text><text x="0" y="49">${words[2]}</text><text x="-44" y="-18">${words[3]}</text></svg><i class="knob">${knob}</i>`;
}
// la barra de la cometa: puño rojo (izquierda) y azul (derecha), líneas hacia arriba y el chicken loop
$('stL').innerHTML = `<svg viewBox="-110 -62 220 124" aria-hidden="true"><rect class="rim" x="-106" y="-58" width="212" height="116" rx="22"/>
  <text x="0" y="-44">SOLTAR</text><text x="84" y="-26">COMETA ▶</text><text x="0" y="52">TIRAR · POTENCIA</text><text x="-84" y="-26">◀ COMETA</text>
  <g id="barG"><path class="ln" d="M-74,0 L-14,-60 M74,0 L14,-60 M-5,0 L-3,-60 M5,0 L3,-60"/>
  <rect class="bar" x="-80" y="-5" width="160" height="10" rx="5"/><rect x="-80" y="-5" width="30" height="10" rx="5" fill="#ff5a4e"/>
  <rect x="50" y="-5" width="30" height="10" rx="5" fill="#2a8bff"/><circle cx="0" cy="13" r="7" class="loop"/></g></svg><i class="knob"></i>
  <svg class="wkS" viewBox="-70 -70 140 140" aria-hidden="true"><circle r="62" class="rim"/><path d="M-7,-46 L0,-53 L7,-46 M-7,46 L0,53 L7,46 M-46,-7 L-53,0 L-46,7 M46,-7 L53,0 L46,7"/><text id="wkTxt" y="-28">ANDAR</text><circle id="wkKnob" r="20"/></svg>`;
$('stR').innerHTML = stickSVG(['CEÑIR −', '', 'CEÑIR +', ''], '');
// botones: salto (o pump) y, en el aire, los trucos; se mantienen pulsados
for (const el of document.querySelectorAll('#bJump, #bExit, #bMano, #tricks button')) {
  const t = el.dataset.t, on = e => { e.preventDefault(); IN.btn[t] = true; if (t === 'loop') IN.btn.loopEv = true; el.classList.add('on'); };
  const off = () => { if (IN.btn[t] && t === 'jump') IN.btn.jumpRel = true; IN.btn[t] = false; el.classList.remove('on'); };
  if (t === 'jump') el.addEventListener('pointerdown', () => VID.toque());   // muchos toques seguidos: puñetazos
  el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('pointerleave', off);
}
{ const el = $('stR'); let d = null; el.addEventListener('pointerdown', e => { d = [e.clientX, e.clientY, performance.now()]; }); el.addEventListener('pointerup', e => { if (d && performance.now() - d[2] < 260 && Math.hypot(e.clientX - d[0], e.clientY - d[1]) < 14) VID.toque(); d = null; }); }   // también tocando el círculo de mirar
function drawSticks() {
  const dv = R.state === 'walk' && WK.ph === 'drive' && (CAR.K.bike && !CAR.K.pie ? 2 : 1); if (dv !== drawSticks.dv) {
    drawSticks.dv = dv; $('hud').classList.toggle('drive', !!dv); IN.btn.exit = false; if (dv) IN.btn.jump = false; if (!dv) IN.R.gas = false; $('stR').querySelector('.knob').textContent = dv ? 'GAS' : ''; { const tx = $('stR').querySelectorAll('text'); tx[0].textContent = dv ? 'ACELERAR' : R.state === 'walk' ? '' : 'CEÑIR −'; tx[2].textContent = dv === 2 ? 'CABALLITO' : R.state === 'walk' ? 'MIRAR' : 'CEÑIR +'; }
  }
  if (dv) { $('stR').classList.toggle('gas', PED.gas > 0); }
  const wk = R.state === 'walk', sup = !wk && GAME.mode === 'sup'; $('hud').classList.toggle('sup', sup); if (sup) { $('wkKnob').setAttribute('transform', `translate(${(IN.L.x * 34).toFixed(1)} ${(-IN.L.y * 34).toFixed(1)})`); { const e = foilE(), a = e ? 'GIRAR' : R.sw ? 'SURFEAR' : 'REMAR', b = e ? 'GAS' : R.sw ? R.sw.pad ? 'REMO' : R.sw.air ? 'AGARRE' : R.sw.tk > 0.5 ? 'SALIR' : 'SALTO' : R.otra > 0 ? 'OTRA OLA' : 'SPRINT'; if ($('wkTxt').textContent !== a) $('wkTxt').textContent = a; if ($('bJump').textContent !== b) $('bJump').textContent = b; } $('bJump').classList.remove('take'); $('hud').classList.remove('walk', 'auto', 'inAir', 'sube', 'pasaj'); drawSticks.wk = false; drawSticks.sb = ''; return; }
  if (wk !== drawSticks.wk) {
    if (!wk) { drawSticks.sb = ''; $('hud').classList.remove('sube', 'pasaj'); }   // navegando no hay nada a lo que subirse
    drawSticks.wk = wk; $('hud').classList.toggle('walk', wk); const tx = $('stR').querySelectorAll('text'); ['CEÑIR −', '', 'CEÑIR +', ''].forEach((w, i) => { tx[i].textContent = wk ? [dv ? 'ACELERAR' : '', '', 'MIRAR', ''][i] : w; });
  }
  if (wk) {
    $('stR').querySelector('.knob').style.transform = `translate(${(IN.R.x * 40).toFixed(1)}px, ${(-IN.R.y * 40).toFixed(1)}px)`;
    $('wkKnob').setAttribute('transform', `translate(${(IN.L.x * 34).toFixed(1)} ${(-IN.L.y * 34).toFixed(1)})`); $('hud').classList.toggle('auto', AUTO() || PL.on && PL.s !== 'top'); const F = ficha(), lb = F && actTexto(F.mando) || (F && F.mando === '' ? '' : 'ANDAR'); { const kt = WK.ph === 'pesca' ? PES.on.seat ? 3 : 1 : WK.ph !== 'ketch' ? 0 : KET.on.seat ? 3 : KET.on.sails ? 2 : 1; if (kt !== (drawSticks.kt || 0)) { drawSticks.kt = kt; $('stR').querySelector('.knob').textContent = ['', 'MOTOR', 'ESCOTA', ''][kt]; const tx = $('stR').querySelectorAll('text'); tx[0].textContent = ['', 'MÁS', 'CAZAR', ''][kt]; tx[2].textContent = ['MIRAR', 'MENOS', 'SOLTAR', 'MIRAR'][kt]; } } if ($('wkTxt').textContent !== lb) $('wkTxt').textContent = lb;
    $('bJump').style.setProperty('--c', 0); const pas = !!(F && F.pasajero), sb = F && F.bajar ? actTexto(F.bajar) : ANU() ? 'CANCELAR' : PL.on || WK.ph !== 'free' ? '' : WK.ps ? SH.letrero(WK.ps) : WK.ns ? 'SUBIR A LA CAMILLA' : WK.ky ? 'COGER EL KAYAK' : WK.car ? CAR.K.ski ? CAR.K.nm ? 'COGER ' + CAR.K.nm : 'COGER LA MOTO' : (VID.rol() !== 'poli' && (polOcc(CAR) || CAR.ctl && !CAR.fuera) ? 'ROBAR EL ' : CAR.tra ? CAR.onT ? 'QUITAR ' + CAR.K.art + ' ' : CAR.K.art === 'LA' ? 'SUBIR A LA ' : 'SUBIR AL ' : VUELCO.tumbado(CAR) ? 'DARLE LA VUELTA AL ' : CAR.K.art === 'LA' ? 'SUBIR A LA ' : 'SUBIR AL ') + CAR.K.n : window.__VAL && VALLAS.mira() ? 'SALTAR LA VALLA' : window.__CUC && CUCANA.letrero() || window.__MUR && MURO.letrero() || window.__PTI && PESTI.letrero() || (window.__BRI ? BRINCO.letrero() : '');
    if (sb !== drawSticks.sb) { if (!sb || !drawSticks.sb) IN.btn.exit = false; drawSticks.sb = sb; if (sb) $('bExit').textContent = sb; $('hud').classList.toggle('sube', !!sb); $('hud').classList.toggle('pasaj', pas); }
    const w = PL.on ? PL.edge !== null ? 'SALTAR AL AGUA' : 'CORRER' : dv ? PED.stop && !PED.gas ? 'ATRÁS' : 'FRENAR' : WK.near ? 'COGER MATERIAL' : WK.item ? { kite: 'COGER KITE', wing: 'COGER WING', sup: isSurf(WK.item.id) ? 'COGER TABLA' : isFoilE(WK.item.id) ? 'COGER ELECTROFOIL' : 'COGER PÁDEL' }[WK.item.m] : WK.col ? WK.col.q : WK.obj && WK.ph === 'free' ? 'COGER' : F && F.accion ? actTexto(F.accion) : 'CORRER'; if ($('bJump').textContent !== w) $('bJump').textContent = w; $('bJump').classList.toggle('take', !dv && !pas && !!(PL.on && PL.edge !== null || WK.near || WK.item || WK.col || WK.obj && WK.ph === 'free')); return;
  }
  $('hud').classList.remove('auto'); $('bJump').classList.remove('take');
  $('stR').querySelector('.knob').style.transform = `translate(${(IN.R.x * 40).toFixed(1)}px, ${(-IN.R.y * 40).toFixed(1)}px)`;
  const bx = IN.L.on ? IN.L.x : IN.kb.KeyA ? -1 : IN.kb.KeyD ? 1 : 0, by = IN.L.on ? IN.L.y : 0;
  $('barG').setAttribute('transform', `translate(0 ${(-by * 22).toFixed(1)}) rotate(${(bx * 26).toFixed(1)})`);
  $('hud').classList.toggle('inAir', R.state === 'air');
  const surfing = (R.surf || 0) > 0.5;
  if (surfing !== drawSticks.surf) {
    drawSticks.surf = surfing; const tx = $('stR').querySelectorAll('text');
    if (tx.length > 3) { tx[1].textContent = surfing ? 'SURF ▶' : ''; tx[3].textContent = surfing ? '◀ SURF' : ''; }
    $('stR').classList.toggle('surf', surfing);
  }
  $('bJump').style.setProperty('--c', R.charge.toFixed(2));
  // en wing el botón es PUMP despacio y SALTO cuando vas volando o planeando rápido
  const kn = GAME.mode === 'wing' && !(R.foilOn || R.v > 5) ? 'PUMP' : 'SALTO';
  if ($('bJump').textContent !== kn) $('bJump').textContent = kn;
}
// ceñir va arriba y abajo en las dos amuras: no hay que recolocar nada
function stickWords() {}
