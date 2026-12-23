/* Two cutscenes: 'build' (how the Lantern was put together) and 'season' (the season 3 teaser). Timed in seconds from the start of each cue. */
window.Cine = (() => {
const $ = s => document.querySelector(s), cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
let D = {}, name = null, done = null, t0 = 0, t = 0, manual = false, music = null, fired = {}, dots = null, capNow = null;
const once = (k, at, f) => { if (!fired[k] && t >= at) { fired[k] = 1; if (t < at + 1) f(); } };
const caption = list => { let c = ''; for (const [a, b, x] of list) if (t >= a && t < b) c = x; if (c === capNow) return; capNow = c; const e = $('#cap'); e.style.opacity = 0; clearTimeout(caption.h); caption.h = setTimeout(() => { e.innerHTML = c; e.style.opacity = c ? 1 : 0; }, c ? 260 : 0); };
const THINGS = ['a goblet', 'a horn', 'a shield', 'a crown', 'a chain', 'a ring', 'the key'], LAND = [7.6, 9.1, 10.6, 12.1, 13.6, 15.1, 33.2];

function build() {
  caption([[.5, 6.8, 'The Keepers are writing their exams. Every night, the black pearl whispers…'], [7, 16.4, `“Bring me the golden pieces!” ${D.Dragon} hears the whisper and brings them, one by one.`], [17.2, 21.8, 'This is Sir Bragsworth. He says, “I’m the bravest knight in the world!”'], [21.8, 26.6, 'But he is afraid of mice, and he always sleeps on guard.'], [26.6, 30.6, 'He has got the last piece: Sir Ferro’s key. He hears the whisper in his sleep…'], [34.4, 41, 'Now the Starless Lantern is complete.']]);
  Sky.cam('lantern'); const pulse = Math.pow(.5 + .5 * Math.sin(t * 2.6), 3); let asm = 0; for (let i = 0; i < 6; i++) asm = Math.max(asm, t > LAND[i] - 1.15 ? i + sm(LAND[i] - 1.15, LAND[i], t) : 0);
  if (t >= LAND[6]) asm = 7; const post = t > LAND[6];
  Sky.jump({ asm, suck: 0, broken: 0, eye: 0, rise: 0, aurora: post ? cl(.5 - (t - LAND[6]) * .1, .2, 1) : .5, glow: post ? 1 : .35 + .3 * pulse + t * .006 });
  Sky.key(t > 30.6 && t < LAND[6] ? cl((t - 30.6) / (LAND[6] - 30.6)) : null);
  if (t > 16.4 && t < 31.4) Sky.film({ a: 'brag', ta: (t - 16.4) * .82, alpha: sm(16.4, 17.2, t) * (1 - sm(30.2, 31.2, t)) }); else Sky.film(null);
  LAND.forEach((L, i) => once('l' + i, L, () => { i < 6 ? D.bell(D.pent[i], 0, .06) : Sky.pulse(); }));
  const box = $('#tags'); LAND.forEach((L, i) => { let e = box.children[i]; if (!e) { e = document.createElement('span'); e.textContent = THINGS[i]; box.append(e); } const o = i < 6 ? sm(L - .5, L - .1, t) * (1 - sm(L + 1.05, L + 1.4, t)) : sm(L + .1, L + .4, t) * (1 - sm(L + 1.9, L + 2.4, t)); e.style.opacity = o; const w = o > 0 && Sky.piece(i); if (w) { const p = Sky.project(w), side = i === 6 ? -1 : 1, off = innerWidth * .135; e.style.transform = `translate(${p.x + side * off}px,${p.y}px) translate(${side < 0 ? '-100%' : '0'},-50%)`; } });
  if (t > 41.2) finish();
}

function season() {
  caption([[.8, 5.2, 'Under the sea, something opens its eye…'], [6.5, 11.7, 'In January, the Winter Games begin.'], [12.5, 17.7, 'The Samruk brings a warning.'], [18.5, 23.6, 'A lost city opens its gate.'], [24.6, 30.5, 'And something old and evil wakes up…']]);
  const cut = [6, 12, 18, 24], fr = ['arena', 'samruk', 'city', 'giant'];
  if (t < 33) { Sky.cam(t < 4.1 ? 'eye' : 'dive'); Sky.jump({ eye: sm(.4, 2.6, t), suck: .55, aurora: .12, glow: .12, broken: 1, rise: 0 }); }
  if (t > 5.4 && t < 33.1) { let i = 0; cut.forEach((c, k) => { if (t >= c - .25) i = k; }); const c = cut[i], mix = i ? sm(c - .25, c + .35, t) : 1, a = i && mix < 1 ? fr[i - 1] : fr[i]; Sky.film({ a, ta: i && mix < 1 ? t - cut[i - 1] : t - c + .6, b: fr[i], tb: t - c + .6, mix: mix < 1 ? mix : 0, alpha: sm(5.4, 6.1, t), dark: sm(30.85, 31.05, t) }); }
  else Sky.film(null);
  [24, 25.5, 27, 28.5, 30.9].forEach((x, i) => once('j' + i, x, () => { document.body.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-9px,6px)' }, { transform: 'translate(8px,-5px)' }, { transform: 'translate(-4px,3px)' }, { transform: 'none' }], 380); }));
  if (t >= 33) { if (!fired.sky) { fired.sky = 1; Sky.cam('high', true); Sky.jump({ eye: 0, suck: .25, aurora: 0, glow: 0, broken: 1, rise: 0 }); } Sky.jump({ aurora: sm(33.4, 38, t) * .8, suck: .25 * (1 - sm(33.2, 37, t)) }); }
  const T = $('#ttl'); T.classList.toggle('on', t > 33); $('#t1').style.opacity = t > 34.6 ? 1 : 0; $('#t2').style.opacity = t > 36 ? 1 : 0; $('#t3').style.opacity = t > 37.6 ? 1 : 0; $('#tb').style.opacity = t > 40 ? 1 : 0; $('#tb').style.pointerEvents = t > 40 ? 'auto' : 'none'; $('#cskip').hidden = t > 33;
  if (t > 32.8) letters();
}

/* the words "SEASON 3" are made of stars */
function letters() { const c = $('#cv'), g = c.getContext('2d'); if (!dots || dots.w !== innerWidth || dots.h !== innerHeight) { const w = dots ? innerWidth : innerWidth, h = innerHeight; c.width = w; c.height = h; const o = document.createElement('canvas'); o.width = w; o.height = h; const x = o.getContext('2d'); x.font = `400 ${Math.min(h * .27, w * .15)}px Metamorphous,Georgia,serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText('Season 3', w / 2, h * .43); const im = x.getImageData(0, 0, w, h).data, pt = [], st = Math.max(3, Math.round(w / 360)); for (let j = 0; j < h; j += st) for (let i = 0; i < w; i += st) if (im[(j * w + i) * 4 + 3] > 130) pt.push([i, j]); for (let i = pt.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [pt[i], pt[k]] = [pt[k], pt[i]]; }
    dots = { w, h, st, p: pt.slice(0, 3600).map(([x, y]) => { const a = Math.random() * 6.283, r = Math.max(w, h) * (.35 + Math.random() * .5); return { x, y, sx: w / 2 + Math.cos(a) * r, sy: h * .43 + Math.sin(a) * r, d: Math.random() * 1.5, z: Math.random(), c: Math.random() > .72 ? '#ffd98a' : Math.random() > .5 ? '#cfe4ff' : '#ffffff' }; }) }; const s = dots.spr = {}; ['#ffd98a', '#cfe4ff', '#ffffff'].forEach(k => { const q = document.createElement('canvas'); q.width = q.height = 32; const y = q.getContext('2d'), gr = y.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, '#fff'); gr.addColorStop(.22, k); gr.addColorStop(1, 'rgba(0,0,0,0)'); y.fillStyle = gr; y.fillRect(0, 0, 32, 32); s[k] = q; }); }
  g.clearRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'lighter'; const u = dots.st; dots.p.forEach((p, i) => { const k = cl((t - 32.9 - p.d) / 1.9), e = 1 - Math.pow(1 - k, 4); if (k <= 0) return; const sw = (1 - e) * 1.4, dx = p.sx - p.x, dy = p.sy - p.y, x = p.x + (dx * Math.cos(sw) - dy * Math.sin(sw)) * (1 - e), y = p.y + (dx * Math.sin(sw) + dy * Math.cos(sw)) * (1 - e), tw = .72 + .28 * Math.sin(t * (2 + p.z * 3) + i), r = u * (.75 + p.z * p.z * 1.5) * (1 + (1 - e) * 1.2); g.globalAlpha = Math.min(1, k * 3) * tw * .85; g.drawImage(dots.spr[p.c], x - r, y - r, r * 2, r * 2); }); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }

const pic = on => $('#cine').classList.toggle('pic', on);
function stopMusic() { if (music) { try { music.stop(); } catch (e) {} if (music.pause) music.pause(); music = null; } }
function finish() { const f = done; stop(); if (f) f(); }
function stop() { if (!name) return; name = null; done = null; api.on = false; stopMusic(); clearTimeout(caption.h); Sky.film(null); Sky.key(null); $('#cine').hidden = true; $('#ttl').classList.remove('on'); document.body.classList.remove('cine'); }
function play(n, f) { stopMusic(); name = n; done = f; t = 0; fired = {}; capNow = null; dots = null; api.on = true; $('#cap').textContent = ''; $('#tags').innerHTML = ''; $('#ttl').classList.remove('on'); const c = $('#cv'); c.width = innerWidth; c.height = innerHeight; $('#cskip').hidden = false; $('#cine').hidden = false; document.body.classList.add('cine'); t0 = performance.now(); music = D.sound(n === 'build' ? 'cue1' : 'cue2'); if (!Sky.on) flat(); }
/* a board without 3D still gets the painted frames */
function flat() { const c = $('#cine'); if (Sky.on) return; const f = name === 'build' ? (t > 16.4 && t < 31 ? 'brag' : '') : t > 6 && t < 31 ? ['arena', 'samruk', 'city', 'giant'][Math.min(3, Math.floor(t / 6) - 1)] : ''; if (flat.f !== f) { flat.f = f; c.style.background = f ? `#000 url(${FILM[f].img}) center/contain no-repeat` : ''; } }
const api = { on: false, play, stop, skip: () => name === 'season' && t < 33 ? (t0 -= (33 - t) * 1000, stopMusic()) : finish(),
  seek(x) { manual = true; t = x; }, frame() { if (!name) return; if (!manual) t = (performance.now() - t0) / 1000; (name === 'build' ? build : season)(); if (!name) return; pic(name === 'build' ? t > 16.2 && t < 31 : t > 5.2 && t < 32.8); if (!Sky.on) flat(); },
  init(d) { D = d; Sky.onFrame(() => api.frame()); $('#cskip').onclick = api.skip; $('#cbk').onclick = finish; $('#cag').onclick = () => play('season', done); } };
return api;
})();
