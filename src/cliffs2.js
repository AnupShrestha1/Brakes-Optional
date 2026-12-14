// Cliffs · Route 2 — narrower, steeper and windier than Route 1, 4.0 km. Same format as cliffs1.js.
//
//   0-322      Face ladder        straight down a cliff face: eight hard bends with scree on the insides
//   322-1036   Knife edge         a ridge with a kicker and a drop, then cliffs on both sides with two bridges and an arch
//   1036-1815  Boulder bowl       a 3.2 m drop, a tight S, scree, then steep: a big kicker, a bowl of boulders,
//                                 a 3.4 m drop, a long sweeper
//   1815-2600  Ledge traverse     a kicker, along a cliff edge, a drop, a split with a skinny platform line, a slot of scree
//   2600-3270  The gorge          a drop, three skinny bridges across the gorge, a kicker, a tight S, scree
//   3270-4000  Final plunge       steep along a cliff: the biggest drop, a huge kicker, another drop, a final S

export default {
  id: 'cliffs-2',
  mountain: 'Cliffs',
  theme: 'cliffs',
  name: 'Route 2',
  length: 4000,
  checkpoints: [0, 322, 1036, 1815, 2600, 3270, 4000], // 32-40 s of careful riding each, on calm ground
  trailHalf: 3.7,
  wind: 4.2,

  grade: { base: 0.52, wave1: 0.07, wave2: 0.06, checkpoint: 0.18 },

  turns: [
    // face ladder
    { s: 40, len: 20, to: 55, tight: true },
    { s: 64, len: 24, to: -60, tight: true }, { s: 98, len: 24, to: 60, tight: true }, { s: 132, len: 24, to: -60, tight: true },
    { s: 166, len: 24, to: 60, tight: true }, { s: 200, len: 24, to: -60, tight: true }, { s: 234, len: 24, to: 60, tight: true },
    { s: 268, len: 24, to: -55, tight: true },
    { s: 296, len: 12, to: 0 },
    { s: 495, len: 30, to: -30 }, { s: 535, len: 30, to: 25 }, { s: 575, len: 20, to: 0 },
    // knife edge
    { s: 640, len: 30, to: 15 }, { s: 690, len: 30, to: -10 }, { s: 728, len: 10, to: 0 },        // bridge 760
    { s: 800, len: 30, to: 20 }, { s: 845, len: 30, to: 0 },                                       // bridge 900
    { s: 940, len: 40, to: -20 }, { s: 1000, len: 20, to: 0 },
    { s: 1085, len: 25, to: 42, tight: true }, { s: 1113, len: 28, to: -42, tight: true }, { s: 1145, len: 12, to: 0 },
    { s: 1220, len: 30, to: -30 }, { s: 1260, len: 30, to: 25 }, { s: 1300, len: 20, to: 0 },
    // boulder bowl
    { s: 1450, len: 30, to: 15 }, { s: 1500, len: 30, to: -15 }, { s: 1550, len: 30, to: 0 },
    { s: 1665, len: 50, to: 40 }, { s: 1725, len: 50, to: -35 }, { s: 1785, len: 16, to: 0 },
    { s: 1880, len: 20, to: -30 }, { s: 1910, len: 25, to: 20 }, { s: 1945, len: 15, to: 0 },
    // ledge traverse
    { s: 2010, len: 40, to: -25 }, { s: 2070, len: 40, to: 20 }, { s: 2130, len: 40, to: -15 }, { s: 2190, len: 30, to: 0 },
    { s: 2415, len: 20, to: 30 }, { s: 2445, len: 20, to: -30 }, { s: 2475, len: 15, to: 0 },
    // the gorge
    { s: 2725, len: 30, to: -20 }, { s: 2758, len: 10, to: 0 },                                    // bridges 2790, 2880, 2960
    { s: 2820, len: 20, to: 12 }, { s: 2845, len: 15, to: 0 },
    { s: 2912, len: 15, to: -10 }, { s: 2928, len: 12, to: 0 },
    { s: 2990, len: 30, to: 25 }, { s: 3030, len: 30, to: -25 }, { s: 3070, len: 20, to: 0 },
    { s: 3150, len: 20, to: 42, tight: true }, { s: 3175, len: 28, to: -42, tight: true }, { s: 3207, len: 12, to: 0 },
    // final plunge
    { s: 3320, len: 30, to: -20 }, { s: 3360, len: 20, to: 0 },
    { s: 3445, len: 26, to: 38 }, { s: 3477, len: 26, to: -38 }, { s: 3507, len: 12, to: 0 },
    { s: 3600, len: 30, to: -30 }, { s: 3640, len: 30, to: 25 }, { s: 3680, len: 20, to: 0 },
    { s: 3800, len: 22, to: 42, tight: true }, { s: 3828, len: 28, to: -42, tight: true }, { s: 3862, len: 14, to: 0 },
  ],
  wiggles: [],
  sections: [
    { type: 'ridge', s: 340, len: 220, hw: 3.4, sides: 'right', depth: 50 },
    { type: 'ridge', s: 680, len: 320, hw: 2.8, sides: 'both', depth: 65 },
    { type: 'wide', s: 1440, len: 160, hw: 11 },
    { type: 'ridge', s: 2010, len: 220, hw: 3.3, sides: 'left', depth: 60 },
    { type: 'split', s: 2300, len: 120, hw: 11 },
    { type: 'narrow', s: 2510, len: 150, hw: 2.9 },
    { type: 'ridge', s: 2760, len: 240, hw: 2.8, sides: 'both', depth: 70 },
    { type: 'ridge', s: 3350, len: 250, hw: 3.3, sides: 'right', depth: 60 },
  ],
  platforms: [
    { s: 2307, d: 6.5, width: 2.4, h: 4.4, ramp: 28, step: 0.6, decks: [[14, 6], [14, 6], [14, 0]] },
  ],
  bridges: [{ s: 760, len: 16, width: 2.7 }, { s: 900, len: 18, width: 2.7 }, { s: 2790, len: 16, width: 2.6 }, { s: 2880, len: 18, width: 2.6 }, { s: 2960, len: 14, width: 2.6 }],
  arches: [{ s: 1000 }, { s: 3600 }],

  features: [
    // face ladder
    { type: 'scree', s: 80, len: 16, d0: 0.5, d1: 6 },
    { type: 'scree', s: 150, len: 16, d0: -6, d1: -0.5 },
    { type: 'scree', s: 220, len: 16, d0: 0.5, d1: 6 },
    { type: 'kicker', s: 380, len: 10, h: 1.5 },
    { type: 'drop', s: 470, h: 3.0 },
    // knife edge
    { type: 'drop', s: 1060, h: 3.2 },
    { type: 'scree', s: 1180, len: 30 },
    // boulder bowl
    { type: 'steep', s: 1360, len: 340, grade: 0.6 },
    { type: 'kicker', s: 1400, len: 12, h: 1.9 },
    { type: 'boulder', s: 1460, d: -3, r: 1.5 },
    { type: 'boulder', s: 1498, d: 4, r: 1.5 },
    { type: 'boulder', s: 1536, d: -3, r: 1.6 },
    { type: 'boulder', s: 1574, d: 4, r: 1.5 },
    { type: 'drop', s: 1640, h: 3.4 },
    { type: 'scree', s: 1700, len: 30, d0: -6, d1: -0.3 },
    { type: 'kicker', s: 1850, len: 12, h: 2.0 },
    // ledge traverse
    { type: 'drop', s: 2250, h: 3.0 },
    { type: 'scree', s: 2530, len: 40, d0: -3, d1: 0 },
    { type: 'drop', s: 2700, h: 3.4 },
    // the gorge
    { type: 'kicker', s: 3120, len: 12, h: 2.0 },
    { type: 'scree', s: 3240, len: 25 },
    // final plunge
    { type: 'steep', s: 3330, len: 320, grade: 0.6 },
    { type: 'drop', s: 3420, h: 3.8 },
    { type: 'kicker', s: 3560, len: 14, h: 2.2 },
    { type: 'drop', s: 3740, h: 3.0 },
    { type: 'scree', s: 3900, len: 25 },
  ],

  // [gold, silver, bronze] per stretch, from the test bots riding each stretch from a standing start at its
  // checkpoint (rolling in at speed from the stretch before is the head start that makes them easier)
  medals: [
    [33.0, 33.6, 40.6],
    [29.3, 35.9, 36.9],
    [32.2, 39.6, 42.6],
    [31.7, 39.1, 41.5],
    [29.2, 33.5, 36.6],
    [31.9, 37.1, 41.4],
  ],
};
