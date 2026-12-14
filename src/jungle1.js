// Jungle · Route 1 — harder than anything on Rocky: narrow, twisty singletrack under the canopy, with
// root beds that knock the front wheel, sticky mud, stream crossings and gorge bridges, 3.6 km.
// Same format as rocky1.js, plus the jungle surfaces:
//   roots { s, len, line?, d0?, d1? }  a root bed with one clean line through it (like a rock garden)
//   mud   { s, len, d0?, d1? }         slows you down and slides a little; d0/d1 leave a dry strip
//   river { s, len, depth? }           a shallow stream across the whole valley: splash through it
//
//   0-565      Canopy entry       snaking singletrack, the first roots, a kicker, a mud strip, a drop, a stream
//   565-1160   Root chute         steep: a long root bed, a kicker over a log, rollers, a big kicker, a drop,
//                                 then a sweeper through roots, mud and a stream
//   1160-1700  The gorge          a knife ridge with two bridges over the river, roots along a cliff edge, a drop
//   1700-2400  Mud switchbacks    eight hard bends with mud on every inside line, a drop, roots, a kicker, mud
//   2400-2990  Log ride           a split: roots on the main line or a skinny raised log ride, then a slot with logs
//   2990-3600  Waterfall run      steep: roots, a kicker over a log, a stream, the biggest drop, mud, a last jump

export default {
  id: 'jungle-1',
  mountain: 'Jungle',
  theme: 'jungle',
  name: 'Route 1',
  length: 3600,
  checkpoints: [0, 586, 1150, 1700, 2035, 2780, 3600], // 27-45 s of careful riding each, on calm ground
  trailHalf: 4.3,

  grade: { base: 0.47, wave1: 0.07, wave2: 0.06, checkpoint: 0.18 },

  turns: [
    // canopy entry
    { s: 180, len: 14, to: 50, tight: true }, { s: 198, len: 22, to: -50, tight: true }, { s: 224, len: 12, to: 0 },
    { s: 330, len: 20, to: 40 }, { s: 356, len: 22, to: -40 }, { s: 384, len: 14, to: 0 },
    { s: 490, len: 16, to: 50, tight: true }, { s: 510, len: 24, to: -45, tight: true }, { s: 538, len: 12, to: 0 },
    // root chute
    { s: 610, len: 30, to: 20 }, { s: 642, len: 12, to: 0 },
    { s: 715, len: 25, to: -20 }, { s: 742, len: 20, to: 0 },
    { s: 815, len: 15, to: 15 }, { s: 832, len: 12, to: 0 },
    { s: 885, len: 60, to: 45 }, { s: 955, len: 55, to: -35 }, { s: 1020, len: 20, to: 0 },
    { s: 1060, len: 15, to: -45, tight: true }, { s: 1080, len: 24, to: 45, tight: true }, { s: 1108, len: 12, to: 0 },
    // the gorge
    { s: 1380, len: 30, to: -35 }, { s: 1430, len: 30, to: 20 }, { s: 1480, len: 20, to: 0 },     // along the cliff edge
    { s: 1590, len: 25, to: 35 }, { s: 1625, len: 25, to: -30 }, { s: 1660, len: 20, to: 0 },
    // mud switchbacks
    { s: 1725, len: 20, to: 55, tight: true },
    { s: 1749, len: 24, to: -60, tight: true }, { s: 1779, len: 24, to: 60, tight: true }, { s: 1813, len: 24, to: -60, tight: true },
    { s: 1847, len: 24, to: 60, tight: true }, { s: 1881, len: 24, to: -60, tight: true }, { s: 1915, len: 24, to: 60, tight: true },
    { s: 1949, len: 24, to: -60, tight: true }, { s: 1983, len: 24, to: 55, tight: true },
    { s: 2011, len: 12, to: 0 },
    { s: 2140, len: 15, to: 50, tight: true }, { s: 2159, len: 24, to: -50, tight: true }, { s: 2187, len: 12, to: 0 },
    { s: 2280, len: 25, to: 30 }, { s: 2315, len: 25, to: -25 }, { s: 2350, len: 15, to: 0 },
    // log ride, then the slot
    { s: 2545, len: 20, to: -30 }, { s: 2575, len: 20, to: 30 }, { s: 2605, len: 15, to: 0 },
    { s: 2830, len: 30, to: 40 }, { s: 2870, len: 30, to: -35 }, { s: 2910, len: 15, to: 0 },
    // waterfall run
    { s: 3030, len: 20, to: -20 }, { s: 3055, len: 15, to: 0 },
    { s: 3130, len: 20, to: 25 }, { s: 3155, len: 20, to: 0 },
    { s: 3230, len: 26, to: -38 }, { s: 3262, len: 26, to: 38 }, { s: 3292, len: 12, to: 0 },
    { s: 3460, len: 15, to: -50, tight: true }, { s: 3479, len: 24, to: 50, tight: true }, { s: 3507, len: 12, to: 0 },
  ],
  // singletrack snakes between the trees
  wiggles: [
    { s: 20, len: 520, amp: 12, period: 52 },
    { s: 2200, len: 180, amp: 10, period: 60 },
    { s: 2890, len: 120, amp: 9, period: 56 },
  ],
  sections: [
    { type: 'ridge', s: 1190, len: 230, hw: 3.2, sides: 'both', depth: 40 },
    { type: 'ridge', s: 1450, len: 150, hw: 3.8, sides: 'right', depth: 35 },
    { type: 'split', s: 2430, len: 120, hw: 11 },
    { type: 'narrow', s: 2640, len: 140, hw: 3.2 },
  ],
  platforms: [
    // the log ride: a skinny raised line
    { s: 2437, d: 6.5, width: 2.6, h: 3.8, ramp: 18, step: 0.6, decks: [[14, 6], [14, 6], [14, 0]] },
  ],
  bridges: [{ s: 1220, len: 16, width: 3.0 }, { s: 1330, len: 18, width: 3.0 }],
  arches: [{ s: 1645 }, { s: 3430 }],

  features: [
    // canopy entry
    { type: 'roots', s: 60, len: 30 },
    { type: 'kicker', s: 140, len: 9, h: 1.2 },
    { type: 'mud', s: 230, len: 26, d0: -6, d1: 1 },
    { type: 'drop', s: 300, h: 2.0 },
    { type: 'river', s: 420, len: 14 },
    { type: 'roots', s: 470, len: 40, line: 0.5 },
    // root chute
    { type: 'steep', s: 580, len: 320, grade: 0.55 },
    { type: 'roots', s: 590, len: 60 },
    { type: 'kicker', s: 680, len: 11, h: 1.5 },
    { type: 'log', s: 686, full: true },
    { type: 'rollers', s: 720, len: 40, h: 0.6, n: 5 },
    { type: 'kicker', s: 790, len: 12, h: 1.8 },
    { type: 'drop', s: 860, h: 2.8 },
    { type: 'roots', s: 900, len: 50 },
    { type: 'mud', s: 960, len: 30 },
    { type: 'river', s: 1010, len: 14 },
    // the gorge
    { type: 'roots', s: 1460, len: 35, line: -1 },
    { type: 'drop', s: 1560, h: 2.6 },
    { type: 'river', s: 1600, len: 12 },
    { type: 'climb', s: 1640, len: 75, grade: 0.06 },
    { type: 'mud', s: 1706, len: 22 },                // a bog right before the switchbacks scrubs your speed
    // mud switchbacks: the inside of every bend is mud
    { type: 'mud', s: 1760, len: 18, d0: 0.5, d1: 6 },
    { type: 'mud', s: 1830, len: 18, d0: -6, d1: -0.5 },
    { type: 'mud', s: 1900, len: 18, d0: 0.5, d1: 6 },
    { type: 'mud', s: 1970, len: 18, d0: -6, d1: -0.5 },
    { type: 'drop', s: 2060, h: 3.0 },
    { type: 'roots', s: 2090, len: 40 },
    { type: 'kicker', s: 2250, len: 10, h: 1.4 },
    { type: 'mud', s: 2290, len: 30 },
    // log ride: roots on the main line
    { type: 'roots', s: 2450, len: 50, d0: -11, d1: -2, line: -6 },
    { type: 'log', s: 2660, side: 1 },
    { type: 'log', s: 2700, side: -1 },
    { type: 'log', s: 2740, side: 1 },
    { type: 'drop', s: 2800, h: 3.0 },
    { type: 'river', s: 2840, len: 14 },
    // waterfall run
    { type: 'steep', s: 3010, len: 250, grade: 0.55 },
    { type: 'roots', s: 3020, len: 50 },
    { type: 'kicker', s: 3100, len: 12, h: 1.8 },
    { type: 'log', s: 3106, full: true },
    { type: 'river', s: 3150, len: 14 },
    { type: 'drop', s: 3200, h: 3.4 },
    { type: 'mud', s: 3320, len: 25, d0: -6, d1: 0.5 },
    { type: 'kicker', s: 3380, len: 14, h: 2.0 },
    { type: 'river', s: 3540, len: 12 },
  ],

  // [gold, silver, bronze] per stretch, from the test bots riding each stretch from a standing start at its
  // checkpoint (rolling in at speed from the stretch before is the head start that makes them easier)
  medals: [
    [27.1, 30.1, 35.7],
    [26.4, 30.0, 33.4],
    [24.2, 27.9, 30.1],
    [31.7, 32.4, 41.2],
    [33.0, 37.6, 42.5],
    [37.5, 42.0, 48.9],
  ],
};
