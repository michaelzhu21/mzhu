import json,warnings,collections;warnings.filterwarnings('ignore')
from nltk.corpus import cmudict
from wordplay import D,W,gloss,base,lev_pick
P=cmudict.dict()
def rkey(pr):
    for i in range(len(pr)-1,-1,-1):
        if pr[i][-1] in '12': return ' '.join([pr[i][:-1]]+pr[i+1:])
    return None
keys=collections.defaultdict(set)
for w in W:
    for pr in P.get(w,[])[:1]:
        k=rkey(pr)
        if k: keys[k].add(w)
T="day bee light go ring true sky more air ear all ill ate cake bed fine bone cold sun man star king game rain dream sweet sleep tree old fall told bay meet dot sit hot top drop shop stop pick tick mill fill nation motion mission tension right night sight bright hand land band stand end friend send blend fun one done run gun town down crown round sound found ground mound cat hat bat rat way say play stay may pay show slow snow flow grow throw blue new two shoe cool school pool rule fool tool wise eyes size prize rise lie tie pie high try fly cry dry why line mine nine pine sign shine time rhyme crime climb lime chime ice nice rice dice mice price spice twice slice code road load toad goal hole pole role soul whole roll bowl stole cone phone stone tone zone own known grown shown blown thrown gold hold mold sold bold fold scold".split()
seen=set();out=[]
for t in T:
    pr=P.get(t)
    if not pr: continue
    k=rkey(pr[0])
    if k in seen: continue
    seen.add(k)
    ms=[w for w in W if w in keys[k] and w!=t]
    if len(ms)<200: continue
    l=lev_pick(ms)
    out.append(dict(q=f'Name a word that rhymes with "{t}"',a=ms,n=len(ms),l=l,f=gloss(l),fam='rhyme'))
json.dump(out,open('wp_rhyme.json','w'))
print(len(out));[print(o['q'],o['n'],o['l'],o['a'][:6]) for o in out]
