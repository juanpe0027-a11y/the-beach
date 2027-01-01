'use strict';
// =====================================================================================
//  LA MONTAÑA DE LAS BICIS: el relieve y la senda. Está tierra adentro, lejos del pueblo, y es un secreto: no sale en el mapa ni se anuncia.
//  No cuesta nada al cargar el juego: las alturas se calculan la primera vez que alguien va (haz). El dibujo, en monte-dibujo.js.
//  Dentro se mide en [u, v]: metros desde el centro, hacia el sur y hacia tierra. La senda baja de v = 203 (arriba) hacia el mar.
//  La senda va por TRAMOS: tierra, lajas de rodeno clavadas, escalones de roca, piedra suelta y raíces. s = metros desde la salida.
// =====================================================================================
const MONTE = (() => {
  const X = -1000, Z = 2520, U = 192, V = 240, PA = 0.5, NX = 2 * U / PA + 1, NZ = 2 * V / PA + 1, FUERA = 720;
  // ---- un azar que siempre sale igual: la montaña es la misma para todos
  const azar = semilla => {
    let a = semilla | 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  const TAB = (() => {
    const r = azar(41), q = new Float32Array(65536);
    for (let i = 0; i < 65536; i++) q[i] = r() * 2 - 1;
    return q;
  })();
  function ruido(x, y) {   // de -1 a 1, suave
    const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), k = (p, q) => TAB[((q & 255) << 8) | (p & 255)];
    return (k(i, j) * (1 - a) + k(i + 1, j) * a) * (1 - b) + (k(i, j + 1) * (1 - a) + k(i + 1, j + 1) * a) * b;
  }
  // =====================================================================================
  //  LA SENDA, medida de un vídeo de la de verdad: las curvas, de lo que gira la cámara, y el rumbo general, de un mapa; la altura y la velocidad, de las que lleva escritas
  // =====================================================================================
  // [u, v, altura], cada 3,5 m
  const P = [[-90.6, 177.1, 156.99], [-87.6, 178.9, 156.93], [-84.6, 180.7, 156.77], [-81.8, 182.7, 156.53], [-78.9, 184.7, 156.22], [-75.7, 186.0, 155.86], [-72.2, 185.5, 155.47], [-68.9, 184.3, 155.07],
    [-65.9, 182.6, 154.67], [-63.1, 180.5, 154.3], [-60.3, 178.4, 153.95], [-57.9, 175.9, 153.62], [-55.9, 173.0, 153.33], [-54.4, 169.8, 153.06], [-53.2, 166.5, 152.82], [-52.7, 163.1, 152.61],
    [-53.0, 159.6, 152.42], [-53.7, 156.2, 152.27], [-54.4, 152.7, 152.14], [-54.8, 149.3, 152.03], [-54.5, 145.8, 151.9], [-52.8, 142.7, 151.74], [-50.5, 140.1, 151.52], [-47.8, 137.9, 151.22],
    [-44.9, 135.9, 150.83], [-41.8, 134.4, 150.34], [-38.5, 133.2, 149.78], [-35.1, 132.2, 149.17], [-31.9, 130.7, 148.55], [-29.6, 128.2, 147.94], [-28.4, 124.9, 147.38], [-27.5, 121.5, 146.86],
    [-26.6, 118.1, 146.39], [-25.6, 114.8, 145.94], [-24.6, 111.4, 145.48], [-23.4, 108.2, 144.98], [-22.1, 104.9, 144.41], [-20.6, 101.7, 143.75], [-19.0, 98.6, 143.01], [-17.2, 95.6, 142.19],
    [-15.7, 92.5, 141.32], [-14.1, 89.4, 140.43], [-11.7, 86.8, 139.51], [-9.1, 84.4, 138.58], [-6.6, 82.0, 137.61], [-4.2, 79.5, 136.59], [-2.5, 76.5, 135.5], [-1.6, 73.1, 134.37],
    [-1.5, 69.6, 133.24], [-1.8, 66.1, 132.18], [-2.2, 62.6, 131.24], [-2.1, 59.1, 130.42], [-3.1, 55.8, 129.72], [-5.1, 52.9, 129.07], [-6.8, 49.9, 128.41], [-7.4, 46.4, 127.67],
    [-6.6, 43.1, 126.83], [-4.2, 40.6, 125.86], [-1.0, 39.3, 124.78], [2.5, 39.0, 123.6], [5.8, 37.8, 122.36], [8.3, 35.4, 121.07], [11.3, 33.6, 119.76], [14.4, 32.1, 118.47],
    [16.3, 29.3, 117.2], [16.0, 25.8, 115.96], [14.6, 22.6, 114.72], [13.2, 19.4, 113.5], [12.0, 16.1, 112.28], [11.0, 12.8, 111.11], [11.0, 9.3, 110.02], [11.1, 5.8, 109.04],
    [11.4, 2.4, 108.21], [13.1, -0.7, 107.52], [14.6, -3.8, 106.92], [17.2, -6.1, 106.38], [19.8, -8.4, 105.85], [22.2, -11.0, 105.29], [24.6, -13.6, 104.69], [27.0, -16.1, 104.05],
    [29.1, -18.9, 103.38], [30.0, -22.3, 102.71], [29.8, -25.8, 102.03], [29.9, -29.2, 101.33], [30.5, -32.7, 100.58], [31.1, -36.1, 99.71], [31.6, -39.6, 98.66], [32.0, -43.1, 97.39],
    [32.4, -46.6, 95.88], [33.2, -50.0, 94.21], [34.9, -52.9, 92.47], [37.1, -55.7, 90.78], [38.5, -58.9, 89.24], [39.1, -62.3, 87.89], [39.0, -65.8, 86.71], [39.3, -69.3, 85.65],
    [40.4, -72.6, 84.61], [41.8, -75.8, 83.5], [43.5, -78.9, 82.25], [44.9, -82.1, 80.84], [46.3, -85.3, 79.29], [47.9, -88.4, 77.68], [49.3, -91.6, 76.1], [50.4, -94.9, 74.63],
    [51.6, -98.2, 73.34], [52.5, -101.6, 72.26], [52.5, -105.1, 71.42], [52.3, -108.6, 70.78], [52.9, -112.0, 70.3], [53.6, -115.4, 69.96], [54.7, -118.7, 69.69], [56.5, -121.8, 69.45],
    [58.3, -124.7, 69.23], [59.4, -128.1, 69.0], [59.5, -131.5, 68.73], [59.5, -135.0, 68.4], [60.5, -138.4, 67.98], [63.0, -140.8, 67.44], [66.2, -142.1, 66.76], [69.5, -143.3, 65.94],
    [72.6, -144.9, 65.0], [75.0, -147.4, 63.97], [76.5, -150.6, 62.89], [77.6, -153.9, 61.78], [79.2, -157.0, 60.68], [81.0, -160.0, 59.58], [83.6, -162.3, 58.49], [86.2, -164.6, 57.41],
    [87.6, -167.8, 56.34], [87.7, -171.3, 55.29], [87.2, -174.8, 54.31], [87.2, -178.3, 53.46], [88.3, -181.5, 52.82], [90.0, -184.6, 52.46]];
  // [segundo del vídeo, metros de senda]: todo lo que hay en la senda se coloca por el segundo en el que se ve
  const SEG = [[22.81, 0.0], [24, 8.6], [27, 23.6], [30, 33.3], [33, 45.3], [36, 60.9], [39, 77.8], [42, 91.7], [45, 103.9], [48, 115.3], [51, 125.8], [54, 134.1],
    [57, 141.9], [60, 151.5], [63, 159.4], [66, 164.0], [69, 168.3], [72, 172.8], [75, 179.7], [78, 187.2], [81, 195.2], [84, 202.5], [87, 208.8], [90, 214.6],
    [93, 220.5], [96, 230.8], [99, 239.0], [102, 242.6], [105, 246.0], [108, 249.4], [111, 252.8], [114, 256.2], [117, 260.2], [120, 266.2], [123, 273.4], [126, 281.4],
    [129, 291.5], [132, 301.1], [135, 309.0], [138, 314.5], [141, 318.5], [144, 325.8], [147, 335.6], [150, 344.5], [153, 349.9], [156, 352.9], [159, 355.8], [162, 359.9],
    [165, 363.5], [168, 366.5], [171, 370.8], [174, 380.7], [177, 396.1], [180, 412.1], [183, 426.1], [186, 435.7], [189, 447.0], [194, 467.0]];
  const sigue = (L, x, k = 1) => {   // el valor k de una lista [x, …] entre dos de sus filas
    let i = 1;
    while (i < L.length - 1 && L[i][0] < x) i++;
    const a = L[i - 1], b = L[i];
    return lerp(a[k], b[k], clamp((x - a[0]) / (b[0] - a[0]), 0, 1));
  };
  const SEGI = SEG.map(q => [q[1], q[0]]), en = t => sigue(SEG, t), seg = s => sigue(SEGI, s);
  // [segundo, lo que sube la ladera por la izquierda, por la derecha]: 0,5 = medio metro por cada metro
  const LADERA = [[18, -0.3, 0.25], [26, 0, -0.1], [31, 0.15, -0.15], [36, 0.55, -0.5], [42, 0.4, -0.35], [45, 0.15, 0.1], [51, 0.1, -0.1], [57, 0.35, -0.1], [60, 0.4, 0.15], [66, 0.35, 0.2], [72, 0.1, 0.05],
    [78, 0.5, -0.3], [84, -0.15, 0.2], [90, 0.6, -0.5], [93, -0.5, 0.35], [97, 0.1, -0.2], [99, -0.45, 0.3], [102, 0.5, -0.45], [108, 0.45, -0.45], [111, 0.35, -0.35], [114, -0.3, 0.3], [117, 0.55, -0.45],
    [126, 0.4, -0.3], [135, 0.35, -0.4], [141, 0.2, -0.35], [147, 0.4, -0.45], [156, 0.35, -0.45], [165, 0.75, -0.5], [168, 0.4, -0.45], [177, 0.2, -0.35], [183, 0.55, -0.2], [186, 0.1, -0.35], [192, 0.1, -0.2],
    [198, 0.05, 0.2], [204, -0.1, 0.25], [213, -0.3, 0.3], [222, -0.35, 0.65], [240, -0.3, 0.65], [250, -0.3, 0.4], [254, -0.35, 0.3], [258, 0.7, -0.2], [267, 0.05, 0.05]];
  // =====================================================================================
  //  EL MONTE: sale de la propia senda. Cada punto toma la altura de los trozos de senda que tiene cerca, con su ladera a cada lado
  // =====================================================================================
  const CUA = 4, CX = 2 * U / CUA + 1, CZ = 2 * V / CUA + 1;
  let COA = null, COK = null;   // altura y cuánto manda la senda, en una malla de 4 m
  function malla() {
    COA = new Float32Array(CX * CZ);
    COK = new Float32Array(CX * CZ);
    const Q = [];
    for (let i = 1; i < P.length - 1; i++) {
      const dx = P[i + 1][0] - P[i - 1][0], dz = P[i + 1][1] - P[i - 1][1], l = Math.hypot(dx, dz), t = seg(i * 3.5);
      Q.push([...P[i], dx / l, dz / l, sigue(LADERA, t), sigue(LADERA, t, 2)]);
    }
    for (let j = 0; j < CZ; j++) for (let i = 0; i < CX; i++) {
      const u = i * CUA - U, v = j * CUA - V;
      let a = 0, b = 0, m = 1e9;
      for (const [p, q, y, c, s, iz, de] of Q) {
        const x = u - p, z = v - q, r2 = x * x + z * z, d = z * c - x * s, w = 1 / (r2 + 5) ** 2;   // d: a la derecha, positivo
        a += w * (y + (d > 0 ? de : iz) * 15 * Math.tanh(Math.abs(d) / 15));
        b += w;
        m = Math.min(m, r2);
      }
      COA[j * CX + i] = a / b;
      COK[j * CX + i] = (1 - smooth(45, 120, Math.sqrt(m))) * smooth(2, 30, Math.min(U - Math.abs(u), V - Math.abs(v)));
    }
  }
  const BS = f => [(1 - f) ** 3 / 6, (3 * f ** 3 - 6 * f * f + 4) / 6, (-3 * f ** 3 + 3 * f * f + 3 * f + 1) / 6, f ** 3 / 6];
  const suave = (A, u, v) => {   // sin aristas entre casilla y casilla
    const p = (u + U) / CUA, q = (v + V) / CUA, i = Math.floor(p), j = Math.floor(q), a = BS(p - i), b = BS(q - j);
    let t = 0;
    for (let n = 0; n < 4; n++) for (let m = 0; m < 4; m++) t += a[m] * b[n] * A[clamp(j + n - 1, 0, CZ - 1) * CX + clamp(i + m - 1, 0, CX - 1)];
    return t;
  };
  function monte(u, v) {
    const cresta = -8 + 34 * Math.sin(v * 0.0125 + 0.6), d = (u - cresta) / 105, e = 1 - smooth(330, 690, Math.hypot(u, v));   // por fuera baja hasta el llano
    let h = 30 + 148 * smooth(-330, 330, v) - 30 * (1 - Math.exp(-d * d)) + 46 * smooth(150, 420, Math.abs(u - cresta)) * (0.6 + 0.4 * ruido(u / 160, v / 160));
    h += 7 * ruido(u / 62 + 7, v / 62);
    if (Math.abs(u) < U && Math.abs(v) < V) {
      COA || malla();
      h = lerp(h, suave(COA, u, v), suave(COK, u, v));
    }
    h += 1.3 * ruido(u / 23, v / 23 + 5) + 0.6 * ruido(u / 7.5, v / 7.5) + 0.16 * ruido(u / 2.1, v / 2.1);
    return h * e + 1.2 * e;
  }
  const EJE = new T.CatmullRomCurve3(P.map(p => V3(p[0], 0, p[1])), false, 'centripetal', 0.5), LARGO = EJE.getLength(), DS = 0.25, N = Math.floor(LARGO / DS);
  // qué se pisa, del segundo tal al segundo cual del vídeo
  const TRAMOS = [[18, 'pista'], [26, 'tierra'], [28.5, 'lajas'], [35, 'tierra'], [43, 'escalones'], [50, 'tierra'], [52.5, 'escalones'], [56, 'suelta'], [59.5, 'escalones'], [67.5, 'suelta'], [77, 'raices'],
    [81, 'suelta'], [88, 'tierra'], [106, 'suelta'], [115, 'raices'], [122, 'tierra'], [128, 'suelta'], [131, 'tierra'], [134, 'escalones'], [136.5, 'tierra'], [146, 'lajas'], [148.5, 'tierra'], [166, 'lajas'],
    [169.5, 'fina'], [197, 'gravilla']].map((q, i, L) => [0, q[1], i ? en(q[0]) : 0, i < L.length - 1 ? en(L[i + 1][0]) : 1e4]);
  // [segundo, media anchura de lo pisado]
  const ANCHO = [[18, 2], [25, 1.8], [26.5, 0.75], [29, 0.5], [35, 0.5], [39, 0.8], [43, 0.9], [48, 1.3], [51, 0.8], [54, 1], [57, 0.9], [60, 1.2], [66, 0.9], [70, 1], [73, 1.1], [76, 0.75], [81, 0.8], [84, 1.2], [90, 1.2],
    [93, 1.3], [97, 1], [102, 0.9], [108, 1.3], [114, 1], [117, 0.7], [123, 1], [129, 1.3], [135, 1.4], [138, 1.3], [141, 1.2], [144, 1.4], [147, 0.6], [150, 0.8], [156, 1], [159, 0.5], [165, 0.7], [168, 0.7], [171, 0.42],
    [180, 0.5], [183, 0.5], [186, 0.45], [189, 0.8], [192, 1], [195, 0.7], [198, 1.2], [204, 1], [207, 0.8], [213, 1.1], [219, 1], [222, 1.3], [231, 1.2], [240, 1.2], [250, 1.1], [258, 1.5], [267, 1.5]];
  const tramo = s => TRAMOS.find(t => s < t[3]) || TRAMOS[TRAMOS.length - 1];
  const PU = new Float32Array(N + 1), PV = new Float32Array(N + 1), PY = new Float32Array(N + 1), PW = new Float32Array(N + 1), PC = new Float32Array(N + 1);
  const ESCALON = [];   // [s, lo que baja]
  // los BANCALES: antiguas terrazas que la senda baja de un salto. [s del borde, lo que cae]. Se llega en llano, para coger impulso, el borde levanta un poco y la caída, de unos 40°:
  // se puede saltar o bajar rodando. La terraza sigue a los dos lados de la senda, sujeta por un muro de piedra seca medio caído
  // los del vídeo: el primero, a 342 m, se esquiva por la izquierda; el segundo, a 336 m, por la derecha. Los demás son los cantos donde la senda se descuelga
  const BANCAL = [[71, 0.42, -1], [83.5, 0.45, 1], [93.5, 0.5, 1], [129.5, 0.4, -1], [143.5, 0.5, 1]].map(q => [en(q[0]), q[1], q[2]]), bancal = s => {   // lo que sube el suelo a s metros de la salida
    let h = 0;
    for (const [b, a] of BANCAL) {
      const x = s - b;
      if (x > -11 && x < 3) h += a * (x < 0 ? smooth(-11, -1, x) : 1 - smooth(-0.15, 0.95 + a * 0.75, x)) + 0.19 * Math.min(1, a) * Math.exp(-((x + 0.7) ** 2) / 0.7);
    }
    return h;
  };
  // cada bancal tiene su ATAJO: un paso hundido al lado, sin salto, una vez por la izquierda y otra por la derecha. Metros del centro de ese paso (99 = aquí no hay)
  const atajoSD = (s, d) => {
    for (const [b, , k] of BANCAL) {
      const x = s - b;
      if (x > -13 && x < 8.5) return Math.abs(d - k * 2.65 * smooth(-13, -6.5, x) * (1 - smooth(2.5, 8.5, x)));
    }
    return 99;
  };
  let H = null, D = null, S = null;   // alturas, distancia a la senda (con signo: + a la derecha) y por dónde de ella
  const punto = s => {   // [u, v, rumbo, altura] a s metros de la salida
    const k = clamp(s / DS, 0, N - 0.001), i = k | 0, f = k - i;
    return [lerp(PU[i], PU[i + 1], f), lerp(PV[i], PV[i + 1], f), Math.atan2(PV[i + 1] - PV[i], PU[i + 1] - PU[i]), lerp(PY[i], PY[i + 1], f)];
  };
  function traza() {
    const q = V3(), r = azar(77), ba = new Float32Array(N + 1);
    for (let i = 0; i <= N; i++) {
      EJE.getPointAt(i / N, q);
      PU[i] = q.x;
      PV[i] = q.z;
      const k = i / N * (P.length - 1), j = Math.min(k | 0, P.length - 2);
      ba[i] = lerp(P[j][2], P[j + 1][2], k - j);
    }
    for (let i = 0; i <= N; i++) {   // la altura de la senda, alisada
      let t = 0, n = 0;
      for (let k = -40; k <= 40; k += 4) {
        t += ba[clamp(i + k, 0, N)];
        n++;
      }
      PY[i] = t / n;
    }
    for (let i = 0; i <= N; i++) {   // lo que tuerce, para peraltar
      const a = Math.max(0, i - 10), b = Math.min(N, i + 10), m = (a + b) >> 1, h1 = Math.atan2(PV[m] - PV[a], PU[m] - PU[a]), h2 = Math.atan2(PV[b] - PV[m], PU[b] - PU[m]);
      PC[i] = angDiff(h1, h2) / ((b - a) / 2 * DS);
    }
    for (const t of TRAMOS) {   // los escalones: el trozo de antes se allana y la roca cae de golpe
      if (t[1] !== 'escalones' && t[1] !== 'lajas') continue;
      const gordo = t[1] === 'escalones';
      let s = t[2] + 3;
      while (s < Math.min(t[3], LARGO - 4) - 2) {
        const g = gordo ? 2.6 + 2.6 * r() : 4 + 4 * r();
        if (!BANCAL.some(b => s > b[0] - 6 && s < b[0] + 6)) ESCALON.push([s, gordo ? 0.24 + 0.24 * r() : 0.12 + 0.12 * r(), g]);
        s += g;
      }
    }
    for (const [s, a, g] of ESCALON) for (let i = Math.max(0, Math.ceil((s - g) / DS)); i <= Math.min(N, (s + 0.5) / DS); i++) {
      const x = i * DS - s;
      PY[i] += a * 0.75 * (x < 0 ? smooth(-g, 0, x) : 1 - smooth(0, 0.3, x));
    }
    for (let i = 0; i <= N; i++) PY[i] += bancal(i * DS);
    for (let i = 0; i <= N; i++) {
      PW[i] = sigue(ANCHO, seg(i * DS)) * (1 + 0.16 * ruido(i * DS / 5, 3)) * (1 + 1.4 * Math.min(0.25, Math.abs(PC[i])));
      for (const [b] of BANCAL) PW[i] = Math.max(PW[i], 1.5 * smooth(-4, -1, i * DS - b) * (1 - smooth(3, 6, i * DS - b)));   // ahí se abre
    }
  }
  function haz() {   // calcula la montaña; solo la primera vez
    if (H) return;
    traza();
    D = new Float32Array(NX * NZ).fill(99);
    S = new Float32Array(NX * NZ);
    const R = 13;
    for (let i = 0; i < N; i++) {
      const a = PU[i], b = PV[i], i0 = Math.max(0, Math.ceil((a - R + U) / PA)), i1 = Math.min(NX - 1, (a + R + U) / PA), j0 = Math.max(0, Math.ceil((b - R + V) / PA)), j1 = Math.min(NZ - 1, (b + R + V) / PA);
      const c = PU[i + 1] - a, d = PV[i + 1] - b, l = Math.hypot(c, d);
      for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++) {
        const x = k * PA - U - a, z = j * PA - V - b, m = Math.hypot(x, z), q = j * NX + k;
        if (m < Math.abs(D[q])) {
          D[q] = (z * c - x * d) / l < 0 ? -m : m;
          S[q] = i * DS + clamp((x * c + z * d) / l, 0, DS);
        }
      }
    }
    H = new Float32Array(NX * NZ);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const q = j * NX + i, u = i * PA - U, v = j * PA - V, d = D[q], a = Math.abs(d);
      let h = monte(u, v);
      if (a < R) {
        const s = S[q], k = clamp(Math.round(s / DS), 0, N), w = PW[k], t = tramo(s)[1], f = s / DS - Math.floor(s / DS), b = Math.min(N, Math.floor(s / DS));
        let y = lerp(PY[b], PY[Math.min(N, b + 1)], f);
        // de lado: hundida por el paso de las ruedas, con un surco que va de un lado a otro, el borde de fuera de las curvas levantado y grumos
        y += 0.13 * smooth(0.2, 1, a / w) - 0.07 * Math.exp(-(((d - 0.3 * Math.sin(s * 0.19)) / 0.2) ** 2)) - clamp(PC[k] * 1.9, -0.3, 0.3) * clamp(d, -w * 1.4, w * 1.4);
        y += (t === 'pista' || t === 'gravilla' ? 0.04 : t === 'fina' ? 0.025 : 0.06) * ruido(u / 0.9, v / 0.9 + 3);
        const at = atajoSD(s, d), T1 = bancal(s), L = 1 - smooth(0.55, 1.3, at), sale = Math.min(a - w, at - 0.65);   // sale: metros fuera de lo pisado
        h += T1 * (1 - smooth(6, 11, a)) * (1 - L);
        y -= T1 * L + 0.09 * (1 - smooth(0, 0.6, at)) * smooth(0.4, 1.6, a);
        for (const [e, g] of BANCAL) {   // el agua baja por el canto y lo deja acanalado
          const x = s - e;
          if (x > -1.5 && x < 3) y -= 0.1 * g * smooth(-1.5, 0, x) * (1 - smooth(1.4, 3, x)) * Math.max(0, ruido(d / 0.42 + e, x / 3));
        }
        const m = Math.max(0, sale - 0.1), z = clamp(h, y - m * 0.75, y + m * 0.85 + 0.3 * smooth(0, 0.5, m));   // los cortados, nunca a plomo
        h = lerp(y, lerp(z, h, smooth(8, R, a)), smooth(0, 2.2, sale));
      }
      H[q] = h;
    }
  }
  const lee = (A, u, v) => {
    const p = clamp((u + U) / PA, 0, NX - 1.001), q = clamp((v + V) / PA, 0, NZ - 1.001), i = p | 0, j = q | 0, f = p - i, g = q - j, k = j * NX + i;
    return (A[k] * (1 - f) + A[k + 1] * f) * (1 - g) + (A[k + NX] * (1 - f) + A[k + NX + 1] * f) * g;
  };
  const alto = (u, v) => (Math.abs(u) < U && Math.abs(v) < V ? lee(H, u, v) : monte(u, v));
  const lejos = (u, v) => (Math.abs(u) < U && Math.abs(v) < V ? D[Math.round((v + V) / PA) * NX + Math.round((u + U) / PA)] : 99);   // metros a la senda, con signo
  const donde = (u, v) => S[clamp(Math.round((v + V) / PA), 0, NZ - 1) * NX + clamp(Math.round((u + U) / PA), 0, NX - 1)];
  const atajo = (u, v) => {
    const d = lejos(u, v);
    return Math.abs(d) < 12 ? atajoSD(donde(u, v), d) : 99;
  };
  const dentro = (x, z) => !!H && Math.abs(x - X) < U - 6 && Math.abs(z - Z) < V - 6;   // por dónde se puede andar
  {
    const h0 = groundH, c0 = groundC, cerca = (x, z) => H && Math.abs(x - X) < FUERA && Math.abs(z - Z) < FUERA;
    groundH = (x, z) => (cerca(x, z) ? Math.max(h0(x, z), alto(x - X, z - Z)) : h0(x, z));
    groundC = (x, z) => (cerca(x, z) ? G_.SCRUB : c0(x, z));
  }
  return { X, Z, U, V, PA, NX, NZ, FUERA, LARGO, TRAMOS, en, seg, sigue, ESCALON, BANCAL, azar, ruido, monte, tramo, punto, haz, alto, lejos, donde, atajo, dentro, ancho: s => PW[clamp(Math.round(s / DS), 0, N)], get H() { return H; } };
})();
window.__MON = MONTE;
