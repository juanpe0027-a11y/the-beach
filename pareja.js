'use strict';
// =====================================================================================
//  LA PAREJA DE LA TORRE 1 DE CANET: un matrimonio de unos 65 años, él calvo, de pie delante de la silla, de charla con el socorrista: qué buen
//  día, qué bonito está el mar… Ella, mientras, hace círculos con el pie en la arena. Son inventados (herramientas/pareja144.py).
//  Se cargan al acercarse y hablan si estás cerca (voz-par-*.mp3). Cada uno lo ve a su aire: no va por la sala.
// =====================================================================================
const PAREJA = (() => {
  const [X, Z] = TOWERS[3], RY = -Math.atan2(shoreZ(X + 25) - shoreZ(X - 25), 50), C = Math.cos(RY), S = Math.sin(RY);
  const en = (a, b) => [X + a * C + b * S, Z - a * S + b * C];   // desde la silla: b negativa, hacia el mar
  const F = {}, SRC = {}, W = { sp: 0, gait: 0, cr: 0, carry: 0, right: 0, kg: 0 };
  const [sx, sz] = en(0, 0), SOC = { x: sx, z: sz, label: null, lt: 0 };   // el de la silla es parte de la torre: solo habla
  const PIE = [0.17, 0.27], RP = 0.1;   // dónde hace ella los círculos y de qué radio

  function carga(n) {
    if (SRC[n] !== undefined) return;
    SRC[n] = null;
    loader.load(n + '.glb?v=1', q => {
      q.scene.traverse(o => { if (o.isMesh && o.material.name === 'banador') o.material.color.set(n === 'abuelo' ? 0x2458a8 : 0x8c2f6b); });
      SRC[n] = q.scene;
    }, undefined, () => setTimeout(() => { delete SRC[n]; }, 9000));
  }
  function nace(k, n, a, b, i) {
    const h = SRC[n] && humanoDe(SRC[n]);
    if (!h) return;
    const inn = new T.Group(), body = new T.Group(), [x, z] = en(a, b);
    inn.add(body);
    body.add(h.root);
    body.rotation.y = Math.PI / 2;
    scene.add(inn);
    F[k] = { h, inn, body, x, z, a: Math.atan2(sz - z, sx - x), ha: 0, ja: 0, i, label: null, lt: 0 };
    OBST.push([x, z, 0.34]);
    if (k !== 'm') return;
    const surco = new T.Mesh(new T.RingGeometry(RP - 0.035, RP + 0.035, 28), MAT(0x6d5536, 1, 0, { transparent: true, opacity: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    surco.rotation.x = -Math.PI / 2;
    surco.position.set(PIE[0], 0.016, PIE[1] + 0.07);
    body.add(surco);
  }

  // ---- la charla: [quién, qué voz, rótulo, segundos]
  const GUION = [['v', 'a', '¡Qué buen día hace hoy!', 2.1], ['m', 'b', '¡Ay, qué día más bonito, de verdad!', 2.9], ['s', 'c', 'Una maravilla. Ni una nube', 3.4],
    ['m', 'd', 'Mira qué color tiene el mar. Parece una piscina', 5], ['v', 'e', 'Con esta brisita se está en la gloria', 3], ['s', 'f', 'Hoy sí que da gusto trabajar', 5.5],
    ['v', 'g', 'Esto no se paga con dinero', 2.6], ['m', 'h', 'Cuarenta años viniendo, y cada día me gusta más', 4], ['s', 'i', '¡Pues que sean otros cuarenta!', 5.5],
    ['m', 'j', '¡Qué gustito! Y la arena, calentita', 4.4], ['v', 'k', 'Hay que disfrutar, que la vida son dos días', 3.7], ['s', 'l', '¡Que pasen buen día, pareja!', 24]];
  const Q = { i: -1, t: 0 };
  function pasa() {
    Q.i = (Q.i + 1) % GUION.length;
    Q.t = 0;
    const [k, v, txt, s] = GUION[Q.i], f = k === 's' ? SOC : F[k];
    VOZ.di('par-' + v, f);
    f.lt = 0;
    psSay(f, txt, Math.min(s, 4.6));
  }
  function pinta(f, dt, t, k) {
    const habla = Q.i >= 0 && GUION[Q.i][0] === k && Q.t < Math.min(4, GUION[Q.i][3]), a = (x, y, v = 4) => lerp(x, y, clamp(dt * v, 0, 1));
    f.ha = a(f.ha, habla ? 1 : 0);
    f.ja = a(f.ja, habla ? 0 : 1, 2.5);
    // miran al socorrista; y de vez en cuando se miran el uno al otro
    const o = F[k === 'v' ? 'm' : 'v'], q = Q.i >= 0 ? GUION[Q.i][0] : 's', m = q !== 's' && q !== k && o ? o : SOC, base = Math.atan2(sz - f.z, sx - f.x);
    f.a += clamp(angDiff(f.a, base + clamp(angDiff(base, Math.atan2(m.z - f.z, m.x - f.x)), -0.55, 0.55)), -2 * dt, 2 * dt);
    f.inn.visible = true;
    f.inn.position.set(f.x, groundH(f.x, f.z) + 0.01, f.z);
    f.inn.rotation.y = -f.a;
    f.inn.updateMatrixWorld(true);
    KITERS.pose(f.h, f.body, W, { ha: f.ha, ja: f.ja, i: f.i, alza: 0.1, pie: k === 'm' ? [PIE[0] + RP * Math.cos(t * 2.3), PIE[1] + RP * Math.sin(t * 2.3)] : null }, t);
    if (f.label) TR.rotulo(f, f.x, f.inn.position.y + 2, f.z, dt);
  }
  function tick(dt, t) {
    if (dt <= 0) return;
    const d = Math.hypot(R.x - X, R.z - Z), ve = Math.min(d, Math.hypot(camera.position.x - X, camera.position.z - Z));
    if (ve > 90) {
      Q.i = -1;
      for (const f of [F.v, F.m, SOC]) if (f) { if (f.inn) f.inn.visible = false; if (f.label) f.label.visible = false; }
    }
    if (ve > 130) return;
    carga('abuelo');
    if (SRC.abuelo) carga('abuela');
    if (!F.v) nace('v', 'abuelo', -0.75, -3.5, 1);
    if (!F.m) nace('m', 'abuela', 0.35, -3.65, 2);
    if (ve > 90 || !F.v || !F.m) return;
    Q.t += dt;
    if (d < 26) VOZ.pre(GUION.map(g => 'par-' + g[1]));
    if (Q.i < 0 ? d < 12 && GAME.running : Q.t > GUION[Q.i][3] && (Q.i < GUION.length - 1 || d < 14)) pasa();
    pinta(F.v, dt, t, 'v');
    pinta(F.m, dt, t, 'm');
    if (SOC.label) TR.rotulo(SOC, sx, groundH(X, Z) + 3.75, sz, dt);
  }
  return { tick, F, Q, SOC, GUION, en, pasa };
})();
window.__PJA = PAREJA;
