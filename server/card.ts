// Supabase Edge Function "card": what friends see of each other (also of those who are away) and the hearts they give. Switch "Verify JWT" off; every request is signed
// with the player's own key (bc-key), whose digest is the id friends know. Tables: setup.sql.
const SITES = (Deno.env.get('SITE') || 'https://chickenwingszab.github.io https://allriseelf1313-lab.github.io').split(' '), DB = Deno.env.get('SUPABASE_URL') + '/rest/v1/', KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default || '';
// deno-lint-ignore no-explicit-any
type Any = any;
const S = crypto.subtle, un64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0)), isId = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{16}$/.test(v), day = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);
const hits = new Map<string, { n: number, t: number }>();
function many(k: string, most: number) { const t = Date.now(), h = hits.get(k); if (!h || t - h.t > 6e5) { hits.set(k, { n: 1, t }); if (hits.size > 5000) for (const [a, b] of hits) if (t - b.t > 6e5) hits.delete(a); return false; } return ++h.n > most; }
async function db(path: string, method = 'GET', body?: unknown): Promise<Any> { const r = await fetch(DB + path, { method, headers: { apikey: KEY, authorization: 'Bearer ' + KEY, 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }); if (!r.ok) throw Error('db ' + r.status + ' ' + await r.text()); return await r.json(); }
// Who signed this: the id, or '' when it does not hold.
async function who(m: Any) {
  if (typeof m.k !== 'string' || !/^[A-Za-z0-9+/]{87}=$/.test(m.k) || typeof m.s !== 'string' || m.s.length > 100 || !Number.isInteger(m.t) || Math.abs(Date.now() - m.t) > 6e5) return '';
  try { const raw = un64(m.k), k = await S.importKey('raw', raw, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']); return await S.verify({ name: 'ECDSA', hash: 'SHA-256' }, k, un64(m.s), new TextEncoder().encode(`bear-card|${m.do}|${m.t}|${m.d}`)) ? Array.from(new Uint8Array(await S.digest('SHA-256', raw)).slice(0, 8), b => b.toString(16).padStart(2, '0')).join('') : ''; } catch { return ''; }
}
Deno.serve(async (q: Request) => {
  const from = q.headers.get('origin') || '', CORS = { 'access-control-allow-origin': SITES.includes(from) ? from : SITES[0], 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST, OPTIONS', 'content-type': 'application/json', vary: 'origin' };
  const answer = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: CORS });
  if (q.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS }); if (q.method !== 'POST') return answer({ error: 'method' }, 405); if (from && !SITES.includes(from)) return answer({ error: 'origin' }, 403); if (many((q.headers.get('x-forwarded-for') || '').split(',')[0].trim(), 600)) return answer({ error: 'slow' }, 429);
  try {
    const text = await q.text(); let m: Any, d: Any; try { m = text.length < 9000 && JSON.parse(text); d = typeof m.d === 'string' && JSON.parse(m.d); } catch { /* below */ } if (!d || typeof d !== 'object') return answer({ error: 'data' }, 400);
    const me = await who(m); if (!me) return answer({ error: 'key' }, 401); if (many(me, 200)) return answer({ error: 'slow' }, 429);
    if (m.do === 'me') return d.c && typeof d.c === 'object' && !Array.isArray(d.c) && JSON.stringify(d.c).length < 1500 ? answer(await db('rpc/bear_card', 'POST', { p_p: me, p_c: d.c })) : answer({ error: 'data' }, 400);
    if (m.do === 'get') { // l: [who, hearts, whether I gave one today, the profile if only one is asked for]
      const ids = Array.isArray(d.ids) ? d.ids.filter(isId).slice(0, 200) : []; if (!ids.length) return answer({ l: [] }); const one = ids.length === 1, [l, g] = await Promise.all([db(`bear_cards?select=p,h${one ? ',c,at' : ''}&p=in.(${ids.join(',')})`), db(`bear_hearts?select=b&a=eq.${me}&d=eq.${day()}`)]), gave = new Set(g.map((x: Any) => x.b));
      return answer({ l: ids.map((p: string) => { const c = l.find((x: Any) => x.p === p); return { p, h: c?.h || 0, g: gave.has(p) ? 1 : 0, ...(one && c && { c: c.c, at: Date.parse(c.at) }) }; }) });
    }
    if (m.do === 'heart') return !isId(d.to) || d.to === me ? answer({ error: 'data' }, 400) : answer(await db('rpc/bear_heart', 'POST', { p_a: me, p_b: d.to, p_d: day() }));
    return answer({ error: 'do' }, 400);
  } catch (e) { console.error(e); return answer({ error: 'server' }, 500); }
});
