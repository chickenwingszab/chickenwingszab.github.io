{
const $ = s => document.querySelector(s), body = document.body, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, calm ? Math.min(ms, 60) : ms));
const store = (area, k, v) => { try { const s = window[area]; if (v === undefined) return JSON.parse(s.getItem(k)); if (window.BEAR_HOLD && area === 'localStorage') return; v === null ? s.removeItem(k) : s.setItem(k, JSON.stringify(v)); } catch { return null; } };
const pick = a => a[Math.floor(Math.random() * a.length)];
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const img = (src, cls) => { const i = new Image(); i.alt = ''; if (cls) i.className = cls; i.src = src; return i; };
let toastT; const toast = t => { const e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => e.hidden = true, 4000); };
const COLOR = ['ชมพู', 'เหลือง'];

/* ---------- state ---------- */
// Profile picture: "p0".."p9" = a drawn one, otherwise a data URI.
const saved = store('localStorage', 'bc-me') || {};
const prof = [Object.assign({ n: '', a: 'p1' }, saved.a), Object.assign({ n: '', a: 'p3' }, saved.b)];
let face = saved.face !== false, snowOn = saved.snow !== false, sound = saved.sound !== false, glow = saved.glow !== false, invites = saved.invites !== false, theme = ['blue', 'pink', 'sun', 'wood'].includes(saved.theme) ? saved.theme : 'blue', outfit = saved.outfit in Art.wear ? saved.outfit : 'scarf';
const stats = Object.assign({ bot: [0, 0, 0], net: [0, 0, 0], wolf: [0, 0], uno: [0, 0], race: [0, 0] }, store('localStorage', 'bc-stats')); // won, lost, drawn
// A worn frame and the level follow the picture after "~": "p1~19.7" = frame 19, level 7; then ".1" a golden name (or ".0") and ".1" the title of the god of salt.
const bare = a => a.split('~')[0], lvOf = a => +(a.split('~')[1] || '').split('.')[1] || 0, gold = a => /~-?\d+\.\d+\.1(\.1)?$/.test(a) ? 'gold' : '', salty = a => /~-?\d+\.\d+\.[01]\.1$/.test(a);
// The first three of Top spender, above their name in the chat.
const topTag = n => n >= 1 && n <= 3 ? [el('em', 'topT t' + n, `Top Spender ${n}`)] : [];
const saltTag = a => salty(a) ? [el('em', 'salt', 'เทพเจ้าเกลือ')] : [];
const plainSrc = a => { a = bare(a); return /^p[0-9]$/.test(a) ? Art.presets[+a[1]] : a; };
const src = (a, still) => { const f = parseInt(a.split('~')[1], 10); return f >= 0 && Frames.list[f] ? Frames.wrap(plainSrc(a), f, still) : plainSrc(a); };
const withFx = (a, fx) => Array.isArray(fx) && Number.isInteger(fx[0]) && fx[0] >= -1 && fx[0] < Frames.list.length && Number.isInteger(fx[1]) && fx[1] > 0 && fx[1] < 1000 ? `${bare(a)}~${fx[0]}.${fx[1]}${fx[3] === 1 ? (fx[2] === 1 ? '.1.1' : '.0.1') : fx[2] === 1 ? '.1' : ''}` : bare(a);
const today = Purse.day; // Thailand's
let luck; const readLuck = () => luck = Frames.load(store('localStorage', 'bc-luck'), today()), keepLuck = () => store('localStorage', 'bc-luck', luck);
if (!store('localStorage', 'bc-luck')) { readLuck(); const s = stats; Frames.gain(luck, 15 * (s.bot[0] + s.net[0] + s.wolf[0] + s.uno[0]) + 5 * (s.bot[1] + s.bot[2] + s.net[1] + s.net[2] + s.wolf[1] + s.uno[1])); keepLuck(); } else readLuck();
// Whatever changes the purse goes through here: at once (act), or after the server has drawn (ask).
const act = (o, a) => { const r = Purse.act(o, a); readLuck(); drawLuck(); return r; }, ask = async (o, a) => { const r = await Purse.ask(o, a); readLuck(); drawLuck(); return r; };
const myFx = () => [luck.wear, luck.lv, luck.all, luck.salt === 1 ? 1 : 0], myPic = () => withFx(prof[0].a, myFx());
const cid = store('sessionStorage', 'bc-id') || uid(); store('sessionStorage', 'bc-id', cid);
const PARTY = {};
let mode = null, level = 1, wins = [0, 0], chat = [], hist = [], speaker = 0, small = 'p1', tiny = 'p1';
let S, sel = null, prog = null, busy = false, epoch = 0, hint = null, talk = [null, null], turnAt = Date.now();
// g game number, v move number, b board, t side to move, q quiet moves, lm last path,
// over null / 0,1 winner / 2 draw, rs why it ended early, p the two players' ids (online)
const fresh = (g, p) => ({ g, v: 0, b: Rules.start(), t: g % 2 ? 0 : 1, q: 0, lm: null, over: null, rs: '', p: p || null });
S = fresh(1);
// Online: my seat, when I sat down, whether I have yet to receive the game, my draw offer.
let room = null, pass = '', seat = -1, sat = 0, clean = true, offer = '', msgs = [], heard = new Set(), muted = new Set();
const net = () => mode === 'net', me = () => ({ seat, sat });
const owner = k => room && room.owner(k, me());
const paired = () => !!S.p && [0, 1].every(k => owner(k)?.c === S.p[k]);
const live = () => paired() && S.over === null, inGame = () => net() && seat >= 0 && live();
const rival = () => seat < 0 ? null : owner(1 - seat);
const view = () => net() && seat === 1 ? 1 : 0;
const mySide = () => net() ? seat : 0;
const myName = () => prof[0].n || 'ผู้เล่น 1';
function player(i) {
  if (net()) { const o = owner(i); return !o ? null : o.me ? { n: myName(), a: myPic() } : o; }
  if (i === 0) return { n: myName(), a: myPic() };
  return mode === 'bot' ? { n: 'หมีขาว', a: 'p0' } : { n: prof[1].n || 'ผู้เล่น 2', a: prof[1].a };
}
const nameOf = i => player(i)?.n || 'หมาก' + COLOR[i];
const canPlay = () => S.over === null && !busy && (mode === 'two' || (mode === 'bot' ? S.t === 0 : inGame() && S.t === seat && !rival().gone));
const saveMe = () => store('localStorage', 'bc-me', { a: prof[0], b: prof[1], face, sound, theme, outfit, snow: snowOn, glow, invites });
const save = () => mode && store('sessionStorage', 'bc-play', { mode, level, wins, S, hist: net() ? [] : hist.slice(-60), chat: chat.filter(m => !m.pic).slice(-40), room: (net() || party()) && room ? { info: room.info, pass, seat, sat } : null });

/* ---------- sound ---------- */
let ac;
function beep(...fs) {
  if (!sound) return;
  try {
    ac = ac || new AudioContext(); if (ac.state === 'suspended') ac.resume().catch(() => {});
    fs.forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .09; o.frequency.value = f; g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + .16); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .17); });
  } catch { /* no audio here */ }
}

const audio = () => { if (!sound) return null; try { ac = ac || new AudioContext(); if (ac.state === 'suspended') ac.resume().catch(() => {}); return ac; } catch { return null; } };

/* ---------- board ---------- */
const board = $('#board'), cells = [], els = new Map();
new ResizeObserver(() => { const w = $('#wrap'); w.style.setProperty('--u', w.clientWidth / 100 + 'px'); }).observe($('#wrap')); // a hundredth of the board's place: depth and edges are measured in it
for (let i = 0; i < 64; i++) {
  const dark = ((i >> 3) + (i & 7)) % 2, e = el(dark ? 'button' : 'i');
  if (dark) { e.type = 'button'; e.addEventListener('click', () => tap(view() ? 63 - i : i)); }
  board.append(e); cells.push(e);
}
const place = (e, sq) => { const p = view() ? 63 - sq : sq; e.style.zIndex = 2 + (p >> 3); e.style.transform = `translate(${(p & 7) * 100}%,${(p >> 3) * 100}%)`; };
function skin(e, p) {
  const s = Rules.sideOf(p), d = el('div'), who = player(s);
  e.className = 'pc s' + s + (Rules.isKing(p) ? ' k' : '');
  if (face && who) d.append(img(plainSrc(who.a)));
  if (Rules.isKing(p)) d.insertAdjacentHTML('beforeend', Art.crown);
  e.replaceChildren(d);
}
let look = '';
function rebuild() {
  for (const e of els.values()) e.remove();
  els.clear(); look = looks();
  (prog ? prog.b : S.b).forEach((p, sq) => { if (!p) return; const e = el('div'); skin(e, p); place(e, sq); board.append(e); els.set(sq, e); });
  paint();
}
const looks = () => [view(), face, player(0)?.a, player(1)?.a].join('|');
// Redraw pieces only when a picture or the viewing side changed.
const refresh = () => { if (!busy && !prog && looks() !== look) rebuild(); else paint(); };
async function animate(b, from, to, cap) {
  const e = els.get(from), r = Rules.step(b, from, to, cap ?? -1);
  els.delete(from); els.set(to, e); place(e, to); e.classList.remove('lift', 'leap'); void e.offsetWidth; e.classList.add('leap'); e.style.zIndex = 20;
  await wait(cap === undefined ? 250 : 300); e.classList.remove('leap'); place(e, to);
  const c = cap !== undefined && els.get(cap);
  if (c) { els.delete(cap); c.classList.add('gone'); setTimeout(() => c.remove(), 420); beep(520, 700); } else beep(420);
  if (r.crowned) { skin(e, r.b[to]); beep(600, 800, 1050); }
  return r.b;
}
// Turns that still match what the player has tapped so far.
const options = () => {
  const ts = Rules.turns(S.b, S.t);
  if (prog) return ts.filter(t => prog.path.every((q, i) => t.path[i] === q));
  return sel === null ? ts : ts.filter(t => t.path[0] === sel);
};
function status(i, left, must, play) {
  const o = net() && owner(i), on = S.over === null && S.t === i;
  if (net()) {
    if (!o) return 'ที่นั่งว่าง';
    if (o.gone) return 'หลุดการเชื่อมต่อ รอสักครู่';
    if (!paired()) return owner(1 - i) ? 'กำลังเริ่มเกม…' : 'รอคู่เล่นนั่งลง';
  }
  if (!on) return `หมาก${COLOR[i]} เหลือ ${left} ตัว`;
  return mode === 'bot' && i ? 'กำลังคิด…' : play && must ? 'ถึงตาเดิน ต้องกินหมาก' : `ถึงตาเดิน เหลือ ${left} ตัว`;
}
function paint() {
  if (!mode || party()) return;
  const b = prog ? prog.b : S.b, play = canPlay(), ts = play ? Rules.turns(S.b, S.t) : [], going = !net() || paired();
  const starts = new Set(prog ? [] : ts.map(t => t.path[0])), k = prog ? prog.path.length : 1;
  const tos = new Set(play && (prog || sel !== null) ? options().map(t => t.path[k]) : []), cur = prog ? prog.path[k - 1] : sel;
  board.classList.toggle('idle', !going); els.forEach((e, sq) => { e.classList.toggle('lift', cur === sq); e.classList.toggle('can', starts.has(sq)); });
  cells.forEach((e, i) => {
    if (e.tagName === 'I') return;
    const sq = view() ? 63 - i : i, p = b[sq];
    e.className = [starts.has(sq) && 'can', cur === sq && 'sel', tos.has(sq) && 'to', !prog && S.lm && (S.lm[0] === sq || S.lm[S.lm.length - 1] === sq) && 'last', hint && hint.includes(sq) && 'hint'].filter(Boolean).join(' ');
    e.setAttribute('aria-label', `แถว ${(i >> 3) + 1} ช่อง ${(i & 7) + 1} ${p ? (Rules.isKing(p) ? 'ฮอส' : 'เบี้ย') + COLOR[Rules.sideOf(p)] : 'ว่าง'}${tos.has(sq) ? ' เดินมาได้' : ''}`);
  });
  [['#pTop', 1 - view()], ['#pBot', view()]].forEach(([id, i]) => {
    const e = $(id), p = player(i), on = going && S.over === null && S.t === i, sm = e.querySelector('small'), im = e.querySelector('img'), pic = src(p ? p.a : 'p0');
    e.className = `pl s${i}${on ? ' on' : ''}${p ? '' : ' free'}`; e.dataset.i = i;
    if (im.getAttribute('src') !== pic) im.src = pic;
    e.querySelector('b').textContent = p ? p.n + (net() && seat === i ? ' (คุณ)' : '') : `ที่นั่ง${COLOR[i]}`;
    sm.className = talk[i] ? 'talk' : ''; sm.textContent = talk[i] || status(i, b.filter(x => x && Rules.sideOf(x) === i).length, ts[0]?.caps.length, play);
    e.querySelector('.sit').hidden = !!p || seat >= 0;
    e.querySelector('strong').hidden = !p;
  });
  clock();
  const o = $('#over'); o.hidden = S.over === null || busy || !going;
  if (!o.hidden) {
    const draw = S.over === 2, mine = mode === 'two' || seat < 0 && net() || S.over === mySide(), key = [S.g, S.over, mine].join();
    if (o.dataset.k !== key) { o.dataset.k = key; $('#oBear').innerHTML = Art.sit(outfit, draw || mine || mode === 'bot', draw ? 'wow' : mine ? 'love' : mode === 'bot' ? 'laugh' : 'cry'); }
    o.querySelector('h2').textContent = draw ? 'เสมอกัน' : `${nameOf(S.over)} ชนะ`;
    o.querySelector('p').textContent = draw ? (S.rs ? 'ทั้งสองฝ่ายตกลงเสมอ' : 'สูสีมากทั้งสองฝ่าย') : S.rs === 'time' ? 'อีกฝ่ายหมดเวลา' : S.rs ? 'อีกฝ่ายขอยอมแพ้' : 'อีกฝ่ายไม่มีหมากให้เดินแล้ว';
    $('#bAgain').hidden = net() && seat < 0;
  }
  const n = net(), theirs = n && seat >= 0 && rival()?.dr === `${S.g}:${S.v}`;
  $('#bUndo').hidden = $('#bHint').hidden = n; $('#bDraw').hidden = !n || !inGame(); $('#bStand').hidden = !n || seat < 0; $('#bGive').hidden = n && !inGame();
  $('#bUndo').disabled = busy || !hist.length || (mode === 'bot' && S.t === 1 && S.over === null);
  $('#bHint').disabled = !play || !!prog;
  $('#bGive').disabled = S.over !== null || busy || (mode === 'bot' && S.t === 1);
  $('#bDraw').textContent = theirs ? 'ตกลงเสมอ' : offer === `${S.g}:${S.v}` ? 'รอคำตอบ…' : 'ขอเสมอ'; $('#bDraw').classList.toggle('go', theirs); $('#bDraw').disabled = busy || (!theirs && offer === `${S.g}:${S.v}`);
  const sp = mode === 'two' ? speaker : mySide(); $('#who').className = sp < 0 ? '' : 's' + sp; $('#who img').src = src(mode === 'two' ? (speaker ? prof[1].a : myPic()) : myPic());
  $('#who').setAttribute('aria-label', mode === 'two' ? `กำลังพิมพ์เป็น ${nameOf(speaker)} กดเพื่อสลับ` : myName()); $('#who').disabled = mode !== 'two';
  crowd();
}
function clock() {
  for (const e of document.querySelectorAll('.pl')) {
    const i = +e.dataset.i, w = e.querySelector('strong'), lim = net() && room && room.info.lim, on = lim && live() && S.t === i, left = on ? Math.max(0, Math.ceil(lim - (Date.now() - turnAt) / 1000)) : 0;
    const a = on ? left : wins[i], t = on ? 'วินาที' : 'ชนะ', key = a + t; if (w.dataset.k !== key) { w.dataset.k = key; w.textContent = a; w.append(el('span', '', t)); }
    w.classList.toggle('hot', !!on && left <= 10);
  }
}
setInterval(() => {
  const lim = net() && room && room.info.lim; if (!lim) return;
  if (!live() || rival()?.gone) turnAt = Date.now();
  clock();
  if (inGame() && S.t === seat && !busy && Date.now() - turnAt > lim * 1000) end(1 - seat, 'time');
}, 300);
async function tap(sq) {
  if (!canPlay()) return;
  hint = null;
  const k = prog ? prog.path.length : 1;
  if (prog || sel !== null) {
    const t = options().find(t => t.path[k] === sq);
    if (t) {
      const id = epoch, from = t.path[k - 1], base = prog ? prog.b : S.b, path = t.path.slice(0, k + 1);
      busy = true; const nb = await animate(base, from, sq, t.caps[k - 1]);
      if (id !== epoch) return;
      busy = false;
      if (t.path.length === k + 1) { prog = null; sel = null; commit(t); }
      else { prog = { path, b: nb }; paint(); }
      return;
    }
    if (prog) return;
  }
  sel = S.b[sq] && Rules.turns(S.b, S.t).some(t => t.path[0] === sq) ? sq : null;
  paint();
}
function commit(t, remote) {
  const was = S.b[t.path[0]], crowned = was !== t.b[t.path[t.path.length - 1]], who = S.t;
  hist.push(S);
  const q = t.caps.length || !Rules.isKing(was) ? 0 : S.q + 1;
  S = { ...S, v: S.v + 1, b: t.b, t: 1 - who, q, lm: t.path, over: null, rs: '' };
  if (!Rules.turns(S.b, S.t).length) S.over = who; else if (q >= 40) S.over = 2;
  clean = false; sel = prog = null; turnAt = Date.now();
  if (S.over !== null) finish();
  else if (mode === 'bot') {
    if (crowned) bot(who ? 'myKing' : 'yourKing');
    else if (t.caps.length > 1 || (t.caps.length && Math.random() < .45)) bot(who ? 'iEat' : 'youEat');
  } else if (crowned) toast('ว้าว ได้ฮอสแล้ว'); else if (t.caps.length > 1) toast(`กินรวด ${t.caps.length} ตัว`);
  if (net() && !remote) room.push();
  refresh(); save(); think();
}
function finish() {
  if (S.over < 2) wins[S.over]++;
  const s = mode === 'bot' ? stats.bot : inGameSeat() ? stats.net : null;
  if (s) { s[S.over === 2 ? 2 : S.over === mySide() ? 0 : 1]++; store('localStorage', 'bc-stats', stats); reward(S.over === mySide(), S.rs === 'give' && (S.over !== mySide() || S.v < 6)); }
  beep(520, 660, 780, 1040);
  note(S.over === 2 ? 'ตานี้เสมอกัน' : `${nameOf(S.over)} ชนะตานี้`);
  if (mode === 'bot') bot(S.over === 2 ? 'draw' : S.over ? 'win' : 'lose');
}
// Games for a whole room rather than two seats; filled in below. party() is the one being played, if any.
const party = () => PARTY[mode]?.app, titleOf = g => ({ w: 'Werewolf', u: 'อูโน่', r: 'แข่งสัตว์เลี้ยง', s: 'บ่อน้ำพุร้อน' })[g] || 'หมากฮอส', partyOf = g => Object.keys(PARTY).find(k => PARTY[k].g === g);
const inGameSeat = () => net() && seat >= 0 && S.p?.[seat] === cid;
// Ends the game early: resign, out of time or an agreed draw.
function end(over, why) {
  if (S.over !== null) return;
  epoch++; busy = false; hist.push(S); prog = sel = hint = null;
  S = { ...S, v: S.v + 1, over, rs: why, lm: null }; clean = false; finish();
  if (net()) room.push(); rebuild(); save();
}
async function think() {
  if (mode !== 'bot' || S.t !== 1 || S.over !== null) return;
  const id = epoch; await new Promise(r => setTimeout(r, 550)); if (id !== epoch) return;
  runTurn(Rules.best(S.b, 1, level));
}
async function runTurn(t, remote) {
  const id = epoch; busy = true; sel = prog = null; paint();
  let b = S.b;
  for (let i = 1; i < t.path.length; i++) { b = await animate(b, t.path[i - 1], t.path[i], t.caps[i - 1]); if (id !== epoch) return; await wait(90); if (id !== epoch) return; }
  busy = false; commit(t, remote);
}
function reset(state) { epoch++; busy = false; sel = prog = hint = null; S = state; turnAt = Date.now(); rebuild(); save(); }
function newGame(first) {
  hist = []; reset(fresh(first ? 1 : S.g + 1, S.p));
  note(`เริ่มเกม ${nameOf(S.t)} เดินก่อน`); if (net()) room.push(); think();
}

/* ---------- chat ---------- */
const log = $('#log');
$('#bulbs').append(...Array.from({ length: 16 }, (_, i) => { const b = el('i'); b.style.cssText = `--c:${['#ff8db7', '#6fc8ff', '#ffd95c', '#8ee6b8'][i % 4]};animation-delay:${-(i * 7 % 16) / 5}s`; return b; }));
function draw(m) {
  const stick = log.scrollHeight - log.scrollTop - log.clientHeight < 120 || m.me;
  if (m.note) log.append(el('div', 'note', m.note));
  else {
    const e = el('div', 'm' + (m.me ? ' me' : '')), box = el('div'), st = /^\[\[(\w+)\]\]$/.exec(m.t || '');
    box.append(...topTag(m.top), ...saltTag(m.a), el('small', gold(m.a), m.n));
    if (m.pic) { const b = el('button', 'ph'); b.type = 'button'; b.setAttribute('aria-label', 'ดูรูปขนาดใหญ่'); const i = img(m.pic); i.onload = () => { if (stick) log.scrollTop = log.scrollHeight; }; b.append(i); b.addEventListener('click', () => { $('#dPic img').src = m.pic; $('#dPic').showModal(); }); box.append(b); }
    else if (st && Object.hasOwn(Art.stickers, st[1])) { const i = img(Art.stickers[st[1]], 'st'); i.alt = 'สติกเกอร์หมี' + Art.moods[st[1]]; box.append(i); }
    else box.append(el('p', '', m.t));
    // Each sender keeps one glow colour.
    e.style.setProperty('--g', ['#ff8db7', '#6fc8ff', '#ffd95c', '#8ee6b8', '#c9a2ff', '#ffb27a'][[...m.n].reduce((s, c) => (s * 31 + c.codePointAt(0)) % 9973, 7) % 6]);
    e.append(img(src(m.a)), box); log.append(e);
    // Only the newest messages keep a moving frame, to spare small phones.
    const old = log.children[log.children.length - 13]?.querySelector(':scope > img'); if (old && old.src.startsWith('data:image/svg+xml,%3Csvg%20class') && old.dataset.a) { old.src = src(old.dataset.a, true); delete old.dataset.a; } e.firstElementChild.dataset.a = m.a.length < 9000 ? m.a : '';
  }
  while (log.children.length > 120) log.firstChild.remove();
  if (stick) log.scrollTop = log.scrollHeight;
}
function push(m) { chat.push(m); if (chat.length > 120) chat.shift(); draw(m); save(); if (!m.note && !m.me) heardChat(m); }
const note = t => push({ note: t }), clearChat = () => { chat = []; log.replaceChildren(); };
const talkT = [];
function post(side, who, t, mine, pic) {
  push({ n: who.n, a: who.a, t, me: mine, pic, top: mine || who.c ? top10.rank(mine ? cid : who.c) : 0 });
  if (side >= 0) { talk[side] = pic ? 'ส่งรูป' : t.startsWith('[[') ? 'ส่งสติกเกอร์' : t; clearTimeout(talkT[side]); talkT[side] = setTimeout(() => { talk[side] = null; paint(); }, 5000); paint(); }
}
const LINES = {
  hello: ['สวัสดี เรามาเล่นกันเถอะ', 'หวัดดีจ้า วันนี้อากาศดีจังเลย'],
  iEat: ['หม่ำ ๆ อร่อยจัง', 'ขอกินตัวนี้นะ', 'งั่ม!'], youEat: ['โอ๊ย หมากเรา', 'กินเก่งจังเลยนะ', 'ตานี้เราเผลอไปหน่อย'],
  myKing: ['เราได้ฮอสแล้ว เย้', 'มงกุฎสวยไหม'], yourKing: ['ว้าว ได้ฮอสแล้วเหรอ', 'น่ากลัวแล้วสิแบบนี้'],
  win: ['เราชนะ! เล่นอีกตาไหม', 'ชนะแล้ว แต่เธอเล่นดีมากเลย'], lose: ['แพ้แล้ว เธอเก่งมาก', 'ยอมเลย ขอแก้มือได้ไหม'], draw: ['เสมอกัน สูสีสุด ๆ'],
  praise: ['เขินเลย ขอบคุณนะ', 'เธอก็เก่งเหมือนกัน'], cute: ['เธอก็น่ารักนะ', 'ขอกอดทีหนึ่ง'], fun: ['ฮ่าฮ่าฮ่า', 'ขำอะไรน่ะ ขำด้วย'], sad: ['ไม่เป็นไรนะ เดี๋ยวก็พลิกกลับมาได้', 'เราอยู่ตรงนี้นะ สู้ ๆ'],
  rules: ['ถ้ากินได้ต้องกินนะ เปิดเมนูแล้วดูกติกาได้เลย'], name: ['เราชื่อหมีขาว ชอบเดินเล่นในแชท'], hint: ['กดปุ่มขอคำใบ้ได้เลย ไม่ถือว่าโกง'], food: ['เราชอบปลากับน้ำผึ้ง', 'พูดเรื่องกินแล้วหิวเลย'], bye: ['บ๊ายบาย แล้วมาเล่นกันอีกนะ'], pic: ['รูปสวยจัง', 'ว้าว ขอดูใกล้ ๆ หน่อย'], sleep: ['ง่วงเหมือนกันเลย งีบไหม'], angry: ['โอ๋ ๆ ไม่งอนนะ'],
  any: ['อื้ม ๆ ฟังอยู่นะ', 'จริงเหรอ เล่าต่อสิ', 'เห็นด้วยเลย', 'คุยไปเดินไปแบบนี้สนุกดี', 'วันนี้เดินเพลินเลย']
};
const KEYS = [[/สวัสดี|หวัดดี|ดีจ้า|ฮัลโหล|hello|\bhi\b/i, 'hello'], [/ใบ้|ช่วย|เดินไง|hint/i, 'hint'], [/กติกา|กฎ|เล่นยังไง|rule/i, 'rules'], [/ชื่อ/, 'name'], [/น่ารัก|รัก|cute|love/i, 'cute'], [/ง่วง|นอน|sleep/, 'sleep'], [/งอน|โกรธ|angry/, 'angry'], [/เก่ง|สุดยอด/, 'praise'], [/555|ฮ่า|ขำ|laugh|party|lol/i, 'fun'], [/เศร้า|แพ้|แย่|ร้องไห้|cry/i, 'sad'], [/กิน|หิว|ข้าว|ขนม/, 'food'], [/บาย|ไปก่อน|bye/i, 'bye']];
function bot(k) { const id = epoch, t = pick(LINES[k]); setTimeout(() => { if (mode === 'bot' && id === epoch) { post(1, player(1), t, false); beep(760); } }, 500); }
function send(t, pic) {
  t = t.trim().slice(0, 160); if (!t && !pic) return;
  if (party()) { if (party().say(t, pic) === 'all') { post(-1, { n: myName(), a: myPic() }, t, true, pic); party().hearsay(cid, t); if (!pic) yard.say(cid, t); pic ? sendPic(room, pic) : (msgs = [...msgs, [uid(), t]].slice(-8), room.push()); } return; }
  if (!pic && (mode !== 'two' || !speaker)) yard.say(cid, t); if (mode === 'two') return post(speaker, player(speaker), t, speaker === 0, pic);
  post(mySide(), { n: myName(), a: myPic() }, t, true, pic);
  if (!net()) { const k = KEYS.find(x => x[0].test(t)); return bot(pic ? 'pic' : k ? k[1] : 'any'); }
  if (pic) sendPic(room, pic); else { msgs = [...msgs, [uid(), t]].slice(-8); room.push(); }
}
const msg = $('#msg');
$('#form').addEventListener('submit', e => { e.preventDefault(); send(msg.value); msg.value = ''; store('sessionStorage', 'bc-draft', null); });
msg.value = store('sessionStorage', 'bc-draft') || '';
let typed = 0;
msg.addEventListener('input', () => { store('sessionStorage', 'bc-draft', msg.value); if ((net() || party() && party().voice().ch === 'all') && room && msg.value && Date.now() - typed > 1500) { typed = Date.now(); room.send({ t: 'ty' }); } });
$('#who').addEventListener('click', () => { speaker = 1 - speaker; paint(); });
$('#bStk img').src = Art.stickers.happy;
const stk = open => { $('#stk').hidden = !open; $('#bStk').setAttribute('aria-expanded', open); };
$('#bStk').addEventListener('click', () => stk($('#stk').hidden));
for (const k in Art.stickers) {
  const b = el('button'); b.type = 'button'; b.setAttribute('aria-label', 'ส่งสติกเกอร์หมี' + Art.moods[k]); b.append(img(Art.stickers[k]));
  b.addEventListener('click', () => { send(`[[${k}]]`); stk(false); }); $('#stk').append(b);
}
// A picture, or a GIF that keeps moving: small ones go as they are, larger ones are made smaller first.
let gifAt = 0;
async function sendGif(f) {
  if (Date.now() - gifAt < 6000) return toast('รอสักครู่ก่อนส่ง GIF อีกอันนะ'); if (f.size > 2e7) return toast('GIF ไฟล์นี้ใหญ่เกิน 20 MB'); gifAt = Date.now() + 3e4; toast('กำลังเตรียม GIF…');
  try { const r = room, m = mode, u = await Gif.shrink(new Uint8Array(await f.arrayBuffer())), d = Gif.b64(u); if (mode !== m || room !== r) return; if (!Gif.safe(d)) throw Error('gif'); gifAt = Date.now(); $('#toast').hidden = true; send('', 'data:image/gif;base64,' + d); } catch { gifAt = 0; toast('ส่ง GIF นี้ไม่ได้ ลองไฟล์อื่นที่เล็กกว่า'); }
}
// Large messages leave in pieces, one after the other, so that the free servers keep up.
async function sendPic(r, d) {
  const g = 'data:image/gif;base64,'; if (!d.startsWith(g)) return r.send({ t: 'img', d }); const s = d.slice(g.length), i = uid(), n = Math.ceil(s.length / Gif.CUT);
  for (let k = 0; k < n; k++) { if (room !== r) return; r.send({ t: 'gif', i, k, n, d: s.slice(k * Gif.CUT, (k + 1) * Gif.CUT) }); await new Promise(z => setTimeout(z, 1300)); }
}
const gifs = new Map();
function hearGif(m, x) {
  if (typeof x.i !== 'string' || !/^[0-9a-f]{12}$/.test(x.i) || !int(x.n, 1, Gif.PARTS) || !int(x.k, 0, x.n - 1) || typeof x.d !== 'string' || !x.d || x.d.length > Gif.CUT) return; const k = m.c + x.i; let g = gifs.get(k);
  if (!g) { gifs.set(k, g = { a: [], n: x.n, left: x.n }); if (gifs.size > 12) gifs.delete(gifs.keys().next().value); } if (g.n !== x.n || g.a[x.k] !== undefined) return; g.a[x.k] = x.d; if (--g.left) return; gifs.delete(k);
  const d = Gif.safe(g.a.join('')); if (!d) return; typing.delete(m.c); showTyping(); post(party() ? -1 : sideOf(m), m, '', false, d); beep(760);
}
msg.addEventListener('paste', e => { const f = [...e.clipboardData?.files || []].find(f => /^image\//.test(f.type)); if (f) { e.preventDefault(); pickPic(f); } });
$('#fpic').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) pickPic(f); });
async function pickPic(f) {
  if (f.type === 'image/gif' || /\.gif$/i.test(f.name)) return sendGif(f);
  try { const im = await open(f); for (const [n, q] of [[640, .7], [520, .6], [400, .5], [300, .4]]) { const d = fit(im, n, q); if (d.length < 60000) return send('', d); } } catch { /* unreadable */ }
  toast('เปิดรูปนี้ไม่ได้ ลองใช้ไฟล์ JPG, PNG หรือ GIF');
}
// On phones the keyboard covers half the screen: show just the chat while typing.
const vv = window.visualViewport;
function room4kb() { const h = vv ? vv.height : innerHeight, typing = (document.activeElement === msg || document.activeElement === $('#loMsg')) && innerWidth <= 680; if (!typing) tall = Math.max(h, innerHeight); body.classList.toggle('kb', typing && h < tall * .78); document.documentElement.style.setProperty('--h', typing ? h + 'px' : '100dvh'); if (typing) { scrollTo(0, 0); log.scrollTop = log.scrollHeight; } }
let tall = innerHeight; if (vv) vv.addEventListener('resize', room4kb); msg.addEventListener('focus', () => setTimeout(room4kb, 300)); msg.addEventListener('blur', () => setTimeout(room4kb, 60)); $('#loMsg').addEventListener('focus', () => setTimeout(room4kb, 300)); $('#loMsg').addEventListener('blur', () => setTimeout(room4kb, 60));

/* ---------- the living room and the chat share one place, a tap changes them; on phones the game and that place are two pages, swipe or tap ---------- */
const pages = $('main'), phone = matchMedia('(max-width:680px)');
let page = 0, unread = 0, panel = store('localStorage', 'bc-side') === 'chat' ? 'chat' : 'room'; const seesChat = () => panel === 'chat' && (!phone.matches || page === 1), seesRoom = () => panel === 'room' && (!phone.matches || page === 1);
let lastSaid = ''; function heardChat(m) { if (seesChat()) return; unread++; lastSaid = `${m.n}: ${m.pic ? 'ส่งรูป' : /^\[\[/.test(m.t) ? 'ส่งสติกเกอร์' : m.t}`; drawTabs(); }
function drawTabs() {
  if (seesChat()) unread = 0; const home = panel === 'room'; for (const n of [$('#tChat i'), $('#tSide i')]) { n.hidden = !unread; n.textContent = unread > 99 ? '99+' : unread; n.setAttribute('aria-label', `ข้อความใหม่ ${unread}`); }
  $('#tSide span').textContent = home ? 'ห้องนั่งเล่น' : 'แชท'; $('#tSide small').textContent = unread ? lastSaid : home ? 'ตัวละครและแชท' : 'คุยกับคนในห้อง';
  $('#tGame').setAttribute('aria-current', !page); $('#tSide').setAttribute('aria-current', page === 1); $('#tRoom').setAttribute('aria-pressed', home); $('#tChat').setAttribute('aria-pressed', !home); body.classList.toggle('inroom', home); yard.moved();
}
function goPage(i, now) { if (!phone.matches) { page = 0; return drawTabs(); } pages.scrollTo({ left: i * pages.clientWidth, behavior: now || calm ? 'auto' : 'smooth' }); if (now) { page = i; drawTabs(); } }
function turnSide(to) { if (panel !== to) { panel = to; store('localStorage', 'bc-side', to); if (to === 'chat') $('#loMsg').blur(); else msg.blur(); } drawTabs(); if (to === 'chat') log.scrollTop = log.scrollHeight; if (phone.matches && page !== 1) goPage(1); }
pages.addEventListener('scroll', () => { if (!phone.matches) return; const p = Math.max(0, Math.min(1, Math.round(pages.scrollLeft / pages.clientWidth))); if (p !== page) { page = p; if (!p) { msg.blur(); $('#loMsg').blur(); } drawTabs(); } }, { passive: true });
phone.addEventListener('change', () => goPage(0, true));
$('#tGame').addEventListener('click', () => goPage(0)); $('#tSide').addEventListener('click', () => goPage(1)); $('#tChat').addEventListener('click', () => turnSide('chat')); $('#tRoom').addEventListener('click', () => turnSide('room'));
$('#loForm').addEventListener('submit', e => { e.preventDefault(); const m = $('#loMsg'); send(m.value); m.value = ''; });
// The game tab tells how the game stands, so nobody misses a turn while chatting.
setInterval(() => {
  if (body.dataset.s !== 'game') return; let t, mine = false;
  if (party()) { const k = ({ uno: '#u', race: '#r' })[mode] || '#w'; t = [$(k + 'Top h2')?.textContent, $(k + 'Clock')?.textContent].filter(Boolean).join(' · '); mine = /^ตาของคุณ/.test(t); }
  else if (S.over !== null) t = 'จบตานี้แล้ว'; else if (net() && !paired()) t = 'รอคนนั่งให้ครบ'; else { mine = mode !== 'two' && mySide() === S.t; t = mine ? 'ตาของคุณ' : `ตาของ ${nameOf(S.t)}`; }
  const s = $('#tGame small'); if (s.textContent !== t) s.textContent = t; $('#tGame').classList.toggle('turn', mine && !!page); const here = `${yard.test.all.size + (yard.test.me() ? 1 : 0)} คน`, r = $('#tRoom small'); if (r.textContent !== here) r.textContent = here;
}, 400);

/* ---------- New Year: banner and snow, until 15 January 2027 ---------- */
const festive = Date.now() < new Date(2027, 0, 16).getTime(), snow = $('#snow'), flakes = [];
if (festive) {
  $('.sign').hidden = false; for (const e of document.querySelectorAll('.ny')) { const s = el('span'); s.append(...['ส', 'วั', 'ส', 'ดี', 'ปี', 'ใ', 'ห', 'ม่'].map(t => el('b', '', t)), ' ', ...'2570'.split('').map(t => el('b', '', t))); e.append(s); e.hidden = false; }
  $('#snowOpt').hidden = false; LINES.hello = ['สวัสดีปีใหม่ 2570 ขอให้มีความสุขมาก ๆ นะ', 'สวัสดีปีใหม่จ้า หิมะตกด้วย มาเล่นกัน']; LINES.year = ['สวัสดีปีใหม่ 2570 นะ', 'ขอให้ปีนี้เดินหมากได้ฮอสทุกตา']; KEYS.unshift([/ปีใหม่|new year|2570/i, 'year']);
}
// One canvas for every flake; positions are 0..1 so a resize needs no reset.
const home = Home(calm);
function snowfall(T, dt) {
  const first = body.dataset.s === 'profile', on = festive && snowOn; if (!on && !first) { if (flakes.wet) { flakes.wet = false; snow.width = snow.width; } return; }
  const w = innerWidth, h = innerHeight, x = snow.getContext('2d'), n = !on ? 0 : (w < 700 ? 45 : 90) >> first; flakes.wet = true;
  if (snow.width !== w || snow.height !== h) { snow.width = w; snow.height = h; }
  while (flakes.length < n) flakes.push({ x: Math.random(), y: Math.random(), r: 1.6 + Math.random() * 3, p: Math.random() * 6.3 });
  x.clearRect(0, 0, w, h); x.fillStyle = '#fff'; x.strokeStyle = '#8fc4e6'; x.lineWidth = 1; x.beginPath();
  for (const f of flakes.slice(0, n)) {
    f.y += (14 + f.r * 13) * dt / h; if (f.y > 1.02) { f.y = -.02; f.x = Math.random(); }
    const a = f.x * w + 16 * Math.sin(T * .7 + f.p), b = f.y * h; x.moveTo(a + f.r, b); x.arc(a, b, f.r, 0, 6.3);
  }
  x.globalAlpha = .6; x.stroke(); x.globalAlpha = .95; x.fill(); x.globalAlpha = 1; if (first) { home.drift(x, w, h, T, dt); home.play(T); }
}

const heroBear = () => { $('#heroBear').innerHTML = Art.sit(outfit, true, 'happy'); };
let lastT = 0;
function frame(now) {
  const dt = Math.min(50, now - lastT) / 1000, T = now / 1000; lastT = now; if (document.body.dataset.s !== 'spa') snowfall(T, dt);
  if (!calm) requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

/* ---------- profiles ---------- */
async function open(file) { const url = URL.createObjectURL(file); try { const im = new Image(); im.src = url; await im.decode(); return im; } finally { URL.revokeObjectURL(url); } }
function toJpeg(im, w, h, q, ...crop) { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = w; c.height = h; x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(im, ...crop, 0, 0, w, h); return c.toDataURL('image/jpeg', q); }
const square = (im, n, q) => { const w = im.naturalWidth, h = im.naturalHeight, k = Math.min(w, h); return toJpeg(im, n, n, q, (w - k) / 2, (h - k) / 2, k, k); };
const fit = (im, n, q) => { const w = im.naturalWidth, h = im.naturalHeight, k = Math.min(1, n / Math.max(w, h)); return toJpeg(im, Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)), q, 0, 0, w, h); };
// The copy other people get, sent again every few seconds, so it is kept small.
let showMe = () => {};
// The character's face as the profile picture. It follows when the character changes clothes.
async function wearFace() {
  let a = ''; try { a = await spa.face(); } catch { /* told below */ } if (!a) return toast('ทำรูปจากตัวละครไม่สำเร็จ ลองอีกครั้ง');
  prof[0].a = a; prof[0].c = 1; saveMe(); showMe(); if (body.dataset.s !== 'profile') { await pictures(); drawLuck(); spa.hud(); if (People.push) People.push(); if (room) room.push(); } toast('ใช้ตัวละครเป็นรูปโปรไฟล์แล้ว');
}
async function shrink(a, sizes = [[96, .7], [80, .6], [64, .5], [48, .4]], max = 3500) {
  if (/^p\d$/.test(a)) return a;
  try { const im = new Image(); im.src = a; await im.decode(); for (const [n, q] of sizes) { const s = square(im, n, q); if (s.length < max) return s; } } catch { /* fall through */ }
  return 'p1';
}
prof.forEach((p, i) => {
  const e = el('div', 'prof s' + i);
  e.innerHTML = `<img class="av" alt="รูปโปรไฟล์"><div><label for="nm${i}">${i ? 'ชื่อผู้เล่น 2' : 'ชื่อของคุณ'}</label><input type="text" id="nm${i}" maxlength="20" autocomplete="off" placeholder="ตั้งชื่อเล่น"></div><div class="pick">${Art.menu.map(([k, name]) => `<button type="button" data-k="p${k}" title="${name}" aria-label="${name}"><img src="${Art.presets[k]}" alt=""></button>`).join('')}${i ? '' : '<button type="button" class="chibi" aria-pressed="false">ใช้ตัวละครจิบิของฉัน</button>'}<label class="up"><input type="file" id="f${i}" accept="image/*">เลือกรูปจากเครื่อง</label></div><p class="err" style="grid-column:1/-1;margin:0" role="status"></p>`;
  $('#p' + i).append(e);
  const err = e.querySelector('.err'), show = () => { e.querySelector('.av').src = src(i ? p.a : myPic()); e.querySelectorAll('[data-k]').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === p.a)); e.querySelector('.chibi')?.setAttribute('aria-pressed', !!p.c); };
  const set = a => { p.a = a; delete p.c; err.textContent = ''; show(); saveMe(); }, nm = e.querySelector('input[type=text]');
  nm.value = p.n; nm.addEventListener('input', () => { p.n = nm.value.trim(); err.textContent = ''; saveMe(); });
  e.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => set(b.dataset.k)));
  const load = async f => { if (!f) return; try { set(square(await open(f), 256, .85)); } catch { err.textContent = 'เปิดรูปนี้ไม่ได้ ลองใช้ไฟล์ JPG หรือ PNG'; } };
  e.querySelector('[type=file]').addEventListener('change', ev => { load(ev.target.files[0]); ev.target.value = ''; });
  e.addEventListener('dragover', ev => ev.preventDefault());
  e.addEventListener('drop', ev => { ev.preventDefault(); load(ev.dataTransfer.files[0]); });
  e.querySelector('.chibi')?.addEventListener('click', () => spa.look() ? wearFace() : spa.edit(false, wearFace)); if (!i) showMe = show;
  show();
});
// The board, the slips and the announcements listen from the first connection on, also after a reload inside a room.
let begun = false; function begin() { if (begun) return; begun = true; srv.listen(); top10.start(); topUp.start(); shout.start(); happen.start(); setTimeout(() => profiles.post(true), 2500); }
// A name belongs to one player (server/name.ts). It is asked for when it is new here, and once a day; without an answer nobody is kept out.
async function mineName() {
  const n = prof[0].n, had = store('localStorage', 'bc-nm'); if (had && had.n === n && Date.now() - had.t < 864e5) return true;
  try {
    await top10.me(); const j = store('localStorage', 'bc-key'), h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('bear-name|' + j.d))), who = [...h].map(b => b.toString(16).padStart(2, '0')).join('');
    const r = await fetch(window.BEAR_NAME || 'https://pktfwwsorhzokvtnkakf.supabase.co/functions/v1/name', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ who, name: n }), signal: AbortSignal.timeout(8000) }), a = await r.json(); if (a.ok === 1) store('localStorage', 'bc-nm', { n, t: Date.now() }); return a.ok !== 0;
  } catch { return true; }
}
$('#pform').addEventListener('submit', async e => {
  e.preventDefault();
  if (!prof[0].n) { $('#p0 .err').textContent = 'ตั้งชื่อก่อนนะ เพื่อนจะได้รู้ว่าเป็นใคร'; $('#nm0').focus(); return; }
  const go = $('#pform .go.big'); go.disabled = true; let inside = false; try { if (!await mineName()) { $('#p0 .err').textContent = 'ชื่อนี้มีคนใช้แล้ว ตั้งชื่ออื่นนะ ถ้าเป็นชื่อของคุณเอง ให้กดเชื่อมกับ LINE บัญชีเดิม'; $('#nm0').focus(); return; } inside = await srv.login(); } finally { go.disabled = false; } if (!inside) return; if (wanted && !srv.is(wantSrv)) wanted = ''; await pictures(); Net.start(conn); online(); begin(); wanted ? toLobby() : show('games'); dailyTicket();
});

/* ---------- levels, tickets and frames ---------- */
const srv = Srv({ $, store, entered: () => setTimeout(() => { frameOdds(); petHouse.odds(); }) });
const topUp = TopUp({ $, el, store, toast, beep, sparkle, name: () => myName(), look: () => { const l = spa.look(); if (!l) return l; const { pt, ...o } = l; return o; }, board: () => top10, give: (o, a) => { act(o, a); openHair.draw(); } });
// free: nothing is going on that starting the page afresh would spoil.
const line = Line({ $, store, toast, named: n => { if (!prof[0].n) { prof[0].n = n; const e = $('#nm0'); if (e && !e.value) e.value = n; saveMe(); } }, free: () => !mode && !store('sessionStorage', 'bc-play') && body.dataset.s !== 'spa' && !document.querySelector('dialog[open]:not(#dLine)') && !document.activeElement?.matches('input,textarea') });
const shout = Shout({ $, store, beep, cid, name: () => myName(), gems: () => { readLuck(); return luck.gem; }, pay: n => !!act('gem', { n }), prize: (k, i) => k === 'h' && Frames.HAIR.all.includes(i) && Frames.HAIR.top(Frames.HAIR.of(i)) ? { x: openHair.word(i), pic: openHair.thumb(i), ...(Frames.HAIR.of(i) === 4 ? { say: `สุ่มได้ ${openHair.word(i)} ระดับตำนาน หายากที่สุดในเกม!` } : {}) } : k === 'f' && Number.isInteger(i) && Frames.list[i]?.lv === 4 ? { x: `กรอบ${Frames.list[i].n}`, pic: img(Frames.wrap('', i)) } : k === 't' && i === 1 ? { say: 'สุ่มได้ของซ้ำครบ 1,000 ชิ้น ได้ฉายา เทพเจ้าเกลือ!', pic: el('em', 'salt', 'เกลือ') } : k === 'l' && i === Frames.TOP ? { pic: img(Frames.wrap('', Frames.CROWN)), say: 'ถึงเลเวล 100 แล้ว! ได้กรอบราชันร้อยเลเวล ยินดีด้วย!' } : k === 'p' && Pets.has(i) && Pets.of(i) === 3 ? { x: Pets.name(i), pic: Pets.pic(i, 4), say: `ฟักไข่ได้ ${Pets.name(i)} ระดับหายากมาก ยินดีด้วย!` } : k === 'e' && i === 3 ? { pic: Pets.eggPic(3), say: 'สุ่มได้ไข่สัตว์เลี้ยงหายากมาก! มาลุ้นกันว่าจะฟักเป็นตัวอะไร' } : null });
const happen = Happen({ $, el, store, srv, beep, sparkle, name: () => myName(), free: () => !mode && !document.querySelector('dialog[open]') && !document.activeElement?.matches('input,textarea') });
Gift({ $, el, beep, sparkle, toast, luck: () => { readLuck(); return luck; }, take: () => { const n = act('gift'); openHair.draw(); return n; } });
const checkIn = CheckIn({ ticket: () => TICKET, $, el, beep, sparkle, luck: () => { readLuck(); return luck; }, take: () => { const n = act('check'); openHair.draw(); return n; }, free: () => !mode && body.dataset.s === 'games' && !body.classList.contains('wait') && !document.querySelector('dialog[open]') });
let gainT, pulling = false;
function sparkle(n = 70, host) { // paper confetti over everything
  if (calm) return; const c = el('canvas', 'conf'), x = c.getContext('2d'), w = c.width = innerWidth, h = c.height = innerHeight, t0 = performance.now(); (host || document.querySelector('#dHair[open],#dLuck[open]') || body).append(c);
  const bits = Array.from({ length: n }, (_, i) => ({ x: w * (i % 2 ? .1 : .9), y: h * .75, vx: (i % 2 ? 1 : -1) * w * (.1 + Math.random() * .75), vy: -h * (.7 + Math.random() * .8), c: ['#ff5fa2', '#39a9ff', '#ffd02e', '#58c18c', '#b48cff'][i % 5], a: Math.random() * 6, s: 5 + Math.random() * 6 }));
  const step = now => { const t = (now - t0) / 1000; x.clearRect(0, 0, w, h); if (t > 2.8) return c.remove(); x.globalAlpha = Math.min(1, (2.8 - t) * 1.5); for (const b of bits) { x.save(); x.translate(b.x + b.vx * t * .7, b.y + b.vy * t + h * .75 * t * t); x.rotate(b.a + t * 6); x.fillStyle = b.c; x.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2 * Math.abs(Math.cos(b.a + t * 9)) + 1); x.restore(); } requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
// Winning gives 30 exp, playing to the end 15. Giving up gives nothing, nor does a win handed over in the first moves.
function reward(won, none) {
  if (won) sparkle(); if (none) return;
  readLuck(); const n = won ? 30 : 15, full = topLv(), r = act('exp', { w: won ? 1 : 0 }); if (room) room.push();
  cheer(r, r.up ? `เลเวลอัป! Lv ${luck.lv}` : won ? 'ชนะแล้ว!' : 'เล่นจบเกม', full ? 'เลเวลสูงสุดแล้ว' : `+${n} EXP`);
}
function cheer(r, title, line) {
  if (r.frames.includes(Frames.CROWN)) shout.won('l', [Frames.TOP]); const g = $('#gain'); g.querySelector('b').textContent = title; g.querySelector('small').textContent = line + (r.tk ? ` · ตั๋วกาชา ${r.tk} ใบ` : '') + (r.gem ? ` · เพชร ${r.gem}` : '') + r.frames.map(i => ` · กรอบ${Frames.list[i].n}`).join(''); bar(g.querySelector('.xp')); g.hidden = false; clearTimeout(gainT); gainT = setTimeout(() => g.hidden = true, r.up ? 7000 : 4500); if (r.up) setTimeout(() => beep(660, 880, 1100, 1320), 500);
}
function dailyTicket() { if (!act('daily')) return; toast('ได้ตั๋วกาชาฟรีประจำวัน 1 ใบ'); }
const topLv = () => luck.lv >= Frames.TOP;
function bar(e) { if (topLv()) { e.firstElementChild.style.width = '100%'; return; } const k = Frames.need(luck.lv); e.firstElementChild.style.width = luck.exp / k * 100 + '%'; }
const TIERS = [['#ffd76a', '<path d="M12 2l3 6.500 7 .8-5.200 4.800 1.400 7L12 17.600 5.800 21.100l1.400-7L2 9.300l7-.8z"/>'], ['#5cc0ff', '<path d="M12 1.500 22 12 12 22.500 2 12z"/><path d="M12 1.500 8 12l4 10.500L16 12z" fill="#fff" opacity=".45"/>'], ['#c86bff', '<path d="M7 2h10l5 7-10 13L2 9z"/><path d="M7 2l5 7 5-7M2 9h20M12 9v13" stroke="#fff" stroke-width="1" fill="none" opacity=".7"/>'], ['#ffc53d', '<path d="M3 19 1.500 6.500 7.500 11 12 3l4.500 8 6-4.500L21 19z"/><path d="M3 21h18" stroke="#ffc53d" stroke-width="2"/>'], ['#ff7ad9', '<path d="M12 .500l2.600 8.900 8.900 2.600-8.900 2.600L12 23.500l-2.600-8.900L.500 12l8.900-2.600z"/><path d="M19.500 1l.9 2.600 2.600.9-2.600.9-.9 2.600-.9-2.600-2.600-.9 2.600-.9zM4.500 16l.9 2.600 2.600.9-2.600.9-.9 2.600-.9-2.600-2.600-.9 2.600-.9z" fill="#8fe9ff"/><circle cx="12" cy="12" r="2.600" fill="#fff"/>']];
const tierIcon = t => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="${TIERS[t][0]}">${TIERS[t][1]}</svg>`;
const TICKET = '<svg viewBox="0 0 28 20" aria-hidden="true"><path d="M2 2h24v5a3 3 0 0 0 0 6v5H2v-5a3 3 0 0 0 0-6z" fill="#ffd76a" stroke="#a86a14" stroke-width="1.500"/><path d="M14 5.500l1.400 3 3.200.4-2.400 2.200.7 3.200-2.900-1.600-2.900 1.600.7-3.200-2.400-2.200 3.200-.4z" fill="#a86a14"/></svg>', GEM = '<svg viewBox="0 0 26 22" aria-hidden="true"><path d="M7 1h12l6 7-12 13L1 8z" fill="#7f9bff" stroke="#dfe6ff" stroke-width="1.200"/><path d="M7 1l6 7 6-7M1 8h24M13 8v13" stroke="#fff" stroke-width="1" fill="none" opacity=".8"/></svg>';
let at = 0; // the frame on the stage
// Of the rarest frames that are not won yet only one shadow is on show, and nowhere it says how many there are. The frame of level 100 is no prize of the gacha: it is not here at all until one has it.
const unseen = i => !luck.own[i] && Frames.list[i].lv > 3 && !Frames.list[i].only, onShelf = () => { const one = Frames.order.find(unseen); return Frames.order.filter(i => (luck.own[i] || !Frames.list[i].only) && (!unseen(i) || i === one)); };
function drawWal() {
  document.querySelectorAll('.wal b').forEach((b, i) => { const t = (i % 2 ? luck.tk : luck.gem).toLocaleString('en'); if (b.textContent !== t) b.textContent = t; });
}
function drawLuck() {
  drawWal();
  $('#mine img').src = src(myPic()); $('#mine b').textContent = `${myName()} · Lv ${luck.lv}`; $('#mine small').textContent = topLv() ? 'เลเวลสูงสุดแล้ว' : `EXP ${luck.exp}/${Frames.need(luck.lv)}`; bar($('#mine .xp')); $('#bHair span').textContent = `กาชา · ตั๋ว ${luck.tk.toLocaleString('en')}`;
  if ($('#p0 .av')) $('#p0 .av').src = src(myPic());
  spa.hud(); if (!$('#dLuck').open) return;
  $('#lkMe').src = src(myPic()); $('#lkLv').textContent = `Lv. ${luck.lv}`; $('#lkXp').textContent = topLv() ? 'เลเวลสูงสุดแล้ว' : `${luck.exp} / ${Frames.need(luck.lv)}`; bar($('#lkBar'));
  if (!pulling) { $('#lkGem b').textContent = luck.gem.toLocaleString('en'); $('#lkTk b').textContent = luck.tk; }
  $('#lkGo').disabled = pulling || luck.tk < 1; $('#lkTen').disabled = pulling || luck.tk < 10;
  $('#lkHint').textContent = `ได้ Legend แน่นอนภายใน ${Math.max(1, Frames.LEGEND - luck.g)} ครั้ง · Mythic ลุ้นด้วยดวงล้วน ๆ`;
  const have = Object.keys(luck.own).length; $('#lkN').textContent = `กรอบของฉัน ${have} กรอบ`;
  $('#lkAll').replaceChildren(...onShelf().map(i => {
    const f = Frames.list[i], has = luck.own[i], on = luck.wear === i, b = el('button', `lk t${f.lv}${has ? '' : f.lv > 3 && !f.only ? ' no dark' : ' no'}${i === at ? ' at' : ''}`); b.type = 'button'; b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', `${unseen(i) ? 'กรอบลับ' : f.n} ${Frames.TIER[f.lv]}${on ? ' ใส่อยู่' : has ? ' มีแล้ว' : ' ยังไม่มี'}`);
    b.append(img(Frames.wrap(has ? plainSrc(prof[0].a) : '', i, !has))); if (on) b.append(el('small', '', 'ใส่อยู่')); else if (f.only) b.append(el('small', '', 'Lv 100')); else if (has > 1) b.append(el('small', '', 'x' + has));
    b.addEventListener('click', () => { if (pulling) return; at = i; stage(); drawLuck(); }); return b;
  }));
  $('#lkWay').replaceChildren(...Object.entries(Frames.PRIZES).map(([lv, p]) => { const e = el('div', luck.lv >= lv ? 'done' : ''), ic = el('span'); ic.innerHTML = luck.lv >= lv ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13l5 5L20 6" fill="none" stroke="#ffe9a8" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/></svg>' : p.only ? `<img alt="" src="${Frames.wrap('', Frames.CROWN, true)}">` : p.tk ? TICKET : p.gem ? GEM : `<img alt="" src="${Frames.wrap('', p.frame > 1 ? 1 : 9, true)}">`; e.append(el('b', '', 'Lv.' + lv), ic, el('small', '', p.tk ? `คูปอง ${p.tk.toLocaleString('en')}${p.gem ? ` + เพชร ${p.gem}` : ''}${p.only ? ' + กรอบ 100' : ''}` : `กรอบ ${Frames.TIER[p.frame]}+`)); return e; }));
  $('#lkBonus').textContent = luck.all ? 'สะสมครบแล้ว! ชื่อของคุณเป็นสีทองวิบวับ' : 'รับชื่อสีทองวิบวับ + เพชร 500';
}
// Shows frame `at` on the stage, with a button to wear it.
function stage() {
  const f = Frames.list[at], has = luck.own[at], on = luck.wear === at, s = $('#lkShow'), t = el('span', 'tier t' + f.lv); t.innerHTML = tierIcon(f.lv); t.append(f.only ? 'รางวัล Lv 100' : Frames.TIER[f.lv]);
  const dark = unseen(at); s.className = 't' + f.lv + (dark ? ' dark' : ''); s.replaceChildren(img(Frames.wrap(dark ? '' : plainSrc(prof[0].a), at, dark)));
  const say = [t, el('b', '', dark ? 'กรอบลับ' : `กรอบ${f.n}`)]; if (has) { const w = el('button', 'wear', on ? 'ถอดกรอบ' : 'ใส่กรอบนี้'); w.type = 'button'; w.addEventListener('click', () => { wearFrame(on ? -1 : at); stage(); }); say.push(w); } else say.push(el('small', '', dark ? 'สุ่มได้แล้วถึงจะเห็นของจริง' : f.only ? 'ได้เมื่อถึงเลเวล 100 เท่านั้น ไม่มีในกาชา' : 'ยังไม่มีกรอบนี้'));
  $('#lkSay').replaceChildren(...say);
}
function turnStage(d) { if (pulling) return; const o = onShelf(); at = o[(o.indexOf(at) + d + o.length) % o.length]; stage(); drawLuck(); }
function wearFrame(i) { act('wear', { i }); if (People.push) People.push(); if (room) room.push(); if (mode) paint(); }
function openLuck() { readLuck(); at = luck.wear >= 0 ? luck.wear : Frames.order.find(i => !Frames.list[i].only); $('#dLuck').showModal(); $('#dLuck').scrollTop = 0; stage(); drawLuck(); }
async function pullFrames(n) {
  if (pulling) return; readLuck(); if (luck.tk < n) return drawLuck(); pulling = true; drawLuck(); $('#lkSay').replaceChildren(el('b', '', 'กำลังเปิด…')); let res; try { res = await ask('frames', { n }); } catch { pulling = false; drawLuck(); stage(); return luckSay(Purse.NET); } if (!res) { pulling = false; stage(); return drawLuck(); }
  const s = $('#lkShow'), best = Math.max(0, ...res.got.filter(x => x.isNew).map(x => Frames.list[x.i].lv)), orb = el('span', 'orb'); orb.innerHTML = '<svg viewBox="-12 -12 24 24" aria-hidden="true"><path d="M0-11Q1.300-1.300 11 0 1.300 1.300 0 11-1.300 1.300-11 0-1.300-1.300 0-11z" fill="#fff"/></svg>';
  s.className = 'pull'; s.replaceChildren(orb); $('#lkSay').replaceChildren(el('b', '', 'กำลังเปิด…')); s.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); beep(330, 392, 440, 523); await wait(1000); s.className = `pull burst t${best}`; if (best > 3) beep(262, 392, 523, 784, 1047, 1319, 1568); await wait(best > 3 ? 1900 : best > 1 ? 1000 : 450);
  const gems = res.got.reduce((x, y) => x + y.gem, 0), extra = gems ? `ได้ซ้ำ รับเพชร ${gems}` : '';
  if (n === 1) { at = res.got[0].i; stage(); s.classList.add('pop'); $('#lkSay').append(el('small', '', res.got[0].isNew ? 'กรอบใหม่!' : extra)); }
  else {
    s.className = `ten t${best}`; s.replaceChildren(...res.got.map((x, k) => { const f = Frames.list[x.i], b = el('button', `lk t${f.lv}`); b.type = 'button'; b.style.animationDelay = calm ? '0s' : k * .09 + 's'; b.setAttribute('aria-label', `${f.n} ${Frames.TIER[f.lv]}`); b.append(img(Frames.wrap('', x.i))); if (x.isNew) b.append(el('small', '', 'ใหม่')); b.addEventListener('click', () => { if (!pulling) { at = x.i; stage(); drawLuck(); } }); return b; }));
    $('#lkSay').replaceChildren(el('b', '', `ได้กรอบใหม่ ${res.got.filter(x => x.isNew).length} แบบ`), el('small', '', `${extra ? extra + ' · ' : ''}แตะกรอบเพื่อดูใกล้ ๆ`)); await wait(900);
  }
  if (best > 2) grand.reveal({ t: best > 3 ? 2 : 1, host: $('#dLuck').open ? $('#dLuck') : body, at: s, quick: true, words: best > 3 ? 'หายากที่สุด!' : 'หายากพิเศษ!', show() {} }); else best > 1 ? beep(660, 880, 1100, 1320, 1760) : beep(660, 880); if (best > 3) shout.won('f', [...new Set(res.got.filter(x => x.isNew).map(x => x.i).filter(i => Frames.list[i].lv > 3))]);
  if (best === 2 || res.all) sparkle(res.all ? 160 : 80); if (res.all) toast(`สะสมครบ ${Frames.BASE} แบบแล้ว! ได้ชื่อสีทองวิบวับและเพชร 500`); pulling = false; drawLuck(); if (res.all) wearFrame(luck.wear);
}
$('#lkGo').addEventListener('click', () => pullFrames(1)); $('#lkTen').addEventListener('click', () => pullFrames(10)); $('#lkPrev').addEventListener('click', () => turnStage(-1)); $('#lkNext').addEventListener('click', () => turnStage(1));
$('#lkTk').addEventListener('click', () => { if (!pulling) openSwap(n => luckSay(swapped(n))); });
$('#lkGem').addEventListener('click', () => luckSay('สุ่มได้ของซ้ำรับเพชรคืน 20 ต่อชิ้น และได้จากรางวัลเลเวล 20'));
function luckSay(t) { const e = $('#lkNote'); e.textContent = t; e.hidden = false; clearTimeout(luckSay.t); luckSay.t = setTimeout(() => e.hidden = true, 3500); }
// What I have, gems and coupons, on every page and in every window; those left out show it already.
{
  const wal = tag => { const e = el(tag, 'wal'), g = el('i'), t = el('i'), a = el('b'), b = el('b'); g.innerHTML = GEM; t.innerHTML = TICKET; g.setAttribute('role', 'img'); g.setAttribute('aria-label', 'เพชร'); t.setAttribute('role', 'img'); t.setAttribute('aria-label', 'คูปอง'); a.title = 'เพชร'; b.title = 'คูปอง'; e.append(g, a, t, b); return e; };
  $('#mine>div').append(wal('span')); $('#lobby header h1').after(wal('div')); $('#title').after(wal('div')); $('#dGa header').append(wal('div')); $('#gaTk').hidden = true;
  for (const d of document.querySelectorAll('dialog')) if (!['dHair', 'dEgg', 'dLuck', 'dMe', 'dPf', 'dNew', 'dGa'].includes(d.id)) (d.querySelector('header') || d.querySelector('h2'))?.after(wal('div'));
  drawWal();
}
document.querySelectorAll('.tkI').forEach(e => { e.innerHTML = TICKET; }); $('#lkGem span').innerHTML = $('#spaGemI').innerHTML = $('#hbGem span').innerHTML = $('#egGem span').innerHTML = GEM;
const frameOdds = () => $('#lkOdds').replaceChildren(...['พบได้ง่าย', 'ระดับกลาง', 'หายากมาก', 'หายากพิเศษ', 'หายากที่สุด'].map((t, i) => { const e = el('li', 't' + i), a = el('span', 'tier t' + i); a.innerHTML = tierIcon(i); a.append(Frames.TIER[i]); e.append(a, el('span', '', t), el('b', '', Frames.ODDS[i] + '%')); return e; }).reverse()); frameOdds();
// The hot spring gets what it needs from here.
const spa = Spa({ walker: () => { readLuck(); return Pets.walker(luck.pet); }, petted: () => petHouse.open(luck.pet.on), seat: c => top10.rank(c), $, el, cid, store, toast, beep, name: myName, dressed: () => { if (prof[0].c) wearFace(); }, face: () => wearFace(), pic: () => src(myPic()), show: s => { show(s); if (People.push) People.push(); }, back: () => { unhash(); game = 's'; toLobby(); if (People.push) People.push(); }, home: () => { unhash(); show('games'); if (People.push) People.push(); }, first: () => { show('profile'); if (People.push) People.push(); }, profile: (c, ask) => { const p = folks.find(p => p.c === c); if (p && !ask) viewOf(p); return !!p; }, luck: () => openGacha(), day: today, sparkle, calm,
  spend: n => !!act('gem', { n }),
  hair: () => { readLuck(); return luck.hair; }, hairBox: () => openGacha(),
  rank: () => [luck.lv, luck.all ? 'gold' : '', luck.exp, Frames.need(luck.lv), luck.gem, luck.tk, luck.salt === 1],
  soak: take => { readLuck(); let got = 0; if (take) { const r = act('soak', { n: Math.min(1e4, Math.floor(+take)) }); if (r) { got = r.got; if (r.up) { sparkle(); cheer(r, `เลเวลอัป! Lv ${luck.lv}`, 'แช่น้ำพุร้อนจนตัวเบา'); } } } return { got, left: topLv() ? 0 : Frames.soakLeft(luck, today()), full: topLv(), ...Frames.SOAK }; } });
const top10 = Top({ cid, $, el, store, spa, calm });
// What others may see of me: never coupons, gems or a photo.
const profiles = Cards({ $, el, toast, beep, calm, self: () => top10.self(), text: (v, n) => str(v, n).trim(), img: a => img(src(a)), lv: lvOf, tags: saltTag, cleanLook: l => spa.cleanLook(l), dress: l => spa.dress(l), ready: () => spa.ready(), paint: (...a) => spa.mine(...a),
  mine: () => { readLuck(); return prof[0].n ? { n: myName(), lv: luck.lv, look: spa.look(), col: Object.keys(luck.own).length + Object.keys(luck.hair).length, st: { net: stats.net.slice(0, 2), wolf: stats.wolf, uno: stats.uno, race: stats.race } } : null; },
  now: p => { if (!p.id) return p; const q = friends.who(p.id); return { ...q, n: q.n || p.n, a: q.on || friends.nameOf(p.id) ? q.a : p.a }; }, state: p => friends.state(p), nameOf: id => friends.nameOf(id), ago: t => friends.ago(t), tell: id => friends.tell(id), changed: () => friends.draw(), chat: p => friends.chat(p), ask: p => friends.ask(p), invite: p => { $('#dFr').close(); chooseGame(p); } });
const friends = Friends({ cards: profiles, profile: p => profiles.open(p), hearted: () => profiles.post(true), $, el, store, toast, beep, cid, self: () => top10.self(), seal: async (t, e) => Net.seal(t, await sharedKey(e)), unseal: async (d, e) => Net.unseal(d, await sharedKey(e)), img: a => img(src(a)), where: p => WHERE[p.k](p.r), invite: p => chooseGame(p), changed: () => { drawFolks(); profiles.draw(); } });
const yard = Yard({ rank: c => top10.rank(c), $, el, cid, spa, store, name: myName, gold: () => luck.all ? 'gold' : '', salt: () => luck.salt === 1, active: () => !!mode && body.dataset.s === 'game', shown: seesRoom, place: () => room ? room.info.id : mode, members: () => room ? [...room.members.values()].filter(m => !m.gone).map(m => ({ c: m.c, n: m.n, w: m.w, gold: gold(m.a), salt: salty(m.a) })) : [], push: () => room && room.push(), send: m => room && room.send(m) });
const grand = Grand({ calm, audio });
const openHair = HairBox({ $, el, app: { grand: o => grand.reveal(o), won: l => shout.won('h', l), luck: () => { readLuck(); return luck; }, male: () => spa.look()?.g === 'm', pull: (n, man) => { readLuck(); return luck.tk < n ? null : ask('hair', { n, m: man }); }, swap: f => openSwap(f),
  beep, sparkle, toast, model: (x, n, t) => spa.model(x, n, t), fits: n => spa.fits(n), ready: () => spa.ready(), wear: n => spa.tryHair(n), closed: () => spa.refit() } });
const news = News({ $, el, store, known: !!saved.a?.n, free: () => !mode && body.dataset.s === 'games' && !body.classList.contains('wait') && !document.querySelector('dialog[open]') });
const petHouse = PetHouse({ $, el, beep, sparkle, toast, calm, grand: o => grand.reveal(o), won: (k, l) => shout.won(k, l), luck: () => { readLuck(); return luck; }, act, ask, follow: () => spa.walkPet(), swap: f => openSwap(f) });
// Gems into coupons, as many as one likes; done(n) hears how many it became.
const swapped = n => `แลกเพชร ${(n * Frames.PRICE).toLocaleString('en')} เป็นคูปอง ${n.toLocaleString('en')} ใบแล้ว`; let swapDone = null;
const swMost = () => Math.min(Math.floor(luck.gem / Frames.PRICE), 1e6 - luck.tk), swWant = () => { const v = $('#swN').value.trim(); return /^\d{1,7}$/.test(v) ? +v : 0; };
function drawSwap() { const most = swMost(), n = swWant(), ok = n >= 1 && n <= most; $('#swHave').textContent = most ? `แลกได้สูงสุด ${most.toLocaleString('en')} คูปอง` : `ใช้ ${Frames.PRICE} เพชร แลกได้ 1 คูปอง ตอนนี้เพชรยังไม่พอ`; $('#swSay').textContent = n > most && most ? 'เพชรไม่พอสำหรับจำนวนนี้' : ok ? `ใช้ ${(n * Frames.PRICE).toLocaleString('en')} เพชร เหลือ ${(luck.gem - n * Frames.PRICE).toLocaleString('en')} เพชร` : ''; $('#swGo').disabled = !ok; $('#swGo').textContent = ok ? `แลก ${n.toLocaleString('en')} คูปอง` : 'แลกคูปอง'; for (const b of document.querySelectorAll('#swQ button')) b.disabled = !most || +b.dataset.n > most; }
function openSwap(f) { readLuck(); swapDone = f; $('#swN').value = swMost() ? 1 : ''; drawSwap(); drawWal(); $('#dSwap').showModal(); $('#swN').select(); }
$('#swN').addEventListener('input', drawSwap); $('#swQ').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; readLuck(); $('#swN').value = +b.dataset.n || swMost(); drawSwap(); });
$('#swForm').addEventListener('submit', e => { e.preventDefault(); readLuck(); const n = swWant(); if (n < 1 || n > swMost()) return drawSwap(); const got = act('swap', { n }); if (!got) return; beep(660, 880); $('#dSwap').close(); swapDone?.(got); });
// One way in: the list of the gachas. What stands on each comes from what is in it.
function openGacha() {
  readLuck(); const H = Frames.HAIR, n = l => l.filter(i => luck.hair[i]).length, cl = [...H.box(0), ...H.box(1).filter(i => !H.eye(i))], ac = H.box(2);
  const pick = l => l.map(i => openHair.thumb(i)), put = (id, pics, got) => { $(id + ' .gp').replaceChildren(...pics); $(id + ' small').textContent = `มีแล้ว ${got} แบบ`; };
  put('#gaF', Frames.order.filter(i => Frames.list[i].lv < 4).slice(0, 1).map(i => img(Frames.wrap('', i))), Object.keys(luck.own).length); put('#gaC', pick([25, 945, 602]), n(cl)); put('#gaA', pick([1101, 706, 101]), n(ac)); put('#gaP', [17, 1, 37].map(i => Pets.pic(i, 4)), Object.keys(luck.pet.p).length);
  $('#gaTk b').textContent = luck.tk.toLocaleString('en'); $('#dGa').showModal();
}
for (const [id, f] of [['#gaF', () => openLuck()], ['#gaC', () => openHair('c')], ['#gaA', () => openHair('a')], ['#gaP', () => petHouse.eggs()]]) $(id).addEventListener('click', () => { $('#dGa').close(); f(); });
$('#hbFrame').addEventListener('click', () => { $('#dHair').close(); openGacha(); }); $('#lkMenu').addEventListener('click', () => { if (pulling) return; $('#dLuck').close(); openGacha(); }); $('#bHair').addEventListener('click', openGacha); document.querySelectorAll('.gaB').forEach(b => b.addEventListener('click', openGacha)); $('#charHair').addEventListener('click', openGacha);
$('#bPool').addEventListener('click', () => { shut(); spa.enter(); }); $('#bFit').addEventListener('click', () => spa.edit(false));

/* ---------- who is online ---------- */
const WHERE = { spa: r => r ? `แช่น้ำพุร้อน ${r.startsWith('ห้อง') ? 'ใน' + r : 'ห้อง ' + r}` : 'แช่บ่อน้ำพุร้อน', uno: r => r ? `เล่นอูโน่ ${r.startsWith('ห้อง') ? 'ใน' + r : 'ห้อง ' + r}` : 'เล่นอูโน่', wolf: r => r ? `เล่น Werewolf ${r.startsWith('ห้อง') ? 'ใน' + r : 'ห้อง ' + r}` : 'เล่น Werewolf', race: r => r ? `แข่งสัตว์เลี้ยง ${r.startsWith('ห้อง') ? 'ใน' + r : 'ห้อง ' + r}` : 'ซ้อมแข่งสัตว์เลี้ยง', lobby: () => 'กำลังเลือกห้อง', room: r => r.startsWith('ห้อง') ? `อยู่ใน${r}` : `อยู่ในห้อง ${r}`, lock: () => 'อยู่ในห้องรหัสผ่าน', bot: () => 'เล่นกับหมีขาว', two: () => 'เล่น 2 คน เครื่องเดียว' };
const myPlace = () => ({ n: myName(), a: tiny, fx: myFx(), k: body.dataset.s === 'spa' ? 'spa' : !mode ? 'lobby' : !net() ? mode : room?.info.lock ? 'lock' : room ? 'room' : 'lobby', r: (net() || party()) && room && !room.info.lock && !room.info.local ? room.info.n : body.dataset.s === 'spa' && spa.room() && !spa.room().info.lock ? spa.room().info.n : '' });
// The room we are in, with the game's or in the hot spring.
const here = () => room || spa.room();
let folks = [];
// Whatever goes wrong with the keys, everybody is shown.
const online = () => { Promise.race([inviteKeys(), new Promise(r => setTimeout(r, 4000))]).catch(() => 0).then(async () => { const card = myKey ? await Promise.race([friends.card(myKey.pub).catch(() => ({})), new Promise(r => setTimeout(r, 4000, {}))]) : {}; return People.start(cid, () => ({ ...myPlace(), e: myKey?.pub || '', ...card }), m => typeof m.a === 'string' && (m.a = bare(m.a), /^p[0-9]$/.test(m.a) || /^data:image\/jpeg;base64,[A-Za-z0-9+/=]{20,2600}$/.test(m.a)) && Object.hasOwn(WHERE, m.k) ? { n: str(m.n, 20).trim() || 'เพื่อน', a: withFx(m.a, m.fx), k: m.k, r: str(m.r, 30), e: typeof m.e === 'string' && /^[A-Za-z0-9+/=]{80,100}$/.test(m.e) ? m.e : '', i: typeof m.i === 'string' && /^[A-Za-z0-9+/]{87}=$/.test(m.i) ? m.i : '', s: typeof m.s === 'string' && /^[A-Za-z0-9+/=]{80,100}$/.test(m.s) ? m.s : '' } : null, list => {
  folks = list.sort((a, b) => (a.k !== 'lobby') - (b.k !== 'lobby') || a.n.localeCompare(b.n, 'th')); drawFolks(); friends.see(folks);
}); }); };
// One of the first three of Top spender comes online: everybody in this server is told, each of them once in ten minutes. Who was here before me is not news.
const met3 = new Map(), told3 = new Map(), born3 = Date.now(); setInterval(() => {
  const now = Date.now(), all = [{ c: cid, n: myName(), a: myPic(), me: true }, ...folks]; for (const c of met3.keys()) if (!all.some(p => p.c === c)) met3.delete(c); if (body.classList.contains('wait') || !['games', 'lobby', 'game', 'spa'].includes(body.dataset.s)) return;
  for (const p of all) { if (!met3.has(p.c)) met3.set(p.c, now); const r = top10.rank(p.c), w = r && top10.who(p.c); if (!w || met3.get(p.c) === 1) continue; const old = !p.me && met3.get(p.c) - born3 < 12000, last = told3.get(w) || 0; met3.set(p.c, 1); told3.set(w, now); if (!old && now - last > 6e5) shout.say({ n: `Top ${r}`, x: `${p.n} Top spender อันดับ ${r} ออนไลน์แล้ว!`, pic: img(src(p.a)) }); }
}, 1000);
function person(p, inviting) {
  const e = el('div', 'on1' + (p.me ? ' me' : '')), d = el('div'); if (p.me) { e.tabIndex = 0; e.setAttribute('role', 'button'); e.setAttribute('aria-label', 'ดูโปรไฟล์ของฉัน'); } else { e.dataset.c = p.c; d.className = 'who1'; d.tabIndex = 0; d.setAttribute('role', 'button'); d.setAttribute('aria-label', `ดูโปรไฟล์ของ ${p.n}`); } d.append(...saltTag(p.a), el('b', gold(p.a), p.n + (p.me ? ' (คุณ)' : '')), el('small', '', (lvOf(p.a) ? `Lv ${lvOf(p.a)} · ` : '') + WHERE[p.k](p.r))); const now = el('span', 'now', 'ออนไลน์'); e.append(img(src(p.a)), d, now);
  if (!p.me && p.e) { const wait = asked.get(p.c) > Date.now(), b = el('button', 'inv', wait ? 'ชวนแล้ว' : 'ชวน'); b.type = 'button'; b.disabled = wait; b.setAttribute('aria-label', `ชวน ${p.n}`); b.addEventListener('click', () => inviting(p)); const f = friends.state(p); if (f !== null) { const a = el('button', 'add' + (f ? ' ' + f : '')); a.type = 'button'; a.disabled = f === 'o'; a.setAttribute('aria-label', f === 'f' ? `ส่งข้อความหา ${p.n}` : f === 'o' ? `ขอเป็นเพื่อนกับ ${p.n} แล้ว` : f === 'i' ? `รับ ${p.n} เป็นเพื่อน` : `เพิ่ม ${p.n} เป็นเพื่อน`); a.title = a.getAttribute('aria-label'); a.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${f === 'f' ? '<path d="M4 4h16a2.500 2.500 0 0 1 2.500 2.500v8A2.500 2.500 0 0 1 20 17h-8l-5.500 4.500V17H4a2.500 2.500 0 0 1-2.500-2.500v-8A2.500 2.500 0 0 1 4 4z" fill="currentColor"/><path d="M12 14.200C8.800 12 7.700 10.500 7.700 9A2.200 2.200 0 0 1 12 8.200 2.200 2.200 0 0 1 16.300 9c0 1.500-1.100 3-4.300 5.200z" fill="#fff"/>' : `<circle cx="9.500" cy="8" r="4.200" fill="currentColor"/><path d="M1.500 20.500c0-4.500 3.300-7 8-7s8 2.500 8 7z" fill="currentColor"/><path d="${f === 'o' ? 'M16 7l2.500 2.500L23 5' : 'M19 4v8M15 8h8'}" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>`}</svg>`; if (f === 'f' && friends.unread(p)) a.append(el('i', '', friends.unread(p))); a.addEventListener('click', () => f === 'f' ? friends.chat(p) : friends.ask(p)); e.append(a); } e.append(b); }
  return e;
}
// My own profile: opened by pressing oneself, wherever one is shown.
const profBox = $('#dMe'), profSpin = Spin.hand($('#meView'), $('#meSpin')); let profOn = false;
function openProfile() {
  readLuck(); const n = v => v.toLocaleString('en'), pet = Pets.walker(luck.pet); $('#meP').src = src(myPic()); $('#meN').textContent = myName(); $('#meS').replaceChildren(...saltTag(myPic())); $('#meL').textContent = `Lv ${luck.lv} · ${topLv() ? 'เลเวลสูงสุดแล้ว' : `EXP ${luck.exp}/${Frames.need(luck.lv)}`}`; bar($('#meX')); $('#meC').textContent = friends.code() || 'กำลังเตรียม…';
  $('#meI').replaceChildren(...[['เพชร', n(luck.gem)], ['คูปอง', n(luck.tk)], ['สัตว์เลี้ยง', pet ? `${pet[2]} Lv ${pet[1]}` : Object.keys(luck.pet.p).length ? `${Object.keys(luck.pet.p).length} ตัว` : 'ยังไม่มี'], ...[['หมากฮอส', stats.net], ['Werewolf', stats.wolf], ['อูโน่', stats.uno], ['แข่งสัตว์', stats.race]].map(([t, s]) => [t, `${s[0]} ชนะ ${s[1]} แพ้`]), ['ใจที่ได้รับ', `${n(profiles.hearts())} ดวง`]].map(([t, v]) => { const e = el('div'); e.append(el('dt', '', t), el('dd', '', v)); return e; }));
  if (!profBox.open) profBox.showModal(); profBox.scrollTop = 0; const has = !!spa.look(); profBox.classList.toggle('bare', !has); if (has && !profOn) { profOn = true; const go = t => { if (!profBox.open) { profOn = false; return; } spa.mine($('#meView'), t, profSpin.tick(t)); requestAnimationFrame(go); }; spa.ready().then(() => requestAnimationFrame(go), () => { profOn = false; }); }
}
for (const [id, f] of [['#meEdit', () => { if (mode || spa.on()) return toast('ออกจากห้องก่อน แล้วค่อยแก้ชื่อหรือรูป'); away('profile'); }], ['#meFit', () => spa.edit(false)], ['#meFr', () => $('#bFr').click()]]) $(id).addEventListener('click', () => { profBox.close(); f(); });
$('#meCopy').addEventListener('click', async () => { const c = friends.code(); if (!c) return; try { await navigator.clipboard.writeText(c); toast('คัดลอกรหัสเพื่อนแล้ว'); } catch { toast(`รหัสของคุณคือ ${c}`); } });
const viewOf = p => profiles.open({ id: p.id, c: p.c, e: p.e, n: p.n, a: p.a, on: true, at: WHERE[p.k](p.r) }), other = e => { const r = e.target.closest?.('.on1[data-c]'), p = r && !e.target.closest('button') && folks.find(p => p.c === r.dataset.c); if (p) viewOf(p); return !!p; };
document.addEventListener('click', other); document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.on1[data-c] .who1') && other(e)) e.preventDefault(); });
const SELF = '#mine,.on1.me,.mee,.per.me'; document.addEventListener('click', e => { if (e.target.closest(SELF) && !e.target.closest('button')) openProfile(); });
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.(SELF)) { e.preventDefault(); openProfile(); } });
for (const e of [$('#mine'), $('.mee')]) { e.tabIndex = 0; e.setAttribute('role', 'button'); e.setAttribute('aria-label', 'ดูโปรไฟล์ของฉัน'); }
function drawFolks() {
  const me = { ...myPlace(), a: withFx(tiny, myFx()), me: true }, all = [me, ...folks].sort((a, b) => !b.me - !a.me && (a.me ? -1 : b.me ? 1 : 0) || (!a.me && !b.me ? (friends.state(b) === 'f') - (friends.state(a) === 'f') : 0)), key = JSON.stringify(all.map(p => [p.c, p.n, p.a.slice(-16), p.k, p.r, p.e, p.me ? 0 : friends.state(p), p.me ? 0 : friends.unread(p), asked.get(p.c) > Date.now()]));
  for (const h of document.querySelectorAll('.onN')) h.textContent = `ผู้เล่นออนไลน์ ${all.length} คน`; srv.people(all.length, folks.filter(p => p.c < cid).length);
  for (const box of document.querySelectorAll('.online')) if (box.dataset.key !== key) { box.dataset.key = key; box.replaceChildren(...all.map(p => person(p, chooseGame))); }
  if ($('#dLink').open) drawGuests();
}

/* ---------- inviting someone who is online ---------- */
// The people channel is public, so the room and its password are sealed for the invited player only.
const EC = { name: 'ECDH', namedCurve: 'P-256' }, asked = new Map(), refused = new Map();
let myKey = null, keying = null, guest = null, invite = null, inviteT;
const inviteKeys = () => keying = keying || crypto.subtle.generateKey(EC, false, ['deriveKey']).then(async k => { myKey = { k, pub: btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.exportKey('raw', k.publicKey)))) }; });
const sharedKey = async e => crypto.subtle.deriveKey({ name: 'ECDH', public: await crypto.subtle.importKey('raw', Uint8Array.from(atob(e), c => c.charCodeAt(0)), EC, false, []) }, myKey.k.privateKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
async function sendInvite(p) {
  const at = here(); if (!at || at.info.local) return; const i = at.info, r = { g: i.g || 'c', id: i.id, n: i.n, lock: i.lock, lim: i.lim, pw: room ? pass : at.pw };
  asked.set(p.c, Date.now() + 20000); setTimeout(drawFolks, 20100); drawFolks();
  try { Net.pub('people', { t: 'inv', f: cid, to: p.c, d: await Net.seal(JSON.stringify(r), await sharedKey(p.e)) }); toast(`ส่งคำชวนให้ ${p.n} แล้ว`); } catch { toast('ส่งคำชวนไม่ได้ ลองส่งลิงก์แทน'); }
}
function chooseGame(p) { if (!Net.online()) return toast('ยังเชื่อมต่อไม่ได้ ลองอีกครั้ง'); guest = p; $('#gInv').textContent = `ชวน ${p.n} เล่นอะไรดี`; $('#dInv').showModal(); }
document.querySelectorAll('#dInv [data-game]').forEach(b => b.addEventListener('click', async () => {
  const p = guest; $('#dInv').close(); if (!p) return; guest = null; const g = b.dataset.game, id = uid(); game = g;
  await join({ id, n: `ห้องของ${myName()}`.slice(0, 30), lock: false, g: game, lim: 0 }, await Net.makeKey(id, ''), '', { made: true }); sendInvite(p);
}));
function drawGuests() { const l = folks.filter(p => !here()?.members.has(p.c)); $('#guests').replaceChildren(...(l.length ? l.map(p => person(p, sendInvite)) : [el('p', 'fine', 'ตอนนี้ไม่มีคนอื่นออนไลน์ ส่งลิงก์ให้เพื่อนได้เลย')])); }
People.mail = async (m, from) => {
  if (m.t === 'fr') return friends.hear(m, from);
  if (m.t === 'ans') { if (asked.has(m.f)) toast(m.ok ? `${from.n} กำลังเข้ามา` : `${from.n} ยังไม่ว่าง`); return; }
  if (!invites || refused.get(m.f) > Date.now() || !from.e || typeof m.d !== 'string' || m.d.length > 2000) return;
  let r; try { r = JSON.parse(await Net.unseal(m.d, await sharedKey(from.e))); } catch { return; }
  if (!r || !/^[0-9a-f]{12}$/.test(r.id) || !['c', 'w', 'u', 'r', 's'].includes(r.g) || r.id === here()?.info.id) return;
  invite = { f: m.f, g: r.g, id: r.id, n: str(r.n, 30) || 'ห้องของเพื่อน', lock: !!r.lock, lim: [0, 30, 60].includes(r.lim) ? r.lim : 0, pw: str(r.pw, 30) };
  $('#invite img').src = src(from.a); $('#invite b').textContent = `${from.n} ชวน${r.g === 's' ? 'แช่' : 'เล่น'}${titleOf(r.g) === 'Werewolf' ? ' Werewolf' : titleOf(r.g)}`; $('#invite small').textContent = inGame() || party()?.playing() ? 'ถ้าไปตอนนี้ เกมที่เล่นอยู่จะถือว่าแพ้' : invite.n;
  $('#invite').hidden = false; beep(660, 880, 1100); clearTimeout(inviteT); inviteT = setTimeout(() => $('#invite').hidden = true, 30000);
};
const answer = ok => { const v = invite; invite = null; clearTimeout(inviteT); $('#invite').hidden = true; if (v) Net.pub('people', { t: 'ans', f: cid, to: v.f, ok: ok ? 1 : 0 }); return v; };
$('#invNo').addEventListener('click', () => { const v = answer(false); if (v) refused.set(v.f, Date.now() + 120000); });
$('#invYes').addEventListener('click', async () => {
  const v = answer(true); if (!v) return; document.querySelectorAll('dialog[open]').forEach(d => d.close());
  if (mode) exitGame(); wanted = ''; game = v.g; join({ id: v.id, n: v.n, lock: v.lock, lim: v.lim, g: v.g }, await Net.makeKey(v.id, v.pw), v.pw);
});
async function pictures() { small = await shrink(prof[0].a); tiny = await shrink(prof[0].a, [[56, .6], [48, .5], [40, .4], [32, .3]], 2400); }

/* ---------- lobby ---------- */
let closeLobby = null, rooms = [], LINK = /^#(2-)?([wurs]-)?([0-9a-f]{12})$/, wanted = '', wantSrv = 0, since = 0, game = 'c';
const linked = () => { const m = LINK.exec(location.hash); if (m) { wantSrv = m[1] ? 1 : 0; wanted = m[3]; game = m[2] ? m[2][0] : 'c'; } return !!m; }; if (linked()) srv.aim(wantSrv);
const show = s => { if (s !== 'spa') spa.stop(); if (s === 'games') { readLuck(); drawLuck(); news.offer(); setTimeout(() => checkIn.offer(), 600); } body.dataset.s = s; scrollTo(0, 0); };
const conn = () => { $('#conn').textContent = Net.online() ? 'เชื่อมต่อแล้ว' : 'กำลังเชื่อมต่อ…'; if (!rooms.length) listRooms(); };
function toLobby() {
  mode = null; delete body.dataset.mode; store('sessionStorage', 'bc-play', null); show('lobby'); since = Date.now(); rooms = [];
  $('#me img').src = src(myPic()); $('#me b').textContent = myName();
  body.dataset.g = game; $('#lobby h1').textContent = titleOf(game); $('#bSolo').textContent = game === 'r' ? 'ซ้อมดูสนาม' : 'ลองเล่นกับบอท'; cards.forEach(c => c.remove()); cards.clear();
  const [a, b] = [stats.bot, stats.net]; $('#me small').textContent = game === 's' ? `Lv ${luck.lv}` : partyOf(game) ? `ชนะ ${stats[partyOf(game)][0]} แพ้ ${stats[partyOf(game)][1]}` : `ออนไลน์ชนะ ${b[0]} แพ้ ${b[1]} · กับหมีชนะ ${a[0]} แพ้ ${a[1]}`;
  Net.start(conn); conn(); online(); if (closeLobby) closeLobby();
  closeLobby = Lobby.open(r => { rooms = r; listRooms(); const w = wanted && r.find(x => x.id === wanted); if (w) { wanted = ''; knock(w); } }, game);
  setTimeout(() => { if (body.dataset.s === 'lobby') listRooms(); }, 6600);
  if (wanted) { const w = wanted; toast('กำลังหาห้องที่เพื่อนชวน…'); setTimeout(() => { if (wanted === w && body.dataset.s === 'lobby') { wanted = ''; toast('ห้องที่ชวนปิดไปแล้ว เลือกห้องอื่นหรือสร้างใหม่ได้เลย'); } }, 12000); }
}
const LOCK = '<svg viewBox="0 0 16 16" aria-label="มีรหัสผ่าน"><path d="M4.500 7V5a3.500 3.500 0 0 1 7 0v2" fill="none" stroke="#2f7fb5" stroke-width="2"/><rect x="2.500" y="7" width="11" height="8" rx="2.500" fill="#2f7fb5"/></svg>';
const cards = new Map();
// Cards are updated in place, so a list that refreshes never moves the button being pressed.
function listRooms() {
  const box = $('#rooms'), n = rooms.length;
  $('#count').textContent = n ? `มี ${n} ห้อง` : Net.online() && Date.now() - since > 6500 ? 'ยังไม่มีห้อง' : 'กำลังหาห้อง…';
  let none = box.querySelector('.none');
  if (!n && !none) { none = el('div', 'none'); none.innerHTML = Art.sit(outfit, false, 'happy') + '<p>สร้างห้องแรกแล้วชวนเพื่อนมาเล่นกัน</p>'; box.append(none); } else if (n && none) none.remove();
  for (const [id, c] of cards) if (!rooms.some(r => r.id === id)) { c.remove(); cards.delete(id); }
  for (const r of rooms) {
    let c = cards.get(r.id);
    if (!c) { c = el('div', 'room'); const d = el('div'), b = el('button', '', 'เข้าห้อง'); d.append(el('b'), el('small'), el('small')); c.append(d, b); b.addEventListener('click', () => { const x = rooms.find(y => y.id === r.id); if (x) knock(x); }); box.append(c); cards.set(r.id, c); }
    const free = r.s.filter(x => !x).length, [t, a, b] = [c.querySelector('b'), ...c.querySelectorAll('small')];
    c.classList.toggle('play', !free); t.textContent = r.n; if (r.lock) t.insertAdjacentHTML('afterbegin', LOCK);
    if (r.g === 's') { c.classList.remove('play'); a.textContent = `${r.c} คนกำลังแช่น้ำ`; b.hidden = true; continue; }
    if (r.g !== 'c') { c.classList.toggle('play', r.play); a.textContent = `${r.c} คน · ${r.play ? 'กำลังเล่น เข้าไปดูได้' : 'รอเริ่มเกม'}`; b.textContent = r.p[0] && `หัวหน้าห้อง ${r.p[0]}`; b.hidden = !r.p[0]; continue; }
    a.textContent = `${r.c} คน · ${free ? `ที่นั่งว่าง ${free}` : 'กำลังเล่น เข้าไปดูได้'}${r.lim ? ` · ตาละ ${r.lim} วินาที` : ''}`;
    b.textContent = r.p.filter(Boolean).join(' กับ '); b.hidden = !b.textContent;
    c.querySelector('button').setAttribute('aria-label', 'เข้าห้อง ' + r.n);
  }
}
let door = null;
async function knock(r) {
  if (!r.lock) { const key = await Room.unlock(r.id, '', r.chk); return key ? join(r, key, '') : toast('เข้าห้องนี้ไม่ได้'); }
  door = r; $('#jpL').textContent = `รหัสผ่านของ "${r.n}"`; $('#jp').value = ''; $('#jpErr').textContent = ''; if (!$('#dPw').open) $('#dPw').showModal();
}
$('#dPw form').addEventListener('submit', async e => { e.preventDefault(); const r = door, pw = $('#jp').value.trim(), key = r && await Room.unlock(r.id, pw, r.chk); if (!key) { $('#jpErr').textContent = 'รหัสผ่านไม่ถูกต้อง'; return; } if (door !== r || !$('#dPw').open) return; $('#dPw').close(); join(r, key, pw); });
const away = s => { if (closeLobby) closeLobby(); closeLobby = null; wanted = ''; show(s); };
for (const b of ['#me', '#bHome']) $(b).addEventListener('click', () => away('profile'));
$('#bGames').addEventListener('click', () => away('games'));
for (const [b, g] of [['#gC', 'c'], ['#gW', 'w'], ['#gU', 'u'], ['#gR', 'r'], ['#gS', 's']]) $(b).addEventListener('click', () => { game = g; toLobby(); });
document.querySelectorAll('dialog .x').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));
$('#bMake').addEventListener('click', () => { $('#rn').value = `ห้องของ${myName()}`.slice(0, 30); $('#mkErr').textContent = ''; $('#dMake').showModal(); });
$('#kind').addEventListener('change', () => { const l = $('[name=kind]:checked').value === 'lock'; $('#pwBox').hidden = !l; if (l) $('#rp').focus(); });
$('#dMake form').addEventListener('submit', async e => {
  e.preventDefault(); const lock = $('[name=kind]:checked').value === 'lock', pw = lock ? $('#rp').value.trim() : '', err = t => $('#mkErr').textContent = t;
  if (lock && pw.length < 4) return err('ตั้งรหัสผ่านอย่างน้อย 4 ตัว');
  const id = uid(); $('#mkGo').disabled = true;
  try { if (!Net.online()) { err('กำลังเชื่อมต่อ…'); if (!await Net.ready()) return err('ยังเชื่อมต่อไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองอีกครั้ง'); err(''); if (!$('#dMake').open) return; } await join({ id, n: $('#rn').value.trim() || `ห้องของ${myName()}`, lock, g: game, lim: game !== 'c' ? 0 : +$('[name=lim]:checked').value }, await Net.makeKey(id, pw), pw, { made: true }); $('#dMake').close(); } finally { $('#mkGo').disabled = false; }
});
function play(m) { if (closeLobby) { closeLobby(); closeLobby = null; } mode = m; body.dataset.mode = m; $('#bLink').hidden = m !== 'net' && !PARTY[m]; talk = [null, null]; typing.clear(); $('#typing').textContent = ''; stk(false); show('game'); unread = 0; $('#tGame small').textContent = ''; goPage(0, true); yard.start(); }
function local(m) { play(m); online(); wins = [0, 0]; S = fresh(1); $('#title').textContent = m === 'bot' ? 'เล่นกับหมีขาว' : '2 คน เครื่องเดียว'; clearChat(); newGame(true); if (m === 'bot') bot('hello'); }
$('#bSolo').addEventListener('click', () => joinParty({ id: uid(), n: game === 'r' ? 'ซ้อมแข่งสัตว์เลี้ยง' : `${titleOf(game)} กับบอท`, local: 1, g: game }, null, '', {})); $('#bBook').addEventListener('click', () => W.book()); $('#bRoles').addEventListener('click', () => W.book());
$('#bBot').addEventListener('click', () => $('#dBot').showModal()); $('#bTwo').addEventListener('click', () => $('#dTwo').showModal());
$('#dBot form').addEventListener('submit', () => { level = +$('[name=lv]:checked').value; local('bot'); });
$('#dTwo form').addEventListener('submit', () => local('two'));

/* ---------- online room ---------- */
// Other people's data is untrusted: check every field before use.
const int = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
function cleanState(s) {
  if (!s || !int(s.g, 1, 9999) || !int(s.v, 0, 9999) || !int(s.t, 0, 1) || !int(s.q, 0, 99) || typeof s.b !== 'string' || !/^[0-4]{64}$/.test(s.b)) return null;
  if (s.over !== null && !int(s.over, 0, 2) || !['', 'give', 'time', 'draw'].includes(s.rs)) return null;
  if (s.lm !== null && !(Array.isArray(s.lm) && s.lm.length > 1 && s.lm.length < 20 && s.lm.every(x => int(x, 0, 63)))) return null;
  if (!Array.isArray(s.p) || s.p.length !== 2 || !s.p.every(x => /^[0-9a-f]{12}$/.test(x))) return null;
  const b = [...s.b].map(Number); if (b.some((p, i) => p && !(((i >> 3) + (i & 7)) % 2))) return null;
  return { g: s.g, v: s.v, b, t: s.t, q: s.q, lm: s.lm, over: s.over, rs: s.rs, p: [...s.p] };
}
const handlers = {
  self: () => ({ n: myName(), a: small, fx: myFx(), seat, sat, dr: offer, m: msgs, w: yard.self(), s: S.p ? { ...S, b: S.b.join('') } : null }),
  listing: () => ({ s: [0, 1].map(i => owner(i) ? 1 : 0), p: room && !room.info.lock ? [0, 1].map(i => player(i)?.n || '') : ['', ''], play: live() }),
  clean: m => typeof m.a === 'string' && (m.a = bare(m.a), /^p[0-9]$/.test(m.a) || /^data:image\/jpeg;base64,[A-Za-z0-9+/=]{20,6000}$/.test(m.a)) && Number.isInteger(m.q)
    ? { n: str(m.n, 20).trim() || 'เพื่อน', a: withFx(m.a, m.fx), seat: int(m.seat, -1, 1) ? m.seat : -1, sat: Number.isFinite(m.sat) ? m.sat : Infinity, dr: str(m.dr, 12), s: cleanState(m.s), m: Array.isArray(m.m) ? m.m.slice(-8) : [], w: yard.clean(m.w) } : null,
  event(kind, m) {
    if (kind === 'join') { note(`${m.n} เข้าห้อง`); beep(660, 880); }
    if (kind === 'gone') note(m.seat < 0 ? `${m.n} ออกจากห้อง` : `${m.n} หลุดหรือออกจากห้อง`);
    if (kind === 'back') note(`${m.n} กลับมาแล้ว`);
  },
  chat(m, x) {
    if (x.t === 'go' || x.t === 'md') return yard.hear(m.c, x); if (muted.has(m.c)) return;
    if (x.t === 'ty') { typing.set(m.c, Date.now()); showTyping(); setTimeout(showTyping, 3100); }
    if (x.t === 'gif') return hearGif(m, x);
    if (x.t === 'img' && typeof x.d === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]{20,64000}$/.test(x.d)) { typing.delete(m.c); showTyping(); post(party() ? -1 : sideOf(m), m, '', false, x.d); beep(760); }
  },
  change() { if (room) sync(); }
};
const typing = new Map(), showTyping = () => { const n = [...typing].filter(([c, t]) => Date.now() - t < 3000 && room?.members.has(c)).map(([c]) => room.members.get(c).n); $('#typing').textContent = n.length ? `${n.slice(0, 2).join(', ')} กำลังพิมพ์…` : ''; };
const sideOf = m => [0, 1].findIndex(k => owner(k)?.c === m.c);
let wasSeat = [null, null], drawSeen = '';
const shut = () => { if (closeLobby) closeLobby(); closeLobby = null; wanted = ''; }, unhash = () => { try { history.replaceState(null, '', location.pathname + location.search); } catch { /* sandboxed */ } };
// A room of one's own in the hot spring. It lives as long as somebody is in it.
async function joinSpa(info, key, pw, opt) {
  const chk = await Net.seal(info.id, key); shut(); try { history.replaceState(null, '', `#${srv.tag()}s-${info.id}`); } catch { /* sandboxed */ }
  spa.enter({ id: info.id, n: info.n, lock: !!info.lock, key, chk, pw, made: !!opt.made }); online();
}
async function join(info, key, pw, opt = {}) {
  if (info.g === 's') return joinSpa(info, key, pw, opt);
  if (partyOf(info.g)) return joinParty(info, key, pw, opt);
  room = null; seat = opt.seat ?? -1; sat = opt.sat || 0; clean = true; offer = ''; msgs = []; heard = new Set(); muted = new Set(); hist = []; wins = opt.wins || [0, 0]; pass = pw; wasSeat = [null, null]; drawSeen = '';
  play('net'); $('#title').textContent = info.n; clearChat(); reset(opt.S || { ...fresh(1), g: 0 });
  if (opt.chat) opt.chat.forEach(m => { chat.push(m); draw(m); });
  room = await Room.enter({ id: info.id, n: info.n, lock: !!info.lock, lim: info.lim || 0, g: 'c' }, key, cid, handlers);
  try { history.replaceState(null, '', '#' + srv.tag() + info.id); } catch { /* sandboxed */ }
  if (opt.made) { note('สร้างห้องแล้ว กดชวนเพื่อนเพื่อส่งลิงก์'); sitDown(0); } else if (!opt.chat) note(`เข้าห้อง ${info.n} แล้ว`);
  save(); sync(); online();
}
function leaveRoom() { if (!room) return; if (party()) party().close(); if (inGame()) end(1 - seat, 'give'); const r = room; seat = -1; setTimeout(() => r.leave(), 80); room = null; unhash(); }
/* ---------- rooms for many players (the games are in wolf-ui.js and uno-ui.js) ---------- */
const kit = k => ({ had: t => chat.slice(-15).some(m => m.note === t), $, el, img, src, cid, note, beep, toast, store, name: myName, pic: myPic, active: () => mode === k, push: () => room && room.push(), crowd: () => crowd(),
  post: (who, t, mine) => post(-1, who, t, !!mine), score: won => { stats[k][won ? 0 : 1]++; store('localStorage', 'bc-stats', stats); reward(won); } });
PARTY.wolf = { g: 'w', bots: 6, app: WolfGame(kit('wolf')) }; PARTY.uno = { g: 'u', bots: 3, app: UnoGame(kit('uno')) }; PARTY.race = { g: 'r', bots: 0, app: RaceGame({ ...kit('race'), gem: GEM, sparkle, purse: () => { readLuck(); return luck; },
  enter: a => ask('rin', a), leave: a => ask('rout', a), draw: Purse.race, raced: () => { readLuck(); return luck.rd === today() ? luck.rn : 0; },
  pets: () => { readLuck(); const t = Date.now(); return Object.keys(luck.pet.p).map(Number).filter(i => Pets.lv(luck.pet.p[i]) >= Pets.WALK && !Pets.strike(luck.pet.p[i], t)).sort((a, b) => (b === luck.pet.on) - (a === luck.pet.on)).map(i => [i, Pets.lv(luck.pet.p[i]), luck.pet.p[i].n || '']); } }) };
const W = PARTY.wolf.app;
const partyHandlers = W => ({
  self: () => ({ n: myName(), a: small, fx: myFx(), m: msgs, w: yard.self(), ...W.self() }), listing: () => W.listing(), event: handlers.event,
  clean(m) { const p = handlers.clean(m); return p && { ...p, ...W.clean(m) }; },
  chat(m, x) { handlers.chat(m, x); W.hear(m, x); },
  change() { if (room && party()) { hear(); showTyping(); W.render(); } }
});
async function joinParty(info, key, pw, opt) {
  const m = partyOf(info.g), W = PARTY[m].app;
  room = null; seat = -1; msgs = []; heard = new Set(); muted = new Set(); pass = pw; await W.prepare();
  play(m); $('#title').textContent = info.n; clearChat(); if (opt.chat) opt.chat.forEach(m => { chat.push(m); draw(m); });
  if (info.local) { room = { info, members: new Map(), born: Date.now(), send() {}, push() {}, list() {}, leave() {} }; $('#bLink').hidden = true; }
  else { const r = await Room.enter({ id: info.id, n: info.n, lock: !!info.lock, lim: 0, g: info.g }, key, cid, partyHandlers(W)); if (mode !== m) return r.leave(); room = r; try { history.replaceState(null, '', `#${srv.tag()}${info.g}-` + info.id); } catch { /* sandboxed */ } }
  $('#who').className = ''; $('#who').disabled = true; $('#who img').src = src(myPic()); W.open(room, info.local && PARTY[m].bots); if (opt.made) note('สร้างห้องแล้ว กดชวนเพื่อนเพื่อส่งลิงก์'); else if (!opt.chat) note(info.local ? m === 'race' ? 'ซ้อมดูสนามได้เลย ไม่ใช้เพชร' : 'ลองเล่นกับบอท กดเริ่มเกมได้เลย' : `เข้าห้อง ${info.n} แล้ว`);
  room.push(); room.list(); save(); W.render(); online();
}
function sitDown(k) { if (!net() || seat >= 0 || owner(k)) return; seat = k; sat = Date.now(); room.push(); room.list(); rebuild(); save(); sync(); }
// New chat lines, which travel inside each member's presence.
function hear() {
  for (const m of room.members.values()) for (const x of m.m) {
    if (!Array.isArray(x) || typeof x[0] !== 'string' || typeof x[1] !== 'string') continue;
    const k = m.c + x[0]; if (heard.has(k)) continue; heard.add(k);
    if (muted.has(m.c) || !x[1].trim()) continue; typing.delete(m.c); post(party() ? -1 : sideOf(m), m, x[1].slice(0, 160), false); yard.say(m.c, x[1].slice(0, 160)); beep(760); if (party()) party().hearsay(m.c, x[1]);
  }
}
// Runs on every message and every two seconds: settle seats, take over newer games, start new ones.
function sync() {
  if (!net() || !room) return;
  if (seat >= 0 && owner(seat).c !== cid) { seat = -1; clean = true; note('มีคนนั่งก่อนแล้ว'); room.push(); }
  const now = [0, 1].map(k => owner(k)?.c || null);
  if (now.join() !== wasSeat.join()) { wasSeat = now; room.list(); }
  hear(); showTyping(); follow();
  const o = rival(), ask = o?.dr && inGame() && o.dr === `${S.g}:${S.v}` ? o.dr : '';
  if (ask && ask !== drawSeen) { drawSeen = ask; note(`${o.n} ขอเสมอ`); beep(500, 600); }
  if (seat === 0 && o && !o.gone && !paired() && !busy && Date.now() - room.born > 2500) { wins = [0, 0]; S = { ...S, p: [cid, o.c] }; clean = false; newGame(); }
  refresh();
}
// Take over a newer game state; a move is replayed through our own rules.
const rank = s => s.g * 1e6 + s.v * 10 + (s.rs ? 5 : 0);
function follow() {
  if (busy) return;
  const mine = inGameSeat() && !clean; let r = null, from = null;
  for (const m of room.members.values()) if (m.s && (!r || rank(m.s) > rank(r))) if (mine ? m.c === S.p[1 - seat] || (m.seat >= 0 && m.s.p.includes(cid) && m.s.p.includes(m.c)) : true) { r = m.s; from = m; }
  if (!r || rank(r) <= rank(S)) return;
  const same = r.g === S.g && S.p && r.p.join() === S.p.join();
  if (same && r.v === S.v + 1 && r.lm && !r.rs && !(mine && S.t === seat)) {
    const t = Rules.turns(S.b, S.t).find(t => t.path.join() === r.lm.join());
    if (t) { runTurn(t, true).then(() => room && sync()); return; }
  }
  if (!mine) { const news = r.g > S.g, over = r.over !== null && S.over === null && !news && !clean; if (news && S.p && S.p.join() !== r.p.join()) wins = [0, 0]; clean = false; hist = []; reset(r); if (over) finish(); if (inGameSeat()) room.push(); return; }
  if (same && r.rs && S.over === null && ((r.rs !== 'draw' && r.over === seat) || (r.rs === 'draw' && r.over === 2 && offer === `${S.g}:${S.v}`))) { epoch++; busy = false; prog = sel = null; S = { ...S, v: r.v, over: r.over, rs: r.rs, lm: null }; finish(); room.push(); rebuild(); save(); return; }
  if (r.g > S.g && r.v === 0 && r.p[seat] === cid && r.p[1 - seat] === from.c && (S.over !== null || !paired() || r.p.join() !== S.p.join())) { if (r.p.join() !== S.p.join()) wins = [0, 0]; hist = []; reset(fresh(r.g, r.p)); note(`เริ่มเกม ${nameOf(S.t)} เดินก่อน`); room.push(); }
}
let crowdKey = '';
function crowd() {
  const box = $('#people');
  const many = net() || party(), list = many ? [{ c: cid, n: myName(), a: myPic(), me: true, gone: 0 }, ...(room ? room.members.values() : [])] : [0, 1].map(i => ({ ...player(i), side: i, c: i }));
  for (const m of list) if (m.side === undefined) m.sd = party() ? -1 : m.me ? seat : sideOf(m); else m.sd = m.side;
  list.sort((a, b) => (a.sd < 0) - (b.sd < 0) || a.sd - b.sd);
  const key = JSON.stringify(list.map(m => [m.c, m.n, m.a.length, m.a.slice(-20), m.sd, !!m.gone, muted.has(m.c), party() && party().tag(m.c)])); if (key === crowdKey) return; crowdKey = key;
  box.replaceChildren(el('b', '', many ? `${list.filter(m => !m.gone).length} คน` : 'แชท'), ...list.map(m => { const s = el('span', (m.sd >= 0 ? 's' + m.sd : '') + (m.gone ? ' off' : '')); s.append(img(src(m.a)), el('i', '', m.n)); return s; }));
  $('#plist').replaceChildren(...list.map(m => {
    const e = el('div', 'per' + (many && m.me ? ' me' : '') + (m.sd >= 0 ? ' s' + m.sd : '') + (m.gone ? ' off' : '')), d = el('div'); d.append(...saltTag(m.a), el('b', gold(m.a), m.n + (m.me ? ' (คุณ)' : '')), el('small', '', (lvOf(m.a) ? `Lv ${lvOf(m.a)} · ` : '') + (m.gone ? 'หลุดการเชื่อมต่อ' : m.sd >= 0 ? `ผู้เล่น หมาก${COLOR[m.sd]}` : party() ? party().tag(m.c) : 'ผู้ชม'))); e.append(img(src(m.a)), d);
    if (many && !m.me) { const b = el('button', '', muted.has(m.c) ? 'เลิกซ่อน' : 'ซ่อนข้อความ'); b.addEventListener('click', () => { muted.has(m.c) ? muted.delete(m.c) : muted.add(m.c); crowd(); }); e.append(b); }
    return e;
  }));
}
$('#people').addEventListener('click', () => $('#dPeople').showModal());

/* ---------- buttons ---------- */
// Second press confirms.
function twice(b, ask, need, go) { let t = 0, was = ''; const undo = () => { clearTimeout(t); t = 0; b.textContent = was; }; b.addEventListener('click', () => { if (t) { undo(); return go(); } if (!need()) return go(); was = b.textContent; b.textContent = ask; t = setTimeout(undo, 3500); }); }
twice($('#bGive'), 'ยืนยันยอมแพ้', () => true, () => { if (S.over !== null || busy || (net() && !inGame())) return; end(1 - (net() ? seat : S.t), 'give'); });
twice($('#bStand'), 'ลุก = แพ้', inGame, () => { if (seat < 0) return; if (inGame()) end(1 - seat, 'give'); seat = -1; clean = true; room.push(); room.list(); rebuild(); save(); });
twice($('#bBack'), 'ออก = แพ้', () => inGame() || party() && party().playing(), () => { exitGame(); toLobby(); });
function exitGame() { leaveRoom(); epoch++; busy = false; prog = sel = null; mode = null; }
$('#bDraw').addEventListener('click', () => { if (!inGame() || busy) return; if (rival()?.dr === `${S.g}:${S.v}`) return end(2, 'draw'); offer = `${S.g}:${S.v}`; note('ขอเสมอไปแล้ว รออีกฝ่ายตอบ'); room.push(); paint(); });
document.querySelectorAll('.sit').forEach(b => b.addEventListener('click', () => sitDown(+b.closest('.pl').dataset.i)));
$('#bAgain').addEventListener('click', () => { if (S.over !== null && (!net() || (seat >= 0 && paired()))) newGame(); });
$('#bUndo').addEventListener('click', () => {
  if (!hist.length || busy) return;
  if (S.over !== null && S.over < 2) wins[S.over] = Math.max(0, wins[S.over] - 1);
  let s = hist.pop(); while (mode === 'bot' && s.t === 1 && hist.length) s = hist.pop();
  reset(s); think();
});
$('#bHint').addEventListener('click', () => { if (!canPlay() || prog) return; const t = Rules.best(S.b, S.t, 2); if (t) { hint = t.path; sel = t.path[0]; paint(); toast('ลองเดินไปช่องกรอบน้ำเงินสิ'); } });
$('#bLink').addEventListener('click', () => { drawGuests(); $('#dLink').showModal(); });
$('#bCopy').addEventListener('click', async () => {
  const u = location.href.split('#')[0] + '#' + srv.tag() + (party() || !room ? `${here().info.g}-` : '') + here().info.id, lock = here().info.lock, t = lock ? `${u}\nรหัสผ่าน: ${room ? pass : here().pw}` : u;
  try { await navigator.clipboard.writeText(t); toast(lock ? 'คัดลอกลิงก์และรหัสผ่านแล้ว ส่งให้เพื่อนได้เลย' : 'คัดลอกลิงก์แล้ว ส่งให้เพื่อนได้เลย'); } catch { toast(t); }
});
/* The menu at the right edge. A press on a row shuts it first; then the row does what it does. */
// The title of the god of salt, for a thousand things drawn twice: it comes by itself and can be taken off and put on again.
function drawSalt() { const n = Frames.dupes(luck), got = luck.salt > 0; $('#slN').textContent = `${Math.min(n, Frames.SALT).toLocaleString('en')} / ${Frames.SALT.toLocaleString('en')}`; $('#slBar i').style.width = Math.min(100, n / Frames.SALT * 100) + '%'; $('#slTag').classList.toggle('no', !got); $('#slSay').textContent = got ? luck.salt === 1 ? 'กำลังใส่ฉายานี้อยู่ ทุกคนเห็นเหนือชื่อของคุณ' : 'มีฉายานี้แล้ว ตอนนี้ถอดอยู่' : `ได้ของซ้ำอีก ${(Frames.SALT - n).toLocaleString('en')} ชิ้น จะได้ฉายานี้`; $('#slGo').hidden = !got; $('#slGo').textContent = luck.salt === 1 ? 'ถอดฉายา' : 'ใส่ฉายา'; }
function wearSalt(v) { act('salt', { v }); drawSalt(); drawFolks(); if (People.push) People.push(); if (room) room.push(); if (mode) paint(); }
function saltCheck() { if (luck.salt || Frames.dupes(luck) < Frames.SALT) return; wearSalt(1); setTimeout(() => { beep(262, 330, 392, 523, 659, 784); sparkle(120); toast('ได้ฉายา เทพเจ้าเกลือ! ใส่หรือถอดได้ในเมนู'); shout.won('t', [1]); }, 3200); }
$('#mnSalt').addEventListener('click', () => { readLuck(); drawSalt(); $('#dSalt').showModal(); }); $('#slGo').addEventListener('click', () => { readLuck(); if (luck.salt) wearSalt(luck.salt === 1 ? 2 : 1); });
setInterval(() => { if (!document.hidden && !pulling) { readLuck(); saltCheck(); } }, 3000);
const side = $('#dSide');
function openSide() { $('#mnEv').hidden = $('#evBar').hidden; $('#mnLn').hidden = $('#bLine').hidden; $('#mnLn span').textContent = $('#bLine').classList.contains('on') ? 'เชื่อม LINE แล้ว' : 'เชื่อมกับ LINE'; $('#mnSrv').hidden = !!mode; $('#mnInv').hidden = !spa.room(); if (!side.open) side.showModal(); checkIn.draw(); readLuck(); drawLuck(); side.scrollTop = 0; }
for (const b of [$('#bMenu'), $('#tabMenu')]) b.addEventListener('click', openSide);
side.addEventListener('click', e => { if (e.target === side || e.target.closest('nav button')) side.close(); }, true);
for (const [id, to] of [['#mnEv', '#evBar'], ['#mnLn', '#bLine'], ['#mnSrv', '#srvNow']]) $(id).addEventListener('click', () => $(to).click()); $('#mnInv').addEventListener('click', () => $('#bLink').click()); $('#mnSet').addEventListener('click', () => $('#dMenu').showModal());
$('#wear').innerHTML = Object.keys(Art.wear).map(k => `<label><input type="radio" name="wr" value="${k}">${Art.sit(k, false, 'happy')}${Art.wear[k]}</label>`).join('');
$(`[name=wr][value=${outfit}]`).checked = true; $(`[name=th][value=${theme}]`).checked = true; $('#face').checked = face; $('#snd').checked = sound; body.dataset.th = theme;
$('#wear').addEventListener('change', e => { outfit = e.target.value; saveMe(); heroBear(); });
$('#theme').addEventListener('change', e => { theme = body.dataset.th = e.target.value; saveMe(); });
$('#face').addEventListener('change', e => { face = e.target.checked; saveMe(); if (mode) rebuild(); }); body.dataset.lt = glow ? 1 : 0; $('#glow').checked = glow; $('#glow').addEventListener('change', e => { glow = e.target.checked; body.dataset.lt = glow ? 1 : 0; saveMe(); }); $('#fxOn').checked = Fx.on; $('#fxOn').addEventListener('change', e => Fx.turn(e.target.checked)); $('#invOn').checked = invites; $('#invOn').addEventListener('change', e => { invites = e.target.checked; saveMe(); }); $('#snowOn').checked = snowOn; $('#snowOn').addEventListener('change', e => { snowOn = e.target.checked; if (!snowOn) snow.width = 0; saveMe(); }); $('#snd').addEventListener('change', e => { sound = e.target.checked; saveMe(); beep(660); });

/* ---------- start ---------- */
heroBear();
addEventListener('hashchange', () => { const m = LINK.exec(location.hash); if (m && m[3] !== here()?.info.id) { if (mode) $('#bBack').click(); if (mode) return; try { history.replaceState(null, '', m[0]); } catch { /* sandboxed */ } linked(); if (body.dataset.s !== 'profile') srv.is(wantSrv) ? toLobby() : srv.enter(wantSrv); else srv.aim(wantSrv); } });
const old = store('sessionStorage', 'bc-play');
const back = (async () => {
  if (!old || !old.S || (wanted && old.room?.info.id !== wanted)) return;
  try {
    if (!await srv.ready()) return; await pictures(); Net.start(conn); begin();
    if (PARTY[old.mode]) { if (!old.room) return; wanted = ''; game = PARTY[old.mode].g; const r = old.room; return await joinParty(r.info, r.info.local ? null : await Net.makeKey(r.info.id, r.pass), r.pass, { chat: old.chat }); }
    if (old.mode === 'net') { if (!old.room) return; wanted = ''; const r = old.room; await join(r.info, await Net.makeKey(r.info.id, r.pass), r.pass, { seat: r.seat, sat: r.sat, S: old.S, chat: old.chat, wins: old.wins }); }
    else { play(old.mode); online(); ({ level, wins, hist } = old); $('#title').textContent = mode === 'bot' ? 'เล่นกับหมีขาว' : '2 คน เครื่องเดียว'; old.chat.forEach(m => { chat.push(m); draw(m); }); reset(old.S); think(); }
  } catch (e) { console.error(e); toLobby(); }
})();
Purse.on(() => { readLuck(); drawLuck(); if (!pulling) { openHair.draw(); petHouse.badge(); } }); Purse.start(); line.start();
if (store('sessionStorage', 'bc-go')) { store('sessionStorage', 'bc-go', null); if (prof[0].n) $('#pform').requestSubmit(); } // just moved to the other server
// Everything is in place: the first page may be seen. Somebody who comes back into a room sees the room, not the first page for a moment.
Promise.race([back, new Promise(r => setTimeout(r, 4000))]).then(() => {
  body.classList.remove('wait');
  // The rest comes while the first page is being looked at: the way to the brokers, the pictures of the next page, the painted frames.
  Net.library().then(() => srv.front()).catch(() => 0); setTimeout(() => { for (const i of document.querySelectorAll('img[loading=lazy][src^="home/"]')) i.loading = 'eager'; Frames.art(); }, 1200);
});
}
