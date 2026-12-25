'use strict';
// =====================================================================================
//  EL SONIDO hecho a mano: viento, agua, golpes y salpicaduras. La música está en musica.js, y los motores, en motores.js.
// =====================================================================================
const SFX = { ctx: null, on: true };
try { SFX.on = localStorage.getItem('kite-sound') !== 'off'; } catch (e) {}
function sfxInit() {
  if (SFX.ctx || !window.AudioContext) return;
  const ctx = SFX.ctx = new AudioContext(), n = ctx.sampleRate * 7, buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  SFX.buf = buf; SFX.master = ctx.createGain(); SFX.master.connect(ctx.destination);
  const loop = (type, f, q) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = ctx.createGain(); g.gain.value = 0; const hp = [0, 1].map(() => { const h = ctx.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = 480; return h; }); s.connect(fl).connect(hp[0]).connect(hp[1]).connect(g).connect(SFX.master); s.start(); return { g, fl }; };   // sin graves: que no zumbe
  SFX.wind = loop('bandpass', 900, 0.5); SFX.water = loop('bandpass', 1500, 0.8);
}
function sfxUpdate() {
  if (!SFX.ctx) return;
  SFX.master.gain.value = SFX.on && GAME.running && !GAME.paused && !document.hidden ? 0.6 * (SFX.vol ?? 1) * (MIC.duck || 1) : 0;   // en el menú, solo la música
  const tt = SFX.ctx.currentTime;
  // parado no zumba: se oye el mar que va y viene; el viento, solo al coger velocidad
  const go = clamp((R.state === 'ride' ? R.v : 0) / 14, 0, 1), sea = Math.max(0, Math.sin(tt * 0.62) * 0.6 + Math.sin(tt * 0.37 + 1) * 0.4) ** 1.6;
  SFX.wind.g.gain.setTargetAtTime(0.022 * sea * (R.state === 'ride' ? 0 : 1) + 0.07 * go * go, tt, 0.4); SFX.wind.fl.frequency.setTargetAtTime(700 + 900 * sea + 500 * go, tt, 0.4);
  const on = R.state === 'ride' ? (R.foilOn ? 0.25 : 1) : 0;
  SFX.water.g.gain.setTargetAtTime(on * clamp(R.v / 12, 0, 1) * 0.16 + (R.sw ? 0.1 + 0.28 * R.sw.tk : 0), tt, 0.15); SFX.water.fl.frequency.setTargetAtTime(900 + R.v * 80, tt, 0.2);
}
function sfxBurst(dur, f0, f1, gain) {
  if (!SFX.ctx || !SFX.on) return;
  const ctx = SFX.ctx, s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime;
  s.buffer = SFX.buf; fl.type = 'lowpass'; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(fl).connect(g).connect(SFX.master); s.start(t); s.stop(t + dur);
}
function sfxSkid(dur, gain) {   // goma contra el asfalto
  if (!SFX.ctx || !SFX.on) return; const c = SFX.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = SFX.buf; f.type = 'bandpass'; f.frequency.value = 950 + Math.random() * 180; f.Q.value = 9; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain * 3, t + 0.05); g.gain.linearRampToValueAtTime(0.0001, t + dur); s.connect(f).connect(g).connect(SFX.master); s.start(t, Math.random() * 5); s.stop(t + dur);
}
function sfxThump(f, gain, dur) {
  if (!SFX.ctx || !SFX.on) return;
  const ctx = SFX.ctx, o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.5, t + dur); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(SFX.master); o.start(t); o.stop(t + dur);
}
function sfxSplash(k) { sfxBurst(0.5 + 0.4 * k, 2600, 300, 0.2 + 0.25 * Math.min(k, 1.5)); sfxThump(70, 0.2 * k, 0.25); }
$el('bSnd').onclick = () => { SFX.on = !SFX.on; try { localStorage.setItem('kite-sound', SFX.on ? 'on' : 'off'); } catch (e) {} sfxInit(); };
try { const v = parseFloat(localStorage.getItem('kite-sfxvol')); if (v >= 0 && v <= 1) SFX.vol = v; } catch (e) {}
