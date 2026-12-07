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
  // climb: section where the grade blends to `grade` (negative = uphill).
  features: [
    { type: 'rollers', s: 70, len: 40, h: 0.45, n: 4 },
    { type: 'kicker', s: 150, len: 7, h: 1.2 },
    { type: 'drop', s: 215, h: 1.5 },
    { type: 'kicker', s: 300, len: 6, h: 1.0 },
    { type: 'kicker', s: 470, len: 8, h: 1.5 },
    { type: 'rollers', s: 515, len: 50, h: 0.55, n: 5 },
    { type: 'climb', s: 600, len: 50, grade: -0.035 },
    { type: 'drop', s: 700, h: 2.0 },
    { type: 'kicker', s: 870, len: 7, h: 1.3 },
    { type: 'kicker', s: 935, len: 9, h: 1.9 },
    { type: 'drop', s: 1010, h: 1.8 },
    { type: 'rollers', s: 1075, len: 60, h: 0.6, n: 6 },
    { type: 'kicker', s: 1275, len: 8, h: 1.6 },
    { type: 'drop', s: 1350, h: 2.4 },
    { type: 'kicker', s: 1450, len: 10, h: 2.1 },
    { type: 'kicker', s: 1530, len: 7, h: 1.3 },
  ],

  // Medal targets per stretch, seconds: [gold, silver, bronze].
  // Tuned against the test bot: gold needs hard pedalling and a clean line,
  // usually with the speed carried in from the previous checkpoint.
  medals: [
    [26.5, 29.5, 34],
    [26.0, 29.5, 34],
    [22.5, 26.0, 30],
    [25.0, 28.5, 32],
  ],
};

export const CP_NAMES = ['Start', 'Checkpoint 1', 'Checkpoint 2', 'Checkpoint 3', 'Finish'];
