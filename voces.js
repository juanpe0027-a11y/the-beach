'use strict';
// Las voces, ya grabadas (voz-*.mp3): suenan desde quien habla, más flojas cuanto más lejos y por su lado
const VOZ = {
  buf: {}, src: null, fin: 0,
  pre(l) { if (SFX.ctx) for (const n of l) if (!VOZ.buf[n]) VOZ.buf[n] = fetch(`voz-${n}.mp3?v=1`).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(b => new Promise((ok, no) => SFX.ctx.decodeAudioData(b, ok, no))).catch(() => null); },
  di(n, x, z) {
    if (!SFX.on || !SFX.ctx) return; VOZ.pre([n]); const c = SFX.ctx, t0 = c.currentTime;
    VOZ.buf[n].then(b => {
      if (!b || c.currentTime - t0 > 1.2 || !SFX.on) return; if (VOZ.src) try { VOZ.src.stop(); } catch (e) {}
      const s = VOZ.src = c.createBufferSource(), g = c.createGain(), d = Math.hypot(x - R.x, z - R.z), dx = x - camera.position.x, dz = z - camera.position.z, e = camera.matrixWorld.elements; let o = g;
      g.gain.value = 1.5 / (1 + Math.max(0, d - 6) * 0.06); s.buffer = b;
      if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp((dx * e[0] + dz * e[2]) / Math.max(4, Math.hypot(dx, dz)), -1, 1) * 0.6; g.connect(p); o = p; }
      s.connect(g); o.connect(c.destination); s.start(); VOZ.fin = c.currentTime + b.duration;
    });
  },
  habla: () => !!SFX.ctx && SFX.ctx.currentTime < VOZ.fin,
};
