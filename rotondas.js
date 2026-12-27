'use strict';
// =====================================================================================
//  LAS DOS ROTONDAS DEL PUERTO Y LA FURGONETA DEL SURFISTA
//  · la del control: mosaico blanco de trozos, grava, seto en herradura y un montículo de piedra blanca (las dos palmeras, en tierra.js)
//  · la de cerca del espigón: cantos, mosaico de olas y el ancla vieja encima
//  · el parking de coches en batería (sus plazas, en aparcamiento.js): la furgoneta clásica con las tablas arriba y su dueño, inventados los dos
//  Se carga antes que plazas.js, que llama a pon(); tick() lo llama juego.js
// =====================================================================================
const ROTONDAS = (() => {
  const RND = (() => { let q = 6151; return () => (q = q * 16807 % 2147483647) / 2147483647; })(), elige = l => l[RND() * l.length | 0];
  const ROJ = 0xa8483c, BLA = 0xe9e6de, CTL = [1212.8, 529.7, 6.4], ANC = [601, 247.6, 8.7];

  // =====================================================================================
  //  EL SUELO DE CADA UNA: un disco con su altura y su dibujo
  // =====================================================================================
  function trozos(c, R, s, col) {   // azulejo roto: una malla torcida; cada trozo, de un color
    const n = Math.ceil(R / s), P = new Map(), p = (i, j) => {
      const k = i * 1000 + j;
      if (!P.has(k)) P.set(k, [(i + (RND() - 0.5) * 0.75) * s, (j + (RND() - 0.5) * 0.75) * s]);
      return P.get(k);
    };
    for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) {
      const x = (i + 0.5) * s, z = (j + 0.5) * s, r = Math.hypot(x, z), q = r < R && col(r, Math.atan2(z, x));
      if (!q) continue;
      const L = [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)], mx = L.reduce((a, b) => a + b[0], 0) / 4, mz = L.reduce((a, b) => a + b[1], 0) / 4;
      c.fillStyle = q;
      c.beginPath();
      for (const [a, b] of L) c.lineTo(mx + (a - mx) * 0.86, mz + (b - mz) * 0.86);
      c.fill();
    }
  }
  const cantos = (c, r0, r1, n, t, cols) => {
    for (let i = 0; i < n; i++) {
      const a = RND() * TAU, r = Math.sqrt(r0 * r0 + RND() * (r1 * r1 - r0 * r0)), q = t * (0.6 + RND() * 0.8);
      c.fillStyle = 'rgba(70,58,46,.55)';
      c.beginPath();
      c.ellipse(Math.cos(a) * r + 0.02, Math.sin(a) * r + 0.02, q * 1.1, q * 0.85, a + RND(), 0, TAU);
      c.fill();
      c.fillStyle = elige(cols);
      c.beginPath();
      c.ellipse(Math.cos(a) * r, Math.sin(a) * r, q, q * 0.75, a + RND(), 0, TAU);
      c.fill();
    }
  };
  function disco([X, Z, R], alto, dibuja) {
    const N = IS_MOBILE ? 1024 : 2048, map = canvasTex(N, N, c => {
      c.translate(N / 2, N / 2);
      c.scale(N / 2 / R, N / 2 / R);
      dibuja(c, (r, q) => {
        c.fillStyle = q;
        c.beginPath();
        c.arc(0, 0, r, 0, TAU);
        c.fill();
      });
    });
    const H = new T.RingGeometry(0.01, R, 56, 26), p = H.attributes.position, y = gH0(X, Z);
    for (let i = 0; i < p.count; i++) p.setZ(i, alto(Math.hypot(p.getX(i), p.getY(i)), Math.atan2(-p.getY(i), p.getX(i))));
    H.rotateX(-Math.PI / 2);
    H.computeVertexNormals();
    const m = new T.Mesh(H, MAT(0xffffff, 0.85, 0, { map, envMapIntensity: 0.4 }));
    m.position.set(X, y, Z);
    m.receiveShadow = true;
    world.add(m);
    return y;
  }
  function bordillo(Q, [X, Z, R], y, n, C = [ROJ, BLA]) {   // a tramos de dos colores, y la rodada de losa gris por fuera
    const l = TAU * R / n;
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a), g = [0, Math.PI / 2 - a, 0];
      Q.M.push([new T.BoxGeometry(l + 0.03, 0.3, 0.3), C[1 - (i >> 1) % 2], [X + c * R, y + 0.12, Z + s * R], g]);
      Q.M.push([new T.BoxGeometry(l * 1.08, 0.12, 0.4), 0xb3aea4, [X + c * (R + 0.34), y + 0.03, Z + s * (R + 0.34)], g]);
    }
  }
  const senalT = () => canvasTex(256, 256, c => {   // rotonda: tres flechas blancas en azul
    c.fillStyle = '#e9ecee';
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = '#1c56a8';
    c.beginPath();
    c.arc(128, 128, 118, 0, TAU);
    c.fill();
    c.strokeStyle = c.fillStyle = '#ffffff';
    c.lineWidth = 20;
    c.translate(128, 128);
    for (let i = 0; i < 3; i++) {
      c.rotate(TAU / 3);
      c.beginPath();
      c.arc(0, 0, 62, 0.35, 1.75);
      c.stroke();
      c.beginPath();
      for (const [r, a] of [[92, 0.42], [32, 0.42], [62, -0.18]]) c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      c.fill();
    }
  });
  let sm = null;
  function senales(Q, [X, Z], r, y, L) {
    sm ||= MAT(0xffffff, 0.45, 0, { map: senalT() });
    for (const a of L) {
      const x = X + Math.cos(a) * r, z = Z + Math.sin(a) * r, o = new T.Mesh(new T.CircleGeometry(0.33, 28), sm);
      Q.M.push([new T.CylinderGeometry(0.035, 0.035, 2.5, 8), 0x9a9fa3, [x, y + 1.25, z]]);
      Q.M.push([new T.CylinderGeometry(0.335, 0.335, 0.03, 28), 0x8d9296, [x, y + 2.25, z], [0, -a, Math.PI / 2]]);
      o.position.set(x + Math.cos(a) * 0.04, y + 2.25, z + Math.sin(a) * 0.04);
      o.rotation.y = Math.PI / 2 - a;
      o.visible = false;
      world.add(o);
      URB.near.push([o, x, z, IS_MOBILE ? 150 : 260]);
    }
  }
  const cierra = ([X, Z, R], k) => {   // no se sube nadie
    OBST.push([X, Z, R - 3]);
    for (let i = 0; i < 12; i++) OBST.push([X + Math.cos(i / 12 * TAU) * (R - k), Z + Math.sin(i / 12 * TAU) * (R - k), k]);
  };

  // =====================================================================================
  //  LA DEL CONTROL
  // =====================================================================================
  function seto([X, Z], y, r, a0, a1, w, h) {
    const G = new Geo(), N = Math.round((a1 - a0) * r / 0.28), K = 9;
    for (let i = 0; i <= N; i++) for (let k = 0; k <= K; k++) {
      const a = a0 + (a1 - a0) * i / N, f = Math.PI * k / K, e = i && i < N ? 1 : 0.25, b = 0.05 * Math.sin(i * 2.7 + k * 1.9) + 0.04 * Math.sin(i * 5.3 - k * 3.1);
      const o = -Math.sign(Math.cos(f)) * Math.abs(Math.cos(f)) ** 0.35 * w * e + b, v = Math.sin(f) ** 0.4 * h * (e < 1 ? 0.85 : 1) + b * Math.sin(f), q = r - o;
      G.v(X + Math.cos(a) * q, y + v, Z + Math.sin(a) * q, Math.cos(a) * Math.cos(f), Math.sin(f) + 0.2, Math.sin(a) * Math.cos(f), i * 0.28, k * 0.25);
      if (i && k) {
        const s = i * (K + 1) + k;
        G.quad(s - 1, s, s - K - 1, s - K - 2);
      }
    }
    const t = canvasTex(256, 256, c => {
      c.fillStyle = '#1f3317';
      c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 5200; i++) {
        c.fillStyle = elige(['#2c4a20', '#3a5f2a', '#4b7434', '#25401c', '#5d8740']);
        c.beginPath();
        c.ellipse(RND() * 256, RND() * 256, 2 + RND() * 3, 1.4 + RND() * 1.6, RND() * 3, 0, TAU);
        c.fill();
      }
    }, { repeat: true }), m = new T.Mesh(G.build(), MAT(0xffffff, 0.95, 0, { map: t, side: T.DoubleSide, envMapIntensity: 0.35 }));
    m.castShadow = m.receiveShadow = true;
    world.add(m);
  }
  function control(zona) {
    const [X, Z, R] = CTL, D = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))), SUR = 0.65;   // SUR: hacia dónde se abre la herradura, que ahí es tierra
    for (let x = X - 8.5; x < X + 8.5; x++) for (let z = Z - 8.5; z < Z + 8.5; z++) if (Math.hypot(x - X, z - Z) < R + 0.5) URB.inCell(x, z, 2);
    const y = disco(CTL, (r, a) => {
      if (r > 3.7) return 0.26 + 0.16 * (R - r) / 2.7;
      return 0.42 + 1.25 * (1 - r / 3.7) ** 0.85 * (0.45 + 0.55 * smooth(0.5, 1.5, D(a, SUR)));
    }, (c, circ) => {
      circ(R, '#a98f68');
      trozos(c, R, 0.24, r => r > 4.95 ? elige(['#f2f0ea', '#e8e5dc', '#fbfaf6', '#dedacf']) : null);
      circ(4.95, '#7f776b');
      cantos(c, 3.4, 4.95, 5200, 0.05, ['#8f877b', '#a39b8d', '#6f685e', '#b7afa1']);
      circ(3.65, '#cfccc4');
      cantos(c, 0, 3.6, 7000, 0.06, ['#f4f3ef', '#e6e4de', '#d5d2ca', '#ffffff']);
      c.save();   // el lado de tierra, con su hierba
      c.beginPath();
      c.moveTo(0.4, 0.4);
      c.arc(0, 0, 4.9, SUR - 1.15, SUR + 1.15);
      c.clip();
      circ(5, '#8a6d4c');
      cantos(c, 0, 4.9, 4200, 0.045, ['#7c6143', '#9a7b57', '#6b7a3c', '#5e7034', '#a88a66']);
      c.restore();
    }), Q = zona(X, Z, 420);
    bordillo(Q, CTL, y, 44);
    seto(CTL, y + 0.32, 4.15, 2.35, 5.5, 0.42, 0.95);
    seto([X + 1.5, Z + 1.9], y + 0.32, 1.7, -0.1, 1.7, 0.28, 0.55);
    for (const [a, r, s] of [[3.9, 1.3, 0.2], [4.6, 0.4, 0.17], [2.9, 2.2, 0.15], [5.3, 2.4, 0.18]]) {
      const h = 0.42 + 1.25 * (1 - r / 3.7) ** 0.85;
      Q.M.push([new T.DodecahedronGeometry(s, 0), 0x8a7a66, [X + Math.cos(a) * r, y + h + s * 0.4, Z + Math.sin(a) * r], [a, r, 0], [1.3, 0.8, 1]]);
    }
    senales(Q, CTL, 5.7, y + 0.3, [3.3, 5.0, 1.0]);
    cierra(CTL, 1.9);
  }

  // =====================================================================================
  //  LA DEL ANCLA
  // =====================================================================================
  function ancla(zona) {
    const [X, Z, R] = ANC, ALT = 1.35, alto = r => 0.12 + ALT * (1 - (r / R) ** 2), NO = 17;
    const y = disco(ANC, alto, (c, circ) => {
      circ(R + 0.3, '#8d8072');
      cantos(c, 5.8, R, 5200, 0.12, ['#cbb39f', '#b0907a', '#ddcdbd', '#9b7f6c', '#c4a58c', '#e3d8ca', '#a69684']);
      circ(6, '#d9d5cb');
      trozos(c, 6, 0.145, (r, a) => {
        if (r > 5.62) return elige(['#2f8a5a', '#3f9c6a', '#277a4c', '#57ab7c']);
        if (r > 5.3) return elige(['#f5f4ef', '#e9e7e0']);
        const f = ((a / TAU + 1) * NO) % 1, b = f < 0.72 ? 5.15 - 1.25 * (f / 0.72) ** 1.7 : 3.9 + 1.25 * ((f - 0.72) / 0.28) ** 0.55;   // la ola: sube despacio y rompe
        if (r > b + 0.2) return elige(['#4a5aa8', '#5c6cc0', '#3d4a92', '#7a7fc8', '#6a5aa6']);
        if (r > b - 0.1) return elige(['#f7f6f2', '#eceae4']);
        return RND() < 0.09 ? '#ead9c8' : elige(['#b5464a', '#c25a58', '#a63c44', '#cc6d68', '#b9525a']);
      });
    }), Q = zona(X, Z, 420), OX = 0x5b3a2a, OX2 = 0x6d4630, y1 = y + alto(0);
    bordillo(Q, ANC, y, 60);
    // el ancla, tumbada de lado: los brazos en el suelo, la caña levantada y el cepo cruzado
    const V = (a, b, r, c, r2 = r) => {
      const A = V3(...a), B = V3(...b).sub(A), l = B.length(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(UP, B.clone().normalize()));
      A.addScaledVector(B, 0.5);
      Q.M.push([new T.CylinderGeometry(r2, r, l, 10), c, [X + A.x, y1 + A.y, Z + A.z], [e.x, e.y, e.z]]);
    };
    V([0, 0.1, 0], [-0.35, 2.75, 0.25], 0.15, OX, 0.1);
    V([-1.0, 2.0, 1.35], [0.45, 2.75, -1.0], 0.085, OX2, 0.06);
    for (const p of [[-1.0, 2.0, 1.35], [0.45, 2.75, -1.0]]) Q.M.push([new T.SphereGeometry(0.13, 12, 8), OX2, [X + p[0], y1 + p[1], Z + p[2]]]);
    Q.M.push([new T.TorusGeometry(0.2, 0.04, 8, 20), OX2, [X - 0.38, y1 + 2.98, Z + 0.27], [0.3, 0.8, 0]]);
    for (const s of [-1, 1]) {
      let q = [0, 0.12, 0];
      for (let i = 1; i <= 6; i++) {
        const a = i / 6 * 1.15, p = [Math.sin(a) * 1.65 * s, 0.12 + (1 - Math.cos(a)) * 1.25, 0.1 * i / 6];
        V(q, p, 0.16 - i * 0.012, OX, 0.15 - i * 0.012);
        q = p;
      }
      Q.M.push([new T.ConeGeometry(0.34, 0.85, 4), OX2, [X + q[0] * 0.97, y1 + q[1] + 0.05, Z + q[2]], [0, 0, -s * 0.55], [1, 1, 0.3]]);
    }
    let i = 0;
    for (let a = 0.3; a < 5.6; a += 0.155) {   // la cadena, dando la vuelta por el mosaico
      const r = 1.5 + 0.28 * Math.sin(a * 2.3), x = Math.cos(a) * r, z = Math.sin(a) * r;
      Q.M.push([new T.TorusGeometry(0.085, 0.026, 6, 10), OX2, [X + x, y + alto(r) + 0.06, Z + z], [i++ % 2 ? 1.5 : 0.5, Math.PI / 2 - a, 0], [1.5, 1, 1]]);
    }
    for (const a of [0.3, 2.3, 4.2, 5.6]) V([Math.cos(a) * 1.75, alto(1.75) - alto(0) - 0.05, Math.sin(a) * 1.75], [Math.cos(a) * 1.75, 0.3, Math.sin(a) * 1.75], 0.11, 0x2f2a27, 0.08);
    senales(Q, ANC, 7.9, y + 0.3, [0.5, 2.6, 4.7]);
    cierra(ANC, 3);
  }

  // =====================================================================================
  //  LA FURGONETA CLÁSICA: hueso, techo y franja granates, rayas grises y rótulo inventado. Se hace al acercarse
  // =====================================================================================
  const E = { L: 2.35, H: 2.05, r: 0.13, ejes: [1.33, -1.13], rr: 0.32, cx: [1.4, 2.3],
    ancho: (x, y) => 0.92 + 0.025 * smooth(0.5, 0.4, Math.min(Math.abs(x - 1.33), Math.abs(x + 1.13))) * smooth(0.8, 0.7, y),
    P: [[0.3, -2.2, 2.17], [0.42, -2.25, 2.24], [0.8, -2.26, 2.26], [1.02, -2.25, 2.23], [1.1, -2.24, 2.19], [1.72, -2.03, 1.7], [1.82, -1.97, 1.55], [1.9, -1.86, 1.3], [1.95, -1.68, 0.92]] };
  const LATERAL = [[[1.02, 1.14], [1.96, 1.14], [1.56, 1.7], [1.02, 1.7]], [[-0.1, 1.14], [0.86, 1.14], [0.86, 1.7], [-0.1, 1.7]], [[-1.3, 1.14], [-0.28, 1.14], [-0.28, 1.7], [-1.3, 1.7]]];
  const DIB = {
    techo: 'granate',
    lado(D) {
      D.caja('granate', -2.5, 1.79, 5, 0.4, 0);
      D.lin('junta', [[-2.4, 1.79], [2.4, 1.79]], 0.02);
      D.caja('granate', -2.4, 0.97, 4.8, 0.085, 0);
      D.caja('carbon', -1.75, 0.72, 3.8, 0.085, 0);
      for (const y of [0.68, 0.845]) D.caja('carbon', -1.75, y, 3.8, 0.018, 0);
      D.caja('plas', -2.4, 0.2, 4.8, 0.14, 0);
      for (const q of LATERAL) {
        D.pol('plata', q, 0.07);
        D.pol('luna', q, 0.03, 'cerco');
      }
      D.caja('tela', -0.06, 1.16, 0.42, 0.52, 0.02);
      D.lin('plata', [[0.38, 1.14], [0.38, 1.7]], 0.025);
      D.lin('plata', [[1.62, 1.14], [1.62, 1.6]], 0.025);
      for (const x of [0.94, -0.19]) D.lin('junta', [[x, 0.4], [x, 1.76]], 0.012);
      D.lin('junta', [[1.98, 0.8], [1.98, 1.1]], 0.012);
      for (let i = 0; i < 9; i++) D.caja('cerco', -1.68, 1.18 + i * 0.055, 0.16, 0.032, 0.01);
      for (const x of [0.86, -0.3]) D.caja('plas', x - 0.12, 0.89, 0.17, 0.045, 0.02);
      D.caja('ambar', 2.12, 0.66, 0.2, 0.1, 0.02);
      D.caja('rojo', -2.4, 0.52, 0.2, 0.2, 0.02);
      for (const x of E.ejes) {
        D.cir('hueso', x, E.rr, E.rr + 0.13);
        D.aro('junta', x, E.rr, E.rr + 0.13, 0.012);
        D.cir('hueco', x, E.rr, E.rr + 0.075);
        D.caja('hueco', x - 0.395, 0, 0.79, E.rr, 0);
      }
    },
    frente(D) {
      D.caja('granate', -1.2, 1.79, 2.4, 0.4, 0);
      D.pol('cerco', [[-0.76, 1.16], [0.76, 1.16], [0.68, 1.72], [-0.68, 1.72]], 0.09);
      D.pol('luna', [[-0.75, 1.17], [0.75, 1.17], [0.67, 1.71], [-0.67, 1.71]]);
      D.caja('granate', -1.2, 0.97, 2.4, 0.06, 0);
      D.caja('plas', -0.84, 0.68, 1.68, 0.25, 0.03);
      for (let i = 0; i < 5; i++) D.lin('gris', [[-0.5, 0.71 + i * 0.048], [0.5, 0.71 + i * 0.048]], 0.01);
      for (const s of [-1, 1]) {
        D.cir('plata', s * 0.68, 0.805, 0.115);
        D.cir('faro', s * 0.68, 0.805, 0.098);
        D.caja('ambar', s * 0.68 - 0.12, 0.555, 0.24, 0.07, 0.02);
      }
      D.caja('plas', -0.5, 0.56, 1, 0.06, 0.02);
    },
    cola(D) {
      D.caja('granate', -1.2, 1.79, 2.4, 0.4, 0);
      D.pol('cerco', [[-0.7, 1.16], [0.7, 1.16], [0.62, 1.7], [-0.62, 1.7]], 0.07);
      D.pol('luna', [[-0.69, 1.17], [0.69, 1.17], [0.61, 1.69], [-0.61, 1.69]]);
      D.caja('granate', -1.2, 0.97, 2.4, 0.085, 0);
      D.lin('junta', [[-0.8, 0.5], [-0.8, 1.76], [0.8, 1.76], [0.8, 0.5]], 0.014);
      for (const s of [-1, 1]) D.caja('rojo', s > 0 ? 0.55 : -0.87, 0.55, 0.32, 0.17, 0.02);
      D.caja('placa', -0.27, 0.6, 0.54, 0.12, 0.01);
    }
  };
  const rotuloT = () => canvasTex(1024, 256, (c, w, h) => {   // el aro y las letras
    c.clearRect(0, 0, w, h);
    c.fillStyle = '#ece7d8';
    c.beginPath();
    c.arc(128, 128, 122, 0, TAU);
    c.fill();
    c.strokeStyle = '#2c2d2f';
    for (const [r, g] of [[114, 14], [88, 8]]) {
      c.lineWidth = g;
      c.beginPath();
      c.arc(128, 128, r, 0, TAU);
      c.stroke();
    }
    c.lineWidth = 13;
    c.lineCap = 'round';
    c.beginPath();   // una ola
    c.moveTo(62, 158);
    c.bezierCurveTo(92, 150, 92, 84, 142, 84);
    c.bezierCurveTo(176, 84, 178, 122, 150, 120);
    c.moveTo(62, 158);
    c.quadraticCurveTo(130, 182, 194, 152);
    c.stroke();
    c.fillStyle = '#ece7d8';
    c.fillRect(256, 74, 768, 116);
    c.fillStyle = '#2c2d2f';
    c.font = '900 106px Arial, sans-serif';
    c.textBaseline = 'middle';
    c.fillText('LEVANTE SURF', 266, 136, 748);
  });
  function tabla(L, W, g) {
    const s = new T.Shape();
    s.moveTo(-L, 0);
    s.bezierCurveTo(-L, -W, -L * 0.5, -W, 0, -W);
    s.bezierCurveTo(L * 0.6, -W, L, -W * 0.7, L, 0);
    s.bezierCurveTo(L, W * 0.7, L * 0.6, W, 0, W);
    s.bezierCurveTo(-L * 0.5, W, -L, W, -L, 0);
    const G = new T.ExtrudeGeometry(s, { depth: g, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 2, curveSegments: 14 });
    G.rotateX(-Math.PI / 2);
    return G;
  }
  function furgo(o) {
    const g = new T.Group(), L = [], P = (G, c, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) => L.push([G, c, p, r, s]);
    const B = (a, b, c) => new T.BoxGeometry(a, b, c), C = (r, h, n = 22) => new T.CylinderGeometry(r, r, h, n), X = [Math.PI / 2, 0, 0], NG = 0x17191b;
    const m = new T.Mesh(APARCA.cuerpo(E), new T.MeshStandardMaterial({ map: APARCA.hoja(E, DIB, 0, 'hueso'), roughness: 0.35, metalness: 0.05 }));
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    for (const x of E.ejes) for (const s of [-1, 1]) {   // llanta granate y tapacubos cromado, liso
      const z = s * 0.82;
      P(C(E.rr, 0.2, 26), NG, [x, E.rr, z], X);
      P(C(E.rr * 0.66, 0.205), 0x8f2a22, [x, E.rr, z], X);
      P(C(E.rr * 0.45, 0.21), 0x3a1512, [x, E.rr, z], X);
      P(new T.SphereGeometry(0.12, 18, 10), 0xd5d9db, [x, E.rr, z + s * 0.08], [0, 0, 0], [1, 1, 0.45]);
    }
    for (const x of [2.3, -2.31]) P(B(0.13, 0.15, 1.86), NG, [x, 0.46, 0]);
    for (const x of [2.18, -2.2]) for (const s of [-1, 1]) P(B(0.32, 0.15, 0.08), NG, [x, 0.46, s * 0.93]);
    P(B(3.6, 0.22, 1.5), 0x0c0d0e, [0, 0.32, 0]);
    P(C(0.03, 0.3, 10), 0x6c7175, [-2.3, 0.27, -0.5], [0, 0, Math.PI / 2]);
    for (const s of [-1, 1]) {
      P(B(0.05, 0.04, 0.22), NG, [1.72, 1.2, s * 0.99]);
      P(B(0.07, 0.27, 0.17), NG, [1.72, 1.34, s * 1.1]);
      P(B(0.01, 0.22, 0.13), 0xa9bcc6, [1.68, 1.34, s * 1.1]);
    }
    // la baca y las tablas: cuatro de remo en un montón, atadas, y un tablón con la quilla al aire
    for (const x of [0.85, -0.95]) {
      P(B(0.06, 0.045, 1.72), NG, [x, 2.06, 0]);
      for (const s of [-1, 1]) for (const q of [-0.05, 0.05]) P(B(0.03, 0.26, 0.03), 0xb9bdc0, [x + q, 1.95, s * 0.8], [s * 0.25, 0, 0]);
    }
    for (let i = 0; i < 4; i++) {
      const y = 2.11 + i * 0.155, x = [0.05, -0.03, 0.06, 0][i];
      P(tabla(1.62, 0.36, 0.05), 0x39434a, [x, y, 0.1]);
      P(tabla(1.6, 0.36, 0.03), 0xe3cf2f, [x, y + 0.075, 0.1]);
    }
    for (const x of [0.75, -0.85]) {
      P(B(0.05, 0.012, 0.86), 0x2d62b0, [x, 2.875, 0.1]);
      for (const s of [-1, 1]) P(B(0.05, 0.82, 0.012), 0x2d62b0, [x, 2.47, 0.1 + s * 0.425]);
    }
    const v = new T.Mesh(mergeParts(L), MAT(0xffffff, 0.5, 0.08, { vertexColors: true }));
    v.castShadow = true;
    g.add(v);
    const t = makeSurf('s_larga');
    t.rotation.x = Math.PI;
    t.position.set(-0.1, 2.97, 0.1);
    g.add(t);
    const ro = MAT(0xffffff, 0.4, 0, { map: rotuloT(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
    for (const s of [-1, 1]) {
      const r = new T.Mesh(new T.PlaneGeometry(1.5, 0.375), ro);
      r.position.set(0.1, 0.765, s * 0.928);
      r.rotation.y = s > 0 ? 0 : Math.PI;
      g.add(r);
    }
    const w = new T.Mesh(new T.PlaneGeometry(0.72, 0.18), ro);   // y detrás
    w.position.set(-2.268, 0.86, 0);
    w.rotation.y = -Math.PI / 2;
    g.add(w);
    g.position.set(o.x, gH0(o.x, o.z) + 0.055, o.z);
    g.rotation.y = -o.h;
    world.add(g);
    URB.near.push([g, o.x, o.z, IS_MOBILE ? 130 : 260]);
    return g;
  }

  // =====================================================================================
  //  EL SURFISTA: al lado de la furgoneta con su tabla de pie. Si te acercas, te saluda y te cuenta
  // =====================================================================================
  const DICE = ['¡Buenas, loco! ¿Viste qué furgo?', 'Hoy no hay ni una ola... ¡un plato!', 'Si entra levante, ¡te venís conmigo!'], S = { f: null, g: null, n: 0, t: 9, k: 0, up: 0 };
  function pose(f, h, t) {
    J.aB.set(-0.35, 1.08, 0.2);
    psElb(J.eB, J.sB, J.aB, -1, 0.08, -0.1);
    J.gB = 0.55;
    if (S.up > 0.01) {
      J.aF.lerp(PSV.a.set(0.36 + 0.07 * Math.sin(t * 9), 1.5, 0.14), S.up);
      J.eF.lerp(PSV.a.set(0.38, 1.18, 0.04), S.up);
      J.gF = lerp(0.3, 0.05, S.up);
    }
  }
  function nace(o) {
    const f = psBuild({ k: 'bot', x: o.x, z: o.z, h: o.h, top: [0.02, 0.2, 0.24], bot: [0.45, 0.12, 0.03], face: 'nico', src: 'kai', hair: [0.42, 0.26, 0.1], tz: [0.86, 0.72, 0.6], sz: [1, 1.02], pose });
    if (!f) return;
    const a = new T.Group(), b = makeSurf('s_fina');   // de pie, con la punta arriba
    b.rotation.z = Math.PI / 2;
    b.updateMatrixWorld(true);
    a.position.set(-0.63, -new T.Box3().setFromObject(b).min.y, 0.2);
    a.rotation.y = Math.PI / 2;
    a.add(b);
    f.body.add(a);
    S.f = f;
  }
  function tick(dt, t) {
    const o = APARCA.SURF, d = Math.hypot(camera.position.x - o.x, camera.position.z - o.z);
    if (d > 330) {
      if (S.f) S.f.inn.visible = false;
      if (S.f && S.f.label) S.f.label.visible = false;
      return;
    }
    S.g ||= furgo(o.furgo);
    if (!S.f) {
      if (d < 200 && (RIDERS.kai || RIDERS.leo)) nace(o);
      return;
    }
    const f = S.f, on = d < 170, r = Math.hypot(R.x - f.x, R.z - f.z);
    f.inn.visible = on;
    f.lt -= dt;
    if (f.label) f.label.visible = on && f.lt > 0;
    if (!on) return;
    S.t += dt;
    if (r < 40) VOZ.pre(['surf-0', 'surf-1', 'surf-2']);
    if (GAME.running && r < 8 && S.n < 3 && S.t > (S.n ? 6.5 : 0.5)) {
      psSay(f, DICE[S.n], 4);
      VOZ.di('surf-' + S.n, f);
      S.n++;
      S.t = 0;
    } else if (r > 45) S.n = 0;
    f.sp = 0;
    psTurn(f, r < 12 ? Math.atan2(R.z - f.z, R.x - f.x) : o.h, dt, 2.5);
    S.up = lerp(S.up, S.n === 1 && S.t < 2.6 ? 1 : 0, clamp(dt * 6, 0, 1));
    if (d < 60 || S.k++ % 3 === 0) psPose(f, d < 60 ? dt : dt * 3, t);
    if (f.label && f.label.visible) {
      const s = clamp(d / 9, 0.4, 2.2);
      f.label.position.set(f.x, f.inn.position.y + 2.15, f.z);
      f.label.scale.set(3.6 * s, 0.45 * s, 1);
    }
  }
  function pon(zona) {
    control(zona);
    ancla(zona);
  }
  return { pon, tick, CTL, ANC, S, disco, trozos, cantos, bordillo, senales, cierra };
})();
