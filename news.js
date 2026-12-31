// What is new: shown once after an update to whoever has been here before, and any time from the menu. The words are in news.json (newest first); up.js shows them when it asks for a refresh.
const News = ({ $, el, store, known, free }) => {
  const d = $('#dNews'), mine = document.querySelector('script[data-v]').dataset.v, num = v => parseInt(String(v).split('-')[1], 10) || 0; let list = null;
  const get = async () => { if (!list) { const r = await fetch('news.json?v=' + mine); list = (await r.json()).filter(e => e && Array.isArray(e.t)); } return list; };
  const draw = (l, seen) => $('#nwList').replaceChildren(...l.map(e => { const s = el('section'), h = el('h3', '', e.u ? `อัปเดต ${e.u} · ${e.d}` : e.d), u = el('ul'); if (num(e.v) > seen) h.append(el('b', '', 'ใหม่')); u.append(...e.t.map(t => el('li', '', t))); s.append(h, u); return s; }));
  async function show() { try { draw(await get(), num(mine) - 1); } catch { $('#nwList').replaceChildren(el('p', '', 'โหลดไม่สำเร็จ ลองอีกครั้ง')); } if (!d.open) d.showModal(); d.scrollTop = 0; }
  $('#mnNews').addEventListener('click', show); let asked = false;
  async function offer() {
    if (asked || window.BEAR_NEWS === 0) return; asked = true; const was = store('localStorage', 'bc-news'), seen = was ? num(was) : known ? num(mine) - 1 : num(mine); if (seen >= num(mine)) { if (!was) store('localStorage', 'bc-news', mine); return; }
    let l; try { l = (await get()).filter(e => num(e.v) > seen); } catch { asked = false; return; } if (!l.length) return; for (let i = 0; i < 40; i++) { if (free()) { draw(l, seen); store('localStorage', 'bc-news', mine); d.showModal(); d.scrollTop = 0; return; } await new Promise(r => setTimeout(r, 1500)); }
  }
  return { offer, show };
};
