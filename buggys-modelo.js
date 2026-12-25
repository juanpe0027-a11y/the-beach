'use strict';
// =====================================================================================
//  CÓMO SON LOS DOS BUGGYS DEL CIRCUITO, de dos plazas: el de la lona morada con los muelles naranjas y el negro de la uve amarilla con la
//  rueda de repuesto en el techo. Nombres y emblemas inventados. Cómo se mueven está en buggys.js.
//  Ejes: +X = hacia delante, +Z = su derecha, y = 0 en el suelo. El que conduce va a la izquierda.
// =====================================================================================
const BUGMOD = (() => {
  const { rb, bar, cil, mS, MZ, MX } = COCHES, NEG = 0x17191b, ACE = 0xb9bec2, NM = IS_MOBILE;
  const tubo = (P, r, c, n = 7) => [new T.TubeGeometry(new T.CatmullRomCurve3(P.map(p => V3(...p)), false, 'catmullrom', 0.2), (P.length - 1) * 5, r, n), c];
  // una lona o una chapa, a partir de sus filas de puntos
  function piel(filas, uv) {
    const g = new T.BufferGeometry(), p = [], u = [], ix = [], n = filas[0].length;
    filas.forEach((f, i) => f.forEach((q, j) => {
      p.push(q[0], q[1], q[2]);
      u.push(...(uv ? uv(q, i, j) : [i / (filas.length - 1), j / (n - 1)]));
    }));
    for (let i = 0; i < filas.length - 1; i++) for (let j = 0; j < n - 1; j++) {
      const a = i * n + j, b = a + n;
      ix.push(a, a + 1, b, b, a + 1, b + 1);
    }
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
    g.setIndex(ix);
    g.computeVertexNormals();
    return g;
  }
  const por = P => x => {   // curva por puntos [x, valor]
    let i = 0;
    while (i < P.length - 2 && x > P[i + 1][0]) i++;
    const k = clamp((x - P[i][0]) / (P[i + 1][0] - P[i][0]), 0, 1);
    return lerp(P[i][1], P[i + 1][1], k * k * (3 - 2 * k));
  };

  // ---- la rueda de tacos, con su llanta de aluminio
  function rueda(r, w, radios) {
    const q = r * 0.6, P = [], n = NM ? 14 : 20, gl = new T.LatheGeometry([[q, -w / 2], [r * 0.86, -w / 2], [r * 0.95, -w * 0.4], [r * 0.95, w * 0.4],
      [r * 0.86, w / 2], [q, w / 2]].map(p => new T.Vector2(...p)), NM ? 20 : 30);
    gl.rotateX(Math.PI / 2);
    P.push([gl, 0x1a1b1d], [cil(q * 0.98, w * 0.5, 20), 0x4a4e52, [0, 0, 0], MZ]);
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
      const a = ((i + (s > 0 ? 0.5 : 0)) / n) * TAU, c = Math.cos(a), k = Math.sin(a);
      P.push([new T.BoxGeometry(r * 0.13, r * 0.17, w * 0.46), 0x232528, [c * r * 0.945, k * r * 0.945, s * w * 0.24], [0, 0, a]]);
      P.push([new T.BoxGeometry(r * 0.17, r * 0.12, w * 0.1), 0x232528, [c * r * 0.86, k * r * 0.86, s * w * 0.49], [0, 0, a]]);
    }
    for (const s of [-1, 1]) {
      P.push([new T.TorusGeometry(q, r * 0.045, 6, 24), 0xc9cdd0, [0, 0, s * w * 0.44]], [cil(r * 0.17, 0.05, 14), 0xc9cdd0, [0, 0, s * w * 0.34], MZ],
        [cil(r * 0.07, 0.07, 10), 0x55595d, [0, 0, s * w * 0.35], MZ]);
      for (let i = 0; i < radios; i++) {
        const a = (i / radios) * TAU;
        P.push([new T.BoxGeometry(q * 0.86, r * 0.15, 0.03), 0xc2c6c9, [Math.cos(a) * q * 0.55, Math.sin(a) * q * 0.55, s * w * 0.34], [0, 0, a]]);
      }
    }
    return mergeParts(P);
  }
  // ---- el baquet, con los dos agujeros del reposacabezas y el arnés
  function baquet(B, x, y, z) {
    const s = new T.Shape(), o = [[-0.2, 0], [-0.25, 0.28], [-0.24, 0.42], [-0.15, 0.55], [-0.14, 0.72], [-0.08, 0.8], [0.08, 0.8], [0.14, 0.72], [0.15, 0.55],
      [0.24, 0.42], [0.25, 0.28], [0.2, 0]];
    s.moveTo(...o[0]);
    for (const p of o.slice(1)) s.lineTo(...p);
    for (const k of [-1, 1]) {
      const h = new T.Path();
      h.moveTo(k * 0.03, 0.57);
      h.lineTo(k * 0.09, 0.57);
      h.lineTo(k * 0.09, 0.65);
      h.lineTo(k * 0.03, 0.65);
      s.holes.push(h);
    }
    const g = new T.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 });
    g.rotateY(Math.PI / 2);
    B.push([g, 0x1c1e21, [x - 0.27, y + 0.02, z], [0, 0, 0.2]], [rb(0.5, 0.13, 0.44, 0.05), 0x222427, [x + 0.02, y, z], [0, 0, 0.06]],
      [rb(0.02, 0.4, 0.26, 0.01), 0x33373c, [x - 0.225, y + 0.28, z], [0, 0, 0.2]]);
    for (const k of [-1, 1]) {
      B.push([rb(0.46, 0.2, 0.06, 0.028), 0x1c1e21, [x + 0.02, y + 0.05, z + k * 0.22], [0, 0, 0.1]], [rb(0.13, 0.4, 0.05, 0.022), 0x1c1e21,
        [x - 0.2, y + 0.3, z + k * 0.23], [0, 0, 0.2]]);
      B.push(bar([x - 0.35, y + 0.6, z + k * 0.06], [x - 0.42, y + 0.45, z + k * 0.09], 0.014, 0x0c0d0e, 5));
    }
  }
  function volante(x, y) {
    const g = new T.Group(), P = [[new T.TorusGeometry(0.165, 0.017, 8, 26), NEG], [cil(0.045, 0.03, 14), ACE, [0, 0, 0], MZ]];
    for (const a of [0, Math.PI, -Math.PI / 2]) P.push([new T.BoxGeometry(0.16, 0.03, 0.012), ACE, [Math.cos(a) * 0.08, Math.sin(a) * 0.08, 0], [0, 0, a]]);
    const m = new T.Mesh(mergeParts(P), mS);
    g.add(m);
    g.position.set(x, y, -0.36);
    g.rotation.set(0, -Math.PI / 2, 0);
    g.rotateX(0.42);
    return [g, m];
  }
  // un faro redondo que mira hacia delante; con rejilla en el negro
  function faro(B, S, x, y, z, r, rej) {
    B.push([cil(r * 1.08, r * 0.9, 22), NEG, [x - r * 0.45, y, z], MX], [new T.SphereGeometry(r * 1.02, 14, 10), NEG, [x - r * 0.6, y, z], [0, 0, 0], [0.8, 1, 1]]);
    S.push([new T.TorusGeometry(r, r * 0.1, 8, 26), rej ? 0x2a2d30 : 0xd5d9dc, [x + r * 0.05, y, z], [0, Math.PI / 2, 0]], [new T.SphereGeometry(r * 0.96, 18, 12),
      0xf3f6f4, [x, y, z], [0, 0, 0], [0.25, 1, 1]]);
    if (rej) for (const k of [-0.5, 0, 0.5]) {
      const l = r * Math.sqrt(1 - k * k) * 0.98;
      B.push(bar([x + r * 0.27, y + k * r, z - l], [x + r * 0.27, y + k * r, z + l], 0.004, NEG, 4), bar([x + r * 0.27, y - l, z + k * r], [x + r * 0.27, y + l,
        z + k * r], 0.004, NEG, 4));
    }
  }
  function motor(B, x, y) {   // lo que asoma por detrás: bloque, culata, admisión, poleas y manguitos
    B.push([rb(0.5, 0.34, 0.5, 0.04), 0x3a3e42, [x, y, 0]], [rb(0.36, 0.16, 0.42, 0.03), 0x565b60, [x + 0.02, y + 0.24, 0]], [rb(0.3, 0.05, 0.36, 0.02), 0x1b1d20,
      [x + 0.02, y + 0.35, 0]], [cil(0.09, 0.05, 18), 0x26292c, [x + 0.05, y, 0.28], MZ], [cil(0.055, 0.06, 16), 0x26292c, [x - 0.12, y + 0.16, 0.28], MZ],
    [cil(0.06, 0.26, 14), 0x202225, [x + 0.1, y + 0.45, 0.16], [0, 0, 0.5]]);
    for (const z of [-0.13, 0, 0.13]) B.push(tubo([[x + 0.18, y + 0.24, z], [x + 0.32, y + 0.34, z], [x + 0.26, y + 0.46, z]], 0.026, 0x8c9297, 6));
    B.push(tubo([[x, y + 0.36, -0.2], [x - 0.2, y + 0.42, -0.1], [x - 0.24, y + 0.2, 0.2]], 0.018, 0xb02218, 5), tubo([[x + 0.1, y + 0.36, 0.1], [x + 0.3, y + 0.6,
      0.05], [x + 0.36, y + 0.5, -0.2]], 0.024, 0x111214, 6));
  }
  const lienzo = (w, h, f) => canvasTex(w, h, (c, a, b) => {
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    f(c, a, b);
  });
  const calca = (w, h, f) => MAT(0xffffff, 0.75, 0, { map: lienzo(w, h, (c, a, b) => {
    c.clearRect(0, 0, a, b);
    f(c, a, b);
  }), transparent: true, polygonOffset: true, polygonOffsetFactor: -3 });
  // el emblema del morado: un escudo claro con una serpiente de mar
  function escudo(c, x, y, k) {
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    c.beginPath();
    c.moveTo(-50, -56);
    c.quadraticCurveTo(0, -72, 50, -56);
    c.quadraticCurveTo(54, 20, 0, 68);
    c.quadraticCurveTo(-54, 20, -50, -56);
    c.fillStyle = '#e9e3d8';
    c.fill();
    c.strokeStyle = '#a03a4c';
    c.lineWidth = 4;
    c.stroke();
    c.strokeStyle = c.fillStyle = '#1b1a22';
    c.lineCap = 'round';
    c.lineWidth = 11;
    c.beginPath();
    c.moveTo(16, -34);
    c.bezierCurveTo(-34, -40, -30, -6, 2, -4);
    c.bezierCurveTo(34, 0, 26, 32, -4, 26);
    c.stroke();
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(-4, 26);
    c.quadraticCurveTo(-16, 36, 0, 50);
    c.stroke();
    c.beginPath();
    c.moveTo(8, -46);
    c.lineTo(36, -36);
    c.lineTo(12, -24);
    c.fill();
    for (const [a, b] of [[-24, -26], [-22, -14], [24, 6], [22, 20]]) {   // las aletas del lomo
      c.beginPath();
      c.moveTo(a, b - 6);
      c.lineTo(a + Math.sign(a) * 13, b);
      c.lineTo(a, b + 6);
      c.fill();
    }
    c.restore();
  }
  // el del negro: un cangrejo de frente, con las dos pinzas arriba
  function cangrejo(c, x, y, k) {
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    c.fillStyle = c.strokeStyle = '#1a1b1d';
    c.lineWidth = 8;
    c.beginPath();
    c.ellipse(0, 10, 34, 20, 0, 0, TAU);
    c.fill();
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(s * 26, 2);
      c.quadraticCurveTo(s * 56, -6, s * 46, -34);
      c.stroke();
      c.beginPath();
      c.arc(s * 42, -40, 15, -0.9, 3.9);
      c.fill();
      for (const q of [0, 1, 2]) {
        c.beginPath();
        c.moveTo(s * (12 + q * 10), 22);
        c.lineTo(s * (20 + q * 14), 40);
        c.stroke();
      }
    }
    c.restore();
  }
  const tela = (c, w, h, col, n) => {
    c.fillStyle = col;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      c.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${Math.random() * 0.06})`;
      c.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 7, 1.5);
    }
  };
  const retrovisor = (B, x, y, z, s, cuadro) => {
    B.push(bar([x, y - 0.12, z - s * 0.15], [x - 0.01, y, z], 0.009, NEG, 5), cuadro ? [rb(0.05, 0.19, 0.12, 0.02), NEG, [x, y + 0.05, z]] :
      [new T.SphereGeometry(0.1, 14, 10), NEG, [x, y + 0.04, z], [0, 0, 0], [0.36, 0.62, 1]]);
  };
  const HE = {};

  // =====================================================================================
  //  EL MORADO
  // =====================================================================================
  function morado() {
    if (HE.a) return HE.a;
    const B = [], S = [], MO = 0x4b475a, TU = 0x37343f, LO = 0x55506a;
    for (const s of [-1, 1]) {
      // la jaula, forrada de lona
      B.push(bar([0.6, 0.84, s * 0.55], [0.24, 1.6, s * 0.47], 0.047, TU, 10), bar([0.24, 1.6, s * 0.47], [-0.66, 1.62, s * 0.47], 0.05, TU, 10));
      B.push(bar([-0.66, 1.62, s * 0.47], [-0.66, 0.42, s * 0.56], 0.045, TU, 10), bar([-0.66, 1.6, s * 0.47], [-1.12, 0.92, s * 0.42], 0.03, NEG));
      B.push([new T.SphereGeometry(0.052, 10, 8), TU, [0.24, 1.6, s * 0.47]], [new T.SphereGeometry(0.052, 10, 8), TU, [-0.66, 1.62, s * 0.47]]);
      B.push(bar([0.7, 0.4, s * 0.52], [0.6, 0.86, s * 0.55], 0.024, NEG), bar([-1.12, 0.92, s * 0.42], [-1.4, 0.84, s * 0.38], 0.024, NEG));
      // los largueros y el fondo de los pies
      B.push(bar([1.3, 0.34, s * 0.24], [0.7, 0.32, s * 0.5], 0.024, NEG), bar([0.7, 0.32, s * 0.5], [-0.7, 0.32, s * 0.56], 0.026, NEG),
        bar([-0.7, 0.32, s * 0.56], [-1.35, 0.42, s * 0.36], 0.024, NEG), bar([-1.35, 0.42, s * 0.36], [-1.4, 0.84, s * 0.38], 0.024, NEG));
      B.push(bar([1.18, 0.66, s * 0.22], [1.3, 0.34, s * 0.24], 0.022, NEG), bar([0.98, 0.76, s * 0.3], [0.98, 0.76, s * 0.56], 0.02, NEG));
      // el costado de lona, con su dobladillo
      const f = por([[-0.66, 0.64], [-0.2, 0.58], [0.3, 0.6], [0.62, 0.76]]), X = Array.from({ length: 13 }, (_, i) => lerp(-0.66, 0.62, i / 12));
      B.push([piel(X.map((x, i) => [0, 0.35, 0.7, 1].map(k => [x, lerp(0.31 + 0.07 * smooth(0.3, 0.62, x), f(x), k),
        s * (0.575 + 0.018 * Math.sin(k * 3.1) + 0.006 * Math.sin(i * 1.9 + k * 4))]))), LO]);
      B.push(tubo(X.filter((_, i) => i % 3 === 0).map(x => [x, f(x) + 0.004, s * 0.578]), 0.017, TU, 6));
      // las aletas grandes de detrás
      B.push([piel(Array.from({ length: 12 }, (_, i) => {
        const a = lerp(0.35, 2.75, i / 11);
        return [-1, -0.8, 0, 0.8, 1].map(k => {
          const r = 0.47 - (Math.abs(k) === 1 ? 0.03 : 0);
          return [-1.05 + Math.cos(a) * r, 0.35 + Math.sin(a) * r, s * 0.7 + k * 0.17];
        });
      })), 0x25272a], bar([-1.05, 0.81, s * 0.6], [-1.05, 0.72, s * 0.36], 0.014, NEG, 5));
      faro(B, S, 1.08, 0.83, s * 0.53, 0.105);
      S.push([rb(0.05, 0.055, 0.12, 0.02), 0xf0921e, [1.04, 0.74, s * 0.69]], [rb(0.05, 0.1, 0.17, 0.02), 0xc01a16, [-1.44, 0.8, s * 0.5]],
        [new T.SphereGeometry(0.042, 10, 8), 0xf0921e, [-1.44, 0.82, s * 0.63]]);
      B.push(bar([-1.4, 0.8, s * 0.36], [-1.42, 0.8, s * 0.64], 0.014, NEG, 5));
      retrovisor(B, 0.5, 1.02, s * 0.76, s);
    }
    for (const [x, y, z] of [[0.24, 1.61, 0.47], [-0.66, 1.62, 0.47]]) B.push(bar([x, y, -z], [x, y, z], 0.045, TU, 9));
    for (const [x, y, z] of [[0.62, 0.86, 0.55], [-0.66, 1.1, 0.51], [-1.4, 0.84, 0.38], [-1.12, 0.92, 0.42], [1.3, 0.34, 0.24]]) {
      B.push(bar([x, y, -z], [x, y, z], 0.022, NEG));
    }
    // techo de lona, un poco hundido entre los tubos
    B.push([piel(Array.from({ length: 7 }, (_, i) => Array.from({ length: 7 }, (_, j) => {
      const u = i / 6, v = j / 6;
      return [lerp(0.24, -0.66, u), 1.655 - 0.035 * Math.sin(u * 3.14) * Math.sin(v * 3.14), lerp(-0.49, 0.49, v)];
    }))), MO]);
    // red de detrás de los asientos, barra de luces y suelo
    for (let i = 0; i < 7; i++) {
      B.push(bar([-0.67, 1.14 + i * 0.066, -0.44], [-0.67, 1.14 + i * 0.066, 0.44], 0.004, 0x0d0e10, 4));
      B.push(bar([-0.67, 1.12, -0.42 + i * 0.14], [-0.67, 1.58, -0.42 + i * 0.14], 0.004, 0x0d0e10, 4));
    }
    B.push([rb(0.09, 0.1, 0.72, 0.02), NEG, [0.3, 1.72, 0]], [rb(1.95, 0.04, 0.84, 0.015), 0x1d1f22, [0.0, 0.3, 0]], [rb(0.05, 0.4, 0.9, 0.02), 0x202225, [-0.6, 0.6, 0]]);
    S.push([rb(0.012, 0.07, 0.68, 0.005), 0xf4f7f5, [0.348, 1.72, 0]]);
    for (let i = 0; i < 11; i++) B.push([new T.BoxGeometry(0.004, 0.07, 0.006), 0x8d9397, [0.356, 1.72, -0.3 + i * 0.06]]);
    baquet(B, -0.18, 0.5, -0.36);
    baquet(B, -0.18, 0.5, 0.36);
    B.push([rb(0.12, 0.16, 0.9, 0.04), NEG, [0.56, 0.86, 0]], bar([0.24, 0.8, -0.36], [0.54, 0.76, -0.36], 0.02, NEG), bar([0.42, 0.98, 0.2], [0.42, 0.98, 0.52], 0.014, NEG, 6),
      bar([0.05, 0.36, 0], [0.09, 0.66, 0], 0.012, ACE, 5), [new T.SphereGeometry(0.03, 10, 8), NEG, [0.09, 0.68, 0]]);
    motor(B, -1.0, 0.6);
    B.push([rb(0.09, 0.4, 0.62, 0.02), 0x15171a, [-0.76, 0.92, 0]], bar([-1.42, 1.0, -0.3], [-1.42, 1.0, 0.3], 0.018, NEG));
    S.push([cil(0.062, 0.17, 16), 0xf0eee4, [-0.98, 1.24, -0.2]], [cil(0.064, 0.07, 16), 0xe08a1c, [-0.98, 1.17, -0.2]], [rb(0.012, 0.11, 0.4, 0.004), 0xf1f2ee, [-1.46, 0.6, 0]]);
    B.push(tubo([[-1.0, 0.5, -0.2], [-1.24, 0.48, -0.34], [-1.42, 0.62, -0.3]], 0.034, 0x83888c, 9), [cil(0.062, 0.34, 16), 0x9ba0a4, [-1.32, 0.68, -0.3], MX],
      [cil(0.036, 0.1, 14), 0x6b7074, [-1.53, 0.68, -0.3], MX], [cil(0.028, 0.102, 14), 0x050505, [-1.532, 0.68, -0.3], MX]);
    // el capó de lona: baja hacia el morro y cae por delante en pico
    const an = por([[0.55, 0.55], [0.95, 0.5], [1.22, 0.36], [1.4, 0.22]]), al = por([[0.55, 0.95], [0.9, 0.9], [1.18, 0.76], [1.32, 0.6], [1.4, 0.26]]);
    const XS = [0.55, 0.66, 0.78, 0.9, 1.02, 1.12, 1.2, 1.27, 1.33, 1.37, 1.4], capo = piel(XS.map((x, i) => Array.from({ length: 13 }, (_, j) => {
      const v = (j / 12) * 2 - 1, e = Math.abs(v), k = smooth(0.62, 1, e);
      return [x, al(x) + 0.03 * (1 - e * e) - 0.34 * (1 - smooth(1.12, 1.34, x)) * k * k + 0.16 * e * smooth(1.24, 1.4, x) + 0.008 * Math.sin(i * 1.7 + j * 2.3), v * an(x) * (1 + 0.04 * k)];
    })), (q, i, j) => [i / 10, 1 - j / 12]);
    HE.a = { B: mergeParts(B), S: mergeParts(S), R: [rueda(0.31, 0.2, 5), rueda(0.35, 0.3, 8)], piel: [[capo, lienzo(512, 512, (c, w, h) => {
      tela(c, w, h, '#5b5670', 5200);
      c.strokeStyle = 'rgba(20,16,36,.35)';
      c.lineWidth = 3;
      for (const x of [205, 330]) {
        c.beginPath();
        c.moveTo(x, 0);
        c.lineTo(x, h);
        c.stroke();
      }
      c.translate(200, h / 2);
      c.rotate(Math.PI / 2);
      c.scale(0.62, 1);
      escudo(c, 0, 0, 1.15);
    }), 0.92, 0]] };
    return HE.a;
  }

  // =====================================================================================
  //  EL NEGRO Y AMARILLO
  // =====================================================================================
  function negro() {
    if (HE.b) return HE.b;
    const B = [], S = [], TU = 0x1a1c1f, AMA = 0xf2cf12, TIE = 0x5b564c;
    for (const s of [-1, 1]) {
      // la jaula: del morro al techo de una sola curva y del techo a la cola
      B.push(tubo([[1.36, 0.74, s * 0.34], [1.2, 0.84, s * 0.56], [0.72, 0.99, s * 0.6], [0.36, 1.32, s * 0.53], [0.02, 1.62, s * 0.46], [-0.5, 1.7, s * 0.44],
        [-0.86, 1.6, s * 0.44], [-1.2, 1.2, s * 0.44], [-1.36, 0.92, s * 0.42]], 0.026, TU, 9));
      B.push(bar([-0.52, 1.7, s * 0.44], [-0.62, 0.4, s * 0.58], 0.026, TU), bar([0.72, 0.98, s * 0.6], [0.62, 0.38, s * 0.56], 0.026, TU));
      B.push(tubo([[0.62, 0.4, s * 0.57], [0.1, 0.62, s * 0.66], [-0.62, 0.9, s * 0.6], [-1.36, 0.92, s * 0.42]], 0.024, TU));
      B.push(tubo([[0.7, 0.86, s * 0.6], [0.16, 0.6, s * 0.67], [-0.58, 0.42, s * 0.6]], 0.024, TU));
      B.push(bar([1.36, 0.42, s * 0.22], [0.62, 0.36, s * 0.56], 0.026, TU), bar([0.62, 0.36, s * 0.56], [-0.62, 0.36, s * 0.58], 0.028, 0x8f8a7c),
        bar([-0.62, 0.36, s * 0.58], [-1.36, 0.44, s * 0.38], 0.026, TU), bar([-1.36, 0.44, s * 0.38], [-1.36, 0.92, s * 0.42], 0.024, TU),
        bar([1.36, 0.42, s * 0.22], [1.36, 0.74, s * 0.34], 0.024, TU));
      // el costado de chapa
      B.push([piel([0.6, 0.3, 0, -0.3, -0.6].map((x, i) => [0, 0.5, 1].map(k => [x, lerp(0.36, [0.5, 0.58, 0.66, 0.76, 0.86][i], k),
        s * (0.565 + 0.02 * Math.sin(k * 3))]))), TIE]);
      // las aletas de delante, con su franja
      for (const [w, c, d] of [[0.3, 0x15171a, 0], [0.07, AMA, 0.006]]) B.push([piel(Array.from({ length: 9 }, (_, i) => {
        const a = lerp(0.5, 2.3, i / 8);
        return [-0.5, 0.5].map(k => [1.12 + Math.cos(a) * (0.47 + d), 0.4 + Math.sin(a) * (0.47 + d), s * (0.76 + (c === AMA ? 0.09 : 0)) + k * w]);
      })), c]);
      B.push(bar([1.12, 0.87, s * 0.7], [1.1, 0.8, s * 0.56], 0.014, NEG, 5));
      faro(B, S, 1.42, 0.6, s * 0.4, 0.11, true);
      faro(B, S, 0.84, 1.09, s * 0.52, 0.05);
      B.push(bar([1.36, 0.66, s * 0.32], [1.36, 0.6, s * 0.4], 0.016, TU, 6));
      retrovisor(B, 0.6, 1.2, s * 0.74, s, true);
      S.push([rb(0.06, 0.15, 0.15, 0.02), 0xe0211a, [-1.42, 1.0, s * 0.5]], [rb(0.02, 0.04, 0.12, 0.006), 0xf0921e, [-1.44, 0.56, s * 0.34]]);
      B.push([rb(0.05, 0.19, 0.19, 0.02), NEG, [-1.39, 1.0, s * 0.5]], bar([-1.36, 0.92, s * 0.42], [-1.38, 1.0, s * 0.5], 0.016, TU, 6));
    }
    for (const [x, y, z] of [[1.36, 0.74, 0.34], [1.36, 0.42, 0.22], [0.02, 1.62, 0.46], [-0.5, 1.7, 0.44], [-0.86, 1.6, 0.44], [-1.36, 0.92, 0.42], [-1.36, 0.44, 0.38],
      [0.72, 0.96, 0.6], [-1.24, 1.13, 0.44]]) B.push(bar([x, y, -z], [x, y, z], 0.024, TU));
    B.push(bar([1.36, 0.42, -0.16], [1.36, 0.74, -0.22], 0.02, TU), bar([1.36, 0.42, 0.16], [1.36, 0.74, 0.22], 0.02, TU),
      [rb(0.02, 0.26, 0.04, 0.008), 0xc3202a, [1.4, 0.5, 0.05], [0.1, 0, 0]]);   // la correa roja de remolque
    B.push([rb(2.0, 0.04, 0.9, 0.015), 0x232528, [-0.02, 0.34, 0]], [rb(0.05, 0.42, 0.96, 0.02), 0x1b1d20, [-0.58, 0.62, 0]]);
    baquet(B, -0.18, 0.54, -0.36);
    baquet(B, -0.18, 0.54, 0.36);
    // el radiador, de pie entre los asientos y el motor
    B.push([rb(0.1, 0.52, 0.6, 0.02), 0x121315, [-0.66, 1.28, 0]]);
    for (let i = 0; i < 13; i++) B.push([new T.BoxGeometry(0.012, 0.44, 0.012), 0x34373a, [-0.605, 1.28, -0.25 + i * 0.0417]]);
    B.push([rb(0.16, 0.16, 0.94, 0.05), NEG, [0.66, 0.92, 0]], bar([0.26, 0.84, -0.36], [0.62, 0.8, -0.36], 0.02, NEG), bar([0.05, 0.38, 0], [0.09, 0.7, 0], 0.012, ACE, 5),
      [new T.SphereGeometry(0.03, 10, 8), 0xc3202a, [0.09, 0.72, 0]]);
    motor(B, -1.0, 0.66);
    S.push([rb(0.012, 0.11, 0.5, 0.004), 0xf1f2ee, [-1.45, 0.7, 0]], [cil(0.05, 0.2, 14), 0xc9cdd0, [-0.84, 1.3, 0.38]]);
    B.push([rb(0.02, 0.16, 0.56, 0.008), 0x232528, [-1.435, 0.7, 0]]);
    // el escape: sale del motor y asoma por la izquierda, justo debajo del piloto
    B.push(tubo([[-0.98, 0.62, -0.22], [-1.08, 0.7, -0.42], [-1.24, 0.82, -0.56]], 0.038, 0x6b5a4a, 10), [cil(0.072, 0.3, 18), 0x54585c, [-1.3, 0.83, -0.58], MX],
      [cil(0.05, 0.14, 18), 0x7a6350, [-1.5, 0.83, -0.58], MX], [cil(0.041, 0.142, 18), 0x040404, [-1.503, 0.83, -0.58], MX]);
    B.push(bar([-0.76, 1.64, 0], [-1.06, 1.5, 0], 0.03, TU));   // donde se atornilla la de repuesto
    // el capó en cuña y el techo, con su dibujo
    const an = por([[0.52, 0.6], [0.9, 0.6], [1.2, 0.5], [1.42, 0.3]]), al = por([[0.52, 1.06], [0.9, 1.0], [1.2, 0.86], [1.42, 0.72]]);
    const capo = piel(Array.from({ length: 12 }, (_, i) => Array.from({ length: 21 }, (_, j) => {
      const x = lerp(0.52, 1.42, i / 11), v = (j / 20) * 2 - 1, e = Math.abs(v);
      return [x - 0.05 * e * smooth(1.2, 1.42, x), al(x) + 0.05 * (1 - smooth(0.2, 0.5, e)) - 0.05 * smooth(0.45, 0.6, e) - 0.16 * smooth(0.86, 1, e), v * an(x)];
    })), (q, i, j) => [i / 11, 1 - j / 20]);
    const techo = piel(Array.from({ length: 9 }, (_, i) => Array.from({ length: 21 }, (_, j) => {
      const u = i / 8, v = (j / 20) * 2 - 1, e = Math.abs(v);
      return [lerp(0.16 + 0.12 * (1 - e * e), -0.56, u), lerp(1.63, 1.735, Math.sin(u * 1.5)) + 0.045 * (1 - smooth(0.3, 0.42, e)) - 0.05 * e ** 4, v * 0.5];
    })), (q, i, j) => [i / 8, 1 - j / 20]);
    const rayas = (c, y) => {
      for (let i = 0; i < 4; i++) {
        c.save();
        c.translate(150 + i * 44, y);
        c.transform(1, 0, y < 256 ? 0.5 : -0.5, 1, 0, 0);
        c.fillRect(0, -5, 28, 10);
        c.restore();
      }
    };
    HE.b = { B: mergeParts(B), S: mergeParts(S), R: [rueda(0.36, 0.25, 8), rueda(0.37, 0.31, 8)], rep: [-0.98, 1.76, 0], piel: [[capo, lienzo(512, 512, (c, w, h) => {
      tela(c, w, h, '#111214', 900);
      c.fillStyle = '#f4d012';   // la uve: nace a los lados del salpicadero y se junta en el morro
      c.beginPath();
      for (const [x, y] of [[40, 84], [500, 222], [500, 290], [40, 428], [120, 344], [330, 256], [120, 168]]) c.lineTo(x, y);
      c.fill();
      rayas(c, 56);
      rayas(c, 456);
    }), 0.28, 0.6], [techo, lienzo(512, 512, (c, w, h) => {
      tela(c, w, h, '#111214', 900);
      c.fillStyle = '#f4d012';
      c.beginPath();
      for (const [x, y] of [[0, 150], [w, 176], [w, 336], [0, 362]]) c.lineTo(x, y);
      c.fill();
      c.save();
      c.translate(190, h / 2);
      c.rotate(Math.PI / 2);
      cangrejo(c, 0, 0, 1);
      c.restore();
      c.fillStyle = '#f4d012';
      rayas(c, 74);
      rayas(c, 438);
    }), 0.28, 0.6]] };
    return HE.b;
  }

  // =====================================================================================
  //  LAS PIEZAS QUE SE MUEVEN
  // =====================================================================================
  // el barro se pega de abajo arriba: uLodo va de 0 a 1 y es de cada buggy
  function embarra(m, u) {
    m.onBeforeCompile = sh => {
      sh.uniforms.uLodo = u;
      sh.uniforms.tNoise = U.tNoise;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLo;').replace('#include <begin_vertex>',
        '#include <begin_vertex>\n vLo = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLo; uniform float uLodo; uniform sampler2D tNoise; float gLo;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          float l1 = texture2D(tNoise, vLo.xz * 0.9 + vLo.y * 0.7).r, l2 = texture2D(tNoise, vLo.xy * 3.1 + vLo.z * 2.3).r;
          gLo = smoothstep(0.5, 0.62, (l1 * 0.55 + l2 * 0.45) + uLodo * 1.05 - 0.42 - vLo.y * 0.32) * step(0.01, uLodo);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.115, 0.066, 0.036) * (0.7 + 0.6 * l2), gLo * 0.93);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.55, gLo);');
    };
    m.customProgramCacheKey = () => 'lodo';
    return m;
  }
  const muelleG = (() => {   // de 0 a 1 a lo largo de Y
    const P = [], n = 7;
    for (let i = 0; i <= n * 10; i++) {
      const a = (i / 10) * TAU;
      P.push(V3(Math.cos(a) * 0.05, 0.08 + (0.8 * i) / (n * 10), Math.sin(a) * 0.05));
    }
    return new T.TubeGeometry(new T.CatmullRomCurve3(P), n * (NM ? 10 : 14), 0.0125, 5);
  })();
  const brazoG = mergeParts([bar([-0.13, 0, 0], [0, 1, 0], 0.016, 0x24272b, 6), bar([0.13, 0, 0], [0, 1, 0], 0.016, 0x24272b, 6)]);
  const cuerpoG = mergeParts([[new T.CylinderGeometry(0.022, 0.022, 0.55, 8), 0xc9cdd0, [0, 0.28, 0]], [new T.CylinderGeometry(0.036, 0.036, 0.42, 10), 0x2a2d31,
    [0, 0.72, 0]], [new T.CylinderGeometry(0.06, 0.06, 0.03, 12), 0xb9bec2, [0, 0.9, 0]], [new T.CylinderGeometry(0.056, 0.056, 0.03, 12), 0xb9bec2, [0, 0.07, 0]]]);
  const fuegoT = lienzo(128, 64, (c, w, h) => {   // la llama, de la boca del tubo (izquierda) a la punta
    c.clearRect(0, 0, w, h);
    for (const [l, a, col] of [[124, 27, '255,86,10'], [92, 20, '255,170,30'], [52, 13, '255,244,190'], [26, 9, '150,190,255']]) {
      const g = c.createLinearGradient(0, 0, l, 0);
      g.addColorStop(0, `rgba(${col},.95)`);
      g.addColorStop(0.55, `rgba(${col},.6)`);
      g.addColorStop(1, `rgba(${col},0)`);
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(0, h / 2 - a * 0.35);
      c.quadraticCurveTo(l * 0.35, h / 2 - a, l, h / 2);
      c.quadraticCurveTo(l * 0.35, h / 2 + a, 0, h / 2 + a * 0.35);
      c.fill();
    }
  });
  const V1 = V3(), V2 = V3(), V4 = V3();
  const entre = (o, ax, ay, az, bx, by, bz) => {   // de a hasta b, estirando la pieza a lo largo de su eje Y
    V2.set(bx - ax, by - ay, bz - az);
    const l = V2.length();
    o.position.copy(V1.set(ax, ay, az));
    o.quaternion.setFromUnitVectors(UP, V2.multiplyScalar(1 / l));
    o.scale.set(1, l, 1);
  };
  // ej: ejes · vi: a qué lado va cada rueda · ru: radios · sop: enganche alto del amortiguador · mu: color del muelle · esc: boca del escape
  const FI = [
    { mod: morado, ej: [1.02, -1.05], vi: [0.7, 0.7], ru: [0.31, 0.35], sop: [[0.98, 0.76, 0.43], [-1.12, 0.92, 0.42]], mu: 0xf26a1b, esc: [-1.58, 0.68, -0.3], ff: 1 },
    { mod: negro, ej: [1.12, -1.1], vi: [0.76, 0.76], ru: [0.36, 0.37], sop: [[1.0, 0.9, 0.44], [-1.16, 1.0, 0.44]], mu: 0xd0202c, esc: [-1.57, 0.83, -0.58], ff: 1 },
  ];
  const plano = (g, m, w, h, x, y, z, ry) => {
    const o = new T.Mesh(new T.PlaneGeometry(w, h), m);
    o.position.set(x, y, z);
    o.rotation.y = ry;
    g.add(o);
  };
  function haz(k, c) {
    const F = FI[k], M = F.mod(), g = new T.Group(), b = new T.Group(), u = { value: 0 }, dos = { side: T.DoubleSide };
    const mB = embarra(MAT(0xffffff, 0.7, 0.06, { vertexColors: true, ...dos }), u), mm = MAT(F.mu, 0.35, 0.2);
    g.add(b);
    const pon = (G, m) => {
      const o = new T.Mesh(G, m);
      o.castShadow = o.receiveShadow = true;
      b.add(o);
      return o;
    };
    pon(M.B, mB);
    pon(M.S, embarra(MAT(0xffffff, 0.2, 0.3, { vertexColors: true }), u));
    for (const [G, map, ro, cc] of M.piel) {
      pon(G, embarra(cc ? new T.MeshPhysicalMaterial({ map, roughness: ro, clearcoat: cc, clearcoatRoughness: 0.15, ...dos }) : MAT(0xffffff, ro, 0, { map, ...dos }), u));
    }
    if (M.rep) {
      const o = pon(M.R[0], mB);
      o.position.set(...M.rep);
      o.quaternion.setFromUnitVectors(V3(0, 0, 1), V3(-0.42, 0.9, 0).normalize());
    }
    const [vo, vm] = volante(k ? 0.24 : 0.22, k ? 0.83 : 0.79);
    b.add(vo);
    for (const s of [-1, 1]) {
      const ry = s > 0 ? 0 : Math.PI;
      if (k) plano(b, HE.nr ||= calca(256, 64, (q, w, h) => {
        q.fillStyle = '#f4d012';
        q.font = 'italic 900 52px Arial';
        q.fillText('CRANC', w / 2, h / 2 + 3);
      }), 0.34, 0.085, -0.3, 0.56, s * 0.596, ry);
      else plano(b, HE.nm ||= calca(512, 128, (q, w, h) => {
        escudo(q, 60, h / 2, 0.82);
        q.fillStyle = '#e9e3ee';
        q.font = 'italic 700 74px "Brush Script MT", "Segoe Script", cursive';
        q.fillText('Serpentti', 300, h / 2 + 4, 370);
      }), 0.8, 0.2, 0.0, 0.46, s * 0.612, ry);
    }
    plano(b, HE.pl ||= calca(256, 64, (q, w, h) => {
      q.fillStyle = '#16181a';
      q.font = '900 46px Arial';
      q.fillText('BUGGY', w / 2, h / 2 + 3);
    }), 0.34, 0.085, k ? -1.458 : -1.468, k ? 0.7 : 0.6, 0, -Math.PI / 2);
    // las ruedas y lo que las sujeta
    const ruedas = [[0, -1], [0, 1], [1, -1], [1, 1]].map(([e, s]) => {
      const p = new T.Group(), o = new T.Mesh(M.R[e], mB), z = s * F.vi[e];
      o.castShadow = true;
      p.add(o);
      p.position.set(F.ej[e], F.ru[e], z);
      g.add(p);
      const ti = [0, 1, 2, 3].map(i => {
        const q = new T.Mesh(i < 2 ? brazoG : i === 2 ? muelleG : cuerpoG, i === 2 ? mm : mB);
        q.castShadow = i > 1;
        g.add(q);
        return q;
      });
      return { p, o, e, s, z, ti, y: 0 };
    });
    // el fuego: dos hojas cruzadas en la boca del tubo
    const fm = new T.MeshBasicMaterial({ map: fuegoT, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false });
    const fu = new T.Group();
    for (const r of [0, Math.PI / 2]) {
      const q = new T.PlaneGeometry(1, 0.42);
      q.translate(0.5, 0, 0);
      q.rotateX(r);
      q.rotateY(Math.PI);
      fu.add(new T.Mesh(q, fm));
    }
    fu.position.set(...F.esc);
    fu.visible = false;
    b.add(fu);
    scene.add(g);
    function dress(st, spin) {
      const A = c.bu, bb = A ? A.b : 0, pi = A ? A.pi : 0;
      b.position.y = bb;
      b.rotation.z = pi;
      vm.rotation.z = -st * 3;
      for (const w of ruedas) {
        // cada rueda busca el suelo que tiene debajo: en el aire cuelga y al pisar un bache se mete
        const x = F.ej[w.e], r = F.ru[w.e], S = F.sop[w.e];
        V4.set(x, 0, w.z).applyQuaternion(g.quaternion).add(g.position);
        w.y = lerp(w.y, clamp(groundH(V4.x, V4.z) - V4.y, -0.17, 0.13), 0.45);
        w.p.position.y = r + w.y;
        w.p.rotation.y = w.e ? 0 : -st;
        w.o.rotation.z = -spin * (c.K.r / r);
        const zi = w.s * 0.26, zo = w.z - w.s * 0.12, yr = r + w.y, dy = bb + x * pi;
        entre(w.ti[0], x, 0.36 + dy, zi, x, yr - 0.05, zo);
        entre(w.ti[1], x, 0.52 + dy, zi, x, yr + 0.09, zo);
        entre(w.ti[2], x, yr - 0.02, zo - w.s * 0.07, S[0], S[1] + dy, w.s * S[2]);
        for (const q of ['position', 'quaternion', 'scale']) w.ti[3][q].copy(w.ti[2][q]);
      }
    }
    return { g, b, wheels: ruedas.map(w => w.p), fu, u, vm, dress };
  }
  return { haz, FI, lienzo, piel };
})();
