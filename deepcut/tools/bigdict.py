"""Grow the shared word dictionary behind the word prompts.

Dictionary.com and Merriam-Webster don't publish their word lists, so this merges the
biggest open lists that track them:
  - Webster's Second New International Dictionary (Merriam-Webster, 1934, public domain): `web2`
  - ENABLE, the public-domain Scrabble list: `enable1.txt`
  - SCOWL up to size 70, American + common English spellings: the npm package wordlist-english
  - MODERN below: recent additions to Merriam-Webster and Dictionary.com that the older lists lack
New words are tiered by everyday frequency (wordfreq), like the old ones, so obscure
dictionary words land in the Abyss. Every word prompt's answer count is recomputed.

Webster's 1934 also keeps old spellings that read as typos today ("untill", "begining"). Given
codespell's misspelling list, those words leave the dictionary and go into meta['fix'], which
the game uses to autocorrect them to the modern spelling.

usage: python3 bigdict.py ../data.json web2 enable1.txt wordlist-english/package [codespell dictionary.txt]
"""
import glob, json, re, sys
from wordfreq import zipf_frequency as zf

# slurs and the like from dictb.py's BLOCK (dictb rebuilds dict.json when imported, so read it as text)
BLOCK = set(re.search(r'BLOCK=set\("""(.*?)"""', open(__file__.replace('bigdict.py', 'dictb.py')).read(), re.S).group(1).split())

ZT = [5.0, 4.3, 3.6, 2.8]
MODERN = """rizz rizzed rizzing yeet yeeted yeeting delulu situationship situationships sus simp simps simped simping stan stans stanned
stanning bae cringe cringey cringy cringeworthy bussin cheugy finsta finstas girlboss girlbosses hellscape hellscapes doomscroll doomscrolls
doomscrolled doomscrolling doomsurfing zaddy zaddies petfluencer petfluencers influencer influencers selfie selfies emoji emojis emoticon
emoticons hashtag hashtags vlog vlogs vlogger vloggers vlogging podcast podcasts podcaster podcasters podcasting livestream livestreams
livestreamed livestreaming deepfake deepfakes cryptocurrency cryptocurrencies blockchain blockchains bitcoin bitcoins metaverse
adulting adult hangry mansplain mansplains mansplained mansplaining manspreading photobomb photobombs photobombed photobombing staycation
staycations bromance bromances frenemy frenemies glamping glamper rideshare rideshares ridesharing unfollow unfollows unfollowed unfollowing
unfriend unfriends unfriended unfriending retweet retweets retweeted retweeting textspeak embiggen zhuzh zhuzhed zhuzhing gaslight gaslights
gaslighted gaslighting gaslighter shrinkflation permacrisis ick icks smartphone smartphones binge bingeable bingeing bingewatch
bingewatching rickroll rickrolled rickrolling cosplay cosplays cosplayer cosplayers cosplaying meme memes memed memeing memer
ghosting ghosted ghoster facepalm facepalms facepalmed clickbait clickbaity listicle listicles crowdfund crowdfunded crowdfunding
crowdsource crowdsourced crowdsourcing upcycle upcycled upcycling microaggression microaggressions woke wokeness wokeism
fomo yolo jomo noob noobs newbie newbies troll trolled trolling doxx doxxed doxxing dox doxed doxing sexting sexted
humblebrag humblebrags humblebragging subtweet subtweets twerk twerks twerked twerking vape vapes vaped vaping vaper
emo goth gamer gamers esports streamer streamers spoiler spoilers bingeworthy cancelable fandom fandoms shipper shippers
shipping lewk lewks yass slay slayed slaying periodt bestie besties bff bffs boujee bougie extra lowkey highkey glowup
glowups deadass salty shade thirsty basic snatched savage bop bops banger bangers vibe vibes vibed vibing vibey drip drippy
flex flexed flexing ratio ratioed mid stanning sksksk skibidi gyat aura fanum sigma mewing mogging mog mogged
""".split()


def modern_words(enable, scowl):
    words = set(open(enable).read().split()) | set(MODERN)
    for f in glob.glob(scowl + '/english-words-*.json') + glob.glob(scowl + '/american-words-*.json'):
        words |= set(json.load(open(f)))
    return words


def load(paths):
    web2, enable, scowl = paths
    words = set(open(web2).read().split()) | set(open(enable).read().split())
    for f in glob.glob(scowl + '/english-words-*.json') + glob.glob(scowl + '/american-words-*.json'):
        words |= set(json.load(open(f)))
    words |= set(MODERN)
    out = set()
    for w in words:
        if not re.fullmatch(r'[a-z]{2,}', w): continue  # capitalized entries are proper nouns
        if w in BLOCK or w[:-1] in BLOCK or w[:-2] in BLOCK: continue
        out.add(w)
    return out


# real words or names that codespell flags but that aren't old misspellings of a common word
NOT_TYPOS = {'handel', 'handels', 'pont', 'impot', 'termine', 'hask'}


def old_spellings(codespell, words, modern):
    """{old spelling: modern word} for dictionary words outside the modern lists that codespell calls typos"""
    fix = {}
    for line in open(codespell):
        a, _, b = line.strip().partition('->')
        if ',' in b or not re.fullmatch('[a-z]+', a) or not re.fullmatch('[a-z]+', b): continue
        if a in words and b in words and a not in modern and a not in NOT_TYPOS and zf(b, 'en') - zf(a, 'en') >= 1.5:
            fix[a] = b
    return fix


def tier(w):
    z = zf(w, 'en')
    for i, t in enumerate(ZT):
        if z >= t: return i
    return 4


def main(path, web2, enable, scowl, codespell=None):
    D = json.load(open(path))
    meta = D[0]
    tiers = [t.split(' ') for t in meta['dict']]
    have = {w for t in tiers for w in t} | set(meta.get('fix', {}))
    new = sorted(load((web2, enable, scowl)) - have)
    for w in new: tiers[tier(w)].append(w)
    if codespell:
        fix = old_spellings(codespell, {w for t in tiers for w in t}, modern_words(enable, scowl))
        tiers = [[w for w in t if w not in fix] for t in tiers]
        meta['fix'] = dict(sorted({**meta.get('fix', {}), **fix}.items()))
        print(len(meta['fix']), 'old spellings now autocorrect, e.g.', list(fix.items())[:5])
    meta['dict'] = [' '.join(t) for t in tiers]
    allw = [w for t in tiers for w in t]
    for p in D[1:]:
        if 'x' in p:
            rx = re.compile(p['x'])
            p['n'] = str(sum(1 for w in allw if rx.search(w)))
    print(f'{len(have):,} words before, {len(new):,} added, {len(allw):,} now;', 'tiers', [len(t) for t in tiers])
    with open(path, 'w') as f:
        f.write('[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in D) + '\n]')


if __name__ == '__main__':
    main(*sys.argv[1:])
