'use strict';
// =====================================================================================
//  EL MINIGOLF, lo que se ve: el solar con su valla, la taquilla, los nueve hoyos con sus bordes de colores y sus cosas (la cueva,
//  el molino, las boyas, el looping, el volcán, el embarcadero). Por dónde rueda la bola está en minigolf-campo.js; el juego, en minigolf.js.
//  Todo hecho aquí. Lo llama tierra.js (GOLFD.pon), que le presta las copas de los árboles.
// =====================================================================================
const GOLFD = (() => {
  const { X, Z, U, V, Y, HOYOS } = GOLF, PI2 = Math.PI / 2, Y0 = Y + 0.03;   // Y0, la moqueta
  const TROZ = [], LLANO = [], VER = { vertexColors: true };
  let AGUA = null;
  const TAQ = { x: X + 8.5, z: Z - 16.4 };   // la taquilla; se mira desde el mar
  const tapan = [], S = { aspas: null, boyas: [], g: null };
  const LEJOS = IS_MOBILE ? 230 : 480;
  const pieza = (L, g, c, p, r = [0, 0, 0], s = [1, 1, 1]) => L.push([g, c, p, r, s]);
  const caja = (L, x, y, z, a, h, b, c, ry = 0) => pieza(L, new T.BoxGeometry(a, h, b), c, [x, y + h / 2, z], [0, ry, 0]);
  const palo = (L, x, y, z, r, h, c, r2 = r, n = 12) => pieza(L, new T.CylinderGeometry(r2, r, h, n), c, [x, y + h / 2, z]);
  const choca = (x, z, r) => OBST.push([x, z, r]);
  // todo lo que hay en un hoyo se apunta en sus metros: s, d y altura sobre la moqueta
  const en = (H, s, d, y = 0) => { const [x, z] = GOLF.aMundo(H, s, d); return [x, Y0 + y, z]; };
  const cajaH = (L, H, s, d, y, ls, h, ld, c) => { const [x, yy, z] = en(H, s, d, y); caja(L, x, yy, z, ls, h, ld, c); };
  const rnd1 = i => Math.abs(Math.sin(i * 91.7) * 43758.5) % 1;
  function pone(g, mat, sombra = true) {
    const m = new T.Mesh(g, mat);
    m.receiveShadow = true;
    m.castShadow = sombra && !IS_MOBILE;
    m.visible = false;
    world.add(m);
    URB.near.push([m, X, Z, LEJOS]);
    return m;
  }

  // =====================================================================================
  //  EL SUELO DEL SOLAR Y LA VALLA
  // =====================================================================================
  const off = k => ({ envMapIntensity: 0.5, polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -2 * k });
  function suelo() {
    const piedra = canvasTex(512, 512, c => {
      c.fillStyle = '#b3a48c';
      c.fillRect(0, 0, 512, 512);
      for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) {
        const k = 0.9 + Math.random() * 0.16;
        c.fillStyle = `rgb(${219 * k | 0},${203 * k | 0},${174 * k | 0})`;
        c.fillRect(i * 128 + (j % 2) * 64 + 2, j * 64 + 2, 124, 60);
      }
      for (let i = 0; i < 16000; i++) {
        c.fillStyle = `rgba(${Math.random() < 0.5 ? '70,55,35' : '255,255,255'},${(Math.random() * 0.12).toFixed(3)})`;
        c.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
      }
    }, { repeat: true });
    const cesped = canvasTex(256, 256, c => {
      c.fillStyle = '#5d8a3c';
      c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 9000; i++) {
        const g = Math.random(), a = Math.random() * 256, b = Math.random() * 256;
        c.strokeStyle = `rgba(${66 + g * 60 | 0},${118 + g * 60 | 0},${40 + g * 32 | 0},.6)`;
        c.beginPath();
        c.moveTo(a, b);
        c.lineTo(a + Math.random() * 6 - 3, b - 6);
        c.stroke();
      }
    }, { repeat: true });
    const G = new Geo(), n = 26, m = 21;   // la losa y su caída alrededor, hasta el campo
    const at = i => (i === 0 ? -1 : i === n + 2 ? 1 : 0), px = i => X + (at(i) ? at(i) * (U + 3) : -U + (i - 1) * 2 * U / n);
    const bt = j => (j === 0 ? -1 : j === m + 2 ? 1 : 0), pz = j => Z + (bt(j) ? bt(j) * (V + 3) : -V + (j - 1) * 2 * V / m);
    for (let j = 0; j <= m + 2; j++) for (let i = 0; i <= n + 2; i++) {
      const x = px(i), z = pz(j), f = at(i) || bt(j);
      G.v(x, f ? groundH(x, z) - 0.12 : Y, z, at(i) * 0.1, 1, bt(j) * 0.1, x / 2.6, z / 2.6);
    }
    for (let j = 0; j < m + 2; j++) for (let i = 0; i < n + 2; i++) {
      const k = j * (n + 3) + i;
      G.quad(k, k + n + 3, k + n + 4, k + 1);
    }
    pone(G.build(), MAT(0xffffff, 0.92, 0, { map: piedra, ...off(2) }), false);
    // el césped, a franjas entre los hoyos y por todo el borde
    const C = new Geo(), verde = (u0, u1, v0, v1) => {
      const k = C.p.length / 3;
      for (const [u, v] of [[u0, v0], [u0, v1], [u1, v1], [u1, v0]]) C.v(X + u, Y + 0.012, Z + v, 0, 1, 0, (X + u) / 2.2, (Z + v) / 2.2);
      C.quad(k, k + 1, k + 2, k + 3);
    };
    verde(-U, U, -3.6, 0.6);
    verde(-U, U, 6.6, 10.6);
    verde(-U, U, 19, V);
    verde(-U, -4, -V, -19.4);
    verde(4, U, -V, -19.4);
    pone(C.build(), MAT(0xffffff, 0.95, 0, { map: cesped, ...off(4) }), false);
  }
  function valla() {
    const L = TROZ, BL = 0xf4f1e8, CO = 0xe8623f;
    const lado = (u0, v0, u1, v1) => {
      const l = Math.hypot(u1 - u0, v1 - v0), n = Math.round(l / 1.7), h = Math.abs(u1 - u0) > 0.1;
      for (let i = 0; i <= n; i++) {
        const x = X + u0 + (u1 - u0) * i / n, z = Z + v0 + (v1 - v0) * i / n;
        caja(L, x, Y - 0.1, z, 0.11, 0.95, 0.11, BL);
        pieza(L, new T.SphereGeometry(0.085, 8, 6), i % 2 ? CO : 0x2f9fb8, [x, Y + 0.9, z]);
        choca(x, z, 0.35);
        OBST[OBST.length - 1].va = Y + 1;   // se puede saltar (vallas.js)
        if (i < n) {
          choca(x + (u1 - u0) / n / 2, z + (v1 - v0) / n / 2, 0.35);
          OBST[OBST.length - 1].va = Y + 1;
        }
      }
      for (const y of [0.3, 0.64]) caja(L, X + (u0 + u1) / 2, Y + y, Z + (v0 + v1) / 2, h ? l : 0.05, 0.09, h ? 0.05 : l, BL);
    };
    lado(-U, -V, -3, -V);
    lado(3, -V, U, -V);
    lado(-U, V, U, V);
    lado(-U, -V, -U, V);
    lado(U, -V, U, V);
  }

  // =====================================================================================
  //  LOS HOYOS: la moqueta, los bordes y los bloques
  // =====================================================================================
  const VE = [0.2, 0.56, 0.22], AZ = [0.12, 0.42, 0.72], TU = [0.08, 0.55, 0.5];
  const MOQ = [VE, AZ, VE, TU, VE, AZ, VE, TU, VE];
  const BOR = [[0xd8342c, 0xf08a24, 0xf4efe2], [0xf6c71f, 0xf4efe2], [0xf08a24, 0xe85f8a, 0xd8342c], [0xf4efe2, 0xe8623f], [0xd8342c, 0xf4efe2],
    [0xf6c71f, 0xf08a24], [0x7a4bb0, 0xf6c71f, 0xe85f8a], [0xd8342c, 0xf08a24, 0xf6c71f], [0x2f7fc0, 0xf4efe2]];
  function corta(P, s) {   // el ancho del hoyo en ese punto
    let a = 1e9, b = -1e9;
    P.forEach((p, i) => {
      const q = P[(i + 1) % P.length];
      if ((p[0] - s) * (q[0] - s) > 0 || p[0] === q[0]) return;
      const d = p[1] + (q[1] - p[1]) * (s - p[0]) / (q[0] - p[0]);
      a = Math.min(a, d);
      b = Math.max(b, d);
    });
    return [a, b];
  }
  function moqueta(G, H, col) {
    const C = [...new Set(H.P.map(p => +p[0].toFixed(4)))].sort((a, b) => a - b).filter((s, i, L) => !i || s - L[i - 1] > 0.01), nd = H.h ? 26 : 2;
    for (let c = 0; c < C.length - 1; c++) {
      const s0 = C[c], s1 = C[c + 1], [a0, b0] = corta(H.P, s0 + 1e-3), [a1, b1] = corta(H.P, s1 - 1e-3), n = Math.max(1, Math.ceil((s1 - s0) / (H.h ? 0.11 : 1)));
      const g = H.agua && H.agua((s0 + s1) / 2, a0 + 0.05) ? AGUA : G, k = g.p.length / 3;
      for (let i = 0; i <= n; i++) for (let j = 0; j <= nd; j++) {
        const f = i / n, s = s0 + (s1 - s0) * f, a = a0 + (a1 - a0) * f, b = b0 + (b1 - b0) * f, d = a + (b - a) * j / nd, e = 0.03;
        const h = H.alto(s, d), [x, y, z] = en(H, s, d, g === AGUA ? -0.012 : h);
        const gs = (H.alto(s + e, d) - H.alto(s - e, d)) / (2 * e), gd = (H.alto(s, d + e) - H.alto(s, d - e)) / (2 * e), l = Math.hypot(gs, gd, 1);
        let q = col;
        if (H.n === 'El volcán' && h > 0.02) q = h > 0.47 ? [0.86, 0.16, 0.07] : h > 0.3 ? [0.9, 0.36, 0.08] : [0.44, 0.27, 0.17];
        g.v(x, y, z, -gs / l * H.k, 1 / l, -gd / l * H.k, d / 2, s / 2, ...q);
      }
      for (let i = 0; i < n; i++) for (let j = 0; j < nd; j++) {
        const p = k + i * (nd + 1) + j;
        g.quad(p, p + 1, p + nd + 2, p + nd + 1);
      }
    }
  }
  function borde(G, H, P, cols, ancho, alto) {   // el bordillo, a trozos de colores, siguiendo la altura de la moqueta
    const n = P.length, N = P.map((p, i) => {
      const q = P[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l];
    });
    const F = P.map((p, i) => {   // la esquina de fuera
      const a = N[(i + n - 1) % n], b = N[i], x = a[0] + b[0], y = a[1] + b[1], k = 2 / Math.max(0.5, x * x + y * y);
      return [p[0] + x * k * ancho, p[1] + y * k * ancho];
    });
    let lar = 0;
    const cc = new T.Color();
    P.forEach((p, i) => {
      const j = (i + 1) % n, l = Math.hypot(P[j][0] - p[0], P[j][1] - p[1]), m = Math.max(1, Math.round(l / 0.42));
      for (let e = 0; e < m; e++) {
        const mez = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], f0 = e / m, f1 = (e + 1) / m;
        const a = mez(p, P[j], f0), b = mez(p, P[j], f1), c = mez(F[i], F[j], f0), d = mez(F[i], F[j], f1), ha = H.alto(...a), hb = H.alto(...b);
        cc.set(cols[Math.floor((lar + l * (f0 + f1) / 2) / 0.42) % cols.length]);
        const cara = (Q, nx, ny, nz) => {
          const k = G.p.length / 3;
          for (const [q, y] of Q) G.v(...en(H, q[0], q[1], y), nx * H.k, ny, nz * H.k, 0, 0, cc.r, cc.g, cc.b);
          G.quad(k, k + 1, k + 2, k + 3);
        };
        cara([[a, ha + alto], [b, hb + alto], [d, hb + alto], [c, ha + alto]], 0, 1, 0);
        cara([[a, ha - 0.03], [b, hb - 0.03], [b, hb + alto], [a, ha + alto]], -N[i][0], 0, -N[i][1]);
        cara([[c, ha + alto], [d, hb + alto], [d, -0.06], [c, -0.06]], N[i][0], 0, N[i][1]);
      }
      lar += l;
    });
  }
  function bloque(G, H, P, alto, col) {   // un relleno macizo con esa planta
    if (T.ShapeUtils.area(P.map(p => new T.Vector2(...p))) < 0) P = P.slice().reverse();
    const c = new T.Color(col), k = G.p.length / 3;
    for (const p of P) G.v(...en(H, ...p, alto), 0, 1, 0, 0, 0, c.r, c.g, c.b);
    for (const t of T.ShapeUtils.triangulateShape(P.map(p => new T.Vector2(...p)), [])) G.i.push(...t.map(q => q + k).reverse());
    P.forEach((p, i) => {
      const q = P[(i + 1) % P.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), b = G.p.length / 3, nx = (q[1] - p[1]) / l * H.k, nz = -(q[0] - p[0]) / l * H.k;
      for (const [r, y] of [[p, -0.03], [q, -0.03], [q, alto], [p, alto]]) G.v(...en(H, ...r, y), nx, 0, nz, 0, 0, c.r * 0.85, c.g * 0.85, c.b * 0.85);
      G.quad(b + 3, b + 2, b + 1, b);
    });
  }
  function cartel(i) {   // de los nueve de la lámina, el suyo
    const g = new T.PlaneGeometry(1.05, 0.7), uv = g.attributes.uv;
    for (let k = 0; k < 4; k++) uv.setXY(k, (i % 3 + uv.getX(k)) / 3, 1 - (Math.floor(i / 3) + 1 - uv.getY(k)) / 3);
    return g;
  }
  const color = i => BOR[i].find(c => c !== 0xf4efe2);   // el suyo, que no sea el blanco
  function hoyos() {
    const M = new Geo(), B = new Geo(), L = TROZ, car = [];
    HOYOS.forEach((H, i) => {
      moqueta(M, H, MOQ[i]);
      borde(B, H, H.P, BOR[i], 0.15, 0.17);
      if (H.loop) for (const P of H.fijos) bloque(B, H, P, 0.17, 0xf08a24);
      // la salida: una alfombrilla blanca con tres marcas; y el cartel
      for (const d of [-0.35, 0, 0.35]) pieza(LLANO, new T.CylinderGeometry(0.05, 0.05, 0.006, 14), 0xf6f4ea, en(H, 0, d, 0.004));
      cajaH(LLANO, H, -0.42, 0, -0.004, 0.05, 0.008, 1.2, 0xf6f4ea);
      cajaH(LLANO, H, 0.42, 0, -0.004, 0.05, 0.008, 1.2, 0xf6f4ea);
      const [x, y, z] = en(H, 0.2, -1.95);
      for (const q of [-0.4, 0.4]) palo(L, x + q, y - 0.05, z, 0.03, 1.1, 0x7b5a3c);
      caja(L, x, y + 0.62, z, 1.13, 0.78, 0.08, 0x7b5a3c);
      for (const lado of [0, 1]) car.push([cartel(i), 0xffffff, [x, y + 1.01, z + (lado ? -0.045 : 0.045)], [0, lado * Math.PI, 0]]);
      // el agujero y su bandera
      const [a, b, c] = en(H, ...H.hoyo, H.alto(...H.hoyo));
      pieza(LLANO, new T.CylinderGeometry(GOLF.RC, GOLF.RC, 0.004, 24), 0x0a0c0b, [a, b + 0.006, c]);
      pieza(LLANO, new T.TorusGeometry(GOLF.RC, 0.014, 6, 26), 0xffffff, [a, b + 0.006, c], [PI2, 0, 0], [1, 1, 0.5]);
      palo(L, a, b - 0.02, c, 0.011, 1.5, 0xf6f4ea, 0.009, 8);
      const f = new T.Shape([[0, 0], [0.46, 0.16], [0, 0.32]].map(p => new T.Vector2(...p)));
      const fg = new T.ExtrudeGeometry(f, { depth: 0.012, bevelEnabled: false });
      pieza(L, fg, color(i), [a, b + 1.14, c], [0, 0.5 + i, 0]);
      if (H.n !== 'El embarcadero') for (const [s, d, r] of H.post) {   // los postes, como setas de playa
        const p = en(H, s, d);
        palo(L, ...p, r, 0.3, 0xf4efe2);
        pieza(L, new T.SphereGeometry(r * 1.25, 16, 8, 0, TAU, 0, PI2), 0xd8342c, [p[0], p[1] + 0.29, p[2]]);
      }
    });
    const tela = canvasTex(256, 256, c => {   // moqueta a franjas, con su pelo
      c.fillStyle = '#d9d9d9';
      c.fillRect(0, 0, 256, 256);
      c.fillStyle = '#ffffff';
      c.fillRect(0, 0, 256, 128);
      for (let i = 0; i < 15000; i++) {
        c.fillStyle = `rgba(${Math.random() < 0.55 ? '0,0,0' : '255,255,255'},${(Math.random() * 0.2).toFixed(3)})`;
        c.fillRect(Math.random() * 256, Math.random() * 256, 1, 2.5);
      }
    }, { repeat: true });
    pone(M.build(), MAT(0xffffff, 0.95, 0, { map: tela, ...VER, ...off(8), side: T.DoubleSide, envMapIntensity: 0.45 }), false);
    pone(mergeParts(LLANO), MAT(0xffffff, 0.8, 0, { ...VER, ...off(14) }), false);
    pone(B.build(), MAT(0xffffff, 0.45, 0, { ...VER, side: T.DoubleSide }));
    pone(mergeParts(car), MAT(0xffffff, 0.7, 0, { map: canvasTex(768, 576, c => HOYOS.forEach((H, i) => {
      const x = (i % 3) * 256, y = Math.floor(i / 3) * 192;
      c.fillStyle = '#fbf6e6';
      c.fillRect(x, y, 256, 192);
      c.fillStyle = '#' + new T.Color(color(i)).getHexString();
      c.fillRect(x, y, 256, 24);
      c.beginPath();
      c.arc(x + 60, y + 100, 44, 0, TAU);
      c.fill();
      c.textAlign = 'center';
      c.fillStyle = i === 1 || i === 5 ? '#23303a' : '#fff';
      c.font = '900 62px Arial';
      c.fillText(i + 1, x + 60, y + 122);
      c.fillStyle = '#23303a';
      c.font = '800 27px Arial';
      const [p, q] = H.n.split(' ');
      c.fillText(p, x + 180, y + 78, 140);
      c.fillText(q, x + 180, y + 110, 140);
      c.font = '700 24px Arial';
      c.fillText('Par ' + H.par, x + 180, y + 154);
    })) }));
  }

  // =====================================================================================
  //  LO DE CADA HOYO
  // =====================================================================================
  function tapa(L, H, s, r, mas = {}) {   // lo que puede quedar entre la cámara y la bola: se transparenta (minigolf.js)
    const m = pone(mergeParts(L), MAT(0xffffff, 0.8, 0, { ...VER, transparent: true, ...mas })), [x, , z] = en(H, s, 0);
    tapan.push({ m: [m], x, z, r });
    return tapan[tapan.length - 1];
  }
  function cueva(H) {
    const L = [], RO = [0x8d8578, 0x7a7267, 0x9c9486, 0x6d665c];
    for (const e of [-1, 1]) cajaH(L, H, 5.4, e * 0.76, -0.05, 2.3, 0.45, 0.8, RO[1]);
    const tubo = new T.CylinderGeometry(0.42, 0.42, 2.46, 20, 1, true, -PI2, Math.PI);   // la boca, medio tubo de colores
    pieza(L, tubo, 0xe8623f, en(H, 5.4, 0, 0), [0, 0, PI2]);
    for (const s of [4.17, 6.63]) pieza(L, new T.TorusGeometry(0.44, 0.07, 8, 20, Math.PI), 0xf6c71f, en(H, s, 0, 0), [0, PI2, 0]);
    for (let i = 0; i < 46; i++) {
      const a = rnd1(i), b = rnd1(i + 60), d = -1.05 + 2.1 * b, r = 0.27 + 0.2 * rnd1(i + 9), y = Math.sqrt(Math.max(0, 1 - (d / 1.25) ** 2)) * 0.95;
      pieza(L, new T.IcosahedronGeometry(r, 1), RO[i % 4], en(H, 4.5 + 1.8 * a, d, Math.max(y, Math.abs(d) < 0.7 ? 0.74 : 0.1)), [a * 6, b * 6, 0], [1, 0.75, 1]);
    }
    const t = tapa(L, H, 5.4, 1.5, { flatShading: true, side: T.DoubleSide });
    t.m[0].material.color.set(0xffffff);
  }
  function molino(H) {
    const L = [], BL = 0xf6f1e4, TE = 0xb5452f, MA = 0x7b5a3c;
    for (const e of [-1, 1]) cajaH(L, H, 6.15, e * 0.74, -0.05, 1.15, 1.1, 0.84, BL);
    cajaH(L, H, 6.15, 0, 0.5, 1.15, 0.55, 0.7, BL);
    pieza(L, new T.TorusGeometry(0.33, 0.05, 6, 18, Math.PI), MA, en(H, 5.57, 0, 0.17), [0, PI2, 0]);
    for (const e of [-1, 1]) cajaH(L, H, 5.57, e * 0.33, -0.02, 0.09, 0.2, 0.09, MA);
    cajaH(L, H, 6.15, 0, 1.05, 1.3, 0.09, 2.46, MA);
    const c = en(H, 6.15, 0, 1.14);
    palo(L, ...c, 0.86, 1.5, BL, 0.56, 8);
    pieza(L, new T.ConeGeometry(0.78, 0.8, 8), TE, [c[0], c[1] + 1.9, c[2]]);
    for (const [d, y] of [[-0.62, 0.62], [0.62, 0.62]]) cajaH(L, H, 5.56, d, y, 0.05, 0.3, 0.3, 0x2f7fc0);
    cajaH(L, H, 5.5, 0, 1.69, 0.5, 0.12, 0.12, MA);
    const t = tapa(L, H, 6.1, 1.45), A = [];
    for (let i = 0; i < 4; i++) {   // las aspas; la primera, hacia abajo
      const a = i * PI2, p = (y, z) => [0, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
      pieza(A, new T.BoxGeometry(0.05, 1.66, 0.06), MA, p(-0.84, 0), [a, 0, 0]);
      pieza(A, new T.BoxGeometry(0.02, 1.2, 0.36), i % 2 ? 0xd8342c : 0xf6c71f, p(-1.05, 0.2), [a, 0, 0]);
      for (let k = 0; k < 4; k++) pieza(A, new T.BoxGeometry(0.035, 0.03, 0.38), MA, p(-0.5 - k * 0.36, 0.2), [a, 0, 0]);
    }
    pieza(A, new T.SphereGeometry(0.1, 12, 8), 0xf4efe2, [0, 0, 0]);
    const m = pone(mergeParts(A), MAT(0xffffff, 0.7, 0, { ...VER, transparent: true }));
    m.position.set(...en(H, GOLF.MOLINO.s, 0, 1.75));
    t.m.push(m);
    S.aspas = m;
  }
  function boyas(H) {
    const L = TROZ, C = [[0xd8342c, 0xf4efe2], [0xf6c71f, 0x23303a], [0x2f7fc0, 0xf4efe2]];
    GOLF.BOLAS.forEach(([s], i) => {
      for (const e of [-1, 1]) {
        const p = en(H, s, e * 1.42, -0.05);
        palo(L, ...p, 0.07, 2.2, C[i][0], 0.055);
        palo(L, ...p, 0.17, 0.12, 0xf4efe2);
        choca(p[0], p[2], 0.1);
      }
      pieza(L, new T.CylinderGeometry(0.055, 0.055, 3.02, 10), 0xf4efe2, en(H, s, 0, 2.12), [PI2, 0, 0]);
      const Q = [];
      for (let k = 0; k < 13; k++) pieza(Q, new T.TorusGeometry(0.036, 0.011, 5, 10), 0x9aa3a8, [0, -0.08 - k * 0.118, 0], [0, k % 2 ? PI2 : 0, 0], [0.75, 1.5, 1]);
      pieza(Q, new T.SphereGeometry(0.2, 22, 14), C[i][0], [0, -1.86, 0]);
      pieza(Q, new T.CylinderGeometry(0.2, 0.2, 0.09, 22, 1, true), C[i][1], [0, -1.86, 0], [0, 0, 0], [1.012, 1, 1.012]);
      const m = pone(mergeParts(Q), MAT(0xffffff, 0.35, 0.05, VER));
      m.position.set(...en(H, s, 0, 2.1));
      S.boyas.push(m);
    });
  }
  function looping(H) {
    const Q = GOLF.LOOP, G = new Geo(), n = 48, r = Q.r + GOLF.RB, w = 0.24, ro = new T.Color(0xd8342c), am = new T.Color(0xf6c71f);
    for (let i = 0; i <= n; i++) {
      const a = i / n * TAU, m = Q.a + (Q.b - Q.a) * i / n, s = Q.s + r * Math.sin(a), y = r * (1 - Math.cos(a)) + 0.004;
      for (const [d, alza, c] of [[-w, 0.09, am], [-w, 0, am], [-w + 0.05, 0, ro], [w - 0.05, 0, ro], [w, 0, am], [w, 0.09, am]]) {
        const [x, yy, z] = en(H, s - Math.sin(a) * alza, m + d, y + Math.cos(a) * alza);
        G.v(x, yy, z, -Math.sin(a) * H.k, Math.cos(a), 0, 0, 0, c.r, c.g, c.b);
      }
      if (i) for (let j = 0; j < 5; j++) {
        const k = (i - 1) * 6 + j;
        G.quad(k, k + 1, k + 7, k + 6);
      }
    }
    pone(G.build(), MAT(0xffffff, 0.35, 0.05, { ...VER, side: T.DoubleSide }));
    for (const e of [-1, 1]) {   // de qué cuelga
      const p = en(H, Q.s, e * 0.8, 0);
      palo(TROZ, ...p, 0.045, 1.42, 0xf4efe2);
      pieza(TROZ, new T.SphereGeometry(0.08, 10, 8), 0xf6c71f, [p[0], p[1] + 1.44, p[2]]);
    }
    pieza(TROZ, new T.CylinderGeometry(0.03, 0.03, 1.6, 8), 0xf4efe2, en(H, Q.s, 0, 1.32), [PI2, 0, 0]);
  }
  function embarcadero(H) {
    const L = TROZ, TA = [];
    for (const P of GOLF.MUELLE) {   // tablas atravesadas, sobre pilotes
      const [a, c] = [P[0], P[2]], n = Math.round((c[0] - a[0]) / 0.16), l = (c[0] - a[0]) / n;
      for (let i = 0; i < n; i++) cajaH(TA, H, a[0] + l * (i + 0.5), (a[1] + c[1]) / 2, -0.05, l - 0.014, 0.05, c[1] - a[1], [0xa9764a, 0xb98656, 0x9c6b41][(i * 7) % 3]);
      for (const s of [a[0] + 0.1, c[0] - 0.1]) for (const d of [a[1], c[1]]) palo(L, ...en(H, s, d, -0.08), 0.06, 0.22, 0x6d4c30);
    }
    const f = en(H, ...H.post[0], 0);   // el faro
    for (let i = 0; i < 5; i++) palo(L, f[0], f[1] + i * 0.36, f[2], 0.34 - i * 0.025, 0.36, i % 2 ? 0xf4efe2 : 0xd8342c, 0.315 - i * 0.025, 20);
    palo(L, f[0], f[1] + 1.8, f[2], 0.3, 0.06, 0x23303a, 0.3, 20);
    palo(L, f[0], f[1] + 1.86, f[2], 0.14, 0.28, 0xffe9a0, 0.14, 14);
    pieza(L, new T.ConeGeometry(0.22, 0.2, 16), 0xd8342c, [f[0], f[1] + 2.24, f[2]]);
    const b = en(H, 4.2, -1.55, 0);   // la barquita, amarrada
    const q = new T.SphereGeometry(0.5, 16, 8, 0, TAU, PI2, PI2);
    pieza(L, q, 0x2f7fc0, [b[0], b[1] + 0.12, b[2]], [0, 0.2, 0], [1.25, 0.42, 0.55]);
    pieza(L, new T.TorusGeometry(0.5, 0.035, 6, 24), 0xf4efe2, [b[0], b[1] + 0.12, b[2]], [PI2, 0, 0.2], [1.25, 0.55, 1]);
    pieza(L, new T.BoxGeometry(0.16, 0.03, 0.5), 0xb98656, [b[0], b[1] + 0.09, b[2]], [0, 0.2, 0]);
    pone(mergeParts(TA), MAT(0xffffff, 0.8, 0, { ...VER, ...off(10) }), false);
    pone(AGUA.build(), MAT(0x2aa3c4, 0.12, 0.1, { side: T.DoubleSide, ...off(6) }), false);
  }

  // =====================================================================================
  //  LA TAQUILLA, LA ENTRADA Y LAS MESAS
  // =====================================================================================
  const letrero = (txt, a, b, fondo, tinta) => MAT(0xffffff, 0.6, 0, { map: canvasTex(1024, Math.round(1024 * b / a), (c, w, h) => {
    c.fillStyle = fondo;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#f6c71f';
    c.lineWidth = 16;
    c.strokeRect(12, 12, w - 24, h - 24);
    c.fillStyle = tinta;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `900 ${h * 0.62 | 0}px Arial`;
    c.fillText(txt, w / 2, h * 0.54, w * 0.88);
  }), side: T.DoubleSide });
  function entrada() {
    const L = TROZ, { x, z } = TAQ, MA = 0xb98656, CR = 0xf7f0dd, CO = 0xe8623f, y = Y;
    // la caseta: 3,4 × 2,4, con el mostrador hacia el mar
    caja(L, x, y, z + 1.15, 3.4, 2.5, 0.1, CR);
    for (const e of [-1, 1]) caja(L, x + e * 1.65, y, z, 0.1, 2.5, 2.4, CR);
    caja(L, x, y, z - 1.15, 3.4, 1.02, 0.1, 0x2f9fb8);
    for (let i = 0; i < 9; i++) caja(L, x - 1.6 + i * 0.4, y + 0.04, z - 1.21, 0.05, 0.94, 0.03, CR);
    caja(L, x, y + 1.02, z - 1.22, 3.7, 0.07, 0.6, MA);
    caja(L, x, y, z, 3.4, 0.06, 2.4, MA);
    for (const e of [-1, 1]) caja(L, x + e * 1.62, y + 1, z - 1.15, 0.14, 1.5, 0.14, MA);
    caja(L, x, y + 2.5, z, 3.9, 0.1, 2.9, MA);
    for (let i = 0; i < 10; i++) {   // el toldo a rayas
      pieza(L, new T.BoxGeometry(0.4, 0.04, 1.25), i % 2 ? CR : CO, [x - 1.8 + i * 0.4, y + 2.32, z - 1.86], [-0.34, 0, 0]);
      pieza(L, new T.CylinderGeometry(0.2, 0.2, 0.035, 12, 1, false, 0, Math.PI), i % 2 ? CR : CO, [x - 1.8 + i * 0.4, y + 2.11, z - 2.45], [PI2, PI2, 0]);
    }
    const CB = [0xd8342c, 0xf6c71f, 0x2f7fc0, 0x35a04a, 0xe85f8a, 0xffffff];
    for (let i = 0; i < 6; i++) {   // los palos colgados y las bolas del cestillo
      const a = x - 1.1 + i * 0.44;
      palo(L, a, y + 1.2, z + 1.05, 0.013, 0.95, 0xc9ced2, 0.013, 8);
      palo(L, a, y + 1.85, z + 1.05, 0.02, 0.3, CB[i]);
      caja(L, a + 0.05, y + 1.16, z + 1.04, 0.15, 0.05, 0.05, 0x8a9197);
      for (let k = 0; k < 2; k++) pieza(L, new T.SphereGeometry(0.05, 10, 8), CB[(i + k) % 6], [x + 0.85 + (i % 3) * 0.1, y + 1.16, z - 1.3 + k * 0.1 + (i > 2 ? 0.05 : 0)]);
    }
    caja(L, x + 0.95, y + 1.09, z - 1.23, 0.5, 0.05, 0.36, MA);
    for (let k = -3; k <= 3; k++) for (const v of [-1.1, -0.2, 0.7, 1.1]) if (v > 1 || v < -1 || Math.abs(k) === 3) choca(x + k * 0.55, z + v, 0.34);
    const cart = (m, a, b, p, r = 0) => {
      const o = pone(new T.PlaneGeometry(a, b), m);
      o.position.set(...p);
      o.rotation.y = r;
    };
    const mini = letrero('MINIGOLF', 3.6, 0.72, '#1d5f74', '#ffffff');
    for (const [r, q] of [[Math.PI, -0.02], [0, 0.02]]) cart(mini, 3.6, 0.72, [x, y + 2.94, z - 1.2 + q], r);
    cart(letrero('TAQUILLA', 1.7, 0.34, '#e8623f', '#ffffff'), 1.7, 0.34, [x, y + 0.6, z - 1.235], Math.PI);
    // el arco de la entrada
    const zz = Z - V;
    for (const e of [-1, 1]) {
      palo(L, X + e * 2.7, y - 0.1, zz, 0.16, 3.4, CO, 0.13);
      palo(L, X + e * 2.7, y - 0.1, zz, 0.3, 0.35, CR);
      pieza(L, new T.SphereGeometry(0.24, 16, 12), 0xffffff, [X + e * 2.7, y + 3.45, zz]);
      choca(X + e * 2.7, zz, 0.28);
    }
    for (const [r, q] of [[Math.PI, -0.03], [0, 0.03]]) cart(letrero('MINIGOLF', 5, 0.86, '#e8623f', '#ffffff'), 5, 0.86, [X, y + 2.75, zz + q], r);
    caja(L, X, y + 2.3, zz, 5.1, 0.9, 0.05, 0x7b5a3c);
    // tres mesas con sombrilla
    for (const [i, [u, v]] of [[-8, -16.6], [-13, -15.4], [-18.5, -16.8]].entries()) {
      const a = X + u, b = Z + v;
      palo(L, a, y, b, 0.03, 2.35, 0xf4efe2);
      for (let k = 0; k < 8; k++) pieza(L, new T.ConeGeometry(1.45, 0.5, 3, 1, true, k * TAU / 8, TAU / 8), k % 2 ? CR : [CO, 0x2f9fb8, 0xf6c71f][i], [a, y + 2.3, b]);
      palo(L, a, y + 0.7, b, 0.55, 0.05, MA, 0.55, 22);
      for (let k = 0; k < 3; k++) {
        const h = k * TAU / 3 + i;
        palo(L, a + Math.cos(h) * 0.95, y, b + Math.sin(h) * 0.95, 0.05, 0.42, 0x7b5a3c);
        palo(L, a + Math.cos(h) * 0.95, y + 0.42, b + Math.sin(h) * 0.95, 0.2, 0.05, MA, 0.2, 14);
      }
      choca(a, b, 0.75);
    }
  }
  // las palmeras las planta tierra.js con las demás; aquí, los arriates de flores y los pinos
  const PALMAS = [[-22, -1.4], [-9.5, -1.8], [4.2, -1.2], [16.5, -1.6], [-24.5, 8.6], [-3, 8.4], [12.5, 8.8], [24, 8.2], [-4.6, -19.6], [4.6, -19.6], [22, -16.5]]
    .map(([u, v], i) => ({ x: X + u, z: Z + v, h: 4.4 + 1.8 * rnd1(i), s: 0.85, wash: false }));
  function plantas(canopy, leafM) {
    const mata = [], pino = [], tr = [], L = TROZ;
    const arriate = (u, v, r, c) => {
      const x = X + u, z = Z + v, n = Math.round(r * 9);
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU;
        pieza(L, new T.IcosahedronGeometry(0.17 + 0.05 * rnd1(i + u), 0), [0xd9d0bd, 0xc3b9a4, 0xe6dfcf][i % 3], [x + Math.cos(a) * r, Y + 0.06, z + Math.sin(a) * r], [i, i * 2, 0], [1, 0.8, 1]);
      }
      for (let i = 0; i < r * 9; i++) {
        const a = i * 2.4, q = r * 0.8 * Math.sqrt(i / (r * 9));
        mata.push({ x: x + Math.cos(a) * q, y: Y + 0.3, z: z + Math.sin(a) * q, ry: a, sx: 0.4, sy: 0.36, sz: 0.4, c: 0xc4d8a0 });
      }
      for (let i = 0; i < r * 26; i++) {   // y las flores
        const a = i * 2.4 + 1, q = r * 0.95 * Math.sqrt(i / (r * 26));
        pieza(L, new T.IcosahedronGeometry(0.055 + 0.025 * rnd1(i), 0), c[i % c.length], [x + Math.cos(a) * q, Y + 0.68 - 0.3 * (q / r) ** 2 + 0.06 * rnd1(i + 3), z + Math.sin(a) * q]);
      }
      choca(x, z, r);
    };
    const F = [[0xe8447a, 0xffffff, 0xffc21a], [0xf5641e, 0xffd34d, 0xffffff], [0x9a4fd0, 0xffffff, 0xf0609a]];
    [[-16, -1.5, 0.9], [-3, -1.2, 0.7], [10.5, -1.5, 1], [22.5, -1.4, 0.8], [-18, 8.6, 0.9], [-10, 8.4, 0.8], [4.6, 8.7, 1], [18.5, 8.5, 0.8], [15, -16.8, 0.8], [-23, -16.5, 0.8]].forEach(([u, v, r], i) => arriate(u, v, r, F[i % 3]));
    for (let u = -24; u <= 24; u += 4.8) {   // al fondo, una hilera de pinos bajos
      const k = rnd1(u), x = X + u, z = Z + V - 0.9;
      pino.push({ x, y: Y + 2.7 + k, z, ry: k * 6, sx: 1.25, sy: 1.0, sz: 1.25, c: [0xbcd09a, 0xa9c48a][Math.round(k)] });
      tr.push([new T.CylinderGeometry(0.07, 0.12, 2.6 + k, 7), 0x6b5641, [x, Y + 1.2 + k / 2, z]]);
      choca(x, z, 0.25);
    }
    L.push(...tr);
    instChunks(canopy(IS_MOBILE ? 9 : 14, 1), leafM, pino, true);
    instChunks(canopy(IS_MOBILE ? 5 : 8, 0.8), leafM, mata);
  }
  function pon(canopy, leafM) {
    AGUA = new Geo();
    suelo();
    valla();
    hoyos();
    cueva(HOYOS[3]);
    molino(HOYOS[4]);
    boyas(HOYOS[5]);
    looping(HOYOS[6]);
    embarcadero(HOYOS[8]);
    entrada();
    plantas(canopy, leafM);
    pone(mergeParts(TROZ), MAT(0xffffff, 0.7, 0, { ...VER, side: T.DoubleSide }));
    TROZ.length = 0;
  }
  function mueve(t) {   // las aspas y las boyas, a la hora del juego
    if (!S.aspas || !S.aspas.visible) return;
    S.aspas.rotation.x = GOLF.giro(t);
    S.boyas.forEach((m, i) => { m.rotation.x = -Math.asin(GOLF.bolaEn(i, t) * HOYOS[5].k / 1.86); });
  }
  return { pon, mueve, tapan, PALMAS, TAQ, Y0, BOR, S };
})();
