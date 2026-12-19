# ditto.io

A Pokémon trivia game where every prompt has hundreds of right answers, and the rarer your answer, the more it scores.

## How it plays

- **Daily run:** 7 prompts, 25 seconds each, the same for everyone on a given day. Type answers until one fits or the clock runs out. Wrong or unrecognized answers cost nothing but time. The best possible run is 700.
- **Practice:** unlimited prompts. Filter by category and generation, pick 25 s, 45 s or no timer, and play 7, 15 or endless.
- **Stats:** daily streak, best run, and how often you hit each rarity. Saved in your browser only.

## Rarity

Each prompt's answers are ranked from most to least likely for a typical fan to say:

| Tier | Points | Share of answers |
| --- | --- | --- |
| Common | 10 | The top 3 |
| Uncommon | 30 | Next 20% |
| Rare | 60 | Next 35% |
| Legendary | 85 | The rest, bar one |
| Shiny | 100 | Exactly one: the rarest answer |

## Prompts

1,039 prompts, each with 200 to 910 accepted answers (about 340,000 in all), across types, matchups, learnsets, moves, stats and size, Pokédex facts, names, Abilities, items, and places and characters. Spelling slips are forgiven when the answer is clear, and forms like "Alolan Raichu" or "Mega Charizard X" are recognized.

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

The report goes to `build/cache/report.txt`: each prompt with its top answers and its Shiny. Popularity ratings live in `build/lib/fame.js`; prompt families in `build/lib/families*.js` and `build/lib/world.js`.

A fan-made game, not affiliated with Nintendo, Game Freak or The Pokémon Company.
