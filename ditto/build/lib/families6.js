// Sixth batch: Abilities with effects outside of battle or on stats, accuracy and items;
// Abilities of newer Pokémon; items for the field and for one type or Pokémon; landmarks;
// rare and widespread moves; more learnset pairs; three-type coverage; strong non-legendaries.
const D = require('./data');
const E = require('./entities');
const W = require('./world');
const { families, FL, learnScore, learners, moveByName, listOr, LEARN_HINT } = require('./families');

const pop = i => E.list[i].pop;
const sp = s => E.id('p:' + s.sid);
const mvI = mid => E.id('m:' + mid);
const fam = (name, fn) => families.push({ name, fn });
const art = w => (/^[AEIOU]/.test(w) ? 'an ' : 'a ') + w;

// ---------- Pokémon by Ability group ----------
const holders = names => {
  const known = new Set(D.abilities.map(a => a.name));
  for (const n of names) if (!known.has(n)) throw new Error('families6: no Ability ' + n);
  const set = new Set(names);
  return FL.filter(x => x.abilities.some(a => set.has(a))).map(x => x.i);
};
fam('ability-groups-2', () => [
  ['an Ability that does something outside of battle (Pickup, Synchronize, Flame Body, Static, Intimidate, Keen Eye, Compound Eyes…)',
    'Leading with it changes the overworld: finding items, hatching Eggs faster, natures, which wild Pokémon show up or how often. Hidden Abilities count.',
    ['Arena Trap', 'Compound Eyes', 'Cute Charm', 'Flame Body', 'Magma Armor', 'Steam Engine', 'Honey Gather', 'Hustle', 'Illuminate', 'Infiltrator', 'Intimidate',
      'Keen Eye', 'Lightning Rod', 'Storm Drain', 'Magnet Pull', 'Static', 'No Guard', 'Pickup', 'Pressure', 'Quick Feet', 'Sand Veil', 'Snow Cloak', 'Stench',
      'Sticky Hold', 'Suction Cups', 'Super Luck', 'Swarm', 'Synchronize', 'Vital Spirit', 'White Smoke']],
  ['an Ability that raises, lowers or protects stats (Intimidate, Clear Body, Hyper Cutter, Defiant, Competitive, Moxie, Contrary, Simple, Speed Boost…)',
    'Anything about stat stages: boosting its own, dropping the foe\'s, blocking drops or flipping them. Hidden Abilities count.',
    ['Intimidate', 'Clear Body', 'White Smoke', 'Full Metal Body', 'Hyper Cutter', 'Keen Eye', 'Big Pecks', 'Mirror Armor', 'Flower Veil', 'Defiant', 'Competitive',
      'Contrary', 'Simple', 'Moxie', 'Beast Boost', 'Download', 'Unaware', 'Moody', 'Anger Point', 'Anger Shell', 'Stamina', 'Weak Armor', 'Justified', 'Rattled',
      'Steadfast', 'Berserk', 'Guard Dog', 'Chilling Neigh', 'Grim Neigh', 'Soul-Heart', 'Intrepid Sword', 'Dauntless Shield', 'Speed Boost', 'Water Compaction',
      'Thermal Exchange', 'Opportunist', 'Costar', 'Wind Rider']],
  ['an Ability that affects accuracy, evasion or critical hits (Compound Eyes, Keen Eye, Hustle, No Guard, Sand Veil, Super Luck, Sniper, Shell Armor…)',
    'Hitting more or less often, dodging, landing crits or blocking them. Hidden Abilities count.',
    ['Compound Eyes', 'Keen Eye', 'Hustle', 'No Guard', 'Sand Veil', 'Snow Cloak', 'Tangled Feet', 'Super Luck', 'Sniper', 'Victory Star', 'Wonder Skin',
      'Illuminate', 'Mind\'s Eye', 'Battle Armor', 'Shell Armor', 'Merciless']],
  ['an Ability that heals it or deals with items and Berries (Regenerator, Rain Dish, Water Absorb, Pickup, Harvest, Gluttony, Frisk, Unburden…)',
    'Restoring its own HP, or finding, eating, stealing, checking or losing held items. Hidden Abilities count.',
    ['Regenerator', 'Rain Dish', 'Ice Body', 'Poison Heal', 'Dry Skin', 'Water Absorb', 'Volt Absorb', 'Earth Eater', 'Cheek Pouch', 'Hospitality', 'Harvest',
      'Gluttony', 'Ripen', 'Pickup', 'Frisk', 'Sticky Hold', 'Klutz', 'Unburden', 'Magician', 'Pickpocket', 'Ball Fetch', 'Honey Gather', 'Unnerve', 'Symbiosis']],
].map(([label, hint, names]) => ({ cat: 'abilities', text: 'Name a Pokémon that can have ' + label, hint, ids: holders(names), score: pop })));

// ---------- Abilities of the newest Pokémon ----------
fam('new-abilities', () => {
  const set = new Set();
  for (const x of FL) if (x.s.gen >= 7) x.abilities.forEach(a => set.add(a));
  const byName = new Map(D.abilities.map(a => [a.name, a]));
  return [{
    cat: 'abilities', text: 'Name an Ability that a Pokémon from Alola, Galar or Paldea can have',
    hint: 'Any Ability a Gen 7, 8 or 9 species can have, Hidden Abilities included: Disguise, Libero, Battle Bond, or an old one like Intimidate. Regional forms of older Pokémon don\'t count.',
    ids: [...set].filter(n => byName.has(n)).map(n => E.id('a:' + byName.get(n).aid)), score: pop,
  }];
});

// ---------- items ----------
fam('items-2', () => {
  const has = (o, ...cats) => cats.some(c => o.cats.has(c));
  const BATTLE_ESCAPE = new Set(['Poké Doll', 'Fluffy Tail', 'Poké Toy']);
  const field = it => !BATTLE_ESCAPE.has(it.name) && has(it.o, 'gameplay', 'plot-advancement', 'spelunking', 'collectibles', 'loot', 'evolution', 'vitamins', 'mulch',
    'training', 'effort-training', 'nature-mints', 'tera-shard', 'dex-completion', 'event-items', 'baking-only', 'catching-bonus') &&
    !(it.o.sd && !it.o.sd.evolutionItem && !has(it.o, 'evolution'));
  const sd = it => it.o.sd || {};
  const special = it => has(it.o, 'type-enhancement', 'plates', 'jewels', 'species-specific', 'mega-stones', 'z-crystals', 'memories') ||
    !!(sd(it).onPlate || sd(it).onMemory || sd(it).isGem || sd(it).megaStone || sd(it).zMove || sd(it).itemUser);
  return [
    { cat: 'items', text: 'Name an item that\'s only useful outside of battle (key items, evolution items, vitamins, Mints, Repels, treasures, fishing rods…)',
      hint: 'Bicycle, Escape Rope, Fire Stone, Rare Candy, Protein, Nugget, Old Rod, Town Map… Potions, Poké Balls and battle items don\'t count.',
      ids: W.items.filter(field).map(x => x.i), score: pop, max: 2000 },
    { cat: 'items', text: 'Name an item made for one type or one specific Pokémon (Charcoal, Plates, Gems, Incenses, Light Ball, Mega Stones, Z-Crystals…)',
      hint: 'Type boosters like Mystic Water or Flame Plate, Gems, Memories, and items only one Pokémon can use, like Thick Club, Charizardite X or Pikanium Z.',
      ids: W.items.filter(special).map(x => x.i), score: pop, max: 2000 },
  ];
});

// ---------- landmarks ----------
fam('landmarks', () => {
  const nat = /(Cave|Cavern|Grotto|Den|Mine|Tunnel|Forest|Woods|Jungle|Tangle|Mountain|Mt\.|Mount|Peak|Ridge|Hill|Canyon|Chasm|Valley|Pass|Lake|Falls|River|Marsh|Bay|Beach|Sea|Shore|Coast|Lagoon|Spring|Island|Islands|Isle|Tower|Pillar|Ruins|Path|Desert|Glacier|Volcano|Meadow|Garden|Park|Plateau|Well|Hollow|Fields|Lands)\b/;
  return [{
    cat: 'world', text: 'Name a cave, forest, mountain, lake, island, tower or other landmark (no cities, towns or routes)',
    hint: 'From any region: Mt. Moon, Viridian Forest, Lake of Rage, Sky Pillar, Cinnabar Island, Area Zero, Glimwood Tangle…',
    ids: W.places.filter(p => nat.test(p.name) && !/(City|Town|Village)$/.test(p.name)).map(p => p.i), score: pop, max: 2000,
  }];
});

// ---------- rare and widespread moves ----------
fam('move-reach', () => [
  { cat: 'moves', text: 'Name a move that 10 or fewer Pokémon can learn',
    hint: 'Counting species across every game. Signature moves are the obvious ones: Spacial Rend, Sacred Fire, Psystrike, Volt Tackle…',
    ids: D.moves.filter(m => m.learners > 0 && m.learners <= 10).map(m => mvI(m.mid)), score: pop },
  { cat: 'moves', text: 'Name a move that at least 100 different Pokémon can learn',
    hint: 'The TMs and staples nearly everyone gets: Protect, Rest, Hyper Beam, Toxic, Facade… plus widely shared attacks like Thunderbolt or Earthquake.',
    ids: D.moves.filter(m => m.learners >= 100).map(m => mvI(m.mid)), score: pop },
  { cat: 'moves', text: 'Name a move that ends in an attack word: Punch, Kick, Beam, Blast, Claw, Fang, Slash, Ball, Wave, Pulse…',
    hint: 'The last word has to be one of: Punch, Kick, Beam, Blast, Ball, Wave, Claw, Fang, Slash, Pulse, Storm, Bomb, Shot, Dance, Attack, Strike, Wing, Tail, Spin, Cannon, Bite, Smash, Drill, Burst, Jet, Wind, Breath, Edge, Tackle, Slam, Crash, Blow, Throw, Powder, Spore, Bolt, Hammer, Blade, Fist, Ray, Rush, Force, Cutter.',
    ids: D.moves.filter(m => /\s(Punch|Kick|Beam|Blast|Ball|Wave|Claw|Fang|Slash|Pulse|Storm|Bomb|Shot|Dance|Attack|Strike|Wing|Tail|Spin|Cannon|Bite|Smash|Drill|Burst|Jet|Wind|Breath|Edge|Tackle|Slam|Crash|Blow|Throw|Powder|Spore|Bolt|Hammer|Blade|Fist|Ray|Rush|Force|Cutter)$/.test(m.name)).map(m => mvI(m.mid)), score: pop },
]);

// ---------- more learnset pairs ----------
const PAIRS6 = [['Water Gun', 'Hydro Pump'], ['Thunder Shock', 'Spark', 'Charge Beam'], ['Outrage', 'Thrash', 'Petal Dance'], ['False Swipe', 'Fury Cutter'],
  ['Skull Bash', 'Sky Attack', 'Razor Wind'], ['Metal Claw', 'Steel Wing', 'Bullet Punch'], ['Blizzard'], ['Quick Attack', 'Agility'],
  ['Peck', 'Wing Attack', 'Gust', 'Pluck', 'Air Slash'], ['Scratch', 'Fury Swipes', 'Slash', 'Metal Claw'], ['Vine Whip', 'Razor Leaf', 'Leech Seed', 'Magical Leaf'],
  ['Double Kick', 'Karate Chop', 'Low Sweep', 'Cross Chop', 'Submission', 'Hammer Arm'], ['Confusion', 'Psybeam', 'Extrasensory', 'Future Sight'],
  ['Dragon Breath', 'Twister', 'Dragon Tail', 'Dragon Rage', 'Breaking Swipe'], ['Reversal', 'Flail', 'Endeavor'], ['Roost', 'Tailwind', 'Defog', 'Feather Dance']];
fam('learns-6', () => PAIRS6.map(ns => {
  const ms = ns.map(n => { const m = moveByName[n]; if (!m) throw new Error('families6: no move ' + n); return m; });
  const set = new Set(); for (const m of ms) for (const s of learners(m.mid)) set.add(s);
  const scorers = ms.map(m => learnScore(m.mid, m.category !== 'Status' ? m.type : null));
  return { cat: 'learnsets', text: 'Name a Pokémon that can learn ' + listOr(ns), hint: (ns.length > 1 ? 'Any one of them is enough. ' : '') + LEARN_HINT,
    ids: [...set].map(sp), score: i => Math.max(...scorers.map(f => f(i))) };
}));
fam('learns-groups-6', () => {
  const group = (names) => { const set = new Set(); for (const n of names) { const m = moveByName[n]; if (!m) throw new Error('families6: no move ' + n); for (const s of learners(m.mid)) set.add(s); } return [...set]; };
  return [
    { cat: 'learnsets', text: 'Name a Pokémon that can learn a move that restores half its HP',
      hint: 'Recover, Roost, Synthesis, Moonlight, Morning Sun, Soft-Boiled, Milk Drink, Slack Off, Shore Up, Heal Order or Strength Sap. ' + LEARN_HINT,
      ids: group(['Recover', 'Roost', 'Synthesis', 'Moonlight', 'Morning Sun', 'Soft-Boiled', 'Milk Drink', 'Slack Off', 'Shore Up', 'Heal Order', 'Strength Sap']).map(sp), score: pop },
    { cat: 'learnsets', text: 'Name a Pokémon that can learn a move that traps the target (Wrap, Bind, Fire Spin, Whirlpool, Sand Tomb, Infestation…)',
      hint: 'The moves that hurt every turn and stop it switching out: Wrap, Bind, Clamp, Fire Spin, Whirlpool, Sand Tomb, Infestation, Magma Storm. ' + LEARN_HINT,
      ids: group(['Wrap', 'Bind', 'Clamp', 'Fire Spin', 'Whirlpool', 'Sand Tomb', 'Infestation', 'Magma Storm']).map(sp), score: pop },
  ];
});

// ---------- three-type coverage ----------
fam('coverage-3', () => {
  const hits = (s, t) => [...s.learn.keys()].some(mid => { const m = D.moveById[mid]; return m && m.type === t && m.category !== 'Status'; });
  return [
    [['Fire', 'Water', 'Grass'], 'the three starter types', 'Flamethrower, Surf and Solar Beam on one Pokémon, say.'],
    [['Fire', 'Ice', 'Electric'], 'all three elemental punches or fangs', 'Fire Punch, Ice Punch and Thunder Punch, or Flamethrower, Ice Beam and Thunderbolt.'],
    [['Psychic', 'Ghost', 'Dark'], 'the three "spooky" types', 'Psychic, Shadow Ball and Dark Pulse, for example.'],
    [['Ground', 'Rock', 'Steel'], 'the three "earth" types', 'Earthquake, Rock Slide and Iron Tail, for example.'],
  ].map(([ts, label, ex]) => ({
    cat: 'learnsets', text: 'Name a Pokémon that can learn ' + art(ts[0]) + '-, ' + art(ts[1]) + '- and ' + art(ts[2]) + '-type attack',
    hint: 'It needs a damaging move of each type (' + label + '). ' + ex + ' ' + LEARN_HINT,
    ids: D.species.filter(s => ts.every(t => hits(s, t))).map(sp), score: pop,
  }));
});

// ---------- strong Pokémon that aren't legendary ----------
fam('strong-regulars', () => {
  const leg = s => s.legendary || s.mythical || s.tags.some(t => /Legendary|Mythical|Ultra Beast|Paradox/.test(t));
  const bst = x => Object.values(x.stats).reduce((a, b) => a + b, 0);
  return [{
    cat: 'stats', text: 'Name a Pokémon that isn\'t legendary or Mythical with a base stat total of 500 or more',
    hint: 'No legendaries, Mythicals, Ultra Beasts or Paradox Pokémon. Megas and other forms count under their own names: Dragonite, Gyarados, Mega Gengar…',
    ids: FL.filter(x => !leg(x.s) && bst(x) >= 500).map(x => x.i), score: pop,
  }];
});

module.exports = {};
