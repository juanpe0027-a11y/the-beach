'use strict';
// =====================================================================================
//  EL TRAZADO DEL CIRCUITO DE BUGGYS (39.669390, -0.206728, en el claro de la desembocadura): por dónde va y qué relieve tiene.
//  Se carga antes que escenario.js porque groundH le suma TRAZO.alto: así saltan por él todos los vehículos y se anda por encima.
//  Lo que se ve está en pista.js; los buggys, en buggys.js.
//  s = metros desde la salida, en el sentido de la carrera · d = metros al centro de la pista (+, a la derecha)
// =====================================================================================
const TRAZO = (() => {
  const W = 4.6, TALUD = 2.6, FIN = W + TALUD, BASE = 0.26;   // media anchura, lo que tarda en bajar al campo y grosor de la tierra
  // las curvas, en metros del juego
  const PTS = [[-62, 208], [-20, 209], [18, 208], [46, 202], [58, 187], [50, 172], [28, 167], [0, 169], [-24, 170], [-44, 163], [-49, 149], [-38, 138],
    [-14, 138], [14, 142], [40, 140], [51, 127], [40, 114], [14, 112], [-18, 113], [-52, 113], [-84, 111], [-112, 114], [-126, 129], [-118, 146],
    [-98, 151], [-80, 158], [-78, 173], [-94, 181], [-114, 184], [-121, 197], [-106, 208]];
  const N = PTS.length, SX = [], SZ = [], SH = [], SK = [], PASO = 0.5;
  {   // una curva suave por todos los puntos, partida cada medio metro
    const L = [], f = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    for (let i = 0; i < N; i++) {
      const [a, b, c, d] = [-1, 0, 1, 2].map(k => PTS[(i + k + N) % N]);
      for (let j = 0; j < 60; j++) L.push([f(a[0], b[0], c[0], d[0], j / 60), f(a[1], b[1], c[1], d[1], j / 60)]);
    }
    L.push(L[0]);
    let q = 0;
    for (let i = 0; i < L.length - 1; i++) {
      const l = Math.hypot(L[i + 1][0] - L[i][0], L[i + 1][1] - L[i][1]);
      for (; q < l; q += PASO) {
        SX.push(L[i][0] + ((L[i + 1][0] - L[i][0]) * q) / l);
        SZ.push(L[i][1] + ((L[i + 1][1] - L[i][1]) * q) / l);
      }
      q -= l;
    }
  }
  const M = SX.length, LARGO = M * PASO, mod = i => ((i % M) + M) % M;
  for (let i = 0; i < M; i++) SH.push(Math.atan2(SZ[mod(i + 1)] - SZ[mod(i - 1)], SX[mod(i + 1)] - SX[mod(i - 1)]));
  const gira = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
  {   // lo cerrada que es la curva, suavizado para que el peralte entre poco a poco
    const k = SH.map((h, i) => gira(SH[mod(i - 6)], SH[mod(i + 6)]) / (12 * PASO));
    for (let i = 0; i < M; i++) {
      let a = 0;
      for (let j = -14; j <= 14; j++) a += k[mod(i + j)];
      SK.push(a / 29);
    }
  }
  const sDe = (x, z) => {
    let b = 1e9, n = 0;
    for (let i = 0; i < M; i++) {
      const q = (SX[i] - x) ** 2 + (SZ[i] - z) ** 2;
      if (q < b) {
        b = q;
        n = i;
      }
    }
    return n * PASO;
  };

  // ---- los saltos y el barro. Cada salto: dónde acaba su rampa, subida, alto, llano y bajada
  const sube = (u, p = 1.45) => Math.pow(Math.max(0, Math.min(1, u)), p), baja = u => 1 - (u = Math.max(0, Math.min(1, u))) * u * (3 - 2 * u);
  const SALTOS = [
    { s: sDe(-6, 209), r: 9, h: 1.5, l: 7, b: 10, n: 'mesa' },
    { s: sDe(-22, 138), r: 7, h: 1.25, l: 0, b: 1.6, n: 'doble' },   // el doble: se sale de una y se cae en la otra
    { s: sDe(-9.5, 138), r: 3.5, h: 1.05, l: 0.6, b: 9, n: 'caida', p: 1 },
    { s: sDe(-10, 113), r: 12, h: 2.2, l: 9, b: 13, n: 'grande' },
    { s: sDe(-105, 183), r: 6, h: 0.95, l: 3, b: 6, n: 'chico' },
  ];
  const DUBI = { a: sDe(20, 167), n: 6, l: 6.2, h: 0.42 };   // la fila de badenes
  const BARRO = [{ a: sDe(6, 141), l: 24 }, { a: sDe(-62, 113), l: 27 }].map(b => ({ ...b, b: b.a + b.l }));
  const cierre = s => {   // cuánto barro hay (0 a 1): entra y sale en tres metros
    let k = 0;
    for (const b of BARRO) k = Math.max(k, Math.min(1, (s - b.a) / 3, (b.b - s) / 3));
    return Math.max(0, k);
  };
  function perfil(s) {
    let h = BASE - 0.2 * cierre(s);
    for (const j of SALTOS) {
      const u = s - j.s;
      if (u > -j.r && u <= 0) h = Math.max(h, BASE + j.h * sube((u + j.r) / j.r, j.p));
      else if (u > 0 && u < j.l + j.b) h = Math.max(h, BASE + j.h * (u < j.l ? 1 : baja((u - j.l) / j.b)));
    }
    const u = s - DUBI.a;
    if (u > 0 && u < DUBI.n * DUBI.l) h += DUBI.h * (0.5 - 0.5 * Math.cos((u / DUBI.l) * Math.PI * 2));
    return h;
  }
  const PER = Array.from({ length: M }, (_, i) => perfil(i * PASO));
  // un punto de la pista: altura sobre el campo. El peralte sube por fuera de la curva y en los bordes queda un caballón de tierra
  function corte(i, d) {
    const k = SK[i], a = Math.abs(d), per = Math.min(1.25, Math.max(0, Math.abs(k) - 0.02) * 21), u = Math.max(0, (-Math.sign(k) * d + W * 0.5) / (W * 1.5)),
      b = cierre(i * PASO), surco = b * 0.05 * (Math.exp(-(((a - 0.75) / 0.3) ** 2)) * -1 + 0.4 * Math.exp(-((a / 0.4) ** 2))), hq = PER[i] + per * u * u + surco;
    if (a <= W) return hq + 0.24 * Math.max(0, (a - W + 1) / 1) ** 2;
    const t = Math.min(1, (a - W) / TALUD);
    return (hq + 0.24) * (1 - t * t * (3 - 2 * t)) - 0.02 * t;
  }

  // ---- la rejilla de medio metro: a qué punto de la pista toca cada sitio y qué altura tiene
  const X0 = Math.floor(Math.min(...SX) - FIN - 2), Z0 = Math.floor(Math.min(...SZ) - FIN - 2), P = 0.5;
  const GX = Math.ceil((Math.max(...SX) + FIN + 2 - X0) / P) + 1, GZ = Math.ceil((Math.max(...SZ) + FIN + 2 - Z0) / P) + 1;
  const ALT = new Float32Array(GX * GZ), IDX = new Int16Array(GX * GZ).fill(-1), DD = new Float32Array(GX * GZ).fill(99);
  const RC = Math.ceil((FIN + 0.5) / P);
  for (let i = 0; i < M; i++) {
    const cx = Math.round((SX[i] - X0) / P), cz = Math.round((SZ[i] - Z0) / P), c = Math.cos(SH[i]), n = Math.sin(SH[i]);
    for (let b = -RC; b <= RC; b++) for (let a = -RC; a <= RC; a++) {
      const k = (cz + b) * GX + cx + a, x = X0 + (cx + a) * P - SX[i], z = Z0 + (cz + b) * P - SZ[i], q = Math.hypot(x, z);
      if (q >= Math.abs(DD[k]) || q > FIN) continue;
      DD[k] = (z * c - x * n < 0 ? -1 : 1) * q;
      IDX[k] = i;
    }
  }
  for (let k = 0; k < ALT.length; k++) if (IDX[k] >= 0) ALT[k] = Math.max(0, corte(IDX[k], DD[k]));
  function alto(x, z) {
    const u = (x - X0) / P, v = (z - Z0) / P;
    if (!(u >= 0 && v >= 0 && u < GX - 1 && v < GZ - 1)) return 0;
    const i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * GX + i;
    return (ALT[k] * (1 - f) + ALT[k + 1] * f) * (1 - g) + (ALT[k + GX] * (1 - f) + ALT[k + GX + 1] * f) * g;
  }
  // en qué punto de la pista está: [s, d], o null si está fuera
  function donde(x, z) {
    const i = Math.round((x - X0) / P), j = Math.round((z - Z0) / P);
    if (i < 0 || j < 0 || i >= GX || j >= GZ) return null;
    const k = j * GX + i;
    return IDX[k] < 0 ? null : [IDX[k] * PASO, DD[k]];
  }
  const en = (x, z, m = 0) => {
    const q = donde(x, z);
    if (q && Math.abs(q[1]) < W + m) return true;
    if (m <= TALUD) return false;
    for (let i = 0; i < M; i += 6) if ((SX[i] - x) ** 2 + (SZ[i] - z) ** 2 < (W + m) ** 2) return true;
    return false;
  };
  // lo que tiene que estar despejado de matas: la pista y su aparcamiento
  const libre = (x, z, m) => x > -150 && x < 80 && z > 90 && z < 235 && (en(x, z, m) || x > -101 - m && x < -33 + m && z > 214 && z < 227 + m);
  const caja = (x, z, m = 0) => x > X0 - m && z > Z0 - m && x < X0 + GX * P + m && z < Z0 + GZ * P + m;
  const barro = (x, z) => {
    if (!caja(x, z)) return 0;
    const q = donde(x, z);
    return q && Math.abs(q[1]) < W ? cierre(q[0]) : 0;
  };
  const punto = (s, d = 0) => {   // el sitio del mundo que está a s metros de la salida, y el rumbo
    const i = mod(Math.round(s / PASO)), h = SH[i];
    return [SX[i] - Math.sin(h) * d, SZ[i] + Math.cos(h) * d, h];
  };
  return { W, FIN, LARGO, M, PASO, SX, SZ, SH, SK, SALTOS, DUBI, BARRO, alto, donde, en, libre, caja, barro, punto, cierre };
})();
