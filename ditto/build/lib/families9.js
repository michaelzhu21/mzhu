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
