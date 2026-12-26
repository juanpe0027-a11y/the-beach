'use strict';
// =====================================================================================
//  EL COMPLEJO de las fincas de la avenida: la piscina con su césped y sus sombrillas, la pista azul de tenis, la de básquet,
//  la verde de fútbol sala, la zona de columpios y los setos de alrededor, cada cosa donde está de verdad.
//
//  Va antes de avenida.js, que le pide la pista (PISTA), sus vallas (VALLA) y libre(), y llama a pon().
//  A la piscina se entra de cabeza con el botón que sale en el borde; lo de nadar está en barcos.js (NAD) y nado.js.
//  El partido de tenis lo lleva tenis.js y el de básquet, basquet.js, que saca de aquí CAN (el centro y el giro de su pista).
// =====================================================================================
const COMPLEJO = (() => {
  const PISTA = { x: 482.1, z: 277.9, n: 3, a: 0.328 }, REC = [[466.5, 262], [501, 275], [495, 292], [461, 280]], PUERTA = [497.7, 284.3];
  const VALLA = [[REC[0], REC[1]], [REC[1], [498.2, 283]], [[497.2, 285.7], REC[2]], [REC[2], REC[3]], [REC[3], REC[0]]];
  const CAN = { x: 519, z: 259.7, a: Math.atan2(25.7, -10) };
  const TODO = [[480.2, 221], [535, 237.5], [519.5, 299.5], [495, 292], [461, 280], [479, 232]];
  const AGUA = [[484.7, 239.3], [507.5, 247.4], [504.4, 255.8], [481.8, 248]], ORILLA = [[480.5, 231], [512, 241.5], [504, 265], [474.5, 249.5]];
  const CESPED = [[474, 249], [505, 259.5], [501.3, 274.2], [467, 261.3]], SALA = [[485, 221.8], [517, 231], [514.8, 239.6], [482.8, 229]];
  const RESTO = [[517.8, 231.3], [534.5, 236.6], [532, 246], [516, 240.6]], BASQ = [[518.2, 244.8], [530.4, 248.8], [520, 275], [507.8, 270.6]];
  const JUEGOS = [[515, 279], [522.8, 281], [518.6, 298.5], [509.8, 296]];
  // los setos, con sus huecos para pasar: a la piscina se entra por el lado de la pista de básquet
  const SETOS = [[[461, 279.5], [479.5, 231]], [[480, 229.7], [511.5, 240.3]], [[512, 241], [509.2, 248.8]], [[507.9, 252.4], [503.6, 264.5]],
    [[499.8, 293.6], [507, 296.2]], [[510.2, 297.2], [519.5, 300]], [[519.8, 299.5], [535.6, 238]]];
  const en = (P, x, z) => {
    let d = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const [a, b] = P[i], [c, e] = P[j];
      if ((b > z) !== (e > z) && x < (c - a) * (z - b) / (e - b) + a) d = !d;
    }
    return d;
  };
  const cerca = (x, z) => x > 450 && x < 545 && z > 210 && z < 310;
  const libre = (x, z) => cerca(x, z) && [REC, ORILLA, SALA, BASQ].some(P => en(P, x, z));
  const NIV = gH0(494, 247) + 0.1, PI = { x: 494.6, z: 247.6, a: 0.341 }, S = { mapa: null, g: null, sil: null };
  const dentro = (x, z) => {   // a cuánto está del borde de la piscina: negativo, fuera
    const c = Math.cos(PI.a), s = Math.sin(PI.a), u = (x - PI.x) * c + (z - PI.z) * s, v = (z - PI.z) * c - (x - PI.x) * s;
    return Math.min(12.15 - Math.abs(u), 4.5 - Math.abs(v));
  };
  const piscina = (x, z) => cerca(x, z) && dentro(x, z) > 0;
  const cabe = (x, z, h) => {   // nadando tumbado, tampoco la cabeza se sale del agua (pero siempre se puede dar la vuelta)
    const c = Math.cos(h), s = Math.sin(h), m = dentro(x + c, z + s);
    return dentro(x, z) > 0.25 && (m > 0 || m >= dentro(R.x + c, R.z + s) - 1e-4) || dentro(R.x, R.z) <= 0.25 && dentro(x, z) > dentro(R.x, R.z);
  };
  for (const [a, b] of SETOS) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let t = 0; t <= L; t += 0.4) {
      const x = a[0] + (b[0] - a[0]) * t / L, z = a[1] + (b[1] - a[1]) * t / L;
      if (URB.cls(x, z) !== 1) URB.inCell(x, z, 3);
    }
  }

  function pon() {
    const M = [], y = gH0(494, 247), grano = (base, f) => canvasTex(256, 256, c => {
      c.fillStyle = base;
      c.fillRect(0, 0, 256, 256);
      f(c);
    }, { repeat: true });
    const mota = (c, n, col, r = 1.6) => {
      for (let i = 0; i < n; i++) {
        c.fillStyle = col(Math.random());
        c.fillRect(Math.random() * 256, Math.random() * 256, r + Math.random() * r, r + Math.random() * r);
      }
    };
    const suelo = (P, map, k, uv, K = 3) => APARCA.suelo(P, MAT(0xffffff, 0.92, 0, { map, envMapIntensity: 0.4, polygonOffset: true,
      polygonOffsetFactor: -k, polygonOffsetUnits: -2 * k }), K, 0.003 * k - 0.02, uv);
    const gris = k => q => `rgba(${q < 0.5 ? '20,20,20' : '255,255,255'},${(k * Math.random()).toFixed(3)})`;
    suelo(TODO, grano('#ddd0bd', c => {   // las franjas crema y teja de la plaza
      c.fillStyle = '#c9a18c';
      for (let i = 0; i < 256; i += 64) c.fillRect(0, i, 256, 26);
      c.fillStyle = 'rgba(90,70,60,.25)';
      for (let i = 0; i < 256; i += 32) {
        c.fillRect(i, 0, 1.5, 256);
        c.fillRect(0, i, 256, 1.5);
      }
      mota(c, 2500, gris(0.06));
    }), 1, 3.4);
    suelo(ORILLA, grano('#e4d6bf', c => {
      c.fillStyle = 'rgba(120,100,80,.3)';
      for (let i = 0; i < 256; i += 64) {
        c.fillRect(i, 0, 2, 256);
        c.fillRect(0, i, 256, 2);
      }
      mota(c, 3000, gris(0.07));
    }), 3, 2.4);
    const hierba = grano('#4f7c38', c => mota(c, 9000, q => `rgba(${50 + q * 70 | 0},${95 + q * 70 | 0},${34 + q * 34 | 0},.6)`));
    suelo(CESPED, hierba, 4, 5);
    suelo(RESTO, hierba, 4, 5);
    const pista = (P, col, k) => suelo(P, grano(col, c => mota(c, 7000, gris(0.12))), k, 2);
    pista(SALA, '#6f9c7c', 4);
    pista(BASQ, '#b25a4a', 4);
    pista(JUEGOS, '#7f9a63', 4);
    suelo([[514.6, 281.5], [520.4, 282.8], [516.8, 296], [511.2, 294.4]], grano('#b0523f', c => mota(c, 6000, gris(0.12))), 5, 2);

    // ---- las rayas del básquet y del fútbol sala
    const LG = new Geo(), raya = (O, pts, w = 0.07) => {   // una línea seguida de puntos (u, v) en el marco O
      const c = Math.cos(O.a), s = Math.sin(O.a);
      for (let i = 1; i < pts.length; i++) {
        const [a, b] = pts[i - 1], [d, e] = pts[i], l = Math.hypot(d - a, e - b) || 1, nx = -(e - b) / l * w / 2, ny = (d - a) / l * w / 2, k = LG.p.length / 3;
        for (const [u, v] of [[a + nx, b + ny], [d + nx, e + ny], [d - nx, e - ny], [a - nx, b - ny]]) LG.v(O.x + c * u - s * v, y + 0.062, O.z + s * u + c * v, 0, 1, 0, 0, 0);
        LG.quad(k, k + 1, k + 2, k + 3);
      }
    };
    const arco = (cu, cv, r, a0, a1, n = 24) => Array.from({ length: n + 1 }, (_, i) => [cu + r * Math.cos(a0 + (a1 - a0) * i / n), cv + r * Math.sin(a0 + (a1 - a0) * i / n)]);
    const U = 13.4, V = 6.2;
    raya(CAN, [[-U, -V], [U, -V], [U, V], [-U, V], [-U, -V]]);
    raya(CAN, [[0, -V], [0, V]]);
    raya(CAN, arco(0, 0, 1.8, 0, TAU));
    for (const s of [-1, 1]) {
      const R_ = 5.8, cu = s * 11.85, a = Math.PI / 2;
      raya(CAN, [[s * U, 2.4], [s * 7.6, 1.8], [s * 7.6, -1.8], [s * U, -2.4]]);
      raya(CAN, arco(s * 7.6, 0, 1.8, a, a + s * Math.PI, 16));
      raya(CAN, [[s * U, R_], [cu, R_]]);
      raya(CAN, [[s * U, -R_], [cu, -R_]]);
      raya(CAN, arco(cu, 0, R_, a, a + s * Math.PI, 26));
    }
    const SA = { x: 499.9, z: 230.4, a: 0.28 };
    raya(SA, [[-15.6, -3.7], [15.6, -3.7], [15.6, 3.7], [-15.6, 3.7], [-15.6, -3.7]]);
    raya(SA, [[0, -3.7], [0, 3.7]]);
    raya(SA, arco(0, 0, 1.5, 0, TAU));
    const lm = new T.Mesh(LG.build(), MAT(0xf2f0ea, 0.8, 0, { polygonOffset: true, polygonOffsetFactor: -9, polygonOffsetUnits: -18, side: T.DoubleSide }));
    lm.receiveShadow = true;
    world.add(lm);

    // ---- piezas: en un marco O (u, v), a la altura h
    const caja = (O, u, v, h, l, a, d, col, r = 0) => {
      const c = Math.cos(O.a), s = Math.sin(O.a);
      M.push([new T.BoxGeometry(l, a, d), col, [O.x + c * u - s * v, y + h + a / 2, O.z + s * u + c * v], [0, -O.a + r, 0]]);
    };
    const palo = (O, u, v, h, r, a, col, r2 = r) => {
      const c = Math.cos(O.a), s = Math.sin(O.a);
      M.push([new T.CylinderGeometry(r, r2, a, 10), col, [O.x + c * u - s * v, y + h + a / 2, O.z + s * u + c * v]]);
    };
    for (const s of [-1, 1]) {   // las canastas: poste, brazo, tablero, aro y su red
      palo(CAN, s * 14.1, 0, 0, 0.09, 3.3, 0x2f4f7f);
      caja(CAN, s * 13.45, 0, 3.15, 1.4, 0.1, 0.1, 0x2f4f7f);
      caja(CAN, s * 12.63, 0, 2.88, 0.05, 1.07, 1.8, 0xf4f4f0);
      caja(CAN, s * 12.6, 0, 3.12, 0.012, 0.04, 0.6, 0xc8352a);
      caja(CAN, s * 12.6, 0, 3.52, 0.012, 0.04, 0.6, 0xc8352a);
      for (const q of [-0.3, 0.3]) caja(CAN, s * 12.6, q, 3.12, 0.012, 0.44, 0.04, 0xc8352a);
      const c = Math.cos(CAN.a), z = Math.sin(CAN.a), aro = new T.TorusGeometry(0.235, 0.014, 6, 24);
      aro.rotateX(Math.PI / 2);
      M.push([aro, 0xd8552a, [CAN.x + c * s * 12.33, y + 3.05, CAN.z + z * s * 12.33]]);
      OBST.push([CAN.x + c * s * 14.1, CAN.z + z * s * 14.1, 0.25]);
    }
    for (const s of [-1, 1]) {   // las porterías de la pista verde
      for (const v of [-1.5, 1.5]) palo(SA, s * 15.5, v, 0, 0.045, 2, 0xf4f4f0);
      caja(SA, s * 15.5, 0, 1.96, 0.08, 0.08, 3.08, 0xf4f4f0);
    }
    // ---- la piscina: borde de piedra, agua con sus reflejos, escaleras y ducha
    const l = 24.3, w = 9;
    for (const [u, v, a, b] of [[0, -w / 2 - 0.2, l + 0.9, 0.42], [0, w / 2 + 0.2, l + 0.9, 0.42], [-l / 2 - 0.2, 0, 0.42, w], [l / 2 + 0.2, 0, 0.42, w]]) {
      caja(PI, u, v, 0, a, 0.17, b, 0xf1ebdf);
      caja(PI, u, v - Math.sign(v) * 0.16, 0.05, a, 0.09, 0.12, 0x3d78a8);
    }
    const fondo = canvasTex(1024, 384, c => {   // el gresite, con las líneas de las calles
      const g = c.createLinearGradient(0, 0, 1024, 0);
      g.addColorStop(0, '#54c3e0');
      g.addColorStop(1, '#1f86bd');
      c.fillStyle = g;
      c.fillRect(0, 0, 1024, 384);
      c.fillStyle = 'rgba(255,255,255,.10)';
      for (let i = 0; i < 1024; i += 10) c.fillRect(i, 0, 1, 384);
      for (let i = 0; i < 384; i += 10) c.fillRect(0, i, 1024, 1);
      c.fillStyle = 'rgba(12,60,110,.55)';
      for (const v of [77, 192, 307]) c.fillRect(80, v - 5, 864, 10);
      for (let i = 0; i < 1024; i += 30) {
        c.fillRect(i, 0, 20, 7);
        c.fillRect(i, 377, 20, 7);
      }
    });
    const luz = S.mapa = canvasTex(256, 256, c => {   // la red de luz que se mueve encima
      c.clearRect(0, 0, 256, 256);
      c.lineCap = 'round';
      for (let i = 0; i < 46; i++) {
        const x = Math.random() * 256, z = Math.random() * 256, r = 12 + Math.random() * 16;
        for (const dx of [-256, 0, 256]) for (const dz of [-256, 0, 256]) {
          c.strokeStyle = `rgba(255,255,255,${0.16 + 0.2 * (i % 3) / 2})`;
          c.lineWidth = 1.2 + i % 3;
          c.beginPath();
          for (let k = 0; k <= 9; k++) c.lineTo(x + dx + Math.cos(k / 9 * TAU) * r * (1 + 0.22 * Math.sin(k * 2.1 + i)), z + dz + Math.sin(k / 9 * TAU) * r * (1 + 0.22 * Math.cos(k * 1.7 + i)));
          c.stroke();
        }
      }
    }, { repeat: true });
    luz.repeat.set(7, 2.6);
    const capa = k => ({ polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -2 * k }), plano = (m, h) => {
      const g = new T.PlaneGeometry(l, w);
      g.rotateX(-Math.PI / 2);
      const o = new T.Mesh(g, m);
      o.position.set(PI.x, y + h, PI.z);
      o.rotation.y = -PI.a;
      o.receiveShadow = true;
      world.add(o);
      return o;
    };
    plano(MAT(0xffffff, 0.06, 0, { map: fondo, envMapIntensity: 0.9, ...capa(12) }), 0.1);
    S.g = plano(new T.MeshBasicMaterial({ map: luz, transparent: true, opacity: 0.3, depthWrite: false, ...capa(16) }), 0.112);
    {   // la silueta del que bucea: el agua no deja ver lo que hay debajo
      const g = new T.PlaneGeometry(2.3, 0.85);
      g.rotateX(-Math.PI / 2);
      S.sil = new T.Mesh(g, new T.MeshBasicMaterial({ transparent: true, depthWrite: false, ...capa(14), map: canvasTex(256, 96, c => {
        c.clearRect(0, 0, 256, 96);
        c.filter = 'blur(5px)';
        c.fillStyle = 'rgba(16,44,66,.85)';
        for (const [x, z, a, b, r] of [[128, 48, 40, 15, 0], [178, 48, 13, 11, 0], [76, 42, 40, 7, 0.04], [76, 54, 40, 7, -0.04], [208, 48, 34, 6, 0]]) {
          c.beginPath();
          c.ellipse(x, z, a, b, r, 0, TAU);
          c.fill();
        }
      }) }));
      S.sil.visible = false;
      world.add(S.sil);
    }
    for (const [u, v, s] of [[-9.5, -w / 2, 1], [9.5, w / 2, -1]]) for (const q of [-0.26, 0.26]) {   // las escalerillas
      palo(PI, u + q, v - s * 0.35, 0, 0.022, 0.85, 0xdfe4e6);
      palo(PI, u + q, v + s * 0.12, 0, 0.022, 0.85, 0xdfe4e6);
      caja(PI, u + q, v - s * 0.12, 0.84, 0.045, 0.045, 0.52, 0xdfe4e6);
    }
    palo(PI, -14, -3, 0, 0.05, 2.3, 0xdfe4e6);
    caja(PI, -13.85, -3, 2.24, 0.4, 0.05, 0.05, 0xdfe4e6);
    // la caseta y el puesto del socorrista
    caja({ x: 495.2, z: 235.6, a: PI.a }, 0, 0, 0, 5.2, 2.5, 2.8, 0xe8dcc6);
    caja({ x: 495.2, z: 235.6, a: PI.a }, 0, 0, 2.5, 5.8, 0.16, 3.4, 0xa8674a);
    caja({ x: 495.2, z: 235.6, a: PI.a }, 1.2, 1.42, 0, 0.9, 2.05, 0.05, 0x3d6fa0);
    for (const u of [-0.4, 0.4]) for (const v of [-0.4, 0.4]) palo(PI, 0 + u, -6.4 + v, 0, 0.035, 1.5, 0xf4f4f0);
    caja(PI, 0, -6.4, 1.5, 0.95, 0.06, 0.95, 0xf4f4f0);
    caja(PI, 0, -6.8, 1.56, 0.9, 0.7, 0.06, 0xd8352a);
    // ---- el césped: sombrillas azules y blancas con sus tumbonas
    const CE = { x: 487, z: 261.5, a: 0.328 }, copa = new T.ConeGeometry(1.45, 0.5, 8);
    for (const [i, [u, v]] of [[-13.5, -3.4], [-9.5, 0.4], [-5.8, -3.6], [-1.8, 0.8], [2.2, -3.2], [5.6, 1.2], [9.4, -2.6], [13, 1.6], [-12.6, 3.6], [0.5, 4.4], [10, 5]].entries()) {
      const c = Math.cos(CE.a), s = Math.sin(CE.a), x = CE.x + c * u - s * v, z = CE.z + s * u + c * v;
      palo(CE, u, v, 0, 0.025, 2.2, 0xe8e8e4);
      M.push([copa, i % 3 === 1 ? 0x4f8fd0 : i % 3 ? 0xf4f2ea : 0xdfe6ea, [x, y + 2.3, z], [0, i, 0]]);
      for (const q of [-0.85, 0.85]) {
        caja(CE, u + q, v + 0.5, 0.28, 0.6, 0.06, 1.3, 0xf6f6f2);
        M.push([new T.BoxGeometry(0.6, 0.06, 0.75), 0xf6f6f2, [x + c * q + s * 0.36, y + 0.52, z + s * q - c * 0.36], [0.75, -CE.a, 0]]);
        for (const b of [0, 1]) caja(CE, u + q, v + 0.05 + b, 0, 0.54, 0.28, 0.05, 0xd2d2cc);
      }
      OBST.push([x, z, 0.35]);
    }
    // ---- los columpios: el castillo con su tobogán, el balancín y los muelles
    const JU = { x: 515.9, z: 288.6, a: 1.83 };
    for (const u of [-0.7, 0.7]) for (const v of [-0.7, 0.7]) palo(JU, u, v, 0, 0.05, 2.7, 0x3f7fc0);
    caja(JU, 0, 0, 1.2, 1.5, 0.08, 1.5, 0xf0b93a);
    M.push([new T.ConeGeometry(1.35, 0.8, 4), 0xd8352a, [JU.x, y + 3.1, JU.z], [0, -JU.a + Math.PI / 4, 0]]);
    {
      const c = Math.cos(JU.a), s = Math.sin(JU.a);
      M.push([new T.BoxGeometry(2.7, 0.06, 0.6), 0x3fae6a, [JU.x + c * 1.9, y + 0.68, JU.z + s * 1.9], [0, -JU.a, -0.45]]);
      M.push([new T.BoxGeometry(2.6, 0.08, 0.28), 0xd8352a, [JU.x - c * 4.2, y + 0.5, JU.z - s * 4.2], [0, -JU.a + 0.4, 0.14]]);
      for (const q of [4.6, 6]) M.push([new T.SphereGeometry(0.34, 10, 8), q > 5 ? 0x3f7fc0 : 0xf0b93a, [JU.x + c * q, y + 0.55, JU.z + s * q], [0, 0, 0]]);
      OBST.push([JU.x, JU.z, 1.1], [JU.x - c * 4.2, JU.z - s * 4.2, 0.8]);
    }
    for (const [x, z, a] of [[506.5, 280, 1.9], [512, 277, 0.33], [533.4, 242, 1.85], [520.5, 233.5, 0.28], [505, 294, 0.33]]) {   // los bancos
      const O = { x, z, a };
      caja(O, 0, 0, 0.42, 1.8, 0.07, 0.45, 0xa8744a);
      caja(O, 0, -0.24, 0.62, 1.8, 0.32, 0.05, 0xa8744a);
      for (const q of [-0.7, 0.7]) caja(O, q, 0, 0, 0.07, 0.42, 0.4, 0x3a4045);
      OBST.push([x, z, 0.7]);
    }
    M.push([new T.CylinderGeometry(2.1, 2.2, 0.45, 20), 0xd8cdb8, [504.3, y + 0.22, 288.5]], [new T.CylinderGeometry(1.8, 1.8, 0.1, 18), 0x5a7a3a, [504.3, y + 0.46, 288.5]]);
    OBST.push([504.3, 288.5, 2.2]);
    // ---- los setos
    const hoja = canvasTex(256, 256, c => {
      c.fillStyle = '#2c4722';
      c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 2600; i++) {
        const q = 60 + Math.random() * 90;
        c.fillStyle = `rgb(${q * 0.6 | 0},${q | 0},${q * 0.36 | 0})`;
        c.beginPath();
        c.ellipse(Math.random() * 256, Math.random() * 256, 6, 2.6, Math.random() * 7, 0, TAU);
        c.fill();
      }
    }, { repeat: true }), HG = new Geo();
    for (const [a, b] of SETOS) {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L, H = 1.55, q = 0.42;
      const W = (u, o, h) => [a[0] + tx * u - tz * o, y + h, a[1] + tz * u + tx * o];
      const cara = (p, n, uv) => {
        const k = HG.p.length / 3;
        p.forEach((e, i) => HG.v(...e, ...n, ...uv[i]));
        HG.quad(k, k + 1, k + 2, k + 3);
      };
      const uv = [[0, 0], [L / 1.4, 0], [L / 1.4, H / 1.4], [0, H / 1.4]];
      for (const s of [1, -1]) cara([W(0, q * s, 0), W(L, q * s, 0), W(L, q * s * 0.86, H), W(0, q * s * 0.86, H)], [-tz * s, 0.1, tx * s], uv);
      cara([W(0, q * 0.86, H), W(L, q * 0.86, H), W(L, -q * 0.86, H), W(0, -q * 0.86, H)], [0, 1, 0], [[0, 0], [L / 1.4, 0], [L / 1.4, 0.5], [0, 0.5]]);
      for (const [u, s] of [[0, -1], [L, 1]]) cara([W(u, q, 0), W(u, -q, 0), W(u, -q * 0.86, H), W(u, q * 0.86, H)], [tx * s, 0, tz * s], [[0, 0], [0.6, 0], [0.6, H / 1.4], [0, H / 1.4]]);
    }
    const hm = new T.Mesh(HG.build(), MAT(0xffffff, 0.95, 0, { map: hoja, side: T.DoubleSide }));
    hm.castShadow = !IS_MOBILE;
    hm.receiveShadow = true;
    const pm = new T.Mesh(mergeParts(M), MAT(0xffffff, 0.7, 0, { vertexColors: true, side: T.DoubleSide }));
    pm.castShadow = !IS_MOBILE;
    pm.receiveShadow = true;
    world.add(hm, pm);
  }

  // =====================================================================================
  //  TIRARSE A LA PISCINA
  // =====================================================================================
  const orilla = () => {   // el borde que tienes al lado: por dónde se cae al agua
    if (!cerca(R.x, R.z) || !en(ORILLA, R.x, R.z)) return null;
    let m = 1.6, r = null;
    for (let i = 0; i < 4; i++) {
      const [a, b] = AGUA[i], [c, d] = AGUA[(i + 1) % 4], l = Math.hypot(c - a, d - b), tx = (c - a) / l, tz = (d - b) / l, u = clamp((R.x - a) * tx + (R.z - b) * tz, 0.8, l - 0.8);
      const x = a + tx * u, z = b + tz * u, q = Math.hypot(R.x - x, R.z - z);
      if (q < m) {
        m = q;
        r = { x, z, h: Math.atan2(tx, -tz) };
        if (!piscina(x + Math.cos(r.h), z + Math.sin(r.h))) r.h += Math.PI;
      }
    }
    return r;
  };
  const S2 = { b: null, c: 0 };
  function tirate() {
    const o = orilla();
    if (!o || WK.ph !== 'free' || !GAME.running) return;
    R.x = o.x - Math.cos(o.h) * 0.3;
    R.z = o.z - Math.sin(o.h) * 0.3;
    NAD.clava(o.h, { hondo: 0.75, vy: 3.2, sp: 2.9 });
  }
  function llega() {   // desde el mapa: al borde de la piscina
    landAt(...(nearestSpot(494, 241.2, footOK, 12) || [494, 241]));
    WK.cy = R.h = 1.9;
  }
  function tick(dt, t) {
    if (S.g) {
      S.g.visible = Math.abs(camera.position.x - 494) < 130 && Math.abs(camera.position.z - 247) < 130;
      S.mapa.offset.set(0.03 * t % 1 + 0.02 * Math.sin(t * 0.5), 0.02 * Math.sin(t * 0.37));
    }
    if (S.sil) {
      const o = S.sil, k = NAD.on() && NAD.S.clava && NADO.C.f === 2 && piscina(R.x, R.z) ? clamp((NIV - 0.95 - R.y) / 0.5, 0, 1) : 0;
      o.visible = k > 0.02;
      if (o.visible) {
        o.position.set(R.x, gH0(494, 247) + 0.106, R.z);
        o.rotation.y = -R.h;
        o.material.opacity = 0.8 * k;
        o.scale.set(1, 1, 1 + 0.1 * Math.sin(t * 9));
      }
    }
    if (!S2.b) {
      const b = S2.b = document.createElement('button');
      b.id = 'bPis';
      b.textContent = 'TIRARSE DE CABEZA';
      b.addEventListener('click', tirate);
      $('hud').append(b);
    }
    if (GAME.running && R.state === 'walk' && WK.ph === 'free' && piscina(R.x, R.z)) {   // se ha caído andando
      NAD.entra(R.x, R.z, R.h, '', 0);
      NADO.moja(0.5);
    }
    if (S2.c++ % 8 === 0) S2.b.style.display = GAME.running && R.state === 'walk' && WK.ph === 'free' && orilla() ? 'block' : 'none';
  }
  const enTenis = (x, z) => en(REC, x, z), enBasquet = (x, z) => en(BASQ, x, z);
  return { PISTA, REC, PUERTA, VALLA, CAN, NIV, piscina, cabe, libre, enTenis, enBasquet, pon, tick, tirate, llega };
})();
window.__COM = COMPLEJO;
