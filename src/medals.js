// Four medals per map for damage in one run. The targets come from measured runs: bronze is a decent crash with a new
// player's kit, gold a good one with everything upgraded, platinum better than a random player ever managed.
// Which ones you hold follows from save.best; save.medals only remembers how many have been paid.
export const MEDALS = [['Bronze', '#D08A4E', 150], ['Silver', '#C9D2DC', 400], ['Gold', '#FFD21F', 1200], ['Platinum', '#9BE4F2', 4000]];
const K = {
  stairs: [4, 10, 20, 28], megaramp: [4, 10, 17, 25], quarry: [5, 11, 19, 28], rush: [5, 10, 17, 26], bowl: [6, 12, 20, 30], site: [5, 10, 16, 25], ski: [7, 15, 24, 35],
  pinball: [5, 11, 19, 28], kitchen: [6, 13, 21, 34], house: [6, 12, 18, 26], coaster: [6, 13, 19, 28], airport: [8, 14, 22, 30], moon: [6, 12, 21, 30], factory: [10, 18, 28, 38], tower: [18, 28, 40, 60],
};
export const medalTargets = (id) => (K[id] || K.stairs).map((k) => k * 1000);
export const medalsFor = (id, best) => medalTargets(id).filter((n) => (best || 0) >= n).length;
export const medalCount = (save) => Object.entries(save.best).reduce((a, [id, b]) => a + (K[id] ? medalsFor(id, b) : 0), 0);
// pays any medals on this map not paid before: [{ text, pay, medal }]
export function award(save, map) {
  const have = medalsFor(map.id, save.best[map.id]), out = [];
  for (let k = save.medals[map.id] || 0; k < have; k++) out.push({ text: `${MEDALS[k][0]} medal: ${medalTargets(map.id)[k].toLocaleString('en-US')} damage`, pay: Math.round(MEDALS[k][2] * map.pay), medal: k });
  save.medals[map.id] = Math.max(have, save.medals[map.id] || 0);
  return out;
}
