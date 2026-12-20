// Prompt generators. Each one returns candidate prompts:
//   { fam, cat, text, hint, tags, ids, score(i) }
// `ids` are entity indexes; `score` ranks how likely a fan is to say each answer
// (higher = more common). build.js drops anything under the minimum answer count.
const D = require('./data');
const E = require('./entities');
const F = require('./fame');

const TYPES = D.TYPES;
const TC = D.Dex.data.TypeChart;
const GEN_REGION = { 1: 'Kanto', 2: 'Johto', 3: 'Hoenn', 4: 'Sinnoh', 5: 'Unova', 6: 'Kalos', 7: 'Alola', 8: 'Galar', 9: 'Paldea' };
const STAT = { hp: 'HP', atk: 'Attack', def: 'Defense', spa: 'Special Attack', spd: 'Special Defense', spe: 'Speed' };

function mult(att, defTypes) {
  let m = 1;
  for (const t of defTypes) { const v = TC[t.toLowerCase()].damageTaken[att]; m *= v === 1 ? 2 : v === 2 ? 0.5 : v === 3 ? 0 : 1; }
  return m;
}
const pop = i => E.list[i].pop;
const sp = s => E.id('p:' + s.sid);
const fm = f => E.id('f:' + f.sid);
const listOr = (arr, word = 'or') => arr.length === 1 ? arr[0] : arr.length === 2 ? arr[0] + ' ' + word + ' ' + arr[1] : arr.slice(0, -1).join(', ') + ', ' + word + ' ' + arr[arr.length - 1];
const aOr = arr => (/^[AEIOU]/.test(arr[0]) ? 'an ' : 'a ') + listOr(arr);
const an = w => (/^[AEIOU]/i.test(w) && !/^(U-|Uni|Eu)/i.test(w) ? 'an ' : 'a ') + w;

// All Pokemon at "form level": base species plus their distinct forms (types/stats differ).
function formLevel() {
  const out = [];
  for (const s of D.species) out.push({ i: sp(s), types: s.types, stats: s.stats, bst: s.bst, abilities: s.abilities, height: s.height, weight: s.weight, s, isForm: false });
  for (const f of D.forms) {
    const base = D.speciesByName[f.base.normalize('NFC')];
    out.push({ i: fm(f), types: f.types, stats: f.stats, bst: f.bst, abilities: f.abilities, height: f.height, weight: f.weight, s: base, f, isForm: true });
  }
  return out;
}
const FL = formLevel();

const families = [];
function family(name, fn) { families.push({ name, fn }); }

// ===================== TYPES =====================
family('type-union', () => {
  const out = [];
  const mk = (ts, typeSet) => {
    const ids = FL.filter(x => x.types.some(t => typeSet.has(t))).map(x => x.i);
    const text = 'Name ' + an(listOr(ts.map(t => t), 'or')) + '-type Pokémon';
    out.push({ cat: 'types', text: text.replace(/(\w+), (\w+), or (\w+)-type/, '$1-, $2- or $3-type').replace(/(\w+) or (\w+)-type/, '$1- or $2-type'),
      hint: 'Either type counts — pure or part of a dual typing. Regional forms and Megas count under their own names.',
      ids, score: i => { const x = FLi.get(i); let b = 0; if (typeSet.has(x.types[0])) b += 3; if (x.types.length === 1) b += 1; return pop(i) + b; } });
  };
  for (const t of TYPES) mk([t], new Set([t]));
  for (let a = 0; a < TYPES.length; a++) for (let b = a + 1; b < TYPES.length; b++) mk([TYPES[a], TYPES[b]], new Set([TYPES[a], TYPES[b]]));
  return out;
});
const FLi = new Map(FL.map(x => [x.i, x]));

family('type-triangle', () => {
  const sets = [['Fire', 'Water', 'Grass'], ['Fighting', 'Psychic', 'Dark'], ['Dragon', 'Fairy', 'Steel'], ['Ghost', 'Dark', 'Psychic'], ['Rock', 'Ground', 'Steel'],
    ['Ice', 'Electric', 'Flying'], ['Bug', 'Poison', 'Grass'], ['Fire', 'Electric', 'Ice'], ['Ghost', 'Fairy', 'Dark'], ['Dragon', 'Flying', 'Fire'],
    ['Ice', 'Water', 'Steel'], ['Rock', 'Fighting', 'Ground'], ['Poison', 'Dark', 'Ghost'], ['Electric', 'Steel', 'Psychic'], ['Fairy', 'Psychic', 'Normal']];
  return sets.map(ts => {
    const set = new Set(ts);
    return { cat: 'types', text: 'Name ' + (/^[AEIOU]/.test(ts[0]) ? 'an ' : 'a ') + ts[0] + '-, ' + ts[1] + '- or ' + ts[2] + '-type Pokémon', hint: 'Any of the three types counts.',
      ids: FL.filter(x => x.types.some(t => set.has(t))).map(x => x.i), score: i => pop(i) + (set.has(FLi.get(i).types[0]) ? 3 : 0) };
  });
});

family('type-shape', () => {
  const out = [];
  out.push({ cat: 'types', text: 'Name a single-type (pure-type) Pokémon', hint: 'Exactly one type, like Pikachu (Electric).', ids: FL.filter(x => x.types.length === 1).map(x => x.i), score: pop });
  out.push({ cat: 'types', text: 'Name a dual-type Pokémon', hint: 'Two types, like Charizard (Fire/Flying).', ids: FL.filter(x => x.types.length === 2).map(x => x.i), score: pop });
  // dual-types that include a given type
  for (const t of TYPES) out.push({ cat: 'types', text: 'Name a dual-type Pokémon that\'s part ' + t, hint: t + ' plus one other type — pure ' + t + '-types don\'t count.',
    ids: FL.filter(x => x.types.length === 2 && x.types.includes(t)).map(x => x.i), score: pop });
  // Pokemon that are neither of two common types
  out.push({ cat: 'types', text: 'Name a Pokémon with a 4× weakness', hint: 'Both of its types are weak to the same attacking type — like Scizor to Fire.',
    ids: FL.filter(x => TYPES.some(a => mult(a, x.types) === 4)).map(x => x.i), score: pop });
  out.push({ cat: 'types', text: 'Name a Pokémon with a type immunity', hint: 'Its typing alone makes it immune to something — Ghost, Normal, Flying, Ground, Dark, Steel or Fairy. Abilities don\'t count.',
    ids: FL.filter(x => TYPES.some(a => mult(a, x.types) === 0)).map(x => x.i), score: pop });
  out.push({ cat: 'types', text: 'Name a Pokémon with exactly one type weakness', hint: 'By typing alone it\'s weak to exactly one attacking type.',
    ids: FL.filter(x => TYPES.filter(a => mult(a, x.types) > 1).length === 1).map(x => x.i), score: pop });
  out.push({ cat: 'types', text: 'Name a Pokémon weak to four or more types', hint: 'Count the attacking types that hit it super effectively by typing alone.',
    ids: FL.filter(x => TYPES.filter(a => mult(a, x.types) > 1).length >= 4).map(x => x.i), score: pop });
  return out;
});

family('weak-to', () => TYPES.map(t => ({ cat: 'matchups', text: 'Name a Pokémon weak to ' + t + '-type attacks',
  hint: 'Typing only: ' + t + ' moves must hit it super effectively. Abilities like Levitate are ignored.',
  ids: FL.filter(x => mult(t, x.types) > 1).map(x => x.i), score: i => pop(i) + (mult(t, FLi.get(i).types) === 4 ? 3 : 0) })));

family('resists', () => TYPES.map(t => ({ cat: 'matchups', text: 'Name a Pokémon that resists ' + t + '-type attacks',
  hint: 'Typing only: ' + t + ' moves must be not very effective against it. Immunities count too.',
  ids: FL.filter(x => mult(t, x.types) < 1).map(x => x.i), score: pop })));

family('hits-type', () => TYPES.map(t => {
  const good = TYPES.filter(a => mult(a, [t]) > 1);
  return { cat: 'matchups', text: 'Name a Pokémon with a type that\'s super effective against ' + t + '-types',
    hint: 'One of its own types must be ' + listOr(good) + '.', ids: FL.filter(x => x.types.some(a => good.includes(a))).map(x => x.i), score: pop };
}));

const FAMOUS_TARGETS = ['Pikachu', 'Charizard', 'Blastoise', 'Venusaur', 'Mewtwo', 'Gengar', 'Snorlax', 'Gyarados', 'Dragonite', 'Lucario', 'Greninja', 'Garchomp',
  'Tyranitar', 'Rayquaza', 'Lugia', 'Ho-Oh', 'Umbreon', 'Sylveon', 'Gardevoir', 'Mimikyu', 'Metagross', 'Salamence', 'Scizor', 'Steelix', 'Lapras',
  'Arcanine', 'Alakazam', 'Machamp', 'Golem', 'Onix', 'Butterfree', 'Pidgeot', 'Jigglypuff', 'Psyduck', 'Slowbro', 'Exeggutor', 'Starmie', 'Jynx',
  'Aerodactyl', 'Kingdra', 'Ampharos', 'Togekiss', 'Heracross', 'Skarmory', 'Houndoom', 'Blaziken', 'Swampert', 'Sceptile', 'Sableye', 'Aggron',
  'Flygon', 'Altaria', 'Milotic', 'Absol', 'Kyogre', 'Groudon', 'Infernape', 'Empoleon', 'Torterra', 'Lucario', 'Darkrai', 'Dialga', 'Palkia', 'Giratina',
  'Zekrom', 'Reshiram', 'Kyurem', 'Hydreigon', 'Volcarona', 'Chandelure', 'Excadrill', 'Ferrothorn', 'Aegislash', 'Talonflame', 'Goodra', 'Xerneas', 'Yveltal',
  'Decidueye', 'Incineroar', 'Primarina', 'Toxapex', 'Solgaleo', 'Lunala', 'Corviknight', 'Dragapult', 'Zacian', 'Urshifu', 'Meowscarada', 'Skeledirge',
  'Quaquaval', 'Tinkaton', 'Kingambit', 'Gholdengo', 'Baxcalibur', 'Koraidon', 'Miraidon', 'Annihilape', 'Garganacl', 'Ceruledge', 'Armarouge', 'Clodsire',
  'Mawile', 'Spiritomb', 'Bronzong', 'Magnezone', 'Rotom', 'Heatran', 'Cresselia', 'Landorus', 'Zapdos', 'Moltres', 'Articuno', 'Celebi', 'Jirachi', 'Mew',
  'Shedinja', 'Sudowoodo', 'Quagsire', 'Crobat', 'Gliscor', 'Weavile', 'Mamoswine', 'Froslass', 'Gallade', 'Dusknoir', 'Porygon-Z', 'Glaceon', 'Leafeon',
  'Espeon', 'Vaporeon', 'Jolteon', 'Flareon', 'Eevee', 'Ninetales', 'Raichu', 'Golbat', 'Cloyster', 'Dewgong', 'Muk', 'Weezing', 'Marowak', 'Rhydon',
  'Kangaskhan', 'Scyther', 'Pinsir', 'Tauros', 'Omastar', 'Kabutops', 'Hitmonlee', 'Electabuzz', 'Magmar', 'Mr. Mime', 'Clefable', 'Wigglytuff', 'Nidoking',
  'Nidoqueen', 'Dugtrio', 'Primeape', 'Poliwrath', 'Victreebel', 'Tentacruel', 'Rapidash', 'Magneton', 'Hypno', 'Seaking', 'Electrode'];
family('beats-famous', () => {
  const out = []; const seen = new Set();
  for (const n of FAMOUS_TARGETS) {
    const s = D.speciesByName[n]; if (!s) continue;
    const key = s.types.slice().sort().join('/'); if (seen.has(key)) continue; seen.add(key);
    const good = TYPES.filter(a => mult(a, s.types) > 1);
    if (!good.length) continue;
    out.push({ cat: 'matchups', text: 'Name a Pokémon with a type that\'s super effective against ' + n,
      hint: n + ' is ' + s.types.join('/') + '. Your Pokémon needs ' + aOr(good) + ' typing.',
      ids: FL.filter(x => x.types.some(a => good.includes(a))).map(x => x.i), score: i => pop(i) + (FLi.get(i).types.some(a => mult(a, s.types) === 4) ? 3 : 0) });
  }
  return out;
});

family('walls-famous', () => {
  // Pokemon that resist or are immune to every type the famous Pokemon has (a classic "switch-in").
  const out = []; const seen = new Set();
  for (const n of FAMOUS_TARGETS) {
    const s = D.speciesByName[n]; if (!s) continue;
    const key = s.types.slice().sort().join('/'); if (seen.has(key)) continue; seen.add(key);
    out.push({ cat: 'matchups', text: 'Name a Pokémon weak to ' + s.types.join(' or ') + ' attacks (' + n + '\'s type' + (s.types.length > 1 ? 's' : '') + ')',
      hint: n + ' is ' + s.types.join('/') + '. Your Pokémon must be weak to ' + (s.types.length > 1 ? 'at least one of those types' : 'that type') + ' (typing only).',
      ids: FL.filter(x => s.types.some(a => mult(a, x.types) > 1)).map(x => x.i), score: pop });
  }
  return out;
});

// ===================== LEARNSETS =====================
const LEARN_MOVES = ['Thunderbolt', 'Thunder', 'Thunder Wave', 'Thunder Punch', 'Flamethrower', 'Fire Blast', 'Ice Beam', 'Blizzard', 'Surf', 'Earthquake',
  'Psychic', 'Shadow Ball', 'Hyper Beam', 'Giga Impact', 'Rest', 'Body Slam', 'Double-Edge', 'Take Down', 'Iron Tail', 'Dig', 'Rock Slide', 'Rock Tomb',
  'Strength', 'Cut', 'Swords Dance', 'Calm Mind', 'Crunch', 'Bite', 'Stone Edge', 'Focus Blast', 'Focus Punch', 'Iron Defense', 'Toxic', 'U-turn',
  'Stealth Rock', 'Knock Off', 'Icy Wind', 'Giga Drain', 'Energy Ball', 'Zen Headbutt', 'Iron Head', 'Brick Break', 'Aerial Ace', 'Tackle', 'Rock Smash',
  'Charm', 'Sunny Day', 'Rain Dance', 'Sandstorm', 'Taunt', 'Headbutt', 'Swift', 'Screech', 'Roar', 'Mud Shot', 'Water Pulse', 'Mega Punch', 'Mega Kick',
  'Counter', 'Reflect', 'Light Screen', 'Low Kick', 'Agility', 'Safeguard', 'Grass Knot', 'Bulldoze', 'Stomping Tantrum', 'Scary Face', 'Helping Hand',
  'Payback', 'Flash', 'Curse', 'Solar Beam', 'Thief', 'Attract', 'Double Team', 'Tera Blast', 'Hidden Power', 'Leer', 'Endeavor', 'Uproar', 'Psych Up',
  'Shock Wave', 'Trailblaze', 'Work Up', 'Echoed Voice', 'Retaliate', 'Power-Up Punch', 'Covet', 'Defense Curl', 'Signal Beam', 'Mimic', 'Bide', 'Rage',
  'Fling', 'Snore', 'Secret Power', 'Captivate', 'Natural Gift', 'Mud-Slap', 'Swagger', 'Facade', 'Round', 'Confide', 'Return', 'Frustration', 'Protect',
  'Substitute', 'Sleep Talk', 'Endure',
  // sub-200 on their own, used in "or" pairs below
  'Fly', 'Hydro Pump', 'Fire Punch', 'Ice Punch', 'Dragon Claw', 'Dragon Pulse', 'Outrage', 'Close Combat', 'Earth Power', 'Flash Cannon', 'Dark Pulse',
  'Sludge Bomb', 'Will-O-Wisp', 'Hypnosis', 'Recover', 'Fire Fang', 'Ice Fang', 'Thunder Fang', 'Poison Jab', 'X-Scissor', 'Play Rough', 'Moonblast',
  'Dazzling Gleam', 'Waterfall', 'Bubble Beam', 'Psybeam', 'Hyper Voice', 'Quick Attack', 'Fake Out', 'Sucker Punch', 'Aqua Tail', 'Hurricane',
  'Air Slash', 'Brave Bird', 'Heat Wave', 'Overheat', 'Leaf Storm', 'Seed Bomb', 'Bullet Seed', 'Shadow Claw', 'Night Slash', 'Psycho Cut', 'Draco Meteor',
  'Volt Switch', 'Wild Charge', 'Scald', 'Liquidation', 'Spikes', 'Toxic Spikes', 'Nasty Plot', 'Bulk Up', 'Dragon Dance', 'Amnesia', 'Sing', 'Metronome',
  'Explosion', 'Self-Destruct', 'Super Fang', 'Seismic Toss', 'Dream Eater', 'Nightmare', 'Pain Split', 'Trick', 'Gyro Ball', 'Power Gem', 'Ancient Power',
  'Rollout', 'Hail', 'Snowscape', 'Avalanche', 'Ice Shard', 'Aqua Jet', 'Bullet Punch', 'Mach Punch', 'Shadow Sneak', 'Extreme Speed', 'Drain Punch',
  'Superpower', 'Megahorn', 'Bug Buzz', 'Sludge Wave', 'Gunk Shot', 'Hex', 'Poltergeist', 'Phantom Force', 'Shadow Punch', 'Lick', 'Spite', 'Haze', 'Mist',
  'Belly Drum', 'Wish', 'Yawn', 'Encore', 'Disable', 'Torment', 'Snarl', 'Feint Attack', 'Night Shade', 'Confuse Ray', 'Supersonic', 'Growl', 'Tail Whip'];

const moveByName = {}; for (const m of D.moves) moveByName[m.name] = m;
function learners(mid) { return D.species.filter(s => s.learn.has(mid)); }
function learnScore(mid, mtype) {
  const iconic = new Set(F.ICONIC_USERS[mid] || []);
  return i => {
    const s = E.list[i].ref; let b = 0;
    if (iconic.has(s.name)) b += 14;
    if (mtype && s.types.includes(mtype)) b += 6;
    const codes = s.learn.get(mid); if (codes) {
      const arr = [...codes];
      if (arr.some(c => /^\dL/.test(c))) b += 3;
      if (arr.every(c => /^\dS/.test(c))) b -= 8;
    }
    return pop(i) + b;
  };
}
const LEARN_HINT = 'Any game, any method: level-up, TM, HM, tutor, egg move or event. Evolutions count if a pre-evolution can learn it.';

family('learns', () => {
  const out = [];
  for (const n of LEARN_MOVES) {
    const m = moveByName[n]; if (!m) { console.warn('learn: no move', n); continue; }
    const ls = learners(m.mid);
    if (ls.length > 760) continue; // basically everything learns it — not a real prompt
    out.push({ cat: 'learnsets', text: 'Name a Pokémon that can learn ' + n, hint: LEARN_HINT, ids: ls.map(sp), score: learnScore(m.mid, m.category !== 'Status' ? m.type : null) });
  }
  return out;
});

const LEARN_PAIRS = [['Fire Punch', 'Ice Punch', 'Thunder Punch'], ['Fire Fang', 'Ice Fang', 'Thunder Fang'], ['Flamethrower', 'Fire Blast'], ['Surf', 'Hydro Pump'],
  ['Thunder', 'Thunderbolt'], ['Ice Beam', 'Blizzard'], ['Solar Beam', 'Energy Ball'], ['Fly', 'Brave Bird'], ['Dragon Claw', 'Dragon Pulse', 'Outrage'],
  ['Close Combat', 'Superpower'], ['Earthquake', 'Earth Power'], ['Shadow Ball', 'Shadow Claw'], ['Dark Pulse', 'Crunch'], ['Sludge Bomb', 'Poison Jab'],
  ['Play Rough', 'Moonblast', 'Dazzling Gleam'], ['Psychic', 'Psybeam'], ['Will-O-Wisp', 'Hypnosis'], ['Recover', 'Wish'], ['Fake Out', 'Sucker Punch'],
  ['Quick Attack', 'Extreme Speed'], ['Aqua Jet', 'Ice Shard', 'Bullet Punch', 'Mach Punch', 'Shadow Sneak'], ['Hurricane', 'Air Slash'], ['Heat Wave', 'Overheat'],
  ['Leaf Storm', 'Seed Bomb', 'Bullet Seed'], ['Night Slash', 'Psycho Cut', 'X-Scissor'], ['Draco Meteor', 'Outrage'], ['Volt Switch', 'Wild Charge'],
  ['Scald', 'Liquidation', 'Waterfall'], ['Spikes', 'Toxic Spikes', 'Stealth Rock'], ['Nasty Plot', 'Calm Mind'], ['Bulk Up', 'Dragon Dance', 'Swords Dance'],
  ['Sing', 'Hypnosis', 'Yawn'], ['Explosion', 'Self-Destruct'], ['Super Fang', 'Seismic Toss', 'Night Shade'], ['Dream Eater', 'Nightmare'], ['Trick', 'Pain Split'],
  ['Power Gem', 'Ancient Power'], ['Hail', 'Snowscape', 'Avalanche'], ['Drain Punch', 'Brick Break'], ['Megahorn', 'Bug Buzz', 'X-Scissor'], ['Sludge Wave', 'Gunk Shot', 'Sludge Bomb'],
  ['Hex', 'Poltergeist', 'Phantom Force', 'Shadow Punch'], ['Belly Drum', 'Wish', 'Encore'], ['Lick', 'Spite', 'Confuse Ray'], ['Haze', 'Mist'], ['Snarl', 'Feint Attack', 'Torment'],
  ['Hyper Voice', 'Echoed Voice', 'Uproar'], ['Metronome', 'Sing'], ['Growl', 'Tail Whip'], ['Supersonic', 'Disable'], ['Flash Cannon', 'Iron Head', 'Gyro Ball'],
  ['Aqua Tail', 'Iron Tail'], ['Bubble Beam', 'Water Pulse'], ['Rollout', 'Defense Curl'], ['Amnesia', 'Iron Defense'], ['Thunder Wave', 'Toxic', 'Will-O-Wisp']];
family('learns-any', () => LEARN_PAIRS.map(ns => {
  const ms = ns.map(n => moveByName[n]);
  const set = new Set(); for (const m of ms) for (const s of learners(m.mid)) set.add(s);
  const scorers = ms.map(m => learnScore(m.mid, m.category !== 'Status' ? m.type : null));
  return { cat: 'learnsets', text: 'Name a Pokémon that can learn ' + listOr(ns), hint: 'Any one of them is enough. ' + LEARN_HINT,
    ids: [...set].map(sp), score: i => Math.max(...scorers.map(f => f(i))) };
}));

family('learns-offtype', () => {
  const out = [];
  for (const n of ['Thunderbolt', 'Thunder', 'Ice Beam', 'Blizzard', 'Flamethrower', 'Fire Blast', 'Earthquake', 'Psychic', 'Shadow Ball', 'Surf', 'Solar Beam',
    'Energy Ball', 'Focus Blast', 'Brick Break', 'Rock Slide', 'Stone Edge', 'Iron Tail', 'Iron Head', 'Crunch', 'Dark Pulse', 'Sludge Bomb', 'Dragon Pulse',
    'Dragon Claw', 'Outrage', 'Aerial Ace', 'Fly', 'Zen Headbutt', 'Dig', 'Thunder Punch', 'Fire Punch', 'Ice Punch', 'Grass Knot', 'Giga Drain', 'Icy Wind',
    'Water Pulse', 'Shock Wave', 'Play Rough', 'Dazzling Gleam', 'X-Scissor', 'Poison Jab', 'Bulldoze', 'Rock Tomb', 'Flash Cannon', 'Hydro Pump', 'Thunder Wave']) {
    const m = moveByName[n];
    const ls = learners(m.mid).filter(s => !s.types.includes(m.type));
    out.push({ cat: 'learnsets', text: 'Name a non-' + m.type + ' Pokémon that can learn ' + n, hint: 'It can\'t be ' + m.type + '-type itself. ' + LEARN_HINT,
      ids: ls.map(sp), score: learnScore(m.mid, null) });
  }
  return out;
});

const MOVE_GROUPS = [
  ['a punching move', m => m.flags.punch, 'Moves like Fire Punch, Mach Punch, Drain Punch or Shadow Punch.'],
  ['a biting move', m => m.flags.bite, 'Moves like Bite, Crunch, Thunder Fang or Psychic Fangs.'],
  ['a sound-based move', m => m.flags.sound, 'Moves like Growl, Sing, Hyper Voice, Snore or Boomburst.'],
  ['a slicing move', m => m.flags.slicing, 'Moves like Cut, Slash, Leaf Blade, Night Slash or X-Scissor.'],
  ['a wind move', m => m.flags.wind, 'Moves like Gust, Twister, Hurricane, Air Cutter or Tailwind.'],
  ['a dance move', m => m.flags.dance, 'Moves like Swords Dance, Dragon Dance, Petal Dance or Quiver Dance.'],
  ['a pulse or aura move', m => m.flags.pulse, 'Moves like Water Pulse, Dark Pulse, Dragon Pulse or Aura Sphere.'],
  ['a ball or bomb move', m => m.flags.bullet, 'Moves like Shadow Ball, Sludge Bomb, Seed Bomb, Electro Ball or Bullet Seed.'],
  ['a powder or spore move', m => m.flags.powder, 'Moves like Sleep Powder, Stun Spore, Spore or Rage Powder.'],
  ['a priority move', m => m.priority > 0 && m.category !== 'Status', 'Damaging moves that go first, like Quick Attack, Aqua Jet or Sucker Punch.'],
  ['a one-hit KO move', m => m.ohko, 'Fissure, Guillotine, Horn Drill or Sheer Cold.'],
  ['a multi-hit move', m => !!m.multihit, 'Moves that hit 2–5 times, like Double Kick, Bullet Seed or Rock Blast.'],
  ['a recoil move', m => m.recoil, 'Moves that hurt the user, like Double-Edge, Brave Bird or Flare Blitz.'],
  ['an HP-draining move', m => m.drain, 'Moves that heal by the damage dealt, like Absorb, Giga Drain, Drain Punch or Leech Life.'],
  ['a healing move', m => m.heal && m.category === 'Status', 'Status moves that restore HP, like Recover, Roost, Soft-Boiled or Synthesis.'],
  ['an entry hazard', m => ['spikes', 'toxicspikes', 'stealthrock', 'stickyweb', 'gmaxsteelsurge'].includes(m.mid) || (m.sideCondition && /spikes|stealthrock|stickyweb/.test(m.sideCondition)), 'Spikes, Toxic Spikes, Stealth Rock or Sticky Web.'],
  ['a weather move', m => !!m.weather && m.category === 'Status', 'Sunny Day, Rain Dance, Sandstorm, Hail, Snowscape or Chilly Reception.'],
  ['a terrain move', m => !!m.terrain && m.category === 'Status', 'Electric, Grassy, Misty or Psychic Terrain.'],
  ['a pivoting move', m => m.selfSwitch === true || m.selfSwitch === 'shedtail' || m.mid === 'uturn' || m.mid === 'voltswitch' || m.mid === 'flipturn' || m.mid === 'partingshot' || m.mid === 'teleport', 'Moves that switch the user out, like U-turn, Volt Switch, Flip Turn or Parting Shot.'],
  ['a sleep-inducing move', m => m.status === 'slp' || (m.secondary && m.secondary.status === 'slp') || m.mid === 'yawn', 'Sing, Hypnosis, Sleep Powder, Spore, Yawn, Lovely Kiss and friends.'],
  ['a move that can burn', m => m.status === 'brn' || (m.secondaries || []).some(s => s.status === 'brn'), 'Will-O-Wisp, or attacks with a burn chance like Flamethrower or Scald.'],
  ['a move that can paralyze', m => m.status === 'par' || (m.secondaries || []).some(s => s.status === 'par'), 'Thunder Wave, Stun Spore, Glare, or attacks like Thunderbolt and Body Slam.'],
  ['a move that can freeze', m => (m.secondaries || []).some(s => s.status === 'frz'), 'Attacks with a freeze chance, like Ice Beam, Blizzard or Powder Snow.'],
  ['a move that can poison', m => m.status === 'psn' || m.status === 'tox' || (m.secondaries || []).some(s => s.status === 'psn' || s.status === 'tox'), 'Toxic, Poison Powder, or attacks like Sludge Bomb and Poison Jab.'],
  ['a move that can make the target flinch', m => (m.secondaries || []).some(s => s.volatileStatus === 'flinch'), 'Fake Out, Bite, Headbutt, Air Slash, Rock Slide, Iron Head…'],
  ['a move that can confuse', m => m.volatile === 'confusion' || (m.secondaries || []).some(s => s.volatileStatus === 'confusion'), 'Confuse Ray, Supersonic, Swagger, or attacks like Psybeam and Hurricane.'],
  ['a stat-raising move', m => m.category === 'Status' && m.boosts && m.target === 'self' && Object.values(m.boosts).some(v => v > 0), 'Self-boosting status moves like Swords Dance, Calm Mind, Agility or Growth.'],
  ['a stat-lowering status move', m => m.category === 'Status' && m.boosts && m.target !== 'self' && Object.values(m.boosts).some(v => v < 0), 'Moves like Growl, Leer, Tail Whip, Scary Face or Charm.'],
  ['a protecting move', m => m.flags && m.volatile && /protect|kingsshield|spikyshield|banefulbunker|obstruct|silktrap|burningbulwark|detect|endure/.test(m.volatile), 'Protect, Detect, King\'s Shield, Spiky Shield, Baneful Bunker…'],
  ['an OHKO or fixed-damage move', m => m.ohko || ['seismictoss', 'nightshade', 'dragonrage', 'sonicboom', 'superfang', 'endeavor', 'psywave', 'naturesmadness', 'ruination', 'finalgambit'].includes(m.mid), 'Sheer Cold, Seismic Toss, Night Shade, Super Fang, Dragon Rage, Endeavor…'],
  ['a two-turn move', m => m.flags.charge, 'Moves that charge or vanish first, like Solar Beam, Fly, Dig, Dive or Sky Attack.'],
  ['a contact move with 100+ power', m => m.flags.contact && m.power >= 100, 'Big physical contact moves like Close Combat, Double-Edge, Giga Impact or Flare Blitz.'],
  ['a special move with 100+ power', m => m.category === 'Special' && m.power >= 100, 'Moves like Fire Blast, Hydro Pump, Thunder, Hyper Beam or Draco Meteor.'],
];
family('learns-group', () => MOVE_GROUPS.map(([label, pred, hint]) => {
  const ms = D.moves.filter(pred);
  const set = new Set(); for (const m of ms) for (const s of learners(m.mid)) set.add(s);
  return { cat: 'learnsets', text: 'Name a Pokémon that can learn ' + label, hint: hint + ' ' + LEARN_HINT, ids: [...set].map(sp), score: pop };
}));

family('learns-type', () => TYPES.map(t => {
  const ms = D.moves.filter(m => m.type === t && m.category !== 'Status' && m.power > 0);
  const set = new Set(); for (const m of ms) for (const s of learners(m.mid)) set.add(s);
  const non = [...set].filter(s => !s.types.includes(t));
  return { cat: 'learnsets', text: 'Name a non-' + t + ' Pokémon that can learn a damaging ' + t + '-type move', hint: 'It can\'t be ' + t + '-type itself. ' + LEARN_HINT, ids: non.map(sp), score: pop };
}));

// ===================== MOVES (move answers) =====================
const mv = m => E.id('m:' + m.mid);
const ALLMOVES = D.moves.filter(m => m.isNonstandard !== 'LGPE' || true);
function moveSet(pred) { return ALLMOVES.filter(pred).map(mv); }

const MOVE_GROUPS_OF = [
  ['Mew', ['Mew']], ['the Kanto starters (any stage)', ['Venusaur', 'Charizard', 'Blastoise']], ['the Johto starters (any stage)', ['Meganium', 'Typhlosion', 'Feraligatr']],
  ['the Hoenn starters (any stage)', ['Sceptile', 'Blaziken', 'Swampert']], ['the Sinnoh starters (any stage)', ['Torterra', 'Infernape', 'Empoleon']],
  ['the Unova starters (any stage)', ['Serperior', 'Emboar', 'Samurott']], ['the Kalos starters (any stage)', ['Chesnaught', 'Delphox', 'Greninja']],
  ['the Alola starters (any stage)', ['Decidueye', 'Incineroar', 'Primarina']], ['the Galar starters (any stage)', ['Rillaboom', 'Cinderace', 'Inteleon']],
  ['the Paldea starters (any stage)', ['Meowscarada', 'Skeledirge', 'Quaquaval']], ['Eevee or any Eeveelution', ['Vaporeon', 'Jolteon', 'Flareon', 'Espeon', 'Umbreon', 'Leafeon', 'Glaceon', 'Sylveon']],
  ['a pseudo-legendary (Dragonite, Tyranitar, Salamence, Metagross, Garchomp, Hydreigon, Goodra, Kommo-o, Dragapult or Baxcalibur)', ['Dragonite', 'Tyranitar', 'Salamence', 'Metagross', 'Garchomp', 'Hydreigon', 'Goodra', 'Kommo-o', 'Dragapult', 'Baxcalibur']],
  ['Pikachu or Raichu', ['Raichu']], ['one of the legendary birds (Articuno, Zapdos, Moltres)', ['Articuno', 'Zapdos', 'Moltres']],
  ['one of the legendary beasts (Raikou, Entei, Suicune)', ['Raikou', 'Entei', 'Suicune']], ['Lugia or Ho-Oh', ['Lugia', 'Ho-Oh']],
  ['Groudon, Kyogre or Rayquaza', ['Groudon', 'Kyogre', 'Rayquaza']], ['Dialga, Palkia or Giratina', ['Dialga', 'Palkia', 'Giratina']],
  ['Mewtwo or Mew', ['Mewtwo', 'Mew']], ['Snorlax', ['Snorlax']], ['Gengar', ['Gengar']], ['Charizard', ['Charizard']], ['Lucario', ['Lucario']],
  ['Garchomp', ['Garchomp']], ['Dragonite', ['Dragonite']], ['Tyranitar', ['Tyranitar']], ['Clefable', ['Clefable']], ['Wigglytuff', ['Wigglytuff']],
  ['Blissey', ['Blissey']], ['Nidoking or Nidoqueen', ['Nidoking', 'Nidoqueen']], ['Machamp', ['Machamp']], ['Alakazam', ['Alakazam']], ['Gardevoir or Gallade', ['Gardevoir', 'Gallade']],
  ['Slowbro or Slowking', ['Slowbro', 'Slowking']], ['Rhyperior', ['Rhyperior']], ['Togekiss', ['Togekiss']], ['Arceus', ['Arceus']], ['Mewtwo', ['Mewtwo']],
  ['one of Ash\'s Kanto Pokémon (Pikachu, Bulbasaur, Charizard, Squirtle, Butterfree, Pidgeot)', ['Raichu', 'Venusaur', 'Charizard', 'Blastoise', 'Butterfree', 'Pidgeot']],
  ['Brock\'s Onix or Misty\'s Starmie', ['Steelix', 'Starmie']], ['Team Rocket\'s Meowth, Arbok or Weezing', ['Persian', 'Arbok', 'Weezing']],
  ['one of the Regis (Regirock, Regice, Registeel, Regigigas, Regieleki, Regidrago)', ['Regirock', 'Regice', 'Registeel', 'Regigigas', 'Regieleki', 'Regidrago']],
  ['one of the lake guardians (Uxie, Mesprit, Azelf)', ['Uxie', 'Mesprit', 'Azelf']], ['one of the Tapus', ['Tapu Koko', 'Tapu Lele', 'Tapu Bulu', 'Tapu Fini']],
  ['one of the Forces of Nature (Tornadus, Thundurus, Landorus)', ['Tornadus', 'Thundurus', 'Landorus']], ['one of the Swords of Justice', ['Cobalion', 'Terrakion', 'Virizion', 'Keldeo']],
  ['a Kanto fossil Pokémon (Omastar, Kabutops, Aerodactyl)', ['Omastar', 'Kabutops', 'Aerodactyl']], ['a Hitmon (Hitmonlee, Hitmonchan, Hitmontop)', ['Hitmonlee', 'Hitmonchan', 'Hitmontop']],
  ['Jigglypuff\'s family (Igglybuff, Jigglypuff, Wigglytuff)', ['Wigglytuff']], ['Kangaskhan or Tauros', ['Kangaskhan', 'Tauros']], ['Lapras or Gyarados', ['Lapras', 'Gyarados']],
  ['Zekrom, Reshiram or Kyurem', ['Zekrom', 'Reshiram', 'Kyurem']], ['Xerneas, Yveltal or Zygarde', ['Xerneas', 'Yveltal', 'Zygarde']], ['Solgaleo, Lunala or Necrozma', ['Solgaleo', 'Lunala', 'Necrozma']],
  ['Zacian, Zamazenta or Eternatus', ['Zacian', 'Zamazenta', 'Eternatus']], ['Koraidon or Miraidon', ['Koraidon', 'Miraidon']], ['a Ruinous Pokémon (Wo-Chien, Chien-Pao, Ting-Lu, Chi-Yu)', ['Wo-Chien', 'Chien-Pao', 'Ting-Lu', 'Chi-Yu']],
  ['Deoxys or Jirachi', ['Deoxys', 'Jirachi']], ['Celebi or Shaymin', ['Celebi', 'Shaymin']], ['Darkrai or Cresselia', ['Darkrai', 'Cresselia']], ['Latias or Latios', ['Latias', 'Latios']],
  ['Annihilape', ['Annihilape']], ['Sableye or Mawile', ['Sableye', 'Mawile']], ['Shiftry', ['Shiftry']], ['Mr. Mime or Jynx', ['Mr. Mime', 'Jynx']], ['Aggron or Steelix', ['Aggron', 'Steelix']],
  ['Golduck or Psyduck', ['Golduck']], ['Weavile', ['Weavile']], ['Infernape', ['Infernape']], ['Slaking', ['Slaking']], ['Golem or Onix', ['Golem', 'Onix']],
];
family('moveset', () => {
  const out = [];
  for (const [label, names] of MOVE_GROUPS_OF) {
    const ss = names.map(n => D.speciesByName[n]); if (ss.some(s => !s)) { console.warn('moveset: missing', names); continue; }
    const set = new Map(); // mid -> best bonus
    for (const s of ss) for (const [mid, codes] of s.learn) {
      const m = D.moveById[mid]; if (!m) continue;
      const arr = [...codes];
      let b = 0; if (s.types.includes(m.type) && m.category !== 'Status') b += 6; if (arr.some(c => /^\dL/.test(c))) b += 4; if (arr.every(c => /^\dS/.test(c))) b -= 6;
      if (m.signature) b += 4;
      set.set(mid, Math.max(set.get(mid) ?? -99, b));
    }
    const ids = [...set.keys()].map(mid => E.id('m:' + mid));
    const bonus = new Map([...set].map(([mid, b]) => [E.id('m:' + mid), b]));
    const single = names.length === 1 || /^Pikachu or Raichu|^Golduck or Psyduck|family/.test(label);
    out.push({ cat: 'learnsets', text: 'Name a move that ' + label + ' can learn', hint: (single ? '' : 'Any of them counts. ') + 'Any game, any method, including moves from pre-evolutions.',
      ids, score: i => pop(i) + bonus.get(i) });
  }
  return out;
});

family('move-type', () => {
  const out = [];
  const typeSets = [];
  for (const t of TYPES) typeSets.push([t]);
  for (let a = 0; a < TYPES.length; a++) for (let b = a + 1; b < TYPES.length; b++) typeSets.push([TYPES[a], TYPES[b]]);
  const tri = [['Fire', 'Water', 'Grass'], ['Fighting', 'Psychic', 'Dark'], ['Dragon', 'Fairy', 'Steel'], ['Ghost', 'Dark', 'Psychic'], ['Rock', 'Ground', 'Steel'], ['Ice', 'Electric', 'Flying'], ['Bug', 'Poison', 'Grass'], ['Fire', 'Electric', 'Ice']];
  for (const t of tri) typeSets.push(t);
  for (const ts of typeSets) {
    const set = new Set(ts);
    const ids = moveSet(m => set.has(m.type));
    if (ids.length < 200 || ids.length > 330) continue;
    out.push({ cat: 'moves', text: 'Name ' + an(ts.length === 1 ? ts[0] : ts.length === 2 ? ts[0] + '- or ' + ts[1] : ts[0] + '-, ' + ts[1] + '- or ' + ts[2]) + '-type move', hint: 'Any category: physical, special or status. Z-Moves and Max Moves don\'t count.', ids,
      // Normal pads these prompts out; players reach for the other type first
      score: i => pop(i) + (ts.length > 1 && ts.includes('Normal') && E.list[i].ref.type !== 'Normal' ? 7 : 0) });
  }
  return out;
});

family('move-se', () => {
  const out = [];
  for (const t of TYPES) {
    const good = TYPES.filter(a => mult(a, [t]) > 1);
    out.push({ cat: 'moves', text: 'Name an attacking move that\'s super effective against ' + t + '-types', hint: 'Damaging moves of ' + aOr(good) + ' type.', ids: moveSet(m => m.category !== 'Status' && good.includes(m.type)), score: pop });
    const bad = TYPES.filter(a => { const x = mult(a, [t]); return x < 1; });
    out.push({ cat: 'moves', text: 'Name an attacking move that ' + t + '-types resist or are immune to', hint: 'Damaging moves of ' + aOr(bad) + ' type.', ids: moveSet(m => m.category !== 'Status' && bad.includes(m.type)), score: pop });
  }
  for (const n of FAMOUS_TARGETS.slice(0, 60)) {
    const s = D.speciesByName[n]; const good = TYPES.filter(a => mult(a, s.types) > 1);
    out.push({ cat: 'moves', text: 'Name an attacking move that\'s super effective against ' + n, hint: n + ' is ' + s.types.join('/') + ', so you need a damaging ' + listOr(good) + '-type move.',
      ids: moveSet(m => m.category !== 'Status' && good.includes(m.type)), score: i => pop(i) + (mult(E.list[i].ref.type, s.types) === 4 ? 3 : 0) });
  }
  return out;
});

family('move-props', () => {
  const dmg = m => m.category !== 'Status';
  const P = (text, hint, pred, extra) => ({ cat: 'moves', text, hint, ids: moveSet(pred), score: extra ? i => pop(i) + extra(E.list[i].ref) : pop });
  return [
    P('Name a physical move', 'Damage based on Attack, like Earthquake or Close Combat.', m => m.category === 'Physical'),
    P('Name a special move', 'Damage based on Special Attack, like Flamethrower or Psychic.', m => m.category === 'Special'),
    P('Name a status move', 'Moves that deal no direct damage, like Protect, Toxic or Swords Dance.', m => m.category === 'Status'),
    P('Name a damaging move with 100 or more base power', 'Moves like Hyper Beam, Fire Blast, Close Combat or Draco Meteor.', m => dmg(m) && m.power >= 100, m => (m.power - 100) / 10),
    P('Name a damaging move with 80–95 base power', 'The workhorse range, like Thunderbolt (90), Flamethrower (90), Crunch (80) or Shadow Ball (80).', m => dmg(m) && m.power >= 80 && m.power <= 95),
    P('Name a damaging move with 60 base power or less', 'Small hits like Tackle, Ember, Quick Attack or Bite. Variable-power moves don\'t count.', m => dmg(m) && m.power > 1 && m.power <= 60),
    P('Name a move that makes contact', 'Physical touching moves like Tackle, Bite or Close Combat (plus a few special ones like Petal Dance).', m => m.flags.contact),
    P('Name a damaging move that doesn\'t make contact', 'Ranged attacks like Flamethrower, Earthquake, Rock Slide or Shadow Ball.', m => dmg(m) && !m.flags.contact),
    P('Name an attacking move with less than 100% accuracy', 'Moves that can miss, like Thunder, Fire Blast, Stone Edge or Hydro Pump.', m => dmg(m) && m.accuracy !== true && m.accuracy < 100),
    P('Name a damaging move with a chance of a side effect', 'Burn, freeze, paralysis, poison, flinch, confusion or a stat change — like Flamethrower or Iron Head.', m => dmg(m) && ((m.secondaries || []).length > 0)),
    P('Name a move with 10 PP or less', 'Usually the powerful stuff: Hyper Beam (5), Thunder (10), Recover (5)… current-gen PP.', m => m.pp <= 10),
    P('Name a move with 20 or more PP', 'Usually the basics: Tackle (35), Growl (40), Quick Attack (30)… current-gen PP.', m => m.pp >= 20),
    P('Name a move introduced in Generation 1 or 2', 'Red/Blue/Yellow or Gold/Silver/Crystal originals.', m => m.gen <= 2),
    P('Name a move introduced in Generation 3 or 4', 'Ruby/Sapphire through Diamond/Pearl/Platinum.', m => m.gen === 3 || m.gen === 4),
    P('Name a move introduced in Generations 5, 6 or 7', 'Black/White, X/Y or Sun/Moon era moves.', m => m.gen >= 5 && m.gen <= 7),
    P('Name a move introduced in Generations 6 through 9', 'X/Y onward — think Moonblast, Spirit Shackle, Dynamax Cannon, Tera Blast.', m => m.gen >= 6),
    P('Name a move with a one-word name', 'Like Surf, Psychic, Earthquake or Protect. Hyphenated names count as one word.', m => !/\s/.test(m.name)),
    P('Name a move with a two-word name', 'Like Ice Beam, Quick Attack or Shadow Ball.', m => m.name.split(/\s+/).length === 2),
    P('Name a move whose name includes a type (like Fire Punch or Ice Beam)', 'The move\'s name has Fire, Water, Grass, Electric, Ice, Fighting, Poison, Ground, Flying, Psychic, Bug, Rock, Ghost, Dragon, Dark, Steel, Fairy or Normal in it.', m => TYPES.some(t => new RegExp('\\b' + t + '\\b', 'i').test(m.name))),
    P('Name a move that hits more than one opponent', 'Spread moves like Earthquake, Surf, Rock Slide, Heat Wave or Discharge.', m => ['allAdjacentFoes', 'allAdjacent', 'all', 'foeSide'].includes(m.target) && m.category !== 'Status' || (m.category !== 'Status' && m.target === 'allAdjacentFoes')),
    P('Name a move that raises or lowers a stat', 'Either the user\'s or the target\'s — like Swords Dance, Growl, Close Combat or Ancient Power.', m => !!(m.boosts || m.selfBoost || (m.secondaries || []).some(s => s.boosts || (s.self && s.self.boosts)))),
    P('Name a move that was a TM in Scarlet & Violet', 'Any TM in Scarlet/Violet including The Teal Mask and The Indigo Disk.', m => D.species.some(s => (s.learn.get(m.mid) || new Set()).has('9M'))),
    P('Name a move that was a TM, TR or HM in Generation 8', 'Sword/Shield TMs or TRs, or Brilliant Diamond/Shining Pearl TMs.', m => D.species.some(s => (s.learn.get(m.mid) || new Set()).has('8M'))),
    P('Name a move that could be taught by TM, HM or Move Tutor in any game', 'If any game taught it by machine or tutor, it counts.', m => D.species.some(s => [...(s.learn.get(m.mid) || [])].some(c => /^\d[MT]/.test(c)))),
    P('Name a move only one evolutionary line can learn (a signature move)', 'Moves only one evolutionary family can learn, like Volt Tackle (the Pikachu family), Spacial Rend (Palkia) or Roar of Time (Dialga).', m => m.signature),
    P('Name a move that no longer exists in Scarlet & Violet', 'Moves cut from Generation 9 (or never brought back), like Hidden Power, Return, Pursuit or Signal Beam.', m => !D.species.some(s => [...(s.learn.get(m.mid) || [])].some(c => /^9/.test(c)))),
  ];
});

// ===================== STATS =====================
function statPrompt(text, hint, pred, extra) {
  return { cat: 'stats', text, hint, ids: FL.filter(pred).map(x => x.i), score: extra ? i => pop(i) + extra(FLi.get(i)) : pop };
}
family('stats', () => {
  const out = [];
  for (const k of Object.keys(STAT)) {
    for (const th of [80, 90, 100, 110, 120]) {
      out.push(statPrompt('Name a Pokémon with a base ' + STAT[k] + ' of ' + th + ' or higher', 'Base stat, not a level-100 stat. Megas and other forms count under their own names.',
        x => x.stats[k] >= th, x => Math.min(8, (x.stats[k] - th) / 10)));
    }
    for (const th of [30, 40, 45, 50, 60]) {
      out.push(statPrompt('Name a Pokémon with a base ' + STAT[k] + ' of ' + th + ' or lower', 'Base stat. Megas and other forms count under their own names.',
        x => x.stats[k] <= th, x => Math.min(8, (th - x.stats[k]) / 8)));
    }
    out.push(statPrompt('Name a Pokémon whose highest base stat is ' + STAT[k], 'Ties count if ' + STAT[k] + ' is tied for the top spot.',
      x => x.stats[k] >= Math.max(...Object.values(x.stats)), x => Math.min(6, (x.stats[k] - 80) / 15)));
  }
  for (const [lo, hi] of [[600, 9999], [580, 9999], [550, 9999], [500, 9999], [500, 599], [450, 549], [400, 499], [300, 399], [0, 349], [0, 399], [0, 300]]) {
    const txt = hi === 9999 ? lo + ' or more' : lo === 0 ? 'under ' + (hi + 1) : 'from ' + lo + ' to ' + hi;
    out.push(statPrompt('Name a Pokémon with a base stat total ' + txt, 'Add up all six base stats. Megas and other forms count under their own names.', x => x.bst >= lo && x.bst <= hi,
      x => hi === 9999 ? Math.min(8, (x.bst - lo) / 25) : lo === 0 ? Math.min(8, (hi - x.bst) / 25) : 0));
  }
  out.push(statPrompt('Name a Pokémon with higher Attack than Special Attack and a base Speed of 80+', 'Physical attackers that are reasonably fast.', x => x.stats.atk > x.stats.spa && x.stats.spe >= 80));
  out.push(statPrompt('Name a Pokémon with higher Special Attack than Attack and a base Speed of 80+', 'Special attackers that are reasonably fast.', x => x.stats.spa > x.stats.atk && x.stats.spe >= 80));
  out.push(statPrompt('Name a Pokémon with at least one base stat of exactly 100', 'Any of the six stats at exactly 100, like Mew (100 across the board).', x => Object.values(x.stats).includes(100)));
  out.push(statPrompt('Name a Pokémon with base Speed of 100 or more and a base stat total under 500', 'Fast but frail, like Electrode, Ninjask or Raichu.', x => x.stats.spe >= 100 && x.bst < 500));
  out.push(statPrompt('Name a Pokémon with base Defense and Special Defense both 90 or higher', 'Bulky on both sides.', x => x.stats.def >= 90 && x.stats.spd >= 90));
  out.push(statPrompt('Name a Pokémon with base Attack and Special Attack both 90 or higher', 'Mixed attackers.', x => x.stats.atk >= 90 && x.stats.spa >= 90));
  out.push(statPrompt('Name a Pokémon whose lowest base stat is Speed', 'Ties count if Speed is tied for the lowest.', x => x.stats.spe <= Math.min(...Object.values(x.stats))));
  // size
  for (const [lo, hi, txt, hint] of [[2.0, 999, 'is 2 m (6′7″) tall or taller', 'Pokédex height.'], [1.5, 999, 'is at least 1.5 m (4′11″) tall', 'Pokédex height.'],
    [0, 0.5, 'is 0.5 m (1′8″) tall or shorter', 'Pokédex height.'], [0, 0.4, 'is 0.4 m (1′4″) tall or shorter', 'Pokédex height — Pikachu is exactly 0.4 m.'], [0, 0.7, 'is 0.7 m (2′4″) tall or shorter', 'Pokédex height.']]) {
    out.push(statPrompt('Name a Pokémon that ' + txt, hint + ' Forms with their own height count under their own names.', x => x.height >= lo && x.height <= hi,
      x => lo > 0 ? Math.min(8, (x.height - lo) * 2) : Math.min(6, (hi - x.height) * 8)));
  }
  for (const [lo, hi, txt] of [[100, 99999, 'weighs 100 kg (220 lb) or more'], [80, 99999, 'weighs at least 80 kg (176 lb)'], [0, 5, 'weighs 5 kg (11 lb) or less'],
    [0, 10, 'weighs 10 kg (22 lb) or less'], [0, 2, 'weighs 2 kg (4.4 lb) or less'], [200, 99999, 'weighs 200 kg (441 lb) or more']]) {
    out.push(statPrompt('Name a Pokémon that ' + txt, 'Pokédex weight. Forms with their own weight count under their own names.', x => x.weight >= lo && x.weight <= hi,
      x => lo > 0 ? Math.min(8, Math.log2(x.weight / lo) * 3) : Math.min(6, (hi - x.weight) / hi * 6)));
  }
  return out;
});

// ===================== POKEDEX =====================
const spAll = D.species;
function dexPrompt(text, hint, pred, extra, tags) {
  return { cat: 'pokedex', text, hint, tags, ids: spAll.filter(pred).map(sp), score: extra ? i => pop(i) + extra(E.list[i].ref) : pop };
}
family('gens', () => {
  const out = [];
  for (let a = 1; a <= 9; a++) for (let b = a + 1; b <= 9; b++) {
    out.push(dexPrompt('Name a Pokémon introduced in Generation ' + a + ' (' + GEN_REGION[a] + ') or Generation ' + b + ' (' + GEN_REGION[b] + ')',
      'Species debut generation. Regional forms belong to their original species.', s => s.gen === a || s.gen === b, null, ['g' + a, 'g' + b]));
  }
  for (let a = 1; a <= 7; a++) out.push(dexPrompt('Name a Pokémon introduced in Generations ' + a + ' to ' + (a + 2), GEN_REGION[a] + ', ' + GEN_REGION[a + 1] + ' or ' + GEN_REGION[a + 2] + ' debuts.',
    s => s.gen >= a && s.gen <= a + 2, null, ['g' + a, 'g' + (a + 1), 'g' + (a + 2)]));
  out.push(dexPrompt('Name a Pokémon NOT from Generation 1', 'Anything that debuted after Red & Blue.', s => s.gen > 1, s => s.gen === 2 ? 4 : 0));
  return out;
});
family('dexnum', () => {
  const out = [];
  const R = (lo, hi) => out.push(dexPrompt('Name a Pokémon with a National Pokédex number from #' + lo + ' to #' + hi, 'National Dex numbers. Bulbasaur is #1, Pecharunt is #1025.', s => s.num >= lo && s.num <= hi, null, []));
  R(1, 200); R(100, 300); R(200, 400); R(300, 500); R(400, 600); R(500, 700); R(600, 800); R(700, 900); R(800, 1025); R(151, 386); R(387, 649);
  out.push(dexPrompt('Name a Pokémon with an even National Pokédex number', 'Bulbasaur is #1 (odd), Ivysaur is #2 (even).', s => s.num % 2 === 0));
  out.push(dexPrompt('Name a Pokémon with an odd National Pokédex number', 'Bulbasaur is #1 (odd), Ivysaur is #2 (even).', s => s.num % 2 === 1));
  out.push(dexPrompt('Name a Pokémon whose National Pokédex number is a multiple of 3', 'Venusaur #3, Charizard #6, Blastoise #9…', s => s.num % 3 === 0));
  out.push(dexPrompt('Name a Pokémon whose National Pokédex number is a multiple of 4', 'Charmander is #4, Wartortle is #8, Butterfree is #12.', s => s.num % 4 === 0));
  out.push(dexPrompt('Name a Pokémon whose National Pokédex number ends in 0 or 5', 'Like Caterpie (#10), Pikachu (#25) or Mewtwo (#150).', s => s.num % 5 === 0));
  for (const d of ['1', '2', '3', '4', '5', '6', '7', '8', '9']) out.push(dexPrompt('Name a Pokémon whose National Pokédex number contains the digit ' + d, 'Anywhere in the number — #' + d + ', #' + d + '5, #1' + d + '2…', s => String(s.num).includes(d)));
  out.push(dexPrompt('Name a Pokémon whose National Pokédex number has three digits', '#100 through #999.', s => s.num >= 100 && s.num <= 999, s => s.num < 252 ? 3 : 0));
  out.push(dexPrompt('Name a Pokémon whose National Pokédex number ends in 1, 2 or 3', 'Like Bulbasaur #1, Ivysaur #2, Mew #151.', s => [1, 2, 3].includes(s.num % 10)));
  out.push(dexPrompt('Name a Pokémon whose National Pokédex number ends in 7, 8 or 9', 'Like Squirtle #7, Wartortle #8, Blastoise #9.', s => [7, 8, 9].includes(s.num % 10)));
  return out;
});
const DEX_PROMPTS = [
  ['original-johto', 'the original Johto Pokédex (Gold, Silver & Crystal)', ['g2']], ['updated-johto', 'the HeartGold & SoulSilver Johto Pokédex', ['g2', 'g4']],
  ['hoenn', 'the Ruby, Sapphire & Emerald Hoenn Pokédex', ['g3']], ['updated-hoenn', 'the Omega Ruby & Alpha Sapphire Hoenn Pokédex', ['g3', 'g6']],
  ['extended-sinnoh', 'Platinum\'s Sinnoh Pokédex', ['g4']], ['updated-unova', 'the Black 2 & White 2 Unova Pokédex', ['g5']],
  ['kalos', 'the X & Y Kalos Pokédex (Central, Coastal or Mountain)', ['g6']], ['original-alola', 'the Sun & Moon Alola Pokédex', ['g7']],
  ['updated-alola', 'the Ultra Sun & Ultra Moon Alola Pokédex', ['g7']], ['galar', 'the Sword & Shield Galar Pokédex', ['g8']],
  ['isle-of-armor', 'the Isle of Armor Pokédex', ['g8']], ['crown-tundra', 'the Crown Tundra Pokédex', ['g8']], ['hisui', 'the Legends: Arceus Hisui Pokédex', ['g8', 'g4']],
  ['paldea', 'the Scarlet & Violet Paldea Pokédex', ['g9']], ['kitakami', 'the Kitakami Pokédex (The Teal Mask)', ['g9']], ['blueberry', 'the Blueberry Pokédex (The Indigo Disk)', ['g9']],
  ['lumiose-city', 'the Legends: Z-A Lumiose City Pokédex', ['g6', 'g9']], ['conquest-gallery', 'Pokémon Conquest (the spin-off with Nobunaga)', []],
];
family('regional-dex', () => DEX_PROMPTS.map(([key, label, tags]) => {
  let set;
  if (key === 'kalos') set = new Set([...D.dexMembers['kalos-central'], ...D.dexMembers['kalos-coastal'], ...D.dexMembers['kalos-mountain']]);
  else set = D.dexMembers[key];
  const native = tags.length ? +tags[0].slice(1) : 0;
  return dexPrompt('Name a Pokémon in ' + label, 'If it has an entry in that Pokédex, it counts.', s => set.has(s.num), s => (s.gen === native ? 6 : 0), tags);
}));
const WILD = [
  [['diamond', 'pearl'], 'Diamond or Pearl', ['g4']], [['platinum'], 'Platinum', ['g4']], [['heartgold', 'soulsilver'], 'HeartGold or SoulSilver', ['g2', 'g4']],
  [['black', 'white'], 'Black or White', ['g5']], [['black-2', 'white-2'], 'Black 2 or White 2', ['g5']], [['x', 'y'], 'X or Y', ['g6']],
  [['sun', 'moon'], 'Sun or Moon', ['g7']], [['ultra-sun', 'ultra-moon'], 'Ultra Sun or Ultra Moon', ['g7']], [['sword', 'shield'], 'Sword or Shield (base game)', ['g8']],
  [['the-isle-of-armor-sword', 'the-isle-of-armor-shield'], 'the Isle of Armor', ['g8']], [['the-crown-tundra-sword', 'the-crown-tundra-shield'], 'the Crown Tundra', ['g8']],
  [['red', 'blue', 'yellow', 'gold', 'silver', 'crystal'], 'a Game Boy game (Red, Blue, Yellow, Gold, Silver or Crystal)', ['g1', 'g2']],
  [['ruby', 'sapphire', 'emerald', 'firered', 'leafgreen'], 'a Game Boy Advance game (Ruby, Sapphire, Emerald, FireRed or LeafGreen)', ['g1', 'g3']],
];
// Static encounters the encounter tables miss
const WILD_EXTRA = { diamond: [487], pearl: [487], black: [555], white: [555] };
family('wild', () => WILD.map(([vs, label, tags]) => {
  const set = new Set(); for (const v of vs) for (const n of [...(D.wild[v] || []), ...(WILD_EXTRA[v] || [])]) set.add(n);
  const native = +tags[tags.length - 1].slice(1);
  return dexPrompt('Name a Pokémon you can encounter in ' + (/^(a |the )/.test(label) ? label : 'Pokémon ' + label), 'Caught in the wild, fished, or received as a gift or static encounter — no evolving, breeding or trading needed.',
    s => set.has(s.num), s => (s.gen === native ? 6 : 0), tags);
}));
family('evolution', () => {
  const P = dexPrompt;
  const out = [
    P('Name a Pokémon that evolves into something', 'Any Pokémon with a further evolution, like Charmander or Eevee.', s => s.evolves),
    P('Name a fully evolved Pokémon from a family that evolves', 'The last stage of its line — Charizard, Raichu, Gyarados… not Pokémon that never evolve.', s => !s.evolves && s.line > 1),
    P('Name a Pokémon that doesn\'t evolve at all', 'No pre-evolution and no evolution — like Lapras, Ditto or Tauros.', s => !s.evolves && !s.prevo),
    P('Name a Pokémon from a three-stage evolution family', 'Any stage counts: Bulbasaur, Ivysaur and Venusaur all work.', s => s.line === 3),
    P('Name a Pokémon from a two-stage evolution family', 'Any stage counts — like Growlithe or Arcanine.', s => s.line === 2),
    P('Name a Pokémon that evolves from something else', 'It must have a pre-evolution: Ivysaur, Raichu, Gyarados…', s => !!s.prevo),
    P('Name a first-stage Pokémon that can evolve', 'The start of a line that goes somewhere — Bulbasaur, Magikarp, Eevee…', s => !s.prevo && s.evolves),
    P('Name a Pokémon that evolves (or evolved) by level-up at level 30 or higher', 'Its own evolution or its pre-evolution\'s happened at Lv. 30+.', s => (s.evoLevel && s.evoLevel >= 30) || D.species.some(x => x.prevo === s.name && x.evoLevel >= 30)),
    P('Name a Pokémon that evolves (or evolved) by level-up before level 25', 'Its own evolution or its pre-evolution\'s happened below Lv. 25.', s => (s.evoLevel && s.evoLevel < 25) || D.species.some(x => x.prevo === s.name && x.evoLevel && x.evoLevel < 25)),
    P('Name a Pokémon whose evolution involves an item, stone, trade or friendship', 'Either evolving into it or out of it needs one of those, not just a level.', s => {
      const how = x => x.evoType && x.evoType !== 'level' || (!x.evoLevel && x.prevo);
      return (s.prevo && how(s)) || D.species.some(x => x.prevo === s.name && how(x));
    }),
  ];
  return out;
});
const EGG = ['Monster', 'Water 1', 'Bug', 'Flying', 'Field', 'Fairy', 'Grass', 'Human-Like', 'Water 3', 'Mineral', 'Amorphous', 'Water 2', 'Dragon', 'Undiscovered', 'Ditto'];
family('egg', () => {
  const out = [];
  out.push(dexPrompt('Name a Pokémon in the Field Egg Group', 'Egg Groups decide who can breed together. Field is the biggest one.', s => s.eggGroups.includes('Field')));
  for (let a = 0; a < EGG.length; a++) for (let b = a + 1; b < EGG.length; b++) {
    const A = EGG[a], B = EGG[b]; if (A === 'Ditto' || B === 'Ditto' || A === 'Field' || B === 'Field') continue;
    out.push(dexPrompt('Name a Pokémon in the ' + A + ' or ' + B + ' Egg Group', B === 'Undiscovered' || A === 'Undiscovered' ? 'Undiscovered = can\'t breed: most legendaries and baby Pokémon.' : 'Either Egg Group counts.', s => s.eggGroups.includes(A) || s.eggGroups.includes(B)));
  }
  out.push(dexPrompt('Name a Pokémon that can\'t breed (Undiscovered Egg Group) or is genderless', 'Legendaries, babies, Magnemite, Staryu…', s => s.eggGroups.includes('Undiscovered') || s.gender === 'N'));
  out.push(dexPrompt('Name a Pokémon that belongs to two Egg Groups', 'Like Charmander (Monster and Dragon).', s => s.eggGroups.length === 2));
  return out;
});
const COLORS = ['Red', 'Blue', 'Yellow', 'Green', 'Black', 'Brown', 'Purple', 'Gray', 'White', 'Pink'];
family('color', () => {
  const out = [];
  for (let a = 0; a < COLORS.length; a++) for (let b = a + 1; b < COLORS.length; b++) {
    out.push(dexPrompt('Name a Pokémon the Pokédex lists as ' + COLORS[a] + ' or ' + COLORS[b], 'Each species has one official Pokédex color (the search-by-color category). Pikachu is Yellow, Charizard is Red.',
      s => s.color === COLORS[a] || s.color === COLORS[b]));
  }
  return out;
});
const SHAPES = { quadruped: 'four-legged', upright: 'upright, two-legged with a tail', humanoid: 'humanoid (two legs, no tail)', wings: 'winged (a single pair of wings)', 'bug-wings': 'insect with wings', armor: 'insect-like (no wings)', ball: 'round, head-only', squiggle: 'serpent-like', fish: 'finned (fish-like)', arms: 'head-and-arms', legs: 'head-and-legs', tentacles: 'tentacled', heads: 'multi-headed', blob: 'blob-shaped' };
family('shape', () => {
  const out = [];
  const keys = Object.keys(SHAPES);
  for (let a = 0; a < keys.length; a++) for (let b = a + 1; b < keys.length; b++) {
    out.push(dexPrompt('Name a Pokémon whose Pokédex body shape is ' + SHAPES[keys[a]] + ' or ' + SHAPES[keys[b]], 'The official Pokédex body-shape categories (search by shape).', s => s.shape === keys[a] || s.shape === keys[b]));
  }
  return out;
});
family('misc-dex', () => [
  dexPrompt('Name a Legendary, Mythical, Ultra Beast or Paradox Pokémon — or any Pokémon that can Mega Evolve', 'Mega-capable means a Mega Evolution exists in any game, including Legends: Z-A.',
    s => s.legendary || s.mythical || s.tags.includes('Ultra Beast') || s.tags.includes('Paradox') || D.forms.some(f => f.mega && f.base.normalize('NFC') === s.name)),
  dexPrompt('Name a Pokémon with a visible difference between males and females', 'Like Pikachu\'s heart-shaped tail tip or Hippowdon\'s colors.', s => s.hasGenderDiff),
  dexPrompt('Name a Pokémon with a catch rate of 45 or lower', 'The hard-to-catch ones: starters, pseudo-legendaries, legendaries and most big final evolutions.', s => s.capture > 0 && s.capture <= 45),
  dexPrompt('Name a Pokémon with a catch rate of 190 or higher', 'The easy ones: Pidgey, Rattata, Caterpie, Magikarp (255)…', s => s.capture >= 190, s => (s.capture - 190) / 13),
]);

// ===================== NAMES =====================
const nm = s => (E.list[sp(s)].n).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const letters = s => nm(s).replace(/[^a-z]/g, '');
family('names', () => {
  const out = [];
  const N = (text, hint, pred) => out.push({ cat: 'names', text, hint, ids: spAll.filter(pred).map(sp), score: pop });
  for (const c of 'abcdefghijklmnopqrstuvwxyz') {
    N('Name a Pokémon with the letter ' + c.toUpperCase() + ' in its name', 'Anywhere in the species name.', s => letters(s).includes(c));
    N('Name a Pokémon with no letter ' + c.toUpperCase() + ' in its name', 'Species names only.', s => !letters(s).includes(c));
  }
  const starts = ['ABC', 'DEF', 'GHI', 'JKL', 'MNO', 'PQR', 'STU', 'VWXYZ', 'AEIOU', 'SC', 'BP', 'CK', 'TG', 'MD', 'LR', 'FH', 'SP', 'ST', 'GR', 'CH', 'MA', 'DR', 'BR', 'CR', 'PR', 'SH'];
  for (const g of starts) {
    if (g.length <= 2 && /^[A-Z]{2}$/.test(g) && ['SP', 'ST', 'GR', 'CH', 'MA', 'DR', 'BR', 'CR', 'PR', 'SH'].includes(g)) {
      N('Name a Pokémon whose name starts with "' + g[0] + g[1].toLowerCase() + '" or contains it', 'Like "' + g[0] + g[1].toLowerCase() + '" anywhere in the name.', s => letters(s).includes(g.toLowerCase()));
      continue;
    }
    const set = new Set(g.toLowerCase());
    N('Name a Pokémon whose name starts with ' + listOr([...g]), g === 'AEIOU' ? 'Any vowel to start.' : 'First letter of the species name.', s => set.has(letters(s)[0]));
  }
  for (const v of ['a', 'e', 'i', 'o', 'u', 'y', 'n', 'r', 's', 'l', 't', 'x', 'k', 'p', 'm', 'h', 'd', 'g', 'b', 'c']) {
    N('Name a Pokémon whose name ends with the letter ' + v.toUpperCase(), 'Last letter of the species name.', s => letters(s).slice(-1) === v);
  }
  N('Name a Pokémon whose name ends in a vowel (A, E, I, O, U or Y)', 'Last letter of the species name.', s => /[aeiouy]$/.test(letters(s)));
  N('Name a Pokémon whose name ends in a consonant', 'Last letter of the species name (Y counts as a vowel here).', s => !/[aeiouy]$/.test(letters(s)));
  for (const L of [4, 5, 6, 7, 8, 9, 10]) N('Name a Pokémon with exactly ' + L + ' letters in its name', 'Count letters only — ignore spaces, dots, dashes and apostrophes.', s => letters(s).length === L);
  N('Name a Pokémon with 5 letters or fewer in its name', 'Count letters only.', s => letters(s).length <= 5);
  N('Name a Pokémon with 9 or more letters in its name', 'Count letters only.', s => letters(s).length >= 9);
  N('Name a Pokémon with a double letter in its name', 'Two identical letters side by side, like Oddish, Jigglypuff or Seel.', s => /(.)\1/.test(letters(s)));
  N('Name a Pokémon whose name has three or more vowels', 'A, E, I, O and U only (not Y).', s => (letters(s).match(/[aeiou]/g) || []).length >= 3);
  N('Name a Pokémon whose name has only one or two vowels', 'A, E, I, O and U only (not Y).', s => (letters(s).match(/[aeiou]/g) || []).length <= 2);
  N('Name a Pokémon whose name starts and ends with a consonant', 'Y counts as a vowel here.', s => /^[^aeiouy].*[^aeiouy]$/.test(letters(s)));
  for (const bg of ['an', 'ar', 'er', 'in', 'on', 'or', 'ra', 'ro', 'le', 'al', 'el', 'ee', 'oo', 'ch', 'sh', 'th', 'ck', 'ng', 'ow', 'ou', 'ea', 'ai', 'ie', 'li', 'lo', 'ta', 'to', 'ti', 'ma', 'mo', 'na', 'no', 'ri', 'ca', 'co', 'pa', 'po', 'sa', 'se', 'ba', 'bo', 'ga', 'go', 'da', 'do', 'ku', 'ka', 'ki', 'ze']) {
    N('Name a Pokémon with "' + bg + '" in its name', 'Those two letters together, anywhere in the species name.', s => letters(s).includes(bg));
  }
  return out;
});

// ===================== ABILITIES =====================
const ab = a => E.id('a:' + a.aid);
family('abilities', () => {
  const out = [];
  const A = (text, hint, pred, extra) => out.push({ cat: 'abilities', text, hint, ids: D.abilities.filter(pred).map(ab), score: extra ? i => pop(i) + extra(E.list[i].ref) : pop });
  A('Name an Ability', 'Any Ability from any generation — Blaze, Intimidate, Levitate…', () => true);
  A('Name an Ability that isn\'t from Generation 3', 'Abilities debuted in Ruby & Sapphire — so anything from Gen 4 onward.', a => a.gen !== 3);
  A('Name an Ability introduced in Generations 3 to 5', 'Ruby/Sapphire through Black/White.', a => a.gen >= 3 && a.gen <= 5);
  A('Name an Ability introduced in Generation 4 or later', 'Diamond/Pearl onward.', a => a.gen >= 4);
  A('Name an Ability with a one-word name', 'Like Levitate, Intimidate, Pressure or Overgrow.', a => !/\s/.test(a.name));
  A('Name an Ability with a two-word name', 'Like Swift Swim, Flash Fire or Huge Power.', a => a.name.split(' ').length === 2);
  A('Name an Ability that at least three Pokémon species can have', 'Common Abilities shared across families, counting hidden Abilities.', a => a.holders >= 3, a => Math.min(8, a.holders / 6));
  A('Name an Ability whose name starts with a letter from A to M', 'Like Blaze, Intimidate, Levitate…', a => /^[A-M]/i.test(a.name));
  A('Name an Ability whose name starts with a letter from N to Z', 'Like Overgrow, Pressure, Static, Torrent…', a => /^[N-Z]/i.test(a.name));
  return out;
});
family('ability-holders', () => {
  const groups = [
    ['an Ability that powers up a move type when its HP is low (Blaze, Torrent, Overgrow, Swarm) or one of the classic starter Abilities', ['Blaze', 'Torrent', 'Overgrow', 'Swarm']],
    ['Intimidate, Keen Eye, Run Away or Pickup', ['Intimidate', 'Keen Eye', 'Run Away', 'Pickup']], ['a weather Ability (sets or uses sun, rain, sand or snow)', ['Drought', 'Drizzle', 'Sand Stream', 'Snow Warning', 'Chlorophyll', 'Swift Swim', 'Sand Rush', 'Slush Rush', 'Solar Power', 'Rain Dish', 'Ice Body', 'Sand Veil', 'Snow Cloak', 'Dry Skin', 'Hydration', 'Leaf Guard', 'Sand Force', 'Forecast', 'Flower Gift', 'Orichalcum Pulse', 'Protosynthesis', 'Harvest', 'Ice Face']],
    ['an Ability that blocks or absorbs a move type (Levitate, Flash Fire, Water Absorb, Volt Absorb, Lightning Rod, Storm Drain, Sap Sipper, Motor Drive…)', ['Levitate', 'Flash Fire', 'Water Absorb', 'Volt Absorb', 'Lightning Rod', 'Storm Drain', 'Sap Sipper', 'Motor Drive', 'Dry Skin', 'Earth Eater', 'Well-Baked Body', 'Wind Rider', 'Thick Fat', 'Heatproof', 'Water Bubble', 'Purifying Salt']],
    ['an Ability that inflicts a status on contact (Static, Flame Body, Poison Point, Effect Spore, Cute Charm)', ['Static', 'Flame Body', 'Poison Point', 'Effect Spore', 'Cute Charm', 'Poison Touch']],
    ['an Ability that boosts attacking power (Huge Power, Guts, Technician, Sheer Force, Adaptability, Hustle, Iron Fist, Strong Jaw, Tough Claws…)', ['Huge Power', 'Pure Power', 'Guts', 'Technician', 'Sheer Force', 'Adaptability', 'Hustle', 'Iron Fist', 'Strong Jaw', 'Tough Claws', 'Reckless', 'Sniper', 'Tinted Lens', 'Mega Launcher', 'Sharpness', 'Punk Rock', 'Rivalry', 'Analytic', 'Moxie', 'Toxic Boost', 'Flare Boost', 'Steelworker', 'Transistor', "Dragon's Maw", 'Rocky Payload', 'Water Bubble', 'Gorilla Tactics', 'Supreme Overlord', 'Pixilate', 'Aerilate', 'Refrigerate', 'Galvanize', 'Normalize']],
    ['a defensive Ability (Sturdy, Multiscale, Thick Fat, Filter, Solid Rock, Fur Coat, Marvel Scale, Shell Armor, Battle Armor…)', ['Sturdy', 'Multiscale', 'Thick Fat', 'Filter', 'Solid Rock', 'Fur Coat', 'Marvel Scale', 'Shell Armor', 'Battle Armor', 'Prism Armor', 'Shadow Shield', 'Ice Scales', 'Fluffy', 'Heatproof', 'Wonder Guard', 'Magic Guard', 'Regenerator', 'Natural Cure', 'Unaware', 'Clear Body', 'White Smoke', 'Full Metal Body', 'Hyper Cutter', 'Big Pecks', 'Keen Eye', 'Insomnia', 'Vital Spirit', 'Limber', 'Immunity', 'Own Tempo', 'Oblivious', 'Water Veil', 'Magma Armor', 'Leaf Guard', 'Inner Focus']],
  ];
  return groups.map(([label, names]) => {
    const set = new Set(names);
    return { cat: 'abilities', text: 'Name a Pokémon that can have ' + label, hint: 'Hidden Abilities count. Megas and forms count under their own names.', ids: FL.filter(x => x.abilities.some(a => set.has(a))).map(x => x.i), score: pop };
  });
});

module.exports = { families, mult, FL, FAMOUS_TARGETS, learnScore, learners, moveByName, listOr, LEARN_HINT };
