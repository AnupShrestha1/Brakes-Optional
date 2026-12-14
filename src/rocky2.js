// Rocky · Route 2 — harder than Route 1: steeper, narrower, tighter bends, bigger hits, 3.4 km.
// Same format as rocky1.js.
//
//   0-450      Ledge steps        narrow, steep S-bends with two ledge drops and a kicker
//   450-1010   Kicker chute       wide and steep: rollers, three growing kickers, a big drop, then a sandy sweeper
//   1010-1600  Knife ridge        cliffs on both sides, two bridges, then bends along a cliff edge and a rock garden
//   1600-2240  Hairpin ladder     eight hard zig-zags, a log and a boulder, a drop, a higher platform line
//   2240-2800  Boulder field      very wide with boulders everywhere, then a narrow slot with logs on both sides
//   2800-3400  Last descent       steep sweepers, a kicker over a log, a big drop, a big last jump, a final S

export default {
  id: 'rocky-2',
  mountain: 'Rocky',
  name: 'Route 2',
  length: 3400,
  checkpoints: [0, 440, 1100, 1640, 2215, 2748, 3400], // about 30 s of riding each
  trailHalf: 5.0,

  grade: { base: 0.44, wave1: 0.08, wave2: 0.05, checkpoint: 0.18 },

  turns: [
    // ledge steps
    { s: 18, len: 10, to: 50 }, { s: 36, len: 20, to: -55, tight: true }, { s: 60, len: 10, to: 0 },        // drop 110
    { s: 140, len: 10, to: 55, tight: true }, { s: 156, len: 20, to: -58, tight: true }, { s: 180, len: 12, to: 20 }, { s: 196, len: 8, to: 0 }, // drop 240
    { s: 272, len: 10, to: -50, tight: true }, { s: 288, len: 20, to: 52, tight: true }, { s: 312, len: 18, to: -40, tight: true }, { s: 334, len: 12, to: 0 }, // kicker 400
    // kicker chute, then the sandy sweeper
    { s: 470, len: 20, to: -6 }, { s: 530, len: 14, to: 0 },
    { s: 865, len: 60, to: 45 }, { s: 932, len: 50, to: -35 }, { s: 990, len: 15, to: 0 },
    // knife ridge
    { s: 1040, len: 25, to: 18 }, { s: 1072, len: 20, to: 0 },                                              // bridge 1120
    { s: 1150, len: 22, to: -20 }, { s: 1180, len: 18, to: 0 },                                             // bridge 1230
    { s: 1290, len: 14, to: 50, tight: true }, { s: 1308, len: 22, to: -45, tight: true }, { s: 1336, len: 12, to: 0 },
    { s: 1360, len: 30, to: -40 }, { s: 1410, len: 25, to: 10 }, { s: 1440, len: 18, to: 0 },               // along the cliff edge
    // hairpin ladder
    { s: 1660, len: 16, to: 55, tight: true }, { s: 1680, len: 24, to: -60, tight: true }, { s: 1714, len: 24, to: 60, tight: true },
    { s: 1748, len: 24, to: -60, tight: true }, { s: 1782, len: 24, to: 60, tight: true }, { s: 1816, len: 24, to: -60, tight: true },
    { s: 1850, len: 24, to: 60, tight: true }, { s: 1884, len: 24, to: -60, tight: true }, { s: 1912, len: 14, to: 0 },
    { s: 2146, len: 13, to: 50, tight: true }, { s: 2164, len: 22, to: -55, tight: true }, { s: 2190, len: 14, to: 0 },
    // boulder field and the slot
    { s: 2360, len: 30, to: -20 }, { s: 2400, len: 25, to: 10 }, { s: 2440, len: 20, to: 0 },
    { s: 2618, len: 14, to: 50, tight: true }, { s: 2636, len: 22, to: -45, tight: true }, { s: 2662, len: 12, to: 0 },
    // last descent
    { s: 2690, len: 50, to: -40 }, { s: 2760, len: 50, to: 40 }, { s: 2825, len: 18, to: 0 },
    { s: 2932, len: 22, to: -45 }, { s: 2960, len: 28, to: 45 }, { s: 2994, len: 14, to: 0 },
    { s: 3262, len: 15, to: 50, tight: true }, { s: 3281, len: 24, to: -50, tight: true }, { s: 3309, len: 12, to: 0 },
  ],
  wiggles: [
    { s: 0, len: 440, amp: 8, period: 56 },
    { s: 1000, len: 450, amp: 5, period: 70 },
    { s: 2240, len: 220, amp: 18, period: 120 },
    { s: 2680, len: 700, amp: 6, period: 80 },
  ],
  sections: [
    { type: 'narrow', s: 20, len: 330, hw: 4.2 },
    { type: 'wide', s: 455, len: 400, hw: 7 },
    { type: 'ridge', s: 1030, len: 230, hw: 3.4, sides: 'both', depth: 40 },
    { type: 'ridge', s: 1290, len: 170, hw: 4.0, sides: 'right', depth: 35 },
    { type: 'split', s: 2015, len: 110, hw: 11 },
    { type: 'wide', s: 2240, len: 230, hw: 12 },
    { type: 'narrow', s: 2490, len: 110, hw: 3.2 },
  ],
  platforms: [
    { s: 2022, d: 6.5, width: 4.0, h: 4.2, ramp: 18, step: 0.6, decks: [[14, 5.5], [14, 5.5], [14, 0]] },
  ],
  bridges: [{ s: 1120, len: 16, width: 3.2 }, { s: 1230, len: 12, width: 3.2 }],
  arches: [{ s: 1470 }, { s: 3235 }],

  features: [
    // ledge steps
    { type: 'drop', s: 110, h: 1.8 },
    { type: 'drop', s: 240, h: 2.2 },
    { type: 'kicker', s: 400, len: 9, h: 1.2 },
    // kicker chute
    { type: 'steep', s: 480, len: 360, grade: 0.55 },
    { type: 'rollers', s: 485, len: 40, h: 0.55, n: 5 },
    { type: 'kicker', s: 570, len: 10, h: 1.3 },
    { type: 'kicker', s: 650, len: 11, h: 1.5 },
    { type: 'kicker', s: 730, len: 12, h: 1.7 },
    { type: 'drop', s: 810, h: 2.4 },
    // knife ridge and the cliff edge
    { type: 'drop', s: 1555, h: 2.2 },
    // hairpin ladder: a flatter shoulder scrubs speed before the first hairpin
    { type: 'climb', s: 1615, len: 45, grade: 0.1 },
    { type: 'drop', s: 1975, h: 2.6 },
    // boulder field and the slot
    { type: 'kicker', s: 2300, len: 10, h: 1.3 },
    { type: 'drop', s: 2590, h: 2.6 },
    // last descent
    { type: 'steep', s: 2690, len: 200, grade: 0.52 },
    { type: 'kicker', s: 2880, len: 11, h: 1.4 },
    { type: 'drop', s: 3060, h: 3.0 },
    { type: 'kicker', s: 3165, len: 13, h: 1.8 },

    // obstacles
    { type: 'garden', s: 55, len: 22 },
    { type: 'sand', s: 900, len: 35 },
    { type: 'garden', s: 1495, len: 35 },
    { type: 'boulder', s: 1482, d: 1.2, r: 1.4 },
    { type: 'log', s: 1940, side: 1 },
    { type: 'boulder', s: 1958, d: 1.5, r: 1.5 },
    { type: 'garden', s: 2038, len: 28, d0: -11, d1: -2, line: -6 },
    { type: 'boulder', s: 2262, d: -4, r: 1.6 },
    { type: 'boulder', s: 2340, d: 5, r: 1.5 },
    { type: 'boulder', s: 2356, d: -3, r: 1.7 },
    { type: 'boulder', s: 2378, d: 1.5, r: 1.6 },
    { type: 'boulder', s: 2398, d: -6, r: 1.5 },
    { type: 'boulder', s: 2420, d: 6, r: 1.4 },
    { type: 'boulder', s: 2432, d: -4, r: 1.7 },
    { type: 'log', s: 2510, side: 1 },
    { type: 'log', s: 2555, side: -1 },
    { type: 'sand', s: 2680, len: 30 },
    { type: 'log', s: 2886, full: true },
    { type: 'sand', s: 3000, len: 30 },
  ],

  // [gold, silver, bronze] per stretch, from the test bots riding each stretch from a standing start at its
  // checkpoint (rolling in at speed from the stretch before is the head start that makes them easier)
  medals: [
    [26.8, 28.8, 37.6],
    [27.6, 33.6, 35.0],
    [25.4, 27.9, 32.0],
    [40.3, 42.1, 52.6],
    [24.2, 28.2, 32.1],
    [29.5, 33.3, 40.4],
  ],
};
