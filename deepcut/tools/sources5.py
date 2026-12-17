import re, json, collections, glob, math, warnings
warnings.filterwarnings('ignore')
from build import ranked_prompt, clean, nkey, parse_curated, merge_curated
from sources import billboard, song_items, songfact
DL = '../dl/'
LET = 'ABCDEFGHIJKLMNOPRSTW'

def W(ws): return re.compile(r"(?<![\w'])(%s)(?![\w'])" % '|'.join(map(re.escape, ws)), re.I)

def songs():
    S = billboard(); out = []
    for d in (1990, 2000, 2010, 2020):
        out.append(ranked_prompt(f'Name a song that charted in the {d}s', 'music', song_items([s for s in S if d <= s['y'] < d + 10]), songfact))
    themes = [('with a number in its title', W('one two three four five six seven eight nine ten twelve hundred thousand million first second'.split()) ),
              ('with a color in its title', W('red blue green yellow black white pink purple orange gold silver grey gray brown'.split())),
              ('with a girl\'s name in its title', W('Mary Maria Angie Sherry Rosanna Roxanne Jolene Layla Gloria Barbara Peggy Sue Diana Linda Laura Lucy Emma Sara Sarah Annie Julie Carrie Kate Jenny Jessie Michelle Rhonda Sally Wendy Lola Lily Cecilia Delilah Caroline Ruby Iris Mandy Valerie Alison Amy Billie Jean Cindy Donna Eleanor Gina Helen Jane Josephine Judy Katie Lisa Maggie Marie Martha Melissa Molly Nancy Patricia Polly Rebecca Rita Rosie Ruth Stella Susie Tina Veronica Vicky'.split())),
              ('that asks a question', re.compile(r'\?\s*(\(|$)')),
              ('with a body part in its title', W('heart hearts eyes eye hands hand lips body head face arms feet hair skin mouth kiss legs bones blood'.split())),
              ('with weather in its title', W('rain raining rainy sun sunshine storm snow thunder wind winds cloud clouds lightning rainbow sky hurricane'.split())),
              ('with a place in its title', W('California New York Texas Georgia Tennessee Memphis Chicago Hollywood Paris London Detroit Alabama Carolina Kentucky Miami Vegas Philadelphia Mississippi Kansas Jamaica Mexico Brooklyn Harlem America American Africa Tokyo Boston Houston Dallas Atlanta Nashville Louisiana Virginia Oklahoma Arizona Colorado Montana Ohio Hawaii Rome'.split())),
              ('with a time of day or day of the week in its title', W('morning night tonight midnight evening afternoon sunrise sunset dawn today tomorrow yesterday Monday Tuesday Wednesday Thursday Friday Saturday Sunday weekend'.split())),
              ('with an animal in its title', W('dog dogs cat cats bird birds horse horses tiger lion wolf bee butterfly monkey eagle fox snake bear duck chicken pony rabbit bunny shark spider dragon crow dove swan kitty cow pig lamb mouse rat bat owl bull'.split())),
              ("with a boy's name in its title", W('Johnny Jack Billy Joe Romeo Jesse Daniel Tommy Bobby Jimmy Mickey Frankie Eddie Harry Charlie Sam Elvis Jude Ben Louie Michael Stan Leroy Davy Larry Peter Paul John George Jeremy Henry Tom Sammy Danny Joey Kenny Willie Freddie Teddy Stevie Ricky Billie Abraham Martin Luther Jose Pedro Juan Mario Bruce Alexander Napoleon Kevin Ronnie Jimmie'.split())),
              ('with a food or drink in its title', W('sugar honey cherry apple cake pie peach peaches banana lemon lemonade chocolate coffee wine milk cream strawberry cookie bread candy champagne whiskey tequila beer cherries butter cheese pizza'.split())),
              ('with a vehicle in its title', W('car cars train trains truck cadillac bus plane airplane boat ship jet rocket taxi bicycle motorcycle tractor limousine subway'.split())),
              ('with a family member in its title', W('mama mother momma mom daddy father dad papa brother brothers sister sisters son daughter grandma grandpa uncle aunt cousin family'.split())),
              ('with money in its title', W('money dollar dollars cash rich millionaire billionaire diamonds diamond paid pay bank'.split()))]
    for lab, rx in themes:
        it = song_items([s for s in S if rx.search(re.sub(r'\(.*?\)', '', s['t']) if lab != 'that asks a question' else s['t'])])
        if len(it) >= 200: out.append(ranked_prompt(f'Name a Hot 100 hit {lab}', 'music', it, songfact))
        else: print('few', lab, len(it))
    it = song_items([s for s in S if ' ' not in re.sub(r'\s*\(.*?\)\s*', '', s['t']).strip()])
    out.append(ranked_prompt('Name a Hot 100 hit with a one-word title', 'music', it, songfact))
    for L in LET:
        it = song_items([s for s in S if re.sub(r'^(The|A|An) ', '', s['t']).upper().startswith(L)])
        out.append(ranked_prompt(f'Name a Hot 100 hit whose title starts with {L} ("The" doesn’t count)', 'music', it, songfact))
    for w in 'tonight dance home day girls boy christmas party fire sky dream sweet crazy kiss rock tell say need hold free'.split():
        it = song_items([s for s in S if W([w]).search(s['t'])])
        if len(it) >= 200: out.append(ranked_prompt(f'Name a Hot 100 hit with the word "{w}" in its title', 'music', it, songfact))
    return out

M = json.load(open(DL + 'movies.json'))
VG = {}
for x in json.load(open('movies.json')):
    if x.get('Title') and x.get('IMDB Votes'):
        ys = str(x.get('Release Date') or '')[-4:]
        if ys.isdigit(): VG[(nkey(str(x['Title'])), int(ys))] = x['IMDB Votes']
def sc(x): return len(x.get('extract') or '') / 40 + len(x.get('cast') or []) * 2 + (15 if x.get('thumbnail') else 0) + min(max(VG.get((nkey(x['title']), x['year'] + d), 0) for d in (-1, 0, 1)) / 2000, 300)
def mitems(f):
    by = {}
    for x in M:
        if not x.get('title') or ';' in x['title'] or x['year'] < 1915 or not f(x): continue
        k = nkey(re.sub(r'\(.*?\)', '', x['title']))
        if k and (k not in by or sc(x) > by[k][0]): by[k] = (sc(x), clean(re.sub(r'\s*\((\d{4} )?film\)', '', x['title'])), x)
    return list(by.values())
def mfact(it):
    x = it[2]; mm = re.match(r'(.{40,}?[a-z\)]{2}\.)(\s|$)', x.get('extract') or '')
    return mm.group(1) if mm and len(mm.group(1)) < 330 else f"A {x['year']} American film."
def T(x): return re.sub(r'\s*\(.*?\)', '', x['title'])

def movies():
    out = []
    for w in 'man love night day house dead king last big black girl time life blood city war world return story secret lady little street money home island dark christmas wild dog woman death devil heart killer red blue gold boys girls three two lost game star'.split():
        it = mitems(lambda x: W([w]).search(T(x)))
        if len(it) >= 200: out.append(ranked_prompt(f'Name a movie with the word "{w}" in its title', 'pop', it, mfact))
    out.append(ranked_prompt('Name a movie with a one-word title', 'pop', mitems(lambda x: ' ' not in T(x).strip()), mfact))
    out.append(ranked_prompt('Name a movie with a number in its title', 'pop', mitems(lambda x: W('one two three four five six seven eight nine ten twelve hundred thousand million'.split()).search(T(x)) or re.search(r'\d', T(x))), mfact))
    out.append(ranked_prompt('Name a sequel (a movie with 2, II or Part in its title)', 'pop', mitems(lambda x: re.search(r'(\b(2|3|4|II|III|IV)\b|Part )', T(x))), mfact))
    out.append(ranked_prompt('Name a movie with a color in its title', 'pop', mitems(lambda x: W('red blue green yellow black white pink purple orange gold silver grey gray brown'.split()).search(T(x))), mfact))
    for d in (1980, 1990, 2000, 2010):
        for g, lab in [('Comedy', 'comedy'), ('Action', 'action movie'), ('Horror', 'horror movie'), ('Drama', 'drama'), ('Romance', 'romantic movie'), ('Science Fiction', 'sci-fi movie'), ('Thriller', 'thriller'), ('Animated', 'animated movie'), ('Family', 'family movie')]:
            it = mitems(lambda x: d <= x['year'] < d + 10 and g in (x.get('genres') or []))
            if len(it) >= 200: out.append(ranked_prompt(f'Name a {d}s {lab}', 'pop', it, mfact))
    for L in LET:
        out.append(ranked_prompt(f'Name a movie whose title starts with {L} ("The" doesn’t count)', 'pop', mitems(lambda x: re.sub(r'^(The|A|An) ', '', T(x)).upper().startswith(L)), mfact))
    return out

FAME = collections.defaultdict(float); NF = collections.Counter()
NAME = re.compile(r"^[A-Z][\w.'-]*( [A-Z][\w.'-]*| (de|van|von|del|la|le|da|di|du|St\.)){1,3}$")
for x in M:
    for a in x.get('cast') or []: FAME[a.strip()] += sc(x); NF[a.strip()] += 1
def real(a): return NF[a] >= 2 and NAME.match(a) and ' and ' not in a
def actors():
    out = []
    def mk(q, f, nf=lambda a: True):
        s = collections.defaultdict(float); best = {}
        for x in M:
            if not f(x): continue
            v = sc(x)
            for a in x.get('cast') or []:
                a = a.strip()
                if not real(a) or not nf(a): continue
                s[a] += v
                if a not in best or v > best[a][0]: best[a] = (v, x)
        by = {}
        for a, v in s.items():
            k = nkey(a)
            v = FAME[a] + v
            if k and (k not in by or v > by[k][0]): by[k] = (v, clean(a), best[a][1])
        it = list(by.values())
        return ranked_prompt(q, 'people', it, lambda i: f"Appeared in {clean(i[2]['title'])} ({i[2]['year']}).")
    out.append(mk('Name a Hollywood actor or actress', lambda x: True))
    for d in (1950, 1970, 1980, 1990, 2000, 2010):
        out.append(mk(f'Name an actor or actress who starred in a {d}s Hollywood release', lambda x, d=d: d <= x['year'] < d + 10))
    for g, lab in [('Horror', 'a horror movie'), ('Comedy', 'a comedy'), ('Action', 'an action movie'), ('Western', 'a Western'), ('Musical', 'a musical'),
                   ('Science Fiction', 'a sci-fi movie'), ('Crime', 'a crime movie'), ('War', 'a war movie'), ('Romance', 'a romance'), ('Animated', 'an animated movie (voice role)')]:
        out.append(mk(f'Name an actor or actress who appeared in {lab}', lambda x, g=g: g in (x.get('genres') or [])))
    for grp in ['AB', 'CD', 'EFG', 'H', 'IJK', 'L', 'M', 'NOPQ', 'R', 'S', 'T', 'UVWXYZ']:
        lab = ', '.join(grp[:-1]) + ' or ' + grp[-1] if len(grp) > 1 else grp
        out.append(mk(f'Name a Hollywood actor or actress whose surname starts with {lab}', lambda x: True, lambda a, grp=grp: a.split()[-1][:1].upper() in grp))
    return out

def unions():
    Mc = {}
    for f in sorted(glob.glob('cur*.txt')):
        for c in parse_curated(f): Mc[c['q']] = merge_curated(c)
    G = {'Name an animal': ['Name a mammal', 'Name a bird', 'Name a fish', 'Name an insect', 'Name a reptile or amphibian'],
         'Name a food': ['Name a fruit', 'Name a vegetable', 'Name a dessert or sweet treat', 'Name a baked good', 'Name a type or cut of meat', 'Name a spice, herb or condiment'],
         'Name a plant': ['Name a flower', 'Name a tree', 'Name a vegetable', 'Name a fruit', 'Name a mushroom or fungus'],
         'Name a famous person from history': ['Name a famous king, queen or emperor', 'Name a famous scientist', 'Name a famous author or writer', 'Name a famous painter or sculptor', 'Name a classical composer'],
         'Name something you can hold in one hand': ['Name a tool', "Name something you'd find in a kitchen", 'Name a musical instrument', 'Name a weapon']}
    out = []
    for q, qs in G.items():
        qs = [x for x in qs if x in Mc]
        t = [[], [], [], [], []]; seen = set()
        for i in range(5):
            for x in qs:
                for e in Mc[x]['t'][i]:
                    k = nkey(e.split('/')[0])
                    if k not in seen: seen.add(k); t[i].append(e)
        l, f = Mc[qs[0]]['l'], Mc[qs[0]]['f']
        for i in range(5): t[i] = [e for e in t[i] if nkey(e.split('/')[0]) != nkey(l.split('/')[0])]
        if q == 'Name something you can hold in one hand': continue
        out.append(dict(q=q, k='thing', t=t, l=l, f=f, n=sum(map(len, t)) + 1))
    return out

if __name__ == '__main__':
    R = {}
    for f in (songs, movies, actors, unions):
        ps = f(); R[f.__name__] = ps
        print(f.__name__, len(ps), [(p['q'][5:55], p['n'], p['l']) for p in ps])
    json.dump(R, open('src5.json', 'w'))
