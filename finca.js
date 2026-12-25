'use strict';
// =====================================================================================
//  LA FINCA LARGA de la entrada de la playa y sus bares, sin nombres: la pizzería de la esquina con su tarima y sus cortinas,
//  el bar blanco de los paneles negros, la terraza negra de madera y la pérgola blanca del final.
//
//  tierra.js levanta las paredes (son cinco piezas: IDS), les pone la pintura de pinta() y bajos(), y apunta en LADOS cada pared que
//  da a la calle. Con eso, pon() añade lo que sobresale: barandillas verdes, toldos de rayas, los locales y las terrazas.
//  En cada lado: u va a lo largo, de izquierda a derecha según se mira, y o es lo que se separa de la pared, en metros.
// =====================================================================================
const FINCA = (() => {
  const IDS = [984, 985, 986, 987, 988], LADOS = [], VERDE = 0x1f5a41;

  // ---- la pintura: cuatro plantas por tres vanos (dos ventanas altas, un balcón hundido y otro)
  function pinta(c, glass) {
    for (let fl = 0; fl < 4; fl++) {
      const y = fl * 128;
      c.fillStyle = 'rgba(90,70,50,.10)';
      for (let r = 0; r < 128; r += 32) c.fillRect(0, y + r, 512, 1.4);
      c.fillStyle = 'rgba(255,250,240,.35)';
      c.fillRect(0, y + 119, 512, 7);
      c.fillStyle = 'rgba(60,45,30,.28)';
      c.fillRect(0, y + 126, 512, 2);
      for (const [i, x] of [28, 98].entries()) {   // las ventanas, con la persiana blanca a distintas alturas
        const dn = [30, 84, 52, 84, 18, 66, 84, 40][(fl * 2 + i * 3) % 8];
        c.fillStyle = 'rgba(0,0,0,.25)';
        c.fillRect(x - 3, y + 18, 50, 92);
        c.fillStyle = '#f7f6f1';
        c.fillRect(x, y + 21, 44, 88);
        glass(x + 4, y + 25, 36, 82);
        c.fillStyle = '#f2f1ec';
        c.fillRect(x + 20, y + 24, 3, 84);
        c.fillRect(x + 3, y + 24, 38, dn);
        c.fillStyle = 'rgba(0,0,0,.12)';
        for (let r = y + 28; r < y + 22 + dn; r += 4) c.fillRect(x + 3, r, 38, 1);
      }
      for (const k of [1, 2]) {   // los balcones: el hueco en sombra, la puerta corredera y, en alguno, la galería acristalada
        const x = k * 170.67 + 7, cerrado = (fl * 2 + k) % 5 === 1;
        const g = c.createLinearGradient(0, y + 8, 0, y + 116);
        g.addColorStop(0, '#4a4036');
        g.addColorStop(0.5, '#8b7c68');
        g.addColorStop(1, '#a29179');
        c.fillStyle = g;
        c.fillRect(x, y + 8, 157, 110);
        c.fillStyle = 'rgba(0,0,0,.32)';
        c.fillRect(x, y + 8, 14, 110);
        c.fillRect(x, y + 8, 157, 14);
        const [a, w] = cerrado ? [x + 2, 153] : [x + 26, 96], n = cerrado ? 5 : 2;
        glass(a, y + (cerrado ? 14 : 26), w, cerrado ? 102 : 90);
        c.fillStyle = '#eceae3';
        for (let i = 0; i <= n; i++) c.fillRect(a + (w - 4) * i / n, y + (cerrado ? 14 : 26), 4, cerrado ? 102 : 90);
        c.fillRect(a, y + (cerrado ? 14 : 26), w, 4);
        if (!cerrado) {   // una mesa, unas plantas
          c.fillStyle = '#3f6a35';
          for (let i = 0; i < 9; i++) {
            c.beginPath();
            c.arc(x + 128 + (i * 7) % 22, y + 88 + (i * 5) % 18, 6, 0, TAU);
            c.fill();
          }
        }
      }
    }
  }
  // ---- los bajos: tres locales por vuelta, con la persiana metálica, la reja y el ladrillo
  const bajos = () => canvasTex(1024, 256, c => {
    c.fillStyle = '#d9cab0';
    c.fillRect(0, 0, 1024, 256);
    c.fillStyle = '#c4b291';
    c.fillRect(0, 18, 1024, 8);
    for (let k = 0; k < 3; k++) {
      const x = k * 341.3;
      if (k === 2) {   // ladrillo
        c.fillStyle = '#b07a58';
        c.fillRect(x, 60, 342, 196);
        c.fillStyle = 'rgba(240,220,195,.45)';
        for (let r = 60, i = 0; r < 256; r += 7, i++) {
          c.fillRect(x, r, 342, 1.2);
          for (let q = i % 2 * 10; q < 342; q += 20) c.fillRect(x + q, r, 1.2, 7);
        }
      }
      c.fillStyle = ['#c9ad7d', '#dfe1e0', '#6f4f38'][k];
      c.fillRect(x + 40, 66, 190, 190);
      c.fillStyle = 'rgba(0,0,0,.16)';
      if (k === 1) for (let r = 72; r < 250; r += 11) for (let q = 46; q < 224; q += 11) c.fillRect(x + q, r, 6, 6);
      else for (let r = 68; r < 256; r += 7) c.fillRect(x + 40, r, 190, 2);
      c.fillStyle = 'rgba(40,40,42,.85)';
      c.fillRect(x + 262, 74, 52, 22);
      c.fillStyle = 'rgba(255,255,255,.35)';
      for (let r = 77; r < 95; r += 4) c.fillRect(x + 262, r, 52, 1.4);
      c.fillStyle = 'rgba(0,0,0,.2)';
      c.fillRect(x + 338, 26, 3, 230);
    }
    c.fillStyle = '#9d9282';
    c.fillRect(0, 238, 1024, 18);
  }, { repeat: true });

  function pon() {
    const M = [], RG = new Geo(), TG = new Geo(), y0 = (x, z) => Math.max(0.4, gH0(x, z)), sitio = (e, u, o) => [e.o[0] + e.t[0] * u + e.n[0] * o, e.o[1] + e.t[1] * u + e.n[1] * o];
    const gira = e => -Math.atan2(e.t[1], e.t[0]), caja = (e, u, o, y, l, h, d, c, r = [0, 0]) => {   // centrada en u y en o; y es el pie
      const [x, z] = sitio(e, u, o);
      M.push([new T.BoxGeometry(l, h, d), c, [x, y + h / 2, z], [r[0], gira(e), r[1]]]);
    };
    const palo = (e, u, o, y, r, h, c, r2 = r) => {
      const [x, z] = sitio(e, u, o);
      M.push([new T.CylinderGeometry(r, r2, h, 8), c, [x, y + h / 2, z]]);
    };
    const tela = (g, e, u0, u1, [oa, ya], [ob, yb], tu, tv, c = [1, 1, 1]) => {   // de (oa, ya) abajo a (ob, yb) arriba
      const s = g.p.length / 3, W = (u, o, y) => { const [x, z] = sitio(e, u, o); return [x, y, z]; }, n = [e.n[0], oa === ob ? 0 : 0.8, e.n[1]];
      g.v(...W(u0, oa, ya), ...n, 0, 0, ...c);
      g.v(...W(u1, oa, ya), ...n, tu, 0, ...c);
      g.v(...W(u1, ob, yb), ...n, tu, tv, ...c);
      g.v(...W(u0, ob, yb), ...n, 0, tv, ...c);
      g.quad(s, s + 1, s + 2, s + 3);
    };

    // ---- barandillas y toldos de cada pared que da a la calle
    for (const [q, e] of LADOS.entries()) {
      const w = e.L / e.bays;
      for (let f = 0; f < e.floors; f++) for (let b = 0; b < e.bays; b++) {
        const y = e.y + f * 3.05, u = b * w, k = b % 3, az = (q * 5 + f * 7 + b * 3 + f * b) % 11;
        const reja = (a, l, o) => {
          tela(RG, e, a, a + l, [o, y + 0.12], [o, y + 1.05], l / 0.12, 1);
          for (const p of [a, a + l]) {   // los costados
            const s = RG.p.length / 3;
            for (const [oo, yy, v] of [[0, 0.12, 0], [o, 0.12, 0], [o, 1.05, 1], [0, 1.05, 1]]) {
              const [x, z] = sitio(e, p, oo);
              RG.v(x, y + yy, z, e.t[0], 0, e.t[1], oo / 0.12, v, 1, 1, 1);
            }
            RG.quad(s, s + 1, s + 2, s + 3);
          }
        };
        if (k === 0) for (const p of [28, 98]) reja(u + w * (p - 4) / 170, w * 52 / 170, 0.16);
        else {
          reja(u + w * 0.05, w * 0.9, 0.2);
          if (!IS_MOBILE) caja(e, u + w / 2, 0.1, y, w * 0.94, 0.12, 0.24, 0xd9cab0);
          const l = [w * 0.07, w * 0.93];   // el toldo: entero, a medias o recogido
          if (az < 3) tela(TG, e, u + l[0], u + l[1], [1.05, y + 1.35], [0.06, y + 2.8], 7, 1);
          else if (az < 5) tela(TG, e, u + l[0], u + l[1], [0.28, y + 2.05], [0.06, y + 2.8], 7, 1, az === 4 ? [0.55, 0.68, 0.6] : [1, 1, 1]);
        }
      }
    }

    // ---- los locales, por delante de la pintura
    const F = LADOS.find(e => e.L > 60), X = LADOS.find(e => e.o[0] > 424 && e.L > 12 && e.n[1] < -0.8);   // la fachada larga y la de la esquina
    if (!F || !X) return;
    const yF = y0(...sitio(F, 20, 5)), OSC = 0x18212a, vent = (e, u, y, w, h, m = 0xf1f0ea) => {
      caja(e, u, 0.04, y, w, h, 0.1, m);
      caja(e, u, 0.07, y + 0.08, w - 0.16, h - 0.16, 0.08, OSC);
    };
    const rotulo = (e, u, y, w, h, txt, fondo, tinta) => {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), MAT(0xffffff, 0.6, 0, { map: canvasTex(512, Math.max(32, Math.round(512 * h / w)), (c, W, H) => {
        c.fillStyle = fondo;
        c.fillRect(0, 0, W, H);
        c.fillStyle = tinta;
        c.font = `600 ${H * 0.56 | 0}px Georgia, serif`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(txt, W / 2, H * 0.53, W * 0.9);
      }) }));
      const [x, z] = sitio(e, u, 0.19);
      m.position.set(x, y + h / 2, z);
      m.rotation.y = Math.atan2(e.n[0], e.n[1]);
      world.add(m);
    };
    for (const [e, a, b] of [[X, 0.1, X.L - 0.05], [F, 0.05, 10.6]]) {   // la pizzería: crema, zócalo de piedra y la franja granate de los farolillos
      const l = b - a, u = (a + b) / 2, n = Math.floor(l / 3.4);
      caja(e, u, 0.02, yF - 0.2, l, 4.2, 0.08, 0xefe2c2);
      caja(e, u, 0.05, yF - 0.2, l, 0.95, 0.1, 0xb9b0a2);
      caja(e, u, 0.1, yF + 3.05, l, 0.55, 0.14, 0x5d1f20);
      for (const h of [3.0, 3.6]) caja(e, u, 0.12, yF + h, l, 0.07, 0.2, 0x7a4a24);
      for (let i = 0; i < n; i++) {
        const c = a + l * (i + 0.5) / n;
        if (e === F && i === 1) {   // la puerta de madera
          caja(e, c, 0.08, yF, 2.1, 2.85, 0.12, 0x8a4a20);
          for (const d of [-0.48, 0.48]) caja(e, c + d, 0.12, yF + 0.9, 0.62, 1.6, 0.1, OSC);
        } else {
          vent(e, c, yF + 1.0, l / n - 0.7, 1.75, 0x6b3a1e);
          caja(e, c + l / n / 2, 0.08, yF + 1.0, 0.42, 1.75, 0.08, 0x5d1f20);
        }
      }
      for (let d = 0.9; d < l; d += 1.5) {
        const [x, z] = sitio(e, a + d, 0.36);
        M.push([new T.SphereGeometry(0.13, 10, 7), 0xe0ab45, [x, yF + 3.72, z]]);
        caja(e, a + d, 0.22, yF + 3.83, 0.03, 0.03, 0.3, 0x7a5a2a);
      }
    }
    rotulo(F, 7.6, yF + 3.1, 2.6, 0.45, 'PIZZERÍA', '#5d1f20', '#e8c778');
    rotulo(X, X.L / 2, yF + 3.1, 2.6, 0.45, 'PIZZERÍA', '#5d1f20', '#e8c778');
    // el bar blanco y, al lado, el local negro
    caja(F, 16.5, 0.02, yF - 0.2, 11, 4.2, 0.08, 0xf2f2ee);
    caja(F, 16.5, 0.05, yF - 0.2, 11, 1.05, 0.08, 0x26282b);
    caja(F, 16.6, 0.08, yF + 2.95, 9.4, 0.72, 0.14, 0x2b2e31);
    rotulo(F, 16.6, yF + 3.02, 5, 0.56, 'BAR · CAFETERÍA', '#2b2e31', '#f4f3ee');
    for (const u of [12.4, 14.6, 18.9, 20.9]) vent(F, u, yF + 0.95, 1.6, 1.85);
    caja(F, 16.8, 0.08, yF, 1.7, 2.8, 0.1, 0xf7f7f4);
    for (const d of [-0.4, 0.4]) caja(F, 16.8 + d, 0.12, yF + 0.15, 0.66, 2.5, 0.08, OSC);
    caja(F, 24.8, 0.02, yF - 0.2, 5, 4.2, 0.1, 0x1b1c1f);
    vent(F, 24.2, yF + 0.9, 2.4, 1.8, 0x33363a);
    caja(F, 24.8, 0.7, yF + 2.95, 4.4, 0.07, 1.4, 0x26282c, [0, 0]);
    // el restaurante de la terraza negra: ladrillo claro, ventanales con visillos y el cartel marrón
    caja(F, 46, 0.02, yF - 0.2, 14, 3.4, 0.08, 0xcdb48e);
    caja(F, 46, 0.05, yF - 0.2, 14, 0.8, 0.08, 0xa8704e);
    for (const u of [41.4, 44.4, 49.6]) {
      vent(F, u, yF + 0.75, 2.2, 1.95, 0x4a3324);
      for (let i = -5; i <= 5; i++) caja(F, u + i * 0.18, 0.12, yF + 0.88, 0.1, 1.68, 0.03, i % 2 ? 0xb9c0a4 : 0xcfd4bd);
    }
    caja(F, 47, 0.08, yF, 1.6, 2.7, 0.1, 0x4a3324);
    rotulo(F, 42.6, yF + 3.0, 4.4, 0.55, 'RESTAURANTE', '#4a3a35', '#e9dfcf');
    // y el del final, de ladrillo
    caja(F, 60.5, 0.02, yF - 0.2, 14, 3.4, 0.08, 0xb07a58);
    for (const u of [55.6, 58.4, 64.8]) vent(F, u, yF + 0.9, 1.5, 1.9, 0x8f979c);
    caja(F, 61.6, 0.08, yF, 2.4, 2.8, 0.1, 0x7a5637);
    rotulo(F, 57, yF + 3.0, 4.6, 0.6, 'TAPAS', '#f3f3ef', '#c4532f');

    // =====================================================================================
    //  LAS TERRAZAS
    // =====================================================================================
    const mesa = (e, u, o, y, c, s) => {   // una mesa y sus cuatro sillas
      caja(e, u, o, y + 0.72, 0.72, 0.04, 0.72, c);
      palo(e, u, o, y, 0.035, 0.72, 0x3a3c3f);
      for (const [a, b] of [[-0.68, 0], [0.68, 0], [0, -0.68], [0, 0.68]]) {
        caja(e, u + a, o + b, y + 0.42, 0.4, 0.045, 0.4, s);
        caja(e, u + a * 1.29, o + b * 1.29, y + 0.46, a ? 0.045 : 0.4, 0.4, a ? 0.4 : 0.045, s);
        if (!IS_MOBILE) for (const i of [-0.17, 0.17]) for (const j of [-0.17, 0.17]) caja(e, u + a + i, o + b + j, y, 0.03, 0.42, 0.03, s);
      }
      OBST.push([...sitio(e, u, o), 0.95]);
    };
    const bolardo = (e, u, o, c, franja) => {
      const y = y0(...sitio(e, u, o));
      palo(e, u, o, y, 0.05, 0.95, c, 0.06);
      palo(e, u, o, y + 0.74, 0.054, 0.09, franja);
    };
    const cierra = (e, a, b, o0, o1) => {   // por fuera y por los lados no se pasa; se entra por la acera
      const c = (u, o) => { const [x, z] = sitio(e, u, o); if (URB.cls(x, z) !== 1) URB.inCell(x, z, 3); };
      for (let u = a; u <= b; u += 0.4) c(u, o1);
      for (let o = o0; o <= o1; o += 0.4) {
        c(a, o);
        c(b, o);
      }
    };
    const borde = (e, a, b) => {   // hasta dónde llega la acera delante de ese tramo
      let m = 9;
      for (let u = a; u <= b; u += 0.5) for (let o = 3; o < m; o += 0.25) if (URB.cls(...sitio(e, u, o)) === 1) m = o;
      return m - 0.15;
    };
    // cada una: lado, de u a u, fondo, y sus colores
    const toldo = (e, a, b, o0, o1, y, H, techo, viga, alto, poste, cada) => {
      const l = b - a, u = (a + b) / 2, d = o1 - o0, o = (o0 + o1) / 2, n = Math.round(l / cada);
      caja(e, u, o, y + H + alto, l + 0.2, 0.07, d + 0.3, techo);
      for (const p of [o0, o1]) caja(e, u, p, y + H, l + 0.1, alto, 0.1, viga);
      for (const p of [a, b]) caja(e, p, o, y + H, 0.1, alto, d, viga);
      for (let i = 0; i <= n; i++) for (const p of [o0, o1]) caja(e, a + l * i / n, p, y, 0.11, H, 0.11, poste);
      return n;
    };
    {   // la de la pizzería: tarima de madera, techo blanco y cortinas recogidas en cada poste
      const e = { o: [422.6, 213.0], t: [-0.9615, -0.2747], n: [0.2747, -0.9615] }, a = 0, b = 13.4, o0 = -4, o1 = 0, y = y0(416, 213), n = toldo(e, a, b, o0, o1, y, 2.55, 0xf4f2ec, 0xeeece6, 0.16, 0x1d1e20, 4.4);
      caja(e, 6.7, -2, y - 0.25, 13.6, 0.33, 4.3, 0x5a4034);
      if (!IS_MOBILE) for (let i = 0; i < 14; i++) caja(e, 6.7, -3.95 + i * 0.3, y + 0.081, 13.5, 0.004, 0.02, 0x3a281f);
      for (let i = 0; i <= n; i++) for (const p of [o0, o1]) {
        const u = a + (b - a) * i / n + (i === n ? -0.2 : 0.2), [x, z] = sitio(e, u, p);
        M.push([new T.CylinderGeometry(0.34, 0.09, 1.35, 9), 0xe9e2d0, [x, y + 1.88, z]], [new T.CylinderGeometry(0.09, 0.24, 1.15, 9), 0xe2dac6, [x, y + 0.63, z]]);
        M.push([new T.CylinderGeometry(0.11, 0.11, 0.08, 9), 0xc9a26a, [x, y + 1.2, z]]);
      }
      for (const u of [2.1, 5.2, 8.3, 11.4]) mesa(e, u, u % 2 > 1 ? -1.5 : -2.5, y + 0.08, 0x3b4a41, 0x4a3b30);
      for (let u = 0.2; u < b; u += 1.9) bolardo(e, u, 0.35, 0x1d1e20, 0xeeeeea);
      cierra(e, a, b, o0 + 1.4, o1);
    }
    {   // la del bar blanco: postes y techo blancos, y los paneles negros agujereados
      const a = 11.6, b = 24, o1 = borde(F, a, b), o0 = o1 - 3, y = yF;
      toldo(F, a, b, o0, o1, y, 2.6, 0xf3f3ef, 0xf6f6f2, 0.12, 0xf6f6f2, 3.1);
      caja(F, 17.8, (o0 + o1) / 2, y - 0.2, 12.5, 0.26, 3.1, 0x3b3835);
      caja(F, 17.8, o1 + 0.06, y + 0.12, 12.4, 1.0, 0.05, 0x202226);
      for (const p of [a, b]) caja(F, p, (o0 + o1) / 2, y + 0.12, 0.05, 1.0, 3, 0x202226);
      if (!IS_MOBILE) for (let i = 0; i < 60; i++) for (let j = 0; j < 4; j++) caja(F, a + 0.25 + i * 0.2, o1 + 0.087, y + 0.3 + j * 0.2, 0.07, 0.07, 0.004, 0x575b60);
      for (let u = a; u <= b + 0.1; u += 2.05) palo(F, u, o1 + 0.14, y, 0.045, 1.2, 0x1a1b1d);
      for (const [i, u] of [13.2, 15.4, 17.7, 20, 22.4].entries()) mesa(F, u, (o0 + o1) / 2 + (i % 2 ? 0.25 : -0.25), y + 0.06, 0x7a5638, 0x1c1d20);
      cierra(F, a, b, o0 + 0.6, o1);
    }
    {   // la negra: tablas negras a media altura, postes gordos y viga ancha
      const a = 39.6, b = 53, o1 = borde(F, a, b), o0 = o1 - 3.2, y = yF, N = 0x17181a;
      const n = toldo(F, a, b, o0, o1, y, 2.45, 0xe9e2d2, N, 0.45, N, 3.3);
      caja(F, 46.3, (o0 + o1) / 2, y - 0.2, 13.5, 0.26, 3.3, 0x4a3a2f);
      for (let i = 0; i <= n; i++) caja(F, a + (b - a) * i / n, o1, y, 0.24, 2.6, 0.24, N);
      caja(F, 46.3, o1, y, 13.4, 1.05, 0.06, 0x1d1e21);
      if (!IS_MOBILE) for (let i = 0; i < 66; i++) caja(F, a + 0.1 + i * 0.2, o1 + 0.035, y + 0.05, 0.02, 0.95, 0.01, 0x34363a);
      for (const p of [a, b]) caja(F, p, (o0 + o1) / 2, y, 0.06, 1.05, 3.2, 0x1d1e21);
      caja(F, 46.3, o1, y + 1.05, 13.4, 0.05, 0.14, 0x2b2c30);
      for (const [i, u] of [41.2, 43.6, 46, 48.6, 51.2].entries()) mesa(F, u, (o0 + o1) / 2 + (i % 2 ? 0.25 : -0.25), y + 0.06, 0xded7c8, 0x2a2320);
      for (let u = a + 0.6; u < b; u += 2.1) bolardo(F, u, o1 + 0.5, 0x17181a, 0xd8d8d4);
      cierra(F, a, b, o0 + 0.6, o1);
    }
    {   // la última: la pérgola blanca con su barandilla y los bolardos naranjas
      const a = 54.2, b = 66.4, o1 = borde(F, a, b), o0 = Math.max(1.6, o1 - 3), y = yF, B = 0xf4f4f0;
      toldo(F, a, b, o0, o1, y, 2.55, 0xeceae4, B, 0.26, B, 3.05);
      for (const h of [0.5, 1.02]) caja(F, 60.3, o1, y + h, 12.2, 0.06, 0.06, B);
      caja(F, 60.3, o1 - 0.12, y + 0.04, 12.1, 0.8, 0.03, 0x4a332b);
      for (const p of [a, b]) for (const h of [0.5, 1.02]) caja(F, p, (o0 + o1) / 2, y + h, 0.06, 0.06, o1 - o0, B);
      for (const u of [56, 58.8, 61.7, 64.6]) mesa(F, u, (o0 + o1) / 2, y, 0xf0efea, 0x8d9296);
      for (let u = a + 0.4; u < b; u += 2.6) {
        bolardo(F, u, o1 + 0.5, 0xe0872a, 0x1d1e20);
        palo(F, u, o1 + 0.5, y0(...sitio(F, u, o1 + 0.5)) + 0.46, 0.057, 0.1, 0x1d1e20);
      }
      cierra(F, a, b, o0 + 0.6, o1);
    }
    for (const u of [9.6, 31, 53.6]) {   // las farolas altas de la acera
      const o = Math.max(3.4, borde(F, u - 0.5, u + 0.5) - 3.6), y = yF - 0.1;
      palo(F, u, o, y, 0.06, 9, 0xf0f0ec, 0.1);
      caja(F, u, o + 0.45, y + 9, 0.3, 0.12, 1.1, 0x3f7fae);
      OBST.push([...sitio(F, u, o), 0.2]);
    }
    for (const [x, z] of [[356, 211.5], [348.5, 215]]) {   // las casetas de madera del solar
      const y = y0(x, z);
      M.push([new T.CylinderGeometry(1.75, 1.75, 2.4, 8), 0x7d4431, [x, y + 1.2, z]], [new T.ConeGeometry(2.1, 0.7, 8), 0x5f4a3e, [x, y + 2.75, z]]);
      M.push([new T.CylinderGeometry(1.8, 1.8, 0.1, 8), 0x5b3023, [x, y + 1.25, z]]);
      OBST.push([x, z, 1.95]);
    }
    {   // la acera, que llega hasta la pared
      const pv = canvasTex(256, 256, c => {
        for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
          const g = 188 + Math.random() * 16 | 0;
          c.fillStyle = `rgb(${g},${g * 0.96 | 0},${g * 0.9 | 0})`;
          c.fillRect(i * 32, j * 32, 32, 32);
          c.strokeStyle = 'rgba(70,64,56,.35)';
          c.strokeRect(i * 32, j * 32, 32, 32);
        }
      }, { repeat: true });
      const m = MAT(0xffffff, 0.92, 0, { map: pv, envMapIntensity: 0.4, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
      for (const e of LADOS) if (e.L > 8) APARCA.suelo([sitio(e, -1, -0.2), sitio(e, e.L + 1, -0.2), sitio(e, e.L + 1, 4.4), sitio(e, -1, 4.4)], m, 3, 0.045, 2.6);
      APARCA.suelo([[412, 216], [404, 214.5], [410, 210.6], [421.5, 211.6], [424.6, 214.5], [425.4, 220.8]], m, 3, 0.05, 2.6);
    }
    const V = { vertexColors: true, side: T.DoubleSide }, barra = canvasTex(32, 64, c => {
      c.clearRect(0, 0, 32, 64);
      c.fillStyle = '#1f5a41';
      c.fillRect(11, 0, 9, 64);
      c.fillRect(0, 0, 32, 5);
      c.fillRect(0, 58, 32, 6);
    }, { repeat: true }), raya = canvasTex(64, 64, c => {
      c.fillStyle = '#f1efe4';
      c.fillRect(0, 0, 64, 64);
      c.fillStyle = '#2c7a55';
      c.fillRect(0, 0, 32, 64);
      c.fillStyle = 'rgba(0,0,0,.12)';
      c.fillRect(0, 54, 64, 3);
    }, { repeat: true });
    for (const [g, m] of [[RG, MAT(VERDE, 0.6, 0.2, { ...V, map: barra, alphaTest: 0.35, color: 0xffffff })], [TG, MAT(0xffffff, 0.85, 0, { ...V, map: raya })]]) {
      const o = new T.Mesh(g.build(), m);
      o.castShadow = !IS_MOBILE && g === TG;
      world.add(o);
    }
    const o = new T.Mesh(mergeParts(M), MAT(0xffffff, 0.75, 0, { vertexColors: true }));
    o.castShadow = !IS_MOBILE;
    o.receiveShadow = true;
    world.add(o);
  }
  return { IDS, LADOS, pinta, bajos, pon };
})();
