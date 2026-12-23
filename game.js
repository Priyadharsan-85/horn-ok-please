// Horn OK Please: drawing, animation, sound and screens. The puzzle itself lives in rules.js.
{
const J = JAM, $ = i => document.getElementById(i), cv = $('cv'), g = cv.getContext('2d'), INK = '#231815';
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const COL = ['#e8332a', '#1f6fe0', '#ffbf12', '#12a150', '#ff70b4', '#7a3cc8'], NAME = ['red', 'blue', 'yellow', 'green', 'pink', 'purple'];
const CITY = [
  { n: 'Chennai', g: '#f4c56a', g2: '#e9b04c', w: '#19a7b5', lot: '#8a8296', road: '#4a4455', pave: '#ffe7b0', d: 'palm', t: 'Marina morning', new: 'Tap a car to send it out. Fill it with passengers of the same colour.' },
  { n: 'Madurai', g: '#e4576e', g2: '#cc3f5b', w: '#ffc21a', lot: '#94808c', road: '#55404f', pave: '#ffd9c2', d: 'kolam', t: 'Temple town', new: 'Covered cars. You see their colour only when nothing blocks their way out.' },
  { n: 'Kochi', g: '#1f8f63', g2: '#187a54', w: '#2b6f8f', lot: '#71858c', road: '#38474f', pave: '#c9e3cf', d: 'palm', t: 'Monsoon season', new: 'Rain. Only the first five passengers show their colour. The rest are under umbrellas.' },
  { n: 'Bengaluru', g: '#7cc079', g2: '#68ae68', w: '#f08fc0', lot: '#8b8794', road: '#4b4656', pave: '#f3e3ea', d: 'bloom', t: 'Silk Board junction', new: 'A cow is sitting on the road. It gets up after the number of cars shown have left.' },
  { n: 'Goa', g: '#ff9a4a', g2: '#f58432', w: '#13a5c4', lot: '#8d8188', road: '#4f434d', pave: '#ffe3bd', d: 'palm', t: 'Beach road', new: 'Two-way cars. Every time any car leaves, they turn to face the other way.' },
  { n: 'Mumbai', g: '#174a86', g2: '#123c70', w: '#ffc21a', lot: '#77809a', road: '#2a2f45', pave: '#c5d3ea', d: 'lamp', t: 'Rush hour, always', new: 'Everything at once. Covered cars, rain, cows and two-way cars.' }];
const HORN = [['Classic', [0, 0]], ['Temple bell', [12, 19]], ['Ferry', [-12, -5]], ['Metro', [7, 4, 0]], ['Beach party', [0, 4, 7, 12]], ['Air horn', [0, 7, 0, 7, 12]]];
const cityOf = n => n > 60 ? Math.floor((n - 61) / 10) % 6 : Math.floor((n - 1) / 10), pal = () => CITY[cityOf(cur)];

// ---------- saving ----------
const ZERO = { plays: 0, wins: 0, losses: 0, undos: 0, hints: 0, bays: 0, moves: 0, secs: 0, streak: 0 };
const blank = () => ({ top: 1, stars: {}, horn: 0, sound: true, shapes: false, met: [], stats: { ...ZERO }, run: null, at: 0, uid: null });
let S0 = blank();
// Accepts a save from this browser or from the player's account, and drops anything that doesn't look right.
const fit = o => {
  if (!o || !Number.isInteger(o.top) || o.top < 1 || !o.stars || typeof o.stars !== 'object') return null; const b = blank(), n = { ...b, ...o };
  n.met = Array.isArray(o.met) ? o.met : []; n.horn = HORN[o.horn] ? o.horn : 0; n.stats = {}; for (const k in ZERO) n.stats[k] = +o.stats?.[k] || 0;
  n.stars = {}; for (const k in o.stars) if (+k > 0 && o.stars[k] >= 1 && o.stars[k] <= 3) n.stars[+k] = +o.stars[k]; n.run = o.run && Number.isInteger(o.run.n) && o.run.n > 0 && o.run.n <= n.top && Array.isArray(o.run.moves) ? o.run : null; return n;
};
try { S0 = fit(JSON.parse(localStorage.getItem('horn-ok'))) || S0; } catch (e) { }
const save = () => { S0.at = Date.now(); keep(); window.CLOUD?.changed(); }, keep = () => { try { localStorage.setItem('horn-ok', JSON.stringify(S0)); } catch (e) { } };

// ---------- sound: a street-drum beat that speeds up as the lot empties ----------
let ac = null, out = null, nz = null, nt = 0, bt = 0;
function wake() {
  if (!ac) try { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.connect(ac.destination); nz = ac.createBuffer(1, ac.sampleRate * 0.3, ac.sampleRate); const d = nz.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; nt = ac.currentTime + 0.1; } catch (e) { ac = null; return; }
  if (ac.state !== 'running') ac.resume().catch(() => { }); out.gain.value = S0.sound ? 0.6 : 0;
}
function tone(f, d, ty, v, to, dl) { if (!ac || !S0.sound) return; const t = (dl > 1e3 ? 0 : ac.currentTime) + (dl || 0) % 1e6, o = ac.createOscillator(), a = ac.createGain(); o.type = ty; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(v, t + 0.006); a.gain.exponentialRampToValueAtTime(0.0006, t + d); o.connect(a); a.connect(out); o.start(t); o.stop(t + d + 0.02); }
function hiss(d, v, f, dl) { if (!ac || !S0.sound) return; const t = ac.currentTime + (dl || 0), b = ac.createBufferSource(), a = ac.createGain(), q = ac.createBiquadFilter(); b.buffer = nz; q.type = 'bandpass'; q.frequency.value = f; a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(0.0006, t + d); b.connect(q); q.connect(a); a.connect(out); b.start(t); b.stop(t + d); }
const N = n => 330 * 2 ** (n / 12), PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const honk = (k, v) => HORN[S0.horn][1].forEach((n, i) => { const f = N(n + (k || 0)); tone(f, 0.13, 'square', 0.045 * (v || 1), 0, i * 0.09); tone(f * 1.26, 0.13, 'sawtooth', 0.028 * (v || 1), 0, i * 0.09); });
const moo = () => tone(190, 0.7, 'sawtooth', 0.07, 120);
function beat() {
  if (!ac || !S0.sound || ac.state !== 'running' || mode !== 'play') return; if (nt < ac.currentTime - 0.2) nt = ac.currentTime + 0.05;
  const p = L ? s.sent / L.cars.length : 0;
  while (nt < ac.currentTime + 0.12) { const i = bt++ % 12, d = nt - ac.currentTime; if ([0, 5, 6, 10].includes(i)) tone(i ? 130 : 105, 0.13, 'sine', i ? 0.16 : 0.24, 48, d); if ([3, 9].includes(i)) { hiss(0.08, 0.16, 1900, d); tone(240, 0.06, 'triangle', 0.09, 150, d); } if (p > 0.3 && i % 2) hiss(0.03, 0.05, 6500, d); if (p > 0.6 && i % 3 === 0) tone(N([0, 7, 4, 7][i / 3] - 12), 0.12, 'triangle', 0.07, 0, d); nt += 60 / (128 + 34 * p) / 3; }
}

// ---------- game state ----------
let L = null, s = null, cur = 1, mode = 'title', V = [], cows = [], hist = [], helps = 0, left = {}, board = [], fly = [], fx = [], pops = [], bayQ = [], boardT = 0, qv = 0, qs = 0, combo = 0, comboT = 0, hintId = -1, sel = -1, over = false, now = 0, shakeT = 0, lastTap = 0, told = 0, moves = [], secs = 0;
const mark = () => { S0.run = { n: cur, moves, left: { ...left }, helps, secs: Math.round(secs) }; save(); };
function replay(R) { // returns false if the saved moves don't fit this level
  for (const m of R.moves) { if (m === 'b') { s.bays.push(-1); continue; } if (!Number.isInteger(m) || !L.cars[m] || !J.canGo(L, s, m)) return false; hist.push(J.copy(s)); J.send(L, s, m); }
  moves = R.moves.slice(); for (const k in left) if (Number.isInteger(R.left?.[k])) left[k] = Math.max(0, Math.min(left[k], R.left[k])); helps = +R.helps || 0; secs = +R.secs || 0; return !J.won(L, s);
}
function load(n, cont) {
  const R = cont && S0.run?.n === n ? S0.run : null; cur = n; L = J.level(n); s = J.start(L); hist = []; helps = 0; moves = []; secs = 0; left = { undo: 3, hint: 3, bay: 1 };
  const back = R && R.moves.length && replay(R); if (!back) { s = J.start(L); hist = []; moves = []; helps = 0; secs = 0; left = { undo: 3, hint: 3, bay: 1 }; S0.stats.plays++; S0.run = null; save(); } over = false; mode = 'play'; hintId = sel = -1; combo = 0; told = 0;
  $('title').hidden = $('sheet').hidden = true; $('hud').hidden = $('tools').hidden = false; layout(); reset(true); hud(); lastTap = now;
  const c = cityOf(n), first = n <= 60 && (n - 1) % 10 === 0 && n > 1 && !S0.met.includes(c);
  if (back) tip('Welcome back. Your level is where you left it.', 2600); else if (first) arrive(c); else if (n === 1) tip('Tap the car that matches the first person.', 0); else if (n === 2) tip('Each car drives the way its arrow points.', 4500); else if (n === 3) tip('Don\'t fill all 5 bays with the wrong colours.', 4500); else if (L.boss) tip('Rush hour! Biggest jam in ' + CITY[c].n + '.', 3000); else tip('', 1);
}
// Put every sprite where the rules say it is.
function reset(drop) {
  board = []; fly = []; bayQ = s.bays.map(i => i >= 0 ? [i] : []); qv = s.qi; qs = 0; const G = J.grid(L, s);
  V = L.cars.map((c, i) => { const o = V[i] || {}, v = { m: ['lot', 'bay', 'gone'][s.st[i]], f: 1, fill: s.fill[i], off: 0, bump: 0, sh: 0, in: drop ? -i * 0.025 : 1, seen: !drop && o.seen || !c.myst || !!s.st[i], tarp: 0 }; v.f = v.ft = J.dirOf(c, s.sent) === c.dir ? 1 : -1; Object.assign(v, home(c)); if (v.m === 'bay') { const b = s.bays.indexOf(i); v.x = bayX(b); v.y = Z.by; v.a = 0; v.sc = Z.bs; } return v; });
  cows = L.cows.map(k => ({ gone: s.sent >= k.n ? 1 : 0, up: s.sent >= k.n })); reveal(G);
}
const home = c => ({ x: Z.x + (c.x + (c.ax ? c.len : 1) / 2) * Z.c, y: Z.y + (c.y + (c.ax ? 1 : c.len) / 2) * Z.c, a: c.dir * Math.PI / 2, sc: 1 });
function reveal(G) { G = G || J.grid(L, s); L.cars.forEach((c, i) => { if (!V[i].seen && !s.st[i] && J.look(L, s, i, G).free) { V[i].seen = true; V[i].tarp = 1; tone(700, 0.15, 'triangle', 0.07, 1300); } }); }
const alive = () => mode === 'play' && !over && $('sheet').hidden;
function tap(i) {
  if (!alive() || s.st[i] || J.stuck(s)) return; wake(); lastTap = now; hintId = -1; const c = L.cars[i], v = V[i], r = J.look(L, s, i);
  if (!r.free) { v.bump = 1; v.dist = Math.min(r.steps + 0.14, 9) * Z.c; v.hit = r.hit; honk(-5, 0.8); combo = 0; if (r.hit >= 1000 && !told++) tip('The cow gets up after ' + (L.cows[r.hit - 1000].n - s.sent) + ' more.', 1800); return; }
  hist.push(J.copy(s)); const bays = s.bays.length, R = J.send(L, s, i); v.m = 'go'; v.path = route(c, J.dirOf(c, s.sent - 1), R.bay); v.d = 0; v.vv = 4; v.b = R.bay; v.sd = J.dirOf(c, s.sent - 1); v.f = v.ft; if (J.dirOf(c, s.sent - 1) !== c.dir) { v.a += Math.PI; v.f = v.ft = 1; } bayQ[R.bay].push(i); board.push(...R.on);
  hiss(0.18, 0.12, 500); tone(150, 0.2, 'sawtooth', 0.05, 320); if (cur === 1 || told) tip('', 1);
  L.cars.forEach((o, k) => { if (o.flip && !s.st[k]) V[k].ft = J.dirOf(o, s.sent) === o.dir ? 1 : -1; });
  L.cows.forEach((k, n) => { if (!cows[n].up && s.sent >= k.n) { cows[n].up = true; moo(); } }); reveal(); hud(); moves.push(i); S0.stats.moves++; mark();
}
const busy = () => board.length || fly.length || V.some(v => v.m === 'go' || v.m === 'out');
function settle() {
  if (over || mode !== 'play' || busy()) return; if (J.won(L, s)) { over = true; win(); return; }
  if (J.stuck(s)) { over = true; lose('All bays are full', `Nobody here is waiting for ${NAME[L.q[s.qi]]}, and ${NAME[L.q[s.qi]]} is next in the queue.`); return; }
  const G = J.grid(L, s); if (!L.cars.some(c => J.canGo(L, s, c.id, G))) { over = true; lose('Total jam', 'No car can move from here.'); }
}
function undo() { if (!hist.length || left.undo < 1) return; const more = s.bays.length; s = hist.pop(); moves.splice(moves.findLastIndex(m => m !== 'b'), 1); while (s.bays.length < more) s.bays.push(-1); left.undo--; helps++; S0.stats.undos++; over = false; $('sheet').hidden = true; combo = 0; reset(false); tone(500, 0.15, 'triangle', 0.1, 260); hud(); mark(); }
function addBay() { if (left.bay < 1) return; left.bay--; helps++; S0.stats.bays++; moves.push('b'); s.bays.push(-1); bayQ.push([]); over = false; $('sheet').hidden = true; layout(); L.cars.forEach((c, i) => { if (V[i].m === 'lot') Object.assign(V[i], home(c)); if (V[i].m === 'go') { const q = V[i].d / V[i].path.len; V[i].path = route(c, V[i].sd, V[i].b); V[i].d = q * V[i].path.len; } if (V[i].m === 'bay') { V[i].x = bayX(V[i].b ?? s.bays.indexOf(i)); V[i].y = Z.by; } }); tone(440, 0.2, 'triangle', 0.12, 880); hud(); mark(); }
function hint() { if (left.hint < 1 || !alive() || J.won(L, s)) return; const i = J.hint(L, s, 700); if (i < 0) { tip('I can\'t find a way out from here. Try Undo.', 2600); return; } left.hint--; helps++; S0.stats.hints++; mark(); hintId = i; lastTap = now; tone(880, 0.2, 'triangle', 0.1, 1320); hud(); }
function hud() {
  $('plate').children[0].textContent = 'Level ' + cur; $('plate').children[1].textContent = L.boss ? 'Rush hour' : CITY[cityOf(cur)].n; $('plate').className = L.boss ? 'rush' : '';
  for (const k of ['undo', 'hint', 'bay']) { $(k).querySelector('i').textContent = left[k]; $(k).disabled = left[k] < 1 || (k === 'undo' && !hist.length); }
}
let tipT = 0; function tip(t, ms) { clearTimeout(tipT); if (!t) return $('tip').classList.remove('on'); $('tip').textContent = t; $('tip').classList.add('on'); if (ms) tipT = setTimeout(() => $('tip').classList.remove('on'), ms); }

// ---------- layout ----------
let W = 1, H = 1, dpr = 1, Z = {}, bg = null, spr = {};
function layout() {
  W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2); const w = Math.round(W * dpr), h = Math.round(H * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } if (!L) return;
  const top = 60 + ($('hud').getBoundingClientRect().top - 6 || 0), n = s.bays.length, wide = W > H * 1.05, T = $('tools').style;
  if (!wide) {
    const foot = 84 + 12; let c = Math.min((W - 8) / (L.w + 2), (H - top - foot) / (L.h + 7.3), 66), u = Math.min(c * 1.12, (W - 16) / (Math.max(n, 5.4) * 1.3 + 0.3), 58);
    const tall = (L.h + 2) * c + u * 5.1, y0 = top + Math.max(0, (H - top - foot - tall) / 2); Z = { wide, c, u, x: (W - L.w * c) / 2, qx: 10, qw: W - 20, qy: y0, uy: y0 + u * 2.35, by: y0 + u * 3.95, y: y0 + u * 5.1 + c }; Z.my = Z.y - c / 2; Z.cx = W / 2;
    T.left = '12px'; T.right = '12px'; T.width = 'auto'; T.top = Math.min(H - 76, Z.y + (L.h + 1) * c + 22) + 'px'; $('tip').style.top = 'auto'; $('tip').style.bottom = (H - parseFloat(T.top) + 6) + 'px';
  } else {
    const c = Math.min((H - top - 14) / (L.h + 2), (W - 24) / (L.w + 2 + 8.6), 74), pw = Math.min(W - (L.w + 2) * c - 24, c * 11, 620), u = Math.min(c * 1.25, pw / (Math.max(n, 5) * 1.3 + 0.4), (H - top - 84) / 6.2, 70), tot = pw + (L.w + 2) * c + 12, x0 = (W - tot) / 2, y0 = top + Math.max(0, (H - top - 84 - u * 6.1) / 2);
    Z = { wide, c, u, x: x0 + pw + 12 + c, y: top + (H - top - 8 - (L.h + 2) * c) / 2 + c, qx: x0, qw: pw, qy: y0, uy: y0 + u * 2.35, by: y0 + u * 3.95, my: y0 + u * 5.6, cx: x0 + pw / 2 };
    T.left = x0 + 'px'; T.right = 'auto'; T.width = pw + 'px'; T.top = Math.min(H - 68, Z.my + u * 0.5 + 16) + 'px'; $('tip').style.top = 'auto'; $('tip').style.bottom = '10px';
  }
  Z.bs = Z.u * 0.76 / Z.c; spr = {}; paint();
}
const bayX = b => Z.cx + (b - (s.bays.length - 1) / 2) * Z.u * 1.3;
function route(c, d, b) {
  const p = home(c), k = Z.c, l = Z.x - k / 2, r = Z.x + L.w * k + k / 2, t = Z.y - k / 2, m = Z.y + L.h * k + k / 2, a = [[p.x, p.y]], bx = bayX(b);
  if (!Z.wide) { if (d === 0) a.push([p.x, t]); else if (d === 2) { const q = p.x < W / 2 ? l : r; a.push([p.x, m], [q, m], [q, t]); } else { const q = d === 3 ? l : r; a.push([q, p.y], [q, t]); } }
  else { if (d === 3) a.push([l, p.y]); else if (d === 0) a.push([p.x, t], [l, t]); else if (d === 2) a.push([p.x, m], [l, m]); else { const q = p.y < Z.y + L.h * k / 2 ? t : m; a.push([r, p.y], [r, q], [l, q]); } a.push([l, Z.my]); }
  a.push([bx, Z.my], [bx, Z.by]); return poly(a);
}
function poly(a) { const c = [0]; for (let i = 1; i < a.length; i++) c.push(c[i - 1] + Math.hypot(a[i][0] - a[i - 1][0], a[i][1] - a[i - 1][1])); return { a, c, len: c[c.length - 1], last: c[c.length - 2] }; }
function on(P, d) { d = Math.max(0, Math.min(P.len, d)); let i = 1; while (i < P.c.length - 1 && P.c[i] < d) i++; const q = (d - P.c[i - 1]) / (P.c[i] - P.c[i - 1] || 1), A = P.a[i - 1], B = P.a[i]; return [A[0] + (B[0] - A[0]) * q, A[1] + (B[1] - A[1]) * q]; }
function drive(v, P, d) { const e = Z.c * 0.34, A = on(P, d - e), B = on(P, d + e); v.x = (A[0] + B[0]) / 2; v.y = (A[1] + B[1]) / 2; if (d < e) [v.x, v.y] = on(P, d); if (d > P.len - e) [v.x, v.y] = on(P, d); if (Math.hypot(B[0] - A[0], B[1] - A[1]) > 1) v.a = Math.atan2(B[0] - A[0], A[1] - B[1]); }

// ---------- animation ----------
function step(d) {
  now += d; qs *= Math.exp(-d * 14); shakeT = Math.max(0, shakeT - d); if (comboT > 0 && (comboT -= d) <= 0) combo = 0;
  if (L && mode === 'play') {
    if (alive()) { secs += d; S0.stats.secs += d; }
    V.forEach((v, i) => {
      if (v.in < 1) v.in = Math.min(1, v.in + d * 3.4); v.sh = Math.max(0, v.sh - d * 3); v.tarp = Math.max(0, v.tarp - d * 1.8); if (v.pop) v.pop = Math.max(0, v.pop - d * 6); v.f += Math.max(-d * 9, Math.min(d * 9, v.ft - v.f));
      if (v.bump) { v.bump = Math.max(0, v.bump - d * 3.2); const o = v.off; v.off = Math.sin(Math.min(1, (1 - v.bump) * 1.0) * Math.PI) * v.dist; if (v.off < o && v.hit >= 0) { if (v.hit < 1000) V[v.hit].sh = 1; else cows[v.hit - 1000].sh = 1; v.hit = -1; tone(90, 0.12, 'square', 0.09, 50); } if (!v.bump) v.off = 0; }
      if (v.m === 'go') {
        v.vv = Math.min(19, v.vv + d * 60); let n = v.d + v.vv * Z.c * d; const gate = v.path.last - Z.c * 0.6; if (bayQ[v.b][0] !== i && n > gate) n = Math.max(v.d, gate - 1 - (bayQ[v.b].indexOf(i) - 1) * Z.c); v.d = n; drive(v, v.path, n); const k = Math.max(0, Math.min(1, (n - v.path.last * 0.6) / (v.path.len - v.path.last * 0.6))); v.sc = 1 + (Z.bs - 1) * k;
        if (n >= v.path.len) { v.m = 'bay'; v.a = 0; v.sc = Z.bs; v.pop = 1; tone(200, 0.07, 'triangle', 0.1); }
      } else if (v.m === 'out') { v.vv += d * 34; v.d += v.vv * Z.u * d; drive(v, v.path, v.d); if (v.d > Z.u * 1.4 && bayQ[v.b][0] === i) bayQ[v.b].shift(); if (v.d >= v.path.len) v.m = 'gone'; }
      else if (v.m === 'bay' && v.fill === L.cars[i].cap && !(v.w = (v.w ?? 0.13) - d > 0 ? v.w - d : 0)) {
        v.m = 'out'; v.b = v.b ?? bayQ.findIndex(q => q[0] === i); v.path = poly([[v.x, v.y], [v.x, Z.uy], [Z.wide ? -Z.c * 4 : W + Z.c * 4, Z.uy]]); v.d = 0; v.vv = 5; combo++; comboT = 3.2; S0.stats.streak = Math.max(S0.stats.streak, combo); honk(PENTA[Math.min(combo - 1, 10)]); burst(v.x, v.y, 12, [COL[L.cars[i].col], '#fff', '#ffc21a']); if (combo > 1) pops.push({ x: v.x, y: v.y - Z.u, t: ['Super!', 'Semma!', 'Mass!', 'Vera level!', 'Horn OK Please!'][Math.min(combo - 2, 4)], k: combo, l: 1 }); if (combo > 2) shakeT = 0.16;
      }
    });
    cows.forEach(c => { if (c.up && c.gone < 1) c.gone = Math.min(1, c.gone + d * 0.9); if (c.sh) c.sh = Math.max(0, c.sh - d * 3); });
    boardT -= d; if (board.length && boardT <= 0) { const [p, k] = board[0]; if (V[k].m === 'bay' && p === qv) { board.shift(); const q = place(0); fly.push({ x: q[0], y: q[1], k, c: L.q[p], l: 0 }); qv++; qs += 1; boardT = board.length > 8 ? 0.05 : 0.075; } }
    for (const f of fly) { f.l += d * 5; if (f.l >= 1) { const v = V[f.k]; v.fill++; v.pop = 1; tone(N(PENTA[Math.min(v.fill, 9)]), 0.07, 'triangle', 0.09); } } fly = fly.filter(f => f.l < 1); settle();
  }
  for (const f of fx) { f.x += f.vx * d; f.y += f.vy * d; f.vy += 900 * d; f.r += f.w * d; f.l -= d * f.k; } fx = fx.filter(f => f.l > 0 && f.y < H + 40); for (const p of pops) p.l -= d * 0.9; pops = pops.filter(p => p.l > 0);
}
function burst(x, y, n, c, big) { if (calm) n = Math.min(n, 6); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, q = (big ? 700 : 260) * (0.3 + Math.random()); fx.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - (big ? 500 : 160), c: c[i % c.length], r: a, w: Math.random() * 12 - 6, l: 1, k: big ? 0.45 : 1.5, z: (big ? 7 : 4) + Math.random() * 6 }); } }

// ---------- drawing ----------
const mix = (h, t, k) => { const p = x => [1, 3, 5].map(i => parseInt(x.substr(i, 2), 16)), a = p(h), b = p(t); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); };
const rnd = n => { const x = Math.sin(n * 91.7) * 43758.5453; return x - Math.floor(x); };
function lotus(c, x, y, r, a, b) { c.save(); c.translate(x, y); for (let i = 0; i < 8; i++) { c.rotate(Math.PI / 4); c.fillStyle = i % 2 ? a : b; c.beginPath(); c.ellipse(0, -r * 0.55, r * 0.24, r * 0.5, 0, 0, 7); c.fill(); } c.fillStyle = '#ffc21a'; c.beginPath(); c.arc(0, 0, r * 0.26, 0, 7); c.fill(); c.restore(); }
function glyph(c, k, r) { c.beginPath(); if (k === 0) { c.moveTo(0, -r); c.lineTo(r, r * 0.8); c.lineTo(-r, r * 0.8); } else if (k === 1) c.arc(0, 0, r * 0.9, 0, 7); else if (k === 2) c.rect(-r * 0.8, -r * 0.8, r * 1.6, r * 1.6); else if (k === 3) { c.moveTo(0, -r * 1.15); c.lineTo(r * 0.95, 0); c.lineTo(0, r * 1.15); c.lineTo(-r * 0.95, 0); } else if (k === 4) for (let i = 0; i < 10; i++) { const q = i % 2 ? r * 0.5 : r * 1.15, a = i * Math.PI / 5; c.lineTo(Math.sin(a) * q, -Math.cos(a) * q); } else { const t = r * 0.35; c.rect(-t, -r, t * 2, r * 2); c.rect(-r, -t, r * 2, t * 2); } c.closePath(); c.fill(); }
// Vehicles face up, one unit is one cell, centred on 0,0.
function vehicle(c, len, col, two, hid) {
  const b = hid ? '#6d7f8c' : COL[col], dk = mix(b, INK, 0.38), lt = mix(b, '#ffffff', 0.42), h = len - 0.14, w = 0.8, t = -h / 2;
  c.fillStyle = INK; for (const [x, y] of len === 1 ? [[-0.42, 0.12], [0.3, 0.12]] : [[-0.44, t + 0.24], [0.32, t + 0.24], [-0.44, -t - 0.5], [0.32, -t - 0.5]]) { rr(c, x, y, 0.12, 0.27, 0.04); c.fill(); }
  if (len === 1) { // auto-rickshaw
    c.fillStyle = dk; c.beginPath(); c.moveTo(-0.17, t); c.quadraticCurveTo(0, t - 0.07, 0.17, t); c.lineTo(w / 2, -0.06); c.lineTo(w / 2, -t - 0.06); c.quadraticCurveTo(0, -t + 0.05, -w / 2, -t - 0.06); c.lineTo(-w / 2, -0.06); c.fill(); c.fillStyle = b; c.beginPath(); c.moveTo(-0.13, t + 0.04); c.lineTo(0.13, t + 0.04); c.lineTo(0.34, -0.06); c.lineTo(0.34, -t - 0.1); c.lineTo(-0.34, -t - 0.1); c.lineTo(-0.34, -0.06); c.fill();
    c.fillStyle = '#cfeef5'; c.beginPath(); c.moveTo(-0.14, t + 0.16); c.lineTo(0.14, t + 0.16); c.lineTo(0.25, t + 0.32); c.lineTo(-0.25, t + 0.32); c.fill(); c.fillStyle = lt; rr(c, -0.3, t + 0.34, 0.6, 0.45, 0.1); c.fill(); c.fillStyle = '#fff3b0'; c.beginPath(); c.arc(0, t + 0.07, 0.055, 0, 7); c.fill();
  } else if (len === 2) { // family car
    c.fillStyle = dk; rr(c, -w / 2, t, w, h, [0.26, 0.26, 0.18, 0.18]); c.fill(); c.fillStyle = b; rr(c, -w / 2 + 0.05, t + 0.03, w - 0.1, h - 0.1, [0.22, 0.22, 0.14, 0.14]); c.fill(); c.fillStyle = lt; rr(c, -0.2, t + 0.08, 0.4, 0.34, 0.1); c.globalAlpha = 0.5; c.fill(); c.globalAlpha = 1;
    c.fillStyle = INK; rr(c, -0.33, t + 0.44, 0.66, h - 0.72, 0.16); c.fill(); c.fillStyle = '#cfeef5'; c.beginPath(); c.moveTo(-0.29, t + 0.5); c.quadraticCurveTo(0, t + 0.42, 0.29, t + 0.5); c.lineTo(0.24, t + 0.7); c.lineTo(-0.24, t + 0.7); c.fill(); c.fillStyle = '#9fcbd8'; c.fillRect(-0.24, -t - 0.42, 0.48, 0.1); c.fillStyle = lt; rr(c, -0.29, t + 0.7, 0.58, h - 1.16, 0.1); c.fill();
    c.fillStyle = '#fff3b0'; c.beginPath(); c.arc(-0.26, t + 0.08, 0.07, 0, 7); c.arc(0.26, t + 0.08, 0.07, 0, 7); c.fill(); c.fillStyle = '#ff6a4d'; c.fillRect(-0.33, -t - 0.09, 0.16, 0.05); c.fillRect(0.17, -t - 0.09, 0.16, 0.05); c.fillStyle = dk; c.fillRect(-0.47, t + 0.52, 0.08, 0.11); c.fillRect(0.39, t + 0.52, 0.08, 0.11);
  } else { // painted bus
    c.fillStyle = dk; rr(c, -0.42, t, 0.84, h, 0.12); c.fill(); c.fillStyle = b; rr(c, -0.38, t + 0.03, 0.76, h - 0.08, 0.1); c.fill(); c.fillStyle = '#cfeef5'; rr(c, -0.33, t + 0.08, 0.66, 0.2, 0.06); c.fill(); c.fillStyle = '#ffc21a'; c.fillRect(-0.38, t + 0.34, 0.76, 0.09); c.fillRect(-0.38, -t - 0.22, 0.76, 0.09); c.fillStyle = '#fff'; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(-0.31 + i * 0.124, t + 0.385, 0.028, 0, 7); c.arc(-0.31 + i * 0.124, -t - 0.175, 0.028, 0, 7); c.fill(); }
    c.fillStyle = lt; rr(c, -0.31, t + 0.5, 0.62, h - 0.8, 0.1); c.fill(); if (!hid) lotus(c, 0, -t - 0.66, 0.2, '#fff', b); c.fillStyle = '#fff3b0'; c.beginPath(); c.arc(-0.29, t + 0.03, 0.06, 0, 7); c.arc(0.29, t + 0.03, 0.06, 0, 7); c.fill();
  }
  const ay = len === 1 ? 0.13 : len === 2 ? 0.1 : -0.22; c.save(); c.translate(0, ay);
  if (hid) { c.restore(); c.fillStyle = '#51626f'; rr(c, -0.45, t - 0.02, 0.9, h + 0.04, 0.16); c.fill(); c.fillStyle = '#71848f'; rr(c, -0.4, t + 0.03, 0.8, h - 0.1, 0.14); c.fill(); c.strokeStyle = '#e8dcc0'; c.lineWidth = 0.05; c.beginPath(); for (let y = t + 0.3; y < -t - 0.1; y += 0.55) { c.moveTo(-0.44, y); c.quadraticCurveTo(0, y + 0.12, 0.44, y); } c.stroke(); return; }
  c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 0.055; c.lineJoin = 'round'; const z = len === 1 ? 0.19 : 0.25; c.beginPath(); if (two) { [[0, -1.35], [0.85, -0.4], [0.35, -0.4], [0.35, 0.4], [0.85, 0.4], [0, 1.35], [-0.85, 0.4], [-0.35, 0.4], [-0.35, -0.4], [-0.85, -0.4]].forEach(p => c.lineTo(p[0] * z, p[1] * z)); } else [[0, -1], [0.95, 0.1], [0.4, 0.1], [0.4, 1], [-0.4, 1], [-0.4, 0.1], [-0.95, 0.1]].forEach(p => c.lineTo(p[0] * z, p[1] * z)); c.closePath(); c.stroke(); c.fill(); c.restore();
  if (two) { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-0.12, t + 0.33); c.lineTo(0, t + 0.12); c.lineTo(0.12, t + 0.33); c.fill(); }
  if (S0.shapes) { c.fillStyle = INK; c.save(); c.translate(0, -t - (len === 1 ? 0.17 : 0.38)); c.beginPath(); c.arc(0, 0, len === 1 ? 0.13 : 0.17, 0, 7); c.fill(); c.fillStyle = '#fff'; glyph(c, col, len === 1 ? 0.075 : 0.1); c.restore(); }
}
function sprite(len, col, two, hid) { const k = len + '-' + col + two + hid; if (spr[k]) return spr[k]; const q = Z.c * dpr * 1.15, o = document.createElement('canvas'); o.width = Math.ceil(q * 1.1); o.height = Math.ceil(q * (len + 0.1)); const c = o.getContext('2d'); c.translate(o.width / 2, o.height / 2); c.scale(q, q); vehicle(c, len, col, two, hid); return spr[k] = o; }
function person(c, x, y, z, col, hid, bob) {
  c.save(); c.translate(x, y - (bob || 0)); c.scale(z, z); c.fillStyle = '#23181533'; c.beginPath(); c.ellipse(0, 0.5, 0.26, 0.08, 0, 0, 7); c.fill(); c.fillStyle = INK; c.fillRect(-0.13, 0.28, 0.1, 0.22); c.fillRect(0.03, 0.28, 0.1, 0.22); const b = hid ? '#7d8790' : COL[col]; c.fillStyle = b; c.beginPath(); c.moveTo(-0.25, 0.34); c.quadraticCurveTo(-0.26, -0.08, 0, -0.08); c.quadraticCurveTo(0.26, -0.08, 0.25, 0.34); c.fill(); c.fillStyle = mix(b, '#ffffff', 0.45); c.beginPath(); c.moveTo(-0.17, -0.02); c.lineTo(-0.05, -0.07); c.lineTo(0.23, 0.26); c.lineTo(0.2, 0.34); c.fill();
  c.fillStyle = '#9b5f3c'; c.beginPath(); c.arc(0, -0.26, 0.19, 0, 7); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(0, -0.3, 0.2, 2.9, 6.6); c.fill(); c.beginPath(); c.arc(-0.06, -0.23, 0.028, 0, 7); c.arc(0.08, -0.23, 0.028, 0, 7); c.fill();
  if (S0.shapes && !hid) { c.fillStyle = '#fff'; c.save(); c.translate(0, 0.16); glyph(c, col, 0.11); c.restore(); } if (hid) { c.fillStyle = '#3c4b57'; c.beginPath(); c.arc(0, -0.3, 0.42, Math.PI, 0); c.fill(); c.fillStyle = '#566874'; c.beginPath(); c.ellipse(0, -0.3, 0.2, 0.42, 0, Math.PI, 0); c.fill(); } c.restore();
}
function deco(c, k, x, y, r, P, i) {
  if (k === 'palm') { c.fillStyle = '#0003'; c.beginPath(); c.ellipse(x + r * 0.25, y + r * 0.3, r * 0.8, r * 0.6, 0, 0, 7); c.fill(); for (let j = 0; j < 9; j++) { const a = j * 0.698 + i; c.strokeStyle = j % 2 ? '#0f7a4d' : '#19a062'; c.lineWidth = r * 0.24; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6 - r * 0.15, x + Math.cos(a + 0.25) * r, y + Math.sin(a + 0.25) * r); c.stroke(); } c.fillStyle = '#7b4a26'; c.beginPath(); c.arc(x, y, r * 0.17, 0, 7); c.fill(); }
  else if (k === 'kolam') { c.strokeStyle = '#fff'; c.lineWidth = Math.max(1.5, r * 0.07); for (let j = 0; j < 4; j++) { c.beginPath(); c.ellipse(x, y, r, r * 0.42, j * Math.PI / 4, 0, 7); c.stroke(); } c.fillStyle = '#ffc21a'; for (let j = 0; j < 8; j++) { c.beginPath(); c.arc(x + Math.cos(j * 0.785) * r * 0.62, y + Math.sin(j * 0.785) * r * 0.62, r * 0.09, 0, 7); c.fill(); } c.beginPath(); c.arc(x, y, r * 0.16, 0, 7); c.fill(); }
  else if (k === 'bloom') { c.fillStyle = '#0003'; c.beginPath(); c.arc(x + r * 0.2, y + r * 0.25, r * 0.9, 0, 7); c.fill(); for (const [a, b, z, f] of [[0, 0, 0.9, '#d85f9f'], [-0.15, -0.15, 0.68, '#ef86bb'], [-0.25, -0.28, 0.36, '#ffb3d6']]) { c.fillStyle = f; c.beginPath(); for (let j = 0; j < 7; j++) c.arc(x + a * r + Math.cos(j * 0.9) * r * z * 0.4, y + b * r + Math.sin(j * 0.9) * r * z * 0.4, r * z * 0.55, 0, 7); c.fill(); } }
  else { c.fillStyle = '#0b2a52'; rr(c, x - r, y - r * 0.8, r * 2, r * 1.6, r * 0.12); c.fill(); c.fillStyle = '#28609f'; rr(c, x - r, y - r, r * 2, r * 1.5, r * 0.12); c.fill(); c.fillStyle = '#ffd766'; for (let j = 0; j < 6; j++) if (rnd(i * 9 + j) > 0.3) c.fillRect(x - r * 0.75 + (j % 3) * r * 0.55, y - r * 0.75 + (j > 2 ? r * 0.55 : 0), r * 0.34, r * 0.34); }
}
function paint() { // everything that never moves is drawn once
  const P = pal(); bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height; const c = bg.getContext('2d'); c.scale(dpr, dpr); c.fillStyle = P.g; c.fillRect(0, 0, W, H); const k = Z.c, u = Z.u;
  c.fillStyle = P.g2; for (let i = 0; i < 40; i++) { c.beginPath(); c.ellipse(rnd(i) * W, rnd(i + 99) * H, 20 + rnd(i + 5) * 46, 8 + rnd(i + 8) * 14, 0, 0, 7); c.fill(); }
  if (P.d === 'palm') { const y = H - (Z.wide ? 34 : 58); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W + 20; x += 20) c.lineTo(x, y - 7 + Math.sin(x / 38) * 6); c.lineTo(W, H); c.fill(); c.fillStyle = P.w; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W + 20; x += 20) c.lineTo(x, y + Math.sin(x / 38) * 6); c.lineTo(W, H); c.fill(); }
  const x0 = Z.x - k, y0 = Z.y - k, w = (L.w + 2) * k, h = (L.h + 2) * k, sp = Math.max(70, k * 1.7); let n = 0; for (let y = sp * 0.5; y < H + sp; y += sp) for (let x = sp * 0.45; x < W + sp; x += sp) { n++; const r = sp * (0.26 + rnd(n) * 0.12), X = x + (rnd(n + 7) - 0.5) * sp * 0.4, Y = y + (rnd(n + 3) - 0.5) * sp * 0.4; const m = r * 1.05; if (X + m > x0 && X - m < x0 + w && Y + m > y0 && Y - m < y0 + h) continue; if (Z.wide ? (X + m > Z.qx - 8 && X - m < Z.x && Y + m > Z.qy && Y - m < Z.my + u) : Y - m < Z.y) { if (!(Z.wide && Y + m < Z.qy)) continue; } if (Y - m < 58) continue; deco(c, P.d, X, Y, r, P, n); }
  // pavement and roads
  const px = Z.wide ? Z.qx - 8 : 0, pw = Z.wide ? Z.x - k / 2 - px : W; const PW = Z.x - k - px + 6; c.fillStyle = '#0003'; if (Z.wide) { rr(c, px, Z.qy + 4, PW, Z.my + u * 0.5 - Z.qy + 4, 14); c.fill(); }
  c.fillStyle = P.pave; if (Z.wide) { rr(c, px, Z.qy - 4, PW, Z.my + u * 0.4 - Z.qy + 4, 14); c.fill(); } else c.fillRect(0, Z.qy - 6, W, Z.my - Z.qy + 6); c.strokeStyle = '#2318151a'; c.lineWidth = 1.5; for (let x = px + u * 0.7; x < px + (Z.wide ? PW : W); x += u * 0.7) { c.beginPath(); c.moveTo(x, Z.qy - 4); c.lineTo(x, Z.uy - u * 0.4); c.stroke(); }
  c.fillStyle = P.road; c.fillRect(px, Z.uy - u * 0.42, Z.wide ? PW : W, Z.my + (Z.wide ? u * 0.45 : k / 2) - Z.uy + u * 0.42 - (Z.wide ? 0 : 2)); if (Z.wide) c.fillRect(0, Z.uy - u * 0.42, px + 2, u * 0.84), c.fillRect(px + 20, Z.my - k * 0.45, Z.x - k / 2 - px, k * 0.9);
  c.fillStyle = '#0003'; rr(c, x0, y0 + 6, w, h, k * 0.55); c.fill(); c.fillStyle = P.road; rr(c, x0, y0, w, h, k * 0.55); c.fill(); c.strokeStyle = '#ffffff8c'; c.lineWidth = Math.max(2, k * 0.05); c.setLineDash([k * 0.32, k * 0.28]); rr(c, x0 + k * 0.42, y0 + k * 0.42, w - k * 0.84, h - k * 0.84, k * 0.3); c.stroke(); c.setLineDash([]);
  // black and yellow kerb, broken so cars can cross
  const m = k * 0.11; c.fillStyle = '#ffc21a'; rr(c, Z.x - m, Z.y - m, L.w * k + m * 2, L.h * k + m * 2, m * 1.4); c.fill(); c.save(); c.clip(); c.fillStyle = INK; for (let i = -L.h - 1; i < L.w + L.h + 2; i++) for (const e of [0, 0.5]) { c.beginPath(); const X = Z.x + (i + e) * k; if (e) continue; c.moveTo(X, Z.y - m); c.lineTo(X + k * 0.5, Z.y - m); c.lineTo(X + k * 0.5 - (L.h * k + m * 2), Z.y + L.h * k + m); c.lineTo(X - (L.h * k + m * 2), Z.y + L.h * k + m); c.fill(); } c.restore();
  c.fillStyle = P.lot; c.fillRect(Z.x, Z.y, L.w * k, L.h * k); c.strokeStyle = '#ffffff38'; c.lineWidth = 1.5; for (let i = 1; i < L.w; i++) { c.beginPath(); c.moveTo(Z.x + i * k, Z.y); c.lineTo(Z.x + i * k, Z.y + L.h * k); c.stroke(); } for (let i = 1; i < L.h; i++) { c.beginPath(); c.moveTo(Z.x, Z.y + i * k); c.lineTo(Z.x + L.w * k, Z.y + i * k); c.stroke(); }
  s.bays.forEach((b, i) => { const x = bayX(i), extra = i >= J.BAYS; c.fillStyle = extra ? '#0b8f8c' : '#ffffff1f'; rr(c, x - u * 0.55, Z.by - u * 1.12, u * 1.1, u * 2.2, u * 0.16); c.fill(); c.strokeStyle = '#ffc21a'; c.lineWidth = Math.max(2, u * 0.06); c.beginPath(); c.moveTo(x - u * 0.55, Z.by - u * 1.05); c.lineTo(x - u * 0.55, Z.by + u * 1.05); c.moveTo(x + u * 0.55, Z.by - u * 1.05); c.lineTo(x + u * 0.55, Z.by + u * 1.05); c.stroke(); });
}
function place(i) { const u = Z.u, z = u * 0.6, n = Math.max(4, Math.floor((Z.qw - u * 1.25) / z)), r = i < n ? 0 : 1, x = r ? 2 * n - 1 - i : i; return [Z.qx + u * 1.15 + x * z + (r && i > 2 * n - 1 ? -99 : 0), Z.qy + (r ? u * 0.55 : u * 1.45), n]; }
function draw() {
  g.setTransform(dpr, 0, 0, dpr, 0, 0); if (!L || !bg) return; g.drawImage(bg, 0, 0, W, H); if (shakeT && !calm) g.translate((Math.random() - 0.5) * 7, (Math.random() - 0.5) * 7); const k = Z.c, u = Z.u;
  // bay warning
  const free = s.bays.filter(b => b < 0).length; if (free === 1 && !over && !J.won(L, s)) { const b = s.bays.indexOf(-1); g.globalAlpha = 0.35 + 0.35 * Math.sin(now * 7); g.fillStyle = '#e8332a'; rr(g, bayX(b) - u * 0.52, Z.by - u * 1.08, u * 1.04, u * 2.14, u * 0.14); g.fill(); g.globalAlpha = 1; }
  // queue, back to front
  const n = place(0)[2], tot = L.q.length - qv, vis = Math.min(tot, 2 * n - (tot > 2 * n ? 2 : 0));
  for (let i = vis - 1; i >= 0; i--) { const j = i + Math.min(qs, 3), a = place(Math.floor(j)), b = place(Math.ceil(j)), q = j % 1; person(g, a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, u * (i ? 0.76 : 0.92), L.q[qv + i], L.rain && i > 4, calm ? 0 : Math.abs(Math.sin(now * 3 + i)) * u * 0.03 + (i ? 0 : Math.abs(Math.sin(now * 5)) * u * 0.07)); }
  if (tot > vis) { const p = place(2 * n - 2), t = '+' + (tot - vis); g.font = `800 ${Math.max(14, u * 0.36)}px "Baloo 2",system-ui`; const w = g.measureText(t).width + 14; g.fillStyle = INK; rr(g, Z.qx + u * 0.05, p[1] - u * 0.3, w, u * 0.55, u * 0.2); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, Z.qx + u * 0.05 + w / 2, p[1]); }
  { const x = Z.qx + u * 0.4, y = Z.qy + u * 1.92; g.fillStyle = INK; g.fillRect(x - u * 0.04, y - u * 0.8, u * 0.08, u * 0.8); g.beginPath(); g.arc(x, y - u * 0.9, u * 0.34, 0, 7); g.fill(); g.fillStyle = tot ? COL[L.q[qv]] : '#fff'; g.beginPath(); g.arc(x, y - u * 0.9, u * 0.28, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x - u * 0.09, y - u * 1.05); g.lineTo(x + u * 0.14, y - u * 0.9); g.lineTo(x - u * 0.09, y - u * 0.75); g.fill(); }
  L.cows.forEach((c, i) => { const o = cows[i]; if (o.gone < 1) cow(Z.x + (c.x + 0.5) * k + (o.sh ? Math.sin(now * 60) * k * 0.05 : 0), Z.y + (c.y + 0.5) * k, k, o.gone, Math.max(0, c.n - s.sent)); });
  const car = (i) => {
    const c = L.cars[i], v = V[i]; if (v.m === 'gone' || v.in <= 0) return; const e = v.in < 1 ? 1 - (1 - v.in) ** 3 : 1, o = sprite(c.len, c.col, c.flip, !v.seen), sc = v.sc * (v.in < 1 ? 1.35 - 0.35 * e : 1) * (1 + (v.pop || 0) * 0.07), w = o.width / dpr / 1.15, h = o.height / dpr / 1.15, d = J.dirOf(c, s.sent);
    let x = v.x, y = v.y; if (v.off) { x += [0, 1, 0, -1][d] * v.off; y += [-1, 0, 1, 0][d] * v.off; } if (v.sh) { const q = Math.sin(now * 55) * v.sh * k * 0.07; x += q; } if (hintId === i) { g.strokeStyle = '#fff'; g.lineWidth = 5; const q = k * (0.08 + 0.07 * Math.sin(now * 8)); g.save(); g.translate(x, y); g.rotate(v.a); rr(g, -k * 0.5 - q, -k * c.len / 2 - q, k + q * 2, k * c.len + q * 2, k * 0.22); g.stroke(); g.restore(); }
    if (sel === i) { g.strokeStyle = '#ffc21a'; g.lineWidth = 4; g.save(); g.translate(x, y); g.rotate(v.a); rr(g, -k * 0.5, -k * c.len / 2, k, k * c.len, k * 0.2); g.stroke(); g.restore(); }
    g.globalAlpha = e; g.save(); g.translate(x + k * 0.05, y + k * 0.1 + (1 - e) * k * 0.6); g.rotate(v.a); g.fillStyle = '#23181545'; rr(g, -0.42 * k * sc, -(c.len / 2 - 0.06) * k * sc, 0.84 * k * sc, (c.len - 0.12) * k * sc, k * 0.2 * sc); g.fill(); g.restore();
    g.save(); g.translate(x, y - (1 - e) * k); g.rotate(v.a); const f = Math.abs(v.f) < 0.12 ? 0.12 : v.f; g.scale(sc, sc * f); g.drawImage(o, -w / 2, -h / 2, w, h); g.restore();
    if (v.tarp > 0) { g.globalAlpha = v.tarp; g.save(); g.translate(x, y - (1 - v.tarp) * k * 1.3); g.rotate(v.a + (1 - v.tarp) * 0.8); const q = sprite(c.len, c.col, c.flip, true); g.scale(1 + (1 - v.tarp) * 0.4, 1 + (1 - v.tarp) * 0.4); g.drawImage(q, -w / 2, -h / 2, w, h); g.restore(); } g.globalAlpha = 1;
    if (!v.seen) { g.fillStyle = '#ffc21a'; g.font = `800 ${k * 0.62}px "Baloo 2",system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', x, y + k * 0.04); }
    if (v.m === 'bay') { const t = v.fill + '/' + c.cap, z = Math.max(14, u * 0.34); g.font = `800 ${z}px "Baloo 2",system-ui`; g.fillStyle = INK; rr(g, x - z * 1.05, Z.by + u * 0.62, z * 2.1, z * 1.25, z * 0.4); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, Z.by + u * 0.62 + z * 0.68); }
  };
  V.forEach((v, i) => (v.m === 'lot' && !v.bump) && car(i)); V.forEach((v, i) => (v.m === 'lot' && v.bump) && car(i)); V.forEach((v, i) => v.m === 'bay' && car(i)); V.forEach((v, i) => (v.m === 'go' || v.m === 'out') && car(i));
  for (const f of fly) { const v = V[f.k], x = f.x + (v.x - f.x) * f.l, y = f.y + (v.y - f.y) * f.l - Math.sin(f.l * Math.PI) * u * 0.9; person(g, x, y, u * 0.85 * (1 - f.l * 0.35), f.c); }
  if (cur === 1 && alive() && now - lastTap > 0.8 || (cur < 4 && alive() && now - lastTap > 7)) { const G = J.grid(L, s), c = L.cars.find(c => c.col === L.q[s.qi] && J.canGo(L, s, c.id, G)); if (c && !busy()) hand(V[c.id].x, V[c.id].y); }
  if (L.rain && !calm) { g.strokeStyle = '#dff3ff70'; g.lineWidth = 1.6; g.beginPath(); for (let i = 0; i < 70; i++) { const x = (rnd(i) * (W + 80) - now * 60) % (W + 80), y = (rnd(i + 40) * H + now * (620 + rnd(i) * 260)) % (H + 40) - 20; g.moveTo((x + W + 80) % (W + 80), y); g.lineTo((x + W + 80) % (W + 80) - 4, y + 17); } g.stroke(); }
  for (const f of fx) { g.globalAlpha = Math.min(1, f.l * 2); g.save(); g.translate(f.x, f.y); g.rotate(f.r); g.fillStyle = f.c; rr(g, -f.z / 2, -f.z / 2, f.z, f.z * 0.7, 2); g.fill(); g.restore(); } g.globalAlpha = 1;
  for (const p of pops) { const e = Math.min(1, (1 - p.l) * 7), z = Math.min(46, W * 0.095) * (0.5 + 0.5 * e); g.font = `800 ${z}px "Baloo 2",system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = Math.min(1, p.l * 3); const w = g.measureText(p.t).width / 2 + 10, x = Math.max(w, Math.min(W - w, p.x)), y = Z.by + u * 1.9 - (1 - p.l) * u * 1.4; g.lineJoin = 'round'; g.lineWidth = z * 0.24; g.strokeStyle = INK; g.strokeText(p.t, x, y); g.fillStyle = '#ffc21a'; g.fillText(p.t, x, y); g.globalAlpha = 1; }
}
function cow(x, y, k, go, n) {
  g.save(); g.translate(x + go * go * W * 0.55, y - Math.abs(Math.sin(go * 22)) * k * 0.12); g.scale(k, k); g.globalAlpha = 1 - Math.max(0, go - 0.75) * 4; g.fillStyle = '#23181540'; g.beginPath(); g.ellipse(0.04, 0.12, 0.44, 0.32, 0, 0, 7); g.fill();
  g.fillStyle = '#e9ddcb'; g.beginPath(); g.ellipse(-0.06, 0.06, 0.4, 0.3, 0, 0, 7); g.fill(); g.fillStyle = '#fffaf0'; g.beginPath(); g.ellipse(-0.06, 0.01, 0.38, 0.27, 0, 0, 7); g.fill(); g.fillStyle = '#8a5a3c'; g.beginPath(); g.ellipse(-0.22, -0.02, 0.12, 0.09, 0.4, 0, 7); g.ellipse(0, 0.14, 0.1, 0.07, -0.3, 0, 7); g.fill();
  g.strokeStyle = '#1f6fe0'; g.lineWidth = 0.07; g.lineCap = 'round'; g.beginPath(); g.moveTo(0.16, -0.24); g.quadraticCurveTo(0.08, -0.42, 0.2, -0.45); g.stroke(); g.strokeStyle = '#e8332a'; g.beginPath(); g.moveTo(0.38, -0.24); g.quadraticCurveTo(0.48, -0.42, 0.36, -0.45); g.stroke(); g.fillStyle = '#fffaf0'; g.beginPath(); g.ellipse(0.27, -0.12, 0.17, 0.2, 0, 0, 7); g.fill(); g.fillStyle = '#e8a7a0'; g.beginPath(); g.ellipse(0.27, 0, 0.12, 0.08, 0, 0, 7); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(0.2, -0.15, 0.028, 0, 7); g.arc(0.34, -0.15, 0.028, 0, 7); g.fill(); g.fillStyle = '#ff8a1e'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(0.1 - i * 0.02, -0.1 + i * 0.08, 0.045, 0, 7); g.fill(); }
  if (n) { g.fillStyle = '#e8332a'; g.beginPath(); g.arc(-0.3, 0.27, 0.21, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '800 .34px "Baloo 2",system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(-0.3, 0.29); g.scale(0.02, 0.02); g.font = '800 16px "Baloo 2",system-ui'; g.fillText(n, 0, 0); g.restore(); } g.restore(); g.globalAlpha = 1;
}
function hand(x, y) { const q = Math.abs(Math.sin(now * 4)) * 10, z = Math.max(1, Z.c / 46); g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, Z.c * (0.35 + q / 40), 0, 7); g.stroke(); g.save(); g.translate(x + 2 + q * 0.5, y + 4 + q); g.scale(z, z); g.rotate(-0.35); g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 2.6; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-5, 4); g.arc(0, 4, 5, Math.PI, 0); g.lineTo(5, 18); g.lineTo(18, 21); g.quadraticCurveTo(23, 24, 20, 34); g.lineTo(16, 44); g.lineTo(-3, 44); g.lineTo(-13, 30); g.quadraticCurveTo(-12, 23, -5, 27); g.closePath(); g.fill(); g.stroke(); g.restore(); }

// ---------- screens ----------
const click = (i, f) => $(i)?.addEventListener('click', f), STAR = '<path d="M12 2.300l2.900 6.100 6.700.900-4.900 4.600 1.200 6.700L12 17.300l-5.900 3.300 1.200-6.700L2.400 9.300l6.700-.900z"/>';
function sheet(h, wide) { const c = $('card'); c.className = wide ? 'wide' : ''; c.innerHTML = h; c.style.animation = 'none'; void c.offsetWidth; c.style.animation = ''; $('sheet').hidden = false; $('sheet').scrollTop = 0; tip(''); setTimeout(() => c.querySelector('.go')?.focus({ preventScroll: true }), 80); }
const road = n => { const k = (n - 1) % 10, c = cityOf(n); return `<div class="road" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => `<u class="${i <= k ? 'on' : i === k + 1 ? 'now' : ''}"></u>`).join('')}</div><p>${k === 9 ? `${CITY[c].n} done.` : `${9 - k} more to finish ${CITY[c].n}`}</p>`; };
function win() {
  const st = helps ? helps < 3 ? 2 : 1 : 3, n = cur, k = (n - 1) % 10, c = cityOf(n), best = S0.stars[n] || 0; S0.stars[n] = Math.max(best, st); S0.top = Math.max(S0.top, n + 1); S0.stats.wins++; S0.stats.secs = Math.round(S0.stats.secs); S0.run = null; save(); window.CLOUD?.played({ level: n, won: true, stars: st, seconds: Math.round(secs), moves: moves.length, helps }); const boss = k === 9, nc = cityOf(n + 1);
  for (let i = 0; i < 4; i++) setTimeout(() => burst(W * (0.15 + 0.23 * i), H * 0.55, 34, ['#ff8a1e', '#ffc21a', '#e8332a', '#12a150', '#fff'], true), i * 130); [0, 4, 7, 12, 7, 12, 16].forEach((x, i) => { tone(N(x), 0.2, 'square', 0.05, 0, i * 0.1); tone(N(x - 12), 0.2, 'triangle', 0.12, 0, i * 0.1); }); [0, 0.2, 0.3, 0.5, 0.6].forEach(d => tone(120, 0.14, 'sine', 0.25, 48, d));
  const head = boss ? n > 60 ? 'Jam cleared!' : CITY[c].n + ' cleared!' : st === 3 ? ['Super!', 'Semma!', 'Mass!', 'Vera level!'][n % 4] : 'Road clear!';
  const next = boss && n < 60 ? `<div class="new">New horn: ${HORN[Math.min(5, c + 1)][0]}. Next stop, ${CITY[nc].n}: ${CITY[nc].t.toLowerCase()}.</div>` : n === 60 ? '<div class="new">You cleared all six cities. Endless mode is open.</div>' : k === 8 ? '<div class="new">Next is rush hour, the biggest jam in the city.</div>' : '';
  if (boss && n <= 60) { S0.horn = Math.min(5, c + 1); save(); }
  setTimeout(() => { if (mode !== 'play' || cur !== n) return; for (let i = 0; i < st; i++) tone(N(12 + i * 4), 0.25, 'triangle', 0.14, 0, 0.25 + i * 0.22); sheet(`<h2>${head}</h2><div class="stars" role="img" aria-label="${st} of 3 stars">${[0, 1, 2].map(i => `<svg viewBox="0 0 24 24" class="${i < st ? 'on' : ''}">${STAR}</svg>`).join('')}</div>${st < 3 ? '<p>Clear it with no help for 3 stars.</p>' : ''}${road(n)}${next}<button class="go pu" id="nx">Level ${n + 1}</button><div class="row"><button class="alt" id="rp">Play again</button><button class="alt" id="mp">All levels</button></div>`); click('nx', () => load(n + 1)); click('rp', () => load(n)); click('mp', map); }, calm ? 300 : 1050);
}
function lose(h, t) {
  S0.stats.losses++; save(); window.CLOUD?.played({ level: cur, won: false, stars: 0, seconds: Math.round(secs), moves: moves.length, helps });
  tone(300, 0.5, 'sawtooth', 0.1, 80); const left0 = L.cars.filter(c => !s.st[c.id]).length, near = left0 <= L.cars.length * 0.3;
  setTimeout(() => { if (mode !== 'play' || !over) return; sheet(`<h2>${h}</h2><p>${near ? `So close. Only ${left0} ${left0 === 1 ? 'car' : 'cars'} left.` : t}</p>${left.bay && J.stuck(s) ? '<button class="go" id="eb">Open an extra bay</button>' : left.undo && hist.length ? '<button class="go" id="un">Undo last car</button>' : '<button class="go" id="ra">Try again</button>'}<div class="row">${left.bay && J.stuck(s) && left.undo ? '<button class="alt" id="un">Undo last car</button>' : ''}${left.undo && hist.length || left.bay && J.stuck(s) ? '<button class="alt" id="ra">Try again</button>' : ''}</div>`); click('eb', addBay); click('un', undo); click('ra', () => load(cur)); }, 450);
}
function arrive(c) { S0.met.push(c); save(); const C = CITY[c]; sheet(`<h2>${C.n}</h2><p>${C.t}</p><div class="new"><b>New here:</b> ${C.new}</div><button class="go" id="ok">Let's go</button>`); click('ok', () => { $('sheet').hidden = true; lastTap = now; }); }
function map() {
  const was = mode, tot = Object.entries(S0.stars).reduce((a, [k, v]) => a + (+k <= 60 ? v : 0), 0), dots = n => `<s>${[1, 2, 3].map(i => `<u class="${(S0.stars[n] || 0) >= i ? 'on' : ''}"></u>`).join('')}</s>`;
  sheet(`<button class="ic x" id="cl" aria-label="Close"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button><h2>All levels</h2><p>${tot} of 180 stars</p>${CITY.map((c, i) => `<div class="city"><h3>${c.n}<span>${Array.from({ length: 10 }, (_, k) => S0.stars[i * 10 + k + 1] || 0).reduce((a, b) => a + b, 0)}/30</span></h3><div class="lv">${Array.from({ length: 10 }, (_, k) => i * 10 + k + 1).map(n => `<button data-n="${n}" class="${n === S0.top ? 'cur' : ''}" ${n > S0.top ? 'disabled' : ''} aria-label="Level ${n}">${n}${n < S0.top ? dots(n) : ''}</button>`).join('')}</div></div>`).join('')}
  ${window.CLOUD ? '<div class="row"><button class="alt" id="acc"></button></div>' : ''}${S0.top > 60 ? `<button class="go" data-n="${S0.top}">Endless: level ${S0.top}</button>` : ''}<div class="city"><h3>Your horn</h3><div class="row" style="margin-top:0">${HORN.map((h, i) => `<button class="alt" data-h="${i}" ${i * 10 >= S0.top ? 'disabled style="opacity:.45"' : ''}>${h[0]}</button>`).join('')}</div></div><div class="city"><h3>Colour help</h3><button class="alt" id="shp" style="width:100%"></button></div>`, true);
  const hs = () => { $('card').querySelectorAll('[data-h]').forEach(b => b.style.background = +b.dataset.h === S0.horn ? 'var(--sun)' : ''); $('shp').textContent = S0.shapes ? 'Shapes on cars and people: on' : 'Shapes on cars and people: off'; }; hs();
  if ($('acc')) { $('acc').textContent = CLOUD.label(); click('acc', () => CLOUD.open()); } click('cl', () => { $('sheet').hidden = true; if (over && was === 'play') load(cur); }); $('card').querySelectorAll('[data-n]').forEach(b => b.addEventListener('click', () => { wake(); load(+b.dataset.n, true); })); $('card').querySelectorAll('[data-h]').forEach(b => b.addEventListener('click', () => { S0.horn = +b.dataset.h; save(); wake(); honk(); hs(); })); click('shp', () => { S0.shapes = !S0.shapes; spr = {}; save(); hs(); });
}
const sIcon = () => document.querySelectorAll('.snd').forEach(b => { b.innerHTML = `<svg class="i" viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/>${S0.sound ? '<path d="M17 9a4 4 0 0 1 0 6"/>' : '<path d="M17 9l5 6M22 9l-5 6"/>'}</svg>`; b.setAttribute('aria-label', S0.sound ? 'Mute sound' : 'Turn sound on'); });
document.querySelectorAll('.snd').forEach(b => b.addEventListener('click', () => { S0.sound = !S0.sound; save(); sIcon(); wake(); if (S0.sound) honk(); }));
document.querySelectorAll('[data-a=map]').forEach(b => b.addEventListener('click', map));
click('play', () => { wake(); honk(); const go = () => load(S0.run ? S0.run.n : S0.top, true); if (window.CLOUD?.ask(go)) return; go(); }); click('again', () => load(cur)); click('undo', undo); click('hint', hint); click('bay', addBay);
const label = () => { const n = S0.run ? S0.run.n : S0.top; $('play').textContent = n > 1 || S0.run ? 'Continue level ' + n : 'Play'; };

// ---------- input ----------
cv.addEventListener('pointerdown', e => {
  if (!alive()) return; const x = (e.clientX - Z.x) / Z.c, y = (e.clientY - Z.y) / Z.c; let b = -1, bd = 0.75; sel = -1;
  L.cars.forEach((c, i) => { if (s.st[i]) return; const w = c.ax ? c.len : 1, h = c.ax ? 1 : c.len, d = Math.hypot(Math.max(c.x - x, 0, x - c.x - w), Math.max(c.y - y, 0, y - c.y - h)); if (d < bd) { bd = d; b = i; } }); if (b >= 0) tap(b);
});
addEventListener('keydown', e => {
  if (!alive() || e.ctrlKey || e.metaKey || e.target.closest?.('button')) return; const A = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.code]; if (e.code === 'KeyU') return undo(); if (e.code === 'KeyH') return hint();
  if (A) { e.preventDefault(); const o = L.cars.filter(c => !s.st[c.id]); if (!o.length) return; if (sel < 0 || s.st[sel]) { sel = o[0].id; return; } const m = V[sel]; let b = -1, bd = 1e9; for (const c of o) { const v = V[c.id], dx = v.x - m.x, dy = v.y - m.y, f = dx * A[0] + dy * A[1], t = Math.abs(dx * A[1] + dy * A[0]); if (f > 4 && f + t * 2 < bd) { bd = f + t * 2; b = c.id; } } if (b >= 0) sel = b; }
  else if ((e.code === 'Enter' || e.code === 'Space') && sel >= 0) { e.preventDefault(); tap(sel); }
});
addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('touchmove', e => { if (!e.target.closest?.('#sheet')) e.preventDefault(); }, { passive: false });
addEventListener('pointerdown', () => ac && wake(), true); document.addEventListener('visibilitychange', () => { if (document.hidden) { if (alive() && moves.length) mark(); ac?.suspend?.(); } });
addEventListener('resize', () => { if (!L) return layout(); layout(); reset(false); });
document.fonts?.ready.then(() => { spr = {}; });

// ---------- the painted truck on the title screen ----------
{
  const pet = (x, y, r, a, b) => Array.from({ length: 8 }, (_, i) => `<ellipse cx="${x}" cy="${y - r * 0.58}" rx="${r * 0.25}" ry="${r * 0.48}" fill="${i % 2 ? a : b}" transform="rotate(${i * 45} ${x} ${y})"/>`).join('') + `<circle cx="${x}" cy="${y}" r="${r * 0.27}" fill="#ffc21a"/>`;
  const tx = (t, x, y, z, w, f) => `<text x="${x}" y="${y}" font-family="'Baloo 2',ui-rounded,system-ui,sans-serif" font-weight="800" font-size="${z}" text-anchor="middle" textLength="${w}" lengthAdjust="spacingAndGlyphs" fill="${INK}" stroke="${INK}" stroke-width="16" stroke-linejoin="round" transform="translate(5 7)">${t}</text><text x="${x}" y="${y}" font-family="'Baloo 2',ui-rounded,system-ui,sans-serif" font-weight="800" font-size="${z}" text-anchor="middle" textLength="${w}" lengthAdjust="spacingAndGlyphs" fill="${f}" stroke="${INK}" stroke-width="7" paint-order="stroke" stroke-linejoin="round">${t}</text>`;
  const eye = x => `<path d="M${x - 58} 128Q${x} 78 ${x + 58} 128Q${x} 168 ${x - 58} 128Z" fill="#fff8e6" stroke="${INK}" stroke-width="6"/><circle cx="${x}" cy="126" r="21" fill="#1f6fe0"/><circle cx="${x}" cy="126" r="11" fill="${INK}"/><circle cx="${x + 7}" cy="118" r="5" fill="#fff"/><path d="M${x - 62} 100Q${x} 52 ${x + 62} 100" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>`;
  $('art').innerHTML = `<ellipse cx="300" cy="686" rx="290" ry="16" fill="#0005"/><rect x="62" y="560" width="92" height="124" rx="22" fill="${INK}"/><rect x="446" y="560" width="92" height="124" rx="22" fill="${INK}"/><rect x="78" y="560" width="14" height="122" fill="#51443f"/><rect x="508" y="560" width="14" height="122" fill="#51443f"/>
  <path d="M30 60Q300 -26 570 60V560H30Z" fill="#7d120c"/><path d="M30 52Q300 -34 570 52V500H30Z" fill="#d8261c"/><path d="M30 52Q300 -34 570 52V76Q300 -10 30 76Z" fill="#ffc21a"/><rect x="30" y="66" width="26" height="434" fill="#12a150"/><rect x="544" y="66" width="26" height="434" fill="#12a150"/>${Array.from({ length: 11 }, (_, i) => `<path d="M43 ${86 + i * 38}l10 14-10 14-10-14zM557 ${86 + i * 38}l10 14-10 14-10-14z" fill="#ffc21a"/>`).join('')}
  ${eye(160)}${eye(440)}${pet(300, 106, 54, '#ff70b4', '#fff8e6')}${tx('HORN', 300, 284, 158, 400, '#ffc21a')}${tx('OK', 300, 389, 142, 176, '#fff8e6')}${pet(132, 352, 48, '#fff8e6', '#ff70b4')}${pet(468, 352, 48, '#fff8e6', '#ff70b4')}${tx('PLEASE', 300, 484, 126, 430, '#ffc21a')}
  <rect x="18" y="500" width="564" height="112" rx="12" fill="#1f6fe0"/><rect x="18" y="500" width="564" height="13" fill="#ffc21a"/>${Array.from({ length: 19 }, (_, i) => `<circle cx="${39 + i * 29}" cy="506.500" r="4.500" fill="#d8261c"/>`).join('')}<circle cx="82" cy="562" r="27" fill="${INK}"/><circle class="lamp" cx="82" cy="562" r="20" fill="#ff5a1f"/><circle cx="518" cy="562" r="27" fill="${INK}"/><circle class="lamp" cx="518" cy="562" r="20" fill="#ff5a1f"/>
  ${[36, 122, 478, 564].map(x => `<g class="tas"><path d="M${x} 606v14" stroke="#ffc21a" stroke-width="5"/><path d="M${x - 9} 620h18l5 40h-28z" fill="${INK}"/><rect x="${x - 10}" y="617" width="20" height="8" rx="3" fill="#e8332a"/></g>`).join('')}`;
}
// ---------- main loop ----------
let last = 0; const loop = t => { const d = Math.min(0.05, (t - last) / 1000 || 0); last = t; if (mode === 'play') { step(d); draw(); beat(); } requestAnimationFrame(loop); };
sIcon(); label(); layout();
requestAnimationFrame(loop);
// What cloud.js may use.
window.CLOUD?.start({
  get: () => S0, blank, fit, sheet, playing: () => mode === 'play',
  set: (o, reload) => { S0 = fit(o) || blank(); keep(); label(); sIcon(); if (reload && mode === 'play') load(S0.run ? S0.run.n : S0.top, true); }
});
}
