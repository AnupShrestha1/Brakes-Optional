// Rocky · Route 3 — the hardest on Rocky: steepest, narrowest, the most cliff edges and the biggest hits, 3.6 km.
// Same format as rocky1.js.
//
//   0-500      Cliff top          starts along a cliff edge, a kicker, a big drop, a high platform line, a fast S
//   500-1100   Mega chute         very steep: rollers, three huge kickers, a 3 m drop, then a sweeper through a rock garden
//   1100-1700  Double knife ridge cliffs on both sides with three bridges, then bends along a cliff edge and a drop
//   1700-2350  Switchback wall    ten hard bends back to back, a 3 m drop, a split with a jump line over sand
//   2350-2950  Boulder maze       very wide and full of boulders, then a long narrow slot with four logs, a drop, a garden
//   2950-3600  The plunge         steep sweepers, a huge kicker over a log, the biggest drop, a cliff edge, a last big jump, a final S

export default {
  id: 'rocky-3',
  mountain: 'Rocky',
  name: 'Route 3',
  length: 3600,
  checkpoints: [0, 528, 1100, 1690, 2100, 2860, 3600], // about 30-40 s of riding each, on calm ground
  trailHalf: 4.6,

  grade: { base: 0.47, wave1: 0.08, wave2: 0.06, checkpoint: 0.18 },

  turns: [
    // cliff top
    { s: 22, len: 22, to: 30 }, { s: 62, len: 30, to: -30 }, { s: 112, len: 20, to: 0 },                // kicker 160, drop 232
    { s: 450, len: 26, to: -38 }, { s: 480, len: 26, to: 38 }, { s: 510, len: 12, to: 0 },               // after the platform line
    // mega chute and its sweeper
    { s: 530, len: 20, to: 6 }, { s: 565, len: 14, to: 0 },
    { s: 900, len: 70, to: 50 }, { s: 978, len: 60, to: -40 }, { s: 1045, len: 15, to: 0 },
    // double knife ridge
    { s: 1178, len: 22, to: 15 }, { s: 1205, len: 20, to: 0 },                                              // bridges 1150, 1250, 1330
    { s: 1400, len: 30, to: 40 }, { s: 1460, len: 30, to: -20 }, { s: 1510, len: 20, to: 0 },             // along the cliff edge
    // switchback wall
    { s: 1720, len: 16, to: 55, tight: true },
    { s: 1740, len: 24, to: -60, tight: true }, { s: 1774, len: 24, to: 60, tight: true }, { s: 1808, len: 24, to: -60, tight: true },
    { s: 1842, len: 24, to: 60, tight: true }, { s: 1876, len: 24, to: -60, tight: true }, { s: 1910, len: 24, to: 60, tight: true },
    { s: 1944, len: 24, to: -60, tight: true }, { s: 1978, len: 24, to: 60, tight: true }, { s: 2012, len: 24, to: -60, tight: true },
    { s: 2040, len: 12, to: 0 },
    { s: 2262, len: 15, to: 52, tight: true }, { s: 2281, len: 24, to: -52, tight: true }, { s: 2309, len: 12, to: 0 },
    // boulder maze and the slot
    { s: 2470, len: 25, to: 15 }, { s: 2505, len: 20, to: -10 }, { s: 2535, len: 15, to: 0 },
    { s: 2788, len: 15, to: -52, tight: true }, { s: 2807, len: 24, to: 50, tight: true }, { s: 2835, len: 12, to: 0 },
    // the plunge
    { s: 2850, len: 50, to: 45 }, { s: 2915, len: 50, to: -45 }, { s: 2975, len: 18, to: 0 },
    { s: 3125, len: 15, to: 55, tight: true }, { s: 3144, len: 24, to: -55, tight: true }, { s: 3172, len: 12, to: 0 },
    { s: 3205, len: 30, to: -30 }, { s: 3270, len: 25, to: 0 },                                             // along the cliff edge
    { s: 3460, len: 15, to: -52, tight: true }, { s: 3479, len: 24, to: 52, tight: true }, { s: 3507, len: 12, to: 0 },
  ],
  wiggles: [
    { s: 250, len: 250, amp: 8, period: 56 },
    { s: 1380, len: 300, amp: 5, period: 70 },
    { s: 2350, len: 180, amp: 18, period: 120 },
    { s: 2840, len: 340, amp: 6, period: 80 },
  ],
  sections: [
    { type: 'ridge', s: 30, len: 190, hw: 4.0, sides: 'right', depth: 40 },
    { type: 'split', s: 330, len: 110, hw: 11 },
    { type: 'wide', s: 505, len: 380, hw: 7.5 },
    { type: 'ridge', s: 1115, len: 255, hw: 3.0, sides: 'both', depth: 45 },
    { type: 'ridge', s: 1395, len: 150, hw: 3.8, sides: 'left', depth: 40 },
    { type: 'split', s: 2140, len: 110, hw: 11 },
    { type: 'wide', s: 2330, len: 210, hw: 13 },
    { type: 'narrow', s: 2560, len: 130, hw: 3.0 },
    { type: 'ridge', s: 3200, len: 120, hw: 3.6, sides: 'right', depth: 40 },
  ],
  platforms: [
    { s: 337, d: 6.5, width: 3.8, h: 4.6, ramp: 18, step: 0.6, decks: [[14, 6], [14, 6], [14, 0]] },
  ],
  bridges: [{ s: 1150, len: 16, width: 3.0 }, { s: 1250, len: 18, width: 3.0 }, { s: 1330, len: 14, width: 3.0 }],
  arches: [{ s: 1545 }, { s: 3420 }],

  features: [
    // cliff top
    { type: 'kicker', s: 160, len: 10, h: 1.3 },
    { type: 'drop', s: 232, h: 2.4 },
    // mega chute
    { type: 'steep', s: 520, len: 380, grade: 0.58 },
    { type: 'rollers', s: 530, len: 40, h: 0.6, n: 5 },
    { type: 'kicker', s: 600, len: 11, h: 1.5 },
    { type: 'kicker', s: 680, len: 12, h: 1.8 },
    { type: 'kicker', s: 760, len: 13, h: 2.0 },
    { type: 'drop', s: 840, h: 3.0 },
    // double knife ridge
    { type: 'drop', s: 1580, h: 2.8 },
    // switchback wall: a flatter shoulder scrubs speed before the first bend
    { type: 'climb', s: 1672, len: 45, grade: 0.1 },
    { type: 'drop', s: 2066, h: 3.0 },
    // boulder maze and the slot
    { type: 'kicker', s: 2400, len: 10, h: 1.3 },
    { type: 'drop', s: 2720, h: 3.2 },
    // the plunge
    { type: 'steep', s: 2850, len: 260, grade: 0.55 },
    { type: 'kicker', s: 3010, len: 12, h: 1.8 },
    { type: 'log', s: 3016, full: true },
    { type: 'drop', s: 3085, h: 3.4 },
    { type: 'kicker', s: 3360, len: 14, h: 2.1 },

    // obstacles
    { type: 'garden', s: 940, len: 30 },
    { type: 'sand', s: 1010, len: 25 },
    // the second split: a rock garden on the main line, or a jump line on the right that kicks over a band of sand
    { type: 'garden', s: 2150, len: 40, d0: -11, d1: -2, line: -6 },
    { type: 'kicker', s: 2164, len: 10, h: 1.6, d0: 3, d1: 9 },
    { type: 'sand', s: 2166, len: 16, d0: 2.5, d1: 10 },
    { type: 'boulder', s: 2355, d: 4, r: 1.6 },
    { type: 'boulder', s: 2368, d: -5, r: 1.5 },
    { type: 'boulder', s: 2436, d: -2, r: 1.8 },
    { type: 'boulder', s: 2452, d: 5, r: 1.6 },
    { type: 'boulder', s: 2470, d: -6, r: 1.5 },
    { type: 'boulder', s: 2488, d: 1, r: 1.7 },
    { type: 'boulder', s: 2508, d: 7, r: 1.4 },
    { type: 'boulder', s: 2522, d: -3, r: 1.6 },
    { type: 'log', s: 2582, side: 1 },
    { type: 'log', s: 2622, side: -1 },
    { type: 'log', s: 2662, side: 1 },
    { type: 'garden', s: 2755, len: 28 },
    { type: 'sand', s: 3040, len: 25 },
  ],

  // [gold, silver, bronze] per stretch, from the test bots riding each stretch from a standing start at its
  // checkpoint (rolling in at speed from the stretch before is the head start that makes them easier)
  medals: [
    [23.4, 27.5, 29.9],
    [24.9, 30.3, 32.0],
    [25.2, 29.8, 30.8],
    [36.3, 37.4, 47.0],
    [34.5, 39.2, 45.7],
    [36.8, 40.8, 46.8],
  ],
};
