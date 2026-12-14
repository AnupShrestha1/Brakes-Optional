// Rocky · Speedway — the bonus route: wide, fast and flowing, all sweepers, rollers and kickers, 2.4 km.
// Opens once every Rocky route is finished and you hold six silver-or-better medals on Rocky.
// Same format as rocky1.js.
//
//   0-380      Launch             wide sweepers, a kicker, rollers
//   380-715    Flow field         long sweepers and a big kicker
//   715-1150   Sand split         a drop, sweepers, then the main line through sand or a jump line over a sand band
//   1150-1515  Rollercoaster      sweepers, a big kicker into a long set of rollers
//   1515-2032  Big air            sweepers, a 2.8 m drop and a sweeping S
//   2032-2400  Home straight      the biggest kicker and a last pair of sweepers

export default {
  id: 'rocky-4',
  mountain: 'Rocky',
  name: 'Speedway',
  blurb: 'wide, fast and flowing, with big air.',
  bonus: { medals: 6 },
  length: 2400,
  checkpoints: [0, 380, 715, 1150, 1515, 2032, 2400], // 16-24 s of careful riding each
  trailHalf: 7,

  grade: { base: 0.42, wave1: 0.06, wave2: 0.04, checkpoint: 0.18 },

  turns: [
    // launch
    { s: 30, len: 60, to: 30 }, { s: 110, len: 70, to: -30 }, { s: 200, len: 60, to: 0 },
    // flow field
    { s: 400, len: 70, to: 35 }, { s: 490, len: 70, to: -30 }, { s: 580, len: 40, to: 0 },
    { s: 790, len: 70, to: -40 }, { s: 880, len: 70, to: 35 }, { s: 970, len: 40, to: 0 },
    // sand split, then the rollercoaster
    { s: 1185, len: 60, to: 30 }, { s: 1265, len: 60, to: -30 }, { s: 1345, len: 40, to: 0 },
    { s: 1530, len: 70, to: -35 }, { s: 1620, len: 70, to: 35 }, { s: 1710, len: 40, to: 0 },
    // big air
    { s: 1820, len: 60, to: 30 }, { s: 1900, len: 60, to: -30 }, { s: 1980, len: 40, to: 0 },
    // home straight
    { s: 2100, len: 60, to: -25 }, { s: 2180, len: 60, to: 25 }, { s: 2260, len: 40, to: 0 },
  ],
  wiggles: [],
  sections: [
    { type: 'split', s: 1040, len: 130, hw: 13 },
  ],
  platforms: [],
  bridges: [],
  arches: [{ s: 600 }, { s: 1900 }],

  features: [
    { type: 'kicker', s: 300, len: 10, h: 1.4 },
    { type: 'rollers', s: 330, len: 50, h: 0.6, n: 6 },
    { type: 'kicker', s: 660, len: 12, h: 1.7 },
    { type: 'drop', s: 760, h: 2.4 },
    // sand split
    { type: 'sand', s: 1050, len: 40, d0: -12, d1: -3 },
    { type: 'kicker', s: 1062, len: 10, h: 1.6, d0: 4, d1: 11 },
    { type: 'sand', s: 1064, len: 16, d0: 3.5, d1: 12 },
    // rollercoaster
    { type: 'kicker', s: 1420, len: 12, h: 1.8 },
    { type: 'rollers', s: 1455, len: 60, h: 0.7, n: 7 },
    // big air
    { type: 'drop', s: 1790, h: 2.8 },
    // home straight
    { type: 'kicker', s: 2060, len: 13, h: 2.0 },
  ],

  // [gold, silver, bronze] per stretch, from the test bots riding each stretch from a standing start at its
  // checkpoint (rolling in at speed from the stretch before is the head start that makes them easier)
  medals: [
    [18.7, 21.0, 22.0],
    [17.3, 18.4, 19.4],
    [20.4, 23.4, 24.4],
    [18.4, 19.6, 20.6],
    [23.6, 27.3, 28.3],
    [18.0, 20.1, 21.1],
  ],
};
