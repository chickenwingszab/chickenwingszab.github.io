// Private messages between friends. They travel like the friend requests (friends.js): sealed for the one they are meant for and signed for by the card, with no server
// in between. So a message waits here (s 0) until the friend is online in the same server too, and is sent again until their page says it has it (s 1).
// Kept on this device only: { friend: { m: [{ i number, x text, t time, o 1 mine, s arrived }], r unread } }
const Chat = app => {
  const { $, el, store, toast, beep, img } = app, KEY = 'bc-dm', KEEP = 100, LONG = 300, d = $('#dDm'), log = $('#dmLog'), inp = $('#dmText'), sent = new Map(); let who = '', drawn = '';
  const tidy = (s, n) => typeof s === 'string' ? s.replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ').trim().slice(0, n) : '', clean = v => v && Array.isArray(v.m) ? { r: Number.isInteger(v.r) && v.r > 0 ? v.r : 0, m: v.m.filter(m => m && /^[0-9a-f]{12}$/.test(m.i) && typeof m.x === 'string' && Number.isFinite(m.t)).slice(-KEEP) } : { m: [], r: 0 };
  const load = () => { const o = store('localStorage', KEY), l = {}; if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) if (/^[0-9a-f]{16}$/.test(k)) l[k] = clean(v); return l; };
  const save = (id, f) => { const l = load(), c = l[id] ||= { m: [], r: 0 }; f(c); c.m = c.m.slice(-KEEP); store('localStorage', KEY, l); draw(); app.changed(); };
  const unread = id => { const l = load(); return id ? l[id]?.r || 0 : app.friends().reduce((n, f) => n + (l[f]?.r || 0), 0); };
  const seen = () => d.open && !document.hidden;
  // What has not arrived yet goes out when they are here, each again after ten seconds.
  function flush(only) { const l = load(); for (const id of app.friends()) { if (only && only !== id || !app.here(id)) continue; let n = 0; for (const m of l[id]?.m || []) if (m.o && !m.s && !(sent.get(m.i) > Date.now() - 1e4) && n++ < 10) { sent.set(m.i, Date.now()); app.send(id, { k: 'm', i: m.i, x: m.x, t: m.t }); } } if (sent.size > 2000) sent.clear(); }
  // From a friend: a message, or word that mine has arrived.
  function hear(id, name, o) {
    if (typeof o.i !== 'string' || !/^[0-9a-f]{12}$/.test(o.i)) return; const c = load()[id];
    if (o.k === 'ok') { if (c?.m.some(m => m.i === o.i && m.o && !m.s)) save(id, c => { for (const m of c.m) if (m.i === o.i && m.o) m.s = 1; }); return; }
    const x = tidy(o.x, LONG); if (!x) return; app.send(id, { k: 'ok', i: o.i }); if (c?.m.some(m => m.i === o.i)) return; const now = seen() && who === id;
    save(id, c => { c.m.push({ i: o.i, x, t: Number.isFinite(o.t) ? Math.min(Date.now(), Math.max(17e11, o.t)) : Date.now() }); if (!now) c.r++; }); if (!now) toast(`${name}: ${x.length > 60 ? x.slice(0, 60) + '…' : x}`); beep(880, 1175);
  }
  const DAY = t => new Date(t).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' }), HOUR = t => new Date(t).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
  function draw() {
    if (!d.open || !who) return; const f = app.who(who); if (!f) return d.close(); $('#dmName').textContent = f.n; $('#dmAt').textContent = f.at; const pic = $('#dmPic'); if (pic.dataset.a !== f.a) { pic.dataset.a = f.a; pic.src = img(f.a).src; } pic.classList.toggle('off', !f.on);
    const m = load()[who]?.m || [], key = who + JSON.stringify(m.map(m => [m.i, m.s])); if (key === drawn) return; const fresh = !drawn.startsWith(who), low = log.scrollHeight - log.scrollTop - log.clientHeight < 60; drawn = key; let day = '';
    log.replaceChildren(...(m.length ? m.flatMap(m => { const e = el('div', 'dm' + (m.o ? ' o' : '')), k = DAY(m.t), h = k === day ? [] : [el('p', 'dmD', day = k)]; e.append(el('p', '', m.x), el('small', '', HOUR(m.t) + (m.o ? m.s ? ' · ส่งถึงแล้ว' : ' · รอส่ง' : ''))); return [...h, e]; }) : [el('p', 'dmD', 'ยังไม่มีข้อความ ทักเพื่อนได้เลย')])); if (fresh || low || m.at(-1)?.o) log.scrollTop = log.scrollHeight;
  }
  function read() { if (seen() && who && unread(who)) save(who, c => { c.r = 0; }); }
  function open(id) { if (!app.who(id)) return; who = id; drawn = ''; $('#dmNote').textContent = ''; if (!d.open) d.showModal(); read(); draw(); if (matchMedia('(hover:hover)').matches) inp.focus(); }
  $('#dmForm').addEventListener('submit', e => {
    e.preventDefault(); const x = tidy(inp.value, LONG); if (!x || !app.who(who)) return inp.focus(); if ((load()[who]?.m || []).filter(m => m.o && !m.s).length >= 50) return $('#dmNote').textContent = 'มีข้อความรอส่งมากแล้ว รอเพื่อนออนไลน์ก่อนนะ';
    save(who, c => c.m.push({ i: uid(), x, t: Date.now(), o: 1, s: 0 })); inp.value = ''; inp.focus(); $('#dmNote').textContent = app.here(who) ? '' : 'เพื่อนยังไม่ออนไลน์ในเซิฟนี้ จะส่งให้เองเมื่อออนไลน์พร้อมกัน'; flush(who);
  });
  const box = $('#dmName').parentElement, view = () => { if (who) app.profile(who); }; for (const e of [$('#dmPic'), box]) { e.classList.add('who1'); e.addEventListener('click', view); } box.tabIndex = 0; box.setAttribute('role', 'button'); box.title = 'ดูโปรไฟล์'; box.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); view(); } });
  d.addEventListener('close', () => { who = ''; drawn = ''; }); document.addEventListener('visibilitychange', read); addEventListener('storage', e => { if (e.key === KEY) { draw(); read(); app.changed(); } }); Net.tick(() => { flush(); draw(); });
  return { open, hear, unread, flush, draw, drop: id => { const l = load(); if (l[id]) { delete l[id]; store('localStorage', KEY, l); } } };
};
