'use strict';
// =====================================================================================
//  LOS REMOLQUES: el jeep y los quads llevan bola detrás. Se enganchan al volante, con un botón, los remolques de las dos motos de rescate y los
//  dos del parking de Canet (la zodiac y otra moto de agua). Junto al mar se echa al agua lo que lleven y, vacíos, se vuelve a recoger.
//  Cada remolque es el de su moto (c.tr2) y va con ella: c.onT = está encima.   T.tug = qué coche lo lleva (su sitio en CARS; -1, suelto)
//  Se manda st.rm = [[remolque, cuántas veces ha cambiado, coche, x, z, rumbo]…]; enganchado, cada uno lo mueve detrás del suyo.
// =====================================================================================
const REM = (() => {
  const { bar } = MOTO_T, ALU = 0xc9ced1, ZINC = 0x9aa1a5, NEG = 0x17191b, GOMA = 0x1c1d1e, ROJO = 0xb01512, r2 = v => Math.round(v * 100) / 100;
  const mat = MAT(0xffffff, 0.55, 0.15, { vertexColors: true, side: T.DoubleSide }), BOLA = 0.45;   // BOLA: a qué altura va la bola
  const malla = (P, g) => { const o = new T.Mesh(mergeParts(P), mat); o.castShadow = o.receiveShadow = true; g.add(o); return o; };

  // ---- cómo son. L: del eje al enganche; alto: a qué altura va lo que lleva; an: dónde caen las ruedas
  function remolque({ L, alto, an, r, col, zod }) {
    const g = new T.Group(), P = [], y = r + 0.12, x0 = zod ? -2 : -1.55, x1 = zod ? 1.2 : 0.75, w = zod ? 0.5 : 0.42;
    for (const s of [-1, 1]) {
      P.push(bar([x0, y, s * w], [x1, y, s * w], 0.032, col), bar([x1, y, s * w], [L - 0.55, y + 0.02, 0], 0.032, col));
      P.push([new T.BoxGeometry(zod ? 2.5 : 1.8, 0.07, 0.12), NEG, [-0.3, alto + (zod ? 0.08 : 0.09), s * 0.3], [s * -0.35, 0, 0]]);   // las cunas, forradas
      for (const x of [-1, 0.45]) P.push(bar([x, y, s * 0.32], [x, alto + 0.05, s * 0.3], 0.02, col));
      const arco = new T.CylinderGeometry(r + 0.09, r + 0.09, 0.24, 18, 1, true, Math.PI / 2, Math.PI);   // guardabarros
      P.push([arco, NEG, [-0.25, r, s * an], [Math.PI / 2, 0, 0]], bar([-0.25, y, s * w], [-0.25, r + 0.09, s * (an - 0.1)], 0.022, col));
    }
    for (const x of [x0, -0.25, x1]) P.push(bar([x, y, -w], [x, y, w], 0.03, col));
    P.push(bar([-0.25, r, -an], [-0.25, r, an], 0.028, ZINC), bar([L - 0.6, y + 0.02, 0], [L, BOLA + 0.03, 0], 0.036, col));
    P.push([new T.BoxGeometry(0.24, 0.09, 0.1), NEG, [L - 0.06, BOLA + 0.04, 0]], [new T.BoxGeometry(0.2, 0.02, 0.03), ROJO, [L - 0.12, BOLA + 0.12, 0]]);
    P.push(bar([L - 1.05, y, 0], [L - 1.05, alto + 0.5, 0], 0.03, col), [new T.CylinderGeometry(0.06, 0.06, 0.12, 14), ROJO, [L - 1.05, alto + 0.42, 0], [Math.PI / 2, 0, 0]]);
    P.push([new T.BoxGeometry(0.05, 0.11, zod ? 1.9 : 1.6), col, [x0 - 0.12, y + 0.02, 0]], [new T.BoxGeometry(0.02, 0.1, 0.42), 0xf2f2ee, [x0 - 0.155, y + 0.02, 0]]);
    for (const s of [-1, 1]) P.push([new T.BoxGeometry(0.03, 0.09, 0.2), ROJO, [x0 - 0.155, y + 0.02, s * (zod ? 0.8 : 0.66)]]);
    malla(P, g);
    const rueda = mergeParts([[new T.TorusGeometry(r - 0.075, 0.085, 10, 22), GOMA], [new T.CylinderGeometry(r - 0.12, r - 0.12, 0.1, 16), 0xd8dadb, [0, 0, 0], [Math.PI / 2, 0, 0]],
      ...[0, 1, 2, 3].map(i => [new T.CylinderGeometry(0.02, 0.02, 0.115, 6), NEG, [Math.cos(i * 1.571) * 0.09, Math.sin(i * 1.571) * 0.09, 0], [Math.PI / 2, 0, 0]])]);
    const ru = [-1, 1].map(s => { const o = new T.Mesh(rueda, mat); o.position.set(-0.25, r, s * an); o.castShadow = true; g.add(o); return o; });
    const pata = jockey(L - 0.72, g);
    scene.add(g);
    return { g, ru, pata };
  }
  function jockey(x, g) {   // la ruedecita de delante: apoyada cuando está suelto, recogida cuando lo llevan
    const o = new T.Group();
    malla([bar([0, -0.3, 0.1], [0, 0.32, 0.1], 0.022, ZINC), [new T.CylinderGeometry(0.09, 0.09, 0.05, 14), GOMA, [0, -0.33, 0.1], [Math.PI / 2, 0, 0]], bar([0, 0.32, 0.1], [0.1, 0.36, 0.1], 0.012, NEG)], o);
    o.position.set(x, 0.42, 0);
    g.add(o);
    return o;
  }

  // ---- las bolas: el jeep y todos los quads
  const TUG = CARS.filter(c => c === JEEP || c.K.quad === true && c.K.n === 'QUAD' && !c.K.ski && !c.K.bike);

  // ---- el parking de Canet, en la explanada junto a la calle: la zodiac, la moto de agua y un quad para llevarlos
  const PX = -1893, PZ = 161, nuevo = [];
  {
    const q = mkCar({ x: PX + 6.5, z: PZ + 6, h: Math.PI }, QUAD.K);
    q.m = makeQuad();
    CARS.push(q);
    TUG.push(q);
    RCG.L.push({ c: q, i: CARS.indexOf(q), casa: { x: q.x, z: q.z, h: q.h }, sol: 0 });
  }
  const pon = (home, K, m, forma) => {
    const c = mkCar({ ...home }, K);
    Object.assign(c, { home, m, onT: true, vy: 0, air: false, lean: 0, say: 0, fold: 1, tr2: { ...home } });
    const R_ = remolque(forma);
    c.trl = R_.g;
    CARS.push(c);
    nuevo.push(Object.assign(c.tr2, { c, home, nuevo: true, ...R_, L: forma.L, alto: forma.alto, r: forma.r }));
    return c;
  };
  const zod = pon({ x: PX - 3, z: PZ, h: Math.PI / 2 }, ZOD.K, ZOD.build(), { L: 3.05, alto: 0.52, an: 1.08, r: 0.3, col: ZINC, zod: true });
  zod.zone = MOTOS[0].zone;
  const mm = makeMoto();
  mm.g.remove(mm.sled);   // esta no lleva camilla
  delete mm.sled;
  const moto = pon({ x: PX + 1, z: PZ, h: Math.PI / 2 }, { ...MOTO_K, nm: 'MOTO DE AGUA' }, mm, { L: 2.5, alto: 0.46, an: 0.78, r: 0.27, col: ALU });
  const L = [...MOTOS.map(c => {   // los de rescate: el de siempre, con la lanza más larga
    const x = Object.assign(c.tr2, { c, home: c.home, L: 2.3, alto: 0.38, r: 0.25 });
    malla([bar([1.4, 0.36, 0], [2.3, BOLA + 0.02, 0], 0.034, 0x9ea4a8), [new T.BoxGeometry(0.24, 0.09, 0.1), NEG, [2.24, BOLA + 0.04, 0]]], c.trl);
    x.g = c.trl;
    x.pata = jockey(1.75, c.trl);
    return x;
  }), ...nuevo];
  L.forEach((x, i) => Object.assign(x, { i, tug: -1, n: 0, k: 1, sol: 0, giro: 0, va: null }));

  // la bola se pone lo último, cuando cada uno tiene ya sus piezas
  const bolaDe = c => -(c === JEEP ? c.K.l + 0.26 : c.K.l + 0.16);
  const ponBola = c => {
    const x = bolaDe(c);
    malla([bar([x + 0.4, BOLA - 0.1, 0], [x, BOLA - 0.1, 0], 0.03, NEG), bar([x, BOLA - 0.1, 0], [x, BOLA - 0.02, 0], 0.016, ALU), [new T.SphereGeometry(0.036, 14, 10), 0xe6eaec, [x, BOLA, 0]]], c.m.g);
  };
  TUG.forEach(ponBola);

  const lleva = c => { const i = CARS.indexOf(c); return L.find(x => x.tug === i) || null; };
  const mio = c => CAR === c && inCar(), punta = x => [x.x + Math.cos(x.h) * x.L, x.z + Math.sin(x.h) * x.L];
  const bola = c => { const b = bolaDe(c); return [c.x + Math.cos(c.h) * b, c.z + Math.sin(c.h) * b]; };
  const cosa = x => x.c.K.rampa ? 'la barca' : x.c.K.zod ? 'la zodiac' : 'la moto';
  // agua donde flota y desde la que todavía se hace pie
  const hondo = (x, z) => groundC(x, z) === G_.SEA && groundH(x, z) < -0.68 && !solidAt(x, z, 'moto');
  // en la rampa del Náutico vale la dársena, pero solo con el remolque ya metido en la rampa
  const RA = MAR.ra, enRampa = x => { const d = (x.x - RA.o[0]) * RA.n[0] + (x.z - RA.o[1]) * RA.n[1]; return d > 2.4 && d < 14 && Math.hypot(x.x - RA.o[0] - RA.n[0] * d, x.z - RA.o[1] - RA.n[1] * d) < 4; };
  const pie = () => [RA.o[0] + RA.n[0] * (RA.l + 4.5), RA.o[1] + RA.n[1] * (RA.l + 4.5)];
  const orilla = x => enRampa(x) ? pie() : groundC(x.x, x.z) === G_.QUAY ? null : nearestSpot(x.x, x.z, hondo, 20, 1);   // desde el muelle, no
  const libre = c => !c.who && !c.npc && !mio(c) && !(WK.ph === 'pass' && CAR === c);
  // la que no se puede coger andando: la lleva un coche o su remolque está lejos del mar
  const atada = c => { const x = c.tr2; return !!(x && x.L && c.onT && (c.K.rampa || x.tug >= 0 || x.nuevo && !nearestSpot(c.x, c.z, hondo, 45, 4))); };
  const ocupa = c => { const x = c.tr2; return !!(x && x.L && (x.tug >= 0 || x.va || x.nuevo)); };

  // ---- para quien los recoge (arrastre.js y recoge.js)
  const atareada = c => { const x = c.tr2; return !!(x && x.L && (x.tug >= 0 || x.va || x.nuevo && c.onT)); };   // con su remolque o a medio subir
  const lejos = c => { const x = c.tr2; return !!(x && x.nuevo && (x.tug >= 0 || Math.hypot(x.x - x.home.x, x.z - x.home.z) > 2.5)); };   // primero vuelve el remolque
  function ata(x, i) { Object.assign(x, { tug: i, f: [x.x, x.z, x.h], k: 0, eje: null, pt: null }); marca_(x); }
  function aCasa(x) {   // el remolque a su sitio y, si la lleva encima, la barca o la moto también
    const c = x.c, H = x.home, n = (c.n || 0) + 1;
    if (c.onT) { motoHome([c]); c.n = n; }
    Object.assign(x, { x: H.x, z: H.z, h: H.h, tug: -1, va: null, n: x.n + 1 });
  }

  // ---- enganchar y soltar
  function cerca() {   // el remolque suelto más a mano del coche que llevas
    const [a, b] = bola(CAR);
    let m = null, d = 5.2;
    for (const x of L) {
      if (x.tug >= 0 || x.c.onT && !libre(x.c)) continue;
      const [u, v] = punta(x), e = Math.min(Math.hypot(u - a, v - b), Math.hypot(x.x - a, x.z - b));
      if (e < d) [m, d] = [x, e];
    }
    return m;
  }
  const marca_ = x => { x.n++; if (x.c.onT) { x.c.n = (x.c.n || 0) + 1; x.c.used = true; x.c.tgt = null; } };
  function engancha(x) {
    x.tug = CARS.indexOf(CAR);
    x.f = [x.x, x.z, x.h];
    x.k = 0;
    marca_(x);
    sfxThump(120, 0.4, 0.12);
    say('ENGANCHADO<small>' + (x.c.onT ? 'llévalo a la orilla y échala al agua' : 'arrímate a ' + cosa(x) + ' para recogerla') + '</small>', 'clean', 2.6);
  }
  function suelta(x) {
    x.tug = -1;
    x.va = null;
    marca_(x);
  }
  function engancharOSoltar() {
    if (!S.a) return;
    if (S.a === 1) engancha(S.x); else { suelta(S.x); sfxThump(90, 0.3, 0.12); }
    S.t = 0;
  }
  // ---- al agua y de vuelta
  function agua() {
    const x = S.x, c = x && x.c;
    if (!S.b) return;
    c.n = (c.n || 0) + 1;
    c.used = true;
    c.tgt = null;
    c.v = c.st = 0;
    if (S.b === 1) {
      c.onT = false;
      x.va = { t: 0, baja: true, p: S.p, h: enRampa(x) ? Math.atan2(RA.n[1], RA.n[0]) : seaward(...S.p) };
      sfxSplash(0.4);
    } else x.va = { t: 0, p: [c.x, c.z], h: c.h };
    S.t = 0;
  }
  const DUR = 2.8;
  function viaje(x, dt) {   // lo que va entre el remolque y el agua: sale por detrás, sin atravesar nada
    const c = x.c, v = x.va;
    if (c.who || mio(c)) { x.va = null; return; }
    v.t += dt;
    const u = clamp(v.t / DUR, 0, 1), k = v.baja ? 1 - u : u, D = c.K.zod ? 5 : 4, ax = x.x - Math.cos(x.h) * D, az = x.z - Math.sin(x.h) * D;
    const q = ease(clamp(k / 0.55, 0, 1)), s = ease(clamp((k - 0.55) / 0.45, 0, 1));   // q: del agua a detrás del remolque; s: de ahí a encima
    c.x = lerp(lerp(v.p[0], ax, q), x.x, s);
    c.z = lerp(lerp(v.p[1], az, q), x.z, s);
    c.h = c.vh = v.h + angDiff(v.h, x.h) * q;
    v.s = s;
    if (u < 1) return;
    x.va = null;
    c.n = (c.n || 0) + 1;
    if (v.baja) {
      say('AL AGUA<small>bájate y súbete a ' + cosa(x) + '</small>', 'clean', 2.6);
      return;
    }
    c.onT = true;
    c.fold = 1;
    sfxThump(80, 0.4, 0.16);
    say((c.K.rampa ? 'BARCA' : c.K.zod ? 'ZODIAC' : 'MOTO') + ' EN EL REMOLQUE', 'clean', 1.8);
  }

  // ---- detrás del coche: el enganche va en la bola y las ruedas ruedan hacia donde apuntan, sin irse de lado. Con eso sale solo lo de verdad:
  //      marcha atrás el remolque se va al lado contrario del volante, hay que contravolantear y, si te pasas, hace la tijera (TOPE) y toca ir adelante
  const TOPE = 1.15, ATRAS = 2.3;
  // el tope de la rampa del Náutico: marcha atrás, el eje no pasa del final de la losa ni se sale por los lados o por el canto del muelle
  const FIN = 7.8;
  function sinSuelo(px, pz, h) {
    if (Math.hypot(px - RA.o[0], pz - RA.o[1]) > 60) return false;
    return [-0.75, 0.75].some(s => {
      const X = px - Math.sin(h) * s, Z = pz + Math.cos(h) * s;
      return marAt(X, Z) === 1 || (X - RA.o[0]) * RA.n[0] + (Z - RA.o[1]) * RA.n[1] > FIN && marAt(X, Z) === 2 && MAR.ram(X, Z) < 1;
    });
  }
  function sigue(x, dt) {
    const c = CARS[x.tug], [a, b] = bola(c), e = x.eje || [x.x, x.z], v = Math.abs(c.v);
    let g = angDiff(c.h, Math.atan2(b - e[1], a - e[0]));
    if (c.v < -0.05) {
      if (Math.abs(g) < 0.05 && Math.abs(c.st) < 0.03) g *= Math.exp(-dt * v);   // recto y sin tocar el volante, sigue recto
      if (mio(c)) {
        if (c.v < -ATRAS) c.v = -ATRAS;
        if (Math.abs(g) >= TOPE && x.k >= 1) { c.v = 0; if (GAME.t - (x.av || -99) > 6) { x.av = GAME.t; sfxThump(110, 0.35, 0.14); say('HACE LA TIJERA<small>acelera hacia delante para enderezarlo</small>', 'info', 2); } }
      }
    }
    if (!mio(c) && x.hr) g += angDiff(g, angDiff(c.h, x.hr)) * clamp(dt * 5, 0, 1);   // el de otro, como lo ve él
    g = clamp(g, -TOPE, TOPE);
    const h = c.h + g, px = a - Math.cos(h) * x.L, pz = b - Math.sin(h) * x.L;
    if (mio(c) && x.k >= 1) {
      if (c.v < 0 && x.firme && sinSuelo(px, pz, h)) {   // se queda donde estaba; hacia delante sale
        const q = x.firme;
        if (c.v < -0.5) sfxThump(90, 0.35, 0.14);
        [c.x, c.z, c.h] = q.c;
        c.vh = c.h;
        c.v = 0;
        [x.x, x.z] = x.eje = q.e.slice();
        x.h = q.h;
        return;
      }
      x.firme = { c: [c.x, c.z, c.h], e: [px, pz], h };
    } else x.firme = null;
    x.eje = [px, pz];
    x.k = Math.min(1, x.k + Math.max(dt, 0) / 0.9);
    const k = ease(x.k), f = x.f;
    x.giro += c.v * Math.max(dt, 0) / x.r;
    x.x = k < 1 ? lerp(f[0], px, k) : px;
    x.z = k < 1 ? lerp(f[1], pz, k) : pz;
    x.h = k < 1 ? f[2] + angDiff(f[2], h) * k : h;
  }
  const A = V3(), B = V3(), Q0 = new T.Quaternion(), V = V3();
  function pinta(x, dt) {
    const c = x.c, t = x.tug >= 0 ? CARS[x.tug] : null, cs = Math.cos(x.h), sn = Math.sin(x.h);
    if (!t && c.onT) { x.x = c.x; x.z = c.z; x.h = c.h; } else if (c.onT) { c.x = x.x; c.z = x.z; c.h = c.vh = x.h; c.tgt = null; c.v = 0; }
    if (x.pata) x.pata.position.y = t ? 0.62 : 0.42;
    if (!t && !x.nuevo) return;   // el de rescate, suelto, lo coloca moto.js
    const g0 = groundH(x.x, x.z), [px, pz] = punta(x);
    let y1 = groundH(px, pz);
    if (t) y1 = lerp(y1, A.set(bolaDe(t), 0, 0).applyQuaternion(t.m.g.quaternion).y + t.m.g.position.y, ease(x.k));
    const ro = (groundH(x.x - sn * 0.7, x.z + cs * 0.7) - groundH(x.x + sn * 0.7, x.z - cs * 0.7)) / 1.4;
    A.set(cs, clamp((y1 - g0) / x.L, -0.5, 0.5), sn).normalize();
    B.set(-sn, clamp(ro, -0.4, 0.4), cs);
    V.crossVectors(B, A).normalize();
    B.crossVectors(A, V);
    x.g.position.set(x.x, g0, x.z);
    x.g.quaternion.slerp(basisQ(A, V, B), dt < 0 || x.k < 1 ? 1 : clamp(dt * 14, 0, 1));
    if (x.ru) for (const o of x.ru) o.rotation.z = -x.giro;
    x.g.visible = Math.hypot(x.x - camera.position.x, x.z - camera.position.z) < 900;
    if (!c.onT && !x.va) return;
    const m = c.m.g, s = x.va ? x.va.s || 0 : 1, y = m.position.y;   // encima, y si el agua ya la levanta, flotando
    V.set(0, x.alto, 0).applyQuaternion(x.g.quaternion).add(x.g.position);
    if (c.onT) V.y = Math.max(V.y, surfaceH(x.x, x.z, GAME.t) - 0.2);
    if (c.onT) m.position.copy(V); else m.position.y = lerp(y, V.y, s);
    m.quaternion.slerp(Q0.copy(x.g.quaternion), s);
    c.q.copy(m.quaternion);
    c.y = c.ly = m.position.y;
    m.updateMatrixWorld(true);
    if (c.m.sled) dressSled(c.m, c.fold);
  }

  // ---- lo de los demás: manda quien lo ha cambiado el último
  const net = () => { const l = L.filter(x => x.n).map(x => x.tug >= 0 ? [x.i, x.n, x.tug, 0, 0, mio(CARS[x.tug]) ? r2(x.h) || 0.01 : 0] : [x.i, x.n, -1, r2(x.x), r2(x.z), r2(x.h)]); return l.length ? l : null; };
  function recibe() {
    for (const id in NET.peers) {
      const P = NET.peers[id], l = SH.live(P) && P.st.rm;
      if (l) for (const [i, n, tug, px, pz, h] of l) {
        const x = L[i];
        if (x && tug >= 0 && tug === x.tug && h) x.hr = h;
        if (!x || tug >= 0 && !TUG.includes(CARS[tug]) || n < x.n || n === x.n && !(tug >= 0 && x.tug > tug)) continue;
        x.n = n;
        if (tug >= 0 && CARS[tug]) {
          if (tug !== x.tug) Object.assign(x, { tug, f: [x.x, x.z, x.h], k: 0, va: null, eje: null });
        } else {
          Object.assign(x, { tug: -1, x: px, z: pz, h, va: null });
          if (x.c.onT) Object.assign(x.c, { x: px, z: pz, h, vh: h, tgt: null });
        }
      }
    }
  }
  // ---- lo que se queda tirado y ya no ve nadie, a su sitio
  const solos = (a, b) => Math.hypot(R.x - a, R.z - b) > 170 && SH.solo(a, b, 170);
  function recoge(x, dt) {
    const c = x.c, H = x.home, fuera = Math.hypot(x.x - H.x, x.z - H.z) > 2.5 || Math.hypot(c.x - H.x, c.z - H.z) > 2.5;
    if (!fuera || x.tug >= 0 || !libre(c) || !solos(x.x, x.z) || !solos(c.x, c.z)) { x.sol = 0; return; }
    x.sol += dt;
    if (x.sol < 60 || Object.keys(NET.peers).some(id => SH.live(NET.peers[id]) && id < NET.id)) return;
    x.sol = 0;
    const n = (c.n || 0) + 1;
    motoHome([c]);
    c.n = n;
    Object.assign(x, { x: H.x, z: H.z, h: H.h, n: x.n + 1 });
  }

  // ---- los botones: solo al volante y casi parado
  const S = { a: 0, b: 0, x: null, p: null, t: 0 }, boton = (id, f) => {
    const b = document.createElement('button');
    b.id = id;
    b.style.display = 'none';
    b.addEventListener('click', f);
    $('hud').append(b);
    return b;
  };
  const b1 = boton('bRem', engancharOSoltar), b2 = boton('bBot', agua), b3 = boton('bRca', () => otraCam());
  b3.setAttribute('aria-label', 'Cámara');
  ICO.fondo(b3, 'camera');
  // ---- las cámaras del remolque: la de siempre, mirando hacia atrás por encima del coche, a ras de agua desde un lado y desde arriba
  const VC = ['DETRÁS', 'EL REMOLQUE', 'DE LADO', 'DESDE ARRIBA'], C = { m: 0, y: false }, P1 = V3(), P2 = V3();
  function otraCam() {
    if (!(mio(CAR) && lleva(CAR))) return false;
    C.m = (C.m + 1) % VC.length;
    C.y = false;
    msg('CÁMARA: ' + VC[C.m], 1.2);
    return true;
  }
  function camara(dt) {   // true si la pone ella
    if (!C.m) return false;
    const x = WK.ph === 'drive' && lleva(CAR);
    if (!x) { C.m = 0; WK.look = null; return false; }
    const c = CAR, port = camera.aspect < 1, q = port ? 1.35 : 1, ch = Math.cos(c.h), sh = Math.sin(c.h), th = Math.cos(x.h), tz = Math.sin(x.h);
    if (C.m === 1) { P1.set(c.x + ch * 2.6 * q, c.y + 4.1 * q, c.z + sh * 2.6 * q); P2.set(x.x + th * 0.8, groundH(x.x, x.z), x.z + tz * 0.8); }
    else if (C.m === 2) {
      if (!C.y) C.s = Math.sin(angDiff(x.h, Math.atan2(camera.position.z - x.z, camera.position.x - x.x))) < 0 ? -1 : 1;   // por el lado en el que ya estabas
      const d = 6.6 * q; P1.set(x.x - tz * d * C.s - th * 1.2, 1.5, x.z + th * d * C.s - tz * 1.2); P2.set(x.x + th * 0.7, groundH(x.x, x.z) + 0.15, x.z + tz * 0.7);
      P1.y += Math.max(0, groundH(x.x, x.z));
    } else { const mx = lerp(c.x, x.x, 1.25), mz = lerp(c.z, x.z, 1.25); P1.set(mx - ch * 3, c.y + 14 * q, mz - sh * 3); P2.set(mx - ch * 0.6, c.y, mz - sh * 0.6); }
    P1.y = Math.max(P1.y, Math.max(groundH(P1.x, P1.z), surfaceH(P1.x, P1.z, GAME.t)) + 0.55);
    const fov = port ? 72 : 58;
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    if (!WK.look) WK.look = P2.clone();
    window.engancha(x.x, x.z, CAM.pos.copy(camera.position), WK.look);
    CAM.pos.lerp(P1, C.y ? amort(dt, 4) : amort(dt, 6));
    WK.look.lerp(P2, amort(dt, 6));
    if (CAM.pos.distanceTo(P1) < 0.6) C.y = true;
    if (CAM.pos.distanceTo(P1) > 40) { CAM.pos.copy(P1); WK.look.copy(P2); }
    camera.position.copy(CAM.pos);
    camera.lookAt(WK.look);
    return true;
  }
  addEventListener('keydown', e => {
    if (e.repeat || WK.ph !== 'drive' || !S.x || document.activeElement && document.activeElement.tagName === 'INPUT') return;
    if (e.code === 'KeyR') engancharOSoltar(); else if (e.code === 'KeyT') agua();
  });
  function mira() {
    const va = GAME.running && R.state === 'walk' && WK.ph === 'drive' && TUG.includes(CAR) && Math.abs(CAR.v) < 2.6, x = va ? lleva(CAR) : null;
    S.a = S.b = 0;
    S.x = x || (va ? cerca() : null);
    if (S.x && !(x && x.va)) S.a = x ? 2 : 1;
    if (x && !x.va && x.k >= 1) {
      const c = x.c;
      if (c.onT) { S.p = orilla(x); S.b = S.p ? 1 : 0; } else if (libre(c) && Math.hypot(c.x - x.x, c.z - x.z) < 16) S.b = 2;
    }
    const t1 = S.a === 1 ? 'ENGANCHAR REMOLQUE' : 'SOLTAR REMOLQUE', t2 = S.b === 1 ? 'ECHAR AL AGUA' : S.x && S.x.c.K.zod ? 'RECOGER ' + (S.x.c.K.rampa ? 'LA BARCA' : 'LA ZODIAC') : 'RECOGER LA MOTO';
    if (b1.textContent !== t1) b1.textContent = t1;
    if (b2.textContent !== t2) b2.textContent = t2;
    b1.style.display = S.a ? 'block' : 'none';
    b2.style.display = S.b ? 'block' : 'none';
    b3.style.display = GAME.running && mio(CAR) && WK.ph === 'drive' && lleva(CAR) ? 'block' : 'none';
  }
  function tras(dt) {   // cuando los coches ya están en su sitio
    recibe();
    for (const x of L) {
      const c = x.tug >= 0 ? CARS[x.tug] : null;
      if (c) {   // si se lo lleva la policía, o quien recoge los coches tirados, el remolque se queda
        const d = x.pt ? Math.hypot(c.x - x.pt[0], c.z - x.pt[1]) : 0;
        x.pt = [c.x, c.z];
        if (!c.who && !mio(c) && (Math.abs(c.v) > 1.5 && !c.used || c.npc || d > 10 || RCG.L.some(q => q.c === c && q.v && q.v.rem !== x))) suelta(x); else sigue(x, dt);
      } else x.pt = x.eje = null;
      if (x.va) viaje(x, dt);
      pinta(x, dt);
      recoge(x, dt);
    }
    if ((S.t -= dt) < 0) { S.t = 0.2; mira(); }
  }
  for (const c of CARS) if (TUG.includes(c) || nuevo.some(x => x.c === c)) { const C = CAR; CAR = c; settleCar(-1); CAR = C; }
  for (const x of L) pinta(x, -1);
  function llega() {   // desde el mapa: junto a los remolques, mirando hacia ellos
    landAt(...(nearestSpot(PX + 3.5, PZ + 9, canWalk, 40) || [PX, PZ + 9]));
    WK.cy = R.h = Math.atan2(PZ - R.z, PX - 1 - R.x);
  }
  // ---- los que se añaden después, siempre al final de las listas (rampa.js)
  const sueltos = [zod, moto], asienta = c => { const C = CAR; CAR = c; settleCar(-1); CAR = C; };
  function mas(home, K, m) {
    const c = pon(home, K, m, { L: 3.05, alto: 0.52, an: 1.08, r: 0.3, col: ZINC, zod: true }), x = c.tr2;
    Object.assign(x, { i: L.length, tug: -1, n: 0, k: 1, sol: 0, giro: 0, va: null });
    L.push(x);
    sueltos.push(c);
    asienta(c);
    pinta(x, -1);
    RCG.L.push({ c, i: CARS.indexOf(c), casa: home, sol: 0, rem: true });
    return c;
  }
  function masQuad(q) {
    CARS.push(q);
    TUG.push(q);
    ponBola(q);
    asienta(q);
    RCG.L.push({ c: q, i: CARS.indexOf(q), casa: { x: q.x, z: q.z, h: q.h }, sol: 0 });
  }
  for (const x of nuevo) RCG.L.push({ c: x.c, i: CARS.indexOf(x.c), casa: x.home, sol: 0, rem: true });
  return { mas, masQuad, sueltos, enRampa, ata, desata: suelta, aCasa, atareada, lejos, bolaDe, L, TUG, S, C, camara, otraCam, zod, moto, tras, net, atada, ocupa, lleva, engancha, suelta, engancharOSoltar, agua, mira, llega, PX, PZ };
})();
window.__REM = REM;
PLACES.push(['Remolques de Canet', REM.PX + 3.5, REM.PZ + 9, REM.llega]);
