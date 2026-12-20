// Places, people and items: answer entities plus their prompt families.
const D = require('./data');
const E = require('./entities');
const { families } = require('./families');

const pop = i => E.list[i].pop;

// ===================== PEOPLE =====================
// [name, fame, roles, aliases]
// roles: G gym leader, E elite four, C champion, P professor, V villain/admin, R rival/friend/player, A anime, B frontier/facility boss, K captain/kahuna, L Legends-era, O other
const PEOPLE = `
Ash Ketchum|99|A|Ash,Satoshi
Professor Oak|97|PA|Oak,Samuel Oak,Prof Oak
Brock|96|GA
Misty|96|GA
Jessie|94|AV
James|94|AV
Gary Oak|92|AR|Gary
Giovanni|93|GVA
Nurse Joy|92|AO|Joy
Officer Jenny|90|AO|Jenny
Red|92|RC
Blue|90|RCG|Green (rival)
Cynthia|94|CA
Lance|90|CEA
Lt. Surge|89|GA|Lt Surge,Surge,Lieutenant Surge
Erika|88|GA
Sabrina|88|GA
Koga|87|GEA
Blaine|87|GA
May|89|RA
Dawn|89|RA
Max|85|A
Tracey Sketchit|82|A|Tracey
Iris|86|GCA
Cilan|85|GA
Serena|88|RA
Clemont|86|GA
Bonnie|85|A
Goh|83|A
Chloe|78|A
Liko|82|A
Roy|80|A
Paul|84|A
Steven Stone|90|CA|Steven
Wallace|85|GCA
Leon|89|CA
Lillie|86|RA
Kiawe|80|KA
Mallow|80|KA
Lana|80|KA
Sophocles|78|KA
Hau|80|R
Gladion|83|RA
Guzma|82|V
Lusamine|83|V
Professor Kukui|86|PA|Kukui
N|86|V|Natural Harmonia Gropius
Ghetsis|84|V
Cyrus|84|V
Archie|83|V
Maxie|83|V
Lysandre|84|VA
Rose|78|V|Chairman Rose
Volo|80|LV
Professor Elm|84|P|Elm
Professor Birch|84|P|Birch
Professor Rowan|82|P|Rowan
Professor Juniper|82|P|Juniper
Professor Sycamore|83|PA|Sycamore
Professor Magnolia|76|P|Magnolia
Sonia|78|P
Professor Sada|78|P|Sada
Professor Turo|78|P|Turo
Professor Laventon|74|PL|Laventon
Professor Willow|76|P|Willow
Professor Cerise|72|PA|Cerise
Professor Friede|76|A|Friede,Captain Pikachu's partner
Hop|84|R
Marnie|84|GR
Bede|80|GR
Nemona|84|RC
Arven|82|R
Penny|80|RV|Cassiopeia
Kieran|80|RC
Carmine|76|R
Silver|84|R
Ethan|78|R|Gold
Lyra|76|R
Kris|74|R
Brendan|80|R
Wally|78|R
Barry|79|RA
Lucas|76|R
Cheren|79|RG
Bianca|79|R
Hilbert|74|R
Hilda|76|R
Nate|72|R
Rosa|74|R
Hugh|72|R
Calem|74|R
Shauna|72|RA
Tierno|70|RA
Trevor|70|RA
Elio|72|R
Selene|72|R
Victor|72|R
Gloria|74|R
Florian|70|R
Juliana|70|R
Leaf|74|R
Rei|68|RL
Akari|68|RL
Falkner|78|G
Bugsy|78|G
Whitney|80|G
Morty|80|G
Chuck|76|G
Jasmine|80|G
Pryce|76|G
Clair|78|G
Janine|74|G
Roxanne|78|G
Brawly|76|G
Wattson|76|G
Flannery|78|G
Norman|80|G
Winona|78|G
Tate|74|G
Liza|74|G
Juan|72|G
Roark|76|G
Gardenia|76|G
Maylene|74|G
Crasher Wake|76|G|Wake
Fantina|76|G
Byron|74|G
Candice|76|G
Volkner|78|G
Chili|72|G
Cress|72|G
Lenora|72|G
Burgh|72|G
Elesa|80|G
Clay|72|G
Skyla|76|G
Brycen|72|G
Drayden|72|G
Roxie|72|G
Marlon|70|G
Viola|74|G
Grant|72|G
Korrina|76|G
Ramos|70|G
Valerie|74|G
Olympia|72|G
Wulfric|72|G
Milo|74|G
Nessa|80|G
Kabu|76|G
Bea|76|G
Allister|74|G
Opal|76|G
Gordie|72|G
Melony|72|G
Piers|78|G
Raihan|80|G
Klara|70|R
Avery|70|R
Peony|70|O
Mustard|72|O
Honey|66|O
Katy|72|G
Brassius|70|G
Iono|82|G
Kofu|72|G
Larry|80|GE
Ryme|72|G
Tulip|72|G
Grusha|74|G
Lorelei|78|E
Bruno|78|E
Agatha|78|E
Will|74|E
Karen|76|E
Sidney|74|E
Phoebe|74|E
Glacia|74|E
Drake|74|E
Aaron|72|E
Bertha|72|E
Flint|72|E
Lucian|74|E
Shauntal|72|E
Marshal|72|E
Grimsley|72|E
Caitlin|72|E
Malva|72|E
Siebold|70|E
Wikstrom|70|E
Drasna|70|E
Hala|76|EK
Olivia|74|EK
Acerola|78|EK
Kahili|70|E
Molayne|68|E
Nanu|74|K
Hapu|72|K
Ilima|72|K
Mina|70|K
Rika|72|E
Poppy|76|E
Hassel|72|E
Geeta|74|C
Alder|74|C
Diantha|78|C
Crispin|68|E
Amarys|68|E
Lacey|68|E
Drayton|68|E
Noland|66|B
Greta|66|B
Tucker|66|B
Lucy|66|B
Spenser|66|B
Brandon|66|B
Anabel|70|BO
Thorton|64|B
Dahlia|64|B
Darach|64|B
Argenta|64|B
Palmer|66|B
Ingo|68|BL
Emmet|66|B
Archer|70|V
Ariana|68|V
Proton|66|V
Petrel|66|V
Matt|68|V
Shelly|68|V
Tabitha|68|V
Courtney|68|V
Mars|72|V
Jupiter|72|V
Saturn|70|V
Charon|66|V
Colress|74|V
Zinzolin|62|V
Xerosic|64|V
Celosia|60|V
Mable|60|V
Bryony|60|V
Aliana|60|V
Plumeria|72|V
Faba|72|V
Wicke|64|O
Oleana|72|V
Giacomo|66|V
Mela|68|V
Atticus|66|V
Ortega|66|V
Eri|66|V
Clavell|72|O|Director Clavell
Jacq|66|O
Briar|68|O
Looker|78|O
Bill|80|O
Mr. Fuji|76|O|Mr Fuji,Fuji
Kurt|72|O
Mr. Pokémon|66|O|Mr Pokemon
Lanette|60|O
Celio|60|O
Bebe|60|O
Mr. Briney|66|O|Mr Briney,Briney
Scott|62|O
AZ|74|O
Emma|62|O
Dexio|62|O
Sina|62|O
Burnet|70|O|Professor Burnet
Mohn|60|O
Zinnia|74|O
Taunie|60|R
Urbain|60|R
Dulse|60|O
Zossie|60|O
Soliera|60|O
Phyco|60|O
Sordward|62|V
Shielbert|62|V
Cyllene|66|L
Adaman|68|L
Irida|68|L
Kamado|68|L
Warden Mai|60|L|Mai
Lian|58|L
Arezu|58|L
Calaba|58|L
Palina|60|L
Melli|60|L
Sabi|58|L
Gaeric|58|L
Zisu|60|L
Beni|62|L
Delia Ketchum|80|A|Delia,Ash's Mom,Mrs Ketchum
Ritchie|76|A
Harrison|70|A
Tobias|76|A
Drew|78|A
Harley|74|A
Zoey|72|A
Kenny|70|A
Ursula|66|A
Conway|62|A
Stephan|66|A
Trip|72|A
Sawyer|68|A
Miette|66|A
Alain|80|A
Astrid|60|A
Mairin|64|A
Duplica|62|A
Todd Snap|66|A|Todd
Casey|62|A
AJ|60|A
Damian|62|A
Giselle|60|A
Butch|72|AV
Cassidy|72|AV
Hunter J|72|AV|J
Charles Goodshow|60|A|Mr Goodshow,Goodshow
Amethio|70|A
Spinel|62|A
Hamber|58|A
Gibeon|58|A
Murdock|58|A
Mollie|58|A
Ludlow|56|A
Orla|56|A
Dot|76|A|Nidothing
Lucius|60|A
Raifort|58|O
Tyme|58|O
Saguaro|56|O
Miriam|56|O
Dendra|58|O
Salvatore|56|O
Cedric Juniper|58|O
Fennel|58|O
Amanita|56|O
Cheryl|58|O
Marley|58|O
Riley|66|O
Mira|58|O
Buck|60|O
Benga|56|O
Daisy Oak|66|O|Daisy
Copycat|58|O
Mr. Stone|60|O|Joseph Stone,Mr Stone
Professor Cozmo|58|P|Cozmo
Eusine|64|O
Yancy|54|O
Curtis|54|O
Gurkinn|56|O
Ryuki|58|O
Perrin|60|O
Cyrano|58|O
Mr. Snacksworth|56|O|Snacksworth
Lisia|64|O
Aarune|52|O
Peonia|56|O
Rood|54|V
Giallo|52|V
Gorm|52|V
Bronius|52|V
Ryoku|52|V
Ginter|52|L
Cogita|58|L
Iscan|54|L
Wes|64|O
Rui|60|O
Evice|54|V
Nascour|54|V
Gonzap|54|V
Miror B.|60|V|Miror B,Mirror B
Dakim|52|V
Venus|52|V
Ein|52|V
Duking|50|O
Michael|56|O
Jovi|50|O
Professor Krane|54|P|Krane
Greevil|54|V
Ardos|50|V
Eldes|50|V
Gorigan|50|V
Snattle|50|V
Lovrina|52|V
Exol|50|V
Lunick|54|O
Solana|54|O
Kellyn|52|O
Kate|52|O
Ben|50|O
Summer|50|O
Keith|50|O
Rhythmi|50|O
Professor Hastings|52|P|Hastings
Kincaid|50|V
Gordor|50|V
Blanche|76|O
Candela|76|O
Spark|76|O
Arlo|66|V
Cliff|66|V
Sierra|66|V
Professor Mirror|58|P
Rita|54|O
Phil|54|O
Tim Goodman|70|O|Tim
Harry Goodman|64|O
Lucy Stevens|58|A
Howard Clifford|56|A
Mark|54|O
Ronald|54|O
Dr. Mason|54|P|Doctor Mason,Mason
Neroli|56|P|Professor Neroli
Nobunaga|66|O|Oda Nobunaga
Hideyoshi|56|O|Toyotomi Hideyoshi
Ieyasu|56|O|Tokugawa Ieyasu
Shingen|56|O|Takeda Shingen
Kenshin|56|O|Uesugi Kenshin
Masamune|56|O|Date Masamune
Motochika|52|O|Chosokabe Motochika
Motonari|52|O|Mori Motonari
Yoshihiro|52|O|Shimazu Yoshihiro
Yoshimoto|52|O|Imagawa Yoshimoto
Ujiyasu|52|O|Hojo Ujiyasu
Mitsuhide|54|O|Akechi Mitsuhide
Oichi|54|O
Nagamasa|52|O|Azai Nagamasa
Ginchiyo|52|O|Tachibana Ginchiyo
Muneshige|50|O|Tachibana Muneshige
Hanbei|52|O|Takenaka Hanbei
Kanbei|52|O|Kuroda Kanbei
Kotaro|52|O|Fuma Kotaro
Hanzo|54|O|Hattori Hanzo
Keiji|52|O|Maeda Keiji
Kanetsugu|50|O|Naoe Kanetsugu
Mitsunari|52|O|Ishida Mitsunari
Yukimura|54|O|Sanada Yukimura
Ranmaru|52|O|Mori Ranmaru
Tadakatsu|52|O|Honda Tadakatsu
Magoichi|50|O|Saika Magoichi
Okuni|50|O
Gracia|50|O
Professor Ivy|64|A|Ivy
Rudy|58|A
Cissy|58|A
Danny|56|A
Luana|56|A
Melanie|58|A
Samurai|60|A
Lara Laramie|56|A
Macy|56|A
Morrison|58|A
Tyson|58|A
Solidad|58|A
Nando|58|A
Jessebelle|54|A
Reggie|62|A
Johanna|58|A
Caroline|58|A
Grace|58|A
Cameron|58|A
Virgil|56|A
Burgundy|58|A
Georgia|58|A
Nini|54|A
Aria|60|A
Palermo|54|A
Samson Oak|58|A|Samson
Dr. Namba|52|AV|Doctor Namba
Matori|56|AV
`;

const ROLE_NAME = { G: 'Gym Leader', E: 'Elite Four member', C: 'Champion', P: 'Professor', V: 'Villain', R: 'Rival or player character', A: 'Anime character', B: 'Battle facility boss', K: 'Trial captain or kahuna', L: 'Legends: Arceus character', O: 'Other character' };
const people = [];
for (const line of PEOPLE.trim().split('\n')) {
  const [name, fame, roles, al] = line.split('|');
  if (+fame < 50) continue;
  const i = E.add('c:' + name.toLowerCase(), 'c', name, al ? al.split(',') : [], +fame, { name, roles });
  people.push({ i, roles });
}

families.push({ name: 'people', fn: () => [
  { cat: 'world', text: 'Name a human character from the Pokémon games or anime', hint: 'Gym Leaders, rivals, professors, villains, anime regulars… any named human.', ids: people.map(p => p.i), score: pop, max: 2000 },
  { cat: 'world', text: 'Name a Gym Leader, Elite Four member, Champion, trial captain, kahuna, battle facility boss or professor', hint: 'From any main-series game (or its anime counterpart).', ids: people.filter(p => /[GECKBP]/.test(p.roles)).map(p => p.i), score: pop, max: 2000 },
  { cat: 'world', text: 'Name a game character who isn\'t a Gym Leader or Elite Four member', hint: 'Rivals, professors, villains, champions, captains, side characters…', ids: people.filter(p => !/[GE]/.test(p.roles) && !/^A$/.test(p.roles)).map(p => p.i), score: pop, max: 2000 },
] });

// ===================== PLACES =====================
const PLACE_FAME = {
  83: 'Castelia City, Nimbasa City, Hau’oli City, Hau\'oli City, Motostoke, Wyndon, Hammerlocke, Mesagoza, Jubilife City, Hearthome City, Veilstone City, Sootopolis City, Mossdeep City, Lilycove City, Nuvema Town, Vaniville Town, Postwick, Cabo Poco, Iki Town, Twinleaf Town, Sandgem Town, Spear Pillar, Mt. Coronet, Sky Pillar, Mt. Pyre, Battle Frontier, Battle Tower, Dragonspiral Tower, Opelucid City, Prism Tower, Aether Paradise, Area Zero, Jubilife Village, N\'s Castle, Distortion World, Eterna City, Oreburgh City, Canalave City, Snowpoint City, Sunyshore City, Pastoria City, Driftveil City',
  77: 'Lake Verity, Lake Valor, Lake Acuity, Meteor Falls, Granite Cave, Cave of Origin, Icirrus City, Mistralton City, Striaton City, Santalune City, Cyllage City, Shalour City, Coumarine City, Laverre City, Anistar City, Snowbelle City, Konikoni City, Malie City, Heahea City, Seafolk Village, Po Town, Vast Poni Canyon, Turffield, Hulbury, Stow-on-Side, Ballonlea, Circhester, Spikemuth, Wedgehurst, Slumbering Weald, Levincia, Cascarrafa, Medali, Montenevera, Alfornada, Artazon, Eterna Forest, Floaroma Town, Solaceon Town, Celestic Town, Stark Mountain, Iron Island, Great Marsh, Old Chateau, Pinwheel Forest, Chargestone Cave, Twist Mountain, Giant Chasm, Relic Castle, Parfum Palace, Mount Lanakila, Lush Jungle, Glimwood Tangle, Galar Mine, Energy Plant, Casseroya Lake, Glaseado Mountain, Asado Desert, Zero Lab, Mossui Town, Naranja Academy, Uva Academy, Altar of the Sunne, Altar of the Moone, Celestial Tower, Unity Tower, Tower of Mastery, Turnback Cave, Ten Carat Hill, Reflection Cave, Terminus Cave, Pokémon Village, Lostlorn Forest, Abundant Shrine, Lost Tower, Mirage Tower, Radio Tower, Trainer Tower',
  92: 'Pallet Town, Viridian City, Pewter City, Cerulean City, Vermilion City, Lavender Town, Celadon City, Saffron City, Mt. Moon, Viridian Forest, Pokémon Tower, Indigo Plateau',
  86: 'Cinnabar Island, Fuchsia City, Safari Zone, Seafoam Islands, Cerulean Cave, Rock Tunnel, Silph Co., S.S. Anne, Victory Road, Pokémon Mansion, Power Plant, Diglett\'s Cave, Mt. Silver, Goldenrod City, New Bark Town, Ecruteak City, Ilex Forest, Ruins of Alph, Lake of Rage, Littleroot Town, Lumiose City',
  80: 'Cherrygrove City, Violet City, Azalea Town, Olivine City, Cianwood City, Mahogany Town, Blackthorn City, Burned Tower, Bell Tower, Tin Tower, Sprout Tower, Whirl Islands, Ice Path, Dragon\'s Den, Union Cave, Slowpoke Well, National Park, Oldale Town, Petalburg City, Rustboro City, Dewford Town, Slateport City, Mauville City, Verdanturf Town, Fallarbor Town, Lavaridge Town, Fortree City, Lilycove City, Mossdeep City, Sootopolis City, Pacifidlog Town, Ever Grande City, Mt. Pyre, Sky Pillar, Mt. Chimney, Meteor Falls, Granite Cave, Petalburg Woods, Twinleaf Town, Sandgem Town, Jubilife City, Oreburgh City, Floaroma Town, Eterna City, Hearthome City, Solaceon Town, Veilstone City, Pastoria City, Celestic Town, Canalave City, Snowpoint City, Sunyshore City, Mt. Coronet, Spear Pillar, Lake Verity, Lake Valor, Lake Acuity, Eterna Forest, Old Chateau, Great Marsh, Iron Island, Stark Mountain, Nuvema Town, Accumula Town, Striaton City, Nacrene City, Castelia City, Nimbasa City, Driftveil City, Mistralton City, Icirrus City, Opelucid City, Pinwheel Forest, Dragonspiral Tower, Relic Castle, Chargestone Cave, Vaniville Town, Santalune City, Cyllage City, Shalour City, Coumarine City, Laverre City, Anistar City, Snowbelle City, Prism Tower, Hau’oli City, Iki Town, Konikoni City, Malie City, Po Town, Aether Paradise, Postwick, Wedgehurst, Motostoke, Hammerlocke, Wyndon, Spikemuth, Circhester, Ballonlea, Hulbury, Turffield, Stow-on-Side, Mesagoza, Area Zero, Jubilife Village, Cabo Poco, Levincia, Artazon, Cascarrafa, Medali, Montenevera, Alfornada, Cortondo, Porto Marinada, Glaseado Mountain',
};
// Places most players remember from Gen 5 on, above the rest of their region.
PLACE_FAME[70] = 'Dreamyard, Desert Resort, Castelia Sewers, Battle Subway, Abyssal Ruins, Undella Bay, Reversal Mountain, Floccesy Ranch, PokéStar Studios, Join Avenue, Black Tower, White Treehollow, Royal Unova, Musical Theater, Skyarrow Bridge, Driftveil Drawbridge, Cold Storage, Relic Passage, Moor of Icirrus, Challenger\'s Cave, Liberty Garden, Entralink, Santalune Forest, Lysandre Labs, Battle Maison, Glittering Cave, Lost Hotel, Poké Ball Factory, Team Flare Secret HQ, Kalos Power Plant, Ambrette Aquarium, Frost Cavern, Shabboneau Castle, Sea Spirit’s Den, Friend Safari, Verdant Cavern, Hau’oli Cemetery, Melemele Meadow, Brooklet Hill, Wela Volcano Park, Paniola Ranch, Haina Desert, Malie Garden, Mount Hokulani, Hokulani Observatory, Resolution Cave, Exeggutor Island, Battle Tree, Ultra Space, Ultra Megalopolis, Ruins of Conflict, Ruins of Life, Ruins of Abundance, Ruins of Hope, Poké Pelago, Lake of the Sunne, Lake of the Moone, Ancient Poni Path, Poni Plains, Team Rocket\'s Castle, Master Dojo, Tower of Darkness, Tower of Waters, Max Lair, Crown Shrine, Giant\'s Cap, Lake of Outrage, Motostoke Riverbank, Rolling Fields, Hammerlocke Hills, Bridge Field, Dusty Bowl, Giant\'s Mirror, Freezington, Mossdeep Space Center, Timeless Woods, Oni Mountain, Kitakami Hall, Loyalty Plaza, Socarrat Trail, Zapapico, Los Platos, Poco Path, Inlet Grotto, Grasswither Shrine, Icerend Shrine, Groundblight Shrine, Firescourge Shrine, Coastal Biome, Savanna Biome, Canyon Biome, Polar Biome, Area Zero Underdepths';
const placeFame = new Map(); for (const [s, l] of Object.entries(PLACE_FAME).sort((a, b) => b[0] - a[0])) l.split(',').forEach((n, k) => { if (!placeFame.has(n.trim())) placeFame.set(n.trim(), +s - Math.min(1.5, k * 0.02)); });
const REGION_GEN = { kanto: 1, johto: 2, hoenn: 3, sinnoh: 4, unova: 5, kalos: 6, alola: 7, galar: 8, hisui: 8, paldea: 9, orre: 3 };
const REGION_BASE = { kanto: 72, johto: 66, hoenn: 64, sinnoh: 63, unova: 58, kalos: 58, alola: 58, galar: 58, hisui: 54, paldea: 58, orre: 48 };
const places = []; const placeSeen = new Map();
for (const l of D.locations) {
  if (!l.region) continue;
  let name = l.name.replace(/\s*\(Area [A-Za-z]+\)$/, '').trim();
  if (/^(Sea )?Route \d|^Route \d|Unknown|Mystery Zone|Faraway place|^\d|Distant land|Link trade|Day-Care|^Area \d|Pokémon League$/.test(name) && !/Pokémon League/.test('')) {
    if (/^(Sea )?Route|Unknown|Mystery|Faraway|Distant|Link trade|Day-Care|^\d|^Area \d/.test(name)) continue;
  }
  if (/^Route \d|^Sea Route|Paldean Sea$|^(Unova|Kanto|Johto|Hoenn|Sinnoh|Kalos|Alola|Galar|Paldea)$/.test(name)) continue;
  // Encounter-table buckets, not places: "Roaming Kanto", "Random caves across the Isle of Armor"…
  if (/^Roaming |\(Roaming\)|^Random |^Max Dens in |^Route Gate$/.test(name)) continue;
  const k = name.toLowerCase();
  if (placeSeen.has(k)) { placeSeen.get(k).regions.add(l.region); continue; }
  const pf = placeFame.has(name) ? placeFame.get(name) : (REGION_BASE[l.region] || 50) + (/(City|Town|Village)$/.test(name) ? 6 : 0) - (/(Area|Gate|House|Shop|Center|Hideout|Bldg|Lab|Station)$/i.test(name) ? 6 : 0);
  const al = name.includes('’') ? [name.replace(/’/g, "'"), name.replace(/’/g, '')] : [];
  if (/^Mt\. /.test(name)) al.push(name.replace(/^Mt\. /, 'Mount '));
  if (/^Mount /.test(name)) al.push(name.replace(/^Mount /, 'Mt. '));
  const i = E.add('l:' + k, 'l', name, al, pf, { name });
  const rec = { i, name, regions: new Set([l.region]), town: /(City|Town|Village|Island)$/.test(name) };
  placeSeen.set(k, rec); places.push(rec);
}
// Well-known places the location tables lack: [name, region, fame, aliases]
const EXTRA_PLACES = [
  ['Silph Co.', 'kanto', 82, 'Silph Company,Silph Co'], ['Celadon Department Store', 'kanto', 74, 'Celadon Dept. Store,Celadon Mall'], ['Underground Path', 'kanto', 66], ['Fighting Dojo', 'kanto', 70],
  ['Cycling Road', 'kanto', 76, 'Bike Road'], ['Rocket Hideout', 'kanto', 70, 'Team Rocket Hideout,Rocket Game Corner Hideout'], ['Olivine Lighthouse', 'johto', 70, 'Glitter Lighthouse'],
  ['Weather Institute', 'hoenn', 68], ['Trick House', 'hoenn', 68], ['Aqua Hideout', 'hoenn', 66, 'Team Aqua Hideout'], ['Devon Corporation', 'hoenn', 72, 'Devon Corp.,Devon Corp,Devon Company'],
  ['Grand Underground', 'sinnoh', 70, 'Sinnoh Underground'], ['Ramanas Park', 'sinnoh', 60], ['Galaxy Hall', 'hisui', 60], ['Obsidian Fieldlands', 'hisui', 68], ['Crimson Mirelands', 'hisui', 64],
  ['Cobalt Coastlands', 'hisui', 64], ['Coronet Highlands', 'hisui', 64], ['Alabaster Icelands', 'hisui', 64], ['Pokémon World Tournament', 'unova', 66, 'PWT'], ['Blueberry Academy', 'unova', 72, 'Blueberry'],
  ['Terarium', 'unova', 66], ['Sea Spirit\u2019s Den', 'kalos', 58, "Sea Spirit's Den,Sea Spirits Den"], ['Battle Maison', 'kalos', 60], ['Hotel Z', 'kalos', 62], ['Festival Plaza', 'alola', 66],
  ['Wild Area', 'galar', 80], ['Rose Tower', 'galar', 62, 'Rose of the Rondelands'], ['Route 9 Tunnel', 'galar', 56], ['Isle of Armor', 'galar', 76, 'The Isle of Armor'], ['Crown Tundra', 'galar', 76, 'The Crown Tundra'],
  ['Wyndon Stadium', 'galar', 66], ['Area Zero Underdepths', 'paldea', 58], ['Great Crater of Paldea', 'paldea', 64, 'Paldea Crater,Great Crater'], ['Colonnade Hollow', 'paldea', 52], ['Fury Falls', 'paldea', 52],
];
for (const [name, region, pf, al] of EXTRA_PLACES) {
  const k = name.toLowerCase();
  if (placeSeen.has(k)) { placeSeen.get(k).regions.add(region); continue; }
  const i = E.add('l:' + k, 'l', name, al ? al.split(',') : [], pf, { name });
  const rec = { i, name, regions: new Set([region]), town: false };
  placeSeen.set(k, rec); places.push(rec);
}
const inRegions = rs => places.filter(p => [...p.regions].some(r => rs.includes(r))).map(p => p.i);
families.push({ name: 'places', fn: () => [
  { cat: 'world', text: 'Name a place from any Pokémon region (no numbered routes)', hint: 'Towns, cities, caves, forests, towers, islands, lakes… from Kanto to Paldea.', ids: places.map(p => p.i), score: pop, max: 2000 },
  { cat: 'world', text: 'Name a place in Kanto, Johto, Hoenn or Sinnoh (no numbered routes)', hint: 'Towns, cities, caves, forests, towers, islands… from the first four regions.', ids: inRegions(['kanto', 'johto', 'hoenn', 'sinnoh']), score: pop, max: 2000 },
  { cat: 'world', text: 'Name a place in Kanto, Johto or Hoenn (no numbered routes)', hint: 'Towns, cities, caves, forests, towers, islands…', ids: inRegions(['kanto', 'johto', 'hoenn']), score: pop, max: 2000 },
  { cat: 'world', text: 'Name a place in Unova, Kalos, Alola, Galar or Paldea (no numbered routes)', hint: 'Towns, cities, caves, deserts, lakes, academies…', ids: inRegions(['unova', 'kalos', 'alola', 'galar', 'paldea']), score: pop, max: 2000 },
  { cat: 'world', text: 'Name a place in Sinnoh, Hisui or Unova (no numbered routes)', hint: 'Diamond/Pearl/Platinum, Legends: Arceus or Black/White locations.', ids: inRegions(['sinnoh', 'hisui', 'unova']), score: pop, max: 2000 },
] });

// ===================== ITEMS =====================
const items = [...E.itemInfo.entries()].map(([name, o]) => ({ name, o, i: E.id('i:' + name.toLowerCase()) }));
const has = (o, ...cats) => cats.some(c => o.cats.has(c));
const isBall = it => /Ball$/.test(it.name) && (has(it.o, 'standard-balls', 'special-balls', 'apricorn-balls') || (it.o.sd && it.o.sd.isPokeball));
const isBerry = it => /Berry$/.test(it.name);
const isMega = it => (it.o.sd && it.o.sd.megaStone) || has(it.o, 'mega-stones');
const isZ = it => (it.o.sd && it.o.sd.zMove) || has(it.o, 'z-crystals');
const isKey = it => has(it.o, 'plot-advancement', 'gameplay', 'event-items') && !it.o.sd;
const isMedicine = it => has(it.o, 'healing', 'status-cures', 'revival', 'pp-recovery', 'vitamins', 'medicine', 'stat-boosts', 'picky-healing', 'baking-only', 'effort-drop', 'nature-mints');
const held = it => it.o.sd && !isBerry(it) && !isMega(it) && !isZ(it) && !it.o.sd.isPokeball && !it.o.sd.onMemory && !it.o.sd.onPlate && !it.o.sd.isGem;
const I = (text, hint, pred, max) => ({ cat: 'items', text, hint, ids: items.filter(pred).map(x => x.i), score: pop, max: max || 2000 });
families.push({ name: 'items', fn: () => [
  I('Name an item from the Pokémon games', 'Anything you can put in the Bag: Poké Balls, medicine, Berries, held items, key items, evolution stones…', () => true),
  I('Name a held item (not a Berry, Mega Stone, Z-Crystal, Gem, Plate or Memory)', 'Items like Leftovers, Choice Scarf, Life Orb, Charcoal or Everstone.', held),
  I('Name a Berry, a Poké Ball, or a medicine item', 'Oran Berry, Great Ball, Super Potion, Rare Candy, Full Heal, Protein…', it => isBerry(it) || isBall(it) || isMedicine(it)),
  I('Name a Mega Stone, Z-Crystal, Plate, Memory, Gem or Berry', 'Charizardite X, Pikanium Z, Flame Plate, Fire Memory, Fire Gem, Sitrus Berry…', it => isMega(it) || isZ(it) || isBerry(it) || (it.o.sd && (it.o.sd.onPlate || it.o.sd.onMemory || it.o.sd.isGem)) || has(it.o, 'plates', 'memories', 'jewels')),
  I('Name a key item or story item from any main-series game', 'Bicycle, Old Rod, Silph Scope, Poké Flute, S.S. Ticket, Card Key, Devon Goods, Secret Key…', it => isKey(it) || it.name === 'Poké Flute'),
  I('Name an item that has "Ball", "Berry", "Stone", "Orb" or "Herb" in its name', 'Great Ball, Oran Berry, Fire Stone, Life Orb, White Herb…', it => /\b(Ball|Berry|Stone|Orb|Herb)\b/.test(it.name)),
  I('Name a battle item that isn\'t a Berry', 'Anything a Pokémon holds for an effect in battle: Leftovers, Life Orb, Mega Stones, Plates, Gems, Choice items… (evolution items don\'t count)', it => it.o.sd && !isBerry(it) && !it.o.sd.isPokeball && !has(it.o, 'evolution') && !it.o.sd.evolutionItem && !/ Stone$|^Everstone$/.test(it.name)),
] });

// ===================== MIXED LETTER PROMPTS =====================
const LETTER_POOL = E.list.map((e, i) => ({ e, i })).filter(x => 'pfmai'.includes(x.e.k) && x.e.k !== 'f');
families.push({ name: 'mixed', fn: () => {
  const out = [];
  for (const c of 'ABCDEFGHIJKLMNOPRSTUVWZ') {
    const ids = LETTER_POOL.filter(x => x.e.n.normalize('NFD').toUpperCase().startsWith(c)).map(x => x.i);
    out.push({ cat: 'world', text: 'Name a Pokémon, move, Ability or item that starts with ' + c, hint: 'Any one of the four. Pokémon species, moves, Abilities and items all count.', ids, score: i => pop(i) + (E.list[i].k === 'p' ? 2 : 0), max: 900 });
  }
  return out;
} });

module.exports = { people, places, items };
