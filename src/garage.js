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
  { id: 'dusty', name: 'Dusty', mountain: null, price: 0, paint: ['#B5532F', '#7D3A22'], base: 0, tyre: 1, blurb: 'The trusty starter hardtail' },
  { id: 'viper', name: 'Vine Viper', mountain: 'Jungle', price: 3000, paint: ['#3F8A3A', '#24552A'], base: 1, tyre: 1.2, blurb: 'Light trail bike: +1 to every stat' },
  { id: 'ridge', name: 'Ridgeback', mountain: 'Cliffs', price: 6000, paint: ['#3F6AA8', '#27446E'], base: 2, tyre: 1.5, blurb: 'Enduro rig: +2 to every stat' },
  { id: 'glacier', name: 'Glacier', mountain: 'Snow', price: 10000, paint: ['#E6ECF0', '#6F818F'], base: 3, tyre: 2.1, blurb: 'Fat-tyre downhill sled: +3 to every stat' },
  { id: 'magma', name: 'Magma', mountain: 'Volcano', price: 15000, paint: ['#2A2422', '#E8541E'], base: 4, tyre: 1.7, blurb: 'Carbon downhill race bike: +4 to every stat' },
];
// rider outfits: looks only, to spend spare coins on
export const OUTFITS = [
  { id: 'trail', name: 'Trail Blue', price: 0, jersey: '#2F62D6', jersey2: '#5D86E8', shorts: '#2B3550', helmet: '#F08A3C' },
  { id: 'sunset', name: 'Sunset', price: 500, jersey: '#E8603C', jersey2: '#F4A04A', shorts: '#3A2418', helmet: '#FFC83D' },
  { id: 'canopy', name: 'Canopy', price: 800, jersey: '#3E7A2C', jersey2: '#7DB047', shorts: '#2A3A22', helmet: '#E9D8A6' },
  { id: 'night', name: 'Night Rider', price: 1200, jersey: '#1E1E28', jersey2: '#C8372B', shorts: '#14141A', helmet: '#2B2B36' },
  { id: 'snowblind', name: 'Snowblind', price: 1500, jersey: '#F2F6FA', jersey2: '#8FBCD8', shorts: '#5E6670', helmet: '#E6503C' },
  { id: 'ember', name: 'Ember', price: 1800, jersey: '#2A2422', jersey2: '#E8541E', shorts: '#1A1414', helmet: '#E8541E' },
  { id: 'gold', name: 'Gold Rush', price: 2500, jersey: '#FFC83D', jersey2: '#FFE08A', shorts: '#2B1A12', helmet: '#FFFFFF' },
];
export const outfitById = (id) => OUTFITS.find((o) => o.id === id) || OUTFITS[0];

export const bikeById = (id) => BIKES.find((b) => b.id === id) || BIKES[0];

// the save's garage: { levels: { speed, control, stability }, bikes: [owned ids], bike: ridden id, outfits: [owned ids], outfit: worn id }
export function garageOf(save) {
  const g = save.garage || (save.garage = {});
  g.levels = Object.assign({ speed: 0, control: 0, stability: 0 }, g.levels);
  if (!Array.isArray(g.bikes)) g.bikes = ['dusty'];
  if (!g.bikes.includes(g.bike)) g.bike = 'dusty';
  if (!Array.isArray(g.outfits)) g.outfits = ['trail'];
  if (!g.outfits.includes(g.outfit)) g.outfit = 'trail';
  return g;
}

// effective level of each stat: bought upgrades plus the ridden bike's base
export function effectiveLevels(g) {
  const b = bikeById(g.bike).base;
  return { speed: g.levels.speed + b, control: g.levels.control + b, stability: g.levels.stability + b };
}

// what a stat does at an effective level, in numbers a player can read (base = the stock bike's values)
export function statValue(key, level, base) {
  if (key === 'speed') return `${Math.round((base.pedalTop + 0.9 * level) * 3.6)} km/h pedalling`;
  if (key === 'control') return `+${4 * level}% steering`;
  const deg = Math.max(10, 25 * (1 - 0.15 * level));
  return `${Math.round(deg)}° landing stagger`;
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
