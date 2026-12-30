// What the player reads. The families write each prompt's rule out in full, with examples; this file
// turns that into the text and the hint shown in the game:
//   - never name something that is an answer to the prompt, in the text or in the hint
//   - a hint settles what counts (forms, ties, games). It gives no examples and doesn't work out
//     the types, stats or moves the player is being asked to think of
// build.js fails if a hint has no rule here, or if any prompt names one of its own answers.
const E = require('./entities');
const D = require('./data');

const LEARN = 'Any game and any method. Moves from before it evolved count too.';
const FORMS = 'Megas and other forms count under their own names.';
const TYPING = 'Go by typing alone and ignore Abilities.';

// ---------- text ----------
const typesOf = name => { const s = D.speciesByName[name.normalize('NFC')]; return s && s.types; };
const article = w => (/^[AEIOU]/.test(w) ? 'an ' : 'a ') + w;
function wordText(c) {
  let t = c.text, m;
  const isAnswer = name => c.ids.some(i => E.list[i].n === name);
  // a Pokémon that would be its own answer is replaced by its typing
  if ((m = t.match(/^(Name a Pokémon with a type that's super effective against )(.+)$/)) && isAnswer(m[2])) return m[1] + article(typesOf(m[2]).join('/')) + ' Pokémon';
  if ((m = t.match(/^Name a Pokémon that (.+)'s (\S+)\/(\S+) typing hits super effectively$/)) && isAnswer(m[1])) return 'Name a Pokémon weak to ' + m[2] + ' or ' + m[3] + ' attacks';
  if ((m = t.match(/^(Name a Pokémon that resists \(or is immune to\) both )of (.+)'s types$/)) && isAnswer(m[2])) return m[1] + typesOf(m[2]).join(' and ') + ' attacks';
  return (RENAME[t] || t)
    .replace(/^(Name a Pokémon weak to .+ attacks) \(.+'s types?\)$/, '$1')
    .replace(/^(Name a move that one of the final-stage .+-type starters) \(.+\) can learn$/, '$1 can learn')
    .replace(/ \([^()]*…\)/g, '')              // lists of examples
    .replace('the Legends: Arceus Hisui Pokédex', 'the Hisui Pokédex')
    .replace(/a Poké Ball/g, 'a type of ball');
}
const RENAME = {
  'Name a move that ends in an attack word: Punch, Kick, Beam, Blast, Claw, Fang, Slash, Ball, Wave, Pulse…': 'Name a move whose last word is an attack word, like Punch, Beam or Claw',
  'Name a Pokémon that can learn a move that traps the target (Wrap, Bind, Fire Spin, Whirlpool, Sand Tomb, Infestation…)': 'Name a Pokémon that can learn a move that traps the target and hurts it every turn',
  'Name a move whose name includes a type (like Fire Punch or Ice Beam)': 'Name a move whose name includes a type',
};

// ---------- hints: the first rule that matches the family's wording ----------
const HINTS = [
  // a stretch of generations plus one more thing (lib/families10.js)
  [/introduced in Generations? .*that can learn/, 'Any game and any method. The generation is the one the Pokémon first appeared in.'],
  [/introduced in Generations? .*(weak to|resists)/, 'Go by typing alone. The generation is the one it first appeared in.'],
  [/introduced in Generations? .*(with a (base|higher|catch)|tall$|weighs)/, t => (/catch/.test(t) ? 'The lower the rate, the harder the catch.' : /tall|weighs/.test(t) ? 'As listed in the Pokédex.' : /total/.test(t) ? 'All six base stats added up.' : /than/.test(t) ? 'Ties don\'t count.' : 'Base stats, not stats at level 100.') + ' Regional forms don\'t count here.'],
  [/^Name a (dual|single)-type Pokémon introduced/, t => (/dual/.test(t) ? 'Exactly two types.' : 'Exactly one type.') + ' Go by when the species first appeared.'],
  [/introduced in Generations? .*isn't legendary/, 'Ultra Beasts and Paradox Pokémon don\'t count either.'],
  [/introduced in Generations? .*evolves or has evolved/, 'The rest of its line can be from any generation.'],
  // prompts with a catch of their own
  [/^Name a signature/, 'A whole evolution line can share it.'],
  [/^Name a Pokémon that isn't legendary/, 'Ultra Beasts and Paradox Pokémon don\'t count either. ' + FORMS],
  [/only one possible Ability/, 'Megas don\'t count. Other forms count under their own names.'],
  [/defensive Ability/, 'It helps the Pokémon take a hit. Hidden Abilities count.'],
  [/shares one typing/, 'It has to be part of a line that evolves.'],
  [/^Name a battle item/, 'Something a Pokémon holds for its effect. Evolution items don\'t count.'],
  [/^Name a held item or a (medicine|type of ball|Z-Crystal|key item)|^Name a held item, a/, 'Berries, Mega Stones, Plates and Gems don\'t count as held items.'],
  [/^Name a held item or a Berry/, 'No Mega Stones, Z-Crystals, Plates or Gems.'],
  [/^Name a held item or a Mega Stone/, 'No Berries.'],
  [/^Name a key item or story item/, 'Old games count too.'],
  // matchups
  [/super effective(ly|)( against|$)|resist|weak to|weakness|immun|takes quarter damage/, t => /^Name an attacking move/.test(t) ? 'It has to deal damage.' : TYPING],
  // learning moves
  [/^Name a non-\w+ Pokémon that can learn/, LEARN],
  [/^Name a Pokémon that can learn both/, 'It needs both. ' + LEARN],
  [/^Name a Pokémon that can learn .*-type attack$/, 'It needs all three. ' + LEARN],
  [/^Name a Pokémon that can learn/, LEARN],
  [/^Name a Pokémon that learns a damaging/, 'The Pokémon itself can be any type.'],
  [/^Name a Pokémon that learns/, 'Any game counts.'],
  [/^Name a move that a Pokémon can only learn/, 'In every game it has appeared in.'],
  [/^Name a move that .* learns by leveling up$/, 'In any game. The move can be any type.'],
  [/^Name a move that .* can learn$/, t => /10 or fewer|at least 100/.test(t) ? 'Counted across every game.' : 'Any game and any method.'],
  // moves
  [/-type move$/, 'Attacks and status moves both count. No Z-Moves or Max Moves.'],
  [/^Name a physical move$/, 'It runs on Attack.'],
  [/^Name a special move$/, 'It runs on Special Attack.'],
  [/^Name a status move$/, 'It does no direct damage.'],
  [/makes contact$/, 'The user has to touch the target.'],
  [/doesn't make contact$/, 'The user never touches the target.'],
  [/side effect$/, 'Something can happen on top of the damage.'],
  [/PP( or less)?$/, 'Current PP, before any PP Ups.'],
  [/^Name a contact move/, 'The user has to touch the target.'],
  [/^Name a move that skips/, 'It has no accuracy number at all.'],
  [/^Name a (physical|special|damaging) move that isn't/, 'It has to deal damage.'],
  [/^Name a (damaging|physical|status or special|) ?move introduced/, 'Go by the games it first appeared in.'],
  [/^Name a move with a one-word name/, 'A hyphenated name is one word.'],
  [/^Name an? (move|item|Ability) with a two-word name/, 'Exactly two words.'],
  [/^Name a move that was a TM in/, 'The DLC counts.'],
  [/^Name a move that was a TM, TR/, 'Any game from that generation.'],
  [/TM, HM or Move Tutor/, 'One game is enough.'],
  [/base power/, 'Moves whose power changes don\'t count.'],
  [/exactly 100% accuracy/, 'Moves that can\'t miss have no accuracy, so they don\'t count.'],
  [/never misses/, 'Accuracy as listed in the games.'],
  [/^Name a move whose last word/, 'Plenty of last words count.'],
  [/^Name a punching/, 'Any one of those groups.'],
  [/^Name a move that raises or lowers/, 'A small chance is enough.'],
  [/^Name a move with .* letters? in its name$/, t => /\d/.test(t) ? 'Letters only: skip spaces and hyphens.' : 'Anywhere in the name.'],
  [/^Name a move with the letter/, 'Anywhere in the name.'],
  [/^Name a move whose name ends/, 'Y counts as a vowel.'],
  [/^Name a move that starts with/, 'No Z-Moves or Max Moves.'],
  // types
  [/^Name a single-type/, 'Exactly one type.'],
  [/^Name a dual-type/, 'Exactly two types.'],
  [/-type Pokémon introduced/, 'One of its types is enough. Go by when the species first appeared.'],
  [/-type Pokémon$/, 'One of its types is enough. ' + FORMS],
  [/rare type combination/, 'Single types can be rare too. ' + FORMS],
  // stats and size
  [/(highest|lowest) base stat/, 'Ties count.'],
  [/higher base .* than|beats both/, 'Ties don\'t count.'],
  [/ and .* both \d+ or higher/, 'It needs both. ' + FORMS],
  [/ or base .* of \d+\+/, 'Either one is enough. ' + FORMS],
  [/base stat total|base (HP|Attack|Defense|Special|Speed)|base stat/, t => /total/.test(t) ? 'All six base stats added up. ' + FORMS : 'Base stats, not stats at level 100. ' + FORMS],
  [/tall|weighs|taller/, 'As listed in the Pokédex. ' + FORMS],
  // Pokédex
  [/^Name an older Pokémon/, 'New Pokémon from that generation don\'t count.'],
  [/^Name a Pokémon in .*(Pokédex|Conquest)/, 'Being listed is enough.'],
  [/encounter in/, 'Wild, gift or one-time encounters. No evolving, breeding or trading.'],
  [/Egg Group/, t => /two Egg Groups/.test(t) ? 'Most Pokémon only have one.' : 'One matching group is enough.'],
  [/lists as/, 'Go by its official Pokédex color.'],
  [/body shape/, 'Go by the Pokédex\'s own shape categories.'],
  [/catch rate/, t => /lower/.test(t) ? 'The lower the rate, the harder the catch.' : 'The higher the rate, the easier the catch.'],
  [/National Pokédex number/, 'The National Pokédex, not a regional one.'],
  [/Pokédex category/, 'The short label on its Pokédex page.'],
  [/^Name a Pokémon introduced .* evolves from|can still evolve/, 'The other stage can be from any generation.'],
  [/^Name a fully evolved Pokémon introduced/, 'Pokémon that never evolve count too.'],
  [/^Name a Pokémon introduced/, 'Go by when the species first appeared.'],
  [/^Name a fully evolved Pokémon from/, 'The last stage of its line.'],
  [/evolves \(or evolved\)|whose evolution involves/, 'Evolving into it or out of it both count.'],
  [/-stage evolution family/, 'Any stage counts.'],
  [/evolves into something|first-stage/, 'It isn\'t done evolving.'],
  [/evolves from something else/, 'It has an earlier stage, babies included.'],
  [/doesn't evolve at all/, 'Nothing before it and nothing after it.'],
  [/evolution (line|family)/, 'Any member of the family counts.'],
  [/^Name a legendary, Mythical/, 'Starters and pseudo-legendaries count at every stage.'],
  [/genderless/, 'Go by what the games allow.'],
  // names
  [/^Name a Pokémon with no letter/, 'Species names only.'],
  [/whose first letter matches its type/, 'Either type of a dual-type Pokémon works.'],
  [/double letter/, 'The same letter twice in a row.'],
  [/letters? .*in its name$|^Name a Pokémon with "/, t => /\d/.test(t) ? 'Letters only: skip spaces and symbols.' : 'Anywhere in the name.'],
  [/vowel/, t => /or Y\)/.test(t) ? 'Go by the last letter.' : 'Y doesn\'t count as a vowel here.'],
  [/consonant/, 'Y counts as a vowel here.'],
  [/^Name a Pokémon whose name (starts|ends)/, 'Species names only.'],
  [/^Name a Pokémon, move, Ability or item/, 'Any one of the four counts.'],
  [/^Name a place or character/, 'Go by the full name. No numbered routes.'],
  // Abilities
  [/^Name a Pokémon that can have/, 'Hidden Abilities count.'],
  [/three possible Abilities/, 'All three have to be different.'],
  [/^Name an Ability that a Pokémon from/, 'Regional forms of older Pokémon don\'t count.'],
  [/^Name an Ability that a/, 'Hidden Abilities count.'],
  [/^Name an Ability (that isn't|introduced)/, 'Go by the games it first appeared in.'],
  [/^Name an Ability with the letter/, 'Anywhere in the name.'],
  [/^Name an Ability$/, 'Any generation.'],
  // items, places and people
  [/^Name an item you can buy/, 'Any shop in any game.'],
  [/^Name an item from the/, 'If it goes in the Bag, it counts.'],
  [/^Name an item that starts/, 'Anything from the Bag.'],
  [/only useful outside of battle/, 'Nothing you\'d use or hold in a fight.'],
  [/made for one type/, 'It does nothing for anyone else.'],
  [/^Name an? (Berry|Mega Stone|key item|medicine)/, 'Any game counts.'],
  [/^Name a (cave|place from any)/, 'Any region counts.'],
  [/^Name a place that isn't/, 'Any region counts.'],
  [/^Name a place in/, 'Any game set there.'],
  [/^Name a human character/, 'They need a name of their own.'],
  [/^Name a (game )?character/, 'Main series and spin-offs both count.'],
  [/city, town or village$/, 'Any region and any game.'],
  [/^Name a villain|^Name a Gym Leader, an/, 'From any game, or the anime version of them.'],
  [/^Name a Gym Leader/, 'From any game, or the anime version of them.'],
];
function wordHint(c, text) {
  const rule = HINTS.find(([re]) => re.test(text));
  if (!rule) throw new Error('no hint rule in lib/wording.js for: ' + text);
  return typeof rule[1] === 'function' ? rule[1](text) : rule[1];
}

// ---------- check ----------
// Words that are also the name of an answer but mean the type, the kind of item or the world itself.
const PLAIN = new Set(['Psychic', 'Berry', 'Pokémon']);
const named = new Map();
E.list.forEach((e, i) => { for (const n of [e.n, ...e.al]) { if (!named.has(n)) named.set(n, []); named.get(n).push(i); } });
const NAMES = new RegExp('(?<![\\p{L}\\d])(' + [...named.keys()].sort((a, b) => b.length - a.length).map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?![\\p{L}\\d])', 'gu');
function leaks(text, hint, ids) {
  const mine = new Set(ids);
  const found = [...(text + '\n' + hint).matchAll(NAMES)].map(m => m[1]).filter(n => !PLAIN.has(n) && named.get(n).some(i => mine.has(i)));
  // a hint names no Pokémon at all, answer or not
  for (const [, n] of hint.matchAll(NAMES)) if (named.get(n).some(i => 'pf'.includes(E.list[i].k))) found.push(n);
  return [...new Set(found)];
}

module.exports = function word(c) {
  const text = wordText(c), hint = wordHint(c, text), bad = leaks(text, hint, c.ids);
  if (bad.length) throw new Error('"' + text + '" / "' + hint + '" names an answer: ' + bad.join(', '));
  return { text, hint };
};
