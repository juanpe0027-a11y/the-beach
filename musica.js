'use strict';
// =====================================================================================
//  LA MÚSICA DE FONDO: canciones de Kevin MacLeod (incompetech.com), licencia CC BY 4.0: hay que nombrarle siempre (trabajo/musica/macleod.py)
//  Cada cosa que coges tiene su estilo: al cambiar, la que suena se apaga y entra la otra, por donde se quedó.
//  🎵 la quita y la pone; en el menú, siguiente canción y volumen
// =====================================================================================
const SONGS = { shimmy: 'Surf Shimmy', tremelo: 'Bummin on Tremelo', funin: 'Funin and Sunin', upbeat: 'Upbeat Forever', blueska: 'Blue Ska', beachfront: 'Beachfront Celebration', island: 'Island Meet and Greet', arroz: 'Arroz Con Pollo', exhilarate: 'Exhilarate', malt: 'Malt Shop Bop', twisted: 'Twisted', funkorama: 'Funkorama', disco: 'Disco con Tutti', cloud: 'Cloud Dancer', eighties: 'Eighties Action', pursuit: 'Hot Pursuit' };
const MOODS = { pie: ['island', 'arroz', 'beachfront'], kite: ['upbeat', 'exhilarate'], wing: ['beachfront', 'disco'], sup: ['funin', 'blueska'], surf: ['shimmy', 'tremelo'], coche: ['twisted', 'malt', 'funkorama'], moto: ['cloud', 'eighties'], poli: ['pursuit', 'eighties'] };
const MUS_CAR = new Set(['geton', 'push', 'flip', 'sit', 'steal', 'drive', 'sled', 'mount']);
function mood() {
  if (!GAME.running && !GAME.paused) return 'pie';
  if (R.state === 'walk') {
    if (WK.ph === 'ketch') return 'sup';
    if (WK.ph === 'boat') return window.__TW && __TW.on.mode === 'wake' ? 'kite' : 'moto';
    if (PL.on && PL.moto || WK.ph === 'sled') return 'moto'; if (WK.ph === 'pass') return CAR.K.ski ? 'moto' : CAR.pol ? 'poli' : 'coche';
    if (MUS_CAR.has(WK.ph) && !(WK.ph === 'push' && !CAR.used)) return CAR.K.ski ? 'moto' : UNITS.some(u => u.cars.includes(CAR)) ? 'poli' : 'coche';
    if (WK.ph === 'free' || WK.ph === 'arrest' || WK.ph === 'off') return 'pie';
  }
  return GAME.mode === 'sup' && surfB() ? 'surf' : GAME.mode;
}
const MUS_IOS = (() => { const a = new Audio(); a.volume = 0.5; return a.volume !== 0.5; })();
const MUS = {
  on: true, vol: 0.4, m: 'pie', k: 0, ks: { pie: 0 }, cur: 'island', pos: {}, f: 1, a: null, g: null, err: 0, cand: 'pie', ct: 0,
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
  level() { const v = this.vol * 0.8 * this.f; if (this.g) { this.a.volume = 1; this.g.gain.value = v; } else if (this.a) this.a.volume = v; },
  put(s) { if (this.a) this.pos[this.cur] = this.a.ended ? 0 : this.a.currentTime; this.cur = s; if (this.a) this.load(); this.play(); this.show(); },
  next() { const l = MOODS[this.m]; this.pos[this.cur] = 0; this.k = this.ks[this.m] = (this.k + 1) % l.length; if (this.a) this.a.pause(); this.put(l[this.k]); this.pos[this.cur] = 0; },
  skip() { const l = Object.keys(SONGS); this.put(l[(l.indexOf(this.cur) + 1) % l.length]); if (GAME.running) say('🎵 ' + SONGS[this.cur], 'info', 1.6); },   // el botón del menú las recorre todas
  set(on) { this.on = on; try { localStorage.setItem('kite-music', on ? 'on' : 'off'); } catch (e) {} this.play(); this.show(); },
  show() { $('bMus').style.opacity = this.on ? 1 : 0.45; $('musBtn').textContent = 'Música: ' + (this.on ? 'sí' : 'no'); $('musNow').textContent = this.on ? '♪ ' + SONGS[this.cur] : 'Música quitada'; },
  tick() {   // cada décima: mira qué llevas y funde de una canción a otra
    const c = mood(); if (c !== this.cand) { this.cand = c; this.ct = 0; } else this.ct += 0.1;
    if (c !== this.m && this.ct > 0.7) { if (this.f > 0.02 && this.a && !this.a.paused) this.f = Math.max(0, this.f - 0.14); else { const l = MOODS[c]; this.m = c; this.k = this.ks[c] = c in this.ks ? (this.ks[c] + 1) % l.length : 0; if (l[this.k] !== this.cur) this.put(l[this.k]); } }
    else if (this.f < 1) this.f = Math.min(1, this.f + 0.1); else return;
    this.level();
  },
};
try { MUS.on = localStorage.getItem('kite-music') !== 'off'; const v = parseFloat(localStorage.getItem('kite-musvol')); if (v >= 0 && v <= 1) MUS.vol = v; } catch (e) {}
$('musVol').value = Math.round(MUS.vol * 100); MUS.show(); setInterval(() => MUS.tick(), 100);
$('bMus').onclick = () => { MUS.set(!MUS.on); if (GAME.running) say(MUS.on ? '🎵 ' + SONGS[MUS.cur] : 'MÚSICA QUITADA', 'info', 1.6); };
$('bSnd').addEventListener('click', () => MUS.play());   // el altavoz calla también la música
$('musBtn').onclick = () => MUS.set(!MUS.on);
$('musNext').onclick = () => { if (!MUS.on) MUS.set(true); else MUS.skip(); };
$('musVol').oninput = e => { MUS.vol = e.target.value / 100; try { localStorage.setItem('kite-musvol', MUS.vol); } catch (q) {} if (MUS.vol > 0 && !MUS.on) MUS.set(true); MUS.level(); };
// el navegador solo deja sonar después de tocar la pantalla
for (const ev of ['pointerup', 'touchend', 'click', 'keyup']) addEventListener(ev, () => { if (!MUS.a || MUS.a.paused || MUS_IOS && !MUS.g) MUS.play(); });
document.addEventListener('visibilitychange', () => MUS.play());
