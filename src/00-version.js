'use strict';
// ---------------------------------------------------------------------------
// The version number, What's new and the Credits. Both open from the foot of the title card and of the pause
// menu (panel kinds `changelog` and `credits` in 14-ui.js).
//
// Every change a player can see bumps VERSION and adds an entry at the top of CHANGELOG, written for players:
// what they will notice, in plain words, with no file or function names. A minor version (0.x.0) is for anything
// new, a patch (0.x.y) for fixes only. Several changes merged on the same day can share one entry. The deploy
// checks the list with `node tools/version.mjs`: the top entry has VERSION, the versions go down, the dates are
// real dates.
// ---------------------------------------------------------------------------
const VERSION = '0.65.1';

// Newest first. `date` is the day it reached main (YYYY-MM-DD). [text](https://...) in an item is a link.
const CHANGELOG = [
  { v: '0.65.1', date: '2026-12-29', items: [
    'You can shoot from any vehicle with a pistol or an SMG, and now the game says so. Try it with your fists, a bat or a bigger gun in hand, and a message names the button that gets your pistol or SMG out. The controls list it too.'
  ] },
  { v: '0.65.0', date: '2026-12-28', items: [
    'Choose from 21 perks under Driver, Enforcer and Hustler. Keep every rank you already earned. New perks cost two to four points, from picking locks in one press to giving every ride a boost.',
    'Always Armed gives you a backup pistol. Even after a bust or with no ammo, you can get a shot off every second.',
    'Respec at a safehouse you own when you are off the job and clear of the police. Try a new build before committing. The first change is free, then $1,000.',
    'Earn extra points for gold medals and postcards, or buy up to three at your safehouse. Open Earn under Perks to see your progress.'
  ] },
  { v: '0.64.0', date: '2026-12-28', items: [
    'For a fight, your contact lends you a pistol and tops up your ammo and body armour. You use the loan first. Anything left goes back when the job ends.'
  ] },
  { v: '0.63.0', date: '2026-12-28', items: [
    'A contact’s board is easier to choose from. The one next step towards the district is on top, with its own button. Under it are two side jobs that differ, each with what it feels like, how far it is, what it pays and what it does for you there. More jobs shows the rest.',
    'The card at the top says which step of the job you are on and what to do right now, and it changes as you go: how far it is, when to slow down, how many of the crew are aboard. A finished step gets a tick.',
    'Get out of the car a job needs and the marker and the route lead back to it, with the seconds you have left. Get in again and the job goes on where it was.',
    'Signs over the markers on the street say what to do there: stop, drive through, get out, collect, attack or hold. The boss of a takeover wears a crown.',
    'During a job the route follows the job alone. Your own waypoint waits on the map and comes back afterwards. Places the job has no use for are faint on the radar, and messages that can wait do.',
    'A payout shows how your pull grew and what to do next.',
    'The pause menu shows the job you are on: what is done, what to do now, what comes after and what would spoil it.'
  ] },
  { v: '0.62.0', date: '2026-12-28', items: [
    'The ring the police search is twice as wide, so slipping out of it takes real driving. To make up for some of that, the lights go out sooner from three lights on, and being outside the ring helps more.',
    'The edge of the ring is a calmer line. It stays where it is and fades in and out, where it used to grow and its dashes crawled. The radar zooms out to show the ring.',
    'The police no longer show what they can see before you are wanted. They are still on the radar, and the wedges appear as soon as they are after you.'
  ] },
  { v: '0.61.1', date: '2026-12-28', items: [
    'A Hot parcel can no longer be delivered with the police behind you. Lose them first: only then do the marker, the route and the clock start. If they come after you again on the way, the clock waits until you have lost them.'
  ] },
  { v: '0.61.0', date: '2026-12-28', items: [
    'Getting away from the police is a little harder. An officer or a patrol car that half saw you, with the question mark over it, comes to look at the place. If you were standing still or on foot, a car creeps up, so there is time to step out of its sight.',
    'From two lights on they search a wider ring, faster, and the lights take a little longer to go out. Being outside the ring speeds that up less than it did.',
    'The button for a PS5 controller says Enable PS5 Controller Features, since the controller already works without it.'
  ] },
  { v: '0.60.1', date: '2026-12-28', items: [
    'The first day says plainly that the parcel is illegal and that the police come for you as soon as you take it. Losing them is a step of its own now, and the marker and the route to the drop show only once you have.',
  ] },
  { v: '0.60.0', date: '2026-12-28', items: [
    'The police know only what they have seen. Officers on foot no longer walk straight to where you hide, and new patrol cars go to the place where you were last seen.',
    'You can see what they see: every officer, patrol car and helicopter has a wedge or a ring on the street, cut short by walls. Being spotted takes a moment, and a question mark over the officer fills up as it happens. A quick look costs you a little time and no longer all of it.',
    'When they lose you they search a ring round that place, on the street, the radar and the map. The cars share it out between them. Get out of it and the lights fade faster, or lie low inside.',
    'From three lights on, roadblocks close the paved roads out of the ring. Dirt tracks and open ground stay open.',
    'They look for the car they saw you in, named under the lights. Change cars where nobody sees it, and they know you only from close by.',
    'Police are on the radar before you are wanted, with the way they look. A crime counts as seen only if one of them really sees it, though a shot or a car alarm can be heard.'
  ] },
  { v: '0.59.0', date: '2026-12-28', items: [
    'You choose your own path. The game offers a few districts to go for, the easiest first, and the one you follow stays your path until you hold it or pick another.',
    'Districts differ in difficulty now, from Easy to Very hard, in what their jobs ask and pay, the price of the safehouse and the size of the last fight. You can take them in any order, Downtown too, and no longer need a rank.',
    'Places and cars have a button each: F for the phone, contact or shop you are at, E for the car. A car parked at the door is no longer in the way, and you can use a garage or a payphone from the driver’s seat.',
    'Payphones and contacts ring when you come near, and whoever answers has a voice of their own, in no known language. With a PS5 controller they can come from its speaker.',
    'The sat-nav speaks from the car again, never from the controller. The road from the controller’s speaker is a little louder.',
    'Controllers vibrate a little when you brake hard, get in and start the engine, and very faintly over the joints of the road at speed.',
    'The yellow route starts on the road, with no line from your car across the grass.',
    'Damage stays in its place: cracks on the windscreen, dents and scratches on the body.'
  ] },
  { v: '0.58.1', date: '2026-12-28', items: [
    'The rival HQ is called Gang HQ now, on the map and in How to play. It is the base of the gang you take a district from.'
  ] },
  { v: '0.58.0', date: '2026-12-28', items: [
    'Walk or drive slowly up to a rival HQ and the game says which gang it belongs to and what your next step is to take it from them.',
    'The four story districts (the Campus, Capital, the League and Downtown) no longer show a rival HQ. There was never a gang to fight there.',
    'On a phone held upright, messages no longer slide under the Map and Pause buttons.'
  ] },
  { v: '0.57.0', date: '2026-12-28', items: [
    'The speaker of a PS5 controller has a volume of its own, for the sat-nav voice and the sounds: Pause, PS5 controller, Speaker volume. It shows once something plays from the controller.'
  ] },
  { v: '0.56.0', date: '2026-12-28', items: [
    'The lights of a PS5 controller do more. The five small ones fill up as a lock gives, and the bar flashes once when it opens. In a car the bar is dim with the key turned and comes up as the engine catches. On foot it turns a slow red as you get hurt.',
    'It glows bronze, silver or gold for a medal, and warm orange when you take a district. It turns golden when the sun is low and dims at night.',
    'Its speaker can play the small things in your hands: lock clicks, the car key, the camera and an empty gun. It can play the road as well: tyres, stones on a dirt road, wet tarmac, a skid and the handbrake. Switch it on under Pause, PS5 controller, Controller sounds. It needs a USB cable.'
  ] },
  { v: '0.55.0', date: '2026-12-28', items: [
    'PS5 controller: press a button on it at the title screen and a Connect button appears. It opens simple steps for Windows, Mac and Linux, with what works on each and what does not.',
    'The throttle trigger of a PS5 controller only ticks lightly as the gears change up. It used to buzz through every gear change.'
  ] },
  { v: '0.54.0', date: '2026-12-27', items: [
    'PS5 controller: connect it from the pause menu and the game uses more of it. The brake gets firmer the faster you drive, the throttle kicks as the gears change, and a gun has a trigger that gives way as it fires.',
    'Its light bar has the colour of your car and turns red and blue in a chase, and the five small lights show your heat.',
    'Its touchpad moves the pointer on the big map, and a press sets a waypoint. On the street, swipe it to the side for the radio station or your weapon. If you like, tilt the controller to steer.',
    'The sat-nav can speak from the controller, over a USB cable. All of this needs Chrome, Edge or Opera on a computer. On Linux the game shows a command to run once.'
  ] },
  { v: '0.53.0', date: '2026-12-27', items: [
    'The hints show the buttons of your controller as pictures: the PlayStation shapes and the Xbox letters in their colours, the shoulder buttons, the sticks and the d-pad.',
    'More controllers work on Linux: many that the browser does not know by name, such as an 8BitDo Ultimate 2C, are now read like an Xbox one.'
  ] },
  { v: '0.52.0', date: '2026-12-27', items: [
    'You can play with a controller: PlayStation, Xbox, Switch Pro and others that your browser knows. Press any button on it and the game changes over: the hints, the first day and the Controls tab name the buttons of the one in your hands. Touch the keyboard or the mouse and it changes back.',
    'The triggers are the throttle and the brake, and how far you press them counts. The left stick walks and steers, and the right stick aims.',
    'Every menu works with it too, from the title screen to the wardrobe. On the big map the right stick moves a pointer that sets a waypoint.',
    'The controller vibrates with crashes, shots, the starter motor, rough ground and slides, and ticks as you pick a lock. The pause menu has Off, Light and Full. It depends on your browser and your controller.'
  ] },
  { v: '0.51.0', date: '2026-12-25', items: [
    'If you are new here, the title screen tells you what the game has to offer: the dynamic radio, a new county every time, and a world cut from paper. Once you have a saved game, the card is gone.'
  ] },
  { v: '0.50.0', date: '2026-12-09', items: [
    'The radio on the title screen looks like a real car radio now: a brushed metal front, a display behind glass, a rounded knob and plastic buttons.',
    'It has an FM and AM button too. AM takes you straight to Bay Talk, and FM takes you back to the music station you were on.',
    'Buildings seen from the side no longer show the ground between their walls and their roof.'
  ] },
  { v: '0.49.0', date: '2026-12-09', items: [
    'The title screen has a car radio of its own now, beside the cards: a power knob, a lit display with the station and what it plays, a dial with a needle, and buttons to change station. It is on when you arrive and starts playing at your first click or tap. If you switch it off, it stays off next time.',
    'Bay Talk plays on the title screen too, with news about the county behind the cards, traffic, calls, requests, the long stories and the adverts. Mindful Miles and The Numbers wait for your game, since they are about your driving and your year. A long story you hear to the end there is not played to you again in your game.'
  ] },
  { v: '0.48.0', date: '2026-12-09', items: [
    'Jobs with no clock. Every contact now has one: an errand (walk it or drive it), an easy ride for a passenger in no hurry, or a car to deliver to its buyer. Nothing counts down and nobody comes after you. Get out on the way and the job waits for you. They pay less than the jobs against the clock, and build pull and reputation the same.'
  ] },
  { v: '0.47.0', date: '2026-12-09', items: [
    'A contact’s card tells you the one next step towards taking their district, with a bar of four parts below it: their trust, their big job, the safehouse and your rank. The part you are on is yellow. The full checklist is gone, and the takeover appears on the card when you can launch it.',
    'You can follow any district on the Districts tab now, not only the four with a story. The district you follow is first on the tab, with its next step, and the lead on the radar and the card at the top of the screen go there.',
    'The radar shows fewer payphones: those in the districts you are working in, the district you follow and the next ones out from home. The others still answer if you walk up to them.'
  ] },
  { v: '0.46.0', date: '2026-12-09', items: [
    'Postcards are photo spots now. Each place that has one has a tripod with an instant camera, and a camera on the radar and the big map shows where it is, even where you have not been yet. Go there, slow down and press F (PHOTO on a touch screen) to take the picture. You no longer need to stop with no job on and nobody after you. Only a race or a job against the clock keeps you from it.',
    'The picture comes out as an instant print and develops in front of you, then goes home as a postcard with its note. The Postcards tab keeps them as prints.',
    'The title card has a radio. Press play to hear the music stations while you choose a county, and use the arrows to change station. Bay Talk is not there, because it talks about your game. If you start a new game, your first car is on the station you were listening to.'
  ] },
  { v: '0.45.1', date: '2026-12-09', items: [
    'The first day and the guide name the colours you see: the route line and the marker you drive to are yellow, and stunt ramps are orange arrows on the radar. They still said pink.',
    'A driver you fought beside their car no longer follows you to the next car you take and waits at its door. They go back for their own car, and someone who only wanted a fight backs off. If you got dragged out of the second car, it was by that car\'s own driver, but it looked like the first one.',
  ] },
  { v: '0.45.0', date: '2026-12-06', items: [
    'Postcards. Nine places in the county have one: the two lighthouses, the toll booth, the old lift bridge, the speedway, the scrapyard, the airstrip, the Diggings and the city harbour. Stop at one for the first time, with no job on and nobody after you, and its card opens: a picture of the place and a note home.',
    'Your postcards are kept on a new Postcards tab in Map and status, with the day each was posted. It shows how many the county still has, and a county only has cards for the places it has. Drive straight through a place and its card goes to the rack unread, marked New.',
    'The pictures are paper models of the places in the game\'s colours, generated from descriptions of what the game has there.',
    'On a phone, Map and status fits the screen now: it was wider than a narrow one, and its tabs scroll sideways instead.'
  ] },
  { v: '0.44.0', date: '2026-12-05', items: [
    'The pause menu has two volumes: one for the sound effects and one for the radio, so you can turn the engine and the crashes down under the music, or the other way round. Neither changes the sat-nav voice.'
  ] },
  { v: '0.43.0', date: '2026-12-05', items: [
    'Rock stands up off the ground now: cliffs rise in layers of paper, with dark faces, lit edges and shadows at their feet, and the quarry is a pit with walls.',
    'Bridges stand over the water on piers, with the side of the deck showing and its shadow on the water below.',
    'A country bridge is as wide as its railings: the squares of deck round its curves are gone, and over the railing is the water.',
    'The old lift bridge has moved to a street the water cuts in two, away from the other bridges, and its leaves stand up off the water now, with their shadows below and the tug still stuck between them.'
  ] },
  { v: '0.42.0', date: '2026-12-04', items: [
    'Bay Talk has a new host. Kai Miles, an AI trained on podcasts, presents Mindful Miles, a guided meditation for drivers made from how you are driving right now. He notices your speed, the sirens, the rain, your dents and whose car it is, and you breathe together. Hal keeps his own segments.'
  ] },
  { v: '0.41.0', date: '2026-12-04', items: [
    'Once in a long while, at the end of an ad break, the announcer reads the small print: the station\'s script, its voices and its songs are made by AI.',
    'Hal explains "two wires and a smile" when it comes up: no keys, two wires under the dash, and a smile.',
    'Some of Bay Talk is rewritten: two station idents, the clinic and station adverts, a scrapyard story, the car-park call, a line of Shane\'s from Dune Buggy Tours, and the check Hal makes at the end of a call. The singer of Flat Tire Blues is called Bottlejack Barlow now.',
    'Before The Numbers or the car horoscope, Hal names the one that is really coming.'
  ] },
  { v: '0.40.1', date: '2026-12-04', items: [
    'The owner of a car you take may phone Bay Talk\'s Lost and Found about it, once, while you are still driving it. The call never came through before.',
    'Hal asks a caller whether they are a real person at the end of the call, not in the middle of it, and never a caller who is out of the house.',
    'The call from the newsreader who lost her job to Hal is gone.',
    'When Rosa laughs, the station computer has something new to say about it.'
  ] },
  { v: '0.40.0', date: '2026-12-04', items: [
    'Bay Talk mixes up its show. The segments come in a different order every time round, and so do the stories in the news, the reports in traffic and sports, and the calls on Lost and Found. Hal and Rosa\'s chats, each call, the requests and the serials still play in order, and an ad break still tells you what comes after it.'
  ] },
  { v: '0.39.1', date: '2026-12-04', items: [
    'Every song on Bay Talk\'s Request Line is played short now: after about eighty seconds Hal fades it down and talks over the end. One request in five used to play to the end.',
    'Recalculating on Curbside comes in straight after the sat-nav says "Please follow my instructions", with no pause between them.'
  ] },
  { v: '0.39.0', date: '2026-12-04', items: [
    'Drive a supposedly driverless cab for the Innovation Campus. On press day you can step out in front of the cameras or let the founder sell the demo.',
    'Buy the Free Enterprise Zone outright for $12,000. Your savings follow you from job to job. The Switchback League lends you a car or lets you bring your own. Swap with the champion at halfway and win on combined time.',
    'The radar offers a district lead after the first day and picks it up after a detour. The Downtown Exchange opens once every other district is yours. Bring the county reserve home to win.',
    'These four districts have no gang takeover any more. A save that was working towards one of them carries on with its story instead, and every other district is taken as before.'
  ] },
  { v: '0.38.0', date: '2026-12-03', items: [
    'The key has two positions. A car you get into with E stands with its engine off. Press X once and the key turns: the dial lights up and the radio comes on. Press X again and the starter runs. Holding W does both, one after the other. R in a car that is off turns the key too.',
    'The first day has a new step, Start the engine, and your Pip stands with its engine off until you do.',
    'An idling engine is a little louder again.',
    'The fountains, the street furniture, the lamps, the toll booth and the old lift bridge are paper like the ground they stand on: they have its grain now.',
    'Panels and cards have a calmer paper: shorter fibres at about half the strength, so the long streaks no longer lie across the text of the dark cards.',
  ] },
  { v: '0.37.0', date: '2026-12-02', items: [
    'Parked cars are locked. Press E again and again to pick the lock: it slips back if you stop, and a dearer car or a police car takes longer. Then you hotwire it, and the engine takes a moment to catch.',
    'Engines can be switched off and on with X, or with a click on the car dial, and one left standing still for half a minute goes off by itself. Press the throttle to start it again: petrol engines turn over on the starter, cough a puff of smoke and catch, and electric cars just chime.',
    'Engines are much quieter against the radio, most of all at idle.',
    'Owners want their cars back. A driver you throw out may pick themselves up and run after you, pull you out if you sit still and drive off in it, or start a fight. The owner of a parked car may come running while you pick its lock.',
    'Cars show their damage: scratches, bare primer, dents where they were hit, bullet holes, a cracked windscreen, a dead headlight, and at the end a bumper that hangs loose and scrapes sparks.',
    'Fountains, lamp posts, benches, bins and other street furniture stand up off the ground, with shadows that follow the sun. Fountains have running water.',
    'You walk under trees, as cars always have.',
    'People on foot step round lamp posts, benches and each other instead of walking into them and standing stuck.',
  ] },
  { v: '0.36.0', date: '2026-12-02', items: [
    'Swell 94.5, a new station between Patch Bay and Gravel: reggae, ska and Afrobeat, with nine songs about the county. Vans, buses, scooters, skiffs and jet skis tend to have it on.',
    'Nine new songs on Redline 105.9, all of them the county’s own, so it has eleven beside the rare ones from Brinelight.',
    'Six new callers ring Bay Talk: a truck driver, a florist, the owner of a guest house, a used-car salesman, a retired bus driver and a student. On the Request Line they ask for the new songs by name, and Hal introduces each one.',
    'A request on Bay Talk no longer plays the whole song: after about eighty seconds Hal fades it down and says what it was over the end of it. Now and then one still plays to its end.',
    'Bay Talk has quieter jingles between its talk segments: a glockenspiel opens the Request Line, a chime The Numbers and a celesta the car horoscope, in place of the full brass each time.',
  ] },
  { v: '0.35.0', date: '2026-12-02', items: [
    'Bridges have two levels. Swim in under one and you stay in the water, out of sight of the helicopter; boats pass under, and climbing out of a boat under a bridge puts you in the water, and nobody climbs from the water into a car on the deck. Whatever is under the deck is hidden by it, with its shadow showing.',
    'Swimmers look wet instead of see-through: the parts of you under the water take its colour.',
    'You stay the same size when you get on a jet ski, a motorbike or a bicycle, and the camera stays closer while you ride slowly. The jet ski is a little bigger.',
    'Traffic keeps to its side of the road through junctions instead of cutting the corner, stops in time for people crossing and never shoves through them, and drives round you, a parked car or a wreck standing in its lane.',
    'Fountains stop cars and people. Bins, hydrants, benches, cones, lamp posts and tree trunks stop people on foot; cars still knock the street furniture flying and pass under the trees.',
    'Signs on rooftops are sharp at any zoom.',
    'Menus and cards are cut from the same paper as the county, with its grain and scissor-cut edges, and cars, boats, trees and roofs have the paper grain too. The Paper grain setting covers all of it.',
    'The game asks less of your computer: the paper grain is printed once instead of every frame, the street is not drawn again behind a menu, and on a busy high-resolution screen the street is drawn a little softer when frames come too slowly.',
    'In the pause menu, Help has Controls and How to play. The guide goes back to the pause menu when you finish or skip it, and so do the controls.',
  ] },
  { v: '0.34.1', date: '2026-12-02', items: [
    'Paper grain stays on the ground as the camera moves and zooms.',
  ] },
  { v: '0.34.0', date: '2026-12-02', items: [
    'Paper grain has Off, Light and Full settings in the pause menu.',
    'The radio station, song title and vehicle condition are easier to read on desktop.',
  ] },
  { v: '0.33.0', date: '2026-12-02', items: [
    'The county is drawn in cut paper, with cobalt water, golden piers, folded roofs and slate roads. Follow the yellow route through towns, across the bay and up into the hills.',
    'The map, driving instruments and menus use the same paper colors.',
  ] },
  { v: '0.32.0', date: '2026-12-02', items: [
    'More long shows on Bay Talk: the rest of Bay Talk Theatre’s detective serial, Two Wires and a Smile (Rosa’s true crime podcast, in five parts), two more of Hal and Rosa at length, and Bay Talk Meets with six more people of the county.',
    'Twelve new callers ring Bay Talk. On the Request Line two different callers ask for each song, each in their own words, and most of the stories on Lost and Found can come from either of two callers.',
    'Hal knows Definitely Human is his own song, with Rosa, and is a little too pleased when somebody asks for it.',
  ] },
  { v: '0.31.0', date: '2026-12-01', items: [
    'Patch Bay 92.1, a new station, plays all the pieces your browser synthesises as it goes: the synthwave that was on Neon, Fugue in Five Lights from Overture and the two odd-meter pieces from Odd Meter.',
    'Twenty-five new songs: four on Overture 87.7, seven on Neon 88.1, five on Curbside 99.1, seven on Odd Meter 103.3 and two on Redline 105.9. Among them Ode to Joyride, a hymn to borrowing cars, and Definitely Human, sung by Bay Talk’s own Hal and Rosa.',
    'Brinelight’s songs are now rare bonus songs, about one song in twenty on the stations that have them, so you hear the county’s own.',
  ] },
  { v: '0.30.0', date: '2026-12-01', items: [
    'Swimming has alternating strokes, a flutter kick and ripples that trail behind you. Stop moving to tread water.',
    'Payphones have their own control. Walk up and press F, or tap ANSWER on a touch screen.',
  ] },
  { v: '0.29.0', date: '2026-12-01', items: [
    'Bay Talk has long-form shows now, two or three minutes each, one each time round: Bay Talk Theatre, a detective serial the station computer wrote and Hal and Rosa perform (badly), Bay Talk Meets, where Hal talks to a listener, and Hal and Rosa with time to talk. Breaking news still cuts in, and the show picks up where it left off.',
  ] },
  { v: '0.28.0', date: '2026-12-01', items: [
    'Callers on Bay Talk’s Request Line ask for songs by name now: a title, anything by an artist, or “that song from Brinelight where…”. Hal plays what they asked for.',
  ] },
  { v: '0.27.0', date: '2026-12-01', items: [
    'A tidier pause menu: what to do on one side, the settings on the other, each setting showing all its choices.',
    'The car radio plays on while the game is paused, or while you are in another tab. Getting out of the car still switches it off.',
    'At the end of the first day you are asked whether to keep the sat-nav voice.',
    'The sat-nav no longer tells you to turn where the road only bends.',
    'In a browser whose only voice is the robotic eSpeak (Firefox and Chrome on Linux), Bay Talk’s hosts read the names themselves instead of the station computer.',
  ] },
  { v: '0.26.1', date: '2026-12-01', items: [
    'The game is louder: everything was about four times too quiet next to other things on your computer. Loud moments, a boom over the radio and a siren, no longer clip.',
    'In Firefox on Linux, Bay Talk’s station computer no longer shouts over the hosts, and it reads in its plain voice instead of whichever odd voice it happened to pick.',
  ] },
  { v: '0.26.0', date: '2026-12-01', items: [
    'Bay Talk has new voices. Hal, Rosa, the callers and the adverts were recorded again, with more feeling: the callers sigh, panic and grumble, Hal and Rosa try a little too hard to sound human, and the jokes land on the right word.',
    'A sat-nav in the car reads the route to your job or your waypoint: the next turn, a U-turn, which side your destination is on, and that you have arrived. It recalculates when you miss a turn, and it has opinions about the sea. The radio turns down while it speaks. Switch it off in the pause menu.',
    'Lost and Found knows when a stolen car’s alarm went off, and Rosa keeps an eye on the old lift bridge in the traffic report.',
  ] },
  { v: '0.25.0', date: '2026-12-01', items: [
    'Saltmere light, a second lighthouse, built like the one in Brinelight: a tower and the keeper’s cottage on a rock islet off a headland, reached on foot or by boat over a spit of wet rock. The keepers’ stair goes down into the sea. A lantern burns on the last dry step, and a dog waits beside it. Nobody is home.',
    'At night its lamp throws two beams. A bell-buoy rocks off the islet and tolls on the swell.',
  ] },
  { v: '0.24.0', date: '2026-12-01', items: [
    'A toll booth at the west end of the Bay Bridge, with a barrier arm across each side of the road and a seagull on its roof. Stop beside it for a second to pay $10 and the arm lifts. Or drive through it: the arm goes flying, you get a Toll dodger bonus, and police close by take an interest. The arm is mended by morning.',
    'The seagull flies up when a fast car comes near, circles over the water and lands again. Traffic slows for the booth and the arm lifts for it. A county without the bridge has its booth on its longest river bridge, if it has one long enough.',
  ] },
  { v: '0.23.0', date: '2026-12-01', items: [
    'What’s new and Credits, at the foot of the title card and of the pause menu. What’s new is this list: every version of the game, newest first, marked New when the game has changed since you last read it. Credits says who and what made the game.',
  ] },
  { v: '0.22.0', date: '2026-12-01', items: [
    'An old lift bridge, stuck open. In every county one stunt jump is a lift bridge that went up for a tug and never came down: two raised leaves, a barrier pushed aside, “Closed for repair” boards, and the little blue tug it went up for. Its red lamp still blinks at night. Clear the gap for a Bridge jump.',
  ] },
  { v: '0.21.0', date: '2026-12-01', items: [
    'People on foot step round you, and round a car you have driven while it stands or creeps along. Before, they walked into it and stayed there. When a car blocks the whole way, they turn back.',
  ] },
  { v: '0.20.0', date: '2026-12-01', items: [
    'The route line on the road runs in your lane, on the right, instead of down the middle. On the map and the radar it still follows the middle of the road.',
  ] },
  { v: '0.19.0', date: '2026-12-01', items: [
    'Traffic signals its turns. A car blinks on the side it turns to, from shortly before the junction until it is on the next road. One driver in forty never switches the blinker off. Bicycles do not signal.',
  ] },
  { v: '0.18.0', date: '2026-12-01', items: [
    'The police helicopter has a searchlight, at night and at dusk and dawn. It follows you while the crew can see you. When trees hide you, it sweeps a figure of eight round the place where it lost you.',
  ] },
  { v: '0.17.0', date: '2026-12-01', items: [
    'Car alarms. A parked car worth stealing wails and blinks all four indicators for six seconds when you take it, whether you drive off or not. Police close by notice at once. Cars around the village you start in have no alarm.',
  ] },
  { v: '0.16.0', date: '2026-12-01', items: [
    'A mullet in the wardrobe: short on top, long at the back. One bystander in thirty wears one. Contacts keep the faces you know.',
  ] },
  { v: '0.15.0', date: '2026-11-30', items: [
    'Bay Talk 1090 AM takes over from RoboTalk. Its hosts, Hal and Rosa, are artificial and say so. The station computer reads the names, cars, places and numbers in your browser’s own voice, and the callers are the only humans.',
    'The show goes round the news, adverts, traffic and weather, Hal and Rosa, Lost and Found, the Request Line, sports, and The Numbers or the car horoscope, with jingles and stings between them.',
    'It talks about what you do. A police chase breaks into the show with your car and where you are, and your races, medals, heists and takeovers make the news. The Request Line plays songs from the other stations.',
    'Sixteen new songs. Overture 87.7 and Gravel 97.3 come on the air, and Neon, Curbside and Odd Meter get new songs too. Overture also plays Fugue in Five Lights, a police chase as a fugue, on mallets.',
  ] },
  { v: '0.14.0', date: '2026-11-30', items: [
    'Odd Meter 103.3 plays two new pieces by Torque Theory: Rush Hour in Seven, in 7/4, and Gear Ratio, in 5/4.',
    'Fixed: after you started a new game, a station could go on with the song it had on before, at the wrong point, instead of its next piece.',
  ] },
  { v: '0.13.0', date: '2026-11-30', items: [
    'Neon 88.1 plays five new pieces in place of its old loops: Neon Mile, Chrome Exit and Low Tide, and two from Brinelight, Harpoon Charge and Break the Bronze.',
    'The talk station is now RoboTalk 1090 AM, where every voice is a computer.',
  ] },
  { v: '0.12.0', date: '2026-11-30', items: [
    'Twelve songs from Brinelight come on the air: rap on Curbside 99.1, jazz fusion on Odd Meter 103.3 and sea metal on Redline 105.9.',
  ] },
  { v: '0.11.0', date: '2026-11-30', items: [
    'The radio has seven stations. Each plays its pieces one after another, whether you listen or not, so you tune in partway through, and a note names each piece as it starts.',
    'Neon 88.1 plays synthesised electronic music. Bay Talk 1090 AM reads the county’s news, takes calls about stolen cars and runs adverts, in your browser’s own voices. The other stations come on the air as their songs are made.',
  ] },
  { v: '0.10.0', date: '2026-11-30', items: [
    'Every vehicle has its own radio station on, picked by its kind: the cab has its favourite, a sports car another. A car keeps its station, in the garage too.',
  ] },
  { v: '0.9.1', date: '2026-11-30', items: [
    'The card that opens a new game shows your own face, not the contact’s, so it changes when you come back from the wardrobe.',
  ] },
  { v: '0.9.0', date: '2026-11-30', items: [
    'The first day: each step opens a card that says what to do and why, with the keys it needs, and waits for Got it or Skip the first day. After the payout, a last card sends you on your way.',
  ] },
  { v: '0.8.0', date: '2026-11-30', items: [
    'The city has a name, picked by the seed from sixteen. It is on the map and at the city limits.',
    'Towns are no longer plain rectangles. One or two corners of each are left open to the country, and the map draws every district with its notches.',
    'On the map, the district lines lie under the fog.',
    'Sturdier landmark sites: no rock beside the runway or round the scrapyard where the derby is fought, and the regatta starts and ends at a buoy in open water.',
  ] },
  { v: '0.7.0', date: '2026-11-30', items: [
    'Fog on the map. The big map and the radar are faded where you have not been, with no places marked. Going there clears it, and your save keeps what you have seen.',
    'A calm start: no fast cars or motorbikes park or drive in the village you start in, or on the country roads near it.',
    'The Wasp sport bike is slower and pulls a little less hard.',
  ] },
  { v: '0.6.2', date: '2026-11-30', items: [
    'Bicycles are slower: a lower top speed, a gentler start, and less of a burst when you sprint.',
  ] },
  { v: '0.6.1', date: '2026-11-30', items: [
    'On foot, turning from backing away to walking on, or breaking into a sprint, gathers speed over half a second instead of jumping to it.',
  ] },
  { v: '0.6.0', date: '2026-11-30', items: [
    'A dial in the car box, like the one behind a steering wheel: a needle over a speed scale that fits the vehicle, a rev band with a red zone, the gear on the centre cap and the speed in figures.',
    'Zoom with the mouse wheel, with - and +, or with a two-finger pinch. The pause menu has three settings. The wheel no longer changes weapon: Q and 1 to 8 do.',
    'People in the way of a fast car dive clear, lie flat for a moment and run. Not all of them see it coming.',
    'On foot, backing away is slower than walking forward, and you cannot sprint backwards.',
    'Fewer police on patrol. Backup comes more slowly, and the two highest heat levels send one car fewer.',
    'Cars take twice as long to reach their top speed and brake a quarter less hard. Road jobs give 12% more time to make up for it, ramps throw a little harder, and the rally and runway have new medal times.',
  ] },
  { v: '0.5.0', date: '2026-11-30', items: [
    'Your own character. Choose a build, skin, hair, headwear, top, trousers and shoes in a wardrobe with a portrait. It is free to change, from the opening card, the pause menu or a safehouse. Everybody in the county is drawn the same way. On foot, the camera comes in close while things are calm.',
    'Every contact has a face, drawn from the seed and dressed for the district, and it warms to you as trust grows. The wardrobe has beards and glasses too.',
    'Weather and light. Showers come and go, with rain on the screen, puddles on the road and less grip until it dries. Dawn and dusk are warm, with a low sun. At night, lamps, headlights and tail lights glow, and brake lights flare.',
    'A card for every job: who it is for, what it is called, the first thing to do and what it pays. It goes after three seconds, or at once on any key or tap.',
  ] },
  { v: '0.4.0', date: '2026-11-29', items: [
    'A guided first day. A new game opens on a card that offers a first job in six steps. You can skip it, and play it again from the pause menu.',
    'A job that fails can be tried again from its checkpoint, with the car, health and ammo you had there.',
    'The station name in the car box is a button that changes the station, and the pause menu has one too.',
    'Bystanders carry no cash, and nobody who is run over drops any.',
    'Fixed: the tabs of the status panel were squashed when one had a long name, and some car colours had the wrong name.',
  ] },
  { v: '0.3.0', date: '2026-11-29', items: [
    'A new look. The county is drawn as an illustrated road atlas: pale roads, pastel towns, lavender and sunflower fields, and an ink line round every car, roof and tree. The interface is printed paper cards. At night a blue cast lies over the county.',
    'The car box names your vehicle and shows its speed, revs and gear, its condition and its nitro. Text is larger on a computer screen.',
    'Petrol cars and motorbikes change gear by themselves. Electric vehicles have no gears and pull hardest from a standstill.',
    'Nine new vehicles, 30 in all: three electric cars (the Firefly, the Eel and the Manta), three motorbikes (the Longhorn, the Hornet and the Gnat), the Moth electric scooter, and two bicycles (the Roadster and the Goat) that sprint on your legs.',
  ] },
  { v: '0.2.0', date: '2026-11-29', items: [
    'Contacts have a trade that fits their district, and pay extra for it as trust grows. At full pull a contact offers one big job, and pulling it off opens the takeover.',
    'Each kind of district you hold gives a standing bonus: more garage bays, a chop shop that takes more cars, cheaper shops, less heat, a harbour patrol that stays in port, and more.',
    'Four landmark events, each with bronze, silver and gold: a runway dash at the airstrip, a rally out of the quarry, a regatta off the lighthouse and a derby in the scrapyard.',
    'Fixed: resting, or waking up in a clinic, paid the whole morning take each time. The take now pays for time spent on the street.',
  ] },
  { v: '0.1.0', date: '2026-11-29', items: [
    'The first version. A whole county, about nine times the size of the first game’s island: a city on a bay, four towns, highways, back roads and dirt tracks, farms, forest, a quarry, an airstrip, a speedway and open water. Every seed builds a different county.',
    'There are 21 vehicles, among them a motorbike, a dune buggy, a bus, a tractor and four kinds of boat. You can swim, for a while.',
    'Sixteen stunt ramps, and a style chain for drifts, near misses, jumps and flat-out runs. A garage for eight cars, a speed shop and a car dealer.',
    'Seven new kinds of work: street races, a five-lap circuit at the speedway, smuggling runs by boat, long hauls between towns, convoy ambushes, a heist and cab shifts.',
    'Harder police: Interceptors on the highways, roadblocks, harbour patrol boats and a helicopter, which trees hide you from. Street lamps, hydrants, bins and benches to knock flying, 40 hidden tapes, and three synthesised radio stations.',
  ] },
];

// Credits, in sections. [text](https://...) is a link, which opens in a new tab, so following one never leaves a
// game. {songs}, {scores}, {gemini} and {brinelight} are counted from the radio's lists (TRACKS, SCORES) when the
// page opens (creditText), so they stay true as songs come and go.
const CREDITS = [
  { head: 'Made by', lines: [
    '[github.com/andre-larsson](https://github.com/andre-larsson)',
  ] },
  { head: 'Made with', lines: [
    'Claude Code (Anthropic): the code, the drawing, the text, the musicbox scores, the Bay Talk script, and the words and prompts of the songs. The words of Remember the Eye, one of Brinelight’s songs, are the maker’s.',
    'Google Gemini: the recorded songs, from those words and prompts. Gemini wrote the words of a few of them itself, from a brief, and those of Take the Coast Road from a loose prompt of the maker’s.',
    'OpenAI Codex: the pictures on the postcards, made with its image generation from descriptions of the places.',
  ] },
  { head: 'Music', lines: [
    'The radio plays {songs} recorded songs and {scores} pieces. Of the songs, {gemini} were made for this game and {brinelight} come from [Brinelight](https://a403.space/brinelight/), the maker’s other game.',
    'The pieces and Bay Talk’s jingles are scores, played in your browser by [musicbox](https://a403.space/musicbox/), a fork of [Scrimshaw Jukebox](https://tools.simonwillison.net/scrimshaw-jukebox) by Simon Willison. Apache License 2.0.',
  ] },
  { head: 'Bay Talk', lines: [
    'Built with Fish Audio: the voices of the hosts, the callers and the adverts are made with [Fish Audio](https://fish.audio/) Drama 3, under the Fish Audio Community License. Every voice is synthetic: none is cloned from a real person.',
    'The sat-nav, and the hosts in a browser that cannot speak English, are made with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M), Apache License 2.0.',
    'The station computer is your browser’s own speech voice.',
  ] },
  { head: 'Fonts', lines: [
    '[DM Serif Display](https://fonts.google.com/specimen/DM+Serif+Display) and [Outfit](https://fonts.google.com/specimen/Outfit), from Google Fonts, under the [SIL Open Font License](https://openfontlicense.org/).',
  ] },
  { head: 'More', lines: [
    'Source code: [github.com/andre-larsson/hotwire-bay-2](https://github.com/andre-larsson/hotwire-bay-2)',
    'The first game: [Hotwire Bay](https://a403.space/hotwire-bay/)',
    'Also by the maker: [Brinelight](https://a403.space/brinelight/), a roguelike deckbuilder',
    'More games and tools: [a403.space](https://a403.space/)',
  ] },
];

// The radio's songs that come from Brinelight: those with `Source: ../brinelight/...` in gemini/radio/songs.md.
// tools/version.mjs checks that the two lists agree.
const FROM_BRINELIGHT = ['pop-the-shell', 'it-went-dark-on-my-watch', 'ring-for-the-deep', 'harbour-bells-at-dawn', 'high-tide-departure',
  'king-of-the-herrings', 'ring-it-once-again', 'the-gardener', 'nobody-in-the-dress', 'remember-the-eye', 'down-on-the-chain', 'the-toll-of-the-sunken-stair'];

// A line of the credits with its counts filled in. TRACKS and SCORES load after this file, so it runs only when
// the page opens.
function creditText(line) {
  const songs = typeof TRACKS === 'undefined' ? [] : TRACKS, scores = typeof SCORES === 'undefined' ? [] : SCORES;
  const brine = songs.filter(t => FROM_BRINELIGHT.includes(t.id)).length;
  const n = { songs: songs.length, scores: scores.length, brinelight: brine, gemini: songs.length - brine };
  return line.replace(/\{(\w+)\}/g, (m, k) => (k in n ? String(n[k]) : m));
}
