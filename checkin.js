// The daily check-in: coupons once a day, seven days a round, the last day more. A day left out is not lost, the round goes on where it stopped.
// The day is Thailand's by the web server's clock, so that turning this device's clock on brings nothing. Days and rewards are in frames.js (CHECK).
const CheckIn = ({ $, el, beep, sparkle, luck, take, free, ticket }) => {
  const d = $('#dChk'), grid = $('#ckDays'), go = $('#ckGo'), say = $('#ckSay'), row = $('#mnChk i'), C = Frames.CHECK; let ahead = null, asked = 0, busy = false;
  const pic = () => { const e = el('i', 'tkI'); e.innerHTML = ticket(); return e; };
  const day = () => ahead === null ? '' : new Date(Date.now() + ahead + 7 * 36e5).toISOString().slice(0, 10), can = () => !!day() && Frames.checkable(luck(), day());
  async function clock() { if (ahead !== null && Date.now() - asked < 6e5) return; try { const t = Date.parse((await fetch('version.txt?t=' + Date.now(), { method: 'HEAD', cache: 'no-store' })).headers.get('date')); if (t) { ahead = t - Date.now(); asked = Date.now(); Purse.clock(ahead); } } catch { /* asked again later */ } }
  function draw() {
    const s = luck(), open = can(), done = s.cn && !open && s.cn % C.length === 0 && day() ? C.length : s.cn % C.length, n = v => v.toLocaleString('en'); row.hidden = !open;
    grid.replaceChildren(...C.map((c, i) => { const e = el('li', i < done ? 'ok' : i === done && open ? 'hit' : ''); if (i === C.length - 1) e.classList.add('big'); e.append(el('small', '', `วันที่ ${i + 1}`), pic(), el('b', '', `+${n(c)}`)); e.setAttribute('aria-label', `วันที่ ${i + 1} ${n(c)} คูปอง${i < done ? ' รับแล้ว' : ''}`); return e; }));
    go.disabled = !open || busy; go.textContent = open ? `เช็คอินรับ ${n(C[done])} คูปอง` : day() ? 'วันนี้เช็คอินแล้ว' : 'กำลังดูวันที่…'; $('#ckHave').textContent = n(s.tk);
  }
  async function show() { say.textContent = ''; draw(); if (!d.open) d.showModal(); await clock(); if (ahead === null) say.textContent = 'ต้องต่ออินเทอร์เน็ตก่อนเช็คอิน'; draw(); }
  go.addEventListener('click', async () => {
    if (busy) return; busy = true; await clock(); busy = false; const got = can() ? take() : 0; if (!got) return draw(); say.textContent = `ได้รับ ${got.toLocaleString('en')} คูปองแล้ว พรุ่งนี้มารับต่อนะ`; beep(660, 880, 1175); sparkle(got > C[0] ? 160 : 70); draw();
  });
  $('#mnChk').addEventListener('click', show);
  // Opens by itself when the games are shown, once per visit, as long as today's has not been taken.
  let shown = ''; async function offer() { await clock(); draw(); if (!can() || shown === day() || window.BEAR_CHECK === 0) return; for (let i = 0; i < 40; i++) { if (free()) { shown = day(); return show(); } await new Promise(r => setTimeout(r, 1500)); } }
  setInterval(() => { if (!document.hidden) clock().then(draw); }, 6e4);
  return { offer, draw };
};
