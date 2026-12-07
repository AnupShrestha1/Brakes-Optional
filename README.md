# Brakes Optional

Brakes Optional is a low-poly downhill mountain-bike game for the web (Poki).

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

## Layout

- `game/`: the slice build
  - `src/route.js`: the test route: corners, splits with a platform line (always lined with coins), ridgelines and cliff edges, a bridge, rock arches, jumps, obstacles (logs, boulders, rock gardens, sand), medal times, coin multipliers
  - `src/terrain.js`: route profile, height field, trail surfaces and the low-poly world
  - `src/coins.js`: coin lines, pickup and the spinning hexagon coins
  - `src/bike.js`: bike physics and the landing stagger
  - `src/rider.js`, `src/ragdoll.js`, `src/bikeModel.js`: models, pose and crash ragdolls
  - `src/main.js`: game loop, camera, checkpoints, medals, crash flow, plus the `window.__bo` test harness
- `design/`: the UI design boards and confirmed design decisions
