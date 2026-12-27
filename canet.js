'use strict';
// =====================================================================================
//  EL PASEO DE CANET, sacado de las fotos de satélite de Juanpe y de la foto aérea del IGN: palmeras y adelfas en flor en sus alcorques,
//  el murete con el seto, los puestos blancos, el edificio blanco con sus dos casetas y su explanada gris, el parking de los árboles,
//  la plaza de baldosa rosa y gris con las velas y el escenario, el parque infantil y la calle peatonal que baja de la rotonda.
//  Sin nombres de locales. Todo en metros del juego: +X sur, +Z tierra. El suelo de la manzana es plano (Y).
//  Se carga tras calles.js, que pregunta por dentro() para no pintar ahí tapias, bordillos ni coches; tierra.js llama a pon() y planta PALMAS.
// =====================================================================================
const CANET = (() => {
  const en = APARCA.enPol, B0 = 2.4, Y = B0 + 0.12;

  // =====================================================================================
  //  EL PLANO
  // =====================================================================================
  const MANZANA = [[-1330.5, 104.4], [-1262, 98.5], [-1230, 95.6], [-1212, 93.4], [-1195.5, 88], [-1196.5, 110], [-1198.3, 135], [-1201, 166.5], [-1214.5, 166.5],
    [-1219.5, 169.5], [-1232, 177], [-1262, 178.4], [-1320, 182.2], [-1321.5, 181], [-1328.6, 121]];
  const dentro = (x, z) => x > -1331 && x < -1195 && z > 91 && z < 183 && en(MANZANA, x, z);
  const arco = (cx, cz, rx, rz, a, b, n = 24) => Array.from({ length: n + 1 }, (_, i) => {
    const t = a + (b - a) * i / n;
    return [cx + rx * Math.sin(t), cz + rz * Math.cos(t)];   // 0 mira a tierra; + hacia el sur
  });
  const PI2 = Math.PI / 2;
  const PLAZA = [[-1252.9, 98.7], [-1236.5, 97.3], [-1236.3, 102.7], [-1226.6, 102.3], [-1224.6, 125], [-1222.4, 151], [-1214.9, 152], [-1216.2, 162],
    [-1224, 161], ...arco(-1240, 150, 18, 20, 0.95, 0.3, 8), [-1231.9, 175.6], [-1231.8, 177.4], [-1244.8, 178], [-1244.6, 176.8],
    ...arco(-1240, 150, 18, 20, -0.2, -PI2, 12), [-1261.6, 105.6], [-1252.4, 105.1]];
  const OVALO = [[-1256.6, 109], [-1230.8, 107.6], [-1227.4, 150], ...arco(-1240, 150, 12.8, 15, PI2 - 0.1, -PI2 + 0.1, 26), [-1253, 150]];
  const ROSA1 = [[-1250.4, 113.4], [-1234.2, 112.6], [-1233.2, 129.6], [-1249.6, 130.4]], ROSA2 = [[-1249.3, 133], [-1233, 132.2], [-1232.4, 144.4], [-1248.7, 145]];
  const EC = [-1238.7, 147], ESCENA = [[-1247.6, 146.6], [-1231.2, 146.2], ...arco(...EC, 13.4, 13.4, 0.76, -0.76, 18)];
  const PARQUE = [[-1226.2, 96.6], [-1211, 95.2], [-1211.9, 114], [-1214.9, 151.6], [-1222.6, 150.6], [-1224.6, 125], [-1226.4, 102.3]];
  const EXPLANADA = [[-1330.1, 105.4], [-1322.5, 104.7], [-1310.1, 103.7], [-1296.9, 102.5], [-1261.8, 99.5], [-1261.7, 118.4], [-1328.9, 121.6]];
  const PARKING = [[-1328.9, 121.6], [-1261.7, 118.4], [-1258.8, 150], [-1259.6, 158], [-1261.8, 177.6], [-1284, 178.9], [-1319.8, 181.6], [-1321.6, 180.6]];
  const JARDIN = [[[-1261.3, 99.7], [-1253.2, 99], [-1252.8, 104.9], [-1261.4, 105.3]], [[-1236.1, 97.6], [-1226.6, 96.8], [-1226.8, 102.1], [-1236, 102.5]],
    [[-1257.4, 160.4], [-1254, 165.4], [-1249, 168.7], [-1244, 170], [-1244.9, 176.5], [-1254.6, 177.3], [-1255.2, 171], [-1255.8, 166]],
    [[-1233.6, 169.5], [-1229, 167], [-1224.6, 161.6], [-1217, 162.6], [-1220, 167.3], [-1226.7, 173.1], [-1231.6, 174.9]]];
  const eje = z => -1202.8 - (z - 98) * 0.0821;   // el centro de la calle peatonal
  const PISO = [PLAZA, PARQUE, EXPLANADA, PARKING, ...JARDIN];
  for (let x = -1330.5; x < -1195; x++) for (let z = 91.5; z < 183; z++) {
    const c = URB.cls(x, z);
    if (Math.abs(x - eje(z)) < 7.6 && z > 93 && z < 165.6 || PISO.some(P => en(P, x, z)) || dentro(x, z) && c === 3) URB.inCell(x, z, 2);
  }
  // el escenario no es un edificio, y se sube por delante
  for (let j = Math.floor((144 - TERR.z0) / 2); j < (166 - TERR.z0) / 2; j++) for (let i = Math.floor((-1254 - TERR.x0) / 2); i < (-1222 - TERR.x0) / 2; i++) {
    const k = j * TERR.CX + i;
    if (TERR.C[k] === G_.BUILD) TERR.C[k] = G_.TOWN;
  }
  const ALTO = 0.42;
  { const g0 = groundH; groundH = (x, z) => {
    const y = g0(x, z);
    return x > -1249 && x < -1228 && z > 145 && z < 161 && en(ESCENA, x, z) ? y + ALTO * clamp((z - 146.3) / 0.9, 0.45, 1) : y;
  }; }
  // de los datos del Catastro se quitan el edificio blanco, las casetas y el escenario: van aquí, con su forma
  const suyo = (x, z) => x > -1331 && x < -1222 && z > 103 && z < 165;

  // =====================================================================================
  //  LO QUE SE PLANTA A LO LARGO DEL PASEO
  // =====================================================================================
  const TRAMO = [[-1525, -1498], [-1487, -1410], [-1345, -1296], [-1220, -1186], [-1135, -1085]];   // dónde hay palmeras de verdad
  const dePalmera = x => TRAMO.some(([a, b]) => x > a && x < b) || (x < -1560 || x > -1050) && Math.floor(x / 64) % 2 === 0;
  const PALMAS = [], ADELFAS = [], PUESTOS = [];
  function siembra() {
    const cabe = q => URB.cls(q.x, q.z) === 2 && groundC(q.x, q.z) !== G_.BUILD && !nearAcc(q.x, q.z, 2.2);
    for (const q of along(URB.pc, 12, -2.9)) if (cabe(q)) (dePalmera(q.x) ? PALMAS : ADELFAS).push({ x: q.x, z: q.z, a: q.a, h: 4.6 + 2.2 * Math.abs(q.x * 0.37 % 1), s: 0.95 });
    along(URB.pc, 24, 4.6).forEach((q, i) => {
      if (cabe(q) && !(q.x > -1322 && q.x < -1236) && !(q.x > -1212 && q.x < -1196) && i % 4 !== 1) ADELFAS.push({ x: q.x, z: q.z, a: q.a });
    });
    for (const x of [-1318, -1306, -1245, -1233, -1221.8]) {
      const q = along(URB.pc, 0.5, -4.3).reduce((a, b) => Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a);
      PUESTOS.push(q);
    }
    for (let z = 104; z < 160; z += 4.6) PALMAS.push({ x: eje(z) - 4.6, z, h: 6.5 + 2 * (z * 0.37 % 1), s: 0.6, fina: 1 });   // la hilera de la calle peatonal
    for (let z = 115; z < 180; z += 5.2) PALMAS.push({ x: -1328.9 + (z - 113) * 0.107, z, h: 5.5 + 2 * (z * 0.61 % 1), s: 0.62, fina: 1 });   // y la del borde del parking
    for (const [x, z] of [[-1258.6, 112], [-1257.6, 124], [-1256.8, 136], [-1229, 113], [-1227.6, 126], [-1226, 139]]) PALMAS.push({ x, z, h: 1.1, s: 0.42, baja: 1 });
  }

  // los coches del parking, en espiga a los lados de cada hilera de árboles
  const FILAS = [[-1313, -1], [-1301.5, 1], [-1284, -1], [-1284, 1], [-1269, -1], [-1269, 1]], filaX = (f, z) => f[0] + 0.07 * (z - 150) + f[1] * 3.1;
  const TRONCO = [];
  for (let i = 0; i < TERR.T.length; i += 3) {
    const x = TERR.T[i] / 4, z = TERR.T[i + 1] / 4;
    if (!(TERR.T[i + 2] >> 8) && x > -1332 && x < -1255 && z > 115 && z < 185) TRONCO.push([x, z]);
  }
  const AUTOS = [];
  FILAS.forEach((f, n) => {
    for (let z = 132, i = 0; z < 172; z += 2.9, i++) {
      if (n === 0 && (i === 1 || i === 2)) continue;   // las plazas de los cargadores (electrico.js)
      if ((i * 5 + n * 3) % 7 > (IS_MOBILE ? 2 : 4)) continue;
      const x = filaX(f, z), h = f[1] * 0.35 + (i % 3 ? 0 : Math.PI), c = Math.cos(h), s = Math.sin(h);
      if (TRONCO.some(([a, b]) => Math.abs((a - x) * c + (b - z) * s) < 2.5 && Math.abs((b - z) * c - (a - x) * s) < 1.35)) continue;
      AUTOS.push({ k: (i + n) % 3, x, z, h, l: 2.1, w: 0.88, c: (i * 7 + n * 5) % 12 });
    }
  });
  const salida = (x, z) => x > -1299 && x < -1278.5 && z > 176 && z < 188;   // el hueco del seto por donde salen los coches: en la calle no se aparca delante
  const libre = (x, z) => x > -1262 && x < -1196 && z > 95 && z < 178 && (en(PLAZA, x, z) || Math.abs(x - eje(z)) < 7.6);   // ahí no crece nada

  // =====================================================================================
  //  PIEZAS
  // =====================================================================================
  const TROZ = [], VID = [];
  const pieza = (g, c, p, r = [0, 0, 0], s = [1, 1, 1], L = TROZ) => L.push([g, c, p, r, s]);
  const caja = (x, y, z, lx, h, lz, c, ry = 0, L = TROZ) => pieza(new T.BoxGeometry(lx, h, lz), c, [x, y + h / 2, z], [0, ry, 0], [1, 1, 1], L);
  const palo = (x, y, z, r, h, c, r2 = r) => pieza(new T.CylinderGeometry(r2, r, h, 9), c, [x, y + h / 2, z]);
  const tubo = (a, b, r, c) => {
    const A = V3(...a), B = V3(...b).sub(A), l = B.length(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(UP, B.clone().normalize()));
    A.addScaledVector(B, 0.5);
    pieza(new T.CylinderGeometry(r, r, l, 7), c, [A.x, A.y, A.z], [e.x, e.y, e.z]);
  };
  const choca = (x, z, r) => OBST.push([x, z, r]);
  const cerca = (m, x, z, r) => {
    m.visible = false;
    world.add(m);
    URB.near.push([m, x, z, r]);
    return m;
  };
  const LEJOS = IS_MOBILE ? 260 : 600;
  // un suelo plano con su contorno y, si hace falta, sus huecos
  function losa(P, mat, y, tile, H = [], uv = null) {
    const v = l => l.map(p => new T.Vector2(...p)), C = v(P), HH = H.map(v), g = new Geo();
    for (const p of [...C, ...HH.flat()]) g.v(p.x, y, p.y, 0, 1, 0, ...(uv ? uv(p.x, p.y) : [p.x / tile, p.y / tile]));
    const t = [...C, ...HH.flat()];
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(C, HH)) {
      const [p, q, r] = [t[a], t[b], t[c]], s = (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
      if (s < 0) g.i.push(a, b, c); else g.i.push(a, c, b);
    }
    const m = new T.Mesh(g.build(), mat);
    m.receiveShadow = true;
    world.add(m);
  }
  const RP = { repeat: true };
  const grano = (c, n, a, W = 512) => {
    for (let i = 0; i < n; i++) {
      c.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${(Math.random() * a).toFixed(3)})`;
      const s = 1 + Math.random() * 3;
      c.fillRect(Math.random() * W, Math.random() * W, s, s);
    }
  };
  const adoquin = ([r, g, b], junta) => canvasTex(512, 512, c => {   // piezas de 32 × 16 cm trabadas
    c.fillStyle = junta;
    c.fillRect(0, 0, 512, 512);
    for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) {
      const k = 0.92 + Math.random() * 0.14;
      c.fillStyle = `rgb(${r * k | 0},${g * k | 0},${b * k | 0})`;
      c.fillRect(i * 64 + (j % 2) * 32 + 1.5, j * 32 + 1.5, 61, 29);
    }
    grano(c, 9000, 0.09);
  }, RP);
  const SM = (map, k = 3) => MAT(0xffffff, 0.9, 0, { map, envMapIntensity: 0.5, polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -2 * k });

  // =====================================================================================
  //  LOS SUELOS
  // =====================================================================================
  function suelos(canet, carril) {
    const rosa = SM(adoquin([204, 142, 122], '#8d6a5c')), gris = SM(adoquin([152, 152, 154], '#77777a')), y = Y + 0.012;
    losa([[-1330, 105.4], [-1322.5, 104.7], [-1296.9, 102.5], [-1256.3, 99], [-1210.4, 94.6], [-1214.6, 154.8], [-1216, 161.8], [-1219, 167.4], [-1226.7, 173.8],
      [-1232, 175.7], [-1254, 177.6], [-1284, 179], [-1320, 181.7], [-1328.9, 121]], SM(gris.map, 2), Y + 0.004, 2.56);   // debajo de todo, para que no asome la tierra
    losa(PLAZA, rosa, y, 2.56, [OVALO]);
    losa(OVALO, gris, y, 2.56, [ROSA1, ROSA2]);
    losa(ROSA1, rosa, y, 2.56);
    losa(ROSA2, rosa, y, 2.56);
    // la explanada de hormigón impreso, gris azulada, y el asfalto del parking
    losa(EXPLANADA, SM(canvasTex(512, 512, c => {
      c.fillStyle = '#7d858c';
      c.fillRect(0, 0, 512, 512);
      for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) {
        const k = 118 + Math.random() * 22 | 0;
        c.fillStyle = `rgb(${k},${k + 7},${k + 14})`;
        c.fillRect(i * 128 + (j % 2) * 64 + 2, j * 64 + 2, 124, 60);
      }
      grano(c, 14000, 0.1);
    }, RP)), y, 4);
    losa(PARKING, SM(canvasTex(512, 512, c => {
      c.fillStyle = '#7b7a78';
      c.fillRect(0, 0, 512, 512);
      grano(c, 30000, 0.13);
    }, RP)), y, 6);
    const G = new Geo(), raya = (a, b, c, d, w) => {   // de a,b a c,d
      const L = Math.hypot(c - a, d - b), nx = (d - b) / L * w, nz = -(c - a) / L * w, k = G.p.length / 3;
      for (const [x, z] of [[a + nx, b + nz], [c + nx, d + nz], [c - nx, d - nz], [a - nx, b - nz]]) G.v(x, y + 0.012, z, 0, 1, 0, 0, 0);
      G.quad(k + 3, k + 2, k + 1, k);
    };
    for (const f of FILAS) for (let z = 130.5; z < 174; z += 2.9) {
      const x = filaX(f, z);
      raya(x - 2.3 * Math.cos(0.35), z - f[1] * 2.3 * Math.sin(0.35), x + 2.3 * Math.cos(0.35), z + f[1] * 2.3 * Math.sin(0.35), 0.05);
    }
    for (const [x, z, s] of [[-1292.5, 127, 1], [-1277, 128, -1], [-1321, 135, -1]]) {   // las flechas de los pasillos
      raya(x, z, x, z + 2.4, 0.08);
      raya(x, z + (s > 0 ? 0 : 2.4), x - 0.5, z + (s > 0 ? 0.8 : 1.6), 0.08);
      raya(x, z + (s > 0 ? 0 : 2.4), x + 0.5, z + (s > 0 ? 0.8 : 1.6), 0.08);
    }
    for (let i = 0; i < 6; i++) raya(-1262.5 + i * 0.95, 152.6, -1262.2 + i * 0.95, 155.4, 0.25);   // el paso a la plaza
    { const o = new T.Mesh(G.build(), MAT(0xe9e9e4, 0.8, 0, { polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -12 }));
      cerca(o, -1292, 152, LEJOS); }
    // jardines y el caucho del parque infantil, con sus dibujos
    const cesped = SM(canvasTex(512, 512, c => {
      c.fillStyle = '#5b7a3a';
      c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 22000; i++) {
        const g = Math.random(), a = Math.random() * 512, b = Math.random() * 512;
        c.strokeStyle = `rgba(${66 + g * 64 | 0},${100 + g * 62 | 0},${40 + g * 32 | 0},.55)`;
        c.beginPath();
        c.moveTo(a, b);
        c.lineTo(a + Math.random() * 6 - 3, b - 6);
        c.stroke();
      }
    }, RP));
    for (const J of JARDIN) losa(J, cesped, y, 3);
    const pinta = canvasTex(512, 1792, c => {   // 16 × 56 m
      const m = 32, flor = (x, z, r, n, col, f = 0.34) => {
        c.fillStyle = col;
        c.beginPath();
        for (let i = 0; i <= 90; i++) {
          const a = i / 90 * TAU, q = r * (1 + f * Math.cos(a * n)) * m;
          c.lineTo(x * m + q * Math.cos(a), z * m + q * Math.sin(a));
        }
        c.fill();
      };
      c.fillStyle = '#4c5347';
      c.fillRect(0, 0, 512, 1792);
      c.fillStyle = '#3f5a48';
      c.fillRect(0, 21 * m, 512, 14 * m);
      c.fillStyle = '#2f5d57';
      c.fillRect(0, 31 * m, 512, 9 * m);
      c.fillStyle = '#7d4a40';
      c.fillRect(0, 40 * m, 512, 16 * m);
      flor(7, 27, 1.4, 3, '#d8c39a');
      flor(12.4, 25, 1.1, 5, '#c7a86f');
      flor(12.4, 29.5, 1.2, 4, '#d8c39a');
      flor(9, 35.5, 2, 2, '#4f9fc4', 0.18);
      flor(7.6, 44.5, 1.9, 4, '#d8c39a');
      flor(7.6, 44.5, 0.9, 4, '#7d4a40');
      flor(7, 13, 1.5, 5, '#6f7a5c');
      for (let i = 0; i < 30000; i++) {
        c.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${(Math.random() * 0.13).toFixed(3)})`;
        c.fillRect(Math.random() * 512, Math.random() * 1792, 2, 2);
      }
    });
    losa(PARQUE, SM(pinta), y, 1, [], (x, z) => [(x + 1226.6) / 16, 1 - (z - 95.4) / 56]);
    // la calle peatonal: adoquín en medio y, a cada lado, la misma baldosa del paseo
    const P = (o, z) => [eje(z) + o, z], ini = o => 92.6 - (o - 2) * 0.17, tira = (a, b, mat, uv) => losa([P(a, ini(a)), P(b, ini(b)), P(b, 165.6), P(a, 165.6)], mat, y, 1, [], uv);
    const cl = canet.clone(), cr = carril.clone();
    for (const m of [cl, cr]) Object.assign(m, { polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
    tira(-7.6, -2.3, cl, (x, z) => [z / 2.4, (x - eje(z)) / 2.4]);
    tira(-2.3, 2.3, cr, (x, z) => [(x - eje(z)) / 4.5, z / 6]);
    tira(2.3, 7.2, cl, (x, z) => [z / 2.4, -(x - eje(z)) / 2.4]);
  }

  // =====================================================================================
  //  EL EDIFICIO BLANCO Y SUS CASETAS
  // =====================================================================================
  function edificio() {
    const CU = 0.997, SU = -0.0778, RY = 0.0779, at = (u, v) => [-1293.5 + CU * u - SU * v, 112.4 + SU * u + CU * v];
    const BL = 0xf3f3f0, GR = 0x3b4148, CR = 0x1f2a33, MA = 0xcfd3d5;
    const c = (u, v, y, lu, h, lv, col, L) => { const [x, z] = at(u, v); caja(x, Y + y, z, lu, h, lv, col, RY, L); };
    const bajo = (a, b, n) => {   // planta baja con escaparates, machones y pretil: arriba, terraza
      const m = (a + b) / 2, l = b - a, d = l / n;
      c(m, 0, -0.1, l, 3.9, 8, BL);
      c(m, -4.02, 3.1, l, 0.5, 0.1, GR);
      for (const v of [-4.05, 4]) c(m, v, 3.8, l, 0.95, 0.22, BL);
      for (const u of [a + 0.11, b - 0.11]) c(u, 0, 3.8, 0.22, 0.95, 8, BL);
      c(m, 0, 3.8, l - 0.4, 0.04, 7.8, 0xb9b4aa);
      for (let i = 0; i < n; i++) {
        const u = a + d * (i + 0.5);
        c(u, -4.03, 0.12, d - 0.7, 2.95, 0.08, CR, VID);
        for (const k of [-1, 0, 1]) c(u + k * (d - 0.75) / 2, -4.08, 0.05, 0.07, 3.05, 0.08, MA);
        c(u, -4.08, 2.3, d - 0.7, 0.07, 0.08, MA);
        c(u, 4.03, 1.6, 1.6, 0.8, 0.08, CR, VID);
      }
      for (let i = 0; i <= n; i++) c(a + d * i, -4.3, 0, 0.36, 4.75, 0.62, BL);
    };
    bajo(-22.4, -7, 3);
    bajo(7.4, 28.7, 4);
    for (const [u, v] of [[11, -1], [16, 1], [20.5, -1.2], [24, 1.4]]) c(u, v, 3.84, 2.6, 0.35, 0.8, 0xa7a295);   // los lucernarios
    // el bloque alto del centro, con su balcón gris hacia el mar y la vidriera de la escalera detrás
    c(0.2, -0.3, -0.1, 14.4, 7.5, 9.2, BL);
    c(0.2, -4.95, 3.7, 12.8, 2.9, 0.12, GR);
    for (let i = 0; i < 4; i++) c(-4.7 + i * 3.3, -5.03, 3.95, 2.9, 2.4, 0.06, CR, VID);
    c(0.2, -5.5, 3.45, 14.4, 0.22, 1.3, BL);
    c(0.2, -6.1, 3.65, 14.4, 0.95, 0.05, 0x9fb4bd, VID);
    for (let i = 0; i < 3; i++) c(-4.4 + i * 4.6, -4.95, 0.12, 3.9, 2.9, 0.1, CR, VID);
    c(-4.6, 4.33, 0.4, 1.9, 6, 0.1, CR, VID);
    for (const y of [1.7, 3.2, 4.7]) c(-4.6, 4.38, y, 1.9, 0.08, 0.08, MA);
    for (const [u, v, a, b] of [[0.2, -4.8, 14.4, 0.2], [0.2, 4.2, 14.4, 0.2], [-6.9, -0.3, 0.2, 9.2], [7.3, -0.3, 0.2, 9.2]]) c(u, v, 7.4, a, 0.5, b, BL);
    c(0.2, -0.3, 7.4, 14, 0.04, 8.8, 0xb5b0a6);
    for (let i = 0; i < 6; i++) c(-4.6 + i * 1.25, 3.2, 7.44, 0.85, 0.75, 0.4, 0xe4e6e6);   // los aparatos de aire
    // el cubo de la esquina, con la cubierta en cuesta y el ojo de buey
    { const s = new T.Shape([[-4.2, 0], [4.2, 0], [4.2, 5.6], [-4.2, 6.7]].map(p => new T.Vector2(...p))), g = new T.ExtrudeGeometry(s, { depth: 6.4, bevelEnabled: false });
      g.translate(0, 0, -3.2);
      const [x, z] = at(-25.6, 0);
      pieza(g, BL, [x, Y - 0.1, z], [0, RY - PI2, 0]); }
    for (const [u, v, r] of [[-25.6, -4.24, 0]]) {
      const [x, z] = at(u, v);
      pieza(new T.CylinderGeometry(0.78, 0.78, 0.1, 28), MA, [x, Y + 4.4, z], [PI2, 0, RY + r]);
      pieza(new T.CylinderGeometry(0.66, 0.66, 0.14, 28), CR, [x, Y + 4.4, z], [PI2, 0, RY + r], [1, 1, 1], VID);
    }
    c(-28.82, 0.6, 0, 0.08, 2.2, 1.1, 0xdfe2e3);
    c(-25.6, -4.22, 0.1, 2.6, 2.6, 0.06, CR, VID);
    for (let u = -28; u <= 28; u += 2) for (const v of [-4, 0, 4]) choca(...at(u, v), 1.1);
    // las dos casetas de tejado naranja: puerta doble, rejilla gris y los armarios de la luz
    const NA = 0xd98d62;
    for (const [x, z, a, b] of [[-1326.6, 106.7, 5.4, 3.4], [-1327.2, 111, 3.6, 3.6]]) {
      caja(x, Y, z, a, 2.75, b, BL, RY);
      caja(x, Y + 2.75, z, a + 0.2, 0.1, b + 0.2, NA, RY);
      caja(x - a / 2 - 0.03, Y + 0.05, z, 0.06, 2.1, 1.7, 0xe6e8e8, RY);
      caja(x - a / 2 - 0.06, Y + 0.05, z, 0.05, 2.1, 0.04, 0x9aa0a4, RY);
      for (let k = -1; k <= 1; k++) choca(x + k * a * 0.3, z, b / 2 + 0.1);
    }
    caja(-1326.7, Y + 2.05, 105, 5, 0.5, 0.08, 0x767e84, RY);
    for (let i = 0; i < 6; i++) caja(-1326.7, Y + 2.09 + i * 0.075, 104.95, 5, 0.03, 0.06, 0x4f565b, RY);
    for (const [z, h] of [[105.6, 1.35], [106.9, 1.75], [107.9, 1.2]]) {
      caja(-1330, Y, z, 0.5, 0.2, 0.9, 0xd9d9d4);
      caja(-1330, Y + 0.2, z, 0.42, h, 0.78, 0x9fa6aa);
      caja(-1330.22, Y + 0.3, z, 0.02, h - 0.2, 0.66, 0x8a9195);
      choca(-1330, z, 0.45);
    }
    // la caseta del tejado rojo y el cajón marrón, detrás de la plaza
    caja(-1257.6, Y, 176.6, 4, 2.9, 3.4, BL, 0.05);
    caja(-1257.6, Y + 2.9, 176.6, 4.3, 0.14, 3.7, 0xa8352f, 0.05);
    caja(-1257.4, Y, 172.8, 3.4, 2.5, 3.8, BL, 0.05);
    caja(-1257.4, Y + 2.5, 172.8, 3.6, 0.12, 4, NA, 0.05);
    caja(-1259.68, Y + 1.1, 176.4, 0.05, 1, 0.8, 0x2f3a41, 0.05);
    caja(-1257.9, Y, 165.4, 1.7, 1.1, 8.4, 0x7a5a40, 0.04);
    for (const z of [172.4, 174, 176, 177]) choca(-1257.5, z, 1.9);
    for (let z = 161.8; z < 170; z += 1.4) choca(-1257.9, z, 0.9);
  }

  // =====================================================================================
  //  LA PLAZA: velas, escenario, bancos, farolas y la caseta blanca
  // =====================================================================================
  function plaza() {
    const V = new Geo();
    const vela = (x, z, a, w, l, H) => {   // cuatro puntas: dos altas y dos bajas, en cruz, y los bordes metidos
      const c = Math.cos(a), s = Math.sin(a), n = 12, k = V.p.length / 3, P = (i, j) => {
        const u = i / n * 2 - 1, v = j / n * 2 - 1, U0 = u * (1 - 0.13 * (1 - v * v)), V0 = v * (1 - 0.24 * (1 - u * u));
        const h = ((1 - u) * (1 - v) * H[0] + (1 + u) * (1 - v) * H[1] + (1 + u) * (1 + v) * H[2] + (1 - u) * (1 + v) * H[3]) / 4;
        return V3(x + c * U0 * w - s * V0 * l, Y + h, z + s * U0 * w + c * V0 * l);
      };
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
        const p = P(i, j), N = P(Math.min(n, i + 1), j).sub(P(Math.max(0, i - 1), j)).cross(P(i, Math.min(n, j + 1)).sub(P(i, Math.max(0, j - 1)))).normalize();
        if (N.y < 0) N.negate();
        V.v(p.x, p.y, p.z, N.x, N.y, N.z, i / n, j / n);
      }
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const q = k + i * (n + 1) + j;
        V.quad(q, q + 1, q + n + 2, q + n + 1);
      }
      [[0, 0], [n, 0], [n, n], [0, n]].forEach(([i, j], e) => {
        const p = P(i, j), f = i ? 1 : -1, bx = p.x + c * f * 0.75, bz = p.z + s * f * 0.75;
        tubo([bx, Y, bz], [p.x, p.y + 0.12, p.z], 0.085, 0xe8eaeb);
        if (H[e] > 5) tubo([bx + c * f * 1.5, Y, bz + s * f * 1.5], [p.x, p.y, p.z], 0.018, 0x8b9196);
        choca(bx, bz, 0.16);
      });
    };
    vela(-1241.4, 123.4, -0.04, 7.6, 3.1, [3.3, 6.4, 3.5, 5.6]);
    vela(-1241, 134.9, -0.04, 7.6, 2.8, [6.3, 3.4, 5.9, 3.2]);
    vela(-1240.7, 140.7, -0.04, 7.6, 2.8, [3.2, 5.9, 3.4, 6.5]);
    const o = new T.Mesh(V.build(), MAT(0xf6f6f3, 0.75, 0, { side: T.DoubleSide, emissive: 0x9a9a94, emissiveIntensity: 0.35, envMapIntensity: 0.4 }));
    o.castShadow = o.receiveShadow = true;
    cerca(o, -1241, 132, LEJOS);

    // el escenario: suelo de barro cocido, dos cubiertas curvas y, entre ellas, los escalones de atrás
    const [ex, ez] = EC, E = new Geo(), P = ESCENA.map(p => new T.Vector2(...p)), y0 = Y + ALTO;
    const s0 = E.p.length / 3;
    for (const p of P) E.v(p.x, y0 + 0.012, p.y, 0, 1, 0, p.x / 2.56, p.y / 2.56, 0.56, 0.27, 0.18);
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(P, [])) {
      const [p, q, r] = [P[a], P[b], P[c]];
      if ((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x) < 0) E.i.push(s0 + a, s0 + b, s0 + c); else E.i.push(s0 + a, s0 + c, s0 + b);
    }
    P.forEach((p, i) => {   // el canto
      const q = P[(i + 1) % P.length], L = p.distanceTo(q), n = [(q.y - p.y) / L, -(q.x - p.x) / L], k = E.p.length / 3;
      for (const [r, y] of [[p, Y - 0.1], [q, Y - 0.1], [q, y0 + 0.012], [p, y0 + 0.012]]) E.v(r.x, y, r.y, n[0], 0, n[1], 0, 0, 0.8, 0.78, 0.74);
      E.quad(k, k + 1, k + 2, k + 3);
    });
    caja(-1239.4, Y, 146, 16.4, 0.2, 0.7, 0xc9c4ba, 0.024);
    const sector = (a, b, r0, r1, y, col, g0 = 0) => {   // techo curvo con su canto: y(r) la altura
      const n = 10, k = E.p.length / 3;
      for (let i = 0; i <= n; i++) {
        const t = a + (b - a) * i / n, sx = Math.sin(t), cz = Math.cos(t);
        for (const [r, d] of [[r0, 0], [r1, 0], [r1, -0.55], [r0, -0.3]]) E.v(ex + sx * r, y(r) + d, ez + cz * r, 0, d ? -1 : 1, 0, 0, 0, ...(d ? [0.72, 0.7, 0.68] : col));
        for (const [r, s, d, m] of [[r1, 1, 0.55, [0.2, 0.09, 0.06]], [r0, -1, 0.3, [0.9, 0.9, 0.88]]]) {
          E.v(ex + sx * (r + g0), y(r), ez + cz * r, sx * s, 0, cz * s, 0, 0, ...m);
          E.v(ex + sx * r, y(r) - d, ez + cz * r, sx * s, 0, cz * s, 0, 0, ...m);
        }
        if (i) {
          const q = k + i * 8, p = q - 8;
          E.quad(p, p + 1, q + 1, q);
          E.quad(p + 3, q + 3, q + 2, p + 2);
          E.quad(p + 4, p + 5, q + 5, q + 4);
          E.quad(p + 6, q + 6, q + 7, p + 7);
        }
      }
    };
    const pared = (a, b, r, y1, col) => {
      const n = 8, k = E.p.length / 3;
      for (let i = 0; i <= n; i++) {
        const t = a + (b - a) * i / n;
        for (const y of [Y, y1]) E.v(ex + Math.sin(t) * r, y, ez + Math.cos(t) * r, Math.sin(t), 0, Math.cos(t), 0, 0, ...col);
        if (i) E.quad(k + i * 2 - 2, k + i * 2 - 1, k + i * 2 + 1, k + i * 2);
      }
    };
    for (const s of [-1, 1]) {
      const a = s < 0 ? -0.76 : 0.13, b = s < 0 ? -0.13 : 0.76;
      sector(a, b, 8.6, 13.6, r => Y + 4.3 - (r - 8.6) * 0.16, [0.95, 0.95, 0.93]);
      pared(a, b, 13, Y + 3.5, [0.8, 0.83, 0.86]);
      pared(a, b, 11, Y + 3.7, [0.86, 0.87, 0.87]);
      for (const t of [a, b]) {   // los cierres de los lados
        const r = 12, x = ex + Math.sin(t) * r, z = ez + Math.cos(t) * r;
        caja(x, Y, z, 0.18, 3.6, 2.1, 0xe9ebeb, t);
      }
      for (const f of [0.02, 0.5, 0.98]) {
        const t = a + (b - a) * f;
        palo(ex + Math.sin(t) * 9, y0, ez + Math.cos(t) * 9, 0.11, 3.7, 0xdfe2e3);
        choca(ex + Math.sin(t) * 9, ez + Math.cos(t) * 9, 0.18);
      }
      for (let i = 0; i <= 7; i++) for (const r of [11.3, 12.7]) {
        const t = a + (b - a) * i / 7;
        choca(ex + Math.sin(t) * r, ez + Math.cos(t) * r, 0.75);
      }
    }
    for (let i = 0; i < 3; i++) caja(ex, Y, ez + 13.7 + i * 0.36, 3.2, ALTO - 0.02 - i * 0.13, 0.4, 0xc9c4ba);
    const m = new T.Mesh(E.build(), MAT(0xffffff, 0.85, 0, { vertexColors: true, side: T.DoubleSide }));
    m.castShadow = m.receiveShadow = true;
    cerca(m, ex, ez + 8, LEJOS);

    // bancos blancos, farolas de dos brazos, papeleras, la caseta y los contenedores
    const banco = (x, z, r) => {
      caja(x, Y, z, 0.6, 0.45, 2.1, 0xeceae4, r);
      caja(x, Y + 0.45, z, 0.66, 0.06, 2.16, 0xf6f5f1, r);
      for (const k of [-0.6, 0.6]) choca(x + Math.sin(r) * k, z + Math.cos(r) * k, 0.5);
    };
    for (const [x, z, r] of [[-1256.4, 118, 0.09], [-1255.4, 130, 0.09], [-1254.6, 142, 0.09], [-1229, 119.4, 0.09], [-1228.2, 132, 0.09], [-1227.2, 145, 0.09],
      [-1250.6, 161.6, -0.75], [-1229.6, 161.8, 0.75]]) banco(x, z, r);
    for (const [x, z] of [[-1253.2, 112], [-1251.6, 129.4], [-1250.6, 144.2], [-1232.4, 111], [-1231, 129], [-1229.6, 143.4]]) {
      palo(x, Y, z, 0.09, 6.4, 0xeceeee, 0.06);
      caja(x, Y + 6.35, z, 1.9, 0.07, 0.07, 0xeceeee);
      for (const k of [-0.95, 0.95]) pieza(new T.SphereGeometry(0.24, 12, 8), 0xfbf8ec, [x + k, Y + 6.36, z]);
      choca(x, z, 0.2);
      palo(x + 0.9, Y, z + 0.6, 0.2, 0.8, 0x3d444a, 0.23);
    }
    caja(-1229.4, Y, 104.6, 2.6, 2.7, 3, 0xf2f2ef, 0.06);
    caja(-1229.4, Y + 2.7, 104.6, 2.9, 0.12, 3.3, 0xdfe2e3, 0.06);
    caja(-1230.75, Y + 1, 104.6, 0.05, 1.1, 1.9, 0x5a6368, 0.06);
    caja(-1230.95, Y + 0.95, 104.6, 0.4, 0.06, 2, 0xdfe2e3, 0.06);
    choca(-1229.4, 104.6, 1.75);
  }

  // =====================================================================================
  //  EL PARQUE INFANTIL
  // =====================================================================================
  function juegos() {
    const RO = 0xc8402f, AZ = 0x2c6ea3, AM = 0xe9b52c, VE = 0x3b8a4d, NA = 0xe0752b, y = Y;
    { const x = -1219.6, z = 108.4;   // la torre del tobogán
      for (const a of [-0.8, 0.8]) for (const b of [-0.8, 0.8]) palo(x + a, y, z + b, 0.06, 3, VE);
      caja(x, y + 1.35, z, 1.8, 0.1, 1.8, AM);
      pieza(new T.ConeGeometry(1.5, 0.9, 4), RO, [x, y + 3.45, z], [0, Math.PI / 4, 0]);
      for (const a of [-0.8, 0.8]) caja(x, y + 1.5, z + a, 1.6, 0.55, 0.06, AZ);
      pieza(new T.BoxGeometry(2.9, 0.06, 0.62), 0xc9ced2, [x + 2.05, y + 0.78, z], [0, 0, -0.46]);
      for (const b of [-0.33, 0.33]) pieza(new T.BoxGeometry(2.9, 0.2, 0.05), RO, [x + 2.05, y + 0.86, z + b], [0, 0, -0.46]);
      for (let i = 0; i < 5; i++) caja(x - 1 - (4 - i) * 0.13, y + 0.22 + i * 0.24, z, 0.08, 0.05, 0.7, AM);
      for (const b of [-0.36, 0.36]) tubo([x - 1.6, y, z + b], [x - 0.9, y + 1.45, z + b], 0.035, AM);
      choca(x, z, 1.15);
      choca(x + 2, z, 0.5); }
    { const x = -1217.4, z = 119;   // los columpios
      for (const k of [-1.9, 1.9]) for (const s of [-0.9, 0.9]) { tubo([x + s, y, z + k], [x, y + 2.35, z + k], 0.05, AZ); choca(x + s * 0.7, z + k, 0.2); }
      tubo([x, y + 2.35, z - 1.95], [x, y + 2.35, z + 1.95], 0.055, AZ);
      for (const k of [-0.85, 0.85]) {
        for (const s of [-0.2, 0.2]) tubo([x, y + 2.33, z + k + s], [x, y + 0.55, z + k + s], 0.012, 0x565c60);
        caja(x, y + 0.5, z + k, 0.2, 0.05, 0.46, 0x24282b);
      } }
    { const x = -1219.4, z = 101.6;   // la casita
      for (const a of [-0.9, 0.9]) caja(x + a, y, z, 0.06, 1.3, 1.5, NA);
      caja(x, y, z + 0.75, 1.8, 1.3, 0.06, NA);
      for (const s of [-1, 1]) pieza(new T.BoxGeometry(1.25, 0.06, 1.8), RO, [x + s * 0.5, y + 1.58, z], [0, 0, -s * 0.55]);
      choca(x, z, 1.05); }
    for (const [x, z, c] of [[-1219.4, 122.6, AM], [-1214.9, 124.8, RO], [-1218.6, 139.6, VE], [-1217.2, 146.6, NA]]) {   // los muelles
      palo(x, y, z, 0.1, 0.42, 0x30353a);
      pieza(new T.CapsuleGeometry(0.17, 0.62, 5, 10), c, [x, y + 0.62, z], [PI2, 0, 0]);
      pieza(new T.SphereGeometry(0.19, 10, 8), c, [x, y + 0.9, z - 0.44]);
      tubo([x - 0.24, y + 0.88, z - 0.24], [x + 0.24, y + 0.88, z - 0.24], 0.022, 0xe8eaeb);
      choca(x, z, 0.4);
    }
    // la valla de colores, con la entrada por la plaza
    const L = [[-1225.9, 106.8], [-1224.6, 125], [-1222.9, 146.5]], M = [[-1211.8, 112], [-1214.6, 148]];
    for (const Q of [L, M]) for (let i = 1; i < Q.length; i++) {
      const [a, b] = Q[i - 1], [c, d] = Q[i], n = Math.round(Math.hypot(c - a, d - b) / 1.25);
      for (let k = 0; k < n; k++) {
        if (Q === L && Math.abs(b + (d - b) * k / n - 128) < 2) continue;
        const f = (k + 0.5) / n, x = a + (c - a) * f, z = b + (d - b) * f, r = Math.atan2(c - a, d - b);
        for (const h of [0.2, 0.75]) caja(x, y + h, z, 0.04, 0.07, 1.2, 0xe5e2d8, r);
        for (let e = -1; e <= 1; e++) caja(x + Math.sin(r) * e * 0.4, y + 0.08, z + Math.cos(r) * e * 0.4, 0.05, 0.85, 0.12, [RO, AM, AZ, VE][(k + e + 4) % 4], r);
        choca(x, z, 0.45);
      }
    }
  }

  // =====================================================================================
  //  EL PASEO: alcorques, adelfas, murete, puestos y mástiles
  // =====================================================================================
  function paseo(canopy, hojaM) {
    const flor = MAT(0xffffff, 0.9, 0, { alphaTest: 0.4, side: T.DoubleSide, vertexColors: true, map: canvasTex(256, 256, c => {
      c.clearRect(0, 0, 256, 256);
      const punto = () => { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * 114; return [128 + Math.cos(a) * r, 128 + Math.sin(a) * r]; };
      for (let i = 0; i < 780; i++) {
        const [x, y] = punto(), g = 135 + Math.random() * 95 | 0;
        c.save();
        c.translate(x, y);
        c.rotate(Math.random() * TAU);
        c.fillStyle = `rgb(${g * 0.75 | 0},${g * 0.94 | 0},${g * 0.56 | 0})`;
        c.beginPath();
        c.ellipse(0, 0, 9 + Math.random() * 8, 3, 0, 0, TAU);
        c.fill();
        c.restore();
      }
      for (let i = 0; i < 95; i++) {   // racimos de flores rosas
        const [x, y] = punto();
        for (let k = 0; k < 5; k++) {
          c.fillStyle = ['#e0567f', '#ec7d9d', '#d23f6c', '#f3a3ba'][(i + k) % 4];
          c.beginPath();
          c.arc(x + Math.random() * 10 - 5, y + Math.random() * 10 - 5, 3 + Math.random() * 2.4, 0, TAU);
          c.fill();
        }
      }
    }) });
    const cop = [], pie = [], ladr = [], set = [];
    ADELFAS.forEach((q, i) => {
      const y = groundH(q.x, q.z), k = Math.abs(q.x * 0.731 % 1), s = 1.15 + 0.35 * k;
      cop.push({ x: q.x, y: y + 2.55 + 0.3 * k, z: q.z, ry: i * 1.7, sx: s * 1.12, sy: s * 0.88, sz: s * 1.12 });
      pie.push({ x: q.x, y: y - 0.05, z: q.z, ry: i * 2.3, s: 0.95 + 0.2 * k });
      ladr.push({ x: q.x, y, z: q.z, ry: -q.a });
      choca(q.x, q.z, 0.72);
    });
    for (const q of PALMAS) {
      if (q.baja) { choca(q.x, q.z, 0.3); continue; }
      if (!q.fina) set.push({ x: q.x, y: groundH(q.x, q.z), z: q.z, ry: -q.a });
    }
    cop.mv = null;
    const tr = [];
    for (let i = 0; i < 4; i++) {
      const a = i * 1.6, c = Math.cos(a), s = Math.sin(a);
      tr.push([new T.CylinderGeometry(0.035, 0.055, 1.35, 6), 0x7b6751, [c * 0.32, 1.72, s * 0.32], [s * 0.42, 0, -c * 0.42]]);
    }
    tr.push([new T.CylinderGeometry(0.075, 0.12, 1.2, 8), 0x7b6751, [0, 0.6, 0], [0.04, 0, 0.05]]);
    const vc = MAT(0xffffff, 0.9, 0, { vertexColors: true });
    instChunks(canopy(IS_MOBILE ? 9 : 15, 1), flor, cop, true);
    instChunks(mergeParts(tr), vc, pie, true);
    const al = (r, c, h, w) => [[0, r, 1], [0, -r, 1], [r, 0, 0], [-r, 0, 0]].map(([x, z, l]) => [new T.BoxGeometry(l ? 2 * r + w : w, h, l ? w : 2 * r - w), c, [x, h / 2, z]]);
    instChunks(mergeParts([...al(0.62, 0xb5654a, 0.26, 0.13), [new T.BoxGeometry(1.15, 0.16, 1.15), 0x6a5541, [0, 0.09, 0]]]), vc, ladr);
    instChunks(mergeParts([...al(0.95, 0xe4dccb, 0.1, 0.12), [new T.BoxGeometry(1.7, 0.05, 1.7), 0x6a5541, [0, 0.03, 0]]]), vc, set);
    // el seto recortado alrededor de cada palmera
    const matas = [];
    for (const q of set) for (let k = 0; k < 8; k++) {
      const a = k / 8 * TAU, r = 0.68;
      matas.push({ x: q.x + Math.cos(a) * r, y: q.y + 0.2, z: q.z + Math.sin(a) * r, ry: k, sx: 0.36, sy: 0.27, sz: 0.36, c: k % 2 ? 0xc6d9a4 : 0xb2cb90 });
    }
    // y los de los jardines de la plaza y el borde del parking
    const seto = (P, h = 0.42, w = 0.4) => {
      for (let i = 1; i < P.length; i++) {
        const [a, b] = P[i - 1], [c, d] = P[i], L = Math.hypot(c - a, d - b), n = Math.max(1, Math.round(L / 0.55));
        for (let k = 0; k < n; k++) {
          const x = a + (c - a) * (k + 0.5) / n, z = b + (d - b) * (k + 0.5) / n;
          matas.push({ x, y: Y + h * 0.62, z, ry: k * 2.1, sx: w, sy: h * 0.72, sz: w, c: k % 3 ? 0xbfd49c : 0xa9c186 });
          if (k % 2) choca(x, z, 0.42);
        }
      }
    };
    for (const J of JARDIN) seto([...J, J[0]]);
    seto([[-1328.2, 114], [-1322.2, 179.6]], 0.7, 0.5);
    seto([[-1319.4, 181], [-1295, 179.6]], 0.5);
    seto([[-1283, 178.6], [-1268, 177.8]], 0.5);
    instChunks(canopy(IS_MOBILE ? 5 : 7, 0.85), hojaM, matas);

    // el murete claro que separa el paseo de la arena, con sus huecos en las pasarelas
    const mur = [];
    for (const q of along(URB.pc, 1.5, -5.6)) {
      const w = o => URB.cls(q.x - Math.sin(q.a) * o, q.z + Math.cos(q.a) * o) === 2;
      if (nearAcc(q.x, q.z, 2.6) || !w(1.2) || w(-1.3)) continue;
      mur.push({ x: q.x, y: groundH(q.x, q.z) - 0.05, z: q.z, ry: -q.a });
    }
    instChunks(mergeParts([[new T.BoxGeometry(1.54, 0.5, 0.2), 0xe9e2d2, [0, 0.25, 0]], [new T.BoxGeometry(1.54, 0.06, 0.28), 0xf3eee2, [0, 0.52, 0]]]), vc, mur);

    // los puestos blancos del verano: toldo a dos aguas, mostrador y género de colores
    PUESTOS.forEach((q, n) => {
      const y = groundH(q.x, q.z), c = Math.cos(q.a), s = Math.sin(q.a), p = (u, v) => [q.x + c * u - s * v, q.z + s * u + c * v], r = -q.a;
      const k = (u, v, h0, lu, h, lv, col) => { const [x, z] = p(u, v); caja(x, y + h0, z, lu, h, lv, col, r); };
      for (const u of [-1.4, 1.4]) for (const v of [-0.85, 0.85]) k(u, v, 0, 0.06, 2.2, 0.06, 0xe8eaeb);
      for (const v of [-1, 1]) {
        const [x, z] = p(0, v * 0.46);
        pieza(new T.BoxGeometry(3.1, 0.04, 1.08), 0xf8f8f5, [x, y + 2.42, z], [v * 0.46, r, 0].map((e, i) => i ? e : e), [1, 1, 1]);
      }
      k(0, -0.86, 0.9, 2.8, 1.3, 0.03, 0xf4f4f1);
      k(0, 0.55, 0, 2.7, 0.85, 0.6, 0xf4f4f1);
      for (let i = 0; i < 7; i++) k(-1.15 + i * 0.38, 0.55, 0.85, 0.28, 0.1 + 0.09 * (i * (n + 2) % 3), 0.36, [0xd5553c, 0x2f84a8, 0xe8b53a, 0x5a9a59, 0xc65b8b, 0xf0ead8][(i + n) % 6]);
      for (let i = 0; i < 5; i++) k(-1 + i * 0.5, -0.8, 1.35, 0.34, 0.5, 0.03, [0x3f9aa8, 0xe07a48, 0xf1d37a, 0xb84a6a, 0x7aa85a][(i * 2 + n) % 5]);
      for (const u of [-0.9, 0, 0.9]) choca(...p(u, 0.1), 0.85);
    });
    // los tres mástiles: donde los marcó Juanpe, junto a la entrada a la playa de la caseta blanca
    [[-1293, 0xc23a33], [-1290.4, 0xf3f3ef], [-1287.8, 0x2f6fb5]].forEach(([x, col], i) => {
      const q = along(URB.pc, 0.5, -5).reduce((a, b) => Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a), y = groundH(q.x, q.z);
      palo(q.x, y, q.z, 0.07, 7.6, 0xf0f1f1, 0.045);
      for (let k = 0; k < 6; k++) pieza(new T.BoxGeometry(0.32, 1.1, 0.02), col, [q.x + 0.2 + k * 0.3, y + 6.9 - k * 0.035, q.z + 0.1 * Math.sin(k * 1.2 + i)], [0, -0.36 * Math.cos(k * 1.2 + i), 0]);
      choca(q.x, q.z, 0.18);
    });
  }

  function pon(canopy, hojaM) {
    suelos(CANET.baldosa, CANET.carril);
    edificio();
    plaza();
    juegos();
    paseo(canopy, hojaM);
    const M = MAT(0xffffff, 0.8, 0, { vertexColors: true, side: T.DoubleSide }), G = MAT(0xffffff, 0.12, 0.35, { vertexColors: true });
    const por = new Map();
    for (const [L, m] of [[TROZ, M], [VID, G]]) for (const p of L) {   // en trozos de 60 m, para dibujar solo lo que se ve
      const k = Math.floor(p[2][0] / 60) + (m === G ? 'v' : '');
      if (!por.has(k)) por.set(k, { m, l: [], x: Math.floor(p[2][0] / 60) * 60 + 30 });
      por.get(k).l.push(p);
    }
    for (const { m, l, x } of por.values()) {
      const o = new T.Mesh(mergeParts(l), m);
      o.castShadow = !IS_MOBILE && m === M;
      o.receiveShadow = true;
      cerca(o, x, 120, LEJOS);
    }
    TROZ.length = VID.length = 0;
  }
  // baldosa y carril: los dos materiales del paseo, que calles.js deja aquí para la calle peatonal
  return { dentro, suyo, libre, salida, siembra, pon, PALMAS, ADELFAS, AUTOS, eje, baldosa: null, carril: null };
})();
