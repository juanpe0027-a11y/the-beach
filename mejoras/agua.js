'use strict';
// EL AGUA Y EL CIELO. Pieza de los gráficos nuevos: se carga detrás de graficos.js.
// El cielo: las nubes se dibujan UNA vez en una textura (con volumen y su cara al sol) y luego solo se consultan; el original las calcula
// en cada píxel de cada imagen. El agua: solo cambia cómo se ve; la altura de las olas es la del juego, porque de ella dependen tablas y barcos.
(() => {
  const uMq = { value: 0 }, uSol = { value: SUN_DIR }, uLuz = { value: new T.Color() }, uGiro = { value: 0 };

  // ---- 1. LAS NUBES, a una textura: r = luz, g = cuánto tapa la nube, b = velo alto. La altura va en raíz, para dar más detalle al horizonte
  const AN = IS_MOBILE ? 2048 : 4096, AL = IS_MOBILE ? 512 : 1024, nub = new T.WebGLRenderTarget(AN, AL, { depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping });
  const mNub = new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { uSol }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: `precision highp float; varying vec2 u; uniform vec3 uSol;
    float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    float fbm(vec2 p, int n){ float a = 0.5, s = 0.0; for (int i = 0; i < 8; i++) { if (i >= n) break; s += a * vn(p); p = mat2(0.8, 0.6, -0.6, 0.8) * p * 2.03 + 17.3; a *= 0.5; } return s; }
    float den(vec2 p, int n){ vec2 w = vec2(fbm(p * 0.7 + 3.1, 3), fbm(p * 0.7 + 9.7, 3)) - 0.45; float grupo = fbm(p * 0.33 + 40.0, 3); return fbm(p * 1.25 + w * 0.9, n) + (grupo - 0.47) * 0.75; }
    void main(){
      float a = (u.x - 0.5) * 6.2831853, y = u.y * u.y; vec3 d = vec3(cos(a) * sqrt(1.0 - y * y), y, sin(a) * sqrt(1.0 - y * y)); vec2 p = d.xz / (y + 0.13) * 1.05 + 60.0, s = normalize(uSol.xz) * 0.09;
      float c = den(p, 8), g = smoothstep(0.495, 0.70, c + (fbm(p * 7.0, 5) - 0.48) * 0.16), luz = 0.0;
      for (int i = 1; i <= 4; i++) luz += max(0.0, den(p + s * float(i), 5) - 0.47) * 1.5;   // lo que hay de nube hacia el sol le hace sombra
      luz = exp(-luz * 1.5) * mix(1.0, 0.72, smoothstep(0.6, 0.85, c));
      vec2 q = mat2(0.9, 0.43, -0.43, 0.9) * d.xz / (y + 0.3) * vec2(0.8, 3.4); float v = smoothstep(0.46, 0.86, fbm(q + fbm(q * 0.5, 3) * 1.4 + 5.0, 7)) * smoothstep(0.35, 0.65, fbm(d.xz / (y + 0.3) * 0.8 + 21.0, 3));
      gl_FragColor = vec4(luz, g * smoothstep(0.012, 0.09, y), v * smoothstep(0.02, 0.2, y), 1.0); }` });
  const eN = new T.Scene(), oc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), qN = new T.Mesh(new T.PlaneGeometry(2, 2), mNub); qN.frustumCulled = false; eN.add(qN);
  renderer.setRenderTarget(nub); renderer.compile(eN, oc); renderer.setRenderTarget(null);   // se va preparando mientras cargan los demás archivos
  const nubes = () => { const rt = renderer.getRenderTarget(); renderer.setRenderTarget(nub); renderer.render(eN, oc); renderer.setRenderTarget(rt); };

  // ---- 2. EL CIELO que las usa
  const CIELO = `precision highp float; uniform vec3 uSun; uniform float uTime, uTarde; uniform sampler2D tNub;
    vec3 skyColor(vec3 d){
      float y = max(d.y, 0.0), sd = max(dot(d, uSun), 0.0);
      vec3 zen = mix(vec3(0.028, 0.125, 0.40), vec3(0.055, 0.13, 0.33), uTarde), medio = mix(vec3(0.16, 0.38, 0.72), vec3(0.30, 0.36, 0.50), uTarde), hor = mix(vec3(0.60, 0.73, 0.83), vec3(0.95, 0.64, 0.38), uTarde);
      vec3 col = mix(mix(hor, medio, smoothstep(0.0, 0.26, y)), zen, smoothstep(0.12, 0.85, y));
      col = mix(col, mix(vec3(0.78, 0.83, 0.86), vec3(1.0, 0.72, 0.44), uTarde), exp(-y * 16.0) * 0.55);   // la calima del horizonte
      vec3 sol = mix(vec3(1.0, 0.90, 0.72), vec3(1.0, 0.62, 0.30), uTarde);
      col += sol * (pow(sd, 5.0) * mix(0.10, 0.34, uTarde) + pow(sd, 42.0) * 0.30 + pow(sd, 420.0) * 0.9);
      if (d.y < 0.0) return mix(col, vec3(0.10, 0.20, 0.27), clamp(-d.y * 3.0, 0.0, 1.0));
      float disco = smoothstep(0.99955, 0.99975, sd) * 40.0;
      float u = atan(d.z, d.x) / 6.2831853 + 0.5 + uTime * 0.00012; vec4 n = textureLod(tNub, vec2(u, sqrt(y)), 0.0);   // sin mezclas: no sale costura detrás
      col = mix(col, mix(vec3(0.92, 0.95, 1.0), vec3(1.0, 0.80, 0.66), uTarde) * 0.95 + sol * pow(sd, 8.0) * 0.5, n.b * 0.42);
      vec3 som = mix(vec3(0.47, 0.55, 0.66), vec3(0.42, 0.37, 0.45), uTarde), cla = mix(vec3(1.06, 1.04, 1.0), vec3(1.15, 0.86, 0.62), uTarde);
      vec3 nb = mix(som, cla, smoothstep(0.12, 0.92, n.r)) + sol * pow(sd, 10.0) * (1.0 - n.g) * 1.6;   // el borde, encendido a contraluz
      nb = mix(hor * 1.02, nb, smoothstep(0.0, 0.22, y));
      return mix(col + disco * (1.0 - n.g), nb, n.g * 0.94); }
    float grano(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))) - 0.5; }`;
  Object.assign(skyMat.uniforms, { tNub: { value: nub.texture }, uTarde: { value: 0 } });
  const FS = CIELO + `varying vec3 vD; void main(){ gl_FragColor = vec4(skyColor(normalize(vD)), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.rgb += grano(gl_FragCoord.xy) / 255.0; }`;
  const env = {}; function entorno(t) {   // lo que reflejan el agua, los cristales y las chapas
    if (env[t]) return env[t]; const m = new T.ShaderMaterial({ uniforms: skyMat.uniforms, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }', fragmentShader: CIELO + 'varying vec3 vD; void main(){ gl_FragColor = vec4(min(skyColor(normalize(vD)), vec3(12.0)), 1.0); }', side: T.BackSide }), s = new T.Scene(), g = new T.SphereGeometry(100, 32, 16), pm = new T.PMREMGenerator(renderer);
    s.add(new T.Mesh(g, m)); env[t] = pm.fromScene(s, 0, 0.1, 500).texture; g.dispose(); m.dispose(); return env[t];
  }

  // ---- 3. EL AGUA: encima del dibujo de siempre (se conservan la estela, la ola y su espuma)
  const cambia = (s, a, b) => { if (!s.includes(a)) throw new Error('maqueta del agua: el juego ha cambiado y no encuentro «' + a.slice(0, 50) + '»'); return s.replace(a, () => b); };
  for (const m of [waterMat, waterFarMat]) {
    const antes = m.onBeforeCompile; m.defines = { ...(m.defines || {}), ...(IS_MOBILE ? { MQ_MOVIL: '' } : {}) };
    m.onBeforeCompile = sh => {
      antes(sh); Object.assign(sh.uniforms, { uMq, uSol, uLuz }); let f = sh.fragmentShader;
      f = cambia(f, 'varying vec3 vW;', 'varying vec3 vW; uniform float uMq; uniform vec3 uSol, uLuz; float mqR, mqF, mqD; vec3 mqC;');
      f = cambia(f, 'diffuseColor.rgb = mix(base, vec3(0.93, 0.96, 0.97), fo);', `
        mqR = 0.5; mqF = 0.0; mqD = dep;
        if (uMq > 0.5) {
          mqR = smoothstep(0.3, 0.7, texture2D(tNoise, vW.xz * 0.0031 + uTime * vec2(0.0016, 0.0009)).r);   // rachas: manchas de agua más rizada y más oscura
          vec3 q = mix(vec3(0.085, 0.33, 0.29), vec3(0.014, 0.150, 0.180), smoothstep(0.3, 2.0, dep + (n1 - 0.5) * 0.5));
          q = mix(q, mix(vec3(0.006, 0.066, 0.108), vec3(0.004, 0.040, 0.078), mqR), smoothstep(1.7, 6.2, dep + (n3 - 0.5) * 2.2));
          q = mix(q, mix(vec3(0.010, 0.15, 0.14), vec3(0.040, 0.34, 0.27), clamp(vSw * 0.45, 0.0, 1.0)), clamp(vSw * 0.8, 0.0, 0.88));
          base = mix(q, base, clamp(vWk * 1.3, 0.0, 1.0));
          #ifndef WATER_FAR
          if (dep < 2.6) {   // la red de luz que hace el sol en el fondo
            float c1 = texture2D(tNoise, vW.xz * 0.31 + uTime * vec2(0.021, 0.013)).r, c2 = texture2D(tNoise, vW.zx * 0.37 - uTime * vec2(0.017, 0.023)).r;
            float red = pow(1.0 - clamp(abs(c1 + c2 - 1.0) * 3.2, 0.0, 1.0), 3.0); base += vec3(0.20, 0.30, 0.24) * red * smoothstep(0.05, 0.5, dep) * smoothstep(2.6, 0.7, dep) * (1.0 - fo);
          }
          #endif
          // la espuma deja de ser una mancha lisa: encaje de hilos y burbujas
          vec2 e1 = texture2D(tFoam, vW.xz * 0.21 + (n2 - 0.5) * 0.12 + uTime * 0.004).rg; float en = e1.r * 0.75 + e1.g * 0.45;
          #ifndef MQ_MOVIL
          en = en * 0.6 + texture2D(tFoam, vW.zx * 0.67 - uTime * 0.006).r * 0.45;
          #endif
          fo = mix(fo * smoothstep(0.12, 0.62, en + fo * 0.55), fo, max(smoothstep(0.75, 1.0, fo) * 0.6, clamp(vWk, 0.0, 1.0)));
        }
        mqF = fo; diffuseColor.rgb = mix(base, vec3(0.93, 0.96, 0.97), fo);`);
      f = cambia(f, 'fo * 0.95);', 'fo * 0.95);\n      if (uMq > 0.5) diffuseColor.a = max(1.0 - 0.94 * exp(-max(dep, 0.0) * 1.75), fo * 0.95);');
      f = cambia(f, 'normal = normalize(normal + (viewMatrix * vec4(pert, 0.0)).xyz);', `
        mqC = c;
        if (uMq > 0.5) {
          vec3 g = texture2D(tNrm, vW.xz * 0.0137 - uTime * vec2(0.0030, 0.0042)).xyz * 2.0 - 1.0; float lej = smoothstep(60.0, 900.0, dist);
          pert = vec3(a.x * 0.50 + b.x * 0.42 + c.x * 0.26 + g.x * 0.6, 0.0, a.y * 0.50 + b.y * 0.42 + c.y * 0.26 + g.y * 0.6) * mix(0.62, 0.30, lej) * (0.65 + 0.6 * mqR) * (1.0 - 0.45 * clamp(vSw, 0.0, 1.0)) * (0.4 + 0.6 * abrigo(vW.xz));
        }
        normal = normalize(normal + (viewMatrix * vec4(pert, 0.0)).xyz);`);
      f = cambia(f, '#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n      if (uMq > 0.5) roughnessFactor = max(mix(0.09, 0.30, smoothstep(25.0, 700.0, length(vW - cameraPosition))), mqF * 0.85);');
      f = cambia(f, '#include <lights_fragment_end>', `#include <lights_fragment_end>
        if (uMq > 0.5) {
          vec3 vi = normalize(vW - cameraPosition), sv = normalize((viewMatrix * vec4(uSol, 0.0)).xyz); float di = length(vW - cameraPosition), contra = pow(max(dot(normalize(vi.xz), normalize(uSol.xz)), 0.0), 3.0);
          reflectedLight.directDiffuse += uLuz * vec3(0.004, 0.042, 0.036) * smoothstep(0.12, 0.9, vW.y) * (0.2 + contra) * (1.0 - mqF);   // la cresta, que deja pasar la luz
          vec3 nc = normalize(normal + (viewMatrix * vec4(mqC.x, 0.0, mqC.y, 0.0)).xyz * 0.30); float ch = pow(max(dot(reflect(-normalize(vViewPosition), nc), sv), 0.0), 520.0);
          reflectedLight.directSpecular += uLuz * ch * 2.2 * smoothstep(420.0, 30.0, di) * (1.0 - mqF);   // chispas de sol
        }`);
      sh.fragmentShader = f;
    }; m.customProgramCacheKey = () => 'agua' + (m === waterFarMat); m.needsUpdate = true;
  }

  MAQ.alRehacer(() => { for (const t in env) delete env[t]; });   // las nubes se repiten solas en cada pon()
  MAQ.al(n => {
    const si = n > 0, t = n > 1 ? 1 : 0; uMq.value = si ? 1 : 0; if (!si) return; skyMat.uniforms.uTarde.value = t; uLuz.value.copy(sun.color).multiplyScalar(sun.intensity);
    const a = performance.now(); nubes(); skyMat.fragmentShader = FS; skyMat.needsUpdate = true; scene.environment = entorno(t); if (!t) { HORIZON.setRGB(0.60, 0.73, 0.81); scene.fog.color.copy(HORIZON); } MAQ.info.cielo_ms = Math.round(performance.now() - a);
  });
})();
