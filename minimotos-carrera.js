'use strict';
// =====================================================================================
//  LA CARRERA DE MINIMOTOS: las minimotos junto al furgón. Te subes, sales a la calle cortada y te coloca en la parrilla. Si hay más gente por
//  allí, la salida espera un poco para que se apunten; luego el semáforo y tres vueltas, todos a la vez. El recorrido está en minimotos-trazado.js.
//  Se puede correr también contra los que lleva el juego (rivales.js): salen delante, y los elige quien abre la carrera.
//  En la sala: st.mr = [fase, número de carrera, metros recorridos, décimas, hueco de la parrilla, mejor vuelta, cuántos rivales]. En la parrilla (fase 1) las
//  décimas son las que faltan para salir; corriendo (2) y en la meta (3), el tiempo. El reloj de la salida lo lleva el de menor nombre interno.
// =====================================================================================
const MINI = (() => {
  const { W, LARGO, PQ, punto } = MCIR, VUELTAS = 3, GUARDA = 'beach-minimotos', SITIO = punto(0), NM = IS_MOBILE;
  const S = { f: 0, n: 0, t: 0, q: 0, h: 0, pr: 0, v: [], tv: 0, tot: 0, fresco: false, quieto: 0, luz: -1, mal: 0, dicho: 0, x: 0, z: 0, r: 0,
    pos: 1, de: 1, nb: 0 };
  let MEJOR = { tot: 0, vuelta: 0 };
  try {
    MEJOR = { ...MEJOR, ...JSON.parse(localStorage.getItem(GUARDA) || '{}') };
  } catch (e) { /* sin memoria del navegador, el récord dura lo que la partida */ }
  const mt = s => {
    const d = Math.round(s * 10);
    return `${Math.floor(d / 600)}:${String(Math.floor(d / 10) % 60).padStart(2, '0')}.${d % 10}`;
  };

  // ---- las motos, en fila en el parque, de cara a la salida
  const K = { ...COCHES.K2.mini, mini: true, casco: true, vm: [17.5, 2, 7], ac: 5.6, agarra: 13 };
  const COL = [0xd8261c, 0x1f55d6, 0xf2c21a, 0x2a8f5a, 0xe0e2e4, 0x23262a, 0xe4571b, 0x7a3fb0];
  const DIB = [0xf6f5f0, 0xf2c21a, 0x17191b, 0xf6f5f0, 0xd8261c, 0xe4571b, 0x17191b, 0xf6f5f0], NUM = [27, 7, 10, 46, 21, 13, 5, 33];
    // sus dibujos y sus dorsales
  // los sitios del parque, en el orden de L: las ocho de siempre y, detrás, las de motillo.js. Así quedan mezcladas las dos clases
  const PARQUE = [[0.3, 6], [1.5, 6], [3.9, 6], [5.1, 6], [7.5, 6], [8.7, 6], [-8.4, 6.2], [-5.6, 6.2], [2.7, 6.1], [6.3, 6.1], [-9.8, 6.4], [-7, 6.4],
    [5.4, 8.2], [6.6, 8.2], [7.8, 8.2], [9, 8.2]];
  const L = [];
  function aparca(K_, m) {
    const [x, z] = PQ.en(...PARQUE[L.length]), home = { x, z, h: PQ.h + Math.PI * 0.53 }, c = mkCar({ ...home }, K_);
    Object.assign(c, { home, m, lean: -0.13, y: groundH(x, z), sola: 0, hv: home.h });
    CARS.push(c);
    L.push(c);
    const C = CAR;
    CAR = c;
    settleCar(-1);
    CAR = C;
    return c;
  }
  COL.forEach((col, i) => aparca(K, MINIMOD.haz(col, DIB[i], NUM[i])));
  const furgon = (() => {   // el furgón que las trae, con las puertas de atrás hacia las motos. Lo que choca, en aparcamiento.js
    const m = COCHES.haz('quince', 0xf1f0ea), [x, z] = PQ.en(4.6, 11.6);
    m.g.position.set(x, groundH(x, z), z);
    m.g.rotation.set(0, -PQ.h, 0);
    m.g.scale.setScalar(1.24);
    if (m.drv) m.drv.visible = false;
    m.g.updateMatrixWorld(true);
    return m.g;
  })();

  // ---- los demás
  const viva = P => P && P.st && P.st.p && performance.now() - P.seen < 4500;
  const suya = id => (viva(NET.peers[id]) && NET.peers[id].st.mr) || null;
  const todos = () => Object.keys(NET.peers).sort();
  const cercaD = (x, z, d) => Math.hypot(x - SITIO[0], z - SITIO[1]) < d;
  const falta = id => suya(id)[3] / 10 - (performance.now() - NET.peers[id].seen) / 1000;
  const llevo = () => WK.ph === 'drive' && !!CAR.K.mini && !CAR.off && R.state === 'walk' && GAME.running;
  const cambia = f => Object.assign(S, { f, t: 0 });
  // cuántos hay por allí que aún no están en la parrilla
  const porAhi = () => todos().filter(id => viva(NET.peers[id]) && !suya(id) && cercaD(NET.peers[id].st.x, NET.peers[id].st.z, 130)).length;

  function para(txt) {
    if (S.f === 1) CALLEMOTO.semaforo(0);
    cambia(0);
    S.quieto = 0;
    S.fresco = false;
    if (txt) say('FUERA DE LA CARRERA<small>' + txt + '</small>', 'info', 2.2);
  }
  function coloca(h) {
    const s = LARGO - 2.6 - h * 2.2, [x, z, r] = punto(s + 0.3, h % 2 ? 1.2 : -1.2);
    Object.assign(S, { h, x, z, r });
  }
  const suyos = id => clamp(suya(id)[6] | 0, 0, 7);   // los rivales que ha elegido
  // mi hueco: primero los rivales y detrás los jugadores, por orden
  const hueco = E => Math.min(7, S.nb + E.filter(id => suya(id)[1] === S.n && id < NET.id).length);
  function apunta() {   // a la parrilla: la de los que ya esperan, o una nueva
    const E = todos().filter(id => (suya(id) || [])[0] === 1 && falta(id) > 0.4), gente = porAhi();
    const n = E.length ? suya(E[0])[1] : Math.max(S.n, ...todos().map(id => (suya(id) || [0, 0])[1])) + 1;
    Object.assign(S, { n, q: E.length ? falta(E[0]) : gente ? 25 : 9, nb: E.length ? suyos(E[0]) : RIVAL.cuantos('mini', 7), luz: -1, v: [], tv: 0,
      pr: 0, tot: 0, mal: 0 });
    coloca(hueco(E));
    cambia(1);
    say(`A LA PARRILLA<small>${E.length ? 'sois ' + (E.length + 1) : gente ? 'esperando a los demás' : 'tres vueltas'}</small>`, 'info', 2);
  }
  function resultado() {
    const E = todos().filter(id => (suya(id) || [])[1] === S.n && suya(id)[0] > 1),
      antes = E.filter(id => suya(id)[0] === 3 && suya(id)[3] < Math.round(S.tot * 10));
    const p = antes.length + 1, falta1 = E.some(id => suya(id)[0] === 2 && suya(id)[3] < S.tot * 10);
    return { p: p + RIVAL.mini.antes(S.tot), de: E.length + 1 + S.nb, falta1 };
  }
  function acaba() {
    S.tot = S.t;
    const v = Math.min(...S.v), rec = !MEJOR.tot || S.tot < MEJOR.tot, r = resultado();
    MEJOR = { tot: rec ? S.tot : MEJOR.tot, vuelta: MEJOR.vuelta ? Math.min(MEJOR.vuelta, v) : v };
    try {
      localStorage.setItem(GUARDA, JSON.stringify(MEJOR));
    } catch (e) { /* da igual */ }
    cambia(3);
    Object.assign(S, { pos: r.p, de: r.de });
    R.score += r.de > 1 ? Math.max(100, 600 - r.p * 100) : 300;
    sfxBurst(0.5, 700, 1800, 0.2);
    const fin = r.de > 1 ? r.p === 1 ? '¡HAS GANADO!' : `${r.p}º DE ${r.de}` : mt(S.tot);
    say(`${fin}<small>${r.de > 1 ? mt(S.tot) + ' · ' : ''}${rec ? '¡récord tuyo!' : 'tu récord: ' + mt(MEJOR.tot)} · mejor vuelta ${mt(v)}</small>`,
      'clean', 5);
  }

  const paso = [
    function nada(dt) {
      if (!llevo()) {
        S.fresco = true;   // la próxima vez que me suba, directo a la parrilla
        return;
      }
      RIVAL.elige('mini', 7);
      const q = MCIR.donde(CAR.x, CAR.z), en = q && Math.abs(q[1]) < W + 0.1 && (q[0] < 15 || q[0] > LARGO - 24);
      S.quieto = en && Math.abs(CAR.v) < 0.6 ? S.quieto + dt : 0;
      if (en && S.fresco || S.quieto > 1.2) apunta();
      else if (S.fresco && MCIR.enPQ(CAR.x, CAR.z)) msg('SAL A LA CALLE PARA LA CARRERA', 0.5);
    },
    function parrilla(dt) {   // quieto en tu hueco, dando gas si quieres
      if (!llevo()) {
        para('te has bajado');
        return;
      }
      S.q -= dt;
      const E = todos().filter(id => (suya(id) || [])[0] === 1);
      const jefe = E.find(id => id < NET.id && suya(id)[1] >= S.n || suya(id)[1] > S.n);
      if (jefe && falta(jefe) > 0.2) {
        S.n = suya(jefe)[1];
        if (Math.abs(falta(jefe) - S.q) > 0.35) S.q = falta(jefe);
      } else if (!jefe && S.q > 5 && E.length && !porAhi()) S.q = 5;   // ya están todos
      if (S.q > 0.3) {   // al final ya no se toca: quien arranca una pizca antes deja de contar como que espera, y le quitarías el hueco
        const caben = 7 - E.length, dueño = jefe || E.find(id => id < NET.id);
        if (RIVAL.elige('mini', caben, dueño ? suyos(dueño) : null)) S.q = Math.max(S.q, 5);
        S.nb = dueño ? suyos(dueño) : RIVAL.cuantos('mini', caben);
        if (hueco(E) !== S.h) coloca(hueco(E));
      }
      Object.assign(CAR, { x: S.x, z: S.z, h: S.r, vh: S.r, v: 0 });
      const n = Math.floor(3.6 - S.q);
      if (S.q > 3.7) msg(E.length ? `SOIS ${E.length + 1} · SALIDA EN ${Math.ceil(S.q)}` : `SALIDA EN ${Math.ceil(S.q)}`, 0.5);
      else if (n !== S.luz && n >= 0 && n < 3) {
        S.luz = n;
        CALLEMOTO.semaforo(n + 1);
        sfxBurst(0.16, 620, 600, 0.2);
        say(String(3 - n), 'info', 0.8);
      }
      if (S.q > 0) return;
      cambia(2);
      Object.assign(S, { pr: -(2.3 + S.h * 2.2), v: [], tv: 0, verde: 2.5, de: E.length + 1 + S.nb });
      CALLEMOTO.semaforo(0, true);
      sfxBurst(0.3, 900, 1500, 0.2);
      say('¡YA!', 'clean', 0.9);
    },
    function corre(dt) {
      if (!llevo()) {
        para('te has bajado de la moto');
        return;
      }
      const q = MCIR.donde(CAR.x, CAR.z);
      if (q) {
        const a = ((S.pr % LARGO) + LARGO) % LARGO, d = ((q[0] - a + LARGO * 1.5) % LARGO) - LARGO / 2;
        if (Math.abs(d) < 32) S.pr += d;
        S.mal = CAR.v > 1.5 && Math.abs(angDiff(CAR.vh, punto(q[0])[2])) > 2 ? S.mal + dt : 0;
        if (S.mal > 0.8) msg('VAS AL REVÉS: DA LA VUELTA', 0.5);
      }
      const E = todos().filter(id => (suya(id) || [])[1] === S.n && suya(id)[0] > 1);
      S.pos = 1 + E.filter(id => suya(id)[0] === 3 || suya(id)[2] > S.pr).length + RIVAL.mini.delante(S.pr);
      S.de = E.length + 1 + S.nb;
      if (S.pr < (S.v.length + 1) * LARGO) return;
      const v = S.t - S.tv;
      S.v.push(v);
      S.tv = S.t;
      if (S.v.length >= VUELTAS) {
        acaba();
        return;
      }
      const u = S.v.length === VUELTAS - 1;
      say(`${u ? '¡ÚLTIMA VUELTA!' : 'VUELTA ' + S.v.length}<small>${mt(v)}${S.de > 1 ? ' · vas ' + S.pos + 'º' : ''}</small>`, 'clean', 2);
      sfxBurst(0.2, 1200, 1500, 0.16);
    },
    function meta(dt) {
      const r = resultado();
      Object.assign(S, { pos: r.p, de: Math.max(S.de, r.de) });
      const q = llevo() && MCIR.donde(CAR.x, CAR.z);
      if (S.t > 40 || !llevo() && S.t > 8 || q && S.t > 5 && Math.abs(CAR.v) < 0.6 && (q[0] < 15 || q[0] > LARGO - 24)) para();
    },
  ];

  // ---- el marcador de arriba, y las luces para quien mira
  const caja = document.createElement('div');
  caja.id = 'miM';
  caja.hidden = true;
  caja.innerHTML = '<b></b><u></u><i></i>';
  $('hud').append(caja);
  function pinta() {
    const on = S.f === 2 || S.f === 3 && S.t < 9;
    if (caja.hidden === on) {
      caja.hidden = !on;
      $('hud').classList.toggle('cro', on);
    }
    if (!on) return;
    const [a, b, c] = caja.children;
    a.textContent = S.f === 3 ? 'Meta' : `Vuelta ${Math.min(VUELTAS, S.v.length + 1)}/${VUELTAS}`;
    b.textContent = mt(S.f === 3 ? S.tot : S.t);
    c.textContent = S.de > 1 ? `${S.pos}º de ${S.de}` : MEJOR.tot ? 'Récord ' + mt(MEJOR.tot) : '';
    c.className = S.de > 1 && S.pos === 1 ? 'va' : '';
    c.hidden = !c.textContent;
  }
  let vista = -1, avisada = 0;
  function mira() {   // no corro, pero estoy por allí: veo el semáforo y me avisa una vez de que se puede apuntar
    if (S.f || !GAME.running || !cercaD(R.x, R.z, 170)) return;
    const id = todos().find(q => (suya(q) || [])[0] === 1), q = id ? falta(id) : 9;
    if (id && suya(id)[1] !== avisada && q > 5 && WK.ph === 'free') {
      avisada = suya(id)[1];
      say(`CARRERA DE MINIMOTOS<small>sale en ${Math.round(q)} segundos: coge una moto junto al furgón</small>`, 'info', 3.5);
    }
    const n = id && q < 3.7 ? clamp(Math.floor(3.6 - q) + 1, 0, 3) : 0;
    if (n === vista) return;
    if (!n && vista === 3) {
      CALLEMOTO.semaforo(0, true);
      S.verde = 2.5;
    } else CALLEMOTO.semaforo(n);
    vista = n;
  }

  // ---- llevarla (jeep.js). Sin tocar la palanca va recta: no gira sola. Si giras hacia donde va la curva, te la redondea; el motor se corta
  // antes de las curvas cerradas para que se pueda ir siempre a gas; y pegada a la valla se pone paralela a ella en vez de clavarse
  const TUMBA = 0.72;
  const pista = c => {   // [metros, metros al centro, lo que me desvío del sentido de la calle, 1 a favor o -1 en contra]
    const q = MCIR.donde(c.x, c.z);
    if (!q || Math.abs(q[1]) > W + 0.4) return null;
    const a = angDiff(punto(q[0])[2], c.h), va = Math.abs(a) < Math.PI / 2 ? 1 : -1;
    return [q[0], q[1], va > 0 ? a : angDiff(Math.PI, a), va];
  };
  const curva = (s, va) => va * MCIR.SK[((Math.round(s / MCIR.PASO) % MCIR.M) + MCIR.M) % MCIR.M];
  const gmax = c => Math.min(Math.max(0, c.v) / 2.3, 2.3, K.agarra / Math.max(1, Math.abs(c.v)));   // radianes por segundo con la palanca a tope
  function guia(c, ix) {
    ix = Math.sign(ix) * clamp((Math.abs(ix) - 0.07) / 0.93, 0, 1);
    const p = c.v > 1 && !c.off && pista(c), g = p && gmax(c);
    if (!g) return ix;
    const [s, d0, a, va] = p, d = d0 * va, pide = clamp((c.v * curva(s + va * (1 + c.v * 0.22), va) - a * 2.2 - d * 0.12) / g, -1, 1);
    let r = ix && ix * pide > 0 ? lerp(ix, pide, 0.6) : ix;
    const lado = Math.sign(d), cerca = smooth(W - 1.3, W - 0.3, Math.abs(d));   // solo si va contra la valla
    if (cerca && a * lado > 0.02 && r * lado > -0.9) r = lerp(r, -lado * Math.min(1, Math.abs(a) * 3), cerca);
    return clamp(r, -1, 1);
  }
  function giro(c, ix, dt) {
    if (c.v < 0) return c.v * Math.tan(c.st) / 1.5;
    c.mg = lerp(c.mg || 0, ix, clamp(dt * (Math.abs(ix) < Math.abs(c.mg || 0) ? 11 : 7), 0, 1));
    return c.mg * gmax(c);
  }
  // el rebufo: pegado detrás de otra minimoto (de un amigo o de un rival) el aire no te frena y corres un poco más. Entra y se va poco a
  // poco, así que al salir a adelantar todavía te dura un momento
  const REBUFO = 0.08, ESTELA = 11;
  function rebufo(c, dt) {
    let m = 0; const co = Math.cos(c.h), si = Math.sin(c.h);
    const ve = (x, z, v) => {
      const a = (x - c.x) * co + (z - c.z) * si, l = Math.abs((z - c.z) * co - (x - c.x) * si);
      if (v > 5 && a > 0.8 && a < ESTELA) m = Math.max(m, (1 - smooth(0.6, 1.3 + a * 0.05, l)) * (1 - smooth(6, ESTELA, a)));
    };
    if (c.v > 6 && WK.ph === 'drive') {
      for (const o of L) if (o !== c && o.who) ve(o.x, o.z, o.v);
      if (RIVAL.mini.S.on) for (const b of RIVAL.mini.S.B) ve(b.x, b.z, b.v);
    }
    c.reb = lerp(c.reb || 0, m, clamp(dt * (m > (c.reb || 0) ? 2.2 : 1.1), 0, 1));
  }
  function tope(c) {
    const p = pista(c), vm = c.K.vm[0] * (1 + REBUFO * (c.reb || 0));
    if (!p || Math.abs(p[2]) > 1.1) return vm;
    let v = vm;
    for (let m = 0; m < 26; m += 2) {
      const k = Math.abs(curva(p[0] + p[3] * m, 1));
      if (k > 0.02) v = Math.min(v, Math.sqrt((K.agarra * 0.72) / k + 2 * 5 * m));
    }
    return Math.max(5.5, v);
  }

  // ---- lo que se tumba cada una, y la vuelta al parque de las que se quedan tiradas
  const mia = c => CAR === c && (inCar() || WK.ph === 'pass' || WK.ph === 'steal');
  function motos(dt) {
    furgon.visible = Math.hypot(furgon.position.x - camera.position.x, furgon.position.z - camera.position.z) < (NM ? 150 : 280);
    for (const c of L) {
      const va = c.who || mia(c) && WK.ph === 'drive', g = dt > 0 ? angDiff(c.hv, c.h) / dt : 0;
      c.hv = c.h;
      c.gi = lerp(c.gi || 0, va ? clamp(g, -4, 4) : 0, clamp(dt * 9, 0, 1));
      c.lean = lerp(c.lean, va ? clamp(Math.atan((Math.abs(c.v) * c.gi) / 9.8) * 1.05, -(c.K.tumba || TUMBA), c.K.tumba || TUMBA) : -0.13, clamp(dt * 8, 0, 1));
      const d = Math.hypot(c.x - camera.position.x, c.z - camera.position.z);
      c.m.g.visible = d < (NM ? 150 : 260) || mia(c);
      if (mia(c) || c.who) {
        c.sola = 0;
        continue;
      }
      if (Math.hypot(c.x - c.home.x, c.z - c.home.z) < 0.3) continue;
      c.sola += dt;
      if (c.sola < 45 || Math.hypot(R.x - c.x, R.z - c.z) < 25 || !SH.solo(c.x, c.z, 25)) continue;
      Object.assign(c, { ...c.home, vh: c.home.h, v: 0, st: 0, used: false, tgt: null, n: (c.n || 0) + 1, sola: 0 });
      const C = CAR;
      CAR = c;
      settleCar(-1);
      CAR = C;
    }
  }
  let k = 0;
  function tick(dt) {
    S.t += dt;
    motos(dt);
    if (llevo()) rebufo(CAR, dt);
    paso[S.f](dt);
    if (S.verde > 0 && (S.verde -= dt) <= 0) CALLEMOTO.semaforo(0);
    if (k++ % 4 === 0 || S.f === 3) {
      pinta();
      mira();
    }
  }
  const net = () => (S.f ? [S.f, S.n, Math.round(S.pr), Math.round((S.f === 1 ? Math.max(0, S.q) : S.f === 3 ? S.tot : S.t) * 10), S.h,
    Math.round(MEJOR.vuelta * 10), S.nb] : null);
  const riv = () => (S.f ? [S.n, S.nb, S.f === 1 ? 0 : S.f === 2 ? S.t : S.tot + S.t] : null);   // para mover a los rivales
  return { riv, S, K, L, aparca, tick, net, para, guia, giro, tope, rebufo, pista, mejor: () => MEJOR };
})();
window.__MIN = MINI;
PLACES.push(['Carrera de minimotos', ...MCIR.PQ.en(3.4, 8.3), MCIR.PQ.h + Math.PI / 2]);
bigEl.querySelector('.bmP').insertAdjacentHTML('beforeend', `<button data-i="${PLACES.length - 1}">Carrera de minimotos</button>`);
