// Rocky · Route 1 — the vertical-slice test route.
// Distances are metres along the trail (s), measured from the start gate down the fall line.

export const ROUTE = {
  mountain: 'Rocky',
  name: 'Route 1',
  length: 1600,
  // start, checkpoint 1-3, finish
  checkpoints: [0, 400, 800, 1200, 1600],
  trailHalf: 5.5,   // normal half-width of the trail, m; beyond it the ground rises into berms

  // Base steepness (rise over run): about 22° on average, steeper and gentler in waves.
  grade: { base: 0.4, wave1: 0.07, wave2: 0.05, checkpoint: 0.18 },

  // Corners: each swings the heading to `to` degrees (0 = straight down the fall line,
  // + = to the right) over `len` metres starting at s. Corners are banked automatically.
  // tight: true gets warning chevrons. Linking S-bends keep the rhythm busy; every jump,
  // drop, bridge and platform line sits on a straight-ish run.
  turns: [
    // stretch 1
    { s: 28, len: 14, to: 22 }, { s: 44, len: 14, to: -18 }, { s: 60, len: 10, to: 0 },   // opening S
    { s: 106, len: 10, to: -12 },                                                          // kicker 125
    { s: 142, len: 13, to: 30 }, { s: 157, len: 13, to: -28 }, { s: 172, len: 12, to: 8 }, // rhythm S into the drop
    { s: 250, len: 30, to: -6 },                                                           // split A (platform line)
    { s: 330, len: 16, to: -40, tight: true }, { s: 348, len: 12, to: 0 },                 // berm, rock garden
    // stretch 2
    { s: 406, len: 12, to: 28 }, { s: 420, len: 12, to: -26 }, { s: 434, len: 12, to: 18 }, { s: 448, len: 10, to: 0 },
    { s: 492, len: 18, to: 12 }, { s: 514, len: 14, to: -4 },                              // ridgeline, bridge at 545
    { s: 564, len: 14, to: 10 },                                                           // rock arch at 585
    { s: 603, len: 16, to: 45, tight: true }, { s: 623, len: 22, to: -40, tight: true },   // switchbacks on the breather
    { s: 650, len: 24, to: 20 },                                                           // sandy exit
    { s: 714, len: 18, to: -35, tight: true }, { s: 734, len: 12, to: 10 }, { s: 750, len: 12, to: -10 },
    { s: 780, len: 14, to: 0 },
    // stretch 3
    { s: 806, len: 12, to: -20 }, { s: 838, len: 10, to: 10 },                             // log, then the jump line
    { s: 898, len: 10, to: -5 }, { s: 911, len: 10, to: 10 },
    { s: 963, len: 16, to: -40, tight: true }, { s: 981, len: 12, to: -8 },                // drop at 996
    { s: 1075, len: 30, to: 6 },                                                           // split B
    { s: 1143, len: 18, to: -45, tight: true }, { s: 1163, len: 16, to: 0 },
    // stretch 4
    { s: 1206, len: 12, to: 30 }, { s: 1220, len: 12, to: -28 }, { s: 1234, len: 12, to: 20 }, { s: 1248, len: 10, to: 0 },
    { s: 1300, len: 40, to: -30 },                                                         // long left along the cliff edge
    { s: 1362, len: 20, to: 10 }, { s: 1390, len: 16, to: -20 },                           // sandy bend
    { s: 1410, len: 14, to: 0 },                                                           // big kicker 1450
    { s: 1470, len: 14, to: -35, tight: true }, { s: 1486, len: 12, to: 0 },               // arch, last kicker
    { s: 1552, len: 12, to: 25 }, { s: 1566, len: 12, to: -15 }, { s: 1580, len: 12, to: 0 },
  ],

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
    { s: 228, d: 6.5, width: 4.2, h: 2.4, ramp: 14, step: 0.5, decks: [[16, 5], [16, 5], [16, 0]] },
    { s: 1046, d: 6.5, width: 4.2, h: 2.4, ramp: 14, step: 0.5, decks: [[16, 5], [16, 5], [16, 0]] },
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

  // Medal targets per stretch, seconds: [gold, silver, bronze]. Tuned against the test bot.
  medals: [
    [23.0, 25.5, 29.5],
    [23.4, 25.5, 29.5],
    [23.0, 25.0, 28.5],
    [22.4, 24.5, 28.5],
  ],
};

export const CP_NAMES = ['Start', 'Checkpoint 1', 'Checkpoint 2', 'Checkpoint 3', 'Finish'];
