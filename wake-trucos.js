'use strict';
// =====================================================================================
//  LOS TRUCOS: qué agarre es según hacia dónde va el dedo, cuánto vale cada truco y cómo se llama.
//  Lo usa solo wake.js, que le pasa lo que necesita: ahí dentro R, IN, CAM… son los del wake, no los del resto del juego.
// =====================================================================================
const WAKE_TRUCOS = () => {
// ---- grabs: dirección del stick → grab (mostrado heelside con el pie izquierdo delante; toeside y switch los cambian)
function grabFor(x, y, swap) {
  if (Math.hypot(x, y) < 0.5) return null;
  let g = Math.abs(y) > Math.abs(x) ? (y > 0 ? 'indy' : 'stale') : (x < 0 ? 'nose' : 'tail');
  if (swap) g = { indy: 'stale', stale: 'indy', nose: 'tail', tail: 'nose' }[g];
  return g;
}
const GRAB_NAME = { indy: 'Indy', mute: 'Mute', melon: 'Melon', nose: 'Nose', tail: 'Tail', stale: 'Stalefish', japan: 'Japan Air', method: 'Method', fashion: 'Fashion Air' };
const OTHER_NAME = { indy: 'Canadian Bacon', nose: 'Crail', tail: 'Seatbelt', stale: 'Roast Beef' };
// el botón GRAB (el de OLLIE en el aire) elige uno de estos cada salto, al azar
const BTN_GRABS = ['indy', 'mute', 'melon', 'stale', 'nose', 'tail', 'method', 'japan', 'indy', 'method'];
function grabLabel(a) {
  const g = a.grabFirst; if (!g) return '';
  let n = a.other && OTHER_NAME[g] ? OTHER_NAME[g] : GRAB_NAME[g];
  if (a.tweak) n += ' ' + a.tweak;
  return n;
}
// dificultad de cada cosa (para los puntos y para llenar el Banger)
function trickValue(a, halfTurns, flips) {
  let v = a.kind === 'kicker' ? 180 : a.kind === 'wake' ? 100 : (a.kind === 'ollie' ? 30 : 15);
  v += Math.abs(halfTurns) * 120;
  if (flips) v += (a.flipKind === 'tip' ? 600 : 480) * (Math.abs(flips) === 1 ? 1 : Math.abs(flips) === 2 ? 1.9 : 2.8);
  if (a.didRaley) v += 380;
  if (a.sbend) v += 900;
  if (a.whirly) v += 500;
  if (flips && halfTurns) v += 280;                 // mobe: spin e invert a la vez
  if (a.rewound) v += 200;
  if (a.grabFirst) v += 100 + Math.min(a.grabT, 1.5) * 120 + (a.tweak ? 80 : 0);
  if (a.other) v *= 1.12;
  if (a.wrapped) v *= 0.94;                         // un wrapped start resta un 6 %
  if (a.du) v *= 1.3;
  return v;
}
function trickName(a, halfTurns, flips, deg) {
  const edge = a.toe ? 'TS' : 'HS', g = grabLabel(a);
  let n = '';
  if (a.sbend) n = 'S-Bend' + (deg === 180 ? ' to Blind' : deg === 360 ? ' Back 3' : '');
  else if (a.whirly) n = deg > 360 ? `Whirly ${deg}` : 'Whirlybird';
  else if (a.didRaley) n = 'Raley' + (deg ? ` ${deg}` : '');
  else if (flips) {
    const mult = Math.abs(flips) === 2 ? 'Double ' : Math.abs(flips) === 3 ? 'Triple ' : '';
    if (halfTurns && a.flipName === 'Backroll' && deg === 360) n = mult + 'Back Mobe';
    else if (halfTurns && a.flipName === 'Front Roll' && deg === 360) n = mult + 'Front Mobe';
    else n = mult + a.flipName + (deg ? (deg === 180 ? ' to Blind' : ` ${deg}`) : '');
  } else if (a.rewound) n = `${edge} Rewind`;
  else if (deg) n = `${edge} ${a.spinDir > 0 ? 'FS' : 'BS'} ${deg}`;
  else if (g) n = '';
  else n = a.kind === 'ollie' ? 'Ollie' : a.kind === 'kicker' ? 'Kicker Air' : (a.kind === 'wake' ? `${edge} Air` : 'Hop');
  if (a.wrapped && !a.whirly) n = 'Wrapped ' + n;
  if (g) n = (n ? n + ' ' : '') + g;
  if (a.du) n = 'Double Up ' + n;
  return n.trim();
}
  return { trickName, trickValue, grabFor, BTN_GRABS, GRAB_NAME };
};
