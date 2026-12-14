// Snow · Route 3 — the last and hardest route in the game: the narrowest, steepest and windiest, 4.4 km.
// Same format as snow1.js.
//
//   0-740      Summit couloir     a narrow snow slot with ice and powder, a kicker, a drop, a ridge with a bridge, a tight S
//   740-1380   Glacier chute      very steep: an ice field, two huge kickers around rollers, a 3.6 m drop, an icy sweeper
//   1380-2060  Serac maze         a wide field of ice towers to weave through, a drop, a windy ridge, a big kicker
//   2060-2650  Ice ladder         a powder bog, six hard bends with ice on one side, a 3.6 m drop, powder
//   2650-3452  Crevasse bridges   three skinny bridges over the crevasse, the skinniest platform line, an icy slot
//   3452-4400  Final avalanche    steepest of all along a cliff: drops of 3.4, 4 and 3.8 m, the biggest kicker, ice, a wide S

export default {
  id: 'snow-3',
  mountain: 'Snow',
  theme: 'snow',
  name: 'Route 3',
  length: 4400,
  checkpoints: [0, 740, 1380, 2060, 2650, 3452, 4400],
  trailHalf: 3.4,
  wind: 4.5,

  grade: { base: 0.56, wave1: 0.07, wave2: 0.06, checkpoint: 0.18 },

  turns: [
    // summit couloir
    { s: 30, len: 30, to: 15 }, { s: 75, len: 30, to: -15 }, { s: 120, len: 30, to: 10 }, { s: 165, len: 30, to: 0 },
    { s: 200, len: 20, to: -12 }, { s: 222, len: 12, to: 0 },
    { s: 290, len: 20, to: 15 }, { s: 313, len: 15, to: 0 },
    { s: 375, len: 25, to: -15 }, { s: 405, len: 30, to: 0 },                                       // bridge 470
    { s: 500, len: 30, to: 20 }, { s: 540, len: 30, to: -15 }, { s: 580, len: 25, to: 0 },
    { s: 650, len: 22, to: 40, tight: true }, { s: 676, len: 28, to: -40, tight: true }, { s: 708, len: 12, to: 0 },
    // glacier chute
    { s: 765, len: 30, to: 12 }, { s: 800, len: 20, to: 0 },
    { s: 880, len: 25, to: -10 }, { s: 908, len: 20, to: 0 },
    { s: 985, len: 20, to: 12 }, { s: 1008, len: 15, to: 0 },
    { s: 1065, len: 55, to: 40 }, { s: 1125, len: 55, to: -35 }, { s: 1185, len: 20, to: 0 },
    { s: 1240, len: 22, to: -40, tight: true }, { s: 1266, len: 28, to: 40, tight: true }, { s: 1298, len: 12, to: 0 },
    // serac maze
    { s: 1410, len: 40, to: 15 }, { s: 1470, len: 40, to: -15 }, { s: 1530, len: 40, to: 15 }, { s: 1590, len: 40, to: -10 }, { s: 1640, len: 20, to: 0 },
    { s: 1725, len: 30, to: -25 }, { s: 1770, len: 40, to: 20 }, { s: 1830, len: 40, to: -15 }, { s: 1890, len: 30, to: 0 },
    { s: 1990, len: 20, to: 25 }, { s: 2015, len: 20, to: 0 },
    // ice ladder
    { s: 2155, len: 24, to: 50, tight: true },
    { s: 2183, len: 24, to: -60, tight: true }, { s: 2217, len: 24, to: 60, tight: true }, { s: 2251, len: 24, to: -60, tight: true },
    { s: 2285, len: 24, to: 60, tight: true }, { s: 2319, len: 24, to: -55, tight: true },
    { s: 2347, len: 12, to: 0 },
    { s: 2380, len: 30, to: 20 }, { s: 2420, len: 30, to: 0 },
    { s: 2505, len: 30, to: -30 }, { s: 2545, len: 30, to: 25 }, { s: 2585, len: 20, to: 0 },
    // crevasse bridges
    { s: 2670, len: 25, to: 12 }, { s: 2697, len: 10, to: 0 },                                     // bridges 2730, 2820, 2910
    { s: 2762, len: 18, to: -12 }, { s: 2782, len: 16, to: 0 },
    { s: 2852, len: 18, to: 12 }, { s: 2872, len: 16, to: 0 },
    { s: 2945, len: 30, to: -25 }, { s: 2985, len: 30, to: 20 }, { s: 3025, len: 20, to: 0 },
    { s: 3200, len: 20, to: 30 }, { s: 3230, len: 20, to: -30 }, { s: 3260, len: 15, to: 0 },
    // final avalanche
    { s: 3505, len: 30, to: -32 }, { s: 3539, len: 30, to: 32 }, { s: 3573, len: 10, to: 0 },
    { s: 3655, len: 30, to: 33 }, { s: 3689, len: 30, to: -33 }, { s: 3723, len: 10, to: 0 },
    { s: 3800, len: 30, to: 20 }, { s: 3840, len: 30, to: -20 }, { s: 3880, len: 20, to: 0 },
    { s: 3970, len: 30, to: -35 }, { s: 4004, len: 30, to: 35 }, { s: 4038, len: 12, to: 0 },
    { s: 4130, len: 40, to: 20 }, { s: 4180, len: 40, to: -20 }, { s: 4230, len: 40, to: 15 }, { s: 4280, len: 40, to: 0 },
  ],
  wiggles: [],
  sections: [
    { type: 'narrow', s: 30, len: 170, hw: 3.0 },
    { type: 'ridge', s: 420, len: 200, hw: 2.9, sides: 'both', depth: 60 },
    { type: 'wide', s: 1400, len: 260, hw: 11 },
    { type: 'ridge', s: 1740, len: 220, hw: 3.1, sides: 'left', depth: 60 },
    { type: 'ridge', s: 2700, len: 300, hw: 2.7, sides: 'both', depth: 75 },
    { type: 'split', s: 3080, len: 120, hw: 11 },
    { type: 'narrow', s: 3290, len: 150, hw: 2.8 },
    { type: 'ridge', s: 3530, len: 260, hw: 3.1, sides: 'right', depth: 65 },
  ],
  platforms: [
    { s: 3087, d: 6.5, width: 2.2, h: 4.6, ramp: 30, step: 0.6, decks: [[14, 6], [14, 6], [14, 0]] },
  ],
  bridges: [{ s: 470, len: 16, width: 2.6 }, { s: 2730, len: 16, width: 2.5 }, { s: 2820, len: 18, width: 2.5 }, { s: 2910, len: 14, width: 2.5 }],
  arches: [{ s: 1800 }, { s: 4150 }],

  features: [
    // summit couloir
    { type: 'ice', s: 60, len: 20 },
    { type: 'powder', s: 140, len: 20 },
    { type: 'kicker', s: 260, len: 10, h: 1.6 },
    { type: 'drop', s: 350, h: 3.2 },
    { type: 'powder', s: 620, len: 22 },
    // glacier chute
    { type: 'steep', s: 760, len: 340, grade: 0.62 },
    { type: 'ice', s: 780, len: 40 },
    { type: 'kicker', s: 850, len: 12, h: 2.0 },
    { type: 'rollers', s: 890, len: 40, h: 0.65, n: 5 },
    { type: 'kicker', s: 960, len: 13, h: 2.2 },
    { type: 'drop', s: 1040, h: 3.6 },
    { type: 'ice', s: 1075, len: 30, d0: -6, d1: -0.3 },
    { type: 'powder', s: 1330, len: 25 },
    // serac maze
    { type: 'boulder', s: 1430, d: -3, r: 1.5 },
    { type: 'boulder', s: 1470, d: 4, r: 1.5 },
    { type: 'boulder', s: 1510, d: -3, r: 1.6 },
    { type: 'boulder', s: 1550, d: 4, r: 1.5 },
    { type: 'boulder', s: 1590, d: -3, r: 1.6 },
    { type: 'boulder', s: 1630, d: 3, r: 1.5 },
    { type: 'drop', s: 1700, h: 3.4 },
    { type: 'kicker', s: 1960, len: 12, h: 2.0 },
    // ice ladder
    { type: 'climb', s: 2070, len: 80, grade: 0.05 },
    { type: 'powder', s: 2120, len: 26 },
    { type: 'ice', s: 2199, len: 14, d0: 0.5, d1: 6 },
    { type: 'ice', s: 2269, len: 14, d0: -6, d1: -0.5 },
    { type: 'drop', s: 2480, h: 3.6 },
    { type: 'powder', s: 2620, len: 25 },
    // crevasse bridges
    { type: 'ice', s: 3310, len: 40, d0: -2.8, d1: 0 },
    { type: 'drop', s: 3480, h: 3.4 },
    // final avalanche
    { type: 'steep', s: 3510, len: 390, grade: 0.64 },
    { type: 'drop', s: 3630, h: 4.0 },
    { type: 'kicker', s: 3770, len: 14, h: 2.4 },
    { type: 'ice', s: 3810, len: 20, d0: 0, d1: 6 },
    { type: 'drop', s: 3940, h: 3.8 },
    { type: 'powder', s: 4080, len: 30 },
  ],

  // [gold, silver, bronze] per stretch, from the test bots riding each stretch from a standing start at its
  // checkpoint (rolling in at speed from the stretch before is the head start that makes them easier)
  medals: [
    [30.8, 37.7, 40.2],
    [27.5, 33.0, 36.0],
    [26.6, 34.5, 35.5],
    [41.1, 44.3, 49.5],
    [36.5, 42.8, 44.9],
    [38.0, 47.5, 52.3],
  ],
};
