'use strict';
// =====================================================================================
//  EL HUMO DE LAS RUEDAS de los coches de drift: bocanadas blandas que salen a ras de suelo, crecen, suben despacio y se las lleva el viento.
//  DRHUMO.echa(x, y, z, vx, vz, k, polvo): k, cuánto (0 a 1); polvo: de tierra, no de goma
// =====================================================================================
const DRHUMO = (() => {
  const M = FLOJO ? 150 : IS_MOBILE ? 260 : 620, CABE = FLOJO ? 0.5 : 1, p = new Float32Array(M * 3), v = new Float32Array(M * 3), d = new Float32Array(M * 4), t = new Float32Array(M);
  // una bocanada pintada una vez: bolas blandas amontonadas. Rojo, lo clara que es; verde, lo que tapa
  const TX = (() => {
    const N = 128, c = document.createElement('canvas'), q = c.getContext('2d'), B = [];
    c.width = c.height = N;
    const I = q.createImageData(N, N);
    let u = 7;
    const az = () => (u = (u * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 30; i++) {
      const a = az() * 6.28, r = 0.31 * Math.sqrt(az());
      B.push([0.5 + r * Math.cos(a), 0.5 + r * Math.sin(a), 0.13 + 0.12 * az() * (1 - r)]);
    }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let al = 0, l = 0;
      for (const [bx, by, r] of B) {
        const e = Math.hypot(x / N - bx, y / N - by) / r;
        if (e >= 1) continue;
        const k = (1 - e * e) ** 2;
        al = 1 - (1 - al) * (1 - 0.5 * k);
        l += k * (0.5 - (y / N - by) / r * 0.7);
      }
      const o = (y * N + x) * 4, bor = Math.max(0, 1 - (Math.hypot(x / N - 0.5, y / N - 0.5) * 2) ** 5);
      I.data[o] = 255 * Math.min(1, 0.45 + 0.3 * l);
      I.data[o + 1] = 255 * al * bor;
      I.data[o + 3] = 255;
    }
    q.putImageData(I, 0, 0);
    return new T.CanvasTexture(c);
  })();
  const g = new T.BufferGeometry(), aP = new T.BufferAttribute(p, 3), aD = new T.BufferAttribute(d, 4);   // d: vida, tamaño, giro, polvo
  g.setAttribute('position', aP);
  g.setAttribute('aD', aD);
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uS: { value: 400 }, uT: { value: TX }, uX: { value: 420 } },
    vertexShader: `attribute vec4 aD; uniform float uS, uX; varying vec4 vD;
      void main(){ vD = aD; vec4 q = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * q;
      gl_PointSize = aD.x > 0.0 ? min(aD.y * uS / max(0.6, -q.z), uX) : 0.0; vD.x = aD.x; vD.y = smoothstep(1.2, 4.5, -q.z); }`,
    fragmentShader: `varying vec4 vD; uniform sampler2D uT;
      void main(){ vec2 q = gl_PointCoord - 0.5; float c = cos(vD.z), s = sin(vD.z); vec2 r = vec2(c * q.x - s * q.y, s * q.x + c * q.y) + 0.5;
        if (r.x < 0.0 || r.y < 0.0 || r.x > 1.0 || r.y > 1.0) discard;
        vec4 b = texture2D(uT, r); float a = b.g * smoothstep(0.0, 0.7, vD.x) * smoothstep(1.0, 0.95, vD.x) * 0.5 * vD.y; if (a < 0.006) discard;
        vec3 k = mix(vec3(0.88, 0.9, 0.93), vec3(0.62, 0.53, 0.41), vD.w) * (0.7 + 0.32 * b.r - q.y * 0.16); gl_FragColor = vec4(k, a); }` });
  const o = new T.Points(g, m);
  o.frustumCulled = false;
  o.renderOrder = 6;
  o.visible = false;
  scene.add(o);
  let i = 0, vivas = 0;
  const su = new Float32Array(M);   // a qué altura está el suelo de cada bocanada (en el puente, el tablero)
  const az = q => (Math.random() - 0.5) * q;
  function echa(x, y, z, vx, vz, k, polvo = 0) {
    const a = i * 3, b = i * 4;
    p[a] = x + az(0.3);
    p[a + 1] = y + 0.4;
    p[a + 2] = z + az(0.3);
    v[a] = vx + az(1.6);
    v[a + 1] = 0.35 + Math.random() * 0.7;
    v[a + 2] = vz + az(1.6);
    su[i] = y;
    d[b] = 1;
    d[b + 1] = 0.8 + 0.5 * k;
    d[b + 2] = Math.random() * 6.28;
    d[b + 3] = polvo;
    t[i] = (1.5 + 1.9 * k) * (0.75 + Math.random() * 0.5) * (polvo ? 0.7 : 1);
    i = (i + 1) % M;
    vivas = 1;
  }
  function tick(dt) {
    o.visible = !!vivas;
    if (!vivas) return;
    vivas = 0;
    const r = Math.exp(-1.9 * dt), wx = WIND.D.x * 0.7, wz = WIND.D.z * 0.7;
    for (let j = 0; j < M; j++) {
      const a = j * 3, b = j * 4;
      if (d[b] <= 0) continue;
      vivas = 1;
      d[b] -= dt / t[j];
      d[b + 1] += dt * 2.6 * (0.25 + d[b]);
      p[a + 1] = Math.max(p[a + 1], su[j] + d[b + 1] * 0.4);   // que el suelo no la corte por la mitad
      d[b + 2] += dt * (j % 2 ? 0.25 : -0.25);
      v[a] = wx + (v[a] - wx) * r;
      v[a + 2] = wz + (v[a + 2] - wz) * r;
      for (let q = 0; q < 3; q++) p[a + q] += v[a + q] * dt;
    }
    m.uniforms.uX.value = (IS_MOBILE ? 0.62 : 0.8) * innerHeight * renderer.getPixelRatio();
    m.uniforms.uS.value = innerHeight * renderer.getPixelRatio() * 0.5 / Math.tan(camera.fov * Math.PI / 360);
    aP.needsUpdate = aD.needsUpdate = true;
  }
  return { echa, tick, o, CABE };
})();
