'use strict';
// =====================================================================================
//  EL AGUA QUE LEVANTA LA TABLA: las cortinas del canto y el rastro de espuma.
//  Lo usa solo wake.js, que le pasa lo que necesita: ahí dentro R, IN, CAM… son los del wake, no los del resto del juego.
// =====================================================================================
const WAKE_EFECTOS = ({ U, RIDER, surfaceH }) => {
// ---- CORTINAS DE AGUA: láminas de agua pulverizada que se estiran según vuelan (el abanico que levanta el canto,
//      el chorro de la hélice, el salpicón al caer). Son cuadrados instanciados que miran a la cámara.
const SH_N = 400;
const shGeo = new T.InstancedBufferGeometry();
shGeo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
shGeo.setIndex([0, 1, 2, 0, 2, 3]);
const shPos = new Float32Array(SH_N * 3), shVel = new Float32Array(SH_N * 3), shLS = new Float32Array(SH_N * 3), shMax = new Float32Array(SH_N);
shGeo.setAttribute('iPos', new T.InstancedBufferAttribute(shPos, 3));
shGeo.setAttribute('iVel', new T.InstancedBufferAttribute(shVel, 3));
shGeo.setAttribute('iLS', new T.InstancedBufferAttribute(shLS, 3));   // (vida 1→0, tamaño, semilla)
shGeo.instanceCount = SH_N;
const shMat = new T.ShaderMaterial({
  uniforms: { tNoise: U.tNoise },
  vertexShader: `attribute vec3 iPos; attribute vec3 iVel; attribute vec3 iLS; varying vec2 vC; varying vec3 vLS;
    void main(){ vC = position.xy; vLS = iLS; float age = 1.0 - iLS.x;
      vec3 ax = normalize(iVel + vec3(0.0, 0.001, 0.0)), side = normalize(cross(ax, cameraPosition - iPos));
      float s = iLS.x > 0.0 ? iLS.y * (0.4 + 1.25 * age) : 0.0;
      vec3 p = iPos + ax * position.y * s * 2.1 + side * position.x * s * 0.8;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
  fragmentShader: `uniform sampler2D tNoise; varying vec2 vC; varying vec3 vLS;
    void main(){ float r = length(vC); if (r > 1.0) discard;
      float n = texture2D(tNoise, vC * 0.23 + vLS.z * vec2(7.3, 3.1)).r, n2 = texture2D(tNoise, vC * 0.9 + vLS.z * vec2(1.7, 9.2)).r;
      float puff = smoothstep(1.0, 0.25, r), age = 1.0 - vLS.x;
      // al principio es una lámina casi entera; según envejece se rompe en gotas y se deshace
      float a = puff * smoothstep(0.40 + age * 0.33, 0.82 + age * 0.14, n * 0.65 + n2 * 0.5 + puff * 0.22) * smoothstep(0.0, 0.12, age) * smoothstep(0.0, 0.5, vLS.x);
      if (a < 0.01) discard;
      gl_FragColor = vec4(mix(vec3(0.60, 0.75, 0.84), vec3(0.93), n2 * 0.6 + puff * 0.4), a * 0.6); }`,
  transparent: true, depthWrite: false, side: T.DoubleSide
});
const sheets = new T.Mesh(shGeo, shMat); sheets.frustumCulled = false; sheets.renderOrder = 3; scene.add(sheets);
let shHead = 0;
function emitSheet(x, y, z, vx, vy, vz, size = 0.5, life = 0.7) {
  const i = shHead; shHead = (shHead + 1) % SH_N;
  shPos[i * 3] = x; shPos[i * 3 + 1] = y; shPos[i * 3 + 2] = z; shVel[i * 3] = vx; shVel[i * 3 + 1] = vy; shVel[i * 3 + 2] = vz;
  shLS[i * 3] = 1; shLS[i * 3 + 1] = size; shLS[i * 3 + 2] = rnd(); shMax[i] = life;
}
function updateSheets(dt) {
  for (let i = 0; i < SH_N; i++) {
    if (shLS[i * 3] <= 0) continue;
    shLS[i * 3] -= dt / shMax[i];
    shVel[i * 3 + 1] -= 7.5 * dt; shVel[i * 3] *= 1 - 1.6 * dt; shVel[i * 3 + 2] *= 1 - 1.6 * dt;
    shPos[i * 3] += shVel[i * 3] * dt; shPos[i * 3 + 1] += shVel[i * 3 + 1] * dt; shPos[i * 3 + 2] += shVel[i * 3 + 2] * dt;
    if (shPos[i * 3 + 1] < -0.3) shLS[i * 3] = 0;
  }
  shGeo.attributes.iPos.needsUpdate = true; shGeo.attributes.iVel.needsUpdate = true; shGeo.attributes.iLS.needsUpdate = true;
}
// salpicón redondo (al caer al agua o al despegar de la estela): k = fuerza
function splashSheets(x, z, k) {
  const n = Math.round(6 + k * 9);
  for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(1.2, 3.2) * k; emitSheet(x + Math.cos(a) * 0.3, 0.1, z + Math.sin(a) * 0.3, Math.cos(a) * v, rnd(2.2, 4.6) * Math.sqrt(k), Math.sin(a) * v, rnd(0.3, 0.6) * (0.7 + 0.5 * k), rnd(0.5, 0.95)); }
}

// =====================================================================================
//  ESTELA DE LA TABLA: franja de espuma que deja el canto al cortar el agua
// =====================================================================================
const TRAIL_N = 110, TRAIL_LIFE = 4.0;
const trail = { pts: [], acc: 0 };
const trailGeo = new T.BufferGeometry();
const trPos = new Float32Array(TRAIL_N * 2 * 3), trA = new Float32Array(TRAIL_N * 2), trU = new Float32Array(TRAIL_N * 2);
trailGeo.setAttribute('position', new T.BufferAttribute(trPos, 3));
trailGeo.setAttribute('aA', new T.BufferAttribute(trA, 1));
trailGeo.setAttribute('aU', new T.BufferAttribute(trU, 1));
{ const idx = []; for (let i = 0; i < TRAIL_N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } trailGeo.setIndex(idx); }
const trailMat = new T.ShaderMaterial({
  uniforms: { tNoise: U.tNoise, uTime: U.uTime },
  vertexShader: `attribute float aA; attribute float aU; varying float vA; varying float vU; varying vec2 vW;
    void main(){ vA = aA; vU = aU; vW = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `uniform sampler2D tNoise; uniform float uTime; varying float vA; varying float vU; varying vec2 vW;
    void main(){ float edge = 1.0 - abs(vU * 2.0 - 1.0); float n = texture2D(tNoise, vW * 0.35 + uTime * 0.02).r;
      float n2 = texture2D(tNoise, vW * 1.3 - uTime * 0.03).r;
      // espuma rota en hilos y burbujas, no una raya lisa
      float a = vA * smoothstep(0.0, 0.6, edge) * smoothstep(0.28, 0.72, n * 0.7 + n2 * 0.5); if (a < 0.02) discard;
      gl_FragColor = vec4(vec3(0.80, 0.86, 0.88), clamp(a, 0.0, 0.8)); }`,
  transparent: true, depthWrite: false, side: T.DoubleSide,
});
const trailMesh = new T.Mesh(trailGeo, trailMat); trailMesh.frustumCulled = false; trailMesh.renderOrder = 2; scene.add(trailMesh);
function updateTrail(dt, t) {
  const R = RIDER, riding = R.state === 'ride' || R.state === 'start';
  for (const q of trail.pts) q.age += dt;
  trail.acc += dt;
  if (trail.acc > 0.03) {
    trail.acc = 0;
    // el punto sale de la cola de la tabla (lo que va detrás según hacia dónde se mueve)
    const v = R.vel, sp = Math.hypot(v.x, v.z) || 1;
    trail.pts.unshift({ x: R.pos.x - v.x / sp * 0.55, z: R.pos.z - v.z / sp * 0.55, age: 0, on: riding, k: clamp(Math.abs(R.edge) * 2.2 + 0.35, 0.35, 1) });
    if (trail.pts.length > TRAIL_N) trail.pts.length = TRAIL_N;
  }
  const P = trail.pts;
  for (let i = 0; i < TRAIL_N; i++) {
    const q = P[Math.min(i, P.length - 1)];
    if (!q) continue;
    const q2 = P[Math.min(i + 1, P.length - 1)], q0 = P[Math.min(Math.max(i - 1, 0), P.length - 1)];
    let dx = q0.x - q2.x, dz = q0.z - q2.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    const life = clamp(1 - q.age / TRAIL_LIFE, 0, 1), w = (0.2 + 0.95 * (1 - life)) * q.k;   // la espuma se abre según queda atrás
    const y = surfaceH(q.x, q.z, t) + 0.04;
    trPos.set([q.x - dz * w, y, q.z + dx * w, q.x + dz * w, y, q.z - dx * w], i * 6);
    const a = i < P.length && q.on ? life * life * 0.5 * q.k : 0;
    trA[i * 2] = trA[i * 2 + 1] = a; trU[i * 2] = 0; trU[i * 2 + 1] = 1;
  }
  trailGeo.attributes.position.needsUpdate = true; trailGeo.attributes.aA.needsUpdate = true; trailGeo.attributes.aU.needsUpdate = true;
}
  return { splashSheets, emitSheet, trailMesh, trail, updateTrail, updateSheets };
};
