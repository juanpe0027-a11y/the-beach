'use strict';
// =====================================================================================
//  LOS MANDOS DEL WAKE: los dos círculos (con sus vueltas y toques) y las teclas, y cómo se dibujan.
//  Lo usa solo wake.js, que le pasa lo que necesita: ahí dentro R, IN, CAM… son los del wake, no los del resto del juego.
// =====================================================================================
const WAKE_MANDOS = ({ $, waking, RIDER, getUp }) => {
const mkStick = () => ({ x: 0, y: 0, on: false, t0: 0, maxR: 0, ang: null, turn: 0, tapEv: false, circleEv: 0 });
const IN = { L: mkStick(), R: mkStick(), kb: {}, seq: [] };
const STICK_R = 56;
const touches = new Map();
function stickTouchStart(side, x, y) {
  const s = IN[side];
  s.on = true; s.x = 0; s.y = 0; s.t0 = performance.now(); s.maxR = 0; s.ang = null; s.turn = 0; s.circled = false;
  $(side === 'L' ? 'stL' : 'stR').classList.add('on');
}
function stickTouchEnd(side) {
  const s = IN[side];
  if (performance.now() - s.t0 < 240 && s.maxR < 0.45) s.tapEv = true;   // toque corto = «tap»
  s.relEv = { x: s.x, y: s.y, circled: s.circled };                       // al soltar (el pop con el stick derecho)
  s.on = false; s.x = 0; s.y = 0; s.ang = null; s.turn = 0;
  $(side === 'L' ? 'stL' : 'stR').classList.remove('on');
}
// cada vuelta: el ángulo acumulado con el stick fuera; media vuelta = evento de círculo
function trackCircle(s) {
  const r = Math.hypot(s.x, s.y); s.maxR = Math.max(s.maxR, r);
  if (r > 0.55) {
    const a = Math.atan2(s.y, s.x);
    if (s.ang !== null) { let d = a - s.ang; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; s.turn += d; }
    s.ang = a;
    if (Math.abs(s.turn) >= Math.PI * 0.92) { s.circleEv = Math.sign(s.turn); s.turn = 0; s.circled = true; }
  } else if (r < 0.3) { s.ang = null; s.turn = 0; }
}
function moveStick(t, e) {
  let dx = (e.clientX - t.x0) / t.rad, dy = -(e.clientY - t.y0) / t.rad;
  const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
  if (l < 0.3) { dx = 0; dy = 0; }                       // el centro (OLLIE) no apunta a ningún truco
  IN[t.side].x = dx; IN[t.side].y = dy; trackCircle(IN[t.side]);
}
function readSticks() {
  if (!waking()) return { L: { x: 0, y: 0, tap: false, circle: 0 }, R: { x: 0, y: 0, tap: false, circle: 0, hold: false, rel: null } };
  if (false) {   // intro: carvea solo, suave, sin saltar
    if (RIDER.state === 'fallen' && RIDER.fallT > 2) getUp();
    return { L: { x: Math.sin(GAME.t * 0.32) > 0.2 ? 0.75 : Math.sin(GAME.t * 0.32) < -0.2 ? -0.75 : 0, y: 0, tap: false, circle: 0 }, R: { x: 0, y: 0, tap: false, circle: 0, hold: false, rel: null } };
  }
  const k = IN.kb, air = RIDER.state === 'air';
  const L = { x: IN.L.x, y: IN.L.y, tap: IN.L.tapEv, circle: IN.L.circleEv };
  const R = { x: IN.R.x, y: IN.R.y, tap: IN.R.tapEv, circle: IN.R.circleEv, hold: IN.R.on || !!k.Space, rel: IN.R.relEv || null };
  IN.L.tapEv = IN.R.tapEv = false; IN.L.circleEv = IN.R.circleEv = 0; IN.L.relEv = IN.R.relEv = null;
  // Espacio = el centro del stick derecho: mantener agacha, soltar salta
  if (k.Space) prevSpace = true; else if (prevSpace) { prevSpace = false; R.rel = { x: 0, y: k.KeyR ? -1 : 0, circled: false }; }
  // Riding: ← → carvean (soltar la flecha = pop) · Espacio ollie. Grabs: G (+ flechas para el tweak), O la otra mano
  if (!air) { if (k.ArrowLeft) L.x = -1; if (k.ArrowRight) L.x = 1; if (k.ArrowUp) L.y = 1; if (k.ArrowDown) L.y = -1; }
  if (air && k.KeyG) {
    L.y = 1; L.x = 0;                                   // G solo = Indy
    if (k.ArrowUp) { L.y = 1; L.x = 0; } if (k.ArrowDown) { L.y = -1; L.x = 0; }
    if (k.ArrowLeft) { L.x = -1; L.y = 0; } if (k.ArrowRight) { L.x = 1; L.y = 0; }
  }
  if (k.KeyW) R.y = 1; if (k.KeyS) R.y = -1; if (k.KeyA) R.x = -1; if (k.KeyD) R.x = 1;
  if (k.KeyR) { R.y = -1; R.x = 0; R.raleyKey = true; }
  if (IN.raleyBtn) R.raleyBtn = true;
  if (IN.kbSBend) { R.circle = 1; IN.kbSBend = false; }
  return { L, R };
}
let prevSpace = false;

// ---- dibujo de los sticks: aro con flechas y palabras, bola que sigue al dedo, aro de aterrizaje
function stickSVG(words) {
  const chev = (rot) => `<path d="M-7,-62 L0,-69 L7,-62" transform="rotate(${rot})" />`;
  return `<svg class="dirs" viewBox="-70 -70 140 140" aria-hidden="true">
    <circle r="66" class="rim"/><circle r="66" class="land" id="__land"/>
    ${chev(0)}${chev(90)}${chev(180)}${chev(270)}
    <text x="0" y="-41">${words[0]}</text><text x="44" y="4">${words[1]}</text><text x="0" y="49">${words[2]}</text><text x="-44" y="4">${words[3]}</text></svg>
    <i class="knob">${''}</i>`;
}
$('stL').innerHTML = stickSVG(['180', 'CARVE', 'MANUAL', 'CARVE']).replace('id="__land"', 'id="w_landL"');
$('stR').innerHTML = stickSVG(['SPIN', 'ROLL', 'SPIN', 'ROLL']).replace('id="__land"', 'id="w_landR"');
function drawSticks(S) {
  for (const [id, s] of [['stL', S.L], ['stR', S.R]]) {
    const k = $(id).querySelector('.knob'); k.style.transform = `translate(${(s.x * 40).toFixed(1)}px, ${(-s.y * 40).toFixed(1)}px)`;
  }
  $('stR').classList.toggle('armed', RIDER.armed);
  $('stL').classList.toggle('armed', RIDER.otherHand);
}
function setLandRing(frac, ok) {
  const c = $('landR'); if (!c) return;
  const L = 2 * Math.PI * 66;
  c.style.strokeDasharray = `${(L * clamp(frac, 0, 1)).toFixed(1)} ${L.toFixed(1)}`;
  c.style.stroke = ok ? 'var(--lima)' : 'rgba(255,255,255,.75)';
  c.style.opacity = frac > 0 ? 1 : 0;
}
  return { setLandRing, IN, readSticks, drawSticks, stickTouchEnd, touches, STICK_R, stickTouchStart, moveStick };
};
