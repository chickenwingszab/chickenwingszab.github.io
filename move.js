// Takes in what a player had at the game's old address (server/old/go.js sends it behind the #). Each old browser is taken in once (bc-mv).
// Only the old address may do this by itself: anybody can make a link, so what comes from elsewhere is shown to the player first.
(async () => {
  const OLD = (window.BEAR_MOVE || {}).from || 'https://allriseelf1313-lab.github.io/bear-checkers/', raw = location.hash.slice(1), $ = s => document.querySelector(s), S = sessionStorage, L = localStorage;
  try { history.replaceState(null, '', location.pathname); } catch { /* stays */ }
  const home = room => location.replace('./' + (/^#[\w-]{1,120}$/.test(room || '') ? room : '')), clean = () => { for (const k of Object.keys(S)) if (/^mv-/.test(k)) S.removeItem(k); };
  const m = /^1\.([0-9a-f]{16})\.([0-9a-f]{1,8})\.(\d{1,3})\.(\d{1,3})\.([rz])\.([\w-]+)\.([^.]*)$/.exec(raw); if (!m) return home();
  const [, id, sum, , , z, part] = m, i = +m[3], n = +m[4]; let room = ''; try { room = decodeURIComponent(m[7]); } catch { /* none */ }
  let from = ''; try { from = document.referrer && new URL(document.referrer).origin; } catch { /* unknown */ } const sure = from === new URL(OLD).origin;
  try {
    if (i === 0) { clean(); S.setItem('mv-room', room); S.setItem('mv-sum', sum); } room = S.getItem('mv-room') || ''; if (L.getItem('bc-mv') === id) { clean(); return home(room); }
    if (from && !sure) { clean(); return home(room); } // a link from somewhere else
    let s = part; if (n > 1) {
      const next = k => location.replace(`${OLD}#mv=${k}`); if (S.getItem('mv-sum') !== sum) { const t = +S.getItem('mv-try') || 0; clean(); if (t > 2) return home(room); S.setItem('mv-try', t + 1); S.setItem('mv-room', room); S.setItem('mv-sum', sum); if (i) return next(0); } // it changed on the way: from the start
      S.setItem('mv-' + i, part); s = ''; for (let k = 0; k < n; k++) { const p = S.getItem('mv-' + k); if (!p) return next(k); s += p; }
    }
    let u = Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)); if (z === 'z') u = new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    const o = JSON.parse(new TextDecoder().decode(u)); if (!o || typeof o !== 'object' || Array.isArray(o)) throw Error('data');
    const read = v => { try { return JSON.parse(v) || {}; } catch { return {}; } }, num = v => Number.isFinite(v) ? v : 0, size = v => v && typeof v === 'object' ? Object.keys(v).length : 0;
    const bare = g => { const l = read(g('bc-luck')), p = l.pet || {}; return !g('bc-ln') && !size(read(g('bc-pay'))) && !g('bc-paid') && num(l.lv) < 2 && !num(l.exp) && !num(l.gem) && !size(l.own) && !size(l.hair) && !size(p.p) && !size(p.g); };
    const facts = g => { const l = read(g('bc-luck')), t = v => num(v).toLocaleString('en'); return `${String(read(g('bc-me')).a?.n || 'ไม่มีชื่อ').slice(0, 30)} · Lv.${t(l.lv) || 1} · ${t(l.gem)} เพชร · ${t(l.tk)} คูปอง · ของกาชา ${size(l.own) + size(l.hair)} ชิ้น`; };
    const there = k => typeof o[k] === 'string' ? o[k] : null, here = k => L.getItem(k), done = () => { L.setItem('bc-mv', id); clean(); home(room); };
    const take = () => {
      const had = {}; for (const k of Object.keys(L)) if (/^bc-/.test(k)) had[k] = L.getItem(k);
      try { for (const k in had) L.removeItem(k); for (const k in o) if (/^bc-[a-z0-9]{1,12}$/.test(k) && there(k) !== null) L.setItem(k, o[k]); done(); }
      catch (e) { for (const k of Object.keys(L)) if (/^bc-/.test(k)) L.removeItem(k); for (const k in had) L.setItem(k, had[k]); throw e; } // all or nothing
    };
    if (sure && bare(here)) return take(); if (bare(there) && !(sure && bare(here))) return done(); // nothing worth asking about
    $('#t').textContent = sure ? 'เครื่องนี้มีของอยู่ทั้งสองลิงก์ เลือกว่าจะใช้ของชุดไหน' : 'พบของในเกมจากลิงก์เก่า ถ้าไม่ใช่ของคุณ ให้เลือกอันล่าง'; $('#old small').textContent = facts(there); $('#here small').textContent = facts(here); $('#two').hidden = false;
    $('#old').onclick = () => { try { take(); } catch { fail(); } }; $('#here').onclick = done;
  } catch (e) { console.error(e); fail(); }
  function fail() { clean(); $('#two').hidden = false; $('#old small').textContent = ''; $('#old').firstChild.data = 'ลองย้ายอีกครั้ง'; $('#here').firstChild.data = 'เข้าเกมไปก่อน'; $('#here small').textContent = 'ของเดิมยังอยู่ที่ลิงก์เก่า เปิดลิงก์เก่าเมื่อไรก็ย้ายใหม่ได้'; $('#t').textContent = 'ย้ายของในเกมไม่สำเร็จ'; $('#old').onclick = () => location.replace(OLD + room); $('#here').onclick = () => home(room); }
})();
