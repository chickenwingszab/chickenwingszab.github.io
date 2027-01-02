// Written by server/rules.py from pets.js, frames.js, race.js and ops.js: change those, not this.
/* eslint-disable */
// deno-lint-ignore-file
const module = undefined;
// The pets: dogs, cats, rabbits and birds that come out of eggs. What there is, how one grows and gets hungry, and how each is drawn (from the pictures in pet/).
// A pet's number is its kind times ten plus 1 to 8: 1 to 3 common, 4 and 5 in between, 6 and 7 rare, 8 very rare. Only the very rare ones shine.
const Pets = (() => {
  const MIN = 6e4, KIND = ['สุนัข', 'แมว', 'กระต่าย', 'นก'], TIER = ['ทั่วไป', 'ปานกลาง', 'หายาก', 'หายากมาก'], ODDS = [74, 20, 5, 1], SURE = 88, GEM = 20, COST = 50, SELL = 20, MOST = 100, WALK = 5, GROW = 10, TOP = 15;
  const NAMES = [
    ['ชิบะ', 'บีเกิล', 'พุดเดิ้ล', 'ฮัสกี้', 'คอร์กี้', 'ปอมขาว', 'ดัลเมเชียน', 'สุนัขเทพสุริยัน'],
    ['แมวส้ม', 'แมวดำ', 'แมวลายเสือเทา', 'แมวสามสี', 'วิเชียรมาศ', 'เปอร์เซียขาว', 'แมวหูพับ', 'แมวเทพจันทรา'],
    ['กระต่ายขาว', 'กระต่ายน้ำตาล', 'กระต่ายเทา', 'กระต่ายหูตก', 'กระต่ายดัตช์', 'กระต่ายแองโกร่า', 'กระต่ายซากุระ', 'กระต่ายเทพดารา'],
    ['นกกระจอก', 'นกแก้วเขียว', 'นกฟ้า', 'นกคอกคาเทล', 'เลิฟเบิร์ด', 'นกฮูกหิมะ', 'นกซากุระ', 'นกฟีนิกซ์รุ้ง']];
  const list = NAMES.flatMap((l, k) => l.map((_, i) => k * 10 + i + 1)), kind = id => Math.floor(id / 10), nth = id => id % 10 - 1, of = id => [0, 0, 0, 1, 1, 2, 2, 3][nth(id)], name = id => NAMES[kind(id)][nth(id)], has = id => list.includes(id);

  /* ---------- growing ---------- */
  // Each level asks for more: five in about a day of good care, fifteen in about ten.
  const NEED = [60, 100, 140, 180, 250, 300, 350, 400, 450, 500, 550, 600, 650, 700], FULL = NEED.reduce((a, b) => a + b, 0), HATCH = 30 * MIN;
  const level = x => { let l = 1; for (const n of NEED) { if (x < n) return [l, x, n]; x -= n; l++; } return [TOP, 1, 1]; }, lv = p => p.e ? 0 : level(p.x)[0], stage = l => l < 1 ? 0 : l < WALK ? 1 : l < GROW ? 2 : l < TOP ? 3 : 4, STAGE = ['ไข่', 'วัยอ่อน', 'วัยซน', 'กำลังโต', 'โตเต็มวัย'];
  // What it needs, and in how many hours each runs empty. Every point given back is a point of experience.
  const CARE = [['f', 'ให้ข้าว', 'อิ่ม', 10, 35], ['w', 'ให้น้ำ', 'น้ำ', 8, 35], ['j', 'เล่นด้วย', 'ความสุข', 12, 25], ['b', 'อาบน้ำ', 'ความสะอาด', 24, 50]];
  const now = (p, k, t) => { const c = CARE.find(c => c[0] === k); return Math.max(0, Math.min(100, p[k] - Math.max(0, t - p.t) / 36e5 / c[3] * 100)); }, all = (p, t) => CARE.map(c => now(p, c[0], t)), sad = (p, t) => !p.e && all(p, t).some(v => v < 25), strike = (p, t) => !p.e && (now(p, 'f', t) <= 0 || now(p, 'w', t) <= 0);
  function settle(p, t) { const v = all(p, t); CARE.forEach((c, i) => p[c[0]] = Math.round(v[i] * 100) / 100); p.t = t; }
  // An egg is only its rarity (r) and when it hatches (e): which animal it is, is drawn as it hatches, so nobody can know before. (k: eggs from the first version knew.)
  const fresh = t => ({ n: '', x: 0, e: 0, f: 40, w: 40, j: 40, b: 60, t }), uid = () => 'e' + Array.from(crypto.getRandomValues(new Uint8Array(6)), v => v.toString(16).padStart(2, '0')).join('');
  function care(p, k, t) { if (p.e) return null; const c = CARE.find(c => c[0] === k), v = now(p, k, t); if (v > 92) return null; const was = lv(p); settle(p, t); p[k] = Math.min(100, p[k] + c[4]); const got = Math.round(p[k] - v); p.x = Math.min(FULL, p.x + got); return { got, was, lv: lv(p) }; }
  const warm = (g, t) => { if (g) g.e = Math.max(t, g.e - MIN); }, eggs = s => Object.keys(s.g).length;
  // s the purse, u the egg's name in s.pet.g
  function hatch(s, u, t, rnd = Math.random) { const g = s.pet.g[u]; if (!g || g.e > t) return null; const l = list.filter(i => of(i) === g.r), id = g.k || l[Math.floor(rnd() * l.length)], isNew = !s.pet.p[id]; delete s.pet.g[u]; if (isNew) s.pet.p[id] = fresh(t); else s.gem += GEM; return { id, isNew, gem: isNew ? 0 : GEM }; }
  function sell(s, u) { if (!s.pet.g[u]) return 0; delete s.pet.g[u]; s.gem += SELL; return SELL; }
  const text = s => typeof s === 'string' ? s.replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ').trim().slice(0, 14) : '', num = (v, hi, d) => Number.isFinite(v) && v >= 0 && v <= hi ? v : d;
  function clean(s) {
    const o = { on: 0, p: {}, g: {} }, far = Date.now() + HATCH; for (const id of list) { const q = s?.p?.[id]; if (!q || typeof q !== 'object') continue; if (q.e > 0) { o.g['k' + id] = { r: of(id), e: Math.min(num(q.e, 1e14, far), far), k: id }; continue; } o.p[id] = { n: text(q.n), x: Math.floor(num(q.x, FULL, 0)), e: 0, f: num(q.f, 100, 50), w: num(q.w, 100, 50), j: num(q.j, 100, 50), b: num(q.b, 100, 50), t: Math.min(num(q.t, 1e14, Date.now()), Date.now()) }; }
    if (s?.g && typeof s.g === 'object') for (const [u, q] of Object.entries(s.g).slice(0, MOST * 3)) if (/^(e[0-9a-f]{12}|k\d\d?)$/.test(u) && q && [0, 1, 2, 3].includes(q.r)) o.g[u] = { r: q.r, e: Math.min(num(q.e, 1e14, far) || 1, far), ...(has(q.k) && of(q.k) === q.r ? { k: q.k } : {}) };
    if (o.p[s?.on] && lv(o.p[s.on]) >= WALK) o.on = +s.on; return o;
  }
  // Eggs out of the gacha: s is the purse (tk, gem, hp = tries since the last very rare one, pet).
  function pull(s, n, t = Date.now(), rnd = Math.random) {
    if (s.tk < n * COST || eggs(s.pet) + n > MOST) return null; s.tk -= n * COST; return Array.from({ length: n }, () => { let x = rnd() * 100, r = [3, 2, 1].find(k => (x -= ODDS[k]) < 0) || 0; if (++s.hp >= SURE) r = 3; if (r === 3) s.hp = 0; const u = uid(); s.pet.g[u] = { r, e: t + HATCH }; return { u, r }; });
  }
  // Two devices: nothing that was hatched is ever lost, what both gave is added up, the later one says how hungry it is. An egg that one of them no longer has was hatched or sold there.
  function merge(b, m, t) {
    const old = q => !q || !q.g, raw = [b, m, t], [cb, cm, ct] = raw.map(clean), o = { on: 0, p: {}, g: {} }, B = cb.p, M = cm.p, T = ct.p; for (const id of new Set([...Object.keys(M), ...Object.keys(T), ...Object.keys(B)])) { const x = M[id], y = T[id], z = B[id]; if (!x || !y) { o.p[id] = x || y || z; continue; } const l = x.t > y.t ? x : y; o.p[id] = { ...l, n: z && z.n === x.n ? y.n : x.n || y.n, x: Math.min(FULL, Math.max(x.x, y.x, x.x + y.x - (z ? z.x : Math.min(x.x, y.x)))) }; }
    const side = (c, q) => old(q) ? { ...cb.g, ...c.g } : c.g, G = side(cm, m), H = side(ct, t); for (const u of new Set([...Object.keys(G), ...Object.keys(H)])) { const x = G[u], y = H[u]; if (x && y) o.g[u] = { ...x, e: Math.min(x.e, y.e) }; else if (!cb.g[u] && !(x || y).k) o.g[u] = x || y; else if (!cb.g[u] && !o.p[(x || y).k]) o.g[u] = x || y; }
    o.on = cb.on === cm.on ? ct.on : cm.on; if (!o.p[o.on]) o.on = 0; return o;
  }
  // The one that walks along, as it is told to others: [number, level, name]
  const tag = v => Array.isArray(v) && has(v[0]) && Number.isInteger(v[1]) && v[1] >= WALK && v[1] <= TOP ? [v[0], v[1], text(v[2])] : null;
  const walker = (s, t = Date.now()) => { const p = s.p[s.on]; return p && lv(p) >= WALK && !strike(p, t) ? [s.on, lv(p), p.n || name(s.on)] : null; };

  /* ---------- drawing ---------- */
  // Every pet is a small model with real fur, photographed in 15 poses at each of its four ages (pet/<number>-<age>.webp, 4 by 4, 288 px each, 320 from the third age on).
  // In a sheet: 0 eyes open, 1 shut, 2 mouth half open, 3 smiling a little, 4 smiling, 5 sad, 6 asleep, 7-14 one round of steps.
  const TAU = Math.PI * 2, SCALE = id => kind(id) === 2 ? id === 24 ? [1.85, .76, 0] : [1.95, .86, 0] : kind(id) === 3 ? [1.55, .55, -.03] : [1.74, .7, 0], SIZE = [0, .7, .85, .9, .95], WIDE = [0, 1, 1, 1.1, 1.27];
  const files = new Map(), load = f => { let i = files.get(f); if (!i) { i = new Image(); i.decoding = 'async'; i.onerror = () => setTimeout(() => files.delete(f), 5000); i.src = mark(`pet/${f}.webp`); files.set(f, i); } return i.complete && i.naturalWidth ? i : null; };
  const star4 = (x, a, b, r) => { x.beginPath(); x.moveTo(a, b - r); x.quadraticCurveTo(a, b, a + r, b); x.quadraticCurveTo(a, b, a, b + r); x.quadraticCurveTo(a, b, a - r, b); x.quadraticCurveTo(a, b, a, b - r); x.fill(); }, oval = (x, a, b, r, q) => { x.beginPath(); x.ellipse(a, b, r, q, 0, 0, TAU); };
  // How wide the picture of a pet is, where the middle of its head is above its feet, how big the head is, and how far one round of steps takes it.
  const wide = (id, st) => SCALE(id)[0] * WIDE[st] * SIZE[st] * 150, head = (id, st) => { const d = wide(id, st), k = kind(id); return [d * .14, d * [0, .48, .51, .55, .54][st] * (k > 1 ? .87 : 1), d * .2]; }, stride = st => [0, 48, 66, 88, 108][st];
  // Faces do not jump: for somebody that is drawn again and again (o.who) the mouth opens and closes and the eyes shut a little at a time.
  const faces = new WeakMap(), to = (v, w, s) => v < w ? Math.min(w, v + s) : Math.max(w, v - s);
  function face(o, mood, t) {
    const goal = { h: mood === 'happy' ? 1 : 0, e: mood === 'eat' ? 1 : 0, s: mood === 'sad' ? 1 : 0, z: mood === 'sleep' ? 1 : 0, b: o.blink && !mood ? 1 : 0 }; if (!o.who) return goal; let f = faces.get(o.who); if (!f) faces.set(o.who, f = { ...goal, t }); const dt = Math.max(0, Math.min(.1, t - f.t)); f.t = t; for (const [k, s] of [['h', .3], ['e', .25], ['s', .35], ['z', .5], ['b', .07]]) f[k] = to(f[k], goal[k], dt / s); return f;
  }
  // id, st = 1 baby, 2 young, 3 growing, 4 grown; o: t time, walk 0..1, step, mood '' | happy | sad | eat | sleep, blink, who. The feet stand on 0,0; a grown one is about 230 high and looks to the right.
  function draw(x, id, st, o = {}) {
    if (!has(id)) return; const { t = 0, walk = 0, step = t * 9, mood = '' } = o, z = SIZE[st], k = kind(id), going = walk > .22, hop = k > 1 ? 1 : .18, up = walk * Math.abs(Math.sin(step)) * 13 * hop, top = of(id) === 3 && !o.plain, img = load(`${id}-${st}`), breath = going ? 0 : Math.sin(t * 2.2) * .011, f = face(o, mood, t), body = [0, 1, 1, 1.1, 1.2][st];
    x.save(); x.scale(z, z); x.fillStyle = 'rgba(20,10,40,.24)'; oval(x, -4, -3, (k === 3 ? 48 : 74) * body * (1 - up / 110), (k === 3 ? 12 : 17) * body); x.fill(); if (top) glow(x, id, t, false);
    if (img) {
      let show = [[going ? 7 + Math.floor((step / TAU * 8 % 8 + 8) % 8) : 0, 1]]; const add = (n, a) => { if (a > .97) show = [[n, 1]]; else if (a > .03) show.push([n, a]); };
      if (!going) { const chew = f.e * (.5 - .5 * Math.cos(t * 9)); add(5, f.s); add(2, chew); add(3, Math.min(1, f.h * 2)); add(4, f.h * 2 - 1); add(1, f.b); add(6, f.z); }
      const [s, cz, cx] = SCALE(id), d = s * 150 * WIDE[st], F = img.naturalWidth / 4, a = x.globalAlpha; x.translate(0, -up); x.rotate(f.e * (.05 + Math.sin(t * 9) * .02)); x.scale(1 - breath * .5, 1 + breath); x.imageSmoothingQuality = 'high'; for (const [n, v] of show) { x.globalAlpha = a * v; x.drawImage(img, n % 4 * F, Math.floor(n / 4) * F, F, F, -d / 2 + cx * 150, -d / 2 - cz * WIDE[st] * 148, d, d); } x.globalAlpha = a;
    } x.restore(); if (top) { x.save(); x.scale(z * body, z * body); glow(x, id, t, true); x.restore(); }
  }
  // Only the very rare: light behind it, glitter around it.
  function glow(x, id, t, front) {
    const c = [['#fff3a8', '#ffb52e'], ['#d9c8ff', '#8a5cff'], ['#d4faff', '#4fc3ff'], ['#ffd0f0', '#ff8a4a']][kind(id)]; x.save();
    if (!front) { x.globalCompositeOperation = 'lighter'; const r = 165 + Math.sin(t * 2) * 8, g = x.createRadialGradient(0, -95, 10, 0, -95, r); g.addColorStop(0, c[1] + '99'); g.addColorStop(.5, c[1] + '48'); g.addColorStop(1, c[1] + '00'); x.fillStyle = g; x.fillRect(-r, -95 - r, r * 2, r * 2); }
    for (let i = front ? 0 : 7; i < (front ? 7 : 15); i++) { const u = (t * (.22 + i % 3 * .06) + i * .37) % 1, a = i * 2.4 + t * .5, r = 78 + i % 4 * 15, k = Math.sin(u * Math.PI); x.globalAlpha = k; x.fillStyle = i % 3 ? c[0] : '#fff'; star4(x, Math.cos(a) * r, -30 - u * 150 + Math.sin(a) * 16, 5 + 10 * k * (i % 2 ? 1 : .6)); }
    x.restore();
  }
  // The egg: its colour tells the rarity r, nothing tells the animal. k: how far it is, 0 to 1 (cracks from .6); shake: turned a little
  function egg(x, r, { t = 0, k = 0, shake = 0 } = {}) {
    const top = r === 3, img = load('g' + r), d = 1.34 * 142; x.save(); x.lineJoin = x.lineCap = 'round'; x.fillStyle = 'rgba(20,10,40,.26)'; oval(x, 0, -2, 52, 12); x.fill(); if (top) glow(x, 8, t, false); x.rotate(shake); if (img) x.drawImage(img, -d / 2, -d / 2 - .55 * 140, d, d);
    if (k > .6) for (const [c, w, o] of [['rgba(255,255,255,.75)', 2.5, 2], ['#5b3a2e', 3, 0]]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); const P = [[-50, -72], [-36, -86], [-22, -68], [-6, -92], [10, -70], [26, -88], [38, -68], [51, -78]], n = Math.ceil((k - .6) / .4 * 7) + 1; P.slice(0, n).forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a, b + o)); x.stroke(); } x.restore(); if (top) glow(x, 8, t, true);
  }
  // Still pictures: of a pet at an age, of an egg by its rarity
  const still = f => { const i = new Image(); i.alt = ''; i.loading = 'lazy'; i.decoding = 'async'; i.src = mark(`pet/${f}.webp`); return i; }, pic = (id, st = 4) => still(`t${id}-${st}`), eggPic = r => still('g' + r);
  return { list, KIND, TIER, ODDS, SURE, GEM, WALK, GROW, TOP, wide, head, stride, STAGE, CARE, NEED, FULL, HATCH, has, kind, of, name, level, lv, stage, now, all, sad, strike, care, warm, hatch, fresh, text, clean, pull, merge, tag, walker, draw, egg, eggPic, pic, load, COST, SELL, MOST, eggs, sell };
})();

// Picture frames, the gacha that gives them out, and levels. Drawing and rules only; game.js has the screens.
const Frames = (() => {
  const R = n => Math.round(n * 10) / 10;
  const g = (x, y, s, k = 1, turn = 0) => `<g transform="translate(${x} ${y})${turn ? ` rotate(${turn})` : ''}${k !== 1 ? ` scale(${k})` : ''}">${s}</g>`;
  const spin = (n, s, from = 0) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${R(from + i * 360 / n)})">${s}</g>`).join('');
  const box = (c, w, i = 20, r = 7, more = '') => `<rect x="${i}" y="${i}" width="${120 - 2 * i}" height="${120 - 2 * i}" rx="${r}" fill="none" stroke="${c}" stroke-width="${w}" ${more}/>`;
  const grad = (...cs) => `<linearGradient id="g" x1="0" y1="0" x2="1" y2="1">${cs.map((c, i) => `<stop offset="${R(i / (cs.length - 1) * 100) / 100}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  // Light without a blur filter, so that many frames can be on screen.
  const glow = c => `<g class="glow">${[20, 14, 9].map((w, i) => box(c, w, 19, 9, `opacity="${[.16, .25, .4][i]}"`)).join('')}</g>`;
  const spark = (x, y, r, i, c = '#fff') => g(x, y, `<path class="tw" style="animation-delay:-${R(i * .47 % 2.2)}s" d="M0-${r}Q${R(r * .12)}-${R(r * .12)} ${r} 0 ${R(r * .12)} ${R(r * .12)} 0 ${r}-${R(r * .12)} ${R(r * .12)}-${r} 0-${R(r * .12)}-${R(r * .12)} 0-${r}z" fill="${c}"/>`);
  const SPOTS = [[36, 13, 6], [105, 45, 6], [80, 107, 6], [14, 74, 6], [62, 19, 4.5], [101, 84, 4.5], [40, 102, 4.5], [18, 44, 4.5], [88, 14, 4], [110, 66, 4], [58, 111, 4], [10, 58, 4], [48, 9, 3.5], [112, 100, 3.5], [24, 112, 3.5], [8, 30, 3.5]];

  /* ----- things on the frames ----- */
  const leaf = (c, d = '#2f6b3c') => `<path d="M0 0Q-6-7 0-15 6-7 0 0z" fill="${c}" stroke="${d}" stroke-width=".8"/><path d="M0-2V-12" stroke="${d}" stroke-width=".7"/>`;
  const lily = spin(3, '<path d="M0 0C-8-6-5-15 0-19 5-15 8-6 0 0z" fill="#f3ead6" stroke="#c9a45c" stroke-width=".8"/>', 60) + spin(3, '<path d="M0 0C-7-6-5-14 0-18 5-14 7-6 0 0z" fill="#fff" stroke="#d9bd84" stroke-width=".8"/><path d="M0-3V-13" stroke="#e6d3a4" stroke-width=".8"/>') + spin(5, '<path d="M0 0V-6" stroke="#e0a83a" stroke-width=".9"/><circle cy="-6.500" r="1.300" fill="#ffb72e"/>', 20);
  const sakura = (a = '#ffd3e6', b = '#ff7fb5') => spin(5, `<path d="M0 0C-8-4-7-12-2.500-13.500L0-11 2.500-13.500C7-12 8-4 0 0z" fill="${a}" stroke="${b}" stroke-width="1"/>`) + spin(5, `<path d="M0 0V-5" stroke="${b}" stroke-width=".9"/>`, 36) + `<circle r="2" fill="${b}"/>`;
  const rose = g(-9, 6, leaf('#3f7d45', '#1f4a2a'), .9, -110) + g(8, 8, leaf('#3f7d45', '#1f4a2a'), .9, 120) + '<circle r="11" fill="#a3101f"/>' + spin(5, '<path d="M-8-5Q0-15 8-5 4 2 0 1-4 2-8-5z" fill="#d3202f" stroke="#7d0b17" stroke-width=".9"/>') + '<circle r="5.500" fill="#ef4452" stroke="#7d0b17" stroke-width=".9"/><path d="M-3 1Q-2-4 2-3 5 0 1 2-2 2-1-1" fill="none" stroke="#7d0b17" stroke-width="1.100"/>';
  const moon = c => `<path d="M6-17A17 17 0 1 0 17 6 14 14 0 1 1 6-17z" fill="${c}" stroke="#fff" stroke-width="1"/>`;
  const jelly = '<g class="glow"><path d="M-6 0q-3 7 0 12M-2 0q3 8 0 15M2 0q-3 8 1 14M6 0q3 6 0 11" fill="none" stroke="#a9ecff" stroke-width="1.500" stroke-linecap="round"/></g><path d="M-11 1C-11-14 11-14 11 1Q8 4 5.500 1 3 4 0 1-3 4-5.500 1-8 4-11 1z" fill="#6fd0ff" stroke="#e3fbff" stroke-width="1.200"/><path d="M-6-4q2-5 6-5" stroke="#fff" stroke-width="1.600" fill="none" stroke-linecap="round"/>';
  const crystal = c => `<path d="M-9 6-12-6-7-12-3-4-1-18 4-20 6-5 11-10 13-2 9 6z" fill="${c}" stroke="#fff" stroke-width="1" stroke-linejoin="round" opacity=".95"/><path d="M-3-4-2 6M4-20 3 6M11-10 7 6" stroke="#fff" stroke-width=".7" opacity=".7"/>`;
  const wing = '<path d="M0 4C2-12 14-20 28-22 26-17 23-14 20-12c3 0 5 0 6-1-2 4-5 6-8 7 2 0 3 1 5 0-3 4-6 5-9 5 1 1 2 1 3 1C12 5 4 8 0 4z" fill="#fff" stroke="#9fb4d6" stroke-width="1.100" stroke-linejoin="round"/><path d="M5 0Q12-11 20-14M8 1q6-6 10-7" fill="none" stroke="#c3d0e8" stroke-width="1"/>';
  const lantern = '<path d="M0-18V-12" stroke="#8a5a20" stroke-width="1.500"/><circle class="glow" r="15" fill="#ffb84d" opacity=".35"/><path d="M-7-10H7L5-13H-5zM-6 9H6L4 12H-4z" fill="#8a5a20"/><rect x="-7.500" y="-10" width="15" height="19" rx="3" fill="#ffd36b" stroke="#8a5a20" stroke-width="1.500"/><path d="M-2.500-10V9M2.500-10V9" stroke="#c98a2e" stroke-width=".9"/><ellipse class="tw" rx="2.500" ry="4.500" fill="#fffbe0"/>';
  const fox = '<path d="M-12-6-11-17-4-11H4L11-17 12-6Q12 5 0 12-12 5-12-6z" fill="#fff" stroke="#b3202e" stroke-width="1.200" stroke-linejoin="round"/><path d="M-10-8-9.500-13-6-10zM10-8 9.500-13 6-10z" fill="#e0344a"/><path d="M-8-1q3-3 6 0M8-1q-3-3-6 0" fill="none" stroke="#333b66" stroke-width="1.500" stroke-linecap="round"/><path d="M0-10V-5M-2.500-8 0-5 2.500-8M-10 2l5 1M10 2 5 3" stroke="#e0344a" stroke-width="1.300" fill="none" stroke-linecap="round"/><path d="M-1.500 5h3L0 7z" fill="#333b66"/>';
  const sunflower = spin(12, '<path d="M0-4C-4-7-3-12 0-14 3-12 4-7 0-4z" fill="#ffc62e" stroke="#d98a00" stroke-width=".8"/>') + '<circle r="5.800" fill="#7a4a1e" stroke="#4d2c0e" stroke-width="1"/>' + spin(6, '<circle cy="-3" r=".9" fill="#c98a3e"/>');
  const cloud = '<g fill="#fff" stroke="#b9d4f2" stroke-width="1"><circle cx="-10" cy="2" r="7"/><circle cx="10" cy="2" r="7"/><circle cy="-3" r="10"/></g><path d="M-14 3Q0 12 14 3L10 8H-10z" fill="#fff"/>';
  const bear = '<g stroke="#9cc0df" stroke-width="1"><circle cx="-8" cy="-8" r="4.500" fill="#fff"/><circle cx="8" cy="-8" r="4.500" fill="#fff"/><ellipse rx="12" ry="10.500" fill="#fff"/></g><circle cx="-8" cy="-8" r="2" fill="#ffc3d9"/><circle cx="8" cy="-8" r="2" fill="#ffc3d9"/><path d="M-6-1q1.500-2 3 0M3-1q1.500-2 3 0" stroke="#333b66" stroke-width="1.300" fill="none" stroke-linecap="round"/><ellipse cy="2.500" rx="2" ry="1.500" fill="#333b66"/><circle cx="-7.500" cy="3" r="1.800" fill="#ffb3cd"/><circle cx="7.500" cy="3" r="1.800" fill="#ffb3cd"/>';
  const bow = (a, b) => `<path d="M-2 2-9 15-4 13-2 17 1 3zM2 2 9 15 4 13 2 17-1 3z" fill="${a}" stroke="${b}" stroke-width="1"/><path d="M0 0C-6-10-18-10-16 0S-6 9 0 0C6-10 18-10 16 0S6 9 0 0z" fill="${a}" stroke="${b}" stroke-width="1.200"/><circle r="3.500" fill="#fff" stroke="${b}" stroke-width="1"/>`;
  const flake = (c = '#fff') => `<g stroke="${c}" stroke-width="1.500" stroke-linecap="round" fill="none">${spin(6, '<path d="M0 0V-9M-2.500-8 0-5.500 2.500-8"/>')}</g>`;
  const daisy = spin(8, '<ellipse cy="-6.500" rx="2.800" ry="4.800" fill="#fff" stroke="#c9cfae" stroke-width=".7"/>') + '<circle r="3.400" fill="#ffc62e" stroke="#e09a00" stroke-width=".7"/>';
  const paw = '<g fill="#ffb3a7" stroke="#e98676" stroke-width=".8"><path d="M0 0C6 0 9 5 7 8.500 5 11 3 9 0 9S-5 11-7 8.500C-9 5-6 0 0 0z"/><ellipse cx="-8" cy="-1" rx="2.600" ry="3.600"/><ellipse cx="8" cy="-1" rx="2.600" ry="3.600"/><ellipse cx="-3" cy="-5" rx="2.600" ry="3.800"/><ellipse cx="3" cy="-5" rx="2.600" ry="3.800"/></g>';
  const bubble = r => `<circle r="${r}" fill="#8fe0ff" fill-opacity=".45" stroke="#dff8ff" stroke-width="1.200"/><path d="M-${R(r * .55)}-${R(r * .15)}Q-${R(r * .5)}-${R(r * .6)}-${R(r * .1)}-${R(r * .62)}" stroke="#fff" stroke-width="1.700" fill="none" stroke-linecap="round"/>`;
  const star = (r, c = '#ffe27a') => `<path d="M${Array.from({ length: 10 }, (_, i) => { const t = (i * 36 - 90) * Math.PI / 180, q = i % 2 ? r * .46 : r; return R(q * Math.cos(t)) + ' ' + R(q * Math.sin(t)); }).join('L')}z" fill="${c}" stroke="#fff" stroke-width=".7"/>`;
  const vine = (c, w = 2) => `<path d="M20 100Q12 88 20 76T20 52 20 28Q22 18 34 20T58 20 82 20 100 26Q108 38 100 48T100 72 100 94Q98 103 86 100T62 100 38 100 20 100z" fill="none" stroke="${c}" stroke-width="${w}"/>`;
  const base = (dark, a, b, c = a) => grad(a, b, c) + box(dark, 6.5) + box('url(#g)', 4.2);

  // Each: level (4 Mythic, 3 Legend, 2 Epic, 1 Rare, 0 Normal), name, light, colour of the sparkles, drawing.
  const list = [
    [3, 'จันทราราชา', '#ffb52e', '#fff3b8', base('#8a5a10', '#fff1b8', '#e0a02a', '#ffe58a') + box('#fff6d0', 1, 24, 4) + '<path d="M16 26C2 44 26 58 13 78S20 104 12 112M104 24C118 42 94 56 107 76S100 102 109 111" fill="none" stroke="#fff" stroke-width="4" opacity=".75" stroke-linecap="round"/><path d="M34 22q8 20 20 0M54 22q7 13 16 0" fill="none" stroke="#ffd76a" stroke-width="1.200" stroke-dasharray="1.500 1.500"/><g class="tw"><path d="M40 32v7M66 26v7" stroke="#ffe9a8" stroke-width=".8"/><path d="M40 39l2.500 5-2.500 5-2.500-5zM66 33l2.500 5-2.500 5-2.500-5z" fill="#e6f3ff" stroke="#fff" stroke-width=".6"/></g>' + g(98, 24, moon('#ffd257'), .95, 8) + g(10, 24, leaf('#4d7a4a'), 1, -70) + g(36, 12, leaf('#4d7a4a'), 1, 50) + g(20, 21, lily, .95, -15) + g(17, 97, lily, .95, 30) + g(33, 105, lily, .55, 10) + g(60, 104, spin(5, '<path d="M0 0C-6-4-4-10 0-13 4-10 6-4 0 0z" fill="#ffe9a0" stroke="#d99a1e" stroke-width=".8"/>', -72), .9) + g(100, 98, spin(6, '<path d="M0 0C-6-4-4-10 0-13 4-10 6-4 0 0z" fill="#fff3c4" stroke="#d99a1e" stroke-width=".8"/>') + '<circle r="2.500" fill="#ffb72e"/>', .95)],
    [2, 'ซากุระราตรี', '#ff6fae', '#fff', base('#8f3a63', '#ffd3e6', '#ff8dbd', '#ffe9f3') + vine('#b0587f', 1.5) + g(100, 19, sakura(), 1) + g(84, 15, sakura('#ffe9f3'), .65, 20) + g(106, 36, sakura('#ffe9f3'), .6, 40) + g(18, 98, sakura(), 1.1, 15) + g(36, 105, sakura('#ffe9f3'), .7) + g(14, 78, sakura('#ffb8d6'), .6, 30) + g(19, 20, sakura('#ffb8d6'), .55, 10) + g(101, 100, sakura('#ffb8d6'), .5)],
    [2, 'ฝันใต้แสงจันทร์', '#8f5cff', '#fff3b8', base('#3d2a8c', '#c9a9ff', '#7a5cff', '#e6d6ff') + g(100, 21, moon('#ffe27a'), .85, 10) + g(30, 19, star(5)) + g(50, 21, star(3)) + g(19, 40, star(3.500)) + g(20, 98, cloud, .95).replace(/#fff"/g, '#c7adff"') + g(38, 104, cloud, .6).replace(/#fff"/g, '#e0d0ff"') + g(98, 101, cloud, .7).replace(/#fff"/g, '#b79aff"')],
    [2, 'กุหลาบเที่ยงคืน', '#ff2f48', '#ffd9a0', base('#3d1414', '#d9a05c', '#7a4420', '#e8bb7a') + vine('#6b4a20', 1.8) + [[40, 19, 60], [66, 21, 110], [20, 50, 20], [100, 62, 190], [80, 101, 250], [101, 82, 160]].map(([x, y, a]) => g(x, y, leaf('#4f8a4c', '#234d2b'), .65, a)).join('') + g(99, 20, rose, 1.05) + g(20, 99, rose, 1.15, 40) + g(39, 106, rose, .6, 80)],
    [2, 'แมงกะพรุนเรืองแสง', '#2fa8ff', '#c9f6ff', base('#14508f', '#a9ecff', '#3d9dff', '#d6f7ff') + vine('#6fd0ff', 1.2) + g(99, 22, jelly, 1.05, 12) + g(20, 100, crystal('#9d8bff'), 1.05) + g(38, 105, crystal('#5cc8ff'), .65, 14) + g(101, 101, crystal('#7fb0ff'), .6) + g(19, 24, bubble(4)) + g(28, 16, bubble(2.500)) + g(13, 66, bubble(3))],
    [1, 'ปีกเทวดา', '#a9c8ff', '#fff', base('#7587a8', '#fff', '#b8c7e0', '#fff') + g(98, 26, wing, .85, 4) + g(22, 26, `<g transform="scale(-1 1)">${wing}</g>`, .85, -4) + g(21, 99, sakura('#fff', '#a9b8d6'), .85) + g(99, 99, sakura('#fff', '#a9b8d6'), .85)],
    [1, 'โคมทองคำ', '#ff9d2e', '#ffe9a8', base('#5c3a10', '#e8b45c', '#a06a24', '#ffd98a') + g(97, 28, lantern, .95) + g(22, 94, lantern, 1.05) + g(20, 20, star(4)) + g(100, 100, star(4))],
    [1, 'หน้ากากจิ้งจอก', '#ff3d55', '#fff', base('#7d0f1f', '#ff7a86', '#c81f36', '#ffb3ba') + vine('#ffd3d8', 1.1) + '<path d="M108 32q6 12-1 22M101 34q-2 12 5 18" stroke="#e0344a" stroke-width="2" fill="none" stroke-linecap="round"/>' + g(98, 21, fox, 1) + g(20, 99, sakura('#ffe3e3', '#e0344a'), 1) + g(37, 104, sakura('#ff9aa5', '#c81f36'), .65) + g(100, 98, sakura('#ff9aa5', '#c81f36'), .6) + g(20, 21, sakura('#ffe3e3', '#e0344a'), .6)],
    [1, 'ป่ามรกต', '#4fd06a', '#eaffb8', base('#2c5c2a', '#a6dc7a', '#4f9a4a', '#d6f5a8') + vine('#7a5a30', 2) + [[20, 20, -45], [31, 18, 60], [48, 21, 110], [70, 18, 60], [98, 20, 45], [101, 34, 160], [102, 56, 90], [99, 78, 150], [100, 100, 135], [82, 101, 230], [60, 102, 280], [40, 100, 230], [20, 100, -135], [18, 82, -20], [19, 60, -80], [20, 40, -20]].map(([x, y, a], i) => g(x, y, leaf(i % 2 ? '#6fc45c' : '#9be07a', '#2c6b2f'), i % 4 ? .8 : 1.1, a)).join('')],
    [1, 'ทุ่งทานตะวัน', '#ffb300', '#fff6c4', base('#7a5210', '#ffe08a', '#e0a02a', '#fff0b3') + [[36, 17, 60], [17, 44, 200], [80, 103, 240], [103, 78, 20]].map(([x, y, a]) => g(x, y, leaf('#6aa84a'), .9, a)).join('') + g(20, 21, sunflower, 1) + g(18, 40, sunflower, .55) + g(99, 99, sunflower, 1.05) + g(80, 104, sunflower, .65) + g(103, 80, sunflower, .5)],
    [1, 'ปุยเมฆหมีขาว', '#7fc4ff', '#fff', base('#6fa3d6', '#fff', '#b8dcff', '#fff') + g(20, 99, cloud, 1.1) + g(40, 105, cloud, .7) + g(22, 21, cloud, .8) + g(99, 20, cloud, .65) + g(86, 104, cloud, .7) + g(98, 97, bear, 1)],
    [0, 'ม่านดาว', '#7f8cff', '#ffe27a', base('#3a4590', '#c4ccff', '#7a88e0') + '<path d="M34 20v9M52 20v14M70 20v8M88 20v12" stroke="#ffe9a8" stroke-width=".8"/>' + g(34, 32, star(4)) + g(52, 37, star(4.500)) + g(70, 31, star(3.500)) + g(88, 35, star(4)) + g(100, 20, star(6)) + g(20, 100, star(5))],
    [0, 'ไซเบอร์ฟ้า', '#1fd6e8', '#d6ffff', box('#0e5c70', 6, 20, 2) + box('#2fe0f0', 2.5, 20, 2) + '<path d="M13 40V13H46M74 13H107V34M107 82V107H78M44 107H13V84" fill="none" stroke="#7ff6ff" stroke-width="3"/><path d="M52 13h14M107 50v16M52 107h14M13 54v14" stroke="#ff5fd0" stroke-width="2.500"/>'],
    [0, 'นีออนชมพู', '#ff5fd0', '#fff', box('#6b2a78', 6, 20, 2) + box('#ff9ce6', 2.5, 20, 2) + '<path d="M14 34V14H36M84 106H106V86" fill="none" stroke="#8ff0ff" stroke-width="3"/><path d="M96 14h10v10M14 96v10h10" fill="none" stroke="#fff" stroke-width="2.500"/>' + g(101, 46, '<path d="M0 6C-10-1-6-8 0-3 6-8 10-1 0 6z" fill="#ff5fa2" stroke="#fff" stroke-width="1"/>') + g(19, 74, '<path d="M0 6C-10-1-6-8 0-3 6-8 10-1 0 6z" fill="#8ff0ff" stroke="#fff" stroke-width="1"/>', .8)],
    [0, 'โบว์หวานใจ', '#ff7fb0', '#fff', base('#c2557f', '#ffd3e3', '#ff9cc0', '#fff0f6') + g(24, 22, bow('#ffb3cf', '#d8608f'), .85, -35) + g(95, 97, bow('#ff8db7', '#c74a7d'), 1)],
    [0, 'เกล็ดหิมะ', '#7fd4ff', '#fff', base('#3f86c4', '#e6f8ff', '#8fd0f5', '#fff') + [[20, 20, 1.15], [100, 20, .9], [100, 100, 1.15], [20, 100, .9], [60, 19, .7], [60, 101, .7], [19, 60, .7], [101, 60, .7]].map(([x, y, k]) => g(x, y, '<circle r="7" fill="#3f9be0" opacity=".65"/>' + flake(), k)).join('')],
    [0, 'กิ่งไม้ทอง', '#c99a4a', '#ffe9b8', base('#4d3214', '#b98a4a', '#7a5426', '#d6ad6a') + [[20, 22, -40], [32, 18, 70], [18, 84, 200], [22, 100, -130], [36, 102, 250], [98, 100, 130], [102, 84, 10], [84, 102, 290], [99, 20, 45]].map(([x, y, a], i) => g(x, y, leaf(i % 2 ? '#b5a04a' : '#8a9a45', '#4d4a1e'), 1, a)).join('')],
    [0, 'สวนเดซี่', '#a6dc7a', '#fff', base('#4d7a3c', '#dff5b8', '#8cc46a') + vine('#6aa84a', 1.5) + [[20, 20, 1], [100, 20, .75], [99, 99, 1.1], [21, 99, .85], [80, 102, .7], [18, 40, .65], [102, 58, .6]].map(([x, y, k]) => g(x, y, daisy, k)).join('')],
    [0, 'อุ้งเท้าหมี', '#ffd9b8', '#fff', box('#b3a392', 8.5, 20, 3) + box('#fff8ee', 6.5, 20, 3) + box('#e6d8c6', .8, 20, 3) + g(26, 21, '<path d="M-15-6 14-6 16 6-13 6z" fill="#e6bf8a" stroke="#c99a5c" stroke-width=".8"/><path d="M-8-6-6 6M4-6 6 6" stroke="#d6a86a" stroke-width="1"/>', 1, -28) + g(97, 96, '<circle r="13" fill="#fff" stroke="#f0c4b8" stroke-width="1.200"/>' + g(0, -1, paw, .95))],
    [0, 'ฟองน้ำใส', '#4fc0ff', '#fff', base('#2a7fc4', '#c4f0ff', '#5cb8f5', '#e6faff') + '<path d="M22 14C6 40 30 60 14 84S26 108 48 104" fill="none" stroke="#8fe0ff" stroke-width="3" opacity=".8" stroke-linecap="round"/>' + g(20, 21, bubble(9)) + g(34, 15, bubble(4)) + g(98, 98, bubble(10)) + g(82, 105, bubble(5)) + g(106, 82, bubble(4)) + g(21, 99, bubble(7)) + g(102, 24, bubble(5))]
  ].map(([lv, n, c, s, d]) => ({ lv, n, c, s, d }));
  // The Mythic frames are painted rings: name, two lights, sparkles, then the middle and size of the round opening, and where a pond covers its foot, the height and size of the picture. New frames go at the end, because what people own is kept by number.
  // The painted rings are the largest file of all (frames-art.js): it is fetched after the page stands, or as soon as one of them is to be shown. Until then
  // such a frame is only its lights; every picture made without the ring is made again when it has come.
  let ART = typeof FrameArt === 'undefined' ? [] : FrameArt, artist = null; const bare = new Map();
  const again = () => { for (const i of document.images) { const b = bare.get(i.src); if (b) i.src = wrap(...b); } };
  const art = () => ART.length ? Promise.resolve() : artist ||= new Promise(ok => { const s = document.createElement('script'); s.src = 'frames-art.js?v=e6933a30ae'; s.onload = () => { ART = FrameArt; made.clear(); again(); for (const t of [300, 1500, 5000]) setTimeout(again, t); ok(); }; s.onerror = () => { s.remove(); setTimeout(() => { artist = null; }, 5000); ok(); }; document.head.append(s); });
  list.push(...[
    ['พัดแดงจักรพรรดิ', '#ff3b30', '#ffc83d', '#ffe9a0', 59.5, 58, 50],
    ['มนตราดาราม่วง', '#7a4dff', '#ff8ef0', '#e6d2ff', 59, 59.8, 48],
    ['อุทยานบัวมรกต', '#12c48b', '#ffd35c', '#d9ffe9', 59.8, 57.3, 51, 49.5, 51],
    ['ออนเซ็นใต้แสงจันทร์', '#4d7dff', '#ff9ad1', '#fff0c2', 59.8, 59.5, 58.5, 49, 50],
    ['ศาลเจ้าจันทราซากุระ', '#a45cff', '#ffcf5c', '#ffe0f2', 57.5, 61.3, 48.5]
  ].map(([n, c, c2, s, x, y, r, py = y, h = r], art) => ({ lv: 4, n, c, c2, s, x, y, r, py, h, art })));
  // The frame of the last level: never in the gacha, only for reaching level 100 (made with server/pets3d/frame100.py).
  const CROWN = list.push({ lv: 4, only: 100, n: 'ราชันร้อยเลเวล', c: '#ffb52e', c2: '#fff0b0', s: '#fff6cf', x: 60, y: 63, r: 41, py: 63, h: 41, art: 5 }) - 1;
  const CSS = '<style>.tw{transform-box:fill-box;transform-origin:center}.run{opacity:0}@media(prefers-reduced-motion:no-preference){.run{opacity:1;animation:r 3.2s linear infinite}.glow{animation:g 1.6s ease-in-out infinite alternate}.tw{animation:t 2.2s ease-in-out infinite}@keyframes r{to{stroke-dashoffset:-100}}@keyframes g{from{opacity:.45}}@keyframes t{0%,100%{opacity:.15;transform:scale(.35)}45%,60%{opacity:1;transform:scale(1.15)}}}</style>';
  // Mythic light: two colours breathing behind the ring, a band of light sweeping over the painted parts only, sparkles all round and stars that circle the ring.
  const CSS4 = '<style>.tw{transform-box:fill-box;transform-origin:center}.sw,.or{opacity:0}@media(prefers-reduced-motion:no-preference){.sw{opacity:1;animation:s 3.4s ease-in-out infinite}.sw.b{animation-delay:-1.5s}.h1,.h2{animation:g 1.8s ease-in-out infinite alternate}.h2{animation-delay:-1.8s}.tw{animation:t 1.7s ease-in-out infinite}.or{opacity:1;transform-origin:60px 60px;animation:o 9s linear infinite}.or.b{animation-duration:13s;animation-direction:reverse}@keyframes s{0%{transform:translateX(-150px)}70%,100%{transform:translateX(150px)}}@keyframes g{from{opacity:.25}}@keyframes o{to{transform:rotate(360deg)}}@keyframes t{0%,100%{opacity:.1;transform:scale(.25)}45%,60%{opacity:1;transform:scale(1.2)}}}</style>';
  function mythic(f, pic, still) {
    // a thin four-pointed star with a soft heart
    const shine = (x, y, r, i, c) => g(x, y, `<g class="tw" style="animation-delay:-${R(i * .47 % 1.7)}s"><circle r="${r}" fill="none"/><circle r="${R(r * .3)}" fill="${c}" opacity=".45"/><path d="M0-${r}L${R(r * .1)}-${R(r * .1)} ${r} 0 ${R(r * .1)} ${R(r * .1)} 0 ${r}-${R(r * .1)} ${R(r * .1)}-${r} 0-${R(r * .1)}-${R(r * .1)}z" fill="${c}"/></g>`);
    const halo = (c, k, r) => `<radialGradient id="${k}"><stop offset=".62" stop-color="${c}" stop-opacity="0"/><stop offset=".8" stop-color="${c}" stop-opacity=".85"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient><circle class="${k}" cx="60" cy="60" r="${r}" fill="url(#${k})"/>`;
    const at = (deg, r) => [R(60 + Math.sin(deg * Math.PI / 180) * r), R(60 - Math.cos(deg * Math.PI / 180) * r)], d = 2 * f.h;
    const stars = Array.from({ length: 30 }, (_, i) => { const [x, y] = at(i * 137.5, 48 + i * 7 % 13); return shine(x, y, [3.5, 6, 4.5, 8, 3][i % 5], i, ['#fff', f.s, '#fff', f.c2][i % 4]); }).join('');
    const orbit = (n, r, c, more) => `<g class="or${more}">${Array.from({ length: n }, (_, i) => { const [x, y] = at(i * 360 / n, r); return `<circle cx="${x}" cy="${y}" r="3.4" fill="${c}" opacity=".35"/><circle cx="${x}" cy="${y}" r="1.3" fill="#fff"/>`; }).join('')}</g>`;
    return `${still ? '' : CSS4}<defs><image id="f" href="data:image/webp;base64,${ART[f.art] || ''}" x="-3" y="-3" width="126" height="126"/><linearGradient id="l"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>${still ? '' : '<mask id="m"><use href="#f"/></mask>'}</defs>${halo(f.c, 'h1', 63)}${halo(f.c2, 'h2', 60)}${pic ? `<clipPath id="c"><circle cx="${f.x}" cy="${f.y}" r="${f.r}"/></clipPath><circle cx="${f.x}" cy="${f.y}" r="${f.r}" fill="${f.h < f.r ? '#223066' : '#fff'}"/><image href="${pic.replace(/&/g, '&amp;').replace(/"/g, '%22')}" x="${R(f.x - f.h)}" y="${R(f.py - f.h)}" width="${d}" height="${d}" clip-path="url(#c)" preserveAspectRatio="xMidYMid slice"/>` : ''}<use href="#f"/>${still ? '' : `<g mask="url(#m)"><g transform="rotate(24 60 60)"><rect class="sw" x="38" y="-40" width="44" height="200" fill="url(#l)"/><rect class="sw b" x="50" y="-40" width="16" height="200" fill="url(#l)"/></g></g>${orbit(3, 56, f.s, '')}${orbit(2, 51, f.c2, ' b')}`}${stars}`;
  }
  const made = new Map();
  // The picture in its frame, as one image; still = without movement.
  function wrap(pic, i, still) {
    const k = `${i}${still ? 's' : ''}|${pic}`; if (made.has(k)) return made.get(k);
    const f = list[i], n = [5, 8, 11, 16][f.lv];
    if (f.lv > 3) { const s = 'data:image/svg+xml,' + encodeURIComponent(`<svg class="fr" xmlns="http://www.w3.org/2000/svg" viewBox="-3 -3 126 126" width="240" height="240">${mythic(f, pic, still)}</svg>`); if (!ART.length) { bare.set(s, [pic, i, still]); art(); return s; } if (made.size > 160) made.clear(); made.set(k, s); return s; }
    const s = 'data:image/svg+xml,' + encodeURIComponent(`<svg class="fr" xmlns="http://www.w3.org/2000/svg" viewBox="-3 -3 126 126" width="240" height="240">${still ? '' : CSS}${glow(f.c)}${pic ? `<clipPath id="c"><rect x="20" y="20" width="80" height="80" rx="6"/></clipPath><rect x="20" y="20" width="80" height="80" rx="6" fill="#fff"/><image href="${pic.replace(/&/g, '&amp;').replace(/"/g, '%22')}" x="20" y="20" width="80" height="80" clip-path="url(#c)" preserveAspectRatio="xMidYMid slice"/>` : ''}${f.d}${still ? '' : box('#fff', 2.6, 20, 7, 'class="run" pathLength="100" stroke-dasharray="7 93" stroke-linecap="round"') + (f.lv > 1 ? box(f.s, 2.6, 20, 7, 'class="run" style="animation-delay:-1.6s" pathLength="100" stroke-dasharray="7 93" stroke-linecap="round"') : '')}${SPOTS.slice(0, n).map(([x, y, r], j) => spark(x, y, r, j, j % 2 ? '#fff' : f.s)).join('')}</svg>`);
    if (made.size > 160) made.clear(); made.set(k, s); return s;
  }

  /* ----- luck and levels ----- */
  const TOP = 100; // the last level: exp counts no further there
  const TIER = ['Normal', 'Rare', 'Epic', 'Legend', 'Mythic'], ODDS = [49, 30, 15, 5, 1], LEGEND = 50, GEMS = [20, 20, 20, 20, 20], PRICE = 30;
  // Mythic frames come from luck alone: no promise after so many tries, and the bonus for a full set does not ask for them.
  const BASE = list.filter(f => f.lv < 4).length, order = list.map((f, i) => i).sort((a, b) => list[b].lv - list[a].lv || (list[b].only || 0) - (list[a].only || 0) || a - b);
  // What some levels bring besides the usual ticket. frame = a new frame of at least that rank.
  const PRIZES = { 5: { tk: 3 }, 10: { tk: 5 }, 15: { frame: 1 }, 20: { tk: 200, gem: 300 }, 25: { frame: 2 }, ...Object.fromEntries([30, 40, 50, 60, 70, 80, 90].map(l => [l, { tk: l * 10 }])), 100: { tk: 1000, only: true } };
  // What only comes from the hair and wing gacha. Hairstyles for her go by their number in the wardrobe: 41 to 60 common, 21 to 40 very rare, 61 to 65 the
  // rarest. Wings are 100 + their number: 1 to 6 very rare, 7 to 26 in between, 27 to 46 common, 47 to 77 legends, like the effects 29 to 33: luck alone (the odds are in RATES), never promised at 88. Gowns for her are 200 + their number, all among the rarest.
  // Hairstyles for him are 300 + their number: 21 to 41 common, 42 to 51 in between, 52 to 56 the rarest, 57 to 61 in between, 62 to 66 very rare (they can be dyed), 67 and 68 common. Whole suits for him are 600 + their number, very rare. He and she have a box each (man = 1 or 0), wings are in both. ORDER goes from the best tier down; LIT tiers wait in their light.
  const HAIR = { SURE: 88, TIER: ['หาง่าย', 'หายากมาก', 'หายากที่สุด', 'ปานกลาง', 'ระดับตำนาน'], ODDS: [73.98, 5, 1, 20, .02], GEMS: [20, 20, 20, 20, 20], ORDER: [4, 2, 1, 3, 0], WING: 100, GOWN: 200, THAI: 231, MAN: 300, TOP: 400, LOW: 500, SUIT: 600, FX: 700, EYE: 800, HERTOP: 900, HERLOW: 1000, HEAD: 1100, DRESS: 210, TOP2: 1200, LOW2: 1300, base: n => n > 1300 ? 1216 : n > 1200 ? 1111 : Math.floor((n - 1) / 100) * 100, slot: n => [0, 6, 7, 0, 1, 2, 7, 8, 4, 1, 2, 9, 1, 2][Math.floor((n - 1) / 100)], man: n => n > 300 && n < 701 || n > 1200, fx: n => n > 700 && n < 800, eye: n => n > 800 && n < 900, both: n => n > 100 && n < 200 || n > 700 && n < 900 || n > 1100 && n < 1200, head: n => n > 1100 && n < 1200, wing: n => n > 100 && n < 200, gown: n => n > 200 && n < 300, lit: t => t === 1 || t === 2 || t === 4, top: t => t === 2 || t === 4, all: [...Array.from({ length: 50 }, (_, i) => i + 21), ...Array.from({ length: 77 }, (_, i) => i + 101), ...Array.from({ length: 41 }, (_, i) => i + 201), ...Array.from({ length: 48 }, (_, i) => i + 321), ...Array.from({ length: 49 }, (_, i) => i + 441), ...Array.from({ length: 44 }, (_, i) => i + 541), ...Array.from({ length: 25 }, (_, i) => i + 601), ...Array.from({ length: 33 }, (_, i) => i + 701), ...Array.from({ length: 10 }, (_, i) => i + 821), ...Array.from({ length: 21 }, (_, i) => i + 941), ...Array.from({ length: 42 }, (_, i) => i + 1041), ...Array.from({ length: 5 }, (_, i) => i + 1101), ...Array.from({ length: 20 }, (_, i) => i + 1201), ...Array.from({ length: 20 }, (_, i) => i + 1301)], of: n => n > 1200 ? 3 : n > 1061 ? 1 : n > 1000 ? 3 : n > 900 ? 1 : n > 728 && n < 734 ? 4 : n > 605 && n < 611 ? 2 : n > 600 ? 1 : n > 400 ? 3 : n > 366 ? 0 : n > 361 ? 1 : n > 356 ? 3 : n > 351 ? 2 : n > 341 ? 3 : n > 300 ? 0 : n > 231 ? 1 : n > 210 ? 3 : n > 200 ? 2 : n > 146 ? 4 : n > 126 ? 0 : n > 106 ? 3 : n > 100 ? 1 : n > 60 ? 2 : n > 40 ? 0 : 1 };
  // Three boxes: 0 her clothes, 1 his clothes (hair and eyes too), 2 what is worn on top, wings, effects and the big animal heads (1101 on, very rare), for both; 1201 on are his tops from the 90th on and 1301 on his trousers from the 85th on, in between.
  HAIR.acc = n => HAIR.wing(n) || HAIR.fx(n) || HAIR.head(n); HAIR.box = k => HAIR.all.filter(n => k === 2 ? HAIR.acc(n) : !HAIR.acc(n) && (HAIR.both(n) || HAIR.man(n) === !!k));
  HAIR.has = (t, man) => HAIR.box(man).some(n => HAIR.of(n) === t);
  // The share of a tier that is still empty goes to the common one.
  HAIR.odds = man => HAIR.ODDS.map((o, t) => t ? HAIR.has(t, man) ? o : 0 : o + HAIR.ODDS.reduce((s, v, u) => s + (u && !HAIR.has(u, man) ? v : 0), 0)).map(v => Math.round(v * 100) / 100);
  // After 87 tries without one of the rarest (gold), the 88th is one for certain; the count starts again whenever one comes.
  // Each box has its own count (hg hers, hm his, ha accessories): at 88 it gives the best the box has, gold, or very rare in a box without gold.
  HAIR.key = k => ['hg', 'hm', 'ha'][k]; HAIR.best = k => HAIR.has(2, k) ? 2 : 1;
  function pullHair(s, n = 1, rnd = Math.random, man = 0) {
    if (s.tk < n) return null; s.tk -= n; const box = HAIR.box(man), odds = HAIR.odds(man), g = HAIR.key(man), best = HAIR.best(man);
    return Array.from({ length: n }, () => { let x = rnd() * 100; let t = HAIR.ORDER.find(t => (x -= odds[t]) < 0) ?? 0; if (++s[g] >= HAIR.SURE && t !== 4) t = best; if (t === best || t === 4) s[g] = 0; const pool = box.filter(i => HAIR.of(i) === t), i = pool[Math.floor(rnd() * pool.length)], isNew = !s.hair[i], gem = isNew ? 0 : HAIR.GEMS[t]; s.hair[i] = (s.hair[i] || 0) + 1; s.gem += gem; return { n: i, isNew, gem }; });
  }
  const need = lv => 20 + 10 * Math.min(lv, 28); // exp from this level to the next
  const fresh = day => ({ exp: 0, lv: 1, tk: 3, gem: 0, own: {}, wear: -1, g: 0, all: 0, day, sd: '', sn: 0, rd: '', rn: 0, gv: 0, st: 0, hair: {}, hg: 0, hm: 0, ha: 0, ck: '', cn: 0, hp: 0, salt: 0, pet: { on: 0, p: {}, g: {} } });
  // Things drawn that one had already: frames, clothes, wings and effects. A thousand of them make a god of salt (salt: 0 not yet, 1 the title is worn, 2 it is taken off).
  const SALT = 1000, dupes = s => [s.own, s.hair].reduce((n, o) => n + Object.values(o).reduce((a, b) => a + b - 1, 0), 0);
  const whole = (v, lo, hi, d) => Number.isInteger(v) && v >= lo && v <= hi ? v : d;
  function load(s, day) {
    if (!s || typeof s !== 'object') return fresh(day); const own = {}; for (let i = 0; i < list.length; i++) if (whole(s.own?.[i], 1, 1e6, 0)) own[i] = s.own[i]; if (s.lv >= TOP) own[CROWN] = 1; else delete own[CROWN];
    const hair = {}; for (const n of HAIR.all) if (whole(s.hair?.[n], 1, 1e6, 0)) hair[n] = s.hair[n];
    // Records from before the promise: everything drawn so far counts, unless a gold one was among it.
    const past = Object.keys(hair).some(n => HAIR.top(HAIR.of(+n))) ? 0 : Math.min(HAIR.SURE - 1, Object.values(hair).reduce((a, b) => a + b, 0));
    return { exp: s.lv >= TOP ? 0 : whole(s.exp, 0, 1e6, 0), lv: Math.min(TOP, whole(s.lv, 1, 999, 1)), tk: whole(s.tk, 0, 1e6, 0), gem: whole(s.gem, 0, 1e7, 0), own, wear: own[s.wear] ? s.wear : -1, g: whole(s.g, 0, 1e6, 0), all: s.all ? 1 : 0, day: typeof s.day === 'string' ? s.day : day, sd: typeof s.sd === 'string' ? s.sd : '', sn: whole(s.sn, 0, 1e4, 0), rd: typeof s.rd === 'string' ? s.rd.slice(0, 10) : '', rn: whole(s.rn, 0, 1e4, 0), gv: whole(s.gv, 0, 1e6, 0), st: Number.isFinite(s.st) ? s.st : 0, hair, hg: whole(s.hg, 0, HAIR.SURE - 1, past), hm: whole(s.hm, 0, HAIR.SURE - 1, 0), ha: whole(s.ha, 0, HAIR.SURE - 1, 0), ck: /^\d{4}-\d\d-\d\d$/.test(s.ck) ? s.ck : '', cn: whole(s.cn, 0, 1e5, 0), hp: whole(s.hp, 0, Pets.SURE - 1, 0), salt: dupes({ own, hair }) >= SALT ? whole(s.salt, 0, 2, 0) : 0, pet: Pets.clean(s.pet) };
  }
  function complete(s) { if (s.all || Object.keys(s.own).filter(i => list[i].lv < 4).length < BASE) return false; s.all = 1; s.gem += 500; return true; }
  // Adds exp; every new level brings a ticket, and some bring a prize.
  function gain(s, n, rnd = Math.random) {
    const got = { up: 0, tk: 0, gem: 0, frames: [] }; if (s.lv < TOP) s.exp += n;
    while (s.lv < TOP && s.exp >= need(s.lv)) {
      s.exp -= need(s.lv); s.lv++; got.up++; const p = PRIZES[s.lv] || (s.lv % 5 ? {} : { tk: 3 }); got.tk += 1 + (p.tk || 0); got.gem += p.gem || 0; if (p.only) { s.own[CROWN] = 1; got.frames.push(CROWN); }
      if (p.frame) { const left = list.map((f, i) => i).filter(i => !s.own[i] && list[i].lv >= p.frame && list[i].lv < 3); if (left.length) { const i = left[Math.floor(rnd() * left.length)]; s.own[i] = 1; got.frames.push(i); } else got.gem += 300; }
    }
    if (s.lv >= TOP) s.exp = 0; s.tk += got.tk; s.gem += got.gem; got.all = complete(s); return got;
  }
  function daily(s, day) { if (s.day === day) return false; s.day = day; s.tk++; return true; }
  // The check-in: ck = the day of the last one, cn = how many there have been. Answers the coupons given.
  const GIFT = { id: 1, n: 500, to: Date.parse('2026-12-31T13:48:00+07:00') }; // the last present to those online (gift.js)
  const CHECK = [100, 100, 100, 100, 100, 100, 500], checkable = (s, day) => day > s.ck;
  function check(s, day) { if (!checkable(s, day)) return 0; const n = CHECK[s.cn % CHECK.length]; s.ck = day; s.cn++; s.tk = Math.min(1e6, s.tk + n); return n; }
  // Soaking in the hot spring: 5 exp every 30 seconds, at most 1000 a day, however many tabs are open.
  const SOAK = { give: 5, every: 30, max: 1000 };
  const soakLeft = (s, day) => SOAK.max - (s.sd === day ? s.sn : 0);
  // n turns of half a minute at once, for somebody who was away meanwhile; never more than the time since the last one.
  function soak(s, day, now, n = 1, rnd = Math.random) { if (s.lv >= TOP) return null; n = Math.min(n, Math.ceil(soakLeft(s, day) / SOAK.give), Math.floor((Math.abs(now - s.st) + 2000) / 1000 / SOAK.every)); if (n < 1) return null; if (s.sd !== day) { s.sd = day; s.sn = 0; } s.sn += SOAK.give * n; s.st = Math.max(now - 6e4, Math.min(now, Math.min(s.st, now) + n * SOAK.every * 1000)); return { ...gain(s, SOAK.give * n, rnd), got: SOAK.give * n }; }
  // All gems at once, as far as they make whole tickets; answers how many.
  function swap(s, want = 1e6) { const n = Math.min(Math.floor(s.gem / PRICE), want, 1e6 - s.tk); if (!Number.isInteger(n) || n < 1) return 0; s.gem -= n * PRICE; s.tk += n; return n; }
  function one(s, rnd, min) {
    s.tk--; s.g++; const x = rnd() * 100; let t = 4, up = ODDS[4]; while (t && x >= up) up += ODDS[--t];
    t = t === 4 ? 4 : s.g >= LEGEND ? 3 : Math.max(t, min); if (t === 3) s.g = 0;
    const pool = list.map((f, i) => i).filter(i => list[i].lv === t && !list[i].only), i = pool[Math.floor(rnd() * pool.length)], isNew = !s.own[i], gem = isNew ? 0 : GEMS[t];
    s.own[i] = (s.own[i] || 0) + 1; s.gem += gem; return { i, isNew, gem };
  }
  // n is 1 or 10; ten together always hold a Rare or better.
  function pull(s, n = 1, rnd = Math.random) {
    if (s.tk < n) return null; const got = [];
    for (let k = 0; k < n; k++) got.push(one(s, rnd, n === 10 && k === 9 && !got.some(x => list[x.i].lv) ? 1 : 0));
    return { got, all: complete(s) };
  }
  // Each server has its own odds, in percent; what is written in the gachas is read from the same numbers. 0 is open to all, 1 needs the password (srv.js).
  // In the second one the chance of something better than the common things is about 3 points higher, all of it among the rare ones.
  const RATES = [{ f: [70, 22, 6.8, 1, .2], h: [88.6, 1, .2, 10, .2], p: [88.8, 10, 1, .2] }, { f: [67, 22, 8.3, 2.2, .5], h: [85.51, 3.49, .7, 10, .3], p: [85.8, 10, 3.4, .8] }];
  const rates = i => { const r = RATES[i]; for (const [l, v] of [[ODDS, r.f], [HAIR.ODDS, r.h], [Pets.ODDS, r.p]]) l.splice(0, l.length, ...v); }; rates(0);
  return { art, RATES, rates, SALT, dupes, TOP, CROWN, CHECK, GIFT, check, checkable, HAIR, pullHair, list, order, BASE, wrap, TIER, ODDS, LEGEND, GEMS, PRICE, PRIZES, need, load, gain, daily, swap, pull, SOAK, soak, soakLeft };
})();
if (typeof module !== 'undefined') module.exports = Frames;

// The pet race: rules without screen or network, one plain-JSON game G run by the browser that opened the race (table.js deals and referees).
// join: who wants to sends a pet for a fee. bet: everybody else may say which one wins. run: chance has already picked the winner. end.
const Race = (() => {
  const FEE = 1000, PRIZE = 1000, LEAST = 100, TIMES = 3, MOST = 1000000, MIN = 5, MAX = 8, NEED = 2, DAILY = 3, OVER = .026, WAIT = 2.4, SECS = { join: 40, bet: 35, run: 15, end: 0 };
  const rnd = n => crypto.getRandomValues(new Uint32Array(1))[0] % n, text = (v, n) => typeof v === 'string' ? v.replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ').trim().slice(0, n) : '';
  const pet = v => Array.isArray(v) && Pets.has(v[0]) && Number.isInteger(v[1]) && v[1] >= 1 && v[1] <= Pets.TOP ? [v[0], v[1], text(v[2], 14)] : null, stake = v => Number.isInteger(v) && v >= LEAST && v <= MOST;
  const create = (id, pl, rule) => ({ id, v: 1, n: 1, ph: 'join', rule, pl: pl.map(p => ({ c: p.c, n: p.n, v: 1 })), lanes: [], bets: [], win: -1, seed: 0, few: 0 });
  const known = (G, c, n) => { if (!G.pl.some(p => p.c === c)) G.pl.push({ c, n: text(n, 20) || 'เพื่อน', v: 1 }); };
  function act(G, c, a) {
    if (a.k === 'in') { const p = pet(a.p); if (G.ph !== 'join' || !p || G.lanes.length >= MAX || G.lanes.some(l => l.c === c)) return false; known(G, c, a.nm); G.lanes.push({ c, n: text(a.nm, 20) || 'เพื่อน', p }); G.v++; return true; }
    if (a.k === 'bet') { if (G.ph !== 'bet' || G.off || !G.lanes[a.l] || !stake(a.g) || G.lanes.some(l => l.c === c) || G.bets.some(b => b.c === c)) return false; known(G, c, a.nm); G.bets.push({ c, l: a.l, g: a.g }); G.v++; return true; }
    if (a.k === 'go') { if (c !== G.rule.host || G.ph === 'join' && G.lanes.length < least(G) || !['join', 'bet'].includes(G.ph)) return false; next(G); return true; }
    return false;
  }
  const least = G => G.rule.free ? 0 : NEED;
  function next(G) {
    G.n++; G.v++;
    if (G.ph === 'join') {
      if (G.lanes.length < least(G)) { G.ph = 'end'; G.few = 1; return; }
      const free = Pets.list.filter(i => !G.lanes.some(l => l.p[0] === i)); while (G.lanes.length < MIN) G.lanes.push({ c: '', n: '', p: [free.splice(rnd(free.length), 1)[0], Pets.WALK + rnd(Pets.TOP - Pets.WALK + 1), ''] });
      for (let i = G.lanes.length; i > 1;) { const j = rnd(i--); [G.lanes[i], G.lanes[j]] = [G.lanes[j], G.lanes[i]]; } G.ph = 'bet';
    } else if (G.ph === 'bet') { G.win = G.drawn >= 0 ? G.drawn : rnd(G.lanes.length); G.seed = 1 + rnd(1e6); G.ph = 'run'; } else if (G.ph === 'run') G.ph = 'end';
  }
  const pub = G => ({ id: G.id, v: G.v, n: G.n, ph: G.ph, host: G.rule.host, free: G.rule.free ? 1 : 0, lanes: G.lanes, bets: G.bets, win: G.win, seed: G.seed, few: G.few, pl: G.pl.map(p => ({ c: p.c, n: p.n })) });
  // Where everybody is, t seconds after the start: 0 at the start, 1 at the line. The same on every screen; the lead changes on the way.
  function field(n, win, seed) {
    const r = i => { const s = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453; return s - Math.floor(s); }, late = Array.from({ length: n }, (_, i) => i).filter(i => i !== win).sort((a, b) => r(a + 50) - r(b + 50));
    const T = Array(n); T[win] = 9.2 + r(90) * .4; late.forEach((i, k) => T[i] = T[win] + .28 + k * .3 + r(i + 70) * .16); const w = T.map((_, i) => [1, 2, 3].map(k => (r(i * 7 + k) * 2 - 1) * [.055, .035, .02][k - 1]));
    return { T, at: (i, t) => { const u = Math.max(0, t) / T[i]; return u >= 1 ? 1 + Math.min(OVER, (u - 1) * .55) : u + w[i].reduce((s, a, k) => s + a * Math.sin(Math.PI * (k + 1) * u), 0); } };
  }
  // What a ticket brings back when the race is over: {tk, gem}
  const pays = (t, won) => !won ? { tk: 0, gem: 0 } : t.k === 'r' ? { tk: PRIZE, gem: 0 } : { tk: 0, gem: t.n * TIMES };
  return { DAILY, FEE, PRIZE, LEAST, TIMES, OVER, MOST, MIN, MAX, NEED, WAIT, SECS, create, act, next, pub, pet, stake, text, field, pays, least };
})();

// Everything that can happen to a purse (coupons, gems, levels, what was drawn, pets), as one list. The server (server/purse.ts) runs these rules and keeps the
// result; the page (purse.js) runs the same ones at once for what needs no luck, so that nobody waits. s: the purse, a: what is wanted, c: {now, day, rnd, x}.
const Ops = (() => {
  const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi, own = (o, k) => Object.prototype.hasOwnProperty.call(o, k), egg = v => typeof v === 'string' && /^(e[0-9a-f]{12}|k\d\d?)$/.test(v);
  // A level that brings a frame brings the same one on both sides.
  const even = s => () => (s.lv * 7919 + Object.keys(s.own).length * 104729) % 1000 / 1000, GAMES = 150; // games a day that bring exp
  const O = {
    daily: (s, a, c) => Frames.daily(s, c.day) ? 1 : 0,
    check: (s, a, c) => Frames.check(s, c.day),
    gift(s, a, c) { const G = Frames.GIFT; if (s.gv >= G.id || c.now > G.to) return 0; s.gv = G.id; s.tk = Math.min(1e6, s.tk + G.n); return G.n; },
    exp(s, a, c) { if (c.x) { if (c.x.ed !== c.day) { c.x.ed = c.day; c.x.en = 0; } if (c.x.en >= GAMES) return 0; c.x.en++; } return Frames.gain(s, a.w ? 30 : 15, even(s)); },
    soak: (s, a, c) => int(a.n, 1, 1e4) && Frames.soak(s, c.day, c.now, a.n, even(s)) || 0,
    wear(s, a) { s.wear = int(a.i, 0, 999) && s.own[a.i] ? a.i : -1; return 1; },
    salt(s, a) { if (!int(a.v, 1, 2) || Frames.dupes(s) < Frames.SALT) return 0; s.salt = a.v; return 1; },
    swap: (s, a) => int(a.n, 1, 1e6) ? Frames.swap(s, a.n) : 0,
    gem(s, a) { if (!int(a.n, 1, 1e7) || s.gem < a.n) return 0; s.gem -= a.n; return 1; },
    care: (s, a, c) => own(s.pet.p, a.i) && Pets.CARE.some(k => k[0] === a.k) && Pets.care(s.pet.p[a.i], a.k, c.now) || 0,
    warm(s, a, c) { if (!egg(a.u) || !own(s.pet.g, a.u)) return 0; Pets.warm(s.pet.g[a.u], c.now); return 1; },
    sell: (s, a) => egg(a.u) && own(s.pet.g, a.u) ? Pets.sell(s, a.u) : 0,
    name(s, a) { if (!own(s.pet.p, a.i)) return 0; s.pet.p[a.i].n = Pets.text(a.n); return 1; },
    on(s, a) { if (a.i !== 0 && !(own(s.pet.p, a.i) && Pets.lv(s.pet.p[a.i]) >= Pets.WALK)) return 0; s.pet.on = a.i; return 1; },
    // luck: on the server alone
    frames: (s, a, c) => (a.n === 1 || a.n === 10) && Frames.pull(s, a.n, c.rnd) || 0,
    hair: (s, a, c) => (a.n === 1 || a.n === 10) && int(a.m, 0, 2) && Frames.pullHair(s, a.n, c.rnd, a.m) || 0,
    eggs: (s, a, c) => (a.n === 1 || a.n === 10) && Pets.pull(s, a.n, c.now, c.rnd) || 0,
    hatch: (s, a, c) => egg(a.u) && own(s.pet.g, a.u) && Pets.hatch(s, a.u, c.now, c.rnd) || 0
  };
  // Coupons a slip brought: n more, or less after the owner put the amount right. Never below nothing.
  const add = (s, n) => { s.tk = Math.max(0, Math.min(1e6, s.tk + n)); };
  // The race. t, the ticket kept beside the purse: {id, k: 'r' runs | 'b' bets, n gems, l lane, c who, d day}; g: what the server drew, {win, lanes, bets}, or nothing.
  function enter(s, a, c) {
    const x = c.x; if (x.t || typeof a.id !== 'string' || !/^[0-9a-f]{12}$/.test(a.id) || typeof a.c !== 'string' || !/^[0-9a-f]{12}$/.test(a.c)) return 0;
    if (a.k === 'r') { const p = own(s.pet.p, a.p) && s.pet.p[a.p]; if (!p || Pets.lv(p) < Pets.WALK || (s.rd === c.day ? s.rn : 0) >= Race.DAILY || s.gem < Race.FEE) return 0; if (s.rd !== c.day) { s.rd = c.day; s.rn = 0; } s.rn++; s.gem -= Race.FEE; x.t = { id: a.id, k: 'r', n: Race.FEE, l: -1, c: a.c, d: c.day, at: c.now }; return 1; }
    if (a.k !== 'b' || !Race.stake(a.n) || !int(a.l, 0, Race.MAX - 1) || s.gem < a.n) return 0; s.gem -= a.n; x.t = { id: a.id, k: 'b', n: a.n, l: a.l, c: a.c, d: c.day, at: c.now }; return 1;
  }
  function leave(s, a, c, g) {
    const t = c.x.t; if (!t || t.id !== a.id) return 0; delete c.x.t; const seen = g && (t.k === 'r' ? g.lanes : g.bets).includes(t.c);
    if (!seen) { s.gem += t.n; if (t.k === 'r' && s.rd === t.d) s.rn = Math.max(0, s.rn - 1); return { back: t.n }; }
    const won = t.k === 'r' ? g.lanes[g.win] === t.c : t.l === g.win, p = Race.pays(t, won); add(s, p.tk); s.gem = Math.min(1e7, s.gem + p.gem); return { won: won ? 1 : 0, ...p };
  }
  const LUCK = ['frames', 'hair', 'eggs', 'hatch'], run = (k, s, a, c) => own(O, k) ? O[k](s, a && typeof a === 'object' ? a : {}, c) : 0;
  return { run, add, enter, leave, LUCK, has: k => own(O, k) };
})();

export { Pets, Frames, Race, Ops };
