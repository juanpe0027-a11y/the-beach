'use strict';
// =====================================================================================
//  LOS MANDOS de lo que se conduce: un pulgar dirige (volante) y el otro hace cosas (pedales, palanca del motor, soltar la vela).
//  Antes eran dos círculos para todo. Ahora, para mirar, se desliza el dedo por la mitad derecha de la pantalla.
//    ped   coches, quads y motos: volante y dos botones, acelerar y frenar (parado, el freno es la marcha atrás). En las de motocross, el volante es una palanca
//    pal   barcas y velero a motor: timón y una palanca que se queda donde la dejas
//    vela  velero con las velas izadas: timón y soltar la vela, que es lo que lo frena
//    cana  pescando: el círculo de apuntar y LANZAR, como siempre
//    mira  de pasajero: no hay nada que llevar, solo mirar
//  Aquí se dibujan y se apuntan en IN; quien mueve cada cosa sigue siendo su archivo (jeep.js, moto.js, velero.js, pesca.js, wake.js).
//  Los estilos, en menus.css. Kite, wing, surf, wake y a pie no pasan por aquí.
// =====================================================================================
const MANDOS = (() => {
  const hud = $('hud');
  const crea = (tipo, id, dentro) => {
    const e = document.createElement(tipo);
    e.id = id;
    e.className = 'mando';
    e.innerHTML = dentro;
    hud.append(e);
    return e;
  };
  const vol = crea('div', 'mVol', `<span></span><b>‹</b><b>›</b><i>${ICO.svg('steering-wheel')}</i>`),
    // el gas va en el mismo círculo que «Correr», y el freno a su izquierda, donde «Coger» (lo pidió Juanpe: siempre en el mismo sitio)
    gas = crea('button', 'pGas', ICO.svg('rayo') + '<b>Acelerar</b>'),
    fre = crea('button', 'pFre', ICO.svg('hand-stop') + '<b>Frenar</b>'),
    cab = crea('button', 'mCab', ICO.svg('salto') + 'Impulso'),   // solo en las de motocross: el caballito se hace con el dedo del gas
    mar = crea('button', 'mMar', '<b>Corta</b><b>Larga</b>'),   // solo en los todoterrenos de las rocas: sus dos marchas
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

  mar.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (!GAME.paused) TREPA.cambia();
  });

  // ---- el caballito: sin soltar el gas, el dedo hacia abajo; al subirlo, baja la rueda. El dedo se queda con el botón aunque se salga de él
  const G = { id: null, y: 0 };
  gas.addEventListener('pointerdown', e => {
    G.id = e.pointerId;
    G.y = e.clientY;
    try {
      gas.setPointerCapture(e.pointerId);
    } catch (_) { /* un toque de mentira, el de las pruebas */ }
  });
  gas.addEventListener('pointermove', e => {
    if (e.pointerId !== G.id) return;
    const d = e.clientY - G.y;
    if (d < 0) G.y = e.clientY;   // si lo sube, la cuenta empieza desde ahí
    IN.btn.baja = gas.classList.contains('on') && d > (IN.btn.baja ? 14 : 26);
  });
  const sube = () => {
    G.id = null;
    IN.btn.baja = false;
  };
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) gas.addEventListener(n, sube);
  suelta.push(sube);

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

  // Hay aplicaciones de Android que abren la página por debajo de la barra de abajo del móvil y no lo dicen: los botones quedan cortados.
  // Se nota en que la página llega casi hasta el final de la pantalla sin estar a pantalla completa. Entonces se suben.
  const sonda = document.createElement('i');
  sonda.style.cssText = 'position:fixed;visibility:hidden;height:env(safe-area-inset-bottom)';
  document.body.append(sonda);
  function corte() {
    const f = screen.height - innerHeight;
    hud.classList.toggle('corte', /Android/.test(navigator.userAgent) && innerHeight > innerWidth && f > 30 && f < 100 && sonda.offsetHeight < 10);
  }
  addEventListener('resize', corte);
  corte();

  // ---- qué toca en cada momento
  function modo() {
    if (R.state !== 'walk') return '';
    if (ficha()?.pedales) return 'ped';   // la bici (bici.js)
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
    const bici = !!ficha()?.pedales, K = bici ? ficha() : CAR.K;   // en bici no hay vehículo de CARS: su ficha hace de ficha
    const cross = m === 'ped' && !!K.cross, para = m === 'ped' && !!K.para, nom = cross ? 'Peso' : para ? 'Volar' : LLEVA[m] || '';
    if (vol.firstChild.textContent !== nom) vol.firstChild.textContent = nom;
    if (cross) {   // la palanca de las motos de motocross: en todas direcciones
      const [x, y] = MOTOX.palo();
      vol.lastChild.style.transform = `translate(${(x * 40).toFixed(1)}px, ${(-y * 40).toFixed(1)}px)`;
    } else if (para) {   // el paramotor: a los lados gira, arriba sube y abajo baja
      vol.lastChild.style.transform = `translate(${(IN.L.x * 40).toFixed(1)}px, ${(-IN.L.y * 40).toFixed(1)}px)`;
    } else if (LLEVA[m]) {
      const k = IN.kb,
        x = WK.ph === 'boat' ? M.x : IN.L.x,
        q = clamp(x + (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), -1, 1);
      giro = lerp(giro, q, 0.4);
      vol.lastChild.style.transform = `translateX(${(giro * (vol.clientWidth / 2 - 35)).toFixed(1)}px) rotate(${(giro * 75).toFixed(0)}deg)`;
    }
    if (m === 'pal') pal.lastChild.style.transform = `translateY(${(-L.v * (pal.clientHeight / 2 - 30)).toFixed(1)}px)`;
    if (m === 'ped') {
      const atras = PED.stop && !PED.gas && !para,
        t = para ? 'Menos potencia' : atras && !bici ? 'Marcha atrás' : 'Frenar',
        a = para ? 'Más potencia' : bici ? 'Pedalear' : 'Acelerar';
      if (gas.lastChild.textContent !== a) gas.lastChild.textContent = a;
      if (fre.lastChild.textContent !== t) {
        fre.lastChild.textContent = t;
        fre.classList.toggle('atras', atras);
      }
      gas.classList.toggle('pisa', PED.gas > 0);
      const win = !!K.roca && TREPA.puede();   // en las rocas, el mismo botón es el winch
      cab.hidden = !K.cross && !win && !bici;
      if (win !== (cab.dataset.win === '1')) {
        cab.dataset.win = win ? '1' : '';
        cab.innerHTML = win ? ICO.svg('anchor') + 'Winch' : ICO.svg('salto') + 'Impulso';
        hud.classList.toggle('roc', win);
      }
      cab.classList.toggle('pide', win && !!CAR.vu && !CAR.vu.l && !TREPA.W.on);   // volcado: se ilumina
      mar.hidden = !K.roca;
      if (K.roca) mar.classList.toggle('larga', TREPA.M.g === 'larga');
      gas.classList.toggle('baja', !!IN.btn.baja && !!K.bike);
      hud.classList.toggle('rapido', Math.abs(bici ? R.v : CAR.v) > 2.5); // BAJAR solo sale casi parado: así no se toca sin querer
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
      if (ficha()?.pedales || WK.ph === 'drive' && (CAR.K.cross || CAR.K.para)) {   // las de motocross y el paramotor: en todas direcciones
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
