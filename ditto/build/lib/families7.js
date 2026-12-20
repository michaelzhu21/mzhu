// Seventh batch: one-Ability Pokémon, families with Megas, Gigantamax or regional forms,
// animal Pokédex categories, rare letters, balanced and mirrored stats, and level-up
// moves of starters, legendaries and Ultra Beasts or Paradox Pokémon.
const D = require('./data');
const E = require('./entities');
const { families, FL } = require('./families');

const Dex = D.Dex;
const pop = i => E.list[i].pop;
const sp = s => E.id('p:' + s.sid);
const mvI = mid => E.id('m:' + mid);
const fam = (name, fn) => families.push({ name, fn });

// ---------- only one possible Ability ----------
fam('one-ability', () => [{
  cat: 'abilities', text: 'Name a Pokémon that has only one possible Ability (no second Ability, no Hidden Ability)',
  hint: 'Gengar (Cursed Body), Mew (Synchronize), Shedinja (Wonder Guard), Rayquaza (Air Lock), Arceus, the Ultra Beasts… Forms count under their own names; Megas don\'t count.',
  ids: FL.filter(x => new Set(x.abilities).size === 1 && !/^(Mega|Primal) /.test(E.list[x.i].n)).map(x => x.i), score: pop,
}]);

// ---------- families with Megas, Gigantamax or regional forms ----------
fam('form-families', () => {
  const roots = new Set();
  for (const f of D.forms) if (f.mega || f.primal || f.regional) roots.add(D.familyRoot(f.base.normalize('NFC')));
  for (const s of Dex.species.all()) if (/Gmax$/.test(s.forme || '')) roots.add(D.familyRoot(s.baseSpecies.normalize('NFC')));
  return [{
    cat: 'pokedex', text: 'Name a Pokémon whose evolution family has a Mega Evolution, a Gigantamax form or a regional form',
    hint: 'Any member of the family counts: Charmander (Mega Charizard), Pichu (Gigantamax Pikachu), Vulpix (Alolan Vulpix), Growlithe (Hisuian Arcanine)… Type the species name.',
    ids: D.species.filter(s => roots.has(D.familyRoot(s.name))).map(sp), score: pop,
  }];
});

// ---------- animal Pokédex categories ----------
const ANIMAL = /\b(Mouse|Rat|Lizard|Turtle|Tortoise|Bat|Snake|Cobra|Viper|Serpent|Bird|Dog|Puppy|Hound|Fox|Cat|Kitten|Owl|Fish|Shark|Whale|Frog|Tadpole|Toad|Duck|Penguin|Bear|Monkey|Ape|Pig|Hog|Boar|Horse|Pony|Bull|Cow|Ox|Deer|Rabbit|Bunny|Hare|Squirrel|Hedgehog|Crab|Lobster|Shrimp|Jellyfish|Starfish|Octopus|Squid|Spider|Ant|Bee|Butterfly|Moth|Caterpillar|Larva|Worm|Beetle|Mantis|Scorpion|Snail|Slug|Seal|Sea Lion|Walrus|Otter|Beaver|Mole|Lion|Tiger|Leopard|Panther|Wolf|Hyena|Jackal|Weasel|Ferret|Skunk|Raccoon|Panda|Koala|Sloth|Kangaroo|Elephant|Mammoth|Rhino|Hippo|Crocodile|Alligator|Dinosaur|Eagle|Hawk|Falcon|Vulture|Crow|Raven|Parrot|Pelican|Flamingo|Swan|Goose|Chick|Chicken|Rooster|Turkey|Ostrich|Woodpecker|Toucan|Hummingbird|Sparrow|Swallow|Pigeon|Dove|Gull|Seagull|Heron|Stork|Crane|Kiwi|Peacock|Lamb|Sheep|Goat|Llama|Camel|Badger|Armadillo|Anteater|Chinchilla|Hamster|Bug|Insect|Firefly|Dragonfly|Cricket|Grasshopper|Locust|Cicada|Flea|Mosquito|Wasp|Hornet|Clam|Oyster|Shellfish|Bivalve|Mussel|Coral|Anemone|Urchin|Eel|Catfish|Goldfish|Carp|Salmon|Trout|Tuna|Pufferfish|Ray|Manta|Seahorse|Dolphin|Orca|Narwhal|Lemur|Gorilla|Chimp|Baboon|Meerkat|Mongoose|Possum|Opossum|Lynx|Cheetah|Jaguar|Puma|Cougar|Coyote|Bison|Buffalo|Yak|Moose|Elk|Reindeer|Antelope|Gazelle|Zebra|Giraffe|Gecko|Iguana|Chameleon|Salamander|Newt|Axolotl|Kitty|Fawn|Calf|Foal|Cub|Pup)s?\b/;
fam('animal-category', () => [{
  cat: 'pokedex', text: 'Name a Pokémon whose Pokédex category is a real animal (Mouse Pokémon, Lizard Pokémon, Bat Pokémon…)',
  hint: 'Pikachu is the Mouse Pokémon, Charmander the Lizard Pokémon, Squirtle the Tiny Turtle Pokémon, Zubat the Bat Pokémon. Extra words like "Tiny" are fine.',
  ids: D.species.filter(s => ANIMAL.test((s.genus || '').replace(/ Pokémon$/, ''))).map(sp), score: pop,
}]);

// ---------- rare letters ----------
fam('rare-letters', () => [['Z, X, Q, J or K', /[ZXQJK]/, 'Zubat, Kakuna, Xatu, Quagsire, Jynx…'], ['Y, W or V', /[YWV]/, 'Psyduck, Wartortle, Vulpix…']].map(([label, re, ex]) => ({
  cat: 'names', text: 'Name a Pokémon with the letter ' + label + ' in its name', hint: 'Anywhere in the species name: ' + ex,
  ids: D.species.filter(s => re.test(s.name.normalize('NFD').toUpperCase())).map(sp), score: pop,
})));

// ---------- balanced and mirrored stats ----------
fam('stat-balance', () => {
  const vals = x => Object.values(x.stats);
  return [
    { cat: 'stats', text: 'Name a Pokémon whose six base stats are all within 30 points of each other',
      hint: 'No big strengths or weaknesses: Mew (all 100), Ditto (all 48), Eevee, Celebi, Jirachi… Forms count under their own names.',
      ids: FL.filter(x => Math.max(...vals(x)) - Math.min(...vals(x)) <= 30).map(x => x.i), score: pop },
    { cat: 'stats', text: 'Name a Pokémon whose base Attack equals its Special Attack, or whose Defense equals its Special Defense',
      hint: 'Exactly equal: Mew (100/100), Ditto (48/48), Lugia (90 Attack, 90 Special Attack)… Forms count under their own names.',
      ids: FL.filter(x => x.stats.atk === x.stats.spa || x.stats.def === x.stats.spd).map(x => x.i), score: pop },
  ];
});

// ---------- level-up moves of famous groups ----------
const STARTERS = 'Bulbasaur Charmander Squirtle Chikorita Cyndaquil Totodile Treecko Torchic Mudkip Turtwig Chimchar Piplup Snivy Tepig Oshawott Chespin Fennekin Froakie Rowlet Litten Popplio Grookey Scorbunny Sobble Sprigatito Fuecoco Quaxly'.split(' ');
fam('group-levelup', () => {
  const lv = (ss, text, hint) => {
    const freq = new Map();
    for (const s of ss) for (const [mid, c] of s.learn) if (D.moveById[mid] && [...c].some(x => /^\dL/.test(x))) freq.set(mid, (freq.get(mid) || 0) + 1);
    const f = new Map([...freq].map(([mid, n]) => [mvI(mid), n]));
    return { cat: 'learnsets', text, hint, ids: [...f.keys()], score: i => pop(i) + Math.min(8, Math.log2(f.get(i) + 1) * 1.5) };
  };
  const starters = new Set(STARTERS);
  const leg = s => s.legendary || s.mythical || s.tags.some(t => /Legendary|Mythical/.test(t));
  return [
    lv(D.species.filter(s => starters.has(D.familyRoot(s.name))), 'Name a move that a starter Pokémon (any stage, any region) learns by leveling up',
      'Any of the 27 starter lines, from Bulbasaur to Quaquaval, in any game\'s level-up list: Ember, Vine Whip, Water Gun, Tackle, Flamethrower…'),
    lv(D.species.filter(leg), 'Name a move that a legendary or Mythical Pokémon learns by leveling up',
      'Any legendary or Mythical, any game\'s level-up list: Psystrike, Roar of Time, Aeroblast, Psychic, Extreme Speed…'),
    lv(D.species.filter(s => s.tags.some(t => /Ultra Beast|Paradox/.test(t))), 'Name a move that an Ultra Beast or a Paradox Pokémon learns by leveling up',
      'Nihilego, Buzzwole, Kartana, Great Tusk, Iron Valiant and the rest, in any game\'s level-up list.'),
  ];
});

module.exports = {};
