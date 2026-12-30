'use strict';
// =====================================================================================
//  LA CARGA QUE HAY POR EL MUELLE: contenedores, bobinas de acero y palés, que se cogen con las grúas (gruas.js) y las carretillas (carretillas.js).
//  Cada cosa: t (0 contenedor · 1 bobina · 2 palé · 9 carretilla aparcada), id, u, v, y (el suelo de la cosa) y h (hacia dónde está puesta).
//  Por la sala va la lista entera con un número de versión: vale la más nueva.
// =====================================================================================
const CARGA = (() => {
  const { g, Y, mundo, caja } = MUELLE, { cil, rb } = COCHES, ALTO = 2.6, MED = [[6.1, 1.22], [0.95, 0.85], [0.65, 0.65]], ALT = [ALTO, 1.95, 1.35], VC = MAT(0xffffff, 0.6, 0.15, { vertexColors: true });
  const COL = [0xa2433a, 0x2d6688, 0xc89b3b, 0x3b7a4e, 0xd9d5cc, 0x7a2f2a, 0x2f8f9a, 0xc4682a], color = i => COL[(i * 7 + (i >> 3)) % 8];
  const chapa = MAT(0xffffff, 0.7, 0.15, { map: canvasTex(256, 64, (c, w, h) => {
    c.fillStyle = '#fff';
    c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 8) {
      c.fillStyle = 'rgba(0,0,0,.26)';
      c.fillRect(x, 4, 3, h - 8);
      c.fillStyle = 'rgba(0,0,0,.1)';
      c.fillRect(x + 3, 4, 1, h - 8);
    }
    c.fillStyle = 'rgba(0,0,0,.3)';
    for (const y of [3, h - 5]) c.fillRect(0, y, w, 2);
    for (const x of [0, w - 3]) c.fillRect(x, 0, 3, h);
  }) });
  // la bobina va con el agujero a lo ancho: las uñas entran por él
  const alambre = mergeParts([[cil(0.95, 1.5, 26), 0xb4bbc0, [0, 0.97, 0], [Math.PI / 2, 0, 0]], [cil(0.4, 1.54, 16), 0x17191b, [0, 0.97, 0], [Math.PI / 2, 0, 0]],   // la de alambre, brillante y con sus flejes
    ...[-1, 1].flatMap(s => Array.from({ length: 30 }, (_, i) => [new T.BoxGeometry(0.52, i % 5 ? 0.03 : 0.07, 0.03), i % 5 ? 0x7d868c : 0x2c3033, [Math.cos(i * 0.2094) * 0.68, 0.97 + Math.sin(i * 0.2094) * 0.68, s * 0.76], [0, 0, i * 0.2094]])),
    ...[0, 1, 2, 3, 4, 5].map(i => [new T.BoxGeometry(0.03, 0.07, 1.54), 0x2c3033, [Math.cos(i * 1.047) * 0.95, 0.97 + Math.sin(i * 1.047) * 0.95, 0], [0, 0, i * 1.047]])]);
  // de verdad hueca, con las vueltas de la chapa en las caras y sus flejes
  const VU = IS_MOBILE ? 5 : 12, GA = IS_MOBILE ? 26 : 44, torno = P => new T.LatheGeometry(P.map(p => new T.Vector2(...p)), GA), osc = (c, k) => new T.Color(c).multiplyScalar(k).getHex();
  const bob = (c, calzos) => mergeParts([[torno([[0.93, -0.8], [0.95, -0.78], [0.95, 0.78], [0.93, 0.8]]), c, [0, 0.97, 0], [Math.PI / 2, 0, 0]], [torno([[0.32, 0.8], [0.32, 0], [0.32, -0.8]]), osc(c, 0.3), [0, 0.97, 0], [Math.PI / 2, 0, 0]],
    ...[-1, 1].flatMap(s => Array.from({ length: VU }, (_, i) => {
      const a = lerp(0.32, 0.93, i / VU), b = lerp(0.32, 0.93, (i + 1) / VU), f = s * (0.8 + (i % 3) * 0.006), P = [[b, f], [(a + b) / 2, f + s * 0.008], [a, f]];
      return [torno(s > 0 ? P : P.reverse()), osc(c, [0.62, 0.42, 0.74, 0.5][i % 4]), [0, 0.97, 0], [Math.PI / 2, 0, 0]];
    })),
    ...[-0.42, 0, 0.42].map(z => [torno([[0.95, z - 0.02], [0.957, z - 0.018], [0.957, z + 0.018], [0.95, z + 0.02]]), 0x1f2225, [0, 0.97, 0], [Math.PI / 2, 0, 0]]), ...(calzos ? [-0.5, 0.5].map(x => caja(0.2, 0.14, 1.3, 0xb98a58, x, 0.07, 0)) : [])]);
  const pal = c => mergeParts([...[-0.5, 0, 0.5].map(z => caja(1.2, 0.14, 0.12, 0xa87b4c, 0, 0.08, z)), caja(1.2, 0.04, 1.2, 0xb98a58, 0, 0.17, 0), ...[0, 1, 2, 3].map(i => [rb(0.56, 1.1, 0.56, 0.03), c, [i % 2 ? 0.29 : -0.29, 0.75, i > 1 ? 0.29 : -0.29]]), caja(1.18, 0.05, 1.18, 0xe8e6e0, 0, 0.8, 0)]);
  const GEO = [new T.BoxGeometry(12.19, 2.56, 2.44).translate(0, ALTO / 2, 0), [bob(0x9aa1a6, 1), bob(0xa8663c, 1), alambre, bob(0x565c62), bob(0x9aa1a6), bob(0xa8663c)], [pal(0xc79a62), pal(0x2b3a63), pal(0xe8e6e0)]];
  function malla(padre) {   // una cosa suelta, que cambia de forma según lo que lleve
    const c = new T.Mesh(GEO[0], new T.MeshStandardMaterial().copy(chapa)), k = new T.Mesh(GEO[1][0], VC), o = new T.Group();
    for (const m of [c, k]) m.castShadow = m.receiveShadow = true;
    o.add(c, k);
    o.visible = false;
    padre.add(o);
    o.viste = (t, id, aire) => {   // aire: va colgando, sin los calzos
      o.visible = t >= 0;
      c.visible = t === 0;
      k.visible = t > 0;
      if (t === 0) c.material.color.set(color(id));
      else if (t > 0) k.geometry = t === 1 ? GEO[1][id + (aire && id < 2 ? 4 : 0)] : GEO[t][id % GEO[t].length];
    };
    return o;
  }
  // ---- lo que hay ahora, y los huecos para pintarlo y para tropezar con ello
  const S = { L: [], ver: 0, cambia: null }, HUE = Array.from({ length: 72 }, () => {
    const b = [0, 1, 2].map(() => Object.assign([9e4, 9e4, 1], { cg: true }));
    OBST.push(...b);
    return { o: malla(g), b };
  });
  const bobinas = () => Array.from({ length: 8 }, (_, i) => ({ t: 1, id: i % 5 === 2 ? 1 : 0, u: -116 - (i % 4) * 3.2, v: -12 - Math.floor(i / 4) * 4, y: 0, h: 0 }));
  const pales = () => Array.from({ length: 12 }, (_, i) => ({ t: 2, id: i % 3, u: (i < 6 ? -52 : MUELLE.OESTE + 38) + (i % 3) * 2.6, v: -37 - (Math.floor(i / 3) % 2) * 3, y: 0, h: 0 }));   // la mitad, junto al barco del oeste
  // el patio de las carpas: contenedores a tres alturas y bobinas en pirámide
  const P = MUELLE.patio, piramides = () => [-174, -162, -150, -138].flatMap((x, i) => [[-0.97, 0], [0.97, 0], [0, 1.66]].map(([a, y]) => {
    const [u, v] = P(x, -50);
    return { t: 1, id: i % 2 ? 3 : 2, u: u + a, v, y, h: 0 };
  }));
  const pilas = () => Array.from({ length: 12 }, (_, i) => {
    const [u, v] = P(-206 + (i % 2) * 13.4, -62 - (Math.floor(i / 2) % 2) * 3.2);
    return { t: 0, id: 84 + i, u, v, y: Math.floor(i / 4) * ALTO, h: 0 };
  });
  S.L = [...[[6, -38, 80], [20, -38, 81], [34, -38, 82], [20, -43, 83], ...[[0, -40, 96], [14, -40, 97], [0, -45, 98], [14, -45, 99]].map(([u, v, id]) => [MUELLE.OESTE + u, v, id])].map(([u, v, id]) => ({ t: 0, id, u, v, y: 0, h: 0 })), ...bobinas(), ...pales(), ...pilas(), ...piramides()];
  function pinta() {
    HUE.forEach((q, i) => {
      const e = S.L.filter(c => c.t < 9)[i], n = e && e.y < 1 ? (e.t ? 1 : 3) : 0;
      q.o.viste(e ? e.t : -1, e ? e.id : 0);
      if (e) {
        q.o.position.set(e.u, Y + e.y, e.v);
        q.o.rotation.y = -e.h;
      }
      q.b.forEach((b, k) => {
        const d = n === 3 ? (k - 1) * 4.2 : 0, [x, z] = k < n ? mundo(e.u + d * Math.cos(e.h), e.v + d * Math.sin(e.h)) : [9e4, 9e4];
        Object.assign(b, { 0: x, 1: z, 2: n === 3 ? 1.6 : 0.9 });
      });
    });
  }
  function toca() {   // ha cambiado: la nueva lista vale para todos
    S.ver++;
    const cont = S.L.filter(e => e.t === 0);
    if (cont.length > 34) S.L.splice(S.L.indexOf(cont[0]), 1);
    pinta();
  }
  function quita(e) {
    S.L.splice(S.L.indexOf(e), 1);
    toca();
  }
  function deja(t, id, u, v, h, y = 0) {
    S.L.push({ t, id, u, v, y, h });
    toca();
  }
  function repon() {   // cuando quedan pocas bobinas y palés, traen más
    for (const [t, sur, f] of [[1, false, bobinas], [2, false, pales], [1, true, piramides], [0, true, pilas]]) {
      const libre = e => !choca(e.u, e.v, 1);
      if (S.L.filter(e => e.t === t && e.v > 300 === sur).length < 3) S.L.push(...f().filter(e => (sur && t ? [-1, 0, 1].every(k => libre({ u: Math.round(e.u) + k, v: e.v })) : libre(e))));
    }
    toca();
  }
  // cuánto se mete el punto (u, v) con radio r en una cosa; menos de cero, no la toca
  function dentro(e, u, v, r) {
    const c = Math.cos(e.h), s = Math.sin(e.h), du = u - e.u, dv = v - e.v, [a, b] = MED[e.t];
    return Math.min(a + r - Math.abs(du * c + dv * s), b + r - Math.abs(dv * c - du * s));
  }
  const choca = (u, v, r) => S.L.some(e => e.t < 9 && e.y < 1 && dentro(e, u, v, r) > 0);
  const encima = e => S.L.some(q => q !== e && q.t < 9 && q.y > e.y + 0.5 && Math.abs(q.u - e.u) + Math.abs(q.v - e.v) < 3);
  // la altura a la que quedaría algo puesto en (u, v): el suelo o lo alto de un contenedor. NaN: mal apoyado
  function apoyo(t, u, v, h) {
    let y = 0;
    for (const e of S.L) {
      if (e.t > 8) continue;
      const R = MED[t], cr = Math.abs(Math.sin(h - e.h)) > 0.5, a = MED[e.t];
      const c = Math.cos(e.h), s = Math.sin(e.h), x = Math.abs((u - e.u) * c + (v - e.v) * s), z = Math.abs((v - e.v) * c - (u - e.u) * s);
      if (x > a[0] + (cr ? R[1] : R[0]) - 0.1 || z > a[1] + (cr ? R[0] : R[1]) - 0.1) continue;
      if (t === 0 && e.t === 0 && !cr && x < 1.6 && z < 1) y = Math.max(y, e.y + ALTO);
      else return NaN;
    }
    return y;
  }
  const net = st => { if (S.ver) st.gs = [S.ver, ...S.L.flatMap(e => [e.t, e.id, ...[e.u, e.v, e.y, e.h].map(n => Math.round(n * 100) / 100)])]; };
  function recibe(q) {
    if (!q || q[0] <= S.ver) return;
    S.ver = q[0];
    S.L = [];
    for (let i = 1; i + 5 < q.length; i += 6) if (MED[q[i]] || q[i] > 8) S.L.push({ t: q[i], id: q[i + 1], u: q[i + 2], v: q[i + 3], y: q[i + 4], h: q[i + 5] });
    S.L = S.L.filter(e => e.t > 8 || e.v > 0 || !MUELLE.paso(e.u, e.v, e.h, ...MED[e.t]));   // lo que otro haya dejado donde paran los camiones
    pinta();
    if (S.cambia) S.cambia();
  }
  pinta();
  const bobina = c => GEO[1][[4, 5, 2, 3][c]];   // las de la nave (nave.js), sin calzos
  return { S, bobina, ALTO, ALT, MED, color, chapa, malla, quita, deja, repon, toca, choca, encima, apoyo, net, recibe };
})();
