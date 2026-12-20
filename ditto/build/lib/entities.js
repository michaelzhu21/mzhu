// The answer lexicon: every Pokemon, form, move, ability, item, place and person a player
// can type, with display names, extra spellings, and a base popularity score.
const D = require('./data');
const F = require('./fame');

const KIND = { pokemon: 'p', form: 'f', move: 'm', ability: 'a', item: 'i', place: 'l', person: 'c' };

const list = [];        // {k, n, al[], pop, ref}
const byKey = new Map(); // key -> index

const byNorm = new Map(); // kind + spelling-free name -> index, so "Poke Ball" and "Poké Ball" are one answer
const normName = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/♀/g, 'f').replace(/♂/g, 'm').replace(/[^a-z0-9]/g, '');
function add(key, kind, name, aliases, pop, ref) {
  if (byKey.has(key)) return byKey.get(key);
  const nk = kind + normName(name);
  if (byNorm.has(nk)) {
    const j = byNorm.get(nk), e = list[j];
    if (process.env.DITTO_MERGES) console.error('merge', kind, JSON.stringify(e.n), '<-', JSON.stringify(name));
    // keep the official spelling on display (Poké, curly apostrophes, hyphens)
    if (/[é’-]/.test(name) && !/[é’-]/.test(e.n)) { e.al.push(e.n); e.n = name; }
    for (const a of [name, ...(aliases || [])]) if (a && a !== e.n && !e.al.includes(a)) e.al.push(a);
    e.pop = Math.max(e.pop, pop);
    byKey.set(key, j);
    return j;
  }
  byNorm.set(nk, list.length);
  const i = list.length;
  list.push({ key, k: kind, n: name, al: [...new Set((aliases || []).filter(a => a && a !== name))], pop, ref });
  byKey.set(key, i);
  return i;
}
const id = key => { if (!byKey.has(key)) throw new Error('no entity ' + key); return byKey.get(key); };
const has = key => byKey.has(key);

// ---------- Pokemon ----------
const GEN_BASE = { 1: 66, 2: 57, 3: 56, 4: 55, 5: 49, 6: 51, 7: 51, 8: 51, 9: 53 };
function speciesPop(s) {
  if (F.SPECIES.has(s.name)) return F.SPECIES.get(s.name);
  let p = GEN_BASE[s.gen];
  if (!s.evolves) p += 3;
  if (s.legendary || s.mythical) p += 4;
  if (/OU|Uber|UU/.test(s.natDexTier || '')) p += 2;
  if (s.stage === 2 && s.line === 3) p -= 4;
  if (s.baby) p -= 2;
  return Math.min(69, p);
}
const SPECIES_ALIASES = {
  'Nidoran-F': ['Nidoran F', 'Nidoran Female', 'Female Nidoran', 'NidoranF', 'Nidoran♀', 'Nidoran Girl'],
  'Nidoran-M': ['Nidoran M', 'Nidoran Male', 'Male Nidoran', 'NidoranM', 'Nidoran♂', 'Nidoran Boy'],
  'Farfetch’d': ["Farfetch'd", 'Farfetchd'], 'Sirfetch’d': ["Sirfetch'd", 'Sirfetchd'],
  'Mr. Mime': ['Mr Mime', 'Mister Mime'], 'Mr. Rime': ['Mr Rime', 'Mister Rime'], 'Mime Jr.': ['Mime Jr', 'Mime Junior'],
  'Type: Null': ['Type Null'], 'Flabébé': ['Flabebe'], 'Porygon2': ['Porygon 2', 'Porygon II'], 'Porygon-Z': ['Porygon Z'],
  'Ho-Oh': ['Hooh', 'Ho Oh'], 'Jangmo-o': ['Jangmoo'], 'Hakamo-o': ['Hakamoo'], 'Kommo-o': ['Kommoo'],
};
const DISPLAY = { 'Nidoran-F': 'Nidoran♀', 'Nidoran-M': 'Nidoran♂' };

for (const s of D.species) {
  add('p:' + s.sid, 'p', DISPLAY[s.name] || s.name, SPECIES_ALIASES[s.name] || [], speciesPop(s), s);
}
for (const f of D.forms) {
  const base = D.speciesByName[f.base.normalize('NFC')];
  const bp = base ? speciesPop(base) : 60;
  let p = f.mega || f.primal ? bp - 11 : f.regional ? bp - 13 : bp - 16;
  if (/Mega (Charizard|Mewtwo|Rayquaza|Lucario|Gengar|Gardevoir|Blaziken)/.test(f.name)) p += 3;
  if (/Ash-Greninja|Alolan (Vulpix|Ninetales|Raichu|Exeggutor|Marowak)|Galarian (Ponyta|Rapidash)|Hisuian (Zorua|Zoroark|Growlithe|Arcanine)/.test(f.name)) p += 3;
  add('f:' + f.sid, 'f', f.name, f.aliases, Math.min(86, p), f);
}

// ---------- moves ----------
const MOVE_GEN = { 1: 72, 2: 63, 3: 61, 4: 62, 5: 55, 6: 55, 7: 52, 8: 53, 9: 55 };
const OLD_MOVE_NAMES = {
  'High Jump Kick': ['Hi Jump Kick'], 'Vise Grip': ['Vice Grip', 'ViceGrip'], 'Feint Attack': ['Faint Attack'],
  'Smelling Salts': ['SmellingSalt', 'Smelling Salt'], 'Self-Destruct': ['Selfdestruct'], 'Thunder Shock': ['ThunderShock'],
  'Thunder Punch': ['ThunderPunch'], 'Double Slap': ['DoubleSlap'], 'Solar Beam': ['SolarBeam', 'Solar Ray'],
  'Soft-Boiled': ['Softboiled'], 'Sand Attack': ['Sand-Attack'], 'Dragon Breath': ['DragonBreath'],
  'Extreme Speed': ['ExtremeSpeed'], 'Feather Dance': ['FeatherDance'], 'Grass Whistle': ['GrassWhistle'],
  'Poison Powder': ['PoisonPowder'], 'Sonic Boom': ['SonicBoom'], 'Bubble Beam': ['BubbleBeam'],
  'Ancient Power': ['AncientPower'], 'Dynamic Punch': ['DynamicPunch'], 'Conversion 2': ['Conversion2'],
  'Thunder Wave': [], 'U-turn': ['U turn', 'Uturn'], 'Will-O-Wisp': ['Will o Wisp', 'WillOWisp'],
  'Double-Edge': ['Double Edge'], 'X-Scissor': ['X Scissor'], 'V-create': ['V Create'], 'Lock-On': ['Lock On'],
  'Mud-Slap': ['Mud Slap'], 'Wake-Up Slap': ['Wake Up Slap'], 'Baby-Doll Eyes': ['Baby Doll Eyes'],
  'Freeze-Dry': ['Freeze Dry'], 'Trick-or-Treat': ['Trick or Treat'], 'Topsy-Turvy': ['Topsy Turvy'],
  "Forest's Curse": ['Forests Curse'], "King's Shield": ['Kings Shield'], "Land's Wrath": ['Lands Wrath'],
  "Nature's Madness": ['Natures Madness'], 'Hidden Power': [], 'Psychic': [],
};
function movePop(m) {
  if (F.MOVES.has(m.name)) return F.MOVES.get(m.name);
  let p = MOVE_GEN[m.gen] || 55;
  p += Math.min(8, Math.log2(m.learners + 1));
  if (m.power >= 100) p += 2;
  if (m.isNonstandard === 'Past') p -= 2;
  if (m.isNonstandard === 'LGPE') p -= 6;
  return Math.min(84, p);
}
for (const m of D.moves) add('m:' + m.mid, 'm', m.name, OLD_MOVE_NAMES[m.name] || [], movePop(m), m);

// ---------- abilities ----------
for (const a of D.abilities) {
  let p = F.ABILITIES.has(a.name) ? F.ABILITIES.get(a.name) : 50 + Math.min(14, a.holders / 3) + (a.gen <= 4 ? 6 : a.gen <= 6 ? 2 : 0);
  add('a:' + a.aid, 'a', a.name, [], p, a);
}

// ---------- items ----------
const ITEM_CATS_KEEP = new Set(['standard-balls', 'special-balls', 'apricorn-balls', 'healing', 'status-cures', 'revival', 'pp-recovery',
  'vitamins', 'stat-boosts', 'spelunking', 'flutes', 'collectibles', 'evolution', 'loot', 'medicine', 'picky-healing', 'baking-only',
  'effort-drop', 'type-protection', 'in-a-pinch', 'other', 'held-items', 'effort-training', 'training', 'choice', 'type-enhancement',
  'scarves', 'bad-held-items', 'plates', 'gameplay', 'plot-advancement', 'event-items', 'jewels', 'mega-stones', 'z-crystals', 'memories',
  'catching-bonus', 'nature-mints', 'tera-shard', 'dex-completion', 'mulch', 'species-specific']);
const itemInfo = new Map(); // name -> {cats:Set, sd: sdItem|null}
for (const i of D.sdItems) {
  if (i.isNonstandard === 'CAP' || /^(TM|TR|HM)\d/.test(i.name)) continue;
  const o = itemInfo.get(i.name) || { cats: new Set(), sd: null, cost: 0 };
  o.sd = i; itemInfo.set(i.name, o);
}
for (const i of D.apiItems) {
  if (!ITEM_CATS_KEEP.has(i.category)) continue;
  if (/^(TM|TR|HM)\d/.test(i.name) || /\?\?\?/.test(i.name)) continue;
  const o = itemInfo.get(i.name) || { cats: new Set(), sd: null, cost: 0 };
  o.cats.add(i.category); o.cost = Math.max(o.cost, i.cost); itemInfo.set(i.name, o);
}
// Key items the item tables file under "unused" or leave out entirely.
for (const n of ['Red Chain', 'Slowpoke Tail', 'Lock Capsule', 'Photo Album', 'Mega Charm', 'Mega Glove', 'Mega Pendant', 'Mega Glasses', 'Mega Anchor',
  'Mega Stickpin', 'Mega Tiara', 'Mega Anklet', 'Mega Cuff', 'Ride Pager', 'Z-Power Ring', 'Pink Petal', 'Orange Petal', 'Blue Petal', 'Red Petal',
  'Green Petal', 'Yellow Petal', 'Purple Petal', 'Rainbow Flower', 'N-Solarizer', 'N-Lunarizer', 'Wishing Chip', 'Rule Book', 'Seal Bag', 'Travel Trunk',
  'GS Ball', 'Itemfinder', 'Pokétch']) {
  const o = itemInfo.get(n) || { cats: new Set(), sd: null, cost: 0 };
  o.cats.add('plot-advancement'); itemInfo.set(n, o);
}
const ITEM_ALIASES = { 'Poké Ball': ['Pokeball', 'Poke Ball'], 'Exp. Share': ['Exp Share', 'Experience Share'], "King's Rock": ['Kings Rock'],
  'Never-Melt Ice': ['Nevermeltice', 'Never Melt Ice'], 'Up-Grade': ['Upgrade'], 'Heavy-Duty Boots': ['Heavy Duty Boots', 'HDB', 'Boots'],
  'Twisted Spoon': ['TwistedSpoon'], 'Black Glasses': ['BlackGlasses'], 'Silver Powder': ['SilverPowder'], 'Bright Powder': ['BrightPowder'],
  'Poké Doll': ['Poke Doll'], 'Poké Flute': ['Poke Flute'], 'Vs. Seeker': ['VS Seeker'] };
// Unlisted items start from how well known their kind is.
const ITEM_CAT_POP = { 'held-items': 68, 'type-enhancement': 70, 'species-specific': 68, 'in-a-pinch': 68, 'type-protection': 64, 'picky-healing': 62,
  'effort-drop': 60, 'other': 60, 'baking-only': 52, 'plates': 66, 'jewels': 64, 'memories': 60, 'z-crystals': 64, 'nature-mints': 68, 'tera-shard': 64,
  'vitamins': 62, 'stat-boosts': 72, 'status-cures': 66, 'healing': 68, 'revival': 68, 'dex-completion': 68, 'loot': 60, 'collectibles': 62, 'flutes': 62,
  'spelunking': 64, 'mulch': 50, 'catching-bonus': 56, 'scarves': 50, 'effort-training': 62, 'training': 60, 'bad-held-items': 62, 'evolution': 64 };
function itemPop(name, o) {
  if (F.ITEMS.has(name)) return F.ITEMS.get(name);
  const g0 = o.sd ? o.sd.gen : 6;
  let floor = 0;
  for (const c of o.cats) floor = Math.max(floor, ITEM_CAT_POP[c] || 0);
  if (o.cats.has('mega-stones') || (o.sd && o.sd.megaStone)) floor = Math.max(floor, g0 >= 9 ? 62 : 72);
  if (floor) return floor + ({ 1: 3, 2: 3, 3: 2, 4: 1 }[g0] || 0);
  let p = 52;
  const g = o.sd ? o.sd.gen : 6;
  p += { 1: 12, 2: 9, 3: 7, 4: 6, 5: 3, 6: 3, 7: 2, 8: 2, 9: 3 }[g] || 2;
  if (o.sd && o.sd.isBerry) p += 4;
  if (o.cats.has('standard-balls') || o.cats.has('special-balls') || o.cats.has('healing')) p += 6;
  if (o.cats.has('mega-stones')) p += 2;
  if (o.cats.has('plot-advancement') || o.cats.has('gameplay')) p -= 4;
  return Math.min(80, p);
}
for (const [name, o] of itemInfo) {
  const al = (ITEM_ALIASES[name] || []).concat(/é/.test(name) ? [name.replace(/é/g, 'e')] : []);
  add('i:' + name.toLowerCase(), 'i', name, al, itemPop(name, o), { name, ...o });
}

module.exports = { list, byKey, id, has, add, KIND, speciesPop, movePop, itemInfo };
