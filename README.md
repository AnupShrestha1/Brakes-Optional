# Brakes Optional

Brakes Optional is a low-poly downhill mountain-bike game for the web, made for CrazyGames.

## Run it

```
python .claude/devserver.py 8080
```

Then open:

- http://localhost:8080/game/: the current slice build, a single test route (Rocky · Route 1)
- http://localhost:8080/: the old courier-bike prototype, kept for reference

## Controls

- **Desktop:** A / D steer, hold W to pedal, hold S to brake. There is no tilt control in the air. Every jump or drop lands with a front-wheel stagger, which you correct by steering against it. Only the Stability upgrade makes the stagger smaller. Esc pauses.
- **Mobile:** steer with your thumbs using the buttons at mid-left and mid-right. Brake and pedal sit in the top corners, under your index fingers.

## CrazyGames

The game uses the CrazyGames HTML5 SDK v3 through `game/src/platform.js`. Every call is safe without the SDK, so the game also runs as a plain web page.

- **Loading:** loading start and stop wrap the world build.
- **Gameplay start / stop:** start when a ride begins or resumes; stop on pause, crash, finish and the menu.
- **Midgame ads:** shown only at natural breaks: riding again after a crash, or starting a new run after the results. Never on the menu button. The first 5 rides are ad-free, and CrazyGames itself keeps midgame ads at least 3 minutes apart.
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

## Layout

- `game/`: the slice build
  - `src/route.js`: the test route: corners, splits with a platform line (always lined with coins), ridgelines and cliff edges, a bridge, rock arches, jumps, obstacles (logs, boulders, rock gardens, sand), medal times, coin multipliers
  - `src/terrain.js`: route profile, height field, trail surfaces and the low-poly world
  - `src/coins.js`: coin lines, pickup and the spinning hexagon coins
  - `src/bike.js`: bike physics and the landing stagger
  - `src/rider.js`, `src/ragdoll.js`, `src/bikeModel.js`: models, pose and crash ragdolls
  - `src/platform.js`: CrazyGames SDK wrapper (loading, gameplay events, midgame ads, saves)
  - `src/hub.js`: the summit, a flat plain on top of the mountain with one gate per route
  - `src/audio.js`: sound effects and music, synthesised with WebAudio (sound and music switches on the title screen)
  - `src/main.js`: game loop, camera, checkpoints, medals, crash flow, plus the `window.__bo` test harness
- `design/`: the UI design boards and confirmed design decisions
