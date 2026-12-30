'use strict';
// =====================================================================================
//  EL VÓLEY PLAYA: las redes del Pantalán, del Puerto y de Canet. En una de cada sitio siempre hay un partido de dos contra dos; si te acercas,
//  te metes y ocupas el puesto de uno del juego. Si vienen más de la sala, van quitando a los demás y, cuando ya no quedan, se juega hasta 4 contra 4.
//
//  u va de fondo a fondo y v de lado a lado, en metros desde el centro de la red. Los puestos (P) son 8: los pares en u < 0 y los impares en u > 0.
//  B es la pelota y M, el partido: M.lado es el equipo al que le toca (-1 o 1), M.toques los que lleva y M.a el puesto que va a por ella.
//
//  EN LA SALA, cada uno manda en st.vo = [pista, su puesto, partido, último suceso…]. Los sucesos van numerados: 1 un toque (cómo sale la pelota),
//  2 un punto. Cada uno decide sus toques; los del juego y los puntos los decide el de identificador más bajo (jefe). Si dos chocan, vale el suyo.
// =====================================================================================
const VOLEY = (() => {
  const G = 8.4, L = 8, W = 4, RED = 2.35, RB = 0.105, META = 11, CUERPO = 1.05;
  const dePaseo = (u, v) => {   // las del Pantalán van torcidas respecto al paseo, como en la foto
    const [x, z] = PASEO.at(u, v), [a, b] = PASEO.at(u + 7.8, v - 3.3);
    return { x, z, a: Math.atan2(b - z, a - x) - Math.PI / 2 };
  };
  const rejilla = L_ => L_.map(([x, z]) => ({ x, z, a: 0 }));
  const SITIOS = [
    { n: 'VÓLEY · PANTALÁN', ...dePaseo(159.4, -24.2), mas: [dePaseo(169.5, -28), dePaseo(179.2, -32)] },
    { n: 'VÓLEY · PUERTO', x: 857, z: 232.6, a: 0, mas: rejilla([[857, 222], [857, 243.2], [876, 222], [876, 232.6], [876, 243.2]]) },
    { n: 'VÓLEY · CANET', x: -1256.5, z: 36.7, a: 0, mas: rejilla([[-1256.5, 25], [-1236, 36.7], [-1236, 25]]) }];
  let C = null, cu = 1, su = 0, Y = 0;
  const aMundo = (u, v) => [C.x + cu * u - su * v, C.z + su * u + cu * v];
  const aca = (x, z) => [cu * (x - C.x) + su * (z - C.z), -su * (x - C.x) + cu * (z - C.z)];

  // =====================================================================================
  //  LAS REDES Y LAS LÍNEAS
  // =====================================================================================
  const alto = q => {
    let y = 0, n = 0;
    const c = Math.cos(q.a), s = Math.sin(q.a);
    for (let i = -8; i <= 8; i += 2) for (let j = -4; j <= 4; j += 2, n++) y += gH0(q.x + c * i - s * j, q.z + s * i + c * j);
    return y / n;
  };
  {
    const malla = canvasTex(64, 64, c => {
      c.clearRect(0, 0, 64, 64);
      c.strokeStyle = '#26282a';
      c.lineWidth = 5;
      c.strokeRect(0, 0, 64, 64);
    }, { repeat: true });
    const mr = MAT(0xffffff, 0.8, 0, { map: malla, alphaTest: 0.35, side: T.DoubleSide }), mv = MAT(0xffffff, 0.6, 0.05, { vertexColors: true });
    SITIOS.forEach((s, k) => {
      const g = new T.Group(), M_ = [], N = new Geo(), col = [0xe2b81f, 0x2f6fb5, 0x3a8a4f][k];
      s.g = g;
      for (const [i, q] of [s, ...s.mas].entries()) {
        const y = alto(q), c = Math.cos(q.a), d = Math.sin(q.a), w = (u, v) => [q.x + c * u - d * v, q.z + d * u + c * v];
        for (const v of [-W - 0.55, W + 0.55]) {
          const [x, z] = w(0, v);
          M_.push([new T.CylinderGeometry(0.05, 0.05, RED + 0.75, 12), col, [x, y + RED / 2 - 0.3, z]]);
          M_.push([new T.CylinderGeometry(0.1, 0.1, 1.5, 12), 0xf0eee6, [x, y + 0.9, z]]);
          OBST.push([x, z, 0.14]);
        }
        const j = N.p.length / 3;
        for (const [p, u] of [[w(0, -W - 0.5), 0], [w(0, W + 0.5), 90]]) for (const [h, t] of [[RED - 0.95, 0], [RED, 10]]) N.v(p[0], y + h, p[1], c, 0, d, u, t);
        N.quad(j, j + 2, j + 3, j + 1);
        for (const [h, e] of [[RED, 0.07], [RED - 0.95, 0.05]]) M_.push([new T.BoxGeometry(0.02, e, 2 * W + 1), i ? 0xf4f2ea : 0xf2d21f, [q.x, y + h, q.z], [0, -q.a, 0]]);
        const linea = (u0, v0, u1, v1) => {   // la cinta del suelo, a trozos para seguir la arena
          const l = Math.hypot(u1 - u0, v1 - v0), n = Math.ceil(l / 2);
          for (let e = 0; e < n; e++) {
            const en = k => w(u0 + (u1 - u0) * k / n, v0 + (v1 - v0) * k / n), [x, z] = en(e + 0.5), ya = gH0(...en(e)), yb = gH0(...en(e + 1));
            // cada trozo, inclinado como la arena: si no, donde hay cuesta la línea va a escalones
            M_.push([new T.BoxGeometry(Math.hypot(l / n, yb - ya) + 0.03, 0.025, 0.06), 0x2462b8, [x, (ya + yb) / 2 + 0.02, z],
              [0, -q.a - Math.atan2(v1 - v0, u1 - u0), Math.atan2(yb - ya, l / n)]]);
          }
        };
        linea(-L, -W, L, -W);
        linea(-L, W, L, W);
        linea(-L, -W, -L, W);
        linea(L, -W, L, W);
      }
      const m = new T.Mesh(mergeParts(M_), mv), r = new T.Mesh(N.build(), mr);
      m.castShadow = !IS_MOBILE;
      g.add(m, r);
      g.visible = false;
      scene.add(g);
    });
  }
  const pelota = new T.Mesh(new T.SphereGeometry(RB, 24, 16), MAT(0xffffff, 0.55, 0, { map: canvasTex(256, 128, (c, w, h) => {
    c.fillStyle = '#f3efe2';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) {
      c.fillStyle = i % 2 ? '#2a5fb4' : '#f0c52a';
      c.fillRect(i * w / 6, 0, w / 13, h);
    }
    c.strokeStyle = 'rgba(40,40,40,.35)';
    for (let i = 0; i < 18; i++) {
      c.beginPath();
      c.moveTo(i * w / 18, 0);
      c.lineTo(i * w / 18, h);
      c.stroke();
    }
  }) }));
  pelota.castShadow = true;
  pelota.frustumCulled = false;
  const disco = (r0, r1, c, o) => {
    const m = new T.Mesh(new T.RingGeometry(r0, r1, 30), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -16 }));
    m.rotation.x = -Math.PI / 2;
    m.visible = false;
    scene.add(m);
    return m;
  };
  const somb = disco(0, 0.13, 0x000000, 0.5), cae = disco(0.42, 0.56, 0xffe03d, 1), yoM = disco(0.45, 0.55, 0xffffff, 0.75);
  pelota.visible = false;
  scene.add(pelota);

  // =====================================================================================
  //  EL PARTIDO
  // =====================================================================================
  const B = { u: 0, y: 1, v: 0, vu: 0, vy: 0, vv: 0 };
  const S = { on: false, yo: -1, N: 0, ev: null, cl: 0, busca: 0, que: 'golpe', k: 0, jefe: true, oc: Array(8).fill(null), listo: false };
  const M = { fase: 'nada', t: 0, saca: 0, lado: -1, toques: 0, ult: -1, a: -1, pts: [0, 0], suelo: 0, des: null, cae: [0, 0], red: -1 };
  const P = Array.from({ length: 8 }, (_, i) => ({ i, s: i % 2 ? 1 : -1, u: 0, v: 0, sp: 0, h: 0, gait: 0, act: '', at: 9, vu: 0, vv: 0 }));
  const azar = r => (Math.random() * 2 - 1) * r, eq = s => (s < 0 ? 0 : 1), hay = i => i < 4 || !!S.oc[i], bot = i => i < 4 && !S.oc[i];
  const equipo = s => P.filter(p => p.s === s && hay(p.i)), r3 = v => Math.round(v * 1000) / 1000;
  const casa = p => {   // dónde se espera cada uno
    const k = p.i >> 1;
    return k < 2 ? [p.s * 4.7, (k ? 1 : -1) * -p.s * 1.9] : [p.s * (k === 2 ? 2 : 7), 0];
  };
  const suena = (k, v = 1) => {
    const d = C ? Math.hypot(R.x - C.x, R.z - C.z) : 99, q = v * clamp(1.15 - d / 45, 0, 1);
    if (!GAME.running || q < 0.05) return;
    if (k === 'remate') sfxThump(150, 0.42 * q, 0.09);
    else if (k === 'arena') sfxBurst(0.12, 900, 300, 0.12 * q);
    else if (k === 'bien') sfxBurst(0.9, 1500, 700, 0.08 * q);
    else sfxThump(230, 0.26 * q, 0.07);
  };
  function pasara(y) {   // cuándo y dónde pasará bajando por esa altura
    const h = B.vy * B.vy + 2 * G * (B.y - y);
    if (h < 0) return { u: B.u, v: B.v, t: 0 };
    const t = (B.vy + Math.sqrt(h)) / G;
    return { u: B.u + B.vu * t, v: B.v + B.vv * t, t };
  }
  const altura = () => (M.toques === 0 ? 0.9 : M.toques === 1 ? 1.95 : 2.7);
  function arco(tu, tv, ap, y = 0.9) {   // por alto, hasta (tu, tv)
    const h = Math.max(ap, B.y + 0.4), vy = Math.sqrt(2 * G * (h - B.y)), t = vy / G + Math.sqrt(2 * (h - y) / G);
    Object.assign(B, { vy, vu: (tu - B.u) / t, vv: (tv - B.v) / t });
  }
  function recta(tu, tv, vel, hol = 0.12) {   // fuerte: si no pasa la red, un poco más alta
    const du = tu - B.u, dv = tv - B.v;
    let t = Math.hypot(du, dv) / vel;
    for (let i = 0; i < 40; i++) {
      Object.assign(B, { vu: du / t, vv: dv / t, vy: (RB - B.y + 0.5 * G * t * t) / t });
      const k = -B.u / B.vu;
      if (k < 0 || k > t || B.y + B.vy * k - 0.5 * G * k * k > RED + RB + hol) return;
      t *= 1.05;
    }
  }
  const quien = (s, no) => {   // el que la tiene más cerca de su equipo
    const d = pasara(altura());
    let b = -1, bd = 1e9;
    for (const p of equipo(s)) {
      const k = Math.hypot(p.u - d.u, p.v - d.v);
      if (p.i !== no && k < bd) {
        bd = k;
        b = p.i;
      }
    }
    return b;
  };
  const ACTO = ['ante', 'dedos', 'remate', 'saque'], DA = { ante: 0.12, dedos: 0.12, remate: 0.3, saque: 0.3 };

  // ---- los sucesos
  function emite(...e) {
    S.ev = [++S.N, ...e];
    if (S.on) NET.sendT = 0;   // sale ya
    aplica(S.ev, true);
  }
  function aplica(e, mio) {
    M.t = M.suelo = 0;
    if (e[1] === 1) {
      const [, , i, ac, u, y, v, vu, vy, vv, toq, a, p0, p1, sc] = e, p = P[i], act = ACTO[ac];
      Object.assign(B, { u, y, v, vu, vy, vv });
      Object.assign(M, { fase: 'juego', ult: i, toques: toq, lado: toq ? p.s : -p.s, a, pts: [p0, p1], saca: P[sc] ? sc : 0, red: -1 });
      if (p.act !== act || p.at > DA[act] + 0.15) Object.assign(p, { act, at: DA[act] });
      if (!mio) for (let k = 0; k < 5; k++) vuela(0.018);   // lo que ha tardado en llegar
      M.des = pasara(altura());
      M.falla = Math.random() < (toq ? 0.02 : ac === 2 ? 0.3 : ac === 3 ? 0.12 : 0.06);   // al del juego, a veces se le va
      suena(act === 'remate' ? 'remate' : 'toque', act === 'ante' ? 0.8 : 1);
      return;
    }
    const [, , gana, k, p0, p1, sc, fin] = e, mia = S.on && P[S.yo].s === (gana ? 1 : -1);
    Object.assign(M, { fase: fin ? 'fin' : 'punto', pts: [p0, p1], saca: P[sc] ? sc : 0, a: -1, des: null });
    for (const p of equipo(gana ? 1 : -1)) if (p.at > 0.5) Object.assign(p, { act: 'bien', at: 0 });
    suena('bien');
    if (!S.on) return;
    const [a, b] = P[S.yo].s < 0 ? [p0, p1] : [p1, p0];
    if (mia) R.score += fin ? 500 : 50;
    if (fin) say(`${mia ? '¡HABÉIS GANADO!' : 'HABÉIS PERDIDO'}<small>${a} - ${b} · enseguida empieza otro</small>`, mia ? 'clean' : 'info', 4);
    else say(`${mia ? '¡PUNTO!' : ['PUNTO DE ELLOS', 'FUERA', 'A LA RED'][k]}<small>${a} - ${b}</small>`, mia ? 'clean' : 'info', 1.6);
  }
  function toca(p, act, pasa, x = null, y = 0) {   // pasa: a un compañero; si no, al otro campo, hacia (x, y) de -1 a 1
    const s = p.s, n = M.lado === s && M.fase === 'juego' ? M.toques : 0;
    const mal = S.oc[p.i] ? clamp(Math.hypot(B.u - p.u, B.v - p.v) - 0.5, 0, 1.4) * 0.55 : Math.random() < 0.09 ? 2.6 : 0.35;
    let toq = 0;
    if (pasa) {
      const lejos = q => Math.hypot(q.u - s * 1.6, q.v - B.v), c = equipo(s).filter(q => q !== p).sort((a, b) => lejos(a) - lejos(b))[0];
      arco(s * clamp((n ? 1.25 : 1.8) + azar(mal), 0.6, 6), clamp((c ? c.v : 0) * 0.55 + azar(mal), -3.6, 3.6), 4.3 + n * 0.3, 1.9);
      toq = n + 1;
    } else {
      const v = clamp((x === null ? azar(3.1) : x * 3.2) + azar(mal * 0.7), -4.6, 4.6);
      if (act === 'remate') recta(-s * (5.6 + y * (y > 0 ? 1.7 : 2.6) + azar(0.5 + mal * 0.5)), v, 12.5, 0.1);
      else if (act === 'saque') recta(-s * (5.4 + y * 1.6 + azar(0.6 + mal * 0.4)), v, 10.5, 0.45);
      else arco(-s * (5.4 + y * 1.9 + azar(0.5 + mal * 0.5)), v, 4.1);
    }
    M.toques = toq;
    M.lado = toq ? s : -s;
    const a = quien(M.lado, toq ? p.i : -1);
    emite(1, p.i, ACTO.indexOf(act), ...[B.u, B.y, B.v, B.vu, B.vy, B.vv].map(r3), toq, a, ...M.pts, M.saca);
  }
  const turno = [0, 1];   // el último que sacó de cada equipo
  function punto(q, k) {   // q: 0 el equipo de u < 0, 1 el otro
    const p = [...M.pts], s = q ? 1 : -1, L_ = equipo(s);
    p[q]++;
    const fin = p[q] >= META && p[q] - p[1 - q] >= 2 ? 1 : 0;
    if (P[M.saca].s !== s) turno[q] = L_[(L_.findIndex(o => o.i === turno[q]) + 1) % L_.length].i;
    else turno[q] = M.saca;
    emite(2, q, k, ...p, turno[q], fin);
  }
  function aSacar() {
    if (!hay(M.saca)) M.saca = P[M.saca].s < 0 ? 0 : 1;
    Object.assign(M, { fase: 'saque', t: 0, toques: 0, lado: P[M.saca].s, a: -1, ult: -1, des: null, suelo: 0, red: -1 });
    if (S.on && M.saca === S.yo) {
      Object.assign(P[S.yo], { u: P[S.yo].s * (L + 0.5), v: 0 });
      msg('SACAS TÚ: PULSA «SACAR»', 2.2);
    }
  }
  function vuela(d) {
    const u0 = B.u;
    B.vy -= G * d;
    B.u += B.vu * d;
    B.v += B.vv * d;
    B.y += B.vy * d;
    if (u0 * B.u < 0 && B.y < RED + RB * 0.5 && Math.abs(B.v) < W + 0.5) {   // a la red
      B.u = Math.sign(u0) * 0.14;
      B.vu *= -0.12;
      B.vv *= 0.3;
      M.red = M.ult;
      if (M.toques > 0) M.des = pasara(0.5);
    }
    if (B.y < RB && B.vy < 0) {
      B.y = RB;
      B.vy = B.vy < -2 ? -B.vy * 0.25 : 0;
      if (M.fase === 'juego' && !M.suelo) {
        M.suelo = 0.001;
        M.cae = [B.u, B.v];
        suena('arena');
      }
      B.vu *= 0.4;
      B.vv *= 0.4;
    }
  }
  function saca(p, x, y) {
    if (p.act !== 'saque' || p.at > 1) Object.assign(p, { act: 'saque', at: 0 });
    if (p.at < 0.28) return;
    B.y = 2.45;
    toca(p, 'saque', false, x, y);
  }
  function arbitra(dt) {
    M.t += dt;
    if (M.fase === 'juego') {
      if (M.suelo) {
        M.suelo += dt;
        const otro = M.a >= 0 && S.oc[M.a] && S.oc[M.a] !== 'yo';   // si le tocaba a otro de la sala, se le espera un poco
        if (S.jefe && M.suelo > (otro ? 0.55 : 0.05)) {
          const [u, v] = M.cae, den = Math.abs(u) < L + RB && Math.abs(v) < W + RB, su_ = P[M.ult].s;
          punto(den ? (u < 0 ? 1 : 0) : eq(-su_), M.red === M.ult && Math.sign(u) === su_ ? 2 : den ? 0 : 1);
        }
      } else if (S.jefe && M.t > 12) punto(eq(-P[M.ult].s), 1);
    } else if (M.fase === 'saque') {
      const p = P[M.saca];
      Object.assign(B, { u: p.u - p.s * 0.3, v: p.v, y: 1.25, vu: 0, vy: 0, vv: 0 });
      if (p.act === 'saque' && p.at < 0.3) B.y = 1.4 + 1.1 * Math.sin(p.at / 0.3 * 1.6);
      if (S.jefe && bot(M.saca) && M.t > 1.5) saca(p, null, azar(0.7));
      else if (S.jefe && M.t > 10 && S.oc[M.saca]) punto(eq(-p.s), 1);   // se ha quedado parado
    } else if (M.fase === 'nada' || M.fase === 'punto' && M.t > 1.7 || M.fase === 'fin' && M.t > 4.2) {
      if (M.fase === 'fin') M.pts = [0, 0];
      aSacar();
    }
  }

  // =====================================================================================
  //  LOS JUGADORES
  // =====================================================================================
  function mueve(p, du, dv, vel, dt) {
    const m = Math.hypot(du, dv), salta = p.act === 'remate' && p.at < 0.6;
    p.sp = Math.max(0, p.sp + clamp((m > 0.05 && !salta ? vel : 0) - p.sp, -16 * dt, 13 * dt));
    if (m > 0.05) {
      p.vu = du / m;
      p.vv = dv / m;
    }
    p.u = p.s * clamp(p.s * (p.u + p.vu * p.sp * dt), 0.4, 11.5);
    p.v = clamp(p.v + p.vv * p.sp * dt, -6.5, 6.5);
    const fr = p.s < 0 ? 0 : Math.PI, gi = clamp(angDiff(fr, Math.atan2(p.vv, p.vu)), -1.3, 1.3) * clamp(p.sp / 4, 0, 1) * (p.at < 0.5 ? 0.2 : 1);
    p.h += angDiff(p.h, fr + gi) * amort(dt, 9);
    p.gait += p.sp > 0.05 ? gaitRate(p.sp) * dt : 0;
  }
  const saltaYa = p => { if (p.act !== 'remate' || p.at > 0.75) Object.assign(p, { act: 'remate', at: 0 }); };
  function maquina(p, dt) {   // uno del juego
    const mia = M.fase === 'juego' && M.lado === p.s && !M.suelo, d = M.des;
    let [tu, tv] = casa(p), vel = 2.8;
    if (M.fase === 'saque' && M.saca === p.i) [tu, tv, vel] = [p.s * (L + 0.5), clamp(p.v, -2.5, 2.5), 3.4];
    else if (mia && M.a === p.i && d) {
      [tu, tv, vel] = [d.u + p.s * (M.toques === 2 ? 0.45 : 0.3), d.v, M.falla ? 1.7 : 4.9];
      const dist = Math.hypot(B.u - p.u, B.v - p.v), y = altura(), re = M.toques === 2 && Math.abs(d.u) < 3.4;
      if (re && B.vy < 1.5 && pasara(y).t < 0.3 && dist < 1.6) saltaYa(p);
      if (S.jefe && B.vy < 0.5 && B.y < y + 0.14 && B.y > 0.25 && dist < (M.falla ? 0.3 : CUERPO)) {
        const como = B.y > 1.45 ? 'dedos' : 'ante';
        if (M.toques < 2) toca(p, como, true);
        else {   // al hueco
          const h = equipo(-p.s).reduce((a, q) => a + q.v, 0);
          toca(p, re && B.y > 2.2 ? 'remate' : como, false, clamp((h > 0 ? -1 : 1) * Math.random() * 0.95 + azar(0.4), -1, 1), azar(0.8));
        }
      }
    } else if (mia && M.toques < 2 && d) [tu, tv, vel] = [p.s * (M.toques ? 3 : 2.3), clamp(p.v * 0.6, -2, 2), 3.2];   // se ofrece para el siguiente toque
    const a = tu - p.u, b = tv - p.v;
    mueve(p, a, b, vel * clamp(Math.hypot(a, b) * 2.2, 0, 1), dt);
  }
  function ajeno(p, id, dt) {   // otro de la sala: donde él diga
    const q = NET.peers[id], s = q && q.st;
    if (!s) return;
    const e = clamp((performance.now() - q.seen) / 1000, 0, 0.35), [u, v] = aca(s.x + s.vx * e, s.z + s.vz * e), k = amort(dt, 12);
    p.u += (u - p.u) * k;
    p.v += (v - p.v) * k;
    p.sp = s.wk ? s.wk[0] : 0;
  }
  function apunta() {
    const k = IN.kb, x = clamp(IN.L.x + (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), -1, 1);
    const y = clamp(IN.L.y + (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0), -1, 1);
    return { x, y, m: Math.min(1, Math.hypot(x, y)) };
  }
  const meToca = p => M.fase === 'juego' && M.lado === p.s && !(M.toques && M.ult === p.i);
  function yoVoy(p, dt) {
    const q = apunta(), d = M.des, mia = meToca(p) && !M.suelo;
    let du = -p.s * q.y, dv = -p.s * q.x, vel = 5.8 * Math.min(1, q.m * 1.15);
    S.busca -= dt;
    if (M.fase === 'saque' && M.saca === S.yo) {
      du = 0;
      vel = Math.min(vel, 2.5);
      if (S.busca > 0 || p.act === 'saque' && p.at < 0.35) saca(p, q.m > 0.2 ? q.x * -p.s : null, q.m > 0.2 ? q.y * 0.9 : 0);
    } else if (mia && M.a === p.i && d) {   // sin tocar el mando, va hacia la pelota; al pegar, da el último paso
      const a = d.u + p.s * 0.3 - p.u, b = d.v - p.v, m = Math.hypot(a, b);
      if (q.m < 0.15 && m > 0.12) [du, dv, vel] = [a, b, 5 * clamp(m * 2, 0, 1)];
      else if (S.busca > 0 && m < 1.9 && m > 0.1) [du, dv, vel] = [du * 0.3 + a, dv * 0.3 + b, 6.2];
    } else if (q.m < 0.15) {   // suelto, vuelve a su sitio
      const c = casa(p), a = c[0] - p.u, b = c[1] - p.v;
      [du, dv, vel] = [a, b, 3.4 * clamp(Math.hypot(a, b) * 1.5, 0, 1)];
    }
    mueve(p, du, dv, vel, dt);
    if (S.busca <= 0 || !mia || M.fase !== 'juego') return;
    const dist = Math.hypot(B.u - p.u, B.v - p.v), n = M.toques, x = q.m > 0.2 ? -p.s * q.x : null, y = q.m > 0.2 ? q.y * 0.9 : 0.1;
    if (dist > 1.75) return;
    if (S.que === 'remate') {
      if (B.vy < 2 && pasara(2.65).t < 0.3 && B.y > 1.9) saltaYa(p);
      const alta = B.y > 1.7;
      if (alta ? p.act === 'remate' && p.at > 0.24 && p.at < 0.6 && B.y < 3.05 : B.vy < 1) toca(p, alta ? 'remate' : 'ante', false, x, y);
      else return;
    } else if (B.y < 2.35 && (B.vy < 2.5 || B.y > 1.2)) toca(p, B.y > 1.45 ? 'dedos' : 'ante', n < 2, x, y);
    else return;
    S.busca = 0;
  }

  // ---- la postura de los brazos, encima de la de estar de pie. Devuelve cuánto salta
  const a3 = V3();
  function brazos(p, h) {
    const k = p.at, a = p.act, va = (t0, t1) => smooth(t0, t1, k), pon = (A, x, y, z, w) => J[A].lerp(a3.set(x, y, z), w);
    for (const [A, E, Q, s] of PARM) {   // en guardia
      pon(A, s * 0.21, 0.98, 0.34, 1);
      psElb(J[E], J[Q], J[A], s, 0.1, -0.08, -0.08);
    }
    J.gF = J.gB = 0.25;
    if (a === 'ante' && k < 0.6) {
      const w = va(0, 0.1) * (1 - va(0.35, 0.6)), y = 0.78 + 0.32 * va(0.05, 0.28);
      for (const [A, E, Q, s] of PARM) {
        pon(A, s * 0.03, y, 0.52, w);
        pon(E, s * 0.12, (y + J[Q].y) / 2 - 0.03, 0.3, w);
      }
    } else if (a === 'dedos' && k < 0.6) {
      const w = va(0, 0.09) * (1 - va(0.35, 0.6)), y = 1.7 + 0.32 * va(0.06, 0.22);
      for (const [A, E, Q, s] of PARM) {
        pon(A, s * 0.11, y, 0.24, w);
        pon(E, s * 0.3, (y + J[Q].y) / 2 - 0.02, 0.2, w);
      }
    } else if ((a === 'remate' || a === 'saque') && k < 0.85) {
      const w = va(0, 0.16) * (1 - va(0.55, 0.85)), g = va(0.2, 0.31), f = va(0.33, 0.5);
      pon('aB', -0.3 + 0.12 * g + 0.2 * f, 1.72 + 0.3 * g - 0.85 * f, -0.22 + 0.5 * g + 0.15 * f, w);
      pon('eB', -0.44 + 0.2 * g, 1.6 + 0.1 * g - 0.4 * f, -0.12 + 0.3 * g, w);
      pon('aF', 0.22, 1.85 - 0.8 * g, 0.34 - 0.1 * g, w);
      pon('eF', 0.3, 1.55 - 0.4 * g, 0.2, w);
      if (a === 'remate') {   // en el aire, los pies atrás
        const s = Math.sin(Math.PI * clamp(k / 0.62, 0, 1));
        J.fF.z -= 0.22 * s;
        J.fB.z -= 0.3 * s;
        J.toeF.z -= 0.24 * s;
        J.toeB.z -= 0.34 * s;
        psKnees(h);
        return 0.62 * s;
      }
    } else if (a === 'bien' && k < 1.5) {
      const w = va(0, 0.2) * (1 - va(1.1, 1.5));
      for (const [A, E, , s] of PARM) {
        pon(A, s * 0.3, 1.9 + 0.05 * Math.sin(k * 14), 0.05, w);
        pon(E, s * 0.33, 1.6, 0, w);
      }
      return 0.13 * Math.abs(Math.sin(k * 6.5)) * w;
    }
    return 0;
  }
  const W_ = { ...STILL }, RO = [0.55, 0.05, 0.03], AZ = [0.02, 0.12, 0.42], NG = [0.02, 0.02, 0.025], CL = [0.5, 0.5, 0.48], suelto = { act: '', at: 9 };
  // en cada equipo, un chico y una chica en biquini, del color de su equipo
  const ELLA1 = { tr: 'biquini', c: 0xe8413a, pe: 'ponytail01', pc: [0.95, 0.5, 0.24], tz: [1, 0.9, 0.82] };
  const ELLA2 = { tr: 'biquini', c: 0x2f7fd8, pe: 'ponytail01', pc: [0.14, 0.1, 0.08], tz: [0.78, 0.64, 0.55], gf: 1 };
  const QUIEN = [{ top: RO, bot: NG, face: 'kai', src: 'kai', hair: [0.28, 0.16, 0.07], sz: [0.98, 1] },
    { top: AZ, bot: CL, face: 'pol4', src: 'leo', gorra: 0xe9e5da, sz: [0.96, 0.96], chica: ELLA2 },
    { top: RO, bot: NG, face: 'pol2', src: 'leo', hair: [0.04, 0.028, 0.02], sz: [0.97, 0.97], chica: ELLA1 },
    { top: AZ, bot: CL, face: 'pol3', src: 'kai', gorra: 0x23506a, sz: [0.97, 0.98] }];
  const F = [];
  function nacen() {
    if (!(RIDERS.kai || RIDERS.leo)) return;
    while (F.length < 4) {
      const p = P[F.length], f = psBuild({ k: 'bot', x: 0, z: 0, h: 0, ...QUIEN[F.length], pose: (o, h) => { o.hop = brazos(p, h); } });
      if (!f) return;
      F.push(f);
    }
    S.listo = true;
  }
  function posa(V, st, t) {   // otro de la sala; lo que salta ya viene en su altura
    Object.assign(W_, { sp: st.wk[0], gait: V.gait || 0, cr: 0.16 });
    poseWalk(W_, V.h, 'kite', t);
    brazos(C && SITIOS.indexOf(C) === st.vo[0] && P[st.vo[1]] || suelto, V.h);
  }

  // =====================================================================================
  //  LA SALA
  // =====================================================================================
  const nPista = () => SITIOS.indexOf(C), clave = () => 1 + Math.floor(Math.random() * 1e6);
  function otros() {
    const n = nPista(), o = [];
    for (const id in NET.peers) {
      const q = NET.peers[id], s = q.st;
      if (s && s.p && s.vo && s.vo[0] === n && performance.now() - q.seen < 6000) o.push([id, s.vo]);
    }
    return o.sort((a, b) => (a[0] < b[0] ? -1 : 1));
  }
  const net = () => (S.on ? [nPista(), S.yo, S.cl, ...(S.ev || [0])] : null);
  function libre(L_) {
    const oc = new Set(L_.map(([, v]) => v[1]));
    for (let i = 0; i < 8; i++) if (!oc.has(i)) return i;
    return -1;
  }
  function sala() {
    const L_ = otros(), yo = S.on ? NET.id || '' : null;
    S.oc.fill(null);
    for (const [id, v] of L_) if (P[v[1]]) S.oc[v[1]] ||= id;
    if (S.on) {
      const c = L_.find(([, v]) => v[1] === S.yo);
      if (c && c[0] < yo) {   // el puesto ya era de otro
        const i = libre(L_);
        if (i >= 0) ponte(i);
      }
      S.oc[S.yo] = 'yo';
    }
    S.jefe = !L_.length || S.on && yo < L_[0][0];
    if (!L_.length) return;
    const [id, v] = L_[0];
    if (v[2] !== S.cl && (!S.on || id < yo)) Object.assign(S, { cl: v[2], N: 0, ev: null });   // el partido que vale es el del jefe
    for (const [q, w] of L_) {
      const e = w.slice(3);
      if (w[2] !== S.cl || !e[0]) continue;
      if (e[0] > S.N || e[0] === S.N && S.ev && (!S.on || q < yo) && q === id && String(e) !== String(S.ev)) {
        S.N = e[0];
        S.ev = e;
        aplica(e, false);
      }
    }
  }

  // =====================================================================================
  //  ENTRAR, SALIR Y LOS BOTONES
  // =====================================================================================
  const hud = $('hud'), bar = document.createElement('div'), mar = document.createElement('div'), bn = {}, ent = document.createElement('button');
  bar.id = 'volB';
  mar.id = 'volM';
  bar.hidden = mar.hidden = true;
  for (const [k, ic, tx] of [['corre', 'ball-volleyball', 'Golpear'], ['tiro', 'arrow-up', 'Rematar']]) {
    const b = bn[k] = document.createElement('button');
    b.className = k;
    b.innerHTML = `${ICO.svg(ic)}<span>${tx}</span>`;
    b.addEventListener('pointerdown', e => {
      e.preventDefault();
      b.classList.add('on');
      pulsa(k);
    });
    for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => b.classList.remove('on'));
    b.addEventListener('contextmenu', e => e.preventDefault());
    bar.append(b);
  }
  mar.innerHTML = '<b class="bl">Tu equipo</b><i>0</i><u>a 11</u><i>0</i><b class="ra">Ellos</b>';
  ent.id = 'bVol';
  ent.textContent = 'JUGAR AL VÓLEY';
  ent.addEventListener('click', () => entra());
  hud.append(bar, mar, ent);
  function pulsa(k) {
    if (!S.on || GAME.paused) return;
    S.que = k === 'tiro' ? 'remate' : 'golpe';
    S.busca = 0.75;
  }
  const TEC = { Space: 'corre', KeyE: 'tiro', KeyQ: 'tiro' };
  addEventListener('keydown', e => { if (S.on && !e.repeat && TEC[e.code] && !e.target.closest?.('input')) pulsa(TEC[e.code]); });
  function ponte(i) {
    S.yo = i;
    const p = P[i];
    [p.u, p.v] = casa(p);
    Object.assign(p, { act: '', at: 9, sp: 0, h: p.s < 0 ? 0 : Math.PI });
    WK.look = null;
    if (M.saca === i && M.fase === 'saque') aSacar();
  }
  function entra() {
    if (!GAME.running || S.on || !C || WK.ph !== 'free' || R.state !== 'walk') return;
    const L_ = otros(), i = libre(L_);
    if (i < 0) {
      say('PISTA LLENA<small>ya sois ocho</small>', 'info', 2);
      return;
    }
    S.on = true;
    if (!L_.length) S.cl = clave();
    qualVuelve();
    Object.assign(WK, { near: false, car: false, item: null, ps: null, ns: null, press: true, pe: true, sp: 0, cr: 0, mix: 1, t: 0 });
    setPh('voley');
    ponte(i);
    sala();
    bar.hidden = mar.hidden = false;
    hud.classList.add('fut');
    say(`A JUGAR<small>${IS_MOBILE ? '«Golpear» la pasa · «Rematar» la manda al otro campo' : 'espacio golpea, E remata'}</small>`, 'clean', 2.8);
  }
  function deja() {
    if (!S.on) return;
    S.on = false;
    S.yo = -1;
    qualVuelve();
    bar.hidden = mar.hidden = true;
    hud.classList.remove('fut');
    for (const b of Object.values(bn)) b.classList.remove('on');
    cae.visible = yoM.visible = false;
    sala();
  }
  function sal() {
    const p = P[S.yo], [x, z] = aMundo(p.u, W + 2.2);
    deja();
    const q = nearestSpot(x, z, canWalk, 30) || [x, z];
    Object.assign(R, { x: q[0], z: q[1], y: groundH(...q), v: 0 });
    Object.assign(WK, { sp: 0, press: true, pe: true, look: null, cy: 0.2, cp: 0.2, camT: 9 });
    setPh('free');
  }
  function paso(dt) {
    WK.t += dt;
    const fuera = !!(IN.btn.exit || IN.kb.Enter), hit = fuera && !WK.pe && WK.t > 0.5, p = P[S.yo];
    WK.pe = fuera;
    if (hit) {
      sal();
      return;
    }
    yoVoy(p, dt);
    [R.x, R.z] = aMundo(p.u, p.v);
    Object.assign(R, { y: groundH(R.x, R.z), h: p.h + C.a, v: p.sp, turn: 0, yr: 0, yaw: Math.PI / 2 });
    Object.assign(WK, { sp: p.sp, gait: p.gait, cr: 0.1 });
    RIDER.pos.set(R.x, 0, R.z);
    RIDER.vel.set(0, 0, 0);
    RIDER.edge = 0;
    RIDER.state = 'walk';
  }
  function ponlo(t) {
    const dt = clamp(t - wkLast, 0, 0.05), p = P[S.yo];
    wkLast = t;
    let hop = 0;
    if (HUMAN) {
      Object.assign(W_, { sp: p.sp, gait: p.gait, cr: 0.16 });
      poseWalk(W_, HUMAN, 'kite', t);
      hop = brazos(p, HUMAN);
    }
    riderRoot.position.set(R.x, R.y + hop, R.z);
    riderRoot.rotation.set(0, -R.h, 0);
    inner.position.y = -0.9;
    trick.rotation.set(0, 0, 0);
    body.rotation.y = Math.PI / 2;
    bodyLie(body, 0);
    riderRoot.updateMatrixWorld(true);
    placeGear(dt);
    if (HUMAN) poseHuman(HUMAN, J);
  }
  const c1 = V3(), c2 = V3();
  function camara(dt) {   // detrás de tu equipo, en alto, con las dos mitades a la vista
    const p = P[S.yo], v = camera.aspect < 1, fov = v ? 62 : 46, u = p.s * Math.max(Math.abs(p.u), 5.2);
    const [x, z] = aMundo(u + p.s * (v ? 9.5 : 7.4), p.v * 0.4), [a, b] = aMundo(-p.s * (v ? 1.5 : 1), p.v * 0.22);
    c1.set(x, Y + (v ? 9 : 5.4), z);
    c2.set(a, Y + 1.2, b);
    if (!WK.look || CAM.pos.distanceTo(c1) > 30) {
      CAM.pos.copy(c1);
      WK.look = c2.clone();
    }
    CAM.pos.lerp(c1, amort(dt, 3.5));
    WK.look.lerp(c2, amort(dt, 3.5));
    camera.position.copy(CAM.pos);
    camera.lookAt(WK.look);
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  }
  const escribe = (e, t) => { if (e.textContent !== String(t)) e.textContent = t; };
  function marcador() {
    const [, a, , b] = mar.children, s = eq(P[S.yo].s), saco = M.fase === 'saque' && M.saca === S.yo, mio = meToca(P[S.yo]) && M.a === S.yo;
    $('spd').innerHTML = '';
    puntos();
    marca('', C.n);
    escribe(a, M.pts[s]);
    escribe(b, M.pts[1 - s]);
    escribe(bn.corre.lastChild, saco ? 'Sacar' : 'Golpear');
    bn.tiro.classList.toggle('no', saco);
    bn.corre.style.setProperty('--c', saco || mio ? 1 : 0);
    bn.tiro.style.setProperty('--c', mio && M.toques ? 1 : 0);
  }

  // =====================================================================================
  //  CADA FOTOGRAMA
  // =====================================================================================
  function elige(c) {
    if (C === c) return;
    C = c;
    if (!c) return;
    cu = Math.cos(c.a);
    su = Math.sin(c.a);
    Y = alto(c);
    Object.assign(S, { N: 0, ev: null, cl: 0 });
    Object.assign(M, { fase: 'nada', pts: [0, 0], saca: 0 });
    for (const p of P) {
      [p.u, p.v] = casa(p);
      Object.assign(p, { act: '', at: 9, sp: 0, h: p.s < 0 ? 0 : Math.PI });
    }
  }
  function busca() {   // la pista que se ve, y si se puede entrar
    let b = null, bd = 170;
    for (const s of SITIOS) {
      const d = Math.hypot(camera.position.x - s.x, camera.position.z - s.z);
      s.g.visible = d < 420;
      if (d < bd) [b, bd] = [s, d];
    }
    if (!S.on) elige(b);
    const ce = C && !S.on && GAME.running && R.state === 'walk' && WK.ph === 'free' && Math.hypot(R.x - C.x, R.z - C.z) < 15;
    ent.style.display = ce ? 'block' : 'none';
    if (C && !S.listo) nacen();
    if (C) return;
    for (const f of F) f.inn.visible = false;
    pelota.visible = somb.visible = false;
  }
  function tick(dt, t) {
    if (S.on && (WK.ph !== 'voley' || R.state !== 'walk' || !GAME.running)) deja();
    if (S.k++ % 12 === 0) busca();
    if (!C || !S.listo) return;
    sala();
    dt = Math.min(dt, 0.05);
    for (const p of P) {
      p.at += dt;
      if (!hay(p.i) || p.i === S.yo) continue;
      if (S.oc[p.i]) ajeno(p, S.oc[p.i], dt);
      else maquina(p, dt);
    }
    if (M.fase !== 'saque') for (let i = 0; i < 3; i++) vuela(dt / 3);
    arbitra(dt);
    const cd = Math.hypot(camera.position.x - C.x, camera.position.z - C.z);
    F.forEach((f, i) => {
      const p = P[i];
      f.inn.visible = bot(i) && cd < 165;
      if (!f.inn.visible) return;
      [f.x, f.z] = aMundo(p.u, p.v);
      f.a = p.h + C.a;
      f.sp = p.sp;
      psPose(f, dt, t);
    });
    const [x, z] = aMundo(B.u, B.v), y = groundH(x, z), d = M.des, mia = S.on && d && M.fase === 'juego' && M.a === S.yo && !M.suelo;
    pelota.visible = somb.visible = true;
    pelota.position.set(x, Math.max(Y + B.y, y + RB), z);
    pelota.rotation.x += B.vu * dt * 2;
    pelota.rotation.z += B.vv * dt * 2;
    somb.position.set(x, y + 0.03, z);
    somb.scale.setScalar(1 + B.y * 0.12);
    cae.visible = !!mia;
    yoM.visible = S.on;
    if (S.on) yoM.position.set(R.x, R.y + 0.025, R.z);
    if (mia) {   // dónde te va a caer: el aro se cierra según llega
      [cae.position.x, cae.position.z] = aMundo(d.u, d.v);
      cae.position.y = groundH(cae.position.x, cae.position.z) + 0.03;
      cae.scale.setScalar(1 + clamp(d.t - M.t, 0, 2) * 0.7);
    }
  }
  function llega(n) {   // desde el mapa: al lado de la pista
    if (S.on) deja();
    elige(SITIOS[n]);
    const l = aMundo(-3, W + 3), q = nearestSpot(...l, canWalk, 40) || l;
    landAt(...q);
    WK.cy = R.h = C.a - 0.9;
  }
  return { S, M, B, P, F, SITIOS, tick, entra, sal, llega, paso, ponlo, camara, marcador, pulsa, net, posa, aMundo };
})();
window.__VOL = VOLEY;
VOLEY.SITIOS.forEach((s, i) => {
  const n = ['Vóley Pantalán', 'Vóley Puerto', 'Vóley Canet'][i];
  PLACES.push([n, s.x, s.z, () => VOLEY.llega(i)]);
  bigEl.querySelector('.bmP').insertAdjacentHTML('beforeend', `<button data-i="${PLACES.length - 1}">${n}</button>`);
});
ACT.voley = {   // su ficha (actividades.js)
  paso: VOLEY.paso, pon: VOLEY.ponlo, camara: VOLEY.camara, marcador: VOLEY.marcador, mando: 'MOVER', bajar: 'SALIR', accion: '', musica: 'pie', sinMaterial: true,
};
