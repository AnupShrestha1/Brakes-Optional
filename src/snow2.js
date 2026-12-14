// Snow · Route 2 — longer, narrower and steeper than Route 1, 4.2 km. Same format as snow1.js.
//
//   0-640      Bobsled run        long banked sweepers with ice in a bend, a kicker, a drop, powder
//   640-1305   Cornice traverse   360 m along a windy ridge with ice on the inside, an arch, a big drop, a tight S, powder
//   1305-1990  Avalanche chute    steep through a field of boulders, a huge kicker, a 3.6 m drop, a sweeper into powder,
//                                 then a frozen lake: flat, wide and all ice
//   1990-2760  Ice falls          three drops one after another, a gorge with two skinny bridges, a kicker, a powder bog
//   2760-3360  Switchback face    six hard bends with ice on one side, a drop, a split with a platform line
//   3360-4200  Down to the valley steep along a cliff: the biggest drop, a huge kicker, ice, a drop, a wide S, powder

export default {
  id: 'snow-2',
  mountain: 'Snow',
  theme: 'snow',
  name: 'Route 2',
  length: 4200,
  checkpoints: [0, 640, 1305, 1990, 2760, 3360, 4200], // about 28-42 s of careful riding each, on calm ground
  trailHalf: 3.5,
  wind: 3.8,

  grade: { base: 0.55, wave1: 0.07, wave2: 0.06, checkpoint: 0.18 },

  turns: [
    // bobsled run
    { s: 30, len: 40, to: 35 }, { s: 85, len: 45, to: -35 }, { s: 145, len: 45, to: 35 }, { s: 205, len: 45, to: -30 }, { s: 265, len: 30, to: 0 },
    { s: 355, len: 20, to: 15 }, { s: 378, len: 20, to: 0 },
    { s: 445, len: 30, to: -30 }, { s: 485, len: 30, to: 25 }, { s: 525, len: 20, to: 0 },
    { s: 560, len: 30, to: 20 }, { s: 600, len: 25, to: 0 },
    // cornice traverse
    { s: 665, len: 40, to: -20 }, { s: 725, len: 40, to: 15 }, { s: 785, len: 40, to: -15 }, { s: 845, len: 40, to: 20 },
    { s: 905, len: 40, to: -10 }, { s: 965, len: 30, to: 0 },
    { s: 1065, len: 22, to: 40, tight: true }, { s: 1091, len: 28, to: -40, tight: true }, { s: 1123, len: 12, to: 0 },
    { s: 1190, len: 30, to: -25 }, { s: 1230, len: 30, to: 20 }, { s: 1270, len: 20, to: 0 },
    // avalanche chute and the frozen lake
    { s: 1340, len: 40, to: -12 }, { s: 1400, len: 40, to: 12 }, { s: 1460, len: 40, to: -10 }, { s: 1520, len: 30, to: 0 },
    { s: 1610, len: 20, to: 12 }, { s: 1632, len: 12, to: 0 },
    { s: 1685, len: 50, to: -40 }, { s: 1745, len: 50, to: 35 }, { s: 1805, len: 20, to: 0 },
    { s: 1880, len: 40, to: 15 }, { s: 1935, len: 30, to: 0 },
    // ice falls
    { s: 2065, len: 20, to: 20 }, { s: 2088, len: 15, to: 0 },
    { s: 2145, len: 20, to: -20 }, { s: 2168, len: 15, to: 0 },
    { s: 2225, len: 20, to: 15 }, { s: 2250, len: 12, to: 0 },                                     // bridges 2290, 2380
    { s: 2322, len: 18, to: -12 }, { s: 2342, len: 16, to: 0 },
    { s: 2420, len: 30, to: 25 }, { s: 2460, len: 30, to: -20 }, { s: 2500, len: 20, to: 0 },
    { s: 2580, len: 20, to: -30 }, { s: 2610, len: 25, to: 20 }, { s: 2645, len: 15, to: 0 },
    // switchback face
    { s: 2775, len: 24, to: 50, tight: true },
    { s: 2803, len: 24, to: -60, tight: true }, { s: 2837, len: 24, to: 60, tight: true }, { s: 2871, len: 24, to: -60, tight: true },
    { s: 2905, len: 24, to: 60, tight: true }, { s: 2939, len: 24, to: -55, tight: true },
    { s: 2967, len: 12, to: 0 },
    { s: 3000, len: 30, to: 20 }, { s: 3040, len: 30, to: 0 },
    { s: 3260, len: 20, to: -30 }, { s: 3290, len: 20, to: 30 }, { s: 3320, len: 15, to: 0 },
    // down to the valley
    { s: 3380, len: 30, to: 15 }, { s: 3415, len: 25, to: 0 },
    { s: 3485, len: 30, to: 32 }, { s: 3519, len: 30, to: -32 }, { s: 3553, len: 10, to: 0 },
    { s: 3630, len: 30, to: -25 }, { s: 3670, len: 30, to: 20 }, { s: 3710, len: 20, to: 0 },
    { s: 3800, len: 30, to: 35 }, { s: 3834, len: 30, to: -35 }, { s: 3868, len: 12, to: 0 },
    { s: 3950, len: 40, to: 20 }, { s: 4000, len: 40, to: -20 }, { s: 4050, len: 40, to: 15 }, { s: 4100, len: 40, to: 0 },
  ],
  wiggles: [],
  sections: [
    { type: 'ridge', s: 660, len: 360, hw: 3.2, sides: 'right', depth: 60 },
    { type: 'wide', s: 1330, len: 300, hw: 9 },
    { type: 'wide', s: 1850, len: 120, hw: 12 },
    { type: 'ridge', s: 2260, len: 200, hw: 2.9, sides: 'both', depth: 65 },
    { type: 'split', s: 3140, len: 120, hw: 11 },
    { type: 'ridge', s: 3400, len: 250, hw: 3.2, sides: 'left', depth: 60 },
  ],
  platforms: [
    { s: 3147, d: 6.5, width: 2.4, h: 4.4, ramp: 28, step: 0.6, decks: [[14, 6], [14, 6], [14, 0]] },
  ],
  bridges: [{ s: 2290, len: 16, width: 2.6 }, { s: 2380, len: 18, width: 2.6 }],
  arches: [{ s: 900 }, { s: 3950 }],

  features: [
    // bobsled run
    { type: 'ice', s: 100, len: 20 },
    { type: 'kicker', s: 330, len: 10, h: 1.5 },
    { type: 'drop', s: 420, h: 3.0 },
    { type: 'powder', s: 460, len: 25 },
    // cornice traverse
    { type: 'ice', s: 760, len: 18, d0: -6, d1: 0 },
    { type: 'drop', s: 1040, h: 3.2 },
    { type: 'powder', s: 1150, len: 25 },
    // avalanche chute
    { type: 'steep', s: 1320, len: 380, grade: 0.6 },
    { type: 'boulder', s: 1370, d: 3, r: 1.5 },
    { type: 'boulder', s: 1410, d: -3, r: 1.5 },
    { type: 'boulder', s: 1450, d: 3.5, r: 1.6 },
    { type: 'boulder', s: 1490, d: -3, r: 1.5 },
    { type: 'boulder', s: 1530, d: 3, r: 1.5 },
    { type: 'kicker', s: 1580, len: 12, h: 2.0 },
    { type: 'drop', s: 1660, h: 3.6 },
    { type: 'powder', s: 1700, len: 30, d0: 0.3, d1: 6 },
    // the frozen lake
    { type: 'climb', s: 1840, len: 120, grade: 0.08 },
    { type: 'ice', s: 1860, len: 90 },
    // ice falls
    { type: 'drop', s: 2040, h: 2.8 },
    { type: 'drop', s: 2120, h: 3.0 },
    { type: 'drop', s: 2200, h: 3.2 },
    { type: 'kicker', s: 2550, len: 12, h: 1.9 },
    // switchback face
    { type: 'climb', s: 2690, len: 70, grade: 0.05 },
    { type: 'powder', s: 2740, len: 26 },
    { type: 'ice', s: 2819, len: 14, d0: 0.5, d1: 6 },
    { type: 'ice', s: 2889, len: 14, d0: -6, d1: -0.5 },
    { type: 'drop', s: 3090, h: 3.4 },
    // down to the valley
    { type: 'steep', s: 3380, len: 370, grade: 0.62 },
    { type: 'drop', s: 3460, h: 3.8 },
    { type: 'kicker', s: 3600, len: 14, h: 2.3 },
    { type: 'ice', s: 3640, len: 20, d0: -6, d1: 0 },
    { type: 'drop', s: 3770, h: 3.6 },
    { type: 'powder', s: 3900, len: 25 },
  ],

  // [gold, silver, bronze] per stretch, from the test bots riding each stretch from a standing start at its
  // checkpoint (rolling in at speed from the stretch before is the head start that makes them easier)
  medals: [
    [28.5, 34.1, 35.1],
    [28.1, 34.0, 37.0],
    [28.7, 37.0, 38.0],
    [30.6, 38.7, 39.8],
    [37.7, 42.1, 48.5],
    [32.9, 42.3, 45.7],
  ],
};
