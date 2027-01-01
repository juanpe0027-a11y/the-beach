'use strict';
// =====================================================================================
//  LA POLICÍA ACUDE A LOS RESCATES: cuando los socorristas sacan a alguien, la patrulla de esa playa viene por la arena con las
//  luces y la sirena, para al lado de la camilla, se bajan, uno acompaña a los socorristas y el otro habla por la emisora.
//  Cuando se lo llevan, vuelven a montarse y siguen patrullando. Es de cada jugador, como los rescates.
//  u.m: 'apoyo' yendo o allí · u.ap = { S, f: 'ir' | 'alli', to, t }
// =====================================================================================
const SIR = { o: null };
function sirena(dt) {   // dos tonos que suben y bajan; solo mientras vienen
  if (!SFX.ctx || !SFX.master) return; const u = window.__CAC && CACOS.sir() || window.__CTL && CTL.sir() || VID.sir() || UNITS.find(q => q.m === 'apoyo' && q.ap.f === 'ir' && q.v > 1), t = SFX.ctx.currentTime;
  if (!u) { if (SIR.o && !SIR.end) { SIR.end = t + 0.7; SIR.g.gain.setTargetAtTime(0, t, 0.18); SIR.o.stop(SIR.end); SIR.l.stop(SIR.end); } if (SIR.end && t > SIR.end) SIR.o = SIR.end = null; return; }
  if (!SIR.o || SIR.end) { const c = SFX.ctx, o = SIR.o = c.createOscillator(), l = SIR.l = c.createOscillator(), lg = c.createGain(), f = SIR.fl = c.createBiquadFilter(), g = SIR.g = c.createGain(); SIR.end = null; o.type = 'square'; o.frequency.value = 860; l.type = 'triangle'; l.frequency.value = 0.42; lg.gain.value = 330; l.connect(lg).connect(o.frequency); f.type = 'lowpass'; f.frequency.value = 2400; g.gain.value = 0; o.connect(f).connect(g); SIR.p = c.createStereoPanner ? c.createStereoPanner() : null; if (SIR.p) g.connect(SIR.p).connect(SFX.master); else g.connect(SFX.master); o.start(); l.start(); }
  const c = u.cars[0], dx = c.x - camera.position.x, dz = c.z - camera.position.z, d = Math.hypot(dx, dz), e = camera.matrixWorld.elements; SIR.g.gain.setTargetAtTime(0.11 / (1 + (d / 45) ** 2), t, 0.12); SIR.fl.frequency.setTargetAtTime(900 + 2600 / (1 + d / 50), t, 0.12); if (SIR.p) SIR.p.pan.setTargetAtTime(clamp((dx * e[0] + dz * e[2]) / (d + 4), -1, 1) * 0.7, t, 0.12);
}
function apSay(p, txt, sec = 3) { const a = p.apL ||= { label: null, lt: 0 }; psSay(a, txt, sec); }
function apPide(S) {   // la unidad de esa playa, si está libre
  const u = UNITS[1 - S.id]; if (!u.L || u.m !== 'pat' || u.hid || WK.ph === 'geton' && u.cars.includes(CAR)) return false; const X = S.D[0], n = u.L, cr = []; for (let i = 0; i < n; i++) { const a = u.P[i][0] - X, b = u.P[(i + 1) % n][0] - X; if (a * b <= 0 && a !== b) cr.push(i); } if (!cr.length) return false;
  const ade = (a, b) => ((b - a) % n + n) % n, c0 = u.cars[0], to = cr.map(i => ((i - 9 - (u.P[i][0] < X ? 0 : 3)) % n + n) % n);
  // seguir por donde va, o cambiar de carril y volver
  let s1 = u.s, b = 1e18; for (let i = 0; i < n; i++) if (Math.min(ade(i, u.s), ade(u.s, i)) > 40) { const d = (u.P[i][0] - c0.x) ** 2 + (u.P[i][1] - c0.z) ** 2; if (d < b) { b = d; s1 = (i + 12) % n; } }
  let best = null; for (const s of b < 400 ? [u.s, s1] : [u.s]) for (const t of to) { const d = ade(s, t); if (d > 18 && (!best || d < best.d)) best = { s, t, d }; } if (!best) return false;
  const lejos = (x, z) => Math.hypot(x - camera.position.x, z - camera.position.z); let s = best.s;
  if (best.d > 260 && u.cars.every(c => lejos(c.x, c.z) > 130)) { let k = null; for (const q of [230, 300, 180]) { const e = ((best.t - q) % n + n) % n; if (lejos(...polAt(u, e)) > 110) { k = e; break; } } if (k !== null) { s = k; u.cars.forEach((c, i) => { const [ds, dl] = polSlot(u, i), h = polDir(u, s + ds), [x, z] = polAt(u, s + ds); Object.assign(c, { x: x - Math.sin(h) * dl, z: z + Math.cos(h) * dl, h, vh: h }); u.off[i] = [0, 0]; u.dg[i] = 0; }); } }
  if (s !== u.s) { u.cars.forEach((c, i) => { const [ds, dl] = polSlot(u, i), h = polDir(u, s + ds), [x, z] = polAt(u, s + ds); u.off[i] = [c.x - x + Math.sin(h) * dl, c.z - z - Math.cos(h) * dl]; u.dg[i] = 0; }); u.s = s; }
  u.m = 'apoyo'; u.apo = true; u.t = 0; u.near = false; u.ap = { S, n: S.n, f: 'ir', to: best.t, t: 0, k: 0 }; return true;
}
function apVuelve(u) { u.m = 'chase'; u.c = null; u.free = true; u.imm = 30; u.t = 0; u.ap = null; for (const p of u.cops) { p.em = 0; if (p.s === 'apoyo' || p.s === 'step') { p.stuck = 0; setCop(p, 'run'); } } }
function apStep(u, dt, dist) {
  const A = u.ap, S = A.S, n = u.L, ido = !S.on || S.n !== A.n || S.vp >= 6 || S.f.nada; A.t += dt;
  if (A.f === 'ir') {
    if (ido) { apVuelve(u); return; } const d = ((A.to - u.s) % n + n) % n, gt = WK.ph === 'geton' && u.cars.includes(CAR), fin = d > n - 25 || d < 0.6; polMueve(u, dt, fin || gt ? 0 : Math.min(14, 0.7 + Math.sqrt(2 * 3.4 * Math.max(0, d - 0.4))), dist, 7);
    if (fin && u.v < 0.3) { u.v = 0; A.f = 'alli'; A.t = 0; for (const c of u.cars) { c.v = 0; c.st = 0; } u.cops.forEach(p => { p.quick = true; setCop(p, 'step'); copOut(p, p.seat || (p === u.cops[0] ? 1 : -1)); }); } return;
  }
  for (const c of u.cars) if (c !== CAR || WK.ph === 'free') c.v = 0;
  u.cops.forEach((p, i) => {
    if (p.s === 'step') { copPull(p); if (p.t > OUT_T(p)) { p.stuck = 0; p.bk = 0; setCop(p, 'apoyo'); p.em = 0; } return; } if (p.s !== 'apoyo') return;
    const C = S.vp === 0 ? [S.lx, S.lz] : S.vp <= 3 ? [S.B.x, S.B.z] : [S.T.x, S.T.z], sd = Math.sign(p.car.x - S.D[0]) || 1, c = p.car;
    if (i === 0) {   // el que acompaña: al lado de la camilla los primeros metros
      const w = S.vp === 5, q = w && S.D[1] + 24 > S.T.z ? [S.T.x + sd * 1.9, S.T.z - 0.6] : w ? null : [S.D[0] + sd * 2.1, S.D[1] + 1.4]; if (!q || copGo(p, q[0], q[1], w ? 2.6 : 3.2, dt)) copFace(p, C[0], C[1], dt);
      if (A.k === 0 && p.t > 2.5) { A.k = 1; apSay(p, '¿Cómo está?'); } if (A.k === 2 && w) { A.k = 3; apSay(p, '¡Abran paso, por favor!'); }
    } else {   // el de la emisora: se aparta un poco, la saca y habla
      const q = [c.x - sd * 0.4, c.z + (c === u.cars[0] ? 2.1 : 1.9)], ok = copGo(p, q[0], q[1], 2.2, dt) || p.t > 6; if (ok) copFace(p, C[0], C[1], dt); p.em = clamp((p.em || 0) + (ok ? dt : -dt) / 0.6, 0, 1); p.hb = (p.hb || 0) - dt;
      if (p.em >= 1 && p.hb < 0) { p.hb = 5.5; const L = ['Central, un rescate en la playa', 'Afirmativo, está consciente', 'La ambulancia espera en el paseo', 'Recibido, seguimos aquí']; apSay(p, L[Math.min(p.li = (p.li ?? -1) + 1, 3)], 3.4); if (dist < 60) { sfxBurst(0.06, 1900, 1500, 0.12); if (A.k === 1) A.k = 2; } }
    }
  });
  if (ido || S.vp === 5 && Math.hypot(S.T.x - S.D[0], S.T.z - S.D[1]) > 42) { for (const p of u.cops) p.li = -1; apVuelve(u); }
}
// la emisora, en la mano y a la boca
function apPosa(p, t) {
  const F = p.fig; if (!p.em) { if (F.em) F.em.visible = false; return; } if (!F.em) { F.em = new T.Mesh(mergeParts([[new T.BoxGeometry(0.055, 0.13, 0.036), 0x101214, [0, 0.02, 0]], [new T.CylinderGeometry(0.006, 0.008, 0.13, 6), 0x101214, [0.018, 0.145, 0]], [new T.BoxGeometry(0.036, 0.024, 0.004), 0x6fd0a0, [0, 0.055, 0.02]]]), MAT(0xffffff, 0.5, 0, { vertexColors: true })); F.em.castShadow = true; F.body.add(F.em); }
  const k = ease(p.em), h = J.hd; pS.a.set(0.2, 0.98, 0.1).lerp(pS.b.set(h.x + 0.085, h.y - 0.1 + 0.006 * Math.sin(t * 5), h.z + 0.17), k); J.aF.copy(pS.a); J.eF.lerpVectors(J.sF, J.aF, 0.5); J.eF.x += 0.13; J.eF.y -= 0.13; J.gF = 0.9; h.x += 0.02 * k; F.em.visible = true; F.em.position.copy(J.aF).add(pS.b.set(-0.015, 0.035, 0.02)); F.em.rotation.set(-0.25, 0.3, 0);
}
function apLetreros(u, dt) { for (const p of u.cops) { const a = p.apL; if (!a || !a.label) continue; a.lt -= dt; const on = a.lt > 0 && p.fig && p.fig.inn.visible && p.s !== 'seat'; a.label.visible = on; if (on) { const q = p.fig.inn.position, d = clamp(q.distanceTo(camera.position) / 9, 0.8, 2.6); a.label.position.set(q.x, q.y + 2.15 + (p === u.cops[1] ? 0.25 : 0), q.z); a.label.scale.set(4.2 * d, 0.525 * d, 1); } } }
