"""Hand-picked UCF answers: the 5 things most people would say first.

rerank.py puts these on top of their prompt's list, in this order, and ranks
the rest by its scores. Build picks.json with: python3 picks.py > picks.json
"""
import json

P = {}


def pick(q, *names):
    P[q] = list(names)


# things
pick('Name a spice, herb or condiment', 'Salt', 'Pepper', 'Ketchup', 'Garlic', 'Cinnamon')
pick('Name a type or cut of meat', 'Steak', 'Bacon', 'Chicken breast', 'Ham', 'Ribs')
pick('Name a stadium, arena or famous sports venue', 'Madison Square Garden', 'Yankee Stadium', 'Wembley Stadium', 'Fenway Park', 'Wrigley Field')
pick('Name a hat or headwear', 'Baseball cap', 'Cowboy hat', 'Top hat', 'Beanie', 'Crown')
pick('Name a mushroom or fungus', 'Portobello', 'Button mushroom', 'Shiitake', 'Truffle', 'Mold')
pick('Name a rock, mineral or gemstone', 'Diamond', 'Gold', 'Ruby', 'Emerald', 'Granite')
pick('Name a constellation', 'Big Dipper', 'Orion', 'Little Dipper', 'Leo', 'Gemini')
pick('Name a fish', 'Salmon', 'Shark', 'Tuna', 'Goldfish', 'Clownfish')
pick('Name a bird', 'Eagle', 'Robin', 'Pigeon', 'Owl', 'Penguin')
pick('Name a currency', 'Dollar', 'Euro', 'Pound', 'Yen', 'Peso')

# animals by letter
pick('Name an animal whose name starts with B', 'Bear', 'Bee', 'Butterfly', 'Bat', 'Beaver')
pick('Name an animal whose name starts with C', 'Cat', 'Cow', 'Chicken', 'Crocodile', 'Camel')
pick('Name an animal whose name starts with G', 'Giraffe', 'Goat', 'Gorilla', 'Goose', 'Goldfish')
pick('Name an animal whose name starts with M', 'Monkey', 'Mouse', 'Moose', 'Mosquito', 'Moth')
pick('Name an animal whose name starts with P', 'Pig', 'Penguin', 'Panda', 'Parrot', 'Polar bear')
pick('Name an animal whose name starts with S', 'Snake', 'Shark', 'Sheep', 'Squirrel', 'Seal')
pick('Name an animal whose name starts with T', 'Tiger', 'Turtle', 'Turkey', 'Tortoise', 'Tuna')
pick('Name an animal whose name starts with A or D', 'Dog', 'Duck', 'Dolphin', 'Deer', 'Alligator')
pick('Name an animal whose name starts with E or F', 'Elephant', 'Eagle', 'Fox', 'Frog', 'Fly')
pick('Name an animal whose name starts with H, I or J', 'Horse', 'Hippopotamus', 'Hamster', 'Jaguar', 'Hawk')
pick('Name an animal whose name starts with K or L', 'Lion', 'Kangaroo', 'Koala', 'Leopard', 'Llama')
pick('Name an animal whose name starts with N, O, Q or R', 'Rabbit', 'Owl', 'Rat', 'Raccoon', 'Ostrich')
pick('Name an animal whose name starts with U, V, W, X, Y or Z', 'Zebra', 'Whale', 'Wolf', 'Walrus', 'Vulture')

# food by letter
pick('Name a food or drink whose name starts with C', 'Cake', 'Cookie', 'Chocolate', 'Corn', 'Carrot')
pick('Name a food or drink whose name starts with P', 'Pizza', 'Potato', 'Pie', 'Pineapple', 'Peach')
pick('Name a food or drink whose name starts with S', 'Steak', 'Strawberry', 'Salt', 'Spinach', 'Sausage')
pick('Name a food or drink whose name starts with A, D or E', 'Apple', 'Avocado', 'Donut', 'Egg', 'Apple pie')
pick('Name a food or drink whose name starts with F or G', 'French fries/Fries', 'Grape', 'Garlic', 'Fudge', 'Gin')
pick('Name a food or drink whose name starts with H, I, J or K', 'Ice cream', 'Hot dog/Hotdog', 'Ham', 'Ketchup', 'Kiwi')
pick('Name a food or drink whose name starts with L or M', 'Lemon', 'Lettuce', 'Mango', 'Muffin', 'Margarita')
pick('Name a food or drink whose name starts with N, O, Q, R, T, U, V, W, X, Y or Z', 'Orange', 'Watermelon', 'Tomato', 'Wine', 'Vodka')

# plants by letter
pick('Name a plant whose name starts with B', 'Banana', 'Broccoli', 'Blueberry', 'Bamboo', 'Birch')
pick('Name a plant whose name starts with C', 'Corn', 'Carrot', 'Cactus', 'Cherry', 'Cabbage')
pick('Name a plant whose name starts with S', 'Sunflower', 'Strawberry', 'Spinach', 'Spruce', 'Sequoia')
pick('Name a plant whose name starts with A, D or E', 'Apple', 'Daisy', 'Dandelion', 'Avocado', 'Daffodil')
pick('Name a plant whose name starts with F, G or H', 'Grape', 'Garlic', 'Fern', 'Fig', 'Hibiscus')
pick('Name a plant whose name starts with I, J, K or L', 'Lily', 'Lemon', 'Lettuce', 'Lavender', 'Kiwi')
pick('Name a plant whose name starts with M, N or O', 'Oak', 'Orange', 'Maple', 'Onion', 'Mango')
pick('Name a plant whose name starts with P, Q or R', 'Rose', 'Pine', 'Palm', 'Potato', 'Pineapple')
pick('Name a plant whose name starts with T, U, V, W, X, Y or Z', 'Tulip', 'Tomato', 'Watermelon', 'Willow', 'Violet')

# objects by letter
pick('Name an object you could hold whose name starts with S', 'Spoon', 'Sword', 'Scissors', 'Shovel', 'Screwdriver')
pick('Name an everyday object whose name starts with A or B', 'Bed', 'Bowl', 'Bench', 'Belt', 'Blender')
pick('Name an everyday object whose name starts with C', 'Chair', 'Couch', 'Cup', 'Coat', 'Cabinet')
pick('Name an everyday object whose name starts with D, E or F', 'Desk', 'Fridge', 'Drill', 'Dress', 'Flashlight')
pick('Name an everyday object whose name starts with G or H', 'Hammer', 'Guitar', 'Gloves', 'Glass', 'Helmet')
pick('Name an everyday object whose name starts with M, N or O', 'Microwave', 'Oven', 'Mattress', 'Mixer', 'Napkin')
pick('Name an everyday object whose name starts with Q, R or S', 'Spoon', 'Sink', 'Shirt', 'Socks', 'Stove')
pick('Name an everyday object whose name starts with T, U, V, W, X, Y or Z', 'Table', 'Toaster', 'T-shirt', 'Wrench', 'Tie')

# people
pick('Name a famous person whose surname starts with A or B', 'Beethoven', 'Bach')
pick('Name an artist who had a Hot 100 hit in the 1960s', 'The Beatles', 'Elvis Presley', 'The Beach Boys', 'The Rolling Stones', 'Ray Charles')
pick('Name an artist who had a Hot 100 hit in the 1970s', 'Bee Gees', 'Elton John', 'Stevie Wonder', 'ABBA', 'Carpenters')
pick('Name an artist who had a Hot 100 hit in the 1980s', 'Madonna', 'Michael Jackson', 'Prince', 'Whitney Houston', 'Billy Joel')
pick('Name an artist who had a Hot 100 hit in the 1990s', 'Mariah Carey', 'Whitney Houston', 'Madonna', 'Celine Dion', 'Janet Jackson')
pick('Name an artist who had a Hot 100 hit in the 2000s', 'Beyonce', 'Eminem', 'Britney Spears', '50 Cent', 'Usher')
pick('Name an artist who had a Hot 100 hit in the 2010s', 'Taylor Swift', 'Drake', 'Rihanna', 'Justin Bieber', 'Bruno Mars')
pick('Name an artist who had a Hot 100 hit in the 2020s', 'Taylor Swift', 'Drake', 'Bad Bunny', 'Olivia Rodrigo', 'Ariana Grande')
for y, names in {
    2000: ('Britney Spears', "'N Sync", 'Eminem', 'Madonna', "Destiny's Child"),
    2001: ('Jennifer Lopez', "Destiny's Child", 'Usher', 'Nelly', 'Ja Rule'),
    2002: ('Nelly', 'Avril Lavigne', 'Jennifer Lopez', 'Ashanti', 'Ja Rule'),
    2003: ('Beyonce', '50 Cent', 'OutKast', 'Sean Paul', 'R. Kelly'),
    2004: ('Usher', 'Kanye West', 'Alicia Keys', 'Kelly Clarkson', 'Ciara'),
    2005: ('Mariah Carey', 'Eminem', 'The Black Eyed Peas', '50 Cent', 'Gwen Stefani'),
    2006: ('Justin Timberlake', 'Beyonce', 'Nelly Furtado', 'Akon', 'T.I.'),
    2007: ('Kanye West', 'Fergie', 'Chris Brown', 'T-Pain', 'Akon'),
    2008: ('Taylor Swift', 'Rihanna', 'Lil Wayne', 'Kanye West', 'Chris Brown'),
    2009: ('Lady Gaga', 'Taylor Swift', 'Beyonce', 'The Black Eyed Peas', 'Drake'),
    2010: ('Rihanna', 'Katy Perry', 'Taylor Swift', 'Drake', 'Eminem'),
    2011: ('Adele', 'Lady Gaga', 'Rihanna', 'Drake', 'Nicki Minaj'),
    2012: ('Taylor Swift', 'Justin Bieber', 'One Direction', 'Bruno Mars', 'Nicki Minaj'),
    2013: ('Justin Bieber', 'Katy Perry', 'Miley Cyrus', 'Drake', 'Rihanna'),
    2014: ('Taylor Swift', 'Ed Sheeran', 'Sam Smith', 'Drake', 'Beyonce'),
    2015: ('Adele', 'Justin Bieber', 'The Weeknd', 'Drake', 'Selena Gomez'),
    2016: ('Drake', 'Rihanna', 'Beyonce', 'The Weeknd', 'Bruno Mars'),
    2017: ('Ed Sheeran', 'Taylor Swift', 'Drake', 'Kendrick Lamar', 'Migos'),
    2018: ('Drake', 'Post Malone', 'Cardi B', 'Ariana Grande', 'Travis Scott'),
    2019: ('Billie Eilish', 'Taylor Swift', 'Post Malone', 'Ariana Grande', 'Harry Styles'),
    2020: ('Taylor Swift', 'Drake', 'The Weeknd', 'Ariana Grande', 'Megan Thee Stallion'),
    2021: ('Olivia Rodrigo', 'Taylor Swift', 'Drake', 'Adele', 'Justin Bieber'),
    2022: ('Taylor Swift', 'Drake', 'Harry Styles', 'Bad Bunny', 'SZA'),
    2023: ('Taylor Swift', 'Drake', 'Morgan Wallen', 'Olivia Rodrigo', 'Travis Scott'),
    2024: ('Taylor Swift', 'Kendrick Lamar', 'Sabrina Carpenter', 'Billie Eilish', 'Post Malone'),
    2025: ('Taylor Swift', 'Sabrina Carpenter', 'Morgan Wallen', 'Bad Bunny', 'Justin Bieber'),
}.items():
    pick(f'Name an artist who debuted a song on the Hot 100 in {y}', *names)

ACTORS = ('Tom Hanks', 'Leonardo DiCaprio', 'Brad Pitt', 'Morgan Freeman', 'Samuel L. Jackson')
pick('Name a Hollywood actor or actress', *ACTORS)
pick('Name an actor or actress who starred in a 1950s Hollywood release', 'Marilyn Monroe', 'John Wayne', 'Marlon Brando', 'Audrey Hepburn', 'James Dean')
pick('Name an actor or actress who starred in a 1970s Hollywood release', 'Al Pacino', 'Robert De Niro', 'Harrison Ford', 'Jack Nicholson', 'Clint Eastwood')
pick('Name an actor or actress who starred in a 1980s Hollywood release', 'Harrison Ford', 'Tom Cruise', 'Arnold Schwarzenegger', 'Tom Hanks', 'Sylvester Stallone')
pick('Name an actor or actress who starred in a 1990s Hollywood release', 'Tom Hanks', 'Leonardo DiCaprio', 'Julia Roberts', 'Brad Pitt', 'Jim Carrey')
pick('Name an actor or actress who starred in a 2000s Hollywood release', 'Johnny Depp', 'Leonardo DiCaprio', 'Brad Pitt', 'Tom Cruise', 'Will Smith')
pick('Name an actor or actress who starred in a 2010s Hollywood release', 'Leonardo DiCaprio', 'Robert Downey Jr.', 'Scarlett Johansson', 'Dwayne Johnson', 'Jennifer Lawrence')
pick('Name an actor or actress who appeared in a horror movie', 'Jamie Lee Curtis', 'Jack Nicholson', 'Anthony Hopkins', 'Johnny Depp', 'Sigourney Weaver')
pick('Name an actor or actress who appeared in a comedy', 'Jim Carrey', 'Adam Sandler', 'Will Ferrell', 'Eddie Murphy', 'Robin Williams')
pick('Name an actor or actress who appeared in an action movie', 'Arnold Schwarzenegger', 'Tom Cruise', 'Bruce Willis', 'Keanu Reeves', 'Sylvester Stallone')
pick('Name an actor or actress who appeared in a Western', 'John Wayne', 'Clint Eastwood', 'Leonardo DiCaprio', 'Jamie Foxx', 'Kevin Costner')
pick('Name an actor or actress who appeared in a musical', 'Hugh Jackman', 'Julie Andrews', 'John Travolta', 'Meryl Streep', 'Anne Hathaway')
pick('Name an actor or actress who appeared in a sci-fi movie', 'Harrison Ford', 'Keanu Reeves', 'Sigourney Weaver', 'Arnold Schwarzenegger', 'Matthew McConaughey')
pick('Name an actor or actress who appeared in a crime movie', 'Al Pacino', 'Robert De Niro', 'Marlon Brando', 'Leonardo DiCaprio', 'Joe Pesci')
pick('Name an actor or actress who appeared in a war movie', 'Tom Hanks', 'Brad Pitt', 'Matt Damon', 'Mel Gibson', 'John Wayne')
pick('Name an actor or actress who appeared in a romance', 'Julia Roberts', 'Ryan Gosling', 'Leonardo DiCaprio', 'Rachel McAdams', 'Kate Winslet')
pick('Name an actor or actress who appeared in an animated movie (voice role)', 'Tom Hanks', 'Eddie Murphy', 'Mike Myers', 'Robin Williams', 'Tim Allen')
pick('Name a Hollywood actor or actress whose surname starts with A or B', 'Christian Bale', 'Jack Black', 'Marlon Brando', 'Alec Baldwin', 'Halle Berry')
pick('Name a Hollywood actor or actress whose surname starts with C or D', 'Leonardo DiCaprio', 'Tom Cruise', 'Johnny Depp', 'Jim Carrey', 'Matt Damon')
pick('Name a Hollywood actor or actress whose surname starts with E, F or G', 'Morgan Freeman', 'Harrison Ford', 'Clint Eastwood', 'Ryan Gosling', 'Will Ferrell')
pick('Name a Hollywood actor or actress whose surname starts with H', 'Tom Hanks', 'Anthony Hopkins', 'Anne Hathaway', 'Kevin Hart', 'Audrey Hepburn')
pick('Name a Hollywood actor or actress whose surname starts with I, J or K', 'Dwayne Johnson', 'Samuel L. Jackson', 'Scarlett Johansson', 'Hugh Jackman', 'Nicole Kidman')
pick('Name a Hollywood actor or actress whose surname starts with L', 'Jennifer Lawrence', 'Jude Law', 'Heath Ledger', 'Jared Leto', 'Jennifer Lopez')
pick('Name a Hollywood actor or actress whose surname starts with M', 'Marilyn Monroe', 'Bill Murray', 'Matthew McConaughey', 'Eddie Murphy', 'Steve Martin')
pick('Name a Hollywood actor or actress whose surname starts with N, O, P or Q', 'Brad Pitt', 'Al Pacino', 'Jack Nicholson', 'Liam Neeson', 'Natalie Portman')
pick('Name a Hollywood actor or actress whose surname starts with R', 'Keanu Reeves', 'Julia Roberts', 'Ryan Reynolds', 'Margot Robbie', 'Paul Rudd')
pick('Name a Hollywood actor or actress whose surname starts with S', 'Will Smith', 'Sylvester Stallone', 'Meryl Streep', 'Adam Sandler', 'Arnold Schwarzenegger')
pick('Name a Hollywood actor or actress whose surname starts with T', 'John Travolta', 'Charlize Theron', 'Elizabeth Taylor', 'Uma Thurman', 'Channing Tatum')
pick('Name a Hollywood actor or actress whose surname starts with U, V, W, X, Y or Z', 'Denzel Washington', 'Robin Williams', 'John Wayne', 'Bruce Willis')
pick('Name a baseball or basketball Hall of Famer', 'Michael Jordan', 'Babe Ruth', 'Kobe Bryant', 'Jackie Robinson', 'Shaquille O\'Neal')
pick('Name a player from a New York team (Yankees, Mets, Knicks, Nets, Giants, Jets)', 'Babe Ruth', 'Derek Jeter', 'Aaron Judge', 'Eli Manning', 'Patrick Ewing')
pick('Name a player from a Los Angeles team (Dodgers, Angels, Lakers, Clippers, Rams, Chargers)', 'Kobe Bryant', 'LeBron James', 'Shaquille O\'Neal', 'Shohei Ohtani', 'Magic Johnson')
pick('Name a player from a Boston team (Red Sox, Celtics, Patriots)', 'Tom Brady', 'Larry Bird', 'David Ortiz', 'Ted Williams', 'Jayson Tatum')
pick('Name a quarterback, pitcher or point guard', 'Tom Brady', 'Stephen Curry', 'Patrick Mahomes', 'Peyton Manning', 'Magic Johnson')

# songs
for y, names in {
    1990: ('Ice Ice Baby', 'Vogue', 'Nothing Compares 2 U', "U Can't Touch This", 'Hold On'),
    1991: ('(Everything I Do) I Do It For You', 'More Than Words', 'Smells Like Teen Spirit', 'Black Or White', "I'm Too Sexy"),
    1992: ('I Will Always Love You', 'Baby Got Back', 'End Of The Road', 'Jump', 'A Whole New World'),
    1993: ('Hero', 'Whoomp! (There It Is)', 'Dreamlover', "That's The Way Love Goes", 'The Power Of Love'),
    1994: ('Creep', 'The Sign', "I'll Make Love To You", 'Stay (I Missed You)', 'I Swear'),
    1995: ("Gangsta's Paradise", 'Macarena', 'Waterfalls', 'Kiss From A Rose', 'One Sweet Day'),
    1996: ('No Diggity', 'Un-Break My Heart', 'Macarena', 'Always Be My Baby', 'Because You Loved Me'),
    1997: ("I'll Be Missing You", 'Mo Money Mo Problems', 'MMMBop', 'Candle In The Wind 1997', 'Truly Madly Deeply'),
    1998: ('...Baby One More Time', 'Believe', "Gettin' Jiggy Wit It", 'The Boy Is Mine', 'Too Close'),
    1999: ('Smooth', 'No Scrubs', 'Say My Name', 'Genie In A Bottle', "Livin' La Vida Loca"),
    2000: ('Bye Bye Bye', 'Independent Women Part I', "It's Gonna Be Me", 'Try Again', 'With Arms Wide Open'),
    2001: ("Fallin'", 'Family Affair', 'How You Remind Me', 'Lady Marmalade', 'U Got It Bad'),
    2002: ('Hot In Herre', 'A Thousand Miles', 'Dilemma', 'Lose Yourself', 'Ignition'),
    2003: ('Hey Ya!', 'In Da Club', 'Crazy In Love', 'The Way You Move', 'Shake Ya Tailfeather'),
    2004: ("Drop It Like It's Hot", 'Goodies', 'Lean Back', 'Burn', 'Let Me Love You'),
    2005: ('Gold Digger', 'Hollaback Girl', 'We Belong Together', 'Candy Shop', "You're Beautiful"),
    2006: ("Hips Don't Lie", 'SexyBack', 'Irreplaceable', 'Bad Day', 'Promiscuous'),
    2007: ('Crank That (Soulja Boy)', 'Hey There Delilah', 'Stronger', 'Low', 'No One'),
    2008: ('Viva La Vida', 'Just Dance', "I'm Yours", 'Single Ladies (Put A Ring On It)', 'Disturbia'),
    2009: ('Poker Face', 'I Gotta Feeling', 'TiK ToK', 'Empire State Of Mind', 'Boom Boom Pow'),
    2010: ('Rolling In The Deep', 'Firework', 'Just The Way You Are', 'Teenage Dream', 'Grenade'),
    2011: ('Party Rock Anthem', 'Moves Like Jagger', 'Someone Like You', 'We Are Young', 'Set Fire To The Rain'),
    2012: ('Call Me Maybe', 'Somebody That I Used To Know', 'Thrift Shop', 'Radioactive', 'We Are Never Ever Getting Back Together'),
    2013: ('Royals', 'Blurred Lines', 'Wrecking Ball', 'Dark Horse', 'All Of Me'),
    2014: ('Uptown Funk!', 'Shake It Off', 'Happy', 'All About That Bass', 'Thinking Out Loud'),
    2015: ('See You Again', 'Hello', 'Sorry', 'Love Yourself', "Can't Feel My Face"),
    2016: ('Closer', "Can't Stop The Feeling!", 'One Dance', 'Starboy', 'Cheap Thrills'),
    2017: ('Shape Of You', 'Despacito', 'Perfect', 'Havana', 'Look What You Made Me Do'),
    2018: ("God's Plan", 'Sicko Mode', 'Thank U Next', 'Shallow', 'Sunflower'),
    2019: ('Old Town Road', 'Bad Guy', 'Blinding Lights', 'Someone You Loved', 'Senorita'),
    2020: ('WAP', 'Dynamite', 'Savage', 'Rockstar', 'Mood'),
    2021: ('Drivers License', 'Butter', 'Peaches', 'Montero (Call Me By Your Name)/Montero', 'Up'),
    2022: ('As It Was', 'Anti-Hero', 'Heat Waves', 'Stay', 'Kill Bill'),
    2023: ('Flowers', 'Cruel Summer', 'Last Night', 'Vampire', 'Paint The Town Red'),
    2024: ('Espresso', 'Not Like Us', 'A Bar Song (Tipsy)', 'Die With A Smile', 'Please Please Please'),
    2025: ('The Fate Of Ophelia', 'Golden', 'Ordinary', 'Manchild', 'DTMF'),
}.items():
    pick(f'Name a song that first hit the Billboard Hot 100 in {y}', *names)

for d, names in {
    '1950s': ('Jailhouse Rock', 'Hound Dog', 'Johnny B. Goode', 'La Bamba', 'Mack The Knife'),
    '1960s': ('The Twist', 'Hey Jude', 'I Want To Hold Your Hand', 'Respect', 'Sugar Sugar'),
    '1970s': ('Stayin\' Alive', 'Hotel California', 'Dancing Queen', 'Bohemian Rhapsody', 'How Deep Is Your Love'),
    '1980s': ('Billie Jean', 'Like A Prayer', 'Take On Me', 'Sweet Child O\' Mine', 'Livin\' On A Prayer'),
    '1990s': ('Macarena', '...Baby One More Time', 'I Will Always Love You', 'Smells Like Teen Spirit', 'Wannabe'),
    '2000s': ('Crazy In Love', 'Hey Ya!', 'Umbrella', 'I Gotta Feeling', 'Single Ladies (Put A Ring On It)'),
    '2010s': ('Uptown Funk!', 'Shape Of You', 'Old Town Road', 'Despacito', 'Rolling In The Deep'),
    '2020s': ('Blinding Lights', 'Flowers', 'Drivers License', 'As It Was', 'Anti-Hero'),
}.items():
    for q in (f'Name a song that charted in the {d}', f'Name a song that made the Hot 100 top 10 in the {d}'):
        pick(q, *names)
P.pop('Name a song that made the Hot 100 top 10 in the 1950s')
pick('Name a song that hit #1 on the Hot 100', 'Blinding Lights', 'Old Town Road', 'Uptown Funk!', 'Shape Of You', 'Despacito')

for w, names in {
    'love': ('Crazy In Love', 'Bleeding Love', 'We Found Love', 'Love Yourself', 'Love Story'),
    'baby': ('...Baby One More Time', 'Baby Got Back', 'Ice Ice Baby', 'Baby', 'Always Be My Baby'),
    'girl': ('Hollaback Girl', 'I Kissed A Girl', "Jessie's Girl", 'Material Girl', 'Only Girl (In The World)'),
    'night': ('Last Night', 'Last Friday Night (T.G.I.F.)', 'One More Night', 'All Night Long (All Night)', 'Tonight\'s The Night'),
    'heart': ('Total Eclipse Of The Heart', 'Un-Break My Heart', 'Heart Of Glass', 'Achy Breaky Heart', 'Listen To Your Heart'),
    'time': ('...Baby One More Time', '(I\'ve Had) The Time Of My Life', 'Time After Time', 'About Damn Time', 'Always On Time'),
    'man': ('When I Was Your Man', 'Man In The Mirror', 'Piano Man', 'Rocket Man', 'Sunflower'),
    'world': ('We Are The World', 'A Whole New World', 'Everybody Wants To Rule The World', 'Only Girl (In The World)', 'Top Of The World'),
    'life': ('(I\'ve Had) The Time Of My Life', 'Live Your Life', 'All My Life', 'You Light Up My Life', 'My Life Would Suck Without You'),
    'good': ('Good 4 U', 'Good Vibrations', 'Good Times', 'Feel Good Inc.', 'Good Thing'),
    'come': ('Come On Eileen', 'Come Together', 'Baby Come Back', 'Come As You Are', 'Come On Over Baby (All I Want Is You)'),
}.items():
    pick(f'Name a Hot 100 hit with the word "{w}" in its title', *names)

# movies
M = {
    'Name an animated movie': ('Frozen', 'The Lion King', 'Toy Story', 'Shrek', 'Finding Nemo'),
    'Name a movie released in the 1980s': ('Back to the Future', 'E.T. the Extra-Terrestrial/E.T.', 'Raiders of the Lost Ark', 'The Empire Strikes Back/Star Wars: The Empire Strikes Back', 'Ghostbusters'),
    'Name a movie released in the 1990s': ('Titanic', 'Forrest Gump', 'Jurassic Park', 'The Lion King', 'Home Alone'),
    'Name a movie released in the 2000s': ('The Dark Knight', 'Avatar', 'Shrek', "Harry Potter and the Sorcerer's Stone", 'Finding Nemo'),
    'Name an American movie released in 1990': ('Home Alone', 'Goodfellas', 'Pretty Woman', 'Ghost', 'Edward Scissorhands'),
    'Name an American movie released in 1991': ('Beauty and the Beast', 'Terminator 2: Judgment Day', 'The Silence of the Lambs', 'Hook', 'The Addams Family'),
    'Name an American movie released in 1992': ('Aladdin', 'Home Alone 2: Lost in New York', 'Batman Returns', 'A Few Good Men', 'The Bodyguard'),
    'Name an American movie released in 1993': ('Jurassic Park', "Schindler's List", 'Mrs. Doubtfire', 'Groundhog Day', 'The Sandlot'),
    'Name an American movie released in 1994': ('The Lion King', 'Forrest Gump', 'Pulp Fiction', 'The Shawshank Redemption', 'The Mask'),
    'Name an American movie released in 1995': ('Toy Story', 'Braveheart', 'Apollo 13', 'Jumanji', 'Clueless'),
    'Name an American movie released in 1996': ('Independence Day', 'Space Jam', 'Mission: Impossible', 'Scream', 'Twister'),
    'Name an American movie released in 1997': ('Titanic', 'Men in Black', 'Good Will Hunting', 'Air Force One', 'Batman & Robin'),
    'Name an American movie released in 1998': ('Saving Private Ryan', 'Armageddon', 'The Truman Show', 'Mulan', "There's Something About Mary"),
    'Name an American movie released in 1999': ('The Matrix', 'Fight Club', 'The Sixth Sense', 'Toy Story 2', 'Star Wars: Episode I – The Phantom Menace'),
    'Name an American movie released in 2000': ('Gladiator', 'Cast Away', 'Meet the Parents', 'X-Men', 'Remember the Titans'),
    'Name an American movie released in 2001': ('Shrek', "Harry Potter and the Sorcerer's Stone", 'The Lord of the Rings: The Fellowship of the Ring', 'Monsters, Inc.', "Ocean's Eleven"),
    'Name an American movie released in 2002': ('Spider-Man', 'Harry Potter and the Chamber of Secrets', 'The Lord of the Rings: The Two Towers', 'Ice Age', 'The Bourne Identity'),
    'Name an American movie released in 2003': ('Finding Nemo', 'Pirates of the Caribbean: The Curse of the Black Pearl', 'Elf', 'The Lord of the Rings: The Return of the King', 'Kill Bill: Volume 1'),
    'Name an American movie released in 2004': ('Shrek 2', 'The Incredibles', 'Mean Girls', 'Spider-Man 2', 'The Notebook'),
    'Name an American movie released in 2007': ('Transformers', 'Ratatouille', 'Superbad', 'Spider-Man 3', "Pirates of the Caribbean: At World's End"),
    'Name an American movie released in 2008': ('The Dark Knight', 'Iron Man', 'WALL-E', 'Kung Fu Panda', 'Twilight'),
    'Name an American movie released in 2009': ('Avatar', 'The Hangover', 'Up', 'Star Trek', 'Inglourious Basterds'),
    'Name an American movie released in 2010': ('Inception', 'Toy Story 3', 'Despicable Me', 'Tangled', 'The Social Network'),
    'Name an American movie released in 2011': ('Harry Potter and the Deathly Hallows – Part 2', 'Cars 2', 'Bridesmaids', 'Captain America: The First Avenger', 'Thor'),
    'Name an American movie released in 2012': ('The Avengers', 'The Dark Knight Rises', 'The Hunger Games', 'Wreck-It Ralph', 'Brave'),
    'Name an American movie released in 2013': ('Frozen', 'Despicable Me 2', 'Iron Man 3', 'Monsters University', 'The Wolf of Wall Street'),
    'Name an American movie released in 2014': ('Guardians of the Galaxy', 'Interstellar', 'Captain America: The Winter Soldier', 'Big Hero 6', 'Gone Girl'),
    'Name an American movie released in 2015': ('Star Wars: The Force Awakens', 'Avengers: Age of Ultron', 'Jurassic World', 'Inside Out', 'Furious 7'),
    'Name an American movie released in 2017': ('Star Wars: The Last Jedi', 'Spider-Man: Homecoming', 'Wonder Woman', 'Get Out', 'Thor: Ragnarok'),
    'Name an American movie released in 2018': ('Avengers: Infinity War', 'Black Panther', 'Spider-Man: Into the Spider-Verse', 'Incredibles 2', 'A Quiet Place'),
    'Name an American movie released in 2019': ('Avengers: Endgame', 'Toy Story 4', 'Frozen II', 'Joker', 'The Lion King'),
    'Name an American movie released in 2020': ('Soul', 'Sonic the Hedgehog', 'Tenet', 'Onward', 'Trolls World Tour'),
    'Name an American movie released in 2021': ('Spider-Man: No Way Home', 'Encanto', 'Dune', 'Shang-Chi and the Legend of the Ten Rings', 'The Suicide Squad'),
    'Name an American movie released in 2022': ('Top Gun: Maverick', 'Avatar: The Way of Water', 'The Batman', 'Puss in Boots: The Last Wish', 'Black Panther: Wakanda Forever'),
    'Name an American movie from the 1930s': ('The Wizard of Oz', 'Gone with the Wind', 'Snow White and the Seven Dwarfs', 'King Kong', 'It Happened One Night'),
    'Name an American movie from the 1940s': ('Casablanca', "It's a Wonderful Life", 'Citizen Kane', 'Pinocchio', 'Fantasia'),
    'Name an American movie from the 1950s': ("Singin' in the Rain", 'Some Like It Hot', 'Cinderella', 'Rear Window', 'Ben-Hur'),
    'Name an American movie from the 1960s': ('Psycho', '2001: A Space Odyssey', 'The Sound of Music', 'To Kill a Mockingbird', 'Mary Poppins'),
    'Name an American movie from the 1970s': ('Star Wars', 'Jaws', 'The Godfather', 'Rocky', 'Grease'),
    'Name an American movie from the 1980s': ('Back to the Future', 'E.T. the Extra-Terrestrial/E.T.', 'Raiders of the Lost Ark', 'The Empire Strikes Back/Star Wars: The Empire Strikes Back', 'Ghostbusters'),
    'Name a movie made before 1960': ('The Wizard of Oz', 'Casablanca', 'Gone with the Wind', "It's a Wonderful Life", 'Citizen Kane'),
    'Name a Western': ('The Good, the Bad and the Ugly', 'Django Unchained', 'True Grit', 'No Country for Old Men', 'Brokeback Mountain'),
    'Name a horror movie': ('The Shining', 'Halloween', 'The Exorcist', 'It', 'Scream'),
    'Name a science fiction movie': ('Star Wars', 'The Matrix', 'Avatar', 'Interstellar', 'E.T. the Extra-Terrestrial/E.T.'),
    'Name a movie musical': ('The Sound of Music', 'Grease', 'The Greatest Showman', 'La La Land', 'Mamma Mia!'),
    'Name a war movie': ('Saving Private Ryan', 'Apocalypse Now', 'Full Metal Jacket', 'Dunkirk', 'Platoon'),
    'Name a crime movie': ('The Godfather', 'Pulp Fiction', 'Goodfellas', 'Scarface', 'The Departed'),
    'Name a romance movie': ('Titanic', 'The Notebook', 'Pretty Woman', 'La La Land', 'Pride & Prejudice'),
    'Name a comedy movie': ('The Hangover', 'Superbad', 'Home Alone', 'Step Brothers', 'Mean Girls'),
    'Name a drama film': ('The Shawshank Redemption', 'The Godfather', 'Forrest Gump', 'Titanic', "Schindler's List"),
    'Name an animated film': ('Toy Story', 'The Lion King', 'Shrek', 'Frozen', 'Finding Nemo'),
    'Name a sports movie': ('Rocky', 'Space Jam', 'Remember the Titans', 'The Blind Side', 'Moneyball'),
    'Name a biopic': ('Bohemian Rhapsody', 'The Social Network', 'Oppenheimer', 'Walk the Line', 'Braveheart'),
    'Name a thriller': ('The Silence of the Lambs', 'Se7en/Seven', 'Gone Girl', 'Psycho', 'Fight Club'),
    'Name a fantasy movie': ("Harry Potter and the Sorcerer's Stone", 'The Lord of the Rings: The Fellowship of the Ring', 'The Wizard of Oz', 'Pirates of the Caribbean: The Curse of the Black Pearl', 'The Chronicles of Narnia: The Lion, the Witch and the Wardrobe'),
    'Name a family movie': ('Home Alone', 'The Incredibles', 'Shrek', 'Toy Story', 'Finding Nemo'),
    'Name an action movie': ('Die Hard', 'The Matrix', 'Mad Max: Fury Road', 'John Wick', 'Top Gun'),
    'Name an adventure movie': ('Raiders of the Lost Ark', 'Jurassic Park', 'Pirates of the Caribbean: The Curse of the Black Pearl', 'Indiana Jones and the Last Crusade', 'The Lord of the Rings: The Fellowship of the Ring'),
    'Name a mystery movie': ('The Da Vinci Code', 'Knives Out', 'Gone Girl', 'Shutter Island', 'Sherlock Holmes'),
    'Name a superhero movie': ('The Dark Knight', 'Avengers: Endgame', 'Spider-Man', 'Iron Man', 'Black Panther'),
    'Name a teen movie': ('Mean Girls', 'The Breakfast Club', 'Superbad', 'Clueless', 'American Pie'),
    'Name a spy movie': ('Casino Royale', 'Mission: Impossible', 'Skyfall', 'Goldfinger', 'The Bourne Identity'),
    'Name a slasher movie': ('Halloween', 'Scream', 'Friday the 13th', 'A Nightmare on Elm Street', 'The Texas Chain Saw Massacre'),
    'Name a supernatural movie': ('The Exorcist', 'Ghostbusters', 'The Conjuring', 'Poltergeist', 'Paranormal Activity'),
    'Name a historical movie': ('Titanic', 'Gladiator', 'Braveheart', "Schindler's List", '300'),
    'Name a 1980s comedy': ('Ghostbusters', "Ferris Bueller's Day Off", 'Back to the Future', 'The Breakfast Club', 'Coming to America'),
    'Name a 1980s action movie': ('Die Hard', 'Raiders of the Lost Ark', 'The Terminator', 'Top Gun', 'Batman'),
    'Name a 1980s horror movie': ('The Shining', 'A Nightmare on Elm Street', 'Friday the 13th', 'Beetlejuice', 'Gremlins'),
    'Name a 1980s drama': ('Scarface', 'Rain Man', 'Dead Poets Society', 'Raging Bull', 'Amadeus'),
    'Name a 1990s comedy': ('Home Alone', 'Mrs. Doubtfire', 'Dumb and Dumber', 'The Big Lebowski', 'Ace Ventura: Pet Detective'),
    'Name a 1990s action movie': ('The Matrix', 'Terminator 2: Judgment Day', 'Jurassic Park', 'Speed', 'Independence Day'),
    'Name a 1990s horror movie': ('Scream', 'The Silence of the Lambs', 'The Blair Witch Project', 'The Sixth Sense', 'The Mummy'),
    'Name a 1990s drama': ('The Shawshank Redemption', 'Forrest Gump', 'Titanic', "Schindler's List", 'Good Will Hunting'),
    'Name a 1990s romantic movie': ('Titanic', 'Pretty Woman', 'Ghost', "You've Got Mail", 'Sleepless in Seattle'),
    'Name a 1990s thriller': ('The Silence of the Lambs', 'Se7en/Seven', 'Fight Club', 'The Sixth Sense', 'The Usual Suspects'),
    'Name a 2000s comedy': ('The Hangover', 'Superbad', 'Mean Girls', 'Step Brothers', 'Anchorman: The Legend of Ron Burgundy'),
    'Name a 2000s action movie': ('The Dark Knight', 'Gladiator', 'Transformers', 'Iron Man', 'Batman Begins'),
    'Name a 2000s horror movie': ('Saw', 'Paranormal Activity', 'The Ring', 'Shaun of the Dead', '28 Days Later'),
    'Name a 2000s drama': ('The Departed', 'Gladiator', 'A Beautiful Mind', 'Million Dollar Baby', 'There Will Be Blood'),
    'Name a 2000s romantic movie': ('The Notebook', 'Twilight', 'Eternal Sunshine of the Spotless Mind', 'Love Actually', 'Pride & Prejudice'),
    'Name a 2000s thriller': ('The Departed', 'No Country for Old Men', 'Memento', 'The Prestige', 'Taken'),
    'Name a 2010s comedy': ('Bridesmaids', '21 Jump Street', 'Toy Story 3', 'Ted', 'We\'re the Millers'),
    'Name a 2010s action movie': ('Inception', 'The Avengers', 'Mad Max: Fury Road', 'John Wick', 'Avengers: Endgame'),
    'Name a 2010s horror movie': ('Get Out', 'It', 'The Conjuring', 'A Quiet Place', 'Hereditary'),
    'Name a 2010s drama': ('The Social Network', 'Joker', 'Whiplash', 'The King\'s Speech', '12 Years a Slave'),
    'Name a 2010s romantic movie': ('La La Land', 'The Fault in Our Stars', 'Crazy Rich Asians', 'Valentine\'s Day', 'Silver Linings Playbook'),
    'Name a 2010s thriller': ('Gone Girl', 'Shutter Island', 'Get Out', 'Prisoners', 'Argo'),
    'Name a movie with the word "love" in its title': ('Crazy, Stupid, Love', 'Shakespeare in Love', 'Love Actually', 'I Love You Man', 'Punch-Drunk Love'),
    'Name a movie with the word "girl" in its title': ('Gone Girl', 'The Girl with the Dragon Tattoo', 'Girl, Interrupted', 'Jersey Girl'),
    'Name a movie with the word "life" in its title': ("It's a Wonderful Life", 'A Bug\'s Life', 'Life of Pi', 'The Secret Life of Pets', 'The Secret Life of Walter Mitty'),
    'Name a movie with the word "lady" in its title': ('Lady and the Tramp', 'My Fair Lady', 'Lady Bird', 'Lady in the Water', 'The Iron Lady'),
    'Name a movie with the word "little" in its title': ('The Little Mermaid', 'Little Miss Sunshine', 'Stuart Little', 'Little Women', 'Chicken Little'),
    'Name a movie with the word "woman" in its title': ('Wonder Woman', 'Pretty Woman', 'The Woman in Black', 'Diary of a Mad Black Woman', 'Scent of a Woman'),
    'Name a movie with a one-word title': ('Titanic', 'Avatar', 'Frozen', 'Jaws', 'Gladiator'),
    'Name a movie with a number in its title': ('Toy Story 3', '300', 'Spider-Man 2', 'The Lord of the Rings: The Two Towers', 'Ocean\'s Eleven'),
    'Name a sequel (a movie with 2, II or Part in its title)': ('The Godfather Part II', 'Toy Story 2', 'Shrek 2', 'Terminator 2: Judgment Day', 'Spider-Man 2'),
    'Name a movie with a color in its title': ('Men in Black', 'The Green Mile', 'Pirates of the Caribbean: The Curse of the Black Pearl', 'Black Panther', 'Black Swan'),
    'Name a movie whose title starts with A ("The" doesn’t count)': ('Avatar', 'The Avengers', 'Aladdin', 'Alien', 'American Pie'),
    'Name a movie whose title starts with B ("The" doesn’t count)': ('Back to the Future', 'Batman Begins', 'Braveheart', 'The Big Lebowski', 'Black Panther'),
    'Name a movie whose title starts with C ("The" doesn’t count)': ('Cars', 'Casino Royale', 'Charlie and the Chocolate Factory', 'Cast Away', 'Coco'),
    'Name a movie whose title starts with E ("The" doesn’t count)': ('E.T. the Extra-Terrestrial/E.T.', 'Elf', 'Encanto', 'Eternal Sunshine of the Spotless Mind', 'Enchanted'),
    'Name a movie whose title starts with H ("The" doesn’t count)': ('Home Alone', 'The Hangover', 'Harry Potter and the Goblet of Fire', 'The Hunger Games', 'Hot Fuzz'),
    'Name a movie whose title starts with J ("The" doesn’t count)': ('Jaws', 'Jurassic Park', 'Juno', 'Jumanji', 'The Jungle Book'),
    'Name a movie whose title starts with N ("The" doesn’t count)': ('The Notebook', 'National Treasure', 'Night at the Museum', 'No Country for Old Men', 'Napoleon Dynamite'),
    'Name a movie whose title starts with T ("The" doesn’t count)': ('Titanic', 'Toy Story', 'Transformers', 'Top Gun', 'Terminator 2: Judgment Day'),
    'Name a movie whose title starts with W ("The" doesn’t count)': ('WALL-E', 'The Wizard of Oz', 'Wonder Woman', 'Wreck-It Ralph', 'The Wolf of Wall Street'),
}
for q, names in M.items():
    pick(q, *names)

# books
pick('Name a book first published in the 1990s', "Harry Potter and the Sorcerer's Stone", 'Harry Potter and the Chamber of Secrets', 'Harry Potter and the Prisoner of Azkaban', 'Jurassic Park', 'A Game of Thrones')
pick('Name a book first published in the 1970s', 'The Shining', 'Where the Sidewalk Ends', 'Carrie', 'The Hitchhiker\'s Guide to the Galaxy', 'The Princess Bride')
pick('Name a book first published in the 1980s', 'The Alchemist', 'It', 'The Handmaid\'s Tale', 'Ender\'s Game', 'Hatchet')

# places
pick('Name a city in the United States', 'New York City', 'Los Angeles', 'Chicago', 'Miami', 'San Francisco')
pick('Name a city in Germany', 'Berlin', 'Munich', 'Hamburg', 'Frankfurt am Main', 'Köln')
pick('Name a city in Spain', 'Madrid', 'Barcelona', 'Valencia', 'Sevilla', 'Ibiza')
pick('Name a city in the United Kingdom', 'London', 'Manchester', 'Liverpool', 'Birmingham', 'Edinburgh')
pick('Name a city in India', 'Mumbai', 'Delhi', 'New Delhi', 'Bengaluru', 'Kolkata')
pick('Name a city in Italy', 'Rome', 'Milan', 'Venice', 'Florence', 'Naples')
pick('Name a city in Japan', 'Tokyo', 'Osaka', 'Kyoto', 'Hiroshima', 'Yokohama')
pick('Name a city in Mexico', 'Mexico City', 'Cancún', 'Tijuana', 'Guadalajara', 'Acapulco de Juárez')
pick('Name a city in the Netherlands', 'Amsterdam', 'Rotterdam', 'The Hague', 'Utrecht', 'Eindhoven')
pick('Name a city in Russia', 'Moscow', 'Saint Petersburg', 'Sochi', 'Vladivostok', 'Novosibirsk')
pick('Name a city in Brazil', 'Rio de Janeiro', 'São Paulo', 'Brasília', 'Salvador', 'Manaus')
pick('Name a city in Canada', 'Toronto', 'Vancouver', 'Montréal', 'Ottawa', 'Calgary')
pick('Name a city in China', 'Beijing', 'Shanghai', 'Wuhan', 'Guangzhou', 'Shenzhen')
pick('Name a city in France', 'Paris', 'Marseille', 'Lyon', 'Nice', 'Bordeaux')
pick('Name a city in Australia', 'Sydney', 'Melbourne', 'Brisbane', 'Perth', 'Canberra')
pick('Name a city or town in California', 'Los Angeles', 'San Francisco', 'San Diego', 'Sacramento', 'San Jose')
pick('Name a city or town in Florida', 'Miami', 'Orlando', 'Tampa', 'Jacksonville', 'Tallahassee')
pick('Name a city or town in Illinois', 'Chicago', 'Springfield', 'Naperville', 'Peoria', 'Aurora')
pick('Name a city or town in Massachusetts', 'Boston', 'Cambridge', 'Worcester', 'Salem', 'Springfield')
pick('Name a city or town in New Jersey', 'Newark', 'Jersey City', 'Atlantic City', 'Hoboken', 'Trenton')
pick('Name a city or town in New York', 'New York City', 'Buffalo', 'Albany', 'Rochester', 'Syracuse')
pick('Name a city or town in Pennsylvania', 'Philadelphia', 'Pittsburgh', 'Harrisburg', 'Scranton', 'Allentown')
pick('Name a city or town in Texas', 'Houston', 'Dallas', 'Austin', 'San Antonio', 'El Paso')
pick('Name a city or town in Washington', 'Seattle', 'Spokane', 'Tacoma', 'Olympia', 'Bellevue')
pick('Name a city with more than a million people', 'Tokyo', 'New York City', 'London', 'Paris', 'Los Angeles')
pick('Name a city in Europe', 'London', 'Paris', 'Rome', 'Berlin', 'Madrid')
pick('Name a city in South America', 'Rio de Janeiro', 'São Paulo', 'Buenos Aires', 'Lima', 'Bogotá')
pick('Name a city in Africa', 'Cairo', 'Cape Town', 'Lagos', 'Johannesburg', 'Nairobi')
pick('Name a city in Asia', 'Tokyo', 'Beijing', 'Shanghai', 'Hong Kong', 'Seoul')
pick('Name a city in Central America or the Caribbean', 'Havana', 'San Juan', 'Panama City', 'Kingston', 'Santo Domingo')
pick('Name a city in Southeast Asia', 'Bangkok', 'Singapore', 'Manila', 'Ho Chi Minh City', 'Jakarta')
pick('Name a city in the Middle East', 'Dubai', 'Jerusalem', 'Istanbul', 'Tehran', 'Baghdad')
pick('Name a city or town anywhere in the world', 'New York City', 'London', 'Paris', 'Tokyo', 'Los Angeles')
pick('Name a state, province or regional capital anywhere in the world', 'Sacramento', 'Austin', 'Toronto', 'Boston', 'Atlanta')
pick('Name a city with between 100,000 and 1 million people', 'Boston', 'Seattle', 'Miami', 'Denver', 'Las Vegas')

# answers that only sound famous: racehorses and cattle breeds named after
# places or words. They go to the bottom of Duke.
P['_down'] = {
    'Name a mammal': ['Devon', 'Citation', 'Durham', 'Omaha', 'Walking horse', 'Wild ass', 'Mara'],
    'Name an animal whose name starts with U, V, W, X, Y or Z': ['Walking horse', 'Welsh Black', 'White-eye', 'Weaver', 'Wild ass', 'Water penny', 'War Admiral', 'Wax scale'],
    'Name a tool': ['Hawk', 'Fuller', 'Story stick', 'Shooting board'],
}

if __name__ == '__main__':
    print(json.dumps(P, ensure_ascii=False, indent=1))
