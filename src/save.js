// Local progress. localStorage can throw (private mode, blocked storage), so every access is guarded.
const KEY = 'brakes-optional-v1';

const fresh = () => ({
  v: 1,
  coins: 0,
  stars: {},          // "route-delivery" -> best stars (0-3)
  bikes: ['rusty'],
  bike: 'rusty',
  owned: [],          // cosmetic ids
  helmet: null,
  trail: null,
  sessions: 0,
  muted: false,
  tutorialDone: false,
});

let data = fresh();

export const Save = {
  load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) data = Object.assign(fresh(), JSON.parse(raw));
    } catch (e) { data = fresh(); }
    data.sessions += 1;
    this.write();
    return data;
  },
  write() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* ignore */ } },
  get d() { return data; },

  starsFor(r, d) { return data.stars[`${r}-${d}`] || 0; },
  setStars(r, d, s) {
    const k = `${r}-${d}`;
    const before = data.stars[k] || 0;
    if (s > before) data.stars[k] = s;
    this.write();
    return Math.max(0, s - before); // newly earned
  },
  totalStars() { return Object.values(data.stars).reduce((a, b) => a + b, 0); },
  routeStars(r) { let t = 0; for (let d = 0; d < 6; d++) t += this.starsFor(r, d); return t; },
  deliveryOpen(r, d) { return d === 0 || this.starsFor(r, d - 1) > 0; },
  addCoins(n) { data.coins += n; this.write(); },
};
