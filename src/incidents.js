// The incident log: odd ways to get hurt, each ticked off (and paid for) the first time it happens.
// save.log holds the ids of the ones on record.

export const INCIDENTS = [
  { id: 'ride', text: 'Crushed by own vehicle', pay: 200 },
  { id: 'window', text: 'Left through a window', pay: 200 },
  { id: 'cones', text: 'Injured by a traffic cone', pay: 300 },
  { id: 'nothing', text: 'Walked away unhurt', pay: 300 },
  { id: 'gust', text: 'Blown along by the wind', pay: 300 },
  { id: 'strike', text: 'Mistaken for a bowling ball', pay: 400 },
  { id: 'head', text: '3,000 damage to the head alone', pay: 600 },
  { id: 'bail', text: 'Jumped at the last second', pay: 600 },
  { id: 'fly', text: 'In the air for five seconds', pay: 800 },
  { id: 'spin', text: 'Three flips in one go', pay: 800 },
  { id: 'car', text: 'Run over by a car or van', pay: 800 },
  { id: 'bus', text: 'Run over by a bus', pay: 1000 },
  { id: 'tnt', text: 'Set off three TNT crates in one run', pay: 1000 },
  { id: 'cactus', text: 'Lost a fight with a cactus', pay: 1000 },
  { id: 'vending', text: 'Assaulted a vending machine', pay: 1000 },
  { id: 'glove', text: 'Knocked out by a machine', pay: 1500 },
  { id: 'piano', text: 'Played the piano, badly', pay: 1500 },
  { id: 'ball', text: 'Met a wrecking ball', pay: 1500 },
  { id: 'mug', text: 'Hurt by crockery', pay: 2000 },
  { id: 'train', text: 'Lost by the airline', pay: 3000 },
];

// what a hit on Buckle was, if it's one for the log: h is { dmg, kind, other }, props the things on the map
export function incidentOf(h, props, vehicleBody) {
  const { kind, other, dmg } = h;
  if (!other && other !== 0) return null;
  if (kind === 'box') {
    if (other.body === vehicleBody) return dmg > 30 ? 'ride' : null;
    const P = other.data, id = P && P.def.id;
    if (P && P.drive && (id === 'car' || id === 'van')) return 'car';
    return { glass: 'window', cone: dmg > 1 && 'cones', pins: 'strike', bus: 'bus', piano: 'piano', vending: 'vending', mug: 'mug', can: 'mug', tug: 'train' }[id] || null;
  }
  if (kind === 'sphere') return props.some((P) => P.ball === other) ? 'ball' : null;
  return kind === 'static' && other.sharp ? 'cactus' : null;
}
// and the ones that depend on how the whole run went
export function incidentsAfter(r) {
  return [r.total < 100 && 'nothing', r.gusts > 0 && 'gust', r.head >= 3000 && 'head', r.air >= 5 && 'fly', r.flips >= 3 && 'spin', r.tnt >= 3 && 'tnt'].filter(Boolean);
}
