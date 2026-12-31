/* The first page: the two children breathe, wave a little and blink; petals and leaves drift past.
   Every picture is drawn once at start. Only the parts that move are bent, a few frames each, so a page costs almost nothing to show. */
const Home = calm => {
  // w, h: size of the picture. eye: where the closed eyes go. bend: parts that swing round a point, by weight along and across a line.
  const KIDS = {
    boy: { w: 440, h: 545, eye: [173, 173], bend: [{ x: 306, y: 311, tx: 402, ty: 230, wide: 62, a: .085, ph: 0, sp: 2.1 }] },
    girl: { w: 475, h: 495, eye: [121, 163], bend: [{ x: 105, y: 284, tx: 56, ty: 214, wide: 44, a: -.07, ph: 0, sp: 1.9 }, { x: 230, y: 284, tx: 348, ty: 242, wide: 48, a: .06, ph: 1.2, sp: 1.9 }, { x: 400, y: 150, tx: 440, ty: 360, wide: 80, a: .035, ph: 2, sp: 1.1 }] }
  };
  const N = 9, pic = s => { const i = new Image(); i.src = mark(`home/${s}.webp`); return i.decode().then(() => i); }, ease = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, kids = [];
  const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', { willReadFrequently: true }); };
  // The frames of one moving part: from one end of the swing to the other.
  function swing(src, W, H, b) {
    const dx = b.tx - b.x, dy = b.ty - b.y, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, m = b.wide + 6, box = [];
    const xs = [b.x, b.tx + ux * 45], ys = [b.y, b.ty + uy * 45], x0 = Math.max(0, Math.floor(Math.min(...xs) - m)), y0 = Math.max(0, Math.floor(Math.min(...ys) - m)), x1 = Math.min(W, Math.ceil(Math.max(...xs) + m)), y1 = Math.min(H, Math.ceil(Math.max(...ys) + m)), w = x1 - x0, h = y1 - y0;
    const wt = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const px = x + x0 - b.x, py = y + y0 - b.y, t = px * ux + py * uy, s = Math.abs(py * ux - px * uy); wt[y * w + x] = ease(t / (L * .75)) * ease((b.wide - s) / (b.wide * .45)); }
    for (let f = 0; f < N; f++) {
      const c = sheet(w, h), o = c.createImageData(w, h), d = o.data, a = b.a * (f / (N - 1) * 2 - 1);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const k = y * w + x, r = -a * wt[k], px = x + x0 - b.x, py = y + y0 - b.y, cs = Math.cos(r), sn = Math.sin(r);
        const sx = Math.max(0, Math.min(W - 1.001, b.x + px * cs - py * sn)), sy = Math.max(0, Math.min(H - 1.001, b.y + px * sn + py * cs)), ix = sx | 0, iy = sy | 0, fx = sx - ix, fy = sy - iy, p = (iy * W + ix) * 4, q = p + W * 4;
        const w0 = (1 - fx) * (1 - fy), w1 = fx * (1 - fy), w2 = (1 - fx) * fy, w3 = fx * fy, A0 = src[p + 3] * w0, A1 = src[p + 7] * w1, A2 = src[q + 3] * w2, A3 = src[q + 7] * w3, A = A0 + A1 + A2 + A3;
        if (A > 0) for (let i = 0; i < 3; i++) d[k * 4 + i] = (src[p + i] * A0 + src[p + 4 + i] * A1 + src[q + i] * A2 + src[q + 4 + i] * A3) / A;
        d[k * 4 + 3] = A;
      }
      c.putImageData(o, 0, 0); box.push(c.canvas);
    }
    return { b, x0, y0, w, h, box, at: -1 };
  }
  for (const [n, k] of Object.entries(KIDS)) Promise.all([pic(n), pic(n + '2')]).then(([im, lid]) => {
    const cv = document.querySelector('#kid-' + n), x = cv.getContext('2d'); cv.width = k.w; cv.height = k.h; x.drawImage(im, 0, 0);
    if (calm) return; const s = sheet(k.w, k.h); s.drawImage(im, 0, 0); const src = s.getImageData(0, 0, k.w, k.h).data;
    kids.push({ n, k, x, im, lid, parts: k.bend.map(b => swing(src, k.w, k.h, b)), shut: false, next: 1 + Math.random() * 2, open: 0 });
  }).catch(() => 0);
  function kid(q, T) {
    if (T > q.next) { q.open = T + .15; q.next = T + (Math.random() < .2 ? .34 : 2.2 + Math.random() * 3.2); }
    const shut = T < q.open; let dirty = shut !== q.shut; q.shut = shut;
    for (const p of q.parts) { const f = Math.round((Math.sin(T * p.b.sp + p.b.ph) + 1) / 2 * (N - 1)); if (f !== p.at) { p.at = f; dirty = true; } }
    if (!dirty) return; const x = q.x; x.clearRect(0, 0, q.k.w, q.k.h); x.drawImage(q.im, 0, 0);
    for (const p of q.parts) { x.clearRect(p.x0, p.y0, p.w, p.h); x.drawImage(p.box[p.at], p.x0, p.y0); }
    if (shut) x.drawImage(q.lid, ...q.k.eye);
  }
  // Petals and leaves: 0..1 positions, like the snow.
  const bits = Array.from({ length: 22 }, (_, i) => ({ x: Math.random(), y: Math.random(), s: 5 + Math.random() * 5, v: 22 + Math.random() * 26, p: Math.random() * 6.3, r: Math.random() * 6.3, c: i % 3 ? ['#ffb3d1', '#ff9cc4', '#ffd3e4'][i % 3 + (i % 2 ? 0 : -1)] : ['#8ecb4a', '#b6d957'][i % 2], leaf: i % 3 === 0 }));
  const petal = new Path2D('M0-1C.9-.7.8.5 0 1C-.8.5-.9-.7 0-1'), leaf = new Path2D('M0-1.4C.7-.7.6.5 0 1.2C-.6.5-.7-.7 0-1.4');
  return {
    kids, kid,
    play(T) { for (const q of kids) kid(q, T); },
    drift(x, w, h, T, dt) {
      for (const b of bits.slice(0, w < 700 ? 12 : 22)) {
        b.y += b.v * dt / h; b.x += (12 + 9 * Math.sin(T * .6 + b.p)) * dt / w; if (b.y > 1.03) { b.y = -.03; b.x = Math.random() * 1.1 - .1; } if (b.x > 1.04) b.x = -.04;
        const a = b.r + T * .5 + Math.sin(T * 1.1 + b.p) * .6, f = .35 + .65 * Math.abs(Math.cos(T * .9 + b.p)), cs = Math.cos(a) * b.s, sn = Math.sin(a) * b.s;
        x.setTransform(cs * f, sn * f, -sn, cs, b.x * w + 14 * Math.sin(T * .8 + b.p), b.y * h); x.fillStyle = b.c; x.globalAlpha = .92; x.fill(b.leaf ? leaf : petal);
      }
      x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1;
    }
  };
};
