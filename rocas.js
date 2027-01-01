'use strict';
// =====================================================================================
//  LAS ROCAS: el monte de arenisca con sus cañones, los seis pasos y las puertas de estacas. Cada piedra es una forma distinta, cortada a golpes, y de esas mismas piedras
//  sale la altura que pisan las ruedas y los pies (ALT): se pisa justo lo que se ve. Todo sale de una semilla: igual para todos los jugadores.
//  Los pasos: los bolos, la escalera, el cañón, los puentes cruzados, la cumbre y la losa.
// =====================================================================================
const ROCAS = (() => {
  const { X, Z, U, V, P, borde, dentro } = ROCAM, NM = IS_MOBILE, G = new T.Group(), Y0 = groundH(X, Z);
  world.add(G);
  let sem = 7;
  const az = () => {   // siempre los mismos números, en el mismo orden
    sem = (sem + 0x6d2b79f5) | 0;
    let t = Math.imul(sem ^ (sem >>> 15), 1 | sem);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }, entre = (a, b) => a + (b - a) * az();

  // =====================================================================================
  //  EL CAMINO Y EL RELIEVE de debajo de las piedras
  // =====================================================================================
  const EJE = new T.CatmullRomCurve3(P.map(p => V3(p[0], 0, p[1])), false, 'centripetal'), LARGO = EJE.getLength(), N = 260;
  const PT = EJE.getSpacedPoints(N).map(p => [p.x, p.z]);
  const punto = s => {   // [u, v, rumbo] a s metros de la salida
    const k = clamp(s / LARGO, 0, 1) * N, i = Math.min(N - 1, Math.floor(k)), a = PT[i], b = PT[i + 1], f = k - i;
    return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), Math.atan2(b[1] - a[1], b[0] - a[0])];
  };
  function lejosDe(u, v) {   // [metros al camino, por dónde de él]
    let d = 1e9, k = 0;
    for (let i = 0; i <= N; i++) {
      const q = (PT[i][0] - u) ** 2 + (PT[i][1] - v) ** 2;
      if (q < d) {
        d = q;
        k = i;
      }
    }
    return [Math.sqrt(d), k / N * LARGO];
  }
  // la distancia al camino se pregunta muchísimo: se calcula una vez cada 40 cm
  const PD = 0.4, DX = Math.ceil(2 * U / PD) + 2, DZ = Math.ceil(2 * V / PD) + 2, DIS = new Float32Array(DX * DZ);
  for (let j = 0; j < DZ; j++) for (let i = 0; i < DX; i++) DIS[j * DX + i] = lejosDe(i * PD - U, j * PD - V)[0];
  const dist = (u, v) => {
    const p = clamp((u + U) / PD, 0, DX - 1.001), q = clamp((v + V) / PD, 0, DZ - 1.001), i = p | 0, j = q | 0, f = p - i, g = q - j, k = j * DX + i;
    return (DIS[k] * (1 - f) + DIS[k + 1] * f) * (1 - g) + (DIS[k + DX] * (1 - f) + DIS[k + DX + 1] * f) * g;
  };
  const ondas = (u, v) => 0.5 * Math.sin(u * 0.9 + 1.3 * Math.sin(v * 0.5)) * Math.cos(v * 0.8 + 0.7) + 0.5 * Math.sin(u * 2.1 - v * 1.7) * Math.cos(v * 2.3 + u * 0.6);
  const lomas = (u, v) => 0.5 + 0.5 * Math.sin(u * 0.34 + 1.1 * Math.sin(v * 0.21 + 1)) * Math.cos(v * 0.29 - u * 0.12 + 0.6);   // las cúpulas de arenisca
  const ESC = [-18, -14.4, -10.8, -7.2], ALE = 0.43, CU = [6, 7];   // los escalones y el centro de la cumbre
  // los montones de los puentes cruzados: uno a cada lado, a la distancia que hay entre los dos ejes. Así una rueda de delante y la contraria de atrás
  // suben a la vez, las otras dos cuelgan y los ejes se cruzan en aspa. De [u, v] salen n montones, siguiendo el camino: [u, v, rumbo, lado]
  const PASO = 2.9, tanda = (u, v, n) => Array.from({ length: n }, (_, i) => {
    const q = punto(lejosDe(u, v)[1] + i * PASO), l = i % 2 ? -1 : 1;
    return [q[0] - Math.sin(q[2]) * 0.98 * l, q[1] + Math.cos(q[2]) * 0.98 * l, q[2], l];
  });
  const PUE = tanda(-11.5, 29, 5), MONTONES = [...PUE, ...tanda(-14.5, -29.5, 4), ...tanda(8.6, -6, 4)], ALTOM = 1.15;
  const orla = (u, v) => smooth(0, 0.34, borde(u + X, v + Z) + 0.09 * ondas(u * 0.4, v * 0.4));   // por fuera baja hasta el campo, sin corte
  const enCanon = v => smooth(-6, -1.5, v) * (1 - smooth(11, 15.5, v));
  // el monte de arenisca: paredes redondas a los lados del camino, que en el cañón se cierran en V; la cumbre y los escalones
  function relieve(u, v) {
    const r = Math.hypot((u - CU[0]) * 1.02, v - CU[1]), cima = 5 * (1 - smooth(2.8, 17.2, r + 0.5 * ondas(u, v) * smooth(3, 6, r)));
    let t = 0;
    for (const e of ESC) t += ALE * smooth(e - 0.35, e + 0.25, v + 0.12 * Math.sin(u * 2.2));
    const a = Math.abs(u + 21), cn = enCanon(v) * (1 - smooth(8, 12, a));
    let h = Math.max(cima, t * (1 - smooth(15, 24, v)) * (1 - smooth(5, 12, a)));
    const d = lerp(dist(u, v), Math.abs(u + 21 + 0.72 * Math.sin(v * 0.72)), cn);
    const alta = lerp(1.2 + 3.3 * lomas(u, v), 6 + 1.2 * lomas(u * 1.4, v), cn) * smooth(5, 15.5, r) * smooth(7, 14, Math.hypot(u - 24, v + 25));
    h += alta * smooth(lerp(1.75, 0.35, cn), lerp(5.6, 5.1, cn), d);
    for (const [pu, pv, a] of MONTONES) {
      const x = u - pu, z = v - pv;
      if (x * x + z * z > 3) continue;
      const q = Math.hypot((x * Math.cos(a) + z * Math.sin(a)) / 1.7, (z * Math.cos(a) - x * Math.sin(a)) / 1.02);
      if (q < 1) h += ALTOM * (0.5 + 0.5 * Math.cos(Math.max(0, q - 0.12) / 0.88 * Math.PI));
    }
    return h + 0.05 * Math.sin(h * 7 + 0.8 * ondas(u * 0.5, v * 0.5)) * smooth(0.6, 1.6, h) * smooth(1.6, 2.4, d) + 0.04 * ondas(u * 1.3, v * 1.3);   // las capas de la arenisca
  }

  // =====================================================================================
  //  LAS PIEDRAS: una bola cortada por planos al azar, con las aristas gastadas
  // =====================================================================================
  function piedra(n, r, cortes, plana) {
    const g = new T.IcosahedronGeometry(1, n), A = g.attributes.position, C = [], v = V3(), f = [az() * 9, az() * 9, az() * 9];
    for (let i = 0; i < cortes; i++) {
      const y = entre(-0.5, 1), a = az() * TAU, q = Math.sqrt(Math.max(0, 1 - y * y));
      C.push([Math.cos(a) * q, y, Math.sin(a) * q, entre(0.6, 0.86)]);
    }
    if (plana) C.push([entre(-0.06, 0.06), 1, entre(-0.06, 0.06), plana]);
    for (let i = 0; i < A.count; i++) {
      v.fromBufferAttribute(A, i);
      let k = 1;
      for (const c of C) {
        const d = v.x * c[0] + v.y * c[1] + v.z * c[2];
        if (d > 0.05) {   // el mínimo, pero suavizado: así la arista queda redonda
          const q = c[3] / d, m = clamp(0.5 + (k - q) / 0.14, 0, 1);
          k = lerp(k, q, m) - 0.035 * m * (1 - m);
        }
      }
      k *= 1 + 0.035 * Math.sin(v.x * 5 + f[0]) * Math.sin(v.y * 6 + f[1]) + 0.03 * Math.sin(v.z * 9 + f[2] + v.x * 4);
      A.setXYZ(i, v.x * k * r[0], v.y * k * r[1], v.z * k * r[2]);
    }
    return g;
  }
  const L = [];   // { u, v, y, r: [medios], giro, inc, cl: 0 grande, 1 mediana, 2 del camino, n: cortes, pl: lo plana que es }
  const pon = (u, v, r, cl, hunde, giro = az() * TAU, pl = 0, inc = 0.12) => {
    L.push({ u, v, y: relieve(u, v) + r[1] * hunde, r, giro, ix: entre(-inc, inc), iz: entre(-inc, inc), cl, pl, n: cl ? 7 : 10 });
  };
  // los bolos: el camino sembrado de cantos gordos, medio enterrados
  for (let i = 0; i < 46; i++) {
    const u = entre(-12.5, 10), r = entre(0.4, 0.74);
    pon(u, -31 + entre(-1.9, 1.9), [r * entre(0.9, 1.3), r * 0.72, r], 2, entre(-0.55, -0.28));
  }
  // la escalera: losas que hacen de borde en cada escalón
  for (const e of ESC) for (let i = -2; i <= 2; i++) pon(-21 + i * 1.32 + entre(-0.1, 0.1), e + 0.34 + entre(-0.12, 0.12), [0.82, 0.36, 0.62], 1, -0.62, entre(-0.12, 0.12), 0.72, 0.035);
  // los puentes: cada montón, coronado por una piedra
  for (const [pu, pv, h] of PUE) pon(pu, pv, [0.8, 0.3, 0.55], 1, -0.62, -h + entre(-0.3, 0.3), 0.7, 0.05);
  // resaltes en la subida a la cumbre
  for (const [u, v] of [[8.9, 23], [7, 22.6], [8.6, 19], [6.9, 18.6], [7.9, 15.4]]) pon(u, v, [0.75, 0.26, 0.55], 1, -0.45, entre(-0.4, 0.4), 0.7, 0.05);
  // las caídas de las paredes, al borde del camino
  const cabe = (u, v, r, aire) => {
    if (borde(u + X, v + Z) < 0.1 || lejosDe(u, v)[0] < r + aire) return false;
    if (ROCAM.SITIOS.some(s => Math.hypot(s.x - X - u, s.z - Z - v) < r + 4) || u > 15 && v < -14 && v > -34) return false;
    return !L.some(o => o.cl === 0 && Math.hypot(o.u - u, o.v - v) < (r + o.r[0]) * 0.72);
  };
  for (let s = 1; s < LARGO - 7; s += 4.2) for (const k of [-1, 1]) {
    const [u, v, h] = punto(s), r = entre(0.5, 1.1), d = r + entre(1.7, 2.6), a = u - Math.sin(h) * d * k, b = v + Math.cos(h) * d * k;
    if (relieve(a, b) > 2.4 || Math.hypot(a - CU[0], b - CU[1]) < 5.5 || !cabe(a, b, r, 1.5)) continue;
    pon(a, b, [r * entre(0.95, 1.3), r * entre(0.7, 1.05), r], 0, entre(-0.1, 0.28), az() * TAU, az() < 0.3 ? 0.66 : 0, 0.25);
  }
  for (let i = 0; i < 260 && L.length < 150; i++) {   // y sueltas por el resto
    const u = entre(-U, U), v = entre(-V, V), r = az() < 0.3 ? entre(0.8, 1.6) : entre(0.28, 0.7);
    if (relieve(u, v) < 2.2 && cabe(u, v, r, 1.55)) pon(u, v, [r * entre(0.9, 1.4), r * entre(0.6, 0.9), r], r > 0.75 ? 0 : 1, entre(-0.25, 0.15));
  }

  // =====================================================================================
  //  LA ALTURA: una cuadrícula de 20 cm con lo más alto de cada sitio
  // =====================================================================================
  const PA = 0.2, NX = Math.ceil(2 * U / PA) + 1, NZ = Math.ceil(2 * V / PA) + 1, BAS = new Float32Array(NX * NZ), ALT = new Float32Array(NX * NZ);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const u = i * PA - U, v = j * PA - V, k = orla(u, v);
    ALT[j * NX + i] = BAS[j * NX + i] = k ? relieve(u, v) * k : 0;
  }
  const a = V3(), b = V3(), c = V3(), M = new T.Matrix4(), QQ = new T.Quaternion(), EU = new T.Euler();
  function graba(g) {   // pasa los triángulos de una piedra, ya en su sitio, a la cuadrícula
    const A = g.attributes.position, n = A.count;
    for (let t = 0; t < n; t += 3) {
      a.fromBufferAttribute(A, t);
      b.fromBufferAttribute(A, t + 1);
      c.fromBufferAttribute(A, t + 2);
      const D = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
      if (Math.abs(D) < 1e-7) continue;
      const i0 = Math.max(0, Math.ceil((Math.min(a.x, b.x, c.x) + U) / PA)), i1 = Math.min(NX - 1, Math.floor((Math.max(a.x, b.x, c.x) + U) / PA));
      const j0 = Math.max(0, Math.ceil((Math.min(a.z, b.z, c.z) + V) / PA)), j1 = Math.min(NZ - 1, Math.floor((Math.max(a.z, b.z, c.z) + V) / PA));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = i * PA - U, z = j * PA - V, p = ((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / D, q = ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / D;
        if (p < -0.01 || q < -0.01 || p + q > 1.01) continue;
        const y = p * a.y + q * b.y + (1 - p - q) * c.y, k = j * NX + i;
        if (y > ALT[k]) ALT[k] = y;
      }
    }
  }
  const lee = (T_, x, z) => {
    const u = clamp((x - X + U) / PA, 0, NX - 1.001), v = clamp((z - Z + V) / PA, 0, NZ - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * NX + i;
    return (T_[k] * (1 - f) + T_[k + 1] * f) * (1 - g) + (T_[k + NX] * (1 - f) + T_[k + NX + 1] * f) * g;
  };
  const g0 = groundH, cerca = (x, z) => Math.abs(x - X) < U && Math.abs(z - Z) < V;
  const suelo = (x, z) => g0(x, z);   // el campo sin piedras
  groundH = (x, z) => (cerca(x, z) ? g0(x, z) + lee(ALT, x, z) : g0(x, z));
  const alto = (x, z) => (cerca(x, z) ? lee(ALT, x, z) : 0);   // lo que se levanta el campo
  const bulto = (x, z) => (cerca(x, z) ? lee(ALT, x, z) - lee(BAS, x, z) : 0);   // lo que sobresale la piedra que haya ahí

  // =====================================================================================
  //  EL DIBUJO: arenisca naranja, a capas, con la pátina negra que chorrea por las paredes y la goma de las ruedas en el camino
  // =====================================================================================
  const veta = canvasTex(512, 512, (x, w, h) => {
    x.fillStyle = '#d2d0cc';
    x.fillRect(0, 0, w, h);
    const s0 = sem;
    for (let i = 0; i < 2600; i++) {   // el grano
      const q = 120 + az() * 130 | 0;
      x.fillStyle = `rgba(${q},${q - 4},${q - 10},${0.05 + az() * 0.14})`;
      x.beginPath();
      x.ellipse(az() * w, az() * h, 1 + az() * 9, 1 + az() * 4, az() * 3, 0, TAU);
      x.fill();
    }
    for (let i = 0; i < 70; i++) {   // los estratos, finos y tumbados
      const q = az() * h, l = 60 + az() * 300;
      x.strokeStyle = `rgba(${az() < 0.5 ? '90,62,48' : '255,244,232'},${0.05 + az() * 0.1})`;
      x.lineWidth = 1 + az() * 5;
      x.beginPath();
      x.moveTo(az() * w - 80, q);
      x.bezierCurveTo(l * 0.5, q + entre(-14, 14), l, q + entre(-14, 14), l * 1.6, q + entre(-8, 8));
      x.stroke();
    }
    for (let i = 0; i < 9; i++) {   // las grietas
      let p = az() * w, q = az() * h, d = az() * TAU;
      x.strokeStyle = `rgba(48,34,26,${0.1 + az() * 0.16})`;
      x.lineWidth = 0.5 + az() * 0.8;
      x.beginPath();
      x.moveTo(p, q);
      for (let j = 0; j < 7; j++) {
        d += entre(-0.6, 0.6);
        p += Math.cos(d) * 14;
        q += Math.sin(d) * 14;
        x.lineTo(p, q);
      }
      x.stroke();
    }
    sem = s0;
  });
  veta.wrapS = veta.wrapT = T.RepeatWrapping;
  const mR = MAT(0xffffff, 0.94, 0, { map: veta, vertexColors: true, ...(NM ? {} : { bumpMap: veta, bumpScale: 1.1 }) });
  const TON = [0xcf9c7c, 0xd6a98a, 0xc28c6c, 0xcbab94, 0xbb9179], col = new T.Color(), tie = new T.Color(0x9b7f58), liq = new T.Color(0xa9a468);
  // las piedras se juntan por trozos del campo: fuera de la vista, no se dibujan
  const TROZO = new Map();
  for (const o of L) {
    const g = piedra(NM ? [4, 3, 2][o.cl] : [7, 5, 4][o.cl], o.r, o.n, o.pl);
    M.compose(V3(o.u, o.y, o.v), QQ.setFromEuler(EU.set(o.ix, o.giro, o.iz)), V3(1, 1, 1));
    g.applyMatrix4(M);
    graba(g);
    // los vértices van sueltos: las normales se suman por sitio, para que la piedra salga redondeada y no de caras
    const A = g.attributes.position, n = A.count, H = new Map(), cl = new Float32Array(n * 3), uv = new Float32Array(n * 2), nn = new Float32Array(n * 3), key = i => `${A.getX(i).toFixed(3)},${A.getY(i).toFixed(3)},${A.getZ(i).toFixed(3)}`;
    const KE = Array.from({ length: n }, (_, i) => key(i));
    for (let i = 0; i < n; i += 3) {
      a.fromBufferAttribute(A, i);
      b.fromBufferAttribute(A, i + 1).sub(a);
      c.fromBufferAttribute(A, i + 2).sub(a);
      b.cross(c);
      for (let k = 0; k < 3; k++) {
        const q = H.get(KE[i + k]) || [0, 0, 0];
        q[0] += b.x;
        q[1] += b.y;
        q[2] += b.z;
        H.set(KE[i + k], q);
      }
    }
    const tono = TON[az() * TON.length | 0], cla = entre(0.86, 1.1), f = az() * 9;
    for (let i = 0; i < n; i++) {
      const q = H.get(KE[i]), l = Math.hypot(...q) || 1, x = A.getX(i), y = A.getY(i), z = A.getZ(i), pie = y - relieve(x, z);
      nn.set([q[0] / l, q[1] / l, q[2] / l], i * 3);
      uv.set([(x * 0.8 + y * 0.55) * 0.42, (z * 0.8 - y * 0.55) * 0.42], i * 2);
      const man = smooth(0.25, 0.8, Math.sin(x * 2.3 + f) * Math.sin(z * 2.7 - f) * 0.6 + q[1] / l * 0.5);
      col.setHex(tono).lerp(liq, man * 0.34).lerp(tie, 0.75 * (1 - smooth(0, 0.3, pie))).multiplyScalar(cla * (0.6 + 0.4 * smooth(-0.05, 0.5, pie)) * (0.86 + 0.14 * q[1] / l));
      cl.set([col.r, col.g, col.b], i * 3);
    }
    const k = (o.u > 0 ? 1 : 0) + (o.v > 12 ? 4 : o.v > -12 ? 2 : 0), q = TROZO.get(k) || { p: [], n: [], c: [], u: [] };
    q.p.push(A.array);
    q.n.push(nn);
    q.c.push(cl);
    q.u.push(uv);
    TROZO.set(k, q);
  }
  const junta = S => {
    const r = new Float32Array(S.reduce((s, q) => s + q.length, 0));
    let i = 0;
    for (const q of S) {
      r.set(q, i);
      i += q.length;
    }
    return r;
  };
  const mete = (g, m, som = true) => {
    const o = new T.Mesh(g, m);
    o.castShadow = som;
    o.receiveShadow = true;
    G.add(o);
    return o;
  };
  let tri = 0;
  for (const q of TROZO.values()) {
    const g = new T.BufferGeometry();
    for (const [n, k, t] of [['position', 'p', 3], ['normal', 'n', 3], ['color', 'c', 3], ['uv', 'u', 2]]) g.setAttribute(n, new T.BufferAttribute(junta(q[k]), t));
    tri += g.attributes.position.count / 3;
    mete(g, mR).position.set(X, Y0, Z);
  }
  // el suelo: todo el monte de arenisca
  {
    const pa = NM ? 0.55 : 0.34, nx = Math.ceil(2 * U / pa), nz = Math.ceil(2 * V / pa), p = [], n = [], k3 = [], uv = [], ix = [], roc = new T.Color(), cla2 = new T.Color(0xeccbb0), cla3 = new T.Color(0xc08161), hue = new T.Color(0x57483f);
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const u = i / nx * 2 * U - U, v = j / nz * 2 * V - V, e = borde(u + X, v + Z), k = orla(u, v), h = relieve(u, v) * k, E = 0.15;
      p.push(u, g0(u + X, v + Z) - Y0 + h + lerp(-0.5, 0.025, smooth(-0.02, 0.07 + 0.05 * ondas(u, v), e)), v);
      const dx = (relieve(u + E, v) - relieve(u - E, v)) / (2 * E) * k, dz = (relieve(u, v + E) - relieve(u, v - E)) / (2 * E) * k, l = Math.hypot(dx, 1, dz);
      n.push(-dx / l, 1 / l, -dz / l);
      uv.push(u * 0.21 + h * 0.1, v * 0.21 + h * 0.17);
      const d = dist(u, v), q = smooth(0.02, 0.3, e + 0.08 * ondas(u, v)), ca = h * 2.6 + 0.9 * ondas(u * 0.45, v * 0.45) + u * 0.1;
      const capa = 0.5 + 0.5 * Math.sin(ca * 2.1) * Math.cos(ca * 0.83 + 1), pend = 1 - 1 / l;
      const negro = clamp(smooth(0.3, 0.75, pend * 1.5 + 0.35 * ondas(u * 1.1, v * 0.5)) * smooth(0.35, 0.7, 0.5 + 0.5 * Math.sin(u * 1.9 + 2 * Math.sin(v * 1.3))) * 0.55, 0, 1);
      const goma = smooth(1.5, 0.5, Math.abs(d - 0.25)) * (0.5 + 0.35 * ondas(u * 0.9, v * 0.9)) * smooth(0.15, 0.5, h + 0.2);
      col.copy(tie).lerp(roc.setHex(0xd9a280).lerp(cla2, capa * 0.55).lerp(cla3, smooth(0.62, 0.95, 1 - capa) * 0.5), q).lerp(hue, clamp(negro + goma * 0.72, 0, 0.8) * q).multiplyScalar(0.97 + 0.07 * ondas(u * 0.7, v * 0.7));
      k3.push(col.r, col.g, col.b);
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const q = j * (nx + 1) + i;
      if (borde(i / nx * 2 * U - U + X, j / nz * 2 * V - V + Z) > -0.25) ix.push(q, q + nx + 1, q + 1, q + 1, q + nx + 1, q + nx + 2);
    }
    const g = new T.BufferGeometry();
    for (const [m, s, t] of [['position', p, 3], ['normal', n, 3], ['color', k3, 3], ['uv', uv, 2]]) g.setAttribute(m, new T.Float32BufferAttribute(s, t));
    g.setIndex(ix);
    tri += ix.length / 3;
    mete(g, mR, false).position.set(X, Y0, Z);
  }

  // =====================================================================================
  //  LOS PASOS: sus puertas de estacas (la cinta roja a la derecha y la verde a la izquierda), sus tablillas, la bandera y las matas
  // =====================================================================================
  const { cil } = COCHES, pal = [], tabl = new T.Group(), alt = (u, v) => groundH(u + X, v + Z) - Y0;
  G.add(tabl);
  const sDe = (u, v) => lejosDe(u, v)[1];
  const PASOS = [['Los bolos', sDe(10.5, -31.4)], ['La escalera', sDe(-21, -20.3)], ['El cañón', sDe(-21, -4.2)], ['Los puentes', sDe(-11.6, 29.3)], ['La cumbre', sDe(8, 23.8)],
    ['La losa', sDe(6, 1)]].map(([n, s]) => ({ n, s }));
  const MAD = 0x8d6a42, palo = (u, v, h, c) => {
    const y = alt(u, v), t = entre(-0.05, 0.05);
    pal.push([new T.CylinderGeometry(0.035, 0.045, h + 0.3, 9), MAD, [u, y + h / 2 - 0.15, v], [t, 0, -t]]);
    if (c) for (const k of [0.1, 0.24]) pal.push([new T.CylinderGeometry(0.044, 0.044, 0.1, 9), c, [u + t * h * 0.5, y + h - k, v + t * h * 0.5], [t, 0, -t]]);
  };
  function tablilla(txt, n, u, v, h) {
    const t = canvasTex(512, 160, (x, w, q) => {
      x.fillStyle = '#9a7448';
      x.fillRect(0, 0, w, q);
      for (let i = 0; i < 60; i++) {
        x.fillStyle = `rgba(${60 + az() * 60 | 0},${40 + az() * 30 | 0},20,.16)`;
        x.fillRect(0, az() * q, w, 1 + az() * 4);
      }
      x.fillStyle = '#fff6e2';
      x.font = '800 74px system-ui, Arial';
      x.textBaseline = 'middle';
      x.fillText(n, 26, 84);
      x.font = '700 58px system-ui, Arial';
      x.fillText(txt, 92, 84);
    });
    const o = new T.Mesh(FORMAS.piel(10, 4, (p, q) => {   // una tabla algo combada, no una placa
      const e = 0.5 - 0.02 * Math.sin(p * 9) - 0.03 * (Math.abs(p - 0.5) * 2) ** 6;
      return [(p - 0.5) * 1.25, (q - 0.5) * 0.4 * e * 2, 0.02 * Math.cos((p - 0.5) * 3)];
    }, (_, p, q) => [p, q]), MAT(0xffffff, 0.85, 0, { map: t, side: T.DoubleSide }));
    o.position.set(u, alt(u, v) + 1.02, v);
    o.rotation.y = -h - Math.PI / 2;
    o.castShadow = true;
    tabl.add(o);
    for (const s of [-0.45, 0.45]) palo(u + Math.sin(h) * s - Math.cos(h) * -0.06, v - Math.cos(h) * s + Math.sin(h) * 0.06, 1.28);
  }
  PASOS.forEach((p, i) => {
    const [u, v, h] = punto(p.s), A = 1.62;
    Object.assign(p, { u, v, h, x: u + X, z: v + Z });
    for (const k of [-1, 1]) palo(u - Math.sin(h) * A * k, v + Math.cos(h) * A * k, 1.35, k > 0 ? 0xd23028 : 0x2f9a4a);
    tablilla(p.n, i + 1, u - Math.sin(h) * 2.5 + Math.cos(h) * 0.1, v + Math.cos(h) * 2.5 + Math.sin(h) * 0.1, h);
  });
  const META = { s: LARGO - 2.5 };
  {
    const [u, v, h] = punto(META.s);
    for (const k of [-1, 1]) palo(u - Math.sin(h) * 1.9 * k, v + Math.cos(h) * 1.9 * k, 1.7, 0xf2c21a);
  }
  for (const [u, v] of ROCAM.ARGOLLAS) {   // las argollas de hierro, atornilladas a la roca
    const y = alt(u, v);
    pal.push([cil(0.17, 0.05, 20), 0x3a3f44, [u, y + 0.03, v]], [new T.TorusGeometry(0.13, 0.027, 10, 26), 0xd9a22b, [u, y + 0.17, v], [0, u, 0]]);
    for (let i = 0; i < 4; i++) pal.push([cil(0.022, 0.05, 6), 0x9aa0a5, [u + Math.cos(i * 1.57) * 0.12, y + 0.07, v + Math.sin(i * 1.57) * 0.12]]);
  }
  const BAN = [CU[0] - 2.7, CU[1] + 0.4];   // la bandera de la cumbre y su montón de piedras
  pal.push([cil(0.03, 3.4, 10), 0xe8e6e0, [BAN[0], alt(...BAN) + 1.6, BAN[1]]], [new T.SphereGeometry(0.05, 10, 8), 0xd9b64a, [BAN[0], alt(...BAN) + 3.32, BAN[1]]]);
  const tela = new T.Mesh(new T.PlaneGeometry(1.15, 0.7, 12, 5).translate(0.6, 0, 0), MAT(0xe2582a, 0.75, 0, { side: T.DoubleSide })), T0 = tela.geometry.attributes.position.clone();
  tela.position.set(BAN[0], alt(...BAN) + 2.92, BAN[1]);
  tela.castShadow = true;
  const ob = mete(mergeParts(pal), MAT(0xffffff, 0.8, 0, { vertexColors: true }));
  for (const o of [ob, tabl]) o.position.set(X, Y0, Z);
  tabl.add(tela);
  // las matas secas entre las piedras
  {
    const t = canvasTex(128, 128, (x, w, h) => {
      x.clearRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) {
        const p = w / 2 + entre(-16, 16), q = p + entre(-52, 52), r = entre(8, 70);
        x.strokeStyle = ['#c9b67a', '#a8a066', '#b3a06a', '#8a8a58'][az() * 4 | 0];
        x.lineWidth = 1 + az() * 1.8;
        x.beginPath();
        x.moveTo(p, h);
        x.quadraticCurveTo(p, h * 0.55, q, r);
        x.stroke();
      }
    });
    const g = mergeParts([0, 1, 2].map(i => [new T.PlaneGeometry(1, 0.7).translate(0, 0.33, 0), 0xffffff, [0, 0, 0], [0, i * Math.PI / 3, 0]])), K = [], n = NM ? 60 : 130;
    for (let i = 0; i < 1500 && K.length < n; i++) {
      const u = entre(-U, U), v = entre(-V, V);
      if (borde(u + X, v + Z) > 0.08 && lejosDe(u, v)[0] > 1.7 && bulto(u + X, v + Z) < 0.05 && Math.hypot(u - CU[0], v - CU[1]) > 5 && relieve(u, v) < 2.6) K.push([u, v]);
    }
    const o = new T.InstancedMesh(g, MAT(0xffffff, 0.95, 0, { map: t, alphaTest: 0.35, side: T.DoubleSide }), K.length);
    K.forEach(([u, v], i) => {
      const s = entre(0.35, 0.85);
      M.compose(V3(u, alt(u, v) - 0.03, v), QQ.setFromEuler(EU.set(0, az() * 6, 0)), V3(s, s * entre(0.8, 1.2), s));
      o.setMatrixAt(i, M);
    });
    o.position.set(X, Y0, Z);
    o.receiveShadow = true;
    G.add(o);
  }
  G.updateMatrixWorld(true);

  function tick(t) {
    const d = Math.hypot(camera.position.x - X, camera.position.z - Z);
    G.visible = d < (NM ? 260 : 480);
    if (d > 90) return;
    const A = tela.geometry.attributes.position;
    for (let i = 0; i < A.count; i++) {
      const x = T0.getX(i);
      A.setZ(i, Math.sin(x * 5 - t * 7) * 0.09 * x);
      A.setY(i, T0.getY(i) - 0.05 * x * x + Math.sin(x * 3 - t * 5) * 0.03 * x);
    }
    A.needsUpdate = true;
    tela.geometry.computeVertexNormals();
  }
  // a qué se puede enganchar: [x, y, z, si es argolla]
  const ANCLAS = [...ROCAM.ARGOLLAS.map(([u, v]) => [u + X, groundH(u + X, v + Z) + 0.2, v + Z, 1]),
    ...L.filter(o => !o.cl).map(o => [o.u + X, groundH(o.u + X, o.v + Z) - 0.1, o.v + Z, 0])];
  const mundo = (u, v) => [u + X, v + Z];
  return { G, PASOS, ANCLAS, META, LARGO, CU, punto, mundo, suelo, bulto, alto, dentro, cerca, tick, lejosDe: (x, z) => lejosDe(x - X, z - Z), cuantos: L.length, tri };
})();
window.__ROC = ROCAS;
