// Jungle · Route 2 — narrower, steeper and longer than Route 1, 3.8 km. Same format as jungle1.js.
//
//   0-600      Vine tunnel        snaking singletrack, roots, a kicker, a mud strip, a drop, a stream, a long root bed
//   600-1250   Root cascade       steep: a long root bed, a kicker over a log, rollers, a big kicker, a 3 m drop,
//                                 then a sweeper through roots, mud and a stream
//   1250-1850  Twin gorges        a knife ridge with three bridges over the river, roots along a cliff edge, a drop
//   1850-2600  Mud ladder         a bog, eight hard bends with mud on the insides, a big drop, roots, a kicker, mud
//   2600-3250  Log ride           a split with a skinny raised log ride, then a long slot with four logs, a drop, a stream
//   3250-3800  Waterfall plunge   steep: roots, a kicker over a log, a stream, the biggest drop, mud, a last jump

export default {
  id: 'jungle-2',
  mountain: 'Jungle',
  theme: 'jungle',
  name: 'Route 2',
  length: 3800,
  checkpoints: [0, 600, 1240, 1830, 2285, 3040, 3800], // 28-40 s of careful riding each, on calm ground
  trailHalf: 4.0,

  grade: { base: 0.49, wave1: 0.07, wave2: 0.06, checkpoint: 0.18 },

  turns: [
    // vine tunnel
    { s: 168, len: 18, to: 45, tight: true }, { s: 190, len: 26, to: -45, tight: true }, { s: 220, len: 12, to: 0 },
    { s: 310, len: 20, to: 40 }, { s: 336, len: 22, to: -40 }, { s: 364, len: 14, to: 0 },
    { s: 500, len: 16, to: 50, tight: true }, { s: 520, len: 24, to: -45, tight: true }, { s: 548, len: 12, to: 0 },
    // root cascade
    { s: 640, len: 30, to: 20 }, { s: 672, len: 12, to: 0 },
    { s: 770, len: 25, to: -20 }, { s: 797, len: 20, to: 0 },
    { s: 888, len: 15, to: 15 }, { s: 905, len: 10, to: 0 },
    { s: 955, len: 60, to: 45 }, { s: 1025, len: 55, to: -35 }, { s: 1090, len: 20, to: 0 },
    { s: 1150, len: 15, to: -45, tight: true }, { s: 1170, len: 24, to: 45, tight: true }, { s: 1198, len: 12, to: 0 },
    // twin gorges: straight across the three bridges, then along the cliff edge
    { s: 1550, len: 30, to: -35 }, { s: 1600, len: 30, to: 20 }, { s: 1650, len: 20, to: 0 },
    { s: 1725, len: 25, to: 30 }, { s: 1760, len: 25, to: -25 }, { s: 1795, len: 15, to: 0 },
    // mud ladder
    { s: 1885, len: 20, to: 55, tight: true },
    { s: 1909, len: 24, to: -60, tight: true }, { s: 1943, len: 24, to: 60, tight: true }, { s: 1977, len: 24, to: -60, tight: true },
    { s: 2011, len: 24, to: 60, tight: true }, { s: 2045, len: 24, to: -60, tight: true }, { s: 2079, len: 24, to: 60, tight: true },
    { s: 2113, len: 24, to: -55, tight: true },
    { s: 2141, len: 12, to: 0 },
    { s: 2170, len: 25, to: 30 }, { s: 2205, len: 25, to: -20 }, { s: 2235, len: 10, to: 0 },
    { s: 2345, len: 20, to: 42, tight: true }, { s: 2369, len: 28, to: -42, tight: true }, { s: 2401, len: 12, to: 0 },
    { s: 2480, len: 25, to: 30 }, { s: 2515, len: 25, to: -25 }, { s: 2550, len: 15, to: 0 },
    // log ride, then the slot
    { s: 2770, len: 20, to: -30 }, { s: 2800, len: 20, to: 30 }, { s: 2830, len: 15, to: 0 },
    { s: 3085, len: 30, to: 40 }, { s: 3125, len: 30, to: -35 }, { s: 3165, len: 15, to: 0 },
    // waterfall plunge
    { s: 3290, len: 20, to: -20 }, { s: 3315, len: 15, to: 0 },
    { s: 3398, len: 20, to: 25 }, { s: 3423, len: 20, to: 0 },
    { s: 3495, len: 26, to: -38 }, { s: 3527, len: 26, to: 38 }, { s: 3557, len: 12, to: 0 },
    { s: 3690, len: 22, to: -42, tight: true }, { s: 3718, len: 28, to: 42, tight: true }, { s: 3752, len: 14, to: 0 },
  ],
  wiggles: [
    { s: 20, len: 560, amp: 14, period: 48 },
    { s: 3180, len: 90, amp: 9, period: 50 },
  ],
  sections: [
    { type: 'ridge', s: 1290, len: 260, hw: 3.0, sides: 'both', depth: 45 },
    { type: 'ridge', s: 1580, len: 160, hw: 3.6, sides: 'left', depth: 38 },
    { type: 'split', s: 2660, len: 120, hw: 11 },
    { type: 'narrow', s: 2860, len: 170, hw: 3.0 },
  ],
  platforms: [
    { s: 2667, d: 6.5, width: 2.4, h: 4.0, ramp: 24, step: 0.6, decks: [[14, 6], [14, 6], [14, 0]] },
  ],
  bridges: [{ s: 1320, len: 16, width: 2.8 }, { s: 1420, len: 18, width: 2.8 }, { s: 1510, len: 14, width: 2.8 }],
  arches: [{ s: 1765 }, { s: 3605 }],

  features: [
    // vine tunnel
    { type: 'roots', s: 50, len: 40 },
    { type: 'kicker', s: 130, len: 10, h: 1.4 },
    { type: 'mud', s: 236, len: 26, d0: -1, d1: 6 },
    { type: 'drop', s: 280, h: 2.4 },
    { type: 'river', s: 380, len: 14 },
    { type: 'roots', s: 430, len: 60, line: -1 },
    // root cascade
    { type: 'steep', s: 620, len: 360, grade: 0.57 },
    { type: 'roots', s: 630, len: 80 },
    { type: 'kicker', s: 740, len: 12, h: 1.7 },
    { type: 'log', s: 746, full: true },
    { type: 'rollers', s: 790, len: 40, h: 0.6, n: 5 },
    { type: 'kicker', s: 860, len: 13, h: 2.0 },
    { type: 'drop', s: 930, h: 3.0 },
    { type: 'roots', s: 970, len: 50 },
    { type: 'mud', s: 1040, len: 30 },
    { type: 'river', s: 1090, len: 14 },
    // twin gorges
    { type: 'roots', s: 1600, len: 40, line: 1 },
    { type: 'drop', s: 1700, h: 2.8 },
    { type: 'river', s: 1740, len: 12 },
    { type: 'climb', s: 1790, len: 80, grade: 0.06 },
    { type: 'mud', s: 1850, len: 26 },
    // mud ladder
    { type: 'mud', s: 1930, len: 18, d0: 0.5, d1: 6 },
    { type: 'mud', s: 2000, len: 18, d0: -6, d1: -0.5 },
    { type: 'mud', s: 2070, len: 18, d0: 0.5, d1: 6 },
    { type: 'drop', s: 2260, h: 3.2 },
    { type: 'roots', s: 2290, len: 50 },
    { type: 'kicker', s: 2450, len: 10, h: 1.5 },
    { type: 'mud', s: 2490, len: 30 },
    // log ride: roots on the main line, then the slot
    { type: 'roots', s: 2680, len: 50, d0: -11, d1: -2, line: -6 },
    { type: 'log', s: 2890, side: 1 },
    { type: 'log', s: 2930, side: -1 },
    { type: 'log', s: 2970, side: 1 },
    { type: 'log', s: 3010, side: -1 },
    { type: 'drop', s: 3060, h: 3.2 },
    { type: 'river', s: 3100, len: 14 },
    // waterfall plunge
    { type: 'steep', s: 3270, len: 280, grade: 0.57 },
    { type: 'roots', s: 3280, len: 60 },
    { type: 'kicker', s: 3370, len: 12, h: 1.9 },
    { type: 'log', s: 3376, full: true },
    { type: 'river', s: 3420, len: 14 },
    { type: 'drop', s: 3470, h: 3.6 },
    { type: 'mud', s: 3580, len: 25, d0: -6, d1: 0.5 },
    { type: 'kicker', s: 3640, len: 14, h: 2.1 },
    { type: 'river', s: 3770, len: 12 },
  ],

  // [gold, silver, bronze] per stretch, from the test bots riding each stretch from a standing start at its
  // checkpoint (rolling in at speed from the stretch before is the head start that makes them easier)
  medals: [
    [28.9, 31.2, 38.9],
    [29.6, 34.0, 37.4],
    [26.9, 30.4, 31.8],
    [36.4, 37.3, 46.2],
    [31.9, 37.5, 42.0],
    [33.3, 38.5, 43.4],
  ],
};
