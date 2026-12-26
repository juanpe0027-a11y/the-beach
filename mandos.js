'use strict';
// =====================================================================================
//  LOS MANDOS de lo que se conduce: un pulgar dirige (volante) y el otro hace cosas (pedales, palanca del motor, soltar la vela).
//  Antes eran dos círculos para todo. Ahora, para mirar, se desliza el dedo por la mitad derecha de la pantalla.
//    ped   coches, quads y motos: volante, acelerador y freno (parado, el freno es la marcha atrás). En las de motocross, el volante es una palanca
//    pal   barcas y velero a motor: timón y una palanca que se queda donde la dejas
//    vela  velero con las velas izadas: timón y soltar la vela, que es lo que lo frena
//    cana  pescando: el círculo de apuntar y LANZAR, como siempre
//    mira  de pasajero: no hay nada que llevar, solo mirar
//  Aquí se dibujan y se apuntan en IN; quien mueve cada cosa sigue siendo su archivo (jeep.js, moto.js, velero.js, pesca.js, wake.js).
//  Los estilos, en menus.css. Kite, wing, surf, wake y a pie no pasan por aquí.
// =====================================================================================
const MANDOS = (() => {
  const hud = $('hud');
  // un pedal de metal con tacos de goma, colgado de su brazo
  function pedal(q, w, h, tacos) {
    const goma = ([x, y, a, b]) => `<rect x="${x}" y="${y}" width="${a}" height="${b}" rx="${Math.min(a, b) / 2}" fill="url(#mg${q})"/>`;
    return `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true"><defs>
      <linearGradient id="mm${q}" x2="1" y2="1">
        <stop stop-color="#f4f7f9"/><stop offset=".45" stop-color="#aeb9c1"/>
        <stop offset="1" stop-color="#6d7a84"/></linearGradient>
      <linearGradient id="mg${q}" x2="0" y2="1"><stop stop-color="#39424a"/><stop offset="1" stop-color="#14191e"/></linearGradient></defs>
      <rect x="${w / 2 - 9}" width="18" height="34" rx="5" fill="#56626b"/>
      <rect x="3" y="16" width="${w - 6}" height="${h - 20}" rx="15" fill="url(#mm${q})" stroke="#fff" stroke-width="2"/>${tacos.map(goma).join('')}</svg>`;
  }
  const crea = (tipo, id, dentro) => {
    const e = document.createElement(tipo);
    e.id = id;
    e.className = 'mando';
    e.innerHTML = dentro;
    hud.append(e);
    return e;
  };
  const vol = crea('div', 'mVol', `<span></span><b>‹</b><b>›</b><i>${ICO.svg('steering-wheel')}</i>`),
    gas = crea(
      'button',
      'pGas',
      pedal(
        'a',
        88,
        172,
        [0, 1, 2, 3, 4, 5].map(n => [15, 32 + n * 20, 58, 12]),
      ) + '<b>Acelerar</b>',
    ),
    fre = crea(
      'button',
      'pFre',
      pedal(
        'f',
        116,
        122,
        [0, 1, 2, 3].map(n => [16 + n * 23, 31, 15, 68]),
      ) + '<b>Frenar</b>',
    ),
    cab = crea('button', 'mCab', ICO.svg('salto') + 'Caballito'),
    vela = crea('button', 'mVela', ICO.svg('hand-stop') + 'Soltar vela'),
    pal = crea('button', 'mPal', '<span>Avante</span><span>Parado</span><span>Atrás</span><i></i>');
  pal.setAttribute('aria-label', 'Palanca del motor');

  // ---- botones que se mantienen pulsados
  const suelta = [];
  for (const [b, pon] of [
    [gas, v => (IN.btn.gas = v)],
    [fre, v => (IN.btn.jump = v)],
    [cab, v => (IN.btn.caba = v)],
    [vela, v => (IN.btn.vela = v)],
  ]) {
    const off = () => {
      if (!b.classList.contains('on')) return;
      b.classList.remove('on');
      pon(false);
    };
    b.addEventListener('pointerdown', e => {
      e.preventDefault();
      if (GAME.paused) return;
      b.classList.add('on');
      pon(true);
    });
    for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, off);
    b.addEventListener('contextmenu', e => e.preventDefault());
    suelta.push(off);
  }

  // ---- la palanca: lo que marca es el gas que lleva la barca, así que si choca y se para, baja sola
  const L = { v: 0, dedo: null, suya: false };
  pal.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (GAME.paused) return;
    L.dedo = { id: e.pointerId, y: e.clientY, v: L.v };
    pal.setPointerCapture(e.pointerId);
    pal.classList.add('on');
  });
  pal.addEventListener('pointermove', e => {
    if (!L.dedo || L.dedo.id !== e.pointerId) return;
    const v = clamp(L.dedo.v - (e.clientY - L.dedo.y) / (pal.clientHeight / 2 - 30), -1, 1);
    L.v = Math.abs(v) < 0.12 ? 0 : v; // un punto muerto, para poder pararla sin atinar
    L.suya = true;
  });
  const deja = () => {
    L.dedo = null;
    pal.classList.remove('on');
  };
  pal.addEventListener('pointerup', deja);
  pal.addEventListener('pointercancel', deja);
  suelta.push(deja);
  // la barca pregunta: le paso el gas que lleva y sus topes. Devuelve el gas nuevo, o null si manda el teclado (tecla) o no hay nada que cambiar
  function palanca(va, max, min, tecla) {
    if (tecla) L.suya = false;
    else if (L.dedo && L.suya) return L.v > 0 ? L.v * max : -L.v * min;
    if (!L.dedo) L.v = clamp(va > 0 ? va / max : -va / min, -1, 1);
    return L.suya && va < 0 ? va : null; // atrás también se queda puesta
  }

  // ---- qué toca en cada momento
  function modo() {
    if (R.state !== 'walk') return '';
    switch (WK.ph) {
      case 'drive':
        return 'ped';
      case 'pass':
      case 'sled':
      case 'bbuc':
        return 'mira';
      case 'ketch':
        return KET.on.seat || KET.S.anc ? 'mira' : KET.on.sails ? 'vela' : 'pal';
      case 'pesca':
        return PES.on.fish ? 'cana' : PES.on.seat ? 'mira' : 'pal';
      case 'boat':
        return { pilot: 'pal', pass: 'mira' }[__TW.on.mode] || '';
    }
    return '';
  }
  const LLEVA = { ped: 'Girar', pal: 'Timón', vela: 'Timón' };
  let era = '',
    giro = 0;
  function tick() {
    const m = modo();
    if (m !== era) {
      era = m;
      for (const f of suelta) f();
      L.suya = false;
      if (m) hud.dataset.mando = m;
      else delete hud.dataset.mando;
    }
    if (!m) return;
    const cross = m === 'ped' && !!CAR.K.cross, nom = cross ? 'Peso' : LLEVA[m] || '';
    if (vol.firstChild.textContent !== nom) vol.firstChild.textContent = nom;
    if (cross) {   // la palanca de las motos de motocross: en todas direcciones
      const [x, y] = MOTOX.palo();
      vol.lastChild.style.transform = `translate(${(x * 40).toFixed(1)}px, ${(-y * 40).toFixed(1)}px)`;
    } else if (LLEVA[m]) {
      const k = IN.kb,
        x = WK.ph === 'boat' ? M.x : IN.L.x,
        q = clamp(x + (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), -1, 1);
      giro = lerp(giro, q, 0.4);
      vol.lastChild.style.transform = `translateX(${(giro * (vol.clientWidth / 2 - 35)).toFixed(1)}px) rotate(${(giro * 75).toFixed(0)}deg)`;
    }
    if (m === 'pal') pal.lastChild.style.transform = `translateY(${(-L.v * (pal.clientHeight / 2 - 30)).toFixed(1)}px)`;
    if (m === 'ped') {
      const atras = PED.stop && !PED.gas,
        t = atras ? 'Marcha atrás' : 'Frenar';
      if (fre.lastChild.textContent !== t) {
        fre.lastChild.textContent = t;
        fre.classList.toggle('atras', atras);
      }
      gas.classList.toggle('pisa', PED.gas > 0);
      cab.hidden = !(CAR.K.bike && !CAR.K.pie);
      hud.classList.toggle('rapido', Math.abs(CAR.v) > 2.5); // BAJAR solo sale casi parado: así no se toca sin querer
    }
  }

  // ---- SALIR: junta «al puerto» y «al agua», que ocupaban media pantalla. En el velero no hace falta: AL AGUA está a la vista
  $('w_bPort').dataset.a = 'port';
  $('w_bOff').dataset.a = 'off';
  for (const c of [$('pesBar'), document.querySelector('.wbt')]) {
    const s = document.createElement('button'),
      port = c.querySelector('[data-a=port]'),
      off = c.querySelector('[data-a=off]');
    s.textContent = 'SALIR';
    s.className = 'salir';
    c.append(s);
    const pon = v => {
      c.classList.toggle('sale', v);
      s.textContent = v ? 'VOLVER' : 'SALIR';
    };
    // su clic no llega a la barca, que no conoce este botón
    s.addEventListener('click', e => {
      e.stopPropagation();
      pon(!c.classList.contains('sale'));
    });
    c.addEventListener('click', () => pon(false));
    setInterval(() => {
      const uno = !off.hidden && off.textContent === 'BAJAR'; // amarrada: BAJAR y ya está
      c.classList.toggle('uno', uno);
      s.hidden = uno;
      if (c.classList.contains('sale') && (uno || !c.offsetParent)) pon(false);
    }, 200);
  }

  const M = {
    x: 0, // lo que gira el dedo en la barca de wake, que tiene sus propios mandos
    tick,
    modo,
    palanca,
    lleva: () => !!LLEVA[modo()],
    // el dedo sobre el volante: solo cuenta de lado. En las motos, además, hacia delante con el freno pisado es el invertido
    gira(dx, dy) {
      const f = v => (Math.sign(v) * Math.max(0, Math.min(1, Math.abs(v)) - 0.07)) / 0.93;
      if (WK.ph === 'drive' && CAR.K.cross) {   // las de motocross: el peso, en todas direcciones
        const l = Math.max(1, Math.hypot(dx, dy) / 58);
        IN.L.x = f(dx / 58 / l);
        IN.L.y = f(-dy / 58 / l);
        return;
      }
      IN.L.x = f(dx / 70);
      IN.L.y = WK.ph === 'drive' && CAR.K.bike && Math.abs(dy) > 26 ? clamp(-dy / 60, -1, 1) : 0;
    },
  };
  return M;
})();
window.__MAN = MANDOS;
