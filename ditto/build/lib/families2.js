// More prompt generators (second batch).
const D = require('./data');
const E = require('./entities');
const F = require('./fame');
const { families, mult, FL } = require('./families');

const TYPES = D.TYPES;
const pop = i => E.list[i].pop;
const sp = s => E.id('p:' + s.sid);
const mvI = mid => E.id('m:' + mid);
const FLi = new Map(FL.map(x => [x.i, x]));
const listOr = (arr, word = 'or') => arr.length === 1 ? arr[0] : arr.length === 2 ? arr[0] + ' ' + word + ' ' + arr[1] : arr.slice(0, -1).join(', ') + ', ' + word + ' ' + arr[arr.length - 1];
const aOr = arr => (/^[AEIOU]/.test(arr[0]) ? 'an ' : 'a ') + listOr(arr);
const STAT = { hp: 'HP', atk: 'Attack', def: 'Defense', spa: 'Special Attack', spd: 'Special Defense', spe: 'Speed' };
const LEARN_HINT = 'Any game, any method: level-up, TM, HM, tutor, egg move or event. Evolutions count if a pre-evolution can learn it.';
const fam = (name, fn) => families.push({ name, fn });

// ---------- every widely-learned move ----------
fam('learns-all', () => {
  const out = [];
  for (const m of D.moves) {
    if (m.learners < 200 || m.learners > 760) continue;
    const iconic = new Set(F.ICONIC_USERS[m.mid] || []);
    out.push({ cat: 'learnsets', text: 'Name a Pokémon that can learn ' + m.name, hint: LEARN_HINT,
      ids: D.species.filter(s => s.learn.has(m.mid)).map(sp),
      score: i => { const s = E.list[i].ref; let b = 0; if (iconic.has(s.name)) b += 14; if (m.category !== 'Status' && s.types.includes(m.type)) b += 6; return pop(i) + b; } });
  }
  for (const n of ['tackle', 'leer', 'growl', 'scratch', 'bite', 'quickattack', 'protect', 'harden']) {
    const m = D.moveById[n];
    const ids = D.species.filter(s => [...(s.learn.get(n) || [])].some(c => /^\dL/.test(c))).map(sp);
    out.push({ cat: 'learnsets', text: 'Name a Pokémon that learns ' + m.name + ' by leveling up', hint: 'In any game\'s level-up learnset (including Lv. 1 and evolution moves). Pre-evolution level-up moves count too.', ids, score: pop });
  }
  return out;
});

// ---------- moves a generation's Pokémon learn by level-up ----------
const REGION = { 1: 'Kanto', 2: 'Johto', 3: 'Hoenn', 4: 'Sinnoh', 5: 'Unova', 6: 'Kalos', 7: 'Alola', 8: 'Galar', 9: 'Paldea' };
fam('gen-levelup', () => [1, 2, 3, 4, 5, 6, 7, 8, 9].map(g => {
  const freq = new Map();
  for (const s of D.species) {
    if (s.gen !== g) continue;
    for (const [mid, c] of s.learn) if (D.moveById[mid] && [...c].some(x => /^\dL/.test(x))) freq.set(mid, (freq.get(mid) || 0) + 1);
  }
  const f = new Map([...freq].map(([mid, n]) => [mvI(mid), n]));
  return { cat: 'learnsets', text: 'Name a move that a Gen ' + g + ' (' + REGION[g] + ') Pokémon learns by leveling up',
    hint: 'Any Pokémon that debuted in ' + REGION[g] + ', any game\'s level-up list. The move itself can be from any generation.',
    ids: [...f.keys()], tags: ['g' + g],
    score: i => pop(i) + Math.min(8, Math.log2(f.get(i) + 1) * 1.5) + (E.list[i].ref.gen === g ? 3 : 0) };
}));

// ---------- moves a type learns by level-up ----------
fam('type-levelup', () => TYPES.map(t => {
  const set = new Map();
  for (const s of D.species) {
    if (!s.types.includes(t)) continue;
    for (const [mid, c] of s.learn) if ([...c].some(x => /^\dL/.test(x))) set.set(mid, (set.get(mid) || 0) + 1);
  }
  const ids = [...set.keys()].filter(mid => D.moveById[mid]).map(mvI);
  const freq = new Map([...set].filter(([mid]) => D.moveById[mid]).map(([mid, n]) => [mvI(mid), n]));
  return { cat: 'learnsets', text: 'Name a move that at least one ' + t + '-type Pokémon learns by leveling up', hint: 'Any ' + t + '-type species (pure or dual), any game\'s level-up list. The move itself can be any type.',
    ids, score: i => pop(i) + Math.min(8, Math.log2(freq.get(i) + 1) * 1.5) + (E.list[i].ref.type === t ? 10 : 0) };
}));

// ---------- every typing as a target ----------
fam('typing-targets', () => {
  const out = [];
  const reps = new Map();
  for (const s of D.species) {
    const key = s.types.slice().sort().join('/');
    const cur = reps.get(key);
    if (!cur || E.list[sp(s)].pop > E.list[sp(cur)].pop) reps.set(key, s);
  }
  for (const s of reps.values()) {
    const good = TYPES.filter(a => mult(a, s.types) > 1);
    if (good.length) out.push({ cat: 'matchups', text: 'Name a Pokémon with a type that\'s super effective against ' + s.name, hint: s.name + ' is ' + s.types.join('/') + '. Your Pokémon needs ' + aOr(good) + ' typing.',
      ids: FL.filter(x => x.types.some(a => good.includes(a))).map(x => x.i), score: pop });
    out.push({ cat: 'matchups', text: s.types.length > 1 ? 'Name a Pokémon that ' + s.name + '\'s ' + s.types.join('/') + ' typing hits super effectively' : 'Name a Pokémon weak to ' + s.types[0] + ' attacks (' + s.name + '\'s type)', hint: 'Your Pokémon must be weak to ' + (s.types.length > 1 ? 'at least one of those types' : 'that type') + ' (typing only, abilities ignored).',
      ids: FL.filter(x => s.types.some(a => mult(a, x.types) > 1)).map(x => x.i), score: pop });
    const res = FL.filter(x => s.types.every(a => mult(a, x.types) < 1));
    out.push({ cat: 'matchups', text: s.types.length > 1 ? 'Name a Pokémon that resists (or is immune to) both of ' + s.name + '\'s types' : 'Name a Pokémon that resists or is immune to ' + s.types[0] + ' attacks (' + s.name + '\'s type)', hint: s.name + ' is ' + s.types.join('/') + '. Typing only.',
      ids: res.map(x => x.i), score: pop });
  }
  return out;
});

fam('weakness-count', () => {
  const out = [];
  const wk = x => TYPES.filter(a => mult(a, x.types) > 1).length;
  const rs = x => TYPES.filter(a => { const m = mult(a, x.types); return m < 1; }).length;
  for (const [lo, hi, txt] of [[1, 2, 'one or two'], [2, 2, 'exactly two'], [3, 3, 'exactly three'], [4, 4, 'exactly four'], [5, 99, 'five or more']]) {
    out.push({ cat: 'matchups', text: 'Name a Pokémon with ' + txt + ' type weaknesses', hint: 'Count the attacking types that hit it super effectively, by typing alone.', ids: FL.filter(x => wk(x) >= lo && wk(x) <= hi).map(x => x.i), score: pop });
  }
  for (const [lo, txt] of [[5, 'five or more'], [7, 'seven or more'], [9, 'nine or more']]) {
    out.push({ cat: 'matchups', text: 'Name a Pokémon that resists ' + txt + ' attacking types', hint: 'Count resistances and immunities, by typing alone.', ids: FL.filter(x => rs(x) >= lo).map(x => x.i), score: pop });
  }
  for (let a = 0; a < TYPES.length; a++) for (let b = a + 1; b < TYPES.length; b++) {
    const A = TYPES[a], B = TYPES[b];
    out.push({ cat: 'matchups', text: 'Name a Pokémon weak to ' + A + ' or ' + B + ' attacks', hint: 'Typing only: at least one of those types must hit it super effectively.', ids: FL.filter(x => mult(A, x.types) > 1 || mult(B, x.types) > 1).map(x => x.i), score: pop });
  }
  return out;
});

// ---------- move pools of trainer teams and themed groups ----------
const TEAMS = [
  ['one of the final-stage Fire-type starters (Charizard, Typhlosion, Blaziken, Infernape, Emboar, Delphox, Incineroar, Cinderace, Skeledirge)', ['Charizard', 'Typhlosion', 'Blaziken', 'Infernape', 'Emboar', 'Delphox', 'Incineroar', 'Cinderace', 'Skeledirge']],
  ['one of the final-stage Water-type starters (Blastoise, Feraligatr, Swampert, Empoleon, Samurott, Greninja, Primarina, Inteleon, Quaquaval)', ['Blastoise', 'Feraligatr', 'Swampert', 'Empoleon', 'Samurott', 'Greninja', 'Primarina', 'Inteleon', 'Quaquaval']],
  ['one of the final-stage Grass-type starters (Venusaur, Meganium, Sceptile, Torterra, Serperior, Chesnaught, Decidueye, Rillaboom, Meowscarada)', ['Venusaur', 'Meganium', 'Sceptile', 'Torterra', 'Serperior', 'Chesnaught', 'Decidueye', 'Rillaboom', 'Meowscarada']],
  ['one of the Kanto Gym Leaders\' aces (Onix, Starmie, Raichu, Vileplume, Weezing, Alakazam, Arcanine, Rhydon)', ['Onix', 'Starmie', 'Raichu', 'Vileplume', 'Weezing', 'Alakazam', 'Arcanine', 'Rhydon']],
  ['one of Ash\'s original-series Pokémon (Pikachu, Bulbasaur, Charizard, Squirtle, Butterfree, Pidgeot, Primeape, Kingler, Muk, Tauros, Lapras, Snorlax)', ['Raichu', 'Venusaur', 'Charizard', 'Blastoise', 'Butterfree', 'Pidgeot', 'Primeape', 'Kingler', 'Muk', 'Tauros', 'Lapras', 'Snorlax']],
  ['one of the Hoenn legendaries (Regis, Latias, Latios, Kyogre, Groudon, Rayquaza, Jirachi, Deoxys)', ['Regirock', 'Regice', 'Registeel', 'Latias', 'Latios', 'Kyogre', 'Groudon', 'Rayquaza', 'Jirachi', 'Deoxys']],
  ['one of the Sinnoh legendaries or Mythicals (Uxie to Arceus)', ['Uxie', 'Mesprit', 'Azelf', 'Dialga', 'Palkia', 'Heatran', 'Regigigas', 'Giratina', 'Cresselia', 'Phione', 'Manaphy', 'Darkrai', 'Shaymin', 'Arceus']],
  ['Articuno, Zapdos, Moltres or Mewtwo', ['Articuno', 'Zapdos', 'Moltres', 'Mewtwo']],
  ['one of the Johto legendaries (Raikou, Entei, Suicune, Lugia, Ho-Oh, Celebi)', ['Raikou', 'Entei', 'Suicune', 'Lugia', 'Ho-Oh', 'Celebi']],
  ['a legendary bird or a legendary beast', ['Articuno', 'Zapdos', 'Moltres', 'Raikou', 'Entei', 'Suicune']],
  ['an Electric "Pikachu clone" (Raichu, Plusle, Minun, Pachirisu, Emolga, Dedenne, Togedemaru, Morpeko, Pawmot)', ['Raichu', 'Plusle', 'Minun', 'Pachirisu', 'Emolga', 'Dedenne', 'Togedemaru', 'Morpeko', 'Pawmot']],
  ['one of Cynthia\'s Pokémon (Garchomp, Spiritomb, Lucario, Milotic, Roserade, Togekiss)', ['Garchomp', 'Spiritomb', 'Lucario', 'Milotic', 'Roserade', 'Togekiss']],
  ['one of Red\'s Pokémon (Pikachu, Espeon, Snorlax, Venusaur, Charizard, Blastoise)', ['Raichu', 'Espeon', 'Snorlax', 'Venusaur', 'Charizard', 'Blastoise']],
  ['one of Lance\'s Pokémon (Dragonite, Gyarados, Aerodactyl, Charizard)', ['Dragonite', 'Gyarados', 'Aerodactyl', 'Charizard']],
  ['one of Steven\'s Pokémon (Metagross, Skarmory, Aggron, Claydol, Cradily, Armaldo)', ['Metagross', 'Skarmory', 'Aggron', 'Claydol', 'Cradily', 'Armaldo']],
  ['one of Leon\'s Pokémon (Charizard, Aegislash, Dragapult, Haxorus, Rhyperior, Seismitoad)', ['Charizard', 'Aegislash', 'Dragapult', 'Haxorus', 'Rhyperior', 'Seismitoad']],
  ['one of Blue\'s Pokémon (Pidgeot, Alakazam, Rhydon, Arcanine, Exeggutor, Gyarados)', ['Pidgeot', 'Alakazam', 'Rhydon', 'Arcanine', 'Exeggutor', 'Gyarados']],
  ['a Dragon-type pseudo-legendary (Dragonite, Salamence, Garchomp, Hydreigon, Goodra, Kommo-o, Dragapult, Baxcalibur)', ['Dragonite', 'Salamence', 'Garchomp', 'Hydreigon', 'Goodra', 'Kommo-o', 'Dragapult', 'Baxcalibur']],
  ['a fan-favorite Ghost (Gengar, Mismagius, Dusknoir, Chandelure, Aegislash, Mimikyu, Dragapult, Gholdengo)', ['Gengar', 'Mismagius', 'Dusknoir', 'Chandelure', 'Aegislash', 'Mimikyu', 'Dragapult', 'Gholdengo']],
  ['one of the Kanto Elite Four\'s Pokémon (Cloyster, Lapras, Machamp, Onix, Gengar, Arbok, Dragonite)', ['Cloyster', 'Lapras', 'Machamp', 'Onix', 'Gengar', 'Arbok', 'Dragonite']],
  ['a fossil Pokémon (Omastar, Kabutops, Aerodactyl, Cradily, Armaldo, Rampardos, Bastiodon, Carracosta, Archeops, Tyrantrum, Aurorus)', ['Omastar', 'Kabutops', 'Aerodactyl', 'Cradily', 'Armaldo', 'Rampardos', 'Bastiodon', 'Carracosta', 'Archeops', 'Tyrantrum', 'Aurorus']],
  ['one of Diantha\'s Pokémon (Hawlucha, Tyrantrum, Aurorus, Gourgeist, Goodra, Gardevoir)', ['Hawlucha', 'Tyrantrum', 'Aurorus', 'Gourgeist', 'Goodra', 'Gardevoir']],
  ['one of Alder\'s Pokémon (Accelgor, Bouffalant, Druddigon, Vanilluxe, Escavalier, Volcarona)', ['Accelgor', 'Bouffalant', 'Druddigon', 'Vanilluxe', 'Escavalier', 'Volcarona']],
  ['one of Iris\'s Pokémon (Hydreigon, Druddigon, Aggron, Lapras, Archeops, Haxorus)', ['Hydreigon', 'Druddigon', 'Aggron', 'Lapras', 'Archeops', 'Haxorus']],
  ['one of Wallace\'s Pokémon (Wailord, Tentacruel, Ludicolo, Whiscash, Gyarados, Milotic)', ['Wailord', 'Tentacruel', 'Ludicolo', 'Whiscash', 'Gyarados', 'Milotic']],
  ['one of Geeta\'s Pokémon (Espathra, Gogoat, Veluza, Avalugg, Kingambit, Glimmora)', ['Espathra', 'Gogoat', 'Veluza', 'Avalugg', 'Kingambit', 'Glimmora']],
  ['one of Nemona\'s final-team Pokémon (Lycanroc, Goodra, Dudunsparce, Orthworm, Pawmot, plus her starter)', ['Lycanroc', 'Goodra', 'Dudunsparce', 'Orthworm', 'Pawmot', 'Meowscarada', 'Skeledirge', 'Quaquaval']],
  ['one of Giovanni\'s Pokémon (Rhyhorn, Dugtrio, Nidoqueen, Nidoking, Rhydon, Persian, Kangaskhan)', ['Rhydon', 'Dugtrio', 'Nidoqueen', 'Nidoking', 'Persian', 'Kangaskhan']],
  ['one of N\'s Pokémon (Zoroark, Klinklang, Carracosta, Vanilluxe, Archeops, Reshiram or Zekrom)', ['Zoroark', 'Klinklang', 'Carracosta', 'Vanilluxe', 'Archeops', 'Reshiram', 'Zekrom']],
  ['one of Lysandre\'s Pokémon (Mienshao, Honchkrow, Pyroar, Gyarados)', ['Mienshao', 'Honchkrow', 'Pyroar', 'Gyarados']],
  ['one of Misty\'s Pokémon (Starmie, Staryu, Psyduck, Goldeen, Horsea, Togepi, Gyarados, Corsola, Politoed)', ['Starmie', 'Psyduck', 'Seaking', 'Kingdra', 'Togekiss', 'Gyarados', 'Corsola', 'Politoed']],
  ['one of Brock\'s Pokémon (Onix, Geodude, Vulpix, Zubat, Forretress, Marshtomp, Croagunk, Sudowoodo, Happiny)', ['Steelix', 'Golem', 'Ninetales', 'Crobat', 'Forretress', 'Swampert', 'Toxicroak', 'Sudowoodo', 'Chansey']],
  ['one of Team Rocket\'s Pokémon (Ekans, Koffing, Meowth, Wobbuffet, Victreebel, Lickitung, Weezing, Arbok)', ['Arbok', 'Weezing', 'Persian', 'Wobbuffet', 'Victreebel', 'Lickitung']],
  ['one of Gary\'s Pokémon (Blastoise, Nidoking, Arcanine, Scizor, Umbreon, Electivire, Golem, Magmar)', ['Blastoise', 'Nidoking', 'Arcanine', 'Scizor', 'Umbreon', 'Electivire', 'Golem', 'Magmar']],
  ['a Fighting-type you\'d see in a dojo (Machamp, Hitmonlee, Hitmonchan, Hitmontop, Breloom, Lucario, Conkeldurr, Hawlucha, Urshifu)', ['Machamp', 'Hitmonlee', 'Hitmonchan', 'Hitmontop', 'Breloom', 'Lucario', 'Conkeldurr', 'Hawlucha', 'Urshifu']],
  ['a Box-art legendary from Gens 5–9 (Reshiram, Zekrom, Kyurem, Xerneas, Yveltal, Zygarde, Solgaleo, Lunala, Necrozma, Zacian, Zamazenta, Eternatus, Koraidon, Miraidon)', ['Reshiram', 'Zekrom', 'Kyurem', 'Xerneas', 'Yveltal', 'Zygarde', 'Solgaleo', 'Lunala', 'Necrozma', 'Zacian', 'Zamazenta', 'Eternatus', 'Koraidon', 'Miraidon']],
  ['one of the Ultra Beasts', ['Nihilego', 'Buzzwole', 'Pheromosa', 'Xurkitree', 'Celesteela', 'Kartana', 'Guzzlord', 'Naganadel', 'Stakataka', 'Blacephalon']],
  ['one of the Paradox Pokémon', ['Great Tusk', 'Scream Tail', 'Brute Bonnet', 'Flutter Mane', 'Slither Wing', 'Sandy Shocks', 'Roaring Moon', 'Iron Treads', 'Iron Bundle', 'Iron Hands', 'Iron Jugulis', 'Iron Moth', 'Iron Thorns', 'Iron Valiant', 'Walking Wake', 'Iron Leaves', 'Gouging Fire', 'Raging Bolt', 'Iron Boulder', 'Iron Crown']],
  ['a Mythical Pokémon other than Mew', ['Celebi', 'Jirachi', 'Deoxys', 'Manaphy', 'Darkrai', 'Shaymin', 'Arceus', 'Victini', 'Keldeo', 'Meloetta', 'Genesect', 'Diancie', 'Hoopa', 'Volcanion', 'Magearna', 'Marshadow', 'Zeraora', 'Melmetal', 'Zarude', 'Pecharunt']],
  ['one of the Galar Gym Leaders\' aces (Eldegoss, Drednaw, Centiskorch, Machamp, Gengar, Alcremie, Coalossal, Lapras, Obstagoon, Duraludon)', ['Eldegoss', 'Drednaw', 'Centiskorch', 'Machamp', 'Gengar', 'Alcremie', 'Coalossal', 'Lapras', 'Obstagoon', 'Duraludon']],
  ['one of the Paldea Gym Leaders\' aces (Teddiursa, Sudowoodo, Bellibolt, Crabominable, Staraptor, Toxtricity, Florges, Altaria)', ['Ursaring', 'Sudowoodo', 'Bellibolt', 'Crabominable', 'Staraptor', 'Toxtricity', 'Florges', 'Altaria']],
];
fam('team-movepool', () => {
  const out = [];
  for (const [label, names] of TEAMS) {
    const ss = names.map(n => D.speciesByName[n]);
    if (ss.some(s => !s)) { console.warn('team: missing', names.filter(n => !D.speciesByName[n])); continue; }
    const bonus = new Map();
    for (const s of ss) for (const [mid, codes] of s.learn) {
      const m = D.moveById[mid]; if (!m) continue;
      const arr = [...codes];
      let b = 0; if (s.types.includes(m.type) && m.category !== 'Status') b += 6; if (arr.some(c => /^\dL/.test(c))) b += 4; if (arr.every(c => /^\dS/.test(c))) b -= 6;
      const k = mvI(mid); bonus.set(k, Math.max(bonus.get(k) ?? -99, b));
    }
    out.push({ cat: 'learnsets', text: 'Name a move that ' + label + ' can learn', hint: 'Any of them counts. Any game, any method, including moves their pre-evolutions learn.',
      ids: [...bonus.keys()], score: i => pop(i) + bonus.get(i) });
  }
  return out;
});

// ---------- stat ranges & combos ----------
fam('stat-ranges', () => {
  const out = [];
  const P = (text, hint, pred, extra) => out.push({ cat: 'stats', text, hint, ids: FL.filter(pred).map(x => x.i), score: extra ? i => pop(i) + extra(FLi.get(i)) : pop });
  for (const k of Object.keys(STAT)) {
    for (const [lo, hi] of [[50, 69], [60, 79], [70, 89], [80, 99], [90, 109], [100, 129]]) {
      P('Name a Pokémon with a base ' + STAT[k] + ' between ' + lo + ' and ' + hi, 'Base stat, inclusive on both ends. Megas and other forms count under their own names.', x => x.stats[k] >= lo && x.stats[k] <= hi);
    }
  }
  const ks = Object.keys(STAT);
  for (let a = 0; a < ks.length; a++) for (let b = a + 1; b < ks.length; b++) {
    P('Name a Pokémon with a base ' + STAT[ks[a]] + ' or base ' + STAT[ks[b]] + ' of 100+', 'Either stat at 100 or higher is enough.', x => x.stats[ks[a]] >= 100 || x.stats[ks[b]] >= 100,
      x => Math.min(6, (Math.max(x.stats[ks[a]], x.stats[ks[b]]) - 100) / 12));
    P('Name a Pokémon with base ' + STAT[ks[a]] + ' and ' + STAT[ks[b]] + ' both 80 or higher', 'Both stats need to be at least 80.', x => x.stats[ks[a]] >= 80 && x.stats[ks[b]] >= 80);
  }
  for (const [lo, hi] of [[1.0, 1.9], [0.5, 0.9], [0.8, 1.4], [1.2, 2.5]]) P('Name a Pokémon between ' + lo + ' m and ' + hi + ' m tall', 'Pokédex height, inclusive. Forms with their own height count under their own names.', x => x.height >= lo && x.height <= hi);
  for (const [lo, hi] of [[20, 60], [10, 30], [30, 80], [50, 150], [5, 15]]) P('Name a Pokémon that weighs between ' + lo + ' kg and ' + hi + ' kg', 'Pokédex weight, inclusive. Forms with their own weight count under their own names.', x => x.weight >= lo && x.weight <= hi);
  P('Name a Pokémon taller than 1 m that weighs under 50 kg', 'Pokédex height over 1.0 m and weight under 50 kg — tall and light.', x => x.height > 1 && x.weight < 50);
  P('Name a Pokémon shorter than 1 m that weighs over 20 kg', 'Pokédex height under 1.0 m and weight over 20 kg — small but dense.', x => x.height < 1 && x.weight > 20);
  return out;
});

// ---------- move-name puzzles ----------
fam('move-names', () => {
  const out = [];
  const letters = m => m.name.toLowerCase().replace(/[^a-z]/g, '');
  const M = (text, hint, pred) => out.push({ cat: 'moves', text, hint, ids: D.moves.filter(pred).map(m => mvI(m.mid)), score: pop });
  for (const g of ['ABC', 'DEF', 'GHI', 'JKLM', 'NOPQ', 'R', 'S', 'T', 'UVWXYZ', 'FG', 'HI', 'PQR', 'ST', 'BC', 'DE', 'LMN', 'AEIOU']) {
    const set = new Set(g.toLowerCase());
    M('Name a move that starts with ' + listOr([...g]), 'First letter of the move\'s name. Z-Moves and Max Moves don\'t count.', m => set.has(letters(m)[0]));
  }
  for (const c of 'bcdfghklmnpuwy') M('Name a move with the letter ' + c.toUpperCase() + ' in its name', 'Anywhere in the move\'s name.', m => letters(m).includes(c));
  for (const L of [[4, 6], [7, 8], [9, 10], [11, 12], [13, 99]]) M('Name a move with ' + (L[1] === 99 ? L[0] + ' or more' : L[0] + ' to ' + L[1]) + ' letters in its name', 'Count letters only — ignore spaces and hyphens.', m => letters(m).length >= L[0] && letters(m).length <= L[1]);
  M('Name a move whose name ends in a vowel', 'A, E, I, O, U or Y as the last letter.', m => /[aeiouy]$/.test(letters(m)));
  M('Name a move whose name ends in S, T or N', 'Last letter of the move\'s name.', m => /[stn]$/.test(letters(m)));
  return out;
});

// ---------- extra Pokedex groupings ----------
fam('dex-extra', () => {
  const out = [];
  const P = (text, hint, pred, extra, tags) => out.push({ cat: 'pokedex', text, hint, tags: tags || [], ids: D.species.filter(pred).map(sp), score: extra ? i => pop(i) + extra(E.list[i].ref) : pop });
  const root = s => { let r = s; while (r.prevo) r = D.speciesByName[r.prevo]; return r; };
  const famGens = new Map();
  for (const s of D.species) { const r = root(s).name; (famGens.get(r) || famGens.set(r, new Set()).get(r)).add(s.gen); }
  // families containing a member of gen g (any stage)
  for (let g = 1; g <= 9; g++) {
    P('Name any member of an evolution family that has a Generation ' + g + ' Pokémon in it', 'Pre-evolutions and evolutions added later count — Pichu and Crobat both count for Gen 1.', s => famGens.get(root(s).name).has(g), s => (s.gen === g ? 4 : 0), ['g' + g]);
  }
  P('Name a Pokémon that got a new evolution or pre-evolution in a later generation', 'Like Pikachu (Pichu, Gen 2), Eevee (Espeon, Gen 2) or Magneton (Magnezone, Gen 4). Any member of such a family counts.', s => famGens.get(root(s).name).size > 1);
  const foreign = [['galar', 8, 'Sword & Shield\'s Galar Pokédex'], ['paldea', 9, 'Scarlet & Violet\'s Paldea Pokédex'], ['updated-alola', 7, 'Ultra Sun & Ultra Moon\'s Alola Pokédex'], ['hisui', 8, 'Legends: Arceus\'s Hisui Pokédex'],
    ['blueberry', 9, 'the Blueberry Pokédex'], ['lumiose-city', 9, 'Legends: Z-A\'s Lumiose Pokédex']];
  for (const [k, g, label] of foreign) {
    const set = D.dexMembers[k];
    P('Name an older Pokémon (from before Gen ' + g + ') that\'s in ' + label, 'It debuted before Gen ' + g + ' but still made that regional Pokédex.', s => set.has(s.num) && s.gen < g, null, ['g' + g]);
  }
  const kalos = new Set([...D.dexMembers['kalos-central'], ...D.dexMembers['kalos-coastal'], ...D.dexMembers['kalos-mountain']]);
  P('Name an older Pokémon (from before Gen 6) that\'s in the X & Y Kalos Pokédex', 'It debuted before Gen 6 but still made the Kalos Pokédex.', s => kalos.has(s.num) && s.gen < 6, null, ['g6']);
  // abilities count
  P('Name a Pokémon that has exactly one possible Ability', 'Its Pokédex entry lists a single Ability and no hidden Ability — common among legendaries.', s => s.abilities.length === 1);
  P('Name a Pokémon with three possible Abilities (two regular plus a hidden one)', 'Its Pokédex entry lists two standard Abilities plus a hidden Ability.', s => s.abilities.length === 3);
  return out;
});

// ---------- Pokemon by ability letters ----------
fam('ability-letter', () => {
  const out = [];
  for (const g of ['S', 'P', 'M', 'C', 'R', 'T', 'I', 'F', 'B', 'L', 'W', 'H', 'D', 'O', 'AE', 'GN', 'UVKQZ']) {
    const set = new Set(g);
    out.push({ cat: 'abilities', text: 'Name a Pokémon that can have an Ability starting with ' + listOr([...g]), hint: 'Regular or hidden Ability. Megas and forms count under their own names.',
      ids: FL.filter(x => x.abilities.some(a => set.has(a[0].toUpperCase()))).map(x => x.i), score: pop });
  }
  return out;
});

// ---------- color / egg / shape triples ----------
fam('triples', () => {
  const out = [];
  const COLORS = ['Red', 'Blue', 'Yellow', 'Green', 'Black', 'Brown', 'Purple', 'Gray', 'White', 'Pink'];
  const picks = [['Red', 'Yellow', 'Pink'], ['Blue', 'Green', 'Purple'], ['Black', 'Gray', 'White'], ['Brown', 'Yellow', 'Green'], ['Red', 'Blue', 'Yellow'], ['Pink', 'Purple', 'White'], ['Black', 'Purple', 'Red'], ['Gray', 'Brown', 'Black']];
  for (const cs of picks) out.push({ cat: 'pokedex', text: 'Name a Pokémon the Pokédex lists as ' + listOr(cs), hint: 'Each species has one official Pokédex color. Pikachu is Yellow, Charizard is Red, Gengar is Purple.',
    ids: D.species.filter(s => cs.includes(s.color)).map(sp), score: pop });
  return out;
});

module.exports = {};
