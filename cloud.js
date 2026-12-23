// Player accounts and cloud saves, using Supabase over plain fetch. Does nothing until config.js is filled in.
{
const C = window.HORN_CLOUD || {}, URL0 = (C.url || '').replace(/\/+$/, '');
if (URL0 && C.key) {
  let game = null, ses = null, timer = 0, busy = null, dirty = false, queue = [], after = null, dead = false;
  const $ = i => document.getElementById(i), KEY = 'horn-ok-session', QK = 'horn-ok-queue';
  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, write = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  ses = read(KEY); queue = read(QK) || [];

  // ---------- talking to Supabase ----------
  async function call(path, o = {}) {
    let r; const h = { apikey: C.key, 'Content-Type': 'application/json', ...o.headers }; if (o.token) h.Authorization = 'Bearer ' + o.token;
    try { r = await fetch(URL0 + path, { method: o.method || 'POST', headers: h, body: o.body === undefined ? undefined : JSON.stringify(o.body), keepalive: !!o.last }); } catch (e) { throw { net: true, msg: 'No internet connection. Try again in a moment.' }; }
    const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch (e) { }
    if (!r.ok) throw { status: r.status, code: j?.error_code || j?.code || '', msg: say(r.status, j) }; return j;
  }
  function say(st, j) {
    const c = j?.error_code || '', m = j?.msg || j?.message || j?.error_description || '';
    if (c === 'invalid_credentials' || /invalid login/i.test(m)) return 'That email and password don\'t match.';
    if (c === 'user_already_exists' || c === 'email_exists') return 'That email already has an account. Log in instead.';
    if (c === 'email_not_confirmed') return 'Check your email and tap the link first.'; if (c === 'weak_password') return 'Pick a stronger password, with at least 8 characters.';
    if (st === 429) return 'Too many tries. Wait a minute, then try again.'; if (st >= 500) return 'The save server isn\'t answering. Your progress is still saved on this device.'; return m || 'Something went wrong. Try again.';
  }
  function setSes(j) { ses = j ? { a: j.access_token, r: j.refresh_token, x: Date.now() + (j.expires_in || 3600) * 1000, id: j.user.id, email: j.user.email, name: j.user.user_metadata?.name || '' } : null; write(KEY, ses); icon(); }
  // A fresh access token. Refresh tokens work once, so calls share one refresh.
  let ref = null; async function token() {
    if (!ses) throw { msg: 'Log in first.' }; if (Date.now() < ses.x - 60000) return ses.a;
    const other = read(KEY); if (other && other.id === ses.id && other.x > ses.x) { ses = other; if (Date.now() < ses.x - 60000) return ses.a; } // another tab did it
    ref = ref || call('/auth/v1/token?grant_type=refresh_token', { body: { refresh_token: ses.r } }).then(setSes).catch(e => { if (e.status >= 400 && e.status < 500 && e.status !== 429) setSes(null); throw e; }).finally(() => { ref = null; }); await ref; return ses.a;
  }

  // ---------- saving ----------
  // Joins two saves so that nobody loses progress: best stars, highest level, newest settings and unfinished level.
  function join(a, b, add) {
    const n = a.at >= b.at ? a : b, o = { ...n, stars: { ...a.stars }, stats: {}, top: Math.max(a.top, b.top), met: [...new Set([...a.met, ...b.met])] };
    for (const k in b.stars) o.stars[k] = Math.max(o.stars[k] || 0, b.stars[k]); for (const k in a.stats) o.stats[k] = add && k !== 'streak' ? a.stats[k] + b.stats[k] : Math.max(a.stats[k], b.stats[k]); return o;
  }
  const row = () => { const g = game.get(); return { id: ses.id, name: (ses.name || 'Player').slice(0, 24), save: { ...g, stats: { ...g.stats, secs: Math.round(g.stats.secs) } } }; };
  async function pull(reload) { // cloud save into the game
    const t = await token(), id = ses.id, a = await call(`/rest/v1/players?id=eq.${id}&select=name,save`, { method: 'GET', token: t }); if (!ses || ses.id !== id) return;
    const here = game.get(), mine = here.uid === id, there = a[0] ? game.fit(a[0].save) : null; if (a[0]?.name) { ses.name = a[0].name; write(KEY, ses); }
    let o = mine || !here.uid ? (there ? join(here, there, !mine) : here) : there || game.blank(); // someone else's save on this device is never mixed in
    if (game.playing() && !reload) o = { ...o, run: game.get().run }; game.set({ ...o, uid: id }, reload); dirty = true;
  }
  async function push(last) {
    if (!ses || !dirty || game.get().uid !== ses.id) return; if (busy) return busy; dirty = false;
    busy = (async () => { try {
      const t = last && Date.now() < ses.x ? ses.a : await token(); await call('/rest/v1/players?on_conflict=id', { token: t, last, body: row(), headers: { Prefer: 'resolution=merge-duplicates,return=minimal' } });
      if (queue.length && !last) { const q = queue.filter(p => p.player === ses.id).slice(0, 50); if (q.length) await call('/rest/v1/plays?on_conflict=id', { token: t, body: q, headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' } }); queue = queue.filter(p => p.player === ses.id && !q.includes(p)); write(QK, queue); }
    } catch (e) { dirty = true; if (!last && (e.net || e.status >= 500 || e.status === 429)) soon(20000); } finally { busy = null; } })(); await busy; if (dirty && !last) soon();
  }
  const soon = ms => { clearTimeout(timer); timer = setTimeout(push, ms || 1500); };
  const uuid = () => crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (+c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> +c / 4).toString(16));

  // ---------- screens ----------
  const icon = () => { const b = $('me'); if (b) { b.hidden = false; b.style.background = ses ? 'var(--sun)' : ''; b.setAttribute('aria-label', ses ? 'Your account' : 'Log in'); } };
  const close = () => { $('sheet').hidden = true; const f = after; after = null; f?.(); };
  function note(cls, t) { const n = $('msg'); n.className = cls; n.textContent = t; n.hidden = !t; }
  // Runs a button's work, shows errors on the card, and stops double taps.
  const run = f => async e => { e?.preventDefault(); const b = $('card').querySelector('.go'); if (b.disabled) return; b.disabled = true; note('err', ''); try { await f(); } catch (x) { if ($('msg')) note('err', x.msg || 'Something went wrong. Try again.'); if (!x.msg) console.error(x); } finally { b.disabled = false; } };
  const field = (id, lab, ty, ac, ex) => `<label for="${id}">${lab}</label><input id="${id}" name="${id}" type="${ty}" autocomplete="${ac}" required ${ex || ''}>`;
  function form(kind) {
    const up = kind === 'up'; game.sheet(`<h2>${up ? 'Save my game' : 'Welcome back'}</h2><p>${up ? 'Make an account to keep your levels on any phone or laptop.' : 'Log in to carry on from where you stopped.'}</p>
    <form id="f">${up ? field('pn', 'Player name', 'text', 'nickname', 'maxlength="24"') : ''}${field('em', 'Email', 'email', 'email')}${field('pw', 'Password', 'password', up ? 'new-password' : 'current-password', up ? 'minlength="8" placeholder="At least 8 characters"' : '')}<div id="msg" role="alert" hidden></div><button class="go">${up ? 'Create account' : 'Log in'}</button></form>
    <div class="row"><button class="alt" id="sw">${up ? 'I have an account' : 'Create account'}</button><button class="alt" id="gu">${after ? 'Play as guest' : 'Close'}</button></div>${up ? '<p class="sm">We store your email, player name, progress and results for each level. You can delete it all from your account page.</p>' : '<button class="ln" id="fp">Forgot password?</button>'}`);
    $('sw').onclick = () => form(up ? 'in' : 'up'); $('gu').onclick = () => { write('horn-ok-guest', 1); close(); };
    $('f').onsubmit = run(async () => {
      const email = $('em').value.trim(), password = $('pw').value;
      if (up) { const name = $('pn').value.trim().slice(0, 24) || 'Player', j = await call('/auth/v1/signup' + back(), { body: { email, password, data: { name } } }); if (!j.access_token) { form('in'); $('em').value = email; note('ok', 'Almost done. Open the link we sent to your email, then log in here.'); return; } setSes(j); }
      else setSes(await call('/auth/v1/token?grant_type=password', { body: { email, password } }));
      await pull(!after); soon(10); close();
    });
    if ($('fp')) $('fp').onclick = async () => { const email = $('em').value.trim(); if (!email) return note('err', 'Type your email above first.'); try { await call('/auth/v1/recover' + back(), { body: { email } }); note('ok', 'If that email has an account, a reset link is on its way.'); } catch (e) { note('err', e.msg); } };
  }
  const back = () => '?redirect_to=' + encodeURIComponent(location.origin + location.pathname);
  function account() {
    const s = game.get(), t = s.stats, stars = Object.values(s.stars).reduce((a, b) => a + b, 0), time = t.secs < 3600 ? Math.floor(t.secs / 60) + ' min' : (t.secs / 3600).toFixed(1) + ' h';
    game.sheet(`<h2 id="who"></h2><p id="ml"></p><div class="nums">${[[s.top, 'Level'], [stars, 'Stars'], [t.wins, 'Wins'], [t.plays, 'Games'], [t.streak, 'Best streak'], [time, 'Played']].map(([a, b]) => `<div><b>${a}</b>${b}</div>`).join('')}</div><div id="msg" role="status" hidden></div><button class="go" id="ok">Done</button><div class="row"><button class="alt" id="lo">Log out</button><button class="alt" id="de">Delete account</button></div>`);
    $('who').textContent = ses.name || 'Player'; $('ml').textContent = ses.email; $('ok').onclick = close;
    $('lo').onclick = async () => { $('lo').disabled = true; dirty = true; await push(); if (dirty) { $('lo').disabled = false; return note('err', 'Your latest progress isn\'t uploaded yet. Check your internet, then log out.'); } const a = ses.a; setSes(null); call('/auth/v1/logout?scope=local', { token: a }).catch(() => { }); game.set(game.blank(), true); close(); };
    $('de').onclick = () => { game.sheet('<h2>Delete account?</h2><p>This removes your login, progress, stars and results for good.</p><div id="msg" role="alert" hidden></div><button class="go" id="no">Keep my account</button><div class="row"><button class="alt" id="ye">Delete everything</button></div>'); $('no').onclick = account; $('ye').onclick = async () => { $('ye').disabled = true; try { await call('/rest/v1/rpc/delete_me', { token: await token(), body: {} }); queue = []; write(QK, null); setSes(null); game.set(game.blank(), true); close(); } catch (e) { $('ye').disabled = false; note('err', e.msg); } }; };
  }
  // Password reset and email confirmation links come back with a login in the address.
  async function arrive() {
    const h = new URLSearchParams(location.hash.slice(1)), a = h.get('access_token'); if (h.get('error_description')) { history.replaceState(null, '', location.pathname); form('in'); note('err', h.get('error_description')); return; } if (!a) return; history.replaceState(null, '', location.pathname);
    try { const user = await call('/auth/v1/user', { method: 'GET', token: a }); setSes({ access_token: a, refresh_token: h.get('refresh_token'), expires_in: +h.get('expires_in') || 3600, user }); } catch (e) { form('in'); note('err', e.msg); return; }
    if (h.get('type') !== 'recovery') return; game.sheet(`<h2>New password</h2><form id="f">${field('pw', 'Password', 'password', 'new-password', 'minlength="8" placeholder="At least 8 characters"')}<div id="msg" role="alert" hidden></div><button class="go">Save password</button></form>`);
    $('f').onsubmit = run(async () => { await call('/auth/v1/user', { method: 'PUT', token: await token(), body: { password: $('pw').value } }); close(); });
  }

  window.CLOUD = {
    async start(g) {
      game = g; icon(); $('me').onclick = () => CLOUD.open(); await arrive(); if (ses) pull().then(() => soon(10)).catch(() => soon(20000));
      addEventListener('online', () => soon(10)); document.addEventListener('visibilitychange', () => { if (document.hidden) push(true); else if (ses) pull().then(() => soon()).catch(() => { }); });
    },
    changed() { if (ses) { dirty = true; soon(); } },
    played(p) { if (!ses || game.get().uid !== ses.id) return; queue.push({ id: uuid(), player: ses.id, ...p }); queue = queue.slice(-200); write(QK, queue); dirty = true; soon(); },
    // First Play on this device: offer an account once, then carry on with go().
    ask(go) { if (ses || read('horn-ok-guest')) return false; after = go; form('up'); return true; },
    open() { ses ? account() : form(game.get().top > 1 ? 'up' : 'in'); }, label: () => ses ? 'Account: ' + (ses.name || 'Player') : 'Log in to save online'
  };
}
}
