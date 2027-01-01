// Coupons handed out by the owner to whoever is here within a short time, by the web server's clock: an announcement that stays until the button in it is pressed
// or the time is up. Once each: the number of the last one taken is kept in the purse (gv). How many and which number: frames.js (GIFT).
const Gift = ({ $, el, luck, take: get, beep, sparkle, toast }) => {
  const G = Object.assign(Frames.GIFT, { t: 'สำหรับผู้ออนไลน์ในเวลานี้ "เอาร่างกายฉันไปได้เลย"' }, window.BEAR_GIFT); let ahead = null, box = null, busy = false;
  const left = () => G.to - Date.now() - ahead, open = () => window.BEAR_GIFT !== 0 && luck().gv < G.id;
  async function clock() { try { const t = Date.parse((await fetch('version.txt?t=' + Date.now(), { method: 'HEAD', cache: 'no-store' })).headers.get('date')); if (t) ahead = t - Date.now(); return !!t; } catch { return false; } }
  const gone = () => { box?.remove(); box = null; };
  async function take() {
    if (busy) return; busy = true; const known = await clock(); busy = false; if (!known) return toast('ต้องต่ออินเทอร์เน็ตก่อนรับคูปอง'); if (left() <= 0) { gone(); return toast('หมดเวลารับแล้ว'); } if (!open()) return gone();
    if (!get()) return gone(); gone(); beep(523, 659, 784, 1047, 1319); sparkle(120); toast(`รับ ${G.n.toLocaleString('en')} คูปองแล้ว`);
  }
  function draw() {
    if (!box) {
      box = el('div'); box.id = 'gift'; box.setAttribute('role', 'status'); const p = el('p'), go = el('button', 'go', `รับ ${G.n.toLocaleString('en')} คูปอง`), min = el('button', 'mn', '–'); p.append(el('b', '', 'ประกาศ'), el('span', '', G.t)); go.type = min.type = 'button'; go.addEventListener('click', take);
      min.setAttribute('aria-label', 'ย่อประกาศ'); min.addEventListener('click', () => { const s = box.classList.toggle('sm'); min.textContent = s ? '+' : '–'; min.setAttribute('aria-label', s ? 'ขยายประกาศ' : 'ย่อประกาศ'); }); const c = el('small'); c.setAttribute('aria-live', 'off'); box.append(p, go, c, min); document.body.append(box); beep(660, 880, 990);
    }
    const s = Math.ceil(left() / 1000); box.querySelector('small').textContent = `เหลือ ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} นาที`;
  }
  const eye = setInterval(async () => {
    if (document.body.classList.contains('wait') || !['games', 'lobby', 'game', 'spa'].includes(document.body.dataset.s)) return gone(); if (!open()) return gone(); if (ahead === null) { if (busy) return; busy = true; await clock(); busy = false; if (ahead === null) return; }
    if (left() <= 0) { gone(); return clearInterval(eye); } draw();
  }, 1000);
};
