'use strict';
// =====================================================================================
//  LA AVENIDA y lo que rodea a los dos parkings: el bar azul de la esquina, la casa salmón con su tapia, el edificio blanco,
//  las casas bajas, el mural, el parque de la fuente, las vallas del tenis y cómo es cada finca (FIN, por su número en tierra.js).
//  Todo hecho aquí, sin fotos ni nombres de verdad. Va antes de tierra.js: ella pregunta por FIN y libre(), y llama a pon().
// =====================================================================================
const AVENIDA = (() => {
  // cada finca: pared, color de las barandillas, toldos (dos colores alternos), cuántos de cada siete están echados y tono de los bajos
  const VID = [0.62, 0.7, 0.74], NEG = [0.1, 0.1, 0.11], BLA = [0.95, 0.95, 0.93], AZ = [0.16, 0.32, 0.6], VER = [0.14, 0.4, 0.27], CRE = [0.9, 0.84, 0.7], ROJ = [0.7, 0.2, 0.16], NAR = [0.78, 0.4, 0.17], MARR = [0.42, 0.28, 0.18];
  const f = (kind, rail, aw, ad, sh) => ({ kind, rail, aw, ad, sh }), FIN = {}, dime = (l, o) => { for (const i of l) FIN[i] = { ...o }; };
  dime([19, 20, 21, 22], f('ladC', VID, [BLA, CRE], 2, [0.5, 0.48, 0.48])); dime([12, 13, 14], f('ladC', CRE, [AZ, BLA], 4, [0.4, 0.4, 0.42])); dime([15], f('blanco', NEG, [CRE, MARR], 2, [0.8, 0.95, 0.9]));
  dime([11], f('ladrillo', BLA, [NAR, CRE], 5, [1, 0.96, 0.88])); dime([125], f('ladrillo', BLA, [AZ, AZ], 3, [0.6, 0.75, 1])); dime([120, 121], f('ladO', BLA, [VER, VER], 4, [0.75, 0.86, 1]));
  dime([86, 87], f('ocre', BLA, [ROJ, BLA], 4, [1, 0.9, 0.72])); dime([111, 112], f('gris', [0.66, 0.2, 0.15], [CRE, ROJ], 1, [1, 0.72, 0.5])); dime([101, 102, 103, 104], f('ocre', [0.86, 0.7, 0.42], [VER, VER], 4, [1, 0.88, 0.66]));
  dime([9, 10, 33, 35], { kind: 'kios' }); dime(FINCA.IDS, { kind: 'finca' }); PLAZAS.tinta(FIN); FIN[21].ciega = 10; dime([1863, 1864, 1866], { kind: 'blanco', rail: BLA, aw: [BLA, BLA], ad: 0 }); dime([1793, 1794, 1795, 1796, 1797, 1798, 1799], { ...f('ladrillo', BLA, [VER, VER], 3), sinBajos: true });   // la medianera del mural

  // lo que falta en los datos y se levanta aquí: contorno (x, z), altura y color
  const C = c => { const k = new T.Color(c); return [k.r, k.g, k.b]; };
  const AZB = '#7f9bc9', SAL = '#dba184', CASAS = {
    blanco: { P: [[1135, 437], [1158, 455], [1167, 443], [1145, 426]], h: 3.7, c: '#e9e7e1', t: '#b9977e', pr: 0.75 },
    salA: { P: [[1158.5, 464.5], [1164.5, 459], [1178, 470], [1171.5, 476.5]], h: 3.5, c: SAL, t: '#b0604c', pr: 0.35 }, salB: { P: [[1171.5, 476.5], [1178, 470], [1189.5, 480], [1183, 486]], h: 4.2, c: SAL, t: '#b0604c', pr: 0.35 },
    nave: { P: [[1187, 487.5], [1194, 480.5], [1204, 490], [1197, 499.5]], h: 3.6, c: '#e6e4de', t: '#8d857b', pr: 0.2 },
    barA: { P: [[1199, 506.5], [1207, 494], [1214, 498], [1214.6, 504], [1208, 514], [1204.5, 511.5]], h: 3.9, c: AZB, t: '#b5765a', pr: 1 }, barB: { P: [[1204.5, 488.5], [1209, 481], [1218, 485], [1215.6, 493], [1214, 498], [1207, 494]], h: 6.9, c: AZB, t: '#b5765a', pr: 1 }, barC: { P: [[1212, 473.5], [1222, 477.5], [1218, 485], [1209, 481]], h: 3.4, c: AZB, t: '#c2a184', pr: 0.9 },
    casaB: { P: [[1091, 443.5], [1097.5, 447], [1089, 460], [1084.5, 457]], h: 6.8, c: '#ece9e2', t: '#c08a68', pr: 0.8 }, casaO: { P: [[1097.5, 447], [1104, 450.5], [1095.5, 463.5], [1089, 460]], h: 7, c: '#dd9a4c', t: '#c9c3b8', pr: 0.8 },
    casaZ: { P: [[1133.5, 475.5], [1141.5, 486], [1136.5, 495.5], [1127.8, 490.5]], h: 7, c: '#9fc3da', t: '#b85b45', pr: 0.6 },
  };
  const en = (P, x, z) => { let d = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, e] = P[j]; if ((b > z) !== (e > z) && x < (c - a) * (z - b) / (e - b) + a) d = !d; } return d; };
  const muro = (a, b, v = 3) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let t = 0; t <= L; t += 0.4) { const x = a[0] + (b[0] - a[0]) * t / L, z = a[1] + (b[1] - a[1]) * t / L, c = URB.cls(x, z); if (c !== 1 && c !== 6) URB.inCell(x, z, v); } };
  for (const k in CASAS) {   // que se choque con ellas
    const { P } = CASAS[k], xs = P.map(p => p[0]), zs = P.map(p => p[1]);
    for (let j = Math.floor((Math.min(...zs) - TERR.z0) / 2); j <= (Math.max(...zs) - TERR.z0) / 2; j++) for (let i = Math.floor((Math.min(...xs) - TERR.x0) / 2); i <= (Math.max(...xs) - TERR.x0) / 2; i++) { const x = TERR.x0 + i * 2 + 1, z = TERR.z0 + j * 2 + 1; if (en(P, x, z)) TERR.C[j * TERR.CX + i] = G_.BUILD; }
    P.forEach((p, i) => muro(p, P[(i + 1) % P.length]));
  }
  // la tapia de la casa salmón (0), la valla verde hasta el bar (1) y la malla del bar (2)
  const TAPIA = [[[1158, 455.5], [1151, 467.5], 0], [[1151, 467.5], [1167, 479], 0], [[1167, 479], [1183.5, 490.5], 1], [[1183.5, 490.5], [1198.5, 505.5], 1], [[1222, 477.5], [1222.4, 470], 2], [[1222.4, 470], [1212, 466], 2]]; for (const [a, b] of TAPIA) muro(a, b);
  const POYO = [[[1222.4, 485.5], [1221.5, 491.4]], [[1220.9, 494.7], [1219.9, 501.5]]]; for (const p of POYO) muro(...p);

  // ---- el tenis: las tres pistas en su sitio y su valla, con una puerta cada una
  const PISTAS = [[961.8, 294.8], [958, 314.4], [954.2, 331.5]].map(([x, z], n) => ({ x, z, n, a: 0.2 })), REC = [[[945, 284.5], [980, 291], [977.5, 308.6], [941.5, 301.5]], [[941.5, 301.5], [972.5, 308], [975.6, 313], [974, 326.5], [939, 319.5]], [[939, 319.5], [974, 326.5], [971.5, 335], [967, 343.5], [935, 336]]];
  const PUERTA = [[978.7, 300], [974.9, 319], [972.8, 330.7]], VALLA = [];
  for (const [a, b, p] of [[[945, 284.5], [980, 291]], [[980, 291], [977.5, 308.6], 0], [[977.5, 308.6], [972.5, 308]], [[972.5, 308], [941.5, 301.5]], [[941.5, 301.5], [945, 284.5]], [[972.5, 308], [975.6, 313]], [[975.6, 313], [974, 326.5], 1], [[974, 326.5], [939, 319.5]], [[939, 319.5], [941.5, 301.5]], [[974, 326.5], [971.5, 335], 2], [[971.5, 335], [967, 343.5]], [[967, 343.5], [935, 336]], [[935, 336], [939, 319.5]]]) {
    if (p === undefined) { VALLA.push([a, b]); continue; } const L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], D = PUERTA[p], u = (D[0] - a[0]) * t[0] + (D[1] - a[1]) * t[1], q = k => [a[0] + t[0] * k, a[1] + t[1] * k]; VALLA.push([a, q(u - 1.3)], [q(u + 1.3), b]);
  }
  VALLA.push(...COMPLEJO.VALLA);
  for (const [a, b] of VALLA) muro(a, b);

  // ---- el parque: cuatro jardines, sus placitas, la fuente y el redondel
  const CESPED = [[[1190, 315], [1201, 317], [1208.5, 324.5], [1206, 338], [1200.5, 337], [1198.5, 344.5], [1185, 342]], [[1217, 326], [1226.5, 322], [1237.5, 324], [1232.5, 351], [1218.5, 348.5], [1220, 340], [1214, 339.5]], [[1184, 346], [1197.5, 348], [1196, 357], [1202, 358], [1200, 367], [1194.5, 370.5], [1180, 367]], [[1210, 359], [1215, 360], [1216, 354], [1230.5, 355.5], [1226.5, 378.5], [1212, 375.5], [1208, 369]]];
  const PLAZA = [[1196, 327.5], [1227.5, 333.5], [1188.5, 362.5], [1220.3, 368.5]], FU = [1208.5, 347.5], PARQUE = [[1190, 311], [1200, 302], [1215, 299], [1230, 303], [1241, 317], [1240, 326], [1229, 380], [1177, 369]];
  const libre = (x, z) => COMPLEJO.libre(x, z) || x > 930 && x < 1245 && (Object.values(CASAS).some(c => en(c.P, x, z)) || REC.some(P => en(P, x, z)) || PLAZA.some(p => Math.hypot(p[0] - x, p[1] - z) < 5) || Math.hypot(FU[0] - x, FU[1] - z) < 6);

  function pon() {
    FINCA.pon();
    COMPLEJO.pon();
    PLAZAS.pon();
    CAMINOS.pon();
    FINCAS.pon();
    OBST.push([...FU, 3.1]);
    const G = new Geo(), GV = new Geo(), GM = new Geo(), M = [], adel = [], y0 = (x, z) => Math.max(0.4, gH0(x, z)), V = { vertexColors: true };
    const quad = (g, p, n, c, uv) => { const s = g.p.length / 3; p.forEach((e, i) => g.v(...e, ...n, ...(uv ? uv[i] : [0, 0]), ...c)); g.quad(s, s + 1, s + 2, s + 3); };
    // un lado: a (origen), t (a lo largo) y n (hacia fuera: a la izquierda del que lo recorre con s = 1)
    const borde = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; return { a, t, n: [-t[1], t[0]], L }; };
    const pon3 = (e, u, o, y) => [e.a[0] + e.t[0] * u + e.n[0] * o, y, e.a[1] + e.t[1] * u + e.n[1] * o];
    // una caja pegada a un lado: u a lo largo (su centro), o lo que sale, y el pie, l × h × d
    const caja = (g, e, u, o, y, l, h, d, c) => {
      const Y = y + h, P = (i, j, k) => pon3(e, u + i * l / 2, o + j * d, k), N = [e.n[0], 0, e.n[1]], S = [e.t[0], 0, e.t[1]], k = c.map(v => v * 0.88);
      quad(g, [P(-1, 1, y), P(1, 1, y), P(1, 1, Y), P(-1, 1, Y)], N, c); quad(g, [P(1, 0, y), P(-1, 0, y), P(-1, 0, Y), P(1, 0, Y)], N.map(v => -v), c);
      quad(g, [P(1, 1, y), P(1, 0, y), P(1, 0, Y), P(1, 1, Y)], S, k); quad(g, [P(-1, 0, y), P(-1, 1, y), P(-1, 1, Y), P(-1, 0, Y)], S.map(v => -v), k); quad(g, [P(-1, 1, Y), P(1, 1, Y), P(1, 0, Y), P(-1, 0, Y)], [0, 1, 0], c.map(v => Math.min(1, v * 1.05))); quad(g, [P(-1, 0, y), P(1, 0, y), P(1, 1, y), P(-1, 1, y)], [0, -1, 0], k);
    };
    const casa = id => {   // las paredes, el pretil y el techo; devuelve cada lado con n hacia fuera
      let { P, h, c, t, pr } = CASAS[id], A = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; A += p[0] * q[1] - q[0] * p[1]; }); if (A > 0) P = P.slice().reverse(); const y = Math.min(...P.map(p => y0(...p))), w = C(c), r = C(t), E = P.map((p, i) => borde(p, P[(i + 1) % P.length]));
      for (const e of E) {
        const N = [e.n[0], 0, e.n[1]], Y = y + h + pr, s = G.p.length / 3; [[0, y - 0.4, 0.72], [e.L, y - 0.4, 0.72], [e.L, Y, 1], [0, Y, 1]].forEach(([u, yy, q]) => G.v(...pon3(e, u, 0, yy), ...N, 0, 0, ...w.map(v => v * q))); G.quad(s, s + 1, s + 2, s + 3);
        quad(G, [pon3(e, e.L, 0, y + h), pon3(e, 0, 0, y + h), pon3(e, 0, 0, Y), pon3(e, e.L, 0, Y)], N.map(v => -v), w.map(v => v * 0.8)); caja(G, e, e.L / 2, -0.16, Y, e.L + 0.1, 0.07, 0.24, w.map(v => v * 0.9));
      }
      const s = G.p.length / 3; for (const p of P) G.v(p[0], y + h, p[1], 0, 1, 0, 0, 0, ...r); for (const q of T.ShapeUtils.triangulateShape(P.map(p => new T.Vector2(...p)), [])) { const [a, b, d] = q.map(i => P[i]), cr = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]); G.i.push(s + q[0], s + (cr > 0 ? q[2] : q[1]), s + (cr > 0 ? q[1] : q[2])); }
      return { E, y };
    };
    const NG = C('#23272b'), BL = C('#f1f0ea'), VI = [0.12, 0.17, 0.21];
    // ventana: marco, cristal y, si toca, persiana (0–1) y reja
    const ven = (e, u, y, w, h, o = {}) => {
      const m = o.m || BL; caja(G, e, u, 0, y, w, h, 0.05, m); caja(GV, e, u, 0.03, y + 0.07, w - 0.14, h - 0.14, 0.04, VI); caja(G, e, u, 0.05, y + 0.07, 0.05, h - 0.14, 0.03, m); if (o.p) caja(G, e, u, 0.05, y + h - 0.07 - (h - 0.14) * o.p, w - 0.14, (h - 0.14) * o.p, 0.03, o.pc || BL);
      if (o.r) { const n = Math.round(w / 0.16); for (let i = 0; i <= n; i++) caja(G, e, u - w / 2 + w * i / n, 0.16, y - 0.04, 0.022, h + 0.08, 0.022, o.r); for (const k of [0.05, 0.5, 0.95]) caja(G, e, u, 0.15, y + h * k, w + 0.06, 0.03, 0.03, o.r); } caja(G, e, u, 0, y - 0.08, w + 0.16, 0.07, 0.14, o.al || BL);
    };
    const mira = (E, x, z) => E.reduce((a, b) => a.n[0] * x + a.n[1] * z > b.n[0] * x + b.n[1] * z ? a : b);   // el lado que mira hacia (x, z)
    const cartel = (e, u, y, w, h, txt, sub) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), MAT(0xffffff, 0.6, 0, { map: canvasTex(512, Math.round(512 * h / w), (c, W, H) => { c.fillStyle = '#f4f2ea'; c.fillRect(0, 0, W, H); c.strokeStyle = c.fillStyle = '#234fa6'; c.lineWidth = 8; c.strokeRect(10, 10, W - 20, H - 20); c.textAlign = 'center'; c.font = `bold ${H * (sub ? 0.36 : 0.5) | 0}px Georgia`; c.fillText(txt, W / 2, H * (sub ? 0.48 : 0.66), W - 50); if (sub) { c.font = `${H * 0.2 | 0}px Georgia`; c.fillText(sub, W / 2, H * 0.78, W - 60); } }) })); m.position.set(...pon3(e, u, 0.09, y)); m.rotation.y = Math.atan2(e.n[0], e.n[1]); world.add(m); };

    {   // ---- el edificio blanco, largo y bajo: ventanas con la persiana gris, la puerta de reja con su rampa y el pretil desconchado
      const { E, y } = casa('blanco'), a = mira(E, -0.62, 0.79), GR = C('#a9adae'), PI = C('#b3a999');
      for (const e of E) { caja(G, e, e.L / 2, 0, y, e.L, 0.7, 0.05, PI); caja(G, e, e.L / 2, 0, y + 3.62, e.L + 0.3, 0.16, 0.16, C('#d5d1c7')); }
      for (const [i, u] of [2.6, 6, 9.4, 18.2, 21.6, 25].entries()) ven(a, u, y + 1.15, 1.7, 1.35, { p: [1, 0.8, 1, 0.55, 1, 0.9][i], pc: GR, r: C('#d8d8d4'), m: GR });
      caja(GV, a, 13.8, 0.02, y + 0.15, 2.2, 2.6, 0.05, VI); for (let i = 0; i <= 14; i++) caja(G, a, 12.7 + i * 0.157, 0.1, y + 0.15, 0.03, 2.6, 0.03, BL); for (const k of [0.15, 1.4, 2.7]) caja(G, a, 13.8, 0.09, y + k, 2.3, 0.05, 0.05, BL); caja(G, a, 13.8, 0, y + 2.85, 3, 0.14, 1.1, C('#cfccc4'));
      caja(G, a, 13.8, 0, y, 3.2, 0.14, 1.6, PI); for (const u of [12.3, 15.3]) { for (const o of [0.2, 1.5]) caja(G, a, u, o, y, 0.05, 1.05, 0.05, GR); caja(G, a, u, 0.2, y + 1, 0.05, 0.05, 1.35, GR); }
      for (const u of [8, 19.9]) { caja(G, a, u, 1.1, y + 0.42, 1.8, 0.07, 0.45, C('#9a6b43')); caja(G, a, u, 1.05, y + 0.6, 1.8, 0.35, 0.05, C('#9a6b43')); for (const q of [-0.7, 0.7]) caja(G, a, u + q, 1.15, y, 0.07, 0.42, 0.4, NG); const p = pon3(a, u, 1.3, 0); OBST.push([p[0], p[2], 0.6]); }
      for (let i = 0; i < 26; i++) caja(G, a, clamp((i * 7.13) % a.L, 0.7, a.L - 0.7), 0.005, y + 3.8 + (i * 0.37 % 0.45), 0.3 + i * 0.31 % 0.8, 0.12 + i * 0.17 % 0.2, 0.012, C(['#c4baa9', '#d6cfc2', '#b1a797'][i % 3]));   // desconchones
      for (const e of E) if (e !== a) for (const u of e.L > 20 ? [5, 11, 18] : [e.L / 2]) ven(e, u, y + 1.2, 1.5, 1.2, { p: 0.7, pc: GR, m: GR });
    }
    for (const k of ['salA', 'salB']) {   // ---- la casa salmón: dos alturas, rejas y cornisa
      const { E, y } = casa(k), H = CASAS[k].h, m = C('#7a5a44'); for (const e of E) { caja(G, e, e.L / 2, 0, y + H - 0.1, e.L + 0.24, 0.12, 0.14, C('#efc9b2')); caja(G, e, e.L / 2, 0, y, e.L, 0.55, 0.04, C('#b98068')); for (const u of e.L > 11 ? [2.4, 5.8, 9.2, 12.6] : [e.L / 2]) if (u < e.L - 1) ven(e, u, y + 1.1, 1.25, 1.35, { r: NG, p: (u * 3 % 1) * 0.6, pc: C('#8d6b50'), m }); }
    }
    { const { E, y } = casa('nave'); for (const e of E) caja(G, e, e.L / 2, 0, y, e.L, 0.5, 0.04, C('#b7b2a8')); const a = mira(E, -0.7, 0.7); for (let u = 2; u < a.L - 1; u += 3.6) ven(a, u, y + 1.5, 1.4, 1, { p: 0.4 }); }
    {   // ---- el bar de la esquina: azul de arriba abajo, el muro que acaba en curva, el torreón redondo, la escalera y la terraza de las carpas
      const A = casa('barA'), B = casa('barB'), D = casa('barC'), y = A.y, AO = C('#5f7eb4'), AC = C('#a8c0e4'), azul = new T.Color(AZB).getHex(), calle = mira(B.E, 0.96, 0.25), cA = mira(A.E, 1, -0.1), av = mira(A.E.filter(e => e.L > 5), -0.7, 0.7);
      for (const e of [...A.E, ...B.E, ...D.E]) caja(G, e, e.L / 2, 0, y, e.L, 0.75, 0.05, AO);
      for (const e of A.E) if (e.L > 3 && (e.n[1] > 0.1 || e.n[0] > 0.8)) { const n = Math.floor(e.L / 2.7); for (let i = 0; i < n; i++) { const u = e.L * (i + 0.5) / n; if (e === cA && i === 0) { caja(GV, e, u, 0.06, y + 0.1, 1.7, 2.35, 0.05, VI); for (const q of [-0.88, 0, 0.88]) caja(G, e, u + q, 0.08, y + 0.1, 0.07, 2.4, 0.06, BL); caja(G, e, u, 0.08, y + 2.45, 1.85, 0.08, 0.06, BL); } else ven(e, u, y + 1.05, 1.7, 1.3, { al: AC }); } }
      for (const e of B.E) if (e.L > 4 && e.n[0] > 0) for (let u = 3.4; u < e.L - 0.9; u += 2.6) { ven(e, u, y + 4.3, 1.2, 1.3, { al: AC }); ven(e, u, y + 1, 1.7, 1.4, { al: AC }); }
      { const e = mira(D.E, 0.9, 0.44); ven(e, 2, y + 1.3, 1.2, 1, { r: BL, al: AC }); ven(e, 5.5, y + 1.3, 1.2, 1, { r: BL, al: AC }); }
      {   // el muro alto que baja en cuarto de círculo hacia la avenida
        const s = new T.Shape(); s.moveTo(0, 0); s.lineTo(7.4, 0); s.lineTo(7.4, 5.6); s.absarc(3.4, 5.6, 4, 0, Math.PI / 2, false); s.lineTo(0, 9.6); s.closePath(); const e = borde([1218.05, 485.6], [1213.9, 498.2]), g = new T.ExtrudeGeometry(s, { depth: 0.35, bevelEnabled: false, curveSegments: 18 });
        g.translate(0, 0, -0.17); M.push([g, azul, [e.a[0], y - 0.4, e.a[1]], [0, -Math.atan2(e.t[1], e.t[0]), 0]]);
      }
      { const [x, z] = [1217.2, 485.8], cil = (r, H, Y, c) => M.push([new T.CylinderGeometry(r, r, H, 24), c, [x, Y + H / 2, z]]); cil(1.75, 9.9, y - 0.3, azul); cil(1.95, 0.22, y + 9.5, 0x8ea9d4); cil(1.0, 1.5, y + 9.7, 0x55749f); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; M.push([new T.BoxGeometry(0.5, 0.9, 0.06), 0x1a2228, [x + Math.sin(a) * 1.75, y + 8, z + Math.cos(a) * 1.75], [0, a, 0]]); } M.push([new T.CylinderGeometry(0.03, 0.03, 3, 6), 0xc9cdd0, [x, y + 12.6, z]]); OBST.push([x, z, 1.85]); }
      { const e = mira(D.E, -0.9, -0.44); for (let i = 0; i < 12; i++) { caja(G, e, 0.8 + i * 0.3, 0, y, 0.3, 0.29 * (i + 1), 1.1, i % 2 ? AO : C(AZB)); if (i % 2 === 0) caja(G, e, 0.8 + i * 0.3, 1.05, y + 0.29 * (i + 1), 0.04, 1, 0.04, BL); } }
      cartel(calle, Math.min(5.6, calle.L - 1.4), y + 6.6, 2.4, 0.9, 'BAR', 'tapas · terraza'); cartel(av, av.L / 2, y + 3.35, 2.4, 0.7, 'BAR');
      const CP = 0xf3ead2, lat = new T.LatheGeometry([[2.75, 2.45], [2.7, 2.62], [1.6, 3.0], [0.75, 3.7], [0.28, 4.4], [0.02, 4.95]].map(p => new T.Vector2(...p)), 4); lat.rotateY(Math.PI / 4);
      for (const [x, z] of [[1220.3, 489.4], [1219, 494], [1217.7, 498.6]]) {   // las tres carpas en punta
        const Y = y0(x, z), h = 0.2; M.push([lat, CP, [x, Y, z], [0, -h, 0]]); for (const i of [-1.85, 1.85]) for (const j of [-1.85, 1.85]) { const X = x + Math.cos(h) * i - Math.sin(h) * j, Z = z + Math.sin(h) * i + Math.cos(h) * j; M.push([new T.CylinderGeometry(0.045, 0.045, 2.5, 6), 0xe8e6e0, [X, Y + 1.25, Z]]); OBST.push([X, Z, 0.12]); }
        for (const [i, j] of [[-0.8, -0.9], [0.8, 0.9]]) { const X = x + i, Z = z + j; M.push([new T.CylinderGeometry(0.38, 0.38, 0.04, 12), 0xe8e6e0, [X, Y + 0.74, Z]], [new T.CylinderGeometry(0.03, 0.03, 0.74, 6), 0x55585c, [X, Y + 0.37, Z]]); OBST.push([X, Z, 0.75]); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.4, c = Math.cos(a), s = Math.sin(a); M.push([new T.BoxGeometry(0.4, 0.05, 0.4), 0x2f62c4, [X + c * 0.72, Y + 0.45, Z + s * 0.72], [0, -a, 0]], [new T.BoxGeometry(0.05, 0.42, 0.4), 0x2f62c4, [X + c * 0.92, Y + 0.68, Z + s * 0.92], [0, -a, 0]], [new T.CylinderGeometry(0.15, 0.17, 0.43, 6), 0x33363a, [X + c * 0.72, Y + 0.21, Z + s * 0.72]]); } }
      }
      for (const p of POYO) { const e = borde(...p), Y = y0(...p[0]); caja(G, e, e.L / 2, -0.11, Y - 0.1, e.L, 0.62, 0.22, C(AZB)); caja(G, e, e.L / 2, -0.02, Y + 1, e.L, 0.05, 0.04, BL); for (let q = 0.1; q < e.L; q += 0.75) caja(G, e, q, -0.02, Y + 0.5, 0.04, 0.5, 0.04, BL); }
      for (const [x, z] of [[1221.6, 492.1], [1220.9, 494.1]]) { M.push([new T.CylinderGeometry(0.3, 0.22, 0.6, 12), 0xb5643f, [x, y0(x, z) + 0.3, z]], [new T.IcosahedronGeometry(0.42, 1), 0x4c7a35, [x, y0(x, z) + 0.9, z]]); OBST.push([x, z, 0.3]); }
    }
    {   // ---- las tres casas bajas del otro lado
      const a = casa('casaB'), b = casa('casaO'), c = casa('casaZ');
      for (const [q, col, pc] of [[a, C('#d5d1c8'), C('#8a6a4a')], [b, C('#2f6a4b'), C('#f1ead9')], [c, C('#cdbfa6'), C('#f4f4f0')]]) for (const e of q.E) {
        caja(G, e, e.L / 2, 0, q.y, e.L, 0.9, 0.05, col); caja(G, e, e.L / 2, 0, q.y + 3.35, e.L, 0.14, 0.09, BL); const n = Math.max(1, Math.floor(e.L / 2.8));
        for (let i = 0; i < n; i++) { const u = e.L * (i + 0.5) / n; ven(e, u, q.y + 4.2, 1.2, 1.6, { p: (i * 0.37 + 0.2) % 0.8, pc }); if (i === 0) { caja(GV, e, u, 0.06, q.y + 0.05, 1.5, 2.4, 0.05, VI); caja(G, e, u, 0.06, q.y + 2.45, 1.7, 0.1, 0.06, NG); } else ven(e, u, q.y + 1.1, 1.3, 1.4, { r: q === a ? NG : 0, p: 0.3, pc }); }
        if (q === c) for (const u of [0.18, e.L - 0.18]) for (let i = 0; i < 9; i++) caja(G, e, u, 0, q.y + i * 0.78, i % 2 ? 0.36 : 0.52, 0.74, 0.07, C('#cdb48c'));   // las esquinas de piedra
      }
      const e = mira(b.E, 0.55, -0.83); caja(G, e, e.L / 2, 0, b.y + 2.75, e.L - 0.4, 0.09, 1.7, C('#2f6a4b'));   // el toldo verde
    }
    // ---- tapias: la salmón con verja y adelfas; la verde baja con malla; la malla del bar
    const VE = C('#3d6b47'), malla = (e, y, H, c) => quad(GM, [pon3(e, 0, 0, y), pon3(e, e.L, 0, y), pon3(e, e.L, 0, y + H), pon3(e, 0, 0, y + H)], [e.n[0], 0, e.n[1]], c, [[0, 0], [e.L / 1.2, 0], [e.L / 1.2, H / 1.2], [0, H / 1.2]]);
    for (const [p, q, t] of TAPIA) {
      const e = borde(p, q), y = Math.min(y0(...p), y0(...q)) - 0.1, h = [1.15, 0.7, 0.5][t], c = [C('#cf957a'), VE, C('#a99a83')][t], ya = y + h, H = [0.85, 1.25, 1.6][t]; caja(G, e, e.L / 2, -0.12, y, e.L, h, 0.24, c); caja(G, e, e.L / 2, -0.15, ya, e.L, 0.07, 0.3, c.map(v => v * 1.12)); malla(e, ya, H, [NG, [0.35, 0.42, 0.38], [0.1, 0.4, 0.25]][t]);
      for (let u = 0; u <= e.L; u += 2.4) caja(G, e, u, -0.03, ya, 0.06, H, 0.06, t ? VE : NG); const s = e.n[0] * 0.6 - e.n[1] * 0.8 > 0 ? 1.1 : -1.1; if (t < 2) for (let u = 0.8, i = 0; u < e.L; u += 1.5, i++) adel.push([...pon3(e, u, s, 0).filter((_, k) => k !== 1), i, t]);
      if (t === 1) for (const u of [4, 5.1]) caja(G, e, u, -0.25, y, 0.9, 1.35, 0.5, C('#5d8a63'));   // los armarios de los contadores
    }
    // ---- los contenedores de la avenida
    for (const [x, z] of [[1170.4, 485.4], [1172.3, 486.8], [1174.2, 488.2]]) { const Y = y0(x, z), h = -0.63, tapa = new T.CylinderGeometry(0.53, 0.53, 1.75, 14, 1, false, 0, Math.PI); tapa.rotateZ(Math.PI / 2); M.push([new T.BoxGeometry(1.75, 1.05, 1.05), 0x5b6063, [x, Y + 0.75, z], [0, h, 0]], [tapa, 0x6e7376, [x, Y + 1.27, z], [0, h, 0]], [new T.BoxGeometry(1.5, 0.22, 0.9), 0x17191b, [x, Y + 0.12, z], [0, h, 0]]); OBST.push([x, z, 0.95]); }
    {   // ---- el mural de la medianera: un pueblo inventado, con palmeras, galerías y un tren
      const R = IS_MOBILE ? 512 : 1024, m = new T.Mesh(new T.PlaneGeometry(13.6, 13.6), MAT(0xffffff, 0.95, 0, { map: canvasTex(R, R, c => {
        c.scale(R / 1024, R / 1024); const g = c.createLinearGradient(0, 0, 0, 640); g.addColorStop(0, '#2f8fd0'); g.addColorStop(1, '#bfe4ee'); c.fillStyle = g; c.fillRect(0, 0, 1024, 1024); const li = (w = 5) => { c.strokeStyle = '#1d1a22'; c.lineWidth = w; c.stroke(); };
        c.fillStyle = '#ffd34d'; c.beginPath(); c.arc(820, 170, 84, 0, TAU); c.fill(); li(); c.fillStyle = '#fff'; for (const [x, y, r] of [[170, 150, 44], [225, 130, 58], [290, 155, 42], [560, 90, 36], [605, 78, 46], [655, 98, 34]]) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
        [[20, 400, 190, 330, '#f3a7b5'], [196, 330, 170, 400, '#f7ecc9'], [360, 430, 200, 300, '#e9785f'], [556, 350, 180, 380, '#f6cf8b'], [730, 420, 270, 310, '#c9e0d4']].forEach(([x, y, w, h, col], i) => {
          c.fillStyle = col; c.beginPath(); c.rect(x, y, w, h); c.fill(); li(6); c.fillStyle = '#a5482f'; c.beginPath(); c.moveTo(x - 14, y); c.lineTo(x + w / 2, y - 74); c.lineTo(x + w + 14, y); c.closePath(); c.fill(); li(6);
          for (let a = 0; a < 3; a++) for (let b = 0; b < Math.floor(w / 62); b++) { const X = x + 18 + b * 60, Y = y + 26 + a * 92; c.fillStyle = (a + b + i) % 3 ? '#35546b' : '#ffe39a'; c.beginPath(); c.rect(X, Y, 34, 52); c.fill(); li(4); c.fillStyle = '#7a4a2c'; c.fillRect(X - 8, Y + 54, 50, 9); for (let q = 0; q < 5; q++) c.fillRect(X - 6 + q * 11, Y + 40, 3, 16); }
        });
        c.lineCap = 'round'; for (const [x, y, s] of [[90, 760, 1], [520, 770, 1.15], [960, 750, 0.95]]) { const tr = (w, k) => { c.strokeStyle = k; c.lineWidth = w * s; c.stroke(); }; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 24 * s, y - 200 * s, x - 6, y - 390 * s); tr(32, '#1d1a22'); tr(22, '#a7743f'); for (let i = 0; i < 9; i++) { const a = -Math.PI + i * Math.PI / 8; c.beginPath(); c.moveTo(x - 6, y - 390 * s); c.quadraticCurveTo(x - 6 + Math.cos(a) * 90 * s, y - 430 * s + Math.sin(a) * 80 * s, x - 6 + Math.cos(a) * 160 * s, y - 330 * s + Math.sin(a) * 50 * s); tr(22, '#17401f'); tr(13, '#3f9c4b'); } }
        c.fillStyle = '#6d6a72'; c.fillRect(0, 940, 1024, 84); c.fillStyle = '#c9ced3'; c.beginPath(); c.roundRect(30, 745, 964, 190, 34); c.fill(); li(8); c.fillStyle = '#8f979e'; c.fillRect(38, 880, 948, 26); for (let i = 0; i < 6; i++) { c.fillStyle = '#22323f'; c.beginPath(); c.roundRect(66 + i * 152, 775, 118, 62, 10); c.fill(); li(5); }
        ['#ff4f8b', '#ffd23e', '#38c7d8', '#ff7a2f', '#7a4fe0', '#59c94f'].forEach((q, i) => { c.fillStyle = q; c.beginPath(); c.ellipse(150 + i * 145, 878, 78, 34, (i % 3 - 1) * 0.16, 0, TAU); c.fill(); li(5); c.strokeStyle = '#fff'; c.lineWidth = 7; c.beginPath(); c.moveTo(105 + i * 145, 884); c.bezierCurveTo(130 + i * 145, 850, 160 + i * 145, 908, 195 + i * 145, 868); c.stroke(); }); for (let i = 0; i < 6; i++) { c.fillStyle = '#17191c'; c.beginPath(); c.arc(120 + i * 156, 942, 24, 0, TAU); c.fill(); }
      }) })); const [a, b, c, d, nx, nz] = FIN[21].muro; m.position.set((a + c) / 2 + nx * 0.06, y0(984, 399) + 7.3, (b + d) / 2 + nz * 0.06); m.rotation.y = Math.atan2(nx, nz); m.receiveShadow = true; world.add(m);
    }
    {   // ---- el parque de la fuente
      const pv = canvasTex(256, 256, c => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const g = 0.94 + Math.random() * 0.08, r = (i + j) % 4 === 0; c.fillStyle = r ? `rgb(${206 * g | 0},${164 * g | 0},${146 * g | 0})` : `rgb(${222 * g | 0},${206 * g | 0},${184 * g | 0})`; c.fillRect(i * 32, j * 32, 32, 32); c.strokeStyle = 'rgba(96,78,62,.4)'; c.strokeRect(i * 32, j * 32, 32, 32); } }, { repeat: true });
      const ce = canvasTex(256, 256, c => { c.fillStyle = '#5b7f39'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 9000; i++) { const g = Math.random(); c.fillStyle = `rgba(${62 + g * 70 | 0},${100 + g * 66 | 0},${38 + g * 30 | 0},.5)`; c.fillRect(Math.random() * 256, Math.random() * 256, 1.5, 3 + Math.random() * 3); } }, { repeat: true });
      const po = (map, k) => MAT(0xffffff, 0.92, 0, { map, envMapIntensity: 0.4, polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -2 * k }), mc = po(ce, 4), mq = po(pv, 5); APARCA.suelo(PARQUE, po(pv, 2), 4, 0.05, 3.2); for (const P of CESPED) APARCA.suelo(P, mc, 4, 0.08, 3); for (const [x, z] of PLAZA) APARCA.suelo([[-4, -3.1], [3.1, -4], [4, 3.1], [-3.1, 4]].map(([a, b]) => [x + a, z + b]), mq, 2, 0.11, 3.2);
      const [x, z] = FU, y = y0(x, z); M.push([new T.CylinderGeometry(3.1, 3.2, 0.5, 32, 1, true), 0xd8cdb8, [x, y + 0.25, z]], [new T.TorusGeometry(3.0, 0.2, 6, 32), 0xe6dcc8, [x, y + 0.5, z], [Math.PI / 2, 0, 0]], [new T.CylinderGeometry(2.9, 2.9, 0.05, 32), 0x4f9fb8, [x, y + 0.36, z]], [new T.CylinderGeometry(0.25, 0.4, 1.3, 12), 0xd8cdb8, [x, y + 0.8, z]], [new T.CylinderGeometry(1.1, 0.35, 0.35, 20), 0xe6dcc8, [x, y + 1.5, z]], [new T.CylinderGeometry(4, 4, 0.05, 36), 0xeeebe3, [1215.5, y0(1215.5, 310) + 0.09, 310]]);
      const chorro = new T.Mesh(new T.LatheGeometry([[0.05, 1.7], [0.1, 2.5], [0.3, 2.75], [0.7, 2.3], [1.0, 1.7]].map(p => new T.Vector2(...p)), 18), MAT(0xdff3fa, 0.1, 0, { transparent: true, opacity: 0.45, side: T.DoubleSide, depthWrite: false })); chorro.position.set(x, y, z); world.add(chorro);
      for (const [bx, bz, h] of [[1203, 346, 0.2], [1214.5, 345, 0.2], [1206.5, 355.5, 0.2 + Math.PI / 2], [1211, 339, 0.2 + Math.PI / 2], [1196, 307.5, 0.9], [1234, 312, 2.4]]) { const Y = y0(bx, bz); M.push([new T.BoxGeometry(0.5, 0.12, 2), 0xf0ede6, [bx, Y + 0.45, bz], [0, -h, 0]], [new T.BoxGeometry(0.34, 0.4, 1.6), 0xdedad0, [bx, Y + 0.2, bz], [0, -h, 0]]); OBST.push([bx, bz, 0.7]); }
      for (const [a, b] of [[[1187, 316], [1176, 366]], [[1242, 326], [1232, 376]]]) for (let i = 0; i < 24; i++) adel.push([a[0] + (b[0] - a[0]) * i / 23, a[1] + (b[1] - a[1]) * i / 23, i, 2]);
    }
    {   // ---- las vallas del tenis: malla verde alta con sus postes
      const c = [0.16, 0.36, 0.26]; for (const [a, b] of VALLA) { const e = borde(a, b), y = Math.min(y0(...a), y0(...b)), H = 3.2, n = Math.max(1, Math.round(e.L / 3)); malla(e, y, H, c); for (let i = 0; i <= n; i++) caja(G, e, e.L * i / n, -0.035, y - 0.1, 0.07, H + 0.15, 0.07, c); for (const k of [0.05, 1.6, H]) caja(G, e, e.L / 2, -0.025, y + k, e.L, 0.05, 0.05, c); }
    }
    const mt = canvasTex(128, 128, c => { c.clearRect(0, 0, 128, 128); c.strokeStyle = '#fff'; c.lineWidth = 2.4; for (let i = -128; i < 256; i += 16) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 128, 128); c.moveTo(i + 128, 0); c.lineTo(i, 128); c.stroke(); } }, { repeat: true });
    for (const [g, m, s] of [[G, MAT(0xffffff, 0.88, 0, V), 1], [GV, MAT(0xffffff, 0.1, 0.1, V), 0], [GM, MAT(0xffffff, 0.6, 0.1, { ...V, map: mt, transparent: true, depthWrite: false, side: T.DoubleSide }), 0]]) { const o = new T.Mesh(g.build(), m); o.receiveShadow = true; o.castShadow = !!s && !IS_MOBILE; world.add(o); }
    { const o = new T.Mesh(mergeParts(M), MAT(0xffffff, 0.75, 0, { ...V, side: T.DoubleSide })); o.castShadow = !IS_MOBILE; o.receiveShadow = true; world.add(o); }
    // las adelfas de dentro de las tapias y de los lados del parque: tierra.js las pinta con sus hojas
    return adel.map(([x, z, i, t]) => ({ x, y: y0(x, z) + (t === 2 ? 0.6 : 1.1), z, ry: i * 1.7, sx: 1.05, sy: (t === 2 ? 0.75 : 1.35) * (0.85 + (i * 0.37 % 1) * 0.3), sz: 1.05, c: i % 4 === 1 ? 0xf0b8c8 : [0xe2ecc2, 0xd2e0b0, 0xc4d8b4][i % 3] }));
  }
  return { FIN, libre, pon, PISTAS, REC, PUERTA };
})();
