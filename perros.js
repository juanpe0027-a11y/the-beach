'use strict';
// =====================================================================================
//  LA PLAYA DE PERROS, junto al Náutico: gente en el agua tirándoles la pelota, una pareja bañándose con el suyo, dos que se persiguen por la orilla,
//  uno de paseo y otro tumbado con su dueña. Si te acercas a los que van sueltos, vienen a saludarte. Son inventados y cada jugador ve los suyos.
//
//  Los sitios van en metros desde la orilla: a, a lo largo; b, hacia el mar (negativo, arena). Cada perro mira a +Z y se mueve con anda(); posa() le
//  coloca las patas: al paso, al galope, nadando, sentado o tumbado. El cuerpo se hace con aros (tubo), y cada raza pone sus colores.
// =====================================================================================
const PERROS = (() => {
  const C = { x: -426, z: -47.8 }, LEJOS = 150, POCOS = FLOJO || IS_MOBILE;
  // hacia dónde está el mar: por donde más baja el suelo
  let mx = 0, mz = 0;
  for (let i = 0; i < 24; i++) {
    const c = Math.cos(i / 24 * TAU), s = Math.sin(i / 24 * TAU), h = groundH(C.x + c * 25, C.z + s * 25);
    mx -= c * h;
    mz -= s * h;
  }
  { const l = Math.hypot(mx, mz) || 1; mx /= l; mz /= l; }
  const hasta = (a, h) => {   // cuánto hay que ir hacia el mar para que el suelo quede a esa altura
    let b = -45;
    while (b < 60 && groundH(C.x - mz * a + mx * b, C.z + mx * a + mz * b) > h) b += 0.25;
    return b;
  };
  const sitio = (a, b) => [C.x - mz * a + mx * b, C.z + mx * a + mz * b], fondo = (a, h) => sitio(a, hasta(a, h)), lado = (x, z) => (z - C.z) * mx - (x - C.x) * mz, RMAR = Math.atan2(mz, mx);

  // =====================================================================================
  //  LOS PERROS
  // =====================================================================================
  const H0 = 0.42, SEG = 18, mancha = (x, y, z, k = 1) => Math.sin(x * 23 * k + 1.3) * Math.sin(y * 19 * k + 4) + Math.sin(z * 17 * k + x * 9);
  const lana = canvasTex(128, 128, (c, w, h) => {
    c.fillStyle = '#e9e9e9';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) {
      const x = Math.random() * w, y = Math.random() * h, v = 170 + Math.random() * 85 | 0;
      c.strokeStyle = `rgba(${v},${v},${v},.55)`;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.random() * 3 - 1.5, y + 5 + Math.random() * 8);
      c.stroke();
    }
  }, { repeat: true });
  // cada raza: tamaño, ancho, orejas, pelo de la cola, largo del cuerpo (len), de las patas (pata), cabeza (cab) y sus colores según la parte (t tronco, h cabeza, c cola, d pata de delante, p de atrás)
  const RAZAS = {
    dorado: { s: 1.02, w: 1.06, cola: 1.7, c: (q, x, y) => (q === 'o' ? 0xa86f35 : y < -0.08 && q === 't' ? 0xe0bb83 : 0xc98f4c) },
    negro: { s: 1.03, w: 1.05, cola: 1, c: () => 0x1b1b1d },
    choco: { s: 0.98, w: 1.02, cola: 1, c: q => (q === 'o' ? 0x3a2013 : 0x54301c) },
    tri: { s: 0.72, w: 1.12, cola: 0.9, c: (q, x, y, z) => {
      if (q === 't') return y > 0.03 + 0.03 * mancha(x, 0, z) ? 0x1f1a18 : y > -0.07 && z < 0.24 ? 0xb06c34 : 0xf0ebe0;
      if (q === 'h') return z > 0.25 || Math.abs(x) < 0.017 && y > 0.2 || y < 0.02 ? 0xf0ebe0 : 0xb06c34;
      return q === 'o' ? 0x8a4f25 : q === 'c' ? (y > 0.14 ? 0xf0ebe0 : 0x2a211d) : 0xf0ebe0;
    } },
    pastor: { s: 1.05, w: 1, cola: 2, tiesas: 1, c: (q, x, y, z) => {
      if (q === 't') return y > -0.005 + 0.02 * mancha(x, 0, z) && z < 0.27 ? 0x231d1a : 0xb57d45;
      return q === 'h' ? (z > 0.25 ? 0x2a211d : 0xb57d45) : q === 'o' ? 0x2f2520 : q === 'c' ? 0x46342a : 0xbd8950;
    } },
    collie: { s: 0.9, w: 1.12, cola: 2.4, c: (q, x, y, z) => {
      if (q === 't') return z > 0.21 || y < -0.11 ? 0xf2efe8 : 0x18181a;
      if (q === 'h') return y < 0.13 && z < 0.16 || z > 0.27 || Math.abs(x) < 0.014 ? 0xf2efe8 : 0x18181a;
      return q === 'o' ? 0x18181a : q === 'c' ? (y > 0.15 ? 0xf2efe8 : 0x18181a) : y < -0.07 ? 0xf2efe8 : q === 'd' ? 0xf2efe8 : 0x18181a;
    } },
    chico: { s: 0.56, w: 1.18, cola: 1.6, tiesas: 1, c: (q, x, y, z) => {
      if (q === 't') return mancha(x, y, z, 0.7) > 0.75 ? 0xa8673a : 0xefe9dc;
      return q === 'h' ? (Math.abs(x) > 0.028 && z < 0.27 && y > 0.17 ? 0xa8673a : 0xefe9dc) : q === 'o' ? 0x8f5730 : 0xefe9dc;
    } },
    salchicha: { s: 0.6, w: 1, cola: 0.8, len: 1.62, pata: 0.46, cab: 1.12, c: (q, x, y, z) => {
      if (q === 't') return y < -0.09 || z > 0.3 && y < 0.02 ? 0xb06a34 : 0x1d1816;
      return q === 'h' ? (z > 0.24 && y < 0.232 ? 0xb06a34 : 0x1d1816) : q === 'd' || q === 'p' ? (y < -0.1 ? 0xb06a34 : 0x1d1816) : 0x1d1816;
    } },
    salchicha2: { s: 0.54, w: 1, cola: 0.8, len: 1.55, pata: 0.46, cab: 1.15, c: q => (q === 'o' ? 0x6f3216 : 0x9c4c22) },
    husky: { s: 1.02, w: 1.14, cola: 2.6, tiesas: 1, c: (q, x, y, z) => {
      if (q === 't') return y > -0.02 + 0.02 * mancha(x, 0, z) && z < 0.3 ? 0x5a6068 : 0xf0efea;
      return q === 'h' ? (y > 0.235 || y < 0.17 && z < 0.1 && y > 0.02 ? 0x5a6068 : 0xf0efea) : q === 'o' ? 0x3e434a : q === 'c' ? (y > 0.14 ? 0xf0efea : 0x5a6068) : 0xf0efea;
    } },
    dalmata: { s: 1, w: 0.96, cola: 0.8, c: (q, x, y, z) => (q === 'o' ? 0x17171a : mancha(x + 0.3, y, z, 1.9) > 1.05 ? 0x17171a : 0xf4f2ec) },
    bulldog: { s: 0.62, w: 1.5, cola: 0.5, tiesas: 1, len: 0.84, pata: 0.68, cab: 1.24, c: (q, x, y, z) => (q === 'h' && z > 0.25 ? 0x3a302a : q === 't' && z > 0.26 ? 0xf0e8d8 : 0xcfae80) },
    galgo: { s: 1.06, w: 0.7, cola: 0.7, len: 1.08, pata: 1.12, c: (q, x, y, z) => (q === 't' && z > 0.27 || (q === 'd' || q === 'p') && y < -0.13 ? 0xe9e6df : 0x70737a) },
    caniche: { s: 0.62, w: 1.36, cola: 2.8, len: 0.9, cab: 1.1, c: (q, x, y, z) => (mancha(x, y, z, 1.6) > 0.4 ? 0xe9e3d6 : 0xf6f2e9) },
    chihuahua: { s: 0.4, w: 0.95, cola: 0.8, tiesas: 1, pata: 0.92, cab: 1.3, c: (q, x, y, z) => (q === 't' && z > 0.25 || q === 'h' && z > 0.28 ? 0xf0e6d2 : 0xb9814a) },
    canela: { s: 0.93, w: 0.94, cola: 1.1, c: (q, x, y, z) => (q === 't' && z > 0.25 && Math.abs(x) < 0.07 || y < -0.13 && q !== 't' ? 0xeadfcb : 0x9a5a30) },
  };
  const col = new T.Color();
  function tubo(g, A, q, F, sub = 4, dx = 0) {   // A: aros [y, z, ancho, alto], de un extremo al otro; entre medias se redondea
    const P = A.map(a => new T.Vector4(...a)), at = (i, k) => P[clamp(i, 0, P.length - 1)].toArray()[k];
    const cr = (i, f, k) => {
      const a = at(i - 1, k), b = at(i, k), c = at(i + 1, k), d = at(i + 2, k);
      return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
    };
    const n = (A.length - 1) * sub, b0 = g.p.length / 3, R_ = [];
    for (let j = 0; j <= n; j++) {
      const i = Math.min(Math.floor(j / sub), A.length - 2), f = j / sub - i;
      R_.push([0, 1, 2, 3].map(k => cr(i, f, k)));
    }
    for (let j = 0; j <= n; j++) {
      const [y, z, rx, ry] = R_[j], u = R_[Math.max(0, j - 1)], v = R_[Math.min(n, j + 1)], ty = v[0] - u[0], tz = v[1] - u[1], l = Math.hypot(ty, tz) || 1;
      const ny = tz / l, nz = -ty / l, dr = (v[2] + v[3] - u[2] - u[3]) / 2 / l;
      for (let k = 0; k <= SEG; k++) {
        const w = k / SEG * TAU, c = Math.cos(w), s = Math.sin(w), x = dx + rx * c, yy = y + ry * s * ny, zz = z + ry * s * nz;
        const N = V3(c / Math.max(rx, 0.004), s / Math.max(ry, 0.004) * ny, s / Math.max(ry, 0.004) * nz).normalize();
        N.y -= dr * ty / l;
        N.z -= dr * tz / l;
        N.normalize();
        col.set(F(q, x, yy, zz));
        const m = 0.93 + 0.07 * mancha(x * 3, yy * 3, zz * 3);
        g.v(x, yy, zz, N.x, N.y, N.z, k / SEG * 3, j / n * 2.5, col.r * m, col.g * m, col.b * m);
      }
    }
    for (let j = 0; j < n; j++) for (let k = 0; k < SEG; k++) {
      const a = b0 + j * (SEG + 1) + k, b = a + SEG + 1;
      g.i.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  function mete(g, geo, c, p, r = [0, 0, 0], e = [1, 1, 1]) {   // una pieza suelta (nariz, ojos, orejas)
    const m = mergeParts([[geo, c, p, r, e]]), b = g.p.length / 3, a = m.attributes;
    for (let i = 0; i < a.position.count; i++) {
      g.v(a.position.getX(i), a.position.getY(i), a.position.getZ(i), a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i), 0, 0, a.color.getX(i), a.color.getY(i), a.color.getZ(i));
    }
    for (let i = 0; i < m.index.count; i++) g.i.push(b + m.index.getX(i));
  }
  const GEO = {};
  function piezas(id) {
    if (GEO[id]) return GEO[id];
    const r = RAZAS[id], F = r.c, w = r.w, o = {}, hace = (n, f) => {
      const g = new Geo();
      f(g);
      o[n] = g.build();
    };
    hace('t', g => tubo(g, [[0.035, -0.375, 0.01, 0.012], [0.025, -0.35, 0.06 * w, 0.07], [0.005, -0.25, 0.1 * w, 0.122], [0.02, -0.11, 0.092 * w, 0.106],
      [-0.012, 0.05, 0.112 * w, 0.142], [-0.02, 0.19, 0.118 * w, 0.158], [0.015, 0.3, 0.09 * w, 0.125], [0.05, 0.37, 0.03, 0.04], [0.055, 0.38, 0.004, 0.005]], 't', F));
    hace('h', g => {   // cuello, cráneo y hocico; el eje, en la base del cuello
      tubo(g, [[-0.05, -0.06, 0.092 * w, 0.112], [0.05, 0.025, 0.088 * w, 0.106], [0.15, 0.095, 0.074 * w, 0.082], [0.22, 0.135, 0.05, 0.05]], 'h', F);
      tubo(g, [[0.225, 0.055, 0.004, 0.004], [0.228, 0.075, 0.05, 0.047], [0.235, 0.13, 0.073, 0.07], [0.237, 0.185, 0.07, 0.066], [0.222, 0.235, 0.05, 0.052],
        [0.207, 0.29, 0.039, 0.041], [0.203, 0.345, 0.034, 0.035], [0.205, 0.372, 0.02, 0.022], [0.206, 0.378, 0.003, 0.003]], 'h', F);
      const ne = new T.SphereGeometry(1, 14, 10);
      mete(g, ne, 0x101011, [0, 0.225, 0.372], [0, 0, 0], [0.019, 0.014, 0.014]);
      for (const s of [-1, 1]) {
        mete(g, ne, 0x120c08, [s * 0.041, 0.258, 0.226], [0, 0, 0], [0.0125, 0.0125, 0.01]);
        mete(g, ne, 0xffffff, [s * 0.043, 0.263, 0.236], [0, 0, 0], [0.0025, 0.0025, 0.0025]);
        mete(g, new T.BoxGeometry(0.004, 0.004, 0.085), 0x1c1512, [s * 0.034, 0.185, 0.315], [0.06, s * -0.12, 0]);
        if (r.tiesas) mete(g, new T.ConeGeometry(0.036, 0.11, 12), F('o', 0, 0, 0), [s * 0.046, 0.335, 0.135], [-0.12, 0, s * -0.2], [1, 1, 0.42]);
        else mete(g, ne, F('o', 0, 0, 0), [s * 0.08, 0.228, 0.135], [0.15, 0, s * 0.2], [0.013, 0.063, 0.038]);
      }
    });
    hace('lengua', g => mete(g, new T.SphereGeometry(1, 12, 8), 0xd9707a, [0, 0.158, 0.335], [0.75, 0, 0], [0.017, 0.007, 0.05]));
    const k = r.cola;
    hace('c', g => tubo(g, [[-0.02, 0.05, 0.03, 0.03], [0.02, -0.03, 0.024 * (1 + (k - 1) * 0.3), 0.026], [0.07, -0.12, 0.02 * k, 0.024 * k],
      [0.15, -0.2, 0.015 * k, 0.019 * k], [0.23, -0.235, 0.006 * k, 0.008 * k], [0.25, -0.24, 0.002, 0.002]], 'c', F, 3));
    const pierna = (n, L) => hace(n, g => tubo(g, L, n[0], F, 3));
    const pie = (g, q, y) => mete(g, new T.SphereGeometry(1, 12, 8), F(q, 0.05, -0.2, 0), [0, y, 0.016], [0, 0, 0], [0.028, 0.021, 0.04]);
    pierna('d1', [[0.07, 0, 0.03, 0.05], [0.02, 0, 0.044, 0.062], [-0.08, 0, 0.036, 0.046], [-0.17, 0, 0.026, 0.03], [-0.195, 0, 0.012, 0.014]]);
    hace('d2', g => {
      tubo(g, [[0.02, 0, 0.014, 0.018], [0, 0, 0.026, 0.029], [-0.09, 0, 0.02, 0.022], [-0.155, 0, 0.021, 0.023], [-0.17, 0, 0.012, 0.014]], 'd', (q, x, y, z) => F(q, x, y - 0.1, z), 3);
      pie(g, 'd', -0.165);
    });
    pierna('p1', [[0.07, 0, 0.03, 0.05], [0.01, 0.005, 0.05, 0.08], [-0.08, 0, 0.041, 0.062], [-0.17, 0, 0.027, 0.036], [-0.195, 0, 0.012, 0.016]]);
    hace('p2', g => {
      tubo(g, [[0.02, 0, 0.014, 0.02], [0, 0, 0.027, 0.034], [-0.08, -0.012, 0.018, 0.022], [-0.11, -0.008, 0.017, 0.021], [-0.185, 0.02, 0.018, 0.02], [-0.195, 0.025, 0.012, 0.014]], 'p',
        (q, x, y, z) => F(q, x, y - 0.1, z), 3);
      pie(g, 'p', -0.19);
    });
    return GEO[id] = o;
  }
  function perro(id, w) {
    const G = piezas(id), r = RAZAS[id], m = MAT(0xffffff, 0.86, 0, { vertexColors: true, map: lana }), o = new T.Group(), cu = new T.Group();
    const M = (g, p, x, y, z) => {
      const q = new T.Mesh(g, m);
      q.castShadow = !IS_MOBILE;
      q.position.set(x, y, z);
      p.add(q);
      return q;
    };
    const L = r.len || 1, pt = r.pata || 1;
    M(G.t, cu, 0, 0, 0).scale.z = L;
    const cz = M(G.h, cu, 0, 0.045, 0.25 + 0.36 * (L - 1)), le = M(G.lengua, cz, 0, 0, 0), co = M(G.c, cu, 0, 0.06, -0.33 * L), pa = [];
    cz.scale.setScalar(r.cab || 1);
    for (const [q, z] of [['d', 0.2 * L], ['p', -0.24 * L]]) for (const s of [-1, 1]) {
      const a = M(G[q + 1], cu, s * 0.072 * r.w, q === 'd' ? -0.045 : -0.02, z), b = M(G[q + 2], a, 0, -0.18, 0);
      a.scale.y = pt;
      pa.push({ a, b, q, f: (q === 'd' ? 0 : Math.PI) + (s > 0 ? 0 : Math.PI) });
    }
    o.add(cu);
    o.scale.setScalar(r.s);
    o.visible = false;
    scene.add(o);
    return { id, r, h: 0.045 + (H0 - 0.045) * pt, o, cu, cz, co, le, pa, m, x: 0, z: 0, a: 0, sp: 0, f: Math.random() * 9, nada: 0, moj: 0, sac: 0, sent: 0, tum: 0, boca: false, t: Math.random() * 5, ...w };
  }

  // ---- anda hacia un punto; en lo hondo, nada. Devuelve si ha llegado
  function anda(d, p, vel, dt, cerca = 0.35) {
    const dx = p[0] - d.x, dz = p[1] - d.z, l = Math.hypot(dx, dz), ll = l < cerca, v = ll ? 0 : Math.min(vel * lerp(1, 0.3, d.nada), 0.6 + l * 2.2);
    d.sp += clamp(v - d.sp, -9 * dt, 7 * dt);
    if (!ll) d.a += clamp(angDiff(d.a, Math.atan2(dz, dx)), -1, 1) * Math.min(1, dt * (d.sp > 3 ? 5 : 7)) * 1.3;
    d.x += Math.cos(d.a) * d.sp * dt;
    d.z += Math.sin(d.a) * d.sp * dt;
    return ll;
  }
  const mira = (d, x, z, dt) => {
    d.sp = Math.max(0, d.sp - 9 * dt);
    d.a += clamp(angDiff(d.a, Math.atan2(z - d.z, x - d.x)), -4 * dt, 4 * dt);
  };
  const va = (v, x, dt, k = 6) => v + (x - v) * amort(dt, k);
  const QUIETO = { gira: 0, alto: 0, pie: 0, voltea: 0, rueda: 0 };
  function posa(d, dt, t) {
    const s = d.r.s, g = groundH(d.x, d.z), ag = surfaceH(d.x, d.z, t), hondo = ag - g, n0 = d.nada;
    d.nada = va(d.nada, hondo > 0.4 * s ? 1 : 0, dt, 5);
    if (n0 < 0.5 && d.nada >= 0.5 && d.sp > 2) gotas(d, 14, 1.6);   // la zambullida
    if (d.nada > 0.5) d.moj = 1;
    else {
      if (d.moj >= 1 && hondo < 0.05) {   // al salir se sacude
        d.sac = 1.15;
        d.moj = 0.99;
      }
      d.moj = Math.max(0, d.moj - dt / 45);
    }
    d.sac = Math.max(0, d.sac - dt);
    if (d.sac > 0 && Math.random() < dt * 40) gotas(d, 2, 1.8);
    if (d.nada < 0.5 && hondo > 0.03 && d.sp > 1.5 && Math.random() < dt * 14) gotas(d, 3, 1.3);
    const n = d.nada, ga = smooth(2.4, 4, d.sp) * (1 - n), paso = clamp(d.sp / 1.2, 0, 1) * (1 - n), A = 0.36 * paso + 0.42 * ga + 0.55 * n, q = d.sent * (1 - n), u = d.tum;
    d.f += dt * TAU * ((0.9 + 0.62 * Math.min(d.sp, 2.4) + 0.22 * Math.max(0, d.sp - 2.4)) / Math.sqrt(s) * (paso > 0.02 ? 1 : 0) * (1 - n) + 1.7 * n);
    const f = d.f, sac = d.sac > 0 ? Math.sin(t * 58) * 0.5 * smooth(0, 0.25, d.sac) * (1 - smooth(0.9, 1.15, d.sac)) : 0;
    for (const p of d.pa) {
      const de = p.q === 'd', fa = f + lerp(p.f, (de ? 0 : 2.3) + (p.f > 3 && p.f < 6 ? 0.35 : 0), ga), w = Math.sin(fa) * A, sube = Math.max(0, Math.cos(fa)) * (0.55 * paso + 0.55 * ga + 0.7 * n);
      let a = (de ? 0.14 : -0.36) - w, b = (de ? -0.28 : 0.78) + sube * (de ? 1.2 : 0.9);
      if (q > 0.01) [a, b] = de ? [lerp(a, 0.42, q), lerp(b, 0.22, q)] : [lerp(a, -1.05, q), lerp(b, 2.0, q)];
      if (u > 0.01) [a, b] = de ? [lerp(a, 0.55, u), lerp(b, -2.05, u)] : [lerp(a, -1.45, u), lerp(b, 2.25, u)];
      p.a.rotation.x = a;
      p.b.rotation.x = b;
      p.a.rotation.z = u * (p.f > 3 && p.f < 6 ? 0.14 : -0.14);
    }
    const bota = ga * 0.05 * Math.sin(f + 0.8) + paso * (1 - ga) * 0.012 * Math.sin(2 * f), y0 = lerp(g, ag - (d.h + 0.115) * s + 0.02 * Math.sin(f), n);
    d.o.position.set(d.x, y0, d.z);
    d.o.rotation.set(0, Math.PI / 2 - d.a, 0);
    const T_ = d.tq || QUIETO, L = d.r.len || 1;   // T_: la pirueta que esté haciendo (manada.js)
    d.o.rotation.y += T_.gira;
    d.cu.position.set(0, d.h + bota - 0.075 * q - 0.29 * u * d.h / H0 + T_.alto + 0.24 * L * Math.sin(T_.pie), -0.04 * q - 0.2 * L * (1 - Math.cos(T_.pie)));
    d.cu.rotation.set(-0.13 * n - 0.5 * q + ga * 0.1 * Math.sin(f + 2.2) - T_.pie - T_.voltea, 0, sac + 0.02 * Math.sin(f) * paso + T_.rueda);
    if (T_.pie > 0.01) for (const p of d.pa) {   // de pie: las de atrás, derechas; las de delante, recogidas
      const k = T_.pie / 1.2;
      p.a.rotation.x = p.q === 'd' ? lerp(p.a.rotation.x, 0.75 + 0.2 * Math.sin(t * 9 + p.f), k) : p.a.rotation.x + T_.pie;
      if (p.q === 'd') p.b.rotation.x = lerp(p.b.rotation.x, -1.5, k);
    }
    const jad = Math.sin(t * 17 + d.t) * 0.02 * (1 - n);
    if (d.come > 0) d.come -= dt;
    d.cz.rotation.set((d.come > 0 ? 0.14 * Math.sin(t * 24) : 0) + 0.6 * T_.pie + 0.12 + 0.4 * q - 0.1 * n - 0.1 * u + 0.28 * ga + jad - (d.ladra > 0 ? 0.35 : 0), (d.sp < 0.4 ? 0.35 * Math.sin(t * 0.5 + d.t) * (1 - d.fijo) : 0), -sac * 0.7);
    const men = d.sp > 3 || n > 0.5 ? 0.25 : d.feliz;
    d.co.rotation.set(-0.35 - 0.6 * n - 0.75 * u - 0.15 * ga + 0.2 * q + 0.2 * men, Math.sin(t * 13 + d.t) * 0.75 * men, 0);
    d.le.visible = !d.boca && (d.sp > 1 || d.moj > 0.2);
    d.m.color.setScalar(1 - 0.42 * smooth(0, 0.6, d.moj));
    d.ladra = Math.max(0, (d.ladra || 0) - dt);
  }
  function gotas(d, n, v) {
    if (Math.hypot(camera.position.x - d.x, camera.position.z - d.z) > 60) return;
    const y = Math.max(groundH(d.x, d.z), 0) + 0.25 * d.r.s;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, q = Math.random() * v;
      emit(d.x + Math.cos(a) * 0.15, y, d.z + Math.sin(a) * 0.15, Math.cos(a) * q, 0.6 + Math.random() * v, Math.sin(a) * q, 0.1, 0.55);
    }
  }
  function ladra(d) {   // dos ladridos cortos, y solo si estás cerca
    const r = Math.hypot(R.x - d.x, R.z - d.z);
    if (r > 28 || !GAME.running || S.calla > 0) return;
    S.calla = 9;
    const k = 1 - r / 32, f = lerp(520, 260, clamp(d.r.s * 1.6 - 0.8, 0, 1));
    for (const e of [0, 260]) setTimeout(() => {
      d.ladra = 0.14;
      sfxThump(f, 0.2 * k, 0.11);
      sfxBurst(0.1, f * 4, f * 1.6, 0.16 * k);
    }, e);
  }

  // =====================================================================================
  //  LA GENTE Y LA PELOTA
  // =====================================================================================
  const NG = [0.02, 0.022, 0.03], BL = [0.6, 0.6, 0.58];
  const ROPA = [
    { k: 'kitero', t: 'torso', l: NG, l2: NG, b: [0.02, 0.16, 0.3], b2: BL, sa: 1, p: [0.2, 0.12, 0.07], c: 'short01', tz: [0.86, 0.74, 0.64], sz: [1, 1] },
    { k: 'kitera', t: 'corta', l: [0.42, 0.1, 0.06], l2: BL, r: BL, b: NG, b2: [0.42, 0.1, 0.06], sa: 1, p: [0.42, 0.25, 0.14], sz: [0.97, 0.97] },
    { k: 'kitero2', t: 'corta', l: [0.03, 0.22, 0.16], l2: NG, b: [0.3, 0.26, 0.18], b2: NG, sa: 1, p: [0.5, 0.46, 0.42], c: 'short02', gorra: 0xe6e0d0, sz: [1.02, 0.98] },
    { k: 'kitero3', t: 'torso', l: NG, l2: NG, b: [0.42, 0.2, 0.02], b2: NG, sa: 1, p: [0.1, 0.08, 0.07], c: 'afro01', sz: [0.97, 1.03] },
    { k: 'kitera2', t: 'corta', l: [0.05, 0.12, 0.34], l2: BL, r: BL, b: NG, b2: [0.05, 0.12, 0.34], sa: 1, p: [0.26, 0.16, 0.09], sz: [0.96, 0.97] },
    { k: 'kitera', t: 'licra', l: [0.32, 0.26, 0.05], l2: BL, r: BL, b: NG, b2: NG, sa: 1, p: [1.2, 0.72, 0.36], tz: [0.93, 0.85, 0.78], sz: [0.98, 0.98] },
    { k: 'kitera2', t: 'corta', l: [0.62, 0.3, 0.02], l2: BL, r: BL, b: [0.03, 0.1, 0.16], b2: [0.62, 0.3, 0.02], sa: 1, p: [0.035, 0.022, 0.018], tz: [0.88, 0.76, 0.64], sz: [0.9, 0.87] }];   // la de la manada (manada.js)
  const S = { D: [], F: [], hecho: false, calla: 0, n: 0, dice: 0 }, a3 = V3();
  function gente(i, a, h, w = {}) {
    const p = ROPA[i], cu = KITERS.cuerpo(p);
    if (!cu) return null;
    const inn = new T.Group(), body = new T.Group(), [x, z] = w.p || fondo(a, h);
    inn.add(body);
    body.add(cu.root);
    scene.add(inn);
    body.rotation.y = Math.PI / 2;
    body.scale.set(p.sz[0], p.sz[1], p.sz[0]);
    cu.root.traverse(o => { if (o.isMesh) o.castShadow = !IS_MOBILE; });
    const f = { k: 'bot', h: cu, inn, body, x, z, a: RMAR, gait: 0, sp: 0, cr: 0, hop: 0, label: null, lt: 0, lanza: 9, chapo: 0, pose, ...w };
    S.F.push(f);
    return f;
  }
  function pose(f, h, t) {   // en reposo; al lanzar, el brazo atrás y adelante; bañándose, las manos por el agua
    const k = f.lanza, va_ = (a, b) => smooth(a, b, k), to = (v, x, y, z, w) => v.lerp(a3.set(x, y, z), w);
    if (f.sienta) KITERS.pose(h, f.body, PSV.W, { sen: 1, i: f.sienta }, t);
    if (k < 1.2) {
      const w = va_(0, 0.2) * (1 - va_(0.8, 1.2)), g = va_(0.32, 0.5);
      to(J.aB, lerp(-0.34, -0.12, g), lerp(1.62, 1.3, g), lerp(-0.34, 0.6, g), w);
      to(J.eB, lerp(-0.42, -0.24, g), lerp(1.42, 1.32, g), lerp(-0.1, 0.32, g), w);
      to(J.aF, 0.22, 1.25 - 0.3 * g, 0.42 - 0.3 * g, w);
    } else if (f.agua) for (const [A, E, Q, s] of PARM) {
      const w = t * 1.7 + f.agua * 2 + s;
      to(J[A], s * (0.34 + 0.08 * Math.sin(w)), 1.02 + 0.03 * Math.sin(w * 2), 0.32 + 0.08 * Math.cos(w), 1);
      psElb(J[E], J[Q], J[A], s, 0.1, -0.06, -0.06);
    } else if (f.toma) to(J.aB, -0.16, 0.86, 0.42, f.toma);
    if (f.toma && !f.agua) {
      J.ch.z += 0.1 * f.toma;
      J.hd.z += 0.16 * f.toma;
      J.hd.y -= 0.08 * f.toma;
    }
  }
  const di = (f, L) => {
    if (S.dice > 0 || !GAME.running || Math.hypot(R.x - f.x, R.z - f.z) > 16) return;
    S.dice = 14;
    psSay(f, L[Math.random() * L.length | 0], 2.4);
  };

  // =====================================================================================
  //  LO QUE HACEN
  // =====================================================================================
  const bola = () => {
    const m = new T.Mesh(new T.SphereGeometry(0.04, 14, 10), MAT(0xd8ee3a, 0.8));
    m.castShadow = true;
    scene.add(m);
    return m;
  };
  const enMano = (b, f) => {
    const [x, z] = [f.x + Math.cos(f.a + 0.5) * 0.36, f.z + Math.sin(f.a + 0.5) * 0.36];
    b.position.set(x, f.inn.position.y + 0.95 * f.body.scale.y, z);
  };
  function pelota(d, dt, t) {   // el dueño la tira al agua, el perro va nadando y se la trae
    const f = d.du, b = d.bola;
    d.t1 += dt;
    f.lanza += dt;
    d.feliz = 1;
    f.toma = va(f.toma || 0, d.e === 'deja' ? 1 : 0, dt);
    if (d.e === 'pide') {   // delante del dueño, mirándolo
      psTurn(f, RMAR + 0.5 * Math.sin(d.n * 2.1), dt, 2);
      if (anda(d, d.casa, 2.5, dt, 0.5)) mira(d, f.x, f.z, dt);
      if (f.lanza > 1.2) enMano(b, f);
      if (d.t1 > 1.6 && Math.random() < dt * 0.5) ladra(d);
      if (d.t1 > 2.6 && f.lanza > 1.2) {
        f.lanza = 0;
        di(f, ['¡Busca, busca!', '¡A por ella!', '¡Corre, corre!']);
      }
      if (f.lanza > 0.42 && f.lanza < 1.2) {
        const a = f.a + (Math.random() - 0.5) * 0.4, l = 8 + Math.random() * 7;
        b.position.set(f.x + Math.cos(f.a) * 0.5, f.inn.position.y + 1.4, f.z + Math.sin(f.a) * 0.5);
        Object.assign(d, { e: 'va', t1: 0, v: [Math.cos(a) * l / 1.3, 5.6, Math.sin(a) * l / 1.3] });
      } else if (f.lanza < 0.42) b.position.set(f.x - Math.cos(f.a) * 0.3 - Math.sin(f.a) * 0.3, f.inn.position.y + 1.6, f.z - Math.sin(f.a) * 0.3 + Math.cos(f.a) * 0.3);
    } else if (d.e === 'va') {
      const ag = Math.max(surfaceH(b.position.x, b.position.z, t), groundH(b.position.x, b.position.z) + 0.04);
      if (d.v[1] !== 0) {
        d.v[1] -= 9.8 * dt;
        b.position.x += d.v[0] * dt;
        b.position.y += d.v[1] * dt;
        b.position.z += d.v[2] * dt;
        if (b.position.y < ag) {
          d.v = [0, 0, 0];
          for (let i = 0; i < 9; i++) emit(b.position.x, ag, b.position.z, Math.random() - 0.5, 1 + Math.random() * 1.6, Math.random() - 0.5, 0.12, 0.6);
        }
      } else b.position.y = ag;
      if (d.t1 > 0.25 && anda(d, [b.position.x, b.position.z], 5.8, dt, 0.42 * d.r.s) && d.v[1] === 0 || d.t1 > 25) Object.assign(d, { e: 'trae', t1: 0, boca: true });
    } else if (d.e === 'trae') {
      if (anda(d, d.casa, 4, dt, 0.45) || d.t1 > 30) Object.assign(d, { e: 'deja', t1: 0 });
      if (d.t1 > 2) psTurn(f, Math.atan2(d.z - f.z, d.x - f.x), dt, 2);
    } else {
      mira(d, f.x, f.z, dt);
      if (d.t1 > 0.9) {
        d.boca = false;
        Object.assign(d, { e: 'pide', t1: 0, n: d.n + 1 });
        di(f, ['¡Muy bien!', '¡Qué bueno eres!', '¡Eso es!']);
      }
    }
    if (d.boca) {
      d.o.updateMatrixWorld(true);
      b.position.copy(d.cz.localToWorld(a3.set(0, 0.172, 0.355)));
    }
  }
  function corren(d, dt) {   // se persiguen dando vueltas entre la arena y el agua; si estás cerca, vienen a saludar
    const r = Math.hypot(R.x - d.x, R.z - d.z), a = R.state === 'walk' && GAME.running && (WK.ph === 'free' || WK.ph === 'jump');
    d.t1 += dt;
    d.hola = Math.max(0, d.hola - dt);
    if (d.e === 'hola') {
      const v = Math.atan2(d.z - R.z, d.x - R.x) + (d.jefe ? 0 : 0.0);
      const ll = anda(d, [R.x + Math.cos(v) * 0.95, R.z + Math.sin(v) * 0.95], 4, dt, 0.4);
      if (ll) mira(d, R.x, R.z, dt);
      d.sent = va(d.sent, ll ? 1 : 0, dt);
      d.feliz = d.fijo = 1;
      if (ll && Math.random() < dt) ladra(d);
      if (d.t1 > 7 || r > 14 || !a) Object.assign(d, { e: 'corre', t1: 0, hola: 22 });
      return;
    }
    d.sent = va(d.sent, 0, dt);
    d.feliz = 0.7;
    d.fijo = 0;
    if (a && r < 8 && !d.hola && !d.sac) {
      Object.assign(d, { e: 'hola', t1: 0 });
      return;
    }
    if (d.sac > 0) {
      d.sp = Math.max(0, d.sp - 9 * dt);
      return;
    }
    if (d.jefe) {
      const g = d.jefe;
      anda(d, [g.x - Math.cos(g.a) * 1.1, g.z - Math.sin(g.a) * 1.1], g.e === 'hola' ? 2 : 5.6, dt, 0.5);
      return;
    }
    const w = d.vu * 0.9, p = sitio(d.A[0] + 13 * Math.sin(w), d.A[1] + 5.5 * Math.sin(2 * w + 0.6));
    if (Math.hypot(p[0] - d.x, p[1] - d.z) < 2.4) d.vu += dt * 0.55;
    anda(d, p, 4.9 + 0.8 * Math.sin(d.t1 * 0.6), dt, 0.3);
  }
  function rodea(d, dt, t) {   // nada alrededor de la pareja
    const w = t * 0.42, r = 1.9 + 0.5 * Math.sin(t * 0.3);
    anda(d, [d.A[0] + Math.cos(w) * r, d.A[1] + Math.sin(w) * r], 5, dt, 0.2);
    for (const f of d.gente) psTurn(f, Math.atan2(d.z - f.z, d.x - f.x), dt, 1.6);
  }
  function pasea(d, dt) {   // por la orilla, con el dueño
    const f = d.du, k = d.L[d.n];
    if (psGo(f, k, 1.15, dt)) d.n = (d.n + d.dir + d.L.length) % d.L.length;
    if (d.n === d.L.length - 1 && d.dir > 0) d.dir = -1;
    else if (d.n === 0 && d.dir < 0) d.dir = 1;
    d.feliz = 0.5;
    anda(d, [f.x + Math.cos(f.a) * 0.9 - Math.sin(f.a) * 0.7, f.z + Math.sin(f.a) * 0.9 + Math.cos(f.a) * 0.7], 2.6, dt, 0.25);
  }
  const quieto = (d, dt) => {
    d.sp = 0;
    d.feliz = Math.hypot(R.x - d.x, R.z - d.z) < 6 ? 1 : 0.12;
  };

  // =====================================================================================
  //  EL CARTEL Y LO DE LA ARENA
  // =====================================================================================
  function monta() {
    const cv = canvasTex(512, 256, (c, w, h) => {
      c.fillStyle = '#1f6a8c';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#f4ead0';
      c.lineWidth = 9;
      c.strokeRect(12, 12, w - 24, h - 24);
      c.fillStyle = '#f4ead0';
      c.textAlign = 'center';
      c.font = '900 58px Arial';
      c.fillText('PLAYA DE', 320, 92);
      c.fillText('PERROS', 320, 154);
      c.font = '600 25px Arial';
      c.fillText('Recoge lo que deje el tuyo', w / 2, 218);
      for (const [x, y, a, b] of [[100, 128, 32, 26], [58, 88, 13, 18], [86, 66, 13, 19], [116, 66, 13, 19], [143, 88, 13, 18]]) {
        c.beginPath();
        c.ellipse(x, y, a, b, 0, 0, TAU);
        c.fill();
      }
    });
    const M_ = [], pone = (a, b, y, geo, c, r = 0) => {
      const [x, z] = sitio(a, b);
      M_.push([geo, c, [x, groundH(x, z) + y, z], [0, -RMAR + Math.PI / 2 + r, 0]]);
      return [x, z];
    };
    const b0 = hasta(-3, 0) - 17;
    for (const s of [-1, 1]) OBST.push([...pone(-3 + s * 0.95, b0, 1.05, new T.CylinderGeometry(0.055, 0.06, 2.5, 12), 0x7a5232), 0.15]);
    pone(-3, b0, 1.72, new T.BoxGeometry(2.1, 1.08, 0.05), 0x6b472b);
    pone(-0.4, b0, 0.55, new T.CylinderGeometry(0.03, 0.03, 1.3, 10), 0x4b5054);   // las bolsas
    pone(-0.4, b0, 1.15, new T.BoxGeometry(0.24, 0.36, 0.12), 0x2f8a4c);
    for (const [a, b, c] of [[13.4, -8.6, 0x2f7fb5], [15, -8.2, 0xe5b53a]]) pone(a, hasta(a, 0) + b, 0.03, new T.BoxGeometry(0.95, 0.025, 1.85), c, 0.1);
    const m = new T.Mesh(mergeParts(M_), MAT(0xffffff, 0.8, 0, { vertexColors: true }));
    m.castShadow = true;
    scene.add(m);
    const [x, z] = sitio(-3, b0), g = new T.PlaneGeometry(2, 1), mt = MAT(0xffffff, 0.7, 0, { map: cv });
    for (const s of [-1, 1]) {
      const p = new T.Mesh(g, mt);
      p.position.set(x + mx * 0.028 * s, groundH(x, z) + 1.72, z + mz * 0.028 * s);
      p.rotation.y = Math.atan2(mx * s, mz * s);
      scene.add(p);
    }
  }
  monta();
  function nace() {
    const D = S.D, k = POCOS ? 2 : 3;
    if (!ROPA.every(p => KITERS.modelo(p.k))) return;
    S.hecho = true;
    ['dorado', 'negro', 'canela'].slice(0, k).forEach((id, i) => {
      const a = [-20, 3, 24][i], f = gente(i, a, -0.42), h = sitio(a, hasta(a, -0.42) - 1.5);
      D.push(perro(id, { que: pelota, du: f, bola: bola(), casa: h, x: h[0], z: h[1], e: 'pide', t1: i * 1.4 - 1, n: i, fijo: 1 }));
    });
    const p = fondo(-9, -0.95), ps = [gente(3, 0, 0, { p: [p[0] - mz * 1.2, p[1] + mx * 1.2], agua: 1 }), gente(4, 0, 0, { p: [p[0] + mz * 1.1, p[1] - mx * 1.1], agua: 2 })];
    D.push(perro('choco', { que: rodea, A: p, gente: ps, x: p[0] + 2, z: p[1], feliz: 1, fijo: 1 }));
    const b = hasta(8, 0) - 5, j = perro('collie', { que: corren, A: [8, b], e: 'corre', vu: 0, t1: 0, hola: 0 });
    const j2 = perro('tri', { que: corren, jefe: j, e: 'corre', t1: 0, hola: 0 });
    [j.x, j.z] = sitio(8, b);
    [j2.x, j2.z] = sitio(6, b);
    D.push(j, j2);
    const s = gente(5, 0, 0, { p: sitio(13.4, hasta(13.4, 0) - 8.8), sienta: 1 }), q = sitio(15, hasta(15, 0) - 8.4);
    s.a = RMAR;
    D.push(perro('pastor', { que: quieto, tum: 1, fijo: 0, x: q[0], z: q[1], a: RMAR + 0.15 }));
    if (POCOS) return;
    const L = [-34, -26, -18, -10, -2, 6].map(a => sitio(a, hasta(a, 0.12) - 0.3)), f = gente(1, 0, 0, { p: L[0] });
    D.push(perro('chico', { que: pasea, du: f, L, n: 1, dir: 1, x: L[0][0] + 1, z: L[0][1] }));
  }
  function tick(dt, t) {
    const d = Math.hypot(camera.position.x - C.x, camera.position.z - C.z);
    if (!S.hecho) {
      if (d < LEJOS && S.n++ % 20 === 0) nace();
      return;
    }
    const on = d < LEJOS;
    if (!on && !S.on) return;
    S.on = on;
    S.calla -= dt;
    S.dice -= dt;
    if (on) MANADA.nace();
    for (const q of S.D) {
      q.o.visible = on;
      if (q.bola) q.bola.visible = on;
      if (!on) continue;
      q.que(q, dt, t);
      posa(q, dt, t);
    }
    for (const f of S.F) {
      f.inn.visible = on;
      f.lt -= dt;
      if (f.label) f.label.visible = on && f.lt > 0;
      if (!on) continue;
      psPose(f, dt, t);
      if (!f.label || !f.label.visible) continue;
      const s = clamp(Math.hypot(camera.position.x - f.x, camera.position.z - f.z) / 9, 0.4, 2.2);
      f.label.position.set(f.x, f.inn.position.y + 2.1, f.z);
      f.label.scale.set(3.6 * s, 0.45 * s, 1);
    }
  }
  return { lado, pose, gente, di, mira, ladra, POCOS, perro, anda, posa, tick, S, C, sitio, hasta, RMAR };
})();
PLACES.push(['Playa de perros', ...PERROS.sitio(-3, PERROS.hasta(-3, 0) - 12)]);
bigEl.querySelector('.bmP').insertAdjacentHTML('beforeend', `<button data-i="${PLACES.length - 1}">Playa de perros</button>`);
