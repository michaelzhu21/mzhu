// Third batch: letter groups, items, abilities, more trainer teams.
const D = require('./data');
const E = require('./entities');
const { families, FL } = require('./families');

const pop = i => E.list[i].pop;
const sp = s => E.id('p:' + s.sid);
const mvI = mid => E.id('m:' + mid);
const fam = (name, fn) => families.push({ name, fn });
const listOr = (arr, word = 'or') => arr.length === 1 ? arr[0] : arr.length === 2 ? arr[0] + ' ' + word + ' ' + arr[1] : arr.slice(0, -1).join(', ') + ', ' + word + ' ' + arr[arr.length - 1];
const first = n => n.normalize('NFD').replace(/[^A-Za-z]/g, '')[0].toUpperCase();

fam('name-starts', () => {
  const groups = ['SC', 'SM', 'SG', 'SP', 'CMG', 'PTD', 'PTDK', 'BARFL', 'CPT', 'MGD', 'BGDA', 'TDRFL', 'HKWEV', 'HKWEVNIOZJQUYX', 'CBR', 'MPBA', 'GTLH', 'DRFKW', 'SA', 'ST'];
  return groups.map(g => {
    const set = new Set(g);
    return { cat: 'names', text: 'Name a Pokémon whose name starts with ' + listOr([...g]), hint: 'First letter of the species name.', ids: D.species.filter(s => set.has(first(E.list[sp(s)].n))).map(sp), score: pop };
  });
});

fam('move-starts', () => {
  const groups = ['SF', 'SP', 'SH', 'SM', 'PHMT', 'BDCAR', 'FPH', 'MTB', 'DCAR', 'GLWEIN', 'HTBD', 'ST'];
  return groups.map(g => {
    const set = new Set(g);
    return { cat: 'moves', text: 'Name a move that starts with ' + listOr([...g]), hint: 'First letter of the move\'s name. Z-Moves and Max Moves don\'t count.', ids: D.moves.filter(m => set.has(first(m.name))).map(m => mvI(m.mid)), score: pop };
  });
});

fam('item-extra', () => {
  const items = E.list.map((e, i) => ({ e, i })).filter(x => x.e.k === 'i');
  const I = (text, hint, pred) => ({ cat: 'items', text, hint, ids: items.filter(pred).map(x => x.i), score: pop, max: 2000 });
  const out = [
    I('Name an item you can buy in a shop', 'Anything with a shop price in the games: Poké Marts, department stores, boutiques…', x => x.e.ref.cost > 0),
    I('Name an item with a one-word name', 'Like Leftovers, Potion, Nugget, Bicycle or Everstone.', x => !/\s/.test(x.e.n)),
    I('Name an item with a two-word name', 'Like Rare Candy, Great Ball, Fire Stone or Choice Scarf.', x => x.e.n.split(' ').length === 2),
  ];
  for (const g of ['ST', 'TPM', 'SR', 'CGL', 'BCDF', 'AEFGH', 'PMRL', 'BDLW']) {
    const set = new Set(g);
    out.push(I('Name an item that starts with ' + listOr([...g]), 'Any item from the Bag — balls, medicine, Berries, held items, key items…', x => set.has(first(x.e.n))));
  }
  return out;
});

fam('ability-extra', () => {
  const out = [];
  for (const g of ['PT', 'MC', 'RI', 'FL', 'BWH', 'DOAE', 'PM', 'CR', 'TI', 'FB', 'LW', 'HD', 'GNKQZUV', 'SP']) {
    const set = new Set(g);
    out.push({ cat: 'abilities', text: 'Name a Pokémon that can have an Ability starting with ' + listOr([...g]), hint: 'Regular or hidden Ability. Megas and forms count under their own names.',
      ids: FL.filter(x => x.abilities.some(a => set.has(a[0].toUpperCase()))).map(x => x.i), score: pop });
  }
  for (const c of 'aer') {
    out.push({ cat: 'abilities', text: 'Name an Ability with the letter ' + c.toUpperCase() + ' in its name', hint: 'Anywhere in the Ability\'s name.', ids: D.abilities.filter(a => a.name.toLowerCase().includes(c)).map(a => E.id('a:' + a.aid)), score: pop });
  }
  out.push({ cat: 'abilities', text: 'Name an Ability with the letter S or T in its name', hint: 'Anywhere in the Ability\'s name.', ids: D.abilities.filter(a => /[st]/i.test(a.name)).map(a => E.id('a:' + a.aid)), score: pop });
  out.push({ cat: 'abilities', text: 'Name an Ability with the letter I or O in its name', hint: 'Anywhere in the Ability\'s name.', ids: D.abilities.filter(a => /[io]/i.test(a.name)).map(a => E.id('a:' + a.aid)), score: pop });
  return out;
});

const TEAMS2 = [
  ['one of Brock\'s or Misty\'s Gym Pokémon in the games (Geodude, Onix, Staryu, Starmie)', ['Golem', 'Steelix', 'Starmie']],
  ['one of the Johto Gym Leaders\' aces (Pidgeotto, Scyther, Miltank, Gengar, Poliwrath, Steelix, Piloswine, Kingdra)', ['Pidgeot', 'Scizor', 'Miltank', 'Gengar', 'Poliwrath', 'Steelix', 'Mamoswine', 'Kingdra']],
  ['one of the Hoenn Gym Leaders\' aces (Nosepass, Makuhita, Magneton, Torkoal, Slaking, Altaria, Lunatone, Solrock, Milotic)', ['Probopass', 'Hariyama', 'Magnezone', 'Torkoal', 'Slaking', 'Altaria', 'Lunatone', 'Solrock', 'Milotic']],
  ['one of the Sinnoh Gym Leaders\' aces (Rampardos, Roserade, Lucario, Floatzel, Mismagius, Bastiodon, Abomasnow, Luxray)', ['Rampardos', 'Roserade', 'Lucario', 'Floatzel', 'Mismagius', 'Bastiodon', 'Abomasnow', 'Luxray']],
  ['one of the Unova Gym Leaders\' aces (Pansage, Pansear, Panpour, Watchog, Leavanny, Zebstrika, Excadrill, Swanna, Beartic, Haxorus)', ['Simisage', 'Simisear', 'Simipour', 'Watchog', 'Leavanny', 'Zebstrika', 'Excadrill', 'Swanna', 'Beartic', 'Haxorus']],
  ['one of the Kalos Gym Leaders\' aces (Vivillon, Tyrunt, Lucario, Gogoat, Heliolisk, Sylveon, Meowstic, Avalugg)', ['Vivillon', 'Tyrantrum', 'Lucario', 'Gogoat', 'Heliolisk', 'Sylveon', 'Meowstic', 'Avalugg']],
  ['one of the Alola totem or kahuna Pokémon (Gumshoos, Wishiwashi, Salazzle, Lurantis, Vikavolt, Mimikyu, Kommo-o, Crabominable, Lycanroc, Krookodile, Mudsdale)', ['Gumshoos', 'Wishiwashi', 'Salazzle', 'Lurantis', 'Vikavolt', 'Mimikyu', 'Kommo-o', 'Crabominable', 'Lycanroc', 'Krookodile', 'Mudsdale']],
  ['one of the Hoenn Elite Four\'s Pokémon (Mightyena, Absol, Banette, Dusclops, Glalie, Walrein, Flygon, Salamence)', ['Mightyena', 'Absol', 'Banette', 'Dusclops', 'Glalie', 'Walrein', 'Flygon', 'Salamence']],
  ['one of the Sinnoh Elite Four\'s Pokémon (Drapion, Hippowdon, Infernape, Gallade, Vespiquen, Whiscash, Rapidash, Bronzong)', ['Drapion', 'Hippowdon', 'Infernape', 'Gallade', 'Vespiquen', 'Whiscash', 'Rapidash', 'Bronzong', 'Mr. Mime', 'Golem']],
  ['one of the Unova Elite Four\'s Pokémon (Chandelure, Conkeldurr, Bisharp, Gothitelle, Cofagrigus, Mienshao, Liepard, Reuniclus)', ['Chandelure', 'Conkeldurr', 'Bisharp', 'Gothitelle', 'Cofagrigus', 'Mienshao', 'Liepard', 'Reuniclus']],
  ['one of the Kalos Elite Four\'s Pokémon (Talonflame, Barbaracle, Aegislash, Noivern, Pyroar, Clawitzer, Druddigon, Probopass)', ['Talonflame', 'Barbaracle', 'Aegislash', 'Noivern', 'Pyroar', 'Clawitzer', 'Druddigon', 'Probopass', 'Dragalge', 'Klefki']],
  ['one of the Paldea Elite Four\'s Pokémon (Clodsire, Camerupt, Donphan, Whiscash, Tinkaton, Corviknight, Flamigo, Staraptor, Baxcalibur, Noivern, Flapple, Dragalge)', ['Clodsire', 'Camerupt', 'Donphan', 'Whiscash', 'Tinkaton', 'Corviknight', 'Flamigo', 'Staraptor', 'Baxcalibur', 'Noivern', 'Flapple', 'Dragalge']],
  ['one of the Galar Gym Leaders\' Pokémon from Bea or Allister (Hitmontop, Pangoro, Sirfetch\'d, Machamp, Gengar, Mimikyu, Cursola, Polteageist)', ['Hitmontop', 'Pangoro', 'Sirfetch’d', 'Machamp', 'Gengar', 'Mimikyu', 'Cursola', 'Polteageist']],
  ['one of Raihan\'s, Piers\'s or Marnie\'s Pokémon (Flygon, Gigalith, Sandaconda, Duraludon, Scrafty, Malamar, Skuntank, Obstagoon, Liepard, Toxicroak, Morpeko, Grimmsnarl)', ['Flygon', 'Gigalith', 'Sandaconda', 'Duraludon', 'Scrafty', 'Malamar', 'Skuntank', 'Obstagoon', 'Liepard', 'Toxicroak', 'Morpeko', 'Grimmsnarl']],
  ['one of Silver\'s Pokémon (Feraligatr or another Johto starter, Crobat, Gengar, Alakazam, Magneton, Sneasel)', ['Feraligatr', 'Meganium', 'Typhlosion', 'Crobat', 'Gengar', 'Alakazam', 'Magnezone', 'Weavile']],
  ['one of Hop\'s Pokémon (Dubwool, Corviknight, Pincurchin, Snorlax, plus his Galar starter)', ['Dubwool', 'Corviknight', 'Pincurchin', 'Snorlax', 'Rillaboom', 'Cinderace', 'Inteleon']],
  ['one of Arven\'s Pokémon (Mabosstiff, Greedent, Cloyster, Scovillain, Toedscruel, Garganacl)', ['Mabosstiff', 'Greedent', 'Cloyster', 'Scovillain', 'Toedscruel', 'Garganacl']],
  ['one of Penny\'s Eeveelutions or Kieran\'s Pokémon (Sylveon, Umbreon, Hydrapple, Kingambit, Incineroar, Sinistcha, Dipplin)', ['Sylveon', 'Umbreon', 'Vaporeon', 'Jolteon', 'Flareon', 'Hydrapple', 'Kingambit', 'Incineroar', 'Sinistcha']],
  ['one of Ash\'s Sinnoh Pokémon (Pikachu, Staraptor, Torterra, Infernape, Buizel, Gliscor, Gible)', ['Raichu', 'Staraptor', 'Torterra', 'Infernape', 'Floatzel', 'Gliscor', 'Garchomp']],
  ['one of Ash\'s Hoenn Pokémon (Pikachu, Swellow, Sceptile, Corphish, Torkoal, Snorunt, Glalie)', ['Raichu', 'Swellow', 'Sceptile', 'Crawdaunt', 'Torkoal', 'Glalie']],
  ['one of Ash\'s Johto Pokémon (Pikachu, Heracross, Noctowl, Bayleef, Cyndaquil, Totodile, Phanpy, Donphan)', ['Raichu', 'Heracross', 'Noctowl', 'Meganium', 'Typhlosion', 'Feraligatr', 'Donphan']],
  ['one of Ash\'s Unova Pokémon (Pikachu, Pignite, Oshawott, Snivy, Scraggy, Leavanny, Krookodile, Unfezant, Boldore, Palpitoad)', ['Raichu', 'Emboar', 'Samurott', 'Serperior', 'Scrafty', 'Leavanny', 'Krookodile', 'Unfezant', 'Gigalith', 'Seismitoad']],
  ['one of Ash\'s Kalos Pokémon (Pikachu, Greninja, Talonflame, Hawlucha, Goodra, Noivern)', ['Raichu', 'Greninja', 'Talonflame', 'Hawlucha', 'Goodra', 'Noivern']],
  ['one of Ash\'s Alola Pokémon (Pikachu, Rowlet, Lycanroc, Incineroar, Melmetal, Naganadel)', ['Raichu', 'Decidueye', 'Lycanroc', 'Incineroar', 'Melmetal', 'Naganadel']],
  ['one of Ash\'s Journeys Pokémon (Pikachu, Dragonite, Gengar, Lucario, Sirfetch\'d, Dracovish)', ['Raichu', 'Dragonite', 'Gengar', 'Lucario', 'Sirfetch’d', 'Dracovish']],
  ['Pikachu or Eevee — the Let\'s Go partners', ['Raichu', 'Eevee', 'Vaporeon', 'Jolteon', 'Flareon', 'Espeon', 'Umbreon', 'Leafeon', 'Glaceon', 'Sylveon']],
  ['one of the Kanto starters\' final forms (Venusaur, Charizard, Blastoise) or Pikachu', ['Venusaur', 'Charizard', 'Blastoise', 'Raichu']],
  ['a Pokémon on the cover of a Gen 1–4 game (Charizard, Blastoise, Venusaur, Pikachu, Ho-Oh, Lugia, Suicune, Groudon, Kyogre, Rayquaza, Dialga, Palkia, Giratina)', ['Charizard', 'Blastoise', 'Venusaur', 'Raichu', 'Ho-Oh', 'Lugia', 'Suicune', 'Groudon', 'Kyogre', 'Rayquaza', 'Dialga', 'Palkia', 'Giratina']],
  ['a Snorlax, Lapras or Gyarados', ['Snorlax', 'Lapras', 'Gyarados']],
  ['an Eeveelution', ['Vaporeon', 'Jolteon', 'Flareon', 'Espeon', 'Umbreon', 'Leafeon', 'Glaceon', 'Sylveon']],
];
fam('team-movepool-2', () => {
  const out = [];
  for (const [label, names] of TEAMS2) {
    const ss = names.map(n => D.speciesByName[n]);
    if (ss.some(s => !s)) { console.warn('team2: missing', names.filter(n => !D.speciesByName[n])); continue; }
    const bonus = new Map();
    for (const s of ss) for (const [mid, codes] of s.learn) {
      const m = D.moveById[mid]; if (!m) continue;
      const arr = [...codes];
      let b = 0; if (s.types.includes(m.type) && m.category !== 'Status') b += 6; if (arr.some(c => /^\dL/.test(c))) b += 4; if (arr.every(c => /^\dS/.test(c))) b -= 6;
      const k = mvI(mid); bonus.set(k, Math.max(bonus.get(k) ?? -99, b));
    }
    out.push({ cat: 'learnsets', text: 'Name a move that ' + label + ' can learn', hint: 'Any of them counts, including their evolutions and pre-evolutions. Any game, any method.',
      ids: [...bonus.keys()], score: i => pop(i) + bonus.get(i) });
  }
  return out;
});

fam('move-extra', () => {
  const M = (text, hint, pred) => ({ cat: 'moves', text, hint, ids: D.moves.filter(pred).map(m => mvI(m.mid)), score: pop });
  return [
    M('Name a damaging move with exactly 100% accuracy', 'Not "never misses" moves like Aerial Ace or Swift — they have no accuracy check.', m => m.category !== 'Status' && m.accuracy === 100),
    M('Name a move that never misses or has 100% accuracy and at least 60 power', 'Reliable hits: Thunderbolt, Earthquake, Aerial Ace, Swift…', m => m.category !== 'Status' && (m.accuracy === true || m.accuracy === 100) && m.power >= 60),
    M('Name a physical move with 70 or more base power', 'Physical attacks like Earthquake, Close Combat, Waterfall or Crunch.', m => m.category === 'Physical' && m.power >= 70),
    M('Name a special move with 70 or more base power', 'Special attacks like Flamethrower, Surf, Psychic or Shadow Ball.', m => m.category === 'Special' && m.power >= 70),
    M('Name a status move that affects the opponent or the field', 'Status moves that don\'t only target the user — Toxic, Thunder Wave, Spikes, Rain Dance, Trick Room…', m => m.category === 'Status' && m.target !== 'self'),
    M('Name a move that a Pokémon can only learn by level-up or as an egg move (no TM ever)', 'Never a TM, HM, TR or tutor move in any game.', m => m.learners > 0 && !D.species.some(s => [...(s.learn.get(m.mid) || [])].some(c => /^\d[MT]/.test(c)))),
  ];
});

module.exports = {};
