// Volcano · Route 1 — down the flank of a live volcano, 3.8 km. Same format as rocky1.js.
// Ash slides like sand and drags like mud; lava glows in the gorges under the bridges.
//
//   0-620      Crater rim         sweepers round the rim, a kicker, a drop, a patch of loose ash
//   620-1250   Lava gorge         two bridges over the lava, a narrow basalt slot, a kicker, ash in a bend
//   1250-1900  Basalt steps       steep: three drops in a row, boulders, a split with a jump line over ash
//   1900-2550  Ash slope          a wide slope of ash with a firm line through it, a kicker, a drop
//   2550-3150  Fumarole bends     six hard bends with ash on the outside, a drop
//   3150-3800  Lava run-out       along a ridge above the lava, a kicker, a big drop, a wide S, through a basalt arch

export default {
  id: 'volcano-1',
  mountain: 'Volcano',
  theme: 'volcano',
  name: 'Route 1',
  length: 3800,
  checkpoints: [0, 620, 1250, 1900, 2550, 3150, 3800],
  trailHalf: 3.8,
  wind: 2.0,

  grade: { base: 0.54, wave1: 0.07, wave2: 0.05, checkpoint: 0.18 },

  turns: [
    // crater rim
    { s: 30, len: 50, to: 30 }, { s: 95, len: 55, to: -30 }, { s: 165, len: 40, to: 0 },
    { s: 290, len: 30, to: 25 }, { s: 330, len: 30, to: 0 },
    { s: 430, len: 30, to: -25 }, { s: 470, len: 30, to: 25 }, { s: 510, len: 25, to: 0 },
    { s: 545, len: 25, to: -15 }, { s: 578, len: 20, to: 0 },
    // lava gorge (bridges 760, 880)
    { s: 650, len: 40, to: 20 }, { s: 700, len: 30, to: 0 },
    { s: 815, len: 22, to: -15 }, { s: 840, len: 14, to: 0 },
    { s: 920, len: 30, to: 30, tight: true }, { s: 955, len: 30, to: -30, tight: true }, { s: 990, len: 20, to: 0 },
    { s: 1115, len: 35, to: -35 }, { s: 1160, len: 35, to: 30 }, { s: 1205, len: 25, to: 0 },
    // basalt steps
    { s: 1275, len: 25, to: 12 }, { s: 1302, len: 10, to: 0 },
    { s: 1550, len: 40, to: -30 }, { s: 1600, len: 40, to: 25 }, { s: 1645, len: 20, to: 0 },
    { s: 1800, len: 35, to: 25 }, { s: 1845, len: 30, to: 0 },
    // ash slope
    { s: 1925, len: 50, to: -20 }, { s: 1990, len: 50, to: 20 }, { s: 2055, len: 40, to: 0 },
    { s: 2235, len: 30, to: 25 }, { s: 2275, len: 30, to: -20 }, { s: 2315, len: 20, to: 0 },
    { s: 2420, len: 40, to: 25 }, { s: 2470, len: 40, to: -20 }, { s: 2515, len: 15, to: 0 },
    // fumarole bends
    { s: 2575, len: 26, to: 40, tight: true },
    { s: 2603, len: 24, to: -55, tight: true }, { s: 2637, len: 24, to: 55, tight: true }, { s: 2671, len: 24, to: -55, tight: true },
    { s: 2705, len: 24, to: 55, tight: true }, { s: 2739, len: 24, to: -50, tight: true },
    { s: 2767, len: 12, to: 0 },
    { s: 2820, len: 35, to: 25 }, { s: 2865, len: 35, to: -20 }, { s: 2905, len: 25, to: 0 },
    { s: 3070, len: 30, to: 20 }, { s: 3105, len: 25, to: 0 },
    // lava run-out
    { s: 3175, len: 40, to: -15 }, { s: 3225, len: 40, to: 15 }, { s: 3275, len: 40, to: 0 },
    { s: 3440, len: 30, to: -25 }, { s: 3478, len: 25, to: 0 },
    { s: 3600, len: 40, to: 35 }, { s: 3648, len: 40, to: -35 }, { s: 3696, len: 30, to: 0 },
  ],
  wiggles: [],
  sections: [
    { type: 'narrow', s: 900, len: 120, hw: 3.0 },
    { type: 'split', s: 1680, len: 110, hw: 11 },
    { type: 'wide', s: 1910, len: 260, hw: 10 },
    { type: 'ridge', s: 3160, len: 260, hw: 3.4, sides: 'left', depth: 55 },
  ],
  platforms: [],
  bridges: [{ s: 760, len: 16, width: 2.8 }, { s: 880, len: 16, width: 2.7 }],
  arches: [{ s: 3740 }],

  features: [
    // crater rim
    { type: 'kicker', s: 260, len: 10, h: 1.5 },
    { type: 'drop', s: 400, h: 2.8 },
    { type: 'ash', s: 440, len: 24, d0: 0, d1: 6 },
    // lava gorge
    { type: 'kicker', s: 1080, len: 12, h: 1.8 },
    { type: 'ash', s: 1160, len: 26, d0: -6, d1: 0 },
    // basalt steps
    { type: 'steep', s: 1310, len: 230, grade: 0.6 },
    { type: 'drop', s: 1340, h: 3.0 },
    { type: 'drop', s: 1420, h: 3.2 },
    { type: 'drop', s: 1500, h: 3.4 },
    { type: 'boulder', s: 1380, d: 2.5, r: 1.4 },
    { type: 'boulder', s: 1460, d: -2.5, r: 1.4 },
    // the split: a rock garden on the main line, or a jump line on the right over a band of ash
    { type: 'garden', s: 1690, len: 40, d0: -11, d1: -2, line: -6 },
    { type: 'kicker', s: 1704, len: 10, h: 1.6, d0: 3, d1: 9 },
    { type: 'ash', s: 1706, len: 16, d0: 2.5, d1: 10 },
    // ash slope: loose ash both sides of a firm line down the middle
    { type: 'ash', s: 1930, len: 200, d0: -10, d1: -1.5 },
    { type: 'ash', s: 1930, len: 200, d0: 1.5, d1: 10 },
    { type: 'kicker', s: 2190, len: 12, h: 1.9 },
    { type: 'drop', s: 2380, h: 3.2 },
    // fumarole bends: a short climb scrubs your speed first
    { type: 'climb', s: 2480, len: 70, grade: 0.06 },
    { type: 'ash', s: 2610, len: 14, d0: 0.5, d1: 6 },
    { type: 'ash', s: 2678, len: 14, d0: -6, d1: -0.5 },
    { type: 'drop', s: 3010, h: 3.0 },
    // lava run-out
    { type: 'steep', s: 3300, len: 300, grade: 0.6 },
    { type: 'kicker', s: 3400, len: 14, h: 2.2 },
    { type: 'drop', s: 3540, h: 3.8 },
    { type: 'ash', s: 3660, len: 25 },
  ],

  // [gold, silver, bronze] per stretch, from the test bots riding each stretch from a standing start at its
  // checkpoint (rolling in at speed from the stretch before is the head start that makes them easier)
  medals: [
    [26.0, 32.3, 33.3],
    [25.7, 32.3, 33.5],
    [26.6, 33.6, 34.6],
    [26.4, 32.9, 33.9],
    [33.2, 37.2, 42.2],
    [26.3, 33.7, 34.7],
  ],
};
