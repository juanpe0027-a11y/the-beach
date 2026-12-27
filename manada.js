'use strict';
// =====================================================================================
//  LA CHICA DE LOS PERROS, en la playa de perros (perros.js): morena, bajita y con una manada de todas las razas. Va de la arena al agua y del agua
//  a la arena, y ellos con ella: unos nadan, otros corretean por la orilla, otros se sientan a esperarla y todos se sacuden al salir.
//  Si te acercas, te pregunta si quieres que te cuide el perro (voz-perros.mp3).
//  Es inventada. Cada jugador ve la suya. Los perros nacen de uno en uno, para que no se note al llegar; en el móvil son menos.
//  Los sitios, como en perros.js: a, a lo largo de la orilla; b, hacia el mar.
// =====================================================================================
const MANADA = (() => {
  const QUIEN = ['salchicha', 'husky', 'chihuahua', 'dalmata', 'bulldog', 'caniche', 'salchicha2', 'galgo', 'negro', 'tri', 'dorado'], CUANTOS = PERROS.POCOS ? 7 : QUIEN.length;
  const A0 = -37, A1 = -25;   // su trozo de playa, para no pisar a los que juegan a la pelota
  const M = { f: null, D: [], n: 0, p: null, agua: false, t: 0, q: 0 }, azar = (a, b) => a + Math.random() * (b - a);
  const punto = (a, h, b = 0) => PERROS.sitio(a, PERROS.hasta(a, h) + b);
  const DICE = {
    agua: ['¡Venga, todos al agua!', '¡Al agua, chicos!', '¡Vamos, vamos, que está buenísima!'],
    fuera: ['¡Vamos, fuera todos!', '¡Salchicha, ven aquí!', '¡No me mojéis, que os veo venir!'],
  };

  // ---- ella: al agua hasta la cintura, un rato con ellos, y otra vez a la arena
  function rumbo() {
    M.agua = !M.agua;
    const a = azar(A0, A1);
    M.p = M.agua ? punto(a, -0.5) : punto(a, 0, -azar(3, 6));
    M.t = M.agua ? azar(6, 10) : azar(6, 11);
    PERROS.di(M.f, DICE[M.agua ? 'agua' : 'fuera']);
    for (const d of M.D) if (Math.random() < 0.7) d.t1 = Math.min(d.t1, azar(0, 1.6));   // casi todos van detrás
  }
  // si te acercas a pie, se para, te mira y te lo pregunta; luego sigue a lo suyo un rato
  function pregunta(dt) {
    const f = M.f, d = Math.hypot(R.x - f.x, R.z - f.z);
    M.q -= dt;
    if (M.q < 0 && d < 7 && GAME.running && R.state === 'walk') {
      M.q = 40;
      PERROS.S.dice = 9;   // que no le pise la frase otro de la playa
      VOZ.di('perros', f);
      psSay(f, '¿Quieres que te cuide el perro?', 3.6);
    } else if (d < 20 && M.q < 0) VOZ.pre(['perros']);
    if (M.q < 35.5 || d > 9) return false;
    f.sp = 0;
    psTurn(f, Math.atan2(R.z - f.z, R.x - f.x), dt, 4);
    return true;
  }
  function anda(dt) {
    const f = M.f, hondo = groundH(f.x, f.z) < -0.35;
    if (pregunta(dt)) return;
    if (psGo(f, M.p, hondo ? 0.7 : 1.25, dt)) {
      const d = M.D[Math.floor(performance.now() / 3500) % M.D.length];   // mira a uno y luego a otro
      if (d) psTurn(f, Math.atan2(d.z - f.z, d.x - f.x), dt, 1.8);
      if ((M.t -= dt) < 0) rumbo();
    }
    f.agua = hondo ? 1 : 0;   // con las manos por el agua
  }

  // ---- cada perro: con ella, a nadar, o a correr por la arena
  function elige(d) {
    const q = Math.random(), a = clamp(M.f.x === d.x ? A0 : azar(A0 - 3, A1 + 3), -42, -22);
    d.t1 = azar(3, 8);
    if (q < 0.42) Object.assign(d, { va: 'ella', w: azar(0, TAU), l: azar(1, 2.3), v: azar(2.4, 4) });
    else if (q < (M.agua ? 0.86 : 0.68)) Object.assign(d, { va: 'nada', p: punto(a, -azar(0.4, 0.8) * Math.max(0.6, d.r.s)), v: azar(3.4, 5.4) });
    else Object.assign(d, { va: 'arena', p: punto(a, 0, -azar(0.5, 8)), v: azar(3, 6) });
  }
  function hace(d, dt) {
    if (d === M.D[0]) anda(dt);
    if (d.sac > 0) { d.sp = Math.max(0, d.sp - 9 * dt); return; }   // se está sacudiendo
    if ((d.t1 -= dt) < 0) elige(d);
    const f = M.f, corto = Math.sqrt(d.r.s) * (d.r.pata || 1) ** 0.3, p = d.va === 'ella' ? [f.x + Math.cos(d.w) * d.l, f.z + Math.sin(d.w) * d.l] : d.p;
    const ya = PERROS.anda(d, p, d.v * corto, dt, 0.4), quieto = ya && d.va === 'ella' && d.nada < 0.1;
    if (quieto) {
      PERROS.mira(d, f.x, f.z, dt);
      if (Math.random() < dt * 0.12) PERROS.ladra(d);
    } else if (ya && d.va !== 'ella') d.t1 = Math.min(d.t1, 0.5);
    d.sent += ((quieto && d.fijo ? 1 : 0) - d.sent) * amort(dt, 5);
    d.feliz = 1;
    for (const o of M.D) {   // que no se metan uno dentro de otro
      if (o === d) continue;
      const x = d.x - o.x, z = d.z - o.z, l = Math.hypot(x, z), m = 0.42 * (d.r.s * (d.r.len || 1) + o.r.s);
      if (l < m && l > 1e-3) { const k = (m - l) / l * Math.min(1, dt * 6); d.x += x * k; d.z += z * k; }
    }
  }
  function nace() {
    if (M.D.length >= CUANTOS || M.n++ % 12) return;
    if (!M.f) {
      M.f = PERROS.gente(6, 0, 0, { p: punto(-31, 0, -4) });
      if (M.f) { M.p = [M.f.x, M.f.z]; M.t = 2; }
      return;
    }
    const i = M.D.length, d = PERROS.perro(QUIEN[i], { que: hace, t1: 0, fijo: i % 2, x: M.f.x + azar(-3, 3), z: M.f.z + azar(-3, 3), a: azar(0, TAU) });
    elige(d);
    M.D.push(d);
    PERROS.S.D.push(d);
  }
  return { nace, M, QUIEN };
})();
