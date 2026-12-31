// The owner's page: the list of payments.
const $ = s => document.querySelector(s), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, num = n => n.toLocaleString('en');
let fixing = null;
function draw() {
  const L = Owner.list(), g = L.filter(r => r.real), day = t => new Date(t + 7 * 36e5).toISOString().slice(0, 10), now = day(Date.now()), sum = a => a.reduce((x, r) => x + r.real, 0);
  $('#sum').replaceChildren(...[['วันนี้', sum(g.filter(r => day(r.at) === now))], ['เดือนนี้', sum(g.filter(r => day(r.at).slice(0, 7) === now.slice(0, 7)))], ['ทั้งหมด', sum(g)]].map(([t, n]) => { const e = el('div', '', t); e.append(el('b', '', num(n) + ' บาท')); return e; }));
  $('#off').hidden = !Owner.bans().length; $('#off span').textContent = `เอาออกจาก Top spender ไว้ ${Owner.bans().length} คน`;
  $('#none').hidden = !!L.length; $('#dl').disabled = !L.length;
  $('#list').replaceChildren(...L.reverse().slice(0, 200).map(r => { const e = el('li'), b = el('button'), i = el('img'), t = el('div'), m = el('div', 'm', num(r.real) + ' บาท'); i.src = r.slip; i.alt = 'ดูสลิปของ ' + r.name; b.append(i); b.onclick = () => { $('#big img').src = r.slip; $('#big').showModal(); }; t.append(el('b', '', r.name), el('small', '', new Date(r.at).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Bangkok' })), el('small', '', 'อ้างอิง ' + r.ref)); if (Owner.proof(r)) t.append(el('small', /^ธนาคารยืนยันแล้ว/.test(Owner.proof(r)) ? 'yes' : 'un', Owner.proof(r))); if (Owner.note(r)) t.append(el('small', 'dup', Owner.note(r))); const f = el('button', 'fx', 'แก้ยอด'); f.setAttribute('aria-label', 'แก้ยอดของ ' + r.name); f.onclick = () => { fixing = r; $('#fxN').value = r.fix ?? r.baht; $('#fx').showModal(); }; m.append(el('small', '', num(r.n) + ' คูปอง'), ...(r.dup ? [] : [f])); e.append(b, t, m); return e; }));
}
const go = () => { $('#login').hidden = true; $('#mv').hidden = !Owner.waits(); if (Owner.waits()) return; $('#in').hidden = false; navigator.storage?.persist?.(); draw(); Owner.start(); people(); setInterval(people, 6e4); };
Owner.change(draw); Net.start(ok => $('#net').textContent = ok ? 'เชื่อมต่อแล้ว พร้อมรับสลิป' : 'กำลังเชื่อมต่อ…');
Owner.load().then(ok => ok || Owner.waits() && Owner.keyed() ? go() : $('#login').hidden = false).catch(() => $('#net').textContent = 'เบราว์เซอร์นี้เก็บข้อมูลไม่ได้ ลองออกจากโหมดส่วนตัว');
$('#fx').onclose = () => { const n = Number($('#fxN').value); if ($('#fx').returnValue === 'ok' && fixing && Pay.whole(n, 0, Pay.MOST)) Owner.fix(fixing.id, n); fixing = null; };
$('#off button').onclick = () => { Owner.ban(''); draw(); };
$('#login').onsubmit = async e => { e.preventDefault(); $('#err').textContent = ''; try { await Owner.setKey($('#key').value); $('#key').value = ''; go(); } catch { $('#err').textContent = 'กุญแจไม่ถูกต้อง'; } };
$('#mvGo').onclick = async () => { $('#mvGo').disabled = true; $('#mvT').textContent = 'กำลังดึงรายการ…'; try { const n = await Owner.bring(); if (n) go(); else { $('#mvT').textContent = 'ไม่พบรายการเดิมในเบราว์เซอร์นี้ ให้เปิดหน้านี้ในเบราว์เซอร์ที่เคยใช้ดูรายการรับเงิน'; $('#mvNo').hidden = false; } } catch (e) { $('#mvT').textContent = e.message === 'popup' ? 'เบราว์เซอร์กันหน้าต่างไว้ อนุญาตหน้าต่างใหม่แล้วกดอีกครั้ง' : 'ดึงรายการไม่สำเร็จ ลองอีกครั้ง'; } $('#mvGo').disabled = false; };
$('#mvNo').onclick = () => { Owner.over(); go(); };
$('#dl').onclick = async () => { $('#dl').disabled = true; const a = el('a'); a.href = URL.createObjectURL(await Owner.excel()); a.download = `รายการรับเงิน-${new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10)}.xlsx`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); $('#dl').disabled = false; };
// The activity: who picked which number, and after the draw the winners with their codes.
async function people() {
  let a; try { a = await Owner.entries(); } catch (e) { return console.warn(e.message); } if (!a.draws) return; const at = t => new Date(t).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Bangkok' }); $('#ev').hidden = false;
  $('#evN').textContent = `ลงเลขแล้ว ${a.r.length} คน · ${a.drawn ? 'จับรางวัลแล้ว' : 'จับรางวัล'} ${at(a.draws)}`;
  $('#evL').replaceChildren(...a.r.sort((x, y) => (x.prize || 99) - (y.prize || 99) || x.num - y.num).map(r => { const e = el('tr', r.prize ? 'w' : ''), n = el('td', '', r.name); if (r.same > 1) n.append(el('small', '', `เน็ตเดียวกัน ${r.same} เลข`)); e.append(el('td', '', String(r.num).padStart(2, '0')), n, el('td', '', at(r.at)), el('td', '', r.line ? 'เชื่อมแล้ว' : ''), el('td', '', r.prize ? `รางวัลที่ ${r.prize} รหัส ${r.code}` : '')); return e; }));
}
