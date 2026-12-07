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

- **Desktop:** A / D steer, hold W to pedal, hold S to brake. In the air, W and S tip the nose down or up. Esc pauses.
- **Mobile:** steer with your thumbs using the buttons at mid-left and mid-right. Brake and pedal sit in the top corners, under your index fingers.

## Layout

- `game/`: the slice build
  - `src/terrain.js`: route profile, height field and the low-poly world
  - `src/bike.js`: bike physics and how landings are judged (clean, wheel knocked, or crash)
  - `src/rider.js`, `src/ragdoll.js`, `src/bikeModel.js`: models, pose and crash ragdolls
  - `src/main.js`: game loop, camera, checkpoints, medals, crash flow, plus the `window.__bo` test harness
- `design/`: the UI design boards and confirmed design decisions
