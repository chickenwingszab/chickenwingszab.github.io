// Who is where. Nobody owns a room: every member repeats its own state, the longest-present
// member lists the room in the lobby, and a seat belongs to whoever sat down first.
const topicOf = g => g === 'w' || g === 'u' || g === 'r' || g === 's' ? 'lobby/' + g : 'lobby', DROP = 25000, HOLD = 45000;
const str = (x, n) => typeof x === 'string' ? x.slice(0, n) : '';
// A room is taken off the list when it says so, or when nothing was heard of it for GONE: free brokers lose a message now and then.
const GONE = 30000, known = new Map();
const Lobby = {
  // cb(rooms) on every change. Returns a function that closes the lobby.
  open(cb, g) {
    const LOBBY = topicOf(g), rooms = known.get(LOBBY) || new Map(), list = () => cb([...rooms.values()].sort((a, b) => a.id < b.id ? -1 : 1)), who = () => Net.pub(LOBBY, { t: 'who' });
    const off = Net.on(LOBBY, m => {
      if (!/^[0-9a-f]{12}$/.test(m.id)) return;
      if (m.t === 'x') { if (rooms.delete(m.id)) list(); return; }
      if (m.t !== 'r' || !Number.isInteger(m.c) || m.c < 1 || (rooms.size > 150 && !rooms.has(m.id))) return;
      rooms.set(m.id, { id: m.id, g, n: str(m.n, 30) || 'ห้องไม่มีชื่อ', lock: !!m.lock, lim: [0, 30, 60].includes(m.lim) ? m.lim : 0, c: Math.min(m.c, 999), s: [0, 1].map(i => !!m.s?.[i]), p: [0, 1].map(i => str(m.p?.[i], 20)), play: !!m.play, chk: str(m.chk, 200), at: Date.now() });
      list();
    }, null, who);
    known.set(LOBBY, rooms); for (const [k, r] of rooms) if (Date.now() - r.at > GONE) rooms.delete(k); const from = Date.now(), check = setTimeout(() => { for (const [k, r] of rooms) if (r.at < from) rooms.delete(k); list(); }, 9000); if (rooms.size) setTimeout(list); // what was there a moment ago is shown at once, and goes if it does not answer
    who(); const stop = Net.tick(() => { let ch = 0; for (const [k, r] of rooms) if (Date.now() - r.at > GONE) { rooms.delete(k); ch = 1; } if (ch) list(); });
    return () => { off(); stop(); clearTimeout(check); };
  }
};
// Everyone who has the game open, for the lobby's side list.
const People = {
  mail() {}, // an invitation (inv), the reply to one (ans) or word about friendship (fr), addressed to me
  // self() -> {n, a, k: 'lobby'|'room'|'lock'|'bot'|'two'|'wolf'|'uno', r: room name}; clean(msg) -> checked fields or null
  start(cid, self, clean, cb) {
    if (this.push) return this.push();
    const all = new Map(); let last = 0, full = 0, asked = 0, shown = '', later = 0;
    const say = pic => { const me = self(), t = Date.now(); last = t; if (pic || me.a !== shown) { full = t; shown = me.a; } else delete me.a; Net.pub('people', { t: 'p', f: cid, ...me }); };
    const hi = () => { asked = Date.now(); Net.pub('people', { t: 'hi', f: cid }); };
    const list = () => cb([...all.values()]);
    const hear = m => {
      const f = m.f; if (typeof f !== 'string' || !/^[0-9a-f]{12}$/.test(f) || f === cid) return;
      if (m.t === 'hi') { if (!later) later = setTimeout(() => { later = 0; say(true); }, Math.max(0, 1500 - (Date.now() - full))); return; } // many newcomers, one answer
      if (m.t === 'bye') { if (all.delete(f)) list(); return; }
      const had = all.get(f);
      if (m.t === 'inv' || m.t === 'ans' || m.t === 'fr') { if (m.to === cid && had) this.mail(m, had); return; }
      if (m.t !== 'p' || (!had && all.size >= 200)) return;
      if (m.a === undefined) { if (!had && Date.now() - asked > 3000) hi(); m.a = had ? had.a : 'p1'; }
      const p = clean(m); if (!p) return;
      all.set(f, { ...p, c: f, at: Date.now() });
      if (!had || ['n', 'a', 'k', 'r', 'e', 's'].some(x => had[x] !== p[x])) list();
    };
    Net.on('people', hear, null, () => { hi(); say(true); });
    // The same by our own server, for those without a common broker. What came the quick way just now is newer.
    const soon = Net.meet('people', cid, () => ({ t: 'p', f: cid, ...self() }), m => { const had = all.get(m.f); if (m.still) { if (had) had.at = Date.now(); return; } if (m.t === 'p' && (!had || Date.now() - had.at > 9000)) hear(m); });
    Net.tick(() => { const t = Date.now(); if (t - last > 8000) say(); let ch = 0; for (const [k, p] of all) if (t - p.at > 26000) { all.delete(k); ch = 1; } if (ch) list(); });
    addEventListener('pagehide', () => Net.pub('people', { t: 'bye', f: cid })); addEventListener('pageshow', e => { if (e.persisted) { hi(); say(true); } });
    this.push = () => { say(); list(); soon(); }; hi(); say(true); list();
  }
};
const Room = {
  // Checks a password against the room's lobby entry; gives back the key, or null.
  async unlock(id, pw, chk) { const key = await Net.makeKey(id, pw); if (!chk) return key; try { return await Net.unseal(chk, key) === id ? key : null; } catch { return null; } },
  // info: {id,n,lock,lim}. h: {self(), listing(), change(), event(kind, member), chat(member, msg)}
  async enter(info, key, cid, h) {
    const LOBBY = topicOf(info.g), topic = 'r/' + info.id, born = Date.now(), members = new Map(), chk = await Net.seal(info.id, key);
    let q = 0, last = 0, listed = 0, open = true, timer = 0, shown = '', asked = 0, soon = 0;
    const send = m => Net.pub(topic, { ...m, f: cid }, key);
    // The picture is the heavy part: it goes only to newcomers and when it changes.
    const say = full => { if (!open) return; clearTimeout(timer); timer = 0; last = Date.now(); const me = h.self(); if (full !== true && me.a === shown) delete me.a; else shown = me.a; send({ t: 'p', j: born, q: ++q, ...me }); };
    const on = () => [...members.values()].filter(m => !m.gone);
    const leads = () => on().every(m => m.j > born || (m.j === born && m.c > cid));
    const list = () => { if (open && leads()) { listed = Date.now(); Net.pub(LOBBY, { t: 'r', id: info.id, n: info.n, lock: info.lock, lim: info.lim, chk, c: on().length + 1, ...h.listing() }); } };
    const lose = m => { if (m.gone) return; m.gone = Date.now(); h.event('gone', m); };
    const drop = m => { members.delete(m.c); if (!m.gone) h.event('gone', m); };
    const off = [Net.on(topic, m => {
      const f = m.f; if (!open || typeof f !== 'string' || !/^[0-9a-f]{12}$/.test(f) || f === cid) return;
      const had = members.get(f);
      if (m.t === 'hi') return say(true);
      if (m.t === 'bye') { if (had) { drop(had); h.change(); list(); } return; }
      if (m.t === 'gone') { if (had) { had.seat < 0 ? drop(had) : lose(had); h.change(); } return; }
      if (m.t === 'p') {
        if (m.a === undefined) { if (!had) { if (Date.now() - asked > 2000) { asked = Date.now(); send({ t: 'hi' }); } return; } m.a = had.a; }
        const p = h.clean(m); if (!p || (had && had.j === m.j && m.q <= had.q) || (!had && members.size > 60)) return;
        const now = { ...p, c: f, j: Number.isFinite(m.j) ? m.j : 0, q: m.q, at: Date.now(), gone: 0 };
        members.set(f, now); if (!had) say(true);
        if (!had || had.gone) h.event(had ? 'back' : 'join', now);
        h.change(); if (Date.now() - last > 6000) say();
      } else if (had) h.chat(had, m);
    }, key, () => { send({ t: 'hi' }); say(true); }), Net.on(LOBBY, m => { if (m.t !== 'who' || soon) return; const w = 700 - (Date.now() - listed); if (w <= 0) list(); else soon = setTimeout(() => { soon = 0; list(); }, w); }),
    Net.tick(() => {
      const t = Date.now();
      for (const m of [...members.values()]) if (m.gone ? t - m.gone > HOLD : t - m.at > DROP) m.gone || m.seat < 0 ? drop(m) : lose(m);
      if (t - last > 5000) say(); if (t - listed > 4000) list(); h.change();
    })];
    const seen = () => { if (document.visibilityState === 'visible' && open) { send({ t: 'hi' }); say(); } };
    const hide = () => { if (open) Net.pub(topic, { t: 'gone', f: cid }, key); };
    document.addEventListener('visibilitychange', seen); addEventListener('pagehide', hide);
    send({ t: 'hi' }); say(true); list();
    return {
      info, members, born, on, send, list,
      push() { if (!timer) timer = setTimeout(say, 40); },
      owner(k, me) { return [...members.values(), { c: cid, seat: me.seat, sat: me.sat, me: true, gone: 0 }].filter(m => m.seat === k).sort((a, b) => a.sat - b.sat || (a.c < b.c ? -1 : 1))[0]; },
      leave() { if (!on().length) Net.pub(LOBBY, { t: 'x', id: info.id }); send({ t: 'bye' }); open = false; clearTimeout(timer); off.forEach(f => f()); document.removeEventListener('visibilitychange', seen); removeEventListener('pagehide', hide); }
    };
  }
};
