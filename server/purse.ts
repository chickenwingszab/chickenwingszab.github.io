// Supabase Edge Function "purse": keeps everybody's coupons, gems, levels, drawn things and pets, and does the drawing. The page only shows what this says.
// Switch "Verify JWT" off for it; it checks who is asking by itself. The rules are the game's own (rules.js, written by rules.py).
import { Frames, Ops, Race } from './rules.js';
const SITES = (Deno.env.get('SITE') || 'https://chickenwingszab.github.io https://allriseelf1313-lab.github.io').split(' '), DB = Deno.env.get('SUPABASE_URL') + '/rest/v1/', KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default || '';
// Until then a browser may bring along what it had gathered while the purse was still kept by the page itself, within what anybody can have had; later everybody starts afresh.
const UNTIL = Date.parse(Deno.env.get('PURSE_UNTIL') || '2027-02-01T00:00:00+07:00'), CAP: Record<string, number> = { tk: 12000, gem: 40000, lv: 40 }, RATE = 10;
const CHK = '7449d942524efb6c2d9e92241a4ad025d22202c30f75e53f2f1cf593905f8ca8'; // digest of the second server's key, as in srv.js
const OWNER = { kty: 'EC', crv: 'P-256', x: '91n0cPbBMqEaNsoEUimi8WFRMaEvCuWR6hyacRYMo-E', y: 'jQrCufWU-TVtT_Jvcfa9ST1M8cCCp1-3KQmyS_1Ir34' };
const CORS = { 'access-control-allow-origin': SITES[0], 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST, OPTIONS', 'content-type': 'application/json', vary: 'origin' };
// deno-lint-ignore no-explicit-any
type Any = any;
const answer = (o: unknown, status = 200) => new Response(JSON.stringify({ ...o as object, t: Date.now() }), { status, headers: CORS });
const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b), v => v.toString(16).padStart(2, '0')).join(''), sha = async (s: string | Uint8Array) => hex(await crypto.subtle.digest('SHA-256', typeof s === 'string' ? new TextEncoder().encode(s) : s as Any));
async function db(path: string, method = 'GET', body?: unknown): Promise<Any> {
  const r = await fetch(DB + path, { method, headers: { apikey: KEY, authorization: 'Bearer ' + KEY, 'content-type': 'application/json', prefer: 'return=representation,resolution=ignore-duplicates' }, body: body === undefined ? undefined : JSON.stringify(body) });
  if (!r.ok) throw Error('db ' + r.status + ' ' + await r.text()); return await r.json();
}
const rpc = (f: string, o: unknown) => db('rpc/bear_purse_' + f, 'POST', o);
const hits = new Map<string, { n: number, t: number }>();
function many(k: string, most: number) { const t = Date.now(), h = hits.get(k); if (!h || t - h.t > 6e5) { hits.set(k, { n: 1, t }); if (hits.size > 5000) for (const [a, b] of hits) if (t - b.t > 6e5) hits.delete(a); return false; } return ++h.n > most; }
const day = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10), rnd = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32, is12 = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{12}$/.test(v), is24 = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{24}$/.test(v), isRef = (v: unknown): v is string => typeof v === 'string' && /^[A-Za-z0-9_-]{10,60}$/.test(v);
// The LINE account behind a sign-in of the function "line", and what that one keeps for it.
async function account(tok: unknown) { if (typeof tok !== 'string' || !/^[0-9a-f]{64}$/.test(tok)) return null; const t = (await db(`bear_tokens?select=id&h=eq.${await sha(tok)}&at=gt.${new Date(Date.now() - 180 * 864e5).toISOString()}`))[0]; if (!t) return null; const p = (await db('bear_players?select=v,d&id=eq.' + t.id))[0]; let l = null; try { l = JSON.parse(p?.d || '{}')['bc-luck'] || null; } catch { /* nothing */ } return { id: t.id as string, v: p?.v, l }; }
function bring(l: Any, from: string) { // the purse of old, as it comes in
  if (!l || typeof l !== 'object' || Date.now() > UNTIL) return { p_s: Frames.load(null, day()), p_x: {} }; const s = Frames.load(l, day()), was = { tk: s.tk, gem: s.gem, lv: s.lv }; for (const k in CAP) s[k] = Math.min(s[k], CAP[k]); if (s.st > Date.now()) s.st = Date.now();
  return { p_s: Frames.load(s, day()), p_x: { imp: { ...was, from } } };
}
const facts = (l: Any) => { const s = Frames.load(l, day()); return { lv: s.lv, exp: s.exp, tk: s.tk, gem: s.gem, own: s.own, hair: s.hair, pet: s.pet }; };
async function right(id: string, n: number, s: unknown) { try { const k = await crypto.subtle.importKey('jwk', OWNER, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']); return await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, k, Uint8Array.from(atob(String(s)), c => c.charCodeAt(0)), new TextEncoder().encode(`bear-pay|${id}|fx|${n}`)); } catch { return false; } }
const race = async (id: string) => (await db('bear_races?select=win,lanes,bets&id=eq.' + id))[0] || null;
// One wish. What needs the database is here, all else is in ops.js.
async function wish(o: string, a: Any, s: Any, c: Any, me: Any, slips: Any[]) {
  if (o === 'slip') { if (!is24(a.id) || !isRef(a.ref) || slips.some(q => q.ref === a.ref)) return 0; const r = (await db(`bear_slips?select=baht,got,purse&ref=eq.${a.ref}&id=eq.${a.id}`))[0]; if (!r) return 0; if (r.got !== null) return r.purse === me.id ? { had: r.got } : 0; const n = r.baht * RATE; Ops.add(s, n); slips.push({ ref: a.ref, got: n, fix: false }); return { n }; }
  if (o === 'fix') { // the owner put an amount right
    if (!is24(a.id) || !Number.isInteger(a.n) || a.n < 0 || a.n > 5000 * RATE || !await right(a.id, a.n, a.s)) return 0; const r = (await db('bear_slips?select=ref,baht,got,purse&id=eq.' + a.id))[0]; if (r?.purse && r.purse !== me.id || r && slips.some(q => q.ref === r.ref)) return 0;
    const fx = c.x.fx ||= {}, had = r ? r.got ?? 0 : fx[a.id] ?? Math.max(0, Math.min(5000 * RATE, Math.floor(+a.had) || 0)); if (r) slips.push({ ref: r.ref, got: a.n, fix: true }); else fx[a.id] = a.n; Ops.add(s, a.n - had); return { n: a.n - had };
  }
  if (o === 'rin') { const t = c.x.t; if (t && t.id !== a.id && c.now - t.at > 3e5) Ops.leave(s, { id: t.id }, c, await race(t.id)); return is12(a.id) && !await race(a.id) ? Ops.enter(s, a, c) : 0; } // a ticket nobody came back for is settled first
  if (o === 'rout') return is12(a.id) ? Ops.leave(s, a, c, await race(a.id)) : 0;
  Frames.rates(a.vip ? 1 : 0); return Ops.run(o, s, a, c);
}
const say = (p: Any, more = {}) => answer({ s: Frames.load(p.s, day()), v: p.v, p: p.id.slice(0, 8), line: p.line ? 1 : 0, ...more });
// A letter: its number i and some wishes. All of them or none; the same number again brings the same answer. Without wishes it only asks (known: whether that number has been here).
async function act(h: string, m: Any) {
  for (let go = 0; go < 10; go++) {
    const me = await rpc('get', { p_h: h }); if (!me) return answer({ error: 'key' }, 401); const old = me.r.find((e: Any) => e.i === m.i); if (old) return say(me, { r: old.r, known: 1 }); if (!m.ops.length) return say(me, { r: [], known: 0 });
    const c = { now: Date.now(), day: day(), rnd, x: me.x }, s = Frames.load(me.s, c.day), r: unknown[] = [], slips: Any[] = []; for (const [o, a] of m.ops) r.push(await wish(o, a, s, c, me, slips) ?? 0);
    let done = false; try { done = await rpc('put', { p_h: h, p_id: me.id, p_v: me.v, p_s: s, p_x: c.x, p_r: [{ i: m.i, r }, ...me.r].slice(0, 24), p_slips: slips }); } catch (e) { if (!/slip|moved/.test(String(e))) throw e; }
    if (done) return say({ ...me, s, v: me.v + 1 }, { r, known: 1 }); await new Promise(k => setTimeout(k, 20 + Math.random() * 150)); // somebody was quicker: once more on what there is now
  } return answer({ error: 'busy' }, 503);
}
const serve = async (q: Request) => {
  if (q.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS }); if (q.method !== 'POST') return answer({ error: 'method' }, 405);
  const site = q.headers.get('origin'); if (site && !SITES.includes(site)) return answer({ error: 'origin' }, 403); const ip = (q.headers.get('x-forwarded-for') || '').split(',')[0].trim(); if (many('ip ' + ip, 3000)) return answer({ error: 'slow' }, 429);
  try {
    const text = await q.text(); let m: Any; try { m = text.length < 2e5 && JSON.parse(text); } catch { /* below */ } if (!m || typeof m !== 'object') return answer({ error: 'json' }, 400);
    if (m.do === 'peek' || m.do === 'unlink') { if (many('peek ' + ip, 60)) return answer({ error: 'slow' }, 429); const l = await account(m.tok); if (!l) return answer({ error: 'tok' }, 401); if (m.do === 'unlink') { await db('bear_purses?line=eq.' + l.id, 'PATCH', { line: null }); return answer({ ok: 1 }); } const p = (await db('bear_purses?select=s&line=eq.' + l.id))[0]; return answer({ l: p || l.l ? facts(p ? p.s : l.l) : null }); }
    if (typeof m.k !== 'string' || !/^[0-9a-f]{64}$/.test(m.k)) return answer({ error: 'key' }, 401); const h = await sha('purse:' + m.k); if (many('k ' + h, 900)) return answer({ error: 'slow' }, 429);
    if (m.do === 'open') {
      const had = await rpc('get', { p_h: h }); if (had) return say(had); if (many('open ' + ip, 40)) return answer({ error: 'slow' }, 429);
      const l = await account(m.tok), b = l?.l && l.v !== m.lv ? bring(l.l, 'line') : bring(m.imp, 'page'), p = await rpc('new', { p_h: h, ...b, p_line: l?.id ?? null }); return say(p); // a browser that was behind takes what LINE has
    }
    if (m.do === 'link') { const l = await account(m.tok); if (!l) return answer({ error: 'tok' }, 401); const p = await rpc('link', { p_h: h, p_line: l.id, p_here: m.here === 1, ...bring(l.l, 'line') }); if (p?.taken) return answer({ error: 'taken' }, 409); return p ? say(p) : answer({ error: 'key' }, 401); }
    if (m.do === 'back') { const p = await rpc('back', { p_h: h }); return p ? say(p) : answer({ error: 'key' }, 401); }
    if (m.do === 'run') { // the race is off: nobody can bet any more, and the winner is drawn. Asked again it answers the same.
      const L = m.lanes, B = m.bets, real = Array.isArray(L) ? L.filter(Boolean) : []; if (!is12(m.id) || !Array.isArray(L) || L.length < Race.MIN || L.length > Race.MAX || real.length < Race.NEED || !real.every(is12) || new Set(real).size !== real.length || !Array.isArray(B) || B.length > 200 || !B.every(is12)) return answer({ error: 'data' }, 400);
      if (!await rpc('get', { p_h: h })) return answer({ error: 'key' }, 401); await db('bear_races', 'POST', { id: m.id, win: Math.floor(rnd() * L.length), lanes: L, bets: B }); const g = await race(m.id); return answer({ win: g.win });
    }
    if (m.do !== 'act' || typeof m.i !== 'string' || !/^[0-9a-f]{16}$/.test(m.i) || !Array.isArray(m.ops) || m.ops.length > 60 || !m.ops.every((o: unknown) => Array.isArray(o) && typeof o[0] === 'string' && (o[1] === undefined || o[1] && typeof o[1] === 'object'))) return answer({ error: 'data' }, 400);
    m.ops = m.ops.map((o: Any) => [o[0], o[1] || {}]); const vip = typeof m.h === 'string' && /^[0-9a-f]{128}$/.test(m.h) && await sha(Uint8Array.from(m.h.match(/../g)!, (x: string) => parseInt(x, 16))) === CHK;
    for (const o of m.ops) o[1].vip = vip; return await act(h, m);
  } catch (e) { console.error(e); return answer({ error: 'server' }, 500); }
};
Deno.serve(async (q: Request) => { const r = await serve(q), from = q.headers.get('origin'); if (from && SITES.includes(from)) r.headers.set('access-control-allow-origin', from); return r; });
