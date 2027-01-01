'use strict';
// =====================================================================================
//  APRENDER: un tutorial corto y opcional por deporte. Una frase, el mando iluminado, un dedo que enseña el gesto y una barra que se llena
// =====================================================================================
//  - Se entra desde Actividades («Aprender») o desde la tarjeta que sale la primera vez que coges un deporte. «Salir» está siempre a la vista.
//  - Cada paso solo dice qué parte lleva hecha, de 0 a 1 (p); al llegar a 1 pasa al siguiente. No para la partida ni cambia nada para los demás.
//  - Si te atascas sale una pista, y luego «Saltar paso». Lo que ya se ha aprendido se guarda en el móvil de cada uno.
//  Para añadir un deporte: una entrada en CURSOS. Paso: t (título), x (qué hacer), m (mando iluminado), g (gesto del dedo), p(c, dt), r (pista);
//  y, si el paso es en otro sitio, va() te lleva.
const APRENDER = (() => {
  const CLAVE = 'playa-aprender', PISTA = 16, SALTA = 32;
  const S = { on: null, i: 0, hechos: {} };
  let c = {}, D = null, ofrece = null, fin = 0;
  try { S.hechos = JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch (e) { /* en privado no deja leer */ }
  const guarda = () => { try { localStorage.setItem(CLAVE, JSON.stringify(S.hechos)); } catch (e) { /* ni guardar */ } };

  // lo que se repite en los pasos: sumar segundos haciendo algo, contar veces y mirar el último salto
  const suma = (c, dt, si, seg) => { if (si) c.a = (c.a || 0) + dt; return (c.a || 0) / seg; };
  const salto = (c, f) => { if (c.u === undefined) c.u = SALTO.ultimo; return SALTO.ultimo !== c.u && SALTO.ultimo && f(SALTO.ultimo) ? 1 : 0; };
  const lleva = re => u => u.como !== 'caida' && u.N.some(n => re.test(n));
  const lado = () => { const v = Math.cos(R.h) * WIND.E0.x + Math.sin(R.h) * WIND.E0.z; return Math.abs(v) > 0.35 ? Math.sign(v) : 0; };
  const cambia = c => {
    const s = lado(); if (!c.s && s) c.s = s;
    return s && c.s && s !== c.s ? RUMBO.acuerdo() > 0.6 ? 1 : 0.6 : 0;
  };
  const tubo = () => R.sw || {};
  const W = () => __TW.RIDER;
  const VERDE = { t: 'Salta', x: 'Mantén SALTO y suéltalo cuando se ponga verde', m: 'bJump', g: 'mantiene', r: 'Coge velocidad antes: con la cometa en lo verde',
    p: c => salto(c, u => u.verde) };
  const CAER = { t: 'Cae perfecto', x: 'Salta y, al bajar, tira de la barra cuando se ilumine', m: 'stL', g: 'abajo', r: 'Tira de la barra hacia abajo justo antes del agua',
    p: c => salto(c, u => u.como === 'perfecto') };
  const GIRO = { t: 'Da una vuelta', x: 'En el aire: empuja el círculo hacia arriba y da la vuelta sola', m: 'stR', g: 'arriba', r: 'Salta alto y empuja nada más despegar',
    p: c => salto(c, lleva(/Roll|180|360|540|720/)) };
  const AGARRE = { t: 'Agarra la tabla', x: 'En el aire: mantén AGARRE y suéltalo antes de caer', m: 'bAg', g: 'mantiene', r: 'Aguanta el botón medio segundo como mínimo',
    p: c => salto(c, lleva(/Indy|Nose|Tail|Melon|Stale/)) };

  // los trucos del kite: todos en el círculo, y la barra elige la versión (circulo.js)
  const RALEY = { t: 'Haz un raley', x: 'En el aire: empuja el círculo hacia delante', m: 'stR', g: 'arriba',
    r: 'Salta alto y empuja nada más despegar', p: c => salto(c, lleva(/Raley|Judge|S-Loop/)) };
  const PASE = { t: 'Handle pass', x: 'En el aire: empuja el círculo hacia atrás', m: 'stR', g: 'abajo',
    r: 'Necesita más altura: suelta SALTO en lo verde', p: c => salto(c, lleva(/313|Front Mobe|KGB/)) };
  const TABLA = { t: 'Pásate la tabla', x: 'En el aire: el círculo a un lado', m: 'stR', g: 'lados',
    r: 'Con un toque basta: se la pasa y se la calza', p: c => salto(c, lleva(/espalda|Superman|aire|Board/)) };
  const LOOP = { t: 'Con kiteloop', x: 'En el aire: gira la barra a un lado y empuja el círculo', m: 'dos', g: '',
    r: 'Los nombres del círculo cambian al mover la barra: tirada es en potencia', p: c => salto(c, lleva(/loop|KGB/i)) };

  const BAJASUBE = { t: 'Baja y sube', x: 'Círculo abajo para coger velocidad y arriba para volver a subir', m: 'stL', g: 'altos', r: 'Bajando se corre, subiendo se frena',
    p: c => { const q = tubo(); if (q.th < -0.35) c.b = 1; if (c.b && q.th > 0.3) c.s = 1; return (c.b ? 0.5 : 0) + (c.s ? 0.5 : 0); } };

  const CURSOS = {
    kite: { n: 'Kite', ico: 'kite', va: () => alMar('kite'), es: () => navega('kite'), pasos: [
      { t: 'Mueve la cometa', x: 'Lleva la barra a un lado y a otro', m: 'stL', g: 'lados', r: 'Pon el dedo en la barra de la izquierda y deslízalo',
        p: (c, dt) => { const x = barra(); if (x > 0.4) c.d = 1; if (x < -0.4) c.i = 1; return suma(c, dt, Math.abs(x) > 0.4, 2) + (c.d && c.i ? 0.5 : 0); } },
      { t: 'Lleva la tabla', x: 'Señala con el círculo hacia dónde quieres ir', m: 'stR', g: 'rodea', r: 'La zona roja es contra el viento: por ahí no se avanza',
        p: (c, dt) => suma(c, dt, RUMBO.sujeta() && R.v > 2, 2) },
      { t: 'Coge velocidad', x: 'Pon la cometa en la zona verde del dibujo', m: 'ventana', g: '', r: 'Mueve la barra hasta que el punto se ponga verde',
        p: (c, dt) => suma(c, dt, RUMBO.acuerdo() > 0.7 && R.v > 5, 2.5) },
      { t: 'Cambia de lado', x: 'Gira la tabla al otro lado y cruza la cometa con la barra', m: 'dos', g: '', r: 'Las dos cosas casi a la vez, y no pierdes velocidad', p: cambia },
      VERDE, CAER, RALEY, PASE, TABLA, LOOP] },
    wing: { n: 'Wing', ico: 'wing', va: () => alMar('wing'), es: () => navega('wing'), pasos: [
      { t: 'Vuela', x: 'Pulsa PUMP varias veces hasta despegar del agua', m: 'bJump', g: 'pulsa', r: 'Mantén el ala en la zona verde del dibujo',
        p: (c, dt) => suma(c, dt, R.foilOn && c.t > 3, 1.5) },
      { t: 'Lleva la tabla', x: 'Señala con el círculo hacia dónde quieres ir', m: 'stR', g: 'rodea', r: 'La zona roja es contra el viento: por ahí no se avanza',
        p: (c, dt) => suma(c, dt, RUMBO.sujeta() && R.v > 2, 2) },
      { t: 'Cambia de lado', x: 'Gira la tabla al otro lado y cruza el ala con la barra', m: 'dos', g: '', r: 'Las dos cosas casi a la vez', p: cambia },
      { ...VERDE, r: 'Volando o rápido, el botón PUMP pasa a SALTO' }, CAER, GIRO] },
    surf: { n: 'Surf', ico: 'surf', va: () => { ponSurf(); toWaves(false); }, es: () => surfB() && R.state === 'ride', pasos: [
      { t: 'Coge la ola', x: 'Rema hacia la playa, por delante de la ola', m: 'stL', g: 'arriba', r: 'Si se te escapa, Actividades → A las olas', p: () => R.sw ? 1 : 0 },
      BAJASUBE,
      { t: 'Vuela', x: 'Mantén SALTO y suéltalo', m: 'bJump', g: 'mantiene', r: 'Baja y sube antes: con el turbo lleno se salta más alto',
        p: c => { if (tubo().air) c.v = 1; return c.v ? 1 : 0; } },
      { t: 'Da una vuelta', x: 'En el aire: mantén el círculo a un lado y suelta en lo verde', m: 'stL', g: 'lados', r: 'Suelta un poco antes de ir derecho',
        p: () => /180|360|540|FLIP/.test(tubo().last || '') && !/DERRAPANDO|SNAP|ENTRY/.test(tubo().last) ? 1 : 0 },
      { t: 'Métete en el tubo', x: 'Círculo hacia la espuma hasta que la ola te tape', m: 'stL', g: 'lados', r: 'Dentro: arriba para salir, abajo para aguantar',
        p: () => clamp((tubo().tt || 0) / 1.5, 0, 1) }] },
    sup: { n: 'Pádel surf', ico: 'sup', va: () => alMar('sup'), es: () => GAME.mode === 'sup' && !surfB() && !foilE() && R.state === 'ride', pasos: [
      { t: 'Rema', x: 'Círculo hacia arriba', m: 'stL', g: 'arriba', r: 'Mantén el dedo arriba, sin soltar', p: (c, dt) => suma(c, dt, IN.L.y > 0.4 || IN.kb.KeyW, 2) },
      { t: 'Gira', x: 'Círculo a un lado y a otro', m: 'stL', g: 'lados', r: 'Primero a un lado y luego al otro',
        p: (c, dt) => { const x = IN.L.x + (IN.kb.KeyD ? 1 : 0) - (IN.kb.KeyA ? 1 : 0); if (x > 0.4) c.d = 1; if (x < -0.4) c.i = 1; return (c.d ? 0.5 : 0) + (c.i ? 0.5 : 0); } },
      { t: 'Rema fuerte', x: 'Mantén SPRINT mientras remas', m: 'bJump', g: 'mantiene', r: 'Las dos manos a la vez: círculo y botón',
        p: (c, dt) => suma(c, dt, (IN.btn.jump || IN.kb.Space) && (R.padK || 0) > 0.2, 1.5) },
      { t: 'Coge una ola', x: 'Rema hacia la playa, por delante de la ola', m: 'stL', g: 'arriba', r: 'Si se te escapa, Actividades → A las olas', va: () => toWaves(false), p: () => R.sw ? 1 : 0 },
      { ...BAJASUBE },
      { t: 'Gira con el remo', x: 'En la ola: mantén REMO y señala hacia el otro lado', m: 'bJump', g: 'mantiene', r: 'Con el remo dentro, la tabla gira cerrada',
        p: (c, dt) => suma(c, dt, tubo().pala && Math.abs(tubo().om) > 0.8, 0.5) }] },
    efoil: { n: 'Electrofoil', ico: 'efoil', va: () => alMar('efoil'), es: () => foilE() && R.state === 'ride', pasos: [
      { t: 'Despega', x: 'Mantén GAS hasta salir del agua', m: 'bJump', g: 'mantiene', r: 'Tarda un par de segundos en coger velocidad', p: (c, dt) => suma(c, dt, R.foil > 0.9, 1) },
      { t: 'Gira volando', x: 'Con GAS, círculo a un lado y a otro', m: 'dos', g: '', r: 'La tabla se tumba en la curva',
        p: c => { if (R.foil > 0.6) { if (R.yr > 0.35) c.d = 1; if (R.yr < -0.35) c.i = 1; } return (c.d ? 0.5 : 0) + (c.i ? 0.5 : 0); } },
      { t: 'Surfea sin gas', x: 'En la ola, suelta el gas: te lleva ella', m: 'stL', g: 'lados', r: 'Ve hacia la playa por delante de la ola', va: () => toWaves(false),
        p: (c, dt) => suma(c, dt, R.surf > 0.6 && EFOIL.S.gas < 0.1, 2) }] },
    cross: { n: 'Motocross', ico: 'motorbike', va: () => enMoto(), es: () => WK.ph === 'drive' && !!CAR.K.cross, espera: 45, pasos: [
      { t: 'Arranca', x: 'Mantén pisado el acelerador y gira con la palanca', m: 'pGas', g: 'mantiene', r: 'Sigue la pista: las flechas amarillas marcan las curvas',
        p: (c, dt) => suma(c, dt, CAR.v > 6, 2) },
      { t: 'Salta', x: 'Coge velocidad y pasa por encima de una rampa', m: 'pGas', g: 'mantiene', r: 'Las rampas tienen banderas a los lados',
        p: c => brinca(c, u => u.met > 7) },
      { t: 'Impulso', x: 'Antes de la rampa mantén IMPULSO, y suéltalo en el borde', m: 'mCab', g: 'mantiene', r: 'Te encoges y saltas al soltar: hazlo cuando ponga ¡Suelta!',
        p: c => brinca(c, u => u.imp > 0.3) },
      { t: 'Mortal', x: 'Salta con IMPULSO y, en el aire, palanca atrás. Suelta antes de acabar la vuelta', m: 'mVol', g: 'abajo',
        r: 'La moto pequeña es la tuya: verde es como hay que caer. Para frenarla, palanca al otro lado',
        p: c => brinca(c, u => u.N.some(n => /flip/.test(n))) },
      { t: 'Truco', x: 'En el aire: mantén TRUCO y suelta antes de caer', m: 'mCab', g: 'mantiene', r: 'Desliza arriba o abajo para hacer otros',
        p: c => brinca(c, u => u.N.some(n => /Superman|manos|Nac/.test(n))) }] },
    // al subir a la barca sale su menú: el tutorial elige él «Hacer wake», que es a lo que se viene
    wake: { n: 'Wake', ico: 'wake', va: () => EQUIPO.ve('wake', R.x, R.z), es: () => __TW.on.v && __TW.on.mode === 'wake', espera: 25,
      prepara: () => { const b = __TW.on.v && __TW.on.mode === 'menu' && !c.p && document.querySelector('.btn[data-a="wake"]'); if (b) { c.p = 1; b.click(); } }, pasos: [
      { t: 'De lado a lado', x: 'Círculo izquierdo a un lado y luego al otro', m: 'w_stL', g: 'lados', r: 'Cruza la estela de la barca',
        p: c => { const y = W().pos && IN_W().L.x; if (y > 0.4) c.d = 1; if (y < -0.4) c.i = 1; return (c.d ? 0.5 : 0) + (c.i ? 0.5 : 0); } },
      { t: 'Salta', x: 'Mantén el centro del círculo derecho y suelta', m: 'w_stR', g: 'mantiene', r: 'En lo alto de la estela se salta mucho más',
        p: c => { if (W().state === 'air' && W().air && W().air.t > 0.25) c.v = 1; return c.v && W().state === 'ride' ? 1 : 0; } },
      { t: 'Da una vuelta', x: 'En el aire: mantén el círculo arriba o a un lado y suelta en lo verde', m: 'w_stR', g: 'arriba', r: 'Salta desde la estela para tener tiempo',
        p: c => { const a = W().air; if (a) c.g = Math.max(Math.abs(a.spin), Math.abs(a.flip)) > 2.6; else if (c.g && W().state === 'ride') return 1; else c.g = false; return 0; } }] },
  };
  const IN_W = () => __TW.IN;
  const barra = () => IN.L.x + (IN.kb.KeyD ? 1 : 0) - (IN.kb.KeyA ? 1 : 0);
  const navega = m => GAME.mode === m && R.state !== 'walk';
  function alMar(m) {   // mar abierto y tranquilo, lejos de la gente
    if (m === 'efoil') { if (!isFoilE(GEAR.sb)) setSup(EFOIL.IDS[0]); m = 'sup'; } else if (m === 'sup' && sinRemo(GEAR.sb)) setSup('menta');
    setMode(m);
    const q = nearestSpot(m === 'sup' ? 900 : 1400, m === 'sup' ? -420 : -1500, seaOK, 3000); if (q) sailAt(...q);
    if (m === 'wing') { R.v = 1; R.foilOn = false; R.foil = 0; }   // parado en el agua: despegar es el primer paso
  }
  // la moto: una que esté libre, pasada la salida del circuito, y ya subido
  const brinca = (c, f) => { const u = MOTOX.ultimo; if (c.u === undefined) c.u = u; return u && u !== c.u && u.como !== 'caida' && f(u) ? 1 : 0; };
  function enMoto() {
    const m = MOTOX.L.find(m => !m.who) || MOTOX.L[0], [x, z, h] = TRAZO.punto(8); landAt(MOTOX.L[0].home.x - 1.6, MOTOX.L[0].home.z + 2.2); if (m.who) return;
    Object.assign(m, { x, z, h, vh: h, v: 0, used: true, seat: 1, off: false, hb: 0, npc: 0, n: (m.n || 0) + 1 }); MOTOX.quita(m); CAR = m; WK.cy = h; setPh('drive');
    camera.position.set(x - Math.cos(h) * 5, groundH(x, z) + 2, z - Math.sin(h) * 5); WK.look = null;   // la cámara, ya detrás: si no, cruza los árboles
  }
  function ponSurf() { if (!isSurf(GEAR.sb)) setSup('s_fina'); setMode('sup'); }

  // ---- la tarjeta: sirve para ofrecerlo y para los pasos
  function monta() {
    const e = document.createElement('div'); e.id = 'aprende'; e.hidden = true; e.setAttribute('role', 'status');
    e.innerHTML = '<div class="ti"><i></i><b></b><button class="no"></button></div><span></span><small></small><div class="ba"><i></i></div><button class="si"></button>';
    document.body.appendChild(e); const q = s => e.querySelector(s), dedo = document.createElement('div'); dedo.id = 'dedo'; dedo.hidden = true; document.body.appendChild(dedo);
    D = { e, n: q('.ti i'), t: q('b'), no: q('.no'), x: q('span'), r: q('small'), ba: q('.ba i'), si: q('.si'), dedo, m: [] };
    for (const b of [D.no, D.si]) for (const t of ['pointerdown', 'pointerup']) b.addEventListener(t, v => v.stopPropagation());
    D.no.onclick = () => { D.no.blur(); const k = ofrece || S.on; if (k) marca(k); ofrece = null; para(); };   // quien sale ya sabe que está: no se le vuelve a ofrecer
    D.si.onclick = () => { D.si.blur(); if (ofrece) { const k = ofrece; ofrece = null; marca(k); empieza(k); } else if (S.on) pasa(true); };
  }
  const marca = (k, v = 1) => { S.hechos[k] = Math.max(S.hechos[k] || 0, v); guarda(); pinta(); };
  const luz = L => { for (const m of D.m) m.classList.remove('luz'); D.m = L.map(i => $(i)).filter(Boolean); for (const m of D.m) m.classList.add('luz'); };
  function pon(n, t, x, r, no, si) {
    D.n.textContent = n; D.t.textContent = t; D.x.textContent = x; D.r.textContent = r; D.no.textContent = no; D.si.textContent = si; D.si.hidden = !si; D.e.hidden = false;
  }
  function empieza(k) { if (PARTIDA.quieto()) return; S.on = k; S.i = 0; c = {}; fin = 0; ofrece = null; paso(); }
  function paso() {
    const P = CURSOS[S.on].pasos, q = P[S.i]; c = { t: 0 }; if (q.va) q.va();
    pon(S.i + 1 + '/' + P.length, q.t, q.x, '', 'Salir', ''); D.e.className = ''; D.ba.style.width = '0%'; luz(q.m === 'dos' ? ['stL', 'stR'] : [q.m]);
  }
  function pasa(saltado) {
    const P = CURSOS[S.on].pasos; if (!saltado) { D.e.className = 'bien'; sfxThump(520, 0.18, 0.12); }
    if (++S.i < P.length) { if (saltado) paso(); else fin = 0.9; return; }
    const k = S.on; marca(k, 2); S.on = null; luz([]); D.dedo.hidden = true;
    pon('✓', '¡Ya sabes ' + CURSOS[k].n.toLowerCase() + '!', 'Lo tienes siempre en Actividades', '', 'Cerrar', ''); D.e.className = 'bien'; D.ba.style.width = '100%'; fin = 3;
  }
  function para() { S.on = null; c = {}; fin = 0; if (D) { D.e.hidden = true; D.dedo.hidden = true; luz([]); } }

  // el dedo que enseña el gesto, encima del mando
  function gesto(q) {
    const m = D.m[0], ve = q && q.g && m && c.t > 0.6 && !usando(q); if (D.dedo.hidden === !!ve) D.dedo.hidden = !ve; if (!ve) return;
    const b = m.getBoundingClientRect(); if (!b.width) { D.dedo.hidden = true; return; }
    const k = q.g + Math.round(b.left) + ',' + Math.round(b.top); if (D.k === k) return; D.k = k;
    D.dedo.className = q.g; D.dedo.style.left = b.left + b.width / 2 + 'px'; D.dedo.style.top = b.top + b.height / 2 + 'px';
  }
  const usando = q => q.m === 'stL' ? IN.L.on : q.m === 'stR' ? IN.R.on : q.m === 'bJump' ? !!IN.btn.jump : q.m === 'pGas' ? !!IN.btn.gas
    : q.m === 'mCab' ? !!IN.btn.caba : q.m === 'mVol' ? Math.abs(IN.L.x) + Math.abs(IN.L.y) > 0.1 : false;

  function tick(dt) {
    if (!D) monta();
    if (GAME.paused || !GAME.running) { if (D.e.style.visibility !== 'hidden') D.e.style.visibility = D.dedo.style.visibility = 'hidden'; return; }
    if (D.e.style.visibility) D.e.style.visibility = D.dedo.style.visibility = '';
    if (!S.on) {
      if (fin > 0 && (fin -= dt) <= 0) para();
      if (!fin) mira(dt); return;
    }
    const K = CURSOS[S.on], q = K.pasos[S.i];
    if (fin > 0) { if ((fin -= dt) <= 0) { fin = 0; paso(); } return; }
    if (!K.es()) { c.f = (c.f || 0) + dt; if (K.prepara) K.prepara(); if (c.f > (K.espera || 12)) para(); gesto(null); return; }   // se ha ido a otra cosa
    c.f = 0; c.t += dt; let v = 0; try { v = clamp(q.p(c, dt) || 0, 0, 1); } catch (e) { v = 0; }
    D.ba.style.width = Math.round(v * 100) + '%'; gesto(q);
    if (c.t > PISTA && !D.r.textContent) D.r.textContent = q.r;
    if (c.t > SALTA && D.si.hidden) { D.si.textContent = 'Saltar paso'; D.si.hidden = false; }
    if (v >= 1) pasa();
  }
  // la primera vez que coges un deporte, lo ofrece; si no lo tocas, se va solo y no insiste
  let tm = 0, visto = '';
  function mira(dt) {
    const k = Object.keys(CURSOS).find(k => CURSOS[k].es() && !(R.leave > 0)) || '';
    if (k !== visto) { visto = k; tm = 0; if (ofrece) { ofrece = null; para(); } }
    if (!k || S.hechos[k]) return;
    tm += dt; if (tm > 1.5 && !ofrece) { ofrece = k; pon('', '¿Primera vez en ' + CURSOS[k].n.toLowerCase() + '?', 'Te enseño en un minuto', '', 'Ahora no', 'Aprender'); D.e.className = 'ofrece'; }
    if (tm > 16 && ofrece) { marca(ofrece); ofrece = null; para(); }
  }

  // ---- en la pantalla Actividades
  let fila = null;
  function pinta() { if (fila) for (const b of fila.querySelectorAll('button')) b.classList.toggle('ya', S.hechos[b.dataset.k] === 2); }
  function enActividades() {
    const caja = $('destinos').querySelector('.acts'); fila = document.createElement('div'); fila.className = 'acts apr';
    fila.innerHTML = Object.keys(CURSOS).map(k => `<button data-k="${k}">${ICO.svg(CURSOS[k].ico)}${CURSOS[k].n}</button>`).join('');
    const h = document.createElement('h3'); h.textContent = 'Aprender'; caja.after(h, fila); pinta();
    fila.addEventListener('click', e => { const b = e.target.closest('button'); if (b) ve(b.dataset.k); });
  }
  function ve(k) { EQUIPO.dentro(() => { para(); CURSOS[k].va(); empieza(k); }); }
  enActividades();
  return Object.assign(S, { tick, ve, para, empieza, CURSOS });
})();
