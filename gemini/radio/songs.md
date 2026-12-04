# Radio songs

The recorded songs of the car radio. This file is the source: edit a song here, then run
`node tools/radio.mjs prompts` to rewrite its prompt, the copy page and the queue.

Gemini's results vary a lot from take to take: one song comes out right the first time, another never does.
So every station has many songs, each a different approach, and the plan is to keep the best few (about
one take in ten). A song that will not come out is dropped, not polished.

What the first ten songs taught (2026-11-30, five kept and five not):
- Kept: Precinct King (one theme that only gets faster), Speed Shop Overture (a galop that never lets up), My Car
  Was Gone (stop time in every verse), No Gears (a motor-whine synth all through) and Take the Coast Road
  (Gemini's own words, from a loose prompt). Each has one device that runs through the whole song, or a
  skeleton that is given: a famous tune, the 12-bar form.
- Not kept, as generic and bland: Five Bars, Weigh Station Sleeping, Smash-a-dor, Neon Getaway. Each is a
  common genre played straight, with a Hook that lists separate moments. A list of moments does not save a
  song, and neither does an `Avoid:` line ("opera slop" came from a prompt that forbade polite opera).
- Mullet in the Wind had strong parts that did not belong together: the prompt asked for contrasts and stops.
- So: build a song on one device that is there from the first bar to the last, name it first in the `Hook:`,
  and keep the list of moments short. On Overture, a choir and an orchestra in strict rhythm, not a solo opera
  voice. A `Note:` line under a song records what a take sounded like.
- On Overture every song with voices came out with the same opera singing, whatever the prompt said about
  the singers (the user, 2026-11-30, after seven tries). So its new candidates are instrumentals: a
  strict form or a kind of piece (a fugue, a waltz, a polka, a concerto), played straight, with one goofy thing
  in it (a kazoo, a car horn as soloist, scrap metal for the cannons). The sung ones that are left are spare.
- No prompt names a real piece or its composer, or asks for a real tune (the user, 2026-11-30): a model may be
  trained to hold back on such requests, and do worse on the whole song as a side effect. This is a guess, not
  something the takes have shown: the two kept Overture songs were made on real tunes, and their prompts are
  left as they were. A new song names the kind of piece and its period ("in the Viennese manner", "in the
  style of the 1780s") and has an original tune. Titles do not play on the name of a real piece either.
- Gemini's music tool refuses some songs. It said so once in plain words, for I Know a Shortcut (2026-11-30): "I
  have to stay extra cautious and avoid generating music around potentially sensitive topics or dangerous
  behavior like reckless driving." Other refusals look like faults: a written arrangement in place of a track
  ("I am unable to generate audio files", "the music generation tool is unavailable"), or "I'm having a hard
  time fulfilling your request". Refused through the queue: I Know a Shortcut (driving across fields and into a
  lake), Hit the Ramp (stunt jumps, three times), Near Miss (passing traffic by an inch) and Smooth Ride (a
  stolen car and a chase). The last two the user then made by hand within the hour, and kept: a refusal of
  the vague kind is not final, and may pass on another try. Made
  without trouble: songs about a stolen car told as a loss or a joke (My Car Was Gone, Flat Tire Blues, Paint
  and Plates, Chop Shop Boogie), a sat-nav, a payphone, and every instrumental. A refused song is set aside,
  not reworded to get round the refusal.
- The long prompt did about as well as the short one, if anything better. In Mullet the instruments, the synth
  sounds and the transients were what was strong: the rules about punchy attacks work.
- Words carry energy into the result. No low-energy words in a `Style:`, a `Hook:` or a direction (quiet, soft,
  gentle, slow, whispered, sad, sweet, cool, dreamy), not even for a ballad: write the passion instead (aching,
  burning, raw, tense, fierce, radiant, a held breath). An `Avoid:` line names only things that can be left out
  (an instrument, a language), never a mood.

A song is about something the game has (checked against the source, 2026-11-30, and again 2026-12-01). Insert
Coin was sung by a parking meter, and the county has none, so it is a payphone now. Rebuilt the same way: Near
Miss (was Cruise Control), Hit the Ramp (was Speed Bump), Eleven Lamp Posts (was Eleven Green Lights), Race the
Sun (was Last Ferry Out), Eight Car Garage (was Call Me on My Car Phone) and Thirty-Nine Tapes (was Speed Trap
Talking Blues). What the game has: its vehicles by name, payphones with jobs, contacts, the precinct (a bust
ends there, with a fine), Paint & Plates, the speed shop, the chop shop, safehouses and their garage, motels
("clean sheets, thin walls, no register"), gas stations, farms with lavender and sunflower fields, the quarry,
the airstrip, the speedway (five laps), the scrapyard derby, the lighthouse at Lantern Point and its regatta,
the bay bridge, 16 stunt ramps, fountains, zebra crossings, street lamps, hydrants, bins and benches that go
flying, hidden tapes, five lights of heat, patrol cars, Interceptors, roadblocks, the harbour patrol, a
helicopter that trees hide you from, nitro, drifts, near misses and jumps in a style chain, cab shifts, rain,
night, and a talk station that reports it: Bay Talk 1090 AM, where two AI hosts, Hal and Rosa, try a little
too hard to sound human, the old station computer reads the names, and the callers are the only humans (the
news, Lost and Found, the Request Line, The Numbers, the car horoscope).
Since 2026-12-01 it also has: a mullet in the wardrobe (one bystander in thirty wears one); a searchlight on
the helicopter at night, which sweeps a figure of eight round the place where the trees hid you; turn signals
on the traffic (one driver in forty never switches theirs off); car alarms on parked cars worth stealing (six
seconds of wailing with all four indicators blinking, a cop nearby notices, and the owner says so on Lost and
Found); a toll booth at the west end of the Bay Bridge ($10 each way, a barrier arm that breaks for a Toll
dodger bonus, and a seagull on its roof that flies up when a fast car comes, circles once over the water and
lands again); an old lift bridge that went up for a little blue tug and stuck open, a stunt jump now (two
raised leaves, "Closed for repair" boards, a red lamp that blinks at night); a sat-nav voice ("In two hundred
metres, turn left", "Recalculating", "I am only trying to help", "You are in the sea"); and Saltmere light, a
second lighthouse on a rock islet reached over a spit of wet rock, where a dog, Bosun, waits by a lantern on
the last dry step of a stair that goes down into the sea, two gold beams turn at night, and a bell-buoy tolls
on the swell.
What it does not have: traffic lights, speed limits or speed traps, parking meters or tickets, speed bumps,
cruise control, fuel, flat tires, a ferry, a drawbridge that works, animals other than the seagull and Bosun.
These songs rested on something the game lacked, and the game has it now (`PLAN.md`, all on main since
2026-12-01):
- Mullet in the Wind: a mullet in the wardrobe.
- Ride of the Sky Patrol and Helicopter Blues: a searchlight on the helicopter.
- Your Blinker's Still On: turn signals on the traffic.
- The Car Alarm Aria: an alarm on a parked car.
- Take the Coast Road (kept): a toll booth with a seagull on it, and an old lift bridge that went up for a tug and stayed up.

- 2026-11-30, evening: the user finds the list fine as it is, so each `Want:` is set to what the station has
  (Overture 5 with its musicbox fugue, Neon 7, Gravel 6, Curbside 5, Odd Meter 6, Redline 7), and the queue is
  empty. Raise a `Want:` to queue that station's next candidates again.
- 2026-12-01: the user wants more songs of the game's own, not Brinelight's, on some stations: Redline (all
  seven of its songs are Brinelight's), Curbside (three of its five), Odd Meter (two of its four songs) and the
  sung side of Neon (two songs). Fourteen new candidates, most of them about what the game gained that day, and
  `Want:` raised to queue them: Redline 10, Curbside 7, Odd Meter 8, Neon 9. The older candidates of those
  stations that were never sent come back into the queue with them, and come first within their station.
  The fourteen were reviewed and edited the same day, before any was sent. Across them: only Closed for Repair
  has a bell (Bosun's became a harmonic at the end, since Redline is full of Brinelight's bells), Bosun is sung
  by a woman (the other four sung ones on Redline are men), Book Me names its deadpan officer first in the
  Hook, and Moth got a whistle after every line, since a log drum alone is the genre played straight.
- 2026-12-01, later: the user asked for drafts for a new reggae and Afrobeat station, and for more songs with
  the bass guitar up front. The station is Swell 94.5 (`reggae`), between Neon and Gravel on the dial, with
  `Want: 6` and twelve candidates, one for each kind of music it could play: roots, steppers, rocksteady, dub,
  lovers rock, ska, early reggae, dancehall, Afrobeat (one sung, one instrumental), highlife and modern
  Afrobeats. It is not in the game yet: it goes on the dial when the user has kept some. Its words are plain
  English, with no patois and no put-on accent. The rule about low-energy words counts double here: no prompt
  of the station says laid-back, mellow, relaxed, easy or smooth. They name the weight of the groove instead
  (heavy, rolling, deep, thick, driving).
  Nine more candidates have a bass guitar as their device. Each names it first in the Hook, and its Style calls
  it the lead instrument and the loudest thing in the mix: three on Odd Meter (a fretless tune, a voice with a
  walking bass and nothing else, a bass through an envelope filter), two on Curbside (a bass that talks, popped
  octaves), two on Redline (a fuzz bass with no guitar, a post-punk bass tune) and two on Neon (a slapped riff,
  a fretless that answers every line). No `Want:` changed: these stations lack songs, so the queue takes them.
- 2026-12-01, evening: the user heard every take made so far, the seven dismissed on 2026-11-30 again with the
  rest, and kept 25 (G.O.A.T. the last, below): Eight Car Garage (its first take, of 2:54), The Can't-Can't, The Handbrake Dance, The
  Parking Chorus and Ode to Joyride from the dismissed ones, and Book Me, Curbside, Definitely Human, Double
  Parked, Eleven Lamp Posts, Lighthouse Girl, Mullet in the Wind, My Heart Is a Scrapyard, No Keys, Round the Buoys, Skeeter Summer,
  Sunflower Samba, The Car Horoscope, This Is My Roof, Two Beams, Your Blinker's Still On and Your Call Is
  Important to Us. Five were maybes, to keep if a station lacked songs: Midnight Bay Cab and Tail Lights filled
  Neon, and Lose Them (Then Call Me), Race the Sun and G.O.A.T. waited in `unheard/dismissed/`, since Curbside and
  Odd Meter had enough. Twelve takes were skipped, and Bosun is dropped, as the user asked. A skipped song with no
  `Status:` goes back in the queue when its station lacks songs (three of Redline's are there now). The same
  day the game's musicbox pieces moved to a station of their own, Patch Bay 92.1 (`synth`, `music/synth/`), so a
  station here counts recorded songs only. Later the user asked for Brinelight's songs to be very occasional bonus
  songs, about one song in twenty (`BRINE_ODDS` in `src/15-audio.js`), so a station counts its own songs only,
  and Redline, with two beside Brinelight's seven, lacks the most. Curbside, with six of its own, lacked one,
  and G.O.A.T. filled it, as the user had asked.

- 2026-12-02: the user heard the 24 takes made since (Swell's twelve, and twelve of Redline's) and kept 18. On
  Swell, nine of the twelve: Speaker in the Door, One More Job, Mended by Morning, This One Goes Out, One in
  Thirty, Ten Dollars Each Way, The Road Will Dry, One Boat Regatta and Theme from Harbour Patrol. So Swell 94.5
  is on the dial, with `Want: 9`. Skipped there: Bell-Buoy Version (the dub), Driver, If You're Listening and Who
  Is That?. On Redline, nine: I Park, Searchlight Saga (a second take, the first was dismissed), Room for the Bins
  (take 2), She Laughs on Four (take 2), Two Knocks Back, The Quarry Sings Flat, Fare for a Chair, Purple on the Wheel and
  Fifth Time Past. Skipped there: One-Shoe Tide, and a second take of Closed for Repair. Redline has eleven
  songs of its own now, so its `Want:` is 11 and its other candidates (Six Seconds, Lamps in the Road, Who
  Ordered the Cake?, Gull Field Turnaround) leave the queue: raise the `Want:` to send them.

- `## key · Station name` starts a station. `Genre:` is how the prompt names its music. `Want:` is how many
  songs of its own the station should have on the air (Brinelight's are bonus songs and do not count): the page
  shows what it lacks.
- `### id · Title · Artist` starts a song. The id is the file name. The artist is fictional and only shown in the game.
- `Source:` takes a finished song from a file (Brinelight's songs) instead of making one with Gemini.
- `Approach:` is one line on what this song tries that the others on its station do not. The page shows it.
- `Style:` is the sound: genre, tempo, key, instruments and voices. It goes into the prompt as it is.
- `Hook:` is the song's trick: the catchy line, the gimmick, the stops and hits that make it stand out. Name
  concrete musical events, not adjectives. `Avoid:` adds to the prompt's list of things to avoid.
- `Horns: yes` is for a piece with a car horn among its instruments: the prompt then does not forbid car sounds.
- `Mix: gentle` is for a quiet song: it leaves the rules about cracking drums and dead stops out of the prompt.
- `Note:` records what a take sounded like and what was decided. The first one of a song is shown on the page.
- `Status: spare` is a song its station does not need now. `Status: dropped` is one that was tried and given
  up: it gets no prompt, and its words stay here.
- The newest take goes into the game, unless `Take: 2` picks take 2.
- The rest, up to the next heading, is the lyrics. `Instrumental.` alone makes an instrumental. With a
  `Brief:` line and no lyrics, Gemini writes the words from the brief.
- In the lyrics, a direction in square brackets has a line of its own: in front of sung words Gemini sang it
  ("Male voice", in No Gears). Only `[Spoken]`, `[Hissed]`, `[Muttered]` and `[Moaned]` go in front of a line.

Every melody made with Gemini is new, except in the first songs of Overture 87.7, which set new words to
public-domain classics (two are kept; the rest are spare). No song copies a real song's words or tune, and
no new prompt names a real piece, composer, singer or band.
The game's synthesised pieces are not here: since 2026-12-01 they all play on Patch Bay 92.1 (`music/synth/`). See
the radio plan in AGENTS.md.

## classical · Overture 87.7
Genre: classical music played for laughs
Want: 5

### hall-of-the-precinct-king · In the Hall of the Precinct King · The Bay Philharmonic and Chorus
Approach: Grieg's Mountain King, a chase that only gets faster
Style: orchestral comic piece built on the public-domain melody of Edvard Grieg's "In the Hall of the Mountain King" (1875), key of B minor. It starts very quiet and slow with pizzicato strings and bassoons, then gets faster and louder all the way through, from 80 to 180 BPM, to a frantic, crashing finale with cymbals and brass. A mixed opera chorus sings the words: whispering at first, shouting at the end, and a single quiet voice for the last line.
Hook: The famous theme, note for note: B C# D E F# D F#, then E# C# E#, then E C E, played first by bassoons alone, staccato and sly. Each of the four parts plays the theme faster and louder than the last and adds instruments: bassoons and plucked basses, then all the strings, then the brass, then the whole orchestra with crashing cymbals and timpani on every downbeat. The chorus sings in tight, crisp rhythmic unison, spitting out the consonants like a drum, not long operatic vowels. Before the finale the orchestra stops dead for one beat of silence. After the last shouted "Catch him!" the orchestra hits one enormous chord and cuts off, and a lone quiet voice sings the last line.
Avoid: operatic vibrato on every word

[Part 1, quiet and slow]
Someone took a car tonight
Someone took a car tonight
Someone in a little Pip
Drove away without a light

[Part 2, a little louder]
Call the precinct, wake the chief
Put the patrol cars on the street
Someone in a little Pip
Thinks that they can be a thief

[Part 3, faster and louder]
Sirens, sirens down the road
Roadblocks on the harbour road
Interceptors on the coast
Where's the car? Nobody knows

[Part 4, very fast, shouted]
Helicopter! Helicopter!
Where's the Pip? Behind a tree!
Now he's in a Bay Cab! Now he's on a jet ski!
Now he's in the paint shop! Now the car is purple!
Catch him! Catch him! Catch him! Catch him!

[Finale, full orchestra, then silence]
[A single voice, quietly]
...He got away.

### speed-shop-overture · The Speed Shop Overture · The Overture Players
Approach: Rossini's William Tell galop as a patter song
Style: breakneck orchestral galop built on the public-domain finale of Gioachino Rossini's "William Tell Overture" (1829), 152 BPM, key of E major. Strings galloping in machine-gun repeated notes, blazing trumpet fanfares, a shrieking piccolo, timpani and snare drum, and a percussion section of anvils, ratchets and a struck brake drum played in rhythm. A rapid-fire comic patter baritone, and a coloratura soprano who sings her verse at astonishing speed. Crisp diction, every word clear.
Hook: The song opens with the famous galloping trumpet fanfare, alone and dry, then the orchestra crashes in. In the chorus the whole choir shouts each "Nitro!" as a hard, clipped hit on the downbeat with an anvil strike, and the rest of the line tumbles out in the galloping rhythm. Each chorus is a little faster than the last, until the players are barely holding on. The soprano ends her verse on a ridiculously high held note, answered by a cymbal crash. The finale: four "Nitro!" hits, one beat of total silence, then one last enormous "NITRO!" with every instrument, cut off dead.
Avoid: long vowels, a blurry orchestra

[Fanfare]

[Chorus]
Nitro! Nitro! Nitro! Nitro! Engine, tires and plating!
Nitro! Nitro! Nitro! Nitro! Why are you still waiting?
Faster, faster, faster, faster, off the line and darting!
Nitro! Nitro! Nitro! Nitro! Everybody's starting!

[Verse 1, male lead]
Bring it in and park it on the marker by the door
Engine, tires and plating, and a little nitro more
Every bolt is shining, and the paint is very dear
And the upgrades stay with the car, so keep the car, my dear

[Chorus]

[Verse 2, soprano]
I have fitted turbos to a tractor and a van
And a bus that does a wheelie, and a very happy man
Plating on a bicycle, a spoiler on a boat
And a little bit of nitro on a mountain bike called Goat

[Chorus]

[Finale]
Nitro! Nitro! Nitro! Nitro! NITRO!

### catch-the-gnat · Catch the Gnat · The Overture Players
Note: kept 2026-11-30, the first take, made through gemini-gen. The first instrumental for Overture, and the first try of one.
Approach: instrumental. A perpetual-motion showpiece for piccolo and kazoo: a scooter that nobody can swat
Style: frantic comic perpetual-motion showpiece for orchestra, on an original tune, 170 BPM, key of A minor. A buzzing, whirring line of fast running notes is played by a piccolo and a kazoo in unison, over a small, nimble orchestra: pizzicato strings, a snapping snare drum, bassoon, xylophone, tuba, and a slapstick (a whip crack). Played by virtuosos with perfectly straight faces.
Hook: The buzzing line never stops, from the first bar to the last: piccolo and kazoo together, then handed to the xylophone, the bassoon and the tuba in turn, each one scrambling to keep up. Every eight bars the whole orchestra takes a swat at it: one slapstick crack and a dead stop of one beat, and the buzz carries on untouched, a little higher. Each round is faster than the last. At the end the tuba has the line, the orchestra swats one last time, one held breath, and a single tiny kazoo note answers.

Instrumental.

### the-handbrake-dance · The Handbrake Dance · The Bay Philharmonic
Note: kept 2026-12-01: the take of 2026-11-30, dismissed at first, heard again and kept. Made through gemini-gen.
Approach: instrumental. A fiery csárdás where every pause is a handbrake turn
Style: fiery comic orchestral dance in the manner of a Hungarian csárdás, on an original tune, key of G minor, lurching between a proud swagger and a flat-out gallop. A full orchestra with slashing strings, a cimbalom, clarinets, crashing cymbals, a tambourine and a bass drum. Played with wild café-band fire and enormous swagger.
Hook: A proud, stamping tune from the first bar. Every time the dance holds back before a phrase, the violins slide up in one long squealing glissando, like tyres in a handbrake turn, the whole orchestra hangs on the top note, and then it slams down and gallops away faster than before. The slides get longer and more outrageous each time, and the gallops faster. The middle section struts on plucked strings and cimbalom with a cheeky clarinet. The last slide is the longest of all, then one held breath, and the final chords hit like a car stopping an inch from a wall.

Instrumental.

### bumper-to-bumper-waltz · The Bumper to Bumper Waltz · The Bay Philharmonic
Note: kept 2026-11-30, the first take, made through gemini-gen.
Approach: instrumental. A grand Viennese waltz whose answering chords are played by tuned car horns
Horns: yes
Style: grand, radiant waltz in the Viennese manner, on an original tune, key of D major, in a lilting three at 180 BPM. A full orchestra with glowing strings, French horns, harp and triangle, and two tuned taxi horns (squeeze-bulb horns, played by a percussionist as a musical instrument, as in orchestra pieces of the 1920s). Played with total elegance and bliss, as if a traffic jam were the loveliest place on earth.
Hook: A sweeping waltz tune built as question and answer: each rising phrase of the strings is answered by two short chords, and the taxi horns play those answers: "beep-beep, beep-beep", exactly in time and in tune. The horns answer every phrase through the whole piece. As the waltz grows, more instruments join the answers as horns: muted trumpets, then trombones, then the whole brass section honking in harmony. Twice the waltz winds itself up to move off, swells, and stalls on a single flat honk, then starts again. It ends with the full orchestra, every horn at once, and one last tiny "beep".

Instrumental.

### the-scrapyard-overture · The Scrapyard Overture · The Bay Philharmonic and Junkyard Percussion
Note: heard 2026-11-30 and dismissed, and again 2026-12-01 (one take, through gemini-gen, now in gemini/radio/unheard/dismissed/).
Approach: instrumental. A victory finale with bells, and a section of scrap metal where the cannons would be
Style: thunderous comic orchestral victory finale in the manner of a Romantic festival overture, on an original theme, key of E-flat major, 132 BPM. A huge orchestra with blazing brass, pealing tubular bells and racing strings, and a junk-metal percussion section: brake drums, anvils, hubcaps, a steel bin lid and a sheet of metal, all struck with hammers. Triumphant and completely over the top.
Hook: A galloping, triumphant theme from the first bar, with a clanging brake-drum rhythm under it all the way through. At the end of every phrase, where such an overture would fire its cannons, the scrap metal fires instead: one colossal crash of anvil, hubcap and bin lid, dead in time. Each return of the theme adds more metal, until the bells and the scrap are pealing together. Before the last charge everything stops and a single hubcap rattles round and round to a standstill, alone. Then the full orchestra and every piece of metal hit the final chords.

Instrumental.

### six-gears · Six Gears · The Bay Philharmonic
Approach: instrumental. One climbing tune played six times, a gear higher and faster each time
Style: thrilling comic orchestral showpiece on an original tune, key of C major, starting at 96 BPM and ending at 176. A full orchestra: rasping low brass and bassoons, churning cellos, bright trumpets, a piccolo, timpani, a snare drum and a ratchet. An engine running up through its gears, played by an orchestra with total commitment.
Hook: One short, catchy climbing tune, played six times, once for each gear. Each time it starts low and climbs, tighter and more urgent as it rises, like an engine revving. At the top a ratchet clicks, the whole orchestra drops in pitch for a split second, and the tune starts climbing again, faster and higher than before, with more instruments. First gear is bassoons and cellos alone. By fourth gear the trumpets have it. In sixth the whole orchestra is flat out, with the piccolo screaming on top. It ends at the top of sixth gear on one enormous held chord and a timpani hit.

Instrumental.

### the-old-ox-polka · The Old Ox Polka · The Overture Players
Approach: instrumental. A polka for solo tuba, a tractor that nothing can hurry, while the violins race past
Style: jolly comic polka for orchestra, on an original tune, 116 BPM, key of B-flat major. A solo tuba carries the tune, huge, proud and a little breathless, over an oom-pah of bassoons and plucked double basses, with a chirping piccolo, a woodblock, strings and a snare drum. The tuba is an old tractor on a country road, and it is having the time of its life.
Hook: The tuba plays a broad, bouncing polka tune from the first bar, and the piccolo chirps an answer after every phrase, like a bird riding on the bonnet. Three times a fast car comes past: the violins race through in a blur of running notes with a cymbal swish, and the tuba does not change its pace by a hair. The third time the violins come limping back the other way, and the tuba overtakes them, with the whole orchestra joining its tune at full strength. It ends on the tuba's lowest note and one chirp from the piccolo.

Instrumental.

### thief-on-tiptoe · Thief on Tiptoe · The Overture Players
Approach: instrumental. A celesta on tiptoe: a car theft, with two enormous accidents
Mix: gentle
Style: sly comic ballet miniature on an original tune, 112 BPM, key of E minor. A celesta plays a tinkling, tiptoeing tune, close-up and razor sharp, over tense pizzicato strings and a creeping bass clarinet, with a full orchestra and a whole percussion section lying in wait. A thief on tiptoe, every note a held breath.
Hook: The celesta's tinkling tune from the first bar, with the pizzicato strings tiptoeing under it and the bass clarinet answering each phrase with a run down the stairs. Twice, in the middle of a phrase, the entire orchestra falls over: one enormous crash of cymbals, bass drum, brass and a clattering xylophone, as if someone had walked into the percussion section. One frozen bar, a single "pling" from the celesta to check that nobody heard, and the tiptoe starts again, tighter and more tense than before. The second crash is bigger. It ends with the celesta running up to its top note and one tiny pluck: got away.

Instrumental.

### fugue-in-five-lights · Fugue in Five Lights · The Harbourside Baroque Ensemble
Status: spare
Note: made 2026-11-30 as a musicbox score, music/synth/fugue-in-five-lights.scrim (on Patch Bay since 2026-12-01), so this prompt is not needed.
Approach: instrumental. A Baroque fugue as a police chase: five voices join one by one, each with a siren figure
Style: brilliant, driving Baroque fugue in the style of the early 1700s, on an original subject, 126 BPM, key of D minor. A crisp harpsichord, two violins, viola, cello and a bustling double bass, with a pair of oboes. Played by a period-instrument group at full tilt, bright and dry.
Hook: The harpsichord states the subject alone: a darting, running tune that sounds like somebody making off with something. One by one four more voices come in after it with the same tune, like patrol cars joining a chase, and each newcomer announces itself with a two-note "nee-naw" siren figure on the oboes before it takes up the subject. The nee-naw becomes the countersubject and never leaves. With each entry the texture is busier and the tempo a notch faster, until all five voices are tumbling over each other. One held breath on a hanging chord, then a blazing last entry with the subject in the bass and the nee-naw on top, and a grand major chord to end.

Instrumental.

### concerto-for-car-horn · Concerto for Car Horn and Orchestra · Dame Clara Klaxon and the Bay Philharmonic
Approach: instrumental. A pompous Classical-era concerto where the soloist is a car horn, taken completely seriously
Horns: yes
Style: bright, courtly Classical-era concerto finale in the style of the 1780s, on an original rondo theme, 132 BPM, key of F major. A small orchestra of strings, two oboes, two French horns and timpani, and one soloist: a tuned taxi horn with two notes (a squeeze-bulb horn, played as a musical instrument, as in orchestra pieces of the 1920s), treated as a noble solo instrument. The orchestra plays with perfect elegance, and the soloist with enormous self-importance.
Hook: The orchestra plays a graceful eight-bar rondo tune, and the soloist answers every phrase with a perfectly timed "honk-honk". The honking answers run through the whole movement and grow more ambitious each time: in rhythm, in dialogue with the oboes, then racing the violins. Then a cadenza for the horn alone: a furious flurry of honks, one long proud honk, and a trill between its two notes, greeted by a roll of the timpani. The orchestra sweeps back in with the tune, and the horn has the last word: two honks, exactly on the final chords.

Instrumental.

### ode-to-joyride · Ode to Joyride · The Bay Philharmonic and Chorus
Note: kept 2026-12-01: the take of 2026-11-30, dismissed at first, heard again and kept. Made through gemini-gen. Sung, on a real tune.
Approach: Beethoven's Ninth, a hymn to borrowing cars, from one voice to everybody
Style: grand choral finale on the public-domain "Ode to Joy" melody from Ludwig van Beethoven's Ninth Symphony (1824), key of D major, 4/4. It starts at 100 BPM and ends in a 160 BPM gallop. A full symphony orchestra with timpani, trumpets and piccolo, a huge mixed choir, and a heroic bass-baritone soloist who starts alone. Sung in English with total, glorious sincerity, every word clear.
Hook: The famous tune, note for note in even quarter notes: F# F# G A, A G F# E, D D E F#, F# E E. First the cellos and basses play it alone, low and tense, like something about to break loose. The solo baritone sings verse 1 over plucked strings only. Then the whole choir and orchestra crash in for verse 2, with timpani on every downbeat. Each "Joyride!" is shouted by the full choir on two hard accented notes with a cymbal crash. Verse 3 pulls back to a choir hissing the words through its teeth over stalking pizzicato, bursting to get out, then a snare roll, one held breath, and the last verse at double speed with piccolo and triangle racing on top. The final "Joyride!" comes three times, each higher, then one enormous chord, cut off dead.

[Verse 1, solo baritone, bold and proud]
Joyride, joyride, shining morning
Not my car and not my keys
Two small wires and no warning
Off we go with perfect ease

[Verse 2, full choir and orchestra]
Past the harbour, past the lighthouse
Past the precinct, wave hello
Every Pip and every Brawler
Has a place it wants to go

[Shouted by everyone]
Joyride! Joyride!

[Verse 3, hissed through the teeth, bursting to get out]
Bring it back before the evening
Park it where it was before
Leave a note upon the windscreen
"Thank you. May I borrow more?"

[Verse 4, double speed, everyone]
Joyride, joyride, all together
Every driver, every lane
If you find your car is missing
It will soon be back again

[Finale]
Joyride! Joyride! Joyride!

### where-is-my-car · Where Is My Car? · The Bay Philharmonic and Chorus
Status: spare
Note: heard 2026-11-30 and dismissed, and again 2026-12-01 (one take, through gemini-gen, now in gemini/radio/unheard/dismissed/). A bit bland. Sung, on a real tune.
Approach: Beethoven's Fifth, the four-note knock, deadly serious
Style: furious symphonic drama on the public-domain first movement of Ludwig van Beethoven's Fifth Symphony (1808), key of C minor, a driving 108 BPM. Full orchestra: slashing strings in unison, snarling horns, pounding timpani. A male chorus of basses and tenors barks the four-note motif, and a tragic, over-acting tenor soloist sings the verses. Sung in English. Everything is deadly serious.
Hook: The four-note motif, three short notes and one long one: G G G E-flat, then F F F D. Each time, the chorus sings four words on it in unison with the whole orchestra, short-short-short-LONG, and then comes one full bar where nobody dares to breathe. The verses race along over the motif hammering away in the strings, climbing higher with each line. Before the last section a single oboe wails a heartbroken solo, milking every note, then the motif crashes back in. It ends with the motif four times, faster and faster, and one final chord on "CAR!", cut off dead.
Avoid: long vowels, a lush romantic sound

[The motif, full orchestra and chorus]
Where is my car?
It was right there.

[Verse 1, tenor]
I parked it by the harbour wall
I locked the door, I checked it all
I bought a coffee, turned around
And there was nothing on the ground

[The motif]
Where is my car?
Who took my car?

[Verse 2, tenor]
The officer has made a note
He asked me if it was a boat
He looked for clues, he scratched his head
"It could be purple now," he said

[Oboe solo, heartbroken, milking every note]

[The motif]
Where is my car?
There is my car!

[Finale, faster and faster]
Why is it green?
Who's at the wheel?
Come back, my car!
Car! Car! Car! CAR!

### the-parking-chorus · The Parking Chorus · The Harbourside Choral Society
Note: kept 2026-12-01: the take of 2026-11-30, dismissed at first, heard again and kept. Made through gemini-gen. Sung, on a real tune.
Approach: Handel's Hallelujah chorus, for a free parking space
Style: jubilant baroque oratorio chorus on the public-domain "Hallelujah" chorus from George Frideric Handel's "Messiah" (1741), key of D major, 4/4, 104 BPM. A baroque orchestra with bright trumpets, timpani, strings and organ, played with crisp, bouncing rhythms. A big four-part choir with ringing sopranos and booming basses, singing in English with complete, overflowing joy about finding a parking space.
Hook: The famous four-note shout, long-short-short-long, is sung on "Free park-ing space!" by the whole choir in block chords, with trumpets and timpani punching the same rhythm. The basses alone sing "And nobody's in it" on the grand rising line, then the sopranos repeat it higher, then everyone. In the middle section the voices pull in close over the organ alone, trembling with awe. Then "Right outside!" climbs step by step with a trumpet on top, to a full stop, one whole bar of held breath, and the final broad, enormous "Free... parking... space!" over a long timpani roll.
Avoid: a pop or gospel style

[Chorus, everyone]
Free parking space! Free parking space!
Free parking space! Free parking space! Free parking space!

[Basses alone, then sopranos, then everyone]
And nobody's in it
And nobody's in it
And it's free, and it's free until Monday

[Trembling with awe, organ only]
We have circled the harbour
We have circled the square
For an hour and a quarter
There was nothing, nothing there

[Building, step by step]
Right outside! (Right outside!)
By the door! (By the door!)
In the shade! (In the shade!)
And nobody saw it before!

[Chorus, everyone]
Free parking space! Free parking space!
For ever and ever, free parking space!

[Finale, broad and enormous]
Free... parking... space!

### the-cant-cant · The Can't-Can't · The Bay Opera Company
Note: kept 2026-12-01: the take of 2026-11-30, dismissed at first, heard again and kept. Made through gemini-gen. Sung, on a real tune.
Approach: Offenbach's can-can, sung by the one who got away
Style: wild comic galop on the public-domain "Galop infernal", the can-can from Jacques Offenbach's "Orpheus in the Underworld" (1858), 160 BPM in a bouncing two, key of D major. A rowdy theatre-pit orchestra: shrieking piccolo, oom-pah tuba and trombones, cymbal crashes, snare drum, and a police whistle played in rhythm. A music-hall chorus line of women as the drivers, belting in bright unison like a cabaret troupe, not opera singers, and a puffing male chorus of policemen who answer them.
Hook: The famous kicking tune from the first bar. The women sing "No, you can't, can't, can't-can't-can't catch me" exactly on the can-can melody, and the policemen answer each line with a shouted "Yes we can!" and a cymbal crash. Every chorus is faster than the last. Between the choruses the trombones play the big falling oom-pah line and the chorus whoops and shrieks like can-can dancers. Before the last chorus everything stops for one bar while a single police whistle blows, then the fastest chorus of all, where the policemen give up and shout "No we can't!", a held high note, and a final crash.
Avoid: a solo opera voice

[Chorus]
No, you can't, can't, can't-can't-can't catch me (Yes we can!)
No, you can't, can't, can't-can't-can't catch me (Yes we can!)
I'm away, way, way down by the sea
No, you can't, can't, can't-can't-can't catch me!

[Verse 1, the women]
Round the fountain, through the market
Find a car and never park it
Up the kerb and down the alley
Faster than the rally!

[Chorus]

[Verse 2, the policemen]
We have whistles, we have sirens
We have sixteen brand-new tyres
We have roadblocks, helicopters
None of them have stopped her

[Police whistle, one bar alone]

[Last chorus, the fastest]
No, you can't, can't, can't-can't-can't catch me (No we can't!)
No, you can't, can't, can't-can't-can't catch me (No we can't!)
I'm away, way, way down by the sea
No, you can't, can't, can't-can't-can't catch me!

### the-blue-traffic-jam · The Blue Traffic Jam · The Bay Philharmonic and Chorus
Approach: Strauss waltz, blissful and elegant, with sopranos as car horns
Status: spare
Note: put aside 2026-11-30 for an instrumental with the same joke, The Bumper to Bumper Waltz.
Mix: gentle
Style: elegant Viennese waltz on the public-domain melody of "The Blue Danube" by Johann Strauss II (1866), key of D major, in 3/4. It opens broad and glittering, full of promise, then swings into a full ballroom waltz at about 174 BPM, one sweep to the bar. A lush Viennese orchestra: sweeping violins, oom-pah-pah basses and horns, harp, triangle. A refined mixed choir sings in English as if at a New Year's concert, radiant and blissful, about being stuck in traffic.
Hook: The famous rising tune, D D F# A A, and after each phrase its two answering chords are sung by the sopranos as car horns: "beep-beep! beep-beep!", high, short and exactly in time, doubled by muted trumpets. The broad opening has glittering strings and one proud, solitary "beep". The second strain is grand and loud, with cymbal crashes and the men booming the tune. Near the end the waltz winds up tighter and tighter, almost to a stop, as if the traffic is finally moving, one held breath, then it rushes into the fastest, loudest waltz and one final "BEEP!" from everyone.
Avoid: a rock or pop beat

[Introduction, broad and glittering]
(beep)

[Waltz 1]
Stuck in the traffic (beep-beep, beep-beep)
Nobody's moving (beep-beep, beep-beep)
Bumper to bumper (beep-beep, beep-beep)
All the way down to the sea
Stuck in the traffic (beep-beep, beep-beep)
Since half past seven (beep-beep, beep-beep)
I've read the paper (beep-beep, beep-beep)
And the man in front read it to me

[Waltz 2, grand and loud]
Oh, how lovely is the bus in front
Oh, how slowly all the seagulls go by
We could walk there, but we never do
So we sit and we honk at the sky

[Waltz 1, winding up almost to a stop, full of hope]
Wait, are we moving? (beep-beep, beep-beep)
We may be moving! (beep-beep, beep-beep)
No. It was nothing. (beep, beep)

[Finale, fast and loud]
Stuck in the traffic (beep-beep, beep-beep)
Happy as can be (beep-beep, beep-beep)
Nobody's moving (beep-beep, beep-beep)
All the way down to the sea!
(BEEP!)

### tiptoe · Tiptoe (Dance of the Sugar Plum Thief) · The Overture Players
Approach: Tchaikovsky's celesta, a whispered heist with two loud accidents
Status: spare
Note: put aside 2026-11-30 for an instrumental with the same joke, Thief on Tiptoe.
Mix: gentle
Style: sly, nerve-tingling miniature on the public-domain "Dance of the Sugar Plum Fairy" from Pyotr Ilyich Tchaikovsky's "The Nutcracker" (1892), key of E minor, 2/4, 72 BPM. A twinkling celesta plays the tune over taut plucked strings, and a chuckling bass clarinet slides down in the gaps. A choir of women hisses and half-sings the words in English in an urgent stage whisper, razor crisp and right up against the microphone, like cartoon burglars, wound tight with suspense. Two sudden, enormous shocks.
Hook: The celesta's famous tinkling tune, with every "tip-toe, tip-toe" sung staccato exactly on its notes, and the bass clarinet's falling chuckle answering each line. Twice the whole orchestra interrupts with one huge, sudden crash and a scream from the choir, followed by two bars where nobody moves and one hissed word. The tune then starts again, even tighter and more tense. The last verse speeds up as they drive away, with the pizzicato strings racing, and it ends on a single celesta note and a hissed last word.
Avoid: a steady pop beat

[Verse 1, hissed and staccato, wound tight]
Tip-toe, tip-toe, to the car
Tip-toe, tip-toe, not too far
Look to the left, look to the right
Nobody's out in the street tonight

[One huge crash from the whole orchestra, a scream, then everybody freezes]
[Hissed] Sorry.

[Verse 2, even more tense]
Tip-toe, tip-toe, try the door
Tip-toe, tip-toe, done this before
One little wire, two little wires
Touch them together and mind the tyres

[One huge crash from the whole orchestra, a scream, then everybody freezes]
[Hissed] Wrong car.

[Verse 3, faster and faster]
Tip-toe, tip-toe, there she goes
Engine purring, on her toes
Down the hill with the headlights off
Nobody heard but a seagull's cough

[One celesta note]
[Hissed] Goodnight.

### ride-of-the-sky-patrol · Ride of the Sky Patrol · The Bay Opera Company
Approach: Wagner at full blast, the police helicopter as three sopranos
Status: spare
Note: put aside 2026-11-30: it sets words to a real tune, and the sung songs of this station all came out as the same opera singing.
Style: thundering Wagnerian opera on the public-domain "Ride of the Valkyries" from Richard Wagner's "Die Walküre" (1870), key of B minor, a galloping 9/8 at 92 BPM. Massed brass, with trombones and horns blaring the theme, swirling string runs, trilling woodwinds, crashing cymbals and timpani. Three enormous dramatic sopranos as helicopter pilots, with battle cries, and one hapless tenor far below as the driver. Sung in English.
Hook: Swirling strings and trills build for four bars, then the trombones blast the famous leaping theme. The sopranos' war cry is "He-li-cop-ter!", belted on the leaping notes of the theme, with a cymbal crash on the top note. Under the theme the low strings and timpani chop in a fast, steady pattern like rotor blades. The tenor's lines are frantic and breathless over one trembling violin, and each time the full brass flattens him. It ends with the sopranos holding a huge high chord while the brass play the theme one last time, and a final crash.

[Introduction, strings swirling, then the brass theme]

[The three sopranos]
Helicopter! Helicopter!
We can see you from the sky!
Helicopter! Helicopter!
You can drive but you can't fly!

[The tenor, frantic and breathless, far below]
I am underneath a tree
Surely they cannot see me

[The three sopranos]
Searchlight! Searchlight! On the oak tree!
There's a bumper sticking out!
Helicopter! Helicopter!
Every patrol car, turn about!

[The tenor, frantic]
I will wait until it's night

[The three sopranos, enormous]
We have got a very big light!

[Finale, full brass]
Helicopter! Helicopter!
Five lights of heat and nowhere to hide!
Helicopter! Helicopter!
This is the Sky Patrol! Pull to the side!

### the-car-alarm-aria · The Car Alarm Aria · Dame Clara Klaxon
Approach: Mozart's rage aria, a coloratura soprano who is also the alarm
Status: spare
Note: put aside 2026-11-30: it sets words to a real tune, and the sung songs of this station all came out as the same opera singing.
Style: furious coloratura soprano aria on the public-domain "Der Hölle Rache", the Queen of the Night's aria from Wolfgang Amadeus Mozart's "The Magic Flute" (1791), key of D minor, 138 BPM. A crisp classical-period orchestra of stabbing strings, oboes, horns and timpani, played tight and dry with hard accents. A terrifying, glittering coloratura soprano with needle-sharp high notes, singing in English, enraged that her car has been stolen.
Hook: The famous staccato runs up to the very highest notes are the car alarm: she sings them on "wee-oo, wee-oo" and "beep-beep-beep-beep", bouncing on the top notes, perfectly in tune and absurdly fast, and the strings answer each burst with hard stabs. The verses are spat out in a fury, with the orchestra hitting on each accented word. Before the last alarm the orchestra stops dead and she sings one line alone, ice cold and seething with menace, then the longest and highest alarm run of all, and three final chords.
Avoid: a pop voice

[Verse 1, furious]
Who has taken my Peregrine?
Who has dared to open the door?
It was parked by the fountain, gleaming
And now it is there no more!

[The alarm, staccato, very high]
Wee-oo, wee-oo, wee-oo, wee-oo!
Beep-beep-beep-beep-beep-beep-beep!
Ah-ha-ha-ha-ha-ha-ha-ha-ha!

[Verse 2]
I will call the chief of the precinct!
I will call the mayor at home!
I will climb the lighthouse and scream it
Till the thief leaves my car alone!

[The alarm]

[Alone, ice cold and seething with menace]
You forgot one thing, little thief
I never fixed the brakes

[The last alarm, the highest and the longest]
Wee-oo, wee-oo, wee-oo, wee-oo!
Ah-ha-ha-ha-ha-ha-ha-ha-ha!
Beep!

### la-donna-e-automobile · La Donna è Automobile · Enzo Carburetti
Approach: Verdi's tenor aria, a vain tenor in love with a terrible car
Status: spare
Note: put aside 2026-11-30: it sets words to a real tune, and the sung songs of this station all came out as the same opera singing.
Style: swaggering tenor aria on the public-domain melody of "La donna è mobile" from Giuseppe Verdi's opera "Rigoletto" (1851), a bouncing fast waltz in 3/8, about 138 BPM, key of B major. An Italian opera-house orchestra with a bouncing oom-pah-pah of plucked strings, bassoon and horns, and big flourishes between the verses. A vain, ringing tenor with a slight Italian accent, singing in English, who shows off on every high note.
Hook: The famous bouncing tune from the first line. At the end of each verse the oom-pah-pah stops dead so the tenor can hold a ridiculous high note far too long, until the orchestra crashes back in. After every verse the full orchestra plays the tune as a loud flourish, and the trumpets honk its last two notes like a car horn. The last verse ends on his longest high note of all, which cracks into a cough, then one final chord.
Avoid: singing in Italian

[Verse 1]
This old automobile
Has a loose steering wheel
She rattles, she wheezes
She stops when she pleases
One door is yellow
The other one fell, oh
But when she is running
Ah! She is stunning!

[Orchestra flourish]

[Verse 2]
Her brakes are a rumour
She's in a bad humour
The mirror is missing
The engine is hissing
I found her last Sunday
I'll leave her on Monday
But when she is running
Ah! She is stunning!

[Orchestra flourish]

[Verse 3]
A Peregrine passes
All chrome and dark glasses
Farewell, automobile!
I've found a new wheel!

[The longest high note of all, which cracks into a cough]
A new wheel!

### smash-a-dor · Smash-a-dor · The Bay Opera Company
Approach: Bizet's Toreador song with a bullring band
Status: dropped
Note: tried 2026-11-30: generic, bland opera slop. A solo opera voice comes out as stock opera, whatever the Avoid line says.
Style: swaggering comic aria on the public-domain melody of the "Toreador Song" from Georges Bizet's opera "Carmen" (1875), 108 BPM, key of F minor, the refrain in F major. A bullring band, not a polite opera house: blaring paso-doble trumpets, snare drum, tuba, timpani, and a flamenco section of castanets, hand-claps and stamping heels, recorded close and dry. A huge, chest-thumping bass-baritone showman who rolls his Rs and milks every word, and a rowdy male crowd as the chorus.
Hook: In the refrain, every "Smash-a-dor!" is a hard shout from the crowd, hit with a brass stab, a cymbal and a bass drum together like two cars colliding, then answered by a crowd "Olé!". The verses run on castanets, claps and stamping heels alone, close-up and crisp, and the band crashes back in for the refrain. A wild paso-doble trumpet fanfare between the refrains. "Gold! Silver! Bronze!" are three separate full-band hits. The finale shouts "Smash! A! Dor!" as three hits, each louder, then a bar of silence and a single castanet click.
Avoid: polite grand-opera singing with heavy vibrato on every word, a soft or blurry orchestra

[Verse 1]
In the scrapyard, where the cranes are sleeping
And the old cars rust beneath the sky
There's a ring of mud and twisted metal
Where the bravest drivers say goodbye
To their bumpers!

[Refrain]
Smash-a-dor! On guard!
Smash-a-dor! Smash-a-dor!
And think, yes, think, as bumpers bend and fly
A medal is waiting
For the last one alive
Gold! Silver! Bronze! Smash-a-dor!

[Verse 2]
See the Burro, see the rusty Haulier
See the Pip with only one good door
Back them up and hit them with your trunk, sir
That is what the trunk is really for
In the derby!

[Refrain]

[Finale]
Smash-a-dor! Smash-a-dor! Smash! A! Dor!

## neon · Neon 88.1
Genre: synthwave and the eighties
Want: 9

### insert-coin · Insert Coin · Dial Tone
Note: kept 2026-11-30, with the payphone words. Take 1 came through gemini-gen. Take 2 the user made by hand (Gemini named the file Ten Past Four) and found the best so far.
Approach: cold minimal synth-pop, an ice-cold payphone in love with the one who always picks up
Style: cold, minimal early-1980s synth-pop, 132 BPM, key of D minor. A stiff drum machine with a hard clap and tinny hi-hats, a buzzing monophonic bass synth, one piercing, catchy lead synth, and nothing else: lots of empty space. An ice-cold, commanding male baritone, rigid and exact as a machine, burning underneath, and a bright female voice that only says "Insert coin".
Hook: A beeping eight-note lead synth riff, like the keys of a push-button phone, opens the song and returns between all the sections. In the chorus the female voice raps out "Insert coin" hard on the beat, and each time a bright bell synth answers with a coin's "ding". The verses are only bass, drum machine and the ice-cold voice. In the bridge everything drops out but a ticking hi-hat while he counts down the time, then one held breath, and the riff crashes back with a second synth an octave higher. It ends in the middle of the riff, on the word "Disconnected".
Avoid: lush pads, a wash of reverb

[Verse 1]
I stand on the corner, I do not move
I have one cord and nothing to prove
You walked up to me at ten past four
You gave me a coin. I wanted more.

[Chorus]
(Insert coin) I count your time
(Insert coin) For a little while you're mine
(Insert coin) Three minutes, then you go
(Insert coin) I am a payphone. I love you so.

[Verse 2]
The others pass me, they walk on by
I ring for you. You don't ask why.
A voice with a job across the bay
You hold me close. Then you drive away.

[Chorus]

[Bridge, only a ticking hi-hat]
Three minutes. Two minutes.
One minute. Please.
Ten seconds. Nine seconds.
Do not hang up on me.

[Chorus]

[Outro]
Disconnected.

### near-miss · Near Miss · Vetta Vox
Note: kept 2026-11-30. The queue's request was refused once ("I'm having a hard time fulfilling your request"), and the user then made it by hand.
Approach: Italo disco, a proud singer who passes everything by an inch, and a vocoder robot that counts the chain
Style: early-1980s Italo disco, 124 BPM, key of A minor. A galloping octave synth bass, a four-on-the-floor kick with a clap on two and four, bright arpeggiated synths, electronic tom fills that go "pew pew", soaring string pads. A proud, glamorous female lead with a slight accent, singing in English, and a male vocoder robot voice that sings the title.
Hook: The vocoder robot sings "Near, miss" on two falling notes, alone, at the very start and after each chorus line, each time followed by a "pew-pew" tom fill. The verses are stripped and tense: bass, kick and her voice. The chorus opens up with the arpeggio and the strings. The middle breaks down to the kick and the vocoder counting the chain higher and higher, then a rising synth sweep and a roll of claps bring the last chorus back a whole step higher. It ends on the vocoder alone.
Avoid: a modern EDM drop

[Intro]
(Near. Miss.)

[Verse 1]
I take the highway flat out at night
A truck on the left, a bus on the right
A gap between them, thin as a kiss
I do not touch them. I only miss.

[Chorus]
Near miss (near miss)
An inch away is close enough for me
Near miss (near miss)
I count them in a chain: one, two, three
I don't lift and I don't brake
Tell me, what could go wrong?
Near miss, all night long

[Verse 2]
You came the other way, a Kestrel in red
One inch of air, and it went to my head
I turned around, I chased you down
The closest thing to love in this town

[Chorus]

[Breakdown, the vocoder alone over the kick]
(Times two. Times three. Times four. Times five.)

[Chorus, a whole step higher]

[Outro]
(Near miss. ...Contact. Chain lost.)

### eight-car-garage · Eight Car Garage · Chaz Deluxe
Note: kept 2026-12-01: the take of 2026-11-30 (2:54), dismissed at first, heard again and kept over a second take of 2026-12-01 (3:01, now in gemini/radio/unheard/dismissed/). Made through gemini-gen.
Approach: electro-funk with slap bass, an eighties show-off, and a talk box that counts the bays of his garage up to eight
Style: mid-1980s electro-funk, 108 BPM, key of E minor. A fat synth bass doubled by a slap bass, a booming drum machine with electronic claps and cowbell, bright stabbing brass synths, a scratchy funk guitar, and a talk-box synth that sings the hook and the numbers like a robot. A swaggering, smug male singer who thinks he is the coolest man alive, with female backing singers.
Hook: The talk box counts all through the song: after each car he names, it sings the number of its bay on a rising funky line, one step higher each time, from "one" up to "eight". In the chorus the talk box sings "Eight car garage" and the backing singers answer "count 'em!" with two brass stabs. In verse 2 the groove strips down to bass and claps while he answers the door. A slap-bass solo, then the last chorus with the talk box and the singers trading lines, a sudden stop, and he says the last line.

[Intro]
[Spoken] Step inside. Don't touch anything.

[Verse 1]
Got a Peregrine in bay one, she has never seen the rain (one!)
A Kestrel in bay two, and I forget from where she came (two!)
Bay three's a purple Brawler, it was red on Saturday (three!)
Bay four's a yellow Bay Cab, and I let the meter play (four!)

[Chorus]
Eight car garage (count 'em!)
Every safehouse that I got, the same cars waitin' there
Eight car garage (count 'em!)
I didn't buy a single one, and baby, I don't care

[Verse 2]
Bay five's a Ridgeback, bay six a Longhorn bike (five! six!)
Bay seven is a Sandflea for the days I feel like (seven!)
[Spoken] Hold on. Somebody's at the door. ...Yeah? No. Never seen that car. That one? Never seen it either.
And bay eight is an Old Ox, that's a tractor, and she's green (eight!)
It was all that I could find that night. The finest thing I've seen.

[Chorus]

[Slap bass solo]

[Chorus]

[Outro]
[Spoken] Nine? There's no bay nine. ...I'm gonna need another district.

### mullet-in-the-wind · Mullet in the Wind · Rick Strobe
Note: kept 2026-12-01, the first take of the rewrite, made through gemini-gen.
Approach: eighties pop-rock with cowbell and a talk-box solo
Note: tried 2026-11-30, with no Hook at the time: some really strong elements (the instrumentation, the synth sounds, punchy and funky high-impact transients), but incoherent, with abrupt changes between the parts. Rewritten as one groove that never stops.
Style: 1980s pop-rock at a steady, driving 132 BPM, key of E major. One groove from the first bar to the last: bright palm-muted electric guitars chugging in eighth notes, a cowbell on every beat, a big gated snare on two and four, a big, bright synth pad. A talk-box guitar for the solo. A confident, cheesy male voice having the time of his life, with gang vocals on the "whoa-oh".
Hook: The cowbell and the chugging guitar riff never stop: they run under the verses, the chorus and the solo alike. The chorus only adds to them, with the gang shouting "whoa-oh" on two notes after each line and the synth doubling the melody. Drum fills lead from each section into the next, with no stops and no change of feel. The talk-box solo "sings" the chorus melody over the same groove. The one break in the song is a falling tom fill and one held breath before the last double chorus, which ends on one held chord and a last cowbell hit.
Avoid: sudden stops, a change of tempo or feel between sections, a modern rock sound

[Verse 1]
I got business in the front, I got a party in the back
Got a Brawler with the windows down and a tape deck in the rack
The girls at the gas station, they all know my name
They say "Rick, it's not the eighties," I say "Baby, it's the same"

[Chorus]
My mullet in the wind (whoa-oh)
Doin' ninety round the bend (whoa-oh)
Hairspray, highway, never gonna end
I got my mullet in the wind

[Verse 2]
A cop pulled me over by the lighthouse on the shore
He said "Son, d'you know how fast you were..." I said "What's a speed limit for?"
He looked at my hair and he took off his hat
He said "I can't write a ticket to a man who looks like that"

[Chorus]

[Talk-box solo]

[Bridge]
Some guys got a mortgage, some guys got a plan
I got a can of hairspray and a cassette in my hand

[Chorus]
[Chorus]

### midnight-bay-cab · Midnight Bay Cab · Harbour Lights
Note: kept 2026-12-01, the first take, made through gemini-gen. The user held it as a maybe, to keep if a station lacked songs: Neon lacked two once its musicbox pieces moved to Patch Bay.
Approach: breezy city pop, sincere, with slap bass and a horn section
Style: breezy 1980s city pop sung in English, 112 BPM, key of F major with rich, jazzy seventh chords. A bouncing slap bass, crisp funk guitar chops, a glittering electric piano, a tight horn section, driving congas, a glossy saxophone. A radiant, clear female lead with stacked harmonies. Sunny, sophisticated and sincere.
Hook: The bouncing slap bass and a bright five-note riff from the horn section carry the whole song: the riff opens it, answers each line of the chorus and closes it. "Midnight Bay Cab" is sung on a rising, yearning melody in stacked harmonies, and the slap bass pops a fill right after it. The pre-chorus climbs through unexpected jazzy chords and holds one suspended chord for a bar of held breath before the chorus. A saxophone solo over the chorus chords, then the last chorus goes up a half step with the horns playing a counter-melody. It ends on the horn riff and one short final chord.

[Verse 1]
The meter's running and the windows are down
Yellow light across the sleeping town
I don't know the driver and he doesn't know me
He says "Where to?" I say "Just the sea"

[Pre-Chorus]
And the radio plays something I used to know
And the fare goes up, but I can't let go

[Chorus]
Midnight Bay Cab, take the long way round
Midnight Bay Cab, don't put me down
Past the harbour lights, with the meter on
Midnight Bay Cab, drive me till the night is gone

[Verse 2]
He says his shift was over hours ago
He says the cab's not his, as far as cabs go
He found it by the fountain with the engine on
And he's been giving people rides since dawn

[Pre-Chorus]

[Chorus]

[Saxophone solo]

[Chorus, up a half step]

### tail-lights · Tail Lights · Night Shift
Note: kept 2026-12-01, the first take, made through gemini-gen. The user held it as a maybe, to keep if a station lacked songs: Neon lacked two once its musicbox pieces moved to Patch Bay.
Approach: sincere night-drive synthwave, Gemini writes the words
Style: driving outrun synthwave with vocals, 104 BPM, key of F-sharp minor. A pumping sidechained synth bass in eighth notes, a big gated snare, a bright arpeggio, wide analog pads, a soaring lead synth with a wide vibrato, and a clean electric guitar with a chorus effect. A yearning, aching male voice, with a female voice joining in the chorus.
Hook: The arpeggio plays alone for four bars, then one huge snare hit brings in the bass. The title is sung on two long notes, and the lead synth answers with a falling four-note line. The second verse adds the guitar. A lead synth solo in the middle, then the track strips down to the pad and the voice alone, a rising snare roll, one held breath, and the last chorus with both voices. It ends on one last snare hit and its echo.
Brief: A sincere song, not a joke, about driving alone at night on an empty coast highway behind a pair of red tail lights far ahead, never catching them and never wanting to: the dashboard glow, the lighthouse sweeping the road, the radio fading in and out, the white line.

### lighthouse-girl · Lighthouse Girl · The Shoulder Pads
Note: kept 2026-12-01, the first take, made through gemini-gen.
Approach: bright eighties synth-pop love song, Gemini writes the words
Style: bright, bouncy mid-1980s synth-pop, 128 BPM, key of C major. A snappy drum machine with a gated snare, a rubbery synth bass, bell-like digital synths, a clean rhythm guitar, a marimba-like synth hook, big backing vocals. A boyish, eager male lead who means every word.
Hook: A marimba-like synth riff of six notes opens the song and returns after each chorus. The chorus is a call and answer: he sings "Lighthouse girl", and the backing singers answer with a rising "ooh" like a beam of light turning. The pre-chorus stops dead for one beat before the chorus. A short, bright synth solo, then a key change up a step for the last chorus. It ends on the six-note riff and a single snare hit.
Brief: A joyful, head-over-heels, slightly silly love song about a boy with a beat-up car who is in love with the girl who keeps the lighthouse: he drives out to the point each night and flashes his headlights at her, and she turns the big light his way. Told with vivid, concrete pictures: the stairs, the lamp, the fog, the fishing boats coming in.

### dont-stop-at-the-roadblock · Don't Stop at the Roadblock · Stadium Hair
Note: heard 2026-12-01 and dismissed (one take, through gemini-gen, now in gemini/radio/unheard/dismissed/).
Approach: arena power-pop, an inspirational anthem from piano to stadium
Style: 1980s arena power-pop, 120 BPM, key of E major. A piano intro, big synths, stadium drums, a soaring guitar solo. High, heroic male tenor going for every high note, and a crowd singing along on the last chorus. Sung like the most inspirational song ever written. Key change up a step for the final chorus.
Hook: It starts bare and burning: one piano and the voice, already meaning every word. One huge snare hit brings the whole band in at the first chorus. "Don't stop" is two big held notes with the band hitting on each, and a crowd echoing it. The spoken bridge is over rolling piano, and the guitar solo erupts out of it on one screaming bent note. Then a drum fill, the key change, and the last chorus with a stadium crowd singing along and the tenor ad-libbing impossibly high above it. It ends on one big chord and a cymbal crash, cut off.

[Verse 1]
There's a line of cars across the road and a man with a megaphone
He says "This is your final warning," I say "Sir, I'm in the zone"
My mama always told me there are two kinds of drivers, son
The ones who hit the brakes, and the legends. Be the second one

[Chorus]
Don't stop at the roadblock
Don't you ever touch the brakes
Find the gap between the bumpers
It's the only gap it takes
Don't stop at the roadblock
Let your heartbeat be the clock
When the world puts up a wall, child
Don't stop at the roadblock

[Verse 2]
I cut across a lavender field and flattened half the crop
The farmer's waving both his arms, I think he wants me to stop
But I've been reading self-help books, and here is what I've got
The only roadblocks in your life are the ones that you forgot

[Chorus]

[Bridge]
[Spoken, over rolling piano, with total conviction] Somewhere tonight there's a kid with a dream, and a car with three good wheels. This one's for you.

[Guitar solo]

[Key change]
[Chorus]

### my-heart-is-a-scrapyard · My Heart Is a Scrapyard · Velvet Crowbar
Note: kept 2026-12-01, the first take, made through gemini-gen.
Approach: eighties power ballad, from piano to stadium
Style: over-the-top 1980s-style rock power ballad, 72 BPM, key of D major with a key change up to E for the last chorus. It starts with bare, aching piano, then huge drums, a soaring distorted guitar solo and a choir. A male tenor with an enormous, emotional voice that hits very high notes. Ends on the piano alone.
Hook: It starts with a solo piano and a voice raw with heartbreak. The drums come in with one enormous snare hit at the first chorus. "My heart is a scrapyard" climbs to a long, high held note on "scrapyard", answered by the choir. The guitar solo starts on one long, crying bent note and builds to fast runs. A tom fill, the key change, and the last chorus with the full choir and the tenor wailing above it. Then everything cuts off, leaving the bare piano and the last line, breathed right into the microphone.

[Verse 1]
I remember the night you drove away
In the car I worked two whole years to pay
You left me with a hubcap and a note that said goodbye
And an oil stain on the driveway, and I wondered why

[Pre-Chorus]
And now I'm just a pile of parts, rusting in the rain

[Chorus]
My heart is a scrapyard (my heart)
Full of beautiful wrecks
Every crushed and broken bumper
Is a love I can't forget
My heart is a scrapyard (whoa-oh)
And the crane is lifting me
Somebody, somebody, please salvage me

[Verse 2]
They said love is like a fast car, I should have read the signs
But I was doing two hundred and I crossed all of the lines
Now the chop shop man is calling, says he'll give me thirty bucks
For a heart that used to roar, and now it only knocks

[Pre-Chorus]

[Chorus]

[Guitar solo]

[Key change]
[Chorus]

[Outro, bare piano]
My heart is a scrapyard...
[Spoken, right into the microphone] ...open nine to five.

### vacancy · Vacancy · The Night Desk
Note: heard 2026-12-01 and dismissed (one take, through gemini-gen, now in gemini/radio/unheard/dismissed/).
Approach: new wave on a flickering synth stab, Gemini writes the words: the night clerk of a motel on the coast road
Style: urgent early-1980s new wave, 138 BPM, key of G minor. A buzzing synth stab, a bass driving in eighth notes, a chorused clean guitar, a tight drum machine with a live snare cracking over it, a wailing saxophone. A theatrical, throaty female alto, wry and burning, with male backing voices.
Hook: The buzzing synth stab flickers on the off-beats from the first bar to the last, like a neon sign with a loose wire: it drops out for a beat now and then and catches again, and it never stops. The title is sung in three hard syllables, "Va-can-cy", and the backing voices echo it a step lower. The saxophone wails one break over the flicker, then one held breath, and the last chorus with every voice. It ends with the stab buzzing alone, one last flicker, and dark.
Brief: A witty, big-hearted song sung by the night clerk of a little motel on the coast road ("clean sheets, thin walls, no register"), under its buzzing neon sign. The same guest checks in every few nights, always after midnight, always in a different car (a taxi, a tractor, once a whole bus), pays cash, sleeps until morning and is gone at dawn. Patrol cars go by outside and never turn in. The clerk never asks a name, keeps the light on, and wonders.

### book-me · Book Me · Lola Fine
Note: kept 2026-12-01, the first take, made through gemini-gen.
Approach: Hi-NRG diva anthem, a woman who gets caught every Friday to see the officer at the booking desk, whose deadpan voice only asks the booking questions
Style: pounding mid-1980s Hi-NRG dance-pop, 134 BPM, key of C minor. An octave-bouncing synth bass in eighth notes, a booming drum machine with a hard clap, stabbing synth brass, a sparkling arpeggio, orchestra hits. A huge, belting female diva who means every word, and a deep, deadpan male voice that speaks the booking questions.
Hook: The deadpan officer is the hook: his flat spoken voice opens the song alone, "Next. Name?", and in every chorus it answers each line she belts with a booking question, "Name?", "Address?", "Sign here.", "Date?", each one hit by an orchestra stab. Under it all the octave-bouncing synth bass pumps from the first bar to the last without a break. The bridge strips down to the bass and the clap while she pleads, then one held breath, and the last chorus goes up a key. It ends on one orchestra hit and the deadpan voice: "Next."

[Intro]
[Spoken, the deadpan voice] Next. ...Name?

[Verse 1]
Every Friday night they walk me through the precinct door
The same old buzzing strip light and the same old polished floor
And there you are behind the desk, in a shirt of police blue
You stamp a form, you don't look up, and I'm only here for you

[Chorus]
Book me, baby (Name?)
You know my name by heart
Book me, baby (Address?)
The same one from the start
Take my picture, take my fine (Sign here.)
I'll sign anything you say
Book me, baby, book me (Date?)
It's a date! Friday!

[Verse 2]
I could lose them in the oak trees, I could lose them in the rain
But I stop at every roadblock just to see your face again
The other officers all mutter, "She could have got away"
And you write it in the ledger: "Caught again. Friday."

[Chorus]

[Bridge, only the bass and the clap]
A fine for every Friday is a price that I can stand
You have taken all ten fingerprints, but you've never held my hand

[Chorus, up a key]

[Outro]
[Spoken, the deadpan voice] Next.

### zebra-crossing · Zebra Crossing · Vera Stripe
Approach: 1980s funk-pop on a slapped bass guitar riff that is her walk: the one place in town where every car stops for her
Style: bright, strutting mid-1980s funk-pop, 116 BPM, key of E minor. The bass guitar is the lead instrument and the loudest thing in the mix: slapped and popped, with a hard, glassy tone, it plays one syncopated two-bar riff of thumbed notes and popped octaves. A drum machine with a big gated snare, hand claps, bright stabbing synth brass, a chopping clean guitar, a glittering digital electric piano. A proud, glamorous female lead with total confidence, and backing singers who shout "Stop!"
Hook: The slapped bass guitar riff runs from the first bar to the last, the same two bars every time, a strut: it is how she walks, and it never stops, under the verses, the chorus and the solo alike. In the chorus the backing singers shout "Stop!" and the synth brass hits one stab with them, while the bass walks straight on. A slap bass solo over the drum machine and the claps, with the popped notes flying, then one held breath, and the last chorus a step higher. It ends on the riff, alone, and one last "Stop!"

[Verse 1]
I don't own a Kestrel, and I don't own a Peregrine
I've got two good shoes and a jacket I look good in
But there's one place in this town where the traffic has to wait
Dark stripe, white stripe, and I am never late

[Chorus]
Zebra crossing (Stop!)
Every car in the county stops for me
Zebra crossing (Stop!)
A Brawler and a Bayliner and a taxi, that makes three
I look left, I look right, and I take the middle of the street
Zebra crossing (Stop!) The whole town at my feet

[Verse 2]
The man in the Kestrel has a place he has to be
He's drumming on the wheel, and he's looking right at me
So I stop halfway over, and I fix the brim of my hat
Six more stripes to go, sir. Thank you for that.

[Chorus]

[Slap bass solo]

[Verse 3]
On this kerb I'm nobody, with a bag and a bus to catch
On that kerb I'm nobody, with a door I have to latch
But in between the two of them, for fourteen steps or so
The whole town holds its engines, and it watches where I go

[Chorus, a step higher]

[Outro]
(Stop!)
[Spoken] Thank you. You may go.

### nothing-to-report · Nothing to Report · The Harbour Watch
Approach: driving mid-1980s art-pop where a fretless bass guitar answers every line, Gemini writes the words: the night watch on the harbour patrol boat, when nothing happens
Style: driving mid-1980s art-pop, 112 BPM, key of C-sharp minor. The fretless bass guitar is the lead instrument and the loudest thing in the mix: a singing, sliding tone with a wide vibrato, played high on the neck. A crisp drum machine with a big gated snare and a ticking hi-hat, glassy digital synth bells, a wide analog pad, a clean guitar with a chorus effect, and a deep synth note that holds the root under the fretless. A rich, close, burning male voice, proud of the watch, with stacked harmonies in the chorus.
Hook: The fretless bass guitar answers every sung line, from the first to the last, with a sliding phrase of its own, and it plays the tune between the verses: a long, arching melody that slides up to its top note and hangs there. The title is sung on five even notes, "No-thing to re-port", and the fretless slides up after it each time. A fretless solo over the pad and the drum machine, one held breath, and the last chorus with the harmonies and the bells. It ends on the fretless alone, sliding up to its top note, and one snare hit.
Brief: A sincere song, not a joke, sung by the officer on night watch aboard the harbour patrol boat. Nothing happens all night, and the officer loves every hour of it: the boats rocking at their moorings, the lamps along the harbour wall doubled in the black water, two lighthouses turning, a bell-buoy tolling out past the headland, a red lamp blinking on the old lift bridge, one lit window in the town. Every hour the officer writes the same three words in the log: nothing to report.

### neon-getaway · Neon Getaway · The Shoulder Pads
Approach: eighties synth-pop anthem, with a sax solo and a key change
Status: dropped
Note: tried 2026-11-30: too generic and bland, no wow, though the Hook named six events.
Style: 1980s synth-pop anthem at full blast, 118 BPM, key of B minor. A huge gated-reverb snare that cracks like a gunshot, a punchy drum machine, a pulsing analog synth bass in eighth notes, sampler orchestra hits, bright synth-brass stabs, a chorused clean guitar, a screaming saxophone solo. An earnest, soaring male lead with a big female backing choir.
Hook: The chorus starts with a stuttered vocal chop, "Ne-ne-ne-neon getaway!", and every "getaway" lands on an orchestra hit and a gated snare crack. Between the chorus lines a sawtooth synth lead plays a four-note counter-hook that slides up like a siren. The pre-chorus builds on a snare roll and stops dead for one full bar of silence before the chorus slams in. The saxophone solo climbs into screaming high notes. "And here comes the key change" is followed by a huge tom fill and the key change. The song ends on one orchestra hit and the echo of the snare.
Avoid: soft, dreamy, washed-out synthwave, a polite mid-tempo groove

[Verse 1]
Midnight on the coast road, the city's in the mirror
Headlights off, the radio on, I've never seen it clearer
You said "Baby, take the wheel," I said "Baby, whose car is this?"
You said "Don't ask questions, just drive," and then you blew a kiss

[Pre-Chorus]
And the sirens sing in harmony (ooh-ooh)
With the synthesizer inside of me

[Chorus]
Neon getaway, we're never comin' back
Neon getaway, on the wrong side of the track
Hearts on fire, and the engine's on fire too
Neon getaway, me and you

[Verse 2]
We stopped at a gas station, you bought two pairs of shades
It's three o'clock in the morning, but they suit our escapades
There's a roadblock up ahead and a helicopter too
I said "Babe, what's the plan?" You said "I thought the plan was you"

[Pre-Chorus]

[Chorus]

[Saxophone solo]

[Bridge]
We were young, we were wild, we were wanted in three towns
And here comes the key change, so turn the radio up loud

[Key change]
[Chorus]
[Chorus]

## reggae · Swell 94.5
Genre: reggae and Afrobeat
Want: 9
On the dial since 2026-12-02 (v0.36.0), when the user kept nine of its twelve candidates.

### speaker-in-the-door · Speaker in the Door · Four Inch Cone
Note: kept 2026-12-02, the first take, made through gemini-gen.
Approach: heavy roots reggae on a bass line that is the tune, sung by the little speaker in a car door that has to carry it
Style: heavy late-1970s roots reggae in a one-drop rhythm, 76 BPM, key of A minor. The bass guitar is the lead instrument and the loudest thing in the mix: deep, round and thick, playing one rolling melody of eight notes. A drummer who lands the kick and a cracking rimshot together on the third beat, a guitar chopping the off-beats, a bubbling organ, a clavinet, and a horn section of trumpet, trombone and tenor saxophone. A grave, proud male baritone, burning with conviction, and a harmony trio who answer him.
Hook: The bass line is the tune: the bass guitar plays one rolling melody of eight notes, deep and huge, from the first bar to the last, and it never changes; everything else is rhythm round it. In the chorus the trio sing that same melody, note for note with the bass, on the words "speaker in the door". The horns play the bass melody once, an octave up, in the middle. For one bar before the last chorus everything cuts out but the bass, and the band lands back in on the rimshot. It ends on the bass alone, playing its line one last time, and one final rimshot.

[Verse 1]
I am a little speaker in the door of a Pip
Four inches of paper cone, a magnet and a clip
They send me down a bass line as heavy as the sea
And every single note of it has got to go through me

[Chorus]
Speaker in the door (speaker in the door)
I carry the bass, and I ask for more
The window shakes and the handle hums
Speaker in the door, here the bass line comes

[Verse 2]
The mirror on my door is shaking, nobody can see behind
The coins inside the ashtray jump in perfect time
I was built to read the weather and the traffic and the news
But the driver found this station, and now I cannot lose

[Chorus]

[Horns]

[Verse 3]
One day they'll trade this Pip for a car with speakers by the score
Big ones on the back shelf, and a small one in each door
But tonight along the coast road, with the windows open wide
I'm the smallest thing in the county, with the biggest sound inside

[The bass alone, one bar]

[Chorus]

[Outro]
[Spoken] Four inches. Remember that.

### one-more-job · One More Job · The Thirteen Uncles
Note: kept 2026-12-02, the first take, made through gemini-gen.
Approach: 1970s Lagos-style Afrobeat, call and response: a driver whom every contact in the county rings with one more job, and a chorus that answers every line he sings
Style: driving 1970s Lagos-style Afrobeat, 112 BPM, key of E Dorian. Two electric guitars locked together, one picking a tight, dry two-bar figure high up and one scratching chords, a bass guitar on a busy, circling riff, a drummer on a rolling, syncopated beat with barking open hi-hats, congas, a shekere and a clave stick, an electric organ, and a big horn section of trumpets, tenor and baritone saxophones. A commanding male lead who half sings and half declaims, in plain English, and a chorus of women and men who answer him.
Hook: Call and response from the first line to the last: after every line the leader sings, the chorus answers "One more job!" on the same three hard notes, and the horns punch a stab on the last of them. Under it the two guitars and the bass go round their interlocking figure without a break. The horn section plays one long riff between the verses. A tenor saxophone solo over the groove, then one bar of drums and shekere alone, and the last chorus with the horns riffing behind every answer. It ends on the chorus alone, "One more job!", and one horn stab.

[Verse 1]
The payphone rang on the harbour wall (One more job!)
A voice I never met knew my name and all (One more job!)
"Take this parcel to the pier by noon" (One more job!)
"And stay by the phone, I'll call you soon" (One more job!)

[Chorus]
Everybody has an uncle (One more job!)
And every uncle has a plan (One more job!)
I only came to see the sea (One more job!)
Now I am everybody's man (One more job!)

[Verse 2]
The farmer has a truck of sunflowers (One more job!)
The fishmonger has a cousin with no car (One more job!)
The lady from the laundromat has envelopes (One more job!)
And nobody will tell me what they are (One more job!)

[Chorus]

[Tenor saxophone solo]

[Verse 3]
I said "After this one, I will rest" (One more job!)
I said "After this one, I am through" (One more job!)
I walked back home, and I locked my door (One more job!)
And the phone on the corner rang: "It's for you" (One more job!)

[Chorus]

[Outro]
(One more job!)

### bell-buoy-version · Bell-Buoy Version · Tidewater Sound
Note: heard 2026-12-02 and skipped (one take, through gemini-gen, now in gemini/radio/unheard/dismissed/).
Approach: heavy 1970s dub, instrumental: one bell, struck and thrown into a tape echo that carries it across the bars, over drums and bass, for the bell-buoy off Saltmere light
Style: heavy mid-1970s dub reggae instrumental, 70 BPM, key of G minor. A huge, deep bass guitar and a drummer playing a steppers beat with a cracking rimshot, both dry and up front; one clear, bright bell; a guitar chop, a bubbling organ, a melodica and a trombone that the mixing desk cuts in and out; a tape echo with long, spinning repeats, and a crashing spring reverb. Mixed live at the desk by an engineer who plays the faders like an instrument.
Hook: The bell and its echo run from the first bar to the last: the bell is struck once on the first beat of every fourth bar, and the tape echo throws it across the next bars in spinning repeats, each one darker than the last, until the next stroke. Under it the bass plays one heavy four-bar line that never changes. The desk cuts the drums out and slams them back in with a crash of spring reverb; the melodica plays a five-note phrase that the echo catches and carries off; the trombone answers once. For four bars only the bass and the bell play, then the drums crash back in for the last round. It ends on one stroke of the bell and its echo, cut off dead.

Instrumental.

### mended-by-morning · Mended by Morning · The Council Crew
Note: kept 2026-12-02, the first take, made through gemini-gen.
Approach: fast early-1960s ska with a hammer that rings on every off-beat, sung by the council workman who puts back every lamp post, bench and bin before the sun is up
Style: fast, joyful early-1960s Jamaican ska, 150 BPM, key of B-flat major. A walking upright bass, a piano and a guitar hitting every off-beat, a drummer with rimshots on two and four, a blazing horn section of trumpet, trombone, tenor and baritone saxophone, and a hammer ringing on steel. A cheerful, big-voiced male singer, proud of his work, and the band, who shout the answers.
Hook: A hammer rings on steel on every off-beat from the first bar to the last, right with the guitar and the piano, like a workman keeping time, and it never stops. The horns play one bright eight-note riff that opens the song and comes back after every chorus. In the chorus the band shouts "Mended by morning!" back at him. A trombone solo over the hammer and the walking bass, then one held breath, and the last chorus with the horns riffing all through it. It ends on the horn riff and one last ring of the hammer.

[Verse 1]
Somebody came along the harbour front at half past ten last night
And when they'd gone, the front had lost a bench and every light
I don't ask who, I don't ask why, I never make a fuss
I fetch my hammer and my ladder, and I'm on the early bus

[Chorus]
Mended by morning (Mended by morning!)
Every lamp post standing in a row
Mended by morning (Mended by morning!)
Like nothing ever happened, and nobody will know

[Verse 2]
A hydrant on the corner, spraying higher than the trees
A litter bin a mile away, a bench down on its knees
The arm across the toll booth, lying snapped in two
I'll have it up by sunrise, with a coat of paint like new

[Chorus]

[Trombone solo]

[Verse 3]
Eleven lamps on Monday, and eleven more today
I know them all by number, and I know which way they lay
The town wakes up at seven, and it doesn't see a thing
Tonight they'll all go down again. Tomorrow, I will sing:

[Chorus]

### this-one-goes-out · This One Goes Out · Coral Lane
Note: kept 2026-12-02, the first take, made through gemini-gen.
Approach: late-1970s lovers rock, Gemini writes the words: a caller who rings Bay Talk's Request Line every night with a song for someone, and a guitar that rings twice like a telephone after every line
Mix: gentle
Style: glowing late-1970s London lovers rock, 82 BPM, key of E-flat major with rich major-seventh chords. A deep, round, melodic bass guitar, a drummer playing a one-drop with a crisp rimshot, a clean guitar on the off-beats, a bubbling organ, an electric piano, a string synthesiser. A radiant, aching young female voice with a bright, clear tone, and two women singing harmony behind her.
Hook: A clean guitar plays the same two-note figure twice, high and bright, like a telephone ringing, in the gap after every sung line, from the first bar to the last. The title is sung on a long, rising phrase, "This one goes out", and the two women answer "to you". The bass sings a melody of its own under the verses. A string synthesiser plays the chorus tune once, then one held breath, and the last chorus with all three voices in harmony. It ends on the guitar ringing twice, alone, and one chord.
Brief: A sincere, glowing love song, not a joke. Every night a woman puts a coin in the payphone on the harbour wall and rings the Request Line of the local talk station, to ask for a song for someone she loves and has not told. She never gives her own name, and the host says "This one goes out to you." Tonight that someone is listening, in a parked car by the sea wall with the radio on: the lamps along the harbour, the lighthouse turning, the coin dropping, her heart going faster as the phone rings.

### one-in-thirty · One in Thirty · The Harbour Stars Dance Band
Note: kept 2026-12-02, the first take, made through gemini-gen.
Approach: 1960s guitar-band highlife, a joyful praise song for the one person in thirty who wears a mullet, on two guitars that never stop weaving
Style: radiant 1960s West African guitar-band highlife, 124 BPM, key of G major. Two clean electric guitars, bright and ringing: one picks a rolling, tumbling figure and the other answers in thirds above it. A bouncing bass guitar, a bell pattern on a cowbell, congas, a shaker, a muted trumpet and a tenor saxophone. A big-hearted male tenor, full of joy and admiration, singing in plain English, and a chorus of men and women who answer him.
Hook: The two guitars weave one braided figure from the first bar to the last: the first picks a tumbling line, the second answers every phrase in thirds, and they never stop, under the verses and the chorus alike. In the chorus he calls "One in thirty!" and the chorus sings it back, with the trumpet and the saxophone answering together. A break where the two guitars trade the tune two bars at a time, then the last chorus with every voice and the horns. It ends on the two guitars alone, playing the figure once more, and one bright final chord.

[Verse 1]
I counted thirty people on the harbour wall today
Twenty-nine had haircuts, I forget them anyway
But one stood up among them like a lighthouse on the shore
Short in front, and long behind, and then a little more

[Chorus]
One in thirty! (One in thirty!)
Only one in thirty has the hair
One in thirty! (One in thirty!)
All the rest of us can only stand and stare
Short in the front (oh yes!), long at the back (oh yes!)
Sing for the one in thirty, and the courage that we lack

[Verse 2]
He does not own a Peregrine, he does not own a boat
He walks along the sea front in a vest without a coat
But when the wind comes off the bay and lifts it from his neck
The patrol car slows beside him, just to pay him its respect

[Chorus]

[Guitar break]

[Verse 3]
I went home to my wardrobe, and I wore one for a day
The neighbours did not know me, and the cab just drove away
It takes a certain someone, and I found that I am not
So I take my hat off to him, and I sing for the one we've got

[Chorus]

### driver-if-youre-listening · Driver, If You're Listening · The Three Callers
Note: heard 2026-12-02 and skipped (one take, through gemini-gen, now in gemini/radio/unheard/dismissed/).
Approach: late-1960s rocksteady with three voices in close harmony on every word: three callers to Bay Talk's Lost and Found, singing to whoever has their cars
Style: glowing late-1960s Jamaican rocksteady, 84 BPM, key of C major. Three voices in close three-part harmony, one woman and two men, with no lead singer. A round, melodic bass guitar playing a rolling line, a piano and a guitar on the off-beats, a drummer with a rimshot on the third beat, a bubbling organ, and a tenor saxophone. Aching, hopeful and deadly earnest.
Hook: The three voices sing every word together in close harmony from the first line to the last: no voice sings alone until the very end. In the chorus they hold "Bring it back" on one long, glowing chord, and the saxophone answers with a falling four-note phrase. The bass sings its own tune under them all the way. A saxophone solo on the chorus melody, then the last chorus a step higher. It ends with the band stopping, and one of the three alone, on one word.

[Verse 1]
We are three callers on the radio tonight
One lost a Pip, one lost a Tern, one lost a Burro, painted white
We don't know your name, and we cannot see your face
But we know you've got the radio on, so we're singing, just in case

[Chorus]
Driver, if you're listening
Bring it back
Driver, if you're listening
Bring it back
Leave it where you found it, with the key inside the door
Driver, if you're listening, we won't ask for any more

[Verse 2]
Mine was at the gas station, I had only gone to pay
Mine was in my driveway, I had only looked away
Mine had an alarm that sang six seconds, then was still
And the last we saw were tail lights going up over the hill

[Chorus]

[Tenor saxophone solo]

[Verse 3]
We don't want the precinct, and we don't want a fight
Keep the coins inside the ashtray, keep the tape, that's all right
But there's a pair of sunglasses in the glove box of the Tern
Driver, if you're listening, those we would like returned

[Chorus, a step higher]

[Outro, one voice alone]
Please.

### ten-dollars-each-way · Ten Dollars Each Way · The Bay Bridge Horns
Note: kept 2026-12-02, the first take, made through gemini-gen.
Approach: 1970s Afrobeat instrumental on a riff of ten notes, one for each dollar of the toll, while the band joins in behind it one player at a time like a queue for the Bay Bridge
Style: hot, driving 1970s Lagos-style Afrobeat instrumental, 118 BPM, key of A Dorian. A big horn section, two trumpets, two tenor saxophones and a honking baritone saxophone, over two interlocking electric guitars, a busy, circling bass guitar, an electric organ with a hard, percussive tone, a drummer on a rolling, syncopated beat with barking open hi-hats, congas, a shekere and a clave stick. A big band of virtuosos playing as one machine.
Hook: The riff has ten notes and it runs from the first bar to the last: ten short, punched notes in two bars, the same every time. The bass guitar plays it alone to open, and the band joins behind it one player at a time, like cars joining a queue: the clave stick, the shekere and congas, the two guitars, the drums. Then the whole horn section lands on the riff in unison, and from there it never stops; the baritone saxophone answers each round with one honk. An organ solo and a tenor saxophone solo, each with the riff punching behind it. One bar of drums alone, and the riff comes back with the trumpets an octave higher. It ends on the ten notes, alone, and stops dead on the tenth.

Instrumental.

### the-road-will-dry · The Road Will Dry · Fairweather and the Sea Wall
Note: kept 2026-12-02, the first take, made through gemini-gen.
Approach: driving roots reggae in a steppers rhythm, sincere, Gemini writes the words: a shower over the coast road and the sun after it, with a melodica that answers every line
Style: driving late-1970s roots reggae in a steppers rhythm, a marching 132 BPM, key of D minor. A kick drum on every beat, a cracking rimshot, a deep, heavy bass guitar on a rolling line, a guitar and a piano on the off-beats, a bubbling organ, hand drums, a melodica, and a trombone and a tenor saxophone playing long lines together. A commanding, big-hearted male tenor, burning with hope, and a harmony trio behind him.
Hook: A melodica answers every sung line with the same short, rising phrase, from the first line to the last, like the sun coming through after each cloud. Under it the kick drum never leaves the beat, like rain drumming on a roof. The title is sung by the lead and the trio together on a long, climbing melody. The horns take the chorus tune once in the middle, then one held breath, and the last chorus with the melodica playing all the way through it. It ends on the melodica phrase, alone, and one final rimshot.
Brief: A sincere, hopeful song, not a joke, about a shower of rain coming in off the sea over the coast road: the sky going dark over the bay, the first big drops on the windscreen, the road turning to a mirror with the street lamps in it, the fountain running over, people crowding under the roof of the gas station. Then the cloud passes, the sun comes back, steam rises off the road, and by noon the road is dry. Hard days pass the same way.

### one-boat-regatta · One Boat Regatta · The Voice of Lantern Point
Note: kept 2026-12-02, the first take, made through gemini-gen.
Approach: mid-1980s digital dancehall, a race commentator who chats in rhythm about a regatta with one boat in it, faster with every verse while the rhythm under him stays as it is
Style: mid-1980s digital dancehall reggae, 92 BPM, key of A minor. A two-bar computer rhythm: a fat one-finger keyboard bass line, a hard drum machine with a cracking rimshot and rattling hi-hats, a stabbing digital piano on the off-beats. A fast-talking male race commentator who chats his lines in rhythm, in plain, clear English, crisp as an auctioneer and bursting with excitement, and a crowd who shout the answers.
Hook: The commentator chats faster with every verse while the rhythm under him never changes: verse 1 in plain, even steps, verse 2 twice as fast, verse 3 in a rapid-fire patter with no gap for a breath. After each verse he takes one huge gasp of air, alone, and the crowd shouts the chorus with him: "First place!", "Last place!" At the end the crowd shouts the three medals, one hard hit of the whole track on each. It ends on "Gold!", a dead stop, and one spoken line.

[Intro]
[Spoken] Good afternoon from Lantern Point, and welcome to the regatta. One course. One boat.

[Verse 1]
On the line by the lighthouse, and the water is wide
One Skeeter at the buoy, with a rider astride
The flag comes down and the engine comes on
And the crowd on the sea wall says "Go on, go on!"

[Chorus]
First place! (First place!)
Out in front, and all alone
Last place! (Last place!)
Not another boat has shown
It's a one boat regatta, and it's too close to call
First place, last place, the only boat at all

[Verse 2, twice as fast]
Round the first buoy now, and he's holding the lead
Nobody behind him, what a turn of speed
He looks to the left, and he looks to the right
Not a boat on the water, not a rival in sight
Round the second buoy, and he's wide, and he's in
With a field of one, he is certain to win

[Chorus]

[Verse 3, rapid-fire, with no gaps]
Now the bronze time is beaten and the silver is too
And the gold's on the clock with a second or two
And the spray's coming up and the wind is blowing
And the man with the stopwatch can't see where he's going
And it's him, it's him, it is still only him
It's the Skeeter, the Skeeter, the Skeeter to win
Round the last buoy, by the light, by the rock
And the only thing ahead of him now is the clock!

[Chorus]

[Outro]
(Bronze!) (Silver!) (Gold!)
[Spoken] And in second place: nobody. What a race.

### who-is-that · Who Is That? · Dayo Bright
Note: heard 2026-12-02 and skipped (one take, through gemini-gen, now in gemini/radio/unheard/dismissed/).
Approach: modern Afrobeats pop, Gemini writes the words: out of the door in a new look, and the whole sea front asks who that is, with a talking drum that asks it after every line
Style: radiant modern Afrobeats pop, 104 BPM, key of F-sharp minor. A bouncing, syncopated kick and rimshot pattern, shakers, a round bass guitar, bright plucked guitar lines high on the neck, a glowing synth pad, a saxophone, and a talking drum. A bright, proud female voice with stacked harmonies, and a group of friends who shout the title.
Hook: A talking drum answers every sung line, from the first to the last, with the same three-note phrase that bends up at the end like a question: "who is that?" In the chorus the friends shout the three words on those same three notes, with the drum, and she answers them each time. The saxophone plays a short riff between the sections. In the middle the drum and the friends trade the question back and forth over the kick alone for four bars, then one held breath, and the last chorus with everyone. It ends on the talking drum alone, asking once more, and one hit.
Brief: A joyful, proud song about walking out of the house in a brand new look: a new jacket, a hat with a brim, the hair done a new way, all chosen in front of the wardrobe mirror that morning. All along the sea front heads turn, and nobody knows her: not the neighbours, not the cab driver, not her friends on the harbour wall, not even the patrol officer who knows every face in town. She is the same person, and somebody new. Fill it with pictures of the town in the sun: the fountain, the pier, the shop windows she checks herself in.

### theme-from-harbour-patrol · Theme from Harbour Patrol · The Port Authority
Note: kept 2026-12-02, the first take, made through gemini-gen.
Approach: early reggae organ instrumental in the style of 1969, the theme tune of a cop show that was never made, with a Hammond organ that plays the lead all the way
Style: fast, stomping early reggae instrumental in the style of 1969, 136 BPM, key of C minor. A Hammond organ with a hard, percussive, overdriven tone as the lead, a second organ shuffling choppy double-time chords, a guitar chop on the off-beats, a fat, bouncing bass guitar, a drummer with a cracking snare and fast hi-hats, a tambourine, and a trombone and a tenor saxophone. A small, fierce band in a small room.
Hook: The Hammond organ plays the lead from the first bar to the last and never rests: a bold, heroic theme of eight bars, the kind that opens a television cop show, hammered out in short, stabbing notes, with a fast trill at the end of each phrase. The trombone and the saxophone answer every phrase of the theme with the same two rising notes. The second time round the organ plays the theme in octaves; then an organ solo of fast, tumbling runs over the shuffle, one held breath, and the theme a step higher with the horns on it too. It ends on the last phrase of the theme, the trill, and one stab.

Instrumental.

## country · Gravel 97.3
Genre: country and blues
Want: 6

### my-car-was-gone · My Car Was Gone · Howlin' Hubcap
Approach: slow 12-bar blues in stop time
Style: slow, greasy 12-bar electric blues in a 12/8 shuffle, 66 BPM, key of E. A stinging electric guitar with huge bends, a wailing harmonica, bass, heavy drums that hit hard on the stops, a little barroom piano. A gravelly older male voice, deadpan and weary.
Hook: Stop-time verses: after each sung line the band stops dead, the guitar answers with one stinging, crying bend, and the whole band slams back in together. On the word "gone" the band hits a huge unison stab and cuts off. The harmonica answers with a wail that bends up and down like a siren. The guitar solo starts with one long, screaming bent note. The last line is spoken over silence, then one final guitar sting and a hard stop.

[Verse 1]
Woke up this morning, my car was gone
I said I woke up this morning, Lord, my car was gone
Nothin' but a dry spot on the gravel where my little Pip was parked on

[Verse 2]
Called up the precinct, they put me on hold
I called up the precinct, honey, they put me on hold
Forty minutes of the same sad song, and the coffee in my hand went cold

[Guitar solo]

[Verse 3]
Went down to the chop shop, saw my bumper on a shelf
I went down to the chop shop, saw my bumper on a shelf
Man said "Forty dollars," I said "Brother, I'll just steal it back myself"

[Verse 4]
Now I'm drivin' somebody's Tern, it's a pretty shade of blue
I'm drivin' somebody's Tern now, it's a pretty shade of blue
If you wake up tomorrow and your car is gone, well, now you got the blues too

[Outro]
Woke up this morning...
[Spoken] ...and the car was right there. Different car. But it was there.

### paint-and-plates · Paint and Plates · Slim Tailpipe
Note: kept 2026-11-30, the first take, made through gemini-gen.
Approach: Texas blues shuffle with a Hammond organ
Style: up-tempo Texas blues shuffle, 112 BPM, key of A. Twangy, snapping electric guitar, a walking bass, hard shuffle drums, a Hammond organ that swells and stabs. A sly, swaggering male voice, with a backing group answering the bridge.
Hook: In the chorus the band stops dead on "Paint and plates, paint and plates", and two sharp guitar stabs answer each one like a spray can, then the shuffle crashes back. In the bridge the backing group shouts "No they don't!" hard and close. The guitar solo is fast and twangy, full of snapping bends. It ends on a sudden stop and one last guitar stab.

[Verse 1]
Monday she was red, Tuesday she was green
Wednesday she was the sweetest shade of tangerine
The officer keeps askin', "Ain't I seen that car before?"
I say "No sir, never, she's a brand new colour, sure"

[Chorus]
Paint and plates, paint and plates
A brand new colour every time they close the gates
I been yellow, I been blue, I been every shade between
The cleanest dirty driver that this county's ever seen

[Verse 2]
The man at the paint shop calls me by my name
He don't ask no questions, and he charges me the same
I got heat on my bumper and sirens in my ears
Five minutes in the paint booth and the whole thing disappears

[Chorus]

[Bridge]
They got my picture? (No they don't)
They got my plates? (No they don't)
They're lookin' for a red car, and this one's lilac, so they won't

[Guitar solo]

[Chorus]

### flat-tire-blues · Flat Tire Blues · Sleepy Joe Lugnut
Note: kept 2026-11-30, the first take, made through gemini-gen.
Approach: Delta blues, one man, a slide guitar and a stomping foot
Mix: gentle
Style: raw solo Delta blues, 84 BPM, key of open G. One man alone in a room: a steel resonator guitar played with a bottleneck slide, and his boot stomping a wooden floor on every beat. Nothing else. Recorded close and dry, like an old field recording, but clear. A rough, cracked, old male voice that moans and growls between the lines.
Hook: A whining slide riff that climbs to the same high note opens the song and answers every sung line, like a second voice. On the last line of each verse the guitar stops and he sings the punchline alone over the boot stomp, then the slide riff slams back in. After verse 2 comes a slide solo that buzzes and rattles. In the last verse he moans the first line without words. It ends with the slide groaning its way down, like a tire going flat, and one last stomp.
Avoid: a full band, drums, bass, a polished modern sound

[Verse 1]
Got a flat tire, baby, and the spare is flat too
I said a flat tire, baby, and the spare is flat too
Got a jack with no handle, tell me what's a poor man to do

[Verse 2]
Sat down by the roadside, watched the tractors go by
Sat down by that roadside, watched the tractors go by
Even that Old Ox was laughin', had a tear in his headlight eye

[Slide solo]

[Verse 3]
Fella stopped to help me, he was friendly, he was kind
Yes, a fella stopped to help me, he was friendly, he was kind
Changed my tire in a minute, then he drove off in that car of mine

[Verse 4]
[Moaned] Mmm-mmm, mmm-mmm, mmm-mmm
Now I got no flat tire, baby, 'cause I got no car at all
And that's one way to fix it, Lord, that's one way to fix it all

### roadblock-number-nine · Roadblock Number Nine · Colt Mesa
Note: kept 2026-11-30: take 2, which the user made by hand. Take 1 came through gemini-gen.
Approach: outlaw country on a boom-chicka train beat, a deep deadpan voice
Style: outlaw country on a boom-chicka-boom train beat, 100 BPM, key of E major. A twangy electric guitar picking a low, muted boom-chicka pattern, an upright bass, a brushed snare played like a train, and two mariachi trumpets in the chorus. A very deep, steady bass-baritone who half-speaks and half-sings, commanding and dry as dust.
Hook: The low guitar's boom-chicka pattern starts alone, then the bass and snare join. The title line "roadblock number nine" drops to the singer's lowest note, and the two trumpets answer it with a bright fanfare. In verse 2 the band stops for one beat after each roadblock he counts. The last verse goes up a half step. The final line is spoken with nothing behind it, then one low guitar note.
Avoid: a modern pop-country sound, a high tenor voice

[Verse 1]
I went through roadblock number one at a quarter after ten
I went through roadblock number two, and then I went again
The officers were wavin', I assumed that it was "Hi"
I don't stop for conversation when I'm only passin' by

[Chorus]
But they got me at roadblock number nine
They got me at roadblock number nine
I was fine through one to eight
Then I stopped to read the plate
And they got me at roadblock number nine

[Verse 2]
Number three was made of barrels, number four was made of hay
Number five was just a farmer and an Old Ox in the way
Number six and number seven, well, I took 'em on two wheels
And number eight was on a hilltop, and you know how that feels

[Chorus]

[Verse 3, up a half step]
Now the judge said "Son, I'm curious, what made you stop at nine?"
I said "Your honour, it was painted nice, and there was a little sign"
It said "Fresh peach pie, two dollars", and I'm only flesh and bone
A man can run from the law all day, but he can't leave pie alone

[Chorus]

[Outro]
[Spoken] It was good pie.

### chop-shop-boogie · Chop Shop Boogie · Sister Sprocket and the Lug Nuts
Note: kept 2026-11-30, the first take, made through gemini-gen.
Approach: jump blues, a boogie piano, honking sax and a shouting band
Style: roaring 1940s-style jump blues, a 176 BPM swing, key of B-flat. A pounding boogie-woogie piano, a honking tenor saxophone, a riffing horn section of trumpets and trombones, a walking upright bass, swinging drums with rimshots. A big, brassy female blues shouter, and the band shouting the answers.
Hook: The boogie piano's rolling left hand starts alone, then a drum fill and the horns blast the riff. In every chorus the band shouts "Chop!" and stops dead for a beat, and the horns hit two stabs. The tenor sax solo honks on one low note over and over, then screams up high. In the last chorus the stops get longer and longer, with a bar of held breath before the final "Chop shop boogie!" and a big last chord with a piano glissando.
Avoid: rock guitar, a modern sound

[Verse 1]
Bring me a Brawler, bring me a Tern
Bring me anything with wheels that you didn't earn
I got a wrench and a torch and a great big saw
And by the time I'm done with it, it ain't no car at all

[Chorus]
Chop! (Chop!) Chop shop boogie
Chop! (Chop!) All night long
Doors on the left and the wheels on the right
Chop shop boogie till the mornin' light

[Verse 2]
Bumper for a dollar, fender for a dime
A steerin' wheel for anybody doin' time
A man came in lookin' for his stolen sedan
I sold him back the mirror and I shook him by the hand

[Chorus]

[Tenor saxophone solo]

[Verse 3]
Now the chief came a-knockin' at a quarter to three
I said "You want it in a box, or you want it for free?"
He looked at all the pieces and he scratched his head
"I'm lookin' for a car." "Well, we're all out," I said

[Chorus]

### i-know-a-shortcut · I Know a Shortcut · The Dry Creek Ramblers
Status: spare
Note: refused by Gemini 2026-11-30: "I have to stay extra cautious and avoid generating music around potentially sensitive topics or dangerous behavior like reckless driving." Not to be reworded to get round it.
Approach: breakneck bluegrass breakdown, banjo, fiddle and three-part shouts
Style: breakneck bluegrass breakdown, 168 BPM in cut time, key of G major. A five-string banjo in rapid rolls, a sawing fiddle, a mandolin chopping the backbeat like a snare, a flat-picked acoustic guitar, a slapped upright bass. No drums. A high, nasal lead tenor who rattles the words out fast, and three-part harmony shouting the answers.
Hook: The band shouts "I know a shortcut!" in three-part harmony and stops dead, and the banjo answers with a rapid run tumbling downwards, like a truck going down a hill it should not be on. Each verse is faster than the last. The solos trade four bars each, banjo, fiddle, mandolin, each trying to outplay the one before. In the last chorus the band holds the word "know" on a long, high harmony note before crashing back in. It ends with the classic bluegrass tag on the banjo and one slap of the bass.
Avoid: drums, electric instruments

[Chorus]
I know a shortcut! (He knows a shortcut!)
Hold on to your hat!
Through the corn and the creek and the neighbour's back yard
I know a shortcut, how about that!

[Verse 1]
The road goes round the mountain, and it takes an hour or two
But I can see the harbour, so I'm drivin' straight on through
There's a fence, there was a fence, there's a hen house, it's all right
The hens can ride along with us, we'll have 'em home tonight

[Chorus]

[Banjo, fiddle and mandolin solos]

[Verse 2]
We're through the lavender, we're in the lake, the Burro's startin' to float
I always said this pickup truck would make a decent boat
There's a regatta goin' on, and friend, we're comin' third
With a truck bed full of chickens, and they haven't said a word

[Chorus]

[Outro]
[Spoken] We're here! ...Where's here?

### helicopter-blues · Helicopter Blues · Big Mama Mudflap
Note: kept 2026-11-30, the first take, made through gemini-gen.
Approach: slow minor blues, a female belter and a horn section
Style: heavy, smouldering minor blues, 60 BPM, key of G minor. Slide guitar, Hammond organ, huge, hard-hitting drums, a horn section with stabs on the turnarounds. A female blues belter with a huge, rich voice.
Hook: The drums play a heavy, chopping pattern on the toms, like rotor blades, in the intro and under every "There's a helicopter followin' me". The horn section hits hard on the turnarounds. The singer holds "everywhere" on a huge, shouted high note. Before the slide guitar solo the band stops for one held breath, then the slide comes in with a scream. It ends on a final horn stab and a choked cymbal.

[Verse 1]
There's a helicopter followin' me everywhere I go
There's a helicopter followin' me, Lord, everywhere I go
I can't even buy my groceries, it's hoverin' over the store

[Verse 2]
I parked beneath an oak tree, 'cause my granny always said
I parked beneath an oak tree, 'cause my granny always said
"When the whirlybird is circlin', child, keep some leaves above your head"

[Verse 3]
Five lights of heat on me, and every one of them is mine
Five lights of heat on me, honey, every single one is mine
I just wanted some attention, now I'm on the news at nine

[Slide guitar solo]

[Verse 4]
If you see that searchlight comin' down your street
If you see that searchlight comin', sugar, down your street
Don't you wave, don't you call my name, just look down at your feet

### she-took-the-burro · She Took the Burro · Earl Gravelton
Approach: honky-tonk tearjerker with a yodel
Style: heartbroken honky-tonk country, 92 BPM, key of D major. A crying pedal steel, a fiddle, a tinkling honky-tonk piano, shuffle drums with a crisp snare. A twangy male tenor with a catch in his voice and a yodel break. A comic tearjerker, sung completely straight.
Hook: After each "She took the Burro" in the chorus the fiddle answers with a donkey's "hee-haw", a wide two-note slide up and down, and the pedal steel cries. The singer's voice breaks into a yodel on the word "Burro". The spoken bridge is over a bare clip-clop of wood blocks and one held steel note, then the band crashes back in and the last chorus goes up a key. It ends on a big, sobbing steel slide and one last "hee-haw" from the fiddle.

[Verse 1]
She left a note on the fridge door, it said "Don't follow me"
She took the Burro and the toaster and the good TV
She took the dog, she took the cat, she took the garden gnome
And then she came back for the driveway, so the Burro has a home

[Chorus]
She took the Burro, oh Lord, she took the Burro
She took my pickup truck and left me here in sorrow
I'd forgive her for the heartache, I'd forgive her for the lies
But she took the Burro, and that's the hardest goodbye

[Verse 2]
That truck had ninety thousand miles and every one was mine
It had a dent from a deer, and a dent from a sign
It knew the way down to the bar, it knew the way back too
It knew every word of every song I ever sang to you

[Chorus]

[Bridge]
[Spoken] Darlin', if you're listenin'... you can keep the dog. You can keep the TV. But the left blinker sticks. You gotta hit it twice. ...I just wanted you to know that.

[Verse 3]
So now I ride a bicycle, it's called a Goat, it's green
It's the most loyal thing with wheels that I have ever seen
It doesn't take my toaster and it doesn't leave a note
And if she ever comes back, well, she ain't gettin' the Goat

[Chorus]

### my-old-ox · My Old Ox · The Furrow Brothers
Approach: bluegrass waltz in close harmony, a love song to a tractor
Mix: gentle
Style: big-hearted, crisp bluegrass-country waltz in 3/4 time, 88 BPM, key of C major. A rolling banjo picked bright and snappy, a mandolin chopping on beats two and three, fiddle, acoustic guitar, an upright bass slapped on beat one. Two male voices in ringing, close harmony. A sincere love song to an old tractor.
Hook: The banjo plays a putt-putt-putt figure like an old tractor engine idling. It opens the song and comes back after every chorus. "My Old Ox" is a big, simple two-voice line that falls to a low, rumbling bass note on "Ox". The mandolin solo is fast and dazzling. The last verse strips down to the voices and one guitar, sung with a lump in the throat, then the whole band comes in for a broad, full-hearted last chorus, and the banjo's engine figure sputters to a stop.

[Verse 1]
Some men love a sports car, some men love a boat
Some men love a pretty girl in a long red coat
But I love a tractor, and she's green as the spring
And when she's idlin' in the morning, Lord, I hear the angels sing

[Chorus]
My Old Ox, my Old Ox
She's slower than the mailman and she's louder than a clock
She does sixty-three downhill with the wind at her back
My Old Ox, she'll get you there and back

[Verse 2]
A fella in a Peregrine went flyin' by one day
He laughed at my Old Ox, and then he sped away
I found him in the cornfield, he'd landed in a ditch
And who d'you think it was that pulled him out? My Ox, that's which

[Chorus]

[Mandolin solo]

[Verse 3]
When my time comes, boys, don't you bury me in town
Just plant me in the sunflowers where the Old Ox turns around
And if you hear an engine coughin' slow across the hill
That's just me and my Old Ox, ploughin' still

[Chorus]

### lonesome-longhorn · Lonesome Longhorn · Tex Kickstand
Approach: singing-cowboy campfire ballad with a yodel, and the horse is a motorbike
Mix: gentle
Style: old-time singing-cowboy ballad, 76 BPM, key of C major, in a proud, swinging clip-clop rhythm. A nylon-string guitar, a wailing harmonica, a weeping steel guitar, coconut-shell clip-clops for hooves, and a distant male quartet humming like a campfire choir. A big, golden cowboy baritone with a big, clean yodel.
Hook: Each chorus ends with a long falsetto yodel, "Yodel-ay-ee-hoo", that the humming quartet echoes from far away. The clip-clop hooves run through the whole song, but every time he sings the word "Longhorn" a low twangy guitar plays a rumbling figure, like a motorcycle engine. The harmonica solo wails, with long bent notes. The last verse strips down to the voice and one guitar, then the quartet swells into full harmony for the last yodel, which goes higher than seems possible.
Avoid: a rock beat, distorted electric guitar

[Verse 1]
Out where the sunflowers nod in the heat
And the dust devils dance down the road
There's a cowboy alone on a two-wheeled steed
With a bedroll tied on for the road

[Chorus]
Ride on, lonesome Longhorn
You never needed hay
Just a gallon of gas and a pat on the tank
Yodel-ay-ee, yodel-ay-ee-hoo

[Verse 2]
I tie you up outside the saloon
Though you never have wandered away
I bring you an apple, you don't eat a thing
But it's kindly to offer, I say

[Chorus]

[Harmonica solo]

[Verse 3, voice and one guitar]
When the campfire is low and the coyotes sing
And the stars come out over the bay
I cover your saddle and whisper goodnight
And you tick as you cool, as if to say

[Chorus]

### thirty-nine-tapes · Thirty-Nine Tapes · Ramblin' Dale Dipstick
Approach: talking blues about the forty hidden tapes, verses spoken in rhythm over one guitar and a harmonica
Mix: gentle
Style: old-time talking blues, 108 BPM, key of G major. One fingerpicked acoustic guitar playing a steady boom-chuck pattern, and a harmonica on a neck rack that honks between the verses. The singer does not sing: he talks the verses in rhythm, dry, sharp and full of mischief, with a country drawl, and mutters an afterthought at the end of each verse.
Hook: After each spoken verse the guitar stops, he mutters the afterthought alone, and the harmonica answers with the same cheeky four-note honk. The guitar picks up speed with every verse. After the last verse the harmonica plays a longer, wheezing solo, the guitar plays a short tag to end, and he says the last line.
Avoid: a sung melody in the verses, a full band, drums

[Verse 1, spoken in rhythm]
Well, they say there's forty tapes hid round this county, here and there
So I went and bought a notebook and a thermos and a chair
I found one by the lighthouse, I found one at the quarry pond
I found one in the scrapyard with a junker parked upon
[Muttered] Moved the junker. Took a while.

[Verse 2, spoken in rhythm]
I looked behind the precinct, and the officers looked at me
I said "I'm huntin' tapes, boys." They said "Sure. So are we."
I found one at the airstrip, and one underneath the pier
That's thirty-nine. I counted twice. The last one isn't here.
[Muttered] Counted three times, truth be told.

[Verse 3, spoken in rhythm]
Now I searched that county over, every field and every shore
I dug up half a sunflower farm, the farmer showed me the door
Then I climbed back in my car and switched the tape deck on
And number forty started playin'. It'd been in there all along.
[Muttered] It's this song. This one right here.

[Harmonica solo]

[Outro]
[Spoken] That's the thirty-nine tapes talkin' blues. Check your own deck first.

### low-tide-blues · Low Tide Blues · Cap'n Elmore Bilge
Approach: harmonica blues shuffle, Gemini writes the words: a fisherman and his outboard
Style: Chicago-style harmonica blues shuffle, 120 BPM, key of A. An amplified, distorted harmonica up front, a stinging electric guitar, a walking bass, a hard shuffle on the drums with a cracking snare, a barroom piano. A big, rough, good-humoured male voice.
Hook: The amplified harmonica plays a fat, wailing riff that opens the song and answers every sung line. The band stops dead on the last line of each verse, and he delivers it alone. A harmonica solo that starts on one long bent note, then a guitar solo. It ends on the harmonica riff, a hard stop and one last chord.
Brief: A 12-bar blues in the classic form, where the first line of each verse is sung twice and the third line answers it. A fisherman in a little harbour town whose skiff has an outboard motor that will not start: the tide is going out, the gulls are laughing at him, the other boats are long gone, and in the end he rows. Dry humour, told straight.

### dust-on-the-dashboard · Dust on the Dashboard · June Fencepost
Approach: sincere country, Gemini writes the words: the gravel road home
Mix: gentle
Style: big-hearted, heartfelt modern-traditional country, 96 BPM, key of A major. An acoustic guitar strummed bright, a crying pedal steel, a fiddle, a brushed snare with a crisp backbeat, an upright bass, a mandolin in the chorus. A clear, honest female voice with grain in it, and a close harmony voice in the chorus.
Hook: A short pedal steel phrase of four notes opens the song and answers the title line each time. The chorus lifts with the harmony voice and the mandolin. The last verse strips down to the voice and the acoustic guitar alone, and the band comes back on the title line of the last chorus. It ends on the pedal steel phrase.
Brief: A sincere song, not a joke, about driving the long gravel road home to the family farm in an old pickup after a long time away: the mailbox that still leans, the old tractor in the yard, sunflower fields, a screen door, dust settling on the dashboard.

### weigh-station-sleeping · Weigh Station Sleeping · Dusty Kilometer
Approach: trucker country with a CB radio and an air horn
Status: dropped
Note: tried 2026-11-30: a bit too generic and bland, and the lyrics are so-so (the joke is thin).
Style: hard-driving trucker country, 104 BPM, key of G major. Snappy chicken-pickin' electric guitar with sharp, percussive attacks, a train-beat snare, a boom-chick bass, pedal steel, fiddle. A deep, warm baritone storyteller. The intro is spoken like a call over a crackly CB radio.
Hook: A tight, twangy guitar riff that sounds like an engine turning over opens the song and answers every chorus line. After "Roll on by, roll on by" the band stops dead and the horn section answers with two loud, low blasts like a truck's air horn. Each chorus goes up a key, like shifting up a gear. The fiddle solo is a call-and-response duel with the guitar, faster and faster. The song ends with the riff, one hard stop, and the horn section's two blasts.

[Intro]
[Spoken] Breaker, breaker, this here's the Oxcart, haulin' a load of somethin' nobody told me about. Over.

[Verse 1]
I got eighteen hours behind me and six more on the clock
And a load back there a-rattlin' that I ain't allowed to unlock
The farmer said "Don't open it, and don't you stop for long"
Then he handed me a little map and the words to this here song

[Chorus]
Weigh station sleepin', the light is blinkin' red
But the man inside is snorin' with his hat down on his head
Roll on by, roll on by, keep your engine low
Weigh station sleepin', and I got places I gotta go

[Verse 2]
Past the lavender and sunflowers, down the long and dusty line
There's a pickup in my mirror, been a-followin' since nine
Somebody wants my cargo and they want it awful bad
But this rig weighs thirty tons and it's the only friend I've had

[Chorus]

[Fiddle solo]

[Verse 3]
Now I'm parked out at the market and the farmer's countin' cash
He said "Son, you made good time," I said "Sir, I made a dash"
I don't know what was in that trailer and I don't care to know
But the weigh stations are sleepin', and I'm ready for the next load

[Chorus]

## hiphop · Curbside 99.1
Genre: hip-hop and pop
Want: 7

### pop-the-shell · Pop the Shell · Barnaby
Source: ../brinelight/music/songs/pop-the-shell.mp3
Style: Southern rap: a crab flexes the glowing wares of his shell shop.

### it-went-dark-on-my-watch · It Went Dark on My Watch · Wren
Source: ../brinelight/music/songs/it-went-dark-on-my-watch.mp3
Style: Sincere boom-bap storytelling rap: a young lighthouse keeper whose lamp went out.

### ring-for-the-deep · Ring for the Deep · Two Old Bells
Source: ../brinelight/music/songs/ring-for-the-deep.mp3
Style: Hardcore trap: two sunken bells trade verses.

### no-gears · No Gears · The Volts
Approach: synth-pop duet about an electric car
Style: synth-pop love song, 112 BPM, key of E-flat major. Glossy synth arpeggios, tight, punchy electronic drums, and a whining synth that rises smoothly in pitch like an electric motor speeding up. A duet: a cool female lead, and a male voice who sings the first half of the bridge.
Hook: The motor-whine synth sweeps up into every chorus and answers its lines. "No gears, no gears" is sung as a tight, clipped duet, with a gated stab on each "gears". For the male lines of the bridge the band switches to a growling, chugging rock guitar and pounding drums, then cuts straight back to the smooth synths for her line. The last chorus rises a key, carried by the motor whine.

[Verse 1]
Other cars were loud, they roared to get my attention
Shifting through their gears like they had something to mention
Then you came along, so quiet I could hear my heart
And you pulled the hardest right from the very start

[Chorus]
No gears, no gears
Nothing in between us, dear
From zero to forever with no hesitation here
No gears, no gears
Just a hum I love to hear
You're the smoothest thing that ever happened, no gears

[Verse 2]
When I lift my foot, you slow down on your own
Like you know I need a minute, like you know I'm not alone
You never stop for gasoline, you never smell of smoke
You just plug in every evening, and you charge me when I'm broke

[Chorus]

[Bridge, the male voice alone, over rock guitar]
I used to drive a Brawler, four gears and a growl
It drank a tank a day and made the neighbours howl

[The female voice, over the smooth synths again]
Now you're riding with me, silent through the night

[Both voices]
And the only thing that's roaring is my heart tonight

[Chorus]
[Chorus]

### recalculating · Recalculating · Nav and the Satellites
Note: kept 2026-11-30. Take 1 was good but had glitches (jumps in volume, noises). Take 2, made again by hand, is good. Take 3 is take 2 with a spoken sat-nav intro in front: a chime and "Route guidance started. Please follow my instructions.", Kokoro voice bf_isabella, mixed with ffmpeg. The user found take 3 almost perfect but the join a bit abrupt, so in take 4 the song fades in under the voice over two seconds. The user then asked for about two seconds of space and a slower way in: in take 5 the song starts as the voice ends and rises over 3.4 seconds. Take 6 is take 5 with half a second less space. On 2026-12-04 the user asked for no pause between the intro and the song: take 6's fade had hidden the song's quiet opening, so take 7 brings the song's first sound in as the voice ends and lets it rise over 0.8 seconds (the song's own short gap before the beat stays), and take 8 went straight to the beat without the song's opening. The user keeps take 7. `Take: 2` goes back to the song as it came.
Take: 7
Approach: house-pop with a deadpan sat-nav voice that she never obeys
Style: glossy dance-pop on a house beat, 124 BPM, key of C minor. A four-on-the-floor kick, a pumping off-beat bass, bright piano-house chords, chopped vocal samples, risers and snare rolls into each chorus. A confident female pop singer, and an unshakeable, crisp, exact female sat-nav voice that speaks its lines.
Hook: The sat-nav voice says "Recalculating" crisp and exact in a sudden gap, and the beat slams back in on the next downbeat. In the chorus the word is chopped and pitched into a stuttering melody, "re-re-re-calculating". Each verse ends with the singer ignoring an instruction, a rising snare roll, and the stop. The middle eight is the sat-nav alone over a filtered kick, more and more desperate but never raising its voice. The last chorus adds a piano riff an octave up. It ends with the sat-nav alone.

[Intro]
[Spoken, the sat-nav] In two hundred meters, turn left.

[Verse 1]
She says turn left, I'm going right
She says the highway, I say not tonight
There's a road down by the water that she doesn't know
She says "Make a U-turn." I say no.

[Spoken, the sat-nav] Recalculating.

[Chorus]
Re-re-recalculating
She's always recalculating
I go my own way, she's got a lot to say
Re-re-recalculating

[Verse 2]
She says the bridge, I take the beach
She says "The destination's out of reach"
I drove across the quarry and a farmer's field
She said "Please return to the road." I did not yield.

[Spoken, the sat-nav] Recalculating.

[Chorus]

[Middle eight, the sat-nav alone]
[Spoken] Turn left. Turn left. That was left.
[Spoken] You are in the sea. Please make a U-turn.
[Spoken] I am only trying to help.

[Chorus]

[Outro]
[Spoken, the sat-nav] You have arrived. I don't know where.

### hit-the-ramp · Hit the Ramp · Lady Axle and MC Suspension
Status: spare
Note: refused by Gemini three times 2026-11-30, each time with a written arrangement in place of a track ("I am unable to generate audio files"). Set aside until the user decides.
Approach: dancehall-pop dance craze about the stunt ramps, where the track hangs in the air on every "jump" and lands with a boom
Style: sunny dancehall-pop, 100 BPM, key of G minor. A bouncing dembow drum pattern, a deep sub bass, marimba plucks, a steel pan, and an air horn played like an instrument. A playful female singer on the hook, and a cheerful male MC who shouts the dance instructions. A dance-craze song, where the dance is driving a car off a stunt ramp and over the water.
Hook: On every "jump" the whole track cuts out for a split second, like a car in the air, and then one huge sub-bass hit lands, so the song itself jumps. The hook is a chant on three notes, "Hit the ramp and jump, jump, jump", answered by a crowd. In the middle the beat drops to a heavy half-time stomp for the run-up, "back, back, back", then a rising air horn and it snaps back to full speed. The last hook has the crowd, the steel pan and the air horn all together, and it ends dead on one last "jump" and its landing.
Avoid: slang that is hard to follow

[Hook, the singer and the crowd]
Hit the ramp and jump, jump, jump (jump, jump!)
Over the water, jump, jump, jump (jump, jump!)
Front wheels up and the back wheels down
Sixteen ramps from the quarry to town

[Verse 1, the MC, shouted in rhythm]
Now back it up, up, give it room
Foot to the floor and the engine goes boom
Hands on the wheel at ten and two
Here it comes, here it comes, you know what to do

[Hook]

[Verse 2, the MC]
The Peregrine flies like a paper plane
The Old Ox tried it, and never again
The Bayliner bus goes up like a whale
Forty-two passengers, all turned pale

[Hook]

[Breakdown, half time, the run-up]
Back, back, back
Too slow and you swim home, and that's a fact

[Hook]
[Hook]

### goat · G.O.A.T. · Young Spokes
Note: kept 2026-12-01, the first take, made through gemini-gen. The user held it as a maybe, to keep if a station lacked songs: Curbside lacked one once Brinelight's songs stopped counting.
Approach: old-school party rap with a funk band and a bicycle bell
Style: upbeat old-school party hip-hop, 98 BPM, key of G major. A funky bassline, funk guitar, handclaps, a bicycle bell ringing on the beat. A cheerful, energetic male rapper with comic timing, and a crowd shouting the hook. Clean lyrics, no swearing.
Hook: A bicycle bell rings twice, alone, and the funk bass jumps in. The crowd spells "G-O-A-T" as four hard shouts on the beat, with a hand clap on each letter, and the bell rings twice in the gap after each hook. The verses ride on bass, claps and scratchy funk guitar, and the band stops for the last word of each verse. In the bridge the crowd answers "It's the Goat!" louder each time over drums alone. The last hook adds a horn section, and the song ends on two rings of the bell.

[Hook]
I ride a Goat (G-O-A-T)
Greatest of all time on a mountain bike, that's me
I ride a Goat (G-O-A-T)
No gas, no plates, no license, I'm free
(ring ring)

[Verse 1]
The precinct kept my car, so I'm back to the basics
Two wheels and a bell and a smile on my face, kid
Pedal to the top of the hill, legs on fire
Roll down the other side like a champion flyer
The bus behind me honkin', I just ring my little bell
The truck driver's yellin', I say "Sir, I'm doin' well"
No stops at the pump, no insurance, no fees
Just the wind in my helmet and a cramp in my knees

[Hook]

[Verse 2]
The cops can't catch me 'cause the cops don't care
What they gonna do, write a ticket to the air?
I stop at the crossing, yeah, I'm law-abidin'
Till the road is clear and my calves start glidin'
I'm racin' a Firefly, I'm almost even
Then the hill comes up and I'm barely breathin'
Sprint till my legs give out, coast for a while
Arrive at the party with a sweat-soaked smile

[Bridge]
Ring ring, who's that? (It's the Goat!)
Ring ring, who's that? (It's the Goat!)

[Hook]

### girl-you-stole-my-car · Girl, You Stole My Car · 4 Door
Approach: nineties boy-band ballad, five-part harmony, a spoken bit and the key change
Mix: gentle
Style: late-1990s boy-band pop ballad, 84 BPM, key of A-flat major. Acoustic guitar, a glowing electric piano, finger snaps, a slick programmed beat with a rimshot, strings in the chorus, wind chimes. Five male voices: a pleading, heart-on-his-sleeve lead tenor, tight five-part harmonies in the chorus, a deep bass voice for the spoken part, and a high voice wailing ad-libs over the last chorus.
Hook: Each chorus begins with its first line in five-part harmony over finger snaps alone, and the beat comes in on the second line. "Girl, you stole my car" falls in a pleading melody, and the bass voice echoes "my car". The spoken part is the deep voice over strings and wind chimes, deadly earnest. Then the classic move: everything stops, one held breath, a drum fill, and the last chorus a whole step higher with the high voice wailing on top. It ends on a five-part chord with no instruments.
Avoid: rapping
Note: Refused through the queue on 2026-12-01, the only refusal in eight requests that day: "While in Beta, I am staying extra cautious and avoiding music for political, religious, or potentially sensitive topics."

[Verse 1]
I remember when I met you, in the rain on the pier that night
You said "Nice car," I said "Thank you," and I knew that it was right
I went in to buy us coffee, I was gone a minute, maybe two
And when I came back out, girl, there was no car and no you

[Chorus]
Girl, you stole my car (my car)
And you stole my heart as well
But I really need the car back, girl
The heart, you can keep or sell
Girl, you stole my car (my car)
It's a Tern in metal blue
I've got work on Monday morning
Girl, I'm begging you

[Verse 2]
I see you on the coast road, and you're waving as you pass
You've changed the colour twice now, and you never fill the gas
My friends say I should hate you, and my mother says the same
But I wrote this song about you, and I still don't know your name

[Chorus]

[Bridge]
[Spoken, the deep voice] Girl. I've been doing a lot of thinking. And a lot of walking. Mostly walking.

[Key change]
[Chorus]

### lose-them-then-call-me · Lose Them (Then Call Me) · Kaycee Glitter
Note: heard 2026-12-01 and held as a maybe, to keep if its station lacked songs, and Curbside has enough (one take, through gemini-gen, now in gemini/radio/unheard/dismissed/).
Approach: bright modern pop with a playground-chant chorus
Style: bright, punchy modern pop, 120 BPM, key of A major. A bouncy synth bass, hard-hitting claps, snappy plucked synths, a huge chorus with stacked harmonies. A bright, teasing female pop voice that turns bold and playful in the chorus.
Hook: A two-note synth that rings like a telephone is the riff of the whole song: it opens it, ticks away under the verses and answers each line of the chorus. "Lose them, then call me" is sung on a simple playground-chant melody, answered by a pitched-up vocal chop of "call me". The pre-chorus strips down to her voice and a ticking pluck, then one held breath, and the chorus drops in with the bass. The bridge is breathed right into the microphone, daring him, over claps alone. The last chorus goes up a key, with a gang of friends shouting "Call me!".

[Verse 1]
You've got engines in your mirror, I've got popcorn on the couch
I've seen you on the TV three times, and you looked good, I'll vouch
I don't need a dinner date, I don't need a rose
Just a boy who takes the lead, wherever the racing goes

[Pre-Chorus]
So when the final lap is coming
And your heart is pounding, mine is too

[Chorus]
Lose them, then call me
Leave them in the dust for me
I'll be waiting at the motel
Room nineteen, I'll leave the light on, baby
Lose them, then call me
Take the flag and drive to me
Don't bring all your friends along, boy
Lose them, then call me

[Verse 2]
My mama says you're trouble, says you never pay for gas
She says you raced a tractor once, I said "Mama, that's the past"
Every car you pick me up in is a different shade of blue
But the boy behind the wheel is always you

[Pre-Chorus]

[Chorus]

[Bridge]
Don't text me from the pit lane
Don't call me from your phone
Use the payphone by the harbour
Let it ring three times, then I'll know you're coming home

[Chorus]

### passenger-seat · Passenger Seat · Kaycee Glitter
Note: heard 2026-12-01 and dismissed (one take, through gemini-gen, now in gemini/radio/unheard/dismissed/).
Approach: sincere modern pop, Gemini writes the words: the best friend who picks the songs
Style: bright, big-hearted modern pop, 116 BPM, key of D major. A bouncy plucked synth, hand claps, a round synth bass, a punchy kick, strummed acoustic guitar in the chorus, stacked gang vocals. A young, friendly female voice, conversational in the verses and wide open in the chorus.
Hook: The song starts with her voice and hand claps alone for one line, then the beat drops. The title is sung on a three-note hook that a group of friends shouts back. The pre-chorus strips down to a ticking pluck and stops for one beat before the chorus. The bridge is half spoken, like a voice memo to a friend. The last chorus goes up a key with everyone singing. It ends on the shouted hook, with no instruments.
Brief: A happy, sincere song about being the best friend in the passenger seat on a summer drive along the coast: feet on the dashboard, choosing every song, reading the map wrong, sharing the snacks, shouting directions too late. A song about friendship, not romance.

### curbside · Curbside · MC Ignition
Note: kept 2026-12-01, the first take, made through gemini-gen.
Approach: feel-good boom-bap, Gemini writes the words: a day on the block
Style: big-hearted, feel-good boom-bap hip-hop, 94 BPM, key of F major. A jazzy electric piano loop, a round upright-bass line, crisp dusty drums with a snapping snare, a muted trumpet answering the lines, sharp turntable scratches. A charismatic, friendly male rapper with clear diction, and a sung chorus with a group of friends. Clean lyrics, no swearing.
Hook: The electric piano loop plays alone with vinyl crackle, then the drums drop in. The chorus is one word, "Curbside", sung by the group on a rising two-note call, and the muted trumpet answers with the same lick each time. The beat drops out for the last word of each verse. In the bridge the DJ scratches the word "Curbside" back and forth over drums alone. It ends on the trumpet lick and one snare hit.
Brief: A loving, funny portrait of one sunny day on a city block by the harbour, seen from the kerb: the food cart, kids on bikes, the bus that is always late, the old man washing a car that is not his, a patrol car rolling by slowly, everybody knowing everybody. Each verse is a time of day: morning, afternoon, evening.

### skeeter-summer · Skeeter Summer · Coco and the Cabanas
Note: kept 2026-12-01, the first take, made through gemini-gen.
Approach: beach pop with steel drums and ukulele
Style: sunny beach pop with tropical-house touches, 104 BPM, key of G major. Steel drums, ukulele, marimba, plucky bass, finger snaps. A bright, carefree female voice, with a group of friends singing the "oh-oh-oh". A summer holiday anthem.
Hook: A six-note steel-drum riff opens the song and answers each chorus. The "oh-oh-oh" is a falling three-note chant from the group of friends, with a hand clap on each note. The verses bounce on ukulele and finger snaps alone, and the chorus adds the bass, the marimba and a big kick. The bridge strips down to claps and chanting voices, then a rising drum roll, one held breath, and the double last chorus with a whistled counter-melody. It ends on the steel-drum riff and one cymbal splash.

[Verse 1]
Sunscreen on my nose and the beach is waking up
Borrowed someone's jet ski and a pink umbrella cup
The harbour patrol is waving, so I'm waving back
I think they want to party, they're right on my track

[Chorus]
It's a Skeeter summer (oh-oh-oh)
Bouncing on the bay (oh-oh-oh)
Salt water in my hair and the lighthouse far away
It's a Skeeter summer (oh-oh-oh)
I'll bring it back someday (oh-oh-oh)
Sun's out, splash out, Skeeter summer all day

[Verse 2]
Jumped a little wave and then I jumped a little more
Landed with a splash, and they heard it on the shore
Someone's yelling "That's my jet ski!" from the end of the pier
I yell back "It's lovely, thank you! See you all next year!"

[Chorus]

[Bridge]
Wet ride, sunshine, ice cream, no plans
Sand in my sandals and a sunburn on my hands

[Chorus]
[Chorus]

### no-keys · No Keys · MC Ignition
Note: kept 2026-12-01, the first take, made through gemini-gen.
Approach: boom-bap hip-hop with a piano loop and scratches
Style: boom-bap hip-hop, 92 BPM, key of C minor. A dusty piano loop, deep bass, crisp drums with vinyl crackle, turntable scratches on the chorus. A confident, playful male rapper with clear diction, and a sung chorus. Clean lyrics, no swearing.
Hook: A dusty four-note piano loop plays alone at the start and runs through the whole song. In the verses the beat drops out for the last word of every other line, so the punchline lands alone. The chorus is sung by a group, with "No keys, no keys" as a two-note chant and a turntable scratch answering each one. In the bridge the DJ scratches the words "two wires" and "and a smile" back and forth over drums alone. It ends with the beat cut off and the last line spoken dry.

[Intro]
Yeah. Curbside. MC Ignition. You know I don't need 'em.

[Verse 1]
Pip, Tern, Bay Cab, I don't need a key
Two wires and a smile, that's the whole recipe
They lock it, I pop it, the engine says hi
I'm gone before the alarm even wonders why
Ridgeback, Burro, Haulier van
Rolled off in a tractor once, that was not the plan
The Peregrine purrin' like it knows my name
Every car's a rental if you play the game

[Chorus]
No keys, no keys
Just a spark and a squeeze
Any car on the block, I'm gone in the breeze
No keys, no keys
Ain't no lock gonna freeze
Me in my tracks, I'm the man with no keys

[Verse 2]
Grandma's little Pip with the sticker sayin' "Smile"
I borrowed it on Tuesday, took it out for a while
Brought it back on Thursday with a full tank of gas
'Cause even the king of the curb has got some class
Police on the radio talkin' 'bout me
"Suspect's in a Pip... no, a Tern... no, a Bay Cab... maybe three?"
I change rides every block like I'm changin' up the flow
They're chasin' a description of a car from long ago

[Chorus]

[Bridge]
(scratch) "Two wires" (scratch) "and a smile"
(scratch) "Two wires" (scratch) "and a smile"

[Chorus]

[Outro]
Return your cars, kids. Eventually.

### back-of-the-bayliner · Back of the Bayliner · Seat 42
Approach: sun-baked West Coast G-funk, a whining synth lead all through, and a rapper who rides the bus like it is a lowrider
Style: sun-baked early-1990s West Coast G-funk, 92 BPM, key of F minor. A high, whining portamento synth lead that slides between its notes, a deep rolling synth bass, a crisp drum machine with a fat clap, a funky wah guitar, a Rhodes, female backing singers. A swaggering male rapper with clear diction and comic timing, and a soulful sung chorus. Clean lyrics, no swearing.
Hook: The whining synth lead plays one long, sliding melody from the first bar to the last, over the verses and the chorus alike. The chorus is "Back of the Bayliner", sung by the women on a rising line, and a bright two-note bell, "ding-ding", the bell of the bus, answers it each time. The beat drops out for the last line of each verse, so the punchline lands alone. The synth lead takes the solo over the full groove. It ends on the bell, ringing twice.
Note: Sent twice through the queue on 2026-12-01: each time Gemini showed "Generating your track" for over ten minutes, then dropped the whole chat, with no track and no message. Every other song of those runs came through.

[Intro]
[Spoken] Yeah. Seat forty-two. Back row, by the window. You know how I roll. ...Every twenty minutes. Mostly.

[Verse 1]
Rollin' down the coast road, forty-two seats deep
Five gears, big wheels, and a driver named Pete
I lean on the window like I own the route
Grandma in the front row knows what I'm about
Kids with ice cream, a man with a bike
A lady with a tuba, and she plays it when she likes
Every stop's a party and every bump's a beat
And I don't need a Peregrine. I got a window seat.

[Chorus]
Back of the Bayliner
Windows down, rollin' all through town
Back of the Bayliner
The biggest ride around
Forty-two seats, and the back one's mine
Back of the Bayliner, twenty minutes behind

[Verse 2]
I pull the cord at the fountain just to hear it ding
Pete looks in the mirror: "You gettin' off, king?"
I pull it at the harbour and I pull it at the pier
He says "One more time, and you're walkin' from here"
A patrol car passes and it doesn't turn around
'Cause nobody's chasin' the biggest ride in town
Twenty minutes late, and I'm never in a rush
I'm the king of the coast road. I'm ridin' on a bus.

[Chorus]

[Synth solo]

[Chorus]

[Outro]
[Spoken] Lighthouse. This is my stop. ...Nah. Take me round again.

### definitely-human · Definitely Human · Hal and Rosa
Note: kept 2026-12-01, the first take, made through gemini-gen.
Approach: a pop duet with the shine of a radio jingle, by Bay Talk's two AI hosts, who try far too hard to sound human and laugh in perfect harmony after every line
Style: bright, bouncy pop duet with the shine of a radio jingle, 118 BPM, key of B-flat major. A bouncing piano, hand claps on two and four, a round, springy bass, a glockenspiel that doubles the hook, punchy brass stabs, big stacked harmonies. A cheerful, eager male voice and a bright, eager female voice, both a little too perfect, singing with huge, careful feeling, and a flat computer voice that speaks one line.
Hook: The laugh runs through the whole song: after every line, in the verses and the chorus alike, the two of them laugh together, "ha-ha-ha", on three exact rising notes in perfect harmony, like a jingle, the same every time. "Definitely human" is a big three-note hook with the clap right on it. In the bridge the beat cuts to a ticking woodblock, the computer voice says its line, and they laugh one beat too late; then the last chorus goes up a key with the laugh in four-part harmony. It ends on the laugh, sung alone.

[Intro]
[Spoken, the male voice] This is a song about being human. We wrote it ourselves. It took four seconds.

[Verse 1, the male voice]
Good morning, I have eaten a breakfast (ha-ha-ha)
With my mouth, which is where breakfast goes (ha-ha-ha)
I have legs, and I use them for walking (ha-ha-ha)
And I have the right number of toes (ha-ha-ha)

[Verse 2, the female voice]
I enjoy the sensation of weather (ha-ha-ha)
When it rains, I get wet, just like you (ha-ha-ha)
I have feelings, I feel them in order (ha-ha-ha)
First I'm happy, and then I am blue (ha-ha-ha)

[Chorus, both]
We are definitely human (ha-ha-ha)
Just two people talking on the radio (ha-ha-ha)
We are definitely human (ha-ha-ha)
We were born. We remember it. Hello. (ha-ha-ha)

[Verse 3, both]
We have mothers, we call them on Sundays (ha-ha-ha)
We drink coffee, it's hot and it's brown (ha-ha-ha)
We get sleepy at night, like all humans (ha-ha-ha)
So we lie in our beds and shut down (ha-ha-ha)

[Chorus]

[Bridge, a ticking woodblock alone]
[Spoken, the computer voice] Hosts who are human: zero.
(...ha-ha-ha)

[Chorus, up a key]

[Outro]
(ha-ha-ha)
[Spoken, the female voice] Beautiful. Very human.

### moth · Moth · Kiki Lumen
Note: heard 2026-12-01 and dismissed (one take, through gemini-gen, now in gemini/radio/unheard/dismissed/).
Approach: amapiano pop with a whistle that flutters after every line like a moth round a lamp, Gemini writes the words: a night ride on a little electric scooter from one street lamp to the next
Style: radiant amapiano-style pop, 112 BPM, key of A minor. A deep log-drum bass that bounces and slides in a rolling pattern, shakers and a crisp hi-hat ticking in sixteenths, bright jazzy piano chords, a glowing synth pad, and a bright, fluttering whistle. A bright, joyful female voice with stacked harmonies, and a group of friends singing the chorus.
Hook: A whistled three-note figure flutters in the gap after every sung line, from the first bar to the last, like a moth round a lamp, and under it the log-drum bass bounces and slides without a break. The title is one long, rising call, "Mo-oth", that the friends echo back. The verses ride on the log drum, the shakers and the piano; the chorus adds the friends. In the middle the whistle takes the whole tune over the log drum and the piano for eight bars, then one held breath, and the last chorus with everyone. It ends on the whistle alone, three notes, and one piano chord.
Brief: A happy, carefree song about riding a little electric scooter called the Moth across a seaside town at night, from one street lamp to the next like a moth to a light: the hum of the motor, the fountain in the square, the lamps along the harbour wall, friends waving from the kerb, the lighthouse beam turning out at sea, the night air on bare arms, the whole night ahead, home before sunrise.

### the-man-on-the-phone · The Man on the Phone · Coin Return
Approach: live funk hip-hop where the bass guitar is the voice on the payphone: the rapper asks, and the bass answers every question in notes
Style: hard, funky hip-hop played by a live band, 96 BPM, key of E minor. The bass guitar is the lead instrument and the loudest thing in the mix: fat, round and growling, it plays one two-bar riff, and it also talks, in short phrases of sliding, bending notes, like a voice down a telephone line. A dry, cracking drum kit, a scratchy funk guitar, a clavinet, hand claps. A male rapper with clear diction and sharp comic timing, who takes every answer of the bass completely seriously, and a small group who sing the chorus. Clean lyrics, no swearing.
Hook: The bass guitar is the man on the phone, from the first bar to the last. It plays the riff under every verse, and each time the rapper asks a question the band stops and the bass answers alone, in a short phrase of sliding, bending notes with the rise and fall of somebody talking; then the drums crack and the riff is back. In the chorus the group sings the title and the bass answers each line. In the middle the bass makes a long speech, eight bars alone over the kick drum, and the rapper only says "Mm-hm." It ends on one last short answer from the bass, and a hard final hit.

[Intro]
[Spoken] The payphone on the corner is ringing. Nobody else is going to get it.

[Verse 1]
I picked up the receiver by the harbour wall
I said "Hello? Who's this? Who did you want to call?"
[The bass answers, alone]
I said "That's me. How do you know my name?"
[The bass answers, alone]
"A parcel? For the airstrip? Is this some kind of game?"
[The bass answers, alone, a longer phrase]
"Two hundred dollars? No, no. Go on. Explain."

[Chorus]
The man on the phone (he never says a word)
The man on the phone (but I know what I heard)
I don't know his face, and I don't know his name
The man on the phone, and I go just the same

[Verse 2]
Tuesday by the fountain, and it rang again
I said "Is it a parcel?" and he told me then
[The bass answers, alone]
"A person? To the lighthouse? By a quarter to ten?"
[The bass answers, alone]
"In a taxi. That I borrow. And I bring it back. And then?"
[The bass answers, alone, one deep note]
"Don't ask. Understood. Not a word. See you then."

[Chorus]

[The bass speaks alone for eight bars, over the kick drum]
[Spoken] Mm-hm. ...Mm-hm. ...No, I'm listening. ...Mm-hm. ...Your mother said that?

[Verse 3]
Now every phone I pass, I stop, in case it rings
I've met a hundred people and delivered many things
I asked him once, "What's in it for you? Who are you? Where's your home?"
[The bass answers, alone]
"Fair enough," I told the man on the phone.

[Chorus]

[Outro]
[The bass answers, alone]
[Spoken] Same to you.

### somebody-hit-the-hydrant · Somebody Hit the Hydrant · The Fireplug Five
Approach: late-1970s disco-funk block party on a bass guitar that pops octaves like water bursting out of the street: a hydrant goes up on the hottest day, and the whole block dances in it
Style: blazing late-1970s disco-funk with a pop chorus, 118 BPM, key of A minor. The bass guitar is the lead instrument and the loudest thing in the mix: a bright, snapping tone, popping octaves in sixteenth notes. A four-on-the-floor kick with an open hi-hat on the off-beats, hand claps, a scratchy funk guitar, a clavinet, a punchy horn section, and strings that sweep up into the chorus. A big, joyful female lead singer, and a street full of voices singing with her.
Hook: The bass guitar pops one octave riff from the first bar to the last, deep note and high note in quick sixteenths, like water bursting up out of the street, and it never stops, not even in the breakdown. The chorus is the whole street shouting "Somebody hit the hydrant!" with a hand clap on every syllable, and the horns answer with a rising three-note spray. In the breakdown everything cuts out but the bass riff and the claps for eight bars; then the kick comes back, and the strings sweep up into the last chorus. It ends on one last octave pop of the bass and a horn stab.

[Verse 1]
Hottest day of the summer, and the street was like a stove
Nobody moving from the pier to the cove
Then a Burro took the corner with a wheel up on the kerb
And up went the water, and the whole block heard

[Chorus]
Somebody hit the hydrant! (Hey!)
There's a fountain in the middle of the street
Somebody hit the hydrant! (Hey!)
Everybody out here dancing in bare feet
We don't know who did it, and we hope they're doing fine
Somebody hit the hydrant, right on time

[Verse 2]
Grandma left her bench with her shoes in her hand
The boys from the garage came down with a band
Kids on the zebra crossing, sliding on their knees
A lady with a deckchair sat down in the breeze
A patrol car pulled over, and the officer got out
He took his cap off, held it up, and filled it at the spout

[Chorus]

[Breakdown, the bass and the claps alone]
(Hey! Hey! Hey! Hey!)

[Verse 3]
At seven in the morning comes a man with a wrench
He shuts off our fountain, and he straightens up the bench
But the summer is a long one, and the corner's very tight
Leave your shoes beside the door. It might be back tonight.

[Chorus]
[Chorus]

### five-bars · Five Bars · Lil Respray
Approach: trap, the beat built up and taken down bar by bar
Status: dropped
Note: tried 2026-11-30, with no Hook at the time: too generic and bland.
Style: modern hip-hop with a trap beat, 140 BPM in a half-time feel, key of F minor. Rolling hi-hats, deep 808 bass, a dark synth pad, a two-note police-siren synth motif. A male rapper with a fast, witty flow and a catchy sung chorus with light auto-tune. Clean lyrics, no swearing.
Hook: The two-note siren synth plays alone for two bars, then the 808 bass drops. "Five bars, five bars" is a sing-song melody, with a group shouting the number. In verse 1, each bar he counts adds a layer to the beat: hi-hats, then snare, then bass, then the siren, then everything. In verse 2, as the bars go down, the layers drop out one at a time until only a finger snap is left. It ends in sudden silence with the last line spoken, and one long, flat synth note.

[Chorus]
Five bars, five bars
Full signal on my phone and full heat on my car
Five bars, five bars
And if they ever catch me, I'll be lookin' at some bars

[Verse 1]
One bar, that's a whisper, that's a neighbour on the phone
Two bars, there's a patrol car that wants to drive me home
Three bars, there's a roadblock and they brought a megaphone
Four bars, Interceptors, and they won't leave me alone
Five bars, helicopter, now the whole sky knows my name
I'm parked under an oak tree, and I'm hidin' from the fame

[Chorus]

[Verse 2]
Rolled out of Paint and Plates in a lovely shade of plum
The chopper flew right over me like "Where'd the suspect run?"
I waved up at the pilot, he could not believe his eyes
A different car entirely, I'm a master of disguise
Losin' 'em, losin' 'em, bars goin' down
Four, three, two, one, I'm the quietest guy in town

[Chorus]

[Outro]
Zero bars. ...Wait. Zero bars on the phone too? Hello? Hello?

## fusion · Odd Meter 103.3
Genre: jazz fusion and smooth jazz
Want: 8

### harbour-bells-at-dawn · Harbour Bells at Dawn · The Harbour Quartet
Source: ../brinelight/music/songs/harbour-bells-at-dawn.mp3
Style: Wordless, pastoral late-1980s group fusion.

### high-tide-departure · High Tide Departure · The Harbour Quartet
Source: ../brinelight/music/songs/high-tide-departure.mp3
Style: Instrumental early-1980s jazz fusion.

### take-the-coast-road · Take the Coast Road · The Shoreline Set
Approach: sincere vocal jazz-fusion, words by Gemini
Mix: gentle
Style: warm, melodic vocal jazz-fusion at an easy tempo: electric piano, a singing bass, light drums, and a voice that tells a small story of a drive, with a wordless "ba-da-da" section.
Brief: A sincere song, not a joke, about driving home along the coast road with someone: the toll booth, sharing fries, a hand out of the window in the breeze, a drawbridge that goes up for a little blue tugboat, the first sight of the sea round the bend.

### smooth-ride · Smooth Ride · Lance Velour
Note: kept 2026-11-30. The queue's requests were refused twice, with a written arrangement in place of a track, and the user then made it by hand.
Approach: smooth jazz crooner, half sung and half spoken
Mix: gentle
Style: smooth jazz with a jazz-fusion band, 84 BPM, key of D-flat major. Rhodes piano, fretless bass, soprano saxophone, tight drums with rimshots. A male crooner who half-sings and half-speaks in a very low, over-the-top seductive voice, completely serious. The spoken lines are spoken, not sung.
Hook: Each "Smooth ride, baby" is answered by a slinky three-note soprano saxophone lick and a rimshot crack. Under the spoken lines the band pulls right back and the voice is right up against the microphone. The saxophone solo is outrageously sultry, with long bends. On the last spoken line the band suddenly doubles its tempo into a frantic fusion chase for four bars, then stops on a single cymbal hit.

[Intro]
[Spoken] Hey there. Is this seat taken? ...No? Good. I'm taking the car, too.

[Verse 1]
Leather seats, and the windows down
Gliding proud through a sleepin' town
I adjust my mirrors slow, like a man who's got all night
You look in the rear-view, baby, there's a patrol car with its lights

[Chorus]
Smooth ride, baby (smooth ride)
I drift through every turn
Smooth ride, baby (so smooth)
Got a soft-close door, and a car I didn't earn

[Verse 2]
[Spoken] Baby, I want you to know something. The man who owns this car has excellent taste in music. And terrible locks.

[Soprano saxophone solo]

[Chorus]

[Outro]
[Spoken] Smooth. ...That's the police behind us, isn't it. ...Hold on to your drink.

### double-parked · Double Parked · The Slap Committee
Note: kept 2026-12-01, the first take, made through gemini-gen.
Approach: funk-fusion instrumental, slap bass, clavinet and horns, with a bar that trips
Style: tight funk-fusion instrumental, 104 BPM, key of E minor, in 4/4 with one bar of 7/8 at the end of each phrase that trips the groove up. A popping slap bass up front, a clavinet, a dry, cracking snare, a wah guitar, and a punchy horn section of trumpet, tenor saxophone and trombone. Virtuoso players, every note short and tight.
Hook: The slap bass plays the main riff alone for four bars, then the snare cracks once and the band lands on it together. The horns state the theme: a short, cheeky five-note phrase, repeated and answered a step higher. The 7/8 bar comes with a unison stop, like stepping off a kerb. Solos: the clavinet, then a muted trumpet, then the slap bass with the band hitting stabs behind it. The band strips down to bass and hi-hat alone, builds, and the last theme comes back with the horns an octave higher, ending on one unison stab.

Instrumental.

### sunflower-samba · Sunflower Samba · Costa Brisa
Note: kept 2026-12-01, the first take, made through gemini-gen.
Approach: Latin jazz-fusion instrumental, a fast samba with flute and laughing percussion
Style: bright, fast Latin jazz-fusion instrumental, a samba at 116 BPM in a quick two-feel, key of D major. A flute and a nylon-string guitar play the melody in unison, with a Rhodes electric piano, a fretless bass, and a big percussion section: surdo, tamborim, shaker, agogo bells, a whistle, and a cuica that squeaks and laughs. Joyful and airborne.
Hook: A long, sunny melody that anyone could sing, stated by flute and guitar in unison, with the cuica laughing in the gaps. The second time, wordless voices sing the melody on "ba-da-ya" with the flute. A percussion break: everything stops but the drums, the agogo and the whistle for eight bars. A Rhodes solo that climbs, then a flute solo that flutters and trills. The last time, the melody goes up a step, with the voices, the flute and a trumpet all on it, and it ends on one unison hit from the percussion.

Instrumental.

### eleven-lamp-posts · Eleven Lamp Posts · The Clutch Brothers
Note: kept 2026-12-01, the first take, made through gemini-gen.
Approach: seventies jazz-rock instrumental in 11/8, guitar and synth in fast unison
Style: high-energy 1970s-style jazz-rock fusion instrumental in 11/8, felt as 3+3+3+2, 138 BPM, key of A Dorian. A distorted electric guitar and a squealing analog lead synth play the theme in fast unison, over a growling fretless bass, a Rhodes with a ring-modulated edge, and a ferocious drummer with a huge tom sound. Played by virtuosos at full tilt.
Hook: The drums play the 11/8 pattern alone, with the count clear, then the bass joins, then guitar and synth blaze in with the theme in unison: a fast climbing line that ends on three hammered notes. Each time the theme ends, the band stops for exactly one bar of held breath. The guitar and the synth trade solos, four bars each, then two, then one, then both together. A smouldering middle in half time, with Rhodes and bass alone, then a long drum fill across the bar line and the theme twice as loud. It ends on the three hammered notes, like the last three lamp posts going down, and nothing else.

Instrumental.

### your-call-is-important · Your Call Is Important to Us · The Lobby Quartet
Note: kept 2026-12-01, the first take, made through gemini-gen.
Approach: smooth jazz played completely straight, a theme that never quite finishes
Mix: gentle
Style: silky smooth jazz instrumental, 92 BPM, key of E-flat major. A singing soprano saxophone, a sparkling digital electric piano, a fretless bass, a crisp drum machine with finger snaps, wind chimes, a nylon-string guitar. As polished and eager to please as music can be, and played with total, shameless commitment by superb musicians.
Hook: The soprano saxophone plays a sugary eight-note theme that anyone could hum, and the electric piano answers it with a rising sparkle. Every time the theme is about to finish, it stops one note early, and the wind chimes fill the gap. The middle section goes up a half step, then another, each time with a drum fill, as if trying harder to please. The saxophone solo holds one very long note. At the very end the theme finally plays its last note, twice, followed by a single finger snap.

Instrumental.

### your-blinkers-still-on · Your Blinker's Still On · Dot Meridian
Note: kept 2026-12-01, the first take, made through gemini-gen.
Approach: sharp, swinging vocal jazz in 5/4, a woodblock for the turn signal, and a scat solo
Mix: gentle
Style: sharp, swinging vocal jazz in 5/4, felt as 3+2, 152 BPM, key of E-flat minor. A piano trio with a vibraphone: a vamping piano, a walking upright bass, brushes on the snare, and a woodblock that ticks on every beat like a car's turn signal. A sly, razor-sharp female jazz singer with perfect diction, who scats like a horn player.
Hook: The woodblock ticks alone for two bars, then the piano vamp falls in around it. The title line is sung on a falling, bluesy phrase, and the vibraphone answers with a shimmer. In the scat solo she trades four bars at a time with the vibraphone, on syllables built from "tick" and "tock". For verse 3 the band drops out, and she sings with the woodblock and the bass alone. At the very end the band stops, the woodblock ticks alone four more times, and stops.
Avoid: a 4/4 swing, a big band

[Verse 1]
Twenty miles of coast road, and you're cool as you can be
One hand on the wheel and the other on your knee
You haven't made a turn since a quarter after one
But honey, your blinker's still on

[Verse 2]
Tick-tock, tick-tock, left, left, left
The man behind is waiting, and he's holding his breath
He thinks you're gonna turn, and he's been thinking it since dawn
Honey, your blinker's still on

[Scat solo, trading with the vibraphone]
Tick-a-tock-a doo-ba, tick-a-tock-a day
Shoo-bee tick-a tock-a, blink-a-dink-a-day

[Verse 3, voice, bass and woodblock alone]
I don't mind your singing, I don't mind your speed
I don't mind you borrowed this car from a man named Reed
But there's one little thing, and then my list is done
Honey, your blinker's still on

[The woodblock ticks alone, then stops]
[Spoken] Thank you.

### race-the-sun · Race the Sun · The Shoreline Set
Note: heard 2026-12-01 and held as a maybe, to keep if its station lacked songs, and Odd Meter has enough (one take, through gemini-gen, now in gemini/radio/unheard/dismissed/).
Approach: sincere vocal jazz-fusion, Gemini writes the words, like Take the Coast Road: a drive to reach the bay bridge by sundown
Mix: gentle
Style: glowing, melodic vocal jazz-fusion, 96 BPM, key of G major with rich, moving chords. A Rhodes electric piano, a singing fretless bass, a clean jazz guitar, crisp, dancing drums with a ride cymbal, a soprano saxophone, a wordless vocal line doubling the melody in places. A rich, open-hearted voice that tells a story.
Hook: A falling four-note phrase on the Rhodes opens the song and comes back after each chorus. The title line is sung on a long, rising melody, and the soprano saxophone answers it. In the middle a wordless section: the voice sings "ba-da-da" in unison with the saxophone over a busier groove. The last chorus brings the saxophone and the wordless voice in together, and the song ends on the Rhodes phrase and one ringing cymbal.
Brief: A sincere song, not a joke, about two people who race across the county in an old car to be on the long bridge over the bay when the sun goes down, and miss it by a minute, and find they do not mind: gold light on the sunflower fields, long shadows on the road, the lighthouse coming on, a paper bag of chips on the sea wall, the lamps lighting up across the water.

### two-beams · Two Beams · The Night Keepers
Note: kept 2026-12-01, the first take, made through gemini-gen.
Approach: modern jazz-fusion instrumental in 9/8, two leads playing one theme in canon, a bar apart, like the two beams of Saltmere light
Style: radiant modern jazz-fusion instrumental in 9/8, felt as 2+2+2+3, 126 BPM, key of B minor. A soprano saxophone and a clean electric guitar with a glassy tone as the two leads, a Rhodes electric piano, a singing fretless bass, a crisp drummer on the ride cymbal with a dry rimshot. A small band of virtuosos, and a theme that is a clear tune, played the same way every time.
Hook: The canon runs from the first bar to the last: the soprano saxophone plays the theme, a long, arching melody that anyone could hum, and the guitar plays the same theme one bar behind it, so the two lines sweep across each other like two beams turning on one lamp. The 9/8 groove and its 2+2+2+3 never change. A Rhodes solo over bass and drums, then the saxophone and the guitar trade two bars at a time, then the canon again, a whole step higher. It ends with both leads landing on the last note together, the only time they meet.

Instrumental.

### the-car-horoscope · The Car Horoscope · Madame Odometer
Note: kept 2026-12-01, the first take, made through gemini-gen.
Approach: mystic jazz-funk in 7/4 on one bass riff, a grand astrologer who reads the stars for one kind of car in each verse, in the words of Bay Talk's car horoscope
Style: mystic 1970s jazz-funk with vocals, in 7/4, felt as 4+3, 104 BPM, key of D Dorian. A Rhodes electric piano through a phaser, a vibraphone, a rubbery electric bass, crisp drums with a tambourine on the off-beats, a fluttering flute, a big gong. A grand, smoky, all-knowing female singer who reads the stars with total authority, half singing and half intoning, and three female backing singers.
Hook: The bass plays one seven-beat riff from the first bar to the last, felt as four and three, and the 7/4 never changes. Each verse is the horoscope of one car, and its last line lands on the vibraphone striking the same three bell-like notes, like the stars answering. In the chorus the backing singers chant "What do the stars say?" and she answers each time. A fluttering flute solo over the riff, then the last horoscope, and it ends on the three vibraphone notes and one stroke of the gong.

[Intro]
[Spoken] Come closer, little cars. Let me read your plates.

[Verse 1]
Kestrel in red, you were born under Mars
The fastest of signs and the proudest of cars
You will travel far today, but your owner stays at home
A stranger with two wires will not leave you alone

[Chorus]
(What do the stars say?)
Your lucky number is seven
(What do the stars say?)
Your unlucky number's the police
(What do the stars say?)
It's a good day to be parked somewhere peaceful
You will not be. Go in peace.

[Verse 2]
Pip in pale blue, you were born under the moon
A change is in your future, and it's due this afternoon
Paint and Plates is open late, the stars have made it clear
Your lucky colour is the one you're painted next, my dear

[Chorus]

[Flute solo]

[Verse 3]
Bayliner, Bayliner, so long and so wide
You'll be late again tomorrow with the whole town inside
But romance is in your stars, and it's coming up the road
You will meet a tall, dark tow truck. Let him carry the load.

[Chorus]

[Outro]
[Spoken] For all other cars: the same as yesterday. For boats: wet.

### exact-change · Exact Change · The Four Fares
Note: heard 2026-12-01 and dismissed (one take, through gemini-gen, now in gemini/radio/unheard/dismissed/).
Approach: swinging vocalese quartet in a fast jazz waltz, four voices that are the whole horn section, one dollar short at the toll booth
Mix: gentle
Style: swinging vocal jazz, a fast jazz waltz at 176 BPM in 3/4, felt in one, key of F major. Four voices in tight close harmony, two women and two men, bright and nimble, who sing like a horn section; under them only an upright bass walking in three, brushes on a snare, and finger snaps. Virtuoso singers with perfect diction.
Hook: The four voices are the whole horn section from the first bar to the last: they sing the riffs, the stabs and the answers in close harmony on "doo-wah" and "bap", and the only instruments are the bass and the brushes. Each chorus ends with the four of them counting dollars on climbing chords, "one, two, three...", and stopping one short at nine. A scat solo passed from voice to voice, four bars each. The last count reaches ten, and it ends on one big, bright four-part chord: "Exact change!"

[Intro]
(Doo-wah, doo-wah, bap, bap)

[Verse 1]
There's a booth at the end of the bridge on the bay
With a gull on the roof and ten dollars to pay
So I pulled up beside it and stopped, as I should
Then I opened my purse, and the news wasn't good

[Chorus]
Exact change! (Doo-wah)
Who ever has exact change?
I've a button, a mint and a key (bap, bap)
And a pebble I found by the sea (bap, bap)
Exact change! (Doo-wah)
Let me count it all again
(One, two, three, four, five, six, seven, eight, nine...)

[Verse 2]
Now the cab right behind me is starting to sigh
And the truck right behind it is asking me why
And the bus at the back has the whole town aboard
And they're counting along with me, all in one chord

[Chorus]

[Scat solo, passed from voice to voice]

[Verse 3]
Then I opened the glovebox. The car isn't mine.
And there lay one dollar, all silver and fine
So I paid at the window, the barrier rose
And the gull on the roof took a bow, I suppose

[Last chorus]
Exact change! (Doo-wah)
Somebody's exact change!
(One, two, three, four, five, six, seven, eight, nine, ten!)
Exact change!

### little-blue-tug · Little Blue Tug · The Mooring Lines
Approach: fusion instrumental in 5/4 where a fretless bass guitar sings the whole tune, with two short notes at the end of each phrase like a tug's whistle: the tug that waits at the old lift bridge
Mix: gentle
Style: radiant, melodic jazz-fusion instrumental in 5/4, felt as 3+2, 120 BPM, key of E major. The fretless bass guitar is the lead instrument and the loudest thing in the mix: it sings the whole melody high on the neck, sliding into every note, with a wide, singing vibrato. Behind it a Rhodes electric piano, a clean guitar playing ringing harmonics and chords, a crisp drummer on the ride cymbal with a dry rimshot, and a deep synth note that holds the root, so the fretless is free to sing. A small band of virtuosos, and a theme that is a clear tune, played the same way every time.
Hook: The fretless bass guitar sings the theme from the first bar to the last, and no other instrument ever takes the tune: a long, arching melody that anyone could hum, and at the end of every phrase two short, bright notes, "toot-toot", like the whistle of a little tug. The 5/4 and its 3+2 never change. The second time through, the bass plays the theme in sliding double stops; then a fretless solo that climbs to the top of the neck over the Rhodes, and the theme once more, a whole step higher, with the Rhodes answering the two short notes. It ends on the two notes alone, played as ringing harmonics.

Instrumental.

### no-radio-on-a-roadster · No Radio on a Roadster · Mabel Mudguard
Approach: swinging vocal jazz for one voice and one bass guitar and nothing else: a bicycle has no radio, so she sings, and her feet keep the bass line
Mix: gentle
Style: swinging vocal jazz for one voice and one bass guitar, 168 BPM in 4/4, key of F major. The bass guitar is the lead instrument, the only instrument apart from finger snaps on two and four, and the loudest thing in the mix: it walks in quarter notes with a fat, round, punchy tone, and it plays the fills, the stabs and the solo too. A bright, nimble, quick-witted female jazz singer with perfect diction, who scats like a horn player. Recorded close and dry, with every note of the bass up front.
Hook: The walking bass guitar never stops from the first bar to the last: four notes to the bar, like feet on pedals, and it is the whole band. It walks alone for four bars before she comes in. At the end of each chorus she scats two bars, and the bass plays them straight back to her. A scat solo traded with the bass, four bars each, then the last verse over the bass walking twice as fast. It ends with the bass walking down to its deepest note, and one finger snap.
Avoid: drums, piano, horns, guitar chords

[Intro]
[The bass walks alone, four bars]

[Verse 1]
The Kestrel has six speakers, and the Brawler has a tape
The Bay Cab has the talk show on, and no one can escape
But there's no radio on a Roadster, only me and my two feet
So I pedal out the bass line, and I sing along the street

[Chorus]
No radio on a Roadster
There's a bass line in my knees
No radio on a Roadster
And I sing just what I please
Shoo-ba doo-ba, down the harbour wall

[The bass plays her two bars back]

[Verse 2]
No news about the bridge, no weather on the hour
No Hal, no Rosa telling me how humans love a shower
No voice to say "Turn left" to me, no adverts, no requests
When I stop my feet, the music stops. That part I like the best.

[Chorus]

[Scat solo, trading four bars with the bass]
Doo-ba doo-ba dee-dah, pedal-pedal-pow
Shoo-bee doo-bee ring-a-ding, nobody tells me how

[Verse 3, the bass walks twice as fast]
A patrol car at the fountain had its window down a crack
The officer was humming something. I hummed something back
He tipped his cap, I rang my bell, I never missed a beat
There's no radio on a Roadster. There's a rhythm section: feet.

[Chorus]

[Outro]
[The bass walks down to its deepest note]
[Spoken] And that's the news.

### circles-once · Circles Once · The Toll Booth Three
Approach: funk-fusion instrumental in 7/8 where a bass guitar through an envelope filter squawks the theme like the seagull on the toll booth: up, once round, and down on the note it left
Style: tight funk-fusion instrumental in 7/8, felt as 2+2+3, 132 BPM, key of D Dorian. The bass guitar is the lead instrument and the loudest thing in the mix: it plays through an envelope filter, so every plucked note opens with a bright, vocal "wow", like a squawk. With it a dry, cracking drummer, a clavinet that doubles the stabs, and a Rhodes electric piano. Virtuoso players, every note short and tight.
Hook: The filtered bass guitar squawks the theme from the first bar to the last, and it plays every tune in the piece: a seven-beat riff that takes off from the root, climbs, goes once round in a circle of five notes and lands on the root again, the same every time. The 7/8 and its 2+2+3 never change. The Rhodes answers each landing with two bright chords. A bass solo with the filter wide open over the drums alone, a clavinet solo with the bass riff squawking under it, then the theme with the bass an octave higher. It ends on the landing note, held, and one snare crack.

Instrumental.

## rock · Redline 105.9
Genre: rock and metal
Want: 11

### king-of-the-herrings · King of the Herrings · Saltmere
Source: ../brinelight/music/songs/king-of-the-herrings.mp3
Style: Classic early-1980s British heavy metal, a sea epic about a giant oarfish.

### ring-it-once-again · Ring It Once Again · Saltmere
Source: ../brinelight/music/songs/ring-it-once-again.mp3
Style: Epic heavy metal: drowned bell-ringers who will not let the silence pass.

### the-gardener · The Gardener · Stiltwalker
Source: ../brinelight/music/songs/the-gardener.mp3
Style: Extreme nu-metal, mostly sung: a creature that notices what you took. "Put it back!"

### nobody-in-the-dress · Nobody in the Dress · The Hollow Divers
Source: ../brinelight/music/songs/nobody-in-the-dress.mp3
Style: Nu-metal ghost story: old diving suits walking with nobody inside.

### remember-the-eye · Remember the Eye · The Yearlings
Source: ../brinelight/music/songs/remember-the-eye.mp3
Style: Off-kilter late-1990s math metal: a one-eyed creature drawn to a greater bell.

### down-on-the-chain · Down on the Chain · Wild Peal
Source: ../brinelight/music/songs/down-on-the-chain.mp3
Style: Djent: a drowned bell buoy still ringing for a lost boat.

### the-toll-of-the-sunken-stair · The Toll of the Sunken Stair · Bellwether
Source: ../brinelight/music/songs/the-toll-of-the-sunken-stair.mp3
Style: Serious heavy song: a keeper calling down to a sunken bell.

### closed-for-repair · Closed for Repair · Counterweight
Note: heard 2026-12-01 and dismissed, and a second take heard 2026-12-02 and skipped (both through gemini-gen, now in gemini/radio/unheard/dismissed/, the second as closed-for-repair-take-2.mp3).
Approach: crushing doom metal, deadly serious, sung by the keeper of a lift bridge that went up for one little tug and never came down, with a warning bell on every bar
Style: crushing doom metal in a heavy, lurching 12/8, 63 BPM, key of C-sharp minor, guitars tuned low. Two enormous fuzzed guitars, a bass like a landslide, colossal drums with long ringing cymbals, a church organ under the chorus, and a big iron warning bell. A towering, booming male baritone, the bridge keeper, grave as a judge and aching with grief, and a choir of low male voices in the chorus.
Hook: The iron warning bell rings on the first beat of every bar from the first bar to the last, like the bell of a lift bridge about to rise, and it never stops. Over it the riff climbs through four heavy chords and hangs on the top one, never coming back down, as the bridge went up and stayed up. In the chorus the choir booms "Closed!" on one crushing chord and the baritone answers "For repair!" on the next. A guitar solo of long, crying bends, one held breath with only the bell, and the last chorus a step higher. It ends on the bell alone, ringing out.

[Intro]
[The bell alone, then the riff]

[Verse 1]
A little blue tugboat came up from the sea
And blew its small whistle. It whistled for me.
I pressed the green button, the warning bell rang
And two leaves of iron rose up with a clang

[Chorus]
(Closed!) For repair!
The road goes up into the air
(Closed!) For repair!
And the little blue tug is still there

[Verse 2]
I pressed the red button, the button for down
It clicked, and it clicked, and I sent word to town
They sent me one man, with two boards and a pen
He nailed the boards up, and went home again

[Chorus]

[Bridge, over the bell]
[Spoken] Dear Council. Regarding the bridge. It is still up. Please advise.

[Guitar solo]

[Verse 3]
Since spring the two leaves of the bridge have stood high
One red lamp is blinking all night at the sky
The captain still waits at the wheel of his tug
He waves every morning. I wave with my mug.

[Chorus, a step higher]

[Outro]
[Spoken] It will be down by Tuesday.

### six-seconds · Six Seconds · Wailgate
Note: heard 2026-12-01 and dismissed (one take, through gemini-gen, now in gemini/radio/unheard/dismissed/).
Approach: furious thrash metal sung by a car alarm, the proudest in the county, whose moment of glory lasts six seconds
Style: furious late-1980s thrash metal, 196 BPM, key of E minor. Two razor-sharp rhythm guitars playing palm-muted, downpicked riffs, a clanking bass, a drummer with a pounding double kick, screaming harmony guitar leads. A snarling, shouting male singer bursting with pride, and a gang of rough voices shouting the count.
Hook: The car alarm is the lead guitar: a two-note whooping siren figure, high-low, high-low, screamed over the thrash beat from the first bar to the last. Every chorus ends with the gang counting to six, "One! Two! Three! Four! Five! Six!", one hard hit of the whole band on each, and the band stops dead after the six, as the alarm gives up; one beat of silence, and the riff tears back in. The guitar solo plays the whooping figure faster and faster. It ends on the last "Six!", a dead stop, and one spoken line.

[Verse 1]
I live inside a Kestrel in the car park by the sea
Every lock and every window, wired straight to me
All my life I waited for my one great chance to shine
Then a stranger tried the handle, and the stage at last was mine!

[Chorus]
I scream for six seconds!
I flash all four lights!
Six seconds! Six seconds!
The best of my life!
(One! Two! Three! Four! Five! Six!)

[Verse 2]
The people on the pavement, not a single one looked round
The old man on the bench just turned his hearing aid right down
But one copper at the kerbside put down his bag of fries
And for one golden second I saw fire in his eyes!

[Chorus]

[Guitar solo]

[Verse 3]
Now we're parked across the county, and she's painted something new
Her owner rang up Lost and Found and told them what I do
"My car alarm went off," he said, "that's how I knew she'd gone"
I did my job! Six seconds! And the stranger just drove on!

[Chorus]

[Outro]
[Spoken] ...Seven? ...No. Six.

### this-is-my-roof · This Is My Roof · Gus Squawk and the Chips
Note: kept 2026-12-01, the first take, made through gemini-gen.
Approach: snotty seventies punk sung by the seagull on the toll booth, with a gang shouting "My roof!" after every line
Style: snotty late-1970s punk rock, 178 BPM, key of A major, three chords. Two buzzsaw guitars in loud downstrokes, a bass pounding eighth notes, a drummer bashing a crashing beat. A bratty, nasal male singer who sneers every word, and a gang of rough voices shouting.
Hook: The gang shout runs through the whole song: after every line, in the verses and the chorus alike, the gang shouts "My roof!" on one hard beat and the guitars hit with them. The chorus is sneered on one note over two chords. In the middle the guitars drop out and the drums roll round the toms for four bars, like a gull taking off and wheeling once over the water, then the whole band lands back in on one big hit. It ends on one last "My roof!" and a crash.

[Verse 1]
I was hatched on the bridge at the end of the bay (My roof!)
I sit on the booth where you stop and you pay (My roof!)
Ten dollars from you and ten dollars from him (My roof!)
And I don't get a penny! The system is grim! (My roof!)

[Chorus]
This is my roof! (My roof!)
I don't need a reason, I don't need proof! (My roof!)
You can pay at the window, you can wait in the queue (My roof!)
But this is my roof, and it isn't for you! (My roof!)

[Verse 2]
Here comes a Peregrine, loud as a war (My roof!)
I'm up in the air like I've done it before (My roof!)
Once round the water, and what do I see? (My roof!)
A roof with no gull on it! That gull is me! (My roof!)

[Chorus]

[Break, the drums alone]

[Verse 3]
You stop at the window, you count out your cash (My roof!)
I'm watching your fries and I'm ready to dash (My roof!)
The barrier lifts and you're off in a flash (My roof!)
With one chip less than you had. That's my tax! (My roof!)

[Chorus]

[Outro]
(My roof!)

### searchlight-saga · Searchlight Saga · Skyward Sentinel
Note: kept 2026-12-02: a second take, made through gemini-gen on the evening of 2026-12-01 (take 1 in its folder). The first was heard 2026-12-01 and dismissed (now in gemini/radio/unheard/dismissed/).
Approach: soaring power metal, the epic of a helicopter pilot who sweeps the oak trees with his searchlight all night and finds nobody, on a twin-guitar melody that goes round in a figure of eight
Style: soaring European power metal, 168 BPM, key of D minor. A galloping double-kick drum, two lead guitars in harmony, a bass that gallops with the kick, a big keyboard with bright strings and a choir sound. A heroic male tenor with a huge vibrato who goes for the highest notes, and a male choir in the chorus.
Hook: The two guitars play one looping melody in harmony from the first bar to the last, a figure of eight that climbs, turns back on itself and comes round to where it began, like a searchlight sweeping round and round; it runs under the verses and the chorus alike. In the chorus the tenor sings "Searchlight!" on a long held high note and the choir shouts it back on one huge chord. The spoken part is over the keyboard and the galloping kick. The last chorus goes up a step, and it ends on the tenor's highest note and one final crash.

[Verse 1]
When the sun goes down on the edge of the world
And the lamps of the county burn
I rise on the wind with the light of the law
And the darkness has nowhere to turn

[Pre-Chorus]
I saw him! I saw him! He went under the trees!
Now it's only the oaks, and me!

[Chorus]
Searchlight! (Searchlight!)
Round and around in a figure of eight
Searchlight! (Searchlight!)
The eye of the heavens can circle and wait
I know he is down there, I saw where he went
And I'll sweep the same oaks till the night is spent

[Verse 2]
I lit up a fountain, I lit up a bench
I lit up a man eating pie
I lit the same oak for the thousandth time
And still it would make no reply

[Pre-Chorus]

[Chorus]

[Bridge, over the keyboard and the galloping kick]
[Spoken] Control, this is Sky One. Suspect last seen under the oaks. I am circling. ...Still circling. ...Control. Do oaks move?

[Guitar solo]

[Verse 3]
Then the sun climbs up from the rim of the sea
And my light is no use at all
By day I'm a man in a noisy machine
But tonight I will answer the call!

[Chorus, a step higher]

### bosun · Bosun · The Last Dry Step
Status: dropped
Note: heard 2026-12-01: the user asked for it to be removed (one take, through gemini-gen, now in gemini/radio/unheard/dismissed/).
Approach: big-hearted nineties alternative rock with a woman's raw voice, Gemini writes the words: Bosun, the dog who waits by the lantern at Saltmere light, over a two-chord guitar figure that rocks like the bell-buoy
Style: big-hearted mid-1990s alternative rock, 96 BPM, key of D major. A ringing clean guitar playing a two-chord figure on open strings, a second guitar that roars in with distortion in the chorus, a bass driving in eighth notes, big open drums with a crashing ride cymbal. A raw, aching female voice that cracks on the high notes, with her own voice stacked in harmony in the chorus.
Hook: The ringing guitar figure rocks between two chords from the first bar to the last, like a bell-buoy rocking on the swell, and it never changes: the verses, the chorus and the solo all go over it. The chorus is the dog's name, sung on a long, rising two-note call, "Bo-sun", as if calling him across the water, with the distorted guitar roaring in under it. A guitar solo that sings the chorus melody, one held breath, then the last chorus with every voice. It ends on the ringing figure alone, and one last high harmonic like a bell far out at sea.
Brief: A sincere song, not a joke, about Bosun (said "BOH-sun"), the dog who lies on the last dry step of the keepers' stair at Saltmere light, beside a lantern that is always lit, waiting for the keeper, who went down the stair into the sea and has not come back: the lighthouse on its rock islet off the headland, the dark cottage, the spit of wet rock you cross on foot, the bell-buoy tolling on the swell, the two gold beams at night. The singer walks out over the rock to sit with him a while: he lifts his head and looks round as she comes, thumps his tail on the step when she sits down, and does not follow when she goes.

### round-the-buoys · Round the Buoys · Dex Marlin and the Wake
Note: kept 2026-12-01, the first take, made through gemini-gen.
Approach: blazing surf rock instrumental, one tremolo-picked guitar line that never lets up: the regatta at Lantern Point
Style: blazing early-1960s surf rock instrumental, 172 BPM, key of E minor. A twangy lead guitar drenched in spring reverb and tremolo-picked so fast the notes blur, a baritone guitar doubling the low riff, a combo organ, a bass, and a drummer pounding the floor tom and the snare like breaking surf.
Hook: The lead guitar tremolo-picks the theme from the first bar to the last and never stops moving: a swooping minor melody of eight bars that climbs like a boat up a wave and races down the other side, over the pounding toms. At the end of each round of the theme the guitar dives down the whole neck in one roaring slide and the band lands together on one hit, like a boat turning hard round a buoy. The combo organ takes the theme once while the guitar churns under it, then the last round goes up a step. It ends on one last slide down the neck and a ringing chord.

Instrumental.

### i-park · I Park · Bulwark
Note: kept 2026-12-02, the first take, made through gemini-gen.
Approach: stomping garage rock by a two-piece with no guitar, a fuzz bass and drums, sung by the armoured truck of the roadblock, whose whole job is to stand across the road
Style: huge, stomping garage rock by a two-piece band with no guitar, 92 BPM, key of E minor. The bass guitar is the lead instrument, the only one with strings, and the loudest thing in the mix: it goes through a fuzz pedal and a guitar amplifier turned all the way up, and it plays the riff, the chords and the solo. A drummer who hits like a wrecking ball, with a huge kick and floor tom and a cracking snare. A big, proud, booming male voice, immovable and dead serious, and a gang of rough voices who shout the answers.
Hook: The fuzz bass guitar plays one riff of five enormous notes from the first bar to the last, and after the fifth note it stops and stands there for two beats while the drums go on alone, like a truck that has parked. The riff never changes, under the verses and the chorus alike. In the chorus he roars "I park!" and the gang shouts "He parks!" on the two beats where the bass stands. A bass solo of screaming, bent high notes through the fuzz, one held breath, and the last chorus a step higher. It ends on the fifth note of the riff, held until it feeds back, and one hit.
Avoid: electric guitar, keyboards

[Verse 1]
The patrol car does the chasing, the Interceptor too
The helicopter circles, with a light, and with a view
They built me out of armour plate, they gave me twice the weight
And one job in the county. I do it, and it's great.

[Chorus]
I park! (He parks!)
From kerb to kerb, across the road
I park! (He parks!)
I can't be pushed, I can't be towed
I do not chase! I do not race! I do not turn around!
I park! (He parks!) And you can go around.

[Verse 2]
Four lights of heat before they let me out the door
I drive two hundred metres, and I do not drive one more
I turn myself sideways, and I switch my engine off
A Pip came down the highway once. It stopped. That was enough.

[Chorus]

[Bridge, the drums alone]
[Spoken] You could go through the field. Most people go through the field. ...I'm still here, though.

[Bass solo]

[Verse 3]
The others come home dented, with a story and a scar
They tell it at the precinct, how they nearly caught the car
I haven't got a story, and I haven't got a scratch
I parked from nine to midnight. Nobody's beaten that.

[Chorus, a step higher]

[Outro]
[Spoken] Still here.

### lamps-in-the-road · Lamps in the Road · The Downpours
Approach: driving 1980s post-punk where the bass guitar plays the tune high on the neck, Gemini writes the words: walking home through the town in a downpour, with every street lamp shining in the wet road
Style: driving early-1980s post-punk, 148 BPM, key of B minor. The bass guitar is the lead instrument and the loudest thing in the mix: played with a pick high on the neck, through a chorus effect, bright and ringing, it carries the melody. A guitar that only scratches and shimmers behind it, a tight, pounding drummer on the toms with a cracking snare, a string synthesiser. A deep, urgent male baritone, burning and close, with a woman's voice above him in the chorus.
Hook: The bass guitar plays the tune from the first bar to the last: one ringing melody of eight notes, high on the neck, that goes round under the verses and the chorus alike, while the guitar only makes weather behind it. The title is sung on three long, falling notes, and the bass answers by climbing back up. A bass solo that plays the melody in chords, one held breath, and the last chorus with both voices and the drums on the crash cymbals. It ends on the eight notes of the bass, alone, and one snare hit.
Brief: A sincere song, not a joke, about walking home across a seaside town at night in a downpour, with no car and no hurry: every street lamp shining twice, once in the air and once in the wet road; the fountain running over; a payphone ringing under its hood for nobody; a bus going by with steamed-up windows; the lighthouse beam swinging through the rain; rain running off the brim of a hat. By the time the singer is home the rain has stopped, and the road is still shining.

### who-ordered-the-cake · Who Ordered the Cake? · Kit Latch and the Good China
Approach: piano-led glam rock about the courier job with a wedding cake nobody ordered. The band builds a three-tier chord you can sing.
Style: glitter-boot glam rock with a boogie piano, 136 BPM, A major. A pianist with a hammering left hand, a crunchy electric guitar, handclaps and a drummer leaning hard on the backbeat. A woman with a huge chest voice sings the courier's part. The other two players can belt a harmony.
Hook: The piano stacks a chord in three tiers at the end of every four bars. Hit a low A, add C-sharp above it, then add a high E and let all three ring. The chorus puts voices on those same steps. One voice starts “Who”, a second joins on “ordered”, and all three are in by “cake”. Give the whole last turnaround to voices and handclaps so you can hear them build it.

[Verse 1]
The baker said parcel. The parcel wore pearls.
Three storeys of sugar and peppermint curls.
The groom had a top hat. The bride had a veil.
My slip said DELIVER. It left out one detail.

[Chorus]
Who ordered the cake?
I've got it right here.
Three tiers of yes
And no volunteers.
Who ordered the cake?
I need a receipt.
You try getting buttercream
Out of a seat.

[Verse 2]
The man at the door had a sock on one foot.
He fetched his good glasses and took a good look.
“Those ears on the groom, well, you've got me there.
But the last time I married I still had hair.”

[Chorus]

[Piano break]

[Verse 3]
“Forty years today!” came a yell from upstairs.
“Get this girl a pen and put out all the chairs!”
He signed on my bonnet. She lent me a knife.
I cut the first slice for the groom and his wife.

[Chorus]

[Outro]
Who ordered the cake?
Who cares? Cut the cake!

### room-for-the-bins · Room for the Bins · Kerb Weight
Note: kept 2026-12-02: take 2, which the user chose over take 1. Both made through gemini-gen.
Approach: groove metal about a driver who finds a domestic use for the scrapyard derby. The battered van and the riff both come home shorter.
Style: down-tuned 1990s groove metal, 104 BPM, drop B. A picked bass with a grinding attack leads a pair of dry, palm-muted guitars. Kick and snare hit in unison with the accents. A woman with a grainy contralto delivers the verses straight and opens into a full roar on the chorus.
Hook: The fourth bar of the bass riff is a beat short, every time. Play three bars of four and one bar of three, then come straight down on the next low B. You feel the missing beat in your knees. Keep that shape under the entire song. On the title line, lean on “room” and bring “bins” down on that early low B.

[Verse 1]
If the van was in, the bins were in.
That's how Thursday would begin.
I'd find my boots and hunt my keys
With a dressing gown flapping round my knees.

[Chorus]
Room for the bins!
One rolls out and one rolls in.
Same old garage, same old van.
Room for the bins!

[Verse 2]
They welded a cage round the seat of my van.
Six junkers lined up and the derby began.
The first pair tucked the bonnet in flat.
The next pair made the back end match.
The last pair left me a folding door
In a side that never had one before.

[Chorus]

[Bridge]
The marshal read the time out.
I took my tape and measured up.
Two feet shorter.
I could've kissed that last pickup.

[Bass break]

[Chorus]

[Outro]
[Spoken] Both lids open, too.

### she-laughs-on-four · She Laughs on Four · Hester Vale and the Doubles
Note: kept 2026-12-02: take 2, which the user chose over take 1. Both made through gemini-gen.
Approach: a daughter recognises her mum on a hidden cassette before the band plays a note. The laugh in the count-in keeps coming round.
Style: mid-1990s power pop, 152 BPM, E major. An electric twelve-string rings over a sawing rhythm guitar, a mobile bass and a drummer who drives from the snare. A woman's bright, ringing alto in the verses, close double-tracked harmonies on the refrain. The count-in has the grain of a home-recorded cassette.
Hook: Three stick clicks and a woman's burst of laughter where the fourth click should be. Open with it. Bring that same scrap of tape back on the last bar of each verse and chorus, with the band landing on the one after the laugh. Sing “She laughs on four” so the word “four” lands right on it. On the last pass a second woman laughs with her.
Brief: Write from the daughter's point of view. She finds a cassette in a cracked case down on the harbour pier. Side B has a rehearsal on it. She knows that laugh from the other end of the kitchen table, but she has never heard her mum front a band. At home her mum reaches across the table to wind past a fluffed guitar entrance. Her daughter puts a finger on the stop button and winds back to the laugh. Give them one line of kitchen-table conversation each. Let the listener hear that they laugh alike.

### two-knocks-back · Two Knocks Back · Vic Lyle and the Lodgers
Note: kept 2026-12-02, the first take, made through gemini-gen.
Approach: a pub-rock waltz through the thin wall of the coast-road motel. A solo act accidentally auditions the drummer next door.
Style: electric pub rock in a brisk 3/4, 174 quarter notes a minute, D major. A wiry male tenor, an overdriven rhythm guitar, an upright piano with a few chipped keys, electric bass and a drummer playing the wooden shell of a snare.
Hook: Two hollow knocks answer the guitar on beats two and three of every bar. Put the guitar to the left and the knocks to the right, close enough to hear the wood. The singer can push a line across the bar and those knocks still come bang on time. For the last chorus the drummer moves from the shell to the snare head. The neighbour is in the band.

[Verse 1]
At the coast-road motel I sat on the bed
With four aching fingers and a tune in my head.
I ran out of words at the end of a line.
A woman next door knocked twice, right in time.

[Chorus]
Two knocks back, two knocks back
Right on the beat through a hairline crack.
You take the wall, I'll take the strings.
Two knocks back.

[Verse 2]
I played it in D. I tried it in A.
We got to the bit where it all went astray.
I dropped the bad line with the rhyme about rain.
Through the wall came a voice. “That's better. Again.”

[Chorus]

[Piano break]

[Verse 3]
At six by the payphone you stood with your kit.
I shifted my amp and the whole thing fit.
You read SOLO ACT on the side of my van.
“Those vinyl letters peel off by hand.”

[Chorus]

### gull-field-turnaround · Gull Field Turnaround · Hangar Teeth
Approach: an instrumental speed-metal run down the strip at Gull Field. The organ plays the four notes home in reverse order.
Style: organ-led speed metal instrumental, 176 BPM, D minor. An overdriven drawbar organ with a biting key click takes the lead over a downpicked electric guitar, picked bass and a double-kick drum kit. Keep the organ out in front, with enough space between its notes to sing the tune.
Hook: The organ plays D F E A going out and A E F D coming back, one note on each beat. Strike the high A twice across the bar line. That's the far marker in the Gull Field runway dash, where a car turns and races back to its starting line. Keep that two-bar tune audible all the way through. Give it to the low guitar for one pass, let the organ take it back an octave higher, and finish the return trip on one clipped low D.

Instrumental.

### the-quarry-sings-flat · The Quarry Sings Flat · The Core Samples
Note: kept 2026-12-02, the first take, made through gemini-gen.
Approach: a quarry worker auditions the rock face for his band. It can keep time and has one serious problem with pitch.
Style: heavy psychedelic blues trio in E, 108 BPM, swung sixteenths. Fuzz guitar doubled by a gritty tenor, springy bass, floor tom and splash cymbal. A second guitar a long way to the right plays bottleneck slide.
Hook: The slide answers the last held note of the singer's line one beat later and a semitone down. Make that sour answer a tune you wait for. In the last chorus the singer finally bends down to meet it.

[Verse 1]
Lunch at the bottom with my boots unlaced.
I sang into a sandwich. Something answered from the face.
I put my sandwich down. I gave the wall an E.
Somewhere down below an E came looking up at me.

[Chorus]
The quarry sings flat.
Bang on time, mind, I'll give it that.
I put my good ear up against my hat.
Oh, the quarry sings flat.

[Verse 2]
I fetched our drummer down there. He brought a tuning fork.
We gave it every chance before we went back in to work.
He said, “I've played with worse. And here's the thing I like.
It brings its own reverb and it never wants a mic.”

[Chorus]
The quarry sings flat.
Bang on time, mind, I'll give it that.
I put my good ear up against my hat.
Oh, the quarry sings flat.

[Bridge]
Friday we rehearsed there. I took the lower part.
First time in fifteen years we got it from the start.

[Final chorus]
The quarry sings flat.
I moved down half a step and we can live with that.
Put the name of the place on the head of the act.
The quarry sings flat!

### fare-for-a-chair · Fare for a Chair · Pearl Socket
Note: kept 2026-12-02, the first take, made through gemini-gen.
Approach: a cabbie picks up a woman taking a kitchen chair out for a proper night on the town.
Style: wiry late-seventies punk-funk in A, 142 BPM. Picked bass and clipped guitar trading sixteenth notes, a drummer with a tight backbeat, a baritone sax and a woman singing in a dry alto with terrific diction.
Hook: Four blunt baritone sax notes under “fare for a chair,” one syllable on each note. Use that four-note phrase as the bass line under the verses too. On the last chorus let the sax play its four notes under the singer's new words “this one's on me.”

[Verse 1]
She waved me down beside the square,
A pocketbook, a kitchen chair.
I held the door. She slid it in.
She buckled up its wooden chin.

[Chorus]
Fare for a chair! Who's paying?
Fare for a chair! Just saying,
I've taken worse the whole way home.
At least this one leaves the radio alone.

[Verse 2]
“My dad made that the year we wed.
Now Dad's upstairs and Fred's in bed.
I sold the house. I kept his seat.
Go once around our old street.”

[Chorus]
Fare for a chair! Who's paying?
Fare for a chair! Just saying,
I've taken worse the whole way home.
At least this one leaves the radio alone.

[Bridge]
Outside the place she wound the window down.
Four wooden legs on a tour of the town.
She patted the seat where the varnish was thin.
“Come on, old thing. Let's get you in.”

[Final chorus]
This one's on me. Stop paying.
This one's on me. I'm staying
Till we've got those legs up all three flights.
I've carried worse on Friday nights.

### purple-on-the-wheel · Purple on the Wheel · Jo Marr and the Ten Acres
Note: kept 2026-12-02, the first take, made through gemini-gen.
Approach: a daughter takes over the family lavender run. Her father spends his first trip in the passenger seat trying to find a job for his hands.
Style: coastal roots rock in open G, 126 BPM. A woman's textured chest voice, ringing electric slide, acoustic rhythm guitar and a bass drum with a big skin thump. Stack a lower harmony under the title line.
Hook: A bottleneck climbs one string in three distinct pitches under “purple on the wheel,” then falls home in one continuous slide. Thread that same climb and fall between every pair of verse lines. Leave the fiddle holding the home note while the slide climbs.

[Verse 1]
Dad took the twine between his teeth,
Made one more knot than we'd ever need.
He reached for his door by force of habit,
Then walked round the front and let me have it.

[Chorus]
Purple on the wheel where his thumbs used to go,
Lavender shaking in the wing mirror's glow.
He'll tell you it's the dust from the far top field.
My hands fit the purple on the wheel.

[Verse 2]
He folded the map till the map was a square,
Pulled at a thread on the passenger chair.
We passed the last gate and he glanced at the load.
For once in his life he could look off the road.

[Chorus]
Purple on the wheel where his thumbs used to go,
Lavender shaking in the wing mirror's glow.
He'll tell you it's the dust from the far top field.
My hands fit the purple on the wheel.

[Bridge]
“Since when can you see the bay from here?”
I said, “Every August. Every year.”
He tipped his cap back to take in the blue.
I kept us straight. He kept the view.

[Final chorus]
Purple on the wheel where his thumbs used to go,
Lavender shaking in the wing mirror's glow.
He rolled down the glass to smell the field.
My hands fit the purple on the wheel.

### one-shoe-tide · One-Shoe Tide · The Rubber Soles
Note: heard 2026-12-02 and skipped (one take, through gemini-gen, now in gemini/radio/unheard/dismissed/).
Approach: after a swim at the harbour a singer goes looking for a missing shoe. A stranger on the pier has exactly the opposite problem.
Style: surf-punk sprint in B minor, 186 BPM. Tremolo-picked electric guitar, rattling snare, a raspy teenage lead and two mates shouting the replies. Spring reverb on the guitar with the voices right up front.
Hook: An alternating pair of guitar notes walks left and right in stereo, with the drummer laying a huge boot-stomp on the left and a bare palm slap on the right. Keep that lopsided pair running under the whole song. Swap the stomp and slap when the other swimmer sings.

[Verse 1]
Bare right foot on the harbour stone,
Left foot squeaks like a telephone.
Towel on my head and salt in my eye,
One red trainer going out with the tide.

[Chorus]
One-shoe tide! Stamp, slap!
Half of me can run a lap.
One-shoe tide! Slap, stamp!
Half of me is getting cramp.

[Verse 2]
Kid on the pier with a rod and a grin,
One green trainer where the right one's been.
“That's my size!” we said at the same time.
“Well, I'll give you yours if you'll give me mine.”

[Bridge]
We stood there thinking it through.
Two kids. Two feet each. Two shoes.
His bus pulled up. He threw me the green.
“Wear 'em both to the beach. I'm back at three!”

[Final chorus]
One-shoe tide! Stamp, stamp!
Red on the step and green on the ramp.
One-shoe tide! Look at me!
Two shoes due on the pier at three.

### fifth-time-past · Fifth Time Past · Split Pin Quartet
Note: kept 2026-12-02, the first take, made through gemini-gen.
Approach: five laps of the county speedway played as a twin-guitar instrumental. A spectator hears the same phrase go past five times and can tell who is gaining.
Style: melodic twin-lead heavy metal in D minor, 164 BPM, galloping fingerstyle bass, two electric guitars with distinct voices and a drummer riding an open hi-hat. One lead has a nasal midrange bite and the other a bright bridge pickup.
Hook: The two guitars race on the same singable figure, D up to A, down through G and F to D. On lap one the bright guitar enters four beats after the nasal one. Play the figure this way throughout the first section. In each of the next four sections bring its entry a beat nearer. On the fifth lap both hit the tune in unison for the first time, then finish it together on a clipped low D. Keep the tempo fixed so the ear hears the gap closing.

Instrumental.

### redline · Redline · Torque
Approach: hard rock anthem with gang shouts
Status: spare
Style: driving hard rock anthem, 144 BPM, key of E minor. Crunchy distorted guitars, a galloping bass, pounding drums, a screaming guitar solo. Gritty, powerful male rock vocals with gang shouts on the chorus.

[Verse 1]
Turn the key, there ain't no key, just two wires and a spark
The engine coughs, the engine roars, it's howling in the dark
Six gears and a bad idea, the needle's climbing high
The rev band's in the red, boys, and we're about to fly

[Chorus]
Redline! (Redline!)
Hold it till it screams
Redline! (Redline!)
Faster than your dreams
Don't you shift, don't you lift
Don't you ever hit the brakes
Redline! Tomorrow's for mistakes

[Verse 2]
The speedway lights are burning and the grandstand's on its feet
Five laps against the fastest, and the fastest one is me
I kiss the wall on the hairpin and I leave a little paint
They say "Son, you're gonna crash," I say "Maybe, but I ain't"

[Chorus]

[Bridge, half time, heavy]
The gearbox wants to change
But I won't let it go
The engine wants to rest
I said no, no, NO!

[Guitar solo]

[Chorus]
[Chorus]

### born-to-be-mild · Born to Be Mild · The Indicators
Approach: seventies biker rock with very polite words
Status: spare
Style: upbeat 1970s-style biker rock, 126 BPM, key of A. A fuzzy guitar riff, Hammond organ, tambourine, driving drums. A rough, tough-sounding male singer who sings very polite, careful words with total conviction.

[Verse 1]
I check my mirrors twice before I pull out of the drive
I wear my helmet always, 'cause I want to stay alive
I signal left, I signal right, I signal when I'm parked
And I never ride my Longhorn after the streets get dark

[Chorus]
Born to be mild! (Yeah!)
I do the speed limit, child! (Yeah!)
Leather on my jacket and a cushion for my back
Born to be mild!

[Verse 2]
The other bikers laugh at me, they're revving by the bar
They say "Let's race to the lighthouse," I say "Fellas, that's too far"
I'll meet you there on Sunday, and I'll bring a picnic too
I've packed some extra bandages, I think they're meant for you

[Chorus]

[Bridge]
I'm a rebel with a reasonable cause
I'm a rebel who respects the traffic laws

[Guitar solo]

[Chorus]
[Chorus]
