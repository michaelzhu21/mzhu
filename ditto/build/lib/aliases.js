// Extra ways players type answers: town names without "Town"/"City", Berries without "Berry",
// and common battle shorthand. An alias is only added when no other answer already uses that spelling.
const E = require('./entities');
const { Dex } = require('./data');

// Z-Moves and Max Moves are never answers, but players type them: keep them in the
// lexicon as their own kind so the game can say why they don't count.
for (const m of Dex.moves.all()) {
  if (!(m.isZ || m.isMax) || m.isNonstandard === 'CAP' || E.has('m:' + m.id) || E.has('z:' + m.id)) continue;
  E.add('z:' + m.id, 'z', m.name.normalize('NFC'), [], 0, null);
}

const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/♀/g, 'f').replace(/♂/g, 'm').replace(/&/g, 'and').replace(/[^a-z0-9]/g, '');

const taken = new Map();
E.list.forEach((e, i) => { for (const s of [e.n, ...e.al]) { const k = norm(s); if (!taken.has(k)) taken.set(k, i); } });
let added = 0;
function alias(i, a) {
  const k = norm(a);
  if (k.length < 2 || taken.has(k)) return;
  E.list[i].al.push(a); taken.set(k, i); added++;
}

E.list.forEach((e, i) => {
  if (e.k === 'l') { const m = e.n.match(/^(.+?) (Town|City|Village)$/); if (m) alias(i, m[1]); }
  if (e.k === 'i') { const m = e.n.match(/^(.+?) Berry$/); if (m) alias(i, m[1]); }
});

// Gigantamax and Eternamax forms aren't separate answers: their names point at the species.
for (const f of Dex.species.all()) {
  if (!/Gmax$|^Eternamax$/.test(f.forme || '')) continue;
  const key = 'p:' + Dex.species.get(f.baseSpecies).id;
  if (!E.has(key)) continue;
  const n = f.baseSpecies.normalize('NFC'), i = E.id(key);
  const pre = f.forme === 'Eternamax' ? ['Eternamax'] : ['Gigantamax', 'G-Max', 'Gmax'];
  for (const w of pre) { alias(i, w + ' ' + n); alias(i, n + ' ' + w); }
}

// "Hidden Power Fire" and friends are all Hidden Power.
if (E.has('m:hiddenpower')) for (const t of ['Fire', 'Water', 'Grass', 'Electric', 'Ice', 'Fighting', 'Poison', 'Ground', 'Flying', 'Psychic', 'Bug', 'Rock', 'Ghost', 'Dragon', 'Dark', 'Steel', 'Fairy'])
  alias(E.id('m:hiddenpower'), 'Hidden Power ' + t);

const SHORT = {
  'm:earthquake': ['EQ'], 'm:thunderbolt': ['T-Bolt', 'TBolt'], 'm:dragondance': ['DD'], 'm:swordsdance': ['SD'], 'm:stealthrock': ['SR', 'Rocks'],
  'm:closecombat': ['CC'], 'm:nastyplot': ['NP'], 'm:calmmind': ['CM'], 'm:quiverdance': ['QD'], 'm:substitute': ['Sub'], 'm:willowisp': ['Wisp', 'WoW'],
  'm:shadowball': ['SBall'], 'm:hyperbeam': ['HBeam'], 'm:bulkup': ['BU'], 'm:icebeam': ['IBeam'], 'm:knockoff': ['Knock'], 'm:extremespeed': ['ESpeed', 'E-Speed'],
  'm:thunderwave': ['TWave', 'T-Wave'], 'm:toxicspikes': ['TSpikes', 'T-Spikes'], 'm:hiddenpower': ['HP'], 'm:selfdestruct': ['Self Destruct'],
  'i:life orb': ['LO'], 'i:choice specs': ['Specs'], 'i:choice band': ['Band'], 'i:choice scarf': ['Scarf'], 'i:leftovers': ['Lefties', 'Lefty'],
  'i:focus sash': ['Sash'], 'i:assault vest': ['AV'], 'i:heavy-duty boots': ['Boots', 'HDB'], 'i:rocky helmet': ['Helmet'], 'i:booster energy': ['Booster'],
  'i:rare candy': ['Candy'], 'i:exp. share': ['Exp Share'],
};
for (const [key, list] of Object.entries(SHORT)) {
  if (!E.has(key)) { console.warn('aliases: no entity', key); continue; }
  for (const a of list) alias(E.id(key), a);
}
if (process.env.DITTO_VERBOSE) console.error('aliases added', added);

module.exports = {};
