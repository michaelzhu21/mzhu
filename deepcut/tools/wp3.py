import re,json,warnings;warnings.filterwarnings('ignore')
from nltk.corpus import wordnet as wn
D=json.load(open('dict.json'));W=sorted(D,key=lambda w:-D[w])
def gloss(w):
    for p in ('n','v','a','r'):
        b=wn.morphy(w,p)
        if b:
            s=wn.synsets(b,p)
            if s: return s[0].definition()
    return ''
def base(w): return any(l.name()==w for s in wn.synsets(w) for l in s.lemmas())
def lev_pick(ms):
    c=[w for w in ms if base(w) and len(w)<=14]
    c.sort(key=lambda w:(D[w],-len(wn.synsets(w)[0].definition()),w))
    return c[0] if c else ms[-1]
old=set(p['q'] for f in ('wp_regex.json','wp_nlet.json','wp_fun.json') for p in json.load(open(f)))
out=[]
def add(q,rx,fam):
    if q in old: return
    r=re.compile(rx); ms=[w for w in W if r.search(w)]
    if len(ms)<200: return
    l=lev_pick(ms); out.append(dict(q=q,x=rx,n=len(ms),l=l,f=gloss(l),fam=fam,top=ms[:5]))
for n in (8,9):
    for L in 'abcdefghilmoprstuw':
        add(f'Name {"an" if n==8 else "a"} {n}-letter word starting with {L.upper()}',f'^{L}[a-z]{{{n-1}}}$','nlet')
for n in (5,6,7):
    for L in 'adeklnrty':
        add(f'Name a {n}-letter word ending in {L.upper()}',f'^[a-z]{{{n-1}}}{L}$','nlet')
for a in 'bcdfghlmnprstw':
    for b in 'yedtsnlr':
        add(f'Name a word that starts with {a.upper()} and ends with {b.upper()}',f'^{a}(?=.{{2}}).*{b}$','se')
for s in "ery ary ance ence ish less ous ive ial ual ible able age ure ism ist ity ize ise ful ness ment tion ship hood dom ling let ette ster eer ade".split():
    for L in 'cprst':
        add(f'Name a word that starts with {L.upper()} and ends in "-{s}"',f'^{L}.*(?<=..){s}$','se2')
json.dump(out,open('wp_more.json','w'))
import collections;print(len(out),collections.Counter(o['fam'] for o in out))
for o in out[::15]: print(o['n'],o['q'],o['l'])
