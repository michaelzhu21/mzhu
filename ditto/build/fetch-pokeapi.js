// Downloads the PokeAPI CSV tables the build reads into ./cache.
// Usage: node fetch-pokeapi.js
const fs = require('fs');
const path = require('path');

const FILES = [
  'pokemon_species', 'pokemon_species_names', 'pokemon_dex_numbers', 'pokedexes',
  'version_groups', 'versions', 'version_names', 'regions', 'encounters',
  'location_areas', 'locations', 'location_names', 'items', 'item_names',
  'item_categories', 'pokemon', 'pokemon_forms', 'pokemon_evolution',
  'pokemon_shapes', 'pokemon_habitats', 'generations', 'berries', 'machines',
  'move_names', 'natures',
];
const BASE = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/';

(async () => {
  const dir = path.join(__dirname, 'cache');
  fs.mkdirSync(dir, { recursive: true });
  for (const f of FILES) {
    const res = await fetch(BASE + f + '.csv');
    if (!res.ok) throw new Error(f + ': HTTP ' + res.status);
    fs.writeFileSync(path.join(dir, f + '.csv'), await res.text());
    console.log('fetched', f);
  }
})();
