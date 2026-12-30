// Tenth batch: prompts whose rarest answers don't keep turning up elsewhere. Pokémon prompts tied to a
// stretch of generations, plus many more moves, Abilities, items, places and characters, so a set of 7
// can be dealt with hardly any Dusk Ball answer in two of its prompts (see lib/daily.js).
const D = require('./data');
const E = require('./entities');
const W = require('./world');
const { families, mult, learnScore, moveByName } = require('./families');

const fam = (name, fn) => families.push({ name, fn });
const pop = i => E.list[i].pop;
const sp = s => E.id('p:' + s.sid);
const mv = m => E.id('m:' + m.mid);
const list = (a, w) => a.length === 1 ? a[0] : a.slice(0, -1).join(', ') + (a.length > 2 ? ',' : '') + ' ' + w + ' ' + a[a.length - 1];
const types = ts => (/^[AEIOU]/.test(ts[0]) ? 'an ' : 'a ') + (ts.length === 1 ? ts[0] : ts.slice(0, -1).map(t => t + '-').join(', ') + ' or ' + ts[ts.length - 1]) + '-type';

const REGION = ['', 'Kanto', 'Johto', 'Hoenn', 'Sinnoh', 'Unova', 'Kalos', 'Alola', 'Galar', 'Paldea'];
const span = (a, b) => b - a === 1 ? 'Generation ' + a + ' or ' + b + ' (' + REGION[a] + ' or ' + REGION[b] + ')' : 'Generations ' + a + '–' + b + ' (' + REGION[a] + ' to ' + REGION[b] + ')';
const from = (a, b, pred) => D.species.filter(s => s.gen >= a && s.gen <= b && pred(s));
const SPANS = [[1, 2], [8, 9], [3, 4], [7, 9], [1, 3], [5, 7], [6, 9], [3, 5], [4, 6], [1, 4], [5, 9], [2, 5], [4, 7]];

// Deal each fact a different stretch of generations, going round so every stretch gets used.
function dealt(facts, lo, hi, make) {
  const uses = new Map(SPANS.map(s => [s, 0])), out = [];
  for (const f of facts) {
    const fits = SPANS.map(s => ({ s, got: from(s[0], s[1], f.pred) })).filter(x => x.got.length >= lo && x.got.length <= hi);
    if (!fits.length) continue;
    fits.sort((a, b) => uses.get(a.s) - uses.get(b.s) || a.got.length - b.got.length);
    for (const x of fits.slice(0, f.times || 1)) { uses.set(x.s, uses.get(x.s) + 1); out.push(make(f, x.s, x.got)); }
  }
  return out;
}

fam('learns-gen', () => dealt(['Thunderbolt', 'Ice Beam', 'Flamethrower', 'Earthquake', 'Shadow Ball', 'Psychic', 'Surf', 'Dig', 'Swords Dance', 'Fly', 'Hyper Beam', 'Iron Tail', 'Rock Slide',
  'Brick Break', 'Solar Beam', 'Thunder Wave', 'Sludge Bomb', 'U-turn', 'Dark Pulse', 'Energy Ball', 'Bulk Up', 'Calm Mind', 'Body Slam', 'Crunch', 'Aerial Ace', 'Stone Edge', 'Giga Impact', 'Poison Jab',
  'Light Screen', 'Rain Dance', 'Sunny Day', 'Strength', 'Zen Headbutt', 'Iron Head', 'Agility', 'Hyper Voice']
  .map(n => moveByName[n]).map(m => ({ m, pred: s => s.learn.has(m.mid), times: 1 })), 200, 300, (f, s, got) => ({
  cat: 'learnsets', text: 'Name a Pokémon introduced in ' + span(...s) + ' that can learn ' + f.m.name, hint: 'Any game, any method.', ids: got.map(sp), score: learnScore(f.m.mid, f.m.category !== 'Status' ? f.m.type : null) })));

const T = D.TYPES;
fam('matchup-gen', () => dealt([].concat(
  T.map(t => ({ what: 'is weak to ' + t + '-type attacks', pred: s => mult(t, s.types) > 1 })),
  T.map(t => ({ what: 'resists ' + t + '-type attacks', pred: s => mult(t, s.types) < 1 })),
  [['Fire', 'Ice'], ['Water', 'Grass'], ['Electric', 'Rock'], ['Ground', 'Fighting'], ['Fairy', 'Ghost'], ['Flying', 'Psychic'], ['Bug', 'Dark'], ['Rock', 'Ground'], ['Ice', 'Fighting'], ['Ghost', 'Bug'], ['Fire', 'Electric'], ['Grass', 'Fairy']]
    .map(ts => ({ what: 'is weak to ' + ts.join(' or ') + ' attacks', pred: s => ts.some(t => mult(t, s.types) > 1) })),
), 200, 290, (f, s, got) => ({ cat: 'matchups', text: 'Name a Pokémon introduced in ' + span(...s) + ' that ' + f.what, hint: 'Typing only.', ids: got.map(sp), score: pop })));

const STAT = { hp: 'HP', atk: 'Attack', def: 'Defense', spa: 'Special Attack', spd: 'Special Defense', spe: 'Speed' };
fam('stat-gen', () => dealt([].concat(
  Object.keys(STAT).map((k, i) => ({ what: 'with a base ' + STAT[k] + ' of ' + [70, 80, 70, 70, 75, 75][i] + ' or higher', pred: s => s.stats[k] >= [70, 80, 70, 70, 75, 75][i] })),
  Object.keys(STAT).map((k, i) => ({ what: 'with a base ' + STAT[k] + ' of ' + [65, 75, 65, 60, 65, 60][i] + ' or lower', pred: s => s.stats[k] <= [65, 75, 65, 60, 65, 60][i] })),
  [{ what: 'with a higher base Attack than Special Attack', pred: s => s.stats.atk > s.stats.spa }, { what: 'with a higher base Special Attack than Attack', pred: s => s.stats.spa > s.stats.atk },
    { what: 'with a base stat total of 450 or higher', pred: s => s.bst >= 450 }, { what: 'with a base stat total under 450', pred: s => s.bst < 450 },
    { what: 'that is at least 1 m (3′3″) tall', pred: s => s.height >= 1 }, { what: 'that is under 1 m (3′3″) tall', pred: s => s.height < 1 },
    { what: 'that weighs at least 30 kg (66 lb)', pred: s => s.weight >= 30 }, { what: 'that weighs under 30 kg (66 lb)', pred: s => s.weight < 30 }],
), 200, 300, (f, s, got) => ({ cat: 'stats', text: 'Name a Pokémon introduced in ' + span(...s) + ' ' + f.what, hint: 'The species itself.', ids: got.map(sp), score: pop })));

fam('type-gen-2', () => dealt([['Water', 'Flying', 'Fire', 'Psychic'], ['Grass', 'Bug', 'Poison', 'Normal'], ['Fire', 'Ground', 'Rock', 'Fighting', 'Steel'], ['Psychic', 'Ghost', 'Fairy', 'Dark', 'Dragon'],
  ['Dark', 'Fighting', 'Steel', 'Fairy', 'Electric'], ['Water', 'Grass', 'Electric', 'Ice'], ['Dragon', 'Flying', 'Fire', 'Grass'], ['Electric', 'Steel', 'Psychic', 'Normal'], ['Grass', 'Ghost', 'Dark', 'Bug', 'Fighting'],
  ['Water', 'Ground', 'Poison', 'Dark'], ['Normal', 'Flying', 'Bug', 'Fairy'], ['Rock', 'Steel', 'Water', 'Psychic']]
  .map(ts => ({ ts, pred: s => s.types.some(t => ts.includes(t)), times: 2 })), 200, 290, (f, s, got) => ({
  cat: 'types', text: 'Name ' + types(f.ts) + ' Pokémon introduced in ' + span(...s), hint: 'One of its types is enough.', ids: got.map(sp), score: i => pop(i) + (f.ts.includes(E.list[i].ref.types[0]) ? 2 : 0) })));

fam('traits-gen', () => {
  const special = s => s.legendary || s.mythical || s.tags.some(t => /Legendary|Mythical|Ultra Beast|Paradox/.test(t));
  return dealt([
    { what: 'a dual-type Pokémon', pred: s => s.types.length === 2, cat: 'types', times: 3 }, { what: 'a single-type Pokémon', pred: s => s.types.length === 1, cat: 'types', times: 3 },
    { what: 'a Pokémon', end: ' that isn\'t legendary or Mythical', pred: s => !special(s), times: 3 },
    { what: 'a Pokémon', end: ' that evolves or has evolved', pred: s => s.line >= 2, times: 3 },
    { what: 'a Pokémon', end: ' that isn\'t a Water type', pred: s => !s.types.includes('Water'), cat: 'types', times: 2 },
    { what: 'a Pokémon', end: ' that isn\'t a Normal type', pred: s => !s.types.includes('Normal'), cat: 'types', times: 2 },
    { what: 'a Pokémon', end: ' that isn\'t a Grass type', pred: s => !s.types.includes('Grass'), cat: 'types', times: 2 },
    { what: 'a Pokémon', end: ' with a catch rate of 100 or lower', pred: s => s.capture <= 100, times: 2 },
  ], 200, 300, (f, s, got) => ({ cat: f.cat || 'pokedex', text: 'Name ' + f.what + ' introduced in ' + span(...s) + (f.end || ''), hint: 'The species itself.', ids: got.map(sp), score: pop }));
});

// ---------- moves ----------
fam('moves-10', () => {
  const dmg = m => m.category !== 'Status', out = [];
  const M = (text, pred) => out.push({ cat: 'moves', text, hint: 'No Z-Moves or Max Moves.', ids: D.moves.filter(pred).map(mv), score: pop });
  M('Name a damaging move introduced in Generations 1, 2 or 3', m => m.gen <= 3 && dmg(m));
  M('Name a move introduced in Generation 1 or 3', m => m.gen === 1 || m.gen === 3);
  M('Name a move introduced in Generation 1 or 5', m => m.gen === 1 || m.gen === 5);
  M('Name a move introduced in Generation 2 or 3', m => m.gen === 2 || m.gen === 3);
  M('Name a move introduced in Generations 4, 5 or 6', m => m.gen >= 4 && m.gen <= 6);
  M('Name a move introduced in Generations 2, 3 or 4', m => m.gen >= 2 && m.gen <= 4);
  M('Name a status or special move introduced in Generations 1, 2 or 3', m => m.gen <= 3 && m.category !== 'Physical');
  M('Name a physical move introduced in Generations 4 through 9', m => m.gen >= 4 && m.category === 'Physical');
  M('Name a physical move that isn\'t Normal-type', m => m.category === 'Physical' && m.type !== 'Normal');
  M('Name a special move that isn\'t Normal-type', m => m.category === 'Special' && m.type !== 'Normal');
  M('Name a contact move that isn\'t Normal-type', m => m.flags.contact && m.type !== 'Normal');
  M('Name a damaging move introduced in Generations 1–4 that isn\'t Normal-type', m => dmg(m) && m.gen <= 4 && m.type !== 'Normal');
  M('Name a move with 70 base power or less', m => dmg(m) && m.power > 0 && m.power <= 70);
  M('Name a move with exactly 10 PP', m => m.pp === 10);
  M('Name a move with exactly 5 or 20 PP', m => m.pp === 5 || m.pp === 20);
  M('Name a damaging move with 15 or more PP', m => dmg(m) && m.pp >= 15);
  M('Name a damaging move with 10 PP or less', m => dmg(m) && m.pp <= 10);
  M('Name a move that skips the accuracy check', m => m.accuracy === true);
  for (const ts of [['Fire', 'Electric', 'Psychic', 'Ground', 'Steel'], ['Grass', 'Dragon', 'Ice', 'Rock', 'Dark', 'Bug'], ['Water', 'Grass', 'Electric', 'Psychic'], ['Fire', 'Fighting', 'Dark', 'Psychic'],
    ['Ghost', 'Dark', 'Poison', 'Bug', 'Ice', 'Water'], ['Electric', 'Flying', 'Grass', 'Water', 'Ice']]) M('Name ' + types(ts) + ' move', m => ts.includes(m.type));
  return out;
});

// ---------- Abilities ----------
fam('abilities-10', () => {
  const by = new Map(D.abilities.map(a => [a.name, a]));
  const lines = new Map(); for (const s of D.species) for (const a of s.abilities) lines.set(a, (lines.get(a) || new Set()).add(D.familyRoot(s.name)));
  const A = (text, ids) => ({ cat: 'abilities', text, hint: 'Hidden Abilities count.', ids, score: pop });
  const held = pred => [...new Set(D.species.filter(pred).flatMap(s => s.abilities))].filter(n => by.has(n)).map(n => E.id('a:' + by.get(n).aid));
  const own = pred => D.abilities.filter(pred).map(a => E.id('a:' + a.aid));
  return [
    A('Name an Ability that a single-type Pokémon can have', held(s => s.types.length === 1)),
    A('Name an Ability that a dual-type Pokémon can have', held(s => s.types.length === 2)),
    A('Name an Ability that a fully evolved Pokémon can have', held(s => !s.evolves)),
    A('Name an Ability that a Pokémon from Unova, Kalos, Alola, Galar or Paldea can have', held(s => s.gen >= 5)),
    A('Name an Ability introduced in Generations 3 through 7', own(a => a.gen < 8)),
  ];
});

// ---------- items ----------
fam('items-10', () => {
  const has = (it, ...cs) => cs.some(c => it.o.cats.has(c)), sd = it => it.o.sd || {};
  const K = {
    ball: it => /Ball$/.test(it.name) && (has(it, 'standard-balls', 'special-balls', 'apricorn-balls') || sd(it).isPokeball),
    berry: it => /Berry$/.test(it.name), mega: it => sd(it).megaStone || has(it, 'mega-stones'), z: it => sd(it).zMove || has(it, 'z-crystals'),
    key: it => has(it, 'plot-advancement', 'gameplay', 'event-items') && !it.o.sd, med: it => has(it, 'healing', 'status-cures', 'revival', 'pp-recovery', 'medicine') && !/Berry$/.test(it.name),
    vit: it => has(it, 'vitamins', 'nature-mints'), evo: it => has(it, 'evolution') || sd(it).evolutionItem, loot: it => has(it, 'loot', 'collectibles'), fossil: it => has(it, 'dex-completion') || /Fossil/.test(it.name),
  };
  K.held = it => it.o.sd && !K.berry(it) && !K.mega(it) && !K.z(it) && !sd(it).isPokeball && !sd(it).onMemory && !sd(it).onPlate && !sd(it).isGem;
  const I = (what, ks) => ({ cat: 'items', text: 'Name ' + what, hint: 'Any game.', ids: W.items.filter(it => ks.split(' ').some(k => K[k](it))).map(x => x.i), score: pop, max: 2000 });
  return [
    I('a Berry, a type of ball or a Mega Stone', 'berry ball mega'), I('a Berry or a key item', 'berry key'), I('a key item or a medicine', 'key med'), I('a key item or a Mega Stone', 'key mega'),
    I('a Mega Stone, a type of ball, a medicine or an evolution item', 'mega ball med evo'), I('a held item or a medicine', 'held med'), I('a held item or a type of ball', 'held ball'), I('a held item or a Z-Crystal', 'held z'),
    I('a Berry, a medicine, a vitamin or an evolution item', 'berry med vit evo'), I('a key item or an evolution item', 'key evo'), I('a key item, or a treasure you can sell', 'key loot'),
    I('a Berry, a Mega Stone or a Z-Crystal', 'berry mega z'), I('a held item, a medicine or a type of ball', 'held med ball'), I('a Berry, a fossil, a treasure or an evolution item', 'berry fossil loot evo'), I('a held item or a key item', 'held key'),
  ];
});

// ---------- places and characters ----------
fam('places-10', () => {
  const P = (text, ids) => ({ cat: 'world', text, hint: 'No numbered routes.', ids, score: pop, max: 2000 });
  const inR = rs => W.places.filter(p => [...p.regions].some(r => rs.includes(r.replace(/^./, c => c.toUpperCase())))).map(p => p.i);
  const town = p => /(City|Town|Village)$/.test(p.name);
  return [['Kanto', 'Johto', 'Sinnoh'], ['Kanto', 'Hoenn', 'Kalos'], ['Kanto', 'Unova', 'Alola'], ['Kanto', 'Galar', 'Paldea'], ['Johto', 'Hoenn', 'Unova'], ['Johto', 'Kalos', 'Galar'], ['Johto', 'Sinnoh', 'Paldea'],
    ['Hoenn', 'Sinnoh', 'Alola'], ['Hoenn', 'Kalos', 'Galar'], ['Sinnoh', 'Unova', 'Paldea'], ['Kanto', 'Sinnoh', 'Galar'], ['Kalos', 'Alola', 'Paldea'], ['Unova', 'Alola', 'Galar']]
    .map(rs => P('Name a place in ' + list(rs, 'or') + ' (no numbered routes)', inR(rs)))
    .concat(P('Name a place that isn\'t a city, town or village (no numbered routes)', W.places.filter(p => !town(p)).map(p => p.i)));
});
fam('people-10', () => {
  const P = (text, pred, more) => ({ cat: 'world', text, hint: 'Games or anime.', ids: W.people.filter(p => pred(p.roles)).map(p => p.i).concat(more || []), score: pop, max: 2000 });
  // no prompt asks for "an anime character": the anime role in world.js marks who is best known from it, not everyone in it
  const towns = W.places.filter(p => /(City|Town|Village)$/.test(p.name)).map(p => p.i);
  return [
    P('Name a Gym Leader, an Elite Four member, a villain, a rival, a friend or a player character', r => /[GEVR]/.test(r)),
    P('Name a character who isn\'t a villain', r => !/V/.test(r)),
    P('Name a character who isn\'t a Gym Leader, an Elite Four member, a Champion or a villain', r => !/[GECV]/.test(r)),
    P('Name a Gym Leader, an Elite Four member, a Champion, or a city, town or village', r => /[GEC]/.test(r), towns),
    P('Name a villain, a Gym Leader, or a city, town or village', r => /[VG]/.test(r), towns),
  ];
});
