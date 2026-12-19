# Institution

A rarity quiz played in 7-question exams. Each prompt asks you to name something (a bird, a 1980s comedy, a Hollywood actor, a word that starts with "un", a classical composer…). Common answers barely score; rare ones rank higher, in five tiers named after colleges.

- **Crests:** every tier name comes with a small shield in that school's colors and initials (original designs, not the schools' official logos).
- **Tiers**, from most common to rarest: Community College +10, UF +30, GT +60, Duke +85, Princeton +100 (the same points as Krillion). Community College holds only the 3–5 most obvious answers to a question, and Princeton holds exactly one: the single rarest answer on the key. Everything else rare is Duke.
- **Time:** you get 25 seconds per question and can guess as often as you like until time runs out. The clock never pauses, even if you leave or reload, but there is no limit on time between prompts. Small typos are autocorrected (1 letter off for short answers, 2 for 8+ letters, 3 for 13+). Capitalization never matters.
- **Scoring:** your first real answer locks in and scores by its rarity tier. An exam's score is the sum. There are no streak bonuses or multipliers, and wrong guesses cost nothing but time.
- **Review:** the answer key stays hidden during the exam. On the grade screen, tap any question to see every answer on its key, tier by tier, and search it to check what any other answer would have scored.
- **Transitions:** after an answer the card eases to its new size and the result and Next button fade up in turn; Next question and See your grade fade the card out before the next screen comes in. There's no button to leave an exam midway; closing the page keeps it saved, and Resume picks it up.
- **Animations:** each tier has its own, kept on the answer and the score: Community College a clean pop, UF a ring, GT a small spark burst, Duke a double ring and a card glow, Princeton a badge shimmer and a confetti burst. The night campus behind the game drifts toward sunrise as your score climbs.
- **Modes:** the **Daily Exam** (the same 7 questions for everyone each day, switching at midnight U.S. Eastern time; one try, with a daily streak and a shareable result) and the **Study Guide**, a 7-question practice exam you can take as many times as you like. Progress, answers you've found and a transcript of your tier counts are saved in the browser.

## Play

Play it at **https://michaelzhu21.github.io/Institutions/** once GitHub Pages is on (Settings → Pages → Deploy from a branch → `main`, `/ (root)`).

To run it locally, serve this folder from any static host. The game fetches `data.json`, so opening `index.html` straight from disk won't work in most browsers. For example, run `python3 -m http.server` here and open http://localhost:8000.

## The prompt bank

`data.json` holds 1,306 prompts: 1,019 regular prompts and 287 letter twists. Regular prompts have at least 200 accepted answers each, except closed sets such as countries, capitals, U.S. state capitals, territories, former countries and chemical elements. Every prompt passes one test: a typical 18–35-year-old can name at least 3 answers. Prompts that failed it (old single movie years, team rosters, small-country cities and the like) were cut or merged into broader ones, such as "a movie made before 1960" or "a city in Eastern Europe".

| Source | Prompts | How rarity is ranked |
|---|---|---|
| Hand-curated categories, merged with WordNet (including letter-group, combined and multi-sport versions) | 110 | Hand-tiered top answers; WordNet extras by word frequency |
| Billboard Hot 100, 1958–2026 | 197 | Weeks on chart plus peak position |
| American movies (Wikipedia movie data, vega-datasets) | 120 | Article length, cast size and IMDb votes |
| Hollywood actors (cast lists from the same movie data) | 29 | Combined weight of their films |
| U.S. baby names, 1880–2008 | 59 | Total popularity |
| Cities and towns (GeoNames cities500, every place with 500+ people, no cap), including the whole world and every state or provincial capital | 42 | Population |
| Countries, capitals, territories, former countries and U.S. state capitals (hand-curated, including de facto states such as Somaliland and Transnistria and territory capitals such as Nuuk and Adamstown) | 6 | Hand-tiered |
| Letter twists on other prompts (see below) | 287 | The parent prompt's ranking |
| Books (goodbooks-10k) | 12 | Ratings count |
| Pro athletes: MLB (Lahman), NBA (Basketball-Reference mirror), NFL (nflverse) | 12 | Career length or points within each league, with a hand-picked list of stars on top |
| Pokémon | 1 | Curated fame list |
| Wordplay (starts with, ends with, rhymes, N-letter words, letter puzzles) | 434 | Word frequency (wordfreq) over a 325k-word dictionary (see below) |

Sports prompts never stick to one sport. Each one accepts answers from several sports, such as "a stat from baseball, basketball, football, soccer or hockey" or "a player from a Boston team (Red Sox, Celtics, Patriots)".

`tools/` has the generator scripts and the hand-written category files (`cur*.txt`). Running `gen_all.py` rebuilds `data.json`. The scripts expect these downloads in their working folder: the Hot 100 CSV (utdata), baby-names.csv (hadley), movies.json (vega-datasets), pokemon_species.csv (PokeAPI), plus Wikipedia movie data (prust), goodbooks-10k and the Lahman baseball CSVs in a sibling `dl/` folder, and the NBA and NFL player files (with Lahman's HallOfFame.csv) in a sibling `sp/` folder. `keep.py` holds the 18–35 filter. They also need the `wordfreq`, `geonamescache` and `nltk` packages with the WordNet and CMU dict corpora.

The 40 city and town prompts are then rebuilt by `tools/cities500.py`, from geonamescache's bundled cities500 list merged with the `cities500.txt` dump in the npm package `cities-500-structured`. It keeps real neighbourhoods (Hollywood, Harlem, Surry Hills), drops numbered districts and building names, and adds well-known old names (Bombay, Peking, Genf).

`tools/geo_extra.py` then adds every country and capital: de facto states and the UK's nations, the capitals of territories and breakaway states, and the territory, former-country and U.S. state-capital prompts.

### How answers are ranked

Every list runs from the best-known answer to the most obscure (`tools/rerank.py`):

- **Things and words** (animals, foods, tools, sports terms, rhymes): word frequency from [wordfreq](https://github.com/rspeer/wordfreq) reorders each tier, and an answer moves up a tier only when it is clearly better known than the answers there. Everyday words that mean something else ("Round" as a cut of meat, "Citation" the racehorse) and WordNet's long tail don't get that boost.
- **Countries, states and capitals:** the same, with the old order counting more, since names like Chad or Jordan are common for other reasons.
- **People, songs, movies, books and cities:** titles and names are full of everyday words, so these keep their source order (chart runs, vote counts, name counts, population).
- **Hand picks:** the Community College answers of 323 lists are picked by hand in `tools/picks.py` (e.g. Ice Ice Baby and Vogue for 1990, not chart-run leaders like Close To You). A pick the key was missing is added, so obvious answers like Billie Jean or Halloween count.
- Tier sizes follow the list: 5 Community College, then about 6% UF and 14% GT, and Duke for the rest. Twists cut their own matches the same way, so the best-known animal starting with U–Z (Zebra) is Community College there even if it isn't among the best-known animals overall.

### Letter twists

Krillion-style twists on other prompts: "a city in Europe ending in -burg", "a country that starts with C", "a dog breed ending in terrier", "a disease ending in -itis", "a chemical element named after a place", "a Hollywood actor whose first and last names start with the same letter". `tools/derive.py` builds them. Each twist stores only its parent prompt and a pattern. The game filters the parent's answers when the twist comes up and keeps the parent's rarity order, so the twists add almost nothing to `data.json`. A twist is kept only if a typical player knows at least 4 of its answers (3 for small closed sets). It also needs enough answers: 40 for city twists, 100 for other topics, and 25 for suffix rules like "-terrier".

Nature and science also get hand-written twists, kept if they have at least 6 answers and 3 well-known ones: "a fish named after another animal", "a bird that's a kind of owl", "a mushroom with an apostrophe in its name", "a disease named after a person", "a unit named after a person", "a noble gas", "a constellation of the zodiac", plus letter rules on chemical elements and constellations. If you name a real answer that breaks the rule, the game says so instead of autocorrecting it into something else.

### The word dictionary

Word prompts ("starts with un", "13 or more letters"...) accept any word in one shared dictionary of 324,637 words. Dictionary.com and Merriam-Webster don't publish their word lists, so `tools/bigdict.py` merges the biggest open lists that track them:

- Merriam-Webster's *Webster's Second New International Dictionary* (1934, public domain, the `web2` file shipped with BSD and macOS).
- ENABLE, the public-domain Scrabble list.
- SCOWL up to size 70, the spell-check list behind most open-source spell checkers (npm `wordlist-english`).
- A hand list of recent additions to Merriam-Webster and Dictionary.com, such as rizz, delulu, doomscroll and situationship.

Proper nouns and slurs are left out. Words are ranked by how often people actually use them (wordfreq), so an obscure Webster's word like "unascertainableness" scores as a Duke. Each word question's one Princeton is its own chosen rarest word, and its Community Colleges are the 3–5 most common words that fit.

Webster's 1934 also keeps old spellings that read as typos today, such as "untill" and "begining". With codespell's misspelling list as a fifth argument, `bigdict.py` takes those 313 words out of the dictionary and the game autocorrects them to the modern word.

Full rebuild order: `gen_all.py`, then `cities500.py <cities500.txt> ../data.json`, `geo_extra.py ../data.json`, `derive.py <cities500.txt> ../data.json` and `bigdict.py ../data.json <web2> <enable1.txt> <wordlist-english/package> <codespell dictionary.txt>`.
