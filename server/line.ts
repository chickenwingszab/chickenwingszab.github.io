// Supabase Edge Function "line": keeps each player's game data under their LINE account.
// Switch "Verify JWT" off for it; it checks who is asking by itself. LINE_CHANNEL is the first part of the LIFF id (1234567890-abcdefgh).
const CHANNEL = Deno.env.get('LINE_CHANNEL') || '2013499011', SITES = (Deno.env.get('SITE') || 'https://chickenwingszab.github.io https://allriseelf1313-lab.github.io').split(' '), MOST = 400000;
const DB = Deno.env.get('SUPABASE_URL') + '/rest/v1/', KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default || '';
const CORS = { 'access-control-allow-origin': SITES[0], 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST, OPTIONS', 'content-type': 'application/json', vary: 'origin' };
const answer = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: CORS });
const sha = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))), b => b.toString(16).padStart(2, '0')).join('');
async function db(path: string, method = 'GET', body?: unknown) {
  const r = await fetch(DB + path, { method, headers: { apikey: KEY, authorization: 'Bearer ' + KEY, 'content-type': 'application/json', prefer: 'return=representation,resolution=ignore-duplicates' }, body: body === undefined ? undefined : JSON.stringify(body) });
  if (!r.ok) throw Error('db ' + r.status + ' ' + await r.text()); return await r.json();
}
// So many requests in ten minutes and no more, for each key (per running copy of this function).
const hits = new Map<string, { n: number, t: number }>();
function many(k: string, most: number) { const t = Date.now(), h = hits.get(k); if (!h || t - h.t > 6e5) { hits.set(k, { n: 1, t }); if (hits.size > 5000) for (const [a, b] of hits) if (t - b.t > 6e5) hits.delete(a); return false; } return ++h.n > most; }
// Only what the game writes, within what the game allows.
const KEYS = ['bc-me', 'bc-stats', 'bc-luck', 'bc-char', 'bc-wear', 'bc-horn', 'bc-pay', 'bc-paid', 'bc-ref', 'bc-wal', 'bc-key', 'bc-fr'];
function sound(s: string) { try { const o = JSON.parse(s); if (!o || typeof o !== 'object' || Array.isArray(o) || Object.keys(o).some(k => !KEYS.includes(k))) return false; const l = o['bc-luck']; if (l === undefined || l === null) return true; const ok = (v: unknown, hi: number) => v === undefined || Number.isInteger(v) && (v as number) >= 0 && (v as number) <= hi; return typeof l === 'object' && ok(l.lv, 999) && ok(l.exp, 1e6) && ok(l.tk, 1e6) && ok(l.gem, 1e7); } catch { return false; } }
const row = async (id: string) => (await db('bear_players?select=v,d&id=eq.' + id))[0];
// LINE itself says whether the ID token is real, meant for this site and still valid. Only a digest of the user id is kept.
async function who(token: unknown) {
  if (typeof token !== 'string' || token.length > 4000 || !CHANNEL) return ''; const r = await fetch('https://api.line.me/oauth2/v2.1/verify', { method: 'POST', body: new URLSearchParams({ id_token: token, client_id: CHANNEL }) });
  if (!r.ok) return ''; const o = await r.json(); return typeof o.sub === 'string' && o.sub && String(o.aud) === CHANNEL ? await sha('bear:' + o.sub) : '';
}
const serve = async (q: Request) => {
  if (q.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS }); if (q.method !== 'POST') return answer({ error: 'method' }, 405);
  const from = q.headers.get('origin'); if (from && !SITES.includes(from)) return answer({ error: 'origin' }, 403); const ip = (q.headers.get('x-forwarded-for') || '').split(',')[0].trim(); if (many('ip ' + ip, 600)) return answer({ error: 'slow' }, 429);
  try {
    const text = await q.text(); if (text.length > MOST + 20000) return answer({ error: 'size' }, 413); let m; try { m = JSON.parse(text); } catch { return answer({ error: 'json' }, 400); } if (!m || typeof m !== 'object') return answer({ error: 'json' }, 400);
    if (m.do === 'in') {
      if (many('in ' + ip, 40)) return answer({ error: 'slow' }, 429); const id = await who(m.id); if (!id) return answer({ error: 'line' }, 403); await db('bear_players', 'POST', { id });
      const tok = Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2, '0')).join(''); await db('bear_tokens', 'POST', { h: await sha(tok), id });
      const all = await db(`bear_tokens?select=h&id=eq.${id}&order=at.desc&offset=10`); if (all.length) await db(`bear_tokens?h=in.(${all.map((x: { h: string }) => x.h).join(',')})`, 'DELETE'); // ten devices at most, the oldest leaves
      const p = await row(id); return answer({ tok, v: p.v, ...(p.d && { d: p.d }) });
    }
    if (typeof m.tok !== 'string' || !/^[0-9a-f]{64}$/.test(m.tok)) return answer({ error: 'tok' }, 401); const h = await sha(m.tok); if (many(h, 200)) return answer({ error: 'slow' }, 429); const old = new Date(Date.now() - 180 * 864e5).toISOString(), t = (await db(`bear_tokens?select=id&h=eq.${h}&at=gt.${old}`))[0]; if (!t) return answer({ error: 'tok' }, 401);
    if (m.do === 'out') { await db('bear_tokens?h=eq.' + h, 'DELETE'); return answer({ ok: 1 }); }
    if (m.do === 'del') { await db('bear_players?id=eq.' + t.id, 'DELETE'); return answer({ ok: 1 }); }
    if (m.do === 'get') { const p = await row(t.id); return answer({ v: p.v, ...(p.v !== m.v && p.d && { d: p.d }) }); }
    if (m.do === 'put') { // counts only when it builds on the newest version; otherwise the newest goes back to be merged
      if (!Number.isInteger(m.v) || typeof m.d !== 'string' || m.d.length > MOST) return answer({ error: 'data' }, 400); if (!sound(m.d)) return answer({ error: 'data' }, 400);
      const was = m.over ? await row(t.id) : null, done = await db(`bear_players?select=v&id=eq.${t.id}&v=eq.${m.v}`, 'PATCH', { v: m.v + 1, d: m.d, at: new Date().toISOString(), ...(was && was.d && { prev: was.d }) }); // prev: what a player chose to replace
      if (done[0]) return answer({ v: done[0].v }); const p = await row(t.id); return answer({ v: p.v, d: p.d || '{}' });
    }
    return answer({ error: 'do' }, 400);
  } catch (e) { console.error(e); return answer({ error: 'server' }, 500); }
};
// The game has a new address; the old one still counts, for pages that stay open.
Deno.serve(async (q: Request) => { const r = await serve(q), from = q.headers.get('origin'); if (from && SITES.includes(from)) r.headers.set('access-control-allow-origin', from); return r; });
