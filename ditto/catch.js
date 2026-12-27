// The catch: an answer stands in the scene as a small creature, the ball it earned is thrown at it,
// and the ball drops, wobbles and clicks shut. Used full screen in a solo run and on the table in Elite 4.
// Creatures are original drawings: one figure per body shape, in the Pokémon's own main color
// (both come from data.js), and one figure for each other kind of answer.
const SHAPES = ['ball', 'squiggle', 'fish', 'arms', 'blob', 'upright', 'legs', 'quadruped', 'wings', 'tentacles', 'heads', 'humanoid', 'bug-wings', 'armor'];
const DEX = { Red: '#ee5f60', Blue: '#5594f2', Yellow: '#f6c945', Green: '#62b866', Black: '#5a5873', Brown: '#b98253', Purple: '#a077e6', Gray: '#a9adbb', White: '#f1f0f6', Pink: '#f7a1c4' };
const DEXK = Object.keys(DEX);
const KINDFIG = { m: ['move', '#f58a3c'], z: ['move', '#35b5c8'], a: ['aura', '#7c8cf2'], i: ['bag', '#d9965a'], l: ['place', '#62b866'], c: ['person', '#5594f2'] };
const eyes = (x, y, g, r) => '<g class="ey"><circle cx="' + (x - g) + '" cy="' + y + '" r="' + (r || 3.6) + '"/><circle cx="' + (x + g) + '" cy="' + y + '" r="' + (r || 3.6) + '"/></g>';
// 120 x 120, feet on y = 110. b: body, s: shaded part, h: light patch, n: outline only
const FIG = {
  ball: '<path class="s" d="M34 40 30 17 53 30zM86 40 90 17 67 30z"/><circle class="b" cx="60" cy="68" r="41"/><path class="h" d="M36 88a32 32 0 0 0 48 0 34 26 0 0 0-48 0z"/>' + eyes(60, 62, 14, 4.2),
  squiggle: '<path class="o" d="M96 100H46c-20 0-20-26 0-26h26c18 0 18-26 0-26H56"/><path class="i" d="M96 100H46c-20 0-20-26 0-26h26c18 0 18-26 0-26H56"/><circle class="b" cx="47" cy="38" r="22"/><path class="s" d="M52 17 62 3l6 20z"/>' + eyes(42, 37, 8),
  fish: '<path class="s" d="M88 62c10-18 20-20 26-18-5 10-5 26 0 36-6 2-16 0-26-18zM44 38c4-16 20-22 34-18-4 8-6 14-6 22z"/><ellipse class="b" cx="52" cy="62" rx="42" ry="29"/><path class="h" d="M18 74c18 12 46 14 66 0-14 22-52 22-66 0z"/><path class="s" d="M56 64c12-4 20 2 22 12-12 2-20-2-22-12z"/>' + eyes(30, 56, 9),
  arms: '<path class="s" d="M28 66C8 60 4 44 12 34c8 2 6 12 22 18zM92 66c20-6 24-22 16-32-8 2-6 12-22 18z"/><path class="b" d="M60 24c24 0 36 18 36 42 0 26-14 44-36 44S24 92 24 66c0-24 12-42 36-42z"/><path class="h" d="M60 72c12 0 20 8 20 18s-8 16-20 16-20-6-20-16 8-18 20-18z"/>' + eyes(60, 54, 13, 4),
  blob: '<path class="b" d="M60 26c22 0 28 20 30 40 2 16 18 20 18 32 0 9-8 12-18 12H30c-10 0-18-3-18-12 0-12 16-16 18-32 2-20 8-40 30-40z"/><path class="h" d="M40 82a22 15 0 0 0 40 0 34 14 0 0 1-40 0z"/>' + eyes(60, 58, 13, 4),
  upright: '<path class="s" d="M80 92c20 4 30-10 28-28-10 4-12 14-28 12zM40 104c0-8 18-8 18 0v6H36c0-3 1-5 4-6zM62 104c0-8 18-8 18 0 3 1 4 3 4 6H62z"/><path class="b" d="M60 50c20 0 27 16 27 32s-11 25-27 25-27-9-27-25 7-32 27-32z"/><path class="h" d="M60 66c10 0 15 8 15 18s-6 17-15 17-15-7-15-17 5-18 15-18z"/><path class="s" d="M38 66c-12 0-16 8-14 15 8 2 13-2 17-6zM82 66c12 0 16 8 14 15-8 2-13-2-17-6zM42 20l-8-14 20 8zM78 20l8-14-20 8z"/><circle class="b" cx="60" cy="34" r="25"/>' + eyes(60, 34, 10),
  legs: '<path class="s" d="M38 84h14v18c6 0 8 3 8 8H32c0-6 6-4 6-10zM68 84h14v16c0 6 6 4 6 10H60c0-5 2-8 8-8zM60 22c-6-14 4-18 14-18-2 8-2 14-8 18z"/><circle class="b" cx="60" cy="56" r="36"/><path class="h" d="M38 74a28 28 0 0 0 44 0 30 22 0 0 0-44 0z"/>' + eyes(60, 52, 13, 4),
  quadruped: '<path class="s" d="M94 62c16-4 20-18 14-30-8 4-6 16-20 20zM42 82h13v28H42zM84 80h13v30H84z"/><path class="b" d="M30 66c0-14 16-18 38-18 22 0 32 10 32 24 0 16-12 22-34 22S30 84 30 66z"/><path class="b" d="M30 80h14v30H30zM72 82h14v28H72z"/><path class="s" d="M22 24 18 4l18 10zM50 22 58 4l6 20z"/><circle class="b" cx="40" cy="40" r="26"/><path class="h" d="M26 50c8-6 20-6 28 0-4 12-24 12-28 0z"/>' + eyes(40, 38, 11),
  wings: '<path class="s" d="M40 60C18 58 6 40 6 20c18 2 36 10 44 26zM80 60c22-2 34-20 34-40-18 2-36 10-44 26zM50 96h6v14h-9c0-4 1-6 3-6zM64 96h6v8c2 0 3 2 3 6h-9z"/><path class="b" d="M60 26c20 0 27 18 27 38s-9 36-27 36-27-16-27-36 7-38 27-38z"/><path class="h" d="M60 64c10 0 16 8 16 17s-7 14-16 14-16-5-16-14 6-17 16-17z"/><path class="k" d="M52 53h16l-8 11z"/>' + eyes(60, 46, 11),
  tentacles: '<path class="o" d="M34 66c-4 14 4 20-6 36M52 68c-4 16 4 22-2 38M70 68c4 16-4 22 2 38M88 66c4 14-4 20 6 36"/><path class="i" d="M34 66c-4 14 4 20-6 36M52 68c-4 16 4 22-2 38M70 68c4 16-4 22 2 38M88 66c4 14-4 20 6 36"/><path class="b" d="M60 12c28 0 42 20 42 40 0 14-6 22-14 22H32c-8 0-14-8-14-22 0-20 14-40 42-40z"/><path class="h" d="M36 24c-8 6-11 14-11 22 5-10 11-15 20-19 4-6-3-7-9-3z"/>' + eyes(60, 50, 14, 4.2),
  heads: '<path class="b" d="M42 64h36l10 46H32z"/><circle class="s" cx="28" cy="46" r="20"/><circle class="s" cx="92" cy="46" r="20"/><circle class="b" cx="60" cy="36" r="25"/>' + eyes(60, 35, 9.5) + eyes(24, 46, 6.5, 2.8) + eyes(96, 46, 6.5, 2.8),
  humanoid: '<path class="s" d="M45 84h13v26H41zM62 84h13l4 26H62zM38 60C24 64 20 76 22 88c8 0 12-8 20-12zM82 60c14 4 18 16 16 28-8 0-12-8-20-12z"/><path class="b" d="M60 50c16 0 24 8 25 22 1 13-5 20-25 20s-26-7-25-20c1-14 9-22 25-22z"/><path class="s" d="M60 4c6 4 8 8 7 12H53c-1-4 1-8 7-12z"/><circle class="b" cx="60" cy="34" r="23"/><path class="h" d="M60 62c8 0 12 5 12 12s-4 11-12 11-12-4-12-11 4-12 12-12z"/>' + eyes(60, 34, 9),
  'bug-wings': '<path class="h w" d="M50 58C30 20 4 20 6 42c2 18 24 24 44 20zM70 58c20-38 46-38 44-16-2 18-24 24-44 20z"/><path class="n" d="M50 24C48 12 42 8 36 8M70 24c2-12 8-16 14-16"/><path class="b" d="M60 48c14 0 19 14 19 28s-8 34-19 34-19-20-19-34 5-28 19-28z"/><path class="n" d="M43 76h34M45 91h30"/><circle class="b" cx="60" cy="38" r="21"/>' + eyes(60, 38, 9),
  armor: '<path class="n" d="M30 88 16 108M46 94l-6 16M74 94l6 16M90 88l14 20M36 34C32 20 24 16 18 18M56 32c0-14 6-20 12-20"/><path class="b" d="M16 78c0-28 20-44 46-44s44 16 44 44c0 12-8 18-22 18H36c-14 0-20-6-20-18z"/><path class="s" d="M58 34c26-2 48 14 48 44 0 12-8 18-22 18H70c6-22 0-46-12-62z"/><path class="n" d="M82 42c8 16 10 36 6 52"/>' + eyes(38, 66, 10),
  move: '<path class="s" d="m60 4 13 20 23-9-1 25 24 6-16 19 16 19-24 6 1 25-23-9-13 20-13-20-23 9 1-25-24-6 16-19L1 46l24-6-1-25 23 9z" transform="translate(6 6) scale(.9)"/><circle class="b" cx="60" cy="64" r="30"/>' + eyes(60, 60, 11, 4),
  aura: '<path class="s" d="M60 4c6 18 36 32 36 66 0 24-16 40-36 40S24 94 24 70c0-14 8-22 12-32 4 8 6 10 10 12C44 34 54 20 60 4z"/><path class="b" d="M60 42c4 12 20 18 20 38 0 16-9 26-20 26S40 96 40 80c0-18 16-26 20-38z"/>' + eyes(60, 80, 9),
  bag: '<path class="n" d="M42 34c0-26 36-26 36 0"/><path class="b" d="M60 28c28 0 38 14 38 36v32c0 10-5 14-14 14H36c-9 0-14-4-14-14V64c0-22 10-36 38-36z"/><path class="s" d="M36 78h48v32H36z"/><path class="n" d="M36 90h48"/><path class="h" d="M53 84h14v13H53z"/>' + eyes(60, 56, 14, 4),
  place: '<path class="s" d="M20 60h80v44c0 4-2 6-6 6H26c-4 0-6-2-6-6z"/><path class="b" d="M60 14 112 60c2 3 1 6-3 6H11c-4 0-5-3-3-6z"/><path class="h" d="M50 86h20v24H50zM28 78h14v13H28zM78 78h14v13H78z"/>' + eyes(60, 47, 9),
  person: '<path class="b" d="M60 68c26 0 38 16 40 42H20c2-26 14-42 40-42z"/><path class="h" d="M60 68c5 0 10 1 14 2l-14 18-14-18c4-1 9-2 14-2z"/><circle class="sk" cx="60" cy="46" r="25"/><path class="b" d="M32 42c0-22 12-34 28-34s28 12 28 34c-18-6-38-6-56 0z"/><path class="s" d="M30 44c18-8 42-8 60 0 6 3 8 7 6 9-22-8-50-8-72 0-2-2 0-6 6-9z"/>' + eyes(60, 56, 9),
};
function figure(e) {
  let f = 'blob', c = '#a077e6';
  if (e.k === 'p' || e.k === 'f') { const id = e.k === 'f' ? e.base : ENT.indexOf(e), look = lookOf(id); if (look) [f, c] = look; }
  else if (KINDFIG[e.k]) [f, c] = KINDFIG[e.k];
  return '<svg class="fig" viewBox="-4 -4 128 120" style="--b:' + c + (c === DEX.Black ? ';--ey:#fff' : '') + '" aria-hidden="true">' + FIG[f] + '</svg>';
}
// data.js s: two characters per Pokémon in Pokédex order, its shape and its color
let LOOKS = null;
function lookOf(id) {
  if (!DATA.s) return null;
  if (!LOOKS) { LOOKS = new Map(); let k = 0; ENT.forEach((e, i) => { if (e.k === 'p') { LOOKS.set(i, k); k += 2; } }); }
  const k = LOOKS.get(id);
  return k == null ? null : [SHAPES[DATA.s.charCodeAt(k) - 97], DEX[DEXK[DATA.s.charCodeAt(k + 1) - 97]]];
}

// ---------------- the throw ----------------
// playCatch({ ent, tier, root, cx, ground, size, from: [x, y], big, land }) plays on root, in its own coordinates.
//   big: the full-screen version, with the name, a longer wobble for rarer balls, and the points
//   land: gives the spot the ball flies to at the end ({ x, y, size }), or nothing to fade in place
// Returns { done: a promise, skip() }. Only transforms and opacity move, so it stays smooth on phones.
const WOBBLES = [1, 2, 2, 3, 3];
const PACE = [.72, .78, .86, .95, 1]; // common catches are over sooner
function playCatch(o) {
  const T = TIERS[o.tier], S = o.size, B = Math.round(S * (o.big ? .38 : .46)), box = document.createElement('div');
  const halves = '<i class="cb-b">' + ball(o.tier) + '</i><i class="cb-t">' + ball(o.tier) + '</i>';
  box.className = 'cs' + (o.big ? ' big' : ''); box.setAttribute('aria-hidden', 'true');
  box.style.cssText = '--tc:' + T.hex + ';--S:' + S + 'px;--B:' + B + 'px';
  box.innerHTML = '<i class="cs-tint"></i><i class="cs-rays"></i>' +
    '<div class="cs-at" style="left:' + o.cx + 'px;top:' + o.ground + 'px"><i class="cs-shade"></i><i class="cs-ring"></i><div class="cs-mon">' + figure(o.ent) + '<div class="cs-lit">' + figure(o.ent) + '</div></div>' +
    '<div class="cs-x"><div class="cs-y"><div class="cs-r">' + halves + '</div></div></div><i class="cs-hit"></i></div>' +
    (o.big ? '<p class="cs-name" style="top:' + (o.ground - S - 22) + 'px"><b>' + esc(o.ent.n) + '</b></p><p class="cs-won" style="top:' + (o.ground + 18) + 'px"><b>' + T.name + '</b><span>+' + T.pts + '</span></p>' : '');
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
  const hitY = -S * .5, restY = -B * .5, big = o.big;
  const sparks = (n, far, y) => { for (let i = 0; i < n; i++) {
    const s = document.createElement('i'), a = -Math.PI * (.08 + .84 * (i + .5) / n), d = far * (.75 + Math.random() * .4);
    s.className = 'cs-sp'; s.style.top = y + 'px'; if (o.tier === 4 && i % 2) s.style.background = '#ffcf3d';
    q('cs-at').appendChild(s);
    go(s, [{ transform: 'translate(0,0) scale(.4)', opacity: 1 }, { transform: 'translate(' + Math.cos(a) * d + 'px,' + Math.sin(a) * d + 'px) rotate(90deg) scale(1)', opacity: 1, offset: .6 }, { transform: 'translate(' + Math.cos(a) * d * 1.12 + 'px,' + (Math.sin(a) * d + 10) + 'px) rotate(140deg) scale(0)', opacity: 0 }], 620);
  } };
  (async () => {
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
    // the hit: a flash, the ball pops open above the creature, and the creature turns to light and goes in
    go(q('cs-hit'), [{ transform: 'scale(.45)', opacity: 1 }, { transform: 'scale(1)', opacity: 0 }], 340);
    go(Y, [{ transform: 'translateY(' + hitY + 'px)' }, { transform: 'translateY(' + (hitY - S * .42) + 'px)' }], 200, 'cubic-bezier(.2,.8,.3,1)');
    go(top, [{ transform: 'rotate(0)' }, { transform: 'rotate(-46deg)' }], 150);
    go(q('cs-lit'), [{ opacity: 0 }, { opacity: 1 }], 110);
    go(mon, [{ transform: 'none' }, { transform: 'scale(1.1,.88)', offset: .25 }, { transform: 'scale(1)', offset: .42 }, { transform: 'translateY(' + -S * .72 + 'px) scale(.02)' }], big ? 520 : 400, 'ease-in');
    go(q('cs-shade'), [{ transform: 'none' }, { transform: 'scale(.42)' }], 400, 'ease-in', 100);
    if (big) go(q('cs-name'), [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-8px)' }], 200, 'ease-in', 160);
    await pause(big ? 540 : 410); if (over) return;
    mon.style.visibility = 'hidden';
    go(top, [{ transform: 'rotate(-46deg)' }, { transform: 'rotate(0)' }], 90, 'ease-in');
    // it drops, bounces twice and settles
    const y0 = hitY - S * .42, drop = big ? 560 : 400;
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
    await pause(big ? [620, 660, 740, 950, 1400][o.tier] : 340); if (over) return;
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
function catchScene(ent, tier, land) {
  const vv = window.visualViewport, W = vv ? vv.width : innerWidth, H = vv ? vv.height : innerHeight, y = vv ? vv.offsetTop : 0;
  // it stands on the scenery's ground, with room under it for the points
  const foot = Math.max(76, H * .17), S = Math.round(Math.min((H - foot - 58) * .62, W * .62, 340)), ground = Math.round(y + H - foot);
  return playCatch({ ent, tier, root: document.body, cx: Math.round(W / 2), ground, size: S, from: [W * .5 - Math.min(W * .62, 560), y + H + S * .3], big: true, land });
}
