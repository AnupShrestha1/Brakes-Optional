# Brakes Optional: UI design

These are the UI design boards for the low-poly downhill MTB version of the game. Each `*.dc.html` file is one artboard, and `canvas.json` sets out how they're arranged.

- `Main`: the UI kit (colours, type, buttons, coins, stat bars, medals, checkpoints, route cards)
- `Backdrop`: art direction, a low-poly canyon scene
- `HUD`, `Mobile`: the in-ride HUD on desktop and on mobile in landscape
- `Crash`, `Checkpoints`: the crash medical report, then continuing from a checkpoint
- `Garage`, `Routes`, `Results`: the garage, mountain and route select, and route complete

## Confirmed design decisions

- **Medals:** gold, silver or bronze by time, earned on each checkpoint-to-checkpoint stretch. Each medal multiplies the coins collected on that stretch, and finishing the route adds a bonus multiplier.
- **Riding through checkpoints:** passing a checkpoint without crashing carries your speed into the next stretch.
- **Crashes:** you never lose coins. Afterwards you continue from any unlocked checkpoint or go back to the main menu.
- **Coins:** they only spawn from 25% of the way into each stretch.
- **Bad landings:** depending on how bad the landing is, you either crash or the front wheel twists up to 90° in a random direction.
- **Stats:** three of them. Speed covers top speed and acceleration, Control covers steering and braking, and Stability covers landings.
- **Mountains:** finish every route on a mountain to unlock the next. Each newly unlocked mountain also lets you buy one new bike.
- **Controls:** WASD on desktop. On mobile, your thumbs steer at mid-left and mid-right, and your index fingers hold brake and pedal in the top corners.
- **Camera:** an elevated view like the art reference, with the rider centred.
- **Ads:** crash ads start after the 5th run.

Values shown in square brackets, like `[PRICE]` or `[TIME]`, are still open.
