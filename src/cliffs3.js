// Cliffs · Route 3 — the hardest route on the hardest open mountain: the narrowest, steepest and windiest, 4.2 km.
// Same format as cliffs1.js.
//
//   0-760      Summit spine       a ridge with cliffs on both sides and a bridge, a kicker, a drop, a tight S, scree,
//                                 a loose bog
//   760-1127   The chimney        ten hard bends with scree on the insides
//   1127-1725  Twin ledges        a 3.4 m drop, along a cliff on the left, a drop, along a cliff on the right
//   1725-2650  Rockfall           a big kicker, an arch, scree, a drop, a tight S, then steep: a field of boulders,
//                                 a huge kicker, a 3.6 m drop, a long sweeper
//   2650-3445  Gorge and slot     three skinny bridges, the skinniest platform line, a narrow slot of scree
//   3445-4200  Last plunge        steep along a cliff: drops of 3.4, 3.8 and 4 m, the biggest kicker, a final S

export default {
  id: 'cliffs-3',
  mountain: 'Cliffs',
  theme: 'cliffs',
  name: 'Route 3',
  length: 4200,
  checkpoints: [0, 760, 1127, 1725, 2650, 3445, 4200], // 30-46 s of careful riding each, on calm ground
  trailHalf: 3.5,
  wind: 5,

  grade: { base: 0.54, wave1: 0.07, wave2: 0.06, checkpoint: 0.18 },

  turns: [
    // summit spine
    { s: 50, len: 30, to: 15 }, { s: 90, len: 30, to: -10 }, { s: 122, len: 8, to: 0 },          // bridge 150
    { s: 190, len: 30, to: 20 }, { s: 230, len: 30, to: -15 }, { s: 270, len: 20, to: 0 },
    { s: 300, len: 20, to: 15 }, { s: 322, len: 15, to: 0 },
    { s: 390, len: 20, to: -15 }, { s: 412, len: 20, to: 0 },
    { s: 478, len: 22, to: 40, tight: true }, { s: 504, len: 28, to: -40, tight: true }, { s: 536, len: 12, to: 0 },
    { s: 590, len: 30, to: 25 }, { s: 630, len: 30, to: -20 }, { s: 665, len: 15, to: 0 },
    // the chimney
    { s: 775, len: 24, to: 50, tight: true },
    { s: 803, len: 24, to: -60, tight: true }, { s: 837, len: 24, to: 60, tight: true }, { s: 871, len: 24, to: -60, tight: true },
    { s: 905, len: 24, to: 60, tight: true }, { s: 939, len: 24, to: -60, tight: true }, { s: 973, len: 24, to: 60, tight: true },
    { s: 1007, len: 24, to: -60, tight: true }, { s: 1041, len: 24, to: 60, tight: true }, { s: 1075, len: 24, to: -55, tight: true },
    { s: 1103, len: 12, to: 0 },
    { s: 1175, len: 30, to: -30 }, { s: 1215, len: 30, to: 25 }, { s: 1255, len: 20, to: 0 },
    // twin ledges
    { s: 1320, len: 40, to: -25 }, { s: 1380, len: 40, to: 20 }, { s: 1440, len: 30, to: 0 },
    { s: 1525, len: 30, to: 25 }, { s: 1565, len: 40, to: -20 }, { s: 1625, len: 40, to: 15 }, { s: 1685, len: 26, to: 0 },
    { s: 1780, len: 25, to: -30 }, { s: 1815, len: 25, to: 20 }, { s: 1850, len: 20, to: 0 },
    { s: 1905, len: 20, to: 15 }, { s: 1928, len: 8, to: 0 },
    { s: 1975, len: 22, to: -40, tight: true }, { s: 2001, len: 28, to: 40, tight: true }, { s: 2033, len: 12, to: 0 },
    // rockfall
    { s: 2140, len: 40, to: 15 }, { s: 2200, len: 40, to: -15 }, { s: 2260, len: 40, to: 10 }, { s: 2320, len: 20, to: 0 },
    { s: 2410, len: 20, to: -15 }, { s: 2432, len: 12, to: 0 },
    { s: 2485, len: 50, to: 40 }, { s: 2545, len: 50, to: -35 }, { s: 2605, len: 20, to: 0 },
    // gorge and slot
    { s: 2752, len: 18, to: 12 }, { s: 2772, len: 16, to: 0 },                                      // bridges 2720, 2810, 2900
    { s: 2842, len: 18, to: -12 }, { s: 2862, len: 16, to: 0 },
    { s: 2930, len: 30, to: 25 }, { s: 2970, len: 30, to: -20 }, { s: 3010, len: 20, to: 0 },
    { s: 3180, len: 20, to: -30 }, { s: 3210, len: 20, to: 30 }, { s: 3240, len: 15, to: 0 },
    // last plunge
    { s: 3495, len: 26, to: -35 }, { s: 3527, len: 26, to: 35 }, { s: 3557, len: 12, to: 0 },
    { s: 3645, len: 26, to: 38 }, { s: 3677, len: 26, to: -38 }, { s: 3707, len: 12, to: 0 },
    { s: 3790, len: 25, to: -20 }, { s: 3820, len: 20, to: 0 },
    { s: 3900, len: 22, to: 42, tight: true }, { s: 3928, len: 28, to: -42, tight: true }, { s: 3962, len: 14, to: 0 },
    { s: 4040, len: 30, to: 20 }, { s: 4080, len: 30, to: -15 }, { s: 4120, len: 30, to: 0 },
  ],
  wiggles: [],
  sections: [
    { type: 'ridge', s: 40, len: 260, hw: 3.0, sides: 'both', depth: 60 },
    { type: 'ridge', s: 1320, len: 200, hw: 3.2, sides: 'left', depth: 60 },
    { type: 'ridge', s: 1560, len: 200, hw: 3.2, sides: 'right', depth: 60 },
    { type: 'wide', s: 2120, len: 220, hw: 11 },
    { type: 'ridge', s: 2700, len: 260, hw: 2.7, sides: 'both', depth: 70 },
    { type: 'split', s: 3060, len: 120, hw: 11 },
    { type: 'narrow', s: 3270, len: 160, hw: 2.8 },
    { type: 'ridge', s: 3520, len: 250, hw: 3.2, sides: 'right', depth: 65 },
  ],
  platforms: [
    { s: 3067, d: 6.5, width: 2.2, h: 4.6, ramp: 28, step: 0.6, decks: [[14, 6], [14, 6], [14, 0]] },
  ],
  bridges: [{ s: 150, len: 16, width: 2.7 }, { s: 2720, len: 16, width: 2.5 }, { s: 2810, len: 18, width: 2.5 }, { s: 2900, len: 14, width: 2.5 }],
  arches: [{ s: 1800 }, { s: 3990 }],

  features: [
    // summit spine
    { type: 'kicker', s: 360, len: 10, h: 1.6 },
    { type: 'drop', s: 450, h: 3.2 },
    { type: 'scree', s: 560, len: 25 },
    // the chimney
    { type: 'climb', s: 680, len: 90, grade: 0.05 },
    { type: 'scree', s: 740, len: 30 },
    { type: 'scree', s: 819, len: 16, d0: 0.5, d1: 6 },
    { type: 'scree', s: 889, len: 16, d0: -6, d1: -0.5 },
    { type: 'scree', s: 959, len: 16, d0: 0.5, d1: 6 },
    { type: 'scree', s: 1029, len: 16, d0: -6, d1: -0.5 },
    { type: 'drop', s: 1150, h: 3.4 },
    // twin ledges
    { type: 'drop', s: 1500, h: 3.2 },
    { type: 'kicker', s: 1750, len: 12, h: 2.0 },
    { type: 'scree', s: 1880, len: 30, d0: 0.3, d1: 6 },
    { type: 'drop', s: 1950, h: 3.4 },
    // rockfall
    { type: 'steep', s: 2090, len: 360, grade: 0.6 },
    { type: 'boulder', s: 2150, d: -3, r: 1.5 },
    { type: 'boulder', s: 2188, d: 4, r: 1.5 },
    { type: 'boulder', s: 2226, d: -3, r: 1.6 },
    { type: 'boulder', s: 2264, d: 4, r: 1.5 },
    { type: 'boulder', s: 2302, d: -3, r: 1.6 },
    { type: 'kicker', s: 2380, len: 12, h: 2.1 },
    { type: 'drop', s: 2460, h: 3.6 },
    { type: 'scree', s: 2560, len: 30, d0: -6, d1: -0.3 },
    // gorge and slot
    { type: 'scree', s: 3300, len: 40, d0: 0, d1: 3 },
    { type: 'drop', s: 3470, h: 3.4 },
    // last plunge
    { type: 'steep', s: 3500, len: 350, grade: 0.62 },
    { type: 'drop', s: 3620, h: 3.8 },
    { type: 'kicker', s: 3760, len: 14, h: 2.4 },
    { type: 'drop', s: 3860, h: 4.0 },
    { type: 'scree', s: 4000, len: 30 },
  ],

  // [gold, silver, bronze] per stretch, from the test bots riding each stretch from a standing start at its
  // checkpoint (rolling in at speed from the stretch before is the head start that makes them easier)
  medals: [
    [38.1, 42.3, 45.4],
    [40.1, 40.6, 48.6],
    [25.0, 30.8, 31.8],
    [36.6, 46.4, 49.3],
    [37.6, 44.2, 46.3],
    [34.4, 38.4, 43.6],
  ],
};
