// DOM overlay: in-ride HUD, menu, pause, crash report and results. Follows the "Sunbaked low-poly" UI kit.

import { ROUTE, CP_NAMES } from './route.js';
import { COIN_SVG } from './coins.js';

const $ = (sel, root = document) => root.querySelector(sel);
const MEDAL_COL = { gold: ['#FFC83D', '#FFE08A', '#E0A21F'], silver: ['#C7CDD3', '#E6EAEE', '#9AA2AA'], bronze: ['#D0814A', '#E7A877', '#A55E2E'] };
const cap = (s) => s[0].toUpperCase() + s.slice(1);

export function medalSvg(m, w = 18) {
  const [c, hi, lo] = MEDAL_COL[m];
  const h = Math.round(w * 66 / 56);
  return `<svg width="${w}" height="${h}" viewBox="0 0 56 66" aria-hidden="true"><polygon points="14,0 26,0 22,22 10,22" fill="#2F62D6"/><polygon points="30,0 42,0 46,22 34,22" fill="#1C3F93"/><polygon points="28,18 47,29 47,51 28,62 9,51 9,29" fill="${c}"/><polygon points="28,18 47,29 28,40 9,29" fill="${hi}"/><polygon points="28,40 47,51 28,62" fill="${lo}"/></svg>`;
}
// an on/off switch for the title screen (speaker for sound, a note for music)
const SW_ICON = {
  sound: '<path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path class="on" d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  music: '<path d="M9 17V5l11-2v12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><circle cx="6.5" cy="17.5" r="3" fill="currentColor"/><circle cx="17.5" cy="15" r="3" fill="currentColor"/>',
  shake: '<path d="M4 8l3 4-3 4M20 8l-3 4 3 4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><rect x="9" y="7" width="6" height="10" rx="1" fill="currentColor"/>',
  low: '<rect x="3" y="5" width="18" height="12" rx="1.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M9 21h6M12 17v4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  rivals: '<path d="M4 20l3-9 4 3 3-8 3 6 3-2v10z" fill="currentColor"/>',
  ghost: '<path d="M5 20V11a7 7 0 0 1 14 0v9l-2.3-1.6L14.3 20 12 18.4 9.7 20l-2.4-1.6z" fill="currentColor"/><circle cx="9.5" cy="11" r="1.4" fill="#2B1A12"/><circle cx="14.5" cy="11" r="1.4" fill="#2B1A12"/>',
};
function switchBtn(k, label, on) {
  return `<button class="switch sw-${k}" aria-pressed="${on}"><svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">${SW_ICON[k]}<path class="slash" d="M3 3l18 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg><span>${label}</span><i class="state"></i></button>`;
}

export const fmt =(t) => { const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}`; };
const watch = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="14" r="8"/><path d="M12 14V10M10 2h4M12 2v4M19 6l-1.5 1.5"/></svg>`;
const hexCol = (m) => (m ? MEDAL_COL[m][0] : '#5FA83A');

export class Hud {
  constructor(touchDevice) {
    this.el = $('#hud');
    this.touchDevice = touchDevice;
    document.body.classList.toggle('touch', touchDevice);
    this.el.innerHTML = `
      <button class="icon pause" aria-label="Pause"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M9 5v14M15 5v14"/></svg></button>
      <div class="progress panel"><div class="ptop"><span class="pname">${ROUTE.mountain} · ${ROUTE.name}</span><span class="pcp"></span></div><div class="strip"></div></div>
      <div class="coins panel">${COIN_SVG(28)}<span class="cval">0</span></div>
      <div class="tilt panel" aria-hidden="true"><svg viewBox="-62 -66 124 82" width="124" height="82">
        <g class="tground"><line x1="-58" y1="0" x2="58" y2="0" stroke="#F6EBDD" stroke-width="2.5" stroke-dasharray="6 5" stroke-linecap="round"/></g>
        <g class="tbike">
          <circle cx="-21" cy="-11" r="10.5" fill="none" stroke="#2B1A12" stroke-width="4"/><circle cx="-21" cy="-11" r="10.5" fill="none" stroke="#F6EBDD" stroke-width="1.2"/>
          <circle cx="21" cy="-11" r="10.5" fill="none" stroke="#2B1A12" stroke-width="4"/><circle cx="21" cy="-11" r="10.5" fill="none" stroke="#F6EBDD" stroke-width="1.2"/>
          <path d="M-21 -11 L-3 -12 L-8 -28 Z M-3 -12 L15 -29 L-8 -28 M15 -29 L21 -11 M15 -29 L13 -36" fill="none" stroke="#F08A3C" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"/>
          <path d="M-7 -33 L-1 -21 L-3 -12 M-7 -33 L4 -24 L1 -13" fill="none" stroke="#3A2418" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M-7 -33 L4 -48" stroke="#2F62D6" stroke-width="7" stroke-linecap="round"/>
          <path d="M4 -47 L10 -40 L13 -36" fill="none" stroke="#2F62D6" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="8" cy="-55" r="5.5" fill="#F6C9A0"/><path d="M2 -56 A6.5 6.5 0 0 1 15 -57 L16 -55 L2 -54 Z" fill="#F08A3C"/>
        </g></svg><div class="spd"><b>0</b> km/h</div></div>
      <div class="hubtag panel"><span class="kicker hname"></span><span>Ride through an open gate to start that route</span></div>
      <div class="pops"></div>
      <div class="timerbox"><div class="timer panel">${watch}<span class="tlabel"></span><span class="tval">0:00.0</span></div><div class="target panel"></div><div class="gap panel" hidden></div><div class="place panel" hidden></div></div>
      <div class="toastwrap"></div>
      <div class="hint panel"><div><b>A</b><b>D</b> steer</div><div><b>W</b> hold to pedal</div><div><b>S</b> hold to brake</div><div class="sub">Every jump lands with a stagger: steer against it</div></div>
      <div class="touchpad">
        <button data-touch="brake" class="tb brake"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><rect x="5" y="5" width="14" height="14" rx="2"/></svg>Brake</button>
        <button data-touch="pedal" class="tb pedal"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 18l7-12 7 12"/></svg>Pedal</button>
        <button data-touch="left" class="tb steer l" aria-label="Steer left"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button>
        <button data-touch="right" class="tb steer r" aria-label="Steer right"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg></button>
      </div>`;
    this.strip = $('.strip', this.el);
    this.pcp = $('.pcp', this.el);
    this.tlabel = $('.tlabel', this.el); this.tval = $('.tval', this.el); this.target = $('.target', this.el); this.gapEl = $('.gap', this.el); this.placeEl = $('.place', this.el);
    this.toastWrap = $('.toastwrap', this.el);
    this.hint = $('.hint', this.el);
    this.pauseBtn = $('.pause', this.el);
    this.cval = $('.cval', this.el); this.pops = $('.pops', this.el);
    this.tilt = $('.tilt', this.el); this.spd = $('.spd b', this.el); this.tbike = $('.tbike', this.el); this.tground = $('.tground', this.el);
    this.tiltKey = '';
    this.overlay = $('#overlay');
    this.lastStrip = '';
    this.hname = $('.hname', this.el);
    this.fadeEl = document.createElement('div'); this.fadeEl.id = 'fade';
    document.body.appendChild(this.fadeEl);
  }

  // fade to dark, run `fn` (which moves the scene), then fade back in
  fadeThrough(fn) {
    this.fadeEl.classList.add('on');
    setTimeout(() => { fn(); requestAnimationFrame(() => requestAnimationFrame(() => this.fadeEl.classList.remove('on'))); }, 360);
  }

  // riding around the summit: no timer or route progress, just the coins and a line on what to do
  showHub(mountain, showHint) {
    this.showRide(showHint);
    this.el.classList.add('hubmode');
    this.hname.textContent = `${mountain} · Summit`;
  }

  showRide(showHint) {
    this.el.classList.remove('hubmode');
    $('.pname', this.el).textContent = `${ROUTE.mountain} · ${ROUTE.name}`;
    this.overlay.hidden = true; this.overlay.innerHTML = ''; this.overlay.className = '';
    this.el.hidden = false;
    this.hint.hidden = !showHint || this.touchDevice;
  }
  hideHint() { this.hint.hidden = true; }

  // stretch = index of the stretch being ridden; frac = progress 0..1 inside it; medals = this run's medal per stretch
  setProgress(stretch, frac, medals) {
    const n = ROUTE.checkpoints.length;
    this.pcp.textContent = stretch === 0 ? 'Start → Checkpoint 1' : stretch >= n - 2 ? `Checkpoint ${n - 2} → Finish` : `Checkpoint ${stretch} of ${n - 2}`;
    const key = stretch + '|' + medals.join(',') + '|' + Math.round(frac * 50);
    if (key === this.lastStrip) return;
    this.lastStrip = key;
    let h = '';
    for (let i = 0; i < n; i++) {
      const reached = i <= stretch;
      const isFinish = i === n - 1;
      const col = isFinish ? '#F6EBDD' : !reached ? '#5A4638' : i === 0 ? '#5FA83A' : medals[i - 1] === undefined ? '#5FA83A' : hexCol(medals[i - 1]);
      h += `<i class="hex${isFinish ? ' fin' : ''}" style="background:${col}"></i>`;
      if (i < n - 1) {
        const f = i < stretch ? 1 : i === stretch ? frac : 0;
        h += `<i class="seg" style="background:linear-gradient(90deg,#5FA83A 0 ${f * 100}%,#5A4638 ${f * 100}% 100%)">${i === stretch ? `<b style="left:${f * 100}%"></b>` : ''}</i>`;
      }
    }
    this.strip.innerHTML = h;
  }

  setTimer(stretch, t, targets) {
    const n = ROUTE.checkpoints.length;
    this.tlabel.textContent = `${stretch === 0 ? 'S' : 'CP ' + stretch} → ${stretch === n - 2 ? 'F' : stretch + 1}`;
    this.tval.textContent = fmt(t);
    const m = t <= targets[0] ? 'gold' : t <= targets[1] ? 'silver' : t <= targets[2] ? 'bronze' : null;
    const lim = m === 'gold' ? targets[0] : m === 'silver' ? targets[1] : m === 'bronze' ? targets[2] : null;
    const html = m ? `${medalSvg(m, 14)}<span style="color:${MEDAL_COL[m][0]}">${cap(m)} under ${fmt(lim)}</span>` : `<span class="muted">No medal this stretch</span>`;
    if (html !== this.lastTarget) { this.target.innerHTML = html; this.lastTarget = html; }
  }

  // race position against the rivals ("2nd / 4"); null hides it
  setPlace(p, n) {
    const txt = p ? `${p}${['st', 'nd', 'rd'][p - 1] || 'th'} / ${n}` : '';
    if (txt === this.lastPlace) return;
    this.lastPlace = txt; this.placeEl.hidden = !p; this.placeEl.textContent = txt;
    this.placeEl.classList.toggle('lead', p === 1);
  }

  // seconds ahead of (green, -) or behind (red, +) the ghost of your best run; null hides it
  setGap(d, vs = 'best') {
    const txt = d === null ? '' : `${d <= 0 ? '−' : '+'}${Math.abs(d).toFixed(1)} vs ${vs}`;
    if (txt === this.lastGap) return;
    this.lastGap = txt;
    this.gapEl.hidden = d === null;
    if (d !== null) { this.gapEl.textContent = txt; this.gapEl.classList.toggle('ahead', d <= 0); }
  }

  // side-view rider: tilts with the bike's pitch over a line showing the ground's slope below
  setSpeed(ms) {
    const v = Math.round(ms * 3.6);
    if (v !== this.lastSpd) { this.lastSpd = v; this.spd.textContent = v; }
  }

  setTilt(pitch, groundPitch, airborne) {
    const a = (-pitch * 180) / Math.PI, g = (-groundPitch * 180) / Math.PI;
    const st = airborne ? 'air' : 'ground';
    const key = `${a.toFixed(1)}|${g.toFixed(1)}|${st}`;
    if (key === this.tiltKey) return;
    this.tiltKey = key;
    this.tbike.setAttribute('transform', `rotate(${a.toFixed(1)})`);
    this.tground.setAttribute('transform', `rotate(${g.toFixed(1)})`);
    this.tilt.dataset.state = st;
  }

  setCoins(n) { this.cval.textContent = n.toLocaleString(); }

  // "+1" floating up from the bike at screen position (x, y)
  coinPop(x, y, n) {
    const p = document.createElement('div');
    p.className = 'cpop';
    p.style.left = `${x}px`; p.style.top = `${y}px`;
    p.innerHTML = `+${n}${COIN_SVG(22)}`;
    this.pops.appendChild(p);
    setTimeout(() => p.remove(), 800);
  }

  // best (optional): '' | 'new' (beat your best time) | 'up' (and a better medal than before); gain = seconds saved
  toast(cpIdx, medal, time, mult, best = '', gain = 0) {
    const t = document.createElement('div');
    t.className = 'toast';
    const name = CP_NAMES[cpIdx];
    const x = mult > 1 ? `<span class="mx">×${mult}</span>` : '';
    t.innerHTML = `<div class="tg"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>${name}</div>` +
      (medal ? `<div class="tm" style="background:${MEDAL_COL[medal][1]}">${medalSvg(medal, 20)}${cap(medal)}${x}<span>${fmt(time)}</span></div>` : `<div class="tm none">${fmt(time)}</div>`) +
      (best ? `<div class="tb">${best === 'up' ? 'Medal up!' : 'New best'}${gain > 0 ? ` −${gain.toFixed(1)} s` : ''}</div>` : '');
    this.toastWrap.innerHTML = '';
    this.toastWrap.appendChild(t);
    setTimeout(() => t.classList.add('out'), 2200);
    setTimeout(() => t.remove(), 2700);
  }

  // a bigger card for news: a title and a line or two, a few seconds long
  card(title, text, ms = 6000) {
    const t = document.createElement('div');
    t.className = 'ncard panel';
    t.innerHTML = `<b>${title}</b><span>${text}</span>`;
    this.toastWrap.appendChild(t);
    setTimeout(() => t.classList.add('out'), ms - 400);
    setTimeout(() => t.remove(), ms);
  }

  flash(text, ms = 1300) {
    const t = document.createElement('div');
    t.className = 'flash'; t.textContent = text;
    this.toastWrap.appendChild(t);
    setTimeout(() => t.remove(), ms);
  }

  open(html, bg = '') {
    this.el.hidden = true;
    this.overlay.hidden = false;
    this.overlay.className = bg;
    this.overlay.innerHTML = html;
    return this.overlay;
  }

  // the title screen: play, controls, and the sound and music switches
  showMain(cbs, audioState) {
    const o = this.open(`
      <div class="title">
        <h1 class="logo"><span>Brakes</span><span>Optional</span></h1>
        <nav class="steps">
          ${cbs.cont ? `<button class="btn primary big cont">Continue<small>${cbs.cont.label}</small></button>` : ''}
          <button class="btn ${cbs.cont ? 'ghost' : 'primary'} big play">Play${cbs.dailyReady ? '<small class="dready">Daily challenge ready</small>' : ''}</button>
          <button class="btn ghost big garage">Garage</button>
          <div class="minor"><button class="btn ghost controls">Controls</button><button class="btn ghost stats">Stats</button></div>
        </nav>
        <div class="switches">
          ${switchBtn('sound', 'Sound', audioState.sound)}
          ${switchBtn('music', 'Music', audioState.music)}
        </div>
      </div>`, 'title-bg');
    $('.play', o).onclick = cbs.play;
    const ct = $('.cont', o); if (ct) ct.onclick = cbs.cont.go;
    $('.controls', o).onclick = cbs.controls;
    $('.garage', o).onclick = cbs.garage;
    $('.stats', o).onclick = cbs.stats;
    for (const k of ['sound', 'music']) {
      const b = $(`.sw-${k}`, o);
      b.onclick = () => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); cbs[k](on); };
    }
    ($('.cont', o) || $('.play', o)).focus({ preventScroll: true });
  }

  // the garage: bikes along the top (ride one you own, buy one that's on sale), upgrades below.
  // d = { coins, bikes: [{ id, name, paint, blurb, state: 'riding'|'owned'|'sale'|'locked', price, need }],
  //       stats: [{ key, name, desc, level, base, max, price }] }; cbs = { bike(id), upgrade(key), back }
  showGarage(d, cbs) {
    const icon = ([a, b]) => `<svg width="72" height="44" viewBox="0 0 72 44" aria-hidden="true"><circle cx="15" cy="30" r="11" fill="none" stroke="#1A100B" stroke-width="4"/><circle cx="57" cy="30" r="11" fill="none" stroke="#1A100B" stroke-width="4"/><polyline points="15,30 29,30 42,12 24,12 29,30" fill="none" stroke="${a}" stroke-width="5" stroke-linejoin="round"/><polyline points="42,12 57,30" fill="none" stroke="${b}" stroke-width="4.5"/><line x1="40" y1="7" x2="47" y2="7" stroke="#2B1A12" stroke-width="4"/><line x1="21" y1="9" x2="29" y2="9" stroke="#2B1A12" stroke-width="4"/></svg>`;
    const lock = '<svg class="lock" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="1.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
    const tag = (b) => b.state === 'riding' ? 'Riding' : b.state === 'owned' ? 'Owned · tap to ride'
      : b.state === 'sale' ? `${COIN_SVG(14)} ${b.price.toLocaleString()} · ${d.coins >= b.price ? 'tap to buy' : 'not enough coins'}` : `${lock} ${b.need}`;
    const bikes = d.bikes.map((b) => {
      const can = b.state === 'owned' || (b.state === 'sale' && d.coins >= b.price);
      return `<button class="mcard gbike ${b.state}${b.state === 'locked' || (b.state === 'sale' && !can) ? ' locked' : ''}" data-id="${b.id}"${can ? '' : ' disabled'}><span class="mcin">${icon(b.paint)}<span class="mtxt"><span class="mtag">${tag(b)}</span><span class="mname">${b.name}</span><span class="gblurb">${b.blurb}</span></span></span></button>`;
    }).join('');
    const stats = d.stats.map((t) => {
      const pips = Array.from({ length: t.max }, (_, i) => `<i class="pip${i < t.level ? ' on' : ''}"></i>`).join('');
      const maxed = t.level >= t.max, can = !maxed && d.coins >= t.price;
      return `<div class="gstat panel"><div class="gsname"><b>${t.name}${t.base ? ` <span class="gbase">+${t.base} bike</span>` : ''}</b><span class="small muted">${t.desc}</span>${t.now ? `<span class="gval">${t.now}${t.next ? ` → <i>${t.next}</i>` : ''}</span>` : ''}</div>
        <div class="pips" aria-label="level ${t.level} of ${t.max}">${pips}</div>
        <button class="btn ${can ? 'primary' : 'ghost'} gup" data-k="${t.key}"${can ? '' : ' disabled'}>${maxed ? 'Maxed' : `${COIN_SVG(18)} ${t.price.toLocaleString()}`}</button></div>`;
    }).join('');
    const o = this.open(`
      <div class="mtn garage">
        <div class="mtop"><h2>Garage</h2><div class="panel wallet">${COIN_SVG(26)}<span>${d.coins.toLocaleString()}</span></div></div>
        <div class="mgrid">${bikes}</div>
        <div class="gstats">${stats}</div>
        ${d.outfits ? `<div class="kicker">Outfits</div><div class="goutfits">${d.outfits.map((f) => {
          const can = f.state === 'owned' || (f.state === 'sale' && d.coins >= f.price);
          const tag = f.state === 'worn' ? 'Wearing' : f.state === 'owned' ? 'Wear' : `${COIN_SVG(13)} ${f.price.toLocaleString()}`;
          return `<button class="goutfit ${f.state}" data-id="${f.id}"${can ? '' : ' disabled'}><i class="sw" style="--a:${f.jersey};--b:${f.jersey2};--c:${f.helmet}"></i><b>${f.name}</b><span>${tag}</span></button>`;
        }).join('')}</div>` : ''}
        <div><button class="btn ghost back">Back</button></div>
      </div>`);
    o.querySelectorAll('.gbike:not([disabled])').forEach((b) => (b.onclick = () => cbs.bike(b.dataset.id)));
    o.querySelectorAll('.gup:not([disabled])').forEach((b) => (b.onclick = () => cbs.upgrade(b.dataset.k)));
    o.querySelectorAll('.goutfit:not([disabled])').forEach((b) => (b.onclick = () => cbs.outfit(b.dataset.id)));
    $('.back', o).onclick = cbs.back;
    $('.back', o).focus({ preventScroll: true });
  }

  // pick a mountain: open ones take you to their summit, locked ones say what opens them
  // progress (optional): per mountain { done, golds, stretches }
  showMountains(mountains, coins, cbs, openList, progress) {
    const peaks = ([c1, c2, c3]) => `<svg width="64" height="44" viewBox="0 0 64 44" aria-hidden="true"><polygon points="0,44 22,8 40,44" fill="${c1}"/><polygon points="22,8 40,44 30,44" fill="${c2}"/><polygon points="26,44 46,16 64,44" fill="${c3}"/><polygon points="46,16 64,44 54,44" fill="${c2}"/></svg>`;
    const lock = '<svg class="lock" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="1.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
    const cards = mountains.map((m, i) => {
      const open = openList ? openList[i] : !m.need;
      const pr = progress && progress[i];
      const tag = !open ? `Locked · ${m.need}` : pr ? `${pr.done}/${pr.total} routes${pr.bonus ? ' + bonus' : ''} · ${pr.golds}/${pr.stretches} gold` : `Open · ${m.routes.length} routes`;
      return `<button class="mcard${open ? '' : ' locked'}" data-i="${i}"${open ? '' : ' disabled'}><span class="mcin">${peaks(m.colors)}<span class="mtxt"><span class="mtag">${open ? '' : lock}${tag}</span><span class="mname">${m.name}</span></span></span></button>`;
    }).join('');
    const o = this.open(`
      <div class="mtn">
        <div class="mtop"><h2>Mountains</h2><div class="panel wallet">${COIN_SVG(26)}<span>${coins.toLocaleString()}</span></div></div>
        ${cbs.daily ? (() => {
          const d = cbs.daily, n = d.route.medals.length, lab = `${d.k === 0 ? 'Start' : 'CP ' + d.k} → ${d.k === n - 1 ? 'Finish' : d.k + 1}`;
          return `<div class="daily panel${d.done ? ' done' : ''}"><div class="dtxt"><span class="kicker">Daily challenge${d.done ? ' · done' : ''}${d.streak ? ` · ${d.streak} day streak` : ''}</span>
            <b>${d.route.mountain} · ${d.route.name} · ${lab}</b><span class="small muted">Beat ${fmt(d.target)} for ${COIN_SVG(14)} +${d.bonus}</span></div>
            ${d.done ? '<span class="dcheck">✓</span>' : '<button class="btn primary ride">Ride</button>'}</div>`;
        })() : ''}
        <div class="mgrid">${cards}</div>
        <div class="mbtns"><button class="btn ghost back">Back</button>${cbs.garage ? '<button class="btn ghost tog">Garage</button>' : ''}</div>
      </div>`);
    o.querySelectorAll('.mcard:not(.locked)').forEach((b) => (b.onclick = () => cbs.pick(+b.dataset.i)));
    const tg = $('.tog', o); if (tg) tg.onclick = cbs.garage;
    const rd = $('.daily .ride', o); if (rd) rd.onclick = () => cbs.rideDaily(cbs.daily);
    $('.back', o).onclick = cbs.back;
    $('.mcard', o).focus({ preventScroll: true });
  }

  // lifetime records: d = { rows: [[label, value]] }
  showStats(d, onBack) {
    const rows = d.rows.map(([k, v]) => `<div class="srow"><span>${k}</span><b>${v}</b></div>`).join('');
    const badges = d.badges ? `<div class="kicker">Badges · ${d.badges.filter((b) => b.got).length}/${d.badges.length}</div><div class="badges">${d.badges.map((b) =>
      `<div class="badge${b.got ? ' got' : ''}"><i></i><b>${b.name}</b><span>${b.desc}</span></div>`).join('')}</div>` : '';
    const o = this.open(`<div class="statsbox panel"><h2>Stats</h2><div class="slist">${rows}</div>${badges}<button class="btn primary back">Back</button></div>`);
    $('.back', o).onclick = onBack;
    $('.back', o).focus({ preventScroll: true });
  }

  // opts (optional): { shake, low, set(key, on) } for the two options switches under the controls
  showControls(onBack, opts) {
    const key = (k, wide) => `<b class="key${wide ? ' wide' : ''}">${k}</b>`;
    const kb = `
      <dl class="ctl-list">
        <div><dt>${key('W')}</dt><dd>Hold to pedal</dd></div>
        <div><dt>${key('S')}</dt><dd>Hold to brake</dd></div>
        <div><dt>${key('A')}${key('D')}</dt><dd>Steer left and right</dd></div>
        <div><dt>${key('Esc', true)}</dt><dd>Pause</dd></div>
        <div><dt>${key('R')}</dt><dd>Retry the stretch</dd></div>
      </dl>
      <p class="ctl-note">Arrow keys work too. On a gamepad: stick steers, right trigger pedals, left trigger brakes, Start pauses, Y retries.</p>`;
    const touch = `
      <div class="ctl-phone" aria-hidden="true">
        <i class="z brake">Brake</i><i class="z pedal">Pedal</i><i class="z l">◀</i><i class="z r">▶</i>
      </div>
      <dl class="ctl-list">
        <div><dt><b class="key wide">Top left</b></dt><dd>Hold to brake</dd></div>
        <div><dt><b class="key wide">Top right</b></dt><dd>Hold to pedal</dd></div>
        <div><dt><b class="key wide">Sides</b></dt><dd>Steer with your thumbs</dd></div>
      </dl>`;
    const o = this.open(`
      <div class="menu">
        <div class="panel card ctl">
          <h2>Controls</h2>
          ${this.touchDevice ? touch : kb}
          <p class="ctl-tip">Every jump lands with a stagger. Steer against it to straighten out. Hit the canyon wall too hard and you go down.</p>
          ${opts ? `<div class="opts">${switchBtn('shake', 'Camera motion', opts.shake)}${switchBtn('low', 'Low graphics', opts.low)}</div>` : ''}
          <button class="btn primary back">Back</button>
        </div>
      </div>`);
    $('.back', o).onclick = onBack;
    $('.back', o).focus({ preventScroll: true });
    for (const k of ['shake', 'low']) {
      const b = $(`.sw-${k}`, o);
      if (b) b.onclick = () => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); opts.set(k, on); };
    }
  }

  showPause(cbs) {
    const o = this.open(`<div class="pausebox panel"><h2>Paused</h2>
      <button class="btn primary resume">Resume</button>
      <button class="btn ghost restart">${cbs.restartLabel || 'Restart from checkpoint'}</button>
      ${cbs.fromStart ? '<button class="btn ghost fromstart">Restart the route</button>' : ''}
      ${cbs.garage ? '<button class="btn ghost garage">Garage</button>' : ''}
      <button class="btn ghost menu">Main menu</button>
      ${cbs.ghost || cbs.rivals ? `<div class="pswitch">${cbs.ghost ? switchBtn('ghost', 'Ghost', cbs.ghostOn) : ''}${cbs.rivals ? switchBtn('rivals', 'Race rivals', cbs.rivalsOn) : ''}</div>` : ''}</div>`);
    $('.resume', o).onclick = cbs.resume; $('.restart', o).onclick = cbs.restart; $('.menu', o).onclick = cbs.menu;
    const fs = $('.fromstart', o); if (fs) fs.onclick = cbs.fromStart;
    const gb = $('.garage', o); if (gb) gb.onclick = cbs.garage;
    const rv = $('.sw-rivals', o);
    if (rv) rv.onclick = () => { const on = rv.getAttribute('aria-pressed') !== 'true'; rv.setAttribute('aria-pressed', on); cbs.rivals(on); };
    const g = $('.sw-ghost', o);
    if (g) g.onclick = () => { const on = g.getAttribute('aria-pressed') !== 'true'; g.setAttribute('aria-pressed', on); cbs.ghost(on); };
  }

  showCrash(report, unlocked, def, cbs) {
    const rows = report.items.map((j, i) => `<div class="irow"><span class="dot">${i + 1}</span><span class="bone">${j.bone}</span><span class="dmg">${j.damage}</span><span class="cost">$${j.cost.toLocaleString()}</span></div>`).join('')
      + `<div class="irow"><span class="dot">·</span><span class="bone">Dignity</span><span class="dmg">Gone</span><span class="cost">Free</span></div>`;
    const chips = unlocked.map((i) => `<button class="chip${i === def ? ' sel' : ''}" data-cp="${i}">${i === 0 ? 'Start' : 'CP ' + i}</button>`).join('');
    const o = this.open(`
      <div class="crash">
        <div class="ctop"><div class="kicker">${ROUTE.mountain} · ${ROUTE.name}</div><h1>Wiped out</h1></div>
        <div class="report">
          <div class="rhead"><div><div class="hosp">${report.hospital || 'Switchback General'}</div><div class="small">Patient report · Bill #${report.bill}</div></div>
            <div class="small right">Patient: the rider<br>Cause: ${report.cause}</div></div>
          <div class="ihead"><span></span><span>Bone</span><span>Damage</span><span>Cost</span></div>
          ${rows}
          <div class="total"><span>Total bill</span><b>$${report.total.toLocaleString()}</b></div>
          <div class="small">This bill is a joke. Your coins are untouched and your bike is already fixed.</div>
          <div class="stamp">Not covered</div>
        </div>
        ${report.tip ? `<div class="ctip"><b>Tip</b> ${report.tip}</div>` : ''}
        <div class="cont">
          <div class="clabel">Continue from</div>
          <div class="chips">${chips}</div>
          <div class="cbtns"><button class="btn primary go">Ride</button><button class="btn ghost menu">Main menu</button></div>
        </div>
      </div>`);
    let sel = def;
    o.querySelectorAll('.chip').forEach((c) => (c.onclick = () => {
      sel = +c.dataset.cp;
      o.querySelectorAll('.chip').forEach((x) => x.classList.toggle('sel', x === c));
    }));
    $('.go', o).onclick = () => cbs.go(sel);
    $('.menu', o).onclick = cbs.menu;
  }

  showResults(run, best, finishBonus, wallet, cbs) {
    const n = ROUTE.medals.length;
    let sum = 0;
    const rows = Array.from({ length: n }, (_, i) => run[i]).map((r, i) => {
      const lab = `${i === 0 ? 'Start' : i} → ${i === n - 1 ? 'Finish' : i + 1}`;
      if (!r) return `<div class="rrow dim"><span>${lab}</span><span class="muted">Not ridden this run</span><span></span><span></span><span></span><span></span></div>`;
      sum += r.earned;
      const nb = best[i] && best[i].time === r.time ? '<span class="nb">Best</span>' : '';
      // how far off the next medal up this stretch was
      const M = ROUTE.medals[i], nextI = r.medal === 'silver' ? 0 : r.medal === 'bronze' ? 1 : r.medal ? -1 : 2;
      const off = nextI >= 0 ? `<span class="off">−${(r.time - M[nextI]).toFixed(1)} to ${['gold', 'silver', 'bronze'][nextI]}</span>` : '';
      return `<div class="rrow"><span>${lab}</span><span class="med">${r.medal ? medalSvg(r.medal, 22) + `<b style="color:${MEDAL_COL[r.medal][0]}">${cap(r.medal)}</b>` : '<span class="muted">No medal</span>'}</span>` +
        `<span class="time">${fmt(r.time)}${nb}${off}</span><span class="cn">${COIN_SVG(16)}${r.coins}</span><span class="mx">×${r.mult}</span><span class="earn">${r.earned}</span></div>`;
    }).join('');
    const total = sum + finishBonus;
    const o = this.open(`
      <div class="results">
        <div class="ctop"><div class="kicker">${ROUTE.mountain} · ${ROUTE.name}</div><h1>Route complete</h1>
          ${cbs.unlock ? `<div class="unlock">${cbs.unlock.text}</div>` : ''}
          ${cbs.race ? `<div class="runtime">Race: <b>${cbs.race.place}${['st', 'nd', 'rd'][cbs.race.place - 1] || 'th'} of ${cbs.race.of}</b>${cbs.race.bonus ? ` <i>+${cbs.race.bonus} coins</i>` : ''}</div>
          ${cbs.race.table ? `<ol class="racetab">${cbs.race.table.map((r) => `<li class="${r.you ? 'you' : ''}"><i style="background:${r.color}"></i><span>${r.name}</span><b>${r.time !== null ? fmt(r.time) : 'still riding'}</b></li>`).join('')}</ol>` : ''}` : ''}
          ${cbs.runTime ? `<div class="runtime">Full run <b>${fmt(cbs.runTime)}</b>${cbs.runRecord ? (cbs.runPrev ? ` <i>Record! −${(cbs.runPrev - cbs.runTime).toFixed(1)} s</i>` : ' <i>First full run</i>') : cbs.runPrev ? ` <span>best ${fmt(cbs.runPrev)}</span>` : ''}</div>` : ''}</div>
        <div class="rgrid">
          <div class="panel rtable"><div class="rrow head"><span>Stretch</span><span>Medal</span><span>Time</span><span>Coins</span><span>Medal ×</span><span class="earn">Earned</span></div>${rows}
            <div class="rsum"><span>Stretches</span><b>${sum}</b></div>
            <div class="rsum bonus"><span>Route finished bonus <i>×${ROUTE.finishMult}</i></span><b>+${finishBonus}</b></div></div>
          <div class="rside">
            <div class="panel rtotal"><div class="clabel">Coins this descent</div><div class="big">${COIN_SVG(44)}<span>+${total}</span></div>
              <div class="small muted">Wallet: ${wallet.toLocaleString()} coins</div>
              ${cbs.garage ? '<div class="gnudge">You can afford an upgrade! <button class="btn primary gtog">Garage</button></div>' : ''}</div>
            <div class="rbtns">${cbs.next ? `<button class="btn primary next">${cbs.unlock.label}</button>` : ''}<button class="btn ${cbs.next ? 'ghost' : 'primary'} again">Ride again</button>${cbs.raceRivals ? '<button class="btn ghost raceit">Race rivals</button>' : ''}<button class="btn ghost summit">To the summit</button><button class="btn ghost menu">Main menu</button></div>
          </div>
        </div>
      </div>`);
    $('.again', o).onclick = cbs.again; $('.summit', o).onclick = cbs.summit; $('.menu', o).onclick = cbs.menu;
    const nx = $('.next', o); if (nx) { nx.onclick = cbs.next; nx.focus({ preventScroll: true }); }
    const gt = $('.gtog', o); if (gt) gt.onclick = cbs.garage;
    const ri = $('.raceit', o); if (ri) ri.onclick = cbs.raceRivals;
  }
}
