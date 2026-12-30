'use strict';
// =====================================================================================
//  LA CRONO DEL CIRCUITO: con un buggy te paras en la salida, el semáforo cuenta tres y son tres vueltas. Solo contra el reloj o, si hay otro
//  jugador parado también en la salida, uno contra otro: los dos con el mismo semáforo y gana quien haga menos tiempo.
//  El reloj y las vueltas los ven también quien va de pasajero y los que están por el circuito.
//  Si te alejas del recorrido conduciendo, o te bajas, deja de contar. Atajando no se suman metros: hay que volver por donde ibas.
//  Mientras no vuelvas, una señal enorme marca el sitio y arriba una flecha dice hacia dónde queda y a cuántos metros (guia).
//  Y contra los que lleva el juego (rivales.js), los que se elijan arriba antes de salir.
//  En la sala: st.bg = [fase, número de crono, metros recorridos, tiempo en décimas, con quién, mejor vuelta, cuántos rivales]. Las fases, en FASE.
// =====================================================================================
const CRONO = (() => {
  const { W, LARGO } = TRAZO, FASE = { no: 0, linea: 1, cuenta: 2, corre: 3, fin: 4 }, VUELTAS = 3, LEJOS = 20, GUARDA = 'beach-crono';
  const S = { f: 'no', n: 0, t: 0, tq: 0, pr: 0, vt: 0, vuelta: 0, tv: 0, v: [], tot: 0, riv: null, sale: false, de: null, luzD: -1, fuera: 0, mal: 0,
    x: 0, z: 0, h: 0, verde: 0, nb: 0 };
  let MEJOR = { tot: 0, vuelta: 0 };
  try {
    MEJOR = { ...MEJOR, ...JSON.parse(localStorage.getItem(GUARDA) || '{}') };
  } catch (e) { /* sin memoria del navegador, el récord dura lo que la partida */ }
  const mt = s => {
    const d = Math.round(s * 10);
    return `${Math.floor(d / 600)}:${String(Math.floor(d / 10) % 60).padStart(2, '0')}.${d % 10}`;
  };
  const caja = document.createElement('div');
  caja.id = 'croM';
  caja.hidden = true;
  caja.innerHTML = '<b></b><u></u><i></i>';
  $('hud').append(caja);
  const [eV, eT, eR] = caja.children;

  // ---- los demás
  const vivo = P => P && P.st && P.st.p && performance.now() - P.seen < 4500;
  const suya = id => {
    const P = NET.peers[id];
    return vivo(P) && P.st.bg || null;
  };
  const nom = id => String((NET.peers[id] && NET.peers[id].st && NET.peers[id].st.n) || 'el otro').slice(0, 12);
  const enLinea = () => Object.keys(NET.peers).sort().find(id => (suya(id) || [])[0] === FASE.linea);
  // otro que viene hacia la salida con su buggy: se le espera un poco
  const corre2 = P => { const c = CARS[P.st.j[11]]; return !!c && !!(c.K.bug || c.K.cross); };   // en buggy o en moto de motocross
  const viene = () => Object.values(NET.peers).find(P => vivo(P) && P.st.j && P.st.j[14] && corre2(P) &&
    !(P.st.bg && P.st.bg[0] > 1) && Math.hypot(P.st.j[0] - PX[0], P.st.j[2] - PX[1]) < 60);
  const PX = TRAZO.punto(-5);

  const llevo = () => WK.ph === 'drive' && (CAR.K.bug || CAR.K.cross) && !CAR.off && R.state === 'walk' && GAME.running;
  const cambia = f => {
    S.f = f;
    S.t = 0;
  };
  function lejos(x, z) {   // metros a la pista
    let b = 1e9;
    for (let i = 0; i < TRAZO.M; i += 4) b = Math.min(b, (TRAZO.SX[i] - x) ** 2 + (TRAZO.SZ[i] - z) ** 2);
    return Math.sqrt(b);
  }
  function para(txt) {
    cambia('no');
    S.riv = null;
    S.sale = true;
    PISTA.semaforo(0);
    if (txt) say('CRONO PARADA<small>' + txt + '</small>', 'info', 2.4);
  }
  // ¿está parado detrás de la línea y mirando hacia delante?
  function sitio() {
    const q = TRAZO.donde(CAR.x, CAR.z);
    if (!q || Math.abs(q[1]) > W + 3 || q[0] < LARGO - 18 && q[0] > 4) return null;
    return Math.abs(angDiff(CAR.h, TRAZO.punto(q[0])[2])) < 0.9 ? 'bien' : 'reves';
  }
  // los rivales del juego que caben: hay cuatro buggys
  const caben = () => (S.riv ? 2 : 3);
  function cuenta(n, riv, suyos) {   // suyos: los rivales que ya había elegido el otro
    S.riv = riv;
    S.nb = suyos === undefined ? RIVAL.cuantos('bug', caben()) : clamp(suyos | 0, 0, caben());
    Object.assign(S, { n, riv, x: CAR.x, z: CAR.z, h: CAR.h });
    cambia('cuenta');
    say(riv ? `CONTRA ${esc(nom(riv)).toUpperCase()}<small>tres vueltas</small>` : S.nb ? `CARRERA A 3 VUELTAS<small>contra ${S.nb} ${S.nb > 1 ? 'rivales' : 'rival'}</small>` : 'CRONO A 3 VUELTAS<small>contra el reloj</small>', 'info', 1.4);
  }
  function sal() {
    const q = TRAZO.donde(CAR.x, CAR.z);
    cambia('corre');
    Object.assign(S, { pr: q ? q[0] > LARGO / 2 ? q[0] - LARGO : q[0] : 0, vuelta: 0, tv: 0, v: [], tot: 0, fuera: 0, mal: 0, verde: 2.5, sale: true });
    PISTA.semaforo(0, true);
    sfxBurst(0.3, 900, 1500, 0.2);
    say('¡YA!', 'clean', 0.9);
  }
  function acaba() {
    S.tot = S.t;
    const v = Math.min(...S.v), rec = !MEJOR.tot || S.tot < MEJOR.tot, r = S.riv && suya(S.riv);
    MEJOR = { tot: rec ? S.tot : MEJOR.tot, vuelta: MEJOR.vuelta ? Math.min(MEJOR.vuelta, v) : v };
    try {
      localStorage.setItem(GUARDA, JSON.stringify(MEJOR));
    } catch (e) { /* da igual */ }
    cambia('fin');
    S.dicho = !S.riv;
    const p = 1 + RIVAL.bug.antes(S.tot);   // el puesto entre los que lleva el juego
    if (GAME.running) R.score += S.nb ? 700 - p * 100 : 300;
    sfxBurst(0.5, 700, 1800, 0.2);
    if (r && r[0] >= FASE.corre) resultado();
    else say(`${S.nb ? p === 1 ? '¡HAS GANADO!' : `${p}º DE ${S.nb + 1}` : mt(S.tot)}<small>${S.nb ? mt(S.tot) + ' · ' : ''}${rec ? '¡récord tuyo!' : 'tu récord: ' + mt(MEJOR.tot)} · mejor vuelta ${mt(v)}</small>`, 'clean', 5);
  }
  function resultado() {   // uno contra otro: gana el de menos tiempo, no el primero que llega a la pantalla
    const r = suya(S.riv), n = esc(nom(S.riv)).toUpperCase();
    if (S.dicho) return;
    if (r && r[0] === FASE.fin && r[1] === S.n) {
      const d = r[3] / 10 - S.tot;
      say(d >= 0 ? `¡HAS GANADO A ${n}!<small>${mt(S.tot)} · por ${mt(d)}</small>` : `GANA ${n}<small>${mt(r[3] / 10)} · tú, ${mt(S.tot)}</small>`,
        d >= 0 ? 'clean' : 'fall', 6);
    } else if (!r || r[0] !== FASE.corre || r[1] !== S.n) say(`${mt(S.tot)}<small>${n} se ha ido: ganas tú</small>`, 'clean', 5);
    else if (S.t < 0.1) {
      say(`${mt(S.tot)}<small>¡primero en llegar!</small>`, 'clean', 4);
      return;
    } else return;
    S.dicho = true;
  }

  // =====================================================================================
  const paso = {
    no() {
      if (!llevo()) return;
      const q = sitio();
      if (q || Math.hypot(CAR.x - PX[0], CAR.z - PX[1]) < 60) RIVAL.elige('bug', 3);
      if (!q || S.t > 4) S.sale = false;   // recién parada, un respiro antes de otra
      if (!q) return;
      if (S.sale || Math.abs(CAR.v) > 0.6) return;
      if (q === 'reves') {
        msg('DALE LA VUELTA AL BUGGY PARA LA CRONO', 1);
        return;
      }
      cambia('linea');
    },
    linea(dt) {
      if (!llevo() || sitio() !== 'bien' || Math.abs(CAR.v) > 1.2) {
        para();
        S.sale = false;
        return;
      }
      if (RIVAL.elige('bug', 3)) S.t = -1.2;   // eligiendo: que no salga aún
      // si el otro ya ha empezado la cuenta conmigo, me uno a ella
      const m = Object.keys(NET.peers).find(id => (suya(id) || [])[0] === FASE.cuenta && suya(id)[4] === NET.id);
      if (m) {
        cuenta(suya(m)[1], m, suya(m)[6]);
        return;
      }
      // y si acaba de empezarla solo, también: los dos con el mismo semáforo
      const w = Object.keys(NET.peers).sort().find(id => (suya(id) || [])[0] === FASE.cuenta && suya(id)[3] < 26);
      if (w) {
        const s = suya(w)[3] / 10;
        cuenta(suya(w)[1], w, suya(w)[6]);
        S.t = s;
        return;
      }
      const o = enLinea(), v = viene();
      if (o && S.t > 0.8) {
        if (NET.id < o || S.t > 4) cuenta(Math.max(S.n, suya(o)[1] || 0) + 1, o);   // la pone en marcha uno de los dos
      } else if (v && S.t < 12) msg(`ESPERANDO A ${nom(v.id).toUpperCase()}… ${Math.ceil(12 - S.t)}`, 0.5);
      else if (!o && S.t > 2.6) cuenta(S.n + 1, null);
    },
    cuenta() {   // quieto en la línea, dando gas si quieres
      S.riv ||= Object.keys(NET.peers).find(id => (suya(id) || [])[4] === NET.id && suya(id)[1] === S.n) || null;   // se me ha unido otro
      S.nb = Math.min(S.nb, caben());
      if (!llevo()) {
        para('te has bajado');
        return;
      }
      Object.assign(CAR, { x: S.x, z: S.z, h: S.h, vh: S.h, v: 0 });
      const n = Math.floor(S.t - 0.6);
      if (n !== S.luz && n >= 0 && n < 3) {
        PISTA.semaforo(n + 1);
        sfxBurst(0.16, 620, 600, 0.2);
        say(String(3 - n), 'info', 0.8);
      }
      S.luz = n;
      if (S.t > 3.6) sal();
    },
    corre(dt) {
      if (!llevo()) {
        para('te has bajado del buggy');
        return;
      }
      // parado otra vez en la salida: quiere empezar de nuevo
      S.otra = S.t > 6 && Math.abs(CAR.v) < 0.6 && sitio() === 'bien' ? S.otra + dt : 0;
      if (S.otra > 2.5) {
        para();
        S.sale = false;
        return;
      }
      if (S.t < 2) S.riv ||= Object.keys(NET.peers).find(id => (suya(id) || [])[4] === NET.id && suya(id)[1] === S.n) || null;
      const q = TRAZO.donde(CAR.x, CAR.z), L = q ? 0 : lejos(CAR.x, CAR.z);
      S.fuera = L > LEJOS ? S.fuera + dt : 0;
      if (S.fuera > 5 || L > 70) {
        para('te has ido del recorrido');
        return;
      }
      let bien = false;
      if (q) {
        const a = ((S.pr % LARGO) + LARGO) % LARGO, d = ((q[0] - a + LARGO * 1.5) % LARGO) - LARGO / 2;
        bien = Math.abs(d) < 32;
        if (bien) S.pr += d;
      }
      S.mal = bien ? 0 : S.mal + dt;
      if (S.pr >= (S.vuelta + 1) * LARGO) {
        const v = S.t - S.tv;
        S.v.push(v);
        S.tv = S.t;
        S.vuelta++;
        if (S.vuelta >= VUELTAS) {
          acaba();
          return;
        }
        say(`VUELTA ${S.vuelta} · ${mt(v)}<small>${S.vuelta === VUELTAS - 1 ? '¡última vuelta!' : 'quedan ' + (VUELTAS - S.vuelta)}</small>`, 'clean', 2);
        sfxBurst(0.2, 1200, 1500, 0.16);
      }
    },
    fin() {
      if (S.riv) resultado();
      if (S.t > 40 && S.dicho || S.t > 240) para();
      else if (llevo() && S.t > 6 && sitio() && Math.abs(CAR.v) < 0.6) {   // otra vez en la salida
        S.sale = false;
        cambia('no');
      }
    },
  };
  // ---- por dónde hay que volver: una señal a lo ancho de la pista, con su haz de luz, y la flecha con los metros
  const guia = (() => {
    const o = new T.Group(), AN = 4.2, cv = canvasTex(512, 128, (c, w, h) => {
      c.fillStyle = '#ff7a1a';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#fff';
      c.fillRect(0, 0, w, 7);
      c.fillRect(0, h - 7, w, 7);
      c.font = '900 58px Arial';
      c.textAlign = 'center';
      c.fillText('VUELVE AQUÍ', w / 2, 84);
    }), M_ = [], cil = (r, l, c, p) => [new T.CylinderGeometry(r, r, l, 14), c, p];
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) M_.push(cil(0.09, 0.6, i % 2 ? 0xffffff : 0xe8461c, [s * AN, 0.1 + i * 0.6, 0]));
    const chapa = new T.PlaneGeometry(AN * 2, 1.7), mt = new T.MeshBasicMaterial({ map: cv });
    for (const s of [0, 1]) {
      const p = new T.Mesh(chapa, mt);
      p.position.set(0, 3.3, s ? -0.03 : 0.03);
      p.rotation.y = s * Math.PI;
      o.add(p);
    }
    const flecha = new T.Shape([[0, 1.1], [1.5, -0.4], [1.5, -1.3], [0, 0.2], [-1.5, -1.3], [-1.5, -0.4]].map(p => new T.Vector2(...p))), fl = [];
    for (let i = 0; i < 3; i++) {   // en el suelo, hacia dónde se sigue
      const m = new T.Mesh(new T.ShapeGeometry(flecha), new T.MeshBasicMaterial({ color: 0xffd23a, transparent: true, side: T.DoubleSide,
        depthTest: false }));
      m.rotation.set(-Math.PI / 2, 0, 0);
      m.renderOrder = 3;
      o.add(m);
      fl.push(m);
    }
    const haz = new T.Mesh(new T.CylinderGeometry(1.1, 1.1, 46, 20, 1, true), new T.MeshBasicMaterial({ color: 0xff8a2b, transparent: true,
      opacity: 0.34, depthWrite: false,
      side: T.DoubleSide, fog: false }));
    haz.position.y = 23 + 4.2;
    o.add(haz, new T.Mesh(mergeParts(M_), MAT(0xffffff, 0.5, 0, { vertexColors: true })));
    o.visible = false;
    scene.add(o);
    const el = document.createElement('div');
    el.id = 'croV';
    el.hidden = true;
    el.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 2l8 10h-5v10h-6v-10h-5z"/></svg><span></span>';
    $('hud').append(el);
    const mira = V3();
    let en = false, pr = -1;
    return on => {
      if (on !== en) {
        en = on;
        o.visible = on;
        el.hidden = !on;
        if (!on && S.f === 'corre') say('¡SIGUE!', 'clean', 0.8);
      }
      if (!on) return;
      const [x, z, h] = TRAZO.punto(S.pr), y = groundH(x, z);
      if (pr !== S.pr) {
        pr = S.pr;
        o.position.set(x, y, z);
        o.rotation.y = -h - Math.PI / 2;   // la chapa, de lado a lado de la pista
        fl.forEach((m, i) => {
          const q = TRAZO.punto(S.pr + 3 + i * 3);
          m.position.copy(o.worldToLocal(V3(q[0], groundH(q[0], q[1]) + 0.35, q[1])));
        });
      }
      fl.forEach((m, i) => { m.material.opacity = 0.35 + 0.65 * Math.max(0, Math.sin(GAME.t * 6 - i)); });
      const d = Math.hypot(x - CAR.x, z - CAR.z), v = camera.getWorldDirection(mira), a = angDiff(Math.atan2(v.z, v.x),
        Math.atan2(z - camera.position.z, x - camera.position.x));
      el.firstChild.style.transform = `rotate(${a.toFixed(2)}rad)`;
      const t = `Vuelve a la señal · ${Math.round(d)} m`;
      if (el.lastChild.textContent !== t) el.lastChild.textContent = t;
    };
  })();
  // ---- la crono de otro: la ve quien va con él en el buggy y quien está por el circuito sin estar corriendo
  function deQuien() {
    if (S.f === 'cuenta' || S.f === 'corre' || S.f === 'fin' && S.t < 8 && WK.ph !== 'pass' || !GAME.running) return null;
    const corre = id => {
      const f = (suya(id) || [])[0];
      return f === FASE.cuenta || f === FASE.corre || f === FASE.fin;
    };
    if (WK.ph === 'pass' && WK.pa && corre(WK.pa.id)) return WK.pa.id;
    if (R.state !== 'walk' || Math.hypot(R.x - PX[0], R.z - PX[1]) > 320) return null;
    return Object.keys(NET.peers).filter(corre).sort((a, b) => suya(b)[2] - suya(a)[2])[0] || null;
  }
  function ajena() {
    const id = deQuien(), q = id && suya(id);
    if (!q) {
      if (S.de && S.luzD > 0) PISTA.semaforo(0);
      S.de = null;
      S.luzD = -1;
      return false;
    }
    const clave = id + q[0] + '/' + q[1];
    if (S.de !== clave) Object.assign(S, { de: clave, t0: q[3] / 10, r0: performance.now(), luzD: -1 });
    // entre un mensaje y otro, el reloj sigue solo
    const suyo = q[3] / 10, aqui = S.t0 + (performance.now() - S.r0) / 1000;
    if (Math.abs(aqui - suyo) > 0.7 || q[0] === FASE.fin) Object.assign(S, { t0: suyo, r0: performance.now() });
    const t = q[0] === FASE.fin ? suyo : S.t0 + (performance.now() - S.r0) / 1000;
    if (q[0] === FASE.cuenta) {
      const n = Math.min(3, Math.floor(t - 0.6) + 1);
      if (n > 0 && n !== S.luzD) {
        PISTA.semaforo(S.luzD = n);
        if (WK.ph === 'pass') say(String(4 - n), 'info', 0.8);
      }
    } else if (S.luzD !== 9 && q[0] === FASE.corre) {
      S.luzD = 9;
      if (t < 1.5) {
        PISTA.semaforo(0, true);
        S.verde = 2.5;
        if (WK.ph === 'pass') say('¡YA!', 'clean', 0.9);
      }
    }
    eV.textContent = q[0] === FASE.cuenta ? 'Salida' : q[0] === FASE.fin ? 'Meta' : `Vuelta ${clamp(Math.floor(q[2] / LARGO) + 1, 1, VUELTAS)}/${VUELTAS}`;
    eT.textContent = mt(q[0] === FASE.cuenta ? 0 : t);
    eR.className = '';
    eR.textContent = 'Crono de ' + nom(id);
    eR.hidden = false;
    return true;
  }
  function pinta() {
    const aj = ajena();
    const on = aj || S.f === 'corre' || S.f === 'fin' && S.t < 8;
    if (caja.hidden === on) {
      caja.hidden = !on;
      $('hud').classList.toggle('cro', on);
    }
    if (!on || aj) return;
    eV.textContent = `Vuelta ${Math.min(VUELTAS, S.vuelta + 1)}/${VUELTAS}`;
    eT.textContent = mt(S.f === 'fin' ? S.tot : S.t);
    const r = S.riv && suya(S.riv);
    let t = MEJOR.tot ? 'Récord ' + mt(MEJOR.tot) : '';
    const p = 1 + (S.f === 'fin' ? RIVAL.bug.antes(S.tot) : RIVAL.bug.delante(S.pr));
    if (S.nb) t = `${p}º de ${S.nb + 1}`;
    if (r && r[1] === S.n && r[0] === FASE.corre) {
      const d = Math.round(S.pr - r[2]);
      t = `${nom(S.riv)} ${d >= 0 ? 'a ' + d + ' m' : 'te saca ' + -d + ' m'}`;
      eR.className = d >= 0 ? 'va' : 'no';
    } else eR.className = S.nb && p === 1 ? 'va' : '';
    eR.textContent = t;
    eR.hidden = !t;
  }
  let c = 0;
  function tick(dt) {
    S.t += dt;
    paso[S.f](dt);
    guia(S.f === 'corre' && S.mal > 0.8);
    if (S.verde > 0 && (S.verde -= dt) <= 0) PISTA.semaforo(0);
    if (c++ % 4 === 0 || S.f === 'fin') pinta();
  }
  const net = () => (S.f === 'no' ? null : [FASE[S.f], S.n, Math.round(S.pr), Math.round((S.f === 'fin' ? S.tot : S.t) * 10), S.riv || '',
    Math.round(MEJOR.vuelta * 10), S.nb]);
  const riv = () => ({ cuenta: [S.n, S.nb, 0], corre: [S.n, S.nb, S.t], fin: [S.n, S.nb, S.tot + S.t] })[S.f] || null;   // para mover a los rivales
  return { riv, S, tick, net, para, sitio, mejor: () => MEJOR };
})();
window.__CRO = CRONO;
// el sitio en el mapa y en Actividades: al lado de los buggys
PLACES.push(['Circuito de buggys', PISTA.box(1)[0] - 1.9, PISTA.box(1)[1] + 2.4, PISTA.box(1)[2]]);   // detrás de un buggy, mirando a la salida
bigEl.querySelector('.bmP').insertAdjacentHTML('beforeend', `<button data-i="${PLACES.length - 1}">Circuito de buggys</button>`);
