// The purse in this browser: a picture (bc-luck) of what the server keeps (server/purse.ts), and the wishes that are still on their way to it (bc-pq).
// act: what needs no luck happens here at once by the same rules (ops.js) and is sent a moment later; the server's word replaces ours. ask: what needs luck waits for the server.
// bc-pk is the key of this browser's purse. Changing bc-luck by hand brings nothing: it is written anew from what the server says.
// With BEAR_PURSE = 0 (tests) everything happens in this browser.
const Purse = (() => {
  const SERVER = window.BEAR_PURSE ?? 'https://pktfwwsorhzokvtnkakf.supabase.co/functions/v1/purse', off = !SERVER, LUCK = 'bc-luck', PK = 'bc-pk', Q = 'bc-pq', OUT = 12000, WAY = ['slip', 'fix', 'rin', 'rout'];
  const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, put = (k, v) => { if (window.BEAR_HOLD) return; try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* full */ } };
  const hex = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => b.toString(16).padStart(2, '0')).join(''), sleep = ms => new Promise(r => setTimeout(r, ms));
  let ahead = 0, timer = 0, slow = 0, seen = 0, told = () => 0, vip = '';
  // The day is Thailand's, by the server's clock as soon as that is known.
  const now = () => Date.now() + ahead, day = () => new Date(now() + 7 * 36e5).toISOString().slice(0, 10), load = s => Frames.load(s, day()), luck = () => load(get(LUCK));
  // bc-pq: what the server said last {s: the purse, v, p: which purse}; v null: this browser has not been there yet. Every page has its own list of wishes on their way,
  // {fly: the letter that is out {i, q}, q: what follows}, so that two open pages never mix theirs up; what a closed page left behind another one takes on.
  const state = () => { const s = get(Q); return s && typeof s === 'object' && 's' in s ? s : { v: null, s: get(LUCK) }; }, BOX = 'bc-po', me = BOX + hex(4), box = (k = me) => { const b = get(k); return b && Array.isArray(b.q) ? b : { fly: null, q: [] }; }, keep = (b, k = me) => put(k, b.fly || b.q.length ? b : null);
  const boxes = () => { const l = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^bc-po[0-9a-f]{8}$/.test(k)) l.push(k); } return l.sort((a, b) => (a === me) - (b === me)); }, waiting = () => boxes().flatMap(k => { const b = box(k); return [...(b.fly?.q || []), ...b.q]; });
  const take = (a, sure) => { const was = state(); if (sure || was.v === null || a.p !== was.p || a.v >= was.v) put(Q, { s: a.s, v: a.v, p: a.p, line: a.line }); show(); };
  const key = () => { let k = get(PK); if (!/^[0-9a-f]{64}$/.test(k || '')) { put(PK, k = hex(32)); if (get(PK) !== k) return null; } return k; };
  // What a wish does to the picture before the server has answered. Luck shows nothing yet.
  function mimic(s, o, a, t) { if (o === 'slip') Ops.add(s, a.n); else if (o === 'fix') Ops.add(s, a.n - a.had); else if (!WAY.includes(o) && !Ops.LUCK.includes(o)) return Ops.run(o, s, a, { now: t, day: day(), rnd: Math.random }); return 1; }
  function show() { const s = load(state().s); for (const i of waiting()) if (!i.x) mimic(s, i.o, i.a, i.t); const was = JSON.stringify(get(LUCK)); put(LUCK, s); if (JSON.stringify(s) !== was) told(); }

  async function call(m) {
    const s = JSON.stringify(m), r = await fetch(SERVER, { method: 'POST', headers: { 'content-type': 'application/json' }, body: s, keepalive: document.hidden && s.length < 6e4, signal: AbortSignal.timeout(OUT) }), a = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(Error(a.error || 'server'), { code: r.status }); if (Number.isFinite(a.t) && Math.abs(a.t - Date.now() - ahead) > 2000) ahead = a.t - Date.now(); return a;
  }
  const tok = () => { const l = get('bc-ln'); return l && typeof l.tok === 'string' ? { tok: l.tok, lv: l.v } : {}; };
  const alone = (f, n = 'bc-purse', o = {}) => navigator.locks ? navigator.locks.request(n, o, f) : f(1); // one page at a time
  const open = () => alone(async () => { if (state().v !== null) return; const k = key(); if (!k) throw Error('store'); take(await call({ do: 'open', k, imp: state().s, ...tok() }), true); });
  const heard = new Map(), call1 = (i, ops) => call({ do: 'act', k: key(), i, ops, ...(vip && { h: vip }) });
  // Sends one list to its end.
  async function send(name) {
    for (let go = 0; go < 20; go++) {
      let b = box(name); if (b.q.some(i => i.x)) { b.q = b.q.filter(i => !i.x); keep(b, name); }
      if (b.fly?.q.some(i => i.x)) { // given up on, perhaps after the server had heard it: ask first; what it has not heard goes without that wish
        const a = await call1(b.fly.i, []); b = box(name); if (!a.known) b.q = [...b.fly.q.filter(i => !i.x), ...b.q]; b.fly = null; keep(b, name); take(a); continue;
      }
      if (!b.fly) { if (!b.q.length) return; b.fly = { i: hex(8), q: b.q.splice(0, 40) }; keep(b, name); } let a; const { i: no, q } = b.fly;
      try { a = await call1(no, q.map(i => [i.o, i.a])); } catch (e) { if (e.code !== 400) throw e; a = null; }
      b = box(name); b.fly = null; keep(b, name); if (a) take(a); else show(); q.forEach((i, k) => { if (i.w) heard.get(i.w)?.(a?.r[k] ?? 0); });
    }
  }
  let line = Promise.resolve(), queued = null;
  // Sends what is waiting. force: asks even if nothing is, because another device may have changed something.
  const flush = force => { if (off) return Promise.resolve(true); if (queued) { queued.force ||= force; return queued.p; } const job = queued = { force }; return job.p = line = line.then(() => { queued = null; return run(job.force); }); };
  async function run(force) {
    if (window.BEAR_HOLD) return false; clearTimeout(timer); timer = 0;
    try {
      if (state().v === null) await open(); const some = box().fly || box().q.length; for (const k of boxes()) if (k !== me) await alone(l => l && send(k), k, { ifAvailable: true }); await send(me);
      if (force && !some) take(await call1(hex(8), [])); seen = Date.now(); slow = 0; return true;
    } catch (e) { if (e.code === 401 && state().v !== null) put(Q, { ...state(), v: null }); slow = Math.min(60000, (slow || 1500) * 2); if (waiting().length) soon(slow); return false; }
  }
  // Soaking is no hurry: it is gathered for some minutes, or until the page is left or something else goes out. Everything else leaves after a second.
  let due = 0; const soon = ms => { const t = Date.now() + ms; if (off || timer && due <= t) return; clearTimeout(timer); due = t; timer = setTimeout(flush, ms); };
  const add = i => { const b = box(), l = b.q[b.q.length - 1]; if (i.o === 'soak' && l?.o === 'soak') { l.a = { n: l.a.n + i.a.n }; l.t = i.t; } else b.q.push(i); keep(b); };

  // For tests and for the page without a server.
  function here(o, a) { const s = luck(), x = get('bc-px') || {}, c = { now: Date.now(), day: day(), rnd: Math.random, x }; const r = o === 'rin' ? Ops.enter(s, a, c) : o === 'rout' ? Ops.leave(s, a, c, a.g) : WAY.includes(o) ? mimic(s, o, a) : Ops.run(o, s, a, c); if (o[0] === 'r') put('bc-px', x); put(LUCK, s); return r; }
  function act(o, a = {}) { if (off) return here(o, a); const s = luck(), t = now(), first = !get(Q) && state(), r = mimic(s, o, a, t); if (!r) return r; if (first) put(Q, first); add({ o, a, t }); put(LUCK, s); soon(o === 'soak' ? 24e4 : 1000); return r; }
  async function ask(o, a = {}) {
    if (off) return here(o, a); const w = hex(6), { g, ...rest } = a; let r, got = false; heard.set(w, v => { r = v; got = true; }); add({ o, a: rest, t: now(), w });
    for (let i = 0; i < 3 && !got; i++) { if (i) await sleep(900 * i); await flush(); if (!got && !navigator.onLine) break; } heard.delete(w); if (got) return r;
    const b = box(); for (const i of [...(b.fly?.q || []), ...b.q]) if (i.w === w) i.x = 1; keep(b); soon(3000); throw Error('net');
  }
  const other = async m => { await flush(); const a = await call({ k: key(), ...m }); take(a, true); return a; };
  return {
    act, ask, day, now, flush, on(f) { told = f; }, off, vip(h) { vip = h || ''; }, clock(ms) { if (off) ahead = ms; }, ready: () => off || state().v !== null, NET: 'ติดต่อเซิร์ฟเวอร์ไม่ได้ ยังไม่ได้ใช้คูปองหรือเพชร ลองใหม่อีกครั้ง',
    start() { if (off) return; if (!get(Q)) put(Q, state()); navigator.locks?.request(me, () => new Promise(() => 0)); show(); flush(true); // held as long as this page lives
       const shared = () => state().line; // only a purse that other devices use too can have changed meanwhile
      setInterval(() => { if (!document.hidden && shared() && Date.now() - seen > 6e5) flush(true); }, 3e4); document.addEventListener('visibilitychange', () => { if (document.hidden ? waiting().length : shared() && Date.now() - seen > 3e4) flush(true); }); addEventListener('online', () => flush(true)); },
    // the winner of a race that is off: {win}
    async race(id, lanes, bets) { if (off) return Math.floor(Math.random() * lanes.length); await flush(); return (await call({ do: 'run', k: key(), id, lanes, bets })).win; },
    /* LINE */
    peek: async t => off ? { l: null } : call({ do: 'peek', tok: t }), unlink: t => off ? 0 : call({ do: 'unlink', tok: t }),
    link: (t, mine) => off ? 0 : other({ do: 'link', tok: t, here: mine ? 1 : 0 }), back: () => off ? 0 : other({ do: 'back' }),
    // a purse of its own for what was put aside before purses were kept by the server
    async anew(l) { if (off) return put(LUCK, l); await flush(); const was = [get(PK), get(Q)]; put(PK, hex(32)); put(Q, { v: null, s: l }); try { await open(); } catch (e) { put(PK, was[0]); put(Q, was[1]); throw e; } }
  };
})();
