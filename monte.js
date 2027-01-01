'use strict';
// =====================================================================================
//  LA MONTAÑA DE LAS BICIS: el relieve y la senda. Está tierra adentro, lejos del pueblo, y es un secreto: no sale en el mapa ni se anuncia.
//  No cuesta nada al cargar el juego: las alturas se calculan la primera vez que alguien va (haz). El dibujo, en monte-dibujo.js.
//  Dentro se mide en [u, v]: metros desde el centro, hacia el sur y hacia tierra. La senda baja de v = 208 (arriba) hacia el mar.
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
  //  EL MONTE: una loma que baja hacia el mar, con un barranco a cada lado
  // =====================================================================================
  function monte(u, v) {
    const cresta = -8 + 34 * Math.sin(v * 0.0125 + 0.6), d = (u - cresta) / 105;
    let h = 30 + 148 * smooth(-330, 330, v) - 30 * (1 - Math.exp(-d * d)) + 46 * smooth(150, 420, Math.abs(u - cresta)) * (0.6 + 0.4 * ruido(u / 160, v / 160));
    h += 9 * ruido(u / 62 + 7, v / 62) + 3.4 * ruido(u / 23, v / 23 + 5) + 0.9 * ruido(u / 7.5, v / 7.5) + 0.2 * ruido(u / 2.1, v / 2.1);
    const e = 1 - smooth(330, 690, Math.hypot(u, v));   // por fuera baja hasta el llano
    return h * e + 1.2 * e;
  }
  // =====================================================================================
  //  LA SENDA
  // =====================================================================================
  const P = [[-40, 208], [-45, 190], [-31, 173], [-6, 163], [22, 158], [39, 146], [34, 131], [12, 124], [-14, 119], [-38, 107], [-50, 89], [-37, 73], [-10, 70], [14, 63], [36, 47],
    [41, 27], [23, 14], [-4, 13], [-30, 5], [-47, -12], [-40, -31], [-16, -38], [8, -45], [32, -58], [44, -77], [30, -93], [4, -98], [-22, -107], [-43, -123], [-36, -142], [-10, -150],
    [13, -161], [22, -181], [8, -203]];
  const EJE = new T.CatmullRomCurve3(P.map(p => V3(p[0], 0, p[1])), false, 'centripetal', 0.5), LARGO = EJE.getLength(), DS = 0.25, N = Math.floor(LARGO / DS);
  // [metros, tipo]: qué hay en cada trozo
  const TRAMOS = [[34, 'pista'], [30, 'tierra'], [46, 'lajas'], [22, 'tierra'], [40, 'escalones'], [44, 'suelta'], [26, 'raices'], [40, 'lajas'], [24, 'tierra'], [38, 'suelta'], [44, 'escalones'],
    [24, 'raices'], [30, 'tierra'], [50, 'lajas'], [40, 'suelta'], [34, 'escalones'], [26, 'raices'], [44, 'lajas'], [30, 'tierra'], [40, 'suelta'], [36, 'escalones'], [999, 'tierra']];
  const ANCHO = { pista: 1.75, tierra: 0.62, lajas: 0.95, escalones: 0.9, suelta: 0.95, raices: 0.75 };
  let a0 = 0;
  for (const t of TRAMOS) t.push(a0, a0 += t[0]);
  const tramo = s => TRAMOS.find(t => s < t[3]) || TRAMOS[TRAMOS.length - 1];
  const PU = new Float32Array(N + 1), PV = new Float32Array(N + 1), PY = new Float32Array(N + 1), PW = new Float32Array(N + 1), PC = new Float32Array(N + 1);
  const ESCALON = [];   // [s, lo que baja]
  // los BANCALES: antiguas terrazas que la senda baja de un salto. [s del borde, lo que cae]. Se llega en llano, para coger impulso, el borde levanta un poco y la caída, de unos 40°:
  // se puede saltar o bajar rodando. La terraza sigue a los dos lados de la senda, sujeta por un muro de piedra seca medio caído
  const BANCAL = [], bancal = s => {   // lo que sube el suelo a s metros de la salida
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
      ba[i] = monte(q.x, q.z);
    }
    for (let i = 0; i <= N; i++) {   // la altura de la senda: la del monte, alisada, y siempre bajando
      let t = 0, n = 0;
      for (let k = -40; k <= 40; k += 4) {
        t += ba[clamp(i + k, 0, N)];
        n++;
      }
      PY[i] = t / n;
    }
    for (let i = 1; i <= N; i++) PY[i] = clamp(PY[i], PY[i - 1] - 0.46 * DS, PY[i - 1] + 0.05 * DS);
    for (let i = 0; i <= N; i++) {   // lo que tuerce, para peraltar
      const a = Math.max(0, i - 10), b = Math.min(N, i + 10), m = (a + b) >> 1, h1 = Math.atan2(PV[m] - PV[a], PU[m] - PU[a]), h2 = Math.atan2(PV[b] - PV[m], PU[b] - PU[m]);
      PC[i] = angDiff(h1, h2) / ((b - a) / 2 * DS);
    }
    for (let s = 50; s < LARGO - 26; s += 34 + 26 * r()) {   // cada bancal, en lo más recto que haya cerca
      let m = s, c = 9;
      for (let x = s - 9; x <= s + 9; x++) {
        let k = 0;
        for (let d = -6; d <= 7; d++) k = Math.max(k, Math.abs(PC[clamp(Math.round((x + d) / DS), 0, N)]));
        if (k < c) {
          c = k;
          m = x;
        }
      }
      if (c < 0.09 && (!BANCAL.length || m - BANCAL[BANCAL.length - 1][0] > 22)) {
        const n = BANCAL.length, cerca = n && m - BANCAL[n - 1][0] < 34 ? 0.75 : 1;   // los primeros, pequeños, y van creciendo; si vienen seguidos, más bajos
        BANCAL.push([m, (n < 5 ? 0.36 + 0.09 * n : 0.7 + 0.5 * r()) * cerca, n % 2 ? 1 : -1]);
      }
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
      let t = 0;
      for (let k = -12; k <= 12; k += 4) t += ANCHO[tramo((i + k) * DS)[1]];
      PW[i] = t / 7 * (1 + 0.16 * ruido(i * DS / 5, 3)) * (1 + 1.4 * Math.min(0.25, Math.abs(PC[i])));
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
        y += (t === 'pista' ? 0.05 : t === 'tierra' ? 0.035 : 0.075) * ruido(u / 0.9, v / 0.9 + 3);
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
  return { X, Z, U, V, PA, NX, NZ, FUERA, LARGO, TRAMOS, ESCALON, BANCAL, azar, ruido, monte, tramo, punto, haz, alto, lejos, donde, atajo, dentro, ancho: s => PW[clamp(Math.round(s / DS), 0, N)], get H() { return H; } };
})();
window.__MON = MONTE;
