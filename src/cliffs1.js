// Cliffs · Route 1 — harder than anything in the jungle: long exposed ridges and cliff edges where the wind
// gusts, loose scree that slides, big drops, 3.8 km. Same format as rocky1.js, plus:
//   wind: peak gust strength (m/s²) on exposed ridges and cliff edges; gusts swing the bike's heading
//   scree { s, len, d0?, d1? }  loose rock: slides like sand and rattles a little
//
//   0-600      Granite gate       a ridge with a cliff on the right, a kicker, a drop, scree, a tight S
//   600-1300   The ledges         steep along a cliff edge: a kicker, a 3.2 m drop, scree on the outside of a sweeper,
//                                 then a ridge with two bridges and a tight S
//   1300-1860  Knife edge         300 m of ridge with cliffs on both sides and the wind at its worst, an arch, a drop
//   1860-2170  Cliff ladder       loose scree, eight hard bends
//   2170-2970  Boulder garden     a big drop, a ridge along a cliff, a kicker, a split with a jump line over loose rock, boulders
//   2970-3800  Sea stack run      a drop, scree, then steep along a cliff edge: a kicker, the biggest drop,
//                                 a last jump, a final S

export default {
  id: 'cliffs-1',
  mountain: 'Cliffs',
  theme: 'cliffs',
  name: 'Route 1',
  length: 3800,
  checkpoints: [0, 590, 1310, 1860, 2170, 2970, 3800], // 27-44 s of careful riding each, on calm ground
  trailHalf: 3.9,
  wind: 3.5,

  grade: { base: 0.5, wave1: 0.07, wave2: 0.06, checkpoint: 0.18 },

  turns: [
    // granite gate
    { s: 30, len: 25, to: 20 }, { s: 70, len: 30, to: -15 }, { s: 105, len: 12, to: 0 },
    { s: 175, len: 25, to: 30 }, { s: 210, len: 30, to: -20 }, { s: 250, len: 20, to: 0 },
    { s: 380, len: 20, to: 42, tight: true }, { s: 404, len: 28, to: -42, tight: true }, { s: 436, len: 12, to: 0 },
    { s: 470, len: 30, to: 25 }, { s: 510, len: 30, to: -25 }, { s: 550, len: 20, to: 0 },
    // the ledges
    { s: 600, len: 40, to: -30 }, { s: 650, len: 20, to: 0 },
    { s: 730, len: 30, to: 25 }, { s: 770, len: 25, to: 0 },
    { s: 845, len: 50, to: -40 }, { s: 905, len: 50, to: 35 }, { s: 965, len: 25, to: 0 },
    { s: 1185, len: 20, to: 20 }, { s: 1210, len: 20, to: 0 },                                     // bridges 1050, 1150
    { s: 1240, len: 15, to: -45, tight: true }, { s: 1260, len: 26, to: 42, tight: true }, { s: 1292, len: 12, to: 0 },
    // knife edge
    { s: 1360, len: 40, to: 15 }, { s: 1420, len: 40, to: -15 }, { s: 1480, len: 30, to: 0 },
    { s: 1540, len: 40, to: 20 }, { s: 1600, len: 30, to: -10 }, { s: 1640, len: 15, to: 0 },
    { s: 1705, len: 25, to: 30 }, { s: 1740, len: 25, to: -25 }, { s: 1775, len: 15, to: 0 },
    // cliff ladder
    { s: 1875, len: 20, to: 55, tight: true },
    { s: 1899, len: 24, to: -60, tight: true }, { s: 1933, len: 24, to: 60, tight: true }, { s: 1967, len: 24, to: -60, tight: true },
    { s: 2001, len: 24, to: 60, tight: true }, { s: 2035, len: 24, to: -60, tight: true }, { s: 2069, len: 24, to: 60, tight: true },
    { s: 2103, len: 24, to: -55, tight: true },
    { s: 2131, len: 12, to: 0 },
    { s: 2270, len: 30, to: -30 }, { s: 2320, len: 30, to: 20 }, { s: 2370, len: 30, to: -10 }, { s: 2420, len: 20, to: 0 },
    { s: 2510, len: 20, to: 30 }, { s: 2540, len: 25, to: -20 }, { s: 2575, len: 15, to: 0 },
    // boulder garden
    { s: 2750, len: 20, to: -30 }, { s: 2780, len: 20, to: 30 }, { s: 2810, len: 15, to: 0 },
    { s: 2850, len: 25, to: 15 }, { s: 2885, len: 20, to: -10 }, { s: 2915, len: 15, to: 0 },
    { s: 3030, len: 30, to: 40 }, { s: 3070, len: 30, to: -35 }, { s: 3110, len: 15, to: 0 },
    { s: 3150, len: 20, to: -20 }, { s: 3180, len: 20, to: 0 },
    // sea stack run
    { s: 3230, len: 25, to: 20 }, { s: 3260, len: 15, to: 0 },
    { s: 3330, len: 30, to: -25 }, { s: 3370, len: 30, to: 20 }, { s: 3410, len: 25, to: 0 },
    { s: 3445, len: 30, to: 20 }, { s: 3480, len: 20, to: 0 },
    { s: 3545, len: 26, to: -38 }, { s: 3577, len: 26, to: 38 }, { s: 3607, len: 8, to: 0 },
    { s: 3690, len: 22, to: -42, tight: true }, { s: 3718, len: 28, to: 42, tight: true }, { s: 3752, len: 14, to: 0 },
  ],
  wiggles: [],
  sections: [
    { type: 'ridge', s: 30, len: 220, hw: 3.6, sides: 'right', depth: 45 },
    { type: 'ridge', s: 620, len: 280, hw: 3.5, sides: 'left', depth: 50 },
    { type: 'ridge', s: 1010, len: 190, hw: 3.0, sides: 'both', depth: 60 },
    { type: 'ridge', s: 1320, len: 300, hw: 2.9, sides: 'both', depth: 60 },
    { type: 'ridge', s: 2290, len: 150, hw: 3.4, sides: 'right', depth: 50 },
    { type: 'split', s: 2633, len: 120, hw: 11 },
    { type: 'wide', s: 2835, len: 130, hw: 10 },
    { type: 'ridge', s: 3230, len: 220, hw: 3.4, sides: 'left', depth: 55 },
  ],
  platforms: [],
  bridges: [{ s: 1050, len: 16, width: 2.8 }, { s: 1150, len: 18, width: 2.8 }],
  arches: [{ s: 1500 }, { s: 3600 }],

  features: [
    // granite gate
    { type: 'kicker', s: 140, len: 10, h: 1.4 },
    { type: 'drop', s: 300, h: 2.8 },
    { type: 'scree', s: 340, len: 25 },
    // the ledges
    { type: 'steep', s: 640, len: 310, grade: 0.58 },
    { type: 'kicker', s: 700, len: 12, h: 1.8 },
    { type: 'drop', s: 820, h: 3.2 },
    { type: 'scree', s: 940, len: 30, d0: 0.3, d1: 6 },
    // knife edge
    { type: 'drop', s: 1680, h: 3.0 },
    { type: 'climb', s: 1780, len: 80, grade: 0.06 },
    { type: 'scree', s: 1840, len: 22 },
    // cliff ladder: loose on the inside of every bend
    { type: 'scree', s: 1915, len: 16, d0: 0.5, d1: 6 },
    { type: 'scree', s: 1985, len: 16, d0: -6, d1: -0.5 },
    { type: 'scree', s: 2055, len: 16, d0: 0.5, d1: 6 },
    { type: 'drop', s: 2240, h: 3.4 },
    { type: 'kicker', s: 2480, len: 10, h: 1.6 },
    // boulder garden: a split where the main line rattles through a rock garden and the jump line on the right
    // kicks over a band of loose rock (carry speed and you fly it; come in slow and you land in it)
    { type: 'garden', s: 2640, len: 40, d0: -10, d1: -2, line: -6 },
    { type: 'kicker', s: 2654, len: 10, h: 1.6, d0: 3, d1: 9 },
    { type: 'garden', s: 2656, len: 16, d0: 2.5, d1: 10, line: 30 },
    { type: 'boulder', s: 2862, d: 3, r: 1.5 },
    { type: 'boulder', s: 2884, d: -4, r: 1.6 },
    { type: 'boulder', s: 2906, d: 2, r: 1.7 },
    { type: 'boulder', s: 2928, d: -5, r: 1.4 },
    { type: 'boulder', s: 2950, d: 4, r: 1.5 },
    { type: 'drop', s: 3000, h: 3.4 },
    { type: 'scree', s: 3040, len: 25 },
    // sea stack run
    { type: 'steep', s: 3220, len: 260, grade: 0.58 },
    { type: 'kicker', s: 3300, len: 12, h: 2.0 },
    { type: 'drop', s: 3520, h: 3.8 },
    { type: 'kicker', s: 3640, len: 14, h: 2.2 },
  ],

  // [gold, silver, bronze] per stretch, from the test bots riding each stretch from a standing start at its
  // checkpoint (rolling in at speed from the stretch before is the head start that makes them easier)
  medals: [
    [25.8, 30.3, 33.3],
    [29.7, 36.9, 39.9],
    [23.2, 28.4, 29.9],
    [29.5, 30.2, 37.4],
    [32.6, 39.4, 41.7],
    [34.3, 41.9, 47.7],
  ],
};
