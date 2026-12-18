"""Every country and capital: extends 'Name a country' and 'Name a capital city' and adds
closed-set geography prompts (territories, former countries, U.S. state capitals).
Usage: python3 geo_extra.py path/to/data.json   (run after cities500.py; safe to rerun)
"""
import sys, json
from build import nkey

# names are 'Primary/alt/alt'; the number is the tier (0 Shallows ... 4 Abyss)
COUNTRY_ADD = [
    ('Scotland', 2), ('Wales', 2), ('Northern Ireland', 3),
    ('Taiwan/Republic of China', 2), ('Kosovo', 3), ('Palestine/State of Palestine', 2), ('Vatican City/Vatican/Holy See', 2),
    ('Somaliland', 4), ('Transnistria/Pridnestrovie', 4), ('Abkhazia', 4), ('South Ossetia', 4),
    ('Northern Cyprus/Turkish Republic of Northern Cyprus/TRNC', 4), ('Sahrawi Republic/Sahrawi Arab Democratic Republic/SADR', 4),
    ('Cook Islands', 4), ('Niue', 4),
]

CAPITAL_ADD = [
    ('Edinburgh', 2), ('Cardiff', 2), ('Belfast', 2), ('San Juan', 2), ('Cape Town', 2), ('Taipei', 2),
    ('Pretoria/Tshwane', 3), ('Bloemfontein', 4), ('The Hague/Den Haag', 3), ('Kuala Lumpur', 2), ('Putrajaya', 4),
    ('Colombo', 3), ('Sri Jayawardenepura Kotte/Kotte', 4), ('Yamoussoukro', 4), ('Dodoma', 4), ('Cotonou', 4),
    ('Yaounde/Yaoundé', 3), ('Astana/Nur-Sultan', 3), ('Naypyidaw/Nay Pyi Taw/Naypyitaw', 3), ('Ciudad de la Paz', 4), ('Melekeok', 4),
    ('Nuuk/Godthab', 3), ('Hamilton', 3), ('Papeete', 3), ('Gibraltar', 3), ('Douglas', 4), ('Stanley/Port Stanley', 4),
    ('Hagatna/Hagåtña/Agana', 4), ('Charlotte Amalie', 4), ('George Town', 4), ('Oranjestad', 4), ('Willemstad', 4),
    ('Saint Helier/St Helier', 4), ('Saint Peter Port/St Peter Port', 4), ('Torshavn/Tórshavn', 4), ('Noumea/Nouméa', 4),
    ('Pago Pago', 4), ('Road Town', 4), ('Cockburn Town', 4), ('Philipsburg', 4), ('Marigot', 4), ('Gustavia', 4),
    ('The Valley', 4), ('Brades/Plymouth', 4), ('Fort-de-France', 4), ('Basse-Terre', 4), ('Saint-Denis', 4), ('Cayenne', 4),
    ('Mamoudzou', 4), ('Saipan/Capitol Hill', 4), ('Avarua', 4), ('Alofi', 4), ('Mata-Utu/Mata Utu', 4), ('Saint-Pierre', 4),
    ('Jamestown', 4), ('Mariehamn', 4), ('Longyearbyen', 4), ('Flying Fish Cove', 4), ('West Island', 4), ('Kralendijk', 4),
    ('Hargeisa', 4), ('Tiraspol', 4), ('Sukhumi', 4), ('Tskhinvali', 4), ('North Nicosia/Lefkosa', 4), ('Laayoune/El Aaiun', 4),
    ('Edinburgh of the Seven Seas', 4), ('Grytviken/King Edward Point', 4), ('Port-aux-Francais/Port-aux-Français', 4),
    ('Diego Garcia', 4), ('Nukunonu', 4), ('Fakaofo', 4), ('Atafu', 4),
]
CAPITAL_VENKI = ('Adamstown', "Capital of the Pitcairn Islands, home to about 40 people, most of them descended from the mutineers of HMS Bounty. Supplies arrive by ship a few times a year.")

TERRITORIES = [  # most to least familiar; the last is the Venki
    'Puerto Rico', 'Greenland', 'Hong Kong', 'Guam', 'Bermuda', 'Macau/Macao',
    'US Virgin Islands/U.S. Virgin Islands/United States Virgin Islands', 'Cayman Islands/Caymans/The Caymans', 'Gibraltar', 'Aruba',
    'French Polynesia/Tahiti', 'American Samoa', 'Isle of Man', 'Falkland Islands/Falklands/Malvinas', 'British Virgin Islands/BVI',
    'Faroe Islands/Faroes/Faeroe Islands', 'Jersey', 'Guernsey', 'Curacao/Curaçao', 'Turks and Caicos Islands/Turks and Caicos',
    'New Caledonia', 'Martinique', 'Guadeloupe', 'Reunion/Réunion', 'French Guiana', 'Northern Mariana Islands/Saipan',
    'Western Sahara', 'Anguilla', 'Montserrat', 'Sint Maarten', 'Saint Martin/St Martin', 'Saint Barthelemy/Saint Barthélemy/St Barts/St Barths',
    'Bonaire', 'Saint Helena/St Helena', 'Pitcairn Islands/Pitcairn', 'Aland Islands/Åland Islands/Aland/Åland', 'Svalbard',
    'Christmas Island', 'Norfolk Island', 'Mayotte', 'Tokelau', 'Wallis and Futuna', 'Saint Pierre and Miquelon',
    'Cocos Islands/Cocos (Keeling) Islands/Keeling Islands', 'British Indian Ocean Territory/Chagos Islands/Diego Garcia',
    'South Georgia and the South Sandwich Islands/South Georgia', 'French Southern and Antarctic Lands/French Southern Territories/Kerguelen Islands',
    'Ascension Island', 'Tristan da Cunha', 'Sint Eustatius/Statia', 'Saba', 'Easter Island/Rapa Nui', 'Jan Mayen',
    'Bouvet Island', 'Heard Island and McDonald Islands/Heard Island', 'Wake Island', 'Midway Atoll/Midway Islands/Midway',
    'Johnston Atoll', 'Palmyra Atoll', 'Navassa Island', 'Baker Island', 'Howland Island', 'Jarvis Island', 'Kingman Reef',
    'Akrotiri and Dhekelia', 'Ashmore and Cartier Islands', 'Coral Sea Islands', 'Ross Dependency', 'Queen Maud Land',
    'Australian Antarctic Territory', 'British Antarctic Territory', 'Adelie Land/Adélie Land', 'Peter I Island',
    'Clipperton Island',
]
TERRITORIES_VENKI_FACT = "An uninhabited ring of coral off Mexico that belongs to France. In 1917 a passing U.S. warship rescued the last survivors of its forgotten colony: four women and seven children."

FORMER = [
    'Soviet Union/USSR/U.S.S.R./Union of Soviet Socialist Republics', 'Yugoslavia', 'East Germany/GDR/German Democratic Republic',
    'West Germany/FRG/Federal Republic of Germany', 'Czechoslovakia', 'Prussia', 'Ottoman Empire',
    'Roman Empire/Roman Republic/Ancient Rome', 'Austria-Hungary/Austro-Hungarian Empire', 'Persia', 'Rhodesia', 'Zaire', 'Ceylon',
    'Siam', 'Burma', 'Byzantine Empire/Eastern Roman Empire', 'Holy Roman Empire', 'Confederate States of America/Confederacy/CSA',
    'Republic of Texas/Texas Republic', 'Kingdom of Hawaii/Hawaiian Kingdom', 'Mongol Empire', 'Babylon/Babylonia',
    'Sparta', 'Carthage', 'Gaul', 'Aztec Empire', 'Inca Empire', 'Assyria/Assyrian Empire', 'Macedon/Ancient Macedonia',
    'Russian Empire/Tsarist Russia', 'German Empire', 'Nazi Germany/Third Reich', 'Weimar Republic', 'Abyssinia',
    'Serbia and Montenegro', 'South Vietnam', 'North Yemen', 'South Yemen', 'Swaziland', 'Upper Volta', 'Dahomey',
    'Gold Coast', 'Tanganyika', 'Zanzibar', 'Biafra', 'Manchukuo', 'Kampuchea/Democratic Kampuchea', 'East Pakistan',
    'United Arab Republic', 'Papal States', 'Republic of Venice/Venetian Republic', 'Kingdom of Sardinia',
    'Kingdom of the Two Sicilies/Two Sicilies', 'Kingdom of Bavaria/Bavaria', 'Austrian Empire', 'Mughal Empire',
    'Qing Empire/Qing China', 'Korean Empire/Joseon', 'Polish-Lithuanian Commonwealth', 'Grand Duchy of Lithuania',
    "Kievan Rus/Kievan Rus'", 'Golden Horde', 'Kingdom of Jerusalem', 'Gran Colombia', 'Empire of Brazil',
    'Federal Republic of Central America/United Provinces of Central America', 'Orange Free State', 'Transvaal/South African Republic',
    'Newfoundland/Dominion of Newfoundland', 'Vermont Republic/Republic of Vermont', 'Free City of Danzig/Danzig',
    'Kingdom of Bohemia/Bohemia', 'Wallachia', 'Moldavia', 'Republic of Ragusa/Ragusa', 'Republic of Genoa', 'Duchy of Burgundy/Burgundy',
    'Kingdom of Aragon/Aragon', 'Castile/Crown of Castile', 'Kingdom of Navarre/Navarre', 'Wessex', 'Mercia', 'Northumbria',
    'Kingdom of Scotland', 'Kingdom of England', 'Achaemenid Empire/Persian Empire', 'Parthian Empire/Parthia', 'Sasanian Empire/Sassanid Empire',
    'Seleucid Empire', 'Ptolemaic Kingdom', 'Hittite Empire/Hittites', 'Akkadian Empire/Akkad', 'Sumer', 'Phoenicia', 'Lydia',
    'Kingdom of Kush/Kush', 'Aksumite Empire/Aksum/Axum', 'Mali Empire', 'Songhai Empire', 'Ghana Empire', 'Zulu Kingdom',
    'Ashanti Empire/Asante Empire', 'Kingdom of Kongo', 'Khmer Empire', 'Ayutthaya Kingdom/Ayutthaya', 'Majapahit', 'Srivijaya',
    'Goguryeo', 'Silla', 'Baekje', 'Ryukyu Kingdom', 'Sikkim', 'Hyderabad State', 'Kingdom of Hejaz/Hejaz', 'Tannu Tuva/Tuvan People\'s Republic',
    'Tripolitania', 'Kingdom of Hanover/Hanover', 'Kingdom of Wurttemberg/Württemberg', 'Saxony/Kingdom of Saxony',
    'Duchy of Milan', 'Republic of Florence', 'Numidia', 'Bactria', 'Urartu', 'Elam', 'Champa', 'Great Moravia',
    'Peru-Bolivian Confederation', 'Republic of the Rio Grande', 'State of Franklin', 'Republic of West Florida',
    'Natalia Republic/Natalia', 'Saar Protectorate', 'Free State of Fiume/Fiume', 'Republic of Indian Stream/Indian Stream',
]
FORMER_VENKI_FACT = "A self-declared republic of about 300 people in a corner of what is now New Hampshire. It ran itself from 1832 to 1835 because the U.S. and Britain could not agree who owned it."

STATE_CAPITALS = [
    ['Boston', 'Atlanta', 'Austin', 'Denver', 'Sacramento'],
    ['Phoenix', 'Nashville', 'Honolulu', 'Indianapolis', 'Salt Lake City', 'Albany', 'Tallahassee', 'Columbus', 'Richmond'],
    ['Baton Rouge', 'Raleigh', 'Oklahoma City', 'Providence', 'Hartford', 'Trenton', 'Harrisburg', 'Annapolis', 'Springfield',
     'Lansing', 'Madison', 'Saint Paul/St Paul/St. Paul', 'Des Moines', 'Little Rock', 'Santa Fe', 'Carson City', 'Olympia',
     'Salem', 'Columbia', 'Charleston', 'Juneau'],
    ['Boise', 'Cheyenne', 'Helena', 'Bismarck', 'Lincoln', 'Topeka', 'Jefferson City', 'Frankfort', 'Montgomery', 'Jackson',
     'Dover', 'Concord', 'Augusta', 'Montpelier'],
    [],
]
STATE_CAPITALS_VENKI = ('Pierre', "South Dakota's capital, pronounced “peer”. Fewer than 15,000 people live there, and it is one of the few state capitals that no interstate highway reaches.")


def tiers_from_list(names):
    """split a most-to-least-familiar list into the usual tier shape (last one excluded)"""
    n = len(names)
    cuts = [max(3, round(n * .06)), max(6, round(n * .16)), max(12, round(n * .36)), max(20, round(n * .62))]
    out = [[], [], [], [], []]
    for i, e in enumerate(names):
        k = 0
        while k < 4 and i >= cuts[k]: k += 1
        out[k].append(e)
    return out


def add_entries(p, adds):
    entries = [t.split('|') if t else [] for t in p['t']]
    where = {}
    for ti, es in enumerate(entries):
        for i, e in enumerate(es):
            for a in e.split('/'): where[nkey(a)] = (ti, i)
    for a in p['l'].split('/'): where[nkey(a)] = ('l', 0)
    added = 0
    for names, tier in adds:
        ks = [nkey(a) for a in names.split('/')]
        hit = next((where[k] for k in ks if k in where), None)
        if hit is None:
            entries[tier].append(names); added += 1
            for k in ks: where[k] = (tier, len(entries[tier]) - 1)
        elif hit[0] != 'l':  # known entry: make sure every spelling is accepted
            ti, i = hit; have = {nkey(a) for a in entries[ti][i].split('/')}
            extra = [a for a in names.split('/') if nkey(a) not in have and nkey(a) not in where]
            if extra: entries[ti][i] += '/' + '/'.join(extra)
            for a in extra: where[nkey(a)] = hit
    p['t'] = ['|'.join(es) for es in entries]
    p['n'] = sum(len(es) for es in entries) + 1
    return added


def closed_prompt(q, k, names, fact, tiers=None):
    if tiers is None: tiers = tiers_from_list(names[:-1])
    return dict(q=q, k=k, t=['|'.join(t) for t in tiers], l=names[-1], f=fact, n=sum(map(len, tiers)) + 1, e=1)


def main(path):
    D = json.load(open(path))
    P = {p['q']: p for p in D[1:] if 'q' in p}
    print('countries +', add_entries(P['Name a country'], COUNTRY_ADD))
    cap = P['Name a capital city']
    if not cap['l'].startswith('Adamstown'):
        cap['t'][4] += '|' + cap['l']; cap['l'], cap['f'] = CAPITAL_VENKI
    print('capitals +', add_entries(cap, CAPITAL_ADD))
    new = [
        closed_prompt("Name a territory that isn't an independent country (like Guam)", 'places', TERRITORIES, TERRITORIES_VENKI_FACT),
        closed_prompt('Name a country or empire that no longer exists', 'places', FORMER, FORMER_VENKI_FACT),
        closed_prompt('Name a U.S. state capital', 'places', [x for t in STATE_CAPITALS for x in t] + [STATE_CAPITALS_VENKI[0]],
                      STATE_CAPITALS_VENKI[1], tiers=STATE_CAPITALS),
    ]
    assert new[2]['n'] == 50, new[2]['n']
    for p in new:
        if p['q'] in P: P[p['q']].update(p)
        else: D.append(p)
        print(p['q'], p['n'], [len(t.split('|')) for t in p['t']])
    with open(path, 'w') as f:
        f.write('[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in D) + '\n]')


if __name__ == '__main__':
    main(sys.argv[1])
