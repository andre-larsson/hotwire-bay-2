# Mission clarity and job selection

Proposed on 2026-12-28 · Built in 0.63.0, the same day · Hotwire Bay 2

A player opening a contact's board should be able to answer two questions at a glance. **What moves this district forward? Which job sounds fun?** Once they accept, the street and the mission card should agree on what to do next.

Keep the existing missions, payouts, difficulty, saves and freedom to take districts in any order. The board design below and sections 1–8, the improvements during and after a job, are what was built. “Today” in this text is the game before 0.63.0.

## What counts toward winning today

Winning the county requires holding **every district**. Each district has its own route to ownership. Players can skip the first-day tutorial and choose their own path. Following a lead gives directions and does not lock the player into that district.

| District | Required to claim it | What the player can choose |
| --- | --- | --- |
| Gang district | Reach 100% pull, complete the contact's big job, own the safehouse and win the takeover launched from the contact. | Any mix of local contact and payphone work can build pull. The safehouse can be bought early and adds 10 points of pull. The starter home is already yours. |
| Innovation Campus | Complete **No hands**, then **Press day**. | Finish in the taxi or get out by the cameras. Either ending claims the district. |
| Switchback League | Finish **The practice swap**, then win **The switchback crown**. | Any practice time qualifies. Bring a car or take the loaner. |
| Capital | Buy the **$12,000 deed**. | Earn the money anywhere. No particular job is required. The deed can be bought during another job. |
| Downtown Exchange | Complete **The Exchange run**. | Drive or escort the van. Downtown is available from the start. Holding more districts reduces pursuit. |

**No individual ordinary offer is mandatory.** In a gang district the pull target matters. Even a relaxed errand gives the usual pull and reputation for its difficulty. Payphones give 8 points. In the four special districts, reaching 100% pull can unlock a contact's big job, but that job is an optional bonus while the district remains unclaimed. It never replaces the district story or deed.

A contact can currently show three regular offers, a relaxed offer, a big job and a district story or deed together. Several carry the same “Take job” button. Two jobs can even use the same driving mechanic while only one is required. The board should explain the difference before the player starts reading descriptions.

## Choosing work · two sections

### District path

Show **one next step** at the top of the local contact's board. Use the existing district meter and a single prominent action. If the step is a job, name it and explain what finishing it unlocks. If it is a goal, explain how to meet it. Never imply that a particular errand is compulsory.

| Current state | Primary message | Action |
| --- | --- | --- |
| Gang district below 100% pull | “Build pull · 72% of 100%. Choose any local job. Reach 100% to unlock the big job.” | Show two side jobs directly below. |
| Big job available | “Complete [title] to win [contact]’s support.” | Start big job |
| Still need the safehouse | “Buy the safehouse · $2,400 short.” | Show paying jobs while short. Offer directions once affordable. |
| Ready to fight | “Take [district] · Two waves. Bring ammo.” | Launch takeover |
| Campus, League or Downtown | “[Mission title] · Required to claim [district].” | Start mission |
| Capital | “Buy the deed · $3,200 to go. Earn cash anywhere.” | Review deed when affordable |
| Already owned | “You run [district].” | Skip the path card and show side jobs. |

Use live names, prices, balances and wave counts. Skip completed steps, including an early safehouse purchase. A visit to another contact shows that district's next step without silently changing the player's chosen path. Keep “Follow lead” an explicit choice.

### Side jobs

Show **at most two choices on first view**, with “More jobs” opening the rest of the same board. When a named path mission is ready, show that mission first and collapse the list behind “Side jobs (4)” or the actual count. Keep the relaxed option easy to find in the first pair.

- Offer one relaxed job and one contrasting job when available. Prefer a different activity, then an offer that reaches the pull target, then higher pay. Keep the pair stable while browsing. Never reroll, remove or duplicate offers when expanding the list.
- Lead with the activity and the main difference a player will feel. Examples include “Walk or drive at your own pace”, “Beat the clock”, “Protect fragile cargo” and “Expect a chase”. Keep the relaxed description in plain text without bringing back the green badge.
- Show a requirement, approximate distance, cash and **actual benefit here**. Cap displayed pull at the remaining amount. Say “Unlocks the big job” when true. In special districts explain any bonus unlock as optional. Omit pull when it cannot increase. Keep reputation, trade bonuses and full flavour text in details.
- Put a special district's optional big job under Side jobs as “Contact bonus”. Label an ordinary race by its activity. The League championship belongs on the District path.
- Keep the first-day parcel, single payphone offer and dedicated race meet in their own flows. During another job, show the current objective and a clear way back. Preserve access to the deed. Keep abandoning separate from accepting work.

Illustrative board before reaching 100% pull, with sample names and payouts:

```text
MARCUS · SOUTHBANK

DISTRICT PATH                          72% pull
Build pull to unlock Marcus’s big job.
Any local job counts.

SIDE JOBS                              Choose one
Errand           Walk or drive at your own pace
0.5 km           $320 · +28% pull · Unlocks big job
[Take errand]

Getaway          Bring a car · Expect a chase
1.2 km           $850 · +28% pull · Unlocks big job
[Drive getaway]

[More jobs (2)]
```

On the next visit after either job, the big job takes the top spot. The other jobs are still available. Keep the contact's portrait and voice brief enough that the first action is visible on a phone.

## Playing and finishing a mission

### 1. Give the mission card a clear hierarchy

Use a small persistent title, a progress strip for known stages, a prominent verb and one contextual line. Reserve space for the timer or condition when relevant. Count meaningful steps, never internal state changes. Omit the total when it would spoil a twist or when the activity is open-ended.

```text
THE GETAWAY                         2 OF 4
━━━━━━━━━━━━━━━━━━━━──────────────────────
Wait for the crew
Stay in the car · 1 of 2 aboard
```

### 2. Make instructions respond to the player

Change the instruction when the required action changes. Use the same distance, speed, vehicle and boarding checks as the mission. Show the correct keyboard, controller or touch control when a press is needed. Avoid suggesting a button for an automatic pickup.

| Situation | What the player sees |
| --- | --- |
| En route | Drive to the pickup · 840 m |
| Approaching the passenger | Slow down and stop in the circle |
| Arrived on a bike | Bring a car for your passenger |
| Passenger walking over | Wait for your passenger |
| Passenger aboard | Drive to the hotel · 620 m |
| Left the required vehicle | Get back in the blue sedan |
| At the destination | Stop inside the yellow circle |

When the player needs to recover a vehicle, point back to it. Restore the original guidance on re-entry. Keep recovery instructions above secondary information such as a tip at risk.

### 3. Acknowledge completed steps without pausing

Give meaningful transitions a brief tick, a small card animation, a short sound and light controller feedback where enabled. For example, “✓ Crew aboard” gives way to “Lose the police”, then “✓ Police lost” to “Drive to the hideout”. The new objective is immediately readable. Avoid a popup, an extra press or repeated cues for each meter update.

### 4. Keep navigation focused on the job

Fade unrelated shops, activities, payphones and uncollected photos on the radar. Leave relevant services, threats and mission targets legible. Keep the full map available. Fold away Capital savings during demanding stages and defer unrelated messages until calm. Continue tracking the balance.

Suspend guidance to personal waypoints during a job, including stages with no destination such as boarding and evading police. Preserve the pin and resume it afterward. The road line, radar, map and sat-nav should agree. A chase with no destination should give escape advice.

### 5. Show the action on the street

Keep the cut-paper look and existing marker colours. Add silhouettes so colour alone never carries the instruction. Use a parking arrow for stopping, chevrons for driving through, footprints for continuing on foot, a parcel for collecting, a person for meeting, a crosshair for attacking and a shield for defending.

As the player approaches, show a short label such as “STOP HERE”, “DRIVE THROUGH”, “GET OUT” or “HOLD THIS AREA”. Label only the immediate target. Keep the road and the player visible.

### 6. Give each activity specific feedback

| Activity | Feedback |
| --- | --- |
| Getaway | Count the crew aboard, then switch to live escape guidance. |
| Heist | Show vault progress, mark the room boundary and explain when progress stalls. |
| Delivery | Show remaining distance and acknowledge fragile cargo damage immediately. |
| Car theft | Highlight the exact vehicle by colour and model. Switch clearly to the drop on entry. |
| Collections | Highlight one suggested envelope and count those left. Accept them in any order. |
| Gang takeover | Announce waves and distinguish the boss. If the boss falls first, name the remaining guards as the objective. |
| Escort | Show van health and separation. Warn when falling behind and direct the player back to a stranded van. |
| Police escape | Reuse the first day's live advice for being seen, leaving the search ring and staying hidden. Apply it whenever losing heat is required. |

### 7. Connect the payout to the next step

Show cash and reputation earned, animate the actual change in pull and name the next available action. For example, “Southbank · 72% → 100%” followed by “Return to Marcus for his big job”. Give a remaining amount when saving for a property. Promise “one more job” only when the available offers justify it.

After the payout, resume the chosen path when appropriate. Keep progress earned elsewhere separate from navigation. When the chosen district changes hands, offer the existing lead picker in a calm moment. Preserve the county win when the last district is taken.

### 8. Put the current briefing in Pause

Show title, contact and district, known completed steps, the current action, any already revealed next step, failure conditions and reward. Hide surprises and keep Resume easy to reach. Keep Abandon separate.

```text
THE GETAWAY · Marcus, Southbank
✓ Bring a car
✓ Pick up the crew
● Lose the police
○ Reach the hideout

Keep the getaway car intact.
$1,250 · 80 rep
```

## Delivery and checks

1. **Start at the board.** Derive the local next step from `takeoverState`, `nextStoryJob`, ownership and the wallet. Share that decision with the district lead and payout. Use the cached `boardOffers` and `bigOffer` in `src/12-jobs.js` and the story rules in `src/12-story.js`. Render the two sections in `src/14-ui.js`.
2. **Build 1–5 together.** Use the getaway and a relaxed fare as the first examples. Give the card, Pause and street marker the same current action. Keep personal navigation suspended in `stepGps` in `src/16-main.js`. Check the marker in `src/07-scene.js` and both map views.
3. **Finish 6–8.** Extend the feedback to the other activities, then check the full sequence from the board through retry, payout and the next lead.

Before shipping, verify these cases:

- A new player can identify what advances the district, compare two offers and find a relaxed job without opening every description. Check desktop, narrow portrait touch and controller navigation, including focus after “More jobs”.
- Exercise partial pull, capped pull, an early safehouse, an unaffordable purchase, a ready takeover and an owned district. Verify a special district's optional bonus never displaces its story. Test both Campus endings, buying the deed during a job and taking Downtown first.
- Set a waypoint, start a getaway, leave the car, return, escape and finish. Check that the route never points to the pin during the job, every step is acknowledged once and Pause agrees with the street. Retry and abandon separately.
- For implementation, run syntax checks and the repository's world, smoke, playthrough, soak, intro, retry, pad and campaign checks. Add coverage for the new board states and markerless stages. Verify the game still works from `file://`.
