'use strict';
// =====================================================================================
//  POLIS Y CACOS, como partida entre dos equipos (partida.js). Atracan la gasolinera de Canet (cacos-cine.js) y el caco tiene que llevar el botín a un
//  escondite de Puerto City, que le cambian de sitio cuando ya está llegando. Los polis lo paran: si su coche se queda quieto un segundo con un poli al lado,
//  está detenido. Ganan los cacos si uno llega, y los polis si los cogen a todos o se acaba el tiempo.
//
//  Cada uno elige en la sala con qué sale (ve, en su ficha): los polis, coche patrulla, buggy o quad; los cacos, 4x4 o quad. Esos vehículos van al final de
//  CARS, solo existen en la página de una partida y esperan escondidos; el dibujo se hace cuando alguien lo usa. Como son CARS, lo demás —verlos moverse,
//  chocar, bajarse— ya funciona entre jugadores.
//  El caco es quien dice que lo han cogido (pr, en su ficha: la ronda): es el único que sabe de verdad lo que corre su coche.
//  Si estás solo en la sala, los del otro equipo los lleva la máquina (cacos-bots.js).
//  «El mercante» es esta misma persecución empezando en el mar: lo que cambia está en mercante.js, y aquí se le pregunta con mer().
// =====================================================================================
const CACOS = (() => {
  const INTRO = 16, CINE = 12.2, VENTAJA = 3, CERCA = 9, QUIETO = 1.2, CAMBIA = 62, META = 11, TOPE = 480;
  const TIPOS = [[['p', 'Coche patrulla', 'car-4wd'], ['b', 'Buggy', 'steering-wheel'], ['q', 'Quad', 'quad']],
    [['t', '4x4', 'car-4wd'], ['n', 'Quad', 'quad']]];
  const L = [], FUERA = 6000, CANET = ['bruno', 'dani'];
  const mer = () => D && D.j === 'mercante' ? MERC : null;
  let on = false, D = null, cine = '', yo = null, antes = null, fin = null;
  RNAMES.caco = 'Caco';
  { let h = null; Object.defineProperty(RIDERS, 'caco', { get: () => h ||= RIDERS.leo || RIDERS.kai ? CACOSAS.caco() : null }); }

  // =====================================================================================
  //  LOS VEHÍCULOS
  // =====================================================================================
  const vacio = () => ({ g: new T.Group(), wheels: [], dress() {} });
  if (SALA_P) TIPOS.forEach((q, e) => q.forEach(([k]) => {
    for (let n = 0; n < 4; n++) {
      const c = mkCar({ x: -900 + L.length * 9, z: FUERA, h: 0 }, CACOSAS.K[k]);
      Object.assign(c, { m: vacio(), cac: e ? 'caco' : 'poli', tipo: k, num: n });
      L.push(c);
      CARS.push(c);
    }
  }));
  const vale = (e, k) => TIPOS[e].some(q => q[0] === k) ? k : TIPOS[e][0][0];
  const coche = (e, n, k) => L.find(c => c.cac === (e ? 'caco' : 'poli') && c.tipo === vale(e, k) && c.num === n);
  function dibuja1(c) {   // el modelo, cuando hace falta
    if (c.ya) return c;
    c.ya = true;
    c.m = CACOSAS.MODELO[c.tipo]();
    c.quieto = null;
    return c;
  }
  function pon(c, x, z, h) {
    dibuja1(c);
    Object.assign(c, { x, z, h, vh: h, v: 0, st: 0, gas: 0, pit: 0, seat: 0, wh: 0, hb: 0, slip: 0, tgt: null, off: false, vu: null, sal: null, rx: 0, tq: null,
      rzz: 0, quieto: null });
    const C = CAR;
    CAR = c; settleCar(-1); CAR = C;
    return c;
  }
  const guarda = () => L.forEach((c, i) => { if (!c.who) Object.assign(c, { x: -900 + i * 9, z: FUERA, v: 0, npc: 0, used: false, tgt: null, quieto: null });
    });

  // =====================================================================================
  //  LAS SALIDAS: los cacos, en la puerta de la tienda; los polis, en la calle de detrás
  // =====================================================================================
  const CACO_EN = [[-1141, 424], [-1141, 433], [-1122, 443], [-1122, 453]];
  const calzada = (x, z) => [[0, 0], [3, 0], [-3, 0], [0, 1.9], [0, -1.9]].every(([a, b]) => URB.cls(x + a, z + b) === 1 && !enAuto(x + a, z + b, 0.3));
  let POLI_EN = null;
  function salida(e, n) {
    if (e) return [...CACO_EN[n % 4], Math.PI / 2];
    POLI_EN ||= [0, 1, 2, 3].map(i => nearestSpot(-1236 - i * 8, 466.5, calzada, 30, 0.5) || [-1236 - i * 8, 466.5]);
    return [...POLI_EN[n % 4], 0.06];
  }

  // =====================================================================================
  //  EMPEZAR Y ACABAR
  // =====================================================================================
  // d: lo de partida.js (id, ronda, mio, sem, bot, lista, equipo, nombre, pon, gana, ganan…); n, mi puesto en el equipo; k, el vehículo que he elegido
  function empieza(d, n, k) {
    quita();
    D = d; on = true;
    const X = mer();
    yo = { n, c: X ? X.moto(D.mio, n) : coche(D.mio, n, k), t: 0, preso: false, i: 0, metas: escondites(D.sem + n * 77).slice(0, X ? 2 : 3), golpe: 0, sin: 0, dicho: 0, grita: 0 };
    antes = { r: RIDER_NAME };
    disfraza(D.mio ? 'caco' : CANET[n % 2]);
    guarda();
    if (X) X.prepara(D); else for (const e of [0, 1]) D.lista(e).forEach((p, i) => pon(coche(e, i, p.ve), ...salida(e, i)));
    if (D.bot) CACOBOT.empieza(D, yo);
    VID.V.serv = 0;
    monta();
  }
  function disfraza(n) {   // de agente o de caco mientras dura; en el móvil se queda apuntado el personaje de siempre
    if (!RIDERS[n]) return;
    setRider(n);
    try { localStorage.setItem('kite-rider', antes.r); } catch (e) {}
  }
  function monta() {   // ya sentado al volante
    const c = yo.c, X = mer();
    if (X) { X.pon(c, ...X.salida(D.mio, yo.n, yo.u || 0)); X.monta(c); return; }
    pon(c, ...salida(D.mio, yo.n));
    CAR = c;
    Object.assign(c, { n: (c.n || 0) + 1, seat: 1, used: true, side: -1, p0: copDoor(c, -1) });
    [R.x, R.z] = [c.x, c.z];
    Object.assign(WK, { look: null, cy: c.h, camT: 9, press: true });
    setPh('drive');
    if (!D.mio) VID.V.sir = true;
  }
  // tres escondites distintos, lejos uno de otro, y los mismos para quien haga la cuenta con ese número
  function escondites(s) {
    const S = CACORUT.SITIOS, d = (a, b) => Math.hypot(S[a][0] - S[b][0], S[a][1] - S[b][1]), q = [];
    let a = Math.abs(s | 0) % 9973 + 1;
    const dado = n => (a = a * 48271 % 2147483647) % n;
    dado(7); dado(7);
    q.push(dado(S.length));
    while (q.length < 3) {
      const van = S.map((_, i) => i).filter(i => !q.includes(i) && d(i, q[q.length - 1]) > 300 && d(i, q[q.length - 1]) < 800);
      q.push(van.length ? van[dado(van.length)] : S.findIndex((_, i) => !q.includes(i)));
    }
    return q;
  }
  const meta = () => mer() ? MERC.meta(D, yo) : CACORUT.SITIOS[yo.metas[yo.i]];
  function acaba() {   // se acabó la persecución; la escena del final la pide partida.js con final()
    if (!on) return;
    on = false;
    bru.hidden = true;
    VID.V.sir = false;
    CACOBOT.acaba();
    for (const c of L) if (c.ya) luces(c, 0, false);
  }
  function final(w) {   // w.e, quién gana; w.n, el nombre
    const X = mer();
    let sitio = w.e ? (w.e === D.mio && yo.llego ? [R.x, R.z] : botin(w)) : yo.preso ? [R.x, R.z] : ultimo();
    if (X) sitio = X.seco(sitio);
    if (X && groundH(R.x, R.z) < 0) landAt(...X.seco([R.x, R.z]));   // que no se quede nadando detrás de la escena
    if (inCar()) CAR.v = CAR.gas = 0;
    fin = { t: 0, e: w.e, k: w.e === D.mio ? yo.c.tipo : 't' };
    ponCine('fin');
    CACINE.fin(sitio, w.e, w.e ? Math.min(2, D.lista(1).length || 1) : 1, fin.k);
  }
  const botin = w => { const q = ladrones().find(p => p.nm === w.n) || ladrones()[0]; return q ? [q.x, q.z] : meta(); };
  const ultimo = () => { const q = ladrones()[0]; return q ? [q.x, q.z] : [R.x, R.z]; };
  function quita() {   // fuera todo: se vuelve a la playa de siempre o empieza otra
    acaba();
    if (cine) ponCine('');
    fin = null;
    CACINE.quita();
    CACOBOT.quita();
    if (mer()) MERC.quita();
    if (antes) { const r = antes.r; antes = null; if (RIDERS[r]) setRider(r); }
  }

  // =====================================================================================
  //  QUIÉN ESTÁ DÓNDE
  // =====================================================================================
  const mio = c => on && !yo.preso && c.cac === (D.mio ? 'caco' : 'poli');   // los de mi equipo los puedo coger; los otros, no
  const vivo = P => P && P.st && P.st.p && performance.now() - P.seen < 6000;
  function otros(e) {   // los de un equipo que llevan otros: [{ x, z, v, c, id, nm, pr }]
    const o = [];
    for (const p of D.lista(e)) {
      const P = NET.peers[p.id];
      if (p.id === NET.id || !vivo(P)) continue;
      const j = P.st.j, c = j && j[14] ? CARS[j[11]] : null;
      o.push({ x: P.st.x, z: P.st.z, v: c ? Math.abs(j[8]) || 0 : 0, c, id: p.id, nm: p.n, pr: p.pr === D.ronda });
    }
    return o;
  }
  const mia = () => ({ x: R.x, z: R.z, v: inCar() ? Math.abs(CAR.v) : WK.sp || 0, c: inCar() ? CAR : null, id: NET.id, nm: 'tú', pr: yo.preso });
  const polis = () => [...otros(0), ...(D.mio ? [] : [mia()]), ...CACOBOT.de(0)];
  const ladrones = () => [...otros(1), ...(D.mio ? [mia()] : []), ...CACOBOT.de(1)];
  const lejos = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  function toca(a, b, m = 0.45) {   // ¿se tocan dos vehículos?
    const dx = b.x - a.x, dz = b.z - a.z, c = Math.cos(a.h), s = Math.sin(a.h), g = Math.abs(Math.cos(b.h - a.h)), l = lerp(b.K.w, b.K.l, g),
      w = lerp(b.K.l, b.K.w, g);
    return Math.abs(c * dx + s * dz) < a.K.l + l + m && Math.abs(-s * dx + c * dz) < a.K.w + w + m;
  }
  const choque = (a, b) => Math.hypot(Math.cos(a.vh) * a.v - Math.cos(b.vh) * b.v, Math.sin(a.vh) * a.v - Math.sin(b.vh) * b.v);
  function chispas(x, z, n = 26) {
    sfxThump(58, 0.6, 0.3); sfxBurst(0.28, 3800, 300, 0.32);
    for (let i = 0; i < n; i++) emit(x, Math.max(0, groundH(x, z)) + 0.5, z, (Math.random() - 0.5) * 7, 1 + Math.random() * 3.5, (Math.random() - 0.5) * 7, 0.16, 0.5);
  }

  // =====================================================================================
  //  CADA FOTOGRAMA
  // =====================================================================================
  function ponCine(q) {
    if (cine === q) return;
    cine = q; window.__freeCam = !!q;
    document.body.classList.toggle('cine', !!q);
    body.visible = !q;
    if (!q) { WK.look = null; WK.cl = 0; }
  }
  // q: milisegundos que faltan para salir (en negativo, los que se llevan)
  function tick(dt, q) {
    const X = mer(), t = GAME.t, u = (X || { INTRO }).INTRO - q / 1000;
    yo.u = u;
    ponCine(u < (X || { CINE }).CINE ? 'intro' : '');
    for (const c of L) if (c.who || c.npc || c === CAR && inCar()) dibuja1(c);
    for (const c of L) if (c.ya && c.cac === 'poli') luces(c, t, c.who || c.npc || c === CAR && inCar());
    if (X) {
      X.tick(dt, t, u, D, yo);
      MERCINE.intro(u, dt, t, D);
      if (cine) MERCINE.tapa(yo.n, D) || (body.visible = true);
    } else if (cine) { CACINE.intro(u, dt, t, D); escondeA(); } else CACINE.intro(99, dt, t, D);
    const para = q > (D.mio ? 0 : -VENTAJA * 1000);
    if (para) quieta();
    if (q > 0) { CACOBOT.tick(0, t); return; }
    yo.t += dt;
    CACOBOT.tick(dt, t, yo.t);
    if (!on) return;
    if (D.mio) huye(dt); else persigue(dt);
    CACHOQ.paso(dt);   // los últimos: ya se han movido todos y se ha mirado quién da a quién
    if (on) brujula();
  }
  function quieta() {   // hasta la salida, cada uno en su sitio con el motor en marcha
    const X = mer();
    if (!X && cine && D.mio && !yo.n && WK.ph === 'drive') return;   // ese coche sale en el atraco
    const c = yo.c, [x, z, h] = X ? X.salida(D.mio, yo.n, yo.u) : salida(D.mio, yo.n);
    if (WK.ph !== 'drive' || CAR !== c) { if (WK.ph !== 'sit' && WK.ph !== 'off') monta(); return; }
    Object.assign(c, { x, z, h, vh: h, v: X ? 3.2 : 0 });
  }
  const escondeA = () => { for (const id in NET.peers) { const V = NET.peers[id].vis; if (V) V.inn.visible = V.label.visible = false; } };
  const grita = (txt, voz, o) => { if (yo.grita > 0) return; yo.grita = 7; VOZ.di(voz, o); msg(txt, 2); };

  // ---- el caco
  function huye(dt) {
    yo.golpe -= dt; yo.grita -= dt;
    if (yo.preso) { if (inCar()) { CAR.v = 0; } WK.sp = 0; todos(); return; }
    const P = polis(), m = mia(), cerca = P.reduce((a, b) => !a || lejos(b, m) < lejos(a, m) ? b : a, null), d = cerca ? lejos(cerca, m) : 1e9,
      X = mer(), [x, z] = meta(), f = X && X.tramo() !== 'tierra' ? 1e9 : Math.hypot(x - R.x, z - R.z), ult = yo.metas.length - 1;
    if (f < META && yo.i === ult) { yo.llego = true; D.ganan(1); return; }
    if (f < CAMBIA && yo.i < ult) {
      yo.i++;
      say('¡CAMBIO!<small>' + (X ? 'ahí hay policía: la entrega es en otro sitio' : yo.i === ult ? 'este escondite es el bueno' : 'ahí hay policía: a otro escondite') + '</small>', 'fall', 2.4);
      sfxThump(300, 0.3, 0.25);
    }
    for (const p of P) if (p.c && inCar() && toca(CAR, p.c) && choque(CAR, p.c) > 3) dado(p.c);
    if (d < 34) grita('', Math.random() < 0.6 ? 'pol-a-alto' : 'pol-b-alto', cerca);
    const pillado = d < (X ? X.alcance() : m.c ? CERCA : 3.2) && (m.c ? m.v < QUIETO : true) && yo.t > 6;
    yo.sin = pillado ? yo.sin + dt : Math.max(0, yo.sin - dt * 2);
    if (pillado && yo.dicho <= 0) { yo.dicho = 1.5; say((m.c ? '¡ARRANCA!' : X && X.tramo() === 'agua' ? '¡SUBE A LA MOTO!' : '¡CORRE!') + '<small>que te cogen</small>', 'fall', 0.9); }
    yo.dicho -= dt;
    if (yo.sin >= (X ? X.aguante() : 1)) {
      yo.preso = true;
      if (inCar()) CAR.v = CAR.gas = 0;
      D.pon({ pr: D.ronda });
      VOZ.di('pol-a-preso', cerca);
      if (D.lista(1).length > 1) say('¡DETENIDO!<small>a ver si llega tu compañero</small>', 'fall', 3.5);
      todos();
    }
  }
  function dado(c) {   // me embisten: el coche se me cruza (toque.js)
    if (yo.golpe > 0 || !inCar()) return;
    yo.golpe = 0.7;
    if (mer() && CAR.K.ski) { MERC.dado(c); return; }
    if (!TOQUE.da(c, CAR)) CAR.v *= 0.42;
    chispas((CAR.x + c.x) / 2, (CAR.z + c.z) / 2);
    if (!CAR.tq || CAR.tq.n < 2) say('¡TE HAN DADO!<small>no te pares</small>', 'fall', 1.2);
  }
  function todos() {   // ¿nos han cogido a todos? Lo dice el último
    if (yo.ya || D.bot && !D.mio) return;
    if (D.lista(1).every(p => p.id === NET.id ? yo.preso : p.pr === D.ronda)) { yo.ya = true; D.ganan(0); }
  }
  const tope = () => mer() ? MERC.TOPE : TOPE;
  // ---- el poli
  function persigue(dt) {
    yo.golpe -= dt; yo.grita -= dt;
    const m = mia(), Q = ladrones().filter(p => !p.pr), q = Q.reduce((a, b) => !a || lejos(b, m) < lejos(a, m) ? b : a, null);
    if (yo.t > tope() && !yo.ya) { yo.ya = true; D.ganan(0); return; }
    yo.q = q;
    if (!q) return;
    const d = lejos(q, m);
    if (q.c && inCar() && yo.golpe <= 0 && toca(CAR, q.c) && choque(CAR, q.c) > 4) {
      yo.golpe = 0.7;
      chispas((CAR.x + q.c.x) / 2, (CAR.z + q.c.z) / 2);
      CACOBOT.golpe(q);
      CAR.v *= 0.85;
      say('¡LE HAS DADO!<small>que no arranque: tiene que estar parado un segundo</small>', 'clean', 1.4);
    }
    if (d < 30) grita('', Math.random() < 0.6 ? 'pol-a-alto' : 'pol-b-baja', m);
  }

  // =====================================================================================
  //  LO QUE SE VE: la brújula, los mapas y las luces
  // =====================================================================================
  const bru = document.createElement('div');
  bru.id = 'cacB'; bru.hidden = true;
  bru.innerHTML = '<svg viewBox="-24 -24 48 48"><circle r="22"/><path d="M0-17 10 12 0 6-10 12Z"/></svg><b></b>';
  document.body.appendChild(bru);
  const fl = bru.querySelector('path'), tx = bru.querySelector('b');
  function brujula() {
    const o = D.mio ? { x: meta()[0], z: meta()[1] } : mer() && yo.q ? MERC.guia(D, yo, yo.q) : yo.q, ve = !!o && !cine && !yo.preso;
    if (bru.hidden === ve) bru.hidden = !ve;
    if (!ve) return;
    camera.getWorldDirection(AV);
    const a = Math.atan2(o.z - R.z, o.x - R.x) - Math.atan2(AV.z, AV.x), d = Math.hypot(o.x - R.x, o.z - R.z), g = Math.round(a * 180 / Math.PI),
      s = d < 1000 ? Math.round(d / 5) * 5 + ' m' : (d / 1000).toFixed(1).replace('.', ',') + ' km';
    fl.setAttribute('transform', `rotate(${g})`);
    if (tx.textContent !== s) tx.textContent = s;
    bru.classList.toggle('poli', !D.mio);
  }
  function luces(c, t, si) {
    const e = k => si ? Math.sin(t * 17 + k * Math.PI + c.num) > 0 ? 3.2 : 0.2 : 0.15;
    if (c.m.lamps) c.m.lamps.forEach((m, k) => { m.emissiveIntensity = e(k); }); else if (c.m.lamp) c.m.lamp.emissiveIntensity = e(0);
  }
  function dibuja(g, xy) {   // en los dos mapas: el escondite para los cacos, y el caco para los polis
    if (!on || cine) return;
    const W = g.canvas.width, H = g.canvas.height, punto = (x, z, r, c, borde = '#fff') => {
      const [u, v] = xy(x, z);
      g.fillStyle = c; g.strokeStyle = borde; g.lineWidth = 2;
      g.beginPath(); g.arc(clamp(u, 12, Math.max(12, W - 12)), clamp(v, 12, Math.max(12, H - 12)), r, 0, TAU); g.fill(); g.stroke();
    };
    if (D.mio) {
      punto(...meta(), 9 + 2 * Math.sin(GAME.t * 5), '#ffd046', '#0d1620');
      for (const p of polis()) if (Math.hypot(p.x - R.x, p.z - R.z) < 220) punto(p.x, p.z, 6, '#4aa8ff');
    } else for (const p of ladrones()) if (!p.pr) punto(p.x, p.z, 8 + 1.5 * Math.sin(GAME.t * 6), '#ff3b2e');
  }
  const letrero = () => mer() && MERC.letra() ? MERC.letra() : D.mio ? `sitio ${yo.i + 1} de ${yo.metas.length}`
    : yo.t > tope() - 60 ? 'queda ' + Math.max(0, tope() - yo.t | 0) + ' s' : ladrones().length > 1
    ? 'cacos: ' + ladrones().filter(p => !p.pr).length : 'a por el caco';
  const columna = () => on && D.mio && !cine ? [[...meta(), 0xffab1f, false]] : [];   // la columna de luz del escondite (rescate-luz.js)
  function sir() {   // de qué coche sale la sirena: el de policía más cercano
    if (!on || cine === 'fin') return null;
    if (mer() && MERC.sir(D)) return MERC.sir(D);
    if (!D.mio) return null;   // la mía la lleva su botón (papel.js)
    const p = polis().filter(q => q.c).sort((a, b) => lejos(a, R) - lejos(b, R))[0];
    return p && lejos(p, R) < 190 ? { cars: [p.c] } : null;
  }
  function trasFin(dt, t) {   // la escena del final, mientras no se pida otra cosa
    if (!fin) return;
    fin.t += dt;
    escondeA();
    CACINE.sigue(fin.t, dt, t);
  }
  function tras(dt, t) {   // con los coches ya apoyados en el suelo: quien va sentado en ellos
    if (!on && !fin) return;
    if (mer()) MERC.tras(dt);
    CACOBOT.pinta(dt, t);
    if (cine === 'intro' && mer()) MERCINE.tras(dt, t); else if (cine === 'intro') CACINE.sienta(dt, t);
  }
  const rotulo = q => { const s = mer() ? MERCINE.letra(MERC.INTRO - q / 1000) : CACINE.letra(INTRO - q / 1000); return s ? `<small>${s}</small>` : ''; };
  return { TIPOS, mio, INTRO, intro: j => j === 'mercante' ? MERC.INTRO : INTRO, CINE, TOPE, L, vale, coche, salida, pon, empieza, acaba, final, quita, tick, trasFin, tras, dibuja, letrero, rotulo, columna, sir,
    polis, ladrones, toca, choque,
       chispas, dado, meta, escondites, cara: () => antes && antes.r, get on() { return on; }, get cine() { return cine; }, get fin() { return fin; },
      get yo() { return yo; }, get D() { return D; } };
})();
