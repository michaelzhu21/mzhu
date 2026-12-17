from sources import *
import json
mp=music_prompts(); np_=names_prompts(); mv=movie_prompts(); pk=pokemon_prompt()
print('music',len(mp),'names',len(np_),'movies',len(mv),'poke',len(pk))
for p in mp[::15]+np_[::6]+mv+pk: print(p['n'],p['q'],'| L=',p['l'],'|',p['f'][:80], '| S=',p['t'][0][:5])
json.dump(dict(music=mp,names=np_,movies=mv,poke=pk),open('src.json','w'))
