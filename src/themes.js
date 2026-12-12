// How each mountain looks: ground colours, props, trees, sky, light and fog.
// A route picks its theme with `theme` (default 'rocky'); terrain.js, hub.js and main.js read it.

export const THEMES = {
  // red-rock canyon: warm sand trail, orange rock, a few small trees
  rocky: {
    haze: '#EBC29C', fog: [110, 380], summitFog: [260, 1100], skyTop: '#F2D7B6', skyHor: '#EBC29C',
    hemi: ['#FFE9CF', '#A3552E', 1.55], sun: ['#FFD9AE', 2.35],
    hospital: 'Switchback General', wallWord: 'canyon wall',
    pal: {
      sand: ['#EBAA70', '#E8A56B', '#EEB079'],          // the trail
      loose: ['#F6D79E', '#F3CF90', '#F8DDA8'],         // loose sand
      mud: ['#F6D79E', '#F3CF90', '#F8DDA8'],
      gravel: ['#C98A5E', '#BF8056', '#CF9468'],        // rock garden / root bed
      bed: ['#C98A5E', '#BF8056'],                      // stream bed
      sandEdge: ['#D9955E', '#D38E58'],                 // just past the trail edge
      ramp: ['#F2BC85', '#F0B67E'],                     // kickers and rollers
      lip: '#B8743F',                                   // a kicker's steep face
      rock: ['#D58552', '#CB7A47', '#DA8C57', '#C47342', '#CF7F4B', '#C97644'], // the mountainside
      cliff: ['#A9562C', '#8E4524', '#9C4D28', '#B4663A', '#9E4F27'],         // steep faces
      green: ['#7E9B52', '#6F8F45', '#86A85A'],         // scrubby patches
    },
    greenAmount: 0.6,  // noise threshold for green patches on the mountainside (lower = more green)
    rocks: ['#C06733', '#A9562C', '#D27540', '#9A4B24', '#B4663A', '#8C4421'],
    boulders: ['#B4663A', '#A9562C', '#C06733'],
    pebbles: ['#9A4B24', '#B4663A', '#8C4421', '#C06733'],
    arches: ['#B4663A', '#A9562C', '#C06733', '#9A4B24'],
    roots: ['#6B4A30', '#5A3D27'],
    water: '#5A9CB0',
    rockCount: 520,
    trees: { count: 260, near: 6, spread: 34, h: [2.2, 4.4], style: 'round', trunk: '#6B5A4C', crowns: ['#6FA33F', '#8BBF4E', '#557F2E', '#4E7A2A'] },
    bushes: null,
    hub: { top: ['#DCA06A', '#D3935D', '#E2AB76'], face: ['#C4743F', '#8E4524'], rim: ['#A85A33', '#B8693D', '#94502E', '#C27A49'] },
  },

  // jungle: dark earth trail under a tall canopy, mossy rock, mud, roots and streams, short sight lines
  jungle: {
    haze: '#A7BFA0', fog: [60, 250], summitFog: [170, 800], skyTop: '#D3E6D0', skyHor: '#A7BFA0',
    hemi: ['#EAF7DA', '#2F4A22', 1.7], sun: ['#FFF0C4', 2.0],
    hospital: 'Canopy Creek Clinic', wallWord: 'jungle bank',
    pal: {
      sand: ['#8E5E3C', '#875839', '#956441'],
      loose: ['#4A3322', '#43301F', '#523927'],
      mud: ['#4A3322', '#43301F', '#523927'],
      gravel: ['#6E4C31', '#66462C', '#755235'],
      bed: ['#5E5A48', '#545040'],
      sandEdge: ['#6F6A32', '#67632E'],
      ramp: ['#9E6E4A', '#976845'],
      lip: '#5E4630',
      rock: ['#3F7A33', '#4A8538', '#367030', '#2F6529', '#44803A', '#3B7431'],
      cliff: ['#4E5A3C', '#435035', '#56633F', '#3C4731', '#4A563A'],
      green: ['#6FA33F', '#7DB047', '#5F9637'],
    },
    greenAmount: 0.45,
    rocks: ['#6B7356', '#5E6A4C', '#757E5E', '#525C43', '#687255', '#4D5740'],
    boulders: ['#707A5A', '#646E50', '#7C8664'],
    pebbles: ['#5E6A4C', '#707A5A', '#525C43'],
    arches: ['#5E6A4C', '#6B7356', '#525C43', '#4D5740'],
    roots: ['#4A2E1C', '#5A3923', '#3E2617'],
    water: '#4F8E8A',
    rockCount: 260,
    trees: { count: 2600, near: 3.6, spread: 62, bias: 1.7, minUp: 0.3, h: [8, 16], style: 'canopy', trunk: '#5A4636', crowns: ['#3E7A2C', '#4F8F35', '#2F6524', '#5A9A3C', '#356F28'] },
    bushes: { count: 900, colors: ['#4C8A34', '#3D7A2B', '#5C9A3E', '#2F6A24'] },
    hub: { trees: true, top: ['#6A9E45', '#629640', '#72A64C'], face: ['#4A6A34', '#2F4424'], rim: ['#5E6A4C', '#6B7356', '#525C43', '#4D5740'] },
  },
};

export const themeOf = (route) => THEMES[route.theme || 'rocky'];
