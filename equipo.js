'use strict';
// =====================================================================================
//  LOS AMIGOS: quién está conectado, equipos de hasta cuatro, invitaciones (al equipo o a una actividad), el enlace para mandar y la voz del equipo.
//  Todos siguen en la misma sala. Cada uno manda en sus datos (sala.js, netSend) tres claves nuevas, que las versiones de antes no miran:
//    st.fi  quién es este móvil (un número al azar que no cambia: sirve para reconocer a los amigos sin cuentas)
//    st.eq  [equipo, cuándo entró]
//    st.iv  los avisos que acaba de mandar: [número, para quién, qué, …]. Duran 15 segundos
//       'e' únete a mi equipo (equipo) · 'n' ahora no · 'f' fuera del equipo · 'a' venid a esto (actividad, x, z)
//  La voz del equipo va como las demás notas, con el equipo detrás de quién habla («k1234~equipo»): solo la pone quien es de ese equipo.
// =====================================================================================
const EQUIPO = (() => {
  const MAX = 4,
    DURA = 15000,
    COLOR = ['#ffc56b', '#58dfff', '#ff9ad1', '#c6f432'];
  const lee = (k, d) => {
      try {
        return JSON.parse(localStorage.getItem(k)) ?? d;
      } catch (e) {
        return d;
      }
    },
    guarda = (k, v) => {
      try {
        localStorage.setItem(k, JSON.stringify(v));
      } catch (e) {}
    };
  const azar = n => Array.from({ length: n }, () => 'abcdefghijkmnpqrstuvwxyz23456789'[(Math.random() * 32) | 0]).join(''),
    vale = e => typeof e === 'string' && /^[a-z0-9]{4,12}$/.test(e);
  let yo = lee('beach-yo', '');
  if (!vale(yo)) {
    yo = azar(10);
    guarda('beach-yo', yo);
  }
  const AMI = lee('beach-amigos', {}) || {};
  let mio = null,
    avisos = [],
    num = 0,
    vista = 'lista',
    elegida = null,
    soloEq = lee('beach-voz', true) !== false,
    cola = [],
    enPantalla = null,
    fijo = false; // en una partida el equipo no se cambia ni se guarda
  // ---- silenciar a alguien: ni se le oye, ni llegan sus invitaciones, ni te puede pegar. Se recuerda en este móvil
  const MUD = lee('beach-mudos', {}) || {};
  const mudo = id => {
    const P = NET.peers[id];
    return !!(MUD[id] || (P && P.st && vale(P.st.fi) && MUD[P.st.fi]));
  };
  function calla(P) {
    const ya = mudo(P.id);
    for (const k of [P.id, P.st.fi])
      if (vale(k) || k === P.id) {
        if (ya) delete MUD[k];
        else MUD[k] = 1;
      }
    const L = Object.keys(MUD);
    for (const k of L.slice(0, Math.max(0, L.length - 200))) delete MUD[k];
    guarda('beach-mudos', MUD);
    aviso(ya ? 'Vuelves a oír a ' + nombre(P) : 'Has silenciado a ' + nombre(P));
    pinta();
  }
  const espera = {},
    vistos = new Set(); // a quién se ha invitado y hasta cuándo se espera; avisos ya leídos

  // ---- quién hay
  const vivos = () => Object.values(NET.peers).filter(P => P.st && performance.now() - P.seen < 7000),
    nombre = P => String(P.st.n || 'Jugador').slice(0, 16);
  const suEq = P => (Array.isArray(P.st.eq) && vale(P.st.eq[0]) ? P.st.eq[0] : '');
  const otros = () =>
    mio
      ? vivos()
          .filter(P => suEq(P) === mio.e)
          .sort((a, b) => (a.st.eq[1] || 0) - (b.st.eq[1] || 0) || (a.id < b.id ? -1 : 1))
      : [];
  const jefe = () => {
    const o = otros()[0];
    return !o || mio.t < (o.st.eq[1] || 0) || (mio.t === o.st.eq[1] && NET.id < o.id);
  };
  function color(id) {
    if (!mio) return '';
    const i = otros().findIndex(P => P.id === id);
    return i < 0 ? '' : COLOR[i % 4];
  }
  const cara = (ch, c) =>
    `<span class="cara" style="background-image:url(rider-${RNAMES[ch] ? ch : 'kai'}.jpg?v=3)${c ? ';border-color:' + c : ''}"></span>`;
  const lejos = P => {
    const d = Math.hypot(P.st.x - R.x, P.st.z - R.z);
    return d < 20 ? 'a tu lado' : d < 995 ? 'a ' + Math.round(d / 10) * 10 + ' m' : 'a ' + (d / 1000).toFixed(1).replace('.', ',') + ' km';
  };
  function hace(P) {
    // [dibujo, texto]
    const s = P.st;
    if (!s.p) return ['menu-2', 'En el menú'];
    if (s.bu) return ['scuba-mask', 'Buceo'];
    if (s.pe) return ['fish-hook', 'Barca de pesca'];
    if (s.vl) return ['sailboat', 'En el velero'];
    if (s.tw) return ['wake', 'Barca de wake'];
    if (s.s === 3) {
      const c = s.j && s.j[10] > 0.5 && CARS[s.j[11]];
      if (c) return c.K.ski ? ['jetski', 'Moto de agua'] : c.K.cross ? ['motorbike', 'Motocross'] : c.K.quad ? ['quad', 'Quad'] : ['car-4wd', 'Conduciendo'];
      return s.fu ? ['ball-football', 'Fútbol'] : s.kj ? ['kayak', 'Kayak'] : s.sw ? ['swimming', 'Nadando'] : ['walk', 'A pie'];
    }
    return s.m === 'kite' ? ['kite', 'Kite'] : s.m === 'wing' ? ['wing', 'Wing foil'] : isSurf(s.sb) ? ['surf', 'Surf'] : isFoilE(s.sb) ? ['efoil', 'Electrofoil'] : ['sup', 'Pádel surf'];
  }

  // ---- entrar, salir y avisar
  function manda(para, ...q) {
    avisos.push([Date.now(), [++num, para, ...q]]);
    NET.sendT = 0;
  }
  function fija(e) {
    fijo = true;
    mio = { e, t: Date.now() + MIC.off };
    NET.sendT = 0;
    pinta();
  }
  const cerrado = () => fijo && (aviso('En la partida el equipo no se cambia'), true);
  function entra(e) {
    if (cerrado()) return;
    mio = { e, t: Date.now() + MIC.off };
    guarda('beach-equipo', { e, t: Date.now() });
    NET.sendT = 0;
    pinta();
  }
  function sal(txt) {
    if (!mio || fijo) return;
    mio = null;
    guarda('beach-equipo', null);
    NET.sendT = 0;
    if (txt) aviso(txt);
    pinta();
  }
  function invita(P) {
    if (cerrado()) return;
    if (otros().length >= MAX - 1) {
      aviso('El equipo está completo');
      return;
    }
    if (!mio) entra(azar(8));
    espera[P.id] = Date.now() + DURA;
    manda(P.id, 'e', mio.e);
    pinta();
  }
  function recuerda(P) {
    if (vale(P.st.fi) && P.st.fi !== yo && AMI[P.st.fi] !== nombre(P)) {
      AMI[P.st.fi] = nombre(P);
      guarda('beach-amigos', AMI);
    }
  }
  function net() {
    // lo que va en mis datos
    const o = { fi: yo };
    avisos = avisos.filter(a => Date.now() - a[0] < DURA);
    if (mio) o.eq = [mio.e, mio.t];
    if (avisos.length) o.iv = avisos.map(a => a[1]);
    return o;
  }
  function oye() {
    // lo que mandan los demás
    for (const P of vivos())
      for (const a of mudo(P.id) ? [] : Array.isArray(P.st.iv) ? P.st.iv : []) {
        if (!Array.isArray(a)) continue;
        const [n, para, k, b, x, z] = a,
          id = P.id + '/' + n;
        if (vistos.has(id)) continue;
        vistos.add(id);
        const suyo = !!mio && suEq(P) === mio.e;
        if (para === NET.id && k === 'e' && vale(b) && !(mio && mio.e === b))
          pregunta(
            P,
            'te invita a su equipo',
            '',
            'Unirme',
            () => entra(b),
            () => manda(P.id, 'n'),
          );
        else if (para === NET.id && k === 'n') {
          delete espera[P.id];
          aviso(nombre(P) + ' ahora no puede');
        } else if (para === NET.id && k === 'f' && suyo) sal('Ya no estás en el equipo');
        else if (k === 'a' && suyo && para === mio.e && ACTS[b] && Number.isFinite(x) && Number.isFinite(z))
          pregunta(P, 'te invita: ' + ACTS[b][1].toLowerCase(), sitioDe(b, x, z)?.d || '', 'IR', () => ve(b, x, z));
      }
  }

  // ---- los avisos de arriba: de uno en uno
  const caja = document.createElement('div');
  caja.id = 'aviso';
  caja.hidden = true;
  caja.setAttribute('role', 'status');
  document.body.appendChild(caja);
  function pregunta(P, t, sub, si, haz, no) {
    cola = cola.filter(q => q.id !== P.id);
    cola.push({ id: P.id, ch: P.ch, n: nombre(P), t, sub, si, haz, no, c: color(P.id) });
    if (!enPantalla || !enPantalla.si) siguiente();
  }
  function aviso(t) {
    cola.push({ t });
    if (!enPantalla) siguiente();
  }
  function siguiente() {
    clearTimeout(siguiente.t);
    const q = (enPantalla = cola.shift() || null);
    caja.hidden = !q;
    if (!q) return;
    caja.className = q.si ? '' : 'nota';
    caja.innerHTML = (q.si ? cara(q.ch, q.c) : '') + '<div><b></b><span></span></div>';
    caja.querySelector('b').textContent = q.si ? q.n + ' ' + q.t : q.t;
    caja.querySelector(':scope > div > span').textContent = q.sub || '';
    siguiente.t = setTimeout(siguiente, q.si ? DURA : 2600);
    if (!q.si) return;
    for (const [txt, f, c] of [
      ['Ahora no', q.no],
      [q.si, q.haz, ' ya'],
    ]) {
      const b = document.createElement('button');
      b.className = 'bo' + (c || '');
      b.textContent = txt;
      b.onclick = () => {
        siguiente();
        if (f) f();
      };
      caja.append(b);
    }
    sfxThump(520, 0.14, 0.16);
  }

  // ---- ir con alguien o a una actividad. Todo pasa por los mismos sitios que el mapa
  function dentro(f) {
    // si estás en el menú, primero entras a jugar
    if (GAME.running && !GAME.menu) {
      MENUS.cierra();
      f();
      return;
    }
    showPanel('pMain');
    MENUS.cierra();
    $('go').onclick();
    if (GAME.running && !GAME.menu) setTimeout(f, 300); // sin nombre no se entra
  }
  function con(P) {
    if (PARTIDA.quieto()) return;
    dentro(() => {
      const s = P.st;
      if (!s || !s.p) {
        aviso('Ya no está jugando');
        return;
      }
      const hondo = groundH(s.x, s.z) < -1.2;
      if (s.s !== 3) {
        const q = nearestSpot(s.x + 14, s.z - 10, seaOK, 400);
        if (q) sailAt(...q);
      } else if (!hondo) {
        const q = nearestSpot(s.x + 1.6, s.z + 1.6, footOK, 200);
        if (q) {
          landAt(...q);
          WK.cy = R.h = Math.atan2(s.z - q[1], s.x - q[0]);
        }
      } else alAgua(s.x + 5, s.z + 5);
      say('CON ' + esc(nombre(P)).toUpperCase(), 'info', 1.6);
    });
  }
  function alAgua(x, z) {
    const p = PLACES[0];
    landAt(p[1], p[2]);
    NAD.entra(x, z, 0, '', 0);
  }
  // cada actividad: [dibujo, nombre, a qué sitio del mapa grande se va]
  const ACTS = {
    kite: ['kite', 'Kite', /^Kite/],
    wing: ['wing', 'Wing', /^Kite/],
    surf: ['surf', 'Surf', /^Surf/],
    sup: ['sup', 'Pádel surf', /^Kite/],
    efoil: ['efoil', 'Electrofoil', /^Kite/],
    buceo: ['scuba-mask', 'Buceo', /^Buceo/],
    wake: ['wake', 'Wake', /^Wake/],
    velero: ['sailboat', 'Velero', /^Velero/],
    pesca: ['fish-hook', 'Pesca', /pesca/],
    moto: ['jetski', 'Moto de agua', /^Motos/],
    kayak: ['kayak', 'Kayak'],
    jeep: ['car-4wd', '4x4', /^4x4/],
    quad: ['quad', 'Quad', /^Quad/],
    futbol: ['ball-football', 'Fútbol', /^Fútbol/],
    tenis: ['ball-tennis', 'Tenis', /^Tenis/],
    voley: ['ball-volleyball', 'Vóley', /^Vóley/],
    basquet: ['ball-basketball', 'Básquet', /^Básquet/],
    golf: ['golf', 'Minigolf', /^Minigolf/],
    piscina: ['swimming', 'Piscina', /^Piscina/],
    buggy: ['car-4wd', 'Buggys', /^Buggys/],
    mini: ['motorbike', 'Minimotos', /^Carrera de minimotos/],
    cross: ['motorbike', 'Motocross', /^Motocross/],
    grua: ['crane', 'Grúas', /^Grúas/],
  };
  const cerca = (L, x, z) => L.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
  function sitioDe(k, x, z) {
    // el que esté más cerca de quien invita: así acabáis en el mismo
    if (k === 'kayak') {
      const o = cerca(
        PIR.L.map(o => ({ x: o.x, z: o.z })),
        x,
        z,
      );
      return o && { ...o, d: 'En el agua', ir: () => alAgua(o.x + 2.5, o.z + 2.5) };
    }
    return cerca(
      MAPA.lista().filter(o => ACTS[k][2].test(o.n)),
      x,
      z,
    );
  }
  // a los barcos, directamente a bordo: se aparece al lado y se intenta subir unas cuantas veces, que van y vienen
  const BARCO = { velero: () => [KET, KET.S], pesca: () => [PES, PES.S], wake: () => [__TW, __TW.TRK] };
  async function sube([B, S], si_no) {
    for (let i = 0; i < 16 && !B.on.v; i++) {
      alAgua(S.x + [3, -3, 0, 0][i % 4], S.z + [0, 0, 3, -3][i % 4]);
      B.getOn();
      if (B.on.v) return;   // ya está: si se baja enseguida, no se le vuelve a subir
      await new Promise(r => setTimeout(r, 160));
    }
    if (!B.on.v) si_no();
  }
  // el IR del mapa y la pantalla Actividades: a bordo; si no se puede, al lado
  const PLAZA = { velero: 'El velero', pesca: 'La barca de pesca', wake: 'Barca de wake' };
  function aBordo(k) {
    if (PARTIDA.quieto()) return;
    sube(BARCO[k](), () => {
      const p = PLACES.find(q => q[0] === PLAZA[k]);
      travel(p[1], p[2]);
      aviso('Ahora mismo no se puede subir');
    });
  }
  for (const k of ['pesca', 'wake']) PLACES.find(q => q[0] === PLAZA[k])[3] = () => aBordo(k);
  function ve(k, x, z) {
    if (PARTIDA.quieto()) return;
    dentro(() => {
      if (BARCO[k]) {
        aBordo(k);
        return;
      }
      const s = sitioDe(k, x, z);
      if (s) s.ir();
      else aviso('Ahora mismo lo tiene otro jugador');
    });
  }
  function llama(k) {
    const n = otros().length;
    if (!n || !mio) return;
    const x = Math.round(R.x),
      z = Math.round(R.z);
    manda(mio.e, 'a', k, x, z);
    elegida = null;
    vista = 'lista';
    aviso('Invitación enviada');
    ve(k, x, z); // y tú también vas
  }
  async function enlace() {
    if (!mio) entra(azar(8));
    const url = location.origin + location.pathname + '?equipo=' + mio.e,
      t = '¡Vente a The Beach! Entra aquí y ya estás en mi equipo:';
    if (navigator.share) {
      try {
        await navigator.share({ title: 'The Beach', text: t, url });
      } catch (e) {}
    } else open('https://wa.me/?text=' + encodeURIComponent(t + ' ' + url), '_blank', 'noopener');
  }

  // ---- el panel
  const el = $('amigos');
  function pinta() {
    const V = vivos(),
      E = otros(),
      n = V.length + 1;
    for (const id of ['hAmigos', 'iAmigos', 'paAmigos']) {
      const b = $(id);
      let q = b.querySelector('.num');
      if (!q) {
        q = document.createElement('i');
        q.className = 'num';
        q.style.fontStyle = 'normal';
        b.append(q);
      }
      q.textContent = n;
      q.hidden = n < 2;
    }
    const g = NET.connected ? (n > 1 ? n + ' conectados' : 'Solo tú de momento') : NET.db ? 'Conectando…' : 'Sin conexión';
    if (pinta.g !== g) ICO.pon($('iGente'), 'users', (pinta.g = g));
    const t = mio && E.length ? (soloEq ? 'Mi equipo' : 'Toda la playa') : 'Toda la playa';
    if ($('vozBtn').textContent !== t) $('vozBtn').textContent = t;
    // en el inicio, los sitios del equipo; tocando uno vacío, se invita
    const h =
      '<span>Tu equipo</span><div>' +
      cara(RIDER_NAME) +
      E.slice(0, 3)
        .map(P => cara(P.ch, color(P.id)))
        .join('') +
      `<button aria-label="Invitar">${ICO.svg('plus')}</button>`.repeat(Math.max(0, 3 - E.length)) +
      '</div>';
    if (pinta.h !== h) $('iEquipo').innerHTML = pinta.h = h;
    // en la partida, a la izquierda: su vida y a qué distancia están
    let m = $('mpEq');
    if (!m) {
      m = document.createElement('div');
      m.id = 'mpEq';
      $('hud').append(m);
    }
    const q = E.filter(P => P.st.p)
      .map(
        P =>
          `<div>${cara(P.ch, color(P.id))}<span>${esc(nombre(P))}` +
          `<u><b style="width:${clamp(+(P.st.vd ?? 100) || 0, 0, 100)}%"></b></u></span><small>${lejos(P)}</small></div>`,
      )
      .join('');
    if (pinta.q !== q) m.innerHTML = pinta.q = q;
    if (el.hidden) return;
    const p = vista === 'acts' ? actividades(E) : lista(V, E);
    if (pinta.p === p) return;
    const y = el.querySelector('.fLi')?.scrollTop || 0;
    el.innerHTML = pinta.p = p;
    const l = el.querySelector('.fLi');
    if (l) l.scrollTop = y;
  }
  const bot = (k, v, txt, ic, c = '', x = '') => `<button class="bo ${c}" data-${k}="${esc(v)}" ${x}>${ic ? ICO.svg(ic) : ''}${txt}</button>`,
    cab = (t, x) => `<header><h2>${t}</h2>${x}<button class="cx" data-h="x" aria-label="Cerrar">${ICO.svg('x')}</button></header>`;
  function lista(V, E) {
    const manda_ = mio && E.length && jefe(),
      L = V.map(P => ({ P, a: vale(P.st.fi) && !!AMI[P.st.fi], e: E.includes(P) })).sort(
        (a, b) => b.e - a.e || b.a - a.a || (b.P.st.p || 0) - (a.P.st.p || 0),
      ),
      fuera = Object.entries(AMI)
        .filter(([f]) => !V.some(P => P.st.fi === f))
        .slice(0, 12);
    const fila = ({ P, a, e }) => {
      const [ic, t] = hace(P),
        c = e
          ? `<em>${ICO.svg('check')}En tu equipo</em>`
          : !vale(P.st.fi)
            ? bot('n', '', 'Tiene que recargar', '', '', 'disabled')
            : espera[P.id] > Date.now()
              ? bot('n', '', 'Invitación enviada', '', '', 'disabled')
              : bot('i', P.id, 'Invitar', 'user-plus', 'si');
      const estrella = a ? ` <span class="estrella">${ICO.svg('star')}</span>` : '';
      const puntos = (+P.st.sc || 0).toLocaleString('es-ES') + ' puntos';
      const calla_ = mudo(P.id),
        boton = bot('m', P.id, '', calla_ ? 'volume-off' : 'volume', 'solo' + (calla_ ? ' ya' : ''), `aria-label="${calla_ ? 'Volver a oírle' : 'Silenciar'}"`);
      const mas = P.st.p ? `, ${GAME.running ? lejos(P) + ', ' : ''}${puntos}` : '';
      return (
        `<div>${cara(P.ch, color(P.id))}<div><b>${esc(nombre(P))}${estrella}</b><small>${ICO.svg(ic)}${t}${mas}</small></div>` +
        `${boton}${P.st.p ? bot('v', P.id, 'Ir', 'map-pin') : ''}${c}</div>`
      );
    };
    const nadie = NET.connected
      ? 'Ahora mismo no hay nadie más jugando. Manda el enlace y, cuando entren, saldrán aquí.'
      : 'Sin conexión: cuando vuelva, verás aquí quién está jugando.';
    return (
      '<div class="caja">' +
      cab('Amigos', bot('h', 'enlace', 'Mandar enlace', 'share-3') + (E.length ? bot('h', 'acts', 'Invitar a una actividad', 'flag', 'ya') : '')) +
      `<div class="fEq"><span>Tu equipo<small>${E.length + 1} de ${MAX}</small></span>` +
      `<div>${cara(RIDER_NAME)}${esc(myName())}${manda_ ? '<span class="crown">' + ICO.svg('crown') + '</span>' : ''}</div>` +
      E.map(
        P =>
          `<div>${cara(P.ch, color(P.id))}${esc(nombre(P))}` +
          (manda_ ? `<button data-f="${esc(P.id)}" aria-label="Quitar del equipo">${ICO.svg('x')}</button>` : '') +
          '</div>',
      ).join('') +
      (E.length ? bot('h', 'sal', 'Salir del equipo', 'logout') : '') +
      '</div>' +
      `<div class="fLi">${L.map(fila).join('') || `<p>${nadie}</p>`}` +
      fuera.map(([, n]) => `<div class="lejos">${ICO.svg('user-off')}<div><b>${esc(n)}</b><small>No está conectado</small></div></div>`).join('') +
      '</div></div>'
    );
  }
  const actividades = E =>
    '<div class="caja">' +
    cab('¿A qué invitas al equipo?', '') +
    '<div class="acts">' +
    Object.entries(ACTS)
      .map(([k, a]) => `<button data-a="${k}" class="${k === elegida ? 'sel' : ''}">${ICO.svg(a[0])}${a[1]}</button>`)
      .join('') +
    '</div><footer><span>' +
    (elegida ? 'Vais juntos: tú también apareces allí. Se avisa a ' + E.map(P => esc(nombre(P))).join(', ') : 'Elige una actividad') +
    `</span>${bot('h', 'llama', 'Invitar', 'send', 'si', elegida && E.length ? '' : 'disabled')}</footer></div>`;
  el.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    const d = b.dataset,
      P = NET.peers[d.i || d.v || d.f || d.m];
    if (d.i && P) invita(P);
    else if (d.m && P) calla(P);
    else if (d.v && P) con(P);
    else if (d.f && P) manda(P.id, 'f');
    else if (d.a) {
      elegida = d.a;
      pinta();
    } else if (d.h === 'x') {
      if (vista === 'acts') {
        vista = 'lista';
        pinta();
      } else MENUS.cierra();
    } else if (d.h === 'enlace') enlace();
    else if (d.h === 'acts') {
      vista = 'acts';
      pinta();
    } else if (d.h === 'sal') sal('Has salido del equipo');
    else if (d.h === 'llama') llama(elegida);
  });
  const abre = () => {
    vista = 'lista';
    MENUS.abre('amigos');
    pinta.p = '';
    pinta();
  };
  for (const id of ['hAmigos', 'iAmigos', 'paAmigos', 'iGente', 'iEquipo']) $(id).addEventListener('click', abre);
  $('vozBtn').onclick = () => {
    if (!mio || !otros().length) {
      aviso('Haz un equipo para hablar solo con él');
      return;
    }
    soloEq = !soloEq;
    guarda('beach-voz', soloEq);
    pinta();
  };

  // ---- cada medio segundo: leer avisos, vigilar que no se pase de cuatro y repintar
  function tick() {
    oye();
    const E = otros();
    for (const P of E) {
      if (!recuerda[P.id]) {
        recuerda[P.id] = 1;
        recuerda(P);
        aviso(nombre(P) + ' está en tu equipo');
      }
      delete espera[P.id];
    }
    for (const id in recuerda) if (!E.some(P => P.id === id)) delete recuerda[id];
    for (const id in espera)
      if (espera[id] < Date.now()) {
        delete espera[id];
        if (NET.peers[id]) aviso(nombre(NET.peers[id]) + ' no ha contestado');
      }
    if (E.length >= MAX && E.filter(P => (P.st.eq[1] || 0) < mio.t || (P.st.eq[1] === mio.t && P.id < NET.id)).length >= MAX)
      sal('Ese equipo ya está completo'); // entraron dos a la vez: se queda el primero
    if (mio && !fijo && performance.now() - (tick.g || 0) > 60000) {
      tick.g = performance.now();
      guarda('beach-equipo', { e: mio.e, t: Date.now() });
    }
    pinta();
  }
  // al entrar: por un enlace, a ese equipo; si acabas de recargar, al que tenías
  {
    const u = new URLSearchParams(location.search),
      e = u.get('equipo'),
      g = lee('beach-equipo', null);
    if (SALA_P) {
      // en una partida, el equipo lo pone ella (partida.js)
    } else if (vale(e)) {
      entra(e);
      u.delete('equipo');
      history.replaceState(null, '', location.pathname + (u.size ? '?' + u : ''));
    } else if (g && vale(g.e) && Date.now() - g.t < 30 * 60000) entra(g.e);
  }
  setInterval(() => {
    try {
      tick();
    } catch (e) {
      console.warn(e);
    }
  }, 500);
  pinta();
  return {
    net,
    fija,
    color,
    abre,
    invita,
    mudo,
    calla,
    entra,
    sal,
    con,
    ve,
    dentro,
    llama,
    otros,
    vivos,
    mia: e => !!mio && mio.e === e,
    voz: () => (mio && soloEq && otros().length ? '~' + mio.e : ''),
    ACTS,
    sitioDe,
    get mio() {
      return mio;
    },
    tick,
  };
})();
window.__EQ = EQUIPO;
