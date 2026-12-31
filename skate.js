'use strict';
// =====================================================================================
//  EL SKATE DEL PASEO DEL PANTALÁN: hay uno escondido entre las plantas de una jardinera. No sale en el mapa ni se avisa: hay que encontrarlo.
//  Siempre queda uno para el siguiente, así que lo pueden llevar todos a la vez. Y en las gradas de la entrada patinan tres que van a lo suyo.
//  Cómo rueda, los trucos y la postura están en skate-fisica.js.
//  En la sala, st.sk es la «foto» de la postura (SKF.foto): el sitio y el rumbo ya van con lo de siempre.
// =====================================================================================
const SKATE = (() => {
  const S = { on: false, k: SKF.nuevo(), carga: 0, ped: {}, L: [], n: 0, suelto: null, ce: false, hecho: false }, PI = Math.PI, hud = $('hud'), r2 = n => Math.round(n * 100) / 100;
  const SITIOS = [[65.05, -1.55], [68.95, -1.0], [210.3, -1.5], [215.1, -1.1]].map(q => PASEO.at(...q));   // en los dos pares de jardineras, a cada lado del hueco

  // ---- el escondido: apoyado de lado entre las matas, en la punta de la jardinera
  const ESC = SITIOS.map(() => SKF.tabla(0x2f7f6a, 0xe9c64a)), mia = SKF.tabla(0x2f7f6a, 0xe9c64a);
  ESC.forEach((o, i) => {
    o.position.set(SITIOS[i][0], groundH(...SITIOS[i]) + 0.52, SITIOS[i][1]);
    o.rotation.set(1.15, PASEO.GIRO + 0.5 + i, 0.12);
    scene.add(o);
  });
  mia.visible = false;
  scene.add(mia);

  // =====================================================================================
  //  LOS BOTONES
  // =====================================================================================
  //  Un solo círculo. Primero el ollie: se aprieta y se agacha, se suelta y salta. Y ya en el aire, el truco: se toca el trozo que lo pone.
  //  Si el salto va hacia algo por donde deslizar, los nombres son las maneras de hacerlo. En el suelo los trozos están apagados.
  const eqi = document.createElement('div'), bot = document.createElement('button'), bar = document.createElement('button');
  bar.id = 'skaC';
  bar.setAttribute('aria-label', 'Saltar y trucos');
  eqi.id = 'skaE';
  eqi.innerHTML = '<i></i>';
  bot.id = 'bSka';
  bot.textContent = 'COGER EL SKATE';
  bot.style.display = 'none';
  bar.hidden = eqi.hidden = true;
  hud.append(bar, eqi, bot);
  const aguja = eqi.firstChild, W = RUEDA.monta(bar);
  // desde arriba y como el reloj: [lo que pone, lo que pide a SKF.paso]
  const TRU = [[['KICK', 'FLIP'], { flip: 1 }], [['HEEL', 'FLIP'], { flip: -1 }], [['FRONT', '180'], { gira: PI }], [['MANUAL'], { manual: 1 }],
    [['POP', 'SHOVE-IT'], { sh: PI }], [['NOSE', 'MANUAL'], { manual: -1 }], [['BACK', '180'], { gira: -PI }], [['360', 'FLIP'], { flip: 1, sh: TAU }]];
  const GRI = [['NOSE', 'GRIND', 'NOSEGRIND'], ['CROO', 'KED', 'CROOKED'], ['BOARD', 'SLIDE', 'BOARDSLIDE'], ['TAIL', 'SLIDE', 'TAILSLIDE'], ['5-0', '', '5-0'],
    ['SMITH', '', 'SMITH'], ['BOARD', 'SLIDE', 'BOARDSLIDE'], ['NOSE', 'SLIDE', 'NOSESLIDE']].map(([p, q, k]) => [q ? [p, q] : [p], { gr: k }]);
  const NT = TRU.map(q => q[0]), NG = GRI.map(q => q[0]);
  let ap = false, gri = false, dedo = null, luce = -1, luceT = 0;   // gri: hay algo delante para deslizar
  const fuerza = () => clamp((S.carga || 0) / 0.45, 0.01, 1);
  function ollie() {
    const f = fuerza();
    S.carga = 0;
    if (!S.k.air && !S.k.cae) S.ped.salta = f;
  }
  function truco(i) {   // i: el trozo. Solo en el aire; si toca justo mientras salta, se guarda un instante
    const k = S.k, q = (k.obj ? GRI : TRU)[i][1];
    if (k.pre > 0 || S.ped.salta) { S.cola = i; return true; }
    if (!k.air || k.cae) return false;
    if (q.gr) k.gr = q.gr;
    else if (q.manual) k.quiere = q.manual;
    else if (SKF.puede(k, q.gira)) Object.assign(S.ped, q);
    else return false;
    luce = i;
    luceT = GAME.t;
    return true;
  }
  const libre = () => !S.k.air && !S.k.cae && !(S.k.pre > 0);
  function pulsa(k, v) {   // el teclado (y las pruebas)
    if (!S.on || GAME.paused) return;
    if (k !== 'salta') { if (v) truco(k); } else if (!v) { if (S.carga) ollie(); } else if (libre()) S.carga = 0.001;
  }
  const donde = e => {
    const b = bar.getBoundingClientRect(), x = (e.clientX - b.left - b.width / 2) / b.width * 2, y = -(e.clientY - b.top - b.height / 2) / b.height * 2;
    return Math.hypot(x, y) < 0.34 ? -1 : RUEDA.trozo(x, y);
  };
  bar.addEventListener('pointerdown', e => {
    e.preventDefault();
    e.stopPropagation();
    if (!S.on || GAME.paused) return;
    try { bar.setPointerCapture(e.pointerId); } catch (r) { /* un dedo de mentira, en las pruebas */ }
    dedo = { id: e.pointerId, i: donde(e), ya: false };
    if (libre()) S.carga = 0.001; else if (dedo.i >= 0) dedo.ya = truco(dedo.i);
  });
  bar.addEventListener('pointermove', e => {   // también vale poner el dedo en el centro y arrastrarlo
    if (!dedo || e.pointerId !== dedo.id) return;
    dedo.i = donde(e);
    if (!S.carga && !dedo.ya && dedo.i >= 0 && S.on && !GAME.paused) dedo.ya = truco(dedo.i);
  });
  bar.addEventListener('pointerup', e => {
    if (!dedo || e.pointerId !== dedo.id) return;
    dedo = null;
    if (S.on && !GAME.paused && S.carga) ollie();
  });
  bar.addEventListener('pointercancel', () => { dedo = null; S.carga = 0; });
  bar.addEventListener('contextmenu', e => e.preventDefault());
  const TEC = { Space: 'salta', KeyJ: 0, KeyH: 1, KeyK: 2, ShiftLeft: 3, KeyU: 4, KeyN: 5, KeyI: 6, KeyL: 7 };
  for (const [n, v] of [['keydown', true], ['keyup', false]]) addEventListener(n, e => { if (S.on && e.code in TEC && !e.repeat && !e.target.closest?.('input')) pulsa(TEC[e.code], v); });

  // =====================================================================================
  //  COGERLO Y DEJARLO
  // =====================================================================================
  const cerca = () => SITIOS.some(q => Math.hypot(R.x - q[0], R.z - q[1]) < 3.4) ? 1 : S.suelto && Math.hypot(R.x - S.suelto.x, R.z - S.suelto.z) < 1.9 ? 2 : 0;
  function coge() {
    if (S.on || !GAME.running || WK.ph !== 'free' || R.state !== 'walk') return;
    const primera = cerca() !== 2, q = nearestSpot(R.x, R.z, (x, z) => SKF.dura(x, z) && canWalk(x, z), 12) || [R.x, R.z];
    S.k = SKF.nuevo({ x: q[0], z: q[1], y: groundH(...q), h: R.h });
    Object.assign(S, { on: true, carga: 0, cola: null, ped: {}, suelto: null, tot: 0 });
    Object.assign(WK, { near: false, car: false, item: null, ps: null, ns: null, press: true, pe: true, sp: 0, cr: 0, mix: 1, look: null, t: 0 });
    setPh('skate');
    hud.classList.add('fut');
    bot.style.display = 'none';
    S.ce = false;
    bar.hidden = false;
    riderRoot.add(mia);
    mia.visible = true;
    if (primera) say('¡UN SKATE!<small>aprieta y suelta el círculo para saltar · en el aire, toca el truco</small>', 'clean', 3);
  }
  function deja() {
    if (!S.on) return;
    S.on = false;
    hud.classList.remove('fut');
    bar.hidden = eqi.hidden = true;
    dedo = null;
    if (HUMAN) SKFIG.zapatillas(HUMAN, false);
    scene.add(mia);
    mia.visible = false;
    body.position.set(0, 0, 0);
  }
  function sal() {
    const k = S.k, p = [k.x - Math.sin(k.h) * 0.6, k.z + Math.cos(k.h) * 0.6], q = canWalk(...p) ? p : nearestSpot(k.x, k.z, canWalk, 20) || p;
    deja();
    S.suelto = { x: k.x, z: k.z };
    mia.visible = true;
    mia.position.set(k.x, groundH(k.x, k.z) + 0.06, k.z);
    mia.rotation.set(0, -k.h, 0);
    Object.assign(R, { x: q[0], z: q[1], y: groundH(...q), h: k.h, v: 0 });
    Object.assign(WK, { sp: 0, press: true, pe: true, look: null, cy: k.h, cp: 0.2, camT: 9 });
    setPh('free');
  }

  // =====================================================================================
  //  EN MARCHA
  // =====================================================================================
  const fuerte = d => clamp(1 - d / 28, 0, 1);
  let rasca = 0;
  function suena(k, dt, d) {   // golpes cortos: al saltar, al pisar, en las juntas del suelo y al rascar el raíl
    const g = fuerte(d);
    if (!g || !SFX.ctx || GAME.paused) return;
    if (k.ev === 'salta') sfxBurst(0.05, 1900, 700, 0.16 * g);
    else if (k.ev === 'pisa') {
      sfxBurst(0.06, 1500, 380, 0.2 * g);
      sfxThump(150, 0.16 * g, 0.07);
    } else if (k.ev === 'cae') {
      sfxThump(90, 0.4 * g, 0.18);
      sfxBurst(0.18, 1200, 250, 0.16 * g);
    } else if (k.ev === 'rail') sfxBurst(0.09, 3200, 1500, 0.18 * g);
    if (k.rail && (rasca -= dt) < 0) {
      rasca = 0.07;
      sfxBurst(0.09, 2300 + 900 * Math.random(), 1600, 0.05 * g);
    }
    if (k.air || k.rail || k.cae > 0 || k.v < 0.8) return;
    k.ju = (k.ju || 0) + k.v * dt;
    if (k.ju > (PASEO.grada(k.x, k.z) ? 0.35 : 1.1)) {
      k.ju = 0;
      sfxBurst(0.025, 1300, 800, (PASEO.grada(k.x, k.z) ? 0.12 : 0.035) * g);
    }
  }
  function paso(dt) {
    WK.t += dt;
    const b = IN.kb, fuera = !!(IN.btn.exit || b.Enter), hit = fuera && !WK.pe && WK.t > 0.5, k = S.k, z = q => Math.abs(q) < 0.12 ? 0 : clamp(q, -1, 1);
    WK.pe = fuera;
    if (hit) return sal();
    if (S.carga) S.carga += dt;
    if (S.cola !== null && k.air && k.ta > 0.06) {
      truco(S.cola);
      S.cola = null;
    } else if (!k.air && !(k.pre > 0) && !S.ped.salta) S.cola = null;
    const c = { ix: z(IN.L.x + (b.KeyD || b.ArrowRight ? 1 : 0) - (b.KeyA || b.ArrowLeft ? 1 : 0)), iy: z(IN.L.y + (b.KeyW || b.ArrowUp ? 1 : 0) - (b.KeyS || b.ArrowDown ? 1 : 0)), carga: S.carga > 0, ...S.ped };
    S.ped = {};
    SKF.paso(k, c, Math.min(dt, 0.05));
    suena(k, dt, 0);
    if (k.hecho) {
      R.score += k.hecho.p;
      S.tot += k.hecho.p;
      if (k.hecho.p >= 80) say(`${k.hecho.com.slice(-4).join(' + ')}<small>+${k.hecho.p}</small>`, 'clean', 1.7);
    }
    if (k.arena && k.v < 1 && GAME.t - (S.av || -9) > 6) {
      S.av = GAME.t;
      msg('EN LA ARENA NO RUEDA', 1.6);
    }
    if (k.pel === k.t && GAME.t - (S.av || -9) > 6) {
      S.av = GAME.t;
      msg('LAS ESCALERAS, DE UN SALTO O POR LA RAMPA', 2);
    }
    Object.assign(R, { x: k.x, y: k.y, z: k.z, h: k.h, v: k.v, turn: 0, yr: 0 });
    RIDER.pos.set(R.x, 0, R.z);
    RIDER.vel.set(0, 0, 0);
    RIDER.edge = 0;
    RIDER.state = 'walk';
    WK.sp = 0;
  }
  let ult = 0;
  function pon(t) {
    const dt = clamp(t - ult, 0, 0.05), q = SKF.foto(S.k), q2 = SKF.foto2(S.k);
    ult = t;
    riderRoot.position.set(R.x, R.y, R.z);
    riderRoot.rotation.set(0, -R.h, 0);
    inner.position.y = -0.9;
    trick.rotation.set(0, 0, 0);
    bodyLie(body, 0);
    R.yaw = body.rotation.y = SKF.mira(q)[0];
    SKF.ponTabla(mia, q, q2);
    riderRoot.updateMatrixWorld(true);
    if (HUMAN) SKF.pose(q, HUMAN, t, q2);
    placeGear(dt);
    if (HUMAN) {
      SKFIG.zapatillas(HUMAN, true);
      poseHuman(HUMAN, J);
      SKFIG.mira(HUMAN, SKF.cabeza(q), SKF.baja(q, q2));
    }
  }
  const cu = V3(), cl = V3();
  function camara(dt) {
    const k = S.k, port = camera.aspect < 1, fov = port ? 74 : 62, d = (port ? 5 : 4.1) + 0.12 * k.v;
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    S.az = (S.az || 0) + IN.R.x * 2 * dt;
    if (Math.abs(IN.R.x) < 0.05) S.az *= Math.exp(-1.1 * dt);
    if (!WK.look) S.ch = k.h;
    S.ch += angDiff(S.ch, k.h) * amort(dt, k.air ? 2 : 4);
    S.cy = !WK.look ? k.y : lerp(S.cy, k.y, amort(dt, 6));
    const a = S.ch + S.az;
    cu.set(k.x - Math.cos(a) * d, 0, k.z - Math.sin(a) * d);
    cu.y = Math.max(S.cy + 1.75, groundH(cu.x, cu.z) + 0.7);
    cl.set(k.x + Math.cos(a) * 1.2, S.cy + 0.95, k.z + Math.sin(a) * 1.2);
    if (!WK.look) {
      CAM.pos.copy(cu);
      WK.look = cl.clone();
    }
    CAM.pos.lerp(cu, amort(dt, 10));
    WK.look.lerp(cl, amort(dt, 14));
    camera.position.copy(CAM.pos);
    camera.lookAt(WK.look);
  }
  function marcador() {
    const k = S.k, n = k.com.length, e = k.man || k.rail && k.rail.r.T >= 6;
    $('spd').innerHTML = n ? `${Math.round(k.pts / 10) * 10}<em>× ${(1 + 0.5 * (n - 1)).toString().replace('.', ',')}</em>` : `${(k.v * 3.6).toFixed(0)}<em>KM/H</em>`;
    puntos();
    marca(n ? k.com[n - 1] : '');
    if (eqi.hidden === !!e) eqi.hidden = !e;
    if (S.n % 6 === 0) gri = libre() && !k.rail && k.v > 0.8 && !!SKF.apunta(k);
    const g = k.air ? !!k.obj : gri && !k.rail, i = GAME.t - luceT < 0.5 ? luce : -1;
    if (ap !== !k.air) bar.classList.toggle('ap', ap = !k.air);
    RUEDA.pinta(W, { N: g ? NG : NT, m: g ? 2 : k.rail ? 1 : 0, i, queda: S.carga ? S.carga / 0.45 : 0,
      centro: k.air ? g ? 'ELIGE|GRIND' : 'ELIGE|TRUCO' : dedo ? 'SUELTA|OLLIE' : k.rail ? 'SALIR|OLLIE' : g ? 'GRINDAR|OLLIE' : 'APRIETA|OLLIE' });
    if (e) aguja.style.transform = `translateX(${(clamp(k.eq, -1, 1) * 62).toFixed(1)}px)`;
  }

  // =====================================================================================
  //  LOS TRES DE LAS GRADAS: bajan saltando los escalones o por el pasamanos, dan la vuelta en la plaza y suben por la rampa
  // =====================================================================================
  const QUIEN = [
    { v: -2.7, top: [0.55, 0.13, 0.05], bot: [0.04, 0.05, 0.09], face: 'pol2', src: 'kai', hair: [0.05, 0.03, 0.018], sz: [1, 1], c: 0xe0a92e, u: 44, i: 0 },
    { v: 1.5, top: [0.82, 0.82, 0.78], bot: [0.2, 0.17, 0.12], face: 'nico', src: 'leo', gorra: 0x23303f, sz: [0.98, 0.99], c: 0x7a4fc0, u: 20, i: 1 },
    { v: -0.45, top: [0.03, 0.12, 0.09], bot: [0.02, 0.02, 0.025], face: 'pol4', src: 'kai', gorra: 0x8c2a22, tz: [0.8, 0.7, 0.62], sz: [1.03, 1.02], c: 0x2f8fc4, u: 2, i: 2 }];
  const GR = PASEO.GRADAS, TR = ['flip', 'salta', '180', 'flip', '360', 'salta'];
  function vuelta(f) {   // el recorrido: [u, v, velocidad, truco]. Los trucos, justo antes de cada tramo de escalones
    const L = [[46.5, 3.6, 4], [48, f.v, 4]], P = [...GR].reverse(), carril = f.v < -4 ? -2.7 : f.v;
    P.forEach((g, j) => {
      const r = PASEO.PASAM.find(p => p.g === g), q = r && Math.random() < 0.62;
      if (q) L.push([g + 5.6, r.v, 5], [g + 3.5, r.v, 5.2, 'rail']);
      else L.push([g + 4.6, carril, 5], [g + 2.5, carril, 5.4, TR[(Math.random() * 6 + j) | 0] || 'salta']);
      L.push([g - 2.2, q ? r.v : carril, 4.8]);
    });
    L.push([1, f.v, 4.2], [-6, -4 - 2 * f.i, 3.4], [-9, 1 + f.i, 3], [-3, 4.6, 3.6], [8, 4.4, 4.2], [24, 4.4, 4.2], [40, 4.4, 4]);
    return L;
  }
  function manda(f, dt) {   // hacia el punto que toca
    const k = f.k, p = f.L[f.n], [x, z] = PASEO.at(p[0], p[1]), d = Math.hypot(x - k.x, z - k.z), a = angDiff(k.h, Math.atan2(z - k.z, x - k.x)), c = { ix: 0, iy: 0 };
    f.ata = d < (f.dm ?? 9e9) - 0.05 ? (f.dm = d, 0) : f.ata + dt;
    if (d < 0.75 || d < 2.2 && Math.abs(a) > 1.5) {
      f.dm = 9e9;
      if (++f.n >= f.L.length) Object.assign(f, { L: vuelta(f), n: 0 });
      if (p[3] === 'rail') c.salta = 0.25;
      else if (p[3] === 'flip') Object.assign(c, { flip: 1, salta: 0.7 });
      else if (p[3] === 'salta') c.salta = 0.3;
      else if (p[3]) Object.assign(c, { gira: +p[3] * PI / 180, salta: 1 });
      return c;
    }
    c.carga = !!p[3] && d < 3 && !k.air && !k.rail;   // se agacha llegando al salto
    if (f.ata > 5) {   // se ha quedado atascado: a empezar por arriba
      Object.assign(f, { L: vuelta(f), n: 0, ata: 0, dm: 9e9 });
      const [X, Z] = PASEO.at(44, 4.4);
      f.k = SKF.nuevo({ x: X, z: Z, y: groundH(X, Z), id: f.i * 3 });
      return c;
    }
    c.ix = clamp(a * (k.air ? 0 : 2.6), -1, 1);
    c.iy = Math.abs(a) > 1.1 ? k.v > 2 ? -0.5 : 0.3 : k.v < p[2] ? 1 : k.v > p[2] + 1.2 ? -0.5 : 0;
    if (Math.hypot(R.x - k.x - Math.cos(k.h) * 1.6, R.z - k.z - Math.sin(k.h) * 1.6) < 1.1 && !k.air && !k.rail) c.ix = 1;   // te esquiva
    return c;
  }
  function anda(f, dt, t) {   // psPose lo llama en vez de la postura de andar
    const k = f.k, q = SKF.foto(k), q2 = SKF.foto2(k);
    Object.assign(f, { x: k.x, z: k.z, a: k.h });
    f.inn.position.set(k.x, k.y, k.z);
    f.inn.rotation.set(0, -k.h, 0);
    f.body.rotation.y = SKF.mira(q)[0];
    SKF.ponTabla(f.tb, q, q2);
    f.inn.updateMatrixWorld(true);
    SKF.pose(q, f.h, t + f.i, q2);
    SKFIG.zapatillas(f.h, true, [0x23262b, 0x7a2f2a, 0x2d4a6b][f.i]);
    poseHuman(f.h, J);
    SKFIG.mira(f.h, SKF.cabeza(q), SKF.baja(q, q2));
  }
  function nace() {
    const w = QUIEN[S.L.length], f = psBuild({ k: 'bot', ...w, ride: anda });
    if (!f) return;
    const [x, z] = PASEO.at(44 - 3 * w.i, 4.4);
    f.k = SKF.nuevo({ x, z, y: groundH(x, z), h: 0, id: w.i * 3 });
    Object.assign(f, { L: vuelta(f), n: 0, ata: 0, esp: w.i * 5 });
    f.tb = SKF.tabla(w.c);
    f.inn.add(f.tb);
    if (IS_MOBILE) f.inn.traverse(o => { o.castShadow = false; });
    S.L.push(f);
  }
  function losTres(dt, t) {
    const [cx, cz] = PASEO.at(20, 0), d = Math.hypot(camera.position.x - cx, camera.position.z - cz), on = d < 170;
    if (on && S.L.length < (IS_MOBILE || FLOJO ? 2 : 3) && S.n % 20 === 0 && (RIDERS.kai || RIDERS.leo)) nace();
    for (const f of S.L) {
      f.inn.visible = on;
      if (!on || dt <= 0) continue;
      if ((f.esp -= dt) < 0) {
        const c = manda(f, dt);
        SKF.paso(f.k, c, Math.min(dt, 0.05));
        if (f.k.hecho && f.k.hecho.p > 300 && Math.random() < 0.3) f.esp = 1.5 + 2 * Math.random();
      } else SKF.paso(f.k, { ix: 0, iy: -1 }, Math.min(dt, 0.05));
      const e = Math.hypot(camera.position.x - f.k.x, camera.position.z - f.k.z);
      suena(f.k, dt, e);
      psPose(f, dt, t);
    }
  }

  // =====================================================================================
  //  LA SALA Y CADA FOTOGRAMA
  // =====================================================================================
  const net = () => S.on ? SKF.foto(S.k).map(r2) : null, net2 = () => S.on ? SKF.foto2(S.k).slice(0, 3).map(r2) : null, net3 = () => r2(S.k.fa);
  function posa(V, st, t) {   // otro jugador en skate: la tabla va colgada de su cuerpo
    const q = V.skq ||= [...st.sk], dt = clamp(t - (V.skt || t), 0, 0.1), D = st.sk;   // los datos llegan a saltos: se va de uno a otro, y el empuje sigue solo
    V.skt = t;
    for (let i = 0; i < D.length; i++) if (i !== 1 && i !== 9) q[i] = Math.abs(D[i] - q[i]) > 2.5 ? D[i] : lerp(q[i], D[i], amort(dt, 14));
    q[9] = D[9];
    q[1] = D[1] < 0 ? -1 : q[1] < 0 || Math.abs(D[1] - q[1]) > 0.3 ? D[1] : q[1] + dt * 0.9;
    if (!V.ska) V.inn.add(V.ska = SKF.tabla(0x2f7f6a, 0xe9c64a));
    V.ska.visible = true;
    const E = st.sj || [0, 0, 0], q2 = V.skb ||= [0, 0, 0, 0], f = clamp(st.sn || 0, 0, 6);
    q2[3] = Math.abs(f - q2[3]) > 2.5 ? f : lerp(q2[3], f, amort(dt, 14));   // al pasar de 6 a 0 es la misma postura
    for (let i = 0; i < 3; i++) q2[i] = Math.abs(E[i] - q2[i]) > 2.5 ? E[i] : lerp(q2[i], E[i], amort(dt, 14));
    SKF.ponTabla(V.ska, q, q2);
    SKF.pose(q, V.h, t, q2);
    SKFIG.zapatillas(V.h, true, 0x4a4d52);
    V.skm = SKF.cabeza(q);
  }
  function tick(dt, t) {
    if (S.on && (WK.ph !== 'skate' || R.state !== 'walk' || !GAME.running)) deja();
    S.n++;
    if (S.n % 10 === 0) {
      const c = !S.on && GAME.running && R.state === 'walk' && WK.ph === 'free' && !!cerca();
      if (c !== S.ce) bot.style.display = (S.ce = c) ? 'block' : 'none';
      if (S.suelto && Math.hypot(R.x - S.suelto.x, R.z - S.suelto.z) > 150) {   // si te vas lejos, vuelve a su escondite
        S.suelto = null;
        mia.visible = false;
      }
      ESC.forEach((o, i) => { o.visible = Math.hypot(camera.position.x - SITIOS[i][0], camera.position.z - SITIOS[i][1]) < 60; });
      for (const id in NET.peers) {
        const P = NET.peers[id];
        if (P.vis && P.vis.ska && !(P.st && P.st.sk)) { P.vis.ska.visible = false; SKFIG.zapatillas(P.vis.h, false); }
      }
    }
    losTres(dt, t);
  }
  bot.addEventListener('click', coge);
  return { S, SITIOS, tick, net, net2, net3, posa, coge, sal, paso, pon, camara, marcador, pulsa };
})();
window.__SKA = SKATE;
ACT.skate = {   // su ficha (actividades.js)
  paso: SKATE.paso, pon: SKATE.pon, camara: SKATE.camara, marcador: SKATE.marcador, mando: 'EMPUJAR', bajar: 'DEJAR EL SKATE', accion: '', musica: 'pie', sinMaterial: true,
};
