// Supabase Edge Function "slip": asks the bank, through EasySlip, whether a transfer really happened, went to the owner, how much it was, and lets each
// transfer count once for all players. Switch "Verify JWT" off. Secrets: EASYSLIP_KEY; PAY_TO (optional) = names of the receiver, split by "|", for when
// the account is not registered with EasySlip. Without EASYSLIP_KEY it only sees to it that no slip is used twice.
const BANK = Deno.env.get('EASYSLIP_KEY') || '', PAY_TO = (Deno.env.get('PAY_TO') || '').split('|').map(s => s.replace(/\s/g, '').toLowerCase()).filter(s => s.length > 3), SITES = (Deno.env.get('SITE') || 'https://chickenwingszab.github.io https://allriseelf1313-lab.github.io').split(' '), MOST = 5000, DAYS = 3;
const DB = Deno.env.get('SUPABASE_URL') + '/rest/v1/', KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default || '';
const OWNER = { kty: 'EC', crv: 'P-256', x: '91n0cPbBMqEaNsoEUimi8WFRMaEvCuWR6hyacRYMo-E', y: 'jQrCufWU-TVtT_Jvcfa9ST1M8cCCp1-3KQmyS_1Ir34' }; // the public half of the owner's key, as in pay.js
const CORS = { 'access-control-allow-origin': SITES[0], 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST, OPTIONS', 'content-type': 'application/json', vary: 'origin' };
const answer = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: CORS }), no = (error: string) => answer({ error });
async function db(path: string, method = 'GET', body?: unknown, how = 'ignore') {
  const r = await fetch(DB + path, { method, headers: { apikey: KEY, authorization: 'Bearer ' + KEY, 'content-type': 'application/json', prefer: 'return=representation,resolution=' + how + '-duplicates' }, body: body === undefined ? undefined : JSON.stringify(body) });
  if (!r.ok) throw Error('db ' + r.status + ' ' + await r.text()); return await r.json();
}
const hits = new Map<string, { n: number, t: number }>();
function many(k: string, most: number) { const t = Date.now(), h = hits.get(k); if (!h || t - h.t > 6e5) { hits.set(k, { n: 1, t }); if (hits.size > 5000) for (const [a, b] of hits) if (t - b.t > 6e5) hits.delete(a); return false; } return ++h.n > most; }
// The bank's reference inside the QR of a slip (the same reading as in pay.js).
const tlv = (s: string) => { const o: Record<string, string> = {}; let i = 0; while (i + 4 <= s.length) { const l = +s.slice(i + 2, i + 4); if (!/^\d{4}$/.test(s.slice(i, i + 4)) || i + 4 + l > s.length) return null; o[s.slice(i, i + 2)] = s.slice(i + 4, i + 4 + l); i += 4 + l; } return i === s.length ? o : null; };
function refOf(q: string) { const a = tlv(q); if (!a || !a['00'] || a['29'] || a['30'] || a['53']) return ''; const b = tlv(a['00']); if (!b) return ''; const r = Object.values(b).reduce((x, y) => y.length > x.length ? y : x, ''); return /^[A-Za-z0-9_-]{10,60}$/.test(r) ? r : ''; }
const find = async (ref: string) => (await db('bear_slips?select=id,baht,ok&ref=eq.' + encodeURIComponent(ref)))[0];
// The first who brings a transfer has it; the same try (id) may come again, for instance after a lost answer.
async function claim(ref: string, id: string, baht: number, ok: boolean, paid: string | null) {
  const mine = (await db('bear_slips', 'POST', { ref, id, baht, ok, paid }))[0] || await find(ref); return mine.id === id ? answer({ ok: 1, baht: mine.baht, bank: mine.ok ? 1 : 0, ref }) : no('used');
}
const serve = async (q: Request) => {
  if (q.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS }); if (q.method !== 'POST') return answer({ error: 'method' }, 405);
  const from = q.headers.get('origin'); if (from && !SITES.includes(from)) return answer({ error: 'origin' }, 403); const ip = (q.headers.get('x-forwarded-for') || '').split(',')[0].trim(); if (many(ip, 400)) return answer({ error: 'slow' }, 429);
  try {
    const text = await q.text(); let m; try { m = text.length < 150000 && JSON.parse(text); } catch { /* below */ } if (!m || typeof m !== 'object' || text.length > 2000 && m.do !== 'keep' && m.do !== 'save') return answer({ error: 'json' }, 400);
    // Who paid and the slip's picture, locked by the player's browser for the owner's key: nothing here can read it. The first one stays.
    const id = typeof m.id === 'string' && /^[0-9a-f]{24}$/.test(m.id) ? m.id : '', box = typeof m.box === 'string' && m.box.length < 140000 && /^\{"e":"[\w+/=]{88}","v":"[\w+/=]{16}","d":"[\w+/=]+"\}$/.test(m.box) ? m.box : '';
    if (m.do === 'keep') {
      if (many('keep ' + ip, 60)) return answer({ error: 'slow' }, 429); if (!id || !box) return answer({ error: 'data' }, 400);
      if (!(await db('bear_slips?select=id&limit=1&id=eq.' + id))[0] && (await db('bear_boxes?select=id&own=is.false&limit=300')).length >= 300) return no('full'); // slips from before this server knew them: a few hundred, no more
      await db('bear_boxes', 'POST', { id, box }); return answer({ ok: 1 });
    }
    if (m.do === 'list' || m.do === 'box' || m.do === 'save') { // for the owner's page alone
      if (!Number.isInteger(m.t) || Math.abs(Date.now() - m.t) > 3e5 || typeof m.s !== 'string' || m.s.length > 200) return answer({ error: 'key' }, 403);
      const k = await crypto.subtle.importKey('jwk', OWNER, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']); let good = false; try { good = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, k, Uint8Array.from(atob(m.s), c => c.charCodeAt(0)), new TextEncoder().encode(`bear-pay|slips|list|${m.t}`)); } catch { /* not a signature */ }
      if (!good) return answer({ error: 'key' }, 403);
      if (m.do === 'save') { if (!id || !box) return answer({ error: 'data' }, 400); await db('bear_boxes', 'POST', { id, box, own: true }, 'merge'); return answer({ ok: 1 }); }
      if (m.do === 'box') { const ids = Array.isArray(m.ids) ? m.ids.filter((x: unknown) => typeof x === 'string' && /^[0-9a-f]{24}$/.test(x)).slice(0, 10) : []; return answer({ r: ids.length ? await db(`bear_boxes?select=id,box,own&id=in.(${ids.join(',')})`) : [] }); }
      return answer({ on: BANK ? 1 : 0, r: await db('bear_slips?select=id,ref,baht,ok,at&order=at.desc&limit=1000'), b: await db('bear_boxes?select=id,own&order=at.desc&limit=1000') });
    }
    if (many('check ' + ip, 30)) return answer({ error: 'slow' }, 429);
    if (m.do !== 'check' || typeof m.q !== 'string' || !/^[\x21-\x7e]{20,128}$/.test(m.q) || typeof m.id !== 'string' || !/^[0-9a-f]{24}$/.test(m.id) || !Number.isInteger(m.b) || m.b < 1 || m.b > MOST) return answer({ error: 'data' }, 400);
    const ref = refOf(m.q); if (!ref) return no('fake'); const had = await find(ref); if (had) return had.id === m.id ? answer({ ok: 1, baht: had.baht, bank: had.ok ? 1 : 0, ref }) : no('used');
    if (!BANK) return claim(ref, m.id, m.b, false, null);
    const r = await fetch('https://api.easyslip.com/v2/verify/bank', { method: 'POST', headers: { authorization: 'Bearer ' + BANK, 'content-type': 'application/json' }, body: JSON.stringify({ payload: m.q, matchAccount: true }), signal: AbortSignal.timeout(20000) }), a = await r.json().catch(() => ({}));
    if (!r.ok || !a.success) { const c = a.error?.code || r.status; if (c === 'SLIP_NOT_FOUND' || c === 'VALIDATION_ERROR') return no('fake'); if (c === 'SLIP_PENDING') return no('wait'); console.error('easyslip', c, a.error?.message); return no('busy'); }
    const s = a.data.rawSlip, sum = a.data.amountInSlip ?? s.amount?.amount, cur = s.amount?.local?.currency || 'THB', to = Object.values(s.receiver?.account?.name || {}).map(n => String(n).replace(/\s/g, '').toLowerCase());
    if (!a.data.matchedAccount && !to.some(n => PAY_TO.some(p => n.includes(p)))) return no('other'); const paid = Date.parse(s.date); if (!(Date.now() - paid < DAYS * 864e5)) return no('old');
    const baht = Math.floor(sum); if (cur !== 'THB' && cur !== '764' || !(baht >= 1)) return no('small'); if (baht > MOST) return no('big');
    return claim(/^[A-Za-z0-9_-]{10,60}$/.test(s.transRef) ? s.transRef : ref, m.id, baht, true, new Date(paid).toISOString());
  } catch (e) { console.error(e); return answer({ error: 'server' }, 500); }
};
// The game has a new address; the old one still counts, for pages that stay open.
Deno.serve(async (q: Request) => { const r = await serve(q), from = q.headers.get('origin'); if (from && SITES.includes(from)) r.headers.set('access-control-allow-origin', from); return r; });
