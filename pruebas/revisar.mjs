// REVISOR: lee el código sin abrir el juego y avisa de lo que se rompería al publicar. Tarda unos segundos y no instala nada (Node 20 o más).
//   node pruebas/revisar.mjs               revisa y pone al día docs/MAPA.md
//   node pruebas/revisar.mjs --solo-mirar  revisa sin escribir nada
// FALLO = no publicar así (termina con error). AVISO = se puede publicar, pero el código va a peor respecto a lo último guardado en Git.
import { spawnSync, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// el lector de JavaScript (acorn) es el que ya trae Node: para llegar a él hay que arrancar con esta opción
if (!process.execArgv.includes('--expose-internals')) {
  const r = spawnSync(process.execPath, ['--expose-internals', '--no-warnings', fileURLToPath(import.meta.url), ...process.argv.slice(2)], { stdio: 'inherit' });
  process.exit(r.status ?? 1);
}
const acorn = createRequire(import.meta.url)('internal/deps/acorn/acorn/dist/acorn');

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const MIRAR = process.argv.includes('--solo-mirar') || !!process.env.CI;
const DATOS = new Set(['mapa.js', 'siles.js', 'urbe.js', 'rutas.js', 'casas-datos.js']);   // generados: solo se mira qué nombre declaran
const LIBRERIA = 'vendor.js';
// nombres del navegador que se usan en el juego. Si usas uno nuevo del navegador, añádelo aquí
const NAVEGADOR = new Set([...Object.getOwnPropertyNames(globalThis), ...`window document location history screen innerWidth innerHeight devicePixelRatio
  addEventListener removeEventListener requestAnimationFrame cancelAnimationFrame matchMedia getComputedStyle localStorage sessionStorage navigator
  Image Audio AudioContext webkitAudioContext MediaRecorder FileReader HTMLElement Element Node Event KeyboardEvent PointerEvent TouchEvent
  MutationObserver DOMMatrix OffscreenCanvas ImageData createImageBitmap Path2D XMLHttpRequest Notification alert confirm prompt open undefined
  THREE POSTFX firebase`.split(/\s+/)]);
// ya estaba y está en una parte que nunca se ejecuta (NET.pendingFall siempre es null)
const CONOCIDOS = new Set(['wake.js pushFall']);

const git = (...a) => execFileSync('git', a, { cwd: RAIZ, encoding: 'utf8', maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'ignore'] });
const lista = html => (html.match(/for \(const \w+ of \[([^\]]+)\]/)?.[1].match(/'([^']+)'/g) || []).map(s => s.slice(1, -1));

// ---- leer un archivo: qué declara, qué usa de fuera y qué cambia de otros
function nombres(p, o) {   // los nombres que crea una declaración, también { a, b: c } y [a, b]
  if (!p) return;
  if (p.type === 'Identifier') o.add(p.name);
  else if (p.type === 'ObjectPattern') for (const q of p.properties) nombres(q.type === 'RestElement' ? q.argument : q.value, o);
  else if (p.type === 'ArrayPattern') for (const q of p.elements) nombres(q, o);
  else if (p.type === 'AssignmentPattern') nombres(p.left, o);
  else if (p.type === 'RestElement') nombres(p.argument, o);
}
function hijos(n) {
  const r = [];
  for (const k in n) {
    if (k === 'type' || k === 'loc' || k === 'start' || k === 'end') continue;
    const v = n[k];
    if (Array.isArray(v)) { for (const x of v) if (x && x.type) r.push([k, x]); } else if (v && v.type) r.push([k, v]);
  }
  return r;
}
const esFuncion = n => /Function/.test(n.type);
function losVar(n, o) {   // los `var` valen en toda la función, estén donde estén
  for (const [, c] of hijos(n)) {
    if (esFuncion(c)) continue;
    if (c.type === 'VariableDeclaration' && c.kind === 'var') for (const d of c.declarations) nombres(d.id, o);
    losVar(c, o);
  }
}
function declara(cuerpo, o) {
  for (const s of cuerpo) {
    if (s.type === 'VariableDeclaration' && s.kind !== 'var') for (const d of s.declarations) nombres(d.id, o);
    if ((s.type === 'FunctionDeclaration' || s.type === 'ClassDeclaration') && s.id) o.add(s.id.name);
  }
}
function lee(archivo, texto) {
  const F = { archivo, texto, crea: new Set(), ventana: new Set(), usa: [], cambia: [] };
  if (DATOS.has(archivo)) { for (const m of texto.matchAll(/^(?:const|let|var) ([\w$]+)/gm)) F.crea.add(m[1]); return F; }
  const arbol = acorn.parse(texto, { ecmaVersion: 'latest', sourceType: 'script', locations: true });
  declara(arbol.body, F.crea); losVar(arbol, F.crea);
  const raizDe = m => { while (m.type === 'MemberExpression') m = m.object; return m; };
  // `hondo` cuenta las funciones que hay por encima: 0 es lo que se ejecuta nada más cargar el archivo
  function anda(n, ambitos, hondo, padre, clave, alMomento) {
    if (n.type === 'Identifier') {
      if (clave === 'property' && padre.type === 'MemberExpression' && !padre.computed) return;
      if (clave === 'key' && !padre.computed && !padre.shorthand) return;
      if (clave === 'label') return;
      if (!ambitos.some(a => a.has(n.name))) F.usa.push({ n: n.name, linea: n.loc.start.line, hondo, seguro: padre.type === 'UnaryExpression' && padre.operator === 'typeof' });
      return;
    }
    let a = ambitos, h = hondo; const propio = new Set();
    if (esFuncion(n)) {
      for (const p of n.params) nombres(p, propio);
      if (n.type !== 'ArrowFunctionExpression') propio.add('arguments');
      if (n.type === 'FunctionExpression' && n.id) propio.add(n.id.name);
      losVar(n.body, propio); if (!alMomento) h++;
    } else if (n.type === 'BlockStatement') declara(n.body, propio);
    else if (/^For/.test(n.type)) { const v = n.init || n.left; if (v && v.type === 'VariableDeclaration') for (const d of v.declarations) nombres(d.id, propio); }
    else if (n.type === 'SwitchStatement') for (const c of n.cases) declara(c.consequent, propio);
    else if (n.type === 'CatchClause') nombres(n.param, propio);
    else if (n.type === 'ClassExpression' && n.id) propio.add(n.id.name);
    if (propio.size) a = [...ambitos, propio];
    const destino = n.type === 'AssignmentExpression' ? n.left : n.type === 'UpdateExpression' ? n.argument : /^For(In|Of)/.test(n.type) && n.left.type !== 'VariableDeclaration' ? n.left : null;
    if (destino) {
      const r = raizDe(destino);
      if (r.type === 'Identifier' && !a.some(x => x.has(r.name))) F.cambia.push({ n: r.name, linea: destino.loc.start.line, entero: destino.type === 'Identifier' });
      if (destino.type === 'MemberExpression' && !destino.computed && /^(window|globalThis)$/.test(destino.object.name)) F.ventana.add(destino.property.name);
    }
    for (const [k, c] of hijos(n)) anda(c, a, h, n, k, n.type === 'CallExpression' && k === 'callee' && esFuncion(c));
  }
  for (const s of arbol.body) anda(s, [], 0, arbol, 'body', false);
  return F;
}

// ---- cuentas que no deberían subir
function cuentas(L) {
  const codigo = L.filter(f => !DATOS.has(f.archivo)), veces = re => codigo.reduce((s, f) => s + (f.texto.match(re) || []).length, 0);
  const dueno = new Map(); for (const f of L) for (const n of f.crea) dueno.set(n, f.archivo);
  return {
    'nombres globales': dueno.size,
    'cosas de otro archivo sustituidas (CAR = …)': codigo.reduce((s, f) => s + f.cambia.filter(c => c.entero && dueno.has(c.n) && dueno.get(c.n) !== f.archivo).length, 0),
    'comparaciones sueltas con WK.ph': veces(/WK\.ph\s*[!=]==/g),
    'apariciones de window.__': veces(/window\.__\w+/g),
    'líneas de más de 300 caracteres': codigo.reduce((s, f) => s + f.texto.split('\n').filter(l => l.length > 300).length, 0),
  };
}

const fallos = [], avisos = [], t0 = Date.now(), falla = (d, q) => fallos.push(`${d}  ${q}`);
const html = readFileSync(join(RAIZ, 'index.html'), 'utf8'), ORDEN = lista(html);
if (ORDEN.length < 10) { console.error('FALLO  index.html: no encuentro la lista de archivos que se cargan'); process.exit(1); }

// ---- 1. la lista de carga y los archivos
const enDisco = [...readdirSync(RAIZ), ...readdirSync(join(RAIZ, 'mejoras')).map(f => 'mejoras/' + f)].filter(f => f.endsWith('.js') && f !== LIBRERIA);
for (const f of ORDEN) if (!enDisco.includes(f)) falla('index.html', `carga ${f}, que no existe (cuidado con las mayúsculas)`);
for (const f of enDisco) if (!ORDEN.includes(f)) avisos.push(`${f}  no está en la lista de index.html: no se carga`);
for (const f of new Set(ORDEN.filter((f, i) => ORDEN.indexOf(f) !== i))) falla('index.html', `carga ${f} dos veces`);
if (enDisco.includes('arranque.js') && ORDEN.at(-1) !== 'arranque.js') falla('index.html', 'arranque.js tiene que ser el ÚLTIMO de la lista: el juego no puede empezar hasta que esté todo cargado');

// ---- 2. leerlos todos
const A = [];
for (const f of ORDEN.filter(f => enDisco.includes(f))) {
  try { A.push(lee(f, readFileSync(join(RAIZ, f), 'utf8'))); } catch (e) { falla(`${f}:${e.loc?.line ?? '?'}`, 'no se puede leer: ' + e.message); }
}
const puesto = new Map(A.map((f, i) => [f.archivo, i])), dueno = new Map(), enVentana = new Set(A.flatMap(f => [...f.ventana]));
for (const f of A) for (const n of f.crea) {
  if (dueno.has(n)) falla(f.archivo, `declara «${n}», que ya existe en ${dueno.get(n)}: el navegador no cargaría el archivo`); else dueno.set(n, f.archivo);
}

// ---- 3. nombres que no existen, o que se usan antes de tiempo. Si falta algún archivo saldrían a cientos: primero hay que arreglar eso
if (!fallos.length) for (const f of A) {
  const visto = new Set();
  for (const u of f.usa) {
    if (visto.has(u.n)) continue;
    const d = dueno.get(u.n);
    if (!d) {
      if (u.seguro || enVentana.has(u.n) || NAVEGADOR.has(u.n) || CONOCIDOS.has(f.archivo + ' ' + u.n)) continue;
      visto.add(u.n); falla(`${f.archivo}:${u.linea}`, `usa «${u.n}», que no existe en ningún sitio`);
    } else if (u.hondo === 0 && puesto.get(d) > puesto.get(f.archivo)) {
      visto.add(u.n); falla(`${f.archivo}:${u.linea}`, `usa «${u.n}» al cargarse, pero ${d} se carga después`);
    }
  }
}

// ---- 4. modelos, fotos y sonidos: GitHub distingue mayúsculas de minúsculas y Windows no
const hay = new Set(readdirSync(RAIZ));
for (const f of A) if (!DATOS.has(f.archivo)) for (const m of new Set(f.texto.match(/(?<=['"`])[\w-]+\.(?:glb|jpg|png|mp3)(?=['"`?])/g) || [])) if (!hay.has(m)) falla(f.archivo, `pide el archivo ${m}, que no existe`);

// ---- 5. la versión, igual en los dos sitios: si no, los móviles se recargan solos sin necesidad
const v1 = html.match(/name="kite-ver" content="(\d+)"/)?.[1], v2 = A.map(f => f.texto.match(/KITE_VER = '(\d+)'/)?.[1]).find(Boolean);
if (!v1 || v1 !== v2) falla('index.html', `la versión no coincide: ${v1} en index.html y ${v2} en escenario.js`);

// ---- 6. ¿va a peor? Se compara con lo último guardado en Git
const ahora = cuentas(A);
try {
  const nada = !git('status', '--porcelain', '--', '*.js', 'index.html').trim(), ref = nada ? 'HEAD~1' : 'HEAD';
  const igual = new Set(ORDEN); for (const f of git('diff', '--name-only', ref).split('\n')) igual.delete(f.trim());
  const antes = cuentas(lista(git('show', ref + ':index.html')).map(f => igual.has(f) ? A.find(x => x.archivo === f) : lee(f, git('show', `${ref}:${f}`))));
  for (const k in ahora) if (ahora[k] > antes[k]) avisos.push(`${k}: ${antes[k]} antes, ${ahora[k]} ahora`);
} catch { /* sin Git o sin historial no hay con qué comparar */ }

// ---- 7. el mapa del código
function mapa() {
  const usos = new Map(A.map(f => [f.archivo, new Map()]));   // archivo -> (de quién -> qué nombres)
  for (const f of A) for (const u of f.usa) {
    const d = dueno.get(u.n); if (!d || d === f.archivo) continue;
    const m = usos.get(f.archivo); if (!m.has(d)) m.set(d, new Set()); m.get(d).add(u.n);
  }
  const cabecera = f => {   // el primer comentario del archivo, sin las rayas
    const l = []; for (const x of f.texto.split(/\r?\n/).slice(0, 14)) { if (/^\/\/ *=+$/.test(x) || /^'use strict'/.test(x)) { if (l.length) break; continue; } if (!x.startsWith('//')) break; l.push(x.replace(/^\/\/\s*/, '')); }
    const t = l.join(' ').replace(/\s+/g, ' ').replace(/\|/g, '/'); return t.length > 260 ? t.slice(0, t.lastIndexOf(' ', 260)) + '…' : t;
  };
  let s = `# Mapa del código\n\n> Lo escribe \`node pruebas/revisar.mjs\`. No lo edites a mano.\n\nLos archivos van en el orden en que se cargan. «Lo usan» dice a quién puedes romper si cambias algo.\n`;
  for (const f of A) {
    const quien = A.filter(g => usos.get(g.archivo).has(f.archivo)), veces = new Map();
    for (const g of quien) for (const n of usos.get(g.archivo).get(f.archivo)) veces.set(n, (veces.get(n) || 0) + 1);
    const ofrece = [...veces].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)), de = [...usos.get(f.archivo).keys()];
    s += `\n## ${f.archivo}${DATOS.has(f.archivo) ? ' (datos generados: no leer ni editar)' : ''}\n\n`;
    const c = cabecera(f); if (c && !DATOS.has(f.archivo)) s += c + '\n\n';
    s += `- Ofrece: ${ofrece.length ? ofrece.slice(0, 25).map(([n, k]) => `\`${n}\` (${k})`).join(', ') + (ofrece.length > 25 ? ` y ${ofrece.length - 25} más` : '') : 'nada'}\n`;
    s += `- Lo usan: ${quien.map(g => g.archivo).join(', ') || 'nadie'}\n- Depende de: ${de.join(', ') || 'nada'}\n`;
  }
  return s;
}
if (!fallos.length) {
  const m = mapa(), p = join(RAIZ, 'docs', 'MAPA.md'), viejo = existsSync(p) ? readFileSync(p, 'utf8').replace(/\r/g, '') : '';
  if (m !== viejo) { if (MIRAR) avisos.push('docs/MAPA.md  está viejo: ejecuta node pruebas/revisar.mjs'); else { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, m); console.log('He puesto al día docs/MAPA.md'); } }
}

for (const x of avisos) console.log('AVISO  ' + x);
for (const x of fallos.slice(0, 40)) console.log('FALLO  ' + x);
if (fallos.length > 40) console.log(`… y ${fallos.length - 40} fallos más`);
console.log(`\n${fallos.length ? 'HAY FALLOS: no lo publiques así' : 'TODO BIEN'} · versión ${v1} · ${A.length} archivos · ${((Date.now() - t0) / 1000).toFixed(1)} s`);
process.exit(fallos.length ? 1 : 0);
