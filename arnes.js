// EL ARNÉS, LA BARRA Y LAS LÍNEAS DEL KITE. El arnés se talla sobre el cuerpo de cada uno (se mide su cintura por todo alrededor) y va
// cosido a los mismos huesos, así que se dobla con él: faja acolchada, barra de acero curva y gancho. Del gancho sale el lazo, y de él la
// cuerda que atraviesa la barra y se abre en las dos líneas de delante; de las puntas de la barra salen las de atrás, roja y azul.
//   ARNES.pon(h)      le pone el arnés a un cuerpo (setupHuman) y lo devuelve    ARNES.gancho(h, v)   dónde queda el gancho en el mundo
//   ARNES.equipo(s)   cuerdas nuevas para alguien    ARNES.tiende(E, …)   las tiende este fotograma
const ARNES = (() => {
  const NA = 60, NF = 13, a = V3(), b = V3(), c = V3(), d = V3(), Q = V3(), M = new T.Matrix4(), BRAZO = /clavicle|arm|hand|index|middle|ring|pinky|thumb|head|calf|foot|ball/;
  const NEGRO = 0x16191d, ACERO = 0xc9ced2, ROJO = 0xe23a30, AZUL = 0x2f74e0, LIMA = 0xc6f432;

  // ---- la tela de la faja: negra, con paneles, costuras y vivos de color
  const tela = () => canvasTex(1024, 256, (k, w, h) => {
    k.fillStyle = '#1b1f24'; k.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4) for (let x = (y / 4 % 2) * 3; x < w; x += 6) { k.fillStyle = 'rgba(255,255,255,.035)'; k.fillRect(x, y, 3, 2); }
    const panel = (x0, x1, col) => { k.fillStyle = col; k.beginPath(); k.moveTo(x0, h * 0.16);
      k.bezierCurveTo(x0 + (x1 - x0) * 0.3, h * 0.02, x0 + (x1 - x0) * 0.7, h * 0.02, x1, h * 0.16);
      k.bezierCurveTo(x1 - 16, h * 0.45, x1 - 16, h * 0.6, x1, h * 0.86);
        k.bezierCurveTo(x0 + (x1 - x0) * 0.7, h * 0.98, x0 + (x1 - x0) * 0.3, h * 0.98, x0, h * 0.86);
        k.bezierCurveTo(x0 + 16, h * 0.6, x0 + 16, h * 0.45, x0, h * 0.16); k.fill();
      k.strokeStyle = 'rgba(210,216,220,.35)'; k.lineWidth = 2; k.setLineDash([7, 5]); k.stroke(); k.setLineDash([]); };
    panel(w * 0.34, w * 0.66, '#2b3138'); panel(w * 0.19, w * 0.33, '#23282e'); panel(w * 0.67, w * 0.81, '#23282e');
    k.strokeStyle = '#c6f432'; k.lineWidth = 7; k.lineCap = 'round';
    for (const s of [0, 1]) { const X = x => s ? w - x : x; k.beginPath(); k.moveTo(X(w * 0.07), h * 0.5);
      k.bezierCurveTo(X(w * 0.18), h * 0.5, X(w * 0.24), h * 0.2, X(w * 0.42), h * 0.24); k.stroke(); }
    k.strokeStyle = '#0c0e10'; k.lineWidth = 20; for (const y of [0.36, 0.66]) for (const s of [0, 1]) { const X = x => s ? w - x : x; k.beginPath();
      k.moveTo(X(0), h * 0.5); k.quadraticCurveTo(X(w * 0.06), h * 0.5, X(w * 0.13), h * y); k.stroke(); }   // las cinchas
  });
  let mTela = null, mHierro = null; const HECHAS = new WeakMap();
  const mats = () => { mTela ||= MAT(0xffffff, 0.82, 0, { map: tela(), side: T.DoubleSide });
    mHierro ||= MAT(0xffffff, 0.28, 0.75, { vertexColors: true, envMapIntensity: 1.2 }); };

  // ---- se mide el cuerpo en su postura de descanso: x hacia su izquierda, y hacia arriba, z hacia delante, en metros desde las caderas
  function mide(h) {
    const L = []; h.sc.traverse(o => { if (o.isSkinnedMesh && o.visible && o.skeleton.bones.includes(h.b.Hips) && !/eye|teeth|short|poly|mechon|mo[ñn]|ceja/i.test(o.name)) L.push(o); });
    if (!L.length) return null;
      const ref = L.reduce((p, q) => q.geometry.attributes.position.count > p.geometry.attributes.position.count ? q : p), S = ref.skeleton;
    const ix = n => S.bones.indexOf(h.b[n]), inv = S.boneInverses, cad = inv[ix('Hips')], sitio = n => V3().setFromMatrixPosition(M.copy(inv[ix(n)]).invert()).applyMatrix4(cad);
    const l = sitio('LeftUpLeg'), r = sitio('RightUpLeg'), O = V3().addVectors(l, r).multiplyScalar(0.5), Y = sitio('Neck').sub(O).normalize(), X = l.clone().sub(r); X.addScaledVector(Y, -X.dot(Y)).normalize();
    const Z = V3().crossVectors(X, Y), esc = sitio('LeftLeg').distanceTo(l) / h.thigh, P = [];
    for (const m of L) {
      const K = m.skeleton, G = m.geometry.attributes, k = K.bones.indexOf(h.b.Hips), T4 = new T.Matrix4().multiplyMatrices(K.boneInverses[k], m.bindMatrix), aj = K.bones.map(o => S.bones.indexOf(o)), br = K.bones.map(o => BRAZO.test(o.name) || /Arm|Hand|Head|LeftLeg|RightLeg|Foot/.test(o.name));
      for (let i = 0; i < G.position.count; i++) {
        a.fromBufferAttribute(G.position, i).applyMatrix4(T4).sub(O).divideScalar(esc); const y = a.dot(Y); if (y < -0.06 || y > 0.42) continue;
        const I = [], W = []; let mal = 0; for (let q = 0; q < 4; q++) { const w = G.skinWeight.getComponent(i, q), j = G.skinIndex.getComponent(i, q);
          if (w > 0 && br[j]) mal += w; I.push(w > 0 ? Math.max(0, aj[j]) : 0); W.push(w); }
        if (mal < 0.3) P.push({ x: a.dot(X), y, z: a.dot(Z), I, W });
      }
    }
    return { P, S, X, Y, Z, O, esc, vuelve: new T.Matrix4().copy(cad).invert() };
  }

  // ---- la faja y el hierro
  function talla(h) {
    const B = mide(h); if (!B || B.P.length < 60) return null; const { P } = B, FI = 13, Y0 = 0.04, DY = 0.022, R0 = [];
    let zm = 0; { let lo = 9, hi = -9; for (const p of P) if (p.y > 0.1 && p.y < 0.2 && Math.abs(p.x) < 0.05) { lo = Math.min(lo, p.z);
      hi = Math.max(hi, p.z); } if (hi > lo) zm = (lo + hi) / 2; }
    for (const p of P) { p.t = Math.atan2(p.x, p.z - zm); p.r = Math.hypot(p.x, p.z - zm); }
    // lo que sobresale el cuerpo en cada dirección y altura, suavizado para que la faja sea una curva limpia
    for (let j = 0; j < FI; j++) { const f = []; for (let i = 0; i < NA; i++) { const t = i / NA * TAU, y = Y0 + j * DY; let r = 0;
      for (const p of P) if (Math.abs(p.y - y) < 0.022 && p.r < 0.32 && Math.abs(angDiff(t, p.t)) < 0.13) r = Math.max(r, p.r); f.push(r); } R0.push(f); }
    for (const f of R0) for (let i = 0; i < NA; i++) if (!f[i]) { let n = 1; while (n < NA / 2 && !f[(i + n) % NA] && !f[(i - n + NA) % NA]) n++;
      f[i] = Math.max(f[(i + n) % NA], f[(i - n + NA) % NA], 0.09); }
    const R1 = R0.map((f, j) => f.map((r, i) => { let s = 0, w = 0; for (let u = -2; u <= 2; u++) for (let v = -2; v <= 2; v++) { const g = R0[clamp(j + v, 0, FI - 1)][(i + u + NA) % NA], k = 1 / (1 + u * u + v * v); s += g * k; w += k; } return Math.max(r * 0.985, s / w); }));
    const radio = (t, y) => {
      const u = ((t / TAU % 1) + 1) % 1 * NA, i = Math.floor(u), f = u - i, v = clamp((y - Y0) / DY, 0, FI - 1.001), j = Math.floor(v), g = v - j, q = (m, n) => R1[m][n % NA]; return lerp(lerp(q(j, i), q(j, i + 1), f), lerp(q(j + 1, i), q(j + 1, i + 1), f), g); };
    const lugar = (t, y, e, o) => { const r = radio(t, y) + e; return o.set(Math.sin(t) * r, y, zm + Math.cos(t) * r); };
    const mundo = p => Q.copy(B.O).addScaledVector(B.X, p.x * B.esc).addScaledVector(B.Y, p.y * B.esc).addScaledVector(B.Z, p.z * B.esc).applyMatrix4(B.vuelve);
    const cerca = p => { let m = null, dm = 1e9; for (const q of P) { const e = (q.x - p.x) ** 2 + (q.y - p.y) ** 2 + (q.z - p.z) ** 2; if (e < dm) { dm = e;
      m = q; } } return m; };
    const pos = [], uv = [], si = [], sw = [], idx = [], mete = (p, q) => { mundo(p); pos.push(Q.x, Q.y, Q.z); si.push(...q.I); sw.push(...q.W); };
    for (let j = 0; j < NF; j++) for (let i = 0; i <= NA; i++) {   // alta en los riñones, baja en la barriga
      const t = i / NA * TAU, at = (1 - Math.cos(t)) / 2, v = j / (NF - 1), y = lerp(lerp(0.085, 0.075, at) + 0.018 * Math.sin(t) ** 2, lerp(0.185, 0.29, Math.pow(at, 0.8)), v);
      const e = 0.007 + (0.012 + 0.012 * at) * Math.pow(Math.sin(Math.PI * clamp(v, 0.02, 0.98)), 0.35) - (j === 0 || j === NF - 1 ? 0.012 : 0);
        lugar(t, y, e, a); mete(a, cerca(a)); uv.push(i / NA, v);
    }
    for (let j = 0; j < NF - 1; j++) for (let i = 0; i < NA; i++) { const p = j * (NA + 1) + i, q = p + NA + 1; idx.push(p, p + 1, q, p + 1, q + 1, q); }
    const geo = (p, i, I, W, extra) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      g.setAttribute('skinIndex', new T.Uint16BufferAttribute(I, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(W, 4));
      for (const k in extra) g.setAttribute(k, extra[k]); if (i) g.setIndex(i); if (!extra.normal) g.computeVertexNormals(); return g; };
    const faja = geo(pos, idx, si, sw, { uv: new T.Float32BufferAttribute(uv, 2) });
    { const n = faja.attributes.normal; for (let j = 0; j < NF; j++) { const p = j * (NA + 1), q = p + NA;
      a.fromBufferAttribute(n, p).add(b.fromBufferAttribute(n, q)).normalize(); n.setXYZ(p, a.x, a.y, a.z); n.setXYZ(q, a.x, a.y, a.z);
      } }   // sin costura delante
    // el hierro: barra curva de lado a lado, dos pletinas, hebillas y el gancho
    const yG = 0.132, cur = []; for (let i = 0; i <= 14; i++) { const t = (i / 14 - 0.5) * 1.5;
      cur.push(lugar(t, yG + 0.012 * (1 - Math.cos(t * 2)), 0.034 + 0.012 * Math.cos(t * 2), V3())); }
    const m = cur[7], piezas = [[tubo(cur, 0.0075, 28), ACERO], [tubo(cur.map((p, i) => lugar((i / 14 - 0.5) * 1.35, yG, 0.021, V3())), 0.017, 28, 0.45), NEGRO]];
    const g0 = [[0, 0.004, 0], [0, 0.012, 0.012], [0, 0.016, 0.028], [0, 0.008, 0.042], [0, -0.01, 0.046], [0, -0.024, 0.041]].map(q => V3(m.x + q[0], m.y + q[1], m.z + q[2])); piezas.push([tubo(g0, 0.0075, 14), ACERO]);
    for (const s of [-1, 1]) piezas.push([tubo([-0.028, -0.012, 0.012, 0.028].map(y => lugar(s * 0.76, yG + y, 0.03 - Math.abs(y) * 0.2, V3())), 0.011, 8), ACERO],
      [tubo([0.6, 0.72, 0.84, 0.98].map((t, i) => lugar(s * t, yG + 0.004 * i, 0.026, V3())), 0.012, 10, 0.4), 0x2a2f35]);
    const H = mergeParts(piezas), hp = [], hn = [], hi = [], hw = [], cen = cerca({ x: 0, y: yG, z: m.z }), pp = H.attributes.position, nn = H.attributes.normal;
    for (let i = 0; i < pp.count; i++) { a.fromBufferAttribute(pp, i); mundo(a); hp.push(Q.x, Q.y, Q.z); a.fromBufferAttribute(nn, i);
      Q.set(0, 0, 0).addScaledVector(B.X, a.x).addScaledVector(B.Y, a.y).addScaledVector(B.Z, a.z).transformDirection(B.vuelve); hn.push(Q.x, Q.y, Q.z);
      hi.push(...cen.I); hw.push(...cen.W); }
    const hierro = geo(hp, H.index && [...H.index.array], hi, hw, { normal: new T.Float32BufferAttribute(hn, 3), color: H.attributes.color });
    const punta = mundo(g0[2]).clone(); return { faja, hierro, punta, I: cen.I, W: cen.W };
  }
  // un tubo por una curva suave, con las puntas cerradas (chato: cuánto se aplasta de alto)
  function tubo(P, r, n = 12, chato = 1) {
    const C = new T.CatmullRomCurve3(P), g = new T.TubeGeometry(C, n, r, 8), p = g.attributes.position;
    for (let i = 0; i <= n; i++) { const e = i === 0 || i === n ? 0.02 : i === 1 || i === n - 1 ? 0.8 : 1; C.getPointAt(i / n, c);
      for (let j = 0; j < 9; j++) { const q = i * 9 + j; a.fromBufferAttribute(p, q).sub(c).multiplyScalar(e); if (chato !== 1) a.y /= chato;
      p.setXYZ(q, c.x + a.x, c.y + a.y, c.z + a.z); } }
    if (chato !== 1) g.computeVertexNormals(); return g;
  }
  function pon(h) {
    if (h.arnes !== undefined) return h.arnes; mats(); const clave = h.b.Hips && h.sc.getObjectByProperty('isSkinnedMesh', true);
      let G = clave && HECHAS.get(clave.geometry);
    if (!G) { try { G = talla(h); } catch (e) { console.warn('arnés', e.message); G = null; } if (G && clave) HECHAS.set(clave.geometry, G); }
    if (!G) return h.arnes = null; let S = null, n = 0;
      h.sc.traverse(o => { if (o.isSkinnedMesh && o.visible && o.skeleton.bones.includes(h.b.Hips) && !/eye|teeth|short|poly|mechon|mo[ñn]|ceja/i.test(o.name) && o.geometry.attributes.position.count > n) { n = o.geometry.attributes.position.count; S = o.skeleton; } });
    const g = new T.Group(), I = new T.Matrix4(); for (const [q, m] of [[G.faja, mTela], [G.hierro, mHierro]]) { const o = new T.SkinnedMesh(q, m);
      o.frustumCulled = false; o.castShadow = true; o.boundingSphere = new T.Sphere(V3(), 1e4); g.add(o); o.bind(S, I); }
    h.root.add(g); return h.arnes = { g, S, G };
  }
  // el gancho, siguiendo a los huesos de la cintura
  function gancho(h, v) {
    const A = h && h.arnes; if (!A) return null; v.set(0, 0, 0); let s = 0;
    for (let q = 0; q < 4; q++) { const w = A.G.W[q], i = A.G.I[q]; if (!(w > 0)) continue; s += w;
      v.addScaledVector(a.copy(A.G.punta).applyMatrix4(A.S.boneInverses[i]).applyMatrix4(A.S.bones[i].matrixWorld), w); } return v.divideScalar(s || 1);
  }

  // ---- la barra: a lo largo de y, con la cometa hacia +z. Puño de goma con estrías, flotadores blandos y los ganchos para recoger las líneas
  { const perfil = [[-0.262, 0.004], [-0.258, 0.015], [-0.245, 0.023], [-0.215, 0.026], [-0.185, 0.022], [-0.172, 0.0165]], P = [...perfil];
    for (let i = 0; i <= 26; i++) { const y = -0.165 + i / 26 * 0.33; P.push([y, Math.abs(y) < 0.026 ? 0.023 : 0.0158 + 0.0012 * (i % 2)]);
      } for (const p of [...perfil].reverse()) P.push([-p[0], p[1]]);
    const g = new T.LatheGeometry(P.map(p => new T.Vector2(p[1], p[0])), 14), q = g.attributes.position, col = [], k = new T.Color();
    for (let i = 0; i < q.count; i++) { const y = q.getY(i), f = Math.abs(y);
      k.set(f < 0.027 ? 0x3a4046 : f > 0.17 ? (y < 0 ? ROJO : AZUL) : f > 0.075 && f < 0.088 ? LIMA : NEGRO); col.push(k.r, k.g, k.b); }
    const L = [[g, 0xffffff]];
    for (const s of [-1, 1]) {
      L.push([tubo([[0.196, 0.02], [0.2, 0.042], [0.222, 0.054], [0.246, 0.05]].map(p => V3(0, s * p[0], p[1])), 0.0055, 10), 0x2a2f35]); }
    const G = mergeParts(L), p = G.attributes.position; G.attributes.color.array.set(col);
      for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + 0.45 * p.getY(i) ** 2); G.computeVertexNormals();
    KITE.bar.geometry.dispose(); KITE.bar.geometry = G; KITE.bar.material = MAT(0xffffff, 0.62, 0, { vertexColors: true }); }
  const giraBarra = (o, eje, z) => { a.copy(z).addScaledVector(eje, -z.dot(eje)); if (a.lengthSq() < 1e-6) a.set(0, 1, 0); a.normalize();
    o.quaternion.setFromRotationMatrix(M.makeBasis(b.crossVectors(eje, a), eje, a)); };

  // ---- las cuerdas. De cerca, las que se ven tienen grueso (tubos); a lo lejos basta con una línea
  const LS = 20, BR = 4, NL = (4 * LS + 6 * BR) * 2, TS = 12, TC = 6, TL = 6, COL = [[0.93, 0.94, 0.9], [0.95, 0.2, 0.16], [0.16, 0.42, 0.95], [0.1, 0.11, 0.13], [0.86, 0.13, 0.12]];
  function equipo(lines) {
    const g = lines.geometry; g.setAttribute('position', new T.BufferAttribute(new Float32Array(NL * 3), 3));
      g.setAttribute('color', new T.BufferAttribute(new Float32Array(NL * 3), 3)); lines.material.vertexColors = true; lines.material.color.set(0xffffff);
    const t = new T.BufferGeometry(), nv = TL * (TS + 1) * TC, ix = [];
      for (const k of ['position', 'normal', 'color']) t.setAttribute(k, new T.BufferAttribute(new Float32Array(nv * 3), 3));
    for (let l = 0; l < TL; l++) for (let i = 0; i < TS; i++) for (let j = 0; j < TC; j++) {
      const o = l * (TS + 1) * TC, p = o + i * TC + j, q = o + i * TC + (j + 1) % TC; ix.push(p, p + TC, q, q, p + TC, q + TC); } t.setIndex(ix);
    const m = new T.Mesh(t, MAT(0xffffff, 0.6, 0, { vertexColors: true })); m.frustumCulled = false; m.castShadow = true; lines.add(m);
      return { lines, tubos: m, n: 0, l: 0 };
  }
  const pt = V3(), p0 = V3(), dd = V3(), nx = V3(), ny = V3();
  function curva(A, B, sag, ph, s, o) { const w = 4 * s * (1 - s), v = 0.025 * Math.sin(ph + s * 9) * w; o.lerpVectors(A, B, s); o.y -= sag * w;
    o.addScaledVector(WIND.D, sag * 0.3 * w); o.x += v; o.z += v; return o; }
  function hilo(E, f, n, col, suelo) {
    const P = E.lines.geometry.attributes.position, C = E.lines.geometry.attributes.color, k = COL[col];
    for (let i = 0; i < n; i++) for (const s of [i / n, (i + 1) / n]) { f(s, pt); if (suelo) pt.y = Math.max(pt.y, groundH(pt.x, pt.z) + 0.03);
      P.setXYZ(E.n, pt.x, pt.y, pt.z); C.setXYZ(E.n++, k[0], k[1], k[2]); }
  }
  function soga(E, f, r, col) {
    const g = E.tubos.geometry.attributes, k = COL[col]; let q = E.l++ * (TS + 1) * TC;
    for (let i = 0; i <= TS; i++) {
      f(i / TS, p0); f(Math.min(1, i / TS + 0.03), dd); if (i === TS) { dd.copy(p0); f(0.97, pt); dd.sub(pt); } else dd.sub(p0); dd.normalize();
        nx.set(Math.abs(dd.y) > 0.9 ? 1 : 0, Math.abs(dd.y) > 0.9 ? 0 : 1, 0).cross(dd).normalize(); ny.crossVectors(dd, nx);
      for (let j = 0; j < TC; j++) { const w = j / TC * TAU, x = Math.cos(w), y = Math.sin(w); pt.copy(nx).multiplyScalar(x).addScaledVector(ny, y);
        g.position.setXYZ(q, p0.x + pt.x * r, p0.y + pt.y * r, p0.z + pt.z * r); g.normal.setXYZ(q, pt.x, pt.y, pt.z); g.color.setXYZ(q++, k[0], k[1], k[2]);
        }
    }
  }
  const G0 = V3(), G1 = V3(), G2 = V3(), G3 = V3(), F1 = V3(), F2 = V3(), N1 = V3(), Z = V3(), NZ = V3(), LADO = V3(), lazo = new T.CatmullRomCurve3([G0, G1, G2, G3]);
  // gan: dónde engancha (null: va suelto y el lazo cuelga de la barra); C: centro de la barra; eje: su dirección; K: la cometa; sag: cuánto cuelgan las líneas
  function tiende(E, gan, C, eje, K, sag, t, { suelo = false, cerca = true } = {}) {
    E.n = E.l = 0; Z.subVectors(K.position, C).normalize(); const S = G3; S.copy(C).addScaledVector(Z, 1.5); G2.copy(C);
    if (gan) { G0.copy(gan); G1.copy(gan).lerp(C, 0.5).addScaledVector(Z, -0.03); G1.y -= 0.02; } else { G0.copy(C).addScaledVector(Z, -0.13); G0.y -= 0.09;
      G1.copy(C).addScaledVector(Z, -0.07); G1.y -= 0.02; }
    const cen = (s, o) => lazo.getPoint(s, o); if (cerca) soga(E, cen, 0.0075, 3); else hilo(E, cen, 6, 3);
    if (cerca) {   // el lazo rojo del gancho
      LADO.copy(eje); d.subVectors(gan ? G1 : C, G0).normalize(); const ce = V3().copy(G0).addScaledVector(d, 0.036), dir = d.clone(), la = LADO.clone();
      soga(E, (s, o) => o.copy(ce).addScaledVector(dir, -0.04 * Math.cos(s * TAU)).addScaledVector(la, 0.02 * Math.sin(s * TAU)), 0.0072, 4);
    }
    [['fl', 0, ['f1', 'f2']], ['fr', 2, ['f3', 'f4']]].forEach(([q, ph, bri]) => {   // las de delante, con su brida de tres cabos en el borde de ataque
      K.localToWorld(N1.copy(KITE.ancla(K, q))); F2.copy(N1).addScaledVector(Z, -1.7);
        const A = S.clone(), B = F2.clone(), f = (s, o) => curva(A, B, sag, t * 23 + ph, s, o); hilo(E, f, LS, 0, suelo);
        if (cerca) soga(E, (s, o) => f(s * 0.1, o), 0.0045, 0);
      for (const u of [q, ...bri]) { const e = K.localToWorld(V3().copy(KITE.ancla(K, u)));
        hilo(E, (s, o) => { o.lerpVectors(B, e, s); o.addScaledVector(Z, -0.22 * Math.sin(Math.PI * s)); return o; }, BR, 0, suelo); }
    });
    [['bl', -1, 1], ['br', 1, 2]].forEach(([q, s, col]) => {   // las de atrás, desde las puntas de la barra: el primer tramo es más grueso
      const A = V3().copy(C).addScaledVector(eje, 0.255 * s).addScaledVector(NZ.copy(Z).addScaledVector(eje, -Z.dot(eje)).normalize(), 0.045), B = K.localToWorld(V3().copy(KITE.ancla(K, q))), f = (u, o) => curva(A, B, sag * 1.15, t * 19 + 5 + s, u, o); hilo(E, f, LS, col, suelo); if (cerca) soga(E, (u, o) => f(u * 0.09, o), 0.0048, col);
    });
    const g = E.lines.geometry, h = E.tubos.geometry; g.setDrawRange(0, E.n); g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
      E.tubos.visible = cerca && !suelo;
    if (E.tubos.visible) { h.setDrawRange(0, E.l * TS * TC * 6); for (const k in h.attributes) h.attributes[k].needsUpdate = true; }
  }
  const mio = equipo(KITE.lines);
  return { pon, gancho, equipo, tiende, giraBarra, curva, mio };
})();
