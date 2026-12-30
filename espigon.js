'use strict';
// =====================================================================================
//  EL ESPIGÓN DEL PUERTO Y LA DÁRSENA PEQUEÑA: el suelo. Medido sobre la foto aérea.
//    El espigón largo sale de la explanada, tuerce dos veces y acaba en el dique de cajones. Por encima va una carretera (coches y motos);
//    del lado del mar, el murete de bloques, el camino de los pescadores y la escollera; del lado del puerto, más piedras.
//    La dársena pequeña tiene los muelles de hormigón a plomo.
//  Aquí están las alturas, el tipo de suelo y las piedras, una a una. El dibujo, en espigon-dibujo.js.
//
//  PISA(x, z): a qué altura quedan los pies del que va andando: el suelo o la piedra que tenga debajo.
//  Va antes de tierra.js, que dibuja el relieve ya retocado.
// =====================================================================================
const ESPIGON = (() => {
  const Y = 2.2, CAMINO = 2.75, MURO = 3.6;
  // un número al azar que siempre es el mismo para la misma piedra: así la escollera es igual para todos
  const az = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
  const recta = (a, b) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), c = (b[0] - a[0]) / L, s = (b[1] - a[1]) / L;
    return { a, b, L, c, s };
  };
  // una línea quebrada. en(d, v): el punto a d metros del principio y v metros a la izquierda (el lado del mar); de(x, z), al revés
  function linea(P) {
    const T_ = P.slice(1).map((b, i) => recta(P[i], b));
    let l = 0;
    for (const t of T_) {
      t.d0 = l;
      l += t.L;
    }
    const x0 = Math.min(...P.map(p => p[0])), x1 = Math.max(...P.map(p => p[0])), z0 = Math.min(...P.map(p => p[1])), z1 = Math.max(...P.map(p => p[1]));
    return {
      P, T_, L: l, caja: [x0, x1, z0, z1],
      en(d, v = 0) {
        const t = T_.find(q => d <= q.d0 + q.L) || T_[T_.length - 1], u = d - t.d0;
        return [t.a[0] + t.c * u + t.s * v, t.a[1] + t.s * u - t.c * v, Math.atan2(t.s, t.c)];
      },
      de(x, z) {
        let r = null, m = 1e9;
        for (const t of T_) {
          const dx = x - t.a[0], dz = z - t.a[1], u0 = dx * t.c + dz * t.s, u = Math.max(0, Math.min(t.L, u0)), v = dx * t.s - dz * t.c;
          const h = Math.hypot(u0 - u, v);
          if (h < m) {
            m = h;
            r = [t.d0 + u, v < 0 ? -h : h, u0 - u];
          }
        }
        return r;
      },
    };
  }

  // =====================================================================================
  //  LAS LÍNEAS
  // =====================================================================================
  // el eje de la carretera del espigón: el primer brazo, el recodo y el segundo, hasta el dique
  const EJE = linea([[2470, -104], [2500, -112], [2540, -130], [2600, -148], [2700, -180], [2800, -216], [2816, -224], [2826, -240], [2836, -280], [2882, -470], [2887, -492]]);
  const RECODO = EJE.T_[5].d0, B2 = EJE.T_[8].d0 - 8, INI = EJE.T_[1].d0;   // dónde tuerce, dónde empiezan los cubos y dónde el murete
  const PLAZA = [[2818, -212], [2838, -216], [2856, -222], [2861, -238], [2856, -252], [2842, -262], [2828, -262]];
  const DIQUE = linea([[2859, -497], [3400, -603], [4214, -756.5]]);   // de cajones, a plomo: 20 m de ancho
  const TE = [[3828, -684], [3866, -684], [3870, -662], [3854, -656], [3862, -620], [3839, -615]];
  // la escollera de la explanada, por fuera de la carretera
  const FUERA = linea([[1850, -258], [2250, -322], [2488, -128]]);
  // la dársena: el agua, sus muelles (el agua, a la derecha de cada tramo) y las piedras
  const AGUA = [[1862, 54], [1885, 33], [2021, 54], [2031, 88], [1927, 146], [1922, 152], [1900, 150], [1888, 122], [1877, 104], [1849, 79], [1846, 68], [1851, 59]];
  const QUAI = [[[1862, 54], [1885, 33]], [[1885, 33], [2021, 54]], [[2021, 54], [2031, 88]], [[2031, 88], [1927, 146]], [[1877, 104], [1849, 79]]].map(([a, b]) => recta(a, b));
  const MORRO = linea([[1921, 143], [1916, 151], [1920, 159], [1930, 161], [1950, 150.5], [2000, 122.5], [2040, 100], [2062, 87.5], [2088, 73]]);   // por fuera del dique pequeño
  const OESTE = linea([[1862, 55], [1853, 58], [1848, 66], [1849, 79]]), PUNTA = [1883, 112];

  const dentroDe = (P, x, z) => {
    let r = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const [a, b] = P[i], [c, d] = P[j];
      if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) r = !r;
    }
    return r;
  };
  // hasta dónde llega la escollera del lado del mar, a d metros del principio
  const ancho = d => d < RECODO ? lerp(19, 25, clamp((d - 60) / 280, 0, 1)) : d < B2 ? lerp(25, 23, (d - RECODO) / (B2 - RECODO)) : 23;
  const hueco = d => d > INI + 70 && d < INI + 215 && (d % 4) > 2.9 || d > INI + 215 && d < RECODO - 10 && (d % 23) > 21.6;   // los pasos del murete
  const conMuro = d => d > INI + 62 && d < RECODO - 4 || d > B2 + 6 && d < EJE.L - 6;
  const conCamino = d => d > INI + 60 && d < RECODO - 14;

  // =====================================================================================
  //  EL SUELO. Devuelve [altura, tipo], o nada si ahí no manda este archivo
  // =====================================================================================
  function brazo(x, z) {
    if (x < 2484 || x > 2912 || z > -84 || z < -520) return null;
    if (dentroDe(PLAZA, x, z)) return [Y, G_.QUAY];
    const q = EJE.de(x, z);
    if (!q || q[0] < 8 || Math.abs(q[2]) > 0.5 && q[0] < 10) return null;
    const [d, v] = q;
    if (v > -10 && v < 6.6) return [Y, G_.QUAY];
    if (v >= 6.6) {
      const w = ancho(d);
      if (conMuro(d) && v < 9.2) return hueco(d) ? [Y, G_.QUAY] : [MURO, G_.ROCK];
      if (conCamino(d) && v < 12.4) return [CAMINO, G_.QUAY];
      if (v < 9.2) return [Y, G_.QUAY];
      if (v < w) return [lerp(1.7, -1.9, (v - 9.2) / (w - 9.2)), G_.ROCK];
      return [-3, G_.SEA];
    }
    if (v > -16) return [lerp(1.6, -1.7, (-10 - v) / 6), G_.ROCK];
    return [-3, G_.SEA];
  }
  function dique(x, z) {
    if (x < 2840 || z > -470 || z < -775) return null;
    const q = DIQUE.de(x, z);
    if (Math.abs(q[1]) < 10 && Math.abs(q[2]) < 0.5) return q[1] > 7.4 ? [q[1] > 8.8 ? 5 : MURO, G_.ROCK] : [Y, G_.QUAY];
    return dentroDe(TE, x, z) ? [Y, G_.QUAY] : null;
  }
  const HOND = 10;   // lo que entra la losa de los muelles de la dársena
  function darsena(x, z) {
    if (x < 1836 || x > 2100 || z < 18 || z > 178) return null;
    if (dentroDe(AGUA, x, z)) return [-3, G_.SEA];
    for (const t of QUAI) {
      const dx = x - t.a[0], dz = z - t.a[1], u = dx * t.c + dz * t.s, v = dx * t.s - dz * t.c;
      if (u > -0.6 && u < t.L + 0.6 && v >= 0 && v < HOND) return [Y, G_.QUAY];
    }
    let q = MORRO.de(x, z);
    if (Math.abs(q[1]) < 6) return [lerp(1.7, -1.5, clamp((-q[1] + 6) / 12, 0, 1)), G_.ROCK];
    q = OESTE.de(x, z);
    if (Math.abs(q[1]) < 4) return [lerp(1.9, -0.9, clamp((q[1] + 4) / 8, 0, 1)), G_.ROCK];
    if (Math.hypot(x - PUNTA[0], z - PUNTA[1]) < 11) return [lerp(1.9, -1.3, clamp(Math.hypot(x - PUNTA[0], z - PUNTA[1]) / 11, 0, 1)), G_.ROCK];
    return null;
  }
  function suelo(x, z) {
    if (x < 1836) return null;
    if (z > 18) return x < 2100 && z < 178 ? darsena(x, z) : null;
    if (z > -84 || x < 2484) return null;
    return dique(x, z) || brazo(x, z);
  }
  const lejos = (x, z) => x > TERR.x1 - 12 && z < -90 && z > -775 && x < 4230;   // donde ya no llega el mapa detallado

  // =====================================================================================
  //  EL RELIEVE DE DEBAJO: los muelles caen a plomo, y la escollera de la explanada baja hacia el mar
  // =====================================================================================
  {
    const { H, NX, NZ, x0, z0 } = TERR, px = TERR.tex.image.data, pon = (k, h) => {
      const v = Math.round((h + 3) / 0.04);
      H[k] = v;
      px[k * 4] = px[k * 4 + 1] = px[k * 4 + 2] = v;
    };
    const cada = (X0, X1, Z0, Z1, f) => {
      for (let j = Math.max(0, Math.floor((Z0 - z0) / 4)); j < Math.min(NZ, (Z1 - z0) / 4 + 1); j++) for (let i = Math.floor((X0 - x0) / 4); i < Math.min(NX, (X1 - x0) / 4 + 1); i++) f(x0 + i * 4, z0 + j * 4, j * NX + i);
    };
    cada(1836, 2100, 18, 178, (x, z, k) => {
      if (dentroDe(AGUA, x, z)) return pon(k, -3);
      for (const t of QUAI) {
        const dx = x - t.a[0], dz = z - t.a[1], u = dx * t.c + dz * t.s, v = dx * t.s - dz * t.c;
        if (u > -3 && u < t.L + 3 && v >= 0 && v < 4.4) return pon(k, -3);
      }
      const q = suelo(x, z);
      if (q && q[1] === G_.ROCK) pon(k, Math.min(H[k] * 0.04 - 3, q[0] - 0.5));
    });
    cada(1846, 2500, -345, -110, (x, z, k) => {
      const [, v, o] = FUERA.de(x, z);
      if (Math.abs(o) < 1 && v > -13 && v < 15) pon(k, Math.min(H[k] * 0.04 - 3, lerp(2.1, -2.2, clamp((v + 11) / 23, 0, 1))));
    });
    cada(2484, 2562, -190, -86, (x, z, k) => {
      const q = brazo(x, z);
      if (q) pon(k, q[1] === G_.ROCK ? q[0] - 0.4 : q[0]);
    });
    TERR.tex.needsUpdate = true;
  }

  // =====================================================================================
  //  LAS PIEDRAS, una a una: {x, y, z, r: tamaño, tipo: 0 roca, 1 cubo de hormigón}
  // =====================================================================================
  const ROCAS = [], paso = IS_MOBILE ? 2.15 : 1.72;
  let nr = 0;
  // una banda de piedras a lo largo de una línea: de v0 a v1 metros del eje, y de la altura h0 a la h1
  function banda(l, d0, d1, v0, v1, h0, h1, tam = 1, salta = null) {
    const p = paso * tam;
    for (let d = d0; d < d1; d += p) {
      const w = typeof v1 === 'function' ? v1(d) : v1, n = Math.max(1, Math.round(Math.abs(w - v0) / p));
      for (let i = 0; i <= n; i++) {
        const k = i / n, q = nr++, D = d + (i % 2) * p / 2 + (az(q, 1) - 0.5) * p * 0.6, v = lerp(v0, w, k) + (az(q, 2) - 0.5) * p * 0.6, [x, z] = l.en(D, v);
        if (salta && salta(x, z, D, v)) continue;
        const r = p * (0.62 + 0.3 * az(q, 3)), y = lerp(h0, h1, k) - r * 0.42 + (az(q, 4) - 0.5) * 0.5;
        ROCAS.push({ x, y, z, tipo: 0, sx: r * (0.85 + 0.45 * az(q, 5)), sy: r * (0.72 + 0.3 * az(q, 6)), sz: r * (0.85 + 0.45 * az(q, 7)), ry: az(q, 8) * TAU, rx: (az(q, 9) - 0.5) * 0.5, rz: (az(q, 10) - 0.5) * 0.5, t: az(q, 11) });
      }
    }
  }
  const enSuelo = (x, z) => { const s = suelo(x, z); return !!s && s[1] === G_.QUAY; };
  // el lado del mar: rocas hasta el recodo y, en el segundo brazo, cubos de hormigón
  banda(EJE, 8, B2, 13.4, ancho, 2.5, -1, 1, (x, z, d) => d < INI + 60 ? false : enSuelo(x, z));
  banda(EJE, 8, INI + 62, 9.6, 13, 2.4, 2.4, 1, enSuelo);
  banda(EJE, RECODO - 14, B2, 10, 13, 2.4, 2.4, 1, enSuelo);
  banda(EJE, 8, EJE.L - 2, -10.6, -16, 1.9, -0.9, 0.86, enSuelo);
  {
    const p = 3.3;
    for (let d = B2 + 2; d < EJE.L - 3; d += p) for (let i = 0; i < 5; i++) {
      const q = nr++, [x, z, a] = EJE.en(d + (i % 2) * 1.6 + (az(q, 1) - 0.5) * 0.7, 10.6 + i * 2.95 + (az(q, 2) - 0.5) * 0.5), s = 1.32;
      ROCAS.push({ x, y: lerp(1.95, -0.85, i / 4) + (az(q, 4) - 0.5) * 0.5, z, tipo: 1, sx: s, sy: s, sz: s, ry: a + (az(q, 8) - 0.5) * 1.1, rx: (az(q, 9) - 0.5) * 0.7, rz: (az(q, 10) - 0.5) * 0.7, t: az(q, 11) });
    }
  }
  {   // alrededor de la plaza del recodo
    const o = linea([[2796, -198], [2820, -204], [2842, -210], [2861, -217], [2867, -238], [2861, -257], [2847, -268]]);
    banda(o, 0, o.L, -3, 4, -1, 1.9, 1.1, enSuelo);
  }
  banda(FUERA, 6, FUERA.L - 6, -10.5, 11.5, 2.5, -1.1);   // la de la explanada
  banda(MORRO, 0, MORRO.L, 5.4, -5.4, 2.2, -1, 0.92, enSuelo);   // las de la dársena
  banda(OESTE, 0, OESTE.L, -3.8, 3.4, 2, -0.7, 0.8, enSuelo);
  for (let k = 0; k < 74; k++) {
    const q = nr++, r = 12 * Math.sqrt((k + 0.5) / 74), a = k * 2.4, x = PUNTA[0] + Math.cos(a) * r, z = PUNTA[1] + Math.sin(a) * r, s = 0.95 + 0.4 * az(q, 3);
    if (enSuelo(x, z)) continue;
    ROCAS.push({ x, y: lerp(2, -1, r / 12) - 0.4, z, tipo: 0, sx: s * 1.1, sy: s * 0.8, sz: s, ry: az(q, 8) * TAU, rx: 0.2 * az(q, 9), rz: 0.2 * az(q, 10), t: az(q, 11) });
  }

  // ---- qué piedra hay en cada sitio: casillas de 2 m
  const CAS = new Map(), cl = (x, z) => Math.floor(x / 2) * 100003 + Math.floor(z / 2);
  function apunta(o) {   // o: cualquier piedra con x, y, z y sus tres medidas
    const r = Math.max(o.sx, o.sz) * (o.tipo ? 1.3 : 1);
    for (let i = Math.floor((o.x - r) / 2); i <= Math.floor((o.x + r) / 2); i++) for (let j = Math.floor((o.z - r) / 2); j <= Math.floor((o.z + r) / 2); j++) {
      const k = i * 100003 + j, L = CAS.get(k);
      if (L) L.push(o);
      else CAS.set(k, [o]);
    }
  }
  for (const o of ROCAS) apunta(o);
  function piedra(x, z) {   // lo alto de la piedra que hay ahí, o -9
    const L = CAS.get(cl(x, z));
    let h = -9;
    if (L) for (const o of L) {
      const c = Math.cos(o.ry), s = Math.sin(o.ry), dx = x - o.x, dz = z - o.z, a = (dx * c - dz * s) / o.sx, b = (dx * s + dz * c) / o.sz;
      if (o.tipo) {
        if (Math.abs(a) < 1 && Math.abs(b) < 1) h = Math.max(h, o.y + o.sy * 1.05 + (o.rz || 0) * a * o.sx - (o.rx || 0) * b * o.sz);
        continue;
      }
      const q = a * a + b * b;
      if (q < 1) h = Math.max(h, o.y + o.sy * 0.93 * Math.min(1, 1.25 * Math.sqrt(1 - q)));
    }
    return h;
  }

  // ---- el suelo del juego, con esto encima
  {
    const h0 = groundH, c0 = groundC;
    groundH = (x, z) => {
      if (x > 1836) {
        const s = suelo(x, z);
        if (s) return s[0];
        if (lejos(x, z)) return -3;
      }
      return h0(x, z);
    };
    groundC = (x, z) => {
      if (x > 1836) {
        const s = suelo(x, z);
        if (s) return s[1];
        if (lejos(x, z)) return G_.SEA;
      }
      return c0(x, z);
    };
  }
  // por dónde se va en coche o andando más allá de la valla del final del mapa
  const pasa = (x, z) => {
    if (x < 2484 || z > -84) return false;
    const s = suelo(x, z);
    return !!s && s[1] !== G_.SEA;
  };
  const nombre = (x, z) => {
    if (x > 2840 && z < -480) return 'DIQUE DEL PUERTO';
    if (pasa(x, z)) return 'ESPIGÓN DEL PUERTO';
    return x > 1840 && x < 2046 && z > 14 && z < 170 ? 'LAS CUCAÑAS' : null;
  };
  return { Y, CAMINO, MURO, EJE, DIQUE, TE, PLAZA, FUERA, AGUA, QUAI, MORRO, OESTE, PUNTA, RECODO, B2, INI, HOND, ROCAS, az, linea, dentroDe, ancho, hueco, conMuro, conCamino, suelo, apunta, piedra, pasa, nombre };
})();
window.__ESP = ESPIGON;
// a qué altura quedan los pies del jugador
const PISA = (x, z) => groundC(x, z) === G_.ROCK || groundC(x, z) === G_.SEA ? Math.max(groundH(x, z), ESPIGON.piedra(x, z)) : groundH(x, z);
