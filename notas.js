'use strict';
// =====================================================================================
//  LAS NOTAS DE VOZ: mantener pulsado el micro, hablar y soltar. Las oyen todos los de la sala.
// =====================================================================================
// ---- NOTAS DE VOZ (como en el wake): mantener pulsado el micro, hablar y soltar (máx. 8 s). Las oyen todos los de la sala
const voiceEl = document.createElement('audio'); voiceEl.setAttribute('playsinline', ''); document.body.appendChild(voiceEl);
const micBtn = document.createElement('button'); micBtn.id = 'bMic'; ICO.pon(micBtn, 'microphone'); micBtn.setAttribute('aria-label', 'Mantén pulsado para grabar una nota de voz');
$('hud').appendChild(micBtn);
const voiceLog = document.createElement('div'); voiceLog.id = 'voiceLog'; $('hud').appendChild(voiceLog);
function logVoice(text) {
  const d = document.createElement('div'); d.textContent = text; voiceLog.prepend(d);
  while (voiceLog.children.length > 3) voiceLog.lastChild.remove();
  setTimeout(() => d.classList.add('old'), 6000); setTimeout(() => d.remove(), 7000);
}
// El micro: MANTÉN pulsado y habla, o un TOQUE para empezar y otro para enviar (así puedes ir conduciendo). Máximo 12 s
const MIC = { st: null, rec: null, quiere: false, toque: false, t0: 0, fin: 0, cierra: 0, off: 0, cola: [], sona: null, vistas: new Set() };   // off = lo que se desvía el reloj de este móvil del de la sala
const RATE = 16000;
function unlockVoice() { try { voiceEl.muted = true; const pr = voiceEl.play(); if (pr && pr.then) pr.then(() => { voiceEl.pause(); voiceEl.muted = false; }).catch(() => { voiceEl.muted = false; }); } catch (e) {} }
addEventListener('pointerdown', unlockVoice, { once: true, capture: true });
const micLook = k => { micBtn.classList.toggle('rec', k === 'rec'); micBtn.classList.toggle('wait', k === 'wait'); };
async function startRec(e) {
  e.preventDefault(); e.stopPropagation(); try { micBtn.setPointerCapture(e.pointerId); } catch (q) {}   // aunque el dedo se mueva, sigue grabando
  if (MIC.quiere) { MIC.t0 = -1e9; return; }   // segundo toque: al soltar, se envía
  if (!NET.base) { logVoice('Sin conexión a la sala'); return; }
  if (!navigator.mediaDevices || !window.MediaRecorder) { logVoice('Este navegador no deja grabar audio'); return; }
  MIC.quiere = true; MIC.toque = false; MIC.t0 = performance.now(); clearTimeout(MIC.cierra); micLook('wait');
  try {
    const vivo = MIC.st && MIC.st.getAudioTracks().some(t => t.readyState === 'live' && !t.muted);
    if (!vivo) MIC.st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
  } catch (err) { MIC.quiere = false; micLook(''); logVoice(err && err.name === 'NotAllowedError' ? 'Da permiso al micrófono en el navegador' : 'No encuentro el micrófono'); return; }
  if (!MIC.quiere) { micLook(''); micOff(); logVoice('Mantén pulsado el micro y habla'); return; }   // soltaste antes de que estuviera listo
  const mime = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'].find(t => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || '', trozos = []; let rec;
  try { rec = new MediaRecorder(MIC.st, mime ? { mimeType: mime, audioBitsPerSecond: 48000 } : undefined); } catch (err) { rec = new MediaRecorder(MIC.st); }
  MIC.rec = rec; const t1 = performance.now(); rec.ondataavailable = ev => { if (ev.data && ev.data.size) trozos.push(ev.data); };
  rec.onerror = () => { MIC.quiere = false; MIC.rec = null; micLook(''); MIC.st = null; logVoice('El micro ha fallado: prueba otra vez'); };
  rec.onstop = () => { MIC.rec = null; MIC.quiere = false; micLook(''); vozBaja(); micOff(); if (performance.now() - t1 < 450) { logVoice('Muy corto: mantén pulsado el micro y habla'); return; } enviaVoz(new Blob(trozos, { type: rec.mimeType || mime || 'audio/webm' })); };
  rec.start(250); micLook('rec'); vozBaja(); if (navigator.vibrate) try { navigator.vibrate(30); } catch (q) {}
  clearTimeout(MIC.fin); MIC.fin = setTimeout(stopRec, 12000);
}
function soltar() {
  if (!MIC.quiere) return; if (performance.now() - MIC.t0 < 350 && !MIC.toque && MIC.t0 > 0) { MIC.toque = true; logVoice('Grabando: toca otra vez para enviar'); return; }
  if (!MIC.rec) { MIC.quiere = false; return; } setTimeout(stopRec, 180);   // un pelín más, para no comerse la última sílaba
}
function stopRec() { clearTimeout(MIC.fin); if (MIC.rec && MIC.rec.state === 'recording') MIC.rec.stop(); }
function micOff() { clearTimeout(MIC.cierra); MIC.cierra = setTimeout(() => { if (MIC.st && !MIC.quiere) { MIC.st.getTracks().forEach(t => t.stop()); MIC.st = null; } }, 2500); }   // con el micro abierto, muchos móviles bajan el volumen del juego
micBtn.addEventListener('pointerdown', startRec); micBtn.addEventListener('pointerup', soltar); micBtn.addEventListener('pointercancel', soltar); micBtn.addEventListener('contextmenu', e => e.preventDefault());

// se manda en un formato que suena igual en Android, iPhone y ordenador, sin silencios al principio y con el volumen subido
const muOut = v => { const s = v < 0 ? 128 : 0, m = Math.min(32635, Math.abs(v) * 32768 | 0) + 132, e = Math.floor(Math.log2(m)) - 7; return ~(s | e << 4 | m >> e + 3 & 15) & 255; };
const muIn = b => { b = ~b & 255; const m = ((b & 15) << 3) + 132 << (b >> 4 & 7); return (b & 128 ? 132 - m : m - 132) / 32768; };
async function abre(buf) { const C = window.OfflineAudioContext || window.webkitOfflineAudioContext; let c; try { c = new C(1, 1, RATE); } catch (e) { c = new C(1, 1, 44100); } return new Promise((ok, no) => { const p = c.decodeAudioData(buf, ok, no); if (p && p.catch) p.catch(no); }); }
// cuánto hay que subir cada trocito (20 ms): lo flojo sube, un golpe de voz no manda sobre el resto, y el ruido entre palabras se queda abajo
function vozNivel(E, top) {
  const h = E.filter(e => e > top * 0.06).sort((a, b) => a - b), med = h[Math.floor(h.length * 0.6)] || top, ru = med * 0.12, G = []; let e = med;
  for (const v of E) { e += (v - e) * (v > e ? 0.6 : 0.07); G.push(Math.min(24, 0.27 / Math.max(e, med * 0.4)) * (v < ru ? 0.35 : 1)); } return G.map((g, i) => (G[Math.max(0, i - 1)] + g * 2 + G[Math.min(G.length - 1, i + 1)]) / 4);
}
async function masa(blob) {
  const a = await abre(await blob.arrayBuffer()), n = Math.floor(a.duration * RATE), x = new Float32Array(n), k = a.sampleRate / RATE;
  for (let c = 0; c < a.numberOfChannels; c++) { const d = a.getChannelData(c); for (let i = 0; i < n; i++) { const p = i * k, j = Math.floor(p); x[i] += ((d[j] || 0) + ((d[j + 1] || 0) - (d[j] || 0)) * (p - j)) / a.numberOfChannels; } }
  let lp = 0; for (let i = 0; i < n; i++) { lp += (x[i] - lp) * 0.045; x[i] -= lp; }   // fuera el retumbar del viento
  const W = 320, E = []; for (let i = 0; i + W <= n; i += W) { let s = 0; for (let j = i; j < i + W; j++) s += x[j] * x[j]; E.push(Math.sqrt(s / W)); } const top = [...E].sort((a, b) => b - a)[Math.min(12, Math.floor(E.length * 0.1))] || 0; /* sin contar un golpe suelto al micro */ if (top < 0.0015) return null;   // no se ha oído nada
  const hay = E.map(e => e > top * 0.06), i0 = Math.max(0, hay.indexOf(true) - 6) * W, i1 = Math.min(n, (hay.lastIndexOf(true) + 10) * W), G = vozNivel(E, top), o = new Uint8Array(44 + i1 - i0), v = new DataView(o.buffer), tx = (p, s) => { for (let i = 0; i < s.length; i++) o[p + i] = s.charCodeAt(i); }, N = i1 - i0;
  tx(0, 'RIFF'); v.setUint32(4, 36 + N, true); tx(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 7, true); v.setUint16(22, 1, true); v.setUint32(24, RATE, true); v.setUint32(28, RATE, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); tx(36, 'data'); v.setUint32(40, N, true);
  for (let i = 0; i < N; i++) { const p = Math.max(0, (i0 + i) / W - 0.5), j = Math.min(G.length - 1, Math.floor(p)), g = G[j] + (G[Math.min(G.length - 1, j + 1)] - G[j]) * (p - j); o[44 + i] = muOut(Math.tanh(x[i0 + i] * g)); } return new Blob([o], { type: 'audio/wav' });
}
async function enviaVoz(blob) {
  try { blob = await masa(blob); if (!blob) { logVoice('No se te oye: acércate al micro'); return; } } catch (e) { if (blob.size < 1500 || blob.size > 280000) { logVoice('No se ha podido grabar'); return; } }
  const fr = new FileReader(); fr.onload = async () => {
    const ref = NET.base.child('msgs').push(), ida = ref.onDisconnect().remove(); if (ida && ida.catch) ida.catch(() => {});   // si cierras antes, la borra la sala
    const dato = { au: String(fr.result), id: NET.id + (window.__EQ ? __EQ.voz() : ''), nm: myName(), at: firebase.database.ServerValue.TIMESTAMP }; logVoice(NET.connected ? 'Enviando…' : 'Sin cobertura: se enviará al volver');
    for (let i = 0; i < 3; i++) try { await ref.set(dato); logVoice('Enviada'); setTimeout(() => ref.remove().catch(() => {}), 60000); return; } catch (e) { await new Promise(r => setTimeout(r, 700)); }   // se borra al minuto
    logVoice('No se ha podido enviar');
  }; fr.readAsDataURL(blob);
}
// las que se quedaron sin borrar (de cuando solo las borraba quien las mandó): fuera, de dos en dos para no gastar datos
function voceaVieja() {
  NET.base.child('msgs').orderByChild('at').endAt(Date.now() + MIC.off - 300000).limitToFirst(2).once('value', v => v.forEach(q => { q.ref.remove().catch(() => {}); }));
}
// las que llegan: en fila, una detrás de otra, y mientras suenan bajan la música y los ruidos
function onVoice(m, key) {
  if (!m || typeof m.id !== 'string' || m.id.split('~')[0] === NET.id || typeof m.au !== 'string' || !/^data:audio\/[a-z0-9.+;=-]+;base64,/i.test(m.au)) return;
  if (key) { if (MIC.vistas.has(key)) return; MIC.vistas.add(key); }
  if (!(Math.abs(Date.now() + MIC.off - m.at) < 20000) || m.au.length > 420000) return;   // ni viejas, ni con la hora cambiada, ni enormes
  const de = m.id.split('~')[0], P = NET.peers[de]; if (!P || window.__EQ && __EQ.mudo(de)) return;   // solo de quien está en la sala y no has silenciado
  if (MIC.cola.filter(q => q.id.split('~')[0] === de).length > 1) return;
  m.nm = P.st.n || 'Rider';
  if (m.id.includes('~') && !(window.__EQ && __EQ.mia(m.id.split('~')[1]))) return;   // es solo para otro equipo
  MIC.cola.push(m); if (MIC.cola.length > 5) MIC.cola.shift(); suena();
}
function vozBaja() {   // mientras alguien habla, la música y los ruidos se quedan en un hilo; luego vuelven poco a poco
  const d = MIC.sona || MIC.rec ? 0.1 : 1; if (MIC.meta === d) return; MIC.meta = d; clearInterval(MIC.baja);
  MIC.baja = setInterval(() => { const v = MIC.duck ?? 1; MIC.duck = d < v ? Math.max(d, v - 0.2) : Math.min(d, v + 0.06); try { MUS.level(); } catch (e) {} if (MIC.duck === d) clearInterval(MIC.baja); }, 30);
}
// la voz: sin retumbe, con más brillo para que se entiendan las palabras, bien apretada y fuerte sin que rompa
function vozSalida(C) {
  const f = (t, hz, db, q) => { const b = C.createBiquadFilter(); b.type = t; b.frequency.value = hz; b.gain.value = db; b.Q.value = q; return b; }, k = C.createDynamicsCompressor(), g = C.createGain(), w = C.createWaveShaper(), c = new Float32Array(1025);
  k.threshold.value = -26; k.knee.value = 8; k.ratio.value = 6; k.attack.value = 0.004; k.release.value = 0.14; g.gain.value = VOZ_G;
  for (let i = 0; i < 1025; i++) { const x = i / 512 - 1, a = Math.abs(x) * 3; c[i] = Math.sign(x) * (a < 0.6 ? a : 0.6 + 0.38 * Math.tanh((a - 0.6) / 0.38)); } w.curve = c; const m = C.createGain(); m.gain.value = 1 / 3;
  const L = [f('highpass', 170, 0, 0.7), f('peaking', 350, -3, 0.9), f('peaking', 2600, 7, 0.8), f('highshelf', 4500, 4, 0.7), k, g, m, w]; L.reduce((a, b) => (a.connect(b), b)); w.connect(C.destination); return L[0];
}
const VOZ_G = 3.6;
async function suena() {
  if (MIC.sona || !MIC.cola.length) return; const m = MIC.sona = MIC.cola.shift(); if (MIC.st && !MIC.quiere) { MIC.st.getTracks().forEach(t => t.stop()); MIC.st = null; } vozBaja(); logVoice('Habla ' + (m.nm || 'Rider'));
  try {
    const C = SFX.ctx; if (C && C.state !== 'running') await Promise.race([C.resume(), new Promise(r => setTimeout(r, 600))]);
    if (!C || C.state !== 'running') throw 0; const s = atob(m.au.slice(m.au.indexOf(',') + 1)), b = Uint8Array.from(s, c => c.charCodeAt(0)); let buf;
    if (b[0] === 82 && b[20] === 7) { buf = C.createBuffer(1, b.length - 44, new DataView(b.buffer).getUint32(24, true)); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = muIn(b[44 + i]); } else buf = await abre(b.buffer);
    if (!MIC.sal) MIC.sal = vozSalida(C);
    await new Promise(ok => { const o = C.createBufferSource(); o.buffer = buf; o.connect(MIC.sal); o.onended = ok; o.start(0, 0, 14); setTimeout(ok, Math.min(14, buf.duration) * 1000 + 800); });
  } catch (e) {
    await new Promise(ok => { voiceEl.onended = voiceEl.onerror = ok; setTimeout(ok, 14000); try { voiceEl.src = m.au; voiceEl.volume = 1; const p = voiceEl.play(); if (p && p.catch) p.catch(ok); } catch (q) { ok(); } });
  }
  MIC.sona = null; vozBaja(); suena();
}
