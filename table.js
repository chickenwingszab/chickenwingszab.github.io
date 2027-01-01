// A table for games with hidden hands. The browser of whoever starts the game deals and referees:
// it sends everyone the public part and seals each player's hand with a key only the two share.
// A deputy keeps a sealed copy and takes over if the dealer drops. (Werewolf has its own, older copy of this.)
// spec: {id, min, max, cfg, cleanCfg, create, act, timeout, quit, secs, over, pub, priv, bot, cleanPub, cleanPriv, stale, heard, render}
const Table = (app, spec) => {
const { cid, img, el, src, toast, store } = app, ID = /^[0-9a-f]{12}$/, now = () => Date.now();
const BOTS = [['ถั่วแดง', 'p5'], ['ส้มจี๊ด', 'p6'], ['ปุยฝ้าย', 'p3'], ['น้ำผึ้ง', 'p2'], ['ข้าวตัง', 'p8'], ['หมูตุ๋น', 'p9'], ['ลูกพีช', 'p1'], ['โกโก้', 'p7']];
let room = null, H = null, V = null, P = null, B = null, cfg = { ...spec.cfg, bots: 0 }, joined = 1, closed = '', pend = null, heardAt = 0, asked = 0, sent = {}, copyT = 0, pair = null;
const secret = new Map(), pics = new Map(), note = t => app.had(t) || app.note(t), DEAL = spec.dealer || 'คนแจกไพ่';
const local = () => !!room?.info.local, here = () => room ? [...room.members.values()].filter(m => !m.gone) : [];
const boss = () => !room ? cid : [...here(), { c: cid, j: room.born }].sort((a, b) => a.j - b.j || (a.c < b.c ? -1 : 1))[0].c, leads = () => !!room && boss() === cid;
const G = () => V && V.d.id !== closed ? V.d : null, on = () => !!G() && G().ph !== 'end', mine = () => G()?.pl.find(p => p.c === cid), playing = () => on() && !!mine() && !mine().o;
const who = c => { const p = G()?.pl.find(x => x.c === c), m = room?.members.get(c); return { n: p?.n || (c === cid ? app.name() : m?.n) || 'เพื่อน', a: c === cid ? app.pic() : p?.b ? p.a : m?.a || pics.get(c) || 'p1' }; };
const comers = () => [...(joined ? [{ c: cid, n: app.name(), rd: joined }] : []), ...here().filter(m => m.rd).map(m => ({ c: m.c, n: m.n, rd: m.rd }))].sort((a, b) => a.rd - b.rd || (a.c < b.c ? -1 : 1)).slice(0, spec.max);
const seats = () => { const p = comers(); return p.concat(BOTS.slice(0, Math.min(cfg.bots, spec.max - p.length)).map(([n, a], i) => ({ c: 'b0700000000' + i, n, a, bot: true }))); };

/* ---------- sealed messages ---------- */
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))), un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), EC = { name: 'ECDH', namedCurve: 'P-256' };
async function prepare() { if (!pair) { const k = await crypto.subtle.generateKey(EC, false, ['deriveKey']); pair = { k, pub: b64(await crypto.subtle.exportKey('raw', k.publicKey)) }; } }
async function keyOf(c) {
  const k = room?.members.get(c)?.k; if (!k) return null;
  if (!secret.has(k)) secret.set(k, crypto.subtle.importKey('raw', un64(k), EC, false, []).then(p => crypto.subtle.deriveKey({ name: 'ECDH', public: p }, pair.k.privateKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])).catch(() => null));
  return secret.get(k);
}
async function whisper(t, to, x) { const r = room, k = await keyOf(to); if (k && r === room) r.send({ t, to, d: await Net.seal(JSON.stringify(x), k) }); }
async function opened(from, d) { const k = await keyOf(from); if (!k || typeof d !== 'string') return null; try { return JSON.parse(await Net.unseal(d, k)); } catch { return null; } }

/* ---------- the dealer ---------- */
function begin() {
  const pl = seats(); if (pl.length < spec.min) return toast(`ต้องมีผู้เล่นอย่างน้อย ${spec.min} คน`);
  sent = {}; H = { G: spec.create(uid(), pl, cfg), term: Math.max((V?.term || 0) + 1, Math.floor(now() / 1000)), q: 0 }; stage(); out(); room.list();
}
function stage() { H.key = H.G.n + H.G.ph; H.at = now(); H.end = H.at + spec.secs(H.G) * 1000; }
function out() {
  if (H.key !== H.G.n + H.G.ph) stage();
  const g = H.G; H.q++; H.said = now(); H.bot = spec.bot(g); if (H.bot) H.bot.at = now() + H.bot.wait;
  const m = { t: 't', term: H.term, q: H.q, h: cid, left: H.end - now(), d: spec.pub(g) }; room.send(m);
  // Hands first, so the screen never shows a new turn with an old hand.
  for (const p of g.pl) if (!p.bot && sent[p.c] !== p.v) { sent[p.c] = p.v; if (p.c !== cid) hand(p.c); }
  const me = spec.priv(g, cid); if (me) P = spec.cleanPriv(JSON.parse(JSON.stringify(me)));
  hearPub(cid, JSON.parse(JSON.stringify(m))); keep(); if (!copyT && !local()) copyT = setTimeout(copy, 700);
}
const hand = c => { const x = H && spec.priv(H.G, c); if (x) whisper('tp', c, x); };
function copy() { copyT = 0; if (!H || !room) return; H.mirror = now() + 6000; const d = here().sort((a, b) => a.j - b.j)[0]; if (d) whisper('tb', d.c, { G: H.G, left: H.end - now(), term: H.term }); }
const keep = () => store('sessionStorage', 'bc-' + spec.id, H ? { id: room.info.id, G: H.G, left: H.end - now(), term: H.term, q: H.q } : null);
function take(x, term, q) { H = { G: x.G, term, q }; stage(); H.end = now() + Math.max(5000, x.left || 0); sent = {}; out(); }
function doAct(c, a) { if (!H || !a || typeof a !== 'object') return; if ((a.n === undefined || a.n === H.G.n) && spec.act(H.G, c, a)) out(); else if (c !== cid) hand(c); }
// Nobody waits a whole turn for a player who has dropped off.
const away = (c, t) => { if (!c || c === cid || t - H.at < 6000 || t - room.born < 15000 || H.G.pl.find(p => p.c === c)?.bot) return false; const m = room.members.get(c); return !m || !!m.gone; };
function run() {
  const g = H.G, t = now(); let ch = false;
  if (g.ph === 'end') { if (t - H.at > 16000) { H = null; keep(); } else if (t - H.said > 4000) out(); return; }
  if (t - room.born > 30000) for (const p of g.pl) if (!p.out && !p.bot && p.c !== cid && !room.members.has(p.c)) { spec.quit(g, p.c); ch = true; }
  if (g.ph !== 'end' && !ch) { if (H.bot && t >= H.bot.at) { const b = H.bot; H.bot = null; b.run(); ch = true; } else if (t >= H.end || spec.due?.(g) || away(spec.turn(g), t)) { if (spec.timeout(g) !== 'wait') ch = true; } }
  if (ch) return out();
  if (t - H.said > 4000) { const b = H.bot; out(); if (b && H) H.bot = b; }
  if (H && t > (H.mirror || 0)) copy();
}

/* ---------- what arrives ---------- */
function hearPub(from, m) {
  const d = m.d && typeof m.d.id === 'string' && ID.test(m.d.id) ? spec.cleanPub(m.d) : null; if (!d || !Number.isFinite(m.term) || !Number.isFinite(m.q) || m.h !== from) return;
  if (V && (m.term < V.term || (m.term === V.term && m.q <= V.q))) return;
  if (H && from !== cid) { H = null; keep(); }
  const was = V && V.d.id === d.id ? V.d : null; heardAt = now(); if (!was) closed = '';
  V = { term: m.term, q: m.q, h: from, d, end: now() + Math.min(600000, Math.max(0, +m.left || 0)) };
  if (pend && (pend.a.n !== d.n || pend.v !== d.v)) pend = null;
  spec.heard(d, was); if (!was || was.ph !== d.ph) { app.push(); room.list(); } render();
}
async function hear(m, x) {
  if (!room) return;
  if (x.t === 't') return hearPub(m.c, x);
  if (x.t === 'tq') { if (H) hand(m.c); return; }
  if (x.to !== cid || !['tp', 'ta', 'tb'].includes(x.t)) return;
  const r = room, d = await opened(m.c, x.d); if (!d || r !== room) return;
  if (x.t === 'ta') doAct(m.c, d);
  if (x.t === 'tp' && !H) { const p = spec.cleanPriv(d); if (p && !(P && P.id === p.id && p.v < P.v)) { P = p; render(); } }
  if (x.t === 'tb' && m.c === V?.h && d.G?.id) B = d;
}
// turn: only valid while this turn lasts, so it can be repeated safely if it got lost.
function act(a, turn = true) { if (!on()) return; if (turn) { a.n = G().n; pend = { a, at: now(), v: G().v }; } V.h === cid ? doAct(cid, a) : whisper('ta', V.h, a); render(); }
const render = () => { if (room && app.active()) { spec.render(); app.crowd(); } };
function beat() {
  if (!room || !app.active()) return; const t = now(); for (const m of room.members.values()) pics.set(m.c, m.a);
  if (H) run();
  else if (on()) {
    const quiet = t - heardAt;
    if (B && B.G.id === V.d.id && B.G.ph !== 'end' && quiet > (room.members.has(V.h) ? 12000 : 3000)) { const b = B; B = null; note(DEAL + 'หลุด เครื่องของคุณดูแลเกมต่อแล้ว'); take(b, V.term + 1, 0); }
    else if (quiet > 50000) { note(DEAL + 'หลุดไป เกมนี้จบกลางคัน'); closed = V.d.id; render(); }
    else if (mine() && spec.stale(G(), P, mine()) && t - asked > 1500) { asked = t; room.send({ t: 'tq' }); }
    if (pend && t - pend.at > 2500) { pend.at = t; whisper('ta', V.h, pend.a); }
  }
  spec.clock(V && on() ? Math.max(0, Math.ceil((V.end - t) / 1000)) : null);
}
setInterval(beat, 200); Net.tick(beat);

/* ---------- the waiting room ---------- */
const btn = (t, cls, f) => { const b = el('button', cls, t); b.type = 'button'; b.addEventListener('click', f); return b; };
const change = c => { cfg = { ...cfg, ...c }; app.push(); render(); };
const step = (label, val, dec, inc) => { const e = el('div', 'step'), a = btn('−', '', dec), b = btn('+', '', inc); a.setAttribute('aria-label', 'ลด' + label); b.setAttribute('aria-label', 'เพิ่ม' + label); a.disabled = b.disabled = !leads(); e.append(el('span', '', label), a, el('b', '', val), b); return e; };
const waitKey = () => { const chief = room.members.get(boss()); if (!leads() && chief?.cfg) cfg = chief.cfg; return JSON.stringify([leads(), joined > 0, cfg, seats().map(p => [p.c, p.n, who(p.c).a.slice(-12)])]); };
const people = () => seats().map(p => { const e = el('div', 'fk'), a = el('span', 'av2'); a.append(img(src(p.bot ? p.a : who(p.c).a))); e.append(a, el('b', '', p.n + (p.c === cid ? ' (คุณ)' : '')), el('small', '', p.bot ? 'บอท' : p.c === boss() ? 'หัวหน้าห้อง' : '')); return e; });
const botStep = () => { const n = comers().length, k = seats().length - n; return step('บอท', String(k), () => change({ bots: Math.max(0, k - 1) }), () => change({ bots: Math.min(BOTS.length, spec.max - n, k + 1) })); };
return {
  begin, act, render, hear, playing, on, G, mine, who, leads, local, btn, step, change, waitKey, people, botStep, prepare, note,
  hand: () => P && G() && P.id === G().id ? P : null, busy: () => !!pend, left: () => V ? V.end - now() : 0, cfg: () => cfg, joined: () => joined > 0, count: () => seats().length,
  toggle() { joined = joined ? 0 : now(); app.push(); render(); }, dismiss() { closed = V?.d.id || ''; app.push(); render(); },
  voice: () => ({ ch: 'all' }), say: () => 'all', hearsay() {},
  tag(c) { const p = G()?.pl.find(x => x.c === c); return on() ? p ? p.o ? 'ออกจากเกมแล้ว' : 'ผู้เล่น' : 'ผู้ชม' : 'อยู่ในห้องรอ'; },
  self: () => ({ k: pair.pub, rd: joined, cfg, seat: playing() ? 0 : -1 }), listing: () => ({ s: [0, 0], p: [room?.info.lock ? '' : who(boss()).n, ''], play: on() }),
  clean: m => ({ k: typeof m.k === 'string' && /^[A-Za-z0-9+/=]{80,100}$/.test(m.k) ? m.k : '', rd: Number.isFinite(m.rd) ? m.rd : 0, seat: m.seat === 0 ? 0 : -1, cfg: m.cfg && Number.isInteger(m.cfg.bots) && m.cfg.bots >= 0 && m.cfg.bots <= BOTS.length && spec.cleanCfg(m.cfg) ? { ...spec.cleanCfg(m.cfg), bots: m.cfg.bots } : null }),
  open(r, bots) { room = r; H = V = P = B = pend = null; joined = r.born; closed = ''; sent = {}; cfg = { ...spec.cfg, bots: bots || 0 }; const s = store('sessionStorage', 'bc-' + spec.id); if (s && s.id === r.info.id && s.G) take(s, s.term, s.q + 5); render(); },
  close() { if (H && !local()) copy(); room = H = V = P = B = pend = null; store('sessionStorage', 'bc-' + spec.id, null); }
};
};
