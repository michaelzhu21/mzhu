const fs = require('fs');
const path = require('path');

// Small RFC-4180 CSV parser (handles quoted fields with commas, quotes and newlines).
function parseCSV(text) {
  const rows = [];
  let row = [], field = '', i = 0, q = false;
  while (i < text.length) {
    const c = text[i];
    if (q) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i += 2; continue; }
        q = false; i++; continue;
      }
      field += c; i++; continue;
    }
    if (c === '"') { q = true; i++; continue; }
    if (c === ',') { row.push(field); field = ''; i++; continue; }
    if (c === '\r') { i++; continue; }
    if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; i++; continue; }
    field += c; i++;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  const head = rows.shift();
  return rows.filter(r => r.length > 1 || r[0] !== '').map(r => {
    const o = {};
    head.forEach((h, j) => { o[h] = r[j] === undefined ? '' : r[j]; });
    return o;
  });
}

const cache = {};
function csv(name) {
  if (!cache[name]) {
    const file = path.join(__dirname, '..', 'cache', name + '.csv');
    if (!fs.existsSync(file)) throw new Error('Missing ' + file + ' — run `node fetch-pokeapi.js` first.');
    cache[name] = parseCSV(fs.readFileSync(file, 'utf8'));
  }
  return cache[name];
}

module.exports = { csv, parseCSV };
