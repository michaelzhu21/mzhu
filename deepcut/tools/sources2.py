import re, json, csv, collections
from build import ranked_prompt, clean, nkey, tier_ranked, cap1
DL = '../dl/'

def baby_decades():
    n = collections.defaultdict(lambda: collections.defaultdict(float))
    for r in csv.DictReader(open('baby-names.csv')):
        d = int(r['year']) // 10 * 10
        n[(r['sex'], d)][r['name']] += float(r['percent'])
    out = []
    for (sex, d), names in sorted(n.items()):
        it = [(v, k, (k, v, d)) for k, v in names.items()]
        if len(it) < 200: continue
        lab = 'girl' if sex == 'girl' else 'boy'
        out.append(ranked_prompt(f"Name a {lab}'s name that was popular in the {d}s", 'name', it,
            lambda x: f"It only scraped into the U.S. top 1,000 in the {x[2][2]}s, given to roughly {max(1, round(x[2][1] / 10 * 1e6))} babies in every million."))
    return out

def wiki_movies():
    m = json.load(open(DL + 'movies.json'))
    vg = {}
    for x in json.load(open('movies.json')):
        if x.get('Title') and x.get('IMDB Votes'):
            ys = str(x.get('Release Date') or '')[-4:]
            if ys.isdigit(): vg[(nkey(str(x['Title'])), int(ys))] = x['IMDB Votes']
    def sc(x):
        e = len(x.get('extract') or '')
        return e / 40 + len(x.get('cast') or []) * 2 + (15 if x.get('thumbnail') else 0) + min(max(vg.get((nkey(x['title']), x['year'] + d), 0) for d in (-1, 0, 1)) / 2000, 300)
    def items(f):
        by = {}
        for x in m:
            if not f(x) or not x.get('title'): continue
            k = nkey(re.sub(r'\(.*?\)', '', x['title']))
            if not k: continue
            v = sc(x)
            if k not in by or v > by[k][0]: by[k] = (v, clean(x['title']), x)
        return list(by.values())
    def fact(it):
        x = it[2]; mm = re.match(r'(.{40,}?[a-z\)]{2}\.)(\s|$)', x.get('extract') or '')
        return mm.group(1) if mm and len(mm.group(1)) < 330 else f"A {x['year']} American film."
    out = []
    years = collections.Counter(x['year'] for x in m)
    for y in sorted(years):
        if years[y] >= 230 and y >= 1930:
            out.append(ranked_prompt(f'Name an American movie released in {y}', 'pop', items(lambda x: x['year'] == y), fact))
    for d in (1960, 1970, 1980):
        out.append(ranked_prompt(f'Name an American movie from the {d}s', 'pop', items(lambda x: d <= x['year'] < d + 10), fact))
    for g, q in [('Western', 'a Western'), ('Horror', 'a horror movie'), ('Science Fiction', 'a science fiction movie'), ('Musical', 'a movie musical'),
                 ('War', 'a war movie'), ('Crime', 'a crime movie'), ('Romance', 'a romance movie'), ('Comedy', 'a comedy movie'), ('Drama', 'a drama film'),
                 ('Animated', 'an animated film'), ('Sports', 'a sports movie'), ('Biography', 'a biopic'), ('Documentary', 'a documentary'),
                 ('Thriller', 'a thriller'), ('Fantasy', 'a fantasy movie'), ('Family', 'a family movie'), ('Action', 'an action movie'), ('Adventure', 'an adventure movie'),
                 ('Mystery', 'a mystery movie'), ('Noir', 'a film noir'), ('Superhero', 'a superhero movie'), ('Teen', 'a teen movie'), ('Spy', 'a spy movie'),
                 ('Disaster', 'a disaster movie'), ('Martial Arts', 'a martial arts movie'), ('Satire', 'a satire'), ('Slasher', 'a slasher movie'),
                 ('Political', 'a political movie'), ('Legal', 'a courtroom or legal movie'), ('Supernatural', 'a supernatural movie'), ('Historical', 'a historical movie'), ('Silent', 'a silent film')]:
        it = items(lambda x: g in (x.get('genres') or []))
        if len(it) >= 200:
            out.append(ranked_prompt(f'Name {q}', 'pop', it, fact))
        else: print('genre short', g, len(it))
    return out

def books():
    b = list(csv.DictReader(open(DL + 'books.csv')))
    def items(f):
        by = {}
        for x in b:
            if not f(x): continue
            t = re.sub(r'\s*\(.*?\)\s*$', '', x['title']) or x['original_title']
            if re.search(r'companion|box(ed)? set|collection|guide|unofficial|official|omnibus|volume|vol\.|trilogy|complete|books? \d|#', t, re.I): continue
            t = clean(re.sub(r'\s*\(.*?\)', '', t))
            k = nkey(t)
            if not k: continue
            v = int(x['work_ratings_count'] or 0)
            if k not in by or v > by[k][0]: by[k] = (v, t, x)
        return list(by.values())
    yr = lambda x: int(float(x['original_publication_year'] or 0))
    fact = lambda it: f"By {it[2]['authors'].split(',')[0]}, {yr(it[2])}. It has only about {int(it[2]['work_ratings_count']):,} ratings on Goodreads, a sliver of the big hits."
    out = []
    for d in (1950, 1960, 1970, 1980, 1990):
        out.append(ranked_prompt(f'Name a book first published in the {d}s', 'pop', items(lambda x: d <= yr(x) < d + 10), fact))
    for y0, y1 in [(2000, 2002), (2003, 2005), (2006, 2007), (2008, 2009), (2010, 2011), (2012, 2013), (2014, 2015), (2016, 2017)]:
        out.append(ranked_prompt(f'Name a book first published between {y0} and {y1}', 'pop', items(lambda x: y0 <= yr(x) <= y1), fact))
    out.append(ranked_prompt('Name a book first published before 1950', 'pop', items(lambda x: 0 != yr(x) < 1950), fact))
    return out

def baseball():
    ppl = {r['playerID']: r for r in csv.DictReader(open(DL + 'People.csv'))}
    teams = {}
    fr = {}
    for r in csv.DictReader(open(DL + 'Teams.csv')):
        fr[(r['yearID'], r['teamID'])] = r['franchID']
        teams[r['franchID']] = (int(r['yearID']), r['name'])
    g = collections.defaultdict(lambda: collections.defaultdict(lambda: [0, 9999, 0]))
    for r in csv.DictReader(open(DL + 'Appearances.csv')):
        f = fr.get((r['yearID'], r['teamID']))
        if not f: continue
        a = g[f][r['playerID']]; a[0] += int(r['G_all'] or 0); a[1] = min(a[1], int(r['yearID'])); a[2] = max(a[2], int(r['yearID']))
    out = []
    for f, pl in g.items():
        last, name = teams[f]
        if last < 2015: continue
        it = []
        seen = {}
        for pid, (gm, y0, y1) in pl.items():
            p = ppl.get(pid)
            if not p or not p['nameLast']: continue
            nm = clean(f"{p['nameFirst']} {p['nameLast']}".strip())
            k = nkey(nm)
            if k in seen: continue
            seen[k] = 1
            it.append((gm + (y1 - 1900) / 1000, nm, (nm, gm, y0, y1)))
        if len(it) < 200: continue
        out.append(ranked_prompt(f'Name a player who played for the {name}', 'sports', it,
            lambda x, name=name: f"Played {x[2][1]} game{'s' if x[2][1] != 1 else ''} for the franchise{', in ' + str(x[2][2]) if x[2][2] == x[2][3] else f', {x[2][2]}–{x[2][3]}'}."))
    return out

def cities():
    import geonamescache
    gc = geonamescache.GeonamesCache()
    C = gc.get_cities(); cn = {k: v['name'] for k, v in gc.get_countries().items()}
    us = {v['code']: v['name'] for v in gc.get_us_states().values()}
    by = collections.defaultdict(list); bys = collections.defaultdict(list)
    for c in C.values():
        by[c['countrycode']].append(c)
        if c['countrycode'] == 'US': bys[c['admin1code']].append(c)
    out = []
    def mk(q, lst):
        seen = {}; it = []
        for c in sorted(lst, key=lambda c: -c['population']):
            k = nkey(c['name'])
            if not k or k in seen: continue
            seen[k] = 1
            it.append((c['population'], clean(c['name']), c))
        if len(it) >= 200:
            out.append(ranked_prompt(q, 'places', it, lambda x: f"Population about {x[2]['population']:,}."))
    for cc, lst in by.items():
        if cc in ('DZ', 'EG', 'ET', 'IR', 'TH', 'TZ', 'VN', 'PK', 'NG'): continue
        nm = cn.get(cc, cc)
        nm = {'United States': 'the United States', 'United Kingdom': 'the United Kingdom', 'Philippines': 'the Philippines', 'The Netherlands': 'the Netherlands', 'Netherlands': 'the Netherlands', 'DR Congo': 'the DR Congo'}.get(nm, nm)
        mk(f'Name a city in {nm}', lst)
    return out

if __name__ == '__main__':
    R = {}
    for f in (baby_decades, wiki_movies, books, baseball, cities):
        ps = f(); R[f.__name__] = ps
        print(f.__name__, len(ps))
        for p in ps[::max(1, len(ps) // 4)]:
            print('  ', p['n'], p['q'], '| S=', p['t'][0][:5], '| L=', p['l'], '|', p['f'][:90])
    json.dump(R, open('src2.json', 'w'))
