'use strict';
// =====================================================================================
//  LA CUCAÑA DE LA DÁRSENA: un palo largo y engrasado que sale del muelle por encima del agua, con una bandera en la punta.
//    Siempre hay gente jugando, por turnos: corren por el palo, resbalan, caen al agua, salen por la escala y vuelven a la cola. Su turno sale de
//    la hora, así que todos los jugadores ven a los mismos haciendo lo mismo.
//    Tú: el botón naranja junto al palo te coloca enfrente. CORRER para coger carrerilla y subirte, el círculo izquierdo para no perder el
//    equilibrio y SALTAR para tirarte de cabeza a por la bandera, también cuando ya te estás cayendo. Si la coges, ganas.
//  El palo va por donde lo marcó el dueño del juego sobre la foto aérea. Metros a lo largo del palo: d, desde el muelle (0) hasta la punta (L).
// =====================================================================================
const CUCANA = (() => {
  const { Y, az } = ESPIGON, L = 14.5, A = 0.3176, C = Math.cos(A), S_ = Math.sin(A), B = [1862.53, 50.5], GR = 0.2, SUBE = 0.115;
  const alto = d => Y + 0.62 + d * SUBE, en = (d, v = 0) => [B[0] + C * d - S_ * v, B[1] + S_ * d + C * v];   // v: a la derecha del palo
  const g = new T.Group();
  world.add(g);
  const S = { f: 0, d: 0, v: 0, b: 0, vb: 0, y: 0, vy: 0, t: 0, th: 0, lat: 0, mano: 0, gana: false, n: 0, dicho: false };
  try { S.n = +localStorage.getItem('beach-cucana') || 0; } catch (e) { S.n = 0; }

  // =====================================================================================
  //  EL PALO, SU CABALLETE, LA ESCALA Y LA BANDERA
  // =====================================================================================
  {
    const mad = canvasTex(256, 512, (c, w, h) => {   // madera vieja, oscura de grasa
      c.fillStyle = '#6b4a2e';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 260; i++) {
        const x = az(i, 71) * w, a = 0.08 + 0.22 * az(i, 72);
        c.strokeStyle = az(i, 73) < 0.55 ? `rgba(38,22,10,${a})` : `rgba(190,142,92,${a})`;
        c.lineWidth = 0.6 + 2.4 * az(i, 74);
        c.beginPath();
        c.moveTo(x, 0);
        c.bezierCurveTo(x + 10 * (az(i, 75) - 0.5), h * 0.3, x + 14 * (az(i, 76) - 0.5), h * 0.7, x, h);
        c.stroke();
      }
      for (let i = 0; i < 9; i++) {   // los nudos
        const x = az(i, 77) * w, y = az(i, 78) * h;
        for (let r = 9; r > 1; r -= 2) {
          c.strokeStyle = `rgba(30,16,8,${0.75 - r * 0.06})`;
          c.beginPath();
          c.ellipse(x, y, r * 0.7, r * 1.5, 0, 0, TAU);
          c.stroke();
        }
      }
      for (let i = 0; i < 46; i++) {   // los pegotes de grasa, restregados
        const x = az(i, 141) * w, y = az(i, 142) * h, r = 5 + 20 * az(i, 143), G = c.createRadialGradient(x, y, 0, x, y, r);
        G.addColorStop(0, `rgba(236,214,150,${0.28 + 0.4 * az(i, 144)})`);
        G.addColorStop(0.6, 'rgba(214,186,118,.2)');
        G.addColorStop(1, 'rgba(214,186,118,0)');
        c.fillStyle = G;
        c.save();
        c.translate(x, y);
        c.scale(0.7, 2.6);
        c.translate(-x, -y);
        c.fillRect(x - r, y - r, r * 2, r * 2);
        c.restore();
      }
    }, { repeat: true });
    const q = new T.CylinderGeometry(GR * 0.78, GR * 1.08, L, 20, 30), p = q.attributes.position;
    for (let i = 0; i < p.count; i++) {   // el tronco no es recto ni redondo del todo
      const y = p.getY(i) / L, a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.05 * Math.sin(a * 3 + y * 9) + 0.03 * Math.sin(y * 41);
      p.setXYZ(i, p.getX(i) * k + 0.05 * Math.sin(y * 5), p.getY(i), p.getZ(i) * k);
    }
    q.computeVertexNormals();
    mad.repeat.set(2, 5);
    const palo = new T.Mesh(q, new T.MeshPhysicalMaterial({ map: mad, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.5 }));
    const [x, z] = en(L / 2);
    palo.position.set(x, alto(L / 2) - GR, z);
    palo.quaternion.setFromUnitVectors(UP, V3(C, SUBE, S_).normalize());
    palo.castShadow = palo.receiveShadow = true;
    g.add(palo);
    // lo de tierra, en los ejes del palo: x hacia la punta
    const P = [], M = 0x7a5836, viga = (a, b, r, c = M) => {
      const o = V3(...a), D = V3(...b).sub(o), l = D.length(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(UP, D.normalize()));
      o.addScaledVector(D, l / 2);
      P.push([new T.CylinderGeometry(r, r * 1.06, l, 12), c, [o.x, o.y, o.z], [e.x, e.y, e.z]]);
    };
    for (const u of [0.5, 2]) {
      viga([u, 0, -0.62], [u, 0.86, 0.26], 0.075);
      viga([u, 0, 0.62], [u, 0.86, -0.26], 0.075);
      for (let k = 0; k < 5; k++) P.push([new T.TorusGeometry(0.235 + 0.01 * (k % 2), 0.022, 6, 20), 0xcbb78c, [u - 0.1 + k * 0.045, 0.41 + u * SUBE, 0], [0, Math.PI / 2, 0]]);
    }
    P.push([new T.CapsuleGeometry(0.2, 0.95, 4, 12), 0xb8b3a4, [0.1, 0.78, 0.02], [Math.PI / 2, 0, 0], [1, 1, 0.62]], [new T.CapsuleGeometry(0.2, 0.9, 4, 12), 0xa9a493, [-0.02, 0.16, 0.5], [Math.PI / 2, 0, 0.3], [1, 1, 0.8]],
      [new T.CapsuleGeometry(0.2, 0.9, 4, 12), 0xaea998, [-0.02, 0.16, -0.5], [Math.PI / 2, 0, -0.2], [1, 1, 0.8]]);   // sacos de arena
    for (const s of [-1, 1]) for (let k = 0; k < 2; k++) P.push([new T.CylinderGeometry(0.13, 0.13, 0.5, 14), 0x8d6a44, [-0.5 - k * 0.34, 0.18 - k * 0.06, s * 0.28], [Math.PI / 2, 0, 0], [1, 1, 1]]);
    const m = new T.Mesh(mergeParts(P), MAT(0xffffff, 0.85, 0, { vertexColors: true }));
    m.position.set(B[0], Y, B[1]);
    m.rotation.y = -A;
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    OBST.push([...en(0.4), 0.3], [...en(1.6), 0.3]);
  }
  const Q0 = ESPIGON.QUAI[0], ESC = 15, canto = (u, v) => [Q0.a[0] + Q0.c * u + Q0.s * v, Q0.a[1] + Q0.s * u - Q0.c * v], HM = Math.atan2(Q0.c, -Q0.s);   // la escala; HM: mirando al agua
  {
    const P = [], [x, z] = canto(ESC, -0.1), AM = 0xe0b020;
    for (const s of [-1, 1]) P.push([new T.CylinderGeometry(0.028, 0.028, 3.3, 10), AM, [0, Y - 0.95, s * 0.27]], [new T.TorusGeometry(0.28, 0.028, 8, 14, Math.PI), AM, [-0.28, Y + 0.7, s * 0.27]], [new T.CylinderGeometry(0.028, 0.028, 0.72, 10), AM, [-0.56, Y + 0.35, s * 0.27]]);
    for (let k = 0; k < 10; k++) P.push([new T.CylinderGeometry(0.02, 0.02, 0.54, 8), AM, [0, Y - 0.12 - k * 0.3, 0], [Math.PI / 2, 0, 0]]);
    const m = new T.Mesh(mergeParts(P), MAT(0xffffff, 0.45, 0.4, { vertexColors: true }));
    m.position.set(x, 0, z);
    m.rotation.y = -HM;
    m.castShadow = true;
    g.add(m);
  }
  const ban = new T.Group(), NX = 14, telaG = new T.PlaneGeometry(0.92, 0.6, NX, 6);
  {
    const tx = canvasTex(256, 168, (c, w, h) => {
      c.fillStyle = '#f7c81e';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#d3262b';
      for (let i = 0; i < 4; i++) c.fillRect(0, h * (2 * i + 1) / 9, w, h / 9);
    });
    telaG.translate(0.47, 0, 0);
    telaG.userData = { b: telaG.attributes.position.array.slice() };
    const m = new T.Mesh(telaG, MAT(0xffffff, 0.85, 0, { map: tx, side: T.DoubleSide }));
    m.position.y = 0.62;
    m.castShadow = true;
    const v = new T.Mesh(mergeParts([[new T.CylinderGeometry(0.014, 0.017, 1.05, 8), 0xdccfae, [0, 0.45, 0]], [new T.SphereGeometry(0.028, 10, 8), 0xe8c23a, [0, 0.98, 0]]]), MAT(0xffffff, 0.6, 0, { vertexColors: true }));
    v.castShadow = true;
    ban.add(m, v);
    scene.add(ban);
  }
  const PUNTA_ = L - 0.16;
  function ondea(t, dueno) {   // en la punta del palo, o en la mano del que la ha cogido
    const p = telaG.attributes.position, b = telaG.userData.b;
    for (let i = 0; i < p.count; i++) {
      const x = b[i * 3], k = x / 0.92;
      p.setXYZ(i, x * (1 - 0.06 * k), b[i * 3 + 1] - 0.09 * k * k, k * (0.1 * Math.sin(t * 7.5 - x * 7) + 0.04 * Math.sin(t * 12 - x * 13 + b[i * 3 + 1] * 5)));
    }
    p.needsUpdate = true;
    telaG.computeVertexNormals();
    if (dueno) {
      dueno.h.b.RightHand ? dueno.h.b.RightHand.getWorldPosition(ban.position) : ban.position.copy(dueno.inn.position);
      ban.position.y -= 0.15;
      ban.rotation.set(0.25 * Math.sin(t * 5), Math.atan2(-WIND.D.z, WIND.D.x), 0.2);
      return;
    }
    const [x, z] = en(PUNTA_);
    ban.position.set(x, alto(PUNTA_) - 0.02, z);
    ban.rotation.set(0, Math.atan2(-WIND.D.z, WIND.D.x), 0);
  }

  // =====================================================================================
  //  LAS POSTURAS: corriendo con los brazos abiertos, de cabeza a por la bandera, y cayendo
  // =====================================================================================
  const W = { ...STILL }, v0 = V3(), qa = new T.Quaternion(), qb = new T.Quaternion(), EX = V3(1, 0, 0), EZ = V3(0, 0, 1);
  function coloca(o, x, y, z, h, th = 0, ro = 0, up = 0.95) {   // y: los pies; th: echado hacia delante; ro: hacia un lado
    qa.setFromAxisAngle(UP, -h).multiply(qb.setFromAxisAngle(EZ, -th)).multiply(qb.setFromAxisAngle(EX, ro));
    o.position.set(x, y + up, z).sub(v0.set(0, up, 0).applyQuaternion(qa));
    o.quaternion.copy(qa);
  }
  function corre(h, sp, gait, b, t) {
    Object.assign(W, { sp, gait, cr: 0.16 });
    poseWalk(W, h, 'kite', t);
    J.fF.x *= 0.35;
    J.fB.x *= 0.35;
    J.toeF.x = J.fF.x;
    J.toeB.x = J.fB.x;
    for (const [M, E, K, s] of [[J.aF, J.eF, J.sF, 1], [J.aB, J.eB, J.sB, -1]]) {   // los brazos hacen de balancín
      M.set(s * 0.68, 1.36 - s * b * 0.42 + 0.07 * Math.sin(t * 9 + s), 0.08 + 0.1 * Math.sin(t * 7 + s * 2));
      E.lerpVectors(K, M, 0.5);
      E.y += 0.03;
      E.z -= 0.05;
    }
    J.gF = J.gB = 0.15;
  }
  function cae(h, t, u) {   // manotazos y patadas en el aire
    poseWalk(STILL, h, 'kite', t);
    const w = t * 15;
    for (const [M, E, K, s] of [[J.aF, J.eF, J.sF, 1], [J.aB, J.eB, J.sB, -1]]) {
      M.set(s * (0.45 + 0.12 * Math.cos(w)), 1.55 + 0.24 * Math.sin(w + s), 0.12 + 0.28 * Math.cos(w + s));
      E.lerpVectors(K, M, 0.5);
      E.x += s * 0.08;
    }
    for (const [H, K, F, To, s] of [[J.hF, J.kF, J.fF, J.toeF, 1], [J.hB, J.kB, J.fB, J.toeB, -1]]) {
      F.set(s * 0.16, 0.3 + 0.12 * Math.sin(w * 0.7 + s), 0.24 * Math.sin(w * 0.7 + s * 1.6) + 0.1 * u);
      kneeIK(H, F, h.thigh || 0.43, h.shin || 0.43, K);
      To.set(F.x, F.y - 0.06, F.z + 0.15);
    }
    J.gF = J.gB = 0.05;
  }
  const tira = (h, t) => {
    poseWalk(STILL, h, 'kite', t);
    NADO.flecha(t, 1, 0.1, 0);
  };

  // =====================================================================================
  //  LOS QUE JUEGAN SIEMPRE. Un turno cada TU segundos; u son los segundos desde que empezó el de cada uno
  // =====================================================================================
  const TU = 8.5, N = IS_MOBILE ? 5 : 7, BOT = [], salta = new Set(), CHI = [{ tr: 'banador', c: 0x1c8f96, pe: 'long01', pc: [0.12, 0.06, 0.03], tz: [0.92, 0.8, 0.72] }];
  const cola = i => en(-0.9 - i * 1.02, -2.3 + 0.22 * Math.sin(i * 2.3)), ahora = () => Date.now() / 1000 % 86400;
  function plan(n) {   // cómo le va en el turno n
    const r = az(n % 997, 81), gana = r < 0.2, lanza = r < 0.58, dF = lanza ? L - 3.3 - az(n % 997, 82) * 0.9 : 4.5 + 6 * az(n % 997, 83), vel = 2.7 + 0.8 * az(n % 997, 84);
    return { gana, lanza, dF, lado: az(n % 997, 85) < 0.5 ? -1 : 1, tC: 1.5, tR: 1.5 + dF / vel, vel };
  }
  const LARGO = (gana, u) => 5.2 * Math.min(u, gana ? 0.72 : 0.5) + (gana ? 0 : 1.1 * smooth(0.5, 1.1, u));   // lo que avanza lanzándose
  function crea(i) {
    const h = i === 3 && !IS_MOBILE ? CHICAS.viste(CHI[0]) || banBuild(5) : banBuild([0, 2, 5, 1, 4, 6, 7][i]);
    if (!h) return false;
    const inn = new T.Group(), bo = new T.Group();
    inn.add(bo);
    bo.add(h.root);
    bo.rotation.y = Math.PI / 2;
    scene.add(inn);
    const [x, z] = cola(i);
    BOT.push({ i, h, inn, x, z, y: Y, a: A, sp: 0, gait: i, ph: '', n: -1 });
    return true;
  }
  function anda(o, X, Z, v, dt, mira) {
    const dx = X - o.x, dz = Z - o.z, d = Math.hypot(dx, dz);
    o.sp = lerp(o.sp, d > 0.25 ? Math.min(v, 0.6 + d) : 0, clamp(dt * 6, 0, 1));
    const a = d > 0.35 ? Math.atan2(dz, dx) : mira;
    o.a += clamp(angDiff(o.a, a), -5 * dt, 5 * dt);
    if (d > 0.05) {
      const p = Math.min(d, o.sp * dt);
      o.x += dx / d * p;
      o.z += dz / d * p;
    }
    return d < 0.3;
  }
  let quien = null, libre = true, ult = -1;   // el que lleva la bandera; si no hay nadie en el palo; el último turno
  function chof(x, z, k = 1) {
    const y = surfaceH(x, z, GAME.t);
    for (let i = 0; i < 46 * k; i++) {
      const a = Math.random() * TAU, r = 0.4 + Math.random() * 1.9;
      emit(x + Math.cos(a) * 0.25, y + 0.05, z + Math.sin(a) * 0.25, Math.cos(a) * r, 1.6 + Math.random() * 4.2, Math.sin(a) * r, 0.14 + Math.random() * 0.2, 0.9);
    }
    if (Math.hypot(camera.position.x - x, camera.position.z - z) < 70) sfxSplash(0.55 * k);
  }
  function grita(k) {   // el público
    if (window.__PUB) PUBLICO.anima(k);
    const [x, z] = en(L / 2), d = Math.hypot(camera.position.x - x, camera.position.z - z);
    if (d > 80 || !GAME.running || GAME.paused) return;
    const q = (1 - d / 80) * k;
    for (let i = 0; i < 5; i++) setTimeout(() => sfxBurst(0.5 + 0.3 * Math.random(), 700 + 500 * Math.random(), 1100 + 500 * Math.random(), 0.05 * q), i * 130);
  }
  function mueve(o, T0, dt, t) {
    const k = Math.floor(T0 / TU);
    let n = k - ((k - o.i) % N + N) % N, u = T0 - n * TU;
    if (salta.has(n)) u = 99;
    const P = o.n === n && o.P ? o.P : o.P = plan(n), nuevo = o.n !== n;
    o.n = n;
    if (nuevo) o.e = '';
    const e = (q, f) => {   // al entrar en cada fase
      if (o.e === q) return;
      o.e = q;
      o.f0 = [o.x, o.z];
      if (f) f();
    };
    const uf = u - P.tR, DF = P.lanza ? P.gana ? 1.12 : 1.35 : 0.95, uw = uf - DF;
    let th = 0, ro = 0, up = 0.95;
    if (u < P.tC) {   // se sube al palo
      e('sube');
      const q = clamp(u / P.tC, 0, 1), [bx, bz] = en(0.15);
      anda(o, bx, bz, 2.2, dt, A);
      o.y = lerp(Y, alto(0), smooth(0.45, 0.95, q));
      if (q > 0.9) [o.x, o.z] = [lerp(o.x, bx, 0.2), lerp(o.z, bz, 0.2)];
      o.gait += gaitRate(o.sp) * dt;
      Object.assign(W, { sp: o.sp, gait: o.gait, cr: 0.35 * Math.sin(Math.PI * smooth(0.4, 1, q)) });
      poseWalk(W, o.h, 'kite', t);
    } else if (uf < 0) {   // corre
      e('corre');
      const d = (u - P.tC) * P.vel, b = Math.sin(u * 5.1 + n) * (0.25 + 0.75 * smooth(-1.1, 0, uf)) * (P.lanza ? 0.7 : 1);
      [o.x, o.z] = en(Math.max(0.15, d), 0);
      o.y = alto(d);
      o.a = A;
      o.sp = P.vel;
      o.gait += gaitRate(P.vel) * dt * 1.15;
      ro = b * 0.3;
      corre(o.h, P.vel, o.gait, b, t);
    } else if (uw < 0) {   // al aire: de cabeza a por la bandera, o de cualquier manera
      e('aire');
      if (P.lanza) {
        const d = P.dF + LARGO(P.gana, uf), r = !P.gana && uf > 0.62 ? uf - 0.62 : 0, vy = 1.9 + SUBE * 5.2;
        th = 1.5 * smooth(0, 0.3, uf);
        const bar = alto(d) - 0.95 + 0.24;   // la barriga, sobre el palo
        o.y = P.gana ? alto(P.dF) + vy * uf - 4.9 * uf * uf : r ? bar - 4.9 * Math.max(0, r - 0.12) ** 2 : Math.max(bar, alto(P.dF) + vy * uf - 4.9 * uf * uf);
        [o.x, o.z] = en(d, P.lado * r * 1.5 + (P.gana ? P.lado * 0.5 * uf : 0));
        ro = P.lado * r * 2.6;
        if (P.gana && uf > 0.45 && quien !== o) {
          quien = o;
          grita(1.4);
        }
        if (r) cae(o.h, t, r);
        else tira(o.h, t);
      } else {   // resbala: los pies se van por delante, o cae de lado
        const atras = az(n % 997, 86) < 0.45;
        o.y = alto(P.dF) + 0.7 * uf - 4.4 * uf * uf;
        [o.x, o.z] = en(P.dF + P.vel * 0.55 * uf, P.lado * 1.7 * uf);
        th = atras ? -1.5 * smooth(0, 0.55, uf) : 0.5 * uf;
        ro = P.lado * (atras ? 0.5 : 1.5) * uf;
        cae(o.h, t, uf);
      }
      o.y = Math.max(o.y, -1);
    } else {
      const [ex, ez] = canto(ESC, -0.55), D = Math.hypot((o.w0 || [o.x])[0] - ex, (o.w0 || [0, o.z])[1] - ez), TN = 1.1 + D / 1.35;
      if (o.e === 'aire') {
        chof(o.x, o.z);
        o.w0 = [o.x, o.z];
        if (!P.gana) grita(0.5);
      }
      if (uw < TN && u < 90) {   // bajo el agua, y nadando hasta la escala
        e('nada');
        const w0 = o.w0 || [o.x, o.z], q = clamp((uw - 1.1) / (TN - 1.1), 0, 1), a = Math.atan2(ez - w0[1], ex - w0[0]), sy = surfaceH(o.x, o.z, t);
        o.x = lerp(w0[0], ex, q);
        o.z = lerp(w0[1], ez, q);
        o.a += clamp(angDiff(o.a, a), -4 * dt, 4 * dt);
        th = lerp(0.6, 1.42, smooth(0.9, 1.6, uw)) * (1 - 0.7 * smooth(0.94, 1, q));
        o.y = sy - 1 - 1.3 * Math.sin(Math.PI * clamp(uw / 1.1, 0, 1));
        NADO.crol(o.h, t, (o.br = (o.br || 0) + dt * 0.62));
        if (uw > 1.1 && Math.random() < dt * 14) emit(o.x - Math.cos(o.a) * 0.9, sy + 0.05, o.z - Math.sin(o.a) * 0.9, 0, 0.9, 0, 0.13, 0.4);
      } else if (uw < TN + 2.2 && u < 90) {   // por la escala
        e('escala');
        const q = clamp((uw - TN) / 2.2, 0, 1), [ax, az_] = canto(ESC, lerp(-0.42, 0.7, smooth(0.78, 1, q))), a = HM + Math.PI;
        o.x = ax;
        o.z = az_;
        o.a += clamp(angDiff(o.a, a), -5 * dt, 5 * dt);
        o.y = lerp(-1.1, Y, smooth(0, 0.86, q));
        o.sp = 0.6;
        poseWalk(STILL, o.h, 'kite', t);
        for (const [M, E, K, s] of [[J.aF, J.eF, J.sF, 1], [J.aB, J.eB, J.sB, -1]]) {
          const w = Math.sin(q * 16 + (s > 0 ? 0 : Math.PI)), z = 1 - smooth(0.8, 1, q);
          M.lerp(v0.set(s * 0.24, 1.45 + 0.17 * w, 0.4), z);
          E.lerp(v0.set(s * 0.32, 1.22, 0.18), z);
        }
        for (const [H, K, F, To, s] of [[J.hF, J.kF, J.fF, J.toeF, 1], [J.hB, J.kB, J.fB, J.toeB, -1]]) {
          const w = Math.max(0, Math.sin(q * 16 + (s > 0 ? Math.PI : 0))) * (1 - smooth(0.82, 1, q));
          F.y += 0.3 * w;
          F.z += 0.22 * w;
          kneeIK(H, F, o.h.thigh || 0.43, o.h.shin || 0.43, K);
          To.set(F.x, F.y - 0.05, F.z + 0.15);
        }
        if (quien === o && q > 0.9) quien = null;
      } else {   // andando a la cola, y a esperar
        e('cola');
        if (quien === o) quien = null;
        const j = clamp(Math.ceil((n + N) - T0 / TU) - 1, 0, N - 1), [cx, cz] = cola(j);
        o.y = Y;
        if (Math.hypot(o.x - cx, o.z - cz) > 6) {   // primero por el muelle, por detrás de los norays
          const [px, pz] = canto(3.4, 3);
          anda(o, px, pz, 1.7, dt, A);
        } else anda(o, cx, cz, 1.4, dt, A + 0.35 * Math.sin(t * 0.4 + o.i));
        o.gait += gaitRate(o.sp) * dt;
        Object.assign(W, { sp: o.sp, gait: o.gait, cr: 0 });
        poseWalk(W, o.h, 'kite', t);
        if (o.sp < 0.15) espera_(o, t);
      }
    }
    coloca(o.inn, o.x, o.y, o.z, o.a, th, ro, up);
    o.inn.updateMatrixWorld(true);
    poseHuman(o.h, J);
    if (u > 0.4 && u < P.tR + (P.lanza ? 0.9 : 0.3)) libre = false;
  }
  function espera_(o, t) {   // aplaude, anima o se sacude el agua
    const k = Math.floor(t / 4 + o.i * 1.7) % 4, w = t * 11 + o.i;
    if (k === 1) for (const [M, E, s] of [[J.aF, J.eF, 1], [J.aB, J.eB, -1]]) {
      M.set(s * (0.05 + 0.07 * Math.abs(Math.sin(w))), 1.2, 0.36);
      E.set(s * 0.29, 1.06, 0.12);
    } else if (k === 3) for (const [M, E, s] of [[J.aF, J.eF, 1], [J.aB, J.eB, -1]]) {
      M.set(s * 0.3, 1.92 + 0.06 * Math.sin(w), 0.08);
      E.set(s * 0.33, 1.62, 0.04);
    }
  }

  // =====================================================================================
  //  TÚ
  // =====================================================================================
  const med = document.createElement('div');
  med.id = 'cucMed';
  med.hidden = true;
  med.innerHTML = '<b>EQUILIBRIO</b><span><i></i></span>';
  document.body.append(med);
  {
    const s = document.createElement('style');
    s.textContent = `#cucMed { position: fixed; z-index: 4; left: 50%; bottom: calc(40px + env(safe-area-inset-bottom)); transform: translateX(-50%); width: min(38vw, 300px); text-align: center; pointer-events: none; color: #fff;
      font: 800 12px system-ui, sans-serif; letter-spacing: .05em; text-shadow: 0 1px 4px #000a; } #cucMed[hidden], body:not(.jugando) #cucMed { display: none; } #cucMed b { display: block; margin-bottom: 5px; }
      #cucMed span { position: relative; display: block; height: 15px; border-radius: 9px; border: 2px solid #fff; background: linear-gradient(90deg, #e02618, #f0b323 28%, #35c46a 42%, #35c46a 58%, #f0b323 72%, #e02618); }
      #cucMed i { position: absolute; left: 50%; top: -5px; width: 8px; height: 21px; margin-left: -4px; border-radius: 5px; background: #fff; box-shadow: 0 1px 4px #000a; }
      @media (max-width: 520px) and (orientation: portrait) { #cucMed { bottom: calc(230px + env(safe-area-inset-bottom)); width: 60vw; } }`;
    document.head.appendChild(s);
  }
  const INI = -7, G = 9.8;   // dónde te colocas, enfrente del palo
  const cerca = () => [-0.4, -4].some(d => Math.hypot(R.x - en(d)[0], R.z - en(d)[1]) < 3.4) && R.y > 1.5;
  const letrero = () => cerca() ? 'JUGAR A LA CUCAÑA' : '';
  function pulsa() {
    if (!cerca()) return false;
    Object.assign(S, { f: 0, d: INI, v: 0, b: 0, vb: 0, t: 0, th: 0, lat: 0, sl: 0, fuera: false, T: 0.5 + Math.hypot(R.x - en(INI)[0], R.z - en(INI)[1]) / 5, gana: false, sal: (Math.random() < 0.5 ? -1 : 1), gait: 0, x0: R.x, z0: R.z, y0: R.y, pe: true });
    Object.assign(WK, { sp: 0, cr: 0, near: false, car: false, item: null, press: true, pe: true, mix: 1, cy: A + 0.32, cp: 0.24 });
    if (quien === 'yo') quien = null;
    setPh('cucana');
    if (ahora() % TU < 0.6) salta.add(Math.floor(ahora() / TU));   // el que iba a salir te deja pasar
    if (!S.dicho) say('LA CUCAÑA<small>CORRER hasta el palo · círculo izquierdo, el equilibrio · si te caes, SALTAR a por la bandera</small>', 'info', 3.4);
    S.dicho = true;
    return true;
  }
  function salta_() {   // de cabeza a por la bandera; si está a tiro, el salto lleva justo hasta ella
    const le = PUNTA_ - 1 - S.d, y = S.f === 3 ? S.y : alto(S.d);
    Object.assign(S, { f: 2, t: 0, d0: S.d, y, vy: 1.9 + SUBE * 5 + (S.f === 3 ? 0.5 : 0), vx: le > 0.4 && le < 4.2 ? clamp(le / 0.6, 2.2, 6.6) : S.v * 0.9 + 1.2, cho: false, lat: S.lat * 0.6 });
    sfxBurst(0.2, 900, 260, 0.1);
  }
  function alAgua(dir) {
    med.hidden = true;
    chof(R.x, R.z, 1.2);
    setPh('free');
    if (!NAD.entra(R.x, R.z, R.h, '', 0)) R.y = groundH(R.x, R.z);
    if (S.gana) return;
    grita(0.6);
    say(S.d > L - 5.5 ? '¡CASI!<small>vuelve a intentarlo</small>' : '¡AL AGUA!<small>sal por el muelle y prueba otra vez</small>', 'fall', 2);
  }
  function gana() {
    S.gana = true;
    quien = 'yo';
    S.n++;
    try { localStorage.setItem('beach-cucana', S.n); } catch (e) { S.dicho = true; }
    R.score += 500;
    grita(2);
    [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => sfxThump(f, 0.16, 0.28), i * 110));
    say('¡LA TIENES! ¡HAS GANADO!<small>+500 puntos · ' + (S.n === 1 ? 'tu primera bandera' : 'llevas ' + S.n + ' banderas') + '</small>', 'clean', 5);
  }
  function paso(dt) {
    WK.t += dt;
    S.t += dt;
    const k = IN.kb, ix = clamp(IN.L.x + (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), -1, 1), iy = clamp(IN.L.y + (k.KeyW || k.ArrowUp ? 1 : 0), 0, 1), gas = Math.max(IN.btn.jump || k.Space || k.ShiftLeft ? 1 : 0, iy > 0.25 ? iy : 0);
    const bo = !!(IN.btn.exit || k.Enter), hit = bo && !S.pe;
    S.pe = bo;
    WK.pe = WK.press = true;
    WK.cy += angDiff(WK.cy, A + 0.32) * clamp(dt * 2, 0, 1);
    Object.assign(R, { v: 0, turn: 0, yr: 0, yaw: Math.PI / 2 });
    RIDER.pos.set(R.x, 0, R.z);
    RIDER.vel.set(0, 0, 0);
    RIDER.edge = 0;
    RIDER.state = 'walk';
    if (hit && (S.f === 0 || S.f === 4)) {
      setPh('free');
      return;
    }
    if (S.f === 0) {   // va a colocarse enfrente del palo
      const q = ease(clamp(S.t / S.T, 0, 1)), [x, z] = en(INI), a = S.t < S.T - 0.35 ? Math.atan2(z - S.z0, x - S.x0) : A;
      R.x = lerp(S.x0, x, q);
      R.z = lerp(S.z0, z, q);
      R.y = lerp(S.y0, Y, q);
      R.h += angDiff(R.h, a) * clamp(dt * 9, 0, 1);
      S.gait += gaitRate(4) * dt * (S.t < S.T ? 1 : 0);
      if (S.t > S.T + 0.15) Object.assign(S, { f: 4, t: 0 });
      return;
    }
    if (S.f === 4) {   // la carrerilla por el muelle, y de un brinco al palo
      const pasa = libre || S.t > 9;
      S.v = lerp(S.v, gas * 4.8, clamp(dt * (gas ? 3 : 5), 0, 1));
      S.d += S.v * dt;
      if (!pasa && S.d > -2.2) [S.d, S.v] = [Math.min(S.d, -2.1), 0];   // aún hay otro en el palo
      S.gait += gaitRate(S.v) * dt * 1.1;
      const q = clamp((S.d + 1.5) / 1.6, 0, 1);
      [R.x, R.z] = en(S.d);
      R.y = lerp(Y, alto(0.1), smooth(0, 0.8, q)) + 0.28 * Math.sin(Math.PI * q);
      R.h += angDiff(R.h, A) * clamp(dt * 9, 0, 1);
      if (S.d >= 0.1) {
        Object.assign(S, { f: 1, t: 0 });
        med.hidden = false;
        sfxThump(95, 0.25, 0.14);
      }
      return;
    }
    if (S.f === 1) {   // corriendo por el palo
      S.v = lerp(S.v, gas * 4.3, clamp(dt * (gas ? 2.2 : 1.2), 0, 1));
      S.d += S.v * dt;
      const g0 = S.gait;
      S.gait += gaitRate(S.v) * dt * 1.1;
      // el equilibrio: se va solo, cada paso resbala un poco y cada vez hay más grasa; el círculo izquierdo lo corrige
      const gr = 0.25 + 1.5 * (S.d / L) ** 2 + (S.d > L - 3.3 ? 2.6 : 0);
      S.vb += (S.b * 4.6 + S.sal * 0.22 + ix * 6.4 - S.vb * 1.5) * dt;
      if (Math.floor(g0 / Math.PI) !== Math.floor(S.gait / Math.PI)) {
        S.vb += (Math.random() - 0.5 + S.sal * 0.16) * gr * 1.25;
        if (Math.random() < 0.3) S.sal *= -1;
        sfxThump(130 + 40 * Math.random(), 0.07, 0.07);
      }
      if (S.v < 0.6 && S.d > 1.5) S.vb += (Math.random() - 0.5) * dt * 14 + S.sal * dt * 1.1;   // parado, se escurre
      S.b += S.vb * dt;
      [R.x, R.z] = en(S.d);
      R.y = alto(S.d);
      R.h = A;
      med.querySelector('i').style.left = (50 + clamp(S.b, -1, 1) * 48).toFixed(1) + '%';
      if (hit && S.d > 1.6) {
        salta_();
        return;
      }
      if (Math.abs(S.b) > 1 || S.d > L - 1.1) {
        if (Math.abs(S.b) <= 1) S.b = S.sal;
        Object.assign(S, { f: 3, t: 0, y: alto(S.d), vy: 0.9, vx: S.v * 0.6, lat: 0 });
        med.hidden = true;
        say('¡SALTA!', 'fall', 0.8);
        sfxBurst(0.25, 1500, 300, 0.12);
      }
      return;
    }
    if (S.f === 3 && hit && S.t < 0.75) salta_();   // aún puede tirarse a por ella
    S.vy -= G * dt * (S.f === 3 && S.t < 0.6 ? 0.4 : 1);   // al perder pie hay un momento para reaccionar
    S.y += S.vy * dt;
    S.d += S.vx * dt;
    if (S.f === 2) {   // de cabeza a por la bandera
      S.th = 1.5 * smooth(0, 0.3, S.t);
      const panza = alto(S.d) - 0.95 + 0.24, mano = S.d + 1.02 * Math.sin(S.th), ym = S.y + 0.95;
      if (!S.gana && Math.abs(mano - PUNTA_) < 0.45 && ym > alto(L) - 0.35 && ym < alto(L) + 1.35) gana();
      if (S.y < panza && S.d < L - 0.1 && !S.fuera) {   // la barriga da en el palo: patina y se va de lado
        S.y = panza;
        S.vy = Math.max(0, S.vy);
        S.vx *= Math.exp(-2.4 * dt);
        if (!S.cho) sfxThump(80, 0.3, 0.2);
        S.cho = true;
        S.sl = (S.sl || 0) + dt;
        S.lat += S.sal * S.sl * 1.6 * dt;
        if (Math.abs(S.lat) > 0.16) S.fuera = true;
      }
      if (S.fuera || S.gana) S.lat += S.sal * 1.1 * dt;
    } else {   // se cae
      S.lat += Math.sign(S.b) * (S.t < 0.6 ? 0.7 : 2) * dt;
      S.th = 0.5 * S.t;
    }
    [R.x, R.z] = en(S.d, S.lat);
    R.y = S.y;
    R.h = A;
    const c = S.y + 0.95 - 0.5 * Math.cos(S.th);
    if (c < surfaceH(R.x, R.z, GAME.t) || S.t > 3) {
      S.sl = 0;
      S.fuera = false;
      alAgua();
    }
  }
  function pon(t) {
    const dt = clamp(t - wkLast, 0, 0.05);
    wkLast = t;
    const f = S.f, ro = f === 1 ? S.b * 0.45 : f === 3 ? Math.sign(S.b) * (0.45 + (S.t < 0.6 ? 0.8 * S.t : 1.7 * S.t - 0.54)) : S.fuera ? S.sal * Math.min(1.4, (S.t - 0.5) * 2) : 0;
    coloca(riderRoot, R.x, R.y, R.z, R.h, f === 2 || f === 3 ? S.th : 0, ro);
    inner.position.y = -0.9;
    trick.rotation.set(0, 0, 0);
    body.rotation.y = Math.PI / 2;
    bodyLie(body, 0);
    riderRoot.updateMatrixWorld(true);
    if (HUMAN) {
      if (f === 0 || f === 4) {
        Object.assign(W, { sp: f ? S.v : S.t < S.T ? 4 : 0, gait: S.gait, cr: 0 });
        poseWalk(W, HUMAN, 'kite', t);
      } else if (f < 2) corre(HUMAN, S.v, S.gait, S.b, t);
      else if (f === 2 && !S.fuera) tira(HUMAN, t);
      else cae(HUMAN, t, S.t);
    }
    placeGear(dt);
    if (HUMAN) poseHuman(HUMAN, J);
  }

  // =====================================================================================
  //  CADA FOTOGRAMA
  // =====================================================================================
  let esp = 0;
  function tick(dt, t) {
    const d = Math.hypot(camera.position.x - B[0], camera.position.z - B[1]), ve = d < 260;
    g.visible = d < 900;
    ban.visible = d < 260;
    if (WK.ph !== 'cucana' && !med.hidden) med.hidden = true;
    if (d < 230 && BOT.length < N && RIDERS.kai && BANISTA && (esp -= dt) < 0) {
      esp = 0.35;
      if (!crea(BOT.length)) esp = 1;
    }
    if (d > 280) {
      for (const o of BOT) o.inn.visible = false;
      return;
    }
    const T0 = ahora(), k = Math.floor(T0 / TU);
    if (k !== ult) {
      ult = k;
      if (quien !== 'yo') quien = null;
      if (WK.ph === 'cucana') salta.add(k);
      else if (quien === 'yo') quien = null;
      if (salta.size > 40) salta.clear();
    }
    libre = true;
    for (const o of BOT) {
      o.inn.visible = ve;
      if (!GAME.paused) mueve(o, T0, Math.min(dt, 0.05), t);
    }
    if (quien === 'yo' && WK.ph !== 'nado' && WK.ph !== 'cucana') quien = null;
    ondea(t, quien === 'yo' ? HUMAN && { h: HUMAN, inn: riderRoot } : quien);
  }
  return { espera: () => S.f === 4 && !libre && S.t < 9, INI, S, L, A, B, en, alto, canto, ESC, cola, letrero, pulsa, paso, pon, tick, BOT, plan, g, cerca, coloca, quien: () => quien, N, TU };
})();
window.__CUC = CUCANA;
ACT.cucana = {   // su ficha (actividades.js)
  paso: CUCANA.paso, pon: CUCANA.pon, cam: 5.6, ojos: () => R.y + 1.25, solo: () => CUCANA.S.f === 0, mando: () => CUCANA.S.f % 4 ? 'EQUILIBRIO' : 'MOVER', bajar: () => CUCANA.S.f % 4 ? CUCANA.S.f === 2 ? '' : 'SALTAR' : 'SALIR', accion: 'CORRER', musica: 'fiesta', sinMaterial: true,
  marcador() { $('spd').innerHTML = CUCANA.espera() ? 'ESPERA TU TURNO' : 'LA CUCAÑA'; puntos(); },
};
