// The hot spring: a painted garden people walk around in, with characters cut into parts so that they move.
// Characters and scenery come from pictures in spa/; META says where each part lies in them.
const Spa = app => {
const { $, el, cid } = app, META = {"m":{"eyes":{"f":[[-43.8,177.5,26.2,22.8],[41.8,177.5,25.8,22.8]],"s":[[24.8,178.5,22.8,21.5]]},"parts":{"f.white0":[589,238,39,40,-60,158],"f.iris0":[673,238,29,38,-52,159],"f.lash0":[786,238,49,31,-69,156],"f.white1":[630,238,41,40,17,158],"f.iris1":[704,238,30,38,21,159],"f.lash1":[837,238,50,31,18,155],"s.white0":[736,238,28,36,14,161],"s.iris0":[766,238,18,34,22,162],"s.lash0":[889,238,41,31,4,155],"f.torso":[850,0,115,209,-57,210],"b.torso":[0,238,114,209,-57,210],"f.arm":[535,238,52,139,-87,253],"f.legL":[116,238,60,152,-64,382],"f.legR":[178,238,60,152,6,382],"b.legL":[312,238,50,148,-53,384],"b.legR":[364,238,57,148,4,384],"s.arm":[423,238,54,143,-47,253],"s.up":[479,238,54,143,-47,253],"s.torso":[752,0,96,212,-45,208],"s.leg":[240,238,70,150,-43,385],"f.head":[482,0,268,229,-133,5],"s.head":[227,0,253,230,-146,9],"b.head":[0,0,225,236,-117,9]},"size":[1024,447]},"f":{"eyes":{"f":[[-42.2,163.5,25.2,21.8],[42.6,163.5,25.2,21.8]],"s":[[28.2,163.5,20.8,21]]},"parts":{"f.white0":[0,590,40,38,-56,145],"f.iris0":[82,590,30,36,-50,146],"f.lash0":[174,590,47,34,-66,139],"f.white1":[42,590,38,38,18,145],"f.iris1":[114,590,30,36,21,146],"f.lash1":[241,590,49,33,19,139],"s.white0":[146,590,26,36,18,146],"s.iris0":[223,590,16,34,26,147],"s.lash0":[292,590,38,32,9,139],"f.torso":[510,380,108,184,-53,192],"b.torso":[620,380,108,184,-53,192],"f.arm":[931,380,62,129,-89,233],"f.legL":[255,380,48,190,-48,343],"f.legR":[305,380,49,190,0,343],"b.legL":[730,380,47,166,-48,366],"b.legR":[779,380,48,166,1,366],"s.arm":[829,380,49,135,-37,231],"s.up":[880,380,49,135,-37,231],"s.torso":[426,380,82,188,-29,190],"s.leg":[356,380,68,189,-36,345],"f.back":[463,0,287,212,-143,187],"f.head":[0,380,253,208,-126,6],"s.back":[752,0,205,210,-145,187],"s.head":[237,0,224,225,-127,10],"b.head":[0,0,235,378,-116,11]},"size":[1024,628]},v:'g38c456ecd'};
const W = 2174, H = 1223, TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, int = (v, n) => Number.isInteger(v) && v >= 0 && v < n;
const load = src => new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = no; i.src = mark(`spa/${src}.webp`); });

/* ---------- looks ---------- */
// Colours: null keeps the painted one.
const HAIR = [null, [38, 38, 48], [128, 78, 44], [226, 176, 92], [240, 128, 172], [92, 142, 226], [176, 180, 198], [196, 62, 54], [146, 98, 206]];
const SKIN = [null, [1.02, 1.03, 1.05], [.95, .86, .76], [.78, .62, .5], [.56, .43, .36]];
const SHIRT = [null, [255, 178, 206], [160, 214, 250], [255, 226, 130], [170, 232, 200], [206, 184, 250], [92, 92, 112], [238, 104, 104]];
const SHORTS = [null, [44, 66, 128], [132, 136, 150], [130, 84, 54], [178, 54, 74], [54, 118, 88]];
const HEADS = ['ไม่ใส่', 'ผ้าขนหนู', 'ดอกซากุระ', 'หูหมี'];
const BIG = 3, BIGS = ['หมี', 'แมว', 'หมา', 'กบ', 'เพนกวิน'], roomy = l => l.w?.[6] === 47 || l.a > BIG; // the big animal heads out of the gacha come after the plain things for the head
const PARTS = [['h', 'สีผม', HAIR, [58, 46, 48]], ['k', 'สีผิว', SKIN], ['s', 'สีเสื้อ', SHIRT, [240, 238, 244]], ['p', 'สีกางเกง', SHORTS, [48, 46, 50]]];
const cleanLook = c => c && typeof c === 'object' ? { w: Outfit.clean(c.g === 'f' ? 'f' : 'm', c.w), g: c.g === 'f' ? 'f' : 'm', h: int(c.h, HAIR.length) ? c.h : 0, k: int(c.k, SKIN.length) ? c.k : 0, s: int(c.s, SHIRT.length) ? c.s : 0, p: int(c.p, SHORTS.length) ? c.p : 0, a: int(c.a, HEADS.length + BIGS.length) ? c.a : 0, ...(c.fx && int(c.fx, Fx.count + 1) ? { fx: c.fx } : {}), ...(Pets.tag(c.pt) ? { pt: Pets.tag(c.pt) } : {}) } : null;
const lookKey = c => c.g + c.h + c.k + c.s + c.p, sheets = {}, dyed = new Map();
// Dark cloth and hair keep their shading: the painted brightness decides how much of the new colour shows.
function dye(c) {
  const k = lookKey(c); if (dyed.has(k)) return dyed.get(k); const s = sheets[c.g]; if (!s) return null;
  const cv = document.createElement('canvas'); cv.width = s.art.width; cv.height = s.art.height; const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(s.art, 0, 0);
  if (c.h || c.k || c.s || c.p) {
    const im = x.getImageData(0, 0, cv.width, cv.height), d = im.data, m = s.mask, h = HAIR[c.h], sk = SKIN[c.k], sh = SHIRT[c.s], bath = c.p === 'w', p = bath ? [248, 247, 252] : SHORTS[c.p], torso = s.torso;
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue; const r = d[i], g = d[i + 1], b = d[i + 2], l = (r + g + b) / 3, dark = torso[i >> 2] ? p : h, kd = m[i] / 255, ks = m[i + 1] / 255, kw = m[i + 2] / 255;
      if (dark && kd) { const q = l / 66, up = Math.min(.8, Math.max(0, q - 1) * .3), lo = bath && dark === p ? Math.min(1, Math.max(.2, (q - .3) * 1.9)) : Math.min(1, q); for (let j = 0; j < 3; j++) { const v = dark[j] * lo; d[i + j] = lerp(d[i + j], v + (255 - v) * up, kd); } }
      if (sk && ks) for (let j = 0; j < 3; j++) d[i + j] = lerp(d[i + j], Math.min(255, d[i + j] * sk[j]), ks);
      if (sh && kw) for (let j = 0; j < 3; j++) d[i + j] = lerp(d[i + j], Math.min(255, d[i + j] * sh[j] / 246), kw);
    }
    x.putImageData(im, 0, 0);
  }
  if (dyed.size > 24) dyed.delete(dyed.keys().next().value); const out = copy(cv); dyed.set(k, out); return out;
}
// A canvas read back with getImageData stays in slow memory, so what is drawn every frame is a fresh copy.
const copy = (src, x0 = 0, y0 = 0, w = src.width, h = src.height) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(src, -x0, -y0); return c; };
let loading = null, drawn = null, art = {};
const ready = () => loading = loading || Promise.all([load('bath'), chars()]).then(([bath]) => {
  const bg = copy(bath); art = { bath: bg, near: [...ROCKS.map(q => ({ ...cutOut(bg, [q.p]), low: q.low })), { ...cutOut(bg, [LANTERN]), low: 826 * K }] };
}).catch(e => { loading = null; throw e; });
// The characters alone, for the game rooms.
const chars = () => drawn = drawn || Promise.all([load('m'), load('m-mask'), load('f'), load('f-mask')]).then(([m, mm, f, fm]) => {
  for (let [g, a, k] of [['m', m, mm], ['f', f, fm]]) {
    const cv = document.createElement('canvas'); cv.width = k.width; cv.height = k.height; const x = cv.getContext('2d'); x.drawImage(k, 0, 0); const torso = new Uint8Array(k.width * k.height);
    for (const [n, p] of Object.entries(META[g].parts)) if (n.endsWith('torso')) for (let j = p[1]; j < p[1] + p[3]; j++) torso.fill(1, j * k.width + p[0], j * k.width + p[0] + p[2]);
    const body = Object.entries(META[g].parts).filter(([n]) => /torso|arm|leg|up$/i.test(n)).map(([, p]) => p.slice(0, 4)); a = Outfit.plump(a, body, .5, .6);
    sheets[g] = { art: a, mask: x.getImageData(0, 0, cv.width, cv.height).data, torso };
  }
}).catch(e => { drawn = null; throw e; });

/* ---------- drawing one character ---------- */
// Joints in the painting's own height: sit is how far somebody sinks when sitting down, wet the lines the water reaches (standing, crouching), hem where shorts begin.
const RIG = { m: { hip: 412, arm: [41, 258], up: 264, side: -19, leg: 30, foot: 531, neck: 233, sit: 80, wet: [368, 292], hem: 355, cheek: [201, 50, 22] }, f: { hip: 373, arm: [33, 241], up: 246, side: -9, leg: 25, foot: 531, neck: 214, sit: 112, wet: [350, 268], hem: 308, cheek: [187, 50, 22] } };
const piece = (x, img, p, dx = 0, dy = 0) => x.drawImage(img, p[0], p[1], p[2], p[3], p[4] + dx, p[5] + dy, p[2], p[3]);
const BARE = [0, 0, 0, 0, 0, 0, 0, 0];
// A leg on its way forward bends at the knee; hip and foot stay where they are.
function knee(x, img, p, dy, k, h = p[3]) {
  if (Math.abs(k) < .4) return x.drawImage(img, p[0], p[1], p[2], h, p[4], p[5] + dy, p[2], h); const n = 9, b = v => k * Math.sin(Math.PI * Math.min(1, v / .84)) ** 1.3;
  for (let i = 0; i < n; i++) { const y = h * i / n, e = h / n, m = i < n - 1 ? .7 : 0, a = b(i / n), c = (b((i + 1) / n) - a) / e, Y = p[5] + dy + y; x.save(); x.transform(1, 0, c, 1, a - c * Y, 0); x.drawImage(img, p[0], p[1] + y, p[2], e + m, p[4], Y, p[2], e + m); x.restore(); }
}
function turned(x, px, py, a, f, sy = 1) { x.save(); x.translate(px, py); x.rotate(a); if (sy !== 1) x.scale(1, sy); x.translate(-px, -py); f(); x.restore(); }
// Feet at 0,0, one unit = one pixel of the painting. pose: dir f b r l, walk 0..1, step (radians), act, t, blink 0..1, look [x,y], tilt.
function figure(x, look, q) {
  const img = dye(look); if (!img) return; // until what is worn has loaded, the starter figure shows
  const wing = look.w ? look.w[6] || 0 : 0; if ((look.w && (look.w[7] || look.w.slice(0, 6).some(n => n)) || q.mood && Outfit.faces()) && Outfit.draw(x, look.g, look.w || BARE, q, { g: look.g, P: META[look.g].parts, eyes: META[look.g].eyes.f, side: META[look.g].eyes.s, raw: sheets[look.g].art, img, tone: SKIN[look.k], dye: HAIR[look.h], rig: RIG[look.g], knee }, look.a ? Object.assign(v => hat(x, look, v), { big: look.a > BIG }) : null)) return; const g = look.g, P = META[g].parts, R = RIG[g], v = q.dir === 'b' ? 'b' : q.dir === 'f' ? 'f' : 's', t = q.t, w = q.walk, sn = Math.sin(q.step), sit = q.act === 'sit' ? q.k : 0, six = q.act === 'six' ? q.k : 0, dance = q.act === 'dance' ? q.k : six, beat = six ? Math.sin(t * 7.5) : 0, wave = q.act === 'wave' ? q.k : 0, breath = Math.sin(t * 2.1) * (1 - w);
  x.save(); x.imageSmoothingQuality = 'medium'; x.scale((q.dir === 'l' ? -1 : 1) * (q.flip || 1), 1);
  const hop = six ? six * (.5 - .5 * Math.cos(t * 15)) * 3 : dance * Math.abs(Math.sin(t * 7)) * 16, tread = w * (.5 + .5 * Math.cos(q.step * 2)) * 3, bob = tread + hop - sit * R.sit; x.translate(0, -R.foot);
  const roll = six ? beat * .35 : Math.sin(t * 3.5); if (dance) x.transform(1, 0, roll * .06 * dance, 1, -roll * .06 * dance * R.foot, 0);
  const legs = (n, px, a, lift, flex = 0) => { const p = P[`${v}.${n}`]; x.save(); x.translate(0, -bob * (sit ? 1 : .5)); turned(x, px, R.hip, a, () => knee(x, img, p, -lift, flex), 1 - sit * R.sit / (R.foot - R.hip) * .92); x.restore(); };
  const nod = (q.tilt || 0) + dance * roll * .12;
  const fly = () => { if (!wing) return; x.save(); x.translate(0, R.foot); Outfit.wings(x, g, wing, q, bob, v, Math.max(w, dance)); x.restore(); }; const is = n => !q.only || q.only === n; if (v !== 'b' && is('body')) fly();
  if (P[v + '.back'] && is('hair')) turned(x, 0, R.neck - bob, nod, () => { const c = (w * sn * .05 + Math.sin(t * 1.4) * .012 + dance * roll * .06) - (v === 's' ? w * .06 : 0); x.translate(0, -bob + tread + breath * 1.2); x.transform(1, 0, c, 1, -c * 200, 0); piece(x, img, P[v + '.back']); }); // long hair hangs behind the body
  if (!is('body')) ; else if (v === 's') {
    const G = Outfit.gait(q.step, true), N = Outfit.gait(q.step, false), far = -G[0] * .46 * w, near = -N[0] * .46 * w;
    turned(x, R.side, R.up - bob, sn * .45 * w, () => { x.globalAlpha *= .999; piece(x, img, P['s.arm'], 6, -bob); });
    legs('leg', 2, far, G[1] * 13 * w, G[1] * 9 * w); legs('leg', 0, near, N[1] * 13 * w, N[1] * 9 * w);
    piece(x, img, P['s.torso'], 0, -bob);
    turned(x, R.side, R.up - bob, -sn * .45 * w + breath * .02, () => piece(x, img, P['s.arm'], 0, -bob));
  } else {
    const G = Outfit.gait(q.step, true), N = Outfit.gait(q.step, false), d = v === 'b' ? -5 : 5; legs('legL', -R.leg, 0, (G[1] * 15 - G[0] * d) * w); legs('legR', R.leg, 0, (N[1] * 15 - N[0] * d) * w);
    piece(x, img, P[v + '.torso'], 0, -bob);
    for (const m of [1, -1]) { if (dance || (wave || q.raise) && m < 0) continue; x.save(); if (m < 0) x.scale(-1, 1); turned(x, -R.arm[0], R.arm[1] - bob, m * sn * .2 * w + .03 * breath - sit * .25, () => piece(x, img, P['f.arm'], 0, -bob)); x.restore(); }
  }
  if (v === 'b' && is('body')) fly();
  if (is('head')) turned(x, 0, R.neck - bob, nod, () => {
    x.translate(0, -bob + tread + breath * 1.2); piece(x, img, P[v + '.head']);
    const eyes = META[g].eyes[v]; if (eyes) eyes.forEach((e, j) => {
      const open = 1 - q.blink, base = e[1] + e[3] * .72;
      if (open > .14) {
        x.save(); x.translate(0, base); x.scale(1, open); x.translate(0, -base); piece(x, img, P[`${v}.white${j}`]);
        x.save(); x.beginPath(); x.ellipse(e[0], e[1] + 1, e[2] - 2, e[3] - 1, 0, 0, TAU); x.clip(); piece(x, img, P[`${v}.iris${j}`], q.look[0] * (v === 's' ? 1.6 : 3.2), q.look[1] * 2); x.restore();
        piece(x, img, P[`${v}.lash${j}`]); x.restore();
      } else { x.beginPath(); x.strokeStyle = '#2b1410'; x.lineWidth = 5; x.lineCap = 'round'; x.moveTo(e[0] - e[2] * .72, e[1] + 7); x.quadraticCurveTo(e[0], e[1] + e[3] * .85, e[0] + e[2] * .72, e[1] + 7); x.stroke(); }
    });
    if (q.warm && v !== 'b') { x.fillStyle = `rgba(255,96,96,${.26 * q.warm})`; const [cy, cx, cs] = R.cheek; for (const s of v === 's' ? [cs] : [-cx, cx]) { x.beginPath(); x.ellipse(s, cy, 17, 10, 0, 0, TAU); x.fill(); } }
    if (look.a) hat(x, look, v); if (wing) Outfit.crown(x, wing, P[v + '.head'][5] - (look.a > BIG ? 84 : 0), t);
  });
  // A raised arm goes in front of the big head, or it would vanish behind the hair.
  if (v !== 's' && (q.only ? q.only === 'arm' : dance || wave)) for (const m of [1, -1]) { if (!dance && m > 0) continue; x.save(); if (m > 0) x.scale(-1, 1); x.translate(R.arm[0] - 4, R.arm[1] + 4 - bob); x.rotate(-(six ? six * (1.4 - m * beat * .42) : dance ? dance * (1.95 + Math.sin(t * 7 + (m > 0 ? 0 : 1)) * .4) : q.raise || wave * (2.15 + Math.sin(t * 9) * .25))); x.translate(-R.side, -R.up); piece(x, img, P['s.up']); x.restore(); }
  x.restore();
}
// wear/hd<n>.webp: front, side and back beside each other. They are made round the face, so they sit the same over every hairstyle.
const bigs = {}; function bigHead(n) { let i = bigs[n]; if (!i) { i = bigs[n] = new Image(); i.decoding = 'async'; i.src = mark(`wear/hd${n}.webp`); i.onerror = () => setTimeout(() => delete bigs[n], 4000); } return i.complete && i.naturalWidth ? i : null; }
function hat(x, look, v) {
  if (look.a > BIG) { const im = bigHead(look.a - BIG), h = im && im.naturalHeight, k = look.g === 'f' ? 1 : 1.05; if (im) x.drawImage(im, 'fsb'.indexOf(v) * h, 0, h, h, -234 * k, (look.g === 'f' ? 43 : 47) - 234 * k, 468 * k, 468 * k); return; }
 
  const f = look.g === 'f'; x.lineJoin = x.lineCap = 'round';
  if (look.a === 1) { // a folded towel, as bathers wear it
    const y = f ? 38 : 40; x.save(); x.translate(v === 's' ? 0 : 0, y); x.rotate(-.05); x.fillStyle = '#fff'; x.strokeStyle = '#8fa9c4'; x.lineWidth = 4; x.beginPath(); x.roundRect(-58, -26, 116, 34, 12); x.fill(); x.stroke(); x.beginPath(); x.roundRect(-50, -44, 100, 26, 12); x.fill(); x.stroke(); x.strokeStyle = '#ff9cc0'; x.lineWidth = 5; x.beginPath(); x.moveTo(-30, -42); x.lineTo(-30, -21); x.moveTo(-34, -15); x.lineTo(-34, 5); x.stroke(); x.restore();
  } else if (look.a === 2) {
    x.save(); x.translate(v === 's' ? -20 : v === 'b' ? -78 : 78, 84); for (let i = 0; i < 5; i++) { x.save(); x.rotate(i * TAU / 5); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-20, -10, -17, -30, -6, -33); x.lineTo(0, -27); x.lineTo(6, -33); x.bezierCurveTo(17, -30, 20, -10, 0, 0); x.fillStyle = '#ffd3e6'; x.fill(); x.strokeStyle = '#e0608f'; x.lineWidth = 2.5; x.stroke(); x.restore(); } x.fillStyle = '#ffc53d'; x.beginPath(); x.arc(0, 0, 6, 0, TAU); x.fill(); x.restore();
  } else if (look.a === 3) for (const s of v === 's' ? [-14] : [-72, 72]) { const y = f ? 48 : 46; x.beginPath(); x.arc(s, y, 31, 0, TAU); x.fillStyle = '#fff'; x.fill(); x.strokeStyle = '#6b5a66'; x.lineWidth = 4; x.stroke(); if (v !== 'b') { x.beginPath(); x.arc(s, y + 3, 16, 0, TAU); x.fillStyle = '#ffb3cd'; x.fill(); } }
}

/* ---------- the garden: where one can walk ---------- */
// Traced on the painting, in its own pixels; the garden is K times as large.
const K = 1.3, big = p => p.map(([a, b]) => [a * K, b * K]);
const GROUND = [
  [[345, 836], [362, 790], [400, 800], [540, 817], [640, 838], [715, 850], [890, 872], [1040, 890], [1075, 941], [345, 941]],
  [[1205, 500], [1255, 494], [1340, 493], [1400, 492], [1440, 499], [1530, 499], [1520, 512], [1440, 515], [1400, 514], [1350, 513], [1325, 526], [1320, 576], [1205, 570], [1200, 540], [1222, 530]]
].map(big);
const POOL = big([[465, 600], [462, 570], [450, 553], [537, 550], [545, 525], [620, 514], [735, 512], [830, 512], [880, 515], [960, 520], [965, 530], [1000, 535], [1075, 545], [1140, 550], [1200, 558], [1200, 566], [1320, 572], [1402, 584], [1398, 625], [1240, 630], [1216, 642], [1214, 698], [1150, 701], [1105, 714], [1080, 738], [1040, 752], [1000, 757], [960, 764], [905, 808], [886, 850], [888, 874], [830, 868], [715, 852], [640, 840], [540, 819], [400, 802], [362, 790], [362, 757], [480, 750], [529, 737], [530, 700], [505, 645], [480, 610]]);
// Rocks to climb and sit on: the outline, then the seats. What is nearer than somebody hides them; lowest edge decides.
const ROCKS = [
  [[[352, 592], [400, 590], [450, 599], [478, 612], [500, 645], [518, 690], [527, 735], [480, 748], [420, 753], [352, 755]], [440, 632]],
  [[[505, 645], [530, 622], [560, 612], [600, 607], [640, 609], [690, 621], [720, 643], [748, 682], [738, 695], [712, 702], [690, 722], [600, 724], [545, 715], [528, 695]], [590, 640], [676, 652]],
  [[[713, 745], [735, 705], [760, 687], [795, 679], [850, 683], [900, 695], [940, 715], [963, 740], [900, 755], [890, 767], [830, 765], [760, 757]], [790, 708], [885, 720]],
  [[[888, 850], [905, 810], [930, 782], [960, 766], [1000, 758], [1062, 758], [1062, 880], [1040, 886], [980, 885], [900, 868]], [985, 790]],
  [[[1058, 900], [1058, 795], [1068, 765], [1088, 740], [1110, 716], [1150, 704], [1222, 699], [1218, 647], [1250, 635], [1320, 631], [1395, 637], [1425, 650], [1424, 941], [1100, 941], [1080, 915]], [1145, 742]],
  [[[296, 520], [330, 500], [350, 493], [385, 490], [410, 510], [440, 535], [458, 575], [465, 600], [400, 600], [364, 592], [330, 560]], [380, 524]],
  [[[420, 520], [440, 503], [480, 495], [510, 500], [527, 525], [537, 548], [490, 552], [450, 550]], [482, 513]],
  [[[1073, 540], [1075, 505], [1088, 498], [1100, 465], [1120, 440], [1160, 432], [1195, 440], [1205, 465], [1204, 495], [1150, 510], [1145, 550], [1080, 546]], [1155, 452]],
  [[[962, 528], [975, 500], [990, 491], [1060, 500], [1076, 505], [1072, 540], [1000, 533]], [1022, 506]],
  [[[880, 490], [900, 465], [925, 447], [960, 445], [985, 465], [1000, 485], [975, 505], [960, 518], [880, 512]], [945, 463]],
  [[[733, 470], [745, 450], [790, 436], [820, 445], [835, 475], [835, 510], [735, 510]], [786, 452]],
  [[[1320, 570], [1325, 535], [1340, 520], [1360, 512], [1400, 515], [1435, 520], [1440, 535], [1415, 545], [1402, 585]], [1372, 528]],
  [[[1397, 640], [1402, 590], [1415, 560], [1435, 545], [1475, 539], [1475, 600], [1440, 650]], [1448, 560]]
].map(([p, ...at]) => ({ p: big(p), at: big(at), low: Math.max(...p.map(q => q[1])) * K }));
const SEATS = ROCKS.flatMap(r => r.at.map(([x, y]) => ({ x, y, r, gy: Math.min(H, (y + r.low) / 2) }))); // gy: as large as somebody standing there on the ground
const LANTERN = big([[193, 575], [232, 565], [230, 557], [310, 557], [312, 570], [362, 578], [362, 590], [357, 600], [357, 770], [360, 802], [345, 804], [290, 826], [262, 826], [180, 800], [190, 770]]);
const inside = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [d, e] = p[j]; if ((b > y) !== (e > y) && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
const C = 12, GW = Math.ceil(W / C), GH = Math.ceil(H / C), grid = new Uint8Array(GW * GH); // 0 blocked, 1 ground, 2 water
for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const x = i * C + C / 2, y = j * C + C / 2; grid[j * GW + i] = ROCKS.some(q => inside(q.p, x, y)) ? 0 : inside(POOL, x, y) ? 2 : GROUND.some(p => inside(p, x, y)) ? 1 : 0; }
const cell = (x, y) => clamp(Math.floor(y / C), 0, GH - 1) * GW + clamp(Math.floor(x / C), 0, GW - 1), kind = (x, y) => grid[cell(x, y)];
function nearest(x, y) { if (kind(x, y)) return [x, y]; let best = null, bd = 1e9; for (let k = 0; k < grid.length; k++) if (grid[k]) { const a = (k % GW) * C + 6, b = Math.floor(k / GW) * C + 6, d = (a - x) ** 2 + (b - y) ** 2 * 1.5; if (d < bd) { bd = d; best = [a, b]; } } return best; }
function route(x0, y0, x1, y1) {
  [x0, y0] = nearest(x0, y0); [x1, y1] = nearest(x1, y1); const s = cell(x0, y0), e = cell(x1, y1), cost = new Float32Array(grid.length).fill(1e9), from = new Int32Array(grid.length).fill(-1), open = [[0, s]]; cost[s] = 0;
  while (open.length) {
    let b = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[b][0]) b = i; const [, k] = open.splice(b, 1)[0]; if (k === e) break; const i = k % GW, j = Math.floor(k / GW);
    for (let dj = -1; dj < 2; dj++) for (let di = -1; di < 2; di++) { const a = i + di, c = j + dj, n = c * GW + a; if (!di && !dj || a < 0 || c < 0 || a >= GW || c >= GH || !grid[n] || di && dj && (!grid[j * GW + a] || !grid[c * GW + i])) continue; const v = cost[k] + (di && dj ? 1.41 : 1) + (grid[n] !== grid[k] ? 4 : 0); if (v < cost[n]) { cost[n] = v; from[n] = k; open.push([v + Math.hypot(a - e % GW, c - Math.floor(e / GW)), n]); } }
  }
  if (cost[e] > 1e8) return []; const p = [[x1, y1]]; for (let k = from[e]; k >= 0 && k !== s; k = from[k]) p.unshift([(k % GW) * C + 6, Math.floor(k / GW) * C + 6]);
  // Straighten: drop corners that can be walked past directly.
  const clear = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5), z = kind(...a); for (let i = 1; i < n; i++) if (kind(lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)) !== z) return false; return kind(...b) === z; };
  const out = []; let at = [x0, y0], i = 0; while (i < p.length) { let j = p.length - 1; while (j > i && !clear(at, p[j])) j--; out.push(p[j]); at = p[j]; i = j + 1; }
  // Round the corners, as long as the shortcut stays on walkable ground.
  const soft = []; for (let i = 0; i < out.length; i++) {
    const a = i ? out[i - 1] : [x0, y0], b = out[i], c = out[i + 1]; if (!c) { soft.push(b); break; }
    const la = Math.hypot(b[0] - a[0], b[1] - a[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), d = Math.min(46, la / 2, lc / 2), p = [lerp(b[0], a[0], d / (la || 1)), lerp(b[1], a[1], d / (la || 1))], q = [lerp(b[0], c[0], d / (lc || 1)), lerp(b[1], c[1], d / (lc || 1))], bend = [];
    for (let k = 0; k <= 5; k++) { const t = k / 5; bend.push([0, 1].map(m => (1 - t) ** 2 * p[m] + 2 * t * (1 - t) * b[m] + t * t * q[m])); }
    if (bend.every(e => kind(...e) === kind(...b))) soft.push(...bend); else soft.push(b);
  }
  return soft;
}
const size = y => .22 + (clamp(y, 600, 1200) - 600) * .38 / 600, sizeOf = p => p.z || size(p.gy || p.y); // z: a size of its own, for people outside the garden

/* ---------- people ---------- */
const all = new Map(), muted = new Set(); let me = null, on = false, view = { s: 1, x: 0, y: 0 }, off = [], last = 0, sentAt = 0, sendT = 0, air = 'eve', splash = [];
const START = [900, 1165];
const person = (c, n, look, x, y) => ({ mood: 0, want: 0, wantEnd: 0, swap: 0, heard: 0, ph: Math.random() * 60, c, n, look, x, y, path: [], dir: 'f', walk: 0, step: 0, act: '', pose: '', k: 0, kv: 0, wind: 0, sq: 0, sv: 0, st: 0, up: 0, nod: 0, nv: 0, actEnd: 0, blink: 0, nextBlink: 1, eye: [0, 0], eyeTo: [0, 0], nextEye: 0, wet: kind(x, y) === 2 ? 1 : 0, sink: kind(x, y) === 2 ? 1 : 0, v: 0, turn: 0, flip: 1, deep: 0, still: 0, hop: 0, say: '', sayEnd: 0, lv: 1, gold: '', seen: Date.now(), on: 0, leap: null, jump: 0, gy: 0, low: 0, lay: 0, nap: 5, napAt: 0, wasX: x, rise: 0, drag: 0, dv: 0, airy: 0, av: 0 });
// A seat on a rock is reached with a leap from the nearest spot beside it: the last point of the path then carries the seat's number, and -1 leads down again.
function go(p, x, y, seat = 0) {
  const up = p.leap ? p.leap.to : p.on; let at = [p.x, p.y], first = [];
  if (up) { const s = SEATS[up - 1], f = nearest(s.x, s.y); if (seat === up) return 0; at = f; first = [[...f, -1]]; p.on = up; } else if (p.leap) { at = nearest(p.x, p.y); first = [[...at, -1]]; }
  p.leap = null; const s = SEATS[seat - 1], r = s ? route(...at, ...nearest(s.x, s.y)) : route(...at, x, y); if (s) r.push([s.x, s.y, seat]); p.path = [...first, ...r]; p.act = ''; p.next = ''; return p.path.length;
}
function perchOn(p, seat) { const s = SEATS[seat - 1]; Object.assign(p, { x: s.x, y: s.y, on: seat, gy: s.gy, low: s.r.low + .5, wet: 0, sink: 0, path: [], leap: null, jump: 0 }); act(p, 'sit'); }
function drops(p, n = 9) { const s = sizeOf(p) / .55; for (let i = 0; i < n; i++) splash.push({ x: p.x + (Math.random() - .5) * 40 * s, y: p.y, vx: (Math.random() - .5) * 90 * s, vy: (-60 - Math.random() * 90) * s, a: 0, r: 3.2 * s }); }
function leapTo(p, dt) {
  const [x, y, n] = p.path[0], s = SEATS[n - 1]; if (!p.leap) { p.leap = { x: p.x, y: p.y, gy: p.gy || p.y, k: 0, to: Math.max(0, n) }; if (p.wet) { drops(p); p.wet = 0; } if (Math.abs(x - p.x) > 12) p.dir = x > p.x ? 'r' : 'l'; p.low = Math.max(p.low, s ? s.r.low + .5 : 0); p.v = 0; }
  const l = p.leap, k = l.k = Math.min(1, l.k + dt / .55), e = k * k * (3 - 2 * k); p.x = lerp(l.x, x, e); p.y = lerp(l.y, y, e); p.gy = lerp(l.gy, s ? s.gy : y, e); p.jump = Math.sin(k * Math.PI) * 90; if (k < 1) return;
  p.path.shift(); p.leap = null; p.jump = 0; p.sv += 1.7; p.on = Math.max(0, n); if (s) { p.low = s.r.low + .5; p.dir = 'f'; if (!p.path.length) act(p, 'sit'); } else { p.gy = p.low = 0; if (kind(x, y) === 2) { p.wet = 1; drops(p); } } if (p === me) tell();
}
const NAPS = ['คว่ำ', 'ตะแคงกอดหมอน', 'ขดตัว', 'กอดหมอน', 'หงาย'], lies = a => /^lie[1-5]?$/.test(a); // the ways to lie: lie1 to lie5; lie alone is what older pages send
function act(p, a) { if (lies(a)) { if (p.lay < .5) p.napAt = performance.now() / 1000; p.nap = +a[3] || 5; } p.act = a; p.dir = 'f'; p.actEnd = a === 'sit' || lies(a) ? Infinity : performance.now() / 1000 + (['dance', 'six'].includes(a) ? 8 : a === 'spin' ? 9 : 2.6); }
// The jumping turn: crouch, once round in the air, land softly, arm up. Four times over.
const SPIN = 1.9, bump = (a, from, to) => a > from && a < to ? Math.sin((a - from) / (to - from) * Math.PI) : 0;
function leap(p) {
  const a = p.st % SPIN / SPIN, z = clamp((a - .14) / .32, 0, 1), k = clamp(p.k, 0, 1), on = p.act === 'spin', turn = z * z * (3 - 2 * z) * 4, side = Math.round(turn), air = z > 0 && z < 1;
  return { up: 4 * z * (1 - z) * (p.wet ? 34 : 96) * k, sq: (.06 * (bump(a, 0, .15) + bump(a, .45, .6)) - (air ? .03 * Math.abs(1 - 2 * z) : 0)) * k, dir: on && air ? 'flbrf'[side] : p.dir, flip: on && air ? Math.cos((turn - side) * Math.PI / 2) : p.flip, arm: Math.min(1, bump(a, .5, 1) * 1.5) * k };
}
// Pulling a face: it stays a while and goes by itself. The eyes shut for a blink, and it is there.
const FACES = ['ยิ้ม', 'ขยิบตา', 'หัวเราะ', 'โกรธ', 'ตกใจ', 'ร้องไห้', 'ง่วงนอน', 'ตาเป็นประกาย', 'เขินอาย', 'ยิ้มกริ่ม'];
function pull(p, n) { p.want = n; p.wantEnd = performance.now() / 1000 + 3; if (n) { p.dir = p.path.length ? p.dir : 'f'; Outfit.faces(); } }
function told(p, n) { n = int(n, FACES.length + 1) ? n : 0; if (n !== p.heard) { p.heard = n; pull(p, n); } } // what another player says about the own face
function live(p, dt, t) {
  if (p.want && t > p.wantEnd) p.want = 0;
  // Speed builds up and dies down instead of jumping; what is left of a step carries on past each corner.
  let rest = 0, from = [p.x, p.y]; for (const e of p.path) { rest += Math.hypot(e[0] - from[0], (e[1] - from[1]) * 1.25); from = e; }
  // Lying down goes by way of sitting and leaning over; getting up is the same backwards, and only then does anybody walk off.
  p.lay = clamp(p.lay + dt * (lies(p.act) ? .55 : -1.15), 0, 1); const held = p.lay > .12, want = p.path.length && !held ? Math.min(sizeOf(p) * (p.wet ? 220 : 325) * (p.quick || 1), 26 + rest * 3.4) : 0; p.v += (want - p.v) * (1 - Math.exp(-dt * (want < p.v ? 14 : 7)));
  if (held) p.dir = 'f'; else if (p.path.length && p.path[0][2]) leapTo(p, dt);
  else if (p.path.length) {
    let go = p.v * dt, x0 = p.x, y0 = p.y;
    while (go > 0 && p.path.length && !p.path[0][2]) { const [a, b] = p.path[0], d = Math.hypot(a - p.x, (b - p.y) * 1.25); if (d <= go || d < .5) { p.x = a; p.y = b; p.path.shift(); go -= d; } else { p.x += (a - p.x) * go / d; p.y += (b - p.y) * go / d; go = 0; } }
    // The way she faces follows the way walked a moment late and with some reluctance, so that a bend in the path does not make her turn to and fro.
    const dx = p.x - x0, dy = p.y - y0, m = Math.hypot(dx, dy); if (m > .001) { const k = p.walk < .3 ? 1 : 1 - Math.exp(-dt * 10); p.hx = lerp(p.hx || 0, dx / m, k); p.hy = lerp(p.hy || 0, dy / m, k); const ax = Math.abs(p.hx), ay = Math.abs(p.hy), dir = ax > ay * ('rl'.includes(p.dir) ? .62 : 1.15) ? p.hx > 0 ? 'r' : 'l' : p.hy > 0 ? 'f' : 'b'; if (dir !== p.dir) { p.dir = dir; p.flip = .86; } }
    const was = p.wet, now = p.z ? 1 : kind(p.x, p.y); if (now && (now === 2) !== !!was) { p.hop = 1; p.wet = now === 2 ? 1 : 0; drops(p); if (p === me && now === 2) app.beep(300, 420, 240); }
    // The legs keep pace with the ground covered, so the feet do not slide.
    p.step += p.v * dt / sizeOf(p) * (p.wet ? .029 : .0266); p.still = 0;
  } else { p.still += dt; if (p.still > (p.wet ? .5 : 1.4) && p.dir !== 'f' && !p.act) { p.dir = 'f'; p.flip = .72; } }
  const pace = p.path.length ? Math.min(1, p.v / (sizeOf(p) * 180)) : 0; p.walk += (pace - p.walk) * (1 - Math.exp(-dt * 10)); if (p.walk < .004) p.walk = 0;
  p.flip += (1 - p.flip) * (1 - Math.exp(-dt * 14)); p.sink += (p.wet - p.sink) * (1 - Math.exp(-dt * 6)); if (Math.abs(p.wet - p.sink) < .004) p.sink = p.wet;
  const hop0 = p.hop; p.hop = Math.max(0, p.hop - dt * 2.2); p.deep = lerp(p.deep, p.wet && p.still > 1 && !p.act ? 1 : 0, Math.min(1, dt * 1.8));
  if (p.next && !p.path.length && !held) { act(p, p.next); p.next = ''; }
  if (p.on && !p.act && !p.path.length) act(p, 'sit'); // back to sitting after a wave or a dance on the rock
  if (p.act && t > p.actEnd) { p.did = p.act; p.didAt = t; p.act = ''; } p.up = p.jump; if (p.pose === 'spin') { p.st = t - p.t0; if (p.st >= SPIN * 4 && p.act === 'spin') { p.did = 'spin'; p.didAt = t; p.act = ''; } p.up += leap(p).up; }
  // How cloth and hair lag behind: a soft spring pulled back by speed, and one lifted by falling.
  const rise = Math.sin(p.hop * Math.PI) ** 2 * 34 + p.up, vx = clamp((p.x - p.wasX) / Math.max(dt, .004) / (sizeOf(p) * 325), -1.2, 1.2), vy = clamp((rise - p.rise) / Math.max(dt, .004) / 420, -1, 1); p.wasX = p.x; p.rise = rise;
  for (let left = Math.min(dt, .1); left > 1e-6; left -= .01) { const h = Math.min(.01, left); p.dv += ((-vx - p.drag) * 90 - p.dv * 8) * h; p.drag += p.dv * h; p.av += ((-vy + (p.pose === 'spin' && p.up > 2 ? .5 : 0) - p.airy) * 130 - p.av * 11) * h; p.airy += p.av * h; }
  // Poses move on springs: a small wind-up the other way, a little past the mark, then rest. The old pose lets go before the next begins.
  if (p.pose !== p.act && Math.abs(p.k) < .06) { p.pose = p.act; p.k = 0; p.kv = 0; p.st = 0; p.t0 = t; p.wind = p.act ? .13 : 0; }
  // Landing and stopping press the body down a touch; it springs back to its own shape. The head follows a moment late.
  if (hop0 > 0 && !p.hop) p.sv += 1.7; if (p.path.length) p.run = p.walk > .6; else if (p.run && p.walk < .5) { p.run = false; p.sv += .4; }
  p.wind = Math.max(0, p.wind - dt); const to = !p.pose || p.pose !== p.act ? 0 : p.wind ? -.14 : 1, stiff = p.path.length ? 700 : 240, damp = to ? 21 : 2 * Math.sqrt(stiff);
  for (let left = Math.min(dt, .1); left > 1e-6; left -= .008) { const h = Math.min(.008, left); p.kv += ((to - p.k) * stiff - p.kv * damp) * h; p.k += p.kv * h; p.sv += (-p.sq * 420 - p.sv * 22) * h; p.sq += p.sv * h; p.nv += (-p.nod * 150 - p.nv * 11) * h; p.nod += p.nv * h; }
  p.nextBlink -= dt; if (p.nextBlink < 0) p.nextBlink = p.deep > .8 && Math.random() < .5 ? 3.5 : 2 + Math.random() * 3; const nap = p.deep > .8 && p.nextBlink > 3 ? 1 : 0;
  p.blink = nap ? Math.min(1, p.blink + dt * 5) : p.nextBlink < .16 ? 1 - Math.abs(p.nextBlink - .08) / .08 : Math.max(0, p.blink - dt * 7);
  if (p.want !== p.mood) { p.swap += dt; p.blink = Math.max(p.blink, Math.min(1, p.swap / .07)); if (p.swap > .09) { p.mood = p.want; p.swap = 0; p.blink = p.mood ? 0 : 1; } }
  p.nextEye -= dt; if (p.nextEye < 0) { p.nextEye = 1 + Math.random() * 2.5; p.eyeTo = p.walk ? [0, 0] : [(Math.random() - .5) * 2, (Math.random() - .5) * 1.4]; } p.eye = [lerp(p.eye[0], p.eyeTo[0], Math.min(1, dt * 9)), lerp(p.eye[1], p.eyeTo[1], Math.min(1, dt * 9))]; trot(p, dt, t);
}
// The pet keeps to one side of whoever it belongs to and trots after them, by the shortest way over ground that can be walked on. It never climbs a rock: it waits below.
function trot(p, dt, t) {
  const k = p.look?.pt; if (!k) { p.pet = null; return; } const s = sizeOf(p), far = p.lay > .5 ? 330 * s : (Pets.stage(k[1]) > 3 ? 184 : 156) * s, spotFor = side => { let [gx, gy] = [p.x, p.y]; if (!p.z && (p.on || p.leap)) [gx, gy] = nearest(p.x, p.y); let a = gx + side * far; if (p.z ? a < 34 || a > p.wide - 34 : a < 20 || a > W - 20) a = gx - side * far; return p.z ? [a, gy + .5] : nearest(a, gy + 3); };
  let q = p.pet; if (!q || q.id !== k[0]) { const [x, y] = spotFor(p.x % 2 > 1 ? 1 : -1); q = p.pet = { x, y, to: [x, y], at: 0, v: 0, step: 0, walk: 0, dir: 1, go: false, sink: 0, ph: Math.random() * 9, hop: 0 }; } q.id = k[0]; q.lv = k[1]; q.n = k[2]; q.z = p.z; q.s = p.z || size(q.y);
  if (t > q.at) { q.at = t + .15; q.to = spotFor(q.x < p.x ? -1 : 1); } const dx = q.to[0] - q.x, dy = q.to[1] - q.y, d = Math.hypot(dx, dy); if (d > 900 * s) { [q.x, q.y] = q.to; q.v = 0; return; } if (d > 75 * s) q.go = true; else if (d < 6 * s) q.go = false;
  const want = q.go ? Math.min(s * 430 * (p.quick || 1), 20 + d * 3) : 0; q.v += (want - q.v) * (1 - Math.exp(-dt * 8)); if (q.go && d > .01) { const m = Math.min(d, q.v * dt); q.x += dx / d * m; q.y += dy / d * m; if (Math.abs(dx) > 3 * s) q.dir = dx > 0 ? 1 : -1; } else q.dir = p.x > q.x ? 1 : -1;
  q.walk += ((q.go ? Math.min(1, q.v / (s * 150)) : 0) - q.walk) * (1 - Math.exp(-dt * 10)); q.tw = (q.tw ?? q.dir) + clamp(q.dir - (q.tw ?? q.dir), -dt * 11, dt * 11); q.step += q.v * dt / s / Pets.stride(Pets.stage(q.lv)) / (1 + q.v / s / 500) * TAU; const wet = !p.z && kind(q.x, q.y) === 2 ? 1 : 0; q.sink += (wet - q.sink) * (1 - Math.exp(-dt * 6)); q.rest = q.go ? 0 : (q.rest || 0) + dt; q.mood = ['dance', 'six', 'spin', 'wave'].includes(p.act) ? 'happy' : p.lay > .8 || q.rest > 40 ? 'sleep' : q.rest > 3 && Math.sin(t * .6 + q.ph) > .85 ? 'happy' : ''; q.jump = q.mood === 'happy' && p.act ? Math.abs(Math.sin(t * 6)) * 30 : 0;
}
function drawPet(x, q, t) {
  const s = q.s * (Pets.kind(q.id) === 2 ? .98 : 1.08), st = Pets.stage(q.lv), o = { who: q, t: t + q.ph, walk: q.walk, step: q.step, mood: q.mood, blink: (t + q.ph) % 3.4 < .15 ? 1 : 0 }, w = q.sink, tw = q.tw ?? q.dir, way = Math.abs(tw) < .3 ? .3 * q.dir : tw; x.save(); x.translate(q.x, q.y - q.jump * s); x.scale(s, s);
  if (w > .02) { x.save(); x.beginPath(); x.rect(-400, -600, 800, 603); x.clip(); x.translate(0, 46 * w + Math.sin(t * 2 + q.ph) * 3); x.scale(way, 1); Pets.draw(x, q.id, st, o); x.restore(); for (let i = 0; i < 2; i++) { const r = (t * .5 + i / 2) % 1; x.globalAlpha = (1 - r) * .55 * w; x.strokeStyle = '#dff8ff'; x.lineWidth = 4; x.beginPath(); x.ellipse(0, 2, 66 + r * 56, 15 + r * 14, 0, 0, TAU); x.stroke(); } } else { x.scale(way, 1); Pets.draw(x, q.id, st, o); } x.restore();
}
function petTag(x, q, a, b, k = 1) { x.save(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `600 ${11 * k}px Anuphan, "Noto Sans Thai", Tahoma, sans-serif`; const w = x.measureText(q.n).width + 12; x.fillStyle = Pets.of(q.id) === 3 ? 'rgba(122,70,0,.86)' : 'rgba(24,18,52,.62)'; x.beginPath(); x.roundRect(a - w / 2, b, w, 16 * k, 8 * k); x.fill(); x.fillStyle = Pets.of(q.id) === 3 ? '#ffe9a0' : '#fff'; x.fillText(q.n, a, b + 8.5 * k); x.restore(); }
const ease = (v, a, b) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
// Somebody lying down, or on the way: first a seat on the ground, then over to the side, the big head sinking onto a hand or a pillow, the body stretched out beside it.
// Head and body are drawn apart, each with its own turn; hair that hangs down spreads over the ground. Awake for a moment, then asleep: letters rise, or a bubble at the nose.
function nap(x, p, q, t) {
  const u = p.lay, n = p.nap, look = p.look, R = RIG[look.g], a = ease(u, .35, .95), sit = ease(u, 0, .35) * (n === 3 ? 1 - .12 * a : 1 - ease(u, .4, .75)), robe = Outfit.robe(look), seen = performance.now() / 1000 - p.napAt - 2, turn = seen % 38, up = !lies(p.act), soft = [0, 0, 30, 0, 46, 32][n] * (p.wet ? 0 : 1), breath = Math.sin(t * 1.6 + p.ph) * a;
  const drowsy = up || seen < 2.6 || turn > 35, blink = drowsy ? .42 + .3 * Math.sin(t * 1.7) ** 6 : 1, bubble = !drowsy && turn > 18, view = a > .62 && sit < .05 ? n === 1 ? 'l' : n === 5 ? 'r' : 'f' : 'f', hold = a > .6 && view === 'f' && n < 5 && n > 1 && !robe;
  const base = { ...q, mood: 0, dir: view, act: 'sit', k: sit, walk: 0, tilt: 0, look: a > .3 ? [0, 0] : q.look, blink: Math.max(q.blink, blink * ease(a, .2, .9)), raise: hold ? n === 3 ? 4.75 : 4.45 : 0 }, sunk = sit * R.sit;
  const spine = R.hip - R.neck, hip = [lerp(0, n === 3 ? 34 : 52, a), lerp(-(R.foot - R.hip) + sunk, n === 3 ? -60 : -56, a)], lean = -a * (n === 3 ? 1.3 : 1.46), len = 1 - .1 * a, neck = [hip[0] + Math.sin(lean) * spine * len, hip[1] - Math.cos(lean) * spine * len], nod = -a * [0, .6, .5, .56, .42, .4][n] + (1 - a) * q.tilt, sink = a * (46 - soft);
  const trunk = f => { x.save(); x.translate(...hip); x.rotate(lean); x.scale(1 + breath * .016, len); x.translate(0, R.foot - R.hip - sunk); f(); x.restore(); }, head = f => { x.save(); x.translate(neck[0], neck[1] + sink - breath * 1.5); x.rotate(nod); x.translate(0, R.foot - R.neck - sunk); f(); x.restore(); };
  x.save(); x.translate(44 * a, 0);
  if (soft && a > .5) { const w = n === 4 ? 150 : 112, h = n === 4 ? 40 : 28, cx = neck[0] - (n === 4 ? 46 : 58), c = look.g === 'f' ? ['#fff3f8', '#e7a9c5'] : ['#f3f7ff', '#9db4d8']; x.save(); x.globalAlpha *= ease(a, .5, .8); x.translate(cx, 8 - h); x.beginPath(); x.moveTo(-w * .86, -h * .8); x.bezierCurveTo(-w * .4, -h * 1.45, w * .4, -h * 1.45, w * .86, -h * .8); x.bezierCurveTo(w * 1.08, -h * .95, w * 1.04, -h * .3, w * .97, 0); x.bezierCurveTo(w * 1.04, h * .4, w * 1.06, h * 1.05, w * .86, h * .9); x.bezierCurveTo(w * .4, h * 1.2, -w * .4, h * 1.2, -w * .86, h * .9); x.bezierCurveTo(-w * 1.06, h * 1.05, -w * 1.04, h * .4, -w * .97, 0); x.bezierCurveTo(-w * 1.04, -h * .3, -w * 1.08, -h * .95, -w * .86, -h * .8); x.lineJoin = 'round'; x.lineWidth = 5; x.strokeStyle = c[1]; x.fillStyle = c[0]; x.fill(); x.stroke(); x.restore(); }
  // hair, wings and gowns: as they are above the ground, flattened below it
  const spread = (floor, k, f) => { if (a < .05) return f(); x.save(); x.beginPath(); x.rect(-600, -900, 1200, 901 + floor); x.clip(); f(); x.restore(); x.save(); x.beginPath(); x.rect(-600, floor, 1200, 300); x.clip(); x.translate(0, floor); x.scale(1, lerp(1, k, a)); x.translate(0, -floor); f(); x.restore(); };
  spread(4 - soft * .5, .22, () => head(() => figure(x, look, { ...base, dir: 'f', only: 'hair' }))); const torso = () => trunk(() => figure(x, look, { ...base, act: view === 'l' ? 'wave' : 'sit', k: view === 'l' ? 1 : sit, only: 'body' })); if (robe || look.w && look.w[6]) spread(10, .24, torso); else torso();
  head(() => { figure(x, look, { ...base, dir: 'f', only: 'head' }); if (bubble && a === 1) { const r = 9 + 15 * (.5 + .5 * Math.sin(t * 1.6 + p.ph)); x.translate(16, -(R.foot - R.neck) - 34); x.beginPath(); x.arc(r * .8, r * .5, r, 0, TAU); x.fillStyle = 'rgba(214,240,255,.72)'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#6f9fc9'; x.stroke(); x.beginPath(); x.arc(r * .5, r * .15, r * .22, 0, TAU); x.fillStyle = '#fff'; x.fill(); } });
  if (hold) trunk(() => { x.translate(-6, 24);  figure(x, look, { ...base, only: 'arm' }); });
  if (a === 1 && !drowsy && !bubble) for (let i = 0; i < 3; i++) { const z = (t * .3 + i / 3) % 1; x.save(); x.globalAlpha *= Math.min(1, z * 5, (1 - z) * 3); x.translate(neck[0] + 46 + z * 62 + Math.sin(z * 7) * 7, -205 - z * 135); x.rotate(.12); x.font = `700 ${26 + z * 34}px Mali, Anuphan, sans-serif`; x.textAlign = 'center'; x.lineJoin = 'round'; x.lineWidth = 9; x.strokeStyle = '#4b4a7d'; x.fillStyle = '#e6ecff'; x.strokeText('Z', 0, 0); x.fillText('Z', 0, 0); x.restore(); }
  if (a === 1 && drowsy && !up) { x.lineWidth = 6; x.lineCap = 'round'; x.strokeStyle = '#4b4a7d'; for (const k of [0, 1, 2]) { const b = -1.15 + k * .38; x.beginPath(); x.moveTo(neck[0] + 48 + Math.cos(b) * 34, -212 + Math.sin(b) * 34); x.lineTo(neck[0] + 48 + Math.cos(b) * 54, -212 + Math.sin(b) * 54); x.stroke(); } }
  x.restore();
}
// New clothes are put on once their pictures are there; until then what was worn stays on (box remembers it), so that nobody blinks back to the starter.
function settled(l, box) {
  if (!l || !l.w || Outfit.whole(l.g, l.w)) { if (l) box.held = { ...l, w: l.w ? l.w.slice() : 0 }; box.since = 0; return l; }
  const now = performance.now(); if (!box.since) box.since = now; const h = box.held; if (now - box.since > (h ? 8000 : 3000)) return l; // the pictures do not come
  return h ? h.g === l.g ? { ...l, w: h.w } : { ...h, fx: l.fx } : null;
}
// In the water everybody wears the starter's clothes, all in white; hair, face, wings and effects stay. Out of it they have their own on again.
const bathing = l => ({ ...l, s: 0, p: 'w', w: l.w ? l.w.map((v, i) => [1, 2, 3, 7].includes(i) ? 0 : v) : l.w });
function drawPerson(x, p, t) {
  const wet = p.sink > (p.bath ? .25 : .45); if (!wet) p.bath = null; else if (p.bath?.of !== p.look) p.bath = { of: p.look, l: bathing(p.look), box: {} };
  const real = p.look, l = p.bath ? settled(p.bath.l, p.bath.box) || p.bath.l : settled(real, p.box || (p.box = {})); if (!l) return; if (l === real) return drawDressed(x, p, t); p.look = l; try { return drawDressed(x, p, t); } finally { p.look = real; }
}
function drawDressed(x, p, t) {
  const j = p.pose === 'spin' ? leap(p) : null, s = sizeOf(p), q = { dir: p.dir, flip: p.flip, walk: p.walk, step: p.step, act: p.pose, k: p.k, t: t + p.ph, blink: p.blink, mood: p.mood, look: p.eye, warm: p.deep, tilt: Math.sin(t * .7 + p.ph) * .03 * (1 - p.walk) - p.nod, drag: p.drag, airy: p.airy, small: s * (p.z ? 1 : view.s) < (view.phone && !p.z ? .25 : .36) }, up = (Math.sin(p.hop * Math.PI) ** 2 * 34 + p.up) * s, sq = p.sq + (j ? j.sq : 0), foot = RIG[p.look.g].foot;
  const lie = p.lay, over = ease(lie, .35, .95), wide = 1 + over * 1.9, body = () => { if (lie) nap(x, p, q, t); else figure(x, p.look, q); };
  if (j) { q.dir = j.dir; q.flip = j.flip; q.act = 'wave'; q.k = j.arm; }
  x.save(); x.translate(p.x + (p.slide || 0), p.y - up);
  // On a rock the legs hang down in front.
  const w = p.sink; x.translate(0, p.on && p.pose === 'sit' ? 74 * clamp(p.k, 0, 1.05) * s : 0); x.scale(s * (1 + sq), s * (1 - sq)); const down = w * (1 - over * .8) * (lerp(foot - RIG[p.look.g].wet[0], foot - RIG[p.look.g].wet[1], p.deep) + Math.sin(t * 1.7 + p.ph) * 3), lift = up / s;
  if (w < 1) { x.globalAlpha = 1 - w; x.fillStyle = 'rgba(10,8,24,.38)'; x.beginPath(); x.ellipse(0, 2 + lift - (p.on && p.pose === 'sit' ? 74 * clamp(p.k, 0, 1) : 0), 84 * wide, 20, 0, 0, TAU); x.fill(); x.globalAlpha = 1; }
  const sit = p.pose === 'sit' ? RIG[p.look.g].sit * clamp(p.k, 0, 1) : 0, fx = p.look.fx && Fx.on ? { t: t + p.ph, W: lerp(165, 235, over), H: Math.max(150, lerp(foot - sit, 330, over) - down), walk: p.walk, dir: p.dir, small: q.small, lie: over } : null; if (fx) Fx.draw(x, p.look.fx, false, fx);
  if (w > 0) {
    // The body stands lower than the surface: clip there, and let a little show through the water.
    x.save(); x.beginPath(); x.rect(-600, -900, 1200, 900 + lift); x.clip(); x.translate(0, down); body(); x.restore();
    x.save(); x.translate(0, lift); x.beginPath(); x.ellipse(0, 0, 84 * wide, 46, 0, 0, Math.PI); x.clip(); x.globalAlpha = .28; x.translate(0, down - lift); body(); x.restore();
    x.translate(0, lift); for (let i = 0; i < 3; i++) { const r = (t * .4 + i / 3) % 1; x.globalAlpha = (1 - r) * .55 * w; x.strokeStyle = '#dff8ff'; x.lineWidth = 4; x.beginPath(); x.ellipse(0, 2, 66 * wide + r * 76, 17 + r * 20, 0, 0, TAU); x.stroke(); }
    x.globalAlpha = .5 * w; x.strokeStyle = '#fff'; x.lineWidth = 5; x.beginPath(); x.ellipse(0, 1, 60 * wide, 13, 0, .1, Math.PI - .1); x.stroke();
  } else body();
  if (fx) { x.globalAlpha = 1; x.save(); if (w > 0) x.translate(0, -lift); Fx.draw(x, p.look.fx, true, fx); x.restore(); }
  if (p.pose === 'six' && p.k > .3) for (const m of [-1, 1]) { // a 6 and a 7 ride on the two hands
    const y = down - 268 - m * Math.sin(q.t * 7.5) * 52; x.save(); x.globalAlpha = Math.min(1, (p.k - .3) * 2); x.font = '700 74px Mali, Anuphan, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round'; x.lineWidth = 13; x.strokeStyle = '#4a2a08'; x.fillStyle = m < 0 ? '#ffe27a' : '#ff9fc6'; x.strokeText(m < 0 ? '6' : '7', m * 172, y); x.fillText(m < 0 ? '6' : '7', m * 172, y); x.restore();
  }
  x.restore();
}
const headY = p => { const R = RIG[p.look.g], f = R.foot, s = sizeOf(p); return p.y - s * p.up + (p.on && p.pose === 'sit' ? 74 * p.k * s : 0) - s * lerp(f - 8 - (p.pose === 'sit' ? R.sit * p.k : p.lay ? (f - 215) * ease(p.lay, .35, .95) + R.sit * ease(p.lay, 0, .35) * (1 - ease(p.lay, .35, .95)) : 0), lerp(...R.wet, p.deep) - 10, p.sink) - ((Outfit.halo(p.look.w) ? 62 : 0) + (p.look.a > BIG ? 84 : 0)) * s; };

/* ---------- the picture ---------- */
const cv = $('#spaView'), ctx = cv.getContext('2d', { alpha: false }), LAMPS = [[247, 103, 62], [407, 182, 46], [554, 222, 38], [698, 248, 32], [796, 251, 28], [1157, 185, 74], [1330, 215, 48], [212, 390, 60], [275, 690, 130], [1025, 425, 46], [1367, 450, 46], [1430, 440, 30], [960, 335, 54]].map(l => l.map(v => v * K)), flies = [], puffs = [], petals = [], snow = [];
const soft = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.5, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return c; })();
const warm = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,190,90,.9)'); g.addColorStop(.4, 'rgba(255,150,50,.35)'); g.addColorStop(1, 'rgba(255,120,30,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return c; })();
const path = (x, ps) => { x.beginPath(); for (const p of ps) { p.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); } };
const again = (x, a) => x.drawImage(a.c, a.x, a.y);
function cutOut(bg, ps) { const xs = ps.flat().map(p => p[0]), ys = ps.flat().map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), c = document.createElement('canvas'); c.width = Math.max(...xs) - x0; c.height = Math.max(...ys) - y0; const x = c.getContext('2d'); x.translate(-x0, -y0); path(x, ps); x.clip(); x.drawImage(bg, 0, 0); return { c, x: x0, y: y0 }; }
function scene(x, t, dt) {
  x.drawImage(art.bath, 0, 0, W, H);
  // glints on the water
  x.save(); path(x, [POOL]); x.clip(); x.globalCompositeOperation = 'lighter'; x.lineWidth = 2; for (let i = 0; i < 46; i++) { const a = 480 + (i * 137) % 1340, b = 690 + (i * 61) % 410, k = Math.sin(t * 1.3 + i * 1.7); if (k < 0) continue; x.strokeStyle = `rgba(190,240,235,${k * .2})`; x.beginPath(); x.ellipse(a + Math.sin(t * .5 + i) * 14, b, 16 + 12 * k, 2.5, 0, 0, TAU); x.stroke(); } x.restore();
  const depth = p => p.low || p.y, crowd = [...all.values(), me].filter(Boolean), folk = [...crowd, ...crowd.map(p => p.pet).filter(Boolean)].sort((a, b) => depth(a) - depth(b)), near = art.near.slice().sort((a, b) => a.low - b.low);
  for (const p of folk) { while (near.length && near[0].low < depth(p)) again(x, near.shift()); p.look ? drawPerson(x, p, t) : drawPet(x, p, t); } for (const n of near) again(x, n);
  for (const d of splash) { d.a += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 300 * dt; x.globalAlpha = Math.max(0, 1 - d.a * 1.6); x.fillStyle = '#e6fbff'; x.beginPath(); x.arc(d.x, d.y, d.r, 0, TAU); x.fill(); } x.globalAlpha = 1; splash = splash.filter(d => d.a < .65);
  while (puffs.length < 22) puffs.push({ x: 560 + Math.random() * 1200, y: 690 + Math.random() * 330, a: Math.random(), s: 90 + Math.random() * 120, v: .08 + Math.random() * .1 });
  for (const f of puffs) { f.a += dt * f.v; if (f.a > 1) { f.a = 0; f.x = 560 + Math.random() * 1200; } const r = f.s * (1 + f.a * 1.4); x.globalAlpha = Math.sin(f.a * Math.PI) * (air === 'snow' ? .24 : .14); x.drawImage(soft, f.x + Math.sin(t * .4 + f.s) * 18 - r / 2, f.y - f.a * 210 - r / 2, r, r); } x.globalAlpha = 1;
  // The painting is the garden at dusk; the other hours are laid over it.
  const veil = (how, c) => { x.globalCompositeOperation = how; x.fillStyle = c; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over'; };
  if (air === 'night') { veil('multiply', '#6673b8'); veil('screen', '#05081a'); } else if (air === 'snow') { veil('multiply', '#c4d6f8'); veil('screen', '#1c2540'); } else if (air === 'day') { veil('screen', '#4a4838'); veil('soft-light', 'rgba(255,246,214,.45)'); }
  if (air !== 'day') { x.globalCompositeOperation = 'lighter'; LAMPS.forEach(([a, b, r], i) => { x.globalAlpha = (air === 'night' ? .55 : .16) + Math.sin(t * 5 + i * 2) * .04 + Math.sin(t * 13 + i) * .03; x.drawImage(warm, a - r * 1.5, b - r * 1.5, r * 3, r * 3); }); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
  if (air === 'night') return fireflies(x, t);
  const bits = air === 'snow' ? snow : petals, n = air === 'snow' ? 160 : 34; while (bits.length < n) bits.push({ x: Math.random() * W, y: Math.random() * H, p: Math.random() * 6, s: .6 + Math.random() * .8 });
  for (const f of bits) { f.y += (air === 'snow' ? 60 : 42) * f.s * dt; f.x += (Math.sin(t + f.p) * 24 - 14) * dt; if (f.y > H) { f.y = -10; f.x = Math.random() * (W + 150); } if (f.x < -10) f.x = W; x.save(); x.translate(f.x, f.y); if (air === 'snow') { x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.arc(0, 0, 3.2 * f.s, 0, TAU); x.fill(); } else { x.rotate(t * f.s + f.p); x.scale(f.s, f.s * (.4 + .6 * Math.abs(Math.sin(t * 1.4 + f.p)))); x.fillStyle = '#ffc4dc'; x.beginPath(); x.ellipse(0, 0, 7, 4.5, 0, 0, TAU); x.fill(); } x.restore(); }
}
// Each firefly wanders on slow loops of its own round a bush or the water, and glows up and fades in its own time.
const spark = (() => { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'), g = x.createRadialGradient(48, 48, 0, 48, 48, 48); g.addColorStop(0, 'rgba(255,255,225,1)'); g.addColorStop(.09, 'rgba(240,255,150,1)'); g.addColorStop(.22, 'rgba(200,240,80,.42)'); g.addColorStop(1, 'rgba(150,210,40,0)'); x.fillStyle = g; x.fillRect(0, 0, 96, 96); return c; })();
const NESTS = big([[90, 480], [110, 640], [90, 820], [380, 470], [520, 470], [680, 420], [860, 400], [1040, 400], [1280, 420], [1560, 480], [1600, 620], [1500, 760], [640, 580], [860, 600], [1080, 620], [620, 780], [800, 820], [1250, 580]]);
function fireflies(x, t) {
  while (flies.length < 70) { const [a, b] = NESTS[flies.length % NESTS.length], r = () => Math.random(); flies.push({ x: a + (r() - .5) * 260, y: b + (r() - .5) * 170, p: r() * TAU, q: r() * TAU, a: .16 + r() * .2, b: .13 + r() * .2, w: 40 + r() * 90, g: .5 + r() * .7, s: .6 + r() * .7 }); }
  x.globalCompositeOperation = 'lighter';
  for (const f of flies) {
    const k = Math.max(0, Math.sin(t * f.g + f.q)) ** .7; if (k < .02) continue; const a = f.x + Math.sin(t * f.a + f.p) * f.w + Math.sin(t * f.a * 2.7 + f.q) * f.w * .3, b = f.y + Math.cos(t * f.b + f.q) * f.w * .6 + Math.sin(t * f.b * 3.1 + f.p) * f.w * .2, r = 60 * f.s * (.75 + .25 * k);
    x.globalAlpha = k; x.drawImage(spark, a - r / 2, b - r / 2, r, r);
    if (kind(a, b + 46) === 2) { x.globalAlpha = k * .3; x.drawImage(spark, a - r * .4, b + 46, r * .8, r * .34); } // its light on the water
  }
  x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
}
// The speech of the three top spenders has a frame of gold, silver or bronze: x, y is the top left corner of the white, tip where the speaker is.
const METAL = [['#8a5200', '#f2b632', '#fff6c4', '#e09a16', '#ffdc6b', '#9a5d04'], ['#4d5a75', '#bccadf', '#ffffff', '#8c9bb6', '#e8f0fb', '#55647f'], ['#5f2c0a', '#c9793a', '#ffdfbd', '#a4531c', '#eda76d', '#70380e']], JEWEL = [['#ff7a94', '#a80034'], ['#7fd4ff', '#0b54b8'], ['#8df0b4', '#0a7a44']];
function plaque(x, rank, l, y, w, h, tip, t) {
  const m = METAL[rank - 1], j = JEWEL[rank - 1], e = 5, r = 13, mid = l + w / 2, still = app.calm, rim = (d, r) => x.roundRect(l - d, y - d, w + d * 2, h + d * 2, r), metal = x.createLinearGradient(l - e, y - e, l + w * .6 + e, y + h + w * .3); m.forEach((c, i) => metal.addColorStop(i / 5, c));
  const gem = (a, b, q) => { x.beginPath(); x.arc(a, b, q + 1.6, 0, TAU); x.fillStyle = metal; x.fill(); x.lineWidth = 1; x.stroke(); const g = x.createRadialGradient(a - q * .35, b - q * .4, 0, a, b, q); g.addColorStop(0, '#fff'); g.addColorStop(.35, j[0]); g.addColorStop(1, j[1]); x.fillStyle = g; x.beginPath(); x.arc(a, b, q, 0, TAU); x.fill(); };
  x.save(); x.lineJoin = 'round'; x.strokeStyle = m[0]; x.lineWidth = 1.2; x.fillStyle = metal; tip = clamp(tip, l + 16, l + w - 16);
  x.shadowColor = m[1]; x.shadowBlur = (still ? 9 : 9 + Math.sin(t * 2.4) * 4) * (x.getTransform().a || 1); x.beginPath(); rim(e, r + e); x.fill(); x.shadowBlur = 0; x.shadowColor = 'transparent';
  x.beginPath(); x.moveTo(tip - 9, y + h + e - 1); x.lineTo(tip, y + h + e + 9); x.lineTo(tip + 9, y + h + e - 1); x.fill(); x.stroke(); x.beginPath(); rim(e, r + e); x.fill(); x.stroke();
  if (!still) { const s = l - 60 + (t * .45 + rank * .3) % 1.6 * (w + 120); x.save(); x.beginPath(); rim(e, r + e); x.clip(); const g = x.createLinearGradient(s - 24, 0, s + 24, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.transform(1, 0, -.4, 1, (y + h / 2) * .4, 0); x.fillRect(s - 24, y - e, 48, h + e * 2); x.restore(); }
  x.beginPath(); rim(0, r); x.fillStyle = ['#fffdf2', '#fbfdff', '#fffaf5'][rank - 1]; x.fill(); x.stroke();
  // a crown on top, the number at the corner, stones at the sides
  x.save(); x.translate(mid, y - e + 2); const k = rank === 1 ? 1 : .82; x.scale(k, k); x.beginPath(); x.moveTo(-14, 1); x.lineTo(-18, -12); x.lineTo(-9, -6); x.lineTo(0, -16); x.lineTo(9, -6); x.lineTo(18, -12); x.lineTo(14, 1); x.quadraticCurveTo(0, 5, -14, 1); const g = x.createLinearGradient(-18, 0, 18, 0); m.forEach((c, i) => g.addColorStop(i / 5, c)); x.fillStyle = g; x.fill(); x.stroke(); x.fillStyle = j[0]; for (const [a, b, q] of [[-18, -13, 2], [18, -13, 2], [0, -17, 2.4], [0, -3, 2.6]]) { x.beginPath(); x.arc(a, b, q, 0, TAU); x.fill(); x.stroke(); } x.restore();
  gem(l + w + e - 3, y + h / 2, 2.8); gem(l - e + 3, y + h / 2, 2.8);
  x.beginPath(); x.arc(l + 1, y - 1, 9.5, 0, TAU); x.fillStyle = metal; x.fill(); x.stroke(); x.beginPath(); x.arc(l + 1, y - 1, 7, 0, TAU); x.fillStyle = m[0]; x.fill(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 11px Mali, Anuphan, sans-serif'; x.fillStyle = '#fff'; x.fillText(rank, l + 1, y - .5);
  if (!still) for (let i = 0; i < 5 - rank; i++) { const q = Math.sin(t * 2.6 + i * 2.1); if (q > 0) { const a = l + w * [.93, .2, .72, .4][i], b = i % 2 ? y + h + e - 2 : y - e + 1, d = 6.5 * q; x.fillStyle = '#fff'; x.beginPath(); x.moveTo(a, b - d); x.quadraticCurveTo(a, b, a + d, b); x.quadraticCurveTo(a, b, a, b + d); x.quadraticCurveTo(a, b, a - d, b); x.quadraticCurveTo(a, b, a, b - d); x.fill(); } }
  x.restore();
}
// The title over a name: a, bottom = the middle of its lower edge. Answers how much room it takes.
function titled(x, a, bottom, small) {
  const h = small ? 17 : 21, s = 'เทพเจ้าเกลือ'; x.save(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 ${small ? 11 : 13}px Anuphan, "Noto Sans Thai", Tahoma, sans-serif`; const w = x.measureText(s).width + (small ? 26 : 32), l = a - w / 2, y = bottom - h, g = x.createLinearGradient(l, 0, l + w, 0); for (const [i, c] of ['#d3efff', '#ffffff', '#bfe6ff', '#ffffff', '#d3efff'].entries()) g.addColorStop(i / 4, c);
  x.shadowColor = '#7fd0ff'; x.shadowBlur = 8; x.fillStyle = g; x.beginPath(); x.roundRect(l, y, w, h, h / 2); x.fill(); x.shadowBlur = 0; x.strokeStyle = '#e0a62c'; x.lineWidth = 1.5; x.stroke(); x.fillStyle = '#14456e'; x.fillText(s, a, y + h / 2 + .5);
  for (const m of [-1, 1]) { const c = a + m * (w / 2 - (small ? 7 : 9)), r = small ? 2.6 : 3.3; x.save(); x.translate(c, y + h / 2); x.rotate(.5 * m); x.fillStyle = '#fff'; x.strokeStyle = '#3d9ad1'; x.lineWidth = 1; x.beginPath(); x.rect(-r, -r, r * 2, r * 2); x.fill(); x.stroke(); x.restore(); } x.restore(); return h + 3;
}
// The title of the three top spenders over the head: gold with wings, a crown and rays, silver with less of it, copper with the least. All of them glitter.
// The plate is painted once at three times its size; the light, the glow and the stars move. k is the size, bottom the lower edge; answers how much room it takes.
const HON = [{ w: 172, h: 32, up: 25, side: 46, f: 18, stars: 10 }, { w: 152, h: 27, up: 17, side: 31, f: 16, stars: 7 }, { w: 138, h: 23, up: 9, side: 15, f: 14.5, stars: 5 }], honours = [], star4 = (x, a, b, d) => { x.beginPath(); x.moveTo(a, b - d); x.quadraticCurveTo(a, b, a + d, b); x.quadraticCurveTo(a, b, a, b + d); x.quadraticCurveTo(a, b, a - d, b); x.quadraticCurveTo(a, b, a, b - d); x.fill(); };
function honourPlate(rank) {
  if (honours[rank]) return honours[rank]; const o = HON[rank - 1], m = METAL[rank - 1], j = JEWEL[rank - 1], P = 14, c = document.createElement('canvas'), W = o.w + o.side * 2 + P * 2, H = o.h + o.up + P * 2; c.width = W * 3; c.height = H * 3; const x = c.getContext('2d'); x.scale(3, 3); x.translate(W / 2, H - P); x.lineJoin = x.lineCap = 'round';
  const shine = (a, b, c, d) => { const g = x.createLinearGradient(a, b, c, d); m.forEach((q, i) => g.addColorStop(i / 5, q)); return g; }, hw = o.w / 2, gem = (a, b, q) => { x.fillStyle = shine(a - q, b - q, a + q, b + q); x.beginPath(); x.arc(a, b, q + 1.8, 0, TAU); x.fill(); x.stroke(); const g = x.createRadialGradient(a - q * .35, b - q * .4, 0, a, b, q); g.addColorStop(0, '#fff'); g.addColorStop(.35, j[0]); g.addColorStop(1, j[1]); x.fillStyle = g; x.beginPath(); x.arc(a, b, q, 0, TAU); x.fill(); };
  x.strokeStyle = m[0]; x.lineWidth = 1.1; const plate = d => { x.beginPath(); x.moveTo(-hw - d - 6, -o.h / 2); x.lineTo(-hw + 7, -o.h - d); x.lineTo(hw - 7, -o.h - d); x.lineTo(hw + d + 6, -o.h / 2); x.lineTo(hw - 7, d); x.lineTo(-hw + 7, d); x.closePath(); };
  // wings: five feathers, three, or only a point
  const n = [5, 3, 1][rank - 1]; for (const q of [-1, 1]) { x.save(); x.scale(q, 1); x.translate(hw - 2, -o.h / 2 + 2); for (let i = n; i--;) { const l = o.side * (1 - i * .13) + 8, u = -.12 - i * .27; x.save(); x.rotate(u); x.fillStyle = shine(0, -6, l, 6); x.beginPath(); x.moveTo(-4, 5); x.quadraticCurveTo(l * .5, 8, l, -5); x.quadraticCurveTo(l * .45, -8, -4, -5); x.closePath(); x.fill(); x.stroke(); x.strokeStyle = m[2]; x.lineWidth = .8; x.beginPath(); x.moveTo(2, -1); x.quadraticCurveTo(l * .5, 0, l * .82, -4); x.stroke(); x.strokeStyle = m[0]; x.lineWidth = 1.1; x.restore(); } x.restore(); }
  x.fillStyle = shine(-hw, -o.h, hw, 0); plate(0); x.fill(); x.stroke(); const g = x.createLinearGradient(0, -o.h, 0, 0), D = [['#6a1230', '#b3203f', '#5a0c28'], ['#1d2f66', '#3a5bb0', '#182552'], ['#4a1c10', '#7d3a1e', '#3c150b']][rank - 1]; D.forEach((q, i) => g.addColorStop(i / 2, q)); x.fillStyle = g; plate(-3.5); x.fill(); x.stroke();
  x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = `800 ${o.f}px Mali, Anuphan, sans-serif`; const s = `Top Spender ${rank}`, y = -o.h / 2 + o.f * .35, tg = x.createLinearGradient(0, y - o.f * .8, 0, y + 2); tg.addColorStop(0, '#fff'); tg.addColorStop(.45, m[2]); tg.addColorStop(.75, m[4]); tg.addColorStop(1, m[1]); x.lineWidth = 3.4; x.strokeStyle = m[0]; x.strokeText(s, 0, y, o.w - 22); x.fillStyle = tg; x.fillText(s, 0, y, o.w - 22); x.strokeStyle = m[0]; x.lineWidth = 1.1;
  gem(-hw - 1, -o.h / 2, rank === 1 ? 4 : 3); gem(hw + 1, -o.h / 2, rank === 1 ? 4 : 3);
  if (rank < 3) { const k = rank === 1 ? 1.35 : .95; x.save(); x.translate(0, -o.h + 1); x.scale(k, k); x.fillStyle = shine(-18, 0, 18, 0); x.beginPath(); x.moveTo(-14, 1); x.lineTo(-18, -12); x.lineTo(-9, -6); x.lineTo(0, -16); x.lineTo(9, -6); x.lineTo(18, -12); x.lineTo(14, 1); x.quadraticCurveTo(0, 5, -14, 1); x.fill(); x.stroke(); x.fillStyle = j[0]; for (const [a, b, q] of [[-18, -13, 2], [18, -13, 2], [0, -17, 2.4], [0, -3.4, 2.8], [-7, -2, 1.5], [7, -2, 1.5]]) { x.beginPath(); x.arc(a, b, q, 0, TAU); x.fill(); x.stroke(); } x.restore(); } else gem(0, -o.h, 3.6);
  if (document.fonts.status !== 'loaded') return { c, W, H, P }; return honours[rank] = { c, W, H, P };
}
function honour(x, rank, a, bottom, k, t) {
  const o = HON[rank - 1], m = METAL[rank - 1], q = honourPlate(rank), hw = o.w / 2, still = app.calm, u = still ? .5 : t; x.save(); x.translate(a, bottom); x.scale(k, k);
  const R = o.w * [.72, .6, .5][rank - 1], b = [.62, .4, .28][rank - 1] * (1 + Math.sin(u * 2.4) * .18); x.save(); x.translate(0, -o.h / 2 - 3); x.scale(1, .5); const g = x.createRadialGradient(0, 0, 6, 0, 0, R); g.addColorStop(0, m[1]); g.addColorStop(1, m[1] + '00'); x.globalAlpha = b; x.fillStyle = g; x.beginPath(); x.arc(0, 0, R, 0, TAU); x.fill(); x.restore();
  if (rank === 1) { x.save(); x.translate(0, -o.h - 9); x.rotate(u * .25); const y = x.createRadialGradient(0, 0, 4, 0, 0, 58); y.addColorStop(0, 'rgba(255,246,196,.85)'); y.addColorStop(1, 'rgba(255,214,90,0)'); x.fillStyle = y; for (let i = 0; i < 12; i++) { const e = i * TAU / 12; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(e - .09) * 58, Math.sin(e - .09) * 58); x.lineTo(Math.cos(e + .09) * 58, Math.sin(e + .09) * 58); x.fill(); } x.restore(); }
  x.drawImage(q.c, -q.W / 2, q.P - q.H, q.W, q.H);
  if (!still) { const s = -hw - 50 + (t * [.55, .45, .4][rank - 1] + rank * .3) % 1.7 * (o.w + 100); x.save(); x.beginPath(); x.moveTo(-hw - 6, -o.h / 2); x.lineTo(-hw + 7, -o.h); x.lineTo(hw - 7, -o.h); x.lineTo(hw + 6, -o.h / 2); x.lineTo(hw - 7, 0); x.lineTo(-hw + 7, 0); x.clip(); const l = x.createLinearGradient(s - 20, 0, s + 20, 0); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(.5, 'rgba(255,255,255,.8)'); l.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = l; x.transform(1, 0, -.4, 1, -o.h * .2, 0); x.fillRect(s - 20, -o.h, 40, o.h); x.restore(); }
  for (let i = 0; i < o.stars; i++) { const v = still ? .8 : Math.sin(t * 2.7 + i * 2.4); if (v <= 0) continue; const e = i * 2.4 + Math.floor((t * 2.7 + i * 2.4) / TAU) * 1.3, A = Math.cos(e) * (hw + o.side * .6), B = -o.h / 2 - 4 + Math.sin(e) * (o.h / 2 + 9), d = (rank === 1 ? 8.5 : 7) * v; x.fillStyle = m[1]; x.globalAlpha = .55; star4(x, A, B, d * 1.5); x.globalAlpha = 1; x.fillStyle = '#fff'; star4(x, A, B, d); }
  x.restore(); return (o.h + o.up) * k + 3;
}
function tag(x, p) { // name and speech, in screen pixels
  const a = (p.x - view.x) * view.s, b = (headY(p) - view.y) * view.s; x.textAlign = 'center'; x.textBaseline = 'middle'; const m = view.phone || boxH < 500, k = m ? 18 : 22; x.font = `600 ${m ? 11 : 13}px Anuphan, "Noto Sans Thai", Tahoma, sans-serif`;
  if (a < -30 || a > boxW + 30) return;
  const s = `${p.n} · Lv ${p.lv}`, w = x.measureText(s).width + (m ? 14 : 18); x.fillStyle = p === me ? 'rgba(90,50,20,.86)' : 'rgba(24,18,52,.78)'; x.beginPath(); x.roundRect(a - w / 2, b - 2 - k, w, k, k / 2); x.fill(); x.fillStyle = p.gold ? '#ffd76a' : '#fff'; x.fillText(s, a, b - 1.5 - k / 2); const top = app.seat(p.c); let over = p.salt ? titled(x, a, b - k - 4, m) : 0; if (top) over += honour(x, top, a, b - k - 6 - over, m ? .72 : 1, performance.now() / 1000);
  if (p.say && performance.now() < p.sayEnd && !muted.has(p.c)) {
    x.font = '15px Anuphan, "Noto Sans Thai", Tahoma, sans-serif'; const lines = [], words = [...new Intl.Segmenter('th', { granularity: 'word' }).segment(p.say)].map(q => q.segment); let l = ''; for (const q of words) { if (l && x.measureText(l + q).width > 190) { lines.push(l); l = q; } else l += q; } if (l) lines.push(l);
    const rank = app.seat(p.c), lw = Math.max(rank ? 80 : 0, Math.min(260, Math.max(...lines.map(q => x.measureText(q).width))) + 24), h = lines.length * 21 + 12, y = b - (rank ? 42 : 32) - over - h, c = clamp(a, lw / 2 + 6, boxW - lw / 2 - 6); if (rank) plaque(x, rank, c - lw / 2, y, lw, h, a, performance.now() / 1000); else { x.fillStyle = '#fff'; x.beginPath(); x.roundRect(c - lw / 2, y, lw, h, 14); x.fill(); x.beginPath(); x.moveTo(a - 7, y + h - 1); x.lineTo(a + 7, y + h - 1); x.lineTo(a, y + h + 8); x.fill(); } x.fillStyle = '#333b66'; lines.forEach((q, i) => x.fillText(q, c, y + 17 + i * 21, 260));
  }
}
let sharp = 2, slow = 0, cam = [0, 0], boxW = 0, boxH = 0; const measure = () => { boxW = cv.clientWidth; boxH = cv.clientHeight; }; addEventListener('resize', measure);
function fitView(snap, dt = 0) {
  if (snap) measure(); const w = boxW, h = boxH, r = Math.min(devicePixelRatio || 1, sharp); if (!w || !h) return; if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); }
  // The painting fills the screen. On a phone held upright it is smaller, so that there is more room to walk: the bars lie on the strips left above and below it.
  const phone = w < 700 && h > w, spare = phone ? h * .22 : 0, s = Math.max(w / W, (h - spare) / H * (h < 560 && !phone ? 1.06 : 1)), y0 = Math.min(0, (H - h / s) * .3), y1 = Math.max(y0, H - h / s + (h < 500 && !phone ? 76 / s : 0)), tx = clamp(me.x - w / s / 2, 0, W - w / s), ty = clamp(me.y - 90 - h / s / 2, y0, y1), f = 1 - Math.exp(-dt * 6);
  // Two gentle steps in a row: the camera starts and stops softly.
  if (snap) { cam = [tx, ty]; view = { s, x: tx, y: ty, r, phone }; return; } cam = [lerp(cam[0], tx, f), lerp(cam[1], ty, f)]; view = { s, x: clamp(lerp(view.x, cam[0], f), 0, W - w / s), y: clamp(lerp(view.y, cam[1], f), y0, y1), r, phone };
}
// Above and below the painting it goes on as in a mirror, into the dark.
function strips(x) {
  const r = view.r, a = Math.round(-view.y * view.s * r), b = Math.round((H - view.y) * view.s * r), w = cv.width, c = cv.height - b; if (a < 1 && c < 1) return; const dim = (y0, y1, k) => { const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#15112e00'); g.addColorStop(1, `rgba(21,17,46,${k})`); return g; };
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0);
  if (a > 0) { x.save(); x.beginPath(); x.rect(0, 0, w, a); x.clip(); x.translate(0, a); x.scale(1, -1); x.drawImage(cv, 0, a, w, a, 0, 0, w, a); x.restore(); x.fillStyle = dim(a, 0, .75); x.fillRect(0, 0, w, a); }
  if (c > 0) { x.save(); x.beginPath(); x.rect(0, b, w, c); x.clip(); x.translate(0, b); x.scale(1, -1); x.drawImage(cv, 0, b - c, w, c, 0, -c, w, c); x.restore(); x.fillStyle = dim(b, b + c * .7, .85); x.fillRect(0, b, w, c); }
  x.restore();
}
function draw(t, dt) { ctx.setTransform(view.r * view.s, 0, 0, view.r * view.s, -view.x * view.s * view.r, -view.y * view.s * view.r); scene(ctx, t, dt); ctx.setTransform(view.r, 0, 0, view.r, 0, 0); strips(ctx); for (const p of [...all.values(), me]) { if (p.pet) petTag(ctx, p.pet, (p.pet.x - view.x) * view.s, (p.pet.y - view.y) * view.s + 5); } for (const p of [...all.values(), me]) tag(ctx, p); for (const f of floats) { const a = (t - f.t) / 1.8; if (a > 1) continue; ctx.globalAlpha = 1 - a; ctx.font = '700 20px Mali, Anuphan, sans-serif'; ctx.lineWidth = 4; ctx.strokeStyle = '#4a2a08'; ctx.fillStyle = '#ffe27a'; const p = [(me.x - view.x) * view.s + 46, (headY(me) - view.y) * view.s + 14 - a * 40]; ctx.strokeText(f.s, ...p); ctx.fillText(f.s, ...p); ctx.globalAlpha = 1; } floats = floats.filter(f => t - f.t < 1.8); }
let floats = [];
function frame(now) {
  if (!on) return; const t = now / 1000, dt = Math.min(.05, t - last || 0); last = t;
  // A phone that cannot keep up gets a slightly softer picture rather than a stuttering one.
  slow = lerp(slow, dt, .04); if (slow > .024 && sharp > 1) { sharp = Math.max(1, Math.min(devicePixelRatio || 1, sharp) - .35); slow = .012; }
  for (const p of all.values()) live(p, dt, t); live(me, dt, t); if (me.want !== sentU && Date.now() - sentAt > 450) tell(true); fitView(false, dt); draw(t, dt); requestAnimationFrame(frame);
}

/* ---------- soaking brings exp ---------- */
// It goes on while the page is in the background, too. A phone may stop the page altogether there: what is missed is made good on coming back, by the clock,
// and even when the phone had to load the page afresh (kept for this tab only, so not after closing it). The day's limit holds as ever.
let soakMs = 0, soakAt = 0; const soaking = () => on && me && (me.wet || document.hidden && me.path.length > 0 && kind(...me.path[me.path.length - 1]) === 2), away = v => app.store('sessionStorage', 'bc-soak', v);
const leave = () => { if (soaking()) away({ at: Date.now(), ms: soakMs }); }; addEventListener('pagehide', leave); document.addEventListener('visibilitychange', () => { if (document.hidden) { soakTick(); leave(); } else { soakTick(); away(null); } });
setTimeout(() => { const a = away(); away(null); if (!a || !(a.at > 0) || !(a.ms >= 0) || a.at > Date.now()) return; const n = Math.floor((a.ms + Date.now() - a.at) / 1000 / app.soak().every), g = n > 0 ? app.soak(n).got : 0; if (g) app.toast(`ระหว่างที่ไม่อยู่ แช่น้ำพุร้อนได้ +${g} EXP`); }, 1500);
function soakTick() {
  if (!on) return; const now = Date.now(), d = Math.max(0, now - soakAt); soakAt = now; const box = $('#spaSoak'), s = app.soak();
  if (soaking() && s.left > 0) soakMs += d; box.hidden = !me.wet; if (!soaking()) return;
  if (s.left > 0 && soakMs >= s.every * 1000) { const turns = Math.floor(soakMs / 1000 / s.every); soakMs -= turns * s.every * 1000; const n = app.soak(turns).got; if (n) floats.push({ s: `+${n} EXP`, t: performance.now() / 1000 }); if (n > s.give && !document.hidden) app.toast(`ระหว่างที่ไม่อยู่ แช่น้ำพุร้อนได้ +${n} EXP`); }
  const q = app.soak(); box.querySelector('b').textContent = q.left > 0 ? `แช่น้ำพุร้อน +${q.give} EXP ใน ${Math.ceil(q.every - soakMs / 1000)} วิ` : q.full ? 'เลเวลสูงสุดแล้ว แช่ให้สบายตัวได้เลย' : 'วันนี้แช่ได้ EXP ครบแล้ว'; box.querySelector('small').textContent = `วันนี้ ${q.max - q.left}/${q.max} EXP`; box.querySelector('i').style.width = (q.left > 0 ? soakMs / q.every / 10 : 100) + '%';
}

/* ---------- others in the garden ---------- */
// The garden everybody shares, or a room of one's own: hall = { id, n, lock, key, chk } (chk: what the list shows so that a password can be tried).
let hall = null, next = null, listed = 0, came = 0; const T = () => hall ? 'spa3/' + hall.id : 'spa3', pub = m => Net.pub(T(), { ...m, f: cid }, hall?.key);
// Of those in a room the one with the smallest number keeps it in the list; a newcomer waits until the others have been heard.
const leads = () => [...all.keys()].every(k => k > cid); function list(now) { if (!on || !hall || !leads() || !hall.made && Date.now() - came < 2500 || !now && Date.now() - listed < 4000) return; listed = Date.now(); Net.pub('lobby/s', { t: 'r', id: hall.id, n: hall.n, lock: hall.lock, chk: hall.chk, c: all.size + 1 }); }
const where = () => { const e = me.path[me.path.length - 1]; return e ? [Math.round(e[0]), Math.round(e[1])] : [Math.round(me.x), Math.round(me.y)]; }, perch = () => { const e = me.path[me.path.length - 1]; return e ? Math.max(0, e[2] || 0) : me.on; };
let sentU = 0; function tell(now) { clearTimeout(sendT); const wait = 450 - (Date.now() - sentAt); if (wait > 0 && !now) { sendT = setTimeout(() => tell(true), wait); return; } if (!on) return; sentAt = Date.now(); sentU = me.want; const [lv, gold, , , , , salt] = app.rank(); pub({ t: 's', n: app.name(), l: lv, o: gold ? 1 : 0, j: salt ? 1 : 0, c: me.look, x: Math.round(me.x), y: Math.round(me.y), e: where(), r: perch(), a: me.act, u: me.want }); }
const text = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, n) : '';
function hear(m) {
  const f = m.f; if (!on || typeof f !== 'string' || !/^[0-9a-f]{12}$/.test(f) || f === cid) return; const had = all.get(f);
  if (m.t === 'hi') jam.hear(m); else if (m.t === 'm' || m.t === 'mn' || m.t === 'mv') return jam.hear(m, !!had);
  if (m.t === 'hi') { clearTimeout(sendT); sendT = setTimeout(() => tell(true), Math.random() * 500); return; }
  if (m.t === 'bye') { if (all.delete(f)) count(); return; }
  if (m.t === 'c') { const s = text(m.x, 100); if (had && s && !muted.has(f)) speak(had, s); return; }
  if (m.t !== 's' || !had && all.size >= 30) return; const look = cleanLook(m.c), n = text(m.n, 20) || 'เพื่อน', ok = v => Number.isFinite(v) && v >= 0 && v <= W; if (!look || !ok(m.x) || !ok(m.y) || !Array.isArray(m.e) || !ok(m.e[0]) || !ok(m.e[1])) return;
  const seat = int(m.r, SEATS.length + 1) ? m.r : 0, there = seat && Math.hypot(m.x - SEATS[seat - 1].x, m.y - SEATS[seat - 1].y) < 3;
  let p = had; if (!p) { p = person(f, n, look, ...nearest(m.x, m.y)); if (there) perchOn(p, seat); all.set(f, p); note(`${n} เข้ามาที่บ่อน้ำพุร้อน`); count(); tell(); }
  p.n = n; told(p, m.u); p.look = look; Outfit.ready(look.g, look.w); p.lv = Number.isInteger(m.l) && m.l > 0 && m.l < 1000 ? m.l : 1; p.gold = m.o === 1 ? 'gold' : ''; p.salt = m.j === 1; p.seen = Date.now();
  const e = p.path[p.path.length - 1] || [p.x, p.y];
  if (Math.hypot(e[0] - m.e[0], e[1] - m.e[1]) > 14 || seat !== (p.path.length ? Math.max(0, e[2] || 0) : p.on)) {
    if (Math.hypot(p.x - m.x, p.y - m.y) > 260) { if (there) perchOn(p, seat); else { [p.x, p.y] = nearest(m.x, m.y); Object.assign(p, { on: 0, leap: null, jump: 0, gy: 0, low: 0, wet: kind(p.x, p.y) === 2 ? 1 : 0 }); } } if (!there || p.on !== seat) go(p, ...m.e, seat);
  }
  const known = ['wave', 'dance', 'six', 'spin', 'sit'].includes(m.a) || lies(m.a); p.next = known && p.path.length ? m.a : ''; // still walking here: the pose begins on arrival
  if (known ? p.act !== m.a && !p.path.length && !(p.did === m.a && performance.now() / 1000 - p.didAt < 2) : false) act(p, m.a); else if (!m.a && (p.act === 'sit' && !p.on || lies(p.act))) p.act = '';
}
function speak(p, s) { p.say = s; p.sayEnd = performance.now() + 4000 + s.length * 60; const e = el('p', ''), top = app.seat(p.c); if (top) e.append(el('em', 'topT t' + top, `Top Spender ${top}`)); e.append(el('b', p.gold, p.n + ' '), s); const l = $('#spaLog'); l.append(e); while (l.children.length > 40) l.firstChild.remove(); l.scrollTop = l.scrollHeight; if (p !== me) app.beep(700); }
function note(s) { const l = $('#spaLog'); l.append(el('p', 'n', s)); while (l.children.length > 40) l.firstChild.remove(); l.scrollTop = l.scrollHeight; }
function count() { $('#spaN').textContent = `${all.size + 1} คนที่นี่`; jam.draw(); }
const jam = Jam({ $, el, cid, store: app.store, toast: app.toast, name: app.name, note, text, people: () => all.size + 1, send: pub });

/* ---------- coming and going ---------- */
let look = cleanLook(app.store('localStorage', 'bc-char'));
try { localStorage.removeItem('bc-fit'); } catch {} // tickets of the outfit draw there used to be
async function start() {
  if (on) return; try { await Promise.all([ready(), Outfit.fetchSet(look.g, look.w).catch(() => 0)]); } catch { app.toast('โหลดฉากไม่สำเร็จ ลองอีกครั้ง'); return app.home(); }
  if (document.body.dataset.s !== 'spa' || on) return; hall = next; came = Date.now(); listed = 0; $('#spa .ttl h1').lastChild.textContent = hall ? hall.n : 'ลานบ่อน้ำพุร้อน'; $('#spa .ttl').classList.toggle('lock', !!hall?.lock); on = true; all.clear(); $('#spaLog').replaceChildren(); me = person(cid, app.name(), look, ...START); hud(); jam.start(); count(); fitView(true); last = performance.now() / 1000; soakMs = 0; soakAt = Date.now(); if (hall) note(hall.made ? 'สร้างห้องแล้ว ชวนเพื่อนได้จากปุ่มเมนู' : `เข้าห้อง ${hall.n} แล้ว`); note('แตะที่ไหนก็ได้เพื่อเดินไป แตะในบ่อเพื่อลงแช่ แตะโขดหินเพื่อขึ้นไปนั่ง');
  off = [Net.on(T(), hear, hall?.key, () => { pub({ t: 'hi' }); tell(); }), Net.tick(() => { jam.tick(); if (Date.now() - sentAt > 7000) tell(true); for (const [k, p] of all) if (Date.now() - p.seen > 24000) { all.delete(k); count(); } list(); }), ...(hall ? [Net.on('lobby/s', m => { if (m.t === 'who' && Date.now() - listed > 700) list(true); })] : [])]; const iv = setInterval(soakTick, 500); off.push(() => clearInterval(iv));
  pub({ t: 'hi' }); tell(true); if (hall?.made) list(true); requestAnimationFrame(frame);
}
function stop() { if (!on) return; soakTick(); away(null); pub({ t: 'bye' }); if (hall && !all.size) Net.pub('lobby/s', { t: 'x', id: hall.id }); on = false; hall = null; clearTimeout(sendT); off.forEach(f => f()); off = []; all.clear(); jam.stop(); document.body.classList.remove('clean'); }
addEventListener('pagehide', () => { if (on) pub({ t: 'bye' }); });
function enter(room = null) { next = room; if (!look) return edit(true); stop(); app.show('spa'); start(); }
function hud() { if (!me) return; const [lv, gold, xp, need, gem, tk, salt] = app.rank(); me.lv = lv; me.gold = gold; if (!!me.salt !== salt) { me.salt = salt; tell(); } me.n = app.name(); $('#spaMe').src = app.pic(); $('#spaLv').textContent = `Lv.${lv}`; const full = lv >= Frames.TOP; $('#spaXp').textContent = full ? 'สูงสุด' : `${xp} / ${need}`; $('#spaBar i').style.width = (full ? 100 : xp / need * 100) + '%'; $('#spaGem').textContent = gem.toLocaleString('en'); $('#spaTk').textContent = tk; }
cv.addEventListener('click', e => {
  if (!on) return; if (document.body.classList.contains('clean')) return document.body.classList.remove('clean'); const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / view.s + view.x, y = (e.clientY - r.top) / view.s + view.y;
  const hit = [...all.values()].sort((a, b) => b.y - a.y).find(p => Math.abs(p.x - x) < (p.lay > .5 ? 270 : 90) * sizeOf(p) && y < p.y && y > headY(p)); $('#spaWho').hidden = true; if (hit) return card(hit); const pt = me.pet; if (pt && !pt.go && Math.abs(pt.x - x) < 60 * pt.s && y < pt.y + 6 && y > pt.y - 170 * pt.s) return app.petted();
  const rock = ROCKS.find(q => inside(q.p, x, y)); // a rock: climb it and sit down, if there is room
  if (rock) {
    const taken = new Set([...all.values()].map(p => p.path.length ? p.path[p.path.length - 1][2] : p.on)), free = SEATS.map((s, i) => [s, i + 1]).filter(([s, i]) => s.r === rock && !taken.has(i)).sort((a, b) => Math.abs(a[0].x - x) - Math.abs(b[0].x - x))[0];
    if (!free) return app.toast('โขดหินนี้มีคนนั่งแล้ว ลองก้อนอื่นนะ'); if (go(me, 0, 0, free[1])) { ring = [free[0].x, free[0].y]; tell(); } return;
  }
  const gx = clamp(x, 0, W - 1); if (go(me, gx, y)) { ring = [gx, y]; tell(); }
});
// On a phone the dances fold away behind one button.
$('#spaDn').addEventListener('click', () => { const o = $('#spaActs').classList.toggle('open'); $('#spaDn').setAttribute('aria-expanded', o); });
let ring = null;
function card(p) { const c = $('#spaWho'), b = el('button', '', muted.has(p.c) ? 'เลิกซ่อนข้อความ' : 'ซ่อนข้อความ'), h = el('button', 'go', 'ทักทาย'); b.type = h.type = 'button'; b.addEventListener('click', () => { muted.has(p.c) ? muted.delete(p.c) : muted.add(p.c); c.hidden = true; }); h.addEventListener('click', () => { c.hidden = true; if (!me.leap) { me.path = []; act(me, 'wave'); } sayIt(`สวัสดี ${p.n}`); tell(); }); const o = el('button', '', 'ดูโปรไฟล์'); o.type = 'button'; o.addEventListener('click', () => { c.hidden = true; app.profile(p.c); }); c.replaceChildren(el('b', p.gold, `${p.n} · Lv ${p.lv}`), ...(app.profile(p.c, true) ? [o] : []), h, b); c.hidden = false; }
function sayIt(s) { s = text(s, 100); if (!s) return; speak(me, s); pub({ t: 'c', x: s }); }
$('#spaForm').addEventListener('submit', e => { e.preventDefault(); const i = $('#spaMsg'); sayIt(i.value); i.value = ''; });
const naps = open => { $('#spaLs').hidden = !open; $('#spaLie').setAttribute('aria-expanded', open); };
$('#spaLs').replaceChildren(...NAPS.map((n, i) => { const b = el('button', '', n); b.type = 'button'; b.dataset.act = 'lie' + (i + 1); b.setAttribute('aria-label', 'นอน' + n); return b; }));
// the faces, as buttons with their pictures
const faceRow = (cls, f) => FACES.map((n, i) => { const b = el('button', cls), e = el('i'); e.style.backgroundImage = `url(${mark('wear/face.webp')})`; e.style.backgroundPosition = `${i % 5 * 25}% ${Math.floor(i / 5) * 100}%`; b.type = 'button'; b.append(e); b.title = n; b.setAttribute('aria-label', 'สีหน้า' + n); b.addEventListener('click', () => f(i + 1)); return b; });
const faces = open => { $('#spaFs').hidden = !open; $('#spaFace').setAttribute('aria-expanded', open); if (open) naps(false); };
$('#spaFs').replaceChildren(...faceRow('fc', n => { if (!on) return; pull(me, me.want === n ? 0 : n); tell(); })); $('#spaFace').addEventListener('click', () => faces($('#spaFs').hidden));
$('#spaLie').addEventListener('click', () => { faces(false); if (on && lies(me.act)) { me.act = ''; naps(false); return tell(); } naps($('#spaLs').hidden); });
document.querySelectorAll('#spaActs [data-act]').forEach(b => b.addEventListener('click', () => { if (!on || me.leap) return; naps(false); faces(false); const a = b.dataset.act; me.path = []; if (me.wet && a === 'sit') return app.toast('แช่น้ำอยู่แล้ว นั่งสบาย ๆ ได้เลย'); me.dir = 'f'; me.act === a ? me.act = '' : act(me, a); tell(); }));
$('#spaBack').addEventListener('click', () => app.back()); $('#spaHome').addEventListener('click', () => app.first()); $('#spaLuck').addEventListener('click', () => app.luck());
$('#spaHide').addEventListener('click', () => { document.body.classList.add('clean'); app.toast('แตะจอเพื่อแสดงปุ่มอีกครั้ง'); });
const AIR = [['eve', 'ยามเย็น'], ['night', 'กลางคืน มีหิ่งห้อย'], ['snow', 'หิมะตก'], ['day', 'กลางวัน']]; air = app.store('localStorage', 'bc-air') || 'eve'; if (!AIR.some(a => a[0] === air)) air = 'eve';
$('#spaAir').addEventListener('click', () => { const i = (AIR.findIndex(a => a[0] === air) + 1) % AIR.length; air = AIR[i][0]; app.store('localStorage', 'bc-air', air); app.toast(`บรรยากาศ: ${AIR[i][1]}`); });
$('#spaCam').addEventListener('click', () => { if (!on) return; cv.toBlob(b => { if (!b) return; const a = el('a'); a.href = URL.createObjectURL(b); a.download = 'onsen.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); app.toast('บันทึกรูปแล้ว'); }); });

/* ---------- making a character ---------- */
// Clothes and hair are kept apart for him and for her; shoes, eyes and mouth stay on when switching.
const ZERO = [0, 0, 0, 0, 0, 0, 0, 0], TABS = [['who', 'ตัวละคร'], ...[7, 0, 4, 5, 1, 2, 3, 6].map(i => [i, Outfit.SLOTS[i][1]]), [8, 'เอฟเฟกต์'], [9, 'หัวสัตว์']];
let draft = null, first = false, after = null, act2 = '', actAt = 0, previewOn = false, tab = 'who', other = {}; const dlg = $('#dChar'), pv = $('#charView');
async function edit(isFirst, then) {
  first = isFirst; after = then || null; draft = { ...(look || { g: 'm', h: 0, k: 0, s: 0, p: 0, a: 0 }) }; draft.w = ZERO.map((_, i) => draft.w && draft.w[i] || 0); other = app.store('localStorage', 'bc-wear') || {}; tab = 'who'; act2 = ''; spin.reset(); choices(); if (!dlg.open) dlg.showModal();
  try { await ready(); } catch { dlg.close(); return app.toast('โหลดตัวละครไม่สำเร็จ ลองอีกครั้ง'); } if (!previewOn) { previewOn = true; requestAnimationFrame(preview); }
}
const pbox = {}; // what the preview shows while new clothes load
const POSES = ['walk', 'wave', 'dance', 'sit'], spin = Spin.hand(pv, $('#charSpin'));
function preview(now) {
  if (!dlg.open) { previewOn = false; return; } const worn = settled(draft, pbox); if (!worn) return requestAnimationFrame(preview); const t = now / 1000, x = pv.getContext('2d'), far = roomy(worn); if (far !== (pv.width === 560)) { pv.width = far ? 560 : 440; pv.classList.toggle('far', far); } x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, pv.width, pv.height); const s = pv.height / (far ? 810 : 690); x.translate(pv.width / 2, pv.height * .93); x.scale(s, s); x.fillStyle = 'rgba(60,30,30,.25)'; x.beginPath(); x.ellipse(0, 0, 105, 20, 0, 0, TAU); x.fill();
  const a = t - actAt; const len = act2 === 'walk' ? 6 : 4; if (act2 && a > len) act2 = ''; const lap = a / 1.5, ang = spin.tick(now) + (act2 === 'walk' ? 90 * (Math.floor(lap) + Math.max(0, (lap % 1 - .7) / .3)) : 0), q = { dir: Spin.facing(ang), walk: act2 === 'walk' ? 1 : 0, step: t * 9, act: act2 === 'walk' ? '' : act2, k: act2 ? clamp(Math.min(a, len - a) * 4, 0, 1) : 0, t, blink: t % 3.2 < .16 ? 1 : 0, look: [Math.sin(t * .9), 0], tilt: Math.sin(t) * .03 }, fx = { t, walk: q.walk, dir: q.dir, H: RIG[worn.g].foot - (act2 === 'sit' ? RIG[worn.g].sit * q.k : 0) }; Fx.draw(x, draft.fx, false, fx); const M = x.getTransform(); Spin.draw(x, ang, (z, dir) => { z.setTransform(M); figure(z, worn, { ...q, dir }); }); Fx.draw(x, draft.fx, true, fx); requestAnimationFrame(preview);
}
const css = (key, c, base) => key === 'k' ? `rgb(${[252, 224, 206].map((v, i) => Math.min(255, v * (c ? c[i] : 1))).join()})` : `rgb(${(c || base).join()})`;
function toGender(n) {
  if (n === draft.g) return; const w = draft.w; other[draft.g] = w.slice(0, 3); const o = Array.isArray(other[n]) ? other[n] : [], v = [0, 1, 2].map(s => int(o[s], Outfit.count(n, s) + 1) ? o[s] : 0);
  draft.g = n; draft.w = [...v, ...w.slice(3, 7), 0];
}
function choices(focus) {
  const g = draft.g, w = draft.w, row = (name, items) => { const f = el('fieldset'), l = el('legend', '', name); f.append(l, ...items); return f; }, btn = (cls, on, label, f) => { const b = el('button', cls); b.type = 'button'; b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', label); b.addEventListener('click', () => { f(); choices(label); }); return b; };
  const word = (t, on, f) => { const b = btn('wd', on, t, f); b.textContent = t; return b; }, paint = ks => PARTS.filter(p => ks.includes(p[0])).map(([k, n, list, base]) => row(n, list.map((c, i) => { const b = btn('sw', draft[k] === i, `${n}แบบ ${i + 1}`, () => draft[k] = i); b.style.background = css(k, c, base); return b; })));
  $('#charTabs').replaceChildren(...TABS.map(([k, n]) => { const b = el('button', '', k === 7 && g === 'm' ? 'ชุดเต็มตัว' : n); b.type = 'button'; b.id = 'ct' + k; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', tab === k); b.setAttribute('aria-controls', 'charPick'); b.tabIndex = tab === k ? 0 : -1; b.addEventListener('click', () => { tab = k; choices(); $('#ct' + k).focus(); $('#ct' + k).scrollIntoView({ block: 'nearest', inline: 'nearest' }); }); return b; }));
  const box = $('#charPick'), at = box.dataset.tab === `${tab}${g}` ? box.scrollTop : 0; box.dataset.tab = `${tab}${g}`; box.setAttribute('aria-labelledby', 'ct' + tab);
  if (tab === 'who') {
    const zero = el('button', 'zero', 'กลับเป็นชุดเริ่มต้น'); zero.type = 'button'; zero.disabled = !w.some(n => n) && !draft.fx && draft.a <= BIG; zero.addEventListener('click', () => { draft.w = ZERO.slice(); draft.fx = 0; if (draft.a > BIG) draft.a = 0; choices(); });
    box.replaceChildren(row('ตัวละคร', [word('ชาย', g === 'm', () => toGender('m')), word('หญิง', g === 'f', () => toGender('f'))]), ...paint('k'), row('บนหัว', HEADS.map((h, i) => word(h, draft.a === i, () => draft.a = i))), zero);
  } else if (tab === 9) { // so do the big heads
    const G = Frames.HAIR, own = app.hair(), mine = G.all.filter(i => G.head(i) && own[i]), grid = el('div', 'wg w9'), none = btn('ft', draft.a <= BIG, 'ไม่ใส่หัวสัตว์', () => { if (draft.a > BIG) draft.a = 0; }); none.textContent = 'ไม่ใส่';
    grid.append(...mine.map(i => { const k = i - G.HEAD, b = btn('ft h' + G.of(i), draft.a === k + BIG, `หัว${BIGS[k - 1]}ขนฟู ${G.TIER[G.of(i)]}`, () => draft.a = k + BIG), e = el('i'); e.style.background = `url(${mark('wear/th-hd.webp')}) ${(k - 1) * 25}% 50%/500% auto no-repeat`; b.append(e); return b; }), none);
    box.replaceChildren(grid, el('p', 'gh', `จากกาชา ${mine.length} ชิ้น`)); if (!mine.length) box.append(el('p', 'fine', 'ยังไม่มี กดปุ่มกาชาด้านล่างเพื่อลุ้น'));
  } else if (tab === 8) { // all of them come out of the gacha
    const G = Frames.HAIR, lot = G.all.filter(G.fx), own = app.hair(), mine = lot.filter(i => own[i]).sort((a, b) => G.ORDER.indexOf(G.of(a)) - G.ORDER.indexOf(G.of(b)) || a - b), grid = el('div', 'wg w8'), none = btn('ft', !draft.fx, 'ไม่ใส่เอฟเฟกต์', () => draft.fx = 0); none.textContent = 'ไม่ใส่'; grid.append(...mine.map(i => { const b = btn('ft h' + G.of(i), draft.fx === i - G.FX, `เอฟเฟกต์${Fx.NAMES[i - G.FX - 1]} ${G.TIER[G.of(i)]}`, () => draft.fx = i - G.FX), e = el('i', 'fxi'); e.append(Fx.icon(i - G.FX)); b.append(e); return b; }), none); // the rarest on top, "without" at the end
    const sw = el('label', 'chk fxOn'), ck = el('input'); ck.type = 'checkbox'; ck.checked = Fx.on; ck.addEventListener('change', () => { Fx.turn(ck.checked); $('#fxOn').checked = Fx.on; }); sw.append(ck, 'แสดงเอฟเฟกต์ของทุกคนบนหน้าจอฉัน'); box.replaceChildren(el('p', 'gh', `จากกาชา ${mine.length} ชิ้น`), grid, sw); if (!mine.length) box.append(el('p', 'fine', 'ยังไม่มี กดปุ่มกาชาด้านล่างเพื่อลุ้น'));
  } else {
    const n = tab === 7 && g === 'm' ? 'ชุดเต็มตัว' : TABS.find(t => t[0] === tab)[1], G = Frames.HAIR, f = Outfit.file(g, tab), c = Outfit.count(g, tab), rows = Math.ceil(c / 10), grid = el('div', `wg w${tab}`), cell = i => { const b = btn('ft', w[tab] === i, i ? `${n}แบบที่ ${i}` : `${n}เริ่มต้น`, () => { draft.w[tab] = i; if (tab > 0 && tab < 4) draft.w[7] = 0; Outfit.ready(g, draft.w); }); if (i) { const e = el('i'); e.style.backgroundImage = `url(${mark(`wear/th-${f}.webp`)})`; e.style.backgroundSize = `1000% ${rows * 100}%`; e.style.backgroundPosition = `${(i - 1) % 10 / 9 * 100}% ${rows > 1 ? Math.floor((i - 1) / 10) / (rows - 1) * 100 : 0}%`; b.append(e); } else b.textContent = ['เริ่มต้น', 'เริ่มต้น', 'เริ่มต้น', 'เท้าเปล่า', 'เริ่มต้น', 'เริ่มต้น', 'ไม่ใส่', 'ไม่ใส่'][tab]; return b; };
    // what comes out of the gacha is only offered once it has been drawn
    const lot = G.all.filter(i => (G.both(i) || G.man(i) === (g === 'm')) && G.slot(i) === tab), special = lot.length > 0, own = special ? app.hair() : {}, at0 = special ? G.base(lot[0]) : 0, free = special ? lot[0] - at0 - 1 : c, off = tab > 5, tints = !w[tab] || tab === 0 && Outfit.dyes(g, w[0]) ? paint(['h', 's', 'p'][tab] || '') : [], mine = lot.filter(i => own[i]).sort((a, b) => G.ORDER.indexOf(G.of(a)) - G.ORDER.indexOf(G.of(b)) || a - b);
    // The rarest first; what everybody has comes after it, and the plain one that all start with is the last. "Without" is the very last.
    grid.append(...Array.from({ length: free }, (_, i) => cell(i + 1))); const more = el('div', `wg w${tab}`), top = mine.length ? more : grid;
    more.append(...mine.map(i => { const b = cell(i - G.base(i)); b.classList.add('h' + G.of(i)); b.setAttribute('aria-label', `${b.getAttribute('aria-label') || b.textContent} ${G.TIER[G.of(i)]}`); return b; })); (off ? top : grid).append(cell(0));
    const won = special ? [el('p', 'gh', `จากกาชา ${mine.length} ชิ้น`), mine.length ? more : el('p', 'fine', 'ยังไม่มี กดปุ่มกาชาด้านล่างเพื่อลุ้น')] : [], all = grid.childElementCount ? [...(mine.length ? [el('p', 'gh', 'มีให้ทุกคน')] : []), grid] : [];
    box.replaceChildren(...(w[tab] ? tints : []), ...(mine.length ? [...won, ...all] : [...all, ...won]), ...(w[tab] ? [] : tints));
  }
  box.scrollTop = at; if (focus) [...box.querySelectorAll('button')].find(b => b.getAttribute('aria-label') === focus)?.focus({ preventScroll: true });
}
$('#charTabs').addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const i = TABS.findIndex(t => t[0] === tab); $('#ct' + TABS[(i + d + TABS.length) % TABS.length][0]).click(); });
$('#charTurn').addEventListener('click', () => { act2 = POSES[(POSES.indexOf(act2) + 1) % POSES.length]; actAt = performance.now() / 1000; });
let asFace = false; $('#charFace').addEventListener('click', () => { asFace = true; $('#charOk').click(); });
$('#charOk').addEventListener('click', () => {
  other[draft.g] = draft.w.slice(0, 3); app.store('localStorage', 'bc-wear', { m: other.m, f: other.f }); const had = look; look = cleanLook({ ...draft, pt: app.walker() }); app.store('localStorage', 'bc-char', look); dlg.close(); if (after) { const f = after; after = null; asFace = false; return f(); } if (asFace) app.face(); else app.dressed(); asFace = false;
  if (on) { me.look = look; tell(); } else if (first) enter(next); else if (JSON.stringify(had) !== JSON.stringify(look)) app.toast('บันทึกตัวละครแล้ว');
});
// The character's face as a picture, for the profile.
async function face() {
  if (!look) return ''; await Promise.all([ready(), Outfit.fetchSet(look.g, look.w)]); const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#cfeaff'); g.addColorStop(1, '#ffe3ee'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  if (look.a > BIG) for (let i = 0; i < 40 && !bigHead(look.a - BIG); i++) await new Promise(r => setTimeout(r, 100)); const s = 256 / (look.a > BIG ? 490 : 390); x.translate(128, 256 + 178 * s); x.scale(s, s); figure(x, look, { dir: 'f', walk: 0, step: 0, act: '', k: 0, t: 0, blink: 0, look: [0, 0], tilt: 0 }); return c.toDataURL('image/jpeg', .88);
}
// Which pet comes along: told to everybody with the look.
function walkPet() { if (!look) return; const pt = app.walker(); if (JSON.stringify(pt || 0) === JSON.stringify(look.pt || 0)) return; look = cleanLook({ ...look, pt }); app.store('localStorage', 'bc-char', look); if (on) { me.look = look; tell(); } }
// For the gacha: her with hairstyle n, or whoever is played with wings n, and trying one on.
const STILL = t => ({ dir: 'f', walk: 0, step: 0, act: '', k: 0, t, blink: t % 3.2 < .16 ? 1 : 0, look: [Math.sin(t * .9), 0], tilt: Math.sin(t) * .04 });
function lookFor(n) {
  const H = Frames.HAIR, base = g => ({ g, h: 0, k: 0, s: 0, p: 0, a: 0, w: 0 }); if (H.fx(n)) return { ...(look || base('m')), a: 0 }; if (H.head(n)) return { ...(look || base('m')), a: n - H.HEAD + BIG };
  const robe = H.slot(n) === 7, man = H.man(n), l = look && (H.both(n) || look.g === (man ? 'm' : 'f')) ? look : base(man ? 'm' : 'f');
  return { ...l, a: 0, w: robe ? [...(l.w ? [l.w[0] || (man ? 0 : 3), ...l.w.slice(1, 6)] : [man ? 0 : 3, 6, 2, 3, 2, 0]), 0, n - H.base(n)] : H.wing(n) ? [...(l.w ? l.w.slice(0, 6) : ZERO.slice(0, 6)), n - H.WING] : (l.w ? l.w.slice(0, 6) : [0, 3, 6, 2, 3, 2]).map((v, i) => i === H.slot(n) ? n - H.base(n) : v) };
}
const fits = n => { const l = lookFor(n); return (l.a <= BIG || !!bigHead(l.a - BIG)) && (!l.w || Outfit.whole(l.g, l.w)); };
function model(x, n, t, ang = 0) {
  const l = lookFor(n), H = Frames.HAIR, f = H.fx(n) ? { t, H: RIG[l.g].foot, dir: Spin.facing(ang) } : null; x.fillStyle = 'rgba(20,10,50,.35)'; x.beginPath(); x.ellipse(0, 0, 105, 18, 0, 0, TAU); x.fill();
  if (f) Fx.draw(x, n - H.FX, false, f); const M = x.getTransform(); Spin.draw(x, ang, (z, dir) => { z.setTransform(M); figure(z, l, { ...STILL(t), dir }); }); if (f) Fx.draw(x, n - H.FX, true, f);
}
// Me as I am, for my profile.
const mbox = {}; function mine(cv, now, ang, l = look, box = mbox) {
  const worn = l && settled(l, box); if (!worn) return; const t = now / 1000, x = cv.getContext('2d'), s = cv.height / (roomy(worn) ? 810 : 690), fx = { t, walk: 0, dir: Spin.facing(ang), H: RIG[worn.g].foot }; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); x.translate(cv.width / 2, cv.height * .93); x.scale(s, s); x.fillStyle = 'rgba(60,30,30,.25)'; x.beginPath(); x.ellipse(0, 0, 105, 20, 0, 0, TAU); x.fill();
  Fx.draw(x, l.fx, false, fx); const M = x.getTransform(); Spin.draw(x, ang, (z, dir) => { z.setTransform(M); figure(z, worn, { ...STILL(t), dir }); }); Fx.draw(x, l.fx, true, fx);
}
async function tryHair(n) { if (!dlg.open) await edit(false); if (!dlg.open) return; if (Frames.HAIR.fx(n)) { tab = 8; draft.fx = n - Frames.HAIR.FX; } else if (Frames.HAIR.head(n)) { tab = 9; draft.a = n - Frames.HAIR.HEAD + BIG; } else if (Frames.HAIR.wing(n)) { tab = 6; draft.w[6] = n - Frames.HAIR.WING; } else if (Frames.HAIR.eye(n)) { tab = 4; draft.w[4] = n - Frames.HAIR.EYE; } else if (Frames.HAIR.slot(n) === 7) { toGender(Frames.HAIR.man(n) ? 'm' : 'f'); tab = 7; draft.w[7] = n - Frames.HAIR.base(n); } else { const man = Frames.HAIR.man(n); toGender(man ? 'm' : 'f'); tab = Frames.HAIR.slot(n); draft.w[tab] = n - Frames.HAIR.base(n); if (tab) draft.w[7] = 0; } Outfit.ready(draft.g, draft.w); choices(); $('#ct' + tab).scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
return { enter, stop, mine, plaque, titled, honour, walkPet, drawPet, petTag, NAPS, lies, hud, edit, face, model, fits, ready, knee, tryHair, chars, person, live, drawPerson, headY, act, pull, told, faceRow, cleanLook, dress: l => Outfit.ready(l.g, l.w), refit: () => { if (dlg.open) choices(); }, on: () => on, look: () => look, room: () => on && hall ? { info: { id: hall.id, n: hall.n, lock: hall.lock, lim: 0, g: 's' }, pw: hall.pw, members: all } : null, test: { jam, figure, ready, view: () => view, route, kind, nearest, size, SEATS, go, perchOn, me: () => me, all } };
};
