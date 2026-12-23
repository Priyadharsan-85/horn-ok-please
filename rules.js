// Horn OK Please: puzzle rules and level maker. No drawing in here, so it also runs in Node.
(function (root) {
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0], BAYS = 5, CAP = [0, 2, 4, 6];
  function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // What each level is made of. Difficulty climbs inside a city, peaks at its 10th level, then eases off in the next.
  function plan(n) {
    if (n > 60) { const k = (n - 61) % 10; return { w: 7 + (k > 3), h: 8 + (k > 6), col: 5 + (k > 2), fill: 0.74 + k * 0.012, win: k > 4 ? 4 : 3, myst: 2 + (k % 4), rain: k % 3 === 1, cows: 1 + k % 3, flip: 1 + k % 4, goal: k === 9 ? 0.03 : 0.3 - k * 0.025 }; }
    const c = Math.floor((n - 1) / 10), k = (n - 1) % 10, boss = k === 9;
    const p = { w: 0, h: 0, col: 0, fill: 0, win: 2, myst: 0, rain: false, cows: 0, flip: 0, goal: 0, boss };
    if (c === 0) {
      [p.w, p.h, p.col, p.fill, p.win, p.goal] = [[4, 4, 2, .45, 1, 1], [4, 5, 2, .6, 1, 1], [4, 5, 3, .65, 2, .95], [5, 5, 3, .65, 2, .9], [5, 6, 3, .7, 2, .85], [5, 6, 4, .7, 2, .7], [5, 6, 4, .72, 3, .55], [5, 7, 4, .72, 3, .5], [6, 6, 4, .74, 3, .4], [6, 7, 5, .76, 3, .2]][k];
      return p;
    }
    p.w = Math.min(8, 5 + (c > 0) + (k > 4) + (c > 2 && k > 6 ? 1 : 0) + (boss && c > 1 ? 1 : 0)); p.h = Math.min(9, p.w + (k > 2));
    p.col = Math.min(6, 4 + (k > 2) + (c > 1 && k > 5) + (c > 3 ? 1 : 0)); p.fill = 0.68 + k * 0.01; p.win = k < 2 ? 2 : k > 6 && c > 1 ? 4 : 3;
    p.goal = Math.max(0.02, boss ? 0.07 - c * 0.01 : (0.75 - c * 0.05) * (1 - k * 0.085));
    const own = 1 + Math.ceil(k / 3);
    if (c === 1) p.myst = own; if (c === 2) { p.rain = true; p.myst = k > 5 ? 2 : 0; }
    if (c === 3) { p.cows = Math.min(3, 1 + (k >> 2)); p.myst = k > 5 ? 2 : 0; }
    if (c === 4) { p.flip = own + 1; p.cows = k > 6 ? 1 : 0; }
    if (c === 5) { p.myst = k % 2 ? 3 : 0; p.rain = k % 3 === 2; p.cows = k > 1 ? 1 + (k > 6) : 0; p.flip = k > 3 ? 2 + (k > 7) : 0; }
    return p;
  }

  const cellsOf = c => { const a = []; for (let i = 0; i < c.len; i++) a.push(c.ax ? [c.x + i, c.y] : [c.x, c.y + i]); return a; };
  const dirOf = (c, sent) => c.flip && sent % 2 ? (c.dir + 2) % 4 : c.dir;
  function lane(L, c, d) { // cells between the nose and the edge of the lot
    const a = [], f = (d === 1 || d === 2) ? c.len - 1 : 0; let x = c.x + (c.ax ? f : 0) + DX[d], y = c.y + (c.ax ? 0 : f) + DY[d];
    while (x >= 0 && y >= 0 && x < L.w && y < L.h) { a.push(y * L.w + x); x += DX[d]; y += DY[d]; } return a;
  }

  function make(n, seed) {
    const p = plan(n), r = rng(seed * 7919 + n * 104729), L = { n, w: p.w, h: p.h, rain: p.rain, boss: !!p.boss, cars: [], cows: [], q: [] }, occ = new Int8Array(p.w * p.h), pick = a => a[Math.floor(r() * a.length)];
    // Place cars in reverse: each new car has a clear way out past the ones already there, so taking them out newest first always works.
    let used = 0, tries = 0; const goal = p.fill * p.w * p.h, put = [];
    while (used < goal && tries++ < 400) {
      let best = null, bs = -1;
      for (let t = 0; t < 14; t++) {
        const u = r(), len = n < 3 ? 2 : u < 0.2 ? 1 : u < (n < 6 ? 1 : 0.8) ? 2 : 3, dir = Math.floor(r() * 4), ax = dir % 2, W = p.w - (ax ? len : 1), H = p.h - (ax ? 1 : len);
        if (W < 0 || H < 0) continue; const c = { x: Math.floor(r() * (W + 1)), y: Math.floor(r() * (H + 1)), len, dir, ax }, cs = cellsOf(c).map(([x, y]) => y * p.w + x);
        if (cs.some(i => occ[i]) || lane(p, c, dir).some(i => occ[i])) continue;
        let sc = r() * 1.5; for (const o of put) if (o.lane.some(i => cs.includes(i))) sc++; if (sc > bs) { bs = sc; best = { c, cs }; }
      }
      if (!best) continue; best.c.lane = lane(p, best.c, best.c.dir); put.push(best.c); best.cs.forEach(i => occ[i] = 1); used += best.c.len;
    }
    // One order that clears the lot. The queue is written to suit it.
    const left = put.slice(), ord = [];
    while (left.length) { const o = new Set(); left.forEach(c => cellsOf(c).forEach(([x, y]) => o.add(y * p.w + x))); const c = pick(left.filter(c => !c.lane.some(i => o.has(i)))); ord.push(c); left.splice(left.indexOf(c), 1); }
    if (ord.length < 3) return null;
    ord.forEach((c, i) => { c.col = i < p.col ? i : Math.floor(r() * p.col); c.cap = CAP[c.len]; });
    for (let i = ord.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ord[i].col, ord[j].col] = [ord[j].col, ord[i].col]; }
    const some = (k, ok) => { const a = ord.map((c, i) => i).filter(ok); for (; k-- > 0 && a.length;) { const i = a.splice(Math.floor(r() * a.length), 1)[0]; yield_(i); } }; let yield_;
    yield_ = i => { ord[i].flip = true; if (i % 2) ord[i].dir = (ord[i].dir + 2) % 4; }; some(p.flip, i => i > 0 && ord[i].len > 1);
    const first = new Set(); yield_ = i => { ord[i].myst = true; }; ord.forEach((c, i) => { if (!c.lane.some(k => occ[k])) first.add(i); }); some(p.myst, i => !first.has(i) && !ord[i].flip);
    for (let k = 0; k < p.cows; k++) { // a cow blocks its cell until a number of cars have left
      const o = []; for (let i = 0; i < occ.length; i++) if (!occ[i]) { const m = Math.min(...ord.map((c, j) => c.lane.includes(i) ? j : 99)); if (m >= 3 && m < 99) o.push([i, m]); }
      if (!o.length) return null; const [i, m] = pick(o); occ[i] = 1; L.cows.push({ x: i % p.w, y: Math.floor(i / p.w), n: Math.max(2, m - Math.floor(r() * 3)) });
    }
    const act = [], wait = ord.map(c => ({ c: c.col, k: c.cap }));
    while (act.length || wait.length) { while (act.length < p.win && wait.length) act.push(wait.shift()); const a = pick(act); let k = Math.min(a.k, 1 + Math.floor(r() * 3)); a.k -= k; while (k--) L.q.push(a.c); if (!a.k) act.splice(act.indexOf(a), 1); }
    L.cars = ord.map((c, i) => ({ id: i, x: c.x, y: c.y, len: c.len, ax: c.ax, dir: c.dir, col: c.col, cap: c.cap, flip: !!c.flip, myst: !!c.myst }));
    // Play that order through the real rules. Reject the level if it ever jams.
    const s = start(L); for (const c of L.cars) { if (!canGo(L, s, c.id) || !send(L, s, c.id) || stuck(s)) return null; } if (!won(L, s)) return null;
    const mix = L.cars.map((c, i) => [r(), c]).sort((a, b) => a[0] - b[0]).map(a => a[1]); mix.forEach((c, i) => c.id = i); L.cars = mix; return L;
  }

  // ---------- play state ----------
  const start = L => ({ st: L.cars.map(() => 0), fill: L.cars.map(() => 0), bays: Array(BAYS).fill(-1), arr: [], qi: 0, sent: 0 });
  const copy = s => ({ st: s.st.slice(), fill: s.fill.slice(), bays: s.bays.slice(), arr: s.arr.slice(), qi: s.qi, sent: s.sent });
  function grid(L, s) { const g = new Int16Array(L.w * L.h).fill(-1); for (const c of L.cars) if (!s.st[c.id]) for (let i = 0; i < c.len; i++) g[c.ax ? c.y * L.w + c.x + i : (c.y + i) * L.w + c.x] = c.id; L.cows.forEach((k, i) => { if (s.sent < k.n) g[k.y * L.w + k.x] = 1000 + i; }); return g; }
  // First thing in the way: {free, steps, hit}. hit is a car id, or 1000 + cow number.
  function look(L, s, id, g) { g = g || grid(L, s); const c = L.cars[id], a = lane(L, c, dirOf(c, s.sent)); for (let i = 0; i < a.length; i++) if (g[a[i]] >= 0) return { free: false, steps: i, hit: g[a[i]] }; return { free: true, steps: a.length, hit: -1 }; }
  const canGo = (L, s, id, g) => !s.st[id] && s.bays.includes(-1) && look(L, s, id, g).free;
  // Sends a car to a bay, then boards everyone who can board. Returns who boarded what.
  function send(L, s, id) {
    const b = s.bays.indexOf(-1); if (b < 0) return null; s.bays[b] = id; s.st[id] = 1; s.arr.push(id); s.sent++; const on = [];
    while (s.qi < L.q.length) { const k = s.arr.find(i => L.cars[i].col === L.q[s.qi]); if (k === undefined) break; on.push([s.qi, k]); s.qi++; if (++s.fill[k] === L.cars[k].cap) { s.st[k] = 2; s.arr.splice(s.arr.indexOf(k), 1); s.bays[s.bays.indexOf(k)] = -1; } }
    return { bay: b, on };
  }
  const stuck = s => !s.bays.includes(-1), won = (L, s) => s.qi === L.q.length;

  // A player who mostly likes matching the front of the queue. Used to grade levels and to find hints.
  function playout(L, s, r, care) {
    let first = -1; for (;;) {
      if (won(L, s)) return { ok: true, first }; if (stuck(s)) return { ok: false }; const g = grid(L, s), go = L.cars.filter(c => canGo(L, s, c.id, g)); if (!go.length) return { ok: false };
      const near = L.q.slice(s.qi, s.qi + 9), m = go.filter(c => c.col === near[0]), m2 = go.filter(c => near.includes(c.col)), a = m.length && r() < care ? m : m2.length && r() < care ? m2 : go, c = a[Math.floor(r() * a.length)]; if (first < 0) first = c.id; send(L, s, c.id);
    }
  }
  function rate(L, k, care) { const r = rng(99); let w = 0; for (let i = 0; i < k; i++) if (playout(L, start(L), r, care || 0.85).ok) w++; return w / k; }
  function hint(L, s, ms) { const r = rng(s.sent * 31 + 7), t = Date.now(); do for (let i = 0; i < 20; i++) { const p = playout(L, copy(s), r, 0.5 + r() * 0.45); if (p.ok) return p.first; } while (Date.now() - t < (ms || 700)); return -1; }

  const SEEDS = [1, 1, 1, 28, 17, 20, 42, 9, 20, 18, 10, 15, 18, 33, 33, 9, 29, 27, 24, 8, 20, 41, 20, 5, 30, 39, 22, 37, 27, 44, 34, 19, 19, 10, 32, 2, 28, 41, 42, 45, 1, 16, 2, 44, 28, 15, 43, 14, 3, 28, 3, 29, 1, 20, 5, 30, 35, 30, 21, 22];
  function level(n) { if (SEEDS[n - 1]) return make(n, SEEDS[n - 1]); const g = plan(n).goal; let best = null, bd = 9; for (let i = 1, ok = 0; i < 200 && ok < 6; i++) { const L = make(n, i); if (!L) continue; ok++; const d = Math.abs(rate(L, 24) - g); if (d < bd) { bd = d; best = L; } } return best; }
  root.JAM = { BAYS, plan, make, level, start, copy, look, canGo, send, stuck, won, rate, hint, dirOf, grid, SEEDS };
})(typeof globalThis !== 'undefined' ? globalThis : window);
