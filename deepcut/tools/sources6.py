"""Multi-sport athlete prompts: MLB (Lahman), NBA (Basketball-Reference mirror), NFL (nflverse), plus a curated fame list."""
import csv, json, collections, re
from build import ranked_prompt, clean, nkey
DL, SP = '../dl/', '../sp/'

FAME = [  # S, R, T: famous athletes in any sport
 "Michael Jordan, LeBron James, Tom Brady, Babe Ruth, Serena Williams, Muhammad Ali, Tiger Woods, Usain Bolt, Michael Phelps, Lionel Messi/Messi, Cristiano Ronaldo/Ronaldo/CR7, Kobe Bryant, Wayne Gretzky, Pele, Simone Biles, Stephen Curry/Steph Curry, Shaquille O'Neal/Shaq, Jackie Robinson",
 "Roger Federer, Rafael Nadal, Novak Djokovic, Venus Williams, Peyton Manning, Patrick Mahomes, Aaron Rodgers, Derek Jeter, Mike Tyson, Magic Johnson, Larry Bird, Kareem Abdul-Jabbar, Wilt Chamberlain, Tim Duncan, Kevin Durant, Shohei Ohtani, Aaron Judge, Hank Aaron, Willie Mays, Lou Gehrig, Jerry Rice, Joe Montana, Dan Marino, Jim Brown, Walter Payton, Barry Sanders, Emmitt Smith, Floyd Mayweather, Conor McGregor, Ronda Rousey, Lewis Hamilton, Michael Schumacher, Dale Earnhardt, Jack Nicklaus, Arnold Palmer, Diego Maradona/Maradona, David Beckham, Neymar, Kylian Mbappe/Mbappe, Zinedine Zidane, Sidney Crosby, Alex Ovechkin, Mario Lemieux, Bobby Orr, Jesse Owens, Carl Lewis, Tony Hawk, Shaun White, Caitlin Clark, Giannis Antetokounmpo/Giannis, Nikola Jokic, Luka Doncic, Allen Iverson, Dwyane Wade, Dirk Nowitzki, Bill Russell, Charles Barkley, Travis Kelce, Barry Bonds, Ken Griffey Jr., Pete Rose, Mickey Mantle, Ted Williams, Joe DiMaggio, Deion Sanders, Brett Favre, Drew Brees, John Elway",
 "Hakeem Olajuwon, Scottie Pippen, Dennis Rodman, Josh Allen, Lamar Jackson, Joe Burrow, Odell Beckham Jr., Randy Moss, Lawrence Taylor, Ray Lewis, J.J. Watt, Rob Gronkowski, Eli Manning, Russell Wilson, Cam Newton, Mike Trout, Alex Rodriguez/A-Rod, David Ortiz, Nolan Ryan, Roberto Clemente, Ty Cobb, Cal Ripken Jr., Mariano Rivera, Clayton Kershaw, Mookie Betts, Bryce Harper, Steffi Graf, Andre Agassi, Pete Sampras, Billie Jean King, Martina Navratilova, Maria Sharapova, Naomi Osaka, Coco Gauff, Carlos Alcaraz, Jannik Sinner, John McEnroe, Bjorn Borg, Rory McIlroy, Phil Mickelson, Scottie Scheffler, Annika Sorenstam, Nadia Comaneci, Mary Lou Retton, Gabby Douglas, Katie Ledecky, Mark Spitz, Ryan Lochte, Apolo Ohno, Kristi Yamaguchi, Tonya Harding, Nancy Kerrigan, Michelle Kwan, Evander Holyfield, George Foreman, Joe Frazier, Sugar Ray Leonard, Manny Pacquiao, Canelo Alvarez/Canelo, Jon Jones, Khabib Nurmagomedov/Khabib, Georges St-Pierre, Danica Patrick, Richard Petty, Jeff Gordon, Max Verstappen, Ayrton Senna, Lance Armstrong, Wayne Rooney, Thierry Henry, Ronaldinho, Kaka, Zlatan Ibrahimovic/Zlatan, Erling Haaland/Haaland, Mohamed Salah/Mo Salah, Harry Kane, Steven Gerrard, Andres Iniesta, Xavi, Luka Modric, Robert Lewandowski, Gareth Bale, Ronaldo Nazario/R9, Mia Hamm, Megan Rapinoe, Alex Morgan, Abby Wambach, Sachin Tendulkar, Virat Kohli, Don Bradman, Jonah Lomu, Kelly Slater, Lindsey Vonn, Mikaela Shiffrin, Florence Griffith-Joyner/Flo-Jo, Jackie Joyner-Kersee, Eric Heiden, Bo Jackson, Jim Thorpe, Gordie Howe, Mark Messier, Jaromir Jagr, Connor McDavid, Martin Brodeur, Patrick Roy, Sue Bird, Diana Taurasi, Lisa Leslie, Candace Parker, A'ja Wilson, Brittney Griner, Paige Bueckers, Angel Reese, Victor Wembanyama/Wemby, Anthony Edwards, Jayson Tatum, Ja Morant, Kawhi Leonard, Kyrie Irving, James Harden, Russell Westbrook, Chris Paul, Damian Lillard, Joel Embiid, Paul George, Carmelo Anthony, Vince Carter, Tracy McGrady, Steve Nash, Kevin Garnett, Paul Pierce, Ray Allen, Reggie Miller, Patrick Ewing, Karl Malone, John Stockton, Isiah Thomas, Julius Erving/Dr. J, Jerry West, Oscar Robertson, Elgin Baylor, Yao Ming, Jeremy Lin, Christian McCaffrey, Justin Jefferson, Ja'Marr Chase, Saquon Barkley, Derrick Henry, Tyreek Hill, Davante Adams, Aaron Donald, T.J. Watt, Micah Parsons, Jalen Hurts, C.J. Stroud, Dak Prescott, Michael Vick, Ben Roethlisberger, Philip Rivers, Matthew Stafford, Kurt Warner, Troy Aikman, Steve Young, Terry Bradshaw, Joe Namath, Johnny Unitas, Brian Urlacher, Reggie White, Marshall Faulk, LaDainian Tomlinson, Adrian Peterson, Marshawn Lynch, Calvin Johnson, Larry Fitzgerald, Terrell Owens, Julio Jones, Tony Gonzalez, Troy Polamalu, Ed Reed, Champ Bailey, Charles Woodson, Sammy Sosa, Mark McGwire, Albert Pujols, Miguel Cabrera, Ichiro Suzuki/Ichiro, Randy Johnson, Pedro Martinez, Greg Maddux, Roger Clemens, Justin Verlander, Max Scherzer, Jacob deGrom, Juan Soto, Fernando Tatis Jr., Ronald Acuna Jr., Vladimir Guerrero Jr., Freddie Freeman, Paul Goldschmidt, Jose Altuve, Buster Posey, Chipper Jones, Frank Thomas, Johnny Bench, Yogi Berra, Sandy Koufax, Stan Musial, Reggie Jackson, Rickey Henderson, Tony Gwynn, Satchel Paige, Josh Gibson, Cy Young, Honus Wagner, Walter Johnson"]

def fame():
    F = {}
    for i, s in enumerate(FAME):
        for e in s.split(', '):
            F.setdefault(nkey(e.split('/')[0]), (i, e))
    return F
F = fame()
OTHER = {nkey(x) for x in """Serena Williams|Muhammad Ali|Tiger Woods|Usain Bolt|Michael Phelps|Lionel Messi|Cristiano Ronaldo|Wayne Gretzky|Pele|Simone Biles|Roger Federer|Rafael Nadal|Novak Djokovic|Venus Williams|Mike Tyson|Floyd Mayweather|Conor McGregor|Ronda Rousey|Lewis Hamilton|Michael Schumacher|Dale Earnhardt|Jack Nicklaus|Arnold Palmer|Diego Maradona|David Beckham|Neymar|Kylian Mbappe|Zinedine Zidane|Sidney Crosby|Alex Ovechkin|Mario Lemieux|Bobby Orr|Jesse Owens|Carl Lewis|Tony Hawk|Shaun White|Caitlin Clark|Steffi Graf|Andre Agassi|Pete Sampras|Billie Jean King|Martina Navratilova|Maria Sharapova|Naomi Osaka|Coco Gauff|Carlos Alcaraz|Jannik Sinner|John McEnroe|Bjorn Borg|Rory McIlroy|Phil Mickelson|Scottie Scheffler|Annika Sorenstam|Nadia Comaneci|Mary Lou Retton|Gabby Douglas|Katie Ledecky|Mark Spitz|Ryan Lochte|Apolo Ohno|Kristi Yamaguchi|Tonya Harding|Nancy Kerrigan|Michelle Kwan|Evander Holyfield|George Foreman|Joe Frazier|Sugar Ray Leonard|Manny Pacquiao|Canelo Alvarez|Jon Jones|Khabib Nurmagomedov|Georges St-Pierre|Danica Patrick|Richard Petty|Jeff Gordon|Max Verstappen|Ayrton Senna|Lance Armstrong|Wayne Rooney|Thierry Henry|Ronaldinho|Kaka|Zlatan Ibrahimovic|Erling Haaland|Mohamed Salah|Harry Kane|Steven Gerrard|Andres Iniesta|Xavi|Luka Modric|Robert Lewandowski|Gareth Bale|Ronaldo Nazario|Mia Hamm|Megan Rapinoe|Alex Morgan|Abby Wambach|Sachin Tendulkar|Virat Kohli|Don Bradman|Jonah Lomu|Kelly Slater|Lindsey Vonn|Mikaela Shiffrin|Florence Griffith-Joyner|Jackie Joyner-Kersee|Eric Heiden|Gordie Howe|Mark Messier|Jaromir Jagr|Connor McDavid|Martin Brodeur|Patrick Roy|Sue Bird|Diana Taurasi|Lisa Leslie|Candace Parker|A'ja Wilson|Brittney Griner|Paige Bueckers|Angel Reese""".split('|')}
POS = dict(QB='quarterback', RB='running back', WR='wide receiver', TE='tight end', OT='offensive tackle', T='offensive tackle', G='guard', C='center', OL='offensive lineman',
           DE='defensive end', DT='defensive tackle', NT='nose tackle', DL='defensive lineman', LB='linebacker', OLB='linebacker', ILB='linebacker', MLB='linebacker',
           CB='cornerback', DB='defensive back', S='safety', SAF='safety', FS='safety', SS='safety', K='kicker', P='punter', LS='long snapper', FB='fullback')
def art(w): return ('an ' if w[:1] in 'aeiou' else 'a ') + w

def players():
    P = {}  # nkey -> dict(name, lg, val, pct, debut, fact, tags:set, pos)
    def add(name, lg, val, debut, fact, teams=(), pos=''):
        name = clean(name.replace('*', '').strip()); k = nkey(name)
        if not k: return
        cur = P.get(k)
        if cur and cur['val_raw'] >= val and cur['lg'] == lg: return
        d = dict(name=name, lg=lg, val_raw=val, debut=debut, fact=fact, teams=set(teams), pos=pos)
        if cur and cur['lg'] != lg:  # same name, different league: keep the bigger career, merge nothing
            if cur.get('pct', 0) > 0: pass
        P[(k, lg)] = d
    # MLB
    ppl = {r['playerID']: r for r in csv.DictReader(open(DL + 'People.csv'))}
    g = collections.Counter(); gp = collections.Counter(); tm = collections.defaultdict(set)
    for r in csv.DictReader(open(DL + 'Appearances.csv')):
        n = int(r['G_all'] or 0); g[r['playerID']] += n; gp[r['playerID']] += int(r['G_p'] or 0); tm[r['playerID']].add(r['teamID'])
    hof = {r['playerID'] for r in csv.DictReader(open(SP + 'HallOfFame.csv')) if r['inducted'] == 'Y' and r['category'] == 'Player'}
    for pid, p in ppl.items():
        if not p['nameLast'] or not g[pid]: continue
        dy = int(p['debut'][:4]) if p['debut'][:4].isdigit() else 0
        pos = 'P' if gp[pid] * 2 >= g[pid] else ''
        tags = tm[pid] | ({'HOF'} if pid in hof else set())
        P[(pid, 'MLB')] = dict(name=clean(f"{p['nameFirst']} {p['nameLast']}".strip()), lg='MLB', val_raw=g[pid], debut=dy, teams=tags, pos=pos,
                               fact=f"Played {g[pid]} MLB game{'s' if g[pid] != 1 else ''}" + (f", debuting in {dy}." if dy else '.'))
    # NBA (and ABA/BAA)
    info = {r['player_id']: r for r in csv.DictReader(open(SP + 'Player_Career_Info.csv'))}
    seas = {}; tm = collections.defaultdict(set)
    for r in csv.DictReader(open(SP + 'Player_Totals.csv')):
        key = (r['player_id'], r['season'])
        pts = float(r['pts'] or 0)
        if key not in seas or pts > seas[key]: seas[key] = pts
        if r['lg'] == 'NBA': tm[r['player_id']].add(r['team'])
        if 'PG' in r['pos']: tm[r['player_id']].add('POS:PG')
    pts = collections.Counter(); ns = collections.Counter()
    for (pid, _), v in seas.items(): pts[pid] += v; ns[pid] += 1
    for pid, r in info.items():
        if not pts[pid] and not ns[pid]: continue
        dy = int(r['from']) - 1 if r['from'].isdigit() else 0
        tags = tm[pid] | ({'HOF'} if r['hof'] == 'TRUE' and pts[pid] >= 3000 else set())
        P[(pid, 'NBA')] = dict(name=clean(r['player'].replace('*', '').strip()), lg='NBA', val_raw=pts[pid], debut=dy, teams=tags, pos=r['pos'],
                               fact=f"Scored {int(pts[pid]):,} career points over {ns[pid]} pro basketball season{'s' if ns[pid] != 1 else ''}, starting in {dy}-{str(dy + 1)[2:]}.")
    # NFL (1970s on)
    import glob
    nflt = collections.defaultdict(set)
    for f in glob.glob(SP + 'rosters/r*.csv'):
        for r in csv.DictReader(open(f)):
            if r['gsis_id']: nflt[r['gsis_id']].add(r['team'])
    for r in csv.DictReader(open(SP + 'nfl_players.csv')):
        if not r['display_name'] or not r['rookie_season'].isdigit(): continue
        a, b = int(r['rookie_season']), int(r['last_season'] or r['rookie_season'])
        v = (b - a + 1) + {'1': 4, '2': 2, '3': 1}.get(r['draft_round'], 0)
        P[(r['gsis_id'], 'NFL')] = dict(name=clean(r['display_name']), lg='NFL', val_raw=v, debut=a, teams={r['latest_team']} | nflt[r['gsis_id']], pos=r['position'],
                                       fact=(f"{art(POS.get(r['position'], 'player')).capitalize()} who played in the NFL from {a} to {b}." if b != a else f"Played a single NFL season, in {a}, as {art(POS.get(r['position'], 'player'))}."))
    # within-league percentile
    by = collections.defaultdict(list)
    for k, d in P.items(): by[d['lg']].append(d)
    for lg, ds in by.items():
        ds.sort(key=lambda d: d['val_raw'])
        for i, d in enumerate(ds): d['pct'] = (i + 1) / len(ds)
    best = {}
    for d in P.values():
        k = nkey(d['name'])
        if k in F and k not in OTHER and (k not in best or d['pct'] > best[k]['pct']): best[k] = d
    for d in best.values(): d['famous'] = True
    return list(P.values())

def score(d):
    f = F.get(nkey(d['name']))
    return (10 - f[0]) + d['pct'] if f and d.get('famous') else d['pct']

def mk(q, ds, extra_fame=False):
    by = {}
    for d in ds:
        k = nkey(d['name']); s = score(d)
        if k not in by or s > by[k][0]: by[k] = (s, F[k][1] if d.get('famous') else d['name'], d)
    if extra_fame:
        for k, (i, e) in F.items():
            if k not in by or k in OTHER: by[k] = (10 - i + .5, e, None)
    return ranked_prompt(q, 'thing', list(by.values()), lambda it: it[2]['fact'])

def prompts():
    D = players(); out = []
    pro = lambda d: d['lg'] in ('MLB', 'NBA', 'NFL')
    out.append(mk('Name a pro athlete from any sport', [d for d in D if d['pct'] > .5 or nkey(d['name']) in F], extra_fame=True))
    out.append(mk('Name an NBA, NFL or MLB player', D))
    out.append(mk('Name a baseball or basketball player who debuted before 1970', [d for d in D if d['lg'] != 'NFL' and 0 < d['debut'] < 1970]))
    out.append(mk('Name an NBA, NFL or MLB player who debuted in the 1990s', [d for d in D if 1990 <= d['debut'] < 2000]))
    out.append(mk('Name an NBA, NFL or MLB player who debuted in the 2000s', [d for d in D if 2000 <= d['debut'] < 2010]))
    out.append(mk('Name an NBA, NFL or MLB player who debuted in 2010 or later', [d for d in D if d['debut'] >= 2010]))
    out.append(mk('Name a quarterback, pitcher or point guard', [d for d in D if (d['lg'] == 'NFL' and d['pos'] == 'QB') or (d['lg'] == 'MLB' and d['pos'] == 'P') or (d['lg'] == 'NBA' and ('PG' in d['pos'] or 'POS:PG' in d['teams']))]))
    out.append(mk('Name a baseball or basketball Hall of Famer', [d for d in D if 'HOF' in d['teams']]))
    city = {'New York': ({'NYA', 'NYN', 'BRO', 'NY1'}, {'NYK', 'BRK', 'NYN'}, {'NYG', 'NYJ', 'NYT'}, 'Yankees, Mets, Knicks, Nets, Giants, Jets'),
            'Los Angeles': ({'LAN', 'LAA', 'CAL', 'ANA'}, {'LAL', 'LAC'}, {'LA', 'LAR', 'LAC', 'RAM'}, 'Dodgers, Angels, Lakers, Clippers, Rams, Chargers'),
            'Chicago': ({'CHN', 'CHA'}, {'CHI'}, {'CHI'}, 'Cubs, White Sox, Bulls, Bears'),
            'Boston': ({'BOS', 'BSN'}, {'BOS'}, {'NE', 'BOS'}, 'Red Sox, Celtics, Patriots')}
    for c, (m, n, f, lab) in city.items():
        sel = [d for d in D if d['teams'] & {'MLB': m, 'NBA': n, 'NFL': f}[d['lg']]]
        out.append(mk(f'Name a player from a {c} team ({lab})', sel))
    return out

if __name__ == '__main__':
    ps = prompts()
    for p in ps: print(p['n'], p['q'], [len(x) for x in p['t']], '| S:', p['t'][0][:8], '| M:', p['t'][3][:4], '| L:', p['l'], '-', p['f'])
    json.dump({'sports': ps}, open('src6.json', 'w'))
