// Supabase Edge Function "event": an activity in which everybody picks one number and the server draws the winners. Switch "Verify JWT" off.
// What the prizes are is not written here: that is in ev/1.bin, sealed with the key of the server it is meant for. Tables and the draw: event.sql.
const SITES = (Deno.env.get('SITE') || 'https://chickenwingszab.github.io https://allriseelf1313-lab.github.io').split(' '), DB = Deno.env.get('SUPABASE_URL') + '/rest/v1/', KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default || '';
const OWNER = { kty: 'EC', crv: 'P-256', x: '91n0cPbBMqEaNsoEUimi8WFRMaEvCuWR6hyacRYMo-E', y: 'jQrCufWU-TVtT_Jvcfa9ST1M8cCCp1-3KQmyS_1Ir34' }; // the public half of the owner's key, as in pay.js
const CORS = { 'access-control-allow-origin': SITES[0], 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST, OPTIONS', 'content-type': 'application/json', vary: 'origin' };
const answer = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: CORS });
const sha = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))), b => b.toString(16).padStart(2, '0')).join('');
async function db(path: string, body?: unknown) {
  const r = await fetch(DB + path, { method: body ? 'POST' : 'GET', headers: { apikey: KEY, authorization: 'Bearer ' + KEY, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  if (!r.ok) throw Error('db ' + r.status + ' ' + await r.text()); return await r.json();
}
const hits = new Map<string, { n: number, t: number }>();
function many(k: string, most: number) { const t = Date.now(), h = hits.get(k); if (!h || t - h.t > 6e5) { hits.set(k, { n: 1, t }); if (hits.size > 5000) for (const [a, b] of hits) if (t - b.t > 6e5) hits.delete(a); return false; } return ++h.n > most; }
const hex = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{64}$/.test(v);
const serve = async (q: Request) => {
  if (q.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS }); if (q.method !== 'POST') return answer({ error: 'method' }, 405);
  const from = q.headers.get('origin'); if (from && !SITES.includes(from)) return answer({ error: 'origin' }, 403); const ip = (q.headers.get('x-forwarded-for') || '').split(',')[0].trim(); if (many('ip ' + ip, 400)) return answer({ error: 'slow' }, 429);
  try {
    const text = await q.text(); let m; try { m = text.length < 2000 && JSON.parse(text); } catch { /* below */ } if (!m || typeof m !== 'object') return answer({ error: 'json' }, 400);
    if (m.do === 'list') { // for the owner's page alone: who picked what, and the winners' codes
      if (!Number.isInteger(m.t) || Math.abs(Date.now() - m.t) > 3e5 || typeof m.s !== 'string' || m.s.length > 200) return answer({ error: 'key' }, 403);
      const k = await crypto.subtle.importKey('jwk', OWNER, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']); let good = false; try { good = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, k, Uint8Array.from(atob(m.s), c => c.charCodeAt(0)), new TextEncoder().encode(`bear-pay|event|list|${m.t}`)); } catch { /* not a signature */ }
      if (!good) return answer({ error: 'key' }, 403); const e = (await db('bear_events?select=id,draws,drawn&order=opens.desc&limit=1'))[0]; if (!e) return answer({ r: [] });
      const r = await db(`bear_entries?select=num,name,line,ip,at,prize,code&ev=eq.${e.id}&order=num`) as { line: string, ip: string }[], n = new Map<string, number>(); for (const x of r) n.set(x.ip, (n.get(x.ip) || 0) + 1);
      return answer({ draws: e.draws, drawn: e.drawn, r: r.map(({ ip, line, ...x }) => ({ ...x, line: line ? 1 : 0, same: n.get(ip) })) }); // same: how many came over that internet connection
    }
    if (typeof m.ev !== 'string' || !/^[0-9a-f]{12}$/.test(m.ev) || !hex(m.pass) || !hex(m.me)) return answer({ error: 'data' }, 400);
    const pick = m.do === 'pick', name = typeof m.name === 'string' ? m.name.replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ').trim().slice(0, 30) : ''; if (!pick && m.do !== 'see' || pick && (!Number.isInteger(m.num) || m.num < 0 || m.num > 99 || !name)) return answer({ error: 'data' }, 400);
    if (pick && many('pick ' + ip, 60)) return answer({ error: 'slow' }, 429);
    const line = hex(m.tok) ? (await db(`bear_tokens?select=id&h=eq.${await sha(m.tok)}&at=gt.${new Date(Date.now() - 180 * 864e5).toISOString()}`))[0]?.id : null;
    const r = await db('rpc/bear_event', { p_ev: m.ev, p_pass: await sha(m.pass), p_who: await sha(m.me), p_line: line || null, p_num: pick ? m.num : null, p_name: name, p_ip: (await sha('bear-ip:' + ip + KEY.slice(-24))).slice(0, 16) });
    return answer(r, r.error === 'key' ? 403 : 200);
  } catch (e) { console.error(e); return answer({ error: 'server' }, 500); }
};
// The game has a new address; the old one still counts, for pages that stay open.
Deno.serve(async (q: Request) => { const r = await serve(q), from = q.headers.get('origin'); if (from && SITES.includes(from)) r.headers.set('access-control-allow-origin', from); return r; });
