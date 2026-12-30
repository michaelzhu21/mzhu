// Plans the Daily Encounter: which 7 prompts each day gets, for DAYS days from EPOCH (index.html has the same one).
// The point of a plan is that a rare answer shouldn't pay twice in one run, so a day's prompts are chosen to share
// as few Dusk Ball and Master Ball answers as possible. Each day has:
//   - 3 or 4 Pokémon prompts, each from a different category, 1 or 2 move prompts, and the rest from items, Abilities,
//     places and people (MIX)
//   - one prompt per family, and no more than 2 that few household names answer
//   - nothing asked in the last two months (three weeks or more, for the kinds of prompt there are fewer of: GAP)
// daily.json keeps the plan, by a hash of each prompt's text, so days already planned stay as they are when prompts
// are added. `node build.js --replan` plans again from the day after tomorrow, which lets new prompts in.
const fs = require('fs');
const path = require('path');
const IDS = require('./ids');
const FILE = path.join(__dirname, 'daily.json');
const EPOCH = Date.UTC(2026, 11, 19), DAYS = 420, TRIES = 40;

const SKIP_FAMS = new Set(['shape', 'type-shape', 'dexnum', 'move-names', 'mixed']);
// spelling games (first letters, last letters, letters inside) stay in the Safari Zone
const SPELLING = /\b(starts? with|starting with|ends? in|the letters? |no letter )|"[A-Z]{2}"/;
const LOW_EASE = 22;
const GROUP = { p: 'p', f: 'p', m: 'm', i: 'x', a: 'x', l: 'w', c: 'w' }; // Pokémon, moves, items and Abilities, the world
const GAP = { p: 60, m: 40, x: 22, w: 20 };
// how many of each a day gets; the days go round this list
const MIX = [{ p: 4, m: 1, x: 1, w: 1 }, { p: 3, m: 2, x: 1, w: 1 }, { p: 4, m: 2, x: 1, w: 0 }, { p: 3, m: 2, x: 1, w: 1 }, { p: 4, m: 1, x: 1, w: 1 }, { p: 4, m: 2, x: 0, w: 1 }];

const hash = s => { let h = 2166136261; for (let k = 0; k < s.length; k++) { h ^= s.charCodeAt(k); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
const pc = x => { x -= (x >>> 1) & 0x55555555; x = (x & 0x33333333) + ((x >>> 2) & 0x33333333); return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24; };

// prompts: [{ text, shown, cat, fam, ids (in rank order), poke, ease }], kindOf: entity id -> its kind
module.exports = function plan(prompts, kindOf, entities, replan) {
  const key = prompts.map(p => hash(p.text)), at = new Map(key.map((k, i) => [k, i]));
  if (at.size !== key.length) throw new Error('two prompts share a hash');
  let days = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : [];
  if (replan) days = days.slice(0, Math.max(0, Math.floor((Date.now() - EPOCH) / 864e5) + 2));
  const gone = days.findIndex(d => d.some(k => !at.has(k)));
  if (gone >= 0) throw new Error('day ' + gone + ' in lib/daily.json has a prompt that no longer exists; --replan if it is still to come');

  // the Dusk and Master Ball answers of each prompt that can be dealt, as bits
  const W = Math.ceil(entities / 32), rare = [], group = [];
  prompts.forEach((p, i) => {
    const b = new Uint32Array(W), n = p.ids.length, count = {};
    p.ids.forEach((id, r) => { count[GROUP[kindOf(id)]] = (count[GROUP[kindOf(id)]] || 0) + 1; if (IDS.tierOf(r, n, p.poke) >= 3) b[id >> 5] |= 1 << (id & 31); });
    rare[i] = b; group[i] = Object.keys(count).length > 1 && p.cat !== 'world' ? null : Object.entries(count).sort((a, b) => b[1] - a[1])[0][0];
  });
  const memo = new Map();
  const shared = (a, b) => {
    const k = a < b ? a * 65536 + b : b * 65536 + a;
    let n = memo.get(k);
    if (n == null) { n = 0; for (let w = 0; w < W; w++) { const v = rare[a][w] & rare[b][w]; if (v) n += pc(v); } memo.set(k, n); }
    return n;
  };
  const total = set => { let n = 0; for (let a = 1; a < set.length; a++) for (let b = 0; b < a; b++) n += shared(set[a], set[b]); return n; };

  if (days.length < DAYS) {
    const can = prompts.map((p, i) => i).filter(i => group[i] && prompts[i].ease >= 10 && !SKIP_FAMS.has(prompts[i].fam) && !/Conquest/.test(prompts[i].shown) && !SPELLING.test(prompts[i].shown));
    const last = new Map(), uses = new Map();
    days.forEach((d, n) => d.forEach(k => { last.set(at.get(k), n); uses.set(at.get(k), (uses.get(at.get(k)) || 0) + 1); }));
    let seed = 90210 + days.length;
    const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const worn = i => 0.5 * (uses.get(i) || 0); // a slight lean towards prompts that haven't come up yet
    for (let n = days.length; n < DAYS; n++) {
      const free = g => mix(can.filter(i => group[i] === g && (!last.has(i) || n - last.get(i) >= GAP[g])));
      const pool = { p: free('p'), m: free('m'), x: free('x'), w: free('w') };
      const want = MIX[n % MIX.length];
      let best = null, bestCost = Infinity;
      const low = i => prompts[i].ease < LOW_EASE ? 1 : 0;
      const fits = (set, i) => !set.some(j => prompts[j].fam === prompts[i].fam) && set.reduce((s, j) => s + low(j), low(i)) <= 2;
      for (let t = 0; t < TRIES; t++) {
        const set = [];
        for (const g of ['x', 'w']) for (let k = 0; k < want[g]; k++) { const i = pool[g].slice(t % pool[g].length).find(i => fits(set, i)); if (i != null) set.push(i); }
        const m1 = pool.m[t % pool.m.length]; set.push(m1);
        if (want.m === 2) set.push(pool.m.filter(i => fits(set, i)).map(i => [shared(i, m1) + worn(i), i]).sort((a, b) => a[0] - b[0])[0][1]);
        // a Pokémon prompt at random, then the two or three that clash least with it and with each other
        const first = pool.p.slice(t).find(i => fits(set, i)), base = set.concat(first);
        const near = pool.p.filter(i => prompts[i].cat !== prompts[first].cat && fits(base, i)).map(i => [shared(i, first) + worn(i), i]).sort((a, b) => a[0] - b[0]).slice(0, 60).map(x => x[1]);
        const lows = base.reduce((s, j) => s + low(j), 0), apart = (a, b) => prompts[a].cat !== prompts[b].cat && prompts[a].fam !== prompts[b].fam;
        let rest = null, restCost = Infinity;
        for (let a = 0; a < near.length; a++) for (let b = a + 1; b < near.length; b++) {
          const A = near[a], B = near[b], ab = shared(A, B) + shared(A, first) + shared(B, first) + worn(A) + worn(B);
          if (ab >= restCost || !apart(A, B) || lows + low(A) + low(B) > 2) continue;
          if (want.p === 3) { restCost = ab; rest = [A, B]; continue; }
          for (let c = b + 1; c < near.length; c++) {
            const C = near[c], cost = ab + shared(A, C) + shared(B, C) + shared(C, first) + worn(C);
            if (cost < restCost && apart(A, C) && apart(B, C) && lows + low(A) + low(B) + low(C) <= 2) { restCost = cost; rest = [A, B, C]; }
          }
        }
        if (!rest) continue;
        const day = base.concat(rest), cost = total(day) + day.reduce((s, i) => s + worn(i), 0);
        if (day.length === 7 && cost < bestCost) { bestCost = cost; best = day; }
      }
      if (!best) throw new Error('no set of 7 for day ' + n);
      // friendliest prompt first
      best.sort((a, b) => prompts[b].ease - prompts[a].ease);
      for (const i of best) { last.set(i, n); uses.set(i, (uses.get(i) || 0) + 1); }
      days.push(best.map(i => key[i]));
    }
    fs.writeFileSync(FILE, '[\n' + days.map(d => JSON.stringify(d)).join(',\n') + '\n]\n');
    const planned = days.slice(12).map(d => total(d.map(k => at.get(k)))).sort((a, b) => a - b);
    console.log('daily plan: rare answers shared within a day: median', planned[planned.length >> 1], '90%', planned[Math.floor(planned.length * 0.9)], 'max', planned[planned.length - 1], '| prompts used', uses.size, 'most uses', Math.max(...uses.values()));
  }
  return days.map(d => d.map(k => at.get(k)));
};
