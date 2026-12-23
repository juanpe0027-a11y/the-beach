'use strict';
// =====================================================================================
//  LAS AMBULANCIAS, aparcadas donde están de verdad: la del Puerto (39.661391, -0.210040), blanca con franjas verdes y naranjas,
//  y la de Canet (39.680398, -0.203441), blanca con damero verde y un emblema inventado. Los rótulos son garabatos. No pisan la arena.
//  Ejes: +X hacia delante, +Z a su derecha. La mueve salvamento.js.
// =====================================================================================
const mkAmb = (x, z) => ({ x, z, h: -Math.PI / 2, hx: x, hz: z, v: 0, spin: 0, on: false, back: 0, door: 0, wantB: 0, wantD: 0, hide: false, ob: [-1.9, 0, 1.9].map(u => [x, z - u, 1.05]) });
const AMBS = [mkAmb(909.5, 268), mkAmb(-1271.5, 102.6)]; for (const A of AMBS) OBST.push(...A.ob);
{
  const WH = 0xf4f5f4, BK = 0x1a1c1e, GY = 0x8b9297, GN = 0x149a45, B = (w, h, d) => new T.BoxGeometry(w, h, d), C = (r, h, n = 16) => new T.CylinderGeometry(r, r, h, n);
  const arch = (x, n = 9) => Array.from({ length: n }, (_, i) => { const a = i / (n - 1) * Math.PI; return [x + 0.45 * Math.cos(a), 0.4 + 0.45 * Math.sin(a)]; });   // hueco de la rueda, de delante atrás
  const top = [[2.74, 0.4], [2.77, 0.82], [2.66, 1.06], [2.0, 1.34], [1.24, 2.22], [0.95, 2.4], [0.6, 2.46]], outl = [...top, [-2.62, 2.46], [-2.75, 2.34], [-2.75, 0.4], ...arch(-1.72).reverse(), ...arch(1.78).reverse()], shp = p => new T.Shape(p.map(q => new T.Vector2(...q)));
  const ext = (p, d) => { const g = new T.ExtrudeGeometry(shp(p), { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g; };
  const P = [], K = [];
  for (const s of [-1, 1]) P.push([ext(outl, 0.05), WH, [0, 0, s * 0.955]], [new T.CapsuleGeometry(0.05, 3.2, 4, 10), WH, [-1.02, 2.43, s * 0.945], [0, 0, Math.PI / 2]]);
  P.push([ext([...top, [0.5, 2.46], [0.5, 0.4], ...arch(1.78).reverse()], 1.88), WH], [B(3.25, 0.07, 1.88), WH, [-1.12, 2.425, 0]], [B(3.2, 0.08, 1.86), 0xb9bec0, [-1.1, 0.6, 0]], [B(0.02, 1.75, 1.84), 0xdfe3e4, [0.485, 1.5, 0]], [B(0.1, 0.2, 1.9), WH, [-2.7, 2.36, 0]]);
  // dentro: paredes con armarios, asiento y botiquín
  for (const x of [-2.1, -1.4, -0.7, 0]) P.push([B(0.62, 0.42, 0.24), [0xf0c419, 0xe7eaeb, 0xd3222a, 0xe7eaeb][(x * -10 / 7 | 0) % 4], [x, 1.95, -0.8]], [B(0.6, 0.02, 0.26), GY, [x, 1.72, -0.8]]); P.push([B(1.4, 0.45, 0.4), 0x2f6fb0, [-0.4, 0.86, 0.7]], [B(1.4, 0.5, 0.1), 0x2f6fb0, [-0.4, 1.3, 0.88]], [B(1.9, 0.12, 0.5), GY, [-1.3, 0.72, 0]], [B(0.3, 0.04, 1.2), 0xffffff, [-1, 2.37, 0]]);
  for (const s of [-1, 1]) K.push([B(1.0, 0.16, 0.2), BK, [-1.72, 0.76, s * 0.82]]);
  // morro: parachoques, rejilla, faros, luna, retrovisores y matrícula con garabatos
  K.push([B(0.16, 0.42, 1.94), BK, [2.74, 0.52, 0]], [B(0.04, 0.24, 1.0), 0x2a2d30, [2.745, 0.88, 0], [0, 0, 0.1]], [B(0.1, 0.34, 1.96), BK, [-2.78, 0.5, 0]], [B(0.02, 0.11, 0.5), 0xf2f3ee, [2.83, 0.56, 0]], [B(0.008, 0.05, 0.36), 0x4a4d50, [2.842, 0.56, 0.02], [0.05, 0, 0]]);
  for (const y of [0.8, 0.88, 0.96]) K.push([B(0.03, 0.02, 0.94), 0xc3c8ca, [2.775 - (y - 0.8) * 0.4, y, 0]]);
  for (const s of [-1, 1]) K.push([new T.SphereGeometry(1, 16, 10), 0xf3f6f8, [2.56, 0.98, s * 0.76], [0, s * -0.3, 0.42], [0.19, 0.11, 0.17]], [B(0.06, 0.05, 0.12), 0xf07f1c, [2.63, 0.86, s * 0.86]], [B(0.14, 0.34, 0.2), BK, [1.62, 1.52, s * 1.12]], [B(0.08, 0.05, 0.16), BK, [1.66, 1.42, s * 1.0]], [B(0.012, 0.28, 0.16), 0x9fb6c2, [1.545, 1.53, s * 1.12]], [B(0.03, 0.42, 0.12), 0xb01512, [-2.765, 1.2, s * 0.9]], [B(0.03, 0.12, 0.12), 0xf07f1c, [-2.766, 1.5, s * 0.9]], [B(0.16, 0.1, 0.18), 0xf4f5f4, [-2.55, 2.5, s * 0.7]]);
  { const a = [2.0, 1.34], b = [1.24, 2.22], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.atan2(b[1] - a[1], b[0] - a[0]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; K.push([B(l - 0.05, 0.02, 1.78), 0x20303a, [m[0], m[1], 0], [0, 0, t]], [B(l - 0.02, 0.012, 1.86), BK, [m[0], m[1], 0], [0, 0, t]]); for (const z of [-0.4, 0.35]) K.push([B(0.015, 0.02, 0.62), BK, [1.93, 1.44, z], [0.22, 0, t]]); }
  for (const [id, AMB] of AMBS.entries()) {
  const canet = id === 1, g = AMB.g = new T.Group(), vm = MAT(0xffffff, 0.6, 0.05, { vertexColors: true, side: T.DoubleSide }), pm = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.03, clearcoat: 0.7, clearcoatRoughness: 0.12 });
  const add = (o, p = g) => { o.castShadow = o.receiveShadow = true; p.add(o); return o; }; add(new T.Mesh(mergeParts(P), pm)); add(new T.Mesh(mergeParts(K), vm));
  // garabatos: parecen letras de lejos, pero no dicen nada
  let sd = 11; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647, gar = (c, x, y, w, h, col, n) => { c.save(); c.strokeStyle = col; c.lineWidth = h * 0.2; c.lineCap = 'round'; c.filter = `blur(${h * 0.07}px)`; const s = w / n; for (let i = 0; i < n; i++) { const q = x + i * s; c.beginPath(); c.moveTo(q + rn() * s * 0.3, y + rn() * h); for (let k = 0; k < 3; k++) c.lineTo(q + rn() * s * 0.75, y + rn() * h); c.stroke(); } c.restore(); };
  const S = 200, tx = canvasTex(1100, 500, (c, w, h) => {
    const X = x => (x + 2.75) * S, Y = y => (2.5 - y) * S, R = (a, b, d, e, col) => { c.fillStyle = col; c.fillRect(X(a), Y(e), (b - a) * S, (e - d) * S); }, pol = (l, col) => { c.fillStyle = col; c.beginPath(); for (const [x, y] of l) c.lineTo(X(x), Y(y)); c.closePath(); c.fill(); };
    c.fillStyle = '#f4f5f4'; c.fillRect(0, 0, w, h); if (canet) {
      const chk = (a, b, y, q) => { for (let i = 0, x = a; x < b; i++, x += q) R(x, Math.min(b, x + q), i % 2 ? y : y + q, i % 2 ? y + q : y + 2 * q, '#12794a'); }; chk(-2.5, 1.0, 2.14, 0.13); R(-2.55, 1.25, 2.06, 2.11, '#23262a'); chk(-1.22, 1.3, 0.47, 0.13); R(-0.9, 0.95, 0.74, 0.86, '#1a1c1e');
      R(-0.95, 0.52, 1.42, 1.98, '#1b2430'); pol([[0.8, 1.4], [1.72, 1.4], [1.66, 1.55], [1.2, 1.98], [0.8, 2.0]], '#1b2430'); c.strokeStyle = 'rgba(40,48,54,.55)'; c.lineWidth = 2; for (const [a, b] of [[-1.02, 0.58], [0.7, 1.78]]) c.strokeRect(X(a), Y(2.04), (b - a) * S, 1.58 * S); R(0.78, 0.98, 1.27, 1.31, '#15181b');
      // emblema inventado: un salvavidas con una ola dentro
      const em = (x, y, r) => { c.strokeStyle = '#1d56b8'; c.lineWidth = r * 0.24; c.beginPath(); c.arc(X(x), Y(y), r, 0, TAU); c.stroke(); c.strokeStyle = '#f4f5f4'; c.lineWidth = r * 0.26; for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + 0.5; c.beginPath(); c.arc(X(x), Y(y), r, a, a + 0.24); c.stroke(); } c.strokeStyle = '#1d56b8'; c.lineCap = 'round'; for (const o of [-0.26, 0.2]) { c.lineWidth = r * 0.17; c.beginPath(); for (let u = -0.58; u <= 0.59; u += 0.06) c.lineTo(X(x) + u * r, Y(y) + (o + 0.17 * Math.sin(u * 7)) * r); c.stroke(); } c.lineCap = 'butt'; }; em(-1.78, 1.62, 62); em(1.2, 1.2, 15);
      gar(c, X(-0.9), Y(1.24), 180, 30, '#1d3f96', 9); gar(c, X(1.02), Y(1.06), 72, 14, '#4a5a86', 6); gar(c, X(1.02), Y(0.97), 72, 5, '#6a7592', 9); c.fillStyle = '#1d56b8'; c.save(); c.translate(X(-2.5), Y(1.08)); for (let k = 0; k < 3; k++) { c.rotate(Math.PI / 3); c.fillRect(-6, -21, 12, 42); } c.restore(); return;
    }
    R(-2.75, 1.4, 2.2, 2.37, '#149a45'); R(-2.7, 0.55, 2.12, 2.15, '#e8641e');
    R(-2.62, 0.42, 1.42, 2.06, '#15181b'); for (const x of [-1.7, -0.78]) R(x, x + 0.02, 1.42, 2.06, '#3a3f44'); pol([[0.8, 1.4], [1.72, 1.4], [1.66, 1.55], [1.2, 2.06], [0.8, 2.08]], '#15181b');
    R(-2.75, -0.55, 1.1, 1.23, '#149a45'); for (let i = 0, x = -0.5; i < 13; i++) { const q = 0.11 * (1 - i / 14); R(x, x + q, 1.1 + i * 0.002, 1.23 - i * 0.004, '#149a45'); x += 0.135 - i * 0.002; }
    R(-2.7, 1.3, 0.8, 0.96, '#1a1c1e'); for (let x = -1.2; x < 1.15; x += 0.24) pol([[x, 0.74], [x + 0.15, 0.74], [x + 0.18, 0.5], [x + 0.03, 0.5]], '#e8641e'); for (const x of [-2.66, -2.42]) pol([[x, 0.74], [x + 0.13, 0.74], [x + 0.15, 0.5], [x + 0.02, 0.5]], '#e8641e');
    c.strokeStyle = 'rgba(40,48,54,.55)'; c.lineWidth = 2; for (const [a, b, d, e] of [[-0.8, 0.5, 0.45, 2.1], [0.7, 1.78, 0.45, 2.14]]) c.strokeRect(X(a), Y(e), (b - a) * S, (e - d) * S); for (const x of [-0.72, 0.78]) R(x, x + 0.2, 1.27, 1.31, '#15181b');
    pol([[1.45, 1.3], [1.55, 1.3], [1.4, 1.02], [1.3, 1.02]], '#149a45'); gar(c, X(1.22), Y(1.24), 64, 20, '#26305a', 4); for (const y of [0.76, 0.7, 0.64]) gar(c, X(1.0), Y(y + 0.28), 70, 7, '#5a6070', 9); gar(c, X(-2.6), Y(1.2), 84, 17, '#f4f5f4', 6);
  });
  const uv = q => { const p = q.attributes.position, u = q.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) + 2.75) / 5.5, p.getY(i) / 2.5); return q; }, sm = MAT(0xffffff, 0.38, 0.03, { map: tx, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1 });
  const sg = uv(new T.ShapeGeometry(shp(outl))); for (const s of [-1, 1]) { const o = new T.Mesh(sg, sm); o.position.z = s * 0.984; o.receiveShadow = true; g.add(o); }
  // la puerta del conductor, a la izquierda: el hueco oscuro y la hoja que gira por delante
  { const ds = [[0.7, 0.46], [1.32, 0.46], [1.32, 0.9], [1.78, 0.96], [1.78, 1.4], [1.7, 1.56], [1.22, 2.14], [0.7, 2.14]], h = new T.Mesh(new T.ShapeGeometry(shp(ds)), MAT(0x14171a, 0.9, 0, { side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1.5 })); h.position.z = -0.99; g.add(h); const dg = uv(new T.ShapeGeometry(shp(ds))); dg.translate(-1.78, 0, 0); const dm = sm.clone(); dm.polygonOffsetFactor = -4; const o = new T.Mesh(dg, dm); AMB.dd = new T.Group(); AMB.dd.position.set(1.78, 0, -1.004); AMB.dd.add(o); o.castShadow = true; g.add(AMB.dd); }
  // las puertas de atrás
  AMB.db = [-1, 1].map(s => { const d = new T.Group(); d.position.set(-2.76, 0, s * 0.94); add(new T.Mesh(mergeParts([[B(0.05, 1.68, 0.93), WH, [0, 1.5, -s * 0.466]], [B(0.056, 0.6, 0.7), 0x15181b, [0, 1.72, -s * 0.47]], ...(canet ? [0, 1, 2, 3, 4, 5, 6].map(k => [B(0.056, 0.13, 0.13), 0x12794a, [0, k % 2 ? 0.76 : 0.89, -s * (0.07 + k * 0.13)]]) : [[B(0.056, 0.13, 0.93), GN, [0, 1.17, -s * 0.466]], [B(0.056, 0.13, 0.93), GN, [0, 2.24, -s * 0.466]], [B(0.056, 0.16, 0.93), 0xe8641e, [0, 0.76, -s * 0.466]]]), [B(0.09, 0.2, 0.04), BK, [-0.02, 1.35, -s * 0.86]]]), vm), d); g.add(d); return d; });
  // el capó con el garabato rojo
  { const o = new T.Mesh(new T.PlaneGeometry(1.0, 0.3), MAT(0xffffff, 0.5, 0, { transparent: true, polygonOffset: true, polygonOffsetFactor: -3, map: canvasTex(512, 150, (c, w, h) => { c.clearRect(0, 0, w, h); gar(c, 30, 38, 450, 74, canet ? '#1d3f96' : '#cf1f22', 9); }) })); o.rotation.order = 'YXZ'; o.rotation.set(-Math.PI / 2 + 0.4, Math.PI / 2, 0); o.position.set(2.36, 1.2, 0); g.add(o); }
  // ruedas y luces
  const wg = mergeParts([[new T.TorusGeometry(0.26, 0.1, 12, 26), 0x17191a], [C(0.24, 0.16, 22), 0x9aa1a5, [0, 0, 0], [Math.PI / 2, 0, 0]], [C(0.13, 0.18, 14), 0x2a2d30, [0, 0, 0], [Math.PI / 2, 0, 0]], ...[0, 1, 2, 3].map(i => [B(0.42, 0.05, 0.165), 0x5d6468, [0, 0, 0], [0, 0, i * Math.PI / 4]])]);
  AMB.w = [[1.78, -0.84], [1.78, 0.84], [-1.72, -0.84], [-1.72, 0.84]].map(([x, z]) => { const o = add(new T.Mesh(wg, vm)); o.position.set(x, 0.36, z); return o; });
  AMB.l = [[0.75, 2.52, -0.55], [0.75, 2.52, 0.55], [-2.6, 2.57, -0.7], [-2.6, 2.57, 0.7]].map(([x, y, z], i) => { const m = MAT(0x1d4fff, 0.15, 0.1, { transparent: true, opacity: 0.92, emissive: 0x1f55ff, emissiveIntensity: 0.1 }), o = new T.Mesh(i < 2 ? B(0.26, 0.12, 0.62) : C(0.07, 0.1), m); o.position.set(x, y, z); g.add(o); return m; });
  scene.add(g);
  }
}
const ambPt = (A, a, b) => { const c = Math.cos(A.h), s = Math.sin(A.h); return [A.x + c * a - s * b, A.z + s * a + c * b]; };
function ambShow(A, dt, t) {
  const far = Math.hypot(camera.position.x - A.x, camera.position.z - A.z); A.g.visible = !A.hide && far < 700;
  [-1.9, 0, 1.9].forEach((u, i) => { const [x, z] = ambPt(A, u, 0); A.ob[i][0] = x; A.ob[i][1] = A.hide ? 9999 : z; }); if (!A.g.visible) return;
  const f = groundH(...ambPt(A, 1.78, 0)), b = groundH(...ambPt(A, -1.72, 0)); A.g.position.set(A.x, (f + b) / 2, A.z); A.g.rotation.set(0, -A.h, Math.atan2(f - b, 3.5), 'YXZ');
  A.back += clamp(A.wantB - A.back, -dt / 0.9, dt / 0.9); A.door += clamp(A.wantD - A.door, -dt / 0.7, dt / 0.7); A.db.forEach((d, i) => { d.rotation.y = (i ? 1 : -1) * 1.9 * ease(A.back); }); A.dd.rotation.y = -1.1 * ease(A.door);
  A.spin -= A.v * dt / 0.36; for (const w of A.w) w.rotation.z = A.spin; A.l.forEach((m, i) => { m.emissiveIntensity = A.on ? (Math.sin(t * 15 + i * 2.4) > 0 ? 3.4 : 0.15) : 0.1; });
}
