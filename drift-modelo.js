'use strict';
// =====================================================================================
//  CÓMO SON LOS COCHES DE DRIFT: el coupé cuadrado de los ochenta (el 325), el corto y alto de tres colores, el bajo de morro afilado (inventado) y los que
//  salen del cupé rojo (cupe.js) pintados de otra manera. Aletas atornilladas, alerones, llantas hondas, jaula y baquets. Sin marcas.
//  Las chapas son superficies curvas calculadas de su perfil, como las del cupé. Cada forma es una ficha de números (F); los dibujos de la carrocería
//  se pintan en un lienzo y van encima de la chapa.  Ejes: +X = hacia delante, +Z = su derecha, y = 0 en el suelo.
// =====================================================================================
const DRMOD = (() => {
  const { rb, bar, cil, mB, mS, MZ, MX } = COCHES, NEG = 0x15171a, MATE = 0x1f2225, FL = IS_MOBILE ? 0.55 : 1, nn = n => Math.max(2, Math.round(n * FL));
  const curva = P => x => {
    let i = 0;
    while (i < P.length - 2 && x > P[i + 1][0]) i++;
    const [x0, y0] = P[i], [x1, y1] = P[i + 1], h = x1 - x0, k = clamp((x - x0) / h, 0, 1), k2 = k * k, k3 = k2 * k;
    const s = j => {
      const a = P[Math.max(0, j - 1)], b = P[Math.min(P.length - 1, j + 1)];
      return (b[1] - a[1]) / (b[0] - a[0] || 1);
    };
    return (2 * k3 - 3 * k2 + 1) * y0 + (k3 - 2 * k2 + k) * h * s(i) + (3 * k2 - 2 * k3) * y1 + (k3 - k2) * h * s(i + 1);
  };
  // una superficie f(u, v) → punto, con sus normales hacia fuera; lado −1, la del otro costado; uv(q), si lleva dibujo
  function malla(nu, nv, f, lado = 1, uv) {
    const p = [], n = [], t = [], ix = [], E = 1e-3, a = V3(), b = V3();
    let fuera = 0;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const u = i / nu, v = j / nv, q = f(u, v);
      a.copy(f(Math.min(1, u + E), v)).sub(f(Math.max(0, u - E), v));
      b.copy(f(u, Math.min(1, v + E))).sub(f(u, Math.max(0, v - E)));
      a.cross(b).normalize();
      p.push(q.x, q.y, q.z * lado);
      n.push(a.x, a.y, a.z * lado);
      fuera += q.x * 0.3 * a.x + (q.y - 0.55) * a.y + q.z * a.z;
      if (uv) t.push(...uv(q));
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const k = i * (nv + 1) + j, q = [k, k + nv + 1, k + 1, k + 1, k + nv + 1, k + nv + 2];
      if (lado * fuera < 0) ix.push(q[0], q[2], q[1], q[3], q[5], q[4]);
      else ix.push(...q);
    }
    if (fuera < 0) for (let i = 0; i < n.length; i++) n[i] *= -1;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
    if (uv) g.setAttribute('uv', new T.Float32BufferAttribute(t, 2));
    g.setIndex(ix);
    return g;
  }

  // =====================================================================================
  //  LA CHAPA DE UNA FICHA: contorno en planta, línea del hombro y pasos de rueda
  // =====================================================================================
  function chapista(F) {
    const { XF, XR, HW, EJ, RU, ARC, NN, y0 } = F, CO = Math.min(XF, -XR) - 0.3, alto = curva(F.alto);
    const ancho = x => HW * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x / (x > 0 ? XF : XR)), NN * 1.4)), 1 / NN);
    const largo = (z, f) => (f ? XF : XR) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(z / HW), NN)), 1 / (NN * 1.4));
    const PL = [], LL = [0];
    for (let i = 0; i <= 26; i++) PL.push([largo(ancho(CO) * i / 26, true), ancho(CO) * i / 26]);
    for (let x = CO - 0.03; x > -CO; x -= 0.0275) PL.push([x, ancho(x)]);
    for (let i = 26; i >= 0; i--) PL.push([largo(ancho(-CO) * i / 26, false), ancho(-CO) * i / 26]);
    for (let i = 1; i < PL.length; i++) LL.push(LL[i - 1] + Math.hypot(PL[i][0] - PL[i - 1][0], PL[i][1] - PL[i - 1][1]));
    const TOT = LL[LL.length - 1];
    const en = s => {
      let a = 0, b = LL.length - 1;
      while (b - a > 1) {
        const m = (a + b) >> 1;
        if (LL[m] <= s) a = m;
        else b = m;
      }
      const k = clamp((s - LL[a]) / (LL[b] - LL[a] || 1), 0, 1);
      return [lerp(PL[a][0], PL[b][0], k), lerp(PL[a][1], PL[b][1], k)];
    };
    const busca = (a, b, va) => {   // el punto del contorno donde deja de cumplirse
      for (let i = 0; i < 26; i++) {
        const m = (a + b) / 2;
        if (va(en(m))) a = m;
        else b = m;
      }
      return a;
    };
    const sX = x => busca(LL[26], LL[PL.length - 27], q => q[0] > x), sF = z => busca(0, LL[26], q => q[1] < z), sT = z => busca(LL[PL.length - 27], TOT, q => q[1] > z);
    const bajo = x => {
      let y = y0 + 0.05 * smooth(XR + 0.45, XR, x);
      for (const e of EJ) {
        const d = Math.abs(x - e);
        if (d < ARC) y = Math.max(y, RU + Math.sqrt(ARC * ARC - d * d));
      }
      return y;
    };
    const chapa = (s, y, o = 0) => {
      const [x, z] = en(s), a = en(Math.max(0, s - 0.02)), b = en(Math.min(TOT, s + 0.02)), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      let nx = (b[1] - a[1]) / -l, nz = (b[0] - a[0]) / l;
      [nx, nz] = [-nx, -nz];
      if (s < 0.001) [nx, nz] = [1, 0];
      if (s > TOT - 0.001) [nx, nz] = [-1, 0];
      const e = smooth(CO - 0.15, CO + 0.2, Math.abs(x)), k = (y - 0.55) / Math.max(0.1, alto(x) - 0.55);
      let q = y > 0.55 ? -F.cae * k * k : -0.05 * ((0.55 - y) / 0.33) ** 2;
      q -= F.nervio * Math.exp(-(((y - alto(x) + 0.2) / 0.02) ** 2)) * (1 - e);   // el pliegue del costado
      q += F.para * e * smooth(y0 + 0.08, y0 + 0.14, y) * (1 - smooth(F.yp - 0.03, F.yp + 0.03, y));   // los paragolpes, marcados
      return V3(x + nx * (q + o), y, z + nz * (q + o));
    };
    return { F, CO, alto, ancho, largo, en, sX, sF, sT, bajo, chapa, TOT };
  }
  const f_ = v => typeof v === 'function' ? v : () => v;
  const parche = (C, sa, sb, n, ya, yb, m, lado, o = 0.006) => malla(nn(n), m, (u, v) => C.chapa(lerp(sa, sb, u), lerp(f_(ya)(u), f_(yb)(u), v), o), lado);

  // =====================================================================================
  //  LAS PIEZAS QUE SE REPITEN
  // =====================================================================================
  // la aleta atornillada: sale de la chapa por encima de la rueda y vuelve hacia dentro por el borde
  function aleta(z, x, RU, ARC, sale, lado, an = 0.17) {
    return malla(nn(30), 9, (u, v) => {
      const a = lerp(-0.12, Math.PI + 0.12, u), k = Math.min(1, v / 0.8), r = ARC + an * (1 - k) * (1 + 0.35 * Math.cos(a) ** 2), X = x + Math.cos(a) * r, Y = Math.max(0.17, RU + Math.sin(a) * r), b = z(X, Y);
      return V3(X, Y, v > 0.8 ? b + sale - 0.13 * (v - 0.8) / 0.2 : lerp(b - 0.012, b + sale, smooth(0, 0.42, k)));
    }, lado);
  }
  const tornillos = (N, z, x, RU, ARC, lado) => {
    for (let i = 0; i < 7; i++) {
      const a = 0.25 + i * (Math.PI - 0.5) / 6, X = x + Math.cos(a) * (ARC + 0.16), Y = RU + Math.sin(a) * (ARC + 0.16);
      N.push([new T.SphereGeometry(0.011, 6, 4), 0x9ea3a7, [X, Y, lado * (z(X, Y) + 0.014)]]);
    }
  };
  // la llanta honda: labio pulido ancho y los radios metidos
  function rueda(r, w, col, labio, radios) {
    const q = r * 0.75, R = [], torno = P => new T.LatheGeometry(P.map(p => new T.Vector2(...p)), nn(36)).rotateX(Math.PI / 2);
    R.push([torno([[q, -w / 2], [r * 0.93, -w / 2], [r, -w * 0.36], [r, w * 0.36], [r * 0.93, w / 2], [q, w / 2]]), 0x17181a]);
    R.push([torno([[q * 1.02, w * 0.5], [q * 0.97, w * 0.47], [q * 0.9, w * 0.12], [q * 0.88, -w * 0.4]]), labio], [torno([[q * 0.88, -w * 0.4], [q * 0.97, -w * 0.47], [q * 1.02, -w * 0.5]]), labio]);
    for (const s of [-1, 1]) {
      R.push([new T.TorusGeometry(q, 0.008, 6, nn(36)), labio, [0, 0, s * w * 0.49]], [cil(q * 0.62, 0.02, 24), 0x4c5054, [0, 0, s * w * 0.02], MZ], [cil(0.05, 0.05, 16), col, [0, 0, s * w * 0.14], MZ], [cil(0.02, 0.06, 10), 0xb9bec2, [0, 0, s * w * 0.14], MZ]);
      for (let i = 0; i < radios; i++) for (const d of radios > 8 ? [0] : [-0.13, 0.13]) {
        const a = i / radios * TAU, A = V3(Math.cos(a) * 0.04, Math.sin(a) * 0.04, s * w * 0.15), B = V3(Math.cos(a + d) * q * 0.93, Math.sin(a + d) * q * 0.93, s * w * 0.2);
        R.push([new T.BoxGeometry(A.distanceTo(B), radios > 8 ? 0.02 : 0.026, 0.022), col, A.clone().lerp(B, 0.5).toArray(), [0, 0, Math.atan2(B.y - A.y, B.x - A.x)]]);
      }
    }
    return mergeParts(R);
  }
  function dentro(N, F) {   // baquets, salpicadero, volante, jaula, palanca y freno de mano hidráulico
    const J = F.jaula, h = F.techo - 0.08, x1 = F.cab[0][0] - 0.3, b = F.wb - 0.1, t = F.wt - 0.05;
    N.push([rb(F.XF - F.XR - 0.7, 0.08, 1.25, 0.03), 0x0d0e10, [0, 0.21, 0]], [rb(2.3, 0.05, 1.3, 0.02), 0x222428, [-0.35, 0.3, 0]], [rb(0.8, 0.5, 1.1, 0.05), 0x101113, [F.EJ[0], 0.42, 0]], [rb(0.8, 0.42, 1.1, 0.05), 0x101113, [F.EJ[1] - 0.35, 0.5, 0]]);
    N.push([rb(0.3, 0.2, 1.3, 0.07), 0x202327, [x1 + 0.0, 0.82, 0]], [rb(0.26, 0.11, 0.4, 0.05), 0x202327, [x1 - 0.1, 0.92, -0.36]]);
    for (const s of [-1, 1]) {
      N.push([rb(0.5, 0.12, 0.44, 0.05), F.tela, [-0.3, 0.42, s * 0.36], [0, 0, 0.12]], [rb(0.12, 0.62, 0.46, 0.05), F.tela, [-0.6, 0.74, s * 0.36], [0, 0, 0.2]], [rb(0.1, 0.2, 0.28, 0.04), F.tela, [-0.68, 1.1, s * 0.36], [0, 0, 0.2]]);
      for (const k of [-1, 1]) N.push([rb(0.16, 0.4, 0.05, 0.02), F.tela, [-0.53, 0.76, s * 0.36 + k * 0.215], [0, 0, 0.2]], bar([-0.54, 1, s * 0.36 + k * 0.07], [-0.4, 0.5, s * 0.36 + k * 0.08], 0.018, 0x9c1f1f, 6));
      N.push(bar([-0.78, 0.3, s * b], [-0.76, h, s * t], 0.02, J), bar([-0.76, h, s * t], [x1 - 0.42, h - 0.02, s * t], 0.018, J), bar([x1 - 0.42, h - 0.02, s * t], [x1 + 0.1, 0.9, s * b], 0.018, J), bar([-0.76, h, s * t], [F.EJ[1] - 0.1, 0.62, s * 0.48], 0.018, J), bar([-0.77, 0.45, s * b], [-0.77, h - 0.08, -s * t], 0.016, J));
      N.push([rb(1.1, 0.5, 0.04, 0.015), 0x1c1e21, [0.12, 0.62, s * (F.HW - 0.12)]]);
    }
    N.push(bar([-0.76, h, -t], [-0.76, h, t], 0.02, J), bar([x1 - 0.42, h - 0.02, -t], [x1 - 0.42, h - 0.02, t], 0.016, J));
    N.push([new T.TorusGeometry(0.165, 0.016, 8, 24), NEG, [0.26, 0.86, -0.36], [0, Math.PI / 2, 0]], [new T.BoxGeometry(0.02, 0.035, 0.31), NEG, [0.26, 0.86, -0.36]], bar([0.26, 0.86, -0.36], [0.5, 0.8, -0.36], 0.02, NEG));
    N.push(bar([-0.12, 0.34, 0.02], [-0.1, 0.78, 0], 0.014, 0x9da2a6), [new T.SphereGeometry(0.03, 10, 8), NEG, [-0.1, 0.79, 0]], bar([0, 0.36, -0.06], [-0.04, 0.84, -0.06], 0.013, 0xc23028), [cil(0.02, 0.12, 10), 0x111214, [-0.045, 0.88, -0.06]]);
  }
  function aleron(P, N, x, y, w, c, alto, inc = -0.12) {   // sobre dos soportes, con sus tapas
    P.push([rb(0.3, 0.03, w, 0.013), c, [x, y + alto, 0], [0, 0, inc]]);
    for (const s of [-1, 1]) N.push([rb(0.31, 0.13, 0.014, 0.006), MATE, [x, y + alto + 0.01, s * w / 2]], [rb(0.07, alto + 0.04, 0.012, 0.004), 0x8f9498, [x + 0.05, y + alto / 2 - 0.02, s * w * 0.27], [0, 0, 0.12]]);
  }

  // =====================================================================================
  //  EL CUERPO COMPLETO DE UNA FICHA
  // =====================================================================================
  const HE = {};
  function cuerpo(nom) {
    if (HE[nom]) return HE[nom];
    const F = FICHAS[nom], C = chapista(F), P = [], N = [], S = [], G = [], A = [], c = 0xffffff, { alto, ancho, largo, sX, sF, sT, chapa, bajo, CO, TOT } = C, { EJ, HW, XF, XR, RU, ARC } = F;
    const lado = (x, y) => Math.abs(chapa(sX(clamp(x, -CO + 0.02, CO - 0.02)), clamp(y, 0.2, 0.9)).z), tira = (o, uv, s) => malla(nn(230), nn(20), (u, v) => {
      const q = lerp(0, TOT, u), x = C.en(q)[0], a = bajo(x);
      return chapa(q, lerp(a, Math.max(a, alto(x)), v), o);
    }, s, uv);
    for (const s of [-1, 1]) P.push([tira(0, null, s), c]);
    // capó y tapa del maletero, y cómo cierran con el morro y la cola
    const bor = x => Math.abs(chapa(sX(x), alto(x)).z), cr = f => f ? F.bom : 0.03;
    const tapa = (xa, xb, n, o = 0, uv, corta = 1) => malla(nn(n), nn(20), (u, v) => {
      const x = lerp(xa, xb, u), k = (v * 2 - 1) * corta;
      return V3(x, alto(x) + cr(x > 0) * (1 - k * k) + o, bor(x) * k);
    }, 1, uv);
    const cierre = f => malla(nn(30), 12, (u, v) => {
      const xb = f ? CO : -CO, k = u * 2 - 1, zz = ancho(CO) * k, q = chapa((f ? sF : sT)(Math.abs(zz)), alto(largo(Math.abs(zz), f))), B = V3(xb, alto(xb) + cr(f) * (1 - k * k), bor(xb) * k);
      q.z = Math.abs(q.z) * (Math.sign(zz) || 1);
      const r = q.clone().lerp(B, v);
      r.y = lerp(q.y, B.y, v ** 0.7);
      return r;
    });
    const xc = F.cab[0][0] - 0.12, xm = F.cab[F.cab.length - 1][0] + 0.2;
    P.push([cierre(true), c], [cierre(false), c], [tapa(xc, CO, 24), c], [tapa(-CO, xm, 12), c]);
    // la cabina
    const YT = F.techo, Y0 = F.cab[0][1], CR = new T.CatmullRomCurve3(F.cab.map(p => V3(p[0], p[1], 0)), false, 'centripetal');
    const wz = y => lerp(F.wb, F.wt, Math.pow(clamp((y - Y0) / (YT - Y0), 0, 1), 1.15));
    const arriba = (ta, tb, n, va, vb, m, o = 0, uv) => malla(nn(n), m, (u, v) => {
      const q = CR.getPoint(lerp(ta, tb, u)), k = lerp(va, vb, v);
      return V3(q.x + (q.x > -0.3 ? 0.1 : -0.06) * (1 - k * k) * smooth(YT, YT - 0.4, q.y), q.y + 0.026 * (1 - k * k) + o, wz(q.y) * k);
    }, 1, uv);
    const [T1, T2] = F.t;
    P.push([arriba(T1, T2, 26, -1, 1, 16), c]);
    for (const [a, b] of [[0, T1], [T2, 1]]) for (const v of [[-1, -0.9], [0.9, 1]]) P.push([arriba(a, b, 14, v[0], v[1], 2), c]);
    G.push([arriba(0.03, T1 - 0.01, 14, -0.9, 0.9, 10), 0xffffff], [arriba(T2 + 0.01, 0.965, 14, -0.9, 0.9, 10), 0xffffff]);
    N.push([arriba(0, 0.03, 2, -0.9, 0.9, 8), NEG], [arriba(0.965, 1, 2, -0.9, 0.9, 8), NEG], [arriba(T1 - 0.05, T1, 2, -0.9, 0.9, 12, 0.003), F.franja ?? NEG]);
    // los costados de la cabina, con sus ventanas recortadas
    const red = (Q, r) => {
      const h = new T.Path(), n = Q.length;
      Q.forEach((q, i) => {
        const f = p => {
          const k = Math.min(0.45, r / Math.hypot(p[0] - q[0], p[1] - q[1]));
          return [lerp(q[0], p[0], k), lerp(q[1], p[1], k)];
        };
        const A = f(Q[(i + n - 1) % n]), B = f(Q[(i + 1) % n]);
        if (i) h.lineTo(...A);
        else h.moveTo(...A);
        h.quadraticCurveTo(q[0], q[1], ...B);
      });
      h.closePath();
      return h;
    };
    const plano = (sh, s, o = 0) => {
      const g = new T.ShapeGeometry(sh, 8), p = g.attributes.position, I = g.index.array;
      for (let i = 0; i < p.count; i++) p.setZ(i, s * (wz(p.getY(i)) + o));
      if (s < 0) for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]];
      g.computeVertexNormals();
      return g;
    };
    const f = new T.Shape(), a0 = F.cab[0], a1 = F.cab[F.cab.length - 1];
    f.moveTo(a0[0], a0[1] - 0.05);
    for (const p of CR.getPoints(48)) f.lineTo(p.x, p.y);
    f.lineTo(a1[0], a1[1] - 0.05);
    f.closePath();
    f.holes.push(red(F.V1, 0.035), red(F.V2, 0.05));
    const v1 = new T.Shape(red(F.V1, 0.035).getPoints(8)), v2 = new T.Shape(red(F.V2, 0.05).getPoints(8)), zc = (x, y, o = 0.012) => wz(y) + o;
    for (const s of [-1, 1]) {
      P.push([plano(f, s), c]);
      G.push([plano(v2, s, -0.004), 0xffffff]);
      if (s > 0) G.push([plano(v1, s, -0.004), 0xffffff]);
      for (const Q of [F.V1, F.V2]) Q.forEach((q, i) => {   // los junquillos
        const r = Q[(i + 1) % Q.length];
        N.push(bar([q[0], q[1], s * zc(...q, 0.002)], [r[0], r[1], s * zc(...r, 0.002)], 0.009, NEG, 5));
      });
      const xp = F.V1[0][0] + 0.02, y = F.V1[0][1] + 0.06;   // el retrovisor
      N.push([new T.SphereGeometry(0.095, 14, 9), F.retro ?? NEG, [xp, y, s * (HW + 0.07)], [0, 0, 0], [0.75, 0.68, 1.05]], [rb(0.09, 0.04, 0.16, 0.014), NEG, [xp + 0.03, y - 0.05, s * (HW - 0.04)]]);
      S.push([cil(0.066, 0.006, 14), 0x9fb2bd, [xp - 0.072, y, s * (HW + 0.07)], MX, [0.8, 1, 1.15]]);
      // rendijas de la puerta, tirador, faldón
      const ren = (x0, d) => malla(3, 10, (u, v) => {
        const Y = lerp(0.28, alto(x0) - 0.01, v);
        return chapa(sX(x0 + d * smooth(0.6, 0.3, Y)) + (u - 0.5) * 0.009, Y, 0.0065);
      }, s);
      N.push([ren(F.V1[0][0] + 0.07, 0), 0x0a0b0c], [ren(F.V1[4][0], 0.12), 0x0a0b0c], [parche(C, sX(F.V1[4][0] + 0.2), sX(F.V1[4][0] + 0.06), 5, alto(-0.2) - 0.14, alto(-0.2) - 0.11, 2, s, 0.02), NEG]);
      P.push([malla(nn(30), 5, (u, v) => {
        const x = lerp(EJ[0] - ARC - 0.02, EJ[1] + ARC + 0.02, u), z = chapa(sX(x), 0.3).z;
        return V3(x, lerp(0.33, 0.13, v), z + 0.075 * smooth(0, 0.5, v) - 0.1 * smooth(0.8, 1, v));
      }, s), F.falda ?? c]);
      // pasos de rueda y aletas
      EJ.forEach((x, i) => {
        N.push([cil(ARC - 0.005, 0.36, 26), 0x0b0c0d, [x, RU + 0.01, s * (HW - 0.24)], MZ]);
        A.push([aleta(lado, x, RU, ARC, F.sale[i], s, F.an), c]);
        tornillos(N, lado, x, RU, ARC, s);
      });
    }
    // morro y cola, lo propio de cada uno; luego, por dentro
    F.cara({ C, P, N, S, G, c, F, parche: (...a) => parche(C, ...a), alto, sF, sT, sX, chapa, TOT });
    const wb = F.wb;
    for (const z of [-0.42, 0.12]) N.push(bar([a0[0] - 0.02, a0[1] + 0.025, z], [a0[0] - 0.24, a0[1] + 0.16, z + 0.4], 0.008, NEG, 6));
    N.push([rb(0.05, 0.6, 1.5, 0.02), 0x0b0c0d, [a0[0] - 0.05, 0.55, 0]], [rb(0.9, 0.02, wb * 1.75, 0.008), 0x17191b, [a1[0] + 0.35, a1[1] - 0.09, 0]]);
    dentro(N, F);
    // las capas donde va el dibujo: los dos costados, el capó y el techo
    const L = XF - XR, uL = q => [(q.x - XR) / L, clamp((q.y - 0.12) / 1, 0, 1)], D = {
      r: tira(0.0035, uL, 1), l: tira(0.0035, q => [1 - uL(q)[0], uL(q)[1]], -1),
      c: tapa(xc + 0.02, CO, 24, 0.0035, q => [q.z / (HW * 2) + 0.5, (q.x - xc) / (CO - xc)], 0.985), t: arriba(T1, T2, 20, -0.96, 0.96, 12, 0.0035, q => [q.z / (F.wt * 2) + 0.5, (q.x + 1.4) / 2]),
    };
    return HE[nom] = { F, P: mergeParts(P), A: mergeParts(A), N: mergeParts(N), S: mergeParts(S), G: mergeParts(G), D };
  }

  // =====================================================================================
  //  LAS FICHAS
  // =====================================================================================
  const placa = (S, x, y) => S.push([rb(0.012, 0.11, 0.5, 0.004), 0xf3f4f2, [x, y, 0]]);
  const foco = (S, N, q, y, r, s) => {   // redondo, con su aro y su fondo
    S.push([new T.SphereGeometry(r, 18, 10), 0xfdfbf0, [q.x - r * 0.32, y, s * q.z], [0, 0, 0], [0.45, 1, 1]], [new T.TorusGeometry(r, 0.009, 7, 24), 0xd5d9db, [q.x + 0.004, y, s * q.z], [0, Math.PI / 2, 0]], [cil(r * 0.32, 0.012, 12), 0xb8c4cc, [q.x + r * 0.12, y, s * q.z], MX]);
  };
  const FICHAS = {
    // el cuadrado de los ochenta: morro recto con cuatro faros redondos en una banda negra, paragolpes fino y colín de pato
    tres: {
      XF: 2.1, XR: -2.16, HW: 0.83, EJ: [1.3, -1.24], RU: 0.315, ARC: 0.385, NN: 7.5, y0: 0.2, cae: 0.035, nervio: 0.012, para: 0.02, yp: 0.5, bom: 0.035, jaula: 0x8d9296, tela: 0x1d1f23,
      alto: [[-2.16, 0.94], [-1.9, 0.955], [-1.3, 0.96], [-0.4, 0.945], [0.6, 0.925], [1.2, 0.885], [1.8, 0.825], [2.02, 0.79], [2.1, 0.765]],
      cab: [[0.8, 0.93], [0.6, 1.07], [0.36, 1.24], [0.2, 1.335], [0, 1.375], [-0.4, 1.385], [-0.85, 1.37], [-1.02, 1.32], [-1.18, 1.17], [-1.38, 0.975]], techo: 1.385, wb: 0.755, wt: 0.6, t: [0.31, 0.755], sale: [0.1, 0.13], an: 0.18,
      V1: [[0.6, 0.965], [0.2, 1.265], [0.08, 1.315], [-0.3, 1.325], [-0.42, 1.322], [-0.38, 0.965]], V2: [[-0.48, 0.965], [-0.53, 1.32], [-0.88, 1.31], [-0.98, 1.25], [-1.2, 1.0], [-1.18, 0.965]],
      cara({ P, N, S, G, c, parche, sF, sT, sX, chapa, alto, TOT }) {
        for (const s of [-1, 1]) {
          N.push([parche(0, sF(0.72), 16, 0.565, 0.735, 3, s, 0.006), 0x0d0e10]);   // la banda de los faros
          for (let i = 0; i < 6; i++) N.push([parche(sF(0.13), sF(0.36), 6, 0.58 + i * 0.024, 0.59 + i * 0.024, 1, s, 0.012), 0x2b2e31]);
          for (const [z, r] of [[0.44, 0.066], [0.62, 0.071]]) foco(S, N, chapa(sF(z), 0.65, 0.008), 0.65, r, s);
          // las dos rejillas del centro
          const q = chapa(sF(0.06), 0.65, 0);
          N.push([rb(0.03, 0.165, 0.1, 0.014), 0x0a0b0c, [q.x + 0.018, 0.65, s * 0.058]]);
          for (let i = 0; i < 5; i++) N.push([rb(0.012, 0.13, 0.006, 0.002), 0x34383c, [q.x + 0.036, 0.65, s * (0.024 + i * 0.017)]]);
          S.push([new T.TorusGeometry(0.047, 0.006, 6, 20), 0x3a3e42, [q.x + 0.034, 0.65, s * 0.058], [0, Math.PI / 2, 0], [1, 1.72, 1]]);
          // paragolpes negro, intermitentes, antinieblas, toma de aire
          N.push([parche(0, sX(1.72), 40, 0.44, 0.515, 4, s, 0.05), 0x141618], [parche(0, sF(0.42), 12, 0.26, 0.38, 3, s, 0.008), 0x0c0d0e], [parche(sX(-1.7), TOT, 40, 0.44, 0.52, 4, s, 0.045), 0x141618]);
          S.push([parche(sF(0.46), sF(0.7), 6, 0.455, 0.5, 2, s, 0.056), 0xe2741a], [parche(sF(0.5), sF(0.64), 5, 0.28, 0.355, 2, s, 0.014), 0xf0ead0]);
          // pilotos
          N.push([parche(sT(0.78), sT(0.3), 10, 0.655, 0.835, 4, s, 0.006), 0x1a0b0c]);
          S.push([parche(sT(0.77), sT(0.52), 7, 0.665, 0.77, 3, s, 0.014), 0xb8151b], [parche(sT(0.51), sT(0.31), 6, 0.665, 0.825, 3, s, 0.014), 0x8e1015], [parche(sT(0.77), sT(0.52), 7, 0.775, 0.825, 2, s, 0.014), 0xdf7a1c]);
        }
        N.push([parche(sT(0.29), TOT, 8, 0.66, 0.83, 2, 1, 0.005), 0x101214], [parche(sT(0.29), TOT, 8, 0.66, 0.83, 2, -1, 0.005), 0x101214]);
        placa(S, chapa(TOT, 0.74, 0.012).x, 0.745);
        // el labio de delante, el difusor y el colín de pato
        P.push([malla(nn(40), 6, (u, v) => {
          const z = (u * 2 - 1) * 0.86, k = Math.abs(z) / 0.86, x = 2.125 - 0.13 * k ** 6;
          return V3(x - 0.1 * smooth(0.55, 1, v), lerp(0.33, 0.12, smooth(0, 0.7, v)), z);
        }), c], [malla(nn(40), 9, (u, v) => {
          const k = Math.abs(u * 2 - 1), a = lerp(0.1, 1, smooth(1, 0.86, k));
          return V3(-1.88 - 0.27 * v - 0.03 * (1 - k * k), alto(-1.9) + 0.008 + (0.115 * v ** 1.7 - 0.03 * smooth(0.9, 1, v)) * a, (u * 2 - 1) * 0.77);
        }), c]);
        N.push([rb(0.5, 0.016, 1.62, 0.006), NEG, [1.91, 0.118, 0]], [rb(0.3, 0.16, 1.1, 0.03), 0x0d0e0f, [-2.05, 0.27, 0]], [cil(0.045, 0.22, 16), 0x9da2a6, [-2.2, 0.25, 0.42], MX], [cil(0.037, 0.225, 14), 0x070808, [-2.203, 0.25, 0.42], MX]);
        for (const s of [-1, 1]) N.push([cil(0.013, 0.03, 8), 0xb9bec2, [1.55, alto(1.55) + 0.03, s * 0.5]]);   // los pasadores del capó
        N.push(bar([2.14, 0.3, 0.55], [2.2, 0.26, 0.55], 0.012, 0xc4261c));
      },
    },
    // el corto y alto: faros grandes de cristal, bocas enormes, el radiador a la vista, tomas en el capó y alerón
    uno: {
      XF: 2.1, XR: -2.06, HW: 0.86, EJ: [1.32, -1.3], RU: 0.33, ARC: 0.4, NN: 4.2, y0: 0.19, cae: 0.06, nervio: 0.016, para: 0.035, yp: 0.6, bom: 0.07, jaula: 0xe8e8e6, tela: 0x24262a, retro: 0x8f9498, franja: 0xf2d21a,
      alto: [[-2.06, 0.99], [-1.8, 1.015], [-1.3, 1.01], [-0.4, 0.975], [0.6, 0.955], [1.2, 0.915], [1.7, 0.84], [1.95, 0.76], [2.1, 0.7]],
      cab: [[0.98, 0.955], [0.68, 1.12], [0.34, 1.295], [0.08, 1.385], [-0.28, 1.425], [-0.65, 1.415], [-0.98, 1.34], [-1.3, 1.2], [-1.66, 1.03]], techo: 1.425, wb: 0.785, wt: 0.575, t: [0.36, 0.67], sale: [0.09, 0.12], an: 0.19,
      V1: [[0.68, 1], [0.3, 1.24], [0.04, 1.335], [-0.3, 1.37], [-0.44, 1.367], [-0.4, 1]], V2: [[-0.5, 1.005], [-0.55, 1.36], [-0.72, 1.345], [-0.98, 1.255], [-1.2, 1.13], [-1.3, 1.03], [-1.26, 1.005]],
      cara({ P, N, S, G, c, parche, sF, sT, sX, chapa, alto, TOT }) {
        for (const s of [-1, 1]) {
          const a = sF(0.43), b = sX(1.68), y0 = u => 0.6 + 0.075 * u ** 2, y1 = u => 0.735 + 0.055 * Math.sin(Math.PI * Math.min(1, u * 1.1)) * (1 - 0.4 * u);
          N.push([parche(a, b, 20, u => y0(u) - 0.012, u => y1(u) + 0.012, 4, s, 0.006), 0x16181b]);
          S.push([parche(a, b, 20, y0, y1, 5, s, 0.012), 0x8b949a]);
          G.push([parche(a, b, 20, y0, y1, 5, s, 0.03), 0xffffff]);
          for (const [z, r] of [[0.5, 0.05], [0.655, 0.058]]) foco(S, N, chapa(sF(z), 0.685, 0.016), z < 0.6 ? 0.672 : 0.685, r, s);
          // las dos rejillas redondeadas del centro
          const q = chapa(sF(0.14), 0.61, 0);
          N.push([cil(0.098, 0.03, 26), 0x0a0b0c, [q.x + 0.008, 0.605, s * 0.13], MX, [0.8, 1, 1.1]]);
          S.push([new T.TorusGeometry(0.098, 0.01, 8, 28), 0x2a2e32, [q.x + 0.024, 0.605, s * 0.13], [0, Math.PI / 2, 0], [1.1, 0.8, 1]]);
          for (let i = -2; i < 3; i++) N.push([rb(0.012, 0.135 - Math.abs(i) * 0.018, 0.008, 0.002), 0x3d4246, [q.x + 0.026, 0.605, s * 0.13 + i * 0.034]]);
          // bocas de los lados
          N.push([parche(sF(0.5), sX(1.86), 14, u => 0.28 + 0.05 * u, u => 0.44 + 0.07 * u, 4, s, 0.006), 0x0a0b0c], [parche(0, sF(0.4), 12, 0.25, 0.455, 4, s, 0.006), 0x0b0c0d]);
          S.push([parche(0, sF(0.38), 12, 0.275, 0.44, 4, s, 0.012), 0xa9afb4]);
          for (let i = 0; i < 6; i++) N.push([parche(0, sF(0.38), 12, 0.288 + i * 0.027, 0.293 + i * 0.027, 1, s, 0.018), 0x4b5054]);
          // pilotos en ele
          N.push([parche(sX(-1.78), sT(0.4), 14, 0.695, 0.87, 4, s, 0.006), 0x1a0b0c]);
          S.push([parche(sX(-1.79), sT(0.41), 14, 0.705, 0.8, 3, s, 0.014), 0xc0161c], [parche(sX(-1.79), sT(0.55), 10, 0.806, 0.86, 2, s, 0.014), 0xe9e4e2]);
          // tomas del capó
          N.push([new T.SphereGeometry(0.1, 16, 9, 0, TAU, 0, Math.PI / 2), 0x0f1012, [1.42, alto(1.42) + 0.05, s * 0.33], [0, 0, -0.2], [1.5, 0.75, 1]], [rb(0.2, 0.012, 0.16, 0.004), 0x26292c, [1.15, alto(1.15) + 0.065, s * 0.3], [0, 0, -0.1]]);
          N.push([cil(0.05, 0.2, 14), 0x8f9498, [-2.1, 0.27, s * 0.45], MX], [cil(0.041, 0.205, 14), 0x070808, [-2.103, 0.27, s * 0.45], MX]);
          // las aletitas del paragolpes
          for (const y of [0.33, 0.43]) N.push([rb(0.2, 0.012, 0.16, 0.004), NEG, [1.86, y, s * 0.89], [0, s * 0.35, 0.12]]);
        }
        placa(S, chapa(TOT, 0.6, 0.012).x, 0.6);
        P.push([malla(nn(40), 5, (u, v) => {
          const z = (u * 2 - 1) * 0.88, x = 2.12 - 0.34 * Math.abs(z / 0.88) ** 3 + 0.04;
          return V3(x - 0.1 * smooth(0.6, 1, v), lerp(0.27, 0.12, smooth(0, 0.7, v)), z);
        }), NEG]);
        N.push([rb(0.4, 0.2, 1.2, 0.04), 0x0d0e0f, [-1.93, 0.28, 0]], [rb(0.12, 0.03, 0.12, 0.01), 0xc4261c, [1.98, 0.23, -0.55]]);
        aleron(P, N, -1.86, alto(-1.86), 1.36, NEG, 0.2);
      },
    },
    // el inventado: bajo, morro afilado con faros rasgados, techo que cae hasta la cola y alerón alto
    kaido: {
      XF: 2.24, XR: -2.14, HW: 0.86, EJ: [1.36, -1.26], RU: 0.32, ARC: 0.39, NN: 4.6, y0: 0.18, cae: 0.07, nervio: 0.022, para: 0.03, yp: 0.54, bom: 0.05, jaula: 0xd9dcde, tela: 0x3a1f4a,
      alto: [[-2.14, 0.86], [-1.9, 0.905], [-1.3, 0.92], [-0.4, 0.88], [0.6, 0.86], [1.2, 0.82], [1.8, 0.715], [2.08, 0.63], [2.24, 0.57]],
      cab: [[0.96, 0.865], [0.6, 1.03], [0.24, 1.18], [-0.04, 1.255], [-0.36, 1.285], [-0.75, 1.265], [-1.15, 1.17], [-1.5, 1.05], [-1.86, 0.93]], techo: 1.285, wb: 0.78, wt: 0.55, t: [0.34, 0.6], sale: [0.09, 0.12], an: 0.18,
      V1: [[0.62, 0.9], [0.2, 1.125], [-0.04, 1.2], [-0.35, 1.235], [-0.48, 1.232], [-0.42, 0.9]], V2: [[-0.54, 0.91], [-0.59, 1.225], [-0.8, 1.2], [-1.12, 1.1], [-1.36, 0.985], [-1.3, 0.93]],
      cara({ P, N, S, G, c, parche, sF, sT, sX, chapa, alto, TOT }) {
        for (const s of [-1, 1]) {
          const a = sF(0.36), b = sX(1.72), y0 = u => 0.525 + 0.12 * u, y1 = u => 0.575 + 0.13 * u;
          N.push([parche(a, b, 22, u => y0(u) - 0.014, u => y1(u) + 0.01, 4, s, 0.006), 0x101214]);
          S.push([parche(a, b, 22, u => y1(u) - 0.02, y1, 2, s, 0.014), 0xf5fbff], [parche(sX(1.82), sX(1.74), 4, 0.625, 0.655, 2, s, 0.014), 0xef8f25]);
          for (const z of [0.46, 0.6]) foco(S, N, chapa(sF(z), 0.56, 0.01), 0.553 + (z - 0.46) * 0.12, 0.026, s);
          G.push([parche(a, b, 22, y0, y1, 4, s, 0.022), 0xffffff]);
          N.push([parche(0, sF(0.52), 16, 0.23, 0.42, 4, s, 0.006), 0x0a0b0c], [parche(sF(0.6), sX(1.95), 10, 0.25, u => 0.36 + 0.06 * u, 3, s, 0.006), 0x0a0b0c]);
          for (let i = 0; i < 7; i++) S.push([parche(0, sF(0.44), 12, 0.25 + i * 0.022, 0.262 + i * 0.022, 1, s, 0.012), 0x8d9397]);
          // pilotos: dos aros por lado en una banda oscura
          N.push([parche(sX(-1.86), TOT, 30, 0.66, 0.79, 4, s, 0.006), 0x120a0c]);
          for (const z of [0.4, 0.62]) {
            const q = chapa(sT(z), 0.725, 0.012);
            S.push([new T.TorusGeometry(0.046, 0.012, 8, 24), 0xd3161c, [q.x, 0.725, s * q.z], [0, Math.PI / 2 - s * 0.2, 0]], [cil(0.022, 0.012, 14), 0xe8e2df, [q.x, 0.725, s * q.z], MX]);
          }
          N.push([rb(0.42, 0.012, 0.1, 0.004), 0x0b0c0d, [1.3, alto(1.3) + 0.05, s * 0.36], [0, s * 0.12, -0.13]], [rb(0.42, 0.012, 0.1, 0.004), 0x0b0c0d, [1.05, alto(1.05) + 0.053, s * 0.36], [0, s * 0.12, -0.08]]);
        }
        placa(S, chapa(TOT, 0.56, 0.012).x, 0.56);
        P.push([malla(nn(40), 5, (u, v) => {
          const z = (u * 2 - 1) * 0.88, x = 2.26 - 0.34 * Math.abs(z / 0.88) ** 3.4;
          return V3(x - 0.1 * smooth(0.6, 1, v), lerp(0.25, 0.1, smooth(0, 0.7, v)), z);
        }), c]);
        N.push([rb(0.4, 0.18, 1.2, 0.04), 0x0d0e0f, [-2, 0.26, 0]], [cil(0.06, 0.26, 18), 0xb3b8bc, [-2.2, 0.27, 0.48], [0, 0, Math.PI / 2 + 0.16]], [cil(0.05, 0.265, 16), 0x070808, [-2.203, 0.27, 0.48], [0, 0, Math.PI / 2 + 0.16]]);
        aleron(P, N, -1.93, alto(-1.9), 1.62, c, 0.3);
      },
    },
  };

  // =====================================================================================
  //  LOS DIBUJOS DE LA CARROCERÍA. d(c, w, h, parte): parte l y r, los costados (el morro a la derecha en r y a la izquierda en l); c, el capó; t, el techo
  // =====================================================================================
  const poli = (c, w, h, col, P) => {
    c.fillStyle = col;
    c.beginPath();
    P.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x * w, (1 - y) * h));
    c.fill();
  };
  const alReves = (c, w, k) => k === 'l' && (c.translate(w, 0), c.scale(-1, 1));   // pinta el costado izquierdo como el espejo del derecho
  const VINILO = {
    tricolor(c, w, h, k) {   // rojo por abajo y en los extremos, blanco en medio y cuchilladas negras
      const R = '#e0291c', B = '#f3f3f1', N = '#17181a';
      if (k === 'c') {
        poli(c, w, h, N, [[0, 0], [1, 0], [1, 1], [0, 1]]);
        poli(c, w, h, B, [[0, 0], [0.16, 0], [0.05, 1], [0, 1]]);
        poli(c, w, h, B, [[1, 0], [0.84, 0], [0.95, 1], [1, 1]]);
        poli(c, w, h, R, [[0, 0.72], [0.2, 1], [0, 1]]);
        poli(c, w, h, R, [[1, 0.72], [0.8, 1], [1, 1]]);
        return;
      }
      if (k === 't') {
        poli(c, w, h, B, [[0, 0], [1, 0], [1, 1], [0, 1]]);
        for (let i = 0; i < 4; i++) poli(c, w, h, i % 2 ? R : N, [[0.1 + i * 0.22, 0], [0.24 + i * 0.22, 0], [0.12 + i * 0.22, 1], [i * 0.22 - 0.02, 1]]);
        return;
      }
      c.save();
      alReves(c, w, k);
      poli(c, w, h, R, [[0, 0], [1, 0], [1, 1], [0, 1]]);
      poli(c, w, h, B, [[0.2, 0.36], [0.3, 0.1], [0.66, 0.1], [0.7, 0.5], [0.9, 0.66], [0.76, 1], [0.12, 1]]);
      poli(c, w, h, N, [[0.3, 0.92], [0.52, 0.66], [0.47, 0.1], [0.62, 0.1], [0.64, 0.62], [0.88, 0.76], [0.86, 0.92]]);
      poli(c, w, h, N, [[0.02, 0.9], [0.2, 0.76], [0.36, 0.42], [0.31, 0.38], [0.14, 0.66], [0, 0.72]]);
      poli(c, w, h, '#b9b9b4', [[0.34, 0.1], [0.44, 0.1], [0.4, 0.44], [0.33, 0.44]]);
      for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) poli(c, w, h, N, [[0.7 + i * 0.012, 0.3 + j * 0.04], [0.712 + i * 0.012, 0.3 + j * 0.04], [0.712 + i * 0.012, 0.34 + j * 0.04], [0.7 + i * 0.012, 0.34 + j * 0.04]]);
      c.restore();
    },
    gris(c, w, h, k) {   // gris plomo, azul y rojo a cuchilla
      const R = '#e2331f', A = '#2257b8';
      if (k === 'c' || k === 't') {
        poli(c, w, h, R, [[0, 0], [0.3, 0], [0.42, 1], [0, 1]]);
        poli(c, w, h, A, [[0.3, 0], [0.52, 0], [0.62, 1], [0.42, 1]]);
        poli(c, w, h, '#eceeee', [[0.52, 0], [0.55, 0], [0.65, 1], [0.62, 1]]);
        return;
      }
      c.save();
      alReves(c, w, k);
      poli(c, w, h, A, [[0.6, 0.05], [0.74, 0.05], [1, 0.62], [1, 0.86], [0.84, 0.86]]);
      poli(c, w, h, R, [[0.74, 0.05], [1, 0.05], [1, 0.62]]);
      poli(c, w, h, '#eceeee', [[0.57, 0.05], [0.6, 0.05], [0.84, 0.86], [0.81, 0.86]]);
      poli(c, w, h, R, [[0, 0.62], [0.16, 0.9], [0, 0.9]]);
      c.restore();
    },
    raya(c, w, h, k) {   // el blanco de los ochenta: tres franjas inventadas
      const F = ['#0f7f86', '#f0b22c', '#d8402a'];
      if (k === 'c' || k === 't') {
        F.forEach((q, i) => poli(c, w, h, q, [[0.2 + i * 0.05, 0], [0.25 + i * 0.05, 0], [0.25 + i * 0.05, 1], [0.2 + i * 0.05, 1]]));
        return;
      }
      c.save();
      alReves(c, w, k);
      F.forEach((q, i) => poli(c, w, h, q, [[0, 0.4 - i * 0.05], [0.62, 0.4 - i * 0.05], [0.86, 0.82 - i * 0.05], [1, 0.82 - i * 0.05], [1, 0.77 - i * 0.05], [0.87, 0.77 - i * 0.05], [0.63, 0.35 - i * 0.05], [0, 0.35 - i * 0.05]]));
      c.restore();
    },
    llamas(c, w, h, k) {   // el inventado: chorros de otro color
      const A = '#19d3c5', B = '#f4f1ff';
      const ola = (y, g, q) => {
        c.fillStyle = q;
        c.beginPath();
        c.moveTo(w, (1 - y) * h);
        c.bezierCurveTo(w * 0.7, (1 - y - 0.22) * h, w * 0.45, (1 - y + 0.2) * h, w * 0.02, (1 - y - 0.12) * h);
        c.bezierCurveTo(w * 0.45, (1 - y + 0.2 + g) * h, w * 0.7, (1 - y - 0.22 + g) * h, w, (1 - y + g) * h);
        c.fill();
      };
      if (k === 'c' || k === 't') {
        poli(c, w, h, NEGRO, [[0.3, 0], [0.7, 0], [0.6, 1], [0.4, 1]]);
        poli(c, w, h, A, [[0.26, 0], [0.3, 0], [0.4, 1], [0.37, 1]]);
        poli(c, w, h, A, [[0.74, 0], [0.7, 0], [0.6, 1], [0.63, 1]]);
        return;
      }
      c.save();
      alReves(c, w, k);
      ola(0.5, 0.2, A);
      ola(0.4, 0.1, B);
      poli(c, w, h, NEGRO, [[0, 0], [1, 0], [1, 0.12], [0, 0.2]]);
      c.restore();
    },
  }, NEGRO = '#17181a';
  const lienzos = {};
  const lienzo = (n, k) => lienzos[n + k] ||= canvasTex(k === 'l' || k === 'r' ? 1024 : 512, k === 'l' || k === 'r' ? 256 : 512, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    VINILO[n](c, w, h, k);
  });
  const pintura = {};
  const pinta = col => pintura[col] ||= new T.MeshPhysicalMaterial({ color: col, vertexColors: true, roughness: 0.34, metalness: 0.18, clearcoat: 0.9, clearcoatRoughness: 0.1, side: T.DoubleSide });
  const mV = MAT(0x1d272c, 0.06, 0.2, { transparent: true, opacity: 0.42, side: T.DoubleSide, depthWrite: false }), mN = MAT(0xffffff, 0.6, 0.08, { vertexColors: true, side: T.DoubleSide });
  const pegada = t => new T.MeshPhysicalMaterial({ map: t, transparent: true, roughness: 0.34, metalness: 0.1, clearcoat: 0.9, clearcoatRoughness: 0.1, side: T.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), pegadas = {};

  // q: { forma: 'tres' | 'uno' | 'kaido' | 'cupe', col, vinilo, llanta: [color, labio, radios] }
  function haz(q) {
    const g = new T.Group(), cu = q.forma === 'cupe', M = cu ? deCupe(q) : cuerpo(q.forma), F = cu ? CUFI : M.F, mete = (geo, mat, sombra) => {
      const o = new T.Mesh(geo, mat);
      if (sombra) o.castShadow = o.receiveShadow = true;
      g.add(o);
      return o;
    };
    mete(M.P, pinta(q.col), 1);
    if (M.A) mete(M.A, pinta(q.aleta ?? q.col), 1);
    mete(M.N, mN, 1);
    mete(M.S, mS);
    if (M.X) mete(M.X, mN, 1);
    if (q.vinilo && M.D) for (const k in M.D) mete(M.D[k], pegadas[q.vinilo + k] ||= pegada(lienzo(q.vinilo, k)));
    mete(M.G, mV).renderOrder = 2;
    const kr = F.RU + q.llanta.join(), R = HE['r' + kr] ||= rueda(F.RU, 0.27, ...q.llanta);
    const wheels = [[F.EJ[0], -1, 0], [F.EJ[0], 1, 0], [F.EJ[1], -1, 1], [F.EJ[1], 1, 1]].map(([x, s, i]) => {
      const p = new T.Group(), m = new T.Mesh(R, mS);
      p.position.set(x, F.RU, s * (F.HW + F.sale[i] - 0.15));
      m.castShadow = true;
      m.scale.z = s;
      const caida = new T.Group();   // las ruedas, algo caídas hacia dentro
      caida.rotation.x = -s * (i ? 0.03 : 0.085);
      caida.add(m);
      p.add(caida);
      g.add(p);
      return { p, m };
    });
    scene.add(g);
    return { g, wheels: wheels.map(w => w.p), doors: [], dress(st, spin) {
      wheels.forEach((w, i) => {
        w.p.rotation.y = i < 2 ? -st : 0;
        w.m.rotation.z = -spin - (i > 1 ? this.tras || 0 : 0);
      });
    } };
  }
  // los que salen del cupé rojo: la misma chapa, toda de un color, con aletas anchas, faldón y alerón
  const CUFI = { HW: 0.875, EJ: [1.4, -1.32], RU: 0.33, ARC: 0.385, sale: [0.09, 0.12] };
  function deCupe(q) {
    if (HE['cu' + q.col]) return HE['cu' + q.col];
    if (HE.cu) return HE['cu' + q.col] = { ...HE.cu, N: chapaCol(HE.cu.N0, q.col) };
    const m = CUPE.sinLetras(), P = m.P.clone(), X = [], A = [], c = P.attributes.color.array.slice(), lado = x => 0.012 + 0.875 * Math.max(0.2, 1 - Math.abs(x / (x > 0 ? 2.24 : 2.24)) ** 7) ** 0.2;
    c.fill(1);
    P.setAttribute('color', new T.BufferAttribute(c, 3, m.P.attributes.color.normalized));
    for (const s of [-1, 1]) {
      CUFI.EJ.forEach((x, i) => {
        A.push([aleta(lado, x, CUFI.RU, CUFI.ARC, CUFI.sale[i], s, 0.18), 0xffffff]);
        tornillos(X, lado, x, CUFI.RU, CUFI.ARC, s);
      });
      A.push([malla(nn(20), 5, (u, v) => V3(lerp(0.98, -0.9, u), lerp(0.34, 0.12, v), 0.865 + 0.08 * smooth(0, 0.5, v) - 0.1 * smooth(0.8, 1, v)), s), 0xffffff]);
      X.push([cil(0.036, 0.16, 14), 0xa9aeb2, [-2.22, 0.215, s * 0.52], MX], [cil(0.036, 0.16, 14), 0xa9aeb2, [-2.22, 0.215, s * 0.43], MX]);
    }
    X.push([rb(0.42, 0.02, 1.7, 0.008), NEG, [2.02, 0.118, 0]]);
    aleron(A, X, -1.95, 0.96, 1.5, NEG, 0.27);
    // el bulto del capó
    A.push([malla(nn(14), nn(12), (u, v) => {
      const x = lerp(1.05, 1.85, u), k = v * 2 - 1;
      return V3(x, lerp(0.925, 0.8, smooth(0.9, 1.9, x)) + 0.02 + 0.035 * Math.sin(Math.PI * u) * (1 - k ** 4), 0.32 * k);
    }), 0xffffff]);
    HE.cu = { P: junta(P, mergeParts(A)), N0: m.N, N: m.N, S: m.S, G: m.G, X: mergeParts(X) };
    return deCupe(q);
  }
  function chapaCol(g, col) {   // la puerta y la aleta negras del rojo, aquí del color del coche
    const n = g.clone(), a = n.attributes.color, w = new T.Color(0x17191b), c = new T.Color(col);
    for (let i = 0; i < a.count; i++) if (Math.abs(a.getX(i) - w.r) + Math.abs(a.getY(i) - w.g) + Math.abs(a.getZ(i) - w.b) < 2e-4) a.setXYZ(i, c.r, c.g, c.b);
    return n;
  }
  function junta(a, b) {   // dos mallas ya hechas, en una
    const g = new T.BufferGeometry(), A = a.index ? a.toNonIndexed() : a, B = b.index ? b.toNonIndexed() : b;
    for (const k of ['position', 'normal', 'color']) {
      const p = A.attributes[k], q = B.attributes[k], r = new Float32Array((p.count + q.count) * 3);
      for (const [o, d] of [[p, 0], [q, p.count]]) for (let i = 0; i < o.count; i++) {
        r[(d + i) * 3] = o.getX(i);
        r[(d + i) * 3 + 1] = o.getY(i);
        r[(d + i) * 3 + 2] = o.getZ(i);
      }
      g.setAttribute(k, new T.BufferAttribute(r, 3));
    }
    return g;
  }
  return { haz, FICHAS, CUFI, rueda };
})();
