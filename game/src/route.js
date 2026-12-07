// Rocky · Route 1 — the vertical-slice test route.
// Distances are metres along the trail (s), measured from the start gate.

export const ROUTE = {
  mountain: 'Rocky',
  name: 'Route 1',
  length: 1600,
  // start, checkpoint 1-3, finish
  checkpoints: [0, 400, 800, 1200, 1600],
  trailHalf: 5.5,   // half the trail width, m; beyond it the ground rises into berms

  // Trail layout, laid out like a real downhill trail: straight run-ins and run-outs for every
  // jump and drop, flowy linking bends, and a few tight bermed corners you have to brake for.
  // Each turn swings the heading to `to` degrees (0 = straight down the fall line,
  // + = to the right) over `len` metres starting at s. Corners are banked automatically.
  // tight: true marks a corner that gets warning chevrons.
  turns: [
    { s: 40, len: 22, to: 20 },               // gentle opener into the rollers
    { s: 114, len: 14, to: -5 },              // line up for the first kicker
    { s: 182, len: 16, to: 28 },
    { s: 240, len: 20, to: -40, tight: true }, // first proper berm
    { s: 280, len: 9, to: -8 },               // straighten for the kicker at 300
    { s: 320, len: 20, to: 40, tight: true },
    { s: 343, len: 14, to: 0 },               // straight chute through the rock garden
    { s: 410, len: 26, to: -30 },
    { s: 440, len: 14, to: 0 },               // kicker at 470
    { s: 498, len: 12, to: 24 },              // rollers on a slant
    { s: 566, len: 12, to: -15 },             // boulder sits on the straight after this bend
    { s: 600, len: 22, to: 45, tight: true },  // switchback pair on the flat breather
    { s: 626, len: 24, to: -40, tight: true },
    { s: 655, len: 28, to: 20 },              // loose, sandy exit
    { s: 720, len: 24, to: -35, tight: true },
    { s: 746, len: 22, to: 0 },
    { s: 810, len: 14, to: -20 },             // part-width log
    { s: 841, len: 13, to: 10 },              // jump line: two kickers, one heading
    { s: 965, len: 18, to: -40, tight: true },
    { s: 985, len: 14, to: -10 },             // drop, then rock garden
    { s: 1060, len: 12, to: 15 },             // rollers
    { s: 1138, len: 20, to: -45, tight: true },
    { s: 1160, len: 20, to: 0 },
    { s: 1212, len: 24, to: 35 },
    { s: 1238, len: 16, to: 0 },              // kicker + log gap
    { s: 1300, len: 18, to: -45, tight: true },
    { s: 1320, len: 18, to: 0 },              // drop at 1350
    { s: 1364, len: 24, to: 30 },             // sandy bend
    { s: 1408, len: 16, to: 0 },              // big kicker at 1450
    { s: 1480, len: 18, to: -35, tight: true },
    { s: 1500, len: 14, to: 0 },              // last kicker
    { s: 1556, len: 18, to: 20 },
    { s: 1578, len: 12, to: 0 },              // run in to the finish
  ],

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

    // Trail obstacles.
    // log: lies across the trail at s. full = whole width (jump it off the kicker before it),
    //   otherwise it blocks one side (side +1 = right) and leaves a gap on the other.
    //   Hitting a log fast is a crash; rolling into one slowly bumps you over it.
    // boulder: big rock at lateral offset d (m from trail centre) with radius r; pick a side.
    // garden: rock garden, `len` metres of small rocks that shake you and bleed speed,
    //   with one clean line weaving through.
    // sand: `len` metres of loose sand, low grip, so the bike slides wide in turns.
    // Two per stretch, spaced out.
    { type: 'log', s: 155, full: true },
    { type: 'garden', s: 360, len: 25 },

    { type: 'boulder', s: 588, d: -0.5, r: 1.4 },
    { type: 'sand', s: 655, len: 25 },

    { type: 'log', s: 830, side: -1 },
    { type: 'garden', s: 1030, len: 25 },

    { type: 'log', s: 1281, full: true },
    { type: 'sand', s: 1380, len: 25 },
  ],

  // Coins spawn only from 25% of the way into each stretch (anti-farming rule).
  coinStart: 0.25,

  // PLACEHOLDER values, still to be decided: these match the samples on the Results design board.
  // Each stretch earns coins × its medal multiplier; finishing the route multiplies the sum.
  coinMult: { gold: 3, silver: 2, bronze: 1.5, none: 1 },
  finishMult: 1.5,

  // Medal targets per stretch, seconds: [gold, silver, bronze].
  // Tuned against the test bot: gold needs flat-out straights, late braking and using the
  // berms in the tight corners, usually with the speed carried in from the previous checkpoint.
  medals: [
    [23.7, 26.8, 31.5],
    [22.4, 24.8, 29.5],
    [19.4, 22.0, 26.5],
    [19.4, 21.8, 26.5],
  ],
};

export const CP_NAMES = ['Start', 'Checkpoint 1', 'Checkpoint 2', 'Checkpoint 3', 'Finish'];
