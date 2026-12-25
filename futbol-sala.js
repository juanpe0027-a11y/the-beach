'use strict';
// =====================================================================================
//  EL PARTIDO POR LA SALA: quién lleva a cada futbolista, quién mueve a los bots y dónde está el balón, para que todos vean el mismo partido.
//  Son tres claves nuevas:
//    fu  tu jugadora: [cuál, u, v, hacia dónde mira, velocidad, gesto, pide el balón, desde cuándo]
//    fj  el balón, el marcador, la parte y la dificultad; solo lo manda el último que lo ha tocado
//    fq  las 22, siete letras cada una; solo las manda quien manda (el identificador más bajo de los que juegan), cuatro veces por segundo
//  Quien tiene una versión anterior no conoce esas claves y te ve corriendo por el campo, con tu ropa de siempre.
// =====================================================================================
const FUTSALA = (() => {
  const { J: P, B, M, E, FASES, PAR } = PARTIDO, S = { on: false, i: 5, t0: 0, gente: [], fq: '' }, TX = { q: '', t: 0 };
  const AB = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', NA = AB.length, r1 = v => Math.round(v * 10) / 10,
    r2 = v => Math.round(v * 100) / 100;
  const vivo = Q => Q.st && Q.st.p && Q.st.fu && performance.now() - Q.seen < 3000, vuelta = h => ((h % TAU) + TAU) % TAU;
  const dos = v => {   // un número en dos letras, de cinco en cinco centímetros
    const n = clamp(Math.round(v * 20) + 1900, 0, NA * NA - 1);
    return AB[Math.floor(n / NA)] + AB[n % NA];
  }, undos = (s, i) => (AB.indexOf(s[i]) * NA + AB.indexOf(s[i + 1]) - 1900) / 20;

  E.toma = () => {   // el balón pasa a llevarlo este jugador
    if (S.on) {
      M.n++;
      M.de = 'yo';
    } else M.de = '';
  };
  const hayCerca = () => Object.values(NET.peers).some(Q => Q.st && Q.st.p && performance.now() - Q.seen < 6000 && Math.hypot(Q.st.x - SOLAR.x,
    Q.st.z - SOLAR.z) < 260);
  function net() {   // lo que se manda
    if (!S.on || GAME.paused) return null;
    const p = P[S.i], o = { fu: [p.i, r2(p.u), r2(p.v), r2(vuelta(p.h)), r1(p.sp), p.act, p.pide > 0 ? 1 : 0, S.t0] };
    if (M.de === 'yo') {
      o.fj = [M.n, FASES.indexOf(M.fase), M.eq, M.quien, M.g[0], M.g[1], Math.round(M.reloj), r2(B.u), r2(B.v), r2(B.y), r1(B.vu), r1(B.vv), r1(B.vy),
        B.who, B.ult, B.esp, r1(M.ft), r1(M.pu), r1(M.pv), Math.max(0, FASES.indexOf(M.sig)), M.gola, B.mano ? 1 : 0, M.parte, M.nivel, M.primero || 0];
    }
    if (E.manda && hayCerca()) {
      const n = performance.now();
      if (n - TX.t > 230) {
        TX.t = n;
        TX.q = P.map(q => dos(q.u) + dos(q.v) + AB[Math.floor((vuelta(q.h) / TAU) * 61.9)] + AB[clamp(Math.round(q.sp * 2.5), 0, 25)] + q.act).join('');
      }
      o.fq = TX.q;
    }
    return o;
  }
  // quién juega ahora mismo y quién manda en los bots
  function mira() {
    const G = S.gente = Object.keys(NET.peers).filter(id => vivo(NET.peers[id])).sort(), antes = {};
    for (const p of P) if (p.c && p.c !== 'yo') {
      antes[p.i] = 1;
      p.c = '';
    }
    for (const id of G) {
      const st = NET.peers[id].st, q = st.fu, p = P[q[0]];
      if (!p) continue;
      if (!S.on || p.i !== S.i) {
        if (!p.c || p.c > id) p.c = id;
        continue;
      }
      if (q[7] > S.t0 || (q[7] === S.t0 && id > NET.id)) continue;   // los dos la misma: se la queda quien la cogió antes, y el otro pasa a la de al lado
      const l = P.find(r => r.eq === p.eq && !r.c && !r.por && !G.some(g => NET.peers[g].st.fu[0] === r.i));
      if (!l) continue;
      S.i = l.i;
      l.c = 'yo';
      p.c = id;
      msg(`ESA ERA DE ${String(st.n || 'OTRO').toUpperCase()}: AHORA LLEVAS LA ${l.dor}`, 2.4);
    }
    for (const i in antes) if (!P[i].c) P[i].act = 0;
    E.manda = S.on ? !G.some(id => id < NET.id) : !G.length;
    if (!S.on) {
      if (!G.length) M.de = '';
      else if (!G.includes(M.de)) M.n = -1;   // de espectador, lo que digan los que juegan
    } else if (M.de !== 'yo' && !G.includes(M.de) && E.manda) E.toma();   // quien llevaba el balón se ha ido
  }
  function balonDe(id, q) {
    const nuevo = M.n !== q[0], fase = FASES[q[1]] || 'juego', otra = M.fase !== fase, iba = B.who;
    Object.assign(M, { n: q[0], de: id, fase, eq: q[2], quien: q[3], reloj: q[6], pu: q[17], pv: q[18], sig: FASES[q[19]], gola: q[20] });
    M.g = [q[4], q[5]];
    M.nivel = q[23] ?? M.nivel;
    M.primero = q[24] || 0;
    if (q[22] && q[22] !== M.parte) {   // cambio de campo
      PARTIDO.ponParte(q[22]);
      PARTIDO.aSuSitio();
    }
    if (otra || Math.abs(M.ft - q[16]) > 0.6) M.ft = q[16];
    if (otra && fase === 'gol') E.suena('gol', 1);
    if (otra && (PAR.has(fase) || fase === 'fuera')) E.suena('pito', 0);
    if (nuevo && iba >= 0 && q[13] < 0) E.suena('golpe', 0.6);
    Object.assign(B, { who: q[13], ult: q[14], esp: q[15], mano: !!q[21] });
    if (B.who >= 0) return;   // lo lleva alguien: va con su pie
    const u = q[7] + q[10] * 0.09, v = q[8] + q[11] * 0.09, k = Math.hypot(B.u - u, B.v - v) > 4 || PAR.has(fase) ? 1 : 0.5;
    B.u = lerp(B.u, u, k);
    B.v = lerp(B.v, v, k);
    B.y = lerp(B.y, q[9], k);
    Object.assign(B, { vu: q[10], vv: q[11], vy: q[12], w: 0 });
  }
  function sabe(p, u, v, h, sp, act) {   // lo último que se sabe de una que lleva otro
    p.rx = { u, v, h, sp, t: performance.now() };
    if (act === p.ra) return;
    p.ra = act;
    if (act) PARTIDO.hace(p, act, act === 4 ? Math.sign(-Math.cos(h) * (B.v - v)) || 1 : 1);
    else if (p.act === 5 || p.act === 8) p.act = 0;
  }
  function recibe(dt) {
    mira();
    for (const id of S.gente) {
      const Q = NET.peers[id], st = Q.st, q = st.fu, p = P[q[0]], j = st.fj, f = st.fq;
      if (Q.futS === Q.seen) continue;
      Q.futS = Q.seen;
      if (p && p.c === id) {
        sabe(p, q[1], q[2], q[3], q[4], q[5]);
        if (q[6]) p.pide = 0.8;
      }
      if (j && (j[0] > M.n || (j[0] === M.n && (M.de === id || (M.de === 'yo' ? id < NET.id : id < M.de || !S.gente.includes(M.de)))))) balonDe(id, j);
      if (!f || E.manda || id !== S.gente[0] || f === S.fq || f.length !== 154) continue;
      S.fq = f;
      P.forEach((b, i) => {
        const s = f.substr(i * 7, 7);
        if (!b.c) sabe(b, undos(s, 0), undos(s, 2), (AB.indexOf(s[4]) / 61.9) * TAU, AB.indexOf(s[5]) / 2.5, +s[6]);
      });
    }
    for (const p of P) {   // y mientras llega lo siguiente, cada una sigue por donde iba
      if (PARTIDO.mia(p) || !p.rx) continue;
      const r = p.rx, t = Math.min(0.6, (performance.now() - r.t) / 1000 + 0.06), u = r.u + Math.cos(r.h) * r.sp * t, v = r.v + Math.sin(r.h) * r.sp * t;
      const k = Math.hypot(u - p.u, v - p.v) > 6 ? 1 : clamp(dt * 7, 0, 1);
      p.u += (u - p.u) * k;
      p.v += (v - p.v) * k;
      p.h += angDiff(p.h, r.h) * clamp(dt * 9, 0, 1);
      p.sp = lerp(p.sp, r.sp, clamp(dt * 8, 0, 1));
    }
  }
  function tapa() {   // en lugar del cuerpo de los demás se ve su futbolista; el nombre, encima
    for (const id of S.gente) {
      const Q = NET.peers[id], V = Q.vis, p = P[Q.st.fu[0]];
      if (!V || !p || p.c !== id) continue;
      V.bodyG.visible = false;
      const [x, z] = CAMPO.aMundo(p.u, p.v);
      V.label.position.set(x, CAMPO.Y + 2.3, z);
    }
  }
  return { S, net, mira, recibe, tapa };
})();
