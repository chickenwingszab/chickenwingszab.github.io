// The old address of the game. Opens the new one and takes along everything this browser has kept for the player (localStorage of this address).
// The data travels in the part of the link behind the #, which is never sent to any server; move.js on the new site takes it in. What does not fit in one
// link goes in parts: the new page sends the browser back here with #mv=<next part>.
(async () => {
  const M = window.BEAR_MOVE || {}, NEW = M.to || 'https://chickenwingszab.github.io/', PART = M.part || 4e5, back = /^#mv=(\d{1,3})$/.exec(location.hash), room = back ? '' : location.hash.slice(0, 200), link = document.querySelector('a');
  link.href = NEW + room; const plain = () => location.replace(NEW + room);
  try {
    const o = {}; let id = localStorage.getItem('bc-mvid'); for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^bc-/.test(k) && k !== 'bc-mvid') o[k] = localStorage.getItem(k); }
    if (!Object.keys(o).length) return plain(); if (!/^[0-9a-f]{16}$/.test(id || '')) { id = Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join(''); localStorage.setItem('bc-mvid', id); }
    let u = new TextEncoder().encode(JSON.stringify(Object.fromEntries(Object.entries(o).sort(([a], [b]) => a < b ? -1 : 1)))), z = 'r'; if (window.CompressionStream) { u = new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()); z = 'z'; }
    let s = ''; for (let i = 0; i < u.length; i += 24576) s += btoa(String.fromCharCode(...u.subarray(i, i + 24576))); // 24576 is a multiple of 3: the pieces join without padding between them
    s = s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); let h = 0; for (let i = 0; i < s.length; i++) h = Math.imul(h, 31) + s.charCodeAt(i) | 0;
    const n = Math.ceil(s.length / PART), i = back ? Math.min(+back[1], n - 1) : 0; location.replace(`${NEW}move.html#1.${id}.${(h >>> 0).toString(16)}.${i}.${n}.${z}.${s.slice(i * PART, (i + 1) * PART)}.${encodeURIComponent(room)}`);
  } catch (e) { console.error(e); plain(); }
  if ('serviceWorker' in navigator) navigator.serviceWorker.getRegistrations().then(a => a.forEach(r => r.unregister())).catch(() => 0);
})();
