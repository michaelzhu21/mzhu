// Stamps every page's links to the shared files with a short hash of each file (site.css?v=1a2b3c4d),
// so a browser never mixes an old cached file with a new page after a deploy, and the offline
// cache (sw.js) can keep stamped files for good. Run after changing any of them:
//   node build/stamp.js
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.join(__dirname, '..');
const ASSETS = ['site.css', 'core.js', 'catch.js', 'places.js', 'net.js', 'data.js'];
const PAGES = ['index.html', 'battle.html', '404.html'];
const hash = f => crypto.createHash('sha1').update(fs.readFileSync(path.join(root, f))).digest('hex').slice(0, 8);
const v = Object.fromEntries(ASSETS.map(f => [f, hash(f)]));
for (const page of PAGES) {
  const file = path.join(root, page), was = fs.readFileSync(file, 'utf8');
  const now = was.replace(/((?:href|src)=")(site\.css|core\.js|catch\.js|places\.js|net\.js|data\.js)(\?v=[\w.-]*)?"/g, (m, attr, f) => attr + f + '?v=' + v[f] + '"');
  if (now !== was) { fs.writeFileSync(file, now); console.log('stamped', page); }
}
console.log(Object.entries(v).map(([f, h]) => f + ' ' + h).join('\n'));
