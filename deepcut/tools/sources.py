import re, json, csv, collections
from build import *

def titlealias(t):
    t = clean(t)
    al = [t]
    b = re.sub(r'\s*\(.*?\)\s*', ' ', t).strip()
    if b and b != t: al.append(b)
    return '/'.join(al)

def billboard():
    songs = {}
    for r in csv.DictReader(open('hot-100-current.csv')):
        k = (r['title'].strip(), r['performer'].strip())
        s = songs.get(k)
        if not s:
            s = songs[k] = dict(t=k[0], p=k[1], y=int(r['chart_week'][:4]), w=0, pk=101)
        s['w'] += 1
        s['pk'] = min(s['pk'], int(r['current_week']))
    for s in songs.values():
        s['sc'] = s['w'] + (101 - s['pk']) * .6 + (40 if s['pk'] == 1 else 0)
    return list(songs.values())

def song_items(ss):
    by = {}
    for s in ss:
        if '*' in s['t']: continue
        k = nkey(re.sub(r'\(.*?\)', ' ', s['t'])) or nkey(s['t'])
        if not k: continue
        if k not in by or s['sc'] > by[k]['sc']: by[k] = s
    return [(s['sc'], titlealias(s['t']), s) for s in by.values()]

def songfact(it):
    s = it[2]
    return f"By {s['p']}. It peaked at #{s['pk']} and spent {s['w']} week{'s' if s['w'] != 1 else ''} on the Hot 100."

def split_artists(p):
    p = re.sub(r'\s+(Featuring|Feat\.?|Ft\.?|With|Duet With|x|X|Vs\.?|Presents)\s+', '|', p)
    return [a.strip() for a in p.split('|') if a.strip()]

def music_prompts():
    S = billboard()
    out = []
    years = collections.defaultdict(list)
    for s in S: years[s['y']].append(s)
    for y in range(1959, 2026):
        it = song_items(years[y])
        if len(it) >= 200:
            out.append(ranked_prompt(f'Name a song that first hit the Billboard Hot 100 in {y}', 'music', it, songfact))
    for d in range(1960, 2030, 10):
        sc = collections.Counter(); first = {}
        for s in S:
            if d <= s['y'] < d + 10:
                for a in split_artists(s['p']):
                    sc[a] += s['sc']
        it = [(v, clean(a), a) for a, v in sc.items() if nkey(a)]
        dedup = {}
        for v, e, a in it:
            k = nkey(a)
            if k not in dedup or v > dedup[k][0]: dedup[k] = (v, e, a)
        it = list(dedup.values())
        if len(it) >= 200:
            out.append(ranked_prompt(f'Name an artist who had a Hot 100 hit in the {d}s', 'music', it,
                                     lambda x: f"{x[2]} scraped onto the Hot 100 in the {d}s, but only just."))
    for y in range(1959, 2026):
        sc = collections.Counter(); best = {}
        for s in S:
            if s['y'] == y:
                for a in split_artists(s['p']):
                    sc[a] += s['sc']
                    if a not in best or s['sc'] > best[a]['sc']: best[a] = s
        dedup = {}
        for a, v in sc.items():
            k = nkey(a)
            if k and (k not in dedup or v > dedup[k][0]): dedup[k] = (v, clean(a), best[a])
        it = list(dedup.values())
        if len(it) >= 200:
            out.append(ranked_prompt(f'Name an artist who debuted a song on the Hot 100 in {y}', 'music', it,
                lambda x: f"Their {x[2]['y']} entry '{x[2]['t']}' peaked at #{x[2]['pk']} and lasted {x[2]['w']} week{'s' if x[2]['w'] != 1 else ''}."))
    for w in ['love', 'baby', 'girl', 'night', 'heart', 'time', 'dance', 'man', 'boy', 'world', 'dream', 'fire', 'rain', 'home', 'life', 'tonight', 'kiss', 'blue', 'rock', 'song', 'good', 'away', 'feel', 'way', 'day', 'christmas', 'money', 'sweet', 'little', 'come']:
        it = song_items([s for s in S if re.search(r'\b%s\b' % w, s['t'], re.I)])
        if len(it) >= 200:
            out.append(ranked_prompt(f'Name a Hot 100 hit with the word "{w}" in its title', 'music', it, songfact))
    return out

def names_prompts():
    n = collections.defaultdict(lambda: [0, 0, 0])
    for r in csv.DictReader(open('baby-names.csv')):
        k = (r['sex'], r['name']); p = float(r['percent'])
        n[k][0] += p
        if p > n[k][1]: n[k][1] = p; n[k][2] = int(r['year'])
    out = []
    for sex in ('girl', 'boy'):
        for L in 'ABCDEFGHIJKLMNOPQRSTUVWXYZ':
            it = [(v[0], k[1], (k[1], v)) for k, v in n.items() if k[0] == sex and k[1][0] == L]
            if len(it) >= 200:
                out.append(ranked_prompt(f"Name a {sex}'s name starting with {L}", 'name', it,
                    lambda x: f"Its best year in U.S. birth records was {x[2][1][2]}, when only about {max(1, round(x[2][1][1] * 1e6))} in a million babies got it."))
    return out

def movie_prompts():
    m = json.load(open('movies.json'))
    out = []
    def items(f):
        by = {}
        for x in m:
            if not x.get('Title') or not x.get('IMDB Votes') or not f(x) or re.search(r'[^\x00-\x7f]', str(x['Title'])): continue
            v = (x.get('IMDB Votes') or 0) + (x.get('US Gross') or 0) / 2e4
            k = nkey(str(x['Title']))
            if k not in by or v > by[k][0]: by[k] = (v, clean(str(x['Title'])), x)
        return list(by.values())
    yr = lambda x: int(str(x.get('Release Date') or '0')[-4:] or 0)
    fact = lambda it: f"Released {it[2].get('Release Date')}{', directed by ' + it[2]['Director'] if it[2].get('Director') else ''}. It has only around {it[2].get('IMDB Votes') or 'a handful of'} IMDb ratings."
    for d in (1980, 1990, 2000):
        it = items(lambda x: d <= yr(x) < d + 10)
        if len(it) >= 200: out.append(ranked_prompt(f'Name a movie released in the {d}s', 'thing', it, fact))
    for g, q in []:  # genre labels in the source data are unreliable
        pass
    for g, q in [] and [('Comedy', 'a comedy movie'), ('Drama', 'a drama movie'), ('Action', 'an action movie'), ('Adventure', 'an adventure movie'), ('Thriller/Suspense', 'a thriller movie'), ('Horror', 'a horror movie')]:
        it = items(lambda x: x.get('Major Genre') == g)
        if len(it) >= 200: out.append(ranked_prompt(f'Name {q}', 'thing', it, fact))
    return out

TOPMON = 'pikachu charizard bulbasaur squirtle charmander eevee mewtwo mew jigglypuff snorlax gengar psyduck meowth magikarp gyarados lucario greninja lugia rayquaza dragonite blastoise venusaur ditto togepi vulpix ninetales arcanine growlithe machamp onix geodude abra alakazam kadabra slowpoke slowbro lapras vaporeon jolteon flareon umbreon espeon sylveon leafeon glaceon cubone marowak haunter gastly zubat golbat oddish bellsprout butterfree caterpie metapod weedle kakuna beedrill pidgey pidgeotto pidgeot rattata raticate spearow ekans arbok sandshrew nidoking nidoqueen clefairy wigglytuff diglett dugtrio mankey primeape poliwag poliwhirl poliwrath tentacool magnemite magneton farfetchd doduo seel dewgong grimer muk shellder cloyster drowzee hypno krabby voltorb electrode exeggutor hitmonlee hitmonchan lickitung koffing weezing rhydon chansey tangela kangaskhan horsea goldeen staryu starmie scyther jynx electabuzz magmar pinsir tauros porygon omanyte kabuto aerodactyl articuno zapdos moltres dratini dragonair chikorita cyndaquil totodile typhlosion feraligatr meganium pichu togekiss ho-oh celebi suicune entei raikou tyranitar scizor treecko torchic mudkip blaziken sceptile swampert gardevoir kyogre groudon jirachi deoxys turtwig chimchar piplup infernape garchomp dialga palkia giratina darkrai arceus snivy tepig oshawott zekrom reshiram froakie fennekin chespin xerneas yveltal rowlet litten popplio incineroar decidueye mimikyu solgaleo lunala grookey scorbunny sobble zacian zamazenta sprigatito fuecoco quaxly koraidon miraidon wobbuffet marill azumarill bidoof shinx luxray pachirisu buneary lopunny riolu magikarp'.split()
def pokemon_prompt():
    rows = list(csv.DictReader(open('pokemon_species.csv')))
    it = []
    for r in rows:
        nm = r['identifier'].replace('-', ' ').title().replace(' ', '-') if '-' in r['identifier'] else r['identifier'].title()
        i = TOPMON.index(r['identifier']) if r['identifier'] in TOPMON else 999
        sc = (1000 - i) / 10 if i < 999 else 10 - int(r['generation_id']) - int(r['id']) / 2000
        it.append((sc, clean(nm) + ('/' + r['identifier'].replace('-', ' ') if '-' in r['identifier'] else ''), r))
    return [ranked_prompt('Name a Pokémon', 'thing', it, lambda x: f"Pokédex #{x[2]['id']}, from generation {x[2]['generation_id']}.")]
