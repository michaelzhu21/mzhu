// ditto.io shared engine: tiers, balls, the Pokédex index and answer matching, the scenery,
// and the answer list. Loaded by every page before its own script.
// ---------------- constants ----------------
const TIERS = [
  { name: 'Poké Ball', pts: 10, c: 'var(--t0)', hex: '#ec4a52', emo: '🔴' },
  { name: 'Great Ball', pts: 30, c: 'var(--t1)', hex: '#3a7ff0', emo: '🔵' },
  { name: 'Ultra Ball', pts: 60, c: 'var(--t2)', hex: '#e8a400', emo: '🟡' },
  { name: 'Dusk Ball', pts: 85, c: 'var(--t3)', hex: '#1f9d62', emo: '🟢' },
  { name: 'Master Ball', pts: 100, c: 'var(--t4)', hex: '#8c4ef0', emo: '🟣' },
];
const CAT_LABEL = { types: 'Types', matchups: 'Matchups', learnsets: 'Learnsets', moves: 'Moves', stats: 'Stats & size', pokedex: 'Pokédex', names: 'Names', abilities: 'Abilities', items: 'Items', world: 'People & places' };
const KIND_WORD = { p: 'a Pokémon', f: 'a Pokémon', m: 'a move', a: 'an Ability', i: 'an item', l: 'a place', c: 'a character', z: 'a Z-Move or Max Move' };
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Animations: the player's own choice, or else what the device asks for ('ask': it wants less motion and
// the player hasn't said otherwise, so the home page offers to turn them on). site.css reads data-motion.
let reduced = false;
function setMotion(choice) {
  try { if (choice) localStorage.setItem('ditto.motion', choice); else choice = localStorage.getItem('ditto.motion'); } catch (e) {}
  const m = choice || (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'ask' : 'on');
  document.documentElement.dataset.motion = m; reduced = m !== 'on';
  for (const b of document.querySelectorAll('[data-mo]')) b.setAttribute('aria-pressed', String((b.dataset.mo === 'on') === !reduced));
}
setMotion();
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => setMotion());
document.addEventListener('click', e => { const b = e.target.closest('[data-mo]'); if (b) setMotion(b.dataset.mo); });
const coarse = matchMedia('(pointer: coarse)').matches;
// iOS only opens the keyboard for focus inside a tap: hold it open on a hidden field until the answer box appears
const primeKeyboard = () => { if (coarse) try { $('kb').focus({ preventScroll: true }); } catch (e) {} };
const sleep = ms => new Promise(r => setTimeout(r, reduced ? 0 : ms));
// keeps hyphenated words whole, and a dangling "Normal- or" on one line
const nobr = s => esc(s).replace(/[^\s(]+-[^\s,)]+/g, '<span class="nw">$&</span>').replace(/([^\s>]+-) (or|and|to|nor) /g, '<span class="nw">$1 $2</span> ');
// When a phone's keyboard comes up, the browser scrolls the answer box into view. This widens the
// box's scroll margin up to the prompt, so the prompt stays on screen above the keyboard too.
function keepInView(input, top) {
  const d = input.getBoundingClientRect().top - top.getBoundingClientRect().top + 10;
  input.style.scrollMarginTop = top.offsetParent ? Math.max(0, Math.min(Math.round(d), 230)) + 'px' : '';
}
const ord = n => { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };

// keeps the game files on the device after the first visit, so later visits open at once and offline
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

// ---------------- balls ----------------
// The games' own art, from PokeAPI's sprite collection: jsDelivr's copy first, GitHub's if that fails.
// If neither loads (offline on a first visit), a drawn ball takes its place.
const SPRITE_HOSTS = ['https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/', 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/'];
const BALL_FILE = ['poke-ball', 'great-ball', 'ultra-ball', 'dusk-ball', 'master-ball'], BALL_ALT = { safari: 'safari-ball', plain: 'premier-ball', miss: 'premier-ball' };
const ballKey = t => typeof t === 'number' && t < 0 ? 'miss' : t;
const ballFile = t => 'items/' + (BALL_ALT[t] || BALL_FILE[t]) + '.png';
function ball(t) {
  t = ballKey(t);
  return '<img class="ball" data-b="' + t + '" alt="" width="40" height="40" draggable="false" crossorigin="anonymous" src="' + SPRITE_HOSTS[0] + ballFile(t).replace('items/', 'items/dream-world/') + '">';
}
document.addEventListener('error', e => {
  const im = e.target; if (!im.dataset || !im.dataset.b) return;
  if (im.src.startsWith(SPRITE_HOSTS[0])) { im.src = SPRITE_HOSTS[1] + im.src.slice(SPRITE_HOSTS[0].length); return; }
  const d = document.createElement('div'), b = im.dataset.b; d.innerHTML = drawnBall(/^\d$/.test(b) ? +b : b);
  if (im.getAttribute('style')) d.firstChild.setAttribute('style', im.getAttribute('style'));
  im.replaceWith(d.firstChild);
}, true);
const STROKE = 'currentColor';
const BALLS = [
  { top: '#ec3342', marks: '' },
  { top: '#3a7ff0', marks: '<path d="M7 14.5 13.5 9.5 15 13z M33 14.5 26.5 9.5 25 13z" fill="#ec3342"/>' },
  { top: '#2b2a3a', marks: '<path d="M11.5 8.5v10M28.5 8.5v10" stroke="#ffc400" stroke-width="3.6" stroke-linecap="round"/>' },
  { top: '#239a63', marks: '<path d="M12.6 4.2a17.5 17.5 0 0 1 14.8 0L24.6 12.6h-9.2z" fill="#1d2b2a"/><path d="M4.4 15.6 9.2 7.8l4.4 6.4-2.4 4.2z M35.6 15.6 30.8 7.8l-4.4 6.4 2.4 4.2z" fill="#ff8a2b"/>' },
  { top: '#8c4ef0', marks: '<circle cx="11.5" cy="12.5" r="3.2" fill="#ff7ab8"/><circle cx="28.5" cy="12.5" r="3.2" fill="#ff7ab8"/>' },
];
const SPECIAL = {
  safari: { top: '#5f9e45', marks: '<path d="M9 12c2-3 5-3 6 0M24 9c2-2 5-1 6 2M17 6c1 2 3 2 4 0" stroke="#2e5d22" stroke-width="2.4" fill="none" stroke-linecap="round"/>' },
  plain: { top: '#cfd3d9', marks: '' },
  miss: { top: '#aab0b8', marks: '' },
};
function drawnBall(t) {
  const b = typeof t === 'string' ? SPECIAL[t] : t < 0 ? SPECIAL.miss : BALLS[t];
  return '<svg class="ball" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17.5" fill="#fff"/><path d="M2.5 20a17.5 17.5 0 0 1 35 0z" fill="' + b.top + '"/>' + b.marks +
    '<path d="M8.6 14.2a12.6 12.6 0 0 1 8.2-7.4" stroke="#fff" stroke-opacity=".5" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
    '<circle cx="20" cy="20" r="17.5" fill="none" stroke="' + STROKE + '" stroke-width="2"/><path d="M2.5 20h12.2M25.3 20h12.2" stroke="' + STROKE + '" stroke-width="2"/><circle cx="20" cy="20" r="5.3" fill="#fff" stroke="' + STROKE + '" stroke-width="2"/></svg>';
}

// ---------------- data ----------------
let DATA = null, ENT = [], PROMPTS = [], INDEX = new Map(), KEYS = [], BYTEXT = new Map(), BYNAME = new Map();
const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/♀/g, 'f').replace(/♂/g, 'm').replace(/&/g, 'and').replace(/[^a-z0-9]/g, '');

function indexData() {
  DATA = window.DITTO;
  ENT = DATA.e.map(([k, n, al, base]) => ({ k, n, al: al ? al.split('|') : [], base, nk: norm(n) }));
  PROMPTS = DATA.p.map(([t, c, h, tags, ids, fam, ease, poke], i) => ({ i, t, cat: DATA.cats[c], h, tags: tags ? tags.split(',') : [], raw: ids, fam, ease, poke: poke || 3 }));
  ENT.forEach((e, i) => {
    for (const s of [e.n, ...e.al]) {
      const k = norm(s); if (!k) continue;
      if (!INDEX.has(k)) INDEX.set(k, []);
      const a = INDEX.get(k); if (!a.includes(i)) a.push(i);
    }
  });
  KEYS = [...INDEX.keys()];
  PROMPTS.forEach(p => BYTEXT.set(p.t, p.i));
  // runs saved before a prompt was reworded still find it
  for (const [t, i] of Object.entries(DATA.was || {})) if (!BYTEXT.has(t)) BYTEXT.set(t, i);
  ENT.forEach((e, i) => { const k = e.k + '|' + e.n; if (!BYNAME.has(k)) BYNAME.set(k, i); });
}
// each page names its data file in a preload link, so the download starts with the page
const DATA_SRC = (document.querySelector('link[rel=preload][as=script]') || { href: 'data.js' }).href;
// A dropped connection gets two more tries before the page says so, and another when the device
// comes back online. The function returned tries once more at once, after a failure.
function addScript(src, done, fail) {
  let tries = 0, s = null, failed = false;
  const go = () => {
    failed = false; removeEventListener('online', go);
    if (s) s.remove();
    s = document.createElement('script'); s.src = src;
    s.onload = done;
    s.onerror = () => { if (++tries < 3) return setTimeout(go, tries * 1500); failed = true; addEventListener('online', go); fail && fail(); };
    document.body.appendChild(s);
  };
  go();
  return () => { if (failed) { tries = 2; go(); } };
}
function loadData(done, fail, src) {
  if (window.DITTO) { indexData(); done(); return () => {}; }
  return addScript(src || DATA_SRC, () => { indexData(); done(); }, fail);
}

// How answers are stored is in build/lib/ids.js. v3: the Poké Ball ids in order, then the Great,
// Ultra and Dusk Ball sets as gaps between sorted ids (listed here most famous first, by DATA.o),
// then the Master Ball. v2 was every id in rank order, two characters each; v1 was base 36.
const ID_AT = new Int16Array(128).fill(-1); { let k = 0; for (let c = 33; c < 127; c++) if (c !== 34 && c !== 92) ID_AT[c] = k++; }
let FAME = null;
const id2 = (r, i) => ID_AT[r.charCodeAt(i)] * 92 + ID_AT[r.charCodeAt(i + 1)];
function ids(p) {
  if (!p.ids) {
    const r = p.raw;
    if (DATA.v >= 3) {
      if (!FAME) { const o = DATA.o; FAME = new Int32Array(ENT.length); for (let i = 0; i < o.length; i += 2) FAME[id2(o, i)] = i >> 1; }
      const out = []; let i = 0;
      for (; i < 2 * p.poke; i += 2) out.push(id2(r, i));
      for (let t = 0; t < 3; t++, i++) {
        const set = []; let prev = -1, hi = 0;
        for (; r.charCodeAt(i) !== 32; i++) { const d = ID_AT[r.charCodeAt(i)]; if (d >= 46) hi = hi * 46 + d - 46; else { prev += hi * 46 + d + 1; set.push(prev); hi = 0; } }
        set.sort((a, b) => FAME[a] - FAME[b]);
        for (const id of set) out.push(id);
      }
      out.push(id2(r, i));
      p.ids = out;
    } else if (DATA.v >= 2) { p.ids = new Array(r.length >> 1); for (let i = 0; i < r.length; i += 2) p.ids[i >> 1] = id2(r, i); }
    else p.ids = r.split(',').map(x => parseInt(x, 36));
    p.rank = new Map(p.ids.map((id, r) => [id, r])); p.formLevel = p.ids.some(id => ENT[id].k === 'f');
  }
  return p.ids;
}
// just the Dusk Ball and Master Ball answers, read straight from the stored text, so comparing hundreds of prompts is cheap
function rareIds(p) {
  if (!p.rare) {
    const [, , set, top] = p.raw.split(' '), out = [id2(top, 0)];
    for (let i = 0, prev = -1, hi = 0; i < set.length; i++) { const d = ID_AT[set.charCodeAt(i)]; if (d >= 46) hi = hi * 46 + d - 46; else { prev += hi * 46 + d + 1; out.push(prev); hi = 0; } }
    p.rare = out;
  }
  return p.rare;
}
// tiers: the prompt's most common answers are Poké Ball (how many is set per prompt, usually
// 2 to 9), exactly one Master Ball, the rest split 20 / 35 / 45 by rank
function tierOf(rank, n, k) {
  if (rank < k) return 0;
  if (rank === n - 1) return 4;
  const rest = n - k - 1, r = rank - k;
  const u = Math.round(rest * 0.2), ra = Math.round(rest * 0.35);
  return r < u ? 1 : r < u + ra ? 2 : 3;
}
function tierCounts(n, k) { const c = [0, 0, 0, 0, 0]; for (let r = 0; r < n; r++) c[tierOf(r, n, k)]++; return c; }

// ---------------- matching ----------------
function dist(a, b, max) {
  const la = a.length, lb = b.length;
  if (Math.abs(la - lb) > max) return max + 1;
  let p2 = null, p = Array.from({ length: lb + 1 }, (_, j) => j);
  for (let i = 1; i <= la; i++) {
    const c = [i]; let best = i;
    for (let j = 1; j <= lb; j++) {
      let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (p2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
      c.push(v); if (v < best) best = v;
    }
    if (best > max) return max + 1;
    p2 = p; p = c;
  }
  return p[lb];
}
function candidates(text) {
  const k = norm(text);
  if (!k) return { exact: [], fuzzy: [] };
  if (INDEX.has(k)) return { exact: INDEX.get(k), fuzzy: [] };
  const max = k.length <= 4 ? 0 : k.length <= 7 ? 1 : 2;
  if (!max) return { exact: [], fuzzy: [] };
  let best = max + 1, out = [];
  for (const key of KEYS) {
    if (Math.abs(key.length - k.length) > max) continue;
    const d = dist(k, key, Math.min(max, best));
    if (d < best) { best = d; out = [...INDEX.get(key)]; }
    else if (d === best && d <= max) for (const x of INDEX.get(key)) if (!out.includes(x)) out.push(x);
  }
  return { exact: [], fuzzy: best <= max ? out : [] };
}
function judge(text, p) {
  ids(p);
  const { exact, fuzzy } = candidates(text);
  const pool = exact.length ? exact : fuzzy;
  if (!pool.length) return { ok: false, msg: /^(sea)?route\d+$/.test(norm(text)) ? 'Numbered routes don\'t count.' : 'Not in our Pokédex. Check the spelling.' };
  const inSet = id => p.rank.has(id);
  const lift = id => (!p.formLevel && ENT[id].k === 'f' && ENT[id].base != null) ? ENT[id].base : id;
  for (const id of pool) { const x = lift(id); if (inSet(x)) return { ok: true, id: x, fuzzy: !exact.length }; }
  const id = pool[0], e = ENT[id];
  const want = kindWanted(p);
  if (e.k === 'z') return { ok: false, msg: e.n + ' is a Z-Move or Max Move. Those don\'t count.' };
  if (!want.includes(e.k)) {
    const words = [...new Set('pfmailc'.split('').filter(k => want.includes(k)).map(k => KIND_WORD[k]))];
    const list = words.length > 1 ? words.slice(0, -1).join(', ') + ' or ' + words[words.length - 1] : words[0];
    return { ok: false, msg: e.n + ' is ' + KIND_WORD[e.k] + '. This one wants ' + list + '.' };
  }
  if (p.formLevel && e.k === 'p' && ENT.some((x, i) => x.k === 'f' && x.base === id && inSet(i)))
    return { ok: false, msg: 'Regular ' + e.n + ' doesn\'t fit, but one of its forms does.' };
  return { ok: false, msg: e.n + ' doesn\'t fit.' };
}
function kindWanted(p) {
  const ks = new Set(); for (const id of ids(p).slice(0, 40)) ks.add(ENT[id].k);
  if (ks.has('p')) ks.add('f'); if (ks.has('f')) ks.add('p');
  return [...ks];
}

function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function shuffled(arr, seed) { const r = mulberry(seed), a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// ---------------- places ----------------
// A run travels through eight places as its score climbs; home and stats rest on the first.
const BIOMES = ['route', 'forest', 'coast', 'cave', 'desert', 'snow', 'volcano', 'summit'];
const SKY = [0, 40, 110, 190, 280, 380, 480, 590];
// each kind of run has its own list of places: [names, points that reach them]. places.js adds the Safari Zone's.
const PLACES = { run: [BIOMES, SKY], daily: [BIOMES, SKY] };
const R = n => Math.round(n);
const rng = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;
// scenery is drawn in a 1200 x 400 box pinned to the bottom of the screen (phones see the middle third)
function hills(r, base, amp, n) {
  const pts = []; for (let i = 0; i <= n; i++) pts.push([1200 * i / n, base + (r() - .5) * 2 * amp]);
  let d = 'M0 400 L0 ' + R(pts[0][1]);
  for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], h = (x1 - x0) / 2; d += ' C' + R(x0 + h) + ' ' + R(y0) + ' ' + R(x1 - h) + ' ' + R(y1) + ' ' + R(x1) + ' ' + R(y1); }
  return d + ' L1200 400Z';
}
function pines(r, base, lo, hi, gap) {
  let d = 'M0 400 L0 ' + base, x = -gap * r() * .5;
  while (x < 1200 + gap) {
    const h = lo + r() * (hi - lo), w = h * .34, t = R(base - h * .42);
    d += ' L' + R(x - w) + ' ' + base + ' L' + R(x - w * .42) + ' ' + t + ' L' + R(x - w * .7) + ' ' + t + ' L' + R(x) + ' ' + R(base - h) + ' L' + R(x + w * .7) + ' ' + t + ' L' + R(x + w * .42) + ' ' + t + ' L' + R(x + w) + ' ' + base;
    x += gap * (.7 + r() * .6);
  }
  return d + ' L1200 ' + base + ' L1200 400Z';
}
function spikes(r, base, lo, hi, gap, down) {   // stalagmites, or stalactites hanging from a ceiling when down
  const edge = down ? 0 : 400, dir = down ? 1 : -1;
  let d = 'M0 ' + edge + ' L0 ' + base, x = r() * gap;
  while (x < 1200) { const w = gap * (.22 + r() * .25), h = lo + r() * (hi - lo); d += ' L' + R(x) + ' ' + base + ' L' + R(x + w) + ' ' + R(base + dir * h) + ' L' + R(x + 2 * w) + ' ' + base; x += 2 * w + gap * (.2 + r() * .8); }
  return d + ' L1200 ' + base + ' L1200 ' + edge + 'Z';
}
function grass(r, base) {
  let d = 'M0 400 L0 ' + base, x = 0;
  while (x < 1210) { const w = 6 + r() * 7, y = base + 5 * Math.sin(x / 110); d += ' L' + R(x + w * .5) + ' ' + R(y - 7 - r() * 16) + ' L' + R(x + w) + ' ' + R(y); x += w; }
  return d + ' L1200 400Z';
}
function mountains(r, base, n) {
  let d = 'M0 400 L0 ' + base, caps = '', x = -60;
  const step = 1200 / n;
  while (x < 1200 + step) {
    const h = 130 + r() * 110, w = step * (.6 + r() * .3), py = base - h, c = .3, cy = py + h * c;
    d += ' L' + R(x - w) + ' ' + base + ' L' + R(x) + ' ' + R(py) + ' L' + R(x + w) + ' ' + base;
    caps += 'M' + R(x) + ' ' + R(py) + ' L' + R(x + w * c) + ' ' + R(cy) + ' L' + R(x + w * c * .45) + ' ' + R(cy - h * .06) + ' L' + R(x + w * .05) + ' ' + R(cy + h * .03) + ' L' + R(x - w * c * .5) + ' ' + R(cy - h * .07) + ' L' + R(x - w * c) + ' ' + R(cy) + 'Z ';
    x += step * (.8 + r() * .4);
  }
  return [d + ' L1200 ' + base + ' L1200 400Z', caps];
}
function cloudbank(r, base, lo, hi) {
  let d = 'M0 400 L0 ' + base, x = 0;
  while (x < 1200) { const w = lo + r() * (hi - lo); d += ' A' + R(w / 2) + ' ' + R(w * .3) + ' 0 0 1 ' + R(x + w) + ' ' + base; x += w; }
  return d + ' L' + R(x) + ' 400Z';
}
function crystals(r, cx, base, n, size) {
  let body = '', lit = '';
  for (let i = 0; i < n; i++) {
    const a = -.6 + 1.2 * i / Math.max(1, n - 1) + (r() - .5) * .25, L = size * (.55 + r() * .6), w = L * .2;
    const bx = cx + (i - (n - 1) / 2) * w * 1.1, dx = Math.sin(a), dy = -Math.cos(a), px = Math.cos(a) * w, py = Math.sin(a) * w;
    const P = (k, s) => R(bx + dx * L * k + px * s) + ' ' + R(base + dy * L * k + py * s);
    body += 'M' + P(0, -1) + ' L' + P(.75, -1) + ' L' + P(1, 0) + ' L' + P(.75, 1) + ' L' + P(0, 1) + 'Z ';
    lit += 'M' + P(0, 0) + ' L' + P(.75, 0) + ' L' + P(1, 0) + ' L' + P(.75, 1) + ' L' + P(0, 1) + 'Z ';
  }
  return '<path class="za" d="' + body + '"/><path class="zb" d="' + lit + '"/>';
}
function cactus(x, base, h) {
  return '<path class="zc" stroke-width="13" d="M' + x + ' ' + (base + 6) + ' V' + (base - h) + '"/>' +
    '<path class="zc" stroke-width="9" d="M' + (x - 5) + ' ' + R(base - h * .38) + ' H' + (x - 17) + ' V' + R(base - h * .72) + ' M' + (x + 5) + ' ' + R(base - h * .52) + ' H' + (x + 16) + ' V' + R(base - h * .8) + '"/>';
}
const gr = (inner, defs) => '<svg class="gr" viewBox="0 0 1200 400" preserveAspectRatio="xMidYMax slice">' + (defs || '') + inner + '</svg>';
const path = (c, d) => '<path class="' + c + '" d="' + d + '"/>';
const SCENES = {
  route: r => gr(path('z1', hills(r, 228, 18, 5)) +
    [470, 745, 905].map((x, i) => '<rect class="z4" x="' + (x - 5) + '" y="' + (250 - i * 4) + '" width="10" height="60"/><circle class="z4" cx="' + x + '" cy="' + (238 - i * 4) + '" r="' + (26 - i * 3) + '"/>').join('') +
    path('z2', hills(r, 282, 15, 4)) + path('z3', grass(r, 338)) +
    Array.from({ length: 14 }, () => '<circle class="' + (r() < .5 ? 'za' : 'zb') + '" cx="' + R(r() * 1200) + '" cy="' + R(356 + r() * 36) + '" r="' + (2.5 + r() * 2).toFixed(1) + '"/>').join('')),
  forest: r => gr(path('z1', pines(r, 236, 50, 100, 34)) + path('z2', pines(r, 292, 80, 150, 50)) + path('z3', pines(r, 372, 130, 230, 88)) + path('z4', hills(r, 382, 6, 4))),
  coast: r => gr('<circle class="za" cx="700" cy="140" r="34"/>' + path('z4', 'M430 234 C470 204 560 196 640 234Z') +
    '<rect class="z1" x="0" y="232" width="1200" height="168"/>' + path('z2', hills(r, 298, 8, 6)) +
    Array.from({ length: 16 }, () => { const x = R(r() * 1160), y = R(248 + r() * 110); return '<path class="zl" d="M' + x + ' ' + y + ' q10 -5 20 0 q10 -5 20 0"/>'; }).join('') +
    path('z3', hills(r, 366, 9, 3))),
  cave: r => '<svg class="ce" viewBox="0 0 1200 110" preserveAspectRatio="xMidYMin slice">' + path('z1', hills(r, 16, 6, 6).replace('M0 400', 'M0 0').replace('L1200 400Z', 'L1200 0Z')) + path('z2', spikes(r, 10, 12, 72, 60, true)) + '</svg>' +
    gr(path('z1', hills(r, 262, 30, 6)) + path('z2', spikes(r, 342, 26, 120, 80)) + crystals(r, 470, 352, 4, 70) + crystals(r, 735, 356, 3, 54) + crystals(r, 1010, 354, 5, 80) + crystals(r, 190, 350, 3, 60) + path('z3', hills(r, 352, 7, 5))),
  desert: r => gr('<circle class="za" cx="560" cy="150" r="58"/>' + path('z1', hills(r, 246, 20, 4)) + cactus(475, 292, 74) + cactus(770, 286, 58) + cactus(1040, 290, 66) +
    path('z2', hills(r, 300, 15, 3)) + path('z3', hills(r, 352, 12, 3))),
  snow: r => { const [m, caps] = mountains(r, 300, 4); return gr(path('z1', m) + path('za', caps) + path('z2', hills(r, 318, 16, 4)) + path('z3', hills(r, 362, 10, 3))); },
  volcano: r => gr('<defs><radialGradient id="lavaG"><stop offset="0" style="stop-color:var(--glow)"/><stop offset="1" style="stop-color:var(--glow);stop-opacity:0"/></radialGradient>' +
    '<radialGradient id="smokeG"><stop offset="0" style="stop-color:var(--a2)"/><stop offset="1" style="stop-color:var(--a2);stop-opacity:0"/></radialGradient></defs>' +
    [[694, 92, 46], [718, 62, 58], [752, 34, 70], [800, 12, 84]].map(([x, y, rr]) => '<circle fill="url(#smokeG)" cx="' + x + '" cy="' + y + '" r="' + rr + '"/>').join('') +
    path('z1', hills(r, 272, 22, 5)) + '<circle cx="700" cy="138" r="90" fill="url(#lavaG)"/>' +
    path('z2', 'M330 400 C460 330 590 210 640 140 L668 150 L700 136 L732 152 L760 140 C810 210 940 330 1080 400Z') +
    path('zv', 'M684 152 C676 196 660 234 646 280') + path('zv', 'M722 154 C736 206 760 246 778 292') +
    path('z3', hills(r, 352, 14, 5))),
  summit: r => gr('<circle class="za" cx="760" cy="74" r="22"/>' +
    '<rect class="z4" x="380" y="292" width="440" height="40"/>' +
    [[416, 176, 0], [490, 156, 0], [564, 214, 1], [638, 156, 0], [712, 192, 1], [786, 170, 0]].map(([x, top, broken]) => (broken
      ? '<path class="z1" d="M' + (x - 12) + ' 292 V' + (top + 12) + ' L' + (x - 3) + ' ' + (top + 3) + ' L' + (x + 4) + ' ' + (top + 11) + ' L' + (x + 12) + ' ' + top + ' V292Z"/>'
      : '<rect class="z1" x="' + (x - 12) + '" y="' + (top + 7) + '" width="24" height="' + (285 - top) + '"/><rect class="z1" x="' + (x - 18) + '" y="' + top + '" width="36" height="8" rx="2"/>') +
      '<rect class="z1" x="' + (x - 17) + '" y="284" width="34" height="9" rx="2"/>').join('') +
    path('z2', cloudbank(r, 326, 70, 130)) + path('z3', cloudbank(r, 366, 90, 160))),
};
const DRESS = {}; // what stands in front of a place's scenery, if anything (places.js)
// sprites per place, and per kind: size px, seconds per loop, and where on screen they start (top %)
const SPRITES = {
  route: [['leaf', 5], ['petal', 3], ['cloud', 2]], forest: [['fly', 9], ['leaf', 3]], coast: [['bird', 3], ['glint', 8], ['cloud', 2]],
  cave: [['glim', 7], ['drip', 3], ['mote', 6]], desert: [['wisp', 6], ['tumble', 1]], snow: [['flake', 18]],
  volcano: [['ember', 11], ['ash', 5]], summit: [['star', 16], ['shoot', 1]],
};
const KIND = {
  leaf: [10, 16, 11, 17, -6, -4], petal: [6, 9, 12, 18, -6, -4], cloud: [24, 38, 70, 110, 5, 24], fly: [3, 5, 4, 8, 45, 94],
  bird: [16, 24, 24, 38, 8, 28], glint: [6, 10, 1.6, 3.2, 82, 97], glim: [7, 12, 1.8, 3.4, 80, 96], drip: [4, 6, 2.8, 4.4, 8, 10],
  mote: [2, 4, 9, 16, 20, 90], wisp: [8, 14, 5, 9, 60, 96], tumble: [16, 22, 14, 18, 90, 92], flake: [3, 7, 9, 16, -4, -3],
  ember: [3, 5, 6, 10, 100, 101], ash: [2, 4, 12, 18, -4, -3], star: [2, 5, 2, 4.5, 3, 60], shoot: [90, 130, 9, 13, 6, 30],
};
const placeName = k => typeof k === 'number' ? BIOMES[k] : k;
function biomeEl(k) {
  const sky = $('sky'), name = placeName(k);
  let el = sky.querySelector('.b-' + name);
  if (el) return el;
  const r = rng(Object.keys(SCENES).indexOf(name) * 7919 + 11);
  let spr = '';
  for (const [kind, n] of SPRITES[name]) {
    const [s0, s1, d0, d1, y0, y1] = KIND[kind];
    for (let i = 0; i < n; i++) {
      const d = d0 + Math.random() * (d1 - d0);
      spr += '<i class="sp k-' + kind + '" style="--x:' + (Math.random() * 100).toFixed(1) + ';--y:' + (y0 + Math.random() * (y1 - y0)).toFixed(1) + ';--s:' + (s0 + Math.random() * (s1 - s0)).toFixed(1) + 'px;--d:' + d.toFixed(1) + 's;--dl:' + (-Math.random() * d).toFixed(1) + 's"></i>';
    }
  }
  el = document.createElement('div');
  el.className = 'biome b-' + name; el.hidden = true;
  el.innerHTML = SCENES[name](r) + (DRESS[name] ? DRESS[name](r) : '') + '<div class="spr">' + spr + '</div>';
  sky.appendChild(el);
  return el;
}
let skyK = -1, skyEl = null;
// cut: swap at once instead of fading over (something else hides the change)
function showBiome(k, cut) {
  const el = biomeEl(k), prev = skyEl !== el ? skyEl : null;
  skyK = k; skyEl = el;
  clearTimeout(el.offT);
  for (const b of $('sky').querySelectorAll('.biome')) b.style.zIndex = b === el ? 2 : 1;
  el.hidden = false;
  if (cut) for (const b of [el, prev]) if (b) b.style.transition = 'none';
  if (!el.classList.contains('on')) { void el.offsetWidth; el.classList.add('on'); }
  if (cut) { if (prev) { clearTimeout(prev.offT); prev.classList.remove('on'); prev.hidden = true; } void el.offsetWidth; for (const b of [el, prev]) if (b) b.style.transition = ''; }
  else if (prev) { clearTimeout(prev.offT); prev.offT = setTimeout(() => { prev.classList.remove('on'); prev.hidden = true; }, reduced ? 0 : 1400); }
}
// run: true while a run (or its results) is on screen; then the sprites move
const placeAt = (pts, zone) => { const at = PLACES[zone || 'run'][1]; let k = 0; while (k + 1 < at.length && pts >= at[k + 1]) k++; return k; };
function setSky(pts, run, zone, cut) {
  const names = PLACES[zone || 'run'][0], k = placeAt(pts, zone);
  document.body.dataset.sky = k;
  document.body.classList.toggle('calm', !run);
  if (names[k] !== placeName(skyK)) showBiome(names[k], cut);
  // draw the next place ahead of time, while the page is idle, so reaching it costs no frame
  if (run && k + 1 < names.length && !$('sky').querySelector('.b-' + names[k + 1])) (window.requestIdleCallback || (f => setTimeout(f, 400)))(() => biomeEl(names[k + 1]));
  return k;
}
setSky(0, false);
// a catch: one soft glow that swells out from the ball and fades
function bloom(host, t) {
  if (reduced) return;
  const r = host.getBoundingClientRect(), b = document.createElement('i');
  b.className = 'bloom';
  b.style.cssText = 'left:' + (r.left + r.width / 2) + 'px;top:' + (r.top + r.height / 2) + 'px;--bc:' + TIERS[t].hex;
  $('sky').appendChild(b); setTimeout(() => b.remove(), 1300);
}

// Every accepted answer, most common first, in a scrolling list: search it, or show one rarity.
const KIND_TAG = { p: 'Pokémon', f: 'Pokémon', m: 'Move', a: 'Ability', i: 'Item', l: 'Place', c: 'Character' };
const ICON = [];
const icon = t => ICON[t] = ICON[t] || ball(t);
function answerBrowser(pd, p, mine) {
  const n = p.ids.length, counts = tierCounts(n, p.poke);
  const all = p.ids.map((id, r) => ({ id, r, t: tierOf(r, n, p.poke) }));
  const mixed = new Set(all.map(x => KIND_TAG[ENT[x.id].k])).size > 1;
  pd.insertAdjacentHTML('beforeend',
    '<div class="srch"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/></svg>' +
    '<input type="search" placeholder="Search all ' + n + ' answers" aria-label="Search the answers for this prompt" autocomplete="off" autocorrect="off" spellcheck="false"></div>' +
    '<div class="tf" role="group" aria-label="Show one rarity">' +
    '<button type="button" aria-pressed="true" data-t="-1" aria-label="All rarities, ' + n + ' answers"><span class="all">All</span><b>' + n + '</b></button>' +
    TIERS.map((T, t) => '<button type="button" aria-pressed="false" data-t="' + t + '" style="--tc:' + T.hex + '" title="' + T.name + '" aria-label="' + T.name + ', ' + counts[t] + (counts[t] === 1 ? ' answer' : ' answers') + '">' + icon(t) + '<b>' + counts[t] + '</b></button>').join('') +
    '</div><p class="amsg" aria-live="polite"></p><ol class="alist" tabindex="0" aria-label="Accepted answers, most common first"></ol>');
  const inp = pd.querySelector('.srch input'), tf = pd.querySelector('.tf'), msg = pd.querySelector('.amsg'), ol = pd.querySelector('.alist');
  let tier = -1, shown = all, drawn = 0;
  const row = x => '<li' + (x.id === mine ? ' class="me"' : '') + '><span class="n">' + (x.r + 1) + '</span>' + icon(x.t) +
    '<span class="w">' + esc(ENT[x.id].n) + (x.id === mine ? '<span class="you">You</span>' : '') + (mixed ? '<span class="k">' + KIND_TAG[ENT[x.id].k] + '</span>' : '') + '</span>' +
    '<span class="lb">' + TIERS[x.t].name + ' · ' + TIERS[x.t].pts + '</span></li>';
  const draw = upTo => {
    const end = Math.min(shown.length, upTo); let h = '';
    for (let i = drawn; i < end; i++) h += row(shown[i]);
    if (h) ol.insertAdjacentHTML('beforeend', h);
    drawn = end;
  };
  ol.addEventListener('scroll', () => { if (drawn < shown.length && ol.scrollTop + ol.clientHeight > ol.scrollHeight - 800) draw(drawn + 100); }, { passive: true });
  function update(keepScroll) {
    const q = inp.value.trim(), k = norm(q);
    let list = tier < 0 ? all : all.filter(x => x.t === tier), note;
    if (k) {
      const j = q.length >= 2 ? judge(q, p) : { ok: false };
      const match = arr => {
        const hit = [], pre = [], mid = [];
        for (const x of arr) {
          const nk = ENT[x.id].nk;
          if (j.ok && x.id === j.id) hit.push(x); else if (nk.startsWith(k)) pre.push(x); else if (nk.includes(k)) mid.push(x);
        }
        return hit.concat(pre, mid);
      };
      list = match(list);
      const other = !list.length && tier >= 0 ? match(all).length : 0;
      if (list.length) note = list.length + (list.length === 1 ? ' match' : ' matches') + (tier < 0 ? '.' : ' among ' + TIERS[tier].name + ' answers.');
      else if (other) note = 'No ' + TIERS[tier].name + ' answers match. ' + other + ' in other rarities: switch to All.';
      else note = q.length >= 2 ? j.msg : 'No answers start that way.';
    } else note = tier < 0 ? 'All ' + n + ' answers, most common first.' : list.length + ' ' + TIERS[tier].name + (list.length === 1 ? ' answer, ' + TIERS[tier].pts + ' points.' : ' answers, ' + TIERS[tier].pts + ' points each.');
    msg.textContent = note;
    shown = list; drawn = 0; ol.innerHTML = '';
    if (!list.length) { ol.innerHTML = '<li class="none">Nothing here.</li>'; return; }
    const at = mine != null && !k ? list.findIndex(x => x.id === mine) : -1;
    draw(Math.max(60, at + 30));
    if (!keepScroll) ol.scrollTop = 0;
    if (at >= 0) { const me = ol.querySelector('.me'); if (me) ol.scrollTop = me.offsetTop - (ol.clientHeight - me.offsetHeight) / 2; }
  }
  inp.addEventListener('input', () => update());
  tf.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    tier = +b.dataset.t;
    for (const x of tf.children) x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
    update();
  });
  update();
}
// a catch on the results screen: a few sparks fly out of the ball
function burst(host, t) {
  if (reduced) return;
  const n = [0, 6, 9, 12, 16][t];
  const cols = t === 4 ? ['#8c4ef0', '#ff7ab8', '#ffcf3d'] : [TIERS[t].hex];
  for (let i = 0; i < n; i++) {
    const s = document.createElement('i');
    s.className = 'spark' + (t === 4 && i % 3 === 0 ? ' st' : '');
    const a = Math.random() * Math.PI * 2, d = 34 + Math.random() * (t >= 3 ? 70 : 46);
    s.style.cssText = '--dx:' + (Math.cos(a) * d).toFixed(1) + 'px;--dy:' + (Math.sin(a) * d).toFixed(1) + 'px;--r:' + Math.round(Math.random() * 360) + 'deg;background:' + cols[i % cols.length] + ';animation-delay:' + Math.round(Math.random() * 80) + 'ms';
    host.appendChild(s); setTimeout(() => s.remove(), 1000);
  }
}
