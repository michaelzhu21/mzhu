import re, json, csv, collections, warnings
warnings.filterwarnings('ignore')
from nltk.corpus import wordnet as wn
from build import ranked_prompt, clean, nkey, parse_curated, merge_curated, cap1
from sources import billboard, song_items, songfact
DL = '../dl/'

def mlb_people():
    ppl = {r['playerID']: r for r in csv.DictReader(open(DL + 'People.csv'))}
    g = collections.Counter()
    for r in csv.DictReader(open(DL + 'Appearances.csv')): g[r['playerID']] += int(r['G_all'] or 0)
    def item(pid):
        p = ppl[pid]; nm = clean(f"{p['nameFirst']} {p['nameLast']}".strip())
        return (g[pid] + int((p['debut'] or '1900')[:4]) / 10000, nm, (nm, g[pid], (p['debut'] or '')[:4], p['birthCity']))
    def mk(q, pids, fact):
        seen = {}; it = []
        for pid in pids:
            if pid not in ppl or not ppl[pid]['nameLast'] or not g[pid]: continue
            x = item(pid); k = nkey(x[1])
            if k in seen: continue
            seen[k] = 1; it.append(x)
        return ranked_prompt(q, 'sports', it, fact) if len(it) >= 200 else None
    out = []
    ST = {'CA': 'California', 'TX': 'Texas', 'PA': 'Pennsylvania', 'NY': 'New York', 'IL': 'Illinois', 'OH': 'Ohio', 'FL': 'Florida', 'MA': 'Massachusetts', 'MO': 'Missouri', 'NJ': 'New Jersey', 'MI': 'Michigan', 'GA': 'Georgia', 'NC': 'North Carolina', 'AL': 'Alabama', 'TN': 'Tennessee', 'IN': 'Indiana', 'VA': 'Virginia', 'LA': 'Louisiana', 'OK': 'Oklahoma', 'KY': 'Kentucky', 'MD': 'Maryland', 'WI': 'Wisconsin', 'MS': 'Mississippi', 'AR': 'Arkansas', 'SC': 'South Carolina', 'IA': 'Iowa', 'KS': 'Kansas', 'MN': 'Minnesota', 'CT': 'Connecticut', 'WA': 'Washington', 'AZ': 'Arizona', 'OR': 'Oregon', 'NE': 'Nebraska', 'WV': 'West Virginia', 'CO': 'Colorado'}
    fact = lambda x: f"{x[2][0]}, born in {x[2][3] or 'parts unknown'}, played {x[2][1]} big-league game{'s' if x[2][1] != 1 else ''}" + (f" starting in {x[2][2]}." if x[2][2] else '.')
    for code, nm in ST.items():
        p = mk(f'Name an MLB player born in {nm}', [k for k, r in ppl.items() if r['birthCountry'] == 'USA' and r['birthState'] == code], fact)
        if p: out.append(p)
    for c, nm in [('D.R.', 'the Dominican Republic'), ('Venezuela', 'Venezuela'), ('P.R.', 'Puerto Rico'), ('Cuba', 'Cuba'), ('CAN', 'Canada'), ('Mexico', 'Mexico')]:
        p = mk(f'Name an MLB player born in {nm}', [k for k, r in ppl.items() if r['birthCountry'] == c], fact)
        if p: out.append(p)
        else: print('short', nm)
    for d in range(1900, 2020, 10):
        p = mk(f'Name an MLB player who debuted in the {d}s', [k for k, r in ppl.items() if r['debut'][:3] == str(d)[:3]], fact)
        if p: out.append(p)
    return out

def towns():
    import geonamescache
    gc = geonamescache.GeonamesCache(min_city_population=5000)
    us = {v['code']: v['name'] for v in gc.get_us_states().values()}
    bys = collections.defaultdict(list)
    for c in gc.get_cities().values():
        if c['countrycode'] == 'US': bys[c['admin1code']].append(c)
    out = []
    for st, lst in sorted(bys.items()):
        if st not in us: continue
        seen = {}; it = []
        for c in sorted(lst, key=lambda c: -c['population']):
            k = nkey(c['name'])
            if k and k not in seen: seen[k] = 1; it.append((c['population'], clean(c['name']), c))
        if len(it) >= 200:
            out.append(ranked_prompt(f'Name a city or town in {us[st]}', 'places', it, lambda x: f"Population about {x[2]['population']:,}."))
    return out

def name_endings():
    n = collections.defaultdict(lambda: [0, 0, 0])
    for r in csv.DictReader(open('baby-names.csv')):
        k = (r['sex'], r['name']); p = float(r['percent'])
        n[k][0] += p
        if p > n[k][1]: n[k][1] = p; n[k][2] = int(r['year'])
    out = []
    for sex in ('girl', 'boy'):
        for e in ['a', 'e', 'y', 'ie', 'n', 'ia', 'ine', 'ette', 'elle', 'lyn', 'ina', 'ah', 'ey', 'o', 'er', 'on', 'an', 'el', 'us', 'ard', 'son', 'ton', 'en', 's', 'd', 'r', 'l', 't', 'k', 'ie']:
            it = [(v[0], k[1], (k[1], v)) for k, v in n.items() if k[0] == sex and k[1].lower().endswith(e)]
            q = f"Name a {sex}'s name that ends in -{e.upper()}"
            if len(it) >= 200 and q not in [p['q'] for p in out]:
                out.append(ranked_prompt(q, 'name', it, lambda x: f"Its best year in U.S. birth records was {x[2][1][2]}, when only about {max(1, round(x[2][1][1] * 1e6))} in a million babies got it."))
    return out

def more_songs():
    S = billboard(); out = []
    for w in ['you', 'me', 'my', 'i', 'your', 'it', 'the', 'in', 'on', 'of', 'to', 'be', 'all', 'don\'t', 'let', 'one', 'back', 'go', 'get', 'got', 'gonna', 'can\'t', 'know', 'want', 'say', 'just', 'up', 'out', 'down', 'like', 'take', 'make', 'what', 'that', 'it\'s', 'i\'m', 'no', 'oh', 'do', 'we', 'she', 'he', 'girl', 'boy', 'again', 'true', 'crazy', 'over', 'never', 'need', 'stay', 'right', 'tell', 'think', 'need', 'won\'t', 'love you', 'hey', 'party', 'summer', 'light', 'free', 'run', 'call', 'more', 'every', 'only', 'mind', 'body', 'eyes', 'cry', 'lady', 'woman', 'city', 'town', 'sun', 'star', 'moon', 'angel', 'forever']:
        it = song_items([s for s in S if re.search(r"(?<![\w'])%s(?![\w'])" % re.escape(w), s['t'], re.I)])
        wd = re.sub(r"\bi\b", "I", w)
        q = f'Name a Hot 100 hit with the word "{wd}" in its title'
        if len(it) >= 200 and q not in [p['q'] for p in out]:
            out.append(ranked_prompt(q, 'music', it, songfact))
    return out

def by_letter():
    groups = {'an animal': ['Name a bird', 'Name a fish', 'Name an insect', 'Name a mammal', 'Name a reptile or amphibian', 'Name a dog breed'],
              'a food or drink': ['Name a fruit', 'Name a vegetable', 'Name a dessert or sweet treat', 'Name a baked good', 'Name a type or cut of meat', 'Name a spice, herb or condiment', 'Name an alcoholic drink or cocktail'],
              'a plant': ['Name a flower', 'Name a tree', 'Name a mushroom or fungus', 'Name a vegetable', 'Name a fruit'],
              'an object you could hold': ['Name a tool', "Name something you'd find in a kitchen", 'Name a weapon', 'Name a musical instrument'],
              'a famous person': ['Name a famous author or writer', 'Name a famous scientist', 'Name a famous painter or sculptor', 'Name a famous king, queen or emperor', 'Name a classical composer']}
    M = {}
    import glob
    for f in sorted(glob.glob('cur*.txt')):
        for c in parse_curated(f): M[c['q']] = (c, merge_curated(c))
    out = []
    for g, qs in groups.items():
        people = g == 'a famous person'
        for L in 'ABCDEFGHIJKLMNOPRSTW':
            t = [[], [], [], [], []]; seen = set(); levs = []
            for q in qs:
                c, m = M[q]
                lv = m['l'].split('/')[0]
                key0 = lambda e: (e.split('/')[0].split()[-1] if people else e.split('/')[0])
                if key0(m['l'])[:1].upper() == L: levs.append((m['l'], m['f']))
                for i, tl in enumerate(m['t']):
                    for e in tl:
                        if key0(e)[:1].upper() != L: continue
                        k = nkey(e.split('/')[0])
                        if k in seen: continue
                        seen.add(k); t[i].append(e)
            n = sum(map(len, t))
            if n < 200: continue
            if levs: l, f = levs[0]
            else:
                l = f = None
                for e in sorted(t[4], key=lambda e: (len(e), e)):
                    nm = e.split('/')[0]
                    ss = wn.synsets(nm.replace(' ', '_'), 'n')
                    if ss and len(nm) <= 22 and not people:
                        l, f = e, cap1(ss[0].definition()) + '.'; break
                if not l: continue
            for i in range(5): t[i] = [e for e in t[i] if nkey(e.split('/')[0]) != nkey(l.split('/')[0])]
            q = f'Name {g} whose {"surname" if people else "name"} starts with {L}'
            out.append(dict(q=q, k='thing', t=t, l=l, f=f, n=n + 1))
    return out

if __name__ == '__main__':
    R = {}
    for f in (mlb_people, towns, name_endings, more_songs, by_letter):
        ps = f(); R[f.__name__] = ps
        print(f.__name__, len(ps), [(p['q'][5:45], p['n']) for p in ps][:60])
    json.dump(R, open('src3.json', 'w'))

def world_cities():
    import geonamescache
    g5 = geonamescache.GeonamesCache(min_city_population=5000)
    cn = {k: (v['name'], v['continentcode']) for k, v in g5.get_countries().items()}
    C = list(g5.get_cities().values())
    out = []
    def mk(q, lst):
        seen = {}; it = []
        for c in sorted(lst, key=lambda c: -c['population']):
            k = nkey(c['name'])
            if k and k not in seen: seen[k] = 1; it.append((c['population'], clean(c['name']), c))
        if len(it) >= 200:
            out.append(ranked_prompt(q, 'places', it, lambda x: f"A city of about {x[2]['population']:,} people in {cn[x[2]['countrycode']][0]}."))
        return len(it)
    mk('Name a city with more than a million people', [c for c in C if c['population'] >= 1000000])
    mk('Name a city with between 100,000 and 1 million people', [c for c in C if 100000 <= c['population'] < 1000000 and cn.get(c['countrycode'], ('', ''))[1] in ('EU', 'NA', 'SA', 'OC')])
    _ = None
    for code, nm in [('EU', 'Europe'), ('SA', 'South America'), ('OC', 'Australia or Oceania'), ('AF', 'Africa'), ('AS', 'Asia')]:
        mk(f'Name a city in {nm}', [c for c in C if cn.get(c['countrycode'], ('', ''))[1] == code and c['population'] >= (15000 if code in ('EU', 'AS', 'AF') else 5000)])
    mk('Name a city in Central America or the Caribbean', [c for c in C if c['countrycode'] in ('GT', 'BZ', 'SV', 'HN', 'NI', 'CR', 'PA', 'CU', 'JM', 'HT', 'DO', 'PR', 'BS', 'TT', 'BB')])
    for cc in ['AT', 'CH', 'SE', 'NO', 'PT', 'CZ', 'RO', 'CL', 'PE', 'EC', 'HU', 'GR', 'IE', 'DK', 'FI', 'NZ', 'CU', 'DO', 'GT', 'BO', 'SK', 'HR', 'BG', 'RS', 'BY', 'KZ', 'KR']:
        nm = cn[cc][0]
        nm = {'Netherlands': 'the Netherlands', 'Czechia': 'the Czech Republic', 'Dominican Republic': 'the Dominican Republic'}.get(nm, nm)
        mk(f'Name a city or town in {nm}', [c for c in C if c['countrycode'] == cc])
    return out

if __name__ == '__main__':
    ps = world_cities(); R = json.load(open('src3.json')); R['world_cities'] = ps; json.dump(R, open('src3.json', 'w'))
    print('world_cities', len(ps), [(p['q'][5:], p['n'], p['l']) for p in ps])

def chart_extra():
    S = billboard(); out = []
    for d in range(1960, 2030, 10):
        it = song_items([s for s in S if d <= s['y'] < d + 10 and s['pk'] <= 10])
        if len(it) >= 200: out.append(ranked_prompt(f'Name a song that made the Hot 100 top 10 in the {d}s', 'music', it, songfact))
    out.append(ranked_prompt('Name a song that hit #1 on the Hot 100', 'music', song_items([s for s in S if s['pk'] == 1]), songfact))
    for L in 'ABCDEFGHIJKLMNOPRSTW':
        it = song_items([s for s in S if re.sub(r'^(The|A) ', '', s['p'])[:1].upper() == L and s['pk'] <= 40])
        if len(it) >= 200: out.append(ranked_prompt(f'Name a top-40 hit by an artist whose name starts with {L}', 'music', it, songfact))
    return out

if __name__ == '__main__':
    ps = chart_extra(); R = json.load(open('src3.json')); R['chart_extra'] = ps; json.dump(R, open('src3.json', 'w'))
    print('chart_extra', len(ps), [(p['q'][5:], p['n'], p['l']) for p in ps])
