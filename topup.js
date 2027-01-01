// The top-up window: amount, the owner's QR, the slip. The server asks the bank about the slip (its own QR says which transfer it is); then the coupons follow at once. The slip then
// waits on this device until the owner's page has taken it into the Excel list.
const QR = 'pay-qr.png'; // the picture of the owner's PromptPay QR; while it is empty nothing can be sent
const TopUp = app => {
  const { $, el, store } = app, d = $('#dTop'), amt = $('#tpAmt'), go = $('#tpGo'), KEY = 'bc-pay'; let slip = '', ref = '', code = '', seen = null, off = null, busy = false;
  const list = k => { try { const a = store('localStorage', k); return Array.isArray(a) ? a : []; } catch { return []; } }, all = () => list(KEY).filter(r => r && Pay.isId(r.id) && Pay.whole(r.baht, 0, Pay.MOST));
  const waiting = () => all().filter(r => r.slip), keep = a => { while (a.length > 40 && a.some(r => !r.slip)) { const r = a.splice(a.findIndex(r => !r.slip), 1)[0], o = store('localStorage', 'bc-paid') || { b: 0, q: 0 }; store('localStorage', 'bc-paid', { b: o.b + r.baht, q: o.q + 1 }); } store('localStorage', KEY, a); };
  const wallet = () => { let w = store('localStorage', 'bc-wal'); if (!/^[0-9a-f]{12}$/.test(w || '')) store('localStorage', 'bc-wal', w = uid()); return w; };
  const baht = () => { const n = Number(amt.value); return Pay.whole(n, 1, Pay.MOST) ? n : 0; }, say = (t, good) => { const e = $('#tpNote'); e.textContent = t; e.className = good ? 'good' : ''; };
  function draw() {
    const n = baht(); $('#tpGet').textContent = n ? `ได้ ${(n * Pay.RATE).toLocaleString('en')} คูปอง` : `ใส่จำนวนเต็ม 1 ถึง ${Pay.MOST.toLocaleString('en')} บาท`; $('#tpQr').hidden = !QR; $('#tpOff').hidden = !!QR; $('#tpPick').hidden = !QR; go.textContent = n && slip && fits(n) ? `ส่งสลิป รับ ${(n * Pay.RATE).toLocaleString('en')} คูปอง` : 'ส่งสลิป รับคูปอง'; go.disabled = busy || !QR || !n || !slip || !fits(n); amt.readOnly = !!(slip && seen && seen.best);
    $('#tpPic').hidden = !slip; if (slip) $('#tpPic').src = slip; $('#tpPick span').textContent = busy ? 'กำลังอ่านสลิป…' : slip ? 'เปลี่ยนรูปสลิป' : 'แนบสลิปโอนเงิน';
    const a = all().reverse().slice(0, 6); $('#tpMine').hidden = !a.length; $('#tpList').replaceChildren(...a.map(r => { const e = el('li', 'ok'), t = el('span'); t.append(el('b', '', `${r.baht} บาท`), el('small', '', new Date(r.at).toLocaleString('th-TH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))); e.append(t, el('span', 'cp', `ได้ ${(r.baht * Pay.RATE).toLocaleString('en')} คูปอง`)); return e; }));
  }
  const reader = () => window.jsQR ? Promise.resolve() : new Promise((ok, no) => { const s = el('script'); s.src = 'jsqr.js?v=00ecb4b5cc'; s.onload = ok; s.onerror = no; document.head.append(s); });
  // Looks for the slip's QR in the whole picture, then in overlapping parts of it at full size.
  function find(im) {
    const c = el('canvas'), x = c.getContext('2d', { willReadFrequently: true }), W = im.width, H = im.height, look = (sx, sy, sw, sh, side) => { const k = Math.min(3, side / Math.max(sw, sh)); c.width = Math.max(1, sw * k); c.height = Math.max(1, sh * k); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, sx, sy, sw, sh, 0, 0, c.width, c.height); const r = jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height); const f = r ? Pay.slipRef(r.data) : ''; if (f) code = r.data; return f; };
    for (const side of [1000, 1600, 700]) { const r = look(0, 0, W, H, side); if (r) return r; } const w = W * .6, h = Math.min(H, w * 1.1); for (let y = H - h; ; y -= h / 2) { y = Math.max(0, y); for (const sx of [W - w, 0, W * .2]) { const r = look(sx, y, w, h, 800); if (r) return r; } if (!y) return ''; }
  }
  function shrink(im) { const c = el('canvas'), x = c.getContext('2d'); for (const [side, q] of [[1100, .6], [950, .5], [800, .45], [640, .4]]) { const k = Math.min(1, side / Math.max(im.width, im.height)); c.width = Math.max(1, im.width * k); c.height = Math.max(1, im.height * k); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); const u = c.toDataURL('image/jpeg', q); if (u.length < 64000) return u; } throw Error('big'); }
  // The amount printed on the slip, read on this device (Tesseract, in ocr/). best is the one that is meant: the only one, or the one in clearly larger letters.
  let eyes = null; const load = src => new Promise((ok, no) => { const s = el('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
  const wake = () => eyes ||= (async () => { if (!window.Tesseract) await load('ocr/tesseract.min.js'); const at = new URL('ocr/', location.href).href, w = await Tesseract.createWorker('eng', 1, { workerPath: at + 'worker.min.js', corePath: at, langPath: at, workerBlobURL: false }); await w.setParameters({ tessedit_pageseg_mode: '11' }); return w; })().catch(e => { eyes = null; throw e; });
  async function amounts(im) {
    const w = await wake(), got = new Map(); for (const wide of [1100, 1700]) {
      const k = wide / im.width, c = el('canvas'), x = c.getContext('2d'); c.width = wide; c.height = Math.min(4200, Math.round(im.height * k)); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.filter = 'grayscale(1) contrast(1.35)'; x.drawImage(im, 0, 0, c.width, im.height * k);
      const { data } = await w.recognize(c); for (const q of data.words || []) { const m = /(?:^|[^\d.,:])(\d{1,3}(?:,\d{3})+|\d{1,6})\.(\d{2})(?![\d.:])/.exec(' ' + q.text); if (!m) continue; const v = +(m[1].replace(/,/g, '') + '.' + m[2]); if (v > 0) got.set(v, Math.max(got.get(v) || 0, (q.bbox.y1 - q.bbox.y0) / k)); } if (got.size) break;
    }
    const a = [...got].sort((p, q) => q[1] - p[1]); return a.length ? { all: a.map(p => Math.floor(p[0])), best: a.length === 1 || a[0][1] > a[1][1] * 1.18 ? Math.floor(a[0][0]) : 0 } : null;
  }
  const fits = n => !seen || (seen.best ? n === seen.best : seen.all.includes(n));
  // While a slip waits: ask whether the owner's page has it, and send it if not.
  const ask = () => { const a = [...waiting(), ...all().filter(r => !r.slip).reverse()]; if (a.length) Net.pub(Pay.IN, { t: 'ask', ids: a.slice(0, 20).map(r => r.id) }); };
  // For the Top spender board: how I look and what I am called now, for the owner alone to read.
  let told = ''; async function me(again) {
    const l = all(); if (!l.length) return; const old = store('localStorage', 'bc-paid') || { b: 0, q: 0 }; app.board().mine(l.reduce((s, r) => s + r.baht, old.b), l.length + old.q, app.name(), app.look()); const o = { wal: wallet(), p: await app.board().me(), name: app.name(), c: app.look() }, s = JSON.stringify(o); if (s === told && !again) return; told = s; Net.pub(Pay.IN, { t: 'me', ...await Pay.lock(o) }); }
  const note = async r => Pay.lock({ id: r.id, baht: r.baht, u: r.u ? 1 : 0, at: r.at, ref: r.ref, name: r.name, wal: wallet(), p: await app.board().me(), c: app.look(), slip: r.slip || '' });
  // Every payment goes to the server once, locked for the owner (k: done), so that the owner's list needs neither LINE nor this browser again.
  let putting = false, wait = 0; async function put() {
    if (putting || Date.now() < wait) return; putting = true; try { for (const r of all().filter(r => !r.k).slice(0, 40)) { const { e, v, d } = await note(r), a = await Pay.ask({ do: 'keep', id: r.id, box: JSON.stringify({ e, v, d }) }); if (!a.ok && a.error !== 'full') throw Error(a.error || 'keep'); const l = all(), q = l.find(q => q.id === r.id); if (q) { q.k = 1; if (a.ok) delete q.slip; keep(l); } } } catch { wait = Date.now() + 3e5; } finally { putting = false; }
  }
  function listen() { if (all().length && !off) off = Net.on(Pay.OUT, hear, null, ask); ask(); }
  setInterval(() => { if (off) { ask(); me(); put(); } }, 20000);
  const sent = new Map();
  async function hear(m) {
    if (m.t === 'hi') return void setTimeout(() => { ask(); me(true); }, Math.random() * 1500); if (!Pay.isId(m.id)) return;
    if (m.t === 'fx') { // the owner put the amount right: the coupons follow, once
      if (!Pay.whole(m.n, 0, Pay.MOST * Pay.RATE) || !all().some(r => r.id === m.id) || !await Pay.verify(m.id, 'fx', m.n, m.s)) return; const a = all(), q = a.find(r => r.id === m.id); if (!q) return; const had = q.n ?? q.baht * Pay.RATE; if (had === m.n) return;
      q.n = m.n; q.baht = m.n / Pay.RATE; keep(a); app.give('fix', { id: m.id, n: m.n, s: m.s, had }); me(); app.toast(`เจ้าของเว็บแก้ยอดโดเนท ปรับเป็น ${m.n.toLocaleString('en')} คูปอง`); return draw();
    }
    const r = all().find(r => r.id === m.id); if (!r) return;
    if (m.t === 'new') { if (Date.now() - (sent.get(m.id) || 0) < 15000) return; sent.set(m.id, Date.now()); return Net.pub(Pay.IN, { t: 'req', id: m.id, ...await note(r) }); }
    if (m.t === 'st' && await Pay.verify(m.id, 'got', 0, m.s)) { const a = all(), q = a.find(r => r.id === m.id); if (q && (q.k || Date.now() < wait)) { delete q.slip; keep(a); } }
  }
  amt.addEventListener('input', draw); $('#tpFile').addEventListener('change', async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f || busy) return; if (slip && seen && seen.best) amt.value = ''; slip = ref = ''; seen = null; say(''); busy = true; draw(); await new Promise(r => setTimeout(r, 60)); let im; try { im = await createImageBitmap(f); } catch { busy = false; draw(); return say('เปิดรูปนี้ไม่ได้ ลองใช้ไฟล์ JPG หรือ PNG'); }
    try { await reader(); const r = find(im); if (!r) say('อ่าน QR บนสลิปไม่ได้ ใช้รูปสลิปเต็มใบจากแอปธนาคารนะ'); else if (list('bc-ref').includes(r)) say('สลิปนี้ใช้รับคูปองไปแล้ว'); else {
      seen = await amounts(im).catch(() => null); slip = shrink(im); ref = r;
      if (seen && seen.best > Pay.MOST) { slip = ref = ''; say(`โดเนทได้ไม่เกินครั้งละ ${Pay.MOST.toLocaleString('en')} บาท`); } else if (seen && seen.best) { amt.value = seen.best; say(`อ่านยอดจากสลิปได้ ${seen.best.toLocaleString('en')} บาท กดปุ่มเหลืองเพื่อรับ ${(seen.best * Pay.RATE).toLocaleString('en')} คูปอง`, true); } else if (seen && seen.all.every(v => !v)) { slip = ref = ''; say('ยอดในสลิปน้อยกว่า 1 บาท'); } else say(seen ? 'ใส่จำนวนเงินให้ตรงกับในสลิป' : 'อ่านยอดบนสลิปไม่ชัด ใส่จำนวนเงินให้ตรงกับที่โอนจริง');
    } } catch { say('อ่านสลิปไม่สำเร็จ ลองอีกครั้ง'); } busy = false; draw();
  });
  // What the bank says when it does not say yes.
  const WHY = { used: 'สลิปนี้ใช้รับคูปองไปแล้ว', fake: 'ธนาคารไม่พบรายการโอนนี้ ตรวจว่าเป็นสลิปจริงและรูปเต็มใบ', other: 'สลิปนี้ไม่ได้โอนเข้าบัญชีของเว็บ', old: 'สลิปนี้เก่าเกินไป ใช้ได้ภายใน 3 วันหลังโอน', small: 'ยอดในสลิปน้อยกว่า 1 บาท', big: `โดเนทได้ไม่เกินครั้งละ ${Pay.MOST.toLocaleString('en')} บาท`, wait: 'ธนาคารกรุงเทพยังไม่ส่งข้อมูลมา รอสัก 5 นาทีแล้วกดส่งอีกครั้ง', slow: 'ส่งสลิปถี่เกินไป รอ 10 นาทีแล้วลองใหม่' };
  $('#tpForm').addEventListener('submit', async e => {
    e.preventDefault(); let n = baht(); if (!QR || !n || !slip || busy || !fits(n)) return; const refs = list('bc-ref'); if (refs.includes(ref)) return say('สลิปนี้ใช้รับคูปองไปแล้ว'); if (waiting().length > 29) return say('มีสลิปรอส่งถึงเจ้าของเว็บมากเกินไป ลองใหม่ภายหลัง');
    // The number of this try is kept until it is through, so that a lost answer costs nobody anything: the same try may ask again.
    const tries = store('localStorage', 'bc-try') || {}, id = Pay.isId(tries[ref]) ? tries[ref] : uid() + uid(); store('localStorage', 'bc-try', { ...Object.fromEntries(Object.entries(tries).slice(-20)), [ref]: id }); busy = true; draw(); go.textContent = 'กำลังตรวจกับธนาคาร…'; say('');
    let r; try { r = await Pay.ask({ do: 'check', q: code, b: n, id }); } catch { r = null; } if (!r || !r.ok || !Pay.whole(r.baht, 1, Pay.MOST)) { busy = false; draw(); return say(WHY[r?.error] || 'ตรวจสลิปไม่ได้ในตอนนี้ สลิปยังใช้ได้อยู่ ลองกดส่งอีกครั้ง'); }
    const typed = n; n = r.baht; const real = typeof r.ref === 'string' && r.ref.length < 61 ? r.ref : ref; const rec = { id, baht: n, n: n * Pay.RATE, ...(seen || r.bank ? {} : { u: 1 }), at: Date.now(), ref: real, name: app.name(), slip };
    // The name and the slip go to the owner's list first, then the coupons follow. Without an answer they stay here and go later (put).
    go.textContent = 'กำลังเก็บสลิป…'; for (let i = 0; i < 3 && !rec.k; i++) { try { const { e, v, d } = await note(rec); if ((await Pay.ask({ do: 'keep', id, box: JSON.stringify({ e, v, d }) })).ok) { rec.k = 1; delete rec.slip; } } catch { /* again */ } if (!rec.k) await new Promise(k => setTimeout(k, 1200)); }
    busy = false; const a = all(); if (!a.some(q => q.id === id)) a.push(rec); keep(a); store('localStorage', 'bc-ref', [...new Set([...refs, ref, real])].slice(-1000)); if (!all().some(r => r.id === id) || !list('bc-ref').includes(ref)) return say('เครื่องนี้เก็บข้อมูลไม่ได้ ลองออกจากโหมดส่วนตัวก่อน');
    slip = ref = ''; seen = null; amt.value = ''; app.give('slip', { id, ref: real, n: n * Pay.RATE }); app.beep(660, 880, 1100, 1320); app.sparkle(120); say(`ได้ ${(n * Pay.RATE).toLocaleString('en')} คูปองแล้ว${typed !== n ? ` ตามยอดโอนจริง ${n.toLocaleString('en')} บาท` : ''} ขอบคุณนะ`, true); listen(); me(); wait = 0; put(); draw();
  });
  if (QR) $('#tpQr img').loading = 'lazy', $('#tpQr img').src = QR;
  document.addEventListener('click', e => { if (e.target.closest('.topup')) { say(''); draw(); d.showModal(); d.scrollTop = 0; } });
  setTimeout(put, 4000);
  return { start() { listen(); me(); if (store('localStorage', 'bc-own')) { const s = el('script'); s.src = 'owner.js?v=ffa62bfc57'; document.head.append(s); } } }; // the owner's own device also takes in slips while playing
};
