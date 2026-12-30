'use strict';
// =====================================================================================
//  EL ALTO HORNO DE 1965, lo que se ve. Está hecho mirando fotos de archivo del horno n.º 2 del puerto, sin nombres de empresas.
//  Es una escena aparte (sc), como el fondo del mar: mientras estás dentro se dibuja esta y no la playa. Se construye la primera vez que se entra.
//  Medidas en metros desde el centro del horno: +Z hacia la puerta, -X hacia el tren del mineral, +X hacia las estufas del aire.
//  O es dónde cae ese centro en el mundo: muy lejos, tierra adentro. Así quien lleve una versión antigua no ve a nadie flotando en la playa.
//  Cómo se juega está en horno.js.
// =====================================================================================
const HORNOM = (() => {
  const O = [2000, 2.2, 2400], ALTO = 28.5, PI = Math.PI;
  // la silueta de la chapa: [radio, altura]. Crisol, etalajes (se abre), vientre y cuba (se cierra hacia arriba)
  const SIL = [[4.7, 0], [4.7, 5], [4.9, 6.6], [6, 10], [6.1, 12], [4.4, 26], [4.4, ALTO]];
  const radio = y => {
    for (let i = 1; i < SIL.length; i++) if (y <= SIL[i][1]) return lerp(SIL[i - 1][0], SIL[i][0], (y - SIL[i - 1][1]) / (SIL[i][1] - SIL[i - 1][1]));
    return SIL[SIL.length - 1][0];
  };
  const VIA_T = -50, VIA_C = 18.2, VIA_E = -18.2, SK0 = [-43, 0.35], SK1 = [-2.6, 39.5], TOLVA = [16, 10, 4], ESTUFA = [26, 34.4, 42.8, 51.2];
  // los caminos del hierro y de la escoria por el suelo: [x, y, z]
  const CANAL = [[0, 1.05, 4.6], [0, 0.5, 6.4], [0, 0.34, 12.6], [0.8, 0.33, 13.4], [15.9, 0.16, 13.4], [16.9, 0.1, 13.4]];
  const CANAL_E = [[-4.4, 1.9, 1.8], [-6, 0.6, 2.7], [-9, 0.4, 4.6], [-15.9, 0.18, 8.4], [-16.9, 0.12, 8.8]];
  // por dónde no se puede andar: cajas [x0, x1, z0, z1] y círculos [x, z, r]
  const CAJAS = [[16, 20.6, -70, 23], [-20.6, -16, -70, 15], [-0.75, 0.75, 4, 14.1], [0, 17, 12.7, 14.1], [-17, -4, 1.4, 3], [-17, -8, 3, 6.4], [-17, -12, 6, 9.4],
    [-53.5, -42.9, -3, 20.5], [-53.5, -47.6, -90, 90], [-46, -40.6, -3.4, 0.9], [32.4, 60, 8, 27], [-37, -22, 34, 45], [-31, -28.2, -2, 2], [-14.6, -12.6, -2, 2], [-38.6, -33.4, -9, -4.2]];
  const CIRC = [[0, 0, 5.2], [3.4, 9.6, 0.8], [-3.4, 9.6, 0.8], ...ESTUFA.map(x => [x, -14, 3.9]), [9, -24, 4.6], [30, -26, 2.4], [46, -26, 2.4], [-13, 7, 0.5], [13, 7, 0.5], [-13, 21, 0.5], [13, 21, 0.5]];
  const LIM = [-56, 60, -31, 47.2];
  function libre(x, z, r = 0.3) {
    if (x < LIM[0] || x > LIM[1] || z < LIM[2] || z > LIM[3]) return false;
    for (const [a, b, c, d] of CAJAS) if (x > a - r && x < b + r && z > c - r && z < d + r) return false;
    for (const [a, b, q] of CIRC) if (Math.hypot(x - a, z - b) < q + r) return false;
    return true;
  }
  const skipEn = s => [lerp(SK0[0], SK1[0], s), lerp(SK0[1], SK1[1], s)];

  let MT = null;
  const LADR = new Set([0x9c6e58, 0x6e5a4e, 0x9a7a62, 0xb79f82, 0x6f5a4e]);
  function mats() {
    if (MT) return MT;
    // la mugre: óxido, chorretones y hollín, pintados por dentro del material según dónde cae cada punto, para que ninguna pieza salga lisa.
    // Los ladrillos, igual: la misma cuenta con otro dibujo
    const mancha = (w, h, n, f) => {
      const t = canvasTex(w, h, c => {
        c.fillStyle = 'rgb(128,128,128)';
        c.fillRect(0, 0, w, h);
        for (let i = 0; i < n; i++) f(c, i, w, h);
      }, { data: true });
      t.wrapS = t.wrapT = T.RepeatWrapping;
      return t;
    };
    const mugre = mancha(512, 512, 760, (c, i, w, h) => {
      const x = Math.random() * w, y = Math.random() * h, q = i % 5, r = q < 2 ? 14 + Math.random() * 60 : 5 + Math.random() * 18, a = 0.05 + Math.random() * 0.16;
      const col = ['118,70,44', '60,56,54', '104,58,36', '176,170,160', '44,40,38'][q], al = q === 2 || q === 4 ? 4.5 : 1;   // los estrechos y largos: chorretones
      for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
        if (x + dx + r < 0 || x + dx - r > w || y + dy + r * al < 0 || y + dy - r * al > h) continue;
        c.setTransform(1, 0, 0, al, x + dx, y + dy);
        const k = c.createRadialGradient(0, 0, 0, 0, 0, r);
        k.addColorStop(0, `rgba(${col},${a * 1.5})`);
        k.addColorStop(0.6, `rgba(${col},${a})`);
        k.addColorStop(1, `rgba(${col},0)`);
        c.fillStyle = k;
        c.fillRect(-r, -r, 2 * r, 2 * r);
      }
      c.setTransform(1, 0, 0, 1, 0, 0);
    });
    const muro = mancha(512, 512, 1, (c, i, w, h) => {
      c.fillStyle = 'rgb(150,142,132)';
      c.fillRect(0, 0, w, h);
      for (let y = 0; y < 32; y++) for (let x = 0; x < 16; x++) {
        const v = 98 + Math.random() * 56, k = Math.random() * 14;
        c.fillStyle = `rgb(${v + k},${v},${v - k * 0.6})`;
        c.fillRect((x + (y % 2 ? 0.5 : 0)) * 32 % w + 1, y * 16 + 1, 29, 13);
        if (y % 2 && x === 15) c.fillRect(1, y * 16 + 1, 13, 13);
      }
      for (let k = 0; k < 40; k++) {
        c.fillStyle = `rgba(50,42,38,${Math.random() * 0.12})`;
        c.fillRect(Math.random() * w, Math.random() * h, 8 + Math.random() * 40, 60 + Math.random() * 200);
      }
    });
    const real = (m, tex, k, clave) => {
      m.onBeforeCompile = s => {
        s.uniforms.tMug = { value: tex };
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPm, vNm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPm = position; vNm = normal;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPm, vNm; uniform sampler2D tMug;').replace('#include <color_fragment>', `#include <color_fragment>
          { vec3 w = pow(abs(normalize(vNm)), vec3(5.0)); w /= w.x + w.y + w.z; vec3 q = vPm * ${k.toFixed(4)};
            vec3 m = texture2D(tMug, q.zy).rgb * w.x + texture2D(tMug, q.xz).rgb * w.y + texture2D(tMug, q.xy).rgb * w.z;
            diffuseColor.rgb *= pow(m * 2.0, vec3(1.7)); }`);
      };
      m.customProgramCacheKey = () => 'horno-' + clave;
      return m;
    };
    return MT = { VC: real(MAT(0xffffff, 0.82, 0.12, { vertexColors: true }), mugre, 0.115, 'mugre'), VL: real(MAT(0xffffff, 0.92, 0, { vertexColors: true }), muro, 0.25, 'muro') };
  }

  // =====================================================================================
  //  LA PORTADA: la salida del muelle hacia la fábrica, como las de los almacenes viejos del puerto. Mira hacia +Z y su suelo es y = 0.
  //  Muro de ladrillo con pilares y cornisa, arco, portón de hierro de corredera a medio abrir y la vía que lo cruza. Al fondo del paso, lo que hay al otro lado
  // =====================================================================================
  const ANCHO = 5.6;   // de medio muro
  function portada(texto, fondo) {
    const { rb, bar } = COCHES, { VC, VL } = mats(), o = new T.Group(), M = [], P = [], LA = 0x9c6e58, PIE = 0xb5ad9d, HI = 0x4c5a52, NE = 0x33302d, CL = 0x8a8478;
    const c = (L, w, h, d, q, x, y, z, rz = 0, ry = 0) => L.push([new T.BoxGeometry(w, h, d), q, [x, y, z], [0, ry, rz]]);
    const A = 2.3, Y0 = 3.5, FL = 0.95, R0 = (A * A + FL * FL) / (2 * FL), CY = Y0 + FL - R0, arco = x => CY + Math.sqrt(R0 * R0 - x * x);   // el hueco y su arco rebajado
    for (const s of [-1, 1]) {
      c(M, ANCHO - A, 5.7, 0.6, LA, s * (ANCHO + A) / 2, 2.85, -0.3);
      for (const x of [A + 0.45, ANCHO - 0.35]) {   // los pilares, con sus piedras
        c(M, 0.8, 6, 0.34, LA, s * x, 3, 0.12);
        c(P, 0.92, 0.7, 0.46, PIE, s * x, 0.35, 0.12);
        c(P, 0.94, 0.2, 0.5, PIE, s * x, 5.95, 0.12);
        for (const y of [1.7, 2.9, 4.1]) c(P, 0.84, 0.26, 0.38, PIE, s * x, y, 0.12);
      }
      c(P, 1.5, 0.45, 0.1, PIE, s * 4.05, 0.22, 0.03);
      // la ventana, con su reja y su dintel
      c(P, 0.96, 1.7, 0.06, 0x1d2426, s * 4.05, 2.75, 0.02);
      for (const x of [-0.3, 0, 0.3]) P.push(bar([s * 4.05 + x, 1.9, 0.12], [s * 4.05 + x, 3.6, 0.12], 0.018, NE, 5));
      for (const y of [2.3, 2.75, 3.2]) c(P, 0.96, 0.05, 0.05, HI, s * 4.05, y, 0.06);
      c(P, 1.25, 0.24, 0.16, PIE, s * 4.05, 3.75, 0.06);
      c(P, 1.25, 0.12, 0.24, PIE, s * 4.05, 1.84, 0.1);
      // los guardacantones: que los vagones no se lleven la esquina
      P.push([new T.CylinderGeometry(0.17, 0.24, 1, 12), CL, [s * (A - 0.02), 0.5, 0.42]], [new T.CylinderGeometry(0.19, 0.19, 0.14, 12), 0xc9a227, [s * (A - 0.02), 0.82, 0.42]]);
      // los faroles
      P.push(bar([s * 2.75, 4.75, 0.3], [s * 2.75, 5.05, 0.95], 0.03, NE, 6), [new T.CylinderGeometry(0.06, 0.24, 0.2, 14), NE, [s * 2.75, 4.97, 0.98]], [new T.SphereGeometry(0.09, 10, 8), 0xffe2a8, [s * 2.75, 4.86, 0.98]]);
    }
    for (let i = 0; i < 12; i++) {   // encima del hueco, a rebanadas que siguen el arco; y las dovelas
      const x = lerp(-A, A, (i + 0.5) / 12), y = arco(x), w = 2 * A / 12, a = -Math.asin(x / R0);
      c(M, w + 0.01, 5.7 - y, 0.6, LA, x, (5.7 + y) / 2, -0.3);
      c(P, w * 1.02, 0.42, 0.72, i % 2 ? 0x8a5a46 : 0x7c4f3e, x, y + 0.2, -0.26, a);
    }
    c(P, 0.34, 0.62, 0.8, PIE, 0, Y0 + FL + 0.24, -0.24);
    c(M, 6.4, 0.9, 0.5, LA, 0, 6.5, -0.28);   // el piñón, a escalones
    c(M, 3.4, 0.6, 0.5, LA, 0, 7.2, -0.28);
    c(P, 2 * ANCHO + 0.3, 0.2, 0.9, PIE, 0, 5.8, -0.24);
    c(P, 6.7, 0.14, 0.7, PIE, 0, 7, -0.28);
    c(P, 3.7, 0.16, 0.74, PIE, 0, 7.56, -0.28);
    // el portón: corre por una vía de arriba; una hoja está abierta y la otra, a medias
    c(P, 8.6, 0.14, 0.12, NE, 0, 4.62, 0.36);
    for (const [x, w] of [[-3.5, 2.3], [1.62, 2.3]]) {
      c(P, w, 4.3, 0.07, HI, x, 2.3, 0.4);
      for (const y of [0.24, 1.6, 3, 4.36]) c(P, w, 0.12, 0.06, 0x3c4942, x, y, 0.46);
      for (const q of [-w / 2 + 0.06, 0, w / 2 - 0.06]) c(P, 0.12, 4.3, 0.06, 0x3c4942, x + q, 2.3, 0.46);
      P.push(bar([x - w / 2 + 0.1, 0.3, 0.48], [x - 0.06, 1.55, 0.48], 0.03, 0x3c4942, 5), bar([x + w / 2 - 0.1, 0.3, 0.48], [x + 0.06, 1.55, 0.48], 0.03, 0x3c4942, 5));
      for (const q of [-0.8, 0.8]) P.push([new T.CylinderGeometry(0.12, 0.12, 0.05, 14), NE, [x + q, 4.72, 0.42], [PI / 2, 0, 0]], bar([x + q, 4.4, 0.44], [x + q, 4.72, 0.44], 0.03, NE, 5));
      for (let i = 0; i < 9; i++) c(P, 0.1, 0.34, 0.012, i % 2 ? 0x1e1c1a : 0xd9ab28, x + (x < 0 ? 1.08 : -1.08), 0.5 + i * 0.34, 0.5);   // el canto, a franjas
      P.push(bar([x + (x < 0 ? 0.8 : -0.8), 1.25, 0.56], [x + (x < 0 ? 0.8 : -0.8), 1.7, 0.56], 0.03, 0xb9b19c, 6));
    }
    // el paso: paredes, techo y suelo de adoquín, con la vía
    for (const s of [-1, 1]) c(M, 0.4, 4.7, 4.2, LA, s * (A + 0.2), 2.35, -2.6);
    c(P, 5.2, 0.3, 4.3, NE, 0, 4.75, -2.6);
    c(P, 4.6, 0.06, 6.6, 0x77706a, 0, 0.03, -1.6);
    for (const s of [-0.72, 0.72]) c(P, 0.08, 0.05, 6.6, 0xa7a29a, s, 0.075, -1.6), c(P, 0.13, 0.02, 6.6, 0x2b2826, s, 0.065, -1.6);
    // la nave a la que pertenece: costados, trasera y tejado a dos aguas
    for (const s of [-1, 1]) {
      c(M, 0.4, 4.9, 6, LA, s * (ANCHO - 0.2), 2.45, -3.5);
      c(P, 6.15, 0.1, 6.7, 0x6b5148, s * 2.95, 5.55, -3.6, -s * 0.2);
      for (let i = 0; i < 8; i++) c(P, 6.15, 0.09, 0.08, 0x54403a, s * 2.95, 5.62, -0.9 - i * 0.8, -s * 0.2);
      c(P, 0.06, 1.1, 1.5, 0x1d2426, s * (ANCHO + 0.01), 3, -3.5);
      c(P, 0.14, 0.18, 1.8, PIE, s * (ANCHO + 0.02), 3.64, -3.5);
    }
    c(M, 2 * ANCHO, 4.9, 0.4, LA, 0, 2.45, -6.5);
    c(M, 6.6, 0.8, 0.36, LA, 0, 5.2, -6.5);
    c(P, 2 * ANCHO + 0.1, 0.5, 6.5, PIE, 0, 0.1, -3.45);
    // lo que siempre hay al lado de un portón: el reloj de fichar, unos bidones y una bicicleta apoyada
    c(P, 0.36, 0.5, 0.16, 0x5b4630, 2.75, 1.6, 0.36);
    P.push([new T.CylinderGeometry(0.13, 0.13, 0.03, 18), 0xf0ead8, [2.75, 1.7, 0.45], [PI / 2, 0, 0]], bar([2.75, 1.7, 0.47], [2.75, 1.79, 0.47], 0.008, NE, 4), bar([2.75, 1.7, 0.47], [2.81, 1.68, 0.47], 0.008, NE, 4));
    for (const [x, z, q] of [[5.05, 0.75, 0x7a3a2a], [4.4, 0.85, 0x4f5f58]]) P.push([new T.CylinderGeometry(0.29, 0.29, 0.88, 16), q, [x, 0.44, z]], [new T.TorusGeometry(0.29, 0.02, 6, 18), NE, [x, 0.6, z], [PI / 2, 0, 0]], [new T.TorusGeometry(0.29, 0.02, 6, 18), NE, [x, 0.87, z], [PI / 2, 0, 0]]);
    const b = (p, q, r = 0.016, k = 0x1f3a2c) => P.push(bar([p[0] - 5, p[1], 0.72 - p[1] * 0.16], [q[0] - 5, q[1], 0.72 - q[1] * 0.16], r, k, 6));
    for (const x of [-5.52, -4.48]) P.push([new T.TorusGeometry(0.33, 0.017, 6, 26), 0x1b1a19, [x, 0.34, 0.665], [-0.16, 0, 0]]);
    b([-0.52, 0.34], [-0.05, 0.3]), b([-0.05, 0.3], [-0.2, 0.86]), b([-0.52, 0.34], [-0.17, 0.76]), b([-0.05, 0.3], [0.36, 0.76]), b([-0.17, 0.76], [0.34, 0.84]), b([0.52, 0.34], [0.32, 0.98]);
    b([-0.3, 0.9], [-0.08, 0.9], 0.04, 0x4a2f1c), b([0.32, 0.98], [0.2, 1], 0.014, 0xa7a29a), b([-0.12, 0.24], [0.02, 0.36], 0.012, 0xa7a29a);
    for (const [L, m] of [[M, VL], [P, VC]]) {
      const q = new T.Mesh(mergeParts(L), m);
      q.castShadow = q.receiveShadow = true;
      o.add(q);
    }
    const plano = (w, h, W, Hh, f, x, y, z, basico) => {
      const map = canvasTex(W, Hh, f), q = new T.Mesh(new T.PlaneGeometry(w, h), basico ? new T.MeshBasicMaterial({ map }) : MAT(0xffffff, 0.45, 0.1, { map }));
      q.position.set(x, y, z);
      o.add(q);
    };
    plano(4.55, 4.7, 256, 256, fondo, 0, 2.35, -4.66, true);
    plano(5.6, 0.72, 896, 116, (k, w, h) => {   // el rótulo, de chapa esmaltada, con los tornillos y algún desconchón
      k.fillStyle = '#e6dcc2';
      k.fillRect(0, 0, w, h);
      k.strokeStyle = '#6e2a20';
      k.lineWidth = 7;
      k.strokeRect(9, 9, w - 18, h - 18);
      k.fillStyle = '#6e2a20';
      k.textAlign = 'center';
      k.textBaseline = 'middle';
      k.font = '700 66px Georgia, serif';
      k.fillText(texto, w / 2, h / 2 + 4, w - 90);
      for (let i = 0; i < 46; i++) {
        const x = Math.random() * w, y = i % 2 ? Math.random() * 14 : h - Math.random() * 14;
        k.fillStyle = `rgba(${i % 3 ? '96,52,32' : '58,44,38'},${0.25 + Math.random() * 0.5})`;
        k.beginPath();
        k.ellipse(x, y, 2 + Math.random() * 9, 1 + Math.random() * 6, 0, 0, TAU);
        k.fill();
        if (i % 4 === 0) k.fillRect(x, y, 1.5, 10 + Math.random() * 40);
      }
      for (const x of [24, w - 24]) for (const y of [24, h - 24]) {
        k.fillStyle = '#4a4440';
        k.beginPath();
        k.arc(x, y, 5, 0, TAU);
        k.fill();
      }
    }, 0, 6.42, 0.0);
    return o;
  }
  // lo que se ve al fondo del paso, desde cada lado
  function pintaFabrica(k, w, h) {   // la fábrica, a contraluz
    const g = k.createLinearGradient(0, 0, 0, h);
    [[0, '#8f8a86'], [0.45, '#d8a56c'], [0.8, '#f3b768'], [1, '#6d5a4e']].forEach(q => g.addColorStop(...q));
    k.fillStyle = g;
    k.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) {
      const x = 170 + i * 4, y = 60 - i * 1.5, r = 12 + i * 1.6, q = k.createRadialGradient(x, y, 0, x, y, r);
      q.addColorStop(0, 'rgba(70,62,58,.16)');
      q.addColorStop(1, 'rgba(70,62,58,0)');
      k.fillStyle = q;
      k.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    const pol = (c, P) => { k.fillStyle = c; k.beginPath(); P.forEach((p, i) => (i ? k.lineTo(...p) : k.moveTo(...p))); k.fill(); };
    pol('#5e524b', [[0, 176], [40, 160], [40, 176], [82, 160], [82, 176], [256, 176], [256, 220], [0, 220]]);
    pol('#4a413c', [[164, 200], [167, 62], [173, 62], [177, 200]]);
    for (const x of [190, 212, 234]) pol('#4f4640', [[x, 205], [x, 122], [x + 9, 112], [x + 18, 122], [x + 18, 205]]);
    pol('#39322f', [[102, 208], [102, 172], [94, 152], [106, 66], [134, 66], [146, 152], [138, 172], [138, 208]]);
    pol('#39322f', [[20, 210], [112, 44], [118, 44], [28, 210]]);
    for (const y of [82, 102, 122, 142]) pol('#2d2725', [[100 - (y - 82) * 0.1, y], [140 + (y - 82) * 0.1, y], [140 + (y - 82) * 0.1, y + 3], [100 - (y - 82) * 0.1, y + 3]]);
    pol('#5b4c42', [[0, 206], [w, 206], [w, h], [0, h]]);
    pol('#ffb347', [[116, 200], [124, 200], [127, 208], [113, 208]]);
  }
  function pintaPlaya(k, w, h) {   // el muelle de hoy
    const g = k.createLinearGradient(0, 0, 0, h);
    [[0, '#5fa3d8'], [0.62, '#cfe6f2'], [0.63, '#2f7f9c'], [0.8, '#4fa0b0'], [0.81, '#c9c4ba'], [1, '#a9a49a']].forEach(q => g.addColorStop(...q));
    k.fillStyle = g;
    k.fillRect(0, 0, w, h);
    k.fillStyle = '#c9583a';
    k.fillRect(160, 60, 8, 142);
    k.fillRect(204, 60, 8, 142);
    k.fillRect(110, 88, 130, 8);
    k.fillStyle = '#f2f2ee';
    for (const [x, y, r] of [[60, 46, 15], [78, 42, 20], [98, 48, 14]]) k.fillRect(x - r, y, 2 * r, 7);
  }

  function crea() {
    const { rb, bar, cil } = COCHES, sc = new T.Scene(), g = new T.Group();
    g.position.set(...O);
    sc.add(g);
    sc.fog = new T.Fog(0xb9a288, 90, 420);
    sc.environment = scene.environment;
    sc.environmentIntensity = 0.7;
    const H = { sc, g, O };
    const { VC, VL } = mats();
    const caja = (w, h, d, c, x, y, z, ry = 0, rz = 0, rx = 0) => [new T.BoxGeometry(w, h, d), c, [x, y, z], [rx, ry, rz]];
    const pon = (P, padre = g, m = VC, sombra = true) => {
      if (m === VC && P.some(p => LADR.has(p[1]))) {   // lo de ladrillo, aparte
        pon(P.filter(p => LADR.has(p[1])), padre, VL, sombra);
        P = P.filter(p => !LADR.has(p[1]));
      }
      const o = new T.Mesh(mergeParts(P), m);
      o.castShadow = sombra;
      o.receiveShadow = true;
      padre.add(o);
      return o;
    };
    // un anillo de sección rectangular; mitad: 1 la de delante, -1 la de detrás
    const anillo = (r1, r2, y, h, c, mitad) => [new T.LatheGeometry([[r1, y], [r2, y], [r2, y + h], [r1, y + h], [r1, y]].map(p => new T.Vector2(...p)), 28,
      mitad > 0 ? -PI / 2 : PI / 2, PI), c];
    const AC = 0x8f918c, AC2 = 0x6f706c, OX = 0x84604a, LAD = 0x9c6e58, HOR = 0xaaa498, NEG = 0x1b1c1e, ROJ = 0xa8332a, BAR = 0xc4beb2;

    // ---- la luz de una tarde de humo: un sol bajo y el cielo
    const hemi_ = new T.HemisphereLight(0xfff0dc, 0x8a7462, 1.7), sol = new T.DirectionalLight(0xffd2a0, 3.6);
    sol.castShadow = true;
    sol.shadow.mapSize.set(IS_MOBILE ? 1024 : 2048, IS_MOBILE ? 1024 : 2048);
    Object.assign(sol.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 190 });
    sol.shadow.bias = -0.0006;
    sol.shadow.normalBias = 0.05;
    sc.add(hemi_, sol, sol.target);
    const cielo = new T.Mesh(new T.SphereGeometry(700, 24, 16), new T.MeshBasicMaterial({ side: T.BackSide, fog: false, depthWrite: false, map: canvasTex(512, 256, (c, w, h) => {
      const q = c.createLinearGradient(0, 0, 0, h);
      for (const [a, b] of [[0, '#5f86a8'], [0.28, '#8fa9b8'], [0.42, '#d9bf9a'], [0.495, '#eab57c'], [0.51, '#8b7a6a'], [1, '#6b5a4c']]) q.addColorStop(a, b);
      c.fillStyle = q;
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 46; i++) {   // nubes de humo, alargadas
        const x = i * 137 % w, y = h * (0.2 + 0.26 * (i * 53 % 100) / 100), r = 20 + i * 31 % 60, k = c.createRadialGradient(0, 0, 0, 0, 0, r);
        k.addColorStop(0, i % 3 ? 'rgba(255,226,190,.2)' : 'rgba(92,78,72,.2)');
        k.addColorStop(1, 'rgba(255,220,180,0)');
        for (const m of [-w, 0, w]) {
          c.setTransform(1, 0, 0, 0.22, x + m, y);
          c.fillStyle = k;
          c.fillRect(-r, -r, 2 * r, 2 * r);
        }
        c.setTransform(1, 0, 0, 1, 0, 0);
      }
    }) }));
    cielo.renderOrder = -5;
    sc.add(cielo);

    // =====================================================================================
    //  EL SUELO, con las dos zanjas de las vías bajas (hierro y escoria)
    // =====================================================================================
    const repite = (t, k) => {
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.repeat.set(k, k);
      return t;
    };
    const tierra = repite(canvasTex(512, 512, (c, w, h) => {   // carbonilla y polvo de mineral, a manchas
      c.fillStyle = '#80756a';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) {
        const x = Math.random() * w, y = Math.random() * h, r = 30 + Math.random() * 90, q = i % 3, k = c.createRadialGradient(0, 0, 0, 0, 0, r);
        k.addColorStop(0, ['rgba(44,38,36,.3)', 'rgba(168,150,130,.3)', 'rgba(134,78,56,.26)'][q]);
        k.addColorStop(1, 'rgba(120,100,90,0)');
        for (const a of [-w, 0, w]) for (const b of [-h, 0, h]) {
          c.setTransform(1, 0, 0, 1, x + a, y + b);
          c.fillStyle = k;
          c.fillRect(-r, -r, 2 * r, 2 * r);
        }
        c.setTransform(1, 0, 0, 1, 0, 0);
      }
      for (let i = 0; i < 5200; i++) {
        c.fillStyle = ['rgba(36,30,28,.3)', 'rgba(176,164,150,.22)', 'rgba(112,72,56,.24)'][i % 3];
        c.fillRect(Math.random() * w, Math.random() * h, 1 + i % 2, 1 + i % 2);
      }
    }), 1 / 11);
    const forma = new T.Shape([[-330, -330], [330, -330], [330, 330], [-330, 330]].map(p => new T.Vector2(...p)));
    const ZAN = [[16, 20.6, -70, 23], [-20.6, -16, -70, 15]], P = [];
    for (const [a, b, c, d] of ZAN) {
      forma.holes.push(new T.Path([[a, -c], [a, -d], [b, -d], [b, -c]].map(p => new T.Vector2(...p))));
      const L = d - c, m = (c + d) / 2;
      P.push(caja(0.4, 3.8, L, HOR, a - 0.1, -1.92, m), caja(0.4, 3.8, L, HOR, b + 0.1, -1.92, m), caja(b - a, 3.8, 0.4, HOR, (a + b) / 2, -1.92, d + 0.1),
        caja(b - a, 0.2, L, 0x4a433d, (a + b) / 2, -3.8, m), caja(b - a, 3.8, 0.4, NEG, (a + b) / 2, -1.92, c - 0.1));
      for (const x of [a + 0.15, b - 0.15]) P.push(caja(0.3, 0.1, L, 0xc9a227, x - Math.sign(x - (a + b) / 2) * 0.35, 0.03, m));
    }
    const suelo = new T.Mesh(new T.ShapeGeometry(forma).rotateX(-PI / 2), MAT(0xffffff, 0.96, 0, { map: tierra }));
    suelo.receiveShadow = true;
    g.add(suelo);
    // la plaza de colada: arena y ladrillo refractario
    const plaza = new T.Mesh(new T.PlaneGeometry(31, 20).rotateX(-PI / 2).translate(0, 0.015, 12), MAT(0xffffff, 0.92, 0, { map: canvasTex(512, 256, (c, w, h) => {
      c.fillStyle = '#8a6a54';
      c.fillRect(0, 0, w, h);
      for (let j = 0; j < 20; j++) for (let i = 0; i < 33; i++) {
        const v = 96 + (i * 37 + j * 71) % 38;
        c.fillStyle = `rgb(${v + 34},${v},${v - 22})`;
        c.fillRect(i * 16 + (j % 2 ? 8 : 0) - 8, j * 13, 14.6, 11.6);
      }
      for (let i = 0; i < 60; i++) {
        c.fillStyle = 'rgba(38,28,24,.13)';
        c.beginPath();
        c.arc(i * 89 % w, i * 47 % h, 8 + i * 13 % 26, 0, 7);
        c.fill();
      }
    }) }));
    plaza.receiveShadow = true;
    g.add(plaza);
    // las vías: la del tren y las dos de abajo
    const via = (x, y, z0, z1, an = 1) => {
      const L = z1 - z0, m = (z0 + z1) / 2;
      for (const s of [-1, 1]) P.push(caja(0.09, 0.14, L, 0x8c8078, x + s * an / 2, y + 0.12, m));
      for (let z = z0; z < z1; z += IS_MOBILE ? 1.5 : 0.9) P.push(caja(an + 0.9, 0.12, 0.24, 0x3f3027, x, y, z));
    };
    via(VIA_T, 0.03, -110, 110);
    via(VIA_C, -3.68, -70, 22, 1.2);
    via(VIA_E, -3.68, -70, 14, 1.2);
    // los bordes de los canales, de ladrillo negro por el calor
    const borde = (L, an) => L.slice(1).forEach((b, i) => {
      const a = L[i], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx), nx = -dz / l * an, nz = dx / l * an, y = (a[1] + b[1]) / 2;
      const inc = Math.atan2(b[1] - a[1], l);
      for (const s of [-1, 1]) P.push(caja(l + 0.2, 0.42, 0.24, 0x3a2f2a, (a[0] + b[0]) / 2 + s * nx, y - 0.02, (a[2] + b[2]) / 2 + s * nz, ry, inc));
      P.push(caja(l + 0.2, 0.2, an * 2, 0x211b18, (a[0] + b[0]) / 2, y - 0.16, (a[2] + b[2]) / 2, ry, inc));
    });
    borde(CANAL, 0.42);
    borde(CANAL_E, 0.36);
    pon(P);

    // =====================================================================================
    //  EL HORNO. Lo de delante va aparte (delante), para poder quitarlo y ver por dentro
    // =====================================================================================
    const delante = new T.Group(), DE = [[], []];   // [detrás, delante]
    g.add(delante);
    for (const m of [0, 1]) {
      const D = DE[m], s = m ? 1 : -1, fi = m ? -PI / 2 : PI / 2;
      D.push([new T.LatheGeometry(SIL.map(p => new T.Vector2(...p)), 24, fi, PI), 0x8b9094]);
      for (let i = 0; i < 21; i++) {   // las 21 filas de cajas de agua que lo enfrían
        const y = 7.4 + i * 0.98, r = radio(y);
        D.push(anillo(r - 0.05, r + 0.16, y, 0.3, i % 2 ? AC2 : 0x7c8083, s));
      }
      for (const y of [12, 15.4, 18.8, 22.2, 25.6]) {   // las plataformas
        const r = radio(y);
        D.push(anillo(r, r + 1.7, y, 0.12, AC2, s));
        for (let k = 0; k < 9; k++) {   // la barandilla, a tramos rojos y blancos
          const a = fi + PI * k / 9, b = a + PI / 9, q_ = r + 1.65, c = k % 2 ? ROJ : BAR;
          for (const h of [0.6, 1.1]) D.push(bar([Math.sin(a) * q_, y + h, Math.cos(a) * q_], [Math.sin(b) * q_, y + h, Math.cos(b) * q_], 0.045, c, 4));
          D.push(caja(0.07, 1.1, 0.07, c, Math.sin(a) * q_, y + 0.6, Math.cos(a) * q_), bar([Math.sin(a) * r, y - 1, Math.cos(a) * r], [Math.sin(a) * q_, y, Math.cos(a) * q_], 0.07, AC2, 4));
        }
      }
      for (let k = 0; k < 4; k++) {   // las columnas que lo sostienen
        const a = fi + PI * (k + 0.5) / 4, x = Math.sin(a), z = Math.cos(a);
        D.push(caja(0.7, 9.6, 0.5, AC2, x * 7.4, 4.8, z * 7.4, a), caja(1.2, 0.3, 1, HOR, x * 7.4, 0.15, z * 7.4, a));
      }
      D.push(anillo(6.3, 8, 9.5, 0.5, AC2, s));
    }
    // la tubería redonda del aire (la morcilla) y sus doce toberas
    const PT = [], TOB = [];
    PT.push([new T.TorusGeometry(7.1, 0.62, 10, 40), 0x7b7f7e, [0, 7.6, 0], [PI / 2, 0, 0]]);
    for (let i = 0; i < 12; i++) {
      const a = (i + 0.5) / 12 * TAU, x = Math.sin(a), z = Math.cos(a);
      PT.push(bar([x * 7.1, 7.4, z * 7.1], [x * 6.9, 5.9, z * 6.9], 0.46, 0x8b8f8c, 10), bar([x * 6.9, 6, z * 6.9], [x * 6.2, 4.7, z * 6.2], 0.36, 0x8b8f8c, 10),
        bar([x * 6.2, 4.8, z * 6.2], [x * 6.1, 3.7, z * 6.1], 0.2, 0xa9a59a, 8), bar([x * 6.2, 3.7, z * 6.2], [x * 4.6, 3.5, z * 4.6], 0.2, 0x74695e, 8));
      PT.push([cil(0.52, 0.16, 14), AC2, [x * 4.76, 3.55, z * 4.76], [PI / 2, 0, -a]]);
      TOB.push([cil(0.17, 0.05, 10), 0xffffff, [x * 6.36, 3.72, z * 6.36], [PI / 2, 0, -a]]);
    }
    // la piquera (el hierro) y la bigotera (la escoria), con sus marcos
    PT.push(caja(1.9, 1.7, 0.5, 0x4a3a33, 0, 1.2, 4.75), caja(1.6, 0.3, 0.7, 0x2b2320, 0, 0.5, 5));
    PT.push([new T.TorusGeometry(0.62, 0.14, 8, 18), 0x55606a, [-4.35, 2.05, 1.95], [0, -1.15, 0]]);
    const brasa = c => new T.MeshBasicMaterial({ color: c, toneMapped: false });
    H.tob = new T.Mesh(mergeParts(TOB), brasa(0x2a1208));
    g.add(H.tob);
    pon(PT);
    // la torre de arriba: tragante, cuatro tubos que se juntan de dos en dos, plataformas y la pluma de la grúa
    const TO = [], e4 = [[-1, -1], [1, -1], [1, 1], [-1, 1]], q = 4.1;
    const deck = (y, a) => {
      TO.push(caja(2 * a, 0.16, 2 * a, AC2, 0, y, 0));
      e4.forEach(([x, z], i) => {
        const [u, w] = e4[(i + 1) % 4];
        for (const [h, c] of [[1.05, ROJ], [0.55, BAR]]) TO.push(bar([x * a, y + h, z * a], [u * a, y + h, w * a], 0.035, c, 5));
        for (let k = 0; k < 4; k++) TO.push(bar([lerp(x, u, k / 4) * a, y, lerp(z, w, k / 4) * a], [lerp(x, u, k / 4) * a, y + 1.05, lerp(z, w, k / 4) * a], 0.03, BAR, 5));
      });
    };
    TO.push(anillo(0, 7, ALTO, 0.2, AC2, 1), anillo(0, 7, ALTO, 0.2, AC2, -1));
    [28.7, 35, 41.5, 47].forEach((y, i, L) => {
      if (i) deck(y, q + 0.9);
      const y1 = L[i + 1];
      if (!y1) return;
      e4.forEach(([x, z], k) => {
        const [u, w] = e4[(k + 1) % 4];
        TO.push(caja(0.42, y1 - y, 0.42, AC, x * q, (y + y1) / 2, z * q), bar([x * q, y, z * q], [u * q, y1, w * q], 0.1, AC, 5), bar([u * q, y, w * q], [x * q, y1, z * q], 0.1, AC, 5));
        TO.push(caja(k % 2 ? 0.3 : 2 * q, 0.35, k % 2 ? 2 * q : 0.3, AC, (x + u) / 2 * q, y1 - 0.3, (z + w) / 2 * q));
      });
    });
    TO.push([new T.CylinderGeometry(2.6, 1.5, 3.4, 18), 0x6b5a4c, [0, 36.8, 0]], [new T.CylinderGeometry(1.5, 3.4, 5.6, 18), 0x5f6a73, [0, 31.4, 0]]);
    for (const x of [-1, 1]) {
      for (const z of [-1, 1]) TO.push(bar([x * 2.9, 27.6, z * 2.9], [x * 5.6, 31, z * 2.9], 0.72, 0x8a8f8e, 12), bar([x * 5.6, 30.7, z * 2.9], [x * 5.6, 44, z * 2.9], 0.72, 0x8a8f8e, 12),
        bar([x * 5.6, 43.8, z * 2.9], [x * 5.6, 48.6, 0], 0.72, 0x8a8f8e, 12));
      TO.push(bar([x * 5.6, 48, 0], [x * 5.6, 58, 0], 0.85, 0x8a8f8e, 12), [new T.CylinderGeometry(1.25, 1.25, 0.8, 14), AC2, [x * 5.6, 58.2, 0]]);
      for (const y of [52.5, 57]) TO.push(caja(3.6, 0.14, 3.6, AC2, x * 5.6, y, 0), ...e4.flatMap(([a, b], i) => {
        const [u, w] = e4[(i + 1) % 4], X = x * 5.6;
        return [bar([X + a * 1.8, y + 1, b * 1.8], [X + u * 1.8, y + 1, w * 1.8], 0.035, ROJ, 5), bar([X + a * 1.8, y, b * 1.8], [X + a * 1.8, y + 1, b * 1.8], 0.03, BAR, 5)];
      }));
    }
    for (const z of [-1, 1]) TO.push(bar([-5.6, 55, z], [5.6, 55, z], 0.12, AC, 5), bar([-5.6, 53, z], [5.6, 53, z], 0.12, AC, 5));
    for (let k = 0; k < 5; k++) TO.push(bar([-5.6 + k * 2.24, 53, 1], [-3.36 + k * 2.24, 55, 1], 0.08, AC, 4));
    TO.push(bar([5.6, 58, 0], [5.6, 64.2, 0], 0.07, BAR, 5));
    for (const z of [-1.4, 1.4]) TO.push(bar([5, 41.6, z], [17, 41.6, z], 0.2, AC, 6), bar([5, 34.6, z], [15.4, 41.4, z], 0.17, AC, 6), bar([5, 43.6, z], [17, 42, z], 0.1, AC, 5));
    TO.push(caja(12, 0.1, 2.6, AC2, 11, 41.8, 0), bar([15.8, 41.4, 0], [15.8, 34, 0], 0.03, NEG, 4), caja(0.4, 0.8, 0.3, NEG, 15.8, 33.6, 0));
    // el gas baja por un tubo gordo hasta el que le quita el polvo
    TO.push(bar([5.6, 49, 0], [9, 21.6, -24], 1, 0x7f8484, 14), [new T.CylinderGeometry(4, 4, 9, 20), 0x6a6f70, [9, 13.4, -24]], [new T.CylinderGeometry(1, 4, 4, 20), 0x757a7a, [9, 19.9, -24]],
      [new T.CylinderGeometry(4, 0.7, 5, 20), 0x5e6263, [9, 6.4, -24]]);
    for (const [x, z] of e4) TO.push(caja(0.4, 9, 0.4, AC2, 9 + x * 3, 4.5, -24 + z * 3));
    // las escaleras en zigzag, por el lado de las estufas
    const HU = [0, 12, 15.4, 18.8, 22.2, 25.6, 28.6, 35, 41.5, 47];
    HU.slice(1).forEach((y1, i) => {
      const y0 = HU[i], s = i % 2 ? -1 : 1, x = i < 6 ? 7.8 : 5.4, z0 = -s * 2.6 - 1, z1 = s * 2.6 - 1;
      for (const w of [0, 0.8]) TO.push(bar([x + w, y0, z0], [x + w, y1, z1], 0.07, AC2, 4), bar([x + w, y0 + 1, z0], [x + w, y1 + 1, z1], 0.04, ROJ, 4));
      const n = Math.round((y1 - y0) / 0.5);
      for (let k = 0; k < n; k++) TO.push(caja(0.8, 0.05, 0.26, HOR, x + 0.4, lerp(y0, y1, k / n), lerp(z0, z1, k / n)));
    });
    pon(DE[0]);
    pon(DE[1], delante);
    pon(TO);

    // ---- por dentro: la carga a capas (mineral y coque) que baja, y abajo la escoria y el hierro
    const dentro = new T.Group(), capas = repite(canvasTex(64, 512, (c, w, h) => {
      for (let y = 0, i = 0; y < h; i++) {
        const a = i % 2 ? 26 : 38;
        c.fillStyle = i % 2 ? '#2b2a2c' : '#8c4a30';
        c.fillRect(0, y, w, a);
        for (let k = 0; k < 90; k++) {
          c.fillStyle = i % 2 ? ['#111', '#4a484a'][k % 2] : ['#5f2d1c', '#b46a48', '#cfc5b4'][k % 3];
          c.fillRect(k * 29 % w, y + k * 17 % a, 3 + k % 3, 3);
        }
        y += a;
      }
    }), 1);
    const calor = canvasTex(8, 256, (c, w, h) => {
      const k = c.createLinearGradient(0, h, 0, 0);
      for (const [a, b] of [[0, '#ffe9b0'], [0.1, '#ffb545'], [0.24, '#ff6a14'], [0.42, '#8f2408'], [0.62, '#260a04'], [0.8, '#000'], [1, '#000']]) k.addColorStop(a, b);
      c.fillStyle = k;
      c.fillRect(0, 0, w, h);
    });
    const Q = SIL.filter(p => p[1] >= 5).map(p => [p[0] - 0.75, p[1]]);
    Q.unshift([3.95, 3]);
    Q[Q.length - 1][1] = 27;
    const gq = new T.LatheGeometry([...Q, [0.01, 27.8]].map(p => new T.Vector2(...p)), 28), po = gq.attributes.position, uv = gq.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6, po.getY(i) / 9);
    H.mCarga = MAT(0xffffff, 0.95, 0, { map: capas, emissive: 0xffffff, emissiveIntensity: 1 });
    // el calor no se mueve con las capas: va por la altura, no por el dibujo
    H.uCalor = { value: 0.25 };
    H.mCarga.onBeforeCompile = s => {
      s.uniforms.tCal = { value: calor };
      s.uniforms.uCal = H.uCalor;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vAlt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAlt = position.y;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAlt; uniform sampler2D tCal; uniform float uCal;')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = texture2D(tCal, vec2(0.5, clamp((vAlt - 3.0) / 25.0, 0.01, 0.99))).rgb * uCal * (0.34 + diffuseColor.g * 1.5);');
    };
    H.mCarga.customProgramCacheKey = () => 'horno-carga';
    const carga = new T.Mesh(gq, H.mCarga);
    H.capas = capas;
    const liquido = (c, r) => {
      const o = new T.Mesh(new T.CylinderGeometry(r, r, 1, 28).translate(0, 0.5, 0), brasa(c));
      dentro.add(o);
      return o;
    };
    H.arrabio = liquido(0xffa02c, 3.95);
    H.escoria = liquido(0xff5a1c, 3.94);
    const forro = [];
    for (const [k, c] of [[0.02, 0x3c3a3a], [0.4, 0x9b6a4c], [0.74, 0xb98a62]]) forro.push([new T.LatheGeometry(SIL.map(p => new T.Vector2(p[0] - k, p[1])), 24, PI / 2, PI), c]);
    for (const s of [-1, 1]) SIL.slice(1).forEach((b, i) => {   // el corte de la pared, a los lados
      const a = SIL[i];
      forro.push(caja(0.74, Math.hypot(b[1] - a[1], b[0] - a[0]) + 0.05, 0.12, 0xb07a55, s * ((a[0] + b[0]) / 2 - 0.37), (a[1] + b[1]) / 2, 0.02, 0, -s * Math.atan2(b[0] - a[0], b[1] - a[1])));
    });
    const paredes = pon(forro, dentro, MAT(0xffffff, 0.95, 0, { vertexColors: true, side: T.DoubleSide }), false);
    dentro.add(carga);
    paredes.castShadow = false;
    const rotulo = (t, y, x = 7.2) => {
      const o = makeLabel(''), c = document.createElement('canvas'), k = c.getContext('2d');
      c.width = 512;
      c.height = 72;
      k.fillStyle = 'rgba(14,16,20,.78)';
      k.fillRect(0, 0, 512, 72);
      k.fillStyle = '#ffb04a';
      k.fillRect(0, 0, 8, 72);
      k.font = '700 34px system-ui, sans-serif';
      k.fillStyle = '#fff';
      k.fillText(t, 24, 48, 476);
      o.material.map.dispose();
      o.material.map = new T.CanvasTexture(c);
      o.scale.set(10.4, 1.46, 1);
      o.position.set(x, y, 4);
      dentro.add(o);
    };
    [['250 °C · entra la carga', 25.5], ['700 °C · el mineral suelta el oxígeno', 20.5], ['850 °C · la caliza hace escoria', 15.5], ['1.500 °C · se funde', 10.5], ['2.000 °C · aire y coque ardiendo', 6.4],
      ['Escoria: flota encima', 3.6], ['Hierro líquido: 1.400 °C', 1.5]].forEach(([t, y], i) => rotulo(t, y, i % 2 ? -10.4 : 10.4));
    dentro.visible = false;
    g.add(dentro);
    H.abre = si => {
      dentro.visible = si;
      delante.visible = !si;
    };

    // =====================================================================================
    //  LOS CAMINOS DEL LÍQUIDO, que se llenan poco a poco (pon(k), de 0 a 1), y sus chorros
    // =====================================================================================
    const fuego = (a, b, c) => repite(canvasTex(256, 32, (x, w, h) => {
      const k = x.createLinearGradient(0, 0, 0, h);
      for (const [p, q] of [[0, c], [0.25, b], [0.5, a], [0.75, b], [1, c]]) k.addColorStop(p, q);
      x.fillStyle = k;
      x.fillRect(0, 0, w, h);
      for (let i = 0; i < 26; i++) {   // costras oscuras que flotan
        x.fillStyle = `rgba(90,20,4,${0.12 + i % 4 * 0.06})`;
        x.fillRect(i * 83 % w, i * 19 % h, 6 + i * 7 % 22, 1 + i % 3);
      }
    }), 1);
    const rio = (L, an, tex) => {
      const p = [], u = [], ix = [], PTS = [];
      let d = 0;
      L.slice(1).forEach((b, i) => {
        const a = L[i], l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(l / 0.4));
        for (let k = i ? 1 : 0; k <= n; k++) PTS.push([0, 1, 2].map(j => lerp(a[j], b[j], k / n)));
      });
      PTS.forEach((a, i) => {
        const b = PTS[Math.min(i + 1, PTS.length - 1)], c = PTS[Math.max(i - 1, 0)], x = b[0] - c[0], z = b[2] - c[2], l = Math.hypot(x, z) || 1;
        if (i) d += Math.hypot(a[0] - PTS[i - 1][0], a[2] - PTS[i - 1][2]);
        for (const s of [-1, 1]) {
          p.push(a[0] - z / l * an * s, a[1] + 0.05, a[2] + x / l * an * s);
          u.push(d / 5, s > 0 ? 1 : 0);
        }
        if (i) ix.push(2 * i - 2, 2 * i, 2 * i - 1, 2 * i - 1, 2 * i, 2 * i + 1);
      });
      const G = new T.BufferGeometry();
      G.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      G.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
      G.setIndex(ix);
      G.computeBoundingSphere();
      const m = new T.Mesh(G, new T.MeshBasicMaterial({ map: tex, toneMapped: false, side: T.DoubleSide }));
      m.visible = false;
      g.add(m);
      const n = PTS.length - 1;
      return { m, tex, L: d, pon(k) { m.visible = k > 0.01; G.setDrawRange(0, 6 * Math.round(n * clamp(k, 0, 1))); }, en: k => PTS[Math.round(clamp(k, 0, 1) * n)] };
    };
    H.hierro = rio(CANAL, 0.34, fuego('#fff3c4', '#ffb63a', '#ff6a10'));
    H.esc = rio(CANAL_E, 0.3, fuego('#ffd9a0', '#ff8a2e', '#d8420c'));
    const chorro = (x, y, z, h, tex) => {
      const o = new T.Mesh(new T.CylinderGeometry(0.14, 0.24, h, 10, 1, true).translate(0, -h / 2, 0), new T.MeshBasicMaterial({ map: tex, toneMapped: false, side: T.DoubleSide }));
      o.position.set(x, y, z);
      o.visible = false;
      g.add(o);
      return o;
    };
    H.cae = chorro(17.2, 0.14, 13.4, 2.6, H.hierro.tex);
    H.caeE = chorro(-17.2, 0.16, 8.9, 2.6, H.esc.tex);

    // =====================================================================================
    //  LAS ESTUFAS, las chimeneas, la nave de colada y las casas
    // =====================================================================================
    const ES = [];
    ESTUFA.forEach((x, i) => {
      ES.push([cil(3.2, 24, 22), 0x7d8180, [x, 12, -14]], [new T.SphereGeometry(3.2, 22, 8, 0, TAU, 0, PI / 2), 0x8a8e8c, [x, 24, -14]], [cil(3.7, 0.7, 22), HOR, [x, 0.35, -14]]);
      for (const y of [6, 12, 18, 23.6]) ES.push([cil(3.26, 0.16, 22), AC2, [x, y, -14]]);
      ES.push(bar([x, 7.6, -11], [x, 7.6, -9], 0.55, 0x7b7f7e, 10), bar([x, 1.6, -17], [x, 1.6, -21], 0.7, 0x5e6263, 10));
      if (i) ES.push(caja(8.4, 0.12, 1.5, AC2, x - 4.2, 26.6, -14), bar([x - 8.4, 27.7, -13.3], [x, 27.7, -13.3], 0.04, BAR, 5), bar([x - 8.4, 27.7, -14.7], [x, 27.7, -14.7], 0.04, BAR, 5));
      for (let y = 1; y < 26; y += 0.9) ES.push(caja(0.5, 0.05, 0.05, BAR, x, y, -10.7));
    });
    ES.push(bar([7, 7.6, -1], [20, 7.6, -9], 0.62, 0x7b7f7e, 12), bar([19.6, 7.6, -9], [52, 7.6, -9], 0.62, 0x7b7f7e, 12), bar([26, 1.6, -21], [52, 1.6, -21], 0.8, 0x5e6263, 10));
    for (const x of [22.6, 30.2, 38.6, 47]) ES.push(caja(0.35, 7, 0.35, AC2, x, 3.5, -9));
    H.chim = [[30, -26], [46, -26]];
    for (const [x, z] of H.chim) ES.push([new T.CylinderGeometry(1.25, 2, 45.7, 18), 0x6f5a4e, [x, 22.85, z]], [cil(1.42, 0.7, 18), AC2, [x, 45, z]], [cil(2.4, 1.6, 18), HOR, [x, 0.8, z]]);
    // el volante de la válvula del aire
    ES.push(caja(1.5, 1, 1, AC2, 23.6, 0.5, -7.6), bar([23.6, 1, -7.6], [23.6, 7, -8.8], 0.16, AC, 8));
    // la nave de colada: columnas, cerchas y tejado de chapa, abierta por el centro para que salga el humo
    for (const z of [7, 14, 21]) {
      for (const x of [-13, 13]) if (z !== 14) ES.push(caja(0.5, 12, 0.5, AC2, x, 6, z), caja(1, 0.4, 1, HOR, x, 0.2, z));
      ES.push(bar([-13, 12, z], [0, 17, z], 0.14, AC, 5), bar([13, 12, z], [0, 17, z], 0.14, AC, 5), bar([-13, 12, z], [13, 12, z], 0.14, AC, 5));
      for (const x of [-8.6, -4.3, 0, 4.3, 8.6]) ES.push(bar([x, 12, z], [x, 17 - Math.abs(x) * 0.385, z], 0.08, AC, 4));
    }
    for (const x of [-13, 13]) ES.push(caja(0.4, 0.7, 14.4, AC, x, 11.6, 14));
    const chapa = MAT(0x7d6a5c, 0.75, 0.3, { side: T.DoubleSide, map: repite(canvasTex(64, 64, (c, w, h) => {
      for (let x = 0; x < w; x++) {
        const v = 178 + 60 * Math.sin(x / w * TAU * 4) | 0;
        c.fillStyle = `rgb(${v},${v},${v})`;
        c.fillRect(x, 0, 1, h);
      }
      for (let i = 0; i < 30; i++) {
        c.fillStyle = 'rgba(120,56,26,.25)';
        c.fillRect(i * 23 % w, i * 41 % h, 3, 6 + i % 14);
      }
    }), 1) });
    const TJ = [];
    for (const s of [-1, 1]) TJ.push([new T.PlaneGeometry(16, 7.6, 1, 1).rotateX(-PI / 2).rotateY(PI / 2), 0xffffff, [s * 10.1, 13.3, 14], [0, 0, -s * 0.367]]);
    // la nave de las soplantes, con dientes de sierra, y la caseta de los hombres
    const CA = [];
    CA.push(caja(26, 8, 18, LAD, 46.5, 4, 17.5), caja(26.4, 0.5, 18.4, HOR, 46.5, 8.1, 17.5));
    for (let i = 0; i < 4; i++) TJ.push([new T.PlaneGeometry(19, 7).rotateX(-PI / 2).rotateY(PI / 2), 0xffffff, [36.6 + i * 6.5, 10, 17.5], [0, 0, 0.42]]);
    for (let i = 0; i < 7; i++) CA.push(caja(2, 4, 0.12, 0x2a3036, 36 + i * 3.5, 4, 8.46), caja(2.3, 0.2, 0.2, HOR, 36 + i * 3.5, 1.9, 8.44));
    // la acería, en el lado que da a la plaza: tres hornos con sus puertas de hierro, que suben y dejan ver el fuego
    H.puertas = [12, 17.4, 22.8].map((z, i) => {
      CA.push(caja(0.5, 5, 0.6, AC2, 33.2, 2.5, z - 1.9), caja(0.5, 5, 0.6, AC2, 33.2, 2.5, z + 1.9), caja(0.6, 0.5, 4.4, AC2, 33.2, 5, z), caja(0.9, 0.7, 3.4, 0x3a322e, 33, 0.35, z));
      const f = new T.Mesh(new T.PlaneGeometry(3.2, 2.4).rotateY(-PI / 2), brasa(0xffb545)), P_ = [caja(0.24, 2.5, 3.3, 0x4b5056, 0, 0, 0)];
      f.position.set(33.42, 1.8, z);
      for (const y of [-0.8, 0, 0.8]) for (const w of [-1.1, 0, 1.1]) P_.push(caja(0.1, 0.16, 0.16, NEG, -0.14, y, w));
      const m = pon(P_);
      m.position.set(33.2, 1.95, z);
      g.add(f);
      return { f, z, abre(k, t) {
        m.position.y = 1.95 + 1.9 * k;
        f.material.color.setRGB(1, 0.62 + 0.12 * Math.sin(t * 9 + i), 0.18 + 0.1 * Math.sin(t * 7 + i));
      } };
    });
    CA.push(caja(14, 4.4, 9, 0xb79f82, -29.5, 2.2, 39.5), caja(14.8, 0.3, 9.8, 0x6b3f30, -29.5, 4.5, 39.5));
    for (let i = 0; i < 3; i++) CA.push(caja(1.6, 1.5, 0.1, 0x2a3036, -33.5 + i * 4, 2.4, 34.96), caja(0.1, 1.5, 1.6, 0x2a3036, -22.46, 2.4, 37 + i * 2.6));
    // el muro de alrededor y las fábricas del fondo
    for (const [w, d, x, z] of [[104, 0.4, 9, 48.4], [0.4, 80, 61, 8]]) CA.push(caja(w, 3, d, 0x9a7a62, x, 1.5, z), caja(w + 0.2, 0.2, d + 0.2, HOR, x, 3.1, z));
    for (const [x, z, w, d, h] of [[-20, -92, 60, 26, 15], [48, -104, 70, 30, 19], [112, -30, 34, 90, 14], [-104, -40, 30, 70, 12], [-112, 70, 34, 40, 10], [104, 80, 40, 40, 11]]) {
      CA.push(caja(w, h, d, 0x6e5a4e, x, h / 2, z));
      const n = Math.round(w / 10);
      for (let i = 0; i < n; i++) CA.push(caja(w / n, 0.4, d + 1, 0x4c4440, x - w / 2 + (i + 0.5) * w / n, h + 1.6, z, 0, 0.35));
    }
    H.lejos = [[-46, -84, 40], [16, -112, 52], [70, -92, 46], [118, 10, 44], [-100, -66, 36]];
    for (const [x, z, h] of H.lejos) CA.push([new T.CylinderGeometry(1.1, 1.9, h, 12), 0x5e4a40, [x, h / 2, z]]);
    // lo que hay siempre por el suelo de una fábrica: bidones, lingotes, traviesas, montones de mineral y postes de la luz
    const bid = (x, z, c, n = 1) => { for (let i = 0; i < n; i++) CA.push([cil(0.3, 0.9, 14), c, [x + (i % 3) * 0.66, 0.45 + Math.floor(i / 3) * 0.9, z + (i % 2) * 0.3]], [cil(0.31, 0.04, 14), AC2, [x + (i % 3) * 0.66, 0.6 + Math.floor(i / 3) * 0.9, z + (i % 2) * 0.3]]); };
    bid(27, 29, 0x7a3a2a, 3);
    bid(-20.8, 34.6, 0x4f5f58, 2);
    bid(-10.5, 24.5, 0x6a5a3a, 1);
    for (let i = 0; i < 24; i++) CA.push(caja(1.1, 0.22, 0.26, 0x5a5552, 25 + (i % 2) * 0.1, 0.13 + Math.floor(i / 6) * 0.24, 33 + (i % 6) * 0.32, Math.floor(i / 6) % 2 ? 0.04 : -0.03));
    for (let i = 0; i < 12; i++) CA.push(caja(2.4, 0.18, 0.24, 0x4a3828, -30, 0.1 + Math.floor(i / 4) * 0.2, 24 + (i % 4) * 0.32, 0.02 * (i % 3)));
    for (const [x, z, r, c] of [[-34, 26, 2.6, 0x64402f], [38, 40, 3.4, 0x2c2a2a], [48, 41, 2.8, 0x64402f], [-9.6, 12, 0.9, 0x8a7a66], [20, 44, 1.6, 0xa89e8e]])
      CA.push([new T.ConeGeometry(r, r * 0.62, 13, 3), c, [x, r * 0.3, z]], [new T.ConeGeometry(r * 0.7, r * 0.36, 11, 2), c, [x + r * 0.55, r * 0.17, z + r * 0.4]]);
    H.farolas = [[-24, 18], [24, 25], [-12, 37], [13, 37], [-36, 30]];
    H.farolas.forEach(([x, z], i) => {
      CA.push(bar([x, 0, z], [x, 7.6, z], 0.1, 0x5a4634, 7), bar([x, 7.2, z], [x + 1.1, 7.5, z], 0.04, AC2, 5), [new T.CylinderGeometry(0.1, 0.34, 0.2, 12), AC2, [x + 1.1, 7.4, z]], caja(1.4, 0.1, 0.1, 0x5a4634, x, 7, z));
      const n = H.farolas[i + 1];
      if (n) for (const s of [-0.5, 0.5]) for (let k = 0; k < 6; k++) {   // los cables, con su comba
        const p = u => [lerp(x, n[0], u) + s, 7.1 - 1.1 * 4 * u * (1 - u), lerp(z, n[1], u)];
        CA.push(bar(p(k / 6), p((k + 1) / 6), 0.018, NEG, 3));
      }
    });
    // la sirena: un poste con la bocina redonda arriba, en el tejado de las soplantes, y su caja con la palanca abajo
    CA.push(bar([35, 8, 10], [35, 15, 10], 0.13, AC, 8), [cil(0.62, 0.9, 18), 0x8f2a22, [35, 15.5, 10]], [new T.CylinderGeometry(0.3, 1.15, 0.5, 18), 0x6e211b, [35, 16.2, 10]],
      [new T.CylinderGeometry(1.15, 0.3, 0.4, 18), 0x6e211b, [35, 14.9, 10]], caja(0.3, 0.9, 0.6, ROJ, 32.8, 1.5, 9.4), bar([32.6, 1.5, 9.4], [32.2, 1.9, 9.4], 0.05, BAR, 6));
    // los silos del mineral, el coque y la caliza, y la cinta que los lleva al skip
    for (let i = 0; i < 4; i++) CA.push(caja(3.2, 2.6, 0.35, HOR, -46.2, 1.3, 1.1 + i * 6));
    CA.push(caja(0.35, 2.6, 18.4, HOR, -47.8, 1.3, 10.1), caja(0.35, 1.1, 18.4, HOR, -44.6, 0.55, 10.1), caja(1, 0.3, 21, NEG, -43.7, 1.2, 9), caja(0.12, 0.5, 21, AC, -43.15, 1.3, 9));
    for (let z = 0; z < 20; z += 4) CA.push(caja(1.1, 1.1, 0.2, AC2, -43.7, 0.55, z));
    CA.push(caja(5.6, 0.3, 4.4, HOR, -43.2, 0.05, -1.2), caja(5, 1.2, 0.25, HOR, -43.2, 0.6, 1), caja(5, 1.2, 0.25, HOR, -43.2, 0.6, -3.3));
    // la puerta por la que se vuelve
    const vuelta = portada('VOLVER A HOY', pintaPlaya);
    vuelta.position.z = 48.2;
    vuelta.rotation.y = PI;
    g.add(vuelta);
    pon(ES);
    pon(TJ, g, chapa);
    pon(CA);
    const cartel = (t, w, h, x, y, z, ry = 0) => {
      const o = new T.Mesh(new T.PlaneGeometry(w, h), MAT(0xffffff, 0.7, 0, { map: canvasTex(512, Math.round(512 * h / w), (c, W, Hh) => {
        c.fillStyle = '#e9dfc6';
        c.fillRect(0, 0, W, Hh);
        c.strokeStyle = '#7a2b20';
        c.lineWidth = 10;
        c.strokeRect(8, 8, W - 16, Hh - 16);
        c.fillStyle = '#7a2b20';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.font = `700 ${Hh * 0.5 | 0}px Georgia, serif`;
        c.fillText(t, W / 2, Hh / 2 + 4, W - 50);
      }) }));
      o.position.set(x, y, z);
      o.rotation.y = ry;
      g.add(o);
    };
    cartel('SOPLANTES', 5, 0.9, 46.5, 7.2, 8.44, PI);
    cartel('ACERÍA', 4, 0.9, 33.44, 6.7, 17.4, -PI / 2);
    cartel('MINERAL · COQUE · CALIZA', 7, 0.7, -44.38, 1.9, 10, PI / 2);

    // =====================================================================================
    //  EL PLANO INCLINADO Y SUS DOS VAGONETAS (skips): cuando una sube, la otra baja
    // =====================================================================================
    const SK = [], an = Math.atan2(SK1[1] - SK0[1], SK1[0] - SK0[0]), ca = Math.cos(an), sa = Math.sin(an), N = 26;
    for (const z of [-2, 2]) {
      SK.push(bar([SK0[0], SK0[1], z], [SK1[0] + 2, SK1[1] + 2, z], 0.2, AC, 6), bar([SK0[0] + sa * 2, SK0[1] - ca * 2 + 1.4, z], [SK1[0] + sa * 2, SK1[1] - ca * 2, z], 0.16, AC, 6));
      for (let i = 0; i < N; i++) {
        const [x, y] = skipEn(i / N), [u, w] = skipEn((i + 1) / N);
        SK.push(bar([x, y, z], [u + sa * 2, w - ca * 2, z], 0.075, AC, 4), bar([x + sa * 2, y - ca * 2, z], [x, y, z], 0.075, AC, 4));
      }
    }
    for (let i = 0; i <= N; i++) {
      const [x, y] = skipEn(i / N);
      SK.push(caja(0.18, 0.18, 4, AC2, x, y - 0.1, 0));
    }
    for (const z of [-1.55, -0.45, 0.45, 1.55]) SK.push(bar([SK0[0], SK0[1] + 0.12, z], [SK1[0], SK1[1] + 0.12, z], 0.05, 0x9a9288, 4));
    for (const s of [0.34, 0.72]) {   // las torres que lo aguantan
      const [x, y] = skipEn(s), h = y - 1.8;
      for (const z of [-2, 2]) for (const d of [-1.3, 1.3]) SK.push(bar([x + d * 0.9, 0, z * 1.05], [x + d * 0.3, h, z], 0.16, AC, 5));
      for (let k = 0; k < 4; k++) for (const z of [-2, 2]) SK.push(bar([x - 1, h * k / 4, z], [x + 1, h * (k + 1) / 4, z], 0.07, AC, 4));
    }
    // la caseta del torno, sobre su torre, y los cables que tiran de las vagonetas
    SK.push(caja(5, 3.4, 4.6, LAD, -36, 11.2, -6.6), caja(5.4, 0.3, 5, HOR, -36, 13, -6.6), caja(0.1, 1.4, 1.6, 0x2a3036, -33.46, 11.4, -6.6));
    for (const [x, z] of e4) SK.push(caja(0.4, 9.6, 0.4, AC2, -36 + x * 2.2, 4.8, -6.6 + z * 2));
    for (const z of [-1, 1]) SK.push(bar([-34, 12.6, -5], [SK1[0], SK1[1] + 3.4, z], 0.04, NEG, 4), [cil(0.7, 0.2, 18), AC2, [SK1[0], SK1[1] + 3.2, z], [PI / 2, 0, 0]]);
    SK.push(caja(0.3, 3.6, 3, AC, SK1[0] - 0.3, SK1[1] + 1.8, 0));
    pon(SK);
    const lado_ = new T.Shape([[-1.15, 0.3], [0.7, 0.3], [1.2, 0.9], [1.2, 1.35], [-0.7, 1.35], [-1.15, 0.9]].map(p => new T.Vector2(...p)));   // de lado, con el pico por donde vuelca
    const cuba = mergeParts([[new T.ExtrudeGeometry(lado_, { depth: 0.95, bevelEnabled: false }), 0xb9bcba, [0, 0, -0.475]], caja(0.1, 0.8, 1, 0x8b8f8c, -0.5, 0.8, 0), ...[-0.7, 0.7].flatMap(x => [-0.5, 0.5].map(z => [cil(0.2, 0.1, 10), NEG, [x, 0.2, z], [PI / 2, 0, 0]]))]);
    const monton = new T.SphereGeometry(1, 12, 5, 0, TAU, 0, PI / 2), COLM = [0x5c392b, 0x232324, 0xc9c2b2];
    H.COLM = COLM;
    H.skips = [-1, 1].map(z => {
      const o = new T.Group(), m = new T.Mesh(cuba, VC), k = new T.Mesh(monton, MAT(COLM[0], 1, 0));
      k.scale.set(0.9, 0.4, 0.42);
      k.position.set(0.25, 1.32, 0);
      k.visible = false;
      m.castShadow = true;
      o.add(m, k);
      g.add(o);
      return { o, k, z, pon(s, vuelca = 0) {
        const [x, y] = skipEn(s);
        o.position.set(x, y + 0.1, z);
        o.rotation.z = an - vuelca * 1.9;
      } };
    });

    // =====================================================================================
    //  LOS TRENES: la locomotora de vapor con su ténder y tres tolvas, y las cucharas del hierro
    // =====================================================================================
    const rueda = (r, an_, c) => {   // un eje con sus dos ruedas de radios; gira en Z
      const L = [[cil(0.08, an_, 8), AC2, [0, 0, 0], [PI / 2, 0, 0]]];
      for (const z of [-an_ / 2, an_ / 2]) {
        L.push([new T.TorusGeometry(r - 0.06, 0.07, 6, 22), c, [0, 0, z]], [cil(0.13, 0.16, 10), c, [0, 0, z], [PI / 2, 0, 0]]);
        for (let i = 0; i < 5; i++) L.push(caja(2 * r - 0.12, 0.07, 0.06, c, 0, 0, z, 0, i * PI / 5));
      }
      return mergeParts(L);
    };
    const RM = rueda(0.56, 1.12, 0x26282b), RC = rueda(0.36, 1.12, 0x2f2a27);
    function ejes(o, L, G, r) {
      return L.map(x => {
        const m = new T.Mesh(G, VC);
        m.position.set(x, r + 0.19, 0);
        o.add(m);
        return m;
      });
    }
    function locomotora() {   // mira hacia +X
      const o = new T.Group(), L = [], NG = 0x202428, LT = 0xb08a3a;
      L.push([cil(0.68, 4.6, 22), NG, [0.7, 1.95, 0], [0, 0, PI / 2]], [cil(0.74, 1.1, 22), 0x17191b, [3.2, 1.95, 0], [0, 0, PI / 2]], [cil(0.62, 0.12, 20), 0x2c3034, [3.8, 1.95, 0], [0, 0, PI / 2]]);
      for (const x of [-1, 0.2, 1.4, 2.6]) L.push([cil(0.7, 0.07, 22), LT, [x, 1.95, 0], [0, 0, PI / 2]]);
      L.push([new T.CylinderGeometry(0.3, 0.2, 1, 14), 0x141516, [3.2, 3.1, 0]], [cil(0.34, 0.14, 14), LT, [3.2, 3.6, 0]], [cil(0.32, 0.55, 16), NG, [1.2, 2.8, 0]],
        [new T.SphereGeometry(0.32, 14, 6, 0, TAU, 0, PI / 2), NG, [1.2, 3.07, 0]], [cil(0.24, 0.4, 14), LT, [-0.2, 2.75, 0]]);
      L.push([cil(0.2, 0.26, 14), 0xd9d2bd, [3.7, 2.85, 0], [0, 0, PI / 2]], caja(0.1, 0.3, 0.1, NG, 3.6, 2.6, 0));   // el farol
      L.push(caja(7, 0.26, 1.5, 0x17191b, 0.6, 1.15, 0), caja(0.24, 0.5, 2.1, ROJ, 4.2, 1.05, 0));
      for (const z of [-1, 1]) L.push([cil(0.14, 0.3, 12), NG, [4.45, 1.05, z * 0.7], [0, 0, PI / 2]], caja(1.1, 0.5, 0.4, NG, 3.1, 0.75, z * 0.86), caja(5.4, 0.07, 0.4, 0x3a3d40, 0.8, 1.42, z * 0.9),
        caja(0.07, 1.7, 1.15, NG, -1.65, 2.2, z * 0.5), caja(1.5, 1, 0.08, NG, -2.35, 1.75, z * 1), caja(0.1, 0.9, 0.08, NG, -3.05, 2.7, z), bar([-1.6, 2.3, z * 0.8], [3.6, 2.3, z * 0.76], 0.025, LT, 5));
      L.push(caja(2, 0.1, 2.3, 0x17191b, -2.35, 3.2, 0), caja(1.5, 0.1, 2, OX, -2.35, 1.3, 0));
      // el ténder, con su carbón
      L.push(caja(3.3, 1.2, 1.9, NG, -5.3, 1.75, 0), caja(3.3, 0.2, 1.6, 0x17191b, -5.3, 1, 0), caja(0.2, 0.4, 2, ROJ, -7, 1, 0), [new T.SphereGeometry(1, 12, 5, 0, TAU, 0, PI / 2), 0x111112, [-5.2, 2.3, 0], [0, 0, 0], [1.4, 0.5, 0.8]]);
      pon(L, o);
      const G = ejes(o, [2, 0.85, -0.3, -1.45], RM, 0.56), Gc = ejes(o, [3.4, -4.5, -6.1], RC, 0.36), bi = [-1, 1].map(z => {
        const m = new T.Mesh(mergeParts([caja(3.7, 0.12, 0.07, 0xa9a397, 0.28, 0, 0), bar([0.85, 0, 0.06], [3.1, 0.1, 0.06], 0.05, 0xa9a397, 6)]), VC);
        o.add(m);
        return { m, z };
      });
      o.rueda = d => {
        const a = d / 0.56;
        for (const m of G) m.rotation.z = -a;
        for (const m of Gc) m.rotation.z = -d / 0.36;
        for (const b of bi) {
          const w = -a + (b.z > 0 ? PI / 2 : 0);
          b.m.position.set(Math.cos(w) * 0.26, 0.75 + Math.sin(w) * 0.26, b.z * 0.68);
        }
      };
      o.rueda(0);
      o.humo = [3.2, 3.8];
      return o;
    }
    const tolvaG = (() => {   // la tolva de mineral, con las bocas por abajo
      const L = [], c = 0x4a3630, W = 1.05, S_ = [[-2.4, 3], [2.4, 3], [2.4, 2.3], [0.9, 1.05], [-0.9, 1.05], [-2.4, 2.3]], F = new T.Shape(S_.map(p => new T.Vector2(...p)));
      for (const z of [-W, W]) L.push([new T.ExtrudeGeometry(F, { depth: 0.06, bevelEnabled: false }), c, [0, 0, z - 0.03]]);
      for (const x of [-1, 1]) L.push(caja(0.07, 0.72, 2 * W, c, x * 2.4, 2.65, 0), caja(0.07, 1.98, 2 * W, 0x3b2b26, x * 1.65, 1.68, 0, 0, -x * 0.876), caja(0.14, 1.7, 0.14, NEG, x * 2.35, 1.9, 0.95), caja(0.14, 1.7, 0.14, NEG, x * 2.35, 1.9, -0.95),
        caja(0.4, 0.24, 1.7, NEG, x * 2.55, 0.95, 0));
      for (const x of [-0.8, 0.8]) for (const z of [-W - 0.05, W + 0.05]) L.push(caja(0.09, 1.5, 0.08, 0x3b2b26, x, 2.2, z));
      L.push(caja(5, 0.2, 0.9, NEG, 0, 0.92, 0), bar([2.6, 0.95, 0], [3.2, 0.95, 0], 0.06, NEG, 6), bar([-2.6, 0.95, 0], [-3.2, 0.95, 0], 0.06, NEG, 6));
      return mergeParts(L);
    })();
    const tren = H.tren = new T.Group(), loco = locomotora();
    loco.position.x = 7.6;
    tren.add(loco);
    tren.rotation.y = PI / 2;
    tren.position.set(VIA_T, 0, 10);   // las tolvas, delante de los silos; pon(d): metros que le faltan para llegar (o que ya se ha pasado, en negativo)
    H.tolvas = [-6, 0, 6].map((x, i) => {
      const o = new T.Group(), m = new T.Mesh(tolvaG, VC), k = new T.Mesh(monton, MAT(COLM[[1, 2, 0][i]], 1, 0));
      m.castShadow = m.receiveShadow = true;
      k.position.y = 2.6;
      o.add(m, k);
      o.ej = ejes(o, [-1.7, 1.7], RC, 0.36);
      o.position.x = x - 6;
      tren.add(o);
      return { o, q: [1, 2, 0][i], llena(s) {
        k.visible = s > 0.02;
        k.scale.set(2.2, 0.2 + 0.75 * s, 0.98);
        k.position.y = 1.5 + 1.25 * s;
      } };
    });
    tren.position.z = 4;
    H.ponTren = d => {
      tren.position.z = 4 + d;
      loco.rueda(-d);
      for (const t of H.tolvas) for (const e of t.o.ej) e.rotation.z = d / 0.36;
      tren.visible = Math.abs(d) < 106;
    };
    g.add(tren);
    H.boca = () => [VIA_T, 3.85, 4 + tren.position.z - 4 - 10.8];   // la chimenea de la locomotora
    H.silos = [16, 10, 4].map((z, i) => {   // cada uno, delante de su tolva
      const m = new T.Mesh(monton, MAT(COLM[H.tolvas[i].q], 1, 0));
      m.position.set(-46.2, 0.05, z);
      g.add(m);
      m.castShadow = m.receiveShadow = true;
      return { q: H.tolvas[i].q, z, llena(s) { m.scale.set(1.5, 0.3 + 1.7 * s, 2.7); } };
    });
    // las cucharas: tres del hierro, con una locomotora pequeña, y el pote de la escoria
    const cucharaG = (c => mergeParts([[new T.CylinderGeometry(1.45, 1.15, 2.1, 20, 1, true), c, [0, 2.1, 0]], [new T.CylinderGeometry(1.3, 1, 2.05, 20, 1, true), 0x2b211d, [0, 2.12, 0]], [cil(1.15, 0.12, 20), c, [0, 1.06, 0]],
      [new T.TorusGeometry(1.42, 0.12, 6, 22), 0x3a322e, [0, 3.14, 0], [PI / 2, 0, 0]], caja(3.6, 0.3, 1.3, NEG, 0, 0.72, 0), caja(0.5, 1.6, 0.3, AC2, 0, 1.5, 1.5), caja(0.5, 1.6, 0.3, AC2, 0, 1.5, -1.5),
      bar([1.8, 0.8, 0], [2.4, 0.8, 0], 0.07, NEG, 6), bar([-1.8, 0.8, 0], [-2.4, 0.8, 0], 0.07, NEG, 6)]))(0x6a4636);
    const cubaM = MAT(0xffffff, 0.8, 0.2, { vertexColors: true, side: T.DoubleSide });
    const cuchara = (padre, x) => {
      const o = new T.Group(), m = new T.Mesh(cucharaG, cubaM), b = new T.Mesh(new T.CircleGeometry(1.3, 22).rotateX(-PI / 2), brasa(0xffa233));
      m.castShadow = true;
      o.add(m, b);
      o.ej = ejes(o, [-1.1, 1.1], RC, 0.36);
      o.position.x = x;
      padre.add(o);
      return { o, llena(s, c) {
        b.visible = s > 0.02;
        b.position.y = 1.15 + 1.75 * s;
        b.scale.setScalar(0.8 + 0.2 * s);
        if (c) b.material.color.set(c);
      } };
    };
    const convoy = new T.Group(), lo2 = locomotora();
    convoy.rotation.y = PI / 2;
    lo2.position.set(11.6, 0, 0);
    convoy.add(lo2);
    H.cuch = [0, -4.9, -9.8].map(x => cuchara(convoy, x));
    g.add(convoy);
    H.ponCuch = d => {   // d: metros que ha avanzado; con 0, la primera debajo del chorro
      convoy.position.set(VIA_C, -3.62, 13.4 - d);
      lo2.rueda(d);
      for (const c of H.cuch) for (const e of c.o.ej) e.rotation.z = -d / 0.36;
      convoy.visible = d < 78;
    };
    H.boca2 = () => [VIA_C, 0.3, convoy.position.z - 14.8];
    const cv = new T.Group();
    cv.position.set(VIA_E, -3.62, 8.9);
    cv.rotation.y = PI / 2;
    g.add(cv);
    H.pote = cuchara(cv, 0);

    // ---- las máquinas de la piquera: la que perfora y el cañón de barro. Giran sobre su poste hasta ponerse delante
    const maquina = (x, z, P_) => {
      const o = new T.Group();
      o.position.set(x, 0, z);
      pon(P_, o);
      g.add(o);
      return o;
    };
    H.perfora = maquina(3.4, 9.6, [[cil(0.42, 1.9, 14), 0x6b3f2c, [0, 0.95, 0]], [cil(0.75, 0.24, 16), 0x55606a, [0, 1.95, 0]], caja(4.6, 0.3, 0.42, 0x8a6a2c, 2.1, 1.6, 0), caja(0.9, 0.5, 0.6, AC2, 0.5, 1.7, 0), bar([1, 1.42, 0], [5.6, 1.18, 0], 0.055, 0xb8b2a6, 6)]);
    H.canon = maquina(-3.4, 9.6, [[cil(0.48, 1.6, 14), 0x4d555c, [0, 0.8, 0]], [cil(0.4, 2.7, 16), 0x6b3f2c, [1.9, 1.35, 0], [0, 0, PI / 2]], [new T.CylinderGeometry(0.17, 0.4, 1.3, 14), 0x55606a, [3.9, 1.35, 0], [0, 0, -PI / 2]], caja(1.6, 0.35, 0.5, AC2, 0.6, 1.55, 0)]);
    // la flecha que dice adónde hay que ir
    const fl = new T.Mesh(new T.ConeGeometry(0.42, 0.9, 4).rotateX(PI), brasa(0xffd21f)), aro = new T.Mesh(new T.RingGeometry(0.85, 1.1, 30).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: 0xffd21f, transparent: true, opacity: 0.75, toneMapped: false, depthWrite: false }));
    H.fl = fl;
    H.aro = aro;
    g.add(fl, aro);
    // el resplandor del líquido: manchas de luz que se suman, sin gastar luces de verdad
    const halo = canvasTex(64, 64, (c, w, h) => {
      const k = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      k.addColorStop(0, 'rgba(255,190,110,1)');
      k.addColorStop(0.4, 'rgba(255,120,40,.38)');
      k.addColorStop(1, 'rgba(255,80,10,0)');
      c.fillStyle = k;
      c.fillRect(0, 0, w, h);
    });
    H.brilla = [[0, 1.2, 5.6, 11], [0.5, 0.8, 12, 9], [9, 0.6, 13.4, 10], [17.4, 0.3, 13.4, 9], [-6, 1, 3, 8], [-14, 0.6, 7.4, 8]].map(([x, y, z, s]) => {
      const m = new T.Sprite(new T.SpriteMaterial({ map: halo, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: false }));
      m.position.set(x, y, z);
      m.scale.set(s, s * 0.7, 1);
      m.visible = false;
      g.add(m);
      return m;
    });
    H.luz = (i, k) => {
      H.brilla[i].visible = k > 0.01;
      H.brilla[i].material.opacity = k;
    };

    // la noche y la luz del hierro: k, cuánto ha oscurecido; f, cuánto alumbra lo que corre; izq: la escoria
    const fu = new T.PointLight(0xff9448, 0, 60, 1.5), bom = H.farolas.map(([x, z]) => [x + 1.1, 7.25, z]).concat([[-9, 11.4, 14], [9, 11.4, 14], [0, 13, 7], [-41, 5, 1.5]]).map(p => {
      const m = new T.Sprite(new T.SpriteMaterial({ map: halo, color: 0xffd9a0, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: false }));
      m.position.set(...p);
      m.scale.set(2.6, 2.6, 1);
      g.add(m);
      return m;
    }), dia = [new T.Color(0xffffff), new T.Color(0x3a4460)], nie = [new T.Color(0xb9a288), new T.Color(0x2a2a36)];
    g.add(fu);
    H.ambiente = (k, f, izq) => {
      sol.intensity = lerp(3.6, 0.8, k);
      hemi_.intensity = lerp(1.7, 1.15, k);
      sc.environmentIntensity = lerp(0.7, 0.4, k);
      cielo.material.color.lerpColors(dia[0], dia[1], k);
      sc.fog.color.lerpColors(nie[0], nie[1], k);
      for (const m of bom) m.material.opacity = 0.9 * k;
      fu.intensity = 80 * f;
      fu.position.set(izq ? -6 : 2.4, 2.6, izq ? 5 : 10);
    };
    // =====================================================================================
    //  EL HUMO, EL POLVO Y LAS CHISPAS: puntos que se reutilizan
    // =====================================================================================
    function nube(n, suma) {
      const G = new T.BufferGeometry(), p = new Float32Array(n * 3), c = new Float32Array(n * 4), t = new Float32Array(n), V = Array.from({ length: n }, () => ({ v: 0 }));
      G.setAttribute('position', new T.BufferAttribute(p, 3));
      G.setAttribute('aC', new T.BufferAttribute(c, 4));
      G.setAttribute('aT', new T.BufferAttribute(t, 1));
      const uA = { value: 500 }, m = new T.Points(G, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: suma ? T.AdditiveBlending : T.NormalBlending, uniforms: { uA, tR: { value: NOISE.noise } },
        vertexShader: `attribute vec4 aC; attribute float aT; varying vec4 vC; varying vec2 vS; uniform float uA;
          void main() { vC = aC; vS = vec2(fract(float(gl_VertexID) * 0.371), fract(float(gl_VertexID) * 0.713)); vec4 q = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * q; gl_PointSize = min(${suma ? '26.0' : '420.0'}, aT * uA / max(0.5, -q.z)); }`,
        fragmentShader: `varying vec4 vC; varying vec2 vS; uniform sampler2D tR; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; float a = vC.a * ${suma ? 'smoothstep(1.0, 0.1, d)' : 'smoothstep(1.0, 0.15, d + 0.55 * (texture2D(tR, gl_PointCoord * 0.35 + vS).r - 0.5))'}; if (a < 0.004) discard; gl_FragColor = vec4(vC.rgb, a); }` }));
      m.frustumCulled = false;
      g.add(m);
      let i = 0;
      // vida v (segundos), tamaño s que crece k por segundo, peso w
      return { echa(x, y, z, vx, vy, vz, v, s, k, w, r, gr, b, a) {
        const o = V[i];
        Object.assign(o, { v, v0: v, vx, vy, vz, s, k, w, a });
        p.set([x, y, z], i * 3);
        c.set([r, gr, b, a], i * 4);
        i = (i + 1) % n;
      }, tick(dt) {
        uA.value = renderer.domElement.height * 0.9;
        for (let j = 0; j < n; j++) {
          const o = V[j];
          if (!(o.v > 0)) {
            t[j] = c[j * 4 + 3] = 0;
            continue;
          }
          o.v -= dt;
          o.vy -= o.w * dt;
          p[j * 3] += o.vx * dt;
          p[j * 3 + 1] += o.vy * dt;
          p[j * 3 + 2] += o.vz * dt;
          if (suma && p[j * 3 + 1] < 0.06 && o.vy < 0 && p[j * 3] < 15.8) {   // la chispa bota en el suelo
            p[j * 3 + 1] = 0.06;
            o.vy *= -0.35;
            o.vx *= 0.6;
            o.vz *= 0.6;
          }
          const u = clamp(o.v / o.v0, 0, 1);
          t[j] = o.s + o.k * (o.v0 - o.v);
          c[j * 4 + 3] = o.a * (suma ? u : Math.min(1, u * 1.6) * Math.min(1, (1 - u) * 8));
        }
        for (const q_ of Object.values(G.attributes)) q_.needsUpdate = true;
      } };
    }
    H.humo = nube(IS_MOBILE ? 260 : 420, false);
    H.chispa = nube(IS_MOBILE ? 260 : 520, true);
    H.mira = (x, z) => {   // el sol y el cielo van con quien mira
      sol.target.position.set(O[0] + x, O[1], O[2] + z);
      sol.position.set(O[0] + x + 62, O[1] + 58, O[2] + z + 50);
      cielo.position.copy(camera.position);
    };
    H.ponTren(140);
    H.ponCuch(0);
    H.skips[0].pon(0);
    H.skips[1].pon(1);
    H.silos.forEach(s => s.llena(0.12));
    H.cuch.forEach(c => c.llena(0));
    H.pote.llena(0);
    return H;
  }
  return { portada, pintaFabrica, ANCHO, O, CAJAS, CIRC, libre, crea, skipEn, TOLVA, SK0, SK1, radio };
})();
