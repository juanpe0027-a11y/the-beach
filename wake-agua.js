'use strict';
// =====================================================================================
//  EL AGUA DEL WAKE: el circuito de la barca y la forma de la estela que deja, que es por donde se salta.
//  Lo usa solo wake.js, que le pasa lo que necesita: ahí dentro R, IN, CAM… son los del wake, no los del resto del juego.
// =====================================================================================
const WAKE_AGUA = ({ MOVX, MOVZ, U, wavesH }) => {
function makeFoamTexture(N = 256, g = 9) {
  const px = new Float32Array(g * g).map(() => rnd()), py = new Float32Array(g * g).map(() => rnd());
  const d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N * g, v = y / N * g, ci = Math.floor(u), cj = Math.floor(v); let f1 = 9, f2 = 9;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const k = ((cj + dj + g) % g) * g + ((ci + di + g) % g), dd = Math.hypot(u - (ci + di + px[k]), v - (cj + dj + py[k]));
      if (dd < f1) { f2 = f1; f1 = dd; } else if (dd < f2) f2 = dd;
    }
    const k = (y * N + x) * 4;
    d[k] = 255 * (1 - smooth(0.02, 0.26, f2 - f1)); d[k + 1] = 255 * (1 - smooth(0.05, 0.42, f1)); d[k + 2] = 255 * clamp(f1, 0, 1); d[k + 3] = 255;
  }
  const t = new T.DataTexture(d, N, N, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
const PATH = (() => {
  const pts = [];
  const line = (x0, z0, x1, z1) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0)); for (let i = 0; i < n; i++) pts.push([lerp(x0, x1, i / n), lerp(z0, z1, i / n)]); };
  const arc = (cx, cz, R, a0, a1) => { const n = Math.ceil(Math.abs(a1 - a0) * R); for (let i = 0; i < n; i++) { const a = lerp(a0, a1, i / n); pts.push([cx + R * Math.cos(a), cz + R * Math.sin(a)]); } };
  // Rumbo sur, paralelo a la costa: el Pantalán de frente, la playa del espigón a la derecha y la bocana de
  // Puerto Siles detrás. Al llegar cerca del Pantalán gira mar adentro y vuelve hacia Puerto Siles.
  const XS = 80 + MOVX, XE = 640 + MOVX, ZA = -120 + MOVZ, ZB = -310 + MOVZ, R = (ZA - ZB) / 2;
  line(XS, ZA, XE, ZA);                                   // hacia el Pantalán (costa a la derecha)
  arc(XE, (ZA + ZB) / 2, R, Math.PI / 2, -Math.PI / 2);   // giro mar adentro
  line(XE, ZB, XS, ZB);                                   // de vuelta hacia Puerto Siles
  arc(XS, (ZA + ZB) / 2, R, -Math.PI / 2, -Math.PI * 1.5);
  const cum = [0];
  for (let i = 1; i <= pts.length; i++) { const a = pts[i - 1], b = pts[i % pts.length]; cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  return { pts, cum, len: cum[cum.length - 1] };
})();
function pathAt(s, out) {
  const L = PATH.len; s = ((s % L) + L) % L;
  let lo = 0, hi = PATH.pts.length;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (PATH.cum[m] <= s) lo = m; else hi = m; }
  const a = PATH.pts[lo], b = PATH.pts[(lo + 1) % PATH.pts.length];
  const t = (s - PATH.cum[lo]) / Math.max(1e-6, PATH.cum[lo + 1] - PATH.cum[lo]);
  out.x = lerp(a[0], b[0], t); out.z = lerp(a[1], b[1], t);
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; out.hx = (b[0] - a[0]) / l; out.hz = (b[1] - a[1]) / l;
  return out;
}
const NPATH = 40, PSTEP = 2.5;
const WAKE = { amp: 0.62, k: 0 };   // k: cuánta estela hay (parada, ninguna)
U.tFoam.value = makeFoamTexture();
const PATHJS = new Float32Array(NPATH * 3);
const WF = { d: -1, s: 0, dx: 0, dz: 1 };
function wakeFrame(x, z) {
  let best = 1e9;
  for (let k = 0; k < NPATH - 1; k++) {
    const ax = PATHJS[k * 3], az = PATHJS[k * 3 + 1], bx = PATHJS[k * 3 + 3], bz = PATHJS[k * 3 + 4];
    const abx = bx - ax, abz = bz - az, l2 = Math.max(abx * abx + abz * abz, 1e-4);
    const t = ((x - ax) * abx + (z - az) * abz) / l2, tc = k === 0 ? Math.max(t, -6) : clamp(t, 0, 1);
    const qx = ax + abx * tc, qz = az + abz * tc, dd = Math.hypot(x - qx, z - qz);
    if (dd < best) {
      best = dd; const l = Math.sqrt(l2), dx = abx / l, dz = abz / l;
      WF.d = lerp(PATHJS[k * 3 + 2], PATHJS[k * 3 + 5], tc); WF.s = dx * (z - az) - dz * (x - ax); WF.dx = dx; WF.dz = dz;
    }
  }
  return WF;
}
const wakeR = d => 1.05 + d * 0.19;
function wakeAmp(d) { if (d < 0) return 0; return WAKE.amp * WAKE.k * smooth(0, 8, d) * Math.exp(-Math.max(d - 16, 0) / 42) * (1 - smooth(82, 96, d)); }
function wakeProfile(d, s) {
  if (d < 0) return 0;
  const A = wakeAmp(d), u = Math.abs(s) / wakeR(d);
  const prof = u < 1 ? lerp(0.12, 1, Math.pow(smooth(0.5, 1, u), 1.7)) : (u < 1.75 ? Math.pow(1 - (u - 1) / 0.75, 2) : 0);
  const wash = Math.exp(-u * u * 9) * smooth(0, 1.5, d) * (1 - smooth(8, 34, d));
  const R4 = U.uRoll.value, g = x => Math.exp(-((d - x) ** 2) / 3);
  const roll = R4.w * (g(R4.x) + g(R4.y) + g(R4.z)) * (1 - smooth(1.3, 2.4, u));
  return A * prof + (wash * 0.06 + roll) * WAKE.k;
}
function surfaceH(x, z, t) { const f = wakeFrame(x, z); return wavesH(x, z, t) + wakeProfile(f.d, f.s); }
function surfaceNormal(x, z, t, out) {
  const e = 0.3, h = surfaceH(x, z, t);
  return out.set(-(surfaceH(x + e, z, t) - h) / e, 1, -(surfaceH(x, z + e, t) - h) / e).normalize();
}
  return { surfaceH, wakeFrame, wakeAmp, WAKE, wakeProfile, wakeR, surfaceNormal, PATH, pathAt, NPATH, PSTEP, PATHJS };
};
