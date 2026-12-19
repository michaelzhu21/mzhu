"""Re-rank every prompt's answers from most widely known to most obscure.

Each answer gets a score: how often its name shows up in everyday English
(wordfreq's Zipf scale), plus a prior from the tier it already sat in, which
carries the old hand curation and source rankings (chart runs, populations,
name counts). How much each counts depends on the kind of prompt:

  freq   things and words (animals, foods, tools, sports terms...): word
         frequency leads, the old tier breaks near-ties
  names  people, athletes, artists: word frequency of the full name leads,
         the old order counts a bit more
  place  countries, states, capitals: the old order counts more, because
         names like Chad, Jordan and Georgia are also common words
  keep   songs, movies, books, baby names, city lists: titles and town names
         are full of everyday words, so the source order (chart runs, vote
         counts, name counts, population) stays and only the hand picks move

After scoring, tools/picks.json puts hand-picked UCF answers on top, then the
list is cut back into tiers of the same sizes as before (UCF capped at 5).

Usage: python3 rerank.py ../data.json picks.json [report.txt]
"""
import json
import re
import sys
import unicodedata

from wordfreq import zipf_frequency

STOP = {'the', 'a', 'an', 'of', 'and'}


def fold(s):
    return ''.join(c for c in unicodedata.normalize('NFD', s) if not unicodedata.combining(c)).lower().strip()


def zname(name):
    """Zipf frequency of a name; every extra word costs 1, since wordfreq
    scores a phrase by its rarest word and so overrates two common words."""
    s = re.sub(r'\([^)]*\)', ' ', name)
    toks = [t for t in re.findall(r"[a-z0-9']+", fold(s)) if t not in STOP]
    if not toks:
        return 0.0
    z = zipf_frequency(' '.join(toks), 'en')
    return max(0.0, z - (len(toks) - 1)) if z else 0.0


COMMON = set()  # everyday English words, from the game's dictionary


def zentry(e, ti):
    ns = e.split('/')
    z = max([zname(ns[0])] + [zname(n) - 0.6 for n in ns[1:]])
    if ti == 3 and zname(ns[0]) >= 4.0:
        # a common word or place that sat in Duke: its frequency comes from another
        # sense ("Round" as a cut of meat, "Omaha" the racehorse), so it isn't fame here
        z = min(z, 2.5)
    if ti > 0 and fold(ns[0]) in COMMON:
        # likewise an everyday word outside UCF ("Fool", "Tablet" as desserts)
        z = min(z, 3.0)
    if ns[0][:1].islower():
        # lowercase entries came from WordNet's long tail, not the hand-made lists,
        # and their words are usually common for other reasons ("water dog")
        z = min(z, 3.0) - 1.2
    if ti > 0 and z >= 5.0:
        # an everyday word ("Set", "Real", "Second") is common for other reasons
        z = 3.5
    return min(z, 4.2)


def mode(p, n):
    q, k = p['q'], p['k']
    if re.search(r"boy's name|girl's name", q):
        return 'keep'
    if k == 'places':
        if re.search(r'\bcity\b|\btown\b', q) and 'capital city' not in q and 'state capital' not in q:
            return 'keep'
        return 'keep' if n > 1500 else 'place'
    if k == 'pop':
        if re.search(r'\bartist\b', q) and 'top-40 hit' not in q:
            return 'names'
        if q in ('Name a music genre', 'Name a musical instrument', 'Name a superhero', 'Name a Pokémon'):
            return 'freq'
        return 'keep'
    if k == 'people' or (k == 'sports' and re.search(r'player|athlete|Hall of Famer|quarterback', q)):
        return 'names'
    return 'freq'


# each tier step is worth this much word frequency: an answer moves up a tier
# only when it is clearly better known than the ones there
PRIOR = {'freq': 4.8, 'place': 7.2}
TIER_PRIOR = [0.75, 0.5, 0.25, 0.0]


def main(path, picks_path, report=None):
    D = json.load(open(path))
    COMMON.update(' '.join(D[0]['dict'][:2]).split())
    picks = json.load(open(picks_path))
    down = picks.pop('_down', {})
    out = []
    used = set()
    for p in D[1:]:
        if 't' not in p:
            continue
        tiers = [s.split('|') if s else [] for s in p['t']]
        flat = [(e, ti, i / max(1, len(tiers[ti]))) for ti in range(4) for i, e in enumerate(tiers[ti])]
        n = len(flat)
        m = mode(p, n)
        if m in ('keep', 'names'):
            order = [e for e, _, _ in flat]
        else:
            w = PRIOR[m]
            # prior: the old tier, and a little for the place within it
            sc = {e: zentry(e, ti) + w * (TIER_PRIOR[ti] - 0.05 * pos) for e, ti, pos in flat}
            order = sorted(sc, key=lambda e: -sc[e])
        dn = {fold(x) for x in down.get(p['q'], [])}
        if dn:
            used.add(p['q'])
            order = [e for e in order if fold(e.split('/')[0]) not in dn] + [e for e in order if fold(e.split('/')[0]) in dn]
        pk = picks.get(p['q'])
        if pk:
            used.add(p['q'])
            idx = {}
            for e in order:
                for nm in e.split('/'):
                    idx.setdefault(fold(nm), e)
            top = []
            for full in pk:
                nm = full.split('/')[0]
                e = idx.get(fold(nm))
                if e is None:
                    # the key may hold the full chart title: "Stay (I Missed You) (From ...)"
                    f = fold(nm)
                    e = next((x for x in order if fold(x.split('/')[0]).startswith((f + ' (', f + '-'))), None)
                if e is None:
                    # a famous answer the key was missing
                    print(f'added: {p["q"]!r}: {full!r}')
                    e = full
                if e not in top:
                    top.append(e)
            order = top + [e for e in order if e not in top]
            u = max(len(top), min(5, n))
        else:
            u = min(5, len(tiers[0])) if len(tiers[0]) else 0
        if m in ('keep', 'names') and not pk:
            sizes = [u, len(tiers[1]) + len(tiers[0]) - u, len(tiers[2])]
        else:
            # tiers in proportion to the list: 5 UCF, then about 6% FSU and 14% UF
            c = lambda v, a, b: min(max(a, round(n * v)), b)
            if not pk:
                u = 5 if n >= 15 else max(1, round(n / 3))
            sizes = [u, c(.06, 5, 50), c(.14, 8, 100)]
        new, i = [], 0
        for s in sizes:
            new.append(order[i:i + s])
            i += s
        new.append(order[i:])
        p['t'] = ['|'.join(x) for x in new] + ['']
        p['n'] = sum(map(len, new)) + 1
        out.append(f"{m:5} {p['q']}\n  UCF: {' | '.join(e.split('/')[0] for e in new[0])}\n  FSU: {' | '.join(e.split('/')[0] for e in new[1][:12])}\n  UF:  {' | '.join(e.split('/')[0] for e in new[2][:8])}")
    missing = (set(picks) | set(down)) - used
    if missing:
        raise SystemExit(f'picks for unknown prompts: {sorted(missing)}')
    with open(path, 'w') as f:
        f.write('[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in D) + '\n]')
    if report:
        open(report, 'w').write('\n'.join(out) + '\n')


if __name__ == '__main__':
    main(*sys.argv[1:])
