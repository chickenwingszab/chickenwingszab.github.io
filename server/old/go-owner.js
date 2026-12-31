// The old address of the owner's page: hands the slips kept in this browser to the new page, and to nobody else, when that page has opened this one.
(async () => {
  const NEW = (window.BEAR_MOVE || {}).to || 'https://chickenwingszab.github.io/', to = new URL(NEW).origin, say = t => document.getElementById('t').textContent = t; document.querySelector('a').href = NEW + 'owner.html'; const op = window.opener;
  const send = m => op && op.postMessage({ bear: 'slips', ...m }, to);
  try {
    const ask = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }), q = indexedDB.open('bear-owner', 1); q.onupgradeneeded = () => { q.result.createObjectStore('key'); q.result.createObjectStore('slip', { keyPath: 'id' }); };
    const rows = await ask((await ask(q)).transaction('slip').objectStore('slip').getAll()); say(rows.length ? `เบราว์เซอร์นี้มี ${rows.length} รายการ` : 'เบราว์เซอร์นี้ไม่มีรายการรับเงิน (0 รายการ) ให้เปิดหน้านี้ในเบราว์เซอร์หรือเครื่องที่เคยใช้ดู');
    const b = document.getElementById('f'); b.hidden = !rows.length; b.onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ bear: 'slips', rows })], { type: 'application/json' })); a.download = 'รายการรับเงินเดิม.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); };
    for (let i = 0; i < rows.length; i += 20) send({ rows: rows.slice(i, i + 20) }); send({ end: rows.length });
  } catch (e) { console.error(e); send({ bad: 1 }); say('เปิดรายการในเครื่องนี้ไม่ได้'); }
})();
