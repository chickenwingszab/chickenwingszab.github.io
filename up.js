// Browsers keep a copy for 10 minutes. If version.txt is newer than this page, fetch the page afresh, once. While the page stays open it keeps
// looking, and asks everybody to refresh as soon as an update is out.
(() => {
  // The letters come beside the page, not before it.
  const f = document.createElement('link'); f.rel = 'stylesheet'; f.href = 'https://fonts.googleapis.com/css2?family=Anuphan:wght@400;500;600&family=Charm:wght@700&family=Mali:wght@600;700&family=Noto+Serif+Thai:wght@500;600&family=Srisakdi:wght@700&display=swap'; document.head.append(f);
  // sw.js keeps what has been fetched, so the next visit only asks for what is new.
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || window.BEAR_SW)) addEventListener('load', () => setTimeout(() => navigator.serviceWorker.register('sw.js').catch(() => 0), 1500));
  const mine = document.currentScript.dataset.v, newest = async () => { const v = (await (await fetch('version.txt?t=' + Date.now(), { cache: 'no-store' })).text()).trim(); return /^[\w-]{3,30}$/.test(v) ? v : mine; };
  const again = async v => { sessionStorage.setItem('bc-up', v); await fetch(location.pathname, { cache: 'reload' }); location.reload(); };
  newest().then(v => v !== mine && sessionStorage.getItem('bc-up') !== v && again(v)).catch(() => 0); // offline: use what we have
  let quiet = 0, last = Date.now();
  const look = async () => {
    const d = document.getElementById('dNew'); if (!d || d.open || document.hidden || Date.now() < quiet) return; last = Date.now(); let v; try { v = await newest(); } catch { return; } if (v === mine || d.open) return;
    try { const l = await (await fetch('news.json?t=' + Date.now(), { cache: 'no-store' })).json(), n = s => parseInt(String(s).split('-')[1], 10) || 0, u = document.getElementById('newL'), g = l.filter(e => n(e.v) > n(mine)), t = g.flatMap(e => e.t).slice(0, 8); document.getElementById('h13').textContent = g[0]?.u ? `อัปเดต ${g[0].u} มาแล้ว รีเฟรชก่อนนะ` : 'มีรุ่นใหม่แล้ว รีเฟรชก่อนนะ'; u.replaceChildren(...t.map(s => { const i = document.createElement('li'); i.textContent = s; return i; })); u.hidden = !t.length; } catch { /* the question alone will do */ }
    if (d.open) return; document.getElementById('newGo').onclick = e => { e.target.disabled = true; again(v).catch(() => location.reload()); }; d.onclose = () => quiet = Date.now() + 3e5; d.showModal(); // later: asked again in five minutes
  };
  setInterval(look, 45e3); document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - last > 1e4) look(); });
  // Until the last script has run (game.js takes "wait" off the body) only a loading picture is seen, never a half-made first page.
  let got = 0, moved = Date.now(); const $ = s => document.querySelector('#load ' + s), waits = () => !document.body || document.body.classList.contains('wait'), stuck = () => { if (!waits() || !$('button')) return; $('p').textContent = 'โหลดไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองใหม่'; $('.bar').hidden = true; $('button').hidden = false; $('button').onclick = () => location.reload(); };
  document.addEventListener('load', e => { if (e.target.localName !== 'script' || !waits() || !$('i')) return; got++; moved = Date.now(); $('i').style.width = Math.min(100, got / Math.max(got, 35) * 100) + '%'; }, true);
  document.addEventListener('error', e => { if (e.target.localName === 'script' && e.target.src.startsWith(location.origin)) stuck(); }, true);
  addEventListener('load', () => setTimeout(stuck, 8000)); const eye = setInterval(() => { if (!waits()) clearInterval(eye); else if (Date.now() - moved > 3e4) stuck(); }, 2000);
})();
