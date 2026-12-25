'use strict';
// =====================================================================================
//  MANEJAR LAS GRÚAS DEL MUELLE: subes a una de las tres, giras, alargas el brazo, bajas el enganche hasta un contenedor del barco,
//  lo coges y lo dejas en el camión. A los veinte, el barco se va y entra otro. Cada uno lleva una grúa y todos descargan el mismo barco.
//  El muelle, los barcos y los camiones están en muelle.js; cómo son las grúas, en gruas-modelo.js.
//  Medidas en el sistema del muelle (u, v) y alturas desde el suelo del muelle. a: hacia dónde apunta el brazo; r: a qué distancia; y: el enganche
// =====================================================================================
const GRUAS = (() => {
  const { g, Y, HAT, V0, PLAT, CX, TRU, nave, mundo, relevo } = MUELLE, GV = -12, ALTO = 2.6, META = 20, AGUA = -Y, r2 = n => Math.round(n * 100) / 100, r3 = n => Math.round(n * 1000) / 1000;
  const NOM = ['LA GRÚA 400', 'LA GRÚA 300', 'LA GRÚA 420'], CU = TRU.slice(0, 3).map(q => q.cu), REP = [[0.35, 20, 9], [2.8, 22, 9], [2.7, 20, 9]];
  const G = [GRUMOD.cables(400), GRUMOD.brazo(), GRUMOD.cables(420)].map((m, k) => {
    m.G.position.set(CU[k], Y, GV);
    g.add(m.G);
    for (const x of [-7, -3.5, 0, 3.5, 7]) MUELLE.choca(CU[k] + x, GV, 2.4);
    for (const x of [-6.5, 6.5]) for (const z of [-5.3, 5.3]) MUELLE.choca(CU[k] + x, GV + z, 1.3);
    const [a, r, y] = REP[k];
    return { m, k, a, r, y, su: 0, sv: 0, vu: 0, vv: 0, va: 0, vr: 0, vy: 0, box: 0, op: null, q: null };
  });
  const S = { on: false, k: 0, cam: 0, sube: 0, n: 0, pts: 0, ron: 0, visto: false, ev: [0, 0, 0, 0, 0, 0], otro: null, ceCar: -1, cand: null, guia: null, ok: 0, ce: -1, quita: [0, 0, 0], car: () => (window.__CAR ? CARRES.L : []) };
  const yo = () => G[S.k];

  // =====================================================================================
  //  LOS CONTENEDORES: ochenta, en ocho bodegas de cinco filas y dos alturas. quita: los que ya no están, en tres números
  // =====================================================================================
  const { color, chapa } = CARGA, N = 80, cg = new T.BoxGeometry(12.19, 2.56, 2.44), Q = new T.Object3D(), cc = new T.Color();
  const donde = i => [-45.85 + 13.1 * Math.floor(i / 10), V0 + ((Math.floor(i / 2) % 5) - 2) * 2.62, HAT - Y + (i % 2) * ALTO];   // u, v y el suelo de la caja
  const falta = i => (S.quita[Math.floor(i / 27)] >> (i % 27)) & 1, cuenta = () => S.quita.reduce((a, m) => {
    for (; m; m &= m - 1) a++;
    return a;
  }, 0);
  const carga = new T.InstancedMesh(cg, chapa, N);
  carga.castShadow = carga.receiveShadow = true;
  carga.frustumCulled = false;
  nave.add(carga);
  function pinta() {
    for (let i = 0; i < N; i++) {
      const [u, v, y] = donde(i);
      Q.position.set(u, y + Y + ALTO / 2, v - V0);
      Q.scale.setScalar(falta(i) ? 0 : 1);
      Q.updateMatrix();
      carga.setMatrixAt(i, Q.matrix);
      carga.setColorAt(i, cc.set(color(i)));
    }
    carga.instanceMatrix.needsUpdate = carga.instanceColor.needsUpdate = true;
  }
  pinta();
  function malla(padre) {   // los que cuelgan, los de los camiones y los del suelo, sueltos
    const o = new T.Mesh(cg, new T.MeshStandardMaterial().copy(chapa));
    o.castShadow = o.receiveShadow = true;
    o.visible = false;
    padre.add(o);
    return o;
  }
  const pon = (o, id) => {   // su número más uno, o nada
    o.visible = id > 0;
    if (id > 0) o.material.color.set(color(id - 1));
  };
  for (const q of G) q.caja = malla(q.m.G);
  for (const q of TRU.slice(0, 3)) for (const t of q.T2) {
    t.cj = malla(t.pla);
    t.cj.position.set(-4.5, PLAT - Y + ALTO / 2, 0);
  }
  const SU = [0, 1, 2].map(() => ({ o: malla(g), t: 0, u: 0, v: 0, y: 0 }));   // los que se hunden
  function alAgua_(id, u, v) {
    const s = SU.find(q => q.t <= 0) || SU[0];
    Object.assign(s, { t: 9, u, v, y: AGUA - 0.6 });
    pon(s.o, id);
  }
  const quieto = () => relevo.t > relevo.T;   // el barco, atracado
  function ronda(n) {   // despachado: se va y entra otro cargado
    MUELLE.cambia();
    S.ron = n;
    S.quita = [0, 0, 0];
    pinta();
  }

  // =====================================================================================
  //  QUÉ HAY DEBAJO: la altura de lo más alto bajo una caja puesta en (u, v)
  // =====================================================================================
  const enBarco = (u, v) => quieto() && v > 0.4 && v < 24 && Math.abs(u) < 80;
  function piso(u, v, kg = S.k) {
    let h = v > 0.6 ? AGUA : 0;
    if ([0, 1.22].some(w => [-6, 0, 6].some(a => enBarco(u + a, v + w))) && v > -0.9) {   // con lo que ocupa la caja, no solo su centro
      h = u < -57 ? 17 : HAT - Y - 0.4;
      for (let i = 0; i < N; i++) {
        if (falta(i)) continue;
        const [a, b, y] = donde(i);
        if (Math.abs(a - u) < 11.9 && Math.abs(b - v) < 2.3) h = Math.max(h, y + ALTO);
      }
    }
    h = Math.max(h, MUELLE.bulto(u, v));
    CU.forEach((c, k) => {   // el chasis y las patas de las grúas; y la torre de las otras
      const a = Math.abs(u - c), b = Math.abs(v - GV);
      if (a < 14 && b < 3.8) h = Math.max(h, k !== kg && a < 9 ? 30 : 4.7);
      else if (a < 14.2 && b < 8) h = Math.max(h, 1.7);
    });
    for (const c of S.car()) if (Math.abs(c.u - u) < 8.4 && Math.abs(c.v - v) < 3.6) h = Math.max(h, c.q.R > 1.5 ? 5 : 3);   // las carretillas
    if (v < -20 && [-6, 0, 6].some(a => [-1.2, 1.2].some(w => groundC(...mundo(u + a, v + w)) === G_.BUILD))) h = Math.max(h, 14);
    for (const e of CARGA.S.L) {
      if (e.t > 8 || v > 2) continue;
      const k = Math.abs(Math.sin(e.h)) > 0.5, [a, b] = CARGA.MED[e.t];
      if (Math.abs(e.u - u) < 5.8 + (k ? b : a) && Math.abs(e.v - v) < 1.1 + (k ? a : b)) h = Math.max(h, e.y + CARGA.ALT[e.t]);
    }
    return h;
  }
  const carg = q => [CU[q.k] + q.r * Math.cos(q.a) + q.su, GV + q.r * Math.sin(q.a) + q.sv];

  // =====================================================================================
  //  SUBIR Y BAJAR
  // =====================================================================================
  const ocupa = k => Object.values(NET.peers).find(P => P.st && P.st.p && P.st.gr && P.st.gr[0] === k), alAgua = () => Math.atan2(Math.cos(g.rotation.y), Math.sin(g.rotation.y));
  function entra(k) {
    if (S.on || !GAME.running || ocupa(k)) return;
    Object.assign(S, { k, on: true, n: 0, pts: 0, sube: 0 });
    Object.assign(yo(), { va: 0, vr: 0, vy: 0, box: 0 });
    Object.assign(WK, { near: false, car: false, item: null, ps: null, ns: null, press: true, pe: true, sp: 0, cr: 0, mix: 1, look: null, t: 0 });
    setPh('grua');
    MEMO.quieta(true);
    say(`${NOM[k]}<small>${IS_MOBILE ? 'El círculo gira y alarga el brazo' : 'A D gira · W S alarga · R F sube y baja · E engancha · C cámara'}</small>`, 'clean', 4);
    pantalla(true);
  }
  function deja() {
    if (!S.on) return;
    S.on = false;
    S.sube = 0;
    yo().box = 0;
    body.visible = true;
    MEMO.quieta(false);
    pantalla(false);
  }
  function sal() {
    const p = mundo(CU[S.k] - 4, -21), q = nearestSpot(...p, canWalk, 80) || p, h = alAgua(), { n, pts } = S;
    deja();
    Object.assign(R, { x: q[0], z: q[1], y: groundH(...q), h, v: 0 });
    Object.assign(WK, { sp: 0, press: true, pe: true, look: null, cy: h, cp: 0.2, camT: 9 });
    setPh('free');
    if (n) say(`${n} ${n > 1 ? 'CONTENEDORES' : 'CONTENEDOR'}<small>${pts} puntos</small>`, 'clean', 2.4);
  }
  function cerca() {   // la grúa que tienes al lado
    let b = -1, d = 15;
    CU.forEach((u, k) => {
      const [x, z] = mundo(u, GV), e = Math.hypot(R.x - x, R.z - z);
      if (e < d) [b, d] = [k, e];
    });
    return b;
  }
  function llega() {
    if (S.on) deja();
    const p = mundo(-6, -22);
    landAt(...(nearestSpot(...p, canWalk, 80) || p));
    WK.cy = R.h = alAgua();
  }

  // =====================================================================================
  //  LOS BOTONES
  // =====================================================================================
  const hud = $('hud'), bar = document.createElement('div'), mar = document.createElement('div'), bn = {};
  bar.id = 'gruB';
  mar.id = 'gruM';
  bar.hidden = mar.hidden = true;
  for (const [k, ic, tx] of [['coge', 'hand-grab', 'Enganchar'], ['sube', 'arrow-up', 'Subir'], ['baja', 'arrow-down', 'Bajar'], ['cam', 'camera', 'Cámara']]) {
    const b = bn[k] = document.createElement('button');
    b.className = k;
    b.innerHTML = `${ICO.svg(ic)}<span>${tx}</span>`;
    bar.append(b);
  }
  mar.innerHTML = '<b></b><i></i><u></u>';
  hud.append(bar, mar);
  function pulsa(k, v) {
    if (S.otro && !GAME.paused) return S.otro(k, v);   // las carretillas usan los mismos botones
    if (!S.on || GAME.paused) return;
    if (k === 'sube' || k === 'baja') S.sube = v ? (k === 'sube' ? 1 : -1) : 0;
    else if (v && k === 'coge') accion();
    else if (v) {
      S.cam = (S.cam + 1) % 3;
      WK.look = null;
      msg(['DESDE LA CABINA', 'DESDE FUERA', 'DESDE ARRIBA'][S.cam], 1.2);
    }
  }
  for (const k in bn) {
    const b = bn[k], off = () => {
      if (!b.classList.contains('on')) return;
      b.classList.remove('on');
      pulsa(k, false);
    };
    b.addEventListener('pointerdown', e => {
      e.preventDefault();
      b.classList.add('on');
      pulsa(k, true);
    });
    for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, off);
    b.addEventListener('contextmenu', e => e.preventDefault());
  }
  const TEC = { KeyR: 'sube', KeyF: 'baja', KeyE: 'coge', Space: 'coge', KeyC: 'cam' };
  addEventListener('keydown', e => { if ((S.on || S.otro) && !e.repeat && TEC[e.code] && !e.target.closest?.('input')) pulsa(TEC[e.code], true); });
  addEventListener('keyup', e => { if ((S.on || S.otro) && TEC[e.code]) pulsa(TEC[e.code], false); });
  function pantalla(v) {
    bar.hidden = mar.hidden = !v;
    hud.classList.toggle('gru', v);
    for (const b of Object.values(bn)) b.classList.remove('on');
  }

  // =====================================================================================
  //  ENGANCHAR Y SOLTAR
  // =====================================================================================
  function golpe(f) {
    sfxThump(90, 0.4 * f, 0.18);
    sfxBurst(0.12, 1900, 500, 0.12 * f);
  }
  const suceso = (tipo, u, v, id, k = S.k) => { S.ev = [S.ev[0] + 1, tipo, r2(u), r2(v), id, k]; };
  function suma(n) {
    S.pts += n;
    R.score = Math.max(0, R.score + n);
  }
  function engancha(q, i) {
    if (i.e) {   // uno del muelle
      q.box = i.e.id + 1;
      CARGA.quita(i.e);
    } else {
      S.quita[Math.floor(i.i / 27)] |= 1 << (i.i % 27);
      q.box = i.i + 1;
      pinta();
    }
    S.cand = S.guia = null;
    golpe(1);
    msg('¡ENGANCHADO! LLÉVALO AL CAMIÓN', 1.8);
  }
  function suelta(q, u, v) {   // dónde cae. Si ahí no se puede, lo dice y no lo suelta
    const pie = q.y - ALTO, du = u - CU[S.k] - CX, dv = v + 4, id = q.box;
    if (Math.abs(du) < 6 && Math.abs(dv) < 2.3 && MUELLE.listo(S.k) && pie < PLAT - Y + 1) {   // si está apoyado en el camión, vale: se coloca solo
      const p = 100 + Math.round(50 * (1 - Math.min(1, Math.hypot(du, dv * 1.6) / 1.7)));
      MUELLE.vete(S.k, id);
      suceso(1, u, v, id);
      suma(p);
      S.n++;
      say(`¡CARGADO!<small>+${p}${p > 140 ? ' · clavado' : ''}</small>`, 'clean', 1.8);
      return true;
    }
    if (v > 0.6 && !enBarco(u, v)) {
      if (q.y > 6) return msg('MUY ALTO PARA SOLTARLO', 1.4);
      suceso(3, u, v, id);
      alAgua_(id, u, v);
      suma(-100);
      say('¡AL AGUA!<small>−100 · el capataz está contentísimo</small>', 'info', 2.6);
      sfxBurst(1.1, 900, 250, 0.3);
      return true;
    }
    const y = CARGA.apoyo(0, u, v, 0);
    if (v < -1.4 && pie < y + 0.6 && Math.abs(piso(u, v) - y) < 0.1) {
      CARGA.deja(0, id - 1, u, v, 0, y);
      suma(40);
      S.n++;
      say('EN EL MUELLE<small>+40 · en el camión son 100 o más</small>', 'clean', 2);
      return true;
    }
    return msg(v > 0.6 ? 'AQUÍ NO: AL CAMIÓN O AL MUELLE' : MUELLE.listo(S.k) ? pie < 5 && du > 0.4 && du < 9 && Math.abs(dv) < 2.5 ? 'ESTÁ SOBRE LA CABINA: UN POCO ATRÁS' : 'BÁJALO SOBRE EL CAMIÓN' : 'ESPERA AL SIGUIENTE CAMIÓN', 1.6);
  }
  function accion() {
    const q = yo();
    if (!q.box) {
      if (S.cand) engancha(q, S.cand);
      else msg(!quieto() ? 'ESTÁ ENTRANDO EL BARCO' : S.guia ? 'BAJA HASTA TOCARLO' : 'PONTE ENCIMA DE UN CONTENEDOR', 1.6);
      return;
    }
    if (suelta(q, ...carg(q)) !== true) return;
    q.box = 0;
    golpe(0.8);
    if (cuenta() >= META) {
      suma(500);
      say('¡BARCO DESPACHADO!<small>+500 · se va y entra otro</small>', 'clean', 4);
      ronda(S.ron + 1);
    }
  }

  // =====================================================================================
  //  MOVERLA
  // =====================================================================================
  function mueve(q, x, y, s, dt) {
    const m = q.m, lleno = q.box ? 0.8 : 1, ac = clamp(dt * 1.9, 0, 1), tx0 = q.r * Math.cos(q.a), tz0 = q.r * Math.sin(q.a);
    q.va += (x * 0.24 * lleno - q.va) * ac;
    q.vr += (y * 6 * lleno - q.vr) * ac;
    const a0 = q.a, r0 = q.r, y0 = q.y, alt = q.box ? ALTO : 0;
    q.a = clamp(q.a + q.va * dt, -1.2, 4.4);
    q.r = clamp(q.r + q.vr * dt, m.r0, m.r1);
    let [u, v] = carg(q);
    if (!m.puede(q.r, q.y) || piso(u, v, q.k) > q.y - alt + 0.12) {   // no llega, o daría contra algo
      if (Math.abs(q.vr) + Math.abs(q.va) * 20 > 2.5 && m.puede(q.r, q.y) && GAME.t - (S.toc || 0) > 0.6 && S.on) {
        S.toc = GAME.t;
        golpe(0.5);
      }
      Object.assign(q, { a: a0, r: r0, va: q.va * -0.15, vr: q.vr * -0.15, vu: 0, vv: 0 });
      [u, v] = carg(q);
    }
    const suelo = piso(u, v, q.k) + alt, h = q.y - suelo, vy = s * (q.box ? 6.5 : 9);
    q.vy += ((s < 0 ? Math.max(vy, -1.2 - Math.max(0, h) * 1.6) : vy) - q.vy) * clamp(dt * 3, 0, 1);
    q.y = q.y < suelo - 0.02 ? Math.min(suelo, q.y + 9 * dt) : clamp(q.y + q.vy * dt, suelo, Math.max(suelo, m.tope(q.r)));   // si llega un camión por debajo, la sube
    if (q.y <= suelo + 0.001 && q.vy < 0) {
      if (q.vy < -2 && q === yo() && S.on) golpe(0.4);
      q.vy = 0;
    }
    if (!m.puede(q.r, q.y)) {
      q.y = y0;
      q.vy = 0;
    }
    if (m.cuelga && dt > 0) balancea(q, tx0, tz0, u, v, suelo, alt, dt);
  }
  // la punta tira de la carga y el peso la devuelve a su sitio. Apoyada, se para
  function balancea(q, tx0, tz0, u, v, suelo, alt, dt) {
    const L = q.m.largo(q.r, q.y), vx = (q.r * Math.cos(q.a) - tx0) / dt, vz = (q.r * Math.sin(q.a) - tz0) / dt, k = 9.8 / L, f = q.y <= suelo + 0.05 ? 6 : 0.42;
    q.vu += (-k * q.su - f * q.vu) * dt - (vx - (q.ux ?? vx)) * 0.55;
    q.vv += (-k * q.sv - f * q.vv) * dt - (vz - (q.uz ?? vz)) * 0.55;
    q.ux = vx;
    q.uz = vz;
    const nu = clamp(q.su + q.vu * dt, -3, 3), nv = clamp(q.sv + q.vv * dt, -3, 3);
    if (piso(u - q.su + nu, v - q.sv + nv, q.k) > q.y - alt + 0.12) q.vu = q.vv = 0;
    else [q.su, q.sv] = [nu, nv];
  }
  function busca(q) {   // el contenedor que tiene debajo, del barco o del muelle, y si ya lo puede coger. y: lo alto de la caja
    S.cand = S.guia = null;
    if (q.box) return;
    const [u, v] = carg(q);
    let d = 1e9;
    const mira = (a, b, y, i, e) => {
      const k = Math.hypot(a - u, (b - v) * 2);
      if (k < d) [S.guia, d] = [{ u: a, v: b, y: y + ALTO, i, e }, k];
    };
    if (quieto()) for (let i = 0; i < N; i++) if (!falta(i) && (i % 2 || falta(i + 1))) mira(...donde(i), i);
    for (const e of CARGA.S.L) if (e.t === 0 && Math.abs(Math.sin(e.h)) < 0.12 && Math.hypot(e.u - CU[q.k], e.v - GV) < q.m.r1 && !CARGA.encima(e) && v < 1) mira(e.u, e.v, e.y, -1, e);
    const p = S.guia;
    if (p && Math.abs(p.u - u) < 1.3 && Math.abs(p.v - v) < 0.8 && Math.abs(q.y - p.y) < 0.5) S.cand = p;
  }
  function ayuda(q, x, y, dt) {   // al soltar el mando casi encima, se centra sola
    if (q.box ? !MUELLE.listo(q.k) : !S.guia) return;
    const [u, v] = q.box ? [CU[q.k] + CX, -4] : [S.guia.u, S.guia.v], [a, b] = carg(q), k = q.box ? 6 : 1.6, kv = q.box ? 3.2 : 1.2;
    S.ok = Math.abs(a - u) < (q.box ? 6 : 1.1) && Math.abs(b - v) < (q.box ? 2.3 : 0.7) ? 1 : 0;
    if (Math.hypot(x, y) > 0.15 || Math.abs(a - u) > k || Math.abs(b - v) > kv) return;
    const U = u - CU[q.k], V = v - GV, f = clamp(dt * 1.5, 0, 1), a0 = q.a, r0 = q.r;
    q.a += angDiff(q.a, Math.atan2(V, U)) * f;
    q.r += (Math.hypot(U, V) - q.r) * f;
    q.su *= 1 - f;
    q.sv *= 1 - f;
    if (piso(...carg(q)) > q.y - (q.box ? ALTO : 0) + 0.12) [q.a, q.r] = [a0, r0];
  }
  function paso(dt) {
    WK.t += dt;
    const k = IN.kb, fuera = !!(IN.btn.exit || k.Enter), hit = fuera && !WK.pe && WK.t > 0.5, q = yo();
    WK.pe = fuera;
    if (hit) return sal();
    const x = clamp(IN.L.x + (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), -1, 1);
    const y = clamp(IN.L.y + (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0), -1, 1);
    S.ok = 0;
    mueve(q, x, y, S.sube, dt);
    busca(q);
    ayuda(q, x, y, dt);
    [R.x, R.z] = mundo(CU[S.k], GV);   // para el mapa y los demás, estás al pie de la grúa
    Object.assign(R, { y: Y, v: 0, turn: 0, yr: 0, yaw: Math.PI / 2 });
    RIDER.pos.set(R.x, 0, R.z);
    RIDER.vel.set(0, 0, 0);
    RIDER.edge = 0;
    RIDER.state = 'walk';
    WK.sp = 0;
  }
  function ponlo(t) {
    const dt = clamp(t - wkLast, 0, 0.05);
    wkLast = t;
    riderRoot.position.set(R.x, R.y, R.z);
    riderRoot.rotation.set(0, -R.h, 0);
    inner.position.y = -0.9;
    trick.rotation.set(0, 0, 0);
    body.rotation.y = Math.PI / 2;
    bodyLie(body, 0);
    riderRoot.updateMatrixWorld(true);
    placeGear(dt);
    body.visible = false;   // va dentro, vestido de estibador
  }

  // =====================================================================================
  //  LA CÁMARA: desde la cabina, desde fuera o mirando hacia abajo desde la punta
  // =====================================================================================
  const cu = V3(), cl = V3();
  function camara(dt) {
    const q = yo(), fov = camera.aspect < 1 ? 74 : 60, c = Math.cos(q.a), s = Math.sin(q.a), U = CU[S.k], [lu, lv] = carg(q), y = q.y + Y;
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    if (S.cam === 0) {
      cu.set(1.3, 1.5, 1.7);   // asomado por fuera, que el brazo no tape
      q.m.cab.updateWorldMatrix(true, false);
      q.m.cab.localToWorld(cu);
      cl.set(lu, y - 1.5, lv);
    } else if (S.cam === 1) {
      cu.set(U - c * 15 - s * 20, Y + 27, GV - s * 15 + c * 20);
      cl.set(lerp(U, lu, 0.75), lerp(12, y, 0.7), lerp(GV, lv, 0.75));
    } else {
      cu.set(lu - c * 6, Math.max(y + 15, Y + 20), lv - s * 6);
      cl.set(lu, y - 3, lv);
    }
    if (S.cam) g.localToWorld(cu);
    g.localToWorld(cl);
    if (!WK.look) {
      CAM.pos.copy(cu);
      WK.look = cl.clone();
    }
    CAM.pos.lerp(cu, S.cam ? amort(dt, 4) : 1);
    WK.look.lerp(cl, amort(dt, 6));
    camera.position.copy(CAM.pos);
    camera.lookAt(WK.look);
  }
  const txt = (e, t) => {
    if (e.textContent !== String(t)) e.textContent = t;
  };
  function marcador() {
    const q = yo(), [a, b, c] = mar.children, [u, v] = carg(q);
    $('spd').innerHTML = `${S.n}<em>${S.n === 1 ? 'CONTENEDOR' : 'CONTENEDORES'}</em>`;
    puntos();
    marca('', 'MUELLE DE CARGA');
    txt(a, `Barco ${cuenta()}/${META}`);
    txt(b, `${Math.max(0, q.y - (q.box ? ALTO : 0) - piso(u, v)).toFixed(1).replace('.', ',')} m`);
    txt(c, q.box ? (S.ok ? q.y - ALTO < PLAT - Y + 1 ? '¡Suéltalo!' : 'Bájalo y suelta' : 'Al camión') : !quieto() ? 'Entra otro barco' : S.cand ? 'Engancha' : S.ok ? 'Baja' : 'Busca un contenedor');
    txt(bn.coge.lastChild, q.box ? 'Soltar' : 'Enganchar');
    bn.coge.classList.toggle('ya', !!S.cand || (!!q.box && S.ok > 0));
  }
  // el recuadro de debajo, que se pone verde cuando está bien puesta, y la flecha al sitio al que ir
  const mg = new T.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.9, depthWrite: false }), cuadro = new T.Group();
  const fl = new T.Mesh(new T.ConeGeometry(0.9, 2, 4), new T.MeshBasicMaterial({ color: 0xffd23a, depthTest: false, transparent: true, opacity: 0.85 }));
  for (const [w, d, x, z] of [[12.4, 0.2, 0, 1.22], [12.4, 0.2, 0, -1.22], [0.2, 2.6, 6.1, 0], [0.2, 2.6, -6.1, 0]]) {
    const o = new T.Mesh(new T.PlaneGeometry(w, d), mg);
    o.rotation.x = -Math.PI / 2;
    o.position.set(x, 0, z);
    cuadro.add(o);
  }
  fl.rotation.x = Math.PI;
  fl.renderOrder = 9;
  g.add(cuadro, fl);
  function guias(t) {
    cuadro.visible = S.on;
    fl.visible = false;
    if (!S.on) return;
    const q = yo(), [u, v] = carg(q);
    cuadro.position.set(u, piso(u, v) + Y + 0.09, v);
    mg.color.set(S.ok || S.cand ? 0x4be36a : 0xffd23a);
    let p = null;
    if (q.box) p = [CU[S.k] + CX, -4, PLAT - Y];
    else if (S.guia) p = [S.guia.u, S.guia.v, S.guia.y];
    if (!p || Math.hypot(p[0] - u, p[1] - v) < 3.5) return;
    fl.visible = true;
    fl.position.set(p[0], p[2] + Y + 2.6 + 0.4 * Math.sin(t * 5), p[1]);
  }

  // =====================================================================================
  //  QUIÉN VA DENTRO DE CADA GRÚA, y el oficio: las que no lleva nadie las manejan ellos, poco a poco (la gente de abajo: estibadores.js)
  // =====================================================================================
  const PAUSA = 75;   // un contenedor cada tantos segundos. Va con la hora, y así en todos los móviles cogen el mismo
  function oficio(q, dt, t) {
    const o = q.of ||= { fase: 'para', n: -1 }, T0 = Date.now() / 1000 + q.k * 27, n = Math.floor(T0 / PAUSA);
    const ir = (u, v, y, listo) => {   // sube, va y baja
      const U = u - CU[q.k], V = v - GV, da = angDiff(q.a, Math.atan2(V, U)), dr = Math.hypot(U, V) - q.r, enc = Math.abs(da) < 0.03 && Math.abs(dr) < 0.6, pie = q.y - (q.box ? ALTO : 0), alto = pie < 14 && !enc;
      mueve(q, alto || enc ? clamp(da * 3, -0.3, 0.3) * (enc ? 1 : 0) : clamp(da * 6, -0.7, 0.7), alto ? 0 : clamp(dr * 0.6, enc ? -0.2 : -0.7, enc ? 0.2 : 0.7), alto ? 0.8 : enc && Math.abs(q.su) + Math.abs(q.sv) < 0.9 && listo ? -0.7 : 0, dt);
      return enc && Math.abs(pie - y) < 0.12;
    };
    if (o.fase === 'para') {
      if (q.y < q.m.tope(q.r) * 0.55) q.y += 2 * dt;
      q.su *= 1 - clamp(dt * 0.6, 0, 1);
      q.sv *= 1 - clamp(dt * 0.6, 0, 1);
      if (n === o.n || !quieto() || !MUELLE.listo(q.k) || T0 % PAUSA > 20) return;
      o.n = n;
      o.i = -1;
      for (let i = N - 1; i >= 0; i--) if (!falta(i) && (i % 2 || falta(i + 1)) && Math.abs(donde(i)[0] - CU[q.k]) < 14) {
        o.i = i;
        break;
      }
      if (o.i >= 0) Object.assign(o, { fase: 'coge', t });
    } else if (o.fase === 'coge') {
      const [u, v, y] = donde(o.i);
      if (falta(o.i) || !quieto() || t - o.t > 60) o.fase = 'para';   // se lo han llevado antes
      else if (ir(u, v, y + ALTO, true)) {
        S.quita[Math.floor(o.i / 27)] |= 1 << (o.i % 27);
        q.box = o.i + 1;
        pinta();
        Object.assign(o, { fase: 'deja', t });
      }
    } else if (ir(CU[q.k] + CX, -4, PLAT - Y, !!MUELLE.listo(q.k)) && MUELLE.listo(q.k)) {
      MUELLE.vete(q.k, q.box);
      q.box = 0;
      o.fase = 'para';
      if (cuenta() >= META) ronda(S.ron + 1);
    }
  }
  function gente(t, d) {
    const cer = d < 230 && RIDERS.leo;
    for (const q of G) {
      const mia = S.on && S.k === q.k, den = mia || q.q || d < 230;
      if (den && !q.op && cer) {
        q.op = GRUMOD.estibador(['kai', 'leo', 'pol2'][q.k]);
        if (q.op) {
          q.m.cab.add(q.op.inn);
          q.op.inn.position.set(-0.4, 0.04, 0);
          GRUMOD.postura(q.op, () => poseSeat(0, 0));
        }
      }
      if (q.op) q.op.inn.visible = !!den && !(mia && S.cam === 0);
    }
  }

  // =====================================================================================
  //  LA SALA: cada uno manda su grúa y lo que falta del barco; se juntan las faltas de todos
  // =====================================================================================
  function net(st) {
    if (S.on) {
      const q = yo();
      st.gr = [S.k, r3(q.a), r2(q.r), r2(q.y), r2(q.su), r2(q.sv), q.box];
      st.hid = 1;
    }
    if (S.ev[0]) st.gv = S.ev;
    if (S.ron || cuenta()) st.gb = [S.ron, ...S.quita];
  }
  function junta([n, ...m]) {
    if (n > S.ron) {
      if (S.visto && MUELLE.cerca()) ronda(n);
      S.ron = n;
      S.quita = [0, 0, 0];
      pinta();
    }
    if (n === S.ron && m.some((v, i) => (v | S.quita[i]) !== S.quita[i])) {
      S.quita = S.quita.map((v, i) => v | m[i]);
      pinta();
    }
    S.visto = true;
  }
  function recibe(dt) {
    for (const q of G) q.q = null;
    for (const id in NET.peers) {
      const P = NET.peers[id], st = P.st;
      if (!st || !st.p) continue;
      if (st.gb && P.gbS !== P.seen) {
        P.gbS = P.seen;
        junta(st.gb);
      }
      if (st.gv && P.gvN !== st.gv[0]) {   // algo que ha soltado
        const [n, tipo, u, v, i, k] = st.gv;
        if (P.gvN != null && tipo === 1) MUELLE.vete(k, i);
        else if (P.gvN != null) alAgua_(i, u, v);
        P.gvN = n;
      } else P.gvN ??= 0;
      const q = st.gr && G[st.gr[0]];
      if (!q || (S.on && S.k === q.k)) continue;
      const [, a, r, y, su, sv, box] = st.gr, k = clamp(dt * 7, 0, 1);
      q.q = id;
      q.a += angDiff(q.a, a) * k;
      for (const [n, w] of [['r', r], ['y', y], ['su', su], ['sv', sv]]) q[n] += (w - q[n]) * k;
      q.box = box;
    }
    if (GAME.t > 6) S.visto = true;
  }

  // =====================================================================================
  //  CADA FOTOGRAMA
  // =====================================================================================
  const bot = document.createElement('button');
  bot.id = 'bGru';
  bot.textContent = 'SUBIR A LA GRÚA';
  bot.addEventListener('click', () => { if (S.ce >= 0) entra(S.ce); });
  hud.append(bot);
  let c = 0;
  function tick(dt, t) {
    if (S.on && (WK.ph !== 'grua' || R.state !== 'walk' || !GAME.running)) deja();
    recibe(dt);
    if (c++ % 10 === 0) {
      S.ce = !S.on && GAME.running && R.state === 'walk' && WK.ph === 'free' ? cerca() : -1;
      bot.style.display = S.ce >= 0 && S.ceCar < 0 && !ocupa(S.ce) ? 'block' : 'none';
    }
    if (!MUELLE.cerca()) return;
    for (const q of G) {
      if (!q.q && !(S.on && S.k === q.k)) {   // sin nadie: sube el enganche y se queda quieta
        if (q.of && q.of.fase === 'deja' && !q.box) q.of.fase = 'para';
        if (q.box && !(q.of && q.of.fase === 'deja')) q.of = { fase: 'deja', n: -1 };   // la ha dejado alguien a medias: acaban ellos
        oficio(q, dt, t);
      }
      q.m.pon(q.a, q.r, q.y, q.su, q.sv);
      pon(q.caja, q.box);
      q.caja.position.set(q.r * Math.cos(q.a) + q.su, q.y - ALTO / 2, q.r * Math.sin(q.a) + q.sv);
    }
    for (const q of TRU.slice(0, 3)) for (const o of q.T2) pon(o.cj, o.box || 0);
    for (const s of SU) if (s.t > 0) {
      s.t -= dt;
      s.y -= dt * 0.32;
      s.o.position.set(s.u, s.y + Y + ALTO / 2, s.v);
      s.o.rotation.z = 0.12 * Math.sin(s.t * 1.3);
      if (s.t <= 0) s.o.visible = false;
    }
    gente(t, Math.hypot(camera.position.x - 1787, camera.position.z - 265));
    guias(t);
  }
  return { S, G, tick, net, entra, sal, llega, accion, pulsa, paso, ponlo, camara, marcador, cuenta, falta, donde, carg, piso, ocupa, CU, ronda, suceso, pantalla, bn, mar };
})();
window.__GRU = GRUAS;
PLACES.push(['Grúas del puerto', ...MUELLE.mundo(-6, -22), GRUAS.llega], ['Puerto pesquero', 1935, 26], ['Astillero', ...ASTILLERO.mundo(140, -52)], ['Carpas del puerto', ...MUELLE.mundo(...MUELLE.patio(-180, -33))]);
bigEl.querySelector('.bmP').insertAdjacentHTML('beforeend', [4, 3, 2, 1].map(i => `<button data-i="${PLACES.length - i}">${PLACES[PLACES.length - i][0]}</button>`).join(''));
ACT.grua = {   // su ficha (actividades.js)
  paso: GRUAS.paso, pon: GRUAS.ponlo, camara: GRUAS.camara, marcador: GRUAS.marcador, mando: 'MOVER', bajar: 'BAJAR', accion: '', musica: 'pie', sinMaterial: true,
};
