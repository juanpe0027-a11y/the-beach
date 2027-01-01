'use strict';
// =====================================================================================
//  LA FÍSICA DE LOS COCHES DE DRIFT: masa, inercia de giro y lo que agarra cada eje, como en un coche de verdad. Nada va por raíles: el derrape sale
//  de que las ruedas de atrás patinan (por el gas, que solo tira de ellas, o por el FRENO DE MANO, que las bloquea) y se quedan sin agarre de lado.
//    · al acelerar el peso se va atrás y al frenar, delante: levantar el gas o tocar el freno al entrar también suelta la cola
//    · las ruedas de delante se van solas hacia donde corre el coche, como cuando sueltas el volante; con la ayuda no se ve: solo giran con tu dedo
//    · con la ayuda (m.dr) va RECTO si no guías y se cruza solo si tú giras: cuanto más dedo, más ángulo, siempre hacia donde mandas. Al soltar
//      aguanta cruzado un rato y luego se endereza él, y al cambiar de curva pasa de un lado al otro con su peso, no de golpe. En la calle (m.calle) se cruza poco, salvo con el freno de mano
//    · con mucho ángulo el motor se corta un poco: es la única ayuda, para que un pulgar en el gas no acabe siempre en trompo
//  No dibuja nada ni conoce el circuito: jeep.js le pasa los mandos y él deja en el coche su velocidad (v, vh), su rumbo (h) y su giro (dw).
//  Metros, segundos, kilos y newtons. Positivo, a la derecha.
// =====================================================================================
const DRFIS = (() => {
  const G = 9.8, lim = (x, a, b) => Math.min(b, Math.max(a, x)), sua = (a, b, x) => { const k = lim((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  // m: masa · I: lo que cuesta hacerlo girar · a, b: del centro de masas a cada eje · hc: altura de ese centro · mf, mr: agarre · R, J: rueda e inercia de lo que gira con ella
  // T: par en las ruedas · P: potencia · giro: volante a tope · cx: aire
  const BASE = { m: 1240, I: 1900, a: 1.24, b: 1.36, hc: 0.46, mf: 1.2, mr: 1.26, R: 0.32, J: 5.2, T: 3600, P: 260000, giro: 0.62, cx: 0.55, cas: 1.06, am: 1300, lib: 4.4 };
  const AG = 0.35, lerp_ = (a, b, k) => a + (b - a) * k;
  const curva = s => Math.sin(1.42 * Math.atan(8 * s));   // cuánto agarra una rueda según lo que resbala: sube, toca techo y cae un poco

  function paso(C, dt, m) {   // m: { ix, gas, freno, mano, atras, mu, dr, calle, cu (cuesta) }
    const K = { ...BASE, ...C.K.fi }, D = C.df || (C.df = { om: 0, ax: 0, ay: 0, hu: 0 }), N = 8, q = dt / N, L = K.a + K.b;
    let v = C.v || 0, x = Math.cos(C.vh) * v, z = Math.sin(C.vh) * v, w = C.dw || 0, h = C.h, om = D.om, st = D.st || 0, ax = D.ax, ay = D.ay, hu = 0;
    for (let i = 0; i < N; i++) {
      const c = Math.cos(h), s = Math.sin(h);
      let u = c * x + s * z, l = -s * x + c * z;   // hacia delante y hacia la derecha del coche
      const V = Math.hypot(u, l), be = u > 1 ? Math.atan2(l + K.a * w, u) : 0, cas = sua(2, 6, V);
      const quiere = lim(m.ix * K.giro * (1 - 0.42 * sua(6, 26, V)) + K.cas * be * cas, -0.95, 0.95);
      st += lim(quiere - st, -8 * q, 8 * q);
      const Fz = K.m * G, tr = lim(K.m * ax * K.hc / L, -0.3 * Fz, 0.3 * Fz), Zf = Fz * K.b / L - tr, Zr = Fz * K.a / L + tr;
      // delante: solo guía y frena
      const cd = Math.cos(st), sd = Math.sin(st), uf = u, lf = l + K.a * w, fu = cd * uf + sd * lf, fl = -sd * uf + cd * lf, af = Math.atan2(fl, Math.max(Math.abs(fu), 1.2)), Mf = K.mf * m.mu * Zf;
      const fbx = m.freno ? -Math.sign(fu) * 0.72 * Mf * sua(0, 0.6, Math.abs(fu)) : 0, Ff = -Math.sqrt(Math.max(0, 1 - (fbx / Mf) ** 2 * 0.9)) * Mf * Math.sign(af) * curva(Math.abs(af));
      // detrás: el motor, los frenos y el agarre, repartido entre tirar y sujetar de lado
      const lr = l - K.b * w, bas = Math.max(Math.abs(u), 2.2), sx = (om * K.R - u) / bas, sy = lr / bas, si = Math.hypot(sx, sy) + 1e-6, Mr = K.mr * m.mu * Zr * (m.mano ? 0.62 : 1), Fr = Mr * curva(si), Rx = Fr * sx / si, Ry = -Fr * sy / si;
      const vr = om * K.R, corta = 1 - 0.8 * sua(0.75, 1.1, Math.abs(be)), tope = Math.max(7, V * 1.12 + K.lib + 2.4 * Math.min(1, Math.abs(be) * 3)), gas = m.gas * corta * (1 - sua(tope - 2, tope, vr));
      let par = gas * Math.min(K.T, K.P / Math.max(8, Math.abs(om))) - (m.gas ? 0 : 1.6 * om * 8) * sua(0, 2, Math.abs(om)) / 1;
      if (m.atras) par = -m.atras * 900 * (1 - sua(3.5, 6, -vr));
      const fre = (m.mano ? 5200 : 0) + (m.freno ? 0.5 * Mr * K.R : 0), dom = (par - Rx * K.R) / K.J * q;
      om += dom;
      om = Math.abs(om) <= fre / K.J * q ? 0 : om - Math.sign(om) * fre / K.J * q;
      // todo junto
      const X = cd * fbx - sd * Ff + Rx - K.cx * u * Math.abs(u) - 14 * (m.mu < 0.8 ? 6 : 1) * u, Y = sd * fbx + cd * Ff + Ry - 0.8 * l * Math.abs(l), M = K.a * (sd * fbx + cd * Ff) - K.b * Ry - K.am * w;
      let cue = -G * (m.cu || 0), ex = (c * X - s * Y) / K.m + c * cue, ez = (s * X + c * Y) / K.m + s * cue, gw = M / K.I;
      const k = u > 0 ? (m.dr || 0) * sua(2.5, 6, V) : 0;
      if (k > 0) {   // an: el ángulo que se busca, según lo que giras; lat: lo que tira hacia ese lado. Los dos tardan, que el coche pesa
        const A = Math.min((m.mano ? 9.6 : 8.6) * m.mu, V * V / 6), g = Math.atan2(-l, u), tx = x / V, tz = z / V, li = 1240 / K.m;
        // al soltar el dedo con el coche cruzado aguanta: un rato entero de lado y girando (AG), y luego se va enderezando sin prisa. Cortar gas lo acorta.
        // Si giras al otro lado, responde como siempre
        const ha = m.ix * Math.sign(D.an || 0), suel = (1 - sua(0.1, 0.5, ha)) * (1 - sua(0.12, 0.4, -ha)) * (m.calle ? 0.4 : 1);
        D.ts = suel > 0.5 ? (D.ts || 0) + q * (m.gas || m.mano ? 1 : 2) : 0;
        const fr = 0.06 + 0.94 * sua(AG, AG + 0.7, D.ts);
        D.lat = (D.lat || 0) + (m.ix * A - (D.lat || 0)) * lim(q * lerp_(5.5, 2.2 * fr, suel) * li, 0, 1);
        const an = Math.sign(m.ix) * sua(0.1, m.mano ? 0.5 : 0.75, Math.abs(m.ix)) * ((m.calle ? 0.16 : 0.74) + (m.mano ? 0.52 : 0)) * (m.gas || m.mano ? 1 : 0.6) * sua(3, 9, V);
        D.an = (D.an || 0) + (an - (D.an || 0)) * lim(q * lerp_(m.mano ? 7 : 4.6, 2 * fr, suel) * li, 0, 1);   // el freno de mano saca el culo antes y más
        const pa = Math.sign(D.an) * Math.max(0, g * Math.sign(D.an)) + Math.sign(D.an) * 0.08;   // suelto, se queda como iba: no se cruza más de lo que ya estaba
        if (Math.abs(D.an) > Math.abs(pa)) D.an += (pa - D.an) * lim(q * 9 * suel, 0, 1);
        const at = ex * tx + ez * tz + 1.6 * k * m.gas * (1 - sua(15, 23, V)), ap = (-ex * tz + ez * tx) * (1 - 0.9 * k) + D.lat * 0.9 * k;
        ex = at * tx - ap * tz;
        ez = at * tz + ap * tx;
        gw += (lim((ap / V + 3.6 * (D.an - g) - w) * 8, -11, 11) - gw) * 0.94 * k;
      } else D.lat = D.an = 0;
      x += ex * q;
      z += ez * q;
      w += gw * q;
      ax += (X / K.m - ax) * lim(q * 9, 0, 1);
      ay += (Y / K.m - ay) * lim(q * 9, 0, 1);
      // casi parado, rueda como un coche que maniobra (sin esto temblaría)
      const len = 1 - sua(0.6, 2.4, V);
      if (len > 0) {
        u = c * x + s * z;
        l = -s * x + c * z;
        const k = len * lim(q * 14, 0, 1);
        w += (u * Math.tan(st) / L - w) * k;
        l += (K.b * w - l) * k;
        if (!m.gas && !m.atras && Math.abs(u) < 0.25) u *= 1 - k;
        x = c * u - s * l;
        z = s * u + c * l;
      }
      h += w * q;
      hu = Math.max(hu, Math.abs(om * K.R - u) * 0.12 + Math.abs(lr) * 0.16);
    }
    const c = Math.cos(h), s = Math.sin(h), u = c * x + s * z, l = -s * x + c * z, V = Math.hypot(x, z);
    C.h = h;
    C.v = u < 0 ? -V : V;
    if (V > 0.02) C.vh = u < 0 ? Math.atan2(-z, -x) : Math.atan2(z, x);
    else C.vh = h;
    D.st = st;   // el de la física se va solo hacia donde corre el coche; el que se ve, con la ayuda puesta, es solo el que tú giras
    const ve = lim(m.ix * BASE.giro * (1 - 0.42 * sua(6, 26, V)), -0.95, 0.95);
    C.st = m.dr ? (C.st || 0) + (ve - (C.st || 0)) * lim(dt * 8, 0, 1) : st;
    C.dw = w;
    Object.assign(D, { om, ax, ay, hu, be: V > 1.5 ? Math.atan2(-l, Math.abs(u)) : 0 });   // be: cuánto va cruzado (+, el morro a la derecha de por donde corre)
    return D;
  }
  return { paso, BASE };
})();
