// The gacha for clothes, a box for her and one for him (hairstyles, clothes, eyes), and the one for accessories (wings and effects), for both. What is in which is in frames.js; all of it only comes out of here. Drawing the lots is in frames.js; this is the window.
// A common one, and anything one has already, is simply there. A new rare one waits in its light until it is tapped.
// What has been drawn on this canvas becomes a shadow of itself.
function shade(x, c) { x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#12061f'; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'source-over'; x.drawImage(c, 0, 0); x.restore(); }
function HairBox({ $, el, app }) {
  const HEADS = ['หมี', 'แมว', 'หมา', 'กบ', 'เพนกวิน'], THAI = ['จักรีสีชมพู', 'ประยุกต์ฟ้า', 'ดุสิตแดง', 'ประยุกต์ม่วง', 'ศิวาลัยทอง', 'ลายดอกฟ้า', 'พิมานเขียว', 'ระบำทองม่วง', 'รัตนโกสินทร์ชมพู', 'จิตรลดาน้ำเงิน'], THAIM = ['จักรีทอง', 'ราชนาวีคราม', 'อุทิศแดง', 'ประยุกต์ม่วง', 'ราชันมังกร', 'สายหมอกฟ้า', 'พฤกษาเขียว', 'สุภาพขาว', 'นักปราชญ์ม่วง', 'นักรบราชศักดิ์'], EYES = ['ซากุระ', 'สายรุ้ง', 'หลับตาปี๋', 'หัวใจ', 'กากบาท', 'คริสตัล', 'ไข่มุก', 'ดาวทอง', 'วงแหวน', 'เรดาร์'], H = Frames.HAIR, dlg = $('#dHair'), cv = $('#hbView'), stage = $('#hbStage'), say = $('#hbSay'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let seen = 0, since = 0, jump = false, man = 0, busy = false, shown = 61, running = false, wait = [], turn = 0, popAt = 0; const pause = ms => new Promise(ok => setTimeout(ok, calm ? Math.min(ms, 200) : ms));
  const thumb = id => { if (H.fx(id)) { const e = el('i', 'fxi'); e.append(Fx.icon(id - H.FX)); return e; } if (H.head(id)) { const e = el('i'); e.style.background = `url(${mark('wear/th-hd.webp')}) ${(id - H.HEAD - 1) * 25}% 50%/500% auto no-repeat`; return e; } const slot = H.slot(id), n = id - H.base(id), g = H.man(id) ? 'm' : 'f', e = el('i'), rows = Math.ceil(Outfit.count(g, slot) / 10); e.style.backgroundImage = `url(${mark(`wear/th-${Outfit.file(g, slot)}.webp`)})`; e.style.backgroundSize = `1000% ${rows * 100}%`; e.style.backgroundPosition = `${(n - 1) % 10 / 9 * 100}% ${Math.floor((n - 1) / 10) / Math.max(1, rows - 1) * 100}%`; return e; };
  const word = n => { const t = H.of(n), e = el('span', 'ht h' + t, H.TIER[t]); return e; }, name = n => H.fx(n) ? 'เอฟเฟกต์' + Fx.NAMES[n - H.FX - 1] : H.head(n) ? 'หัว' + HEADS[n - H.HEAD - 1] + 'ขนฟู' : n > H.LOW2 ? `กางเกงชายแบบที่ ${n - H.base(n)}` : n > H.TOP2 ? `เสื้อชายแบบที่ ${n - H.base(n)}` : H.eye(n) ? 'ดวงตา' + EYES[n - H.EYE - 21] : n > H.HERLOW ? `ท่อนล่างหญิงแบบที่ ${n - H.HERLOW}` : n > H.HERTOP ? `เสื้อหญิงแบบที่ ${n - H.HERTOP}` : n > H.SUIT + 15 ? 'ชุดไทย' + THAIM[n - H.SUIT - 16] : n > H.SUIT ? `ชุดเต็มตัวชายแบบที่ ${n - H.SUIT}` : H.gown(n) && n > H.THAI ? 'ชุดไทย' + THAI[n - H.THAI - 1] : H.gown(n) && n > H.DRESS ? `เดรสแบบที่ ${n - H.DRESS}` : H.gown(n) ? `ชุดราตรีแบบที่ ${n - H.GOWN}` : n === 147 ? 'ปีกผีเสื้อแสงราตรี' : H.wing(n) ? `ปีกแบบที่ ${n - H.WING}` : H.man(n) ? `${['ทรงผม', 'เสื้อ', 'กางเกง'][H.slot(n)]}ชายแบบที่ ${n - H.base(n)}` : `ทรงผมแบบที่ ${n}`, one = t => H.all.find(n => H.of(n) === t);

  // The rarest are only a shadow until they are won: not to be looked at, nor tried on.
  const dark = n => H.top(H.of(n)) && !app.luck().hair[n];
  // Of the rarest that are not won yet one single shadow is on show, always the same, and nowhere it says how many there are.
  const secret = (box, t, own) => H.top(t) ? box.find(n => H.of(n) === t && !own(n)) : 0, title = n => dark(n) ? 'ของลับ' : name(n);
  // the girl on the stage; she can be turned round
  const spin = Spin.hand(cv, $('#hbSpin'));
  function frame(now) {
    if (!dlg.open) { running = false; return; } requestAnimationFrame(frame); if (cv.hidden) return;
    // Until the pictures of the next one are there the last one stays, shadow and all.
    if (shown !== seen && (app.fits(shown) || now - since > 6000)) { seen = shown; spin.home(); if (jump) { jump = false; popAt = now; spin.reset(); } } if (!seen) return cv.getContext('2d').clearRect(0, 0, cv.width, cv.height);
    const x = cv.getContext('2d'), t = now / 1000, k = Math.min(1, (now - popAt) / 420), far = seen > 146 && seen < 168 || seen > 728 && seen < 734 || H.head(seen), wide = Math.round(cv.height * (far ? 1.06 : 600 / 690)), s = cv.height / (far ? 745 : 690) * (1 - (1 - k) ** 3 * .5); if (cv.width !== wide) cv.width = wide; if (!seen) return;
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); const near = H.eye(seen) ? 2.3 : 1; x.translate(cv.width / 2, cv.height * (near > 1 ? 1.62 : .95)); x.scale(s * near, s * near); app.model(x, seen, t, spin.tick(now)); if (dark(seen)) shade(x, cv);
  }
  function show(n, pop) { if (n !== shown) since = performance.now(); if (pop) { seen = 0; jump = true; } shown = n; cv.hidden = false; Outfit.fetchSet(H.man(n) ? 'm' : 'f', Array.from({ length: 8 }, (_, i) => i === H.slot(n) ? n - H.base(n) : 0)).catch(() => 0); }
  function purse() {
    const l = app.luck(); $('#hbTk b').textContent = l.tk; $('#hbGem b').textContent = l.gem.toLocaleString('en'); const no = busy || wait.length > 0; $('#hbOne').disabled = no || l.tk < 1; $('#hbTen').disabled = no || l.tk < 10;
  }
  function draw() {
    purse(); const l = app.luck(), own = l.hair, hg = l[H.key(man)] || 0, top = H.best(man) > 1 ? 'ทอง' : 'ของหายากมาก', left = H.SURE - hg, box = H.box(man), tiers = H.ORDER.filter(t => H.has(t, man)); draw2(tiers, box); $('#hbSure b').textContent = left > 1 ? `อีก ${left} ครั้ง ได้${top}แน่นอน 1 ชิ้น` : `ครั้งต่อไปได้${top}แน่นอน 1 ชิ้น!`; $('#hbSure small').textContent = `${hg}/${H.SURE}`; $('#hbSure i').style.width = hg / H.SURE * 100 + '%'; $('#hbN').textContent = `ของฉัน ${box.filter(n => own[n]).length} ชิ้น`; const fresh = new Set(wait), mine = n => own[n] && !fresh.has(n);
    $('#hbAll').replaceChildren(...tiers.flatMap(t => [word(one(t)), ...box.filter(n => H.of(n) === t && (!H.top(t) || mine(n) || n === secret(box, t, mine))).map(n => {
      const has = mine(n), b = el('button', `hc h${t}${has ? '' : H.top(t) ? ' no dark' : ' no'}`); b.type = 'button'; b.setAttribute('aria-label', `${has || !H.top(t) ? name(n) : 'ของลับ'} ${H.TIER[t]} ${has ? 'มีแล้ว' : 'ยังไม่มี'}`); b.append(thumb(n)); if (has && own[n] > 1) b.append(el('small', '', 'x' + own[n]));
      b.addEventListener('click', () => { if (busy || wait.length) return; look(n); }); return b;
    })]));
  }
  // n on the stage with its name, and a button to try it on when it is owned
  function look(n, note, pop) {
    stage.className = 'h' + H.of(n) + (dark(n) ? ' dark' : ''); $('#hbTen10').replaceChildren(); $('#hbOrb').hidden = true; show(n, pop); const out = [word(n), el('b', '', title(n))];
    if (app.luck().hair[n]) { const b = el('button', 'wear', 'ลองใส่'); b.type = 'button'; b.addEventListener('click', () => { dlg.close(); app.wear(n); }); out.push(b); } else out.push(el('small', '', dark(n) ? 'สุ่มได้แล้วถึงจะเห็นของจริง' : 'ยังไม่มีแบบนี้')); if (H.slot(n) === 0 && Outfit.dyes(H.man(n) ? 'm' : 'f', n - H.base(n))) out.push(el('small', '', 'เปลี่ยนสีผมได้ในหน้าแต่งตัว'));
    if (note) out.push(el('small', '', note)); say.replaceChildren(...out);
  }
  // Everybody hears of the rarest, once it has been opened here (or the window was closed on it).
  let prize = []; const WORDS = { 1: 'หายากมาก!', 2: 'หายากที่สุด!', 4: 'ระดับตำนาน!' }, tellAll = () => { const l = prize; prize = []; if (l.length) app.won(l); };
  const shines = g => g.isNew && H.lit(H.of(g.n)), gain = g => g.isNew ? 'ของใหม่!' : `ได้ซ้ำ รับเพชร ${g.gem}`;
  function light(t) { if (t > 1) app.beep(523, 659, 784, 1047, 1319, 1568); else app.beep(523, 659, 784, 1047); }
  async function pull(n) {
    if (busy || wait.length) return; busy = true; const mine = ++turn; say.replaceChildren(el('b', '', 'กำลังหมุน…')); purse(); let got, lost = false; try { got = await app.pull(n, man); } catch { lost = true; }
    if (!got) { if (lost) app.toast(Purse.NET); if (mine !== turn) return; busy = false; if (lost) say.replaceChildren(el('b', '', 'ยังไม่ได้สุ่ม ลองใหม่อีกครั้ง')); return purse(); }
    if (mine !== turn) { prize = [...new Set(got.filter(g => g.isNew).map(g => g.n).filter(i => H.top(H.of(i))))]; app.toast('เก็บของที่สุ่มได้ไว้ให้แล้ว'); return tellAll(); } // the window was closed meanwhile
    for (const g of got) if (!H.fx(g.n)) app.fits(g.n); wait = got.filter(shines).map(g => g.n); prize = [...new Set(got.filter(g => g.isNew).map(g => g.n).filter(i => H.top(H.of(i))))]; purse();
    cv.hidden = true; $('#hbTen10').replaceChildren(); const orb = $('#hbOrb'); orb.hidden = false; orb.disabled = true; orb.className = ''; orb.setAttribute('aria-label', 'กำลังเปิด'); stage.className = 'shake'; say.replaceChildren(el('b', '', 'กำลังหมุน…')); stage.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); app.beep(330, 392, 440); await pause(1100); if (mine !== turn) return;
    if (n === 1) {
      const g = got[0], t = H.of(g.n); if (!shines(g)) { busy = false; look(g.n, gain(g)); app.beep(660, 784); return draw(); }
      stage.className = `lit h${t}`; orb.disabled = false; orb.setAttribute('aria-label', 'แตะเพื่อรับ'); say.replaceChildren(el('b', 'tap', 'มีแสงออกมา! แตะเพื่อรับ')); light(t); busy = false; orb.focus({ preventScroll: true });
      orb.onclick = () => { orb.onclick = null; orb.disabled = true; busy = true; stage.classList.add('swell'); app.grand({ t, host: dlg, at: stage, words: WORDS[t], show: () => { stage.classList.remove('swell'); if (mine !== turn) return; busy = false; wait = []; look(g.n, gain(g), true); stage.classList.add('won'); draw(); tellAll(); } }); }; return;
    }
    orb.hidden = true; stage.className = 'ten'; const best = Math.max(...got.map(g => shines(g) ? H.of(g.n) : 0)); if (best) light(best); else app.beep(660, 784);
    const left = new Set(got.filter(shines)), tell = () => { const gem = got.reduce((s, g) => s + g.gem, 0); if (left.size) { const all = el('button', 'wear', 'รับทั้งหมด'); all.type = 'button'; all.addEventListener('click', () => burst([...left], $('#hbTen10'))); say.replaceChildren(el('b', 'tap', `มีแสงออกมา ${left.size} ลูก! แตะเพื่อรับ`), ...(left.size > 1 ? [all] : [])); } else { wait = []; say.replaceChildren(el('b', '', `ได้ของใหม่ ${got.filter(g => g.isNew).length} แบบ`), el('small', '', `${gem ? `ได้ซ้ำ รับเพชร ${gem} · ` : ''}แตะแต่ละชิ้นเพื่อดูใกล้ ๆ`)); draw(); } };
    const burst = (l, at) => { if (busy) return; busy = true; const t = Math.max(...l.map(g => H.of(g.n))); app.grand({ t, host: dlg, at: l.length > 1 ? stage : at, quick: l.length < 2 && t < 2, words: t > 1 ? WORDS[t] : '', show: () => { if (mine !== turn) return; busy = false; for (const g of l) g.open(); tell(); if (!left.size) tellAll(); } }); };
    $('#hbTen10').replaceChildren(...got.map((g, i) => {
      const t = H.of(g.n), b = el('button', `hc h${t}${shines(g) ? ' orb' : ''}`); b.type = 'button'; b.style.animationDelay = calm ? '0s' : i * .07 + 's';
      const open = () => { b.classList.remove('orb'); b.replaceChildren(thumb(g.n)); if (g.isNew) b.append(el('small', '', 'ใหม่')); b.setAttribute('aria-label', `${name(g.n)} ${H.TIER[t]}`); };
      g.at = b; g.open = () => { left.delete(g); open(); b.classList.add('got'); };
      if (shines(g)) { b.setAttribute('aria-label', 'แสงจากของหายาก แตะเพื่อรับ'); b.append(el('span', 'ball')); } else open();
      b.addEventListener('click', () => { if (left.has(g)) burst([g], b); else if (!left.size) look(g.n, gain(g)); }); return b;
    }));
    busy = false; tell(); draw();
  }
  $('#hbOne').addEventListener('click', () => pull(1)); $('#hbTen').addEventListener('click', () => pull(10));
  $('#hbTk').addEventListener('click', () => { if (!busy) app.swap(n => { app.toast(`แลกเพชร ${(n * Frames.PRICE).toLocaleString('en')} เป็นคูปอง ${n.toLocaleString('en')} ใบแล้ว`); purse(); }); });
  // Closing before tapping loses nothing: what was drawn is already kept.
  dlg.addEventListener('close', () => { turn++; busy = false; if (wait.length) { wait = []; app.toast('เก็บของที่สุ่มได้ไว้ให้แล้ว'); } tellAll(); app.closed(); });
  function draw2(tiers, box) { // what differs between his box and hers
    $('#h11').textContent = man > 1 ? 'กาชาเครื่องประดับ' : 'กาชาเสื้อผ้า'; $('.hbG').hidden = man > 1; for (const [i, b] of [$('#hbHer'), $('#hbHim')].entries()) { b.setAttribute('aria-pressed', i === man); b.disabled = busy || wait.length > 0; }
    $('#hbFor').textContent = ['ทรงผม ชุดไทย เดรส ชุดราตรี เสื้อ กางเกงและกระโปรงสำหรับตัวละครหญิง ดวงตาใส่ได้ทั้งชายและหญิง', 'ทรงผม เสื้อ กางเกง และชุดเต็มตัวสำหรับตัวละครชาย ดวงตาใส่ได้ทั้งชายและหญิง', 'ปีก เอฟเฟกต์ และหัวสัตว์ขนฟู ใส่ได้ทั้งชายและหญิง'][man]; $('#hbRule span').textContent = H.best(man) > 1 ? 'ทอง (หายากที่สุด) 1 ชิ้น ถ้าได้ทองก่อนครบจะเริ่มนับใหม่' : 'ของหายากมาก 1 ชิ้น ถ้าได้ก่อนครบจะเริ่มนับใหม่'; const odds = H.odds(man);
    $('#hbOdds').replaceChildren(...tiers.map(t => { const e = el('li'), has = box.filter(n => H.of(n) === t), of = s => has.some(n => H.slot(n) === s); e.append(word(one(t)), el('span', '', [[0, 'ผม'], [1, 'เสื้อ'], [2, man ? 'กางเกง' : 'กางเกง/กระโปรง'], [7, man ? 'ชุด' : t === 3 ? 'เดรส' : t === 1 ? 'ชุดไทย' : 'ชุดราตรี'], [6, 'ปีก'], [4, 'ดวงตา'], [8, 'เอฟเฟกต์'], [9, 'หัวสัตว์ขนฟู']].filter(([s]) => of(s)).map(([, t]) => t).join(' · ') + (H.lit(t) ? ' · มีแสง' : '')), el('b', '', odds[t] + '%')); return e; }));
  }
  const first = () => { const box = H.box(man), t = H.has(4, man) ? 4 : H.best(man), l = box.filter(n => H.of(n) === t); look(secret(box, t, n => app.luck().hair[n]) || l[Math.floor(Math.random() * l.length)]); }, turnTo = m => { if (busy || wait.length || m === man) return; man = m; first(); draw(); };
  $('#hbHer').addEventListener('click', () => turnTo(0)); $('#hbHim').addEventListener('click', () => turnTo(1));
  const open = async kind => { app.luck(); wait = []; busy = false; dlg.showModal(); dlg.scrollTop = 0; man = kind === 'a' ? 2 : app.male() ? 1 : 0; first(); draw(); try { await app.ready(); } catch { return app.toast('โหลดตัวละครไม่สำเร็จ ลองอีกครั้ง'); } if (!running) { running = true; requestAnimationFrame(frame); } };
  open.thumb = thumb; open.word = name; open.draw = () => { if (dlg.open) draw(); }; return open;
}
