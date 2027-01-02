// Messages between players, through free public MQTT brokers (no account, no server of our own).
// Every message goes to all brokers and is de-duplicated, so one broker being down is fine.
// Some networks and the browsers inside other apps reach only some of the brokers, so two players could be without a common one. Therefore everybody also
// signs in at our own server (HOME, bear_meet in server/setup.sql), which tells who is there and by which brokers; those without a common one talk by its relay.
// Room traffic is AES-GCM encrypted; in a password room the key comes from the password.
const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(16).padStart(2, '0')).join('');
const Net = (() => {
  const URLS = window.BEAR_BROKERS || ['wss://public:public@public.cloud.shiftr.io:443', 'wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
  const HOME = 'BEAR_HOME' in window ? window.BEAR_HOME : { url: 'https://pktfwwsorhzokvtnkakf.supabase.co', key: 'sb_publishable_FgUHjPKc3YejUYtUjy-NNA_U-HpWUQ-' }; // the key is a public one
  const PRE = 'mhakhos-bear/v2/', subs = new Map(), enc = new TextEncoder(), dec = new TextDecoder();
  // A server with a password has its own address and key (srv.js). Only top-ups, the Top spender board and the number of people are common to all servers.
  let pre = '', rk = null; const at = t => pre && !/^(top|pay|count)(\/|$)/.test(t) ? pre + t : t, realm = (p, k) => { pre = p; rk = k; };
  let clients = null, base = [], began = 0, seen = new Set(), old = new Set(), out = Promise.resolve(), onState = () => {};
  const online = () => !!clients && clients.some(c => c.connected);
  const fresh = i => { if (seen.has(i) || old.has(i)) return false; seen.add(i); if (seen.size > 3000) { old = seen; seen = new Set(); } return true; };
  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
  const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  // Free brokers refuse packets over about 4 KB, so longer messages travel as "id|part|parts|text".
  const PART = 3000, parts = new Map();
  function join(raw) {
    const m = /^([0-9a-f]{12})\|(\d{1,2})\|(\d{1,2})\|/.exec(raw); if (!m || !fresh(m[1] + m[2])) return '';
    const text = raw.slice(m[0].length), k = +m[2], n = +m[3]; if (n < 1 || n > 45 || k >= n) return '';
    if (n === 1) return text;
    const p = parts.get(m[1]) || { a: [], left: n, n }; if (p.n !== n) return '';
    parts.set(m[1], p); if (parts.size > 60) parts.delete(parts.keys().next().value);
    p.a[k] = text; if (--p.left) return ''; parts.delete(m[1]); return p.a.join('');
  }
  // Against floods: each topic, and each sender in it, may send so much and no more (per = a second, most = saved up). What is over is dropped.
  const tubs = new Map(); function allow(k, per, most) { const t = Date.now(), b = tubs.get(k) || { n: most, t }; b.n = Math.min(most, b.n + (t - b.t) * per / 1000); b.t = t; tubs.delete(k); tubs.set(k, b); if (tubs.size > 3000) tubs.delete(tubs.keys().next().value); if (b.n < 1) return false; b.n--; return true; }
  async function seal(text, key) {
    const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(text)));
    const all = new Uint8Array(12 + ct.length); all.set(iv); all.set(ct, 12); return b64(all);
  }
  async function unseal(s, key) { const a = un64(s); return dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: a.subarray(0, 12) }, key, a.subarray(12))); }
  async function makeKey(id, pw) {
    const k = await crypto.subtle.importKey('raw', enc.encode('bear:' + pw), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(PRE + id), iterations: 120000 }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  function start(cb) {
    if (cb) onState = cb;
    if (clients) return;
    clients = []; began = Date.now(); library().then(() => clients.push(...base = URLS.map(u => {
      const c = mqtt.connect(u, { clientId: 'bear_' + uid(), keepalive: 30, reconnectPeriod: 3000, connectTimeout: 10000, clean: true, queueQoSZero: false });
      c.on('connect', () => { for (const t of subs.keys()) c.subscribe(PRE + t); arrived(150); });
      c.on('close', () => onState(online())); c.on('error', () => {});
      c.on('message', (topic, buf) => { if (buf.length <= 4000) take(topic, dec.decode(buf)); });
      return c;
    }))).catch(() => { clients = null; setTimeout(start, 3000); });
  }
  const arrived = ms => { onState(true); setTimeout(() => { for (const s of subs.values()) for (const h of s) h.up && h.up(); }, ms); };
  function take(topic, raw) {
    const s = subs.get(topic.slice(PRE.length)); if (!s) return; const x = join(raw); if (!x || !allow(topic, 200, 1000)) return;
    for (const h of s) h.q = h.q.then(async () => {
      let m; try { m = JSON.parse(h.key ? await unseal(x, h.key) : x); } catch { return; }
      if (m && typeof m === 'object' && s.has(h) && (typeof m.f !== 'string' || allow(topic + ' ' + m.f.slice(0, 12), 20 * s.size, 120 * s.size))) h.fn(m);
    }).catch(e => console.error(e));
  }
  // The relay of our own server speaks like a broker. What it may carry in a month is limited, so it is only used while somebody needs it.
  const relay = (() => {
    const chans = new Map(); let ws = null, wanted = 0, n = 1, beat = 0, slow = 1500;
    const put = o => { try { ws.send(JSON.stringify({ ...o, ref: String(++n) })); } catch { /* closing */ } }, cast = (t, x) => put({ topic: 'realtime:' + t, event: 'broadcast', payload: { type: 'broadcast', event: 'm', payload: { x } }, join_ref: chans.get(t).j });
    const enter = t => { let c = chans.get(t); if (c) return c; c = { ok: false, q: [], j: String(++n) }; chans.set(t, c); try { ws.send(JSON.stringify({ topic: 'realtime:' + t, event: 'phx_join', payload: { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, private: false } }, ref: c.j, join_ref: c.j })); } catch { /* closing */ } return c; };
    const skip = t => t.startsWith(PRE + 'top'), me = {
      connected: false, subscribe(t) { if (!skip(t)) enter(t); }, unsubscribe(t) { if (chans.delete(t)) put({ topic: 'realtime:' + t, event: 'phx_leave', payload: {} }); },
      publish(t, x) { if (skip(t)) return; const c = enter(t); if (c.ok) cast(t, x); else if (c.q.length < 60) c.q.push(x); }
    };
    function open() {
      const w = ws = new WebSocket(HOME.url.replace(/^http/, 'ws') + '/realtime/v1/websocket?vsn=1.0.0&apikey=' + HOME.key);
      w.onopen = () => { if (w !== ws) return w.close(); slow = 1500; me.connected = true; chans.clear(); for (const t of subs.keys()) me.subscribe(PRE + t); clearInterval(beat); beat = setInterval(() => put({ topic: 'phoenix', event: 'heartbeat', payload: {} }), 25000); arrived(400); };
      w.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } const t = String(m.topic).slice(9), c = chans.get(t); if (!c) return;
        if (m.event === 'broadcast') { const x = m.payload?.payload?.x; if (typeof x === 'string' && x.length <= 4000) take(t, x); }
        else if (m.event === 'phx_reply' && m.ref === c.j) { if (m.payload?.status === 'ok') { c.ok = true; for (const x of c.q.splice(0)) cast(t, x); } else { chans.delete(t); setTimeout(() => { if (me.connected && subs.has(t.slice(PRE.length))) enter(t); }, 3000); } }
        else if (m.event === 'phx_close' || m.event === 'phx_error') { chans.delete(t); setTimeout(() => { if (me.connected && subs.has(t.slice(PRE.length))) enter(t); }, 1500); } };
      w.onclose = () => { if (w !== ws) return; ws = null; me.connected = false; clearInterval(beat); onState(online()); if (wanted > Date.now()) setTimeout(() => { if (!ws && wanted > Date.now()) open(); }, slow = Math.min(slow * 2, 30000)); };
    }
    me.want = () => { if (!HOME || !clients) return; wanted = Date.now() + 90000; if (!clients.includes(me)) clients.push(me); if (!ws) open(); };
    me.rest = () => { if (ws && wanted < Date.now()) { const w = ws; ws = null; me.connected = false; clearInterval(beat); chans.clear(); w.close(); onState(online()); } };
    return me;
  })();
  // Signing in at our own server. say() gives what the others may know of me; hear(m) gets what they say, hear({ f, still }) when nothing about them is new.
  function meet(topic, c, say, hear) {
    if (!HOME) return () => 0; const g = at(topic), key = g === topic ? null : rk, k = uid(), known = new Set(); let sent = '', since = null, next = 0, busy = false, bad = 0, turns = 0, gone = false;
    const call = (o, last) => fetch(HOME.url + '/rest/v1/rpc/bear_meet', { method: 'POST', keepalive: !!last, headers: { apikey: HOME.key, 'content-type': 'application/json' }, body: JSON.stringify({ p_g: g, p_c: c, p_k: k, ...o }) });
    async function go() {
      if (busy || gone || Date.now() < next) return; busy = true; next = Date.now() + (++turns < 5 ? 2000 : 9000);
      try {
        const mask = base.reduce((a, b, i) => a | (b.connected ? 1 << i : 0), 0), b = mask || (Date.now() - began < 8000 ? 128 : 0); if (!b) relay.want();
        const s = JSON.stringify(say()), r = await call({ p_b: b, p_m: s === sent ? null : key ? await seal(s, key) : s, p_since: since }), a = await r.json(); if (!r.ok || !Array.isArray(a.l)) throw Error('meet');
        bad = 0; sent = a.in ? s : ''; since = a.t; if (!a.in) next = Date.now() + 1500; let lone = false; const now = new Set();
        for (const p of a.l) {
          now.add(p.c); if (!(p.b & 128) && !(b & 128) && !(p.b & b)) lone = true;
          if (typeof p.m === 'string') { let m; try { m = JSON.parse(key ? await unseal(p.m, key) : p.m); } catch { continue; } if (m && typeof m === 'object' && m.f === p.c) { known.add(p.c); hear(m); } } else if (known.has(p.c)) hear({ f: p.c, still: 1 }); else since = null;
        }
        for (const p of known) if (!now.has(p)) known.delete(p); if (lone) relay.want(); else relay.rest();
      } catch { bad++; next = Date.now() + Math.min(60000, 5000 * 2 ** bad); } finally { busy = false; }
    }
    tick(go); addEventListener('pagehide', () => { gone = true; call({ p_b: 0, p_m: null, p_bye: true }, true).catch(() => 0); }); addEventListener('pageshow', e => { if (e.persisted) { gone = false; sent = ''; since = null; next = 0; } });
    go(); return () => { next = Math.min(next, Date.now() + 300); };
  }
  // What speaks with the brokers is large, and nobody needs it to see the first page: it comes when it is asked for, or as soon as the page stands.
  let lib = null; const library = () => window.mqtt ? Promise.resolve() : lib ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'mqtt.min.js?v=b088a7f904'; s.onload = ok; s.onerror = () => { lib = null; s.remove(); no(new Error('mqtt')); }; document.head.append(s); });
  // up() runs whenever a broker (re)connects: the moment to say hello again.
  function on(topic, fn, key, up) {
    if (at(topic) !== topic) { topic = at(topic); key ||= rk; } const h = { fn, key, up, q: Promise.resolve() };
    if (!subs.has(topic)) { subs.set(topic, new Set()); for (const c of clients || []) if (c.connected) c.subscribe(PRE + topic); }
    subs.get(topic).add(h);
    return () => { const s = subs.get(topic); if (!s) return; s.delete(h); if (!s.size) { subs.delete(topic); for (const c of clients || []) if (c.connected) c.unsubscribe(PRE + topic); } };
  }
  async function blast(topic, i, body, retain = false) {
    if (enc.encode(body).length > 3800) body = body.replace(/[^\x00-\x7f]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')); // Thai letters are three bytes each
    const n = Math.max(1, Math.ceil(body.length / PART)); retain &&= n === 1;
    for (let k = 0; k < n; k++) { fresh(i + k); for (const c of clients || []) if (c.connected) c.publish(PRE + topic, `${i}|${k}|${n}|${body.slice(k * PART, (k + 1) * PART)}`, { retain }); if (n > 3) await new Promise(r => setTimeout(r, 50)); }
  }
  function pub(topic, obj, key) {
    if (at(topic) !== topic) { topic = at(topic); key ||= rk; } const i = uid(), text = JSON.stringify(obj);
    if (!key) { blast(topic, i, text); return Promise.resolve(); }
    return out = out.then(async () => { blast(topic, i, await seal(text, key)); }).catch(() => {});
  }
  // The broker keeps the last one of these for those who come later. One part only.
  function keep(topic, obj) { const s = JSON.stringify(obj); blast(topic, uid(), s, s.length <= PART); }
  // A worker's timer keeps running while the tab is in the background.
  const ticks = new Set();
  try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),2000)'], { type: 'text/javascript' }))); w.onmessage = () => ticks.forEach(f => f()); }
  catch { setInterval(() => ticks.forEach(f => f()), 2000); }
  const tick = f => { ticks.add(f); return () => ticks.delete(f); };
  // Whoever is quicker than the connection waits for it, a few seconds at most; if no broker answers soon, our own server is asked too.
  async function ready(ms = 9000) { const t = Date.now(); while (!online() && Date.now() - t < ms) { if (Date.now() - t > 2500) relay.want(); await new Promise(r => setTimeout(r, 120)); } return online(); }
  return { library, start, realm, online, ready, on, pub, keep, meet, relay, seal, unseal, makeKey, tick };
})();
