// Builds ../data.js (window.DITTO) from the families in lib/.
// Usage: node build.js [--report] [--replan]   (--replan: see lib/daily.js)
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const IDS = require('./lib/ids');
const E = require('./lib/entities');
require('./lib/world'); // places and people (adds entities + families)
require('./lib/families2');
require('./lib/families3');
require('./lib/families4');
require('./lib/families5');
require('./lib/families6');
require('./lib/families7');
require('./lib/families8');
require('./lib/families9');
require('./lib/families10');
require('./lib/aliases');
const { families } = require('./lib/families');
const word = require('./lib/wording');
const planDays = require('./lib/daily');

const MIN = 200, MAX = 650;
const REPORT = process.argv.includes('--report');

// ---------- collect ----------
const cands = [];
for (const fam of families) {
  let got;
  try { got = fam.fn(); } catch (e) { console.error('family failed:', fam.name); throw e; }
  for (const c of got) { c.fam = fam.name; cands.push(c); }
}

function hash(str) { let h = 2166136261; for (let k = 0; k < str.length; k++) { h ^= str.charCodeAt(k); h = Math.imul(h, 16777619); } return h >>> 0; }

// ---------- filter + rank ----------
// Poké Ball answers: the household names at the head of the prompt's own ranking (its
// score includes how iconic the answer is for this prompt, so Scizor counts for U-turn),
// at least 2 and at most 9. If the head breaks off sharply from the rest (a drop of 5+
// points), the tier ends at that break. One answer alone only when it towers over the next.
const HOUSEHOLD = { p: 91, f: 90, m: 93, a: 92, i: 94, c: 92, l: 86 };
function pokeCount(ids, sc) {
  const s = ids.slice(0, 10).map(i => sc.get(i));
  let big = 0;
  while (big < 9 && big < ids.length && s[big] >= (HOUSEHOLD[E.list[ids[big]].k] || 999)) big++;
  if (big <= 1 && s[0] - s[1] >= 8) return 1;
  for (let j = 2; j < big; j++) if (s[j - 1] - s[j] >= 5) return j;
  return Math.max(2, big);
}

const famStats = {};
const kept = [];
for (const c of cands) {
  const ids = [...new Set(c.ids)];
  const st = famStats[c.fam] = famStats[c.fam] || { cand: 0, small: 0, big: 0, kept: 0 };
  st.cand++;
  if (ids.length < MIN) { st.small++; continue; }
  if (ids.length > (c.max || MAX)) { st.big++; continue; }
  const sc = new Map(ids.map(i => [i, c.score(i)]));
  const cmp = (a, b) => (sc.get(b) - sc.get(a)) || (E.list[b].pop - E.list[a].pop) || (E.list[a].n < E.list[b].n ? -1 : 1);
  ids.sort(cmp);
  const poke = pokeCount(ids, sc);
  // Below the Poké Ball answers, nudge scores by a small per-prompt amount so the middle
  // tiers aren't the same order for every prompt.
  for (const i of ids.slice(poke)) sc.set(i, sc.get(i) + (hash(c.text + '|' + i) % 7) - 3);
  const head = ids.slice(0, poke), tail = ids.slice(poke).sort(cmp);
  kept.push({ ...c, ids: head.concat(tail), poke });
}

// ---------- de-duplicate near-identical answer sets ----------
const N = E.list.length, W = Math.ceil(N / 32);
function bits(ids) { const b = new Uint32Array(W); for (const i of ids) b[i >> 5] |= 1 << (i & 31); return b; }
function pc(x) { x -= (x >>> 1) & 0x55555555; x = (x & 0x33333333) + ((x >>> 2) & 0x33333333); return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24; }
function inter(a, b) { let n = 0; for (let k = 0; k < W; k++) { const v = a[k] & b[k]; if (v) n += pc(v); } return n; }
const FAMILY_PRIORITY = ['learns', 'beats-famous', 'weak-to', 'resists', 'hits-type', 'type-union', 'type-triangle', 'moveset', 'learns-any', 'learns-offtype',
  'learns-group', 'move-se', 'move-props', 'move-type', 'stats', 'regional-dex', 'wild', 'gens', 'evolution', 'dexnum', 'names', 'type-shape', 'walls-famous',
  'learns-type', 'egg', 'color', 'shape', 'misc-dex', 'abilities', 'ability-holders', 'items', 'places', 'people', 'mixed'];
const prio = f => { const i = FAMILY_PRIORITY.indexOf(f); return i < 0 ? 99 : i; };
kept.sort((a, b) => prio(a.fam) - prio(b.fam));
const final = [];
const finalBits = [];
let dupes = 0;
for (const c of kept) {
  const b = bits(c.ids);
  let dup = false;
  for (let k = 0; k < final.length; k++) {
    const o = final[k];
    if (Math.abs(o.ids.length - c.ids.length) > 0.12 * Math.max(o.ids.length, c.ids.length)) continue;
    const it = inter(b, finalBits[k]);
    if (it / (o.ids.length + c.ids.length - it) >= 0.88) { dup = true; break; }
  }
  if (dup) { dupes++; famStats[c.fam].dup = (famStats[c.fam].dup || 0) + 1; continue; }
  final.push(c); finalBits.push(b);
  famStats[c.fam].kept++;
}

// ---------- pick each prompt's Master Ball answer ----------
// It is one of the rarest answers, spread out so no single deep cut is the
// Master Ball everywhere. Prompts with the fewest rare candidates choose first.
// A prompt that was in the last build keeps its Master Ball (when that answer is still in it),
// so adding prompts doesn't reshuffle answers players have already seen.
const prevTop = new Map();
try {
  const box = {};
  new Function('window', fs.readFileSync(path.join(__dirname, '..', 'data.js'), 'utf8'))(box);
  // a prompt whose wording changed is still found by the text its family gave it
  const was = Object.fromEntries(Object.entries(box.DITTO.was || {}).map(([k, i]) => [box.DITTO.p[i][0], k]));
  for (const p of box.DITTO.p) { const ids = IDS.decode(p[4], box.DITTO.v, p[7]); const e = box.DITTO.e[ids[ids.length - 1]]; prevTop.set(was[p[0]] || p[0], e[0] + '|' + e[1]); }
} catch (e) { /* first build */ }
const entByKey = new Map(E.list.map((e, i) => [e.k + '|' + e.n, i]));
// Only while it's still one of the rarest answers (bottom quarter); otherwise pick again.
const pinnedTop = c => { const id = entByKey.get(prevTop.get(c.text)); const r = id == null ? -1 : c.ids.indexOf(id); return r >= Math.floor(c.ids.length * 0.75) ? id : null; };
const topCount = new Map();
const order = final.map((c, k) => k).sort((a, b) => final[a].ids.length - final[b].ids.length || hash(final[a].text) - hash(final[b].text));
order.sort((a, b) => (pinnedTop(final[a]) == null) - (pinnedTop(final[b]) == null));
let pinnedN = 0;
for (const k of order) {
  const c = final[k], n = c.ids.length;
  const pin = pinnedTop(c);
  if (pin != null) {
    c.ids = c.ids.filter(i => i !== pin).concat(pin);
    topCount.set(pin, (topCount.get(pin) || 0) + 1); pinnedN++;
    continue;
  }
  const K = Math.max(12, Math.round(n * 0.08));
  // prefer a real species/move/etc. from the bottom quarter over an alternate form
  const plain = c.ids.slice(Math.floor(n * 0.75)).filter(i => E.list[i].k !== 'f');
  const pool = plain.length ? plain.slice(-K) : c.ids.slice(n - K);
  let best = null, bestKey = Infinity;
  for (const id of pool) {
    const key = (topCount.get(id) || 0) * 1e10 + hash(c.text + '#' + id);
    if (key < bestKey) { bestKey = key; best = id; }
  }
  c.ids = c.ids.filter(i => i !== best).concat(best);
  topCount.set(best, (topCount.get(best) || 0) + 1);
}
console.log('kept Master Ball', pinnedN, 'distinct ones', topCount.size, 'max reuse', Math.max(...topCount.values()));

// ---------- output ----------
const used = new Set(); for (const c of final) for (const i of c.ids) used.add(i);
// Every entity stays in the lexicon so typed answers are always recognized, even when wrong.
const ents = E.list.map(e => {
  const r = [e.k, e.n, e.al.join('|')];
  if (e.k === 'f') r.push(E.id('p:' + require('./lib/data').speciesByName[e.ref.base.normalize('NFC')].sid));
  return r;
});
// Generation tags (for practice's generation focus), read off the prompt's wording.
const REGION_GEN = { Kanto: 1, Johto: 2, Hoenn: 3, Sinnoh: 4, Unova: 5, Kalos: 6, Alola: 7, Galar: 8, Hisui: 8, Paldea: 9, Kitakami: 9, Blueberry: 9,
  'Crown Tundra': 8, 'Isle of Armor': 8, 'Red, Blue': 1, Yellow: 1, 'Gold, Silver': 2, Crystal: 2, Ruby: 3, Sapphire: 3, Emerald: 3, FireRed: 3, LeafGreen: 3,
  Diamond: 4, Pearl: 4, Platinum: 4, HeartGold: 4, SoulSilver: 4, 'Black & White': 5, 'Black 2': 5, 'X & Y': 6, 'Omega Ruby': 6, 'Sun & Moon': 7, 'Ultra Sun': 7,
  "Let's Go": 7, 'Sword & Shield': 8, 'Brilliant Diamond': 8, 'Legends: Arceus': 8, 'Scarlet & Violet': 9, 'Game Boy Advance': 3 };
function genTags(c) {
  const g = new Set((c.tags || []).filter(t => /^g\d$/.test(t)).map(t => +t[1]));
  const t = c.text.replace(/\(from before Gen \d\)|before Gen(eration)? \d/g, '');
  for (const [k, v] of Object.entries(REGION_GEN)) if (t.includes(k)) g.add(v);
  for (const m of t.matchAll(/Gen(?:eration)?s? ((?:\d(?:,? (?:or |and |to |through )?|[-–])?)+)/g)) {
    const nums = m[1].match(/\d/g).map(Number);
    if (/\d (to|through) \d|\d[-–]\d/.test(m[1]) && nums.length === 2) for (let n = nums[0]; n <= nums[1]; n++) g.add(n);
    else nums.forEach(n => g.add(n));
  }
  return [...g].filter(n => n >= 1 && n <= 9).sort().map(n => 'g' + n);
}
const CATS = ['types', 'matchups', 'learnsets', 'moves', 'stats', 'pokedex', 'names', 'abilities', 'items', 'world'];
const FAMS = [...new Set(final.map(c => c.fam))];
// c.text stays the family's own text (scores and Master Balls hang on it); lib/wording.js decides what is shown.
// was: the earlier text of each prompt that reads differently now, so runs saved with it still open.
const was = {}, shownTexts = new Set();
const prompts = final.map((c, k) => {
  const { text, hint } = word(c);
  if (shownTexts.has(text)) throw new Error('two prompts read the same: ' + text);
  shownTexts.add(text);
  if (text !== c.text) was[c.text] = k;
  // ease: how many answers are household names (higher = friendlier prompt), capped at 99
  const ease = Math.min(99, c.ids.filter(i => E.list[i].pop >= 81).length);
  // the answers by tier (lib/ids.js)
  return [text, CATS.indexOf(c.cat), hint, genTags(c).concat((c.tags || []).filter(t => !/^g\d$/.test(t))).join(','), IDS.encodeTiers(c.ids, c.poke), FAMS.indexOf(c.fam), ease, c.poke];
});
for (const p of prompts) if (p[1] < 0) throw new Error('bad category for ' + p[0]);
// d: the Daily Encounter's prompts, 7 a day from its first day on
const days = planDays(final.map((c, k) => ({ text: c.text, shown: prompts[k][0], cat: c.cat, fam: c.fam, ids: c.ids, poke: c.poke, ease: prompts[k][6] })), i => E.list[i].k, E.list.length, process.argv.includes('--replan'));
// built: the day plus a short hash of the content, so two builds on one day still differ
const built = new Date().toISOString().slice(0, 10) + '.' + crypto.createHash('sha1').update(JSON.stringify([ents, prompts])).digest('hex').slice(0, 6);
// o: every entity id, most famous first; the game lists the answers inside a tier in this order
const fame = E.list.map((e, i) => i).sort((a, b) => E.list[b].pop - E.list[a].pop || (E.list[a].n < E.list[b].n ? -1 : E.list[a].n > E.list[b].n ? 1 : a - b));
// art: which game sprite belongs to each answer (catch.js turns these into addresses), in the order of its kind.
// lib/art.json has every file by name. Only what the game can't work out itself is shipped: f = forms' PokeAPI ids,
// i = items (0: the name as a slug, null: no sprite exists), c = trainers (1: the plain name, 0: none),
// b = the part of each trainer's picture that isn't empty (left, top, right, bottom, a character each; their host doesn't
// let a page measure it), m = moves' types.
const ART = require('./lib/art.json');
const TYPE18 = ['Normal', 'Fire', 'Water', 'Electric', 'Grass', 'Ice', 'Fighting', 'Poison', 'Ground', 'Flying', 'Psychic', 'Bug', 'Rock', 'Ghost', 'Dragon', 'Dark', 'Steel', 'Fairy'];
const slug = n => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’.]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const plain = n => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]/g, '');
const kind = k => E.list.filter(e => e.k === k);
const art = {
  f: kind('f').map(e => ART.forms[e.n] || 0),
  i: kind('i').map(e => { const f = ART.items[e.n]; return !f ? null : f === slug(e.n) ? 0 : f; }),
  c: kind('c').map(e => { const f = ART.characters[e.n]; return !f ? 0 : f === plain(e.n) ? 1 : f; }),
  b: kind('c').map(e => ART.trainerBoxes[ART.characters[e.n] || 'unknown'].map(v => String.fromCharCode(35 + v)).join('')).join('').replace(/\\/g, '~'),
  m: kind('m').map(e => String.fromCharCode(97 + Math.max(0, TYPE18.indexOf(e.ref.type)))).join(''),
};
kind('p').forEach((e, i) => { if (e.ref.num !== i + 1) throw new Error('Pokémon out of Pokédex order: ' + e.n); });
const out = 'window.DITTO=' + JSON.stringify({ v: 3, built, cats: CATS, fams: FAMS, e: ents, o: IDS.encode(fame), art, was, d: IDS.encode(days.flat()), p: prompts }) + ';\n';
fs.writeFileSync(path.join(__dirname, '..', 'data.js'), out);

console.log('candidates', cands.length, 'kept', final.length, 'dupes', dupes, 'entities', ents.length, 'bytes', out.length);
console.table(famStats);
const byCat = {}; for (const c of final) byCat[c.cat] = (byCat[c.cat] || 0) + 1; console.log(byCat);
const pokeHist = {}; for (const c of final) pokeHist[c.poke] = (pokeHist[c.poke] || 0) + 1; console.log('Poké Ball sizes', pokeHist);
const sizes = final.map(c => c.ids.length).sort((a, b) => a - b);
console.log('answers: min', sizes[0], 'median', sizes[sizes.length >> 1], 'max', sizes[sizes.length - 1], 'total', sizes.reduce((a, b) => a + b, 0));
if (REPORT) {
  const lines = final.map(c => {
    const n = c.ids.length; const nm = i => E.list[i].n;
    return `[${c.fam}] ${c.text} (${n})\n   common: ${c.ids.slice(0, 3).map(nm).join(', ')}\n   uncommon: ${c.ids.slice(3, 9).map(nm).join(', ')}…\n   master: ${nm(c.ids[n - 1])}`;
  });
  fs.writeFileSync(path.join(__dirname, 'cache', 'report.txt'), lines.join('\n'));
  console.log('wrote cache/report.txt');
}
