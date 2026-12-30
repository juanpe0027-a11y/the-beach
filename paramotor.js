'use strict';
// =====================================================================================
//  LOS PARAMOTORES: cinco en su explanada (paramotor-campo.js), detrás del minigolf. Te subes al carro, das potencia, la vela sube y despegas.
//  Son un vehículo más de CARS (subir, bajar, la sala y el pasajero ya vienen hechos); aquí está cómo vuelan. El dibujo, en paramotor-modelo.js.
//
//  LOS MANDOS: «Más potencia» (el círculo de Correr) y «Menos potencia» (a su lado) cambian el motor, y se queda donde lo dejes. La palanca: a los
//  lados gira, arriba sube y abajo baja. Con media potencia se mantiene; sin motor, planea y se posa solo con suavidad.
//  · Cerca del borde del mapa da la vuelta él solo (vuelve). · Si tocas un edificio, con el carro o con la vela, caes y pierdes vida (cae, golpe).
//  · Si lo dejas fuera de su sitio y te alejas, un ayudante mete la vela en su saco y lo devuelve (recoge.js); si no lo ve nadie, aparece ya colocado.
//
//  c.pm, lo que lleva cada uno: m, 'suelo' | 'aire' | 'cae' · k, la vela (0 tendida, 1 arriba) · po, la potencia (0 … 1) · vy · ro, lo que se inclina ·
//  ca, lo que cabecea · y0… de dónde cae y dónde
//  A los demás se les manda st.pm = [vela, potencia, 1 en el aire | 2 cayendo]; el resto va en st.j, como en cualquier vehículo
// =====================================================================================
const PARA = (() => {
  const S = { L: [], borde: 0 }, G9 = 9.8, TECHO = 230, NM = IS_MOBILE;
  const de = c => c.pm ||= { m: 'suelo', k: 0, po: 0, vy: 0, ro: 0, ca: 0, t: 0, aire: 0, px: c.x, pz: c.z, qu: 9, bol: false };
  const mia = c => CAR === c && (WK.ph === 'drive' || WK.ph === 'sit');
  const enAire = c => !!(c.K.para && c.pm && c.pm.m !== 'suelo');
  const mar = (x, z) => groundH(x, z) < -0.4;
  const piso = (x, z) => (mar(x, z) ? surfaceH(x, z, GAME.t) - 0.42 : groundH(x, z));   // en el agua flota, medio hundido

  // ---- cómo va sentado: las piernas por delante, los pies en la barra y las manos en los mandos de la vela, que cuelgan a los lados de la cabeza
  function postura(st, t, c) {
    const B = de(c), b = 0.006 * Math.sin(t * 23) * B.po, arriba = smooth(0.5, 1, B.k), g = clamp(B.pal || 0, -1, 1), f = clamp(B.pay || 0, -1, 1);
    for (const [H, F, K, To, s] of [[J.hF, J.fF, J.kF, J.toeF, 1], [J.hB, J.fB, J.kB, J.toeB, -1]]) {
      H.set(s * 0.095, 0.61 + b, -0.04);
      F.set(s * 0.17, 0.4, 0.66);
      kneeIK(H, F, 0.43, 0.43, K);
      K.x += s * 0.05;
      To.set(s * 0.19, 0.52, 0.79);
    }
    J.ch.set(0, 1.06 + b, -0.15);
    J.fw.set(0, 0.04, 1).normalize();
    J.sF.set(0.185, 1.1 + b, -0.14);
    J.sB.set(-0.185, 1.1 + b, -0.14);
    J.hd.set(-g * 0.03, 1.34 + b, -0.1);
    for (const [A, E, H, s] of [[J.aF, J.eF, J.sF, 1], [J.aB, J.eB, J.sB, -1]]) {   // J.x positivo es su izquierda
      const tira = clamp(-g * s * 0.9 + Math.max(0, f) * 0.35, -0.3, 1);
      A.set(s * 0.29, lerp(0.86, 1.6 - 0.36 * tira, arriba), lerp(0.24, 0.02, arriba));
      E.lerpVectors(H, A, 0.5);
      E.x += s * 0.11;
      E.y -= 0.06;
    }
    J.gF = J.gB = 1;
  }
  const K = { n: 'PARAMOTOR', art: 'EL', para: true, casco: true, pl: 1, eng: 'para', l: 1.3, w: 0.85, ax: 0.8, tk: 0.7, r: 0.235, seat: [0.2, 0, 0], door: [0.1,
    1.25], plazas: [[-0.36, 0.18, 0]],
    vm: [13, 3, 13], ac: 5, quad: { pose: postura } };
  S.L = CAMPOV.SITIOS.map((p, i) => {
    const home = { ...p }, c = mkCar({ ...home }, K);
    Object.assign(c, { home, m: PARAMOD.haz(i), lean: 0, y: groundH(p.x, p.z), muda: false });
    CARS.push(c);
    return c;
  });

  // =====================================================================================
  //  VOLAR
  // =====================================================================================
  // hasta dónde se puede ir: el mapa, con su margen, y un buen trozo de mar
  const fuera = (x, z) => x < -2430 || x > 2430 || z < -2300 || z > (x > 1540 ? 960 : 545);
  function vuelve(c, B, ix, dt) {
    const d = 26 + c.v * 2.4, px = c.x + Math.cos(c.h) * d, pz = c.z + Math.sin(c.h) * d;
    if (!B.vu && fuera(px, pz)) {
      const a = Math.atan2(clamp(c.z, -1700, 250) - c.z || -0.01, clamp(c.x, -1900, 1900) - c.x || 0.01);
      B.vu = { a, s: Math.sign(angDiff(c.h, a)) || 1, t: 0 };
      if (GAME.t - S.borde > 8) say('HASTA AQUÍ LLEGA EL MAPA<small>da la vuelta él solo</small>', 'info', 2.2);
      S.borde = GAME.t;
    }
    if (!B.vu) return ix;
    B.vu.t += dt;
    const e = angDiff(c.h, B.vu.a);
    if (Math.abs(e) < 0.3 && !fuera(px, pz) || B.vu.t > 12) { B.vu = null; return ix; }
    return Math.abs(e) > 2.6 ? B.vu.s : clamp(e * 2, -1, 1);
  }
  // qué toca: el carro por abajo y la vela por arriba y por las puntas
  const TOCA = [[1.2, 0, 0.35], [0.2, 0.9, 0.35], [0.2, -0.9, 0.35], [0.5, 3.9, 7], [0.5, -3.9, 7], [0.8, 0, 8.4]];
  function toca(c, x = c.x, z = c.z, y = c.y) {
    const cs = Math.cos(c.h), sn = Math.sin(c.h);
    return TOCA.some(([a, b, h]) => ALTURAS.de(x + cs * a - sn * b, z + sn * a + cs * b) > y + h);
  }
  function mando(dt) {
    const P = pedals(CAR, dt), k = IN.kb, gas = P.iy > 0, menos = !!(IN.btn.jump || k.KeyS || k.ArrowDown || k.Space);
    return { ix: P.ix, iy: clamp(IN.L.y + (k.KeyR ? 1 : 0) - (k.KeyF ? 1 : 0), -1, 1), gas, menos, exit: P.exit };
  }
  function vuela(dt) {   // lo llama jeep.js mientras lo llevas tú
    const c = CAR, B = de(c), M = mando(dt);
    WK.t += dt; WK.cr = 0; WK.near = false;
    Object.assign(R, { kiteIn: 0, foil: 0, turn: 0, yr: 0, yaw: Math.PI / 2 });
    const [cx, cy] = carLook(dt);
    WK.cy += cx * 1.25 * dt;
    WK.cp = clamp(WK.cp - cy * 0.6 * dt, -0.25, 1.2);
    WK.camT = Math.abs(cx) + Math.abs(cy) > 0.05 ? 0 : WK.camT + dt;
    if (WK.camT > 1.2) {
      WK.cy += angDiff(WK.cy, c.h) * clamp(dt * Math.min(1, WK.camT - 1.2) * 1.9, 0, 1);
      WK.cp = lerp(WK.cp, B.m === 'aire' ? 0.13 : 0.16, clamp(dt * 0.8, 0, 1));
    }
    const pe = M.exit && !WK.press;
    WK.press = M.exit;
    B.pal = lerp(B.pal || 0, M.ix, clamp(dt * 6, 0, 1));
    B.pay = lerp(B.pay || 0, M.iy, clamp(dt * 6, 0, 1));
    if (B.m !== 'cae') B.po = clamp(B.po + ((M.gas ? 0.55 : 0) - (M.menos ? 0.75 : 0)) * dt, 0, 1);
    c.gas = B.po;
    if (B.m === 'suelo') rueda(c, B, M, dt); else if (B.m === 'aire') aire(c, B, M, dt); else cayendo(c, B, dt);
    if (CAR !== c || WK.ph !== 'drive') return;
    if (pe) {
      if (B.m !== 'suelo') say('ATERRIZA PRIMERO<small>quita potencia y baja con la palanca</small>', 'info', 2.2);
      else if (c.v < 1.5) {
        c.v = 0; B.po = 0;
        c.side = [-1, 1].find(s => canWalk(...carPt(K.door[0], s * (K.door[1] + 0.04)))) || -1;
        c.p0 = carPt(K.door[0], c.side * (K.door[1] + 0.04));
        setPh('off');
        return;
      } else say('AÚN RUEDA<small>quita potencia y espera a que pare</small>', 'info', 1.8);
    }
    R.x = c.x; R.z = c.z; R.y = c.y; R.h = c.h; R.v = Math.hypot(c.v, B.vy);
    RIDER.pos.set(R.x, 0, R.z); RIDER.vel.set(0, 0, 0); RIDER.edge = 0; RIDER.state = 'walk';
  }
  function rueda(c, B, M, dt) {
    const agua = mar(c.x, c.z), v0 = c.v;
    if (agua) { alAgua(c, B); return; }
    B.k = clamp(B.k + (B.po > 0.25 && c.v > 0.7 ? 0.62 : c.v < 1.6 ? -0.55 : 0) * dt, 0, 1);
    c.v = clamp(c.v + (5.4 * B.po * (1 - c.v / 14.5) - (B.po < 0.06 ? 2.6 : 0.5) - (M.menos && B.po < 0.05 ? 4 : 0)) * dt, 0, 14);
    c.st = lerp(c.st, M.ix * 0.5 / (1 + c.v * 0.1), clamp(dt * 5, 0, 1));
    const nh = c.h + c.v * Math.tan(c.st) / 2.1 * dt, nx = c.x + Math.cos(nh) * c.v * dt, nz = c.z + Math.sin(nh) * c.v * dt;
    c.near = OBST.filter(o => Math.abs(o[0] - c.x) < 7 && Math.abs(o[1] - c.z) < 7);
    for (const o of CARS) if (o !== c && !enAire(o)) c.near.push([o.x, o.z, o.K.w + 0.5]);
    const ya = carHit(c.x, c.z, c.h);
    if (carHit(nx, nz, nh) <= ya || mar(nx, nz)) { c.x = nx; c.z = nz; c.h = nh; } else {
      if (v0 > 5) { sfxThump(60, 0.5, 0.25); VID.dano(Math.round(v0)); say('¡CUIDADO!', 'fall', 1); }
      c.x -= Math.cos(c.h) * 0.25; c.z -= Math.sin(c.h) * 0.25; c.v = 0; B.po = Math.min(B.po, 0.2);
    }
    c.vh = c.h; c.spin += c.v * dt / K.r; B.vy = 0; B.ro = lerp(B.ro, 0, clamp(dt * 4, 0, 1)); B.ca = lerp(B.ca, 0, clamp(dt * 4, 0, 1));
    if (c.v > 3 && Math.random() < dt * (NM ? 8 : 18)) polvo(c, -2.2, 1);
    if (B.k >= 0.98 && c.v > 7.6 && B.po > 0.5) {
      Object.assign(B, { m: 'aire', vy: 1.4, aire: 0, vu: null }); c.y += 0.05;
      say('¡DESPEGAS!<small>palanca arriba, subes · abajo, bajas · la potencia se queda como la dejes</small>', 'clean', 3.4);
    }
  }
  function aire(c, B, M, dt) {
    B.aire += dt;
    const ix = vuelve(c, B, M.ix, dt), iy = M.iy, g = piso(c.x, c.z), al = c.y - g, q = (v, k) => clamp(dt * k, 0, 1) * v;
    let vy = lerp(-3.3, 3.7, B.po) + iy * (iy > 0 ? 1.4 + 2.6 * B.po : 5) - Math.abs(B.ro) * 0.9;
    if (c.y > TECHO) vy = Math.min(vy, (TECHO + 12 - c.y) * 0.3);
    if (al < 11 && B.po < 0.5 && iy > -0.6) vy = Math.max(vy, -(0.8 + 0.2 * Math.max(0, al)));   // al llegar al suelo, la vela frena sola
    if (B.vu) vy = Math.max(vy, 0);
    B.vy += q(vy - B.vy, 1.7);
    c.v += q(lerp(11, 22, B.po) - iy * 2.6 - c.v, 0.9);
    const vi = 0.5 * Math.sin(GAME.t * 1.3 + c.home.x) + 0.3 * Math.sin(GAME.t * 2.9);   // el aire se mueve un poco
    B.ro += q(ix * 0.62 + 0.02 * vi - B.ro, 2.1);
    B.ca += q(clamp(B.vy * 0.035 + (B.po - 0.5) * 0.06, -0.22, 0.24) - B.ca, 2.2);
    c.h += G9 * Math.tan(B.ro) / Math.max(9, c.v) * 0.95 * dt;
    c.vh = c.h; c.st = lerp(c.st, 0, q(1, 4)); c.spin += c.v * 0.2 * dt;
    const ax = c.x, az = c.z;
    c.x += Math.cos(c.h) * c.v * dt; c.z += Math.sin(c.h) * c.v * dt; c.y += (B.vy + 0.12 * vi) * dt;
    if (toca(c)) { cae(c, B, ax, az); return; }
    const s = piso(c.x, c.z);
    if (c.y > s + 0.02) return;
    if (mar(c.x, c.z)) { alAgua(c, B); return; }
    // toma tierra
    const w = groundC(c.x, c.z), mal = B.vy < -5.6 || Math.abs(B.ro) > 0.5;
    c.y = s;
    if (w === G_.ROCK || mal) { B.y0 = c.y + (mal ? 5 : 2); golpe(c, B, c.x, c.z); return; }
    sfxThump(70, 0.35, 0.2); polvo(c, -0.6, 8);
    if (B.aire > 12) { R.score += 150; say('¡ATERRIZAJE LIMPIO!<small>+150</small>', 'clean', 2); }
    Object.assign(B, { m: 'suelo', vy: 0, vu: null });
  }
  // ---- contra un edificio: la vela se pliega y cae dando vueltas al suelo libre más cercano
  function cae(c, B, ax, az) {
    const libre = (x, z) => !ALTURAS.de(x, z) && (mar(x, z) || canWalk(x, z)), p = nearestSpot(ax, az, libre, 90, 1) || [ax, az], g = piso(...p);
    const alto = Math.max(1, c.y - g);
    Object.assign(B, { m: 'cae', t: 0, T: clamp(Math.sqrt(2 * alto / 8), 0.6, 4.2), x0: ax, z0: az, y0: c.y, p, po: 0, vu: null,
      gi: Math.sign(Math.random() - 0.5) || 1, h0: c.h, alto });
    c.x = ax; c.z = az; c.v = 0;
    sfxThump(48, 0.7, 0.4); sfxBurst(0.35, 900, 140, 0.35);
    say('¡TE HAS DADO CON EL EDIFICIO!', 'fall', 1.8);
  }
  function cayendo(c, B, dt) {
    B.t += dt;
    const u = Math.min(1, B.t / B.T), k = ease(Math.min(1, u * 1.5)), g = piso(...B.p);
    c.x = lerp(B.x0, B.p[0], k); c.z = lerp(B.z0, B.p[1], k); c.y = lerp(B.y0, g, u * u);
    B.vy = -2 * (B.y0 - g) * u / B.T;
    B.k = lerp(1, 0.55, Math.min(1, u * 2));
    c.h = c.vh = B.h0 + B.gi * 2.2 * B.T * u * u;
    B.ro = B.gi * 0.9 * Math.sin(Math.min(1, u * 1.4) * Math.PI) + 0.25 * Math.sin(B.t * 9);
    B.ca = 0.3 * Math.sin(B.t * 5);
    if (u >= 1) golpe(c, B, ...B.p);
  }
  function para(c, B) { Object.assign(B, { m: 'suelo', po: 0, vy: 0, ro: 0, ca: 0, vu: null, pal: 0, pay: 0 }); Object.assign(c, { v: 0, gas: 0,
    st: 0, seat: 0, used: true }); }
  function golpe(c, B, x, z) {
    const alto = clamp(B.alto || B.y0 - c.y || 4, 2, 60), agua = mar(x, z);
    para(c, B); B.k = Math.min(B.k, 0.5); B.alto = 0;
    if (agua) { alAgua(c, B, Math.round(10 + alto * 0.5)); return; }
    let p = null;
    for (const d of [2.4, 3.2, 1.8]) for (const l of [0.8, -0.8, 2, -2]) { const q = carPt(d, l); if (!p && canWalk(...q) && !inCarBox(...q, 0.3)) p = q; }
    [R.x, R.z] = p || nearestSpot(x, z, (a, b) => canWalk(a, b), 60, 0.5) || [x, z];
    R.y = groundH(R.x, R.z); c.p0 = [R.x, R.z];
    Object.assign(WK, { sp: 0, press: true, look: null });
    setPh('free');
    VID.cae(2, c.h, 2.5);
    VID.dano(Math.round(clamp(18 + alto * 0.75, 20, 60)), c.h);
    sfxThump(45, 0.8, 0.5); sfxBurst(0.35, 800, 120, 0.4); polvo(c, 0, 14);
    if (VID.V.v > 0) say('¡MENUDO GOLPE!<small>pasa por encima de los edificios, no a través</small>', 'fall', 2.8);
  }
  function alAgua(c, B, dano = 0) {
    const h = c.h;
    para(c, B); B.k = Math.min(B.k, 0.6); c.y = piso(c.x, c.z);
    if (!NM || Math.random() < 2) for (let i = 0; i < 22; i++) emit(c.x + (Math.random() - 0.5) * 2, 0.2, c.z + (Math.random() - 0.5) * 2,
      (Math.random() - 0.5) * 5, 2 + Math.random() * 4, (Math.random() - 0.5) * 5, 0.4, 0.9);
    const txt = 'AL AGUA<small>el paramotor se queda flotando: ya vendrán a por él · nada hasta la orilla</small>', q = carPt(0.4, 1.6);
    if (!NAD.entra(q[0], q[1], h, txt)) {
      const p = nearestSpot(c.x, c.z, canWalk, 200, 1);
      if (p) { [R.x, R.z] = p; R.y = groundH(...p); }
      setPh('free');
    }
    WK.press = true;
    if (dano) VID.dano(dano);
  }
  function polvo(c, a, n) {
    const cs = Math.cos(c.h), sn = Math.sin(c.h), x = c.x + cs * a, z = c.z + sn * a, y = groundH(x, z);
    if (y < 0.2 || groundC(x, z) === G_.TOWN) return;
    for (let i = 0; i < n; i++) PISTA.polvo(x + (Math.random() - 0.5) * 1.6, y + 0.15, z + (Math.random() - 0.5) * 1.6,
      -cs * 3 + (Math.random() - 0.5) * 2, 0.4 + Math.random(), -sn * 3 + (Math.random() - 0.5) * 2);
  }

  // ---- la postura del carro cuando no está apoyado (la llama settleCar, de jeep.js): devuelve si ya lo ha puesto
  const X = V3(), Y = V3(), Z = V3(), Z0 = V3();
  function posa(c) {
    const B = de(c), flota = B.m === 'suelo' && mar(c.x, c.z);
    if (B.m === 'suelo' && !flota) return false;
    const ro = flota ? 0.16 + 0.05 * Math.sin(GAME.t * 1.1 + c.home.x) : B.ro, ca = flota ? 0.07 + 0.05 * Math.sin(GAME.t * 0.9) : B.ca;
    if (flota) c.y = piso(c.x, c.z);
    const cs = Math.cos(c.h), sn = Math.sin(c.h), cp = Math.cos(ca);
    X.set(cs * cp, Math.sin(ca), sn * cp); Z0.set(-sn, 0, cs); Y.crossVectors(Z0, X);
    Z.copy(Z0).multiplyScalar(Math.cos(ro)).addScaledVector(Y, -Math.sin(ro)).normalize(); Y.crossVectors(Z, X);
    c.q.copy(basisQ(X, Y, Z));
    c.ox = c.oz = 0;
    c.m.g.position.set(c.x, c.y, c.z); c.m.g.quaternion.copy(c.q);
    dressJeep(c.m, c.st, c.spin, ''); c.m.g.updateMatrixWorld(true);
    return true;
  }

  // =====================================================================================
  //  CADA FOTOGRAMA: la vela, la hélice y lo que se ve de los demás
  // =====================================================================================
  const v3 = V3(), qi = new T.Quaternion();
  // lo que sube o baja el suelo en un punto de la vela, visto desde el carro
  const suelo = c => {
    qi.copy(c.m.g.quaternion).invert();
    const cs = Math.cos(c.h), sn = Math.sin(c.h);
    return (a, b) => {
      const x = c.x + cs * a - sn * b, z = c.z + sn * a + cs * b;
      v3.set(x - c.x, (mar(x, z) ? surfaceH(x, z, GAME.t) : Math.max(groundH(x, z), 0)) - c.y, z - c.z).applyQuaternion(qi);
      return v3.y;
    };
  };
  function tick(dt) {
    for (const c of S.L) {
      const B = de(c), yo = mia(c), P = c.who && NET.peers[c.who], q = P && P.st && P.st.pm, d = Math.hypot(c.x - camera.position.x,
        c.z - camera.position.z);
      if (yo) { if (WK.ph === 'sit') B.k = Math.max(0, B.k - dt * 0.5); } else if (q) {
        B.k = lerp(B.k, clamp(+q[0] || 0, 0, 1), clamp(dt * 5, 0, 1)); B.po = clamp(+q[1] || 0, 0, 1); B.m = ['suelo', 'aire', 'cae'][q[2] | 0] || 'suelo';
      } else {
        if (B.m !== 'suelo') Object.assign(B, { m: 'suelo', ro: 0, ca: 0, vy: 0 });
        B.po = 0; B.k = Math.max(0, B.k - dt * 0.5);
      }
      // ¿se lo están llevando? La vela, al saco; y cuando lleva un rato quieto, otra vez tendida
      const mv = Math.hypot(c.x - B.px, c.z - B.pz);
      if (mv > 25) B.qu = 9; else B.qu = mv > 0.25 * dt ? 0 : B.qu + dt;
      B.px = c.x; B.pz = c.z;
      const lleva = !yo && !c.who && B.qu < 1.2 && B.k < 0.02, m = c.m, ve = yo || d < (B.m === 'suelo' ? (NM ? 420 : 700) : 2600);
      m.g.visible = ve;
      m.saco.visible = lleva; m.V.m.visible = !lleva; m.V.l.visible = !lleva && d < 160;
      if (!ve) continue;
      m.V.m.castShadow = d < 90;
      const nk = Math.round(B.k * 200) / 200, sitio = `${c.x.toFixed(1)},${c.z.toFixed(1)},${c.h.toFixed(2)}`;
      if (!lleva && (nk !== m.V.k || nk < 0.3 && B.sit !== sitio && (c.v > 0.05 || B.qu > 0.3))) { PARAMOD.pon(m.V, nk, nk < 1 ? suelo(c) : null);
        B.sit = sitio; }
      B.gir = (B.gir || 0) + dt * (B.po > 0.02 ? 9 + 44 * B.po : 0);
      m.heli.rotation.x = -B.gir;
      const bo = smooth(0.12, 0.5, B.po); m.disco.visible = bo > 0.02; m.disco.material.opacity = 0.2 * bo;
    }
    manga(dt); aro();
  }
  // en el círculo de la potencia, un aro que se llena con la que llevas
  let era = null;
  function aro() {
    const v = WK.ph === 'drive' && CAR.K.para && R.state === 'walk' ? Math.round(de(CAR).po * 100) : -1;
    if (v === era) return;
    if ((v < 0) !== (era === null || era < 0)) $('hud').classList.toggle('para', v >= 0);
    era = v;
    if (v >= 0) $('pGas').style.setProperty('--po', v + '%');
  }

  // =====================================================================================
  //  LA EXPLANADA
  // =====================================================================================
  let tela = null;
  (() => {
    const { X: X0, Z: Z0_, U, V } = CAMPOV, W = 2 * U, H = 2 * V, n = NM ? 26 : 44, g = new T.PlaneGeometry(W, H, n, Math.round(n * V / U)),
      px = NM ? 1024 : 2048;
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, groundH(X0 + p.getX(i), Z0_ + p.getZ(i)) + 0.045);
    g.computeVertexNormals();
    let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const tx = canvasTex(px, Math.round(px * V / U), (c, w, h) => {
      const k = w / W, im = c.createImageData(w, h), D = im.data, on = (x,
        z) => Math.sin(x * 0.31 + 1.7 * Math.sin(z * 0.23)) * Math.sin(z * 0.37 + 1.3 * Math.sin(x * 0.19));
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {   // tierra pisada, con el borde deshilachado
        const x = i / k - U, z = j / k - V, o = on(x, z), m = 0.5 * on(x * 3.1 + 5, z * 2.7) + 0.4 * on(x * 9, z * 8.1), b = CAMPOV.borde(X0 + x,
          Z0_ + z) + 0.16 * o + 0.1 * m, q = (j * w + i) * 4, f = (r() - 0.5) * 22;
        const l = 1 + 0.07 * o + 0.05 * m; D[q] = 178 * l + f; D[q + 1] = 156 * l + f; D[q + 2] = 124 * l + f; D[q + 3] = 235 * smooth(0.02, 0.3, b);
      }
      c.putImageData(im, 0, 0);
      const x = v => (v + U) * k, z = v => (v + V) * k;
      c.globalCompositeOperation = 'source-atop';
      for (let i = 0; i < 520; i++) {   // chinas
        const a = 0.02 + 0.05 * r(); c.fillStyle = r() < 0.5 ? 'rgba(96,82,62,.5)' : 'rgba(222,208,182,.55)';
        c.beginPath(); c.ellipse(r() * w, r() * h, a * k, a * k * 0.7, r() * 3, 0, TAU); c.fill();
      }
      c.lineCap = 'round';
      for (const q of CAMPOV.SITIOS) for (const e of [-0.76, 0, 0.76]) {   // las rodadas de salir hacia la pista
        const a = q.x - X0 + e, t = (r() - 0.5) * 3; c.strokeStyle = 'rgba(92,76,54,.3)'; c.lineWidth = 0.2 * k;
        c.beginPath(); c.moveTo(x(a), z(q.z - Z0_)); c.bezierCurveTo(x(a), z(2), x(a * 0.8 + t), z(-8), x(a * 0.45 + t), z(-V)); c.stroke();
      }
      const cal = (f, g_ = 0.13) => { for (let i = 0; i < 3; i++) { c.strokeStyle = 'rgba(248,247,240,.42)'; c.lineWidth = g_ * k * (1 - i * 0.22);
        c.beginPath(); f((r() - 0.5) * 0.05); c.stroke(); } };
      CAMPOV.SITIOS.forEach((q, i) => {   // el puesto de cada uno, en curva, y su número
        const a = q.x - X0, b = q.z - Z0_;
        cal(e => c.ellipse(x(a + e), z(b + e), 2.2 * k, 2.4 * k, 0, 0, TAU));
        c.fillStyle = 'rgba(248,247,240,.8)'; c.font = `800 ${1.5 * k}px Arial`; c.textAlign = 'center'; c.fillText(String(i + 1), x(a), z(b - 3.2));
      });
      c.setLineDash([1.3 * k, 1.5 * k]);
      for (const e of [-1, 1]) cal(d => { c.moveTo(x(e * 30 + d), z(-3)); c.quadraticCurveTo(x(e * 27), z(-16), x(e * 21 + d), z(-V + 3)); }, 0.16);
    });
    tx.anisotropy = 8;
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ map: tx, transparent: true, roughness: 0.97, polygonOffset: true, polygonOffsetFactor: -1,
      polygonOffsetUnits: -1 }));
    m.position.set(X0, 0, Z0_); m.receiveShadow = true; m.renderOrder = 1; scene.add(m);
    // el mástil de la manga, los conos y el cartel
    const L = [], pie = (x, z) => groundH(X0 + x, Z0_ + z), torno = P => new T.LatheGeometry(P.map(q => new T.Vector2(...q)), 20);
    L.push([torno([[0.16, 0], [0.15, 0.06], [0.06, 0.1], [0.045, 0.2], [0.03, 5.6], [0.045, 5.62], [0.04, 5.68], [0, 5.7]]), 0xeceeee, [-31.5,
      pie(-31.5, -4), -4]]);
    for (const [a, b] of [[-21, -22], [21, -22], [-26, -14], [26, -14], [-29, -6], [29, -6]]) L.push([torno([[0.19, 0], [0.19, 0.03], [0.13, 0.05],
      [0.085, 0.22], [0.08, 0.24]]), 0xf0611b, [a, pie(a, b) + 0.03, b]],
      [torno([[0.083, 0.22], [0.062, 0.32]]), 0xf6f6f2, [a, pie(a, b) + 0.03, b]], [torno([[0.062, 0.32], [0.025, 0.5], [0.012, 0.52], [0, 0.52]]),
        0xf0611b, [a, pie(a, b) + 0.03, b]]);
    const o = new T.Mesh(mergeParts(L), MAT(0xffffff, 0.6, 0.02, { vertexColors: true, side: T.DoubleSide }));
    o.position.set(X0, 0, Z0_); o.castShadow = true; scene.add(o);
    OBST.push([X0 - 31.5, Z0_ - 4, 0.2]);
    // la manga: un cono de tela a rayas, que se levanta y ondea con el viento
    const M = FORMAS.piel(18, 14, (u, v) => [u, Math.cos(v * TAU), Math.sin(v * TAU)]), rayas = canvasTex(256, 16, (c, w, h) => { for (let i = 0;
      i < 5; i++) { c.fillStyle = i % 2 ? '#f5f3ec' : '#e8501a'; c.fillRect(i / 5 * w, 0, w / 5 + 1, h); } });
    tela = { g: M, m: new T.Mesh(M, new T.MeshStandardMaterial({ map: rayas, roughness: 0.75, side: T.DoubleSide })), t: 0 };
    tela.m.position.set(X0 - 31.5, pie(-31.5, -4) + 5.5, Z0_ - 4); tela.m.castShadow = true; tela.m.frustumCulled = false; scene.add(tela.m);
  })();
  function manga(dt) {
    const m = tela.m;
    m.visible = Math.hypot(m.position.x - camera.position.x, m.position.z - camera.position.z) < 260;
    if (!m.visible) return;
    tela.t += dt;
    const P = tela.g.attributes.position, f = clamp(WIND.knNow / 18, 0.15, 1), t = tela.t, L = 2.3;
    for (let i = 0, q = 0; i <= 18; i++) for (let j = 0; j <= 14; j++, q++) {
      const u = i / 18, a = j / 14 * TAU, r = 0.3 - 0.16 * u, cae = (1 - f) * 1.25 * u,
        y = -L * u * Math.sin(cae) + 0.09 * u * Math.sin(t * 7 - u * 6), z = 0.13 * u * Math.sin(t * 5.3 - u * 5);
      P.setXYZ(q, L * u * Math.cos(cae) + 0.05 - Math.cos(a) * r * Math.sin(-cae), y + Math.cos(a) * r, z + Math.sin(a) * r);
    }
    P.needsUpdate = true; tela.g.computeVertexNormals();
    m.rotation.y = -Math.atan2(WIND.D.z, WIND.D.x) + 0.06 * Math.sin(t * 1.7);
  }

  const net = () => { if (!CAR.K.para || !mia(CAR)) return null; const B = de(CAR); return [Math.round(B.k * 100) / 100, Math.round(B.po * 100) / 100,
    { suelo: 0, aire: 1, cae: 2 }[B.m]]; };
  const quita = c => { if (c.pm) Object.assign(c.pm, { m: 'suelo', po: 0, vy: 0, ro: 0, ca: 0, vu: null }); };
  const hud = c => { const B = de(c), a = Math.max(0, Math.round(c.y - Math.max(0, groundH(c.x, c.z))));
    return `POTENCIA ${Math.round(B.po * 100)} %` + (B.m === 'suelo' ? '' : ` · A ${a} M DE ALTURA`); };
  return Object.assign(S, { K, de, vuela, posa, enAire, tick, net, quita, hud, toca, fuera });
})();
window.__PMO = PARA;
for (const c of PARA.L) RCG.L.push({ c, i: CARS.indexOf(c), casa: c.home, sol: 0 });   // si lo dejas por ahí, alguien lo devuelve (recoge.js)
PLACES.push(['Paramotores', CAMPOV.X + 2.1, CAMPOV.Z + 4.6, -Math.PI / 2]);
