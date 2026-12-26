'use strict';
// =====================================================================================
//  LA ESTELA DEL SURF: el agua blanca que deja la tabla por donde pasa y el abanico que levanta el canto en los giros.
//  Son copos blandos que crecen y se deshacen. Los de la estela van con la ola, así se quedan dibujados en la pared.
// =====================================================================================
const ESTELA = (() => {
  const N = IS_MOBILE ? 420 : 760, g = new T.BufferGeometry(), pos = new Float32Array(N * 3), vel = new Float32Array(N * 3);
  const dat = new Float32Array(N * 4), max = new Float32Array(N), gra = new Float32Array(N);   // dat: vida, tamaño, dibujo, fuerza
  g.setAttribute('position', new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage));
  g.setAttribute('aD', new T.BufferAttribute(dat, 4).setUsage(T.DynamicDrawUsage));
  const m = new T.ShaderMaterial({
    uniforms: { uK: { value: 600 } }, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 aD; uniform float uK; varying vec3 vD;
      void main(){ vD = vec3(aD.x, aD.z, aD.w); vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
        gl_PointSize = aD.x > 0.0 ? min(420.0, aD.y * (1.9 - 1.15 * aD.x) * uK / max(0.3, -mv.z)) : 0.0; }`,
    fragmentShader: `varying vec3 vD;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){ vec2 p = gl_PointCoord - 0.5; float r = length(p) * 2.0; if (r > 1.0) discard;
        float k = n(p * 9.0 + vD.y * 40.0) * 0.5 + n(p * 24.0 + vD.y * 90.0) * 0.5;
        float a = smoothstep(0.0, 0.42, (1.0 - r) + (k - 0.66) * 1.25) * smoothstep(0.0, 0.55, vD.x) * vD.z; if (a < 0.01) discard;
        gl_FragColor = vec4(mix(vec3(0.74, 0.86, 0.91), vec3(0.98, 1.0, 1.0), clamp(0.62 - p.y * 0.8 + (k - 0.5) * 0.7, 0.0, 1.0)), a); }`,
  });
  const o = new T.Points(g, m); o.frustumCulled = false; o.renderOrder = 4; o.visible = false; scene.add(o);
  let head = 0, viva = 0;
  function pon(x, y, z, vx, vy, vz, tam, vida, peso = 0, fuerza = 0.8) {
    const i = head, a = i * 3, b = i * 4; head = (head + 1) % N; viva = Math.max(viva, vida);
    pos[a] = x; pos[a + 1] = y; pos[a + 2] = z; vel[a] = vx; vel[a + 1] = vy; vel[a + 2] = vz;
    dat[b] = 1; dat[b + 1] = tam; dat[b + 2] = Math.random(); dat[b + 3] = fuerza; max[i] = vida; gra[i] = peso;
  }
  function tick(dt) {
    o.visible = viva > 0; if (!o.visible) return;
    viva -= dt; m.uniforms.uK.value = renderer.domElement.height * 0.5 / Math.tan(camera.fov * DEG / 2);
    for (let i = 0; i < N; i++) {
      const a = i * 3, b = i * 4; if (dat[b] <= 0) continue;
      dat[b] -= dt / max[i]; vel[a + 1] -= gra[i] * dt; for (let k = 0; k < 3; k++) pos[a + k] += vel[a + k] * dt;
    }
    g.attributes.position.needsUpdate = g.attributes.aD.needsUpdate = true;
  }
  return { pon, tick, o };
})();
