// Solo runs only: the Safari Zone's own six places and the Pokémon roaming them, the entrance to each
// kind of run, and the trip to the next place when a catch brings enough points.
// Pokémon are the games' own animated sprites, loaded when needed from PokeAPI's collection.

// ---------------- Safari Zone scenery ----------------
// Same 1200 x 400 box as core.js. Each place has two layers that slide at different speeds as the set
// goes on, like walking in: far (SCENES) and near (DRESS), with Pokémon in between.
PLACES.safari = [['sz-plains', 'sz-savanna', 'sz-wetland', 'sz-jungle', 'sz-peak', 'sz-meadow'], [0, 60, 150, 260, 380, 500]];
const PLACE_NAME = {
  route: 'Quiet Route', forest: 'Deep Forest', coast: 'Open Coast', cave: 'Crystal Cave', desert: 'Dry Dunes', snow: 'Snowfield', volcano: 'Volcano', summit: 'Cloud Summit',
  'sz-plains': 'Plains', 'sz-savanna': 'Savanna', 'sz-wetland': 'Wetland', 'sz-jungle': 'Jungle', 'sz-peak': 'Rocky Peak', 'sz-meadow': 'Night Meadow',
};
const layer = (cls, inner) => '<svg class="gr ' + cls + '" viewBox="0 0 1200 400" preserveAspectRatio="xMidYMax slice">' + inner + '</svg>';
const pick = (r, a, b) => a + r() * (b - a);
// flat-topped savanna tree: a forked trunk under wide, thin crowns
function acacia(x, base, h, lean) {
  const l = lean || 1, crown = (cx, cy, w, t) => 'M' + R(cx - w) + ' ' + R(cy) + ' Q' + R(cx - w * .66) + ' ' + R(cy - t) + ' ' + R(cx - w * .1) + ' ' + R(cy - t) + ' Q' + R(cx + w * .7) + ' ' + R(cy - t * 1.02) + ' ' + R(cx + w) + ' ' + R(cy) + ' Q' + R(cx + w * .3) + ' ' + R(cy + t * .34) + ' ' + R(cx - w) + ' ' + R(cy) + 'Z ';
  const fork = R(base - h * .42), tw = h * .055;
  return '<path class="zt" stroke-width="' + tw.toFixed(1) + '" d="M' + x + ' ' + (base + 4) + ' C' + R(x + 3 * l) + ' ' + R(base - h * .2) + ' ' + R(x - 4 * l) + ' ' + R(base - h * .3) + ' ' + R(x + 2 * l) + ' ' + fork + '"/>' +
    '<path class="zt" stroke-width="' + (tw * .62).toFixed(1) + '" d="M' + R(x + 2 * l) + ' ' + fork + ' Q' + R(x - h * .1 * l) + ' ' + R(base - h * .62) + ' ' + R(x - h * .3 * l) + ' ' + R(base - h * .78) + ' M' + R(x + 2 * l) + ' ' + fork + ' Q' + R(x + h * .08 * l) + ' ' + R(base - h * .7) + ' ' + R(x + h * .1 * l) + ' ' + R(base - h * .9) + ' M' + R(x + 2 * l) + ' ' + fork + ' Q' + R(x + h * .2 * l) + ' ' + R(base - h * .56) + ' ' + R(x + h * .4 * l) + ' ' + R(base - h * .7) + '"/>' +
    path('zk', crown(x - h * .3 * l, base - h * .76, h * .34, h * .12) + crown(x + h * .4 * l, base - h * .68, h * .3, h * .1) + crown(x + h * .06 * l, base - h * .86, h * .5, h * .16));
}
function fence(x0, x1, y, r) {
  let d = '';
  for (let x = x0; x <= x1; x += 42) d += 'M' + x + ' ' + R(y + 6) + ' V' + R(y - 25 - r() * 3) + ' ';
  return '<path class="zw" stroke-width="5" d="' + d + '"/><path class="zw" stroke-width="3.4" d="M' + (x0 - 8) + ' ' + (y - 19) + ' H' + (x1 + 8) + ' M' + (x0 - 8) + ' ' + (y - 8) + ' H' + (x1 + 8) + '"/>';
}
function reeds(r, cx, base, n, spread) {
  let d = '', tips = '';
  for (let i = 0; i < n; i++) {
    const x = cx + (r() - .5) * spread, h = pick(r, 44, 92), lean = (r() - .5) * 26;
    d += 'M' + R(x) + ' ' + base + ' Q' + R(x + lean * .2) + ' ' + R(base - h * .6) + ' ' + R(x + lean) + ' ' + R(base - h) + ' ';
    if (i % 2) tips += '<ellipse class="z4" cx="' + R(x + lean) + '" cy="' + R(base - h) + '" rx="3.6" ry="11" transform="rotate(' + R(lean * .8) + ' ' + R(x + lean) + ' ' + R(base - h) + ')"/>';
  }
  return '<path class="zr" stroke-width="3" d="' + d + '"/>' + tips;
}
function boulder(x, base, w, h) {
  return path('z4', 'M' + (x - w) + ' ' + (base + 6) + ' L' + R(x - w * .82) + ' ' + R(base - h * .55) + ' L' + R(x - w * .25) + ' ' + (base - h) + ' L' + R(x + w * .45) + ' ' + R(base - h * .86) + ' L' + (x + w) + ' ' + (base + 6) + 'Z') +
    path('zb', 'M' + R(x - w * .25) + ' ' + (base - h) + ' L' + R(x + w * .45) + ' ' + R(base - h * .86) + ' L' + R(x + w * .2) + ' ' + R(base - h * .5) + ' L' + R(x - w * .4) + ' ' + R(base - h * .52) + 'Z');
}
function mesas(r, base, n) {   // flat-topped rock, stepping down at the sides
  let d = 'M0 400 L0 ' + base, x = -40; const step = 1260 / n;
  while (x < 1200) {
    const w = step * pick(r, .5, .8), h = pick(r, 60, 130), s = w * .1;
    d += ' L' + R(x) + ' ' + base + ' L' + R(x + s) + ' ' + R(base - h * .45) + ' L' + R(x + s * 1.8) + ' ' + R(base - h * .5) + ' L' + R(x + s * 2.3) + ' ' + R(base - h) + ' L' + R(x + w - s * 2) + ' ' + R(base - h * 1.02) + ' L' + R(x + w - s * 1.4) + ' ' + R(base - h * .4) + ' L' + R(x + w) + ' ' + base;
    x += step;
  }
  return d + ' L1200 400Z';
}
const house = (x, y) => path('zt2', 'M' + (x - 44) + ' ' + y + ' V' + (y - 40) + ' H' + (x + 44) + ' V' + y + 'Z') + path('zo', 'M' + (x - 58) + ' ' + (y - 36) + ' L' + (x - 34) + ' ' + (y - 72) + ' H' + (x + 34) + ' L' + (x + 58) + ' ' + (y - 36) + 'Z') +
  '<rect class="z4" x="' + (x - 9) + '" y="' + (y - 28) + '" width="18" height="28" rx="2"/><rect class="zg" x="' + (x - 33) + '" y="' + (y - 27) + '" width="14" height="13" rx="2"/><rect class="zg" x="' + (x + 19) + '" y="' + (y - 27) + '" width="14" height="13" rx="2"/>';
const dots = (r, n, y0, y1) => Array.from({ length: n }, () => '<circle class="' + (r() < .5 ? 'za' : 'zb') + '" cx="' + R(r() * 1200) + '" cy="' + R(pick(r, y0, y1)) + '" r="' + pick(r, 2.4, 4.4).toFixed(1) + '"/>').join('');

Object.assign(SCENES, {
  'sz-plains': r => layer('far', path('z1', hills(r, 232, 16, 5)) + acacia(330, 262, 74) + acacia(905, 258, 88, -1) + path('z2', hills(r, 284, 9, 4)) +
    house(716, 292) + fence(24, 612, 306, r) + fence(822, 1190, 300, r)),
  'sz-savanna': r => layer('far', '<circle class="za" cx="585" cy="190" r="62"/>' + path('z1', 'M0 400 V236 L60 214 L190 210 L236 240 L330 250 L780 250 L846 228 L872 192 L1010 188 L1040 224 L1200 240 V400Z') + path('z2', hills(r, 272, 7, 4)) +
    acacia(120, 292, 126) + acacia(462, 284, 104, -1) + acacia(768, 290, 158) + acacia(1086, 286, 112, -1)),
  'sz-wetland': r => layer('far', path('z1', hills(r, 214, 14, 6)) + path('z2', cloudbank(r, 244, 40, 90)) + '<rect class="zq" x="0" y="250" width="1200" height="150"/>' +
    Array.from({ length: 18 }, () => '<path class="zl" d="M' + R(r() * 1160) + ' ' + R(pick(r, 262, 340)) + ' h' + R(pick(r, 18, 60)) + '"/>').join('') +
    '<path class="zw" stroke-width="6" d="M668 296 V262 M770 296 V262 M812 288 V262 M900 288 V262 M990 288 V262 M1080 288 V262 M1170 288 V262"/><rect class="zt2" x="646" y="256" width="560" height="7"/>' + house(718, 257)),
  'sz-jungle': r => '<svg class="ce" viewBox="0 0 1200 110" preserveAspectRatio="xMidYMin slice">' + path('z2', cloudbank(r, 34, 60, 120).replace('M0 400 L0 34', 'M0 0 L0 34').replace(/ 0 0 1 /g, ' 0 0 0 ').replace(/ 400Z/, ' 0Z')) +
    '<path class="zv2" d="' + Array.from({ length: 13 }, () => { const x = R(r() * 1200); return 'M' + x + ' 30 q' + R(pick(r, -9, 9)) + ' ' + R(pick(r, 14, 30)) + ' 0 ' + R(pick(r, 34, 74)); }).join(' ') + '"/></svg>' +
    layer('far', path('z1', cloudbank(r, 168, 80, 150)) + [90, 260, 402, 566, 742, 880, 1040, 1150].map(x => '<path class="zt" stroke-width="' + R(pick(r, 11, 20)) + '" d="M' + x + ' 360 C' + R(x + pick(r, -10, 10)) + ' 300 ' + R(x + pick(r, -14, 14)) + ' 230 ' + x + ' 150"/>' + path('zk', 'M' + (x - 62) + ' 172 C' + (x - 74) + ' 132 ' + (x - 40) + ' 118 ' + (x - 28) + ' 126 C' + (x - 14) + ' 98 ' + (x + 26) + ' 100 ' + (x + 32) + ' 126 C' + (x + 58) + ' 120 ' + (x + 74) + ' 146 ' + (x + 58) + ' 174 C' + (x + 34) + ' 190 ' + (x + 14) + ' 172 ' + x + ' 184 C' + (x - 18) + ' 174 ' + (x - 40) + ' 192 ' + (x - 62) + ' 172Z')).join('') +
      path('z2', cloudbank(r, 308, 90, 160))),
  'sz-peak': r => layer('far', path('z1', mesas(r, 262, 4)) + '<path class="zo" fill-rule="evenodd" d="M360 330 L384 232 L420 172 L500 146 L610 150 L668 186 L700 250 L712 330Z M452 330 C448 270 470 214 536 210 C600 208 622 268 622 330Z"/>' +
    path('z2', mesas(r, 306, 6).replace(/ L(\d+) (\d+)/g, (m, x, y) => ' L' + x + ' ' + R(306 - (306 - y) * .34)))),
  'sz-meadow': r => layer('far', '<circle class="za" cx="548" cy="164" r="25"/>' + path('z1', hills(r, 226, 20, 4)) + acacia(236, 268, 96) + acacia(980, 262, 120, -1) + path('z2', hills(r, 282, 9, 4)) +
    // the wardens' lookout
    '<path class="zw" stroke-width="6" d="M690 296 L704 178 M774 296 L760 178 M694 262 L768 220 M770 262 L696 220"/><rect class="zt2" x="686" y="172" width="92" height="8"/><path class="zt2" d="M700 172 V140 H764 V172Z"/><path class="zo" d="M684 142 L732 108 L780 142Z"/><rect class="zg" x="718" y="146" width="28" height="15" rx="2"/>' +
    fence(20, 600, 304, r)),
});
// the ground at the player's feet, drawn over the Pokémon's
const NEAR = {
  'sz-plains': r => path('z3', grass(r, 340)) + path('zp', 'M566 336 Q600 332 634 337 C640 356 706 376 760 400 H430 C492 376 560 356 566 336Z') + dots(r, 10, 360, 392),
  'sz-savanna': r => path('z3', grass(r, 336)) + path('zp', 'M590 334 Q612 331 636 335 C612 352 730 372 742 400 H470 C500 374 610 356 590 334Z'),
  'sz-wetland': r => [[250, 332, 30], [330, 346, 22], [560, 338, 26], [640, 352, 32], [905, 336, 28], [985, 350, 22]].map(([x, y, w]) => '<ellipse class="zk" cx="' + x + '" cy="' + y + '" rx="' + w + '" ry="' + R(w * .24) + '"/>').join('') +
    '<circle class="zb" cx="566" cy="332" r="5"/><circle class="zb" cx="912" cy="330" r="5"/>' + reeds(r, 440, 374, 13, 90) + reeds(r, 790, 378, 11, 80) + reeds(r, 110, 374, 14, 170) + reeds(r, 1100, 374, 14, 160) + path('z3', grass(r, 372)),
  'sz-jungle': r => path('z3', grass(r, 344)) + dots(r, 9, 364, 392),
  'sz-peak': r => path('z3', hills(r, 344, 6, 5)) + boulder(476, 366, 34, 32) + boulder(780, 362, 30, 28) + boulder(130, 366, 60, 50) + boulder(1070, 368, 70, 58) + boulder(930, 384, 26, 20),
  'sz-meadow': r => path('z3', grass(r, 340)) + dots(r, 18, 356, 394),
};
// a clump of tall grass (or a rock) that sways, and rustles when something is in it
function tuft(r) {
  let d = '';
  for (let i = 0; i < 13; i++) { const x = 8 + i * 7, tall = 62 - Math.abs(i - 6) * 5 - r() * 14, lean = (i - 6) * 3.4 + (r() - .5) * 8; d += 'M' + (x - 5) + ' 70 Q' + R(x - 3 + lean * .2) + ' ' + R(70 - tall * .6) + ' ' + R(x + lean) + ' ' + R(70 - tall) + ' Q' + R(x + 4 + lean * .3) + ' ' + R(70 - tall * .5) + ' ' + (x + 5) + ' 70Z '; }
  return '<svg viewBox="-14 0 128 70">' + path('zf', d) + '</svg>';
}
// where things stand: [x, height above the bottom] in scenery units
const SPOTS = { 'sz-plains': [690, 495], 'sz-savanna': [485, 712], 'sz-wetland': [520, 690], 'sz-jungle': [485, 712], 'sz-peak': [500, 690], 'sz-meadow': [500, 705] };
for (const name of PLACES.safari[0]) DRESS[name] = r => {
  const hide = SPOTS[name][1], at = [60, 240, 395, 640, 805, 960, 1140].filter(x => Math.abs(x - hide) > 70);
  return '<div class="vb"></div>' + layer('near', NEAR[name](r)) + '<div class="vf">' + (name === 'sz-peak' ? '' : at.map(x => '<i class="tuft" style="--at:' + R(x + (r() - .5) * 50) + ';--k:' + pick(r, .8, 1.25).toFixed(2) + ';--d:' + pick(r, 3.4, 5.6).toFixed(1) + 's">' + tuft(r) + '</i>').join('')) +
    '<div class="pk" style="--at:' + hide + '"><div class="pw"></div><i class="tuft rs">' + (name === 'sz-peak' ? '<svg viewBox="-14 0 128 70">' + boulder(50, 66, 58, 50) + '</svg>' : tuft(r)) + '</i></div></div>';
};
Object.assign(SPRITES, {
  'sz-plains': [['cloud', 3], ['bird', 2], ['petal', 3]], 'sz-savanna': [['bird', 3], ['wisp', 4]], 'sz-wetland': [['glint', 8], ['bird', 2], ['fly', 3]],
  'sz-jungle': [['beam', 3], ['leaf', 5], ['mote', 6]], 'sz-peak': [['bird', 2], ['wisp', 3], ['cloud', 2]], 'sz-meadow': [['star', 16], ['fly', 9], ['shoot', 1]],
});
KIND.beam = [60, 120, 7, 12, 0, 0];

// ---------------- the Pokémon of the Safari Zone ----------------
// By place: some cross it, some stand about, some look out of the grass. National Dex numbers.
const FOLK = {
  'sz-plains': [[32, 29, 263, 399, 403, 128, 234, 58, 179, 209], [241, 113, 53, 39, 25, 190, 203], [191, 396, 43, 420, 417, 161, 52]],
  'sz-savanna': [[128, 203, 111, 231, 77, 58, 328, 309, 24], [234, 217, 241, 57, 104, 78], [27, 51, 206, 163, 23, 331, 449]],
  'sz-wetland': [[79, 60, 183, 147, 194, 118, 283, 341, 129, 134], [54, 195, 55, 61, 270], [60, 453, 298, 183, 54, 86]],
  'sz-jungle': [[46, 48, 167, 43, 114, 165, 193, 316], [123, 127, 214, 190, 47, 455, 44], [102, 204, 10, 13, 285, 406, 25]],
  'sz-peak': [[111, 104, 74, 231, 328, 246, 324, 66], [207, 95, 112, 76, 227, 185], [50, 27, 56, 304, 337, 338, 74]],
  'sz-meadow': [[43, 48, 263, 228, 133, 197, 29, 403], [113, 202, 35, 188, 164, 44, 203], [163, 177, 187, 39, 216, 447, 37]],
};
const sprite = n => 'pokemon/versions/generation-v/black-white/animated/' + n + '.gif';
function monImg(n, size) {
  const im = new Image(); im.alt = ''; im.crossOrigin = 'anonymous'; im.draggable = false; im.className = 'px';
  // whole screen pixels per sprite pixel, so the art stays crisp
  const d = window.devicePixelRatio || 1, z = Math.max(1, Math.round(size * d)) / d;
  im.onload = () => { im.style.width = im.naturalWidth * z + 'px'; im.classList.add('here'); };
  im.onerror = () => { if (im.src.startsWith(SPRITE_HOSTS[0])) im.src = SPRITE_HOSTS[1] + sprite(n); else im.remove(); };
  im.src = SPRITE_HOSTS[0] + sprite(n); return im;
}
// never one that would answer the prompt on screen
let DEXID = null;
function allowed(n, p) {
  if (!DEXID) { DEXID = [0]; ENT.forEach((e, i) => { if (e.k === 'p') DEXID.push(i); }); }
  ids(p); return !p.rank.has(DEXID[n]);
}
let folk = { place: '', on: [] };
function visitors(p) {
  const name = placeName(skyK), pool = FOLK[name];
  if (!pool || reduced) { for (const v of folk.on) if (v) v.el.remove(); folk = { place: '', on: [] }; return; }
  if (folk.place !== name) { for (const v of folk.on) if (v) v.el.remove(); folk = { place: name, on: [] }; }
  const el = skyEl;
  pool.forEach((list, slot) => {
    const cur = folk.on[slot];
    if (cur && allowed(cur.n, p)) return;
    if (cur) { cur.el.classList.add('bye'); setTimeout(() => cur.el.remove(), 420); folk.on[slot] = null; }
    const free = list.filter(n => allowed(n, p) && !folk.on.some(v => v && v.n === n));
    if (!free.length) return;
    const n = free[Math.floor(Math.random() * free.length)], v = document.createElement('div');
    v.className = 'vs v' + slot + (name === 'sz-wetland' && slot === 0 ? ' swim' : '');
    if (slot === 0) { v.style.setProperty('--d', (26 + Math.random() * 8).toFixed(1) + 's'); if (Math.random() < .5) v.classList.add('flip'); }
    if (slot === 1) v.style.setProperty('--at', SPOTS[name][0]);
    const hop = document.createElement('div'); hop.appendChild(monImg(n, slot === 2 ? 1.6 : 1.25)); v.appendChild(hop);
    el.querySelector(slot === 2 ? '.pw' : '.vb').appendChild(v);
    folk.on[slot] = { n, el: v };
  });
}

// ---------------- full-screen moments ----------------
// Each returns { done: a promise, skip() }. Only transforms and opacity move.
function moment(cls, html, ms, play) {
  const box = document.createElement('div'); box.className = cls; box.setAttribute('aria-hidden', 'true'); box.innerHTML = html;
  document.body.appendChild(box);
  let over = false, finish; const done = new Promise(r => finish = r);
  const end = () => { if (over) return; over = true; clearTimeout(t); box.remove(); finish(); };
  const t = setTimeout(end, ms);
  const go = (el, frames, dur, delay, ease, fill) => el.animate(frames, { duration: dur, delay: delay || 0, easing: ease || 'cubic-bezier(.3,.7,.2,1)', fill: fill || 'both' });
  play(box, go, () => over);
  return { done, skip: end, box };
}
// Daily Encounter: bars rush in from both sides, the way a wild battle starts, and add up to one huge
// Poké Ball. It rocks once, clicks, and opens on the day's first prompt.
function enterDaily(day) {
  const n = 4, bar = (i, half) => '<i class="' + half + '" style="top:' + i * 100 / n + '%;height:calc(' + 100 / n + '% + 1px)"></i>';
  const four = half => Array.from({ length: n }, (_, i) => bar(i, half)).join('');
  return moment('en en-d', '<div class="eh et">' + four('tp') + '<b></b></div><div class="eh eb">' + four('bt') + '<b></b></div><div class="dw"><span>' + ball(0) + '</span></div><p class="dn">Daily Encounter<small>' + day + '</small></p>', 1720, (box, go) => {
    const q = s => box.querySelector(s), bars = [...box.querySelectorAll('.eh i')];
    bars.forEach((b, i) => go(b, [{ transform: 'translateX(' + (i % 2 ? -101 : 101) + '%)' }, { transform: 'none' }], 300, Math.abs(i - 3.5) * 34, 'cubic-bezier(.2,.8,.3,1)'));
    for (const b of box.querySelectorAll('.eh b')) go(b, [{ transform: 'scaleX(0)' }, { transform: 'none' }], 260, 240);
    go(q('.dw'), [{ transform: 'scale(0)' }, { transform: 'scale(1.12)', offset: .6 }, { transform: 'none' }], 320, 330);
    go(q('.dw span'), [{ transform: 'none' }, { transform: 'translateX(-7%) rotate(-20deg)', offset: .3 }, { transform: 'translateX(5%) rotate(14deg)', offset: .68 }, { transform: 'none' }], 380, 700, 'ease-in-out');
    go(q('.dn'), [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], 260, 420);
    go(q('.dn'), [{ opacity: 1 }, { opacity: 0 }], 160, 1120, 'ease-in', 'forwards');
    go(q('.dw'), [{ transform: 'none', opacity: 1 }, { transform: 'scale(1.18)', opacity: 1, offset: .35 }, { transform: 'scale(1.7)', opacity: 0 }], 360, 1130, 'ease-out', 'forwards');
    go(q('.et'), [{ transform: 'none' }, { transform: 'translateY(-104%)' }], 480, 1220, 'cubic-bezier(.6,0,.3,1)');
    go(q('.eb'), [{ transform: 'none' }, { transform: 'translateY(104%)' }], 480, 1220, 'cubic-bezier(.6,0,.3,1)');
  });
}
// Safari Zone: the wooden gate at the edge of the grass swings open and the player walks through.
function enterSafari(p) {
  const r = rng(77), post = x => '<rect class="gw" x="' + x + '" y="70" width="30" height="330" rx="5"/><rect class="gd" x="' + (x + 21) + '" y="70" width="9" height="330" rx="4"/><rect class="gw" x="' + (x - 6) + '" y="58" width="42" height="16" rx="5"/>';
  const leaf = side => '<svg class="gl ' + side + '" viewBox="0 0 200 220"><path class="gd" d="M10 30 L188 196" stroke-width="15"/>' + [4, 42, 80, 118, 156].map((x, i) => '<rect class="gw" x="' + x + '" y="' + (18 - [0, 5, 9, 5, 0][i]) + '" width="31" height="' + (200 + [0, 5, 9, 5, 0][i]) + '" rx="5"/>').join('') + '<rect class="gb" x="0" y="52" width="200" height="17" rx="4"/><rect class="gb" x="0" y="168" width="200" height="17" rx="4"/></svg>';
  let rail = ''; for (let i = 0; i < 40; i++) rail += '<rect class="gw" x="' + i * 60 + '" y="' + R(4 + r() * 8) + '" width="24" height="200" rx="5"/>';
  const side = c => '<svg class="gf ' + c + '" viewBox="0 0 1200 170" preserveAspectRatio="' + (c === 'l' ? 'xMax' : 'xMin') + 'YMax slice"><rect class="gb" x="0" y="42" width="2400" height="15"/><rect class="gb" x="0" y="112" width="2400" height="15"/>' + rail + '</svg>';
  const blades = Array.from({ length: 9 }, () => tuft(r));
  return moment('en en-s', '<div class="gz"><div class="run"></div>' + side('l') + side('r') + '<div class="gate">' + leaf('l') + leaf('r') +
    '<svg class="ga" viewBox="0 0 460 400">' + post(0) + post(430) + '<rect class="gd" x="-26" y="84" width="512" height="13" rx="5"/><rect class="gw" x="-34" y="18" width="528" height="70" rx="12"/><rect class="gp" x="-24" y="27" width="508" height="52" rx="8"/><text x="230" y="66" text-anchor="middle">Safari Zone</text></svg>' +
    '<span class="gs l">' + ball('safari') + '</span><span class="gs r">' + ball('safari') + '</span></div></div>' +
    '<div class="gg l">' + blades.slice(0, 5).join('') + '</div><div class="gg r">' + blades.slice(4).join('') + '</div>', 1760, (box, go) => {
    const q = s => box.querySelector(s);
    const n = FOLK['sz-plains'][0].concat(FOLK['sz-savanna'][0]).filter(x => allowed(x, p)), who = n[Math.floor(Math.random() * n.length)];
    if (who) { const im = monImg(who, 1.25); q('.run').appendChild(im); go(q('.run'), [{ transform: 'translateX(58vw)' }, { transform: 'translateX(-14vw)' }], 1500, 260, 'linear'); go(im, [{ transform: 'none' }, { transform: 'translateY(-9px)' }, { transform: 'none' }], 250, 0, 'ease-in-out').effect.updateTiming({ iterations: 7 }); }
    go(q('.gz'), [{ opacity: 0, transform: 'translateY(9%) scale(.94)' }, { opacity: 1, transform: 'none' }], 380);
    for (const s of ['l', 'r']) {
      const d = s === 'l' ? -1 : 1;
      go(q('.gg.' + s), [{ transform: 'translate(' + 30 * d + '%,60%)' }, { transform: 'none' }], 420, 40);
      go(q('.gs.' + s), [{ transform: 'scale(0)' }, { transform: 'scale(1.2)', offset: .6 }, { transform: 'none' }], 320, 260);
      go(q('.gl.' + s), [{ transform: 'perspective(900px) rotateY(0)' }, { transform: 'perspective(900px) rotateY(' + 5 * d + 'deg)', offset: .16 }, { transform: 'perspective(900px) rotateY(' + -100 * d + 'deg)' }], 680, 560, 'cubic-bezier(.5,.1,.3,1)');
    }
    setTimeout(() => {
      if (!box.isConnected) return;
      go(q('.gz'), [{ transform: 'none', opacity: 1 }, { transform: 'scale(2.1)', opacity: 1, offset: .62 }, { transform: 'scale(3.4)', opacity: 0 }], 800, 0, 'cubic-bezier(.5,0,.7,.6)');
      for (const s of ['l', 'r']) go(q('.gg.' + s), [{ transform: 'none' }, { transform: 'translate(' + (s === 'l' ? -110 : 110) + '%,30%) scale(1.5)' }], 760, 40, 'cubic-bezier(.5,0,.7,.6)');
    }, 940);
  });
}
// The trip: the next place's own foliage, rock or surf sweeps past, and the scenery behind it has changed.
const EDGE = { route: 'grass', forest: 'leaf', coast: 'wave', cave: 'rock', desert: 'wave', snow: 'leaf', volcano: 'rock', summit: 'leaf', 'sz-plains': 'grass', 'sz-savanna': 'grass', 'sz-wetland': 'grass', 'sz-jungle': 'leaf', 'sz-peak': 'rock', 'sz-meadow': 'grass' };
function curtain(kind, r) {
  const step = { grass: 26, leaf: 120, wave: 250, rock: 130 }[kind], out = (x, dir) => {
    let d = '', y = 0; const ys = [];
    while (y < 1000) { const h = Math.min(1000 - y, step * pick(r, .7, 1.3)); ys.push([y, h, pick(r, .45, 1) * 52]); y += h; }
    if (dir > 0) ys.reverse();
    for (const [a, h, dep] of ys) {
      const y0 = dir > 0 ? a + h : a, y1 = dir > 0 ? a : a + h, m = R((y0 + y1) / 2), X = R(x + dir * dep);
      d += kind === 'leaf' ? ' C' + X + ' ' + R(y0) + ' ' + X + ' ' + R(y1) + ' ' + x + ' ' + R(y1) : kind === 'wave' ? ' Q' + X + ' ' + m + ' ' + x + ' ' + R(y1) : ' L' + X + ' ' + (kind === 'grass' ? R(m - 14) : m) + ' L' + x + ' ' + R(y1);
    }
    return d;
  };
  return '<svg viewBox="0 0 1000 1000" preserveAspectRatio="none">' + [[56, 'z1'], [84, 'z2'], [112, 'z3']].map(([x, c]) => path(c, 'M' + x + ' 0' + out(x, -1) + ' L' + (1000 - x) + ' 1000' + out(1000 - x, 1) + 'Z')).join('') + '</svg>';
}
const TRIP_HOLD = 1380; // ms the caught ball waits, so the card comes back after the sign has gone
function travel(pts, zone, swapped) {
  const name = PLACES[zone || 'run'][0][placeAt(pts, zone)], old = skyEl;
  biomeEl(name);
  let did = false;
  const swap = () => { if (did) return; did = true; setSky(pts, true, zone, true); if (old) old.getAnimations().forEach(a => a.cancel()); swapped && swapped(); };
  const m = moment('tv', '<div class="tc b-' + name + '">' + curtain(EDGE[name], rng(name.length * 991 + 5)) + '</div><p class="tn"><span>' + PLACE_NAME[name] + '</span></p>', 1480, (box, go, over) => {
    if (old) go(old, [{ transform: 'none' }, { transform: 'scale(1.12)' }], 480, 0, 'ease-in');
    go(box.querySelector('.tc'), [{ transform: 'translateX(100vw)' }, { transform: 'translateX(-190vw)' }], 960, 0, 'cubic-bezier(.4,.25,.6,.75)');
    go(box.querySelector('.tn'), [{ transform: 'translateY(-26px) scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], 380, 500, 'cubic-bezier(.34,1.5,.64,1)');
    setTimeout(() => {
      if (over()) return;
      swap(); skyEl.animate([{ transform: 'scale(1.1)' }, { transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }, 480);
    setTimeout(() => { if (!over()) go(box.querySelector('.tn'), [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-12px)', opacity: 0 }], 220, 0, 'ease-in'); }, 1240);
  });
  m.done.then(swap);
  return m;
}
