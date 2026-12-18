"""Letter-twist prompts (krillion style): "Name a city in Europe that starts with K",
"Name a mammal with a double letter in its name", "Name a chemical element named after a person"...

Each twist is stored as {q, k, d: parent prompt, r: regex, l, f, n}. The game filters the parent's
answers with r (tested on the accent-folded, lower-cased primary name) and keeps the parent's
rarity order, so twists cost almost nothing in data.json.

Usage: python3 derive.py path/to/cities500.txt path/to/data.json   (run after cities500.py and geo_extra.py)
"""
import sys, re, json, random, unicodedata
import geonamescache
from nltk.corpus import wordnet as wn
from build import nkey
import cities500

random.seed(7)
LET = 'abcdefghijklmnopqrstuvwxyz'


def fold(s):
    s = unicodedata.normalize('NFD', s)
    return ''.join(ch for ch in s if not 0x300 <= ord(ch) <= 0x36f).lower()


def js_hash(s):
    """the game's prompt id: djb2-xor over UTF-16 code units, base 36"""
    h = 5381
    for ch in s.encode('utf-16-le').decode('utf-16-le'):
        o = ord(ch)
        units = [o] if o < 0x10000 else [0xD800 + ((o - 0x10000) >> 10)]  # JS for..of + charCodeAt(0): high surrogate
        h = ((h * 33) ^ units[0]) & 0xffffffff
    d = '0123456789abcdefghijklmnopqrstuvwxyz'; out = ''
    while True:
        h, r = divmod(h, 36); out = d[r] + out
        if not h: return out


def matching(e, rx):
    """the entry with the name that fits moved to the front, or None. An alternate name counts only if it
    extends the main one (\"Jack Russell\" -> \"Jack Russell terrier\"), so unrelated aliases don't sneak in."""
    ns = e.split('/'); p0 = fold(ns[0])
    for i, n in enumerate(ns):
        f = fold(n)
        if (i == 0 or p0 in f or f in p0) and re.search(rx, f):
            return '/'.join([n] + ns[:i] + ns[i + 1:])
    return None


def ranked(p):
    return [e for t in p['t'] if t for e in t.split('|')] + [p['l']]


def letters(n, op='='):
    return rf"^[^a-z]*(?:[a-z][^a-z]*){{{n}}}$" if op == '=' else rf"^[^a-z]*(?:[a-z][^a-z]*){{{n},}}$"


# (family, clause, regex)
STARTS = [('start', f'that starts with {L.upper()}', f'^{L}') for L in LET]
ENDS = [('end', f'that ends with {L.upper()}', f'{L}$') for L in LET]
DBL = ('special', 'with a double letter in its name (like “ss” or “oo”)', r'([a-z])\1')
SAME = ('special', 'that starts and ends with the same letter', r'^([a-z]).*\1$')
VOW5 = ('special', 'whose name contains all five vowels', '^(?=.*a)(?=.*e)(?=.*i)(?=.*o)(?=.*u)')
RARE = lambda ls: [('rare', f'with a{"n" if L == "x" else ""} {L.upper()} in its name', L) for L in ls]
GEN_CLOSED = (STARTS + ENDS + [('special', 'that starts with a vowel', '^[aeiou]'), DBL, SAME, VOW5] + RARE('zxqjkvw') +
              [('len', f'whose name is exactly {n} letters long', letters(n)) for n in (4, 5, 6)] +
              [('len', 'whose name is at least 12 letters long', letters(12, '+'))])
GEN_CITY = STARTS + [SAME, VOW5] + RARE('zxqj')
GEN_BIG = STARTS + [SAME, VOW5] + RARE('zxqj')
DBL_BIG = {'Name an animal', 'Name a food', 'Name a Hollywood actor or actress', 'Name a disease or medical condition'}
ALLIT = ('allit', 'whose first and last names start with the same letter', r'^([a-z])\S* (?:\S+ )*\1\S*$')


def suffix(*ss):
    return [('suffix', f'ending in “-{s}”', f'{s}$') for s in ss]


def prefix(label, rx):
    return [('suffix', label, rx)]


EXTRA = {
    'Name a country': suffix('stan', 'ia', 'land'),
    'Name a city in Europe': suffix('burg', 'berg', 'grad', 'ice', 'ow', 'dorf', 'heim', 'sk', 'ville', 'stadt'),
    'Name a city in the United States': suffix('ville', 'ton', 'burg', 'field', 'port', 'wood', 'polis', 'dale', 'ford') +
        prefix('whose name starts with “New”', '^new ') + prefix('whose name starts with “Saint” or “St.”', r'^(saint|st\.?) ') +
        prefix('with a Spanish name starting “San”, “Santa” or “Los”', '^(san|santa|los|las|el) '),
    'Name a city or town anywhere in the world': suffix('burg', 'polis', 'ville', 'abad', 'pur', 'grad', 'chester', 'mouth') +
        prefix('whose name starts with “New”', '^new ') + prefix('whose name starts with “San”, “Santa” or “São”', '^(san|santa|santo|sao) '),
    'Name a city in Germany': suffix('burg', 'dorf', 'heim', 'hausen', 'stadt', 'berg', 'feld'),
    'Name a city in France': prefix('whose name starts with “Saint”', '^saint') + suffix('ville', 'court', 'ac'),
    'Name a city in the United Kingdom': suffix('chester', 'ford', 'ham', 'by', 'mouth', 'ton', 'bury', 'wick', 'pool'),
    'Name a city in India': suffix('pur', 'abad', 'garh', 'nagar'),
    'Name a city in Japan': suffix('shima', 'yama', 'saki', 'kawa', 'moto'),
    'Name a city in China': [('suffix', 'that starts with X', '^x'), ('suffix', 'that starts with Q', '^q'), ('suffix', 'that starts with Zh', '^zh')],
    'Name a city in Russia': suffix('sk', 'grad', 'ovo'),
    'Name a city in Asia': suffix('abad', 'pur', 'stan', 'shima'),
    'Name a city in Mexico': prefix('whose name starts with “San” or “Santa”', '^(san|santa|santo) '),
    'Name a city in Brazil': prefix('whose name starts with “São” or “Santa”', '^(sao|santa|santo) '),
    'Name a city or town in California': prefix('with a Spanish name starting “San”, “Santa”, “Los” or “El”', '^(san|santa|los|las|el) '),
    'Name a city or town in Texas': suffix('ville', 'ton'),
    'Name a city in the Netherlands': suffix('dam', 'en', 'hoven'),
    'Name a city in Scandinavia or Finland': suffix('by', 'holm', 'borg', 'stad'),
    'Name a city in Eastern Europe': suffix('ice', 'ov', 'grad', 'sk'),
    'Name a disease or medical condition': suffix('itis', 'osis', 'oma', 'phobia', 'pathy'),
    'Name a rock, mineral or gemstone': suffix('ite', 'ine'),
    'Name a language': suffix('ish', 'ese', 'ian', 'ic'),
    'Name a job or profession': suffix('er', 'ist', 'ian', 'or', 'man'),
    'Name a bird': suffix('er', 'bird', 'hawk', 'finch'),
    'Name a fish': suffix('fish', 'shark'),
    'Name an insect': suffix('fly', 'bug', 'beetle', 'moth', 'ant'),
    'Name a part of the human body': suffix('bone', 'us') + prefix('with “bone” anywhere in its name', 'bone'),
    'Name a dog breed': suffix('terrier', 'hound', 'spaniel', 'shepherd') + prefix('named after a place (like “German Shepherd”)', '^(german|english|french|irish|scottish|welsh|american|australian|japanese|chinese|russian|swiss|belgian|dutch|portuguese|spanish|italian|siberian|alaskan|tibetan|afghan|norwegian|swedish|finnish|hungarian|czech|polish|great dane|dalmatian|maltese|pomeranian|chihuahua|labrador|newfoundland|rottweiler|yorkshire|boston|bernese|weimaraner|shih)'),
    'Name a mammal': suffix('rat', 'bat', 'deer', 'ape') + prefix('with “mouse” or “rat” in its name', '(mouse|rat)'),
    'Name a reptile or amphibian': suffix('frog', 'snake', 'toad', 'lizard', 'turtle', 'gecko', 'salamander'),
    'Name an animal': suffix('fish', 'bird', 'fly', 'cat', 'dog') + prefix('with a color in its name', r'\b(red|blue|green|yellow|black|white|brown|grey|gray|golden|orange|pink|purple|silver)\b'),
    'Name a food': suffix('cake', 'bread', 'pie', 'sauce', 'soup', 'cheese'),
    'Name a dessert or sweet treat': suffix('cake', 'pie', 'cookie', 'pudding', 'tart', 'bar'),
    'Name a weapon': suffix('gun', 'sword', 'knife', 'bomb', 'axe'),
    'Name an item of clothing': suffix('coat', 'shirt', 'hat', 'shoe', 'dress', 'pants'),
    'Name a vehicle': suffix('car', 'truck', 'boat', 'plane', 'bike', 'craft'),
    'Name a tool': suffix('saw', 'wrench', 'hammer', 'drill', 'knife'),
    'Name a plant': suffix('weed', 'wort', 'grass', 'berry', 'lily', 'fern'),
    'Name a mythical creature': prefix('with “dragon”, “serpent” or “wolf” in its name', '(dragon|serpent|wolf)'),
    'Name a tree': suffix('wood', 'pine', 'oak'),
    'Name a flower': suffix('ia', 'flower', 'lily', 'wort'),
    'Name a Hollywood actor or actress': [ALLIT],
    'Name a chemical element': suffix('ine'),
    'Name a constellation': suffix('us', 'a'),
}

ELEMENTS = [  # extra science twists on "Name a chemical element"
    ("Name a chemical element whose symbol doesn't start with the same letter as its name (like Fe)",
     '^(iron|gold|silver|sodium|potassium|lead|tin|mercury|tungsten|antimony|copper)$'),
    ('Name a chemical element whose symbol is a single letter',
     '^(hydrogen|boron|carbon|nitrogen|oxygen|fluorine|phosphorus|sulfur|sulphur|potassium|vanadium|yttrium|iodine|tungsten|uranium)$'),
    ('Name a chemical element named after a place',
     '^(americium|berkelium|californium|europium|francium|germanium|polonium|scandium|ytterbium|yttrium|terbium|erbium|holmium|lutetium|hafnium|rhenium|ruthenium|gallium|strontium|magnesium|copper|darmstadtium|hassium|dubnium|moscovium|nihonium|tennessine|livermorium|thulium)$'),
    ('Name a chemical element named after a person',
     '^(einsteinium|fermium|curium|nobelium|lawrencium|rutherfordium|seaborgium|bohrium|meitnerium|roentgenium|copernicium|flerovium|oganesson|mendelevium|gadolinium|samarium)$'),
    ('Name a chemical element named after a planet, moon, asteroid or the Sun',
     '^(mercury|uranium|neptunium|plutonium|cerium|palladium|selenium|tellurium|helium)$'),
    ('Name a chemical element that is a gas at room temperature',
     '^(hydrogen|helium|nitrogen|oxygen|fluorine|neon|chlorine|argon|krypton|xenon|radon)$'),
    ('Name a chemical element ending in “-ium”', 'ium$'),
    ('Name a chemical element that does NOT end in “-ium”', '^(?!.*ium$)'),
]
SYM = ('H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru '
       'Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn '
       'Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og').split()
ENAMES = ('hydrogen helium lithium beryllium boron carbon nitrogen oxygen fluorine neon sodium magnesium aluminium silicon phosphorus '
          'sulfur chlorine argon potassium calcium scandium titanium vanadium chromium manganese iron cobalt nickel copper zinc gallium '
          'germanium arsenic selenium bromine krypton rubidium strontium yttrium zirconium niobium molybdenum technetium ruthenium rhodium '
          'palladium silver cadmium indium tin antimony tellurium iodine xenon caesium barium lanthanum cerium praseodymium neodymium '
          'promethium samarium europium gadolinium terbium dysprosium holmium erbium thulium ytterbium lutetium hafnium tantalum tungsten '
          'rhenium osmium iridium platinum gold mercury thallium lead bismuth polonium astatine radon francium radium actinium thorium '
          'protactinium uranium neptunium plutonium americium curium berkelium californium einsteinium fermium mendelevium nobelium '
          'lawrencium rutherfordium dubnium seaborgium bohrium hassium meitnerium darmstadtium roentgenium copernicium nihonium flerovium '
          'moscovium livermorium tennessine oganesson').split()
ELEM = {n: (i + 1, s) for i, (n, s) in enumerate(zip(ENAMES, SYM))}
ELEM.update({'aluminum': ELEM['aluminium'], 'cesium': ELEM['caesium'], 'sulphur': ELEM['sulfur']})

FACTS = {
    'South Ossetia': 'A breakaway region of Georgia with about 50,000 people. Only a handful of countries, led by Russia, recognize it.',
    'Abkhazia': 'A breakaway region of Georgia on the Black Sea. Russia and a few other countries recognize it; most of the world does not.',
    'Transnistria': 'A sliver of land between Moldova and Ukraine that runs itself, prints its own money and still flies a hammer-and-sickle flag. No UN member recognizes it.',
    'Somaliland': 'A self-governing state in the north of Somalia since 1991, with its own currency, passports and elections, but almost no formal recognition.',
    'Northern Cyprus': 'The northern third of Cyprus, recognized only by Turkey since it declared independence in 1983.',
    'Sahrawi Republic': 'A state proclaimed in 1976 for Western Sahara. Dozens of countries recognize it, but Morocco controls most of the land it claims.',
    'Scotland': 'One of the four countries of the United Kingdom, with its own parliament, legal system and football team.',
    'Wales': 'One of the four countries of the United Kingdom. Its flag is the only one in the UK not shown on the Union Jack.',
    'Maryland': 'Named for Queen Henrietta Maria, wife of England’s Charles I. It gave up the land that became Washington, D.C.',
    'Connecticut': 'Its name comes from an Algonquian word meaning “long tidal river”.',
    'Idaho': 'Its name was sold to Congress as meaning “gem of the mountains”, but that turned out to be made up. Nobody knows where it really comes from.',
    'Delaware': 'The first state: it ratified the U.S. Constitution on December 7, 1787, before any other.',
    'West Virginia': 'It split from Virginia in 1863, in the middle of the Civil War.',
    'Salem': 'Oregon’s capital, not the Massachusetts town of witch-trial fame.',
    'Concord': 'New Hampshire’s capital. It shares its name with the Massachusetts town where the Revolutionary War began.',
    'Augusta': 'Maine’s capital, one of the smallest in the country, with about 19,000 people.',
    'Jackson': 'Mississippi’s capital, named after Andrew Jackson.',
    'Adelie Land': 'France’s slice of Antarctica, named by the explorer Dumont d’Urville after his wife Adèle. The Adélie penguin is named for it.',
    'Saba': 'A Dutch Caribbean island that is basically one dormant volcano. Its airport has one of the shortest commercial runways in the world.',
    'Akrotiri and Dhekelia': 'Two British military bases on Cyprus that count as British territory, and they use the euro.',
    'Jarvis Island': 'An uninhabited U.S. coral island almost on the equator in the middle of the Pacific. Its only residents are seabirds.',
    'Ayutthaya Kingdom': 'A Siamese kingdom that lasted from 1351 to 1767, when Burmese armies burned its capital. The ruins sit north of Bangkok.',
    'Majapahit': 'A Javanese empire of the 1300s to 1500s that ruled much of what is now Indonesia.',
    'Free State of Fiume': 'A tiny state around the port of Rijeka, now in Croatia, from 1920 to 1924. It was born after the poet Gabriele D’Annunzio seized the city.',
    'Peru-Bolivian Confederation': 'A union of Peru and Bolivia that lasted from 1836 to 1839, until a war with Chile broke it up.',
    'Champa': 'A string of kingdoms on the coast of what is now central and southern Vietnam, from the 2nd century until the 1800s.',
    'Fennel pollen': 'Dried pollen from wild fennel flowers, a pricey Italian seasoning sometimes called “the spice of angels”.',
    'Scotch pie': 'A small, hand-held mutton pie from Scotland, traditionally eaten at football matches.',
    'Mexican mole lizard': 'A pink, worm-like reptile from Baja California with just two tiny front legs.',
    'Flatback turtle': 'A sea turtle that nests only in Australia.',
    'Medical illustrator': 'An artist who draws anatomy and surgery for textbooks and journals.',
    'Pedal wrench': 'A long, thin wrench made just for taking pedals off bicycles.',
    'Leo Perutz': 'An Austrian novelist of the early 1900s whose historical thrillers Jorge Luis Borges admired.',
    'John Cassavetes': 'An actor and director who pioneered American independent film, partly paying for his own movies with his acting fees.',
    'Debra Messing': 'Best known as Grace in “Will & Grace”.',
    'Bruce Bennett': 'He won Olympic silver in the shot put in 1928 under his real name, Herman Brix, then played Tarzan and starred in westerns.',
    'Hargeisa': 'Capital of Somaliland, the self-declared state in northern Somalia. It was flattened in a 1988 bombing campaign and rebuilt.',
    'Laayoune': 'The largest city of Western Sahara, a disputed territory mostly run by Morocco.',
    'Kralendijk': 'Capital of Bonaire, a Dutch Caribbean island known for its reefs and its pink flamingos.',
    'Atafu': 'One of the three atolls of Tokelau. The territory has no fixed capital: the job rotates between the atolls every year.',
    'Nukunonu': 'One of the three atolls of Tokelau, which rotates its capital among them every year.',
    'Fakaofo': 'One of the three atolls of Tokelau, which rotates its capital among them every year.',
    'Tskhinvali': 'Capital of South Ossetia, a breakaway region of Georgia.',
    'Sukhumi': 'Capital of Abkhazia, a breakaway region of Georgia on the Black Sea.',
    'Tiraspol': 'Capital of Transnistria, the unrecognized sliver of land between Moldova and Ukraine.',
    'Melekeok': 'Palau’s capital until 2006, when the government moved to Ngerulmud next door.',
    'Ciudad de la Paz': 'A capital city being built from scratch in the jungle of Equatorial Guinea to replace Malabo.',
    'Putrajaya': 'Malaysia’s planned administrative capital, built in the 1990s on former palm-oil land.',
    'Edinburgh of the Seven Seas': 'The only settlement on Tristan da Cunha, the most remote inhabited island in the world: about 250 people, no airport.',
    'Grytviken': 'A former whaling station on South Georgia where the explorer Ernest Shackleton is buried.',
    'Blue cod': 'Not a true cod at all: a sandperch found only around New Zealand, where it is one of the most popular fish to catch.',
    'Rocky Mountain locust': 'Its swarms once darkened the American West. One in 1875 was guessed at 12 trillion insects, yet the species was extinct by 1902.',
    'Dwarf boa': 'A family of small, shy boas from the Caribbean and Latin America. Some change color from day to night.',
    'Star tortoise': 'Named for the yellow star patterns on its shell. It is heavily smuggled for the pet trade.',
    'Grotto salamander': 'A blind, pale salamander that lives in caves in the Ozarks. Its larvae can see; the adults’ eyelids fuse shut.',
    'Spanish fir': 'A rare fir that grows wild only on a few mountains in southern Spain, mostly around Grazalema.',
    'Paper daisy': 'An Australian wildflower whose petals feel like paper and stay crisp for years after it is dried.',
    'Dracula orchid': 'A cloud-forest orchid whose flowers look like a small monkey’s face. The name means “little dragon”.',
    'Tumbling puffball': 'A puffball that breaks loose when it is ripe and rolls across fields in the wind, scattering spores as it goes.',
    'Buffaloberry': 'A thorny North American shrub with sour red berries. Plains peoples whipped them into a foam called “Indian ice cream”.',
    'Lake Superior agate': 'Minnesota’s state gemstone, banded red by iron and washed up along the shores of Lake Superior.',
    'Sextans': 'The Sextant, added in 1687 by Johannes Hevelius after he lost his own sextant in a fire. It has no star brighter than fifth magnitude.',
    'Circinus': 'The Drafting Compass: a small southern constellation added in the 1750s, when astronomers named new star groups after tools.',
    'Pyxis': 'The Mariner’s Compass, a small southern constellation that was once part of the giant ship Argo Navis.',
    'Volans': 'The Flying Fish, a small constellation near the south celestial pole, invisible from most of the northern hemisphere.',
    'Hydrus': 'The Water Snake, a southern constellation not to be confused with Hydra, the biggest constellation in the sky.',
    'Ophiuchus': 'The Serpent Bearer. The Sun passes through it every year from about Nov 29 to Dec 18, which makes it the “13th zodiac sign”.',
    'slug': 'The imperial unit of mass: the mass that accelerates at one foot per second squared under a force of one pound. About 14.6 kg.',
    'peri': 'A winged spirit from Persian myth, beautiful but shut out of paradise until it has done penance.',
    'Praseodymium': 'Element 59, symbol Pr. Its name means “green twin” in Greek, for its green salts and the twin it was split from (neodymium).',
    'Promethium': 'Element 61, symbol Pm, named after Prometheus, who stole fire from the gods. It is radioactive and almost absent from the Earth’s crust.',
    'Rubidium': 'Element 37, symbol Rb. Named for the deep red lines in its spectrum; it bursts into flame on contact with air.',
    'Oganesson': 'Element 118, symbol Og, the heaviest element ever made. Only about five atoms have ever been detected.',
    'Tin': 'Element 50, symbol Sn, from the Latin stannum. Mixed with copper it makes bronze, the metal that gave the Bronze Age its name.',
    'Tennessine': 'Element 117, symbol Ts, named after Tennessee, home of Oak Ridge lab. It is a halogen in theory, but only a few atoms have ever existed.',
    'Typhoeus': 'A storm giant with a hundred dragon heads, the last monster to challenge Zeus. He was buried under Mount Etna, whose eruptions are his rage.',
    'Northern Ireland': 'One of the four countries of the United Kingdom, and the only one that shares a land border with another country.',
}

COLOR = r'\b(red|blue|green|yellow|black|white|brown|grey|gray|golden|orange|pink|purple|violet|scarlet|crimson|silver)\b'
HAND = {  # more nature and science twists: (clause, regex), checked against the parent's own list
    'Name a mammal': [('that’s a kind of whale', r'\bwhale$'), ('that’s a kind of monkey', r'\bmonkey$'),
                      ('that’s a kind of mouse, rat or shrew', r'\b(mouse|mice|rat|shrew)$'),
                      ('with “cat”, “dog”, “fox”, “bear” or “wolf” at the end of its name', r'(cat|dog|fox|bear|wolf)$')],
    'Name a bird': [('that’s a kind of owl', r'\bowl$'),
                    ('with “eagle”, “hawk”, “falcon”, “kite” or “vulture” in its name', r'\b(eagle|hawk|falcon|kite|vulture|buzzard|kestrel|harrier)$'),
                    ('that’s a kind of duck, goose or swan', r'\b(duck|goose|swan|teal|wigeon|merganser)$'),
                    ('with “sparrow”, “wren” or “warbler” in its name', r'\b(sparrow|wren|warbler)$'),
                    ('with a color in its name', COLOR)],
    'Name a fish': [('named after another animal (like catfish or lionfish)', r'(cat|dog|lion|tiger|zebra|parrot|rabbit|monk|frog|wolf|goat|horse|cow|toad|squirrel|bat|lizard|crow|hawk|elephant|unicorn|butterfly|angel|cardinal|trigger|scorpion|porcupine|puffer|box|hog|pig|rat|mouse)[ -]?fish$'),
                    ('with a color in its name', COLOR), ('that’s a kind of eel or ray', r'\b(eel|ray|stingray)$'),
                    ('that’s a kind of trout, bass, salmon, cod, tuna or carp', r'\b(trout|bass|salmon|cod|tuna|carp)$')],
    'Name an insect': [('that’s a kind of bee or wasp', r'(bee|wasp|hornet)$'), ('that’s a kind of cricket or grasshopper', r'\b(cricket|grasshopper|katydid|locust)$'),
                       ('that’s a kind of butterfly', r'butterfly$'), ('with a color in its name', COLOR)],
    'Name a reptile or amphibian': [('with “viper”, “cobra”, “mamba” or “adder” in its name', r'\b(viper|cobra|mamba|adder|rattlesnake|krait|taipan)$'),
                                    ('that’s a kind of python, boa or anaconda', r'\b(python|boa|anaconda)$'),
                                    ('that’s a kind of tortoise', r'\btortoise$'), ('that’s a kind of newt or salamander', r'\b(newt|salamander)$'),
                                    ('with a color in its name', COLOR)],
    'Name a dog breed': [('that’s a retriever, setter or pointer', r'(retriever|setter|pointer)$'),
                         ('with “dog” or “hund” at the end of its name', r'(dog|hund)$')],
    'Name a tree': [('that’s a kind of palm', r'\bpalm$'), ('that’s a kind of maple', r'\bmaple$'), ('that’s a kind of willow or birch', r'\b(willow|birch)$'),
                    ('that’s a kind of fir, spruce, cedar or cypress', r'\b(fir|spruce|cedar|cypress)$'),
                    ('named after a fruit or nut it grows', r'(cherry|apple|plum|pear|nut|lemon|orange|olive|fig|peach|apricot|almond|mango|avocado)$')],
    'Name a flower': [('that’s a kind of daisy', r'\bdaisy$'), ('that’s a kind of orchid', r'\borchid$'), ('with “rose” at the end of its name', r'rose$'),
                      ('with a color in its name', COLOR)],
    'Name a mushroom or fungus': [('with “cap” at the end of its name', r'cap$'), ('with “mushroom” at the end of its name', r'\bmushroom$'),
                                  ('with “fungus” at the end of its name', r'\bfungus$'), ('with an apostrophe in its name (like Lion’s mane)', "['’]s\\b"),
                                  ('that’s a mold, mildew, rust or smut', r'\b(mold|mould|mildew|rust|smut)$'), ('with a color in its name', COLOR),
                                  ('that’s a truffle, morel, chanterelle, bolete or puffball', r'\b(truffle|morel|chanterelle|bolete|puffball)s?$')],
    'Name a fruit': [('ending in “-berry”', r'berry$'), ('ending in “-apple”', r'apple$'), ('ending in “-fruit”', r'fruit$'),
                     ('that’s a kind of orange, lemon, lime or cherry', r'\b(orange|lime|lemon|cherry)$')],
    'Name a vegetable': [('that’s a kind of squash', r'\bsquash$'), ('that’s a kind of pea or bean', r'(pea|peas|bean|beans)$'),
                         ('that’s a cabbage, kale, chard or other “greens”', r'\b(cabbage|kale|greens|chard)$'),
                         ('that’s a root, shoot or sprout', r'(root|shoot|shoots|sprouts?)$')],
    'Name a disease or medical condition': [('ending in “-emia”', r'emia$'), ('ending in “syndrome”', r'\bsyndrome$'),
                                            ('named after a person (like Alzheimer’s)', "['’]s\\b"),
                                            ('that’s a kind of cancer', r'\b(cancer|carcinoma|lymphoma|leukemia|leukaemia|sarcoma|melanoma|myeloma)$'),
                                            ('ending in “fever” or “pox”', r'(fever|pox)$')],
    'Name a part of the human body': [('whose name is just three letters', r'^[a-z]{3}$'), ('ending in “-oid” or “-form”', r'(oid|form)$'),
                                      ('that’s a gland, muscle, nerve, artery, vein, tendon or ligament', r'\b(gland|muscle|nerve|artery|vein|ligament|tendon)s?$')],
    'Name a rock, mineral or gemstone': [('ending in “stone”', r'stone$'), ('that’s a kind of quartz, jade, opal, garnet or agate', r'\b(quartz|jade|opal|garnet|agate)$')],
    'Name a unit of measurement': [('named after a person (like the Watt)', r'^(celsius|fahrenheit|kelvin|rankine|reaumur|volt|watt|ampere|amp|ohm|joule|newton|pascal|hertz|coulomb|farad|henry|tesla|gauss|weber|siemens|becquerel|curie|gray|sievert|roentgen|rontgen|angstrom|fermi|maxwell|oersted|gilbert|debye|dalton|poise|stokes|torr|bel|decibel|neper|rutherford|darcy|mho|einstein|galileo|gal|jansky|sabin|rayleigh|langley|eotvos|planck)s?$'),
                                   ('starting with a metric prefix (kilo-, milli-, mega-...)', r'^(kilo|mega|giga|tera|peta|milli|micro|nano|pico|femto|centi|deci|hecto|deca|exa|zetta|yotta)'),
                                   ('that measures weight or mass', r'(\bton|tonne|pound|ounce|gram|grain|\bstone|carat|\bslug|dalton)s?$')],
    'Name a mythical creature': [('whose name is three or four letters long', r'^[a-z]{3,4}$'), ('ending in “-us” or “-os” (like Pegasus)', r'(us|os)$')],
}

VENKI = {  # hand-picked Venki where the last match is a poor one
    'Name a part of the human body whose name is just three letters': 'ala',
    'Name a rock, mineral or gemstone ending in “stone”': 'holystone',
}

SCIENCE = [  # (parent, prompt, regex) for small closed science sets
    ('Name a chemical element', 'Name a noble gas', '^(helium|neon|argon|krypton|xenon|radon|oganesson)$'),
    ('Name a chemical element', 'Name an alkali metal', '^(lithium|sodium|potassium|rubidium|cesium|caesium|francium)$'),
    ('Name a chemical element', 'Name a chemical element people have known since ancient times',
     '^(gold|silver|copper|iron|lead|tin|mercury|sulfur|sulphur|carbon)$'),
    ('Name a chemical element', 'Name a chemical element named after a color',
     '^(chlorine|iodine|rhodium|iridium|cesium|caesium|rubidium|indium|chromium|thallium|praseodymium)$'),
    ('Name a chemical element', 'Name a chemical element named after a god or mythological figure',
     '^(titanium|promethium|vanadium|thorium|niobium|tantalum|cobalt|nickel|mercury)$'),
    ('Name a constellation', 'Name a constellation of the zodiac',
     '^(aries|taurus|gemini|cancer|leo|virgo|libra|scorpius|scorpio|sagittarius|capricornus|capricorn|aquarius|pisces|ophiuchus)$'),
    ('Name a constellation', 'Name a constellation named after an animal',
     '^(leo|taurus|aries|cancer|scorpius|scorpio|pisces|capricornus|capricorn|cygnus|aquila|lupus|corvus|lepus|monoceros|columba|cetus|vulpecula|lacerta|camelopardalis|lynx|grus|pavo|tucana|apus|chamaeleon|dorado|musca|volans|hydrus|delphinus|draco|phoenix|hydra|ursa major|ursa minor|big dipper|little dipper|canis major|canis minor|leo minor|piscis austrinus|pegasus|equuleus|serpens)$'),
    ('Name a constellation', 'Name a constellation named after a hero, king or queen from Greek myth',
     '^(orion|cassiopeia|andromeda|perseus|hercules|cepheus|gemini|bootes|auriga|centaurus|ophiuchus)$'),
]

BASE = {  # how a parent reads in front of a rule
    "Name a territory that isn't an independent country (like Guam)": 'Name a territory (not an independent country)',
    'Name a country or empire that no longer exists': 'Name a former country or empire',
    'Name a state, province or regional capital anywhere in the world': 'Name a state or provincial capital anywhere in the world',
    'Name a city with more than a million people': 'Name a city of over a million people',
}

CLOSED = ['Name a country', 'Name a capital city', 'Name a U.S. state', 'Name a U.S. state capital',
          "Name a territory that isn't an independent country (like Guam)", 'Name a country or empire that no longer exists']
CITIES = ['Name a city in Europe', 'Name a city in the United States', 'Name a city or town anywhere in the world', 'Name a city in Asia',
          'Name a city with more than a million people', 'Name a city in Germany', 'Name a city in France', 'Name a city in the United Kingdom',
          'Name a city in Italy', 'Name a city in Spain', 'Name a city in Japan', 'Name a city in China', 'Name a city in India',
          'Name a city in Mexico', 'Name a city in Brazil', 'Name a city in Russia', 'Name a city in Canada', 'Name a city in Australia',
          'Name a city or town in Texas', 'Name a city or town in California', 'Name a city in Scandinavia or Finland',
          'Name a city in the Netherlands', 'Name a city in Eastern Europe']
BIG = ['Name an animal', 'Name a plant', 'Name a food', 'Name a mammal', 'Name a bird', 'Name a fish', 'Name an insect', 'Name a tree',
       'Name a flower', 'Name a disease or medical condition', 'Name a part of the human body', 'Name a rock, mineral or gemstone',
       'Name a reptile or amphibian', 'Name a dog breed', 'Name a mythical creature', 'Name a god or goddess from any mythology',
       'Name a dessert or sweet treat', 'Name a language', 'Name a job or profession', 'Name an item of clothing', 'Name a vehicle',
       'Name a tool', 'Name a weapon', 'Name a famous person from history', 'Name a Hollywood actor or actress']
HAS_LETTER_PROMPTS = {'Name an animal', 'Name a plant', 'Name a food'}  # already have "starts with" prompts


def main(src, path):
    D = json.load(open(path))
    D[1:] = [p for p in D[1:] if 'd' not in p]  # rebuild twists from scratch
    P = {p['q']: p for p in D[1:]}
    have = set(P); ids = {js_hash(q) for q in P}

    # facts for a twist's Venki
    C = cities500.load(src)
    places = {}  # city prompt -> {name key: biggest place of that name in that prompt}

    def pops_for(q):
        if q not in places:
            lst, w = cities500.lists_for(C, [q]).get(q, ([], None)); m = {}
            for c in lst:
                for nm in [c['name']] + c['alts']:
                    k = nkey(nm)
                    if k and (k not in m or m[k]['pop'] < c['pop']): m[k] = c
            places[q] = (m, w)
        return places[q][0]
    countries = {nkey(v['name']): v for v in geonamescache.GeonamesCache().get_countries().values()}
    capital_of = {nkey(v['capital']): v['name'] for v in geonamescache.GeonamesCache().get_countries().values() if v['capital']}

    def fact(par, l):
        if l == par['l']: return par['f']
        nm = l.split('/')[0]; k = nkey(nm)
        if nm in FACTS: return FACTS[nm]
        if par['q'] == 'Name a chemical element' and fold(nm) in ELEM:
            z, s = ELEM[fold(nm)]; return f'Element number {z}, symbol {s}.'
        if par['q'] == 'Name a country' and k in countries:
            v = countries[k]; return f"A country of about {v['population']:,} people. Its capital is {v['capital']}."
        if 'capital' in par['q'] and k in capital_of and 'regional' not in par['q']: return f'The capital of {capital_of[k]}.'
        if par['k'] == 'places' and par['q'] not in CLOSED and k in pops_for(par['q']):
            c = pops_for(par['q'])[k]
            return cities500.fact_for(c, places[par['q']][1])
        if par['k'] in ('nature', 'stuff'):
            ss = wn.synsets(nm.replace(' ', '_'), pos='n')
            if ss: return f"{nm}: {ss[0].definition()}."
        return 'The rarest answer that fits this rule. Almost nobody finds it.'

    out = []

    def make(par, clause, rx, *, q=None, min_n, known=4, k_top=150):
        R = ranked(par)
        m = [x for x in (matching(e, rx) for e in R) if x]
        if len(m) < min_n: return None
        top = R[:min(k_top, len(R) - 1)]
        if sum(1 for e in top if e in set(m)) < known: return None
        q = q or f"{BASE.get(par['q'], par['q'])} {clause}"
        if q in have or js_hash(q) in ids: return None
        l = m[-1]
        if par['k'] == 'places' and par['q'] not in CLOSED:  # smallest place with a believable population
            pm = pops_for(par['q'])
            ok = lambda nm: len(nm) <= 28 and ' - ' not in nm and pm.get(nkey(nm), {}).get('pop', 0) >= 100
            l = next((e for e in reversed(m) if ok(e.split('/')[0])), l)
        if q in VENKI: l = next(e for e in m if fold(e.split('/')[0]) == VENKI[q])
        return dict(q=q, k=par['k'], d=par['q'], r=rx, l=l, f=fact(par, l), n=len(m), e=1 if par.get('e') else 0)

    def take(par, cands, quota):
        """cands grouped by family; keep up to quota[family] per parent, chosen at random"""
        by = {}
        for c in cands:
            if c: by.setdefault(c['_fam'], []).append(c)
        for fam, lst in by.items():
            random.shuffle(lst)
            for c in lst[:quota.get(fam, 99)]:
                c.pop('_fam'); out.append(c); have.add(c['q']); ids.add(js_hash(c['q']))

    def run(qs, gen, *, min_n, quota, k_top, known=4):
        for pq in qs:
            par = P.get(pq)
            if not par or 'x' in par: continue
            cands = []
            for fam, clause, rx in gen + ([DBL] if pq in DBL_BIG else []) + EXTRA.get(pq, []):
                if fam == 'start' and (pq in HAS_LETTER_PROMPTS or par['k'] == 'people'): continue
                if pq == 'Name a city or town anywhere in the world' and fam != 'suffix': continue
                if par['k'] == 'people': clause = clause.replace('its name', 'their name')
                c = make(par, clause, rx, min_n=25 if (fam == 'suffix' and gen is GEN_BIG) else min_n, k_top=k_top, known=known)
                if c: c['_fam'] = fam; cands.append(c)
            take(par, cands, quota)

    # closed geography sets: small lists, so any rule with 6+ answers and 3 familiar ones
    run(CLOSED, GEN_CLOSED, min_n=6, known=3, k_top=60, quota=dict(start=3, end=1, special=2, rare=1, len=1, suffix=3))
    # cities: big lists, so only the punchy rules
    run(CITIES, GEN_CITY, min_n=40, k_top=150, quota=dict(start=1, special=1, rare=1, suffix=3))
    # nature, stuff, people: 100+ answers
    run(BIG, GEN_BIG, min_n=100, k_top=150, quota=dict(start=1, special=1, rare=1, suffix=4, allit=1))
    # science
    # more nature twists, hand-written rules
    for pq, rules in HAND.items():
        par = P[pq]
        for clause, rx in rules:
            c = make(par, clause, rx, min_n=6, known=3, k_top=300)
            if c: out.append(c); have.add(c['q']); ids.add(js_hash(c['q']))
            else: print('skipped', pq, clause)
    # letter rules on the small science sets
    run(['Name a chemical element', 'Name a constellation'], GEN_CLOSED, min_n=5, known=3, k_top=60,
        quota=dict(start=3, end=1, special=1, rare=1, len=1, suffix=2))
    for pq, q, rx in SCIENCE:
        c = make(P[pq], '', rx, q=q, min_n=5, known=0, k_top=60)
        if c: out.append(c); have.add(c['q']); ids.add(js_hash(c['q']))
        else: print('skipped', q)
    el = P['Name a chemical element']
    for q, rx in ELEMENTS:
        c = make(el, '', rx, q=q, min_n=5, known=0, k_top=60)
        if c: out.append(c); ids.add(js_hash(c['q']))
        else: print('skipped', q)

    D.extend(out)
    import collections
    print(len(out), 'twists', collections.Counter(p['k'] for p in out))
    for p in out: print(f"  {p['n']:>6}  {p['q']}  ->  {p['l'].split('/')[0]}")
    with open(path, 'w') as f:
        f.write('[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in D) + '\n]')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
