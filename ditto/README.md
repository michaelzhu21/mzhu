# ditto.io

A Pokémon trivia game where every prompt has hundreds of right answers, and the rarer your answer, the more it scores.

## How it plays

- **Daily Encounter:** 7 prompts, 25 seconds each (a few more for long prompts), the same for everyone on a given day; a new set arrives at local midnight. Type answers until one fits or the clock runs out. Wrong or unrecognized answers cost nothing but time. The best possible score is 700.
- **Safari Zone:** endless practice in sets of 7. Optional filters for topic, generation and timer (25 s, 45 s or off).
- After each answer, its game sprite stands in the scene and the ball it earned is thrown at it: it opens, takes the answer in, drops, wobbles and clicks shut. Common catches are over sooner, and a tap, Enter or typing on skips it.
- After that you only see the ball you caught. The full breakdown comes at the end of the set: your answer's rank, the most common answers, the Master Ball answer, and a scrolling list of every accepted answer, each labelled with its ball. Search the list, or show one rarity at a time (each filter shows how many answers it holds).
- As the score climbs, the run moves through new places: the next one sweeps past behind the caught ball. The Daily Encounter has eight; the Safari Zone has six of its own, with Pokémon from the games roaming them. A Pokémon that would answer the prompt on screen is never shown.
- Each kind of run has its own entrance. The clock starts after it, and a tap or Enter skips it.
- Leaving mid-set keeps your place (the daily clock keeps running). **Stats** are kept separately for the Daily Encounter and the Safari Zone, in your browser only.

## Elite 4

A multiplayer mode on its own page (`battle.html`, linked from the home header). Up to 8 trainers sit around one table and share one prompt.

- **Rooms:** one trainer creates a room and gets a 4-character code (letters and digits, no look-alikes such as O/0 or I/1). Others type the code to join, or open the invite link the host can copy or share.
- **Turns:** on your turn, name an accepted answer before your clock runs out. An answer already said on this prompt doesn't count, and you can keep trying until time is up. Answers score the same points as in solo play. You can type ahead: an answer entered before your turn is checked right away and sent the moment your turn starts. A right answer still in the box when the clock hits zero is sent for you, and the host allows a moment for answers already on their way.
- **Lives:** running out of time costs a life; at 0 you're caught and watch the rest of the match. After someone is caught, the prompt changes once every remaining trainer has had one more turn.
- **Bonus lives:** every so many points earns a life back (the host sets the amount, or turns it off).
- **Host settings:** room size (2 to 8), seconds per turn, starting lives, and points per bonus life. The last trainer standing wins, and the host can start a rematch straight from the results.

Rooms run without a game server: the host's browser keeps the match, and messages pass through a free public MQTT relay (EMQX, with HiveMQ and Mosquitto as fallbacks). Reloading the page rejoins the same room. If the host drops out (the relay reports them gone, or nothing comes from them for 9 seconds while everyone else's link works), the next trainer in the room takes over as host where the match stands, and a host who comes back rejoins as a trainer. Each guest also nudges the host when a turn's clock runs out, so a host tab in the background, whose timers the browser slows, doesn't stall the match. Copies of the game from different deploys can share a room as long as the guest has every prompt the host can deal; otherwise whoever is out of date is told to reload. Names and answers travel through that public relay, so don't use anything private as a name.

## Animations

They follow the device's reduced-motion setting unless the player chooses: **How to play** has an On/Off switch on both pages, and the home page offers to turn them on when the device has them off. The choice is kept in the browser.

## Rarity

Each prompt's answers are ranked from most to least likely for a typical fan to say:

| Catch | Points | Share of answers |
| --- | --- | --- |
| Poké Ball | 10 | The household names at the top: usually 2 to 9, set per prompt |
| Great Ball | 30 | Next 20% |
| Ultra Ball | 60 | Next 35% |
| Dusk Ball | 85 | The rest, bar one |
| Master Ball | 100 | Exactly one: the rarest answer |

## Prompts

1,189 prompts, each with 200 to 942 accepted answers (about 383,000 in all), across types, matchups, learnsets, moves, stats and size, Pokédex facts, names, Abilities, items, and places and characters. Spelling slips are forgiven when the answer is clear, and forms like "Alolan Raichu" or "Mega Charizard X" are recognized.

## Play

Serve the folder from any static host (or open `index.html` directly). Files:

- `index.html`: Daily Encounter and Safari Zone.
- `battle.html`: Elite 4. `net.js` holds its rooms and the relay client.
- `catch.js`: the catch animation, full screen in solo and on the table in Elite 4. Sprites load from their hosts when needed and aren't stored in this repo: Pokémon, items and balls from PokeAPI's sprite collection (through jsDelivr, or GitHub if that fails), trainers from Pokémon Showdown. Moves show their type's TM, Abilities an Ability Capsule, places a Town Map, and people without a game sprite a silhouette. If nothing loads, balls are drawn and the throw plays with the name alone.
- `places.js`: solo runs only. The Safari Zone's places and its roaming Pokémon, the two entrances, and the trip to a new place.
- `core.js` and `site.css`: the answer judge, rarity tiers, biomes and styles both pages share.
- `data.js`: every prompt and answer (generated, see below).
- `404.html`: what GitHub Pages shows for an address that doesn't exist, with links back into the game.
- `sw.js`: keeps the game on the device after the first visit, so it opens at once and works offline (Elite 4 still needs a connection).
- `favicon.svg`, `icon-*.png` and `manifest.webmanifest`: the tab icon, and the icon and full-screen launch when someone adds the game to a phone's home screen.
- `fonts/`: the Outfit and Figtree typefaces, served from the site itself (SIL Open Font License; the licence files are beside them).
- `og.png`: the picture shown when a link to the game is shared in a chat or post. Its address in the pages' `og:image` tags is absolute; change it if the site moves to its own domain.

## Rebuilding the data

`data.js` is generated. The build reads Pokémon Showdown's data (npm package) and PokeAPI's CSVs.

```bash
cd build && npm install && npm run fetch
```

```bash
node build.js --report
```

Then stamp the pages, so browsers fetch the changed files instead of cached ones (run this after editing any page, `site.css`, `core.js`, `catch.js`, `places.js` or `net.js` too):

```bash
node stamp.js
```

The report goes to `build/cache/report.txt`: each prompt with its top answers and its Master Ball answer. Popularity ratings live in `build/lib/fame.js`; prompt families in `build/lib/families*.js` (families10.js is the newest batch) and `build/lib/world.js`. What players read, both the prompt text and the hint, comes from `build/lib/wording.js`; the build fails if a prompt or its hint names one of its own answers. Add new prompts in a new family at the end of the newest batch file, so they come after every existing prompt in `data.js`.

A rare answer shouldn't pay twice in one set of 7, so sets are picked to share as few Dusk Ball answers as possible. The Safari Zone does it in the page (`dealSet` in `index.html`). The Daily Encounter is planned ahead by `build/lib/daily.js` and kept in `build/lib/daily.json`, so days already planned stay the same when prompts are added; after adding prompts, `node build.js --replan` plans again from the day after tomorrow.

`data.js` stores each prompt's Poké Ball answers in order, its Great, Ultra and Dusk Ball answers as three sorted sets (gaps between ids), and its Master Ball answer (`build/lib/ids.js`). `DITTO.art` says which sprite belongs to each answer, from `build/lib/art.json`. Tiers, and so scores, are exact; inside a tier the game lists answers by overall fame (`DITTO.o`). This keeps the gzipped file near 315 KB.

A fan-made game, not affiliated with Nintendo, Game Freak or The Pokémon Company.
