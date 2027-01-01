// The race course on screen. Rules in race.js, dealing in table.js.
const RaceGame = app => {
const { $, el, img, src, cid, beep, toast, store } = app, KEY = 'bc-race', num = n => n.toLocaleString('en'), ids = x => typeof x === 'string' && /^[0-9a-f]{12}$/.test(x) ? x : '', int = (x, lo, hi, d) => Number.isInteger(x) && x >= lo && x <= hi ? x : d;
const CLOTH = ['#ff5a6e', '#3f8cff', '#ffc928', '#35b765', '#a565f0', '#ff8a3c', '#28bcc7', '#f062b2'], calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let memo = new Map(), mine = 0, pick = -1, sum = Race.LEAST, sent = false, running = false, plan = null, planKey = '', beeped = 0, runId = '', runAt = 0;
const T = Table(app, {
  id: 'race', dealer: 'คนดูแลสนาม', min: 1, max: 60, cfg: {}, cleanCfg: () => ({}), create: (id, pl) => Race.create(id, pl.filter(p => !p.bot), { host: cid, free: T.local() ? 1 : 0 }), act: (g, c, a) => a.k === 'go' && c === g.rule.host && waits(g) ? (draw(g), false) : Race.act(g, c, a), timeout: g => waits(g) ? (draw(g), 'wait') : Race.next(g), due: g => g.ph === 'bet' && g.drawn !== undefined, quit(g, c) { for (const p of g.pl) if (p.c === c) p.out = 1; }, secs: g => Race.SECS[g.ph], pub: Race.pub, priv: () => null, bot: () => null,
  cleanPub(d) {
    if (!own(Race.SECS, d.ph) || !Number.isInteger(d.n) || !Array.isArray(d.lanes) || d.lanes.length > Race.MAX || !Array.isArray(d.pl) || !Array.isArray(d.bets)) return null;
    const lanes = d.lanes.map(l => ({ c: ids(l?.c), n: Race.text(l?.n, 20), p: Race.pet(l?.p) })); if (lanes.some(l => !l.p)) return null; const win = int(d.win, 0, lanes.length - 1, -1); if (win < 0 && (d.ph === 'run' || d.ph === 'end' && !d.few)) return null;
    return { id: d.id, v: int(d.v, 0, 1e7, 0), n: d.n, ph: d.ph, host: ids(d.host), free: d.free ? 1 : 0, few: d.few ? 1 : 0, lanes, win, seed: int(d.seed, 0, 1e7, 1), bets: d.bets.slice(0, 200).filter(b => b && ids(b.c) && lanes[b.l] && Race.stake(b.g)).map(b => ({ c: b.c, l: b.l, g: b.g })), pl: d.pl.slice(0, 200).filter(p => p && ids(p.c)).map(p => ({ c: p.c, n: Race.text(p.n, 20) || 'เพื่อน' })) };
  },
  turn: () => '', cleanPriv: () => null, stale: () => false, heard, render, clock(s) { const e = $('#rClock'); if (!e) return; const t = s === null || T.G()?.ph === 'run' ? '' : String(s); if (e.textContent !== t) e.textContent = t; e.classList.toggle('hot', !!t && s <= 5); }
});
// The server draws the winner (Purse.race); from the moment it is asked nobody can bet any more. Without an answer the race is called off.
function waits(g) { return g.ph === 'bet' && !g.rule.free && g.drawn === undefined; }
let asking = ''; async function draw(g) {
  g.off = 1; if (asking === g.id) return; asking = g.id; for (let i = 0; i < 6; i++) { try { g.drawn = await app.draw(g.id, g.lanes.map(l => l.c), g.bets.map(b => b.c)); return; } catch { await new Promise(r => setTimeout(r, 1500)); } } g.ph = 'end'; g.few = 1; g.n++; g.v++; g.drawn = -1; asking = '';
}
function own(o, k) { return typeof k === 'string' && Object.hasOwn(o, k); }

/* ---------- the money: taken by the server when the button is pressed; it also knows who won, and gives it back if the race never saw it ---------- */
// {id, k: 'r' runs | 'b' bets, n gems, l lane, at}
const slip = () => { const t = store('localStorage', KEY); return t && typeof t === 'object' && ids(t.id) && ['r', 'b'].includes(t.k) && Number.isInteger(t.n) && t.n >= Race.LEAST && t.n <= Race.MOST ? t : null; }, keep = t => store('localStorage', KEY, t);
let paying = '', nextTry = 0; async function settle(t, d) { // d: the race as it is seen here
  if (paying === t.id || Date.now() < nextTry) return; paying = t.id; let p; try { p = await app.leave({ id: t.id, g: d && !d.few && d.win >= 0 ? { win: d.win, lanes: d.lanes.map(l => l.c), bets: d.bets.map(b => b.c) } : null }); } catch { nextTry = Date.now() + 15000; return; } finally { paying = ''; }
  if (slip()?.id === t.id) keep(null); memo.delete('#rDo'); render(); if (!p) return; if (p.back) return toast(`${d?.few ? 'ยกเลิกการแข่ง' : 'ส่งไม่ทัน'} คืนให้แล้ว ${num(p.back)} เพชร`);
  if (p.won) { app.sparkle(); toast(p.tk ? `สัตว์เลี้ยงของคุณชนะ! รับ ${num(p.tk)} คูปอง` : `ทายถูก! รับ ${num(p.gem)} เพชร`); beep(520, 660, 780, 1040, 1320); } else beep(400, 330); if (t.k === 'r') app.score(!!p.won);
}
function stale() { const t = slip(); if (t && Date.now() - t.at > 200000) settle(t, t.g); }
setTimeout(stale, 3000); Net.tick(stale);
const left = () => Math.max(0, Race.DAILY - app.raced());
async function buy(k, n, extra) {
  const g = T.G(); if (!g || T.busy() || sent) return; const go = () => T.act({ ...extra, nm: app.name() }); if (g.free) { sent = true; beep(620, 820); return go(); }
  const t = slip(); if (t) return toast(t.id === g.id ? 'ส่งไปแล้ว รอสักครู่' : 'รอบก่อนยังไม่จบ รอสักครู่แล้วลองใหม่'); if (k === 'r' && !left()) return toast(`วันนี้ลงแข่งครบ ${Race.DAILY} รอบแล้ว`); const poor = () => toast(`เพชรไม่พอ ต้องใช้ ${num(n)} เพชร ตอนนี้มี ${num(app.purse().gem)}`); if (app.purse().gem < n) return poor();
  const mineNow = { id: g.id, k, n, l: extra.l ?? -1, at: Date.now() }; keep(mineNow); sent = true; render(); let ok; try { ok = await app.enter({ id: g.id, k, n, l: extra.l ?? -1, c: cid, p: extra.p?.[0] }); } catch { keep({ ...mineNow, at: 0 }); sent = false; render(); return toast(Purse.NET); }
  if (!ok) { keep(null); sent = false; render(); return app.purse().gem < n ? poor() : toast('ส่งไม่ทัน รอบนี้ปิดรับแล้ว'); } const d = T.G(); if (!d || d.id !== g.id || d.ph !== g.ph) return settle(slip(), d?.id === g.id ? d : null); beep(620, 820); go();
}
const lane = g => g.lanes.findIndex(l => l.c === cid), bet = g => g.bets.find(b => b.c === cid), nameOf = l => l.p[2] || Pets.name(l.p[0]), whose = l => l.c ? l.c === cid ? `${l.n || 'คุณ'} (คุณ)` : l.n : 'ของสนาม';
function heard(d, was) {
  const t = slip(), hit = t && t.id === d.id, seen = hit && (t.k === 'r' ? lane(d) >= 0 : !!bet(d)); if (hit && d.win >= 0 && !t.g) keep({ ...t, g: { win: d.win, lanes: d.lanes.map(l => ({ c: l.c })), bets: d.bets.map(b => ({ c: b.c })) } });
  if (hit && (d.ph === 'end' || d.win >= 0 && !seen)) settle(t, d);
  if (!was) { mine = 0; pick = -1; sent = false; if (d.ph === 'join') { T.note('เปิดรับสมัครแข่งวิ่งแล้ว ส่งสัตว์เลี้ยงลงสนามได้เลย'); beep(520, 660, 780); } }
  if (was && was.ph !== d.ph) { sent = false; if (d.ph === 'bet') { T.note('ปิดรับสมัคร ทายได้แล้วว่าตัวไหนชนะ'); beep(660, 880); } if (d.ph === 'run') T.note('ปล่อยตัวแล้ว!'); }
  if (d.ph === 'end' && was && was.ph !== 'end') over(d);
}
function over(d) {
  if (d.few) return T.note(`${d.lanes.filter(l => l.c).length < Race.NEED ? 'คนลงแข่งไม่พอ' : 'ติดต่อเซิร์ฟเวอร์ไม่ได้'} ยกเลิกรอบนี้และคืนเพชรให้ทุกคน`); const w = d.lanes[d.win]; T.note(`${nameOf(w)} ของ${w.c ? ' ' + w.n : 'สนาม'} เข้าเส้นชัยเป็นที่ 1${w.c && !d.free ? ` รับ ${num(Race.PRIZE)} คูปอง` : ''}`); if (slip()?.id !== d.id) beep(520, 660, 780);
}

/* ---------- below the course ---------- */
const put = (sel, key, make) => { if (memo.get(sel) === key) return; memo.set(sel, key); $(sel).replaceChildren(...[].concat(make()).filter(Boolean)); }, gems = () => { const e = el('span', 'rGem'); e.innerHTML = app.gem; e.append(el('b', '', num(app.purse().gem))); return e; };
const head = (h, p) => { const x = el('div'), c = el('strong'); c.id = 'rClock'; x.append(el('h2', '', h), el('p', '', p)); const i = el('span', 'ic2'); i.append(Pets.pic(17)); return [i, x, c]; };
const petFace = p => { const e = el('span', 'rp'); e.append(Pets.pic(p[0], Pets.stage(p[1]))); return e; };
function render() {
  const g = T.G(), b = $('#race'); b.classList.toggle('wait', !g); if (!running) { running = true; requestAnimationFrame(frame); }
  if (!g) {
    put('#rTop', 'w' + T.leads(), () => head('สนามแข่งสัตว์เลี้ยง', T.leads() ? 'คุณเป็นหัวหน้าห้อง กดเปิดรอบแข่งได้เลย' : 'รอหัวหน้าห้องเปิดรอบแข่ง')); put('#rDo', 'w' + T.waitKey() + T.local(), () => { const f = el('div', 'rRule'); rules().forEach(r => f.append(el('p', '', r))); return [f, T.leads() ? go(T.local() ? 'เริ่มซ้อม' : 'เปิดรอบแข่ง', T.begin) : null]; }); return;
  }
  const me = lane(g), my = bet(g), t = slip(), busy = T.busy();
  put('#rTop', [g.id, g.ph, g.free, g.few, g.win].join(), () => head(...({ join: ['เปิดรับสมัคร', 'เลือกสัตว์เลี้ยงของคุณลงแข่ง'], bet: ['ทายผล', 'ตัวไหนจะเข้าเส้นชัยก่อน'], run: ['กำลังแข่ง', 'ลุ้นกันเลย!'], end: g.win < 0 ? ['ยกเลิกรอบนี้', 'คนลงแข่งไม่พอ'] : [`${nameOf(g.lanes[g.win])} ชนะ!`, whose(g.lanes[g.win])] }[g.ph].map((s, i) => i && g.free ? s + ' · ซ้อม ไม่ใช้เพชร' : s))));
  put('#rDo', JSON.stringify([g.id, g.v, g.ph, me, my, busy, pick, sum, mine, app.purse().gem, left(), T.leads(), !!t, app.pets().map(p => p.join())]), () => (g.ph === 'join' ? join : g.ph === 'bet' ? guess : g.ph === 'run' ? watch : end)(g, me, my, busy));
}
const rules = () => T.local() ? ['ซ้อมดูสนาม ไม่ใช้เพชรและไม่มีรางวัล'] : [`ส่งสัตว์เลี้ยงลงแข่ง ใช้ ${num(Race.FEE)} เพชร ที่ 1 รับ ${num(Race.PRIZE)} คูปอง ลงได้วันละ ${Race.DAILY} รอบ`, `คนที่ไม่ลงแข่ง ทายผลได้ ตั้งแต่ ${Race.LEAST} เพชร ทายถูกรับคืน ${Race.TIMES} เท่า`, `ต้องมีคนลงแข่งอย่างน้อย ${Race.NEED} คน ไม่ครบ ${Race.MIN} ตัว สัตว์ของสนามลงแทน ผลมาจากการสุ่ม`];
const go = (t, f) => { const b = T.btn(t, 'go big', f); return b; }, hostGo = (g, t) => g.host === cid ? T.btn(t, '', () => T.act({ k: 'go' })) : null;
function join(g, me, my, busy) {
  const out = [], list = el('div', 'rList'); g.lanes.forEach(l => { const e = el('span', 'rIn'); e.append(petFace(l.p), el('b', '', nameOf(l)), el('small', '', whose(l))); list.append(e); }); out.push(el('p', 'rHd', g.lanes.length ? `ลงแข่งแล้ว ${g.lanes.length} ตัว` : 'ยังไม่มีใครลงแข่ง')); if (g.lanes.length) out.push(list);
  if (me < 0) {
    const have = app.pets(); if (!have.length) out.push(el('p', 'fine', `ต้องมีสัตว์เลี้ยงที่ฟักแล้วและโตถึง Lv ${Pets.WALK} ก่อนถึงจะลงแข่งได้ รอบนี้รอทายผลได้เลย`));
    else if (!g.free && !left()) out.push(el('p', 'fine', `วันนี้ลงแข่งครบ ${Race.DAILY} รอบแล้ว พรุ่งนี้มาใหม่ รอบนี้รอทายผลได้เลย`));
    else if (g.lanes.length >= Race.MAX) out.push(el('p', 'fine', 'ลู่วิ่งเต็มแล้ว รอทายผลได้เลย'));
    else { if (!have.some(p => p[0] === mine)) mine = have[0][0]; const box = el('div', 'rMine'); have.forEach(p => { const b = T.btn('', 'rPet', () => { mine = p[0]; render(); }); b.append(petFace(p), el('b', '', p[2] || Pets.name(p[0])), el('small', '', `Lv ${p[1]}`)); b.setAttribute('aria-pressed', mine === p[0]); box.append(b); }); const b = go(g.free ? 'ลงแข่ง' : `ลงแข่ง ${num(Race.FEE)} เพชร`, () => buy('r', Race.FEE, { k: 'in', p: have.find(p => p[0] === mine) })); b.id = 'rJoin'; b.disabled = busy || sent; out.push(el('p', 'rHd', 'เลือกตัวที่จะลงแข่ง'), box, b, g.free ? null : el('p', 'fine', `วันนี้ลงแข่งได้อีก ${left()} รอบ`), g.free ? null : gems()); }
  } else out.push(el('p', 'fine', 'ลงแข่งแล้ว รอปิดรับสมัคร'));
  if (g.lanes.length >= (g.free ? 0 : Race.NEED)) out.push(hostGo(g, 'ปิดรับสมัครเลย')); return out;
}
function guess(g, me, my, busy) {
  const box = el('div', 'rBets' + (g.lanes.length > 5 ? ' many' : '')), can = me < 0 && !my; if (pick >= g.lanes.length) pick = -1;
  g.lanes.forEach((l, i) => { const n = g.bets.filter(b => b.l === i).length, b = T.btn('', 'rBet', () => { pick = i; render(); }); b.style.setProperty('--c', CLOTH[i]); b.append(el('i', '', String(i + 1)), petFace(l.p), el('b', '', nameOf(l)), el('small', '', whose(l)), el('small', 'n', n ? `ทาย ${n} คน` : ' ')); b.setAttribute('aria-pressed', can ? pick === i : my ? my.l === i : me === i); b.disabled = !can; box.append(b); }); const out = [box];
  if (me >= 0) out.push(el('p', 'fine', 'คุณลงแข่งอยู่ รอบนี้ทายผลไม่ได้')); else if (my) out.push(el('p', 'fine', `ทายเบอร์ ${my.l + 1} ไว้ ${num(my.g)} เพชร ถ้าถูกรับ ${num(my.g * Race.TIMES)}`));
  else {
    const row = el('div', 'rSum'), f = el('input'); f.type = 'number'; f.inputMode = 'numeric'; f.min = Race.LEAST; f.max = Race.MOST; f.step = 1; f.value = sum; f.id = 'rSum'; f.setAttribute('aria-label', 'จำนวนเพชรที่ใช้ทาย'); const b = go('', () => { if (pick < 0) return toast('เลือกตัวที่จะทายก่อน'); if (!Race.stake(sum)) return toast(`ใส่ตั้งแต่ ${Race.LEAST} เพชรขึ้นไป`); buy('b', sum, { k: 'bet', l: pick, g: sum }); }), say = () => { b.textContent = pick < 0 ? 'เลือกตัวก่อน' : Race.stake(sum) ? `ทายเบอร์ ${pick + 1} · ${num(sum)} เพชร` : `ตั้งแต่ ${Race.LEAST} เพชร`; b.disabled = busy || sent || pick < 0 || !Race.stake(sum); }; b.id = 'rGo';
    f.addEventListener('input', () => { sum = Math.floor(+f.value) || 0; memo.delete('#rDo'); say(); }); row.append(...[100, 500, 1000].map(n => { const q = T.btn(num(n), 'rQ', () => { sum = n; render(); }); q.setAttribute('aria-pressed', sum === n); return q; }), f); say(); out.push(row, b, g.free ? null : gems());
  }
  out.push(hostGo(g, 'ปล่อยตัวเลย')); return out;
}
const watch = (g, me, my) => el('p', 'big2', me >= 0 ? `เชียร์เบอร์ ${me + 1} ของคุณ!` : my ? `คุณทายเบอร์ ${my.l + 1} ไว้ ${num(my.g)} เพชร` : 'เชียร์ตัวโปรดได้เลย');
function end(g, me, my) {
  const won = me >= 0 && me === g.win, hit = my && my.l === g.win, out = [el('p', 'big2', g.few ? 'คืนเพชรให้ทุกคนแล้ว' : won ? g.free ? 'สัตว์เลี้ยงของคุณชนะ!' : `สัตว์เลี้ยงของคุณชนะ! รับ ${num(Race.PRIZE)} คูปอง` : hit ? g.free ? 'ทายถูก!' : `ทายถูก! รับ ${num(my.g * Race.TIMES)} เพชร` : me >= 0 ? 'รอบหน้าเอาใหม่นะ' : my ? 'ทายไม่ถูก รอบหน้าลองใหม่' : 'จบการแข่งแล้ว')];
  out.push(T.leads() ? go('แข่งรอบใหม่', T.begin) : el('p', 'fine', 'รอหัวหน้าห้องเปิดรอบใหม่')); return out;
}

/* ---------- the course ---------- */
const SHOW = [17, 1, 8, 13, 22].map(i => ({ c: '', n: '', p: [Pets.has(i) ? i : 1, 15, ''] })), TAU = Math.PI * 2, LEN = 3300, dust = [];
function frame(now) {
  const cv = $('#rView'); if (!app.active()) { running = false; return; } requestAnimationFrame(frame); const box = cv.parentElement, w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; const dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(w * dpr), H = Math.round(h * dpr); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const g = T.G(), x = cv.getContext('2d'), live = g && g.win >= 0 && !g.few, t = !g ? 0 : g.ph === 'run' ? since(g, now) - Race.WAIT : g.ph === 'end' && live ? 60 : -Race.WAIT; if (live && planKey !== g.id) { planKey = g.id; plan = Race.field(g.lanes.length, g.win, g.seed); dust.length = 0; } x.setTransform(dpr, 0, 0, dpr, 0, 0); scene(x, w, h, now / 1000, g ? g.lanes : SHOW, live ? plan : null, t, g); if (g?.ph === 'run') count(t);
}
// Taken once, so the runners do not jerk each time the message is repeated.
function since(g, now) { if (runId !== g.id) { runId = g.id; runAt = now - (Race.SECS.run * 1000 - T.left()); } return (now - runAt) / 1000; }
function count(t) { const k = t < 0 ? Math.ceil(-t) : 0; if (k !== beeped) { beeped = k; k ? k < 3 && beep(440) : beep(880, 1175); } }
function scene(x, w, h, now, lanes, P, t, g) {
  const n = Math.max(Race.MIN, lanes.length), top = h * .36, lh = (h * .97 - top) / n, z = Math.min(.62, Math.max(lh * 1.75, h * .16) / 215), pos = lanes.map((_, i) => P ? P.at(i, t) : 0), lead = Math.max(0, ...pos.map(p => Math.min(1.03, p))), x0 = 70 * z + 34, unit = Math.max(1.9, w / 420), px = p => x0 + p * LEN * unit * .5, cam = P ? Math.max(0, Math.min(px(1) - w * .62, px(lead) - w * .6)) : 0;
  let s = x.createLinearGradient(0, 0, 0, top); s.addColorStop(0, '#6cc5f5'); s.addColorStop(1, '#d9f4ff'); x.fillStyle = s; x.fillRect(0, 0, w, h); x.fillStyle = '#ffffffd0'; for (let i = 0; i < 5; i++) { const cx = ((i * 230 - cam * .08 + now * 5) % (w + 260) + w + 260) % (w + 260) - 130, cy = 16 + i % 3 * top * .16; for (const [a, b, r] of [[0, 0, 17], [18, 4, 13], [-18, 5, 12], [34, 8, 8]]) { x.beginPath(); x.ellipse(cx + a, cy + b, r, r * .62, 0, 0, TAU); x.fill(); } }
  x.fillStyle = '#9bd68a'; x.beginPath(); x.moveTo(0, top); for (let a = 0; a <= w + 20; a += 20) x.lineTo(a, top * .66 + Math.sin((a + cam * .2) * .011) * top * .1); x.lineTo(w + 20, top); x.fill();
  // the stand with everybody in it, bobbing when it gets close
  const sy = top * .5, sh = top * .4, fun = P && t > 0 ? Math.min(1, .3 + lead) : .15; for (let k = Math.floor(cam * .75 / 260) - 1; k * 260 - cam * .75 < w + 260; k++) { const a = k * 260 - cam * .75; x.fillStyle = '#f7f1ff'; x.fillRect(a, sy, 240, sh); x.fillStyle = k % 2 ? '#ff8fbd' : '#8f9cff'; x.beginPath(); x.moveTo(a - 8, sy); x.lineTo(a + 248, sy); x.lineTo(a + 236, sy - top * .1); x.lineTo(a + 4, sy - top * .1); x.fill();
    for (let r = 0; r < 3; r++) for (let c = 0; c < 15; c++) { const q = (k * 53 + r * 17 + c * 7) % 11, b = Math.abs(Math.sin(now * (5 + q * .4) + q * 2)) * 4 * fun * (calm ? 0 : 1); x.fillStyle = ['#ffd3a8', '#ffe0c4', '#c98d63'][q % 3]; x.beginPath(); x.arc(a + 13 + c * 15.3, sy + sh * (.22 + r * .28) - b, Math.min(5, sh * .09), 0, TAU); x.fill(); x.fillStyle = CLOTH[q % 8]; x.fillRect(a + 9 + c * 15.3, sy + sh * (.22 + r * .28) + 4 - b, 8, sh * .12); } }
  x.fillStyle = '#6fbf5e'; x.fillRect(0, top * .9, w, h); s = x.createLinearGradient(0, top, 0, h); s.addColorStop(0, '#e2a870'); s.addColorStop(1, '#cf8a50'); x.fillStyle = s; x.fillRect(0, top, w, lh * n); x.fillStyle = '#ffffff30'; for (let a = -((cam) % 90); a < w; a += 90) x.fillRect(a, top, 34, lh * n); x.fillStyle = '#fff'; for (let i = 0; i <= n; i++) x.fillRect(0, top + lh * i - 1, w, 2);
  for (let a = -((cam * .98) % 46); a < w; a += 46) { x.fillRect(a, top - 13, 4, 14); } x.fillRect(0, top - 12, w, 3);
  const line = (p, chk) => { const a = px(p) - cam + 30 * z; if (a < -60 || a > w + 60) return; const c = 7; if (!chk) { x.fillStyle = '#fff'; x.fillRect(a, top, 5, lh * n); return; } for (let r = 0; r * c < lh * n; r++) for (let k = 0; k < 4; k++) { x.fillStyle = (r + k) % 2 ? '#1d1833' : '#fff'; x.fillRect(a + k * c, top + r * c, c, Math.min(c, lh * n - r * c)); } x.fillStyle = '#d8345f'; x.fillRect(a + 4, top - top * .5, 5, top * .5); x.fillStyle = '#ff4f7b'; x.beginPath(); x.roundRect(a - 44, top - top * .56, 104, 24, 8); x.fill(); x.fillStyle = '#fff'; x.font = '700 14px Mali,Anuphan,sans-serif'; x.textAlign = 'center'; x.fillText('เส้นชัย', a + 8, top - top * .56 + 17); }; line(0); line(1, true);
  const rank = pos.map((p, i) => i).sort((a, b) => pos[b] - pos[a] || (P ? P.T[a] - P.T[b] : 0));
  lanes.forEach((l, i) => {
    const y = top + lh * (i + .86), a = px(pos[i]) - cam, go = P && t > 0 && pos[i] < 1 + Race.OVER && t < 59, st = Math.max(2, Pets.stage(l.p[1])), done = P && t >= P.T[i], won = done && i === g.win, sp = go ? 1 : 0; if (a > -120 && a < w + 120) {
      if (go && !calm && Math.random() < .35) dust.push([a + cam - 40 * z, y - 2, Math.random() * 7 + 4, now]); x.save(); x.translate(a, y); x.scale(z, z); x.fillStyle = CLOTH[i] + '66'; x.beginPath(); x.ellipse(0, 2, 82, 15, 0, 0, TAU); x.fill(); if (l.c === cid) { x.strokeStyle = '#fff'; x.lineWidth = 5; x.stroke(); }
      Pets.draw(x, l.p[0], st, { who: l, t: now + i, walk: sp, step: now * 15 + i * 1.7, mood: won ? 'happy' : '', blink: (now + i * .7) % 3.1 < .13 ? 1 : 0, plain: !won }); x.restore();
    } });
  for (let i = dust.length; i--;) { const [a, b, r, at] = dust[i], u = (now - at) / .6; if (u > 1 || u < 0) { dust.splice(i, 1); continue; } x.fillStyle = `rgba(255,236,206,${.7 * (1 - u)})`; x.beginPath(); x.arc(a - cam - u * 16, b - u * 8, r * (1 + u), 0, TAU); x.fill(); }
  lanes.forEach((l, i) => { const y = top + lh * (i + .5); x.fillStyle = CLOTH[i]; x.beginPath(); x.roundRect(4, y - 10, 20, 20, 6); x.fill(); x.fillStyle = '#fff'; x.font = '700 14px Mali,Anuphan,sans-serif'; x.textAlign = 'center'; x.fillText(i + 1, 14, y + 5); const at = px(pos[i]) - cam; if (l.c && at > -10 && at < w + 10) { const a = at - 78 * z; x.font = '700 12px Anuphan,Mali,sans-serif'; const s = l.c === cid ? 'คุณ' : l.n, tw = Math.min(90, x.measureText(s).width), r = a - tw - 12 > 28; const bx = r ? a - tw - 12 : a + 156 * z; x.fillStyle = l.c === cid ? '#ffde4d' : '#ffffffd8'; x.beginPath(); x.roundRect(bx, y - 9, tw + 12, 18, 9); x.fill(); x.fillStyle = '#3a2a55'; x.fillText(s, bx + 6 + tw / 2, y + 4, 90); } });
  if (P && t > -.2 && t < 59) { const bw = Math.min(w - 40, 420), bx = (w - bw) / 2, by = 13; x.fillStyle = '#ffffffcc'; x.beginPath(); x.roundRect(bx - 12, by - 9, bw + 24, 18, 9); x.fill(); for (const i of [...rank].reverse()) { x.fillStyle = CLOTH[i]; x.beginPath(); x.arc(bx + Math.min(1, pos[i]) * bw, by, 8, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.font = '700 10px Mali,sans-serif'; x.textAlign = 'center'; x.fillText(i + 1, bx + Math.min(1, pos[i]) * bw, by + 3.500); } }
  if (g?.ph === 'run' && t < .7) { const k = Math.ceil(-t), u = t < 0 ? 1 - ((-t) % 1 || 1) : t / .7, s = k > 0 ? String(Math.min(3, k)) : 'ไป!'; x.save(); x.translate(w / 2, h * .5); x.scale(1.4 - u * .4, 1.4 - u * .4); x.globalAlpha = 1 - u * .5; x.font = `800 ${Math.min(110, h * .3)}px Mali,sans-serif`; x.textAlign = 'center'; x.lineJoin = 'round'; x.lineWidth = 12; x.strokeStyle = '#fff'; x.strokeText(s, 0, 30); x.fillStyle = '#ff4f7b'; x.fillText(s, 0, 30); x.restore(); }
  if (P && t > P.T[g.win]) { const u = t > 59 ? now : t - P.T[g.win]; if (!calm) for (let i = 0; i < 46; i++) { const a = (i * 97.3) % w, b = ((i * 53 + u * (70 + i % 5 * 22)) % (h + 30)) - 15; x.save(); x.translate(a + Math.sin(u * 2 + i) * 12, b); x.rotate(u * 3 + i); x.fillStyle = CLOTH[i % 8]; x.fillRect(-4, -2.500, 8, 5); x.restore(); } const l = g.lanes[g.win], s = `เบอร์ ${g.win + 1} ${nameOf(l)} ชนะ!`; x.font = `800 ${Math.min(30, w * .06)}px Mali,sans-serif`; x.textAlign = 'center'; x.lineJoin = 'round'; x.lineWidth = 8; x.strokeStyle = '#fff'; x.strokeText(s, w / 2, top * .4, w - 20); x.fillStyle = CLOTH[g.win] === '#ffc928' ? '#d08a00' : CLOTH[g.win]; x.fillText(s, w / 2, top * .4, w - 20); }
}
const playing = () => { const g = T.G(), t = slip(); return !!g && g.ph !== 'end' && !!t && t.id === g.id; };
return { ...T, playing, open(r, bots) { memo.clear(); pick = -1; mine = 0; sent = false; T.open(r, bots); }, tag(c) { const g = T.G(), i = g ? g.lanes.findIndex(l => l.c === c) : -1; return i >= 0 ? `ลงแข่ง ${nameOf(g.lanes[i])}` : g?.bets.some(b => b.c === c) ? 'ทายผลแล้ว' : 'ผู้ชม'; }, test: { scene } };
};
