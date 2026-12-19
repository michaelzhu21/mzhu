// Builds ../data.js (window.DITTO) from the families in lib/.
// Usage: node build.js [--report]
const fs = require('fs');
const path = require('path');
const E = require('./lib/entities');
require('./lib/world'); // places and people (adds entities + families)
require('./lib/families2');
require('./lib/families3');
const { families } = require('./lib/families');

const MIN = 200, MAX = 650;
const REPORT = process.argv.includes('--report');

// ---------- collect ----------
const cands = [];
for (const fam of families) {
  let got;
  try { got = fam.fn(); } catch (e) { console.error('family failed:', fam.name); throw e; }
  for (const c of got) { c.fam = fam.name; cands.push(c); }
}

// ---------- filter + rank ----------
const famStats = {};
const kept = [];
for (const c of cands) {
  const ids = [...new Set(c.ids)];
  const st = famStats[c.fam] = famStats[c.fam] || { cand: 0, small: 0, big: 0, kept: 0 };
  st.cand++;
  if (ids.length < MIN) { st.small++; continue; }
  if (ids.length > (c.max || MAX)) { st.big++; continue; }
  const sc = new Map(ids.map(i => [i, c.score(i)]));
  ids.sort((a, b) => (sc.get(b) - sc.get(a)) || (E.list[b].pop - E.list[a].pop) || (E.list[a].n < E.list[b].n ? -1 : 1));
  kept.push({ ...c, ids });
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

// ---------- output ----------
const used = new Set(); for (const c of final) for (const i of c.ids) used.add(i);
// Every entity stays in the lexicon so typed answers are always recognized, even when wrong.
const ents = E.list.map(e => {
  const r = [e.k, e.n, e.al.join('|')];
  if (e.k === 'f') r.push(E.id('p:' + require('./lib/data').speciesByName[e.ref.base.normalize('NFC')].sid));
  return r;
});
const CATS = ['types', 'matchups', 'learnsets', 'moves', 'stats', 'pokedex', 'names', 'abilities', 'items', 'world'];
const FAMS = [...new Set(final.map(c => c.fam))];
const prompts = final.map(c => {
  // ease: how well-known the dozen most common answers are (higher = friendlier prompt)
  const top = c.ids.slice(0, 12).map(i => E.list[i].pop);
  const ease = Math.round(top.reduce((a, b) => a + b, 0) / top.length);
  // ids as base-36, comma separated
  return [c.text, CATS.indexOf(c.cat), c.hint || '', (c.tags || []).join(','), c.ids.map(i => i.toString(36)).join(','), FAMS.indexOf(c.fam), ease];
});
for (const p of prompts) if (p[1] < 0) throw new Error('bad category for ' + p[0]);
const out = 'window.DITTO=' + JSON.stringify({ v: 1, built: new Date().toISOString().slice(0, 10), cats: CATS, fams: FAMS, e: ents, p: prompts }) + ';\n';
fs.writeFileSync(path.join(__dirname, '..', 'data.js'), out);

console.log('candidates', cands.length, 'kept', final.length, 'dupes', dupes, 'entities', ents.length, 'bytes', out.length);
console.table(famStats);
const byCat = {}; for (const c of final) byCat[c.cat] = (byCat[c.cat] || 0) + 1; console.log(byCat);
const sizes = final.map(c => c.ids.length).sort((a, b) => a - b);
console.log('answers: min', sizes[0], 'median', sizes[sizes.length >> 1], 'max', sizes[sizes.length - 1], 'total', sizes.reduce((a, b) => a + b, 0));
if (REPORT) {
  const lines = final.map(c => {
    const n = c.ids.length; const nm = i => E.list[i].n;
    return `[${c.fam}] ${c.text} (${n})\n   common: ${c.ids.slice(0, 3).map(nm).join(', ')}\n   uncommon: ${c.ids.slice(3, 9).map(nm).join(', ')}…\n   shiny: ${nm(c.ids[n - 1])}`;
  });
  fs.writeFileSync(path.join(__dirname, 'cache', 'report.txt'), lines.join('\n'));
  console.log('wrote cache/report.txt');
}
