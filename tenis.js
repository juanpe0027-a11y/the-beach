'use strict';
// =====================================================================================
//  EL TENIS: las tres pistas que hay junto al parking (avenida.js) y la azul del complejo (complejo.js). En la del centro y en esa se juega un partido
//  contra un rival que lleva el juego: a individuales, el primero que gana cuatro juegos.
//
//  u va de fondo a fondo y v de lado a lado, en metros desde la red. Tú estás siempre en u < 0 y el rival en u > 0; tu derecha es +v.
//  B es la pelota y M, el partido: M.de dice quién le ha dado (0 tú, 1 el rival) y M.botes, los que lleva desde entonces.
//  Si otro de la sala entra en la misma pista, se juega contra él (LOS DOS DE LA SALA, más abajo): cada uno se ve a sí mismo en u < 0,
//  así que lo que llega del otro lleva la u y la v cambiadas de signo. Los golpes y los puntos van numerados y manda el que recibe la pelota.
// =====================================================================================
const TENIS = (() => {
  const L = 11.885, W = 4.115, WD = 5.485, SAQ = 6.4, RB = 0.045, G = 11;
  const PS = [...AVENIDA.PISTAS, COMPLEJO.PISTA], REC = [...AVENIDA.REC, COMPLEJO.REC], PU = [...AVENIDA.PUERTA, COMPLEJO.PUERTA];
  let C0 = PS[1], AN = C0.a + Math.PI, ce = Math.cos(AN), se = Math.sin(AN);   // la pista en la que se juega: la del centro o la del complejo
  const aMundo = (u, v) => [C0.x + ce * u - se * v, C0.z + se * u + ce * v];
  const redH = v => 0.914 + 0.156 * Math.min(1, Math.abs(v) / WD), V1 = V3(), V2 = V3(), Q1 = new T.Quaternion();
  const g = new T.Group();
  scene.add(g);

  // =====================================================================================
  //  LAS PISTAS
  // =====================================================================================
  const alto = P => {   // el suelo de cada una, plano y por encima del terreno
    let y = 0;
    for (let i = -6; i <= 6; i++) for (let j = -3; j <= 3; j++) {
      const c = Math.cos(P.a), s = Math.sin(P.a);
      y = Math.max(y, gH0(P.x + c * i * 2 - s * j * 2, P.z + s * i * 2 + c * j * 2));
    }
    return y + 0.075;
  };
  let Y = alto(C0);
  function usa(n, delOtroLado) {
    C0 = PS[n];
    AN = C0.a + (delOtroLado ? 0 : Math.PI);
    ce = Math.cos(AN);
    se = Math.sin(AN);
    Y = alto(C0);
  }
  const aca = () => {   // la que tienes más cerca
    if (!S.on) usa(Math.hypot(R.x - PS[3].x, R.z - PS[3].z) < 200 ? 3 : 1);
  };
  {
    const grano = canvasTex(256, 256, c => {
      c.fillStyle = '#fff';
      c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 9000; i++) {
        c.fillStyle = `rgba(${Math.random() < 0.6 ? '40,30,20' : '255,255,255'},${(Math.random() * 0.13).toFixed(3)})`;
        c.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 2, 1 + Math.random() * 2);
      }
    }, { repeat: true });
    const verde = MAT(0x7d9a72, 0.95, 0, { map: grano, envMapIntensity: 0.4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    const azul = verde.clone();
    azul.color.set(0x6f9fd2);
    azul.polygonOffsetFactor = -6;
    azul.polygonOffsetUnits = -12;
    const pi = new T.MeshStandardMaterial({ map: grano, roughness: 0.92, vertexColors: true, envMapIntensity: 0.45 });
    pi.polygonOffset = true;
    pi.polygonOffsetFactor = -8;
    pi.polygonOffsetUnits = -16;
    const mt = canvasTex(64, 64, c => {
      c.clearRect(0, 0, 64, 64);
      c.strokeStyle = 'rgba(20,24,26,.95)';
      c.lineWidth = 3;
      for (let i = 0; i <= 64; i += 16) {
        c.beginPath();
        c.moveTo(i, 0);
        c.lineTo(i, 64);
        c.moveTo(0, i);
        c.lineTo(64, i);
        c.stroke();
      }
    }, { repeat: true });
    const PG = new Geo(), RG = new Geo(), M_ = [];
    for (const [n, P] of PS.entries()) {
      APARCA.suelo(REC[n], n === 3 ? azul : verde, 3, n === 3 ? 0.02 : 0, 1.6);
      const y = alto(P), c = Math.cos(P.a), s = Math.sin(P.a), W_ = (u, v) => [P.x + c * u - s * v, P.z + s * u + c * v];
      const rect = (u0, u1, v0, v1, h, col) => {
        const k = PG.p.length / 3;
        for (const [u, v] of [[u0, v0], [u0, v1], [u1, v1], [u1, v0]]) {
          const [x, z] = W_(u, v);
          PG.v(x, y + h, z, 0, 1, 0, u / 1.6, v / 1.6, ...col);
        }
        PG.quad(k, k + 1, k + 2, k + 3);
      };
      const rojo = [[0.62, 0.33, 0.24], [0.66, 0.2, 0.15], [0.6, 0.25, 0.19], [0.66, 0.27, 0.2]][n], bl = [1, 1, 0.98], e = 0.045;
      rect(-L - 0.9, L + 0.9, -WD - 0.7, WD + 0.7, 0, rojo);
      const ra = (u0, u1, v0, v1) => rect(u0, u1, v0, v1, 0.006, bl);
      for (const v of [-WD, -W, W, WD]) ra(-L, L, v - e, v + e);
      for (const u of [-L, L]) ra(u - e * 1.5, u + e * 1.5, -WD, WD);
      for (const u of [-SAQ, SAQ]) ra(u - e, u + e, -W, W);
      ra(-SAQ, SAQ, -e, e);
      for (const k of [-1, 1]) ra(k > 0 ? L - 0.15 : -L, k > 0 ? L : -L + 0.15, -e, e);
      // la red, con su cinta y sus postes
      const N = 12, p0 = RG.p.length / 3;
      for (let i = 0; i <= N; i++) {
        const v = -WD - 0.4 + (2 * WD + 0.8) * i / N, [x, z] = W_(0, v), h = redH(v);
        RG.v(x, y, z, c, 0, s, v / 0.4, 0);
        RG.v(x, y + h, z, c, 0, s, v / 0.4, h / 0.4);
        if (i) {
          const k = p0 + i * 2;
          RG.quad(k - 2, k, k + 1, k - 1);
          const v0 = v - (2 * WD + 0.8) / N, [xa, za] = W_(0, v - (v - v0) / 2), hm = (h + redH(v0)) / 2, l = v - v0;
          M_.push([new T.BoxGeometry(0.035, 0.1, Math.hypot(l, h - redH(v0)) + 0.01), 0xffffff, [xa, y + hm, za], [0, -P.a, 0]]);
        }
        const X = Math.floor(x), Z = Math.floor(z);
        for (const q of [0, 0.5]) URB.inCell(X + q, Z + q, 3);
      }
      for (const v of [-WD - 0.45, WD + 0.45]) {
        const [x, z] = W_(0, v);
        M_.push([new T.CylinderGeometry(0.045, 0.045, 1.12, 10), 0x2e5c46, [x, y + 0.56, z]]);
        OBST.push([x, z, 0.15]);
      }
      {   // la silla del juez y un banco
        const [x, z] = W_(0, -WD - 1.6), q = -P.a, pon = (g_, col, a, b, h, r = 0) => {
          const [X, Z] = W_(a, -WD - 1.6 + b);
          M_.push([g_, col, [X, y + h, Z], [0, q, r]]);
        };
        for (const a of [-0.32, 0.32]) for (const b of [-0.32, 0.32]) pon(new T.BoxGeometry(0.05, 1.7, 0.05), 0x3f6fb0, a, b, 0.85);
        for (const h of [0.45, 0.85, 1.25]) pon(new T.BoxGeometry(0.64, 0.04, 0.05), 0x3f6fb0, 0, 0.32, h);
        pon(new T.BoxGeometry(0.72, 0.06, 0.7), 0xf0f0ec, 0, 0, 1.72);
        pon(new T.BoxGeometry(0.72, 0.6, 0.05), 0xf0f0ec, 0, -0.33, 2.02);
        OBST.push([x, z, 0.6]);
        pon(new T.BoxGeometry(1.9, 0.06, 0.4), 0xf0f0ec, 3.2, 0, 0.45);
        for (const a of [2.5, 3.9]) pon(new T.BoxGeometry(0.06, 0.45, 0.36), 0x3f6fb0, a, 0, 0.22);
        OBST.push([...W_(3.2, -WD - 1.6), 0.8]);
      }
    }
    const a = new T.Mesh(PG.build(), pi), b = new T.Mesh(RG.build(), MAT(0xffffff, 0.8, 0, { map: mt, alphaTest: 0.4, side: T.DoubleSide }));
    const c = new T.Mesh(mergeParts(M_), MAT(0xffffff, 0.6, 0.05, { vertexColors: true }));
    a.receiveShadow = true;
    c.castShadow = !IS_MOBILE;
    g.add(a, b, c);
  }

  // =====================================================================================
  //  LAS RAQUETAS, LA PELOTA Y LAS SEÑALES
  // =====================================================================================
  const cuerdas = canvasTex(128, 128, c => {
    c.clearRect(0, 0, 128, 128);
    c.strokeStyle = 'rgba(245,245,235,.95)';
    c.lineWidth = 2;
    for (let i = 4; i < 128; i += 9) {
      c.beginPath();
      c.moveTo(i, 0);
      c.lineTo(i, 128);
      c.moveTo(0, i);
      c.lineTo(128, i);
      c.stroke();
    }
  });
  function raqueta(col) {   // el puño en el origen y la cabeza hacia +Y
    const aro = new T.TorusGeometry(0.135, 0.012, 7, 30), r = new T.Group();
    aro.scale(0.92, 1.18, 1);
    const m = new T.Mesh(mergeParts([[aro, col, [0, 0.52, 0]], [new T.CylinderGeometry(0.017, 0.018, 0.2, 8), 0x1b1c1f, [0, 0.03, 0]],
      [new T.CylinderGeometry(0.009, 0.009, 0.26, 6), col, [0.035, 0.25, 0], [0, 0, -0.26]],
      [new T.CylinderGeometry(0.009, 0.009, 0.26, 6), col, [-0.035, 0.25, 0], [0, 0, 0.26]]]), MAT(0xffffff, 0.35, 0.15, { vertexColors: true }));
    const s = new T.Mesh(new T.CircleGeometry(0.13, 24), MAT(0xffffff, 0.6, 0, { map: cuerdas, alphaTest: 0.3, side: T.DoubleSide }));
    s.geometry.scale(0.92, 1.18, 1);
    s.position.y = 0.52;
    r.add(m, s);
    m.castShadow = true;
    r.visible = false;
    scene.add(r);
    return r;
  }
  const RQ = [raqueta(0xd8352a), raqueta(0x2458a8)];
  const pelota = new T.Mesh(new T.SphereGeometry(RB * 1.35, 14, 10), new T.MeshBasicMaterial({ color: 0xe6ff24, toneMapped: false }));   // crece con la distancia: tick()
  pelota.castShadow = true;
  pelota.frustumCulled = false;   // que ligero.js no la quite por pequeña
  // la estela: por dónde acaba de pasar
  const NE = 14, estela = new T.InstancedMesh(new T.SphereGeometry(RB * 1.35, 8, 6), new T.MeshBasicMaterial({ color: 0xe6ff24, toneMapped: false, transparent: true, opacity: 0.34, depthWrite: false }), NE);
  const huellas = [], E4 = new T.Matrix4();
  estela.frustumCulled = estela.visible = false;
  scene.add(estela);
  const marca_ = (r0, r1, c, o) => {
    const m = new T.Mesh(new T.RingGeometry(r0, r1, 28), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -16 }));
    m.rotation.x = -Math.PI / 2;
    m.visible = false;
    scene.add(m);
    return m;
  };
  const somb = marca_(0, 0.11, 0x000000, 0.55), cae = marca_(0.34, 0.47, 0xffe03d, 1), yoM = marca_(0.5, 0.6, 0xffffff, 0.7);
  pelota.visible = false;
  scene.add(pelota);

  // =====================================================================================
  //  EL PARTIDO
  // =====================================================================================
  const NIV = [   // el rival: lo que corre, lo que falla, a qué velocidad le da y cuánto te ayuda a ti a llegar
    { v: 4.3, falla: 0.15, t: 14.5, ayuda: 0.85, sesgo: 0.35 }, { v: 5.3, falla: 0.075, t: 17.5, ayuda: 0.45, sesgo: 0.6 }, { v: 6.4, falla: 0.03, t: 21, ayuda: 0, sesgo: 0.85 }];
  const B = { u: 0, y: 1, v: 0, vu: 0, vy: 0, vv: 0 }, S = { on: false, nivel: 1, tiro: null, busca: 0, que: 'tiro', con: null, N: 0, ev: null, tk: 0, ctk: 0, tc: 0, tv: 0 };
  const M = { fase: 'nada', t: 0, saca: 0, de: 0, botes: 0, saque: false, falta: 0, pts: [0, 0], jue: [0, 0], punt: 0 };
  const jug = s => ({ s, u: s * 12.6, v: 0, sp: 0, h: 0, gait: 0, act: '', at: 9, lado: 1, vu: 0, vv: 0 }), P = [jug(-1), jug(1)];
  const suena = (q, k = 1) => {
    if (!GAME.running) return;
    if (q === 'golpe') {
      sfxThump(330 + 90 * k, 0.3 * (0.5 + k * 0.5), 0.07);
      sfxBurst(0.04, 3200, 900, 0.09 * k);
    } else if (q === 'bote') sfxThump(190, 0.13 * k, 0.05);
    else if (q === 'red') sfxThump(120, 0.2, 0.12);
    else sfxBurst(1.1, 1500, 700, 0.09 * k);
  };
  const par = () => ((M.pts[0] + M.pts[1]) % 2 === 0 ? 1 : -1), azar = r => (Math.random() * 2 - 1) * r;

  // la pelota, de donde está a (tu, tv): si no pasa la red, se le da más alta
  function vuela(tu, tv, vel, holgura = 0.25) {
    const du = tu - B.u, dv = tv - B.v, d = Math.hypot(du, dv);
    let t = d / vel;
    for (let i = 0; i < 40; i++) {
      B.vu = du / t;
      B.vv = dv / t;
      B.vy = (RB - B.y + 0.5 * G * t * t) / t;
      const tn = -B.u / B.vu;
      if (tn < 0 || tn > t || B.y + B.vy * tn - 0.5 * G * tn * tn > redH(B.v + B.vv * tn) + holgura) return;
      t *= 1.05;
    }
  }
  // por dónde pasará después del bote, a una altura cómoda para darle
  function espera(p) {
    const q = { ...B }, dt = 1 / 60;
    let b = M.botes, tb = 0, r = null;
    for (let t = 0; t < 4; t += dt) {
      q.vy -= G * dt;
      q.u += q.vu * dt;
      q.v += q.vv * dt;
      q.y += q.vy * dt;
      if (q.y < RB && q.vy < 0) {
        if (++b > 1) break;
        q.y = RB;
        q.vy *= -0.74;
        q.vu *= 0.8;
        q.vv *= 0.8;
        r = { bu: q.u, bv: q.v };
      }
      if (b === 1) {
        tb += dt;
        if (tb > 0.2 && (q.vy < 1.5 || q.u * p.s > 15.4)) return { u: q.u, v: q.v, y: q.y, t, ...r };
      }
    }
    return r ? { u: r.bu, v: r.bv, y: 0.3, t: 1, ...r } : null;
  }
  function da(quien, act) {   // quien le da a la pelota
    const p = P[quien];
    Object.assign(M, { de: quien, botes: 0, saque: false, fase: 'juego', t: 0 });
    p.lado = (B.v - p.v) * -p.s >= -0.05 ? 1 : -1;   // de derecha o de revés
    p.act = act || (B.y > 1.75 ? 'alto' : 'golpe');
    p.at = 0.2;
    M.va = espera(P[1 - quien]);
  }
  const TXT = ['A LA RED', 'FUERA', 'PUNTO DEL RIVAL', '¡PUNTO!', 'DOBLE FALTA'], MAL = ['a la red', 'se ha ido fuera'];
  function punto(q, k) {   // lo decide este jugador: si hay otro en la pista, se le dice cómo queda
    if (M.fase === 'punto' || M.fase === 'fin') return;
    apuntaPunto(q, k);
    avisa(2, q, k, ...M.pts, ...M.jue, M.saca);
  }
  function apuntaPunto(q, k) {   // el punto es para q
    const txt = TXT[k];
    M.fase = 'punto';
    M.t = 0;
    M.falta = 0;
    cae.visible = false;
    M.pts[q]++;
    const [a, b] = M.pts, NOM = [0, 15, 30, 40];
    let sub = '';
    if (Math.max(a, b) >= 4 && Math.abs(a - b) >= 2) {   // juego
      M.jue[q]++;
      M.pts = [0, 0];
      M.saca = 1 - M.saca;
      sub = `juego para ${q ? 'el rival' : 'ti'} · ${M.jue[0]} - ${M.jue[1]}`;
      if (M.jue[q] >= 4) {
        M.fase = 'fin';
        suena('aplauso', 1.6);
        if (!q) R.score += 500;
        say(`${q ? 'HAS PERDIDO' : '¡HAS GANADO!'}<small>${M.jue[0]} - ${M.jue[1]} · enseguida empieza otro</small>`, q ? 'info' : 'clean', 4.5);
        return;
      }
    } else if (a >= 3 && b >= 3) sub = a === b ? 'iguales' : `ventaja ${a > b ? 'tuya' : 'del rival'}`;
    else sub = `${NOM[a]} - ${NOM[b]}`;
    if (!q) {
      R.score += 60;
      suena('aplauso', 0.7);
    }
    say(`${txt}<small>${sub}</small>`, q ? 'info' : 'clean', 1.9);
  }
  function aSacar() {
    const k = par(), q = M.saca;
    Object.assign(M, { fase: 'saque', t: 0, botes: 0, saque: true, va: null });
    P[q].u = P[q].s * (L + 0.35);
    P[q].v = -P[q].s * k * 1.1;
    P[1 - q].u = P[1 - q].s * (L + 0.9);
    P[1 - q].v = P[q].s * k * 2.7;   // en diagonal
    M.cruz = P[q].s * k;   // el lado del cuadro en el que tiene que botar
    for (const p of P) Object.assign(p, { act: '', at: 9, sp: 0 });
    S.tiro = null;
    S.busca = 0;
    if (!q) msg(M.falta ? 'SEGUNDO SAQUE' : 'SACAS TÚ: MANTÉN «SACAR» Y SUELTA', 2.4);
  }
  function saca(q, fuerza, lado) {   // fuerza: 0 a 1; por encima de 1 se va fuera
    const p = P[q], s = p.s;
    B.u = p.u - s * 0.35;
    B.v = p.v - s * 0.25;
    B.y = 2.55;
    let tu = -s * (4.3 + fuerza * 1.6), tv = M.cruz * clamp(2.05 + lado * 1.75, 0.35, 3.9);
    if (fuerza > 1.12) tu = -s * (SAQ + 0.5 + (fuerza - 1.12) * 6);
    tu += azar(0.3);
    tv += azar(0.25);
    vuela(tu, tv, 14 + 15 * Math.min(1, fuerza), 0.12);
    da(q, 'saque');
    M.saque = true;
    if (!q) golpeMio();
    suena('golpe', 1);
  }
  function falta(k, suya) {
    if (M.falta && !suya) {
      punto(1 - M.saca, 4);
      return;
    }
    if (!suya) avisa(3, k);
    M.falta = 1;
    M.fase = 'otra';
    M.t = 0;
    cae.visible = false;
    say(`FALTA<small>${MAL[k]}</small>`, 'info', 1.2);
  }
  function bota() {
    B.y = RB;
    suena('bote', clamp(-B.vy / 6, 0.2, 1));
    B.vy *= -0.74;
    B.vu *= 0.8;
    B.vv *= 0.8;
    if (M.fase !== 'juego') return;
    M.botes++;
    if (S.con && M.de === 0) {   // esta la juzga el otro
      M.saque = false;
      return;
    }
    const s = P[M.de].s, otro = 1 - M.de;
    if (M.botes === 1) {
      const su = B.u * s > 0, largo = Math.abs(B.u) > L + RB, ancho = Math.abs(B.v) > W + RB;
      if (M.saque) {
        const mal = su || Math.abs(B.u) > SAQ + RB || ancho || B.v * M.cruz < -RB;
        M.saque = false;
        if (mal) falta(su ? 0 : 1);
        else M.falta = 0;
      } else if (su || largo || ancho) punto(otro, su ? 0 : 1);
    } else punto(M.de, M.de ? 2 : 3);
  }
  function pelotaVa(dt) {
    for (let i = 0; i < 3; i++) {
      const d = dt / 3, u0 = B.u;
      B.vy -= G * d;
      B.u += B.vu * d;
      B.v += B.vv * d;
      B.y += B.vy * d;
      if (u0 * B.u < 0 && B.y < redH(B.v) && Math.abs(B.v) < WD + 0.4) {   // a la red
        B.u = Math.sign(u0) * 0.08;
        B.vu *= -0.08;
        B.vv *= 0.2;
        suena('red');
      }
      if (B.y < RB && B.vy < 0) {
        if (B.vy > -0.7) {
          B.y = RB;
          B.vy = 0;
          B.vu *= 0.97;
          B.vv *= 0.97;
        } else bota();
      }
      const [x, z] = [Math.abs(B.u), Math.abs(B.v)];   // la valla
      if (x > 17) B.vu = -Math.sign(B.u) * Math.abs(B.vu) * 0.3;
      if (z > 8.4) B.vv = -Math.sign(B.v) * Math.abs(B.vv) * 0.3;
    }
  }

  // =====================================================================================
  //  LOS DOS JUGADORES
  // =====================================================================================
  function mueve(p, du, dv, vel, dt) {   // hacia (du, dv), a esa velocidad
    const m = Math.hypot(du, dv);
    p.sp = Math.max(0, p.sp + clamp((m > 0.05 ? vel : 0) - p.sp, -18 * dt, 15 * dt));
    if (m > 0.05) {
      p.vu = du / m;
      p.vv = dv / m;
    }
    p.u = p.s * clamp(p.s * (p.u + p.vu * p.sp * dt), 0.7, 15.6);
    p.v = clamp(p.v + p.vv * p.sp * dt, -7, 7);
    // el cuerpo mira a la red y se gira un poco hacia donde corre
    const fr = p.s < 0 ? 0 : Math.PI, h = fr + clamp(angDiff(fr, Math.atan2(p.vv, p.vu)), -1.15, 1.15) * clamp(p.sp / 4, 0, 1) * (p.at < 0.6 ? 0.2 : 1);
    p.h += angDiff(p.h, h) * amort(dt, 9);
    p.gait += p.sp > 0.05 ? gaitRate(p.sp) * dt : 0;
    p.at += dt;
  }
  function apunta() {   // hacia dónde va el círculo izquierdo: arriba es la red
    const k = IN.kb, x = clamp(IN.L.x + (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), -1, 1);
    const y = clamp(IN.L.y + (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0), -1, 1);
    return { x, y, m: Math.min(1, Math.hypot(x, y)) };
  }
  const viene = q => M.fase === 'juego' && M.de !== q && !(M.saque && M.botes === 0) && B.u * P[q].s > 0.1;
  function yoGolpeo(q, cerca) {
    const bien = 1 - clamp(cerca / 1.9, 0, 1), err = (1 - bien) * 1.1, alto = B.y > 1.75;
    const x = q.m > 0.2 ? q.x : azar(0.35), y = q.m > 0.2 ? q.y : 0.15;
    if (S.que === 'globo') vuela(clamp(9.4 + y * 1.4, 7, L - 0.6) + azar(err), x * 3 + azar(err), 7.6, 2.4);
    else if (S.que === 'dejada') vuela(2.6 + azar(err), x * 2.9 + azar(err), 8.5, 0.22);
    else vuela(clamp(8.6 + y * 2, 5.5, L - 0.7) + azar(err), x * 3.35 + azar(err), alto ? 27 : 17 + 6 * bien, 0.18);
    da(0);
    golpeMio();
    S.busca = 0;
    suena('golpe', S.que === 'tiro' ? 1 : 0.5);
  }
  function yoVoy(p, q, dt) {
    S.busca -= dt;
    let du = q.y, dv = q.x, vel = 6.3 * Math.min(1, q.m * 1.15);
    const n = NIV[S.nivel], e = M.va;
    if (M.fase === 'saque') {
      if (M.saca === 0) {   // sacando, solo de lado
        du = 0;
        const k = -p.s * par(), v = p.v + dv * dt * 2;
        if (v * k < 0.25 || v * k > W) dv = 0;
        vel = Math.min(vel, 2);
      }
    } else if (M.fase === 'juego' && M.de === 1 && e) {
      const a = e.u - 0.45 - p.u, b = e.v - p.v - 0.45, d = Math.hypot(a, b);
      if (q.m < 0.15 && d > 0.15) {   // sin tocar el mando, va hacia la pelota (en difícil, no)
        du = a;
        dv = b;
        vel = 6.3 * n.ayuda * clamp(d, 0, 1);
      } else if (S.busca > 0 && d < 1.8 && d > 0.1) {   // al pegar, da el último paso
        du = du * 0.4 + a;
        dv = dv * 0.4 + b;
        vel = 6.6;
      }
    }
    mueve(p, du, dv, vel, dt);
    if (S.busca > 0 && viene(0)) {
      const d = Math.hypot(B.u - p.u, B.v - p.v), se_va = (B.u - p.u) * B.vu + (B.v - p.v) * B.vv > 0;
      if (d < 1.95 && B.y < 2.9 && (d < 0.85 || se_va)) yoGolpeo(q, d);
    }
  }
  function rival(p, dt) {
    const n = NIV[S.nivel], e = M.va;
    let du = 0, dv = 0, vel = 0;
    if (M.fase === 'juego' && M.de === 0 && e) {   // va a por ella
      du = e.u + 0.4 - p.u;
      dv = e.v - p.v;
      vel = n.v * clamp(Math.hypot(du, dv) * 2, 0, 1);
      const d = Math.hypot(B.u - p.u, B.v - p.v), se_va = (B.u - p.u) * B.vu + (B.v - p.v) * B.vv > 0;
      if (viene(1) && M.botes === 1 && d < 1.7 && B.y < 2.7 && (d < 0.8 || se_va) && p.at > 0.4) {
        const mal = Math.random() < n.falla + clamp(d - 0.9, 0, 1) * 0.22 + clamp(Math.abs(B.vu) - 15, 0, 12) * 0.008;
        const hueco = P[0].v > 0 ? -1 : 1, v = (Math.random() < n.sesgo ? hueco : -hueco) * (1.2 + Math.random() * 2);
        const corta = P[0].u < -11.5 && Math.random() < 0.08 + S.nivel * 0.04;
        if (mal) vuela(-(Math.random() < 0.55 ? L + 0.6 + Math.random() * 1.6 : 8), Math.random() < 0.5 ? v : hueco * (W + 0.7), n.t, 0.2);
        else if (corta) vuela(-2.8, v * 0.8, 9, 0.25);
        else vuela(-(7.2 + Math.random() * 3.4), v, n.t * (0.88 + Math.random() * 0.2), 0.3);
        da(1);
        suena('golpe', 0.7);
      }
    } else if (M.fase === 'juego') {   // vuelve al centro
      du = 12.4 - p.u;
      dv = P[0].v * -0.12 - p.v;
      vel = 3.4 * clamp(Math.hypot(du, dv), 0, 1);
    }
    mueve(p, du, dv, vel, dt);
  }
  function partido(dt) {
    M.t += dt;
    const sac = P[M.saca];
    if (M.fase === 'saque') {   // la pelota, en la mano o por el aire
      const k = M.saca && S.con ? clamp(S.tv / 0.7, 0, 1) : M.saca ? clamp((M.t - 0.9) / 0.75, 0, 1) : S.tiro == null ? 0 : clamp(S.tiro / 0.7, 0, 1);
      Object.assign(B, { u: sac.u - sac.s * 0.35, v: sac.v + sac.s * 0.2 * (1 - k), y: 1.15 + 2.1 * Math.sin(Math.min(1, k) * 1.9) * (k > 0 ? 1 : 0), vu: 0, vy: 0, vv: 0 });
      if (k > 0 && sac.act !== 'lanza') Object.assign(sac, { act: 'lanza', at: 0 });
      if (M.saca && !S.con && M.t > 1.65) saca(1, Math.random() < NIV[S.nivel].falla * 1.6 ? 1.3 : 0.3 + S.nivel * 0.2 + Math.random() * 0.2, azar(0.9));
    } else pelotaVa(dt * ritmo());
    if (M.fase === 'juego' && M.t > (S.con && !M.de ? 16 : 9)) punto(1 - M.de, 1);   // por si se queda en alguna parte
    if (M.fase === 'otra' && M.t > 1.3) aSacar();
    if (M.fase === 'punto' && M.t > 2) aSacar();
    if (M.fase === 'fin' && M.t > 4.6) nuevo();
  }
  function nuevo() {
    Object.assign(M, { pts: [0, 0], jue: [0, 0], saca: S.con && NET.id > S.con ? 1 : 0, falta: 0 });
    aSacar();
  }

  // =====================================================================================
  //  LOS DOS DE LA SALA. Lo que se manda (net): [pista, contra quién, si está lanzando la pelota, mi clave, la suya, nº de aviso, qué, datos...]
  //  Avisos: 1 un golpe (cómo sale la pelota), 2 un punto (y cómo queda el marcador), 3 una falta.
  //  La clave es nueva cada vez que se entra: así no se hace caso a lo de un partido de antes.
  // =====================================================================================
  const clave = () => 1 + Math.floor(Math.random() * 1e6), r3 = v => Math.round(v * 1000) / 1000;
  const nombre = id => String((NET.peers[id] && NET.peers[id].st || {}).n || 'el otro');
  function suyo(id) {   // lo que manda otro que está en esta misma pista
    const p = NET.peers[id], s = p && p.st;
    return s && s.p && s.te && s.te[0] === C0.n && performance.now() - p.seen < 6000 ? s.te : null;
  }
  function avisa(...a) {
    if (!S.con) return;
    S.ev = [++S.N, ...a];
    NET.sendT = 0;   // sale ya, sin esperar turno
  }
  const golpeMio = () => avisa(1, ...[B.u, B.y, B.v, B.vu, B.vy, B.vv].map(r3), M.saque ? 1 : 0, P[0].lado);
  const net = () => S.on ? [C0.n, S.con || '', S.tiro == null ? 0 : 1, S.tk, S.ctk, ...(S.con && S.ev || [0])] : null;
  // lo que tarda en llegar se disimula: la suya sale algo más deprisa y la tuya, al pasar la red, más despacio
  const ritmo = () => !S.con || M.fase !== 'juego' ? 1 : M.de ? M.t < 0.5 ? 1.3 : 1 : B.u > 0 ? 0.78 : 1;
  function cambia(id) {   // empieza contra otro (o, sin nadie, contra el del juego)
    Object.assign(S, { con: id, N: 0, ev: null, tc: 0, tv: 0, ctk: id ? suyo(id)[3] : 0 });
    if (!id) S.tk = clave();
    usa(C0.n, !!id && NET.id > id);
    P.forEach(p => { p.h = p.s < 0 ? 0 : Math.PI; });
    WK.look = null;
    huellas.length = 0;
    pon(mar.lastChild, id ? nombre(id).slice(0, 10) : 'Rival');
    nuevo();
  }
  function pareja(dt) {
    if (!S.con) {
      for (const id in NET.peers) {
        const q = suyo(id);
        if (!q || q[1] && q[1] !== NET.id) continue;
        cambia(id);
        say(`CONTRA ${esc(nombre(id).toUpperCase())}<small>${M.saca ? 'saca ' + esc(nombre(id)) : 'sacas tú'} · gana quien haga cuatro juegos</small>`, 'clean', 2.6);
        return;
      }
      return;
    }
    const q = suyo(S.con), ya = q && q[1] === NET.id;
    S.tc = ya ? 0 : S.tc + dt;
    if (!q || q[3] !== S.ctk || q[1] && !ya || S.tc > 6) {
      const n = nombre(S.con);
      cambia(null);
      say(`${esc(n.toUpperCase())} SE HA IDO<small>sigues contra el rival del juego</small>`, 'info', 2.4);
      return;
    }
    S.tv = q[2] && M.fase === 'saque' && M.saca ? S.tv + dt : 0;
    if (ya && q[4] === S.tk && q[5] > S.N) recibe(q.slice(5));
  }
  function recibe([n, que, ...d]) {
    S.N = n;
    if (que === 1) {
      if (M.fase === 'fin') nuevo();
      else if (M.fase === 'punto' || M.fase === 'otra') aSacar();
      Object.assign(B, { u: -d[0], y: d[1], v: -d[2], vu: -d[3], vy: d[4], vv: -d[5] });
      da(1, d[6] ? 'saque' : null);
      P[1].lado = d[7];
      if (d[6]) M.saque = true;
      else M.falta = 0;
      suena('golpe', 0.8);
    } else if (que === 2) {
      if (M.fase === 'fin') nuevo();
      apuntaPunto(1 - d[0], [0, 1, 3, 2, 4][d[1]]);
      Object.assign(M, { pts: [d[3], d[2]], jue: [d[5], d[4]], saca: 1 - d[6] });
    } else if (que === 3) falta(d[0], true);
  }
  function ajeno(dt) {   // el otro: donde lo pone la sala
    const p = P[1], o = NET.peers[S.con], dx = o.pos.x - C0.x, dz = o.pos.z - C0.z;
    p.u = Math.max(0.7, ce * dx + se * dz);
    p.v = -se * dx + ce * dz;
    p.at += dt;
  }
  const suelto = { s: 1, act: '', at: 9, lado: 1, sp: 0, gait: 0 }, prS = V3();
  function posa(V, st, t) {   // la postura de otro que está jugando (sala.js)
    const mio_ = S.on && S.con && NET.peers[S.con] && NET.peers[S.con].st === st, p = mio_ ? P[1] : suelto;
    p.sp = st.wk[0];
    p.gait = V.gait || 0;
    pose(p, V.h, t);
    if (mio_) prS.copy(pr);
  }

  // =====================================================================================
  //  LAS POSTURAS: encima de la de andar, el brazo de la raqueta (el derecho, B) y el otro
  // =====================================================================================
  const W_ = { ...STILL }, a3 = V3(), b3 = V3(), c3 = V3(), pr = V3(), q3 = new T.Quaternion(), X1 = V3(1, 0, 0), Y1 = V3(0, 1, 0);
  // cada golpe: [momento, mano derecha, codo derecho, hacia dónde apunta la raqueta]
  const GOL = {
    golpe: [[0, -0.6, 1.12, -0.32, -0.46, 1.16, -0.2, -0.55, 0.5, -0.65], [0.2, -0.5, 0.98, 0.42, -0.42, 1.08, 0.12, -0.95, 0.02, 0.3],
      [0.42, 0.24, 1.5, 0.34, -0.12, 1.36, 0.36, 0.5, 0.75, -0.3], [0.75, -0.24, 1.08, 0.34, -0.36, 1.08, 0.08, 0.2, 0.7, 0.65]],
    reves: [[0, 0.42, 1.08, -0.02, 0.04, 1.14, 0.2, 0.55, 0.45, -0.6], [0.2, 0.3, 1.0, 0.5, -0.02, 1.1, 0.32, 0.95, 0.02, 0.3],
      [0.42, -0.44, 1.48, 0.36, -0.36, 1.26, 0.12, -0.55, 0.75, -0.2], [0.75, -0.24, 1.08, 0.34, -0.36, 1.08, 0.08, 0.2, 0.7, 0.65]],
    alto: [[0, -0.32, 1.62, -0.2, -0.46, 1.5, 0, -0.1, 0.2, -1], [0.2, -0.16, 2.02, 0.3, -0.28, 1.74, 0.12, 0, 0.92, 0.35],
      [0.45, 0.18, 0.98, 0.4, -0.16, 1.18, 0.3, 0.3, -0.7, 0.5], [0.8, -0.24, 1.08, 0.34, -0.36, 1.08, 0.08, 0.2, 0.7, 0.65]],
  };
  GOL.saque = GOL.alto;
  function pose(p, h, t) {
    Object.assign(W_, { sp: p.sp, gait: p.gait, cr: 0.16 });
    poseWalk(W_, h, 'kite', t + p.s);
    const act = p.act === 'golpe' && p.lado < 0 ? 'reves' : p.act, K = GOL[act], k = p.at;
    // en guardia: la raqueta delante, con las dos manos
    let mano = a3.set(-0.24, 1.08, 0.34), codo = b3.set(-0.36, 1.08, 0.08);
    pr.set(0.2, 0.7, 0.65);
    let iz = 1;
    if (act === 'lanza') {   // el saque: una mano lanza la pelota y la otra va atrás
      const w = smooth(0, 0.6, k);
      mano.lerp(c3.set(-0.34, 1.6, -0.2), w);
      codo.lerp(c3.set(-0.48, 1.48, 0), w);
      pr.lerp(c3.set(-0.1, 0.3, -0.95), w).normalize();
      J.aF.set(0.18, lerp(1.1, 1.92, w), 0.36);
      J.eF.set(0.24, lerp(1.1, 1.62, w), 0.18);
      iz = 0;
    } else if (K && k < 0.75) {
      let i = 0;
      while (i < K.length - 2 && k > K[i + 1][0]) i++;
      const [A, Z] = [K[i], K[i + 1]], w = smooth(0, 1, clamp((k - A[0]) / (Z[0] - A[0]), 0, 1));
      mano.set(lerp(A[1], Z[1], w), lerp(A[2], Z[2], w), lerp(A[3], Z[3], w));
      codo.set(lerp(A[4], Z[4], w), lerp(A[5], Z[5], w), lerp(A[6], Z[6], w));
      pr.set(lerp(A[7], Z[7], w), lerp(A[8], Z[8], w), lerp(A[9], Z[9], w)).normalize();
      iz = act === 'reves' ? 1 : smooth(0.45, 0.75, k);
      if (iz < 1) {
        J.aF.lerp(c3.set(0.44, 1.2, 0.26), 0.8);
        J.eF.lerp(c3.set(0.36, 1.14, 0.06), 0.8);
      }
    }
    J.aB.copy(mano);
    J.eB.copy(codo);
    if (iz > 0) {   // la izquierda acompaña a la raqueta
      J.aF.lerp(c3.copy(mano).addScaledVector(pr, 0.12), iz);
      J.eF.lerp(c3.set(0.34, 1.08, 0.14), iz);
    }
    J.gB = 1;
    J.gF = iz > 0.5 ? 0.8 : 0.35;
  }
  function empuna(r, h, o, hacia = pr) {   // la raqueta, en la mano derecha
    r.visible = !!(h && h.knuckR);
    if (!r.visible) return;
    h.knuckR.getWorldPosition(r.position);
    o.getWorldQuaternion(q3);
    r.quaternion.setFromUnitVectors(Y1, hacia);
    Q1.setFromAxisAngle(X1, 0);
    r.quaternion.premultiply(q3).multiply(Q1);
  }
  let RV = null;   // el rival, con uno de los cuerpos del juego que no sea el tuyo
  function montaRival() {
    const k = ['kai', 'leo', 'nico'].find(q => q !== RIDER_NAME && RIDERS[q]);
    if (RV || !k) return;
    const h = setupHuman({ scene: T.SkeletonUtils.clone(RIDERS[k].sc) });
    if (!h) return;
    const o = new T.Group();
    o.add(h.root);
    scene.add(o);
    RV = { h, o };
  }
  function pintaRival(t) {
    const p = P[1];
    RV.o.position.set(...aMundo(p.u, p.v)).setY(Y);
    [RV.o.position.x, RV.o.position.z] = aMundo(p.u, p.v);
    RV.o.rotation.y = Math.PI / 2 - (p.h + AN);
    RV.o.updateMatrixWorld(true);
    pose(p, RV.h, t);
    poseHuman(RV.h, J);
    empuna(RQ[1], RV.h, RV.o);
  }

  // =====================================================================================
  //  LA PANTALLA DE ENTRADA Y LOS BOTONES
  // =====================================================================================
  const caja = document.createElement('div'), hud = $('hud'), bar = document.createElement('div'), mar = document.createElement('div'), bn = {};
  caja.className = 'capa';
  caja.id = 'tenis';
  caja.hidden = true;
  caja.innerHTML = `<div class="caja"><header><h2>Tenis</h2><button class="cx" aria-label="Cerrar">${ICO.svg('x')}</button></header>
    <div class="fNiv"><span>Rival</span><button>Fácil</button><button>Medio</button><button>Difícil</button></div>
    <p>Corre con el círculo y dale con <b>Golpear</b> cuando llegue la pelota. El círculo dice también adónde va: a un lado, al fondo o corta.
    Para sacar, mantén el botón y suéltalo con la barra casi llena. Gana quien haga antes cuatro juegos.
    Si otro de la sala entra en la misma pista, <b>jugáis uno contra otro</b>.</p>
    <button class="jugar">Jugar</button></div>`;
  $('destinos').after(caja);
  const niv = [...caja.querySelectorAll('.fNiv button')], guarda = 'beach-tenis-nivel';
  function ponNivel(n) {
    S.nivel = n;
    niv.forEach((b, i) => b.classList.toggle('on', i === n));
    try { localStorage.setItem(guarda, n); } catch { /* sin guardar */ }
  }
  niv.forEach((b, i) => { b.onclick = () => ponNivel(i); });
  let mio = 0;
  try { mio = clamp(Math.round(+(localStorage.getItem(guarda) ?? 0)) || 0, 0, 2); } catch { /* el fácil */ }
  ponNivel(mio);
  caja.querySelector('.cx').onclick = () => MENUS.cierra();
  caja.querySelector('.jugar').onclick = () => {
    MENUS.cierra();
    entra();
  };
  const abre = () => MENUS.abre('tenis');

  bar.id = 'tenB';
  mar.id = 'tenM';
  bar.hidden = mar.hidden = true;
  for (const [k, ic, tx] of [['corre', 'ball-tennis', 'Golpear'], ['pase', 'arrow-down', 'Dejada'], ['tiro', 'arrow-up', 'Globo']]) {
    const b = bn[k] = document.createElement('button');
    b.className = k;
    b.innerHTML = `${ICO.svg(ic)}<span>${tx}</span>`;
    bar.append(b);
  }
  mar.innerHTML = '<b class="bl">Tú</b><i>0</i><u>0 - 0</u><i>0</i><b class="ra">Rival</b>';
  hud.append(bar, mar);
  function pulsa(k, v) {   // corre es «Golpear», pase es «Dejada» y tiro es «Globo»: son los sitios de los botones del fútbol
    if (!S.on || GAME.paused) return;
    if (M.fase === 'saque' && M.saca === 0) {
      if (k !== 'corre') return;
      if (v) S.tiro = 0;
      else if (S.tiro != null) {
        const f = S.tiro / 0.95;
        S.tiro = null;
        saca(0, Math.max(0.15, f), apunta().x);
      }
      return;
    }
    if (!v) return;
    S.que = { corre: 'tiro', pase: 'dejada', tiro: 'globo' }[k];
    S.busca = 0.55;
    if (!(M.fase === 'juego' && M.de === 1)) Object.assign(P[0], P[0].at > 0.7 ? { act: 'golpe', at: 0, lado: 1 } : {});   // al aire
  }
  for (const k in bn) {
    const b = bn[k], off = () => {
      if (!b.classList.contains('on')) return;
      b.classList.remove('on');
      pulsa(k, false);
    };
    b.addEventListener('pointerdown', e => {
      e.preventDefault();
      b.classList.add('on');
      pulsa(k, true);
    });
    for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, off);
    b.addEventListener('contextmenu', e => e.preventDefault());
  }
  const TEC = { Space: 'corre', KeyE: 'pase', KeyQ: 'tiro' };
  addEventListener('keydown', e => { if (S.on && !e.repeat && TEC[e.code] && !e.target.closest?.('input')) pulsa(TEC[e.code], true); });
  addEventListener('keyup', e => { if (S.on && TEC[e.code]) pulsa(TEC[e.code], false); });
  function pantalla(v) {
    bar.hidden = mar.hidden = !v;
    hud.classList.toggle('fut', v);   // las mismas reglas de pantalla que el fútbol
    for (const b of Object.values(bn)) b.classList.remove('on');
  }

  // =====================================================================================
  //  ENTRAR, SALIR Y CADA FOTOGRAMA
  // =====================================================================================
  const puerta = () => nearestSpot(PU[C0.n][0] - 1.5, PU[C0.n][1], footOK, 40) || PU[C0.n];
  function entra() {
    if (!GAME.running || S.on) return;
    aca();
    const llena = n => Object.values(NET.peers).filter(p => p.st && p.st.p && p.st.te && p.st.te[0] === n && performance.now() - p.seen < 6000).length > 1;
    if (llena(C0.n)) {   // ya hay dos: a otra pista de al lado
      const n = C0.n === 3 ? -1 : [0, 2].find(q => !llena(q)) ?? -1;
      if (n < 0) {
        say('PISTA OCUPADA<small>ya están jugando dos</small>', 'info', 2.2);
        return;
      }
      usa(n);
      landAt(...puerta());
    }
    if (R.state !== 'walk' || WK.ph !== 'free' || Math.hypot(R.x - C0.x, R.z - C0.z) > 60) landAt(...puerta());
    Object.assign(S, { on: true, con: null, N: 0, ev: null, tk: clave(), ctk: 0, tv: 0 });
    qualVuelve();   // con la cámara mirando al suelo hay poco que dibujar: nítido otra vez
    Object.assign(WK, { near: false, car: false, item: null, ps: null, ns: null, press: true, pe: true, sp: 0, cr: 0, mix: 1 });
    setPh('tenis');
    WK.look = null;
    montaRival();
    cambia(null);
    if (!IS_MOBILE) say('TENIS<small>espacio golpea y saca, E dejada, Q globo</small>', 'clean', 2.6);
    pantalla(true);
  }
  function deja() {
    if (!S.on) return;
    S.on = false;
    S.con = null;
    qualVuelve();
    camera.near = cerca;
    camera.updateProjectionMatrix();
    M.fase = 'nada';
    for (const o of [pelota, estela, somb, cae, yoM, ...RQ]) o.visible = false;
    if (RV) RV.o.visible = false;
    pantalla(false);
  }
  function sal() {
    const q = puerta();
    deja();
    Object.assign(R, { x: q[0], z: q[1], y: groundH(...q), h: 0.2, v: 0 });
    Object.assign(WK, { sp: 0, press: true, pe: true, look: null, cy: 0.2, cp: 0.2, camT: 9 });
    setPh('free');
    say('FUERA DE LA PISTA', 'info', 1.4);
  }
  function llega(n = 1) {   // desde el mapa: a la puerta de la pista
    if (S.on) deja();
    usa(n);
    landAt(...puerta());
    WK.cy = R.h = AN;
    abre();
  }
  function paso(dt) {
    WK.t += dt;
    const p = P[0], q = apunta(), fuera = !!(IN.btn.exit || IN.kb.Enter), hit = fuera && !WK.pe && WK.t > 0.5;
    WK.pe = fuera;
    if (hit) {
      sal();
      return;
    }
    if (S.tiro != null) {
      S.tiro += dt;
      if (S.tiro > 1.4) pulsa('corre', false);   // se ha pasado de rosca: sale sola, y fuera
    }
    pareja(dt);
    yoVoy(p, q, dt);
    if (S.con) ajeno(dt);
    else rival(P[1], dt);
    partido(dt);
    lleva(p);
  }
  function lleva(p) {   // el jugador va donde su tenista: así el mapa y los demás lo ven en su sitio
    [R.x, R.z] = aMundo(p.u, p.v);
    Object.assign(R, { y: Y, h: p.h + AN, v: p.sp, turn: 0, yr: 0, yaw: Math.PI / 2 });
    Object.assign(WK, { sp: p.sp, gait: p.gait, cr: 0.1 });
    RIDER.pos.set(R.x, 0, R.z);
    RIDER.vel.set(0, 0, 0);
    RIDER.edge = 0;
    RIDER.state = 'walk';
  }
  function ponlo(t) {
    const dt = clamp(t - wkLast, 0, 0.05);
    wkLast = t;
    riderRoot.position.set(R.x, R.y, R.z);
    riderRoot.rotation.set(0, -R.h, 0);
    inner.position.y = -0.9;
    trick.rotation.set(0, 0, 0);
    body.rotation.y = Math.PI / 2;
    bodyLie(body, 0);
    riderRoot.updateMatrixWorld(true);
    if (HUMAN) pose(P[0], HUMAN, t);
    placeGear(dt);
    if (HUMAN) poseHuman(HUMAN, J);
    empuna(RQ[0], HUMAN, body);
  }
  const cu = V1, cl = V2, cerca = camera.near;
  let nc = 0;
  function camara(dt) {   // alta y detrás de ti, con la pista entera delante, como en la tele
    const p = P[0], v = camera.aspect < 1, u = Math.min(p.u, -12.4), alto_ = v ? 19 : 8.6, fov = v ? 55 : 41;
    const [x, z] = aMundo(u - (v ? 13.2 : 9.2), p.v * (v ? 0.45 : 0.3)), [a, b] = aMundo((v ? -3 : -4.4) + (u + 12.4) * 0.85, p.v * (v ? 0.35 : 0.2));
    cu.set(x, Y + alto_, z);
    cl.set(a, Y, b);
    if (!WK.look || CAM.pos.distanceTo(cu) > 30) {
      CAM.pos.copy(cu);
      WK.look = cl.clone();
    }
    CAM.pos.lerp(cu, amort(dt, 3.5));
    WK.look.lerp(cl, amort(dt, 3.5));
    camera.position.copy(CAM.pos);
    camera.lookAt(WK.look);
    // lo que queda entre la cámara y tú (la valla, los árboles) no se pinta
    const [m, n] = aMundo(u, 0);
    cl.copy(WK.look).sub(CAM.pos).normalize();
    nc = Math.max(2, (m - CAM.pos.x) * cl.x + (Y + 2 - CAM.pos.y) * cl.y + (n - CAM.pos.z) * cl.z - 0.8);
    const f = fov * Math.PI / 360;   // ni más que lo que se ve del suelo por abajo
    nc = Math.min(nc, (CAM.pos.y - Y) / Math.sin(Math.asin(clamp(-cl.y, 0.1, 1)) + f) * Math.cos(f) * 0.97);
    if (camera.fov !== fov || Math.abs(camera.near - nc) > 0.25) {
      camera.near = nc;
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  }
  const pon = (e, t) => { if (e.textContent !== String(t)) e.textContent = t; };
  function marcador() {
    const [, a, t, b] = mar.children, NOM = [0, 15, 30, 40], [x, y] = M.pts, ig = x >= 3 && y >= 3, mio_ = M.fase === 'saque' && !M.saca;
    $('spd').innerHTML = '<em>TENIS</em>';
    puntos();
    marca('', 'PISTAS DE TENIS');
    pon(a, M.jue[0]);
    pon(b, M.jue[1]);
    pon(t, ig ? (x === y ? 'Iguales' : x > y ? 'Ventaja' : 'Vent. rival') : `${NOM[x]} - ${NOM[y]}`);
    pon(bn.corre.lastChild, mio_ ? 'Sacar' : 'Golpear');
    for (const k of ['pase', 'tiro']) bn[k].classList.toggle('no', mio_);
    bn.corre.style.setProperty('--c', mio_ ? (S.tiro == null ? 0 : clamp(S.tiro / 0.95, 0, 1).toFixed(2)) : 1);
    bn.tiro.style.setProperty('--c', 0);
  }
  const bot = document.createElement('button');
  bot.id = 'bTen';
  bot.textContent = 'JUGAR AL TENIS';
  bot.addEventListener('click', abre);
  hud.append(bot);
  function deja_(gr) {   // la estela de la pelota, solo cuando va deprisa
    const v = M.fase === 'saque' ? 0 : Math.hypot(B.vu, B.vv);
    if (v > 4) huellas.unshift(pelota.position.clone());
    if (huellas.length > NE || v <= 4) huellas.pop();
    estela.visible = huellas.length > 1;
    for (let i = 0; i < NE; i++) {
      const h = huellas[i], k = h ? gr * (0.95 - i / NE * 0.8) : 0;
      E4.makeScale(k, k, k);
      if (h) E4.setPosition(h);
      estela.setMatrixAt(i, E4);
    }
    estela.instanceMatrix.needsUpdate = true;
  }
  let c = 0;
  function tick(dt, t) {
    if (S.on && (WK.ph !== 'tenis' || R.state !== 'walk' || !GAME.running)) deja();
    g.visible = PS.some(p => Math.hypot(camera.position.x - p.x, camera.position.z - p.z) < 420);
    if (c++ % 10 === 0) {
      aca();
      const ce_ = GAME.running && !S.on && R.state === 'walk' && WK.ph === 'free' && Math.hypot(R.x - C0.x, R.z - C0.z) < (C0.n === 3 ? 22 : 30);
      bot.style.display = ce_ && (C0.n === 3 ? COMPLEJO.enTenis : AVENIDA.libre)(R.x, R.z) ? 'block' : 'none';
    }
    if (!S.on) return;
    if (!RV) montaRival();
    if (RV) RV.o.visible = !S.con;
    if (S.con) {
      const V = NET.peers[S.con] && NET.peers[S.con].vis;
      if (V) empuna(RQ[1], V.h, V.bodyG, prS);
      else RQ[1].visible = false;
    } else if (RV) pintaRival(t);
    pelota.visible = somb.visible = yoM.visible = true;
    const [x, z] = aMundo(B.u, B.v), e = M.va, va = M.fase === 'juego' && M.de === 1 && e;
    pelota.position.set(x, Y + B.y, z);
    somb.position.set(x, Y + 0.02, z);
    const gr = Math.max(1.15, pelota.position.distanceTo(camera.position) * Math.tan(camera.fov * Math.PI / 360) * 0.27);   // en la pantalla, casi igual de grande cerca que lejos
    pelota.scale.setScalar(gr);
    somb.scale.setScalar(gr * 0.75);
    deja_(gr);
    yoM.position.set(R.x, Y + 0.015, R.z);
    cae.visible = !!va;
    if (va) {   // dónde darle: el aro se cierra según llega
      [cae.position.x, cae.position.z] = aMundo(e.u, e.v);
      cae.position.y = Y + 0.02;
      cae.scale.setScalar(1 + clamp(e.t - M.t, 0, 2) * 0.8);
    }
  }
  return { S, M, B, P, L, W, tick, entra, sal, llega, abre, paso, ponlo, camara, marcador, pulsa, saca, aMundo, nuevo, net, posa };
})();
window.__TEN = TENIS;
PLACES.push(['Tenis', ...TENIS.aMundo(-19.6, 0), () => TENIS.llega(1)]);
bigEl.querySelector('.bmP').insertAdjacentHTML('beforeend', `<button data-i="${PLACES.length - 1}">Tenis</button>`);
ACT.tenis = {   // su ficha (actividades.js)
  paso: TENIS.paso, pon: TENIS.ponlo, camara: TENIS.camara, marcador: TENIS.marcador, mando: 'MOVER', bajar: 'SALIR', accion: '', musica: 'pie', sinMaterial: true,
};
