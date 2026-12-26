'use strict';
// =====================================================================================
//  EL FARO DE CANET, a partir de la foto que mandó el usuario: torre redonda de piedra clara, alta y estrecha, con sus cuatro
//  ventanitas en fila, el anillo de abajo, el balcón sobre ménsulas con su barandilla y la linterna negra de cúpula roja con veleta.
//  La casa de teja de los pies ya estaba en el plano; alrededor, el muro crema de celosía con pilares rojos.
//  Lo llama tierra.js con pon(). F es el sitio: delante es hacia el mar (−z).
// =====================================================================================
const FARO = (() => {
  const F = { x: -557, z: 345 }, H = 27.5, R0 = 2.45, R1 = 1.9;
  const PIEDRA = 0xd9cbaa, CREMA = 0xf1e6b9, GRANATE = 0x8e3227, NEGRO = 0x15181a, ROJO = 0xa52a20;
  const radio = y => lerp(R0, R1, clamp(y / H, 0, 1));

  const piedra = () => canvasTex(512, 512, c => {   // sillares pequeños, de hilada en hilada
    c.fillStyle = '#d6c8a8';
    c.fillRect(0, 0, 512, 512);
    for (let f = 0; f < 32; f++) {
      let x = -((f * 37) % 30);
      while (x < 512) {
        const w = 18 + Math.random() * 26, g = 0.88 + Math.random() * 0.17;
        c.fillStyle = `rgb(${216 * g | 0},${201 * g | 0},${168 * g | 0})`;
        c.fillRect(x + 1, f * 16 + 1, w - 2, 14);
        if (Math.random() < 0.2) {
          c.fillStyle = 'rgba(110,88,60,.3)';
          c.fillRect(x + 2, f * 16 + 11, w * Math.random(), 3);
        }
        x += w;
      }
    }
  }, { repeat: true });

  // ---- el muro: zócalo rojo, celosía de bloques y pilares rojos
  function muro(M, a, b) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 3.2)), h = -Math.atan2(b[1] - a[1], b[0] - a[0]), en = t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
    const pieza = (t, y, l, al, g, col) => {
      const [x, z] = en(t);
      M.push([new T.BoxGeometry(l, al, g), col, [x, y, z], [0, h, 0]]);
    };
    pieza(0.5, 0.1, L, 0.5, 0.2, GRANATE);
    for (const y of [0.42, 0.98, 1.54]) pieza(0.5, y, L, 0.13, 0.16, CREMA);
    for (let u = 0.2; u < L; u += 0.4) pieza(u / L, 0.98, 0.13, 1.1, 0.12, CREMA);
    for (let i = 0; i <= n; i++) pieza(i / n, 0.85, 0.3, 1.8, 0.3, GRANATE);
  }

  function pon() {
    const g = new T.Group(), M = [], cil = (r1, r0, h, y, col, n = 28) => M.push([new T.CylinderGeometry(r1, r0, h, n), col, [0, y, 0]]);
    g.position.set(F.x, groundH(F.x, F.z), F.z);
    world.add(g);
    const map = piedra(), tubo = new T.CylinderGeometry(R1, R0, H + 1, 32, 1, true), uv = tubo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 6);
    const torre = new T.Mesh(tubo, MAT(0xffffff, 0.92, 0, { map }));
    torre.position.y = (H - 1) / 2;
    torre.castShadow = torre.receiveShadow = true;
    g.add(torre);

    cil(radio(3) + 0.16, radio(3) + 0.16, 0.22, 3, PIEDRA);
    cil(radio(0) + 0.14, radio(0) + 0.2, 0.9, 0.2, PIEDRA);
    for (const k of [0, 2, 3, 5]) for (const y of [5.4, 11.2, 17, 22.8]) {   // las ventanitas, en fila
      const a = k * Math.PI / 3 + Math.PI / 6, r = radio(y), s = Math.sin(a), c = -Math.cos(a), giro = [0, Math.atan2(s, c), 0];
      M.push([new T.BoxGeometry(0.78, 1.32, 0.3), 0xe6dcc0, [s * (r - 0.07), y, c * (r - 0.07)], giro], [new T.BoxGeometry(0.48, 1.02, 0.34), 0x1c1712, [s * (r - 0.05), y, c * (r - 0.05)], giro]);
    }
    // ---- el balcón: moldura, ménsulas, losa y barandilla
    cil(R1 + 0.12, R1 + 0.04, 0.3, H - 1.3, PIEDRA);
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * TAU;
      M.push([new T.BoxGeometry(0.24, 0.62, 0.55), PIEDRA, [Math.sin(a) * (R1 + 0.2), H - 0.75, Math.cos(a) * (R1 + 0.2)], [0, a, 0]]);
    }
    cil(R1 + 0.6, R1 + 0.5, 0.38, H - 0.25, PIEDRA);
    cil(R1 + 0.7, R1 + 0.62, 0.16, H, 0xe6dcc0);
    const RB = R1 + 0.6;
    for (let i = 0; i < 20; i++) {
      const a = i / 20 * TAU;
      M.push([new T.CylinderGeometry(0.022, 0.022, 1.05, 5), NEGRO, [Math.sin(a) * RB, H + 0.6, Math.cos(a) * RB]]);
    }
    for (const y of [0.6, 1.12]) M.push([new T.TorusGeometry(RB, 0.028, 5, 32), NEGRO, [0, H + y, 0], [Math.PI / 2, 0, 0]]);
    // ---- el cuerpo de la linterna, los cristales negros y la cúpula roja con su veleta
    cil(1.32, 1.4, 1.35, H + 0.7, 0xe6dcc0);
    cil(1.5, 1.42, 0.16, H + 1.42, PIEDRA);
    cil(1.38, 1.02, 1.3, H + 2.15, NEGRO, 12);
    for (let i = 0; i < 12; i++) {
      const a = (i + 0.5) / 12 * TAU;
      M.push([new T.BoxGeometry(0.05, 1.32, 0.05), 0x3a4146, [Math.sin(a) * 1.2, H + 2.15, Math.cos(a) * 1.2], [0.27, a, 0, 'YXZ']]);
    }
    cil(1.5, 1.42, 0.14, H + 2.86, ROJO, 24);
    cil(0.3, 1.46, 0.72, H + 3.28, ROJO, 24);
    M.push([new T.SphereGeometry(0.32, 14, 10), ROJO, [0, H + 3.78, 0]]);
    cil(0.03, 0.04, 3, H + 5.2, 0xd8dcde, 6);
    for (const h of [0, Math.PI / 2]) M.push([new T.BoxGeometry(1.15, 0.05, 0.05), ROJO, [0, H + 4.5, 0], [0, h, 0]]);
    M.push([new T.BoxGeometry(0.95, 0.24, 0.03), ROJO, [0.1, H + 4.95, 0], [0, 0.7, 0]]);
    for (const [a, h] of [[0.6, 1.5], [2.4, 1.1], [3.9, 1.8]]) M.push([new T.BoxGeometry(0.16, h, 0.12), 0xeef0f0, [Math.sin(a) * RB, H + 0.7 + h / 2, Math.cos(a) * RB], [0, a, 0]]);

    for (const [a, b, c, d] of MURO) muro(M, [a - F.x, b - F.z], [c - F.x, d - F.z]);
    const o = new T.Mesh(mergeParts(M), MAT(0xffffff, 0.8, 0, { vertexColors: true }));
    o.castShadow = o.receiveShadow = true;
    g.add(o);
    OBST.push([F.x, F.z, R0 + 0.35]);
  }
  // la linde de la parcela, donde el plano pone seto (calles.js no lo dibuja): el suelo ya es sólido ahí
  const MURO = [[-551.4, 326.3, -559.6, 329.2], [-562.8, 330.3, -571, 333.2], [-571, 333.2, -571, 352], [-571, 355.4, -571, 362.5], [-571, 362.5, -558.2, 362.6], [-554.8, 362.6, -541.9, 362.7]];
  const suyo = (a, b, c, d) => MURO.some(m => Math.abs(m[0] - a) + Math.abs(m[1] - b) + Math.abs(m[2] - c) + Math.abs(m[3] - d) < 0.3);
  return { F, H, pon, suyo };
})();
