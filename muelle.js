'use strict';
// =====================================================================================
//  EL MUELLE DE CARGA DEL PUERTO: el portacontenedores que se descarga, los demás barcos atracados, los camiones que se llevan los contenedores,
//  y las grúas viejas de pórtico. Las grúas que se manejan están en gruas-modelo.js y gruas.js;
//  las carretillas, en carretillas.js, y lo que se carga, en carga.js.
//  Medidas del muelle: u a lo largo (hacia el mar) y v a lo ancho (v = 0 es el canto; v > 0, agua; v < 0, tierra). mundo(u, v) → [x, z]
//  Los nombres y los colores de los barcos son inventados.
// =====================================================================================
const MUELLE = (() => {
  const { rb, bar, cil } = COCHES, NM = IS_MOBILE, Y = 2.2, AN = Math.atan2(0.9405, 0.34), C = Math.cos(AN), S = Math.sin(AN), O = [1786.7, 265];
  const mundo = (u, v) => [O[0] + u * C + v * S, O[1] - u * S + v * C];
  const local = (x, z) => [(x - O[0]) * C - (z - O[1]) * S, (x - O[0]) * S + (z - O[1]) * C];
  const g = new T.Group(), VC = MAT(0xffffff, 0.72, 0.05, { vertexColors: true });
  g.position.set(O[0], 0, O[1]);
  g.rotation.y = AN;
  world.add(g);
  // los otros dos muelles de la dársena: el del fondo y el del sur. A lo largo, de 0 hacia -u; v > 0 es el agua
  const costado = (x, z, sx, cx, L) => {
    const o = new T.Group();
    o.position.set(x, 0, z);
    o.rotation.y = Math.atan2(sx, cx);
    o.L = L;
    world.add(o);
    return o;
  };
  const fondo = costado(1678.5, 634, 0.327, -0.945, 624), sur = costado(2268, 838, -0.934, -0.356, 578);
  const caja = (w, h, d, c, x, y, z, ry = 0) => [new T.BoxGeometry(w, h, d), c, [x, y, z], [0, ry, 0]];
  const pon = (P, padre, m = VC) => {
    const o = new T.Mesh(mergeParts(P), m);
    o.castShadow = o.receiveShadow = true;
    padre.add(o);
    return o;
  };
  const choca = (u, v, r) => OBST.push([...mundo(u, v), r]);

  // =====================================================================================
  //  LOS BARCOS. La forma del casco, a rebanadas: popa cuadrada y proa afilada que se abre hacia arriba
  // =====================================================================================
  function casco(L, B, alto, c, bajo, { F, abre = 5, pw = 2.1, arr = 1.9 } = {}) {
    const N = 40;
    F ||= [[-1.2, bajo, 0.94], [0.75, bajo, 1], [0.76, c, 1], [alto - 0.6, c, 1], [alto - 0.59, 0xe9e8e2, 1], [alto, 0xe9e8e2, 1]];
    const P = [], K = [], I = [], q = new T.Color();
    for (let i = 0; i <= N; i++) {
      const s = i / N, x = -L / 2 + L * s;
      for (const lado of [-1, 1]) for (const [y, col, an] of F) {
        const k = clamp(y / alto, 0, 1), proa = clamp((s - (0.8 + 0.05 * k)) / (0.2 - 0.05 * k), 0, 1), popa = clamp((0.05 - s) / 0.05, 0, 1);
        const w = (B / 2) * an * Math.sqrt(Math.max(0, 1 - proa ** pw)) * (1 - 0.14 * popa * (1.4 - k)), sube = arr * smooth(0.82, 1, s) * k;
        P.push(x + proa * k * abre + (1 - k) * proa * -3, y + sube, lado * w);
        q.set(col);
        K.push(q.r, q.g, q.b);
      }
    }
    const f = F.length, m = f * 2;
    for (let i = 0; i < N; i++) for (let l = 0; l < 2; l++) for (let j = 0; j < f - 1; j++) {
      const a = i * m + l * f + j, b = a + m;
      if (l) I.push(a, b, a + 1, a + 1, b, b + 1);
      else I.push(a, a + 1, b, b, a + 1, b + 1);
    }
    for (let j = 0; j < f - 1; j++) I.push(j, j + f, j + 1, j + 1, j + f, j + f + 1);   // el espejo de popa
    const G = new T.BufferGeometry();
    G.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    G.setAttribute('color', new T.Float32BufferAttribute(K, 3));
    G.setIndex(I);
    G.computeVertexNormals();
    return G;
  }
  // la cubierta: la planta del casco, a una altura
  function cubierta(L, B, y, c) {
    const s = new T.Shape(), n = 14, X = -L / 2 + L * 0.85;
    s.moveTo(-L / 2, -B * 0.43);
    s.lineTo(-L / 2 + L * 0.05, -B / 2);
    s.lineTo(X, -B / 2);
    for (let i = 1; i <= n; i++) s.lineTo(X + ((L * 0.15 + 4) * i) / n, (-B / 2) * Math.sqrt(1 - (i / n) ** 2.1));
    for (let i = n - 1; i >= 0; i--) s.lineTo(X + ((L * 0.15 + 4) * i) / n, (B / 2) * Math.sqrt(1 - (i / n) ** 2.1));
    s.lineTo(-L / 2 + L * 0.05, B / 2);
    s.lineTo(-L / 2, B * 0.43);
    return [new T.ShapeGeometry(s), c, [0, y, 0], [-Math.PI / 2, 0, 0]];
  }
  // la casa de popa: pisos blancos con ventanas, alerones, chimenea y mástil con los radares
  function casa(P, x, w, B, y, pisos, chim) {
    const W = 0xf1f0ea, V = 0x1b2730;
    for (let i = 0; i < pisos; i++) {
      const k = i === pisos - 1, h = 2.7, yy = y + h * (i + 0.5), ww = w - i * 0.9;
      P.push(caja(ww, h - 0.12, k ? B * 0.66 : B * 0.82, W, x, yy, 0), caja(ww + 0.9, 0.12, k ? B : B * 0.9, 0xd8d8d2, x, yy + h / 2, 0));
      const n = Math.floor((B * 0.7) / 2.1);
      if (k) P.push(caja(ww + 0.08, 1.05, B * 0.66 + 0.08, V, x, yy + 0.35, 0));
      else for (let j = 0; j < n; j++) for (const s of [-1, 1]) P.push(caja(0.08, 0.7, 0.75, V, x + (s * ww) / 2, yy + 0.2, (j - (n - 1) / 2) * 2.1));
      for (const s of [-1, 1]) P.push(bar([x - ww / 2, yy + h / 2 + 1, s * B * 0.44], [x + ww / 2, yy + h / 2 + 1, s * B * 0.44], 0.035, 0xe8e6e0, 5));
    }
    const t = y + 2.7 * pisos;
    P.push([cil(0.22, 7, 8), W, [x + 0.5, t + 3.5, 0]], caja(0.3, 0.3, 4.4, W, x + 0.5, t + 4.4, 0), caja(0.2, 0.22, 2.8, 0xdadad4, x + 0.8, t + 5.4, 0.4), [new T.SphereGeometry(0.6, 12, 8), W, [x - 1.6, t + 1.1, B * 0.2]]);
    P.push([rb(3.6, t + 1.1 - y, 4, 0.4), chim, [x - w / 2 - 1.2, (t + 1.1 + y) / 2, 0]], caja(3.66, 1, 4.06, 0xf1f0ea, x - w / 2 - 1.2, t - 0.4, 0), [cil(0.4, 1.6, 10), 0x222426, [x - w / 2 - 1.2, t + 1.6, 0.8]]);
    P.push([rb(6.4, 1.9, 2, 0.6), 0xe8641c, [x - 1, y + 5.6, B * 0.5]]);   // el bote salvavidas
  }
  function barco({ L, B, alto, c, bajo = 0x7c2b25, chim, cub = 0x5c6a5c, pisos = 4, bod = null, gruas = 0 }) {
    const G = new T.Group(), P = [cubierta(L, B, alto - 0.75, cub)], x = -L / 2 + L * 0.085 + 2;
    const h = new T.Mesh(casco(L, B, alto, c, bajo), MAT(0xffffff, 0.55, 0.1, { vertexColors: true, side: T.DoubleSide }));
    h.castShadow = h.receiveShadow = true;
    G.add(h);
    casa(P, x, L * 0.085 + 2, B, alto - 0.75, pisos, chim);
    if (bod) {   // las tapas de las bodegas
      const a = -L / 2 + L * 0.21, n = bod.n, l = (L * 0.6) / n;
      for (let i = 0; i < n; i++) {
        P.push(caja(l - 1.6, 1.5, B * 0.72, bod.c, a + l * (i + 0.5), alto, 0));
        for (let j = 0; j < 5; j++) P.push(caja(0.22, 0.3, B * 0.72, bod.c2 || bod.c, a + l * i + 1.4 + ((l - 2.8) * j) / 4, alto + 0.85, 0));
      }
      for (let i = 0; i < gruas; i++) {   // sus grúas, recogidas
        const X = a + ((L * 0.6) / gruas) * (i + 0.5) + (n > gruas ? 0 : l / 2) - 0.5, y = alto;
        P.push([cil(0.8, 9, 12), 0xe6e2d2, [X, y + 4.2, B * 0.32]], caja(2.4, 2.4, 2.2, 0xe6e2d2, X, y + 9.6, B * 0.32), bar([X + 1, y + 9.4, B * 0.32], [X + 15, y + 12.4, B * 0.2], 0.32, 0xe6b23a, 6));
      }
    }
    P.push([cil(0.16, 7, 8), 0xf1f0ea, [L / 2 - 5, alto + 4.6, 0]], caja(3, 1.2, 2.6, 0x6d7a6d, L / 2 - 6, alto + 0.6, 0));
    for (const s of [-1, 1]) for (let i = 0; i < 24; i++) P.push(bar([-L / 2 + 2 + (L * 0.8 * i) / 24, alto + 0.95, s * (B / 2 - 0.12)], [-L / 2 + 2 + (L * 0.8 * (i + 1)) / 24, alto + 0.95, s * (B / 2 - 0.12)], 0.03, 0xe8e6e0, 4),
      bar([-L / 2 + 2 + (L * 0.8 * i) / 24, alto, s * (B / 2 - 0.12)], [-L / 2 + 2 + (L * 0.8 * i) / 24, alto + 0.95, s * (B / 2 - 0.12)], 0.025, 0xe8e6e0, 4));
    pon(P, G);
    return G;
  }
  const BAR = [];   // dónde está cada uno, para que no se navegue por dentro
  function atraca(padre, u, v, d, gira) {
    const b = barco(d);
    b.position.set(u, 0, v + d.B / 2 + 1.7);
    b.rotation.y = gira ? Math.PI : 0;
    padre.add(b);
    const q = V3(u, 0, v + d.B / 2 + 1.7);
    padre.updateMatrixWorld(true);
    padre.localToWorld(q);
    b.B = BAR[BAR.push([q.x, q.z, d.L / 2 + 2, d.B / 2 + 0.6, padre.rotation.y, 'un barco mercante']) - 1];
    return b;
  }
  // el que se descarga, y los otros: donde los marcó en el mapa y en el muelle del fondo
  const HAT = 7.4, PC = { L: 152, B: 21, alto: 7.2, c: 0x9c2c25, bajo: 0x3b1512, chim: 0x24313c, pisos: 6 }, V0 = 1.7 + PC.B / 2;
  const nave = atraca(g, 0, 0, PC), OESTE = -192;   // OESTE: dónde está el segundo que se descarga, más chico, en el mismo muelle
  const PC2 = { L: 104, B: 21, alto: 7.2, c: 0x24507c, bajo: 0x7c2b25, chim: 0xe2a11c, cub: 0x6d8794, pisos: 5 }, nave2 = atraca(g, OESTE, 0, PC2);
  for (const [b, n, x0, c1, c2] of [[nave, 8, -45.85, 0x7d3d33, 0x86453a], [nave2, 5, -27.5, 0x55707f, 0x617d8c]]) {   // las tapas donde van los contenedores
    pon(Array.from({ length: n }, (_, i) => caja(12.7, 1, 18, i % 2 ? c1 : c2, x0 + i * 13.1, HAT - 0.5, 0)), b);
  }
  atraca(g, -284, 0, { L: 62, B: 11, alto: 3.8, c: 0x2c3e33, chim: 0xe8b23a, pisos: 3, bod: { n: 2, c: 0x9a5a3a } });
  atraca(fondo, -78, 0, { L: 98, B: 16, alto: 5.2, c: 0xb3302a, chim: 0x24313c, pisos: 4, bod: { n: 3, c: 0x8d99a0 }, gruas: 2 }, true);
  atraca(fondo, -505, 0, { L: 134, B: 21, alto: 6.6, c: 0x2f7d55, chim: 0x2f6fae, pisos: 5, bod: { n: 5, c: 0x2f62a8, c2: 0x27508a }, gruas: 4 }, true);
  atraca(sur, -130, 0, { L: 118, B: 18, alto: 6, c: 0x1f2429, chim: 0x1f2429, pisos: 5, bod: { n: 4, c: 0x9a5a3a }, gruas: 3 });
  atraca(sur, -478, 0, { L: 84, B: 14, alto: 4.6, c: 0x35506e, chim: 0xc4502c, pisos: 3, bod: { n: 3, c: 0xb8b2a2 }, gruas: 1 }, true);
  function enBarco(x, z, m = 0) {
    for (const [X, Z, a, b, r, n] of BAR) {
      const dx = x - X, dz = z - Z, c = Math.cos(r), s = Math.sin(r);
      if (Math.abs(dx * c - dz * s) < a + m && Math.abs(dx * s + dz * c) < b + m) return n;
    }
    return null;
  }

  // =====================================================================================
  //  LOS QUE NAVEGAN. Una ruta es una lista de [segundo, x, z, rumbo en grados]; entre punto y punto va suave
  // =====================================================================================
  const A0 = [4700, -430], CANAL = [[3560, -340], [3060, -130], [2680, 30]];
  const ang = (a, b) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
  function enRuta(K, t) {
    let i = 0;
    while (i < K.length - 2 && t > K[i + 1][0]) i++;
    const a = K[i], b = K[i + 1], h = b[0] - a[0], s = clamp((t - a[0]) / h, 0, 1), m = (k, j) => {
      const p = K[k - 1], q = K[k + 1];
      return p && q ? ((q[j] - p[j]) / (q[0] - p[0])) * h : 0;
    };
    const s2 = s * s, s3 = s2 * s;
    return [1, 2, 3].map(j => (2 * s3 - 3 * s2 + 1) * a[j] + (s3 - 2 * s2 + s) * m(i, j) + (3 * s2 - 2 * s3) * b[j] + (s3 - s2) * m(i + 1, j));
  }
  // la ruta de entrada hasta un sitio [x, z, rumbo], pasando por medio de la dársena, y la de salida
  function entrada([x, z, r], medio, lado, v = 11) {
    const P = [A0, ...CANAL, ...medio], K = [];
    let t = 0;
    P.forEach((p, i) => {
      if (i) t += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) / (i > 3 ? v * 0.55 : v);
      let a = i < P.length - 1 ? ang(p, P[i + 1]) : ang(P[i - 1], p);
      if (a < 0) a += 360;
      K.push([t, p[0], p[1], a]);
    });
    const u = P[P.length - 1], l = [x + lado[0] * 38, z + lado[1] * 38];
    t += Math.max(24, Math.hypot(l[0] - u[0], l[1] - u[1]) / (v * 0.35));
    K.push([t, ...l, r], [t + 26, x, z, r]);
    return K;
  }
  function salida([x, z, r], medio, lado, v = 11) {
    const P = [...medio, ...[...CANAL].reverse(), A0], K = [[0, x, z, r], [26, x + lado[0] * 44, z + lado[1] * 44, r]];
    let t = 26, q = [K[1][1], K[1][2]];
    P.forEach((p, i) => {
      t += Math.max(i ? 0 : 26, Math.hypot(p[0] - q[0], p[1] - q[1]) / (i < medio.length + 1 ? v * 0.5 : v));
      let a = ang(q, p);
      while (a > r + 180) a -= 360;
      while (a < r - 180) a += 360;
      K.push([t, ...p, a]);
      q = p;
    });
    return K;
  }
  const estela = (() => {
    const t = canvasTex(64, 256, (c, w, h) => {
      const f = c.createLinearGradient(0, 0, 0, h);
      f.addColorStop(0, 'rgba(255,255,255,.75)');
      f.addColorStop(1, 'rgba(255,255,255,0)');
      c.clearRect(0, 0, w, h);
      c.fillStyle = f;
      for (let i = 0; i < 260; i++) {
        c.globalAlpha = 0.15 + 0.35 * Math.random();
        c.beginPath();
        c.arc(w / 2 + (Math.random() - 0.5) * w * 0.86, Math.random() * h, 1 + Math.random() * 5, 0, TAU);
        c.fill();
      }
    });
    return new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0.6 });
  })();
  function conEstela(b, L, B) {
    const o = new T.Mesh(new T.PlaneGeometry(B * 1.5, L * 0.9), estela);
    o.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
    o.position.set(-L * 0.94, 0.45, 0);
    b.add(o);
    b.est = o;
  }
  const q0 = [0, 0, 0];
  function lleva(b, K, t, dt) {   // lo pone en su punto de la ruta; el agua blanca, solo si anda
    const [x, z, r] = K ? enRuta(K, t) : q0, v = dt > 0 ? Math.hypot(x - b.position.x, z - b.position.z) / dt : 0;
    b.position.set(x, 0.12 * Math.sin(GAME.t * 0.5 + x), z);
    b.rotation.y = (-r * Math.PI) / 180;
    Object.assign(b.B, { 0: x, 1: z, 4: b.rotation.y });
    b.est.visible = v > 1.2 && v < 40;
    b.est.scale.y = clamp(v / 9, 0.3, 1);
  }
  function bocina(x, z) {
    const d = Math.hypot(camera.position.x - x, camera.position.z - z), f = clamp(1 - d / 900, 0, 1);
    if (!SFX.ctx || f <= 0 || !GAME.running) return;
    const c = SFX.ctx, t = c.currentTime, g2 = c.createGain(), fl = c.createBiquadFilter();
    fl.type = 'lowpass';
    fl.frequency.value = 620;
    g2.gain.setValueAtTime(0.0001, t);
    g2.gain.linearRampToValueAtTime(0.16 * f, t + 0.25);
    g2.gain.setValueAtTime(0.16 * f, t + 2);
    g2.gain.linearRampToValueAtTime(0.0001, t + 2.8);
    for (const h of [98, 123, 147]) {
      const o = c.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = h;
      o.connect(fl);
      o.start(t);
      o.stop(t + 2.9);
    }
    fl.connect(g2).connect(SFX.master);
  }
  // dos que van y vienen todo el rato, con la hora de verdad: así toda la sala los ve en el mismo sitio
  const enMuelle = (o, s, B) => {
    const v = B / 2 + 1.7, c = Math.cos(o.rotation.y), n = Math.sin(o.rotation.y);
    return { p: [o.position.x - s * c + v * n, o.position.z + s * n + v * c, (-o.rotation.y * 180) / Math.PI], l: [n, c] };
  };
  const PASA = [
    { d: { L: 112, B: 17, alto: 5.8, c: 0x23446e, chim: 0xe8e6e0, pisos: 4, bod: { n: 4, c: 0x8b3b30 }, gruas: 2 }, o: fondo, s: 290, m: [[2330, 330], [2180, 530]], f: 0 },
    { d: { L: 96, B: 15, alto: 5, c: 0xd0702a, chim: 0x24313c, pisos: 4, bod: { n: 3, c: 0x5d7a86 } }, o: sur, s: 300, m: [[2450, 150], [2300, 380]], f: 0.5 },
  ].map(q => {
    const b = barco(q.d), a = enMuelle(q.o, q.s, q.d.B), r = ((a.p[2] % 360) + 360) % 360;
    b.B = BAR[BAR.push([0, 0, q.d.L / 2 + 2, q.d.B / 2 + 0.6, 0, 'un barco mercante']) - 1];
    conEstela(b, q.d.L, q.d.B);
    world.add(b);
    const e = entrada([a.p[0], a.p[1], r], q.m, a.l), w = salida([a.p[0], a.p[1], r], [...q.m].reverse(), a.l);
    return { b, d: q.d, e, w, f: q.f, te: e[e.length - 1][0], tw: w[w.length - 1][0], era: -1 };
  });
  const CICLO = 900, QUIETO = 150;
  function pasan(dt) {
    for (const q of PASA) {
      const t = (Date.now() / 1000 + q.f * CICLO) % CICLO, f = t < q.te ? 0 : t < q.te + QUIETO ? 1 : t < q.te + QUIETO + q.tw ? 2 : 3;
      if (f === 0) lleva(q.b, q.e, t, dt);
      else if (f === 1) lleva(q.b, q.e, q.te, dt);
      else if (f === 2) lleva(q.b, q.w, t - q.te - QUIETO, dt);
      q.t = t;
      q.b.visible = f < 3;
      if (f === 3) q.b.B[1] = 9e4;
      if (q.era >= 0 && f !== q.era && f) bocina(q.b.position.x, q.b.position.z);
      q.era = f;
    }
  }
  // los de los contenedores: cuando uno está despachado se va y entra otro cargado
  const TUR = [[nave, 0, [2120, 330], [2010, 330], PC], [nave2, OESTE, [2120, 400], [1990, 420], PC2]].map(([nv, u, en, sa, d]) => {
    const p = [...mundo(u, V0), 290], K = entrada(p, [[2360, 250], en], [S, C], 13), sal = salida(p, [sa, [2330, 215]], [S, C]), t0 = K[3][0] - 6;
    for (const k of K) k[0] -= t0;   // entra ya por la bocana, para que no se haga largo
    K.splice(0, 3);
    K[0][0] = 0;
    const q = { nave: nv, p, K, sal, t: 1e9, T: K[K.length - 1][0], va: null };
    g.remove(nv);
    world.add(nv);
    conEstela(nv, d.L, d.B);
    lleva(nv, null, 0, 0);
    quieta(q);
    return q;
  });
  function quieta(q) {
    q0.splice(0, 3, ...q.p);
    lleva(q.nave, null, 0, 1);
    q.nave.position.y = 0;
    q.nave.updateMatrixWorld(true);
  }
  function cambia(n = 0) {
    const q = TUR[n], b = q.nave;
    if (q.va) world.remove(q.va);
    const v = q.va = b.clone();
    v.est = v.children[b.children.indexOf(b.est)];
    v.B = [0, 0, 0, 0, 0];
    world.add(v);
    q.t = 0;
    bocina(b.position.x, b.position.z);
  }
  function relevo(dt) {
    for (const q of TUR) {
      if (q.t > 1e8) continue;
      q.t += dt;
      if (q.va) {
        lleva(q.va, q.sal, q.t, dt);
        if (q.t > q.sal[q.sal.length - 1][0]) {
          world.remove(q.va);
          q.va = null;
        }
      }
      if (q.t < q.T) lleva(q.nave, q.K, q.t, dt);
      else {
        quieta(q);
        if (!q.va) q.t = 1e9;
      }
    }
  }
  // si uno grande te alcanza en el agua, te aparta
  function aparta() {
    if (R.state === 'walk' || !GAME.running) return;
    for (const b of [nave, nave2, ...PASA.map(q => q.b)]) {
      const [X, Z, a, w, r] = b.B, dx = R.x - X, dz = R.z - Z, c = Math.cos(r), s = Math.sin(r), u = dx * c - dz * s, v = dx * s + dz * c;
      if (Math.abs(u) > a || Math.abs(v) > w) continue;
      const k = (v < 0 ? -1 : 1) * (w + 1.5) - v;
      R.x += k * s;
      R.z += k * c;
    }
  }

  // =====================================================================================
  //  EL SUELO DEL MUELLE: el canto de hormigón, los norays amarillos, las defensas y la pintura
  // =====================================================================================
  {
    const P = [];
    for (let u = -340; u < 94; u += 14) {
      const x = u + 7;
      P.push(caja(13.94, 5.2, 2.2, 0xa9a69c, x, Y - 2.55, 0), caja(13.94, 0.3, 0.35, 0xd8b52a, x, Y - 0.05, 1.05), ...ESPDIB.neumatico(x - 3.4, 1.05, 1.28), ...ESPDIB.neumatico(x + 3.4, 1.05, 1.28), ...ESPDIB.neumatico(x + 3.4, 0.15, 1.28));
      P.push([new T.CylinderGeometry(0.24, 0.32, 0.5, 12), 0xe2b91c, [u, Y + 0.25, -0.4]], [cil(0.4, 0.16, 12), 0xe2b91c, [u, Y + 0.55, -0.4]]);
      if (u % 28 === 0) choca(u, -0.4, 0.2);
    }
    for (const v of [-2.2, -6]) P.push(caja(420, 0.03, 0.14, 0xe2c14a, -130, Y + 0.03, v));
    for (const v of [-9.6, -20.4]) P.push(caja(420, 0.05, 0.12, 0x4a4742, -130, Y + 0.03, v));   // los raíles
    for (const cu of [-48, 0, 48]) for (const [a, b] of [[7.6, 0.16], [24.4, 0.16]]) P.push(caja(b, 0.03, 3.8, 0xf1ede2, cu + a, Y + 0.035, -4));
    pon(P, g).castShadow = false;
    for (const o of [fondo, sur]) {
      const q = [];
      for (let u = 0; u < o.L; u += 26) q.push(caja(25.9, 5.2, 5, 0xa9a69c, -u - 13, Y - 2.52, -1), caja(25.9, 0.3, 0.35, 0xd8b52a, -u - 13, Y - 0.02, 1.4), [new T.CylinderGeometry(0.24, 0.32, 0.5, 10), 0xe2b91c, [-u - 13, Y + 0.3, 0]], [cil(0.4, 0.16, 10), 0xe2b91c, [-u - 13, Y + 0.6, 0]],
        ...ESPDIB.neumatico(-u - 5, 1.05, 1.68), ...ESPDIB.neumatico(-u - 12, 1.05, 1.68), ...ESPDIB.neumatico(-u - 19, 1.05, 1.68), ...ESPDIB.neumatico(-u - 19, 0.15, 1.68));
      pon(q, o).castShadow = false;
    }
  }

  // =====================================================================================
  //  LO DEMÁS DEL MUELLE: bidones, conos y las grúas viejas
  // =====================================================================================
  {
    const P = [];
    for (const [u, v] of [[-24, -24], [-23, -25.4], [24, -25]]) {
      P.push(caja(1.1, 1.05, 1.1, 0x2b3a63, u, Y + 0.65, v));
      for (const s of [-1, 1]) for (const y of [0.25, 0.7, 1.15]) P.push(caja(1.18, 0.04, 0.04, 0x9aa3a8, u, Y + y, v + s * 0.57), caja(0.04, 0.04, 1.18, 0x9aa3a8, u + s * 0.57, Y + y, v));
      choca(u, v, 0.7);
    }
    for (const [u, v] of [[-84, -36], [-71, -36], [-58, -23], [38, -23], [-9, -23]]) {
      P.push([new T.ConeGeometry(0.2, 0.75, 12), 0xf0561c, [u, Y + 0.42, v]], caja(0.46, 0.06, 0.46, 0xf0561c, u, Y + 0.05, v));
    }
    pon(P, g);
  }
  // las grúas viejas de pórtico, grises y oxidadas, sobre carretones de rayas. Adorno: no se manejan
  function vieja() {
    const G = 0x9db0b6, G2 = 0x7f9197, H = 0xcfc8ae, D = 0x4c555a, A = 0xd1a01c, P = [];
    for (const x of [-6, 6]) for (const z of [-5.5, 5.5]) {
      P.push([rb(3.6, 1.1, 0.9, 0.1), A, [x, 1.2, z]], caja(0.5, 1.12, 0.92, 0x1c1e20, x - 0.9, 1.2, z), caja(0.5, 1.12, 0.92, 0x1c1e20, x + 0.6, 1.2, z));
      for (const q of [-1.2, -0.4, 0.4, 1.2]) P.push([cil(0.32, 0.3, 12), 0x2a2c2e, [x + q, 0.34, z], [Math.PI / 2, 0, 0]]);
      P.push([new T.CylinderGeometry(1.1, 0.7, 6.2, 4), G, [x, 4.8, z], [0, Math.PI / 4, 0]], bar([x, 8, z], [x * 0.3, 14.6, z * 0.33], 0.3, G, 8));
    }
    for (const z of [-5.5, 5.5]) P.push(caja(13.4, 1.5, 1, G, 0, 7.4, z), caja(13.4, 0.5, 0.6, G2, 0, 2.2, z));
    for (const x of [-6, 6]) P.push(caja(1, 1.5, 11, G, x, 7.4, 0));
    P.push([new T.CylinderGeometry(1.6, 1.1, 7, 8), G2, [0, 11, 0]], [cil(3.1, 0.7, 28), D, [0, 14.9, 0]], [rb(9.5, 3.4, 5.4, 0.25), H, [-2, 17.2, 0]], caja(9.6, 0.4, 5.5, D, -2, 15.4, 0));
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) P.push(caja(0.7, 0.8, 0.06, 0x23292c, -5 + i * 1.9, 17.6, s * 2.72));
    P.push([rb(1.8, 1.9, 1.7, 0.15), H, [3.6, 16.6, 1.9]], caja(1.2, 0.9, 1.74, 0x1d2a30, 4.0, 16.9, 1.9));
    P.push([new T.CylinderGeometry(0.7, 1.9, 9, 4), D, [-1.4, 23, 0], [0, Math.PI / 4, 0]]);
    for (const s of [-1, 1]) P.push(bar([2.2, 19, s * 1.7], [15, 41, s * 0.5], 0.55, G, 4), bar([15, 42.6, s * 0.7], [21, 28.5, s * 0.5], 0.34, G2, 4), bar([14.8, 40, s * 0.7], [18.5, 41, s * 0.6], 0.2, G2, 4), bar([18.5, 41, s * 0.6], [21, 28.5, s * 0.5], 0.2, G2, 4));
    P.push(bar([-8.5, 24.4, 0], [15, 42.8, 0], 0.55, G2, 4), [cil(1.2, 4.6, 18), G, [-8.6, 24.2, 0], [Math.PI / 2, 0, 0]], bar([-1.4, 27, 0], [4, 25, 0], 0.25, D, 6), caja(2, 1.2, 2.4, 0x8a6a48, 20.6, 28.2, 0));
    for (const z of [-0.4, 0.4]) P.push(bar([21, 28, z], [21, 19, z], 0.045, 0x2a2c2e, 4));
    P.push([new T.SphereGeometry(0.75, 12, 8), 0xd39a26, [21, 18.6, 0]], bar([21, 18, 0], [21, 16.6, 0], 0.1, 0x2a2c2e, 6));
    return mergeParts(P);
  }
  {
    const G = vieja();
    for (const [u, v, p] of [[-190, -11, fondo], [-222, -11, fondo], [-385, -11, fondo], [-215, -11, sur], [-286, -12, g]]) {
      const o = new T.Mesh(G, VC);
      o.position.set(u, Y, v);
      o.castShadow = true;
      p.add(o);
      if (u === -222) o.rotation.y = 0.5;
      if (p === g) for (const x of [-6, 6]) for (const z of [-5.5, 5.5]) choca(u + x, v + z, 1.6);
    }
  }

  // =====================================================================================
  //  LOS CAMIONES (gr: los de las grúas): tres por grúa, tres en la punta para las bobinas y los palés, y tres en cada patio de carpas. Uno espera en el canto; al cargarlo se va y entra el siguiente
  //  Los del muelle de carga dan la vuelta en un solo sentido: entran por la recta de detrás de las naves hacia el mar, giran al final (o por la calle
  //  del medio, los del barco del oeste), esperan turno en la explanada, cargan en el canto y salen tierra adentro por la calle que hay entre las naves
  // =====================================================================================
  const PLAT = Y + 1.38, CX = 15, ADEL = 1.8;   // la altura de la plataforma y dónde para, a partir de la grúa
  function ruta(p) {   // una línea con las esquinas redondeadas, medida
    const P = [p[0]];
    for (let i = 1; i < p.length - 1; i++) {
      const [a, b, c] = [p[i - 1], p[i], p[i + 1]], r = 7, l1 = Math.hypot(a[0] - b[0], a[1] - b[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]);
      const q = [lerp(b[0], a[0], r / l1), lerp(b[1], a[1], r / l1)], w = [lerp(b[0], c[0], r / l2), lerp(b[1], c[1], r / l2)];
      for (let k = 0; k <= 10; k++) {
        const t = k / 10;
        P.push([0, 1].map(n => (1 - t) ** 2 * q[n] + 2 * t * (1 - t) * b[n] + t * t * w[n]));
      }
    }
    P.push(p[p.length - 1]);
    const D = [0];
    for (let i = 1; i < P.length; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const L = D[D.length - 1];
    return { L, en(s) {
      let i = 1;
      while (i < P.length - 1 && D[i] < s) i++;
      const k = (s - D[i - 1]) / (D[i] - D[i - 1] || 1);   // fuera de los extremos sigue recto
      return [lerp(P[i - 1][0], P[i][0], k), lerp(P[i - 1][1], P[i][1], k)];
    } };
  }
  const COL = [[0xd9d5cc, 0x2f6fae, 0xc2322a], [0xc2322a, 0xe8e6e0, 0x2f7d55], [0x3b7a4e, 0xe2a11c, 0x2f62a8], [0xe8e6e0, 0x2f7d55, 0xd0702a], [0x2f62a8, 0xc2322a, 0xe8e6e0], [0xe2a11c, 0xe8e6e0, 0x2f6fae]];
  const patio = (u, v) => {   // del sistema del muelle del sur al de este: van casi paralelos, mirándose
    const p = sur.localToWorld(V3(u, 0, v));
    return local(p.x, p.z);
  };
  // las tres carreteras por las que llegan de lejos y se van hasta perderse de vista: la del muelle de carga, la del fondo y la del sur
  const corre = (l, d) => l.map(([x, z]) => local(x + d, z));
  const VIA = PLANOM.VIAS;
  const RE = -105.5, FIN = 252, MED = 99.5, SAL = -272, LN = 1.9;   // la recta de detrás (v), dónde gira al final, la calle del medio y la de salir (u), y medio carril
  const fon = (u, v) => {
    const p = fondo.localToWorld(V3(u, 0, v));
    return local(p.x, p.z);
  };
  // cada sitio: dónde queda el centro de la plataforma, por dónde entra y por dónde sale. p0: hasta dónde es carretera
  const SITIO = k => {
    const via = VIA[k === 4 || k === 8 ? 2 : k === 5 ? 1 : 0], m = k === 4 || k === 5 || k === 8, va = corre(via, m ? -5 : LN), viene = corre([...via].reverse(), m ? 0 : -LN);
    if (k === 4) return [patio(-150, -10), [...va, patio(-8, -26), patio(-128, -26), patio(-128, -10)], [patio(-176, -10), patio(-176, -30), patio(-8, -30), ...viene]];
    if (k === 8) {   // la nave de las bobinas: entra por una punta y sale por la otra
      return [patio(-250, -40), [...va, patio(-8, -26), patio(-190, -26), patio(-207, -40)], [patio(-292, -40), patio(-292, -21), patio(-190, -21), patio(-168, -30), patio(-8, -30), ...viene]];
    }
    if (k === 5) return [fon(-320, -48), [...va, fon(-255, -48)], [fon(-388, -48), fon(-396, -110), fon(-396, -190), fon(-386, -203), fon(-262, -203), ...viene.slice(3)]];
    const cu = [-48, 0, 48, -100, 0, 0, OESTE - 24, OESTE + 24][k], fila = -37 - k * 4, u = MED + (k - 6.5) * 5;   // cada uno espera en su fila; los del oeste, en la calle del medio
    const gira = k > 5 ? [[u, RE + LN], [u, -33]] : [[30, RE + LN], [FIN, -101.6], [FIN, fila], [116, fila], [99, -33]];
    return [[cu + CX, -4], [...va, [-403, -95.7], [-372, RE + LN], ...gira, [cu + 29, -33], [cu + 29, -4]],
      [[cu - 10.5, -4], [cu - 10.5, -29], [SAL, -29], [SAL, RE - LN], [-372, RE - LN], [-404, -99.4], ...viene], k > 5 ? [u, -66] : [124, fila]];
  };
  const piso = (u, v) => Math.max(Y, groundH(...mundo(u, v)));   // detrás de las naves el suelo sube un poco
  {   // el asfalto de las tres, con sus rayas
    const t = canvasTex(128, 128, (c, w, h) => {
      c.fillStyle = '#55585a';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 500; i++) {
        c.fillStyle = `rgba(${i % 2 ? '255,255,255' : '0,0,0'},.05)`;
        c.fillRect(Math.random() * w, Math.random() * h, 3, 3);
      }
      c.fillStyle = '#dcdcd6';
      for (const x of [4, w - 7]) c.fillRect(x, 0, 3, h);
      c.fillRect(w / 2 - 1, 0, 3, h * 0.45);
    });
    t.wrapT = T.RepeatWrapping;
    const m = MAT(0xffffff, 0.95, 0, { map: t, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 });
    // la recta con la vuelta del final hasta el muelle, las otras dos carreteras y las dos calles que cruzan entre las naves
    [[...corre(VIA[0], 0), [-403, -97.6], [-372, RE], [30, RE], [FIN, -103.5], [FIN, -31], [84, -31]], [...corre(VIA[1], -2.5), fon(-250, -48)], [...corre(VIA[2], -2.5), patio(-8, -28)],
      [[MED, RE + 3.6], [MED, -34.6]], [[SAL, RE + 3.6], [SAL, -26]]].forEach((l, k) => {
      const r = ruta(l), n = Math.ceil(r.L / 3), P = [], U = [], I = [], f = [4.1, 6, 6, 5, 4.1][k];
      for (let i = 0; i <= n; i++) {
        const s = (r.L * i) / n, p = r.en(s), q = r.en(s - 1), z = r.en(s + 1), d = Math.hypot(z[0] - q[0], z[1] - q[1]) || 1, a = (z[0] - q[0]) / d, b = (z[1] - q[1]) / d;
        for (const e of [-1, 1]) {
          P.push(p[0] - b * f * e, piso(p[0] - b * f * e, p[1] + a * f * e) + 0.05, p[1] + a * f * e);
          U.push(e > 0 ? 1 : 0, s / 12);
        }
        if (i < n) I.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
      }
      const G = new T.BufferGeometry();
      G.setAttribute('position', new T.Float32BufferAttribute(P, 3));
      G.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
      G.setIndex(I);
      G.computeVertexNormals();
      if (G.attributes.normal.getY(0) < 0) {
        G.setIndex(I.reverse());
        G.computeVertexNormals();
      }
      const o = new T.Mesh(G, m);
      o.receiveShadow = true;
      g.add(o);
    });
    // las flechas del suelo: por la recta hacia el mar, y por el muelle tierra adentro
    const F = new T.Shape([[-1.6, -0.14], [0.3, -0.14], [0.3, -0.5], [1.6, 0], [0.3, 0.5], [0.3, 0.14], [-1.6, 0.14]].map(p => new T.Vector2(...p))), G = new T.ShapeGeometry(F).rotateX(-Math.PI / 2);
    const L = [...[-340, -300, -230, -170, -110, -50, 10, 70, 130, 190].map(u => [u, RE + LN, 0]), [FIN - LN, -70, -Math.PI / 2], ...[220, 170].map(u => [u, -31, Math.PI]),
      [MED - 2.5, -88, -Math.PI / 2], [MED + 2.5, -88, -Math.PI / 2], [SAL, -45, Math.PI / 2], [SAL, -85, Math.PI / 2], [-310, RE - LN, Math.PI], [-350, RE - LN, Math.PI]];
    const m2 = new T.InstancedMesh(G, MAT(0xe8e8e2, 0.9, 0, { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -12 }), L.length), q = new T.Object3D();
    L.forEach(([u, v, h], i) => {
      q.position.set(u, piso(u, v) + 0.07, v);
      q.rotation.y = h;
      q.updateMatrix();
      m2.setMatrixAt(i, q.matrix);
    });
    m2.frustumCulled = false;
    g.add(m2);
  }
  const hasta = (r, [u, v]) => {   // a qué distancia del principio pasa por ahí
    let m = 0, d = 1e9;
    for (let s = 0; s < r.L; s++) {
      const p = r.en(s), e = Math.hypot(p[0] - u, p[1] - v);
      if (e < d) [m, d] = [s, e];
    }
    return m;
  };
  const TRU = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(k => {
    const [sit, va, viene, esp] = SITIO(k), a = va[va.length - 1], n = Math.hypot(sit[0] - a[0], sit[1] - a[1]), K = [0, 1].map(i => sit[i] + ((sit[i] - a[i]) / n) * 4.5);
    const ent = ruta([...va, K]), sal = ruta([K, ...viene]), p0 = esp ? hasta(ent, esp) : ruta(va.slice(0, 4)).L - (k === 8 ? 62 : 25);
    // p1: el siguiente, justo detrás de la esquina. sU y sG: dónde acaban de entrar y dónde empiezan a salir, para no correr por el muelle
    const p1 = ent.L - (esp ? 26 : 46), sU = esp && hasta(ent, k > 5 ? [MED, -95] : [FIN, -90]), sG = esp && hasta(sal, [SAL, -95]);
    const T2 = (esp ? [0, 1, 2, 3] : [0, 1, 2]).map(i => {   // la vuelta al muelle es larga: con tres, la grúa esperaría
      const cab = CAMOD.cabina(COL[(k + (i > 2)) % 6][i % 3]), pla = new T.Mesh(CAMOD.plataforma, CAMOD.mat);
      cab.castShadow = pla.castShadow = true;
      g.add(cab, pla);
      const ob = [1.4, 1.3, 1.3, 1.3, 1.3, 1.3, 1.3].map(r => Object.assign([0, 0, r], { cg: true }));   // para que no se atraviesen andando ni en coche
      OBST.push(...ob);
      return { cab, pla, ob, cc: [0, 0], r: ent, s: [ent.L, p1, p0, p0 - 20][i], v: 0, box: null };
    });
    return { gr: k < 3 || k > 5 && k < 8, cu: sit[0] - CX, sit, ent, sal, p0, p1, sU, sG, T2, n: 0 };
  });
  const coloca = (o, a, b) => {   // de b (atrás) a a (delante)
    o.position.set(a[0], piso(a[0], a[1]), a[1]);
    o.rotation.y = -Math.atan2(a[1] - b[1], a[0] - b[0]);
  };
  // por dónde pasan los camiones en el muelle: ahí no se deja nada en el suelo, que luego lo atraviesan
  const PASOS = TRU.flatMap(q => [q.ent, q.sal].flatMap(r => Array.from({ length: Math.floor(r.L / 2) + 1 }, (_, i) => r.en(i * 2)))).filter(p => p[1] > -60 && p[0] > -760);
  const paso = (u, v, h, a, b) => {   // una cosa en (u, v), girada h, de medio largo a y medio ancho b
    const c = Math.cos(h), s = Math.sin(h);
    return PASOS.some(p => Math.abs((p[0] - u) * c + (p[1] - v) * s) < a + 1.6 && Math.abs((p[1] - v) * c - (p[0] - u) * s) < b + 1.6);
  };
  // el que está en su sitio, parado y vacío
  const listo = k => {
    const t = TRU[k].T2[TRU[k].n];
    return t.r === TRU[k].ent && t.s >= TRU[k].ent.L - 0.02 && !t.box ? t : null;
  };
  function vete(k, box) {   // se lleva la caja
    const q = TRU[k], t = listo(k);
    if (!t) return false;
    Object.assign(t, { box, r: q.sal, s: 0, v: 0, esp: 1.2 });
    q.n = (q.n + 1) % q.T2.length;
    return true;
  }
  function otro(t) {   // otro camión cruzado delante: se le deja pasar
    const [a, b] = [7, 11].map(e => t.r.en(t.s + ADEL + e));
    let antes = true;
    for (const q of TRU) for (const o of q.T2) {
      if (o === t) antes = false;
      if (o === t || !o.cn || !t.cn || Math.hypot(o.cn[0] - a[0], o.cn[1] - a[1]) > 20) continue;
      const l = Math.hypot(t.cc[0] - t.cn[0], t.cc[1] - t.cn[1]) || 1, c = (t.cc[0] - t.cn[0]) / l, s = (t.cc[1] - t.cn[1]) / l, x = o.cn[0] - t.cn[0], y = o.cn[1] - t.cn[1];
      const e = x * c + y * s;   // si va por el mismo carril, espera el de detrás; a la par, el último de la lista
      if (Math.abs(y * c - x * s) < 2.6 && (e > 3 && e < 19 || antes && Math.abs(e) <= 3)) return true;
      for (const p of [o.cc, o.cn, o.r.en(o.s - 9)]) if (Math.hypot(p[0] - a[0], p[1] - a[1]) < 3 || Math.hypot(p[0] - b[0], p[1] - b[1]) < 3) return true;
    }
    return false;
  }
  const LEJOS = 260;   // los del muelle de carga dan media vuelta antes de llegar al final de la carretera, a casi 400 m de la valla
  function mueve(dt) {
    const o = TRU[5], [x, z] = mundo(...o.sit);   // en la carpa del fondo, si no hay nadie cerca, lo cargan ellos
    o.t = listo(5) && Math.hypot(R.x - x, R.z - z) > 140 ? (o.t || 0) + dt : 0;
    if (o.t > 22) vete(5, 1010 + Math.floor(Math.random() * 4));
    for (const q of TRU) q.T2.forEach((t, i) => {
      const sale = t.r === q.sal, N = q.T2.length, puesto = [q.ent.L, q.p1, q.p0, q.p0 - 20][(i - q.n + N) % N], fin = sale ? q.sal.L - (q.sU ? LEJOS : 0) : puesto, d = fin - t.s, s0 = t.s;
      const tope = !q.sU ? clamp(9 + ((sale ? t.s : d) - 170) * 0.06, 9, 20) : sale ? clamp(9 + (t.s - q.sG) * 0.06, 9, 20)
        : Math.min(20, 16 + Math.max(0, 600 - s0) * 0.05, 9 + Math.max(0, q.sU - s0) * 0.06);   // por la carretera, más deprisa
      const f = t.r.en(t.s + 6), tren = window.__MTR && MUTREN.corta(...mundo(...f)), tapa = tren || MUELLE.estorba(...f) || (q.sU || q === TRU[8]) && t.v > 0.2 && otro(t);
      if (t.pasa > 0) t.pasa -= dt;
      t.para = t.v > 0.2 && tapa && !(t.pasa > 0) ? (t.para || 0) + dt : 0;
      if (t.para > 8 && !tren) Object.assign(t, { para: 0, pasa: 7 });   // ya ha esperado bastante: si no, dos que se ceden el paso se quedarían así para siempre
      if (t.esp > 0) t.esp -= dt;
      else if (t.para > 0) t.v = 0.21;
      else {
        t.v = clamp(Math.min(t.v + 2.2 * dt, tope, sale ? 99 : Math.sqrt(Math.max(0, d) * 3)), 0, 20);
        t.s = Math.min(fin, t.s + Math.max(t.v, d > 0.01 ? 0.15 : 0) * dt);
      }
      if (sale && d < 0.1) Object.assign(t, { r: q.ent, s: q.sU ? LEJOS : 0, v: 20, box: null });
      const p = t.r.en(t.s), cola = t.r.en(t.s - 9);
      const n = t.r.en(t.s + ADEL);   // la cabina, por delante de la caja sin tocarla
      coloca(t.cab, t.r.en(t.s + ADEL + 1.6), t.r.en(t.s + ADEL - 1.6));
      t.cab.position.set(n[0], piso(n[0], n[1]), n[1]);
      t.cc = t.r.en(t.s + ADEL + 1.55);
      coloca(t.pla, p, cola);
      t.cn = t.r.en(t.s - 4.5);
      [t.cc, ...[1.3, -0.9, -3.1, -5.3, -7.5, -9.6].map(e => t.r.en(t.s + e))].forEach((e, j) => {
        [t.ob[j][0], t.ob[j][1]] = mundo(...e);
      });
    });
  }
  // lo más alto de los camiones debajo de una caja puesta en (u, v), de medio largo a y medio ancho w. Los que se mueven cuentan ya algo más adelante
  const CAB = 3.98;
  function bulto(u, v, a = 6.1, w = 1.22) {
    let h = 0;
    for (const q of TRU) for (const t of q.T2) {
      if (!t.cn || Math.abs(t.cn[0] - u) > 24 || Math.abs(t.cn[1] - v) > 24) continue;
      const f = t.v > 0.3 ? 2.5 : 0, da = [t.cab, t.pla].map(o => [Math.cos(o.rotation.y), -Math.sin(o.rotation.y)]);
      const da_ = ([c, s], [x, z], L) => Math.abs(x + c * f - u) < a + Math.abs(c) * (L + f) + Math.abs(s) * 1.25 && Math.abs(z + s * f - v) < w + Math.abs(s) * (L + f) + Math.abs(c) * 1.25;
      if (da_(da[0], t.cc, 1.2)) h = Math.max(h, CAB);
      if (da_(da[1], t.cn, 6.15)) h = Math.max(h, PLAT - Y + (!t.box ? 0 : t.box < 1000 ? 2.6 : 1.95));
    }
    return h;
  }
  function empuja() {   // si un camión te alcanza andando, te aparta
    if (R.state !== 'walk' || WK.ph !== 'free' || !GAME.running) return;
    for (const q of TRU) for (const t of q.T2) for (const o of t.ob) {
      const x = R.x - o[0], z = R.z - o[1], d = Math.hypot(x, z), r = o[2] + 0.3;
      if (d > r) continue;
      R.x = o[0] + (x / (d || 1)) * r;
      R.z = o[1] + (z / (d || 1)) * r;
    }
  }
  let ver = true;
  function tick(dt) {
    const d = Math.hypot(camera.position.x - O[0], camera.position.z - O[1]);
    ver = d < (NM ? 900 : 1800);
    g.visible = ver;
    if (d < 1100) {
      mueve(dt);
      empuja();
    }
    pasan(dt);
    relevo(dt);
    aparta();
  }
  // cómo se llama cada sitio
  function zona(x, z) {
    if (window.__PUE) {
      const [a, b] = NAVEMOD.local(x, z);
      if (Math.abs(a) < NAVEMOD.LX && Math.abs(b) < NAVEMOD.LZ) return 'NAVE DE BOBINAS';
    }
    if (z > 640 && x > 1474 && BORDE.dentro(x, z) && (x < 1690 || (z - 634) * 0.945 - (x - 1678.5) * 0.327 > 108)) return 'MUELLE DEL ALTO HORNO';
    if (x < 1690 || x > 2560 || z > 860 || z < -190) return null;
    const [u, v] = local(x, z);
    if (Math.abs(v) < 42 && u > -345 && u < 95) return 'MUELLE DE CARGA';
    if (v > 644 && v < 740 && u > -375 && u < 130) return 'CARPAS DEL PUERTO';
    if (z > 150) return z > 190 && x > 1700 ? 'DÁRSENA DEL PUERTO' : null;
    if (x > 1845 && x < 2045) return 'PUERTO PESQUERO';
    return x > 2045 && x < 2400 ? 'ASTILLERO' : null;
  }
  return { g, Y, zona, HAT, V0, PC, PLAT, nave, nave2, BAR, barco, casco, cambia, relevo: TUR[0], TUR, OESTE, PASA, pasan, fondo, sur, CX, TRU, mundo, local, patio, enBarco, listo, paso, vete, bulto, tick, pon, caja, choca, estorba: () => false, cerca: () => ver };
})();
window.__MUE = MUELLE;
