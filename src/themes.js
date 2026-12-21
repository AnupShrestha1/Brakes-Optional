// How each mountain looks: ground colours, props, trees, sky, light and fog.
// A route picks its theme with `theme` (default 'rocky'); terrain.js, hub.js and main.js read it.

export const THEMES = {
  // red-rock canyon: warm sand trail, orange rock, a few small trees
  rocky: {
    song: 'rocky',
    dust: '#F8E2C2', // kicked up by the back wheel at speed (lighter than the sand so it reads)
    birds: { color: '#3A2418', count: 4 },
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
    hub: { trees: true, top: ['#DCA06A', '#D3935D', '#E2AB76'], face: ['#C4743F', '#8E4524'], rim: ['#A85A33', '#B8693D', '#94502E', '#C27A49'] },
  },

  // jungle: dark earth trail under a tall canopy, mossy rock, mud, roots and streams, short sight lines
  jungle: {
    song: 'jungle',
    intro: 'Roots knock your front wheel off the clean line, mud slows you down, streams splash speed off. The Vine Viper is on sale in the garage.',
    birds: { color: '#D8432E', count: 9 },
    haze: '#A7BFA0', fog: [60, 250], summitFog: [170, 800], skyTop: '#D3E6D0', skyHor: '#A7BFA0',
    hemi: ['#EAF7DA', '#2F4A22', 1.7], sun: ['#FFF0C4', 2.0],
    hospital: 'Canopy Creek Clinic', wallWord: 'jungle bank',
    weather: 'rain',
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

  // cliffs: pale granite high above the sea mist, wind-bent pines, exposed ridges with gusts, loose scree
  cliffs: {
    song: 'cliffs',
    dust: '#D8D2C6', // kicked up by the back wheel at speed
    intro: 'Wind gusts push you around on exposed ridges and cliff edges: steer against them. Scree slides like sand. The Ridgeback is on sale in the garage.',
    birds: { color: '#F4F6F8', count: 8 },
    haze: '#CAD7DF', fog: [100, 420], summitFog: [260, 1100], skyTop: '#B9D3E6', skyHor: '#DCE5EB',
    hemi: ['#F4F8FF', '#5C6670', 1.6], sun: ['#FFF4E0', 2.3],
    hospital: 'Seaspray Infirmary', wallWord: 'granite',
    pal: {
      sand: ['#C9C2B6', '#C2BBAF', '#D0C9BD'],
      loose: ['#E6E1D7', '#DDD7CB', '#ECE8DF'],
      mud: ['#E6E1D7', '#DDD7CB', '#ECE8DF'],
      gravel: ['#9E978C', '#948D82', '#A69F94'],
      bed: ['#8A8F94', '#80858A'],
      sandEdge: ['#A7A396', '#9F9B8E'],
      ramp: ['#D6CFC3', '#D0C9BC'],
      lip: '#8D877D',
      rock: ['#8E9389', '#868B81', '#969B90', '#7F847A', '#8A8F85', '#92978C'],
      cliff: ['#6E7378', '#62676C', '#787D82', '#5A5F64', '#696E73'],
      green: ['#8DAA5A', '#7E9C4E', '#97B463'],
    },
    greenAmount: 0.5,
    rocks: ['#8A8F94', '#7C8186', '#9A9FA3', '#6E7378', '#A3A7AA', '#80858A'],
    boulders: ['#9A9FA3', '#8A8F94', '#A8ACAF'],
    pebbles: ['#7C8186', '#9A9FA3', '#6E7378'],
    arches: ['#8A8F94', '#7C8186', '#9A9FA3', '#6E7378'],
    roots: ['#5B4A3E', '#4D3E33'],
    water: '#5C8FB0',
    rockCount: 620,
    trees: { count: 420, near: 6, spread: 40, minUp: 0.55, h: [3, 7.5], style: 'pine', trunk: '#5B4A3E', crowns: ['#3E5E3A', '#4A6B44', '#355233', '#52744A'] },
    bushes: { count: 500, colors: ['#8DAA5A', '#7E9C4E', '#A3B86E', '#97A866'] },
    hub: { trees: true, top: ['#9DB07A', '#94A872', '#A5B882'], face: ['#8A8F94', '#5A5F64'], rim: ['#9A9FA3', '#8A8F94', '#A8ACAF', '#7C8186'] },
  },

  // snow: a white mountain under a cold sky, dark rock showing through, snow-tipped pines, ice and powder, snowfall
  snow: {
    song: 'snow',
    dust: '#F4F8FC', // kicked up by the back wheel at speed
    intro: 'Ice barely grips, so you slide wide; deep powder bogs you down. The Glacier fat bike is on sale in the garage.',
    birds: { color: '#1E2126', count: 3 },
    haze: '#DCE6EF', fog: [90, 360], summitFog: [240, 1000], skyTop: '#AFC8E0', skyHor: '#E3EBF2',
    hemi: ['#F2F7FF', '#7C8FA6', 1.75], sun: ['#FFF6EA', 2.2],
    hospital: 'Frostbite Mountain Hospital', wallWord: 'snowbank',
    tracks: ['#7C8FA6', 0.35], // tyre tracks everywhere in the snow
    weather: 'snow',
    pal: {
      sand: ['#E8EEF4', '#E1E8EF', '#EEF3F8'],          // packed snow trail
      loose: ['#FFFFFF', '#F7FAFD', '#FBFDFF'],         // powder
      mud: ['#FFFFFF', '#F7FAFD', '#FBFDFF'],
      gravel: ['#8C96A0', '#7F8993', '#98A2AB'],
      bed: ['#9CC4DE', '#90BAD6'],                      // ice
      sandEdge: ['#D2DCE6', '#CAD5E0'],
      ramp: ['#F0F4F8', '#EAF0F5'],
      lip: '#B9C6D3',
      rock: ['#F4F7FA', '#EDF2F6', '#F8FAFC', '#E6ECF2', '#F1F5F9', '#E9EFF4'],
      cliff: ['#5E6670', '#545B64', '#69717A', '#4C535B', '#626A73'],
      green: ['#C9D7E4', '#BFCFDD', '#D3DFEA'],         // blue-shadowed drifts
    },
    greenAmount: 0.55,
    rocks: ['#5E6670', '#545B64', '#69717A', '#4C535B', '#717981', '#626A73'],
    boulders: ['#69717A', '#5E6670', '#747C84'],
    pebbles: ['#5E6670', '#69717A', '#4C535B'],
    arches: ['#5E6670', '#545B64', '#69717A', '#4C535B'],
    roots: ['#4C535B', '#3F454C'],
    water: '#8FBCD8',
    rockCount: 480,
    trees: { count: 700, near: 5, spread: 44, minUp: 0.55, h: [4, 9], style: 'pine', trunk: '#4E3F35', crowns: ['#2F4A3A', '#36533F', '#E9EFF4', '#2A4334'] },
    bushes: { count: 400, colors: ['#FFFFFF', '#F2F6FA', '#E6EDF3'] },
    hub: { trees: true, top: ['#F3F6F9', '#EBF0F5', '#F8FAFC'], face: ['#C9D4DE', '#5E6670'], rim: ['#69717A', '#5E6670', '#747C84', '#545B64'] },
  },

  // volcano: black basalt under a dusky red sky, falling ash, charred trees, lava glowing under the bridges
  volcano: {
    song: 'volcano',
    dust: '#9A908A',
    birds: { color: '#141010', count: 2 },
    intro: 'Loose ash slides like sand and drags at your wheels; the gorges run with lava. The Magma bike is on sale in the garage.',
    haze: '#7A4A3E', fog: [80, 330], summitFog: [220, 900], skyTop: '#3A2430', skyHor: '#8A4A3A',
    hemi: ['#FFE2CC', '#6A3A2A', 1.9], sun: ['#FFB070', 2.5],
    hospital: 'Ember Ridge Burns Unit', wallWord: 'basalt',
    weather: 'ash',
    bridgeWater: '#FF6A1A', // lava under the bridges
    pal: {
      sand: ['#7A706A', '#736963', '#827770'],
      loose: ['#8C8480', '#847C78', '#948C88'],
      mud: ['#8C8480', '#847C78', '#948C88'],
      gravel: ['#5A504A', '#534A44', '#625750'],
      bed: ['#FF6A1A', '#F05A14'],
      sandEdge: ['#625852', '#5A514B'],
      ramp: ['#8A7E76', '#82776F'],
      lip: '#4E4440',
      rock: ['#5A4C46', '#4E423D', '#64544D', '#544741', '#5E4F48', '#4A3F3A'],
      cliff: ['#46393A', '#503F3C', '#5A4642', '#3E3334', '#4C3D3A'],
      green: ['#C8461E', '#D85A24', '#B83C18'],
    },
    greenAmount: 0.82,
    rocks: ['#4E423D', '#5A4C46', '#443A36', '#64544D', '#544741', '#3E3431'],
    boulders: ['#5A4C46', '#4E423D', '#64544D'],
    pebbles: ['#2E2A2A', '#3A3432', '#241F1E'],
    arches: ['#2E2A2A', '#3A3432', '#241F1E', '#443D3A'],
    roots: ['#2A2424', '#1E1A1A'],
    water: '#FF6A1A',
    rockCount: 560,
    trees: { count: 260, near: 6, spread: 40, minUp: 0.55, h: [3, 7], style: 'pine', trunk: '#1E1A18', crowns: ['#2E2826', '#3A3230', '#241E1C'] },
    bushes: null,
    hub: { trees: true, top: ['#4A4442', '#433E3C', '#524B49'], face: ['#3A3432', '#1E1A1A'], rim: ['#2E2A2A', '#3A3432', '#241F1E', '#443D3A'] },
  },
};

export const themeOf = (route) => THEMES[route.theme || 'rocky'];
