'use strict';
// =====================================================================================
//  EL CENTRO DE CANET, medido sobre la foto aérea del IGN y mirando la calle: la rotonda grande de las palmeras, la chica del suelo verde,
//  la gasolinera con su tienda y sus lavaderos, el supermercado con sus marquesinas, las terrazas de los restaurantes, el hotel blanco
//  y la plaza vallada del templete. Ningún local lleva su nombre.
//
//  Va antes de plazas.js, que llama a pon(zona). Al cargar cambia lo que tierra.js y calles.js usan después: los árboles, los coches
//  aparcados, las tapias (sinTapia) y los edificios que aquí se hacen a mano (suyo). Las palmeras (PALMAS) las planta tierra.js.
//  En metros del mapa: u = x (hacia el sur) y o = z (hacia tierra) con el marco W.
// =====================================================================================
const CENTRO = (() => {
  const Y = 2.45, W = { o: [0, 0], t: [1, 0], n: [0, 1] };
  const marco = (a, b) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    return { o: a, t, n: [-t[1], t[0]], L };
  };
  const RND = (() => { let q = 4421; return () => (q = q * 16807 % 2147483647) / 2147483647; })(), elige = l => l[RND() * l.length | 0];
  const BLANCO = 0xf3f1ea, ROJO = 0xc8372b, GRIS = 0x9ba0a3, AZUL = 0x2a62b0;

  // =====================================================================================
  //  EL PLANO
  // =====================================================================================
  const GRANDE = [-1086.7, 494.7, 12.3], CHICA = [-1181.5, 335.7, 5.9];
  const GASOL = [[-1161.6, 435], [-1160, 404], [-1146, 402], [-1139.5, 402.5], [-1117.4, 432.6], [-1107, 460], [-1109.5, 474.5], [-1135, 472.5], [-1160, 469]];
  const GRAVA = [[-1117.5, 445], [-1112, 443], [-1107.4, 461], [-1109.8, 473.6], [-1114, 474], [-1116.5, 463]];
  const SUPER = [[-1296, 420], [-1238, 413], [-1229, 412], [-1226.6, 454], [-1281, 460], [-1293, 458]];
  const LOTE = [[-1228.4, 411], [-1185.5, 405.5], [-1181, 463.2], [-1211, 460.6], [-1226.6, 459.5]];
  const TIENDA = [[-1159, 407.6], [-1147.6, 407], [-1146.6, 434], [-1157.4, 434.6]];
  const PLAZA = [[-1292.6, 481], [-1289, 478.4], [-1270, 475.7], [-1240, 473.4], [-1226, 473.8], [-1200, 478.4], [-1161, 485.2], [-1158, 488], [-1163, 495],
    [-1180, 513], [-1205, 537], [-1236, 557], [-1262, 569], [-1286.8, 574], [-1288.4, 545], [-1291.6, 512]];
  const TEMPLETE = [-1229.7, 506.4], CASETA = [-1231.5, 476.4];
  const PEZ = marco([-1195, 373.5], [-1180, 359.5]);   // la sala cuadrada del tejado gris, girada
  const enPez = (u, o) => [PEZ.o[0] + PEZ.t[0] * u + PEZ.n[0] * o, PEZ.o[1] + PEZ.t[1] * u + PEZ.n[1] * o];
  const SALA = [[2.6, 2.6], [17.9, 2.6], [17.9, 16.9], [2.6, 16.9]].map(q => enPez(...q));
  const LADRILLO = [[-1200, 352.6], [-1181, 352], [-1171, 360.5], [-1154, 384], [-1173.5, 387], [-1189, 389], [-1200, 389]];
  const BLANCA = [[-1250, 358], [-1220.4, 354.4], [-1218.4, 404], [-1249.6, 407]], CLARA = [[-1219.4, 354.6], [-1202.6, 353], [-1202, 381.5], [-1218.6, 383]];
  const OSCURA = [[-1214, 383.6], [-1202, 382.6], [-1202, 400], [-1214, 401]];

  // ---- lo que ya había y aquí se hace de otra forma
  const suyo = (x, z) => x > -1251 && x < -1180 && z > 354 && z < 401 || x > -1352 && x < -1343 && z > 140 && z < 180;   // lo segundo, esquina.js
  const CAJAS = [[-1119, 438, -1103, 480], [-1251.5, 349, -1150, 404], [-1303, 409, -1282, 467], [-1166, 400, -1134, 406], [-1360, 103, -1337, 184]];
  const sinTapia = (x, z) => CAJAS.some(([a, b, c, d]) => x > a && x < c && z > b && z < d);
  for (const [a, b, c, d] of CAJAS) for (let x = a + 0.5; x < c; x++) for (let z = b + 0.5; z < d; z++) if (URB.cls(x, z) === 3) URB.inCell(x, z, 0);
  for (let j = Math.floor((354 - TERR.z0) / 2); j < (408 - TERR.z0) / 2; j++) for (let i = Math.floor((-1252 - TERR.x0) / 2); i < (-1166 - TERR.x0) / 2; i++) {
    const k = j * TERR.CX + i;
    if (TERR.C[k] === G_.BUILD) TERR.C[k] = G_.TOWN;
  }
  for (const P of [SUPER, TIENDA, SALA]) CASAS.tapa(P);
  // una pared o una valla: por ahí no se pasa
  const cierra = (a, b) => {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2);
    for (let i = 0; i <= n; i++) {
      const x = lerp(a[0], b[0], i / n), z = lerp(a[1], b[1], i / n);
      if (URB.cls(x, z) !== 1) URB.inCell(x, z, 3);
    }
  };
  // [desde, hasta, tipo]: v verja verde de la plaza, b bloque con barrotes del súper, c chapa, s seto, S seto alto, g valla baja, a azul,
  // m la de tablones blancos (se dibuja en terrazas)
  const VALLAS = [[[-1289, 478.8], [-1270, 476], 'v'], [[-1270, 476], [-1240, 473.7], 'v'], [[-1240, 473.7], [-1227, 474], 'v'], [[-1219, 475.2], [-1200, 478.7], 'v'],
    [[-1200, 478.7], [-1161, 485.5], 'v'], [[-1292, 483], [-1291.7, 506], 'v'], [[-1291.4, 514], [-1288.4, 545], 'v'], [[-1288.4, 545], [-1286.8, 573], 'v'],
    [[-1211, 461], [-1182, 463.6], 'b'], [[-1301, 426], [-1300, 459], 'c'], [[-1181, 463], [-1184.5, 408], 'b'],
    [[-1194, 352.6], [-1182, 352.2], 's'], [[-1182, 352.2], [-1171.5, 360.6], 's'], [[-1171.5, 360.6], [-1155.5, 383], 's'], [[-1201.2, 353.4], [-1201.2, 382], 'S'],
    [[-1218.4, 355], [-1207, 354], 'S'], [[-1219.4, 384], [-1218.6, 404], 'S'], [[-1112, 443], [-1107.4, 461], 'g'], [[-1107.4, 461], [-1109.8, 473.6], 'g'],
    [[-1109.8, 473.6], [-1122, 473.6], 'g'], [[-1250, 357.6], [-1223.4, 354.6], 'm'], [[-1250.4, 358], [-1250, 407], 'a']];
  for (const [a, b] of VALLAS) cierra(a, b);

  // =====================================================================================
  //  ÁRBOLES, PALMERAS Y COCHES
  // =====================================================================================
  const ARBOL = [[-1291, 484, 2.6], [-1290, 490, 2.4], [-1290, 499, 2.8], [-1290, 506, 2.2], [-1288.6, 519, 3], [-1289, 526, 2.6], [-1286.6, 536, 2.4], [-1285.6, 552, 3], [-1284, 563, 2.8],
    [-1282, 570, 2.6], [-1281, 480, 2], [-1262, 479, 2.4], [-1244, 477, 2], [-1218, 480, 4], [-1207, 480.6, 2], [-1199, 482.6, 2.6], [-1191, 484.6, 2.4], [-1182, 486, 2], [-1172, 489, 2],
    [-1283, 499, 1.7], [-1273, 498, 1.6], [-1253, 497, 1.6], [-1241, 505, 1.5], [-1281, 515, 1.5], [-1271, 518, 1.6], [-1262, 514, 1.4], [-1242, 514, 1.5], [-1281, 524, 2], [-1271, 523, 1.7],
    [-1262, 522, 1.6], [-1251, 521, 1.7], [-1241, 520, 1.8], [-1269, 532, 1.8], [-1248, 531, 1.6], [-1279, 542, 2.4], [-1270, 541, 2.1], [-1258, 541, 1.9], [-1251, 540, 2.4], [-1240, 538, 1.8],
    [-1247, 552, 1.6], [-1258, 566, 2.2], [-1250, 562, 2], [-1234, 553, 2.4], [-1224, 548.6, 2.8], [-1214, 541.6, 2.6], [-1208, 537.6, 2.2], [-1200, 531, 2.2], [-1192, 523, 2.6], [-1186, 518, 2.4],
    [-1174, 506, 2], [-1165, 496, 2], [-1226, 524, 3], [-1225, 529, 2.6], [-1212, 523, 2.6], [-1208, 522, 2.2], [-1214, 527, 2.2]];
  {   // en la misma lista que los demás: x y z por 4, y el radio por 20
    const a = ARBOL.flatMap(([x, z, r]) => [x * 4, z * 4, r * 20]), o = new Int16Array(TERR.T.length + a.length);
    o.set(TERR.T);
    o.set(a, TERR.T.length);
    TERR.T = o;
  }
  const PALMAS = [], SETOS = [];   // SETOS: matas que tierra.js pinta con sus hojas
  for (const [i, j] of [[-6.4, -4], [-3, -6.6], [1, -5.4], [4.6, -4.6], [-2.4, -1.6], [2.4, -1], [-5.6, 1.8], [-1, 2.4], [5.6, 1.4], [2.4, 4.6], [-3.4, 5.6]])
    PALMAS.push({ x: GRANDE[0] + i, z: GRANDE[1] + j, wash: true, h: 9.5 + 3 * RND(), fina: 1 });
  for (const [i, j] of [[-7, 4], [6.6, -1.8], [0.6, 7], [6, 5], [-0.6, -7.4]]) PALMAS.push({ x: GRANDE[0] + i, z: GRANDE[1] + j, wash: true, h: 2.2 + RND(), s: 0.55, fina: 1 });
  for (let x = -1288, i = 0; x < -1206; x += 7.5, i++) PALMAS.push({ x, z: 338.6 - (x + 1290) * 0.035, wash: i % 2 === 0, h: i % 2 ? 3.6 : 10 + 2 * RND(), s: i % 2 ? 0.95 : 0.8 });
  for (const [x, z] of [[-1179, 354.6], [-1173, 360.6], [-1168, 367], [-1163, 374], [-1158.6, 381], [-1187, 354.4]]) PALMAS.push({ x, z, wash: false, h: 5.5 + 2 * RND(), s: 0.85, fina: 1 });
  for (const [x, z] of [[-1114.6, 448], [-1112, 455], [-1112.4, 463], [-1111.8, 470]]) PALMAS.push({ x, z, wash: true, h: 3 + 1.6 * RND(), s: 0.7 });
  for (const [x, z] of [[-1242, 489], [-1234, 489], [-1271, 489], [-1213, 489.6], [-1192, 494], [-1189, 493.6], [-1229, 521]]) PALMAS.push({ x, z, wash: true, h: 2.6 + 1.4 * RND(), s: 0.7 });
  const coche = (x, z, h) => APARCA.AUTOS.push({ k: RND() < 0.5 ? 0 : RND() < 0.6 ? 1 : 2, c: RND() * 12 | 0, x, z, h: h + (RND() < 0.3 ? Math.PI : 0), l: 2.1, w: 0.88, n: 1 });
  const TECHOS = [[-1213, 417.6, 451.5, 11.4, BLANCO], [-1198.4, 417.2, 452, 11.4, 0xd9cdb8], [-1185.8, 414, 454, 6.6, BLANCO]];   // las marquesinas: [centro, z, z, ancho, color]
  for (const [x, a, b, w] of TECHOS) for (let z = a + 1.6; z < b - 1; z += 2.6) for (const s of w > 8 ? [-1, 1] : [0]) if (RND() < 0.62) coche(x + s * 2.75, z, s < 0 ? Math.PI : 0);
  for (const x of [-1184, -1176, -1161]) coche(x, 392, Math.PI / 2);
  for (const x of [-1135, -1129.4]) coche(x, 468, Math.PI / 2);

  // =====================================================================================
  //  PIEZAS
  // =====================================================================================
  function cartel(x, y, z, ry, w, h, dibuja, r = 260) {   // un rótulo pintado; ry = hacia dónde mira
    const A = w > h * 6 ? 2048 : 512, m = canvasTex(A, Math.max(64, Math.round(A * h / w)), dibuja);
    const o = new T.Mesh(new T.PlaneGeometry(w, h), MAT(0xffffff, 0.6, 0, { map: m, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
    o.position.set(x, y, z);
    o.rotation.y = ry;
    o.visible = false;
    world.add(o);
    URB.near.push([o, x, z, IS_MOBILE ? r * 0.6 : r]);
  }
  const letras = (txt, fondo, tinta, k = 0.62) => (c, w, h) => {
    c.fillStyle = fondo;
    c.fillRect(0, 0, w, h);
    c.fillStyle = tinta;
    c.font = `bold ${h * k | 0}px Arial`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(txt, w / 2, h * 0.54, w * 0.94);
  };
  const suelo = (P, dibuja, uv, sube = 0) => {
    const m = MAT(0xffffff, 0.92, 0, { map: canvasTex(512, 512, dibuja, { repeat: true }), envMapIntensity: 0.4, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
    APARCA.suelo(P, m, 4, sube, uv);
  };
  const grano = (c, a, n = 9000) => {
    for (let i = 0; i < n; i++) {
      c.fillStyle = `rgba(${i % 2 ? '255,255,255' : '0,0,0'},${(Math.random() * a).toFixed(3)})`;
      c.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
  };
  const liso = (col, a, n) => c => {
    c.fillStyle = col;
    c.fillRect(0, 0, 512, 512);
    grano(c, a, n);
  };
  const baldosa = (col, n, junta, a = 0.08) => c => {
    liso(col, a)(c);
    c.strokeStyle = junta;
    c.lineWidth = 2;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) c.strokeRect(i * 512 / n, j * 512 / n, 512 / n, 512 / n);
  };
  const raya = (Z, a, b, w = 0.1, c = 0xeeeeea) => {
    const e = marco(a, b);
    Z.caja(e, e.L / 2, 0, Y + 0.035, e.L, 0.012, w, c);
  };
  const muro = (Z, P, h, col, g = 0.3) => P.forEach((a, i) => {   // las paredes de una nave, por su contorno
    const e = marco(a, P[(i + 1) % P.length]);
    Z.caja(e, e.L / 2, 0, Y - 0.3, e.L + g, h + 0.3, g, col);
  });
  function techoFoto(P, y) {   // la azotea, con la foto aérea
    const t = clamp(Math.floor((P[0][0] - TERR.x0) / 1024), 0, 4), G = new Geo();
    for (const [x, z] of P) G.v(x, y, z, 0, 1, 0, (x - TERR.x0 - t * 1024) / 1024, 1 - (z - TERR.z0) / 1024);
    for (const f of T.ShapeUtils.triangulateShape(P.map(p => new T.Vector2(...p)), [])) G.i.push(f[0], f[2], f[1]);
    const o = new T.Mesh(G.build(), MAT(0xffffff, 0.95, 0, { map: TILES[t] }));
    o.receiveShadow = true;
    world.add(o);
  }
  const mata = (e, u, h, w) => SETOS.push({
    x: e.o[0] + e.t[0] * u, z: e.o[1] + e.t[1] * u, y: Y + h * 0.45, ry: RND() * 6, sx: w, sy: h * 0.62 * (0.92 + RND() * 0.16), sz: w, c: elige([0xd8e6b4, 0xcbdcaa, 0xbfd29e])
  });
  function valla(Z, a, b, tipo) {
    const e = marco(a, b), L = e.L, m = L / 2, n = Math.max(1, Math.round(L / 2.6));
    const barrotes = (y, h, c, paso) => {
      for (const q of [0.06, h - 0.08]) Z.caja(e, m, 0, y + q, L, 0.05, 0.05, c);
      for (let u = paso / 2; u < L; u += IS_MOBILE ? paso * 2 : paso) Z.caja(e, u, 0, y, IS_MOBILE ? 0.045 : 0.03, h, 0.03, c);
    };
    if (tipo === 'v') {
      Z.caja(e, m, 0, Y - 0.3, L, 1.15, 0.22, 0xb4aca0);
      barrotes(Y + 0.85, 1.35, 0x1d3d30, 0.22);
      for (let i = 0; i <= n; i++) Z.caja(e, L * i / n, 0, Y + 0.85, 0.08, 1.45, 0.08, 0x1d3d30);
    } else if (tipo === 'b') {
      Z.caja(e, m, 0, Y - 0.3, L, 1.1, 0.25, 0xe5dfd0);
      barrotes(Y + 0.8, 1.2, 0xc3c7c8, 0.2);
    } else if (tipo === 'c') {
      Z.caja(e, m, 0, Y - 0.3, L, 1.2, 0.25, 0xe9dcbf);
      Z.caja(e, m, 0, Y + 0.9, L, 1.6, 0.05, 0xc2cdd0);
      for (let i = 0; i <= n; i++) Z.caja(e, L * i / n, 0.06, Y + 0.9, 0.09, 1.7, 0.09, 0x7d8c94);
    } else if (tipo === 's' || tipo === 'S') {
      const h = tipo === 's' ? 1 : 2.1;
      Z.caja(e, m, 0, Y - 0.1, L, h * 0.9, 0.5, 0x2c3f1f);   // el corazón oscuro, para que no se vea al otro lado
      for (let u = 0.3; u < L; u += 0.8) mata(e, u, h, 0.62);
    } else if (tipo === 'g') barrotes(Y, 1.05, 0xa9afb1, 0.3);
    else if (tipo === 'a') for (let u = 0.1; u < L; u += 0.2) Z.caja(e, u, 0, Y - 0.1, 0.185, 2.1 + RND() * 0.07, 0.05, RND() < 0.5 ? AZUL : 0x3a72bd);
  }
  function farola(Z, x, z, h = 8) {
    Z.palo(W, x, z, Y, 0.06, h, GRIS, 0.1);
    for (const s of [-1, 1]) {
      Z.caja(W, x + s * 0.55, z, Y + h - 0.1, 1.1, 0.06, 0.06, GRIS);
      Z.caja(W, x + s * 1.1, z, Y + h - 0.16, 0.6, 0.12, 0.28, 0xd8dadb);
    }
    OBST.push([x, z, 0.16]);
  }

  // =====================================================================================
  //  LAS DOS ROTONDAS
  // =====================================================================================
  function rotondas(zona) {
    const VERDE = ['#8aa587', '#7f9c7e', '#94ad8e', '#87a18a', '#7a9678'], NB = [0x2b2d30, 0xefede6];
    const Z = zona(GRANDE[0], GRANDE[1]), y = ROTONDAS.disco(GRANDE, r => r > 8.4 ? 0.17 : 0.17 + 0.5 * Math.cos(r / 8.4 * Math.PI / 2), (c, circ) => {
      circ(12.3, '#6d866c');
      ROTONDAS.trozos(c, 12.3, 0.55, r => r > 8.2 && elige(VERDE));
      circ(8.4, '#a79c8e');
      ROTONDAS.cantos(c, 0, 8.4, IS_MOBILE ? 5000 : 14000, 0.07, ['#b9ae9f', '#968a7c', '#cbc2b5', '#857a6e', '#aea597']);
    });
    ROTONDAS.bordillo(Z, GRANDE, y, 60, NB);
    ROTONDAS.senales(Z, GRANDE, 9.6, y + 0.15, [0.2, 1.8, 3.4, 5]);
    ROTONDAS.cierra(GRANDE, 1.6);
    const Q = zona(CHICA[0], CHICA[1]), q = ROTONDAS.disco(CHICA, r => 0.17 + 0.16 * Math.cos(r / 5.9 * Math.PI / 2), (c, circ) => {
      circ(5.9, '#7d9477');
      ROTONDAS.trozos(c, 5.9, 0.42, () => elige(VERDE));
    });
    ROTONDAS.bordillo(Q, CHICA, q, 34, NB);
    ROTONDAS.senales(Q, CHICA, 3.4, q + 0.2, [0.6, 2.4, 4.4]);
    ROTONDAS.cierra(CHICA, 1.2);
    Q.palo(W, CHICA[0], CHICA[1], q, 0.07, 8.5, GRIS, 0.11);
  }

  // =====================================================================================
  //  LA GASOLINERA
  // =====================================================================================
  function gasolinera(zona) {
    const Z = zona(-1137, 440, IS_MOBILE ? 230 : 380), e = marco([-1139.5, 419], [-1137.5, 450.5]), L = e.L, A = -12.2, H = 5.1;
    suelo(GASOL, baldosa('#c9c3b6', 2, 'rgba(90,84,74,.35)', 0.1), 8);
    suelo(GRAVA, liso('#e2dccd', 0.35, 26000), 3, 0.02);
    // la marquesina: el techo, la franja de colores y las columnas
    Z.caja(e, L / 2, A / 2, Y + H, L, 0.9, -A, 0xe9e8e3);
    const franja = (f, l, o) => {
      for (const [a, b, c] of [[0, 0.3, ROJO], [0.3, 0.47, BLANCO], [0.47, 0.53, ROJO], [0.53, 0.7, BLANCO], [0.7, 0.86, 0x2f7048], [0.86, 1, ROJO]])
        Z.caja(f, l * (a + b) / 2, o, Y + H - 0.08, l * (b - a) + 0.01, 1.08, 0.1, c);
    };
    const en = (u, o) => [e.o[0] + e.t[0] * u + e.n[0] * o, e.o[1] + e.t[1] * u + e.n[1] * o];
    franja(e, L, 0);
    franja(e, L, A);
    for (const u of [0, L]) franja(marco(en(u, 0), en(u, A)), -A, 0);
    for (const u of [4, 12, 20, 28]) {
      Z.caja(e, u, A / 2, Y - 0.05, 1.3, 0.2, 7.6, 0xd2cdc2);   // la isleta
      for (const o of [-3.2, -9]) {
        Z.caja(e, u, o, Y, 0.42, H, 0.42, BLANCO);
        Z.caja(e, u, o, Y, 0.46, 1.5, 0.46, ROJO);
        OBST.push([...en(u, o), 0.4]);
      }
      for (const o of [-4.9, -7.3]) {   // los surtidores, con sus mangueras
        Z.caja(e, u, o, Y + 0.15, 0.55, 1.75, 0.95, 0xf1efe9);
        Z.caja(e, u, o, Y + 1.9, 0.6, 0.35, 1, ROJO);
        for (const s of [-1, 1]) {
          Z.caja(e, u + s * 0.29, o, Y + 1.25, 0.02, 0.45, 0.62, 0x20272c);
          for (const [q, c] of [[-0.3, 0x2f7048], [0, 0x1d1f22], [0.3, 0xd9a521]]) Z.caja(e, u + s * 0.32, o + q, Y + 0.72, 0.07, 0.3, 0.09, c);
        }
        OBST.push([...en(u, o), 0.62]);
      }
    }
    Z.caja(W, -1143.2, 426.4, Y + H, 7.6, 0.9, 13, 0xe9e8e3);   // el ala que llega hasta la tienda
    // la tienda: dos plantas blancas, ventanas corridas arriba y escaparate con paneles rojos abajo
    muro(Z, TIENDA, 6.6, BLANCO);
    techoFoto(TIENDA, Y + 5.9);
    for (const f of [marco(TIENDA[1], TIENDA[2]), marco(TIENDA[2], TIENDA[3])]) {
      const l = f.L;
      Z.caja(f, l / 2, -0.17, Y + 4.2, l * 0.86, 1.05, 0.06, 0x2b3942);
      for (let u = l * 0.07; u < l * 0.94; u += 1.9) Z.caja(f, u, -0.2, Y + 4.2, 0.09, 1.05, 0.06, BLANCO);
      Z.caja(f, l / 2, -0.17, Y + 0.1, l * 0.8, 2.5, 0.06, 0x2b3942);
      for (let u = l * 0.1; u < l * 0.92; u += 2.4) Z.caja(f, u, -0.21, Y + 0.1, 0.1, 2.5, 0.08, 0xd9dbdc);
      Z.caja(f, l / 2, -0.3, Y + 2.7, l * 0.84, 0.75, 0.3, ROJO);
    }
    cartel(-1146.6, Y + 3.08, 421, Math.PI / 2 + 0.037, 6, 0.6, letras('TIENDA · CAFÉ', '#c8372b', '#ffffff'));
    // los lavaderos: marco rojo, cristal y techo en arcos
    for (const [x, z, w, l, c] of [[-1159, 449.5, 6, 14, 0xdfe6e6], [-1146.8, 449.6, 7.4, 16.6, BLANCO]]) {
      for (const s of [-1, 1]) {
        for (let i = 0; i < 3; i++) Z.caja(W, x + s * w / 2, z - l / 2 + l * i / 2, Y, 0.28, 3.3, 0.28, ROJO);
        Z.caja(W, x + s * w / 2, z, Y, 0.06, 2.5, l, 0xa9bcc2);
        Z.caja(W, x, z + s * l / 2, Y + 2.9, w + 0.3, 0.7, 0.3, ROJO);
        cierra([x + s * w / 2, z - l / 2], [x + s * w / 2, z + l / 2]);
      }
      for (let i = 0; i < 3; i++) {   // medio tubo tumbado, aplastado, a lo ancho
        const G = new T.CylinderGeometry(l / 6 - 0.1, l / 6 - 0.1, w, 14, 1, false, 0, Math.PI);
        G.rotateZ(Math.PI / 2);
        G.scale(1, 0.45, 1);
        Z.M.push([G, c, [x, Y + 3.3, z + (i - 1) * l / 3]]);
      }
    }
    cartel(-1146.8, Y + 3.25, 458.07, 0, 5, 0.55, letras('LAVADO', '#c8372b', '#ffffff'));
    // el poste de los precios
    Z.caja(W, -1111.6, 476.2, Y, 0.35, 5.6, 1.5, 0xe9e8e3);
    Z.caja(W, -1111.6, 476.2, Y + 4.9, 0.4, 0.75, 1.56, ROJO);
    for (const s of [-1, 1]) cartel(-1111.6 + s * 0.19, Y + 3.4, 476.2, s * Math.PI / 2, 1.3, 2.5, (c, w, h) => {
      c.fillStyle = '#14181b';
      c.fillRect(0, 0, w, h);
      c.font = `bold ${h * 0.13 | 0}px Arial`;
      c.textBaseline = 'middle';
      [['95', '1,49'], ['98', '1,64'], ['DIÉSEL', '1,42'], ['GAS', '0,97']].forEach(([a, b], i) => {
        c.fillStyle = '#f2f2ee';
        c.fillText(a, w * 0.05, h * (0.14 + i * 0.24), w * 0.45);
        c.fillStyle = '#ffd45a';
        c.fillText(b, w * 0.55, h * (0.14 + i * 0.24), w * 0.42);
      });
    });
    OBST.push([-1111.6, 476.2, 0.7]);
    for (let i = 0; i < 6; i++) raya(Z, [-1140 + i * 2.7, 465.6], [-1139.6 + i * 2.7, 470.8]);
    // los contenedores de la acera
    [0xe0b020, 0xe0b020, 0x55585c, 0x55585c, 0x55585c, 0x55585c, 0x2559a8, 0x2559a8, 0x3c8a4c, 0x3c8a4c].forEach((c, i) => {
      const x = -1132.6 + i * 1.02, z = 409.6 + i * 1.32;
      Z.palo(W, x, z, Y, 0.62, 0.95, c, 0.72, 12);
      Z.M.push([new T.SphereGeometry(0.62, 12, 7, 0, TAU, 0, Math.PI / 2), c, [x, Y + 0.95, z], [0, 0, 0], [1, 0.75, 1]]);
      Z.M.push([new T.CylinderGeometry(0.15, 0.15, 0.1, 10), 0x15171a, [x + 0.5, Y + 1.12, z - 0.3], [0, 0.6, Math.PI / 2 - 0.35]]);
      OBST.push([x, z, 0.72]);
    });
    farola(Z, -1115, 458);
    farola(Z, -1128, 471);
  }

  // =====================================================================================
  //  EL SUPERMERCADO y su parking
  // =====================================================================================
  function supermercado(zona) {
    const Z = zona(-1250, 436, IS_MOBILE ? 240 : 400), Q = zona(-1199, 436), H = 6.6;
    suelo(LOTE, liso('#8d8b87', 0.14, 20000), 7);
    muro(Z, SUPER, H, 0xf0e8d6);
    techoFoto(SUPER, Y + H - 0.9);   // en la azotea también se aparca
    const S1 = marco(SUPER[2], SUPER[3]), S2 = marco(SUPER[3], SUPER[4]);
    for (const f of [S1, S2]) {
      Z.caja(f, f.L / 2, -0.17, Y + 3.5, f.L, 0.22, 0.06, 0xe07a2c);
      Z.caja(f, f.L / 2, -0.17, Y - 0.1, f.L, 0.7, 0.06, 0xa7a9a8);
    }
    for (let u = 3; u < S2.L; u += 5.4) Z.caja(S2, u, -0.18, Y + 4.3, 3.4, 0.9, 0.05, 0x3b4a53);
    // la entrada: la torre gris inclinada en la esquina, el cristal y su visera
    Z.caja(S1, S1.L - 3.2, -0.9, Y, 5.2, 9.6, 0.9, 0xb4b8ba);
    cartel(-1225.38, Y + 7.6, 450.8, Math.PI / 2 + 0.057, 4.6, 1.3, letras('SÚPER', '#b4b8ba', '#e2622a', 0.8));
    Z.caja(S1, S1.L - 12, -0.2, Y, 11, 3, 0.1, 0x2a3841);
    for (let u = 0; u <= 5; u++) Z.caja(S1, S1.L - 17.5 + u * 2.2, -0.27, Y, 0.1, 3, 0.1, 0xd9dbdc);
    Z.caja(S1, S1.L - 12, -1.4, Y + 3, 12.4, 0.28, 2.6, 0xe07a2c);
    cartel(-1227.68, Y + 4.7, 431, Math.PI / 2 + 0.057, 9, 0.9, letras('SUPERMERCADO', '#f0e8d6', '#e2622a', 0.8));
    cartel(-1240, Y + 2.2, 455.75, 0.11, 8, 0.8, letras('P  APARCAMIENTO CLIENTES', '#2559a8', '#ffffff'));
    Z.caja(S2, 13.4, -0.18, Y, 6, 1.7, 0.06, 0x23292d);
    // el lado de la calle: el muro ciego de bloque y el cobertizo blanco
    Z.caja(W, -1297.6, 441.5, Y + 3.1, 6.4, 0.2, 29, BLANCO);
    for (let z = 428; z < 457; z += 7) Z.caja(W, -1300.2, z, Y, 0.14, 3.1, 0.14, 0xc9ccca);
    // las marquesinas de los coches
    for (const [x, a, b, w, c] of TECHOS) {
      const l = b - a, m = (a + b) / 2;
      Q.caja(W, x, m, Y + 2.75, w, 0.12, l, c);
      for (const s of [-1, 1]) {
        Q.caja(W, x + s * w / 2, m, Y + 2.62, 0.1, 0.42, l + 0.1, ROJO);
        Q.caja(W, x, m + s * l / 2, Y + 2.62, w, 0.42, 0.1, ROJO);
      }
      for (let z = a + 3; z < b; z += 7) {
        Q.caja(W, x, z, Y, 0.18, 2.75, 0.18, 0xd2d4d3);
        Q.caja(W, x, z, Y + 2.6, w * 0.9, 0.14, 0.12, 0xd2d4d3);
        OBST.push([x, z, 0.25]);
      }
      const v = w > 8 ? 5 : 2.4;
      for (let z = a + 0.3; z < b; z += 2.6) raya(Q, [x - v, z], [x + v, z]);
    }
    for (let i = 0; i < 8; i++) Q.caja(W, -1223.2, 434 + i * 1.15, Y + 0.035, 3.2, 0.012, 0.55, 0xeeeeea);   // el paso de peatones de la puerta
    for (let i = 0; i < 9; i++) {   // los carros
      Q.caja(W, -1224.8, 424 + i * 0.32, Y + 0.45, 0.55, 0.5, 0.75, 0xb9bfc2);
      Q.caja(W, -1224.8, 424 + i * 0.32, Y + 0.98, 0.58, 0.05, 0.05, 0xe07a2c);
    }
    OBST.push([-1224.8, 424.4, 0.6], [-1224.8, 425.6, 0.6], [-1224.8, 426.6, 0.6]);
    farola(Q, -1206, 456);
    farola(Q, -1191, 410);
  }

  // =====================================================================================
  //  LAS TERRAZAS
  // =====================================================================================
  const tablas = (col, encima) => (c, w, h) => {   // tablones blancos echados, con lo que lleven pintado encima
    c.fillStyle = col;
    c.fillRect(0, 0, w, h);
    const n = 11;
    for (let i = 0; i < n; i++) {
      for (let x = 0; x < w; x += 190) {
        c.fillStyle = `rgba(120,105,85,${(0.03 + Math.random() * 0.12).toFixed(3)})`;
        c.fillRect(x + (i % 2) * 95, i * h / n, 188, h / n);
      }
      c.fillStyle = 'rgba(60,52,44,.55)';
      c.fillRect(0, i * h / n, w, 1.6);
    }
    if (encima) encima(c, w, h);
  };
  const mural = (c, w, h) => {   // el rótulo azul, la ventana de servir y la carta
    c.fillStyle = '#2f6fae';
    c.font = `italic bold ${h * 0.42 | 0}px Georgia`;
    c.textAlign = 'center';
    c.fillText('Restaurante', w * 0.7, h * 0.6);
    c.fillRect(w * 0.55, h * 0.72, w * 0.3, 4);
    c.fillStyle = '#2a62b0';
    c.fillRect(w * 0.17, h * 0.2, w * 0.2, h * 0.42);
    c.fillStyle = '#26323a';
    c.fillRect(w * 0.215, h * 0.25, w * 0.11, h * 0.32);
    c.fillStyle = '#dfe6ea';
    c.fillRect(w * 0.03, h * 0.08, w * 0.06, h * 0.8);
    c.fillStyle = '#7d93a5';
    for (let i = 0; i < 12; i++) c.fillRect(w * 0.036, h * (0.14 + i * 0.058), w * (0.03 + 0.009 * (i * 7 % 3)), 3);
  };
  function terrazas(zona) {
    const Z = zona(-1234, 378), Q = zona(-1192, 374);
    // ---- el restaurante blanco y azul: por fuera, tablones con su ventana azul; dentro, la pérgola, la barra y las mesas
    suelo(BLANCA, baldosa('#e4dccb', 4, 'rgba(120,105,85,.3)'), 4);
    const e = marco([-1250, 357.6], [-1223.4, 354.6]), g = -Math.atan2(e.t[1], e.t[0]), mx = -1236.7, mz = 356.1;
    Z.caja(e, e.L / 2, 0, Y - 0.2, e.L, 2.4, 0.08, 0xe9e4d8);
    for (const s of [1, -1]) cartel(mx - e.n[0] * s * 0.06, Y + 1.05, mz - e.n[1] * s * 0.06, g + (s > 0 ? Math.PI : 0), e.L, 2.3, tablas('#ece7db', s > 0 && mural));
    Z.carpa(W, -1241.5, -1222.4, 357.6, 368, Y, 3, BLANCO, BLANCO, 0xe5e3dc, 4.6);
    for (let u = -1241; u < -1223; u += 0.35) Z.caja(W, u, 368.1, Y + 1.9, 0.06, 0.95, 0.03, 0xb98a5a);   // la persiana de cañas
    Z.carpa(W, -1248.6, -1240, 366, 381, Y, 2.8, BLANCO, BLANCO, 0xe5e3dc, 4.3);
    Z.caja(W, -1243.8, 399.6, Y - 0.2, 11, 3.4, 11.6, BLANCO);
    CASAS.tapa([[-1249.3, 393.8], [-1238.3, 393.8], [-1238.3, 405.4], [-1249.3, 405.4]]);
    Z.caja(W, -1238.1, 398, Y + 1, 0.3, 1.5, 6, 0x2a3841);
    Z.caja(W, -1236.6, 398, Y, 0.7, 1.1, 7, AZUL);
    Z.caja(W, -1236.6, 398, Y + 1.1, 0.95, 0.07, 7.2, 0xd8b98a);
    for (let i = 0; i < 7; i++) OBST.push([-1236.6, 395 + i, 0.6]);
    for (const x of [-1238.6, -1233.4, -1228.2]) for (const z of [360.6, 364.8]) Z.mesa(W, x, z, Y, 0xf2efe6, AZUL, 0.4);
    for (const x of [-1236, -1230.4, -1224.8]) for (const z of [372.4, 377.2]) {
      Z.mesa(W, x, z, Y, 0xf2efe6, 0xe9e5dc, 0.35);
      Z.sombrilla(W, x + 0.6, z + 0.6, Y, BLANCO, 1.8);
    }
    for (const x of [-1232.6, -1227.4, -1222.6]) for (const z of [384, 389, 394, 399]) Z.mesa(W, x, z, Y, 0xd8b98a, z % 2 ? AZUL : 0xf0ede5, 0.3);
    cartel(-1237.92, Y + 2.85, 398, Math.PI / 2, 5, 0.5, letras('COCINA', '#2a62b0', '#ffffff'));
    // ---- la terraza clara de al lado, con su barra y sus mesas de esparto
    suelo(CLARA, liso('#ece4d4', 0.25, 22000), 3);
    Z.carpa(W, -1206.6, -1202.4, 362, 372.6, Y, 2.7, 0xf2ede0, 0xb98a5a, 0xb98a5a, 3.5);
    Z.caja(W, -1205.8, 367.2, Y, 0.7, 1.1, 8, 0xb98a5a);
    Z.caja(W, -1205.8, 367.2, Y + 1.1, 0.95, 0.07, 8.2, 0xefe9dc);
    for (let i = 0; i < 9; i++) OBST.push([-1205.8, 363.4 + i, 0.55]);
    for (let i = 0; i < 6; i++) Z.palo(W, -1207.1, 364 + i * 1.3, Y, 0.18, 0.75, 0x8a6a4c, 0.14, 10);
    for (const [x, z] of [[-1215, 361], [-1211, 361], [-1215, 367], [-1211, 367], [-1215, 373.4], [-1211, 373.4], [-1215, 379], [-1210, 379]]) {
      Z.mesa(W, x, z, Y, 0xe9dcc2, 0xcdb48c, 0.4);
      if (z !== 367 && x < -1212) Z.sombrilla(W, x + 0.6, z + 0.6, Y, 0xe9dcc2, 1.7);
    }
    cartel(-1206.75, Y + 2.72, 367.2, -Math.PI / 2, 3.6, 0.45, letras('HELADOS', '#f7f3e8', '#c0506a'));
    // ---- la de madera, debajo de su pérgola
    suelo(OSCURA, baldosa('#8b7a66', 6, 'rgba(40,30,22,.4)', 0.14), 3);
    Z.carpa(W, -1213, -1203.4, 385.4, 398.6, Y, 2.8, 0x7a5a3e, 0x5f4631, 0x5f4631, 4.8);
    for (const x of [-1211.4, -1208.2, -1205]) for (const z of [387.4, 391, 394.6]) Z.mesa(W, x, z, Y, 0x4b3626, 0x2f2620, 0.3);

    // ---- el restaurante cuadrado del tejado gris
    suelo(LADRILLO, baldosa('#9a7565', 8, 'rgba(70,34,26,.45)', 0.12), 3);
    const sq = Math.SQRT1_2, c0 = enPez(10.25, 9.75), giro = -Math.atan2(PEZ.t[1], PEZ.t[0]);
    Q.caja(PEZ, 10.25, 9.75, Y + 3.1, 20.8, 0.42, 19.8, 0xd9c7a2);
    Q.M.push([new T.CylinderGeometry(1.7 * sq, 20.6 * sq, 2.7, 4, 1), 0x59636b, [c0[0], Y + 4.87, c0[1]], [0, giro + Math.PI / 4, 0]]);
    Q.caja(PEZ, 10.25, 9.75, Y + 6.2, 1.9, 0.7, 1.9, 0xc9c4b8);
    SALA.forEach((a, i) => {   // cristaleras con pilares negros
      const f = marco(a, SALA[(i + 1) % 4]);
      Q.caja(f, f.L / 2, 0, Y - 0.2, f.L, 0.65, 0.24, 0x1c1d1f);
      Q.caja(f, f.L / 2, 0, Y + 0.45, f.L, 2.1, 0.08, 0x33454f);
      Q.caja(f, f.L / 2, 0, Y + 2.5, f.L, 0.65, 0.24, 0x1c1d1f);
      for (let k = 0; k <= 5; k++) Q.caja(f, f.L * k / 5, 0, Y, 0.2, 3.1, 0.26, 0x1c1d1f);
    });
    Q.carpa(W, -1199.4, -1191.6, 377.4, 385, Y, 2.6, 0xa8493a, 0x6b4a34, 0x6b4a34, 3.9);
    for (const [x, z] of [[-1197.4, 379.4], [-1193.6, 379.4], [-1197.4, 383], [-1193.6, 383], [-1198, 357.6], [-1194.6, 357.6], [-1191.2, 357.6], [-1198, 361.4], [-1194.6, 361.4], [-1191.2, 361.4],
      [-1198, 365.2], [-1194.6, 365.2], [-1198, 369], [-1172, 369.4], [-1168.6, 374], [-1165, 379], [-1169.4, 380.6]]) Q.mesa(W, x, z, Y, 0x3a2c22, 0x24211f, 0.35);
    for (const [x, z] of [[-1196.3, 359.5], [-1192.8, 363.3], [-1170.3, 371.7], [-1167, 377]]) Q.sombrilla(W, x, z, Y, 0xd9d3c4, 1.7);
    for (let u = 0; u < 2.2; u += 0.12) Q.caja(W, -1197.8, 353.2 + u, Y, 0.05, 1.5, 0.09, 0x9a8a74);   // la portilla de cañas, abierta
    Q.palo(W, -1194.4, 352.2, Y, 0.06, 2.9, 0x6b5136);
    Q.M.push([new T.CylinderGeometry(0.75, 0.75, 0.08, 28), 0x2f7f8f, [-1194.4, Y + 3.1, 352.1], [Math.PI / 2, 0, 0]]);
    cartel(-1194.4, Y + 3.1, 352.04, Math.PI, 1.1, 0.4, letras('PESCADO', '#2f7f8f', '#ffffff', 0.7));
    // el poste alto de la esquina
    Q.palo(W, -1174.4, 356.4, Y, 0.16, 9, 0xd9c7a2, 0.2, 10);
    Q.caja(W, -1174.4, 356.4, Y + 8.2, 0.35, 2.4, 3.4, 0x23262a);
    for (const s of [-1, 1]) cartel(-1174.4 + s * 0.19, Y + 9.4, 356.4, s * Math.PI / 2, 3.2, 1.6, letras('CANET', '#23262a', '#e2453a', 0.5));
    OBST.push([-1174.4, 356.4, 0.3]);
    // el aparcamiento de detrás
    suelo([[-1189, 389.6], [-1152, 387.4], [-1151, 397.6], [-1188.6, 399]], liso('#7d7c7a', 0.14, 20000), 7);
    for (let x = -1187; x < -1156; x += 2.7) raya(Q, [x, 389.8], [x, 394.6]);
    // el tejado rojo largo del jardín de la piscina
    Z.carpa(W, -1262, -1253.4, 363.4, 392.8, Y, 2.9, 0xa34a42, 0xe5e3dc, 0xe5e3dc, 4.3);
    farola(Q, -1160, 396);
  }

  // =====================================================================================
  //  LA PLAZA: baldosa rosa, parterres con seto, el templete, los bancos y las farolas
  // =====================================================================================
  function plaza(zona) {
    const Z = zona(-1230, 505), Q = zona(-1268, 520), S = x => x < -1250 ? Q : Z;
    suelo(PLAZA, c => {   // adoquín rosado con sus tiras claras
      c.fillStyle = '#b89a8c';
      c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 32; i++) for (let j = 0; j < 16; j++) {
        const k = 0.93 + Math.random() * 0.14;
        c.fillStyle = `rgb(${184 * k | 0},${154 * k | 0},${140 * k | 0})`;
        c.fillRect(i * 16 + (j % 2) * 8, j * 32, 15, 31);
      }
      grano(c, 0.08);
      c.fillStyle = 'rgba(214,204,190,.8)';
      c.fillRect(0, 0, 512, 14);
      c.fillRect(0, 0, 14, 512);
    }, 8);
    const [tx, tz] = TEMPLETE, R8 = 4.6, G8 = [0, Math.PI / 8, 0];
    for (let i = 0; i < 8; i++) {
      const a = (i + 0.5) / 8 * TAU, x = tx + Math.cos(a) * R8, z = tz + Math.sin(a) * R8;
      Z.palo(W, x, z, Y, 0.13, 3.3, 0x6b4a34, 0.15, 8);
      OBST.push([x, z, 0.22]);
    }
    Z.M.push([new T.CylinderGeometry(R8 + 0.9, R8 + 1, 0.22, 8), 0xc3b5a2, [tx, Y + 0.06, tz], G8]);
    Z.M.push([new T.CylinderGeometry(R8 + 0.75, R8 + 0.75, 0.25, 8), 0x5a3d2b, [tx, Y + 3.35, tz], G8]);
    Z.M.push([new T.ConeGeometry(R8 + 1.1, 1.9, 8), 0x8a5a46, [tx, Y + 4.4, tz], G8]);
    Z.M.push([new T.SphereGeometry(0.2, 10, 8), 0x5a3d2b, [tx, Y + 5.4, tz]]);
    // la caseta blanca del tejado pardo
    const [cx, cz] = CASETA;
    Z.caja(W, cx, cz, Y - 0.2, 8.4, 2.9, 4.6, BLANCO);
    Z.caja(W, cx, cz, Y + 2.7, 9.2, 0.22, 5.4, 0x8a5a46);
    Z.caja(W, cx, cz + 2.32, Y, 1.1, 2.1, 0.06, 0x4d6b7a);
    CASAS.tapa([[cx - 4.2, cz - 2.3], [cx + 4.2, cz - 2.3], [cx + 4.2, cz + 2.3], [cx - 4.2, cz + 2.3]]);
    for (let i = 0; i < 11; i++) {   // el banco en curva de delante del templete
      const a = -1.95 + i * 0.075, x = tx - 1.8 + Math.cos(a) * 15.5, z = tz + 2.5 + Math.sin(a) * 15.5;
      Z.M.push([new T.BoxGeometry(1.25, 0.5, 0.7), 0xb9a896, [x, Y + 0.25, z], [0, -a - Math.PI / 2, 0]]);
      OBST.push([x, z, 0.5]);
    }
    const PARTERRE = [[[-1286, 493], [-1284, 489], [-1275, 488], [-1274, 490], [-1279, 493]], [[-1269, 491], [-1268, 487], [-1255, 486], [-1257, 490], [-1263, 488.5]],
      [[-1249, 486], [-1230, 488], [-1236, 490], [-1241, 490.6], [-1249, 493], [-1247, 489]], [[-1221.5, 486.5], [-1209, 489], [-1209.5, 491.5], [-1220, 489.5]],
      [[-1208, 490.5], [-1195, 493], [-1187, 491], [-1187.5, 495], [-1194, 495], [-1207, 493]], [[-1184, 490], [-1182, 494], [-1172, 495.5], [-1167, 491.5], [-1170, 497], [-1184, 496]],
      [[-1231, 519], [-1222, 518], [-1221, 529], [-1227, 533.5], [-1230, 527]], [[-1218, 520], [-1202, 520], [-1211, 530], [-1218, 525]]];
    for (const [k, P] of PARTERRE.entries()) {
      suelo(P, liso(k > 5 ? '#6d7f45' : '#9a8a68', 0.3, 20000), 3, 0.03);
      P.forEach((a, i) => {
        const e = marco(a, P[(i + 1) % P.length]);
        for (let u = 0.3; u < e.L; u += 0.75) mata(e, u, 0.55, 0.45);
        for (let u = 0.5; u < e.L; u += 1) OBST.push([e.o[0] + e.t[0] * u, e.o[1] + e.t[1] * u, 0.3]);
      });
    }
    // bancos blancos, donde se ven en la foto
    for (const [x, z] of [[-1213, 500], [-1208.6, 500.8], [-1203, 501.6], [-1195.6, 503.4], [-1213, 510.4], [-1208.4, 511.6], [-1203.6, 512.6], [-1262, 489.4], [-1262, 512.4], [-1242, 510], [-1239.6, 495.6],
      [-1272, 505.4], [-1270, 535.6], [-1259, 528.4], [-1249.4, 533.6], [-1239.6, 532], [-1260, 557.6], [-1233.4, 543.4], [-1188, 509.4]]) {
      S(x).caja(W, x, z, Y + 0.38, 1.9, 0.09, 0.5, BLANCO);
      for (const s of [-0.7, 0.7]) S(x).caja(W, x + s, z, Y, 0.14, 0.4, 0.42, 0xd8d5cc);
      OBST.push([x, z, 0.55]);
    }
    for (const [x, z] of [[-1262, 494], [-1279.6, 511], [-1239.6, 489.6], [-1218, 499], [-1204, 506], [-1239.4, 529], [-1278.6, 547], [-1258, 543], [-1234, 545], [-1201, 520.6], [-1276, 562], [-1187, 488.6]])
      farola(S(x), x, z, 7);
  }

  // la acera sin pintar entre la calle y los locales, donde solo había tierra: va por debajo de todo lo demás
  const HUECOS = [[[-1251, 351], [-1201, 348], [-1183, 348], [-1169, 356], [-1149, 383], [-1149, 404], [-1202, 405], [-1251, 409]],
    [[-1162, 402], [-1139, 398], [-1113, 430], [-1102, 458], [-1104, 479], [-1122, 480], [-1162, 474]], [[-1302, 418], [-1228, 408], [-1183, 404], [-1180, 467], [-1212, 465], [-1302, 466]]];
  function pon(zona) {
    for (const P of HUECOS) suelo(P, baldosa('#b9b2a6', 6, 'rgba(90,84,76,.4)', 0.1), 3, -0.03);
    rotondas(zona);
    gasolinera(zona);
    supermercado(zona);
    terrazas(zona);
    plaza(zona);
    const V = {};
    for (const [a, b, t] of VALLAS) valla(V[Math.round(a[0] / 60) + '|' + Math.round(a[1] / 60)] ||= zona(a[0], a[1]), a, b, t);
    cartel(-1207.6, Y + 13.4, 334.4, 0.9, 9, 1.6, letras('HOTEL', '#f3f1ea', '#5a6b7a', 0.85), 420);
  }
  return { suyo, sinTapia, PALMAS, SETOS, pon, marco, cartel, letras, suelo, baldosa, cierra };
})();
