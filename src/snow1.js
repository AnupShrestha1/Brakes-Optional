// Snow · Route 1 — harder than anything on Cliffs: packed snow with ice that barely grips and powder that bogs
// you down, windy ridges, big drops, 4.0 km. Same format as rocky1.js, plus (wind as on Cliffs):
//   ice    { s, len, d0?, d1? }  almost no grip: you slide wide (and nothing slows you)
//   powder { s, len, d0?, d1? }  deep snow: slows you down hard and throws up spray
//
//   0-680      Cornice            a windy ridge with a cliff on the left, the first ice, a kicker, a drop, powder, a tight S
//   680-1315   Ice chute          steep: ice patches, a big kicker, a 3.2 m drop, an icy sweeper, a tight S, powder
//   1315-1748  Glacier bridges    a knife ridge with three skinny bridges, a drop, a flat powder bog
//   1748-2450  Avalanche ladder   six hard bends with ice on one side, a big drop, a ridge along a cliff, a kicker
//   2450-3235  Rock garden        boulders through a wide bowl, a big kicker, a split with a jump line over powder,
//                                 a narrow slot of powder, a drop
//   3235-4000  Final descent      steep along a cliff: the biggest drop, a huge kicker, ice, a drop, a final S, powder

export default {
  id: 'snow-1',
  mountain: 'Snow',
  theme: 'snow',
  name: 'Route 1',
  length: 4000,
  checkpoints: [0, 680, 1315, 1748, 2450, 3235, 4000], // 20-49 s of careful riding each, on calm ground
  trailHalf: 3.6,
  wind: 3,

  grade: { base: 0.53, wave1: 0.07, wave2: 0.06, checkpoint: 0.18 },

  turns: [
    // cornice
    { s: 30, len: 25, to: 20 }, { s: 70, len: 30, to: -15 }, { s: 110, len: 8, to: 0 },
    { s: 170, len: 30, to: 20 }, { s: 215, len: 30, to: -15 }, { s: 255, len: 20, to: 0 },
    { s: 330, len: 20, to: 15 }, { s: 352, len: 20, to: 0 },
    { s: 470, len: 22, to: 40, tight: true }, { s: 496, len: 28, to: -40, tight: true }, { s: 528, len: 12, to: 0 },
    { s: 570, len: 30, to: 25 }, { s: 610, len: 30, to: -20 }, { s: 645, len: 15, to: 0 },
    // ice chute
    { s: 705, len: 20, to: 12 }, { s: 727, len: 8, to: 0 },
    { s: 790, len: 25, to: -15 }, { s: 817, len: 20, to: 0 },
    { s: 850, len: 20, to: 10 }, { s: 872, len: 12, to: 0 },
    { s: 925, len: 55, to: 40 }, { s: 990, len: 55, to: -35 }, { s: 1055, len: 20, to: 0 },
    { s: 1110, len: 22, to: -40, tight: true }, { s: 1136, len: 28, to: 40, tight: true }, { s: 1168, len: 12, to: 0 },
    { s: 1240, len: 30, to: -25 }, { s: 1280, len: 20, to: 0 },
    // glacier bridges
    { s: 1392, len: 18, to: 12 }, { s: 1412, len: 16, to: 0 },                                      // bridges 1360, 1450, 1530
    { s: 1482, len: 14, to: -10 }, { s: 1498, len: 12, to: 0 },
    { s: 1565, len: 30, to: 25 }, { s: 1605, len: 25, to: 0 },
    { s: 1685, len: 25, to: -20 }, { s: 1715, len: 20, to: 0 },
    // avalanche ladder
    { s: 1780, len: 24, to: 50, tight: true },
    { s: 1808, len: 24, to: -60, tight: true }, { s: 1842, len: 24, to: 60, tight: true }, { s: 1876, len: 24, to: -60, tight: true },
    { s: 1910, len: 24, to: 60, tight: true }, { s: 1944, len: 24, to: -55, tight: true },
    { s: 1972, len: 12, to: 0 },
    { s: 2000, len: 30, to: 20 }, { s: 2040, len: 30, to: 0 },
    { s: 2125, len: 30, to: -30 }, { s: 2170, len: 30, to: 20 }, { s: 2215, len: 30, to: -10 }, { s: 2260, len: 20, to: 0 },
    { s: 2350, len: 20, to: 30 }, { s: 2380, len: 25, to: -20 }, { s: 2415, len: 15, to: 0 },
    // rock garden
    { s: 2480, len: 40, to: 15 }, { s: 2540, len: 40, to: -15 }, { s: 2600, len: 30, to: 0 },
    { s: 2850, len: 20, to: -30 }, { s: 2880, len: 20, to: 30 }, { s: 2910, len: 15, to: 0 },
    // final descent
    { s: 3145, len: 26, to: -35 }, { s: 3177, len: 26, to: 35 }, { s: 3207, len: 12, to: 0 },
    { s: 3255, len: 20, to: 12 }, { s: 3277, len: 8, to: 0 },
    { s: 3325, len: 26, to: 38 }, { s: 3357, len: 26, to: -38 }, { s: 3387, len: 12, to: 0 },
    { s: 3470, len: 30, to: -25 }, { s: 3510, len: 30, to: 20 }, { s: 3550, len: 20, to: 0 },
    { s: 3670, len: 22, to: 42, tight: true }, { s: 3698, len: 28, to: -42, tight: true }, { s: 3732, len: 14, to: 0 },
    { s: 3830, len: 30, to: 20 }, { s: 3870, len: 30, to: -15 }, { s: 3910, len: 30, to: 0 },
  ],
  wiggles: [],
  sections: [
    { type: 'ridge', s: 30, len: 220, hw: 3.4, sides: 'left', depth: 50 },
    { type: 'ridge', s: 1330, len: 260, hw: 2.9, sides: 'both', depth: 60 },
    { type: 'ridge', s: 2140, len: 160, hw: 3.3, sides: 'right', depth: 55 },
    { type: 'wide', s: 2470, len: 180, hw: 11 },
    { type: 'split', s: 2730, len: 120, hw: 11 },
    { type: 'narrow', s: 2950, len: 140, hw: 3.0 },
    { type: 'ridge', s: 3190, len: 220, hw: 3.2, sides: 'left', depth: 60 },
  ],
  platforms: [],
  bridges: [{ s: 1360, len: 16, width: 2.6 }, { s: 1450, len: 18, width: 2.6 }, { s: 1530, len: 14, width: 2.6 }],
  arches: [{ s: 1640 }, { s: 3500 }],

  features: [
    // cornice
    { type: 'ice', s: 125, len: 18 },
    { type: 'kicker', s: 300, len: 10, h: 1.5 },
    { type: 'drop', s: 400, h: 3.0 },
    { type: 'powder', s: 440, len: 22 },
    // ice chute
    { type: 'steep', s: 690, len: 310, grade: 0.58 },
    { type: 'ice', s: 700, len: 22 },
    { type: 'kicker', s: 760, len: 12, h: 1.8 },
    { type: 'ice', s: 800, len: 18 },
    { type: 'drop', s: 900, h: 3.2 },
    { type: 'ice', s: 935, len: 30, d0: -6, d1: -0.3 },
    { type: 'powder', s: 1200, len: 25 },
    // glacier bridges
    { type: 'drop', s: 1660, h: 3.0 },
    { type: 'climb', s: 1690, len: 80, grade: 0.05 },
    { type: 'powder', s: 1745, len: 28 },
    // avalanche ladder
    { type: 'ice', s: 1824, len: 14, d0: 0.5, d1: 6 },
    { type: 'ice', s: 1894, len: 14, d0: -6, d1: -0.5 },
    { type: 'drop', s: 2100, h: 3.4 },
    { type: 'kicker', s: 2320, len: 10, h: 1.7 },
    // rock garden
    { type: 'boulder', s: 2495, d: -3, r: 1.5 },
    { type: 'boulder', s: 2535, d: 4, r: 1.5 },
    { type: 'boulder', s: 2575, d: -3, r: 1.6 },
    { type: 'boulder', s: 2615, d: 4, r: 1.5 },
    { type: 'kicker', s: 2680, len: 12, h: 2.0 },
    // a split: the main line ploughs through powder, the jump line on the right kicks over a band of it
    { type: 'powder', s: 2732, len: 34, d0: -10, d1: -2 },
    { type: 'kicker', s: 2750, len: 10, h: 1.6, d0: 3, d1: 9 },
    { type: 'powder', s: 2752, len: 16, d0: 2.5, d1: 10 },
    { type: 'powder', s: 2970, len: 40, d0: -3, d1: 0.5 },
    { type: 'drop', s: 3120, h: 3.2 },
    // final descent
    { type: 'steep', s: 3170, len: 330, grade: 0.6 },
    { type: 'drop', s: 3300, h: 3.8 },
    { type: 'kicker', s: 3440, len: 14, h: 2.2 },
    { type: 'ice', s: 3480, len: 20, d0: -6, d1: 0 },
    { type: 'drop', s: 3620, h: 3.4 },
    { type: 'powder', s: 3780, len: 25 },
  ],

  // [gold, silver, bronze] per stretch, from the test bots riding each stretch from a standing start at its
  // checkpoint (rolling in at speed from the stretch before is the head start that makes them easier)
  medals: [
    [28.6, 34.5, 37.3],
    [27.6, 32.9, 35.9],
    [18.8, 22.9, 23.9],
    [43.7, 48.2, 53.8],
    [32.4, 39.2, 42.6],
    [34.1, 38.7, 42.7],
  ],
};
