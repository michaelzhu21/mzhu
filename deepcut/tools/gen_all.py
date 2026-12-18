import json, re, glob, collections, sys
from build import parse_curated, merge_curated, nkey, clean
from keep import keep
D = json.load(open("dict.json"))

ZT = [5.0, 4.3, 3.6, 2.8]          # zipf thresholds for word tiers S/R/T/M; below = Abyss
def ztier(z):
    for i, t in enumerate(ZT):
        if z >= t: return i
    return 4

KIND_RULES = [
    ('sports', r'^Name (a|an) (sport$|pro athlete|.*\bplayer\b|.*Hall of Famer|stadium|Olympic|quarterback|stat from|pro sports team|sports term|piece of sports|famous trophy)'),
    ('people', r'actor or actress'),
    ('places', r'country|capital|U\.S\. state|city|cities'),
    ('pop', r'Hot 100|top-40|song|movie|Pok|superhero|music genre|Shakespeare|animated|book|Western|film|documentary|biopic|thriller|musical|comedy|drama|romantic movie|sequel'),
    ('people', r'author|scientist|painter|king|composer|god |president|name starting|name that|famous person'),
    ('nature', r'bird|fish|insect|mammal|reptile|flower|tree|mushroom|fruit|vegetable|dog breed|rock, mineral|human body|disease|element|constellation|mythical|animal|plant'),
]
def kind_of(q, k):
    if k == 'word': return 'words'
    for kd, rx in KIND_RULES:
        if re.search(rx, q): return kd
    return 'stuff'

prompts = []
CAP = 2000
def add_list(q, k, t, l, f, n, exempt=False, src=''):
    cap = 6000 if re.search(r'\bplayer\b|pro athlete|quarterback', q) and kind_of(q, k) == 'sports' else CAP
    over = sum(map(len, t)) - cap
    if over > 0:
        t = [list(x) for x in t]; t[4] = t[4][:max(0, len(t[4]) - over)]; n = sum(map(len, t)) + 1
    if kind_of(q, k) == 'pop' and not re.search(r'Hot 100|song', q):
        def sub(e):
            a = e.split('/')
            b = a[0].split(':')[0].strip()
            return e + '/' + b if ':' in a[0] and len(b) > 3 and b not in a else e
        t = [[sub(e) for e in tl] for tl in t]
    tiers = ['|'.join(e for e in tl) for tl in t]
    prompts.append(dict(q=q, k=kind_of(q, k), t=tiers, l=l, f=f, n=n, e=1 if exempt else 0, s=src))

# curated
for path in sorted(glob.glob('cur*.txt')):
    for c in parse_curated(path):
        m = merge_curated(c)
        add_list(m['q'], 'thing', m['t'], m['l'], m['f'], m['n'], m['exempt'], path)

# data sources
src = json.load(open('src.json'))
for key in ('music', 'names', 'movies', 'poke'):
    for p in src[key]:
        add_list(p['q'], 'thing', p['t'], p['l'], p['f'], p['n'], False, key)

for fn in ('src2.json', 'src3.json'):
    for key, ps in json.load(open(fn)).items():
        for p in ps:
            if any(x['q'] == p['q'] for x in prompts): print('skip dup', p['q']); continue
            add_list(p['q'], 'thing', p['t'], p['l'], p['f'], p['n'], False, key)

# rhymes -> list prompts tiered by word frequency
for p in json.load(open('wp_rhyme.json')):
    t = [[], [], [], [], []]
    for w in p['a']:
        if w == p['l']: continue
        t[ztier(D.get(w, 0))].append(w)
    prompts.append(dict(q=p['q'], k='words', t=['|'.join(x) for x in t], l=p['l'], f=p['f'], n=p['n'], e=0, s='rhyme'))

# regex word prompts
seenq = set(p['q'] for p in prompts)
for fn in ('wp_regex.json', 'wp_nlet.json', 'wp_fun.json', 'wp_more.json'):
    for p in json.load(open(fn)):
        if p['n'] < 200 or p['q'] in seenq: continue
        seenq.add(p['q'])
        prompts.append(dict(q=p['q'], k='words', x=p['x'], l=p['l'], f=p['f'], n=p['n'], e=0, s=fn))

# 18-35 filter: scrap prompts most adults couldn't give 3 answers to
before = len(prompts)
prompts = [p for p in prompts if keep(p['q'])]
print('scrapped', before - len(prompts))

# merged / replacement prompts
DROP4 = {'Name a city in Central or Eastern Asia outside China, Japan and India'}
seenq = set(p['q'] for p in prompts)
for key, ps in [kv for fn in ('src4.json', 'src5.json', 'src6.json') for kv in json.load(open(fn)).items() if kv[0] != 'mlb']:
    for p in ps:
        if p['q'] in seenq or p['q'] in DROP4: print('skip', p['q']); continue
        seenq.add(p['q'])
        add_list(p['q'], 'thing', p['t'], p['l'], p['f'], p['n'], False, 'src4:' + key)
for fn in ('wp_extra.json',):
    try: extra = json.load(open(fn))
    except FileNotFoundError: extra = []
    for p in extra:
        if p['n'] < 200 or p['q'] in seenq: continue
        seenq.add(p['q'])
        prompts.append(dict(q=p['q'], k='words', x=p['x'], l=p['l'], f=p['f'], n=p['n'], e=0, s=fn))

# ---------- validation ----------
bad = [p for p in prompts if not p['e'] and p['n'] < 200]
for p in bad: print('UNDER 200:', p['n'], p['q'], p['s'])
nonex = [p for p in prompts if not p['e'] and p['n'] >= 200]
print('TOTAL', len(prompts), 'non-exempt >=200:', len(nonex), 'exempt:', sum(p['e'] for p in prompts))
print(collections.Counter(p['k'] for p in prompts))
qs = collections.Counter(p['q'] for p in prompts)
for q, c in qs.items():
    if c > 1: print('DUP Q', q)
# alias collisions inside a prompt
coll = 0
for p in prompts:
    if 'x' in p: continue
    keys = collections.Counter()
    for tl in p['t']:
        for e in tl.split('|'):
            if not e: continue
            for a in set(nkey(x) for x in e.split('/')):
                keys[a] += 1
    for a in set(nkey(x) for x in p['l'].split('/')):
        keys[a] += 1
    c = [k for k, v in keys.items() if v > 1]
    if c:
        coll += 1
        if '-v' in sys.argv: print('COLLIDE', p['q'][:40], c[:6])
print('prompts with alias collisions:', coll)

# dictionary buckets for runtime validation of word prompts
buckets = [[], [], [], [], []]
for w, z in sorted(D.items(), key=lambda x: -x[1]):
    buckets[ztier(z)].append(w)
meta = dict(v=1, dict=[' '.join(b) for b in buckets], zt=ZT)
recs = [meta] + [{k: v for k, v in p.items() if k != 's'} for p in prompts]
txt = '[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in recs) + '\n]\n'
open('data.json', 'w', encoding='utf-8').write(txt)
print('data.json bytes', len(txt.encode()))
if '-s' in sys.argv:
    def grp(s):
        if s.startswith('cur'): return 'curated'
        if s.startswith('src4:') or s.startswith('src5:'): return s
        if s in ('music', 'more_songs', 'chart_extra'): return 'hot100'
        return s
    print(collections.Counter(grp(p['s']) for p in prompts))
