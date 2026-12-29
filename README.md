# Brakes Optional

A ragdoll crash game for the browser. Put Buckle, the crash-test volunteer, on one of fifteen rides, from a shopping cart and a space hopper to a bumper car, an explosive portable toilet, a garden chair on party balloons, a hang glider, an ejector seat, a rocket sled, or straight out of a human cannon. Then build an obstacle course of crates, walls, TNT and wrecking balls and send it.

There are fifteen maps: Grand Stairs, Mega Ramp, Quarry Cliffs, Rush Hour, the Bowling Alley, Construction Site, Ski Jump, Pinball Table, Giant Kitchen, Broken Coaster, the airport of Baggage Claim, the low-gravity Moon Base, the Condemned House with floors that give way, the conveyor belts and stamping presses of Quality Control, and the Skyscraper.

A daily challenge lends you a map and a ride for the day and sets a damage target. Beating it on days in a row pays more.

Every hit hurts, and every hurt pays:

- Damage is scored per body part.
- Big hits break bones.
- Coins come from the total damage.
- The worst hit of every run is photographed at ground level and clipped to the damage claim as Exhibit A. Click it for the replay, or **Save this claim** to keep the whole form as a picture.
- Coins unlock new maps, vehicles and props, plus upgrades for launch power, prop slots and payouts.
- Pricier maps pay more coins for the same damage, up to ten times as much.
- Long air time and whole flips pay a bonus.
- **Challenge a friend** on the results screen copies a link to your exact course, with your damage as the score to beat. The course travels in the link itself.
- The incident log on the Stats page lists twenty odd ways to get hurt. Each pays a bonus the first time.
- Career milestones on the Stats page pay out as the totals climb.
- Once Buckle is off the ride, **Airbag!** (`Space` again) fires them back into the air. Upgrades add up to three more per run.
- A bullseye is painted near where Buckle landed last time. Steer them onto it for a bonus and it moves somewhere new. Hits in a row pay more.
- Four or more hits in quick succession make a pile-up, which pays more the longer it gets.
- A driving licence ranks up with career damage and hands over coins, props and outfits you can't buy.
- Every map has bronze, silver, gold and platinum medals for damage in one run.
- Three jobs are on the go at any time, made from the maps and rides you own. Swap one per crash.
- From licence rank 8, rides can be gold-plated to pay 25% more coins.
- Each map has six goals, shown three at a time, that each pay a one-time bonus.

Play it at **https://brakes-optional.vercel.app**.

## How to play

1. Pick a map and a ride.
2. Choose a prop in the dock and tap the map to place it. Drag a placed prop to move it, tap it to turn it, right-click it (or use **Remove**) to take it away, and **Undo** or `Ctrl+Z` to take anything back.
3. Set the launch power and press **Launch** (or `Space`).
4. Turn your ride with the arrow keys, `WASD` or by dragging. Press **Bail!** (`Space`) to leap off at the right moment, then steer Buckle through the air. You get three seconds of steering, and good hits top it up. `R` starts again at any time. Let go of the wheel and a ride straightens itself up. A gamepad works too: left stick to steer, bottom button to launch, bail and go again.
5. When it's over, press **Replay** to see it again at half speed, **Again** (`R`) for another go, or go to the shop.

## Running it locally

There is no build step: it is plain ES modules and Three.js.

```
python .claude/devserver.py
```

Then open http://localhost:8080/. On localhost, `?test` switches to a separate test save and exposes test hooks on `window.__bc`; `?test&rich` adds test coins. Neither works anywhere else.

## Code

| File | What it does |
| --- | --- |
| `src/physics.js` | The physics engine, written for this game. It uses Verlet particles with substeps; links, which can break; rigid boxes kept in shape by matching; pins that hold riders to vehicles; static oriented boxes; and Coulomb friction. Impact speeds drive damage. |
| `src/rider.js` | Buckle: a 15-joint ragdoll with per-part damage, bone breaks and bruising. |
| `src/vehicles.js` | The vehicles, their meshes, wheels, motors and rockets. |
| `src/props.js` | The props and obstacles, including TNT and the wrecking ball. |
| `src/maps.js` | Map geometry and colours. |
| `src/milestones.js` | Career milestones: what they count, their steps and what they pay. |
| `src/incidents.js` | The incident log: what counts, and what it pays. |
| `src/scraps.js` | Wheels and panels that come off the ride in a crash. |
| `src/challenge.js` | Packs a course and score into a link, and checks what comes back. |
| `src/card.js` | Draws the damage claim as a picture to save or send. |
| `src/daily.js` | The daily challenge: which map, ride and target each date gets, and streaks. |
| `src/bees.js` | The swarm from a knocked-over Beehive. |
| `src/bullseye.js` | The target painted near where Buckle came down last time. |
| `src/jobs.js` | Three jobs at a time, made from what the player owns. |
| `src/medals.js` | Bronze to platinum damage targets per map. |
| `src/licence.js` | The driving licence: career ranks and what they hand over. |
| `src/airbag.js` | The airbag that fires Buckle back into the air. |
| `src/trail.js` | The coins on the long approaches. |
| `src/machines.js` | Conveyor belts, stamping presses and the ejector plate at Quality Control. |
| `src/outfits.js` | What Buckle can wear (looks only). |
| `src/main.js` | The game loop, camera, placing props, scoring, saves and the shop logic. |
| `src/ui.js` | The screens. |
| `src/thumbs.js` | Shop pictures rendered from the 3D models. |
| `src/audio.js` | Synthesised sound and music. |
| `src/platform.js` | The CrazyGames SDK wrapper, with a localStorage fallback. |

## Publishing

- `tools/package-crazygames.ps1` builds `dist/crazygames` and a zip.
- `tools/deploy-vercel.ps1` publishes that build to Vercel.
