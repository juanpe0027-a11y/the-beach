'use strict';
// =====================================================================================
//  EL TOQUE DE LA POLICÍA: dan con el morro en la esquina de atrás del que huye y el coche se cruza. Si le dan en la esquina izquierda, el culo se va a la
//  derecha y el morro a la izquierda; en la otra, al revés. No lo para: sigue resbalando por donde iba, con su inercia, y cuando las ruedas agarran, el morro
//  y la marcha se vuelven a juntar. Girando al lado contrario se cruza menos. Y si le siguen dando mientras va cruzado, se va sumando hasta ponerlo del
//  revés o darle la vuelta entera.
//    cola(p, c, lado): adónde tiene que apuntar p para tocar a c ahí     da(p, c): p toca a c
//    on(c), lleva(c, dt, ix): mientras dura; solo cambia rumbo y velocidad, quien mueve el coche es quien lo llevaba (jeep.js, cacos-bots.js)
//    c.tq: { t: lo que lleva, w: con qué rapidez gira, d: lo cruzado que va (más de media vuelta también), n: toques seguidos }
// =====================================================================================
const TOQUE = (() => {
  const DURA = 3.2, MIN = 4;
  const local = (c, x, z) => { const a = Math.cos(c.h), b = Math.sin(c.h), X = x - c.x, Z = z - c.z; return [a * X + b * Z, -b * X + a * Z]; };
  const punto = (c, a, b) => [c.x + Math.cos(c.h) * a - Math.sin(c.h) * b, c.z + Math.sin(c.h) * a + Math.cos(c.h) * b];
  const puede = c => !!c.tq || !c.K.bike && !c.K.mini && !c.K.pie && (!c.K.ski || c.K.cruza) && !c.K.para && c.v > MIN;   // una moto no se cruza así; las de agua del mercante, sí
  // ¿por qué lado viene? El que lleve, y si viene justo por detrás, el que le toque
  // y cuando ya ha elegido lado, no cambia por un bandazo
  const lado = (p, c, l) => { const b = local(c, p.x, p.z)[1]; return Math.abs(b) > (l ? 1.3 : 0.5) ? Math.sign(b) : l || 1; };
  function cola(p, c, l) {   // primero se abre para meter el morro a su lado, y entonces le cierra contra la rueda de atrás
    const a = local(c, p.x, p.z)[0], detras = a < -(c.K.l + p.K.l * 0.8), q = Math.abs(c.v) * (detras ? 0.3 : 0.15);
    return detras ? punto(c, q - c.K.l * 0.7, l * (c.K.w + p.K.w * 0.75)) : punto(c, q + p.K.l - c.K.l * 0.4, 0);
  }
  // dónde le ha dado: el punto de p (morro, centro o culo) que está más cerca de la carrocería de c
  function donde(p, c) {
    let m = 1e9, r = null;
    for (const k of [1, 0, -1]) {
      const q = local(c, ...punto(p, k * p.K.l, 0)), d = Math.hypot(Math.max(0, Math.abs(q[0]) - c.K.l), Math.max(0, Math.abs(q[1]) - c.K.w));
      if (d < m - 0.05) { m = d; r = q; }
    }
    return r;
  }
  function da(p, c) {
    const q = c.tq;
    if (!q && !puede(c)) return false;
    if (q) {   // ya iba cruzado: otro empujón hacia el mismo lado
      q.w = clamp(q.w + (Math.sign(q.d) || Math.sign(q.w)) * 3.2, -6, 6);
      q.t = Math.min(q.t, 0.2); q.n++;
      return true;
    }
    const [a, b0] = donde(p, c), b = Math.abs(b0) > 0.15 ? b0 : local(c, p.x, p.z)[1], s = Math.sign(b) || (Math.random() < 0.5 ? -1 : 1);
    const f = lerp(0.65, 1, smooth(0.1, 0.6, Math.abs(b) / c.K.w));   // de lleno por detrás también se cruza, pero menos
    c.tq = { t: 0, n: 1, d: angDiff(c.vh, c.h), w: a > c.K.l * 0.35 ? -s * 1.7 : s * 3.3 * f };
    return true;
  }
  const on = c => !!c.tq;
  function lleva(c, dt, ix = 0) {
    const q = c.tq, k = smooth(0.5, 1.1, q.t += dt), m = Math.abs(q.d);
    // las ruedas tiran hacia quedar derecho; si ya ha pasado de atravesado, hacia quedar del revés; y con tres toques, a completar la vuelta
    const fin = Math.sign(q.d) * Math.PI * (q.n > 2 ? 2 : Math.round(Math.max(0, m - 0.33) / Math.PI)), e = q.d - fin;
    q.w = (q.w + (ix * 2.6 * (1 - k) - 7 * k * e) * dt) * Math.exp(-(1.5 + 2.4 * k) * dt);
    q.d += q.w * dt;
    const gira = e * clamp((0.12 + 0.8 * k) * dt, 0, 1), s = Math.sin(q.d);
    c.vh += gira; q.d -= gira;
    c.h = c.vh + q.d;
    c.v = Math.max(0, c.v - (0.4 + 3.2 * s * s) * dt);
    c.st = lerp(c.st, clamp(-e * 0.6, -0.5, 0.5), clamp(dt * 8, 0, 1));
    Object.assign(c, { dz: 1, dw: 0, slip: angDiff(c.vh, c.h) });
    c.dl = c.slip;
    if (q.t > DURA || q.t > 0.6 && Math.abs(e) < 0.1 && Math.abs(q.w) < 0.8 || c.v < 0.6) {
      if (Math.cos(q.d) < 0) c.v = -c.v;   // ha quedado mirando hacia atrás: sigue rodando de espaldas
      Object.assign(c, { vh: c.h, tq: null, dz: 0, dl: 0, slip: 0 });
    }
  }
  const choque = (a, b) => Math.hypot(Math.cos(a.vh) * a.v - Math.cos(b.vh) * b.v, Math.sin(a.vh) * a.v - Math.sin(b.vh) * b.v);
  function toca(a, b, m = 0.15) {
    const p = donde(a, b);
    return Math.abs(p[0]) < b.K.l + m && Math.abs(p[1]) < b.K.w + a.K.w * 0.8 + m;
  }
  function suena(a, b) {
    const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, r = n => (Math.random() - 0.5) * n;
    sfxThump(58, 0.6, 0.3); sfxBurst(0.28, 3800, 300, 0.32);
    for (let i = 0; i < 22; i++) emit(x, groundH(x, z) + 0.5, z, r(7), 1 + Math.random() * 3.5, r(7), 0.16, 0.5);
  }
  return { cola, lado, da, on, lleva, puede, toca, choque, suena };
})();
