// The game's data can be tied to a LINE account, so that it follows its owner to another phone. Nobody has to: without LINE everything stays as it is.
// LIFF is the id of the LIFF app (LINE Developers), SAVE the address of the server function in server/. While one of them is empty there is no button.
const LINE = window.BEAR_LINE || { LIFF: '2013499011-iwaCVIWw', SAVE: 'https://pktfwwsorhzokvtnkakf.supabase.co/functions/v1/line' };
const Line = app => {
  const { $, store } = app, d = $('#dLine'), btn = $('#bLine'), ME = 'bc-ln', BASE = 'bc-lnb', ASIDE = 'bc-lna', ls = k => store('localStorage', k), put = (k, v) => store('localStorage', k, v);
  // What belongs to the person. What belongs to the device (volume, scenery, the owner's own tools) stays out.
  const KEYS = ['bc-me', 'bc-stats', 'bc-luck', 'bc-char', 'bc-wear', 'bc-horn', 'bc-pay', 'bc-paid', 'bc-ref', 'bc-wal', 'bc-key', 'bc-fr'];
  const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, arr = v => Array.isArray(v) ? v : [], num = v => Number.isFinite(v) ? v : 0, same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const full = () => { const o = {}; for (const k of KEYS) { const v = ls(k); if (v !== null && v !== undefined) o[k] = v; } return o; };
  // Pictures of slips are too heavy to travel; they stay on the device that sends them.
  const snap = () => { const o = full(); if (o['bc-pay']) o['bc-pay'] = arr(o['bc-pay']).map(r => { const { slip, ...q } = obj(r); return q; }); return JSON.stringify(o); };
  const parse = t => { try { return obj(JSON.parse(t)); } catch { return {}; } };

  /* ----- two devices at once: what each has gained since they last agreed (b) counts ----- */
  const add = (b, m, t) => Math.max(0, num(t) + num(m) - num(b)), newer = (b, m, t) => same(b, m) ? t : m;
  const counts = (b, m, t) => { b = obj(b); m = obj(m); t = obj(t); const o = {}; for (const k of new Set([...Object.keys(m), ...Object.keys(t)])) { const n = add(b[k], m[k], t[k]); if (n) o[k] = n; } return o; };
  const total = s => { let n = num(s.exp); for (let l = 1; l < Math.min(Frames.TOP, num(s.lv)); l++) n += Frames.need(l); return n; };
  const perDay = (b, m, t, d, n) => { const x = m[d] || '', y = t[d] || ''; return x === y ? [x, add(b[d] === x ? b[n] : 0, m[n], t[n])] : x > y ? [x, num(m[n])] : [y, num(t[n])]; };
  function luck(b, m, t) {
    b = obj(b); const o = { ...t }; for (const k of ['tk', 'gem', 'g', 'hg', 'hm', 'ha', 'hp']) o[k] = add(b[k], m[k], t[k]); o.g = Math.min(o.g, 1e6); o.hg = Math.min(o.hg, Frames.HAIR.SURE - 1); o.hm = Math.min(o.hm, Frames.HAIR.SURE - 1); o.ha = Math.min(o.ha, Frames.HAIR.SURE - 1);
    let n = Math.max(0, total(t) + total(m) - total({ lv: 1, exp: 0, ...b })), lv = 1; while (lv < Frames.TOP && n >= Frames.need(lv)) n -= Frames.need(lv++); o.lv = lv; o.exp = lv < Frames.TOP ? n : 0;
    o.hp = Math.min(o.hp, Pets.SURE - 1); o.pet = Pets.merge(b.pet, m.pet, t.pet); o.own = counts(b.own, m.own, t.own); o.hair = counts(b.hair, m.hair, t.hair); o.wear = newer(b.wear, m.wear, t.wear); o.all = m.all || t.all ? 1 : 0; o.day = [m.day || '', t.day || ''].sort()[1]; [o.sd, o.sn] = perDay(b, m, t, 'sd', 'sn'); [o.rd, o.rn] = perDay(b, m, t, 'rd', 'rn'); o.st = Math.max(num(m.st), num(t.st));
    o.gv = Math.max(num(m.gv), num(t.gv)); if (o.gv && num(m.gv) === num(t.gv) && num(b.gv) < o.gv && o.gv === Frames.GIFT.id) o.tk = Math.max(0, o.tk - Frames.GIFT.n); // taken on both devices: counts once
    o.ck = [m.ck || '', t.ck || ''].sort()[1]; o.cn = add(b.cn, m.cn, t.cn); if (o.ck && m.ck === t.ck && b.ck !== o.ck && o.cn) { o.cn--; o.tk = Math.max(0, o.tk - Frames.CHECK[o.cn % Frames.CHECK.length]); } return o; // checked in on both devices on one day: counts once
  }
  // Payments go by their number: new ones from both sides, without those that either side has already put into the sum (bc-paid).
  function pays(b, m, t) { const id = a => new Map(arr(a).map(r => [obj(r).id, r])), B = id(b), M = id(m), T = id(t), o = []; for (const k of new Set([...T.keys(), ...M.keys()])) if (!B.has(k) || M.has(k) && T.has(k)) o.push(!M.has(k) ? T.get(k) : !T.has(k) ? M.get(k) : newer(B.get(k), M.get(k), T.get(k))); return o.sort((x, y) => num(x.at) - num(y.at)); }
  const each = (b, m, t) => { b = obj(b); m = obj(m); t = obj(t); const o = {}; for (const k of new Set([...Object.keys(t), ...Object.keys(m)])) { const x = arr(m[k]), y = arr(t[k]), z = arr(b[k]); o[k] = Array.from({ length: Math.max(x.length, y.length) }, (_, i) => add(z[i], x[i], y[i])); } return o; };
  const HOW = {
    'bc-luck': luck, 'bc-stats': each, 'bc-pay': pays, 'bc-ref': (b, m, t) => [...new Set([...arr(t), ...arr(m)])].slice(-1000), 'bc-paid': (b, m, t) => ({ b: add(obj(b).b, m.b, t.b), q: add(obj(b).q, m.q, t.q) }),
    'bc-horn': (b, m, t) => { const [d, n] = perDay(obj(b), m, t, 'd', 'n'); return { d, n, b: add(obj(b).b, m.b, t.b) }; }, 'bc-fr': (b, m, t) => { const o = {}; for (const k of ['f', 'out', 'in', 'no']) { const B = obj(obj(b)[k]), M = obj(obj(m)[k]), T = obj(obj(t)[k]); o[k] = {}; for (const i of new Set([...Object.keys(T), ...Object.keys(M)])) if (!(i in B) || i in M && i in T) o[k][i] = T[i] || M[i]; } for (const i of Object.keys(o.f)) { delete o.in[i]; delete o.out[i]; } return o; }, 'bc-wal': (b, m, t) => t, 'bc-key': (b, m, t) => t };
  function mix(b, m, t) { b = parse(b); m = parse(m); t = parse(t); const o = {}; for (const k of KEYS) { const v = !(k in t) ? m[k] : !(k in m) ? t[k] : (HOW[k] || newer)(b[k], m[k], t[k]); if (v !== undefined) o[k] = v; } return JSON.stringify(o); }

  /* ----- the server ----- */
  const say = (t, bad) => { const e = $('#lnNote'); e.textContent = t; e.className = bad ? 'bad' : ''; };
  async function call(o, last) {
    const s = JSON.stringify(o), r = await fetch(LINE.SAVE, { method: 'POST', headers: { 'content-type': 'application/json' }, body: s, keepalive: !!last && s.length < 6e4 }); // what a closing page may still send is limited
    const a = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(Error(a.error || 'server'), { code: r.status }); return a;
  }
  const mine = () => { const s = ls(ME); return s && typeof s.tok === 'string' ? s : null; }, bare = o => { const l = obj(o['bc-luck']); return !arr(o['bc-pay']).length && !o['bc-paid'] && num(l.lv) < 2 && !num(l.exp) && !num(l.gem) && !Object.keys(obj(l.own)).length && !Object.keys(obj(l.hair)).length && !Object.keys(obj(obj(l.pet).p)).length && !Object.keys(obj(obj(l.pet).g)).length; };
  let busy = false, held = false, asked = 0;
  // Writes somebody's data into this browser and starts afresh with it. From here on the old page may not write any more.
  function write(o, slips) { const had = new Map(arr(ls('bc-pay')).map(r => [obj(r).id, obj(r).slip])); for (const k of KEYS) { let v = o[k]; if (k === 'bc-pay' && slips) v = arr(v).map(r => had.get(r.id) ? { ...r, slip: had.get(r.id) } : r); put(k, v === undefined ? null : v); } }
  const again = () => { held = window.BEAR_HOLD = true; location.reload(); };
  function land(st, text, base, v) { write(parse(text), true); put(BASE, base); put(ME, { ...st, v, at: Date.now() }); again(); }
  async function sync(force, last) {
    if (busy || held || !mine() || !navigator.onLine) return; busy = true;
    try {
      const st = mine(), base = ls(BASE) || '', now = snap(); if (now === base && !force && Date.now() - asked < 3e5) return; const wasV = st.v;
      const r = now === base ? await call({ do: 'get', tok: st.tok, v: st.v }) : await call({ do: 'put', tok: st.tok, v: st.v, d: now }, last); asked = Date.now(); const cur = mine(); if (!cur || cur.tok !== st.tok || cur.v !== wasV) return; // another tab was quicker
      if (typeof r.d !== 'string') { put(BASE, now); put(ME, { ...st, v: r.v, at: Date.now() }); }
      else if (app.free()) { const m = snap(); if (m === r.d) { put(BASE, m); put(ME, { ...st, v: r.v, at: Date.now() }); } else if (!base) choose({ ...st, v: r.v }, r.d, full(), parse(r.d)); else land(st, m === base ? r.d : mix(base, m, r.d), r.d, r.v); } // never in the middle of a game: then it waits
    } catch (e) { if (e.code === 401) { drop(); app.toast('ต้องเชื่อม LINE ใหม่อีกครั้ง ข้อมูลในเครื่องยังอยู่ครบ'); } } finally { busy = false; draw(); }
  }

  /* ----- signing in ----- */
  let sdk = null; const load = () => sdk ||= (window.liff ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://static.line-scdn.net/liff/edge/2/sdk.js'; s.onload = ok; s.onerror = no; document.head.append(s); })).then(() => liff.init({ liffId: LINE.LIFF })).catch(e => { sdk = null; throw e; });
  const tidyUrl = () => { try { history.replaceState(null, '', location.pathname + location.hash); } catch { /* stays */ } };
  async function enter() { // the button was pressed, or LINE has just sent us back
    say('กำลังเชื่อมกับ LINE…'); $('#lnGo').disabled = true;
    try {
      await load(); const t = liff.isLoggedIn() ? liff.getDecodedIDToken() : null;
      if (!t || t.exp * 1000 < Date.now() + 6e4) { if (liff.isLoggedIn()) liff.logout(); store('sessionStorage', ME, 1); return liff.login({ redirectUri: location.origin + location.pathname }); }
      store('sessionStorage', ME, null); tidyUrl(); const r = await call({ do: 'in', id: liff.getIDToken() }), st = { tok: r.tok, v: r.v, n: String(t.name || '').slice(0, 30), at: Date.now() };
      if (typeof r.d !== 'string') return first(st); const here = full(), there = parse(r.d); if (snap() === r.d || bare(here)) { return land(st, r.d, r.d, r.v); } if (bare(there)) return first(st);
      choose(st, r.d, here, there);
    } catch (e) { console.error(e); store('sessionStorage', ME, null); say('เชื่อมกับ LINE ไม่สำเร็จ ลองอีกครั้ง ข้อมูลในเครื่องยังอยู่ครบ', true); } finally { $('#lnGo').disabled = false; }
  }
  // This device's data becomes the account's.
  async function first(st) {
    const now = snap(), r = await call({ do: 'put', tok: st.tok, v: st.v, d: now, over: 1 }); if (typeof r.d === 'string') throw Error('busy'); put(BASE, now); put(ME, { ...st, v: r.v, at: Date.now() }); if (st.n) app.named(st.n); draw(); say('เชื่อมแล้ว ข้อมูลเดิมในเครื่องนี้ผูกกับ LINE ของคุณแล้ว'); app.toast('เชื่อม LINE แล้ว');
  }
  const facts = o => { const l = obj(o['bc-luck']), n = v => num(v).toLocaleString('en'); return `${obj(obj(o['bc-me']).a).n || 'ไม่มีชื่อ'} · Lv.${n(l.lv) || 1} · ${n(l.gem)} เพชร · ${n(l.tk)} คูปอง · ของกาชา ${Object.keys(obj(l.own)).length + Object.keys(obj(l.hair)).length} ชิ้น`; };
  function choose(st, text, here, there) {
    d.dataset.v = 'two'; say(''); $('#lnThere small').textContent = facts(there); $('#lnHere small').textContent = facts(here); const shut = v => { $('#lnThere').disabled = $('#lnHere').disabled = v; }; shut(false); if (!d.open) d.showModal();
    $('#lnThere').onclick = () => { put(ASIDE, here); if (!same(ls(ASIDE), here)) return say('ที่เก็บข้อมูลในเครื่องนี้เต็ม จึงยังไม่เปลี่ยนอะไร', true); land(st, text, text, st.v); };
    $('#lnHere').onclick = async () => { shut(true); try { await first(st); } catch { say('บันทึกไม่สำเร็จ ลองอีกครั้ง', true); shut(false); } };
  }
  const drop = () => { for (const k of [ME, BASE]) put(k, null); };
  async function leave(erase) {
    const st = mine(); if (!st) return; say('รอสักครู่…'); if (!erase) await sync(true); if (held) return; const now = mine(); if (!now) return;
    try { await call({ do: erase ? 'del' : 'out', tok: now.tok }); } catch { if (erase) return say('ลบไม่สำเร็จ ลองอีกครั้ง', true); }
    const old = ls(ASIDE); drop(); try { if (window.liff && liff.isLoggedIn()) liff.logout(); } catch { /* not signed in there */ }
    if (old) { write(old); put(ASIDE, null); return again(); } draw(); say(erase ? 'ลบข้อมูลที่เก็บไว้กับ LINE แล้ว ข้อมูลในเครื่องนี้ยังอยู่' : 'เลิกเชื่อมแล้ว ข้อมูลในเครื่องนี้ยังอยู่');
  }

  function draw() {
    const st = mine(); btn.classList.toggle('on', !!st); btn.querySelector('span').textContent = st ? 'เชื่อมแล้ว' : 'เชื่อม LINE'; btn.querySelector('small').textContent = st ? st.n || 'ข้อมูลปลอดภัย' : 'กันของหาย'; if (d.dataset.v !== 'two' || st) d.dataset.v = st ? 'on' : 'off';
    if (st) $('#lnAt').textContent = snap() === ls(BASE) ? `บันทึกล่าสุด ${new Date(st.at).toLocaleString('th-TH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}` : 'มีข้อมูลใหม่ กำลังรอบันทึก';
    $('#lnBack').hidden = !ls(ASIDE);
  }
  let sure = 0;
  return { mix, sync, start() {
    if (!LINE.LIFF || !LINE.SAVE) return; btn.hidden = false; draw();
    btn.addEventListener('click', () => { if (d.dataset.v === 'two') d.dataset.v = 'off'; say(''); sure = 0; $('#lnDel').textContent = 'ลบข้อมูลที่เก็บไว้กับ LINE'; draw(); d.showModal(); }); $('#lnGo').addEventListener('click', enter); $('#lnOut').addEventListener('click', () => leave(false));
    $('#lnDel').addEventListener('click', () => { if (!sure) { sure = 1; $('#lnDel').textContent = 'กดอีกครั้งเพื่อลบถาวร'; return; } sure = 0; $('#lnDel').textContent = 'ลบข้อมูลที่เก็บไว้กับ LINE'; leave(true); });
    const q = new URLSearchParams(location.search), back = q.has('code') && (q.has('liffClientId') || q.has('state')) || store('sessionStorage', ME) === 1; // the way back from LINE, or a page opened inside LINE
    if (!mine() && back) { if (q.has('error')) { store('sessionStorage', ME, null); tidyUrl(); } else { draw(); d.showModal(); enter(); } } else if (!mine() && q.has('liff.state')) { draw(); d.showModal(); }
    sync(true); setInterval(() => sync(), 6e4); document.addEventListener('visibilitychange', () => sync(!document.hidden, document.hidden));
  } };
};
