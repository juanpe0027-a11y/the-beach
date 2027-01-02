'use strict';
// =====================================================================================
//  LOS DE LA MÁQUINA EN POLIS Y CACOS (cacos.js), cuando estás solo en la sala. Si eres poli, un caco huye por las calles (cacos-rutas.js) hasta su
//  escondite; si eres caco, te siguen un coche patrulla y un quad por donde vas pasando, y se te echan encima. Van por la calzada, esquivan a los demás
//  coches, frenan en las curvas y los choques les quitan la carrerilla igual que a ti. Solo existen en tu móvil: a la sala no sale nada.
// =====================================================================================
const CACOBOT = (() => {
  const SAL = [424, 426, 428, 430, 432, 434, 436, 438].map(z => [-1141, z]);   // de la puerta de la tienda a donde empiezan las rutas
  let L = [], D = null, yo = null, tr = [], figs = {}, TS = 0;
  const solido = (x, z) => { const k = groundC(x, z); return urbSolid(x, z) || k === G_.BUILD || k === G_.BASIN || k === G_.ROCK || enAuto(x, z, 0.25) ||
    groundH(x, z) < -0.3; };
  const libre = (a, b, c, d, w = 1) => {   // ¿se puede ir derecho?
    const l = Math.hypot(c - a, d - b), n = Math.ceil(l / 1.5), u = -(d - b) / (l || 1) * w, v = (c - a) / (l || 1) * w;
    for (let i = 1; i < n; i++) { const x = lerp(a, c, i / n), z = lerp(b, d, i / n); if (solido(x + u, z + v) || solido(x - u, z - v)) return false; }
    return true;
  };
  const mer = () => D && D.j === 'mercante';   // empieza en moto de agua: hasta que se suben al coche los lleva mercante-bots.js
  function nuevo(e, n, k) {
    const c = mer() ? CACOS.coche(e, n, k) : CACOS.pon(CACOS.coche(e, n, k), ...CACOS.salida(e, n)), quad = c.K.quad;
    c.npc = 1;
    const p = mkCop(c, quad ? 0 : -1, n);
    const b = { e, c, p, v: 0, des: 0, quie: 0, mal: 0, atras: 0, aton: 0, gol: 0, sin: 0, pr: false, i: 0 };
    if (mer()) MERBOT.nace(b, n);
    return b;
  }
  function empieza(d, y) {
    quita();
    D = d; yo = y; tr = [];
    if (mer()) {
      L = d.mio ? [nuevo(0, 0, 'p'), nuevo(0, 1, 'p')] : [nuevo(1, 0, 't')];
      return;
    }
    if (d.mio) {
      L = [nuevo(0, 0, 'p'), nuevo(0, 1, 'q')];
      // hasta la gasolinera; luego, detrás de ti
      tr = [[-1200, 473], [-1172, 477], [-1155, 477], [-1149.5, 472], [-1152.5, 461], [-1153.5, 444], [-1149, 438.5], [-1142, 436]];
    } else {
      y.tipoBot = d.sem % 2 ? 't' : 'n';
      const b = nuevo(1, 0, y.tipoBot), m = CACOS.escondites(d.sem + 5);
      L = [b];
      b.metas = m; b.k = 0; b.P = [...SAL, ...CACORUT.ruta(0, m[0] + 1)]; b.i = 0; b.pol = 0;
    }
  }
  function acaba() { for (const b of L) b.fuera = true; }
  function quita() {
    for (const b of L) { b.c.npc = 0; if (b.coche) b.coche.npc = 0; if (b.p.fig) b.p.fig.inn.visible = false; }
    L = [];
  }

  // =====================================================================================
  //  CONDUCIR: hacia un punto, a una velocidad, apartándose de lo que haya delante
  // =====================================================================================
  function guia(b, x, z, vT, dt, caza) {
    const c = b.c, co = Math.cos(c.h), si = Math.sin(c.h);
    let pega = false, q = 0, va = 99;
    if (TOQUE.on(c)) {   // le han dado: va cruzado y no manda él
      TOQUE.lleva(c, dt);
      b.aton -= dt; b.gol -= dt;
      const X = c.x + Math.cos(c.vh) * c.v * dt, Z = c.z + Math.sin(c.vh) * c.v * dt;
      if (solido(X + Math.cos(c.vh) * c.K.w, Z + Math.sin(c.vh) * c.K.w)) c.v = 0; else { c.x = X; c.z = Z; }
      c.spin += c.v * dt / c.K.r;
      if (Math.random() < dt * 30) emit(c.x, groundH(c.x, c.z) + 0.15, c.z, Math.random() - 0.5, 0.8, Math.random() - 0.5, 0.6, 0.9);
      return 0;
    }
    for (const o of CARS) {
      if (o === c || o === caza || o.K.ski || o.K.para || o.apa && !o.pk) continue;
      const suyo = CACHOQ.es(o) && (o.npc || o.who || o === CAR);   // a los de la persecución no los rodea: frena un poco, y si se tocan, se empujan
      const dx = o.x - c.x, dz = o.z - c.z;
      if (Math.abs(dx) > 26 || Math.abs(dz) > 26) continue;
      const a = co * dx + si * dz, l = -si * dx + co * dz, hueco = o.K.w + c.K.w + 0.55;
      if (a < 0 || a > c.K.l + 4 + Math.abs(c.v) * 0.9 || Math.abs(l) > hueco + 0.5) continue;
      if (Math.abs(l) < hueco && a < c.K.l + o.K.l + 1.2) pega = true;
      if (suyo && (c.cac === o.cac || Math.cos(o.h - c.h) * o.v > 3)) { if (a < c.K.l + o.K.l + 2.5) va = Math.min(va, Math.abs(o.v)); continue; }
      const s = b.lado || (l > 0 ? -1 : 1), e = (s > 0 ? l + hueco + 0.7 : l - hueco - 0.7);
      if (Math.abs(e) > Math.abs(q)) q = e;
    }
    for (const a of [1.5, 4]) for (const l of [1.25, -1.25]) {   // un poco más lejos de la pared que tenga al lado
      if (!q && solido(c.x + co * a - si * l, c.z + si * a + co * l) && !solido(c.x + co * a + si * l, c.z + si * a - co * l)) q = -Math.sign(l) * 0.9;
    }
    // se aparta deprisa y vuelve despacio: si no, iba dando volantazos contra cada pared y cada coche aparcado
    b.des = lerp(b.des, clamp(q, -4.2, 4.2), clamp(dt * (Math.abs(q) > Math.abs(b.des) ? 3.2 : 0.9), 0, 1));
    b.aton -= dt; b.gol -= dt;
    if (b.atras > 0) {   // marcha atrás, para salir de donde se ha quedado
      b.atras -= dt;
      c.v += clamp(-4.5 - c.v, -9 * dt, 7 * dt);
      avanza(b, dt, 0.5 * (b.lado || 1));
      return 0;
    }
    const cer = clamp(Math.hypot(x - c.x, z - c.z) / 12, 0.25, 1);   // apuntando cerca, el mismo metro gira mucho más
    const X = x - si * b.des * cer, Z = z + co * b.des * cer, an = angDiff(c.h, Math.atan2(Z - c.z, X - c.x)), v = Math.max(1.5, Math.abs(c.v));
    let w = clamp(an * 3.4, -11 / v, 11 / v);
    w = b.w = lerp(b.w || 0, clamp(w, -2.1, 2.1), clamp(dt * 11, 0, 1));   // el volante no salta de un lado a otro
    const quiere = b.aton > 0 ? 0 : pega ? 0 : Math.min(vT, va, 5 + 17 * smooth(1.25, 0.1, Math.abs(an)));
    c.v += clamp(quiere - c.v, -(b.aton > 0 || pega ? 15 : 9) * dt, (c.K.ac || 6) * 1.05 * dt);
    avanza(b, dt, w);
    // lleva un rato sin moverse y nadie lo ha cogido: sale hacia atrás y prueba por el otro lado
    b.mal = Math.abs(c.v) < 0.8 && b.aton <= 0 ? b.mal + dt : Math.max(0, b.mal - dt * 2);
    if (b.mal > 2.1) { b.mal = 0; b.atras = 1.3; b.lado = -(b.lado || 1); b.des = 0; setTimeout(() => { b.lado = 0; }, 3800); }
    return v;
  }
  function avanza(b, dt, w) {
    const c = b.c, h = c.h + w * dt * (c.v < 0 ? -1 : 1) * smooth(0, 2.5, Math.abs(c.v)), x = c.x + Math.cos(h) * c.v * dt, z = c.z + Math.sin(h) * c.v * dt,
      s = Math.sign(c.v) || 1,
      px = x + Math.cos(h) * c.K.l * s, pz = z + Math.sin(h) * c.K.l * s;
    c.st = lerp(c.st, clamp(w / Math.max(2, Math.abs(c.v)) * 2.5, -0.5, 0.5), clamp(dt * 7, 0, 1));
    c.h = h; c.vh = h; c.spin += c.v * dt / c.K.r; c.gas = b.aton > 0 ? 0 : 0.6;
    if (solido(px, pz) && !solido(c.x, c.z)) { c.v *= -0.25; b.mal += 0.5; return; }
    c.x = x; c.z = z;
    if (Math.abs(c.v) > 7 && Math.abs(w) > 1 && Math.random() < dt * 14) emit(x - Math.cos(h) * 1.2, groundH(x, z) + 0.15, z - Math.sin(h) * 1.2,
      Math.random() - 0.5, 0.7, Math.random() - 0.5, 0.45, 0.7);
  }
  // lo que se puede correr con lo que viene por delante en la ruta
  function curva(P, i, v, vm) {
    let m = vm;
    for (let k = 2; k < 4 + v * 0.9; k += 2) {
      const a = P[Math.min(P.length - 1, i + k)], b = P[Math.min(P.length - 1, i + k + 3)], c = P[Math.min(P.length - 1, i + k - 2)];
      const g = Math.abs(angDiff(Math.atan2(a[1] - c[1], a[0] - c[0]), Math.atan2(b[1] - a[1], b[0] - a[0])));
      if (g > 0.18) m = Math.min(m, 6 + 7.5 * smooth(1.3, 0.18, g) + k * 0.75);
    }
    return m;
  }
  function avance(P, i, x, z) {   // por qué punto de la ruta va
    let m = 1e9, j = i;
    for (let k = Math.max(0, i - 4); k < Math.min(P.length, i + 26); k++) { const d = (P[k][0] - x) ** 2 + (P[k][1] - z) ** 2; if (d < m) { m = d; j = k; } }
    return j;
  }

  // =====================================================================================
  //  EL CACO
  // =====================================================================================
  function caco(b, dt) {
    const c = b.c;
    if (b.pr) { c.v *= Math.exp(-5 * dt); return; }
    b.i = avance(b.P, b.i, c.x, c.z);
    const S = CACORUT.SITIOS, [mx, mz] = S[b.metas[b.k]], f = Math.hypot(mx - c.x, mz - c.z), me = { x: c.x, z: c.z }, d = Math.hypot(R.x - c.x, R.z - c.z);
    const ult = b.metas.length - 1;
    if (b.k < ult && f < (mer() ? 62 : 14)) {   // ha llegado y hay policía: al siguiente
      b.k++;
      b.P = CACORUT.ruta(b.metas[b.k - 1] + 1, b.metas[b.k] + 1); b.i = 0;
      b.i = avance(b.P, 0, c.x, c.z);
      msg('El caco cambia de ' + (mer() ? 'sitio' : 'escondite'), 2.4);
    } else if (b.k === ult && f < 9) { D.gana(1, 'El caco'); return; }
    const v = Math.abs(c.v);
    let n = 3 + Math.round(v * 0.28), q = b.P[Math.min(b.P.length - 1, b.i + n)];
    while (n > 2 && !libre(c.x, c.z, ...q)) q = b.P[Math.min(b.P.length - 1, b.i + --n)];   // sin recortar por las esquinas
    // corre más si te tiene encima, y se confía si te ha perdido de vista
    const vm = d < 30 ? 19.5 : d > 260 ? 12 : d > 130 ? 15.5 : 18;
    guia(b, q[0], q[1], curva(b.P, b.i, v, vm), dt);
    const P = CACOS.polis(), cer = P.some(p => Math.hypot(p.x - me.x, p.z - me.z) < 9);
    b.sin = cer && Math.abs(c.v) < 1.2 && yo.t > 8 ? b.sin + dt : Math.max(0, b.sin - dt * 2);
    if (b.sin >= 1) { b.pr = true; VOZ.di('pol-a-preso', R); D.gana(0, yo && D.nombre(NET.id)); }
  }
  function golpe(q) {   // lo embisten: a la tercera se queda parado
    const b = L.find(w => w.c === q.c);
    if (b && b.mar) { MERBOT.golpe(b); return; }
    if (!b || b.gol > 0) return;
    b.gol = 0.6;
    b.n = (b.n || 0) + 1;
    if (!TOQUE.da(CAR, b.c)) b.c.v *= 0.35;
    b.aton = b.n % 3 ? 0 : 3;   // a la tercera se le cala
  }

  // =====================================================================================
  //  LOS POLIS: por donde has pasado, y derechos a ti en cuanto te ven
  // =====================================================================================
  function miga() {
    if (mer() && MERC.tramo() !== 'tierra' && MERC.tramo() !== 'pie') return;   // por el agua no hay coche que siga
    const e = tr[tr.length - 1];
    if (!e || Math.hypot(e[0] - R.x, e[1] - R.z) > 3) { tr.push([R.x, R.z]);
      if (tr.length > 900) { tr.splice(0, 300); for (const b of L) b.i = Math.max(0, b.i - 300); } }
  }
  function poli(b, dt, n, t) {
    const c = b.c, d = Math.hypot(R.x - c.x, R.z - c.z), mv = inCar() ? Math.abs(CAR.v) : 0;
    if ((b.mira = (b.mira || 0) - dt) < 0) {   // ¿te ve?, ¿puede atajar?
      b.mira = 0.35 + n * 0.1;
      b.ve = d < 48 && libre(c.x, c.z, R.x, R.z, c.K.w * 0.8);
      if (!b.ve) for (let k = tr.length - 1; k > b.i; k -= 3) if (Math.hypot(tr[k][0] - c.x, tr[k][1] - c.z) < 42 &&
        libre(c.x, c.z, ...tr[k], c.K.w + 0.45)) { b.i = k; break; }
    }
    while (b.i < tr.length - 1 && Math.hypot(tr[b.i][0] - c.x, tr[b.i][1] - c.z) < 5.5) b.i++;
    b.lej = d > 210 ? (b.lej || 0) + dt : 0;
    // se ha perdido: aparece por detrás, sin que se vea
    if (b.lej > 5 && Math.hypot(camera.position.x - c.x, camera.position.z - c.z) > 190 && tr.length > 60) {
      const k = Math.max(0, tr.length - 44 - n * 6);
      [c.x, c.z] = tr[k]; b.i = k + 1; b.lej = 0; c.v = 14;
      c.h = c.vh = Math.atan2(tr[k + 1][1] - c.z, tr[k + 1][0] - c.x);
    }
    const goma = clamp((d - 45) / 14, 0, 6), a = b.ve ? Math.min(d / 20, 0.9) : 0, lado = (n ? 1 : -1) * (d > 9 ? 1.5 : 0);
    let [x, z] = b.ve ? [R.x + Math.cos(R.h) * mv * a - Math.sin(R.h) * lado, R.z + Math.sin(R.h) * mv * a + Math.cos(R.h) * lado] : tr[b.i] || [R.x, R.z];
    // pegado a ti, busca la esquina de atrás
    const cierra = b.ve && inCar() && d < 17 && mv > 5 && b.aton <= 0 && b.gol < 1;
    if (cierra) { b.ld = TOQUE.lado(c, CAR, b.ld || (n ? 1 : -1)); [x, z] = TOQUE.cola(c, CAR, b.ld); } else b.ld = 0;
    const vm = b.ve ? Math.min(21.5, mv + 3.5 + d * 0.16) : 18.5 + goma;
    guia(b, x, z, d < 6.5 && mv < 1.5 ? 0 : b.ve ? vm : curva(tr, b.i, Math.abs(c.v), vm), dt, b.aton > 0 ? null : CAR);
    if (inCar() && b.gol <= 0 && CACOS.toca(c, CAR, 0.25)) {   // te da y se queda un momento atontado: ahí te puedes escapar
      if (CACOS.choque(c, CAR) > 2.5) { CACOS.dado(c); const mas = CAR.tq && CAR.tq.n < 3 && Math.random() < 0.5; b.gol = mas ? 0.7 : 3.4; b.aton = mas ? 0 : 1.2; c.v *= mas ? 0.85 : 0.6; } else if (mv > 2) c.v = Math.min(c.v, mv);
    }
  }

  // =====================================================================================
  //  CADA FOTOGRAMA
  // =====================================================================================
  function figura(b, n) {
    const k = b.e + '-' + n;
    figs[k] ||= b.e ? CACOSAS.HACE.caco() : CACOSAS.HACE.poli(n);
    return b.p.fig = figs[k];
  }
  function tick(dt, t, seg = 0) {
    if (!L.length) return;
    if (dt && D.mio) miga();
    L.forEach((b, n) => {
      if (dt && !b.fuera) { if (b.mar && (b.e || seg > 3 + n)) MERBOT.tick(b, dt, n); else if (b.mar); else if (b.e) caco(b, dt); else if (seg > 2.5 + n * 1.3) poli(b, dt, n, t); }
      if (!b.p.fig && (TS -= 1) < 0) { figura(b, n); TS = 20; }
    });
  }
  function pinta(dt, t) {   // los conductores, cuando los coches ya están apoyados en el suelo
    for (const b of L) if (b.p.fig) {
      const d = Math.hypot(b.c.x - camera.position.x, b.c.z - camera.position.z), I = b.p.fig.inn;
      I.visible = d < 260 && CACOS.cine !== 'fin' && !(b.e && CACOS.cine);
      if (I.visible && b.mar && MERBOT.pinta(b, dt, t)) continue;
      if (I.visible) copShow(b.p, { cars: [b.c], cops: [b.p], c: b.c, m: 'pat' }, dt, t);
    }
  }
  const de = e => L.filter(b => b.e === e).map(b => ({ x: b.c.x, z: b.c.z, v: Math.abs(b.c.v), c: b.c, id: 'bot', nm: 'El caco', pr: b.pr }));
  return { empieza, acaba, curva, libre, pasa: (x, z) => !solido(x, z), quita, tick, pinta, golpe, de, get L() { return L; }, get tr() { return tr; } };
})();
window.__CAC = CACOS;   // ya está todo lo de polis y cacos
