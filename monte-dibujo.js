'use strict';
// =====================================================================================
//  LA MONTAÑA DE LAS BICIS: lo que se ve. Tierra roja, lajas y bolos de rodeno, piedra suelta, pinos carrascos finos y torcidos, romero, hierba y ramas secas.
//  Todo está copiado a ojo de una senda de la Calderona y hecho aquí: no hay ninguna foto. Se construye la primera vez que se va (pon) y, lejos, no se dibuja.
//  Las piedras son poliedros cortados por planos, con las aristas gastadas: así rompe el rodeno.
// =====================================================================================
const MONTED = (() => {
  const { X, Z, U, V, PA, NX, NZ, azar, ruido } = MONTE, NM = IS_MOBILE, Q = (a, b) => (NM ? b : a);
  let G = null, TEJ = [], BLO = [], ARB = [];
  const r = azar(2027), entre = (a, b) => a + (b - a) * r(), M = new T.Matrix4(), QQ = new T.Quaternion(), Q2 = new T.Quaternion(), EU = new T.Euler(), A = V3(), B = V3(), C = V3();

  // =====================================================================================
  //  LAS PIEDRAS
  // =====================================================================================
  // corta un cubo por esos planos [nx, ny, nz, d] y da las caras que quedan: [{ n, P }]
  function corta(planos) {
    const k = 3, c = [[-k, -k, -k], [k, -k, -k], [k, k, -k], [-k, k, -k], [-k, -k, k], [k, -k, k], [k, k, k], [-k, k, k]].map(p => V3(...p));
    let F = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [3, 7, 6, 2], [0, 4, 7, 3], [1, 2, 6, 5]].map(f => ({ n: null, P: f.map(i => c[i].clone()) }));
    for (const [x, y, z, d] of planos) {
      const n = V3(x, y, z), sale = [], o = [];
      for (const f of F) {
        const p = [];
        for (let i = 0; i < f.P.length; i++) {
          const a = f.P[i], b = f.P[(i + 1) % f.P.length], da = a.dot(n) - d, db = b.dot(n) - d;
          if (da <= 0) p.push(a);
          if (da * db < 0) {
            const q = a.clone().lerp(b, da / (da - db));
            p.push(q);
            sale.push(q);
          }
        }
        if (p.length > 2) o.push({ n: f.n, P: p });
      }
      if (sale.length > 2) {   // la cara nueva, con sus puntos en orden
        const m = sale.reduce((s, p) => s.add(p), V3()).divideScalar(sale.length), e1 = sale[0].clone().sub(m).normalize(), e2 = V3().crossVectors(n, e1), t = [];
        for (const p of sale.map(p => [Math.atan2(p.clone().sub(m).dot(e2), p.clone().sub(m).dot(e1)), p]).sort((a, b) => a[0] - b[0])) if (!t.length || t[t.length - 1].distanceTo(p[1]) > 1e-4) t.push(p[1]);
        if (t.length > 2) o.push({ n, P: t });
      }
      F = o;
    }
    return F;
  }
  // una piedra: esos planos y, si «gasta», cada arista viva rebajada
  function piedra(planos, gasta) {
    let L = planos.map(p => {
      const l = Math.hypot(p[0], p[1], p[2]);
      return [p[0] / l, p[1] / l, p[2] / l, p[3]];
    });
    if (gasta) {
      const F = corta(L), E = new Map(), key = p => p.toArray().map(v => v.toFixed(3)).join();
      F.forEach(f => f.P.forEach((a, i) => {
        const b = f.P[(i + 1) % f.P.length], ka = key(a), kb = key(b), k = ka < kb ? ka + kb : kb + ka;
        if (E.has(k)) E.get(k).push([f.n, a, b]);
        else E.set(k, [[f.n, a, b]]);
      }));
      const X2 = [];
      for (const q of E.values()) {
        if (q.length !== 2 || !q[0][0] || !q[1][0] || q[0][0].dot(q[1][0]) > 0.86 || q[0][1].distanceTo(q[0][2]) < 0.12) continue;
        const n = q[0][0].clone().add(q[1][0]).normalize(), x = entre(-0.16, 0.16);
        n.addScaledVector(q[0][0], x).normalize();
        X2.push([n.x, n.y, n.z, q[0][1].clone().add(q[0][2]).multiplyScalar(0.5).dot(n) - gasta * entre(0.5, 1.5)]);
      }
      L = [...L, ...X2];
    }
    const p = [], n = [], uv = [], co = [], v = V3();
    for (const f of corta(L)) {
      if (!f.n || f.n.y < -0.75) continue;   // lo de debajo no se ve
      const k = entre(0.86, 1.06) * (0.8 + 0.2 * f.n.y), ax = Math.abs(f.n.y) > 0.6 ? 1 : Math.abs(f.n.x) > Math.abs(f.n.z) ? 0 : 2;
      for (let i = 1; i < f.P.length - 1; i++) for (const q of [f.P[0], f.P[i], f.P[i + 1]]) {
        p.push(q.x, q.y, q.z);
        v.copy(f.n).multiplyScalar(0.82).addScaledVector(A.copy(q).normalize(), 0.18).normalize();   // una pizca redondas
        n.push(v.x, v.y, v.z);
        uv.push(ax === 0 ? q.z * 0.5 : q.x * 0.5, ax === 1 ? q.z * 0.5 : q.y * 0.5 + q.x * 0.1);
        const s = k * (0.72 + 0.28 * smooth(-0.5, 0.25, q.y));
        co.push(s, s, s);
      }
    }
    const g = new T.BufferGeometry();
    for (const [k, a, t] of [['position', p, 3], ['normal', n, 3], ['uv', uv, 2], ['color', co, 3]]) g.setAttribute(k, new T.Float32BufferAttribute(a, t));
    return g;
  }
  const vuelta = (n, f) => Array.from({ length: n }, (_, i) => f((i + entre(-0.3, 0.3)) / n * TAU, i));
  // laja: plana por arriba, de costados rotos; bolo: gordo y desigual; y las piedras sueltas, con pocas caras
  const laja = () => piedra([[entre(-0.07, 0.07), 1, entre(-0.07, 0.07), 0.3], [0, -1, 0, 0.35], [entre(-0.5, 0.5), 0.8, entre(-0.5, 0.5), entre(0.42, 0.55)],
    ...vuelta(6 + (r() * 3 | 0), a => [Math.cos(a), entre(-0.12, 0.34), Math.sin(a), entre(0.62, 1)])], 0.035);
  const bolo = () => piedra([[0, -1, 0, 0.6], ...vuelta(6, a => [Math.cos(a), entre(-0.3, 0.2), Math.sin(a), entre(0.72, 0.98)]), ...vuelta(4, a => [Math.cos(a) * 0.8, entre(0.5, 0.9), Math.sin(a) * 0.8, entre(0.66, 0.86)]),
    [entre(-0.3, 0.3), 1, entre(-0.3, 0.3), entre(0.6, 0.78)]], 0.07);
  const china = () => piedra([[entre(-0.35, 0.35), 1, entre(-0.35, 0.35), entre(0.26, 0.5)], [0, -1, 0, 0.5], ...vuelta(3 + (r() * 3 | 0), a => [Math.cos(a), entre(-0.3, 0.7), Math.sin(a), entre(0.5, 0.95)])], 0);

  // =====================================================================================
  //  LOS DIBUJOS DE LAS TEXTURAS
  // =====================================================================================
  const raya = (x, col, w, ...P) => {
    x.strokeStyle = col;
    x.lineWidth = w;
    x.beginPath();
    x.moveTo(P[0], P[1]);
    if (P.length > 4) x.quadraticCurveTo(P[2], P[3], P[4], P[5]);
    else x.lineTo(P[2], P[3]);
    x.stroke();
  };
  function texturas() {
    const gris = (x, w, h, n, a, l0, l1) => {
      for (let i = 0; i < n; i++) {
        const q = r() < 0.5 ? 0 : 255, s = entre(l0, l1), px = r() * w, py = r() * h;
        x.fillStyle = `rgba(${q},${q},${q},${(r() * a).toFixed(3)})`;
        for (const dx of [0, -w, w]) for (const dy of [0, -h, h]) {
          if (px + dx < -s || px + dx > w + s || py + dy < -s || py + dy > h + s) continue;
          x.beginPath();
          x.ellipse(px + dx, py + dy, s, s * entre(0.5, 1), r() * 3, 0, TAU);
          x.fill();
        }
      }
    };
    const roca = canvasTex(512, 512, (x, w, h) => {   // arenisca: grano, betas finas, grietas y manchas de liquen
      x.fillStyle = '#d4d0cb';
      x.fillRect(0, 0, w, h);
      gris(x, w, h, 240, 0.07, 20, 70);
      gris(x, w, h, 5200, 0.2, 0.6, 2.4);
      gris(x, w, h, 700, 0.1, 3, 11);
      for (let i = 0; i < 7; i++) {
        let p = r() * w, q = r() * h, d = r() * 6;
        for (let k = 0; k < 7; k++) {
          const a = p + Math.cos(d) * 20, b = q + Math.sin(d) * 20;
          raya(x, 'rgba(45,30,26,.42)', entre(0.8, 2.2), p, q, a, b);
          p = a;
          q = b;
          d += entre(-0.6, 0.6);
        }
      }
      for (let i = 0; i < 40; i++) {
        const p = r() * w, q = r() * h, s = entre(5, 26);
        for (let k = 0; k < 26; k++) {
          const a = r() * TAU, e = Math.sqrt(r()) * s;
          x.fillStyle = `rgba(${r() < 0.7 ? '232,232,222' : '196,186,120'},${entre(0.15, 0.5).toFixed(2)})`;
          x.beginPath();
          x.arc(p + Math.cos(a) * e, q + Math.sin(a) * e, entre(0.8, 3.4), 0, TAU);
          x.fill();
        }
      }
    }, { repeat: true });
    const suelo = canvasTex(512, 512, (x, w, h) => {   // tierra con chinas, para multiplicar
      x.fillStyle = '#cfcac4';
      x.fillRect(0, 0, w, h);
      gris(x, w, h, 300, 0.09, 12, 46);
      gris(x, w, h, 7000, 0.26, 0.5, 2.2);
      for (let i = 0; i < 620; i++) {
        const p = entre(6, w - 6), q = entre(6, h - 6), s = 1.4 + 5 * r() ** 3, a = r() * 3;
        const k = entre(176, 246) | 0, n = 5 + (r() * 3 | 0), R = Array.from({ length: n }, () => entre(0.6, 1.15));
        for (const [c, o] of [['rgba(40,24,18,.24)', 0.3], [`rgb(${k},${k - 6},${k - 12})`, 0]]) {   // su sombra y ella, con esquinas
          x.fillStyle = c;
          x.beginPath();
          for (let j = 0; j < n; j++) x.lineTo(p + s * (o + Math.cos(a + j / n * TAU) * R[j]), q + s * (o + Math.sin(a + j / n * TAU) * R[j] * 0.8));
          x.fill();
        }
      }
    }, { repeat: true });
    const hoj = canvasTex(512, 512, (x, w, h) => {   // la broza del pinar: agujas secas cruzadas
      x.fillStyle = '#b9b2a8';
      x.fillRect(0, 0, w, h);
      gris(x, w, h, 200, 0.14, 14, 50);
      for (let i = 0; i < 4200; i++) {
        const p = r() * w, q = r() * h, a = r() * TAU, l = entre(8, 24), k = entre(70, 245) | 0;
        raya(x, `rgba(${k},${k * 0.9 | 0},${k * 0.76 | 0},.5)`, entre(0.7, 1.7), p, q, p + Math.cos(a) * l, q + Math.sin(a) * l);
      }
    }, { repeat: true });
    const pino = canvasTex(512, 512, x => {   // un ramillete ralo de agujas de carrasco
      x.clearRect(0, 0, 512, 512);
      x.lineCap = 'round';
      for (let k = 0; k < 11; k++) {
        const a = k / 11 * TAU + entre(-0.3, 0.3), L = entre(90, 222);
        raya(x, '#5a4a3a', 3, 256, 256, 256 + Math.cos(a + 0.2) * L * 0.5, 256 + Math.sin(a + 0.2) * L * 0.5, 256 + Math.cos(a) * L, 256 + Math.sin(a) * L);
        for (let e = 0.35; e <= 1; e += 0.11) {
          const p = 256 + Math.cos(a) * L * e, q = 256 + Math.sin(a) * L * e;
          for (let i = 0; i < 17; i++) {
            const b = a + entre(-1.5, 1.5), l = entre(18, 44), g = entre(112, 205);
            raya(x, `rgb(${g * 0.8 | 0},${g * 0.87 | 0},${g * 0.62 | 0})`, entre(1.3, 2.3), p, q, p + Math.cos(b) * l, q + Math.sin(b) * l);
          }
        }
      }
    });
    const mata = canvasTex(1024, 512, (x, w, h) => {   // cuatro matas de lado: romero, lentisco, hierba y broza seca
      x.clearRect(0, 0, w, h);
      x.lineCap = 'round';
      for (let i = 0; i < 74; i++) {   // romero: varas tiesas con hojitas
        const a = entre(-0.95, 0.95), L = entre(0.5, 1) * 236 * (1 - 0.25 * Math.abs(a)), p = 128 + a * 24, q = p + Math.sin(a) * L * 0.5, y = h - Math.cos(a) * L;
        raya(x, '#6b5a48', 2, p, h, p + a * 8, h - L * 0.5, q, y);
        for (let e = 0.25; e < 1; e += 0.045) for (const s of [-1, 1]) {
          const u = lerp(p, q, e), v = lerp(h, y, e), g = entre(95, 190);
          raya(x, `rgb(${g * 0.74 | 0},${g * 0.84 | 0},${g * 0.62 | 0})`, 2.3, u, v, u + s * entre(5, 11), v - entre(5, 12));
        }
      }
      for (let i = 0; i < 24; i++) {   // lentisco: ramitas que salen de abajo, con sus hojas a los lados; entre ellas se ve
        const a = entre(-1.15, 1.15), L = entre(0.45, 1) * 232 * (1 - 0.22 * Math.abs(a)), p = 384 + a * 26, c1 = p + Math.sin(a) * L * 0.28, q = Math.min(500, Math.max(268, p + Math.sin(a) * L * 0.62)), y = h - Math.cos(a * 0.8) * L;
        raya(x, '#6a5846', 2.4, p, h, c1, h - L * 0.55, q, y);
        for (let e = 0.2; e <= 1; e += 0.04) {
          const m = 1 - e, u = m * m * p + 2 * m * e * c1 + e * e * q, v = m * m * h + 2 * m * e * (h - L * 0.55) + e * e * y;
          for (const k of [-1, 1]) {
            const g = entre(92, 182) * (0.72 + 0.34 * e), b = a - Math.PI / 2 + k * entre(0.5, 1.3);
            x.fillStyle = `rgb(${g * 0.8 | 0},${g * 0.9 | 0},${g * 0.58 | 0})`;
            x.beginPath();
            x.ellipse(u + Math.cos(b) * 9, v + Math.sin(b) * 9, entre(6, 10), entre(2.2, 3.8), b, 0, TAU);
            x.fill();
          }
        }
      }
      for (let i = 0; i < 190; i++) {   // hierba
        const p = 640 + entre(-44, 44), q = p + entre(-74, 74), k = r(), L = entre(70, 250);
        raya(x, k < 0.55 ? `rgb(${entre(100, 140) | 0},${entre(125, 165) | 0},${entre(62, 90) | 0})` : `rgb(${entre(165, 200) | 0},${entre(150, 180) | 0},${entre(96, 120) | 0})`, entre(1.6, 3.2), p, h, p, h - L * 0.6, q, h - L);
      }
      for (let i = 0; i < 30; i++) {   // ramas secas
        let p = 896 + entre(-18, 18), q = h, d = -Math.PI / 2 + entre(-1, 1);
        for (let k = 0; k < 9; k++) {
          const a = p + Math.cos(d) * 24, b = q + Math.sin(d) * 24;
          raya(x, ['#8d7f70', '#a59888', '#6f6257'][r() * 3 | 0], 4.4 - k * 0.42, p, q, a, b);
          if (k > 2) raya(x, '#8d8071', 1.5, a, b, a + entre(-26, 26), b + entre(-26, 10));
          p = a;
          q = b;
          d += entre(-0.35, 0.35);
        }
      }
    });
    const corteza = canvasTex(128, 512, (x, w, h) => {
      x.fillStyle = '#85746a';
      x.fillRect(0, 0, w, h);
      for (let i = 0; i < 1500; i++) {
        const p = r() * w, q = r() * h, l = entre(10, 34);
        raya(x, r() < 0.62 ? `rgba(62,48,42,${entre(0.14, 0.4).toFixed(2)})` : `rgba(186,170,156,${entre(0.15, 0.45).toFixed(2)})`, entre(1.4, 5), p, q, p + entre(-6, 6), q + l / 2, p + entre(-3, 3), q + l);
      }
    }, { repeat: true });
    return { roca, suelo, hoj, pino, mata, corteza };
  }

  // =====================================================================================
  //  EL SUELO, en losetas de 24 m: cerca de la senda, un punto cada medio metro; el resto, cada metro y medio
  // =====================================================================================
  const LOS = 24, NL = LOS / PA;
  function loseta(i0, j0, paso) {
    const H = MONTE.H, n = NL / paso, W = n + 3, p = new Float32Array(W * W * 3), nn = new Float32Array(W * W * 3), t = new Float32Array(W * W * 3), ix = [];
    const h = (i, j) => H[clamp(j, 0, NZ - 1) * NX + clamp(i, 0, NX - 1)];
    for (let b = 0; b < W; b++) for (let a = 0; a < W; a++) {
      const q = (b * W + a) * 3, fa = a === 0 || b === 0 || a === W - 1 || b === W - 1, i = clamp(i0 + clamp(a - 1, 0, n) * paso, 0, NX - 1), j = clamp(j0 + clamp(b - 1, 0, n) * paso, 0, NZ - 1);   // el borde de fuera cuelga: tapa las juntas
      const u = i * PA - U, v = j * PA - V, dx = (h(i + 1, j) - h(i - 1, j)) / (2 * PA), dz = (h(i, j + 1) - h(i, j - 1)) / (2 * PA), l = Math.hypot(dx, 1, dz);
      p.set([u, h(i, j) - (fa ? 1.2 : 0), v], q);
      nn.set([-dx / l, 1 / l, -dz / l], q);
      const d0 = Math.abs(MONTE.lejos(u, v)), w = d0 < 12 ? MONTE.ancho(MONTE.donde(u, v)) : 1, d = Math.min(d0, MONTE.atajo(u, v) + w - 0.65);
      const pe = 1 - 1 / l, cla = ruido(u / 14, v / 14);
      // tierra roja de la senda y de los cortados · verde de la hierba · sombra de lo hondo
      t.set([clamp(1.15 - smooth(w * 0.75, w + 1, d) + smooth(0.14, 0.3, pe) * 0.34 + 0.34 * smooth(0.1, 0.8, cla), 0, 1.3), clamp(0.2 + 0.7 * ruido(u / 9 + 40, v / 9) + 0.3 * (1 - smooth(1, 4, d)), 0, 1), 0.86 + 0.14 * ruido(u / 3, v / 3)], q);
    }
    for (let b = 0; b < W - 1; b++) for (let a = 0; a < W - 1; a++) {
      const q = b * W + a;
      ix.push(q, q + W, q + 1, q + 1, q + W, q + W + 1);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(p, 3));
    g.setAttribute('normal', new T.BufferAttribute(nn, 3));
    g.setAttribute('piso', new T.BufferAttribute(t, 3));
    g.setIndex(ix);
    g.computeBoundingSphere();
    return g;
  }
  function matSuelo(TX) {
    const m = MAT(0xffffff, 0.96, 0, { envMapIntensity: 0.5 });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { tSue: { value: TX.suelo }, tHoj: { value: TX.hoj }, tNo: { value: NOISE.noise } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 piso; varying vec3 vPiso; varying vec3 vSu; varying vec3 vNo;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n vPiso = piso; vSu = position; vNo = normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tSue, tHoj, tNo; varying vec3 vPiso; varying vec3 vSu; varying vec3 vNo;')
        .replace('#include <color_fragment>', `
          vec2 q = vSu.xz, qa = abs(vNo.x) > abs(vNo.z) ? vSu.zy : vSu.xy; float em = smoothstep(0.84, 0.72, vNo.y);   // en lo empinado, el dibujo va de frente
          float n1 = texture2D(tNo, q * 0.31).r, n2 = texture2D(tNo, q * 0.047 + 0.3).r, n3 = texture2D(tNo, q * 0.9).r;
          vec3 g1 = mix(texture2D(tSue, q * 0.42).rgb, texture2D(tSue, qa * 0.42).rgb, em), g2 = mix(texture2D(tHoj, q * 0.5).rgb, texture2D(tHoj, qa * 0.5).rgb, em);
          float ti = smoothstep(0.36, 0.64, vPiso.x + (n1 - 0.5) * 0.75 + (n3 - 0.5) * 0.3);
          float ve = smoothstep(0.45, 0.85, vPiso.y + (n1 - 0.5) * 0.9);
          vec3 tierra = mix(vec3(0.235, 0.125, 0.095), vec3(0.4, 0.265, 0.21), smoothstep(0.25, 0.8, n2 * 0.6 + n1 * 0.4)) * g1 * 1.5;
          vec3 broza = mix(vec3(0.175, 0.122, 0.09), vec3(0.26, 0.205, 0.155), n2) * g2 * 1.75;
          broza = mix(broza, vec3(0.165, 0.162, 0.092) * (0.6 + 0.9 * g2.r), ve * 0.6);
          diffuseColor.rgb = mix(broza, tierra, ti) * vPiso.z;`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { float al = dot(g1, vec3(0.33)) * ti * 0.014 + g2.r * (1.0 - ti) * 0.016; vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
            float de = dot(sx, r1); vec3 gr = sign(de) * (dFdx(al) * r1 + dFdy(al) * r2); normal = normalize(abs(de) * normal - gr * smoothstep(38.0, 6.0, length(vViewPosition))); }`);
    };
    return m;
  }

  // =====================================================================================
  //  LOS PINOS: tronco fino y torcido, ramas muertas por abajo y la copa, rala, solo arriba. Uno = 1 m de alto
  // =====================================================================================
  function pino(lejos) {
    const inc = entre(0.02, 0.13), a0 = r() * TAU, cv = entre(-0.05, 0.05), eje = y => V3(Math.cos(a0) * inc * y + cv * Math.sin(y * 4), y, Math.sin(a0) * inc * y + cv * Math.sin(y * 3 + 1)), mad = [], cen = [], tb = (P, r0, r1, i, j) => FORMAS.tubo(P.map(p => p.toArray()), u => lerp(r0, r1, u), i, j);
    mad.push([tb([eje(-0.03), eje(0.03), eje(0.3), eje(0.6), eje(0.93)], 0.0165, 0.005, lejos ? 4 : Q(8, 6), lejos ? 3 : Q(6, 5)), 0xffffff]);
    const n = lejos ? 9 : Q(15, 10), y0 = entre(0.3, 0.46);
    for (let i = 0; i < n; i++) {   // ramas finas, largas por abajo y cortas arriba, cada una con sus penachos
      const y = lerp(y0, 0.95, (i / (n - 1)) ** 0.85), p = eje(y), a = i * 2.4 + a0 + entre(-0.4, 0.4), l = entre(0.1, 0.23) * (1.15 - 0.8 * smooth(0.45, 1, y)), f = p.clone().add(V3(Math.cos(a) * l, entre(-0.01, 0.07), Math.sin(a) * l));
      if (!lejos) mad.push([tb([p, p.clone().lerp(f, 0.5).add(V3(0, -0.012, 0)), f], 0.0055, 0.0016, 3, 3), 0xffffff]);
      cen.push([f, entre(0.055, 0.085) * (lejos ? 1.15 : 1)]);
      if (!lejos) cen.push([p.clone().lerp(f, entre(0.5, 0.7)).add(V3(entre(-0.03, 0.03), entre(0.01, 0.04), entre(-0.03, 0.03))), entre(0.045, 0.07)]);
    }
    cen.push([eje(0.97), 0.06]);
    if (!lejos) for (let i = 0; i < Q(12, 6); i++) {   // ramas muertas
      const p = eje(entre(0.1, 0.5)), a = r() * TAU, l = entre(0.05, 0.15);
      mad.push([tb([p, p.clone().add(V3(Math.cos(a) * l * 0.6, entre(-0.01, 0.03), Math.sin(a) * l * 0.6)), p.clone().add(V3(Math.cos(a + 0.3) * l, entre(-0.03, 0.05), Math.sin(a + 0.3) * l))], 0.0028, 0.0008, 2, 3), 0xc8bcb0]);
    }
    const w = mergeParts(mad), uv = w.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * 1, uv.getX(i) * 4);
    // la copa: planos con el ramillete, alumbrados como si fuera una bola
    const p = [], nn = [], t = [], co = [], ix = [], X1 = V3(), Y1 = V3(), v = V3();
    for (const [c, R] of cen) for (let k = 0, m = lejos ? 2 : Q(4, 3); k < m; k++) {
      const y = 1 - 1.6 * (k + 0.5) / m, q = Math.sqrt(1 - y * y), a = k * 2.4 + c.x * 50;
      A.set(Math.cos(a) * q, y, Math.sin(a) * q);
      X1.crossVectors(Math.abs(y) > 0.9 ? V3(1, 0, 0) : UP, A).normalize();
      Y1.crossVectors(A, X1);
      const s = R * (lejos ? 1.5 : entre(1, 1.35)), b = p.length / 3;
      for (const [e, f] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        v.copy(A).multiplyScalar(R * 0.35);
        v.addScaledVector(X1, e * s).addScaledVector(Y1, f * s);
        v.y *= 0.72;
        B.copy(v).normalize().multiplyScalar(0.7).add(V3(0, 0.55, 0)).normalize();
        v.add(c);
        p.push(v.x, v.y, v.z);
        nn.push(B.x, B.y, B.z);
        t.push(e / 2 + 0.5, f / 2 + 0.5);
        const l = 0.68 + 0.4 * smooth(0.55, 1.02, v.y);
        co.push(l, l, l);
      }
      ix.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    const g = new T.BufferGeometry();
    for (const [k, a, z] of [['position', p, 3], ['normal', nn, 3], ['uv', t, 2], ['color', co, 3]]) g.setAttribute(k, new T.Float32BufferAttribute(a, z));
    g.setIndex(ix);
    return [w, g];
  }
  // una mata: tres planos cruzados con el trozo k de la textura
  function mata(k, n, alto) {
    const p = [];
    for (let i = 0; i < n; i++) {
      const g = new T.PlaneGeometry(1, alto).translate(0, alto / 2 - 0.05, 0), t = g.attributes.uv, N = g.attributes.normal;
      for (let j = 0; j < 4; j++) {
        t.setX(j, (t.getX(j) + k) / 4);
        N.setXYZ(j, 0, 0.9, 0.44);
      }
      p.push([g, 0xffffff, [0, 0, 0], [entre(-0.34, 0.34), i * Math.PI / n, 0]]);
    }
    return mergeParts(p);
  }
  // un arbusto con bulto: matas de lentisco abiertas en abanico alrededor del pie, unas más tumbadas que otras
  function arbusto() {
    const p = [];
    for (let i = 0; i < Q(9, 6); i++) {
      const g = new T.PlaneGeometry(0.95, 0.9).translate(0, 0.4, 0), t = g.attributes.uv, N = g.attributes.normal, a = i * 2.4, e = i < 3 ? 0.05 : entre(0.12, 0.26);
      for (let j = 0; j < 4; j++) {
        t.setX(j, (t.getX(j) + 1) / 4);
        N.setXYZ(j, 0, 0.92, 0.38);
      }
      p.push([g, new T.Color().setScalar(entre(0.78, 1)), [Math.cos(a) * e, 0, Math.sin(a) * e], [Math.sin(a) * e * 2.2, a * 1.7, -Math.cos(a) * e * 2.2], [1, entre(0.7, 1.05), 1]]);
    }
    return mergeParts(p);
  }
  const hojas = (map, c = 0xffffff) => {
    const m = MAT(c, 0.9, 0, { map, alphaTest: 0.38, side: T.DoubleSide, vertexColors: true, envMapIntensity: 0.55 });
    m.onBeforeCompile = s => {   // la luz, igual por las dos caras
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
    };
    m.customProgramCacheKey = () => 'hojasMonte';
    return m;
  };

  // =====================================================================================
  //  MONTARLO TODO
  // =====================================================================================
  function pon() {
    if (G) return;
    MONTE.haz();
    G = new T.Group();
    G.position.set(X, 0, Z);
    scene.add(G);
    const TX = texturas(), mS = matSuelo(TX), alt = MONTE.alto;
    const mete = (g, m, som = false, p = G) => {
      const o = new T.Mesh(g, m);
      o.castShadow = som;
      o.receiveShadow = true;
      p.add(o);
      return o;
    };
    // ---- el suelo
    for (let j = 0; j + NL < NZ; j += NL) for (let i = 0; i + NL < NX; i += NL) {
      const u = i * PA - U + LOS / 2, v = j * PA - V + LOS / 2;
      let d = 99;
      for (let a = -12; a <= 12; a += 3) for (let b = -12; b <= 12; b += 3) d = Math.min(d, Math.abs(MONTE.lejos(u + a * 0.99, v + b * 0.99)));
      TEJ.push({ u, v, i, j, l: mete(loseta(i, j, 3), mS), f: null, fina: d < 5 });
    }
    {   // los montes de alrededor, sin detalle
      const F = MONTE.FUERA, n = Q(90, 60), g = new T.PlaneGeometry(2 * F, 2 * F, n, n).rotateX(-Math.PI / 2), p = g.attributes.position, t = new Float32Array(p.count * 3), I = g.index.array, ix = [];
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i), v = p.getZ(i), q = Math.abs(u) < U - 2 && Math.abs(v) < V - 2;
        p.setY(i, MONTE.monte(u, v) - (q ? 14 : 0));
        t.set([0.16 + 0.3 * ruido(u / 40, v / 40), 0.95, 0.52 + 0.2 * ruido(u / 17, v / 17)], i * 3);
      }
      g.computeVertexNormals();
      g.setAttribute('piso', new T.BufferAttribute(t, 3));
      for (let i = 0; i < I.length; i += 3) if (![0, 1, 2].every(k => Math.abs(p.getX(I[i + k])) < U - 20 && Math.abs(p.getZ(I[i + k])) < V - 20)) ix.push(I[i], I[i + 1], I[i + 2]);
      g.setIndex(ix);
      mete(g, mS);
    }
    // ---- las piedras, en trozos de 24 m de senda
    const mR = MAT(0xffffff, 0.93, 0, { map: TX.roca, vertexColors: true, envMapIntensity: 0.5, ...(NM ? {} : { bumpMap: TX.roca, bumpScale: 1.4 }) });
    const LAJ = Array.from({ length: Q(6, 4) }, laja), BOL = Array.from({ length: Q(4, 3) }, bolo), CHI = Array.from({ length: Q(5, 3) }, china);
    formas = { laj: LAJ, bol: BOL, chi: CHI };
    const TEJA = [0xe3bda6, 0xd3a48c, 0xc48f77, 0xecd2bf, 0xdab29b, 0xb9826c], GRIS = [0xc4b6a4, 0xaea08f, 0xd2c6b5, 0xbfa590], col = new T.Color();
    const nB = Math.ceil(MONTE.LARGO / TR);
    caj = Array.from({ length: nB }, () => ({ laj: [], bol: [], chi: [] }));
    const normal = (u, v, e = 0.4) => A.set(alt(u - e, v) - alt(u + e, v), 2 * e, alt(u, v - e) - alt(u, v + e)).normalize();
    const lado = (s, d) => {
      const q = MONTE.punto(s);
      return [q[0] - Math.sin(q[2]) * d, q[1] + Math.cos(q[2]) * d, q[2]];
    };
    // tumbada sobre el suelo: escala [ancho, alto, largo], hunde = cuánto asoma su centro
    const echa = (L, k, u, v, es, asoma, giro, tono, ladeo = 0.06, recta = 0) => {
      if (es[0] > 0.13 && MONTE.atajo(u, v) < 0.55 + es[0]) return;   // el paso de al lado, limpio de piedra gorda
      QQ.setFromUnitVectors(UP, normal(u, v).lerp(UP, recta).normalize()).multiply(Q2.setFromEuler(EU.set(entre(-ladeo, ladeo), giro, entre(-ladeo, ladeo))));
      L.push([k, new T.Matrix4().compose(V3(u, alt(u, v) + asoma, v), QQ, V3(...es)), col.setHex(tono).multiplyScalar(entre(0.86, 1.1)).clone()]);
    };
    const de = L => L[r() * L.length | 0], nL = LAJ.length, puestas = [];
    const libre = (u, v, q) => !puestas.some(p => Math.abs(p[0] - u) < 1.4 && Math.abs(p[1] - v) < 1.4 && Math.hypot(p[0] - u, p[1] - v) < (p[2] + q) * 0.7);
    const enBancal = (s, a, b) => MONTE.BANCAL.some(q => s > q[0] - a && s < q[0] + b);
    for (let s = 2; s < MONTE.LARGO - 2; s += 0.34) {
      const ba = enBancal(s, 4.5, 2.4), t = ba ? 'tierra' : MONTE.tramo(s)[1], w = MONTE.ancho(s), c = caj[s / TR | 0], dens = { pista: 0.05, tierra: 0.1, raices: 0.16, lajas: 1, escalones: 0.8, suelta: 0.26 }[t];
      for (let k = 0; k < 16; k++) {   // lajas clavadas en la senda
        if (r() > dens) continue;
        const d = entre(-w - 0.5, w + 0.5), [u, v, h] = lado(s + entre(-0.2, 0.2), d), q = t === 'suelta' || t === 'raices' ? entre(0.1, 0.24) : 0.12 + 0.44 * r() ** 1.7;
        if (!libre(u, v, q)) continue;
        puestas.push([u, v, q]);
        if (puestas.length > 130) puestas.shift();
        const g = entre(0.16, 0.24);
        echa(c.laj, r() * nL | 0, u, v, [q * entre(0.95, 1.4), g, q], 0.004 + 0.05 * r() ** 2 - 0.3 * g, h + entre(-0.7, 0.7), de(TEJA), 0.07);
      }
      const nc = (t === 'suelta' ? 34 : t === 'lajas' || t === 'escalones' ? 20 : 12) * Q(1, 0.5);   // la piedra suelta: por toda la senda en los canchales; si no, apartada a los bordes
      for (let k = 0; k < nc; k++) {
        const d = t === 'suelta' ? entre(-w - 0.4, w + 0.4) : (r() < 0.5 ? -1 : 1) * (w + entre(-0.45, 0.7)), [u, v] = lado(s + entre(-0.17, 0.17), d), q = (0.02 + 0.07 * r() ** 2.6) * Q(1, 1.25);
        if (puestas.some(p => Math.hypot(p[0] - u, p[1] - v) < p[2] * 0.95)) continue;   // encima de una laja, no
        echa(c.chi, r() * CHI.length | 0, u, v, [q * entre(0.8, 1.6), q * entre(0.6, 1.1), q], q * 0.06, r() * 6, r() < 0.8 ? de(TEJA) : de(GRIS), 0.5);
      }
      for (let k = 0, m = Q(7, 3) * (0.5 + 0.5 * ruido(s / 17, 9)); k < m; k++) {   // y la que rueda por la ladera
        const d = (r() < 0.5 ? -1 : 1) * (w + 0.5 + 6 * r() ** 1.4), [u, v] = lado(s + entre(-0.17, 0.17), d), q = 0.03 + 0.11 * r() ** 2.4;
        if (Math.abs(MONTE.lejos(u, v)) > w) echa(c.chi, r() * CHI.length | 0, u, v, [q * entre(0.8, 1.6), q, q], q * 0.08, r() * 6, r() < 0.5 ? de(TEJA) : de(GRIS), 0.5);
      }
      if (r() < 0.24) {   // bolos con liquen, a los lados
        const d = (r() < 0.5 ? -1 : 1) * (w + 0.5 + 7 * r() ** 1.5), q = 0.14 + 0.5 * r() ** 2.6, [u, v] = lado(s, d);
        if (Math.abs(MONTE.lejos(u, v)) > w * 0.8 + q) echa(c.bol, r() * BOL.length | 0, u, v, [q * entre(0.9, 1.4), q * entre(0.7, 1), q], q * 0.12, r() * 6, r() < 0.65 ? de(GRIS) : de(TEJA), 0.3);
      }
    }
    for (const [s, a, za] of MONTE.BANCAL) {   // el muro de cada bancal, a los lados del paso, y lo que se ha caído de él
      const c = caj[s / TR | 0], w = MONTE.ancho(s + 0.5);
      for (const k of [-1, 1]) for (let d = w + 0.1; d < w + 5;) {   // solo donde hay tierra que sujetar, y sin pasar de ella
        const e = entre(0.16, 0.34), D1 = k * (d + e * 0.5), [u0, v0] = lado(s + 1.9, D1), [u1, v1] = lado(s - 0.5, D1), y0 = alt(u0, v0), y1 = alt(u1, v1), roto = ruido(s + k * 7, d * 0.8) > 0.22;
        d += e * 1.15;
        if (y1 - y0 < 0.4 || Math.abs(MONTE.lejos(u0, v0)) < w * 0.9) continue;
        for (let y = y0, f = 0; y < (roto ? y0 + 0.2 : y1 - 0.06); f++) {
          const g = entre(0.11, 0.21), x = lerp(1.5, 0.1, (y - y0) / (y1 - y0)), [u, v, h] = lado(s + x + entre(-0.07, 0.07), D1 + entre(-0.09, 0.09)), gr = r() < 0.5;
          echa(r() < 0.3 ? c.bol : c.laj, r() * BOL.length | 0, u, v, [entre(0.2, 0.32), g * entre(1.5, 2), e * entre(0.75, 1.2)], y + g * 0.45 - alt(u, v), h + entre(-0.5, 0.5), gr ? de(GRIS) : TEJA[(r() * 4 | 0) + (r() < 0.5 ? 1 : 0)], 0.17, 1);
          y += g;
        }
      }
      for (let i = 0, n = Q(170, 80); i < n * Math.min(1, a); i++) {   // el montón de piedra partida, al pie y a un lado
        const d = (r() < 0.85 ? -za : za) * (w * 0.75 + 2 * r() ** 1.3), [u, v] = lado(s + entre(0.9, 5.2), d), q = 0.05 + 0.13 * r() ** 2;
        echa(c.chi, r() * CHI.length | 0, u, v, [q * entre(0.9, 1.7), q, q], q * entre(0.05, 0.6), r() * 6, r() < 0.6 ? de(TEJA) : de(GRIS), 0.6);
      }
    }
    for (const [s, a] of MONTE.ESCALON) {   // cada escalón, una hilera de losas que enseñan el canto
      const w = MONTE.ancho(s), c = caj[s / TR | 0];
      for (let d = -w - 0.25; d < w + 0.25;) {
        const q = entre(0.3, 0.52), [u, v, h] = lado(s - 0.16 + entre(-0.1, 0.1), d + q * 0.7), g = Math.max(0.55, a * 1.7), y = MONTE.punto(s - 0.3)[3];
        echa(c.laj, r() * nL | 0, u, v, [q * entre(0.75, 1), g, q * 0.95], y + 0.035 + entre(-0.03, 0.03) - 0.3 * g - alt(u, v), h + entre(-0.25, 0.25), de(TEJA), 0.045, 0.7);
        d += q * 1.35;
      }
    }
    for (let s = 40; s < MONTE.LARGO - 20; s += entre(26, 52)) {   // los cortados de roca, en capas, por el lado de arriba
      const q = MONTE.punto(s), L = [-1, 1].map(k => alt(...lado(s, k * 5))), k = L[0] > L[1] ? -1 : 1, c = caj[s / TR | 0], capas = 2 + (r() * 3 | 0), n = 3 + (r() * 3 | 0);
      for (let f = 0; f < capas; f++) for (let i = 0; i < n; i++) {
        const e = entre(0.5, 0.95), [u, v] = lado(s + (i - n / 2) * 1.05 + entre(-0.25, 0.25), k * (MONTE.ancho(s) + 1.15 + f * 0.42 + entre(0, 0.25)));
        if (Math.abs(MONTE.lejos(u, v)) < MONTE.ancho(s) + 0.5) continue;
        echa(c.laj, r() * nL | 0, u, v, [e * 1.2, entre(0.75, 1.15), e * 0.85], q[3] + 0.12 + f * 0.36 - alt(u, v), q[2] + entre(-0.25, 0.25), de(TEJA), 0.07, 1);
      }
    }
    // ---- las raíces: salen de un lado, cruzan la senda y se hunden
    const mM = MAT(0xffffff, 0.95, 0, { map: TX.corteza, vertexColors: true, envMapIntensity: 0.5 }), RAI = Array.from({ length: nB }, () => []);
    for (const t of MONTE.TRAMOS) if (t[1] === 'raices') for (let s = t[2] + 1; s < t[3] - 1; s += entre(0.9, 2.4)) {
      if (enBancal(s, 3, 3)) continue;
      const k = r() < 0.5 ? -1 : 1, w = MONTE.ancho(s), P = [], R = entre(0.022, 0.06), av = entre(-1.2, 1.2), fa = r() * 6;
      for (let i = 0; i <= 8; i++) {
        const f = i / 8, [u, v] = lado(s + av * f + 0.22 * Math.sin(f * 8 + fa), k * lerp(-w - 0.7, w * entre(0.1, 1.4), f));
        P.push([u, alt(u, v) + R * (0.35 + 0.5 * Math.sin(f * 7 + fa)) - (i === 0 || i === 8 ? 0.07 : 0), v]);
      }
      RAI[s / TR | 0].push([FORMAS.tubo(P, f => R * (1.15 - 0.6 * f), Q(20, 12), Q(7, 5)), 0xe2cdbb]);
    }
    // ---- las matas: romero, lentisco, hierba y broza, más juntas al borde de la senda
    const mH = hojas(TX.mata), MAS = [mata(0, 4, 0.95), arbusto(), mata(2, 3, 0.9), mata(3, 2, 0.8)], mts = Array.from({ length: nB }, () => [[], [], [], []]), VER = [0xf0e8d2, 0xdad4b6, 0xf7e9cc, 0xcac8a8, 0xe6ddcb];
    for (let s = 1; s < MONTE.LARGO - 1; s += Q(0.055, 0.11)) {
      const w = MONTE.ancho(s), d = (r() < 0.5 ? -1 : 1) * (w + 0.22 + 13 * r() ** 1.5), [u, v] = lado(s, d), a = Math.abs(MONTE.lejos(u, v));
      if (a < w + 0.12 || MONTE.atajo(u, v) < 1.05) continue;
      const k = a < w + 0.8 ? (r() < 0.84 ? 2 : 0) : r() < 0.26 ? 0 : r() < 0.34 ? 1 : r() < 0.8 ? 2 : 3, e = [entre(0.6, 1.35), entre(0.7, 1.5) + (a > 2.6 && r() < 0.4 ? entre(0.6, 2) : 0), entre(0.3, 0.8), entre(0.5, 1.2)][k] * (a < w + 0.9 ? 0.62 : 1);
      M.compose(V3(u, alt(u, v) - 0.04, v), QQ.setFromEuler(EU.set(0, r() * 6, 0)), V3(e, e * entre(0.8, 1.15), e));
      mts[s / TR | 0][k].push([M.clone(), col.setHex(de(VER)).clone()]);
    }
    for (const t of MONTE.TRAMOS) if (t[1] === 'suelta') for (let s = t[2] + 4; s < Math.min(t[3], MONTE.LARGO) - 4; s += Q(0.5, 0.8)) {   // en los canchales, el matorral cierra la senda por los dos lados
      const k = r() < 0.5 ? -1 : 1, [u, v] = lado(s, k * (MONTE.ancho(s) + entre(1, 3.4))), a = Math.abs(MONTE.lejos(u, v)), e = clamp((a - MONTE.ancho(s)) * 1.5, 0.9, 2.9);
      if (a < MONTE.ancho(s) + 0.8 || MONTE.atajo(u, v) < 1.9) continue;
      M.compose(V3(u, alt(u, v) - 0.08, v), QQ.setFromEuler(EU.set(0, r() * 6, 0)), V3(e, e * entre(0.85, 1.1), e));
      mts[s / TR | 0][1].push([M.clone(), col.setHex(de(VER)).multiplyScalar(0.9).clone()]);
    }
    const ins = (g, m, L, p, som) => {
      if (!L.length) return;
      const o = new T.InstancedMesh(g, m, L.length);
      L.forEach((q, i) => {
        o.setMatrixAt(i, q[0]);
        o.setColorAt(i, q[1]);
      });
      o.castShadow = som;
      o.receiveShadow = true;
      o.computeBoundingSphere();
      p.add(o);
    };
    for (let b = 0; b < nB; b++) {
      const q = MONTE.punto((b + 0.5) * TR), o = { u: q[0], v: q[1], y: q[3], lejos: new T.Group(), cerca: new T.Group() }, sep = (L, n) => Array.from({ length: n }, (_, k) => L.filter(e => e[0] === k).map(e => [e[1], e[2]]));
      sep(caj[b].laj, nL).forEach((L, k) => ins(LAJ[k], mR, L, o.lejos, false));
      sep(caj[b].bol, BOL.length).forEach((L, k) => ins(BOL[k], mR, L, o.lejos, true));
      sep(caj[b].chi, CHI.length).forEach((L, k) => ins(CHI[k], mR, L, o.cerca, false));
      mts[b].forEach((L, k) => ins(MAS[k], mH, L, k === 1 || k === 0 ? o.lejos : o.cerca, k < 2));
      raiz[b] = RAI[b].map(q => q[0]);
      if (RAI[b].length) mete(mergeParts(RAI[b]), mM, true, o.cerca);
      G.add(o.lejos, o.cerca);
      BLO.push(o);
    }
    // ---- los pinos, en parcelas de 32 m: de cerca, tres clases con sus ramas; de lejos, uno sencillo
    const mP = hojas(TX.pino, 0xfbf6e2), PIN = [0, 1, 2].map(() => pino(false)), PL = pino(true), PAR = 32, sitio = new Map(), VP = [0xf2f0dc, 0xdde0c8, 0xe9dfc4, 0xcdd2b8];
    const planta = (u, v) => {
      const k = (Math.floor(u / PAR)) + ',' + Math.floor(v / PAR), e = entre(5.2, 10.5);
      if (!sitio.has(k)) sitio.set(k, { u: (Math.floor(u / PAR) + 0.5) * PAR, v: (Math.floor(v / PAR) + 0.5) * PAR, L: [] });
      M.compose(V3(u, alt(u, v) - 0.05, v), QQ.setFromEuler(EU.set(0, r() * TAU, 0)), V3(e * 1.02, e, e * 1.02));
      const ct = (Math.floor(u / 4)) + ',' + Math.floor(v / 4);
      if (!TRON.has(ct)) TRON.set(ct, []);
      TRON.get(ct).push([u, v, e * 0.019]);
      sitio.get(k).L.push([r() * 3 | 0, M.clone(), col.setHex(de(VP)).multiplyScalar(entre(0.82, 1.05)).clone()]);
    };
    for (let v = -V + 3; v < V - 3; v += Q(3.5, 4.8)) for (let u = -U + 3; u < U - 3; u += Q(3.5, 4.8)) {
      const a = u + entre(-2, 2), b = v + entre(-2, 2), d = Math.abs(MONTE.lejos(a, b)), s = d < 9 ? MONTE.donde(a, b) : 99, den = ruido(a / 34 + 9, b / 34);
      if (MONTE.atajo(a, b) < 1.35 || d < (d < 12 ? MONTE.ancho(MONTE.donde(a, b)) : 1) + 0.75 || s < 30 && d < 5 || r() > (d > 30 ? 0.34 : 0.7) + 0.34 * den) continue;   // claros y manchas espesas; en la salida, despejado
      planta(a, b);
    }
    for (const q of sitio.values()) {
      const o = { ...q, cerca: new T.Group(), lejos: new T.Group() };
      for (let k = 0; k < 3; k++) {
        const L = q.L.filter(e => e[0] === k).map(e => [e[1], e[2]]);
        ins(PIN[k][0], mM, L.map(e => [e[0], col.setHex(0xffffff).clone()]), o.cerca, true);
        ins(PIN[k][1], mP, L, o.cerca, true);
      }
      const L = q.L.map(e => [e[1], e[2]]);
      ins(PL[0], mM, L.map(e => [e[0], col.setHex(0xffffff).clone()]), o.lejos, false);
      ins(PL[1], mP, L, o.lejos, false);
      G.add(o.cerca, o.lejos);
      ARB.push(o);
    }
    G.updateMatrixWorld(true);
    G.traverse(o => { o.matrixAutoUpdate = false; });
    tick();
  }
  // =====================================================================================
  //  LAS PIEDRAS, PARA LAS RUEDAS: lo alto de cada punto, en cuadros de 8 cm. Se apunta por trozos de senda, al acercarse (graba)
  // =====================================================================================
  const CE = 0.08, LA = 50, CUA = new Map(), hecho = [], TRON = new Map(), PV = V3(), TR = 24;
  let caj = null, formas = null;
  const raiz = [];
  function apunta(g, m) {
    const p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count, T3 = [0, 1, 2].map(() => [0, 0, 0]);
    for (let i = 0; i < n; i += 3) {
      for (let k = 0; k < 3; k++) {
        PV.fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k);
        if (m) PV.applyMatrix4(m);
        T3[k][0] = PV.x / CE;
        T3[k][1] = PV.y;
        T3[k][2] = PV.z / CE;
      }
      const [a, b, c] = T3, D = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
      if (Math.abs(D) < 1e-6) continue;
      for (let z = Math.ceil(Math.min(a[2], b[2], c[2])); z <= Math.max(a[2], b[2], c[2]); z++) for (let x = Math.ceil(Math.min(a[0], b[0], c[0])); x <= Math.max(a[0], b[0], c[0]); x++) {
        const s = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / D, t = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / D;
        if (s < -0.001 || t < -0.001 || s + t > 1.001) continue;
        const y = s * a[1] + t * b[1] + (1 - s - t) * c[1], X0 = Math.floor(x / LA), Z0 = Math.floor(z / LA), k = X0 * 4096 + Z0;
        let q = CUA.get(k);
        if (!q) CUA.set(k, q = new Float32Array(LA * LA).fill(-1e9));
        const j = (z - Z0 * LA) * LA + x - X0 * LA;
        if (y > q[j]) q[j] = y;
      }
    }
  }
  function graba(u, v) {
    if (Math.abs(MONTE.lejos(u, v)) > 12) return;
    const b = MONTE.donde(u, v) / TR | 0;
    for (const i of [b, b + 1, b - 1]) if (caj[i] && !hecho[i]) {
      hecho[i] = true;
      for (const n of ['laj', 'bol', 'chi']) for (const [k, m] of caj[i][n]) if (n !== 'chi' || Math.abs(m.elements[5]) > 0.045) apunta(formas[n][k], m);
      for (const g of raiz[i]) apunta(g, null);
      return;   // uno por fotograma, que no dé tirón
    }
  }
  const cel = (i, j) => {
    const X0 = Math.floor(i / LA), Z0 = Math.floor(j / LA), q = CUA.get(X0 * 4096 + Z0);
    return q ? q[(j - Z0 * LA) * LA + i - X0 * LA] : -1e9;
  };
  function piedra_(u, v) {   // lo alto del suelo con sus piedras
    const g = MONTE.alto(u, v), x = u / CE, z = v / CE, i = Math.floor(x), j = Math.floor(z), f = x - i, e = z - j, h = (a, b) => Math.max(g, cel(a, b));
    return (h(i, j) * (1 - f) + h(i + 1, j) * f) * (1 - e) + (h(i, j + 1) * (1 - f) + h(i + 1, j + 1) * f) * e;
  }
  function tronco(u, v, rad) {   // ¿toca un pino? Hacia dónde apartarse y cuánto
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const t of TRON.get((Math.floor(u / 4) + a) + ',' + (Math.floor(v / 4) + b)) || []) {
      const x = u - t[0], z = v - t[1], d = Math.hypot(x, z) || 0.01;
      if (d < t[2] + rad) return [x / d, z / d, t[2] + rad - d];
    }
    return null;
  }
  const suelta = (u, v) => Math.abs(MONTE.lejos(u, v)) < 2.5 && MONTE.tramo(MONTE.donde(u, v))[1] === 'suelta';
  // ---- qué se dibuja según dónde esté la cámara
  function tick() {
    if (!G) return;
    const c = camera.position, u = c.x - X, v = c.z - Z;
    G.visible = Math.abs(u) < U + 60 && Math.abs(v) < V + 60;
    if (!G.visible) return;
    const mS = TEJ[0].l.material;
    for (const t of TEJ) if (t.fina) {
      const f = Math.hypot(t.u - u, t.v - v) < (t.f && t.f.visible ? 74 : 66);
      if (f && !t.f) {
        t.f = new T.Mesh(loseta(t.i, t.j, 1), mS);
        t.f.receiveShadow = true;
        G.add(t.f);
        t.f.updateMatrixWorld(true);
      }
      if (t.f) t.f.visible = f;
      t.l.visible = !f;
    }
    for (const b of BLO) {
      const d = Math.hypot(b.u - u, b.v - v);
      b.cerca.visible = d < Q(58, 42);
      b.lejos.visible = d < Q(130, 85);
    }
    for (const a of ARB) {
      const d = Math.hypot(a.u - u, a.v - v) - 6, k = d < (a.cerca.visible ? 50 : 45) * Q(1, 0.72);
      a.cerca.visible = k;
      a.lejos.visible = !k;
    }
  }
  return { pon, tick, graba, piedra: piedra_, tronco, suelta };
})();
