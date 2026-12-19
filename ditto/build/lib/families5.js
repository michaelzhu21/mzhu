// Fifth batch: signature moves and Abilities, more Ability groups, move groups that
// Abilities care about, moves with side effects, "special" Pokémon, and gender.
const D = require('./data');
const E = require('./entities');
const { families, FL } = require('./families');

const Dex = D.Dex;
const pop = i => E.list[i].pop;
const sp = s => E.id('p:' + s.sid);
const mvI = mid => E.id('m:' + mid);
const abI = a => E.id('a:' + a.aid);
const fam = (name, fn) => families.push({ name, fn });

// ---------- signature moves and Abilities ----------
// "Signature" = only one evolution line has it. Forms count toward their base line.
const rootOf = name => {
  if (D.speciesByName[name]) return D.familyRoot(name);
  const f = D.forms.find(x => x.name === name);
  return f ? D.familyRoot(f.base.normalize('NFC')) : name;
};
fam('signature', () => {
  const moves = D.moves.filter(m => m.signature);
  const abils = D.abilities.filter(a => {
    const h = D.abilityHolders[a.name];
    return h && new Set([...h].map(rootOf)).size === 1;
  });
  return [{
    cat: 'abilities', text: 'Name a signature move or signature Ability (one that only a single evolution line has)',
    hint: 'Like Spacial Rend, Sacred Fire, Volt Tackle, Wonder Guard or Disguise. A whole evolution line sharing it is fine.',
    ids: moves.map(m => mvI(m.mid)).concat(abils.map(abI)), score: pop,
  }];
});

// ---------- more Ability groups ----------
fam('ability-groups', () => {
  const groups = [
    ['Intimidate, Levitate, Sturdy, Swift Swim or Chlorophyll', 'Hidden Abilities count. Megas and forms count under their own names.',
      ['Intimidate', 'Levitate', 'Sturdy', 'Swift Swim', 'Chlorophyll']],
    ['an Ability that triggers when it\'s hit (Static, Flame Body, Rough Skin, Poison Point, Effect Spore, Cute Charm, Justified, Weak Armor…)',
      'Anything that punishes contact or reacts to taking a hit. Hidden Abilities count.',
      ['Static', 'Flame Body', 'Poison Point', 'Effect Spore', 'Cute Charm', 'Rough Skin', 'Iron Barbs', 'Gooey', 'Tangling Hair', 'Mummy', 'Aftermath', 'Pickpocket',
        'Wandering Spirit', 'Perish Body', 'Cotton Down', 'Stamina', 'Weak Armor', 'Justified', 'Rattled', 'Toxic Debris', 'Seed Sower', 'Thermal Exchange',
        'Water Compaction', 'Steam Engine', 'Sand Spit', 'Anger Point', 'Lingering Aroma', 'Cursed Body', 'Innards Out', 'Electromorphosis', 'Wind Power', 'Anger Shell', 'Berserk']],
    ['an Ability that prevents, cures or feeds on status conditions (Natural Cure, Shed Skin, Immunity, Insomnia, Limber, Own Tempo, Guts, Synchronize…)',
      'Anything that interacts with burn, poison, paralysis, sleep, freeze or confusion. Hidden Abilities count.',
      ['Natural Cure', 'Shed Skin', 'Immunity', 'Insomnia', 'Vital Spirit', 'Limber', 'Water Veil', 'Own Tempo', 'Oblivious', 'Hydration', 'Leaf Guard', 'Magma Armor',
        'Pastel Veil', 'Sweet Veil', 'Comatose', 'Purifying Salt', 'Water Bubble', 'Thermal Exchange', 'Early Bird', 'Synchronize', 'Guts', 'Marvel Scale', 'Quick Feet',
        'Poison Heal', 'Toxic Boost', 'Flare Boost', 'Healer', 'Flower Veil']],
    ['an Ability that boosts its Speed or lets it move first (Speed Boost, Swift Swim, Chlorophyll, Sand Rush, Unburden, Prankster, Gale Wings…)',
      'Hidden Abilities count. Megas and forms count under their own names.',
      ['Speed Boost', 'Swift Swim', 'Chlorophyll', 'Sand Rush', 'Slush Rush', 'Surge Surfer', 'Unburden', 'Quick Feet', 'Motor Drive', 'Steadfast', 'Quick Draw',
        'Gale Wings', 'Prankster', 'Triage', 'Weak Armor', 'Rattled', 'Steam Engine']],
  ];
  return groups.map(([label, hint, names]) => {
    const set = new Set(names);
    return { cat: 'abilities', text: 'Name a Pokémon that can have ' + label, hint, ids: FL.filter(x => x.abilities.some(a => set.has(a))).map(x => x.i), score: pop };
  });
});

// ---------- move groups that Abilities and items care about ----------
fam('move-groups', () => {
  const FLAGS = ['punch', 'bite', 'slicing', 'sound', 'pulse', 'bullet', 'dance', 'wind', 'powder'];
  const pick = m => FLAGS.some(f => m.flags[f]) || m.heal || m.flags.charge;
  return [{
    cat: 'moves', text: 'Name a punching, biting, slicing, sound, pulse, ball/bomb, dance, wind, powder, healing or two-turn move',
    hint: 'Thunder Punch, Crunch, Night Slash, Hyper Voice, Dark Pulse, Shadow Ball, Swords Dance, Hurricane, Sleep Powder, Recover, Solar Beam… the groups that Iron Fist, Strong Jaw, Sharpness and friends care about.',
    ids: D.moves.filter(pick).map(m => mvI(m.mid)), score: pop,
  }];
});

// ---------- moves with side effects on stats or status ----------
fam('move-effects', () => {
  const secs = m => (m.secondaries || (m.secondary ? [m.secondary] : []));
  const statFx = m => !!(m.boosts || m.selfBoost || secs(m).some(s => s.boosts || (s.self && s.self.boosts)));
  const STATUS = new Set(['brn', 'par', 'psn', 'tox', 'slp', 'frz']);
  const statusFx = m => (m.status && STATUS.has(m.status)) || m.volatile === 'confusion' || secs(m).some(s => (s.status && STATUS.has(s.status)) || s.volatileStatus === 'confusion');
  const list = D.moves.filter(m => statFx(m) || statusFx(m));
  return [{
    cat: 'moves', text: 'Name a move that raises or lowers a stat, or can burn, freeze, paralyze, poison, confuse or put to sleep',
    hint: 'Its main effect or just a chance: Swords Dance, Growl, Psychic (Sp. Def drop), Thunder Wave, Flamethrower (burn), Hypnosis…',
    ids: list.map(m => mvI(m.mid)), score: pop,
  }];
});

// ---------- "special" Pokémon ----------
const STARTERS = 'Bulbasaur Charmander Squirtle Chikorita Cyndaquil Totodile Treecko Torchic Mudkip Turtwig Chimchar Piplup Snivy Tepig Oshawott Chespin Fennekin Froakie Rowlet Litten Popplio Grookey Scorbunny Sobble Sprigatito Fuecoco Quaxly'.split(' ');
const PSEUDO = 'Dratini Larvitar Bagon Beldum Gible Deino Goomy Jangmo-o Dreepy Frigibax'.split(' ');
fam('special', () => {
  const roots = new Set([...STARTERS, ...PSEUDO]);
  const isSpecial = s => s.legendary || s.mythical || s.tags.some(t => /Legendary|Mythical|Ultra Beast|Paradox/.test(t)) ||
    roots.has(D.familyRoot(s.name)) || s.name === 'Pikachu' || s.name === 'Eevee';
  return [{
    cat: 'pokedex', text: 'Name a legendary, Mythical, Ultra Beast or Paradox Pokémon, a starter, or a pseudo-legendary',
    hint: 'Starters and pseudo-legendaries count at every stage (Charmander through Charizard, Dratini through Dragonite). Pikachu and Eevee count as starters.',
    ids: D.species.filter(isSpecial).map(sp), score: pop,
  }];
});

// ---------- gender ----------
fam('gender', () => {
  // Species whose genders are split into formes (Meowstic, Indeedee…) are both genders.
  const splitByForme = s => (Dex.species.get(s.sid).otherFormes || []).some(f => Dex.species.get(f).forme === 'F');
  const list = D.species.filter(s => /^[NMF]$/.test(s.gender) && !splitByForme(s));
  return [{
    cat: 'pokedex', text: 'Name a Pokémon that\'s genderless or only ever one gender',
    hint: 'Genderless like Magnemite, Staryu or most legendaries; male-only like Tauros or Hitmonlee; female-only like Chansey or Jynx.',
    ids: list.map(sp), score: pop,
  }];
});

// ---------- rare type combinations ----------
fam('rare-typing', () => {
  const key = x => [...x.types].sort().join('/');
  const lines = new Map();
  for (const x of FL) { const k = key(x); if (!lines.has(k)) lines.set(k, new Set()); lines.get(k).add(D.familyRoot(x.s.name)); }
  return [{
    cat: 'types', text: 'Name a Pokémon with a rare type combination (one that at most two evolution lines have)',
    hint: 'Pure types count too. Forms and Megas count under their own names: Heatran (Fire/Steel), Shedinja (Bug/Ghost), Sableye and Spiritomb (Dark/Ghost)…',
    ids: FL.filter(x => lines.get(key(x)).size <= 2).map(x => x.i), score: pop,
  }];
});

module.exports = {};
