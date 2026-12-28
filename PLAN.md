# Plan: things the radio sings about

Seven additions to the game, so that the songs on the radio are about things the county has. The list of songs that
wait for them is at the top of `gemini/radio/songs.md`.

State (2026-12-01): every item is built and on main (AGENTS.md has the notes on each). The sat-nav voice (7) went
in with the Drama 3 voices of Bay Talk once the user had heard them. It starts on in a new save.

They are in the order to build them, the small ones first. None depends on another.

Four more additions, 8 to 11, have nothing to do with the songs. They come after item 7.

Items 12 to 16, about missions and progress, come after those. The first playable district stories are listed under Missions and progress.

| # | Addition | Size | Makes true |
| --- | --- | --- | --- |
| 1 | A mullet in the wardrobe | small | Mullet in the Wind |
| 2 | A searchlight on the helicopter | small | Ride of the Sky Patrol, Helicopter Blues |
| 3 | Turn signals on the traffic | small to medium | Your Blinker's Still On |
| 4 | Car alarms | small to medium | The Car Alarm Aria, a line in No Keys |
| 5 | A toll booth with a seagull on it | medium | Take the Coast Road ("gull on the toll booth, eye on my fries") |
| 6 | An old lift bridge, stuck open | small to medium | Take the Coast Road ("bridge goes up for a little blue tug") |
| 7 | A sat-nav voice | medium | Recalculating (kept) |

## 1. A mullet in the wardrobe

A seventh hairstyle, `mullet`: short on top and at the sides, long at the back.

- `HAIRS` in `07-scene.js` gets the entry. `figure` draws it from above (the `tail` branch is the nearest
  shape: a short cap of hair and a flap behind the head that swings when the figure walks). `portrait` draws
  it from the front (hair to the shoulders behind the ears). The wardrobe panel gets its button.
- `pedLook` and `contactLook` pick from `HAIRS` by index, so a longer list gives every bystander and every
  contact a different haircut than they have today. Nothing is saved per person, so no save breaks, but the
  faces players know will change once. To avoid that, keep the mullet out of the picks for contacts and give
  it to bystanders by a separate, rare roll.
- Check: `tools/smoke.mjs` opens the wardrobe. Look at the portrait and at a figure on the street.

## 2. A searchlight on the helicopter

A bright disc on the ground under the helicopter that follows the player, and loses them under trees.

- Where: the helicopter is drawn in `07-scene.js` (`G.heli`), and the night pass a few lines further down
  cuts holes in the darkness with `glowSprite` and `coneSprite`. The searchlight is one more hole, about
  260 px across, plus a pale disc drawn over the scene so it also shows at dusk. By day it is not drawn.
- Aim: `stepHeli` in `09-ai.js` already knows whether the forest hides the player (`cover`) and keeps the
  last place it saw them (`hl.sx`, `hl.sy`). The light eases towards the player while it sees them, and
  sweeps in a slow figure of eight round the last seen place while it does not. That shows the rule "trees
  hide you from the helicopter" on the screen, which today is only a line in the guide.
- No change to how the helicopter plays. Only what is drawn.
- Check: `__hb` to force night and heat 4. `tools/smoke.mjs` already maxes the heat.

## 3. Turn signals on the traffic

A traffic car flashes amber on the side it will turn to, from before the junction until it has left it.
About one car in forty never switches it off.

- Where: `09-ai.js` picks the next road at each junction and sets `ai.turn` when the angle is sharp
  (`ai.turn = ax * t2.tx + ay * t2.ty < 0.8`). The side is the sign of the cross product of the same two
  directions: store it as `ai.blink` (-1, 0, 1) and clear it when the car is on the next road.
- Drawing: two small amber rectangles at the front and back corner of that side, in the vehicle drawing in
  `07-scene.js` next to the siren lights, on while `G.time * 1.5 % 1 < 0.5`. At night a small amber glow in
  the lights pass. Stateless apart from `ai.blink`.
- The stuck one: `ai.stuck` set when the car spawns (`startTraffic`), so its blinker stays on. That is the
  joke of the song, and a tape-style thing to notice.
- Not for the player's car, police in a chase, or boats. Bicycles: no.
- Check: `tools/soak.mjs` (traffic health) must be unchanged, since no behaviour changes.

## 4. Car alarms

A parked car of an expensive type wails and flashes for a few seconds when it is taken, and police who are
near enough to hear it come to look.

- Where: `enterVehicle` in `11-player.js`. The parked-car branch (`else if (!v.owned)`) calls
  `crime(0.3, 0.06)` today. For a type above a value line (Kestrel GT, Peregrine, Ridgeback, and their
  electric likes: decide from `VTYPES[..].value`) set `v.alarmT` to about 6 s.
- While `v.alarmT` runs: a two-tone alarm sound (a new `sfx` in `15-audio.js`, quieter with distance if the
  player gets out), head and tail lights flashing in the drawing and the night pass, and once, at the start,
  a larger `crime(...)` if a patrol car or an officer is within about 400 px. Driving off does not stop it:
  it runs out.
- Name clash: `10-people.js` already has a function `alarm(x, y, rad, team)` (it wakes a gang). Use another
  name, such as `carAlarm`.
- Calm start: `mixAt` keeps fast cars out of the starter village, so a new player does not meet an alarm on
  the first day. `tools/intro.mjs` must still pass.
- Bay Talk: the Lost and Found segment could say "the alarm went off, which is how I know" for such a car.
  That needs a new line in `talk/script.txt` and a render, so it is optional.
- After it is built, No Keys can have its line back ("I'm gone before the alarm even wonders why").
- Check: `tools/smoke.mjs`, `tools/intro.mjs`, and `tools/playthrough.mjs` (the Boost job takes parked cars:
  the alarm must not make it fail more often).

## 5. A toll booth with a seagull on it

A booth at the west end of the Bay Bridge, with a barrier arm across each direction and a seagull on its
roof.

- Where: the bridge is the edge marked `e.bay` in `04-roads.js` ("the bay bridge"). It exists only when both
  shores have a road, so not every county has one: count them with `tools/test-world.mjs` first. A county
  without the bridge gets no booth (or the booth goes on the largest river bridge: decide after the count).
- Placing: after everything else and from its own random stream, as `genEvents` does, so that a county's
  roads, sites and best times stay as they are.
- The arm: a breakable thing like the street lamps (`g.lamps`, `l.dead`). Traffic slows, the arm lifts, it
  drives on. The player has two ways through: stop at the booth for a second and pay a small toll (the arm
  lifts), or drive through it. Breaking it throws the arm, gives a "Toll dodger" style bonus, and counts as a
  small crime if the police see it. The arm is whole again the next morning.
- The seagull: sits on the roof, flies up when a fast car (`G.fast`) comes within about 150 px, circles once
  and lands again after 20 s. Stateless except for one timer. It is the first animal in the game.
- Names: `LAND_NAME` and Bay Talk's `SAY_WHERE` have "on the Bay Bridge" already, so the news needs nothing
  new unless the booth gets its own place name.
- Map: a small sign for it only if it turns out to matter for play.
- Check: `tools/test-world.mjs`, `tools/soak.mjs` (traffic must not queue at the arm), `tools/playthrough.mjs`
  (hauls and convoys cross the bridge).

## 6. An old lift bridge, stuck open

An old lift bridge that went up for a tug one day and never came down. Its two leaves stand open for good,
with a faded "Closed for repair" board, and a car that is fast enough can jump the gap.

It is always open, so nothing moves and nothing is timed: traffic never uses it, no job can be lost to it,
and nothing is saved. That takes away everything that made a working bridge hard.

- Where: on one of the stunt ramps. `05-world.js` already finds every place where a strip of water three to
  seven tiles wide can be cleared with a run-up, and puts up to 16 ramps there (`g.ramps`), some of them as a
  facing pair. The old bridge is one of these, dressed up: pick it by a fixed rule, with no random number, so
  the county and its ramps stay exactly as they are (a facing pair with a hard run-up first, else the ramp
  with the widest gap). It is not part of the road graph, so the route line and the traffic ignore it, as
  they ignore every ramp today.
- Drawing: in the ramp branch of `06-render.js`, for this one ramp: two short deck leaves tilted up over the
  water with a shadow, rusty railings, a stub of old road and a barrier with the board on each bank. At night,
  one red lamp that still blinks.
- The jump: unchanged. It is a ramp, so `stuntLanded` and the count of landed jumps work as they do. The
  banner for this one can say "Bridge jump".
- The tug: a little blue tug moored under the bridge, as scenery (no new vehicle type). It is why the bridge
  went up.
- Bay Talk: the traffic report can have a standing line ("the old bridge is still up"), which needs a line in
  `talk/script.txt` and a render. Optional.
- Check: `tools/test-world.mjs` (every seed should have a ramp that qualifies: count them first),
  `tools/smoke.mjs`, and `tools/events.mjs` only if the ramp code itself is touched.

An option that would make the toll booth as easy: put the booth here too, shut and empty at the foot of the
old bridge, with the seagull on its roof. Then it needs no barrier arm, no toll and no change to traffic.
It would be seen less than a booth on the Bay Bridge, which most players cross.

## 7. A sat-nav voice

A voice in the car that reads the route: "In two hundred metres, turn left", "Recalculating", "You have
arrived". It is the voice that opens the song Recalculating on Curbside.

It is possible, and most of what it needs is there:

- The route: `16-main.js` already works out a route to the nearest job marker or the waypoint every 0.7 s
  and keeps it in `G.gps.pts` (the line on the radar and the map). It is off in a boat, while swimming, near
  the goal, and in jobs marked `noGps`.
- The next turn: walk along `G.gps.pts` from the car and find the first place where the heading changes by
  more than about 40 degrees at a junction. The side is the sign of the cross product, and the distance is
  the length walked (10 px is 1 m).
- What it says: a turn is called twice, far ("in two hundred metres") and at the corner ("turn left"), each
  once per turn. "Recalculating" when the new route no longer starts along the old one, at most once in eight
  seconds, so a chase does not turn into a stream of it. "You have arrived" at a waypoint.
- The voice: recorded with Kokoro like Bay Talk, as whole sentences, so nothing is cut together (the pasted
  names were what sounded wrong on the talk station). The set is small and fixed: three distances and "now",
  times left, right, keep left, keep right and a U-turn, plus about ten single lines. `tools/talk.py` can
  render it as one more pack, loaded by a script tag the first time it speaks, so it works from `file://`.
  The song's intro was made with the Kokoro voice `bf_isabella`, which the talk station does not use: the
  game should use the same one.
- The jokes, from the song: after four "Recalculating" in a row, "I am only trying to help." When the car
  goes into the water, "You are in the sea. Please make a U-turn." At a goal reached across fields, "You have
  arrived. I don't know how."
- Sound: its own small speaker, not the radio's. The radio ducks under it, as the beds duck under the voices
  on Bay Talk.
- When: only in a car, only while a job marker or a waypoint is set. A switch in the pause menu
  ("Sat-nav voice"), saved in a new field in `newSave`. Whether it starts on or off is a choice to make after
  hearing it in play: a voice on every job could tire.
- Not in the first version: street names (they would need the station computer's browser voice), speed
  warnings, lane advice on the highway.
- Check: the smoke test must fail when a line of the pack is missing, as it does for the talk station
  (`talkMissing`). `tools/playthrough.mjs` for the jobs. The user listens to the lines before they are
  committed.

# Other additions

| # | Addition | Size | Why |
| --- | --- | --- | --- |
| 8 | Saltmere light, a lighthouse from Brinelight | small to medium | A nod to Brinelight, whose songs already play on the radio |
| 9 | Credits and a version history | small to medium | As Brinelight has them: who made what, and what changed |
| 10 | People walk round the player and the player's car | small | Today they walk into it and stay there |
| 11 | The route line in the right lane | small | Today it runs down the middle of the road |

## 8. Saltmere light, a lighthouse from Brinelight

A second lighthouse, built like the one in Brinelight, for players who know that game. To everyone else it is
a lighthouse on a rock.

The county already has one lighthouse, Lantern Point light (`05-world.js`, a 6 × 6 site on the coast, with the
regatta, a tape at its foot and a turning beam at night). The new one is built differently, so that the two do
not look alike.

- What Brinelight has (`../brinelight/WORLD.md`): the lighthouse stands on its own rock islet just off the end
  of a headland, with the keeper's cottage at its foot, and a spit of wet rock joins it to the shore. The
  keepers' stair is cut into the rock and goes down into the sea. When Wren goes under, she leaves her lantern
  lit on the last dry step, with the dog Bosun beside it. Lit, the lamp throws two beams on opposite sides.
- The scene: the tower and the cottage on the islet, a stair cut into its rock that goes under the water, a lit
  lantern on the last dry step, and a dog lying beside it, waiting. The dog lifts its head when the player
  comes near and does not follow (stateless, like the seagull of item 5). Nobody is home.
- At night: two beams on opposite sides of the lamp, where Lantern Point has one (the beam pass in
  `07-scene.js`, near line 312), and the lantern on the step glows in the lights pass.
- Where: a headland with water on three sides, far from Lantern Point and clear of every landmark course and
  its buoys. It is placed after `genEvents`, from its own random stream, so that the county's roads, sites,
  ramps, tapes, courses and best times stay as they are. The islet turns a few tiles of water to rock, so it
  must keep away from the regatta. On foot or by boat; the spit is too narrow for a car.
- Name: "Saltmere light", the name of Brinelight's town. The band on the radio that plays Brinelight's songs is
  already called Saltmere. Give it the site kind `lighthouse` so the map labels it and Bay Talk's "out by the
  lighthouse" fits it. It must be pushed to `g.sites` after Lantern Point, because the tapes and the regatta
  take the first site of that kind.
- Optional: a toast the first time the player walks onto the islet ("A lantern burns on the bottom step. The
  keeper has gone down."), saved in a new field in `newSave`. A bell-buoy off the islet that rocks and tolls
  now and then, for Brinelight's Tolling Buoy (a new `sfx`, quieter with distance).
- The tower's colours: take them from Brinelight's title picture.
- Another way, if a second lighthouse is one too many: put the stair, the lantern and the dog at the foot of
  Lantern Point light, on the side away from the regatta's dock. That needs no new site and no new place.
- Check: `tools/test-world.mjs` (first count the seeds that have a headland that qualifies), `tools/smoke.mjs`,
  `tools/events.mjs` and `tools/playthrough.mjs` (the regatta must be unchanged), `tools/soak.mjs` (boats).

## 9. Credits and a version history

A version number, a "What's new" list and a Credits page, as Brinelight has them (`../brinelight/js/version.js`
and `showChangelog`, `showCredits` and `versionIsNew` in its `js/ui.js`).

- The data: a new file `src/00-version.js` (with a script tag in `index.html`) holds the version number, the
  history, newest first, as `{ v, date, items }`, written for players, and the credits as sections
  `{ head, lines }`, where `[text](https://...)` is a link that opens in a new tab.
- The history so far: one entry for each of the 17 commits since 29 November, in plain words for players,
  numbered as Brinelight numbers them: a minor version (0.x.0) for new things, a patch (0.x.y) for fixes only.
  The work that is not committed yet is the next entry.
- Where it shows: at the foot of the title screen's start card, "v0.x.y · What's new" and "Credits", and the
  same two at the foot of the pause menu. A "New" pill on What's new when the version changed since the player
  last opened it. The last version seen is kept under its own `localStorage` key, outside the save, and a
  player with no save gets no pill (as `versionIsNew` does).
- How it shows: two panel kinds, `changelog` and `credits`, in `renderPanel` (`14-ui.js`), with a body that
  scrolls. On the title screen no game is running: check that `openPanel` and `closePanel` work there, or give
  the title its own card.
- What the Credits say (a draft; the user says who made what):
  - Made by: github.com/andre-larsson.
  - Made with: Claude Code (Anthropic) for the code, the drawing, the text, the musicbox scores, the Bay Talk
    script, and the words and prompts of the songs. Google Gemini for the recorded songs (Gemini wrote the
    words of some from a brief, and of Take the Coast Road from a loose prompt of the maker's).
  - Music: the scores are played in the browser by musicbox (a403.space/musicbox/), a fork of Scrimshaw
    Jukebox by Simon Willison, Apache License 2.0. Twelve songs come from Brinelight. The counts come from
    `TRACKS` and `SCORES`, so they stay true as songs come in.
  - Bay Talk: the hosts' and callers' voices are made with Kokoro (Apache License 2.0). The station computer is
    the browser's own speech voice.
  - Fonts: DM Serif Display and Outfit, from Google Fonts, SIL Open Font License.
  - More: the source code, the first game Hotwire Bay (a403.space/hotwire-bay/), Brinelight, and more games
    and tools at a403.space.
- The README gets a Credits section that says the same.
- A rule in `AGENTS.md`: every change a player can see bumps the version and adds an entry at the top of the
  history. The deploy workflow checks that the top entry has the version number, that the versions go down
  the list, and that every date is a real date.
- Check: `tools/smoke.mjs` opens both panels from the title screen and from the pause menu.

## 10. People walk round the player and the player's car

A person on foot whose way is blocked by the player, or by a car the player has driven, steps round it and goes
on.

What happens today (from the code):

- `pedMove` in `10-people.js` steps a person straight at a point, and `pushOut` keeps them out of buildings,
  rock and water. Nothing else steers them.
- A car pushes people out of its box in `vehiclesVsPeople` (`08-vehicles.js`), which runs after `stepPed`.
  `pedWander` does not see that push: it counts a person as stuck (`p.stuck`, a new heading after 0.8 s) only
  when `pushOut` hit a tile (`_po.hit`). So a car left across the pavement holds a walker against its side, legs
  moving, until the car goes or the walker is despawned. A person who flees runs into the same car, since the
  flee's jitter also waits for `_po.hit`.
- The player on foot has no body for people: they walk through the player.

The change:

- What is in the way: the player on foot and alive (a circle of `P.r`), and every car with `v.owned` that
  stands or rolls slowly (under about 30 px/s) and is not in the air (`v.z`), as a box from `v.a`, `t.len` and
  `t.wid`, as in `vehiclesVsPeople`. A faster car is left to `carComing` and the push. Make the list once a
  frame next to `G.fast` in `16-main.js` (`G.solid`, only those near the screen), so `pedMove` does not go
  through every vehicle for every person.
- The steer, in `pedMove`: look about 30 px ahead along the way to the goal. If that line crosses something in
  the list, grown by `p.r` and about 4 px, aim for the nearest corner of the grown box on one side (for the
  player, a point beside the circle) in place of the goal. When the line to the goal is clear again, go back
  to the goal. Choose the side once, the side nearer the goal (the sign of the cross product of the way to the
  goal and the way to the obstacle), and keep it in `p.side` until the person is past, so they do not swap
  sides from frame to frame.
- Not when the goal is the obstacle itself: a cop or a gang member who comes for the player, a brawler, and a
  fare or a crew who walk to the player's car to get in (`toCar`) go straight on as today. The test: the goal
  lies inside the grown box or circle.
- The safety net: a push by `vehiclesVsPeople` sets a flag that `pedWander` counts as a hit, as it counts a
  tile. If the way round is shut too (a car across a narrow pavement against a wall), the walker turns back
  after 0.8 s and does not press on.
- Pavements are one tile (40 px) wide and a car is 21 to 24 px wide, so the way round is often over the road.
  That is all right: `M_PED` lets people onto the road, and `pickWander` takes them back to the pavement at
  the next tile.
- Other cars: the same check works for every standing vehicle (parked cars, wrecks, police cars that have
  stopped). Start with the player and the player's cars, and widen it only if walkers are seen stuck on others.
- Check: a new step in `tools/smoke.mjs`: with `__hb`, park the player's car across a pavement, put a walker on
  each side heading past it and one walking at the player on foot, run a few seconds, and check that all three
  got past. Then `tools/playthrough.mjs` (fares and crews still get in), `tools/intro.mjs` and `tools/soak.mjs`.

## 11. The route line in the right lane

The yellow route line on the road follows the lane a car drives in, on the right of the road, and not the centre
line.

What happens today (from the code):

- `routePts` in `04-roads.js` builds the route from the centre lines of the edges (`spanPts`). `stepGps` in
  `16-main.js` keeps it in `G.gps.pts`, and `drawGps` in `07-scene.js` draws it on the road as a 9 px line. The
  radar and the big map in `14-ui.js` draw the same points.
- Traffic keeps to the right: `lanePoint` in `09-ai.js` puts the centre of lane 0 `0.5 * TILE` (20 px) to the
  right of the way it goes, and 0.4 of that (8 px) on a dirt road.

The change:

- In `routePts`, after each `spanPts` call, give the new points the offset of their edge (`o`: 20 px, or 8 px for
  `dirt`). The first point (the player) and the last (the goal) get 0, so the line still starts at the car and
  ends at the marker.
- `stepGps` also makes `G.gps.lane`: each point moved to the right of the way of travel by its `o`. The way at a
  point is the mean of the two segments that meet there, and the move is divided by the cosine of half the
  angle, so the two moved segments meet at a corner (cap it at about twice `o`, for hairpins). A right turn then
  cuts tight and a left turn goes wide, as a car in the lane drives.
- `drawGps` draws `G.gps.lane`. The radar and the big map keep `G.gps.pts`: there 20 px is 1 to 3 px.
- `G.gps.pts` does not change. The chase cars that use `routePts` (`09-ai.js`) and the sat-nav voice of item 7,
  which finds the turns in it, keep the centre line.
- An avenue or a highway has two lanes each way. The line takes lane 0, next to the centre line, and not the
  middle of the two lanes, which is on the dashed lane marking.
- Check: with `__hb`, set a waypoint across town and look at the line through a left turn, a right turn, a
  curved country road and a dirt road. `tools/smoke.mjs`.

# Missions and progress

See [Mission clarity and job selection](MISSION-PLAN.md) for the current progression rules and the changes to choosing, playing and finishing jobs, built in 0.63.0.

The way to win is not clear in play. The first day is the only guided part: after it the player gets one card
about the loop and is on their own. Items 12 to 16 give the game a clearer structure. The idea is not a long
tutorial followed by free play, but free play mixed with scripted missions that appear when the player reaches
a point where they are relevant, and meters that show how far the player has come.

| # | Addition | Size |
| --- | --- | --- |
| 12 | Story missions between the free play | large |
| 13 | What triggers each mission, and what it teaches | large, one mission at a time |
| 14 | A shorter, livelier first day | medium |
| 15 | Progress meters for the districts and the county | medium |
| 16 | Gang standing, as in GTA2 (open question) | meter: small. With consequences: large |

Suggested order: 15, 14, 12 with two or three missions of 13, the rest of 13, then 16.

### First playable district stories (0.39.0)

Each county now assigns the Campus, Capital and the League to three existing districts.
The Downtown Exchange is the hardest district (the final one until 2026-12-28, when the user asked for any order). The other districts keep their contact jobs and gang takeovers.

- The Campus offers a taxi rehearsal and a press demo. Delivering the cab or getting out for the photographers decides who runs dispatch.
- Capital sells the district for $12,000. Its deed tracks the wallet alongside another job. Buy it at any time to claim Capital, which counts toward winning the county.
- The League offers a loaner, a practice swap and a championship on district roads. The two legs use the same course in opposite directions and both splits count.
- Downtown offers the reserve run from the start, with more cars after you the less you hold. Bring the van to the Exchange or escort the champion driving it.
- After the first day or a reload, a lead appears in the HUD and on the radar. Manual waypoints, active jobs and retries take priority. Districts lets the player follow a different specialty.
- A car the player only borrowed (the demo taxi, the champion's cars, the reserve van) goes back to its owner when the job ends, however it ends. The player keeps a car they brought, the club's loaner and the cab on the fleet ending.
- A lead draws the route line and the radar mark, but the sat-nav voice stays quiet for it.
- Later work includes the shorter opening, additional faction takeovers and the wider milestone list below. The $12,000 price and championship pace still need player feedback. Measured on the ten seeds of the world check: a League leg is 190 to 290 m (3 to 6 gates, about 12 s), the taxi's press stop is 60 to 240 m from the cab and the depot 50 to 300 m past it, the reserve run is 160 m to 1.1 km, and the first lead (the Campus) is 0.9 to 2.1 km by road from home.

## 12. Story missions between the free play

A third kind of work beside the generated jobs and the landmark events: written missions, each played once, that
open when the player reaches a checkpoint.

What happens today (from the code):

- Jobs are generated (`QGEN`, `QRUN` in `12-jobs.js`). The only written one is `QRUN.intro`.
- A contact has a story of sorts: three lines by trust (`DKIND[...].story`) and one big job at 100% pull.
- One-time hints are toasts (`tip` in `14-ui.js`). They tell, and the player does not have to do anything.
- A takeover needs pull, the big job, the safehouse and a rank. The player learns this from the checklist in the
  contact's panel and from the last card of the first day.

The change:

- A list of missions, each with a trigger (a test on the save), a giver, a `QRUN` entry and a reward. Done
  missions are kept in a new save field.
- A mission whose trigger has fired waits until `G.quest` is empty and there is no heat. Then it announces
  itself: a payphone near the player rings, or the contact's panel shows it above the board, and the radar marks
  it. It is never forced on the player and it does not expire. One announcement at a time.
- Short. Two to five minutes, one new thing each, learned by doing it. At most one card at the start. The rest
  is said in the HUD lines (`q.obj`, `q.hud`).
- A "Next" line in the status panel (and the pause menu, if it fits) names the mission that waits, or the
  nearest thing to do towards a takeover.
- A save from before has to count the missions it is already past (from `S.rank`, `S.stats`, `S.districts`) as
  done, so that an experienced player gets no beginner missions.

## 13. What triggers each mission, and what it teaches

A first list. Names and stories are still to be written.

| Trigger | Teaches | Mission, in short | Reward |
| --- | --- | --- | --- |
| First rank up | Perks, what a rank unlocks | Run an errand that uses the newly unlocked kind of job | cash |
| First time at two lights of heat is over, or the first bust | Losing the police, trees against the helicopter, Paint & Plates | Take a hot car to the respray with the police looking for it | a free respray |
| First knock-out or bust | Clinic, armour, retry | Collect your things and settle up with whoever put you there | armour |
| First job paid after the first day | Safehouse, garage, keeping a car | Bring a car the contact lends you home and store it | the car |
| First visit to a chop shop | Selling cars, the hot car of the day | Fetch the model the yard wants, undamaged | bonus on the sale |
| First visit to a speed shop | Upgrades, nitro | Test a fitted car against a clock | one upgrade level |
| Trust reaches Regular (34% pull) | The contact's own trade, and that it pays more | The first job of that trade, with a scene around it | pull |
| First weapon owned | Aiming, switching weapons, cover | Clear a small crew off a contact's lot | ammo |
| Rank 3 | Boats, swimming, bridges | A night run across the bay | cash |
| Pull reaches 100% | Big jobs, and why the safehouse and rank matter | The contact lays out the takeover | discount on the safehouse |
| First district taken | The morning take, the district's perk, the next district | Defend the new turf once, then meet the contact of the next district | pull next door |
| Half the districts held | Police and gangs step up | A rival gang strikes back | perk point |
| All districts but one held | The finale | A longer last chain before downtown, or whichever is left | the win screen |

Landmark events, cab shifts, tapes and stunt jumps need no mission of their own: the first time the player comes
near one, a mission above can end there, or a Bay Talk line can point to it (new lines in `talk/script.txt`, a
render, and `talkMissing()` must pass). That part is optional.

## 14. A shorter, livelier first day

What happens today (from the code):

- Six steps (`INTRO_STEPS`, `introStage`, `introCard`): walk to the car, get in, drive to the contact, talk,
  deliver a parcel with one light of heat, go home and rest. Each step opens a card that stops the game until
  Got it. It cannot be failed. Most steps are walking or driving to a marker.

The change:

- Open with something happening. For example: the contact's driver has not turned up, a parcel is already late,
  and there is a car right there.
- Fewer cards. One for the controls at the start, one at the end. The other steps use the HUD card and the marks
  on the street. Walk and get in become one step.
- Something to react to on the way: a patrol that starts a real, short chase when the player has the parcel, or a
  rival car that tries to take it. Still no way to fail for good.
- A reason to go on: the contact reacts, and names the next thing to do in this district.
- Rest, the safehouse and the map can move to missions of item 13, where they have a use.
- It stays skippable and can be played again from the pause menu.

## 15. Progress meters for the districts and the county

What happens today (from the code):

- Pull is a percentage with a bar on the Districts tab and in the contact's panel. The other three parts of a
  takeover (big job, safehouse, rank) are text and a checklist.
- A "Now entering" sign names the district and its gang, or says "Your turf" (`stepHud` in `14-ui.js`).
- The Record tab counts districts, tapes, jumps and medals one by one. There is no figure for the whole game.

The change:

- A district meter that counts all four parts of the takeover, so that 100% pull no longer looks like done. A
  small version in the HUD for the district the player is in, and on the "Now entering" sign.
  Done in 0.47.0 for the contact's card and the Districts tab (`takeoverMeter`), with only the part you are on
  named. Not in the HUD or on the sign.
- The big map colours each district by how far it has come, with the held ones in the player's colour.
- A county figure, "Coast: 37%", on the status panel and the save's card on the title screen: mostly districts,
  then story missions, medals, tapes and jumps. The win stays what it is today (all districts), and 100% is for
  those who want everything.
- A banner at the points that matter: a district a step further, a quarter, half and three quarters of the county.

## 16. Gang standing, as in GTA2 (open question)

In GTA2 each gang has a respect meter in the HUD. Work for one gang raises its respect and costs respect with a
rival, and it decides who offers work and who shoots on sight.

What happens today (from the code):

- Each district has one gang and one contact. The contact is on the player's side of the story and the gang is
  who the district is taken from. Pull only goes up.
- Gang members stay calm unless the player attacks them, or they have an `aggro` range and there is a job or heat
  (`10-people.js`).

Two ways to do it:

- **A meter only.** Pull and the gang's anger shown as one two-sided meter per district. No change to how the
  game plays. Item 15 covers most of it.
- **Standing with consequences.** Every gang has a standing from hostile to friendly. A job against a gang, or
  fighting its members, lowers it. A job against its rival raises it. At low standing its members attack on
  sight and send cars in its streets. At high standing it leaves the player alone and offers its own jobs, which
  cost standing elsewhere. This needs rivals (each gang paired with a neighbour), a way back up (pay them off),
  and rules for the starter village, which stays calm.

To decide before building: which of the two, and whether a district can be taken from a gang the player is
friendly with.

## Checks for items 12 to 16

- New save fields go in `newSave`.
- A mission's `start` must be safe to run twice, for retry.
- `tools/playthrough.mjs` plays every new mission to the payout, `tools/retry.mjs` fails and retries each,
  `tools/intro.mjs` follows the new first day, and `tools/smoke.mjs` opens the changed panels.
- Load an older save and check that no mission it is past is offered.

## Not planned

- Speed traps and a phone in the car: both would change how the game plays. Their songs (Speed Trap Talking
  Blues, Call Me on My Car Phone) are rewritten instead.
- Traffic lights, parking meters, speed bumps, fuel, a ferry: the songs that needed them were rebuilt on
  things the game has (see the top of `gemini/radio/songs.md`).
