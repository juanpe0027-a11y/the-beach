'use strict';
// =====================================================================================
//  LA POSTURA HACIENDO WAKE: cómo dobla las piernas, coge la maneta y agarra la tabla.
//  Lo usa solo wake.js, que le pasa lo que necesita: ahí dentro R, IN, CAM… son los del wake, no los del resto del juego.
// =====================================================================================
const WAKE_POSTURA = ({ RIDER, J }) => {
const DYN = { t: 0, absorb: 0, absVel: 0, tension: 0, spin: 0, air: 0, prevSH: 0, prevVs: 0, ropeL: null, bAngRel: null, raley: 0, hold: null, manual: 0, manualOne: 0 };
// sb: hacia qué lado de la tabla está la barca (+1 en regular, la punta; -1 en switch, la cola)
// manos: a ratos (al azar) va con una sola mano y la otra abierta para equilibrarse; y algunas veces, al aterrizar
// un giro, cae con la maneta por la espalda, la otra mano la coge por detrás y la vuelve a traer delante
const HANDS = { one: 0, target: 0, side: 'F', next: 9, back: null };
function updateHands(dt) {
  const R = RIDER, H = HANDS;
  const busy = R.state !== 'ride' || R.charging || R.grind || R.manualT || !GAME.running;
  if (H.back) { H.back.t += dt; if (H.back.t > 2.5 || R.state !== 'ride') H.back = null; H.target = 0; }
  else if (busy) H.target = 0;
  else if ((H.next -= dt) <= 0) {
    if (H.target) { H.target = 0; H.next = rnd(3, 7); }
    else if (rnd() < 0.8) { H.target = 1; H.side = rnd() < 0.85 ? 'F' : 'B'; H.next = rnd(4, 9); }
    else H.next = rnd(3, 6);
  }
  H.one = lerp(H.one, H.target, clamp(dt * 3, 0, 1));
}
function holdingHand() {   // qué mano lleva la maneta ahora: 'F', 'B' o null (las dos)
  const H = HANDS;
  if (H.back) { const t = H.back.t; return t < 1.1 ? H.back.hold : t < 2.15 ? (H.back.hold === 'F' ? 'B' : 'F') : null; }
  return H.one > 0.5 ? H.side : null;
}
// dónde va la mano en cada grab (en la tabla: +x punta, +z canto de los dedos, y arriba) y con qué mano (F delante, B detrás)
// Indy: mano de atrás, canto de los dedos entre los pies · Mute: mano de delante, dedos · Melon: delante, talones
// Stalefish: atrás, talones · Nose y Tail: las puntas
const GRAB_POS = {
  indy: [V3(0.02, 0.13, 0.21), 'B'], mute: [V3(0.1, 0.13, 0.21), 'F'], melon: [V3(0.06, 0.13, -0.21), 'F'], stale: [V3(-0.05, 0.13, -0.21), 'B'],
  nose: [V3(0.55, 0.14, 0.0), 'F'], tail: [V3(-0.55, 0.15, 0.0), 'B'],
};
// tabla tirada en el grab: se sube hacia la mano y se tuerce (punta arriba y de canto), aparte del cuerpo
const BOARD_TW = { on: false, q: new T.Quaternion(), off: V3() };
const twv = v => v.applyQuaternion(BOARD_TW.q).add(BOARD_TW.off);
function computePose(c, lean, grab, grabK, handleOn, raley = 0, sb = 1) {
  const D = DYN, ride = 1 - D.air;
  c = clamp(c + D.absorb + 0.1 * D.tension * ride, 0, 1);   // al cortar fuerte baja el culo y carga las piernas
  const tens = D.tension * ride, breathe = Math.sin(D.t * 2.1) * 0.008, chop = Math.sin(D.t * 3.3) * 0.012 * ride;
  const hy = lerp(0.93, 0.5, c) - Math.abs(lean) * 0.05;
  const hz = -0.06 - 0.1 * c + lean * 0.22;
  J.fF.set(0.27, 0.09, 0); J.fB.set(-0.27, 0.09, 0);
  J.toeF.set(0.3, 0.09, 0.16); J.toeB.set(-0.24, 0.09, 0.16);
  const kz = 0.1 + 0.25 * c + Math.max(0, lean) * 0.1, ky = lerp(0.5, 0.42, c);
  // la pierna de atrás lleva más peso: va algo más doblada y con la rodilla metida hacia dentro
  J.kF.set(0.29 + 0.07 * c * ride, ky + 0.015 * ride, kz + chop); J.kB.set(-0.26 - 0.09 * c * ride, ky - 0.02 * ride, kz + 0.03 * ride - chop);
  if (BOARD_TW.on) {   // pies con la tabla; rodillas arriba y abiertas (la pierna que se queda lejos sale estirada)
    for (const v of [J.fF, J.fB, J.toeF, J.toeB]) twv(v);
    const L = BOARD_TW.off.y;
    J.kF.set(J.fF.x * 0.85 + 0.04, J.fF.y + 0.34 - L * 0.35, J.fF.z + 0.2 + L * 0.25);
    J.kB.set(J.fB.x * 0.85 - 0.02, J.fB.y + 0.32 - L * 0.3, J.fB.z + 0.22 + L * 0.3);
  }
  // cadera algo atrasada respecto a la barca (+X): el rider se cuelga de la cuerda
  const hipBack = (0.07 + 0.08 * tens) * sb;
  const sway = (Math.sin(D.t * 0.83) * 0.018 + Math.sin(D.t * 1.9) * 0.008) * ride;
  J.hF.set(-hipBack + 0.11 + sway, hy, hz); J.hB.set(-hipBack - 0.11 + sway, hy, hz);
  // hombros abiertos hacia la barca al remolcar (los dos brazos a la vista); en el aire y en el grab, de lado, de cara a la ola
  const tw = lerp(0.85, 0.18, D.air * (grab && grabK > 0 ? 1 : 0.55));
  const fwd = lerp(0.04, 0.3, c) + Math.max(0, lean) * 0.12;
  J.ch.set((-0.16 - 0.06 * (1 - c) - 0.14 * tens) * sb, hy + lerp(0.45, 0.36, c) + breathe, hz + fwd);
  // grab: el pecho baja hacia la tabla y las rodillas suben (si no, la mano no llega y se queda en la rodilla)
  const GPi = grab && grabK > 0 ? GRAB_POS[grab] : null;
  if (GPi) {
    const sd = Math.sign(GPi[0].z), k = grabK;
    J.ch.y -= 0.12 * k; J.ch.z += 0.1 * sd * k; J.ch.x += GPi[0].x * 0.2 * k;
    J.hF.y -= 0.04 * k; J.hB.y -= 0.04 * k;
  }
  J.fw.set(Math.sin(tw) * sb, 0, Math.cos(tw)).normalize();
  const sl = V3(Math.cos(tw), 0, -Math.sin(tw) * sb).multiplyScalar(0.19);
  J.sF.copy(J.ch).add(sl).add(V3(0, 0.04, 0)); J.sB.copy(J.ch).sub(sl).add(V3(0, 0.04, 0));
  J.hd.copy(J.ch).add(V3((0.05 + 0.04 * tens) * sb + Math.sin(D.t * 0.7) * 0.02, 0.27, 0.03 + fwd * 0.2 + Math.sin(D.t * 0.43) * 0.015));
  // la maneta a la altura de la cadera delantera, hacia la barca
  // brazos: relajados y algo doblados con la maneta en la cadera; estirados al tirar la cuerda en el corte;
  // al despegar recoge la maneta hacia la cadera (pullIn) y en el aire la lleva baja y pegada
  const pull = 0.44 + 0.16 * tens - 0.25 * D.spin - 0.14 * (D.pullIn || 0) - 0.06 * D.air * (1 - D.spin);
  J.handle.set(pull * sb, hy - 0.05 + 0.1 * D.spin, hz + 0.22 + fwd * 0.4 - 0.08 * D.spin);
  J.aF.copy(J.handle).add(V3(0, 0, -0.1)); J.aB.copy(J.handle).add(V3(0, 0, 0.1));
  if (grab && grabK > 0) {
    const GP = GRAB_POS[grab];
    if (GP) {
      const hand = GP[1] === 'F' ? J.aF : J.aB, tgt = GP[0].clone(); if (BOARD_TW.on) twv(tgt);
      hand.lerp(tgt, grabK);
      J.handle.lerp(V3(0.68 * sb, J.ch.y - 0.04, J.ch.z + 0.05), grabK);   // brazo de la cuerda estirado, a la altura del hombro
      if (GP[1] === 'F') J.aB.copy(J.handle); else J.aF.copy(J.handle);
    }
  }
  if (handleOn && !(grab && grabK > 0) && D.air < 0.5) {
    // brazo libre: estirado y hacia atrás, lejos de la barca (como en el vídeo), con un leve balanceo
    // suelto y algo doblado, colgando junto al cuerpo y balanceándose (al cortar se abre para equilibrarse)
    const H = HANDS, open = 0.2 * tens, free = k => k === 'F' ? V3().copy(J.sF).add(V3(0.14 * sb, -0.36 + open + Math.sin(D.t * 1.3) * 0.03, 0.3))
                                           : V3().copy(J.sB).add(V3((-0.26 - open) * sb, -0.4 + open * 1.2 + Math.sin(D.t * 1.1) * 0.04, 0.12 + Math.sin(D.t * 0.9) * 0.03));
    if (H.back) {
      const t = H.back.t, A = H.back.hold, O = A === 'F' ? 'B' : 'F', aA = 'a' + A, aO = 'a' + O;
      const back = V3(0.04 * sb, hy + 0.04, hz - 0.2), front = J.handle.clone();
      const toFront = ss(clamp((t - 1.6) / 0.7, 0, 1));
      J.handle.lerpVectors(back, front, toFront);
      // A: la lleva por detrás hasta que la coge la otra; se abre y al final vuelve a la maneta
      const relA = ss(clamp((t - 1.15) / 0.35, 0, 1)), backA = ss(clamp((t - 2.0) / 0.4, 0, 1));
      J[aA].lerpVectors(J.handle, free(A), relA * (1 - backA));
      if (t > 2.0) J[aA].lerpVectors(free(A), V3().copy(J.handle).add(V3(0, 0, A === 'F' ? -0.1 : 0.1)), backA);
      // O: abierta para equilibrarse, va a buscarla por la espalda y se la trae delante
      const grabO = ss(clamp((t - 0.85) / 0.35, 0, 1));
      J[aO].lerpVectors(free(O), V3().copy(J.handle).add(V3(0, 0, t > 2.0 ? (O === 'F' ? -0.1 : 0.1) * backA : 0)), grabO);
      // codos hacia fuera y hacia atrás cuando la mano va por la espalda
      H.backElbow = 1 - toFront;
    } else if (H.one > 0.01) {
      const hold = 'a' + H.side, fr = H.side === 'F' ? 'B' : 'F';
      J.handle.lerp(V3(J.hF.x + 0.14 * sb, hy + 0.03, hz + 0.15), 0.45 * H.one);   // con una mano, la maneta pegada a la cadera de delante
      J[hold].lerp(J.handle, H.one);
      J['a' + fr].lerp(free(fr), H.one);
      H.backElbow = 0;
    } else H.backElbow = 0;
  } else HANDS.backElbow = 0;
  if (!handleOn) { J.aF.copy(J.sF).add(V3(0.1, -0.45, 0.25)); J.aB.copy(J.sB).add(V3(-0.15, -0.4, 0.3)); }
  // ---- en el aire la maneta apunta siempre a la barca (la cuerda tira de ella). Al girar, en el cuerpo da la vuelta
  //      a la cintura: con el pecho hacia la barca va delante con las dos manos; con la espalda hacia la barca va pegada
  //      a la espalda, las dos manos se juntan detrás y una se la pasa a la otra (el paso de maneta de los 360)
  D.hold = null;
  const RL = D.ropeL;
  if (RL && handleOn && D.air > 0.01 && !(grab && grabK > 0)) {
    const k = ss(D.air), rk = ss(clamp(D.raley, 0, 1));
    // ángulo de la cuerda por el lado de la espalda (0 = hacia la punta de delante, 90° = la espalda justo hacia la barca)
    //  (medido desde cómo salió: de talones la cuerda ya va algo por detrás y eso no es un paso de maneta)
    const bAng = D.bAngRel !== null ? D.bAngRel : Math.atan2(-RL.z, RL.x * sb);
    // la cuerda «como si hubiera salido recto»: las manos y la maneta siguen el giro del cuerpo desde el despegue
    const hz0 = Math.hypot(RL.x, RL.z), RV = V3(hz0 * Math.cos(bAng) * sb, RL.y, -hz0 * Math.sin(bAng));
    const behind = ss(clamp((bAng - 0.72) / 0.45, 0, 1)) * ss(clamp((2.42 - bAng) / 0.45, 0, 1)), vert = clamp(Math.abs(RV.y) * 1.4, 0, 1);
    const cx0 = (J.hF.x + J.hB.x) / 2, r = lerp(lerp(clamp(pull, 0.3, 0.5), 0.26, behind), 0.24, vert);
    const hp = V3(cx0, hy - 0.02, hz).addScaledVector(RV, r);
    hp.z += 0.18 * (1 - behind) * (1 - vert); hp.y += 0.04 * behind;
    if (rk > 0) {   // raley: los brazos estirados hacia la barca desde los hombros
      const shc = V3().addVectors(J.sF, J.sB).multiplyScalar(0.5).addScaledVector(RL, 0.62);
      hp.lerp(shc, rk);
    }
    J.handle.lerp(hp, k);
    const bar = V3(-RV.z, 0, RV.x).multiplyScalar(sb); if (bar.lengthSq() < 1e-4) bar.set(0, 0, 1); bar.normalize();
    const gF = V3().copy(J.handle).addScaledVector(bar, -0.1 * (1 - 0.6 * behind)), gB = V3().copy(J.handle).addScaledVector(bar, 0.1 * (1 - 0.6 * behind));
    // la mano del lado de la maneta la lleva; en medio (justo con la espalda a la barca) la llevan las dos: ahí se pasa
    const hF = lerp(1, clamp((RV.x + 0.15) / 0.3, 0, 1), behind * (1 - rk)), hB = lerp(1, clamp((0.15 - RV.x) / 0.3, 0, 1), behind * (1 - rk));
    const freeF = V3().copy(J.sF).add(V3(0.42, -0.3, 0.18)), freeB = V3().copy(J.sB).add(V3(-0.42, -0.3, 0.18));   // la libre, abierta para equilibrarse
    J.aF.lerp(V3().lerpVectors(freeF, gF, ss(hF)), k); J.aB.lerp(V3().lerpVectors(freeB, gB, ss(hB)), k);
    D.hold = hF > 0.5 && hB < 0.5 ? 'F' : hB > 0.5 && hF < 0.5 ? 'B' : null;
    HANDS.backElbow = Math.max(HANDS.backElbow || 0, behind * k);
  }
  // ---- raley: piernas estiradas hacia atrás (rodillas en línea con cadera y pies) y el cuerpo arqueado, la cabeza alta
  if (D.raley > 0.01 && handleOn) {
    const k = ss(clamp(D.raley, 0, 1));
    J.kF.lerp(V3().lerpVectors(J.hF, J.fF, 0.5).add(V3(0, 0, 0.02)), k); J.kB.lerp(V3().lerpVectors(J.hB, J.fB, 0.5).add(V3(0, 0, 0.02)), k);
    J.hF.y += 0.08 * k; J.hB.y += 0.08 * k;                       // cadera lejos de los pies: las piernas rectas
    J.hd.y += 0.02 * k;                                          // la cabeza levantada, mirando a la barca
  }
  // ---- manual: la cadera atrás sobre la cola y el pecho hacia delante (la tabla sube, el cuerpo no se tumba);
  //      a fondo, suelta la mano de atrás y la lleva estirada hacia atrás
  if (D.manual > 0.01 && handleOn) {
    const m = D.manual, fw = sb;
    J.hF.x -= 0.1 * fw * m; J.hB.x -= 0.1 * fw * m; J.hF.y -= 0.05 * m; J.hB.y -= 0.05 * m;
    J.ch.x += 0.36 * fw * m; J.hd.x += 0.46 * fw * m; J.sF.x += 0.36 * fw * m; J.sB.x += 0.36 * fw * m;
    J.kF.x += 0.06 * fw * m; J.kB.x += 0.03 * fw * m;
    J.handle.x += 0.3 * fw * m; J.aF.x += 0.3 * fw * m; J.aB.x += 0.3 * fw * m;
    if (D.manualOne > 0.01) {
      const o = D.manualOne, lead = fw > 0 ? 'F' : 'B', back = lead === 'F' ? 'B' : 'F';
      J['a' + lead].lerp(J.handle, o);
      const sh = J['s' + back];
      // el brazo libre, abierto hacia atrás a la altura del hombro para equilibrarse. El cuerpo está inclinado con la
      // tabla (la punta arriba), así que «atrás en horizontal» es hacia la cola y hacia arriba
      const ang = 0.62 * m;
      J['a' + back].lerp(V3(sh.x - 0.56 * Math.cos(ang) * fw, sh.y + 0.56 * Math.sin(ang) + 0.06, sh.z - 0.2), o);
      D.hold = lead;
    }
  }
  // codos: casi rectos cuando tira la cuerda, más doblados cuando está suelta o en los giros
  const bend = 0.04 - 0.03 * tens + 0.08 * D.spin;
  J.eF.lerpVectors(J.sF, J.aF, 0.5).add(V3(0, -bend, 0.05 + bend * 0.4)); J.eB.lerpVectors(J.sB, J.aB, 0.5).add(V3(0, -bend, 0.05 + bend * 0.4));
  if (HANDS.backElbow > 0.01) {   // mano por detrás: el codo sale hacia fuera y atrás (si no, el brazo atraviesa el cuerpo)
    const be = HANDS.backElbow;
    for (const k of ['F', 'B']) { if (J['a' + k].z < hz - 0.08) J['e' + k].add(V3((k === 'F' ? 0.12 : -0.12) * sb * be, 0.02 * be, -0.06 * be)); }
  }
}
  return { DYN, HANDS, updateHands, BOARD_TW, computePose, holdingHand, GRAB_POS };
};
