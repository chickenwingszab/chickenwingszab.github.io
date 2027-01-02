// Friends. A player is known by the pair of keys in bc-key (the same as on the Top spender board), so nobody can pose as somebody's friend: each page signs
// the key its messages are sealed with (card), and what two players tell each other about friendship can be read by those two only.
// There is no server: a request waits here (out) until the other one is online too, and whoever was away learns the answer when both meet again.
const Friends = app => {
  const { $, el, store, toast, cid } = app, KEY = 'bc-fr', PICS = 'bc-frp', MOST = 200, S = crypto.subtle, EC = { name: 'ECDSA', namedCurve: 'P-256' }, SIG = { name: 'ECDSA', hash: 'SHA-256' }, enc = new TextEncoder(), d = $('#dFr'), born = Date.now();
  const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), b64 = u => btoa(String.fromCharCode(...new Uint8Array(u))), name = n => typeof n === 'string' ? n.replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ').trim().slice(0, 20) : '', show = c => `${c.slice(0, 5)}-${c.slice(5, 10)}`.toUpperCase();
  const part = (o, ok) => Object.fromEntries(Object.entries(o && typeof o === 'object' && !Array.isArray(o) ? o : {}).filter(([k, v]) => ok.test(k) && v && typeof v === 'object').slice(0, MOST));
  // f: friends, out: asked by me (by code until they have been met), in: asked me, no: turned down until then
  const load = () => { const o = store('localStorage', KEY) || {}; return { f: part(o.f, /^[0-9a-f]{16}$/), out: part(o.out, /^([0-9a-f]{10}|[0-9a-f]{16})$/), in: part(o.in, /^[0-9a-f]{16}$/), no: part(o.no, /^[0-9a-f]{16}$/) }; };
  let me = null, mine = null, db = load(), pics = store('localStorage', PICS) || {}, list = [], drawn = ''; const ids = new Map(), told = new Map(), met = new Map(), waits = new Set();
  const save = f => { db = load(); f(db); store('localStorage', KEY, db); draw(); app.changed(); }; // another tab may have written meanwhile
  const text = (c, e) => enc.encode(`bear-friend|${c}|${e}`), outKey = p => p in db.out ? p : p.slice(0, 10) in db.out ? p.slice(0, 10) : '';

  // What is shown with my presence: my public key and its signature for this page's sealing key.
  async function card(e) { me = await app.self(); mine = { i: me.k, s: b64(await S.sign(SIG, me.s, text(cid, e))) }; draw(); return mine; }
  // Who somebody really is, or '' when the card does not hold.
  function idOf(p) {
    if (!p.i || !p.s || !p.e) return Promise.resolve(''); const k = p.c + p.e + p.s; if (!ids.has(k)) { if (ids.size > 1000) ids.delete(ids.keys().next().value);
      ids.set(k, (async () => { try { const raw = un64(p.i); return await S.verify(SIG, await S.importKey('raw', raw, EC, false, ['verify']), un64(p.s), text(p.c, p.e)) ? Array.from(new Uint8Array(await S.digest('SHA-256', raw)).slice(0, 8), b => b.toString(16).padStart(2, '0')).join('') : ''; } catch { return ''; } })()); }
    return ids.get(k);
  }
  const say = async (p, k) => { try { Net.pub('people', { t: 'fr', f: cid, to: p.c, d: await app.seal(JSON.stringify(typeof k === 'string' ? { k } : k), p.e) }); } catch { /* gone again */ } };
  const once = (p, k) => { const t = p.c + k; if (told.get(t) > Date.now() - 6e4) return false; told.set(t, Date.now()); if (told.size > 2000) told.delete(told.keys().next().value); return true; };
  const keepPic = (id, a) => { if (pics[id] === a) return; pics[id] = a; pics = Object.fromEntries(Object.entries(pics).filter(([k]) => k in db.f || k in db.in)); store('localStorage', PICS, pics); };
  function befriend(p) { const o = outKey(p.id); if (!(p.id in db.f) && Object.keys(db.f).length >= MOST) { toast(`มีเพื่อนได้ไม่เกิน ${MOST} คน`); return false; } save(b => { b.f[p.id] = { n: p.n, at: Date.now() }; delete b.in[p.id]; delete b.no[p.id]; if (o) delete b.out[o]; }); keepPic(p.id, p.a); return true; }

  // Everybody online, whenever that changes. Sets id on those whose card holds.
  async function see(all) {
    list = all; await Promise.all(all.map(async p => { p.id = await idOf(p); })); if (list !== all) return; if (!me) return;
    for (const p of all) {
      if (!p.id || p.id === me.p) continue; const last = met.get(p.id) || 0; met.set(p.id, Date.now());
      if (p.id in db.f) { if (db.f[p.id].n !== p.n) save(b => { if (b.f[p.id]) b.f[p.id].n = p.n; }); keepPic(p.id, p.a); if (once(p, 'hi')) say(p, 'hi'); if (Date.now() - last > 6e5 && Date.now() - born > 2e4) toast(`${p.n} เพื่อนของคุณออนไลน์แล้ว`); }
      else { const o = outKey(p.id); if (o) { if (o !== p.id) save(b => { delete b.out[o]; b.out[p.id] = { n: p.n, at: Date.now() }; }); if (once(p, 'ask')) say(p, 'ask'); } }
    }
    draw(); app.changed(); chat.flush();
  }
  async function hear(m, from) {
    if (!from.e || typeof m.d !== 'string' || m.d.length > 3000) return; const id = await idOf(from); if (!id || !me || id === me.p) return; let o; try { o = JSON.parse(await app.unseal(m.d, from.e)); } catch { return; } const k = o?.k; const p = { ...from, id }, friend = id in db.f, asked = outKey(id);
    if (k === 'm' || k === 'ok') { if (friend) return chat.hear(id, p.n, o); if (k === 'm' && once(p, 'gone')) say(p, 'gone'); return; }
    if (k === 'heart') { if (friend && once(p, 'heart')) app.hearted(); return; }
    if (k === 'ask') {
      if (friend) return say(p, 'yes'); if (asked) { if (befriend(p)) { say(p, 'yes'); toast(`${p.n} เป็นเพื่อนกับคุณแล้ว`); } return; }
      if (db.no[id]?.t > Date.now() || id in db.in || Object.keys(db.in).length >= 50) return; save(b => { b.in[id] = { n: p.n, at: Date.now() }; }); keepPic(id, p.a); toast(`${p.n} ขอเป็นเพื่อน`); app.beep(660, 880);
    } else if (k === 'yes' || k === 'hi') { if (friend) return; if (asked) { if (befriend(p)) { toast(`${p.n} เป็นเพื่อนกับคุณแล้ว`); app.beep(660, 880, 1100); } } else if (k === 'hi' && !(id in db.in) && once(p, 'gone')) say(p, 'gone'); }
    else if (k === 'gone' && friend) save(b => { delete b.f[id]; });
  }

  /* what the buttons do */
  function ask(p) {
    if (!p.id || p.id in db.f) return; if (p.id in db.in) return accept(p.id); if (Object.keys(db.out).length >= 50) return toast('มีคำขอที่รอตอบอยู่มากแล้ว ลองยกเลิกบางคำขอก่อน');
    save(b => { b.out[p.id] = { n: p.n, at: Date.now() }; delete b.no[p.id]; }); told.set(p.c + 'ask', Date.now()); say(p, 'ask'); toast(`ส่งคำขอเป็นเพื่อนให้ ${p.n} แล้ว`);
  }
  const here = id => list.find(p => p.id === id);
  function accept(id) { const q = db.in[id]; if (!q) return; const p = here(id) || { id, n: q.n, a: pics[id] || 'p1' }; if (!befriend(p)) return; if (p.c) say(p, 'yes'); toast(`เป็นเพื่อนกับ ${p.n} แล้ว`); }
  function byCode(v) {
    const c = v.toLowerCase().replace(/[^0-9a-f]/g, ''), note = t => { $('#frNote').textContent = t; }; if (c.length !== 10 || /[^0-9a-f\s-]/i.test(v)) return note('รหัสเพื่อนมี 10 ตัว เช่น 3F9A1-C04D2 ลองตรวจอีกครั้ง'); if (me && me.p.startsWith(c)) return note('นี่คือรหัสของคุณเอง');
    const f = Object.keys(db.f).find(k => k.startsWith(c)); if (f) return note(`เป็นเพื่อนกับ ${db.f[f].n} อยู่แล้ว`); const p = list.find(q => q.id && q.id.startsWith(c)), i = Object.keys(db.in).find(k => k.startsWith(c)); $('#frCode').value = '';
    if (i) { note(''); return accept(i); } if (p) { note(''); return ask(p); } if (Object.keys(db.out).length >= 50) return note('มีคำขอที่รอตอบอยู่มากแล้ว ลองยกเลิกบางคำขอก่อน'); save(b => { if (!Object.keys(b.out).some(k => k.startsWith(c))) b.out[c] = { n: '', at: Date.now() }; }); note('บันทึกคำขอแล้ว จะส่งให้เองเมื่อออนไลน์พร้อมกันในเซิฟเดียวกัน');
  }

  const whois = id => { const q = db.f[id] || db.in[id], p = here(id); return { id, c: p?.c, e: p?.e, n: p?.n || q?.n || '', a: p?.a || pics[id] || 'p1', on: !!p, at: p ? app.where(p) : 'ไม่ได้ออนไลน์ในเซิฟนี้' }; };
  const chat = Chat({ $, el, store, toast, beep: app.beep, img: app.img, friends: () => Object.keys(db.f), here, changed: () => { draw(); app.changed(); }, send: (id, o) => { for (const p of list) if (p.id === id) say(p, o); },
    profile: id => app.profile(whois(id)), who: id => db.f[id] && whois(id) });

  /* the window */
  const btn = (cls, t, label, f) => { const b = el('button', cls, t); b.type = 'button'; b.setAttribute('aria-label', label); b.addEventListener('click', f); return b; };
  const talk = (id, n) => { const u = chat.unread(id), b = btn('msg', 'แชท', `ส่งข้อความหา ${n}${u ? ` มีข้อความใหม่ ${u}` : ''}`, () => chat.open(id)); if (u) b.append(el('i', '', u)); return b; };
  function row(id, n, small, ...tools) { const p = here(id), e = el('div', 'on1 fr1' + (p ? '' : ' away')), t = el('div', 'who1'); t.append(el('b', '', n), el('small', '', small)); if (/^[0-9a-f]{16}$/.test(id)) { t.tabIndex = 0; t.setAttribute('role', 'button'); t.setAttribute('aria-label', `ดูโปรไฟล์ของ ${n}`); e.dataset.p = id; } else t.className = ''; e.append(app.img(p?.a || pics[id] || 'p1'), t, ...tools); return e; }
  const heart = (id, n) => { const i = app.cards.of(id), b = btn('hrt', '', i?.g ? `วันนี้ส่งใจให้ ${n} แล้ว` : `ส่งใจให้ ${n}`, () => app.cards.give(id, b)); b.innerHTML = app.cards.HEART; b.append(el('b', '', i ? i.h.toLocaleString('en') : '')); b.title = b.getAttribute('aria-label'); b.disabled = !!i?.g; return b; };
  function ago(t) { const m = Math.floor((Date.now() - t) / 6e4); return m < 60 ? 'เมื่อสักครู่' : m < 1440 ? `${Math.floor(m / 60)} ชั่วโมงก่อน` : `${Math.floor(m / 1440)} วันก่อน`; }
  function draw() {
    const inn = Object.entries(db.in), n = inn.length, un = chat.unread(), all = n + un, bd = $('#bFr i'); bd.textContent = all || ''; bd.hidden = !all; $('#tabMenu i').textContent = all || ''; $('#tabMenu i').hidden = !all; $('#bFr').setAttribute('aria-label', 'เพื่อน' + (n ? ` มีคำขอใหม่ ${n} คำขอ` : '') + (un ? ` ข้อความใหม่ ${un} ข้อความ` : '')); if (!d.open) { drawn = ''; return; }
    const on = Object.entries(db.f).map(([id, f]) => ({ id, f, p: here(id) })).sort((a, b) => !chat.unread(a.id) - !chat.unread(b.id) || !a.p - !b.p || a.f.n.localeCompare(b.f.n, 'th')), out = Object.entries(db.out), key = JSON.stringify([me?.p, db, on.map(o => [chat.unread(o.id), app.cards.of(o.id)?.h, app.cards.of(o.id)?.g]), on.map(o => o.p && [o.p.c, o.p.n, o.p.a.slice(-16), app.where(o.p)])]); if (key === drawn) return; drawn = key;
    $('#frMine').textContent = me ? show(me.p) : '…'; $('#frN').textContent = `เพื่อน ${on.length} คน ออนไลน์ ${on.filter(o => o.p).length}`;
    $('#frIn').replaceChildren(...n ? [el('h3', '', `คำขอเป็นเพื่อน ${n}`), ...inn.map(([id, q]) => row(id, q.n, here(id) ? 'ออนไลน์อยู่' : `ขอมา${ago(q.at)}`, btn('go', 'รับ', `รับ ${q.n} เป็นเพื่อน`, () => accept(id)), btn('', 'ไม่รับ', `ไม่รับ ${q.n}`, () => save(b => { delete b.in[id]; b.no[id] = { t: Date.now() + 7 * 864e5 }; }))))] : []);
    $('#frList').replaceChildren(...on.length ? on.map(({ id, f, p }) => row(id, p?.n || f.n, p ? app.where(p) : 'ไม่ได้ออนไลน์ในเซิฟนี้', heart(id, p?.n || f.n), talk(id, p?.n || f.n), ...(p ? [btn('go', 'ชวน', `ชวน ${p.n} เล่นเกม`, () => { d.close(); app.invite(p); })] : []), btn('del', 'ลบ', `ลบ ${f.n} ออกจากเพื่อน`, () => { if (!confirm(`ลบ ${p?.n || f.n} ออกจากเพื่อน? ข้อความที่คุยกันในเครื่องนี้จะถูกลบด้วย`)) return; const q = here(id); chat.drop(id); save(b => { delete b.f[id]; }); if (q) { told.set(q.c + 'gone', Date.now()); say(q, 'gone'); } }))) : [el('p', 'fine', 'ยังไม่มีเพื่อน กดปุ่มรูปคนมีเครื่องหมายบวกในรายชื่อผู้เล่นออนไลน์ หรือใส่รหัสเพื่อนด้านบน')]);
    $('#frOut').replaceChildren(...out.length ? [el('h3', '', `รอตอบรับ ${out.length}`), ...out.map(([id, q]) => row(id, q.n || show(id), q.n ? 'รอตอบรับ' : 'จะส่งเมื่อออนไลน์พร้อมกัน', btn('del', 'ยกเลิก', `ยกเลิกคำขอถึง ${q.n || show(id)}`, () => save(b => { delete b.out[id]; }))))] : []);
  }
  $('#bFr').addEventListener('click', () => { db = load(); $('#frNote').textContent = ''; d.showModal(); d.scrollTop = 0; draw(); app.cards.list(Object.keys(db.f)); });
  const look = e => { const r = e.target.closest('.fr1[data-p]'); if (r && !e.target.closest('button')) app.profile(whois(r.dataset.p)); }; d.addEventListener('click', look); d.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.who1')) { e.preventDefault(); look(e); } });
  $('#frAdd').addEventListener('submit', e => { e.preventDefault(); byCode($('#frCode').value); });
  $('#frCopy').addEventListener('click', async () => { if (!me) return; try { await navigator.clipboard.writeText(show(me.p)); toast('คัดลอกรหัสเพื่อนแล้ว'); } catch { toast(`รหัสของคุณคือ ${show(me.p)}`); } });
  addEventListener('storage', e => { if (e.key === KEY) { db = load(); draw(); app.changed(); } }); draw();
  // For the list of people online: '' stranger, 'f' friend, 'o' asked, 'i' asked me, null cannot be asked
  return { who: whois, ago, draw, nameOf: id => db.f[id]?.n || '', tell: id => { const p = here(id); if (p) say(p, 'heart'); }, chat: p => chat.open(p.id), unread: p => p.id ? chat.unread(p.id) : 0, code: () => me ? show(me.p) : '', card, see, hear, ask, state: p => !p.id || !me || p.id === me.p ? null : p.id in db.f ? 'f' : outKey(p.id) ? 'o' : p.id in db.in ? 'i' : '' };
};
