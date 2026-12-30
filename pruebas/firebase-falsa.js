// UNA FIREBASE DE MENTIRA, solo para pruebas/sala.mjs. La prueba responde con este archivo cuando el juego pide la de verdad,
// así que llega por la red y en el mismo momento que ella.
// Hace lo justo de lo que usa el juego: ref, child, push, set, update, remove, on, once, onDisconnect y orderByChild + startAt.
// Los datos viven en el programa de pruebas; aquí hay una copia que se pone al día con cada cambio.
(() => {
  const L = [], yo = 'c' + Math.random().toString(36).slice(2); let datos = {}, lista = false, unida = false, cola = Promise.resolve(), n = 0;
  const partes = r => r.split('/').filter(Boolean), lee = r => partes(r).reduce((o, k) => o == null || typeof o !== 'object' ? null : o[k] ?? null, datos), copia = v => v == null ? null : JSON.parse(JSON.stringify(v));
  const foto = (key, v) => ({ key, val: () => copia(v), exists: () => v != null });
  // lo que la de verdad no acepta: aquí también se queja
  function vale(v, r) {
    if (v === undefined || typeof v === 'function' || typeof v === 'number' && !Number.isFinite(v)) { const e = new Error('Firebase no admite ' + String(v) + ' en ' + r); setTimeout(() => { throw e; }); throw e; }
    if (v && typeof v === 'object') for (const k in v) { if (/[.#$[\]/]/.test(k) && k !== '.sv') throw new Error('Firebase no admite la clave ' + k + ' en ' + r); vale(v[k], r + '/' + k); }
  }
  const manda = (ops, extra = {}) => (cola = cola.then(() => fetch('/__sala/pon', { method: 'POST', body: JSON.stringify({ yo, ops, ...extra }) }))).then(() => { });
  function cambia(l, primero) {   // qué ha cambiado para quien escucha
    if (l.r === '.info/connected') { if (l.v !== unida) { l.v = unida; l.f(foto('connected', unida)); } return; } if (l.r === '.info/serverTimeOffset') { if (primero) l.f(foto('serverTimeOffset', 0)); return; }
    if (!lista) return; const v = lee(l.r); if (l.e === 'value') { const s = JSON.stringify(v); if (s !== l.s) { l.s = s; l.f(foto(partes(l.r).pop(), v)); } return; }
    const A = l.h || {}, B = {}; for (const k in v || {}) if (!l.q || (v[k] || {})[l.q[0]] >= l.q[1]) B[k] = JSON.stringify(v[k]); l.h = B;
    if (l.e === 'child_added') { for (const k in B) if (!(k in A)) l.f(foto(k, v[k])); } else if (l.e === 'child_changed') { for (const k in B) if (k in A && A[k] !== B[k]) l.f(foto(k, v[k])); } else if (l.e === 'child_removed') for (const k in A) if (!(k in B)) l.f(foto(k, JSON.parse(A[k])));
  }
  const avisa = () => { for (const l of [...L]) try { cambia(l); } catch (e) { setTimeout(() => { throw e; }); } };
  const ref = (r, q) => ({
    key: partes(r).pop(), child: c => ref(r + '/' + c), orderByChild: c => ref(r, [c, -Infinity]), startAt: v => ref(r, [q[0], v]), endAt: v => ref(r, [q[0], -Infinity, v]), limitToFirst: m => ref(r, [...q, m]),
    push: () => ref(r + '/-' + Date.now().toString(36) + (n++).toString(36) + yo),
    transaction: async f => { const v = f(copia(lee(r))); if (v === undefined) return { committed: false }; vale(v, r); await manda([[r, v]]); return { committed: true }; },
    set: async v => { vale(v, r); await manda([[r, v]]); }, remove: () => manda([[r, null]]), update: async u => { vale(u, r); await manda(Object.entries(u).map(([k, v]) => [r + '/' + k, v])); },
    on(e, f) { const l = { r, e, f, q }; L.push(l); setTimeout(() => cambia(l, true)); return f; }, off() { for (let i = L.length; i--;) if (L[i].r === r) L.splice(i, 1); },
    once(e, f) { return new Promise(ok => { const i = setInterval(() => { if (!lista) return; clearInterval(i); const s = foto(partes(r).pop(), lee(r)); if (q && q[3]) s.forEach = g => Object.entries(lee(r) || {}).filter(([, v]) => v[q[0]] <= q[2]).slice(0, q[3]).forEach(([k, v]) => g({ ...foto(k, v), ref: ref(r + '/' + k) }));
      if (f) f(s); ok(s); }, 20); }); },
    onDisconnect: () => ({ remove: () => manda([], { alCortar: r }) }),
  });
  const E = new EventSource('/__sala/oye?yo=' + yo);
  E.onmessage = m => {
    const d = JSON.parse(m.data); if (d.todo) { datos = d.todo; lista = unida = true; avisa(); return; }
    for (const [r, v] of d.ops) { const P = partes(r), u = P.pop(); let o = datos; for (const k of P) o = o[k] && typeof o[k] === 'object' ? o[k] : (o[k] = {}); if (v == null) delete o[u]; else o[u] = v; } avisa();
  };
  E.onerror = () => { unida = false; avisa(); };
  const corta = v => { unida = v; avisa(); };
  const db = { ref: r => ref(r), goOffline: () => corta(false), goOnline: () => setTimeout(() => corta(true), 300) }, database = () => db; database.ServerValue = { TIMESTAMP: { '.sv': 'timestamp' } };
  window.firebase = { deMentira: true, initializeApp() { }, database };
})();
