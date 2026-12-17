import re, json, csv, collections, warnings, hashlib, unicodedata
warnings.filterwarnings('ignore')
from nltk.corpus import wordnet as wn
from wordfreq import zipf_frequency as zf
from explore import good

ZC = {}
def z(w):
    if w not in ZC: ZC[w] = zf(w, 'en')
    return ZC[w]

def nkey(s):
    s = unicodedata.normalize('NFD', s.lower())
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    s = s.replace('&', ' and ').replace('+', ' plus ').replace('#', ' sharp ')
    s = re.sub(r"['\u2019`]", '', s)
    t = re.sub(r'[^a-z0-9]+', ' ', s).split()
    if len(t) > 1 and t[0] in ('the', 'a', 'an'): t = t[1:]
    return ''.join(t)

def clean(s):
    return re.sub(r'\s+', ' ', s.replace(',', ' ').replace('/', '-').replace('|', ' ')).strip()

# ---------- tiering ----------
def caps(n):
    s = min(max(5, round(n * .03)), 15)
    r = min(max(10, round(n * .07)), 40)
    t = min(max(15, round(n * .15)), 100)
    m = min(max(25, round(n * .25)), 250)
    return s, r, t, m

def tier_ranked(items):
    """items: list of (score, entry) excluding leviathan. returns 5 lists"""
    items = sorted(items, key=lambda x: -x[0])
    s, r, t, m = caps(len(items))
    cut = [s, s + r, s + r + t, s + r + t + m]
    out = [[], [], [], [], []]
    for i, (_, e) in enumerate(items):
        k = 0
        while k < 4 and i >= cut[k]: k += 1
        out[k].append(e)
    return out

# ---------- WordNet ----------
def penalty(lemma, syn):
    ss = wn.synsets(lemma.replace(' ', '_'))
    try: i = ss.index(syn)
    except ValueError: i = 5
    return [0, .8, 1.5, 1.5, 2.5][min(i, 4)]

def wn_members(roots, excl=(), inst=True, people=False, head=None):
    ex = set()
    for e in excl:
        s = wn.synset(e); ex.add(s)
        ex |= set(s.closure(lambda x: x.hyponyms() + x.instance_hyponyms()))
    out = {}
    for r in roots:
        for h in wn.synset(r).closure(lambda x: x.hyponyms() + (x.instance_hyponyms() if inst else [])):
            if h in ex or h in out: continue
            lem = []
            for l in h.lemmas():
                g = good(l.name())
                if g and g not in lem: lem.append(g)
            if not lem: continue
            if head and h.hyponyms() and any(re.search(r'\b%s\b' % hd, x, re.I) for x in lem for hd in head):
                continue
            if people:
                multi = [x for x in lem if len(x.split()) > 1]
                disp = max(multi or lem, key=lambda x: (z(x), -len(x)))
                sc = max(z(x) for x in multi) if multi else max(z(x) - penalty(x, h) for x in lem)
            else:
                disp = max(lem, key=lambda x: z(x) - penalty(x, h))
                sc = max(z(x) - penalty(x, h) for x in lem)
            al = [disp] + [x for x in lem if x != disp]
            out[h] = dict(e='/'.join(clean(a) for a in al), sc=sc, leaf=not h.hyponyms(),
                          gl=h.definition(), disp=disp, rawz=max(z(x) for x in lem))
    return list(out.values())

def pick_lev(ms):
    c = [m for m in ms if m['rawz'] > 0 and len(m['disp']) <= 24 and m['leaf']] or ms
    c.sort(key=lambda m: (m['sc'], -len(m['gl'])))
    return c[0]

def cap1(s):
    return s[:1].upper() + s[1:] if s else s

# ---------- curated file ----------
def parse_curated(path):
    out = []
    cur = None
    for raw in open(path, encoding='utf-8'):
        line = raw.strip()
        if not line or line.startswith('#!'): continue
        if line.startswith('## '):
            parts = [p.strip() for p in line[3:].split('|')]
            cur = dict(q=parts[0], k=parts[1] if len(parts) > 1 else 'thing', wn=[], ex=[], head=None, people=False, t=[[], [], [], [], []], l=None, f='', exempt=False)
            for p in parts[2:]:
                if p.startswith('wn:'): cur['wn'] = p[3:].split('+')
                elif p.startswith('ex:'): cur['ex'] = p[3:].split('+')
                elif p.startswith('head:'): cur['head'] = p[5:].split('+')
                elif p == 'people': cur['people'] = True
                elif p == 'exempt': cur['exempt'] = True
            out.append(cur); continue
        tag, _, body = line.partition(':')
        tag = tag.strip()
        if tag in 'SRTMA' and len(tag) == 1:
            i = 'SRTMA'.index(tag)
            cur['t'][i] += [x.strip() for x in body.split(',') if x.strip() and not x.strip().endswith(' dup')]
        elif tag == 'L': cur['l'] = body.strip()
        elif tag == 'F': cur['f'] = body.strip()
    return out

def merge_curated(c):
    seen = set(); t = [[], [], [], [], []]
    lev = c['l']
    if lev:
        for a in lev.split('/'): seen.add(nkey(a))
    for i, lst in enumerate(c['t']):
        for e in lst:
            ks = [nkey(a) for a in e.split('/')]
            if ks[0] in seen: continue
            seen.update(ks); t[i].append(e)
    extra = []
    if c['wn']:
        for m in wn_members(c['wn'], c['ex'], people=c['people'], head=c['head']):
            if len(nkey(m['disp'])) < 3: continue
            if not m['leaf'] and len(m['disp'].split()) > 1 and not c['people']: continue
            ks = [nkey(a) for a in m['e'].split('/')]
            if any(k in seen for k in ks):
                continue
            seen.update(ks)
            z0 = m['sc']
            words = m['disp'].split()
            if len(words) > 1:
                hk = nkey(words[-1]); tier = 4
                for ti in range(5):
                    if any(nkey(a) == hk for e in t[ti] for a in e.split('/')):
                        tier = min(4, max(ti + 1, 3)); break
            else:
                tier = 2 if z0 >= 4.8 else 3 if z0 >= 3.6 else 4
            t[tier].append(m['e'])
            extra.append(m)
    if not lev:
        cands = [m for m in extra if m['rawz'] > 0]
        m = pick_lev(cands or extra)
        lev = m['e']; c['f'] = c['f'] or cap1(m['gl']) + '.'
        t = [[e for e in lst if e != lev] for lst in t]
    n = sum(len(x) for x in t) + 1
    return dict(q=c['q'], k=c['k'], t=t, l=lev, f=c['f'], n=n, exempt=c['exempt'])

# ---------- pure WN prompts ----------
def wn_prompt(q, roots, excl=(), people=False, head=None, k='thing'):
    ms = wn_members(roots, excl, people=people, head=head)
    lev = pick_lev(ms)
    rest = [(m['sc'], m['e']) for m in ms if m is not lev]
    return dict(q=q, k=k, t=tier_ranked(rest), l=lev['e'], f=cap1(lev['gl']) + '.', n=len(ms))

def ranked_prompt(q, k, items, levfact):
    """items: list of (score, entry, info); lowest score = leviathan"""
    items = sorted(items, key=lambda x: -x[0])
    lev = items[-1]
    return dict(q=q, k=k, t=tier_ranked([(s, e) for s, e, _ in items[:-1]]), l=lev[1], f=levfact(lev), n=len(items))
