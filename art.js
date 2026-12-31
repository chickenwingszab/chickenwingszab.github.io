// All drawings: faces (avatars and stickers), walking bear.
const Art = (() => {
  const uri = s => 'data:image/svg+xml,' + encodeURIComponent(s);
  const L = '#4a5583';
  const eyes = {
    happy: `<circle cx="37" cy="52" r="4.5" fill="${L}"/><circle cx="63" cy="52" r="4.5" fill="${L}"/><circle cx="38.500" cy="50.500" r="1.500" fill="#fff"/><circle cx="64.500" cy="50.500" r="1.500" fill="#fff"/>`,
    laugh: `<path d="M31 54q6-9 12 0M57 54q6-9 12 0" fill="none" stroke="${L}" stroke-width="4" stroke-linecap="round"/>`,
    love: `<path id="h" d="M37 60c-13-8-8-17-3-16q2 0 3 3 1-3 3-3c5-1 10 8-3 16zM63 60c-13-8-8-17-3-16q2 0 3 3 1-3 3-3c5-1 10 8-3 16z" fill="#ee4585"/>`,
    cry: `<path d="M31 50q6 7 12 0M57 50q6 7 12 0" fill="none" stroke="${L}" stroke-width="4" stroke-linecap="round"/><path d="M34 58q-6 11 0 13 6-2 0-13zM66 58q-6 11 0 13 6-2 0-13z" fill="#5bb8ee"/>`,
    wow: `<circle cx="37" cy="51" r="7" fill="${L}"/><circle cx="63" cy="51" r="7" fill="${L}"/><circle cx="39" cy="48" r="2.500" fill="#fff"/><circle cx="65" cy="48" r="2.500" fill="#fff"/>`,
    sleep: `<path d="M31 51q6 6 12 0M57 51q6 6 12 0" fill="none" stroke="${L}" stroke-width="4" stroke-linecap="round"/><path d="M74 8h12L74 22h12M88 26h8l-8 9h8" fill="none" stroke="#2f7fb5" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>`,
    angry: `<circle cx="37" cy="54" r="4.500" fill="${L}"/><circle cx="63" cy="54" r="4.500" fill="${L}"/><path d="M29 43l14 6M71 43l-14 6" stroke="${L}" stroke-width="4" stroke-linecap="round"/>`,
    party: `<path d="M31 54q6-9 12 0M57 54q6-9 12 0" fill="none" stroke="${L}" stroke-width="4" stroke-linecap="round"/><path d="M36 25 50-2l14 27q-14 6-28 0z" fill="#ffd44a" stroke="#ff8db7" stroke-width="3"/><circle cx="50" cy="0" r="5" fill="#ff8db7"/><path d="M8 14l5 5M92 14l-5 5M6 84l6-3M94 84l-6-3" stroke="#6fc1f0" stroke-width="4" stroke-linecap="round"/>`
  };
  const mouths = { happy: 'M43 69q3.500 5 7 0 3.500 5 7 0', cry: 'M43 74q7-7 14 0', angry: 'M43 74q7-6 14 0', sleep: 'M46 72q4 3 8 0' };
  const face = (mood, fur, inner, bg) => uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${mood === 'party' ? '0 -8 100 104' : '0 0 100 100'}" width="200" height="200">${bg ? `<path fill="${bg}" d="M0 0h100v100H0z"/>` : ''}
<g stroke="#8fb5d6" stroke-width="2.500"><circle cx="24" cy="30" r="13" fill="${fur}"/><circle cx="76" cy="30" r="13" fill="${fur}"/>
<path d="M50 20c27 0 38 17 38 37S72 90 50 90 12 77 12 57s11-37 38-37z" fill="${fur}"/></g>
<circle cx="24" cy="30" r="6" fill="${inner}"/><circle cx="76" cy="30" r="6" fill="${inner}"/>
<ellipse cx="25" cy="66" rx="7" ry="5" fill="#ffabc8"/><ellipse cx="75" cy="66" rx="7" ry="5" fill="#ffabc8"/><ellipse cx="50" cy="69" rx="15" ry="12" fill="#fff"/>
${eyes[mood]}<ellipse cx="50" cy="63" rx="5" ry="3.500" fill="${L}"/>
${mood === 'laugh' || mood === 'love' || mood === 'party' ? `<path d="M42 70h16q-2 11-8 11t-8-11z" fill="#e0527f"/>` : mood === 'wow' ? `<ellipse cx="50" cy="75" rx="4" ry="5" fill="#e0527f"/>` : `<path d="${mouths[mood]}" fill="none" stroke="${L}" stroke-width="2.500" stroke-linecap="round"/>`}</svg>`);
  const moods = { happy: 'ยิ้ม', laugh: 'หัวเราะ', love: 'รักเลย', wow: 'ตกใจ', cry: 'ร้องไห้', angry: 'งอน', sleep: 'ง่วง', party: 'ฉลอง' };
  const stickers = Object.fromEntries(Object.keys(moods).map(k => [k, face(k, '#fff', '#ffc3d9', '')]));
  const wing = (a, b) => `<path d="M13 12C10 0 0 1 2 8q1 5 11 4zM13 12c3-12 13-11 11-4q-1 5-11 4z" fill="${a}"/><path d="M13 12C5 11 3 18 7 21q4 2 6-9zM13 12c8-1 10 6 6 9q-4 2-6-9z" fill="${b}"/>`;
  // Dog, cat, horse and guinea pig share a head outline, eyes and cheeks; the rest is their own.
  const pet = (bg, line, back, fur, marks, front, pale) => uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="200" height="200"><path fill="${bg}" d="M0 0h100v100H0z"/><g stroke="${line}" stroke-width="2.500" stroke-linejoin="round">${back}${fur}</g>${marks}${eyes.happy}${pale ? '' : '<ellipse cx="24" cy="65" rx="6.500" ry="4.500" fill="#ff9dbf" opacity=".85"/><ellipse cx="76" cy="65" rx="6.500" ry="4.500" fill="#ff9dbf" opacity=".85"/>'}${front}</svg>`);
  const head = c => `<path d="M50 20c27 0 38 17 38 37S72 90 50 90 12 77 12 57s11-37 38-37z" fill="${c}"/>`;
  const smile = y => `<path d="M43 ${y}q3.500 5 7 0 3.500 5 7 0" fill="none" stroke="${L}" stroke-width="2.500" stroke-linecap="round"/>`;
  const dog = pet('#a9dcfb', '#b98a5e', '', head('#fff3e0'), '<path d="M52 21c22 0 35 15 35 35-4 10-15 12-23 6-8-7-14-25-12-41z" fill="#e9b983"/>',
    `<g stroke="#b98a5e" stroke-width="2.500"><path d="M27 25C11 21 3 36 5 54c1 13 13 15 17 4 3-11 3-22 5-33z" fill="#d49a5f"/><path d="M73 25c16-4 24 11 22 29-1 13-13 15-17 4-3-11-3-22-5-33z" fill="#d49a5f"/></g><ellipse cx="50" cy="70" rx="17" ry="13" fill="#fff"/><path d="M45 77h10v5a5 6 0 0 1-10 0z" fill="#f0719c"/><ellipse cx="50" cy="63" rx="6.500" ry="4.500" fill="${L}"/>${smile(73)}`);
  const cat = pet('#fff0b3', '#d08d55', '<path d="M17 46 16 11q1-4 5-2l24 17zM83 46l1-35q-1-4-5-2L55 26z" fill="#ffc48a"/>', head('#ffc48a'),
    '<path d="M22 32l1-13 12 9zM78 32l-1-13-12 9z" fill="#ffb3cd"/><path d="M50 22v14M40 24l2 10M60 24l-2 10M13 52l9 2M87 52l-9 2" stroke="#e8944d" stroke-width="4" stroke-linecap="round"/>',
    `<ellipse cx="50" cy="69" rx="15" ry="11" fill="#fff"/><path d="M45 61h10l-5 6z" fill="#f0719c" stroke="#f0719c" stroke-width="2" stroke-linejoin="round"/>${smile(70)}<path d="M4 62l15 3M4 74l15-3M96 62l-15 3M96 74l-15-3" stroke="${L}" stroke-width="2" stroke-linecap="round"/>`);
  const horse = pet('#ffd3e3', '#a87450', '<path d="M27 34 22 8q1-4 5-2l15 17zM73 34l5-26q-1-4-5-2L58 23z" fill="#d79c70"/><path d="M27 24q-14 8-15 30-1 18 7 28 8-8 9-26z" fill="#8a5a44"/>', '<path d="M50 16c20 0 28 14 27 32-1 15-3 24-6 33-3 10-10 14-21 14s-18-4-21-14c-3-9-5-18-6-33-1-18 7-32 27-32z" fill="#d79c70"/>',
    '<path d="M50 42c5 0 6 10 6 20H44c0-10 1-20 6-20z" fill="#fff"/><path d="M50 95c-14 0-22-6-22-17s9-17 22-17 22 6 22 17-8 17-22 17z" fill="#ffe3cd"/>',
    `<path d="M36 6q15-8 27 4 6 10-1 25-6-8-12-9-8 8-18 7 7-7 4-13-5-6 0-14z" fill="#8a5a44"/><ellipse cx="42" cy="73" rx="3" ry="4" fill="#a87450"/><ellipse cx="58" cy="73" rx="3" ry="4" fill="#a87450"/><path d="M40 83q10 7 20 0" fill="none" stroke="${L}" stroke-width="2.500" stroke-linecap="round"/>`, true);
  const cavy = pet('#cdeafd', '#b07a52', '<path d="M22 36C6 26 1 42 8 53q6 7 15 0zM78 36c16-10 21 6 14 17q-6 7-15 0z" fill="#f0a9a9"/>', '<path d="M50 18c25 0 41 18 41 42 0 20-16 31-41 31S9 80 9 60c0-24 16-42 41-42z" fill="#fff"/>',
    '<path d="M44 19C24 21 11 36 10 58c1 9 12 13 22 9 12-6 15-26 12-48z" fill="#e2a066"/><path d="M56 19c20 2 33 17 34 39-1 9-12 13-22 9-12-6-15-26-12-48z" fill="#8a5a44"/>',
    `<path d="M50 24q-8-8-14-7M50 24q0-10 5-14M50 24q8-6 13-4" fill="none" stroke="#e2a066" stroke-width="4" stroke-linecap="round"/><circle cx="63" cy="52" r="6.500" fill="none" stroke="#fff" stroke-width="2"/><ellipse cx="50" cy="70" rx="16" ry="12" fill="#fff"/><path d="M46 61h8l-4 5z" fill="#f0719c" stroke="#f0719c" stroke-width="2" stroke-linejoin="round"/>${smile(69)}<path d="M46.500 71.500h7v6q-3.500 2-7 0z" fill="#fff" stroke="${L}" stroke-width="1.500"/>`);
  const rabbit = pet('#ffc3d9', '#8fb5d6', '<path d="M43 46C29 40 21 12 30 6s20 14 19 38zM57 46c14-6 22-34 13-40S50 20 51 44z" fill="#fff"/><path d="M41 38c-8-7-11-22-8-25s10 10 11 25zM59 38c8-7 11-22 8-25S57 23 56 38z" fill="#ffb3cd" stroke="none"/>', '<path d="M50 34c23 0 34 13 34 29S71 92 50 92 16 79 16 63s11-29 34-29z" fill="#fff"/>', '',
    `<path d="M46 61h8l-4 5z" fill="#f0719c" stroke="#f0719c" stroke-width="2" stroke-linejoin="round"/><path d="M45.500 73h9v7q-4.500 2-9 0zM50 73v7" fill="#fff" stroke="${L}" stroke-width="1.500"/>${smile(70)}`);
  const pig = pet('#fff0b3', '#e0749c', '<path d="M19 45C8 30 8 15 14 12c9-1 22 5 28 14zM81 45c11-15 11-30 5-33-9-1-22 5-28 14z" fill="#ff9dbf"/>', head('#ffc4d8'), '',
    `<ellipse cx="50" cy="66" rx="16" ry="11.500" fill="#ff9dbf" stroke="#e0749c" stroke-width="2.500"/><ellipse cx="44" cy="66" rx="3" ry="4.500" fill="#b84a76"/><ellipse cx="56" cy="66" rx="3" ry="4.500" fill="#b84a76"/><path d="M42 81q8 6 16 0" fill="none" stroke="${L}" stroke-width="2.500" stroke-linecap="round"/>`);
  // Saved profiles refer to pictures by position, so new ones go at the end; menu sets the order shown.
const menu = [[5, 'หมา'], [6, 'แมว'], [3, 'กระต่าย'], [1, 'หมี'], [9, 'หมู']];
  const presets = [face('happy', '#fff', '#ffc3d9', '#a9dcfb'), face('happy', '#ffc9dc', '#ff94ba', '#fff0b3'), face('happy', '#ffe48c', '#ffc53d', '#ffd3e3'), rabbit,
    uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-5 -6 36 36" width="200" height="200"><path fill="#fff0b3" d="M-5-6h36v36H-5z"/>${wing('#ff8db7', '#6fc1f0')}<path d="M13 7v11" stroke="${L}" stroke-width="2" stroke-linecap="round"/></svg>`), dog, cat, horse, cavy, pig];
  const crown = '<svg viewBox="0 0 40 30" aria-hidden="true"><path d="M4 26 2 7l10 8 8-13 8 13 10-8-2 19z" fill="#fff" stroke="#c72f6c" stroke-width="3" stroke-linejoin="round"/><circle cx="20" cy="19" r="3" fill="#c72f6c"/></svg>';
  const S = 'stroke="#8fb5d6" stroke-width="2.500"';
  // Things the bear can wear, drawn around the top of its head.
  const wear = { scarf: 'ผ้าพันคอ', bow: 'โบว์', hat: 'หมวกปาร์ตี้', flower: 'ดอกไม้' };
  const acc = (k, x, y) => `<g transform="translate(${x} ${y})">${k === 'bow' ? '<path d="M0 0c-6-9-18-9-16 0s10 9 16 0c6-9 18-9 16 0s-10 9-16 0z" fill="#ff8db7" stroke="#d85a8c" stroke-width="2"/><circle r="4" fill="#ffd95c"/>' : k === 'hat' ? '<path d="M-12 5 0-22 12 5q-12 5-24 0z" fill="#ffd44a" stroke="#ff8db7" stroke-width="2.500"/><circle cy="-22" r="4.500" fill="#ff8db7"/>' : k === 'flower' ? [0, 72, 144, 216, 288].map(a => `<circle cy="-7" r="5.500" fill="#ffd95c" transform="rotate(${a})"/>`).join('') + '<circle r="4.500" fill="#ff8db7"/>' : ''}</g>`;
  // Front view, sitting. Arms go up when it cheers.
  const sit = (k, up, mood) => `<svg viewBox="-15 -12 130 117" aria-hidden="true"><ellipse cx="50" cy="99" rx="40" ry="5" fill="#eaa6c2" opacity=".5"/><g ${S}><ellipse cx="50" cy="76" rx="29" ry="23" fill="#fff"/><ellipse cx="29" cy="92" rx="12" ry="8" fill="#fff"/><ellipse cx="71" cy="92" rx="12" ry="8" fill="#fff"/>${up ? '<path d="M27 66Q10 58 8 42q6-7 12 0 3 9 14 14zM73 66q17-8 19-24-6-7-12 0-3 9-14 14z" fill="#fff"/>' : '<path d="M27 62q-10 12-4 22 8 3 11-4l2-12zM73 62q10 12 4 22-8 3-11-4l-2-12z" fill="#fff"/>'}</g><ellipse cx="29" cy="93" rx="5" ry="3.500" fill="#ffc3d9"/><ellipse cx="71" cy="93" rx="5" ry="3.500" fill="#ffc3d9"/><image href="${face(mood || 'happy', '#fff', '#ffc3d9', '')}" x="14" y="-6" width="72" height="72"/>${k === 'scarf' ? '<path d="M27 58q23 13 46 0l1 8q-24 13-48 0z" fill="#ff8db7"/><path d="M60 66l3 16 10-3-3-16z" fill="#ff8db7"/><path d="M63 77l9-3" stroke="#ffd95c" stroke-width="3.500"/>' : acc(k, k === 'hat' ? 50 : 68, k === 'hat' ? 9 : 14)}</svg>`;
  const nap = k => `<svg viewBox="0 0 130 105" aria-hidden="true"><ellipse cx="65" cy="99" rx="56" ry="5" fill="#eaa6c2" opacity=".5"/><g ${S}><path d="M8 84C8 56 34 48 62 52s44 14 42 30-14 16-46 16S8 98 8 84z" fill="#fff"/></g><image href="${face('sleep', '#fff', '#ffc3d9', '')}" x="64" y="32" width="66" height="66"/>${k === 'scarf' ? '<path d="M62 78q4 14 14 18l-7 3q-12-7-14-18z" fill="#ff8db7"/>' : acc(k, k === 'hat' ? 97 : 80, k === 'hat' ? 46 : 50)}</svg>`;
  // Side view, facing right.
  const walker = k => `<svg viewBox="0 0 130 105" aria-hidden="true"><ellipse cx="62" cy="99" rx="46" ry="5" fill="#eaa6c2" opacity=".5"/><g id="flip">
<g fill="#dcecf8" ${S}><path class="leg b" d="M30 62h16v28q0 6-6 6h-8q-5 0-5-5z"/><path class="leg a" d="M72 62h16v28q3 6-4 6h-8q-5 0-5-5z"/></g>
<g class="bod"><circle cx="14" cy="52" r="7" fill="#fff" ${S}/><path d="M12 58C10 32 34 24 58 28c22 0 36 10 36 30 0 18-14 22-40 22S14 78 12 58z" fill="#fff" ${S}/><path d="M18 66c10 12 50 13 70 3-6 9-18 10-34 10S24 78 18 66z" fill="#dcecf8"/></g>
<g fill="#fff" ${S}><path class="leg a" d="M19 64h17v27q2 6-5 6h-8q-6 0-6-6z"/><path class="leg b" d="M62 64h17v27q2 6-5 6h-8q-6 0-6-6z"/></g>
<g class="bod">${k === 'scarf' ? '<path d="M72 48q16 14 32 4l2 9q-20 12-36-2z" fill="#ff8db7"/><path d="M76 56l-5 20 12-2 1-14z" fill="#ff8db7"/><path d="M72 71l11-2" stroke="#ffd95c" stroke-width="4"/>' : ''}
<circle cx="82" cy="13" r="8" fill="#fff" ${S}/><circle cx="82" cy="13" r="3.500" fill="#ffc3d9"/><circle cx="104" cy="12" r="8" fill="#fff" ${S}/><circle cx="104" cy="12" r="3.500" fill="#ffc3d9"/>
<path d="M94 12c16 0 22 9 23 17 9 1 10 13 1 16-5 9-15 11-24 11-16 0-24-9-24-22s9-22 24-22z" fill="#fff" ${S}/>
<circle cx="93" cy="32" r="3.500" fill="${L}"/><circle cx="110" cy="31" r="3.500" fill="${L}"/><ellipse cx="120" cy="35" rx="4.500" ry="3.500" fill="${L}"/><path d="M108 44q5 4 10-1" fill="none" stroke="${L}" stroke-width="2.500" stroke-linecap="round"/><ellipse cx="90" cy="42" rx="5.500" ry="3.500" fill="#ffabc8"/>${acc(k, k === 'hat' ? 92 : 82, k === 'hat' ? 10 : 13)}</g></g></svg>`;
  // The five of the menu are portraits now; whoever still has one of the others keeps it.
  Object.assign(presets, { 5: Faces.dog, 6: Faces.cat, 3: Faces.rabbit, 1: Faces.bear, 9: Faces.pig });
  return { menu, wear, sit, nap, stickers, moods, presets, crown, walker };
})();
