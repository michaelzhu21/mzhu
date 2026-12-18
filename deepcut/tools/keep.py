import re
SCRAP_CITY = ['Argentina', 'Belgium', 'Colombia', 'Indonesia', 'Malaysia', 'the Philippines', 'Poland', 'Turkey', 'Venezuela', 'Austria',
              'Sweden', 'Portugal', 'the Czech Republic', 'Romania', 'Chile', 'Peru', 'Hungary', 'Greece', 'Finland', 'New Zealand', 'Guatemala', 'Kazakhstan', 'Maryland']
def yr(q):
    m = re.search(r'\b(19|20)\d\d\b', q); return int(m.group()) if m else None
def keep(q):
    y = yr(q)
    if q.startswith('Name an American movie released in') and y < 1990: return False
    if q in ('Name a silent film', 'Name a film noir', 'Name a documentary', 'Name a book first published between 2014 and 2015', 'Name a book first published between 2016 and 2017'): return False
    if q.startswith('Name a song that first hit the Billboard Hot 100 in') and y < 1990: return False
    if q.startswith('Name an artist who debuted a song on the Hot 100 in') and y < 2000: return False
    if 'MLB player' in q: return False
    if q.startswith('Name a player who played for the'): return False  # single-team rosters: replaced by multi-sport city prompts
    m = re.match(r'Name a city (?:or town )?in (.+)$', q)
    if m and m.group(1) in SCRAP_CITY: return False
    if re.match(r'Name a word containing "(uu|ii|yy|wk)"', q): return False
    return True
