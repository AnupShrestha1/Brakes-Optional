// The incident log: odd ways to get hurt, each ticked off (and paid for) the first time it happens.
// save.log holds the ids of the ones on record.

export const INCIDENTS = [
  { id: 'ride', text: 'Crushed by own vehicle', pay: 200, how: "Get thrown off early, so the vehicle lands on you." },
  { id: 'window', text: 'Left through a window', pay: 200, how: "There's a glass wall in the street below the Grand Stairs." },
  { id: 'cones', text: 'Injured by a traffic cone', pay: 300, how: "Put a Traffic Cone right where you land." },
  { id: 'nothing', text: 'Barely a scratch', pay: 300, how: "Finish with less than 200 damage. Go slowly and bail straight away. Rush Hour is best." },
  { id: 'gust', text: 'Blown along by the wind', pay: 300, how: "Come to rest too early and the wind may help." },
  { id: 'strike', text: 'Mistaken for a bowling ball', pay: 400, how: "Go to the Bowling Alley, or put Giant Pins at the bottom of any map." },
  { id: 'head', text: '3,000 damage to the head alone', pay: 600, how: "Fall a long way and land head first. The Skyscraper is good for it." },
  { id: 'bail', text: 'Jumped at the last second', pay: 600, how: "Bail in the last half second before the vehicle crashes." },
  { id: 'fly', text: 'In the air for five seconds', pay: 800, how: "The Moon Base has the least gravity." },
  { id: 'spin', text: 'Three flips in one go', pay: 800, how: "Lean one way all the way through a long fall." },
  { id: 'car', text: 'Run over by a car or van', pay: 800, how: "Land in the traffic on Rush Hour." },
  { id: 'bus', text: 'Run over by a bus', pay: 1000, how: "There's a bus on Rush Hour. Be in front of it." },
  { id: 'tnt', text: 'Set off three TNT crates in one run', pay: 1000, how: "Put three TNT Crates close together." },
  { id: 'cactus', text: 'Lost a fight with a cactus', pay: 1000, how: "Put a Cactus where you land, or find the ones on the Broken Coaster." },
  { id: 'vending', text: 'Assaulted a vending machine', pay: 1000, how: "Put a Vending Machine where you land." },
  { id: 'glove', text: 'Knocked out by a machine', pay: 1500, how: "Put a Boxing Glove in your own way." },
  { id: 'bees', text: 'Pursued by bees', pay: 1000, how: "Knock over a Beehive." },
  { id: 'zap', text: 'Connected to the mains', pay: 1200, how: "Put an Electric Fence where you land." },
  { id: 'wash', text: 'Washed at the wrong temperature', pay: 1500, how: "Put a Washing Machine where you land." },
  { id: 'piano', text: 'Played the piano, badly', pay: 1500, how: "Go under a Grand Piano. The rope won't hold." },
  { id: 'ball', text: 'Met a wrecking ball', pay: 1500, how: "Hang a Wrecking Ball in your own way." },
  { id: 'loo', text: 'Blown up on the toilet', pay: 1500, how: "Stay sitting on the Portable Toilet until it crashes." },
  { id: 'balloon', text: 'Let down by party balloons', pay: 1500, how: "Stay in the Garden Chair until the last balloon pops." },
  { id: 'mug', text: 'Hurt by crockery', pay: 2000, how: "There are mugs on the counter in the Giant Kitchen." },
  { id: 'floor', text: 'Went through the floor', pay: 3000, how: "No floor in the Condemned House holds for long." },
  { id: 'press', text: 'Stamped by a machine', pay: 3000, how: "Lie under a press at Quality Control. They keep strict time." },
  { id: 'reject', text: 'Failed inspection', pay: 3500, how: "Ride the belts at Quality Control all the way to the end." },
  { id: 'train', text: 'Lost by the airline', pay: 3000, how: "Get in the way of a baggage train at Baggage Claim." },
];

// what a hit on Buckle was, if it's one for the log: h is { dmg, kind, other }, props the things on the map
export function incidentOf(h, props, vehicleBody) {
  const { kind, other, dmg } = h;
  if (!other && other !== 0) return null;
  if (kind === 'box') {
    if (other.body === vehicleBody) return dmg > 30 ? 'ride' : null;
    const P = other.data, id = P && P.def.id;
    if (P && P.drive && (id === 'car' || id === 'van')) return 'car';
    return { glass: 'window', cone: dmg > 1 && 'cones', pins: 'strike', bigpin: 'strike', bus: 'bus', piano: 'piano', vending: 'vending', mug: 'mug', can: 'mug', tug: 'train', board: 'floor' }[id] || null;
  }
  if (kind === 'sphere') return props.some((P) => P.ball === other) ? 'ball' : null;
  return kind !== 'static' ? null : other.sharp ? 'cactus' : h.stamp ? 'press' : null;
}
// and the ones that depend on how the whole run went
export function incidentsAfter(r) {
  return [r.total < 200 && 'nothing', r.gusts > 0 && 'gust', r.head >= 3000 && 'head', r.air >= 5 && 'fly', r.flips >= 3 && 'spin', r.tnt >= 3 && 'tnt'].filter(Boolean);
}
