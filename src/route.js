// The routes, by mountain. ROUTE is the route being played: setRoute() swaps it, and modules that
// import ROUTE always see the current one (terrain.loadRoute() rebuilds the world for it).
// The route format is described in rocky1.js.

import ROCKY_1 from './rocky1.js';
import ROCKY_2 from './rocky2.js';
import ROCKY_3 from './rocky3.js';
import ROCKY_4 from './rocky4.js';
import JUNGLE_1 from './jungle1.js';
import JUNGLE_2 from './jungle2.js';
import JUNGLE_3 from './jungle3.js';
import JUNGLE_4 from './jungle4.js';
import CLIFFS_1 from './cliffs1.js';
import CLIFFS_2 from './cliffs2.js';
import CLIFFS_3 from './cliffs3.js';
import CLIFFS_4 from './cliffs4.js';
import SNOW_1 from './snow1.js';
import SNOW_2 from './snow2.js';
import SNOW_3 from './snow3.js';
import SNOW_4 from './snow4.js';
import VOLCANO_1 from './volcano1.js';
import VOLCANO_2 from './volcano2.js';
import VOLCANO_3 from './volcano3.js';
import VOLCANO_4 from './volcano4.js';

// the same for every route
const SHARED = {
  // Coins spawn only from 25% of the way into each stretch (anti-farming rule).
  coinStart: 0.25,
  // PLACEHOLDER values, still to be decided: these match the samples on the Results design board.
  // Each stretch earns coins × its medal multiplier; finishing the route multiplies the sum.
  coinMult: { gold: 3, silver: 2, bronze: 1.5, none: 1 },
  finishMult: 1.5,
};

export const ROUTES = {};
for (const r of [ROCKY_1, ROCKY_2, ROCKY_3, ROCKY_4, JUNGLE_1, JUNGLE_2, JUNGLE_3, JUNGLE_4, CLIFFS_1, CLIFFS_2, CLIFFS_3, CLIFFS_4, SNOW_1, SNOW_2, SNOW_3, SNOW_4, VOLCANO_1, VOLCANO_2, VOLCANO_3, VOLCANO_4]) ROUTES[r.id] = { ...SHARED, ...r };

export let ROUTE = ROUTES['rocky-1'];
export function setRoute(id) { ROUTE = ROUTES[id]; }

// Mountains (chapters) and their routes (levels), each route harder than the one before.
// Finishing a route opens the next one's gate; finish every route on a mountain to open the next mountain.
export const MOUNTAINS = [
  { name: 'Rocky', colors: ['#C56F3E', '#8E4524', '#E09A64'], routes: ['rocky-1', 'rocky-2', 'rocky-3', 'rocky-4'] },
  { name: 'Jungle', need: 'Finish Rocky', colors: ['#4E6B3A', '#33472A', '#5E7A48'], routes: ['jungle-1', 'jungle-2', 'jungle-3', 'jungle-4'] },
  { name: 'Cliffs', need: 'Finish Jungle', colors: ['#8A8F94', '#5A5F64', '#A8ACAF'], routes: ['cliffs-1', 'cliffs-2', 'cliffs-3', 'cliffs-4'] },
  { name: 'Snow', need: 'Finish Cliffs', colors: ['#E6ECF2', '#8C96A0', '#FFFFFF'], routes: ['snow-1', 'snow-2', 'snow-3', 'snow-4'] },
  { name: 'Volcano', need: 'Finish Snow', colors: ['#3A3432', '#1E1A1A', '#E8541E'], routes: ['volcano-1', 'volcano-2', 'volcano-3', 'volcano-4'] },
];

export const CP_NAMES = ['Start', 'Checkpoint 1', 'Checkpoint 2', 'Checkpoint 3', 'Checkpoint 4', 'Checkpoint 5', 'Finish'];
