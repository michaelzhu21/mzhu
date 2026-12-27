// How data.js stores each prompt's answers. The alphabet is printable ASCII without " and \,
// so JSON never escapes it; a plain id is two characters (92 x 92 = 8464 ids).
//
// v3 (current) stores what the game scores, not the exact order: the Poké Ball answers in rank
// order, then the Great, Ultra and Dusk Ball answers as three sets, then the Master Ball.
//   <2 chars per Poké Ball id> <set> ' ' <set> ' ' <set> ' ' <2-char Master Ball id>
// A set is its ids in ascending order, each written as the gap from the one before (id - prev - 1)
// in base 46: characters 0-45 end a number, 46-91 carry a higher digit. Sorted gaps are small and
// repetitive, which roughly halves the gzipped file. The game lists each set by the global fame
// order shipped as DITTO.o, so tiers (and therefore scores) are exact and only the order inside a
// tier is approximate.
const A = []; for (let c = 33; c < 127; c++) if (c !== 34 && c !== 92) A.push(String.fromCharCode(c));
const N = A.length, AT = new Map(A.map((ch, k) => [ch, k])), B = N >> 1;
function encode(ids) {
  return ids.map(i => { if (i >= N * N) throw new Error('id too large for the 2-character code: ' + i); return A[Math.floor(i / N)] + A[i % N]; }).join('');
}
// the same tiers as core.js: Poké Ball count set per prompt, one Master Ball, the rest split 20 / 35 / 45 by rank
function tierOf(rank, n, k) {
  if (rank < k) return 0;
  if (rank === n - 1) return 4;
  const rest = n - k - 1, r = rank - k;
  const u = Math.round(rest * 0.2), ra = Math.round(rest * 0.35);
  return r < u ? 1 : r < u + ra ? 2 : 3;
}
function gap(n) {
  const d = []; do { d.push(n % B); n = Math.floor(n / B); } while (n > 0);
  let s = ''; for (let i = d.length - 1; i > 0; i--) s += A[B + d[i]];
  return s + A[d[0]];
}
function encodeTiers(ids, poke) {
  const n = ids.length, T = [[], [], [], [], []];
  ids.forEach((id, r) => T[tierOf(r, n, poke)].push(id));
  if (T[0].length !== poke || T[4].length !== 1) throw new Error('bad tiers');
  let s = encode(T[0]);
  for (const t of [1, 2, 3]) {
    let prev = -1;
    for (const id of T[t].sort((a, b) => a - b)) { s += gap(id - prev - 1); prev = id; }
    s += ' ';
  }
  return s + encode(T[4]);
}
// v3 comes back tier by tier, each set in id order; v2 was every id in rank order; v1 was base 36 with commas
function decode(s, v, poke) {
  if (!v || v < 2) return s.split(',').map(x => parseInt(x, 36));
  const two = i => AT.get(s[i]) * N + AT.get(s[i + 1]), out = [];
  if (v < 3) { for (let i = 0; i < s.length; i += 2) out.push(two(i)); return out; }
  let i = 0;
  for (; i < 2 * poke; i += 2) out.push(two(i));
  for (let t = 0; t < 3; t++, i++) {
    let prev = -1, hi = 0;
    for (; s[i] !== ' '; i++) { const d = AT.get(s[i]); if (d >= B) hi = hi * B + d - B; else { prev += hi * B + d + 1; out.push(prev); hi = 0; } }
  }
  out.push(two(i));
  return out;
}
module.exports = { encode, encodeTiers, decode, tierOf, N };
