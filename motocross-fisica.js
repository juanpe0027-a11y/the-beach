'use strict';
// =====================================================================================
//  LA FÍSICA DE LAS MOTOS DE MOTOCROSS Y DE LOS BUGGYS: un cuerpo que sube, baja y cabecea sobre dos ruedas (o dos ejes), cada una con su muelle.
//  Sin dibujo ni mandos (motocross.js y buggys.js), así que se puede probar sola: solo pregunta por la altura del suelo. Es la misma para los dos; lo que
//  los distingue son los números: la moto es ligera y salta y gira mucho; el buggy pesa, despega menos, cae antes y se traga los baches.
//  - En el suelo mandan los muelles: la rampa la empuja hacia arriba, y al caer se hunde y rebota según el golpe y según qué rueda toca antes.
//  - El piloto se encoge (carga) y se estira: ese tirón, si aún hay rueda en el suelo, es más salto. En el borde de la rampa es cuando más sirve.
//  - Su peso (−1 atrás, 1 delante) levanta la rueda de delante con gas, y en el aire la hace girar. Al soltar no se para en seco: sigue con inercia,
//    y para clavarla hay que soltar antes o echar el peso al otro lado. Casi derecha, el piloto la endereza solo.
//  - La gravedad es de juego: arriba del todo flota un poco, para que dé tiempo al truco, y cae más deprisa.
//  b = { y: altura del peso, vy, th: cabeceo (+ morro arriba, sin dar la vuelta a cero), om: lo que gira, q: lo hundido de cada muelle [delante, detrás] }
// =====================================================================================
const MXFIS = (() => {
  const MOTO = {
    CM: 0.72, AX: 0.755, G: 10.5, HUNDE: 0.066,   // altura del peso, media distancia entre ejes, gravedad y lo que se hunde parada
    K: 79.5, CC: 4.6, CR: 8.5, TOPE: 0.23, KT: 800, I: 0.34,   // muelle, freno al hundirse y al estirarse, final del recorrido y lo que cuesta hacerla cabecear
    ENCOGE: 0.13, TIRON: 3.6, TT: 0.09,   // lo que se encoge el piloto, lo que gana al estirarse (m/s) y en cuánto tiempo
    GIRO: 7.3, AG: 30,   // lo más que gira en el aire (rad/s) y con cuánta fuerza
    MAS: 0.42, PE: 1, GAS: 1.6, FRE: 2.6, REC: 20,   // lo que el juego añade al salto, lo que pesa en el aire, lo que cabecea con gas y freno, y cómo se endereza
  };
  const BUGGY = { CM: 0.52, AX: 1.07, G: 10.5, HUNDE: 0.085, K: 61.8, CC: 5.2, CR: 7, TOPE: 0.2, KT: 620, I: 0.62, ENCOGE: 0, TIRON: 0, TT: 0.09, GIRO: 0, AG: 0,
    MAS: 0.2, PE: 1.18, GAS: 3.4, FRE: 4.2, REC: 9, TUM: 0.7, VYM: 7 };
  const vuelta = a => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));
  function hace(C) {
    const nueva = (y, th = 0) => ({ y: y + C.CM, vy: 0, th, om: 0, q: [C.HUNDE, C.HUNDE], carga: 0, enc: 0, tiron: 0, fuerza: 0, aire: 0, toca: 2, golpe: 0 });
    const peso = vy => (vy > 2.5 ? C.G : vy > -1.5 ? 0.8 * C.G : 1.22 * C.G) * C.PE;   // lo que tira hacia abajo en el aire

    // cuánto sirve estirarse aquí (0 a 1): todo justo en el borde de una rampa, y menos cuanto más falte para llegar. En llano, un saltito
    function atina(v, suelo) {
      const p = (suelo(0.4) - suelo(-0.8)) / 1.2;
      if (p < 0.08) return 0.75;
      let d = 0;
      while (d < 8 && suelo(d + 0.9) - suelo(d + 0.4) > p * 0.25) d += 0.4;
      const t = d / Math.max(v, 3);
      return 1 - 0.65 * lim((t - 0.13) / 0.27, 0, 1);
    }
    // dt: segundos. m: { v, gas, freno, w: el peso, b: encogido, busca: cabeceo con el que conviene caer }
    // suelo(d, e): altura a d metros por delante del morro, habiendo avanzado e metros por donde va (en un derrape no es lo mismo)
    function paso(b, dt, m, suelo) {
      const n = Math.max(1, Math.ceil(dt / 0.0042)), h = dt / n;
      b.golpe = 0;
      // encogerse tarda un tercio de segundo; al soltar, el tirón
      if (m.b && !b.tiron) b.carga = Math.min(1, b.carga + dt * 3);
      else if (b.carga > 0 && !m.b) {
        if (b.carga > 0.12) {
          b.tiron = C.TT;
          b.fuerza = b.carga * atina(m.v, suelo);
        }
        b.carga = 0;
      }
      for (let i = 1; i <= n; i++) {
        b.enc += lim(b.carga - b.enc, -4 * h, 4 * h);   // las piernas se estiran poco a poco: el salto lo da el tirón, no el muelle
        const c = Math.cos(b.th), s = Math.sin(b.th), L = C.CM + C.HUNDE - C.ENCOGE * b.enc, atras = (i / n - 1) * m.v * dt;
        let N = 0, par = 0, toca = 0;
        for (let k = 0; k < 2; k++) {
          const a = k ? -C.AX : C.AX, px = a * c + L * s, d = c > 0.2 ? (suelo(px, atras) - (b.y + a * s - L * c)) / Math.max(0.45, c) : 0;
          if (d <= 0) { b.q[k] = 0; continue; }
          const vd = (d - b.q[k]) / h;
          const f = Math.max(0, C.K * d + (vd > 0 ? C.CC : C.CR) * lim(vd, -14, 14) + (d > C.TOPE ? C.KT * (d - C.TOPE) + 16 * vd : 0));
          b.q[k] = d;
          N += f;
          par += f * px;
          toca++;
        }
        if (b.tiron > 0) {
          if (toca) b.vy += (C.TIRON * b.fuerza * h) / C.TT;
          b.tiron = Math.max(0, b.tiron - h);
        }
        let al = par / C.I;
        if (toca) {
          // el gas y el freno la cabecean, y el peso del piloto también. Con gas y el peso atrás se aguanta sobre la rueda de atrás
          const p = Math.atan((suelo(C.AX) - suelo(-C.AX)) / (2 * C.AX)), rel = vuelta(b.th - p);
          al += ((m.gas > 0.2 ? C.GAS * m.gas : 0) - (m.freno ? C.FRE : 0) - 2.4 * m.w) / C.I;
          const cab = m.gas > 0.3 && m.w < -0.45 && m.v > 2 ? 0.2 - 0.62 * m.w : m.freno && m.w > 0.45 && m.v > 4 ? -0.62 * m.w : 0;
          if (cab) al = lim(34 * (cab - rel) - 9.5 * b.om, -30, 30);   // el piloto la equilibra
          else if (toca === 1 && Math.abs(rel) > 0.12 && Math.abs(rel) < 1.1) al = lim(-18 * rel - 5 * b.om, -16, 16);   // sobre una rueda, sin pedirlo: baja
          else if (toca === 1) al -= 5 * b.om;
          else al -= 3 * b.om;
        } else {
          const quiere = -m.w * C.GIRO, e = vuelta(m.busca - b.th);
          if (Math.abs(m.w) > 0.12) b.om += lim(quiere - b.om, -C.AG * h, C.AG * h);
          else if (Math.abs(e) < 0.6 && Math.abs(b.om) < 4) al = C.REC * (e - 0.4 * b.om);
          else al = -1.9 * b.om;
        }
        if (toca && !b.toca) b.golpe = Math.max(b.golpe, (m.v * (suelo(0, 0.5) - suelo(0, -0.5))) - b.vy);   // lo que choca contra la cuesta donde cae
        if (!toca && b.toca) {
          // sale de una rampa: el juego le da algo más de altura que la de verdad, y el morro va donde lleve el peso el piloto
          const a = suelo(0, atras - 0.5), p = Math.min(a - suelo(0, atras - 1.7), (a - suelo(0, atras - 3.7)) * 0.6) / 1.2;   // un bache no es una rampa
          if (p > 0.09 && b.vy > 1.2 && m.v > 4) {
            b.vy += C.MAS * Math.min(b.vy, m.v * p) * (1 - 0.85 * lim((m.v * p - 4) / 3.5, 0, 1));   // en las muy empinadas no hace falta
            b.om = 0.35 * b.om - 1.1 * m.w;
          }
          if (C.VYM) b.vy = Math.min(b.vy, C.VYM);   // lo que pesa no sale disparado al subirse cruzado a un peralte
        }
        b.om = lim(b.om + al * h, -9, 9);
        b.th += b.om * h;
        if (C.TUM && Math.abs(b.th) > C.TUM) {   // el buggy no vuelca: pesa demasiado
          b.th = lim(b.th, -C.TUM, C.TUM);
          b.om *= -0.1;
        }
        b.vy += (N * c - (toca ? C.G : peso(b.vy))) * h;
        b.y += b.vy * h;
        b.toca = toca;
      }
      b.aire = b.toca ? 0 : b.aire + dt;
      return b;
    }
    // cuánto le queda en el aire y qué cuesta hay donde va a caer: [segundos, cabeceo]
    function cae(b, v, suelo) {
      let y = b.y - C.CM, vy = b.vy;
      for (let t = 0.08; t < 4; t += 0.08) {
        vy -= peso(vy) * 0.08;
        y += vy * 0.08;
        if (y <= suelo(0, v * t)) return [t, Math.atan((suelo(0.8, v * t) - suelo(-0.8, v * t)) / 1.6)];
      }
      return [4, 0];
    }
    return { C, nueva, paso, cae, vuelta, peso };
  }
  return { ...hace(MOTO), buggy: hace(BUGGY) };
})();
