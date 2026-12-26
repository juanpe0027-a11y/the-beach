'use strict';
// =====================================================================================
//  EL MINIGOLF, el juego: la taquilla, los turnos, los mandos, la cámara y el marcador. Los hoyos y cómo rueda la bola están en
//  minigolf-campo.js, y lo que se ve, en minigolf-dibujo.js.
//  En la taquilla sale el botón de entrar. Los que se juntan en ella salen en la lista, y cuando uno le da a empezar, empiezan todos.
//  Se tira por turnos, un golpe cada uno, hasta que todos la meten. Se tira estirando hacia atrás y soltando, como un tirachinas.
//
//  En la sala (st.mg = [fase, clave, N, partida]): fase 0, esperando en la taquilla; 1, jugando. La partida entera (P) va escrita en un
//  texto, con su número N: vale la de número más alto. Solo la cambia quien tiene el turno, así que no se pisan; si se va o se duerme,
//  la cambia el jefe (el id más bajo de los que quedan). Cada tiro se manda con su fuerza y todos lo ven rodar en su móvil.
//    P = { c clave · id · no nombres · H cuántos hoyos · h el de ahora · t a quién le toca · f 1 si ha acabado · s el tiro en marcha
//          b la bola de cada uno en este hoyo [s, d, golpes, estado: 0 jugando, 1 dentro, 2 se ha ido] · tj los golpes de cada hoyo }
// =====================================================================================
const MINIGOLF = (() => {
  const { HOYOS, DT, MAXG } = GOLF, PI2 = Math.PI / 2, MAXJ = 6, TURNO = 45, COL = [0xffffff, 0xffd21f, 0xff4b3a, 0x39a0ff, 0x59d25a, 0xff7ac0];
  const CSS = COL.map(c => '#' + new T.Color(c).getHexString());
  // sim: la bola que rueda · cola: lo que ha llegado mientras rodaba · tr: segundos de marcador entre hoyos · hv: el hoyo que se ve
  // tt: lo que lleva el turno · cam: hacia dónde mira la cámara · tira: lo que se está estirando · at: desde el último golpe
  const S = { on: false, fase: 0, P: null, N: 0, txt: '', yo: -1, sim: null, cola: null, tr: 0, fin: false, hv: 0, k: 0, tt: 0, tiros: 0, vista: false,
    cam: 0, tira: null, ultimo: 0, at: 9, hechas: new Set(), aviso: '', falta: 0, des: 0 };   // des: para que las aspas vayan como en el móvil del que tira
  const r3 = v => Math.round(v * 1000) / 1000, miId = () => NET.id || 'yo', reloj = () => Date.now() / 1000 % 100000 + S.des, H = () => HOYOS[S.hv];
  const esc = t => String(t).replace(/[<>&"]/g, '').slice(0, 14);
  const cerca = () => Math.hypot(R.x - GOLFD.TAQ.x, R.z - GOLFD.TAQ.z + 3) < 6.5;
  const suena = (q, k = 1) => {
    const v = S.on ? 1 : clamp(1 - Math.hypot(R.x - GOLF.X, R.z - GOLF.Z) / 45, 0, 1);
    if (!GAME.running || v * k < 0.04) return;
    if (q === 'palo') {
      sfxThump(420, 0.3 * v * (0.4 + k), 0.06);
      sfxBurst(0.03, 3600, 1400, 0.08 * v);
    } else if (q === 'pared') sfxThump(300, 0.2 * v * clamp(k / 3, 0.1, 1), 0.05);
    else if (q === 'agua') sfxSplash(0.3 * v);
    else [180, 240, 210].forEach((f, i) => setTimeout(() => sfxThump(f, (0.35 - i * 0.08) * v, 0.1), i * 100));   // al fondo del agujero
  };

  // =====================================================================================
  //  LA SALA
  // =====================================================================================
  function otros(f) {   // los que están en el minigolf, por orden de id
    const L = [];
    for (const id in NET.peers) {
      const q = NET.peers[id], m = q.st && q.st.p && q.st.mg;
      if (m && m[0] === f && performance.now() - q.seen < 6000) L.push([id, m, q.st.n || 'Rider']);
    }
    return L.sort((a, b) => (a[0] < b[0] ? -1 : 1));
  }
  const net = () => (!S.on ? null : S.fase ? [1, S.P.c, S.N, S.txt] : [0, 0, 0, '']);
  function emite() {
    S.N++;
    S.txt = JSON.stringify(S.P);
    NET.sendT = 0;
  }
  function lee(t) {
    try {
      const P = JSON.parse(t), n = P.id.length;
      return n && n <= MAXJ && P.b.length === n && P.tj.length === n && HOYOS[P.h] && P.b[P.t] && P.b.every(b => b.every(Number.isFinite)) ? P : null;
    } catch { return null; }
  }
  function sala() {
    const L = otros(1), yo = miId();
    if (!S.on) {   // de paseo: se ve la partida de otros
      const q = L[0];
      if (!q) S.P = S.sim = null;
      if (!q || S.P && S.P.c === q[1][1] && S.N >= q[1][2]) return;
      const P = lee(q[1][3]);
      if (P) recibe(P, q[1][2]);
      return;
    }
    for (const [id, m] of L) {
      if (S.fase && S.P.c === m[1]) {
        if (m[2] < S.N || m[2] === S.N && (m[3] === S.txt || id > yo)) continue;
        const P = lee(m[3]);
        if (!P) continue;
        S.txt = m[3];
        recibe(P, m[2]);
      } else if (!S.hechas.has(m[1]) && (!S.fase || S.N < 2 && id < yo)) {   // han empezado, y contigo
        const P = lee(m[3]), i = P ? P.id.indexOf(yo) : -1;
        if (i < 0 || P.f || P.b[i][3] === 2) continue;
        S.txt = m[3];
        arranca(P, m[2]);
      }
    }
    if (S.fase) faltan(L, yo);
  }
  function faltan(L, yo) {   // los que se han ido sin acabar
    const P = S.P, hay = id => id === yo || L.some(([q, m]) => q === id && m[1] === P.c);
    if (P.b[S.yo][3] === 2) {
      sal();
      say('TE HAS QUEDADO FUERA<small>has tardado mucho en volver</small>', 'info', 2.4);
      return;
    }
    const jefe = P.id.filter((id, i) => P.b[i][3] !== 2 && hay(id)).sort()[0] === yo;
    if (!jefe || S.sim || S.tr > 0 || P.f || P.id.every((id, i) => P.b[i][3] === 2 || hay(id))) {
      S.falta = 0;
      return;
    }
    if (++S.falta < 90) return;   // segundo y medio de margen
    S.falta = 0;
    P.id.forEach((id, i) => {
      if (P.b[i][3] === 2 || hay(id)) return;
      P.b[i][3] = 2;
      say(`${esc(P.no[i])} SE HA IDO`, 'info', 1.6);
    });
    P.s = 0;
    if (P.b[P.t][3]) avanza(P);
    emite();
    llega(P);
  }
  function recibe(P, N) {   // la partida nueva; si aún rueda la bola, espera a que pare
    if (S.sim && S.P && S.P.c === P.c) {
      S.cola = [P, N];
      return;
    }
    S.N = N;
    llega(P);
  }
  function llega(P) {
    const h0 = S.on ? S.hv : P.h;
    S.P = P;
    S.hv = h0;
    if (P.s && P.s[6] !== S.ultimo) {
      rueda(P.s);
      return;
    }
    if (S.on && !S.fin && (P.h !== h0 || P.f)) {   // se acaba el hoyo: el marcador un momento, y al siguiente
      S.tr = P.f ? 1.6 : 3.4;
      S.fin = !!P.f;
      pinta();
      if (!P.f) tarjeta(true);
      return;
    }
    turno();
  }

  // =====================================================================================
  //  LA PARTIDA
  // =====================================================================================
  function empieza(n) {
    if (!S.on || S.fase) return;
    const L = otros(0).slice(0, MAXJ - 1), id = [miId(), ...L.map(q => q[0])], no = [myName(), ...L.map(q => q[2])].map(esc);
    const P = { c: 1 + Math.floor(Math.random() * 1e6), id, no, H: n, h: 0, t: 0, f: 0, s: 0, b: id.map(() => [0, 0, 0, 0]), tj: id.map(() => []) };
    S.txt = JSON.stringify(P);
    arranca(P, 1);
    NET.sendT = 0;
  }
  function arranca(P, N) {
    limpia();
    S.hechas.add(P.c);
    Object.assign(S, { fase: 1, P, N, yo: P.id.indexOf(miId()), hv: P.h, ultimo: P.s ? P.s[6] : 0, at: 9 });
    WK.look = null;
    capa.hidden = mar.hidden = bar.hidden = false;
    turno();
    coloca(true);
    if (P.t !== S.yo || P.id.length === 1) say(`HOYO 1<small>${IS_MOBILE ? 'apunta con las flechas, mantén Tirar y suelta' : 'estira con el ratón hacia atrás y suelta'}</small>`, 'clean', 3);
  }
  const meToca = () => S.on && S.fase === 1 && !S.P.f && S.P.t === S.yo && !S.sim && S.tr <= 0 && !S.P.b[S.yo][3];
  function turno() {
    S.tt = 0;
    S.tira = null;
    if (!S.on || !S.P || S.P.f) return;
    const b = S.P.b[S.P.t], m = GOLF.mira(H(), b[0], b[1]);
    S.cam = Math.atan2(m[1] - b[1], m[0] - b[0]);
    pinta();
    if (S.P.id.length < 2 || !meToca()) return;
    say(`TE TOCA<small>hoyo ${S.hv + 1} · golpe ${b[2] + 1}</small>`, 'clean', 1.6);
    sfxThump(520, 0.16, 0.12);
  }
  function avanza(P) {   // a quién le toca ahora; si a nadie, el siguiente hoyo
    const n = P.id.length;
    for (let i = 1; i <= n; i++) {
      const k = (P.t + i) % n;
      if (P.b[k][3]) continue;
      P.t = k;
      return;
    }
    P.b.forEach((b, i) => P.tj[i].push(b[3] === 2 ? MAXG : b[2]));
    if (P.h >= P.H - 1 || P.b.every(b => b[3] === 2)) {
      P.f = 1;
      return;
    }
    P.h++;
    P.b = P.b.map(b => [0, 0, 0, b[3] === 2 ? 2 : 0]);
    for (let i = 0; i < n; i++) {   // en cada hoyo sale uno distinto
      P.t = (P.h + i) % n;
      if (!P.b[P.t][3]) return;
    }
  }
  function tira(a, p) {   // a, en los ejes del hoyo; p, de 0 a 1
    if (!meToca()) return false;
    const P = S.P, b = P.b[S.yo], v = GOLF.fuerza(clamp(p, 0, 1));
    b[2]++;
    P.s = [S.yo, b[0], b[1], r3(v * Math.cos(a)), r3(v * Math.sin(a)), r3(reloj()), (S.yo + 1) * 1e6 + P.h * 1000 + ++S.tiros];
    emite();
    rueda(P.s);
    return true;
  }
  function rueda(s) {
    S.ultimo = s[6];
    S.des += s[5] - reloj();
    S.sim = { q: s[0], B: GOLF.bola(s[1], s[2], s[3], s[4]), t0: s[5], n: 0, ac: 0, fin: 0, a: Math.atan2(s[4], s[3]), de: [s[1], s[2]] };
    S.tira = null;
    S.at = 0;
    suena('palo', Math.hypot(s[3], s[4]) / 7);
    pinta();
  }
  function acaba() {   // ha parado: el que ha tirado apunta el resultado y pasa el turno
    const { q, B, de } = S.sim, P = S.P, b = P.b[q], mia = S.on && q === S.yo, fin = B.fin === 'hoyo';
    S.sim = null;
    if (B.fin === 'agua') {
      b[2]++;
      [b[0], b[1]] = de;
    } else [b[0], b[1]] = [r3(B.s), r3(B.d)];
    if (mia) {
      canta(b[2], fin, B.fin === 'agua');
      if (fin || b[2] >= MAXG) b[3] = 1;
      b[2] = Math.min(b[2], MAXG);
      P.s = 0;
      avanza(P);
      emite();
      llega(P);
    } else if (fin && S.on) say(`${esc(P.no[q])}, DENTRO<small>en ${b[2]}</small>`, 'info', 1.6);
    if (!S.cola) return;
    const [Q, N] = S.cola;
    S.cola = null;
    if (N <= S.N) return;
    S.N = N;
    llega(Q);
  }
  function canta(g, fin, agua) {
    const d = g - H().par;
    if (fin) {
      const pts = g === 1 ? 1000 : clamp(400 - d * 100, 100, 700);
      R.score += pts;
      say(`${g === 1 ? '¡DE UN SOLO GOLPE!' : d < 0 ? '¡BAJO PAR!' : d ? '¡DENTRO!' : '¡PAR!'}<small>${g} ${g === 1 ? 'golpe' : 'golpes'} · +${pts}</small>`, 'clean', 2.2);
    } else if (g >= MAXG) say(`HASTA AQUÍ<small>${MAXG} golpes es el máximo</small>`, 'info', 2);
    else if (agua) say('¡AL AGUA!<small>un golpe más, y repites desde donde estabas</small>', 'fall', 2);
  }
  function pasaTurno(i) {   // se le ha acabado el tiempo
    const P = S.P, b = P.b[i];
    if (++b[2] >= MAXG) b[3] = 1;
    P.s = 0;
    say(i === S.yo ? 'SE TE HA PASADO EL TURNO<small>un golpe más</small>' : `${esc(P.no[i])} PIERDE EL TURNO`, 'info', 2);
    avanza(P);
    emite();
    llega(P);
  }

  // =====================================================================================
  //  LO QUE SE VE DE LA PARTIDA: bolas, línea de tiro y palos
  // =====================================================================================
  const plano = (c, o, k) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -2 * k });
  const RV_ = GOLF.RB * 1.15;   // se dibuja un pelo más grande
  const bolas = COL.map(c => {
    const g = new T.Group(), m = new T.Mesh(new T.SphereGeometry(RV_, 18, 12), MAT(c, 0.25, 0, { emissive: c, emissiveIntensity: 0.12 }));
    const s = new T.Mesh(new T.CircleGeometry(GOLF.RB * 1.5, 18), plano(0, 0.35, 6));
    s.rotation.x = -PI2;
    m.frustumCulled = s.frustumCulled = false;
    m.castShadow = true;
    g.add(m, s);
    g.visible = false;
    scene.add(g);
    return { g, m, s };
  });
  const NP = 22, guia = new T.InstancedMesh(new T.SphereGeometry(0.026, 8, 6), new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), NP), M4 = new T.Matrix4(), CC = new T.Color();
  const anillo = new T.Mesh(new T.RingGeometry(0.1, 0.125, 32), plano(0xc6f432, 0.9, 8));
  anillo.rotation.x = -PI2;
  guia.frustumCulled = guia.visible = anillo.visible = false;
  scene.add(guia, anillo);
  const palos = Array.from({ length: MAXJ }, () => {
    const m = new T.Mesh(mergeParts([[new T.CylinderGeometry(0.009, 0.009, 0.78, 8), 0xd3d8dc, [0, -0.52, 0]], [new T.CylinderGeometry(0.016, 0.013, 0.3, 8), 0x1c2226, [0, 0, 0]],
      [new T.BoxGeometry(0.035, 0.045, 0.15), 0x8f999f, [0, -0.9, 0.03]]]), MAT(0xffffff, 0.35, 0.4, { vertexColors: true }));
    m.castShadow = true;
    m.visible = m.frustumCulled = false;
    scene.add(m);
    return m;
  });
  const pos = (h, s, d, y = 0) => {
    const [x, z] = GOLF.aMundo(h, s, d);
    return [x, GOLFD.Y0 + h.alto(s, d) + y, z];
  };
  const laBola = () => (S.sim ? S.sim.B : { s: S.P.b[S.P.t][0], d: S.P.b[S.P.t][1] });
  function pintaBolas(dt) {
    const P = S.P, h = H();
    bolas.forEach((o, i) => {
      const b = P && P.b[i], q = S.sim && S.sim.q === i ? S.sim : null;
      o.g.visible = !!b && (!!q || P.h === S.hv && !b[3] && !P.f && (b[2] > 0 || P.t === i));
      if (!o.g.visible) return;
      const B = q ? q.B : { s: b[0], d: b[1], y: 0 }, p = pos(h, B.s, B.d), cae = q && q.fin && B.fin !== 'para' ? -0.18 * clamp(q.fin / 0.16, 0, 1) : 0;
      o.g.position.set(p[0], 0, p[2]);
      o.m.position.y = p[1] + RV_ + B.y + cae;
      o.s.position.y = p[1] + 0.012;
      o.s.visible = !cae;
      if (!q || q.fin) return;
      o.m.rotation.x += B.b * h.k * dt * 9;
      o.m.rotation.z -= B.a * h.k * dt * 9;
    });
    anillo.visible = meToca();
    if (!anillo.visible) return;
    anillo.position.set(...pos(h, P.b[S.yo][0], P.b[S.yo][1], 0.014));
    anillo.scale.setScalar(1 + 0.12 * Math.sin(GAME.t * 5));
  }
  function linea() {   // por dónde saldrá, con el primer rebote. Más larga cuanto más fuerte
    const q = S.tira || { a: S.cam, p: 0.3 };   // sin tirar aún, enseña hacia dónde apuntas
    guia.visible = meToca() && !S.sim;
    if (!guia.visible) return;
    const h = H(), b = S.P.b[S.yo], v = GOLF.fuerza(q.p), B = GOLF.bola(b[0], b[1], v * Math.cos(q.a), v * Math.sin(q.a)), largo = 0.5 + 3 * q.p;
    let n = 0, l = 0, x = B.s, y = B.d, g = 0;
    CC.setHSL(0.3 - 0.3 * q.p, 0.95, 0.56);
    for (let i = 0; i < 700 && n < NP && l < largo && !B.fin && !B.lo; i++) {
      GOLF.paso(h, B, reloj());
      const d = Math.hypot(B.s - x, B.d - y);
      l += d;
      g += d;
      [x, y] = [B.s, B.d];
      if (g < 0.16) continue;
      g = 0;
      const e = 1 - n * 0.02;
      guia.setMatrixAt(n, M4.makeScale(e, e, e).setPosition(...pos(h, x, y, 0.06)));
      guia.setColorAt(n++, CC);
    }
    guia.count = n;
    guia.instanceMatrix.needsUpdate = true;
    if (guia.instanceColor) guia.instanceColor.needsUpdate = true;
  }

  // ---- la postura: las dos manos en el palo y un péndulo. La x del cuerpo es hacia el hoyo
  const W_ = { ...STILL }, bz = V3(), bx = V3(), by = V3(), mn = V3(), cb = V3();
  function balanceo(at) {
    if (at < 0.14) return lerp(-0.6, 0.15, at / 0.14);
    if (at < 0.4) return lerp(0.15, 0.62, smooth(0.14, 0.4, at));
    return 0.62 * (1 - smooth(0.7, 1.2, at));
  }
  function agarra(f) {
    const x = 0.52 * Math.sin(f), y = 1.34 - 0.52 * Math.cos(f);
    J.ch.z += 0.05;
    J.hd.z += 0.1;
    J.hd.y -= 0.04;
    J.aF.set(x + 0.02, y + 0.06, 0.36);
    J.aB.set(x - 0.01, y - 0.04, 0.39);
    J.eF.lerpVectors(J.sF, J.aF, 0.5).x += 0.07;
    J.eB.lerpVectors(J.sB, J.aB, 0.5).x -= 0.07;
    J.gF = J.gB = 1;
  }
  function empuna(m, x, y, z, fx, fz, f) {   // el palo, de las manos a la bola; (fx, fz), hacia dónde mira el jugador
    const lx = fz, lz = -fx, en = (o, a, b, c) => o.set(x + lx * a + fx * c, y + b, z + lz * a + fz * c);
    en(mn, 0.52 * Math.sin(f), 1.34 - 0.52 * Math.cos(f), 0.4);
    en(cb, 1.3 * Math.sin(f), Math.max(0.035, 1.34 - 1.3 * Math.cos(f)), 0.62);
    by.subVectors(mn, cb).normalize();
    bx.set(lx, 0, lz).addScaledVector(by, -(lx * by.x + lz * by.z)).normalize();
    bz.crossVectors(bx, by);
    m.quaternion.setFromRotationMatrix(M4.makeBasis(bx, by, bz));
    m.position.copy(mn);
    m.scale.set(1, mn.distanceTo(cb) / 0.92, 1);
    m.userData.va = 1;
  }
  const tirador = () => (S.sim ? S.sim.q : S.P ? S.P.t : -1);
  function posa(V, st, t) {   // otro de la sala
    Object.assign(W_, { sp: st.wk[0], gait: st.wk[1], cr: 0.04 });
    poseWalk(W_, V.h, 'kite', t);
    const P = S.P, i = st.mg[0] === 1 && P && P.c === st.mg[1] ? tirador() : -1, q = i >= 0 && NET.peers[P.id[i]];
    if (!q || q.vis !== V || st.wk[0] > 0.6) return;
    const b = S.sim ? S.sim.de : P.b[i], p = pos(H(), b[0], b[1]), o = V.inn.position, dx = p[0] - o.x, dz = p[2] - o.z, l = Math.hypot(dx, dz);
    if (l < 0.3 || l > 1.1) return;
    const f = S.sim ? balanceo(S.at) : 0;
    agarra(f);
    empuna(palos[i], o.x, p[1] - 0.03, o.z, dx / l, dz / l, f);
  }

  // =====================================================================================
  //  A PIE POR EL CAMPO: junto a la bola si te toca; si no, a un lado del hoyo
  // =====================================================================================
  function sitio() {
    const P = S.P, h = H(), i = S.yo;
    if (S.sim ? S.sim.q === i : P.t === i && !P.b[i][3] && !P.f && P.h === S.hv) {
      const b = S.sim ? S.sim.de : P.b[i], a = GOLF.angulo(h, S.sim ? S.sim.a : S.tira ? S.tira.a : S.cam), p = pos(h, b[0], b[1]), fx = -Math.sin(a), fz = Math.cos(a);
      return [p[0] - fx * 0.62, p[2] - fz * 0.62, Math.atan2(fz, fx), p[1] - 0.03];
    }
    const [x, z] = GOLF.aMundo(h, h.hoyo[0] * 0.45 + i * 0.95, -2.35), q = laBola(), m = GOLF.aMundo(h, q.s, q.d);
    return [x, z, Math.atan2(m[1] - z, m[0] - x), GOLF.Y];
  }
  function coloca(ya, dt = 0) {
    const [x, z, a, y] = sitio(), d = Math.hypot(x - R.x, z - R.z), v = Math.max(2.4, d * 2.6);
    if (ya || d > 25) {
      Object.assign(R, { x, z, h: a, y });
      WK.sp = 0;
      return;
    }
    if (d < 0.05 + v * dt) {
      [R.x, R.z] = [x, z];
      WK.sp = 0;
      R.h += angDiff(R.h, a) * clamp(dt * 9, 0, 1);
    } else {
      const c = Math.atan2(z - R.z, x - R.x);
      R.x += Math.cos(c) * v * dt;
      R.z += Math.sin(c) * v * dt;
      WK.sp = Math.min(v, 4);
      R.h += angDiff(R.h, d > 0.5 ? c : a) * clamp(dt * 8, 0, 1);
    }
    WK.gait = (WK.gait + WK.sp * dt * 3.4) % (TAU * 100);
    R.y = lerp(R.y, y, clamp(dt * 10, 0, 1));
  }
  function paso(dt) {
    WK.t += dt;
    const fuera = !!(IN.btn.exit || IN.kb.Enter), hit = fuera && !WK.pe && WK.t > 0.5;
    WK.pe = fuera;
    if (hit) {
      sal();
      return;
    }
    if (S.fase) coloca(false, dt);
    else {
      WK.sp = 0;
      R.y = groundH(R.x, R.z);
      R.h += angDiff(R.h, Math.atan2(GOLFD.TAQ.z - R.z, GOLFD.TAQ.x - R.x)) * clamp(dt * 6, 0, 1);
    }
    Object.assign(R, { v: WK.sp, turn: 0, yr: 0, yaw: PI2 });
    WK.cr = 0.02;
    RIDER.pos.set(R.x, 0, R.z);
    RIDER.vel.set(0, 0, 0);
    RIDER.edge = 0;
    RIDER.state = 'walk';
  }
  function ponlo(t) {
    const dt = clamp(t - wkLast, 0, 0.05);
    wkLast = t;
    if (HUMAN) {
      Object.assign(W_, { sp: WK.sp, gait: WK.gait, cr: 0.04 });
      poseWalk(W_, HUMAN, 'kite', t);
      if (S.fase && tirador() === S.yo && !S.P.f && WK.sp < 0.6) {
        const f = S.sim ? balanceo(S.at) : S.tira ? -0.12 - 0.75 * S.tira.p : 0;
        agarra(f);
        empuna(palos[S.yo], R.x, R.y, R.z, Math.cos(R.h), Math.sin(R.h), f);
      }
    }
    riderRoot.position.set(R.x, R.y, R.z);
    riderRoot.rotation.set(0, -R.h, 0);
    inner.position.y = -0.9;
    trick.rotation.set(0, 0, 0);
    body.rotation.y = PI2;
    bodyLie(body, 0);
    riderRoot.updateMatrixWorld(true);
    placeGear(dt);
    if (HUMAN) poseHuman(HUMAN, J);
  }

  // =====================================================================================
  //  LA CÁMARA: detrás de la bola, mirando a donde hay que ir. «Vista» la sube para ver el hoyo entero
  // =====================================================================================
  const c1 = V3(), c2 = V3();
  function camara(dt) {
    const v = camera.aspect < 1, fov = v ? 58 : 46;
    let k = 4.5;
    if (!S.fase) {   // en la taquilla
      const { x, z } = GOLFD.TAQ;
      c1.set(x - 2.6, GOLF.Y + 2.1, z - (v ? 9.5 : 7.6));
      c2.set(x - 0.4, GOLF.Y + 1.35, z);
    } else if (S.vista || S.tr > 0) {
      const h = H(), s = h.P.map(p => p[0]), d = h.P.map(p => p[1]), a = GOLF.angulo(h, 0), l = Math.max(...s) - Math.min(...s), y = l * (v ? 1.02 : 0.86);
      const [x, z] = GOLF.aMundo(h, (Math.min(...s) + Math.max(...s)) / 2, (Math.min(...d) + Math.max(...d)) / 2);
      c1.set(x - Math.cos(a) * y * 0.62, GOLF.Y + y, z - Math.sin(a) * y * 0.62);
      c2.set(x + Math.cos(a) * 0.4, GOLF.Y, z + Math.sin(a) * 0.4);
    } else {
      const h = H(), q = laBola(), m = GOLF.mira(h, q.s, q.d), D = v ? 3.1 : 2.7;
      if (S.sim && Math.hypot(m[0] - q.s, m[1] - q.d) > 0.9) S.cam += angDiff(S.cam, Math.atan2(m[1] - q.d, m[0] - q.s)) * amort(dt, 1.4);   // va girando hacia el hoyo
      const a = GOLF.angulo(h, S.cam), p = pos(h, q.s, q.d);
      c1.set(p[0] - Math.cos(a) * D, p[1] + (v ? 1.75 : 1.4), p[2] - Math.sin(a) * D);
      c2.set(p[0] + Math.cos(a) * 1.7, p[1] + 0.1, p[2] + Math.sin(a) * 1.7);
      if (S.sim) k = 7;
    }
    if (!WK.look || CAM.pos.distanceTo(c1) > 40) {
      CAM.pos.copy(c1);
      WK.look = c2.clone();
    }
    CAM.pos.lerp(c1, amort(dt, k));
    WK.look.lerp(c2, amort(dt, k));
    camera.position.copy(CAM.pos);
    camera.lookAt(WK.look);
    if (camera.fov === fov) return;
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  function transparenta() {   // la cueva y el molino, cuando tapan la bola
    const ve = S.on && S.fase && S.P && !S.vista && S.tr <= 0, cx = camera.position.x, cz = camera.position.z;
    let x = 0, z = 0;
    if (ve) {
      const b = laBola();
      [x, z] = GOLF.aMundo(H(), b.s, b.d);
    }
    for (const o of GOLFD.tapan) {
      const l = (x - cx) ** 2 + (z - cz) ** 2, k = clamp(((o.x - cx) * (x - cx) + (o.z - cz) * (z - cz)) / l, 0, 1);
      const q = ve && Math.hypot(cx + (x - cx) * k - o.x, cz + (z - cz) * k - o.z) < o.r - 0.1 ? 0.1 : 1;
      for (const { material: m } of o.m) {
        m.opacity += (q - m.opacity) * 0.16;
        m.depthWrite = m.opacity > 0.8;
      }
    }
  }

  // =====================================================================================
  //  LOS MANDOS: estirar hacia atrás y soltar. Con teclas: flechas para apuntar y espacio, mantenido, para la fuerza
  // =====================================================================================
  const hud = $('hud'), hazDiv = id => {
    const d = document.createElement('div');
    d.id = id;
    d.hidden = true;
    return d;
  };
  const capa = hazDiv('golT'), mar = hazDiv('golM'), bar = hazDiv('golB'), carta = hazDiv('golE'), ent = document.createElement('button');
  ent.id = 'bGol';
  ent.textContent = 'ENTRAR AL MINIGOLF';
  ent.addEventListener('click', () => entra());
  bar.innerHTML = `<div class="fu"><i></i></div><button class="vi">${ICO.svg('map-pin')}<span>Vista</span></button>
    <button class="ap iz" data-g="-1">${ICO.svg('player-play')}</button><button class="ap" data-g="1">${ICO.svg('player-play')}</button>
    <button class="ti">${ICO.svg('golf')}<span>Tirar</span></button>`;
  hud.prepend(capa);
  hud.append(mar, bar, carta, ent);
  const fuB = bar.querySelector('.fu'), fuI = bar.querySelector('.fu i'), bVi = bar.querySelector('.vi'), bTi = bar.querySelector('.ti');
  let dedo = null;
  capa.addEventListener('pointerdown', e => {
    e.stopPropagation();
    e.preventDefault();
    if (dedo || !meToca() || GAME.paused) return;
    dedo = { id: e.pointerId, x: e.clientX, y: e.clientY };
    try { capa.setPointerCapture(e.pointerId); } catch { /* sin captura también va */ }
  });
  capa.addEventListener('pointermove', e => {
    if (!dedo || dedo.id !== e.pointerId || !meToca()) return;
    const x = e.clientX - dedo.x, y = e.clientY - dedo.y, l = Math.hypot(x, y), max = Math.min(innerWidth, innerHeight) * 0.42;
    S.tira = l < 9 ? null : { a: (S.vista ? 0 : S.cam) + Math.atan2(-x, y), p: clamp((l - 9) / max, 0, 1) };
  });
  const suelta = vale => e => {
    if (!dedo || dedo.id !== e.pointerId) return;
    dedo = null;
    const q = S.tira;
    if (vale && q && q.p > 0.03) tira(q.a, q.p);
    S.tira = null;
  };
  capa.addEventListener('pointerup', suelta(true));
  capa.addEventListener('pointercancel', suelta(false));
  capa.addEventListener('contextmenu', e => e.preventDefault());
  bVi.addEventListener('click', () => {
    S.vista = !S.vista;
    bVi.classList.toggle('on', S.vista);
  });
  // los botones: las flechas apuntan y Tirar, mientras se aprieta, sube y baja la potencia; al soltar, golpea
  let gira = 0, carga = 0;
  const aprieta = (b, si, no) => {
    const fin = e => {
      if (!b.classList.contains('on')) return;
      b.classList.remove('on');
      no(e.type !== 'pointercancel');
    };
    b.addEventListener('pointerdown', e => {
      e.stopPropagation();
      e.preventDefault();
      if (!meToca() || GAME.paused || dedo) return;
      try { b.setPointerCapture(e.pointerId); } catch { /* sin captura también va */ }
      b.classList.add('on');
      si();
    });
    for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, fin);
    b.addEventListener('contextmenu', e => e.preventDefault());
  };
  for (const b of bar.querySelectorAll('.ap')) aprieta(b, () => { gira = +b.dataset.g; }, () => { gira = 0; });
  aprieta(bTi, () => { carga = 0.001; }, vale => {
    const q = S.tira;
    carga = 0;
    S.tira = null;
    if (!q || !vale || !meToca()) return;
    if (q.p < 0.07) msg('MANTÉN PULSADO TIRAR Y SUELTA', 1.8);
    else tira(q.a, q.p);
  });
  function botones(dt) {
    if (gira) S.cam += gira * dt * 0.55;
    if (!carga) return;
    carga += dt * 0.6;
    const c = carga % 2;
    S.tira = { a: S.cam, p: Math.max(0.03, c < 1 ? c : 2 - c) };
  }
  function teclas(dt) {
    if (dedo || !meToca()) return;
    if (gira || carga) return botones(dt);
    const k = IN.kb, g = (k.ArrowRight || k.KeyD ? 1 : 0) - (k.ArrowLeft || k.KeyA ? 1 : 0), q = S.tira;
    if (g) S.cam += g * dt * (k.ShiftLeft ? 0.25 : 0.8);
    if (k.Space) S.tira = { a: S.cam, p: q ? Math.min(1, q.p + dt * 0.55) : 0.04, tec: 1 };
    else if (q && q.tec) {
      S.tira = null;
      tira(q.a, q.p);
    }
  }

  // =====================================================================================
  //  EL MARCADOR Y LAS FICHAS
  // =====================================================================================
  const suma = L => L.reduce((a, b) => a + b, 0), bolita = i => `<i style="background:${CSS[i]}"></i>`, nombre = i => (i === S.yo ? 'Tú' : esc(S.P.no[i]));
  const total = i => suma(S.P.tj[i]) + (S.P.tj[i].length > S.hv || S.P.h !== S.hv ? 0 : S.P.b[i][2]);
  function pinta() {   // arriba: el hoyo, y cada uno con sus golpes. El que tira, marcado
    const P = S.P;
    if (!S.on || !S.fase || !P) return;
    const h = H(), va = P.h === S.hv && !P.f, ju = P.id.map((_, i) => (P.b[i][3] === 2 ? ''
      : `<span class="${va && i === P.t ? 'va' : ''}${va && P.b[i][3] ? ' ya' : ''}">${bolita(i)}${nombre(i)} <b>${total(i)}</b></span>`)).join('');
    const t = `<div><b>Hoyo ${S.hv + 1}</b><u> de ${P.H}</u> · ${h.n} · Par ${h.par}${va ? ` · <b>golpe ${Math.min(MAXG, P.b[P.t][2] + (S.sim ? 0 : 1))}</b>` : ''}</div>${P.id.length > 1 ? `<p>${ju}<em></em></p>` : ''}`;
    if (S.aviso !== t) mar.innerHTML = S.aviso = t;
  }
  function tarjeta(entre) {   // la tabla de golpes: entre hoyo y hoyo, y al acabar
    const P = S.P, L = P.id.map((_, i) => i).filter(i => P.b[i][3] !== 2).sort((a, b) => suma(P.tj[a]) - suma(P.tj[b])), hs = HOYOS.slice(0, P.H);
    const fila = i => `<tr class="${i === S.yo ? 'yo' : ''}"><th>${bolita(i)}${nombre(i)}</th>${hs.map((q, k) => {
      const g = P.tj[i][k];
      return `<td class="${g < q.par ? 'mb' : g > q.par ? 'ma' : ''}">${g ?? ''}</td>`;
    }).join('')}<td class="to">${suma(P.tj[i])}</td></tr>`;
    const mio = suma(P.tj[S.yo]) - suma(hs.slice(0, P.tj[S.yo].length).map(q => q.par)), empate = L.length > 1 && suma(P.tj[L[0]]) === suma(P.tj[L[1]]);
    const solo = mio < 0 ? `¡${-mio} bajo par!` : mio ? `${mio} sobre par` : '¡En el par!';
    const tit = entre ? `Hoyo ${P.h} terminado` : P.id.length === 1 ? solo : empate ? '¡Empate!' : L[0] === S.yo ? '¡Has ganado!' : `Gana ${nombre(L[0])}`;
    carta.className = entre ? 'mini' : '';
    carta.innerHTML = `<h3>${tit}</h3><table><tr class="ca"><th>Hoyo</th>${hs.map((_, i) => `<td>${i + 1}</td>`).join('')}<td>Total</td></tr>
      <tr class="pa"><th>Par</th>${hs.map(q => `<td>${q.par}</td>`).join('')}<td>${suma(hs.map(q => q.par))}</td></tr>${L.map(fila).join('')}</table>${entre ? ''
  : '<div class="bo"><button data-k="otra">Otra partida</button><button data-k="sal" class="no">Salir</button></div>'}`;
    carta.hidden = false;
  }
  function espera() {   // en la taquilla: quién está y cuántos hoyos
    const L = otros(0).slice(0, MAXJ - 1);
    const t = `<h3>Minigolf</h3><p>${L.length ? 'Jugáis juntos, un golpe cada uno por turnos.' : 'Juega solo, o espera a que otros entren por la taquilla y jugáis por turnos.'}</p>
      <ul>${['Tú', ...L.map(q => esc(q[2]))].map((n, i) => `<li>${bolita(i)}${n}</li>`).join('')}</ul>
      <div class="bo"><button data-k="9">Empezar</button><button data-k="3" class="no">Solo 3 hoyos</button></div>`;
    if (S.aviso === t) return;
    S.aviso = t;
    carta.className = 'esp';
    carta.innerHTML = t;
    carta.hidden = false;
  }
  carta.addEventListener('pointerdown', e => e.stopPropagation());
  carta.addEventListener('click', e => {
    const k = e.target.closest('button')?.dataset.k;
    if (k === 'sal') sal();
    else if (k === 'otra') aTaquilla();
    else if (k) empieza(+k);
  });
  function limpia() {
    Object.assign(S, { sim: null, cola: null, tr: 0, tira: null, fin: false, vista: false, aviso: '', falta: 0 });
    dedo = null;
    gira = carga = 0;
    for (const b of bar.children) b.classList.remove('on');
    capa.hidden = mar.hidden = bar.hidden = carta.hidden = true;
    guia.visible = anillo.visible = false;
  }
  function aTaquilla() {   // al entrar, y para otra partida con los que quieran repetir
    limpia();
    Object.assign(S, { on: true, fase: 0, P: null, N: 0, yo: -1 });
    const n = otros(0).length, { x, z } = GOLFD.TAQ;
    Object.assign(R, { x: x - 0.9 + (n % 4) * 0.85, z: z - 2.5 - Math.floor(n / 4), y: GOLF.Y, h: PI2 });
    WK.look = null;
    NET.sendT = 0;
    espera();
  }
  function entra() {
    if (!GAME.running || S.on || WK.ph !== 'free' || R.state !== 'walk') return;
    qualVuelve();
    Object.assign(WK, { near: false, car: false, item: null, ps: null, ns: null, press: true, pe: true, sp: 0, cr: 0, mix: 1, t: 0 });
    setPh('golf');
    hud.classList.add('fut', 'golf');
    aTaquilla();
  }
  function deja() {
    if (!S.on) return;
    limpia();
    Object.assign(S, { on: false, fase: 0, P: null, N: 0, yo: -1 });
    hud.classList.remove('fut', 'golf');
    qualVuelve();
    NET.sendT = 0;
  }
  function sal() {
    deja();
    const q = nearestSpot(GOLFD.TAQ.x - 2.6, GOLFD.TAQ.z - 3.4, canWalk, 30) || [R.x, R.z];
    Object.assign(R, { x: q[0], z: q[1], y: groundH(...q), v: 0, h: PI2 });
    Object.assign(WK, { sp: 0, press: true, pe: true, look: null, cy: PI2, cp: 0.2, camT: 9 });
    setPh('free');
  }
  function marcador() {
    $('spd').innerHTML = '';
    puntos();
    marca('', 'MINIGOLF');
    const e = mar.querySelector('em'), q = TURNO - S.tt, p = S.tira ? S.tira.p : 0;
    const t = e && q < 11 && S.fase && !S.sim && S.tr <= 0 && !S.P.f ? Math.max(0, Math.ceil(q)) + ' s' : '';
    if (e && e.textContent !== t) e.textContent = t;
    const mia = meToca();
    fuB.classList.toggle('on', mia);
    for (const b of bar.children) if (b !== fuB) b.classList.toggle('no', !mia);
    fuI.style.width = (p * 100).toFixed(0) + '%';
    fuI.style.background = `hsl(${110 - 110 * p},90%,52%)`;
  }

  // =====================================================================================
  //  EL DE LA TAQUILLA Y CADA FOTOGRAMA
  // =====================================================================================
  let F = null;
  function taquillero(dt, t, d) {
    if (!F && (RIDERS.kai || RIDERS.leo)) {
      F = psBuild({ k: 'bot', x: GOLFD.TAQ.x + 0.1, z: GOLFD.TAQ.z - 0.35, h: -PI2, top: [0.05, 0.3, 0.4], bot: [0.7, 0.66, 0.55], face: 'nico', src: 'kai', gorra: 0xf6c71f, sz: [1, 1],
        pose: (o, h) => {
          Object.assign(W_, { sp: 0, gait: 0, cr: 0 });
          poseWalk(W_, h, 'kite', GAME.t);
        } });
      if (F) Object.assign(F, { a: -PI2, sp: 0 });
    }
    if (!F) return;
    F.inn.visible = d < 90;
    if (F.inn.visible) psPose(F, dt, t);
  }
  function boton() {
    const ce = !S.on && GAME.running && R.state === 'walk' && WK.ph === 'free' && cerca(), L = ce ? otros(0) : [];
    ent.style.display = ce ? 'block' : 'none';
    const tx = L.length ? `JUGAR AL MINIGOLF CON ${esc(L[0][2]).toUpperCase()}${L.length > 1 ? ' Y ' + (L.length - 1) + ' MÁS' : ''}` : 'ENTRAR AL MINIGOLF';
    if (ce && ent.textContent !== tx) ent.textContent = tx;
    if (S.on && !S.fase) espera();
  }
  function rodando(dt) {
    const q = S.sim, B = q.B;
    if (!B.fin) {
      q.ac = Math.min(q.ac + dt, 0.1);
      for (; q.ac >= DT && !B.fin; q.ac -= DT) GOLF.paso(H(), B, q.t0 + q.n++ * DT);
      if (B.golpe > 0.25) suena('pared', B.golpe);
      B.golpe = 0;
      if (B.fin === 'hoyo' || B.fin === 'agua') suena(B.fin);
    } else if ((q.fin += dt) > (B.fin === 'para' ? 0.25 : 0.8)) acaba();
  }
  function descansa(dt) {   // el marcador entre hoyo y hoyo
    S.tr -= dt;
    if (S.tr > 0) return;
    if (S.P.f) {
      capa.hidden = bar.hidden = true;
      tarjeta(false);
      return;
    }
    carta.hidden = true;
    S.hv = S.P.h;
    turno();
    if (S.P.t !== S.yo || S.P.id.length === 1) say(`HOYO ${S.hv + 1}<small>${H().n} · par ${H().par}</small>`, 'info', 1.8);
  }
  function duerme(dt) {   // el que se duerme pierde el turno; si no contesta, se lo pasa otro
    const P = S.P;
    S.tt += dt;
    if (P.id.length < 2 || S.tt < TURNO) return;
    if (P.t === S.yo || S.tt > TURNO + 6 && P.id.filter((q, i) => i !== P.t && P.b[i][3] !== 2).sort()[0] === miId()) pasaTurno(P.t);
  }
  function tick(dt, t) {
    if (S.on && (WK.ph !== 'golf' || R.state !== 'walk' || !GAME.running)) deja();
    const d = Math.hypot(camera.position.x - GOLF.X, camera.position.z - GOLF.Z);
    for (const m of palos) {   // se ve el del que tira, si lo ha cogido en este fotograma
      m.visible = !!m.userData.va;
      m.userData.va = 0;
    }
    if (d > 260 && !S.on) {
      if (ent.style.display !== 'none') ent.style.display = 'none';
      if (S.P) for (const o of bolas) o.g.visible = false;
      S.P = S.sim = null;
      return;
    }
    if (++S.k % 12 === 0) boton();
    sala();
    taquillero(dt, t, d);
    S.at += dt;
    if (S.sim) rodando(dt);
    else if (S.on && S.fase && S.tr > 0) descansa(dt);
    else if (S.on && S.fase && !S.P.f) duerme(dt);
    if (S.on && S.fase) teclas(dt);
    GOLFD.mueve(S.sim ? S.sim.t0 + S.sim.n * DT : reloj());
    pintaBolas(dt);
    linea();
    transparenta();
  }
  function llegaA() {   // desde el mapa: delante de la taquilla
    if (S.on) deja();
    landAt(...(nearestSpot(GOLFD.TAQ.x - 2.2, GOLFD.TAQ.z - 4, canWalk, 40) || [GOLF.X, GOLF.Z - GOLF.V - 5]));
    WK.cy = R.h = 1.1;
  }
  return { S, tick, entra, sal, llega: llegaA, empieza, tira, paso, ponlo, camara, marcador, net, posa, meToca, otros };
})();
window.__GOL = MINIGOLF;
PLACES.push(['Minigolf', GOLFD.TAQ.x, GOLFD.TAQ.z - 4, MINIGOLF.llega]);
bigEl.querySelector('.bmP').insertAdjacentHTML('beforeend', `<button data-i="${PLACES.length - 1}">Minigolf</button>`);
ACT.golf = {   // su ficha (actividades.js)
  paso: MINIGOLF.paso, pon: MINIGOLF.ponlo, camara: MINIGOLF.camara, marcador: MINIGOLF.marcador, mando: '', bajar: 'SALIR', accion: '', musica: 'pie', sinMaterial: true,
};
