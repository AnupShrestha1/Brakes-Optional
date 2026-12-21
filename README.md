# Brakes Optional

Brakes Optional is a low-poly downhill mountain-bike game for the web, made for CrazyGames.

## Run it

```
python .claude/devserver.py 8080
```

Then open http://localhost:8080/.

## Controls

- **Desktop:** A / D steer, hold W to pedal, hold S to brake. There is no tilt control in the air. Every jump or drop lands with a front-wheel stagger, which you correct by steering against it. Only the Stability upgrade makes the stagger smaller. Esc pauses, R retries the stretch you're on.
- **Mobile:** steer with your thumbs using the buttons at mid-left and mid-right. Brake and pedal sit in the top corners, under your index fingers.
- **Gamepad:** left stick or d-pad steers, right trigger (or A) pedals, left trigger (or B) brakes, Start pauses. In menus the d-pad moves, A presses, B goes back.

## The game

- **Five mountains, three routes each** (plus a bonus route on each, opened by medals): Rocky, Jungle, Cliffs, Snow and Volcano, each harder than the last. Finishing a route opens the next one; finishing a mountain opens the next mountain. Each mountain has its own look, music, birds and trail surfaces: roots, mud and streams in the Jungle; wind gusts and scree on the Cliffs; ice, powder and snowfall on the Snow; loose ash, falling ash and lava gorges on the Volcano.
- **Lines:** splits offer a second line on the right: a raised platform line lined with coins, or (on Rocky 3, Cliffs, Snow and Volcano) a jump line with a kicker over rough ground that you clear only if you carry speed.
- **Stretches and medals:** every route has five checkpoints. Each stretch between them earns gold, silver or bronze by time, which multiplies the coins picked up on it.
- **Garage:** coins buy Speed, Control and Stability upgrades, a new bike per mountain, and rider outfits.
- **Ghosts:** every stretch you ride faster than before saves a ghost that races you next time, with a live gap to your best on the timer. Until you have one, a gold 'pace' ghost (the stock bike ridden by the fast test bot) shows the line.
- **Race rivals:** switch on Race rivals in the pause menu and every run from the start gate becomes a race against Pip, Rex and Juno (careful, steady and quick bots). Your place shows live; 1st, 2nd and 3rd pay 150, 75 and 30 coins.
- **Daily challenge:** one stretch a day, beat its silver time for a 300 coin bonus.
- **Badges:** fifteen achievements on the Stats screen (finishing each mountain, gold on a whole route, 50 km ridden, 120 km/h, a 5-day daily streak ...), announced as you earn them.
- **Options:** camera motion (shake and the widening view at speed) and low graphics (under Controls), ghost on or off (pause menu). The game lowers its resolution by itself if it can't hold about 45 fps.

## CrazyGames

The game uses the CrazyGames HTML5 SDK v3 through `src/platform.js`. Every call is safe without the SDK, so the game also runs as a plain web page.

- **Loading:** loading start and stop wrap the world build.
- **Gameplay start / stop:** start when a ride begins or resumes; stop on pause, crash, finish and the menu.
- **Midgame ads:** switched off for now (`MIDGAME_ADS` in `src/main.js`). When on, shown only at natural breaks: riding again after a crash, or starting a new run after the results. Never on the menu button. The first 5 rides are ad-free, and CrazyGames itself keeps midgame ads at least 3 minutes apart.
- **Happytime:** fired for a full run with gold on every stretch.
- **Saves:** go through the SDK data module, falling back to localStorage. When submitting, choose "Yes, using the Data Module from the CrazyGames SDK" for progress saves.
- **Mobile controls:** follow the device type the SDK reports.
- **Test harness:** `window.__bo` is removed on the live CrazyGames site.

On localhost the SDK runs in local mode: it logs its events in the console and shows a placeholder where an ad would play.

### Build the upload

```
powershell -ExecutionPolicy Bypass -File tools/package-crazygames.ps1
```

This writes `dist/crazygames/` (`index.html` at the root, Three.js bundled in) and `dist/brakes-optional-crazygames.zip` to upload. You can test the packaged build at http://localhost:8080/dist/crazygames/.

**Play online:** https://brakes-optional.vercel.app (Vercel project `brakes-optional`). To deploy the latest version (needs the Vercel CLI login, `npx vercel login`, once):

```
powershell -ExecutionPolicy Bypass -File tools/deploy-vercel.ps1
```

A copy is also kept as a private Claude artifact; `tools/build-web.ps1` builds that version (Three.js from jsDelivr, no CrazyGames SDK) in `dist/artifact/`.

## Layout

- `index.html`, `style.css`: the page and the UI styles
- `src/`: the game
  - `route.js`: the mountains, their routes in order, and the route being played
  - `cliffs1.js`, `cliffs2.js`, `cliffs3.js`: Cliffs' three routes, the hardest so far, with wind gusts on exposed edges and loose scree (described at the top of `cliffs1.js`)
  - `snow1.js`, `snow2.js`, `snow3.js`: Snow's three routes, with ice and powder (described at the top of `snow1.js`)
  - `volcano1.js` to `volcano4.js`: the Volcano's routes, the hardest in the game, with loose ash and bridges over lava, and its bonus route Lava Flow
  - `garage.js`: upgrades (Speed, Control, Stability) and bikes, their prices and what they change
  - `fx.js`: spray (water, mud, powder, coin sparks, confetti), wind streaks, weather (rain and snow), tyre tracks, birds
  - `badges.js`: the badges and what earns each
  - `rivals.js`: the three rival riders for races
  - `ghost.js`: the ghost of your best run on each stretch (kept in this browser only), or the gold pace ghost until you have one
  - `themes.js`: how each mountain looks (ground colours, trees, sky, light, fog)
  - `jungle1.js`, `jungle2.js`, `jungle3.js`: Jungle's three routes, each harder than the last and all harder than Rocky (the jungle surfaces, roots, mud and streams, are described at the top of `jungle1.js`)
  - `rocky4.js`, `jungle4.js`, `cliffs4.js`, `snow4.js`: each mountain's bonus route (Speedway, Canopy Flow, Skyline, Powder Run), opened by six silver-or-better medals on that mountain
  - `rocky1.js`, `rocky2.js`, `rocky3.js`: Rocky's three routes, each harder than the last (the route format is described in `rocky1.js`): corners, splits with a platform line (always lined with coins), ridgelines and cliff edges, bridges, rock arches, jumps, obstacles (logs, boulders, rock gardens, sand), medal times
  - `terrain.js`: route profile, height field, trail surfaces and the low-poly world, rebuilt for each route
  - `coins.js`: coin lines, pickup and the spinning hexagon coins
  - `bike.js`: bike physics and the landing stagger
  - `rider.js`, `ragdoll.js`, `bikeModel.js`: models, pose and crash ragdolls
  - `platform.js`: CrazyGames SDK wrapper (loading, gameplay events, midgame ads, saves)
  - `hub.js`: the summit, a flat plain on top of the mountain with one gate per route
  - `audio.js`: sound effects and music, synthesised with WebAudio (sound and music switches on the title screen)
  - `main.js`: game loop, camera, checkpoints, medals, crash flow, plus the `window.__bo` test harness
- `vendor/`: Three.js
- `tools/`: the CrazyGames packaging script
- `.claude/bottest.js`: bot test for a route (results, unplanned hops, medal targets), run from the page console on localhost
- `design/`: the UI design boards and confirmed design decisions
