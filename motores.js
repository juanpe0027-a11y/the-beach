'use strict';
// =====================================================================================
//  LOS MOTORES: cada explosión de cada cilindro, con su escape, su admisión y su ruido mecánico. Se calculan una vez tres
//  grabaciones por motor (ralentí, medio y alto) y al andar se mezclan y se aceleran con las vueltas. Con cambio de marchas,
//  arranque, retenciones, ruedas sobre arena o asfalto y, en la moto de agua, el chorro. También se oyen los de los demás.
//  fire: en qué momento del ciclo (0-1, dos vueltas) explota cada cilindro · pipe: resonancias del escape [Hz, fuerza, amortiguación]
// =====================================================================================
const ENG_K = {
  jeep: { fire: [0, 0.25, 0.5, 0.75], jit: 0.06, pipe: [[86, 1, 34], [172, 0.55, 48], [310, 0.3, 80], [620, 0.14, 150]], mec: 0.10, idle: 780, max: 4300, gears: [4.2, 7.8, 12, 17.5, 26], vol: 0.5, wet: 0, tick: 8 },
  quad: { fire: [0], jit: 0.1, pipe: [[74, 1, 30], [148, 0.7, 42], [265, 0.5, 70], [540, 0.28, 130], [1150, 0.1, 260]], mec: 0.16, idle: 1450, max: 7200, gears: [5, 8.6, 12.5, 18.5], vol: 0.55, wet: 0, tick: 4 },
  buggy: { fire: [0, 0.375], jit: 0.08, pipe: [[68, 1, 28], [136, 0.75, 40], [240, 0.45, 66], [480, 0.24, 120], [980, 0.09, 230]], mec: 0.14, idle: 1200, max: 6800, gears: null, vol: 0.55, wet: 0, tick: 6 },
  rally: { fire: [0, 0.25, 0.5, 0.75], jit: 0.11, pipe: [[98, 1, 30], [196, 0.75, 42], [350, 0.5, 70], [700, 0.28, 130], [1400, 0.09, 260]], mec: 0.12, idle: 1050, max: 6900, gears: [6, 10, 14.5, 19, 25], vol: 0.52, wet: 0, tick: 8 },
  coche: { fire: [0, 0.25, 0.5, 0.75], jit: 0.05, pipe: [[104, 1, 40], [208, 0.5, 60], [380, 0.24, 95], [760, 0.1, 170]], mec: 0.12, idle: 850, max: 5200, gears: [4.4, 8.2, 12.6, 18, 26], vol: 0.42, wet: 0, tick: 8 },
  cross: { fire: [0], jit: 0.09, pipe: [[88, 1, 30], [176, 0.85, 42], [352, 0.5, 70], [760, 0.32, 120], [1500, 0.12, 230]], mec: 0.15, idle: 1700, max: 9800,
    gears: [7, 11, 15, 19, 23], vol: 0.55, wet: 0, tick: 4 },   // un cilindro solo: ronca y sube deprisa
  motoc: { fire: [0, 0.5], jit: 0.07, pipe: [[118, 1, 36], [236, 0.8, 50], [440, 0.45, 84], [900, 0.24, 150], [1700, 0.08, 280]], mec: 0.12, idle: 1250, max: 9200, gears: [8, 13, 18, 23, 28], vol: 0.5, wet: 0, tick: 6 },
  ciclo: { fire: [0, 0.5], jit: 0.16, pipe: [[190, 1, 60], [390, 0.8, 84], [820, 0.5, 140], [1650, 0.2, 260]], mec: 0.1, idle: 1700, max: 6400, gears: null, vol: 0.36, wet: 0, tick: 4 },
  mini: { fire: [0, 0.5], jit: 0.13, pipe: [[230, 1, 60], [470, 0.85, 90], [980, 0.5, 150], [1900, 0.24, 280]], mec: 0.1, idle: 2300, max: 10500, gears: null, vol: 0.36, wet: 0, tick: 4 },
  para: { fire: [0, 0.5], jit: 0.12, pipe: [[150, 1, 48], [310, 0.8, 74], [640, 0.42, 130], [1300, 0.16, 240]], mec: 0.1, idle: 1900, max: 6600, gears: null,
    vol: 0.34, wet: 0, tick: 4 },   // el del paramotor: dos tiempos, con las vueltas que manda la potencia
  patin: { fire: [0, 0.25, 0.5, 0.75], jit: 0.01, pipe: [[640, 0.5, 60], [1280, 0.3, 90]], mec: 0.01, idle: 900, max: 5200, gears: null, vol: 0.07, wet: 0, tick: 2 },
  elec: { fire: [0, 0.25, 0.5, 0.75], jit: 0.01, pipe: [[430, 0.5, 60], [860, 0.35, 85]], mec: 0.01, idle: 700, max: 5400, gears: null, vol: 0.075, wet: 0, tick: 2 },   // un zumbido
  moto: { fire: [0, 1 / 3, 2 / 3], jit: 0.07, pipe: [[96, 1, 40], [205, 0.7, 60], [420, 0.4, 100], [840, 0.18, 190]], mec: 0.08, idle: 1500, max: 7800, gears: null, vol: 0.5, wet: 1, tick: 6 },
};
const engKind = K => K.eng ? K.eng : K.ski ? 'moto' : K.quad ? 'quad' : K.n === 'BUGGY' ? 'buggy' : 'jeep';
const ENG_BUF = {};
function engLoop(kind, rpm, load) {   // un trozo que se repite sin costura: ciclos enteros, y las colas dan la vuelta
  const E = ENG_K[kind], sr = SFX.ctx.sampleRate, cyc = Math.round(sr * 120 / rpm), nc = Math.max(6, Math.round(sr * 1.6 / cyc)), n = cyc * nc, o = new Float32Array(n); let seed = 4711 + rpm; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const cyl = E.fire.map(() => 0.88 + 0.24 * rnd());
  // el golpe de una explosión (cuatro distintos), y luego se va repartiendo
  const T = Math.min(n, Math.round(sr * 0.11)), a = 0.0009 + 0.0012 * (1 - load), nk = 0.29 + 0.61 * load, W = [0, 1, 2, 3].map(() => {
    const w = new Float32Array(T), ph = E.pipe.map(() => rnd() * 0.5); let lp = 0;
    for (let i = 0; i < T; i++) {
      const t = i / sr; let s = Math.exp(-t * 95) * 1.1 - Math.exp(-t * 38) * 0.42;   // presión y rebote
      for (let p = 0; p < E.pipe.length; p++) { const [hz, g, d] = E.pipe[p]; s += g * (0.55 + 0.45 * load) * Math.exp(-t * d) * Math.sin(TAU * hz * t * (1 + 0.05 * Math.exp(-t * 60)) + ph[p]); }
      lp += (rnd() * 2 - 1 - lp) * 0.32; w[i] = (s + lp * nk * Math.exp(-t * 70)) * (1 - Math.exp(-t / a)) * Math.min(1, (T - i) / (sr * 0.01));
    } return w; });
  for (let c = 0; c < nc; c++) E.fire.forEach((f, q) => { let k = Math.round((c + f) * cyc + rnd() * cyc * 0.006) % n; const A = cyl[q] * (1 + (rnd() - 0.5) * 2 * E.jit * (1.6 - load)) * (0.6 + 0.4 * load), w = W[rnd() * 4 | 0]; for (let i = 0; i < T; i++) { o[k] += w[i] * A; if (++k === n) k = 0; } });
  // distribución y cadena: golpecitos agudos a compás
  const tk = E.tick * nc; for (let k = 0; k < tk; k++) { const at = Math.round((k + 0.31) * n / tk), g = E.mec * (0.6 + 0.8 * rnd()); for (let i = 0; i < sr * 0.012; i++) { const t = i / sr; o[(at + i) % n] += g * Math.exp(-t * 520) * Math.sin(TAU * (2300 + 700 * (k % 3)) * t); } }
  let m = 0, mean = 0; for (const v of o) mean += v / n; for (let i = 0; i < n; i++) { o[i] = Math.tanh((o[i] - mean) * (0.55 + 0.5 * load)); m = Math.max(m, Math.abs(o[i])); }
  const b = SFX.ctx.createBuffer(1, n, sr), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = o[i] / m * 0.9; return b;
}
function engBufs(k) { if (!ENG_BUF[k]) { const E = ENG_K[k], mid = E.idle + (E.max - E.idle) * 0.4, hi = E.idle + (E.max - E.idle) * 0.85; ENG_BUF[k] = [[E.idle, 0.15], [mid, 0.6], [hi, 1]].map(([r, l]) => ({ r, b: engLoop(k, Math.round(r), l) })); } return ENG_BUF[k]; }
class Motor {
  constructor() {
    const c = SFX.ctx; this.f = c.createBiquadFilter(); this.f.type = 'lowpass'; this.f.frequency.value = 700; this.f.Q.value = 0.4; this.g = c.createGain(); this.g.gain.value = 0; this.f.connect(this.g); this.kind = null; this.rpm = 0; this.gear = 0; this.cut = 0; this.L = [];
    if (c.createStereoPanner) { this.p = c.createStereoPanner(); this.g.connect(this.p); this.p.connect(SFX.master); } else this.g.connect(SFX.master);
    const nz = (type, hz, q) => { const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = SFX.buf; s.loop = true; fl.type = type; fl.frequency.value = hz; fl.Q.value = q; g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(this.p || SFX.master); s.start(0, Math.random()); return { fl, g, s }; };
    this.air = nz('bandpass', 420, 0.8); this.rod = nz('lowpass', 260, 0.5);   // admisión · ruedas (o el chorro)
  }
  set(kind) { if (this.kind === kind) return; const c = SFX.ctx, t = c.currentTime; for (const l of this.L) { l.g.gain.setTargetAtTime(0, t, 0.03); l.s.stop(t + 0.2); } this.kind = kind; this.gear = 0; this.rpm = ENG_K[kind].idle; this.L = engBufs(kind).map(q => { const s = c.createBufferSource(), g = c.createGain(); s.buffer = q.b; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(this.f); s.start(); return { s, g, r: q.r }; }); }
  go(kind, v, vm, gas, hard, wet, dt, vol, pan) {
    this.set(kind); const E = ENG_K[kind], t = SFX.ctx.currentTime, a = Math.abs(v), k = clamp(a / vm, 0, 1.15), th = clamp(Math.abs(gas), 0, 1); let want;
    if (E.gears) {   // cambio: sube de marcha arriba y baja al perder velocidad; las vueltas caen en cada cambio
      const G = E.gears, top = i => G[i] * vm / G[G.length - 1]; if (this.gear < G.length - 1 && a > top(this.gear) * (0.62 + 0.3 * th)) { this.gear++; this.cut = 0.16; } else if (this.gear > 0 && a < top(this.gear - 1) * (0.42 + 0.12 * th)) this.gear--;
      want = E.idle + (E.max - E.idle) * clamp(a / top(this.gear), 0, 1) * 0.92 + (this.gear === 0 && a < 2.5 ? th * 900 : 0);
    } else want = E.idle + (E.max - E.idle) * clamp(k * 0.62 + th * (0.16 + 0.24 * k), 0, 1);   // correa o turbina
    want += Math.sin(t * 7.3) * E.idle * 0.012 + Math.sin(t * 2.9) * E.idle * 0.014; this.cut = Math.max(0, this.cut - dt); this.rpm += (want - this.rpm) * clamp(dt * (want > this.rpm ? 4.5 : 6), 0, 1);
    const load = this.cut > 0 ? 0.1 : th, x = this.L.map(l => l.r), r = this.rpm; let w = [0, 0, 0];
    if (r <= x[0]) w = [1, 0, 0]; else if (r < x[1]) { const q = (r - x[0]) / (x[1] - x[0]); w = [Math.cos(q * 1.571), Math.sin(q * 1.571), 0]; } else { const q = clamp((r - x[1]) / (x[2] - x[1]), 0, 1); w = [0, Math.cos(q * 1.571), Math.sin(q * 1.571)]; }
    this.L.forEach((l, i) => { l.g.gain.setTargetAtTime(w[i], t, 0.05); l.s.playbackRate.setTargetAtTime(clamp(r / l.r, 0.45, 2.2), t, 0.03); });
    const rk = (r - E.idle) / (E.max - E.idle); this.f.frequency.setTargetAtTime(520 + 1500 * rk + 2600 * load * (0.35 + rk), t, 0.06); this.g.gain.setTargetAtTime(vol * E.vol * (0.5 + 0.28 * rk + 0.3 * load), t, 0.05);
    this.air.fl.frequency.setTargetAtTime(280 + r * 0.09, t, 0.08); this.air.g.gain.setTargetAtTime(vol * 0.09 * load * (0.3 + rk), t, 0.08);
    const R0 = this.rod; if (E.wet) { R0.fl.type = 'bandpass'; R0.fl.frequency.setTargetAtTime(700 + 900 * k, t, 0.1); R0.g.gain.setTargetAtTime(vol * (wet ? 0.03 + 0.34 * k : 0), t, 0.1); } else { R0.fl.type = 'lowpass'; R0.fl.frequency.setTargetAtTime(hard ? 420 + 60 * a : 200 + 26 * a, t, 0.1); R0.g.gain.setTargetAtTime(vol * k * (hard ? 0.13 : 0.24), t, 0.1); }
    if (this.p) this.p.pan.setTargetAtTime(pan, t, 0.08);
    if (!E.wet && this.lg > 0.5 && th < 0.1 && rk > 0.45) this.pop = 0.5; this.lg = th; if (this.pop > 0) { this.pop -= dt; if (Math.random() < dt * 11) sfxBurst(0.07, 900, 160, 0.14 * vol); }   // petardeo al soltar gas
  }
  off() { if (!this.L.length) return; const t = SFX.ctx.currentTime; for (const g of [this.g, this.air.g, this.rod.g]) g.gain.setTargetAtTime(0, t, 0.12); if (this.fin === undefined) this.fin = t + 0.8; else if (t > this.fin) { for (const l of this.L) l.s.stop(); this.L = []; this.kind = null; this.fin = undefined; } }
}
const MOTORES = { yo: null, otro: null, st: -1, ph: '' };
function sfxStart(kind) {   // motor de arranque y a la tercera explosión, prende
  const c = SFX.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(), d = 0.55; o.type = 'sawtooth'; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.8; o.frequency.setValueAtTime(95, t); g.gain.setValueAtTime(0.0001, t);
  for (let i = 0; i < 6; i++) { const u = t + i * d / 6; g.gain.linearRampToValueAtTime(0.16, u + 0.03); g.gain.linearRampToValueAtTime(0.06, u + d / 6 - 0.01); o.frequency.linearRampToValueAtTime(118, u + 0.03); o.frequency.linearRampToValueAtTime(88, u + d / 6 - 0.01); } g.gain.linearRampToValueAtTime(0.0001, t + d + 0.05); o.connect(f); f.connect(g); g.connect(SFX.master); o.start(t); o.stop(t + d + 0.1); sfxBurst(0.5, 1800, 900, 0.05); MOTORES.on = t + d;
}
function sfxJeep(dt = 1 / 60) {
  if (!SFX.ctx) return; const M = MOTORES, t = SFX.ctx.currentTime, dr = WK.ph === 'drive'; if (!M.yo) { M.yo = new Motor(); M.otro = new Motor();
    const h = SFX.ctx.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = 260; const o = M.otro.p || M.otro.g; o.disconnect(); o.connect(h); h.connect(SFX.master); }   // el motor de otro, sin graves: de lejos sonaba a zumbido
  if (dr && !M.dr) { engBufs(engKind(CAR.K)); if (CAR.K.eng !== 'patin' && !CAR.K.elec && !CAR.K.muda) sfxStart(engKind(CAR.K)); } M.dr = dr;
  const po = CAR.K.para ? PARA.de(CAR).po : 0;
  if (dr && !CAR.K.muda && !(CAR.K.para && po < 0.02) && t > (M.on || 0) - 0.12) {   // muda: la bici no tiene motor
    const c = groundC(CAR.x, CAR.z), hd = c === G_.TOWN || c === G_.QUAY || URB.cls(CAR.x, CAR.z) > 0; M.yo.fin = undefined; M.yo.go(engKind(CAR.K), CAR.K.para ? CAR.K.vm[0] * po : CAR.K.dft && CAR.df ? Math.abs(CAR.df.om) * 0.32 : CAR.v + ((CAR.dz || 0) * 4.5 + (CAR.K.cross && MOTOX.volando(CAR) ? 5 : 0)) * (CAR.gas || 0), CAR.K.vm[CAR.K.ski ? 0 : hd ? 0 : 2] || 15, CAR.gas || 0, hd, !CAR.onT, dt, 1, 0); } else M.yo.off();
  // el más cercano de los demás: la patrulla o un amigo
  let b = null, bd = 22; const add = (K, x, z, v, gas) => { const d = Math.hypot(x - camera.position.x, z - camera.position.z); if (d < bd) { bd = d; b = { K, x, z, v, gas, d }; } };
  for (const u of UNITS) for (const c of u.cars) if (!(dr && c === CAR) && !u.hid && polOcc(c)) add(c.K, c.x, c.z, c.v, u.v > 0.5 ? 0.45 : 0);
  for (const S of CTL.SITIOS) for (const c of S.cars) if (c.v > 1) add(c.K, c.x, c.z, c.v, c.gas);
  for (const c of TRA) if (c.onT && !c.who && !c.K.pie && Math.abs(c.x - camera.position.x) < 24) add(c.K, c.x, c.z, c.v, c.gas);   // el tráfico
  for (const m of MOTOS) if (m.npc === 2) add(m.K, m.x, m.z, m.v, m.v > 1 ? 0.6 : 0);   // los socorristas
  if (window.__TUB && TUBOS.S.f && TUBOS.S.f !== 2) add(MOTO_K, TUBOS.S.M.x, TUBOS.S.M.z, TUBOS.S.M.v, TUBOS.S.M.v > 1 ? 0.6 : 0);
  for (const id in NET.peers) { const P = NET.peers[id], j = P.st && P.st.p && performance.now() - P.seen < 4000 && P.st.j; if (j && j[10] > 0.5 && CARS[j[11]]) add(CARS[j[11]].K, j[0], j[2], j[8] || 0, Math.abs(j[8] || 0) > 1 ? 0.6 : 0); }
  if (b && GAME.running) { const e = camera.matrixWorld.elements, dx = b.x - camera.position.x, dz = b.z - camera.position.z; M.otro.fin = undefined; M.otro.go(engKind(b.K), b.v, b.K.vm[0], b.gas, false, true, dt, (Math.abs(b.v) > 0.5 ? 0.4 : 0.1) * (1 - b.d / 22) ** 2, clamp((dx * e[0] + dz * e[2]) / Math.max(5, b.d), -1, 1) * 0.7); } else M.otro.off();
}
