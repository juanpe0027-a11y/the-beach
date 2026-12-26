'use strict';
// =====================================================================================
//  EL COCHE ELÉCTRICO del parking de Canet: enchufado a su cargador. Al subirte suena su melodía y la batería dura 30 segundos; cuando se
//  acaba, se para solo, te bajas y un ayudante (recoge.js) viene andando, lo devuelve a su plaza marcha atrás y lo enchufa.
//  Su forma, en electrico-modelo.js. c.bat = segundos que le quedan · c.gast = se ha quedado sin batería y nadie puede cogerlo hasta que vuelva
// =====================================================================================
const ELEC = (() => {
  const CARGA = 30, H0 = Math.PI - 0.35, casa = { x: -1317.2, z: 134.9, h: H0 }, co = Math.cos(H0), si = Math.sin(H0), en = (o, a, b) => [o.x + co * a - si * b, o.z + si * a + co * b];
  casa.mr = en(casa, 6, 0);   // hasta ahí llega de frente; el resto, marcha atrás
  const c = mkCar({ ...casa }, ELEMOD.K);
  Object.assign(c, { m: ELEMOD.haz(), casa, bat: CARGA, gast: false });
  CARS.push(c);
  const idx = CARS.length - 1, q = { c, i: idx, casa, sol: 0 };
  RCG.L.push(q);
  { const C = CAR; CAR = c; settleCar(-1); CAR = C; }

  // ---- los cargadores y sus dos plazas, pintadas de verde
  const g = new T.Group(), POSTES = [0, 1].map(i => {
    const o = { x: casa.x, z: casa.z + i * 2.9 }, [x, z] = en(o, -3.05, -0.55), p = ELEMOD.poste(), y = groundH(x, z);
    p.g.position.set(x, y, z);
    p.g.rotation.y = -H0;
    g.add(p.g);
    OBST.push([x, z, 0.36]);
    const s = new T.Mesh(new T.PlaneGeometry(5, 2.62), new T.MeshStandardMaterial({ roughness: 0.9, transparent: true, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -14, map: canvasTex(640, 336, (k, w, h) => {
      k.fillStyle = 'rgba(38,150,98,.86)';
      k.fillRect(0, 0, w, h);
      k.strokeStyle = '#f2f5f3';
      k.lineWidth = 12;
      k.strokeRect(6, 6, w - 12, h - 12);
      k.fillStyle = '#f2f5f3';
      k.save();
      k.translate(w * 0.8, h / 2);
      k.rotate(-Math.PI / 2);
      k.textAlign = 'center';
      k.font = '900 46px Arial';
      k.fillText('COCHE', 0, -8);
      k.fillText('ELÉCTRICO', 0, 44);
      k.restore();
    }) }));
    s.rotation.set(-Math.PI / 2, 0, 0);
    const n = new T.Group();
    n.add(s);
    n.rotation.y = -H0;
    n.position.set(o.x, groundH(o.x, o.z) + 0.05, o.z);
    s.receiveShadow = true;
    g.add(n);
    return p;
  });
  scene.add(g);
  // el cable, del cargador a la aleta de atrás
  const cable = (() => {
    const A = POSTES[0].g.position, a = V3(A.x, A.y + 0.98, A.z).add(V3(co * 0.05 - si * 0.33, 0, si * 0.05 + co * 0.33)), [x, z] = en(casa, ELEMOD.tapa[0], ELEMOD.tapa[2] - 0.05), b = V3(x, groundH(x, z) + ELEMOD.tapa[1], z);
    const [mx, mz] = en(casa, -2.5, -1.35), m = V3(mx, groundH(mx, mz) + 0.1, mz), r = new T.TubeGeometry(new T.CatmullRomCurve3([a, a.clone().lerp(m, 0.45).setY(m.y + 0.3), m, b.clone().lerp(m, 0.35).setY(m.y + 0.42), b]), 40, 0.018, 7);
    const o = new T.Mesh(r, MAT(0x15181b, 0.6, 0)), e = new T.Mesh(new T.CylinderGeometry(0.035, 0.045, 0.16, 12), MAT(0x1b8f63, 0.5, 0));
    e.position.copy(b);
    e.rotation.set(Math.PI / 2, 0, 0);
    o.castShadow = true;
    const k = new T.Group();
    k.add(o, e);
    scene.add(k);
    return k;
  })();

  // =====================================================================================
  //  LA MELODÍA: al subirte, un carrillón que va hacia arriba; luego, música de ascensor. Inventada, con cinco notas (do re mi sol la)
  // =====================================================================================
  const NOTA = 60 / 122 / 2, MEL = [76, 0, 79, 81, 0, 79, 76, 0, 74, 0, 76, 79, 0, 76, 74, 72, 74, 0, 69, 74, 0, 76, 79, 0, 76, 0, 74, 0, 0, 0, 67, 69,
    72, 0, 76, 79, 0, 81, 84, 0, 81, 0, 79, 76, 0, 79, 81, 0, 79, 0, 76, 74, 0, 72, 74, 0, 76, 0, 0, 74, 72, 0, 0, 0];
  const ACO = [[48, 64, 67, 71], [45, 64, 67, 72], [50, 65, 69, 72], [43, 65, 69, 71]], hz = n => 440 * 2 ** ((n - 69) / 12), M = { out: null, i: 0, t: 0, on: false };
  function toca(tipo, f, t, d, v) {
    const A = SFX.ctx, o = A.createOscillator(), e = A.createGain();
    o.type = tipo;
    o.frequency.value = f;
    e.gain.setValueAtTime(0.0001, t);
    e.gain.linearRampToValueAtTime(v, t + 0.012);
    e.gain.exponentialRampToValueAtTime(0.0002, t + d);
    o.connect(e).connect(M.out);
    o.start(t);
    o.stop(t + d + 0.05);
  }
  const campana = (n, t, v, k = 1) => { toca('sine', hz(n) * k, t, 0.9, v); toca('sine', hz(n) * 2.01 * k, t, 0.45, v * 0.35); toca('triangle', hz(n) * 3 * k, t, 0.16, v * 0.16); };
  function abre() {
    if (!SFX.ctx || !SFX.on) return false;
    if (!M.out) { M.out = SFX.ctx.createGain(); M.out.connect(SFX.master); }
    M.out.gain.cancelScheduledValues(0);
    M.out.gain.value = 1;
    return true;
  }
  function sube() {   // el carrillón de bienvenida
    if (!abre()) return;
    const t = SFX.ctx.currentTime + 0.05;
    [67, 69, 72, 74, 76, 79, 84].forEach((n, i) => campana(n, t + i * 0.105, 0.11));
    for (const n of [72, 76, 79, 81]) campana(n, t + 0.95, 0.06);
    Object.assign(M, { on: true, i: 0, t: t + 1.7 });
    MUS.level();
  }
  function musica() {   // se va escribiendo un poco por delante; con la batería en las últimas, se arrastra y desafina
    if (!M.on || !SFX.ctx) return;
    const A = SFX.ctx;
    if (M.t < A.currentTime - 1) M.t = A.currentTime + 0.05;
    while (M.t < A.currentTime + 0.25) {
      const i = M.i++ % MEL.length, p = i % 8, a = ACO[(i >> 3) % 4], f = clamp(c.bat / 4, 0, 1), k = 0.55 + 0.45 * f, t = M.t;
      if (MEL[i]) campana(MEL[i], t, 0.085, k);
      if (p === 0 || p === 3 || p === 4 || p === 7) toca('sine', hz(p === 3 || p === 4 ? a[0] + 7 : a[0]) * k, t, 0.34, 0.13);
      if (p === 0 || p === 3 || p === 6) for (const n of a.slice(1)) toca('triangle', hz(n) * k, t, p ? 0.16 : 0.3, 0.026);
      if (p % 2) sfxBurst(0.035, 7600, 5200, 0.012);
      M.t += NOTA * (i % 2 ? 0.9 : 1.1) / (0.45 + 0.55 * f);
    }
  }
  function calla() {
    if (!M.on) return;
    M.on = false;
    if (M.out) M.out.gain.setTargetAtTime(0, SFX.ctx.currentTime, 0.12);
    MUS.level();
  }
  function apaga() {   // se acabó la batería: un suspiro hacia abajo
    calla();
    if (!SFX.ctx || !SFX.on) return;
    const t = SFX.ctx.currentTime;
    setTimeout(() => { if (abre()) [76, 72, 69, 64, 57].forEach((n, i) => campana(n, SFX.ctx.currentTime + 0.03 + i * 0.17, 0.1, 1 - i * 0.02)); }, 350);
    M.fin = t;
  }

  // =====================================================================================
  //  LA BATERÍA
  // =====================================================================================
  const caja = document.createElement('div');
  caja.id = 'eleM';
  caja.hidden = true;
  caja.innerHTML = '<i><u></u></i><b></b><span>COCHE ELÉCTRICO</span>';
  $('hud').append(caja);
  const mio = () => CAR === c && inCar(), dentro = () => CAR === c && (WK.ph === 'drive' || WK.ph === 'sit' || WK.ph === 'pass'), dC = () => Math.hypot(c.x - casa.x, c.z - casa.z);
  const V = { st: 0, t: 0, f: null };   // quién viene a por él: 0 nadie · 1 esperando · 2 de camino
  let n = 0, antes = false;
  function bateria(dt) {
    const yo = CAR === c && WK.ph === 'drive', a = c.bat;
    if (c.who || yo && !c.gast) c.bat = Math.max(0, a - dt);
    else if (dC() < 1.2 && !mio() && !q.v) { c.bat = Math.min(CARGA, a + 4 * dt); c.gast = false; }
    if (yo) {
      if (a > 10 && c.bat <= 10) { say('BATERÍA BAJA<small>quedan 10 segundos</small>', 'info', 1.8); for (const i of [0, 1]) sfxThump(880, 0.12, 0.1 + i * 0.05); }
      if (a > 0 && !c.bat) {
        c.gast = true;
        say('¡SIN BATERÍA!<small>coche eléctrico: ya vienen a por él</small>', 'fall', 4);
        apaga();
      }
      if (c.gast) c.off = true;   // rueda hasta pararse y te bajas (jeep.js)
    } else if (!c.bat && dC() > 1.2) c.gast = true;
  }
  // ---- el ayudante: aparece cerca, llega andando, se sube y lo lleva (recoge.js)
  function viene(dt, t) {
    if (V.st === 0) { if (c.gast && c.v === 0 && !c.who && !mio() && WK.ph !== 'pass' && antes && !q.v) Object.assign(V, { st: 1, t: 0 }); return; }
    V.t += dt;
    if (c.who || q.v || !GAME.running || dC() < 1.2) { fin(); return; }
    if (V.st === 1) {
      if (V.t < 1.5) return;
      const f = RCG.fig();
      if (!f) { if (V.t > 6) fin(); return; }
      let p = null;
      for (let k = 0; k < 40 && !p; k++) {
        const a = Math.random() * TAU, r = 9 + Math.random() * 8, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r;
        if (TR.pisa(x, z) && groundH(x, z) > 0.2 && (k > 25 || !RCG.mira(x, z))) p = [x, z];
      }
      p ||= [c.x + 3, c.z + 3];
      Object.assign(f, { x: p[0], z: p[1], a: Math.atan2(c.z - p[1], c.x - p[0]), sp: 0, lb: 0 });
      Object.assign(V, { st: 2, t: 0, f, O: { e: null } });
      return;
    }
    const f = V.f, s = Math.sin(c.h), k = Math.cos(c.h), W = c.K.w + 0.45, l = -(f.x - c.x) * s + (f.z - c.z) * k > 0 ? 1 : -1, d = RCG.va(f, c.x - s * W * l, c.z + k * W * l, 3, dt, V.O);
    f.inn.rotation.set(0, 0, 0);
    f.inn.visible = true;
    TR.pinta(f, dt, t);
    if (!V.di && d < 5) { V.di = true; TR.habla(f, ['¿Otra vez sin batería?', 'Treinta segundos… y a enchufarlo', 'Tranquilo, que traigo una batería portátil', 'Ya lo llevo yo al cargador'], 3); }
    if (d < 0.6 || V.t > 14) { RCG.trae(q, f); V.f = null; fin(); }
  }
  function fin() { if (V.f) RCG.seva(V.f, V.f.a); Object.assign(V, { st: 0, t: 0, f: null, di: false }); antes = false; }

  function tick(dt, t) {
    n++;
    const s = dentro() && GAME.running && !(c.gast && M.fin);
    if (s && !M.on && !c.gast) sube(); else if (!s && M.on) calla();
    if (!GAME.paused) musica();
    bateria(dt);
    if (mio()) antes = true;
    viene(dt, t);
    if (q.v && q.v.nada && (q.v.nt = (q.v.nt || 0) + dt) > 5) { const f = q.f; q.f = null; RCG.llega(q); if (f) RCG.deja(f); }   // no encuentra el camino
    const ve = Math.hypot(casa.x - camera.position.x, casa.z - camera.position.z) < (IS_MOBILE ? 190 : 320), en_ = dC() < 0.6 && !c.who && !mio();
    c.m.g.visible = mio() || Math.hypot(c.x - camera.position.x, c.z - camera.position.z) < (IS_MOBILE ? 190 : 320);
    g.visible = ve;
    cable.visible = ve && en_;
    if (ve) POSTES.forEach((p, i) => p.luz.material.color.setHex(!i && en_ && c.bat < CARGA ? Math.sin(t * 5) > 0 ? 0x3ee08a : 0x0e4a2c : 0x3ee08a));
    if (n % 6) return;
    const h = !(CAR === c && (WK.ph === 'drive' || WK.ph === 'pass') && GAME.running);
    if (caja.hidden !== h) caja.hidden = h;
    if (h) return;
    caja.children[0].firstChild.style.width = (c.bat / CARGA * 100).toFixed(0) + '%';
    caja.children[1].textContent = Math.ceil(c.bat) + ' s';
    caja.className = c.bat < 10 ? 'poca' : '';
  }
  function llegada() {   // desde el mapa: delante del coche
    const p = nearestSpot(...en(casa, 3.4, 2.6), canWalk, 30) || casa.mr;
    landAt(...p);
    WK.cy = R.h = Math.atan2(casa.z - p[1], casa.x - p[0]);
  }
  return { c, q, casa, idx, V, M, tick, llegada, suena: () => M.on };
})();
window.__ELE = ELEC;
PLACES.push(['Coche eléctrico', ...ELEC.casa.mr, ELEC.llegada]);
