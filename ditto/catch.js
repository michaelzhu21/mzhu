// The catch: the answer's own sprite stands in the scene, the ball it earned is thrown at it, and the
// ball drops, wobbles and clicks shut. Full screen in a solo run, on the table in Elite 4.
// Sprites are the games' own, loaded when needed and never copied into this site: Pokémon, items and
// balls from PokeAPI's collection, trainers from Pokémon Showdown. data.js (DITTO.art) says which file
// belongs to which answer.
const TRAINERS = 'https://play.pokemonshowdown.com/sprites/trainers/';
const TYPE18 = ['normal', 'fire', 'water', 'electric', 'grass', 'ice', 'fighting', 'poison', 'ground', 'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy'];
const itemSlug = n => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’.]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// NTH: each answer's place among its own kind, the order DITTO.art uses
let NTH = null;
function artFiles(e) {
  if (!NTH) { NTH = new Map(); const c = {}; for (const x of ENT) NTH.set(x, c[x.k] = x.k in c ? c[x.k] + 1 : 0); }
  const A = DATA.art || {}, n = NTH.get(e), poke = f => SPRITE_HOSTS.map(s => s + f + '.png');
  if (e.k === 'p') return poke('pokemon/' + (n + 1));
  if (e.k === 'f') return poke('pokemon/' + (A.f && A.f[n] || NTH.get(ENT[e.base]) + 1));
  if (e.k === 'm') return poke('items/tm-' + TYPE18[A.m ? A.m.charCodeAt(n) - 97 : 0]); // a move is its type's TM
  if (e.k === 'i') { const f = A.i && A.i[n]; return f === null ? [] : poke('items/' + (f || itemSlug(e.n))); }
  if (e.k === 'c') { const f = A.c && A.c[n]; return f ? [TRAINERS + (f === 1 ? norm(e.n) : f) + '.png'] : [TRAINERS + 'unknown.png']; }
  return poke(e.k === 'a' ? 'items/ability-capsule' : 'items/town-map');
}
const ART = new Map();
// resolves to the sprite with its empty margins cut off, or null if it can't be had
function loadArt(key, files, box) {
  if (!ART.has(key)) ART.set(key, (async () => {
    for (const src of files) {
      const im = new Image(); if (!src.startsWith(TRAINERS)) im.crossOrigin = 'anonymous'; im.src = src;
      try { await im.decode(); } catch (e) { continue; }
      return trim(im, box);
    }
    ART.delete(key); return null;
  })());
  return ART.get(key);
}
function trim(im, box) {
  const w = im.naturalWidth, h = im.naturalHeight, c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
  let l = w, r = -1, t = h, b = -1;
  if (box) { [l, t, r, b] = box; r--; b--; } else {
    const d = x.getImageData(0, 0, w, h).data;
    for (let i = 3, p = 0; i < d.length; i += 4, p++) if (d[i] > 20) { const px = p % w, py = p / w | 0; if (px < l) l = px; if (px > r) r = px; if (py < t) t = py; b = py; }
  }
  if (r < 0) return null;
  const o = document.createElement('canvas'); o.width = r - l + 1; o.height = b - t + 1;
  o.getContext('2d').drawImage(c, l, t, o.width, o.height, 0, 0, o.width, o.height);
  return o;
}
// the trainer host doesn't let a page read pixels, so their margins come with the data
const trainerBox = e => { const n = NTH.get(e) * 4, b = DATA.art && DATA.art.b; return b ? [0, 1, 2, 3].map(k => (b[n + k] === '~' ? 92 : b.charCodeAt(n + k)) - 35) : [0, 0, 80, 80]; };
const artOf = e => { const f = artFiles(e); return loadArt(e, f, e.k === 'c' ? trainerBox(e) : null); };
const pixelBall = t => loadArt('ball' + t, SPRITE_HOSTS.map(s => s + ballFile(t)));
// called while an answer is being typed, so its sprite and the balls are here by the time it's sent
function readyArt(text) {
  for (let t = 0; t < 5; t++) pixelBall(t);
  const hit = text && INDEX.get(norm(text)); if (hit) for (const id of hit.slice(0, 3)) artOf(ENT[id]);
}
const copyOf = (c, fill) => { const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; const x = o.getContext('2d'); x.drawImage(c, 0, 0); if (fill) { x.globalCompositeOperation = 'source-in'; x.fillStyle = fill; x.fillRect(0, 0, o.width, o.height); } return o; };
const pale = hex => 'rgb(' + [1, 3, 5].map(i => Math.round(255 - (255 - parseInt(hex.slice(i, i + 2), 16)) * .2)).join() + ')';

// ---------------- the throw ----------------
// playCatch({ ent, tier, root, cx, ground, size, from: [x, y], big, land }) plays on root, in its own coordinates.
//   big: the full-screen version, with the name, a longer wobble for rarer balls, and the points
//   caught: called when the ball clicks shut; returns the least ms to hold it there
//   land: gives the spot the ball flies to at the end ({ x, y, size }), or nothing to fade in place
// Returns { done: a promise, skip() }. Only transforms and opacity move, so it stays smooth on phones.
const WOBBLES = [1, 2, 2, 3, 3];
const PACE = [.72, .78, .86, .95, 1]; // common catches are over sooner
function playCatch(o) {
  const T = TIERS[o.tier], S = o.size, B = Math.round(S * (o.big ? .38 : .46)), box = document.createElement('div');
  box.className = 'cs' + (o.big ? ' big' : ''); box.setAttribute('aria-hidden', 'true');
  box.style.cssText = '--tc:' + T.hex + ';--S:' + S + 'px;--B:' + B + 'px';
  box.innerHTML = '<i class="cs-tint"></i><i class="cs-rays"></i>' +
    '<div class="cs-at" style="left:' + o.cx + 'px;top:' + o.ground + 'px"><i class="cs-shade"></i><i class="cs-ring"></i><div class="cs-mon"></div>' +
    '<div class="cs-x"><div class="cs-y"><div class="cs-r"><i class="cb-b"></i><i class="cb-t"></i></div></div></div><i class="cs-hit"></i></div>' +
    (o.big ? '<p class="cs-name"><b>' + esc(o.ent.n) + '</b></p><p class="cs-won" style="top:' + (o.ground + 18) + 'px"><b>' + T.name + '</b><span>+' + T.pts + '</span></p>' : '');
  o.root.appendChild(box);
  const q = c => box.querySelector('.' + c), mon = q('cs-mon'), X = q('cs-x'), Y = q('cs-y'), R = q('cs-r'), top = q('cb-t'), ring = q('cs-ring');
  const k = o.big ? PACE[o.tier] : 1;
  let over = false, timer = 0, wake = null, finish;
  const done = new Promise(r => finish = r);
  const end = () => { if (over) return; over = true; clearTimeout(timer); if (wake) wake(); box.remove(); finish(); };
  const pause = ms => over ? null : new Promise(r => { wake = r; timer = setTimeout(r, ms * k); });
  // every step holds its last frame, so the next one starts from it
  const go = (el, frames, ms, ease, delay) => el.animate(frames, { duration: ms * k, easing: ease || 'ease-out', delay: (delay || 0) * k, fill: 'both' });
  const t = (x, y, r, s) => 'translate(' + x + 'px,' + y + 'px) rotate(' + (r || 0) + 'deg) scale(' + (s == null ? 1 : s) + ')';
  const restY = -B * .5, big = o.big;
  let h = S * .6, hitY = -h * .5; // the sprite's height, once it's here
  const sparks = (n, far, y) => { for (let i = 0; i < n; i++) {
    const s = document.createElement('i'), a = -Math.PI * (.08 + .84 * (i + .5) / n), d = far * (.75 + Math.random() * .4);
    s.className = 'cs-sp'; s.style.top = y + 'px'; if (o.tier === 4 && i % 2) s.style.background = '#ffcf3d';
    q('cs-at').appendChild(s);
    go(s, [{ transform: 'translate(0,0) scale(.4)', opacity: 1 }, { transform: 'translate(' + Math.cos(a) * d + 'px,' + Math.sin(a) * d + 'px) rotate(90deg) scale(1)', opacity: 1, offset: .6 }, { transform: 'translate(' + Math.cos(a) * d * 1.12 + 'px,' + (Math.sin(a) * d + 10) + 'px) rotate(140deg) scale(0)', opacity: 0 }], 620);
  } };
  (async () => {
    // usually already loaded while it was typed; on a slow line, wait only a moment
    const slow = new Promise(r => setTimeout(r, big ? 1200 : 700, null));
    const [art, orb] = await Promise.all([Promise.race([artOf(o.ent), slow]), Promise.race([pixelBall(o.tier), slow])]);
    if (over) return;
    for (const c of ['cb-b', 'cb-t']) { if (orb) q(c).appendChild(copyOf(orb)); else q(c).innerHTML = drawnBall(o.tier); }
    if (art) {
      // whole-pixel steps keep the art crisp; small Pokémon stay smaller than big ones
      const least = { p: 56, f: 56, c: 62 }[o.ent.k] || 30, d = window.devicePixelRatio || 1;
      const z = Math.max(1, Math.floor(S / Math.max(art.width, art.height, least) * d)) / d, w = art.width * z;
      h = art.height * z; hitY = -h * .5;
      mon.style.width = w + 'px'; mon.style.height = h + 'px'; mon.style.left = -w / 2 + 'px';
      const lit = copyOf(art, pale(T.hex)); lit.className = 'cs-lit';
      mon.append(copyOf(art), lit);
    } else mon.innerHTML = '<i class="cs-lit"></i>';
    if (big) q('cs-name').style.top = o.ground - (art ? h : 0) - 28 + 'px';
    // the answer steps out
    go(mon, [{ transform: 'translateY(' + S * .25 + 'px) scale(.3)', opacity: 0 }, { transform: 'translateY(' + -S * .08 + 'px) scale(1.04)', opacity: 1, offset: .6 }, { transform: 'none', opacity: 1 }], big ? 360 : 240);
    go(q('cs-shade'), [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'none' }], 300);
    if (big) go(q('cs-name'), [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], 260, 'ease-out', 80);
    await pause(big ? 520 : 200); if (over) return;
    // the throw: big and close at first, smaller as it reaches the creature, spinning on an arc
    const fx = o.from[0] - o.cx, fy = o.from[1] - o.ground, peak = Math.min(fy, hitY) - S * (big ? .62 : .3), fly = big ? 520 : 340;
    X.style.opacity = 1;
    go(X, [{ transform: 'translateX(' + fx + 'px)' }, { transform: 'translateX(0)' }], fly, 'linear');
    go(Y, [{ transform: 'translateY(' + fy + 'px)', easing: 'cubic-bezier(.2,.7,.5,1)' }, { transform: 'translateY(' + peak + 'px)', offset: .56, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: 'translateY(' + hitY + 'px)' }], fly, 'linear');
    go(R, [{ transform: 'rotate(' + (fx < 0 ? -760 : 760) + 'deg) scale(' + (big ? 2.3 : 1.2) + ')' }, { transform: 'rotate(0deg) scale(1)' }], fly, 'cubic-bezier(.3,.6,.6,1)');
    await pause(fly); if (over) return;
    const lift = Math.max(h * .5, B * .7);
    // the hit: a flash, the ball pops open above the creature, and the creature turns to light and goes in
    go(q('cs-hit'), [{ transform: 'scale(.45)', opacity: 1 }, { transform: 'scale(1)', opacity: 0 }], 340);
    go(Y, [{ transform: 'translateY(' + hitY + 'px)' }, { transform: 'translateY(' + (hitY - lift) + 'px)' }], 200, 'cubic-bezier(.2,.8,.3,1)');
    go(top, [{ transform: 'rotate(0)' }, { transform: 'rotate(-46deg)' }], 150);
    go(q('cs-lit'), [{ opacity: 0 }, { opacity: 1 }], 110);
    go(mon, [{ transform: 'none' }, { transform: 'scale(1.1,.88)', offset: .25 }, { transform: 'scale(1)', offset: .42 }, { transform: 'translateY(' + (hitY - lift) + 'px) scale(.02)' }], big ? 520 : 400, 'ease-in');
    go(q('cs-shade'), [{ transform: 'none' }, { transform: 'scale(.42)' }], 400, 'ease-in', 100);
    if (big) go(q('cs-name'), [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-8px)' }], 130, 'ease-in');
    await pause(big ? 540 : 410); if (over) return;
    mon.style.visibility = 'hidden';
    go(top, [{ transform: 'rotate(-46deg)' }, { transform: 'rotate(0)' }], 90, 'ease-in');
    // it drops, bounces twice and settles
    const y0 = hitY - lift, drop = big ? 560 : 400;
    go(Y, [{ transform: 'translateY(' + y0 + 'px)', easing: 'cubic-bezier(.5,0,.9,.7)' }, { transform: 'translateY(' + restY + 'px)', offset: .42, easing: 'cubic-bezier(.1,.5,.5,1)' }, { transform: 'translateY(' + (restY - S * .16) + 'px)', offset: .62, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: 'translateY(' + restY + 'px)', offset: .82, easing: 'ease-out' }, { transform: 'translateY(' + (restY - S * .03) + 'px)', offset: .91, easing: 'ease-in' }, { transform: 'translateY(' + restY + 'px)' }], drop, 'linear');
    await pause(drop + (big ? 90 : 20)); if (over) return;
    // it rocks on the ground: the rarer the ball, the longer the wait
    const n = big ? WOBBLES[o.tier] : 1;
    for (let i = 0; i < n; i++) {
      const d = i % 2 ? -1 : 1;
      go(R, [{ transform: t(0, 0) }, { transform: t(B * .11 * d, 0, 24 * d), offset: .28 }, { transform: t(-B * .08 * d, 0, -17 * d), offset: .66 }, { transform: t(0, 0) }], big ? 340 : 260, 'ease-in-out');
      await pause(big ? 340 + (i < n - 1 ? 130 : 60) : 270); if (over) return;
    }
    // caught
    go(R, [{ transform: 'scale(1)' }, { transform: 'scale(1.2,1.12)', offset: .35 }, { transform: 'scale(1)' }], 260);
    go(ring, [{ transform: 'scale(.3)', opacity: .9 }, { transform: 'scale(1)', opacity: 0 }], 620, 'cubic-bezier(.15,.7,.3,1)');
    sparks(big ? [3, 4, 6, 9, 14][o.tier] : [0, 3, 4, 6, 9][o.tier], S * (big ? .62 : .5), restY);
    if (big) {
      go(q('cs-won'), [{ opacity: 0, transform: 'translateY(10px) scale(.85)' }, { opacity: 1, transform: 'translateY(-2px) scale(1.05)', offset: .6 }, { opacity: 1, transform: 'none' }], 300);
      if (o.tier >= 3) go(q('cs-tint'), [{ opacity: 0 }, { opacity: 1, offset: .3 }, { opacity: .75 }], 700);
      if (o.tier === 4) go(q('cs-rays'), [{ opacity: 0, transform: 'scale(.3) rotate(0)' }, { opacity: 1, transform: 'scale(1) rotate(14deg)', offset: .3 }, { opacity: .8, transform: 'scale(1.05) rotate(40deg)' }], 1500);
    }
    const stay = o.caught ? o.caught() : 0; // a catch that reaches a new place waits while the place changes behind it
    await pause(Math.max(big ? [620, 660, 740, 950, 1400][o.tier] : 340, stay / k)); if (over) return;
    // the ball goes to its place on the card
    const to = o.land && o.land();
    for (const c of ['cs-won', 'cs-tint', 'cs-rays', 'cs-shade']) { const el = q(c); if (el) go(el, [{ opacity: getComputedStyle(el).opacity }, { opacity: 0 }], 180); }
    if (to) {
      go(X, [{ transform: 'translateX(0)' }, { transform: 'translateX(' + (to.x - o.cx) + 'px)' }], 320, 'cubic-bezier(.5,0,.2,1)');
      go(Y, [{ transform: 'translateY(' + restY + 'px)' }, { transform: 'translateY(' + (to.y - o.ground) + 'px)' }], 320, 'cubic-bezier(.4,0,.2,1)');
      go(R, [{ transform: 'scale(1)' }, { transform: 'scale(' + to.size / B + ')' }], 320, 'cubic-bezier(.5,0,.2,1)');
    } else go(X, [{ opacity: 1 }, { opacity: 0 }], 200);
    await pause(to ? 320 : 200);
    end();
  })();
  return { done, skip: end };
}
// Solo: the whole visible part of the screen (above a phone's keyboard)
function catchScene(ent, tier, land, caught) {
  const vv = window.visualViewport, W = vv ? vv.width : innerWidth, H = vv ? vv.height : innerHeight, y = vv ? vv.offsetTop : 0;
  // it stands on the scenery's ground, with room under it for the points
  const foot = Math.max(76, H * .17), S = Math.round(Math.min((H - foot - 58) * .62, W * .62, 340)), ground = Math.round(y + H - foot);
  return playCatch({ ent, tier, root: document.body, cx: Math.round(W / 2), ground, size: S, from: [W * .5 - Math.min(W * .62, 560), y + H + S * .3], big: true, land, caught });
}
