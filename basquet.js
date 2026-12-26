'use strict';
// =====================================================================================
//  EL BÁSQUET: uno contra uno a media pista, en la roja del complejo (su sitio y sus canastas están en complejo.js). El primero que llega a 11:
//  de fuera del arco vale dos y de dentro, uno; quien encaja saca, y tras un rebote ganado al otro hay que salir del arco. También se puede tirar solo.
//
//  u va de una canasta a otra y v de lado a lado, en metros desde el centro. Los dos atacan la canasta de +u; tu derecha es +v.
//  B es la pelota (de verdad: tablero, aro y bote) y M, el partido: M.fase es 'bola' (la lleva M.de), 'tiro', 'suelta', 'coloca' o 'fin'.
//  Es solo de este jugador: los demás de la sala te ven correr por la pista, pero no ven la pelota.
// =====================================================================================
const BASQUET = (() => {
  const C0 = COMPLEJO.CAN, AN = C0.a, ce = Math.cos(AN), se = Math.sin(AN), Y = COMPLEJO.NIV - 0.045, G = 9.81, RB = 0.12;
  const AU = 12.33, AY = 3.05, AR = 0.235, TAB = 12.605, ARCO = 5.8, TOP = 5.1, META = 11;
  const aMundo = (u, v) => [C0.x + ce * u - se * v, C0.z + se * u + ce * v], V1 = V3(), V2 = V3(), v3 = V3();
  const lejos = (u, v) => Math.hypot(AU - u, v), azar = r => (Math.random() + Math.random() - 1) * r;

  // =====================================================================================
  //  LA PELOTA Y LAS REDES
  // =====================================================================================
  const piel = canvasTex(256, 128, c => {
    c.fillStyle = '#c8622a';
    c.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = `rgba(60,20,0,${(Math.random() * 0.2).toFixed(2)})`;
      c.fillRect(Math.random() * 256, Math.random() * 128, 2, 2);
    }
    c.strokeStyle = '#1d1512';
    c.lineWidth = 3;
    for (const x of [0, 64, 128, 192, 256]) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, 128);
      c.stroke();
    }
    c.beginPath();
    c.moveTo(0, 64);
    c.lineTo(256, 64);
    c.stroke();
  });
  const pelota = new T.Mesh(new T.SphereGeometry(RB, 20, 14), MAT(0xffffff, 0.75, 0, { map: piel }));
  pelota.frustumCulled = false;   // que ligero.js no la quite por pequeña
  const plano = (r0, r1, col, op) => {
    const m = new T.Mesh(r0 ? new T.RingGeometry(r0, r1, 32) : new T.CircleGeometry(r1, 24),
      new T.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -14, polygonOffsetUnits: -30 }));
    m.rotation.x = -Math.PI / 2;
    m.visible = false;
    scene.add(m);
    return m;
  };
  const somb = plano(0, 0.13, 0x000000, 0.4), yoM = plano(0.45, 0.53, 0xffffff, 0.6);
  pelota.castShadow = true;
  pelota.visible = false;
  scene.add(pelota);
  const cuerda = canvasTex(128, 64, c => {
    c.clearRect(0, 0, 128, 64);
    c.strokeStyle = '#fff';
    c.lineWidth = 2.4;
    for (let i = -64; i < 192; i += 16) for (const s of [1, -1]) {
      c.beginPath();
      c.moveTo(i, 0);
      c.lineTo(i + s * 64, 64);
      c.stroke();
    }
  });
  const RED = [-1, 1].map(s => {
    const g = new T.CylinderGeometry(AR, 0.15, 0.42, 16, 4, true), m = new T.Mesh(g, MAT(0xffffff, 0.8, 0, { map: cuerda, alphaTest: 0.35, side: T.DoubleSide })), [x, z] = aMundo(s * AU, 0);
    g.translate(0, -0.21, 0);
    m.position.set(x, Y + AY, z);
    scene.add(m);
    return m;
  });

  // =====================================================================================
  //  EL PARTIDO
  // =====================================================================================
  const NIV = [   // el rival: lo que corre, su puntería, lo que roba y tapa, y cuánto perdona tu tiro
    { v: 3.9, sig: 0.27, roba: 0.12, tapa: 0.12, ayuda: 0.5, piensa: 1.5 }, { v: 4.7, sig: 0.2, roba: 0.28, tapa: 0.3, ayuda: 0.75, piensa: 1 },
    { v: 5.4, sig: 0.14, roba: 0.5, tapa: 0.5, ayuda: 1, piensa: 0.6 }];
  const B = { u: 0, y: 1, v: 0, vu: 0, vy: 0, vv: 0 }, S = { on: false, solo: false, nivel: 0, tiro: null, red: 0, gira: 0, dentro: 0, intentos: 0 };
  const M = { fase: 'nada', t: 0, de: 0, ult: 0, limpia: false, pts: [0, 0], vale: 1, metida: false };
  const jug = s => ({ s, u: TOP, v: 0, sp: 0, h: 0, gait: 0, act: '', at: 9, y: 0, vy: 0, vu: 0, vv: 0, bote: 0, roto: 0, mu: 0, mv: 0, mt: 0 }), P = [jug(0), jug(1)];
  const suena = (q, k = 1) => {
    if (!GAME.running) return;
    if (q === 'bote') sfxThump(105, 0.24 * k, 0.09);
    else if (q === 'aro') {
      sfxThump(420, 0.2 * k, 0.16);
      sfxBurst(0.05, 2600, 700, 0.05 * k);
    } else if (q === 'tabla') sfxThump(170, 0.26 * k, 0.08);
    else if (q === 'red') sfxBurst(0.22, 3400, 1200, 0.13);
    else sfxBurst(0.9, 1500, 700, 0.08 * k);
  };
  const msg = (t, s = 1.4) => say(t, 'info', s);
  function coloca(de) {   // cada uno a su sitio, y saca de
    M.fase = 'coloca';
    M.t = 0;
    M.de = M.ult = de;
    M.limpia = M.metida = false;
    S.tiro = null;
    P[de].du = TOP;
    P[1 - de].du = TOP + 2.2;
    P[de].dv = P[1 - de].dv = 0;
  }
  function nuevo() {
    M.pts = [0, 0];
    S.dentro = S.intentos = 0;
    P.forEach(p => Object.assign(p, { u: TOP + 2.2 * p.s, v: 0, sp: 0, act: '', at: 9, y: 0, vy: 0, h: p.s ? Math.PI : 0, roto: 0 }));
    coloca(0);
    M.t = 1.2;
  }
  function coge(q) {
    const otra = q !== M.ult;
    M.de = q;
    M.fase = 'bola';
    M.t = 0;
    P[q].bote = 0;
    P[1].mt = 0;
    if (otra) {
      M.limpia = !S.solo && lejos(P[q].u, P[q].v) < ARCO + 0.1;
      if (!q && M.limpia) msg('¡TUYA!<small>sal del arco antes de tirar</small>', 1.8);
    }
    M.ult = q;
  }
  function sueltala(vu, vv, vy) {
    Object.assign(B, { vu, vv, vy });
    M.fase = 'suelta';
    M.t = 0;
  }
  // tira a canasta: largo y lado son lo que se desvía
  function tira(p, largo, lado) {
    const d = lejos(p.u, p.v), a = Math.atan2(-p.v, AU - p.u);
    M.vale = d > ARCO ? 2 : 1;
    Object.assign(B, { u: p.u + Math.cos(a) * 0.32, v: p.v + Math.sin(a) * 0.32, y: 2.12 + p.y });
    const tu = AU + Math.cos(a) * largo - Math.sin(a) * lado, tv = Math.sin(a) * largo + Math.cos(a) * lado, du = tu - B.u, dv = tv - B.v, D = Math.max(0.12, Math.hypot(du, dv));
    const an = D < 2 ? 1.22 : 0.93, h = AY - B.y, v = Math.sqrt(G * D * D / (2 * Math.cos(an) ** 2 * Math.max(0.12, D * Math.tan(an) - h)));
    B.vu = du / D * v * Math.cos(an);
    B.vv = dv / D * v * Math.cos(an);
    B.vy = v * Math.sin(an);
    M.fase = 'tiro';
    M.t = 0;
    M.metida = false;
    M.ult = p.s;
    if (!p.s) S.intentos++;
  }
  function canasta() {
    M.metida = true;
    B.vu *= 0.25;
    B.vv *= 0.25;
    B.vy *= 0.55;
    S.red = 1;
    suena('red');
    if (S.solo) {
      S.dentro++;
      return;
    }
    const q = M.ult;
    M.pts[q] += M.vale;
    if (M.pts[q] >= META) {
      M.fase = 'fin';
      M.t = 0;
      say(q ? 'GANA EL RIVAL<small>' + M.pts.join(' a ') + '</small>' : '¡HAS GANADO!<small>' + M.pts.join(' a ') + '</small>', q ? 'info' : 'clean', 3.2);
      suena('gente');
    } else say(q ? 'CANASTA DEL RIVAL' : M.vale > 1 ? '¡DE DOS!' : '¡CANASTA!', q ? 'info' : 'clean', 1.4);
  }
  function pelotaVa(dt) {
    const n = Math.max(1, Math.ceil(dt / 0.003)), d = dt / n;
    for (let i = 0; i < n; i++) {
      const y0 = B.y;
      B.vy -= G * d;
      B.u += B.vu * d;
      B.v += B.vv * d;
      B.y += B.vy * d;
      // el tablero
      if (Math.abs(B.v) < 0.96 && B.y > 2.8 && B.y < 4.03 && B.u + RB > TAB && B.u < TAB + 0.1 && B.vu > 0) {
        B.u = TAB - RB;
        B.vu *= -0.62;
        suena('tabla', clamp(-B.vu / 4, 0.3, 1));
      }
      // el aro: el punto más cercano de su círculo
      const a = B.u - AU, l = Math.hypot(a, B.v) || 1e-4, x = a - a / l * AR, z = B.v - B.v / l * AR, w = B.y - AY, q = Math.hypot(x, z, w);
      if (q < RB + 0.012) {
        const nx = x / q, nz = z / q, ny = w / q, k = B.vu * nx + B.vv * nz + B.vy * ny;
        if (k < 0) {
          B.vu -= 1.55 * k * nx;
          B.vv -= 1.55 * k * nz;
          B.vy -= 1.55 * k * ny;
          if (k < -0.6) suena('aro', clamp(-k / 4, 0.25, 1));
        }
        B.u += nx * (RB + 0.012 - q);
        B.v += nz * (RB + 0.012 - q);
        B.y += ny * (RB + 0.012 - q);
      }
      if (M.fase === 'tiro' && !M.metida && y0 >= AY - 0.02 && B.y < AY - 0.02 && l < AR - 0.02) canasta();
      if (B.y < RB && B.vy < 0) {
        B.y = RB;
        if (B.vy < -0.8) suena('bote', clamp(-B.vy / 6, 0.2, 1));
        B.vy = B.vy > -0.8 ? 0 : -0.74 * B.vy;
        B.vu *= 0.86;
        B.vv *= 0.86;
      }
    }
  }
  function partido(dt) {
    M.t += dt;
    const p = P[M.de];
    if (M.fase === 'bola') {
      const L = p.act === 'carga' || p.act === 'lanza';
      if (L) pega(p, 0.02, p.act === 'lanza' ? 2 + p.y : lerp(1.3, 1.72, smooth(0, 0.35, p.at)), 0.36);
      else {
        const v0 = p.bote;
        p.bote = (p.bote + dt / 0.56) % 1;
        if (v0 < 0.5 && p.bote >= 0.5) suena('bote', 0.7);
        const k = 1 - (1 - Math.abs(2 * p.bote - 1)) ** 2;
        pega(p, -0.33, RB + 0.8 * k, 0.4 + 0.05 * p.sp);
      }
      if (M.limpia && lejos(p.u, p.v) > ARCO + 0.15) {
        M.limpia = false;
        if (!M.de) msg('A POR LA CANASTA', 1);
      }
      if (M.limpia && M.de && p.act === 'carga') p.act = '';
      return;
    }
    pelotaVa(dt);
    if (M.fase === 'fin') {
      if (M.t > 4) nuevo();
      return;
    }
    if (M.fase === 'coloca') {
      const [a, b] = P;
      if ((M.t > 0.7 && [a, b].every(j => S.solo && j.s || Math.hypot(j.du - j.u, j.dv - j.v) < 0.35)) || M.t > 4) {
        M.ult = M.de;
        coge(M.de);
        P[1].t = 0;
        if (!S.solo) msg(M.de ? 'DEFIENDE' : 'TU BALÓN', 1);
      }
      return;
    }
    if (M.metida) {
      if (M.t > 1.7) coloca(S.solo ? 0 : 1 - M.ult);
      return;
    }
    if (M.fase === 'tiro' && B.vy < 0 && B.y < AY - 0.35) M.fase = 'suelta';
    if (Math.abs(B.v) > 6.9 || B.u > 14.6 || B.u < -3) {
      const q = S.solo ? 0 : 1 - M.ult;
      msg(S.solo ? 'OTRA VEZ' : q ? 'FUERA<small>saca el rival</small>' : 'FUERA<small>sacas tú</small>', 1.2);
      coloca(q);
      return;
    }
    if (M.fase === 'suelta' && M.t > 0.12 || M.fase === 'tiro' && M.t > 0.45 && B.vy < 0 && B.y < 2.9) {   // el rebote
      let m = 9, q = -1;
      for (const j of S.solo ? [P[0]] : P) {
        const d_ = Math.hypot(B.u - j.u, B.v - j.v);
        if (d_ < 0.85 && B.y < 2.2 + j.y && j.roto <= 0 && d_ < m) {
          m = d_;
          q = j.s;
        }
      }
      if (q >= 0) coge(q);
    }
  }
  const pega = (p, x, y, z) => {   // la pelota, en un sitio del cuerpo
    const c = Math.cos(p.h), s = Math.sin(p.h);
    Object.assign(B, { u: p.u + c * z + s * x, v: p.v + s * z - c * x, y, vu: 0, vv: 0, vy: 0 });
  };

  // =====================================================================================
  //  LOS DOS JUGADORES
  // =====================================================================================
  function mueve(p, du, dv, vel, mira, dt) {
    const m = Math.hypot(du, dv);
    if (p.roto > 0) {
      p.roto -= dt;
      vel *= 0.25;
    }
    if (p.y > 0 || p.vy > 0) {   // en el aire
      p.vy -= G * dt;
      p.y = Math.max(0, p.y + p.vy * dt);
      if (!p.y) p.vy = 0;
      vel *= 0.5;
    }
    p.sp = Math.max(0, p.sp + clamp((m > 0.05 ? vel : 0) - p.sp, -17 * dt, 13 * dt));
    if (m > 0.05) {
      p.vu += (du / m - p.vu) * amort(dt, 14);
      p.vv += (dv / m - p.vv) * amort(dt, 14);
    }
    p.u = clamp(p.u + p.vu * p.sp * dt, -1.6, 13.3);
    p.v = clamp(p.v + p.vv * p.sp * dt, -6.1, 6.1);
    p.h += angDiff(p.h, mira) * amort(dt, 10);
    p.gait += p.sp > 0.05 ? gaitRate(p.sp) * dt : 0;
    p.at += dt;
    if (p.act !== 'carga' && p.at > 0.8) p.act = '';
  }
  function separa() {   // no se atraviesan: el que defiende para al que entra
    const [a, b] = P, du = b.u - a.u, dv = b.v - a.v, d = Math.hypot(du, dv) || 0.01, q = (0.62 - d) / 2;
    if (S.solo || q <= 0) return;
    a.u -= du / d * q;
    a.v -= dv / d * q;
    b.u += du / d * q;
    b.v += dv / d * q;
  }
  const salta = (p, v = 3.1) => { if (!p.y) p.vy = v, p.y = 0.001; };
  const alAro = p => Math.atan2(-p.v, AU - p.u), hacia = (p, u, v) => Math.atan2(v - p.v, u - p.u);
  function apunta() {
    const k = IN.kb, x = clamp(IN.L.x + (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), -1, 1);
    const y = clamp(IN.L.y + (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0), -1, 1);
    return { x, y, m: Math.min(1, Math.hypot(x, y)) };
  }
  const mia = () => M.fase === 'bola' && M.de === 0;
  function yoVoy(p, q, dt) {
    let vel = (mia() ? 5 : 5.7) * Math.min(1, q.m * 1.15), du = q.y, dv = q.x;
    if (M.fase === 'coloca') {
      du = p.du - p.u;
      dv = p.dv - p.v;
      vel = Math.min(4.6, Math.hypot(du, dv) * 4);
    }
    if (p.act === 'carga') vel *= 0.3;
    if (M.fase === 'fin') vel = 0;
    let mira = alAro(p);
    if (mia()) mira = p.act === 'carga' || p.act === 'lanza' || q.m < 0.2 ? mira : Math.atan2(dv, du);
    else if (M.fase === 'bola' || M.fase === 'coloca') mira = S.solo ? mira : hacia(p, P[1].u, P[1].v);
    else mira = hacia(p, B.u, B.v);
    mueve(p, du, dv, vel, mira, dt);
    if (p.act === 'lanza' && M.fase === 'bola' && M.de === 0 && p.at > 0.2) sueltaTiro(p);
  }
  function sueltaTiro(p) {
    const n = NIV[S.nivel], d = lejos(p.u, p.v), f = p.f - 0.8, r = P[1], enc = S.solo ? 9 : Math.hypot(r.u - p.u, r.v - p.v);
    const presion = clamp(1.7 - enc, 0, 1), sig = (0.05 + 0.014 * d + 0.12 * presion) * n.ayuda;
    if (enc < 1.35 && Math.random() < n.tapa * (r.y > 0.15 ? 1.3 : 0.25)) {   // tapón
      pega(p, 0, 2.2 + p.y, 0.4);
      sueltala(-1.5 + azar(2), azar(4), 1.5);
      M.ult = 1;
      suena('tabla');
      msg('¡TAPÓN!', 1.1);
      return;
    }
    const pasa = Math.abs(f) < 0.09 ? 0 : (f - Math.sign(f) * 0.09) * (1.5 + d * 0.12);
    tira(p, pasa + azar(sig), azar(sig));
    if (!pasa) msg('PERFECTO', 0.7);
  }
  function rival(p, dt) {
    if (S.solo) return;
    const n = NIV[S.nivel], yo = P[0], d = Math.hypot(yo.u - p.u, yo.v - p.v);
    let u = p.u, v = p.v, vel = n.v, mira = hacia(p, yo.u, yo.v);
    if (M.fase === 'coloca') {
      u = p.du;
      v = p.dv;
      if (!M.de) mira = hacia(p, P[0].u, P[0].v);
    } else if (M.fase === 'fin') vel = 0;
    else if (M.fase === 'bola' && M.de === 0) {   // defiende: entre tú y la canasta
      const a = alAro(yo), D = lejos(yo.u, yo.v), k = Math.min(M.limpia ? 2.4 : D > 7.5 ? 1.9 : 1.15, D * 0.6);
      u = yo.u + Math.cos(a) * k;
      v = yo.v + Math.sin(a) * k;
      if (yo.act === 'lanza' && d < 1.9 && !p.y && Math.random() < dt * (4 + 14 * n.tapa)) salta(p);
      if (yo.act !== 'lanza' && d < 1 && p.at > 1.1 && Math.random() < dt * n.roba) {
        Object.assign(p, { act: 'roba', at: 0 });
        if (Math.random() < 0.55) {
          coge(1);
          yo.act = '';
          S.tiro = null;
          msg('TE LA HA ROBADO', 1.2);
          return;
        }
      }
    } else if (M.fase === 'bola') {   // ataca
      p.mt -= dt;
      const D = lejos(p.u, p.v);
      if (M.limpia) {
        const a = Math.atan2(p.v, p.u - AU);
        u = AU + Math.cos(a) * (ARCO + 0.9);
        v = clamp(Math.sin(a) * (ARCO + 0.9), -5.5, 5.5);
      } else if (p.act === 'carga') {
        vel = 0;
        if (p.at > 0.42) {
          Object.assign(p, { act: 'lanza', at: 0 });
          salta(p, 2.6);
        }
      } else if (p.act === 'lanza') {
        vel = 0;
        if (p.at > 0.2) {
          if (d < 1.55 && yo.y > 0.12) {   // se la has tapado
            pega(p, 0, 2.2 + p.y, 0.4);
            sueltala(-2 + azar(2), azar(4), 1.5);
            M.ult = 0;
            suena('tabla');
            say('¡TAPÓN!', 'clean', 1.2);
          } else {
            const g = n.sig * (0.45 + D * 0.085) + 0.16 * clamp(1.6 - d, 0, 1);
            tira(p, azar(g * 1.5), azar(g));
          }
          mueve(p, 0, 0, 0, alAro(p), dt);
          return;
        }
      } else {
        if (p.mt <= 0) {   // elige: entrar por un lado o parar y tirar
          p.mt = n.piensa * (0.5 + Math.random());
          const abierto = d > 1.7, cerca = D < 2.6;
          if ((abierto && D < 7 || cerca || M.t > 7) && Math.random() < (cerca ? 0.95 : 0.7)) Object.assign(p, { act: 'carga', at: 0 });
          else {
            const k = Math.random() < 0.6 ? 1.6 : 4.5, s = Math.random() < 0.5 ? -1 : 1;
            p.mu = AU - k * Math.random() - 0.7;
            p.mv = s * (0.8 + Math.random() * k);
          }
        }
        u = p.mu;
        v = p.mv;
        const l = Math.hypot(u - p.u, v - p.v) || 1, x = (yo.u - p.u) * (u - p.u) / l + (yo.v - p.v) * (v - p.v) / l;
        if (d < 1.2 && x > 0.4) {   // te rodea
          const s = (yo.v - p.v) * (u - p.u) - (yo.u - p.u) * (v - p.v) > 0 ? -1 : 1, a = hacia(p, u, v) + s * 1.05;
          u = p.u + Math.cos(a) * 2;
          v = p.v + Math.sin(a) * 2;
        }
      }
      vel *= 0.92;
      mira = p.act === 'carga' || p.act === 'lanza' || Math.hypot(u - p.u, v - p.v) < 0.4 ? alAro(p) : hacia(p, u, v);
    } else if (!M.metida) {   // al rebote
      const t = clamp((B.vy + Math.sqrt(Math.max(0, B.vy * B.vy + 2 * G * (B.y - 1.6)))) / G, 0, 1.2);
      u = clamp(B.u + B.vu * t, 0, 13);
      v = clamp(B.v + B.vv * t, -6, 6);
      mira = hacia(p, B.u, B.v);
      vel *= M.t < 0.4 ? 0.4 : 0.9;
      if (Math.hypot(B.u - p.u, B.v - p.v) < 0.9 && B.vy < 0 && B.y > 2.4 && B.y < 3 && Math.random() < dt * 12) salta(p);
    }
    const x = u - p.u, z = v - p.v, l = Math.hypot(x, z);
    mueve(p, x, z, l < 0.12 ? 0 : Math.min(vel, l * 5), mira, dt);
  }

  // =====================================================================================
  //  LAS POSTURAS
  // =====================================================================================
  const W_ = { ...STILL }, pone = (p, x, y, z, k = 1) => p.lerp(v3.set(x, y, z), k);
  function pose(p, h, t) {
    const lleva = M.fase === 'bola' && M.de === p.s, def = M.fase === 'bola' && !lleva && !S.solo, carga = p.act === 'carga', lanza = p.act === 'lanza';
    Object.assign(W_, { sp: p.sp, gait: p.gait, cr: carga ? 0.34 * smooth(0, 0.3, p.at) : def ? 0.24 : lleva ? 0.16 : 0.06 });
    poseWalk(W_, h, 'kite', t + p.s);
    J.gF = J.gB = 0.25;
    if (carga) {   // la pelota, de la cintura a la frente
      const y = lerp(1.3, 1.72, smooth(0, 0.35, p.at)) - 0.1, k = smooth(0, 0.15, p.at);
      pone(J.aB, -0.1, y - 0.04, 0.3, k);
      pone(J.eB, -0.34, y - 0.26, 0.24, k);
      pone(J.aF, 0.15, y + 0.04, 0.36, k);
      pone(J.eF, 0.34, y - 0.24, 0.24, k);
    } else if (lanza && p.at < 0.8) {   // el brazo arriba y la muñeca rota
      const k = smooth(0, 0.2, p.at), b = 1 - smooth(0.5, 0.8, p.at);
      pone(J.aB, -0.12, lerp(1.7, 2.02, k), 0.3 + 0.1 * smooth(0.18, 0.3, p.at), b);
      pone(J.eB, -0.2, lerp(1.5, 1.74, k), 0.24, b);
      pone(J.aF, 0.2, lerp(1.7, 1.8, k), 0.28, b);
      pone(J.eF, 0.3, 1.52, 0.2, b);
      if (p.y > 0) for (const [F, To] of [[J.fF, J.toeF], [J.fB, J.toeB]]) {   // las puntas, hacia abajo
        F.z -= 0.06;
        To.y -= 0.1;
      }
    } else if (p.act === 'roba' && p.at < 0.45) {
      const k = Math.sin(Math.PI * p.at / 0.45);
      pone(J.aB, -0.08, 0.95, 0.72, k);
      pone(J.eB, -0.26, 1.1, 0.4, k);
    } else if (p.y > 0.02) {   // salta con los brazos arriba
      for (const [A, E, s] of [[J.aF, J.eF, 1], [J.aB, J.eB, -1]]) {
        pone(A, s * 0.17, 2.06, 0.18, 0.95);
        pone(E, s * 0.25, 1.75, 0.12, 0.95);
      }
    } else if (lleva) {   // la bota con la derecha
      const y = Math.max(0.86, RB + 0.8 * (1 - (1 - Math.abs(2 * p.bote - 1)) ** 2) + 0.12);
      pone(J.aB, -0.33, y, 0.34, 0.95);
      pone(J.eB, -0.42, 1.12, 0.06, 0.95);
      pone(J.aF, 0.42, 1.08, 0.3, 0.75);
      pone(J.eF, 0.42, 1.12, 0.04, 0.75);
    } else if (def) {
      const o = 0.05 * Math.sin(t * 5);
      pone(J.aB, -0.6, 1.3 + o, 0.36, 0.9);
      pone(J.eB, -0.48, 1.16, 0.1, 0.9);
      pone(J.aF, 0.6, 1.16 - o, 0.4, 0.9);
      pone(J.eF, 0.48, 1.1, 0.12, 0.9);
    }
  }
  let RV = null;   // el rival, con uno de los cuerpos del juego que no sea el tuyo
  function montaRival() {
    const k = ['leo', 'nico', 'kai'].find(q => q !== RIDER_NAME && RIDERS[q]);
    if (RV || !k) return;
    const h = setupHuman({ scene: T.SkeletonUtils.clone(RIDERS[k].sc) });
    if (!h) return;
    const o = new T.Group();
    o.add(h.root);
    scene.add(o);
    RV = { h, o };
  }
  function pintaRival(t) {
    const p = P[1], [x, z] = aMundo(p.u, p.v);
    RV.o.position.set(x, Y + p.y, z);
    RV.o.rotation.y = Math.PI / 2 - (p.h + AN);
    RV.o.updateMatrixWorld(true);
    pose(p, RV.h, t);
    poseHuman(RV.h, J);
  }

  // =====================================================================================
  //  LA PANTALLA DE ENTRADA Y LOS BOTONES
  // =====================================================================================
  const caja = document.createElement('div'), hud = $('hud'), bar = document.createElement('div'), mar = document.createElement('div'), bn = {};
  caja.className = 'capa';
  caja.id = 'basquet';
  caja.hidden = true;
  caja.innerHTML = `<div class="caja"><header><h2>Básquet</h2><button class="cx" aria-label="Cerrar">${ICO.svg('x')}</button></header>
    <div class="fNiv"><span>Rival</span><button>Fácil</button><button>Medio</button><button>Difícil</button></div>
    <p>Uno contra uno, a ${META}. Mantén <b>Tirar</b> y suéltalo con el botón casi lleno. Desde fuera del arco vale dos.
    Cuando la tenga el rival, <b>Saltar</b> tapa su tiro y <b>Robar</b> se la quita. Si coges su rebote, sal del arco antes de tirar.</p>
    <button class="jugar">Jugar un partido</button><button class="jugar solo">Tirar solo</button></div>`;
  $('destinos').after(caja);
  const niv = [...caja.querySelectorAll('.fNiv button')], guarda = 'beach-basquet-nivel';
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
  for (const b of caja.querySelectorAll('.jugar')) b.onclick = () => {
    MENUS.cierra();
    entra(b.classList.contains('solo'));
  };
  const abre = () => MENUS.abre('basquet');

  bar.id = 'basB';
  mar.id = 'basM';
  bar.hidden = mar.hidden = true;
  for (const [k, ic, tx] of [['corre', 'ball-basketball', 'Tirar'], ['pase', 'hand-grab', 'Robar']]) {
    const b = bn[k] = document.createElement('button');
    b.className = k;
    b.innerHTML = `${ICO.svg(ic)}<span>${tx}</span>`;
    bar.append(b);
  }
  mar.innerHTML = '<b class="bl">Tú</b><i>0</i><u>a 11</u><i>0</i><b class="ra">Rival</b>';
  hud.append(bar, mar);
  function pulsa(k, v) {   // corre es «Tirar» o «Saltar» y pase es «Robar»
    if (!S.on || GAME.paused) return;
    const p = P[0], r = P[1];
    if (k === 'pase') {
      if (!v || S.solo || mia() || p.at < 0.7 || p.y) return;
      Object.assign(p, { act: 'roba', at: 0 });
      if (M.fase !== 'bola') return;
      const d = Math.hypot(r.u - p.u, r.v - p.v), baja = r.act !== 'carga' && r.act !== 'lanza' && r.bote > 0.15 && r.bote < 0.85;
      if (d < 1.4 && Math.random() < (baja ? 0.62 : 0.2) - 0.12 * S.nivel) {
        coge(0);
        r.act = '';
        r.roto = 0.6;
        say('¡ROBADA!', 'clean', 1);
      } else p.roto = 0.45;
      return;
    }
    if (!mia()) {
      if (v && (M.fase === 'bola' || M.fase === 'suelta' || M.fase === 'tiro')) salta(p);
      return;
    }
    if (v) {
      if (M.limpia) {
        msg('SAL DEL ARCO', 1);
        return;
      }
      if (p.act === 'lanza') return;
      S.tiro = 0;
      Object.assign(p, { act: 'carga', at: 0 });
    } else if (S.tiro != null) {
      Object.assign(p, { act: 'lanza', at: 0, f: S.tiro / 0.95 });
      S.tiro = null;
      salta(p, 2.7);
    }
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
  const TEC = { Space: 'corre', KeyE: 'pase' };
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
  const lado = () => nearestSpot(...aMundo(-1.5, 0), footOK, 40) || aMundo(-1.5, 0);
  function entra(solo = false) {
    if (!GAME.running || S.on) return;
    if (R.state !== 'walk' || WK.ph !== 'free' || Math.hypot(R.x - C0.x, R.z - C0.z) > 60) landAt(...lado());
    S.on = true;
    S.solo = solo;
    S.tiro = null;
    Object.assign(WK, { near: false, car: false, item: null, ps: null, ns: null, press: true, pe: true, sp: 0, cr: 0, mix: 1 });
    setPh('basquet');
    WK.look = null;
    montaRival();
    nuevo();
    if (!IS_MOBILE) say('BÁSQUET<small>espacio tira y salta, E roba</small>', 'clean', 2.6);
    pantalla(true);
  }
  function deja() {
    if (!S.on) return;
    S.on = false;
    M.fase = 'nada';
    for (const o of [pelota, somb, yoM]) o.visible = false;
    if (RV) RV.o.visible = false;
    pantalla(false);
  }
  function sal() {
    const q = lado();
    deja();
    Object.assign(R, { x: q[0], z: q[1], y: groundH(...q), h: AN, v: 0 });
    Object.assign(WK, { sp: 0, press: true, pe: true, look: null, cy: AN, cp: 0.2, camT: 9 });
    setPh('free');
    say('FUERA DE LA PISTA', 'info', 1.4);
  }
  function llega() {   // desde el mapa
    if (S.on) deja();
    landAt(...lado());
    WK.cy = R.h = AN;
    abre();
  }
  function paso(dt) {
    WK.t += dt;
    const p = P[0], fuera = !!(IN.btn.exit || IN.kb.Enter), hit = fuera && !WK.pe && WK.t > 0.5;
    WK.pe = fuera;
    if (hit) {
      sal();
      return;
    }
    if (S.tiro != null) {
      S.tiro += dt;
      if (S.tiro > 1.35 || !mia()) pulsa('corre', false);
    }
    yoVoy(p, apunta(), dt);
    rival(P[1], dt);
    separa();
    partido(dt);
    [R.x, R.z] = aMundo(p.u, p.v);   // el jugador va donde está jugando: así el mapa y los demás lo ven en su sitio
    Object.assign(R, { y: Y + p.y, h: p.h + AN, v: p.sp, turn: 0, yr: 0, yaw: Math.PI / 2 });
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
  }
  function camara(dt) {   // detrás de ti, mirando siempre a la canasta
    const p = P[0], v = camera.aspect < 1, fov = v ? 66 : 50, D = v ? 6.6 : 5.6, u = Math.min(p.u, 10.4);
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    const [x, z] = aMundo(u - D, p.v * 0.8), [a, b] = aMundo(AU, p.v * 0.25);
    V1.set(x, Y + (v ? 3.9 : 3.3), z);
    V2.set(a, Y + (v ? 1.6 : 1.9), b);
    if (!WK.look || CAM.pos.distanceTo(V1) > 30) {
      CAM.pos.copy(V1);
      WK.look = V2.clone();
    }
    CAM.pos.lerp(V1, amort(dt, 4.5));
    WK.look.lerp(V2, amort(dt, 5));
    camera.position.copy(CAM.pos);
    camera.lookAt(WK.look);
  }
  const pon = (e, t) => { if (e.textContent !== String(t)) e.textContent = t; };
  function marcador() {
    const [yo, a, t, b, el] = mar.children;
    $('spd').innerHTML = '<em>BÁSQUET</em>';
    puntos();
    marca('', 'PISTA DE BÁSQUET');
    pon(yo, S.solo ? 'Dentro' : 'Tú');
    pon(el, S.solo ? 'Tiros' : 'Rival');
    pon(a, S.solo ? S.dentro : M.pts[0]);
    pon(b, S.solo ? S.intentos : M.pts[1]);
    pon(t, S.solo ? 'de' : 'a ' + META);
    pon(bn.corre.lastChild, mia() ? 'Tirar' : 'Saltar');
    bn.pase.classList.toggle('no', S.solo || mia());
    bn.corre.style.setProperty('--c', mia() ? (S.tiro == null ? 0 : clamp(S.tiro / 0.95, 0, 1).toFixed(2)) : 1);
  }
  const bot = document.createElement('button');
  bot.id = 'bBas';
  bot.textContent = 'JUGAR AL BÁSQUET';
  bot.addEventListener('click', abre);
  hud.append(bot);
  let c = 0;
  function tick(dt, t) {
    if (S.on && (WK.ph !== 'basquet' || R.state !== 'walk' || !GAME.running)) deja();
    const ve = Math.hypot(camera.position.x - C0.x, camera.position.z - C0.z) < 160;
    S.red = Math.max(0, S.red - dt * 1.6);
    for (const m of RED) m.visible = ve;
    RED[1].scale.set(1 + 0.12 * S.red * Math.sin(t * 22), 1 + 0.28 * S.red * Math.sin(t * 17), 1 + 0.12 * S.red * Math.sin(t * 19));
    if (c++ % 10 === 0) {
      const ce_ = GAME.running && !S.on && R.state === 'walk' && WK.ph === 'free' && COMPLEJO.enBasquet(R.x, R.z);
      bot.style.display = ce_ ? 'block' : 'none';
    }
    if (!S.on) return;
    if (!RV) montaRival();
    if (RV) {
      RV.o.visible = !S.solo;
      if (!S.solo) pintaRival(t);
    }
    pelota.visible = somb.visible = yoM.visible = true;
    const [x, z] = aMundo(B.u, B.v);
    pelota.position.set(x, Y + B.y, z);
    S.gira += dt * (M.fase === 'bola' ? 3 : 9);
    pelota.rotation.set(-se * S.gira, 0, -ce * S.gira);
    somb.position.set(x, Y + 0.03, z);
    yoM.position.set(R.x, Y + 0.025, R.z);
  }
  return { S, M, B, P, NIV, tick, entra, sal, llega, abre, paso, ponlo, camara, marcador, pulsa, aMundo, nuevo };
})();
window.__BAS = BASQUET;
PLACES.push(['Básquet', ...BASQUET.aMundo(-1.5, 0), BASQUET.llega], ['Piscina', 494, 241.2, COMPLEJO.llega]);
bigEl.querySelector('.bmP').insertAdjacentHTML('beforeend', [2, 1].map(k => `<button data-i="${PLACES.length - k}">${PLACES[PLACES.length - k][0]}</button>`).join(''));
ACT.basquet = {   // su ficha (actividades.js)
  paso: BASQUET.paso, pon: BASQUET.ponlo, camara: BASQUET.camara, marcador: BASQUET.marcador, mando: 'MOVER', bajar: 'SALIR', accion: '', musica: 'pie', sinMaterial: true,
};
