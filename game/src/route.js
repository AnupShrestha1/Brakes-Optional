// Rocky · Route 1 — the vertical-slice test route.
// Distances are metres along the trail (s), measured from the start gate.

export const ROUTE = {
  mountain: 'Rocky',
  name: 'Route 1',
  length: 1600,
  // start, checkpoint 1-3, finish
  checkpoints: [0, 400, 800, 1200, 1600],
  trailHalf: 3.6,

  // Trail features. kicker: ramp of `len` metres rising `h`, sharp lip at s.
  // drop: ledge of `h` metres at s (full width). rollers: n pump bumps.
  // climb: section where the grade blends to `grade` (lower = flatter, negative = uphill).
  // Kicker height is measured from the sloped trail. Lips stay fairly gentle (h/len about 0.12-0.15)
  // because riders hit them at 25+ m/s on this grade, and air time grows with speed.
  features: [
    { type: 'rollers', s: 70, len: 40, h: 0.45, n: 4 },
    { type: 'kicker', s: 150, len: 8.4, h: 1.0 },
    { type: 'drop', s: 215, h: 1.5 },
    { type: 'kicker', s: 300, len: 7.2, h: 0.85 },
    { type: 'kicker', s: 470, len: 9.6, h: 1.3 },
    { type: 'rollers', s: 515, len: 50, h: 0.55, n: 5 },
    { type: 'climb', s: 600, len: 50, grade: 0.06 },   // a flatter breather before the big drop
    { type: 'drop', s: 700, h: 2.0 },
    { type: 'kicker', s: 870, len: 8.4, h: 1.1 },
    { type: 'kicker', s: 935, len: 10.8, h: 1.6 },
    { type: 'drop', s: 1010, h: 1.8 },
    { type: 'rollers', s: 1075, len: 60, h: 0.6, n: 6 },
    { type: 'kicker', s: 1275, len: 9.6, h: 1.35 },
    { type: 'drop', s: 1350, h: 2.4 },
    { type: 'kicker', s: 1450, len: 12, h: 1.8 },
    { type: 'kicker', s: 1530, len: 8.4, h: 1.1 },
  ],

  // Medal targets per stretch, seconds: [gold, silver, bronze].
  // Tuned against the test bot: gold needs hard pedalling and a clean line,
  // usually with the speed carried in from the previous checkpoint.
  medals: [
    [23.0, 25.5, 31],
    [20.5, 23.0, 29],
    [19.8, 22.8, 29],
    [19.6, 22.5, 29],
  ],
};

export const CP_NAMES = ['Start', 'Checkpoint 1', 'Checkpoint 2', 'Checkpoint 3', 'Finish'];
