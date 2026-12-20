// Eighth batch: Pokémon and moves whose first letter matches their type (Gengar, Ghost;
// Flamethrower, Fire).
const D = require('./data');
const E = require('./entities');
const { families } = require('./families');

const pop = i => E.list[i].pop;
const sp = s => E.id('p:' + s.sid);
const mvI = m => E.id('m:' + m.mid);
const fam = (name, fn) => families.push({ name, fn });
const first = n => n.normalize('NFD').replace(/[^A-Za-z]/g, '')[0].toUpperCase();

fam('type-letter', () => {
  const mons = D.species.filter(s => s.types.some(t => t[0] === first(s.name))).map(sp);
  const moves = D.moves.filter(m => mvI(m) != null && m.type[0] === first(m.name)).map(mvI);
  return [{
    cat: 'names', text: 'Name a Pokémon or move whose first letter matches its type',
    hint: 'Gengar (Ghost), Psyduck (Psychic), Flamethrower (Fire), Ice Beam (Ice)… Either type of a dual-type Pokémon counts. Pokémon go by their regular form.',
    ids: mons.concat(moves).filter(i => i != null), score: pop,
  }];
});
