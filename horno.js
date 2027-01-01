'use strict';
// =====================================================================================
//  EL ALTO HORNO, por dentro del año 1965. En el muelle de tierra adentro está la puerta por la que entra el tren (muelle-tren.js); al cruzarla se está en la fábrica, y el jugador hace la
//  colada con ellos, paso a paso: llega el tren, descarga, sube la carga, mete el aire caliente, saca la escoria, saca el hierro, tapa el agujero y
//  se llevan las cucharas. Lo que se ve está en horno-modelo.js (una escena aparte); aquí, los pasos, los botones, la cámara y los sonidos.
//
//  S.f es el paso y S.e su momento: 0 falta que alguien lo haga, 1 está pasando. Cada jugador lleva su propia colada: por la sala solo va que
//  está aquí (st.ho = 1), y así los que están dentro se ven andar entre ellos y los de la playa no los ven.
//  Los obreros la van haciendo solos, sin parar (horno-turno.js); S.mio dice que este paso lo está haciendo el jugador: solo entonces hay
//  cámaras, avisos y puntos.
//  La sirena se hace con osciladores y solo se oye aquí dentro.
// =====================================================================================
const HORNO = (() => {
  const O = HORNOM.O, PI = Math.PI, AÑO = 1965, PUERTA = [0, 45.6];
  const S = { on: false, f: 0, e: 0, t: 0, n: 0, cargas: 0, temp: 200, temple: 0, man: 0, barro: 0, cuch: 0, av: 0, coladas: 0, abierto: false,
    ci: null, tren: 140, hum: 0, pas: 0,
    hierro: 0.55, esc: 0.3, sil: [0.12, 0.12, 0.12], sk: 0, lado: 0, sube: false, sale: 0, hov: null, press: true, pe: true };
  // CU: la postura del jugador aquí dentro, con todos sus datos: si falta alguno (carry, right), las manos no se dibujan. MANDO: agarrado al mando
  const CU = { ...STILL }, MANDO = { w: { of: 'valvula' }, n: 0 };
  let H = null, ultimoPaso = 0;
  const aqui = () => [R.x - O[0], R.z - O[2]];
  // los pasos: título, qué hacer, dónde (metros desde el horno), qué pone en el botón, y si hay que mantenerlo apretado
  const PASOS = [
    { n: 'Llega el tren', x: 'El mineral viene de Teruel, por 204 km de vía' },
    { n: 'Descarga el tren', x: 'Ve a las tolvas y abre las compuertas', p: [-41.4, 10], b: 'ABRIR TOLVAS' },
    { n: 'Carga el horno', x: 'Manda tres vagonetas arriba: mineral, coque y caliza', p: [-39.4, 4], b: 'SUBIR VAGONETA' },
    { n: 'Mete el aire caliente', x: 'Mantén el botón y suelta entre 1.000 y 1.100 °C', p: [23.6, -5.9], b: 'DAR AIRE', man: 1 },
    { n: 'Saca la escoria', x: 'Flota encima del hierro: sale primero, por la bigotera', p: [-5.7, 5.2], b: 'ABRIR BIGOTERA' },
    { n: 'Saca el hierro', x: 'Mantén para perforar el tapón de barro de la piquera', p: [-1.9, 8.8], b: 'PERFORAR', man: 1 },
    { n: 'Tapa la piquera', x: 'Mantén para disparar barro con el cañón', p: [-5, 7.6], b: 'TAPAR', man: 1 },
    { n: 'Que se lleven el hierro', x: 'Da la salida al tren de cucharas: va a la acería', p: [14.4, 16.6], b: 'DAR LA SALIDA' },
  ];
  const TERMINAL = 100, ENTERA = 500;   // lo que se gana por cada paso que haces tú, y por hacer los siete
  const PALANCA = [31.4, 9.4];

  // =====================================================================================
  //  LA PUERTA DEL MUELLE
  // =====================================================================================
  const D0 = MUTREN.puertas[0];   // en el muelle de tierra adentro, mirando hacia fuera; por la otra punta de la nave también se entra

  // =====================================================================================
  //  LA PANTALLA: el paso, el medidor, el telón con el año y los dos botones
  // =====================================================================================
  const hud = $('hud'), css = document.createElement('style');
  css.textContent = `
#hoEnt, #hoVe { position: absolute; pointer-events: auto; border: 0; border-radius: 999px; color: #fff; font: 700 14px system-ui, sans-serif; background: rgba(20, 24, 30, .74); }
#hoEnt { left: 50%; bottom: calc(150px + env(safe-area-inset-bottom)); transform: translateX(-50%); padding: 14px 22px; background: #b8391f; font-size: 16px; display: none; }
#hoP { position: absolute; left: 50%; top: calc(58px + env(safe-area-inset-top)); transform: translateX(-50%); display: none; align-items: center; gap: 10px; max-width: min(430px, 62vw);
  padding: 7px 14px 7px 10px; border-radius: 14px; background: rgba(20, 24, 30, .74); color: #fff; font: 500 12.5px/1.25 system-ui, sans-serif; }
#hoP b { display: block; font-size: 14.5px; }
#hoP i { flex: none; width: 26px; height: 26px; display: grid; place-items: center; color: #ffd21f; }
#hoP i svg { width: 24px; height: 24px; }
#hoP u { display: block; height: 7px; margin-top: 5px; border-radius: 4px; background: rgba(255, 255, 255, .2); text-decoration: none; position: relative; overflow: hidden; }
#hoP u em { position: absolute; inset: 0 auto 0 0; background: #ff8a2e; }
#hoP u s { position: absolute; top: 0; bottom: 0; background: rgba(99, 230, 120, .85); }
#hoVe { left: 50%; bottom: calc(20px + env(safe-area-inset-bottom)); transform: translateX(-50%); padding: 11px 16px; display: none; }
#hoVe.on { background: #b8391f; }
@media (orientation: portrait) { #hoVe { left: 16px; bottom: calc(150px + env(safe-area-inset-bottom)); transform: none; } }
#hoT { position: fixed; inset: 0; z-index: 60; display: grid; place-content: center; text-align: center; background: #0b0a09; color: #f1e3c4; font: 500 18px Georgia, serif; opacity: 0; pointer-events: none;
  transition: opacity .7s; }
#hoT b { display: block; font-size: clamp(64px, 20vw, 130px); line-height: 1.05; }
#hud.horno :is(#hoP) { display: flex; }
#hud.horno #hoVe { display: block; }
#hud.horno :is(#mpEq, #bMic, #bArena, #map, #mapa, #mini, #wind) { display: none !important; }
#hud.horno.hoAct #bJump { background: #b8391f; border-color: #ffd21f; }
#hud.hoCine :is(#hoP, #hoVe, #stL, #stR, #bJump, #bExit) { opacity: 0; pointer-events: none; }
@media (orientation: portrait) { #hoP { max-width: 88vw; width: max-content; top: calc(120px + env(safe-area-inset-top)); } }`;
  document.head.append(css);
  const ent = document.createElement('button'), pan = document.createElement('div'), ver = document.createElement('button'),
    tel = document.createElement('div');
  ent.id = 'hoEnt';
  ent.type = ver.type = 'button';
  ent.textContent = 'CRUZAR LA PUERTA';
  pan.id = 'hoP';
  pan.innerHTML = '<i><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l7 18-7-4-7 4z"/></svg></i><div><b></b><span></span><u hidden><s></s><em></em></u></div>';
  ver.id = 'hoVe';
  ver.textContent = 'VER POR DENTRO';
  tel.id = 'hoT';
  hud.append(ent, pan, ver);
  document.body.append(tel);
  const PQ = { fl: pan.querySelector('i'), b: pan.querySelector('b'), x: pan.querySelector('span'), u: pan.querySelector('u'),
    em: pan.querySelector('em'), s: pan.querySelector('s') };
  ent.addEventListener('click', () => entra());
  ver.addEventListener('click', () => {
    ver.blur();   // si se queda elegido, el siguiente ENTER lo vuelve a pulsar
    S.abierto = !S.abierto;
    ver.classList.toggle('on', S.abierto);
    ver.textContent = S.abierto ? 'CERRAR EL HORNO' : 'VER POR DENTRO';
    H.abre(S.abierto);
    if (S.abierto && !S.ci) cine(6, () => [[13, 9, 30], [0, 12.5, 0]]);
  });
  const telon = (txt, seg) => {
    tel.innerHTML = txt;
    tel.style.opacity = 1;
    clearTimeout(telon.t);
    telon.t = setTimeout(() => { tel.style.opacity = 0; }, seg * 1000);
  };

  // =====================================================================================
  //  LOS SONIDOS, todos hechos aquí
  // =====================================================================================
  // la sirena de la fábrica: un motor que coge vueltas, aguanta y se para solo
  let sir = null;
  function calla(dur = 0.4) {
    if (!sir || !SFX.ctx) return;
    const t = SFX.ctx.currentTime;
    sir.g.gain.cancelScheduledValues(t);
    sir.g.gain.setTargetAtTime(0, t, dur / 3);
    for (const o of sir.o) o.stop(t + dur * 2);
    sir = null;
  }
  // Las cuentas salen de escuchar la de verdad, que aún suena: sube en 2,5 s a 577 Hz, aguanta 10 s y tarda más de 25 en pararse.
  // Arriba es una nota limpia (el doble va 20 decibelios por debajo); al caer se ensucia
  const SIR = { t: [0, 0.5, 1, 1.5, 2, 2.5, 12.8, 13.3, 13.8, 14.3, 14.8, 15.8, 16.8, 17.8, 18.8, 20.3, 21.8, 23.3, 24.8, 26.8, 28.8, 31.8, 34.8, 38],
    f: [120, 340, 451, 530, 565, 577, 580, 551, 510, 489, 466, 422, 387, 359, 332, 302, 278, 253, 234, 211, 193, 167, 149, 126] };
  const enS = t => {
    let i = 1;
    while (i < SIR.t.length - 1 && SIR.t[i] < t) i++;
    return lerp(SIR.f[i - 1], SIR.f[i], clamp((t - SIR.t[i - 1]) / (SIR.t[i] - SIR.t[i - 1]), 0, 1));
  };
  function sirena(vol = 0.26) {
    if (!SFX.ctx || !SFX.on || !S.on) return;
    calla();
    const ctx = SFX.ctx, t = ctx.currentTime + 0.05, D = 38, n = 380, F = new Float32Array(n), A = new Float32Array(n), B = new Float32Array(n),
      g = ctx.createGain(), eco = ctx.createDelay(1), ge = ctx.createGain(), o = [];
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1) * D, cae = clamp((u - 12.8) / 25, 0, 1);
      F[i] = enS(u);
      A[i] = smooth(0, 2.2, u) * (1 - cae) ** 1.6 * (u > 12.8 ? 0.62 + 0.38 * Math.exp(-(u - 12.8) * 2) : 1);
      B[i] = A[i] * (u < 2.5 ? 0.5 : u < 12.8 ? 0.13 : lerp(0.3, 0.85, cae)) * (1 + (u > 13 ? 0.3 * Math.sin(u * 7) : 0));
    }
    const onda = L => {
      const re = new Float32Array(L.length), im = Float32Array.from(L);
      return ctx.createPeriodicWave(re, im, { disableNormalization: true });
    };
    for (const [L, v] of [[[0, 1], A], [[0, 0, 0.85, 0.34, 0.36, 0.2, 0.16, 0.08], B]]) {   // la nota, y sus armónicos
      const q = ctx.createOscillator(), a = ctx.createGain();
      q.setPeriodicWave(onda(L));
      q.frequency.setValueCurveAtTime(F, t, D);
      a.gain.value = 0;
      a.gain.setValueCurveAtTime(v, t, D);
      q.connect(a).connect(g);
      q.start(t);
      q.stop(t + D);
      o.push(q);
    }
    g.gain.value = vol;
    eco.delayTime.value = 0.31;
    ge.gain.value = 0.3;
    g.connect(SFX.master);
    g.connect(eco);
    eco.connect(ge).connect(SFX.master);
    ge.connect(eco);
    sir = { g, o };
  }
  function pito(vol = 0.16) {   // el silbato de la locomotora: tres notas de vapor
    if (!SFX.ctx || !SFX.on) return;
    const ctx = SFX.ctx, t = ctx.currentTime;
    for (const [d, l] of [[0, 0.5], [0.75, 1.2]]) {
      for (const f of [587, 740, 880]) {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(f * 0.94, t + d);
        o.frequency.linearRampToValueAtTime(f, t + d + 0.12);
        g.gain.setValueAtTime(0.0001, t + d);
        g.gain.linearRampToValueAtTime(vol, t + d + 0.07);
        g.gain.setValueAtTime(vol, t + d + l - 0.1);
        g.gain.linearRampToValueAtTime(0.0001, t + d + l + 0.15);
        o.connect(g).connect(SFX.master);
        o.start(t + d);
        o.stop(t + d + l + 0.2);
      }
      setTimeout(() => S.on && sfxBurst(l, 5200, 2600, vol * 0.5), d * 1000);
    }
  }
  const cerca = (x, z, r = 45) => clamp(1 - Math.hypot(aqui()[0] - x, aqui()[1] - z) / r, 0, 1);

  // =====================================================================================
  //  ENTRAR Y SALIR
  // =====================================================================================
  function entra(quieto) {
    if (S.on || !GAME.running || R.state !== 'walk' || WK.ph !== 'free' || PARTIDA.quieto()) return;
    telon(`<span>Estás en el año</span><b>${AÑO}</b>`, 3);
    Object.assign(S, { on: true, hov: null });
    ent.style.display = 'none';
    qualVuelve();
    Object.assign(WK, { near: false, car: false, item: null, ps: null, ns: null, press: true, pe: true, sp: 0, cr: 0, mix: 1, t: 0, look: null,
      cy: -PI / 2, cp: 0.03, camT: 9 });
    setPh('horno');
    setTimeout(() => {   // con el telón ya echado: la primera vez se construye la fábrica
      if (!S.on) return;
      try {
        H ||= HORNOM.crea();
      } catch (e) {
        GUARDIA.mal(e);
        deja(true);
        return;
      }
      H.sc.add(riderRoot);
      FLU.entera(riderRoot);   // con el cuerpo entero, no con el de verlo de lejos
      Object.assign(R, { x: O[0] + PUERTA[0], z: O[2] + PUERTA[1] - 8.4, y: O[1], h: -PI / 2, v: 0 });
      hud.classList.add('horno');
      empieza();
      H.mira(...aqui());
      if (renderer.compileAsync) renderer.compileAsync(H.sc, camera).catch(() => {});
      NET.sendT = 0;
      if (!quieto) setTimeout(() => S.on && sirena(), 900);
    }, 750);
  }
  function limpia() {   // lo que hay que devolver a su sitio, se salga como se salga
    Object.assign(S, { on: false, ci: null });   // lo primero: sitio() lo mira para devolver a los demás a la playa
    calla(1.2);
    HORNOF.suelta();
    scene.add(riderRoot);
    for (const id in NET.peers) sitio(NET.peers[id]);
    hud.classList.remove('horno', 'hoAct', 'hoCine');
    if (S.abierto) ver.click();
    qualVuelve();
    NET.sendT = 0;
  }
  function alaPuerta() {
    const D = S.por || D0, q = nearestSpot(D.x, D.z, canWalk, 30) || [D.x, D.z];
    Object.assign(R, { x: q[0], z: q[1], y: groundH(...q), v: 0, h: D.h });
    Object.assign(WK, { sp: 0, press: true, pe: true, look: null, cy: D.h, cp: 0.2, camT: 9 });
    camera.position.set(R.x - Math.cos(D.h) * 4.6, R.y + 2.3, R.z - Math.sin(D.h) * 4.6);   // si no, viene volando desde la fábrica
  }
  function deja(ya) {
    if (!S.on) return;
    const va = () => {
      if (!S.on) return;
      limpia();
      if (WK.ph === 'horno') {
        alaPuerta();
        setPh('free');
      }
    };
    if (ya) return va();
    telon('<span>De vuelta a hoy</span>', 1.3);
    setTimeout(va, 700);
  }

  // =====================================================================================
  //  LA COLADA, paso a paso
  // =====================================================================================
  const cineMia = (seg, donde) => S.mio && cine(seg, donde);
  function cine(seg, donde) {   // unos segundos de cámara fija para ver lo que pasa; con cualquier botón se quita
    S.ci = { t: 0, seg, donde };
    hud.classList.add('hoCine');
  }
  const pasa = (f, e = 0) => {
    if (S.mio) {
      S.hice++;
      R.score += TERMINAL;
    }
    Object.assign(S, { f, e, t: 0, man: 0, sale: 0, mio: false });
  };
  function empieza() {
    HORNOT.libera();
    S.mio = false;
    Object.assign(S, { cargas: 0, temp: 200, temple: 0, barro: 0, cuch: 0, av: 0, tren: 140, hierro: 0.55, esc: 0.3, sk: 0, lado: 0, sube: false,
      cal: 0.25, pas: 0, ac: false, pu: 0, fr: [0, 0], fe: [0, 0], q: -1, vis: false, auto: false });
    pasa(0);
    S.hice = 0;
    H.cuch.forEach(c => c.llena(0));
    H.pote.llena(0);
    H.tolvas.forEach(t => t.llena(1));
    H.ponCuch(0);
    H.ponTren(140);
    H.perfora.rotation.y = 0;
    H.canon.rotation.y = PI;
  }
  const dice = (t, x, s = 3.4) => S.mio && say(`${t}<small>${x}</small>`, 'clean', s);
  const humo = (x, y, z, n, s, c, a = 0.4, v = 2.4) => {
    for (let i = 0; i < n; i++) H.humo.echa(x + rnd(-s, s) * 0.4, y + rnd(0, s) * 0.3, z + rnd(-s, s) * 0.4, rnd(-0.5, 0.5) * s + 0.5, rnd(0.5,
      1.4) * s, rnd(-0.5, 0.5) * s, v * rnd(0.7, 1.3), s, s * 0.9, 0, c, c * 0.96, c * 0.92, a);
  };
  const chispas = (x, y, z, n, f, vx = 0, vz = 0) => {
    for (let i = 0; i < n; i++) H.chispa.echa(x, y, z, vx + rnd(-f, f), rnd(0.2, 1.5) * f, vz + rnd(-f, f), rnd(0.4, 1.3), rnd(0.03, 0.075), 0, 9, 1,
      rnd(0.45, 0.85), 0.2, 1);
  };
  const pulsado = () => {   // el botón del paso, lo apriete el jugador en su sitio o el obrero al que le toca
    const P = PASOS[S.f];
    if (S.f === 2) {
      if (S.sube) return;
      S.sube = true;
      sfxThump(90, 0.4, 0.3);
      if (!S.cargas) cineMia(8.4, () => {
        const [x, y] = HORNOM.skipEn(S.sk);
        return [[x + 13 - S.sk * 9, y + 5, 19 + 4 * S.sk], [x, y, 0]];
      });
      return;
    }
    S.e = 1;
    S.t = 0;
    if (S.f === 1) {
      sfxThump(120, 0.4, 0.25);
      cineMia(5, () => [[-37, 6.5, 17], [-48, 1.4, 9]]);
    } else if (S.f === 4) {
      sfxBurst(0.7, 900, 200, 0.3);
      cineMia(6.5, () => [[-9, 4.6, 13], [-9, 0.6, 5]]);
    } else if (S.f === 7) {
      pito();
      cineMia(6, () => [[9.5, 5, 20], [18, 0, 6 - S.av * 0.4]]);
    }
    return P;
  };
  const PASO = [
    dt => {   // 0: el tren entra frenando
      const u = clamp((S.t - 3.5) / 17, 0, 1);
      S.tren = 105 * (1 - u) ** 2 + (S.t < 3.5 ? 35 : 0);
      if (S.t > 7 && !S.vis) {
        S.vis = true;
        pito();
      }
      if (u >= 1) {
        sfxBurst(1.4, 6000, 1500, 0.16 * (0.3 + cerca(-50, 0, 90)));
        pasa(1);
      }
    },
    dt => {   // 1: se abren las tolvas y el material cae a los silos
      if (!S.e) return;
      const k = clamp(S.t / 4.2, 0, 1);
      H.tolvas.forEach(t => t.llena(1 - k));
      S.sil = S.sil.map(() => lerp(0.12, 1, k));
      if (S.t < 4.2) for (const s of H.silos) {
        const c = [0.55, 0.16, 0.8][s.q];
        for (let i = 0; i < 2; i++) H.humo.echa(-48.4, 1.6, s.z + rnd(-1.6, 1.6), rnd(1.4, 2.6), rnd(-0.4, 0.6), rnd(-0.3, 0.3), 0.7, 0.32, 0.3, 5, c,
          c * (s.q ? 1 : 0.55), c * (s.q ? 0.95 : 0.4), 0.95);
        if (Math.random() < 0.3) humo(-47, 1, s.z, 1, 1.1, 0.5 + 0.2 * c, 0.3);
      }
      if (S.t < 4 && (S.pas -= dt) < 0) {
        S.pas = 0.16;
        sfxBurst(0.25, 700, 180, 0.16);
      }
      if (S.t > 5) {
        dice('TREN DESCARGADO', 'mineral de hierro, coque (el combustible) y caliza (para limpiar)');
        pasa(2);
      }
    },
    dt => {   // 2: tres vagonetas
      if (S.tren > -120) S.tren -= dt * clamp(S.t * 0.8, 0, 9);   // el tren, vacío, se va
      if (!S.sube) return;
      S.sk = Math.min(1.16, S.sk + dt / 7);
      const s = clamp(S.sk, 0, 1), u = clamp((S.sk - 1) / 0.1, 0, 1);
      S.vu = Math.min(1, u * 2);
      if (Math.floor(S.sk * 40) !== Math.floor((S.sk - dt / 7) * 40)) sfxThump(170, 0.1 * (0.3 + 0.7 * cerca(-30, 0, 60)), 0.05);
      if (u > 0 && !S.echado) {
        S.echado = true;
        humo(0, 40.5, 0, 14, 3, 0.42, 0.5, 4);
        sfxBurst(0.9, 500, 120, 0.3);
        S.sil[[0, 1, 2][S.cargas]] = 0.35;
      }
      if (S.sk >= 1.16) {
        const q = ['MINERAL', 'COQUE', 'CALIZA'][S.cargas];
        S.cargas++;
        Object.assign(S, { sube: false, sk: 0, lado: 1 - S.lado, echado: false, vu: 0 });
        if (S.cargas > 2) {
          dice('HORNO CARGADO', 'lo de arriba tarda unas 8 horas en llegar abajo');
          pasa(3);
        } else dice(q + ' ARRIBA', `quedan ${3 - S.cargas}`, 1.8);
      }
      return s;
    },
    (dt, ap) => {   // 3: el aire de las estufas, hasta que esté en su punto
      if (S.e) {
        S.cal = lerp(S.cal, 1.15, dt * 0.8);
        S.hierro = Math.min(1, S.hierro + dt * 0.09);
        S.esc = Math.min(1, S.esc + dt * 0.12);
        S.pas -= dt;
        if (S.pas < 0) {
          S.pas = 0.5;
          sfxBurst(0.7, 420, 260, 0.13);
        }
        if (S.t > 7) {
          if (S.abierto && S.auto) ver.click();
          S.auto = false;
          dice('YA HAY HIERRO LÍQUIDO', 'se ha ido abajo, a más de 1.400 °C');
          pasa(4);
        }
        return;
      }
      if (ap) {
        S.temp = Math.min(1300, S.temp + dt * 260);
        S.temple = 1;
        if ((S.pas -= dt) < 0) {
          S.pas = 0.22;
          sfxBurst(0.3, 300 + S.temp, 200 + S.temp * 0.5, 0.12);
        }
      } else if (S.temple) {
        S.temple = 0;
        if (S.temp >= 990 && S.temp <= 1115) {
          S.e = 1;
          S.t = 0;
          S.pas = 0;
          dice(`AIRE A ${Math.round(S.temp / 10) * 10} °C`.replace(/(\d)(\d{3}) /, '$1.$2 '), 'entra por 12 toberas y el coque arde a 2.000 °C');
          if (!S.abierto && S.mio) {
            S.auto = true;
            ver.click();
          }
          cineMia(6.6, () => [[11 - S.t * 0.5, 7 + S.t * 0.6, 25], [0, 9, 0]]);
        } else if (S.mio && S.temp > 1115) msg('DEMASIADO CALIENTE: DEJA QUE BAJE', 2);
        else if (S.mio && S.temp > 500) msg('AÚN ESTÁ FRÍO: MANTÉN EL BOTÓN', 2);
      } else S.temp = Math.max(200, S.temp - dt * 90);
    },
    dt => {   // 4: la escoria
      if (!S.e) return;
      S.fe[0] = clamp(S.t / 3, 0, 1);
      if (S.t > 7) S.fe[1] = clamp((S.t - 7) / 2.4, 0, 1);
      S.esc = lerp(1, 0.12, clamp(S.t / 7, 0, 1));
      const k = clamp((S.t - 3) / 5, 0, 1);
      H.pote.llena(k * 0.9, 0xff6a24);
      if (S.t < 7.4) {
        chispas(-4.8, 1.7, 2.2, 1, 1.6, -2, 0.7);
        if (Math.random() < 0.2) humo(-8, 0.8, 4, 1, 1.4, 0.75, 0.22, 3);
      }
      if (S.t > 9) {
        dice('ESCORIA FUERA', 'no se tira: molida, sirve para hacer cemento');
        pasa(5);
      }
    },
    (dt, ap) => {   // 5: perforar, y el hierro
      if (!S.e) {
        S.gp = lerp(S.gp || 0, ap || S.man > 0.02 ? 1 : 0, clamp(dt * 3, 0, 1));
        S.man = clamp(S.man + (ap ? dt / 3.4 : -dt * 0.15), 0, 1);
        if (ap && S.gp > 0.8) {
          chispas(0, 1.15, 5.2, 2, 2.2, 0, 2);
          if ((S.pas -= dt) < 0) {
            S.pas = 0.07;
            sfxBurst(0.06, 3200, 900, 0.14);
          }
        }
        if (S.man >= 1) {
          S.e = 1;
          S.t = 0;
          sfxBurst(1.6, 1500, 160, 0.5);
          sfxThump(60, 0.6, 0.6);
          chispas(0, 1.2, 5.4, 120, 5, 0, 4);
          dice('¡COLADA!', 'hierro líquido a 1.400 °C');
          cineMia(9, () => [[-9 + S.t * 0.5, 4.4, 20], [4, 0.6, 10]]);
        }
        return;
      }
      S.gp = lerp(S.gp, 0, clamp(dt * 2, 0, 1));
      S.fr[0] = clamp(S.t / 3.2, 0, 1);
      const c = clamp((S.t - 3.4) / 21, 0, 0.9999) * 3, i = Math.floor(c), f = c - i;   // siete segundos por cuchara
      H.cuch.forEach((q, j) => q.llena(j < i ? 1 : j === i ? clamp(f / 0.82, 0, 1) : 0));
      S.av = 4.9 * (i + (i < 2 ? smooth(0.86, 1, f) : 0));   // y el tren avanza una cuchara
      S.hierro = lerp(1, 0.1, c / 3);
      chispas(0, 1.1, 5.3, S.t < 4 ? 6 : 2, S.t < 4 ? 4 : 2.6, 0, 2.6);
      if (S.fr[0] >= 1) chispas(17.2, -0.9, 13.4, 2, 2.4);
      if (Math.random() < 0.3) humo(rnd(0, 15), 1, 13, 1, 1.6, 0.7, 0.2, 3.4);
      if ((S.pas -= dt) < 0) {
        S.pas = 0.34;
        sfxBurst(0.5, 900, 300, 0.12 * (0.2 + cerca(0, 8, 40)));
      }
      if (i !== S.q) {
        S.q = i;
        if (i && S.mio) msg(`CUCHARA ${i} LLENA: 35 TONELADAS`, 2);
      }
      if (S.t > 24.4) {
        S.q = -1;
        dice('TRES CUCHARAS LLENAS', '105 toneladas. Ahora hay que cerrar el agujero');
        pasa(6);
      }
    },
    (dt, ap) => {   // 6: el cañón de barro
      if (!S.e) {
        S.gc = lerp(S.gc || 0, ap || S.man > 0.02 ? 1 : 0, clamp(dt * 3, 0, 1));
        S.man = clamp(S.man + (ap && S.gc > 0.85 ? dt / 2.4 : 0), 0, 1);
        chispas(0, 1.1, 5.3, S.man < 0.7 ? 1 : 0, 2, 0, 2);
        if (ap && S.gc > 0.85 && (S.pas -= dt) < 0) {
          S.pas = 0.4;
          sfxThump(75, 0.4, 0.2);
        }
        if (S.man >= 1) {
          S.e = 1;
          S.t = 0;
          sfxThump(55, 0.6, 0.4);
        }
        return;
      }
      S.gc = lerp(S.gc, 0, clamp((S.t > 1 ? dt : 0) * 2, 0, 1));
      S.fr[1] = clamp(S.t / 2.6, 0, 1);
      if (S.t > 3) {
        dice('PIQUERA TAPADA', 'en unas cuatro horas, otra colada');
        pasa(7);
      }
    },
    dt => {   // 7: se van las cucharas
      if (!S.e) return;
      S.av = 9.8 + (S.t < 1.6 ? 0 : 0.5 * 1.5 * Math.min(S.t - 1.6, 5) ** 2 + 7.5 * Math.max(0, S.t - 6.6));
      if (S.t > 9 && !S.ac) {   // y acaba en la acería
        S.ac = true;
        dice('EN LA ACERÍA', 'el hierro se vuelve a fundir y se hace acero', 3.6);
        cineMia(5, () => [[24.5, 3.4, 20 - 0.4 * S.t], [33, 2.2, 16.6]]);
      }
      S.pu = clamp((S.t - 9.2) / 1.6, 0, 1);
      if (S.t > 9.6) for (const p of H.puertas) if (Math.random() < 0.35) chispas(32.8, 1.2, p.z + rnd(-1.2, 1.2), 1, 1.8, -1.6, 0);
      if (S.t > 14.6) {
        S.coladas++;
        if (S.mio) {   // este paso no acaba en pasa(): se apunta aquí
          S.hice++;
          R.score += TERMINAL;
        }
        const todo = S.hice > 6;
        if (todo) R.score += ENTERA;
        sirena(S.hice ? 0.26 : 0.1);
        dice('¡COLADA TERMINADA!', 'con este hierro se hacían carriles, chapas, vigas y puentes' + (todo ? ` · +${ENTERA}` : ''), 5);
        const n = S.coladas;
        empieza();
        S.coladas = n;
      }
    },
  ];

  // =====================================================================================
  //  CADA FOTOGRAMA
  // =====================================================================================
  function mueve(dt, t) {   // lo que se ve, según cómo va todo
    H.ponTren(S.tren);
    H.ponCuch(S.av);
    const s = clamp(S.sk, 0, 1), sube = H.skips[S.lado], baja = H.skips[1 - S.lado], q = S.f === 2 ? S.cargas : 0;
    sube.pon(s, S.vu || 0);
    baja.pon(1 - s, 0);
    sube.k.visible = S.f === 2 && S.sube && !S.echado;
    sube.k.material.color.set(H.COLM[Math.min(q, 2)]);
    baja.k.visible = false;
    H.silos.forEach(o => o.llena(S.sil[o.q]));
    S.pv = lerp(S.pv || 0, S.pu || 0, clamp(dt * 3, 0, 1));
    H.puertas.forEach((p, i) => p.abre(Math.max(0.16 + 0.1 * i, S.pv), t));
    // por dentro: la carga baja y el calor sube
    if (S.f !== 3) S.cal = lerp(S.cal, S.f > 3 ? 0.85 : 0.35, clamp(dt * 0.4, 0, 1));
    H.uCalor.value = S.cal * (1 + 0.06 * Math.sin(t * 7) + 0.04 * Math.sin(t * 17));
    H.capas.offset.y = (H.capas.offset.y + dt * (0.006 + 0.02 * S.cal)) % 1;
    H.arrabio.scale.y = 0.3 + 1.5 * S.hierro;
    H.escoria.scale.y = 0.15 + 0.9 * S.esc;
    H.escoria.position.y = H.arrabio.scale.y;
    H.arrabio.position.y = 0;
    H.tob.material.color.setRGB(0.16 + 1.1 * S.cal, 0.05 + 0.75 * S.cal ** 1.6, 0.02 + 0.3 * S.cal ** 2);
    // los ríos: la cabeza avanza; al cerrar, se apaga
    const va = (rio, [a, b], chorro, L1, L2, i) => {
      rio.pon(b >= 1 ? 0 : a);
      const k = a * (1 - b);
      rio.m.material.color.setRGB(1 - 0.75 * b, 1 - 0.92 * b, 1 - 0.97 * b);
      rio.tex.offset.x = (rio.tex.offset.x - dt * 0.5) % 1;
      chorro.visible = a >= 1 && b < 0.4;
      if (chorro.visible) chorro.scale.set(1 + 0.12 * Math.sin(t * 23), 1, 1 + 0.12 * Math.sin(t * 19));
      const f = 1 + 0.1 * Math.sin(t * 13 + i);
      for (const [j, d] of L1) H.luz(j, clamp((a - d) * 5, 0, 1) * (1 - b) * 0.8 * f);
      for (const j of L2) H.luz(j, chorro.visible ? 0.85 * f : 0);
      return k;
    };
    va(H.hierro, S.fr, H.cae, [[0, 0.02], [1, 0.3], [2, 0.65]], [3], 0);
    va(H.esc, S.fe, H.caeE, [[4, 0.05], [5, 0.7]], [], 2);
    const g = S.gp || 0, c = S.gc || 0;
    H.perfora.rotation.y = 2.2 * g;
    H.canon.rotation.y = lerp(PI, 0.94, c);
    // los humos de siempre: las chimeneas, las del fondo y las dos locomotoras
    S.hum -= dt;
    if (S.hum < 0) {
      S.hum = IS_MOBILE ? 0.34 : 0.22;
      for (const [x, z] of H.chim) humo(x, 46, z, 1, 3, 0.62, 0.3, 7);
      S.lj = ((S.lj || 0) + 1) % H.lejos.length;
      const [x, z, h] = H.lejos[S.lj];
      humo(x, h, z, 1, 6, 0.36, 0.34, 8);
      if (S.tren < 106 && S.tren > -106) {
        const b = H.boca(), v = Math.abs(S.tren) > 0.3 && S.f !== 1 || S.f === 0;
        humo(...b, v ? 2 : 1, v ? 1.7 : 0.9, v ? 0.2 : 0.7, v ? 0.5 : 0.25, 3.4);
        if (v) sfxBurst(0.12, 1600, 500, 0.13 * cerca(-50, b[2], 70));
      }
      if (S.f === 7 && S.e && S.av < 78) {
        humo(...H.boca2(), 2, 1.5, 0.25, 0.45, 3);
        sfxBurst(0.12, 1600, 500, 0.12 * cerca(18, 0, 60));
      }
    }
    H.humo.tick(dt);
    H.chispa.tick(dt);
    HORNOG.tick(H, dt, t);
    // a la hora de la colada ya cae la noche, y manda la luz del hierro
    S.no = lerp(S.no || 0, S.f >= 4 && S.f < 7 ? 1 : 0, clamp(dt * 0.45, 0, 1));
    const lu = S.f === 5 && S.e || S.f === 6 ? S.fr[0] * (1 - S.fr[1]) : S.f === 4 ? 0.4 * S.fe[0] * (1 - S.fe[1]) : 0;
    H.ambiente(S.no, lu * (1 + 0.08 * Math.sin(t * 13) + 0.06 * Math.sin(t * 29)), S.f === 4);
  }
  const sitio = P => {   // en qué escena se ve a cada uno: los que están aquí, en esta
    const V = P.vis;
    if (!V) return;
    const quiere = S.on && P.st && P.st.ho ? H && H.sc : scene;
    if (!quiere || V.inn.parent === quiere) return;
    quiere.add(V.inn);
    FLU.entera(V.inn);
    if (V.label) quiere.add(V.label);
  };
  let nb = 0;
  function tick(dt, t) {
    if (!S.on) {
      if (++nb % 12 === 0) {
        const p = MUTREN.dentro(R.x, R.z), c = GAME.running && R.state === 'walk' && WK.ph === 'free' && !!p && !PARTIDA.quieto();
        if (p) S.por = p;
        if (c && p.pasa(R.x, R.z)) return entra();   // al cruzar el arco
        if (c !== (ent.style.display === 'block')) ent.style.display = c ? 'block' : 'none';
      }
      return;
    }
    if (WK.ph !== 'horno' || R.state !== 'walk') {   // algo te ha sacado: el mapa, una invitación…
      limpia();
      if (Math.hypot(R.x - O[0], R.z - O[2]) < 200) alaPuerta();
      return;
    }
    if (!H || riderRoot.parent !== H.sc) return;
    for (const id in NET.peers) sitio(NET.peers[id]);
    S.t += dt;
    if (S.ap) S.mio = true;
    const suyo = HORNOT.tick(dt, S, PASOS[S.f], ...aqui(), () => {
      S.mio = false;
      pulsado();
    });
    PASO[S.f](dt, S.mio ? S.ap : suyo);
    mueve(dt, t);
    H.mira(...aqui());
    guia(dt, t);
  }
  // la flecha del suelo, el letrero de arriba y el botón
  function guia(dt, t) {
    const P = PASOS[S.f], [x, z] = aqui(), libre = P.p && !S.e && !S.sube, d = libre ? Math.hypot(P.p[0] - x, P.p[1] - z) : 0;
    H.aro.visible = !!libre;
    H.fl.visible = libre && d > 2.1;
    if (libre) {
      H.fl.position.set(P.p[0], 2.7 + 0.25 * Math.sin(t * 3.4), P.p[1]);
      H.fl.rotation.y = t * 1.6;
      H.aro.position.set(P.p[0], 0.05, P.p[1]);
      H.aro.scale.setScalar(1 + 0.08 * Math.sin(t * 4));
    }
    S.hov = libre && d < 2.1 ? P : Math.hypot(PALANCA[0] - x, PALANCA[1] - z) < 2 ? { b: 'TOCAR LA SIRENA', sir: 1 } : HORNOF.cerca();
    if (HORNOF.on) S.hov = HORNOF.boton();
    hud.classList.toggle('hoAct', !!S.hov);
    if (S.ci) return;
    PQ.fl.style.transform = libre ? `rotate(${(Math.atan2(P.p[1] - z, P.p[0] - x) - WK.cy) * 180 / PI}deg)` : '';
    PQ.fl.style.visibility = libre && d > 2.1 ? 'visible' : 'hidden';
    const of = HORNOF.on, ti = of ? HORNOF.titulo() : `${S.f ? S.f + ' de 7 · ' : ''}${P.n}`,
      tx = of ? HORNOF.cuenta() : S.f === 2 ? `${P.x} (${S.cargas} de 3)` : P.x;
    const tt = d > 2.1 && !of ? `Lo hacen los obreros; si quieres, ve y hazlo tú · ${Math.round(d)} m` : P.p && !libre && !S.mio && !of ? `Lo están haciendo los obreros${S.f === 2 ? ` (${S.cargas + 1} de 3)` : ''}` : tx;
    if (PQ.b.textContent !== ti) PQ.b.textContent = ti;
    if (PQ.x.textContent !== tt) PQ.x.textContent = tt;
    const me = of || P.man && !S.e && (d < 2.1 || S.man > 0 || S.f === 3 && S.temp > 210);
    PQ.u.hidden = !me;
    if (me) {
      const k = of ? HORNOF.k() : S.f === 3 ? (S.temp - 200) / 1100 : S.man;
      PQ.em.style.width = (k * 100).toFixed(1) + '%';
      Object.assign(PQ.s.style, S.f === 3 && !of ? { left: '72%', width: '11%' } : { left: 0, width: 0 });
    }
  }

  // =====================================================================================
  //  LA FICHA: andar, el cuerpo y la cámara
  // =====================================================================================
  function paso(dt) {
    WK.t += dt;
    const k = IN.kb, sal = !!IN.btn.exit, ac = !!(IN.btn.jump || k.Enter || k.Space);
    if (sal && !WK.pe && WK.t > 1.5) deja();
    WK.pe = sal;
    if (!H || riderRoot.parent !== H.sc) {
      WK.sp = 0;
      return;
    }
    if (S.ci) {
      S.ci.t += dt;
      if (S.ci.t > S.ci.seg || S.ci.t > 0.8 && ac && !S.press) {
        S.ci = null;
        WK.look = null;
        hud.classList.remove('hoCine');
      }
      S.press = ac;
      S.ap = false;
      WK.sp = 0;
      return;
    }
    const ix = clamp(IN.L.x + (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), -1, 1),
      iy = clamp(IN.L.y + (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0), -1, 1);
    const m = Math.min(1, Math.hypot(ix, iy)), cx = IN.R.x + (k.KeyE ? 1 : 0) - (k.KeyQ ? 1 : 0);
    WK.cy += cx * 2.4 * dt;
    WK.cp = clamp(WK.cp - IN.R.y * 1.4 * dt, -0.5, 1.1);
    WK.camT = Math.abs(cx) + Math.abs(IN.R.y) > 0.05 ? 0 : WK.camT + dt;
    if (HORNOF.paso(dt, ac, m)) {
      S.press = ac;
      S.ap = false;
      Object.assign(R, { y: O[1], v: 0, turn: 0, yr: 0, yaw: PI / 2 });
      return;
    }
    // el botón: el del paso si estás en su sitio; si no, correr
    const q = S.hov;
    if (q && ac && !S.press) {
      if (q.sir) sirena();   // (los botones de los oficios los lleva horno-oficio.js)
      else if (q.of) {
        if (Math.hypot(q.of.x - R.x, q.of.z - R.z) < 2.6) {   // solo si sigues a su lado
          HORNOF.coge(q.of);
          return;
        }
      }
      else if (q.p && !q.man) {
        S.mio = true;
        pulsado();
      }
      S.dentro = q;
    }
    S.ap = !!(q && q.man && ac);
    if (!ac) S.dentro = null;
    S.press = ac;
    let want = 0, dir = R.h;
    if (m > 0.12 && !S.ap) {
      dir = WK.cy + Math.atan2(ix, iy);
      WK.push = m > 0.97 ? (WK.push || 0) + dt : 0;
      const corre = k.ShiftLeft || k.ShiftRight || IN.btn.corre || !q && !S.dentro && IN.btn.jump || IN.L.on && WK.push > 1.2;
      want = corre ? 4.6 : 0.5 + 1.5 * m;
      if (WK.camT > 1.2) WK.cy += angDiff(WK.cy, dir) * clamp(dt * 0.9, 0, 1) * (Math.abs(angDiff(WK.cy, dir)) < 2.2 ? smooth(0.22, 0.6, Math.abs(ix)) : 0);
    } else if (q && q.p && S.ap) dir = Math.atan2(-aqui()[1], -aqui()[0]);
    R.h += clamp(angDiff(R.h, dir), -8 * dt, 8 * dt);
    WK.sp = lerp(WK.sp, want, clamp(dt * 6, 0, 1));
    if (WK.sp < 0.03) WK.sp = 0;
    if (WK.sp) {
      const [x, z] = aqui();
      for (const g of [0, 0.5, -0.5, 1, -1, 1.4, -1.4]) {
        const a = x + Math.cos(R.h + g) * WK.sp * dt, b = z + Math.sin(R.h + g) * WK.sp * dt;
        if (!HORNOM.libre(a, b) && HORNOM.libre(x, z)) continue;
        R.x = O[0] + a;
        R.z = O[2] + b;
        break;
      }
      WK.gait += gaitRate(WK.sp) * dt;
      const p = Math.floor(WK.gait / PI);
      if (p !== ultimoPaso) {
        ultimoPaso = p;
        sfxThump(130, 0.05, 0.05);
      }
    }
    Object.assign(R, { y: O[1], v: WK.sp, turn: 0, yr: 0, yaw: PI / 2 });
    if (aqui()[1] > PUERTA[1] + 0.9 && Math.abs(aqui()[0]) < 1.6 && WK.t > 3) deja();   // por la puerta también se sale
  }
  function ponlo(t) {
    if (HUMAN) {
      Object.assign(CU, { sp: WK.sp, gait: WK.gait, cr: HORNOF.on ? HORNOF.cr : S.ap ? 0.12 : 0.03 });
      poseWalk(CU, HUMAN, 'kite', t);
      if (HORNOF.on) HORNOF.pose(t);
      else if (S.ap) HORNOG.pose(MANDO, HUMAN, t);
    }
    riderRoot.position.set(R.x, R.y, R.z);
    riderRoot.rotation.set(0, -R.h, 0);
    inner.position.y = -0.9;
    trick.rotation.set(0, 0, 0);
    trick.position.y = 0.9;
    body.rotation.y = R.yaw;
    bodyLie(body, 0);
    if (HUMAN) poseHuman(HUMAN, J);
    riderRoot.updateMatrixWorld(true);
  }
  function camara(dt) {
    const port = camera.aspect < 1, fov = port ? 74 : 62;
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    if (!H || riderRoot.parent !== H.sc) return;
    if (S.ci) {
      const [a, b] = S.ci.donde(), k = port ? 1.35 : 1;
      camera.position.set(O[0] + b[0] + (a[0] - b[0]) * k, O[1] + Math.max(0.6, b[1] + (a[1] - b[1]) * k), O[2] + b[2] + (a[2] - b[2]) * k);
      camera.lookAt(O[0] + b[0], O[1] + b[1], O[2] + b[2]);
      return;
    }
    // detrás del jugador, y más cerca si hay algo en medio
    const [x, z] = aqui(), c = Math.cos(WK.cp), dx = -Math.cos(WK.cy) * c, dy = Math.sin(WK.cp), dz = -Math.sin(WK.cy) * c, top = port ? 5.8 : 4.6;
    let L = 0.8;
    while (L < top && 1.5 + dy * L > 0.25 && HORNOM.libre(x + dx * L, clamp(z + dz * L, -30, 47), 0.15)) L += 0.2;
    S.cl = S.cl && WK.look ? lerp(S.cl, L, amort(dt, L < S.cl ? 14 : 2.4)) : L;
    WK.look = WK.look || V3();
    WK.look.set(R.x, R.y + 1.5, R.z);
    camera.position.set(R.x + dx * S.cl, R.y + 1.5 + dy * S.cl, R.z + dz * S.cl);
    camera.lookAt(R.x - dx * 6, R.y + 1.75 - dy * 6 + (port ? 0.4 : 0), R.z - dz * 6);
    CAM.pos.copy(camera.position);
  }
  function marcador() {
    puntos();
    $('spd').innerHTML = `${AÑO}<em>AÑO</em>`;
    marca('', 'ALTO HORNO');
  }
  const llega = () => {   // desde el mapa: delante de la puerta
    if (S.on) limpia();
    landAt(...(nearestSpot(D0.x + Math.cos(D0.h) * 9, D0.z + Math.sin(D0.h) * 9, canWalk, 30) || [D0.x, D0.z]));
    WK.cy = R.h = D0.h + PI;
  };
  return { S, D0, entra, deja, tick, paso, ponlo, camara, marcador, llega, sirena, pito, SIR, dentro: () => S.on && !!H && riderRoot.parent === H.sc,
    pinta: () => renderer.render(H.sc, camera), PASOS, H: () => H };
})();
window.__HOR = HORNO;
PLACES.push(['Alto Horno 1965', HORNO.D0.x, HORNO.D0.z, HORNO.llega]);
bigEl.querySelector('.bmP').insertAdjacentHTML('beforeend', `<button data-i="${PLACES.length - 1}">Alto Horno 1965</button>`);
ACT.horno = {   // su ficha (actividades.js)
  paso: HORNO.paso, pon: HORNO.ponlo, camara: HORNO.camara, marcador: HORNO.marcador, mando: 'ANDAR', bajar: 'SALIR',
    accion: () => HORNO.S.hov ? HORNO.S.hov.b : 'CORRER', musica: 'pie',
  sinMaterial: true,
};
