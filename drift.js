'use strict';
// =====================================================================================
//  LOS COCHES DE DRIFT Y SU COMPETICIÓN, en el circuito escondido (drift-pista.js). Ocho para coger; cada uno con su peso y su motor (K.fi).
//  Los que llevan K.dft (estos y los cupés de la calle) no van con la conducción de los demás: jeep.js llama a conduce(), que pasa los mandos a
//  drift-fisica.js. GAS, FRENO y el botón FRENO DE MANO (en el teclado, Espacio).
//  Los puntos: ángulo por velocidad mientras vas cruzado; enlazar derrapes multiplica. Si trompeas o te das, pierdes los que no habías cerrado.
//  Van rectos mientras no guíes, y se cruzan hacia donde giras tú; con el freno de mano cierras más. LADO: hacia dónde es la curva que viene.
//  La competición es de DOS EN DOS, como las de verdad: cuartos, semifinal y final. Cada duelo, dos mangas de una vuelta: en la primera abres tú y
//  el otro te persigue; en la segunda, al revés. Cuenta el ángulo, y al que persigue, ir pegado. El rival lo calcula rivales.js y aquí solo se le
//  adelanta o atrasa el reloj para que no se despegue; en la sala se ve igual. st.dr = [fase, número, metros, décimas del rival, 0, 0, 1]
//  (fase: 1 parrilla · 2 corriendo · 3 fin de la manga; el número lleva dentro la ronda y la manga)
// =====================================================================================
const DRIFT = (() => {
  const { PT, TG, N, W, PU, PLAZAS } = DRPISTA, NM = IS_MOBILE, PISO = DRPISTA.asfalto;

  // =====================================================================================
  //  LOS COCHES
  // =====================================================================================
  const K0 = { ...CUPE.K, n: 'COCHE', art: 'EL', dft: true, w: 0.93, tk: 0.78, door: [-0.2, 1.45], vm: [34, 5, 34] };
  const K3 = { ...K0, l: 2.13, r: 0.315, ax: 1.27, fi: { m: 1090, I: 1620, a: 1.2, b: 1.34, T: 3000, P: 190000, R: 0.315 } };
  const K1 = { ...K0, l: 2.08, r: 0.33, ax: 1.31, fi: { m: 1260, I: 1880, a: 1.26, b: 1.36, T: 4000, P: 320000, R: 0.33 } };
  const KM_ = { ...K0, l: 2.24, r: 0.33, fi: { m: 1330, I: 2150, T: 3700, P: 280000, R: 0.33 } };
  const KK = { ...K0, l: 2.19, r: 0.32, ax: 1.31, fi: { m: 1180, I: 1830, T: 3500, P: 250000 } };
  const cr = 0xd9dcde, QUE = [
    [K3, { forma: 'tres', col: 0x16285a, llanta: [0x17191b, cr, 10] }], [K1, { forma: 'uno', col: 0xf3f3f1, vinilo: 'tricolor', aleta: 0xe0291c, llanta: [0xb9a878, cr, 7] }],
    [CUPE.K, null], [KM_, { forma: 'cupe', col: 0xe8b81c, llanta: [0x17191b, cr, 10] }],
    [KK, { forma: 'kaido', col: 0x5a2a8a, vinilo: 'llamas', llanta: [0xf0f0ee, cr, 6] }], [K3, { forma: 'tres', col: 0xf1f1ee, vinilo: 'raya', llanta: [cr, cr, 6] }],
    [K1, { forma: 'uno', col: 0x4a4f55, vinilo: 'gris', llanta: [0x17191b, 0xc0392b, 7] }], [KM_, { forma: 'cupe', col: 0x1d56b0, llanta: [0xe8e8e6, cr, 6] }],
  ];
  const L = QUE.map(([K, q], i) => {
    const [x, z, h] = PLAZAS[i], c = mkCar({ x, z, h }, K);
    c.m = q ? DRMOD.haz(q) : CUPE.haz();
    CARS.push(c);
    RCG.L.push({ c, i: CARS.indexOf(c), casa: { x, z, h }, sol: 0 });
    const C = CAR;
    CAR = c;
    settleCar(-1);
    CAR = C;
    return c;
  });

  // =====================================================================================
  //  CONDUCIR (lo llama updateJeep). P: lo que devuelve pedals(); duro: si aquí es calle
  // =====================================================================================
  const U = { be: 0, atras: false, q: 0, hum: 0, va: 0, cad: 0, mul: 1, dt: 0, fin: 0, tot: 0, golpe: 0, to: -9 };
  function conduce(C, dt, P, duro, arena, via) {
    const b = IN.btn, k = IN.kb, abajo = !!(b.jump || k.KeyS || k.ArrowDown), v = Math.abs(C.v), gas = C.off ? 0 : PED.gas, asf = PISO(C.x, C.z);
    // el mismo pedal frena y, ya parado, da marcha atrás hasta que lo sueltas
    if (!abajo) U.atras = false;
    U.q = abajo && v < 0.7 ? U.q + dt : 0;
    if (U.q > 0.28) U.atras = true;
    const mano = !C.off && !!(b.mano || k.Space), en = DRPISTA.dentro(C.x, C.z);
    const mu = asf || duro && !en ? 1 : arena ? 0.5 : 0.62, tope = (via ? 33 : asf || duro ? 27 : 17);
    const D = DRFIS.paso(C, dt, { ix: P.ix, gas: gas * (1 - smooth(tope - 3, tope, v)), freno: C.off || abajo && !U.atras, mano, atras: abajo && U.atras && !gas ? 1 : 0, mu,
      dr: C.off ? 0 : 1, calle: !en, cu: en ? DRPISTA.cuesta(C.x, C.z, C.h) : 0 });
    if (C.off && Math.abs(C.v) < 0.25) C.v = 0;
    C.gas = gas;
    C.bk = abajo && !U.atras || mano;
    const an = Math.abs(D.be);
    C.dz = smooth(0.12, 0.45, an) * smooth(1.5, 4, v);
    C.m.tras = (C.m.tras || 0) + (D.om * (C.K.fi?.R || 0.32) - C.v) / C.K.r * dt;   // las de atrás giran a su aire
    if (mano && !U.ma) for (let i = 0; i < 5; i++) setTimeout(() => sfxBurst(0.018, 3200 + i * 260, 2400, 0.22), i * 26);   // la carraca al tirar
    U.ma = mano;
    humo(C, dt, D, asf || duro);
    puntos(C, dt, D, asf);
  }
  function humo(C, dt, D, duro) {   // sale de las ruedas de atrás cuando resbalan; más cuanto más patinan
    const h = Math.max(clamp((D.hu - 0.3) * 0.9, 0, 1), smooth(0.28, 0.6, Math.abs(D.be)) * smooth(3.5, 8, Math.abs(C.v))), co = Math.cos(C.h), si = Math.sin(C.h), vx = Math.cos(C.vh) * C.v, vz = Math.sin(C.vh) * C.v;
    if (h <= 0) return;
    U.hum = Math.min(6, U.hum + dt * h * (NM ? 52 : 125) * DRHUMO.CABE);
    while (U.hum > 1) {
      U.hum--;
      const s = Math.random() < 0.5 ? -C.K.tk : C.K.tk, a = -C.K.ax - 0.15, x = C.x + co * a - si * s, z = C.z + si * a + co * s;
      DRHUMO.echa(x, groundH(x, z), z, vx * 0.22, vz * 0.22, h, duro ? 0 : 1);
    }
    U.sk = (U.sk || 0) - dt;
    if (duro && U.sk <= 0 && Math.abs(C.v) < 4) {   // quemando rueda parado también chirría
      U.sk = 0.12;
      sfxSkid(0.2, 0.09 * h);
    }
  }

  // ---- los puntos
  const valen = (an, v) => an > 0.17 && an < 1.6 && v > 4 ? Math.min(an, 0.95) * Math.min(v, 22) * 14 : 0;
  function pierde(txt) {
    if (U.cad > 60) say(txt + '<small>pierdes ' + Math.round(U.cad * U.mul) + '</small>', 'info', 1.3);
    Object.assign(U, { cad: 0, mul: 1, dt: 0, fin: 0 });
  }
  function puntos(C, dt, D, asf) {
    const v = Math.abs(C.v), an = Math.abs(D.be);
    if (U.va - v > 3 && U.golpe <= 0) {
      U.golpe = 0.5;
      if (S.f === 2) {
        S.pts = Math.max(0, S.pts - 150);
        say('¡GOLPE!<small>pierdes 150</small>', 'info', 1.2);
      } else pierde('¡GOLPE!');
    }
    U.golpe -= dt;
    U.va = v;
    if (!DRPISTA.dentro(C.x, C.z)) return;
    C.dm = 0;   // aquí mandan estos puntos, no los metros de derrape de la calle
    if (C.v < -3 && U.cad) {
      pierde('TROMPO');
      return;
    }
    const p = asf ? valen(an, v) : 0;
    if (S.f) {   // en un duelo cuentan según los haces, y persiguiendo valen más si vas pegado
      if (S.f === 2) S.pts += p * dt * (S.m && S.peg ? PEGA : 1);
      return;
    }
    if (p) {
      U.cad += p * dt;
      U.dt += dt;
      U.fin = 0;
      U.mul = Math.min(2, 1 + 0.1 * Math.floor(U.dt / 0.8));
    } else if (U.cad && (U.fin += dt) > 0.8) {   // se cierra: esos ya no se pierden
      const n = Math.round(U.cad * U.mul);
      if (n > 80) {
        if (GAME.running) R.score += Math.round(n / 10);
        say(`+${n}<small>${n > 900 ? '¡qué derrape!' : n > 400 ? '¡muy bueno!' : 'derrape'}${U.mul > 1 ? ' · ×' + U.mul.toFixed(1).replace('.', ',') : ''}</small>`, 'clean', 1.2);
      }
      Object.assign(U, { cad: 0, mul: 1, dt: 0, fin: 0 });
    }
  }

  // =====================================================================================
  //  LA COMPETICIÓN
  // =====================================================================================
  const CIR = (() => {   // el trazado, como lo quiere rivales.js
    const M = N, LARGO = PT.reduce((a, p, i) => a + p.distanceTo(PT[(i + 1) % N]), 0), PASO = LARGO / N, SX = PT.map(p => p.x), SZ = PT.map(p => p.z), SH = TG.map(t => Math.atan2(t.z, t.x));
    const donde = (x, z) => {
      let b = 1e9, j = 0;
      const cr = DRPISTA.vano(x, z, 6), ar = DRPISTA.capas.yo;   // donde se cruzan, solo vale el camino de tu altura
      for (let i = 0; i < N; i++) {
        if (cr && (DRPISTA.HT[i] > 2 ? 1 : 0) !== ar) continue;
        const d = (SX[i] - x) ** 2 + (SZ[i] - z) ** 2;
        if (d < b) [b, j] = [d, i];
      }
      if (b > 400) return null;
      const a = (x - SX[j]) * TG[j].x + (z - SZ[j]) * TG[j].z;
      return [((j * PASO + a) % LARGO + LARGO) % LARGO, -(x - SX[j]) * TG[j].z + (z - SZ[j]) * TG[j].x];
    };
    return { M, LARGO, PASO, W: W + 0.2, SX, SZ, SH, SK: DRPISTA.CUR, donde };
  })();
  const { LARGO } = CIR, PEGA = 1.4, RONDAS = ['Cuartos', 'Semifinal', 'Final'], NIVEL = [0.72, 0.84, 0.95];
  const mod = i => ((i % N) + N) % N, m2 = a => Math.round(a / CIR.PASO);
  // el lado de la próxima curva de verdad, visto desde cada punto; y lo mismo sin escalones, para los rivales
  const LADO = PT.map((_, i) => {
    for (let a = 7; a < 90; a += CIR.PASO) {
      const k = CIR.SK[mod(i + m2(a))];
      if (Math.abs(k) > 0.028) return Math.sign(k);
    }
    return 1;
  });
  const VA = LADO.map((_, i) => {   // lo cruzado que va el rival en cada sitio: recto en las rectas y de lado en las curvas
    let a = 0, n = 0;
    for (let e = -3; e <= 8; e += 0.5, n++) a += CIR.SK[mod(i + m2(e))];
    return clamp(a / n * 15, -1, 1);
  });
  const cruza = (s, v) => VA[mod(Math.floor(s / CIR.PASO))] * (0.78 + 0.06 * Math.sin(s * 0.09)) * smooth(2.5, 8, v);
  // el rival se toca contigo (drift-choque.js): suena, salta el polvo y a cada uno lo mueve lo suyo. Un roce no quita puntos, que en drift se tocan
  function golpea(b, x, z, h, va, v, d, dt) {
    const yo = llevo() && S.f !== 1 && Math.abs(CAR.y - (b.y ?? CAR.y)) < 2 ? CAR : null;
    return CHOQUE.golpea(b, x, z, h, va, v, d, W + 0.2, yo, dt, (j, p) => {
      Object.assign(U, { va: Math.abs(CAR.v), golpe: 0.25 });
      if (j < 0.5 || GAME.t - U.to < 0.12) return;
      U.to = GAME.t;
      const f = clamp(j / 6, 0.12, 1);
      sfxThump(70 + 50 * Math.random(), 0.18 + 0.2 * f, 0.5 * f);
      sfxBurst(0.09 + 0.1 * f, 2600, 700, 0.35 * f);
      for (let i = 0; i < 10 * f; i++) emit(p[0], CAR.y + 0.45, p[1], (Math.random() - 0.5) * 3, 0.6 + Math.random() * 1.6, (Math.random() - 0.5) * 3, 0);
    });
  }
  // quién abre y quién persigue: el número de la carrera lleva la ronda y la manga
  const manga = n => n & 1, ronda = n => (n >> 1) & 3, DEL = [-3.4, -1.9], DET = [-10.2, 1.9];
  const RI = RIVAL.carrera({ k: 'drift', C: CIR, L, K: K0, vueltas: 1, vm: 22, pareja: (h, s) => (h > 0 ? 1 : -1) * (LADO[mod(m2(s))] || 1), ag: 6.6, ac: 5.4, fr: 6, largo: 4.6, ancho: 1.95, cruza, firme: 40, golpea,
    capa: s => DRPISTA.como(DRPISTA.HT[mod(Math.floor(s / CIR.PASO))] > 2 ? 1 : 0),
    sale: (i, n) => (manga(n) ? DEL : DET), nivel: n => 0.86 + 0.05 * ronda(n),
    humo: (b, x, z, dt) => {
      b.hu = Math.min(5, (b.hu || 0) + dt * smooth(0.25, 0.6, Math.abs(b.cz)) * smooth(3, 8, b.v) * (NM ? 40 : 110) * DRHUMO.CABE);
      while (b.hu > 1) {
        b.hu--;
        const l = Math.random() < 0.5 ? -0.8 : 0.8, co = Math.cos(b.h), si = Math.sin(b.h);
        DRHUMO.echa(x - co * 1.5 - si * l, (b.y ?? DRPISTA.Y) + 0.02, z - si * 1.5 + co * l, co * 2, si * 2, 0.9);
      }
    } });
  const S = { f: 0, n: 0, r: 0, m: 0, t: 0, tb: 0, q: 0, pr: 0, pts: 0, el: 0, luz: -1, peg: false, gana: false, x: 0, z: 0, h: 0 }, cambia = f => Object.assign(S, { f, t: 0 });
  const llevo = () => WK.ph === 'drive' && !!CAR.K.dft && !CAR.off && R.state === 'walk' && GAME.running, en = () => DRPISTA.dentro(CAR.x, CAR.z);
  function parrilla(r, m) {   // los dos a la línea de salida
    const [s, d] = m ? DET : DEL, [x, z, h] = RI.punto(s, d);
    Object.assign(S, { r, m, n: S.base * 8 + r * 2 + m, q: 4.2, pr: s, tb: 0, luz: -1, peg: false, x, z, h });
    if (!m) S.pts = S.el = 0;
    Object.assign(U, { cad: 0, mul: 1, dt: 0, hum: 0 });
    cambia(1);
    CAR.df = null;
    WK.camT = 9;
    WK.cy = h;
    say(`${RONDAS[r].toUpperCase()}<small>${m ? 'ahora abre él: persíguele pegado y cruzado' : 'abres tú: cruza en las curvas y que no te coja'}</small>`, 'info', 2.4);
  }
  function empieza() {
    if (!llevo() || !en() || S.f) return;
    const otros = Object.keys(NET.peers).map(id => (NET.peers[id].st?.dr || [0, 0])[1] | 0);
    S.base = (Math.max(S.n, ...otros, 0) >> 3) + 1;
    parrilla(0, 0);
  }
  function para(txt) {
    cambia(0);
    if (txt) say('FUERA<small>' + txt + '</small>', 'info', 2);
  }
  function acaba() {   // fin de la manga
    S.pts = Math.round(S.pts);
    S.el = Math.round(S.el);
    S.gana = S.pts >= S.el;
    cambia(3);
    sfxBurst(0.5, 700, 1800, 0.2);
    const como = `tú ${S.pts} · él ${S.el}`;
    if (!S.m) return say(`${S.gana ? 'VAS GANANDO' : 'VAS PERDIENDO'}<small>${como} · ahora se cambian los puestos</small>`, 'info', 3);
    R.score += S.gana ? 150 + 150 * S.r : 60;
    say(`${S.gana ? S.r === 2 ? '¡CAMPEÓN!' : '¡DUELO GANADO!' : 'ELIMINADO'}<small>${como}</small>`, 'clean', 4.5);
  }
  const paso = [
    () => {},
    dt => {
      if (!llevo()) return para('te has bajado');
      S.q -= dt;
      Object.assign(CAR, { x: S.x, z: S.z, h: S.h, vh: S.h, v: 0, dw: 0 });
      const n = Math.floor(3.6 - S.q);
      if (n !== S.luz && n >= 0 && n < 3) {
        S.luz = n;
        sfxBurst(0.16, 620, 600, 0.2);
        say(String(3 - n), 'info', 0.8);
      }
      if (S.q > 0) return;
      cambia(2);
      sfxBurst(0.3, 900, 1500, 0.2);
      say('¡YA!', 'clean', 0.9);
    },
    dt => {
      if (!llevo()) return para('te has bajado del coche');
      if (!en()) return para('te has salido del circuito');
      const q = CIR.donde(CAR.x, CAR.z), b = RI.S.B[0];
      if (q) {
        const a = (S.pr % LARGO + LARGO) % LARGO, d = (q[0] - a + LARGO * 1.5) % LARGO - LARGO / 2;
        if (Math.abs(d) < 25) S.pr += d;
        if (CAR.v > 3 && Math.abs(q[1]) < W && Math.abs(angDiff(CAR.vh, CIR.SH[Math.floor(q[0] / CIR.PASO) % N])) > 2.2) msg('VAS AL REVÉS', 0.4);
      }
      // el reloj del rival: persiguiendo no se te echa encima, y abriendo no se escapa del todo
      let rit = 1;
      if (b && b.c) {
        const g = b.s - S.pr;
        S.peg = Math.hypot(b.x - CAR.x, b.z - CAR.z) < 8.5;
        // persiguiendo se te mete por dentro, a la altura de la puerta; si ahí no cabe, se queda detrás
        const cabe = q && W - q[1] * LADO[mod(m2(b.s))] > 3;
        rit = S.m ? clamp(1 + (6 - g) * 0.05, 0.62 + 0.09 * S.r, 1.15) : clamp(1 + ((cabe ? -2.8 : -6.5) - g) * 0.09, 0, 1.3);
        S.el += valen(Math.abs(b.cz || 0), b.v * Math.min(1, rit)) * NIVEL[S.r] * (!S.m && S.peg ? PEGA : 1) * dt;
      }
      S.tb += dt * rit;
      if (S.pr >= LARGO || S.t > 80) acaba();
    },
    dt => {
      S.tb += dt * (S.m ? 1 : 0.75);
      if (!llevo()) return S.t > 3 ? para() : 0;
      if (!S.m) return S.t > 3.2 ? parrilla(S.r, 1) : 0;
      if (S.t > 5) S.gana && S.r < 2 ? parrilla(S.r + 1, 0) : para();
    },
  ];

  // =====================================================================================
  //  EN LA PANTALLA: el freno de mano, COMPETIR y el marcador
  // =====================================================================================
  const hud = $('hud'), caja = document.createElement('div'), com = document.createElement('button');
  caja.id = 'drM';
  caja.hidden = true;
  caja.innerHTML = '<b></b><u></u><i></i>';
  com.id = 'bDrC';
  com.type = 'button';
  com.hidden = true;
  com.textContent = 'Competir 1 contra 1';
  com.addEventListener('pointerdown', e => {
    e.stopPropagation();
    e.preventDefault();
    empieza();
  });
  com.addEventListener('click', e => { if (!e.detail) empieza(); });
  hud.append(caja, com);
  const mano = $('bMano'), pon = (o, no) => { if (o.hidden !== no) o.hidden = no; };
  function pinta() {
    const va = llevo(), ci = va && en(), on = ci && (S.f > 1 || !!U.cad);
    pon(mano, !va);
    if (!va) IN.btn.mano = false;
    U.se = va ? (U.se || 0) + 1 : 0;   // que se lea antes lo de AL VOLANTE
    pon(com, !(ci && !S.f && U.se > 60 && Math.abs(CAR.v) < 1.2));
    pon(caja, !on);
    hud.classList.toggle('drf', on);
    if (!on) return;
    const [a, b, c] = caja.children, ca = Math.round(U.cad * U.mul);
    const T_ = S.f ? [`${RONDAS[S.r]} ${S.m + 1}/2`, `Tú ${Math.round(S.pts)}`, `Él ${Math.round(S.el)}`] : ['Derrape', String(ca), '×' + U.mul.toFixed(1).replace('.', ',')];
    [a, b, c].forEach((o, i) => { if (o.textContent !== T_[i]) o.textContent = T_[i]; });
    b.className = S.f && S.pts >= S.el ? 'va' : '';
    c.hidden = !T_[2];
  }

  // =====================================================================================
  const VER = NM ? 150 : 280;
  let cu = 0;
  function tick(dt) {
    const cx = camera.position.x, cz = camera.position.z, lejos = Math.hypot(1555 - cx, 490 - cz);
    DRPISTA.G.visible = lejos < 900;
    if (lejos < 500 || S.f) for (const c of L) c.m.g.visible = Math.hypot(c.x - cx, c.z - cz) < VER || CAR === c && inCar();
    else for (const c of L) c.m.g.visible = Math.hypot(c.x - cx, c.z - cz) < VER;
    DRPISTA.mueve(dt);
    DRHUMO.tick(dt);
    S.t += dt;
    paso[S.f](dt);
    if (!llevo() && U.cad) Object.assign(U, { cad: 0, mul: 1, dt: 0 });
    if (cu++ % 3 === 0) pinta();
  }
  const net = () => (S.f ? [S.f, S.n, Math.round(Math.max(0, S.pr)), Math.round((S.f === 1 ? Math.max(0, S.q) : S.tb) * 10), 0, 0, 1] : null);
  const riv = () => (S.f ? [S.n, 1, S.f === 1 ? 0 : S.tb] : null);
  RIVAL.suma('drift', RI, 'dr', CIR.SX[0], CIR.SZ[0], riv);
  return { L, S, U, C: CIR, LADO, RI, conduce, tick, net, empieza, valen };
})();
window.__DRF = DRIFT;
