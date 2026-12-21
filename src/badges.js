// Achievements: sixteen badges worked out from the save (nothing extra to track), shown on the Stats screen.
// Earned ones are remembered so a toast can announce each the first time it's reached.

export const BADGES = [
  { id: 'first', name: 'First descent', desc: 'Finish any route', test: (c) => c.routesDone >= 1 },
  { id: 'gold1', name: 'Gold rush', desc: 'Win a gold medal', test: (c) => c.golds >= 1 },
  { id: 'clean', name: 'Clean sweep', desc: 'Gold on every stretch of a route', test: (c) => c.goldRoute },
  { id: 'rocky', name: 'Red rock', desc: 'Finish every Rocky route', test: (c) => c.mtnDone[0] },
  { id: 'jungle', name: 'Canopy', desc: 'Finish every Jungle route', test: (c) => c.mtnDone[1] },
  { id: 'cliffs', name: 'Windswept', desc: 'Finish every Cliffs route', test: (c) => c.mtnDone[2] },
  { id: 'snow', name: 'Snowbound', desc: 'Finish every Snow route', test: (c) => c.mtnDone[3] },
  { id: 'volcano', name: 'Summit of summits', desc: 'Finish every Volcano route', test: (c) => c.mtnDone[4] },
  { id: 'km50', name: 'Long haul', desc: 'Ride 50 km in all', test: (c) => c.life.dist >= 50000 },
  { id: 'air', name: 'Frequent flyer', desc: 'Spend 5 minutes in the air', test: (c) => c.life.air >= 300 },
  { id: 'speed', name: 'Terminal velocity', desc: 'Hit 120 km/h', test: (c) => c.life.top * 3.6 >= 120 },
  { id: 'garage', name: 'Fully loaded', desc: 'Max out one upgrade', test: (c) => c.maxedStat },
  { id: 'streak', name: 'Daily rider', desc: 'A 5-day daily challenge streak', test: (c) => c.streak >= 5 },
  { id: 'bonus', name: 'Bonus hunter', desc: 'Finish a bonus route', test: (c) => c.bonusDone },
  { id: 'racewin', name: 'Race winner', desc: 'Beat all three rivals in a race', test: (c) => c.raceWins >= 1 },
  { id: 'flyer', name: 'Fly the rough', desc: 'Clear a jump line without touching the rough', test: (c) => c.flewLine },
];

// which badges are earned now; ctx is built in main.js from the save
export function earned(ctx) { return BADGES.filter((b) => b.test(ctx)).map((b) => b.id); }
