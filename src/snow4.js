// Snow · Powder Run — the Snow's bonus route: fast and flowing through fresh snow, 2.4 km.
// Opens once every Snow route is finished and you hold six silver-or-better medals on the Snow.
// Same format as snow1.js (the Speedway's line mirrored left for right, dressed for the snow).

export default {
  id: 'snow-4',
  mountain: 'Snow',
  theme: 'snow',
  name: 'Powder Run',
  blurb: 'fast and flowing through fresh snow, with ice to watch for.',
  bonus: { medals: 6 },
  length: 2400,
  checkpoints: [0, 380, 715, 1150, 1515, 2032, 2400],
  trailHalf: 5.5,
  wind: 2.5,

  grade: { base: 0.5, wave1: 0.06, wave2: 0.04, checkpoint: 0.18 },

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
    { type: 'ridge', s: 1540, len: 220, hw: 5, sides: 'left', depth: 55 },
  ],
  platforms: [],
  bridges: [],
  arches: [{ s: 600 }, { s: 1900 }],

  features: [
    { type: 'kicker', s: 300, len: 10, h: 1.5 },
    { type: 'rollers', s: 330, len: 50, h: 0.6, n: 6 },
    { type: 'ice', s: 450, len: 20 },
    { type: 'kicker', s: 660, len: 12, h: 1.9 },
    { type: 'drop', s: 760, h: 3.0 },
    { type: 'ice', s: 880, len: 30, d0: -6, d1: 0 },
    // powder split
    { type: 'powder', s: 1050, len: 40, d0: -12, d1: -3 },
    { type: 'kicker', s: 1062, len: 10, h: 1.6, d0: 4, d1: 11 },
    { type: 'powder', s: 1064, len: 16, d0: 3.5, d1: 12 },
    { type: 'kicker', s: 1420, len: 12, h: 2.0 },
    { type: 'rollers', s: 1455, len: 60, h: 0.7, n: 7 },
    { type: 'drop', s: 1790, h: 3.4 },
    { type: 'ice', s: 1880, len: 25 },
    { type: 'kicker', s: 2060, len: 13, h: 2.2 },
    { type: 'powder', s: 2300, len: 25 },
  ],

  // [gold, silver, bronze] per stretch, from the test bots riding each stretch from a standing start at its
  // checkpoint (rolling in at speed from the stretch before is the head start that makes them easier)
  medals: [
    [18.0, 21.3, 22.3],
    [16.8, 18.5, 19.5],
    [20.4, 23.8, 24.8],
    [17.7, 19.7, 20.7],
    [22.9, 27.7, 28.7],
    [17.5, 20.3, 21.3],
  ],
};
