// Supabase Edge Function "name": every player's name belongs to one player. Switch "Verify JWT" off. Table and the rule: setup.sql (bear_name).
// who is a digest of the player's own secret key, which goes along with their LINE account; a name nobody has used for 60 days is free again.
const SITES = (Deno.env.get('SITE') || 'https://chickenwingszab.github.io https://allriseelf1313-lab.github.io').split(' '), DB = Deno.env.get('SUPABASE_URL') + '/rest/v1/', KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default || '';
const sha = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))), b => b.toString(16).padStart(2, '0')).join('');
const hits = new Map<string, { n: number, t: number }>();
function many(k: string, most: number) { const t = Date.now(), h = hits.get(k); if (!h || t - h.t > 6e5) { hits.set(k, { n: 1, t }); if (hits.size > 5000) for (const [a, b] of hits) if (t - b.t > 6e5) hits.delete(a); return false; } return ++h.n > most; }
Deno.serve(async (q: Request) => {
  const from = q.headers.get('origin') || '', CORS = { 'access-control-allow-origin': SITES.includes(from) ? from : SITES[0], 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST, OPTIONS', 'content-type': 'application/json', vary: 'origin' };
  const answer = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: CORS });
  if (q.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS }); if (q.method !== 'POST') return answer({ error: 'method' }, 405);
  if (from && !SITES.includes(from)) return answer({ error: 'origin' }, 403); if (many((q.headers.get('x-forwarded-for') || '').split(',')[0].trim(), 200)) return answer({ error: 'slow' }, 429);
  try {
    const text = await q.text(); let m; try { m = text.length < 1000 && JSON.parse(text); } catch { /* below */ } if (!m || typeof m !== 'object' || typeof m.who !== 'string' || !/^[0-9a-f]{64}$/.test(m.who) || typeof m.name !== 'string') return answer({ error: 'data' }, 400);
    const name = m.name.replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ').trim().slice(0, 30), k = name.normalize('NFKC').toLowerCase().replace(/[\p{Cc}\p{Cf}\s]+/gu, ''); if (!k) return answer({ error: 'data' }, 400); // big or small letters and spaces make no difference
    const r = await fetch(DB + 'rpc/bear_name', { method: 'POST', headers: { apikey: KEY, authorization: 'Bearer ' + KEY, 'content-type': 'application/json' }, body: JSON.stringify({ p_k: k, p_who: await sha('bear-name:' + m.who), p_name: name }) });
    if (!r.ok) throw Error('db ' + r.status + ' ' + await r.text()); return answer({ ok: await r.json() === true ? 1 : 0 });
  } catch (e) { console.error(e); return answer({ error: 'server' }, 500); }
});
