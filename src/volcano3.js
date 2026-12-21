// Volcano · Route 3 — the last and hardest route in the game, from the crater to the sea of lava below, 4.6 km.
// Same format as rocky1.js.
//
//   0-760      Crater rim         a narrow rim, a knife-edge ridge, a bridge over the crater lava, a kicker
//   760-1420   Lava cascade       very steep: three drops in a row, a wide ash field with one firm line, a big kicker
//   1420-2120  Basalt columns     a wide field of columns to weave through, then a split with a jump line over ash
//   2120-2760  Fumarole ladder    a climb, eight hard bends with ash on the outside, a 3.4 m drop
//   2760-3600  Lava lake          four skinny bridges over the lava, the skinniest platform line, an ash slot
//   3600-4600  Final eruption     steepest of all along a cliff: drops of 3.6, 4 and 3.8 m, the biggest kicker, a wide S

export default {
  id: 'volcano-3',
  mountain: 'Volcano',
  theme: 'volcano',
  name: 'Route 3',
  length: 4600,
  checkpoints: [0, 760, 1420, 2120, 2760, 3600, 4600],
  trailHalf: 3.3,
  wind: 3.8,

  grade: { base: 0.57, wave1: 0.07, wave2: 0.06, checkpoint: 0.18 },

  turns: [
    // crater rim (bridge 520)
    { s: 30, len: 40, to: 25 }, { s: 85, len: 40, to: -25 }, { s: 140, len: 30, to: 0 },
    { s: 200, len: 40, to: -12 }, { s: 260, len: 40, to: 12 }, { s: 320, len: 40, to: -10 }, { s: 380, len: 40, to: 10 }, { s: 440, len: 30, to: 0 },
    { s: 560, len: 25, to: 20 }, { s: 592, len: 14, to: 0 },
    { s: 680, len: 30, to: -25 }, { s: 715, len: 20, to: 0 },
    // lava cascade
    { s: 790, len: 18, to: 12 }, { s: 812, len: 12, to: 0 },
    { s: 1015, len: 35, to: -20 }, { s: 1060, len: 35, to: 20 }, { s: 1105, len: 35, to: -15 }, { s: 1150, len: 30, to: 0 },
    { s: 1190, len: 30, to: 20 }, { s: 1230, len: 30, to: 0 },
    { s: 1340, len: 30, to: -25 }, { s: 1378, len: 22, to: 0 },
    // basalt columns
    { s: 1440, len: 40, to: 12 }, { s: 1500, len: 40, to: -12 }, { s: 1560, len: 40, to: 10 }, { s: 1620, len: 30, to: 0 },
    { s: 1700, len: 40, to: -30 }, { s: 1750, len: 40, to: 25 }, { s: 1800, len: 30, to: 0 },
    { s: 2025, len: 30, to: 20 }, { s: 2062, len: 25, to: 0 },
    // fumarole ladder
    { s: 2215, len: 24, to: 40, tight: true },
    { s: 2243, len: 24, to: -55, tight: true }, { s: 2277, len: 24, to: 60, tight: true }, { s: 2311, len: 24, to: -60, tight: true },
    { s: 2345, len: 24, to: 60, tight: true }, { s: 2379, len: 24, to: -60, tight: true }, { s: 2413, len: 24, to: 60, tight: true },
    { s: 2447, len: 24, to: -50, tight: true },
    { s: 2475, len: 12, to: 0 },
    { s: 2530, len: 35, to: 25 }, { s: 2575, len: 35, to: -20 }, { s: 2615, len: 25, to: 0 },
    // lava lake (bridges 2830, 2915, 3000, 3085; platform line 3227)
    { s: 2780, len: 14, to: -12 }, { s: 2795, len: 10, to: 0 },
    { s: 2863, len: 12, to: 10 }, { s: 2876, len: 12, to: 0 },
    { s: 2949, len: 12, to: -10 }, { s: 2962, len: 12, to: 0 },
    { s: 3032, len: 12, to: 10 }, { s: 3045, len: 12, to: 0 },
    { s: 3120, len: 30, to: -20 }, { s: 3155, len: 25, to: 0 },
    { s: 3345, len: 30, to: 25 }, { s: 3385, len: 30, to: -20 }, { s: 3425, len: 20, to: 0 },
    { s: 3490, len: 30, to: 20 }, { s: 3530, len: 30, to: 0 },
    // final eruption
    { s: 3625, len: 25, to: -15 }, { s: 3652, len: 10, to: 0 },
    { s: 3720, len: 30, to: 30 }, { s: 3760, len: 30, to: -30 }, { s: 3800, len: 25, to: 0 },
    { s: 3900, len: 30, to: -25 }, { s: 3940, len: 30, to: 20 }, { s: 3975, len: 25, to: 0 },
    { s: 4100, len: 30, to: 25 }, { s: 4140, len: 30, to: -20 }, { s: 4180, len: 20, to: 0 },
    { s: 4290, len: 40, to: -35 }, { s: 4340, len: 40, to: 35 }, { s: 4390, len: 40, to: -25 }, { s: 4440, len: 40, to: 0 },
  ],
  wiggles: [],
  sections: [
    { type: 'narrow', s: 30, len: 140, hw: 3.0 },
    { type: 'ridge', s: 190, len: 270, hw: 2.9, sides: 'both', depth: 60 },
    { type: 'wide', s: 1010, len: 170, hw: 9 },
    { type: 'wide', s: 1430, len: 400, hw: 11 },
    { type: 'split', s: 1900, len: 110, hw: 11 },
    { type: 'split', s: 3220, len: 120, hw: 11 },
    { type: 'ridge', s: 3620, len: 300, hw: 3.1, sides: 'left', depth: 60 },
  ],
  platforms: [
    { s: 3227, d: 6.5, width: 2.2, h: 4.6, ramp: 30, step: 0.6, decks: [[14, 6], [14, 6], [14, 0]] },
  ],
  bridges: [{ s: 520, len: 16, width: 2.6 }, { s: 2830, len: 16, width: 2.5 }, { s: 2915, len: 18, width: 2.4 }, { s: 3000, len: 16, width: 2.4 }, { s: 3085, len: 14, width: 2.5 }],
  arches: [{ s: 1650 }, { s: 4500 }],

  features: [
    // crater rim
    { type: 'ash', s: 60, len: 30, d0: -3, d1: 0 },
    { type: 'kicker', s: 650, len: 12, h: 1.9 },
    // lava cascade
    { type: 'steep', s: 820, len: 360, grade: 0.62 },
    { type: 'drop', s: 850, h: 3.2 },
    { type: 'drop', s: 920, h: 3.4 },
    { type: 'drop', s: 990, h: 3.6 },
    { type: 'ash', s: 1020, len: 150, d0: -9, d1: -1.4 },
    { type: 'ash', s: 1020, len: 150, d0: 1.4, d1: 9 },
    { type: 'kicker', s: 1300, len: 14, h: 2.3 },
    // basalt columns: weave through
    { type: 'boulder', s: 1460, d: 3, r: 1.6 }, { type: 'boulder', s: 1495, d: -4, r: 1.7 },
    { type: 'boulder', s: 1530, d: 1, r: 1.5 }, { type: 'boulder', s: 1570, d: -2, r: 1.6 },
    { type: 'boulder', s: 1605, d: 4, r: 1.7 }, { type: 'boulder', s: 1640, d: -1, r: 1.5 },
    { type: 'boulder', s: 1690, d: 3, r: 1.6 }, { type: 'boulder', s: 1735, d: -3, r: 1.6 },
    { type: 'boulder', s: 1775, d: -5, r: 1.5 },
    // the split: rock garden on the main line, or a jump line on the right over ash
    { type: 'garden', s: 1910, len: 40, d0: -11, d1: -2, line: -6 },
    { type: 'kicker', s: 1924, len: 10, h: 1.7, d0: 3, d1: 9 },
    { type: 'ash', s: 1926, len: 18, d0: 2.5, d1: 10 },
    // fumarole ladder
    { type: 'climb', s: 2130, len: 80, grade: 0.06 },
    { type: 'ash', s: 2259, len: 14, d0: 0.5, d1: 6 },
    { type: 'ash', s: 2327, len: 14, d0: 0.5, d1: 6 },
    { type: 'ash', s: 2395, len: 14, d0: 0.5, d1: 6 },
    { type: 'ash', s: 2361, len: 14, d0: -6, d1: -0.5 },
    { type: 'drop', s: 2680, h: 3.4 },
    // lava lake
    { type: 'garden', s: 3240, len: 60, d0: -11, d1: -2, line: -6 },
    { type: 'ash', s: 3440, len: 40, d0: -3, d1: 0 },
    // final eruption
    { type: 'steep', s: 3620, len: 420, grade: 0.64 },
    { type: 'drop', s: 3680, h: 3.6 },
    { type: 'drop', s: 3860, h: 4.0 },
    { type: 'drop', s: 4060, h: 3.8 },
    { type: 'kicker', s: 4250, len: 14, h: 2.5 },
    { type: 'ash', s: 4380, len: 30 },
  ],

  // [gold, silver, bronze] per stretch, from the test bots riding each stretch from a standing start at its
  // checkpoint (rolling in at speed from the stretch before is the head start that makes them easier)
  medals: [
    [29.5, 38.8, 39.8],
    [26.3, 33.6, 34.6],
    [27.1, 35.6, 36.6],
    [47.3, 50.3, 56.4],
    [31.6, 42.1, 43.1],
    [38.4, 50.4, 51.6],
  ],
};
