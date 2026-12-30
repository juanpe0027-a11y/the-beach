'use strict';
// =====================================================================================
//  LOS BOTS de las partidas (partida.js): el rival cuando estás solo en la sala. Juega con las mismas reglas y casi tan rápido como tú.
//  · El ánfora: nada hasta dentro del círculo del mapa y va bajando a mirar, un sitio detrás de otro. No sabe dónde está.
//  · El rescate: corre a su moto, la tira al agua, va a por la víctima y la lleva a su marca. Si se la quitas, va a por ti a chocarte.
//  Solo existe en tu móvil: a la sala no sale nada.
// =====================================================================================
const BOTS = (() => {
  const GIRA = 3.4;   // lo que tarda en girar la camilla y sentarse, como tú
  let F = null, D = null, modo = '', fase = '', tf = 0, M = null, aton = 0, meta = null, bajo = 0, desvio = 0;
  const azar = (a, b) => a + Math.random() * (b - a), pasa = f => { fase = f; tf = 0; }, ahora = () => Date.now() + MIC.off;
  function quita() {
    if (F && F.inn) scene.remove(F.inn, F.label);
    if (M) { M.npc = 0; if (!M.onT && !M.who) motoHome([M]); }
    F = M = null; modo = '';
  }
  function nace(x, z, a) { F = { x, z, a, sp: 0, gait: 0, th: 0.4, k: 0, cap: Math.random() * VCOL.length | 0 }; }

  // =====================================================================================
  //  CÓMO SE VE: corriendo, nadando o en la moto
  // =====================================================================================
  function cuerpo() {
    if (F.h) return true;
    const v = vicBuild(F.cap);
    if (!v) return false;
    scene.remove(v.label);
    F.h = v.h; F.inn = v.inn; F.label = makeLabel('BOT'); scene.add(F.label);
    return true;
  }
  function pinta(dt, t) {
    if (!cuerpo()) return;
    const I = F.inn, d = Math.hypot(F.x - camera.position.x, F.z - camera.position.z), s = clamp(d / 14, 0.6, 4);
    I.visible = F.label.visible = d < 500 && fase !== 'bajo';
    if (!I.visible) return;
    if (fase === 'moto') {
      const g = M.m.g, k = ease(Math.min(1, F.k)), p = AV.set(...M.K.seat).applyQuaternion(g.quaternion).add(g.position), y = Math.max(groundH(F.x, F.z), -1.05);
      I.position.set(lerp(F.x, p.x, k), lerp(y, p.y, k), lerp(F.z, p.z, k));
      I.quaternion.setFromAxisAngle(UP, -F.a).slerp(g.quaternion, k); I.updateMatrixWorld(true);
      poseWalk({ ...STILL }, F.h, 'kite', t); saveJ(); poseSeat(M.st, t, true, M); mixJ(k); poseHuman(F.h, J);
    } else if (fase === 'nada') nadaFig(F, dt, t);
    else {
      F.gait += gaitRate(F.sp) * dt;
      I.position.set(F.x, Math.max(groundH(F.x, F.z), -1), F.z); I.quaternion.setFromAxisAngle(UP, -F.a); I.updateMatrixWorld(true);
      poseWalk({ ...STILL, sp: F.sp, gait: F.gait }, F.h, 'kite', t);
      if (fase === 'empuja') for (const [A, E, S, q] of [[J.aF, J.eF, J.sF, 1], [J.aB, J.eB, J.sB, -1]]) { A.set(q * 0.24, 1.05, 0.62); E.lerpVectors(S, A, 0.5); E.x += q * 0.09; }
      poseHuman(F.h, J);
    }
    F.label.position.set(I.position.x, I.position.y + 2.4, I.position.z); F.label.scale.set(2 * s, 0.5 * s, 1);
  }
  function ve(x, z, v, dt) {   // hacia un punto; devuelve lo que falta
    const dx = x - F.x, dz = z - F.z, d = Math.hypot(dx, dz);
    F.a += clamp(angDiff(F.a, Math.atan2(dz, dx)), -5 * dt, 5 * dt);
    F.sp = lerp(F.sp, v, clamp(dt * 4, 0, 1));
    const s = Math.min(d, F.sp * dt);
    if (d > 0.01) { F.x += dx / d * s; F.z += dz / d * s; }
    return d - s;
  }
  const chapotea = () => { if (Math.hypot(F.x - camera.position.x, F.z - camera.position.z) < 60) sfxSplash(0.3); };

  // =====================================================================================
  //  EL ÁNFORA
  // =====================================================================================
  function anfora(d) {
    quita(); D = d; modo = 'anfora';
    nace(BASE.x + (d.mio ? -1 : 1) * 15, BASE.z + 7, -Math.PI / 2); pasa('corre'); meta = null;
  }
  function tickAnfora(dt, pista) {
    const agua = groundH(F.x, F.z) < -0.95, [cx, cz, r] = ANFORA.circulo(pista);
    tf += dt;
    if (fase === 'bajo') {
      if (tf < bajo) return;
      if (Math.hypot(F.x - ANFORA.P.x, F.z - ANFORA.P.z) < 12) { D.gana(1 - D.mio, 'El bot'); return; }
      pasa('nada'); meta = null; chapotea();
    }
    if (!meta || Math.hypot(meta[0] - cx, meta[1] - cz) > r) {   // el siguiente sitio: dentro del círculo y que no quede muy lejos
      let m = 1e9;
      meta = null;
      for (let i = 0; i < 24; i++) {
        const a = Math.random() * TAU, q = Math.sqrt(Math.random()) * r, x = cx + Math.cos(a) * q, z = cz + Math.sin(a) * q, e = Math.hypot(x - F.x, z - F.z) + azar(0, 90);
        if (e < m && seaOK(x, z) && groundH(x, z) < -1.9) { m = e; meta = [x, z]; }
      }
      meta ||= [cx, cz];
    }
    fase = agua ? 'nada' : 'corre';
    if (ve(...meta, agua ? 3 : 4, dt) < 1 && agua) { F.sp = 0; bajo = azar(7, 12); pasa('bajo'); chapotea(); }
  }

  // =====================================================================================
  //  EL RESCATE
  // =====================================================================================
  function rescate(d) {
    quita(); D = d; modo = 'rescate';
    M = MOTOS[1 - d.mio];
    nace(...SOCO.salida(1 - d.mio, 1)); aton = desvio = 0; pasa('corre');
  }
  function golpe() { aton = 2.2; if (M) { SOCO.choca(M); M.v = Math.max(M.v, -4); } }
  // al volante: va hacia p a la velocidad v. Si tiene algo delante, se aparta mar adentro
  function navega(p, v, dt, frena) {
    const dx = p[0] - M.x, dz = p[1] - M.z, d = Math.hypot(dx, dz), delante = solidAt(M.x + Math.cos(M.h) * 9, M.z + Math.sin(M.h) * 9, 'moto');
    if (delante && (delante !== 'playa' || !frena)) desvio = 2.5;
    desvio -= dt;
    const a = desvio > 0 ? -Math.PI / 2 + 0.7 * Math.sign(dx) : Math.atan2(dz, dx), e = angDiff(M.h, a);
    const q = (frena ? Math.min(v, 1.4 + d * 0.42) : v) / (1 + Math.abs(e) * 1.3), w = clamp(e * 2, -1.5, 1.5);
    M.v += clamp((aton > 0 ? 0 : q) - M.v, -7 * dt, 5.5 * dt);
    if (aton <= 0) M.h += w * dt;
    M.vh = M.h; M.st = lerp(M.st, clamp(w * 0.3, -0.45, 0.45), clamp(dt * 6, 0, 1)); M.lean = lerp(M.lean, M.st * 0.7 * smooth(2, 10, M.v), clamp(dt * 4, 0, 1));
    const x = M.x + Math.cos(M.h) * M.v * dt, z = M.z + Math.sin(M.h) * M.v * dt, s = solidAt(x, z, 'moto');
    if (!s || s === 'playa' && (frena || groundH(x, z) < groundH(M.x, M.z)) || solidAt(M.x, M.z, 'moto')) { M.x = x; M.z = z; } else { M.v *= -0.3; desvio = 2.5; }
    return d;
  }
  function tickRescate(dt) {
    tf += dt; aton -= dt;
    if (fase === 'corre') {
      if (ve(M.x, M.z + 2.12, 4.1, dt) < 0.2) { pasa('empuja'); M.pv = 0; M.npc = 1; }
    } else if (fase === 'empuja') {
      M.pv = lerp(M.pv, M.onT ? 3 : 1.8, clamp(dt * 1.6, 0, 1)); M.z -= M.pv * dt; M.h = M.vh = -Math.PI / 2;
      if (M.onT && groundH(M.x, M.z) < -0.45) M.onT = false;
      F.x = M.x; F.z = M.z + 2.12; F.a = -Math.PI / 2; F.sp = M.pv;
      if (groundH(M.x, M.z) < -0.8) { pasa('moto'); F.k = 0; M.npc = 2; M.v = 0; }
    } else {
      F.k += dt / 1.2;
      if (tf > GIRA) decide(dt);
      svEspuma(M, dt);
      if (F.k > 1) { F.x = M.x; F.z = M.z; }
    }
  }
  function decide(dt) {
    const e = 1 - D.mio, i = SOCO.lleva('bot'), V = SOCO.V, m = SOCO.marcas[e];
    if (i >= 0 && ahora() - V[i].t < 3400) {   // está subiendo
      M.v *= Math.exp(-2.2 * dt); M.x += Math.cos(M.h) * M.v * dt; M.z += Math.sin(M.h) * M.v * dt;
    } else if (i >= 0) {
      const d = Math.hypot(M.x - m[0], M.z - m[1]);
      navega(e ? M.x < -250 ? SOCO.P : m : M.x > -60 ? SOCO.P : m, d < 45 ? 9 : 21.5, dt, d < 45);
      if (SOCO.enMarca(M, e)) SOCO.entrega(i, 'bot', e);
    } else if (SOCO.lleva(NET.id) >= 0) {   // la llevas tú: a por ti, adelantándose un poco
      const n = SOCO.marcas[D.mio], q = Math.min(2.5, Math.hypot(MOTO.x - M.x, MOTO.z - M.z) / 24);
      if (Math.hypot(MOTO.x - n[0], MOTO.z - n[1]) < 130) navega(SOCO.P, 12, dt, true);   // ya casi has llegado: lo deja
      else navega([MOTO.x + Math.cos(MOTO.vh) * MOTO.v * q, MOTO.z + Math.sin(MOTO.vh) * MOTO.v * q], 25, dt, false);   // sin víctima se corre más
    } else {
      const k = V.findIndex(q => q.s === 0);
      if (k >= 0 && navega([V[k].x, V[k].z], 21.5, dt, true) < 5 && M.v < 5 && aton <= 0) SOCO.coge(k, 'bot', e);
    }
  }
  function tick(dt, t, pista) {
    if (!F) return;
    if (dt) { if (modo === 'anfora') tickAnfora(dt, pista); else tickRescate(dt); }
    if (F) pinta(dt, t);   // puede haber ganado: entonces ya no está
  }
  return { anfora, rescate, tick, quita, golpe, get F() { return F; }, get fase() { return fase; }, get M() { return M; } };
})();
