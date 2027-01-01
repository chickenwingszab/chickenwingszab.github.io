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
