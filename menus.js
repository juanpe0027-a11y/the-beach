'use strict';
// =====================================================================================
//  LOS MENÚS: los botones de la partida con su dibujo, la pausa (música, sonido, cámara, voz…), los accesos del inicio y la ayuda por temas.
//  Los botones de antes siguen en la página, sin verse (.bb): aquí se pulsan ellos, y así el resto del juego no cambia.
//  Los estilos están en menus.css y los dibujos en iconos.js. El panel de amigos es equipo.js.
// =====================================================================================
const MENUS = (() => {
  let abierta = null,
    vuelve = false,
    era = false; // la caja que está abierta; si «Listo» vuelve a la partida; si ya estaba en pausa
  const jugando = () => GAME.running && !GAME.menu;

  // ---- las cajas (pausa y amigos): paran la partida mientras están abiertas
  function abre(id) {
    if (abierta) $(abierta).hidden = true;
    else era = GAME.paused;
    abierta = id;
    const p = $(id);
    p.hidden = false;
    p.classList.toggle('inicio', !jugando());
    if (jugando()) {
      GAME.paused = true;
      for (const t of touches.values()) {
        IN[t.side].on = false;
        IN[t.side].x = IN[t.side].y = 0;
      }
      touches.clear();
      IN.kb = {};
      for (const k in IN.btn) IN.btn[k] = false;
    }
    if (id === 'pausa') pinta();
    sfxUpdate();
  }
  function cierra() {
    if (!abierta) return;
    $(abierta).hidden = true;
    abierta = null;
    if (jugando()) {
      GAME.paused = era;
      clock.getDelta();
    }
    sfxUpdate();
  }
  const pausa = () => (abierta ? cierra() : abre('pausa'));
  function pinta() {
    $('pausa').querySelector('h2').textContent = jugando() ? 'Pausa' : 'Ajustes';
    $('paSalir').hidden = !jugando();
    $('paSigue').textContent = jugando() ? 'Seguir' : 'Listo';
    ICO.pon($('musBtn'), MUS.on ? 'music' : 'music-off');
    ICO.pon($('sonBtn'), SFX.on ? 'volume' : 'volume-off');
    $('sonBtn').classList.toggle('no', !SFX.on);
    $('sonVol').value = Math.round((SFX.vol ?? 1) * 100);
  }
  // del panel de pausa a una pantalla del inicio (personaje, récords, ayuda) y vuelta a la partida
  function alInicio(panel) {
    const j = jugando();
    cierra();
    if (j) $('bMenu').onclick();
    vuelve = j && !!panel;
    if (panel) showPanel(panel);
  }
  const listo = () => {
    showPanel('pMain');
    if (!vuelve) return;
    vuelve = false;
    $('go').onclick();
  };

  const ACCESOS = {
    paActs: ['flag', 'Actividades'],
    iActs: ['flag', 'Actividades'],
    paMapa: ['map-2', 'Mapa'],
    paAmigos: ['users', 'Amigos'],
    paGear: ['hanger-2', 'Personaje'],
    paStats: ['trophy', 'Récords'],
    toControls: ['help', 'Cómo se juega'],
    toGear: ['hanger-2', 'Personaje'],
    iAmigos: ['users', 'Amigos'],
    toStats: ['trophy', 'Récords'],
    iAjustes: ['settings', 'Ajustes'],
    hMenu: ['menu-2'],
    hAmigos: ['users'],
  };
  for (const id in ACCESOS) ICO.pon($(id), ...ACCESOS[id]);
  for (const b of document.querySelectorAll('.cx')) ICO.pon(b, 'x');
  for (const i of document.querySelectorAll('[data-ico]')) i.innerHTML = ICO.svg(i.dataset.ico);
  $('vid').querySelector('i').innerHTML = ICO.svg('heart');
  ICO.pon($('bObj'), 'backpack', '0');
  ICO.pon($('bSir'), 'urgent', 'Sirena');
  $('hMenu').onclick = $('iAjustes').onclick = () => abre('pausa');
  $('pausa').querySelector('.cx').onclick = $('paSigue').onclick = cierra;
  $('paMapa').onclick = () => {
    cierra();
    openMap();
  };
  $('paGear').onclick = () => alInicio('pGear');
  $('paStats').onclick = () => {
    alInicio('pStats');
    recShow();
  };
  $('toControls').onclick = () => alInicio('pControls');
  $('paSalir').onclick = () => alInicio('');
  $('avatar').onclick = () => showPanel('pGear');
  $('gearOk').onclick = $('statsOk').onclick = $('controlsOk').onclick = listo;
  $('musBtn').onclick = () => {
    MUS.set(!MUS.on);
    pinta();
  };
  $('musVol').addEventListener('change', pinta);
  $('sonBtn').onclick = () => {
    $('bSnd').click();
    pinta();
  };
  $('sonVol').oninput = e => {
    SFX.vol = e.target.value / 100;
    try {
      localStorage.setItem('kite-sfxvol', SFX.vol);
    } catch (q) {}
    if (SFX.vol > 0 && !SFX.on) {
      $('bSnd').click();
      pinta();
    }
  };
  for (const id of ['pausa', 'amigos', 'destinos'])
    $(id).addEventListener('click', e => {
      if (e.target.id === id) cierra();
    }); // tocando fuera, se cierra
  addEventListener(
    'keydown',
    e => {
      if (!abierta) return;
      if (e.code === 'Escape' || e.code === 'KeyP') cierra();
      e.stopImmediatePropagation();
    },
    true,
  );

  // ---- correr, siempre en la esquina, y salir a la arena
  {
    const b = $('bRun'),
      on = e => {
        e.preventDefault();
        IN.btn.corre = true;
        VID.toque();   // muchos toques seguidos: puñetazos
        b.classList.add('on');
      },
      off = () => {
        IN.btn.corre = false;
        b.classList.remove('on');
      };
    b.addEventListener('pointerdown', on);
    for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, off);
  }
  $('bArena').onclick = () => toBeach();

  // ---- la ayuda: la tabla de siempre, por temas que se abren
  const TEMAS = [
    [/^Coger/, 'hand-grab'],
    [/^Surf/, 'surf'],
    [/^Pádel/, 'sup'],
    [/^(Ceñir|Cometa|Potencia|Virar|Aterrizar|Trucos)/, 'kite'],
    [/^Salto/, 'salto'],
    [/^Sala/, 'users'],
    [/voz/, 'microphone'],
    [/Récords/, 'trophy'],
    [/olas/, 'ripple'],
    [/arena/, 'beach'],
    [/jeep/, 'car-4wd'],
    [/vehículos/, 'steering-wheel'],
    [/mapa/, 'map-2'],
    [/moto/i, 'jetski'],
    [/wake/, 'wake'],
    [/velero/, 'sailboat'],
    [/rescate/, 'first-aid-kit'],
    [/buceo/, 'scuba-mask'],
    [/fútbol/, 'ball-football'],
    [/buggy/i, 'car-4wd'],
    [/grúa/i, 'crane'],
    [/carretilla/i, 'steering-wheel'],
    [/kayak/, 'kayak'],
    [/ocorrista/, 'first-aid-kit'],
    [/Música/, 'music'],
    [/polic/i, 'shield'],
    [/Pegar/, 'hand-stop'],
    [/Objetos/, 'backpack'],
    [/Escaleras/, 'ladder'],
    [/Mar/, 'ripple'],
    [/Cámara/, 'camera'],
  ];
  {
    const c = document.querySelector('#pControls .ctl'),
      H = [...c.children].slice(3);
    c.textContent = '';
    for (let i = 0; i + 2 < H.length; i += 3) {
      const d = document.createElement('details'),
        s = document.createElement('summary'),
        t = H[i].textContent,
        p = document.createElement('p');
      d.name = 'ayuda';
      s.innerHTML = ICO.svg((TEMAS.find(q => q[0].test(t)) || [0, 'help'])[1]);
      s.append(t);
      p.append(...H[i + 1].childNodes);
      d.append(s, p);
      if (!IS_MOBILE && H[i + 2].children.length) {
        const k = document.createElement('p');
        k.append('Teclas: ', ...H[i + 2].childNodes);
        d.append(k);
      }
      c.append(d);
    }
  }

  // ---- mientras se juega: el dibujo de cada botón según lo que pone, y qué se ve
  const GRANDES = ['bJump', 'bExit', 'bRun', 'bArena'],
    SUBIR = ['bLad', 'bWake', 'bKet', 'bPes', 'bBuc', 'bDoc', 'bFut', 'bTen', 'bVol', 'bBas', 'bPis', 'bGru', 'bCar', 'bPue', 'bCaj', 'bSil', 'bGol', 'bVar', 'bSka', 'bArp', 'bRem', 'bBot', 'bApn'],
    BARRAS = '#ketBar button, #pesBar button, #bucBar button, .wbt button',
    OSC = '#0d1620';
  const EN_MARCHA = new Set(['drive', 'pass', 'sled', 'ketch', 'pesca', 'bbuc', 'buzo', 'boat']);
  const clase = (n, v) => {
    if ($('hud').classList.contains(n) !== v) $('hud').classList.toggle(n, v);
  };
  let n = 0;
  function mira() {
    if (!GAME.running || $('hud').hidden) return;
    const a = R.state === 'walk',
      pie = a && !EN_MARCHA.has(WK.ph),
      toma = pie && $('bJump').classList.contains('take');
    clase('pie', pie);
    clase('nada', !$('spd').querySelector('em'));
    clase('cero', $('score').textContent === '0');
    // andando, correr tiene su botón fijo; lo que se puede coger o a lo que subirse sale al lado, sin quitárselo de debajo del dedo
    const corre = pie && (WK.ph === 'free' || PL.on && PL.s === 'top') && !$('hud').matches('.fut, .gru');
    clase('corre', corre);
    clase('toma', toma);
    $('bRun').hidden = !corre;
    if ($('bRun').hidden) IN.btn.corre = false;
    $('bArena').hidden = a || R.toShore || R.leave > 0;
    for (const id of GRANDES) {
      const b = $(id);
      ICO.fondo(b, id === 'bArena' ? 'beach' : ICO.segun(b.textContent), id === 'bExit' || (id === 'bJump' && toma) ? OSC : '#fff');
    }
    for (const id of SUBIR) {
      const b = $(id);
      if (b && !b.hidden) ICO.fondo(b, id === 'bDoc' ? 'id' : id === 'bFut' ? 'ball-football' : id === 'bTen' ? 'ball-tennis' : id === 'bVol' ? 'ball-volleyball' : id === 'bBas' ? 'ball-basketball' : id === 'bPis' || id === 'bApn' ? 'swimming' : id === 'bGol' ? 'golf' : id === 'bVar' ? 'crane' : id === 'bRem' ? 'trailer' : id === 'bBot' ? 'ripple' : ICO.segun(b.textContent) || 'arrow-up', OSC);
    }
    if (++n % 4) return; // lo que cambia poco, cada medio segundo
    for (const b of document.querySelectorAll(BARRAS))
      if (!b.hidden)
        ICO.fondo(
          b,
          (/ANCLA/.test(b.textContent) ? 'anchor' : ICO.segun(b.textContent)) ||
            (/LLEVAR|TIM[OÓ]N/.test(b.textContent) ? 'steering-wheel' : /PUERTO|NÁUTICO|ANCLA/.test(b.textContent) ? 'anchor' : 'chevron-right'),
        );
    // la vida va debajo de los textos, que ocupan más o menos según lo que hagas; y debajo, el equipo
    const t = document.querySelector('.tl').getBoundingClientRect(),
      y = Math.round(t.height ? t.bottom + 7 : 122),
      v = $('vid').offsetHeight;
    $('vid').style.top = y + 'px';
    $('objs').style.top = y + 46 + 'px';
    if ($('mpEq')) $('mpEq').style.top = y + (v ? v + 7 : 0) + 'px';
  }
  setInterval(mira, 120);
  return {
    abre,
    cierra,
    pausa,
    pinta,
    mira,
    get abierta() {
      return abierta;
    },
  };
})();
window.__MEN = MENUS;
