# 128 Words

Solve 128 five-letter word puzzles at once, with 133 shared guesses. There's a daily puzzle that's the same for everyone and an unlimited practice mode.

Each board has its own typing row. Letters you've already locked in green show as hints in the right spot. As you type, every board flags letters that can't fit it, so you can see what a guess does to every board before you submit.

## Play

Open `index.html` in a browser, or serve it from any static host such as GitHub Pages. It's a single self-contained file: no build step, server or database.

## Word lists

- **Answers:** 3,250 common five-letter words. No plurals, no "-s" verb forms, no "-ed" past tenses or "-ing" forms, no proper nouns.
- **Accepted guesses:** 14,855 real five-letter words.

---

# Deep Cut

`deepcut/` holds a second game: an endless rarity quiz. Each prompt asks you to name something (a bird, a 1980s comedy, a Hollywood actor, a word that starts with "un", a classical composer…). Common answers barely score; rare ones sink you deeper. Every prompt hides one **Leviathan**: the nichest answer on the list, with a fact about it.

- **Tiers:** Shallows 50 m, Reef 120 m, Twilight 250 m, Midnight 450 m, Abyss 700 m, Leviathan 1,500 m.
- **Breaths:** you get three per prompt, and an answer that isn't on the sonar costs one. Three Twilight-or-deeper catches in a row build a depth streak of up to 3x.
- **Go deeper:** after a catch you can bet it on one more answer from a deeper tier, which scores 1.5x. Miss and you lose the catch.
- **Modes:** a 5-prompt dive, or an endless descent that lasts until you run out of air. Progress, discoveries ("species") and a Leviathan logbook are saved in the browser.

## Play

Serve the `deepcut/` folder from any static host (it fetches `data.json`, so opening the file directly from disk won't work in most browsers), e.g. `python3 -m http.server` inside `deepcut/`.

## The prompt bank

`data.json` holds 1,014 prompts. 1,007 have at least 200 accepted answers each; the other 7 are closed sets such as countries, capitals and chemical elements. Every prompt passes one test: a typical 18–35-year-old can name at least 3 answers. Prompts that failed it (old single movie years, team rosters, small-country cities and the like) were cut or merged into broader ones, such as "a movie made before 1960" or "a city in Eastern Europe".

| Source | Prompts | How rarity is ranked |
|---|---|---|
| Hand-curated categories, merged with WordNet (including letter-group, combined and multi-sport versions) | 110 | Hand-tiered top answers; WordNet extras by word frequency |
| Billboard Hot 100, 1958–2026 | 197 | Weeks on chart plus peak position |
| American movies (Wikipedia movie data, vega-datasets) | 120 | Article length, cast size and IMDb votes |
| Hollywood actors (cast lists from the same movie data) | 29 | Combined weight of their films |
| U.S. baby names, 1880–2008 | 59 | Total popularity |
| Cities (geonamescache) | 40 | Population |
| Books (goodbooks-10k) | 12 | Ratings count |
| Pro athletes: MLB (Lahman), NBA (Basketball-Reference mirror), NFL (nflverse) | 12 | Career length or points within each league, with a hand-picked list of stars on top |
| Pokémon | 1 | Curated fame list |
| Wordplay (starts with, ends with, rhymes, N-letter words, letter puzzles) | 434 | Word frequency (wordfreq) over an 82k-word dictionary |

Sports prompts never stick to one sport. Each one accepts answers from several sports, such as "a stat from baseball, basketball, football, soccer or hockey" or "a player from a Boston team (Red Sox, Celtics, Patriots)".

`deepcut/tools/` has the generator scripts and the hand-written category files (`cur*.txt`). Running `gen_all.py` rebuilds `data.json`. The scripts expect these downloads in their working folder: the Hot 100 CSV (utdata), baby-names.csv (hadley), movies.json (vega-datasets), pokemon_species.csv (PokeAPI), plus Wikipedia movie data (prust), goodbooks-10k and the Lahman baseball CSVs in a sibling `dl/` folder, and the NBA and NFL player files (with Lahman's HallOfFame.csv) in a sibling `sp/` folder. `keep.py` holds the 18–35 filter. They also need the `wordfreq`, `geonamescache` and `nltk` packages with the WordNet and CMU dict corpora.
