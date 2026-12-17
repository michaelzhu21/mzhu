import re,json
from wordplay import D,W,gloss,base,lev_pick
out=[]
for n in (4,5,6,7):
    for L in 'abcdefghijklmnoprstuvwy':
        rx=f'^{L}[a-z]{{{n-1}}}$'
        r=re.compile(rx)
        ms=[w for w in W if r.match(w)]
        if len(ms)>=200:
            l=lev_pick(ms)
            out.append(dict(q=f'Name a {n}-letter word starting with {L.upper()}',x=rx,n=len(ms),l=l,f=gloss(l),fam='nlet',top=ms[:5]))
json.dump(out,open('wp_nlet.json','w'))
print(len(out))
for o in out[::8]: print(o['q'],o['n'],o['l'],o['f'][:50])
