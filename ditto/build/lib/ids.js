// How data.js stores each prompt's answers: entity ids in rank order, two characters per id.
// The alphabet is printable ASCII without " and \, so JSON never escapes it (92 x 92 = 8464 ids).
const A = []; for (let c = 33; c < 127; c++) if (c !== 34 && c !== 92) A.push(String.fromCharCode(c));
const N = A.length, AT = new Map(A.map((ch, k) => [ch, k]));
function encode(ids) {
  return ids.map(i => { if (i >= N * N) throw new Error('id too large for the 2-character code: ' + i); return A[Math.floor(i / N)] + A[i % N]; }).join('');
}
// v1 data used base-36 ids separated by commas
function decode(s, v) {
  if (!v || v < 2) return s.split(',').map(x => parseInt(x, 36));
  const out = []; for (let i = 0; i < s.length; i += 2) out.push(AT.get(s[i]) * N + AT.get(s[i + 1]));
  return out;
}
module.exports = { encode, decode, N };
