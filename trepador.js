'use strict';
// =====================================================================================
//  TREPAR POR LAS ROCAS: los dos todoterrenos (trepador-modelo.js) y cómo van por el campo de piedras (rocas.js).
//  Dentro del campo llevan la REDUCTORA: van a paso de persona, con mucha fuerza, y sin gas se quedan clavados en la cuesta. Cada rueda se apoya en la
//  piedra que pisa, los ejes se cruzan y la carrocería va detrás. Nada lo para: si se inclina demasiado, vuelca.
//  Hay dos marchas, corta y larga, con un botón; la corta entra sola al llegar a las rocas.
//  El WINCH (cabrestante) lanza el cable a la argolla o a la roca que haya delante: mantenido el botón, te sube por donde las ruedas no pueden, y si has volcado te endereza.
//  Fuera corren como cualquier coche. Los pasos se cuentan solos al cruzar sus puertas.  c.K.roca marca estos coches en jeep.js.
// =====================================================================================
const TREPA = (() => {
  const { AX, TK, RAD } = TREPAMOD, DES = [-0.92, -0.72, -0.45, -0.2, 0, 0.2, 0.45, 0.72, 0.92];
  const K = { n: 'TODOTERRENO', art: 'EL', roca: true, l: 2.3, w: 0.97, ax: AX, tk: TK, r: RAD, seat: [-0.06, 0.5, -0.4], door: [0.15, 1.5], vm: [17, 5, 12], ac: 4.4, eng: 'rally' };
  const REDU = 1.7, LARGA = 5.5, VUELCA = 0.8, TREPAX = 1.25;   // m/s en las rocas con la corta y con la larga, y lo que aguanta tumbado y de morro
  // lo que pisa una rueda redonda en ese punto: la altura de su parte de abajo, sin meterse en ninguna piedra
  function pisa(x, z, g) {
    const e = g.matrixWorld.elements, l = Math.hypot(e[0], e[2]) || 1, c = e[0] / l, s = e[2] / l;
    return rueda(x, z, c, s);
  }
  function rueda(x, z, c, s) {
    let m = -99;
    for (const k of DES) for (const q of [-0.07, 0.07]) {
      const h = groundH(x + c * k * RAD - s * q, z + s * k * RAD + c * q) + (Math.sqrt(1 - k * k) - 1) * RAD;
      if (h > m) m = h;
    }
    return m;
  }
  const RU = [[AX, -TK], [AX, TK], [-AX, -TK], [-AX, TK]], BAJO = [[0.55, 0], [0, 0.35], [0, -0.35], [-0.55, 0], [2.15, 0.35], [2.15, -0.35], [-2.1, 0]];
  function apoyo(x, z, h) {   // en qué postura quedaría ahí: las cuatro ruedas, cabeceo y balanceo
    const c = Math.cos(h), s = Math.sin(h), w = RU.map(([a, b]) => rueda(x + c * a - s * b, z + s * a + c * b, c, s));
    return { w, p: (w[0] + w[1] - w[2] - w[3]) / (4 * AX), r: ((w[1] - w[0]) + (w[3] - w[2])) / (4 * TK), y: (w[0] + w[1] + w[2] + w[3]) / 4 };
  }
  const A = V3(), B = V3(), C = V3();
  function posa(c, dt) {
    const en = ROCAS.cerca(c.x, c.z), co = Math.cos(c.h), si = Math.sin(c.h), P = apoyo(c.x, c.z, c.h), k = dt < 0 ? 1 : 1 - Math.exp(-dt * (en ? 9 : 12));
    let y = P.y - (en ? 0 : 0.01);
    if (en) for (const [a, b] of BAJO) {   // si una piedra toca la panza, la levanta
      const x = c.x + co * a - si * b, z = c.z + si * a + co * b;
      y = Math.max(y, groundH(x, z) - (0.66 + P.p * a + P.r * b));
    }
    A.set(co, P.p + c.pit * (en ? 0.5 : 1), si).normalize();
    B.set(-si, P.r + (en ? 0 : clamp(c.v * c.st * 0.014, -0.06, 0.06)), co).normalize();
    C.crossVectors(B, A).normalize();
    B.crossVectors(A, C);
    c.ox = c.oz = 0;
    const v = c.vu;
    if (!v) {
      c.y = lerp(c.y, y, k);
      c.q.slerp(basisQ(A, C, B), k);
      c.qs = null;
    } else {   // volcado: la postura del suelo, suavizada aparte, y encima lo que lleva girado
      if (!c.qs) Object.assign(c, { qs: c.q.clone(), ys: c.y });
      c.ys = lerp(c.ys, Math.max(P.y, groundH(c.x, c.z)), k);
      c.qs.slerp(basisQ(A, C, B), k);
      c.q.copy(c.qs).multiply(QV.setFromAxisAngle(v.eje === 2 ? EZ : EX, v.a));
      c.y = c.ys - canto(v, v.a).y;
    }
    c.m.g.position.set(c.x, c.y, c.z);
    c.m.g.quaternion.copy(c.q);
    c.m.g.updateMatrixWorld(true);
    dressJeep(c.m, c.st, c.spin, '');
    c.m.g.updateMatrixWorld(true);
  }
  const redu = c => ROCAS.dentro(c.x, c.z);
  const M = { g: 'larga', mal: 0, av: 0, re: false, s: 0, n: 0, t: 0, ok: 0, cr: 0, hs: 0 };   // avisos, si va la reductora, por dónde va, pasos hechos y su tiempo
  // =====================================================================================
  //  EL WINCH
  // =====================================================================================
  const W = { on: false, p: V3(), t: 0, c: null, z: 0 }, MORRO = [2.4, 0.9, 0], NC = 14;
  const cab = new T.InstancedMesh(new T.CylinderGeometry(0.014, 0.014, 1, 6), MAT(0xd9a83a, 0.6, 0.2), NC), gan = new T.Mesh(new T.TorusGeometry(0.06, 0.018, 8, 18, 4.9), MAT(0xc9302a, 0.4, 0.4));
  cab.frustumCulled = false;
  cab.castShadow = true;
  cab.visible = gan.visible = false;
  scene.add(cab, gan);
  const morro = (c, v) => c.m.g.localToWorld(v.set(...MORRO));
  function ancla(c) {   // la de delante que mejor pille: antes una argolla que una roca
    let m = null, n = 1e9;
    for (const q of ROCAS.ANCLAS) {
      const dx = q[0] - c.x, dz = q[2] - c.z, d = Math.hypot(dx, dz), a = Math.abs(angDiff(c.h, Math.atan2(dz, dx)));
      const pun = d + a * 9 + (q[3] ? 0 : 9);
      if (d > 4.6 && d < 24 && a < 0.8 && pun < n || c.vu && d > 3 && d < n) {
        n = c.vu ? d : pun;
        m = q;
      }
    }
    return m;
  }
  const puede = () => WK.ph === 'drive' && !!CAR.K.roca && R.state === 'walk' && (W.on || (redu(CAR) || !!CAR.vu) && !CAR.off);
  function recoge() {
    if (!W.on) return;
    W.on = false;
    cab.visible = gan.visible = false;
    sfxThump(90, 0.15, 0.14);
  }
  function winch() {   // el botón: al pulsarlo engancha; mantenido, tira
    if (!puede()) return;
    if (W.on || CAR.vu && CAR.vu.l) return;
    const q = ancla(CAR);
    if (!q) {
      say('NADA DONDE ENGANCHAR<small>ponte mirando a una argolla o a una roca grande</small>', 'info', 2.2);
      return;
    }
    Object.assign(W, { on: true, ya: false, t: 0, c: CAR });
    W.p.set(q[0], q[1], q[2]);
    sfxBurst(0.35, 900, 1600, 0.12);
  }
  function tira(c, dt, gas) {   // con el cable puesto, el morro va hacia el enganche
    const dx = W.p.x - c.x, dz = W.p.z - c.z, d = Math.hypot(dx, dz), a = angDiff(c.h, Math.atan2(dz, dx)), v = c.vu;
    if (v) {   // volcado: el cable lo pone sobre las ruedas
      if (!gas || W.t < 0.6 || v.l) return;
      const u = canto(v, v.a).u;
      v.a -= Math.sign(v.a) * Math.min(Math.abs(v.a), 0.95 * dt);
      corre(c, 1, u - canto(v, v.a).u);
      motorcillo(dt);
      if (v.a) return;
      dePie(c);
      recoge();
      return;
    }
    if (d < 3.4) W.ya = true;   // ya está junto al enganche: no suelta hasta que el coche se aguanta solo
    if (W.ya ? Math.abs(apoyo(c.x, c.z, c.h).p) < 0.8 || d > 7 : Math.abs(a) > 1.35 || d > 28) {
      recoge();
      M.av = 1.2;
      return;
    }
    if (gas && W.t > 0.6 && W.ya) motorcillo(dt);
    else if (gas && W.t > 0.6) {
      c.h += clamp(a, -0.5 * dt, 0.5 * dt);
      c.vh = c.h;
      motorcillo(dt);
    }
  }
  function motorcillo(dt) {   // suena a tirones
    W.z -= dt;
    if (W.z > 0) return;
    W.z = 0.16;
    sfxBurst(0.12, 420, 380, 0.05);
  }
  function cable(dt) {
    if (!W.on) return;
    const c = W.c;
    if (!puede() || CAR !== c) {
      recoge();
      return;
    }
    W.t += dt;
    if (c.v < -0.3) {
      recoge();
      return;
    }
    const a = morro(c, A), k = smooth(0, 0.6, W.t), l = a.distanceTo(W.p), cae = (1 - clamp(c.gas, 0, 1)) * 0.06 * l * k + 0.01 * l, p = V3(), q = a.clone(), u = V3(), m = new T.Matrix4(), g = new T.Quaternion();
    W.cae = lerp(W.cae || 0, cae, clamp(dt * 6, 0, 1));
    for (let i = 1; i <= NC; i++) {
      const f = i / NC * k;
      p.copy(a).lerp(W.p, f);
      p.y = Math.max(p.y - W.cae * 4 * f * (1 - f), groundH(p.x, p.z) + 0.03);
      u.copy(p).sub(q);
      const n = u.length() || 0.001;
      g.setFromUnitVectors(UP, u.divideScalar(n));
      cab.setMatrixAt(i - 1, m.compose(q.clone().lerp(p, 0.5), g, V3(1, n * 1.04, 1)));
      q.copy(p);
    }
    cab.instanceMatrix.needsUpdate = true;
    gan.position.copy(q);
    gan.rotation.y = -c.h;
    cab.visible = gan.visible = true;
  }
  const tope = (c, vm) => {   // cuesta arriba, más despacio todavía; pero nunca se queda parado
    if (W.on && c.v >= 0) return 0.85;
    const en = redu(c);
    if (M.g === 'corta') vm = Math.min(vm, en ? REDU : 4);
    else if (en) vm = LARGA;
    else return vm;
    const p = clamp(A.set(1, 0, 0).applyQuaternion(c.q).y * (c.v < 0 ? -1 : 1), 0, 1);
    return vm * (1 - (M.g === 'corta' ? 0.35 : 0.62) * p);
  };
  // =====================================================================================
  //  LAS DOS MARCHAS: corta (despacito y con fuerza) y larga (más deprisa, pero vuelca antes)
  // =====================================================================================
  function marcha(g) {
    if (g === M.g) return;
    M.g = g;
    sfxThump(85, 0.3, 0.16);
  }
  const cambia = () => marcha(M.g === 'corta' ? 'larga' : 'corta');
  // =====================================================================================
  //  EL VUELCO: la silueta del coche (de frente o de perfil) rueda por el suelo apoyada en su punto más bajo, cuesta abajo, hasta que se queda quieta.
  //  Va en c.vu, como el de los quads (vuelco.js): a = lo que está girado, l = va suelto, t = tumbado; eje = 1 de lado, 2 de morro o de culo.
  // =====================================================================================
  const LADO = [[0, 0.97], [0.45, 1], [1.35, 0.93], [1.93, 0.72]].flatMap(([y, u]) => [[y, u], [y, -u]]);   // [alto, hacia la derecha]
  const LARGO = [[0, 1.8], [0.9, 2.2], [1.4, 2.1], [1.93, 1.9], [0, -1.8], [0.9, -2.35], [1.25, -2.2], [1.93, -0.6]];   // [alto, hacia atrás]
  const QV = new T.Quaternion(), EX = V3(1, 0, 0), EZ = V3(0, 0, 1);
  function canto(v, a) {   // el punto que toca el suelo con ese giro, y a qué altura queda el peso
    const c = Math.cos(a), s = Math.sin(a);
    let m = 99, n = 0, u = 0;
    (v.eje === 2 ? LARGO : LADO).forEach((p, i) => {
      const y = p[0] * c - p[1] * s;
      if (y < m - 1e-6) {
        m = y;
        n = i;
        u = p[0] * s + p[1] * c;
      }
    });
    return { y: m, u, n, h: 0.85 * c - m };
  }
  const corre = (c, eje, d) => {   // moverlo d metros hacia su derecha, o hacia atrás
    c.x -= (eje === 2 ? Math.cos(c.h) : Math.sin(c.h)) * d;
    c.z += (eje === 2 ? -Math.sin(c.h) : Math.cos(c.h)) * d;
  };
  function tumba(c, eje, P) {
    const s = eje === 1 ? -Math.sign(P.r) : Math.sign(P.p);
    c.vu = { a: 0, w: s * (1.5 + Math.abs(c.v) * 0.25), l: true, t: true, eje, tt: 0, q: 0 };
    Object.assign(c, { v: 0, gas: 0, hb: 0, ap2: null });
    Object.assign(M, { mal: 0, n: 0, ok: 0, t: 0 });
    recoge();
    sfxThump(50, 0.6, 0.35);
    emitePolvo(c, 10);
  }
  function rodando(c, dt) {
    const v = c.vu, P = apoyo(c.x, c.z, c.h), cu = clamp(v.eje === 2 ? P.p : -P.r, -1.2, 1.2), a = v.a, z0 = canto(v, a);   // cu: hacia dónde es cuesta abajo
    v.tt += dt;
    v.w += 9.8 * (cu * z0.h * 0.8 - (canto(v, a + 0.003).h - canto(v, a - 0.003).h) / 0.006) / 2.4 * dt;
    v.w = clamp(v.w * Math.exp(-0.6 * dt), -4, 4);
    v.a += v.w * dt;
    const z1 = canto(v, v.a), x = c.x, z = c.z;
    if (z1.n === z0.n) corre(c, v.eje, z0.u - z1.u);
    else {   // cada canto que golpea se lleva parte del giro
      if (Math.abs(v.w) > 0.8) {
        sfxThump(58, 0.35, 0.22);
        emitePolvo(c, 5);
      }
      v.w *= 0.55;
    }
    v.q = Math.abs(v.w) < 0.4 ? v.q + dt : 0;
    if (v.q > 0.3 && Math.abs(cu) > 0.5 && v.tt < 9) corre(c, v.eje, Math.sign(cu) * 1.6 * dt);   // en lo empinado resbala hasta donde se aguante
    if (carHit(c.x, c.z, c.h) > carHit(x, z, c.h)) Object.assign(c, { x, z });
    if (v.q > 0.3 && Math.abs(cu) <= 0.5 || v.tt > 11) posado(c);
  }
  function posado(c) {
    const v = c.vu;
    let a = Math.atan2(Math.sin(v.a), Math.cos(v.a));
    for (let i = 0; i < 800; i++) {   // hasta la postura de reposo más cercana
      const d = canto(v, a + 0.004).h - canto(v, a - 0.004).h, b = a - Math.sign(d) * 0.004;
      if (canto(v, b).h >= canto(v, a).h) break;
      a = b;
    }
    if (v.eje === 2 && Math.abs(a) > 0.3) {   // panza arriba de morro es lo mismo que panza arriba de lado, mirando al revés
      c.h += Math.PI;
      c.vh = c.h;
      a = Math.PI;
      if (c.qs) c.qs.multiply(QV.setFromAxisAngle(UP, Math.PI));
    }
    Object.assign(v, { a, w: 0, l: false, eje: 1 });
    if (Math.abs(a) < 0.1) {
      dePie(c);
    }
  }
  function dePie(c) {
    c.vu = null;
    c.ap2 = null;
    M.av = 2.5;   // un momento para salir de ahí sin volver a volcar
    sfxThump(70, 0.4, 0.25);
    emitePolvo(c, 8);
  }
  // después de moverse: si ahí no se aguanta, se queda donde estaba
  function conduce(c, x0, z0, h0, dt) {
    if (W.on) tira(c, dt, c.gas > 0);
    const en = redu(c);
    if (en !== M.re) {   // al entrar en las rocas pone la corta, y al salir la larga; luego manda el botón
      M.re = en;
      marcha(en ? 'corta' : 'larga');
    }
    M.av -= dt;
    if (c.vu) {
      Object.assign(c, { x: x0, z: z0, h: h0, vh: h0, v: 0 });
      return;
    }
    if (!en) return;
    if (c.v > REDU * 1.3 && M.g === 'corta') c.v -= 7 * dt;
    const P = apoyo(c.x, c.z, c.h), Q = c.ap2 || P, sube = Math.max(...P.w.map((w, i) => w - Q.w[i]));
    if (sube > 0.3 && Math.abs(c.v) > 0.6) {   // un escalón: no lo para, pero le quita la carrerilla
      c.v *= 0.6;
      sfxThump(62, 0.25, 0.2);
    }
    // se tumba si las ruedas quedan demasiado de lado o de pie; con carrerilla, antes. Tirando del cable aguanta mucho más
    const con = W.on && c.gas > 0, VU = con ? 1.3 : VUELCA - Math.abs(c.v) * 0.03, TX = con ? 9 : TREPAX;
    const mal = Math.abs(P.r) > VU ? 1 : Math.abs(P.p) > TX ? 2 : 0;
    M.av = Math.max(0, M.av);
    M.mal = mal && Math.abs(c.v) > 0.2 && !M.av ? (M.mal || 0) + dt : 0;
    if (M.mal > 0.22) {
      tumba(c, mal, P);
      return;
    }
    // la chapa cruje y las ruedas caen de las piedras
    const cae = Math.max(...Q.w.map((w, i) => w - P.w[i]));
    if (cae > 0.07 && !(M.cr > GAME.t)) {
      M.cr = GAME.t + 0.35;
      sfxThump(70, 0.16, clamp(cae, 0.05, 0.2));
      emitePolvo(c, 3);
    }
    c.ap2 = P;
    if (Math.abs(c.v) > 0.4 && Math.random() < dt * 5) emitePolvo(c, 1);
    pasos(c, dt);
  }
  function emitePolvo(c, n) {
    for (let i = 0; i < n; i++) {
      const [a, b] = RU[Math.random() * 4 | 0], [x, z] = carPt(a, b);
      emit(x, groundH(x, z) + 0.06, z, (Math.random() - 0.5) * 0.7, 0.3 + Math.random() * 0.4, (Math.random() - 0.5) * 0.7, 0.5, 0.6);
    }
  }
  function pasos(c, dt) {
    const [d, s] = ROCAS.lejosDe(c.x, c.z);
    if (M.n || M.ok) M.t += dt;
    if (d > 2.4) return;
    const Pn = ROCAS.PASOS[M.n];
    if (s < 5 && c.v > 0.2 && M.n !== 0) Object.assign(M, { n: 0, ok: 0, t: 0 });
    else if (Pn && s > Pn.s && s < Pn.s + 5) {
      if (!M.n) M.t = 0;
      M.n++;
      M.ok = 1;
      say(`${M.n}. ${Pn.n.toUpperCase()}<small>paso ${M.n} de ${ROCAS.PASOS.length}</small>`, 'info', 2);
      sfxBurst(0.12, 700, 900, 0.1);
      if (M.n > 1) R.score += 50;
    } else if (!Pn && s > ROCAS.META.s) {
      say(`¡TODA LA RUTA!<small>${Math.floor(M.t / 60)}:${String(Math.floor(M.t % 60)).padStart(2, '0')} sin volcar · +400</small>`, 'clean', 4.5);
      sfxBurst(0.5, 700, 1800, 0.18);
      R.score += 400;
      Object.assign(M, { n: 0, ok: 0, t: 0 });
    }
  }
  // la cámara sube lo que haga falta para que ninguna pared tape el coche; si es mucho, además se arrima y mira desde arriba
  const SALE = [0, 0, 0];
  function mira(x, y, z, a, b, c) {
    SALE[0] = a;
    SALE[1] = b;
    SALE[2] = c;
    if (!ROCAS.cerca(x, z)) return SALE;
    const n = 14, D = Math.hypot(a - x, c - z), y1 = y - 1;   // que se vea también la parte de abajo
    let m = (b - y1) / D;   // la pendiente con la que se mira
    for (let i = 2; i <= n; i++) m = Math.max(m, (groundH(lerp(x, a, i / n), lerp(z, c, i / n)) + 0.35 - y1) * n / i / D);
    const k = Math.min(1, Math.max(8, b - y1) / (m * D));
    SALE[0] = lerp(x, a, k);
    SALE[1] = y1 + m * D * k;
    SALE[2] = lerp(z, c, k);
    return SALE;
  }
  // =====================================================================================
  //  LAS CÁMARAS: la de siempre, desde el asiento, junto a la rueda de delante, de lado y desde arriba
  // =====================================================================================
  const VC = ['DETRÁS', 'AL VOLANTE', 'EN LA RUEDA', 'DE LADO', 'DESDE ARRIBA'], V = { m: 0, s: 1, ya: false, d: null }, P1 = V3(), P2 = V3(), QH = new T.Quaternion();
  const bot = document.createElement('button');
  bot.id = 'bCaT';
  bot.hidden = true;
  bot.setAttribute('aria-label', 'Cámara');
  ICO.pon(bot, 'camera');
  $('hud').append(bot);
  const suya = () => R.state === 'walk' && WK.ph === 'drive' && !!CAR.K.roca;
  function otraCam() {
    if (!suya()) return false;
    V.m = (V.m + 1) % VC.length;
    V.ya = false;
    const c = CAR;   // de lado, por el lado en el que ya estabas
    V.s = Math.cos(c.h) * (camera.position.z - c.z) - Math.sin(c.h) * (camera.position.x - c.x) < 0 ? -1 : 1;
    msg('CÁMARA: ' + VC[V.m], 1.2);
    return true;
  }
  bot.addEventListener('click', otraCam);
  function cristales(c) {   // desde dentro, sin el tinte, que lo oscurece todo
    if (V.d === c) return;
    if (V.d) V.d.m.cris.visible = true;
    V.d = c;
    if (c) c.m.cris.visible = false;
  }
  function camara(dt) {   // true si la pone ella
    if (!V.m) return false;
    if (!suya()) {
      cristales(null);
      if (!inCar()) V.m = 0;
      WK.look = null;
      return false;
    }
    const c = CAR, port = camera.aspect < 1, far = port ? 1.45 : 1, dentro = V.m === 1, pega = dentro || V.m === 2;
    cristales(dentro ? c : null);
    const y0 = c.vu && !dentro ? c.ys ?? c.y : c.y;
    // pegada al coche va con él; las otras solo miran hacia dónde apunta. Volcado, la de la rueda también se queda derecha
    QH.copy(pega && !(c.vu && !dentro) ? c.q : QV.setFromAxisAngle(UP, -c.h));
    if (dentro) {
      P1.set(0.1, 1.68, -0.4);
      P2.set(5, 0.9, -0.25);
    } else if (V.m === 2) {
      P1.set(-0.7 * far, 1.3, -1.9 * far);
      P2.set(2.1, 0.45, -0.75);
    } else if (V.m === 3) {
      P1.set(0.6, 1.7, V.s * 6.2 * far);
      P2.set(0.1, 0.9, 0);
    } else {
      P1.set(-4.2 * far, 10.5 * far, 0);
      P2.set(1.2, 0.5, 0);
    }
    for (const p of [P1, P2]) p.applyQuaternion(QH).add(A.set(c.x, y0, c.z));
    if (!dentro) {
      P1.y = Math.max(P1.y, groundH(P1.x, P1.z) + 0.45);
      if (V.m > 2) P1.set(...mira(c.x, y0 + 1.5, c.z, P1.x, P1.y, P1.z));
    }
    const fov = port ? 72 : dentro ? 66 : 58;
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    const q = pega ? V.ya ? 1 : amort(dt, 9) : amort(dt, 6);
    if (!WK.look) WK.look = P2.clone();
    if (CAM.pos.copy(camera.position).distanceTo(P1) > 40) {
      CAM.pos.copy(P1);
      WK.look.copy(P2);
    }
    if (dentro) V.ya = true;   // hacia dentro no viaja: atravesaría el techo
    CAM.pos.lerp(P1, dentro ? 1 : q);
    WK.look.lerp(P2, dentro ? 1 : q);
    if (pega && CAM.pos.distanceTo(P1) < 0.15) V.ya = true;
    camera.position.copy(CAM.pos);
    camera.up.set(0, 1, 0);
    if (dentro) camera.up.applyQuaternion(c.q);   // se inclina con el coche
    camera.lookAt(WK.look);
    camera.up.set(0, 1, 0);
    return true;
  }
  const L = ROCAM.SITIOS.map((h, i) => {
    const c = mkCar({ ...h }, K);
    Object.assign(c, { home: { ...h }, m: TREPAMOD.haz(i ? 'gris' : 'rojo'), y: groundH(h.x, h.z) });
    CARS.push(c);
    return c;
  });
  function tick(t, dt) {
    const no = !suya();
    if (bot.hidden !== no) bot.hidden = no;
    ROCAS.tick(t);
    const b = !!IN.btn.caba && puede();
    if (b && !W.pul) winch();
    W.pul = b;
    cable(dt);
    for (const c of L) if (c.vu) {
      if (c.vu.l) rodando(c, dt);
      if (!(CAR === c && inCar())) posa(c, dt);   // conduciendo ya lo hace jeep.js
    } else if (c.qs) dePie(c), c.qs = null;   // enderezado a mano
    for (const c of L) c.m.g.visible = Math.hypot(c.x - camera.position.x, c.z - camera.position.z) < (IS_MOBILE ? 170 : 320) || CAR === c && inCar();
  }
  const hud = c => (W.on ? ' · WINCH' : c.vu ? ' · VOLCADO' : ' · ' + M.g.toUpperCase());
  return { K, L, M, REDU, W, winch, puede, marcha, cambia, tumba, mira, otraCam, camara, V, pisa, apoyo, posa, tope, conduce, tick, hud };
})();
window.__TRE = TREPA;
{ const C = CAR; for (CAR of TREPA.L) settleCar(-1); CAR = C; }   // ya posados en su sitio
