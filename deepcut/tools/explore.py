import re, json, warnings
warnings.filterwarnings('ignore')
from nltk.corpus import wordnet as wn
from wordfreq import zipf_frequency as zf
BAD=re.compile(r'\b(genus|family|order|class|phylum|subclass|suborder|subfamily|superfamily|division|tribe|subgenus|kingdom)\b',re.I)
cache={}
def z(w):
    if w not in cache: cache[w]=zf(w,'en')
    return cache[w]
def good(name):
    s=name.replace('_',' ')
    if BAD.search(s): return None
    if len(s.split())>4 or len(s)>32: return None
    t=s.split()
    if len(t)>=2 and t[0][:1].isupper() and t[1][:1].islower() and t[1].isalpha() and z(t[1])<2.5: return None  # binomial
    if re.search(r'[^A-Za-z0-9 \'\-\.]',s): return None
    return s
def members(syn, inst=True):
    out={}
    seen=set(); stack=[syn]
    while stack:
        x=stack.pop()
        for h in x.hyponyms()+(x.instance_hyponyms() if inst else []):
            if h in seen: continue
            seen.add(h); stack.append(h)
            for l in h.lemmas():
                g=good(l.name())
                if g and g.lower() not in out: out[g.lower()]=g
    return out
if __name__=='__main__':
    res=[]
    for s in wn.all_synsets('n'):
        n=len(list(s.closure(lambda x:x.hyponyms()+x.instance_hyponyms())))
        if n<150 or n>6000: continue
        m=members(s)
        known=[v for v in m.values() if z(v)>0]
        if len(known)>=200:
            top=sorted(known,key=lambda v:-z(v))[:8]
            res.append((s.name(),len(m),len(known),s.definition()[:60],top))
    json.dump(res,open('cands.json','w'))
    print(len(res))
