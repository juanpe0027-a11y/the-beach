'use strict';
// =====================================================================================
//  LAS CARRETILLAS DEL MUELLE, que se conducen: la verde coge contenedores por arriba, los apila y los sube al camión;
//  la roja mete el espolón por el agujero de las bobinas y la azul, con uñas, lleva palés: las dos, al camión de la punta.
//  En el patio de las carpas, la roja 13 apila contenedores y la verde 4 coge bobinas con un gancho en C. Lo que se coge está en carga.js.
//  Cómo son está en carretillas-modelo.js, y quien las aparca, en carretillas-aparca.js. En el sistema del muelle: u, v y h (hacia dónde miran); la herramienta, delante
// =====================================================================================
const CARRES = (() => {
  const { g, Y, TRU, PLAT, mundo } = MUELLE, { ALTO, ALT } = CARGA, KB = 3, P0 = PLAT - Y, S = GRUAS.S, OE = MUELLE.OESTE, r2 = n => Math.round(n * 100) / 100;
  const PA = MUELLE.patio(-200, -45), PB = MUELLE.patio(-156, -37), DE = [[0, 1, 2, 4, 6, 7], [KB, 4, 5], [KB, 4, 5]];   // DE: a qué camiones va cada clase de carga
  const TIPO = [   // t: lo que lleva; d: a cuánto queda la herramienta por delante; R: radio del cuerpo; ej: del centro a cada extremo; vm: a tope; b: batalla; alto: hasta dónde sube
    { nom: 'LA PORTACONTENEDORES', c: 0x24413a, d: 7.2, R: 1.75, ej: 2.6, vm: 7, b: 5.3, alto: 8.6, cont: true, t: 0, u: -16, v: -38 },
    { nom: 'LA CARRETILLA DE BOBINAS', ay: 'Mete el espolón por el agujero y llévala al camión de la punta', c: 0xd8401f, d: 4.6, R: 1.35, ej: 2, vm: 6.5, b: 3.8, alto: 3.6, t: 1, u: -28, v: -38 },
    { nom: 'LA CARRETILLA AZUL', ay: 'Lleva los palés al camión de la punta', c: 0x24459a, d: 3.05, R: 1, ej: 1.4, vm: 5.5, b: 2.8, alto: 3.4, k: 0.72, t: 2, u: -38, v: -38 },
    { nom: 'LA ROJA DEL PATIO', ay: 'Apila contenedores o súbelos al camión', c: 0xc9291f, br: 0x6d7276, num: '13', d: 7.2, R: 1.75, ej: 2.6, vm: 7, b: 5.3, alto: 8.6, cont: true, t: 0, u: PA[0], v: PA[1] },
    { nom: 'LA DEL GANCHO', ay: 'Lleva las bobinas al camión o a la carpa', c: 0x24413a, num: '4', gan: true, d: 7.2, R: 1.75, ej: 2.6, vm: 7, b: 5.3, alto: 5.4, t: 1, u: PB[0], v: PB[1] },
    { nom: 'LA PORTACONTENEDORES AMARILLA', c: 0xd9a21b, num: '7', d: 7.2, R: 1.75, ej: 2.6, vm: 7, b: 5.3, alto: 8.6, cont: true, t: 0, u: OE - 16, v: -40 },   // las del barco del oeste
    { nom: 'LA CARRETILLA VERDE', ay: 'Lleva los palés al camión de las bobinas', c: 0x2f7d55, d: 3.05, R: 1, ej: 1.4, vm: 5.5, b: 2.8, alto: 3.4, k: 0.72, t: 2, u: OE + 34, v: -39 },
  ];

  const L = TIPO.map((q, k) => {
    const m = (q.cont || q.gan ? CARMOD.brazo : CARMOD.pesada)(q), c = { k, q, m, u: q.u, v: q.v, h: Math.PI / 2, y: q.cont ? 4.6 : 0.3, vel: 0, st: 0, tr: null, vy: 0, giro: 0, quien: null, op: null, caja: CARGA.malla(m.G), t: 0 };
    c.b = [-1, 1].map(() => Object.assign([9e4, 9e4, q.R], { cg: true }));
    OBST.push(...c.b);
    g.add(m.G);
    return c;
  });
  // las cosas que se llevan los camiones de la punta y los del patio
  for (const t of TRU.filter(q => !q.gr).flatMap(q => q.T2)) {
    t.cj = CARGA.malla(t.pla);
    t.cj.position.set(-4.5, P0, 0);
  }
  const punta = c => [c.u + c.q.d * Math.cos(c.h), c.v + c.q.d * Math.sin(c.h)], yo = () => L[E.k], E = { on: false, k: 0, cam: 0, sube: 0, n: 0, pts: 0, ce: -1, cand: null };

  // =====================================================================================
  //  SUBIR, BAJAR Y APARCAR
  // =====================================================================================
  const ocupa = k => Object.values(NET.peers).some(P => P.st && P.st.p && P.st.cr && P.st.cr[0] === k);
  function aparca(c) {   // dónde se queda, para todos
    CARGA.S.L = CARGA.S.L.filter(e => !(e.t === 9 && e.id === c.k));
    CARGA.deja(9, c.k, c.u, c.v, c.h);
  }
  CARGA.S.cambia = () => {
    for (const e of CARGA.S.L) if (e.t === 9 && L[e.id] && !(E.on && E.k === e.id)) Object.assign(L[e.id], { u: e.u, v: e.v, h: e.h });
  };
  function entra(k) {
    if (E.on || S.on || !GAME.running || ocupa(k)) return;
    Object.assign(E, { on: true, k, n: 0, pts: 0, sube: 0, cand: null });
    Object.assign(yo(), { vel: 0, st: 0, vy: 0, tr: null });
    Object.assign(WK, { near: false, car: false, item: null, ps: null, ns: null, press: true, pe: true, sp: 0, cr: 0, mix: 1, look: null, t: 0 });
    setPh('carretilla');
    MEMO.quieta(true);
    S.otro = pulsa;
    GRUAS.pantalla(true);
    say(`${TIPO[k].nom}<small>${TIPO[k].ay || 'Coge contenedores, apílalos o súbelos al camión'}</small>`, 'clean', 4);
  }
  const estorba = (c, u, v) => MUELLE.paso(u, v, giroDe(c), ...CARGA.MED[c.tr.t]);
  function deja() {
    if (!E.on) return;
    const c = yo();
    if (c.tr) {
      let [u, v] = punta(c), y = CARGA.apoyo(c.tr.t, u, v, giroDe(c));
      for (let i = 0; i < 40 && estorba(c, u, v); i++) {   // fuera del paso de los camiones
        v -= 1;
        y = CARGA.apoyo(c.tr.t, u, v, giroDe(c));
      }
      CARGA.deja(c.tr.t, c.tr.id, u, v, giroDe(c), y || 0);
      c.tr = null;
    }
    E.on = false;
    c.vel = 0;
    c.y = Math.min(c.y, c.q.cont ? 4.6 : 0.3);
    aparca(c);
    S.otro = null;
    body.visible = true;
    MEMO.quieta(false);
    GRUAS.pantalla(false);
  }
  function sal() {
    const c = yo(), p = mundo(c.u - Math.sin(c.h) * 3.4, c.v + Math.cos(c.h) * 3.4), h = c.h - g.rotation.y, { n, pts } = E;
    deja();
    pinta(0);
    const q = nearestSpot(...p, canWalk, 80) || p;
    Object.assign(R, { x: q[0], z: q[1], y: groundH(...q), h, v: 0 });
    Object.assign(WK, { sp: 0, press: true, pe: true, look: null, cy: h, cp: 0.2, camT: 9 });
    setPh('free');
    if (n) say(`${n} ${n > 1 ? 'CARGAS' : 'CARGA'}<small>${pts} puntos</small>`, 'clean', 2.4);
  }

  // =====================================================================================
  //  COGER Y DEJAR
  // =====================================================================================
  const giroDe = c => c.h + (c.q.t < 2 ? Math.PI / 2 : 0), ladea = (a, b) => Math.abs(Math.sin(a - b));
  function pulsa(k, v) {
    if (k === 'sube' || k === 'baja') E.sube = v ? (k === 'sube' ? 1 : -1) : 0;
    else if (v && k === 'coge') accion();
    else if (v) {
      E.cam = 1 - E.cam;
      WK.look = null;
    }
  }
  function busca(c) {
    E.cand = E.cerca = null;
    if (c.tr) return;
    const [u, v] = punta(c);
    let d = 6;
    for (const e of CARGA.S.L) {
      if (e.t !== c.q.t || CARGA.encima(e)) continue;
      const q = Math.hypot(e.u - u, e.v - v);
      if (q < d) [E.cerca, d] = [e, q];
    }
    const e = E.cerca;
    if (!e) return;
    const s = Math.sin(e.h), k = Math.cos(e.h), a = Math.abs((u - e.u) * k + (v - e.v) * s), b = Math.abs((v - e.v) * k - (u - e.u) * s), y = c.q.cont ? c.y - e.y - ALTO : c.y - e.y;
    if (c.q.cont ? a < 1.8 && b < 1.5 && ladea(giroDe(c), e.h) < 0.35 && y < 0.5 && y > -0.2 : c.q.t === 1 ? a < 0.6 && b < 1 && ladea(giroDe(c), e.h) < 0.35 && Math.abs(y) < 0.4 : d < 0.8 && Math.abs(y) < 0.45) E.cand = e;
  }
  const camion = c => {   // el camión que tiene delante, si está esperando y vacío
    const [u, v] = punta(c);
    return DE[c.q.t].find(k => MUELLE.listo(k) && Math.abs(u - TRU[k].sit[0]) < (c.q.cont ? 2.4 : 4.6) && Math.abs(v - TRU[k].sit[1]) < (c.q.t < 2 && c.k ? 1.6 : 1.15) && (!c.q.cont || ladea(giroDe(c), 0) < 0.35)) ?? -1;
  };
  function suma(n) {
    E.pts += n;
    E.n++;
    R.score = Math.max(0, R.score + n);
  }
  function golpe(f) {
    sfxThump(100, 0.35 * f, 0.16);
    sfxBurst(0.1, 1700, 500, 0.1 * f);
  }
  function accion() {
    const c = yo();
    if (!c.tr) {
      const e = E.cand;
      if (!e) return msg(!E.cerca ? 'ACÉRCATE A UNA CARGA' : c.q.cont ? 'PONTE DE FRENTE Y BAJA HASTA TOCARLO' : c.q.t === 1 ? 'DE FRENTE AL AGUJERO Y ABAJO' : 'BAJA LAS UÑAS Y MÉTELAS DEBAJO', 1.6);
      CARGA.quita(e);
      c.tr = { t: e.t, id: e.id, de: CARPAS.dentro(...mundo(e.u, e.v)) };
      if (c.q.cont) c.y = e.y + ALTO;
      golpe(1);
      return msg(c.q.cont ? 'ENGANCHADO · SUBE Y LLÉVATELO' : c.q.t === 1 ? 'CARGADA · SUBE EL ' + (c.q.gan ? 'GANCHO' : 'ESPOLÓN') : 'CARGADO · SUBE LAS UÑAS', 1.8);
    }
    const [u, v] = punta(c), k = camion(c), pie = c.q.cont ? c.y - ALTO : c.y, h = giroDe(c);
    if (k >= 0) {
      if (pie < P0 - 0.1) return msg('SÚBELO MÁS: NO PASA POR ENCIMA', 1.5);
      if (pie > P0 + 0.8) return msg('BÁJALO SOBRE EL CAMIÓN', 1.5);
      const id = c.q.cont ? c.tr.id + 1 : 1000 + c.tr.t * 10 + c.tr.id, p = c.q.cont ? 120 : 80;
      MUELLE.vete(k, id);
      GRUAS.suceso(1, u, v, id, k);
      suma(p);
      CARGA.repon();
      say(`¡CARGADO!<small>+${p}</small>`, 'clean', 1.8);
    } else {
      const y = CARGA.apoyo(c.tr.t, u, v, h), firme = !agua(u, v, 0) && URB_libre(u, v);
      if (!firme || Number.isNaN(y)) return msg('AQUÍ NO CABE', 1.4);
      if (!y && estorba(c, u, v)) return msg('AHÍ NO: POR AHÍ PASAN LOS CAMIONES', 1.6);
      if (pie > y + 0.7) return msg(y ? 'BÁJALO SOBRE EL OTRO' : 'BÁJALO AL SUELO', 1.4);
      CARGA.deja(c.tr.t, c.tr.id, u, v, h, y);
      if (y) {
        suma(40);
        say(`¡APILADO!<small>+40 · a ${Math.round(y / ALTO) + 1} alturas</small>`, 'clean', 1.8);
      } else if (!c.tr.de && CARPAS.dentro(...mundo(u, v))) {
        suma(60);
        say('¡GUARDADO EN LA CARPA!<small>+60</small>', 'clean', 1.8);
      }
    }
    c.tr = null;
    golpe(0.8);
  }
  const agua = (u, v, r) => u > -382 - r && v > -1.6 - r && v < 649 + r;   // la dársena, de canto a canto
  const URB_libre = (u, v) => {
    const c = groundC(...mundo(u, v));
    return c !== G_.BUILD && c !== G_.SEA && c !== G_.BASIN && c !== G_.ROCK;
  };

  // =====================================================================================
  //  CONDUCIR
  // =====================================================================================
  function topa(c, u, v, h) {
    for (const s of [-1, 0, 1]) {
      const a = u + Math.cos(h) * s * c.q.ej, b = v + Math.sin(h) * s * c.q.ej, r = c.q.R, [x, z] = mundo(a, b);
      if (agua(a, b, r) || b < -70 || b > 900 || a < -750 || a > 92 || !URB_libre(a, b) || CARGA.choca(a, b, r * 0.92)) return true;
      if (OBST.some(o => !o.cg && Math.abs(o[0] - x) < 6 && Math.hypot(o[0] - x, o[1] - z) < o[2] + r)) return true;
      if (L.some(o => o !== c && Math.hypot(o.u - a, o.v - b) < r + o.q.R + 0.6)) return true;
      for (const q of TRU) for (const t of q.T2) if (Math.hypot(t.cc[0] - a, t.cc[1] - b) < r + 1.5 || (t.cn && Math.abs(b - t.cn[1]) < r + 1.2 && Math.abs(a - t.cn[0]) < r + 5.6 && Math.abs(Math.sin(t.pla.rotation.y)) < 0.3)) return true;
    }
    if (c.q.cont && c.y - (c.tr ? ALTO : 0) < 4) {   // ni la cabina de un camión, ni su caja
      const a = u + Math.cos(h) * c.q.d, b = v + Math.sin(h) * c.q.d, k = Math.abs(Math.sin(h)), s = Math.abs(Math.cos(h));
      if (MUELLE.bulto(a, b, 6.1 * k + 1.22 * s, 1.22 * k + 6.1 * s) > c.y - (c.tr ? ALTO : 0) + 0.12) return true;
    }
    if (c.tr && c.tr.t === 0 && c.y - ALTO < 2) {   // con el contenedor bajo, que no atraviese los del suelo
      const a = u + Math.cos(h) * c.q.d, b = v + Math.sin(h) * c.q.d;
      for (const s of [-4.5, 0, 4.5]) if (CARGA.S.L.some(e => e.t === 0 && e.y + ALTO > c.y - ALTO + 0.15 && CARGA.choca(a - Math.sin(h) * s, b + Math.cos(h) * s, 0.7))) return true;
    }
    return false;
  }
  function paso(dt) {
    WK.t += dt;
    const k = IN.kb, fuera = !!(IN.btn.exit || k.Enter), hit = fuera && !WK.pe && WK.t > 0.5, c = yo(), q = c.q;
    WK.pe = fuera;
    if (hit) return sal();
    const x = clamp(IN.L.x + (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), -1, 1);
    const y = clamp(IN.L.y + (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0), -1, 1);
    const vm = q.vm * (c.tr ? 0.72 : 1) * (y < 0 ? 0.6 : 1), fr = y * c.vel < 0 ? 7 : Math.abs(y) < 0.1 ? 3.5 : 2.4;
    c.vel += clamp((Math.abs(y) < 0.1 ? 0 : y * vm) - c.vel, -fr * dt, fr * dt);
    c.st += (x * 0.62 - c.st) * clamp(dt * 4, 0, 1);
    const w = ((c.vel * Math.tan(c.st)) / q.b) * 1.25, h = c.h + w * dt, u = c.u + Math.cos(h) * c.vel * dt, v = c.v + Math.sin(h) * c.vel * dt;
    if (!topa(c, u, v, h)) Object.assign(c, { u, v, h });
    else if (!topa(c, c.u, c.v, c.h)) {
      if (Math.abs(c.vel) > 2) golpe(0.6);
      c.vel *= -0.15;
    } else Object.assign(c, { u, v, h });   // si ya estaba dentro de algo, que pueda salir
    c.giro += (c.vel * dt) / 0.8;
    // la herramienta: no baja más que lo que tiene debajo
    const [a, b] = punta(c), base = c.tr ? CARGA.apoyo(c.tr.t, a, b, giroDe(c)) || 0 : 0, t = camion(c);
    let min = c.tr ? (t >= 0 && c.y - (q.cont ? ALTO : 0) > P0 - 0.3 ? P0 : base) + (q.cont ? ALTO : 0) : q.cont ? techo(a, b, c) : 0;
    if (q.cont) {   // ni baja a través de un camión; y delante de uno que espera, el marco se corre de lado hasta su sitio
      const k = Math.abs(Math.sin(c.h)), s = Math.abs(Math.cos(c.h)), alto = MUELLE.bulto(a, b, 6.1 * k + 1.22 * s, 1.22 * k + 6.1 * s) + (c.tr ? ALTO : 0);
      if (c.y > alto - 0.4) min = Math.max(min, alto);
      const n = c.tr ? DE[0].find(n => MUELLE.listo(n) && Math.abs(a - TRU[n].sit[0]) < 3 && Math.abs(b - TRU[n].sit[1]) < 7) : undefined;
      if (n !== undefined && k > 0.94 && Math.abs(c.vel) < 4) {
        const nu = c.u + clamp(TRU[n].sit[0] - a, -1, 1) * Math.min(1, dt * 1.2);
        if (!topa(c, nu, c.v, c.h)) c.u = nu;
      }
    }
    c.vy += (E.sube * (c.tr ? 1.5 : 2.1) - c.vy) * clamp(dt * 5, 0, 1);
    c.y = clamp(c.y + c.vy * dt, min, Math.max(min, q.alto + (q.cont && c.tr ? 1 : 0)));
    busca(c);
    [R.x, R.z] = mundo(c.u, c.v);
    Object.assign(R, { y: Y, h: c.h - g.rotation.y, v: Math.abs(c.vel), turn: 0, yr: 0, yaw: Math.PI / 2 });
    RIDER.pos.set(R.x, 0, R.z);
    RIDER.vel.set(0, 0, 0);
    RIDER.edge = 0;
    RIDER.state = 'walk';
    WK.sp = 0;
  }
  function techo(a, b, c) {   // hasta dónde puede bajar el marco vacío
    let y = 1.2;
    for (const e of CARGA.S.L) if (e.t === 0 && Math.hypot(e.u - a, e.v - b) < 2.6 && ladea(giroDe(c), e.h) < 0.4) y = Math.max(y, e.y + ALTO);
    return y;
  }

  // =====================================================================================
  //  LA CÁMARA Y EL LETRERO
  // =====================================================================================
  const cu = V3(), cl = V3();
  function camara(dt) {
    const c = yo(), k = c.q.R > 1.5 ? 1 : c.q.k ? 0.76 : 0.88, C = Math.cos(c.h), N = Math.sin(c.h), fov = camera.aspect < 1 ? 74 : 60, [a, b] = punta(c);
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    if (E.cam) {
      cu.set(0.05, c.q.t === 2 ? 1.72 : 1.45, 0);
      c.m.cab.updateWorldMatrix(true, false);
      c.m.cab.localToWorld(cu);
      cl.set(a, Y + Math.max(1, c.y * 0.6), b);
    } else {
      cu.set(c.u - C * 12 * k - N * 4.5 * k, Y + 7.4 * k + c.y * 0.35, c.v - N * 12 * k + C * 4.5 * k);
      cl.set(lerp(c.u, a, 0.8), Y + 1 + c.y * 0.45, lerp(c.v, b, 0.8));
      g.localToWorld(cu);
    }
    g.localToWorld(cl);
    if (!WK.look) {
      CAM.pos.copy(cu);
      WK.look = cl.clone();
    }
    CAM.pos.lerp(cu, E.cam ? 1 : amort(dt, 4.5));
    WK.look.lerp(cl, E.cam ? 1 : amort(dt, 7));
    camera.position.copy(CAM.pos);
    camera.lookAt(WK.look);
  }
  const txt = (e, t) => {
    if (e.textContent !== String(t)) e.textContent = t;
  };
  function marcador() {
    const c = yo(), [a, b, d] = GRUAS.mar.children, t = c.tr ? camion(c) : -1;
    $('spd').innerHTML = `${Math.round(Math.abs(c.vel) * 3.6)}<em>KM/H</em>`;
    puntos();
    marca('', MUELLE.zona(R.x, R.z) || 'PUERTO');
    txt(a, `Cargas ${E.n}`);
    txt(b, `${Math.max(0, c.y - (c.q.cont && c.tr ? ALTO : 0)).toFixed(1).replace('.', ',')} m`);
    txt(d, c.tr ? (t >= 0 ? 'Súbelo al camión' : 'Al camión') : E.cand ? (c.q.cont ? 'Engancha' : 'Coge') : E.cerca ? 'Acércate y baja' : 'Busca una carga');
    txt(GRUAS.bn.coge.lastChild, c.tr ? 'Dejar' : 'Coger');
    GRUAS.bn.coge.classList.toggle('ya', !!E.cand || t >= 0);
  }
  // la flecha: a la carga más cercana o al camión
  const fl = new T.Mesh(new T.ConeGeometry(0.55, 1.3, 4), new T.MeshBasicMaterial({ color: 0xffd23a, depthTest: false, transparent: true, opacity: 0.85 }));
  fl.rotation.x = Math.PI;
  fl.renderOrder = 9;
  g.add(fl);
  function guia(t) {
    fl.visible = false;
    if (!E.on) return;
    const c = yo(), [u, v] = punta(c), cerca = (l, f) => l.reduce((m, e) => (!m || f(e) < f(m) ? e : m), null);
    let p;
    if (c.tr) {
      const k = cerca(DE[c.q.t].map(n => [...TRU[n].sit, P0]), e => Math.hypot(e[0] - u, e[1] - v));
      p = k;
    } else {
      const e = cerca(CARGA.S.L.filter(q => q.t === c.q.t && !CARGA.encima(q)), q => Math.hypot(q.u - u, q.v - v));
      p = e && [e.u, e.v, e.y + ALT[e.t]];
    }
    if (!p || Math.hypot(p[0] - u, p[1] - v) < 1.6) return;
    fl.visible = true;
    fl.position.set(p[0], Y + p[2] + 1.5 + 0.25 * Math.sin(t * 5), p[1]);
  }

  // =====================================================================================
  //  LA SALA Y CADA FOTOGRAMA
  // =====================================================================================
  function net(st) {
    if (E.on) {
      const c = yo();
      st.cr = [c.k, r2(c.u), r2(c.v), r2(c.h), r2(c.y), c.tr ? c.tr.t + 1 : 0, c.tr ? c.tr.id : 0];
      st.hid = 1;
    }
    CARGA.net(st);
    RETIRA.net(st);
  }
  function recibe(dt) {
    for (const c of L) c.quien = null;
    for (const id in NET.peers) {
      const P = NET.peers[id], st = P.st;
      if (!st || !st.p) continue;
      if (st.gs && P.gsS !== P.seen) {
        P.gsS = P.seen;
        CARGA.recibe(st.gs);
      }
      const q = st.cr, c = q && L[q[0]];
      if (!c || (E.on && E.k === c.k)) continue;
      const k = clamp(dt * 7, 0, 1), u0 = c.u, v0 = c.v;
      c.quien = id;
      c.u += (q[1] - c.u) * k;
      c.v += (q[2] - c.v) * k;
      c.h += angDiff(c.h, q[3]) * k;
      c.y += (q[4] - c.y) * k;
      c.giro += ((c.u - u0) * Math.cos(c.h) + (c.v - v0) * Math.sin(c.h)) / 0.8;
      c.tr = q[5] ? { t: q[5] - 1, id: q[6] } : null;
    }
  }
  function pinta() {
    const [cx, cz] = MUELLE.local(camera.position.x, camera.position.z);
    for (const c of L) {
      const mia = E.on && E.k === c.k, { G, rs, cab, alza } = c.m;
      if (!mia && !c.quien) c.tr = null;
      G.position.set(c.u, Y, c.v);
      G.rotation.y = -c.h;
      for (const w of rs) {
        w.o.rotation.z = -c.giro * (0.8 / w.r);
        if (w.gira) w.e.rotation.y = c.st;
      }
      alza(c.y);
      c.caja.viste(c.tr ? c.tr.t : -1, c.tr ? c.tr.id : 0, true);
      c.caja.position.set(c.q.d, c.q.cont ? c.y - ALTO : c.y + 0.02, 0);
      c.caja.rotation.y = c.q.t < 2 ? -Math.PI / 2 : 0;
      c.b.forEach((b, i) => { [b[0], b[1]] = mundo(c.u + Math.cos(c.h) * (i ? 1 : -1) * c.q.ej * 0.6, c.v + Math.sin(c.h) * (i ? 1 : -1) * c.q.ej * 0.6); });
      if ((mia || c.quien) && !c.op && RIDERS.leo && Math.hypot(cx - c.u, cz - c.v) < 120) {
        c.op = GRUMOD.estibador(['leo', 'kai', 'pol2', 'kai', 'leo', 'pol2', 'kai'][c.k]);
        if (c.op) {
          cab.add(c.op.inn);
          c.op.inn.position.set(-0.4, 0.04, 0);
          c.op.inn.scale.setScalar(1 / (c.q.k || 1));
          GRUMOD.postura(c.op, () => poseSeat(0, 0));
        }
      }
      if (c.op) c.op.inn.visible = (mia && !E.cam) || !!c.quien;
    }
    for (const t of TRU.filter(q => !q.gr).flatMap(q => q.T2)) {
      if (t.box && t.box < 1000) t.cj.viste(0, t.box - 1);
      else t.cj.viste(t.box ? Math.floor((t.box - 1000) / 10) : -1, t.box ? t.box % 10 : 0);
    }
  }
  // los camiones esperan si una carretilla se les pone delante
  MUELLE.estorba = (u, v) => L.some(c => (c.quien || (E.on && E.k === c.k)) && Math.hypot(c.u - u, c.v - v) < 6);
  const bot = document.createElement('button');
  bot.id = 'bCar';
  bot.textContent = 'SUBIR A LA CARRETILLA';
  bot.addEventListener('click', () => { if (E.ce >= 0) entra(E.ce); });
  $('hud').append(bot);
  let n = 0;
  function tick(dt, t) {
    if (E.on && (WK.ph !== 'carretilla' || R.state !== 'walk' || !GAME.running)) deja();
    recibe(dt);
    RETIRA.tick(dt, t);
    if (n++ % 10 === 0) {
      const [u, v] = MUELLE.local(R.x, R.z), pie = !E.on && !S.on && GAME.running && R.state === 'walk' && WK.ph === 'free';
      const c = pie && L.filter(q => !ocupa(q.k)).map(q => [q.k, Math.hypot(q.u - u, q.v - v) - q.q.ej]).sort((a, b) => a[1] - b[1])[0];
      E.ce = S.ceCar = c && c[1] < 3.2 ? c[0] : -1;
      bot.style.display = E.ce >= 0 ? 'block' : 'none';
    }
    if (!MUELLE.cerca()) return;
    pinta();
    guia(t);
  }
  return { E, L, tick, net, entra, sal, paso, ponlo: GRUAS.ponlo, camara, marcador, accion, pulsa, punta, camion, topa, ocupa, aparca };
})();
window.__CAR = CARRES;
ACT.carretilla = {   // su ficha (actividades.js)
  paso: CARRES.paso, pon: CARRES.ponlo, camara: CARRES.camara, marcador: CARRES.marcador, mando: 'CONDUCIR', bajar: 'BAJAR', accion: '', musica: 'pie', sinMaterial: true,
};
