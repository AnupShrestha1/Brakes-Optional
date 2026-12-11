// Rocky · Route 1 — the vertical-slice test route, 3.2 km.
// Distances are metres along the trail (s), measured from the start gate down the fall line.
//
// Six kinds of trail, one after another, so every part of the descent rides differently:
//   0-500      Canyon start      narrow walls, tight S-bends, a kicker, a drop, the first platform line
//   500-1070   The chute         wide, steep and nearly straight: rollers and three kickers, then one long sweeper
//   1070-1600  Ridge line        cliffs on both sides, a bridge, an arch, a breather, a cliff-edge bend
//   1600-2130  Switchback ladder six hard zig-zags back to back, a drop, the second platform line
//   2130-2670  Slickrock bowl    very wide and open with boulders to pick around, then a narrow slot
//   2670-3200  Run to the finish long sweeping arcs, sand, a kicker over a log, a big last jump, a final S
// (the trail only runs downhill and never turns more than 65° across the slope)

export const ROUTE = {
  mountain: 'Rocky',
  name: 'Route 1',
  length: 3200,
  // start, checkpoints 1-5, finish: spaced by riding time, each on a calm spot between features
  checkpoints: [0, 395, 1060, 1605, 2056, 2640, 3200], // about 30 s of riding each
  trailHalf: 5.5,   // normal half-width of the trail, m; beyond it the ground rises into berms

  // Base steepness (rise over run): about 22° on average, steeper and gentler in waves.
  grade: { base: 0.4, wave1: 0.07, wave2: 0.05, checkpoint: 0.18 },

  // Corners: each swings the heading to `to` degrees (0 = straight down the fall line,
  // + = to the right) over `len` metres starting at s. Corners are banked automatically.
  // tight: true gets warning chevrons.
  turns: [
    // canyon start
    { s: 18, len: 9, to: 45 }, { s: 34, len: 18, to: -50, tight: true }, { s: 54, len: 10, to: 0 }, // opening S
    { s: 106, len: 7, to: 10 },                                                                 // kicker 125
    { s: 142, len: 9, to: 58, tight: true }, { s: 158, len: 20, to: -55, tight: true }, { s: 180, len: 10, to: 0 }, // into the drop
    { s: 250, len: 18, to: -8 },                                                                // split A (platform line)
    { s: 306, len: 10, to: 45 }, { s: 322, len: 18, to: -58, tight: true }, { s: 342, len: 9, to: -12 }, // garden in the exit
    { s: 386, len: 7, to: 0 },
    { s: 406, len: 10, to: 52, tight: true }, { s: 422, len: 18, to: -52, tight: true }, { s: 442, len: 12, to: 0 }, // kicker 470
    // the chute: barely a bend until the long sweeper at the bottom
    { s: 520, len: 20, to: 8 }, { s: 620, len: 20, to: -6 }, { s: 700, len: 14, to: 0 },
    { s: 905, len: 90, to: 50 }, { s: 1000, len: 60, to: -25 }, { s: 1065, len: 15, to: 0 },
    // ridge line
    { s: 1095, len: 20, to: 20 }, { s: 1125, len: 12, to: 0 },                                 // bridge at 1150
    { s: 1180, len: 25, to: -25 }, { s: 1225, len: 25, to: 15 }, { s: 1258, len: 14, to: 0 },  // arch at 1205
    { s: 1285, len: 10, to: 55, tight: true }, { s: 1302, len: 22, to: -55, tight: true }, { s: 1330, len: 10, to: 0 }, // breather
    { s: 1350, len: 30, to: -40 }, { s: 1420, len: 20, to: 0 },                                 // long left along the cliff edge
    { s: 1455, len: 13, to: 25 }, { s: 1472, len: 10, to: -25 }, { s: 1488, len: 8, to: 0 },  // sandy S, drop 1525
    { s: 1550, len: 14, to: 50, tight: true }, { s: 1566, len: 16, to: -45, tight: true }, { s: 1584, len: 12, to: 0 },
    // switchback ladder
    { s: 1620, len: 12, to: 60, tight: true }, { s: 1640, len: 22, to: -62, tight: true }, { s: 1672, len: 22, to: 62, tight: true },
    { s: 1704, len: 22, to: -62, tight: true }, { s: 1736, len: 22, to: 62, tight: true }, { s: 1768, len: 22, to: -62, tight: true },
    { s: 1800, len: 14, to: 0 },                                                                // drop 1835
    { s: 1925, len: 18, to: 6 },                                                                // split B (platform line)
    { s: 1990, len: 9, to: 52, tight: true }, { s: 2006, len: 18, to: -58, tight: true }, { s: 2026, len: 14, to: 30 }, { s: 2042, len: 14, to: 0 },
    // slickrock bowl, then the slot
    { s: 2290, len: 30, to: 20 }, { s: 2340, len: 30, to: -15 }, { s: 2390, len: 20, to: 0 },
    { s: 2430, len: 15, to: 25 }, { s: 2450, len: 20, to: -25 }, { s: 2475, len: 15, to: 0 },
    { s: 2585, len: 12, to: -50, tight: true }, { s: 2600, len: 18, to: 45, tight: true }, { s: 2622, len: 12, to: 0 },
    // run to the finish
    { s: 2690, len: 60, to: 40 }, { s: 2770, len: 60, to: -35 }, { s: 2840, len: 18, to: 0 },
    { s: 2905, len: 30, to: 40 }, { s: 2965, len: 18, to: 0 },                                 // long right along the cliff edge
    { s: 3025, len: 13, to: -25 }, { s: 3043, len: 10, to: 28 }, { s: 3058, len: 7, to: 0 },  // big kicker 3090
    { s: 3140, len: 14, to: -55, tight: true }, { s: 3156, len: 16, to: 48, tight: true }, { s: 3174, len: 12, to: 0 },
  ],
  // On top of the corners the trail snakes gently where it suits (degrees, metres per wiggle),
  // except on the run-in and landing of jumps, drops, the bridge, platform lines and checkpoints.
  // The chute and the ladder get none.
  wiggles: [
    { s: 0, len: 480, amp: 8, period: 64 },       // canyon start
    { s: 1080, len: 500, amp: 6, period: 80 },    // ridge line
    { s: 2150, len: 250, amp: 16, period: 140 },  // slickrock bowl: big lazy sweeps
    { s: 2670, len: 530, amp: 6, period: 90 },    // run to the finish
  ],
  // Sections that change the trail's shape (each blends in and out over 15 m outside s..s+len).
  // split: the trail widens to `hw` with a low spine down the middle, a main line on the left
  //   and an alternative line on the right.
  // ridge: the trail narrows to `hw` and the ground falls away `depth` metres on `sides`.
  // wide / narrow: just a different width; the berms stay.
  sections: [
    { type: 'narrow', s: 25, len: 80, hw: 4.2 },
    { type: 'split', s: 215, len: 110, hw: 11 },
    { type: 'wide', s: 500, len: 380, hw: 8 },
    { type: 'ridge', s: 1090, len: 170, hw: 3.8, sides: 'both', depth: 30 },
    { type: 'ridge', s: 1350, len: 100, hw: 4.2, sides: 'right', depth: 30 },
    { type: 'split', s: 1870, len: 110, hw: 11 },
    { type: 'wide', s: 2150, len: 250, hw: 13 },
    { type: 'narrow', s: 2425, len: 95, hw: 3.6 },
    { type: 'ridge', s: 2900, len: 90, hw: 4.2, sides: 'left', depth: 34 },
  ],

  // Platform lines on the alternative side of a split: a ramp up, then wooden decks with small
  // kicks at the end of each and gaps between, every deck a little lower than the last.
  // Every deck carries a line of coins.
  platforms: [
    // (each ends, ramp down included, before the next bend)
    { s: 222, d: 6.5, width: 4.2, h: 3.6, ramp: 18, step: 0.5, decks: [[14, 5], [14, 5], [14, 0]] },
    { s: 1877, d: 6.5, width: 4.2, h: 3.6, ramp: 18, step: 0.5, decks: [[14, 5], [14, 5], [14, 0]] },
  ],
  // wooden bridges over a gap in a ridge (the ground under the whole trail falls away)
  bridges: [{ s: 1150, len: 14, width: 3.4 }],
  // rock arches over the trail (scenery)
  arches: [{ s: 1205 }, { s: 3115 }],

  // Trail features. kicker: ramp of `len` metres rising `h`, sharp lip at s.
  // drop: ledge of `h` metres at s (full width). rollers: n pump bumps.
  // climb / steep: section where the grade blends to `grade` (a flatter breather, or a steeper chute).
  // Kicker height is measured from the sloped trail; lips stay gentle because riders hit them at 30+ m/s.
  features: [
    { type: 'rollers', s: 75, len: 30, h: 0.4, n: 3 },
    { type: 'kicker', s: 125, len: 8, h: 0.85 },
    { type: 'drop', s: 200, h: 1.6 },
    { type: 'kicker', s: 470, len: 8.4, h: 0.9 },
    // the chute
    { type: 'steep', s: 530, len: 340, grade: 0.5 },
    { type: 'rollers', s: 545, len: 40, h: 0.5, n: 5 },
    { type: 'kicker', s: 650, len: 10, h: 1.0 },
    { type: 'kicker', s: 740, len: 10.8, h: 1.2 },
    { type: 'kicker', s: 830, len: 12, h: 1.4 },
    // ridge line
    { type: 'climb', s: 1280, len: 50, grade: 0.08 },
    { type: 'drop', s: 1525, h: 2.0 },
    // switchback ladder
    { type: 'drop', s: 1835, h: 1.8 },
    // slickrock bowl and the slot
    { type: 'kicker', s: 2260, len: 10, h: 1.1 },
    { type: 'rollers', s: 2368, len: 30, h: 0.5, n: 3 },
    { type: 'drop', s: 2555, h: 2.2 },
    // run to the finish
    { type: 'kicker', s: 2870, len: 9.6, h: 1.1 },
    { type: 'drop', s: 3000, h: 2.4 },
    { type: 'kicker', s: 3090, len: 12, h: 1.6 },

    // Trail obstacles.
    // log: across the trail at s. full = whole width (jump it off the kicker before it),
    //   otherwise it blocks one side (side +1 = right) and leaves a gap on the other.
    //   Hitting a log fast is a crash; rolling into one slowly bumps you over it.
    // boulder: big rock at lateral offset d with radius r; pick a side.
    // garden: rock garden that rattles you and bleeds speed, except on one clean line.
    //   d0..d1 limit it to part of the width; line = where the clean line wanders around.
    // sand: loose sand, low grip, so the bike slides wide.
    { type: 'garden', s: 360, len: 25 },
    { type: 'sand', s: 1460, len: 25 },
    { type: 'garden', s: 1895, len: 28, d0: -11, d1: -2, line: -6 }, // main line of split B
    { type: 'log', s: 2075, side: -1 },
    { type: 'boulder', s: 2108, d: 0.6, r: 1.4 },
    // the bowl: boulders scattered across the width, find your own way through
    { type: 'boulder', s: 2195, d: 4, r: 1.6 },
    { type: 'boulder', s: 2212, d: -5, r: 1.4 },
    { type: 'boulder', s: 2300, d: 2, r: 1.8 },
    { type: 'boulder', s: 2322, d: -7, r: 1.5 },
    { type: 'boulder', s: 2345, d: 6, r: 1.4 },
    { type: 'log', s: 2500, side: 1 },
    { type: 'sand', s: 2755, len: 30 },
    { type: 'log', s: 2876, full: true },
  ],

  // Coins spawn only from 25% of the way into each stretch (anti-farming rule).
  coinStart: 0.25,

  // PLACEHOLDER values, still to be decided: these match the samples on the Results design board.
  // Each stretch earns coins × its medal multiplier; finishing the route multiplies the sum.
  coinMult: { gold: 3, silver: 2, bronze: 1.5, none: 1 },
  finishMult: 1.5,

  // Medal targets per stretch, seconds: [gold, silver, bronze]. Tuned against the test bot:
  // a careful clean ride earns bronze, gold needs flat-out lines.
  medals: [
    [23.7, 27.2, 35.0],
    [26.5, 33.2, 37.0],
    [23.2, 30.0, 38.1],
    [30.2, 33.7, 44.9],
    [23.1, 28.1, 32.4],
    [23.9, 29.2, 35.7],
  ],
};

// Mountains (chapters) and their routes (levels). Finish every route on a mountain to open the next.
// Only Rocky Route 1 exists so far: Routes 2 and 3 are PLACEHOLDER gates on the summit.
export const MOUNTAINS = [
  { name: 'Rocky', colors: ['#C56F3E', '#8E4524', '#E09A64'], routes: [
    { name: 'Route 1', ride: true },
    { name: 'Route 2', need: 'Finish Route 1' },
    { name: 'Route 3', need: 'Finish Route 2' },
  ] },
  { name: 'Jungle', need: 'Finish Rocky', colors: ['#4E6B3A', '#33472A', '#5E7A48'] },
  { name: 'Cliffs', need: 'Finish Jungle', colors: ['#7A6E66', '#554B45', '#8E827A'] },
  { name: 'Snow', need: 'Finish Cliffs', colors: ['#8C949C', '#646B72', '#A3ABB3'] },
];

export const CP_NAMES = ['Start', 'Checkpoint 1', 'Checkpoint 2', 'Checkpoint 3', 'Checkpoint 4', 'Checkpoint 5', 'Finish'];
