import re,json
from wordplay import D,W,gloss,base,lev_pick
out=[]
def add(q,rx,fam,mn=200,excl=()):
    r=re.compile(rx)
    ms=[w for w in W if r.search(w) and w not in excl]
    if len(ms)<mn: print('SKIP',q,len(ms)); return
    l=lev_pick(ms)
    out.append(dict(q=q,x=rx,n=len(ms),l=l,f=gloss(l),fam=fam,top=ms[:5]))
add('Name a word whose letters are in alphabetical order (like "almost")','^(?=.{4})a*b*c*d*e*f*g*h*i*j*k*l*m*n*o*p*q*r*s*t*u*v*w*x*y*z*$','fun')
add('Name a word that starts and ends with the same letter','^(.)(?=.{2}).*\\1$','fun')
add('Name a word with two different double letters (like "balloon")','(.)\\1.*(?!\\1)(.)\\2','fun')
add('Name a word with three vowels in a row','[aeiou]{3}','fun')
add('Name a word with four consonants in a row','[bcdfghjklmnpqrstvwxz]{4}','fun')
add('Name a word that contains all five vowels','^(?=.*a)(?=.*e)(?=.*i)(?=.*o)(?=.*u)','fun')
add('Name a word with 13 or more letters','^.{13,}$','fun')
add('Name a word typed using only the top row of a keyboard (QWERTYUIOP)','^[qwertyuiop]{4,}$','fun')
add('Name a word that starts and ends with a vowel','^[aeiou](?=.{2}).*[aeiou]$','fun')
add('Name a word with no vowels except Y','^[b-df-hj-np-tv-z]*y[b-df-hj-np-tv-z]*y?[b-df-hj-np-tv-z]*$','fun',mn=60)
for v in 'aeiou':
    other=''.join(x for x in 'aeiou' if x!=v)
    add(f'Name a word whose only vowel is "{v.upper()}" (used at least twice)',f'^(?=(?:.*{v}){{2}})[^{other}]+$','fun')
add('Name a word with a Z and an X in it','^(?=.*z)(?=.*x)','fun',mn=10)
add('Name a word containing a double Z, double O or double E... no wait, any double letter at the very start? ','^(.)\\1','fun',mn=999999)
add('Name a word with the same letter three times (like "banana")','(.)(?:.*\\1){2}','fun')
add('Name a word that is spelled with only letters from A to M','^[a-m]{5,}$','fun')
add('Name a word that is spelled with only letters from N to Z','^[n-z]{4,}$','fun')
add('Name a word that ends with a double letter','(.)\\1$','fun')
add('Name a word with a silent K at the start','^kn','fun',mn=50)
for a,b in [('s','y'),('c','y'),('p','y'),('b','y'),('m','y'),('f','y'),('d','y'),('s','s'),('c','e'),('p','e'),('s','e'),('r','e'),('d','e'),('b','e'),('t','e'),('s','t'),('c','t'),('p','t'),('s','r'),('p','r'),('c','r'),('d','r'),('s','d'),('c','d'),('s','l'),('c','l'),('b','l'),('m','e'),('g','e'),('h','y'),('t','y'),('w','y'),('b','t'),('f','t'),('a','e'),('i','e'),('e','y'),('o','e'),('u','y'),('a','y')]:
    add(f'Name a word that starts with {a.upper()} and ends with {b.upper()}',f'^{a}(?=.{{2}}).*{b}$','se')
json.dump(out,open('wp_fun.json','w'))
print(len(out))
for o in out: print(o['n'],o['q'][:60],'L=',o['l'],o['top'][:3])
