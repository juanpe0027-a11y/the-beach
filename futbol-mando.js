'use strict';
// =====================================================================================
//  JUGAR AL FÚTBOL: eliges a una de las 22 y juegas con ella; las demás son bots o gente de la sala. Aquí están la pantalla para elegir,
//  los botones, la cámara y los sonidos. Cómo se juega está en futbol.js, y lo que va por la sala, en futbol-sala.js.
// =====================================================================================
const FUT = (() => {
  const { J: P, B, M, E, PAR } = PARTIDO, { W, L, aMundo } = CAMPO, S = FUTSALA.S, yo = () => P[S.i], eqN = e => (e ? 'rojiazules' : 'blancas');
  Object.assign(S, { tiro: null, pase: null, corre: false, el: null, pide: 0, era: '', tuvo: -9, va: null, fijo: 0, meta: false });

  // =====================================================================================
  //  LOS SONIDOS
  // =====================================================================================
  function silbato(n) {
    if (!SFX.ctx) return;
    const c = SFX.ctx, t0 = c.currentTime;
    for (let k = 0; k < n; k++) {
      const t = t0 + k * 0.34, o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), v = c.createGain(),
        d = k === n - 1 && n > 1 ? 0.6 : 0.24;
      o.type = 'triangle';
      o.frequency.value = 2350;
      l.frequency.value = 38;
      lg.gain.value = 160;
      v.gain.setValueAtTime(0.0001, t);
      v.gain.linearRampToValueAtTime(0.08, t + 0.02);
      v.gain.setValueAtTime(0.08, t + d - 0.05);
      v.gain.linearRampToValueAtTime(0.0001, t + d);
      l.connect(lg).connect(o.frequency);
      o.connect(v).connect(SFX.master);
      for (const q of [o, l]) {
        q.start(t);
        q.stop(t + d);
      }
    }
  }
  E.suena = (q, k) => {
    const [x, z] = aMundo(B.u, B.v), f = clamp(1 - Math.hypot(camera.position.x - x, camera.position.z - z) / 90, 0, 1);
    if (f <= 0 || !GAME.running) return;
    if (q === 'golpe') {
      sfxThump(150 + 60 * k, 0.28 * f * (0.4 + k), 0.09);
      sfxBurst(0.05, 2600, 500, 0.1 * f * k);
    } else if (q === 'bote') sfxThump(120, 0.12 * f * k, 0.07);
    else if (q === 'palo') sfxThump(620, 0.25 * f, 0.35);
    else if (q === 'roce') sfxBurst(0.12, 1500, 400, 0.08 * f);
    else if (q === 'gol') sfxBurst(2.4, 1500, 700, 0.2 * f);
    else if (f > 0.3) silbato(q === 'final' ? 3 : 1);
  };

  // =====================================================================================
  //  LA PANTALLA PARA ELEGIR: el campo visto desde arriba, con las 22 en su sitio
  // =====================================================================================
  const caja = document.createElement('div');
  caja.className = 'capa';
  caja.id = 'futbol';
  caja.hidden = true;
  caja.innerHTML = `<div class="caja"><header><h2>Elige jugadora</h2><button class="cx" aria-label="Cerrar">${ICO.svg('x')}</button></header>
    <div class="fNiv"><span>Dificultad</span><button>Fácil</button><button>Media</button><button>Difícil</button></div>
    <div class="fCam"><i></i><i></i><i></i></div><p><b class="bl">Blancas</b> contra <b class="ra">rojiazules</b>. Las que no elija nadie las lleva el juego.
    Si juegas sin nadie más, pasas a ser quien recibe el pase o la que esté más cerca del balón.</p></div>`;
  $('destinos').after(caja);
  const cam = caja.querySelector('.fCam');
  cam.append(...P.map(p => {
    const b = document.createElement('button');
    b.dataset.i = p.i;
    b.className = (p.eq ? 'ra' : 'bl') + (p.por ? ' po' : '') + (p.cap ? ' ca' : '');
    b.style.setProperty('--u', (((p.s * (p.hu * 0.66 - 0.31) + 1) / 2) * 100).toFixed(1) + '%');   // cada equipo en su mitad
    b.style.setProperty('--v', (((p.hv * 1.22 * p.s + 1) / 2) * 100).toFixed(1) + '%');
    b.innerHTML = `${ICO.svg('shirt')}<b>${p.dor}</b><small>${p.nom}</small>`;
    b.setAttribute('aria-label', `${p.nom}, número ${p.dor}, ${eqN(p.eq)}`);
    return b;
  }));
  // la dificultad: la pone quien manda en los bots; a los demás les sale la que hay
  const niv = [...caja.querySelectorAll('.fNiv button')], guarda = 'beach-futbol-nivel';
  function ponNivel(n) {
    M.nivel = n;
    niv.forEach((b, i) => b.classList.toggle('on', i === n));
  }
  niv.forEach((b, i) => {
    b.onclick = () => {
      ponNivel(i);
      if (S.on && M.de !== 'yo') E.toma();
      try { localStorage.setItem(guarda, i); } catch { /* sin guardar */ }
    };
  });
  let mio = 1;
  try { mio = clamp(Math.round(+(localStorage.getItem(guarda) ?? 1)) || 0, 0, 2); } catch { /* la media */ }
  ponNivel(mio);
  function abre() {
    FUTSALA.mira();
    ponNivel(M.nivel);
    for (const b of niv) b.disabled = S.gente.length > 0 && !(S.on && E.manda);
    for (const b of cam.querySelectorAll('button')) {
      const p = P[b.dataset.i], q = p.c && p.c !== 'yo' && NET.peers[p.c];
      b.disabled = !!q;
      b.querySelector('small').textContent = q ? String(q.st.n || 'Otro').slice(0, 9) : p.nom;
      b.classList.toggle('yo', S.on && p.i === S.i);
    }
    MENUS.abre('futbol');
  }
  cam.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    MENUS.cierra();
    entra(+b.dataset.i);
  });
  caja.querySelector('.cx').onclick = () => MENUS.cierra();

  // =====================================================================================
  //  ENTRAR Y SALIR
  // =====================================================================================
  function entra(i) {
    if (!GAME.running || (P[i].c && P[i].c !== 'yo')) return;
    const ya = S.on, p = P[i];
    FUTSALA.mira();
    if (ya) P[S.i].c = '';
    else {
      if (R.state !== 'walk' || WK.ph !== 'free' || !enCampo(R.x, R.z, 6)) landAt(...aMundo(0, -W - 1.6));
      S.t0 = Date.now();
    }
    S.i = i;
    S.on = true;
    p.c = 'yo';
    p.act = 0;
    Object.assign(S, { tiro: null, pase: null, corre: false, era: '', va: null, fijo: 1.5, meta: p.por });
    if (!ya) {
      Object.assign(WK, { near: false, car: false, item: null, ps: null, ns: null, press: true, pe: true, sp: 0, cr: 0, mix: 1 });
      setPh('futbol');
      MEMO.suelta();   // para los móviles con poca memoria
      MEMO.quieta(true);
      WK.look = null;
      if (!S.gente.length) {   // no había nadie jugando: empieza el partido
        E.manda = true;
        E.toma();
        PARTIDO.nuevo();
        PARTIDO.aSuSitio();
      }
    }
    if (B.who === i || (M.quien === i && PAR.has(M.fase))) E.toma();
    const tec = IS_MOBILE ? '' : ' · E pasa, espacio tira o roba, Mayús corre, Q cambia o pasa alto';
    say(`${p.nom.toUpperCase()} · ${p.dor}<small>${eqN(p.eq)}${tec}</small>`, 'clean', 2.6);
    pantalla(true);
  }
  function deja() {   // ya no juega: su jugadora vuelve a ser un bot
    if (!S.on) return;
    S.on = false;
    yo().c = '';
    S.el = null;
    body.visible = true;
    MEMO.quieta(false);
    pantalla(false);
  }
  function sal() {
    const [x, z] = aMundo(clamp(yo().u, -30, 30), -W - 1.6), q = nearestSpot(x, z, footOK, 60) || [x, z], h = CAMPO.AN + Math.PI / 2;
    deja();
    Object.assign(R, { x: q[0], z: q[1], y: groundH(...q), h, v: 0 });
    Object.assign(WK, { sp: 0, press: true, pe: true, look: null, cy: h, cp: 0.2, camT: 9 });
    setPh('free');
    say('FUERA DEL CAMPO', 'info', 1.4);
  }
  function llega() {   // desde el mapa: a la banda, mirando al campo
    if (S.on) deja();
    landAt(...aMundo(0, -W - 1.6));
    WK.cy = R.h = CAMPO.AN + Math.PI / 2;
    abre();
  }

  // =====================================================================================
  //  LOS BOTONES
  // =====================================================================================
  const hud = $('hud'), bar = document.createElement('div'), mar = document.createElement('div'), bn = {};
  bar.id = 'futB';
  mar.id = 'futM';
  bar.hidden = mar.hidden = true;
  for (const [k, ic] of [['tiro', 'ball-football'], ['pase', 'hand-stop'], ['corre', 'run'], ['cambia', 'refresh']]) {
    const b = bn[k] = document.createElement('button');
    b.className = k;
    b.innerHTML = `${ICO.svg(ic)}<span></span>`;
    bar.append(b);
  }
  mar.innerHTML = '<b class="bl">Blancas</b><i>0</i><u>5:00</u><i>0</i><b class="ra">Rojiazules</b>';
  hud.append(bar, mar);
  function pulsa(k, v) {
    if (!S.on || GAME.paused) return;
    if (k === 'corre') S.corre = v;
    else if (k === 'cambia') {
      if (v && conmigo()) pasa(true);
      else if (v && GAME.t - S.tuvo > 0.35) cambia();   // recién perdido el balón, el dedo iba a pasar
    } else if (v && conmigo()) S[k] = 0;   // con el balón se suelta al levantar el dedo: así se ajusta la fuerza
    else if (v) (k === 'tiro' ? sinBalon : pide)();
    else if (S[k] != null) {
      const t = S[k];
      S[k] = null;
      if (conmigo()) k === 'tiro' ? tira(t) : pasa(false);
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
  const TEC = { Space: 'tiro', KeyE: 'pase', ShiftLeft: 'corre', ShiftRight: 'corre', KeyQ: 'cambia' };
  addEventListener('keydown', e => { if (S.on && !e.repeat && TEC[e.code] && !e.target.closest?.('input')) pulsa(TEC[e.code], true); });
  addEventListener('keyup', e => { if (S.on && TEC[e.code]) pulsa(TEC[e.code], false); });
  function pantalla(v) {
    bar.hidden = mar.hidden = !v;
    hud.classList.toggle('fut', v);
    for (const b of Object.values(bn)) b.classList.remove('on');
  }
  const pon = (e, t) => {
    if (e.textContent !== String(t)) e.textContent = t;
  };

  // ---- lo que hace cada botón
  const saco = () => PAR.has(M.fase) && M.quien === S.i, conmigo = () => (B.who === S.i && M.fase === 'juego') || (saco() && !!M.lista);
  function apunta() {   // hacia dónde va el círculo izquierdo, en el campo: la cámara mira siempre a la portería contraria
    const k = IN.kb, x = clamp(IN.L.x + (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), -1, 1);
    const y = clamp(IN.L.y + (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0), -1, 1);
    return { x, y, m: Math.min(1, Math.hypot(x, y)), a: Math.atan2(x, y) + (yo().s > 0 ? 0 : Math.PI) };
  }
  const CARGA = 0.75, palo = q => (q.m > 0.2 && Math.abs(q.x) > 0.22 ? clamp(q.x * 1.05, -0.96, 0.96) * yo().s : null);
  const tira = t => PARTIDO.tiro(yo(), clamp(0.18 + t / CARGA, 0.18, 1), palo(apunta()));
  function pasa(alto) {
    const q = apunta();
    PARTIDO.pase(yo(), q.m > 0.2 ? q.a : yo().h, alto);
  }
  function sinBalon() {
    const p = yo(), d = PARTIDO.di(p, B.u, B.v), q = B.who >= 0 && P[B.who];
    if (M.fase !== 'juego' || p.cd > 0 || p.act === 4) return;
    if (!q && d < 1.75 && B.y < 2.45 && !p.por) PARTIDO.tiro(p, 0.5, palo(apunta()), B.y > 0.95);   // al primer toque, o de cabeza
    else if (p.por && Math.abs(B.u - PARTIDO.GOLA(-p.s)) < 30) {   // la portera se tira hacia donde va el balón
      const dv = clamp(PARTIDO.luego(clamp(Math.abs(B.u - p.u) / Math.max(4, Math.abs(B.vu)), 0.15, 0.7), {}).v - p.v, -3, 3);
      PARTIDO.hace(p, 4, Math.sign(-Math.cos(p.h) * dv) || 1);
      p.vd = clamp(dv / 0.42, -5.6, 5.6);
    } else if (q && q.eq !== p.eq && !B.mano && d < 1.8) PARTIDO.roba(p, 0.8);
    else {
      PARTIDO.hace(p, 3);
      p.cd = 0.5;
      p.sp = Math.max(p.sp, 6.6);
    }
  }
  function pide() {
    yo().pide = S.pide = 2.2;
    sfxBurst(0.08, 1800, 900, 0.05);
  }
  function cambia() {   // a la que va el pase o, si no, a la compañera que esté más cerca del balón
    const p = yo(), r = P[B.esp], O = P.filter(q => q.eq === p.eq && !q.c && !q.por).sort((a, b) => PARTIDO.di(a, B.u, B.v) - PARTIDO.di(b, B.u, B.v));
    const q = r && r.eq === p.eq && !r.c ? r : O[0];
    if (!q || conmigo()) return;
    pasaA(q);
    S.fijo = 3;   // la que elijas con el botón no te la quita el juego enseguida
  }
  function pasaA(q) {
    yo().c = '';
    S.i = q.i;
    q.c = 'yo';
    Object.assign(S, { va: null, meta: false, espera: 1.1, tiro: null, pase: null });
    if (B.who === q.i || (M.quien === q.i && PAR.has(M.fase))) E.toma();
  }

  // ---- jugando sin nadie más, siempre llevas a la que importa: la que recibe el pase, la que tiene el balón o, si es de las otras, una que esté cerca
  const T = {};
  function lejos(p) {   // metros que le faltan para llegar al balón; si lo lleva una contraria, por el lado de tu portería
    return B.who < 0 ? PARTIDO.llega(p, 5.6, T) * 5.6 : PARTIDO.di(p, B.u - p.s * 2, B.v);
  }
  function sola(dt) {
    S.fijo -= dt;
    S.espera -= dt;
    if (S.gente.length || M.fase !== 'juego' || conmigo()) return;
    const p = yo(), con = P[B.who], r = P[B.esp];
    if (S.meta && B.ult !== p.i) return;   // si has elegido ser la portera, te quedas en la portería hasta que pases
    if (con && con.eq === p.eq) pasaA(con);
    else if (r && r !== p && r.eq === p.eq && S.fijo <= 0) {
      const q = apunta();
      pasaA(r);
      S.va = { a: q.m > 0.2 ? q.a : null, t: 0 };
    } else if (r !== p && !B.mano && !p.act && S.fijo <= 0 && S.espera <= 0 && GAME.t - S.tuvo > 0.8) {
      const O = P.filter(q => q.eq === p.eq && !q.por && q.stun <= 0).map(q => [lejos(q), q]).sort((a, b) => a[0] - b[0])[0], d = lejos(p);
      if (O && O[1] !== p && (p.por || d > 7 && d > O[0] + 4)) pasaA(O[1]);
    }
  }
  function alPase(p, q, dt) {   // va ella sola a por el pase, hasta que muevas el círculo hacia otro lado
    const v = S.va;
    if (!v) return false;
    v.t += dt;
    const otro = q.m > 0.3 && (v.a == null || Math.abs(angDiff(v.a, q.a)) > 0.7);
    if (q.m < 0.2) v.a = null;
    if (otro || B.who >= 0 || B.esp !== p.i || M.fase !== 'juego' || v.t > 4 || p.stun > 0) {
      S.va = null;
      return false;
    }
    PARTIDO.llega(p, 6.2, T);
    PARTIDO.ve(p, clamp(T.u, -L, L), clamp(T.v, -W, W), 6.4, dt);
    return true;
  }

  // =====================================================================================
  //  MOVERSE
  // =====================================================================================
  function paso(dt) {
    WK.t += dt;
    sola(dt);
    const p = yo(), q = apunta(), fuera = !!(IN.btn.exit || IN.kb.Enter), hit = fuera && !WK.pe && WK.t > 0.5;
    WK.pe = fuera;
    if (hit) {
      sal();
      return;
    }
    for (const n of ['tiro', 'pase']) if (S[n] != null) S[n] += dt;
    S.manos = B.mano && B.who === p.i ? (S.manos || 0) + dt : 0;   // la portera no se queda el balón para siempre
    if (S.manos > 8) pasa(true);
    if (conmigo()) S.tuvo = GAME.t;
    if (saco()) coloca(p, q, dt);
    else if (!alPase(p, q, dt)) corre(p, q, dt);
    p.pide = Math.max(p.pide, S.pide -= dt);
    lleva(p);
  }
  const vuelve = (p, h, v, dt) => { p.h += clamp(angDiff(p.h, h), -v * dt, v * dt); };
  function coloca(p, q, dt) {   // para sacar: va sola al balón y desde ahí apunta
    const d = PARTIDO.di(p, B.u, B.v), h = Math.atan2(B.v - p.v, B.u - p.u);
    if (d > 1) {
      vuelve(p, h, 9, dt);
      p.sp = lerp(p.sp, 6, clamp(dt * 6, 0, 1));
      p.u += Math.cos(h) * Math.min(d - 0.6, p.sp * dt);
      p.v += Math.sin(h) * Math.min(d - 0.6, p.sp * dt);
      return;
    }
    p.sp = 0;
    vuelve(p, q.m > 0.2 ? q.a : M.fase === 'banda' ? Math.atan2(-B.v, 0.01) : M.fase === 'corner' ? Math.atan2(-B.v, -p.s * 6) : p.s > 0 ? 0 : Math.PI, 6, dt);
    p.u += (B.u - Math.cos(p.h) * 0.5 - p.u) * clamp(dt * 7, 0, 1);
    p.v += (B.v - Math.sin(p.h) * 0.5 - p.v) * clamp(dt * 7, 0, 1);
  }
  function corre(p, q, dt) {
    const con = B.who === p.i, quieta = p.stun > 0 || p.act === 4 || (p.act === 8 && B.mano), rapido = S.corre && p.ener > 0.04 && q.m > 0.5;
    let max = 0;
    p.ener = clamp(p.ener + (rapido ? -0.13 : 0.11) * dt, 0, 1);
    if (q.m > 0.12 && !quieta) {
      max = rapido ? (con ? 6.4 : 7.1) : (con ? 4.9 : 5.3) * Math.min(1, q.m * 1.1);
      if (Math.abs(angDiff(p.h, q.a)) > 1.6) max *= 0.45;   // para darse la vuelta, frena
      vuelve(p, q.a, con ? (p.sp > 5 ? 5.2 : 7.5) : 9, dt);
    } else if (!con && p.sp < 0.6 && !quieta) vuelve(p, Math.atan2(B.v - p.v, B.u - p.u), 6, dt);
    p.sp = Math.max(0, p.sp + clamp(max - p.sp, -14 * dt, (p.sp < 3 ? 13 : 7) * dt));
    p.u += Math.cos(p.h) * p.sp * dt;
    p.v += Math.sin(p.h) * p.sp * dt;
    if (M.fase === 'saque' && p.u * p.s > -0.5) p.u += (-0.5 * p.s - p.u) * clamp(dt * 8, 0, 1);   // hasta que saquen, en su campo
  }
  function lleva(p) {   // el jugador va donde su futbolista: así el mapa y los demás lo ven en su sitio
    [R.x, R.z] = aMundo(p.u, p.v);
    Object.assign(R, { y: CAMPO.Y, h: p.h + CAMPO.AN, v: p.sp, turn: 0, yr: 0, yaw: Math.PI / 2 });
    Object.assign(WK, { sp: p.sp, gait: p.gait, cr: 0 });
    RIDER.pos.set(R.x, 0, R.z);
    RIDER.vel.set(0, 0, 0);
    RIDER.edge = 0;
    RIDER.state = 'walk';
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
    body.visible = false;   // en su lugar está la futbolista
  }
  // la cámara: detrás de tu equipo, hacia la portería contraria. Se aleja para que se vea el balón
  const cu = V3(), cl = V3();
  function camara(dt) {
    const p = yo(), v = camera.aspect < 1, fov = v ? 66 : 52, d = PARTIDO.di(p, B.u, B.v), D = clamp(9.5 + d * 0.42, 10, 25) * (v ? 1.35 : 1);
    // mira entre la tuya y el balón, sin perderla de vista; junto a una raya, un poco hacia dentro: así se ve el área desde el córner
    const mu = clamp((B.u - p.u) * 0.45, -5, 6), mv = v || saco() ? 3 : 7;
    const fu = p.s * clamp(p.s * (p.u + mu), p.s * p.u - 6, L - 9), fv = clamp(p.v + clamp((B.v - p.v) * 0.45, -mv, mv), Math.min(-W + 10, p.v + mv),
      Math.max(W - 10, p.v - mv));
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    // gira hacia el lado al que corres; el círculo sigue mandando igual: arriba es siempre la portería contraria
    const base = p.s > 0 ? 0 : Math.PI, giro = 0.78 * Math.sin(angDiff(base, p.h)) * (saco() ? 0.5 : clamp(p.sp / 4, 0, 1));
    S.giro = WK.look ? lerp(S.giro || 0, giro, amort(dt, 2.4)) : giro;
    const fx = Math.cos(base + S.giro), fy = Math.sin(base + S.giro);
    const [x, z] = aMundo(fu - fx * D * 0.84, clamp(fv - fy * D * 0.84, -W - 3, W + 3)), [a, b] = aMundo(fu + fx * 4.5, fv + fy * 4.5);
    cu.set(x, CAMPO.Y + D * 0.5, z);
    cl.set(a, CAMPO.Y + 0.6, b);
    if (!WK.look || CAM.pos.distanceTo(cu) > 45) {
      CAM.pos.copy(cu);
      WK.look = cl.clone();
    }
    CAM.pos.lerp(cu, amort(dt, 3.6));
    WK.look.lerp(cl, amort(dt, 4.6));
    camera.position.copy(CAM.pos);
    camera.lookAt(WK.look);
  }
  const min = s => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
  const LET = { banda: 'saque de banda', corner: 'córner', puerta: 'saque de puerta', saque: 'saque de centro' };
  function marcador() {
    const p = yo(), con = conmigo(), sue = !p.por && B.who < 0 && PARTIDO.di(p, B.u, B.v) < 1.9, [, a, t, b] = mar.children;
    $('spd').innerHTML = `${p.dor}<em>${p.nom.toUpperCase()}</em>`;
    puntos();
    marca('', 'CAMPO DE FÚTBOL');
    pon(a, M.g[0]);
    pon(b, M.g[1]);
    pon(t, `${M.parte}ª ${min(M.reloj)}`);
    if (M.parte !== S.parte) {   // en la segunda se ataca hacia el otro lado: la cámara se da la vuelta
      S.parte = M.parte;
      WK.look = null;
    }
    pon(bn.tiro.lastChild, con || sue ? 'Tirar' : p.por ? 'Parar' : 'Robar');
    pon(bn.pase.lastChild, con ? 'Pasar' : 'Pedir');
    pon(bn.corre.lastChild, 'Correr');
    pon(bn.cambia.lastChild, con ? 'Pase elevado' : 'Cambiar');
    if (con !== S.con) {
      S.con = con;
      bn.cambia.firstChild.outerHTML = ICO.svg(con ? 'arrow-up-right' : 'refresh');
      bn.pase.firstChild.outerHTML = ICO.svg(con ? 'arrow-right' : 'hand-stop');
    }
    bn.tiro.style.setProperty('--c', S.tiro != null ? clamp(S.tiro / CARGA, 0, 1).toFixed(2) : 0);
    bn.corre.style.setProperty('--c', p.ener.toFixed(2));
    if (M.fase !== S.era) {
      S.era = M.fase;
      avisa(p);
    }
  }
  function avisa(p) {   // lo que va pasando
    const g = P[M.gola], d = (M.g[0] - M.g[1]) * (p.eq ? -1 : 1), res = `${M.g[0]} - ${M.g[1]}`;
    if (M.fase === 'gol') {
      const suyo = g && g.eq !== M.eq;
      say(`¡GOL!<small>${suyo ? `${g.nom.toLowerCase()} ${g.dor} · ` : ''}${eqN(1 - M.eq)} · ${res}</small>`, M.eq === p.eq ? 'info' : 'clean', 3.4);
      if (suyo && M.gola === S.i) R.score += 300;
    } else if (M.fase === 'fin') {
      if (d > 0) R.score += 500;
      say(`${d > 0 ? '¡HABÉIS GANADO!' : d < 0 ? 'HABÉIS PERDIDO' : 'EMPATE'}<small>${res} · enseguida empieza otro</small>`, d < 0 ? 'info' : 'clean', 5);
    } else if (M.fase === 'descanso') say(`DESCANSO<small>${res} · cambio de campo</small>`, 'clean', 4);
    else if (LET[M.fase]) msg(M.quien === S.i ? `${LET[M.fase].toUpperCase()}: SACAS TÚ` : `${LET[M.fase]} · ${eqN(M.eq)}`, 2);
  }

  // =====================================================================================
  //  CADA FOTOGRAMA
  // =====================================================================================
  const bot = document.createElement('button'), VER = IS_MOBILE ? 170 : 260;
  bot.id = 'bFut';
  bot.textContent = 'JUGAR AL FÚTBOL';
  bot.addEventListener('click', abre);
  hud.append(bot);
  let c = 0;
  function tick(dt, t) {
    const d = Math.hypot(camera.position.x - SOLAR.x, camera.position.z - SOLAR.z);
    if (S.on && (WK.ph !== 'futbol' || R.state !== 'walk' || !GAME.running)) deja();
    if (d < VER + 90) CAMPO.carga();
    if (c++ % 10 === 0) bot.style.display = !S.on && GAME.running && R.state === 'walk' && WK.ph === 'free' && enCampo(R.x, R.z, 5) ? 'block' : 'none';
    if (!S.on && d > VER) return;
    FUTSALA.recibe(dt);
    PARTIDO.paso(dt);
    S.el = null;
    if (S.on) {
      lleva(yo());
      if (B.who === S.i) {
        const q = apunta(), r = PARTIDO.receptora(yo(), q.m > 0.2 ? q.a : yo().h, false);
        S.el = r && r.q;
      }
    }
    CAMPO.marcador(M.g[0], M.g[1], min(M.reloj));
    FIGFUT.pinta(dt, t, S.on ? yo() : null, S.el);
    FUTSALA.tapa();
  }
  return { S, tick, entra, sal, abre, llega, net: FUTSALA.net, paso, ponlo, camara, marcador, pulsa, yo, conmigo };
})();
window.__FUT = FUT;
PLACES.push(['Campo de fútbol', ...CAMPO.aMundo(0, -CAMPO.W - 1.6), FUT.llega]);
bigEl.querySelector('.bmP').insertAdjacentHTML('beforeend', `<button data-i="${PLACES.length - 1}">Campo de fútbol</button>`);
ACT.futbol = {   // su ficha (actividades.js)
  paso: FUT.paso, pon: FUT.ponlo, camara: FUT.camara, marcador: FUT.marcador, mando: 'MOVER', bajar: 'SALIR', accion: '', musica: 'pie', sinMaterial: true,
};
