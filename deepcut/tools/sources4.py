import re, json, csv, collections, warnings
warnings.filterwarnings('ignore')
from nltk.corpus import wordnet as wn
from build import ranked_prompt, clean, nkey, parse_curated, merge_curated, cap1
from sources import billboard, song_items, songfact
import sources2, sources3
DL = '../dl/'

def merged_movies():
    m = json.load(open(DL + 'movies.json'))
    fake = []
    # reuse sources2 scoring via a filtered call
    orig = sources2.wiki_movies
    src = open('sources2.py').read()
    return None

def movies():
    m = json.load(open(DL + 'movies.json'))
    vg = {}
    for x in json.load(open('movies.json')):
        if x.get('Title') and x.get('IMDB Votes'):
            ys = str(x.get('Release Date') or '')[-4:]
            if ys.isdigit(): vg[(nkey(str(x['Title'])), int(ys))] = x['IMDB Votes']
    sc = lambda x: len(x.get('extract') or '') / 40 + len(x.get('cast') or []) * 2 + (15 if x.get('thumbnail') else 0) + min(max(vg.get((nkey(x['title']), x['year'] + d), 0) for d in (-1, 0, 1)) / 2000, 300)
    def items(f):
        by = {}
        for x in m:
            if not f(x) or not x.get('title'): continue
            k = nkey(re.sub(r'\(.*?\)', '', x['title']))
            if k and (k not in by or sc(x) > by[k][0]): by[k] = (sc(x), clean(x['title']), x)
        return list(by.values())
    def fact(it):
        x = it[2]; mm = re.match(r'(.{40,}?[a-z\)]{2}\.)(\s|$)', x.get('extract') or '')
        return mm.group(1) if mm and len(mm.group(1)) < 330 else f"A {x['year']} American film."
    out = [ranked_prompt(f'Name an American movie from the {d}s', 'pop', items(lambda x: d <= x['year'] < d + 10), fact) for d in (1930, 1940, 1950)]
    out.append(ranked_prompt('Name a movie made before 1960', 'pop', items(lambda x: x['year'] < 1960), fact))
    years = collections.Counter(x['year'] for x in m)
    for y in range(1990, 2023):
        it = items(lambda x: x['year'] == y)
        if 200 <= len(it) and years[y] < 230:
            out.append(ranked_prompt(f'Name an American movie released in {y}', 'pop', it, fact))
    return out

def songs():
    S = billboard(); out = []
    for d in (1950, 1960, 1970, 1980):
        it = song_items([s for s in S if d <= s['y'] < d + 10])
        out.append(ranked_prompt(f'Name a song that charted in the {d}s', 'music', it, songfact))
    for w in ['for', 'with', 'is', 'this', 'when', 'so', 'how', 'there', 'now', 'here', 'way', 'can', 'will', 'if', 'are', 'from', 'have', 'last', 'little', 'big', 'hold', 'look', 'see', 'feel', 'world', 'night']:
        it = song_items([s for s in S if re.search(r"(?<![\w'])%s(?![\w'])" % re.escape(w), s['t'], re.I)])
        if len(it) >= 200: out.append(ranked_prompt(f'Name a Hot 100 hit with the word "{w}" in its title', 'music', it, songfact))
    return out

def mlb():
    ppl = {r['playerID']: r for r in csv.DictReader(open(DL + 'People.csv'))}
    g = collections.Counter()
    for r in csv.DictReader(open(DL + 'Appearances.csv')): g[r['playerID']] += int(r['G_all'] or 0)
    def mk(q, f):
        seen = {}; it = []
        for pid, p in ppl.items():
            if not p['nameLast'] or not g[pid] or not f(p): continue
            nm = clean(f"{p['nameFirst']} {p['nameLast']}".strip()); k = nkey(nm)
            if k in seen: continue
            seen[k] = 1; it.append((g[pid], nm, (nm, g[pid], (p['debut'] or '')[:4], p['birthCity'], p['birthCountry'])))
        return ranked_prompt(q, 'sports', it, lambda x: f"Played {x[2][1]} big-league game{'s' if x[2][1] != 1 else ''}" + (f", debuting in {x[2][2]}." if x[2][2] else '.'))
    return [mk('Name an MLB player', lambda p: True),
            mk('Name an MLB player born outside the United States', lambda p: p['birthCountry'] not in ('USA', '')),
            mk('Name an MLB player who debuted before 1960', lambda p: p['debut'][:4] < '1960'),
            mk('Name an MLB player who debuted in 2000 or later', lambda p: p['debut'][:4] >= '2000')]

def regions():
    import geonamescache
    g = geonamescache.GeonamesCache()
    cn = {k: v['name'] for k, v in g.get_countries().items()}
    C = list(g.get_cities().values()); out = []
    for q, ccs in [('Name a city in Scandinavia or Finland', 'SE NO DK FI IS'), ('Name a city in Eastern Europe', 'PL CZ SK HU RO BG UA BY MD RS HR BA SI LT LV EE'),
                   ('Name a city in Southeast Asia', 'TH VN PH ID MY SG KH LA MM BN'), ('Name a city in the Middle East', 'AE SA IL IQ IR JO LB SY TR QA KW OM BH YE EG'),
                   ('Name a city in Spain or Portugal', 'PT'), ('Name a city in Central or Eastern Asia outside China, Japan and India', 'KR KP MN TW KZ UZ PK BD NP LK AF')]:
        if q == 'Name a city in Spain or Portugal': continue
        ccs = ccs.split(); seen = {}; it = []
        for c in sorted([c for c in C if c['countrycode'] in ccs], key=lambda c: -c['population']):
            k = nkey(c['name'])
            if k and k not in seen: seen[k] = 1; it.append((c['population'], clean(c['name']), c))
        if len(it) >= 200: out.append(ranked_prompt(q, 'places', it, lambda x: f"A city of about {x[2]['population']:,} people in {cn[x[2]['countrycode']]}."))
    return out

def letter_pairs():
    groups = sources3.by_letter.__code__  # reuse group definitions below
    G = {'an animal': ['Name a bird', 'Name a fish', 'Name an insect', 'Name a mammal', 'Name a reptile or amphibian', 'Name a dog breed'],
         'a food or drink': ['Name a fruit', 'Name a vegetable', 'Name a dessert or sweet treat', 'Name a baked good', 'Name a type or cut of meat', 'Name a spice, herb or condiment', 'Name an alcoholic drink or cocktail'],
         'a plant': ['Name a flower', 'Name a tree', 'Name a mushroom or fungus', 'Name a vegetable', 'Name a fruit'],
         'an everyday object': ['Name a tool', "Name something you'd find in a kitchen", 'Name a weapon', 'Name a musical instrument', 'Name a piece of furniture', 'Name an item of clothing', 'Name a hat or headwear'],
         'a famous person': ['Name a famous author or writer', 'Name a famous scientist', 'Name a famous painter or sculptor', 'Name a famous king, queen or emperor', 'Name a classical composer']}
    import glob
    M = {}
    for f in sorted(glob.glob('cur*.txt')):
        for c in parse_curated(f): M[c['q']] = merge_curated(c)
    done = set(p['q'] for p in json.load(open('src3.json'))['by_letter'])
    out = []
    for g, qs in G.items():
        people = g == 'a famous person'
        key0 = lambda e: (e.split('/')[0].split()[-1] if people else e.split('/')[0])[:1].upper()
        pool = [(i, e) for q in qs for i, tl in enumerate(M[q]['t']) for e in tl]
        cnt = collections.Counter(key0(e) for _, e in pool)
        letters = [L for L in 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' if f'Name {g} whose {"surname" if people else "name"} starts with {L}' not in done]
        groups_ = []; cur = []
        for L in letters:
            cur.append(L)
            if sum(cnt[x] for x in cur) >= 230: groups_.append(cur); cur = []
        if cur and groups_: groups_[-1] += cur
        for grp in groups_:
            t = [[], [], [], [], []]; seen = set()
            for i, e in pool:
                if key0(e) in grp and nkey(e.split('/')[0]) not in seen: seen.add(nkey(e.split('/')[0])); t[i].append(e)
            l = f = None
            for q in qs:
                if key0(M[q]['l']) in grp: l, f = M[q]['l'], M[q]['f']; break
            if not l:
                for e in sorted(t[4], key=len):
                    ss = wn.synsets(e.split('/')[0].replace(' ', '_'), 'n')
                    if ss and not people: l, f = e, cap1(ss[0].definition()) + '.'; break
            if not l: continue
            for i in range(5): t[i] = [e for e in t[i] if e != l]
            lab = ', '.join(grp[:-1]) + ' or ' + grp[-1] if len(grp) > 1 else grp[0]
            out.append(dict(q=f'Name {g} whose {"surname" if people else "name"} starts with {lab}', k='thing', t=t, l=l, f=f, n=sum(map(len, t)) + 1))
    return out

if __name__ == '__main__':
    R = {}
    for f in (movies, songs, mlb, regions, letter_pairs):
        ps = f(); R[f.__name__] = ps
        print(f.__name__, len(ps), [(p['q'][5:60], p['n']) for p in ps])
    json.dump(R, open('src4.json', 'w'))
