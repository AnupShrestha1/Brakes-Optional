// Jungle · Route 3 — the hardest in the jungle: the narrowest and steepest, the biggest hits, 4.0 km.
// Same format as jungle1.js.
//
//   0-600      Vine tunnel        snaking singletrack, roots, a big kicker, a mud strip, a drop, a stream, a long root bed
//   600-1250   Root cascade       very steep: a long root bed, a kicker over a log, rollers, a huge kicker, a 3.4 m drop,
//                                 then a sweeper through roots, mud and a stream
//   1250-1850  Twin gorges        a knife ridge with three skinny bridges over the river, roots on a cliff edge, a drop
//   1850-2600  Mud ladder         a bog, ten hard bends with mud on the insides, a big drop, roots, a kicker, mud
//   2600-3250  Log ride           a split with the skinniest log ride, then a long slot with four logs, a drop, a stream
//   3250-4000  Waterfall plunge   very steep: roots, a kicker over a log, a stream, the biggest drop, mud, a last jump,
//                                 a final root wall, a drop and a stream before the finish

export default {
  id: 'jungle-3',
  mountain: 'Jungle',
  theme: 'jungle',
  name: 'Route 3',
  length: 4000,
  checkpoints: [0, 600, 1240, 1870, 2235, 3040, 4000], // 32-49 s of careful riding each, on calm ground
  trailHalf: 3.7,

  grade: { base: 0.51, wave1: 0.07, wave2: 0.06, checkpoint: 0.18 },

  turns: [
    // vine tunnel
    { s: 175, len: 22, to: 40, tight: true }, { s: 201, len: 28, to: -40, tight: true }, { s: 233, len: 12, to: 0 },
    { s: 304, len: 24, to: 34 }, { s: 334, len: 28, to: -34 }, { s: 368, len: 12, to: 0 },
    { s: 498, len: 20, to: 44, tight: true }, { s: 522, len: 28, to: -42, tight: true }, { s: 554, len: 12, to: 0 },
    // root cascade
    { s: 640, len: 30, to: 20 }, { s: 672, len: 12, to: 0 },
    { s: 770, len: 25, to: -20 }, { s: 797, len: 20, to: 0 },
    { s: 888, len: 15, to: 15 }, { s: 905, len: 10, to: 0 },
    { s: 955, len: 60, to: 45 }, { s: 1025, len: 55, to: -35 }, { s: 1090, len: 20, to: 0 },
    { s: 1150, len: 15, to: -45, tight: true }, { s: 1170, len: 24, to: 45, tight: true }, { s: 1198, len: 12, to: 0 },
    // twin gorges
    { s: 1550, len: 30, to: -35 }, { s: 1600, len: 30, to: 20 }, { s: 1650, len: 20, to: 0 },
    { s: 1725, len: 25, to: 30 }, { s: 1760, len: 25, to: -25 }, { s: 1795, len: 15, to: 0 },
    // mud ladder
    { s: 1885, len: 20, to: 55, tight: true },
    { s: 1909, len: 24, to: -60, tight: true }, { s: 1943, len: 24, to: 60, tight: true }, { s: 1977, len: 24, to: -60, tight: true },
    { s: 2011, len: 24, to: 60, tight: true }, { s: 2045, len: 24, to: -60, tight: true }, { s: 2079, len: 24, to: 60, tight: true },
    { s: 2113, len: 24, to: -60, tight: true }, { s: 2147, len: 24, to: 60, tight: true }, { s: 2181, len: 24, to: -55, tight: true },
    { s: 2209, len: 12, to: 0 },
    { s: 2345, len: 20, to: 42, tight: true }, { s: 2369, len: 28, to: -42, tight: true }, { s: 2401, len: 12, to: 0 },
    { s: 2480, len: 25, to: 30 }, { s: 2515, len: 25, to: -25 }, { s: 2550, len: 15, to: 0 },
    // log ride, then the slot
    { s: 2775, len: 20, to: -30 }, { s: 2805, len: 20, to: 30 }, { s: 2835, len: 15, to: 0 },
    { s: 3085, len: 30, to: 40 }, { s: 3125, len: 30, to: -35 }, { s: 3165, len: 15, to: 0 },
    // waterfall plunge
    { s: 3290, len: 20, to: -20 }, { s: 3315, len: 15, to: 0 },
    { s: 3398, len: 20, to: 25 }, { s: 3423, len: 20, to: 0 },
    { s: 3495, len: 26, to: -38 }, { s: 3527, len: 26, to: 38 }, { s: 3557, len: 12, to: 0 },
    { s: 3690, len: 22, to: -42, tight: true }, { s: 3718, len: 28, to: 42, tight: true }, { s: 3752, len: 14, to: 0 },
    { s: 3905, len: 25, to: 25 }, { s: 3935, len: 25, to: 0 },
  ],
  wiggles: [
    { s: 20, len: 560, amp: 14, period: 46 },
    { s: 3180, len: 90, amp: 9, period: 50 },
  ],
  sections: [
    { type: 'ridge', s: 1290, len: 260, hw: 2.8, sides: 'both', depth: 50 },
    { type: 'ridge', s: 1580, len: 160, hw: 3.4, sides: 'left', depth: 40 },
    { type: 'split', s: 2660, len: 120, hw: 10.5 },
    { type: 'narrow', s: 2860, len: 170, hw: 2.9 },
    { type: 'ridge', s: 3780, len: 90, hw: 3.4, sides: 'right', depth: 40 },
  ],
  platforms: [
    { s: 2667, d: 6.2, width: 2.2, h: 4.2, ramp: 26, step: 0.6, decks: [[14, 6], [14, 6], [14, 0]] },
  ],
  bridges: [{ s: 1320, len: 16, width: 2.6 }, { s: 1420, len: 18, width: 2.6 }, { s: 1510, len: 14, width: 2.6 }],
  arches: [{ s: 1765 }, { s: 3605 }],

  features: [
    // vine tunnel
    { type: 'roots', s: 50, len: 40 },
    { type: 'kicker', s: 130, len: 10, h: 1.6 },
    { type: 'mud', s: 249, len: 17, d0: -1, d1: 6 },
    { type: 'drop', s: 280, h: 2.6 },
    { type: 'river', s: 380, len: 14 },
    { type: 'roots', s: 430, len: 60, line: -1 },
    // root cascade
    { type: 'steep', s: 620, len: 360, grade: 0.59 },
    { type: 'roots', s: 630, len: 80 },
    { type: 'kicker', s: 740, len: 12, h: 1.8 },
    { type: 'log', s: 746, full: true },
    { type: 'rollers', s: 790, len: 40, h: 0.65, n: 5 },
    { type: 'kicker', s: 860, len: 13, h: 2.2 },
    { type: 'drop', s: 930, h: 3.4 },
    { type: 'roots', s: 970, len: 50 },
    { type: 'mud', s: 1040, len: 30 },
    { type: 'river', s: 1090, len: 14 },
    // twin gorges
    { type: 'roots', s: 1600, len: 40, line: 1 },
    { type: 'drop', s: 1700, h: 3.0 },
    { type: 'river', s: 1740, len: 12 },
    { type: 'climb', s: 1790, len: 80, grade: 0.06 },
    { type: 'mud', s: 1850, len: 26 },
    // mud ladder
    { type: 'mud', s: 1930, len: 18, d0: 0.5, d1: 6 },
    { type: 'mud', s: 2000, len: 18, d0: -6, d1: -0.5 },
    { type: 'mud', s: 2070, len: 18, d0: 0.5, d1: 6 },
    { type: 'mud', s: 2140, len: 18, d0: -6, d1: -0.5 },
    { type: 'drop', s: 2260, h: 3.4 },
    { type: 'roots', s: 2290, len: 50 },
    { type: 'kicker', s: 2450, len: 10, h: 1.6 },
    { type: 'mud', s: 2490, len: 30 },
    // log ride: roots on the main line, then the slot
    { type: 'roots', s: 2680, len: 55, d0: -10.5, d1: -2, line: -6 },
    { type: 'log', s: 2890, side: 1 },
    { type: 'log', s: 2930, side: -1 },
    { type: 'log', s: 2970, side: 1 },
    { type: 'log', s: 3010, side: -1 },
    { type: 'drop', s: 3060, h: 3.4 },
    { type: 'river', s: 3100, len: 14 },
    // waterfall plunge
    { type: 'steep', s: 3270, len: 280, grade: 0.59 },
    { type: 'roots', s: 3280, len: 60 },
    { type: 'kicker', s: 3370, len: 12, h: 2.0 },
    { type: 'log', s: 3376, full: true },
    { type: 'river', s: 3420, len: 14 },
    { type: 'drop', s: 3470, h: 3.8 },
    { type: 'mud', s: 3580, len: 25, d0: -6, d1: 0.5 },
    { type: 'kicker', s: 3640, len: 14, h: 2.2 },
    { type: 'roots', s: 3790, len: 60, line: -0.8 },
    { type: 'drop', s: 3880, h: 3.0 },
    { type: 'river', s: 3912, len: 12 },
  ],

  // [gold, silver, bronze] per stretch, from the test bots riding each stretch from a standing start at its
  // checkpoint (rolling in at speed from the stretch before is the head start that makes them easier)
  medals: [
    [34.3, 35.5, 42.8],
    [29.9, 34.4, 37.4],
    [28.9, 32.5, 34.1],
    [36.6, 37.4, 46.7],
    [33.9, 39.9, 44.5],
    [42.2, 48.1, 52.8],
  ],
};
