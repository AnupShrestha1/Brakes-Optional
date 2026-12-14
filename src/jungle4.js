// Jungle · Canopy Flow — the Jungle's bonus route: a fast, flowing ride under the canopy, 2.4 km.
// Opens once every Jungle route is finished and you hold six silver-or-better medals on the Jungle.
// Same format as jungle1.js (the Speedway's line mirrored left for right, dressed for the jungle).
//
//   0-380      Into the trees     sweepers, a kicker, rollers
//   380-715    Stream run         a stream crossing, sweepers and a big kicker
//   715-1150   Mud split          a drop, a root bed, then mud on the main line or a jump line over a mud band
//   1150-1515  Rollercoaster      sweepers, a big kicker into a long set of rollers
//   1515-2032  Big air            a stream, sweepers, a 3 m drop, a root bed and a sweeping S
//   2032-2400  Home straight      the biggest kicker, a last stream and a final pair of sweepers

export default {
  id: 'jungle-4',
  mountain: 'Jungle',
  theme: 'jungle',
  name: 'Canopy Flow',
  blurb: 'a fast, flowing ride with streams, roots and big air.',
  bonus: { medals: 6 },
  length: 2400,
  checkpoints: [0, 380, 715, 1150, 1515, 2032, 2400],
  trailHalf: 6.5,

  grade: { base: 0.45, wave1: 0.06, wave2: 0.04, checkpoint: 0.18 },

  turns: [
    // launch
    { s: 30, len: 60, to: -30 }, { s: 110, len: 70, to: 30 }, { s: 200, len: 60, to: 0 },
    // flow field
    { s: 400, len: 70, to: -35 }, { s: 490, len: 70, to: 30 }, { s: 580, len: 40, to: 0 },
    { s: 790, len: 70, to: 40 }, { s: 880, len: 70, to: -35 }, { s: 970, len: 40, to: 0 },
    // sand split, then the rollercoaster
    { s: 1185, len: 60, to: -30 }, { s: 1265, len: 60, to: 30 }, { s: 1345, len: 40, to: 0 },
    { s: 1530, len: 70, to: 35 }, { s: 1620, len: 70, to: -35 }, { s: 1710, len: 40, to: 0 },
    // big air
    { s: 1820, len: 60, to: -30 }, { s: 1900, len: 60, to: 30 }, { s: 1980, len: 40, to: 0 },
    // home straight
    { s: 2100, len: 60, to: 25 }, { s: 2180, len: 60, to: -25 }, { s: 2260, len: 40, to: 0 },
  ],
  wiggles: [],
  sections: [
    { type: 'split', s: 1040, len: 130, hw: 13 },
  ],
  platforms: [],
  bridges: [],
  arches: [{ s: 600 }, { s: 1900 }],

  features: [
    { type: 'kicker', s: 300, len: 10, h: 1.5 },
    { type: 'rollers', s: 330, len: 50, h: 0.6, n: 6 },
    { type: 'river', s: 450, len: 14 },
    { type: 'kicker', s: 660, len: 12, h: 1.8 },
    { type: 'drop', s: 760, h: 2.6 },
    { type: 'roots', s: 880, len: 40 },
    // mud split
    { type: 'mud', s: 1050, len: 40, d0: -12, d1: -3 },
    { type: 'kicker', s: 1062, len: 10, h: 1.6, d0: 4, d1: 11 },
    { type: 'mud', s: 1064, len: 16, d0: 3.5, d1: 12 },
    // rollercoaster
    { type: 'kicker', s: 1420, len: 12, h: 1.9 },
    { type: 'rollers', s: 1455, len: 60, h: 0.7, n: 7 },
    // big air
    { type: 'river', s: 1600, len: 14 },
    { type: 'drop', s: 1790, h: 3.0 },
    { type: 'roots', s: 1880, len: 40 },
    // home straight
    { type: 'kicker', s: 2060, len: 13, h: 2.1 },
    { type: 'river', s: 2300, len: 12 },
  ],

  // [gold, silver, bronze] per stretch, from the test bots riding each stretch from a standing start at its
  // checkpoint (rolling in at speed from the stretch before is the head start that makes them easier)
  medals: [
    [18.4, 21.1, 22.1],
    [17.9, 18.9, 19.9],
    [20.9, 23.7, 24.7],
    [18.1, 19.6, 20.6],
    [24.3, 27.6, 28.6],
    [17.9, 20.2, 21.2],
  ],
};
