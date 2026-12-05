
/* =====================================================================================
   18. TRIVIA NIGHT + BAR GAMES
       Trivia Night (hosted, 4 teams, category picks, "Name That Tune" with the player's own songs,
       final wager) · beer pong · shuffleboard · air hockey · skee-ball · Pop-A-Shot · claw machine
       giant Jenga · giant Connect Four · cricket darts · arcade cabinets (Breakout / Snake / Racer) · jukebox
   ===================================================================================== */
// [question, [correct, wrong, wrong, wrong]] — answers are shuffled at runtime
const TRIVIA_BANK = {
  'Tampa Bay': [
    ['Ybor City was founded in 1886 as a cigar town by which businessman?', ['Vicente Martinez-Ybor', 'Henry B. Plant', 'Hamilton Disston', 'José Martí']],
    ['Tampa’s Gasparilla festival celebrates a legendary…', ['Pirate', 'Cigar baron', 'Spanish general', 'Astronaut']],
    ['What is the name of Tampa Bay’s NHL team?', ['Lightning', 'Thunder', 'Storm', 'Panthers']],
    ['Which bridge carries I-275 across Old Tampa Bay?', ['Howard Frankland', 'Sunshine Skyway', 'Gandy', 'Courtney Campbell']],
    ['Clearwater Beach’s famous sunset celebration happens at Pier…', ['60', '19', '99', '7']],
    ['The Tampa-style Cuban sandwich traditionally adds which meat?', ['Genoa salami', 'Turkey', 'Chorizo', 'Bacon']],
    ['The silver minarets at the University of Tampa topped which 1891 building?', ['Tampa Bay Hotel', 'Ybor Opera House', 'Tampa Theatre', 'Columbia Restaurant']],
    ['Which Tampa neighborhood is famous for free-roaming chickens?', ['Ybor City', 'Hyde Park', 'Seminole Heights', 'Channelside']],
    ['The Sunshine Skyway links St. Petersburg with which county?', ['Manatee', 'Pasco', 'Polk', 'Sarasota']],
    ['Which QB led the Bucs to their first Super Bowl win (XXXVII)?', ['Brad Johnson', 'Tom Brady', 'Doug Williams', 'Trent Dilfer']],
    ['Tampa Cuban bread traditionally has what pressed into the top crust?', ['A palmetto frond', 'Sesame seeds', 'Cornmeal', 'A pickle slice']],
    ['The world’s first scheduled airline (1914) flew between St. Petersburg and…', ['Tampa', 'Orlando', 'Sarasota', 'Key West']],
    ['Tampa’s waterfront Bayshore Boulevard is known for its very long…', ['Sidewalk', 'Pier', 'Drawbridge', 'Monorail']],
  ],
  'Hip-Hop & R&B': [
    ['Hip-hop was born in the 1970s in which NYC borough?', ['The Bronx', 'Brooklyn', 'Queens', 'Staten Island']],
    ['Who released the album “Thriller” (1982)?', ['Michael Jackson', 'Prince', 'Lionel Richie', 'Stevie Wonder']],
    ['Which group had the 1999 hit “No Scrubs”?', ['TLC', 'Destiny’s Child', 'SWV', 'En Vogue']],
    ['“Love On Top” (2011) is a song by…', ['Beyoncé', 'Rihanna', 'Ciara', 'Alicia Keys']],
    ['Who released “To Pimp a Butterfly” (2015)?', ['Kendrick Lamar', 'J. Cole', 'Drake', 'Kanye West']],
    ['OutKast came out of which city?', ['Atlanta', 'Houston', 'Memphis', 'New Orleans']],
    ['Which group released “Rapper’s Delight” (1979)?', ['The Sugarhill Gang', 'Run-DMC', 'Public Enemy', 'N.W.A']],
    ['Usher’s 2004 hit “Yeah!” featured Lil Jon and…', ['Ludacris', 'T.I.', 'Nelly', 'Pitbull']],
    ['The 1994 hit “Juicy” was by which rapper?', ['The Notorious B.I.G.', 'Nas', 'Tupac', 'Jay-Z']],
    ['Lauryn Hill’s 1998 solo debut was “The Miseducation of…”', ['Lauryn Hill', 'The Fugees', 'Hip-Hop', 'Ms. Hill']],
    ['Rick Ross was raised in which Florida metro?', ['Miami', 'Tampa', 'Orlando', 'Jacksonville']],
    ['The Roland TR-808 is a classic…', ['Drum machine', 'Turntable', 'Microphone', 'Mixing desk']],
    ['Which Afrobeats star released “Essence” (2020)?', ['Wizkid', 'Burna Boy', 'Davido', 'Rema']],
  ],
  'House & EDM': [
    ['House music was born in the early ’80s in which city?', ['Chicago', 'New York', 'Ibiza', 'London']],
    ['Techno is usually credited to which city?', ['Detroit', 'Berlin', 'Chicago', 'Manchester']],
    ['What tempo range is typical for house music?', ['120–130 BPM', '60–80 BPM', '160–175 BPM', '90–100 BPM']],
    ['The DJ skill of matching two tracks’ tempos is called…', ['Beatmatching', 'Sampling', 'Mastering', 'Looping']],
    ['The Chicago club that gave house music its name was…', ['The Warehouse', 'Studio 54', 'The Loft', 'Paradise Garage']],
    ['Daft Punk come from which country?', ['France', 'Germany', 'Belgium', 'Netherlands']],
    ['“Levels” (2011) was a hit for which DJ?', ['Avicii', 'Tiësto', 'David Guetta', 'Skrillex']],
    ['Which electronic music festival is held in Miami every March?', ['Ultra', 'Tomorrowland', 'Coachella', 'EDC']],
    ['In EDM, the “drop” is…', ['When the beat and bass hit after a buildup', 'A quiet outro', 'A DJ’s last song', 'A tempo change']],
    ['Calvin Harris is from which country?', ['Scotland', 'Ireland', 'England', 'Wales']],
    ['“Four on the floor” means…', ['A kick drum on every beat', 'Four DJs at once', 'A four-bar loop', 'Dancing on four counts']],
    ['Amapiano originated in which country?', ['South Africa', 'Nigeria', 'Ghana', 'Kenya']],
    ['On a DJ mixer, the crossfader blends between…', ['Two decks', 'Bass and treble', 'Mic and music', 'Left and right speakers']],
  ],
  'Sports': [
    ['The Lightning won back-to-back Stanley Cups in…', ['2020 & 2021', '2004 & 2005', '2015 & 2016', '2010 & 2011']],
    ['Who quarterbacked the Bucs to the Super Bowl LV title?', ['Tom Brady', 'Jameis Winston', 'Baker Mayfield', 'Brad Johnson']],
    ['How many players does each side have on the field in soccer?', ['11', '10', '12', '9']],
    ['A perfect game in ten-pin bowling scores…', ['300', '200', '250', '100']],
    ['What’s the highest score possible with three darts?', ['180', '150', '171', '200']],
    ['How many points is a touchdown worth before the extra point?', ['6', '7', '5', '3']],
    ['Michael Jordan won six NBA titles with which team?', ['Chicago Bulls', 'Washington Wizards', 'L.A. Lakers', 'Boston Celtics']],
    ['Which country has won the most FIFA World Cups?', ['Brazil', 'Germany', 'Italy', 'Argentina']],
    ['In tennis, a score of zero is called…', ['Love', 'Nil', 'Deuce', 'Zip']],
    ['In 8-ball, which ball must be pocketed last?', ['The 8-ball', 'The cue ball', 'The 1-ball', 'The 15-ball']],
    ['The Lombardi Trophy is awarded in which sport?', ['American football', 'Baseball', 'Hockey', 'Basketball']],
    ['In golf, one under par on a hole is a…', ['Birdie', 'Bogey', 'Eagle', 'Albatross']],
    ['How many strikes make a strikeout in baseball?', ['3', '4', '2', '5']],
  ],
  'Movies & TV': [
    ['In “Scarface” (1983), Tony Montana builds his empire in…', ['Miami', 'Tampa', 'Havana', 'New York']],
    ['Which TV series follows chemistry teacher Walter White?', ['Breaking Bad', 'Ozark', 'The Wire', 'Better Call Saul']],
    ['“Magic Mike” (2012) is set in which Florida city?', ['Tampa', 'Miami', 'Orlando', 'Jacksonville']],
    ['Which Disney film features the song “Let It Go”?', ['Frozen', 'Moana', 'Tangled', 'Encanto']],
    ['Who directed “Pulp Fiction”?', ['Quentin Tarantino', 'Martin Scorsese', 'Spike Lee', 'Steven Spielberg']],
    ['In “The Matrix”, Neo takes which color pill?', ['Red', 'Blue', 'Green', 'White']],
    ['Which show is set in Hawkins, Indiana?', ['Stranger Things', 'Riverdale', 'Euphoria', 'The Office']],
    ['Crockett’s partner in “Miami Vice” is…', ['Tubbs', 'Riggs', 'Murtaugh', 'Starsky']],
    ['Which film won Best Picture at the 2020 Oscars?', ['Parasite', '1917', 'Joker', 'Green Book']],
    ['“Black Panther” is set in which fictional nation?', ['Wakanda', 'Genovia', 'Zamunda', 'Latveria']],
    ['The friends in “Friends” hang out at which café?', ['Central Perk', 'Monk’s', 'The Max', 'Luke’s']],
    ['Which movie made the line “Here’s looking at you, kid” famous?', ['Casablanca', 'Gone with the Wind', 'Citizen Kane', 'The Godfather']],
  ],
  'Science & Nature': [
    ['What is the chemical symbol for gold?', ['Au', 'Ag', 'Gd', 'Go']],
    ['Which planet is known as the Red Planet?', ['Mars', 'Venus', 'Jupiter', 'Mercury']],
    ['Florida’s manatees are also nicknamed…', ['Sea cows', 'Sea lions', 'Sea dogs', 'Sea pigs']],
    ['At sea level, water boils at what temperature (°F)?', ['212', '180', '200', '232']],
    ['Which is the largest planet in our solar system?', ['Jupiter', 'Saturn', 'Neptune', 'Earth']],
    ['How many bones are in the adult human body?', ['206', '186', '256', '306']],
    ['Plants absorb which gas from the air for photosynthesis?', ['Carbon dioxide', 'Oxygen', 'Nitrogen', 'Helium']],
    ['Which part of the cell is called its powerhouse?', ['Mitochondria', 'Nucleus', 'Ribosome', 'Membrane']],
    ['Hurricane categories use which scale?', ['Saffir–Simpson', 'Richter', 'Fujita', 'Beaufort']],
    ['Florida’s red tide is caused by…', ['An algae bloom', 'Iron in the sand', 'Sunset reflections', 'Red seaweed washing up']],
    ['What is the hardest natural substance?', ['Diamond', 'Quartz', 'Titanium', 'Granite']],
    ['Light from the Sun takes about how long to reach Earth?', ['8 minutes', '8 seconds', '8 hours', '1 day']],
  ],
  'Geography': [
    ['What is the capital of Florida?', ['Tallahassee', 'Tampa', 'Orlando', 'Miami']],
    ['Which ocean lies off Florida’s east coast?', ['Atlantic', 'Pacific', 'Indian', 'Arctic']],
    ['What is the smallest country by area?', ['Vatican City', 'Monaco', 'San Marino', 'Malta']],
    ['Mount Everest sits on the border of Nepal and…', ['China', 'India', 'Bhutan', 'Pakistan']],
    ['Which is the largest US state by area?', ['Alaska', 'Texas', 'California', 'Montana']],
    ['What is the capital of Cuba?', ['Havana', 'Santiago', 'Varadero', 'Camagüey']],
    ['What is the capital of Puerto Rico?', ['San Juan', 'Ponce', 'Mayagüez', 'Bayamón']],
    ['The Overseas Highway ends in which city?', ['Key West', 'Key Largo', 'Marathon', 'Islamorada']],
    ['Lake Okeechobee is in which state?', ['Florida', 'Georgia', 'Alabama', 'Louisiana']],
    ['Which river is traditionally called the world’s longest?', ['Nile', 'Amazon', 'Mississippi', 'Yangtze']],
    ['Which country is home to Machu Picchu?', ['Peru', 'Mexico', 'Chile', 'Bolivia']],
    ['Which US state is nicknamed the Sunshine State?', ['Florida', 'California', 'Arizona', 'Hawaii']],
  ],
  'Food & Drink': [
    ['What is Florida’s official state beverage?', ['Orange juice', 'Sweet tea', 'Lemonade', 'Coffee']],
    ['A classic mojito is made with which spirit?', ['Rum', 'Vodka', 'Gin', 'Tequila']],
    ['Tequila is distilled from which plant?', ['Blue agave', 'Sugarcane', 'Cactus fruit', 'Corn']],
    ['Guacamole is mainly made from…', ['Avocado', 'Green peas', 'Lime', 'Cucumber']],
    ['Paella comes from which country?', ['Spain', 'Italy', 'Mexico', 'Portugal']],
    ['Key lime pie is the official pie of which state?', ['Florida', 'Georgia', 'Texas', 'Hawaii']],
    ['Cafecito is a sweet espresso tradition from…', ['Cuba', 'Italy', 'Brazil', 'Colombia']],
    ['Traditional sake is brewed from…', ['Rice', 'Barley', 'Potatoes', 'Plums']],
    ['Classic Genovese pesto uses which nuts?', ['Pine nuts', 'Peanuts', 'Cashews', 'Almonds']],
    ['A Cuban sandwich is pressed on a…', ['Plancha', 'Waffle iron', 'Rotisserie', 'Tandoor']],
    ['Which grain is the base of most whiskey in Kentucky bourbon?', ['Corn', 'Rice', 'Oats', 'Quinoa']],
    ['Sushi rice is seasoned with…', ['Rice vinegar', 'Soy sauce', 'Lemon juice', 'Fish sauce']],
  ],
  'History': [
    ['What year was the Declaration of Independence signed?', ['1776', '1789', '1812', '1765']],
    ['A “lector” in Ybor’s cigar factories would…', ['Read aloud to the rollers', 'Inspect tobacco leaves', 'Run the payroll', 'Light the cigars']],
    ['Who was the first President of the United States?', ['George Washington', 'John Adams', 'Thomas Jefferson', 'Benjamin Franklin']],
    ['The Berlin Wall fell in…', ['1989', '1991', '1985', '1979']],
    ['Florida became a US state in…', ['1845', '1821', '1861', '1898']],
    ['Which Spanish explorer reached Florida in 1513?', ['Juan Ponce de León', 'Hernando de Soto', 'Christopher Columbus', 'Hernán Cortés']],
    ['Apollo 11 landed on the Moon in…', ['1969', '1972', '1965', '1959']],
    ['Teddy Roosevelt’s Rough Riders camped in Tampa before which war?', ['Spanish–American War', 'Civil War', 'World War I', 'War of 1812']],
    ['Which Cuban independence hero gave famous speeches in Ybor City?', ['José Martí', 'Fidel Castro', 'Che Guevara', 'Antonio Maceo']],
    ['Who made the first successful powered airplane flight in 1903?', ['The Wright brothers', 'Amelia Earhart', 'Charles Lindbergh', 'Henry Ford']],
    ['World War II ended in…', ['1945', '1944', '1946', '1939']],
    ['Which ancient wonder still stands today?', ['Great Pyramid of Giza', 'Colossus of Rhodes', 'Hanging Gardens', 'Lighthouse of Alexandria']],
  ],
  'Pop Culture': [
    ['In the games, Mario’s brother is…', ['Luigi', 'Wario', 'Toad', 'Yoshi']],
    ['What does “GOAT” stand for?', ['Greatest of All Time', 'Got Out At Ten', 'Going On A Trip', 'Game Of All Teams']],
    ['Which video game series is set in “Vice City”?', ['Grand Theft Auto', 'Saints Row', 'Need for Speed', 'Mafia']],
    ['Which Pokémon is the franchise mascot?', ['Pikachu', 'Charizard', 'Eevee', 'Bulbasaur']],
    ['In what year did the first iPhone launch?', ['2007', '2005', '2009', '2010']],
    ['Minecraft’s default player character is named…', ['Steve', 'Alex', 'Creeper', 'Notch']],
    ['Which streaming site is best known for live gaming (purple logo)?', ['Twitch', 'Vimeo', 'Hulu', 'Pinterest']],
    ['The “Mona Lisa” hangs in which museum?', ['The Louvre', 'The Met', 'The Prado', 'The Uffizi']],
    ['The Fresh Prince of Bel-Air was born and raised in…', ['West Philadelphia', 'Brooklyn', 'Compton', 'Detroit']],
    ['Which app is best known for short vertical videos and dance trends?', ['TikTok', 'LinkedIn', 'Reddit', 'Snapchat Maps']],
    ['Which emoji is officially named “Face with Tears of Joy”?', ['😂', '😭', '🤣', '😅']],
    ['Who is the “Queen of Pop”?', ['Madonna', 'Cher', 'Britney Spears', 'Lady Gaga']],
  ],
};
const TRIVIA_CATS = Object.keys(TRIVIA_BANK);
const RIVALS = [['Quizteama Aguilera', 0.5], ['Let’s Get Quizzical', 0.58], ['The Bay Brainiacs', 0.64]];
function triviaQs(cat, n, used) { const pool = TRIVIA_BANK[cat].filter(q => !used.has(q[0])).sort(() => Math.random() - 0.5).slice(0, n);
  return pool.map(([q, a]) => { used.add(q); const o = [0, 1, 2, 3].sort(() => Math.random() - 0.5); return { q, a: o.map(i => a[i]), c: o.indexOf(0), cat }; }); }
/** Play a short clip of one of the player's songs (Name That Tune) while ducking the bar music. */
function previewSong(song, at, dur) {
  if (!song || AUDIO.songFail || !AUDIO.ready) return false;
  songURL(song).then(url => { const a = AUDIO._preview || (AUDIO._preview = new Audio()); a.src = url; a.volume = clamp(CFG.volume * Math.max(0.35, CFG.music), 0, 1);
    a.addEventListener('loadedmetadata', () => { try { a.currentTime = at; } catch (e) { /* ignore */ } a.play().catch(() => { }); }, { once: true }); a.load();
    clearTimeout(AUDIO._prevT); AUDIO._prevT = setTimeout(() => a.pause(), dur * 1000); AUDIO.duckUntil = performance.now() + dur * 1000 + 300; }).catch(() => { });
  return true;
}
function stopPreview() { if (AUDIO._preview) AUDIO._preview.pause(); AUDIO.duckUntil = 0; }

MINIGAMES.trivia = (o = {}) => {
  const night = !!o.night, used = new Set();
  const teams = [{ name: 'DJ TILEO & the Decks', you: true, s: 0, skill: 0 }, ...(night ? RIVALS : [['Buzztime Players', 0.55]]).map(([name, skill]) => ({ name, s: 0, skill }))];
  const g = { title: night ? 'TRIVIA NIGHT · Brandon Ale House' : 'BAR TRIVIA · Buzztime', help: 'Answer with 1–4 or tap · faster answers earn a speed bonus', phase: night ? 'intro' : 'q', round: 0, qs: [], i: 0, t: 15, pick: -1, rev: 0, cats: [], wager: 0, last: '', clipOK: night && SONGS.length >= 4 && !AUDIO.songFail,
    buttons: [['Digit1', '1'], ['Digit2', '2'], ['Digit3', '3'], ['Digit4', '4'], ['Space', 'NEXT']] };
  const ROUNDS = night ? ['pick', 'pick', g.clipOK ? 'tune' : 'pick', 'final'] : ['quick'];
  const me = teams[0];
  const startRound = () => {
    const kind = ROUNDS[g.round];
    if (kind === 'quick') { g.qs = TRIVIA_CATS.slice().sort(() => Math.random() - 0.5).slice(0, 8).flatMap(c => triviaQs(c, 1, used)); g.phase = 'q'; g.i = 0; g.t = 15; g.pts = 1; }
    else if (kind === 'pick') { g.cats = TRIVIA_CATS.filter(c => !g.done || !g.done.includes(c)).sort(() => Math.random() - 0.5).slice(0, 3); g.phase = 'cat'; }
    else if (kind === 'tune') { const pool = SONGS.slice().sort(() => Math.random() - 0.5).slice(0, 4);
      g.qs = pool.map(s => { const opts = [s, ...SONGS.filter(x => x !== s).sort(() => Math.random() - 0.5).slice(0, 3)].sort(() => Math.random() - 0.5); return { q: 'Name That Tune — which track is playing?', a: opts.map(x => x.title), c: opts.indexOf(s), song: s, cat: 'Name That Tune' }; });
      g.phase = 'q'; g.i = 0; g.t = 18; g.pts = 3; g.clipNow = true; }
    else if (kind === 'final') { g.finalCat = TRIVIA_CATS[Math.floor(Math.random() * TRIVIA_CATS.length)]; g.qs = triviaQs(g.finalCat, 1, used); g.wager = Math.max(0, Math.floor(me.s / 2)); g.phase = 'wager'; }
  };
  const rivalsAnswer = (Q) => { for (const t of teams) if (!t.you) { const p = t.skill * (Q.song ? 0.7 : 1) - (Q.cat === 'Tampa Bay' ? 0.08 : 0); if (Math.random() < p) t.s += g.pts + (Math.random() < 0.3 ? 1 : 0); } };
  const answer = k => {
    if (g.rev > 0 || g.over || g.phase !== 'q') return; const Q = g.qs[g.i]; g.pick = k; g.rev = 1.6; stopPreview();
    const ok = k === Q.c, fast = 15 - g.t < 4 && !Q.song;
    if (g.phase === 'q' && ROUNDS[g.round] === 'final') { me.s += ok ? g.wager : -g.wager; for (const t of teams) if (!t.you) { const w = Math.floor(t.s * (0.3 + Math.random() * 0.5)); t.s += Math.random() < t.skill ? w : -w; } g.last = ok ? `Correct! +${g.wager}` : `Wrong — −${g.wager}`; AUDIO.click(0.12, ok ? 1500 : 300); return; }
    if (ok) { me.s += g.pts + (fast ? 1 : 0); g.last = fast ? `Correct! +${g.pts} +1 speed bonus` : `Correct! +${g.pts}`; AUDIO.click(0.12, 1500); } else { g.last = 'Nope!'; AUDIO.click(0.12, 300); }
    rivalsAnswer(Q);
  };
  const nextQ = () => {
    g.i++; g.pick = -1; g.t = ROUNDS[g.round] === 'tune' ? 18 : 15; g.clipNow = ROUNDS[g.round] === 'tune';
    if (g.i >= g.qs.length) { g.round++; if (g.round >= ROUNDS.length) return finish(); g.phase = 'board'; }
  };
  const finish = () => {
    stopPreview(); const rank = [...teams].sort((a, b) => b.s - a.s), place = rank.indexOf(me) + 1;
    if (night) mgResult(place === 1, place === 1 ? '🏆 TRIVIA CHAMPIONS!' : `${['', '1st', '2nd', '3rd', '4th'][place]} place`, place === 1 ? `${me.s} pts · $100 bar tab + bragging rights` : place === 2 ? `${me.s} pts · $25 runner-up prize` : `${me.s} pts — ${rank[0].name} took it`, { prize: place === 1 ? 100 : place === 2 ? 25 : 0, mood: place === 1 ? 18 : place === 2 ? 8 : 3, fame: place === 1 ? 2 : 0 });
    else { const win = me.s > teams[1].s; mgResult(win, win ? 'YOU TOPPED THE BOARD!' : `${me.s} vs ${teams[1].s}`, win ? `${me.s} pts · free appetizer ($20)` : 'The regulars edged you out', { prize: win ? 20 : 0, mood: win ? 10 : 3 }); }
  };
  g.update = dt => {
    if (g.over) return;
    if (g.phase === 'q') {
      const Q = g.qs[g.i]; if (Q && Q.song && g.clipNow) { g.clipNow = false; const at = Math.min(Q.song.dur - 12, 30 + Math.random() * Math.max(5, Q.song.dur - 60)); if (!previewSong(Q.song, at, 9)) g.last = '(audio unavailable — guess!)'; }
      if (g.rev > 0) { g.rev -= dt; if (g.rev <= 0) nextQ(); } else { g.t -= dt; if (g.t <= 0) answer(-1); }
    }
  };
  g.key = k => {
    if (overKey(g)) return;
    if (g.phase === 'intro' || g.phase === 'board') { if (k === 'Space' || k === 'Enter') { g.phase = 'pre'; startRound(); } return; }
    if (g.phase === 'cat') { const m = k.match(/Digit([1-3])/); if (m) { const c = g.cats[+m[1] - 1]; (g.done = g.done || []).push(c); g.qs = triviaQs(c, 5, used); g.phase = 'q'; g.i = 0; g.t = 15; g.pts = 2; } return; }
    if (g.phase === 'wager') { if (k === 'ArrowLeft' || k === 'KeyA') g.wager = Math.max(0, g.wager - 1); if (k === 'ArrowRight' || k === 'KeyD') g.wager = Math.min(Math.max(0, me.s), g.wager + 1); if (k === 'Space' || k === 'Enter') { g.phase = 'q'; g.i = 0; g.t = 20; } return; }
    const m = k.match(/Digit([1-4])/); if (m) answer(+m[1] - 1);
  };
  const boxes = [[70, 250], [410, 250], [70, 350], [410, 350]];
  g.pointer = (t, px, py) => { if (t !== 'down') return; if (overKey(g)) return;
    if (g.phase === 'intro' || g.phase === 'board' || g.phase === 'wager') { if (g.phase === 'wager' && py < 300) { g.wager = clamp(Math.round((px - 200) / 400 * me.s), 0, Math.max(0, me.s)); return; } g.key('Space'); return; }
    if (g.phase === 'cat') { for (let i = 0; i < 3; i++) if (py > 170 + i * 95 && py < 245 + i * 95) g.key('Digit' + (i + 1)); return; }
    boxes.forEach(([bx, by], k) => { if (px > bx && px < bx + 320 && py > by && py < by + 86) answer(k); }); };
  const board = (x) => { RR(x, 590, 14, 200, 30 + teams.length * 26, 12, 'rgba(255,255,255,0.05)'); [...teams].sort((a, b) => b.s - a.s).forEach((t, i) => { T(x, (t.you ? '★ ' : '') + t.name, 600, 34 + i * 26, 13, t.you ? '#ffd166' : '#ccc', 'left', 150); T(x, String(t.s), 780, 34 + i * 26, 15, '#fff', 'right'); }); };
  g.draw = x => {
    const bz = LIFE.buzz > 64 ? 3 : 0;
    if (g.phase === 'intro') { T(x, '🎤 TRIVIA NIGHT', 400, 80, 40, '#ffd166'); wrapT(x, 'Host: “Welcome to Hospitality Night at the Brandon Ale House! Four teams tonight — two category rounds, a Name That Tune round, and a final wager. Phones away!”', 400, 150, 640, 18, '#fff');
      teams.forEach((t, i) => T(x, (t.you ? '★ ' : '') + t.name, 400, 260 + i * 32, 18, t.you ? '#ffd166' : '#4fd8e8')); T(x, 'SPACE / tap to start Round 1', 400, 440, 15, '#aaa'); drawOver(x); return; }
    if (g.phase === 'board') { T(x, `After Round ${g.round}`, 400, 70, 30, '#ffd166'); [...teams].sort((a, b) => b.s - a.s).forEach((t, i) => { RR(x, 200, 120 + i * 60, 400, 48, 10, t.you ? 'rgba(255,209,102,0.18)' : 'rgba(255,255,255,0.05)'); T(x, `${i + 1}. ${t.name}`, 220, 144 + i * 60, 18, t.you ? '#ffd166' : '#fff', 'left'); T(x, String(t.s), 580, 144 + i * 60, 22, '#fff', 'right'); });
      T(x, ROUNDS[g.round] === 'tune' ? 'Next: 🎵 NAME THAT TUNE (3 pts each)' : ROUNDS[g.round] === 'final' ? 'Next: 💰 FINAL WAGER' : 'Next: pick a category', 400, 400, 17, '#4fd8e8'); T(x, 'SPACE / tap to continue', 400, 450, 14, '#aaa'); drawOver(x); return; }
    if (g.phase === 'cat') { T(x, `Round ${g.round + 1} — choose a category`, 400, 90, 26, '#ffd166'); g.cats.forEach((c, i) => { RR(x, 200, 170 + i * 95, 400, 75, 14, '#1a1a2a', '#4fd8e8'); T(x, `${i + 1}  ${c}`, 400, 207 + i * 95, 22, '#fff'); }); board(x); drawOver(x); return; }
    if (g.phase === 'wager') { T(x, '💰 FINAL WAGER', 400, 80, 34, '#ffd166'); T(x, `Category: ${g.finalCat}`, 400, 130, 20, '#4fd8e8'); T(x, `Your score: ${me.s}`, 400, 175, 16, '#ccc');
      RR(x, 200, 230, 400, 14, 7, '#222'); RR(x, 200, 230, 400 * (me.s > 0 ? g.wager / me.s : 0), 14, 7, '#ff3e9a'); T(x, `Wager: ${g.wager}`, 400, 280, 30, '#fff'); T(x, '←/→ adjust · SPACE lock it in', 400, 330, 15, '#aaa'); board(x); drawOver(x); return; }
    const Q = g.qs[Math.min(g.i, g.qs.length - 1)]; if (!Q) { drawOver(x); return; }
    T(x, `${Q.cat}${ROUNDS[g.round] === 'final' ? ' · FINAL' : ''} · Q${Math.min(g.i + 1, g.qs.length)}/${g.qs.length}`, 290, 28, 15, '#4fd8e8', 'center', 560); board(x);
    if (Q.song) { const pulse = 0.5 + 0.5 * Math.sin(MG.t * 8); x.fillStyle = `rgba(255,62,154,${0.3 + pulse * 0.4})`; for (let k = 0; k < 16; k++) { const h = 10 + Math.abs(Math.sin(MG.t * 6 + k)) * 40; x.fillRect(110 + k * 22, 150 - h / 2, 14, h); } T(x, '🎵', 70, 150, 34, '#fff'); }
    wrapT(x, scramble(Q.q), 290 + jit(bz), Q.song ? 90 : 110, 520, 20, '#fff');
    Q.a.forEach((a, k) => { const [bx, by] = boxes[k]; const col = g.rev > 0 ? (k === Q.c ? '#1f7a3a' : k === g.pick ? '#7a1f1f' : '#1a1a2a') : '#1a1a2a'; RR(x, bx, by, 320, 86, 14, col, '#4fd8e8'); T(x, `${k + 1}`, bx + 26, by + 43, 22, '#ffd166'); T(x, scramble(a), bx + 175, by + 43 + jit(bz * 0.6), 17, '#fff', 'center', 270); });
    const tmax = ROUNDS[g.round] === 'final' ? 20 : Q.song ? 18 : 15; RR(x, 70, 455, 660, 10, 5, '#222'); RR(x, 70, 455, 660 * clamp(g.t / tmax, 0, 1), 10, 5, g.t < 4 ? '#ff5a5a' : '#ffd166');
    if (g.rev > 0) T(x, g.last, 400, 485, 16, g.last.startsWith('Correct') ? '#3dff7a' : '#ff6b6b');
    drawOver(x);
  };
  g.quitResult = null; g.cleanup = stopPreview;
  if (!night) startRound();
  return g;
};

/* ---------- shared bits for throw/slide games ---------- */
const oscPow = (t, sp = 1.25) => 0.5 - 0.5 * Math.cos(t * sp * Math.PI);
function powerBar(x, v, label = 'POWER', px = 700, py = 140) { T(x, label, px, py - 18, 12, '#aaa'); RR(x, px - 12, py, 24, 220, 12, '#222'); const h = 220 * clamp(v, 0, 1); RR(x, px - 12, py + 220 - h, 24, h, 12, v > 0.85 ? '#ff5a5a' : v > 0.6 ? '#ffd166' : '#3dff7a'); }
function rivalName(id) { return { pong: 'Chad & Brenda', shuffle: 'Old Man Earl', connect4: 'Keisha', hockey: 'Marco', jenga: 'The Bachelorette Party', cricket: 'Big Mike' }[id] || 'a regular'; }

/* ---------- BEER PONG (10-cup, 2 balls a turn, balls back) ---------- */
MINIGAMES.pong = () => {
  const CUP = 15, mk = (cx, cy, dir) => { const c = []; for (let r = 0; r < 4; r++) for (let k = 0; k <= r; k++) c.push({ x: cx + (k - r / 2) * CUP * 2.05, y: cy + dir * r * CUP * 1.8, in: true }); return c; };
  const g = { title: 'BEER PONG', help: 'Aim ←/→ (or mouse) · hold SPACE for power, release to shoot · sink both = balls back · their cups = you drink', them: mk(400, 150, -1), mine: mk(400, 352, 1), turn: 'me', left: 2, hits: 0, aim: 0, pow: 0, ch: false, fly: null, msg: 'Your shot — 2 balls', wait: 0, buttons: [['ArrowLeft', '◀'], ['Space', 'SHOOT (hold)'], ['ArrowRight', '▶']] };
  const sY = y => 0.62 + 0.38 * y / 500;
  const land = (cups, x, y) => { let best = null, bd = 1e9; for (const c of cups) if (c.in) { const d = Math.hypot(c.x - x, c.y - y); if (d < bd) { bd = d; best = c; } }
    if (best && (bd < CUP * 0.8 || (bd < CUP * 1.2 && Math.random() < 0.42))) { best.in = false; return best; } return null; };
  const shoot = (who, tx, ty) => { g.fly = { who, sx: 400, sy: who === 'me' ? 490 : 10, tx, ty, t: 0 }; AUDIO.whoosh(0.25); };
  const endTurn = () => { const mine = g.turn === 'me'; if (g.hits >= 2) { g.msg = mine ? 'BALLS BACK! 🔥' : 'They get balls back…'; g.left = 2; g.hits = 0; return; } g.turn = mine ? 'them' : 'me'; g.left = 2; g.hits = 0; g.wait = 1.1; g.msg = g.turn === 'me' ? 'Your shot — 2 balls' : `${rivalName('pong')} shooting…`; };
  g.update = dt => { if (g.over) return;
    if (g.fly) { const f = g.fly; f.t += dt * 1.5; if (f.t >= 1) { const cups = f.who === 'me' ? g.them : g.mine, hit = land(cups, f.tx, f.ty); g.fly = null; g.left--;
        if (hit) { g.hits++; AUDIO.click(0.15, 600); if (f.who === 'me') { g.msg = 'SPLASH! 🍺'; AUDIO.cheer(0.25); } else { g.msg = 'They sank one — DRINK! 🍺'; LIFE.buzz = Math.min(100, LIFE.buzz + 2.2 * (0.6 + LIFE.hunger / 100 * 0.9)); } } else g.msg = f.who === 'me' ? 'Rimmed out…' : 'They missed!';
        if (!g.them.some(c => c.in)) return mgResult(true, 'YOU WIN BEER PONG! 🏆', 'The bar is chanting your name', { mood: 12, fame: 1 });
        if (!g.mine.some(c => c.in)) return mgResult(false, 'Last cup down…', `${rivalName('pong')} take the table`, { mood: -2 });
        if (g.left <= 0) endTurn(); else if (g.turn === 'them') g.wait = 0.8; } return; }
    if (g.turn === 'me') { const w = aimWobble(); if (held('ArrowLeft') || held('KeyA')) g.aim -= dt * 0.5; if (held('ArrowRight') || held('KeyD')) g.aim += dt * 0.5; g.aim = clamp(g.aim, -0.5, 0.5);
      if (held('Space') || MG.held.mgShoot) { if (!g.ch) { g.ch = true; g.pt = 0; } g.pt += dt; g.pow = oscPow(g.pt, 1.1); }
      else if (g.ch) { g.ch = false; const ww = (Math.sin(MG.t * 5.3) * 0.5 + (Math.random() - 0.5)) * 0.045 * w, a = g.aim + ww, dist = 170 + g.pow * 300; shoot('me', 400 + Math.sin(a) * dist, 490 - Math.cos(a) * dist); g.pow = 0; } }
    else { g.wait -= dt; if (g.wait <= 0) { const t = pick(g.mine.filter(c => c.in)); const sk = 20 - Math.min(4, (G.fame || 0) / 10); shoot('them', t.x + (Math.random() - 0.5) * sk * 2.2, t.y + (Math.random() - 0.5) * sk * 2.2); g.wait = 99; } } };
  g.key = k => { overKey(g); };
  g.pointer = (t, px) => { if (g.over) { if (t === 'down') overKey(g); return; } if (t === 'move' && g.turn === 'me' && !g.ch) g.aim = clamp((px - 400) / 520, -0.5, 0.5); if (t === 'down') MG.held.mgShoot = true; if (t === 'up') MG.held.mgShoot = false; };
  g.draw = x => {
    x.fillStyle = '#0b2a1a'; x.beginPath(); x.moveTo(300, 20); x.lineTo(500, 20); x.lineTo(590, 480); x.lineTo(210, 480); x.closePath(); x.fill(); x.strokeStyle = '#e8e8e8'; x.lineWidth = 3; x.stroke(); x.beginPath(); x.moveTo(400, 20); x.lineTo(400, 480); x.strokeStyle = 'rgba(255,255,255,0.25)'; x.stroke(); x.lineWidth = 1;
    for (const c of [...g.them, ...g.mine]) { if (!c.in) continue; const s = sY(c.y); x.fillStyle = '#c4161c'; x.beginPath(); x.arc(c.x, c.y, CUP * s, 0, TAU); x.fill(); x.fillStyle = '#f4f4f4'; x.beginPath(); x.arc(c.x, c.y, CUP * s * 0.78, 0, TAU); x.fill(); x.fillStyle = '#d9a440'; x.beginPath(); x.arc(c.x, c.y, CUP * s * 0.66, 0, TAU); x.fill(); }
    if (g.fly) { const f = g.fly, k = f.t, bx = lerp(f.sx, f.tx, k), by = lerp(f.sy, f.ty, k), h = Math.sin(k * Math.PI) * 110, s = sY(by); x.fillStyle = 'rgba(0,0,0,0.35)'; x.beginPath(); x.arc(bx, by, 6 * s, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(bx, by - h, 7 * s, 0, TAU); x.fill(); }
    else if (g.turn === 'me') { const d = 170 + g.pow * 300; x.setLineDash([6, 6]); x.strokeStyle = 'rgba(255,255,255,0.55)'; x.beginPath(); x.moveTo(400, 490); x.lineTo(400 + Math.sin(g.aim) * d, 490 - Math.cos(g.aim) * d); x.stroke(); x.setLineDash([]); powerBar(x, g.pow); }
    T(x, g.msg, 120, 60, 16, '#ffd166', 'center', 200); T(x, `Their cups ${g.them.filter(c => c.in).length} · Yours ${g.mine.filter(c => c.in).length}`, 120, 95, 13, '#ccc', 'center', 200); T(x, `Balls left ${g.left}`, 120, 120, 13, '#ccc'); drawOver(x); };
  return g;
};

/* ---------- TABLE SHUFFLEBOARD (to 11, hanger = 4) ---------- */
MINIGAMES.shuffle = () => {
  const X0 = 330, X1 = 470, END = 30, R = 11, Z3 = 80, Z2 = 140, Z1 = 210, FOUL = 330, DEC = 330;
  const g = { title: 'TABLE SHUFFLEBOARD', help: 'Aim ←/→ (or mouse) · hold SPACE for power · furthest puck scores · hanger off the edge = 4', me: 0, them: 0, pucks: [], turn: 'me', n: 0, ax: 400, pow: 0, ch: false, moving: false, msg: 'Your puck (red)', frame: 1, wait: 0, buttons: [['ArrowLeft', '◀'], ['Space', 'SLIDE (hold)'], ['ArrowRight', '▶']] };
  const zone = p => p.y - R < END - R * 0.9 ? 0 : p.y < END + R * 0.35 ? 4 : p.y < Z3 ? 3 : p.y < Z2 ? 2 : p.y < Z1 ? 1 : 0;
  const slide = (who, x, v, ang) => { g.pucks.push({ who, x, y: 455, vx: Math.sin(ang) * v, vy: -Math.cos(ang) * v, on: true }); g.moving = true; AUDIO.whoosh(0.2); };
  const scoreFrame = () => { const live = g.pucks.filter(p => p.on && p.y < FOUL && zone(p) > 0).sort((a, b) => a.y - b.y); if (!live.length) { g.msg = 'No score this frame'; return; }
    const lead = live[0].who, other = live.find(p => p.who !== lead), pts = live.filter(p => p.who === lead && (!other || p.y < other.y)).reduce((s, p) => s + zone(p), 0);
    if (lead === 'me') g.me += pts; else g.them += pts; g.msg = `${lead === 'me' ? 'You' : rivalName('shuffle')} score ${pts}`; AUDIO.click(0.12, lead === 'me' ? 1400 : 400); };
  g.update = dt => { if (g.over) return;
    if (g.moving) { let any = false; for (let s = 0; s < 3; s++) { const h = dt / 3;
        for (const p of g.pucks) { if (!p.on) continue; const sp = Math.hypot(p.vx, p.vy); if (sp > 0.5) { const k = Math.max(0, sp - DEC * h) / sp; p.vx *= k; p.vy *= k; p.x += p.vx * h; p.y += p.vy * h; any = true; } else p.vx = p.vy = 0;
          if (p.x < X0 + R * 0.2 || p.x > X1 - R * 0.2) { p.on = false; AUDIO.click(0.08, 250); } if (p.y < END - R * 0.9) { p.on = false; AUDIO.click(0.08, 200); } }
        for (let i = 0; i < g.pucks.length; i++) for (let j = i + 1; j < g.pucks.length; j++) { const a = g.pucks[i], b = g.pucks[j]; if (!a.on || !b.on) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
          if (d < 2 * R && d > 0) { const nx = dx / d, ny = dy / d, rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny, pen = 2 * R - d; a.x -= nx * pen / 2; a.y -= ny * pen / 2; b.x += nx * pen / 2; b.y += ny * pen / 2; if (rel > 0) { a.vx -= nx * rel * 0.95; a.vy -= ny * rel * 0.95; b.vx += nx * rel * 0.95; b.vy += ny * rel * 0.95; AUDIO.click(0.1, 900); } } } }
      if (!any) { g.moving = false; for (const p of g.pucks) if (p.on && p.y > FOUL) p.on = false; g.n++;
        if (g.n >= 8) { scoreFrame(); g.frame++; if (g.me >= 11 || g.them >= 11 || g.frame > 5) return mgResult(g.me > g.them, g.me > g.them ? `WIN ${g.me}–${g.them}` : `LOSS ${g.me}–${g.them}`, 'Table shuffleboard', { mood: g.me > g.them ? 9 : 2, fame: 0.5 }); g.wait = 1.4; g.resetT = true; }
        else { const first = g.frame % 2 ? 'me' : 'them'; g.turn = g.n % 2 ? (first === 'me' ? 'them' : 'me') : first; g.wait = g.turn === 'them' ? 0.9 : 0; g.msg = g.turn === 'me' ? 'Your puck (red)' : `${rivalName('shuffle')} sliding (blue)…`; } } return; }
    if (g.resetT) { g.wait -= dt; if (g.wait <= 0) { g.resetT = false; g.pucks = []; g.n = 0; g.turn = g.frame % 2 ? 'me' : 'them'; g.wait = 0.8; g.msg = g.turn === 'me' ? `Frame ${g.frame} — you lead off (red)` : `Frame ${g.frame} — ${rivalName('shuffle')} leads off`; } return; }
    if (g.turn === 'me') { if (held('ArrowLeft') || held('KeyA')) g.ax -= 70 * dt; if (held('ArrowRight') || held('KeyD')) g.ax += 70 * dt; g.ax = clamp(g.ax, X0 + 18, X1 - 18);
      if (held('Space') || MG.held.mgShoot) { if (!g.ch) { g.ch = true; g.pt = 0; } g.pt += dt; g.pow = oscPow(g.pt, 0.9); }
      else if (g.ch) { g.ch = false; const w = aimWobble(), v = 360 + g.pow * 300 + (Math.random() - 0.5) * 18 * w; slide('me', g.ax, v, (Math.random() - 0.5) * 0.03 * w); g.pow = 0; } }
    else { g.wait -= dt; if (g.wait <= 0) { const mine = g.pucks.filter(p => p.on && p.who === 'me' && zone(p) >= 2).sort((a, b) => a.y - b.y)[0];
        const ty = mine && Math.random() < 0.5 ? mine.y : 30 + Math.random() * 60, tx = mine && ty === mine.y ? mine.x : 400 + (Math.random() - 0.5) * 60, v = Math.sqrt(2 * DEC * (455 - ty)) * (1 + (Math.random() - 0.5) * 0.08);
        slide('them', clamp(tx + (Math.random() - 0.5) * 16, X0 + 18, X1 - 18), v, (Math.random() - 0.5) * 0.02); } } };
  g.key = k => { overKey(g); };
  g.pointer = (t, px) => { if (g.over) { if (t === 'down') overKey(g); return; } if (t === 'move' && g.turn === 'me' && !g.ch) g.ax = clamp(px, X0 + 18, X1 - 18); if (t === 'down') MG.held.mgShoot = true; if (t === 'up') MG.held.mgShoot = false; };
  g.draw = x => { RR(x, X0 - 22, 0, X1 - X0 + 44, 500, 6, '#3a2212'); const gr = x.createLinearGradient(X0, 0, X1, 0); gr.addColorStop(0, '#c8945a'); gr.addColorStop(0.5, '#e0b07a'); gr.addColorStop(1, '#c8945a'); x.fillStyle = gr; x.fillRect(X0, END, X1 - X0, 470);
    x.fillStyle = 'rgba(0,0,0,0.5)'; x.fillRect(X0 - 10, 0, 10, 500); x.fillRect(X1, 0, 10, 500);
    for (const [y, l] of [[Z3, '3'], [Z2, '2'], [Z1, '1']]) { x.fillStyle = '#3a2212'; x.fillRect(X0, y, X1 - X0, 2); T(x, l, X0 - 40, y - 25, 18, '#ffd166'); } x.fillStyle = '#c41e1e'; x.fillRect(X0, FOUL, X1 - X0, 2); T(x, '4', X0 - 40, END + 4, 18, '#ffd166');
    for (const p of g.pucks) if (p.on) { x.fillStyle = p.who === 'me' ? '#c4161c' : '#1f4e9a'; x.beginPath(); x.arc(p.x, p.y, R, 0, TAU); x.fill(); x.strokeStyle = '#ddd'; x.lineWidth = 2; x.stroke(); x.lineWidth = 1; }
    if (g.turn === 'me' && !g.moving && !g.resetT) { x.fillStyle = 'rgba(196,22,28,0.6)'; x.beginPath(); x.arc(g.ax, 455, R, 0, TAU); x.fill(); powerBar(x, g.pow); }
    T(x, `YOU ${g.me}`, 150, 60, 26, '#ff6b6b'); T(x, `${rivalName('shuffle').toUpperCase()} ${g.them}`, 150, 100, 18, '#6fa8ff'); T(x, `Frame ${Math.min(g.frame, 5)} · to 11`, 150, 140, 14, '#aaa'); T(x, g.msg, 150, 190, 14, '#ffd166', 'center', 240); drawOver(x); };
  return g;
};

/* ---------- AIR HOCKEY (first to 5) ---------- */
MINIGAMES.hockey = () => {
  const X0 = 250, X1 = 550, Y0 = 20, Y1 = 480, GW = 55, PR = 12, MR = 23;
  const g = { title: 'AIR HOCKEY', help: 'Move your mallet with the mouse / touch (or arrows) · first to 5', me: 0, them: 0, idle: 0, p: { x: 400, y: 320, vx: 0, vy: 0 }, m: { x: 400, y: 420, vx: 0, vy: 0 }, ai: { x: 400, y: 80, vx: 0, vy: 0 }, tgt: { x: 400, y: 420 }, serveT: 0.8, buttons: [['ArrowLeft', '◀'], ['ArrowUp', '▲'], ['ArrowDown', '▼'], ['ArrowRight', '▶']] };
  const hit = (M) => { const p = g.p, dx = p.x - M.x, dy = p.y - M.y, d = Math.hypot(dx, dy); if (d < PR + MR && d > 0) { const nx = dx / d, ny = dy / d; p.x = M.x + nx * (PR + MR); p.y = M.y + ny * (PR + MR);
      const rv = (p.vx - M.vx) * nx + (p.vy - M.vy) * ny; if (rv < 0) { p.vx -= 1.9 * rv * nx; p.vy -= 1.9 * rv * ny; AUDIO.click(0.12, 700); } const sp = Math.hypot(p.vx, p.vy); if (sp > 950) { p.vx *= 950 / sp; p.vy *= 950 / sp; } } };
  const goal = me => { if (me) g.me++; else g.them++; AUDIO.click(0.15, me ? 1500 : 300); if (me) AUDIO.cheer(0.2); g.p = { x: 400, y: me ? 200 : 300, vx: 0, vy: 0 }; g.serveT = 0.9;
    if (g.me >= 5 || g.them >= 5) mgResult(g.me > g.them, g.me > g.them ? `WIN ${g.me}–${g.them} 🏒` : `LOSS ${g.me}–${g.them}`, g.me > g.them ? 'Tickets + bragging rights' : `${rivalName('hockey')} is a shark`, { mood: g.me > g.them ? 10 : 2, tickets: g.me * 5 }); };
  g.update = dt => { if (g.over) return; const m = g.m, a = g.ai, p = g.p;
    const k = 520 * dt; if (held('ArrowLeft') || held('KeyA')) g.tgt.x -= k; if (held('ArrowRight') || held('KeyD')) g.tgt.x += k; if (held('ArrowUp') || held('KeyW')) g.tgt.y -= k; if (held('ArrowDown') || held('KeyS')) g.tgt.y += k;
    g.tgt.x = clamp(g.tgt.x, X0 + MR, X1 - MR); g.tgt.y = clamp(g.tgt.y, 260 + MR, Y1 - MR);
    const w = aimWobble() * 6, ox = m.x, oy = m.y; m.x = lerp(m.x, g.tgt.x + Math.sin(MG.t * 3) * w, Math.min(1, dt * 22)); m.y = lerp(m.y, g.tgt.y, Math.min(1, dt * 22)); m.vx = (m.x - ox) / Math.max(dt, 1e-3); m.vy = (m.y - oy) / Math.max(dt, 1e-3);
    // AI: defend the slot, attack when the puck is on its side
    if ((g.aiErrT = (g.aiErrT || 0) - dt) <= 0) { g.aiErrT = 0.35 + Math.random() * 0.3; g.aiErr = (Math.random() - 0.5) * 50; g.aiAim = Math.random() < 0.3 ? (Math.random() < 0.5 ? -1 : 1) * 260 : (Math.random() - 0.5) * 70; }
    const atk = p.y < 245 && (p.vy > -60 || Math.hypot(p.vx, p.vy) < 120), sp = 340 + Math.min(60, (G.fame || 0)); let tx = 400 + (p.x - 400) * 0.55 + g.aiErr, ty = 70;
    if (atk) { let gx = 400 + g.aiAim; if (Math.abs(g.aiAim) > 200) gx = 400 + g.aiAim * 0.5; const ddx = gx - p.x, ddy = Y1 - p.y, dl = Math.hypot(ddx, ddy) || 1, ux = ddx / dl, uy = ddy / dl;
      if ((a.x - p.x) * ux + (a.y - p.y) * uy < -(PR + MR) * 0.6) { tx = p.x + ux * 14; ty = p.y + uy * 14; } else { tx = p.x - ux * (PR + MR + 16); ty = p.y - uy * (PR + MR + 16); } }
    const dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy), mv = Math.min(d, sp * dt), aox = a.x, aoy = a.y; if (d > 0) { a.x += dx / d * mv; a.y += dy / d * mv; } a.y = clamp(a.y, Y0 + MR, 240 - MR); a.x = clamp(a.x, X0 + MR, X1 - MR); a.vx = (a.x - aox) / Math.max(dt, 1e-3); a.vy = (a.y - aoy) / Math.max(dt, 1e-3);
    if (g.serveT > 0) { g.serveT -= dt; return; }
    g.idle = Math.hypot(p.vx, p.vy) < 15 ? g.idle + dt : 0; if (g.idle > 2.5) { g.idle = 0; p.vx = (Math.random() - 0.5) * 80; p.vy = p.y < 250 ? 140 : -140; }
    for (let s = 0; s < 4; s++) { const h = dt / 4; p.x += p.vx * h; p.y += p.vy * h; p.vx *= 1 - 0.25 * h; p.vy *= 1 - 0.25 * h;
      if (p.x < X0 + PR) { p.x = X0 + PR; p.vx = Math.abs(p.vx) * 0.92; } if (p.x > X1 - PR) { p.x = X1 - PR; p.vx = -Math.abs(p.vx) * 0.92; }
      if (p.y < Y0 + PR) { if (Math.abs(p.x - 400) < GW) return goal(true); p.y = Y0 + PR; p.vy = Math.abs(p.vy) * 0.92; } if (p.y > Y1 - PR) { if (Math.abs(p.x - 400) < GW) return goal(false); p.y = Y1 - PR; p.vy = -Math.abs(p.vy) * 0.92; }
      hit(m); hit(a); } };
  g.key = k => { overKey(g); };
  g.pointer = (t, px, py) => { if (g.over) { if (t === 'down') overKey(g); return; } g.tgt.x = px; g.tgt.y = py; };
  g.draw = x => { RR(x, X0 - 16, Y0 - 16, X1 - X0 + 32, Y1 - Y0 + 32, 18, '#1a1a2a'); RR(x, X0, Y0, X1 - X0, Y1 - Y0, 10, '#e8f0f8'); x.strokeStyle = '#ff3e9a'; x.lineWidth = 3; x.beginPath(); x.moveTo(X0, 250); x.lineTo(X1, 250); x.stroke(); x.beginPath(); x.arc(400, 250, 50, 0, TAU); x.stroke(); x.strokeStyle = '#4fd8e8'; x.beginPath(); x.arc(400, Y0, 70, 0, Math.PI); x.stroke(); x.beginPath(); x.arc(400, Y1, 70, Math.PI, TAU); x.stroke(); x.lineWidth = 1;
    x.fillStyle = '#111'; x.fillRect(400 - GW, Y0 - 6, GW * 2, 6); x.fillRect(400 - GW, Y1, GW * 2, 6);
    const disk = (o, r, c) => { x.fillStyle = 'rgba(0,0,0,0.2)'; x.beginPath(); x.arc(o.x + 3, o.y + 4, r, 0, TAU); x.fill(); x.fillStyle = c; x.beginPath(); x.arc(o.x, o.y, r, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,0.35)'; x.beginPath(); x.arc(o.x, o.y, r * 0.45, 0, TAU); x.fill(); };
    disk(g.p, PR, '#111'); disk(g.ai, MR, '#1f4e9a'); disk(g.m, MR, '#c4161c');
    T(x, String(g.them), 150, 150, 54, '#6fa8ff'); T(x, String(g.me), 150, 350, 54, '#ff6b6b'); T(x, rivalName('hockey'), 150, 200, 14, '#aaa'); T(x, 'YOU', 150, 400, 14, '#aaa'); drawOver(x); };
  return g;
};

/* ---------- SKEE-BALL (9 balls, rings 10–50, corner 100s) ---------- */
MINIGAMES.skee = () => {
  const C0 = { x: 400, y: 150 }, RINGS = [[18, 50], [36, 40], [56, 30], [80, 20], [112, 10]], HUND = [[300, 58], [500, 58]];
  const g = { title: 'SKEE-BALL', help: 'Aim ←/→ (or mouse) · hold SPACE for roll strength · 9 balls · aim for the 100s', ball: 0, score: 0, ax: 400, pow: 0, ch: false, fly: null, last: '', buttons: [['ArrowLeft', '◀'], ['Space', 'ROLL (hold)'], ['ArrowRight', '▶']] };
  const scoreAt = (x, y) => { for (const [hx, hy] of HUND) if (Math.hypot(x - hx, y - hy) < 14) return 100; const d = Math.hypot(x - C0.x, y - C0.y); for (const [r, s] of RINGS) if (d < r) return s; return 0; };
  g.update = dt => { if (g.over) return;
    if (g.fly) { const f = g.fly; f.t += dt * 1.2; if (f.t >= 1) { const s = scoreAt(f.tx, f.ty); g.score += s; g.last = s ? `+${s}` : 'Gutter…'; AUDIO.click(0.12, s >= 50 ? 1600 : s ? 1000 : 300); if (s === 100) AUDIO.cheer(0.3); g.fly = null; g.ball++;
        if (g.ball >= 9) { const tk = Math.floor(g.score / 10); mgResult(g.score >= 230, `${g.score} points`, `${tk} tickets${g.score >= 300 ? ' — skee-ball wizard!' : ''}`, { mood: g.score >= 230 ? 8 : 3, tickets: tk }); } } return; }
    if (held('ArrowLeft') || held('KeyA')) g.ax -= 120 * dt; if (held('ArrowRight') || held('KeyD')) g.ax += 120 * dt; g.ax = clamp(g.ax, 290, 510);
    if (held('Space') || MG.held.mgShoot) { if (!g.ch) { g.ch = true; g.pt = 0; } g.pt += dt; g.pow = oscPow(g.pt, 1.0); }
    else if (g.ch) { g.ch = false; const w = aimWobble(); g.fly = { sx: g.ax, tx: g.ax + (Math.random() - 0.5) * 22 * w + (g.ax - 400) * 0.25, ty: 262 - g.pow * 230 + (Math.random() - 0.5) * 16 * w, t: 0 }; g.pow = 0; AUDIO.whoosh(0.3); } };
  g.key = k => { overKey(g); };
  g.pointer = (t, px) => { if (g.over) { if (t === 'down') overKey(g); return; } if (t === 'move' && !g.ch) g.ax = clamp(px, 290, 510); if (t === 'down') MG.held.mgShoot = true; if (t === 'up') MG.held.mgShoot = false; };
  g.draw = x => { RR(x, 270, 20, 260, 270, 14, '#2a1a3a'); for (let i = RINGS.length - 1; i >= 0; i--) { const [r, s] = RINGS[i]; x.fillStyle = i % 2 ? '#4a2a6a' : '#6a3a9a'; x.beginPath(); x.arc(C0.x, C0.y, r, 0, TAU); x.fill(); x.strokeStyle = '#ff3e9a'; x.stroke(); T(x, String(s), C0.x, C0.y - r + 9, 11, '#ffd166'); }
    for (const [hx, hy] of HUND) { x.fillStyle = '#111'; x.beginPath(); x.arc(hx, hy, 14, 0, TAU); x.fill(); x.strokeStyle = '#3dff7a'; x.stroke(); T(x, '100', hx, hy + 24, 11, '#3dff7a'); }
    const gr = x.createLinearGradient(0, 290, 0, 490); gr.addColorStop(0, '#5a3a1a'); gr.addColorStop(1, '#c8945a'); x.fillStyle = gr; x.beginPath(); x.moveTo(300, 290); x.lineTo(500, 290); x.lineTo(560, 490); x.lineTo(240, 490); x.closePath(); x.fill();
    if (g.fly) { const f = g.fly, k = f.t, up = Math.min(1, k * 1.8), bx = lerp(f.sx, f.tx, k), by = k < 0.55 ? lerp(480, 290, up) : lerp(290, f.ty, (k - 0.55) / 0.45), h = k > 0.55 ? Math.sin((k - 0.55) / 0.45 * Math.PI) * 50 : 0; x.fillStyle = '#c8a060'; x.beginPath(); x.arc(bx, by - h, 10, 0, TAU); x.fill(); }
    else { x.fillStyle = '#c8a060'; x.beginPath(); x.arc(g.ax, 475, 10, 0, TAU); x.fill(); powerBar(x, g.pow); }
    T(x, `SCORE ${g.score}`, 130, 60, 28, '#ffd166'); T(x, `Ball ${Math.min(g.ball + 1, 9)} / 9`, 130, 100, 15, '#ccc'); T(x, g.last, 130, 140, 20, g.last.startsWith('+') ? '#3dff7a' : '#ff6b6b'); T(x, `🎟 ${G.tickets || 0}`, 130, 180, 14, '#aaa'); drawOver(x); };
  return g;
};

/* ---------- POP-A-SHOT (40 s, moving hoop in the bonus) ---------- */
MINIGAMES.hoops = () => {
  const g = { title: 'POP-A-SHOT', help: 'Hold SPACE / press, release in the green zone · the hoop moves in the last 15 seconds (3 pts)', t: 40, score: 0, pow: 0, ch: false, balls: [], hx: 400, streak: 0, buttons: [['Space', 'SHOOT (hold)']] };
  g.update = dt => { if (g.over) return; g.t -= dt; const bonus = g.t < 15; g.hx = bonus ? 400 + Math.sin(MG.t * 2.2) * 110 : 400;
    if (g.t <= 0) { const tk = Math.floor(g.score / 2); return mgResult(g.score >= 40, `${g.score} points`, `${tk} tickets${g.score >= 60 ? ' — ON FIRE!' : ''}`, { mood: g.score >= 40 ? 8 : 3, tickets: tk }); }
    if (held('Space') || MG.held.mgShoot) { if (!g.ch) { g.ch = true; g.pt = 0; } g.pt += dt; g.pow = oscPow(g.pt, 1.6); }
    else if (g.ch) { g.ch = false; const sweet = 0.72, win = 0.07 / (0.7 + aimWobble() * 0.5), err = g.pow - sweet; const lx = 400 + (Math.random() - 0.5) * 10;
      g.balls.push({ sx: lx, t: 0, err, hx0: g.hx, make: Math.abs(err) < win || (Math.abs(err) < win * 2 && Math.random() < 0.45), bonus }); g.pow = 0; AUDIO.whoosh(0.2); }
    for (const b of g.balls) { b.t += dt * 1.8; if (b.t >= 1 && !b.done) { b.done = true; const inHoop = b.make && Math.abs(g.hx - (b.hx0 + 0)) < (b.bonus ? 26 : 999) && Math.abs(g.hx - b.sx) < 140; if (inHoop) { g.score += b.bonus ? 3 : 2; g.streak++; AUDIO.click(0.12, 1500); if (g.streak % 5 === 0) AUDIO.cheer(0.2); } else { g.streak = 0; AUDIO.click(0.08, 350); } } }
    g.balls = g.balls.filter(b => b.t < 1.4); };
  g.key = k => { overKey(g); };
  g.pointer = t => { if (g.over) { if (t === 'down') overKey(g); return; } if (t === 'down') MG.held.mgShoot = true; if (t === 'up') MG.held.mgShoot = false; };
  g.draw = x => { RR(x, 220, 20, 360, 460, 12, '#141420'); x.strokeStyle = 'rgba(255,255,255,0.2)'; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(230 + i * 42, 30); x.lineTo(400 + (i - 4) * 16, 300); x.stroke(); }
    RR(x, g.hx - 70, 50, 140, 90, 6, '#f4f4f4'); x.strokeStyle = '#c41e1e'; x.lineWidth = 3; x.strokeRect(g.hx - 30, 80, 60, 45); x.beginPath(); x.ellipse(g.hx, 145, 30, 8, 0, 0, TAU); x.strokeStyle = '#ff6a00'; x.stroke(); x.lineWidth = 1;
    for (const b of g.balls) { const k = Math.min(b.t, 1), tx = b.make ? b.hx0 : b.hx0 + b.err * 260, ty = b.make ? 145 : 120 + b.err * 80, bx = lerp(b.sx, tx, k), by = lerp(470, ty, k) - Math.sin(k * Math.PI) * 150 + (b.t > 1 ? (b.t - 1) * 400 : 0); x.fillStyle = '#e8762a'; x.beginPath(); x.arc(bx, by, 14 - k * 4, 0, TAU); x.fill(); }
    powerBar(x, g.pow, 'SHOT', 640, 160); x.fillStyle = 'rgba(61,255,122,0.35)'; x.fillRect(628, 160 + 220 * (1 - 0.79), 24, 220 * 0.14);
    T(x, `${Math.max(0, g.t).toFixed(1)}s`, 110, 60, 30, g.t < 15 ? '#ff6b6b' : '#fff'); T(x, `SCORE ${g.score}`, 110, 110, 24, '#ffd166'); if (g.t < 15) T(x, 'BONUS — 3 PTS!', 110, 150, 15, '#3dff7a'); if (g.streak >= 3) T(x, `🔥 ${g.streak} in a row`, 110, 190, 14, '#ff9a3c'); drawOver(x); };
  return g;
};

/* ---------- CLAW MACHINE ---------- */
MINIGAMES.claw = () => {
  const PR = ['🧸', '🦄', '🐙', '🐸', '🦩', '🐊', '🐬', '🐢', '🦁', '🐼'], r = mulberry32(G.day * 31 + 7);
  const prizes = Array.from({ length: 11 }, () => ({ e: PR[Math.floor(r() * PR.length)], x: 290 + r() * 230, y: 150 + r() * 210, in: true }));
  const g = { title: 'CLAW MACHINE', help: 'Move the claw with arrows / mouse · SPACE to drop · 20 seconds', t: 20, cx: 400, cy: 120, phase: 'move', z: 0, grab: null, buttons: [['ArrowLeft', '◀'], ['ArrowUp', '▲'], ['Space', 'DROP'], ['ArrowDown', '▼'], ['ArrowRight', '▶']] };
  MG.ptrMoved = false;
  const drop = () => { if (g.phase !== 'move') return; g.phase = 'down'; AUDIO.click(0.1, 600); };
  g.update = dt => { if (g.over) return;
    if (g.phase === 'move') { g.t -= dt; const sp = 130 * dt, w = aimWobble() * 8; if (held('ArrowLeft') || held('KeyA')) g.cx -= sp; if (held('ArrowRight') || held('KeyD')) g.cx += sp; if (held('ArrowUp') || held('KeyW')) g.cy -= sp; if (held('ArrowDown') || held('KeyS')) g.cy += sp;
      g.cx = clamp(g.cx + Math.sin(MG.t * 2.1) * w * dt, 285, 525); g.cy = clamp(g.cy, 110, 370); if (g.t <= 0) drop(); }
    else if (g.phase === 'down') { g.z += dt * 1.4; if (g.z >= 1) { let best = null, bd = 1e9; for (const p of prizes) if (p.in) { const d = Math.hypot(p.x - g.cx, p.y - g.cy); if (d < bd) { bd = d; best = p; } }
        const ch = best && bd < 24 ? 0.78 - bd / 24 * 0.45 - LIFE.buzz / 400 : 0; g.grab = best && Math.random() < ch ? best : null; g.phase = 'up'; } }
    else if (g.phase === 'up') { g.z -= dt * 1.1; if (g.grab) { g.grab.x = g.cx; g.grab.y = g.cy; if (g.z < 0.5 && !g.slipChecked) { g.slipChecked = true; if (Math.random() < 0.22) { g.grab = null; AUDIO.click(0.1, 300); } } }
      if (g.z <= 0) { g.z = 0; g.phase = 'carry'; } }
    else if (g.phase === 'carry') { g.cx = lerp(g.cx, 280, dt * 3); g.cy = lerp(g.cy, 420, dt * 3); if (g.grab) { g.grab.x = g.cx; g.grab.y = g.cy; }
      if (Math.hypot(g.cx - 280, g.cy - 420) < 6) { if (g.grab) { g.grab.in = false; AUDIO.cheer(0.4); mgResult(true, `WON A ${g.grab.e} PLUSH!`, 'Gift it to someone special… or keep it on the dash', { mood: 10, fame: 0.3, prize: 0, plush: g.grab.e }); } else mgResult(false, 'So close!', 'The claw is rigged. Probably.', { mood: -1 }); } } };
  g.key = k => { if (overKey(g)) return; if (k === 'Space') drop(); };
  g.pointer = (t, px, py) => { if (g.over) { if (t === 'down') overKey(g); return; } if (g.phase === 'move' && t === 'move') { g.cx = clamp(px, 285, 525); g.cy = clamp(py, 110, 370); } if (t === 'up' && g.phase === 'move' && MG.ptrMoved) drop(); MG.ptrMoved = t === 'move' ? true : MG.ptrMoved; };
  g.draw = x => { RR(x, 250, 40, 300, 420, 14, '#1a0a2a', '#ff3e9a'); RR(x, 262, 395, 50, 52, 6, '#000'); T(x, 'PRIZE', 287, 455, 10, '#ffd166');
    for (const p of prizes) if (p.in && p !== g.grab) T(x, p.e, p.x, p.y, 34, '#fff');
    const cz = 1 - g.z * 0.35; x.strokeStyle = '#ccc'; x.lineWidth = 2; x.beginPath(); x.moveTo(g.cx, 40); x.lineTo(g.cx, g.cy - 30 * cz); x.stroke(); x.lineWidth = 1;
    if (g.grab) T(x, g.grab.e, g.cx, g.cy + 6, 34 * cz, '#fff');
    x.strokeStyle = '#e8e8e8'; x.lineWidth = 4; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(g.cx, g.cy - 22 * cz); x.lineTo(g.cx + s * 16 * cz, g.cy + 4 * cz); x.lineTo(g.cx + s * 6 * cz, g.cy + 14 * cz); x.stroke(); } x.lineWidth = 1;
    T(x, `${Math.max(0, g.t).toFixed(1)}s`, 130, 70, 28, '#fff'); T(x, g.phase === 'move' ? 'Line it up!' : 'Dropping…', 130, 110, 15, '#ffd166'); drawOver(x); };
  return g;
};

/* ---------- GIANT JENGA (steady-hand pulls) ---------- */
MINIGAMES.jenga = () => {
  const N = 16, lv = Array.from({ length: N }, () => [1, 1, 1]);
  const g = { title: 'GIANT JENGA', help: 'Pick a block (arrows / tap) · hold SPACE to pull while keeping the wobble marker inside the zone with ←/→', sel: { l: 8, k: 0 }, phase: 'pick', turn: 'me', wob: 0, top: 0, mk: 0, mv: 0, prog: 0, out: 0, msg: 'Your pull', wait: 0, buttons: [['ArrowLeft', '◀'], ['ArrowUp', '▲'], ['Space', 'PULL (hold)'], ['ArrowDown', '▼'], ['ArrowRight', '▶']] };
  const valid = (l, k) => { if (l >= N - 2 || !lv[l][k]) return false; const a = lv[l].slice(); a[k] = 0; return a[1] === 1 || (a[0] === 1 && a[2] === 1); };
  const risk = (l, k) => 0.1 + (k === 1 ? 0.06 : 0) + (l < 3 ? 0.08 : 0) + g.wob * 0.03;
  const placeTop = () => { g.top++; g.wob += 0.6; AUDIO.click(0.12, 500); };
  const collapse = mine => { g.fallT = 0; g.fall = true; AUDIO.crash(0.5, null); mgResult(!mine, mine ? 'TIMBERRR! 💥' : `${rivalName('jenga')} toppled it! 🎉`, mine ? 'The whole patio saw that' : 'You held your nerve', { mood: mine ? -4 : 12, fame: mine ? 0 : 0.5 }); };
  g.update = dt => { if (g.over) { if (g.fall) g.fallT += dt; return; }
    if (g.turn === 'me' && g.phase === 'pull') { const rk = risk(g.sel.l, g.sel.k), zone = clamp(0.55 - rk, 0.16, 0.5) / (0.8 + aimWobble() * 0.5);
      g.mv += (Math.sin(MG.t * 2.3) * 0.9 + (Math.random() - 0.5) * 2.4) * (0.6 + g.wob * 0.15 + LIFE.buzz / 60) * dt; if (held('ArrowLeft') || held('KeyA')) g.mv -= 2.2 * dt; if (held('ArrowRight') || held('KeyD')) g.mv += 2.2 * dt; g.mv *= 0.985; g.mk = clamp(g.mk + g.mv * dt, -1, 1);
      g.zone = zone; if (Math.abs(g.mk) > zone) { g.out += dt; if (g.out > 0.45) collapse(true); } else g.out = Math.max(0, g.out - dt);
      if (held('Space') || MG.held.mgShoot) g.prog += dt * 0.42; if (g.prog >= 1) { lv[g.sel.l][g.sel.k] = 0; placeTop(); g.phase = 'pick'; g.turn = 'them'; g.wait = 1.2; g.msg = `${rivalName('jenga')} is pulling…`; g.prog = 0; g.mk = 0; g.mv = 0; } return; }
    if (g.turn === 'them') { g.wait -= dt; if (g.wait <= 0) { const opts = []; for (let l = 0; l < N - 2; l++) for (let k = 0; k < 3; k++) if (valid(l, k)) opts.push([l, k]); if (!opts.length) return collapse(false);
        opts.sort((a, b) => risk(...a) - risk(...b)); const [l, k] = opts[Math.floor(Math.random() * Math.min(4, opts.length))]; if (Math.random() < 0.02 + g.wob * 0.012 + risk(l, k) * 0.05) return collapse(false);
        lv[l][k] = 0; placeTop(); g.turn = 'me'; g.msg = 'Your pull — pick a block'; } } };
  const move = (dl, dk) => { if (g.turn !== 'me' || g.phase !== 'pick') return; g.sel.l = clamp(g.sel.l + dl, 0, N - 3); g.sel.k = clamp(g.sel.k + dk, 0, 2); };
  g.key = k => { if (overKey(g)) return; if (g.phase === 'pick') { if (k === 'ArrowLeft' || k === 'KeyA') move(0, -1); if (k === 'ArrowRight' || k === 'KeyD') move(0, 1); if (k === 'ArrowUp' || k === 'KeyW') move(1, 0); if (k === 'ArrowDown' || k === 'KeyS') move(-1, 0);
      if (k === 'Space' && g.turn === 'me') { if (valid(g.sel.l, g.sel.k)) { g.phase = 'pull'; g.prog = 0; g.out = 0; } else { g.msg = 'That block would drop the level — pick another'; AUDIO.click(0.08, 250); } } } };
  const BX = 340, BW = 40, BH = 22, BASE = 470;
  g.pointer = (t, px, py) => { if (g.over) { if (t === 'down') overKey(g); return; } if (t === 'down' && g.phase === 'pick') { const l = Math.floor((BASE - py) / BH), k = Math.floor((px - BX) / BW); if (l >= 0 && l < N - 2 && k >= 0 && k < 3) { g.sel = { l, k }; g.key('Space'); } }
    if (t === 'down') MG.held.mgShoot = true; if (t === 'up') MG.held.mgShoot = false; };
  g.draw = x => { const sway = g.over && g.fall ? Math.min(1.2, g.fallT * 1.5) : Math.sin(MG.t * 1.7) * 0.004 * g.wob;
    x.save(); x.translate(400, BASE); x.rotate(sway); x.translate(-400, -BASE);
    for (let l = 0; l < N; l++) for (let k = 0; k < 3; k++) { if (!lv[l][k]) continue; const sel = g.sel.l === l && g.sel.k === k && g.turn === 'me'; let ox = 0; if (sel && g.phase === 'pull') ox = g.prog * 30;
      RR(x, BX + k * BW + 1 + ox, BASE - (l + 1) * BH + 1, BW - 2, BH - 2, 3, sel ? '#ffd166' : l % 2 ? '#d8b07a' : '#c8a06a'); }
    for (let i = 0; i < g.top; i++) RR(x, BX + (i % 3) * BW + 1, BASE - (N + 1 + Math.floor(i / 3)) * BH + 1, BW - 2, BH - 2, 3, '#e0b884');
    x.restore();
    if (g.phase === 'pull' && g.turn === 'me') { RR(x, 560, 200, 200, 16, 8, '#222'); const zw = 200 * (g.zone || 0.3) / 2; RR(x, 660 - zw, 200, zw * 2, 16, 8, 'rgba(61,255,122,0.5)'); x.fillStyle = '#fff'; x.fillRect(660 + g.mk * 100 - 2, 194, 4, 28); T(x, 'STEADY', 660, 180, 12, '#aaa'); RR(x, 560, 240, 200, 10, 5, '#222'); RR(x, 560, 240, 200 * g.prog, 10, 5, '#ffd166'); T(x, 'PULL', 660, 262, 12, '#aaa'); }
    T(x, g.msg, 150, 80, 15, '#ffd166', 'center', 260); T(x, `Wobble ${'▮'.repeat(Math.min(10, Math.round(g.wob)))}`, 150, 120, 14, '#ff9a3c'); drawOver(x); };
  return g;
};

/* ---------- GIANT CONNECT FOUR (minimax AI) ---------- */
MINIGAMES.connect4 = () => {
  const W = 7, H = 6, B = Array.from({ length: W }, () => []), CS = 58, X0 = 400 - W * CS / 2, Y0 = 90;
  const g = { title: 'GIANT CONNECT FOUR', help: '←/→ choose a column · SPACE / tap to drop · four in a row wins', col: 3, turn: 'me', drop: null, msg: 'Your move (red)', wait: 0, buttons: [['ArrowLeft', '◀'], ['Space', 'DROP'], ['ArrowRight', '▶']] };
  const at = (c, r) => (B[c] && B[c][r]) || 0;
  const win = p => { for (let c = 0; c < W; c++) for (let r = 0; r < H; r++) for (const [dc, dr] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { let k = 0; while (k < 4 && at(c + dc * k, r + dr * k) === p) k++; if (k === 4) return true; } return false; };
  const evalB = () => { let s = 0; for (let c = 0; c < W; c++) for (let r = 0; r < H; r++) for (const [dc, dr] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { let a = 0, b = 0, e = 0; for (let k = 0; k < 4; k++) { const v = c + dc * k >= 0 && c + dc * k < W && r + dr * k >= 0 && r + dr * k < H ? at(c + dc * k, r + dr * k) : -1; if (v === 2) a++; else if (v === 1) b++; else if (v === 0) e++; }
        if (a + e === 4) s += [0, 1, 4, 16, 1000][a]; if (b + e === 4) s -= [0, 1, 5, 20, 1000][b]; } for (let r = 0; r < H; r++) if (at(3, r) === 2) s += 3; return s; };
  const mm = (d, al, be, maxi) => { if (win(2)) return 100000 + d; if (win(1)) return -100000 - d; if (d === 0) return evalB(); let best = maxi ? -1e9 : 1e9;
    for (const c of [3, 2, 4, 1, 5, 0, 6]) { if (B[c].length >= H) continue; B[c].push(maxi ? 2 : 1); const v = mm(d - 1, al, be, !maxi); B[c].pop();
      if (maxi) { best = Math.max(best, v); al = Math.max(al, v); } else { best = Math.min(best, v); be = Math.min(be, v); } if (be <= al) break; } return best === 1e9 || best === -1e9 ? 0 : best; };
  const play = (c, p) => { if (B[c].length >= H) return false; g.drop = { c, r: B[c].length, p, y: Y0 - 40 }; AUDIO.click(0.08, 700); return true; };
  g.update = dt => { if (g.over) return;
    if (g.drop) { const d = g.drop, ty = Y0 + (H - 1 - d.r) * CS + CS / 2; d.y += dt * 900; if (d.y >= ty) { B[d.c].push(d.p); g.drop = null; AUDIO.click(0.12, 400);
        if (win(d.p)) return mgResult(d.p === 1, d.p === 1 ? 'CONNECT FOUR! 🔴' : `${rivalName('connect4')} connects four`, d.p === 1 ? 'Clean win' : 'She saw that diagonal coming', { mood: d.p === 1 ? 9 : 1 });
        if (B.every(c => c.length >= H)) return mgResult(false, 'Board full — draw', 'Rematch?', { mood: 2 });
        g.turn = d.p === 1 ? 'them' : 'me'; g.wait = 0.6; g.msg = g.turn === 'me' ? 'Your move (red)' : `${rivalName('connect4')} is thinking…`; } return; }
    if (g.turn === 'them') { g.wait -= dt; if (g.wait <= 0) { let best = 3, bv = -1e12; const depth = 4 - (LIFE.buzz > 64 ? 0 : 0);
        for (const c of [3, 2, 4, 1, 5, 0, 6]) { if (B[c].length >= H) continue; B[c].push(2); const v = mm(depth, -1e12, 1e12, false) + Math.random() * 6; B[c].pop(); if (v > bv) { bv = v; best = c; } } play(best, 2); } } };
  g.key = k => { if (overKey(g)) return; if (g.turn !== 'me' || g.drop) return; if (k === 'ArrowLeft' || k === 'KeyA') g.col = (g.col + W - 1) % W; if (k === 'ArrowRight' || k === 'KeyD') g.col = (g.col + 1) % W; if (k === 'Space' || k === 'Enter') { if (!play(g.col, 1)) g.msg = 'Column full'; } const m = k.match(/Digit([1-7])/); if (m) { g.col = +m[1] - 1; play(g.col, 1); } };
  g.pointer = (t, px) => { if (g.over) { if (t === 'down') overKey(g); return; } const c = Math.floor((px - X0) / CS); if (c >= 0 && c < W) { g.col = c; if (t === 'down' && g.turn === 'me' && !g.drop) play(c, 1); } };
  g.draw = x => { const disc = (cx, cy, p) => { x.fillStyle = p === 1 ? '#d81d1d' : '#f2c230'; x.beginPath(); x.arc(cx, cy, CS * 0.4, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,0.25)'; x.beginPath(); x.arc(cx - 6, cy - 6, CS * 0.16, 0, TAU); x.fill(); };
    if (g.turn === 'me' && !g.drop) disc(X0 + g.col * CS + CS / 2, Y0 - 34, 1);
    if (g.drop) disc(X0 + g.drop.c * CS + CS / 2, g.drop.y, g.drop.p);
    RR(x, X0 - 10, Y0 - 6, W * CS + 20, H * CS + 12, 14, '#1d4fd8');
    for (let c = 0; c < W; c++) for (let r = 0; r < H; r++) { const cx = X0 + c * CS + CS / 2, cy = Y0 + (H - 1 - r) * CS + CS / 2, v = at(c, r); if (v) disc(cx, cy, v); else { x.fillStyle = '#07070d'; x.beginPath(); x.arc(cx, cy, CS * 0.4, 0, TAU); x.fill(); } }
    T(x, g.msg, 400, 470, 16, '#ffd166'); drawOver(x); };
  return g;
};

/* ---------- CRICKET DARTS (15–20 + bull, vs a regular) ---------- */
function dartHit(dx, dy, R) { const r = Math.hypot(dx, dy) / R; if (r > 1) return { n: 0, m: 0 }; if (r < 0.035) return { n: 25, m: 2 }; if (r < 0.08) return { n: 25, m: 1 }; const a = (Math.atan2(dx, -dy) / TAU * 20 + 20.5) % 20, n = DART_SEG[Math.floor(a)]; return { n, m: r > 0.95 ? 2 : r > 0.58 && r < 0.63 ? 3 : 1 }; }
MINIGAMES.cricket = () => {
  const R = 190, CX = 380, CY = 255, NUMS = [20, 19, 18, 17, 16, 15, 25];
  const g = { title: 'CRICKET DARTS', help: 'Aim with mouse / arrows · click or SPACE to throw · close 15–20 + bull, score on open numbers', marks: { me: {}, npc: {} }, pts: { me: 0, npc: 0 }, turn: 'me', n: 0, darts: [], ax: CX, ay: CY + 60, wait: 0, log: '', buttons: [['ArrowLeft', '◀'], ['ArrowUp', '▲'], ['Space', 'THROW'], ['ArrowDown', '▼'], ['ArrowRight', '▶']] };
  NUMS.forEach(n => { g.marks.me[n] = 0; g.marks.npc[n] = 0; });
  const closedAll = w => NUMS.every(n => g.marks[w][n] >= 3);
  const throwAt = (tx, ty, who) => { const h = dartHit(tx - CX, ty - CY, R), op = who === 'me' ? 'npc' : 'me'; g.darts.push({ x: tx, y: ty, who }); AUDIO.click(0.12, 700); g.n++;
    if (NUMS.includes(h.n)) { const before = g.marks[who][h.n], after = before + h.m, extra = Math.max(0, after - Math.max(3, before)); g.marks[who][h.n] = Math.min(3, after); if (extra && g.marks[op][h.n] < 3) g.pts[who] += extra * h.n;
      g.log = `${who === 'me' ? 'You' : rivalName('cricket')}: ${['', 'single', 'double', 'triple'][h.m]} ${h.n === 25 ? 'bull' : h.n}`; } else g.log = `${who === 'me' ? 'You' : rivalName('cricket')}: ${h.n ? h.n + ' (dead)' : 'miss'}`;
    for (const w of ['me', 'npc']) { const o = w === 'me' ? 'npc' : 'me'; if (closedAll(w) && g.pts[w] >= g.pts[o]) return mgResult(w === 'me', w === 'me' ? 'CRICKET CHAMP 🎯' : `${rivalName('cricket')} closes it out`, `${g.pts.me} – ${g.pts.npc}`, { mood: w === 'me' ? 9 : -2, fame: 0.5 }); } };
  const aiAim = () => { const open = NUMS.find(n => g.marks.npc[n] < 3) ?? 25; const tgt = g.marks.me[open] >= 3 || g.marks.npc[open] < 3 ? open : NUMS.find(n => g.marks.me[n] < 3) || 20;
    if (tgt === 25) return [CX, CY]; const i = DART_SEG.indexOf(tgt), a = i / 20 * TAU, ring = 0.605; return [CX + Math.sin(a) * ring * R, CY - Math.cos(a) * ring * R]; };
  g.update = dt => { if (g.over) return; const w = aimWobble() * 14; g.rx = g.ax + Math.sin(MG.t * 2.3) * w + Math.sin(MG.t * 5.1) * w * 0.4; g.ry = g.ay + Math.cos(MG.t * 1.9) * w + Math.sin(MG.t * 4.3) * w * 0.4;
    if (g.turn === 'me') { const sp = 160; if (held('ArrowLeft') || held('KeyA')) g.ax -= sp * dt; if (held('ArrowRight') || held('KeyD')) g.ax += sp * dt; if (held('ArrowUp') || held('KeyW')) g.ay -= sp * dt; if (held('ArrowDown') || held('KeyS')) g.ay += sp * dt; if (g.n >= 3) { g.turn = 'npc'; g.n = 0; g.wait = 1.1; } }
    else { g.wait -= dt; if (g.wait <= 0) { if (g.n >= 3) { g.turn = 'me'; g.n = 0; g.darts = []; return; } const [ax, ay] = aiAim(); throwAt(ax + (Math.random() - 0.5) * 52, ay + (Math.random() - 0.5) * 52, 'npc'); g.wait = 0.85; } } };
  g.key = k => { if (overKey(g)) return; if (k === 'Space' && g.turn === 'me' && g.n < 3) throwAt(g.rx, g.ry, 'me'); };
  g.pointer = (t, px, py) => { if (g.over) { if (t === 'down') overKey(g); return; } if (g.turn !== 'me') return; g.ax = px; g.ay = py; if (t === 'up' && g.n < 3) throwAt(g.rx, g.ry, 'me'); };
  g.draw = x => { for (let i = 0; i < 20; i++) { const a0 = (i - 0.5) / 20 * TAU - Math.PI / 2, a1 = (i + 0.5) / 20 * TAU - Math.PI / 2; for (const [r0, r1, c] of [[0.08, 0.58, i % 2 ? '#f2e6c8' : '#151515'], [0.58, 0.63, i % 2 ? '#1f8a3a' : '#c41e1e'], [0.63, 0.95, i % 2 ? '#f2e6c8' : '#151515'], [0.95, 1, i % 2 ? '#1f8a3a' : '#c41e1e']]) { x.beginPath(); x.arc(CX, CY, R * r1, a0, a1); x.arc(CX, CY, R * r0, a1, a0, true); x.fillStyle = c; x.fill(); }
      const n = DART_SEG[i]; T(x, String(n), CX + Math.cos(i / 20 * TAU - Math.PI / 2) * R * 1.1, CY + Math.sin(i / 20 * TAU - Math.PI / 2) * R * 1.1, 14, n >= 15 ? '#ffd166' : '#777'); }
    x.fillStyle = '#1f8a3a'; x.beginPath(); x.arc(CX, CY, R * 0.08, 0, TAU); x.fill(); x.fillStyle = '#c41e1e'; x.beginPath(); x.arc(CX, CY, R * 0.035, 0, TAU); x.fill();
    for (const d of g.darts) { x.fillStyle = d.who === 'me' ? '#ffd166' : '#4fd8e8'; x.beginPath(); x.arc(d.x, d.y, 4, 0, TAU); x.fill(); }
    if (g.turn === 'me' && g.rx) { x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.arc(g.rx, g.ry, 9, 0, TAU); x.moveTo(g.rx - 14, g.ry); x.lineTo(g.rx + 14, g.ry); x.moveTo(g.rx, g.ry - 14); x.lineTo(g.rx, g.ry + 14); x.stroke(); x.lineWidth = 1; }
    const mk = v => ['', '/', '✕', 'Ⓧ'][v]; RR(x, 600, 40, 190, 300, 12, 'rgba(255,255,255,0.05)'); T(x, 'YOU', 640, 60, 13, '#ffd166'); T(x, rivalName('cricket').split(' ')[1] || 'NPC', 750, 60, 13, '#4fd8e8');
    NUMS.forEach((n, i) => { const y = 92 + i * 32; T(x, mk(g.marks.me[n]), 640, y, 18, '#ffd166'); T(x, n === 25 ? 'B' : String(n), 695, y, 16, '#fff'); T(x, mk(g.marks.npc[n]), 750, y, 18, '#4fd8e8'); });
    T(x, String(g.pts.me), 640, 320, 22, '#ffd166'); T(x, String(g.pts.npc), 750, 320, 22, '#4fd8e8'); T(x, g.turn === 'me' ? `Your throw · dart ${g.n + 1}/3` : `${rivalName('cricket')} throwing…`, 380, 22, 15, '#aaa'); T(x, g.log, 380, 488, 14, '#ffd166'); drawOver(x); };
  return g;
};

/* ---------- ARCADE CABINETS: Bay Breakout · Neon Serpent · Gulf Coast Racer ---------- */
function arcadeHi(id, s) { let h = {}; try { h = JSON.parse(localStorage.getItem('bc_arcade') || '{}'); } catch (e) { /* storage blocked */ } if (s !== undefined && s > (h[id] || 0)) { h[id] = s; try { localStorage.setItem('bc_arcade', JSON.stringify(h)); } catch (e) { /* ignore */ } return true; } return h[id] || 0; }
const ARCADE_GAMES = ['breakout', 'snake', 'racer'];
MINIGAMES.arcade = (o = {}) => MINIGAMES['ar_' + ARCADE_GAMES[((o.game || 0) % 3 + 3) % 3]]();
const crt = x => { x.fillStyle = 'rgba(0,0,0,0.18)'; for (let y = 0; y < 500; y += 3) x.fillRect(0, y, 800, 1); };
MINIGAMES.ar_breakout = () => {
  const g = { title: 'BAY BREAKOUT', help: 'Mouse / ←→ moves the paddle · SPACE launches · 3 lives', px: 400, ball: { x: 400, y: 440, vx: 0, vy: 0, stuck: true }, lives: 3, score: 0, bricks: [], buttons: [['ArrowLeft', '◀'], ['Space', 'LAUNCH'], ['ArrowRight', '▶']] };
  const cols = ['#ff3e9a', '#ff9a3c', '#ffd166', '#3dff7a', '#4fd8e8', '#7a5cff']; for (let r = 0; r < 6; r++) for (let c = 0; c < 12; c++) g.bricks.push({ x: 64 + c * 56, y: 60 + r * 22, c: cols[r], on: true });
  const end = win => { const hi = arcadeHi('breakout', g.score); mgResult(win, win ? 'BOARD CLEARED!' : `GAME OVER — ${g.score}`, `${hi === true ? 'NEW HIGH SCORE! ' : ''}${Math.floor(g.score / 60)} tickets`, { mood: win ? 10 : 3, tickets: Math.floor(g.score / 60), fame: hi === true ? 1 : 0 }); };
  g.update = dt => { if (g.over) return; if (held('ArrowLeft') || held('KeyA')) g.px -= 520 * dt; if (held('ArrowRight') || held('KeyD')) g.px += 520 * dt; g.px = clamp(g.px, 90, 710); const b = g.ball;
    if (b.stuck) { b.x = g.px; b.y = 448; return; }
    for (let s = 0; s < 3; s++) { const h = dt / 3; b.x += b.vx * h; b.y += b.vy * h; if (b.x < 40 || b.x > 760) { b.vx *= -1; b.x = clamp(b.x, 40, 760); } if (b.y < 30) { b.vy = Math.abs(b.vy); }
      if (b.y > 452 && b.y < 466 && Math.abs(b.x - g.px) < 58 && b.vy > 0) { const off = (b.x - g.px) / 58, sp = Math.hypot(b.vx, b.vy) * 1.015; b.vx = off * sp * 0.8; b.vy = -Math.sqrt(Math.max(1, sp * sp - b.vx * b.vx)); AUDIO.click(0.08, 800); }
      for (const k of g.bricks) if (k.on && b.x > k.x - 26 && b.x < k.x + 26 && b.y > k.y - 9 && b.y < k.y + 9) { k.on = false; b.vy *= -1; g.score += 10; AUDIO.click(0.06, 1200 + Math.random() * 400); break; } }
    if (b.y > 500) { g.lives--; b.stuck = true; AUDIO.click(0.1, 200); if (g.lives <= 0) end(false); } if (!g.bricks.some(k => k.on)) end(true); };
  g.key = k => { if (overKey(g)) return; if (k === 'Space' && g.ball.stuck) { g.ball.stuck = false; g.ball.vx = (Math.random() - 0.5) * 200; g.ball.vy = -380; } };
  g.pointer = (t, px) => { if (g.over) { if (t === 'down') overKey(g); return; } g.px = clamp(px, 90, 710); if (t === 'down') g.key('Space'); };
  g.draw = x => { RR(x, 30, 20, 740, 470, 6, '#05050a', '#3dff7a'); for (const k of g.bricks) if (k.on) RR(x, k.x - 26, k.y - 9, 52, 18, 3, k.c); RR(x, g.px - 58, 458, 116, 10, 5, '#fff'); x.fillStyle = '#fff'; x.beginPath(); x.arc(g.ball.x, g.ball.y, 7, 0, TAU); x.fill();
    T(x, `SCORE ${g.score}`, 120, 40, 14, '#3dff7a', 'left'); T(x, `HI ${arcadeHi('breakout')}`, 400, 40, 14, '#ffd166'); T(x, '♥'.repeat(g.lives), 680, 40, 14, '#ff3e9a', 'right'); if (g.ball.stuck) T(x, 'PRESS SPACE', 400, 300, 22, '#fff'); crt(x); drawOver(x); };
  return g;
};
MINIGAMES.ar_snake = () => {
  const CW = 25, GW = 30, GH = 17, OX = 25, OY = 40;
  const g = { title: 'NEON SERPENT', help: 'Arrows / WASD / swipe to steer · eat the neon · don’t bite yourself', s: [[10, 8], [9, 8], [8, 8]], dir: [1, 0], nd: [1, 0], food: [20, 8], step: 0, rate: 0.12, score: 0, buttons: [['ArrowLeft', '◀'], ['ArrowUp', '▲'], ['ArrowDown', '▼'], ['ArrowRight', '▶']] };
  const place = () => { do { g.food = [Math.floor(Math.random() * GW), Math.floor(Math.random() * GH)]; } while (g.s.some(([a, b]) => a === g.food[0] && b === g.food[1])); };
  g.update = dt => { if (g.over) return; g.step += dt; if (g.step < g.rate) return; g.step = 0; g.dir = g.nd; const h = [g.s[0][0] + g.dir[0], g.s[0][1] + g.dir[1]];
    if (h[0] < 0 || h[1] < 0 || h[0] >= GW || h[1] >= GH || g.s.some(([a, b]) => a === h[0] && b === h[1])) { const hi = arcadeHi('snake', g.score); return mgResult(g.score >= 150, `GAME OVER — ${g.score}`, `${hi === true ? 'NEW HIGH SCORE! ' : ''}${Math.floor(g.score / 20)} tickets`, { mood: 4, tickets: Math.floor(g.score / 20), fame: hi === true ? 1 : 0 }); }
    g.s.unshift(h); if (h[0] === g.food[0] && h[1] === g.food[1]) { g.score += 10; g.rate = Math.max(0.055, g.rate * 0.96); AUDIO.click(0.08, 1400); place(); } else g.s.pop(); };
  const turn = (dx, dy) => { if (dx === -g.dir[0] && dy === -g.dir[1]) return; g.nd = [dx, dy]; };
  g.key = k => { if (overKey(g)) return; if (k === 'ArrowLeft' || k === 'KeyA') turn(-1, 0); if (k === 'ArrowRight' || k === 'KeyD') turn(1, 0); if (k === 'ArrowUp' || k === 'KeyW') turn(0, -1); if (k === 'ArrowDown' || k === 'KeyS') turn(0, 1); };
  g.pointer = (t, px, py) => { if (g.over) { if (t === 'down') overKey(g); return; } if (t === 'down') g.sw = [px, py]; if (t === 'up' && g.sw) { const dx = px - g.sw[0], dy = py - g.sw[1]; if (Math.abs(dx) > Math.abs(dy)) turn(Math.sign(dx), 0); else turn(0, Math.sign(dy)); g.sw = null; } };
  g.draw = x => { RR(x, OX - 4, OY - 4, GW * CW + 8, GH * CW + 8, 6, '#05050a', '#ff3e9a'); x.fillStyle = '#ff3e9a'; x.shadowColor = '#ff3e9a'; x.shadowBlur = 12; x.fillRect(OX + g.food[0] * CW + 5, OY + g.food[1] * CW + 5, CW - 10, CW - 10);
    x.fillStyle = '#3dff7a'; x.shadowColor = '#3dff7a'; g.s.forEach(([a, b], i) => x.fillRect(OX + a * CW + 2, OY + b * CW + 2, CW - 4, CW - 4)); x.shadowBlur = 0; T(x, `SCORE ${g.score}`, 30, 22, 14, '#3dff7a', 'left'); T(x, `HI ${arcadeHi('snake')}`, 770, 22, 14, '#ffd166', 'right'); crt(x); drawOver(x); };
  return g;
};
MINIGAMES.ar_racer = () => {
  const LANES = [300, 400, 500];
  const g = { title: 'GULF COAST RACER', help: '←/→ change lanes · dodge traffic, grab 🎧 for bonus · 3 crashes', lane: 1, x: 400, d: 0, sp: 260, cars: [], score: 0, crashes: 0, inv: 0, spawn: 0.8, buttons: [['ArrowLeft', '◀'], ['ArrowRight', '▶']] };
  g.update = dt => { if (g.over) return; g.sp = Math.min(620, g.sp + dt * 9); g.d += g.sp * dt; g.score += Math.round(g.sp * dt / 10); g.x = lerp(g.x, LANES[g.lane], Math.min(1, dt * 14)); g.inv -= dt;
    g.spawn -= dt; if (g.spawn <= 0) { g.spawn = 0.55 + Math.random() * 0.6 - g.sp / 2000; const l = Math.floor(Math.random() * 3); g.cars.push({ l, y: -60, bonus: Math.random() < 0.18, c: pick(['#ff3e9a', '#4fd8e8', '#ffd166', '#f4f4f4', '#7a5cff']) }); }
    for (const c of g.cars) { c.y += (g.sp - (c.bonus ? 0 : 120)) * dt; if (!c.hit && c.y > 380 && c.y < 470 && Math.abs(LANES[c.l] - g.x) < 46) { c.hit = true; if (c.bonus) { g.score += 150; AUDIO.click(0.1, 1600); } else if (g.inv <= 0) { g.crashes++; g.inv = 1.2; AUDIO.crash(0.25, null); g.sp *= 0.6; } } }
    g.cars = g.cars.filter(c => c.y < 560 && !(c.hit && c.bonus));
    if (g.crashes >= 3) { const hi = arcadeHi('racer', g.score); mgResult(g.score >= 2500, `WRECKED — ${g.score}`, `${hi === true ? 'NEW HIGH SCORE! ' : ''}${Math.floor(g.score / 250)} tickets`, { mood: 4, tickets: Math.floor(g.score / 250), fame: hi === true ? 1 : 0 }); } };
  g.key = k => { if (overKey(g)) return; if (k === 'ArrowLeft' || k === 'KeyA') g.lane = Math.max(0, g.lane - 1); if (k === 'ArrowRight' || k === 'KeyD') g.lane = Math.min(2, g.lane + 1); };
  g.pointer = (t, px) => { if (g.over) { if (t === 'down') overKey(g); return; } if (t === 'down') g.lane = px < g.x - 20 ? Math.max(0, g.lane - 1) : px > g.x + 20 ? Math.min(2, g.lane + 1) : g.lane; };
  g.draw = x => { const sky = x.createLinearGradient(0, 0, 0, 500); sky.addColorStop(0, '#2a0a4a'); sky.addColorStop(1, '#ff6a3d'); x.fillStyle = sky; x.fillRect(30, 20, 740, 470);
    x.fillStyle = '#1a1a22'; x.fillRect(240, 20, 320, 470); x.fillStyle = '#ffd166'; for (let y = -40 + (g.d % 60); y < 500; y += 60) { x.fillRect(347, y, 6, 30); x.fillRect(447, y, 6, 30); }
    for (const p of [0, 1]) for (let y = -80 + ((g.d * 0.8) % 160); y < 520; y += 160) T(x, '🌴', p ? 600 : 190, y, 40, '#fff');
    for (const c of g.cars) { if (c.bonus) T(x, '🎧', LANES[c.l], c.y, 34, '#fff'); else { RR(x, LANES[c.l] - 24, c.y - 40, 48, 80, 10, c.c); RR(x, LANES[c.l] - 18, c.y - 20, 36, 22, 4, '#222'); } }
    if (!(g.inv > 0 && Math.floor(MG.t * 12) % 2)) { RR(x, g.x - 24, 400, 48, 80, 10, '#c41e1e'); RR(x, g.x - 18, 416, 36, 22, 4, '#222'); }
    T(x, `${g.score}`, 60, 40, 18, '#fff', 'left'); T(x, `HI ${arcadeHi('racer')}`, 740, 40, 14, '#ffd166', 'right'); T(x, '💥'.repeat(g.crashes), 740, 70, 14, '#fff', 'right'); crt(x); drawOver(x); };
  return g;
};

/* ---------- JUKEBOX: play one of DJ TILEO's songs in the bar ---------- */
function useJukebox(c) {
  if (!c || !SONGS.length) return;
  dialog({ who: 'Jukebox · $1 a play', arche: 'none', text: `Pick a track — it plays for the whole bar${c.name ? ' at ' + c.name : ''}.`, choices: SONGS.slice(0, 9).map(s => `${s.title} · ${Math.round(s.bpm)} BPM`) }).then(i => {
    if (i < 0 || !pay(1, 'the jukebox')) return; const s = SONGS[i];
    if (c._music === undefined) c._music = c.music; c.music = 'tileo'; const tok = c.jukeTok = (c.jukeTok || 0) + 1;
    AUDIO.setStation('tileo', 0); AUDIO.songCue(s.id, 'tileo'); setTimeout(() => { if (c.jukeTok === tok) { c.music = c._music; c._music = undefined; } }, s.dur * 1000 + 1500);
    lifeMood(3); notify('🎵 Jukebox', `${s.title} — ${s.artist}. The bar is vibing.`, '#ffd166');
    for (const n of NPCS) if (n.pos.distanceTo(player.pos) < 14 && n.state !== 'sit' && n.state !== 'knocked' && Math.random() < 0.5) { n.state = 'cheerShort'; n.stateT = 0; }
  });
}
