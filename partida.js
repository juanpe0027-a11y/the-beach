'use strict';
// =====================================================================================
//  LAS PARTIDAS: crear una con su nombre y cuántos entran (de 2 a 8: los equipos se hacen solos, por orden de llegada), entrar en las que hay abiertas o con un enlace, y jugar.
//  Cuatro juegos: EL ÁNFORA (anfora.js), escondida en el fondo del mar; EL RESCATE (rescate-partida.js), con la avioneta que cae al agua; POLIS Y CACOS
//  (cacos.js), con el atraco a la gasolinera, y EL MERCANTE (mercante.js), la misma persecución pero empezando en moto de agua.
//  Si estás solo en la sala, se puede jugar contra un bot (bots.js).
//
//  Cada partida es otra playa: se entra recargando con ?partida=xxxxxx y sala.js se conecta a su propia sala. Así los que juegan libres no ven nada
//  de ella (ni con una versión vieja), y todo empieza en su sitio. Lo de la partida va aparte, y con la forma que dejan las reglas de Firebase:
//    salas/kite-wing-g-<id>/players/sala   la ficha: n nombre · nj cuántos entran (tam, por equipo: lo que entienden las versiones de antes) · j a qué se juega · bo contra un bot · ab abierta · f fase · t0 salida · sem dónde está el ánfora · r ronda
//    salas/kite-wing-g-<id>/players/k…     cada jugador: n · e equipo (−1, el que toque) · l listo · t cuándo entró. El primero que entró es quien empieza
//                                          en polis y cacos, además: ve con qué vehículo sale · pr la ronda en que lo han detenido
//    salas/kite-wing-g-<id>/players/v…     en el rescate, dónde está cada víctima
//    salas/kite-wing-g-<id>/msgs           quién la ha cogido, con la hora del servidor: gana la más temprana
//    salas/kite-wing-partidas/players/<id> la lista de las abiertas que aún no han empezado
// =====================================================================================
const PARTIDA = (() => {
  const COLORES = [['ROJOS', '#ff5a4d'], ['AZULES', '#4aa8ff']], BANDOS = [['POLIS', '#4aa8ff'], ['CACOS', '#ff5a4d']], TAMS = [1, 2, 4], MAX = 8, ABANDONO = 60000;
  // qué se lee al entrar y al crearla; n, cuántos entran
  const JUEGOS = {
    anfora: { nm: 'El ánfora', corto: 'Está escondida en el fondo del mar. Gana el equipo del primero que la coge.', como: () => [
      ['map-pin', 'El ánfora está en el fondo, dentro del círculo amarillo del mapa. Cada minuto el círculo es más pequeño.'],
      ['jetski', 'Se sale a la vez desde la playa. Ve como quieras: nadando, en moto de agua, en barco… En el mapa no se puede saltar.'],
      ['scuba-mask', 'Cuando llegues, tírate al agua y baja a pulmón. De cerca brilla.'], ['trophy', 'El primero que la toca gana, él y su equipo.']] },
    rescate: { nm: 'El rescate', corto: 'Cae una avioneta. Gana quien lleve antes a la víctima a su playa.', como: n => [
      ['jetski', 'Los rojos salís de la caseta de Canet y los azules de la del Puerto. Hay una moto de agua para cada uno: tírala al agua y ve al círculo rojo del mapa.'],
      ['first-aid-kit', (n > 3 ? 'Hay dos personas: gana quien salve a dos, y si vais uno a uno sale otra. ' : '') + 'Acércate despacio y se sube. ' + (n > 3 ? 'Llévala' : 'Gana quien la lleva') + ' a la arena de tu marca.'],
      ['rayo', 'Si chocas con la moto que lleva a la víctima, se cae al agua y es del primero que la coja.'],
      ...(n > 2 ? [['users', 'El 2.º se sube detrás: si os vienen a por la víctima, los empuja; y si la llevan ellos, os ponéis al lado y se la roba.']] : []),
      ...(n > 4 ? [['ambulance', 'El 3.º lleva la camilla a la marca de la arena: sin ella no vale.' + (n > 6 ? ' El 4.º lo lleva en el quad.' : '')]] : [])] },
  };
  JUEGOS.cacos = { nm: 'Polis y cacos', corto: 'Atracan la gasolinera de Canet y huyen a Puerto City. Ganan los polis si los paran; los cacos, si llegan.', como: n => [
    ['car-4wd', 'Elige bando y con qué sales: los polis, coche patrulla, buggy o quad; los cacos, 4x4 o quad.'],
    ['map-pin', 'Caco: sigue la brújula hasta tu escondite de Puerto City. Cuando estés llegando te lo cambian; el tercero es el bueno.'],
    ['shield', 'Poli: la brújula te lleva al caco. Embístelo o ciérrale el paso: si se queda parado un segundo contigo al lado, está detenido.'],
    ['trophy', n > 2 ? 'Los polis tienen que coger a todos los cacos. A los cacos les basta con que llegue uno.' : 'Tienes ocho minutos para pillarlo.']] };
  JUEGOS.mercante = { nm: 'El mercante', corto: 'Desde un barco tiran el dinero a los cacos. Ganan si lo entregan; los polis, si los cogen a todos.', como: n => [
    ['jetski', 'Mar adentro, desde el barco les tiran los sacos a los cacos. Todos salís en moto de agua: sigue la brújula hasta el muelle del Náutico.'],
    ['car-4wd', 'Al llegar saltas al muelle: a los cacos les espera un 4x4 y a los polis un coche patrulla para cada uno.'],
    ['rayo', 'Si te dan de lado se te cruza la moto, y a la segunda vuelcas: súbete y sigue. Si te quedas parado con un poli al lado, estás detenido.'],
    ['map-pin', 'La entrega es en Puerto City, y cuando estés llegando te la cambian de sitio.'],
    ['trophy', n > 2 ? 'A los cacos les basta con que llegue uno. Los polis tienen que cogerlos a todos.' : 'Gana el caco si llega, y el poli si lo coge antes de once minutos.']] };
  const JK = v => Object.hasOwn(JUEGOS, v) ? v : 'anfora';
  const cabe = n => Math.ceil(n / 2), contra = n => `${cabe(n)} contra ${n >> 1}`, cuantos = s => Number.isInteger(s.nj) && s.nj > 1 && s.nj <= MAX ? s.nj
    : (TAMS.includes(s.tam) ? s.tam : 1) * 2;
  const id = SALA_P, ahora = () => Date.now() + MIC.off,
    azar = n => Array.from({ length: n }, () => 'abcdefghijkmnpqrstuvwxyz23456789'[Math.random() * 32 | 0]).join('');
  const nodo = r => NET.db.ref('salas/kite-wing-' + r), num = (v, d = 0) => Number.isFinite(v) ? v : d,
    corto = (v, n = 16) => String(v ?? '').replace(/[|<>]/g, '').slice(0, n);
  const lee = () => { try { return JSON.parse(sessionStorage.getItem('beach-partida')) || {}; } catch (e) { return {}; } };
  const guarda = o => { try { sessionStorage.setItem('beach-partida', JSON.stringify(o)); } catch (e) {} };
  const mer = () => !!C && C.j === 'mercante', caco = () => !!C && C.j === 'cacos' || mer(), eq = e => (caco() ? BANDOS : COLORES)[e];
  let C = null, sabe = false, G = {}, V = {}, yo = null, lista = {}, oyeLista = null;   // C: la ficha · G: quién hay · yo: lo mío
  let juega = false, ronda = 0, mio = 0, salida = 0, sitio = null, cogida = false, gana = null, primera = null, solos = 0, vista = '', prev = 0, bot = false, leido = false;
  const equipos = {};   // de qué equipo es cada uno, aunque se le corte la conexión

  // =====================================================================================
  //  QUIÉN HAY Y EN QUÉ EQUIPO: todos hacen la misma cuenta, por orden de llegada
  // =====================================================================================
  const gente = () => Object.values(G).sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1));
  function reparto() {
    const L = [[], []], fuera = [], todos = C ? C.nj : MAX, tam = cabe(todos);
    for (const p of gente()) {
      if (L[0].length + L[1].length >= todos) { fuera.push(p); continue; }
      let e = p.e === 0 || p.e === 1 ? p.e : L[0].length <= L[1].length ? 0 : 1;
      if (L[e].length >= tam) e = 1 - e;
      if (L[e].length >= tam) fuera.push(p); else L[e].push(p);
    }
    return { L, fuera };
  }
  const jefe = () => { const p = gente()[0]; return !!p && p.id === NET.id; };
  const ficha = o => { C = { ...C, ...o }; return nodo('g-' + id + '/players/sala').set({ ch: 'sala', st: C }).catch(() => {}); };
  function pon(o) {   // lo mío, a la sala
    yo = { n: myName(), e: -1, l: 0, t: ahora(), ...yo, ...o };
    return nodo('g-' + id + '/players/' + NET.id).set({ ch: window.__CAC && CACOS.cara() || RIDER_NAME, st: yo }).catch(() => {});
  }

  // =====================================================================================
  //  LA CONEXIÓN
  // =====================================================================================
  function conecta() {
    const g = nodo('g-' + id + '/players'), con = NET.db.ref('.info/connected');
    con.on('value', v => {
      if (!v.val()) return;
      nodo('g-' + id + '/players/' + NET.id).onDisconnect().remove();
      if (yo) pon({});   // se había cortado
    });
    const llega = v => {
      const d = v.val(), s = d && d.st;
      if (!s || typeof s !== 'object') return;
      if (v.key === 'sala') {
        C = { n: corto(s.n, 18) || 'Partida', tam: TAMS.includes(s.tam) ? s.tam : 1, nj: cuantos(s), j: JK(s.j), bo: s.bo ? 1 : 0, ab: s.ab ? 1 : 0,
          f: ['espera', 'juega', 'fin'].includes(s.f) ? s.f : 'espera',
          t0: num(s.t0), sem: num(s.sem, 1), r: num(s.r) };
      } else if (/^v[012]$/.test(v.key)) {
        V[v.key] = s;
        SOCO.llega(v.key, s);
        return;
      } else if (/^k[a-z0-9]{1,15}$/.test(v.key) && Object.keys(G).length < 24) {
        G[v.key] = { id: v.key, ch: corto(d.ch, 20), n: corto(s.n) || 'Jugador', e: num(s.e, -1), l: s.l ? 1 : 0, t: num(s.t), cm: num(s.cm), ve: corto(s.ve, 1), pr: num(s.pr) };
      }
      mira();
    };
    g.on('child_added', llega);
    g.on('child_changed', llega);
    g.on('child_removed', v => { if (v.key === 'sala') C = null; else delete G[v.key]; mira(); });
    g.once('value').then(() => { sabe = true; mira(); });
    nodo('g-' + id + '/msgs').on('child_added', v => {
      const m = v.val(), [r, e, n] = String(m && m.tx || '').split('|');
      if (juega && +r === ronda && e === 'p') { if (ahora() - m.at < 4000) SOCO.empujon(n); return; }
      if (!juega || +r !== ronda || !(+e === 0 || +e === 1) || !Number.isFinite(m.at)) return;
      if (!primera) setTimeout(() => acaba(primera), 800);   // por si otro la ha cogido a la vez y su aviso viene de camino
      if (!primera || m.at < primera.at) primera = { at: m.at, e: +e, n: corto(n) };
    });
  }
  function mira() {
    if (!sabe) return;
    if (C && !yo && NET.id) {
      const q = lee();
      pon({ e: q.id === id && q.r === C.r && (q.e === 0 || q.e === 1) ? q.e : -1 });   // si ha recargado, a su equipo
    }
    if (C && C.f !== 'espera' && !juega && jefe() && gente().length === 1 && !GAME.running && !(yo && yo.l)) ficha({ f: 'espera' });   // no queda nadie: vuelve a estar libre
    const { L } = reparto();
    L.forEach((l, e) => l.forEach(p => { equipos[p.id] = e; }));
    if (C && C.f === 'juega' && C.r !== ronda && (GAME.running || yo && yo.l || lee().r === C.r && lee().id === id && lee().va)) arranca();
    anuncia();
    pinta();
  }
  // la lista la lleva el que manda, y solo mientras se espera
  function anuncia() {
    if (!C || !NET.connected) return;
    const n = nodo('partidas/players/' + id), ve = C.ab && C.f === 'espera' && jefe();
    if (!ve) { if (anuncia.ya) { anuncia.ya = ''; n.remove().catch(() => {}); } return; }
    const q = Math.min(gente().length, C.nj), k = [C.n, C.nj, C.j, q].join('|');
    if (anuncia.ya === k && Date.now() - anuncia.t < 20000) return;
    if (!anuncia.ya) n.onDisconnect().remove();
    anuncia.ya = k; anuncia.t = Date.now();
    n.set({ ch: 'partida', st: { n: C.n, tam: C.tam, nj: C.nj, j: C.j, q, t: ahora() } }).catch(() => {});
  }

  // =====================================================================================
  //  CREAR, ENTRAR Y SALIR
  // =====================================================================================
  const va = i => { guarda({}); location.href = location.pathname + (i ? '?partida=' + i : ''); };
  async function crea() {
    const n = corto(q('.paN')?.value.trim(), 18), nombre = q('.paYo');
    if (nombre) ponNombre(nombre.value);
    if (!$('nick').value.trim()) { nombre?.focus(); return; }
    if (crea.ya) return;
    if (!NET.connected) {
      crea.ya = true;
      nota('Conectando…');
      const bien = await netEspera(20000);
      crea.ya = false;
      if (el.hidden || !q('.paN')) return;   // ha cerrado mientras tanto
      if (!bien) { nota('No hay conexión. Mira si tienes internet y vuelve a darle'); return; }
    }
    const i = azar(6), st = { n: n || 'Partida de ' + myName().slice(0, 7), tam: TAMS.find(t => t >= cabe(nueva.nj)), nj: nueva.nj, j: nueva.j, ab: nueva.ab, f: 'espera', t0: 0, sem: 1, r: 0 };
    try { await nodo('g-' + i + '/players/sala').set({ ch: 'sala', st }); } catch (e) { nota('No se ha podido crear'); return; }
    va(i);
  }
  function ponNombre(t) { $('nick').value = t.trim().slice(0, 16); $('nick').dispatchEvent(new Event('input')); }
  async function sal() {
    const ultimo = gente().length < 2;
    try {
      const L = [nodo('g-' + id + '/players/' + NET.id).remove(), NET.me.remove()];
      if (ultimo) L.push(nodo('g-' + id + '/players/sala').remove(), ...[0, 1, 2].map(i => nodo('g-' + id + '/players/v' + i).remove()), nodo('partidas/players/' + id).remove());
      await Promise.race([Promise.all(L), new Promise(r => setTimeout(r, 1500))]);
    } catch (e) {}
    va('');
  }
  async function enlace() {
    const url = location.origin + location.pathname + '?partida=' + id, t = `¡Te reto en The Beach! Partida «${C ? C.n : ''}»: entra aquí`;
    if (navigator.share) { try { await navigator.share({ title: 'The Beach', text: t, url }); } catch (e) {} }
    else open('https://wa.me/?text=' + encodeURIComponent(t + ' ' + url), '_blank', 'noopener');
  }
  function nombra() {
    const n = q('.paYo');
    if (n) ponNombre(n.value);
    if (!$('nick').value.trim()) { n?.focus(); return false; }
    return true;
  }
  function listo() {
    if (!nombra()) return;
    sfxInit();
    pon({ l: yo && yo.l ? 0 : 1, n: myName() });
  }
  const falta = () => {
    const { L } = reparto();
    if (!L[0].length || !L[1].length) return 'Tiene que haber alguien en cada equipo';
    const no = L.flat().filter(p => !p.l);
    return no.length ? 'Falta: ' + no.map(p => p.n).join(', ') : '';
  };
  function empieza(bot) {
    if (!jefe() || !bot && falta()) return;
    const intro = C.j === 'rescate' ? SOCO.INTRO : caco() ? CACOS.intro(C.j) : 0, antes = intro ? intro * 1000 + (GAME.running ? 1500 : caco() ? 7000 : 5000) : GAME.running ? 7000 : 13000;   // en el rescate, primero la avioneta; en los cacos, el atraco
    ficha({ f: 'juega', bo: bot ? 1 : 0, r: C.r + 1, sem: 1 + (Math.random() * 1e9 | 0), t0: ahora() + antes }).then(mira);
  }
  function conBot() {   // solo en la sala: te toca un bot de rival
    if (!nombra()) return;
    sfxInit();
    if (!jefe() || gente().length > 1) return;
    pon({ l: 1, n: myName() });
    empieza(true);
  }
  function otra() {
    fin.hidden = true;
    CACOS.quita();
    if (C && C.f !== 'espera') ficha({ f: 'espera' });
    pon({ l: 0, e: mio });
    abre('sala');
  }

  // =====================================================================================
  //  LA PARTIDA
  // =====================================================================================
  const cargando = () => $('go').disabled || caco() && !window.__CAC || mer() && !window.__MER || C && C.j === 'rescate' && !window.__RMO;
  function arranca() {
    if (cargando()) { clearTimeout(arranca.t); arranca.t = setTimeout(mira, 400); return; }   // aún está cargando
    const vuelve = lee().id === id && lee().r === C.r && lee().va;   // ha recargado a mitad
    ronda = C.r; salida = C.t0; cogida = false; primera = gana = null; solos = 0; juega = true; fin.hidden = true;
    const { L, fuera } = reparto();
    if (fuera.some(p => p.id === NET.id) || !equipos.hasOwnProperty(NET.id)) { juega = false; return; }
    mio = equipos[NET.id];
    guarda({ id, r: ronda, e: mio, va: 1 });
    pon({ l: 0, e: mio });
    EQUIPO.fija(id + (caco() ? 'ar' : 'ra')[mio]);
    while (AG.COLA.length) AG.monta();
    if (AG.SITES[2]) AG.quita(2);
    bot = !!C.bo;
    const res = C.j === 'rescate', cac = caco(), enEquipo = e => reparto().L[e], jug = { id, j: C.j, ronda, mio, sem: C.sem, bot, jefe, lista: enEquipo, gana: (e, n) => acaba({ at: 0, e, n }), ganan,
      todos: L[0].length + L[1].length, equipo: i => equipos[i], nombre: i => i === 'bot' ? 'El bot' : (G[i] || {}).n || 'Otro', pon,
      avisa: (t, a) => NET.db.ref('salas/kite-wing-g-' + id + '/msgs/' + ronda + t + ahora() + NET.id).set({ at: ahora(), tx: [ronda, t, a].join('|') }).catch(() => {}) };
    sitio = res || cac ? null : ANFORA.donde(C.sem);
    MENUS.cierra();
    if (GAME.menu) sigue(); else if (!GAME.running) $('go').onclick();
    if (res) { SOCO.empieza(jug); for (const k in V) SOCO.llega(k, V[k]); }
    const n = Math.max(0, L[mio].findIndex(p => p.id === NET.id)), [x, z, h] = res ? SOCO.salida(mio, n) : [BASE.x + (mio ? 1 : -1) * (15 + 1.7 * n), BASE.z + 7, -Math.PI / 2];
    if (!res && !cac && bot) BOTS.anfora(jug);
    if (!vuelve || ahora() < salida) {
      landAt(x, z);
      WK.none = true; WK.gear = null; nude();
      WK.cy = R.h = h;
      WK.look = null;
      arranca.p = [R.x, R.z];
    } else arranca.p = null;
    if (cac) { CACOS.empieza(jug, n, yo.ve); arranca.p = null; }
    document.body.classList.add('enpartida');
    prev = 0;
    say('', 'info', 0.1); msg('');
  }
  function coge() {
    cogida = true;
    const n = NET.db.ref('salas/kite-wing-g-' + id + '/msgs/' + ronda + '-' + NET.id);
    n.set({ at: firebase.database.ServerValue.TIMESTAMP, tx: ronda + '|' + mio + '|' + myName() }).catch(() => { cogida = false; });
    sfxThump(660, 0.3, 0.3);
    say('¡LA TIENES!', 'clean', 1.5);
  }
  // el final de polis y cacos: lo dice quien llega, o a quien cogen el último; gana el aviso más temprano
  function ganan(e, n = e === mio ? myName() : '') {
    if (cogida || !juega) return;
    cogida = true;
    if (bot) { acaba({ at: 0, e, n }); return; }
    NET.db.ref('salas/kite-wing-g-' + id + '/msgs/' + ronda + '-' + NET.id).set({ at: firebase.database.ServerValue.TIMESTAMP, tx: [ronda, e, n].join('|') }).catch(() => { cogida = false; });
  }
  function acaba(w) {
    if (!juega || !w) return;
    juega = false; gana = w;
    guarda({ id, r: ronda, e: mio });
    ANFORA.quita(); SOCO.acaba(); BOTS.quita();
    const cac = CACOS.on;
    if (cac) { CACOS.final(w); CACOS.acaba(); }
    document.body.classList.remove('enpartida');
    chip.hidden = cuenta.hidden = true;
    if (jefe()) ficha({ f: 'fin' });
    const si = w.e === mio, [t, c] = eq(w.e);
    fin.innerHTML = `<b style="color:${c}">¡GANAN LOS ${t}!</b><span></span>
      <div><button class="bo" data-p="sal">Salir</button><button class="bo si" data-p="otra">Otra partida</button></div>`;
    if (cac) fin.querySelector('span').textContent = w.e ? (w.n || 'El caco') + (mer() ? ' ha entregado el dinero del barco' : ' ha llegado a su escondite con el botín')
      : mer() ? 'Ni un saco ha llegado a su sitio' : 'El botín vuelve a la gasolinera';
    else fin.querySelector('span').textContent = w.n ? w.n + (C && C.j === 'rescate' ? ' ha llegado con la víctima' : ' tiene el ánfora') : 'El otro equipo se ha ido';
    if (cac) setTimeout(() => { if (!juega && CACOS.fin) fin.hidden = false; }, 3400); else fin.hidden = false;   // primero se ve la escena
    sfxThump(si ? 720 : 240, 0.5, 0.3);
  }
  // en cada fotograma (juego.js)
  function tick(dt) {
    CACOS.trasFin(dt, GAME.t);
    if (!juega) return;
    const t = ahora(), q = salida - t, res = SOCO.on;
    if (res) {
      SOCO.tick(dt, q);
      if (!juega) return;
    }
    if (CACOS.on) { cacos(dt, q, t); return; }
    if (q > 0 && arranca.p) {   // en la salida nadie se mueve
      [R.x, R.z] = arranca.p; WK.sp = 0;
      const n = Math.ceil(q / 1000),
        r = res && q > (SOCO.INTRO - AVIONETA.DURA) * 1000, h = r ? SOCO.rotulo(q) || `<small>${JUEGOS.rescate.nm}</small>` : n > 3 ? `<small>Eres de los</small><b style="color:${eq(mio)[1]}">${eq(mio)[0]}</b><small>${res ? 'a por la moto y al círculo rojo del mapa' : 'encuentra el ánfora en el fondo del mar'}</small>` : `<b>${n}</b>`;
      if (prev !== h) { cuenta.innerHTML = prev = h; if (n < 4 && !r) sfxThump(420, 0.12, 0.2); }
      cuenta.hidden = false;
      $('trick').style.opacity = $('msg').style.opacity = 0;   // que no se pise con los avisos de siempre
      return;
    }
    if (!cuenta.hidden) { cuenta.hidden = true;
      say(res ? '¡CORRE A LA MOTO!' : '¡A POR EL ÁNFORA!<small>mira el círculo del mapa</small>', 'clean', 2.2); sfxThump(840, 0.35, 0.3); }
    arranca.p = null;
    const p = APN.on;
    if (!res) {
      if (!cogida && p.v && ANFORA.toca(p.x, p.y, p.z)) coge();
      ANFORA.tick(dt, p);
      if (bot) BOTS.tick(dt, GAME.t, pista());
      if (!juega) return;
    }
    if ((tick.t = (tick.t || 0) - dt) > 0) return;
    tick.t = 0.5;
    const seg = Math.max(0, (t - salida) / 1000), txt = `${Math.floor(seg / 60)}:${String(Math.floor(seg % 60)).padStart(2, '0')}`,
      k = pista(), nuevo = !res && tick.k !== k && k > 0;
    chip.innerHTML = `<i style="background:${eq(mio)[1]}"></i>${txt}<small>${res ? SOCO.letrero() : k < ANFORA.RADIOS.length - 1
      ? 'pista ' + (60 - Math.floor(seg % 60)) + ' s' : ''}</small>`;
    chip.hidden = false;
    if (nuevo && tick.k !== undefined) { msg('El círculo del mapa es más pequeño', 2); sfxThump(560, 0.16, 0.14); }
    tick.k = k;
    // si el otro equipo se ha ido del todo, un rato de margen por si vuelve
    if (bot || reparto().L[1 - mio].length) solos = 0; else if (!solos) solos = t;
    else if (t - solos > ABANDONO && !cogida) {
      cogida = true;
      nodo('g-' + id + '/msgs/' + ronda + '-x').set({ at: firebase.database.ServerValue.TIMESTAMP, tx: ronda + '|' + mio + '|' }).catch(() => {});
    }
  }
  let salen = false;
  function cacos(dt, q, t) {
    CACOS.tick(dt, q);
    if (!juega) return;
    if (q > 0) {
      const ci = CACOS.cine, n = Math.ceil(q / 1000), h = ci ? CACOS.rotulo(q) : n > 3 ? '' : `<small>${mio ? mer() ? '¡Corre al Náutico!' : '¡Corre a Puerto City!' : '¡A por el caco!'}</small><b>${n}</b>`;
      if (prev !== h) { cuenta.innerHTML = prev = h; if (!ci && n < 4) sfxThump(420, 0.12, 0.2); }
      cuenta.hidden = !h; chip.hidden = true; salen = false;
      $('trick').style.opacity = $('msg').style.opacity = 0;
      return;
    }
    if (!salen) {
      salen = true; cuenta.hidden = true;
      sfxThump(840, 0.35, 0.3);
      say(mio ? '¡ACELERA!<small>sigue la brújula</small>' : '¡A POR ÉL!<small>sigue la brújula</small>', 'clean', 2);
    }
    if ((tick.t = (tick.t || 0) - dt) > 0) return;
    tick.t = 0.5;
    const s = Math.floor((t - salida) / 1000);
    chip.innerHTML = `<i style="background:${eq(mio)[1]}"></i>${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}<small>${CACOS.letrero()}</small>`;
    chip.hidden = false;
    if (bot || reparto().L[1 - mio].length) solos = 0; else if (!solos) solos = t; else if (t - solos > ABANDONO) ganan(mio);   // se han ido todos los otros
  }
  const pista = () => clamp(Math.floor((ahora() - salida) / 60000), 0, ANFORA.RADIOS.length - 1);
  function dibuja(g, xy) {   // el círculo, en los dos mapas
    if (juega && SOCO.on) SOCO.dibuja(g, xy);
    if (juega && CACOS.on) CACOS.dibuja(g, xy);
    if (!juega || !sitio) return;
    const [x, z, r] = ANFORA.circulo(pista()), [u, v] = xy(x, z),
      [a, b] = xy(x + r, z), q = Math.hypot(a - u, b - v);
    g.fillStyle = 'rgba(255,208,70,.22)'; g.strokeStyle = '#ffd046'; g.lineWidth = 3;
    g.beginPath(); g.arc(u, v, Math.max(q, 5), 0, TAU); g.fill(); g.stroke();
  }
  // saltar de un sitio a otro no vale mientras se juega. Lo preguntan el mapa, Actividades, los amigos y los atajos
  function quieto() {
    if (!juega) return false;
    say('EN LA PARTIDA NO SE SALTA<small>hay que ir de verdad</small>', 'info', 1.8);
    return true;
  }

  // =====================================================================================
  //  LAS PANTALLAS
  // =====================================================================================
  const nueva = { j: 'rescate', nj: 2, ab: 1 },
    div = (i, c, donde) => { const e = document.createElement('div'); e.id = i; if (c) e.className = c; e.hidden = true; donde.append(e); return e; };
  const el = div('partida', 'capa', document.body), fin = div('paFin', '', document.body),
    cuenta = div('paCuenta', '', document.body), chip = div('paChip', '', $('hud'));
  const q = s => el.querySelector(s), nota = t => { const e = q('.paNota'); if (e) e.textContent = t; };
  const cab = t => `<header><h2>${t}</h2><button class="cx" data-p="x" aria-label="Cerrar">${ICO.svg('x')}</button></header>`;
  const campo = () => $('nick').value.trim() && !q('.paYo') ? ''
    : '<label>Tu nombre<input class="paYo" maxlength="16" autocomplete="off" enterkeyhint="done"></label>';
  const uno = (k, v, t, d = '') => `<button class="bo${nueva[k] === v ? ' ya' : ''}" data-p="${k}" data-v="${v}">${t}${d}</button>`;
  function crear() {
    return cab('Crear partida') + `<label>Nombre
      <input class="paN" maxlength="18" placeholder="Los del Puerto" autocomplete="off" enterkeyhint="done"></label>${campo()}
      <div class="paF">${Object.keys(JUEGOS).map(k => uno('j', k, JUEGOS[k].nm)).join('')}<i></i><span class="paG">${uno('ab', 1, 'Abierta')}${uno('ab', 0, 'Privada')}</span></div>
      <div class="paF paJ"><span>Jugadores</span>${[2, 3, 4, 5, 6, 7, 8].map(n => uno('nj', n, n)).join('')}<small>${contra(nueva.nj)}</small></div>
      <p><b>${JUEGOS[nueva.j].nm}</b> ${JUEGOS[nueva.j].corto}</p>
      <footer><small class="paNota">${nueva.ab ? 'Entra quien quiera, y si no viene nadie, contra un bot' : 'Solo con tu enlace, o contra un bot'}</small>
      <button class="bo si" data-p="crea">Crear</button></footer>`;
  }
  function abiertas() {
    const L = Object.entries(lista).filter(([, s]) => ahora() - s.t < 60000 && s.q < s.nj).sort((a, b) => b[1].t - a[1].t);
    return cab('Partidas') + `<div class="paL">${L.map(([i, s]) => `<div><b>${esc(s.n)}</b><span>${JUEGOS[s.j].nm} · ${contra(s.nj)} · ${s.q} de ${s.nj}</span>
      <button class="bo si" data-p="entra" data-v="${i}">Entrar</button></div>`).join('') || '<p>Ahora mismo no hay ninguna abierta.</p>'}</div>
      <footer><small class="paNota"></small><button class="bo" data-p="nueva">Crear partida</button></footer>`;
  }
  const cara = p => `<span class="cara" style="background-image:url(rider-${RNAMES[p.ch] ? p.ch : 'kai'}.jpg?v=3)"></span>`;
  function como() {   // las reglas, al entrar; luego se vuelven a ver con el botón de la sala
    const g = JUEGOS[C.j];
    return cab(g.nm) + `<div class="paR">${g.como(C.nj).map(([i, t]) => `<div>${ICO.svg(i)}<span>${t}</span></div>`).join('')}</div>
      <footer><small class="paNota"></small><button class="bo si" data-p="vale">Entendido</button></footer>`;
  }
  function sala() {
    const solo = (t, x) => cab('Partida') + `<p>${t}</p>
      <footer><small class="paNota"></small>${x || ''}<button class="bo si" data-p="sal">Volver a la playa</button></footer>`;
    if (!sabe) return solo('Conectando…');
    if (!C) return solo('Esa partida ya no existe.');
    const { L, fuera } = reparto(), dentro = !fuera.some(p => p.id === NET.id);
    if (C.f === 'juega' && !juega) return solo('Esta partida ya ha empezado. Espera a que acabe o crea otra.');
    if (!dentro) return solo('La partida está llena.');
    if (!leido && C.f === 'espera') return como();
    const f = falta(), van = L[0].length + L[1].length, tope = cabe(C.nj), carga = cargando(), nadie = gente().length === 1;
    const col = e => `<div class="paE" style="--c:${eq(e)[1]}"><h3>${eq(e)[0]}<small>${L[e].length}</small></h3>${L[e].map(p =>
      `<div>${cara(p)}<b>${esc(p.n)}</b>${caco() && window.__CAC ? ICO.svg(mer() ? 'jetski' : tipo(e, p.ve)[2]) : ''}${p.l ? ICO.svg('check') : '<small>…</small>'}</div>`).join('')}${L[e].length < tope && !L[e].some(p => p.id === NET.id)
      ? `<button class="bo" data-p="eq" data-v="${e}">Ir a este equipo</button>` : ''}</div>`;
    return cab(esc(C.n) + `<small>${van} de ${C.nj} jugadores</small>`) + `<div class="paF"><b>${JUEGOS[C.j].nm}</b><button class="bo" data-p="reglas">Cómo se juega</button></div>` + campo() + `<div class="paC">${col(0)}${col(1)}</div>${caco() && window.__CAC ? vehiculos(L) : ''}
      <footer><button class="bo" data-p="sal">Salir</button><button class="bo" data-p="enlace">${ICO.svg('brand-whatsapp')}Invitar</button>
      <small class="paNota">${nadie ? 'Invita a alguien o juega contra un bot' : jefe() ? esc(f) : f ? esc(f) : 'Empieza ' + esc(gente()[0].n)}</small>
      ${nadie && jefe() ? `<button class="bo si" data-p="conBot" ${carga ? 'disabled' : ''}>${carga ? 'Cargando…' : 'Contra un bot'}</button>`
        : `<button class="bo ${yo && yo.l ? 'ya' : 'si'}" data-p="listo" ${carga ? 'disabled' : ''}>${carga ? 'Cargando…' : yo && yo.l ? 'Listo' : 'Estoy listo'}</button>`}
      ${jefe() && !nadie ? `<button class="bo si" data-p="empieza" ${f ? 'disabled' : ''}>Empezar</button>` : ''}</footer>`;
  }
  const tipo = (e, k) => CACOS.TIPOS[e].find(q => q[0] === k) || CACOS.TIPOS[e][0];
  function vehiculos(L) {   // con qué sales, según tu equipo
    if (mer()) return '';   // todos en moto de agua
    const e = L[1].some(p => p.id === NET.id) ? 1 : 0, y = tipo(e, yo && yo.ve)[0];
    return `<div class="paF paV"><span>Sales con</span>${CACOS.TIPOS[e].map(([k, n, i]) =>
      `<button class="bo${k === y ? ' ya' : ''}" data-p="ve" data-v="${k}">${ICO.svg(i)}${n}</button>`).join('')}</div>`;
  }
  function pinta() {
    const t = id ? ['Sala de la partida', 'Salir de la partida'] : ['Crear partida', 'Partidas'];
    if (pinta.t !== t[0]) { pinta.t = t[0];
      $('iPart').children[0].innerHTML = ICO.svg('trophy') + t[0]; $('iPart').children[1].innerHTML = ICO.svg(id ? 'logout' : 'users') + t[1]; }
    if (el.hidden) return;
    const h = '<div class="caja">' + { crear, abiertas, sala }[vista]() + '</div>';
    if (pinta.h === h) return;
    const a = [...el.querySelectorAll('input')].map(e => [e.className, e.value, e === document.activeElement]);   // lo que se estaba escribiendo no se pierde
    el.innerHTML = pinta.h = h;
    for (const [c, v, f] of a) { const e = q('.' + c); if (e) { e.value = v; if (f) e.focus(); } }
  }
  function oye(si) {   // la lista solo se escucha mientras se mira
    if (!NET.db || !!oyeLista === si) return;
    if (!si) { oyeLista.off(); oyeLista = null; return; }
    lista = {}; oyeLista = nodo('partidas/players');
    const f = v => {
      const s = v.val() && v.val().st;
      if (/^[a-z0-9]{6}$/.test(v.key) && s && TAMS.includes(s.tam) && Object.keys(lista).length < 60) lista[v.key] = { n: corto(s.n, 18), nj: cuantos(s), j: JK(s.j),
          q: num(s.q), t: num(s.t) };
      pinta();
    };
    oyeLista.on('child_added', f); oyeLista.on('child_changed', f); oyeLista.on('child_removed', v => { delete lista[v.key]; pinta(); });
  }
  function abre(v) { vista = v; pinta.h = ''; if (el.hidden) MENUS.abre('partida'); oye(v === 'abiertas'); pinta(); }
  const HACE = {
    x: () => MENUS.cierra(), nueva: () => abre('crear'), crea, sal, enlace, listo, conBot, empieza: () => empieza(), otra, vale: () => { leido = true; pinta(); }, reglas: () => { leido = false; pinta(); },
    j: v => { nueva.j = v; pinta(); },
    nj: v => { nueva.nj = +v; pinta(); }, ab: v => { nueva.ab = +v; pinta(); }, eq: v => pon({ e: +v, l: 0 }), ve: v => pon({ ve: v }),
    entra: v => { va(v); },
  };
  for (const e of [el, fin]) e.addEventListener('click', v => { const b = v.target.closest('button[data-p]'); if (b && !b.disabled) HACE[b.dataset.p](b.dataset.v); });
  el.addEventListener('keydown', e => e.stopPropagation());
  $('iPart').children[0].onclick = () => abre(id ? 'sala' : 'crear');
  $('iPart').children[1].onclick = () => id ? sal() : abre('abiertas');
  $('paPartida').hidden = !id;
  $('paPartida').onclick = sal;
  if (id) {
    document.body.classList.add('conpartida');
    const i = setInterval(() => { if (!NET.db) return; clearInterval(i); conecta(); }, 200);
    abre('sala');
  }
  setInterval(() => { if (el.hidden) oye(false); if (id && sabe) mira(); else pinta(); }, 1000);
  pinta();
  return {
    tick, dibuja, quieto, abre, crea, listo, empieza, sal, otra, reparto, jefe, id,
    espera: () => !!id && !juega && !gana,   // en la sala, antes de empezar: aún no se juega
    rival: i => juega && equipos[i] === 1 - mio,   // al otro equipo no se le ve en el mapa
    get juega() { return juega; }, get C() { return C; }, get G() { return G; },
    get gana() { return gana; }, get mio() { return mio; }, get salida() { return salida; },
  };
})();
window.__PDA = PARTIDA;   // inicio.js pregunta si ya está: JUGAR se puede tocar antes de que llegue este archivo
