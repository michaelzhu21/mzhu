// Fourth batch: matchup extremes, stat shapes, move power and accuracy, pairs of moves,
// typing across an evolution line, and type groups within a span of generations.
const D = require('./data');
const E = require('./entities');
const F = require('./fame');
const { families, mult, FL } = require('./families');

const TYPES = D.TYPES;
const pop = i => E.list[i].pop;
const sp = s => E.id('p:' + s.sid);
const mvI = mid => E.id('m:' + mid);
const FLi = new Map(FL.map(x => [x.i, x]));
const fam = (name, fn) => families.push({ name, fn });
const listOr = (arr, word = 'or') => arr.length === 1 ? arr[0] : arr.length === 2 ? arr[0] + ' ' + word + ' ' + arr[1] : arr.slice(0, -1).join(', ') + ', ' + word + ' ' + arr[arr.length - 1];
const typeList = ts => ts.length === 1 ? ts[0] + '-type' : ts.slice(0, -1).map(t => t + '-').join(', ').replace(/, ([^,]*)$/, ', $1') + ' or ' + ts[ts.length - 1] + '-type';
const an = s => (/^[AEIOU]/.test(s) ? 'an ' : 'a ') + s;
const LEARN_HINT = 'Any game, any method: level-up, TM, HM, tutor, egg move or event. Evolutions count if a pre-evolution can learn it.';
const REGION = { 1: 'Kanto', 2: 'Johto', 3: 'Hoenn', 4: 'Sinnoh', 5: 'Unova', 6: 'Kalos', 7: 'Alola', 8: 'Galar', 9: 'Paldea' };

// ---------- matchup extremes ----------
fam('matchup-extremes', () => {
  const by = (a, x) => mult(a, x.types);
  const P = (text, hint, pred, bonus) => ({ cat: 'matchups', text, hint, ids: FL.filter(pred).map(x => x.i), score: bonus ? i => pop(i) + bonus(FLi.get(i)) : pop });
  const out = [
    P('Name a Pokémon with a 4× weakness', 'Both of its types are weak to the same attacking type, like Charizard to Rock or Gyarados to Electric. Typing only.',
      x => TYPES.some(a => by(a, x) >= 4)),
    P('Name a Pokémon that takes quarter damage from some attacking type', 'Both of its types resist the same type, like Scizor against Grass or Empoleon against Steel. Typing only.',
      x => TYPES.some(a => by(a, x) > 0 && by(a, x) <= 0.25)),
    P('Name a Pokémon that is immune to an attacking type', 'By typing alone: Ghosts ignore Normal and Fighting, Ground ignores Electric, Flying ignores Ground, and so on. Abilities don\'t count.',
      x => TYPES.some(a => by(a, x) === 0)),
    P('Name a Pokémon with no type immunities', 'Every attacking type can hit it by typing alone: no Ghost, Normal, Ground, Flying, Dark, Steel or Fairy typing.',
      x => TYPES.every(a => by(a, x) > 0)),
  ];
  for (const set of [['Ice', 'Rock'], ['Ground', 'Fire', 'Electric'], ['Fighting', 'Ice', 'Fire'], ['Water', 'Grass', 'Rock']]) {
    out.push(P('Name a Pokémon that is 4× weak to ' + listOr(set) + ' attacks', 'Typing only. One 4× weakness to any of those types is enough.', x => set.some(a => by(a, x) >= 4)));
  }
  return out;
});

// ---------- stat shapes ----------
const STAT = { hp: 'HP', atk: 'Attack', def: 'Defense', spa: 'Special Attack', spd: 'Special Defense', spe: 'Speed' };
const SK = Object.keys(STAT);
fam('stat-shape', () => {
  const S = (text, hint, pred) => ({ cat: 'stats', text, hint, ids: FL.filter(x => x.stats && pred(x.stats)).map(x => x.i), score: pop });
  const out = [];
  for (const k of ['hp', 'def', 'spa', 'spd', 'atk']) out.push(S('Name a Pokémon whose lowest base stat is its ' + STAT[k], 'Ties count: it just can\'t have any stat lower than its ' + STAT[k] + '.', s => SK.every(o => s[k] <= s[o])));
  out.push(S('Name a Pokémon whose highest base stat is HP or Special Defense', 'Ties count, like Blissey (HP) or Shuckle (Defense and Special Defense, both 230).', s => ['hp', 'spd'].some(k => SK.every(o => s[k] >= s[o]))));
  out.push(S('Name a Pokémon whose highest base stat is Defense or Special Defense', 'Ties count. Think walls: Steelix, Shuckle, Regice.', s => ['def', 'spd'].some(k => SK.every(o => s[k] >= s[o]))));
  out.push(S('Name a Pokémon with a higher base Special Attack than Attack', 'Special attackers, like Alakazam, Gengar or Gardevoir. Ties don\'t count.', s => s.spa > s.atk));
  out.push(S('Name a Pokémon with a higher base Attack than Special Attack', 'Physical attackers, like Machamp, Garchomp or Lucario\'s Mega. Ties don\'t count.', s => s.atk > s.spa));
  out.push(S('Name a Pokémon with a higher base Defense than Special Defense', 'Physically bulky, like Onix, Cloyster or Aggron. Ties don\'t count.', s => s.def > s.spd));
  out.push(S('Name a Pokémon with a higher base Special Defense than Defense', 'Specially bulky, like Blissey, Tentacruel or Mantine. Ties don\'t count.', s => s.spd > s.def));
  out.push(S('Name a Pokémon whose base Speed beats both its Attack and Special Attack', 'Strictly faster than it hits, like Jolteon, Crobat or Ninjask.', s => s.spe > s.atk && s.spe > s.spa));
  out.push(S('Name a Pokémon with a base stat of 130 or higher', 'Any one of its six stats. Megas and other forms count under their own names.', s => SK.some(k => s[k] >= 130)));
  out.push(S('Name a Pokémon with two or more base stats of 100 or higher', 'Like Dragonite (134 Attack, 100 Special Attack, 100 Special Defense).', s => SK.filter(k => s[k] >= 100).length >= 2));
  out.push(S('Name a Pokémon with no base stat above 80', 'Its best stat is 80 or lower.', s => SK.every(k => s[k] <= 80)));
  out.push(S('Name a Pokémon with every base stat at 60 or higher', 'No stat below 60.', s => SK.every(k => s[k] >= 60)));
  out.push(S('Name a Pokémon with a base stat of 40 or lower', 'At least one of its six stats is 40 or lower.', s => SK.some(k => s[k] <= 40)));
  return out;
});

// ---------- move power and accuracy ----------
fam('move-power', () => {
  const dmg = D.moves.filter(m => m.category !== 'Status');
  const M = (text, hint, list, bonus) => ({ cat: 'moves', text, hint, ids: list.map(m => mvI(m.mid)), score: bonus ? i => pop(i) + bonus(E.list[i].ref) : pop });
  const FIX = ' Fixed base power only: moves whose power varies (Low Kick, Gyro Ball, Return…) don\'t count.';
  return [
    M('Name a move with at least 80 base power', 'Like Thunderbolt (90), Earthquake (100) or Hyper Beam (150).' + FIX, dmg.filter(m => m.power >= 80)),
    M('Name a move with 60 to 85 base power', 'Like Bite (60), Slash (70), Crunch (80) or Waterfall (80).' + FIX, dmg.filter(m => m.power >= 60 && m.power <= 85)),
    M('Name a damaging move with 65 base power or less', 'Like Tackle, Ember, Quick Attack or Bite.' + FIX, dmg.filter(m => m.power > 1 && m.power <= 65)),
    M('Name a damaging move with 70 to 100 base power', 'Like Headbutt (70), Crunch (80), Thunderbolt (90) or Earthquake (100).' + FIX, dmg.filter(m => m.power >= 70 && m.power <= 100)),
    M('Name a move that can miss (less than 100% accuracy)', 'Like Thunder, Fire Blast, Hydro Pump, Hypnosis or Stone Edge. Moves that never miss don\'t count.', D.moves.filter(m => m.accuracy !== true && m.accuracy < 100),
      m => m.power >= 100 ? 3 : 0),
    M('Name a status move that can miss', 'Non-damaging moves with an accuracy check: Hypnosis, Thunder Wave, Will-O-Wisp, Toxic…', D.moves.filter(m => m.category === 'Status' && m.accuracy !== true)),
    M('Name a move with 100 base power or more, or one that never misses', 'Big hitters like Earthquake or Hydro Pump, or sure-hit moves like Swift, Aerial Ace or Aura Sphere.' + FIX, D.moves.filter(m => m.power >= 100 || (m.accuracy === true && m.category !== 'Status'))),
  ];
});

// ---------- Pokémon that learn both of two moves ----------
const PAIRS = [
  ['thunderbolt', 'icebeam'], ['flamethrower', 'thunderbolt'], ['earthquake', 'rockslide'], ['shadowball', 'psychic'], ['swordsdance', 'earthquake'],
  ['focusblast', 'shadowball'], ['uturn', 'knockoff'], ['stealthrock', 'earthquake'], ['dragonclaw', 'earthquake'], ['fireblast', 'solarbeam'],
  ['irontail', 'thunderbolt'], ['dig', 'rockslide'], ['bodyslam', 'doubleedge'], ['icepunch', 'thunderpunch'], ['crunch', 'icefang'],
  ['calmmind', 'psychic'], ['willowisp', 'shadowball'], ['waterpulse', 'icebeam'], ['aerialace', 'swordsdance'], ['brickbreak', 'rockslide'],
  ['thunderwave', 'thunderbolt'], ['energyball', 'sludgebomb'], ['hydropump', 'blizzard'], ['darkpulse', 'sludgebomb'], ['flashcannon', 'thunderbolt'],
  ['dazzlinggleam', 'psychic'], ['playrough', 'ironhead'], ['outrage', 'earthquake'], ['closecombat', 'uturn'], ['bulkup', 'drainpunch'],
  ['nastyplot', 'darkpulse'], ['poisonjab', 'xscissor'], ['surf', 'strength'], ['flamethrower', 'solarbeam'], ['icebeam', 'surf'],
  ['earthquake', 'icebeam'], ['stoneedge', 'earthquake'], ['shadowclaw', 'xscissor'], ['psychic', 'thunderbolt'], ['firepunch', 'icepunch'],
  ['hyperbeam', 'thunderbolt'], ['dragonpulse', 'flamethrower'], ['aquatail', 'irontail'], ['gigadrain', 'sludgebomb'], ['heatwave', 'airslash'],
];
fam('learns-both', () => PAIRS.map(([a, b]) => {
  const A = D.moveById[a], B = D.moveById[b];
  if (!A || !B) { console.warn('learns-both: missing', a, b); return null; }
  const iconic = new Set([...(F.ICONIC_USERS[a] || []), ...(F.ICONIC_USERS[b] || [])]);
  return { cat: 'learnsets', text: 'Name a Pokémon that can learn both ' + A.name + ' and ' + B.name, hint: 'It needs both moves. ' + LEARN_HINT,
    ids: D.species.filter(s => s.learn.has(a) && s.learn.has(b)).map(sp),
    score: i => { const s = E.list[i].ref; let x = 0; if (iconic.has(s.name)) x += 10; if (s.types.includes(A.type)) x += 3; if (s.types.includes(B.type)) x += 3; return pop(i) + x; } };
}).filter(Boolean));

// ---------- typing across an evolution line ----------
fam('evo-typing', () => {
  const lines = new Map();
  for (const s of D.species) { const r = D.familyRoot(s.name); if (!lines.has(r)) lines.set(r, []); lines.get(r).push(s); }
  const key = s => s.types.slice().sort().join('/');
  const mixed = [], same = [], gains = [];
  for (const members of lines.values()) {
    if (members.length < 2) continue;
    const keys = new Set(members.map(key));
    (keys.size > 1 ? mixed : same).push(...members);
  }
  for (const s of D.species) {
    const pv = s.prevo && D.speciesByName[s.prevo];
    if (pv && s.types.length > pv.types.length) gains.push(s, pv);
  }
  return [
    { cat: 'pokedex', text: 'Name a Pokémon whose evolution line changes typing along the way', hint: 'Any member of the line counts, like Charmander (Charizard adds Flying), Magikarp (Gyarados is Water/Flying) or Eevee.',
      ids: mixed.map(sp), score: pop },
    { cat: 'pokedex', text: 'Name a Pokémon whose whole evolution line shares one typing', hint: 'It must evolve or evolve from something, and every member has the exact same typing, like Squirtle, Wartortle and Blastoise.',
      ids: same.map(sp), score: pop },
    { cat: 'pokedex', text: 'Name a Pokémon that gains a second type when it evolves, or the one it evolves from', hint: 'Like Charizard (Fire to Fire/Flying) and Charmeleon, or Gyarados and Magikarp. Either side of the evolution counts.',
      ids: gains.map(sp), score: pop },
  ];
});

// ---------- type groups within a span of generations ----------
const SPANS = [[1, 2], [1, 3], [2, 4], [3, 5], [4, 6], [5, 7], [6, 9], [7, 9], [1, 4], [5, 9]];
const GROUPS = [['Water', 'Grass', 'Fire'], ['Normal', 'Flying', 'Psychic'], ['Water', 'Bug', 'Poison'], ['Grass', 'Fighting', 'Dark', 'Steel'],
  ['Rock', 'Ground', 'Steel', 'Ice'], ['Fire', 'Electric', 'Ghost', 'Dragon', 'Fairy'], ['Normal', 'Water', 'Bug'], ['Psychic', 'Fairy', 'Ghost', 'Dark'],
  ['Bug', 'Grass', 'Poison', 'Ground'], ['Flying', 'Dragon', 'Electric', 'Ice', 'Fire'], ['Water', 'Rock', 'Ground']];
fam('type-gen', () => {
  const out = [];
  for (const [lo, hi] of SPANS) {
    const span = hi - lo === 1 ? 'Generation ' + lo + ' or ' + hi + ' (' + REGION[lo] + ' or ' + REGION[hi] + ')' : 'Generations ' + lo + '–' + hi + ' (' + REGION[lo] + ' to ' + REGION[hi] + ')';
    let made = 0;
    for (const g of GROUPS) {
      const set = new Set(g);
      const ids = D.species.filter(s => s.gen >= lo && s.gen <= hi && s.types.some(t => set.has(t))).map(sp);
      if (ids.length < 205 || ids.length > 330) continue;
      out.push({ cat: 'types', text: 'Name ' + an(typeList(g)) + ' Pokémon introduced in ' + span, hint: 'Any of those types, pure or part of a dual typing, as long as the species debuted in those games. Regional forms count under their base Pokémon.',
        ids, score: i => pop(i) + (set.has(E.list[i].ref.types[0]) ? 2 : 0) });
      if (++made >= 3) break;
    }
  }
  return out;
});

// ---------- move type groups ----------
const MOVE_GROUPS = [['Fire', 'Water', 'Grass', 'Electric', 'Ice'], ['Psychic', 'Ghost', 'Dark', 'Fairy', 'Poison'], ['Psychic', 'Grass', 'Fighting', 'Dark'],
  ['Psychic', 'Fighting', 'Ice', 'Dragon', 'Fairy'], ['Grass', 'Fighting', 'Dark', 'Water'], ['Fighting', 'Psychic', 'Bug', 'Rock', 'Ghost']];
fam('move-type-groups', () => MOVE_GROUPS.map(g => {
  const set = new Set(g);
  return { cat: 'moves', text: 'Name ' + an(typeList(g)) + ' move', hint: 'Any move of one of those types: damaging or status, any generation. No Z-Moves or Max Moves.',
    ids: D.moves.filter(m => set.has(m.type)).map(m => mvI(m.mid)), score: pop };
}));

// ---------- item combinations ----------
fam('item-combos', () => {
  const W = require('./world');
  const has = (o, ...c) => c.some(x => o.cats.has(x));
  const isBerry = x => /Berry$/.test(x.name), isBall = x => /Ball$/.test(x.name) && (has(x.o, 'standard-balls', 'special-balls', 'apricorn-balls') || (x.o.sd && x.o.sd.isPokeball));
  const mega = x => (x.o.sd && x.o.sd.megaStone) || has(x.o, 'mega-stones');
  const evo = x => has(x.o, 'evolution') || (x.o.sd && x.o.sd.evolutionItem) || / Stone$/.test(x.name);
  const held = x => x.o.sd && !evo(x) && !isBerry(x) && !x.o.sd.isPokeball && !mega(x) && !x.o.sd.zMove && !x.o.sd.onMemory && !x.o.sd.onPlate && !x.o.sd.isGem;
  const key = x => has(x.o, 'plot-advancement', 'gameplay', 'event-items') && !x.o.sd;
  const med = x => has(x.o, 'healing', 'status-cures', 'revival', 'pp-recovery', 'vitamins', 'medicine', 'stat-boosts', 'picky-healing', 'effort-drop', 'nature-mints');
  const I = (text, hint, pred) => ({ cat: 'items', text, hint, ids: W.items.filter(pred).map(x => x.i), score: pop, max: 2000 });
  return [
    I('Name a held item or a Berry', 'Leftovers, Choice Band, Life Orb, Focus Sash, Sitrus Berry, Lum Berry… (Mega Stones, Z-Crystals, Plates and Gems don\'t count here).', x => held(x) || isBerry(x)),
    I('Name a key item, a Poké Ball or an evolution item', 'Bicycle, Old Rod, Silph Scope, Master Ball, Fire Stone, Metal Coat, Dragon Scale…', x => key(x) || isBall(x) || evo(x)),
    I('Name a held item or a Mega Stone', 'Leftovers, Choice Scarf, Eviolite, Charizardite X, Lucarionite… (no Berries).', x => held(x) || mega(x)),
    I('Name a medicine, an evolution item or a Poké Ball', 'Potion, Full Restore, Rare Candy, Protein, Thunder Stone, Up-Grade, Ultra Ball…', x => med(x) || evo(x) || isBall(x)),
  ];
});

// ---------- more people ----------
fam('people-roles', () => {
  const W = require('./world');
  const P = (text, hint, re) => ({ cat: 'world', text, hint, ids: W.people.filter(p => re(p.roles)).map(p => p.i), score: pop, max: 2000 });
  return [
    P('Name a Gym Leader, Elite Four member, Champion, professor or villain', 'From any game or its anime counterpart. Trial captains, kahunas, Frontier Brains and villain admins count too.', r => /[GECKBPV]/.test(r)),
    P('Name a character from the games (not an anime-only character)', 'Main series or spin-offs: Gym Leaders, rivals, professors, villains, player characters, side characters… anyone who appears in a game.', r => r !== 'A'),
  ];
});

// ---------- Pokémon that learn a damaging move of a type by level-up ----------
const LV_EX = { Grass: 'Vine Whip, Absorb, Razor Leaf', Fighting: 'Karate Chop, Double Kick, Low Kick', Flying: 'Gust, Peck, Wing Attack', Psychic: 'Confusion, Psybeam, Zen Headbutt',
  Bug: 'Bug Bite, Fury Cutter, X-Scissor', Rock: 'Rock Throw, Rock Tomb, Ancient Power', Dark: 'Bite, Crunch, Thief', Water: 'Water Gun, Bubble, Water Pulse', Ghost: 'Lick, Astonish, Shadow Ball' };
fam('levelup-type', () => Object.keys(LV_EX).map(t => {
  const ids = D.species.filter(s => [...s.learn].some(([mid, c]) => { const m = D.moveById[mid]; return m && m.type === t && m.category !== 'Status' && [...c].some(x => /^\dL/.test(x)); })).map(sp);
  return { cat: 'learnsets', text: 'Name a Pokémon that learns a damaging ' + t + '-type move by leveling up', hint: 'Any game\'s level-up list (Lv. 1 and evolution moves count). Think ' + LV_EX[t] + '. The Pokémon itself can be any type.',
    ids, score: i => pop(i) + (E.list[i].ref.types.includes(t) ? 8 : 0) };
}));

// ---------- last letter of the name ----------
fam('name-ends', () => {
  const last = n => n.normalize('NFD').replace(/[^A-Za-z]/g, '').slice(-1).toUpperCase();
  return ['EA', 'NRL', 'TSO', 'YMKHGD', 'ENR', 'AOS'].map(g => {
    const set = new Set(g);
    return { cat: 'names', text: 'Name a Pokémon whose name ends in ' + listOr([...g]), hint: 'The last letter of the species name, like Pikachu ending in U.', ids: D.species.filter(s => set.has(last(s.name))).map(sp), score: pop };
  });
});

// ---------- evolution stage within a span of generations ----------
fam('gen-evo', () => {
  const span = (lo, hi) => 'Generations ' + lo + '–' + hi + ' (' + REGION[lo] + ' to ' + REGION[hi] + ')';
  const P = (text, hint, lo, hi, pred) => ({ cat: 'pokedex', text, hint, ids: D.species.filter(s => s.gen >= lo && s.gen <= hi && pred(s)).map(sp), score: pop });
  const out = [];
  const FULL = { '1-4': 'Charizard, Lapras or Garchomp', '3-5': 'Blaziken, Absol or Zoroark', '5-9': 'Greninja, Mimikyu or Tinkaton', '6-9': 'Greninja, Toucannon or Kingambit' };
  const CAN = { '1-4': 'Charmander, Pikachu or Eevee', '5-9': 'Froakie, Rowlet or Sprigatito' };
  const FROM = { '1-4': 'Ivysaur, Gyarados or Lucario', '5-9': 'Greninja, Sylveon or Kingambit' };
  for (const [lo, hi] of [[1, 4], [3, 5], [5, 9], [6, 9]]) out.push(P('Name a fully evolved Pokémon introduced in ' + span(lo, hi), 'It can\'t evolve any further, like ' + FULL[lo + '-' + hi] + '. Pokémon that never evolve count too.', lo, hi, s => !s.evolves));
  for (const [lo, hi] of [[1, 4], [5, 9]]) {
    out.push(P('Name a Pokémon that can still evolve, introduced in ' + span(lo, hi), 'It has an evolution it hasn\'t reached yet, like ' + CAN[lo + '-' + hi] + '. Evolutions added in later games count.', lo, hi, s => s.evolves));
    out.push(P('Name a Pokémon introduced in ' + span(lo, hi) + ' that evolves from something', 'It has a pre-evolution, like ' + FROM[lo + '-' + hi] + '. The pre-evolution can be from another generation.', lo, hi, s => !!s.prevo));
  }
  return out;
});

// ---------- letter pairs in names ----------
fam('name-pairs', () => {
  const plain = n => n.normalize('NFD').toLowerCase().replace(/[^a-z]/g, '');
  const groups = [['ar', 'on'], ['ra', 'le'], ['an', 'in'], ['ro', 'or', 'er'], ['el', 'li', 're'], ['la', 'ri', 'ch'], ['ma', 'ta', 'ol'], ['il', 'al', 'to', 'lo'],
    ['ur', 'oo', 'at', 'it'], ['un', 'do', 'is', 'ne'], ['go', 'en', 'ha', 'de'], ['ir', 'st', 'na', 'll', 'sh']];
  return groups.map(g => ({ cat: 'names', text: 'Name a Pokémon with ' + listOr(g.map(x => '"' + x.toUpperCase() + '"')) + ' in its name', hint: 'Those two letters side by side, anywhere in the species name, like ' + g[0].toUpperCase() + ' in ' +
    (D.species.filter(s => plain(s.name).includes(g[0])).sort((a, b) => pop(sp(b)) - pop(sp(a)))[0] || { name: '…' }).name + '.',
    ids: D.species.filter(s => g.some(x => plain(s.name).includes(x))).map(sp), score: pop }));
});

module.exports = {};
