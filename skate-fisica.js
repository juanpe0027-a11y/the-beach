'use strict';
// =====================================================================================
//  EL SKATE, cómo rueda: empujar, girar, saltar, los trucos en el aire, deslizar por barandillas y bordillos, el manual y las caídas.
//  Vale igual para ti y para los que patinan solos (skate.js): paso(k, c, dt) mueve a k según lo que pida c. También hace la tabla y la postura.
//
//  EL EMPUJE (k.pu, 0 … 1.25; -1 = no empuja): 0-0.22 baja el pie de atrás y lo planta delante · 0.22-0.5 pisa y tira hacia atrás · 0.5-0.66 sale por detrás
//  · 0.66-1 vuelve a la tabla · 1-1.25 en vez de volver, adelanta el pie para el siguiente empujón. Mientras, el cuerpo mira hacia delante
//
//  k: x, y, z · h, hacia dónde va (x = cos h, z = sin h) · v · vy · air · rail (lo que está deslizando) · yaw, lo girado sobre la tabla (π = al revés)
//     fl, lo que le queda por girar a la tabla · gi, lo que le queda por girar a él · man, en manual · eq, el equilibrio (−1 … 1) · cae, segundos en el suelo
//  c: ix, iy (la palanca) · salta (0 … 1, al soltar) · flip · gira (radianes) · manual
//  Los raíles son listas de puntos [x, y, z]: los da el paseo (PASEO.RAILES). Lo que se puede pasar por encima lleva su altura en OBST (al o va)
// =====================================================================================
const SKF = (() => {
  const G = 10.5, VMAX = 7.4, PI = Math.PI, MESA = 0.112;   // MESA: a qué altura van los pies
  const nuevo = o => ({ x: 0, y: 0, z: 0, h: 0, v: 0, vy: 0, air: false, rail: null, yaw: 0, fl: 0, gi: 0, gy: 0, man: false, eq: 0, ma: 0, cae: 0, pu: -1, cr: 0, le: 0, t: 0, com: [], pts: 0, ban: 0, cx: 9e9, cz: 9e9, O: [], ...o });

  // =====================================================================================
  //  LOS RAÍLES
  // =====================================================================================
  let RA = null;
  function railes() {
    return RA ||= PASEO.RAILES.map(({ P, n }) => {
      const L = [0];
      for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]));
      const X = P.map(p => p[0]), Z = P.map(p => p[2]);
      return { P, L, T: L[L.length - 1], n, a: [Math.min(...X) - 1, Math.max(...X) + 1, Math.min(...Z) - 1, Math.max(...Z) + 1] };
    });
  }
  function en(r, s) {   // el punto a s metros del principio, y hacia dónde va
    let i = 1;
    while (i < r.L.length - 1 && r.L[i] < s) i++;
    const a = r.P[i - 1], b = r.P[i], l = r.L[i] - r.L[i - 1] || 1, u = clamp((s - r.L[i - 1]) / l, 0, 1);
    return { x: lerp(a[0], b[0], u), y: lerp(a[1], b[1], u), z: lerp(a[2], b[2], u), dx: (b[0] - a[0]) / l, dy: (b[1] - a[1]) / l, dz: (b[2] - a[2]) / l };
  }
  function engancha(k, c) {   // ¿cae encima de algo por donde deslizar? Tiene que ir más o menos en su dirección
    let m = null, md = k.obj ? 0.9 : 0.6;
    const H = [Math.cos(k.h), Math.sin(k.h)];
    for (const r of railes()) {
      if (k.x < r.a[0] || k.x > r.a[1] || k.z < r.a[2] || k.z > r.a[3]) continue;
      for (let i = 1; i < r.P.length; i++) {
        if (k.obj && k.obj !== r) break;   // va a por otro
        const a = r.P[i - 1], b = r.P[i], dx = b[0] - a[0], dz = b[2] - a[2], l2 = dx * dx + dz * dz || 1, u = clamp(((k.x - a[0]) * dx + (k.z - a[2]) * dz) / l2, 0, 1);
        const d = Math.hypot(a[0] + dx * u - k.x, a[2] + dz * u - k.z), y = lerp(a[1], b[1], u), al = (dx * H[0] + dz * H[1]) / Math.sqrt(l2);
        if (d < md && k.y > y - 0.36 && k.y < y + 0.55 && Math.abs(al) > (k.obj ? 0.15 : 0.35)) [m, md] = [{ r, s: r.L[i - 1] + (r.L[i] - r.L[i - 1]) * u, d: al > 0 ? 1 : -1, x: k.x, y: k.y, z: k.z, t: 0 }, d];
      }
    }
    if (!m || m.d > 0 && m.s > m.r.T - 0.3 || m.d < 0 && m.s < 0.3) return false;
    k.rail = m;
    m.k = Math.abs(c.ix) > 0.45 ? 'BOARDSLIDE' : c.iy < -0.4 ? '5-0' : '50-50';
    m.gy = m.k === 'BOARDSLIDE' ? (c.ix > 0 ? -1 : 1) * PI / 2 : 0;
    Object.assign(k, { air: false, vy: 0, v: Math.max(3.4, k.v), eq: (Math.random() - 0.5) * 0.3, man: false });
    k.yaw += k.gi;
    k.fl = k.gi = 0;
    k.obj = null;
    suma(k, m.k, 100);
    k.ev = 'rail';
    return true;
  }

  // ¿qué hay por delante para deslizar? Lo mira el botón (para poner «Grindar») y, al saltar, te lleva hasta ello
  let sobre = 0;   // lo alto que está lo último que ha encontrado
  function apunta(k) {
    let m = null, md = 1e9;
    const c = Math.cos(k.h), s = Math.sin(k.h), t = 0.34, f = Math.max(k.v, 1.5) * t;
    for (const r of railes()) {
      if (k.x < r.a[0] - 3 || k.x > r.a[1] + 3 || k.z < r.a[2] - 3 || k.z > r.a[3] + 3) continue;
      for (let i = 1; i < r.P.length; i++) {
        const a = r.P[i - 1], b = r.P[i], dx = b[0] - a[0], dz = b[2] - a[2], l2 = dx * dx + dz * dz || 1, l = Math.sqrt(l2);
        const u = clamp(((k.x + c * f - a[0]) * dx + (k.z + s * f - a[2]) * dz) / l2, 0, 1), x = a[0] + dx * u - k.x, z = a[2] + dz * u - k.z, de = x * c + z * s, la = Math.abs(z * c - x * s), y = lerp(a[1], b[1], u) - k.y;
        if (de < 0 || de > f + 1.5 || la > 1.25 || y > 1.35 || y < -0.8 || Math.abs(dx * c + dz * s) / l < 0.3) continue;
        const q = la + Math.abs(de - f) * 0.4;
        if (q < md) [m, md, sobre] = [r, q, y];
      }
    }
    return m;
  }
  function guia(k, dt) {   // ya en el aire: se arrima al borde y se pone en su dirección
    let m = null, md = 1e9;
    const r = k.obj;
    for (let i = 1; i < r.P.length; i++) {
      const a = r.P[i - 1], b = r.P[i], dx = b[0] - a[0], dz = b[2] - a[2], u = clamp(((k.x - a[0]) * dx + (k.z - a[2]) * dz) / (dx * dx + dz * dz || 1), 0, 1), x = a[0] + dx * u - k.x, z = a[2] + dz * u - k.z, d = Math.hypot(x, z);
      if (d < md) [m, md] = [[x, z, Math.atan2(dz, dx)], d];
    }
    const c = Math.cos(k.h), s = Math.sin(k.h), la = m[1] * c - m[0] * s, p = clamp(la, -3 * dt, 3 * dt);
    k.x -= s * p;
    k.z += c * p;
    let g = angDiff(k.h, m[2]);
    if (Math.abs(g) > PI / 2) g -= Math.sign(g) * PI;
    if (md < 1.6) k.h += g * amort(dt, 7);
  }

  // =====================================================================================
  //  POR DÓNDE SE PUEDE RODAR Y CONTRA QUÉ CHOCA
  // =====================================================================================
  const dura = (x, z) => { const c = URB.cls(x, z), g = groundC(x, z); return c === 1 || c === 2 || c === 5 || c === 7 || g === G_.QUAY || g === G_.TOWN; };
  function tapado(x, z) {
    const c = groundC(x, z);
    return c === G_.BUILD || c === G_.ROCK || c === G_.BASIN || groundH(x, z) < -0.5 || urbSolid(x, z) || inCarBox(x, z, 0.15) || enAuto(x, z, 0.1);
  }
  function choca(k, x, z) {   // lo saca de lo que toque. Devuelve [x, z, lo de frente que ha sido]
    if (Math.hypot(k.x - k.cx, k.z - k.cz) > 6) Object.assign(k, { cx: k.x, cz: k.z, O: OBST.filter(o => Math.abs(o[0] - k.x) < 12 && Math.abs(o[1] - k.z) < 12 || o.cg) });
    let f = 0;
    for (const o of k.O) {
      const dx = x - o[0], dz = z - o[1], r = o[2] + 0.14;
      if (Math.abs(dx) > r || Math.abs(dz) > r || k.obj && (o.al || o.va) || k.y > (o.al ?? o.va ?? 99) - 0.22) continue;
      const d = Math.hypot(dx, dz);
      if (d >= r) continue;
      const nx = d > 0.01 ? dx / d : -Math.cos(k.h), nz = d > 0.01 ? dz / d : -Math.sin(k.h);
      f = Math.max(f, -(Math.cos(k.h) * nx + Math.sin(k.h) * nz));
      x += nx * (r - d);
      z += nz * (r - d);
    }
    if (tapado(x, z)) return tapado(k.x, k.z) ? [x, z, 0] : [k.x, k.z, 1];
    return [x, z, f];
  }

  // =====================================================================================
  //  LOS TRUCOS Y LOS PUNTOS: se van sumando hasta que rueda tranquilo; si se cae, se pierden
  // =====================================================================================
  function suma(k, n, p) {
    if (n) k.com.push(n);
    k.pts += p;
    k.ban = 0;
  }
  function cobra(k) {
    if (!k.com.length) return;
    const p = Math.round(k.pts * (1 + 0.5 * (k.com.length - 1)) / 10) * 10;
    k.hecho = { com: k.com, p };
    k.com = [];
    k.pts = 0;
  }
  function cae(k) {
    const n = k.com.length;
    Object.assign(k, { cae: 1.7, air: false, rail: null, man: false, com: [], pts: 0, fl: 0, gi: 0, pu: -1, obj: null, ev: 'cae', v: Math.min(k.v, 4), perdido: n });
  }
  const NOM = { flip: 'KICKFLIP', 180: '180', 360: '360', 540: '540', 720: '720' };
  function salta(k, f) {
    const r = k.rail;
    if (r) {   // desde el raíl: hacia donde apunte la palanca
      const p = en(r.r, r.s);
      k.h = Math.atan2(p.dz * r.d, p.dx * r.d) + clamp(k.ix || 0, -1, 1) * 0.5;
      k.rail = null;
      k.sin = 0.35;
    }
    k.obj = r || k.id != null ? null : apunta(k);   // los que patinan solos ya van bien puestos
    Object.assign(k, { air: true, vy: 4.1 + 0.95 * f + (k.man ? 0.2 : 0), man: false, pu: -1, giro: 0, ev: 'salta', y: k.y + 0.02, y0: k.y });
    k.nada = true;
    if (k.obj && sobre > 0) k.vy = Math.max(k.vy, Math.sqrt(2 * G * (sobre + 0.14)));   // lo justo para subirse
  }

  // =====================================================================================
  //  CADA PASO
  // =====================================================================================
  function aire(k, c, dt) {
    k.h += c.ix * 0.7 * dt;
    k.vy -= G * dt;
    k.y += k.vy * dt;
    k.sin = Math.max(0, (k.sin || 0) - dt);
    if (k.obj) guia(k, dt);
    if (k.fl > 0) k.fl = Math.max(0, k.fl - dt * TAU / 0.46);
    if (k.gi) {
      const q = Math.min(Math.abs(k.gi), dt * PI / 0.36) * Math.sign(k.gi);
      k.gi -= q;
      k.yaw += q;
    }
    const [x, z, f] = choca(k, k.x + Math.cos(k.h) * k.v * dt, k.z + Math.sin(k.h) * k.v * dt);
    k.x = x;
    k.z = z;
    if (f > 0.7) k.v *= 0.35;
    if (!k.sin && k.vy < 2.2 && engancha(k, c)) return;
    const g = groundH(k.x, k.z);
    if (k.y > g || k.vy > 0) return;
    k.y = g;
    k.air = false;
    k.obj = null;
    if (k.fl > 1.4 || Math.abs(k.gi) > 0.9) return cae(k);   // le ha faltado aire para acabar el truco
    k.yaw = Math.round((k.yaw + k.gi) / PI) * PI;
    k.fl = k.gi = k.vy = 0;
    k.ev = 'pisa';
    const h = (k.y0 ?? g) - g;
    if (k.nada && !k.giro) suma(k, h > 0.25 ? 'OLLIE ESCALERAS' : 'OLLIE', h > 0.25 ? 150 : 40);
    else if (h > 0.25) k.pts += 100;
    if (!dura(k.x, k.z)) k.v *= 0.3;
    if (c.manual) manual(k);
  }
  function manual(k) {
    if (k.man || k.air || k.v < 1.2) return;
    k.man = true;
    k.eq = (Math.random() - 0.5) * 0.3;
    suma(k, 'MANUAL', 60);
  }
  function equilibrio(k, c, dt, dif) {   // se va yendo solo; se corrige con la palanca
    const n = Math.sin(k.t * 2.3 + (k.id || 0)) * 0.5 + Math.sin(k.t * 3.7) * 0.4;
    k.eq += (k.eq * 0.9 * dif + n * 0.55 * dif + c.ix * 2.1) * dt;
    return Math.abs(k.eq) > 1;
  }
  function desliza(k, c, dt) {
    const m = k.rail, p0 = en(m.r, m.s);
    m.t += dt;
    k.v = clamp(k.v - (0.35 + G * 0.55 * p0.dy * m.d) * dt, 0, 9.5);
    m.s += k.v * dt * m.d;
    const p = en(m.r, m.s), u = smooth(0, 0.14, m.t);
    k.x = lerp(m.x + (p.x - p0.x) * m.t / 0.14, p.x, u);
    k.y = lerp(m.y, p.y, u);
    k.z = lerp(m.z + (p.z - p0.z) * m.t / 0.14, p.z, u);
    k.h += angDiff(k.h, Math.atan2(p.dz * m.d, p.dx * m.d)) * amort(dt, 14);
    k.pts += 130 * dt;
    k.ban = 0;
    const fin = m.s <= 0 || m.s >= m.r.T, tira = equilibrio(k, c, dt, m.r.T < 6 ? 0.25 : 1);
    if (!fin && !tira && k.v > 0.7) return;
    k.rail = null;
    k.sin = 0.4;
    k.y0 = k.y;
    k.nada = false;
    Object.assign(k, { air: true, vy: fin ? 0.6 + k.v * p.dy * m.d : 0.9 });
    if (!fin) {   // se va de lado: baja andando la tabla, sin caerse
      const s = Math.sign(k.eq) || 1;
      k.x -= Math.sin(k.h) * s * 0.55;
      k.z += Math.cos(k.h) * s * 0.55;
      k.h += s * 0.35;
    }
  }
  function empuja(k, tope, dt) {   // tope: hasta qué velocidad quiere ir (0, nada). Da dos o tres empujones seguidos y se deja ir
    if (k.pu < 0) {
      if (tope && k.v < tope - 1.1) k.pu = 0;
      return;
    }
    const pisa = k.pu >= 0.22 && k.pu < 0.5, T_ = pisa ? clamp(0.78 / Math.max(k.v, 0.1), 0.17, 0.4) : 0;   // el pie va clavado en el suelo: cuanto más corre, menos dura
    if (pisa) k.v += (tope ? 1.75 : 0.5) * dt / T_;
    k.pu += pisa ? 0.28 * dt / T_ : dt * (k.pu < 0.22 ? 0.22 / 0.3 : k.pu < 0.66 ? 0.16 / 0.16 : k.pu < 1 ? 0.34 / 0.36 : 0.25 / 0.36);
    if (k.pu >= 0.66 && k.pu < 0.72 && tope && k.v < tope) k.pu = 1;   // otro más
    else if (k.pu >= 1.25) k.pu = 0.22;
    else if (k.pu >= 0.995 && k.pu < 1) k.pu = -1;
  }
  function rueda(k, c, dt) {
    const g0 = k.y, lento = 1 - smooth(1, 5, k.v), firme = dura(k.x, k.z), gr = PASEO.grada(k.x, k.z);
    k.h += c.ix * lerp(1.45, 2.9, lento) * dt * (k.man ? 0.5 : 1) * (k.v < 0.3 ? 0.8 : 1);
    empuja(k, c.iy > 0.2 && !k.man && firme ? VMAX * (0.55 + 0.45 * c.iy) : 0, dt);
    if (c.iy < -0.3 && !k.man) k.v = Math.max(0, k.v + c.iy * 6 * dt);
    k.v = Math.max(0, k.v - (0.12 + 0.035 * k.v + (firme ? 0 : 5 + k.v * 2) + (gr ? 1.6 : 0)) * dt);
    if (!firme && k.v < 0.5 && c.iy > 0.2) k.v = 0.5;   // para poder salir de la arena
    k.arena = !firme;
    if (gr && k.v > 1) k.bota = (k.bota || 0) + k.v * dt;
    const [x, z, f] = choca(k, k.x + Math.cos(k.h) * k.v * dt, k.z + Math.sin(k.h) * k.v * dt), g = groundH(x, z);
    if (f > 0.55) {
      if (k.v > 4.6) return cae(k);
      k.v *= 0.2;
      if (k.v > 0.2) k.ev = 'topa';
    }
    if (gr && g > g0 + 0.0005 && k.v > 0.05) {   // un peldaño hacia arriba: hay que saltarlo
      k.v = Math.max(0.35, k.v * Math.exp(-9 * dt));
      k.pel = k.t;
    }
    const pend = (g - g0) / Math.max(0.002, k.v * dt);
    if (k.v > 0.3 && Math.abs(pend) < 0.7) k.v = clamp(k.v - pend * G * 0.7 * dt, 0, 10);
    k.x = x;
    k.z = z;
    if (g < g0 - 0.14) Object.assign(k, { air: true, vy: 0, y0: g0, nada: false });
    else k.y = g;
    if (k.man) {
      k.pts += 90 * dt;
      k.ban = 0;
      if (equilibrio(k, c, dt, 1) || k.v < 0.8 || gr) k.man = false;
    } else if (c.manual) manual(k);
    else if ((k.ban += dt) > 0.35) cobra(k);
  }
  function paso(k, c, dt) {
    k.t += dt;
    k.ix = c.ix;
    k.ev = '';
    k.hecho = null;
    if (k.cae > 0) {
      k.cae -= dt;
      k.v = Math.max(0, k.v - 5 * dt);
      const [x, z] = choca(k, k.x + Math.cos(k.h) * k.v * dt, k.z + Math.sin(k.h) * k.v * dt);
      Object.assign(k, { x, z, vy: k.vy - G * dt });
      k.y = Math.max(groundH(x, z), k.y + k.vy * dt);
      if (k.y <= groundH(x, z)) k.vy = 0;
      if (k.cae <= 0) Object.assign(k, { cae: 0, yaw: 0, v: 0, vy: 0 });
    } else {
      if (c.man0 && k.man) k.man = false;
      const tr = c.flip || c.gira;
      if ((c.salta > 0 || tr) && !k.air) salta(k, c.salta || 0);
      if (tr && k.air) {
        if (c.flip) {
          k.fl += TAU;
          suma(k, NOM.flip, 150);
        }
        if (c.gira) {
          k.gi += c.gira;
          const n = Math.round(Math.abs(c.gira) * 180 / PI);
          suma(k, NOM[n], n > 200 ? 260 : 110);
        }
        k.nada = false;
        k.giro = 1;
      }
      if (k.rail) desliza(k, c, dt);
      else if (k.air) aire(k, c, dt);
      else rueda(k, c, dt);
    }
    // para el dibujo
    const q = amort(dt, 9);
    k.cr += ((k.cae > 0 ? 0 : k.air ? 0.62 : k.rail ? 0.42 : c.carga ? 0.75 : k.man ? 0.22 : 0.14 + 0.03 * k.v) - k.cr) * q;
    k.le += ((k.air ? 0 : c.ix * clamp(k.v / 4, 0, 1)) - k.le) * q;
    k.ma += ((k.man ? 0.3 : k.rail && k.rail.k === '5-0' ? 0.24 : k.air && k.vy > 1.5 ? 0.42 : 0) - k.ma) * q;
    k.gy += ((k.rail ? k.rail.gy : 0) - k.gy) * q;
  }

  // =====================================================================================
  //  LA TABLA: larga en +X. Con su lija, sus ejes y sus ruedas
  // =====================================================================================
  let mt = null;
  function tabla(c = 0xd8482f, r = 0xf3efe2) {
    const P = [], { cil } = COCHES, NG = 0x1c1d1f, AC = 0xaab0b4, n = 26, V = [], I = [];
    const alto = u => MESA - 0.012 + 0.055 * Math.pow(clamp((Math.abs(u) - 0.27) / 0.135, 0, 1), 1.4), ancho = u => 0.101 * Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, Math.abs(u) - 0.3) / 0.107, 2.4)), 0.5);
    for (const [y, cara] of [[0.006, 1], [-0.006, -1]]) for (let i = 0; i <= n; i++) {
      const u = -0.405 + 0.81 * i / n, o = V.length / 3;
      V.push(u, alto(u) + y, -ancho(u), u, alto(u) + y, ancho(u));
      if (i) I.push(...(cara > 0 ? [o - 2, o - 1, o, o, o - 1, o + 1] : [o - 2, o, o - 1, o, o + 1, o - 1]));
    }
    const caraDe = a => {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(V, 3));
      g.setIndex(I.slice(a ? I.length / 2 : 0, a ? I.length : I.length / 2));
      g.computeVertexNormals();
      return g;
    };
    P.push([caraDe(0), NG], [caraDe(1), c]);
    for (const s of [-1, 1]) {
      P.push([new T.BoxGeometry(0.075, 0.014, 0.05), AC, [s * 0.21, MESA - 0.026, 0]], [cil(0.012, 0.2, 10), AC, [s * 0.215, 0.05, 0], [PI / 2, 0, 0]], [new T.BoxGeometry(0.035, 0.04, 0.07), AC, [s * 0.212, 0.07, 0]]);
      for (const e of [-1, 1]) P.push([cil(0.027, 0.032, 16), r, [s * 0.215, 0.028, e * 0.09], [PI / 2, 0, 0]], [cil(0.01, 0.036, 8), AC, [s * 0.215, 0.028, e * 0.09], [PI / 2, 0, 0]]);
    }
    mt ||= MAT(0xffffff, 0.6, 0.1, { vertexColors: true, side: T.DoubleSide });
    const g = new T.Group(), m = new T.Mesh(mergeParts(P), mt);
    m.castShadow = true;
    m.position.y = -0.06;   // gira sobre su eje largo, no sobre las ruedas
    g.add(m);
    g.rotation.order = 'YZX';
    return g;
  }

  // =====================================================================================
  //  LA POSTURA. q: [encogido, empuje, giro, inclinación, giro de la tabla, morro arriba, caída, velocidad, equilibrio, en el aire]
  // =====================================================================================
  const foto = k => [k.cr, k.pu, k.yaw + k.gy, k.le, k.fl, k.ma, k.cae, k.v, k.man || k.rail ? k.eq : 0, k.air ? 1 : 0];
  const v = V3();
  function mira(q) {   // hacia dónde mira el cuerpo, en los ejes de la marcha (+X, adelante)
    const w = q[1] >= 0 ? smooth(0, 0.2, q[1]) * (q[1] < 1 ? 1 - smooth(0.7, 1, q[1]) : 1) : 0, sg = Math.cos(q[2]) >= -0.01 ? 1 : -1;
    return [q[2] + sg * 1.38 * w, w, sg];
  }
  // el pie que empuja: [adelante, al lado (0 en la tabla, 1 en el suelo), altura del tobillo, talón arriba], según k.pu
  function pisada(pu, X, Y) {
    const S_ = 0.09, m = (a, b, u) => a + (b - a) * u, e = u => u * u * (3 - 2 * u);
    if (pu < 0.22) { const u = pu / 0.22; return [m(X, 0.34, e(u)), smooth(0, 0.45, u), m(Y, S_, e(u)) + 0.07 * Math.sin(PI * u), 0]; }
    if (pu < 0.5) { const u = (pu - 0.22) / 0.28; return [m(0.34, -0.44, u), 1, S_ + 0.1 * smooth(0.55, 1, u), smooth(0.5, 1, u)]; }
    if (pu < 0.66) { const u = (pu - 0.5) / 0.16; return [m(-0.44, -0.6, Math.sin(u * PI / 2)), 1, m(0.19, 0.36, u), 1]; }
    if (pu < 1) { const u = (pu - 0.66) / 0.34; return [m(-0.6, X, e(u)), 1 - smooth(0.35, 0.85, u), m(0.36, Y, e(u)) + 0.05 * Math.sin(PI * u), 1 - smooth(0.2, 0.9, u)]; }
    const u = (pu - 1) / 0.25;
    return [m(-0.6, 0.34, e(u)), 1, m(0.36, S_, u) - 0.05 * Math.sin(PI * u), 1 - smooth(0.1, 0.6, u)];
  }
  function pose(q, h, t) {
    const [cr, pu, , le, fl, ma, ca, , eq, ai] = q, [A, w, sg] = mira(q), a = h.thigh || 0.43, b = h.shin || 0.43, c = Math.cos(A), s = Math.sin(A), caido = ca > 0 ? smooth(1.7, 1.45, ca) * smooth(0, 0.5, ca) : 0;
    const cuerpo = (o, X, y, Z) => o.set(X * c - Z * s, y, X * s + Z * c), D = MESA, ce = Math.sin(clamp(fl, 0, TAU) / 2) * 0.14, yA = D + 0.09 + (a + b) * 0.965 - 0.44 * cr;
    let y0 = yA, zan = 0;
    const c0 = Math.cos(q[2]), s0 = Math.sin(q[2]), sube = 0.24 * Math.sin(ma), pies = [[J.hF, J.kF, J.fF, J.toeF, 1], [J.hB, J.kB, J.fB, J.toeB, -1]];
    const P_ = w > 0 ? pisada(pu, 0.23 * -sg * c0, D + 0.09) : null, ax = 0.1 * w, az = sg * 0.045 * w;   // ax, az: el peso, encima del pie que se queda en la tabla
    if (P_) {   // baja la cadera lo que haga falta para que lleguen los dos pies
      const L = (a + b) * 0.975, al = (x, z, y) => y + Math.sqrt(Math.max(0.1, L * L - x * x - z * z));
      zan = clamp(P_[0] / 0.45, -1, 1);
      y0 = lerp(yA, Math.min(yA - 0.03, al(0.03, 0.09, D + 0.09) - 0.05 - 0.03 * Math.abs(zan), al(P_[0] - ax, 0.08, P_[2])), w);
    }
    for (const [H, K, F, To, e] of pies) {
      let talon = 0;
      const delante = e === sg, X = 0.23 * e * c0, Z = -0.23 * e * s0;
      let px = lerp(X, 0.12, delante ? w : 0), pz = lerp(Z, 0, delante ? w : 0), y = D + 0.09 + ce + (Math.sign(X) || 1) * sube * Math.abs(c0);
      if (!delante && w > 0) {   // el que empuja: lo apoya delante, barre el suelo y vuelve
        px = P_[0];
        pz = lerp(pz, sg * 0.19, P_[1]);
        y = P_[2];
        talon = P_[3];
      }
      cuerpo(F, px, y, pz);
      H.set(e * 0.095 + ax * c + az * s, y0, -0.13 * cr * (1 - w) - 0.05 * le + ax * s + az * c);
      kneeIK(H, F, a, b, K);
      To.set(F.x + e * 0.02, F.y - 0.035 - 0.1 * talon, F.z + 0.15 - 0.03 * talon);
    }
    const eqx = eq * 0.16, y1 = y0 + 0.46 - 0.13 * cr;
    J.ch.set(sg * 0.02 - Math.sin(ma) * 0.1 * sg, y1, 0.02 + 0.3 * cr + 0.12 * le + eqx + w * (ax + 0.13 + 0.05 * Math.abs(zan)));
    J.fw.set(sg * 0.5 * (1 - w), 0, 1).normalize();
    v.set(J.fw.z, 0, -J.fw.x);
    J.sF.copy(J.ch).addScaledVector(v, 0.19);
    J.sB.copy(J.ch).addScaledVector(v, -0.19);
    J.sF.y = J.sB.y = y1 + 0.04;
    J.hd.set(J.ch.x + sg * 0.05 * (1 - w), y1 + 0.27 - 0.04 * cr - 0.02 * w, J.ch.z + 0.05 + 0.05 * w);
    const ab = clamp((0.45 + 0.5 * ai + Math.abs(eq) * 0.4 + ma) * (1 - 0.5 * w), 0, 1);   // los brazos, abiertos cuanto más equilibrio hace falta
    for (const [AA, E, S, e] of [[J.aF, J.eF, J.sF, 1], [J.aB, J.eB, J.sB, -1]]) {
      const m = Math.sin(t * 2.6 + e) * 0.03, br = w * zan * e * sg;   // el brazo contrario al pie, como al andar
      AA.set(S.x + e * lerp(0.12, 0.46, ab), S.y - lerp(0.44, 0.1 - 0.12 * ai, ab) + m - eq * e * 0.18, S.z + lerp(0.12, 0.05, ab) + 0.3 * br);
      AA.y += w * (0.05 + 0.08 * Math.max(0, br));
      E.lerpVectors(S, AA, 0.5);
      E.y -= 0.07;
      E.z -= 0.05;
    }
    J.gF = J.gB = 0.35;
    if (caido > 0) {   // sentado en el suelo, con las manos atrás
      const L = [[J.hF, 0.1, 0.13, -0.1], [J.hB, -0.1, 0.13, -0.1], [J.kF, 0.17, 0.42, 0.24], [J.kB, -0.15, 0.2, 0.3], [J.fF, 0.18, 0.09, 0.5], [J.fB, -0.2, 0.09, 0.7], [J.toeF, 0.19, 0.14, 0.65], [J.toeB, -0.24, 0.2, 0.8], [J.ch, 0, 0.55, -0.26],
        [J.hd, 0, 0.82, -0.2], [J.sF, 0.19, 0.6, -0.27], [J.sB, -0.19, 0.6, -0.27], [J.eF, 0.34, 0.34, -0.42], [J.eB, -0.34, 0.34, -0.42], [J.aF, 0.36, 0.1, -0.5], [J.aB, -0.36, 0.1, -0.5]];
      for (const [o, x, y, z] of L) o.lerp(v.set(x, y, z), caido);
    }
  }
  function ponTabla(g, q) {   // en los ejes de la marcha
    const ca = q[6];
    g.position.set(ca > 0 ? 0.75 * smooth(1.7, 1.2, ca) * smooth(0, 0.35, ca) : 0, 0.06 + 0.2 * Math.abs(Math.sin(q[5])) * (q[9] ? 0.4 : 0.6), 0);
    g.rotation.set(q[4] + (ca > 0 ? PI * smooth(1.7, 1.4, ca) * smooth(0, 0.35, ca) : 0) - q[3] * 0.16, q[2], q[5]);
  }
  return { nuevo, paso, apunta, tabla, foto, pose, mira, ponTabla, dura, railes, tapado, VMAX };
})();
