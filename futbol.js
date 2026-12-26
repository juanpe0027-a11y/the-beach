'use strict';
// =====================================================================================
//  EL PARTIDO DE FÚTBOL: once contra once en el campo de futbol-campo.js. Aquí está cómo se juega: el balón, los pases, los tiros, las porteras,
//  lo que piensa cada bot y las reglas (saques, córner, goles y tiempo). No hay faltas ni fuera de juego.
//  Los botones y la cámara están en futbol-mando.js; lo que va por la sala, en futbol-sala.js.
//
//  u va de portería a portería y v de banda a banda. El equipo 0 (blancas) ataca hacia +u; el 1 (rojiazules), hacia -u.
//  p.c dice quién lleva a esa jugadora: '' un bot, 'yo' este jugador, u otro texto, alguien de la sala.
//  El balón lo calcula uno solo, el último que lo ha tocado (M.de), y M.n sube con cada toque: gana quien tenga el número más alto.
//  A los bots los mueve quien manda (E.manda); los demás los ven por la sala.
// =====================================================================================
const PARTIDO = (() => {
  const { L, W, GW, GH, FONDO, RB } = CAMPO, DURA = 240;   // cada parte, en segundos: son dos, y en la segunda se cambia de campo
  // el dibujo, 4-3-3: [qué hace, dónde a lo largo, dónde a lo ancho, nombre] (de -1, tu portería, a 1, la contraria)
  const DIB = [['por', -0.96, 0, 'Portera'], ['def', -0.6, -0.64, 'Lateral'], ['def', -0.68, -0.22, 'Central'], ['def', -0.68, 0.22, 'Central'], ['def',
    -0.6, 0.64, 'Lateral'],
    ['med', -0.26, -0.36, 'Media'], ['med', -0.38, 0, 'Pivote'], ['med', -0.26, 0.36, 'Media'], ['del', 0.14, -0.64, 'Extremo'], ['del', 0.24, 0,
      'Delantera'], ['del', 0.14, 0.64, 'Extremo']];
  const DOR = [[1, 2, 4, 5, 3, 15, 6, 8, 7, 9, 11], [1, 2, 4, 5, 3, 8, 6, 10, 7, 9, 11]], PEI = ['coleta', 'trenza', 'media', 'coleta', 'coleta', 'trenza'];
  const J_ = [];
  for (let eq = 0; eq < 2; eq++) DIB.forEach(([rol, hu, hv, nom], k) => {
    const i = J_.length, cap = eq === 0 && DOR[eq][k] === 15, s = eq ? -1 : 1;
    J_.push({ i, eq, s, rol, hu, hv, dor: DOR[eq][k], nom: cap ? 'Capitana' : nom, cap, por: rol === 'por', c: '', u: s * hu * L, v: s * hv * W,
      h: eq ? Math.PI : 0, sp: 0, gait: i, act: 0, at: 0, ad: 1,
      cd: 0, stun: 0, pien: Math.random(), ener: 1, pide: 0, piel: (i * 5 + eq) % 6, pelo: cap ? 0 : (i * 7 + 2) % 6,
        pei: cap ? 'coleta' : PEI[(i * 5 + eq) % 6], bota: (i * 3 + eq * 4) % 10, alt: cap ? 0.97 : 0.95 + ((i * 37) % 10) / 125 });
  });
  const B = { u: 0, v: 0, y: RB, vu: 0, vv: 0, vy: 0, w: 0, who: -1, ult: -1, esp: -1 };
  // fases: juego, y las que paran el balón. quien: la que saca; eq: su equipo
  const FASES = ['juego', 'saque', 'banda', 'corner', 'puerta', 'gol', 'fuera', 'fin', 'descanso'];
  const M = { n: 0, de: '', fase: 'saque', ft: 0, eq: 0, quien: 9, g: [0, 0], reloj: DURA, pu: 0, pv: 0, sig: '', gola: -1, parte: 1, nivel: 1 };
  // la dificultad, solo para los bots que juegan contra personas: lo que corren, lo que roban, lo que fallan, lo que tardan en decidir y en tirarse
  const NIVEL = [[0.84, 0.45, 1.5, 1.7, 2.1, 0.78], [1, 1, 1, 1, 1, 1], [1.13, 1.6, 0.6, 0.65, 0.6, 1.14]], humanos = [0, 0];
  const niv = (p, k) => (p.c || !humanos[1 - p.eq] ? 1 : NIVEL[M.nivel][k]);
  const E = { manda: true, toma: () => {}, suena: () => {} };   // lo rellenan futbol-sala.js y futbol-mando.js
  const mia = p => p.c === 'yo' || (p.c === '' && E.manda);   // la muevo yo: es la mía o es un bot y mando
  const soy = () => M.de === '' || M.de === 'yo';
  const di = (p, u, v) => Math.hypot(p.u - u, p.v - v), PAR = new Set(['saque', 'banda', 'corner', 'puerta']), GOLA = s => s * L;
  const hace = (p, a, d) => {
    p.act = a;
    p.at = 0;
    if (d) p.ad = d;
  };
  const DUR = [0, 0.5, 0.42, 0.55, 0.95, 9, 0.6, 0.6, 9];   // 1 tiro, 2 pase, 3 entrada, 4 parada, 5 celebra, 6 cabeza, 7 saque con las manos, 8 balón en las manos

  // =====================================================================================
  //  EL BALÓN
  // =====================================================================================
  function vuela(dt) {
    const pasos = Math.max(1, Math.ceil((Math.hypot(B.vu, B.vv, B.vy) * dt) / 0.12)), h = dt / pasos;
    for (let k = 0; k < pasos; k++) {
      const u0 = B.u, suelo = B.y <= RB + 0.004 && Math.abs(B.vy) < 0.5, vh = Math.hypot(B.vu, B.vv);
      if (suelo) {
        B.y = RB;
        B.vy = 0;
        const f = vh > 0.05 ? Math.max(0, vh - (1.7 + 0.16 * vh) * h) / vh : 0;   // rueda y se va parando
        B.vu *= f;
        B.vv *= f;
        B.w *= 0.9;
      } else {
        const f = 1 - 0.011 * Math.hypot(vh, B.vy) * h;
        B.vu *= f;
        B.vv *= f;
        B.vy = (B.vy - 9.8 * h) * f;
        const a = B.w * h, vu = B.vu;   // el efecto lo va curvando
        B.vu -= B.vv * a;
        B.vv += vu * a;
      }
      B.u += B.vu * h;
      B.v += B.vv * h;
      B.y += B.vy * h;
      if (B.y < RB) {
        B.y = RB;
        if (B.vy < -1.2) E.suena('bote', Math.min(1, -B.vy / 9));
        B.vy = B.vy < -0.9 ? -B.vy * 0.58 : 0;
        B.vu *= 0.86;
        B.vv *= 0.86;
      }
      palos(u0);
    }
  }
  function palos(u0) {
    const s = Math.sign(B.u), r = RB + 0.06, au = Math.abs(B.u);
    if (au < L - 1 || au > L + FONDO + 1) return;
    const rebota = (nu, nv, ny, d) => {
      const q = B.vu * nu + B.vv * nv + B.vy * ny;
      if (q > 0) return;
      B.u += nu * (r - d);
      B.v += nv * (r - d);
      B.y += ny * (r - d);
      B.vu -= 1.62 * q * nu;
      B.vv -= 1.62 * q * nv;
      B.vy -= 1.62 * q * ny;
      if (q < -3) E.suena('palo', Math.min(1, -q / 18));
    };
    for (const t of [1, -1]) {
      const a = B.u - s * L, b = B.v - t * GW, d = Math.hypot(a, b);
      if (d < r && d > 0.001 && B.y < GH + 0.06) rebota(a / d, b / d, 0, d);
    }
    if (Math.abs(B.v) < GW) {
      const a = B.u - s * L, b = B.y - GH, d = Math.hypot(a, b);
      if (d < r && d > 0.001) rebota(a / d, 0, b / d, d);
    }
    // dentro de la portería, la red lo para; por fuera, también
    const den = au > L + 0.1 && Math.abs(B.v) < GW + 0.05 && B.y < GH;
    if (den && B.red) {
      const tope = L + FONDO - (B.y / GH) * 1.25;
      if (au > tope) {
        B.u = s * tope;
        B.vu *= -0.12;
        B.vv *= 0.4;
      }
      if (Math.abs(B.v) > GW - 0.12) {
        B.v = Math.sign(B.v) * (GW - 0.12);
        B.vv *= -0.15;
      }
      if (B.y > GH - 0.15) B.vy = Math.min(B.vy, 0);
    }
    if (Math.abs(u0) <= L && au > L) B.red = Math.abs(B.v) < GW && B.y < GH;
    if (au < L) B.red = false;
  }
  // dónde estará dentro de t segundos, a ojo
  function luego(t, o) {
    const vh = Math.hypot(B.vu, B.vv), a = B.y > 0.5 ? 0.6 : 1.7 + 0.12 * vh, tt = Math.min(t, vh / a || 0), k = vh > 0.1 ? tt - (0.5 * a * tt * tt) / vh : 0;
    o.u = B.u + B.vu * k;
    o.v = B.v + B.vv * k;
    o.y = Math.max(RB, B.y + B.vy * t - 4.9 * t * t);
    return o;
  }
  function llega(p, vel, o) {   // el primer momento en que esa jugadora alcanza el balón
    for (let t = 0; t < 3.6; t += 0.15) {
      luego(t, o);
      if (o.y < 1.5 && Math.max(0, di(p, o.u, o.v) - 0.5) / vel <= t) return t;
    }
    luego(3.6, o);
    return 3.6 + di(p, o.u, o.v) / vel;
  }

  // ---- golpearlo
  function golpea(p, vu, vv, vy, w = 0) {
    E.toma();
    const manos = M.fase === 'banda' && M.quien === p.i;
    if (PAR.has(M.fase)) {
      M.fase = 'juego';
      M.ft = 0;
    }
    if (B.who === p.i) {   // sale de donde está el pie, no de dentro del cuerpo
      B.u = p.u + Math.cos(p.h) * 0.55;
      B.v = p.v + Math.sin(p.h) * 0.55;
    }
    if (manos) B.y = 2.1;
    B.who = -1;
    B.esp = -1;
    B.ult = p.i;
    Object.assign(B, { vu, vv, vy, w });
    p.cd = 0.45;
    if (p.act === 8) p.act = 0;
    E.suena('golpe', Math.min(1, Math.hypot(vu, vv, vy) / 26));
  }
  const alcance = (d, alto) => {   // velocidad para que llegue a d metros
    if (!alto) return { h: clamp(7 + d * 0.62, 9, 24), y: 0 };
    const t = 0.62 + d * 0.031;
    return { h: (d / t) * 1.07, y: 4.9 * t };
  };
  // a quién se la da: la mejor colocada hacia donde apunta (dir), o la mejor de todas si no apunta
  function receptora(p, dir, alto) {
    let b = null, bn = -1e9;
    for (const q of J_) {
      if (q.eq !== p.eq || q === p) continue;
      const du = q.u - p.u, dv = q.v - p.v, d = Math.hypot(du, dv);
      if (d < 3 || d > (alto ? 60 : 38)) continue;
      const an = Math.abs(angDiff(dir ?? p.h, Math.atan2(dv, du)));
      if (dir != null && an > 1.15) continue;
      let n = q.por ? -9 : 0;
      n -= dir != null ? an * 15 : Math.max(0, an - 1.4) * 2;
      n -= Math.abs(d - (alto ? 30 : 13)) * (dir != null ? 0.14 : 0.1);
      n += p.s * du * (dir != null ? 0.03 : 0.26) + (q.pide > 0 ? 9 : 0);
      for (const r of J_) {   // contrarias en el camino o encima de ella
        if (r.eq === p.eq) continue;
        const k = clamp(((r.u - p.u) * du + (r.v - p.v) * dv) / (d * d), 0, 1), e = di(r, p.u + du * k, p.v + dv * k);
        if (!alto && k > 0.06 && e < 1.9) n -= (1.9 - e) * 5;
        if (di(r, q.u, q.v) < 3) n -= 2.5;
      }
      if (n > bn) {
        bn = n;
        b = q;
      }
    }
    return b && { q: b, n: bn };
  }
  function pase(p, dir, alto) {
    const r = receptora(p, dir, alto), q = r && r.q, manos = M.fase === 'banda' && M.quien === p.i, err = p.c ? 0 : 1.2 * niv(p, 2);
    let tu, tv;
    if (q) {
      const d = di(p, q.u, q.v), t = alto ? 0.62 + d * 0.031 : d / (7.5 + d * 0.36);   // al hueco, donde estará
      tu = q.u + Math.cos(q.h) * q.sp * t * 0.75 + (Math.random() - 0.5) * err * (1 + d / 14);
      tv = q.v + Math.sin(q.h) * q.sp * t * 0.75 + (Math.random() - 0.5) * err * (1 + d / 14);
    } else {
      const a = dir ?? p.h, d = alto ? 28 : 13;
      tu = p.u + Math.cos(a) * d;
      tv = p.v + Math.sin(a) * d;
    }
    tu = clamp(tu, -L + 1, L - 1);
    tv = clamp(tv, -W + 1, W - 1);
    const a = Math.atan2(tv - p.v, tu - p.u), k = alcance(di(p, tu, tv), alto);
    p.h = a;
    if (manos) {   // con las manos llega menos
      k.h = Math.min(k.h, 11);
      k.y = 2.6;
    }
    golpea(p, Math.cos(a) * k.h, Math.sin(a) * k.h, k.y);
    B.esp = q ? q.i : -1;
    hace(p, manos ? 7 : 2);
  }
  // el tiro: c, de 0 a 1, es la fuerza (con toda, sube); lado, de -1 a 1, hacia qué palo
  function tiro(p, c, lado, cabeza) {
    const ug = GOLA(p.s), d = Math.max(3, di(p, ug, 0)), por = J_[p.eq ? 0 : 11];
    let l = lado;
    if (l == null) l = Math.sign(-por.v || Math.random() - 0.5) * (0.66 + Math.random() * 0.2);   // al palo que deja la portera
    const mal = (p.c ? 0.16 + 0.35 * Math.max(0, c - 0.8) : 1.05 * niv(p, 2)) * (0.55 + d / 26) * (p.sp > 5.5 ? 1.35 : 1);
    const tv = l * (GW - 0.42) + (Math.random() - 0.5) * 2 * mal * 1.5, vel = lerp(cabeza ? 10 : 14, cabeza ? 17 : 30, c);
    const alto = c > 0.92 ? 2.1 + (c - 0.92) * 11 * Math.random() : lerp(0.25, 2.05, c * c) + (Math.random() - 0.5) * mal * 1.3;
    const a = Math.atan2(tv - p.v, ug - p.u), t = Math.hypot(tv - p.v, ug - p.u) / (vel * 0.94), y0 = cabeza ? B.y : RB;
    p.h = a;
    const ef = clamp(-lado * 0.1 || 0, -0.1, 0.1) * (c > 0.35 ? 1 : 0);   // un poco de rosca hacia dentro
    golpea(p, Math.cos(a - (ef * t) / 2) * vel, Math.sin(a - (ef * t) / 2) * vel, Math.max(0, (alto - y0) / t + 4.9 * t), ef);
    B.tiro = p.i;
    hace(p, cabeza ? 6 : 1);
  }

  // =====================================================================================
  //  LAS REGLAS
  // =====================================================================================
  function para(fase, eq, u, v) {
    M.fase = fase;
    M.ft = 0;
    M.eq = eq;
    M.lista = false;
    Object.assign(B, { u, v, y: RB, vu: 0, vv: 0, vy: 0, w: 0, who: -1, esp: -1, red: false, mano: false });
    const O = J_.filter(p => p.eq === eq), k = eq * 11;
    if (fase === 'saque') M.quien = k + 9;
    else if (fase === 'puerta') M.quien = k;
    else {
      let b = null, bd = 1e9;
      for (const p of O) {
        const d = di(p, u, v) - (p.c ? 14 : 0) + (p.por ? 60 : 0) + (p.rol === 'def' && fase === 'corner' ? 12 : 0);
        if (d < bd) {
          bd = d;
          b = p;
        }
      }
      M.quien = b.i;
    }
    // si en el saque de centro juega alguien de delante, saca él
    if (fase === 'saque') {
      const q = O.find(p => p.c && p.rol !== 'por' && p.rol !== 'def');
      if (q) M.quien = q.i;
    }
    E.suena('pito', fase === 'saque' ? 1 : 0);
  }
  function ponParte(n) {   // en la segunda, cada equipo ataca hacia el otro lado
    M.parte = n;
    for (const p of J_) p.s = (p.eq ? -1 : 1) * (n === 2 ? -1 : 1);
  }
  function aSuSitio() {   // las que muevo yo, colocadas para sacar de centro
    for (const p of J_) if (mia(p)) Object.assign(p, { u: p.s * Math.min(-1.5, p.hu * L), v: p.s * p.hv * W, h: p.s > 0 ? 0 : Math.PI, sp: 0, act: 0 });
  }
  function segunda() {
    ponParte(2);
    M.reloj = DURA;
    aSuSitio();
    para('saque', 1 - M.primero, 0, 0);
  }
  function nuevo() {
    M.g = [0, 0];
    M.reloj = DURA;
    ponParte(1);
    M.primero = Math.random() < 0.5 ? 0 : 1;
    para('saque', M.primero, 0, 0);
  }
  function fuera() {
    if (M.fase !== 'juego') return;
    const au = Math.abs(B.u), s = Math.sign(B.u), eqD = s === J_[11].s ? 0 : 1;   // eqD: quien defiende esa portería
    if (au > L + RB) {
      if (Math.abs(B.v) < GW && B.y < GH && B.red) {
        const a = 1 - eqD;
        M.g[a]++;
        M.n += 3;   // el gol vale aunque otro haya tocado el balón a la vez
        M.fase = 'gol';
        M.ft = 0;
        M.eq = eqD;
        M.gola = B.ult;
        E.suena('gol', 1);
        return;
      }
      const t = Math.sign(B.v) || 1, atac = B.ult < 0 || J_[B.ult].eq !== eqD;
      Object.assign(M, { fase: 'fuera', ft: 0, eq: atac ? eqD : 1 - eqD, sig: atac ? 'puerta' : 'corner', pu: atac ? s * (L - 5.5) : s * (L - 0.4),
        pv: atac ? t * 5 : t * (W - 0.4) });
    } else if (Math.abs(B.v) > W + RB) {
      Object.assign(M, { fase: 'fuera', ft: 0, eq: B.ult < 0 ? 0 : 1 - J_[B.ult].eq, sig: 'banda', pu: clamp(B.u, -L + 1, L - 1), pv: Math.sign(B.v) * W });
    }
    if (M.fase === 'fuera') E.suena('pito', 0);
  }
  function reglas(dt) {
    M.ft += dt;
    if (M.fase === 'juego') {
      if (!soy()) return;
      M.reloj -= dt;
      fuera();
      if (M.reloj <= 0 && M.fase === 'juego') {
        M.reloj = 0;
        M.fase = M.parte === 1 ? 'descanso' : 'fin';
        M.ft = 0;
        B.who = -1;
        E.suena('final', 1);
      }
      return;
    }
    if (PAR.has(M.fase)) {
      const p = J_[M.quien];
      if (mia(p) && !soy()) E.toma();   // saca la mía: el balón pasa a ser cosa mía
      M.lista = di(p, B.u, B.v) < 1.1 && M.ft > (M.fase === 'saque' ? 2.6 : 1);
      if (!mia(p) || !M.lista) {
        if (M.ft > 7 && mia(p) && di(p, B.u, B.v) > 1.1) [p.u, p.v] = [B.u, B.v];   // que no se quede nadie esperando
        return;
      }
      if (p.c ? M.ft > 9 : M.ft > (M.fase === 'saque' ? 2.8 : 1.5)) saca(p);
      return;
    }
    if (!soy()) return;
    if (M.fase === 'fuera' && M.ft > 1) para(M.sig, M.eq, M.pu, M.pv);
    else if (M.fase === 'gol' && M.ft > 5) para('saque', M.eq, 0, 0);
    else if (M.fase === 'descanso' && M.ft > 5) segunda();
    else if (M.fase === 'fin' && M.ft > 8) {
      nuevo();
      aSuSitio();
    }
  }
  function saca(p) {
    if (M.fase === 'corner') {   // al área, a la que llega de cara
      const a = Math.atan2((Math.random() - 0.5) * 9 - p.v, p.s * (L - 8) - p.u), k = alcance(Math.abs(p.v) + 1, true);
      p.h = a;
      golpea(p, Math.cos(a) * k.h, Math.sin(a) * k.h, k.y);
      hace(p, 1);
    } else if (M.fase === 'puerta') pase(p, Math.random() < 0.5 ? null : p.s > 0 ? 0 : Math.PI, Math.random() < 0.6);
    else pase(p, null, false);
  }

  // =====================================================================================
  //  LO QUE HACE CADA UNA
  // =====================================================================================
  const T1 = {}, T2 = {}, orden = [null, null];
  let cad = 0;
  const equipoCon = () => (B.who >= 0 ? J_[B.who].eq : B.ult >= 0 && B.esp >= 0 ? J_[B.ult].eq : -1);
  // de vez en cuando se mira quién va a por el balón en cada equipo: la que antes llega, y la segunda cubre
  function reparte() {
    for (const eq of [0, 1]) {
      const O = J_.filter(p => p.eq === eq && !p.por && p.stun <= 0);
      for (const p of O) p.ll = B.who >= 0 ? di(p, B.u, B.v) / 5.5 : p.i === B.esp ? llega(p, 6.4, T1) - 0.8 : llega(p, 5.6, T1);
      const yo = O.filter(p => p.c), bots = O.filter(p => !p.c).sort((a, b) => a.ll - b.ll);
      orden[eq] = [bots[0], bots[1]];
      // si una persona está encima, o el pase es para ella, el bot no se lo quita
      if (yo.some(p => p.ll < (bots[0] ? bots[0].ll : 9) + (p.i === B.esp ? 1.2 : 0.25)) && B.who < 0) orden[eq] = [null, bots[0]];
    }
  }
  // moverse hacia un sitio, con la inercia de quien corre
  function ve(p, tu, tv, max, dt, mira) {
    const du = tu - p.u, dv = tv - p.v, d = Math.hypot(du, dv);
    let q = d < 0.25 ? 0 : Math.min(max * niv(p, 0), d * 1.6);
    if (p.stun > 0) q = 0;
    p.sp += clamp(q - p.sp, -11 * dt, 7.5 * dt);
    const quiere = d > 0.6 && p.sp > 0.4 ? Math.atan2(dv, du) : (mira ?? Math.atan2(B.v - p.v, B.u - p.u));
    p.h += clamp(angDiff(p.h, quiere), -(p.sp > 4 ? 5.5 : 8) * dt, (p.sp > 4 ? 5.5 : 8) * dt);
    if (d > 0.05) {
      const k = Math.min(p.sp * dt, d), a = p.sp > 0.6 ? p.h : Math.atan2(dv, du);
      p.u += Math.cos(a) * k;
      p.v += Math.sin(a) * k;
    }
  }
  function sitio(p, o) {   // su sitio en el dibujo, que se mueve entero con el balón
    const s = p.s, ab = s * B.u, con = equipoCon();
    let a = p.hu * L * 0.7 + ab * 0.52 + (con === p.eq ? 10 : con < 0 ? 1 : -6),
      b = s * p.hv * W * (con === p.eq ? 0.98 : 0.72) + B.v * (con === p.eq ? 0.12 : 0.34);
    a += Math.sin(M.reloj * 0.35 + p.i * 2.1) * 2.2;
    b += Math.cos(M.reloj * 0.3 + p.i * 1.3) * 1.8;
    if (con === p.eq && p.rol === 'del') a = Math.max(a, Math.min(ab + 12, L - 8));   // las de arriba tiran desmarques
    if (con !== p.eq && con >= 0 && p.rol !== 'del') {   // marcar: entre la contraria más cercana y tu portería
      let q = null, qd = 10;
      for (const r of J_) {
        if (r.eq === p.eq || r.por || r.i === B.who) continue;
        const d = Math.hypot(s * r.u - a, r.v - b);
        if (d < qd) {
          qd = d;
          q = r;
        }
      }
      if (q) {
        a = lerp(a, s * q.u - 1.6, 0.6);
        b = lerp(b, q.v * 0.94, 0.6);
      }
    }
    o.u = s * clamp(a, -L + 5, L - 5);
    o.v = clamp(b, -W + 1.5, W - 1.5);
    return o;
  }
  function conBalon(p, dt) {   // la bot que lo lleva: tira, pasa o regata
    p.pien -= dt;
    const gu = GOLA(p.s), dg = di(p, gu, 0);
    let cerca = 99, cu = 0, cv = 0;
    for (const r of J_) {
      if (r.eq === p.eq) continue;
      const d = di(r, p.u, p.v);
      cerca = Math.min(cerca, d);
      if (d < 6) {
        const k = (6 - d) / 6 / Math.max(d, 0.5);
        cu += (p.u - r.u) * k;
        cv += (p.v - r.v) * k;
      }
    }
    if (p.pien <= 0) {
      p.pien = (0.36 + Math.random() * 0.3) * niv(p, 3);
      p.lleva = (p.lleva || 0) + 1;
      const ang = Math.abs(p.v) / Math.max(4, Math.abs(gu - p.u));
      if (dg < 27 && ang < 1.4 && Math.random() < (dg < 12 ? 0.7 : dg < 18 ? 0.3 : 0.08)) {
        tiro(p, clamp(0.35 + dg / 45 + Math.random() * 0.25, 0.3, 0.9), null);
        return;
      }
      const pide = J_.some(q => q.eq === p.eq && q.pide > 0), agobio = cerca < 1.7;
      if (pide || agobio || p.lleva > 8 || Math.random() < 0.12) {
        const r = receptora(p, null, false);
        if (r && (r.n > -2.5 || (agobio && r.n > -6))) {
          pase(p, null, false);
          return;
        }
        const l = agobio && receptora(p, null, true);
        if (l && l.n > -6 && Math.random() < 0.5) {
          pase(p, null, true);
          return;
        }
      }
    }
    let du = p.s * 1.0, dv = -p.v / 40;
    if (dg < 30) {
      du = (gu - p.u) / dg;
      dv = -p.v / dg;
    }
    du += cu * 0.55;
    dv += cv * 0.9 + (Math.abs(p.v) > W - 4 ? -Math.sign(p.v) * 0.8 : 0);
    ve(p, clamp(p.u + du * 6, -L + 1, L - 2), clamp(p.v + dv * 6, -W + 1, W - 1), 5.4, dt);
  }
  function roba(p, prob) {   // meter el pie: sale con el balón o no lo toca
    const q = J_[B.who];
    p.cd = 0.75;
    hace(p, 3);
    E.suena('roce', 0.5);
    if (Math.random() > prob) {
      p.stun = 0.35;
      return false;
    }
    E.toma();
    q.cd = 0.8;
    if (mia(q)) q.stun = 0.55;
    coge(p);
    return true;
  }
  function coge(p, manos) {
    E.toma();
    B.who = p.i;
    B.ult = p.i;
    B.esp = -1;
    B.tiro = -1;
    B.mano = !!manos;
    Object.assign(B, { vu: 0, vv: 0, vy: 0, w: 0 });
    p.lleva = 0;
    p.pien = 0.25 + Math.random() * 0.35;
    p.tm = 0;
    if (manos) hace(p, 8);
  }
  // controlar el balón que pasa al lado
  function controla(p) {
    if (B.who >= 0 || p.cd > 0 || p.stun > 0 || M.fase !== 'juego') return;
    const d = di(p, B.u, B.v), area = p.por && Math.abs(B.u - GOLA(-p.s)) < 16.5 && Math.abs(B.v) < 20;
    const vr = Math.hypot(B.vu - Math.cos(p.h) * p.sp, B.vv - Math.sin(p.h) * p.sp, B.vy);
    if (area) {
      const r = p.act === 4 ? 1.55 : 0.95, alto = p.act === 4 ? 2.35 : 2.2;
      if (d > r || B.y > alto) return;
      if (vr < 15 + (p.c ? 4 : 0)) coge(p, true);
      else {   // muy fuerte: la despeja hacia un lado
        E.toma();
        const l = Math.sign(B.v) || 1;
        Object.assign(B, { vu: p.s * (Math.random() < 0.35 ? -4 : 5) * (0.6 + Math.random()), vv: l * (5 + Math.random() * 5), vy: 2 + Math.random() * 2,
          w: 0, ult: p.i, tiro: -1 });
        p.cd = 0.5;
        E.suena('golpe', 0.6);
      }
      return;
    }
    const mio = p.i === B.esp || p.c;
    if (d > (mio ? 1.05 : vr > 11 ? 0.55 : 0.85) || B.y > 1.35) return;
    if (vr > (mio ? 19 : 14)) {   // le rebota
      E.toma();
      B.vu *= -0.25;
      B.vv *= 0.4;
      B.ult = p.i;
      p.cd = 0.3;
      return;
    }
    coge(p);
  }
  function portera(p, dt) {
    const gu = GOLA(-p.s), s = p.s;
    if (B.who === p.i) {   // la tiene en las manos: espera a que se coloquen y saca
      p.tm = (p.tm || 0) + dt;
      ve(p, p.u, p.v, 0, dt, s > 0 ? 0 : Math.PI);
      if (p.tm > 1.5) pase(p, Math.random() < 0.5 ? null : s > 0 ? 0 : Math.PI, Math.random() < 0.6);
      return;
    }
    const vel = B.vu * -s, dist = Math.abs(B.u - p.u);
    if (B.who < 0 && vel > 7 && M.fase === 'juego') {   // va hacia la portería: a dónde llega
      const t = dist / vel, q = luego(t, T2);
      if (t < 1.3 && Math.abs(q.v) < GW + 1.2 && q.y < GH + 0.7) {
        p.re = (p.re || 0) + dt;
        const dv = q.v - p.v;
        if (p.re === dt) p.tarde = (0.16 + Math.random() * clamp((vel - 8) / 32, 0.03, 0.26)) * niv(p, 4);   // a los tiros fuertes llega tarde más veces
        if (p.re > p.tarde && t < 0.62 && Math.abs(dv) > 0.75 && p.act !== 4) {   // se tira
          const lado = Math.sign(-Math.cos(p.h) * dv) || 1;
          hace(p, 4, lado);
          p.vd = clamp(dv / Math.max(0.3, t), -5.4, 5.4) * (0.72 + Math.random() * 0.3) * niv(p, 5);
        }
        if (p.act !== 4 && p.re > p.tarde) p.v += clamp(dv, -3.4 * dt, 3.4 * dt);
        p.sp = Math.min(p.sp, 1);
        p.h += angDiff(p.h, Math.atan2(B.v - p.v, B.u - p.u)) * Math.min(1, dt * 10);
        return;
      }
    } else p.re = 0;
    // balón suelto cerca: sale a por él
    const suelto = B.who < 0 && Math.abs(B.u - gu) < 14 && Math.abs(B.v) < 15 && Math.hypot(B.vu, B.vv) < 9;
    if (suelto && !J_.some(q => q.eq === p.eq && q !== p && di(q, B.u, B.v) < di(p, B.u, B.v) - 1.5)) {
      ve(p, B.u, B.v, 5.4, dt);
      return;
    }
    // entre el balón y el centro de la portería, más adelantada cuanto más lejos esté
    const a = Math.atan2(B.v, B.u - gu), d = Math.hypot(B.v, B.u - gu), r = clamp(d * 0.16, 1, d > 40 ? 9 : 4.6);
    ve(p, gu + Math.cos(a) * r, clamp(Math.sin(a) * r, -GW + 0.4, GW - 0.4), 4.6, dt, Math.atan2(B.v - p.v, B.u - p.u));
  }
  function bot(p, dt) {
    if (p.act === 4) return;
    if (p.por && M.fase !== 'puerta') {
      portera(p, dt);
      return;
    }
    if (M.fase === 'gol') {   // celebrarlo, o volver andando al sitio
      const g = J_[M.gola < 0 ? 0 : M.gola], a = 1 - M.eq;
      if (p.eq === a && M.ft < 4) {
        const au = p.s * (L - 7), av = Math.sign(g.v || 1) * (W - 6);
        ve(p, au + Math.cos(p.i * 2.4) * 1.6, av + Math.sin(p.i * 2.4) * 1.6, 5, dt);
        if (p.act !== 5) hace(p, 5);
      } else ve(p, p.s * p.hu * L, p.s * p.hv * W, 2.6, dt);
      return;
    }
    if (p.act === 5) p.act = 0;
    if (M.fase === 'fin' || M.fase === 'descanso') {
      ve(p, p.s * -3 - Math.floor((p.i % 11) / 6) * p.s * 1.2, ((p.i % 11) - 5) * 1.5, 2.2, dt);
      return;
    }
    if (PAR.has(M.fase)) {
      if (p.i === M.quien) {
        const c = Math.atan2(-B.v, p.s * 12 - B.u), a = M.fase === 'saque' ? (p.s > 0 ? 0 : Math.PI) : M.fase === 'puerta' ? (p.s > 0 ? 0 : Math.PI) : c;
        ve(p, B.u - Math.cos(a) * 0.55, B.v - Math.sin(a) * 0.55, 6, dt, a);
        return;
      }
      sitio(p, T1);
      if (M.fase === 'saque') {   // cada una en su campo, y las contrarias fuera del círculo
        T1.u = p.s * Math.min(-1.2, p.hu * L * 0.9 - (p.rol === 'del' ? 5 : 0));
        T1.v = p.s * p.hv * W;
        if (p.eq !== M.eq && Math.hypot(T1.u, T1.v) < 10) T1.u = -p.s * 10;
        if (p.eq === M.eq && p.rol === 'del' && p.hv === 0 && p.i !== M.quien) [T1.u, T1.v] = [-p.s * 3, 5];
      } else if (M.fase === 'corner' && p.rol !== 'def') {   // al área
        const at = p.eq === M.eq ? 1 : 0, s = J_[M.quien].s;
        T1.u = s * (L - 6 - (p.i % 4) * 2.6 - at * 0.8);
        T1.v = ((p.i * 7) % 11) - 5;
      }
      const d = Math.hypot(T1.u - B.u, T1.v - B.v);
      if (p.eq !== M.eq && d < 7) {
        T1.u = B.u + ((T1.u - B.u) / (d || 1)) * 7;
        T1.v = B.v + ((T1.v - B.v) / (d || 1)) * 7;
      }
      ve(p, clamp(T1.u, -L, L), clamp(T1.v, -W, W), M.fase === 'saque' ? 5.2 : 4.4, dt);
      return;
    }
    if (B.who === p.i) {
      conBalon(p, dt);
      return;
    }
    const [a, b] = orden[p.eq] || [];
    if (p === a && M.fase === 'juego') {
      if (B.who < 0) {   // suelto: a donde llegue primero
        llega(p, 5.8, T1);
        ve(p, clamp(T1.u, -L, L), clamp(T1.v, -W, W), 5.9, dt);
        remata(p);
      } else if (J_[B.who].eq !== p.eq) {   // a quitárselo, por el lado de su portería
        const q = J_[B.who], k = di(p, B.u, B.v) > 3 ? 0.35 : 0;
        ve(p, B.u + Math.cos(q.h) * q.sp * k - p.s * 0.4, B.v + Math.sin(q.h) * q.sp * k, q.sp > 5.6 ? 6.1 : 5.6, dt);
        if (!B.mano && p.cd <= 0 && p.stun <= 0 && di(p, B.u, B.v) < 1.15) roba(p, (q.c ? 0.3 : 0.36) * niv(p, 1));
      } else {
        sitio(p, T1);
        ve(p, T1.u, T1.v, 4.8, dt);
      }
      return;
    }
    sitio(p, T1);
    if (p === b && equipoCon() === 1 - p.eq) {   // la segunda cubre a la primera
      T1.u = lerp(B.u, GOLA(-p.s), 0.16);
      T1.v = lerp(B.v, 0, 0.16);
    }
    const lejos = di(p, T1.u, T1.v);
    ve(p, T1.u, T1.v, lejos > 9 ? 5.4 : lejos > 4 ? 3.9 : 2.2, dt);
    remata(p);
  }
  function remata(p) {   // le viene por alto cerca de la portería contraria: de cabeza
    if (B.who >= 0 || B.y < 1.2 || B.y > 2.35 || p.cd > 0 || di(p, B.u, B.v) > 0.9) return;
    if (di(p, GOLA(p.s), 0) < 15 && B.ult !== p.i) tiro(p, 0.3 + Math.random() * 0.4, null, true);
    else if (Math.random() < 0.5) {   // despeja
      golpea(p, p.s * (7 + Math.random() * 5), (Math.random() - 0.5) * 9, 3.5);
      hace(p, 6);
    } else p.cd = 0.25;
  }

  // =====================================================================================
  //  CADA FOTOGRAMA
  // =====================================================================================
  function paso(dt) {
    if ((cad -= dt) < 0) {
      cad = 0.16;
      humanos[0] = humanos[1] = 0;
      for (const p of J_) if (p.c) humanos[p.eq] = 1;
      reparte();
    }
    for (const p of J_) {
      p.at += dt;
      p.cd -= dt;
      p.stun -= dt;
      p.pide -= dt;
      if (p.act && p.at > DUR[p.act]) p.act = 0;
      if (p.act === 8 && B.who !== p.i) p.act = 0;
      if (!mia(p)) continue;
      if (p.act === 4 && p.at < 0.5) p.v += (p.vd || 0) * dt;
      if (p.c === '') bot(p, dt);
      controla(p);
    }
    aparta(dt);
    if (B.who >= 0) {
      const p = J_[B.who];
      if (B.mano) {
        B.u = p.u + Math.cos(p.h) * 0.36;
        B.v = p.v + Math.sin(p.h) * 0.36;
        B.y = 1.12;
      } else {   // pegado al pie, con toques: corriendo se adelanta más
        const l = 0.5 + 0.05 * p.sp + (p.sp > 1 ? 0.13 * Math.sin(p.gait * 2) : 0), k = Math.min(1, dt * 14), u = p.u + Math.cos(p.h) * l,
          v = p.v + Math.sin(p.h) * l;
        B.vu = Math.cos(p.h) * p.sp;
        B.vv = Math.sin(p.h) * p.sp;
        B.u += B.vu * dt + (u - B.u) * k;
        B.v += B.vv * dt + (v - B.v) * k;
        B.y = lerp(B.y, RB, k);
        B.vy = 0;
      }
    } else if (!PAR.has(M.fase)) vuela(dt);
    reglas(dt);
    for (const p of J_) if (p.sp > 0.05) p.gait += gaitRate(p.sp) * dt;
  }
  function aparta(dt) {   // no se atraviesan
    for (let i = 0; i < 22; i++) for (let j = i + 1; j < 22; j++) {
      const a = J_[i], b = J_[j], du = b.u - a.u, dv = b.v - a.v;
      if (Math.abs(du) > 0.75 || Math.abs(dv) > 0.75) continue;
      const d = Math.hypot(du, dv) || 0.01, r = a.eq === b.eq ? 0.75 : 0.6;
      if (d > r) continue;
      const k = Math.min(0.5, dt * 6) * (r - d);
      if (mia(a)) {
        a.u -= (du / d) * k;
        a.v -= (dv / d) * k;
      }
      if (mia(b)) {
        b.u += (du / d) * k;
        b.v += (dv / d) * k;
      }
    }
    for (const p of J_) if (mia(p)) {
      p.u = clamp(p.u, -L - 2, L + 2);
      p.v = clamp(p.v, -W - 2, W + 2);
    }
  }
  return { J: J_, B, M, E, DUR, DURA, FASES, PAR, mia, soy, di, paso, pase, tiro, receptora, roba, coge, hace, golpea, luego, llega, ve, nuevo, para, saca, segunda,
    ponParte, aSuSitio, GOLA };
})();
window.__PAR = PARTIDO;
