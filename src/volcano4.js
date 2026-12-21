// Volcano · Lava Flow — the Volcano's bonus route: wide, fast and flowing over the lava rivers, 2.6 km.
// Opens once every Volcano route is finished and you hold six silver-or-better medals on the Volcano.
// Same format as rocky1.js, with its own line (the other bonus routes share the Speedway's).

export default {
  id: 'volcano-4',
  mountain: 'Volcano',
  theme: 'volcano',
  name: 'Lava Flow',
  blurb: 'wide, fast and flowing, with bridges over the lava rivers.',
  bonus: { medals: 6 },
  length: 2600,
  checkpoints: [0, 420, 860, 1300, 1760, 2200, 2600],
  trailHalf: 5.2,
  wind: 2.0,

  grade: { base: 0.48, wave1: 0.06, wave2: 0.04, checkpoint: 0.18 },

  turns: [
    // launch
    { s: 30, len: 60, to: -30 }, { s: 110, len: 70, to: 30 }, { s: 200, len: 50, to: 0 },
    // lava crossings (bridges 520, 640)
    { s: 440, len: 25, to: 15 }, { s: 470, len: 22, to: 0 },
    { s: 576, len: 22, to: -12 }, { s: 600, len: 16, to: 0 },
    { s: 690, len: 60, to: 35 }, { s: 765, len: 60, to: -30 }, { s: 830, len: 12, to: 0 },
    // ash split, then the rollercoaster
    { s: 880, len: 40, to: -25 }, { s: 925, len: 30, to: 0 },
    { s: 1050, len: 60, to: 30 }, { s: 1120, len: 30, to: 0 },
    // flow field
    { s: 1320, len: 70, to: -40 }, { s: 1410, len: 70, to: 35 }, { s: 1500, len: 60, to: -25 }, { s: 1575, len: 25, to: 0 },
    { s: 1660, len: 40, to: 20 }, { s: 1710, len: 30, to: 0 },
    // over the lava river
    { s: 1780, len: 60, to: -25 }, { s: 1860, len: 60, to: 25 }, { s: 1940, len: 60, to: 0 },
    // home straight
    { s: 2220, len: 60, to: 30 }, { s: 2300, len: 60, to: -30 }, { s: 2370, len: 40, to: 0 },
    { s: 2470, len: 40, to: 15 }, { s: 2520, len: 30, to: 0 },
  ],
  wiggles: [],
  sections: [
    { type: 'split', s: 960, len: 120, hw: 12 },
    { type: 'ridge', s: 1770, len: 280, hw: 5, sides: 'both', depth: 55 },
  ],
  platforms: [],
  bridges: [{ s: 520, len: 18, width: 3.4 }, { s: 640, len: 18, width: 3.2 }],
  arches: [{ s: 1150 }, { s: 2380 }],

  features: [
    { type: 'kicker', s: 300, len: 10, h: 1.5 },
    { type: 'rollers', s: 330, len: 50, h: 0.6, n: 6 },
    { type: 'ash', s: 720, len: 30, d0: 1, d1: 6 },
    // ash split: a rock garden on the left, or a jump line on the right over the ash
    { type: 'garden', s: 970, len: 40, d0: -12, d1: -3, line: -7 },
    { type: 'kicker', s: 984, len: 10, h: 1.6, d0: 4, d1: 11 },
    { type: 'ash', s: 986, len: 16, d0: 3.5, d1: 12 },
    { type: 'kicker', s: 1210, len: 12, h: 1.9 },
    { type: 'rollers', s: 1240, len: 55, h: 0.7, n: 7 },
    { type: 'drop', s: 1630, h: 3.0 },
    { type: 'kicker', s: 2100, len: 13, h: 2.1 },
    { type: 'drop', s: 2440, h: 3.0 },
  ],

  // [gold, silver, bronze] per stretch, from the test bots riding each stretch from a standing start at its
  // checkpoint (rolling in at speed from the stretch before is the head start that makes them easier)
  medals: [
    [19.5, 22.9, 23.9],
    [19.8, 23.0, 24.5],
    [19.9, 22.9, 23.9],
    [21.3, 25.2, 26.2],
    [19.7, 22.7, 23.7],
    [18.3, 21.5, 22.5],
  ],
};
