'use strict';
// =====================================================================================
//  EL SKATE, cómo rueda: empujar, girar, saltar, los trucos en el aire, deslizar por barandillas y bordillos, el manual y las caídas.
//  Vale igual para ti y para los que patinan solos (skate.js): paso(k, c, dt) mueve a k según lo que pida c. También hace la tabla y la postura.
//
//  EL EMPUJE (k.pu, 0 … 1.25; -1 = no empuja): 0-0.22 baja el pie de atrás y lo planta delante · 0.22-0.5 pisa y tira hacia atrás · 0.5-0.66 sale por detrás
//  · 0.66-1 vuelve a la tabla · 1-1.25 en vez de volver, adelanta el pie para el siguiente empujón. Mientras, el cuerpo mira hacia delante
//
//  k: x, y, z · h, hacia dónde va (x = cos h, z = sin h) · v · vy · air · rail (lo que está deslizando) · yaw, lo girado sobre la tabla (π = al revés)
//     fl, lo que le queda por dar vueltas a la tabla sobre su eje largo (+ kickflip, − heelflip) · sh, lo que le queda por girar plana (shove-it)
//     gi, lo que le queda por girar a él · man, en manual (1, o −1 sobre la nariz) · eq, el equilibrio (−1 … 1) · cae, segundos en el suelo
//     pre, los instantes que se agacha antes de saltar · abs, lo que tarda en amortiguar la caída · gt, lo que le va a durar el truco
//     fa, por dónde va el salto, para los brazos: 0 rodando · 1 agachado · 2 el golpe · 3 arriba · 4 llegando · 5 ya en el suelo · 6 = 0
//  c: ix, iy (la palanca) · salta (0 … 1, al soltar) · flip (1 o −1) · sh y gira (radianes) · gr, qué grind quiere · manual (1 o −1)
//
//  Los movimientos salen de mirar a gente patinando: se agacha con el pie de atrás en la cola, se estira al dar el golpe, recoge las piernas mientras
//  la tabla gira debajo, la pilla en el aire, y al caer dobla las rodillas. Los números, de la física: gravedad de verdad, un salto de medio metro largo,
//  y en las curvas no puede tirar más de lo que agarra (AGARRE), que además es lo que se inclina.
//  Los raíles son listas de puntos [x, y, z]: los da el paseo (PASEO.RAILES). Lo que se puede pasar por encima lleva su altura en OBST (al o va)
// =====================================================================================
const SKF = (() => {
  const G = 9.8, AGARRE = 6.2, GIRO_T = 0.42, TARDE = 0.24, VMAX = 7.4, PI = Math.PI, MESA = 0.112;   // MESA: a qué altura van los pies
  const nuevo = o => ({ x: 0, y: 0, z: 0, h: 0, v: 0, vy: 0, air: false, rail: null, yaw: 0, fl: 0, sh: 0, gi: 0, gy: 0, co: 0, ba: 0, pre: 0, abs: 0, ta: 0, gt: GIRO_T, fa: 0, man: 0, eq: 0, ma: 0, cae: 0, pu: -1, cr: 0, le: 0, t: 0, com: [], pts: 0, ban: 0, cx: 9e9, cz: 9e9, O: [], ...o });

  // =====================================================================================
  //  LOS RAÍLES
  // =====================================================================================
  // cada forma de deslizar: [cuánto se cruza la tabla, morro arriba (+) o abajo (−), cuánto queda a un lado, cuánto baja hasta apoyar]
  const GRIND = {
    '50-50': [0, 0, 0, 0.035], '5-0': [0, 0.3, 0, 0.035], 'NOSEGRIND': [0, -0.3, 0, 0.035], 'CROOKED': [0.42, -0.27, 0, 0.035], 'SMITH': [0.32, -0.15, 0, 0.09],
    'BOARDSLIDE': [PI / 2, 0, 0, 0.085], 'TAILSLIDE': [PI / 2, 0.05, -0.29, 0.1], 'NOSESLIDE': [PI / 2, -0.05, 0.29, 0.1],   // siempre mirando hacia donde va
  };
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
    m.k = k.gr || c.gr || (Math.abs(c.ix) > 0.45 ? 'BOARDSLIDE' : c.iy < -0.4 ? '5-0' : '50-50');
    const w = en(m.r, m.s), la = ((k.x - w.x) * -Math.sin(k.h) + (k.z - w.z) * Math.cos(k.h)) < 0 && Math.abs(GRIND[m.k][0]) < 1 ? -1 : 1, g = GRIND[m.k];   // la: de qué lado viene
    Object.assign(m, { gy: g[0] * la, ma: g[1], co: g[2] * la, ba: g[3] });
    Object.assign(k, { air: false, vy: 0, v: Math.max(3, k.v), eq: (Math.random() - 0.5) * 0.3, man: 0, gr: null });
    k.yaw += k.gi;
    k.fl = k.gi = k.sh = 0;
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
    Object.assign(k, { cae: 1.7, air: false, rail: null, man: 0, com: [], pts: 0, fl: 0, sh: 0, gi: 0, pre: 0, gr: null, pu: -1, obj: null, ev: 'cae', v: Math.min(k.v, 4), perdido: n });
  }
  const NOM = { 180: '180', 360: '360', 540: '540', 720: '720' };
  const nombre = c => c.flip && c.sh ? Math.abs(c.sh) > 4 ? c.flip > 0 ? '360 FLIP' : 'LASER FLIP' : c.flip > 0 ? 'VARIAL FLIP' : 'VARIAL HEEL' : c.flip ? c.flip > 0 ? 'KICKFLIP' : 'HEELFLIP'
    : Math.abs(c.sh) > 4 ? '360 SHOVE-IT' : 'POP SHOVE-IT';
  function salta(k, f) {
    const r = k.rail;
    if (r) {   // desde el raíl: hacia donde apunte la palanca
      const p = en(r.r, r.s);
      k.h = Math.atan2(p.dz * r.d, p.dx * r.d) + clamp(k.ix || 0, -1, 1) * 0.5;
      k.rail = null;
      k.sin = 0.35;
    }
    k.obj = r || k.id != null ? null : apunta(k);   // los que patinan solos ya van bien puestos
    Object.assign(k, { air: true, vy: k.id != null ? (r ? 2.7 : 3.15) + 0.8 * f : (r ? 3.5 : 3.9) + 0.7 * f, man: 0, quiere: 0, pu: -1, giro: 0, ta: 0, ev: 'salta', y: k.y + 0.02, y0: k.y });
    k.nada = true;
    if (k.obj && sobre > 0) k.vy = Math.max(k.vy, Math.sqrt(2 * G * (sobre + 0.16)));   // lo justo para subirse
  }

  // =====================================================================================
  //  CADA PASO
  // =====================================================================================
  // lo que le queda en el aire, en segundos
  const falta = k => { const y = Math.max(0, k.y - groundH(k.x + Math.cos(k.h) * k.v * 0.3, k.z + Math.sin(k.h) * k.v * 0.3)); return (k.vy + Math.sqrt(k.vy * k.vy + 2 * G * y)) / G; };
  // ¿puede empezar un truco ahora? Con la tabla quieta debajo y tiempo para acabarlo
  const puede = (k, gira) => k.air && (gira ? !k.gi : !k.fl && !k.sh) && falta(k) > TARDE;
  function aire(k, c, dt) {
    k.ta += dt;
    k.vy -= G * dt;
    k.y += k.vy * dt;
    k.sin = Math.max(0, (k.sin || 0) - dt);
    if (k.obj) guia(k, dt);
    if (k.ta > 0.07) {   // primero el golpe de la cola; luego gira, y se para en seco debajo de los pies
      if (k.fl) k.fl = Math.sign(k.fl) * Math.max(0, Math.abs(k.fl) - dt * TAU / k.gt);
      if (k.sh) k.sh = Math.sign(k.sh) * Math.max(0, Math.abs(k.sh) - dt * (Math.abs(k.sh0) > 4 ? TAU : PI) / k.gt);
    }
    if (k.gi) {
      const q = Math.min(Math.abs(k.gi), dt * Math.abs(k.gi0) / (k.gt * (Math.abs(k.gi0) > 4 ? 1.35 : 1))) * Math.sign(k.gi);
      k.gi -= q;
      k.yaw += q;
    }
    const [x, z, f] = choca(k, k.x + Math.cos(k.h) * k.v * dt, k.z + Math.sin(k.h) * k.v * dt);
    k.x = x;
    k.z = z;
    if (f > 0.7) k.v *= 0.35;
    // yendo a por un raíl espera arriba un instante, por si aún está eligiendo cómo deslizarlo
    const ya = !k.obj || k.gr || k.id != null || k.vy < 0.4;
    if (!k.sin && k.vy < 2.2 && ya && engancha(k, c)) return;
    const g = groundH(k.x, k.z);
    if (k.y > g || k.vy > 0) return;
    k.y = g;
    k.air = false;
    k.obj = null;
    if (Math.abs(k.fl) > 1.4 || Math.abs(k.sh) > 0.9 || Math.abs(k.gi) > 0.9) return cae(k);   // le ha faltado aire para acabar el truco
    k.yaw = Math.round((k.yaw + k.gi) / PI) * PI;
    k.abs = clamp(-k.vy / 13, 0.14, 0.4);   // cuanto más fuerte cae, más y más rato dobla las rodillas
    k.fl = k.sh = k.gi = k.vy = 0;
    k.gr = null;
    k.ev = 'pisa';
    const h = (k.y0 ?? g) - g;
    if (k.nada && !k.giro) suma(k, h > 0.25 ? 'OLLIE ESCALERAS' : 'OLLIE', h > 0.25 ? 150 : 40);
    else if (h > 0.25) k.pts += 100;
    if (!dura(k.x, k.z)) k.v *= 0.3;
    if (c.manual || k.quiere) manual(k, c.manual || k.quiere);
    k.quiere = 0;
  }
  function manual(k, d) {
    if (k.man || k.air || k.v < 1.2) return;
    k.man = d < 0 ? -1 : 1;
    k.eq = (Math.random() - 0.5) * 0.3;
    suma(k, k.man < 0 ? 'NOSE MANUAL' : 'MANUAL', k.man < 0 ? 90 : 60);
  }
  function equilibrio(k, c, dt, dif) {   // se va yendo solo; se corrige con la palanca
    const n = Math.sin(k.t * 2.3 + (k.id || 0)) * 0.5 + Math.sin(k.t * 3.7) * 0.4;
    k.eq += (k.eq * 0.9 * dif + n * 0.55 * dif + c.ix * 2.1) * dt;
    return Math.abs(k.eq) > 1;
  }
  function desliza(k, c, dt) {
    const m = k.rail, p0 = en(m.r, m.s);
    m.t += dt;
    k.v = clamp(k.v - (0.75 + G * 0.6 * p0.dy * m.d) * dt, 0, 9.5);   // roza el metal, y cuesta abajo la gravedad ayuda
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
    Object.assign(k, { air: true, ta: 0.2, vy: fin ? 0.5 + k.v * p.dy * m.d : 0.9 });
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
    const pisa = k.pu >= 0.22 && k.pu < 0.5, T_ = pisa ? clamp(0.66 / Math.max(k.v, 0.1), 0.17, 0.4) : 0;   // el pie va clavado en el suelo: cuanto más corre, menos dura
    if (pisa) k.v += (tope ? 1.75 : 0.5) * dt / T_;
    k.pu += pisa ? 0.28 * dt / T_ : dt * (k.pu < 0.22 ? 0.22 / 0.3 : k.pu < 0.66 ? 0.16 / 0.16 : k.pu < 1 ? 0.34 / 0.36 : 0.25 / 0.36);
    if (k.pu >= 0.66 && k.pu < 0.72 && tope && k.v < tope) k.pu = 1;   // otro más
    else if (k.pu >= 1.25) k.pu = 0.22;
    else if (k.pu >= 0.995 && k.pu < 1) k.pu = -1;
  }
  function rueda(k, c, dt) {
    const g0 = k.y, lento = 1 - smooth(1, 5, k.v), firme = dura(k.x, k.z), gr = PASEO.grada(k.x, k.z);
    const w = c.ix * Math.min(lerp(1.45, 2.9, lento) * (k.man ? 0.5 : 1) * (k.v < 0.3 ? 0.8 : 1), AGARRE / Math.max(k.v, 0.5));
    k.h += w * dt;
    k.lat = w * k.v / G;   // lo que tira hacia fuera, en partes de la gravedad: es lo que hay que inclinarse
    empuja(k, c.iy > 0.2 && !k.man && !c.carga && !k.pre && k.abs <= 0 && firme ? VMAX * (0.55 + 0.45 * c.iy) : 0, dt);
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
      if (equilibrio(k, c, dt, 1) || k.v < 0.8 || gr) k.man = 0;
    } else if (c.manual) manual(k, c.manual);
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
      if (c.man0 && k.man) k.man = 0;
      if (k.pre > 0 && (k.pre -= dt) <= 0) {   // ya se ha agachado: ahora sí
        c = { ...c, ...k.pide };
        k.pre = 0;
      } else if (k.pre > 0) c = { ...c, salta: 0, flip: 0, sh: 0, gira: 0, carga: true };
      else if ((c.salta > 0 || c.flip || c.sh || c.gira) && !k.air && !k.rail && k.cr < 0.35 && k.id == null) {
        k.pide = { salta: c.salta, flip: c.flip, sh: c.sh, gira: c.gira, gr: c.gr };
        k.pre = 0.13;
        c = { ...c, salta: 0, flip: 0, sh: 0, gira: 0, carga: true };
      }
      const tr = c.flip || c.sh || c.gira;
      if ((c.salta > 0 || tr) && !k.air) {
        salta(k, c.salta || 0);
        k.gr = k.obj ? c.gr : null;
      }
      if (tr && k.air) {
        k.gt = clamp(falta(k) * 0.8, 0.2, GIRO_T);   // cuanto menos aire le queda, más seca la patada
        if (c.flip || c.sh) {
          k.fl += TAU * (c.flip || 0);
          k.sh += k.sh0 = c.sh || 0;
          suma(k, nombre(c), 150 + (c.flip && c.sh ? 170 : 0) + (Math.abs(c.sh || 0) > 4 ? 60 : 0));
        }
        if (c.gira) {
          k.gi += k.gi0 = c.gira;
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
    const q = amort(dt, 9), llega = k.air && k.vy < 0 && k.y - groundH(k.x, k.z) < 0.22, golpe = k.air && k.ta < 0.09 && !k.rail;
    if (k.air || k.rail || k.cae > 0) k.lat = 0;
    k.abs = Math.max(0, k.abs - dt);
    // cr: 0 de pie, 1 agachado del todo. Se estira al dar el golpe, recoge arriba, alarga las piernas para llegar al suelo y amortigua
    k.cr += ((k.cae > 0 ? 0 : golpe ? 0 : llega ? 0.13 : k.air ? 0.66 - 0.4 * smooth(2.2, 3.4, k.vy) : c.carga ? 0.66 : k.rail ? 0.32 : k.abs > 0 ? 0.2 + 0.9 * k.abs : k.man ? 0.2 : 0.12 + 0.008 * k.v)
      - k.cr) * amort(dt, golpe ? 26 : c.carga ? 15 : k.abs > 0 ? 17 : k.air ? 13 : 6);
    k.le += ((k.lat || 0) - k.le) * q;
    k.ma += ((k.man ? 0.3 * k.man : k.rail ? k.rail.ma : golpe ? k.sh ? 0.3 : 0.7 : k.air ? k.fl || k.sh ? 0.12 : 0.6 * smooth(0.3, 2.6, k.vy) - 0.03 : 0) - k.ma) * amort(dt, golpe ? 22 : 11);
    k.co += ((k.rail ? k.rail.co : 0) - k.co) * amort(dt, 14);
    k.ba += ((k.rail ? k.rail.ba : 0) - k.ba) * amort(dt, 16);
    k.gy += ((k.rail ? k.rail.gy : 0) - k.gy) * q;
    // los brazos siguen el salto: hacia delante, y al acabar vuelve a empezar por 0
    const f = k.air ? k.ta < 0.13 && k.vy > 0 ? 2 : 3 + clamp((-k.vy - 0.2) / 2.4, 0, 1) : k.rail ? clamp(k.fa, 3, 4) : c.carga ? 1 : k.abs > 0 ? 5 : 0, r = dt * (f === 2 ? 14 : f === 1 ? 6 : f === 0 ? 3.2 : 8);
    if (f < k.fa && k.fa > 2) k.fa = k.fa + r >= 6 ? 0 : k.fa + r;
    else k.fa += clamp(f - k.fa, -r, r);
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
  //  q2: [lo que le queda a la tabla por girar plana, cuánto va a un lado del raíl, cuánto baja hasta apoyar en él, por dónde va el salto (fa)]
  // =====================================================================================
  const foto = k => [k.cr, k.pu, k.yaw + k.gy, k.le, k.fl, k.ma, k.cae, k.v, k.man || k.rail ? k.eq : 0, k.air ? 1 : 0];
  const foto2 = k => [k.sh, k.co, k.ba, k.fa];   // a los demás el último les va aparte (st.sn)
  const v = V3(), Q0 = [0, 0, 0, 0], EJE = 0.215, BASE_ = 0.06, LIJA = MESA - BASE_, TOB = 0.09;   // EJE: a cuánto están los ejes del centro; TOB: del suelo al tobillo, con zapatillas
  function mira(q) {   // hacia dónde mira el cuerpo, en los ejes de la marcha (+X, adelante)
    const w = q[1] >= 0 ? smooth(0, 0.2, q[1]) * (q[1] < 1 ? 1 - smooth(0.7, 1, q[1]) : 1) : 0, sg = Math.cos(q[2]) >= -0.01 ? 1 : -1;
    return [q[2] + sg * 1.38 * w, w, sg];
  }
  // el centro de la tabla: apoyada en las ruedas de atrás (o de delante) cuando se levanta
  const alza = (q, q2) => BASE_ + EJE * Math.abs(Math.sin(q[5])) * (q[9] ? 0.45 : 1) - q2[2] * (q[5] < -0.1 && q2[2] > 0.06 ? 1.2 : 1);
  // el pie que empuja: [adelante, al lado (0 en la tabla, 1 en el suelo), altura del tobillo, talón arriba], según k.pu
  function pisada(pu, X, Y) {
    const S_ = TOB, m = (a, b, u) => a + (b - a) * u, e = u => u * u * (3 - 2 * u);
    if (pu < 0.22) { const u = pu / 0.22; return [m(X, 0.3, e(u)), smooth(0, 0.45, u), m(Y, S_, e(u)) + 0.07 * Math.sin(PI * u), 0]; }
    if (pu < 0.5) { const u = (pu - 0.22) / 0.28; return [m(0.3, -0.36, u), 1, S_ + 0.1 * smooth(0.55, 1, u), smooth(0.5, 1, u)]; }
    if (pu < 0.66) { const u = (pu - 0.5) / 0.16; return [m(-0.36, -0.47, Math.sin(u * PI / 2)), 1, m(0.19, 0.29, u), 1]; }
    if (pu < 1) { const u = (pu - 0.66) / 0.34; return [m(-0.47, X, e(u)), 1 - smooth(0.35, 0.85, u), m(0.29, Y, e(u)) + 0.05 * Math.sin(PI * u), 1 - smooth(0.2, 0.9, u)]; }
    const u = (pu - 1) / 0.25;
    return [m(-0.47, 0.3, e(u)), 1, m(0.29, S_, u) - 0.05 * Math.sin(PI * u), 1 - smooth(0.1, 0.6, u)];
  }
  // cuánto gira la cabeza para mirar hacia donde va (el pecho apunta a los dedos)
  const cabeza = q => { const [, w, sg] = mira(q); return q[6] > 0 ? 0 : sg * (q[9] ? 0.6 : 0.85) * (1 - w) * clamp(Math.abs(Math.cos(q[2])) * 1.6 - 0.2, 0, 1); };
  // LOS BRAZOS, sacados fotograma a fotograma de vídeos de gente saltando: [mano de delante, mano de atrás, codo de delante, codo de atrás], desde el
  // hombro: [hacia fuera, arriba, al frente]. Casi siempre cuelgan. Al saltar tira el codo, con el antebrazo colgando de él; nunca van abiertos en cruz
  const COD = [0.4, -0.5, -0.8], BRA = [
    [[0.17, -0.48, 0.07], [0.13, -0.49, 0.1], COD, COD],   // 0 rodando: sueltos junto a las piernas
    [[0.17, -0.49, 0.03], [0.23, -0.47, 0.04], [0.8, -0.2, -0.6], [0.8, -0.2, -0.6]],   // 1 agachado: cuelgan rectos por fuera de las rodillas
    [[0.38, -0.24, 0.1], [0.27, -0.42, -0.04], [0.5, 0.7, -0.5], [0.8, 0, -0.7]],   // 2 el golpe: sube el codo de delante y el antebrazo cuelga
    [[0.34, -0.15, 0.17], [0.35, -0.24, -0.17], [0.7, 0.3, -0.6], [0.7, 0.2, -0.7]],   // 3 arriba: recogidos, el de delante ante el pecho y el otro atrás
    [[0.31, -0.35, 0.09], [0.33, -0.34, -0.1], [0.7, 0, -0.7], [0.7, 0, -0.7]],   // 4 llegando: bajan los dos
    [[0.29, -0.36, 0.15], [0.05, -0.43, 0.22], [0.7, -0.2, -0.7], [0.7, -0.3, -0.7]],   // 5 en el suelo: el de delante algo abierto, el otro ante el muslo
  ];
  // cuánto baja la cabeza: rodando mira al frente; para saltar y en el aire, a la tabla
  const baja = (q, q2) => q[6] > 0 ? 0 : 0.08 + 0.42 * (q[9] ? 1 : smooth(0.3, 1, q2[3] || 0) * (1 - smooth(4.5, 6, q2[3] || 0)));
  const CEQ = [0.7, 0.3, -0.7], TRONCO = 0.46, H_ = V3(), W_ = V3(), PO_ = V3(), CO_ = V3(), H1_ = V3();
  function pose(q, h, t, q2 = Q0) {
    const [cr, pu, , le, fl, , ca, , eq, ai] = q, [A, w, sg] = mira(q), a = h.thigh || 0.43, b = h.shin || 0.43, c = Math.cos(A), s = Math.sin(A);
    const caido = ca > 0 ? smooth(1.7, 1.45, ca) * smooth(0, 0.5, ca) : 0, c0 = Math.cos(q[2]), s0 = Math.sin(q[2]), sc = c0 < -0.01 ? -1 : 1;
    const cuerpo = (o, X, y, Z) => o.set(X * c - Z * s, y, X * s + Z * c), L = (a + b) * 0.985;
    const ma = q[5] * sc, cm = Math.cos(ma), sm = Math.sin(ma), y00 = alza(q, q2), co = q2[1];
    // la tabla gira debajo: los pies se levantan, el de delante da la patada hacia fuera, y vuelven a pillarla
    const fa = Math.abs(fl), sa = Math.abs(q2[0]), suelta = clamp(Math.max(fa > 0 ? Math.sin(Math.min(fa, TAU) / 2) : 0, sa > PI ? 1 : smooth(0, 0.3, Math.sin(sa))), 0, 1), pat = fa > 0 ? smooth(TAU, 5.2, fa) * smooth(3, 4.4, fa) : 0;
    const fs = q2[3] || 0, golpea = (fs < 2 ? smooth(0.1, 1, fs) : 1 - smooth(2, 2.7, fs)) * (1 - w), sube_ = ai ? 0 : smooth(0.1, 0.28, Math.abs(q[5]));   // sube_: en manual, el peso en una punta
    const pies = [[J.hF, J.kF, J.fF, J.toeF, 1], [J.hB, J.kB, J.fB, J.toeB, -1]];
    // dónde va cada pie sobre la lija: rodando, encima de los tornillos; agachado para saltar, el de atrás en la cola
    const lija = (e, del, o) => {
      const pu_ = sube_ * ((q[5] < 0) === del ? 1 : 0), u = e * lerp(del ? lerp(0.165, 0.07, golpea) + 0.1 * pat : lerp(0.19, 0.3, golpea), 0.29, pu_) * (1 - 0.15 * suelta * (1 - pat)), k = Math.max(0, Math.abs(u) - 0.27) / 0.135, vv = LIJA + 0.055 * Math.pow(k, 1.4);
      const X = u * cm - vv * sm, y = y00 + u * sm + vv * cm + TOB + 0.16 * suelta, Z = -0.1 * pat * (del ? Math.sign(fl) : 0);
      return cuerpo(o, X * c0 + Z * s0, y, -X * s0 + Z * c0 + co);
    };
    const PX = -sg * 0.19 * c0, P_ = w > 0 ? pisada(pu, PX, MESA + TOB) : null;
    // el tronco: siempre igual de largo. Se dobla por la cadera cuanto más se agacha, y el culo va hacia atrás para no caerse
    const zan = P_ ? clamp(P_[0] / 0.45, -1, 1) : 0, incl = lerp(0.1 + (ai ? 0.5 : 1) * cr, 0.26 + 0.14 * smooth(0.1, -0.7, zan), w), lado = le * c0;
    let y0 = y00 + LIJA + TOB + L * 0.985 - 0.5 * cr - 0.05 * w;
    const hz = lerp(0.06 - 0.58 * TRONCO * Math.sin(incl), 0.02, w) + 0.62 * lado * (1 - w), ax = 0, az = sg * 0.05 * w, oz = co * c;
    for (const [, , F, To, e] of pies) {
      const delante = e === sg; let talon = 0; lija(e, delante, F);
      if (delante && w > 0) F.lerp(cuerpo(v, 0.13, MESA + TOB, 0), w);
      if (!delante && w > 0) {   // el que empuja: lo apoya delante, barre el suelo y vuelve
        cuerpo(F, P_[0], P_[2], lerp(-PX * s0, sg * 0.2, P_[1])); talon = P_[3];
      }
      To.set(F.x + e * 0.03, F.y - 0.15 * (h.pieS || 0.49) - 0.09 * talon + (e === sg ? 0.02 : -0.05) * ai * suelta, F.z + 0.15 - 0.03 * talon);
    }
    // la cadera baja lo que haga falta para que lleguen los dos pies
    H_.set(ax * c + az * s - sg * 0.05 * golpea - co * s, 0, hz + oz + 0.1 * w * s * sg);
    for (const [, , F, , e] of pies) { const x = F.x - H_.x - e * 0.095, z = F.z - H_.z, m = F.y + Math.sqrt(Math.max(0.09, L * L - x * x - z * z)); y0 = Math.min(y0, w > 0 && e !== sg ? lerp(y0, m, w) : m); }
    for (const [H, K, F, , e] of pies) {
      H.set(H_.x + e * 0.095, y0, H_.z); kneeIK(H, F, a, b, K);
      const ro = 0.05 * (1 - w) * smooth(0.2, 0.9, cr); K.x += e * ro * 0.6;
    }
    const y1 = y0 + TRONCO * Math.cos(incl), z1 = hz + oz + 0.1 * w * s * sg + TRONCO * Math.sin(incl) + 0.45 * lado * (1 - w) * 0.6 + eq * 0.1;
    J.ch.set(H_.x + sg * (0.03 + 0.05 * golpea) * (1 - w) - sm * 0.12, y1, z1);
    J.fw.set(sg * 0.55 * (1 - w) + 0.18 * w * zan * sg, 0, 1).normalize();   // el pecho, algo abierto hacia donde va
    v.set(J.fw.z, 0, -J.fw.x);
    const ba = 0.07 * ai * (1 - suelta * 0.4) - eq * 0.05;   // en el aire, el hombro de delante arriba
    J.sF.copy(J.ch).addScaledVector(v, 0.19); J.sB.copy(J.ch).addScaledVector(v, -0.19);
    J.sF.y = y1 + 0.04 + ba * sg; J.sB.y = y1 + 0.04 - ba * sg;
    J.hd.set(J.ch.x + sg * 0.05 * (1 - w), y1 + 0.27 - 0.05 * Math.sin(incl), J.ch.z + 0.04 + 0.12 * Math.sin(incl));
    // los brazos, según por dónde va el salto (BRA), y abiertos a media altura si está guardando el equilibrio
    const i0 = Math.floor(fs) % 6, i1 = (i0 + 1) % 6, uf = ease(fs - Math.floor(fs)), eqb = ca > 0 ? 0 : clamp(Math.abs(eq) * 2.5 + (eq ? 0.6 : 0) + Math.abs(lado) * 0.7, 0, 1) * (1 - w);
    for (const [AA, E, S, e] of [[J.aF, J.eF, J.sF, 1], [J.aB, J.eB, J.sB, -1]]) {
      const del = e === sg ? 0 : 1, m = Math.sin(t * 1.9 + e) * 0.012, br = w * zan * (del ? 1 : -1);   // al empujar, el brazo contrario al pie, como al andar
      PO_.set(...BRA[i0][del]); W_.copy(PO_).normalize(); let la = PO_.length();
      PO_.set(...BRA[i1][del]); la = lerp(la, PO_.length(), uf); W_.lerp(PO_.normalize(), uf).normalize();   // dirección y largo por separado: hace el arco, sin pasar pegado al cuerpo
      CO_.set(...BRA[i0][del + 2]).lerp(PO_.set(...BRA[i1][del + 2]), uf);
      for (const [q_, V_, C_] of [[eqb, PO_.set(del ? 0.36 : 0.38, -0.28 + eq * (del ? 0.14 : -0.14), del ? -0.04 : 0.1), CEQ], [w, v.set(0.12, -0.47 + 0.05 * Math.abs(br), 0.05 - 0.2 * br), COD]]) {
        if (!q_) continue;
        la = lerp(la, V_.length(), q_);
        W_.lerp(V_.normalize(), q_).normalize();
        CO_.lerp(H1_.set(...C_), q_);
      }
      W_.multiplyScalar(Math.min(la, 0.53));
      AA.set(S.x + W_.x * e, S.y + W_.y + m, S.z + W_.z);
      TABF.codo(E, S, AA, e * CO_.x, CO_.y, CO_.z);
    }
    J.gF = J.gB = 0.42;   // los dedos, sueltos
    if (caido > 0) {   // sentado en el suelo, con las manos atrás
      const L = [[J.hF, 0.1, 0.13, -0.1], [J.hB, -0.1, 0.13, -0.1], [J.kF, 0.17, 0.42, 0.24], [J.kB, -0.15, 0.2, 0.3], [J.fF, 0.18, 0.09, 0.5], [J.fB, -0.2, 0.09, 0.7], [J.toeF, 0.19, 0.14, 0.65], [J.toeB, -0.24, 0.2, 0.8], [J.ch, 0, 0.55, -0.26],
        [J.hd, 0, 0.82, -0.2], [J.sF, 0.19, 0.6, -0.27], [J.sB, -0.19, 0.6, -0.27], [J.eF, 0.34, 0.34, -0.42], [J.eB, -0.34, 0.34, -0.42], [J.aF, 0.36, 0.1, -0.5], [J.aB, -0.36, 0.1, -0.5]];
      for (const [o, x, y, z] of L) o.lerp(v.set(x, y, z), caido);
    }
  }
  function ponTabla(g, q, q2 = Q0) {   // en los ejes de la marcha
    const ca = q[6], sc = Math.cos(q[2]) < -0.01 ? -1 : 1;
    g.position.set(ca > 0 ? 0.75 * smooth(1.7, 1.2, ca) * smooth(0, 0.35, ca) : 0, alza(q, q2), q2[1]);
    g.rotation.set(q[4] + (ca > 0 ? PI * smooth(1.7, 1.4, ca) * smooth(0, 0.35, ca) : 0) - clamp(q[3], -0.8, 0.8) * 0.2 * sc, q[2] + q2[0], q[5] * sc);
  }
  return { puede, cabeza, baja, nuevo, paso, GRIND, foto2, apunta, tabla, foto, pose, mira, ponTabla, dura, railes, tapado, VMAX };
})();
