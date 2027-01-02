// The profile of somebody else, and hearts: one a day for each friend. What is shown of a player who is away comes from the server (server/card.ts), where every page leaves
// its own player's profile: name, level, looks, games won. Never coupons, gems or photos. Each request is signed with the player's key.
const Cards = app => {
  const { $, el } = app, URL_ = window.BEAR_CARD ?? 'https://pktfwwsorhzokvtnkakf.supabase.co/functions/v1/card', d = $('#dPf'), go = $('#pfHeart'), cv = $('#pfView'), spin = Spin.hand(cv, $('#pfSpin')), isId = v => typeof v === 'string' && /^[0-9a-f]{16}$/.test(v), num = (v, hi) => Number.isInteger(v) && v >= 0 && v <= hi ? v : 0, n0 = n => n.toLocaleString('en');
  const info = new Map(); let at = null, hearts = 0, sent = '', sentAt = 0, busy = false, going = false, box = {}, wait = 0; // info: id -> {h hearts, g I gave one today, c profile, at}
  async function call(what, o) {
    if (!URL_) throw Error('off'); const me = await app.self(), t = Math.round(Purse.now()), s = JSON.stringify(o), sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, me.s, new TextEncoder().encode(`bear-card|${what}|${t}|${s}`));
    const r = await fetch(URL_, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ do: what, k: me.k, t, d: s, s: btoa(String.fromCharCode(...new Uint8Array(sig))) }), signal: AbortSignal.timeout(12000) }), a = await r.json().catch(() => ({})); if (!r.ok) throw Error(a.error || 'server'); return a;
  }
  /* my own profile goes up when it has changed; the answer says who gave me a heart */
  async function post(force) {
    const c = app.mine(), s = JSON.stringify(c); if (!c || document.hidden && !force || !force && (s === sent && Date.now() - sentAt < 18e5 || Date.now() - sentAt < 6e4)) return; sentAt = Date.now();
    try { const a = await call('me', { c }); sent = s; hearts = num(a.h, 1e9); const l = Array.isArray(a.new) ? a.new : []; if (!l.length) return; const f = [...new Set(l.map(app.nameOf).filter(Boolean))]; app.toast(f.length ? `${f.slice(0, 3).join(', ')}${f.length > 3 ? ` และอีก ${f.length - 3} คน` : ''} ส่งใจให้คุณ` : `มีคนส่งใจให้คุณ ${n0(l.length)} ดวง`); app.beep(659, 880, 1175); rain(); } catch { /* next time */ }
  }
  setInterval(() => post(), 20000);
  // Hearts that rise over whatever is open.
  function rain(from) {
    if (app.calm) return; const host = document.querySelector('dialog[open]:last-of-type') || document.body, r = from?.getBoundingClientRect(), b = el('div', 'hfly'); b.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 14; i++) { const e = el('i'); e.innerHTML = HEART; e.style.left = (r ? r.left + r.width * (.2 + Math.random() * .6) : innerWidth * (.15 + Math.random() * .7)) + 'px'; e.style.top = (r ? r.top : innerHeight * .85) + 'px'; e.style.setProperty('--x', `${Math.round(Math.random() * 120 - 60)}px`); e.style.setProperty('--s', (.6 + Math.random() * .9).toFixed(2)); e.style.animationDelay = Math.random() * .5 + 's'; b.append(e); } (d.open ? d : host).append(b); setTimeout(() => b.remove(), 2600);
  }
  const learn = l => { for (const x of Array.isArray(l) ? l : []) if (isId(x?.p)) info.set(x.p, { ...info.get(x.p), h: num(x.h, 1e9), g: x.g ? 1 : 0, ...('c' in x && { c: x.c, at: x.at }), day: Purse.day() }); };
  const of = id => { const i = info.get(id); return i && { ...i, g: i.day === Purse.day() ? i.g : 0 }; };
  // The hearts of all friends, for the list of friends.
  let listed = 0; async function list(ids) { if (!ids.length || Date.now() - listed < 15000) return; listed = Date.now(); try { const a = ids.length === 1 ? await call('get', { ids: [ids[0], '0000000000000000'] }) : await call('get', { ids }); learn(a.l); app.changed(); } catch { listed = 0; } }
  async function give(id, by) {
    if (busy || !isId(id) || of(id)?.g) return; busy = true; draw();
    try { const a = await call('heart', { to: id }); if (a.full) app.toast('วันนี้ส่งใจครบแล้ว พรุ่งนี้ส่งต่อได้'); else { learn([{ p: id, h: a.h, g: 1 }]); if (a.ok) { app.tell(id); rain(by); app.beep(784, 988, 1319); app.toast(`ส่งใจให้ ${app.nameOf(id) || 'เพื่อน'} แล้ว`); } else app.toast('วันนี้ส่งใจให้เพื่อนคนนี้แล้ว'); } } catch { app.toast('ส่งใจไม่ได้ในตอนนี้ ลองอีกครั้ง'); } busy = false; draw(); app.changed();
  }

  /* the window; p: {id, c, n, a, where} as known here */
  const read = c => c && typeof c === 'object' ? { n: app.text(c.n, 20), lv: num(c.lv, 1000), look: app.cleanLook(c.look), col: num(c.col, 1e5), st: Object.fromEntries(['net', 'wolf', 'uno', 'race'].map(k => [k, [num(c.st?.[k]?.[0], 1e6), num(c.st?.[k]?.[1], 1e6)]])) } : null;
  function draw() {
    if (!at || !d.open) return; const p = app.now(at), i = of(p.id), c = read(i?.c), look = c?.look, st = app.state(p), has = !!look; $('#pfP').src = app.img(p.a).src; $('#pfN').textContent = p.n || c?.n || 'เพื่อน'; const lv = app.lv(p.a) || c?.lv; $('#pfL').textContent = (lv ? `Lv ${lv} · ` : '') + (p.on ? p.at : i?.at && c ? `เข้าเกมล่าสุด${app.ago(i.at)}` : 'ไม่ได้ออนไลน์ในเซิฟนี้'); $('#pfS').replaceChildren(...app.tags(p.a)); $('#pfL').classList.toggle('on', !!p.on);
    $('#pfH b').textContent = i ? n0(i.h) : '…'; d.classList.toggle('bare', !has); const pet = look?.pt;
    $('#pfI').replaceChildren(...(c ? [['สัตว์เลี้ยง', pet ? `${pet[2] || Pets.name(pet[0])} Lv ${pet[1]}` : 'ไม่ได้พามา'], ['ของสะสม', `${n0(c.col)} แบบ`], ...[['หมากฮอส', 'net'], ['Werewolf', 'wolf'], ['อูโน่', 'uno'], ['แข่งสัตว์', 'race']].map(([t, k]) => [t, `${n0(c.st[k][0])} ชนะ ${n0(c.st[k][1])} แพ้`])] : []).map(([t, v]) => { const e = el('div'); e.append(el('dt', '', t), el('dd', '', v)); return e; }));
    $('#pfNo').hidden = !!c || wait > 0; $('#pfNo').textContent = at.bad ? 'โหลดข้อมูลไม่ได้ในตอนนี้ ลองเปิดใหม่อีกครั้ง' : 'จะเห็นตัวละครและสถิติเมื่อเพื่อนเข้าเกมอีกครั้ง';
    go.hidden = st !== 'f'; go.disabled = busy || !i || !!i.g; go.querySelector('span').textContent = i?.g ? 'ส่งใจวันนี้แล้ว' : 'ส่งใจ'; $('#pfChat').hidden = st !== 'f'; $('#pfAdd').hidden = st === 'f' || st === null; $('#pfAdd').disabled = st === 'o'; $('#pfAdd').textContent = st === 'o' ? 'ขอเป็นเพื่อนแล้ว' : st === 'i' ? 'รับเป็นเพื่อน' : 'เพิ่มเพื่อน'; $('#pfInv').hidden = !p.on || !p.e;
    if (has) { at.look = look; if (!going) { going = true; app.dress(look); app.ready().then(() => requestAnimationFrame(frame), () => { going = false; }); } }
  }
  function frame(t) { if (!d.open || !at?.look) { going = false; return; } app.paint(cv, t, spin.tick(t), at.look, box); requestAnimationFrame(frame); }
  async function open(p) {
    at = { ...p }; box = {}; spin.reset(); cv.getContext('2d').clearRect(0, 0, cv.width, cv.height); if (!d.open) d.showModal(); d.scrollTop = 0; const mineNow = at, one = isId(p.id); wait++; draw(); if (!one) { wait--; return draw(); }
    try { learn((await call('get', { ids: [p.id] })).l); } catch { mineNow.bad = true; } wait--; if (at === mineNow) { if (at.look) app.dress(at.look); draw(); }
  }
  const HEART = '<svg viewBox="0 0 24 24"><path d="M12 21C5 15.500 2 12 2 8a5.300 5.300 0 0 1 10-2.600A5.300 5.300 0 0 1 22 8c0 4-3 7.500-10 13z" fill="currentColor"/></svg>';
  go.addEventListener('click', () => give(at.id, go)); for (const [id, f] of [['#pfChat', p => app.chat(p)], ['#pfAdd', p => app.ask(p)], ['#pfInv', p => app.invite(p)]]) $(id).addEventListener('click', () => { const p = app.now(at); if (id !== '#pfAdd') d.close(); f(p); draw(); });
  d.addEventListener('close', () => { at = null; });
  return { open, draw, post, list, of, give, HEART, hearts: () => hearts };
};
