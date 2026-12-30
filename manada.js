'use strict';
// =====================================================================================
//  LA CHICA DE LOS PERROS, en la playa de perros (perros.js): morena, bajita y con una manada de todas las razas. Va de la arena al agua y del agua
//  a la arena, y ellos con ella: unos nadan, otros corretean por la orilla, otros se sientan a esperarla y todos se sacuden al salir.
//  Si te acercas, te pregunta si quieres que te cuide el perro (voz-perros.mp3).
//  Y los adiestra (S.e): los llama, vienen en corro, se sientan, hacen piruetas y les da un premio del bolso, uno por uno.
//  Es inventada. Cada jugador ve la suya. Los perros nacen de uno en uno, para que no se note al llegar; en el móvil son menos.
//  Los sitios, como en perros.js: a, a lo largo de la orilla; b, hacia el mar.
// =====================================================================================
const MANADA = (() => {
  const QUIEN = ['salchicha', 'husky', 'chihuahua', 'dalmata', 'bulldog', 'caniche', 'salchicha2', 'galgo', 'negro', 'tri', 'dorado'], CUANTOS = PERROS.POCOS ? 7 : QUIEN.length;
  const A0 = -37, A1 = -25;   // su trozo de playa, para no pisar a los que juegan a la pelota
  const M = { f: null, D: [], n: 0, p: null, agua: false, t: 0, q: 0, e: '', te: 0, s: 6, i: 0 }, azar = (a, b) => a + Math.random() * (b - a);
  const punto = (a, h, b = 0) => PERROS.sitio(a, PERROS.hasta(a, h) + b), va = (v, x, dt, k = 6) => v + (x - v) * amort(dt, k);
  const lejos = () => Math.hypot(R.x - M.f.x, R.z - M.f.z);
  const DICE = {
    agua: ['¡Venga, todos al agua!', '¡Al agua, chicos!', '¡Vamos, vamos, que está buenísima!'],
    fuera: ['¡Vamos, fuera todos!', '¡Salchicha, ven aquí!', '¡No me mojéis, que os veo venir!'],
  };

  // =====================================================================================
  //  EL BOLSO Y LOS BRAZOS DE ELLA
  // =====================================================================================
  function bolso(f) {   // riñonera de premios: cinturón, bolsa con tapa, anilla y un hueso dibujado
    const g = new T.Group(), ro = 0xc8372d, ne = 0x1c1d20, hu = 0xf3ead6, caja = (x, y, z) => new T.BoxGeometry(x, y, z);
    g.add(new T.Mesh(mergeParts([
      [new T.CapsuleGeometry(0.052, 0.075, 6, 14), ro, [0, 0, 0], [0, 0, Math.PI / 2], [1.35, 1, 0.72]], [caja(0.17, 0.02, 0.09), ne, [0, 0.062, 0]],
      [caja(0.05, 0.012, 0.006), hu, [0, -0.005, 0.039]], ...[-1, 1].flatMap(s => [-1, 1].map(v => [new T.SphereGeometry(0.009, 8, 6), hu, [s * 0.027, -0.005 + v * 0.007, 0.039]])),
      [new T.TorusGeometry(0.014, 0.003, 6, 14), 0xb9bdc2, [0.085, 0.03, 0.02]]]), MAT(0xffffff, 0.75, 0, { vertexColors: true })));
    const c = new T.Mesh(new T.TorusGeometry(1, 0.09, 8, 36), MAT(ne, 0.8));
    c.rotation.x = Math.PI / 2;
    c.scale.set(0.158, 0.118, 0.16);
    g.scale.setScalar(1.35);
    f.cinto = c;
    f.bolso = g;
    f.premio = new T.Mesh(new T.CapsuleGeometry(0.011, 0.028, 4, 8), MAT(0x8a5a30, 0.9));
    f.premio.visible = false;
    f.body.add(g, c, f.premio);
  }
  const P = V3();
  function pose(f, h, t) {
    PERROS.pose(f, h, t);
    const w = M.e === 'llama' && f.sp < 0.3 ? 1 : 0, y = (J.hF.y + J.hB.y) / 2 + 0.05, z = (J.hF.z + J.hB.z) / 2;
    f.up = va(f.up || 0, w, 1 / 60, 5);
    f.cinto.position.set(0, y, z + 0.005);
    f.bolso.position.set(-0.1, y - 0.045, z + 0.115);
    f.bolso.rotation.y = -0.55;
    if (f.up > 0.01) {   // los llama con el brazo
      J.aF.lerp(P.set(0.3 + 0.1 * Math.sin(t * 8), 1.62, 0.18), f.up);
      psElb(J.eF, J.sF, J.aF, 1, 0.1);
    }
    const u = M.e === 'premio' ? M.u : -1;   // el premio: la mano al bolso, y del bolso a la boca del perro
    f.premio.visible = u > 0.3 && u < 0.72;
    if (u >= 0) {
      const saca = smooth(0, 0.22, u) * (1 - smooth(0.32, 0.55, u)), da = smooth(0.32, 0.55, u) * (1 - smooth(0.78, 1, u));
      J.aB.lerp(P.set(-0.12, y + 0.03, z + 0.17), saca);
      J.aB.lerp(P.set(-0.07, Math.max(M.boca / f.body.scale.y + 0.03, J.sB.y - 0.6), J.sB.z + 0.42), da);
      psElb(J.eB, J.sB, J.aB, -1, 0.09);
      J.hd.z += 0.07 * da;   // lo mira
      J.hd.y -= 0.03 * da;
      f.premio.position.copy(J.aB);
      f.premio.position.y -= 0.03;
      f.premio.position.z += 0.05;
    }
  }

  // =====================================================================================
  //  EL ADIESTRAMIENTO: llama · sienta · trucos · premio
  // =====================================================================================
  const pasa = e => { M.e = e; M.te = 0; };
  const habla = (n, txt, s) => {
    PERROS.S.dice = 9;
    VOZ.di(n, M.f);
    psSay(M.f, txt, s);
  };
  const boca = d => d.r.s * (d.h + 0.24);   // a qué altura la tiene, sentado
  function corro() {   // los reparte en medio círculo delante de ella, los pequeños en el centro
    const L = [...M.D].sort((a, b) => a.r.s - b.r.s), n = L.length, r = Math.max(2, n * 0.27);
    M.a = PERROS.RMAR - Math.PI / 2;   // a lo largo de la orilla: desde el paseo se les ve de lado, y no a ella de espaldas
    M.c = [M.f.x, M.f.z];
    L.forEach((d, i) => {
      const k = (i % 2 ? 1 : -1) * Math.ceil(i / 2), w = M.a + k * Math.PI * 1.06 / n;
      Object.assign(d, { w, lu: [M.c[0] + Math.cos(w) * r, M.c[1] + Math.sin(w) * r], orden: k, sale: 0, tr: null });
    });
    M.fila = L.sort((a, b) => a.orden - b.orden);
    M.r = r;
  }
  function clase(dt) {
    const f = M.f;
    M.te += dt;
    if (M.e === 'sale') {   // primero, a la arena
      if (psGo(f, M.p, 1.35, dt) || M.te > 40) {
        corro();
        pasa('llama');
        habla('perros-ven', '¡Chicos, venid aquí!', 2.6);
      }
    } else if (M.e === 'llama') {
      f.sp = 0;
      psTurn(f, M.a, dt, 3);
      if (M.te > 2 && M.D.every(d => d.ya) || M.te > 11) {
        pasa('sienta');
        habla('perros-sit', '¡Sentaos! Muy bien.', 2.6);
      }
    } else if (M.e === 'sienta') {
      if (M.te > 3.4) {
        pasa('trucos');
        PERROS.S.dice = 9;
        psSay(f, '¡Arriba! ¡Piruetas!', 2.4);
        M.fila.forEach((d, i) => { d.sale = 0.35 + i * 0.45; });
      }
    } else if (M.e === 'trucos') {
      if (M.te > 0.6 + M.fila.length * 0.45 + 5.4) {
        M.i = 0;
        M.u = 0;
        pasa('premio');
        habla('perros-bien', '¡Muy bien, chicos! ¡Qué listos sois!', 3.4);
      }
    } else {   // de uno en uno, el premio
      const d = M.fila[M.i];
      if (!d) {
        pasa('');
        M.s = azar(28, 45);
        M.agua = false;
        M.t = 1.5;
        M.p = [f.x, f.z];
        return;
      }
      const l = 0.5 + 0.42 * d.r.s * (d.r.len || 1), p = [d.x - Math.cos(d.w) * l, d.z - Math.sin(d.w) * l];
      M.boca = boca(d);
      f.cr = va(f.cr, clamp((0.62 - M.boca) * 1.9, 0, 0.75), dt, 6);
      if (M.u > 0 || psGo(f, p, 1.5, dt) || (M.te > 4 && !M.u)) {
        f.sp = 0;
        psTurn(f, d.w, dt, 6);
        if ((M.u += dt / 1.5) > 0.62 && !(d.come > 0)) d.come = 1.6;
        if (M.u >= 1) {
          M.u = 0;
          M.te = 0;
          M.i++;
        }
      }
    }
    if (M.e !== 'premio') f.cr = va(f.cr, 0, dt);
  }

  // ---- las piruetas, cada raza la suya; u, de 0 a 1
  const TRUCOS = {
    pirueta: [3.1, (q, u) => {   // de pie sobre las patas de atrás, dando dos vueltas
      q.pie = 1.2 * smooth(0, 0.16, u) * (1 - smooth(0.86, 1, u));
      q.gira = 2 * TAU * smooth(0.14, 0.88, u);
      q.alto = 0.02 * Math.abs(Math.sin(u * 40)) * (q.pie > 1 ? 1 : 0);
    }],
    mortal: [1.25, (q, u) => {   // salto mortal hacia atrás
      const v = clamp((u - 0.18) / 0.64, 0, 1);
      q.alto = 2.4 * v * (1 - v) - 0.08 * Math.sin(Math.PI * clamp(u / 0.18, 0, 1));
      q.voltea = TAU * ease(v);
    }],
    croqueta: [2.6, (q, u, d) => {   // se tumba y rueda
      d.tum = smooth(0, 0.18, u) * (1 - smooth(0.84, 1, u));
      q.rueda = TAU * ease(clamp((u - 0.2) / 0.62, 0, 1));
    }],
    cola: [2.4, (q, u) => {   // dos vueltas detrás de la cola
      q.gira = -2 * TAU * ease(u);
      q.alto = 0.05 * Math.abs(Math.sin(u * 22));
    }],
  };
  const SUYO = { salchicha: 'croqueta', husky: 'pirueta', chihuahua: 'pirueta', dalmata: 'mortal', bulldog: 'croqueta', caniche: 'pirueta', salchicha2: 'cola', galgo: 'mortal', negro: 'croqueta', tri: 'cola', dorado: 'pirueta' };
  function truco(d, dt) {
    const q = d.tq || (d.tq = {});
    Object.assign(q, { gira: 0, alto: 0, pie: 0, voltea: 0, rueda: 0 });
    if (!d.tr) return false;
    const [s, f] = TRUCOS[d.tr.k];
    if ((d.tr.u += dt / s) >= 1) {
      d.tr = null;
      d.tum = 0;
      return false;
    }
    f(q, d.tr.u, d);
    return true;
  }
  function enClase(d, dt) {
    if (d.sac > 0 && !d.tr) { d.sp = Math.max(0, d.sp - 9 * dt); return; }
    const f = M.f, corto = Math.sqrt(d.r.s) * (d.r.pata || 1) ** 0.3;
    d.feliz = d.fijo = 1;
    if (M.e === 'trucos' && d.sale > 0 && (d.sale -= dt) <= 0) d.tr = { k: SUYO[d.id] || 'cola', u: 0 };
    if (truco(d, dt)) {
      d.sp = 0;
      d.sent = va(d.sent, 0, dt, 14);
      return;
    }
    d.ya = PERROS.anda(d, d.lu, 5.2 * corto, dt, 0.3);
    if (d.ya) PERROS.mira(d, f.x, f.z, dt);
    d.sent = va(d.sent, d.ya && M.e !== 'llama' ? 1 : 0, dt, 5);
  }

  // =====================================================================================
  //  EL RESTO DEL RATO
  // =====================================================================================
  function rumbo() {   // al agua hasta medio muslo, un rato con ellos, y otra vez a la arena
    M.agua = !M.agua;
    const a = azar(A0, A1);
    M.p = M.agua ? punto(a, -0.5) : punto(a, 0, -azar(3, 6));
    M.t = M.agua ? azar(6, 10) : azar(6, 11);
    PERROS.di(M.f, DICE[M.agua ? 'agua' : 'fuera']);
    for (const d of M.D) if (Math.random() < 0.7) d.t1 = Math.min(d.t1, azar(0, 1.6));   // casi todos van detrás
  }
  // si te acercas a pie, se para, te mira y te lo pregunta; luego sigue a lo suyo un rato
  function pregunta(dt) {
    const f = M.f, d = lejos();
    M.q -= dt;
    if (M.q < 0 && d < 7 && GAME.running && R.state === 'walk') {
      M.q = 40;
      habla('perros', '¿Quieres que te cuide el perro?', 3.6);
    } else if (d < 25) VOZ.pre(['perros', 'perros-ven', 'perros-sit', 'perros-bien']);
    if (M.q < 35.5 || d > 9) return false;
    f.sp = 0;
    M.s = Math.min(M.s, 0.5);   // y después, la demostración
    psTurn(f, Math.atan2(R.z - f.z, R.x - f.x), dt, 4);
    return true;
  }
  function anda(dt) {
    const f = M.f, hondo = groundH(f.x, f.z) < -0.35;
    f.agua = hondo ? 1 : 0;   // con las manos por el agua
    if (M.e) return clase(dt);
    f.cr = va(f.cr, 0, dt);
    if (pregunta(dt)) return;
    if ((M.s -= dt) < 0 && lejos() < 45 && M.D.length >= CUANTOS) {
      M.p = punto(clamp(PERROS.lado(f.x, f.z), A0 + 2, A1 - 1), 0, -5.5);
      pasa('sale');
      return;
    }
    if (psGo(f, M.p, hondo ? 0.7 : 1.25, dt)) {
      const d = M.D[Math.floor(performance.now() / 3500) % M.D.length];   // mira a uno y luego a otro
      if (d) psTurn(f, Math.atan2(d.z - f.z, d.x - f.x), dt, 1.8);
      if ((M.t -= dt) < 0) rumbo();
    }
  }

  // ---- cada perro: con ella, a nadar, o a correr por la arena
  function elige(d) {
    const q = Math.random(), a = azar(A0 - 3, A1 + 3);
    d.t1 = azar(3, 8);
    if (q < 0.42) Object.assign(d, { va: 'ella', w: azar(0, TAU), l: azar(1, 2.3), v: azar(2.4, 4) });
    else if (q < (M.agua ? 0.86 : 0.68)) Object.assign(d, { va: 'nada', p: punto(a, -azar(0.4, 0.8) * Math.max(0.6, d.r.s)), v: azar(3.4, 5.4) });
    else Object.assign(d, { va: 'arena', p: punto(a, 0, -azar(0.5, 8)), v: azar(3, 6) });
  }
  function hace(d, dt) {
    if (d === M.D[0]) anda(dt);
    if (M.e && M.e !== 'sale' && d.lu) return enClase(d, dt);
    if (d.sac > 0) { d.sp = Math.max(0, d.sp - 9 * dt); return; }   // se está sacudiendo
    if ((d.t1 -= dt) < 0) elige(d);
    const f = M.f, corto = Math.sqrt(d.r.s) * (d.r.pata || 1) ** 0.3, p = d.va === 'ella' ? [f.x + Math.cos(d.w) * d.l, f.z + Math.sin(d.w) * d.l] : d.p;
    const ya = PERROS.anda(d, p, d.v * corto, dt, 0.4), quieto = ya && d.va === 'ella' && d.nada < 0.1;
    if (quieto) {
      PERROS.mira(d, f.x, f.z, dt);
      if (Math.random() < dt * 0.12) PERROS.ladra(d);
    } else if (ya && d.va !== 'ella') d.t1 = Math.min(d.t1, 0.5);
    d.sent = va(d.sent, quieto && d.sienta ? 1 : 0, dt, 5);
    d.feliz = 1;
    d.fijo = 0;
    for (const o of M.D) {   // que no se metan uno dentro de otro
      if (o === d) continue;
      const x = d.x - o.x, z = d.z - o.z, l = Math.hypot(x, z), m = 0.42 * (d.r.s * (d.r.len || 1) + o.r.s);
      if (l < m && l > 1e-3) { const k = (m - l) / l * Math.min(1, dt * 6); d.x += x * k; d.z += z * k; }
    }
  }
  function nace() {
    if (M.D.length >= CUANTOS || M.n++ % 12) return;
    if (!M.f) {
      M.f = PERROS.gente(6, 0, 0, { p: punto(-31, 0, -4), pose });
      if (!M.f) return;
      bolso(M.f);
      M.p = [M.f.x, M.f.z];
      M.t = 2;
      return;
    }
    const i = M.D.length, d = PERROS.perro(QUIEN[i], { que: hace, t1: 0, fijo: 0, sienta: i % 2, x: M.f.x + azar(-3, 3), z: M.f.z + azar(-3, 3), a: azar(0, TAU) });
    elige(d);
    M.D.push(d);
    PERROS.S.D.push(d);
  }
  return { nace, M, QUIEN };
})();
