'use strict';
// =====================================================================================
//  EL CAMPO DE FÚTBOL, en el solar que hay junto a la rotonda del control del Puerto (SOLAR, en tierra.js). Aquí está lo que se ve:
//  el césped con sus líneas, las porterías con red, las vallas, los banquillos, el marcador, el balón y las 22 futbolistas con su ropa.
//  Cómo se juega está en futbol.js.
//  Las futbolistas son inventadas (futbolista.glb). La ropa va en una sola malla y se pinta en un lienzo, con su número:
//    u 0-0,5 de frente y 0,5-1 de espaldas; de arriba abajo, camiseta, pantalón, medias y botas (por fuera, por dentro, suela y tacos).
//  Los escudos y las marcas son inventados: aquí no va ninguna marca ni ningún club de verdad.
//  Medidas del campo: u va de portería a portería y v de banda a banda, con el cero en el centro.
// =====================================================================================
const CAMPO = (() => {
  const { l: L, w: W, a: AN } = SOLAR, CA = Math.cos(AN), SA = Math.sin(AN), GW = 3.66, GH = 2.44, FONDO = 2, RB = 0.125;
  const Y0 = groundH(SOLAR.x, SOLAR.z), Y = Y0 + 0.035;
  const aMundo = (u, v) => [SOLAR.x + u * CA - v * SA, SOLAR.z + u * SA + v * CA];
  const aCampo = (x, z) => [(x - SOLAR.x) * CA + (z - SOLAR.z) * SA, (z - SOLAR.z) * CA - (x - SOLAR.x) * SA];
  const g = new T.Group();
  g.position.set(SOLAR.x, 0, SOLAR.z);
  g.rotation.y = -AN;
  world.add(g);
  const VC = { vertexColors: true };

  // ---- el césped: franjas de dos verdes y, encima, el punto de la hierba
  {
    const hierba = canvasTex(256, 256, (c, w, h) => {
      c.fillStyle = '#fff';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 5200; i++) {
        const x = Math.random() * w, y = Math.random() * h, k = 150 + Math.random() * 105 | 0, l = 3 + Math.random() * 7;
        c.strokeStyle = `rgba(${k},${k + 6},${k - 14},.5)`;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + (Math.random() - 0.5) * 3, y - l);
        c.stroke();
      }
    }, { repeat: true });
    const G = new T.BufferGeometry(), P = [], N = [], U = [], C = [], I = [], n = 16, mu = L + 4, mv = W + 3.6;
    const V = [new T.Color(0x3f8f2f), new T.Color(0x4da33a)];
    for (let i = 0; i < n; i++) {
      const a = -mu + (2 * mu * i) / n, b = -mu + (2 * mu * (i + 1)) / n, k = V[i % 2], o = P.length / 3;
      for (const [u, v] of [[a, -mv], [b, -mv], [b, mv], [a, mv]]) {
        P.push(u, Y, v);
        N.push(0, 1, 0);
        U.push(u / 2.2, v / 2.2);
        C.push(k.r, k.g, k.b);
      }
      I.push(o, o + 2, o + 1, o, o + 3, o + 2);
    }
    G.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    G.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    G.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
    G.setAttribute('color', new T.Float32BufferAttribute(C, 3));
    G.setIndex(I);
    const m = new T.Mesh(G, MAT(0xffffff, 0.95, 0, { map: hierba, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
    m.receiveShadow = true;
    g.add(m);
  }
  // ---- las líneas: tiras planas de 12 cm
  {
    const P = [], I = [], K = 0.06;
    const quad = q => {
      const o = P.length / 3;
      for (const [u, v] of q) P.push(u, Y + 0.012, v);
      I.push(o, o + 2, o + 1, o, o + 3, o + 2);
    };
    const recta = (u0, v0, u1, v1) => quad([[Math.min(u0, u1) - K, Math.min(v0, v1) - K], [Math.max(u0, u1) + K, Math.min(v0, v1) - K],
      [Math.max(u0, u1) + K, Math.max(v0, v1) + K], [Math.min(u0, u1) - K, Math.max(v0, v1) + K]]);
    const arco = (u, v, r, a0, a1, n = 48) => {
      for (let i = 0; i < n; i++) {
        const a = a0 + ((a1 - a0) * i) / n, b = a0 + ((a1 - a0) * (i + 1)) / n, p = (t, q) => [u + Math.cos(t) * q, v + Math.sin(t) * q];
        quad([p(a, r - K), p(a, r + K), p(b, r + K), p(b, r - K)]);
      }
    };
    for (const s of [1, -1]) {
      recta(-L, s * W, L, s * W);
      recta(s * L, -W, s * L, W);
      for (const [f, a] of [[16.5, 20.16], [5.5, 9.16]]) {
        recta(s * (L - f), -a, s * (L - f), a);
        recta(s * (L - f), a, s * L, a);
        recta(s * (L - f), -a, s * L, -a);
      }
      arco(s * (L - 11), 0, 0.08, 0, TAU, 12);
      const q = Math.acos(5.5 / 9.15), o = s > 0 ? Math.PI : 0;
      arco(s * (L - 11), 0, 9.15, o - q, o + q, 24);
      for (const t of [1, -1]) arco(s * L, t * W, 1, Math.atan2(-t, 0) + (s * t > 0 ? -Math.PI / 2 : 0), Math.atan2(-t, 0) + (s * t > 0 ? 0 : Math.PI / 2), 10);
    }
    recta(0, -W, 0, W);
    arco(0, 0, 9.15, 0, TAU, 72);
    arco(0, 0, 0.12, 0, TAU, 12);
    const G = new T.BufferGeometry();
    G.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    G.setAttribute('normal', new T.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    G.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
    G.setIndex(I);
    const m = new T.Mesh(G, MAT(0xf4f6f2, 0.9, 0, { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, side: T.DoubleSide }));
    m.receiveShadow = true;
    g.add(m);
  }

  // ---- palos, banderines, banquillos y torres de luz, en una sola pieza
  const tubo = (a, b, r, c, n = 10) => {
    const d = V3().subVectors(b, a), q = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(UP, d.clone().normalize())),
      m = a.clone().lerp(b, 0.5);
    return [new T.CylinderGeometry(r, r, d.length(), n), c, m.toArray(), [q.x, q.y, q.z]];
  };
  const choca = (u, v, r) => {
    const [x, z] = aMundo(u, v);
    OBST.push([x, z, r]);
  };
  {
    const P = [], p = (u, y, v) => V3(u, Y + y, v), BL = 0xf5f5f2, GR = 0x8d979d;
    for (const s of [1, -1]) {
      for (const t of [1, -1]) {
        P.push(tubo(p(s * L, 0, t * GW), p(s * L, GH, t * GW), 0.06, BL, 14), tubo(p(s * L, GH, t * GW), p(s * (L + 0.7), GH, t * GW), 0.03, BL));
        P.push(tubo(p(s * (L + 0.7), GH, t * GW), p(s * (L + FONDO), 0, t * GW), 0.03, BL), tubo(p(s * L, 0.03, t * GW), p(s * (L + FONDO), 0.03, t * GW),
          0.03, BL));
        choca(s * L, t * GW, 0.12);
        P.push(tubo(p(s * L, 0, t * W), p(s * L, 1.5, t * W), 0.02, 0xf2d21b), [new T.BoxGeometry(0.36, 0.24, 0.012), s > 0 ? 0xd9202f : 0x1d6fb5,
          [s * L - s * 0.18, Y + 1.36, t * W]]);
        // torre de luz
        const tu = s * (L + 3.4), tv = t * (W + 3);
        P.push(tubo(p(tu, 0, tv), p(tu, 12, tv), 0.11, GR), [new T.BoxGeometry(0.7, 0.5, 0.7), 0xb9b4a8, [tu, Y + 0.25, tv]]);
        for (let i = 0; i < 4; i++) P.push([new T.BoxGeometry(0.62, 0.5, 0.18), 0xe9eef2, [tu - s * 0.1 + (i % 2 ? 0.36 : -0.36),
          Y + (i < 2 ? 11.5 : 12.1), tv - t * 0.16], [t * 0.5, 0, 0]]);
        choca(tu, tv, 0.5);
      }
      P.push(tubo(p(s * L, GH, -GW - 0.06), p(s * L, GH, GW + 0.06), 0.06, BL, 14), tubo(p(s * (L + FONDO), 0.03, -GW), p(s * (L + FONDO), 0.03, GW),
        0.03, BL));
      // banquillo
      const bu = s * 12, bv = -(W + 3.1);
      P.push([new T.BoxGeometry(7, 0.08, 0.42), 0xe9e4d6, [bu, Y + 0.46, bv]], [new T.BoxGeometry(7, 0.42, 0.06), 0x50626d, [bu, Y + 0.24, bv - 0.1]]);
      P.push([new T.BoxGeometry(7.2, 1.9, 0.05), s > 0 ? 0xc72230 : 0x20386b, [bu, Y + 0.98, bv - 0.45]], [new T.BoxGeometry(7.2, 0.05, 1.3), 0xdfe7ea,
        [bu, Y + 1.96, bv + 0.12], [0.12, 0, 0]]);
      for (const q of [-3.55, 3.55]) P.push([new T.BoxGeometry(0.05, 1.9, 1.0), 0xdfe7ea, [bu + q, Y + 0.98, bv - 0.02]]);
      for (let q = -3; q <= 3; q++) choca(bu + q, bv, 0.55);
    }
    // el poste del marcador
    for (const q of [-2.6, 2.6]) P.push(tubo(p(q, 0, W + 3.4), p(q, 4.9, W + 3.4), 0.09, GR));
    const m = new T.Mesh(mergeParts(P), MAT(0xffffff, 0.55, 0.05, VC));
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  }
  // ---- las redes
  {
    const red = canvasTex(128, 128, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.strokeStyle = 'rgba(255,255,255,.95)';
      c.lineWidth = 9;
      c.strokeRect(0, 0, w, h);
    }, { repeat: true });
    const G = new Geo(), cara = (q, nu, nv) => {   // q: cuatro esquinas; una malla cada 24 cm
      const n = V3().crossVectors(V3().subVectors(q[1], q[0]), V3().subVectors(q[3], q[0])).normalize();
      const i = [[0, 0], [nu, 0], [nu, nv], [0, nv]].map(([a, b], k) => G.v(q[k].x, q[k].y, q[k].z, n.x, n.y, n.z, a, b));
      G.i.push(i[0], i[1], i[2], i[0], i[2], i[3]);
    };
    const p = (u, y, v) => V3(u, Y + y, v), M = 1 / 0.24;
    for (const s of [1, -1]) {
      const a = L + 0.7, b = L + FONDO;
      cara([p(s * L, GH, -GW), p(s * L, GH, GW), p(s * a, GH, GW), p(s * a, GH, -GW)], 2 * GW * M, 0.7 * M);
      cara([p(s * a, GH, -GW), p(s * a, GH, GW), p(s * b, 0, GW), p(s * b, 0, -GW)], 2 * GW * M, 2.7 * M);
      for (const t of [1, -1]) cara([p(s * L, 0, t * GW), p(s * b, 0, t * GW), p(s * a, GH, t * GW), p(s * L, GH, t * GW)], 1.6 * M, GH * M);
    }
    const m = new T.Mesh(G.build(), new T.MeshBasicMaterial({ map: red, color: 0xe4e8ea, transparent: true, opacity: 0.8, side: T.DoubleSide,
      depthWrite: false }));
    m.renderOrder = 2;
    g.add(m);
  }

  // ---- la marca de ropa y las del cartel: todas inventadas
  const ola = (c, x, y, r, col) => {   // el dibujo de la marca: una ola y su sol
    c.save();
    c.translate(x, y);
    c.scale(r, r);
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(-1, 0.55);
    c.bezierCurveTo(-0.55, 0.5, -0.4, -0.65, 0.35, -0.6);
    c.bezierCurveTo(0.05, -0.35, 0.15, 0.2, 1, 0.12);
    c.bezierCurveTo(0.55, 0.62, -0.4, 0.72, -1, 0.55);
    c.fill();
    c.beginPath();
    c.arc(0.72, -0.42, 0.2, 0, TAU);
    c.fill();
    c.restore();
  };
  {
    const T_ = [['NIMBRA', '#14315f', '#fff', 1], ['KORVO', '#f2c81e', '#1b1b1b', 0], ['THE BEACH', '#17a3b8', '#fff', 1], ['TRAMUZ', '#c72230', '#fff', 0]];
    const tx = canvasTex(1024, 512, (c, w) => T_.forEach(([n, f, t, o], i) => {
      c.fillStyle = f;
      c.fillRect(0, i * 128, w, 128);
      c.fillStyle = t;
      c.font = 'italic 900 84px Arial, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      for (const x of [0.27, 0.77]) {
        c.fillText(n, w * x, i * 128 + 68, 330);
        if (o) ola(c, w * x - 208, i * 128 + 64, 34, t);
        else {
          c.beginPath();
          c.arc(w * x - 205, i * 128 + 64, 24, 0, TAU);
          c.fill();
        }
      }
    }));
    const G = new Geo(), valla = (u0, v0, u1, v1, i) => {
      const n = V3(-(v1 - v0), 0, u1 - u0).normalize(), d = Math.hypot(u1 - u0, v1 - v0);
      for (const s of [1, -1]) {
        const k = [[u0, 0, 0], [u1, 0, 1], [u1, 0.85, 1], [u0, 0.85, 0]].map(([, y, t]) =>
          G.v(lerp(u0, u1, t) + n.x * 0.04 * s, Y + y, lerp(v0, v1, t) + n.z * 0.04 * s, n.x * s, 0, n.z * s, s > 0 ? t : 1 - t, 1 - (i + 1 - y / 0.85) / 4));
        if (s > 0) G.i.push(k[0], k[1], k[2], k[0], k[2], k[3]);
        else G.i.push(k[0], k[2], k[1], k[0], k[3], k[2]);
      }
      for (let q = 0.5; q < d; q++) choca(lerp(u0, u1, q / d), lerp(v0, v1, q / d), 0.5);
    };
    for (let i = 0; i < 10; i++) valla(-40 + i * 8, W + 2.9, -40 + i * 8 + 7.9, W + 2.9, i % 4);
    for (const s of [1, -1]) for (const [i, v] of [[0, -23], [1, -14.6], [2, 6.7], [3, 15.1]]) valla(s * (L + 3.2), v, s * (L + 3.2), v + 8,
      (i + (s > 0 ? 1 : 0)) % 4);
    const m = new T.Mesh(G.build(), MAT(0xffffff, 0.6, 0, { map: tx, side: T.DoubleSide }));
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  }

  // ---- el marcador
  const MR = { t: null, era: '' };
  {
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 200;
    MR.c = cv.getContext('2d');
    MR.t = new T.CanvasTexture(cv);
    MR.t.colorSpace = T.SRGBColorSpace;
    const m = new T.Mesh(new T.BoxGeometry(6.2, 2.42, 0.16), [0, 1, 2, 3, 4, 5].map(i => (i > 3 ? new T.MeshBasicMaterial({ map: MR.t }) : MAT(0x1c2329,
      0.7))));
    m.position.set(0, Y + 4.4, W + 3.4);
    m.rotation.y = Math.PI;   // la cara buena mira al campo
    g.add(m);
  }
  function marcador(a, b, t) {
    const k = [a, b, t].join();
    if (MR.era === k) return;
    MR.era = k;
    const c = MR.c;
    c.fillStyle = '#10161b';
    c.fillRect(0, 0, 512, 200);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '800 30px Arial, sans-serif';
    c.fillStyle = '#fff';
    c.fillText('BLANCAS', 118, 34);
    c.fillStyle = '#ff5964';
    c.fillText('ROJIAZULES', 394, 34);
    c.fillStyle = '#ffd23d';
    c.font = '900 108px Arial, sans-serif';
    c.fillText(a, 118, 118);
    c.fillText(b, 394, 118);
    c.font = '800 46px Arial, sans-serif';
    c.fillStyle = '#8df06a';
    c.fillText(t, 256, 118);
    MR.t.needsUpdate = true;
  }

  // ---- el balón
  const balon = new T.Mesh(new T.SphereGeometry(RB, 24, 16), MAT(0xffffff, 0.45, 0, { map: canvasTex(256, 128, (c, w, h) => {
    c.fillStyle = '#f7f8f5';
    c.fillRect(0, 0, w, h);
    c.lineWidth = 11;
    c.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const x = i * 43 + 10;
      c.strokeStyle = i % 2 ? '#1c74a8' : '#123f73';
      for (const o of [0, -w, w]) {
        c.beginPath();
        c.moveTo(x + o, i % 2 ? 24 : 40);
        c.bezierCurveTo(x + 34 + o, 30, x - 8 + o, 74, x + 30 + o, i % 2 ? 84 : 100);
        c.stroke();
      }
    }
  }) }));
  balon.castShadow = true;
  balon.frustumCulled = false;   // que ligero.js no lo quite por pequeño
  g.add(balon);

  // =====================================================================================
  //  LAS EQUIPACIONES
  // =====================================================================================
  const N = 512, K = 0.625, TOP = 1.3125, X = u => u * N, Yv = v => (1 - v) * N, YZ = z => Yv(0.985 - (TOP - z) * K);
  const ROPA = [   // [camiseta, franja, puños, pantalón, medias, número, vuelta de la media]
    { c: '#f6f7f7', p: '#f6f7f7', pan: '#1c2a4e', med: '#f3f4f4', num: '#1c2a4e', vu: '#e3e6e9', esc: 0, mar: '#1c2a4e' },
    { c: '#c91f30', fr: '#1f49b6', p: '#1f49b6', pan: '#2050c4', med: '#c91f30', num: '#ffffff', vu: '#a81727', esc: 1, mar: '#ffffff' },
    { c: '#e8d21c', p: '#23262b', pan: '#23262b', med: '#e8d21c', num: '#23262b', vu: '#23262b', esc: 0, mar: '#23262b' },   // portera blanca
    { c: '#1f9d63', p: '#123f2b', pan: '#123f2b', med: '#1f9d63', num: '#ffffff', vu: '#123f2b', esc: 1, mar: '#ffffff' },   // portera rojiazul
  ];
  // las botas de cada una: [color, adorno, suela, tacos]. Las de la capitana, azules con las franjas amarillas
  const BOTA_C = ['#1a78bd', '#d9ef1f', '#1b2833', '#c9e02a'];
  const BOTAS = [['#f0508a', '#ffffff', '#f7a9c4', '#ffffff'], ['#17191c', '#ff6b57', '#17191c', '#9fc9a8'], ['#ff5546', '#1b1b1b', '#2a2a2a', '#ff5546'],
    ['#f4f5f3', '#f0508a', '#59c3bd', '#ffffff'],
    ['#59c3bd', '#f0508a', '#e9f3f2', '#f0508a'], ['#7a3fd0', '#f5d547', '#2a2140', '#f5d547'], ['#ff8a1f', '#17191c', '#2a2a2a', '#ffffff'], ['#f4f5f3',
      '#2461d8', '#20386b', '#ffffff'],
    ['#22262b', '#8df06a', '#22262b', '#8df06a'], ['#d3203a', '#ffffff', '#1b1b1b', '#ffffff']];
  function escudo(c, x, y, r, t) {
    c.save();
    c.translate(x, y);
    c.scale(r, r);
    if (!t) {   // redondo: dos olas y una estrella
      c.fillStyle = '#1c2a4e';
      c.beginPath();
      c.arc(0, 0, 1, 0, TAU);
      c.fill();
      c.fillStyle = '#fff';
      c.beginPath();
      c.arc(0, 0, 0.74, 0, TAU);
      c.fill();
      c.strokeStyle = '#1d78b5';
      c.lineWidth = 0.2;
      for (const q of [0.12, 0.42]) {
        c.beginPath();
        c.moveTo(-0.58, q);
        c.quadraticCurveTo(-0.28, q - 0.3, 0, q);
        c.quadraticCurveTo(0.28, q + 0.3, 0.58, q);
        c.stroke();
      }
      c.fillStyle = '#e2342f';
      c.fillRect(-0.16, -0.56, 0.32, 0.32);
    } else {   // de punta: un faro entre dos franjas
      const f = k => {
        c.beginPath();
        c.moveTo(-0.85 * k, -0.9 * k);
        c.lineTo(0.85 * k, -0.9 * k);
        c.lineTo(0.85 * k, 0.1 * k);
        c.quadraticCurveTo(0.7 * k, 0.8 * k, 0, 1.1 * k);
        c.quadraticCurveTo(-0.7 * k, 0.8 * k, -0.85 * k, 0.1 * k);
        c.closePath();
      };
      c.fillStyle = '#f5d547';
      f(1);
      c.fill();
      c.fillStyle = '#17326e';
      f(0.8);
      c.fill();
      c.fillStyle = '#fff';
      c.beginPath();
      c.moveTo(-0.2, 0.62);
      c.lineTo(-0.11, -0.36);
      c.lineTo(0.11, -0.36);
      c.lineTo(0.2, 0.62);
      c.fill();
      c.fillStyle = '#f5d547';
      c.fillRect(-0.17, -0.6, 0.34, 0.2);
    }
    c.restore();
  }
  function ropa(q) {   // el lienzo de una jugadora
    const E = ROPA[q.por ? q.eq + 2 : q.eq], B = q.cap ? BOTA_C : BOTAS[q.bota % BOTAS.length];
    const NM = IS_MOBILE ? N / 2 : N;   // en el móvil, la mitad: son 22
    return canvasTex(NM, NM, c => {
      c.scale(NM / N, NM / N);
      const R4 = (u0, v0, u1, v1, col) => {
        c.fillStyle = col;
        c.fillRect(X(u0), Yv(v1), X(u1 - u0), Yv(v0) - Yv(v1));
      };
      R4(0, 0.56, 1, 1, E.c);
      R4(0, 0.335, 1, 0.56, E.pan);
      R4(0, 0.12, 1, 0.335, E.med);
      R4(0, 0.288, 1, 0.335, E.vu);
      R4(0, 0, 1, 0.12, B[0]);
      if (E.fr) R4(0.25 - 0.05 * K, 0.56, 0.25 + 0.05 * K, 1, E.fr);
      // costuras y pliegues suaves, para que no sea un color liso
      for (const cx of [0.25, 0.75]) {
        for (const [x, w, a] of [[-0.11, 0.03, 0.05], [0.1, 0.04, 0.06], [-0.03, 0.02, 0.035]]) R4(cx + (x - w) * K, 0.6, cx + (x + w) * K, 0.8,
          `rgba(20,25,40,${a})`);
        R4(cx - 0.2 * K, 0.633, cx + 0.2 * K, 0.6365, 'rgba(20,25,40,.18)');
        R4(cx - 0.004, 0.36, cx + 0.004, 0.55, 'rgba(0,0,0,.2)');
        R4(cx - 0.3 * K, 0.401, cx + 0.3 * K, 0.4045, 'rgba(0,0,0,.25)');
      }
      // los puños: la punta de la manga, de través al brazo
      const a = [0.1497, 1.2171], b = [0.3018, 1.051], l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      c.fillStyle = E.p;
      for (const cx of [0.25, 0.75]) for (const s of [1, -1]) {
        c.beginPath();
        for (const [f, w] of [[0.58, -0.11], [0.95, -0.11], [0.95, 0.11], [0.58, 0.11]]) c.lineTo(X(cx + s * (a[0] + d[0] * f * l - d[1] * w) * K),
          YZ(a[1] + d[1] * f * l + d[0] * w));
        c.fill();
      }
      // cuello, marca, escudo y números
      c.strokeStyle = E.fr || E.pan;
      c.lineWidth = 6;
      c.beginPath();
      c.ellipse(X(0.25), YZ(1.327), 0.085 * K * N, 0.06 * K * N, 0, 0.1, Math.PI - 0.1);
      c.stroke();
      ola(c, X(0.25 - 0.088 * K), YZ(1.165), 11, E.mar);
      escudo(c, X(0.25 + 0.088 * K), YZ(1.165), 11.5, E.esc);
      ola(c, X(0.25 - 0.1 * K), YZ(0.61), 7.5, '#fff');
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = E.num;
      if (E.fr && !q.por) {
        c.strokeStyle = 'rgba(20,30,90,.55)';
        c.lineWidth = 5;
      } else c.lineWidth = 0;
      const pon = (t, x, y, f) => {
        c.font = `900 ${f}px Arial, sans-serif`;
        if (c.lineWidth > 1 && E.fr) c.strokeText(t, x, y);
        c.fillText(t, x, y);
      };
      pon(q.dor, X(0.75), YZ(1.035), 84);
      pon(q.dor, X(0.25), YZ(1.045), 34);
      c.fillStyle = '#fff';
      pon(q.dor, X(0.25 + 0.1 * K), YZ(0.61), 17);
      // las botas: puntera, adorno, cordones, suela y tacos
      for (const x0 of [0.005, 0.275]) {
        const bx = (y, z) => [X(x0 + (y + 0.197) * 0.95), Yv(0.008 + (z + 0.0104))], franja = (p, col) => {
          c.fillStyle = col;
          c.beginPath();
          for (const [y, z] of p) c.lineTo(...bx(y, z));
          c.fill();
        };
        franja([[-0.2, -0.02], [-0.13, -0.02], [-0.15, 0.1], [-0.2, 0.1]], 'rgba(10,30,50,.28)');
        if (q.cap) for (const o of [0, 0.034]) franja([[-0.105 + o, 0.012], [-0.086 + o, 0.012], [-0.058 + o, 0.05], [-0.056 + o, 0.082], [-0.074 + o,
          0.05]], B[1]);
        else franja([[-0.11, 0.012], [-0.03, 0.02], [0.01, 0.05], [-0.04, 0.034]], B[1]);
        franja([[0.012, 0.06], [0.03, 0.06], [0.03, 0.11], [0.012, 0.11]], B[1]);
        franja([[-0.2, -0.012], [0.04, -0.012], [0.04, 0.0], [-0.2, 0.0]], B[2]);
      }
      R4(0.505, 0, 0.62, 0.12, B[2]);
      R4(0.63, 0, 0.7, 0.12, B[3]);
    });
  }

  // =====================================================================================
  //  LAS FUTBOLISTAS
  // =====================================================================================
  let SRC = null, pide = false;
  const carga = () => {
    if (pide) return;
    pide = true;
    loader.load('futbolista.glb?v=1', q => { SRC = q.scene; }, undefined, () => setTimeout(() => { pide = false; }, 9000));
  };
  const PIEL = [[1, 0.93, 0.88], [0.93, 0.82, 0.74], [1, 0.9, 0.82], [0.72, 0.56, 0.47], [0.98, 0.86, 0.78], [0.52, 0.38, 0.31]];
  const PELO = [[0.42, 0.24, 0.12], [0.12, 0.085, 0.07], [0.62, 0.43, 0.25], [0.24, 0.14, 0.09], [0.5, 0.25, 0.13], [0.08, 0.06, 0.055]];
  const brazal = canvasTex(256, 64, (c, w, h) => {
    c.fillStyle = '#f2c81e';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#cf2230';
    for (let i = 0; i < 12; i++) c.fillRect(i * 21.33 + 4, 12, 9, h - 24);
    c.fillStyle = '#2a78c0';
    c.fillRect(0, 0, w, 7);
    c.fillRect(0, h - 7, w, 7);
  });
  const matCap = { diadema: MAT(0xe6e9ee, 0.35, 0.25, { side: T.DoubleSide }), brazalete: MAT(0xffffff, 0.8, 0, { map: brazal, side: T.DoubleSide }) },
    matGuante = [0xf2f3f1, 0xff7a2a].map(c => MAT(c, 0.8));
  // q: { eq 0 o 1, dor número, por si es portera, cap si es la capitana, piel, pelo, pei peinado, bota, alt altura }
  function jugadora(q) {
    const h = SRC && humanoDe(SRC);
    if (!h) return null;
    const o = new T.Group(), cerca = [];
    o.add(h.root);
    o.scale.setScalar(q.alt);
    h.sc.traverse(m => {
      if (!m.isMesh) return;
      const n = m.material.name, copia = c => {
        m.material = m.material.clone();
        if (c) m.material.color.setRGB(...c);
      };
      if (n === 'ropa') m.material = MAT(0xffffff, 0.82, 0, { map: Object.assign(ropa(q), { flipY: false }), side: T.DoubleSide });
      else if (n === 'piel') copia(PIEL[q.piel % PIEL.length]);
      else if (n.startsWith('pelo_')) {
        m.visible = n === 'pelo_' + q.pei;
        if (m.visible) {
          copia(PELO[q.pelo % PELO.length]);
          m.material.alphaTest = 0.14;
        }
      } else if (matCap[n]) {
        m.visible = !!q.cap;
        m.material = matCap[n];
      } else if (n === 'guantes') {
        m.visible = !!q.por;
        m.material = matGuante[q.eq];
      } else cerca.push(m);   // ojos, cejas y pestañas: de lejos no se ven
    });
    const fuera = [];
    h.sc.traverse(m => { if (m.isMesh && !m.visible) fuera.push(m); });
    for (const m of fuera) m.removeFromParent();
    const uno = [];   // todas sus piezas comparten los huesos, en vez de llevar cada una los suyos
    h.sc.traverse(m => { if (m.isSkinnedMesh) uno.push(m); });
    for (const m of uno) if (m.skeleton.bones.every((b, i) => b === uno[0].skeleton.bones[i])) m.skeleton = uno[0].skeleton;
    g.add(o);
    return { h, o, cerca, sh: true, ce: true };
  }

  return { g, L, W, GW, GH, FONDO, RB, Y, AN, aMundo, aCampo, marcador, balon, jugadora, carga, ropa, ROPA, ola, escudo, lista: () => !!SRC };
})();
window.__CAMPO = CAMPO;
