'use strict';
// =====================================================================================
//  LA GRÚA DEL VARADERO, lo que hace: te subes, llega una lancha al foso, la coges con las eslingas, la sacas y la dejas en un calzo libre;
//  o coges una de las que están en tierra y la bajas al agua. Al bajarte, un operario sigue con ella: deja lo que cuelgue, hace sitio y la aparca.
//  Cómo es (la grúa, las eslingas, los calzos y la lancha) está en varadero-modelo.js, que explica también las medidas.
// =====================================================================================
const VARADERO = (() => {
  const { g, O, A, H, BX, BZ, GAN, REP, CAL, BA, mundo, local } = VARMOD, PI = Math.PI, r2 = n => Math.round(n * 100) / 100, GS = GRUAS.S;
  const FOSO = { x: -6.3, z: 0, h: PI }, CASA = { x: 5.2, z: 0, h: PI };
  // P: qué barco hay en cada calzo (-1, ninguno); sl: el del foso, +(id+1) si llega, -(id+1) si se va; box: el que cuelga; de: de dónde salió (1 agua, 2 tierra)
  const S = { on: false, P: [0, -1, 1, 2, -1], sl: 0, slT: -1, rev: 0, x: CASA.x, z: 0, h: PI, y: 3.4, v: 0, w: 0, vy: 0, box: -1, ox: 0, oz: 0, oh: 0, de: 0, sube: 0, cam: 0, az: 0, n: 0, pts: 0, esp: 0, ia: null, quien: null, gx: 0, cr: 0, eje: 'x', ce: false, sig: 0 };
  const cambia = () => { S.rev++; }, by = () => S.y - GAN;
  const enCal = (m, a) => CAL.findIndex(c => Math.hypot(S.x - c.x, S.z - c.z) < m && Math.abs(angDiff(S.h, c.h)) < a);
  const enFoso = (m = 0.6, a = 0.1) => S.x < -3.4 && S.x > -8.6 && Math.abs(S.z) < m && Math.abs(angDiff(S.h, PI)) < a;

  // =====================================================================================
  //  LAS LANCHAS QUE VIENEN Y SE VAN, por el canal
  // =====================================================================================
  const c0 = mundo(FOSO.x, 0), lugar = {};
  const IDA = BOTB.ruta([{ p: [[-500, -213], [-552, -210], [-577, -205.5], [-587.2, -195], [-587.6, -187], [-585.4, -181], mundo(-14, 0), mundo(-9, 0), c0], v: (x, z) => x > -576 && z < -200 ? 6 : z < -192 ? 3.2 : 1.7, a: 0.9 }]);
  const VTA = BOTB.ruta([
    { p: [c0, mundo(-9, 0), mundo(-12.5, 0), mundo(-17, 0.6), mundo(-20.5, 2.5)], d: -1, v: 1.7, a: 0.5 },
    { p: [mundo(-20.5, 2.5), [-586.4, -187], [-585, -196], [-575, -203], [-556, -207], [-500, -210], [-440, -213], [-375, -215], [-300, -235], [-180, -300]], v: x => x < -565 ? 2.6 : x < -375 ? 5 : 12, a: 1.2 },
  ]);
  const lejos = m => {   // ¿está la lancha a más de m metros del foso?
    if (lugar.x === undefined) return false;
    const [x, z] = local(lugar.x, lugar.z);
    return Math.hypot(x - FOSO.x, z) > m;
  };
  const llega = () => S.sl > 0 && S.slT >= IDA.TT, viaja = () => S.sl !== 0 && !llega();
  CRUCE.pon('vara', 1.25, 3.2, null, () => viaja() && lugar.x !== undefined ? lugar : { x: 9e4, z: 9e4, h: 0, moor: true });
  function llama() {   // que venga otra: la azul marino primero, y luego las demás, por turno
    if (S.sl) return;
    for (let i = 0; i < 8; i++) {
      const id = (3 + S.sig + i) % 8;
      if (S.P.includes(id) || S.box === id) continue;
      S.sig += i + 1;
      S.sl = id + 1;
      S.slT = 0;
      lugar.x = undefined;
      cambia();
      return;
    }
  }

  // =====================================================================================
  //  POR DÓNDE PUEDE IR: las ruedas, siempre en el muelle, y sin tocar los barcos que están en tierra
  // =====================================================================================
  let FIJOS = null;
  const toca = (i, x, z, r) => Math.abs(x - CAL[i].x) < BA[S.P[i]].W / 2 + r && Math.abs(z - CAL[i].z) < BA[S.P[i]].L / 2 + r;
  function choca(x, z, h) {
    const c = Math.cos(h), s = Math.sin(h), col = S.box >= 0 ? BA[S.box] : null;
    FIJOS ||= OBST.filter(o => !o.cg && Math.hypot(o[0] - O[0] - 20, o[1] - O[1]) < 62).map(o => [...local(o[0], o[1]), o[2]]);
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      const px = x + c * a * BX + s * b * BZ, pz = z - s * a * BX + c * b * BZ;
      for (const d of [-0.95, 0, 0.95]) {
        const qx = px + c * d, qz = pz - s * d;
        if (marAt(...mundo(qx, qz)) !== 2) return 'EL BORDE DEL MUELLE';
        if (FIJOS.some(o => Math.abs(o[0] - qx) < 4 && Math.hypot(o[0] - qx, o[1] - qz) < o[2] + 0.45)) return 'CUIDADO CON ESO';
        for (let i = 0; i < CAL.length; i++) if (S.P[i] >= 0 && toca(i, qx, qz, 0.5)) return 'CUIDADO CON EL BARCO';
      }
      for (const k of CARS) if (!k.K.ski && Math.abs(k.y - H) < 2) {
        const [ux, uz] = local(k.x, k.z);
        if (Math.hypot(ux - px, uz - pz) < 2.1) return 'HAY UN COCHE EN MEDIO';
      }
    }
    if (col) for (let i = 0; i < CAL.length; i++) if (S.P[i] >= 0) for (const d of [-1, -0.5, 0, 0.5, 1]) {
      const l = d * (col.L / 2 - 0.6);
      if (toca(i, x + c * l, z - s * l, col.W / 2)) return 'CUIDADO CON EL BARCO';
    }
    return '';
  }
  function golpe(f) {
    sfxThump(80, 0.4 * f, 0.2);
    sfxBurst(0.12, 1500, 400, 0.12 * f);
  }
  function avisa(t) {
    if (GAME.t - (S.av ?? -9) < 1.4) return;
    S.av = GAME.t;
    msg(t, 1.3);
    golpe(0.4);
  }
  const bajo = () => S.box >= 0 && by() < (enCal(2.6, 0.5) >= 0 ? 1.3 : 0.55);   // el barco va demasiado bajo para moverse
  // cómo se conduce: empujas hacia donde quieres ir, según lo ves, y ella sola se pone recta. Va como por raíles: el pasillo (z = 0), el foso al
  // final y un ramal a cada calzo. En la entrada de cada uno se para, gira y entra centrada
  const ANCHO = 5.2;   // de aquí al agua ya va encajada en el foso: solo recta
  const mira = () => S.cam === 1 ? PI : S.cam ? PI + 0.9 - S.az : PI - S.az;   // hacia dónde mira la cámara
  function ramal(s, dentro) {   // el calzo de ese lado al que vas: el más cercano que te sirva (con barco si vas vacía; libre, si llevas uno)
    let m = null, d0 = 99;
    for (let i = 0; i < CAL.length; i++) if (Math.sign(CAL[i].z) === s) {
      const d = Math.abs(CAL[i].x - S.x) + (dentro || (S.P[i] >= 0) === (S.box < 0) ? 0 : 60);
      if (d < d0) [m, d0] = [CAL[i], d];
    }
    return m;
  }
  function rumbo(dx, dz) {   // a qué punto va ahora, siempre en línea recta, y cómo tiene que ponerse
    const recta = h => Math.abs(angDiff(S.h, h)) < 0.02, s = Math.sign(S.z), dentro = Math.abs(S.z) > 0.04;
    if (S.x < ANCHO - 0.03) return { x: !dz && dx < 0 ? FOSO.x : ANCHO, z: 0, h: PI };
    if (dz) {
      const q = ramal(dentro ? s : dz, dentro);
      if (dentro && dz !== s) return { x: S.x, z: 0, h: S.h };
      if (Math.abs(S.x - q.x) > 0.04 && !dentro) return { x: q.x, z: 0, h: Math.abs(S.x - q.x) < 6 ? q.h : S.h };
      return { x: S.x, z: recta(q.h) ? q.z : S.z, h: q.h };
    }
    if (dentro) return { x: S.x, z: 0, h: S.h };
    if (dx > 0) return { x: 34, z: 0, h: S.h };
    return { x: recta(PI) ? FOSO.x : Math.min(S.x, ANCHO), z: 0, h: S.x < 12.5 ? PI : S.h };
  }
  function mueve(ix, iy, sube, dt) {
    const fuerza = Math.hypot(ix, iy), quiere = fuerza > 0.25, trabado = quiere && (S.box < 0 ? S.y < 1.5 : bajo());
    if (trabado || quiere && S.box < 0 && S.y < 3) sube = Math.max(sube, 1);   // si los ganchos van demasiado bajos, los sube ella sola
    let V = 0, h = S.h, x = S.x, z = S.z;
    if (quiere && !trabado) {
      const a = mira(), c = Math.cos(a), s = Math.sin(a), dx = iy * c + ix * s, dz = ix * c - iy * s;
      S.eje = Math.abs(dx) > Math.abs(dz) * (S.eje === 'x' ? 0.75 : 1.3) ? 'x' : 'z';
      const o = S.eje === 'x' ? rumbo(Math.sign(dx), 0) : rumbo(0, Math.sign(dz)), ax = o.x - S.x, az = o.z - S.z, d = Math.hypot(ax, az), g_ = angDiff(S.h, o.h);
      V = Math.min((S.box >= 0 ? 2.7 : 3.6) * Math.min(1, fuerza), 0.2 + d * 1.3);
      S.v = d > 0.001 ? S.v + clamp(V - S.v, -4 * dt, 2.6 * dt) : 0;
      const m = Math.min(d, S.v * dt);
      if (d > 0.001) [x, z] = [S.x + ax / d * m, S.z + az / d * m];
      h += clamp(g_, -0.75 * dt, 0.75 * dt);
    } else S.v = Math.max(0, S.v - 6 * dt);
    S.w = dt > 0 ? angDiff(S.h, h) / dt : 0;
    const q = x !== S.x || z !== S.z || h !== S.h ? choca(x, z, h) : '';
    if (!q || choca(S.x, S.z, S.h)) Object.assign(S, { x, z, h });   // si ya estaba mal puesta, que pueda salir
    else {
      if (S.v > 0.4 || Math.abs(S.w) > 0.12) avisa(q);
      S.v = S.w = 0;
    }
    // los ganchos: vacíos, por los lados del barco; con carga, hasta el agua, el calzo o casi el suelo
    const c = enCal(1.3, 0.17), f = enFoso(), y0 = S.y;
    let min = f ? GAN - H : S.box < 0 ? 1.2 : c >= 0 && S.P[c] < 0 ? REP + GAN : 0.62 + GAN;
    min = Math.min(min, S.y);
    S.vy += (sube * (S.box >= 0 ? 0.95 : 1.5) - S.vy) * clamp(dt * 4, 0, 1);
    S.y = clamp(S.y + S.vy * dt, min, 5.35);
    if (S.box >= 0 && S.vy < -0.4 && S.y <= min + 0.001 && y0 > min + 0.001) f ? sfxSplash(0.35) : golpe(0.5);
    if (!quiere) centra(dt);
  }
  function meta() {   // dónde encaja ahora: el calzo que tiene debajo, o -1 si es el foso. Nada, null
    const lleno = S.box >= 0, i = CAL.findIndex((c, k) => (S.P[k] >= 0) !== lleno && Math.hypot(S.x - c.x, S.z - c.z) < 1.9 && Math.abs(angDiff(S.h, c.h)) < 0.3);
    if (i >= 0) return i;
    return (lleno ? !S.sl || S.sl < 0 && lejos(17) : llega()) && Math.abs(S.x - FOSO.x) < 2 && enFoso(0.9, 0.2) ? -1 : null;
  }
  function centra(dt) {   // sin tocar el mando y casi en su sitio, se centra sola
    const m = meta();
    if (m === null) return;
    const q = m < 0 ? FOSO : CAL[m], k = 1 - Math.exp(-2.4 * dt), x = S.x + (q.x - S.x) * k, z = S.z + (q.z - S.z) * k, h = S.h + angDiff(S.h, q.h) * k;
    if (!choca(x, z, h) || choca(S.x, S.z, S.h)) Object.assign(S, { x, z, h });
  }
  function listo() {   // ¿puede enganchar o soltar ya? Devuelve dónde, o null
    const m = meta();
    if (m === null) return null;
    const q = m < 0 ? FOSO : CAL[m], piso = m < 0 ? -H : REP;
    if (Math.hypot(S.x - q.x, S.z - q.z) > 0.75 || Math.abs(angDiff(S.h, q.h)) > 0.12) return null;
    return (S.box < 0 ? S.y < piso + GAN + 0.45 : by() < piso + 0.12) ? m : null;
  }

  // =====================================================================================
  //  ENGANCHAR Y SOLTAR
  // =====================================================================================
  function engancha(m) {
    const q = m < 0 ? FOSO : CAL[m], c = Math.cos(S.h), s = Math.sin(S.h), dx = q.x - S.x, dz = q.z - S.z;
    S.box = m < 0 ? Math.abs(S.sl) - 1 : S.P[m];
    Object.assign(S, { ox: dx * c - dz * s, oz: dx * s + dz * c, oh: angDiff(S.h, q.h), y: (m < 0 ? -H : REP) + GAN, de: m < 0 ? 1 : 2, vy: 0 });
    if (m < 0) S.sl = 0;
    else S.P[m] = -1;
    cambia();
    golpe(0.7);
  }
  function suelta(m) {
    if (m < 0) {
      S.sl = -(S.box + 1);
      S.slT = -2.5;   // espera un poco antes de irse
      sfxSplash(0.5);
    } else {
      S.P[m] = S.box;
      golpe(0.8);
    }
    S.box = -1;
    S.esp = 6;
    cambia();
  }
  function accion() {
    const m = listo();
    if (m === null) {
      const q = meta(), lleno = S.box >= 0;
      msg(q !== null ? lleno ? 'BÁJALO DEL TODO' : 'BAJA LOS GANCHOS' : lleno ? 'EN UN CALZO LIBRE O EN EL AGUA' : llega() ? 'PONTE ENCIMA DE UN BARCO' : 'ESPERA A LA LANCHA O VE A POR OTRO', 1.6);
      return;
    }
    if (S.box < 0) {
      engancha(m);
      say('ESLINGAS PUESTAS<small>súbelo y llévalo ' + (m < 0 ? 'a un calzo libre' : 'al foso') + '</small>', 'clean', 2.4);
      return;
    }
    const q = m < 0 ? FOSO : CAL[m], fino = Math.hypot(S.x - q.x, S.z - q.z) < 0.25, p = (S.de === 1) === (m >= 0) ? fino ? 400 : 300 : 0;
    suelta(m);
    if (p) {
      S.n++;
      S.pts += p;
      R.score += p;
    }
    say((m < 0 ? '¡AL AGUA!' : '¡EN SECO!') + `<small>${p ? `+${p}${fino ? ' · clavado' : ''}` : 'otra vez en su sitio'}</small>`, 'clean', 2.2);
  }

  // =====================================================================================
  //  EL OPERARIO: cuando te bajas sigue él. Deja lo que cuelgue, se queda con tres barcos en tierra y dos calzos libres, y aparca la grúa
  // =====================================================================================
  function pasos(q) {   // el camino hasta un sitio: sale al pasillo, gira y entra recto
    const L = [{ y: S.box >= 0 ? 2.75 : 3.4 }], sale = S.x < 5 && q.x > 0;
    if (Math.abs(S.z) > 0.15) L.push({ x: S.x, z: 0, h: S.h });
    if (sale) L.push({ x: 5.2, z: 0, h: S.h });
    if (S.x >= 5 || sale) L.push({ x: Math.max(5.2, q.x), z: 0, h: q.h });
    L.push({ x: q.x, z: q.z, h: q.h });
    return L;
  }
  function piensa() {   // lo siguiente que hay que hacer, o null si ya está todo en su sitio
    const libres = S.P.flatMap((b, i) => b < 0 ? [i] : []), n = 5 - libres.length, cerca = L => L.sort((a, b) => Math.abs(CAL[a].x - S.x) - Math.abs(CAL[b].x - S.x))[0];
    if (S.box >= 0) {
      const i = libres.length && !(S.de === 2 && n >= 3) ? cerca(libres) : -1;
      if (i < 0 && S.sl) return [{ espera: 1 }];
      return [...pasos(i < 0 ? FOSO : CAL[i]), { y: (i < 0 ? -H : REP) + GAN }, { deja: i }, { y: 3.4 }];
    }
    if (S.sl > 0) {
      if (!llega()) return [{ espera: 1 }];
      if (n < 3) return [...pasos(FOSO), { y: GAN - H + 0.1 }, { coge: -1 }];
      S.sl = -S.sl;   // no hace falta: se vuelve por donde ha venido
      S.slT = -1;
      cambia();
      return [{ espera: 1 }];
    }
    if (n > 3 && !S.sl) {
      const i = cerca([4, 1, 3, 0, 2].filter(k => S.P[k] >= 0).slice(0, 2));
      return [...pasos(CAL[i]), { y: REP + GAN + 0.1 }, { coge: i }];
    }
    if (n < 3) {
      llama();
      return [{ espera: 1 }];
    }
    return Math.hypot(S.x - CASA.x, S.z) > 0.1 || Math.abs(angDiff(S.h, PI)) > 0.03 ? pasos(CASA) : null;
  }
  function trabaja(dt) {
    const I = S.ia, va = (a, b, v) => a + clamp(b - a, -v * dt, v * dt), ya = () => I.L.shift();
    if (!I.L.length) I.L = piensa();
    if (!I.L) {
      S.ia = null;
      S.v = S.w = 0;
      return;
    }
    const p = I.L[0];
    if (p.espera !== undefined) {
      if ((p.espera -= dt) <= 0) ya();
    } else if (p.y !== undefined) {
      S.v = 0;
      S.y = va(S.y, p.y, S.box >= 0 ? 1.1 : 1.7);
      if (Math.abs(S.y - p.y) < 0.01) ya();
    } else if (p.coge !== undefined) {
      if (p.coge < 0 ? llega() : S.P[p.coge] >= 0) engancha(p.coge);
      ya();
    } else if (p.deja !== undefined) {
      if (p.deja < 0 ? !S.sl : S.P[p.deja] < 0) {
        suelta(p.deja);
        ya();
      } else I.L = [];
    } else {
      const d = Math.hypot(p.x - S.x, p.z - S.z), a = angDiff(S.h, p.h), dx = d > 0.001 ? (p.x - S.x) / d : 0, dz = d > 0.001 ? (p.z - S.z) / d : 0;
      I.v = va(I.v || 0, Math.min(2.5, 0.15 + d * 0.9), 1.4);
      const m = Math.min(d, I.v * dt);
      S.x += dx * m;
      S.z += dz * m;
      S.h += clamp(a, -0.5 * dt, 0.5 * dt);
      S.v = I.v * (dx * Math.cos(S.h) - dz * Math.sin(S.h));
      if (d < 0.02 && Math.abs(a) < 0.004) ya();
    }
  }

  // =====================================================================================
  //  SUBIR, BAJAR Y LOS MANDOS (los botones son los de las grúas del muelle)
  // =====================================================================================
  const vivo = P => P.st && P.st.p && performance.now() - P.seen < 6000;
  const ocupa = () => Object.values(NET.peers).some(P => vivo(P) && P.st.vj && P.st.vj[5] === 1), cerca = () => {
    const [x, z] = local(R.x, R.z);
    return Math.hypot(x - S.x, z - S.z) < 10;
  };
  function entra() {
    if (S.on || !GAME.running || ocupa()) return;
    Object.assign(S, { on: true, ia: null, v: 0, w: 0, vy: 0, sube: 0, n: 0, pts: 0, az: 0, esp: 1.2 });
    Object.assign(WK, { near: false, car: false, item: null, ps: null, ns: null, press: true, pe: true, sp: 0, cr: 0, mix: 1, look: null, t: 0 });
    setPh('varadero');
    MEMO.quieta(true);
    GS.otro = pulsa;
    GRUAS.pantalla(true);
    say('LA GRÚA DEL VARADERO<small>empuja el mando hacia donde quieras ir: ella gira y se centra sola</small>', 'clean', 4.5);
  }
  function deja() {
    if (!S.on) return;
    S.on = false;
    S.sube = 0;
    S.ia = { L: [] };
    GS.otro = null;
    body.visible = true;
    MEMO.quieta(false);
    GRUAS.pantalla(false);
  }
  function sal() {
    const [cx, cz] = mundo(S.x, S.z), p = mundo(S.x + Math.sin(S.h) * 5.4, S.z + Math.cos(S.h) * 5.4), q = nearestSpot(...p, (x, z) => canWalk(x, z) && marAt(x, z) === 2, 60) || p, { n, pts } = S, h = Math.atan2(cz - q[1], cx - q[0]);
    deja();
    Object.assign(R, { x: q[0], z: q[1], y: groundH(...q), h, v: 0 });
    Object.assign(WK, { sp: 0, press: true, pe: true, look: null, cy: h, cp: 0.2, camT: 9 });
    setPh('free');
    say(n ? `${n} ${n > 1 ? 'MANIOBRAS' : 'MANIOBRA'}<small>${pts} puntos · ahora sigue el operario</small>` : 'SIGUE EL OPERARIO<small>recoloca la grúa y los barcos</small>', 'clean', 2.6);
  }
  function pulsa(k, v) {
    if (k === 'sube' || k === 'baja') S.sube = v ? k === 'sube' ? 1 : -1 : 0;
    else if (v && k === 'coge') accion();
    else if (v) {
      S.cam = (S.cam + 1) % 3;
      S.az = 0;
      WK.look = null;
      msg(['DESDE ATRÁS', 'DESDE ARRIBA', 'DE LADO'][S.cam], 1.2);
    }
  }
  function paso(dt) {
    WK.t += dt;
    const k = IN.kb, fuera = !!(IN.btn.exit || k.Enter), hit = fuera && !WK.pe && WK.t > 0.5, q = v => Math.abs(v) < 0.14 ? 0 : clamp(v, -1, 1);
    WK.pe = fuera;
    if (hit) return sal();
    const ix = q(IN.L.x + (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0)), iy = q(IN.L.y + (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0));
    S.az += IN.R.x * 1.8 * dt;
    mueve(ix, iy, S.sube, dt);
    if (S.box >= 0 && S.de === 2 && S.sl > 0 && (llega() || lejos(40))) {   // llevas uno de tierra al agua: la que esperaba en el foso, o venía, te deja el sitio
      S.sl = llega() ? -S.sl : 0;
      S.slT = -1;
      cambia();
    }
    if (!S.sl && S.box < 0 && (S.esp -= dt) <= 0) llama();   // otra lancha, si el foso está vacío
    const p = mundo(S.x, S.z);
    Object.assign(R, { x: p[0], z: p[1], y: H, h: -(S.h + A), v: Math.abs(S.v), turn: 0, yr: 0, yaw: PI / 2 });
    RIDER.pos.set(R.x, 0, R.z);
    RIDER.vel.set(0, 0, 0);
    RIDER.edge = 0;
    RIDER.state = 'walk';
    WK.sp = 0;
  }
  const cu = V3(), cl = V3();
  function camara(dt) {
    const port = camera.aspect < 1, fov = port ? 72 : 58, k = port ? 1.25 : 1, a = mira(), c = Math.cos(a), s = Math.sin(a);   // no gira con la grúa: así el mando no se te cambia de lado
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    if (S.cam === 1) {
      cu.set(S.x - c * 4, 21 * k, S.z + s * 4);
      cl.set(S.x + c * 1.5, 0, S.z - s * 1.5);
    } else {
      const d = (S.cam ? 13 : 14.5) * k;
      cu.set(S.x - c * d, S.cam ? 3.4 : 10.8, S.z + s * d);
      cl.set(S.x + (S.cam ? 0 : c * 2.2), S.cam ? 1.6 : 1.2, S.z - (S.cam ? 0 : s * 2.2));
    }
    g.localToWorld(cu);
    g.localToWorld(cl);
    if (!WK.look) {
      CAM.pos.copy(cu);
      WK.look = cl.clone();
    }
    CAM.pos.lerp(cu, amort(dt, 4));
    WK.look.lerp(cl, amort(dt, 6));
    camera.position.copy(CAM.pos);
    camera.lookAt(WK.look);
  }
  const txt = (e, t) => {
    if (e.textContent !== String(t)) e.textContent = t;
  };
  function consejo(m, l) {
    if (S.box < 0) return l !== null ? 'Engancha' : m !== null ? 'Baja los ganchos' : llega() ? 'Ponte sobre el foso' : 'Coge un barco';
    if (m === null && S.sl && enFoso()) return 'Espera a que salga la lancha';
    return l !== null ? '¡Suéltalo!' : m !== null ? 'Bájalo' : bajo() ? 'Súbelo' : S.de === 1 ? 'A un calzo libre' : 'Al foso';
  }
  function marcador() {
    const [a, b, d] = GRUAS.mar.children, l = listo(), bn = GRUAS.bn.coge;
    $('spd').innerHTML = `${S.n}<em>${S.n === 1 ? 'BARCO' : 'BARCOS'}</em>`;
    puntos();
    marca('', 'VARADERO');
    txt(a, llega() ? 'Lancha en el foso' : S.sl > 0 ? 'Llega una lancha' : 'Varadero');
    txt(b, `${Math.max(0, S.box < 0 ? S.y : by()).toFixed(1).replace('.', ',')} m`);
    txt(d, consejo(meta(), l));
    txt(bn.lastChild, S.box < 0 ? 'Enganchar' : 'Soltar');
    bn.classList.toggle('ya', l !== null);
  }
  // la flecha: al barco que espera, o a donde se puede dejar
  const fl = new T.Mesh(new T.ConeGeometry(0.5, 1.2, 4), new T.MeshBasicMaterial({ color: 0xffd23a, depthTest: false, transparent: true, opacity: 0.9 }));
  fl.rotation.x = PI;
  fl.renderOrder = 9;
  g.add(fl);
  function guia(t) {
    fl.visible = false;
    if (!S.on || listo() !== null) return;
    const lejos = c => Math.hypot(c.x - S.x, c.z - S.z), c = CAL.filter((q, i) => (S.P[i] < 0) === (S.box >= 0)).sort((p, q) => lejos(p) - lejos(q))[0];
    const p = (S.box < 0 ? S.sl > 0 : S.de === 2) || !c ? FOSO : c;
    if (lejos(p) < 1.6) return;
    fl.visible = true;
    fl.position.set(p.x, (p === FOSO ? 0.8 : S.box < 0 ? 4 : 2) + 0.22 * Math.sin(t * 5), p.z);
  }

  // =====================================================================================
  //  LA SALA: vg, cómo está el varadero (gana el número más alto); vj, la grúa, de quien la lleva (1) o del operario que dejó (2)
  // =====================================================================================
  function net(st) {
    if (S.on || S.ia && !S.quien) st.vj = [r2(S.x), r2(S.z), r2(S.h), r2(S.y), S.box, S.on ? 1 : 2, S.de];
    if (S.on) st.hid = 1;
    if (S.rev) st.vg = [S.rev, S.sl, ...S.P];
  }
  function recibe(dt) {
    let j = null;
    for (const id in NET.peers) {
      const P = NET.peers[id], q = vivo(P) && P.st.vg, m = vivo(P) && P.st.vj;
      if (q && P.vgS !== P.seen) {
        P.vgS = P.seen;
        if (q[0] > S.rev) {
          const sl = BA[Math.abs(q[1]) - 1] ? q[1] : 0, P5 = q.slice(2, 7).map(i => (BA[i] ? i : -1));   // solo barcos que existan
          if (sl !== S.sl) S.slT = sl > 0 ? S.visto ? 0 : IDA.TT : -2.5;   // si acabas de entrar, la lancha ya está en el foso
          Object.assign(S, { rev: q[0], sl, P: P5 });
        }
        S.visto = true;
      }
      if (m && (!j || m[5] < j.q[5])) j = { id, q: m };
    }
    if (GAME.t > 6) S.visto = true;
    if (j && !S.on && !(S.ia && !S.quien && j.q[5] === 2 && j.id > NET.id)) {
      const [x, z, h, y, box, , de] = j.q, k = clamp(dt * 7, 0, 1), x0 = S.x, z0 = S.z;
      Object.assign(S, { ia: null, quien: j.id, esMano: j.q[5], box: BA[box] ? box : -1, de, ox: 0, oz: 0, oh: 0 });
      S.x += (x - S.x) * k;
      S.z += (z - S.z) * k;
      S.h += angDiff(S.h, h) * k;
      S.y += (y - S.y) * k;
      S.v = dt > 0 ? Math.hypot(S.x - x0, S.z - z0) / dt : 0;
    } else if (S.quien) {   // se ha ido quien la llevaba: sigue el operario
      S.quien = null;
      if (!S.on) S.ia = { L: [] };
    }
  }

  // =====================================================================================
  //  CADA FOTOGRAMA
  // =====================================================================================
  const pies = [0, 1, 2, 3].map(() => Object.assign([9e4, 9e4, 0.75], { cg: true }));
  OBST.push(...pies);
  function coloca(b, x, y, z, h, ca = 0, ba = 0) {   // h: hacia dónde va la proa, como la grúa
    b.o.visible = true;
    b.o.position.set(x, y, z);
    b.o.rotation.set(ca, h + PI / 2, ba, 'YXZ');
  }
  function navega(dt, t) {   // la que llega o se va
    const ida = S.sl > 0, R_ = ida ? IDA : VTA;
    S.slT += dt;
    if (!ida && S.slT >= VTA.TT) {
      S.sl = 0;
      if (S.on || S.ia) cambia();
      return;
    }
    BOTB.lugar(R_, clamp(S.slT, 0.001, R_.TT - 0.001), lugar);
    const [x, z] = local(lugar.x, lugar.z), v = Math.abs(lugar.v), pl = smooth(3, 9, v), c = Math.cos(lugar.h), s = Math.sin(lugar.h);
    coloca(BA[Math.abs(S.sl) - 1], x, surfaceH(lugar.x, lugar.z, t) - H + 0.12 * pl, z, lugar.h - PI / 2 - A, -0.02 * Math.sin(t * 1.3) - 0.06 * pl, 0.02 * Math.sin(t * 1.7 + 1));
    if (v > 1.5 && Math.random() < dt * 22 * clamp(v / 6, 0, 1)) emit(lugar.x - s * 3, 0.1, lugar.z - c * 3, (Math.random() - 0.5) * 1.6, 0.6 + Math.random() * v * 0.2, (Math.random() - 0.5) * 1.6, 0.22, 0.6);
  }
  function pinta(dt, t) {
    for (const b of BA) b.o.visible = false;
    S.P.forEach((id, i) => { if (BA[id]) coloca(BA[id], CAL[i].x, REP, CAL[i].z, CAL[i].h + PI); });
    if (S.box >= 0) {   // el que cuelga, que se balancea un poco
      const f = Math.exp(-2.5 * dt), c = Math.cos(S.h), s = Math.sin(S.h), q = clamp(Math.abs(S.v) * 0.006 + 0.004, 0, 0.02);
      S.ox *= f;
      S.oz *= f;
      S.oh *= f;
      coloca(BA[S.box], S.x + S.ox * c + S.oz * s, by(), S.z - S.ox * s + S.oz * c, S.h + S.oh + PI, q * Math.sin(t * 1.5), q * Math.sin(t * 1.1 + 1));
    }
    if (S.sl) navega(dt, t);
    {   // hacia dónde ruedan de verdad las ruedas, la lleve quien la lleve
      const mx = S.x - (S.px ?? S.x), mz = S.z - (S.pz ?? S.z), m = Math.hypot(mx, mz);
      S.px = S.x;
      S.pz = S.z;
      if (m > 0.002 && m < 1) {
        let a = angDiff(S.h, Math.atan2(-mz, mx)), k = 1;
        if (Math.abs(angDiff(S.cr, a)) > PI / 2) [a, k] = [a - Math.sign(a) * PI, -1];
        S.cr = a;
        S.gx += m * k;
      }
    }
    const sobre = S.box < 0 && (S.sl && Math.hypot(S.x - FOSO.x, S.z) < 5.5 || CAL.some((c, i) => S.P[i] >= 0 && Math.hypot(S.x - c.x, S.z - c.z) < 6.5));
    VARMOD.pon(S.x, S.z, S.h, S.y, S.box >= 0, sobre, S.w, S.cr, S.gx, !!(S.on || S.quien || S.ia), dt);
    pies.forEach((o, i) => {
      const a = i < 2 ? BX : -BX, b = i % 2 ? BZ : -BZ;
      [o[0], o[1]] = mundo(S.x + Math.cos(S.h) * a + Math.sin(S.h) * b, S.z - Math.sin(S.h) * a + Math.cos(S.h) * b);
    });
  }
  const bot = document.createElement('button');
  bot.id = 'bVar';
  bot.textContent = 'SUBIR A LA GRÚA';
  bot.style.display = 'none';
  bot.addEventListener('click', entra);
  $('hud').append(bot);
  let n = 0, motor = null;
  function suena(dt, d) {   // solo si se mueve
    const v = Math.abs(S.v) + Math.abs(S.w) * 3 + (S.on ? Math.abs(S.vy) : 0);
    if (d < 60 && v > 0.15 && (S.on || S.ia || S.quien) && !GAME.paused) {
      motor ||= new Motor();
      motor.fin = undefined;
      motor.go('moto', 0.8 + Math.abs(S.v), 23, 0.25, false, true, dt, S.on ? 0.2 : 0.14 * (1 - d / 60), 0);
    } else if (motor) motor.off();
  }
  function tick(dt, t) {
    if (S.on && (WK.ph !== 'varadero' || R.state !== 'walk' || !GAME.running)) deja();
    recibe(dt);
    if (n++ % 10 === 0) {
      const v = !S.on && GAME.running && R.state === 'walk' && WK.ph === 'free' && cerca() && !ocupa();
      if (v !== S.ce) bot.style.display = (S.ce = v) ? 'block' : 'none';
    }
    if (S.ia && !S.quien) trabaja(dt);
    const d = Math.hypot(camera.position.x - O[0], camera.position.z - O[1]);
    g.visible = d < 900;
    pinta(dt, t);
    guia(t);
    if (SFX.ctx) suena(dt, d);
  }
  function ve() {   // al varadero, desde el mapa o las actividades
    if (S.on) deja();
    const p = mundo(6, 8);
    landAt(...(nearestSpot(...p, canWalk, 60) || p));
    const [cx, cz] = mundo(S.x, S.z);
    WK.cy = R.h = Math.atan2(cz - R.z, cx - R.x);
  }
  return { S, IDA, VTA, FOSO, mueve, tick, net, entra, sal, ve, llama, llega, accion, pulsa, paso, camara, marcador, listo, meta, choca };
})();
window.__VAR = VARADERO;
ACT.varadero = {   // su ficha (actividades.js)
  paso: VARADERO.paso, pon: GRUAS.ponlo, camara: VARADERO.camara, marcador: VARADERO.marcador, mando: 'MOVER', bajar: 'BAJAR', accion: '', musica: 'pie', sinMaterial: true,
};
PLACES.push(['Varadero', ...VARMOD.mundo(6, 8), VARADERO.ve]);
bigEl.querySelector('.bmP').insertAdjacentHTML('beforeend', `<button data-i="${PLACES.length - 1}">Varadero</button>`);
