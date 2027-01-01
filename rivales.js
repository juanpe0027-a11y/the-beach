'use strict';
// =====================================================================================
//  LOS RIVALES: corredores que lleva el juego en la carrera de minimotos (minimotos-carrera.js) y en el circuito de buggys (crono.js). Montado en
//  la máquina, arriba salen los botones para elegir contra cuántos: de 0 a los que queden libres. Se guarda para la próxima.
//  Toda la carrera de los rivales se calcula entera en la parrilla (ensaya): sale solo del número de carrera y de cuántos son, así que en la sala
//  todos ven a los mismos en el mismo sitio, y basta con mandar cuántos (último dato de st.mr y de st.bg). Los elige quien abre la carrera.
//  Van con las máquinas que están libres en el parque: aquí solo se mueve su dibujo, y al acabar vuelven a estar donde estaban.
//  A ti te esquivan: ni chocan ni atropellan a nadie. Los del drift sí se tocan contigo (golpea, en drift-choque.js).
// =====================================================================================
const RIVAL = (() => {
  const NM = IS_MOBILE, PASO = 0.1, GUARDA = 'beach-rivales';
  let ELE = { mini: 5, bug: 3 };
  try {
    ELE = { ...ELE, ...JSON.parse(localStorage.getItem(GUARDA) || '{}') };
  } catch (e) { /* sin memoria del navegador, dura lo que la partida */ }
  const semilla = a => () => {   // números al azar que salen iguales en todos los móviles
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  // =====================================================================================
  //  UNA CARRERA. o: { k: su nombre, C: el trazado, L: las máquinas, K: la ficha, vueltas, vm: a cuánto llegan, ag: lo que agarran, ac: lo que
  //  aceleran, fr: lo que frenan, largo y ancho: el sitio que ocupa cada uno, sale(i): [metros, lado] en la parrilla, pareja(h, s): de qué lado se te pone, freno(s): 1 o menos }
  // =====================================================================================
  function carrera(o) {
    const { C } = o, { M, LARGO, SX, SZ, SH, SK } = C, mod = i => ((i % M) + M) % M, LIM = new Float32Array(M);
    for (let i = 0; i < M; i++) LIM[i] = Math.min(o.vm, Math.sqrt(o.ag / Math.max(0.001, Math.abs(SK[i])))) * (o.freno ? o.freno(i * C.PASO) : 1);
    for (let i = M * 2; i > 0; i--) LIM[mod(i - 1)] = Math.min(LIM[mod(i - 1)], Math.sqrt(LIM[mod(i)] ** 2 + 2 * o.fr * C.PASO));   // frenar a tiempo
    const S = { clave: '', n: 0, nb: 0, t: 0, B: [], on: false };
    function punto(s, d) {   // entre dos puntos del trazado, sin escalones: [x, z, rumbo, curva]
      const u = s / C.PASO, i = Math.floor(u), f = u - i, a = mod(i), b = mod(i + 1), h = SH[a] + angDiff(SH[a], SH[b]) * f;
      return [lerp(SX[a], SX[b], f) - Math.sin(h) * d, lerp(SZ[a], SZ[b], f) + Math.cos(h) * d, h, lerp(SK[a], SK[b], f)];
    }
    // corre la carrera de principio a fin y apunta dónde está cada uno cada décima
    function ensaya(n, nb) {
      const az = semilla(n * 131 + nb * 7 + 5), borde = C.W - o.ancho * 0.6, meta = o.vueltas * LARGO;
      const B = Array.from({ length: nb }, (_, i) => {
        const [s, d] = o.sale(i, n);
        return { s, d, v: 0, li: d, ma: 0, f1: az() * 6, f2: 0.03 + az() * 0.03, sal: 0.1 + az() * 0.45, S: [s], D: [d], fin: 0, vf: 0 };
      });
      // uno muy bueno, uno flojo y los demás entre medias, repartidos al azar por la parrilla
      const ORD = B.map((_, i) => i).sort(() => az() - 0.5);
      ORD.forEach((i, j) => { B[i].ma = nb > 1 ? lerp(0.95, 0.78, j / (nb - 1)) + (az() - 0.5) * 0.02 : o.nivel ? o.nivel(n) : 0.88; });
      for (let k = 1; k < 4000 && B.some(b => b.s < meta + 60); k++) {
        const t = k * PASO;
        for (const b of B) {
          const i = mod(Math.floor(b.s / C.PASO)), cu = SK[mod(i + Math.round(9 / C.PASO))];
          let q = LIM[i] * b.ma * (1 + b.f2 * Math.sin(b.s * 0.013 + b.f1)), d = b.li * 0.55 + borde * 0.7 * Math.tanh(cu * 30);
          if (t < b.sal) q = 0;
          if (b.s > meta + 12) q = Math.min(q, 5);
          for (const c of B) {   // el que va delante: se abre para pasarlo, y si no cabe espera
            const h = c.s - b.s;
            if (c === b || h < -0.4 * o.largo || h > o.largo * 2.6) continue;
            const l = b.d - c.d;
            if (Math.abs(l) > o.ancho * 1.5) continue;
            const lado = Math.abs(l) > 0.25 ? Math.sign(l) : c.d > 0 ? -1 : 1, cabe = Math.abs(c.d + lado * o.ancho) < borde ? lado : -lado;
            d = c.d + cabe * o.ancho * 1.2;
            if (h > 0 && h < o.largo * 1.4 && Math.abs(l) < o.ancho * 0.9) q = Math.min(q, c.v * (h < o.largo ? 0.72 : 0.96));
          }
          b.v += clamp(q - b.v, -o.fr * PASO, o.ac * (1 - 0.6 * b.v / o.vm) * PASO);
          b.d += clamp(clamp(d, -borde, borde) - b.d, -1, 1) * Math.min(1, b.v / 5) * 1.7 * PASO;
          const s = b.s + b.v * PASO;
          if (!b.fin && s >= meta) b.fin = t - PASO * (s - meta) / Math.max(0.1, s - b.s);
          b.s = s;
          b.S.push(s);
          b.D.push(b.d);
        }
      }
      return B;
    }
    const lee = (b, t) => {   // [metros, lado, velocidad, lo que se va de lado]
      const u = clamp(t / PASO, 0, b.S.length - 1.001), i = u | 0, f = u - i;
      return [lerp(b.S[i], b.S[i + 1], f), lerp(b.D[i], b.D[i + 1], f), (b.S[i + 1] - b.S[i]) / PASO, (b.D[i + 1] - b.D[i]) / PASO];
    };
    function arma(n, nb) {
      const c = n + '/' + nb;
      if (S.clave === c) return;
      quita();
      Object.assign(S, { clave: c, n, nb, t: 0, on: nb > 0, B: ensaya(n, nb).map(b => ({ ...b, c: null, e: 0, y: null, vy: 0, q: new T.Quaternion(),
        spin: 0, lean: 0 })) });
    }
    function quita() {
      for (const b of S.B) if (b.c) b.c.quieto = null;   // que se vuelva a posar en su sitio (jeep.js)
      for (const f of FIG[o.k]) if (f) f.inn.visible = false;
      Object.assign(S, { clave: '', on: false, B: [], nb: 0 });
    }
    // cada uno coge una máquina libre; si alguien se sube a la suya, se busca otra
    const ocupada = c => !!c.who || CAR === c && (inCar() || /pass|steal|geton/.test(WK.ph)) || !!(c.used && Math.abs(c.v) > 0.3);
    function reparte() {
      for (const b of S.B) if (b.c && ocupada(b.c)) b.c = null;
      for (const b of S.B) if (!b.c) b.c = (o.orden ? o.orden(o.L) : [...o.L].reverse()).find(c => !ocupada(c) && !S.B.some(q => q.c === c)) || null;
    }
    const X = V3(), Y = V3(), Z = V3(), yo = { s: 0, d: 0, va: false };
    function pon(t, dt, gt) {   // t: segundos desde el semáforo
      S.t = t;
      if (!S.on) return;
      reparte();
      const p0 = CAR.K && (CAR.K === o.K || o.L.includes(CAR)) && WK.ph === 'drive' ? C.donde(CAR.x, CAR.z) : null;
      S.B.forEach((b, i) => {
        const [s, d0, v, vd] = lee(b, t), c = b.c, f = figura(o, i);
        if (!c) {
          if (f) f.inn.visible = false;
          return;
        }
        let e = 0;
        if (p0) {   // si te tiene al lado o encima, se aparta
          const h = ((p0[0] - s + LARGO * 1.5) % LARGO + LARGO) % LARGO - LARGO / 2, l = d0 + b.e - p0[1], w = o.ancho * 1.25;
          if (Math.abs(h) < o.largo * 1.3 && Math.abs(l) < w) {
            const lado = o.pareja ? o.pareja(h, s) : Math.abs(p0[1]) > C.W - w ? -Math.sign(p0[1]) : l > 0 ? 1 : -1;   // pareja: de qué lado se le pone
            e = p0[1] + lado * w - d0;
          }
        }
        if (o.golpea) b.e += clamp((e - b.e) * 1.5, -1.3, 1.3) * dt;   // se abre guiando, sin saltos
        else b.e = lerp(b.e, e, clamp(dt * (e ? 7 : 1.2), 0, 1));
        const d = clamp(d0 + b.e, 0.4 - C.W, C.W - 0.4), [x0, z0, hr, k] = punto(s, d),
          cz = o.cruza ? lerp(b.cz || 0, o.cruza(s, v), clamp(dt * 4.5, 0, 1)) : 0, h0 = hr + Math.atan2(vd, Math.max(3, v)) + cz,   // cz: lo cruzado que va
          [x, z, h] = o.golpea ? o.golpea(b, x0, z0, h0, hr, v, d, dt) : [x0, z0, h0],
          D = Math.hypot(x - camera.position.x, z - camera.position.z);
        const ve = D < (FLOJO ? 90 : NM ? 150 : 280), g = c.m.g;
        const { ax, tk } = c.K;   // en las minimotos hay de dos clases (motillo.js)
        g.visible = ve;
        Object.assign(b, { x, z, h, v, s, cz });
        if (o.humo && ve) o.humo(b, x, z, dt);
        if (f) f.inn.visible = ve && D < (FLOJO ? 60 : 130);
        if (!ve) {
          b.y = null;
          return;
        }
        if (o.capa) o.capa(s);   // por arriba o por debajo del puente (drift-pista.js)
        const co = Math.cos(h), si = Math.sin(h), en = (a, q) => groundH(x + co * a - si * q, z + si * a + co * q), w = [en(ax, -tk), en(ax, tk),
          en(-ax, -tk), en(-ax, tk)];
        const y = (w[0] + w[1] + w[2] + w[3]) / 4 - 0.012;
        if (o.capa) DRPISTA.como(null);
        let p = (w[0] + w[1] - w[2] - w[3]) / (4 * ax), r = (w[1] + w[3] - w[0] - w[2]) / (4 * tk), aire = false;
        if (b.y === null || dt <= 0) [b.y, b.vy] = [y, 0];
        else if (o.salta) {   // coge vuelo en los saltos y cae
          b.vy -= 9.8 * dt;
          const q = b.y + b.vy * dt;
          aire = q > y + 0.03;
          if (!aire) b.vy = clamp((y - b.y) / dt, -9, 6);
          b.y = aire ? q : y;
          if (aire) [p, r] = [clamp(b.vy / Math.max(5, v), -0.35, 0.35), 0];
        } else b.y = lerp(b.y, y, clamp(dt * (o.firme || 14), 0, 1));
        b.lean = lerp(b.lean, clamp(Math.atan(v * v * k / 9.8) * (o.K.bike ? 1.05 : -0.08), -0.72, 0.72), clamp(dt * 7, 0, 1));
        r -= Math.tan(b.lean);
        X.set(co, p, si).normalize();
        Z.set(-si, r, co).normalize();
        Y.crossVectors(Z, X).normalize();
        Z.crossVectors(X, Y);
        b.q.slerp(basisQ(X, Y, Z), dt > 0 ? clamp(dt * 13, 0, 1) : 1);
        b.spin += v * dt / c.K.r;
        g.position.set(x, b.y, z);
        g.quaternion.copy(b.q);
        const st = clamp(k * (o.K.bike ? 0.7 : 2.4) - cz * 0.95, cz ? -0.6 : -0.4, cz ? 0.6 : 0.4);
        dressJeep(c.m, st, b.spin, '');
        g.updateMatrixWorld(true);
        if (f && f.inn.visible) monta(o, f, b, st, gt + i * 1.7, D);
        if (o.salta && !aire && D < 90 && Math.random() < dt * (NM ? 2 : 5) * v / 12) PISTA.polvo(x - co * 1.4, b.y + 0.25, z - si * 1.4, -co * 2,
          0.8, -si * 2);
      });
    }
    // para el marcador: cuántos me llevan ventaja, y cuántos han llegado antes que yo
    const delante = pr => S.B.filter(b => lee(b, S.t)[0] > pr).length, antes = tot => S.B.filter(b => b.fin && b.fin < tot).length;
    FIG[o.k] = [];
    return { S, o, LIM, arma, quita, pon, delante, antes, punto, ensaya, dura: () => Math.max(0, ...S.B.map(b => b.fin)) };
  }

  // =====================================================================================
  //  LOS QUE LAS LLEVAN: con su casco. Se crean de uno en uno, cuando ya hacen falta
  // =====================================================================================
  const FIG = {}, falso = { v: 0, st: 0, q: null, K: null };
  const ROPA = [[0.62, 0.05, 0.05], [0.06, 0.2, 0.62], [0.72, 0.52, 0.04], [0.05, 0.36, 0.16], [0.7, 0.7, 0.72], [0.06, 0.06, 0.07], [0.66, 0.2, 0.03]];
  let espera = 0;
  function figura(o, i) {
    const L = FIG[o.k];
    if (L[i] || L.length < i || espera > 0 || !(RIDERS.kai || RIDERS.leo)) return L[i];
    espera = 6;
    const c = ROPA[i % ROPA.length], f = psBuild({ k: 'bot', x: 0, z: 0, h: 0, top: c, bot: i % 2 ? c.map(v => v * 0.35) : [0.04, 0.04, 0.05],
      face: ['kai', 'pol2', 'nico', 'leo', 'pol3', 'soc', 'pol1'][i % 7], src: i % 2 ? 'leo' : 'kai', sz: [0.97, 0.97] });
    if (!f) return null;
    if (NM) f.inn.traverse(m => { m.castShadow = false; });
    MXMOD.casco(f.h, true, o.K.casco && MINIMOD.casco());
    f.inn.visible = false;
    return L[i] = f;
  }
  function monta(o, f, b, st, t, D) {
    f.inn.position.set(...b.c.K.seat).applyQuaternion(b.q).add(b.c.m.g.position);
    f.inn.quaternion.copy(b.q);
    f.salto = (f.salto || 0) + 1;
    if (D > 30 && f.salto % 3) return;   // de lejos, la postura se rehace menos veces
    f.inn.updateMatrixWorld(true);
    const C = CAR;
    CAR = Object.assign(falso, { v: b.v, st, q: b.q, K: b.c.K, lean: b.lean });
    try {
      poseSeat(st, t, b.c.K.quad, falso);
    } finally {
      CAR = C;
    }
    poseHuman(f.h, J);
  }

  // =====================================================================================
  //  LOS BOTONES DE ARRIBA: − Rivales 5 +
  // =====================================================================================
  const css = document.createElement('style');
  css.textContent = `#riB { position: absolute; left: 50%; top: calc(66px + env(safe-area-inset-top)); transform: translateX(-50%); display: flex; align-items: center; gap: 8px; padding: 5px; border-radius: 999px;
  background: rgba(20, 24, 30, .78); color: #fff; font: 800 16px system-ui, sans-serif; pointer-events: auto; white-space: nowrap; }
#riB[hidden] { display: none; }
#riB button { width: 46px; height: 46px; border: 0; border-radius: 50%; background: #ffc56b; color: #14181e; font: 900 26px/1 system-ui, sans-serif; touch-action: manipulation; }
#riB button:disabled { opacity: .3; }
#riB span { min-width: 104px; text-align: center; }
@media (orientation: portrait) { #riB { top: calc(150px + env(safe-area-inset-top)); } }`;
  document.head.append(css);
  const caja = document.createElement('div');
  caja.id = 'riB';
  caja.hidden = true;
  caja.innerHTML = '<button type="button" aria-label="Menos rivales">−</button><span></span><button type="button" aria-label="Más rivales">+</button>';
  $('hud').append(caja);
  const [menos, letra, mas] = caja.children, V = { k: '', max: 0, fijo: null, visto: 0 };
  const pide = d => {
    if (!V.k || V.fijo !== null) return;
    ELE[V.k] = clamp(Math.min(ELE[V.k], V.max) + d, 0, V.max);
    try {
      localStorage.setItem(GUARDA, JSON.stringify(ELE));
    } catch (e) { /* da igual */ }
    V.toca = true;
    pinta();
  };
  for (const [b, d] of [[menos, -1], [mas, 1]]) {
    b.addEventListener('pointerdown', e => {
      e.stopPropagation();
      e.preventDefault();
      pide(d);
    });
    b.addEventListener('click', e => { if (!e.detail) pide(d); });   // con el teclado
  }
  function pinta() {
    const n = V.fijo ?? Math.min(ELE[V.k], V.max), tx = n ? `${n} ${n > 1 ? 'rivales' : 'rival'}` : 'Sin rivales';
    if (letra.textContent !== tx) letra.textContent = tx;
    menos.hidden = mas.hidden = V.fijo !== null;
    menos.disabled = n <= 0;
    mas.disabled = n >= V.max;
  }
  // la carrera dice en cada fotograma que toca elegir. max: cuántos caben; fijo: los ha elegido otro. Devuelve si se acaba de tocar
  function elige(k, max, fijo = null) {
    Object.assign(V, { k, max, fijo, visto: 3 });
    pinta();
    const q = V.toca;
    V.toca = false;
    return q;
  }
  const cuantos = (k, max) => clamp(ELE[k] | 0, 0, Math.max(0, max));

  // =====================================================================================
  //  LAS DOS CARRERAS. fuente(): la mía o, si no corro, la de quien esté corriendo por allí
  // =====================================================================================
  const mini = carrera({ k: 'mini', C: MCIR, L: MINI.L, K: MINI.K, vueltas: 3, vm: 17, ag: 13 * 0.7, ac: 5.4, fr: 6, largo: 1.5, ancho: 0.85,
    orden: L => {   // una moto negra, una minimoto, y así, para que corran mezcladas
      const A = L.filter(c => c.K !== MINI.K).reverse(), B = L.filter(c => c.K === MINI.K).reverse();
      return B.flatMap((c, i) => (A[i] ? [A[i], c] : [c]));
    },
    sale: i => [-(2.3 + i * 2.2), i % 2 ? 1.2 : -1.2] });
  const bug = carrera({ k: 'bug', C: TRAZO, L: BUGGYS.L, K: BUGGYS.L[0].K, vueltas: 3, vm: 16.5, ag: 9, ac: 7, fr: 7, largo: 3.6, ancho: 2, salta: true,
    sale: i => [[9, -2.2], [9, 2.2], [15, -2.2]][i],
      freno: s => (TRAZO.cierre(s) > 0.2 ? 0.62 : TRAZO.SALTOS.some(j => s > j.s - j.r - 12 && s < j.s) ? 0.86 : 1) });
  const T_ = { mini: 0, bug: 0 }, TOPES = { mini: 7, bug: 3 }, MAS = [];   // MAS: carreras de otros archivos (drift.js)
  function fuente(k, clave, lugar, mia) {   // [número, cuántos, segundos] o null. En la sala: [fase, número, metros, décimas, …, …, cuántos]
    if (mia) return mia;
    if (Math.hypot(camera.position.x - lugar[0], camera.position.z - lugar[1]) > 420) return null;
    const corre = k === 'bug' ? 3 : 2;
    for (const id of Object.keys(NET.peers).sort()) {
      const P = NET.peers[id], q = P.st && P.st[clave], ed = (performance.now() - P.seen) / 1000;
      if (!q || !(q[6] > 0) || ed > 4.5 || q[0] < corre - 1) continue;
      const n = clamp(q[6] | 0, 0, TOPES[k] || 5), va = q[1] + '/' + n === R_[k].S.clave;
      return [q[1], n, q[0] < corre ? 0 : q[0] === corre ? q[3] / 10 + ed : va ? T_[k] : q[3] / 10];
    }
    return null;
  }
  const R_ = { mini, bug };
  function suma(k, c, clave, x, z, riv) {   // otra carrera con rivales: su clave en la sala, dónde está y quién dice cómo va la mía
    R_[k] = c;
    T_[k] = 0;
    MAS.push({ k, clave, p: [x, z], riv });
  }
  function lleva(k, F, dt, t) {
    const c = R_[k];
    if (!F || !F[1]) {
      if (c.S.clave) c.quita();
      return;
    }
    const nueva = c.S.clave !== F[0] + '/' + F[1];
    c.arma(F[0], F[1]);
    T_[k] = nueva || Math.abs(T_[k] + dt - F[2]) > 0.5 || F[2] === 0 ? F[2] : lerp(T_[k] + dt, F[2], 0.05);
    c.pon(T_[k], nueva ? 0 : dt, t);
  }
  function tick(dt, t) {   // después de que cada coche se pose en su sitio (juego.js)
    espera--;
    if (V.visto > 0 && --V.visto === 0) V.k = '';
    const on = V.visto > 0 && GAME.running;
    if (caja.hidden === on) caja.hidden = !on;
    lleva('mini', fuente('mini', 'mr', MCIR.punto(0), MINI.riv()), dt, t);
    lleva('bug', fuente('bug', 'bg', TRAZO.punto(0), CRONO.riv()), dt, t);
    for (const m of MAS) lleva(m.k, fuente(m.k, m.clave, m.p, m.riv()), dt, t);
  }
  return { mini, bug, carrera, suma, elige, cuantos, tick, FIG, ELE, caja, V };
})();
window.__RIV = RIVAL;
