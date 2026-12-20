// Ninth batch: "anything goes" letter prompts. Any Pokémon, move, Ability or item counts, so
// every fan has dozens of answers; spelling prompts like these stay in the Safari Zone.
const E = require('./entities');
const { families } = require('./families');

const pop = i => E.list[i].pop;
const fam = (name, fn) => families.push({ name, fn });
const POOL = E.list.map((e, i) => ({ e, i })).filter(x => 'pmai'.includes(x.e.k));
const letters = n => n.normalize('NFD').toUpperCase().replace(/[^A-Z]/g, '');
const or = cs => cs.length === 1 ? cs[0] : cs.slice(0, -1).join(', ') + (cs.length > 2 ? ',' : '') + ' or ' + cs[cs.length - 1];
const score = i => pop(i) + (E.list[i].k === 'p' ? 2 : 0);

fam('mixed-pairs', () => {
  const out = [];
  for (const cs of [['B', 'T'], ['D', 'F'], ['G', 'R'], ['A', 'L'], ['H', 'E', 'W'], ['I', 'N', 'K', 'O']]) {
    out.push({ cat: 'world', text: 'Name a Pokémon, move, Ability or item that starts with ' + or(cs),
      hint: 'Any one of the four: Pokémon species, moves, Abilities and items all count.',
      ids: POOL.filter(x => cs.includes(letters(x.e.n)[0])).map(x => x.i), score, max: 900 });
  }
  for (const cs of [['T'], ['Y'], ['R', 'L'], ['N', 'S'], ['D', 'H', 'M', 'K'], ['A', 'G', 'P', 'O']]) {
    out.push({ cat: 'world', text: 'Name a Pokémon, move, Ability or item whose name ends in ' + or(cs),
      hint: 'Any one of the four counts. Only the last letter matters: Pikachu ends in U, Life Orb in B.',
      ids: POOL.filter(x => { const l = letters(x.e.n); return cs.includes(l[l.length - 1]); }).map(x => x.i), score, max: 900 });
  }
  return out;
});

// More "learns both" pairs: two well-known moves whose learner lists overlap only in part, so the
// prompt asks for something neither move alone does.
const D = require('./data');
const F = require('./fame');
const LEARN_HINT = 'Any game, any method: level-up, TM, HM, tutor, egg move or event. Evolutions count if a pre-evolution can learn it.';
const sp = s => E.id('p:' + s.sid);
fam('learns-both-2', () => [
  ['reflect', 'lightscreen'], ['shadowball', 'hyperbeam'], ['earthquake', 'hyperbeam'], ['rockslide', 'hyperbeam'],
  ['hyperbeam', 'dig'], ['earthquake', 'rocktomb'], ['earthquake', 'doubleedge'], ['irontail', 'bodyslam'],
  ['rockslide', 'bodyslam'], ['brickbreak', 'bodyslam'], ['dig', 'strength'], ['blizzard', 'waterpulse'],
  ['waterpulse', 'icywind'], ['zenheadbutt', 'bodyslam'], ['headbutt', 'strength'],
].map(([a, b]) => {
  const A = D.moveById[a], B = D.moveById[b];
  if (!A || !B) { console.warn('learns-both-2: missing', a, b); return null; }
  const iconic = new Set([...(F.ICONIC_USERS[a] || []), ...(F.ICONIC_USERS[b] || [])]);
  return { cat: 'learnsets', text: 'Name a Pokémon that can learn both ' + A.name + ' and ' + B.name, hint: 'It needs both moves. ' + LEARN_HINT,
    ids: D.species.filter(s => s.learn.has(a) && s.learn.has(b)).map(sp),
    score: i => { const s = E.list[i].ref; let x = 0; if (iconic.has(s.name)) x += 10; if (s.types.includes(A.type)) x += 3; if (s.types.includes(B.type)) x += 3; return pop(i) + x; } };
}).filter(Boolean));

// Places and people by first letter: towns, landmarks and characters from the games and anime.
// Every group has well-known answers on both sides (Saffron City and Misty, Pallet Town and Brock…).
fam('world-letters', () => {
  const pool = E.list.map((e, i) => ({ e, i })).filter(x => x.e.k === 'l' || x.e.k === 'c');
  return [['S', 'C', 'M'], ['P', 'A', 'B'], ['G', 'L', 'R', 'T'], ['D', 'F', 'H', 'K', 'V', 'W']].map(cs => ({
    cat: 'world', text: 'Name a place or character that starts with ' + or(cs),
    hint: 'Towns, cities, landmarks and people from the games or anime all count, but not numbered routes. Go by the full name: Professor Oak starts with P, Mt. Moon with M.',
    ids: pool.filter(x => cs.includes(letters(x.e.n)[0])).map(x => x.i), score: pop, max: 900 }));
});
