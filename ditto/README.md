# ditto.io

A Pokémon trivia game where every prompt has hundreds of right answers, and the rarer your answer, the more it scores.

## How it plays

- **Daily Encounter:** 7 prompts, 25 seconds each (a few more for long prompts), the same for everyone on a given day; a new set arrives at local midnight. Type answers until one fits or the clock runs out. Wrong or unrecognized answers cost nothing but time. The best possible score is 700.
- **Safari Zone:** endless practice in sets of 7. Optional filters for topic, generation and timer (25 s, 45 s or off).
- After each answer you only see the ball you caught. The full breakdown comes at the end of the set: your answer's rank, the most common answers, the Shiny, and a scrolling list of every accepted answer, each labelled with its ball. Search the list, or show one rarity at a time (each filter shows how many answers it holds).
- Leaving mid-set keeps your place (the daily clock keeps running). **Stats** are kept separately for the Daily Encounter and the Safari Zone, in your browser only.

## Rarity

Each prompt's answers are ranked from most to least likely for a typical fan to say:

| Catch | Points | Share of answers |
| --- | --- | --- |
| Poké Ball | 10 | The household names at the top: usually 2 to 9, set per prompt |
| Great Ball | 30 | Next 20% |
| Ultra Ball | 60 | Next 35% |
| Master Ball | 85 | The rest, bar one |
| Shiny | 100 | Exactly one: the rarest answer |

## Prompts

1,160 prompts, each with 200 to 942 accepted answers (about 375,000 in all), across types, matchups, learnsets, moves, stats and size, Pokédex facts, names, Abilities, items, and places and characters. Spelling slips are forgiven when the answer is clear, and forms like "Alolan Raichu" or "Mega Charizard X" are recognized.

## Play

Open `index.html` in a browser, or serve the folder from any static host. It needs `data.js` beside it.

## Rebuilding the data

`data.js` is generated. The build reads Pokémon Showdown's data (npm package) and PokeAPI's CSVs.

```bash
cd build && npm install && npm run fetch
```

```bash
node build.js --report
```

The report goes to `build/cache/report.txt`: each prompt with its top answers and its Shiny. Popularity ratings live in `build/lib/fame.js`; prompt families in `build/lib/families*.js` (families4.js is the newest batch) and `build/lib/world.js`.

A fan-made game, not affiliated with Nintendo, Game Freak or The Pokémon Company.
