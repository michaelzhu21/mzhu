// Loads Pokemon Showdown's dex and the PokeAPI CSV tables into plain objects
// that the prompt generators work from.
const { Dex } = require('pokemon-showdown');
const { csv } = require('./csv');

const BAD = new Set(['CAP', 'Custom']);
const TYPES = ['Normal', 'Fire', 'Water', 'Grass', 'Electric', 'Ice', 'Fighting', 'Poison', 'Ground',
  'Flying', 'Psychic', 'Bug', 'Rock', 'Ghost', 'Dragon', 'Dark', 'Steel', 'Fairy'];

function genOfNum(n) {
  if (n <= 151) return 1; if (n <= 251) return 2; if (n <= 386) return 3; if (n <= 493) return 4;
  if (n <= 649) return 5; if (n <= 721) return 6; if (n <= 809) return 7; if (n <= 905) return 8; return 9;
}

// ---------- species & forms ----------
const allSpecies = Dex.species.all().filter(s => s.num > 0 && !BAD.has(s.isNonstandard));
const baseSpecies = allSpecies.filter(s => !s.forme).sort((a, b) => a.num - b.num);

// Forms that get their own answer entry for form-level prompts (types, stats, abilities...).
function keepForm(s) {
  const f = s.forme;
  if (!f) return false;
  if (/Totem|Gmax|Eternamax|Tera$|Cosplay|Starter|Partner|Original|World|Hoenn|Sinnoh|Unova|Kalos|Rock-Star|Belle|Pop-Star|PhD|Libre|Spiky/.test(f)) return false;
  if (s.baseSpecies === 'Pikachu' && !/Mega/.test(f)) return false;
  if (/^Mega|^Primal|^Alola|^Galar|^Hisui|^Paldea/.test(f)) return true;
  const keep = {
    Rotom: /^(Heat|Wash|Frost|Fan|Mow)$/, Kyurem: /^(Black|White)$/, Necrozma: /^(Dusk-Mane|Dawn-Wings|Ultra)$/,
    Calyrex: /^(Ice|Shadow)$/, Hoopa: /^Unbound$/, Zacian: /^Crowned$/, Zamazenta: /^Crowned$/,
    Urshifu: /^Rapid-Strike$/, Ursaluna: /^Bloodmoon$/, Oricorio: /./, Wormadam: /^(Sandy|Trash)$/,
    Darmanitan: /^Zen$/, Meloetta: /^Pirouette$/, Deoxys: /./, Lycanroc: /^(Midnight|Dusk)$/,
    Ogerpon: /^(Wellspring|Hearthflame|Cornerstone)$/, Zygarde: /^(10%|Complete)$/, Greninja: /^Ash$/,
    Shaymin: /^Sky$/, Giratina: /^Origin$/, Dialga: /^Origin$/, Palkia: /^Origin$/,
    Tornadus: /^Therian$/, Thundurus: /^Therian$/, Landorus: /^Therian$/, Enamorus: /^Therian$/,
    Aegislash: /^Blade$/, Wishiwashi: /^School$/,
  }[s.baseSpecies];
  return !!(keep && keep.test(f));
}

const FORM_NAME = {
  'Alola': b => ['Alolan ' + b, [b + ' Alola', 'Alola ' + b, b + ' Alolan', b + ' Alolan Form']],
  'Galar': b => ['Galarian ' + b, [b + ' Galar', 'Galar ' + b, b + ' Galarian']],
  'Hisui': b => ['Hisuian ' + b, [b + ' Hisui', 'Hisui ' + b, b + ' Hisuian']],
  'Paldea': b => ['Paldean ' + b, [b + ' Paldea', 'Paldea ' + b]],
};

function formDisplay(s) {
  const b = s.baseSpecies, f = s.forme;
  let m;
  if ((m = /^Mega(?:-(X|Y|Z))?$/.exec(f))) {
    const n = 'Mega ' + b + (m[1] ? ' ' + m[1] : '');
    return [n, [b + ' Mega' + (m[1] ? ' ' + m[1] : ''), ...(m[1] ? [b + ' ' + m[1], 'Mega ' + b + ' ' + m[1]] : [])]];
  }
  if (f === 'Primal') return ['Primal ' + b, [b + ' Primal']];
  if (FORM_NAME[f]) return FORM_NAME[f](b);
  if (f === 'Galar-Zen') return ['Galarian Darmanitan (Zen Mode)', ['Galarian Zen Darmanitan', 'Zen Galarian Darmanitan', 'Darmanitan Galar Zen']];
  if ((m = /^Paldea-(Combat|Blaze|Aqua)$/.exec(f))) return ['Paldean Tauros (' + m[1] + ' Breed)', [m[1] + ' Tauros', 'Paldean Tauros ' + m[1], 'Tauros ' + m[1] + ' Breed', 'Tauros Paldea ' + m[1], ...(m[1] === 'Combat' ? ['Paldean Tauros', 'Tauros Paldea'] : [])]];
  const special = {
    'Rotom': () => [f + ' Rotom', ['Rotom ' + f, f + ' Rotom']],
    'Kyurem': () => [f + ' Kyurem', ['Kyurem ' + f]],
    'Necrozma': () => ({ 'Dusk-Mane': ['Dusk Mane Necrozma', ['Necrozma Dusk Mane', 'Dusk Necrozma']], 'Dawn-Wings': ['Dawn Wings Necrozma', ['Necrozma Dawn Wings', 'Dawn Necrozma']], 'Ultra': ['Ultra Necrozma', ['Necrozma Ultra']] }[f]),
    'Calyrex': () => [f + ' Rider Calyrex', ['Calyrex ' + f, 'Calyrex ' + f + ' Rider', f + ' Calyrex']],
    'Hoopa': () => ['Hoopa Unbound', ['Unbound Hoopa']],
    'Zacian': () => ['Zacian (Crowned Sword)', ['Crowned Zacian', 'Zacian Crowned', 'Zacian Crowned Sword']],
    'Zamazenta': () => ['Zamazenta (Crowned Shield)', ['Crowned Zamazenta', 'Zamazenta Crowned', 'Zamazenta Crowned Shield']],
    'Urshifu': () => ['Rapid Strike Urshifu', ['Urshifu Rapid Strike', 'Urshifu Rapid']],
    'Ursaluna': () => ['Bloodmoon Ursaluna', ['Ursaluna Bloodmoon', 'Blood Moon Ursaluna']],
    'Oricorio': () => { const st = f.replace("Pa'u", "Pa'u").replace('Pom-Pom', 'Pom-Pom'); return ['Oricorio (' + st + ' Style)', [st + ' Oricorio', 'Oricorio ' + st, st + ' Style Oricorio']]; },
    'Wormadam': () => ['Wormadam (' + f + ' Cloak)', [f + ' Wormadam', 'Wormadam ' + f, f + ' Cloak Wormadam']],
    'Darmanitan': () => ['Darmanitan (Zen Mode)', ['Zen Darmanitan', 'Zen Mode Darmanitan', 'Darmanitan Zen']],
    'Meloetta': () => ['Meloetta (Pirouette Forme)', ['Pirouette Meloetta', 'Meloetta Pirouette']],
    'Deoxys': () => ['Deoxys (' + f + ' Forme)', [f + ' Deoxys', 'Deoxys ' + f, f + ' Forme Deoxys']],
    'Lycanroc': () => ['Lycanroc (' + f + ' Form)', [f + ' Lycanroc', 'Lycanroc ' + f]],
    'Ogerpon': () => ['Ogerpon (' + f + ' Mask)', [f + ' Ogerpon', 'Ogerpon ' + f, f + ' Mask Ogerpon']],
    'Zygarde': () => (f === '10%' ? ['Zygarde (10% Forme)', ['Zygarde 10', '10% Zygarde', 'Zygarde 10%', 'Zygarde Ten Percent']] : ['Zygarde (Complete Forme)', ['Complete Zygarde', 'Zygarde Complete', 'Perfect Zygarde']]),
    'Greninja': () => ['Ash-Greninja', ['Ash Greninja', 'Greninja Ash', 'Battle Bond Greninja']],
    'Shaymin': () => ['Shaymin (Sky Forme)', ['Sky Shaymin', 'Shaymin Sky', 'Sky Forme Shaymin']],
    'Giratina': () => ['Giratina (Origin Forme)', ['Origin Giratina', 'Giratina Origin', 'Origin Forme Giratina']],
    'Dialga': () => ['Dialga (Origin Forme)', ['Origin Dialga', 'Dialga Origin', 'Origin Forme Dialga']],
    'Palkia': () => ['Palkia (Origin Forme)', ['Origin Palkia', 'Palkia Origin', 'Origin Forme Palkia']],
    'Aegislash': () => ['Aegislash (Blade Forme)', ['Blade Aegislash', 'Aegislash Blade', 'Blade Forme Aegislash']],
    'Wishiwashi': () => ['Wishiwashi (School Form)', ['School Wishiwashi', 'Wishiwashi School']],
  };
  if (/Therian/.test(f)) return [b + ' (Therian Forme)', ['Therian ' + b, b + ' Therian', 'Therian Forme ' + b]];
  if (special[b]) return special[b]();
  return [s.name, []];
}

// ---------- learnsets ----------
const L = Dex.data.Learnsets;
function rawLearnset(s) {
  let ls = L[s.id] && L[s.id].learnset;
  if (!ls && s.changesFrom) ls = L[Dex.species.get(s.changesFrom).id]?.learnset;
  if (!ls && s.baseSpecies !== s.name) ls = L[Dex.species.get(s.baseSpecies).id]?.learnset;
  return ls || {};
}
// Everything a species line can know: its own learnset, every form's, and its pre-evolutions'.
function speciesLearnset(base) {
  const out = new Map(); // moveid -> Set of source codes
  const visit = (s, seen) => {
    if (!s || seen.has(s.id)) return; seen.add(s.id);
    const add = ls => { for (const m in ls) { if (!out.has(m)) out.set(m, new Set()); for (const c of ls[m]) out.get(m).add(c); } };
    add(rawLearnset(s));
    for (const fn of (s.otherFormes || [])) { const f = Dex.species.get(fn); if (f.exists && !/Gmax|Totem/.test(f.forme)) add(rawLearnset(f)); }
    if (s.prevo) visit(Dex.species.get(s.prevo), seen);
  };
  visit(base, new Set());
  return out;
}

// ---------- PokeAPI joins ----------
const speciesCSV = {}; for (const r of csv('pokemon_species')) speciesCSV[+r.id] = r;
const genus = {}; for (const r of csv('pokemon_species_names')) if (r.local_language_id === '9') genus[+r.pokemon_species_id] = r.genus;
const pokedexId = {}; for (const r of csv('pokedexes')) pokedexId[r.identifier] = +r.id;
const dexMembers = {}; // pokedex identifier -> Set(species num)
const pokedexName = {}; for (const r of csv('pokedexes')) pokedexName[+r.id] = r.identifier;
for (const r of csv('pokemon_dex_numbers')) {
  const k = pokedexName[+r.pokedex_id];
  (dexMembers[k] = dexMembers[k] || new Set()).add(+r.species_id);
}
const pokemonToSpecies = {}; for (const r of csv('pokemon')) pokemonToSpecies[+r.id] = +r.species_id;
const versionName = {}; for (const r of csv('versions')) versionName[+r.id] = r.identifier;
const wild = {}; // version identifier -> Set(species num)
for (const r of csv('encounters')) {
  const v = versionName[+r.version_id];
  (wild[v] = wild[v] || new Set()).add(pokemonToSpecies[+r.pokemon_id]);
}
const shapes = {}; for (const r of csv('pokemon_shapes')) shapes[+r.id] = r.identifier;
const habitats = {}; for (const r of csv('pokemon_habitats')) habitats[+r.id] = r.identifier;

// ---------- build species records ----------
function evoStage(s) { let n = 1, p = s; while (p.prevo) { n++; p = Dex.species.get(p.prevo); } return n; }
function lineSize(s) {
  let root = s; while (root.prevo) root = Dex.species.get(root.prevo);
  let depth = 1; const walk = (x, d) => { depth = Math.max(depth, d); for (const e of x.evos || []) { const y = Dex.species.get(e); if (y.exists && !y.forme) walk(y, d + 1); } };
  walk(root, 1); return depth;
}

const species = baseSpecies.map(s => {
  const pc = speciesCSV[s.num] || {};
  const evos = (s.evos || []).map(e => Dex.species.get(e)).filter(e => e.exists && !e.forme);
  const forms = (s.otherFormes || []).map(f => Dex.species.get(f));
  const regionalEvo = forms.some(f => /Alola|Galar|Hisui|Paldea/.test(f.forme) && (f.evos || []).length);
  return {
    sid: s.id, num: s.num, name: s.name.normalize('NFC'), gen: genOfNum(s.num), types: s.types.slice(),
    stats: { ...s.baseStats }, bst: s.bst, abilities: Object.values(s.abilities),
    height: s.heightm, weight: s.weightkg, color: s.color, eggGroups: s.eggGroups.slice(),
    prevo: s.prevo ? Dex.species.get(s.prevo).baseSpecies.normalize('NFC') : null, evos: evos.map(e => e.name.normalize('NFC')),
    evoType: s.evoType || (s.prevo ? 'level' : null), evoLevel: s.evoLevel || null, evoItem: s.evoItem || null,
    evolves: evos.length > 0 || regionalEvo, stage: evoStage(s), line: lineSize(s),
    gender: s.gender || '', genderRatio: s.genderRatio,
    legendary: pc.is_legendary === '1', mythical: pc.is_mythical === '1', baby: pc.is_baby === '1',
    tags: s.tags || [], tier: s.tier, natDexTier: s.natDexTier,
    capture: +pc.capture_rate || 0, shape: shapes[+pc.shape_id] || null, habitat: habitats[+pc.habitat_id] || null,
    genus: genus[s.num] || '', hasGenderDiff: pc.has_gender_differences === '1',
    learn: speciesLearnset(s), formIds: forms.filter(keepForm).map(f => f.id),
  };
});
const speciesByName = {}; for (const s of species) speciesByName[s.name] = s;
const speciesByNum = {}; for (const s of species) speciesByNum[s.num] = s;

const forms = allSpecies.filter(keepForm).map(s => {
  let [display, aliases] = formDisplay(s); display = display.normalize('NFC'); aliases = aliases.map(a => a.normalize('NFC'));
  return {
    sid: s.id, num: s.num, base: s.baseSpecies, forme: s.forme, name: display, aliases,
    showdown: s.name, types: s.types.slice(), stats: { ...s.baseStats }, bst: s.bst,
    abilities: Object.values(s.abilities), height: s.heightm, weight: s.weightkg,
    mega: !!s.isMega || /^Mega/.test(s.forme), primal: !!s.isPrimal, regional: /^(Alola|Galar|Hisui|Paldea)/.test(s.forme),
    gen: s.gen, color: s.color, isNonstandard: s.isNonstandard,
  };
});

// ---------- moves ----------
const moveLearners = {}; // moveid -> Set(species name)
for (const s of species) for (const m of s.learn.keys()) (moveLearners[m] = moveLearners[m] || new Set()).add(s.name);

const moves = Dex.moves.all().filter(m => m.num > 0 && !BAD.has(m.isNonstandard) && !m.isZ && !m.isMax && !/^hiddenpower./.test(m.id))
  .map(m => ({
    mid: m.id, num: m.num, name: m.name.normalize('NFC'), gen: m.gen, type: m.type, category: m.category,
    power: m.basePower, accuracy: m.accuracy, pp: m.pp, priority: m.priority, flags: { ...m.flags },
    target: m.target, drain: !!m.drain, recoil: !!(m.recoil || m.mindBlownRecoil || m.hasCrashDamage), heal: !!m.heal || !!m.flags.heal,
    multihit: m.multihit || null, ohko: !!m.ohko, critRatio: m.critRatio || 1, secondary: m.secondary || null, secondaries: m.secondaries || null,
    boosts: m.boosts || null, selfBoost: (m.self && m.self.boosts) || (m.selfBoost && m.selfBoost.boosts) || null,
    status: m.status || null, volatile: m.volatileStatus || null, weather: m.weather || null, terrain: m.terrain || null,
    sideCondition: m.sideCondition || null, isNonstandard: m.isNonstandard, desc: m.shortDesc || m.desc || '',
    learners: moveLearners[m.id] ? moveLearners[m.id].size : 0, selfSwitch: !!m.selfSwitch, forceSwitch: !!m.forceSwitch,
    willCrit: !!m.willCrit, breaksProtect: !!m.breaksProtect, ignoreAbility: !!m.ignoreAbility, multiaccuracy: !!m.multiaccuracy,
    isZ: m.isZ, isMax: m.isMax, signature: false,
  }));
// A move is a "signature" move when only one evolutionary family can learn it.
function familyRoot(name) { let s = speciesByName[name]; while (s && s.prevo) s = speciesByName[s.prevo]; return s ? s.name : name; }
for (const m of moves) {
  const ls = moveLearners[m.mid];
  if (ls && ls.size) { const roots = new Set([...ls].map(familyRoot)); m.signature = roots.size === 1; m.familyCount = roots.size; }
}
const moveById = {}; for (const m of moves) moveById[m.mid] = m;

// ---------- abilities ----------
const abilityHolders = {};
for (const s of species) for (const a of s.abilities) (abilityHolders[a] = abilityHolders[a] || new Set()).add(s.name);
for (const f of forms) for (const a of f.abilities) (abilityHolders[a] = abilityHolders[a] || new Set()).add(f.name);
const abilities = Dex.abilities.all().filter(a => a.num > 0 && !BAD.has(a.isNonstandard) && a.name !== 'No Ability')
  .map(a => ({ aid: a.id, num: a.num, name: a.name.normalize('NFC'), gen: a.gen, desc: a.shortDesc || a.desc || '', holders: abilityHolders[a.name] ? abilityHolders[a.name].size : 0 }));

// ---------- items (Showdown battle items + PokeAPI bag items) ----------
const sdItems = Dex.items.all().filter(i => i.num > 0 && !BAD.has(i.isNonstandard))
  .map(i => ({ iid: i.id, num: i.num, name: i.name.normalize('NFC'), gen: i.gen, isBerry: !!i.isBerry, megaStone: !!i.megaStone, zMove: !!i.zMove,
    isPokeball: !!i.isPokeball, isGem: !!i.isGem, onPlate: !!i.onPlate, onMemory: !!i.onMemory, onDrive: !!i.onDrive,
    isChoice: /^Choice/.test(i.name), fling: i.fling ? i.fling.basePower : 0, desc: i.shortDesc || i.desc || '', isNonstandard: i.isNonstandard }));
const itemCats = {}; for (const r of csv('item_categories')) itemCats[+r.id] = r.identifier;
const itemNames = {}; for (const r of csv('item_names')) if (r.local_language_id === '9') itemNames[+r.item_id] = r.name;
const apiItems = csv('items').map(r => ({ id: +r.id, ident: r.identifier, name: itemNames[+r.id] ? itemNames[+r.id].normalize('NFC') : null, category: itemCats[+r.category_id], cost: +r.cost || 0 }))
  .filter(i => i.name);

// ---------- locations ----------
const regionName = {}; for (const r of csv('regions')) regionName[+r.id] = r.identifier;
const locNames = {}; for (const r of csv('location_names')) if (r.local_language_id === '9') locNames[+r.location_id] = r.name;
const locations = csv('locations').map(r => ({ id: +r.id, ident: r.identifier, region: regionName[+r.region_id] || null, name: locNames[+r.id] ? locNames[+r.id].normalize('NFC') : null }))
  .filter(l => l.name);

module.exports = {
  Dex, TYPES, genOfNum, species, speciesByName, speciesByNum, forms, moves, moveById, moveLearners, abilities, abilityHolders,
  sdItems, apiItems, locations, dexMembers, wild, familyRoot,
};
