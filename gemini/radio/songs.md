# Radio songs

The recorded songs of the car radio. This file is the source: edit a song here, then run
`node tools/radio.mjs prompts` to rewrite its prompt, the copy page and the queue.

- `## key · Station name` starts a station. `Genre:` is how the prompt names its music.
- `### id · Title · Artist` starts a song. The id is the file name. The artist is fictional and only shown in the game.
- `Source:` takes a finished song from a file (Brinelight's songs) instead of making one with Gemini.
- `Batch:` is when to make a Gemini song: `1` puts every station on the air, `2` gives the thin stations
  variety, `3` is for later, and `shelved` is not planned (the station has enough).
- `Genre:` under a song names the music it parodies, when the station mixes two kinds.
- `Style:` is the sound: genre, tempo, key, instruments and voices. It goes into the prompt as it is.
- `Hook:` is the song's trick: the catchy line, the gimmick, the stops and hits that make it stand out. Name
  concrete musical events, not adjectives. `Avoid:` adds to the prompt's list of things to avoid.
- The newest take goes into the game, unless `Take: 2` picks take 2.
- The rest, up to the next heading, is the lyrics. `Instrumental.` alone makes an instrumental.

Every melody made with Gemini is new, except on Overture 87.7, which sets new words to public-domain
classics. No song copies a real song's words or tune, and no prompt names a real singer or band.
The game's synthesised pieces (Neon, Odd Meter) are not here: see the radio plan in AGENTS.md.

## classical · Overture 87.7
Genre: classical music with new comic words

### hall-of-the-precinct-king · In the Hall of the Precinct King · The Bay Philharmonic and Chorus
Batch: 1
Style: orchestral comic piece built on the public-domain melody of Edvard Grieg's "In the Hall of the Mountain King" (1875), key of B minor. It starts very quiet and slow with pizzicato strings and bassoons, then gets faster and louder all the way through, from 80 to 180 BPM, to a frantic, crashing finale with cymbals and brass. A mixed opera chorus sings the words: whispering at first, shouting at the end, and a single quiet voice for the last line.
Hook: The famous theme, note for note: B C# D E F# D F#, then E# C# E#, then E C E, played first by bassoons alone, staccato and sly. Each of the four parts plays the theme faster and louder than the last and adds instruments: bassoons and plucked basses, then all the strings, then the brass, then the whole orchestra with crashing cymbals and timpani on every downbeat. The chorus sings in tight, crisp rhythmic unison, spitting out the consonants like a drum, not long operatic vowels. Before the finale the orchestra stops dead for one beat of silence. After the last shouted "Catch him!" the orchestra hits one enormous chord and cuts off, and a lone quiet voice sings the last line.
Avoid: operatic vibrato on every word, a slow, polite start that never builds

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
[A single voice, quietly] ...He got away.

### speed-shop-overture · The Speed Shop Overture · The Overture Players
Batch: 1
Style: breakneck orchestral galop built on the public-domain finale of Gioachino Rossini's "William Tell Overture" (1829), 152 BPM, key of E major. Strings galloping in machine-gun repeated notes, blazing trumpet fanfares, a shrieking piccolo, timpani and snare drum, and a percussion section of anvils, ratchets and a struck brake drum played in rhythm. A rapid-fire comic patter baritone, and a coloratura soprano who sings her verse at astonishing speed. Crisp diction, every word clear.
Hook: The song opens with the famous galloping trumpet fanfare, alone and dry, then the orchestra crashes in. In the chorus the whole choir shouts each "Nitro!" as a hard, clipped hit on the downbeat with an anvil strike, and the rest of the line tumbles out in the galloping rhythm. Each chorus is a little faster than the last, until the players are barely holding on. The soprano ends her verse on a ridiculously high held note, answered by a cymbal crash. The finale: four "Nitro!" hits, one beat of total silence, then one last enormous "NITRO!" with every instrument, cut off dead.
Avoid: slow grand-opera singing, long vowels, a soft or blurry orchestra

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

### smash-a-dor · Smash-a-dor · The Bay Opera Company
Batch: 1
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
And when you hear the metal crunch
Remember there's a medal for the last car still in one piece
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
The game mixes these with synthesised pieces of its own.

### neon-getaway · Neon Getaway · The Shoulder Pads
Batch: 1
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

### mullet-in-the-wind · Mullet in the Wind · Rick Strobe
Batch: 3
Style: 1980s pop-rock, 132 BPM, key of E major. Bright palm-muted electric guitars, synth pads, gated snare, cowbell, a talk-box guitar solo. Confident, cheesy male voice having the time of his life, with gang vocals on the "whoa-oh".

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

### dont-stop-at-the-roadblock · Don't Stop at the Roadblock · Stadium Hair
Batch: 3
Style: 1980s arena power-pop, 120 BPM, key of E major. A piano intro, big synths, stadium drums, a soaring guitar solo. High, heroic male tenor going for every high note, and a crowd singing along on the last chorus. Sung like the most inspirational song ever written. Key change up a step for the final chorus.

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
[Spoken, over soft piano] Somewhere tonight there's a kid with a dream, and a car with three good wheels. This one's for you.

[Guitar solo]

[Key change]
[Chorus]

## country · Gravel 97.3
Genre: country and blues

### weigh-station-sleeping · Weigh Station Sleeping · Dusty Kilometer
Genre: country and trucker songs
Batch: 1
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

### my-car-was-gone · My Car Was Gone · Howlin' Hubcap
Genre: slow, greasy electric blues
Batch: 1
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

### she-took-the-burro · She Took the Burro · Earl Gravelton
Genre: country and trucker songs
Batch: 1
Style: heartbroken honky-tonk country, 92 BPM, key of D major. A crying pedal steel, a fiddle, a tinkling honky-tonk piano, shuffle drums with a crisp snare. A twangy male tenor with a catch in his voice and a yodel break. A comic tearjerker, sung completely straight.
Hook: After each "She took the Burro" in the chorus the fiddle answers with a donkey's "hee-haw", a wide two-note slide up and down, and the pedal steel cries. The singer's voice breaks into a yodel on the word "Burro". The spoken bridge is over a lonely clip-clop of wood blocks and one held steel note, then the band crashes back in and the last chorus goes up a key. It ends on a big, sobbing steel slide and one last "hee-haw" from the fiddle.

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

### paint-and-plates · Paint and Plates · Slim Tailpipe
Genre: slow, greasy electric blues
Batch: 2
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

### my-old-ox · My Old Ox · The Furrow Brothers
Genre: country and trucker songs
Batch: 2
Style: gentle but crisp bluegrass-country waltz in 3/4 time, 88 BPM, key of C major. A rolling banjo picked bright and snappy, a mandolin chopping on beats two and three, fiddle, acoustic guitar, an upright bass slapped on beat one. Two male voices in warm, close harmony. A sincere love song to an old tractor.
Hook: The banjo plays a little putt-putt-putt figure like an old tractor engine idling. It opens the song and comes back after every chorus. "My Old Ox" is a big, simple two-voice line that falls to a low, rumbling bass note on "Ox". The mandolin solo is fast and dazzling. The last verse drops to the voices and one guitar, then the whole band comes in for a slow last chorus, and the banjo's engine figure sputters to a stop.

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

### helicopter-blues · Helicopter Blues · Big Mama Mudflap
Genre: slow, greasy electric blues
Batch: 2
Style: slow, heavy minor blues, 60 BPM, key of G minor. Slide guitar, Hammond organ, slow, hard-hitting drums, a horn section with stabs on the turnarounds. A female blues belter with a huge, rich voice.
Hook: The drums play a heavy, chopping pattern on the toms, like rotor blades, in the intro and under every "There's a helicopter followin' me". The horn section hits hard on the turnarounds. The singer holds "everywhere" on a huge, shouted high note. Before the slide guitar solo the band stops for one beat of silence, then the slide comes in with a scream. It ends on a final horn stab and a choked cymbal.

[Verse 1]
There's a helicopter followin' me everywhere I go
There's a helicopter followin' me, Lord, everywhere I go
I can't even buy my groceries, it's hoverin' over the store

[Verse 2]
I parked beneath an oak tree, 'cause my granny always said
I parked beneath an oak tree, 'cause my granny always said
"When the whirlybird is circlin', child, keep some leaves above your head"

[Verse 3]
Five bars of heat on me, and every one of them is mine
Five bars of heat on me, honey, every single one is mine
I just wanted some attention, now I'm on the news at nine

[Slide guitar solo]

[Verse 4]
If you see that searchlight comin' down your street
If you see that searchlight comin', sugar, down your street
Don't you wave, don't you call my name, just look down at your feet

## hiphop · Curbside 99.1
Genre: hip-hop and pop

### pop-the-shell · Pop the Shell · Barnaby
Source: ../brinelight/music/songs/pop-the-shell.mp3
Style: Southern rap: a crab flexes the glowing wares of his shell shop.

### it-went-dark-on-my-watch · It Went Dark on My Watch · Wren
Source: ../brinelight/music/songs/it-went-dark-on-my-watch.mp3
Style: Sincere boom-bap storytelling rap: a young lighthouse keeper whose lamp went out.

### ring-for-the-deep · Ring for the Deep · Two Old Bells
Source: ../brinelight/music/songs/ring-for-the-deep.mp3
Style: Hardcore trap: two sunken bells trade verses.

### lose-them-then-call-me · Lose Them (Then Call Me) · Kaycee Glitter
Genre: bright modern pop
Batch: 2
Style: bright, punchy modern pop, 120 BPM, key of A major. A bouncy synth bass, hard-hitting claps, snappy plucked synths, a huge chorus with stacked harmonies. A sweet, breathy female pop voice that turns bold and playful in the chorus.
Hook: "Lose them, then call me" is sung on a simple playground-chant melody, answered by a pitched-up vocal chop of "call me" and a two-note synth that rings like a phone. The pre-chorus strips down to her voice and a ticking pluck, then one beat of silence, and the chorus drops in with the bass. The bridge is whispered close to the microphone over claps alone. The last chorus goes up a key, with a gang of friends shouting "Call me!".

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

### no-gears · No Gears · The Volts
Genre: bright modern pop
Batch: 2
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

[Bridge]
[Male voice] I used to drive a Brawler, four gears and a growl
[Male voice] It drank a tank a day and made the neighbours howl
[Female voice] Now you're riding with me, silent through the night
[Both] And the only thing that's roaring is my heart tonight

[Chorus]
[Chorus]

### no-keys · No Keys · MC Ignition
Genre: hip-hop
Batch: 3
Style: boom-bap hip-hop, 92 BPM, key of C minor. A dusty piano loop, deep bass, crisp drums with vinyl crackle, turntable scratches on the chorus. A confident, playful male rapper with clear diction, and a sung chorus. Clean lyrics, no swearing.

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

### skeeter-summer · Skeeter Summer · Coco and the Cabanas
Genre: bright modern pop
Batch: 3
Style: sunny beach pop with tropical-house touches, 104 BPM, key of G major. Steel drums, ukulele, marimba, plucky bass, finger snaps. A bright, carefree female voice, with a group of friends singing the "oh-oh-oh". A summer holiday anthem.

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

### five-bars · Five Bars · Lil Respray
Genre: hip-hop
Batch: 3
Style: modern hip-hop with a trap beat, 140 BPM in a half-time feel, key of F minor. Rolling hi-hats, deep 808 bass, a dark synth pad, a two-note police-siren synth motif. A male rapper with a fast, witty flow and a catchy sung chorus with light auto-tune. Clean lyrics, no swearing.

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

### goat · G.O.A.T. · Young Spokes
Genre: hip-hop
Batch: 3
Style: upbeat old-school party hip-hop, 98 BPM, key of G major. A funky bassline, funk guitar, handclaps, a bicycle bell ringing on the beat. A cheerful, energetic male rapper with comic timing, and a crowd shouting the hook. Clean lyrics, no swearing.

[Hook]
I ride a Goat (G-O-A-T)
Greatest of all time on a mountain bike, that's me
I ride a Goat (G-O-A-T)
No gas, no plates, no license, I'm free
(ring ring)

[Verse 1]
They towed away my car, so I'm back to the basics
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
I stop at the red light, yeah, I'm law-abidin'
Till the light turns green and my calves start glidin'
I'm racin' a Firefly, I'm almost even
Then the hill comes up and I'm barely breathin'
Sprint till my legs give out, coast for a while
Arrive at the party with a sweat-soaked smile

[Bridge]
Ring ring, who's that? (It's the Goat!)
Ring ring, who's that? (It's the Goat!)

[Hook]

## fusion · Odd Meter 103.3
Genre: jazz fusion and smooth jazz
The game mixes these with synthesised pieces of its own.

### harbour-bells-at-dawn · Harbour Bells at Dawn · The Harbour Quartet
Source: ../brinelight/music/songs/harbour-bells-at-dawn.mp3
Style: Wordless, pastoral late-1980s group fusion.

### high-tide-departure · High Tide Departure · The Harbour Quartet
Source: ../brinelight/music/songs/high-tide-departure.mp3
Style: Instrumental early-1980s jazz fusion.

### smooth-ride · Smooth Ride · Lance Velour
Batch: 2
Style: smooth jazz with a jazz-fusion band, 84 BPM, key of D-flat major. Rhodes piano, fretless bass, soprano saxophone, soft drums with rimshots. A male crooner who half-sings and half-speaks in a very low, over-the-top seductive voice, completely serious. The spoken lines are spoken, not sung.
Hook: Each "Smooth ride, baby" is answered by a slinky three-note soprano saxophone lick and a rimshot crack. Under the spoken lines the band drops to almost nothing and the voice is close to the microphone. The saxophone solo is outrageously sultry, with long bends. On the last spoken line the band suddenly doubles its tempo into a frantic fusion chase for four bars, then stops on a single cymbal hit.

[Intro]
[Spoken] Hey there. Is this seat taken? ...No? Good. I'm taking the car, too.

[Verse 1]
Leather seats, and the windows down
Cruise control through a sleepin' town
I adjust my mirrors slow, like a man who's got all night
You look in the rear-view, baby, there's a patrol car with its lights

[Chorus]
Smooth ride, baby (smooth ride)
I signal every turn
Smooth ride, baby (so smooth)
Got a soft-close door, and a car I didn't earn

[Verse 2]
[Spoken] Baby, I want you to know something. The man who owns this car has excellent taste in music. And terrible locks.

[Soprano saxophone solo]

[Chorus]

[Outro]
[Spoken] Smooth. ...That's the police behind us, isn't it. ...Hold on to your drink.

## rock · Redline 105.9
Genre: rock and metal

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

### redline · Redline · Torque
Genre: rock and power ballads
Batch: shelved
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

### my-heart-is-a-scrapyard · My Heart Is a Scrapyard · Velvet Crowbar
Genre: rock and power ballads
Batch: shelved
Style: over-the-top 1980s-style rock power ballad, 72 BPM, key of D major with a key change up to E for the last chorus. It starts with gentle piano, then huge drums, a soaring distorted guitar solo and a choir. A male tenor with an enormous, emotional voice that hits very high notes. Ends quietly on piano.

[Verse 1]
I remember the night you drove away
In the car I worked two whole years to pay
You left me with a hubcap and a note that said goodbye
And a parking ticket on the windscreen, and I wondered why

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

[Outro, quiet piano]
My heart is a scrapyard...
[Spoken, whispered] ...open nine to five.

### born-to-be-mild · Born to Be Mild · The Indicators
Genre: rock and power ballads
Batch: shelved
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
