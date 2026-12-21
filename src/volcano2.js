// Volcano · Route 2 — longer, narrower and steeper than Route 1, 4.2 km. Same format as rocky1.js.
//
//   0-660      Ash chute          a wide chute of loose ash with one firm line, a kicker, a drop
//   660-1320   Lava tubes         narrow slots, a tight S, two drops, ash in the bends, under a basalt arch
//   1320-2000  Obsidian ridge     along a knife-edge ridge in the wind, a big kicker, a drop
//   2000-2700  Lava river          three skinny bridges over the lava, then a split with a platform line
//   2700-3400  Switchback face    a climb, seven hard bends with ash on the outside, a drop
//   3400-4200  Eruption run       steep: two big drops, a huge kicker, ash, a wide S, through a second arch

export default {
  id: 'volcano-2',
  mountain: 'Volcano',
  theme: 'volcano',
  name: 'Route 2',
  length: 4200,
  checkpoints: [0, 660, 1320, 2000, 2700, 3400, 4200],
  trailHalf: 3.5,
  wind: 3.2,

  grade: { base: 0.55, wave1: 0.07, wave2: 0.06, checkpoint: 0.18 },

  turns: [
    // ash chute
    { s: 30, len: 45, to: 20 }, { s: 90, len: 45, to: -20 }, { s: 150, len: 45, to: 15 }, { s: 205, len: 40, to: 0 },
    { s: 345, len: 30, to: -25 }, { s: 385, len: 30, to: 20 }, { s: 420, len: 12, to: 0 },
    { s: 490, len: 35, to: 30 }, { s: 535, len: 35, to: -25 }, { s: 580, len: 30, to: 0 },
    // lava tubes
    { s: 690, len: 30, to: -20 }, { s: 730, len: 30, to: 0 },
    { s: 838, len: 28, to: 30, tight: true }, { s: 870, len: 32, to: -30, tight: true }, { s: 906, len: 14, to: 0 },
    { s: 930, len: 30, to: 20 }, { s: 965, len: 15, to: 0 },
    { s: 1035, len: 30, to: -25 }, { s: 1070, len: 12, to: 0 },
    { s: 1135, len: 30, to: 30 }, { s: 1175, len: 30, to: -30 }, { s: 1215, len: 30, to: 20 }, { s: 1255, len: 25, to: 0 },
    // obsidian ridge
    { s: 1350, len: 40, to: -15 }, { s: 1410, len: 40, to: 15 }, { s: 1470, len: 40, to: -12 }, { s: 1530, len: 40, to: 12 },
    { s: 1590, len: 40, to: -10 }, { s: 1650, len: 30, to: 0 },
    { s: 1780, len: 25, to: 25 }, { s: 1812, len: 25, to: 0 },
    { s: 1910, len: 30, to: -25 }, { s: 1945, len: 25, to: 0 },
    // lava river (bridges 2080, 2170, 2260; platform line 2427)
    { s: 2020, len: 22, to: 15 }, { s: 2044, len: 8, to: 0 },
    { s: 2112, len: 16, to: -12 }, { s: 2130, len: 12, to: 0 },
    { s: 2205, len: 14, to: 12 }, { s: 2221, len: 11, to: 0 },
    { s: 2300, len: 30, to: -25 }, { s: 2340, len: 30, to: 20 }, { s: 2378, len: 18, to: 0 },
    { s: 2545, len: 30, to: -20 }, { s: 2580, len: 25, to: 0 },
    // switchback face
    { s: 2720, len: 24, to: 40, tight: true },
    { s: 2748, len: 24, to: -55, tight: true }, { s: 2782, len: 24, to: 60, tight: true }, { s: 2816, len: 24, to: -60, tight: true },
    { s: 2850, len: 24, to: 60, tight: true }, { s: 2884, len: 24, to: -60, tight: true }, { s: 2918, len: 24, to: 50, tight: true },
    { s: 2946, len: 12, to: 0 },
    { s: 3000, len: 35, to: -25 }, { s: 3045, len: 35, to: 20 }, { s: 3085, len: 25, to: 0 },
    { s: 3180, len: 30, to: 25 }, { s: 3220, len: 30, to: -20 }, { s: 3258, len: 15, to: 0 },
    // eruption run
    { s: 3425, len: 30, to: -20 }, { s: 3460, len: 15, to: 0 },
    { s: 3540, len: 30, to: 25 }, { s: 3578, len: 30, to: -25 }, { s: 3612, len: 10, to: 0 },
    { s: 3690, len: 30, to: 20 }, { s: 3725, len: 15, to: 0 },
    { s: 3850, len: 40, to: -35 }, { s: 3900, len: 40, to: 35 }, { s: 3950, len: 40, to: -25 }, { s: 4000, len: 40, to: 0 },
    { s: 4060, len: 30, to: 15 }, { s: 4100, len: 30, to: 0 },
  ],
  wiggles: [],
  sections: [
    { type: 'wide', s: 40, len: 200, hw: 9 },
    { type: 'narrow', s: 820, len: 160, hw: 2.9 },
    { type: 'ridge', s: 1340, len: 340, hw: 3.0, sides: 'both', depth: 60 },
    { type: 'split', s: 2420, len: 120, hw: 11 },
    { type: 'ridge', s: 3420, len: 220, hw: 3.2, sides: 'right', depth: 55 },
  ],
  platforms: [
    { s: 2427, d: 6.5, width: 2.4, h: 4.4, ramp: 28, step: 0.6, decks: [[14, 6], [14, 6], [14, 0]] },
  ],
  bridges: [{ s: 2080, len: 16, width: 2.6 }, { s: 2170, len: 18, width: 2.5 }, { s: 2260, len: 14, width: 2.5 }],
  arches: [{ s: 760 }, { s: 4130 }],

  features: [
    // ash chute
    { type: 'ash', s: 50, len: 180, d0: -9, d1: -1.5 },
    { type: 'ash', s: 50, len: 180, d0: 1.5, d1: 9 },
    { type: 'kicker', s: 300, len: 12, h: 1.8 },
    { type: 'drop', s: 455, h: 3.2 },
    { type: 'ash', s: 520, len: 24, d0: -6, d1: 0 },
    // lava tubes
    { type: 'ash', s: 860, len: 16, d0: 0.5, d1: 6 },
    { type: 'drop', s: 1005, h: 3.0 },
    { type: 'drop', s: 1100, h: 3.3 },
    { type: 'ash', s: 1180, len: 20, d0: -6, d1: 0 },
    // obsidian ridge
    { type: 'kicker', s: 1740, len: 14, h: 2.2 },
    { type: 'drop', s: 1880, h: 3.4 },
    // the split after the bridges: rock garden on the main line, or the platform line
    { type: 'garden', s: 2440, len: 60, d0: -11, d1: -2, line: -6 },
    // switchback face
    { type: 'climb', s: 2620, len: 80, grade: 0.06 },
    { type: 'ash', s: 2764, len: 14, d0: 0.5, d1: 6 },
    { type: 'ash', s: 2832, len: 14, d0: 0.5, d1: 6 },
    { type: 'ash', s: 2866, len: 14, d0: -6, d1: -0.5 },
    { type: 'drop', s: 3135, h: 3.2 },
    // eruption run
    { type: 'steep', s: 3420, len: 400, grade: 0.62 },
    { type: 'drop', s: 3505, h: 3.6 },
    { type: 'drop', s: 3655, h: 3.8 },
    { type: 'kicker', s: 3800, len: 14, h: 2.4 },
    { type: 'ash', s: 3940, len: 30 },
  ],

  // [gold, silver, bronze] per stretch, from the test bots riding each stretch from a standing start at its
  // checkpoint (rolling in at speed from the stretch before is the head start that makes them easier)
  medals: [
    [27.0, 34.0, 35.0],
    [26.9, 33.6, 35.2],
    [26.6, 34.5, 35.5],
    [27.6, 35.5, 36.5],
    [41.5, 46.7, 52.9],
    [31.5, 40.5, 42.0],
  ],
};
