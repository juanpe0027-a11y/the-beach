'use strict';
// =====================================================================================
//  EL MAPA, MÁS ALLÁ DE LO DETALLADO: lo que queda tierra adentro y a los lados sale de la foto de lejos (lejos.jpg, PNOA © IGN), la misma que se
//  ve en el suelo, para que no se note dónde acaba una parte y empieza otra. En el mapa grande se pone la foto (dibuja, lo llama viaje.js); en el
//  pequeño, la foto cubre toda la tierra en cuanto ha llegado (hasta entonces se ven los colores lisos de minimapa.js).
//  Las tres fotos del suelo (suelo_N, suelo_muelle y lejos) tienen el color igualado: si se cambia una, hay que volver a igualarlas.
// =====================================================================================
const MAPALEJOS = (() => {
  const X0 = -5120, Z0 = -1024, PX = 5;   // la esquina de la foto y los metros de cada punto
  let hecho = false, capa = null;
  const foto = () => (LEJOS_T.image && LEJOS_T.image.width ? LEJOS_T.image : null);
  function pequeno() {   // toda la tierra, con las fotos: la de lejos debajo y las cinco de cerca encima
    const im = foto(), T5 = TILES.map(t => t.image);
    if (!im || !T5.every(q => q && q.width)) return;
    hecho = true;
    const c = document.createElement('canvas'), W = mapBg.width, H = mapBg.height;
    c.width = W;
    c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingQuality = 'high';
    const pon = (q, x0, z0, ancho) => {   // u crece hacia el mar (-z) y v hacia el sur (+x)
      const e = ancho / q.width / MAP.m;
      g.setTransform(0, e, -e, 0, (MAP.z1 - z0) / MAP.m, (x0 - MAP.x0) / MAP.m);
      g.drawImage(q, 0, 0);
    };
    pon(im, X0, Z0, 10240);
    T5.forEach((q, i) => pon(q, TERR.x0 + i * 1024, TERR.z0, 1024));
    const f = g.getImageData(0, 0, W, H).data, m = mapBg.getContext('2d'), D = m.getImageData(0, 0, W, H), d = D.data;
    for (let v = 0; v < H; v++) for (let u = 0; u < W; u++) {
      const x = MAP.x0 + (v + 0.5) * MAP.m, z = MAP.z1 - (u + 0.5) * MAP.m, k = groundC(x, z), q = (v * W + u) * 4;
      if (z < -900 || groundH(x, z) <= 0 || k === G_.SEA || k === G_.LAG || k === G_.BASIN || f[q + 3] < 250) continue;
      const l = (f[q] + f[q + 1] + f[q + 2]) / 3;
      for (let i = 0; i < 3; i++) d[q + i] = clamp((l + (f[q + i] - l) * 1.25 - 128) * 1.1 + 128, 0, 255);   // un poco más vivo, que es muy pequeño
    }
    m.putImageData(D, 0, 0);
  }
  function dibuja(g, xy, m) {
    const im = foto();
    if (!im) return;
    if (!capa) {   // la foto sin el mar: solo la tierra de fuera
      capa = document.createElement('canvas');
      capa.width = 1536;
      capa.height = 1024;
      const c = capa.getContext('2d'), k = im.width / 2048;
      c.beginPath();
      for (const P of TERR.f) {
        P.forEach(([x, z], i) => c[i ? 'lineTo' : 'moveTo']((x - X0) / PX - 256, (z - Z0) / PX));
        c.closePath();
      }
      c.clip();
      c.drawImage(im, 256 * k, 0, 1536 * k, im.height, 0, 0, 1536, 1024);
    }
    const s = PX / m, [u, v] = xy(X0 + 256 * PX, Z0);
    g.save();
    g.transform(0, s, -s, 0, u, v);
    g.drawImage(capa, 0, 0);
    g.restore();
  }
  const t = setInterval(() => {
    pequeno();
    if (hecho) clearInterval(t);
  }, 700);
  return { dibuja, listo: () => hecho };
})();
