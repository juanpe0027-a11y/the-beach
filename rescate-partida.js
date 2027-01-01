'use strict';
// =====================================================================================
//  EL RESCATE, como partida entre dos equipos (partida.js): cae una avioneta (avioneta.js) entre las dos playas y hay que salvar a los que iban dentro.
//  Los rojos salen de la caseta de Canet y los azules de la del Puerto. Gana el primero que llega con la víctima a su marca de la arena.
//
//  Lo justo para los dos, medido al empezar: la misma carrera hasta la moto, la avioneta cae a la misma distancia de las dos y las marcas, igual de lejos.
//
//  Quién tiene a cada víctima lo dice la sala: …/players/v0, v1 y v2, que se cambian con una transacción (si dos la cogen a la vez, es del primero).
//    r ronda · s 0 en el agua, 1 en una moto, 2 en la arena · x, z · id quién lleva la moto · e equipo · t cuándo cambió · g hasta cuándo no se la quitan
//  Contra un bot (bots.js) no sale nada a la sala: se guarda aquí.
//  Con tres o más en el equipo hace falta la camilla en la marca. cm (en la ficha de cada jugador, partida.js): 1 la lleva · 2 ya está en su sitio
// =====================================================================================
const SOCO = (() => {
  const SUBE = 3400, CERCA = 7.5, SUAVE = 5.5, LLEGA = 17, CARRERA = 78, INTRO = 17, BRIO = 1.12;
  const MOT = [MOTOS[0], MOTOS[1]], SV = [SVS[1], SVS[0]], CASETA = [[-1288.5, 13.5], [907, 238]], COL = ['#ff5a4d', '#4aa8ff'];
  let on = false, D = null, V = [], P = null, rumbo = 0, meta = 1, marcas = [], salidas = [], cine = false, casa = 0;
  let boton = '', roba = 0, seca = 0, golpe = 0, dado = 0, aviso = 0, antes = false;
  // todas las motos de la partida: una por persona en cada playa (rescate-motos.js)
  const todas = () => [...RESMOT.de(0), ...RESMOT.de(1)], es = c => todas().includes(c);
  const reparte = () => { for (const e of [0, 1]) RESMOT.saca(e, D.lista(e).length); };
  const cam = [], aro = [], orilla = [0, 1].map(e => [MOT[e].home.x, 0]);
  const ahora = () => Date.now() + MIC.off, hondo = x => { let z = shoreZ(x) + 6; while (groundH(x, z) > -0.8 && z > -700) z -= 0.5; return z; };
  const lejos = (e, x, z) => Math.hypot(orilla[e][0] - x, orilla[e][1] - z), cercaDe = (x, z) => Math.hypot(R.x - x, R.z - z);

  // =====================================================================================
  //  LAS MEDIDAS
  // =====================================================================================
  function mide(sem) {
    for (const e of [0, 1]) orilla[e][1] = hondo(orilla[e][0]) - 3;
    const z = -500 - 90 * (sem % 997) / 997;
    let x = -150;
    for (let i = 0; i < 40; i++) x += (lejos(1, x, z) - lejos(0, x, z)) / 2;   // el punto que queda igual de lejos de las dos playas
    P = [x, z];
    rumbo = Math.atan2(orilla[1][1] - orilla[0][1], orilla[1][0] - orilla[0][0]);
    // la marca: un trozo más allá del remolque, hacia el medio; la de los azules se busca para que la vuelta mida lo mismo
    const vuelta = q => Math.hypot(q - P[0], hondo(q) - P[1]), a = orilla[0][0] + 110 + sem % 80, L = vuelta(a);
    let b = orilla[1][0] - 110, m = 1e9;
    for (let q = orilla[1][0] - 60; q > orilla[1][0] - 230; q--) { const f = Math.abs(vuelta(q) - L); if (f < m) { m = f; b = q; } }
    marcas = [a, b].map(q => nearestSpot(q, shoreZ(q) + 5, (u, v) => canWalk(u, v) && groundH(u, v) > 0.25, 30, 1) || [q, shoreZ(q) + 5]);
    // la salida: en la línea de la caseta a la moto, a la misma distancia de la moto en las dos playas
    salidas = [0, 1].map(e => {
      const h = MOT[e].home, c = CASETA[e], k = CARRERA / Math.hypot(c[0] - h.x, c[1] - h.z);
      return nearestSpot(h.x + (c[0] - h.x) * k, h.z + (c[1] - h.z) * k, canWalk, 20, 0.5) || c;
    });
  }
  // dónde sale el jugador n de su equipo, mirando a la moto
  function salida(e, n) {
    const [x, z] = salidas[e], h = MOT[e].home, a = Math.atan2(h.z - z, h.x - x), b = (n - 1.5) * 1.6;
    return [...(nearestSpot(x - Math.sin(a) * b, z + Math.cos(a) * b, canWalk, 12, 0.5) || [x, z]), a];
  }

  // =====================================================================================
  //  EMPEZAR Y ACABAR
  // =====================================================================================
  // d: id, ronda, mio, sem, bot, todos (cuántos juegan), lista(e) la gente de un equipo, equipo(id), nombre(id), jefe(),
  //    pon(o) lo mío a la sala, gana(e, quién), avisa(tipo, a quién)
  function empieza(d) {
    acaba();
    D = d; on = true;
    mide(D.sem);
    meta = D.todos > 3 ? 2 : 1;
    V = Array.from({ length: meta }, (_, i) => inicial(i));
    Object.assign(VIC, { on: false, wait: 8 }); vicDrop('me');
    reparte();
    for (const e of [0, 1]) {
      const [x, z, a] = salida(e, 1.5);
      svReset(SV[e]);
      cam[e] = [x - Math.cos(a) * 5, z - Math.sin(a) * 5];
      if (D.lista(e).length > 2) {   // un quad para el de la camilla, al lado de la salida
        const c = e ? CARS[7] : CARS[9], s = salida(e, 6);
        if (c && !c.who) Object.assign(c, { x: s[0], z: s[1], h: s[2], vh: s[2], v: 0, tgt: null });
      }
      aro[e] ||= hazAro(e);
      aro[e].position.set(marcas[e][0], groundH(...marcas[e]) + 0.05, marcas[e][1]);
      aro[e].visible = true;
    }
    boton = ''; casa = roba = seca = golpe = dado = aviso = 0;
    D.pon({ cm: 0 });
    if (D.bot) BOTS.rescate(D);
  }
  function acaba() {
    if (!on) return;
    on = false; boton = ''; ponCine(false);
    for (const c of todas()) { c.brio = 1; c.m.hk = 0; }
    RESMOT.guarda();
    AVIONETA.quita(); BOTS.quita();
    for (let i = 0; i < 3; i++) vicDrop('svp' + i);
    for (const e of [0, 1]) {
      const S = SV[e];
      aro[e].visible = false;
      S.solo = null; S.wait = 60; S.T = { x: S.rest.x, y: 0.82, z: S.rest.z, a: -S.rest.h, roll: 0 };
    }
    V = [];
  }
  const inicial = i => {   // en la línea del medio: a la misma distancia de las dos playas
    const a = rumbo + Math.PI / 2, d = [8, -8, 0][i];
    return { r: D.ronda, s: 0, x: P[0] + Math.cos(a) * d, z: P[1] + Math.sin(a) * d, id: '', e: -1, t: 0, g: 0 };
  };
  // la marca de la arena: un aro del color del equipo y una bandera alta, para verla desde el mar
  function hazAro(e) {
    const m = new T.MeshBasicMaterial({ color: COL[e], side: T.DoubleSide }), g = new T.Group(), r = new T.Mesh(new T.RingGeometry(3.4, 4.1, 40), m);
    const palo = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 9, 8), MAT(0xf2f2ee, 0.5)), tela = new T.Mesh(new T.PlaneGeometry(3, 1.8), m);
    const luz = new T.Mesh(new T.CylinderGeometry(3.7, 3.7, 26, 24, 1, true),
      new T.MeshBasicMaterial({ color: COL[e], transparent: true, opacity: 0.13, side: T.DoubleSide, depthWrite: false }));
    r.rotation.x = -Math.PI / 2; palo.position.set(0, 4.5, 3.6); tela.position.set(1.5, 8, 3.6); luz.position.y = 13;
    g.add(r, palo, tela, luz); scene.add(g);
    return g;
  }

  // =====================================================================================
  //  LA SALA
  // =====================================================================================
  function cambia(i, f) {   // f(copia) devuelve cómo queda, o nada si ya no se puede
    if (D.bot) { const q = f({ ...V[i] }); if (q) pasa(i, q); return; }
    const mia = D.ronda;
    NET.db.ref('salas/kite-wing-g-' + D.id + '/players/v' + i).transaction(c => {
      if (!on || D.ronda !== mia) return undefined;
      const a = c && c.st && c.st.r === mia ? c.st : inicial(i), q = f({ ...a });
      return q ? { ch: 'v', st: q } : undefined;
    }, null, false).catch(() => {});
  }
  function llega(k, st) {   // lo que dice la sala. Los números, comprobados: puede venir de cualquiera
    const i = +k[1], n = v => Number.isFinite(v) ? v : 0;
    if (!on || !D || !V[i] && !(i === 2 && meta === 2) || !st || st.r !== D.ronda || ![0, 1, 2].includes(st.s)) return;
    pasa(i, { r: st.r, s: st.s, x: clamp(n(st.x), -3300, 3300), z: clamp(n(st.z), -3300, 600), id: String(st.id || '').slice(0, 16),
      e: st.e === 1 ? 1 : st.e === 0 ? 0 : -1, t: n(st.t), g: n(st.g) });
  }
  function pasa(i, q) {
    const a = V[i];
    V[i] = q;
    if (!a || a.s === q.s && a.id === q.id) return;
    const mio = q.e === D.mio, quien = q.id === NET.id ? '' : esc(D.nombre(q.id).toUpperCase());
    if (q.s === 1 && a.s === 1) say(mio ? '¡SE LA HABÉIS ROBADO!' : '¡OS LA HAN ROBADO!', mio ? 'clean' : 'fall', 2);
    else if (q.s === 1 && q.id === NET.id) say('¡YA SUBE!<small>espera a que se agarre y a tu marca</small>', 'clean', 2);
    else if (q.s === 1) say(mio ? '¡LA TIENE ' + quien + '!' : '¡LA LLEVAN ELLOS!<small>chócales y se les caerá</small>', mio ? 'clean' : 'fall', 2);
    else if (q.s === 0) { say('¡AL AGUA!<small>es del primero que la coja</small>', 'info', 2); if (cercaDe(q.x, q.z) < 60) sfxSplash(0.8); }
    else if (q.s === 2) cuenta(q);
  }
  function cuenta(q) {
    const n = [0, 1].map(e => V.filter(v => v.s === 2 && v.e === e).length), mio = q.e === D.mio;
    if (n[q.e] >= meta) { D.gana(q.e, D.nombre(q.id)); return; }
    if (n[0] === 1 && n[1] === 1 && !V[2]) {   // uno cada equipo: aparece el que faltaba
      V[2] = inicial(2);
      say('¡EMPATE!<small>falta uno: círculo rojo del mapa</small>', 'fall', 3);
    } else say(mio ? '¡UNO A SALVO!<small>falta otro</small>' : 'YA TIENEN UNO<small>a por el otro</small>', mio ? 'clean' : 'fall', 2.4);
  }

  // =====================================================================================
  //  LO QUE PASA EN EL AGUA
  // =====================================================================================
  const motoDe = id => !id ? null : id === NET.id ? es(CAR) ? CAR : null : id === 'bot' ? MOT[1 - D.mio] : CARS.find(c => c.who === id && c.K.ski) || null;
  const lleva = id => V.findIndex(v => v.s === 1 && v.id === id);   // a quién lleva esa moto
  const rivales = () => D.bot ? [[MOT[1 - D.mio], 'bot']] : CARS.filter(c => c.who && c.K.ski && D.equipo(c.who) === 1 - D.mio).map(c => [c, c.who]);
  function coge(i, id, e) {
    cambia(i, v => v.s === 0 && ahora() - v.t > 1100 ? { ...v, s: 1, id, e, t: ahora(), g: ahora() + SUBE + 1500 } : null);
  }
  function suelta(i, id, forzada) {   // al agua, y es del primero que la coja
    const M = motoDe(id), [x, z] = M ? [M.x - Math.sin(M.h) * 2.6, M.z + Math.cos(M.h) * 2.6] : [V[i].x, V[i].z];
    if (!forzada && ahora() < V[i].g) return;
    cambia(i, v => v.s === 1 && v.id === id ? { ...v, s: 0, x, z, id: '', e: -1, t: ahora() } : null);
  }
  const quitaA = (i, de, a, e) => cambia(i, v => v.s === 1 && v.id === de ? { ...v, id: a, e, t: ahora() - SUBE, g: ahora() + 3000 } : null);
  const puedeDejar = e => D.lista(e).length < 3 || D.lista(e).some(p => p.cm === 2);
  const entrega = (i, id, e) => cambia(i, v => v.s === 1 && v.id === id ? { ...v, s: 2, e, x: marcas[e][0], z: marcas[e][1], t: ahora() } : null);
  const enMarca = (M, e) => Math.hypot(M.x - marcas[e][0], M.z - marcas[e][1]) < LLEGA && groundH(M.x, M.z) > -0.6;

  function conduce(dt) {   // el que lleva la moto
    const M = CAR, voy = es(M) && WK.ph === 'drive', i = lleva(NET.id);
    for (const c of todas()) c.brio = c === M && voy && i < 0 ? BRIO : 1;   // sin víctima se corre más: a quien la lleva se le puede alcanzar
    if (i >= 0 && !voy) { if (!(es(M) && inCar())) suelta(i, NET.id, true); return; }
    if (!voy) return;
    golpe -= dt; dado -= dt; aviso -= dt;
    if (i < 0) {
      let hay = 1e9;
      V.forEach((v, k) => {
        if (v.s) return;
        const d = Math.min(Math.hypot(v.x - M.x, v.z - M.z), Math.hypot(v.x - M.x + Math.cos(M.h) * 2.6, v.z - M.z + Math.sin(M.h) * 2.6));
        hay = Math.min(hay, d);
        if (d < CERCA && Math.abs(M.v) < SUAVE && dado < 0) { dado = 0.5; coge(k, NET.id, D.mio); }
      });
      if (hay < 32 && Math.abs(M.v) > 9 && aviso < 0) { aviso = 4; say('FRENA<small>acércate despacio</small>', 'info', 1.4); }
    } else if (ahora() - V[i].t < SUBE) M.v *= Math.exp(-2.2 * dt);
    else if (enMarca(M, D.mio) && dado < 0) {
      dado = 0.6;
      if (puedeDejar(D.mio)) entrega(i, NET.id, D.mio);
      else if (aviso < 0) { aviso = 3; say('FALTA LA CAMILLA<small>tu compañero tiene que llevarla a la marca</small>', 'fall', 2); }
    }
    for (const [c, id] of rivales()) {   // chocar: quien la lleve, la pierde
      const d = Math.hypot(c.x - M.x, c.z - M.z);
      if (d > 3.3 || d < 0.01) continue;
      const vx = Math.cos(M.vh) * M.v - Math.cos(c.vh) * c.v, vz = Math.sin(M.vh) * M.v - Math.sin(c.vh) * c.v;
      const x = M.x + (M.x - c.x) / d * 4 * dt, z = M.z + (M.z - c.z) / d * 4 * dt, j = lleva(id);
      if (seaOK(x, z)) { M.x = x; M.z = z; }
      if (golpe > 0 || Math.hypot(vx, vz) < 4.5) continue;
      golpe = 1.4;
      choca(M);
      say('¡CHOQUE!', 'fall', 1);
      if (i >= 0) suelta(i, NET.id);
      if (j >= 0) suelta(j, id);
      if (id === 'bot') BOTS.golpe();
    }
  }
  function choca(M) {
    M.v *= -0.35; sfxThump(60, 0.6, 0.35); sfxSplash(0.9);
    for (let k = 0; k < 50; k++) emit(M.x, M.y + 0.4, M.z, (Math.random() - 0.5) * 8, 2 + Math.random() * 5, (Math.random() - 0.5) * 8, 0.4, 0.9);
  }
  // el de atrás: con el botón, tira a los que vienen o les quita la víctima
  function detras(dt) {
    const id = WK.sled, M = WK.ph === 'sled' && motoDe(id);
    boton = '';
    seca -= dt;
    if (!M) { roba = 0; return; }
    const mia = lleva(id), pulsa = IN.btn.jump || IN.btn.exit || IN.kb.Enter, toque = pulsa && !antes;   // empujar pide un toque nuevo: al robar aún se tiene pulsado
    antes = pulsa;
    for (const [c, r] of rivales()) {
      if (Math.hypot(c.x - M.x, c.z - M.z) > 6) continue;
      const j = lleva(r);
      if (mia >= 0) { if (seca <= 0) boton = 'EMPUJAR'; } else if (j >= 0 && ahora() > V[j].g && Math.abs(c.v - M.v) < 8) boton = 'ROBAR';
      if (!boton) continue;
      if (boton === 'ROBAR') {
        roba = pulsa ? roba + dt : 0;
        if (roba > 0.9) { roba = 0; quitaA(j, r, id, D.mio); }
      } else if (toque) { seca = 5; D.avisa('p', r); say('¡FUERA!', 'clean', 1); sfxThump(120, 0.4, 0.2); }
      return;
    }
    roba = 0;
  }
  function empujon(a) {   // me han empujado a mí, o a quien me lleva
    if (!on) return;
    if (a === NET.id && WK.ph === 'drive' && es(CAR)) { choca(CAR); CAR.h += 0.9; say('¡TE HAN EMPUJADO!', 'fall', 1.4); }
    else if (a === WK.sled && WK.ph === 'sled') {
      const x = R.x + 1.5, z = R.z + 1.5;
      WK.sled = null; sfxSplash(1);
      if (!NAD.entra(x, z, R.h, 'AL AGUA<small>¡te han tirado! · que tu compañero vuelva a por ti</small>', 0.4)) {
        landAt(...(nearestSpot(x, z, canWalk, 1500) || salidas[D.mio]));
      }
    }
  }

  // =====================================================================================
  //  LA CAMILLA
  // =====================================================================================
  function camilla() {
    for (const e of [0, 1]) {
      const S = SV[e], L = D.lista(e), hace = L.length > 2, ll = L.find(p => p.cm === 1), ya = !hace || L.some(p => p.cm === 2);
      const [x, z] = ya ? marcas[e] : cam[e];
      S.solo = null;
      if (ya || !ll) S.T = { x, y: 0.3, z, a: 0.4, roll: 0 };
      else if (ll.id === NET.id) S.solo = { x: R.x, z: R.z, a: R.h };
      else {
        const Q = NET.peers[ll.id], q = Q && Q.vis && Q.vis.inn;
        if (q) { AV.set(1, 0, 0).applyQuaternion(q.quaternion); S.solo = { x: q.position.x, z: q.position.z, a: Math.atan2(AV.z, AV.x) }; }
      }
      if (e !== D.mio || !hace || ya) continue;
      if (!ll && !camilla.p && WK.ph === 'free' && cercaDe(...cam[e]) < 2) {
        camilla.p = 1; D.pon({ cm: 1 }); say('LLEVAS LA CAMILLA<small>a la marca de la arena: andando o en quad</small>', 'clean', 2.6);
      }
      if (ll && ll.id === NET.id && cercaDe(...marcas[e]) < 6) { D.pon({ cm: 2 }); say('CAMILLA EN SU SITIO', 'clean', 2); sfxThump(500, 0.3, 0.2); }
    }
    if (camilla.p && !D.lista(D.mio).some(p => p.id === NET.id && p.cm)) camilla.p = 0;
  }

  // =====================================================================================
  //  CADA FOTOGRAMA
  // =====================================================================================
  function ponCine(si) {
    if (cine === si) return;
    cine = si; window.__freeCam = si;
    document.body.classList.toggle('cine', si);
    if (!si) { WK.look = null; WK.cl = 0; }
  }
  // q: milisegundos que faltan para salir (en negativo, los que se llevan)
  function tick(dt, q) {
    if (!on) return;
    const u = INTRO - q / 1000, t = GAME.t, si = u < AVIONETA.DURA, A = [P[0] + Math.cos(rumbo + Math.PI / 2) * 24, P[1] + Math.sin(rumbo + Math.PI / 2) * 24];
    ponCine(si);
    AVIONETA.pon(u, A, rumbo + 0.5, dt, t);
    if (si) AVIONETA.camara(u, A, rumbo + 0.5);
    camilla();
    if (q > 0) {
      if (D.bot) BOTS.tick(0, t);
      if ((casa -= dt) < 0) {   // las motos, en sus remolques: en la partida de antes alguien las pudo dejar por ahí
        casa = 1;
        reparte();
        for (const M of todas()) if (!M.who && !(CAR === M && inCar()) && Math.hypot(M.x - M.home.x, M.z - M.home.z) > 1) { M.npc = 0; motoHome([M]); }
      }
    } else {
      conduce(dt); detras(dt);
      if (D.bot) BOTS.tick(dt, t);
      else if (D.jefe()) V.forEach((v, i) => {   // quien la llevaba se ha ido de la partida
        const Q = NET.peers[v.id];
        if (v.s === 1 && v.id !== NET.id && !(Q && performance.now() - Q.seen < 8000)) suelta(i, v.id, true);
      });
    }
    if (!on) return;   // acaba de ganar alguien
    for (const M of todas()) M.m.hk = 0;
    if (u > AVIONETA.CAE + 1) V.forEach((v, i) => pinta(v, i, dt, t));   // antes aún no han salido de la avioneta
  }
  function dato(v, i) {   // como lo quiere rescate.js
    const q = Math.max(0, (ahora() - v.t) / 1000), s = v.s === 1 ? q * 1000 < SUBE ? 1 : 2 : v.s ? 4 : 0;
    return [v.x, v.z, s, s === 2 ? q - SUBE / 1000 : q, 1, rumbo, i === (meta > 1 ? 1 : 0) ? AVIONETA.PILOTO : (D.sem + i * 3) % VCOL.length, v.x, v.z, i + 1];
  }
  function pinta(v, i, dt, t) {
    const M = v.s === 1 ? motoDe(v.id) : null;
    if (v.s === 1 && !M) return;
    if (M) { M.m.hk = ease(Math.min(1, (ahora() - v.t) / 500)); v.x = M.x; v.z = M.z; }
    vicShow('svp' + i, dato(v, i), M ? M.m : null, dt, t);
  }
  const de = id => { const i = on ? lleva(id) : -1; return i < 0 ? null : dato(V[i], i); };   // para la postura del de atrás (rescate.js)

  // en los dos mapas: las marcas y las víctimas, también cuando las lleva alguien
  function dibuja(g, xy) {
    if (!on) return;
    g.strokeStyle = '#fff'; g.lineWidth = 2;
    for (const e of [0, 1]) {
      const [u, w] = xy(...marcas[e]);
      g.fillStyle = COL[e];
      g.fillRect(u - 7, w - 7, 14, 14); g.strokeRect(u - 7, w - 7, 14, 14);
    }
    for (const v of V) {
      if (v.s > 1) continue;
      const [u, w] = xy(v.x, v.z), r = v.s ? 8 : 9 + 2 * Math.sin(GAME.t * 5);
      g.fillStyle = v.s ? COL[v.e === 1 ? 1 : 0] : '#ff2318';
      g.beginPath(); g.arc(clamp(u, 12, g.canvas.width - 12), clamp(w, 12, g.canvas.height - 12), r, 0, TAU); g.fill(); g.stroke();
    }
  }
  function letrero() {   // en la pastilla de debajo del mapa: qué toca ahora y a cuántos metros
    const i = lleva(NET.id), v = V.find(q => q.s < 2), m = i >= 0 ? marcas[D.mio] : v && [v.x, v.z];
    return m ? (i >= 0 ? 'marca ' : v.s === 0 ? 'víctima ' : v.e === D.mio ? 'compañero ' : 'la llevan ') + Math.round(cercaDe(...m)) + ' m' : '';
  }
  function rotulo(q) {   // lo que se lee durante la avioneta
    const u = INTRO - q / 1000;
    return u < AVIONETA.FALLO ? '' : u < AVIONETA.CAE ? '<small>¡Se le ha parado el motor!</small>'
      : meta > 1 ? '<small>Hay dos personas en el agua</small>' : '<small>Hay alguien en el agua</small>';
  }
  return {
    INTRO, empieza, acaba, tick, llega, empujon, dibuja, letrero, rotulo, salida, de, coge, suelta, entrega, lleva, enMarca, mide, choca,
    boton: () => boton === 'ROBAR' && roba > 0 ? 'ROBANDO…' : boton,
    medidas: () => [0, 1].map(e => [lejos(e, ...P), Math.hypot(marcas[e][0] - P[0], hondo(marcas[e][0]) - P[1]),
      Math.hypot(salidas[e][0] - MOT[e].home.x, salidas[e][1] - MOT[e].home.z)]),
    get on() { return on; }, get cine() { return cine; }, get V() { return V; }, get P() { return P; }, get marcas() { return marcas; }, get meta() { return meta; },
  };
})();
window.__SOC = SOCO;   // lo preguntan archivos que se cargan antes: rescate.js, moto.js, salvamento.js y juego.js
