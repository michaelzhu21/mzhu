"""Rebuild every city/town prompt in data.json from GeoNames cities500
(every populated place with 500+ people, plus admin seats), uncapped.

Sources: geonamescache's bundled cities500 (English names, populations) merged with
the cities500.txt dump in the npm package cities-500-structured (feature codes, local spellings).
Usage: python3 cities500.py path/to/cities500.txt path/to/data.json
"""
import sys, json, re, collections
import geonamescache
from build import tier_ranked, nkey, clean

SKIP = {'PPLH', 'PPLQ', 'PPLW', 'PPLCH', ''}  # historical, abandoned, destroyed (big real-named neighbourhoods are kept below)

g = geonamescache.GeonamesCache()
CN = {k: (v['name'], v['continentcode']) for k, v in g.get_countries().items()}
US = {v['code']: v['name'] for v in g.get_us_states().values()}
THE = {'United States': 'the United States', 'United Kingdom': 'the United Kingdom', 'Netherlands': 'the Netherlands', 'The Netherlands': 'the Netherlands'}


JUNK = re.compile(r'\d|^(sector|circoscrizione|circoiscrizione|district|rayon|kreis|arrondissement|quartier|ward|zone|block)\b|\b(district|rayon|arrondissement|ward|sector)$', re.I)
INST = re.compile(r'\b(university|campus|station|hospital|healthcare|medical|airport|air base|naval|college|school|prison|barracks|camp|mall|business district|city cent(re|er)|downtown|cbd)\b', re.I)
BLDG = re.compile(r'\b(town offices|courthouse annex|municipal building|municipality government|government house|headquarters|building|complex)\b|^(annex|center|centre|court|airport|university)$', re.I)
PAREN = re.compile(r'\s*\([^)]*\)\s*')


def load(path):
    """Union of geonamescache's cities500 (newer, English names) and the npm cities500 dump
    (feature codes, local spellings). Keyed by GeoNames id."""
    dump = {}
    for line in open(path, encoding='utf-8'):
        f = line.rstrip('\n').split('\t')
        if len(f) < 15 or f[6] != 'P': continue
        dump[f[0]] = dict(name=f[1], ascii=f[2], cc=f[8], a1=f[10], pop=int(f[14] or 0), fc=f[7])
    gcc = {str(k): v for k, v in geonamescache.GeonamesCache(min_city_population=500).get_cities().items()}
    out = []
    for gid in sorted(set(dump) | set(gcc), key=int):
        d, c = dump.get(gid), gcc.get(gid)
        fc = d['fc'] if d else None
        name = c['name'] if c else d['name']
        pop = c['population'] if c else d['pop']
        rec = dict(name=name, alts=[x for x in ((d['name'], d['ascii']) if d else ()) if x and x != name],
                   cc=c['countrycode'] if c else d['cc'], a1=c['admin1code'] if c else d['a1'], pop=pop, fc=fc)
        if fc in SKIP: continue
        base = PAREN.sub(' ', name).strip()
        if base != name: rec['alts'].append(base)          # "Halle (Saale)" also answers to "Halle"
        if JUNK.search(base) and (fc in ('PPLX', None) or not rec['alts']): continue
        if INST.search(base) and fc in ('PPLX', None): continue
        if BLDG.search(base): continue      # "Tufts University", "Kendall Square Station"...
        out.append(rec)
    return out


def fact_for(c, where):
    p = c['pop']
    if p >= 100_000: return f"A city of about {p:,} people{where(c)}."
    if p >= 5_000: return f"A town of about {p:,} people{where(c)}."
    return f"A tiny place of about {p:,} people{where(c)}. As deep as this map goes."


# Well-known old / foreign names: 'country:alt|alt', attached to the biggest place with that name in that country.
EXO = {
    'Mumbai': 'IN:Bombay', 'Chennai': 'IN:Madras', 'Kolkata': 'IN:Calcutta', 'Bengaluru': 'IN:Bangalore', 'Pune': 'IN:Poona',
    'Mysuru': 'IN:Mysore', 'Gurugram': 'IN:Gurgaon', 'Prayagraj': 'IN:Allahabad', 'Varanasi': 'IN:Benares|Banaras', 'Thiruvananthapuram': 'IN:Trivandrum',
    'Kochi': 'IN:Cochin', 'Vadodara': 'IN:Baroda', 'Beijing': 'CN:Peking', 'Guangzhou': 'CN:Canton', 'Nanjing': 'CN:Nanking', 'Chongqing': 'CN:Chungking',
    'Ho Chi Minh City': 'VN:Saigon', 'Yangon': 'MM:Rangoon', 'Istanbul': 'TR:Constantinople', 'Saint Petersburg': 'RU:Leningrad|Sankt-Peterburg|St Petersburg',
    'Volgograd': 'RU:Stalingrad', 'Kyiv': 'UA:Kiev', 'Odesa': 'UA:Odessa', 'Kharkiv': 'UA:Kharkov', 'Lviv': 'UA:Lvov|Lemberg', 'Moscow': 'RU:Moskva',
    'Geneva': 'CH:Genf|Geneve|Ginevra', 'Munich': 'DE:Muenchen|München', 'Cologne': 'DE:Köln|Koeln', 'Vienna': 'AT:Wien', 'Prague': 'CZ:Praha',
    'Warsaw': 'PL:Warszawa', 'Rome': 'IT:Roma', 'Milan': 'IT:Milano', 'Naples': 'IT:Napoli', 'Turin': 'IT:Torino', 'Florence': 'IT:Firenze',
    'Venice': 'IT:Venezia', 'Genoa': 'IT:Genova', 'Lisbon': 'PT:Lisboa', 'Brussels': 'BE:Bruxelles|Brussel', 'The Hague': 'NL:Den Haag',
    'Athens': 'GR:Athina', 'Bucharest': 'RO:Bucuresti', 'Belgrade': 'RS:Beograd', 'Copenhagen': 'DK:København|Kobenhavn', 'Seville': 'ES:Sevilla',
    'New York City': 'US:NYC|New York', 'Gqeberha': 'ZA:Port Elizabeth', 'Kinshasa': 'CD:Leopoldville', 'Jakarta': 'ID:Batavia',
    'Chattogram': 'BD:Chittagong', 'Almaty': 'KZ:Alma-Ata', 'Nur-Sultan': 'KZ:Astana', 'Astana': 'KZ:Nur-Sultan', 'Busan': 'KR:Pusan', 'Kraków': 'PL:Cracow',
    'Gdańsk': 'PL:Danzig', 'Wrocław': 'PL:Breslau', 'Kaliningrad': 'RU:Königsberg|Konigsberg', 'Bratislava': 'SK:Pressburg', 'Ljubljana': 'SI:Laibach',
}


def prompt(q, lst, where):
    seen = set(); it = []
    for c in sorted(lst, key=lambda c: -c['pop']):
        nm = clean(c['name']); k = nkey(nm)
        if not k or k in seen: continue
        seen.add(k)
        # sorted by population and deduped by name, so this is the biggest place with this name
        cc, _, ex = EXO.get(c['name'], '').partition(':')
        exo = ex.split('|') if cc == c['cc'] else []
        for a in c['alts'] + exo:
            a = clean(a); ak = nkey(a)
            if a and ak and ak not in seen: seen.add(ak); nm += '/' + a
        it.append((c['pop'], nm, c))
    # the Venki is the smallest place with a believable population (GeoNames has a few 0s and 1s);
    # unknowns sit in the Abyss
    known = [x for x in it if x[0] >= 100] or it
    lev = known[-1]; it.remove(lev)
    c = lev[2]
    fact = fact_for(c, where)
    return dict(t=['|'.join(x) for x in tier_ranked([(s, e) for s, e, _ in it])], l=lev[1], f=fact, n=len(it) + 1)


def where_country(c):
    nm = CN.get(c['cc'], (c['cc'],))[0]
    return f" in {THE.get(nm, nm)}"


def lists_for(C, qs):
    """the places behind each city prompt: {question: (places, where-text function)}"""
    by_cc = collections.defaultdict(list)
    for c in C: by_cc[c['cc']].append(c)
    cont = lambda code: [c for c in C if CN.get(c['cc'], ('', ''))[1] == code]
    ccs = lambda s: [c for c in C if c['cc'] in s.split()]
    country, here = where_country, (lambda c: '')
    name2cc = {}
    for k, (nm, _) in CN.items(): name2cc[THE.get(nm, nm)] = k
    name2cc['the Netherlands'] = 'NL'
    R = {
        'Name a city with more than a million people': lambda: ([c for c in C if c['pop'] >= 1_000_000], country),
        'Name a city with between 100,000 and 1 million people': lambda: ([c for c in C if 100_000 <= c['pop'] < 1_000_000], country),
        'Name a city in Europe': lambda: (cont('EU'), country),
        'Name a city in South America': lambda: (cont('SA'), country),
        'Name a city in Australia or Oceania': lambda: (cont('OC'), country),
        'Name a city in Africa': lambda: (cont('AF'), country),
        'Name a city in Asia': lambda: (cont('AS'), country),
        'Name a city in Central America or the Caribbean': lambda: (ccs('GT BZ SV HN NI CR PA CU JM HT DO PR BS TT BB'), country),
        'Name a city in Scandinavia or Finland': lambda: (ccs('SE NO DK FI IS'), country),
        'Name a city in Eastern Europe': lambda: (ccs('PL CZ SK HU RO BG UA BY MD RS HR BA SI LT LV EE'), country),
        'Name a city in Southeast Asia': lambda: (ccs('TH VN PH ID MY SG KH LA MM BN'), country),
        'Name a city in the Middle East': lambda: (ccs('AE SA IL IQ IR JO LB SY TR QA KW OM BH YE EG'), country),
        'Name a city or town in Switzerland': lambda: (by_cc['CH'], here),
        'Name a city or town anywhere in the world': lambda: (C, country),
        'Name a state, province or regional capital anywhere in the world': lambda: ([c for c in C if c['fc'] == 'PPLA'], country),
    }
    out = {}
    for q in qs:
        if q in R: out[q] = R[q]()
        elif q.startswith('Name a city in ') and q[15:] in name2cc: out[q] = (by_cc[name2cc[q[15:]]], here)
        elif q.startswith('Name a city or town in ') and q[23:] in US.values():
            st = [k for k, v in US.items() if v == q[23:]][0]; out[q] = ([c for c in by_cc['US'] if c['a1'] == st], here)
    return out


NEW = ['Name a city or town anywhere in the world', 'Name a state, province or regional capital anywhere in the world']


def main(src, data_path):
    C = load(src)
    D = json.load(open(data_path))
    done = []
    have = {p.get('q'): p for p in D[1:]}
    for q in NEW:
        if q not in have:
            have[q] = dict(q=q, k='places', e=0); D.append(have[q])
    for q, (lst, w) in lists_for(C, [p.get('q', '') for p in D[1:]]).items():
        p = have[q]; old = p.get('n', 0); p.update(prompt(q, lst, w)); done.append((q, old, p['n']))
    for q, a, b in done: print(f'{a:>6} -> {b:>6}  {q}')
    print(len(done), 'prompts,', sum(b for *_, b in done), 'answers')
    with open(data_path, 'w') as f:
        f.write('[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in D) + '\n]')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
