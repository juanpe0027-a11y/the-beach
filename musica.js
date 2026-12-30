'use strict';
// =====================================================================================
//  LA MÚSICA DE FONDO: canciones de Kevin MacLeod (incompetech.com), licencia CC BY 4.0: hay que nombrarle siempre (trabajo/musica/macleod.py)
//  Cada cosa que coges tiene su estilo: al cambiar, la que suena se apaga y entra la otra, por donde se quedó.
//  en Pausa se quita y se pone; en el menú, siguiente canción y volumen
// =====================================================================================
const SONGS = { shimmy: 'Surf Shimmy', tremelo: 'Bummin on Tremelo', funin: 'Funin and Sunin', upbeat: 'Upbeat Forever', blueska: 'Blue Ska', beachfront: 'Beachfront Celebration', island: 'Island Meet and Greet', arroz: 'Arroz Con Pollo', exhilarate: 'Exhilarate', malt: 'Malt Shop Bop', twisted: 'Twisted', funkorama: 'Funkorama', disco: 'Disco con Tutti', cloud: 'Cloud Dancer', eighties: 'Eighties Action', pursuit: 'Hot Pursuit',
  happybee: 'Happy Bee', inspector: 'Surf Inspector', verano: 'Verano Sensual', merengue: 'Notanico Merengue', street: 'Street Party', raving: 'Raving Energy', vixen: 'Jet Fueled Vixen', hotrock: 'Hotrock' };
const MOODS = {   // de aquí se sortea, sin repetir las últimas que han sonado
  pie: ['island', 'arroz', 'beachfront', 'funin', 'blueska', 'malt', 'tremelo', 'disco', 'verano', 'merengue', 'street', 'happybee'], kite: ['upbeat', 'raving', 'happybee', 'hotrock', 'exhilarate', 'cloud', 'eighties', 'beachfront', 'funkorama', 'shimmy'], wing: ['beachfront', 'verano', 'happybee', 'street', 'disco', 'upbeat', 'cloud', 'island', 'exhilarate', 'blueska'],
  sup: ['funin', 'verano', 'happybee', 'blueska', 'island', 'arroz', 'tremelo', 'beachfront'], surf: ['shimmy', 'happybee', 'inspector', 'hotrock', 'tremelo', 'twisted', 'malt', 'blueska', 'upbeat'], coche: ['twisted', 'hotrock', 'street', 'merengue', 'vixen', 'malt', 'funkorama', 'shimmy', 'disco', 'upbeat', 'arroz'],
  moto: ['cloud', 'raving', 'vixen', 'hotrock', 'eighties', 'exhilarate', 'upbeat', 'funkorama', 'shimmy'], poli: ['pursuit', 'vixen', 'raving', 'inspector', 'eighties', 'exhilarate', 'funkorama', 'cloud'],
  fiesta: ['merengue', 'verano', 'street', 'arroz', 'disco'],   // las cucañas
};
const MUS_NUEVAS = new Set(['happybee', 'inspector', 'verano', 'merengue', 'street', 'raving', 'vixen', 'hotrock']), MUS_VIEJAS = 480;   // las ocho últimas en llegar no salen hasta haber oído 8 minutos de las de siempre; luego, una sí y una no
const MUS_CADA = 75;   // segundos que suena cada una antes de pasar a otra
const MUS_CAR = new Set(['geton', 'push', 'flip', 'sit', 'steal', 'mount']);
const musCoche = () => CAR.K.ski ? 'moto' : UNITS.some(u => u.cars.includes(CAR)) ? 'poli' : 'coche';
function mood() {
  if (!GAME.running && !GAME.paused) return 'pie'; if (CTL.caza()) return 'poli';
  if (R.state === 'walk') {
    const F = ficha(); if (F) return actTexto(F.musica);
    if (PL.on && PL.moto) return 'moto';
    if (MUS_CAR.has(WK.ph) && !(WK.ph === 'push' && !CAR.used)) return musCoche();
    if (WK.ph === 'free' || WK.ph === 'arrest' || WK.ph === 'off') return 'pie';
  }
  return GAME.mode === 'sup' && surfB() ? 'surf' : GAME.mode;
}
const MUS_IOS = (() => { const a = new Audio(); a.volume = 0.5; return a.volume !== 0.5; })();
const MUS = {
  on: true, vol: 0.4, m: 'pie', cur: ['island', 'arroz', 'beachfront', 'funin', 'blueska', 'malt', 'tremelo', 'disco'][Math.floor(Math.random() * 8)], oido: 0, ult: [], pt: 0, pos: {}, f: 1, a: null, g: null, err: 0, cand: 'pie', ct: 0,
  url() { return `musica-${this.cur}.mp3?v=1`; },
  load() { const a = this.a, at = this.pos[this.cur] || 0; a.src = this.url(); if (at > 1) a.onloadedmetadata = () => { a.onloadedmetadata = null; if (at < a.duration - 8) a.currentTime = at; }; },
  play() {
    if (!this.on || !SFX.on || document.hidden) { if (this.a) this.a.pause(); return; }
    if (!this.a) { this.a = new Audio(); this.a.preload = 'auto'; this.a.onended = () => this.next(); this.a.onplaying = () => { this.err = 0; }; this.a.onerror = () => { if (++this.err < 4) setTimeout(() => this.next(), 1500); }; this.load(); }
    // la música va suelta, sin depender del mezclador; solo en el iPhone pasa por él, que ahí el volumen de un audio suelto no se puede bajar
    if (SFX.ctx && SFX.ctx.state !== 'running') SFX.ctx.resume().catch(() => {});
    if (MUS_IOS && !this.g && SFX.ctx && SFX.ctx.state === 'running') try { const s = SFX.ctx.createMediaElementSource(this.a); this.g = SFX.ctx.createGain(); s.connect(this.g).connect(SFX.ctx.destination); } catch (e) {}
    this.level(); if (this.a.paused) { const p = this.a.play(); if (p) p.catch(() => {}); }
  },
  level() { const v = this.vol * 0.8 * this.f * (MIC.duck ?? 1) * (window.__ELE && ELEC.suena() ? 0 : 1); if (this.g) { this.a.volume = 1; this.g.gain.value = v; } else if (this.a) this.a.volume = v; },
  elige(c) {   // una al azar entre las que hace más que no suenan
    const ya = this.oido > MUS_VIEJAS && !MUS_NUEVAS.has(this.cur), l = MOODS[c].filter(s => s !== this.cur && (ya || !MUS_NUEVAS.has(s))), h = s => this.ult.lastIndexOf(s); l.sort((a, b) => h(a) - h(b)); const n = l.filter(s => h(s) < 0).length || Math.ceil(l.length / 2); return l[Math.floor(Math.random() * n)];
  },
  put(s) { this.ult = this.ult.filter(q => q !== s && q !== this.cur).concat(this.cur, s); this.pt = 0; if (this.a) this.pos[this.cur] = this.a.ended ? 0 : this.a.currentTime; this.cur = s; if (this.a) this.load(); this.play(); this.show(); },
  next() { const v = this.cur; if (this.a) this.a.pause(); this.put(this.elige(this.m)); this.pos[v] = 0; },
  skip() { const l = Object.keys(SONGS); this.put(l[(l.indexOf(this.cur) + 1) % l.length]); if (GAME.running) say(SONGS[this.cur], 'info', 1.6); },   // el botón del menú las recorre todas
  set(on) { this.on = on; try { localStorage.setItem('kite-music', on ? 'on' : 'off'); } catch (e) {} this.play(); this.show(); },
  show() { $('bMus').style.opacity = this.on ? 1 : 0.45; $('musBtn').classList.toggle('no', !this.on); $('musNow').textContent = this.on ? SONGS[this.cur] : 'Música quitada'; },
  tick() {   // cada décima: mira qué llevas y funde de una canción a otra
    if (this.a && !this.a.paused) this.oido += 0.1;
    const c = mood(); if (c !== this.cand) { this.cand = c; this.ct = 0; } else this.ct += 0.1;
    if (c !== this.m && this.ct > 0.7) { if (this.f > 0.02 && this.a && !this.a.paused) this.f = Math.max(0, this.f - 0.14); else { this.m = c; this.put(this.elige(c)); } }
    else if (this.a && !this.a.paused && !MIC.sona && !MIC.rec && (this.pt += 0.1) > MUS_CADA) { if (this.f > 0.02) this.f = Math.max(0, this.f - 0.08); else this.put(this.elige(this.m)); }
    else if (this.f < 1) this.f = Math.min(1, this.f + 0.1); else return;
    this.level();
  },
};
try { MUS.on = localStorage.getItem('kite-music') !== 'off'; const v = parseFloat(localStorage.getItem('kite-musvol')); if (v >= 0 && v <= 1) MUS.vol = v; } catch (e) {}
$('musVol').value = Math.round(MUS.vol * 100); MUS.show(); setInterval(() => MUS.tick(), 100);
$('bMus').onclick = () => { MUS.set(!MUS.on); if (GAME.running) say(MUS.on ? SONGS[MUS.cur] : 'MÚSICA QUITADA', 'info', 1.6); };
$('bSnd').addEventListener('click', () => MUS.play());   // el altavoz calla también la música
$('musBtn').onclick = () => MUS.set(!MUS.on);
$('musNext').onclick = () => { if (!MUS.on) MUS.set(true); else MUS.skip(); };
$('musVol').oninput = e => { MUS.vol = e.target.value / 100; try { localStorage.setItem('kite-musvol', MUS.vol); } catch (q) {} if (MUS.vol > 0 && !MUS.on) MUS.set(true); MUS.level(); };
// el navegador solo deja sonar después de tocar la pantalla
for (const ev of ['pointerup', 'touchend', 'click', 'keyup']) addEventListener(ev, () => { if (!MUS.a || MUS.a.paused || MUS_IOS && !MUS.g) MUS.play(); });
document.addEventListener('visibilitychange', () => MUS.play());
