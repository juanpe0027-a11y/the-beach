'use strict';
// =====================================================================================
//  LA BICI DE MONTAÑA: cómo rueda, cómo va quien la lleva y cómo se coge. Su forma, en bici-modelo.js; la montaña, en monte.js.
//  Cada rueda sigue el suelo y las piedras por su cuenta y empuja con su muelle: de ahí salen solos los botes, el hundirse al caer y los saltos.
//  No es de velocidad: es de pasar por sitios. Hacia delante y hacia atrás se lleva el peso; «Impulso» se aprieta, se agacha, se suelta y salta.
//  No sale en el mapa ni se anuncia. Hay una bici en la playa: al subirse, lleva a lo alto de la senda. Arriba esperan otras tres.
// =====================================================================================
const BICI = (() => {
  const PEDALES = PED;   // lo que pisa el dedo (jeep.js)
  const { RR, BAT, EJE: EP } = BICIMOD, EJ = BAT / 2, REC = 0.18, GR = 9.81, hud = $('hud');
  const nueva = (o = {}) => ({ x: 0, z: 0, y: 0, h: 0, v: 0, p: 0, vy: 0, vp: 0, ls: 0, st: 0, del: 0.05, tra: 0.05, wd: null, wt: null, rd: 0, rt: 0, ped: 0, cr: 0, peso: 0, pie: 1, air: 0, cae: 0, lado: 1, ys: 0, ...o });
  const S = { on: false, k: nueva(), b: null, suelta: null, ce: false, n: 0, carga: 0, imp: false, az: 0 }, SAL = 9;   // SAL: metros de senda donde esperan

  // =====================================================================================
  //  CÓMO RUEDA
  // =====================================================================================
  const alto = (x, z) => MONTED.piedra(x - MONTE.X, z - MONTE.Z);
  const HUE = [-0.27, -0.18, -0.09, 0, 0.09, 0.18, 0.27].map(d => [d, Math.sqrt(RR * RR - d * d) - RR]);
  function apoya(x, z, c, s) {   // lo alto que queda el punto más bajo de la rueda: el redondo pasa por encima de los huecos
    let m = -1e9;
    for (const [d, q] of HUE) m = Math.max(m, alto(x + c * d, z + s * d) + q);
    return m;
  }
  function cuesta(x, z, c, s) {   // la pendiente que nota la rueda
    return clamp((apoya(x + c * 0.14, z + s * 0.14, c, s) - apoya(x - c * 0.14, z - s * 0.14, c, s)) / 0.28, -1.1, 1.1);
  }
  function cae(k, lado) {
    if (k.cae) return;
    Object.assign(k, { cae: 1.9, lado: lado || (Math.random() < 0.5 ? -1 : 1), ev: 'cae' });
    S.carga = 0;
  }
  function paso1(k, c, dt) {   // c: { ix, iy, gas, fre, carga }
    k.ev = '';
    if (k.cae > 0) {   // por los suelos; luego se levanta donde está, o en la senda si se ha ido lejos
      k.cae -= dt;
      k.v *= Math.exp(-5 * dt);
      if (k.cae <= 0) {
        k.cae = 0;
        const u = k.x - MONTE.X, w = k.z - MONTE.Z, d = MONTE.lejos(u, w), s = Math.abs(d) < 12 ? MONTE.donde(u, w) : null;
        if (s !== null) {
          const q = MONTE.punto(s);
          Object.assign(k, { x: q[0] + MONTE.X, z: q[1] + MONTE.Z, h: q[2] });
        }
        Object.assign(k, { v: 0, vy: 0, vp: 0, vc: 0, air: 0, del: 0.05, tra: 0.05, ls: 0, pie: 1, wd: null, y: alto(k.x, k.z) });
      }
    }
    const C = Math.cos(k.h), N = Math.sin(k.h), cp = Math.cos(k.p), sp = Math.sin(k.p), vivo = !k.cae;
    const fx = k.x + C * EJ * cp, fz = k.z + N * EJ * cp, tx = k.x - C * EJ * cp, tz = k.z - N * EJ * cp;
    const gf = apoya(fx, fz, C, N), gt = apoya(tx, tz, C, N);
    if (k.wd === null) Object.assign(k, { wd: gf, wt: gt, y: (gf + gt) / 2 - 0.05, p: Math.atan2(gf - gt, BAT), ys: k.y });
    const mf = k.del > 0.001 ? cuesta(fx, fz, C, N) : 0, mt = k.tra > 0.001 ? cuesta(tx, tz, C, N) : 0, n = 8, h = dt / n, suelo = k.del > 0.002 || k.tra > 0.002;

    // ---- el peso: hacia atrás solo cuando baja, y además lo que pida el dedo
    k.peso = lerp(k.peso, clamp(c.iy - clamp(-sp * 1.15, -0.4, 1), -1, 1), 1 - Math.exp(-7 * dt));
    k.cr = lerp(k.cr, vivo && c.carga ? 1 : 0, 1 - Math.exp(-(c.carga ? 9 : 14) * dt));
    const cg = 0.3 * k.peso * cp - 0.92 * sp, pica = Math.atan2(gf - gt, BAT) - k.p, frena = vivo && c.fre ? 5.8 * (1 - 0.8 * smooth(0.12, 0.45, pica)) : k.cae ? 7 : 0;   // pica: lo que se levanta de atrás
    let Ff = 0, Ft = 0;
    for (let i = 0; i < n; i++) {
      const cs = Math.cos(k.p), sn = Math.sin(k.p);
      k.wd += clamp(gf - k.wd, -6 * h, 5 * h);   // la goma se come los cantos: la rueda no sube de golpe
      k.wt += clamp(gt - k.wt, -6 * h, 5 * h);
      const yf = k.y + sn * EJ, yt = k.y - sn * EJ, df = Math.max(0, Math.max(k.wd, gf - 0.03) - yf), dtr = Math.max(0, Math.max(k.wt, gt - 0.03) - yt);
      const rf = clamp((df - k.del) / h, -2.6, 2.6), rt = clamp((dtr - k.tra) / h, -2.6, 2.6);
      k.del = df;
      k.tra = dtr;
      Ff = df > 0 ? Math.max(0, 98 * df + (rf > 0 ? 8 : 11) * rf + 1500 * Math.max(0, df - REC)) : 0;
      Ft = dtr > 0 ? Math.max(0, 98 * dtr + (rt > 0 ? 8 : 11) * rt + 1500 * Math.max(0, dtr - REC)) : 0;
      k.vy += (Ff + Ft - GR) * h;
      k.vp += (Ff * (EJ * cs - cg) - Ft * (EJ * cs + cg)) / 0.5 * h - k.vp * (suelo ? 2.2 : 1) * h;
      if (frena && Ff > 0 && Math.abs(k.v) > 0.4) k.vp -= Math.min(1.2, Ft * 0.22) * h * 6;   // al frenar, se clava de delante; si la de atrás ya no pisa, suelta solo
      if (suelo && vivo) k.vp += (clamp(pica - 0.1, 0, 0.8) * 42 - clamp(-pica - 0.3, 0, 0.8) * 30) * h;   // el cuerpo lo corrige antes de irse por encima del manillar
      if (!suelo) {   // en el aire se busca la caída: la bici se pone como el suelo de donde va a caer
        const q = clamp(k.v * 0.35, 0.6, 2.2), tg = Math.atan2(alto(k.x + C * (q + 0.5), k.z + N * (q + 0.5)) - alto(k.x + C * (q - 0.5), k.z + N * (q - 0.5)), 1);
        k.vp += ((clamp(tg, -0.75, 0.4) - k.p) * 26 - k.vp * 6 - c.iy * 7) * h;
      }
      k.y += k.vy * h;
      k.p = clamp(k.p + k.vp * h, -1.35, 1.25);
      const baja = Math.max(k.wd - REC - 0.05 - (k.y + Math.sin(k.p) * EJ), k.wt - REC - 0.05 - (k.y - Math.sin(k.p) * EJ));
      if (baja > 0) {   // tope
        k.y += baja;
        if (k.vy < 0) k.vy *= 0.2;
      }
    }

    // ---- el aire y la caída
    if (k.del <= 0 && k.tra <= 0) {
      k.air += dt;
      k.alto = Math.max(k.alto || 0, k.y - alto(k.x, k.z));
      k.vc = k.vy;
    } else {
      if (k.air > 0.16) {
        const m = (gf - gt) / BAT, golpe = k.v * m - k.vc;   // lo fuerte que llega contra ESA cuesta
        k.ev = 'pisa';
        k.gol = golpe;
        k.vuelo = [k.air, k.alto];
        if (golpe > 7.5 || Math.abs(k.p - Math.atan(m)) > 0.85) cae(k);
      }
      k.air = k.alto = 0;
    }
    if (vivo && suelo && (k.p < -1.2 || k.p > 1.12)) cae(k);
    if (c.salta && suelo && vivo) {   // se suelta: tira del manillar y de los pies
      k.vy += 1.5 + 1.9 * c.salta;
      k.vp += 0.55;
      k.y += 0.01;
      k.pie = 0;
      k.ev = 'salta';
    }

    // ---- adelante: la cuesta tira o frena por cada rueda; el motor ayuda a los pedales
    const u = k.x - MONTE.X, w = k.z - MONTE.Z, rota = MONTED.suelta(u, w), mu = rota ? 0.72 : 1;
    if (suelo) {
      const Nf = clamp(Ff, 0, 14), Nt = clamp(Ft, 0, 14);
      let a = -clamp(Nf * mf + Nt * mt, -8.5, 8.5);
      a -= Math.sign(k.v) * (0.2 + (rota ? 0.35 : 0)) + 0.045 * k.v * Math.abs(k.v);
      if (vivo && c.gas) a += (k.v < 1 ? 4.6 : 3.4) * (1 - smooth(5.2, 7, k.v)) + clamp(-a, 0, 4.5) * (1 - smooth(2.2, 4.5, k.v));   // cuesta arriba, el motor empuja más
      const v0 = k.v;
      k.v += a * dt;
      if (frena) k.v = Math.abs(k.v) < frena * mu * dt + 0.02 || v0 * k.v < 0 ? 0 : k.v - Math.sign(k.v) * (frena * mu + Math.max(0, a * Math.sign(k.v)) * 0.95) * dt;
      else if (!c.gas && vivo && Math.abs(k.v) < 0.35 && Math.abs(a) < 2) k.v *= Math.exp(-6 * dt);
      if (k.v < -1.2) k.v = -1.2;
    }
    k.fre = !!frena && Math.abs(k.v) > 0.5 && suelo;

    // ---- el manillar. Despacio gira mucho; deprisa, se tumba
    const gm = Math.min(0.62, Math.atan(BAT * 6.2 * mu / Math.max(1, k.v * k.v)));
    let pide = c.ix * gm;
    if (Math.abs(c.ix) < 0.08 && suelo && vivo) {   // sin tocar nada, se deja llevar un poco por la senda
      const d = MONTE.lejos(u, w);
      if (Math.abs(d) < 3.5) {
        const e = angDiff(k.h, MONTE.punto(MONTE.donde(u, w) + 1.2 + 0.35 * k.v)[2]);
        if (Math.abs(e) < 1.1) pide = clamp(e * 0.55, -0.16, 0.16) * smooth(0.3, 1.5, k.v);
      }
    }
    k.st = lerp(k.st, vivo ? pide : 0.5 * k.lado, 1 - Math.exp(-(suelo ? 9 : 4) * dt));
    const yr = suelo && vivo ? k.v * Math.tan(k.st) / BAT : 0;
    k.h += yr * dt;
    k.ls = lerp(k.ls, k.cae ? 1.32 * k.lado * smooth(1.9, 1.5, k.cae) : clamp(Math.atan(k.v * yr / GR) * 1.15 + k.st * 0.1, -0.75, 0.75) - 0.11 * k.pie, 1 - Math.exp(-(k.cae ? 12 : 7) * dt));

    // ---- avanza. Un escalón más alto que media rueda, un tronco o una roca paran la bici
    let nx = k.x + C * k.v * dt, nz = k.z + N * k.v * dt;
    if (k.v > 0.2 && vivo) {
      const d = EJ * cp + RR * 0.75, q = alto(nx + C * d, nz + N * d) - Math.max(k.wd, k.y + sp * EJ);
      const arb = MONTED.tronco(nx + C * EJ * 0.9 - MONTE.X, nz + N * EJ * 0.9 - MONTE.Z, 0.2) || MONTED.tronco(nx - MONTE.X, nz - MONTE.Z, 0.24);
      if (arb) {
        const de = Math.max(0, -(arb[0] * C + arb[1] * N));   // de frente o de refilón
        nx += arb[0] * arb[2];
        nz += arb[1] * arb[2];
        if (de * k.v > 3.3) cae(k, arb[0] * -N + arb[1] * C > 0 ? 1 : -1);
        k.v *= 1 - 0.85 * de * de;
        k.h += clamp((arb[0] * -N + arb[1] * C) * 0.06, -0.06, 0.06);
      } else if (suelo && q > 0.46) {
        if (k.v > 4.2) cae(k);
        k.v *= -0.15;
        k.ev = k.ev || 'topa';
        nx = k.x;
        nz = k.z;
      }
    }
    if (MONTE.dentro(nx, nz)) {
      k.x = nx;
      k.z = nz;
    } else k.v *= -0.2;

    // ---- lo que se mueve: ruedas, pedales y el pie en el suelo cuando se para
    k.rt += (k.fre && !rota ? 0.25 : 1) * k.v * dt / RR;
    k.rd += k.v * dt / RR;
    if (vivo && c.gas && suelo && !c.carga) k.ped += clamp(k.v, 0.7, 4.2) * 1.55 * dt;
    else {   // sin pedalear, las bielas se ponen a nivel: la derecha, delante
      const e = angDiff(k.ped, 0);
      k.ped += clamp(e * 7, -7, 7) * dt;
    }
    k.ped %= TAU;
    k.pie = lerp(k.pie, vivo && suelo && Math.abs(k.v) < 0.45 && !c.gas ? 1 : 0, 1 - Math.exp(-(k.v < 0.45 ? 5 : 11) * dt));
    k.ys = Math.abs(k.ys - k.y) > 1.5 ? k.y : lerp(k.ys, k.y + k.vy * 0.03, 1 - Math.exp(-11 * dt));
  }

  // =====================================================================================
  //  CÓMO VA EL CICLISTA: de pie en los pedales, el culo atrás, los codos fuera. Los brazos y las piernas se tragan los botes
  // =====================================================================================
  // todo en los ejes de la bici (x delante, y arriba, z a la derecha); el cuerpo mira hacia su +z: [x, y, z] → (-z, y, x)
  const P1 = V3(), P2 = V3();
  const foto = k => [k.p, k.ls, k.st, k.del, k.tra, k.ped, k.cr, k.peso, k.pie, clamp(k.y - k.ys, -0.14, 0.14), k.cae, k.air > 0.1 ? 1 : 0, k.rd, k.lado];
  function pose(q, h, t) {
    const [p, , st, , , ped, cr, peso, pie, bote, ca, aire, , lado] = q, a = h.thigh || 0.43, b = h.shin || 0.43, L = (a + b) * 0.985, pb = p * 0.8;
    const Ux = Math.sin(pb), Uy = Math.cos(pb), at = (o, x, y, z) => o.set(-z, y, x);
    const anda = Math.abs(Math.sin(ped)) * (1 - pie), vive = 0.006 * Math.sin(t * 2.2);
    // la cadera: por encima de los pedales y atrás; baja al agacharse y cuando bota la bici se queda donde estaba
    const alt = 0.79 - 0.24 * cr - 0.05 * aire + 0.035 * anda - 0.04 * Math.abs(peso) + 0.05 * pie - clamp(bote, -0.14, 0.14) + vive, atr = -0.2 + 0.2 * peso - 0.06 * cr + 0.1 * pie;
    let hx = EP[0] + Ux * alt + Uy * atr, hy = EP[1] + 0.06 + Uy * alt - Ux * atr;
    const PIES = [[J.hF, J.kF, J.fF, J.toeF, -1], [J.hB, J.kB, J.fB, J.toeB, 1]];
    for (const [, , F, To, s] of PIES) {
      BICIMOD.pedal(s, ped, P1);
      const ta = 0.03 * Math.sin(ped) * s;   // el talón
      at(F, P1.x - 0.115, P1.y + 0.118 + ta, P1.z + s * 0.012);
      at(To, P1.x + 0.035, P1.y + 0.045, P1.z + s * 0.03);
      if (pie > 0.01 && s < 0) {   // parado, apoya el izquierdo
        F.lerp(at(P2, EP[0] + 0.02, 0.09 + 0.02, -0.36), pie);
        To.lerp(at(P2, EP[0] + 0.17, 0.035, -0.4), pie);
      }
    }
    const hz = -0.07 * pie;
    for (const [, , F, , s] of PIES) {   // que lleguen los dos pies
      const dx = F.z - hx, dz = -F.x - (hz + s * 0.095);
      hy = Math.min(hy, F.y + Math.sqrt(Math.max(0.05, L * L - dx * dx - dz * dz)));
    }
    for (const [H, K, F, , s] of PIES) {
      at(H, hx, hy, hz + s * 0.095);
      kneeIK(H, F, a, b, K);
      K.x -= s * (0.05 + 0.05 * cr);   // las rodillas, abiertas: por ahí sube la bici
    }
    // el tronco, echado hacia el manillar: cuanto más baja el culo, más se dobla
    const inc = clamp(0.92 + 0.3 * cr - 0.1 * peso + 0.1 * aire - 0.42 * pie, 0.3, 1.3), cx = hx + 0.47 * (Math.sin(inc) * Uy + Math.cos(inc) * Ux), cy = hy + 0.47 * (Math.cos(inc) * Uy - Math.sin(inc) * Ux), cz = hz * 0.6;
    at(J.ch, cx, cy, cz);
    J.fw.set(-Math.sin(st) * 0.35, 0, 1).normalize();
    for (const [Sh, s] of [[J.sF, -1], [J.sB, 1]]) at(Sh, cx - 0.06 * s * Math.sin(st), cy + 0.04, cz + s * 0.19);
    at(J.hd, cx + 0.17 * Uy + 0.2 * Ux, cy + 0.2 * Uy - 0.17 * Ux + 0.02, cz);
    for (const [A, E, Sh, s] of [[J.aF, J.eF, J.sF, -1], [J.aB, J.eB, J.sB, 1]]) {
      BICIMOD.puno(s, st, P1);
      at(A, P1.x - 0.02, P1.y + 0.012, P1.z);
      const d = A.distanceTo(Sh);
      if (d > 0.545) Sh.lerp(A, (d - 0.545) / d);   // si no llega, echa el hombro
      TABF.codo(E, Sh, A, -s, 0.25, -0.35);
    }
    J.gF = J.gB = 1;
    if (ca > 0) {   // en el suelo: suelta la bici y se queda sentado a su lado
      const q1 = smooth(1.9, 1.5, ca) * smooth(0, 0.3, ca);
      for (const [o, x, y, z] of [[J.hF, 0, 0.5, 0.1], [J.hB, 0, 0.3, 0.1], [J.ch, -0.1, 0.5, 0.58], [J.hd, -0.1, 0.5, 0.86], [J.sF, 0.02, 0.68, 0.6], [J.sB, 0.02, 0.3, 0.6],
        [J.aF, 0.4, 0.62, 0.75], [J.aB, 0.35, 0.16, 0.8], [J.eF, 0.2, 0.72, 0.72], [J.eB, 0.15, 0.16, 0.66]]) o.lerp(at(P2, x - 0.1, y, z * 0.35 * lado), q1 * 0.35);
      J.gF = J.gB = 1 - q1;
    }
  }
  const coloca = (b, q) => b.pon({ giro: q[2], del: clamp(q[3], 0, REC), tra: clamp(q[4], 0, REC), ped: q[5], rd: q[12], rt: q[12] });

  // =====================================================================================
  //  COGERLA Y DEJARLA
  // =====================================================================================
  const bot = document.createElement('button');
  bot.id = 'bBic';
  bot.textContent = 'COGER LA BICI';
  bot.style.display = 'none';
  hud.append(bot);
  const FILA = [];   // las que esperan en la salida
  function pon() {   // la primera vez que alguien sube a la montaña
    if (S.b) return;
    MONTED.pon();
    S.b = BICIMOD.haz();
    for (let i = 0; i < 3; i++) {
      const b = BICIMOD.haz(), q = MONTE.punto(SAL + i * 1.5), d = -MONTE.ancho(SAL) - 0.1, x = q[0] - Math.sin(q[2]) * d + MONTE.X, z = q[1] + Math.cos(q[2]) * d + MONTE.Z, k = nueva({ x, z, h: q[2] + 0.5, ls: -0.2 });
      paso1(k, { ix: 0, iy: 0, fre: true }, 1 / 60);
      b.g.position.set(x, k.y + 0.02, z);
      b.g.rotation.set(0, -k.h, 0);
      b.g.rotateX(-0.16);
      b.pon({ giro: -0.35, ped: 0.6 });
      scene.add(b.g);
      FILA.push({ b, x, z });
    }
  }
  const cerca = () => (PU.b && Math.hypot(PU.x - R.x, PU.z - R.z) < 2.6 ? 3 : !S.b ? 0 : FILA.some(f => Math.hypot(f.x - R.x, f.z - R.z) < 2.6) ? 1 : S.suelta && Math.hypot(S.suelta.x - R.x, S.suelta.z - R.z) < 2.2 ? 2 : 0);
  function coge(s = null) {   // s: a esos metros de la salida (para probar)
    if (S.on || !GAME.running || R.state !== 'walk' || s === null && WK.ph !== 'free') return;
    if (s === null && cerca() === 3) return arriba();
    pon();
    const q = s !== null ? MONTE.punto(s) : null, de = cerca() === 2;
    S.k = nueva(q ? { x: q[0] + MONTE.X, z: q[1] + MONTE.Z, h: q[2] } : de ? { x: S.suelta.x, z: S.suelta.z, h: S.suelta.h } : (() => {
      const e = MONTE.punto(SAL + 5);
      return { x: e[0] + MONTE.X, z: e[1] + MONTE.Z, h: e[2] };
    })());
    S.k.y = S.k.ys = alto(S.k.x, S.k.z);
    Object.assign(S, { on: true, carga: 0, imp: false, suelta: null, az: 0 });
    Object.assign(WK, { near: false, car: false, item: null, ps: null, ns: null, press: true, pe: true, sp: 0, cr: 0, mix: 1, look: null, t: 0 });
    setPh('bici');
    bot.style.display = 'none';
    S.ce = false;
    S.b.g.position.set(0, 0, 0);
    S.b.g.rotation.set(0, 0, 0);
    inner.add(S.b.g);
    S.b.g.visible = true;
  }
  function deja() {
    if (!S.on) return;
    S.on = false;
    PEDALES.gas = 0;
    scene.add(S.b.g);
    S.b.g.visible = false;
    trick.position.y = 0.9;
    trick.rotation.set(0, 0, 0);
    inner.position.y = -0.9;
    if (HUMAN) {
      SKFIG.zapatillas(HUMAN, false);
      BICIROPA.pon(HUMAN, false);
    }
  }
  function sal() {
    const k = S.k, p = [k.x + Math.sin(k.h) * 0.75, k.z - Math.cos(k.h) * 0.75];
    deja();
    S.suelta = { x: k.x, z: k.z, h: k.h };
    S.b.g.visible = true;
    S.b.g.position.set(k.x, alto(k.x, k.z) + 0.04, k.z);   // tumbada en el suelo
    S.b.g.rotation.set(0, -k.h, 0);
    S.b.g.rotateZ(k.p);
    S.b.g.rotateX(1.36);
    S.b.pon({ giro: 0.5 });
    Object.assign(R, { x: p[0], z: p[1], y: groundH(...p), h: k.h, v: 0 });
    Object.assign(WK, { sp: 0, press: true, pe: true, look: null, cy: k.h, cp: 0.2, camT: 9 });
    setPh('free');
  }

  // =====================================================================================
  //  EN MARCHA
  // =====================================================================================
  let trin = 0, crus = 0;
  function suena(k, dt) {
    if (!SFX.ctx || GAME.paused) return;
    if (k.ev === 'pisa') {
      const g = clamp(k.gol / 6, 0.15, 1);
      sfxThump(85, 0.34 * g, 0.16);
      sfxBurst(0.12, 1500, 320, 0.16 * g);
    } else if (k.ev === 'cae') {
      sfxThump(70, 0.45, 0.22);
      sfxBurst(0.3, 1400, 260, 0.2);
    } else if (k.ev === 'topa') sfxThump(110, 0.2, 0.09);
    else if (k.ev === 'salta') sfxBurst(0.06, 900, 400, 0.08);
    if (k.cae || Math.abs(k.v) < 0.3) return;
    if (!S.gas && (trin -= Math.abs(k.v) * dt) < 0) {   // el trinquete del buje, al dejarse caer
      trin = 0.16;
      sfxBurst(0.008, 4200, 3600, 0.028);
    }
    if (!k.air && (crus -= Math.abs(k.v) * dt) < 0) {   // la tierra y las piedras bajo las ruedas
      crus = 0.22 + 0.25 * Math.random();
      const g = MONTED.suelta(k.x - MONTE.X, k.z - MONTE.Z) ? 0.07 : 0.03;
      sfxBurst(0.03 + (k.fre ? 0.05 : 0), 1200 + 1300 * Math.random(), 500, g + (k.fre ? 0.05 : 0));
    }
  }
  function paso(dt) {
    WK.t += dt;
    const b = IN.kb, e = IN.btn, fuera = !!(e.exit || b.Enter), hit = fuera && !WK.pe && WK.t > 0.5, k = S.k, z = q => Math.abs(q) < 0.08 ? 0 : clamp(q, -1, 1);
    WK.pe = fuera;
    if (hit && !k.cae) return sal();
    const imp = !!(e.caba || b.Space) && !k.cae, c = { ix: z(IN.L.x + (b.KeyD || b.ArrowRight ? 1 : 0) - (b.KeyA || b.ArrowLeft ? 1 : 0)), iy: z(IN.L.y + (b.KeyE ? 1 : 0) - (b.KeyQ ? 1 : 0)),
      gas: !!(e.gas || b.KeyW || b.ArrowUp), fre: !!(e.jump || b.KeyS || b.ArrowDown), carga: imp };
    if (imp) S.carga += dt;
    else if (S.carga) {
      c.salta = clamp(S.carga / 0.5, 0.15, 1);
      S.carga = 0;
    }
    S.gas = c.gas;
    Object.assign(PEDALES, { gas: c.gas ? 1 : 0, stop: false });
    MONTED.graba(k.x - MONTE.X, k.z - MONTE.Z);
    paso1(k, c, Math.min(dt, 0.04));
    suena(k, dt);
    Object.assign(R, { x: k.x, y: k.y, z: k.z, h: k.h, v: k.v, turn: 0, yr: 0 });
    RIDER.pos.set(R.x, 0, R.z);
    RIDER.vel.set(0, 0, 0);
    RIDER.edge = 0;
    RIDER.state = 'walk';
    WK.sp = 0;
  }
  let ult = 0;
  function ponte(t) {
    const dt = clamp(t - ult, 0, 0.05), k = S.k, q = foto(k);
    ult = t;
    riderRoot.position.set(R.x, R.y, R.z);
    riderRoot.rotation.set(0, -R.h, 0);
    trick.position.y = inner.position.y = 0;
    trick.rotation.set(k.ls, 0, k.p, 'XYZ');
    bodyLie(body, 0);
    R.yaw = body.rotation.y = Math.PI / 2;
    coloca(S.b, q);
    riderRoot.updateMatrixWorld(true);
    if (HUMAN) pose(q, HUMAN, t);
    placeGear(dt);
    if (HUMAN) {
      BICIROPA.pon(HUMAN, true, 0.12 + Math.abs(k.v) / 30 + (k.air > 0.1 ? 0.15 : 0), -k.ls);
      SKFIG.zapatillas(HUMAN, true, 0x2a2d31);
      poseHuman(HUMAN, J);
      SKFIG.mira(HUMAN, -k.st * 0.8, -0.28 - 0.2 * k.cr + 0.2 * k.pie);   // la vista, adelante
    }
  }
  const cu = V3(), cl = V3();
  function camara(dt) {
    const k = S.k, port = camera.aspect < 1, fov = port ? 76 : 64, d = (port ? 4.3 : 3.5) + 0.1 * Math.abs(k.v);
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    S.az += IN.R.x * 2 * dt;
    if (Math.abs(IN.R.x) < 0.05) S.az *= Math.exp(-1.1 * dt);
    if (!WK.look) S.ch = k.h;
    S.ch += angDiff(S.ch, k.h) * amort(dt, k.air ? 1.5 : 3.4);
    S.cy = !WK.look ? k.y : lerp(S.cy, k.y, amort(dt, 7));
    const a = S.ch + S.az, gy = (x, z) => groundH(x, z);
    cu.set(k.x - Math.cos(a) * d, 0, k.z - Math.sin(a) * d);
    cu.y = Math.max(S.cy + 1.55, gy(cu.x, cu.z) + 1.15, gy((cu.x + k.x) / 2, (cu.z + k.z) / 2) + 1.05);
    const ax = k.x + Math.cos(a) * 2.2, az = k.z + Math.sin(a) * 2.2;
    cl.set(ax, lerp(S.cy, clamp(gy(ax, az), S.cy - 2, S.cy + 1), 0.6) + 0.75, az);
    if (!WK.look) {
      CAM.pos.copy(cu);
      WK.look = cl.clone();
    }
    CAM.pos.lerp(cu, amort(dt, 9));
    WK.look.lerp(cl, amort(dt, 10));
    camera.position.copy(CAM.pos);
    camera.lookAt(WK.look);
  }
  function marcador() {
    kmh(Math.abs(S.k.v));
    puntos();
    marca('EN LA BICI', ' ');
  }
  // ---- la bici de la playa: quien se sube aparece en lo alto de la senda; al llegar abajo, vuelve a su lado
  const PU = { x: 449.5, z: 147, h: -2.1, b: null };
  function arriba() {
    pon();
    const q = MONTE.punto(SAL + 5);
    landAt(q[0] + MONTE.X, q[1] + MONTE.Z);
    coge(SAL + 5);
  }
  function vuelve() {
    deja();
    landAt(PU.x + 1.6, PU.z + 1);
  }
  function puerta() {
    if (S.n % 10) return;
    const d = Math.hypot(PU.x - camera.position.x, PU.z - camera.position.z);
    if (!PU.b && GAME.running && GAME.t > 1 && d < 70) {
      PU.b = BICIMOD.haz();
      PU.b.g.position.set(PU.x, groundH(PU.x, PU.z) + 0.01, PU.z);
      PU.b.g.rotation.set(0, -PU.h, 0);
      PU.b.g.rotateX(-0.16);
      PU.b.pon({ giro: -0.35, ped: 0.6 });
      scene.add(PU.b.g);
    }
    if (PU.b) PU.b.g.visible = d < 90;
  }
  function tick() {
    puerta();
    if (S.on && (WK.ph !== 'bici' || R.state !== 'walk' || !GAME.running)) deja();
    if (S.on && !S.k.cae && MONTE.donde(S.k.x - MONTE.X, S.k.z - MONTE.Z) > MONTE.LARGO - 5) return vuelve();
    if (++S.n % 10) return;
    const c = !S.on && GAME.running && R.state === 'walk' && WK.ph === 'free' && !!cerca();
    if (c !== S.ce) bot.style.display = (S.ce = c) ? 'block' : 'none';
    for (const f of FILA) f.b.g.visible = Math.hypot(f.x - camera.position.x, f.z - camera.position.z) < 90;
  }
  bot.addEventListener('click', () => coge());
  return { S, PU, pon, arriba, coge, sal, paso, ponte, camara, marcador, tick, nueva, paso1, pose, foto, coloca };
})();
window.__BIC = BICI;
ACT.bici = {   // su ficha (actividades.js)
  paso: BICI.paso, pon: BICI.ponte, camara: BICI.camara, marcador: BICI.marcador, mando: 'GIRAR', bajar: 'BAJAR', accion: '', musica: 'pie', sinMaterial: true,
  pedales: true,   // lleva los mandos de conducir: volante, acelerar, frenar e impulso (mandos.js)
};
