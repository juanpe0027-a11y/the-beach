'use strict';
// =====================================================================================
//  EL PARAMOTOR, el dibujo: el carro de tres ruedas con dos asientos y la hélice dentro de su jaula redonda, y la vela con sus cajones y sus cordinos.
//  Ejes del carro: +X hacia delante, +Y arriba, +Z a su derecha; el cero, en el suelo.
//  La vela se dibuja entera con una cuenta, así que puede estar tendida en el suelo (k = 0), arriba e hinchada (k = 1) o subiendo:
//  cada punto va de un sitio al otro girando alrededor de los enganches, como sube una de verdad. Sin marcas.
// =====================================================================================
const PARAMOD = (() => {
  const PI = Math.PI, NM = IS_MOBILE, Q = (a, b) => (NM ? b : a), { tubo, piel, cuerpo } = FORMAS;
  const GRAF = 0x23272b, NEG = 0x101214, ALU = 0xb9bec2, AZUL = 0x1c62c8, CUERO = 0x17191c, ROJO = 0xc8261d;
  const EN = [0.02, 1.66, 0.25];   // los enganches de la vela (z, a cada lado)
  const LADOS = [-1, 1], cil = (r, l, n = 16) => new T.CylinderGeometry(r, r, l, n);
  const cano = (P, r, c, n = Q(26, 14)) => [tubo(P, () => r, n, Q(10, 6)), c];
  const torno = (P, n = Q(34, 20)) => new T.LatheGeometry(P.map(p => new T.Vector2(...p)), n);

  // ---- las ruedas: neumático gordo con su dibujo, llanta de tres palos y tapacubos
  function rueda(r) {
    const a = r * 0.3, P = [], g = [];
    for (let i = 0; i <= 14; i++) { const q = -PI * 0.62 + (i / 14) * PI * 1.24; P.push([r - a + a * Math.cos(q), a * 1.15 * Math.sin(q)]); }
    g.push([torno(P, Q(40, 24)), NEG, [0, 0, 0], [PI / 2, 0, 0]]);
    for (let i = 0; i < Q(26, 14); i++) {
      const q = (i / Q(26, 14)) * TAU, s = i % 2 ? 1 : -1;
      g.push([new T.SphereGeometry(0.02, 6, 4), 0x1b1e20, [Math.cos(q) * (r - 0.004), Math.sin(q) * (r - 0.004), s * a * 0.42], [0, 0, q], [0.45, 0.8,
        1.5]]);
    }
    g.push([torno([[0, 0.045], [0.03, 0.045], [0.04, 0.03], [0.05, 0.012], [r * 0.5, 0.004], [r * 0.6, 0.035], [r * 0.68, 0.05], [r * 0.7, 0.045],
      [r * 0.7, -0.045],
      [r * 0.6, -0.035], [r * 0.5, -0.012], [0.05, -0.02], [0, -0.045]], Q(34, 20)), ALU, [0, 0, 0], [PI / 2, 0, 0]]);
    return mergeParts(g);
  }

  // ---- el asiento: base y respaldo acolchados, con su ribete y el cinturón
  function asiento(L, x, y) {
    const base = cuerpo([[-0.2, 0, 0.02, 0.02, 0.02], [-0.17, 0, 0.17, 0.05, 0.05], [0, 0, 0.21, 0.055, 0.06], [0.16, 0.012, 0.2, 0.06, 0.055], [0.2,
      0.01, 0.02, 0.02, 0.02]]);
    const resp = cuerpo([[-0.32, 0, 0.02, 0.02, 0.02], [-0.28, 0, 0.18, 0.05, 0.045], [-0.05, 0, 0.21, 0.05, 0.05], [0.2, 0, 0.19, 0.05, 0.05], [0.32,
      0, 0.13, 0.04, 0.04], [0.35, 0, 0.02, 0.02, 0.02]]);
    L.push([base, CUERO, [x, y, 0], [0, 0, 0.1]], [resp, CUERO, [x - 0.28, y + 0.33, 0], [0, 0, PI / 2 + 0.2]]);
    for (const s of LADOS) {
      L.push(cano([[x - 0.35, y + 0.55, s * 0.1], [x - 0.26, y + 0.5, s * 0.12], [x - 0.2, y + 0.3, s * 0.12], [x - 0.13, y + 0.1, s * 0.15]], 0.014,
        0x2b4f9c, 12),
        cano([[x + 0.19, y - 0.01, s * 0.2], [x, y - 0.01, s * 0.215], [x - 0.17, y - 0.03, s * 0.18]], 0.008, AZUL, 12));
    }
  }

  let HECHO = null;
  function piezas() {
    if (HECHO) return HECHO;
    const N = [], M = [], CX = -1.0, CY = 1.24, RJ = 0.84;
    // el chasis: una quilla curva de la horquilla al motor, y los largueros que suben por los lados
    M.push(cano([[1.02, 0.36, 0], [0.86, 0.33, 0], [0.5, 0.25, 0], [0.1, 0.25, 0], [-0.4, 0.31, 0], [-0.86, 0.5, 0]], 0.03, GRAF, 32));
    for (const s of LADOS) {
      M.push(cano([[0.62, 0.27, s * 0.03], [0.4, 0.3, s * 0.2], [0.1, 0.36, s * 0.29], [-0.3, 0.44, s * 0.31], [-0.72, 0.62, s * 0.28]], 0.021, GRAF),
        cano([[-0.06, 0.38, s * 0.3], [-0.13, 0.8, s * 0.33], [-0.1, 1.2, s * 0.31], [EN[0], EN[1], s * EN[2]]], 0.021, AZUL),
          // los brazos de los que cuelga
        cano([[-0.8, 1.7, s * 0.22], [-0.5, 1.72, s * 0.25], [-0.2, 1.7, s * 0.25], [EN[0] + 0.05, EN[1], s * EN[2]]], 0.018, AZUL),
        cano([[-0.72, 0.62, s * 0.28], [-0.82, 1.1, s * 0.3], [-0.84, 1.45, s * 0.27], [-0.8, 1.7, s * 0.22]], 0.02, GRAF),
        cano([[-0.2, 0.42, s * 0.3], [-0.45, 0.34, s * 0.5], [-0.62, 0.24, s * 0.68]], 0.025, GRAF, 14),   // los brazos de las ruedas de atrás
        cano([[-0.74, 0.64, s * 0.28], [-0.72, 0.45, s * 0.48], [-0.63, 0.27, s * 0.66]], 0.016, ALU, 12));
      // los guardabarros de las ruedas de atrás, y los estribos
      const gu = piel(Q(18, 10), 4, (u, v) => { const a = 0.35 + u * 2.1, b = (v - 0.5) * 2; return [-0.62 + Math.cos(a) * (0.29 - 0.022 * b * b),
        0.23 + Math.sin(a) * (0.29 - 0.022 * b * b), s * 0.76 + b * 0.085]; });
      M.push([gu, AZUL], cano([[0.5, 0.29, s * 0.05], [0.56, 0.27, s * 0.16], [0.54, 0.27, s * 0.27]], 0.014, ALU, 10));
      // el anclaje: mosquetón y la cinta que sube
      M.push([new T.TorusGeometry(0.035, 0.008, 8, 16), ALU, [EN[0], EN[1] + 0.03, s * EN[2]], [0, 0.5, 0], [0.8, 1.35, 1]]);
      // los escapes y los amortiguadores del motor
      M.push([new T.SphereGeometry(0.035, 10, 8), NEG, [-0.78, 1.0, s * 0.2]], [new T.SphereGeometry(0.035, 10, 8), NEG, [-0.78, 1.4, s * 0.17]]);
    }
    // delante: la horquilla con sus dos barras y el manillar donde van los pies
    for (const s of LADOS) M.push(cano([[0.98, 0.42, s * 0.03], [1.03, 0.4, s * 0.085], [1.08, 0.2, s * 0.09]], 0.014, ALU, 12));
    M.push(cano([[0.9, 0.42, -0.27], [0.95, 0.43, -0.15], [0.97, 0.42, 0], [0.95, 0.43, 0.15], [0.9, 0.42, 0.27]], 0.015, ALU, 20), [cil(0.03, 0.12),
      GRAF, [0.98, 0.42, 0]]);
    // el morro: una nariz redondeada que tapa la quilla, y el reloj del motor
    M.push([cuerpo([[0.5, 0.3, 0.02, 0.02, 0.02], [0.56, 0.33, 0.1, 0.07, 0.05], [0.75, 0.42, 0.13, 0.11, 0.08], [0.9, 0.5, 0.09, 0.1, 0.07], [0.98,
      0.53, 0.02, 0.02, 0.02]]), AZUL]);
    M.push([cil(0.035, 0.03, 18), NEG, [0.72, 0.6, 0.0], [0, 0, 0.7]]);
    asiento(N, 0.2, 0.44);
    asiento(N, -0.36, 0.62);
    // el motor: dos cilindros con aletas, la correa, el escape con su silencioso y el depósito
    M.push([cuerpo([[-0.95, 1.12, 0.02, 0.02, 0.02], [-0.92, 1.12, 0.13, 0.13, 0.13], [-0.75, 1.12, 0.14, 0.14, 0.14], [-0.7, 1.12, 0.02, 0.02,
      0.02]]), 0x5a6066]);
    for (const s of LADOS) {
      for (let i = 0; i < Q(8, 5); i++) M.push([cil(0.088 - (i === 0 ? 0.01 : 0), 0.011, Q(24, 14)), 0x3a3f44, [-0.8, 1.13, s * (0.15 + i * Q(0.02,
        0.032))], [PI / 2, 0, 0]]);
      M.push([cil(0.07, 0.19), 0x4b5157, [-0.8, 1.13, s * 0.22], [PI / 2, 0, 0]], [new T.SphereGeometry(0.075, 14, 10), 0x2a2d31, [-0.8, 1.13,
        s * 0.31], [0, 0, 0], [1, 1, 0.45]]);
      M.push(cano([[-0.82, 1.06, s * 0.2], [-0.8, 0.93, s * 0.22], [-0.76, 0.84, s * 0.14], [-0.74, 0.82, 0]], 0.02, 0x8a6a4c, 14));
    }
    M.push([cuerpo([[-0.2, 0, 0.02, 0.02, 0.02], [-0.17, 0, 0.055, 0.055, 0.055], [0.15, 0, 0.06, 0.06, 0.06], [0.2, 0, 0.02, 0.02, 0.02]]), 0x9a8f84,
      [-0.72, 0.78, 0], [0, PI / 2, 0]]);
    M.push([cil(0.055, 0.035, 22), ALU, [CX + 0.05, 1.12, 0], [0, 0, PI / 2]], [cil(0.1, 0.035, 26), GRAF, [CX + 0.05, CY + 0.12, 0], [0, 0, PI / 2]],
      cano([[CX + 0.05, 1.07, 0.05], [CX + 0.05, 1.2, 0.09], [CX + 0.05, 1.36, 0.1], [CX + 0.05, 1.46, 0], [CX + 0.05, 1.36, -0.1], [CX + 0.05, 1.2,
        -0.09], [CX + 0.05, 1.07, -0.05]], 0.012, NEG, 28));
    N.push([cuerpo([[-0.16, 0, 0.02, 0.02, 0.02], [-0.14, 0, 0.17, 0.09, 0.09], [0.12, 0, 0.17, 0.1, 0.09], [0.15, 0, 0.02, 0.02, 0.02]]), 0xd9dcd2,
      [-0.52, 0.42, 0]], [cil(0.03, 0.03), ROJO, [-0.5, 0.53, 0.09]]);
    // la jaula: dos aros, los palos que los unen, los radios y la red de cordino
    const cerca = CX + 0.13, lejos = CX - 0.13;
    for (const [x, r] of [[cerca, RJ - 0.02], [lejos, RJ]]) M.push([new T.TorusGeometry(r, 0.019, 10, Q(64, 36)), AZUL, [x, CY, 0], [0, PI / 2, 0]]);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU, c = Math.cos(a), s = Math.sin(a);
      M.push(cano([[cerca, CY + c * (RJ - 0.02), s * (RJ - 0.02)], [CX, CY + c * (RJ + 0.02), s * (RJ + 0.02)], [lejos, CY + c * RJ, s * RJ]], 0.009,
        AZUL, 6));
      if (i % 2 === 0) M.push(cano([[cerca, CY + c * 0.1, s * 0.1], [cerca + 0.02, CY + c * 0.5, s * 0.5], [cerca, CY + c * (RJ - 0.02),
        s * (RJ - 0.02)]], 0.011, AZUL, 8));
    }
    for (const r of [0.3, 0.5, 0.68]) M.push([new T.TorusGeometry(r, 0.0028, 4, Q(48, 26)), 0xe3e6e8, [cerca + 0.012, CY, 0], [0, PI / 2, 0]]);
    if (!NM) for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU; M.push([cil(0.0024, RJ - 0.22, 4), 0xe3e6e8, [cerca + 0.012,
      CY + Math.cos(a) * (RJ + 0.18) / 2, Math.sin(a) * (RJ + 0.18) / 2], [a, 0, 0]]); }
    // la hélice, de tres palas retorcidas y con la punta redonda
    const H = [[cuerpo([[-0.09, 0, 0.004, 0.004, 0.004], [-0.05, 0, 0.04, 0.04, 0.04], [0.03, 0, 0.055, 0.055, 0.055], [0.05, 0, 0.004, 0.004,
      0.004]], 12, 14), GRAF]];
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * TAU, pala = piel(Q(18, 10), Q(12, 8), (u, v) => {
        const r = 0.03 + u * 0.73, w = 0.085 * Math.pow(Math.sin(PI * clamp(0.16 + u * 0.8, 0, 1)), 0.6) * (u > 0.93 ? Math.sqrt(Math.max(0.02,
          1 - ((u - 0.93) / 0.07) ** 2)) : 1), t = 1.05 - 0.75 * u, q = v * TAU;
        const p = Math.cos(q) * w, e = Math.sin(q) * (0.016 - 0.011 * u) + 0.01 * (1 - (p / (w || 1)) ** 2);
        const x = p * Math.sin(t) + e * Math.cos(t), z = p * Math.cos(t) - e * Math.sin(t);
        return [x, r * Math.cos(a) - z * Math.sin(a), r * Math.sin(a) + z * Math.cos(a)];
      });
      H.push([pala, u => u, [0, 0, 0]]);
      H[H.length - 1][1] = 0x17191b;
    }
    // la vela metida en su saco, para cuando se la llevan rodando
    const saco = [[cuerpo([[-0.42, 0, 0.02, 0.02, 0.02], [-0.38, 0, 0.17, 0.15, 0.1], [-0.1, 0.01, 0.22, 0.2, 0.11], [0.2, 0, 0.21, 0.18, 0.11],
      [0.38, 0, 0.15, 0.13, 0.1], [0.42, 0, 0.02, 0.02, 0.02]]), 0x2a3f7a, [0, 0, 0], [0, PI / 2, 0]],
      ...LADOS.map(s => [new T.TorusGeometry(0.17, 0.012, 6, 22), NEG, [0, 0.03, s * 0.2], [0, 0, 0], [1.28, 1.05, 1]])];
    return HECHO = { M: mergeParts(M), N: mergeParts(N), H: mergeParts(H), D: rueda(0.2), T: rueda(0.235), saco: mergeParts(saco), CX, CY, RJ };
  }

  // =====================================================================================
  //  LA VELA
  // =====================================================================================
  const CAJ = 38, NJ = CAJ * Q(4, 2), NI = Q(24, 16), RA = 7.1, FI = 0.8, Y0 = 9;   // cajones, cuadros; el radio del arco, lo que abre y lo alta que va
  const cuerda = u => 2.7 * Math.sqrt(Math.max(0.05, 1 - 0.95 * Math.pow(Math.abs(u), 2.4)));
  const perfil = s => 0.88 * (0.2969 * Math.sqrt(s) - 0.126 * s - 0.3516 * s * s + 0.2843 * s ** 3 - 0.1015 * s ** 4);
  const hin = u => { const q = Math.abs(Math.sin(PI * CAJ * (u + 1) / 2)); return 0.8 + 0.2 * Math.pow(q, 0.55); };
    // cada cajón, abombado entre sus costillas
  // s: de 0 (delante) a 1 (detrás); a: 1 por arriba, −1 por abajo
  function arriba(u, s, a, o) {
    const c = cuerda(u), f = u * FI, h = c * perfil(s) * hin(u) * (a > 0 ? 1.05 : 0.38) * a, r = RA + h;
    o[0] = 0.95 + 0.28 * (c - 2.7) - s * c + 0.03 * h; o[1] = Y0 - RA + r * Math.cos(f); o[2] = r * Math.sin(f);
  }
  // tendida detrás del carro, en herradura, boca arriba y con sus arrugas
  function abajo(u, s, a, o) {
    const c = cuerda(u) * 0.95, z = u * 5.25, x = -3.9 + 1.5 * u * u - (1 - s) * c;
    const ar = Math.sin(x * 3.1 + z * 1.7) * Math.sin(z * 2.3 - x * 0.9) + 0.6 * Math.sin(z * 5.1 + x * 2.2),
      q = Math.pow(Math.abs(Math.sin(PI * CAJ * (u + 1) / 2)), 0.6);
    const g = 0.05 + 0.12 * q * Math.sin(PI * clamp(0.12 + 0.8 * s, 0, 1)) + 0.09 * Math.max(0, ar) + 0.2 * Math.exp(-s * 9) * (0.4 + 0.6 * q);
    o[0] = x + 0.07 * ar; o[1] = a < 0 ? g + 0.09 : 0.05; o[2] = z + 0.05 * Math.sin(x * 4 + u * 9);
  }
  const A0 = [0, 0, 0], A1 = [0, 0, 0];
  function punto(u, s, a, k, suelo, o) {
    arriba(u, s, a, A1);
    if (k >= 1) { o[0] = A1[0]; o[1] = A1[1]; o[2] = A1[2]; return; }
    abajo(u, s, a, A0);
    const [ex, ey] = EN, r0 = Math.hypot(A0[0] - ex, A0[1] - ey), r1 = Math.hypot(A1[0] - ex, A1[1] - ey);
    const t0 = Math.atan2(A0[1] - ey, A0[0] - ex), t1 = Math.atan2(A1[1] - ey, A1[0] - ex), T0 = t0 < 0 ? t0 + TAU : t0;
    const q = k * k * (3 - 2 * k), r = lerp(r0, r1, Math.min(1, q * 1.15)), t = lerp(T0, t1, q),
      w = Math.sin(PI * k) * 0.35 * Math.sin(u * 9 + k * 7 + s * 3);
    o[0] = k ? ex + Math.cos(t) * r + w * 0.4 : A0[0]; o[1] = k ? Math.max(0.03, ey + Math.sin(t) * r + w * 0.3) : A0[1]; o[2] = lerp(A0[2], A1[2], q);
    if (suelo) o[1] += suelo(o[0], o[2]) * (1 - q);
  }
  // el dibujo de la tela, uno por color: [vela, puntas, raya clara, raya]
  const COL = [['#12805c', '#f0c21c', '#f3f7ef', '#7fd0a2'], ['#e8641a', '#23262b', '#fbf3e6', '#f7b52a'], ['#1546b4', '#d5251f', '#f4f6f8', '#4fa9e6'],
    ['#c31d33', '#f4f5f6', '#ffffff', '#2a2d33'], ['#5b2fa0', '#18b6c4', '#f6f2fb', '#e85fa4']];
  const TELA = [];
  const tela = i => TELA[i] ||= canvasTex(Q(2048, 1024), 512, (g, W, H) => {
    const [a, b, c, d] = COL[i], x = u => (u + 1) / 2 * W;
    g.fillStyle = a; g.fillRect(0, 0, W, H);
    for (const m of [0, 1]) for (const s of LADOS) {   // arriba (m = 0) y abajo: las puntas y dos rayas en curva
      const y0 = m ? H : 0, y1 = H / 2, curva = (u0, u1, col) => {
        g.fillStyle = col; g.beginPath(); g.moveTo(x(s * u0), y0); g.quadraticCurveTo(x(s * (u0 + 0.02)), (y0 + y1) / 2, x(s * (u0 - 0.16)), y1);
        g.lineTo(x(s * (u1 - 0.16)), y1); g.quadraticCurveTo(x(s * (u1 + 0.02)), (y0 + y1) / 2, x(s * u1), y0); g.fill();
      };
      curva(0.46, 0.53, d); curva(0.56, 0.74, c); curva(0.74, 1.2, b);
    }
    for (let k = 0; k <= CAJ; k++) {   // las costuras de las costillas, con su sombra a un lado
      const X = k / CAJ * W, s = g.createLinearGradient(X - W / CAJ / 2, 0, X + W / CAJ / 2, 0);
      s.addColorStop(0, 'rgba(0,0,0,0)'); s.addColorStop(0.42, 'rgba(0,0,0,.13)'); s.addColorStop(0.5, 'rgba(0,0,0,.34)'); s.addColorStop(0.58,
        'rgba(255,255,255,.1)'); s.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = s; g.fillRect(X - W / CAJ / 2, 0, W / CAJ, H);
      if (k === CAJ) continue;
      g.fillStyle = 'rgba(6,9,14,.93)'; g.beginPath(); g.ellipse(X + W / CAJ / 2, H * 0.535, W / CAJ * 0.36, H * 0.02, 0, 0, TAU); g.fill();
        // las bocas, por debajo del borde de delante
    }
    g.strokeStyle = 'rgba(0,0,0,.16)'; g.lineWidth = 1.5; for (const v of [0.15, 0.3, 0.42, 0.62, 0.72, 0.86]) { g.beginPath(); g.moveTo(0, v * H);
      g.lineTo(W, v * H); g.stroke(); }
  });
  // los cordinos: cuatro filas de delante a atrás; cada tirante se abre en dos a media altura
  const FILAS = [0.1, 0.34, 0.6, 0.86], REP = [0.1, 0.27, 0.44, 0.61, 0.78, 0.94], TINTE = [[0.82, 0.16, 0.12], [0.9, 0.72, 0.16], [0.85, 0.87, 0.9],
    [0.2, 0.42, 0.8]];
  function vela(i) {
    const g = new T.BufferGeometry(), n = (NI + 1) * (NJ + 1), uv = new Float32Array(n * 2), ix = [];
    for (let j = 0; j <= NJ; j++) for (let k = 0; k <= NI; k++) {
      const m = j * (NI + 1) + k; uv[m * 2] = j / NJ; uv[m * 2 + 1] = 1 - k / NI;
      if (j < NJ && k < NI) ix.push(m, m + 1, m + NI + 1, m + 1, m + NI + 2, m + NI + 1);
    }
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(ix);
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ map: tela(i), roughness: 0.62, metalness: 0, side: T.DoubleSide, emissive: 0xffffff,
      emissiveMap: tela(i), emissiveIntensity: 0.1 }));
    const nl = FILAS.length * 2 * (REP.length / 2) * 3, L = new T.BufferGeometry(), C = new Float32Array(nl * 6);
    L.setAttribute('position', new T.BufferAttribute(new Float32Array(nl * 6), 3)); L.setAttribute('color', new T.BufferAttribute(C, 3));
    for (let q = 0; q < nl; q++) for (let e = 0; e < 2; e++) C.set(TINTE[Math.floor(q / (nl / FILAS.length))], (q * 2 + e) * 3);
    const l = new T.LineSegments(L, new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.8 }));
    m.castShadow = m.receiveShadow = true; m.frustumCulled = l.frustumCulled = false;
    return { m, l, k: -1 };
  }
  const p = [0, 0, 0], p2 = [0, 0, 0];
  // la pone a la altura k (0, en el suelo; 1, arriba). suelo(x, z): lo que sube o baja el terreno allí respecto al carro
  function pon(V, k, suelo) {
    const P = V.m.geometry.attributes.position, A = P.array;
    for (let j = 0, q = 0; j <= NJ; j++) for (let i = 0; i <= NI; i++, q += 3) {
      const u = (j / NJ) * 2 - 1, w = (i / NI) * 2 - 1, s = w * w;   // más puntos delante, donde es más redonda
      punto(u * 0.999, s, w < 0 ? 1 : -1, k, suelo, p); A[q] = p[0]; A[q + 1] = p[1]; A[q + 2] = p[2];
    }
    P.needsUpdate = true; V.m.geometry.computeVertexNormals();
    const B = V.l.geometry.attributes.position.array; let q = 0;
    const raya = (a, b) => { B.set(a, q); B.set(b, q + 3); q += 6; };
    for (const s of FILAS) for (const d of LADOS) for (let r = 0; r < REP.length; r += 2) {
      punto(d * REP[r], s, -1, k, suelo, p); punto(d * REP[r + 1], s, -1, k, suelo, p2);
      const h = [EN[0], EN[1] + 0.06, d * EN[2]], n = [0, 1, 2].map(e => lerp(h[e], (p[e] + p2[e]) / 2, 0.64));
      if (k < 1) n[1] = lerp(0.05 + (suelo ? suelo(n[0], n[2]) : 0), n[1], smooth(0, 0.35, k));
      raya(h, n); raya(n, p); raya(n, p2);
    }
    V.l.geometry.attributes.position.needsUpdate = true; V.k = k;
  }

  // ---- uno entero
  const met = MAT(0xffffff, 0.38, 0.35, { vertexColors: true, side: T.DoubleSide }), bla = MAT(0xffffff, 0.72, 0.02, { vertexColors: true,
    side: T.DoubleSide });
  const goma = MAT(0xffffff, 0.8, 0.05, { vertexColors: true });
  const borrosa = new T.MeshBasicMaterial({ color: 0x1b1f24, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide });
  function haz(i) {
    const G = piezas(), g = new T.Group(), V = vela(i), malla = (q, m) => { const o = new T.Mesh(q, m); o.castShadow = o.receiveShadow = true; return o; };
    const heli = malla(G.H, met), disco = new T.Mesh(new T.CircleGeometry(0.76, Q(40, 24)), borrosa.clone()), saco = malla(G.saco, bla);
    g.add(malla(G.M, met), malla(G.N, bla), heli, disco, saco, V.m, V.l);
    heli.position.set(G.CX, G.CY, 0); disco.position.set(G.CX - 0.01, G.CY, 0); disco.rotation.y = PI / 2; disco.visible = false;
    saco.position.set(-0.34, 0.86, 0); saco.visible = false;
    const wheels = [[1.08, 0.2, 0, G.D], [-0.62, 0.235, -0.76, G.T], [-0.62, 0.235, 0.76, G.T]].map(([x, y, z, q]) => { const o = new T.Group();
      o.add(malla(q, goma)); o.position.set(x, y, z); g.add(o); return o; });
    scene.add(g);
    return { g, wheels, heli, disco, saco, V, dress(st, spin) { wheels.forEach((w, k) => { w.rotation.y = k ? 0 : -st;
      w.children[0].rotation.z = -spin; }); } };
  }
  return { haz, pon, COL, EN };
})();
