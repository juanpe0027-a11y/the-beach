'use strict';
// =====================================================================================
//  LAS MOTOS DE MOTOCROSS del circuito de buggys: cómo saltan, los trucos en el aire y las caídas. Su forma, en motocross-modelo.js.
//  Conducir (gas, freno, girar, caballito) es lo de siempre, en jeep.js. Aquí está lo que las hace distintas:
//  - Impulso: el botón del caballito, pulsado justo al final de la rampa, da más altura. Muy pronto es un caballito.
//  - En el aire el volante gira la moto. Atrás o adelante, mortal: se mantiene para girar y se suelta en lo verde, como los trucos de la cometa
//    (trucos.js). A los lados, whip: la moto se cruza y vuelve al soltar.
//  - El botón, en el aire, es un truco del cuerpo: Superman; deslizando arriba, sin manos; abajo, nac-nac. Hay que volver a la moto antes de caer.
//  - Al caer cuenta cómo de derecha llega: clavado, regular o al suelo. La moto se queda tumbada y al volver a subirse se levanta sola.
//  c.mx = lo que lleva cada una: { y, vy: altura y velocidad hacia arriba, air: segundos en el aire, fl: el eje del mortal, w: whip (−1 a 1),
//         tk, tg: truco del cuerpo y cuánto, s, sv: el muelle, cab: inclinación de la moto sin contar el mortal, tum: tumbada, ro: lo que lleva girado }
//  En la sala va una clave nueva, st.mx = [truco, cuánto]. La postura de la moto ya viaja con la de todos los vehículos.
// =====================================================================================
const MOTOX = (() => {
  const G = 9.8, NM = IS_MOBILE, CM = 0.72, VENTANA = 0.42, VEL = 6.3, MAL = 0.8, FEO = 0.38, azar = m => (Math.random() - 0.5) * m;
  const CUERPO = [['Superman', 170], ['Sin manos', 140], ['Nac-nac', 110]];
  const S = { ultimo: null, impulsos: 0 };
  const nuevo = c => ({ y: c.y, vy: 0, yt: c.y, air: 0, x: c.x, z: c.z, v: 0, s: 0, sv: 0, cab: 0, w: 0, wt: 0, tk: 0, tg: 0, tt: [0, 0, 0], tl: false,
    fl: TRUCO.eje(), libre: false, gesto: null, tp: -9, lib: true, de: 0, tum: 0, ro: 0, ds: 0, dv: 0, dh: 0, falta: 0, vt: 1, imp: 0, va: 0, bal: 0 });
  const de = c => c.mx || (c.mx = nuevo(c));
  const X1 = V3(1, 0, 0), Y1 = V3(0, 1, 0), Z1 = V3(0, 0, 1), O = V3(), Q = new T.Quaternion(), QB = new T.Quaternion(), EX = V3(), EY = V3(), EZ = V3();
  const volando = c => !!(c.mx && c.mx.air > 0.1);
  const mia = c => CAR === c && WK.ph === 'drive';
  const tecla = (a, b) => (IN.kb[a] ? 1 : 0) - (IN.kb[b] ? 1 : 0);
  const boton = () => !!(IN.btn.caba || IN.kb.ShiftLeft || IN.kb.KeyZ || IN.kb.KeyN);   // en el teclado: Mayús, Z y N, un truco cada una

  // cabeceo p (pendiente) y rumbo → cómo está puesta, y encima el mortal (a), el whip (w) y lo tumbada que va (ro)
  function orienta(c, p, a, w, ro) {
    const co = Math.cos(c.h), si = Math.sin(c.h);
    EX.set(co, p, si).normalize();
    EZ.set(-si, 0, co);
    EY.crossVectors(EZ, EX).normalize();
    QB.copy(basisQ(EX, EY, EZ));
    if (a) QB.multiply(Q.setFromAxisAngle(Z1, a));
    if (w) QB.multiply(Q.setFromAxisAngle(Y1, -0.8 * w)).multiply(Q.setFromAxisAngle(X1, 0.95 * w));
    if (ro) QB.multiply(Q.setFromAxisAngle(X1, ro));
    return QB;
  }
  // segundos hasta el borde de la próxima rampa del circuito, o null si no va hacia ninguna
  function labio(c) {
    const q = c.v > 5 && TRAZO.donde(c.x, c.z);
    if (!q || Math.abs(q[1]) > TRAZO.W + 1 || Math.cos(angDiff(c.vh, TRAZO.punto(q[0])[2])) < 0.6) return null;
    let b = null;
    for (const j of TRAZO.SALTOS) {
      const d = j.s - q[0] - 0.8;   // despega cuando la rueda de delante pasa el borde
      if (d > 0 && d < 24 && (b === null || d / c.v < b)) b = d / c.v;
    }
    return b;
  }
  // cuánto falta para tocar el suelo y con qué cuesta lo hará
  function caida(c, B) {
    const vx = Math.cos(c.vh) * c.v, vz = Math.sin(c.vh) * c.v, q = 0.07;
    let y = B.y, v = B.vy, x = c.x, z = c.z;
    for (let t = q; t < 4; t += q) {
      v -= G * q;
      y += v * q;
      x += vx * q;
      z += vz * q;
      if (y <= groundH(x, z)) {
        const k = 0.75 / Math.max(1, Math.abs(c.v)), a = groundH(x + vx * k, z + vz * k), b = groundH(x - vx * k, z - vz * k);
        return [t, clamp((a - b) / 1.5, -0.7, 0.5) * (Math.sign(c.v) || 1)];
      }
    }
    return [4, 0];
  }

  // ---- lo que se hace en el aire
  function mando(c, B, dt) {
    const x = IN.L.x + tecla('KeyD', 'KeyA') + tecla('ArrowRight', 'ArrowLeft'), y = IN.L.y + tecla('KeyW', 'KeyS') + tecla('ArrowUp', 'ArrowDown');
    const g = c.off ? { r: 0, s: 0 } : TRUCO.gesto(B, clamp(x, -1, 1), clamp(y, -1, 1)), va = TRUCO.gira(B.fl, -g.r, dt, TAU, VEL, false);
    if (va && B.fl.limpio) TRUCO.brilla();
    const w = -g.s, k = dt * (w ? 2.6 : 3.6);
    B.w += clamp(w - B.w, -k, k);
    if (Math.abs(B.w) > 0.6) B.wt += dt;
    const b = boton() && !c.off;
    if (!b) B.tl = true;
    if (b && B.tl && B.tg < 0.12) B.tk = DES.y < -26 || IN.kb.KeyZ ? 1 : DES.y > 26 || IN.kb.KeyN ? 2 : 0;
    B.tg = clamp(B.tg + (b && B.tl ? 4.2 : -4.6) * dt, 0, 1);
    if (B.tg > 0.75) B.tt[B.tk] += dt;
    const [t, p] = caida(c, B);
    B.falta = t;
    B.vt = Math.max(B.vt, t);
    // sin tocar nada la moto acompaña el salto y al final busca la cuesta donde va a caer
    const sigue = clamp((B.vy / Math.max(5, Math.abs(c.v))) * 0.6, -0.35, 0.4);
    B.cab = lerp(B.cab, lerp(p, sigue, smooth(0.15, 0.7, t)), clamp(dt * 4, 0, 1));
  }
  const VECES = ['', '', 'Doble ', 'Triple ', 'Cuádruple '];
  // al tocar el suelo: qué ha salido y si se queda de pie. Devuelve true si se cae
  function llega(c, B, golpe) {
    const r = TRUCO.torcido(B.fl, TAU), w = Math.abs(B.w), n = Math.abs(r.n), N = [], met = Math.round(B.air * Math.abs(c.v));
    let pts = met * 2 + (B.imp > 0.6 ? 40 : 0), por = '';
    if (n) {
      N.push(VECES[Math.min(n, 4)] + (r.n > 0 ? 'Backflip' : 'Frontflip'));
      pts += n * (r.n > 0 ? 450 : 550) * (1 + 0.25 * (n - 1)) + B.fl.limpias * 80;
    }
    if (B.wt > 0.15) {
      N.push(B.wt > 0.7 ? 'Whip largo' : 'Whip');
      pts += 120 + Math.min(B.wt, 1.5) * 220;
    }
    B.tt.forEach((t, i) => {
      if (t < 0.15) return;
      N.push(CUERPO[i][0]);
      pts += CUERPO[i][1] + Math.min(t, 1.5) * 260;
    });
    pts = Math.round(pts * (1 + 0.25 * Math.max(0, N.length - 1)));
    if (r.e > MAL) por = r.pasado ? 'te has pasado de vuelta: suelta antes' : 'te faltaba vuelta: más altura o suelta después';
    else if (w > 0.62) por = 'la moto iba cruzada: suelta el volante antes de caer';
    else if (B.tg > 0.62) por = 'no te ha dado tiempo a volver a la moto: suelta antes el botón';
    const mal = !!por, feo = !mal && (r.e > FEO || w > 0.3 || B.tg > 0.3 || golpe > 12.5);
    const u = S.ultimo = { N, pts: mal ? 0 : feo ? Math.round(pts / 2) : pts, como: mal ? 'caida' : feo ? 'feo' : 'perfecto', met, imp: B.imp, t: GAME.t };
    if (mal) {
      B.va = 1;
      B.por = por;
      return true;
    }
    if (feo) {
      c.v *= 0.6;
      B.bal = 1;
    } else if (N.length) c.v = Math.min(c.v + 1.2, c.K.vm[2] + 1.5);
    if (N.length || met > 5 && B.air > 0.5) {
      if (GAME.running) R.score += u.pts;
      const tit = N.length ? '¡' + N.join(' + ').toUpperCase() + '!' : '¡SALTO DE ' + met + ' METROS!';
      const det = (N.length ? ' · ' + met + ' metros' : '') + (feo ? ' · por los pelos' : N.length ? ' · clavado' : '');
      say(`${tit}<small>+${u.pts}${det}</small>`, 'clean', N.length ? 2.4 : 1.5);
      if (N.length && !feo) TRUCO.brilla();
    }
    return false;
  }
  const limpia = B => Object.assign(B, { air: 0, fl: TRUCO.eje(), w: 0, wt: 0, tg: 0, tt: [0, 0, 0], libre: false, gesto: null, tl: false, vt: 1, imp: 0 });

  // ---- apoyarla en el suelo o llevarla por el aire (lo llama settleCar, en jeep.js). yo: la llevo yo
  function posa(c, dt, yo) {
    const B = de(c), { ax } = c.K, co = Math.cos(c.h), si = Math.sin(c.h);
    if (B.tum && !yo) { tumbada(c, B, dt); return; }
    if (!yo && !c.v && dt > 0 && !(CAR === c && inCar()) && aparcadoYa(c)) return;
    B.tum = 0;
    const f = groundH(c.x + co * ax, c.z + si * ax), a = groundH(c.x - co * ax, c.z - si * ax), yt = (f + a) / 2, p = (f - a) / (2 * ax);
    const nadie = !yo && !c.who && !(CAR === c && inCar()), wh = c.wh || 0;
    let pa = p + Math.tan(wh), ang = 0, ro = 0;
    if (!yo || dt <= 0 || Math.hypot(c.x - B.x, c.z - B.z) > 4) {
      if (!yo) c.wh = c.wm = 0;
      limpia(B);
      Object.assign(B, { y: yt, vy: 0, s: lerp(B.s, 0, 0.2), sv: 0, cab: p, bal: 0 });
      ro = nadie ? enCasa(c) ? 0 : -0.17 : CAR === c && inCar() ? -0.12 * (1 - smooth(0.5, 2, Math.abs(c.v))) : 0;
      ro = dt < 0 ? ro : lerp(B.ro, ro, clamp(dt * 5, 0, 1));
      const yn = yt + (nadie && enCasa(c) ? 0.03 : 0);   // en su sitio, subida al caballete
      c.y = dt < 0 || Math.abs(c.y - yn) > 3 ? yn : lerp(c.y, yn, clamp(dt * 11, 0, 1));
      c.ox = c.oz = 0;
      c.q.slerp(orienta(c, p, 0, 0, ro), dt < 0 ? 1 : clamp(dt * 12, 0, 1));
    } else {
      const sub = clamp((yt - B.yt) / dt, -14, 9);
      if (boton()) {
        if (B.lib) B.tp = GAME.t;
        B.lib = false;
      } else B.lib = true;
      B.vy -= G * dt;
      let y1 = B.y + B.vy * dt;
      if (B.air <= 0 && y1 > yt + 0.012 && B.vy > 1.6 && c.v > 6) {   // deja la rampa: aquí cuenta el impulso
        const q = GAME.t - B.tp;
        B.imp = q < VENTANA ? 1 - 0.55 * smooth(0.14, VENTANA, q) : 0;
        B.vy = B.vy * 1.22 + 2.5 * B.imp;
        y1 = B.y + B.vy * dt;
        B.air = 0.001;
        B.cab = p;
        c.wh = c.wm = 0;
        if (B.imp > 0.3) {
          S.impulsos++;
          say(B.imp > 0.9 ? '¡IMPULSO PERFECTO!' : 'IMPULSO', 'info', 0.8);
          sfxThump(150, 0.25, 0.12);
        }
      }
      if (y1 <= yt) {
        const golpe = sub - B.vy, vuelo = B.air > 0.28;
        if (vuelo) {
          tierra(c, golpe);
          llega(c, B, golpe);
        }
        B.sv += clamp(golpe - 0.4, 0, 10) * (vuelo ? 0.3 : 0.12);
        Object.assign(B, { y: yt, vy: sub });
        if (B.air) limpia(B);
        c.v -= G * 0.4 * clamp(p, -0.5, 0.5) * dt;
        B.cab = p;
        const lean = clamp((c.v * c.v * Math.tan(c.st)) / (ax * 2.2) / G, -0.72, 0.72) * smooth(1.5, 5, c.v);
        B.bal = Math.max(0, B.bal - dt * 0.9);
        ro = lean + 0.22 * Math.sin(GAME.t * 13) * B.bal - 0.12 * (1 - smooth(0.5, 2, Math.abs(c.v)));
        B.ro = lerp(B.ro, ro, clamp(dt * 8, 0, 1));
        ro = B.ro;
      } else {
        B.y = y1;
        if (y1 - yt > 0.1 || B.air) B.air += dt;
        if (B.air > 0.1) {
          mando(c, B, dt);
          c.wh = c.wm = 0;
          pa = B.cab;
        } else pa = B.air ? B.cab : p;
        ang = B.fl.a;
        ro = B.ro = lerp(B.ro, 0, clamp(dt * 4, 0, 1));
      }
      const aire = B.air > 0.05;
      B.sv += (-150 * (B.s + (aire ? 0.07 : 0)) - 12 * B.sv) * dt;
      B.s = clamp(B.s + B.sv * dt, -0.09, 0.17);
      const q = orienta(c, pa, ang, B.w, ro);
      c.q.slerp(q, aire && B.air > 0.25 ? 1 : clamp(dt * (aire ? 20 : 15), 0, 1));
      // gira sobre el peso, no sobre las ruedas
      const gi = aire ? 1 : 0;
      O.set(0, CM, 0).applyQuaternion(c.q);
      B.gi = gi ? 1 : Math.max(0, (B.gi || 0) - dt * 5);
      c.ox = -O.x * B.gi;
      c.oz = -O.z * B.gi;
      c.y = B.y + (CM - O.y) * B.gi - Math.max(0, B.s) + (wh ? ax * Math.sin(Math.abs(wh)) + c.K.r * (1 - Math.cos(wh)) : 0);
    }
    if (!yo) B.ro = ro;
    c.m.sus[0] = c.m.sus[1] = B.s;
    c.m.pata.visible = nadie && !enCasa(c);
    dibuja(c);
    Object.assign(B, { yt, x: c.x, z: c.z });
  }
  function dibuja(c) {
    c.m.g.position.set(c.x + (c.ox || 0), c.y, c.z + (c.oz || 0));
    c.m.g.quaternion.copy(c.q);
    dressJeep(c.m, c.st, c.spin, '');
    c.m.g.updateMatrixWorld(true);
  }
  function tierra(c, golpe) {   // el golpe y la polvareda al caer
    const f = clamp(golpe / 10, 0.2, 1);
    sfxThump(66, 0.22 + 0.3 * f, 0.2);
    for (let i = 0; i < 6 + 9 * f; i++) PISTA.polvo(c.x + azar(1.2), groundH(c.x, c.z) + 0.25, c.z + azar(1.2), azar(4), 0.5 + Math.random(), azar(4));
  }

  // ---- las caídas: sales despedido hacia delante y la moto resbala tumbada
  function conduce(c) {   // lo llama jeep.js al conducir
    const B = de(c);
    if (!B.va) return;
    B.va = 0;
    const v = Math.abs(c.v), s = Math.sign(B.ro || azar(1)) || 1;
    Object.assign(B, { tum: s, dv: c.v * 0.75, dir: c.vh, dh: s * 0.12 * v, y: groundH(c.x, c.z), ds: 0 });
    limpia(B);
    c.v = c.gas = c.st = c.wh = c.wm = c.hb = c.slip = 0;
    let p = null;
    for (const d of [2.6, 1.8, 3.4, 1.1]) for (const l of [0.6, -0.6, 1.3, -1.3]) {
      const q = carPt(d, l);
      if (!p && canWalk(...q) && !inCarBox(...q, 0.3)) p = q;
    }
    [R.x, R.z] = p || nearestSpot(c.x, c.z, (x, z) => canWalk(x, z), 40, 0.5) || [c.x, c.z];
    R.y = groundH(R.x, R.z);
    Object.assign(c, { seat: 0, p0: [R.x, R.z], used: true, ox: 0, oz: 0 });
    WK.sp = 0;
    WK.press = true;
    WK.look = null;
    setPh('free');
    VID.cae(1.5, c.vh, Math.min(6, v * 0.45));
    if (v > 6) VID.dano(6, c.vh);
    sfxThump(50, 0.6, 0.35);
    sfxBurst(0.3, 900, 150, 0.3);
    say('¡AL SUELO!<small>' + B.por + '</small>', 'fall', 2.8);
  }
  function tumbada(c, B, dt) {
    if (c.who || c.npc || Math.abs(c.v) > 0.3) { B.tum = 0; return; }   // se la ha llevado alguien
    const p = Math.max(dt, 0);
    if (B.dv) {
      const x = c.x + Math.cos(B.dir) * B.dv * p, z = c.z + Math.sin(B.dir) * B.dv * p, C = CAR;
      CAR = c;
      c.near = OBST.filter(o => Math.abs(o[0] - c.x) < 6 && Math.abs(o[1] - c.z) < 6);
      if (carHit(x, z, c.h) <= carHit(c.x, c.z, c.h)) {
        c.x = x;
        c.z = z;
      } else B.dv *= -0.2;
      CAR = C;
      B.dv -= Math.sign(B.dv) * Math.min(Math.abs(B.dv), 11 * p);
      c.h += B.dh * p;
      c.vh = c.h;
      B.dh *= Math.exp(-1.6 * p);
      if (Math.random() < Math.abs(B.dv) * p * 4) PISTA.polvo(c.x, groundH(c.x, c.z) + 0.2, c.z, azar(2), 0.6, azar(2));
    }
    const co = Math.cos(c.h), si = Math.sin(c.h), f = groundH(c.x + co * 0.7, c.z + si * 0.7), a = groundH(c.x - co * 0.7, c.z - si * 0.7);
    B.ro += clamp(1.36 * B.tum * (1 - B.ds) - B.ro, -5.5 * p, 5.5 * p);
    c.q.slerp(orienta(c, (f - a) / 1.4, 0, 0, B.ro), dt < 0 ? 1 : clamp(p * 14, 0, 1));
    c.y = lerp(c.y, (f + a) / 2 + 0.12 * Math.abs(Math.sin(B.ro)), dt < 0 ? 1 : clamp(p * 12, 0, 1));
    c.m.pata.visible = false;
    c.m.sus[0] = c.m.sus[1] = B.s = lerp(B.s, -0.04, 0.2);
    dibuja(c);
    Object.assign(B, { x: c.x, z: c.z, y: c.y, yt: c.y });
  }
  // para subirse hay que ponerla de pie: true mientras no lo esté
  function levanta(c, dt) {
    const B = de(c);
    if (!B.tum) return false;
    if (B.dv) return true;
    B.ds = Math.min(1, B.ds + dt * 1.3);
    WK.cr = 0.55 * Math.sin(B.ds * Math.PI);
    if (B.ds < 1 || Math.abs(B.ro) > 0.1) return true;
    B.tum = B.ds = 0;
    WK.cr = 0;
    sfxThump(80, 0.25, 0.12);
    return false;
  }

  // ---- la postura: sentado despacio, de pie sobre las estriberas en marcha, y los trucos. J: z adelante, x a la izquierda, y desde el suelo
  const M = (v, x, y, z, k) => v.set(lerp(v.x, x, k), lerp(v.y, y, k), lerp(v.z, z, k));
  function postura(st, t, c) {
    const P = c.who && NET.peers[c.who], B = de(c), v = Math.abs(P && P.st && P.st.j ? P.st.j[8] : c.v), aire = B.air > 0.1, dt = clamp(t - (B.pt || 0), 0, 0.05), k = B.tg, tr = B.tk;
    B.pt = t;
    B.de = lerp(B.de, aire || v > 4.5 ? 1 : 0, clamp(dt * 6, 0, 1));
    const e = B.de, b = 0.008 * Math.sin(t * 21) * Math.min(1, v / 6), enc = clamp(Math.abs(B.fl.v) / 6, 0, 1), hu = clamp(B.s, 0, 0.15);
    const hy = lerp(1.03, 1.2 - 0.12 * enc, e) - hu * 1.3 + b, hz = lerp(0.0, -0.1 + 0.05 * enc, e), L = Math.sin(st) * 0.14 - clamp(B.ro, -0.6, 0.6) * 0.1;
    J.ch.set(-L, hy + lerp(0.46, 0.35, e), hz + lerp(0.13, 0.33, e));
    if (k) M(J.ch, 0, tr ? hy + 0.44 : 1.5, tr ? hz + 0.12 : 0.1, k);
    const parado = v < 0.15 && !aire && (P || c.seat > 0.9);
    for (const [H, F, K, To, s] of [[J.hF, J.fF, J.kF, J.toeF, 1], [J.hB, J.fB, J.kB, J.toeB, -1]]) {
      H.set(s * 0.095, hy, hz);
      F.set(s * 0.19, 0.46, 0.17);
      if (parado && s > 0) F.set(0.33, 0.17, 0.12);   // parado, un pie en el suelo
      To.set(F.x + s * 0.03, F.y - 0.04, F.z + 0.17);
      if (k && !tr) {   // Superman: las piernas atrás, tendido sobre la moto
        M(H, s * 0.09, 1.42, -0.4, k);
        M(F, s * 0.13, 1.38 + 0.03 * Math.sin(t * 9 + s), -1.22, k);
        M(To, s * 0.14, 1.3, -1.38, k);
      } else if (k && tr === 2 && s < 0) {   // nac-nac: la pierna derecha pasa por detrás al otro lado
        M(F, 0.42, 1.02, -0.42, k);
        M(To, 0.5, 0.98, -0.28, k);
      }
      kneeIK(H, F, 0.43, 0.43, K);
      K.x += s * 0.07 * (1 - k * (tr ? 0 : 1));
    }
    J.fw.set(-L, 0, 1).normalize();
    J.sF.set(J.ch.x + 0.185, J.ch.y + 0.05, J.ch.z);
    J.sB.set(J.ch.x - 0.185, J.ch.y + 0.05, J.ch.z);
    J.hd.set(J.ch.x * 1.2, J.ch.y + 0.29, J.ch.z + lerp(0.07, 0.13, e));
    const co = Math.cos(st), si = Math.sin(st);
    for (const [A, E, H, s] of [[J.aF, J.eF, J.sF, 1], [J.aB, J.eB, J.sB, -1]]) {
      const x = s * 0.355;
      A.set(co * x, 1.255, 0.6 + si * x);
      E.lerpVectors(H, A, 0.5);
      E.x += s * lerp(0.08, 0.14, e);
      E.y += lerp(-0.07, 0.03, e);
      if (k && tr === 1) {   // sin manos: los brazos abiertos
        M(A, s * 0.72, 1.86 + 0.05 * Math.sin(t * 7 + s), 0.12, k);
        M(E, s * 0.47, 1.68, 0.14, k);
      }
    }
    J.gF = J.gB = tr === 1 ? 1 - 0.9 * k : 1;
  }

  // ---- las dos del aparcamiento, al lado de los buggys
  const K = { n: 'MOTO DE MOTOCROSS', art: 'LA', cross: true, bike: true, pl: 0, eng: 'cross', l: 1.05, w: 0.26, ax: 0.755, tk: 0.2, r: 0.343,
    seat: [-0.28, 0, 0], door: [-0.1, 0.78],
    vm: [23, 4, 17.2], ac: 8.6, quad: { hy: 1.03, pose: postura } };
  const SITIO = i => [PISTA.box(4)[0] + 0.9 + i * 2.1, 221.4, -Math.PI / 4];
  const enCasa = c => Math.hypot(c.x - c.home.x, c.z - c.home.z) < 0.25;
  const L = [0, 1].map(i => {
    const [x, z, h] = SITIO(i), home = { x, z, h }, c = mkCar({ ...home }, K);
    Object.assign(c, { home, m: MXMOD.haz(i), lean: 0, y: groundH(x, z) });
    CARS.push(c);
    posa(c, -1, false);
    const o = MXMOD.caballete(x, groundH(x, z), z, h);
    PISTA.g.add(o);
    return c;
  });

  // ---- el botón: caballito, impulso en la rampa y truco en el aire. Deslizando se elige el truco
  const DES = { y: 0, id: null, y0: 0 }, cab = $('mCab');
  let medidor = null, dibujo = null, era = '';
  cab.addEventListener('pointerdown', e => Object.assign(DES, { id: e.pointerId, y0: e.clientY, y: 0 }));
  cab.addEventListener('pointermove', e => {
    if (e.pointerId === DES.id) DES.y = e.clientY - DES.y0;
  });
  for (const n of ['pointerup', 'pointercancel']) cab.addEventListener(n, () => { DES.id = null; });
  function pantalla() {
    const c = CAR, yo = !!c.K.cross && mia(c) && GAME.running, B = yo && c.mx, aire = yo && B.air > 0.1;
    if (!yo && !era) return;
    if (!medidor) {
      medidor = document.createElement('div');
      medidor.id = 'mxG';
      medidor.hidden = true;
      $('hud').append(medidor);
      dibujo = TRUCO.medidor(medidor);
    }
    const lb = yo && !aire ? labio(c) : null, q = !yo ? '' : aire ? 'aire' : lb !== null && lb < 1.2 ? lb < VENTANA * 0.8 ? 'ya' : 'rampa' : 'suelo';
    const tx = !yo ? 'Caballito' : aire ? B.tg > 0.1 ? CUERPO[B.tk][0] : 'Truco' : q === 'suelo' ? 'Caballito' : 'Impulso';
    if (era !== q) {
      era = q;
      medidor.hidden = !aire;
      $('hud').classList.toggle('mxv', aire);
      cab.classList.toggle('ya', q === 'ya');
    }
    if (cab.lastChild.textContent !== tx) cab.lastChild.textContent = tx;
    if (aire) TRUCO.pinta(dibujo, B.fl, TAU, B.falta / (B.vt || 1));
  }

  // ---- la tierra que echa la rueda de atrás, y el barro
  function echa(c, dt) {
    const B = de(c), v = Math.abs(c.v), y = groundH(c.x, c.z);
    if (v < 2.5 || B.air > 0.05 || y < 0.3 || URB.cls(c.x, c.z)) return;
    const ba = TRAZO.barro(c.x, c.z), yo = mia(c), gas = yo ? clamp(c.gas, 0, 1) : 0.5;
    if (ba > 0.2) {
      for (let n = Math.floor(v * dt * (NM ? 1.6 : 3) + Math.random()); n > 0; n--) PISTA.salpica(c, v);
      return;
    }
    if (Math.random() > dt * (NM ? 0.7 : 1.4) * v * (0.4 + gas + 2 * Math.min(1, Math.abs(c.slip || 0) * 3))) return;
    const co = Math.cos(c.h), si = Math.sin(c.h);
    PISTA.polvo(c.x - co * 0.95, y + 0.2, c.z - si * 0.95, -co * v * 0.12 + azar(1), 0.6 + Math.random() * 0.9, -si * v * 0.12 + azar(1));
  }
  const VER = NM ? 150 : 260;
  function tick(dt) {
    for (const id in NET.peers) {   // los trucos del cuerpo de los demás
      const P = NET.peers[id], q = P.st && P.st.mx, c = q && P.st.j && CARS[P.st.j[11]];
      if (c && c.K.cross && !mia(c)) Object.assign(de(c), { tk: clamp(q[0] | 0, 0, 2), tg: lerp(de(c).tg, +q[1] || 0, 0.3), air: 1 });
    }
    for (const c of L) {
      const B = de(c), yo = CAR === c && inCar(), P = c.who && NET.peers[c.who];
      if (P && !(P.st && P.st.mx) && !yo) Object.assign(B, { tg: Math.max(0, B.tg - dt * 5), air: 0 });
      const ve = yo || Math.hypot(c.x - camera.position.x, c.z - camera.position.z) < VER;
      c.m.g.visible = ve;
      if (ve) echa(c, dt);
    }
    if (HUMAN) MXMOD.casco(HUMAN, !!CAR.K.cross && inCar() && CAR.seat > 0.5);
    for (const id in NET.peers) {
      const P = NET.peers[id], h = P.vis && P.vis.h, j = P.st && P.st.j;
      if (h) MXMOD.casco(h, !!(j && j[10] > 0.5 && CARS[j[11]] && CARS[j[11]].K.cross));
    }
    pantalla();
  }
  const net = () => {
    const B = CAR.mx;
    return CAR.K.cross && mia(CAR) && B && B.air > 0.1 ? [B.tk, Math.round(B.tg * 100) / 100] : null;
  };
  // para la cámara: la altura del peso, que no sube y baja al dar la vuelta
  const alto = c => (c.mx && c.mx.air > 0.05 ? c.mx.y : c.y);
  // después de llevarla a otro sitio: empieza de cero y pegada al suelo (si no, cae desde la altura de donde estaba)
  const quita = c => { c.mx = null; c.y = groundH(c.x, c.z); };
  return Object.assign(S, { L, K, posa, conduce, levanta, volando, tick, net, alto, quita, labio, CUERPO });
})();
window.__MX = MOTOX;
for (const c of MOTOX.L) RCG.L.push({ c, i: CARS.indexOf(c), casa: c.home, sol: 0 });   // si la dejas tirada, alguien la devuelve (recoge.js)
PLACES.push(['Motos de motocross', MOTOX.L[0].home.x - 1.6, MOTOX.L[0].home.z + 2.2, MOTOX.L[0].home.h]);
bigEl.querySelector('.bmP').insertAdjacentHTML('beforeend', `<button data-i="${PLACES.length - 1}">Motos de motocross</button>`);
