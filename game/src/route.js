// Rocky · Route 1 — the vertical-slice test route.
// Distances are metres along the trail (s), measured from the start gate down the fall line.

export const ROUTE = {
  mountain: 'Rocky',
  name: 'Route 1',
  length: 1600,
  // start, checkpoints 1-5, finish: spaced by riding time, each on a calm spot between features
  checkpoints: [0, 183, 444, 716, 1012, 1335, 1600], // about 15-20 s of riding each
  trailHalf: 5.5,   // normal half-width of the trail, m; beyond it the ground rises into berms

  // Base steepness (rise over run): about 22° on average, steeper and gentler in waves.
  grade: { base: 0.4, wave1: 0.07, wave2: 0.05, checkpoint: 0.18 },

  // Corners: each swings the heading to `to` degrees (0 = straight down the fall line,
  // + = to the right) over `len` metres starting at s. Corners are banked automatically.
  // tight: true gets warning chevrons. The trail snakes almost all the way down; only jumps,
  // drops, the bridge and the platform lines get a short straight run-in.
  turns: [
    // stretch 1
    { s: 18, len: 9, to: 45 }, { s: 34, len: 18, to: -50, tight: true }, { s: 54, len: 10, to: 0 }, // opening S
    { s: 106, len: 7, to: 10 },                                                                 // kicker 125
    { s: 142, len: 9, to: 58, tight: true }, { s: 158, len: 20, to: -55, tight: true }, { s: 180, len: 10, to: 0 }, // into the drop
    { s: 250, len: 18, to: -8 },                                                                // split A (platform line)
    { s: 306, len: 10, to: 45 }, { s: 322, len: 18, to: -58, tight: true }, { s: 342, len: 9, to: -12 }, // garden in the exit
    { s: 386, len: 7, to: 0 },
    // stretch 2
    { s: 406, len: 10, to: 52, tight: true }, { s: 422, len: 18, to: -52, tight: true }, { s: 442, len: 12, to: 25 }, { s: 455, len: 7, to: 0 },
    { s: 490, len: 11, to: 28 }, { s: 510, len: 10, to: -10 },                                 // ridgeline, bridge at 545
    { s: 566, len: 8, to: 22 },                                                                // rock arch at 585
    { s: 600, len: 10, to: 62, tight: true }, { s: 618, len: 22, to: -62, tight: true },        // switchbacks on the breather
    { s: 642, len: 9, to: -15 }, { s: 660, len: 12, to: 30 }, { s: 682, len: 7, to: 0 },     // sandy bend, drop 700
    { s: 712, len: 11, to: -55, tight: true }, { s: 730, len: 16, to: 40 }, { s: 748, len: 8, to: 0 },
    { s: 784, len: 7, to: -25 }, { s: 798, len: 7, to: 0 },
    // stretch 3
    { s: 806, len: 7, to: -30 }, { s: 836, len: 12, to: 35 }, { s: 850, len: 7, to: 0 },    // log, then the jump line
    { s: 892, len: 7, to: -22 }, { s: 904, len: 7, to: 5 },
    { s: 955, len: 12, to: -58, tight: true }, { s: 973, len: 10, to: -5 },                    // drop at 996
    { s: 1075, len: 18, to: 6 },                                                                // split B
    { s: 1122, len: 9, to: 52, tight: true }, { s: 1140, len: 18, to: -58, tight: true }, { s: 1160, len: 14, to: 30 }, { s: 1176, len: 14, to: 0 },
    // stretch 4
    { s: 1206, len: 9, to: 45 }, { s: 1220, len: 14, to: -45, tight: true }, { s: 1236, len: 12, to: 28 }, { s: 1250, len: 7, to: 0 },
    { s: 1294, len: 24, to: -42 },                                                              // long left along the cliff edge
    { s: 1362, len: 13, to: 25 }, { s: 1380, len: 10, to: -28 }, { s: 1396, len: 7, to: 0 }, // sandy S, big kicker 1450
    { s: 1470, len: 11, to: -55, tight: true }, { s: 1486, len: 11, to: 0 },                   // arch at 1500
    { s: 1505, len: 7, to: 30 }, { s: 1516, len: 5, to: 0 },                                  // last kicker 1530
    { s: 1545, len: 14, to: 55, tight: true }, { s: 1561, len: 16, to: -48, tight: true }, { s: 1579, len: 12, to: 0 },
  ],
  // On top of the corners the trail keeps snaking gently (degrees, metres per wiggle), except
  // on the run-in and landing of jumps, drops, the bridge, platform lines and checkpoints.
  wiggle: { amp: 14, period: 64 },
  // Sections that change the trail's shape (each blends in and out over 15 m outside s..s+len).
  // split: the trail widens to `hw` with a low spine down the middle, a main line on the left
  //   and an alternative line on the right.
  // ridge: the trail narrows to `hw` and the ground falls away `depth` metres on `sides`.
  sections: [
    { type: 'split', s: 215, len: 110, hw: 11 },
    { type: 'ridge', s: 495, len: 105, hw: 3.8, sides: 'both', depth: 26 },
    { type: 'split', s: 1028, len: 110, hw: 11 },
    { type: 'ridge', s: 1296, len: 86, hw: 4.2, sides: 'right', depth: 30 },
  ],

  // Platform lines on the alternative side of a split: a ramp up, then wooden decks with small
  // kicks at the end of each and gaps between, every deck a little lower than the last.
  // Clearing the gaps needs about 15 m/s or more. Every deck carries a line of coins.
  platforms: [
    // (each ends, ramp down included, before the next bend)
    { s: 222, d: 6.5, width: 4.2, h: 3.6, ramp: 18, step: 0.5, decks: [[14, 5], [14, 5], [14, 0]] },
    { s: 1038, d: 6.5, width: 4.2, h: 3.6, ramp: 18, step: 0.5, decks: [[14, 5], [14, 5], [14, 0]] },
  ],
  // wooden bridges over a gap in a ridge (the ground under the whole trail falls away)
  bridges: [{ s: 545, len: 14, width: 3.4 }],
  // rock arches over the trail (scenery)
  arches: [{ s: 585 }, { s: 1500 }],

  // Trail features. kicker: ramp of `len` metres rising `h`, sharp lip at s.
  // drop: ledge of `h` metres at s (full width). rollers: n pump bumps.
  // climb: section where the grade blends to `grade` (a flatter breather).
  // Kicker height is measured from the sloped trail; lips stay gentle because riders hit them at 30+ m/s.
  features: [
    { type: 'rollers', s: 75, len: 30, h: 0.4, n: 3 },
    { type: 'kicker', s: 125, len: 8, h: 0.85 },
    { type: 'drop', s: 200, h: 1.6 },
    { type: 'kicker', s: 470, len: 8.4, h: 0.9 },
    { type: 'climb', s: 600, len: 50, grade: 0.08 },
    { type: 'drop', s: 700, h: 2.0 },
    { type: 'kicker', s: 870, len: 8.4, h: 0.9 },
    { type: 'kicker', s: 935, len: 10.8, h: 1.3 },
    { type: 'drop', s: 996, h: 1.8 },
    { type: 'kicker', s: 1275, len: 9.6, h: 1.1 },
    { type: 'drop', s: 1350, h: 2.2 },
    { type: 'kicker', s: 1450, len: 12, h: 1.5 },
    { type: 'kicker', s: 1530, len: 8.4, h: 0.9 },

    // Trail obstacles.
    // log: across the trail at s. full = whole width (jump it off the kicker before it),
    //   otherwise it blocks one side (side +1 = right) and leaves a gap on the other.
    //   Hitting a log fast is a crash; rolling into one slowly bumps you over it.
    // boulder: big rock at lateral offset d with radius r; pick a side.
    // garden: rock garden that rattles you and bleeds speed, except on one clean line.
    //   d0..d1 limit it to part of the width; line = where the clean line wanders around.
    // sand: loose sand, low grip, so the bike slides wide.
    { type: 'garden', s: 360, len: 25 },
    { type: 'sand', s: 655, len: 25 },
    { type: 'boulder', s: 770, d: 0.6, r: 1.4 },
    { type: 'log', s: 830, side: -1 },
    { type: 'garden', s: 1050, len: 28, d0: -11, d1: -2, line: -6 }, // main line of split B
    { type: 'log', s: 1281, full: true },
    { type: 'sand', s: 1385, len: 25 },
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
    [13.0, 13.9, 19.0],
    [13.0, 16.1, 22.0],
    [14.1, 16.6, 23.3],
    [15.8, 17.5, 25.8],
    [15.6, 19.4, 27.0],
    [14.7, 18.3, 25.9],
  ],
};

export const CP_NAMES = ['Start', 'Checkpoint 1', 'Checkpoint 2', 'Checkpoint 3', 'Checkpoint 4', 'Checkpoint 5', 'Finish'];
