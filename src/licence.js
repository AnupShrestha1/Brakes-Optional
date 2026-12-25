// Buckle's driving licence: every point of damage ever done counts towards the next rank, so no crash is wasted.
// Ranks pay coins once; some also hand over a prop or an outfit that money can't buy (outfits with a rank).
// save.rank is the last rank paid out. Past the top, each further STAR of damage pays again.
import { OUTFITS } from './outfits.js';

export const RANKS = [
  [0, 'Pedestrian', 0], [1500, 'Learner', 150], [5000, 'Kerb inspector', 300], [12000, 'Sunday driver', 450], [25000, 'Bumper kisser', 700],
  [45000, 'Lamp post magnet', 1000], [75000, 'Road hazard', 1400], [120000, 'Uninsurable', 2000], [180000, 'Repeat offender', 2700], [260000, 'Professional passenger', 3500],
  [370000, 'Public menace', 4500], [520000, 'Known to the ambulance', 6000], [720000, 'Banned in three counties', 8000], [1e6, 'Crash scholar', 10000], [1.35e6, 'Exhibit A to Z', 12500],
  [1.8e6, 'Act of gravity', 15000], [2.4e6, 'Natural disaster', 18000], [3.2e6, 'Urban legend', 22000], [4.2e6, 'Extinction event', 27000], [5.5e6, 'Brakes: none', 40000],
].map(([from, name, pay], i) => ({ n: i + 1, from, name, pay }));
const STAR = 1.5e6, STAR_PAY = 25000, TOP = RANKS.length, GIFTS = [5, 10, 15];

// where a career total stands: { n, name, from, to }
export function rankAt(damage) {
  const r = RANKS.filter((x) => x.from <= damage).pop(), stars = r.n === TOP ? Math.floor((damage - r.from) / STAR) : 0;
  return { n: r.n + stars, name: r.name + (stars ? ` ${'★'.repeat(Math.min(5, stars))}` : ''), from: r.from + stars * STAR, to: r.n === TOP ? r.from + (stars + 1) * STAR : RANKS[r.n].from };
}
// what reaching rank n hands over, in words, for the licence itself
export function prizeAt(n, save) {
  const o = OUTFITS.find((x) => x.rank === n);
  return { pay: n > TOP ? STAR_PAY : RANKS[n - 1].pay, outfit: o && !save.own.outfits.includes(o.id) ? o : null, gift: GIFTS.includes(n) };
}
// pays every rank reached since last time: { up, name, pay, items: [names], wear }
export function promote(save, PROPS) {
  const now = rankAt(save.stats.damage).n;
  if (now <= save.rank) return null;
  let pay = 0, wear = null; const items = [];
  for (let n = save.rank + 1; n <= now; n++) {
    const p = prizeAt(n, save); pay += p.pay;
    if (p.outfit) { save.own.outfits.push(p.outfit.id); items.push(p.outfit.name); wear = p.outfit.id; }
    if (p.gift) { const g = PROPS.filter((x) => !x.hidden && !save.own.props.includes(x.id)).sort((a, b) => a.price - b.price)[0]; if (g) { save.own.props.push(g.id); items.push(g.name); } }
  }
  save.rank = now;
  return { n: now, name: rankAt(save.stats.damage).name, pay, items, wear };
}
