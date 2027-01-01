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
