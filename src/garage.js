// The garage: coins buy upgrades (Speed, Control, Stability, five levels each) and new bikes.
// Each mountain you open puts one new bike on sale; a bike adds base levels to every stat and has its own paint.
// The test bots always ride the stock bike, so medal times are set for it: upgrades make medals easier.

export const STATS = [
  { key: 'speed', name: 'Speed', desc: 'Pedal to a higher top speed, less drag at full tilt' },
  { key: 'control', name: 'Control', desc: 'Sharper steering, berms that hold you harder' },
  { key: 'stability', name: 'Stability', desc: 'Smaller landing staggers, roots knock you less' },
];
export const MAX_LEVEL = 5;
// price of the next level, by the level you're buying (1-5)
export const PRICES = [200, 400, 800, 1400, 2200];

export const BIKES = [
  { id: 'dusty', name: 'Dusty', mountain: null, price: 0, paint: ['#B5532F', '#7D3A22'], base: 0, blurb: 'The trusty starter hardtail' },
  { id: 'viper', name: 'Vine Viper', mountain: 'Jungle', price: 3000, paint: ['#3F8A3A', '#24552A'], base: 1, blurb: 'Light trail bike: +1 to every stat' },
  { id: 'ridge', name: 'Ridgeback', mountain: 'Cliffs', price: 6000, paint: ['#3F6AA8', '#27446E'], base: 2, blurb: 'Enduro rig: +2 to every stat' },
  { id: 'glacier', name: 'Glacier', mountain: 'Snow', price: 10000, paint: ['#E6ECF0', '#6F818F'], base: 3, blurb: 'Downhill sled: +3 to every stat' },
];
export const bikeById = (id) => BIKES.find((b) => b.id === id) || BIKES[0];

// the save's garage: { levels: { speed, control, stability }, bikes: [owned ids], bike: ridden id }
export function garageOf(save) {
  const g = save.garage || (save.garage = {});
  g.levels = Object.assign({ speed: 0, control: 0, stability: 0 }, g.levels);
  if (!Array.isArray(g.bikes)) g.bikes = ['dusty'];
  if (!g.bikes.includes(g.bike)) g.bike = 'dusty';
  return g;
}

// effective level of each stat: bought upgrades plus the ridden bike's base
export function effectiveLevels(g) {
  const b = bikeById(g.bike).base;
  return { speed: g.levels.speed + b, control: g.levels.control + b, stability: g.levels.stability + b };
}

// set the physics for these levels (levels of 0 = the stock bike). P0 holds the stock values.
let P0 = null;
export function applyStats(P, bike, lv) {
  if (!P0) P0 = { ...P };
  Object.assign(P, P0);
  P.pedalTop = P0.pedalTop + 0.9 * lv.speed;
  P.accel = P0.accel * (1 + 0.05 * lv.speed);
  P.drag = P0.drag * (1 - 0.03 * lv.speed);
  P.turn = P0.turn * (1 + 0.04 * lv.control);
  P.steerEase = P0.steerEase * (1 + 0.04 * lv.control);
  P.bermGrip = P0.bermGrip * (1 + 0.05 * lv.control);
  P.rootKnock = P0.rootKnock * Math.max(0.4, 1 - 0.1 * lv.stability);
  P.barsRecover = P0.barsRecover * (1 + 0.06 * lv.stability);
  bike.stability = lv.stability;
}
