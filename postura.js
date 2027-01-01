'use strict';
// =====================================================================================
//  LA POSTURA del cuerpo navegando (J) y el vuelo de la cometa y del ala, con sus líneas.
// =====================================================================================
const J = {}; for (const k of ['hB', 'hF', 'kB', 'kF', 'fB', 'fF', 'ch', 'hd', 'sB', 'sF', 'eB', 'eF', 'aB', 'aF', 'fw', 'toeB', 'toeF']) J[k] = V3();
J.bar = V3(); J.barK = 0;   // dónde queda la barra si una mano la suelta, y cuánto manda
const WP = { C: V3(), X: V3(), Y: V3(), Z: V3(), m: new T.Matrix4() };
function computePose(t) {
  if (R.state === 'walk') { poseShore(t); return; }
  if (GAME.mode === 'sup') { poseSup(t); return; }
  J.gF = J.gB = 1; J.barK = 0;
  const m = GAME.mode, sb = Math.cos(R.yaw) >= 0 ? 1 : -1, pw = R.power;
  const air = R.state === 'air', fallen = R.state === 'fallen';
  const pull = fallen ? 0 : clamp(R.v / 10, 0, 1) * (0.4 + 0.6 * pw);
  let c = clamp(0.25 + 0.35 * R.charge + (air ? 0.35 : 0) + (fallen ? 0.6 : 0) + (R.air ? R.air.grab * 0.3 + (R.air.enc || 0) * 0.3 : 0), 0, 1);
  const ola = m === 'wing' && !air ? R.surf || 0 : 0, vivo = m === 'wing' && !air && !fallen ? 0.05 * Math.sin(t * 1.9) + 0.025 * Math.sin(t * 3.1) : 0;   // el foil sube y baja: las rodillas lo siguen
  const leanBack = m === 'wing' ? (0.72 + vivo) * pull * (1 - ola) : 0.35 + 0.65 * pull;   // con la cometa se cuelga del arnés hacia barlovento, bien tumbado
  if (m === 'wing') c = clamp(c + 0.14 * R.foil * (1 - ola) + 0.24 * ola + 1.3 * vivo, 0, 1);
  const wide = 0.28;
  J.fF.set(wide, 0.09, 0); J.fB.set(-wide, 0.09, 0);
  J.toeF.set(wide + 0.03, 0.09, J.fF.z + 0.15); J.toeB.set(-wide + 0.05, 0.09, J.fB.z + 0.15);
  const kl = m === 'kite' ? 1 : 0, hy = lerp(0.95, 0.58, c) - (0.06 + 0.16 * kl) * leanBack, hz = -0.05 - (0.28 + 0.12 * kl) * leanBack;
  const kz = 0.1 + 0.25 * c + (0.06 + 0.1 * kl) * leanBack, ky = lerp(0.52, 0.42, c) - 0.05 * kl * leanBack;
  J.kF.set(wide + 0.02, ky, J.fF.z + kz); J.kB.set(-wide + 0.02, ky, J.fB.z + kz);
  J.hF.set(0.11, hy, hz); J.hB.set(-0.11, hy, hz);
  if (m === 'wing') { const d = J[sb > 0 ? 'toeF' : 'toeB']; d.x += sb * 0.09; d.z -= 0.05; }   // el pie de delante, algo abierto hacia la proa
  const tw = m === 'wing' ? lerp(0.55, 1.12, ola) : 0.3;
  J.fw.set(Math.sin(tw) * sb, 0, Math.cos(tw)).normalize();
  J.ch.set(sb * 0.05, hy + 0.46 - 0.06 * kl * leanBack + Math.sin(t * 2.1) * 0.008, hz - (0.14 + 0.2 * kl) * leanBack + 0.06 + (m === 'wing' ? 0.06 : 0));
  const sl = V3(Math.cos(tw), 0, -Math.sin(tw) * sb).multiplyScalar(0.19);
  J.sF.copy(J.ch).add(sl).y += 0.04; J.sB.copy(J.ch).sub(sl).y += 0.04;
  J.hd.copy(J.ch).add(V3(sb * 0.07, 0.27, 0.04));
  if (ola > 0.01) for (const k of ['ch', 'sF', 'sB', 'hd']) { J[k].x += sb * (k === 'hd' ? 0.2 : 0.13) * ola; J[k].z += 0.1 * ola; J[k].y -= 0.04 * ola; }   // en la ola, el pecho hacia la proa
  if (m === 'kite' && air && R.air) TABF.aire(J, R.air, sb);
  // manos según el deporte
  if (m === 'kite') {
    const bz = 0.5 + 0.15 * (1 - pw);   // brazos casi estirados, la barra a la altura del pecho
    J.aF.copy(J.ch).add(V3(0.22, -0.02 + 0.1 * leanBack, bz)); J.aB.copy(J.ch).add(V3(-0.22, -0.02 + 0.1 * leanBack, bz));
  } else if (m === 'wing') {
    // el ala delante y por encima, con el borde de ataque hacia proa y la envergadura inclinada
    WP.C.copy(J.ch).add(V3(sb * 0.14, 0.24 - 0.1 * (1 - pw) + 0.08 * (R.surge || 0) + vivo, 0.7 - 0.2 * (R.surge || 0)));   // las manos a la altura del hombro, brazos casi estirados
    const af = RUMBO.alaFuera(); WP.C.x += sb * 0.3 * af;   // el ala se va hacia proa o hacia popa si no está en su sitio
    WP.Y.set(sb * Math.cos(0.26 - 0.26 * af), Math.sin(0.26 - 0.26 * af), 0.12).normalize();
    WP.X.set(sb * 0.1, 0.84, -0.52 + 0.3 * (1 - pw) + vivo); WP.X.addScaledVector(WP.Y, -WP.X.dot(WP.Y)).normalize();
    WP.Z.crossVectors(WP.X, WP.Y);
    if (WP.Z.z < 0) { WP.X.negate(); WP.Z.negate(); }   // el lado cóncavo (puntas y asas) mira al rider
    WP.m.makeBasis(WP.X, WP.Y, WP.Z); WING.g.quaternion.setFromRotationMatrix(WP.m); WING.g.position.copy(WP.C);
    // surfeando la ola: el ala arriba, flotando plana por detrás; la lleva la mano de atrás, por el tubo del borde de ataque
    const fk = R.surf || 0;
    if (fk > 0.01) {
      WP.Y.set(sb * 0.8, 0.14 + 0.05 * Math.sin(t * 2.7), 0.58).normalize(); WP.Z.set(0.05 * Math.sin(t * 1.9), 1, 0.05);
      WP.Z.addScaledVector(WP.Y, -WP.Z.dot(WP.Y)).normalize(); WP.X.crossVectors(WP.Y, WP.Z); WP.m.makeBasis(WP.X, WP.Y, WP.Z);
      const q = new T.Quaternion().setFromRotationMatrix(WP.m);
      WP.C.set(-sb * 0.32, 0.52 + 0.03 * Math.sin(t * 2.7), -0.16).add(J.ch); WP.X.set(0, 0.7, -0.03).applyQuaternion(q);
      WING.g.quaternion.slerp(q, fk); WING.g.position.lerp(V3().copy(WP.C).sub(WP.X), fk);
    }
    const hz2 = -WING.hz;   // las asas por el lado del rider
    for (const hm of WING.handles) hm.position.z = hz2;
    const WC = WING.g.position, hF = V3(0, 0.3, hz2).applyQuaternion(WING.g.quaternion).add(WC), hB = V3(0, -0.35, hz2).applyQuaternion(WING.g.quaternion).add(WC);
    if (sb > 0) { J.aF.copy(hF); J.aB.copy(hB); } else { J.aB.copy(hF); J.aF.copy(hB); }
    if (fk > 0.01) {
      const d = V3(sb * 0.4, -0.27 + 0.05 * Math.sin(t * 1.6), 0.2).add(J.ch);   // la de delante, suelta y doblada, para el equilibrio
      J[sb > 0 ? 'aF' : 'aB'].lerp(d, fk); J[sb > 0 ? 'aB' : 'aF'].lerp(WP.C, fk); J[sb > 0 ? 'gF' : 'gB'] = 1 - 0.7 * fk;
    }
  }
  if (R.air && R.air.grab > 0.01 && m !== 'sup') {   // grab: la mano al canto de la tabla. Cuál y dónde, en trucos.js; sin decirlo, la de atrás entre los pies
    riderRoot.updateMatrixWorld(true);
    const [, mano, largo, canto] = TRUCO.AGARRES[R.air.agK || 'indy'], k = R.air.grab, H = J[(mano === 'B') === (sb > 0) ? 'aB' : 'aF'];
    const g = body.worldToLocal(boardGroup.localToWorld(tmp.a.set(largo * sb, 0.12, canto * R.s)));
    if (R.air.agK && m === 'kite') TABF.agarre(J, k, g, canto, sb); else if (R.air.agK) agachaAgarre(k, g, canto, H); else { J.ch.y -= 0.12 * k;
      J.hd.y -= 0.1 * k; }
    H.lerp(g, k);
    if (m === 'kite' && R.air.agK) {   // la otra mano sigue en la barra, delante del pecho
      J.bar.copy(J.ch).add(tmp.b.set(0, 0.12, 0.4)); J.barK = k; const O = H === J.aF ? J.aB : J.aF;
        O.lerp(tmp.b.copy(J.bar).setX(J.bar.x + (O === J.aF ? 0.07 : -0.07)), k);
    }
  }
  if (fallen) { J.aF.copy(J.sF).add(V3(0.3, 0.1, 0.3)); J.aB.copy(J.sB).add(V3(-0.3, 0.1, 0.3)); }
  J.eF.lerpVectors(J.sF, J.aF, 0.5).add(V3(0.04, -0.07, 0.03)); J.eB.lerpVectors(J.sB, J.aB, 0.5).add(V3(-0.04, -0.07, 0.03));
  if (J.barK > 0) { TABF.codo(J.eF, J.sF, J.aF, 1, -0.4, -0.4); TABF.codo(J.eB, J.sB, J.aB, -1, -0.4, -0.4); }
  if (air && R.air && R.air.ra) RAL.cuerpo(J, R.air.ra);
  if (air && m === 'kite') TABF.pies(J, R.air && R.air.tf ? 1 - R.air.tf.f : 1);
  if (m === 'kite' && !fallen && !(R.air && (R.air.ra || R.air.tf))) { IMPULSO.cuerpo(J, R.air); if (R.air) RAL.previo(J, R.air); }
  if (air && R.air && R.air.tf) TABF.cuerpo(J, R.air.tf, t);
  if (m === 'kite' && R.pasa && R.state === 'ride') RAL.cuerpo(J, R.pasa);
}
// para llegar a la tabla no basta con estirar el brazo: se encoge, con las rodillas arriba y el pecho hacia el canto que agarra
function agachaAgarre(k, g, canto, H) {
  const baja = (J.hF.y - 0.4) * k, talon = canto < 0, hz = lerp(J.hF.z, talon ? -0.1 : -0.24, k), y0 = J.ch.y;
  for (const P of [J.hF, J.hB]) { P.y -= baja; P.z = hz; }
  J.kF.lerp(tmp.c.set(0.4, 0.52, 0.24), k); J.kB.lerp(tmp.c.set(-0.4, 0.52, 0.24), k);
  const dx = clamp((g.x - J.ch.x) * 0.55, -0.24, 0.24) * k, dy = (0.66 - J.ch.y) * k, dz = ((talon ? -0.1 : 0.08) - J.ch.z) * k;
  for (const P of [J.ch, J.sF, J.sB, J.hd]) { P.x += dx; P.y += dy; P.z += dz; }
  J.hd.z += (talon ? 0.1 : 0.04) * k;   // la cabeza, mirando hacia delante
  const otra = H === J.aF ? J.aB : J.aF, sube = (J.ch.y - y0) * 0.6;   // la otra mano sigue en la barra o en el ala, que baja un poco con él
  otra.y += sube; if (GAME.mode === 'wing') WING.g.position.y += sube;
}
function placeRider(t) {
  if (R.state === 'walk') { placeWalk(t); return; }
  const surfY = R.state === 'air' ? R.y : surfaceH(R.x, R.z, t);
  riderRoot.position.set(R.x, R.state === 'fallen' ? surfY - 0.75 : surfY, R.z);
  riderRoot.rotation.set(0, -R.h, 0);
  inner.position.y = -0.9 + (R.state === 'air' ? (R.foil > 0.5 ? 0 : 0) : FOIL_H * R.foil) + 0.02;
  if (R.state === 'air') inner.position.y = -0.88;
  if (GAME.mode === 'sup') { if (R.wipe > 0) inner.position.y -= 0.75 * Math.sin(Math.PI * clamp(R.wipe / 2, 0, 1)); else riderRoot.position.y += R.hop || 0; } { const pv = GAME.mode === 'sup' && R.sw ? R.pv : 0.9; trick.position.y = pv; inner.position.y += 0.9 - pv; }   // la altura va en la raíz: así los mortales giran sobre la tabla. R.pv: en la pared se inclina desde los pies y en el aire gira por la cintura
  if (R.state === 'fallen') { trick.rotation.set(0, 0, -0.5 * R.s * Math.min(1, R.fallT * 2), 'YXZ'); }
  else if (R.state === 'ride') {   // la tabla se inclina con el canto en los giros y con la tracción
    const ang = GAME.mode === 'sup' ? R.yr * 0.09 + 0.012 * Math.sin(t * 1.3) : -R.s * 0.12 * clamp(R.v / 10, 0, 1) * (GAME.mode === 'kite' ? 1 : 1.7 * (1 - (R.surf || 0))) + R.yr * 0.22 + (R.pasa ? RAL.vuelco() : 0) + IMPULSO.ang();   // se tumba con el giro
    if (GAME.mode === 'sup' && (R.sw || R.wipe > 0)) trick.rotation.set((R.tiltR || 0) + (R.sw ? (R.sw.ln || 0) * 0.92 : clamp((R.yr || 0) * 0.24, -0.62, 0.62)) + (R.wipe > 0 ? 3 * R.wipe : 0), R.spin || 0, (R.tiltP || 0) + (R.flip || 0), 'YXZ'); else { trick.rotation.set(ang, 0, IMPULSO.punta()); inner.position.y += IMPULSO.baja(); }
    if (foilE()) EFOIL.inclina(trick);
  }
  if (R.pasa) { trick.rotation.y += RAL.agua(clamp(t - (R.pasT ?? t), 0, 0.05)); trick.rotation.order = 'YXZ'; } R.pasT = t;
  body.rotation.y = R.yaw; bodyLie(body, surfB() ? surfLie(R.surf) : 0);
  computePose(t); TABF.tabla(boardGroup, body, R.air && R.air.tf); RAL.tabla(boardGroup, body, R.air && R.air.ra);
  EFOIL.enMano();
  riderRoot.updateMatrixWorld(true);
  // al caerse con el wing, el ala cae al agua y se queda flotando plana a sotavento, con las puntas en el agua
  if (GAME.mode === 'wing') {
    const dtp = clamp(t - (WING.tp ?? t), 0, 0.05); WING.tp = t;
    WING.fk = lerp(WING.fk || 0, R.state === 'fallen' ? 1 : 0, clamp(dtp * (R.state === 'fallen' ? 2.5 : 4), 0, 1));
    if (WING.fk > 0.002) {
      const D = WIND.D, wp = V3(R.x + D.x * 1.7, surfaceH(R.x + D.x * 1.7, R.z + D.z * 1.7, t) + 0.38, R.z + D.z * 1.7);
      const Zw = V3(0, 1, 0), Yw = V3(-D.x, 0, -D.z).normalize(), Xw = V3().crossVectors(Yw, Zw);
      const qW = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(Xw, Yw, Zw));
      const qB = body.getWorldQuaternion(new T.Quaternion()).invert();
      WING.g.position.lerp(body.worldToLocal(wp), WING.fk); WING.g.quaternion.slerp(qB.multiply(qW), WING.fk);
    }
  }
  if (HUMAN) poseHuman(HUMAN, J);
}

// ---- la cometa: posición en la ventana de viento, orientación y líneas a la barra
// la cometa ya colocada en su lado de la ventana (al empezar, sin cruzarla)
// ---- la cometa como una de verdad: vuela por la ventana de viento hacia donde apunta su morro.
//      La barra la hace girar (tirar de la izquierda = gira a la izquierda); al soltarla sigue recta,
//      llega al borde de la ventana y se queda ahí aparcada. En el centro corre y tira más.
//      Coordenadas de la ventana vistas con el viento a la espalda: kx = -1 izquierda … +1 derecha, el = altura (rad),
//      psi = hacia dónde apunta el morro (0 arriba, +π/2 a la derecha)
const sideOfS = s => { const F = WIND.F, h = Math.atan2(F.z, F.x) + s * 100 * DEG; return Math.sign(Math.cos(h) * WIND.E0.x + Math.sin(h) * WIND.E0.z) || 1; };
function snapKite() { const sd = sideOfS(R.s); KITE.kx = sd * 0.75; KITE.el = 0.55; KITE.psi = sd * 1.25; KITE.vk = 0; KITE.vx = KITE.vy = 0; KITE.qOk = false; KITE.e = 0.9; KITE.az = KITE.kx; KITE.side = sd; }
function kiteSteer(tx, tel) {   // piloto automático: gira el morro hacia un punto de la ventana
  return clamp(angDiff(KITE.psi, Math.atan2(tx - KITE.kx, (tel - KITE.el) / (Math.PI / 2))) * 2.2, -1, 1);
}
function updateKite(dt) {
  // el arnés, solo mientras lleva la barra: en la arena, sin cometa, se lo quita
  const lleva = GAME.mode === 'kite' && KITE.g.visible && (R.state !== 'walk' || WK.bar === 'hand' && !ficha());
  if (HUMAN && HUMAN.arnes) HUMAN.arnes.g.visible = lleva;
  if (GAME.mode !== 'kite') return;
  const D = WIND.D, E0 = WIND.E0, t = GAME.t, wk = R.state === 'walk';
  if (KITE.qSave) { KITE.g.quaternion.copy(KITE.qSave); KITE.qSave = null; }
  // ¿quién lleva la cometa? el jugador con la barra; al cargar el salto, en el aire, caído o en el menú, el piloto automático
  const sd = R.state === 'air' && R.air && R.air.lado || sideOfS(R.gybe || R.s);   // en el aire, el lado al que la ha cruzado
  let tilt = clamp(R.kiteIn || 0, -1, 1);
  if (!GAME.running) tilt = kiteSteer(sd * 0.7, 0.5 + 0.1 * Math.sin(t * 0.4));
  if (R.state === 'ride' && R.charge > 0.05) tilt = lerp(tilt, kiteSteer(KITE.kx * 0.3, 1.3), R.charge);
  if (R.state === 'air') tilt = R.air && R.air.t < 1.1 ? kiteSteer(sd * 0.2, 1.3) : kiteSteer(sd * 0.6, 0.7);
  if (R.state === 'fallen') tilt = kiteSteer(Math.sign(KITE.kx || 1) * 0.95, 0);
  if (wk) tilt = kiteSteer(WK.side ? sideOfS(WK.side) * 0.3 : KITE.kx * 0.4, 1.25);   // andando, arriba y quieta
  else if (R.leave > 0) tilt = kiteSteer(sideOfS(R.s) * 0.65, 0.6);           // al salir de la playa, a su lado
  KITE.tilt = lerp(KITE.tilt || 0, tilt, clamp(dt * 3, 0, 1));   // la barra entra poco a poco: sin tirones
  // giro del morro: progresivo con la barra; en el kiteloop da la vuelta entera
  KITE.psi += KITE.tilt * (1.8 + 0.5 * R.power) * dt;
  const pot = R.state === 'air' && GAME.running && (R.air && R.air.lp ? TRUCO.potencia() : RAL.potencia() || TRUCO.potencia());   // en los trucos con tirón la cometa baja delante y tira de frente
  if (KITE.loop > 0) { KITE.loop = Math.max(0, KITE.loop - dt / 1.3); KITE.psi += sd * TAU / 1.3 * dt; }
  // velocidad: corre en el centro de la ventana y se para en el borde
  const HP = Math.PI / 2, e0 = Math.hypot(KITE.kx, KITE.el / HP);
  const vmax = 1.5 * clamp(0.5 + 0.5 * WIND.knNow / 16, 0.6, 1.4);
  // en el borde no puede seguir hacia fuera, pero si la giras hacia dentro vuelve a correr
  // con inercia: la velocidad cambia de dirección poco a poco, como una cometa de verdad
  const vT = vmax * (0.3 + 0.7 * R.power) * (1 + 0.9 * (R.surge || 0)), ki = clamp(dt * (2.2 + 4 * (R.surge || 0)), 0, 1);   // con el tirón la cometa acelera
  let vx = lerp(KITE.vx || 0, Math.sin(KITE.psi) * vT, ki), vy = lerp(KITE.vy || 0, Math.cos(KITE.psi) * vT, ki);
  const guia = RUMBO.cometa(vT);   // con los mandos de rumbo.js va a un punto y se queda en él; el morro mira a donde corre y, parada, hacia fuera
  if (guia) {
    vx = lerp(KITE.vx || 0, guia.x, clamp(dt * 8, 0, 1)); vy = lerp(KITE.vy || 0, guia.y, clamp(dt * 8, 0, 1));
    KITE.psi += angDiff(KITE.psi, Math.hypot(vx, vy) > 0.3 ? Math.atan2(vx, vy) : Math.atan2(KITE.kx, KITE.el / HP)) * clamp(dt * 5, 0, 1);
  }
  const nx = KITE.kx / (e0 || 1), ny = KITE.el / HP / (e0 || 1), out = vx * nx + vy * ny;
  const outOk = Math.max(0, 0.96 - e0) * 4;   // cuanto más cerca del borde, menos puede seguir hacia fuera: frena sin golpe
  if (out > outOk) { const f = (out - outOk) * clamp(dt * 14, 0, 1); vx -= f * nx; vy -= f * ny; }
  // junto al agua frena la bajada suavemente en vez de chocar
  const up = clamp(((KITE.clr ?? 1) + 0.7) / 1.7, 0, 1), elLo = Math.max(0.12 * up, KITE.elMin || 0) + 0.04 * up;   // tras una caída, el suelo sube poco a poco   // un poco de margen para no tener que corregirla de golpe
  if (vy < 0) vy *= smooth(elLo, elLo + 0.2, KITE.el);
  KITE.vx = vx; KITE.vy = vy;
  KITE.vk = Math.hypot(vx, vy);
  KITE.kx += vx * dt;
  KITE.el += vy * HP * 0.8 * dt;
  if (pot) {   // va por su camino, y el morro mira hacia donde corre
    const q = 1 - Math.exp(-dt * pot.k); KITE.kx = lerp(KITE.kx, pot.x, q); KITE.el = lerp(KITE.el, Math.max(pot.el, elLo), q); KITE.vx = KITE.vy = 0;
      KITE.vk = 1.4;
    KITE.psi += angDiff(KITE.psi, pot.psi) * clamp(dt * 9, 0, 1);
  }
  if (R.state === 'fallen') KITE.el -= dt * 0.5;   // sin tensión en las líneas pierde sustentación y cae al agua
  // el borde: no lo pasa, y sin tocar la barra el morro se queda mirando hacia fuera (aparcada)
  const e = Math.hypot(KITE.kx, KITE.el / HP);
  if (e > 0.97) { KITE.kx *= 0.97 / e; KITE.el *= 0.97 / e; }
  if (!guia && e > 0.8 && Math.abs(KITE.tilt) < 0.3) KITE.psi += angDiff(KITE.psi, Math.atan2(KITE.kx, KITE.el / HP)) * clamp(dt * 2.5 * (e - 0.8) / 0.17, 0, 1);
  // abajo, junto al agua: no baja más; si el morro apunta al agua se endereza y sigue volando en horizontal a un metro
  if (!pot && KITE.el <= elLo + 0.1 && Math.cos(KITE.psi) < 0) KITE.psi += angDiff(KITE.psi, (Math.sign(Math.sin(KITE.psi)) || sd) * HP) * clamp(dt * 3 * smooth(elLo + 0.1, elLo, KITE.el), 0, 1);
  if (KITE.el < elLo) KITE.el = elLo;
  KITE.psi = angDiff(0, KITE.psi);
  KITE.az = KITE.kx; if (Math.abs(KITE.kx) > 0.1) KITE.side = Math.sign(KITE.kx);
  KITE.e = Math.min(e, 0.97);
  let az = KITE.kx, el = KITE.el;
  const gust = WIND.knNow - WIND.kn;
  az += 0.012 * Math.sin(t * 1.7 + 1); el = clamp(el + 0.015 * Math.sin(t * 0.9) + 0.006 * gust, 0, 1.56);
  // la barra: entre los nudillos del rider
  if (wk && WK.bar === 'ground') { const G = WK.gear; KITE.barC.set(G.bx, gearH(G.bx, G.bz) + 0.05, G.bz); KITE.barDir = (KITE.barDir || V3()).set(Math.sin(G.a), 0, -Math.cos(G.a)); }
  else if (wk && WK.mix > 0.5 && HUMAN && HUMAN.knuckR) { HUMAN.knuckR.getWorldPosition(KITE.barC); KITE.barDir = (KITE.barDir || V3()).set(-Math.sin(R.h), 0, Math.cos(R.h)); }
  else if (HUMAN && HUMAN.knuckL) { const a = HUMAN.knuckL.getWorldPosition(tmp.a), b = HUMAN.knuckR.getWorldPosition(tmp.b); KITE.barC.addVectors(a, b).multiplyScalar(0.5); KITE.barDir = (KITE.barDir || V3()).subVectors(b, a).normalize(); }
  else { body.localToWorld(KITE.barC.copy(J.aF).add(J.aB).multiplyScalar(0.5)); KITE.barDir = (KITE.barDir || V3()).set(-Math.sin(R.h), 0, Math.cos(R.h)); }
  if ((R.state === 'air' || R.pasa) && J.barK > 0) {   // con una mano suelta la barra ya no va entre los nudillos: cruzada a las líneas
    KITE.barC.lerp(body.localToWorld(tmp.a.copy(J.bar)), J.barK); RAL.cruza(tmp.b.subVectors(KITE.pos, KITE.barC), tmp.b);
      if (tmp.b.dot(KITE.barDir) < 0 && J.barK < 0.5) tmp.b.negate();
    KITE.barDir.lerp(tmp.b, J.barK).normalize();
  }
  const a = az * (camera.aspect < 1 ? Math.PI / 4.5 : Math.PI / 3), dir = tmp.c.copy(D).multiplyScalar(Math.cos(a)).addScaledVector(E0, Math.sin(a));
  KITE.pos.copy(KITE.barC).addScaledVector(dir, LINE * Math.cos(el)); KITE.pos.y += LINE * Math.sin(el);
  const Z = tmp.d.subVectors(KITE.pos, KITE.barC).normalize();
  // el morro hacia psi en el plano de la ventana: derecha = E0 (con el viento a la espalda), arriba = hacia el cénit
  const rA = V3().copy(E0).addScaledVector(Z, -E0.dot(Z));
  // la derecha de la ventana nunca degenera (la cometa no pasa de 60° a los lados): una sola referencia, sin saltos
  const eR = rA.normalize(), eU = V3().crossVectors(eR, Z);
  const Y = eU.multiplyScalar(Math.cos(KITE.psi)).addScaledVector(eR, Math.sin(KITE.psi)).normalize();
  const X = V3().crossVectors(Y, Z), Yw = V3().crossVectors(Z, X);
  tmp.m.makeBasis(X, Yw, Z); tmp.q.setFromRotationMatrix(tmp.m);
  if (KITE.qOk) KITE.g.quaternion.slerp(tmp.q, clamp(dt * 6, 0, 1)); else { KITE.g.quaternion.copy(tmp.q); KITE.qOk = true; }   // gira suave, sin golpes
  // nunca toca el agua: el punto más bajo de la tela (una punta al girar) se queda al menos a un metro
  let low = 0; const b0k = KITE.base, q = KITE.g.quaternion;
  for (let i = 0; i < b0k.length; i += 3) low = Math.min(low, tmp.a.set(b0k[i], b0k[i + 1], b0k[i + 2]).applyQuaternion(q).y);
  // navegando, a un metro del agua; si el rider se cae, la cometa cae y toca el agua (y luego vuelve a subir despacio)
  KITE.clr = lerp(KITE.clr ?? 1, R.state === 'fallen' ? -0.7 : 1, clamp(dt * (R.state === 'fallen' ? 3 : 0.7), 0, 1));
  const elReq = Math.asin(clamp((KITE.clr + Math.max(0, groundH(KITE.pos.x, KITE.pos.z)) - low - KITE.barC.y) / LINE, -1, 1));
  KITE.elMin = elReq - (el - KITE.el);
  if (el < elReq) { el = elReq; KITE.pos.copy(KITE.barC).addScaledVector(dir, LINE * Math.cos(el)); KITE.pos.y += LINE * Math.sin(el); Z.subVectors(KITE.pos, KITE.barC).normalize(); }
  KITE.g.position.copy(KITE.pos);
  KITE.g.updateMatrixWorld(true);
  KITE.forma(KITE.g, wk ? clamp(WK.kg * 2 - 1, 0, 1) : 0);
  if (wk) { kiteToGround(); Z.subVectors(KITE.pos, KITE.barC).normalize(); }
  // barra y líneas: las delanteras salen del centro, las traseras de los extremos
  const bd = KITE.barDir, c = KITE.barC;
  // tensión: tiran más con potencia, velocidad y en el aire; si no, las líneas cuelgan
  const tens = wk ? 0.35 - 0.5 * WK.kg : R.state === 'fallen' ? 0.15 : clamp(0.3 + 0.4 * R.power + 0.03 * R.v + 0.2 * KITE.vk + (R.state === 'air' ? 0.3 : 0), 0, 1);
  const con = !wk || WK.bar === 'hand', suelto = R.state === 'fallen' || !!R.pasa || !!(R.air && R.air.des); let gan = null;
  if (HUMAN) { const A = ARNES.pon(HUMAN); if (A && con && !suelto) gan = ARNES.gancho(HUMAN, tmp.a); }
  ARNES.tiende(ARNES.mio, gan, c, bd, KITE.g, lerp(1.8, 0.38, tens), t, { suelo: WK.kg > 0 });
  // la tela tiembla en el borde de salida, más con poca tensión
  const fp = KITE.cgeo.attributes.position, b0 = KITE.base, NSv = KITE.NS + 1;
  for (let i = 0; i < fp.count; i++) {
    const v = Math.floor(i / NSv) / KITE.NC, u = (i % NSv) / KITE.NS;
    const f = v * v * (0.05 + 0.1 * (1 - tens)) * (1 - 0.75 * (wk ? WK.kg : 0)) * Math.sin(t * 13 + u * 18 + v * 3);
    fp.setXYZ(i, b0[i * 3], b0[i * 3 + 1], b0[i * 3 + 2] + f);
  }
  fp.needsUpdate = true;
  KITE.bar.position.copy(c); ARNES.giraBarra(KITE.bar, bd, Z);
}
