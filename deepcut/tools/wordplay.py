import re,json,warnings;warnings.filterwarnings('ignore')
from nltk.corpus import wordnet as wn, cmudict
D=json.load(open('dict.json'))
W=sorted(D,key=lambda w:-D[w])
def gloss(w):
    for p in ('n','v','a','r'):
        b=wn.morphy(w,p)
        if b:
            s=wn.synsets(b,p)
            if s: return s[0].definition()
    return ''
def base(w):
    return any(l.name()==w for s in wn.synsets(w) for l in s.lemmas())
def lev_pick(ms):
    c=[w for w in ms if base(w) and len(w)<=14]
    c.sort(key=lambda w:(D[w],-len(wn.synsets(w)[0].definition()),w))
    return c[0] if c else ms[-1]
out=[]
def add(q,rx,excl=(),fam='',mn=200,mx=100000):
    r=re.compile(rx)
    ms=[w for w in W if r.search(w) and w not in excl]
    if len(ms)<mn or len(ms)>mx: return 0
    l=lev_pick(ms)
    out.append(dict(q=q,x=rx,n=len(ms),l=l,f=gloss(l),fam=fam,top=ms[:5]))
    return len(ms)
# starts with
for p in "un re over out under pre dis mis inter trans sub super anti auto tele micro photo hyper counter fore back up down water sun fire head hand foot book bio geo hydro multi non semi poly mono para extra ultra mega neo pro post con com en be qu ph wh sch str spr thr chr psy sw tw kn sl sn sm gr gl bl br cl cr dr fl fr pl pr sc sk sp st tr ch sh th ab ac ad af ag al am an ap ar as at au bi bo bu ca ce co cu da de di do du ea ec ed el em ep eq er ev ex fa fe fi fo fu ga ge gi go gu ha he hi ho hu id il im ir is ja jo ju ka ki la le li lo lu ma me mi mo mu na ne no nu ob oc of om op or pa pe pi po pu ra ri ro ru sa se si so sy ta te ti to tu um va ve vi vo wa we wi wo ya yo ze zo".split():
    add(f'Name a word that starts with "{p}"', f'^{p}(?=..)', (p,), 'start')
for s in "ology ness ful less ism ist tion sion able ible ship hood ward wise ize ous ic ical ette let ling ish ery ary ory ment ance ence ity ate ify cide graph phone scope meter ster ock oon ax ox ix ine ure age ant ent dom ism ive ade ose ude ack ick ock uck ash ish ump ing ight ought y ly ology oid ia itis osis gram cracy crat logy man men ball board work land wood stone light water house time berry fish bird fly worm bug".split():
    add(f'Name a word that ends with "-{s}"', f'(?<=..){s}$', (s,), 'end')
for c in "zz qu x j kk ght tch dge ough augh eau ae oo ee ll ss tt ff pp mm nn rr cc gg dd bb aa ii uu yy wk xc pt mn ps gn".split():
    add(f'Name a word containing "{c}"', c, (), 'contain')
for h in "cat dog ant bee owl rat cow pig hen ape emu eel yak elk gnu ram asp bat cod ass car man ten one pen pin tin ink ear arm leg eye toe lip hip rib war sun sea sky air ice age art end old new red tan gem tea pie pea nut egg ham bun jam oat rye fig cab bus van ark oar mat rug cup pot pan lid map net web log tie hat cap bow saw axe gun".split():
    add(f'Name a word with "{h}" hidden inside it', f'^(?=.*{h})(?!{h}$)', (h,), 'hide')
json.dump(out,open('wp_regex.json','w'))
import collections
print(len(out), collections.Counter(o['fam'] for o in out))
for o in out[::25]: print(o['q'],o['n'],o['l'],'|',o['f'][:60],o['top'])
