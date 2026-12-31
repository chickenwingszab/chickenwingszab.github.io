// The old address of the owner's page: hands the slips kept in this browser to the new page, and to nobody else, when that page has opened this one.
(async () => {
  const NEW = (window.BEAR_MOVE || {}).to || 'https://chickenwingszab.github.io/', to = new URL(NEW).origin, say = t => document.getElementById('t').textContent = t; document.querySelector('a').href = NEW + 'owner.html'; if (!window.opener) return;
  const send = m => window.opener.postMessage({ bear: 'slips', ...m }, to);
  try {
    const ask = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }), q = indexedDB.open('bear-owner', 1); q.onupgradeneeded = () => { q.result.createObjectStore('key'); q.result.createObjectStore('slip', { keyPath: 'id' }); };
    const rows = await ask((await ask(q)).transaction('slip').objectStore('slip').getAll()); for (let i = 0; i < rows.length; i += 20) send({ rows: rows.slice(i, i + 20) }); send({ end: rows.length }); say(`ส่ง ${rows.length} รายการไปหน้าใหม่แล้ว ปิดหน้านี้ได้`);
  } catch (e) { console.error(e); send({ bad: 1 }); say('เปิดรายการในเครื่องนี้ไม่ได้'); }
})();
