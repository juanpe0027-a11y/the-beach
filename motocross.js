'use strict';
// =====================================================================================
//  LAS MOTOS DE MOTOCROSS del circuito de buggys: cómo se llevan, los trucos y las caídas. La física está en motocross-fisica.js y su forma, en
//  motocross-modelo.js. El gas, el freno y el volante son los de siempre, en jeep.js. Aquí está lo que las hace distintas:
//  - El peso del piloto, con la palanca: atrás levanta la rueda de delante con gas y en el aire es el mortal hacia atrás; delante, lo contrario.
//    A los lados gira, y en el aire cruza la moto (whip). Nada se para solo a la vuelta entera: hay que soltar antes o echar el peso al otro lado.
//  - El botón, en el suelo: mantenerlo encoge al piloto y al soltarlo se estira. En el borde de la rampa es un salto mucho más alto.
//  - El botón, en el aire, es un truco del cuerpo: Superman; deslizando arriba, sin manos; abajo, nac-nac. Hay que volver a la moto antes de caer.
//  - Al caer cuenta cómo de derecha llega y si aún va girando: clavado, por los pelos o al suelo. «Otra vez» te pone delante de la misma rampa.
//  c.mx = lo que lleva cada una: { f: su física (null si no la llevo yo), air: segundos en el aire, th0: cabeceo al despegar, w: whip (−1 a 1),
//         tk, tg: truco del cuerpo y cuánto, pe: el peso, suavizado, ca: encogido, tum: tumbada, ro: lo que va inclinada, s: lo hundido de los muelles }
//  En la sala va st.mx = [truco, cuánto]. La postura de la moto ya viaja con la de todos los vehículos.
// =====================================================================================
const MOTOX = (() => {
  const G = 9.8, NM = IS_MOBILE, CM = MXFIS.C.CM, MAL = 0.85, FEO = 0.36, azar = m => (Math.random() - 0.5) * m;
  const CUERPO = [['Superman', 170], ['Sin manos', 140], ['Nac-nac', 110]];
  const S = { ultimo: null, impulsos: 0, gasW: false };
  const nuevo = () => ({ f: null, air: 0, th0: 0, x: 0, z: 0, s: 0, w: 0, wt: 0, tk: 0, tg: 0, tt: [0, 0, 0], tl: false, pe: 0, ca: 0, sol: -9, cu: 0, cab: 0,
    de: 0, tum: 0, ro: 0, ds: 0, dv: 0, dh: 0, falta: 0, vt: 1, hop: 0, busca: 0, imp: 0, va: 0, bal: 0, gi: 0, s0: null,
    dr: 0, cz: 0, cu2: 0, cu3: 0, ti: 0, wq: 0 });   // lo cruzada que se ve, el cuerpo, y el tirón de la camiseta
  const de = c => c.mx || (c.mx = nuevo());
  const X1 = V3(1, 0, 0), Y1 = V3(0, 1, 0), Z1 = V3(0, 0, 1), O = V3(), Q = new T.Quaternion(), QB = new T.Quaternion(), EX = V3(), EY = V3(), EZ = V3();
  const volando = c => !!(c.mx && c.mx.air > 0.1);
  const mia = c => CAR === c && WK.ph === 'drive';
  const tecla = (a, b) => (IN.kb[a] ? 1 : 0) - (IN.kb[b] ? 1 : 0);
  const tira = () => !!IN.btn.baja;   // el gas arrastrado hacia abajo, como en las demás motos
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

  // ---- el peso del piloto: [a los lados, atrás (−) o delante (+)]
  // en el suelo hay que pedirlo más claro, porque el mismo dedo lleva el volante. En el teclado: W y S (o las flechas) en el aire; en el suelo, gas y S.
  // La W con la que se venía dando gas no cuenta en el aire hasta que se suelta: si no, todos los saltos acabarían de morro
  function palo(aire = mia(CAR) && volando(CAR)) {
    const k = IN.kb, up = k.KeyW || k.ArrowUp, dn = k.KeyS || k.ArrowDown, x = IN.L.x + tecla('KeyD', 'KeyA') + tecla('ArrowRight', 'ArrowLeft');
    return [clamp(x, -1, 1), clamp((!aire && tira() ? -1 : IN.L.y) + (aire ? (up && !S.gasW ? 1 : 0) - (dn ? 1 : 0) : up && dn ? -1 : k.Space && up || k.KeyW && k.ArrowUp ? 1 : 0), -1, 1)];
  }
  function palanca(aire) {
    const [x, y] = palo(aire), m = aire ? 0.12 : 0.3;
    const lado = Math.abs(x) > Math.abs(y) * 1.7 ? 0 : 1, q = v => (Math.sign(v) * Math.max(0, Math.min(1, Math.abs(v)) - m)) / (1 - m);
    return [x, clamp(q(y) * lado, -1, 1)];
  }
  // ---- lo que se hace en el aire, además de girar: cruzarla y los trucos del cuerpo
  function mando(c, B, x, y, dt) {
    // en un botecito no se cruza: ahí la palanca a un lado es la de tomar la curva
    const w = Math.abs(y) > Math.abs(x) * 1.7 || Math.abs(x) < 0.3 || B.hop < 0.65 ? 0 : x, k = dt * (w ? 2.8 : 3.8);
    B.w += clamp(w - B.w, -k, k);
    B.wq = w - B.w;   // hacia dónde la está llevando
    if (Math.abs(B.w) > 0.6) B.wt += dt;
    const b = boton() && !c.off;
    if (!b) B.tl = true;
    if (b && B.tl && B.tg < 0.12) B.tk = DES.y < -26 || IN.kb.KeyZ ? 1 : DES.y > 26 || IN.kb.KeyN ? 2 : 0;
    B.tg = clamp(B.tg + (b && B.tl ? 4.2 : -4.6) * dt, 0, 1);
    if (B.tg > 0.75) B.tt[B.tk] += dt;
  }
  const VECES = ['', '', 'Doble ', 'Triple ', 'Cuádruple '];
  // al tocar el suelo: qué ha salido y si se queda de pie. e: lo torcida que llega. Devuelve true si se cae
  function llega(c, B, golpe, e) {
    const F = B.f, gi = Math.abs(F.om), w = Math.abs(B.w), v = Math.round((F.th - B.th0) / TAU), n = Math.abs(v), N = [], met = Math.round(B.air * Math.abs(c.v));
    const mal_ = Math.abs(e) + 0.11 * Math.max(0, gi - 1.5) + 0.25 * Math.max(0, gi - 5);   // aún girando se clava peor, y a tope, nunca
    let pts = met * 2 + (B.imp > 0.6 ? 40 : 0), por = '';
    if (n) {
      N.push(VECES[Math.min(n, 4)] + (v > 0 ? 'Backflip' : 'Frontflip'));
      pts += n * (v > 0 ? 450 : 550) * (1 + 0.35 * (n - 1));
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
    if (mal_ > MAL) {
      const atras = e > 0;   // el morro, alto o bajo
      por = Math.abs(e) < 0.5 ? 'aún ibas girando: suelta antes, o frena echando el peso al otro lado'
        : Math.abs(F.th - B.th0) < 1.6 ? atras ? 'el morro iba muy alto: echa el peso delante' : 'has caído de morro: echa el peso atrás'
        : atras === (F.th > B.th0) ? 'te has pasado de vuelta: suelta antes' : 'te faltaba vuelta: más impulso o suelta después';
    } else if (w > 0.62) por = 'la moto iba cruzada: suelta la palanca antes de caer';
    else if (B.tg > 0.62) por = 'no te ha dado tiempo a volver a la moto: suelta antes el botón';
    const mal = !!por, feo = !mal && (mal_ > FEO || w > 0.3 || B.tg > 0.3 || golpe > 15.5);
    const u = S.ultimo = { N, pts: mal ? 0 : feo ? Math.round(pts / 2) : pts, como: mal ? 'caida' : feo ? 'feo' : 'perfecto', met, imp: B.imp, t: GAME.t };
    if (mal) {
      B.va = 1;
      B.por = por;
      return true;
    }
    if (feo) {
      c.v *= 0.72;
      B.bal = 1;
    } else if (N.length) c.v = Math.min(c.v + 2, c.K.vm[2] + 2.5);   // clavarlo da un empujón para el siguiente
    if (N.length || met > 8 && B.air > 0.6) {
      if (GAME.running) R.score += u.pts;
      const tit = N.length ? '¡' + N.join(' + ').toUpperCase() + '!' : '¡SALTO DE ' + met + ' METROS!';
      const det = (N.length ? ' · ' + met + ' metros' : '') + (feo ? ' · por los pelos' : N.length ? ' · clavado' : '');
      say(`${tit}<small>+${u.pts}${det}</small>`, 'clean', N.length ? 2.4 : 1.5);
      if (N.length && !feo) TRUCO.brilla();
    }
    return false;
  }
  const limpia = B => Object.assign(B, { air: 0, w: 0, wq: 0, wt: 0, tg: 0, tt: [0, 0, 0], tl: false, vt: 1, hop: 0, imp: 0 });

  // ---- apoyarla en el suelo o llevarla por el aire (lo llama settleCar, en jeep.js). yo: la llevo yo
  function posa(c, dt, yo) {
    const B = de(c), { ax } = c.K, co = Math.cos(c.h), si = Math.sin(c.h);
    if (B.tum && !yo) { tumbada(c, B, dt); return; }
    if (!yo && !c.v && dt > 0 && !(CAR === c && inCar()) && aparcadoYa(c)) return;
    B.tum = 0;
    const suelo = (d, e = 0) => groundH(c.x + co * (d + e), c.z + si * (d + e)), f = suelo(ax), a = suelo(-ax), yt = (f + a) / 2, p = (f - a) / (2 * ax);
    const nadie = !yo && !c.who && !(CAR === c && inCar());
    if (!yo || dt <= 0) {
      let ro = nadie ? enCasa(c) ? 0 : -0.17 : CAR === c && inCar() ? -0.12 * (1 - smooth(0.5, 2, Math.abs(c.v))) : 0;
      limpia(B);
      B.f = null;
      if (nadie) B.cz = B.cu2 = 0;
      B.dr = lerp(B.dr, 0, 0.2);
      B.s = lerp(B.s, 0, 0.2);
      B.pe = B.ca = B.bal = B.gi = 0;
      B.ro = ro = dt < 0 ? ro : lerp(B.ro, ro, clamp(dt * 5, 0, 1));
      const yn = yt + (nadie && enCasa(c) ? 0.03 : 0);   // en su sitio, subida al caballete
      c.y = dt < 0 || Math.abs(c.y - yn) > 3 ? yn : lerp(c.y, yn, clamp(dt * 11, 0, 1));
      c.ox = c.oz = 0;
      c.q.slerp(orienta(c, p, 0, 0, ro), dt < 0 ? 1 : clamp(dt * 12, 0, 1));
      c.m.sus[0] = c.m.sus[1] = B.s;
    } else {
      if (!B.f || Math.hypot(c.x - B.x, c.z - B.z) > 4) {
        limpia(B);
        B.f = MXFIS.nueva(yt, Math.atan(p));
      }
      lleva(c, B, dt, suelo, p);
    }
    c.m.pata.visible = nadie && !enCasa(c);
    dibuja(c);
    Object.assign(B, { x: c.x, z: c.z });
  }
  function lleva(c, B, dt, suelo, p) {
    const up = IN.kb.KeyW || IN.kb.ArrowUp;
    S.gasW = !!up && (S.gasW || B.air <= 0.1);
    const F = B.f, aire = B.air > 0.1, [x, y] = c.off ? [0, 0] : palanca(aire), an = Math.atan(p), enc = !aire && boton() && !c.off, carga = F.carga;
    const m = { v: c.v, gas: Math.max(0, c.gas || 0), freno: !!c.bk && c.v > 0.5, w: y, b: enc, busca: 0 };
    if (!F.toca) {
      const [t, q] = MXFIS.cae(F, c.v, suelo);
      B.falta = t;
      B.vt = Math.max(B.vt, t);
      B.hop = Math.max(B.hop, B.air + t);   // lo que va a durar el vuelo. Al despegar sale corto (la rampa aún sube delante): se queda el mayor
      if (B.hop < 0.5) m.w *= 0.4;
      // sin tocar nada la moto acompaña el salto y al final busca la cuesta donde va a caer
      m.busca = B.busca = lerp(q, clamp((F.vy / Math.max(6, Math.abs(c.v))) * 0.6, -0.3, 0.4), smooth(0.2, 0.65, t));
    }
    MXFIS.paso(F, dt, m, suelo);
    if (carga > 0.12 && !F.carga) Object.assign(B, { sol: GAME.t, cu: F.fuerza });
    const rel = MXFIS.vuelta(F.th - an), bajo = F.y - suelo(0) < 0.42;   // con las ruedas hacia arriba, lo que toca es el piloto
    if (F.toca || bajo) {
      const golpe = bajo && !F.toca ? c.v * p - F.vy : F.golpe;
      if (B.air > 0.28) {
        tierra(c, golpe);
        // caer a favor de la cuesta da velocidad; en llano, la quita
        c.v += clamp((c.v * p - golpe) * Math.sin(an) * 0.4, -2, 3) - (Math.abs(p) < 0.06 ? 0.05 * golpe : 0);
        llega(c, B, golpe, rel);
        F.th = an + rel;
        F.om *= 0.5;
        B.th0 = F.th;
      } else if (Math.abs(rel) > 1.2) Object.assign(B, { va: 1, s0: null, por: rel > 0 ? 'te has ido hacia atrás: suelta un poco la palanca' : 'te has ido de morro' });
      limpia(B);
      rueda(c, B, F, rel, dt);
      c.v -= G * 0.4 * clamp(p, -0.5, 0.5) * dt;
      B.bal = Math.max(0, B.bal - dt * 0.9);
      B.dr = lerp(B.dr, clamp(c.slip || 0, -0.8, 0.8), clamp(dt * 9, 0, 1));   // cruzada en el suelo: se tumba más hacia dentro
      const lean = clamp((c.v * c.v * Math.tan(c.st)) / (c.K.ax * 2.2) / G + 0.5 * B.dr, -0.78, 0.78) * smooth(1.5, 5, c.v);
      B.ro = lerp(B.ro, lean + 0.22 * Math.sin(GAME.t * 13) * B.bal - 0.12 * (1 - smooth(0.5, 2, Math.abs(c.v))), clamp(dt * 8, 0, 1));
    } else {
      if (!B.air) sale(c, B, F);
      B.air += dt;
      B.dr = lerp(B.dr, 0, clamp(dt * 6, 0, 1));
      if (B.air > 0.1) mando(c, B, x, y, dt);
      B.ro = lerp(B.ro, 0, clamp(dt * 4, 0, 1));
    }
    B.pe = lerp(B.pe, y, clamp(dt * 9, 0, 1));
    B.ca = lerp(B.ca, F.enc, clamp(dt * 16, 0, 1));
    F.q.forEach((q, i) => { c.m.sus[i] = clamp(q - MXFIS.C.HUNDE + MXFIS.C.ENCOGE * F.enc, -0.066, 0.2); });
    B.s = (c.m.sus[0] + c.m.sus[1]) / 2;
    // en el suelo se inclina sobre las ruedas; en el aire, todo gira sobre el peso
    B.gi = clamp(B.gi + (F.toca ? -6 : 6) * dt, 0, 1);
    O.set(0, CM, 0).applyQuaternion(orienta(c, 0, F.th, 0, 0));
    c.q.copy(orienta(c, 0, F.th, B.w, B.ro));
    O.lerp(EX.set(0, CM, 0).applyQuaternion(c.q), B.gi);
    c.ox = -O.x;
    c.oz = -O.z;
    c.y = F.y - O.y;
  }
  function sale(c, B, F) {   // deja el suelo: aquí se sabe cómo ha salido el impulso
    const q = GAME.t - B.sol, s = TRAZO.donde(c.x, c.z);
    B.th0 = MXFIS.vuelta(F.th);
    F.th = B.th0;
    B.imp = q < 0.4 ? B.cu : 0;
    B.sol = -9;
    if (F.vy < 2.5) return;
    B.s0 = s && Math.abs(s[1]) < TRAZO.W + 1 ? s[0] : null;
    if (B.imp > 0.3 && c.v > 6 && F.vy > 5) {
      S.impulsos++;
      say(B.imp > 0.85 ? '¡IMPULSO PERFECTO!' : 'IMPULSO', 'info', 0.8);
      sfxThump(150, 0.25, 0.12);
    }
  }
  function rueda(c, B, F, rel, dt) {   // los metros sobre una sola rueda
    const s = F.toca === 1 && Math.abs(rel) > 0.24 && c.v > 2 ? Math.sign(rel) : 0;
    if (s && (!B.cab || B.cs === s)) {
      B.cab += c.v * dt;
      B.cs = s;
      B.ct = 0;
    } else if (B.cab && (B.ct = (B.ct || 0) + dt) > 0.12) {
      const n = Math.round(B.cab);
      B.cab = 0;
      if (n > (B.cs > 0 ? 12 : 5)) {
        if (GAME.running) R.score += n * 2;
        say(`¡${B.cs > 0 ? 'CABALLITO' : 'INVERTIDO'} DE ${n} METROS!<small>+${n * 2}</small>`, 'clean', 1.8);
      }
    }
    c.inv = s < 0;
  }
  // cruzada, la rueda de delante sigue mirando adonde vas: el manillar gira al revés que la moto
  // y derrapando en una curva, igual: contravolante
  const giro = c => clamp(c.st - 0.55 * de(c).cz - 0.9 * de(c).dr, -0.75, 0.75);
  // lo cruzada que va, −1 a 1. La de los demás no viaja por la sala: se saca de cómo está puesta la moto
  function cruzada(c, B, yo) {
    if (yo) return B.w;
    if (!B.air) return 0;
    EZ.copy(Z1).applyQuaternion(c.q);
    EY.copy(Y1).applyQuaternion(c.q);
    return Math.abs(EY.y) < 0.35 ? B.cz : clamp((-Math.asin(clamp(EZ.y, -1, 1)) / 0.95) * Math.sign(EY.y), -1, 1);
  }
  function dibuja(c) {
    c.m.g.position.set(c.x + (c.ox || 0), c.y, c.z + (c.oz || 0));
    c.m.g.quaternion.copy(c.q);
    dressJeep(c.m, giro(c), c.spin, '');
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
    Object.assign(B, { tum: s, dv: c.v * 0.75, dir: c.vh, dh: s * 0.12 * v, ds: 0 });
    limpia(B);
    B.f = null;
    B.cab = 0;
    c.v = c.gas = c.st = c.wh = c.wm = c.hb = c.slip = 0;
    S.otra = { c, s: B.s0, t: GAME.t };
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
    if (v > 6) VID.dano(3, c.vh);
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
    Object.assign(B, { x: c.x, z: c.z });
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

  // después de una caída: otra vez encima, delante de la misma rampa (o donde esté la moto, si fue fuera de la pista)
  function repite() {
    const o = S.otra, c = o && o.c;
    if (!c || c.who || WK.ph !== 'free' || R.state !== 'walk' || !GAME.running) return;
    const [x, z, h] = o.s === null ? [c.x, c.z, c.h] : TRAZO.punto(o.s - 40);
    S.otra = null;
    Object.assign(c, { x, z, h, vh: h, v: 5, st: 0, used: true, seat: 1, off: false, hb: 0, npc: 0, n: (c.n || 0) + 1 });
    quita(c);
    CAR = c;
    Object.assign(WK, { cy: h, look: null, press: true });
    setPh('drive');
    camera.position.set(x - Math.cos(h) * 5, groundH(x, z) + 2.2, z - Math.sin(h) * 5);
  }

  // ---- la postura: sentado despacio, de pie sobre las estriberas en marcha, y los trucos. J: z adelante, x a la izquierda, y desde el suelo
  const M = (v, x, y, z, k) => v.set(lerp(v.x, x, k), lerp(v.y, y, k), lerp(v.z, z, k));
  function postura(st, t, c) {
    const P = c.who && NET.peers[c.who], B = de(c), v = Math.abs(P && P.st && P.st.j ? P.st.j[8] : c.v), aire = B.air > 0.1, dt = clamp(t - (B.pt || 0), 0, 0.05), k = B.tg, tr = B.tk;
    B.pt = t;
    B.de = lerp(B.de, aire || v > 4.5 ? 1 : 0, clamp(dt * 6, 0, 1));
    const e = B.de, b = 0.008 * Math.sin(t * 21) * Math.min(1, v / 6), enc = B.f && aire ? clamp(Math.abs(B.f.om) / 6, 0, 1) : 0, hu = clamp(B.s, 0, 0.15);
    const at = Math.max(0, -B.pe) * e, dl = Math.max(0, B.pe) * e, ca = B.ca;   // el peso atrás o delante, y encogido
    const hy = lerp(1.03, 1.2 - 0.12 * enc, e) - hu * 1.1 + b - 0.13 * at - 0.05 * dl - 0.1 * ca, hz = lerp(0.0, -0.1 + 0.05 * enc, e) - 0.26 * at + 0.13 * dl - 0.05 * ca;
    // al cruzarla, el cuerpo no se tumba con la moto: la cadera se va hacia arriba, el pecho sigue derecho y mira adonde va a caer.
    // El cuerpo se adelanta un poco a la moto al empezar y al volver, que es lo que se ve cuando la empujas con las piernas
    const wo = cruzada(c, B, mia(c)), wa = mia(c) && aire ? clamp(wo + 0.3 * (B.wq || 0), -1, 1) : wo;
    B.cz = lerp(B.cz, wo, clamp(dt * 14, 0, 1));
    B.cu2 = lerp(B.cu2, wa, clamp(dt * 9, 0, 1));
    const cz = B.cu2 * (1 - k), ab = Math.abs(cz), a = 0.95 * cz, g = 0.8 * cz, ux = Math.sin(a), uy = Math.cos(a);
    st = giro(c);
    // derrapando: el pie de dentro fuera de la estribera por si acaso, el codo de fuera arriba y la vista en la salida de la curva
    const dr = B.dr, pie = smooth(0.16, 0.42, Math.abs(dr)) * smooth(3, 6, v) * (1 - k);
    const L = Math.sin(c.st) * 0.14 - clamp(B.ro, -0.6, 0.6) * 0.1;
    J.ch.set(-L, hy + lerp(0.46, 0.35, e) - 0.1 * ca + 0.03 * at, hz + lerp(0.13, 0.33, e) + 0.1 * at + 0.02 * dl);
    const cx = ux * 0.13, tx = 0.62 * a;   // la cadera a un lado, y el tronco girado hacia arriba
    if (ab > 0.01) {
      const alto = J.ch.y - hy;
      J.ch.x += cx + Math.sin(tx) * alto;
      J.ch.y = hy + Math.cos(tx) * alto - 0.03 * ab;
      J.ch.z -= 0.05 * ab;
    }
    if (k) M(J.ch, 0, tr ? hy + 0.44 : 1.5, tr ? hz + 0.12 : 0.1, k);
    const parado = v < 0.15 && !aire && (P || c.seat > 0.9);
    for (const [H, F, K, To, s] of [[J.hF, J.fF, J.kF, J.toeF, 1], [J.hB, J.fB, J.kB, J.toeB, -1]]) {
      H.set(s * 0.095 + cx, hy + s * 0.03 * cz - 0.05 * ab, hz - 0.06 * ab);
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
      if (pie > 0.01 && s * dr < 0) {
        M(F, s * 0.42, 0.33, 0.5, pie);
        M(To, s * 0.47, 0.36, 0.67, pie);
      }
      kneeIK(H, F, 0.43, 0.43, K);
      K.x += s * 0.07 * (1 - k * (tr ? 0 : 1));
      if (ab > 0.01 && s * cz < 0) K.x += s * 0.1 * ab;   // la rodilla de abajo se abre; la otra aprieta el asiento
    }
    J.fw.set(-L + 0.6 * Math.sin(g) * uy + 0.7 * dr, -0.6 * Math.sin(g) * ux, 1).normalize();
    const hx = Math.cos(tx) * J.fw.z, hz2 = -J.fw.x;   // la línea de los hombros
    J.sF.set(J.ch.x + 0.185 * hx + 0.05 * Math.sin(tx), J.ch.y + 0.05 - 0.185 * Math.sin(tx), J.ch.z + 0.185 * hz2);
    J.sB.set(J.ch.x - 0.185 * hx + 0.05 * Math.sin(tx), J.ch.y + 0.05 + 0.185 * Math.sin(tx), J.ch.z - 0.185 * hz2);
    // la cabeza, casi derecha del todo y hacia la caída
    const hq = 0.85 * a, hf = lerp(0.07, 0.13, e);
    J.hd.set(J.ch.x + L * -0.2 + 0.29 * Math.sin(hq) + hf * Math.sin(g) + 0.08 * dr, J.ch.y + 0.29 * Math.cos(hq), J.ch.z + hf * Math.cos(g));
    const co = Math.cos(st), si = Math.sin(st);
    for (const [A, E, H, s] of [[J.aF, J.eF, J.sF, 1], [J.aB, J.eB, J.sB, -1]]) {
      const x = s * 0.355;
      A.set(co * x, 1.255, 0.6 + si * x);
      E.lerpVectors(H, A, 0.5);
      E.x += s * lerp(0.08, 0.14, e);
      E.y += lerp(-0.07, 0.03, e);
      if (pie > 0.01) E.y += (s * dr > 0 ? 0.13 : -0.04) * pie;
      if (ab > 0.01) E.y += (s * cz > 0 ? 0.1 : -0.03) * ab;   // el codo de fuera sube
      if (k && tr === 1) {   // sin manos: los brazos abiertos
        M(A, s * 0.72, 1.86 + 0.05 * Math.sin(t * 7 + s), 0.12, k);
        M(E, s * 0.47, 1.68, 0.14, k);
      }
    }
    J.gF = J.gB = tr === 1 ? 1 - 0.9 * k : 1;
  }

  // ---- las dos del aparcamiento, al lado de los buggys
  const K = { n: 'MOTO DE MOTOCROSS', art: 'LA', cross: true, bike: true, rwd: true, pl: 0, eng: 'cross', l: 1.05, w: 0.26, ax: 0.755, tk: 0.2, r: 0.343,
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
  let medidor = null, dibujo = null, otra = null, era = '';
  cab.addEventListener('pointerdown', e => Object.assign(DES, { id: e.pointerId, y0: e.clientY, y: 0 }));
  cab.addEventListener('pointermove', e => {
    if (e.pointerId === DES.id) DES.y = e.clientY - DES.y0;
  });
  for (const n of ['pointerup', 'pointercancel']) cab.addEventListener(n, () => { DES.id = null; });
  // al lado de la palanca, una moto pequeña que gira como la tuya: verde cuando va como hay que caer. El aro es el tiempo que queda en el aire
  const VERDE = 0.36;
  function pantalla() {
    const c = CAR, yo = !!c.K.cross && mia(c) && GAME.running, B = yo && c.mx, F = B && B.f, aire = !!F && B.air > 0.1;
    if (!medidor) {
      if (!yo) return;
      medidor = document.createElement('div');
      medidor.id = 'mxG';
      medidor.innerHTML = `<svg viewBox="-70 -70 140 140" aria-hidden="true"><circle r="64" class="ti" transform="rotate(-90)"/>
        <g class="mo"><circle cx="-31" cy="8" r="11"/><circle cx="31" cy="8" r="11"/><path d="M-31,8 L-8,-10 H16 L31,8 M16,-10 L12,-22 H22"/></g></svg>`;
      $('mVol').firstChild.after(medidor);
      dibujo = { ti: medidor.querySelector('.ti'), mo: medidor.querySelector('.mo') };
      otra = document.createElement('button');
      otra.id = 'mxO';
      otra.hidden = true;
      otra.innerHTML = ICO.svg('refresh') + 'Otra vez';
      otra.addEventListener('click', repite);
      $('hud').append(otra);
    }
    if (S.otra && (GAME.t - S.otra.t > 12 || GAME.t < S.otra.t || S.otra.c.who || !S.otra.c.mx || !S.otra.c.mx.tum)) S.otra = null;
    const pide = !!S.otra && WK.ph === 'free' && GAME.t - S.otra.t > 0.7;
    if (otra.hidden === pide) otra.hidden = !pide;
    if (!yo && !era) return;
    const lb = yo && !aire ? labio(c) : null, enc = !!F && F.carga > 0, q = !yo ? '' : aire ? 'aire' : enc && lb !== null && lb < 0.3 ? 'ya' : enc ? 'enc' : 'suelo';
    const tx = !yo ? 'Impulso' : aire ? B.tg > 0.1 ? CUERPO[B.tk][0] : 'Truco' : q === 'ya' ? '¡Suelta!' : enc ? 'Aguanta' : 'Impulso';
    if (era !== q) {
      era = q;
      $('hud').classList.toggle('mx', yo);
      $('hud').classList.toggle('mxv', aire);
      cab.classList.toggle('ya', q === 'ya');
    }
    if (cab.lastChild.textContent !== tx) cab.lastChild.textContent = tx;
    cab.style.setProperty('--ca', F && !aire ? F.carga.toFixed(2) : 0);
    if (!aire) return;
    dibujo.mo.setAttribute('transform', `rotate(${Math.round((-F.th / Math.PI) * 180)})`);
    dibujo.ti.setAttribute('stroke-dasharray', `${(402 * clamp(B.falta / (B.vt || 1), 0, 1)).toFixed(0)} 402`);
    medidor.classList.toggle('ya', Math.abs(MXFIS.vuelta(F.th - B.busca)) < VERDE);
  }
  addEventListener('keydown', e => { if (e.code === 'KeyR' && !e.repeat && S.otra && !e.target.closest?.('input')) repite(); });

  // ---- la tierra que echa la rueda de atrás, y el barro
  function echa(c, dt) {
    const B = de(c), v = Math.abs(c.v), y = groundH(c.x, c.z);
    if (v < 2.5 || B.air > 0.05 || y < 0.3 || URB.cls(c.x, c.z)) return;
    const ba = TRAZO.barro(c.x, c.z), yo = mia(c), gas = yo ? clamp(c.gas, 0, 1) : 0.5;
    if (ba > 0.2) {
      for (let n = Math.floor(v * dt * (NM ? 1.6 : 3) + Math.random()); n > 0; n--) PISTA.salpica(c, v);
      return;
    }
    const cr = Math.abs(B.dr);   // cruzada y con gas, un chorro de tierra hacia fuera de la curva
    if (cr > 0.14 && gas > 0.2) {
      const a = c.h + 0.5 * B.dr, w = 3 + v * 0.35;
      for (let n = Math.floor(cr * v * dt * (NM ? 8 : 16) + Math.random()); n > 0; n--) {
        const q = w * (0.5 + Math.random() * 0.7);
        PISTA.polvo(c.x - Math.cos(c.h) * 0.9 + azar(0.3), y + 0.15, c.z - Math.sin(c.h) * 0.9 + azar(0.3), -Math.cos(a) * q + azar(1.2), 1.8 + Math.random() * 3, -Math.sin(a) * q + azar(1.2), 1);
      }
    }
    if (Math.random() > dt * (NM ? 0.7 : 1.4) * v * (0.4 + gas + 2 * Math.min(1, Math.abs(c.slip || 0) * 3))) return;
    const co = Math.cos(c.h), si = Math.sin(c.h);
    PISTA.polvo(c.x - co * 0.95, y + 0.2, c.z - si * 0.95, -co * v * 0.12 + azar(1), 0.6 + Math.random() * 0.9, -si * v * 0.12 + azar(1));
  }
  // la camiseta: el viento de la velocidad, y el tirón cuando el cuerpo cambia de lado
  const TELA = [0x1f55d6, 0xe4571b];
  function viste(h, si, c, dt, v = c && c.v) {
    if (!si) { if (h.mxT && !h.biV) CAMISETA.pon(h, false); return; }
    const B = de(c), x = B.cu2, q = dt > 0 ? (x - (B.cu3 || 0)) / dt : 0;
    B.cu3 = x;
    B.ti = lerp(B.ti || 0, clamp(-0.45 * q - 0.5 * x, -1.5, 1.5), clamp(dt * 7, 0, 1));
    CAMISETA.pon(h, true, TELA[Math.max(0, L.indexOf(c)) % 2], Math.abs(v) / 15 + (B.air > 0.1 ? 0.25 : 0), B.ti);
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
    const sube = inCar() && CAR.seat > 0.5, va = !!CAR.K.cross && sube;
    if (HUMAN) {
      MXMOD.casco(HUMAN, va || !!CAR.K.casco && sube || WK.ph === 'bici', WK.ph === 'bici' ? BICIROPA.casco() : CAR.K.casco && MINIMOD.casco());   // también en las minimotos
      viste(HUMAN, va, CAR, dt);
    }
    for (const id in NET.peers) {
      const P = NET.peers[id], h = P.vis && P.vis.h, j = P.st && P.st.j;
      if (!h) continue;
      const c = j && j[10] > 0.5 && CARS[j[11]], si = !!(c && c.K.cross);
      MXMOD.casco(h, si || !!(c && c.K.casco), c && c.K.casco && MINIMOD.casco());
      viste(h, si, c, dt, si ? +j[8] || 0 : 0);
    }
    pantalla();
  }
  const net = () => {
    const B = CAR.mx;
    return CAR.K.cross && mia(CAR) && B && B.air > 0.1 ? [B.tk, Math.round(B.tg * 100) / 100] : null;
  };
  // para la cámara: la altura del peso, que no sube y baja al dar la vuelta
  const alto = c => (c.mx && c.mx.f ? c.mx.f.y - CM : c.y);
  // después de llevarla a otro sitio: empieza de cero y pegada al suelo (si no, cae desde la altura de donde estaba)
  const quita = c => { c.mx = null; c.y = groundH(c.x, c.z); };
  return Object.assign(S, { L, K, posa, conduce, levanta, volando, tick, net, alto, quita, labio, repite, palo, CUERPO });
})();
window.__MX = MOTOX;
for (const c of MOTOX.L) RCG.L.push({ c, i: CARS.indexOf(c), casa: c.home, sol: 0 });   // si la dejas tirada, alguien la devuelve (recoge.js)
PLACES.push(['Motos de motocross', MOTOX.L[0].home.x - 1.6, MOTOX.L[0].home.z + 2.2, MOTOX.L[0].home.h]);
bigEl.querySelector('.bmP').insertAdjacentHTML('beforeend', `<button data-i="${PLACES.length - 1}">Motos de motocross</button>`);
