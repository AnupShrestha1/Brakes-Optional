// Dev-only bot test for a route, run from the page console on localhost:
//   const { test, checkpoints } = await import('/.claude/bottest.js');
//   test('rocky-2', [[1, 14, 0], [3.5, 30, 1]])   // [corner factor, pedal top speed, platform line]
// Reports each bot's result, stretch times, and any hop that wasn't off a jump, drop or platform.
// Never writes the player's save.

const B = window.__bo;
B.platform.store = () => {};

export function test(id, configs) {
  B.route(id);
  const bike = B.bike, T = B.T, R = B.ROUTE;
  const planned = R.features.filter((f) => /kicker|drop/.test(f.type)).map((f) => [f.s - 3, f.s + 12]);
  for (const p of R.platforms) {
    let s = p.s + p.ramp;
    for (const [l, g] of p.decks) { s += l; planned.push([s - 3, s + g + 3]); s += g; }
    planned.push([s - 2, s + 16]);
  }
  const isPlanned = (s) => planned.some(([a, b]) => s > a && s < b);
  const out = {}, best = [], cf2 = [], cf1 = [];
  for (const [cf, top, alt] of configs) {
    B.botCorner = cf; B.botTop = top; B.botMax = top + 10; B.botAlt = !!alt; B.bot(true); B.start(0);
    const ev = [];
    let cur = null;
    for (let i = 0; i < 600 * 120 && B.G.state === 'ride'; i++) {
      B.sim(1 / 120, true);
      if (bike.airborne && !cur) cur = { s: +bike.s.toFixed(0), h: 0, v: +bike.speed.toFixed(0) };
      if (cur) cur.h = Math.max(cur.h, bike.pos.y - T.groundH(bike.pos.x, bike.pos.z));
      if (!bike.airborne && cur) { if (cur.h > 0.15 && !isPlanned(cur.s)) ev.push([cur.s, +cur.h.toFixed(2), cur.v]); cur = null; }
    }
    B.G.run.forEach((x, i) => {
      if (!x) return;
      best[i] = Math.min(best[i] ?? 1e9, x.time);
      if (cf === 2) cf2[i] = Math.min(cf2[i] ?? 1e9, x.time);
      if (cf === 1) cf1[i] = Math.min(cf1[i] ?? 1e9, x.time);
    });
    out[`${cf}/${top}${alt ? 'a' : ''}`] = [B.G.state, bike.crashed && bike.crashed.kind, +bike.s.toFixed(0), B.G.run.map((r) => r && r.time.toFixed(1)).join(' '), ev.slice(0, 8)];
  }
  B.bot(false);
  // medal targets: gold = best of all bots + 0.5, silver = the cf 2 bot + 0.5, bronze = the careful cf 1 bot + 1.5
  const medals = best.map((b, i) => {
    const g = +(b + 0.5).toFixed(1), br = +((cf1[i] ?? b) + 1.5).toFixed(1);
    // silver sits between them even when the cf 2 bot happened to be slower than the careful one
    const sv = +Math.min(Math.max((cf2[i] ?? b) + 0.5, g), br - 1).toFixed(1);
    return [g, sv, br];
  });
  return { out, medals };
}

// where to put 5 checkpoints so each stretch takes about the same riding time (for a medium bot);
// returns the s values to start from, before nudging each onto a calm spot
export function checkpoints(id) {
  B.route(id);
  const bike = B.bike;
  B.botCorner = 2; B.botTop = 14; B.botMax = 24; B.botAlt = false; B.bot(true); B.start(0);
  const ts = [];
  let t = 0;
  for (let i = 0; i < 600 * 120 && B.G.state === 'ride'; i++) {
    B.sim(1 / 120, true); t += 1 / 120;
    const k = Math.floor(bike.s / 10);
    if (!ts[k]) ts[k] = t;
  }
  B.bot(false);
  return { state: B.G.state, total: +t.toFixed(1), at: [1, 2, 3, 4, 5].map((i) => ts.findIndex((x) => x >= (t * i) / 6) * 10) };
}

// Medal targets from standing starts: each bot rides every stretch on its own from that stretch's checkpoint,
// so a medal never depends on the head start of rolling in (that head start is the reward for not crashing).
export function standing(id, configs) {
  B.route(id);
  const R = B.ROUTE, n = R.checkpoints.length - 1;
  const best = [], cf2 = [], cf1 = [], out = {};
  for (const [cf, top, alt] of configs) {
    B.botCorner = cf; B.botTop = top; B.botMax = top + 10; B.botAlt = !!alt; B.bot(true);
    const times = [];
    for (let k = 0; k < n; k++) {
      B.start(k);
      for (let i = 0; i < 300 * 120 && B.G.state === 'ride' && B.G.stretch === k; i++) B.sim(1 / 120, true);
      const r = B.G.run[k];
      times.push(r ? +r.time.toFixed(1) : null);
      if (r) {
        best[k] = Math.min(best[k] ?? 1e9, r.time);
        if (cf === 2) cf2[k] = Math.min(cf2[k] ?? 1e9, r.time);
        if (cf === 1) cf1[k] = Math.min(cf1[k] ?? 1e9, r.time);
      }
    }
    out[`${cf}/${top}${alt ? 'a' : ''}`] = times.join(' ');
  }
  B.bot(false);
  const medals = best.map((b, i) => {
    const g = +(b + 0.5).toFixed(1), br = +((cf1[i] ?? b) + 1.5).toFixed(1);
    const sv = +Math.min(Math.max((cf2[i] ?? b) + 0.5, g), br - 1).toFixed(1);
    return [g, sv, br];
  });
  return { out, medals };
}
