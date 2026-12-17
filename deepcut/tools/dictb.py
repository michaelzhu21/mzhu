import re,warnings,json;warnings.filterwarnings('ignore')
from nltk.corpus import wordnet as wn
from wordfreq import iter_wordlist, zipf_frequency as zf
BLOCK=set("""nigger nigga niggers niggas faggot faggots fag fags dyke dykes kike kikes spic spics chink chinks gook gooks wetback wetbacks raghead towelhead tranny trannies retard retards retarded coon coons darkie darky jigaboo spook paki pakis gyp gypped gyppo cunt cunts twat whore whores slut sluts cocksucker motherfucker fuck fucks fucked fucker fucking shit shits bitch bitches bastard bastards dick dicks cock cocks pussy pussies penis vagina rape raped rapist rapists wank wanker jizz cum dildo anal anus porn porno nazi negro negroes mulatto halfbreed squaw redskin redskins injun beaner beaners kraut krauts jap japs wop wops dago dagos polack honky honkies cracker crackers hymie shylock gringo coolie""".split())
def ok(w):
    if not re.fullmatch(r'[a-z]{3,}',w) or w in BLOCK: return False
    for p in ('n','v','a','r'):
        b=wn.morphy(w,p)
        if b and wn.synsets(b,p): return True
    return False
words={}
for w in iter_wordlist('en','large'):
    f=zf(w,'en')
    if f<1.2: break
    if ok(w): words[w]=round(f,1)
json.dump(words,open('dict.json','w'))
print(len(words), sum(len(w)+1 for w in words))
