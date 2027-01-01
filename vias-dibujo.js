'use strict';
// =====================================================================================
//  LA CARRETERA DE DOS ALTURAS, dibujada: el asfalto nuevo, el talud de tierra, los bordillos, las rayas y la isleta de la rotonda del Náutico.
//  Las medidas y las alturas están en vias.js. pon() la llama calles.js con su asfalto, para que lo nuevo y lo viejo sean el mismo.
// =====================================================================================
const VIADIB = (() => {
  const { Z0, Z1, ui, li, lo, rampa, RAMPAS, ARCEN, ROT } = VIAS;
  function pon(asfalto, raya) {
    const RP = { repeat: true }, az = (i, k) => { const s = Math.sin(i * 57.3 + k * 191.1) * 43758.5453; return s - Math.floor(s); };
    const tierraT = canvasTex(512, 512, c => {
      c.fillStyle = '#c9a77c';
      c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 26; i++) {   // manchas más claras y más rojizas
        const x = Math.random() * 512, y = Math.random() * 512, r = 30 + Math.random() * 70, g = c.createRadialGradient(x, y, 0, x, y, r), k = i % 2 ? '226,203,168' : '176,128,84';
        g.addColorStop(0, `rgba(${k},.42)`);
        g.addColorStop(1, `rgba(${k},0)`);
        for (const a of [-512, 0, 512]) for (const b of [-512, 0, 512]) { c.setTransform(1, 0, 0, 1, a, b); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
      }
      c.setTransform(1, 0, 0, 1, 0, 0);
      for (let i = 0; i < 15000; i++) {   // arena, chinas y alguna piedra
        const g = Math.random(), s = i % 90 ? 1 + Math.random() * 2 : 4 + Math.random() * 6;
        c.fillStyle = `rgba(${150 + g * 90 | 0},${122 + g * 84 | 0},${88 + g * 74 | 0},.5)`;
        c.beginPath();
        c.ellipse(Math.random() * 512, Math.random() * 512, s, s * 0.7, g * 3, 0, TAU);
        c.fill();
      }
    }, RP);
    const mA = MAT(0xffffff, 0.95, 0, { map: asfalto, envMapIntensity: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    const mT = MAT(0xffffff, 0.97, 0, { map: tierraT, vertexColors: true, envMapIntensity: 0.45 }), mB = MAT(0xffffff, 0.85, 0, { vertexColors: true });
    const y = (x, z) => gH0(x, z);
    // ---- el suelo: cada trozo de 120 m, una malla de asfalto y otra de tierra
    const norm = (x, z) => { const a = y(x - 0.6, z) - y(x + 0.6, z), b = y(x, z - 0.6) - y(x, z + 0.6), l = Math.hypot(a, 1.2, b); return [a / l, 1.2 / l, b / l]; };
    function banda(G, z0, z1, x0, x1, n, sube, e, col) {   // entre los bordes x0(z) y x1(z), en n columnas
      let ant = -1;
      for (let z = z0; ; z = Math.min(z1, z + 2)) {
        const a = x0(z), b = x1(z), k = G.p.length / 3;
        for (let i = 0; i <= n; i++) {
          const t = i / n, x = lerp(a, b, t), q = col ? col(t, x, z) : [1, 1, 1];
          G.v(x, y(x, z) + sube, z, ...norm(x, z), x / e, z / e, ...q);
        }
        if (ant >= 0) for (let i = 0; i < n; i++) G.quad(ant + i, k + i, k + i + 1, ant + i + 1);
        ant = k;
        if (z >= z1) break;
      }
    }
    const tono = (t, x, z) => {   // la parte de arriba, pisada y clara; la cuesta, más rojiza; por las rampas, grava
      const r = rampa(z), c = smooth(0.25, 0.5, t) * (1 - smooth(0.85, 1, t)) * (1 - r), k = 0.97 + 0.06 * Math.sin(x * 1.3 + z * 0.7);
      return [lerp(1.08, 0.9, c) * k, lerp(1.1, 0.84, c) * k, lerp(1.16, 0.76, c) * k].map(v => v * (1 + 0.08 * r));
    };
    const fin = (z, i) => lo(z) + ARCEN - 0.15 + 0.3 * Math.sin(z * 0.9);
    for (let z = Z0; z < Z1; z += 120) {
      const e = Math.min(Z1, z + 120), A = new Geo(), S = new Geo();
      banda(A, z, e, v => ui(v) - 4.3, ui, 2, 0.045, 7);
      banda(A, z, e, li, lo, 3, 0.045, 7);
      banda(S, z, e, ui, li, 9, 0.025, 4, tono);
      banda(S, z, e, lo, fin, 2, 0.025, 4, (t, x, v) => tono(0.5 * t, x, v));
      const R = RAMPAS[1];
      if (R[0] < e && R[1] > z) banda(A, R[0] + 1.5, R[1] - 1.5, v => ui(v) - 0.1, v => li(v) + 0.1, 6, 0.05, 7);
      for (const [G, m] of [[A, mA], [S, mT]]) { const o = new T.Mesh(G.build(), m); o.receiveShadow = true; world.add(o); }
    }
    // ---- los bordillos: por los dos lados del talud; en la punta, blancos y negros. Un coche los sube
    const B = new Geo(), PIE = [0.74, 0.72, 0.67], BLA = [0.95, 0.94, 0.9], NEG = [0.13, 0.13, 0.14];
    const dado = (a, b, c, d, alto, col) => {   // de a-b a c-d, redondeado por arriba
      const L = Math.hypot(c - a, d - b) || 1, nx = -(d - b) / L, nz = (c - a) / L, ya = gH0(a, b), yb = gH0(c, d);
      let p = -1;
      for (const [o, h, n, m] of [[-0.13, -0.05, -1, 0], [-0.12, alto * 0.75, -0.8, 0.6], [-0.06, alto, -0.3, 1], [0.06, alto, 0.3, 1], [0.12, alto * 0.75, 0.8, 0.6], [0.13, -0.05, 1, 0]]) {
        const k = G4(a + nx * o, ya + h, b + nz * o, c + nx * o, yb + h, d + nz * o, nx * n, m, nz * n, col);
        if (p >= 0) B.i.push(p, k, k + 1, p, k + 1, p + 1);
        p = k;
      }
    };
    const G4 = (x, h, z, X, H_, Z, nx, ny, nz, c) => { const k = B.v(x, h, z, nx, ny, nz, 0, 0, ...c); B.v(X, H_, Z, nx, ny, nz, 0, 0, ...c); return k; };
    for (const [f, hasta] of [[ui, Z1 - 1], [li, Z1 - 1]]) for (let z = Z0 + 0.4, i = 0; z < hasta; z += z < 62 ? 0.7 : 2, i++) {
      const e = z + (z < 62 ? 0.7 : 2);
      if (RAMPAS.some(([a, b]) => e > a && z < b)) continue;
      dado(f(z), z, f(e), e, 0.17, z < 62 ? i % 2 ? NEG : BLA : PIE);
    }
    dado(ui(Z0 + 0.4), Z0 + 0.4, li(Z0 + 0.4), Z0 + 0.4, 0.17, BLA);
    for (let z = 30; z < Z1 - 1; z += 3) dado(lo(z) + 0.12, z, lo(z + 3) + 0.12, z + 3, 0.05, PIE);   // el canto del lado del bosque
    // ---- la isleta: anillo de piedra, césped abombado y el parterre de tierra
    const { x: X, z: Z, r: R } = ROT, GR = new Geo(), n = 48, h0 = gH0(X, Z);
    const aro = (G, r0, y0, r1, y1, c0, c1, ny) => {
      for (let i = 0; i <= n; i++) {
        const a = i / n * TAU, k = G.v(X + r0 * Math.cos(a), h0 + y0, Z + r0 * Math.sin(a), Math.cos(a) * (1 - ny), ny, Math.sin(a) * (1 - ny), (X + r0 * Math.cos(a)) / 4, (Z + r0 * Math.sin(a)) / 4, ...c0);
        G.v(X + r1 * Math.cos(a), h0 + y1, Z + r1 * Math.sin(a), Math.cos(a) * (1 - ny), ny, Math.sin(a) * (1 - ny), (X + r1 * Math.cos(a)) / 4, (Z + r1 * Math.sin(a)) / 4, ...c1);
        if (i < n) G.i.push(k, k + 1, k + 3, k, k + 3, k + 2);
      }
    };
    aro(B, R, 0.02, R - 0.1, 0.2, BLA, BLA, 0.1);
    aro(B, R - 0.1, 0.2, 9.3, 0.24, [0.86, 0.82, 0.74], [0.8, 0.75, 0.66], 1);
    for (let i = 0; i < n; i += 2) {   // la banda de tacos blancos
      const a = (i + 0.5) / n * TAU;
      dado(X + 9.45 * Math.cos(a - 0.05), Z + 9.45 * Math.sin(a - 0.05), X + 9.45 * Math.cos(a + 0.05), Z + 9.45 * Math.sin(a + 0.05), 0.34, BLA);
    }
    const V1 = [1, 1, 1];
    for (const [a, b] of [[9.3, 7], [7, 4.5], [4.5, 2.2], [2.2, 0.01]]) aro(GR, a, 0.24 + 0.5 * (1 - (a / 9.3) ** 2), b, 0.24 + 0.5 * (1 - (b / 9.3) ** 2), V1, V1, 1);
    const cesped = canvasTex(256, 256, c => {
      c.fillStyle = '#5f8a3a';
      c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 9000; i++) {
        const g = Math.random(), x = Math.random() * 256, v = Math.random() * 256;
        c.strokeStyle = `rgba(${66 + g * 70 | 0},${112 + g * 66 | 0},${36 + g * 34 | 0},.6)`;
        c.beginPath(); c.moveTo(x, v); c.lineTo(x + (g - 0.5) * 5, v - 3 - g * 5); c.stroke();
      }
    }, RP);
    const pieza = (G, m) => { const o = new T.Mesh(G.build(), m); o.receiveShadow = true; world.add(o); };
    mB.side = T.DoubleSide;
    pieza(B, mB);
    pieza(GR, MAT(0xffffff, 0.95, 0, { map: cesped, side: T.DoubleSide, envMapIntensity: 0.45 }));
    // ---- las rayas
    const giro = (f, z) => Math.atan2(4, f(z + 2) - f(z - 2)), medio = z => (li(z) + lo(z)) / 2;
    for (let z = 27; z < Z1 - 3; z += 3) {   // los dos cantos de la de abajo, y la doble de la de arriba
      raya(lo(z) - 0.3, z, giro(lo, z), 1.55, 0.06);
      if (!(z > RAMPAS[1][0] - 1 && z < RAMPAS[1][1] + 1)) {
        raya(li(z) + 0.35, z, giro(li, z), 1.55, 0.06);
        raya(ui(z) - 0.4, z, giro(ui, z), 1.55, 0.06);
        raya(ui(z) - 0.72, z, giro(ui, z), 1.55, 0.06);
      }
    }
    for (let z = 50; z < Z1 - 3; z += 7.5) raya(medio(z), z, giro(medio, z), 1.5, 0.06);
    for (let z = 29; z < 48; z += 3) raya(medio(z), z, giro(medio, z), 1.55, 0.07);
    for (let i = 0; i < 7; i++) raya(lerp(li(24) + 0.9, lo(24) - 0.9, i / 6), 22.6, 0, 0.3, 0.17);   // el ceda el paso de la rotonda
  }
  return { pon };
})();
