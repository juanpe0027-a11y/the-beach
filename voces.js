'use strict';
// Las voces, ya grabadas (voz-*.mp3): suenan desde quien habla, por su lado, y se apagan al alejarte (también a media frase)
const VOZ = {
  buf: {}, src: null, fin: 0, o: null,
  vol: d => d > 60 ? 0 : 1.5 / (1 + (d / 10) ** 2) * Math.min(1, (60 - d) / 15),   // al lado, entera; a 10 m la mitad; a 30 m, un hilo; a 60 m, nada
  pre(l) { if (SFX.ctx) for (const n of l) if (!VOZ.buf[n]) VOZ.buf[n] = fetch(`voz-${n}.mp3?v=2`).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(b => new Promise((ok, no) => SFX.ctx.decodeAudioData(b, ok, no))).catch(() => null); },
  di(n, o) {   // o = quien habla: {x, z}, y se le sigue mientras habla
    if (!SFX.on || !SFX.ctx) return; VOZ.pre([n]); const c = SFX.ctx, t0 = c.currentTime;
    VOZ.buf[n].then(b => {
      if (!b || c.currentTime - t0 > 1.2 || !SFX.on) return; if (VOZ.src) try { VOZ.src.stop(); } catch (e) {}
      const s = VOZ.src = c.createBufferSource(); s.buffer = b; VOZ.f = c.createBiquadFilter(); VOZ.f.type = 'lowpass'; VOZ.g = c.createGain(); VOZ.p = c.createStereoPanner ? c.createStereoPanner() : null;
      s.connect(VOZ.f); VOZ.f.connect(VOZ.g); if (VOZ.p) { VOZ.g.connect(VOZ.p); VOZ.p.connect(c.destination); } else VOZ.g.connect(c.destination); VOZ.o = o; VOZ.sigue(0); s.start(); VOZ.fin = c.currentTime + b.duration;
    });
  },
  sigue(k = 0.08) {   // cada fotograma: volumen, brillo y lado según dónde estés
    if (!VOZ.o || !SFX.ctx || k && !VOZ.habla()) return; const o = VOZ.o, t = SFX.ctx.currentTime, d = Math.hypot(o.x - R.x, o.z - R.z), dx = o.x - camera.position.x, dz = o.z - camera.position.z, e = camera.matrixWorld.elements;
    const set = (p, v) => k ? p.setTargetAtTime(v, t, k) : p.setValueAtTime(v, t); set(VOZ.g.gain, SFX.on && !GAME.paused ? VOZ.vol(d) * (MIC.duck ?? 1) : 0); set(VOZ.f.frequency, 1200 + 14000 / (1 + (d / 12) ** 2)); if (VOZ.p) set(VOZ.p.pan, clamp((dx * e[0] + dz * e[2]) / Math.max(4, Math.hypot(dx, dz)), -1, 1) * 0.6);
  },
  habla: () => !!SFX.ctx && SFX.ctx.currentTime < VOZ.fin,
};
