"""Reshape every prompt's tiers in data.json.

Princeton holds exactly one answer (the prompt's `l`); everything else that
was Princeton moves down to Duke. UCF keeps only the most obvious answers
(the first UCF_KEEP of the list, which is ordered most-known first); the rest
move to the front of FSU.

Word prompts (`x`) get `u`: their UCF words, the most frequent dictionary
words that fit the rule. The page ranks every other word from the dictionary
tiers, with dictionary Princeton words counted as Duke.

Usage: python3 tiers.py ../data.json
"""
import json
import re
import sys

from wordfreq import zipf_frequency as zf

UCF_KEEP = 5
WORD_MIN = 3  # word prompts top UCF up to this from the next dictionary tier

# answers that sit in the wrong prompt (wrong year or decade)
WRONG = {
    'Name a movie released in the 1980s': {'Good Will Hunting'},
    'Name an American movie released in 1996': {'Titanic'},
}


def names(e):
    return {n.lower() for n in e.split('/')}


def main(path):
    D = json.load(open(path))
    meta, P = D[0], D[1:]
    dict_tiers = [s.split(' ') for s in meta['dict']]
    moved = dup = 0
    for p in P:
        if 't' in p:
            t = [s.split('|') if s else [] for s in p['t']]
            bad = WRONG.get(p['q'], set())
            L = names(p['l'])
            for i in range(5):
                keep = []
                for e in t[i]:
                    if e.split('/')[0] in bad:
                        continue
                    if names(e) & L:  # the Princeton answer appears only once
                        dup += 1
                        continue
                    keep.append(e)
                t[i] = keep
            moved += len(t[4])
            t[3] += t[4]
            t[4] = []
            t[1] = t[0][UCF_KEEP:] + t[1]
            t[0] = t[0][:UCF_KEEP]
            p['t'] = ['|'.join(x) for x in t]
        elif 'x' in p:
            rx = re.compile(p['x'])
            u = []
            for ti in (0, 1, 2):
                fit = sorted((w for w in dict_tiers[ti] if rx.search(w) and w != p['l']),
                             key=lambda w: -zf(w, 'en'))
                u += fit[:UCF_KEEP - len(u)]
                if len(u) >= WORD_MIN:
                    break
            p['u'] = ' '.join(u)
    with open(path, 'w') as f:
        f.write('[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in D) + '\n]')
    print(f'moved {moved} Princeton answers to Duke; dropped {dup} copies of the Princeton answer')


if __name__ == '__main__':
    main(sys.argv[1])
