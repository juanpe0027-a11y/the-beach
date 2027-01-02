'use strict';
// =====================================================================================
//  PASAR POR UNA CALLE CON COCHES A LOS DOS LADOS SIN PELEARSE CON EL VOLANTE
//  Mira los huecos que tienes delante (a 3, 6, 9 y 12 m) y, donde hay algo cerca por los dos lados, endereza el volante hacia el centro del paso.
//  Mandas tú: si giras de verdad (una esquina, un sitio donde aparcar), no se mete. Lo llama jeep.js al conducir.
//  La forma de los aparcados es la suya, no la de la cuadrícula de 1 m: por ella se perdía hasta un metro de paso a cada lado (roza).
// =====================================================================================
const CALLEJA = (() => {
  const LEJOS = [3, 6, 9, 12], LADO = 4.6, PASO = 0.35;
  let n = 0, giro = 0, de = null;
  const roza = (x, z) => { const c = URB.cls(x, z); return c === 3 || c === 6 && enAuto(x, z, -0.05) || MCIR.valla(x, z); };
  const tapa = (x, z) => roza(x, z) || groundC(x, z) === G_.BUILD || enAuto(x, z, 0.1);

  function hueco(x, z, sx, sz, w) {   // a cuántos metros hacia la derecha queda el centro del paso, o null si es ancho
    const T_ = o => tapa(x + sx * o, z + sz * o) || CAR.near.some(q => q[3] !== 1 && Math.hypot(q[0] - x - sx * o, q[1] - z - sz * o) < q[2]);
    let o = null;
    for (let i = 0; i < 14 && o === null; i++) {   // si justo delante hay algo, el hueco de al lado
      const q = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * PASO;
      if (!T_(q)) o = q;
    }
    if (o === null) return null;
    let a = o, b = o;
    while (a > o - LADO && !T_(a)) a -= PASO;
    while (b < o + LADO && !T_(b)) b += PASO;
    const izq = a > o - LADO, der = b < o + LADO;
    if (izq && der) return b - a > w * 2 - 0.1 ? (a + b) / 2 : null;
    if (!izq && !der) return null;
    // solo por un lado: que no lo roce
    const m = w + 0.75;
    return izq && a > -m ? a + m : der && b < m ? b - m : null;
  }
  function mide(C) {
    const c = Math.cos(C.h), s = Math.sin(C.h);
    let g = 0, p = 0;
    for (const d of LEJOS) {
      if (d > 4 + C.v * 1.6) break;
      const y = hueco(C.x + c * d, C.z + s * d, -s, c, C.K.w);
      if (y === null) continue;
      const k = 1 / (1 + d * 0.12);
      g += Math.atan2(y, d) * k;
      p += k;
    }
    return p ? g / p : 0;
  }
  // ix, lo que gira el jugador; devuelve lo que gira el coche
  function ayuda(C, ix, dt) {
    if (window.__CAC && CACOS.on) return ix;   // en la persecución manda solo el jugador: si no, el coche esquivaba él solo al que persigue
    const via = URB.cls(C.x, C.z);
    if (C.v < 0.8 || C.off || C.K.cross || C.dz > 0.3 || via !== 1 && via !== 6 && via !== 2) { giro = 0; return ix; }
    if (de !== C || n++ % 3 === 0) {
      de = C;
      giro = lerp(giro, clamp(mide(C) * 2.6, -0.85, 0.85), 0.5);
    }
    const mando = Math.abs(ix), k = 1 - smooth(0.35, 0.75, mando);
    return clamp(ix * (1 - 0.35 * k * Math.min(1, Math.abs(giro) * 3)) + giro * k, -1, 1);
  }
  return { ayuda, roza };
})();
