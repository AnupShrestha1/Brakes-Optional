// Screens and HUD, as HTML over the canvas: title, setup (vehicle, props, power, launch), the run's damage
// counter and pop-ups, results, the shop and stats.

import { MILESTONES, career } from './milestones.js';
import { INCIDENTS } from './incidents.js';
import * as THREE from '../vendor/three.module.min.js';
import { thumb } from './thumbs.js';

const $ = (s, el = document) => el.querySelector(s);
const fmt = (n) => Math.round(n).toLocaleString('en-US');
// the crash-test marker: the coin, the O in the logo and the mark on Buckle's helmet
const MARK = '<circle cx="12" cy="12" r="11" fill="#FFD21F"/><path d="M12 1a11 11 0 0 1 11 11H12zM12 23A11 11 0 0 1 1 12h11z" fill="#1B2333"/><circle cx="12" cy="12" r="10.4" fill="none" stroke="#1B2333" stroke-width="1.2"/>';
const COIN = `<svg class="coin" viewBox="0 0 24 24" aria-hidden="true">${MARK}</svg>`;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// how hurt a part looks: paper white, through orange, to stamp red
function hurt(d) {
  const t = Math.min(1, d / 900), mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
  return `rgb(${t < 0.4 ? mix([255, 255, 255], [255, 170, 60], t / 0.4) : mix([255, 170, 60], [214, 32, 44], (t - 0.4) / 0.6)})`;
}
// Buckle as the diagram on a claim form, seen from the front (so his left is on the right). Broken limbs bend
// where limbs don't.
function bodySvg(dmg, broken) {
  const limb = (id, ok, bad, w) => {
    const pts = broken[id] ? bad : ok, d = 'M' + pts.map((p) => p.join(' ')).join('L');
    return `<path d="${d}" stroke="#1B2333" stroke-width="${w + 4}"/><path d="${d}" stroke="${hurt(dmg[id])}" stroke-width="${w}"/>`
      + (broken[id] ? `<path d="M${pts[1][0] - 9} ${pts[1][1] - 9}l18 18m0-18l-18 18" stroke="#1F3FB5" stroke-width="3.5"/>` : '');
  };
  return `<svg class="body" viewBox="0 0 140 204" aria-hidden="true"><g fill="none" stroke-linecap="round" stroke-linejoin="round">
    ${limb('legR', [[58, 118], [52, 152], [50, 188]], [[58, 118], [50, 150], [74, 178]], 17)}
    ${limb('legL', [[82, 118], [88, 152], [90, 188]], [[82, 118], [92, 148], [120, 164]], 17)}
    ${limb('armR', [[46, 62], [28, 88], [20, 116]], [[46, 62], [24, 80], [38, 46]], 13)}
    ${limb('armL', [[94, 62], [112, 88], [120, 116]], [[94, 62], [116, 82], [100, 112]], 13)}</g>
    <path d="M46 54q24-9 48 0l-4 66q-20 8-40 0z" fill="${hurt(dmg.torso)}" stroke="#1B2333" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M52 56l34 62M88 56l-34 62" stroke="#1B2333" stroke-width="2" opacity=".45"/>
    <circle cx="70" cy="27" r="21" fill="${hurt(dmg.head)}" stroke="#1B2333" stroke-width="2.5"/>
    <g transform="translate(60.4 11) scale(.8)">${MARK}</g><path d="M57 37h26" stroke="#1B2333" stroke-width="5" stroke-linecap="round"/></svg>`;
}
const LOGO = `<h1 class="logo" aria-label="Brakes Optional"><span>Brakes<i class="tick"></i></span><span><svg viewBox="0 0 24 24" aria-hidden="true">${MARK}</svg>ptional</span><em>no thanks</em></h1>`;

// three goals at a time: what's still to do first, topped up with finished ones
const showGoals = (gs) => [...gs.filter((g) => !g.done), ...gs.filter((g) => g.done).reverse()].slice(0, 3);
const goalCount = (gs) => gs.length > 3 ? `<span class="goalcount">${gs.filter((g) => g.done).length} of ${gs.length} done</span>` : '';
export class UI {
  constructor(cbs) {
    this.cbs = cbs;
    this.el = document.getElementById('ui');
    this.pops = [];
    this.layer = document.createElement('div'); this.layer.className = 'pops'; document.body.appendChild(this.layer);
  }
  wallet() { return `<div class="wallet">${COIN}<span>${fmt(this.cbs.save.coins)}</span></div>`; }
  set(html, cls) { this.el.className = cls; this.el.innerHTML = html; this.clearPops(); }
  clearPops() { for (const p of this.pops) p.el.remove(); this.pops = []; }

  showMenu() {
    const s = this.cbs.save, d = this.cbs.dailyInfo();
    this.set(`
      <div class="title">
        ${LOGO}
        <div class="menu">
          <button class="btn big go" data-a="play">Play</button>
          <button class="note ${d.done ? 'done' : ''}" data-a="daily"><b>Daily challenge</b><span>${d.done ? `Done! ${d.streak} day${d.streak === 1 ? '' : 's'} in a row` : `${esc(d.vehicleName)} on ${esc(d.mapName)}`}</span>${d.done ? '' : `<small>Pays ${COIN}${fmt(d.pay)}</small>`}</button>
          <div class="pair"><button class="btn" data-a="shop">Shop</button><button class="btn" data-a="stats">Stats</button></div>
          <div class="pair foot">${this.wallet()}<button class="tog ${s.sound ? 'on' : ''}" data-a="snd"><i class="tick"></i>Sound</button><button class="tog ${s.music ? 'on' : ''}" data-a="mus"><i class="tick"></i>Music</button></div>
        </div>
      </div>`, 'screen menu-screen');
    this.bind({ play: () => this.cbs.play(), daily: () => this.cbs.playDaily(), shop: () => this.showShop('maps', 'menu'), stats: () => this.showStats(),
      snd: (b) => { this.cbs.toggleSound(); b.classList.toggle('on'); }, mus: (b) => { this.cbs.toggleMusic(); b.classList.toggle('on'); } });
  }

  showSetup() {
    const { save, VEHICLES, PROPS, MAPS, tool } = this.cbs;
    const map = this.cbs.currentMap(), st = this.cbs.currentSetup();
    if (!save.own.props.includes(tool.id) && tool.id !== 'erase') tool.id = save.own.props[0];
    const daily = this.cbs.isDaily();
    const ownedV = VEHICLES.filter((v) => (daily ? v.id === daily.vehicle : save.own.vehicles.includes(v.id)));
    const ownedP = PROPS.filter((p) => !p.hidden && save.own.props.includes(p.id));
    const ownedM = daily ? [map] : MAPS.filter((m) => save.own.maps.includes(m.id));
    const best = save.best[map.id] || 0;
    this.set(`
      <div class="top">
        <button class="btn sm" data-a="back">Menu</button>
        <div class="mapsel">${ownedM.length > 1 ? '<button class="arrow" data-a="prevmap" aria-label="Previous map">‹</button>' : ''}<div><b>${esc(map.name)}</b><small>${daily ? (daily.friend ? 'Challenge from a friend' : 'Daily challenge') : best ? `Best ${fmt(best)}` : 'No crashes yet'}</small></div>${ownedM.length > 1 ? '<button class="arrow" data-a="nextmap" aria-label="Next map">›</button>' : ''}</div>
        ${this.wallet()}
        <button class="btn sm" data-a="shop">Shop</button>
      </div>
      <div class="dock">
        <div class="goals">${showGoals(this.cbs.goals()).map((g) => `<span class="goal ${g.done ? 'done' : ''}"><i class="tick"></i>${esc(g.text)}${g.done || !g.pay ? '' : ` <b>${COIN}${fmt(g.pay)}</b>`}</span>`).join('')}${goalCount(this.cbs.goals())}</div>
        <div class="row"><span class="lbl">Riding</span><div class="items">${ownedV.map((v) => `<button class="item ${st.vehicle === v.id ? 'sel' : ''}" data-v="${v.id}" title="${esc(v.name)}"><img alt="" src="${thumb('vehicle', v)}"><span>${esc(v.name)}</span></button>`).join('')}</div></div>
        ${daily && daily.friend ? '' : `<div class="row"><span class="lbl">Hitting <b class="slots">${st.props.length}/${this.cbs.upg('slots')}</b></span><div class="items">
          <button class="item tool ${tool.id === 'erase' ? 'sel' : ''}" data-p="erase"><i>✕</i><span>Remove</span></button>
          <button class="item tool" data-a="rotate"><i style="transform:rotate(${-tool.yaw}deg)">➜</i><span>Turn ${tool.yaw}°</span></button>
          <button class="item tool" data-a="undo" ${this.cbs.canUndo() ? '' : 'disabled'}><i>⟲</i><span>Undo</span></button>
          ${st.props.length ? '<button class="item tool" data-a="clear"><i>∅</i><span>Clear all</span></button>' : ''}
          ${ownedP.map((p) => `<button class="item ${tool.id === p.id ? 'sel' : ''}" data-p="${p.id}" title="${esc(p.name)}"><img alt="" src="${thumb('prop', p)}"><span>${esc(p.name)}</span></button>`).join('')}</div></div>`}
        <div class="launchrow">${save.stats.runs ? '' : '<p class="scribble">Just press Launch. It only hurts Buckle.</p>'}
          <label class="power" ${daily && daily.friend ? 'hidden' : ''}><span>Speed <b class="pv"></b></span><input type="range" min="0" max="1" step="0.01" value="${st.power}" aria-label="Launch speed"></label>
          <button class="btn big go launch" data-a="launch">Launch</button>
        </div>
        <p class="hint">${daily && daily.friend ? `Same course, same ride, ${daily.kmh} km/h. Steer better and jump off at the right moment.` : st.props.length ? 'Drag a prop to move it, tap it to turn it.' : 'Tap the map to place a prop. Drag to look around.'}</p>
      </div>`, 'screen setup-screen');
    const pv = $('.pv', this.el), range = $('.power input', this.el);
    const showP = () => { pv.textContent = `${Math.round(this.cbs.upg('power') * (0.35 + 0.65 * +range.value))} km/h`; };
    showP();
    range.oninput = () => { showP(); this.cbs.setPower(+range.value); };
    this.el.querySelectorAll('[data-v]').forEach((b) => (b.onclick = () => { this.cbs.audio.click(); this.cbs.pickVehicle(b.dataset.v); this.showSetup(); }));
    this.el.querySelectorAll('[data-p]').forEach((b) => (b.onclick = () => { this.cbs.audio.click(); tool.id = b.dataset.p; this.showSetup(); }));
    const cycle = (d) => { const i = ownedM.findIndex((m) => m.id === map.id); this.cbs.pickMap(ownedM[(i + d + ownedM.length) % ownedM.length].id); this.showSetup(); };
    this.bind({ back: () => this.cbs.menu(), shop: () => this.showShop('props', 'setup'), launch: () => this.cbs.launch(),
      rotate: () => { tool.yaw = (tool.yaw + 45) % 360; this.showSetup(); }, clear: () => { this.cbs.clearProps(); this.showSetup(); }, undo: () => this.cbs.undo(),
      prevmap: () => cycle(-1), nextmap: () => cycle(1) });
    this.showPicked();
  }
  refreshSetup() { if (this.el.classList.contains('setup-screen')) this.showSetup(); }

  showRun() {
    this.set(`<div class="dmg"><small>Damage</small><b>0</b></div><div class="hurt">${bodySvg({ head: 0, torso: 0, armL: 0, armR: 0, legL: 0, legR: 0 }, {})}</div><div class="runbtns"><button class="btn sm" data-a="retry">Again</button><button class="btn sm" data-a="skip">Skip</button></div><div class="banners"></div>
      <button class="btn big go bail" data-a="bail">Bail! <kbd>Space</kbd></button>${this.cbs.save.stats.runs < 3 ? `<p class="scribble tip">${matchMedia('(pointer: coarse)').matches ? 'Drag' : 'Arrow keys'} to turn. Jump off just before it hits!</p>` : ''}
      <div class="steer" hidden><span>${matchMedia('(pointer: coarse)').matches ? 'Drag to steer' : 'Steer: arrow keys or drag'}</span><div class="bar"><i></i></div></div>`, 'screen run-screen');
    this.dmgEl = $('.dmg b', this.el);
    this.bailEl = $('.bail', this.el); this.steerEl = $('.steer', this.el);
    this.bind({ skip: () => this.cbs.skip(), retry: () => this.cbs.retry(), bail: () => this.cbs.bail() });
  }
  // Bail while riding; once off, how much steering is left
  setControls(riding, left) {
    if (!this.bailEl) return;
    const tip = $('.tip', this.el); if (tip) tip.hidden = !riding;
    this.bailEl.hidden = !riding; this.steerEl.hidden = riding || left <= 0;
    $('i', this.steerEl).style.width = `${(left * 100).toFixed(0)}%`;
  }
  showReplay() {
    this.set(`<div class="dmg"><small>Replay</small><b>0</b></div><div class="replaytag">The crash again</div><button class="btn sm skip" data-a="skip">Skip</button>`, 'screen run-screen replay-screen');
    this.dmgEl = $('.dmg b', this.el);
    this.bind({ skip: () => this.cbs.skip() });
  }
  setBody(dmg, broken) { const h = $('.hurt', this.el); if (h) h.innerHTML = bodySvg(dmg, broken); }
  setDamage(v, quiet) {
    if (!this.dmgEl) return;
    this.dmgEl.textContent = fmt(v);
    if (quiet) return;
    this.dmgEl.parentElement.classList.remove('bump'); void this.dmgEl.offsetWidth; this.dmgEl.parentElement.classList.add('bump');
  }
  // a damage number that floats up from where the hit landed
  popDamage(v, pos, part) {
    // hits in quick succession add up into one growing number instead of a pile of them
    const last = this.pops[this.pops.length - 1], add = last && last.t < 0.35 && last.sum;
    if (add) { v += last.sum; last.el.remove(); last.dead = true; if (last.top > v - last.sum) part = last.part; }
    const el = document.createElement('div');
    const big = v > 150;
    el.className = 'pop' + (big ? ' big' : '');
    el.innerHTML = `<b>+${fmt(v)}</b>${big ? `<small>${esc(part)}</small>` : ''}`;
    this.layer.appendChild(el);
    this.pops.push({ el, pos: pos.clone(), sum: v, part, top: add ? Math.max(last.top, v - last.sum) : v, t: add ? 0.1 : 0, dx: (Math.random() - 0.5) * 40 });
  }
  // the insurer's view of a really big hit, stamped across the claim
  verdict(v, part) {
    this.el.querySelector('.verdict')?.remove();
    const say = v > 2500 ? ['Total loss', 'Policy cancelled', 'Beyond repair'] : part === 'head' ? ['Helmet not covered', 'No claims bonus: gone', 'Use your head less'] : ['Not covered', 'Act of gravity', 'See small print', 'Premium going up'];
    const el = document.createElement('div'); el.className = 'verdict stamp'; el.textContent = say[Math.floor(Math.random() * say.length)];
    this.el.appendChild(el); setTimeout(() => el.remove(), 1100);
  }
  banner(text, cls = '') {
    const b = $('.banners', this.el) || this.el;
    const el = document.createElement('div'); el.className = 'banner ' + cls; el.textContent = text;
    b.appendChild(el); setTimeout(() => el.remove(), 2200);
  }
  frame(dt, camera) {
    const v = new THREE.Vector3();
    for (const p of this.pops) {
      p.t += dt;
      v.copy(p.pos).project(camera);
      const x = (v.x + 1) / 2 * window.innerWidth + p.dx * p.t, y = (1 - v.y) / 2 * window.innerHeight - p.t * 70;
      p.el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${Math.min(1, 0.4 + p.t * 6)})`;
      p.el.style.opacity = String(Math.max(0, 1 - Math.max(0, p.t - 0.7) / 0.5));
      if (p.t > 1.2 || v.z > 1) { p.el.remove(); p.dead = true; }
    }
    this.pops = this.pops.filter((p) => !p.dead);
  }

  showResults(r) {
    const dmg = Object.fromEntries(r.parts.map((p) => [p.id, p.dmg])), broken = Object.fromEntries(r.parts.map((p) => [p.id, p.broken]));
    const stamp = r.daily ? (r.daily.won ? (r.daily.friend ? 'You win' : 'Daily beaten') : r.daily.friend && r.total === r.daily.target ? 'Dead heat' : `Needs ${fmt(r.daily.target + (r.daily.friend ? 1 : 0))}`) : r.record ? 'New record' : r.total < 100 ? 'Barely hurt' : r.bones >= 4 ? 'Write-off' : 'Paid';
    r.stamp = stamp;
    // everything the run earned, and where it came from
    const sum = (l, k) => l.reduce((n, x) => n + x[k], 0), tr = sum(r.tricks, 'coins'), go = sum(r.goals, 'pay'), paid = r.coins + tr + go;
    const times = [r.mapPay > 1 ? `×${r.mapPay} map` : '', r.mult > 1 ? `×${r.mult} insurance` : ''].filter(Boolean).join(', ');
    const split = [`${fmt(r.coins)} damage${times ? ` (${times})` : ''}`, tr ? `${fmt(tr)} tricks` : '', go ? `${fmt(go)} goals` : ''].filter(Boolean).join(' + ');
    const where = (/^(Rush|Quarry|Baggage)/.test(r.map) ? '' : 'the ') + r.map;
    r.cause = r.ride === 'Human Cannon' ? `Was fired out of a cannon at ${where}` : `Took ${/^[aeiou]/i.test(r.ride) ? 'an' : 'a'} ${r.ride.toLowerCase()} to ${where} at ${r.kmh} km/h`;
    this.set(`
      <div class="results sheet pink">
        <div class="half"><div class="shead"><h2>Damage claim</h2><span class="stamp ${/Barely|Needs|Dead/.test(stamp) ? 'blue' : ''}">${esc(stamp)}</span></div>
        <p class="cause"><span>Cause of accident</span><b>${esc(r.cause)}</b></p>
        <div class="injuries">${bodySvg(dmg, broken)}
          <div class="parts">${r.parts.map((p) => `<div class="part ${p.broken ? 'broken' : ''}"><span>${esc(p.name)}</span><i>${p.broken ? 'broken' : ''}</i><b>${fmt(p.dmg)}</b></div>`).join('')}
            <div class="part sum"><span>Total damage</span><b>${fmt(r.total)}</b></div>
          </div>
        </div></div>
        <div class="half"><div class="proof">${r.photo ? `<button class="photo" data-a="replay" aria-label="Replay"><span>Exhibit A</span></button>` : ''}<div class="told"><div class="facts"><span>Biggest hit <b>${fmt(r.best)}</b></span>${r.daily ? '' : `<span>Map best <b>${fmt(Math.max(r.total, r.prevBest))}</b></span>`}${r.tricks.length ? `<span>${r.tricks.length > 1 ? `${r.tricks.length} tricks` : esc(r.tricks[0].name)} <b>+${fmt(r.tricks.reduce((a, t) => a + t.coins, 0))}</b></span>` : ''}</div>
        ${r.near ? `<p class="near"><span>${r.near.k > 0.8 ? 'So close' : 'Next goal'}</span><b>${esc(r.near.text)}</b><i>got ${r.near.got}</i></p>` : ''}${r.photo ? '<button class="link" data-a="keep">Save this claim</button>' : ''}</div></div>
        ${r.goals.length ? `<div class="newgoals">${r.goals.map((g) => `<div class="goal done"><i class="tick"></i>${esc(g.text)} <b>${COIN}+${fmt(g.pay)}</b></div>`).join('')}</div>` : ''}
        <div class="payout"><div class="earn"><span>Payout</span><b>${COIN}<u data-n="${paid}">${fmt(paid)}</u></b>${split ? `<small>${split}</small>` : ''}</div>
          <div class="sign"><b class="${broken.armR ? 'x' : ''}">${broken.armR ? 'X' : 'Buckle'}</b><span>Signature</span></div></div>
        <div class="btns"><button class="btn big go" data-a="retry">Again <kbd>R</kbd></button>${r.replay ? '<button class="btn" data-a="replay">Replay</button>' : ''}<button class="btn" data-a="setup">${r.daily && r.daily.friend ? 'Back' : 'Edit setup'}</button>${r.daily && r.daily.friend ? '<button class="btn" data-a="home">My own game</button>' : '<button class="btn" data-a="shop">Shop</button>'}${this.cbs.canChallenge() && r.total >= 100 && this.cbs.save.stats.runs > 3 ? '<button class="btn" data-a="dare">Challenge a friend</button>' : ''}</div>
        <div class="foot">${r.next ? r.wallet >= r.next.price ? `<button class="link next" data-a="next">You can afford the ${esc(r.next.name)}</button>` : `<span class="next"><b>${esc(r.next.name)}</b> in ${COIN}${fmt(r.next.price - r.wallet)}</span>` : '<span class="next">You own every map, ride and prop</span>'}${this.wallet()}</div></div>
      </div>`, 'screen results-screen');
    // the canvas itself goes on the form: making a picture file of it held everything up for a tenth of a second
    if (r.photo) { r.photo.setAttribute('role', 'img'); r.photo.setAttribute('aria-label', 'Buckle at the moment of the worst hit'); this.el.querySelector('.photo').prepend(r.photo); }
    this.countUp(this.el.querySelector('.earn u'), paid);
    this.bind({ keep: async (b) => { b.textContent = (await this.cbs.keepClaim()) || 'Save this claim'; }, home: () => this.cbs.menu(), dare: async (b) => { const t = await this.cbs.challenge(); if (t) { b.textContent = t; setTimeout(() => { b.textContent = 'Challenge a friend'; }, 2200); } },
      retry: () => this.cbs.retry(), setup: () => this.cbs.setup(), replay: () => this.cbs.replay(), shop: () => this.showShop(r.next && r.wallet >= r.next.price ? r.next.kind : 'vehicles', 'setup'), next: () => this.showShop(r.next.kind, 'setup', r.next.name) });
  }

  countUp(el, n) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t0 = performance.now(), go = () => { const k = Math.min(1, (performance.now() - t0) / 700); el.textContent = fmt(Math.round(n * (1 - (1 - k) ** 3))); if (k < 1 && el.isConnected) requestAnimationFrame(go); };
    go();
  }

  // shop: tabs for maps, vehicles, props and upgrades; back returns to where you came from
  // look: the name of something to scroll to and point out
  showShop(tab = 'maps', from = 'menu', look = '') {
    const { save, MAPS, VEHICLES, PROPS, OUTFITS, UPGRADES } = this.cbs;
    const tabs = [['maps', 'Maps'], ['vehicles', 'Vehicles'], ['props', 'Props'], ['outfits', 'Outfits'], ['upgrades', 'Upgrades']];
    let cards = '';
    if (tab === 'upgrades') {
      cards = Object.entries(UPGRADES).map(([k, u]) => {
        const lv = save.upg[k], maxed = lv >= u.levels.length - 1, price = maxed ? 0 : u.prices[lv + 1];
        return `<div class="card up"><div class="ct"><b>${esc(u.name)}</b><small>${esc(u.blurb)}</small>
          <div class="pips">${u.levels.map((_, i) => `<i class="${i <= lv ? 'on' : ''}"></i>`).join('')}</div>
          <small>${u.levels[lv]} ${u.unit}${maxed ? '' : `, next ${u.levels[lv + 1]} ${u.unit}`}</small></div>
          ${maxed ? '<span class="stamp blue">Maxed</span>' : `<button class="btn buy ${save.coins < price ? 'poor' : ''}" data-u="${k}">${COIN}${fmt(price)}</button>`}</div>`;
      }).join('');
    } else {
      const list = { maps: MAPS, vehicles: VEHICLES, props: PROPS.filter((p) => !p.hidden).sort((a, b) => a.price - b.price), outfits: OUTFITS }[tab], kind = tab.slice(0, -1);
      cards = list.map((it) => {
        const own = save.own[tab].includes(it.id);
        return `<div class="card ${own ? 'got' : ''} ${it.name === look ? 'look' : ''}">${kind !== 'map' ? `<img alt="" src="${thumb(kind, it)}">` : `<img class="mapchip" alt="" src="${this.cbs.mapThumb(it)}">`}
          <div class="ct"><b>${esc(it.name)}</b><small>${esc(it.blurb)}</small>${it.pay > 1 ? `<small class="paytag">Pays ×${it.pay} coins</small>` : ''}</div>
          ${own && kind === 'outfit' && save.outfit !== it.id ? `<button class="btn" data-w="${it.id}">Wear</button>` : own ? `<span class="stamp blue">${kind === 'outfit' ? 'Wearing' : 'Owned'}</span>` : `<button class="btn buy ${save.coins < it.price ? 'poor' : ''}" data-b="${it.id}">${COIN}${fmt(it.price)}</button>`}</div>`;
      }).join('');
    }
    this.set(`
      <div class="shop sheet white">
        <div class="shead"><h2>Shop</h2>${this.wallet()}</div>
        <div class="tabs">${tabs.map(([k, n]) => `<button class="tab ${k === tab ? 'sel' : ''}" data-t="${k}">${n}</button>`).join('')}</div>
        <div class="cards">${cards}</div>
        <div class="btns"><button class="btn" data-a="back">Back</button></div>
      </div>`, 'screen shop-screen');
    this.el.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { this.cbs.audio.click(); this.showShop(b.dataset.t, from); }));
    this.el.querySelectorAll('[data-b]').forEach((b) => (b.onclick = () => { if (this.cbs.buy(tab, b.dataset.b)) { if (tab === 'outfits') this.cbs.wear(b.dataset.b); this.showShop(tab, from); } else this.nope(b); }));
    this.el.querySelectorAll('[data-w]').forEach((b) => (b.onclick = () => { this.cbs.audio.click(); this.cbs.wear(b.dataset.w); this.showShop(tab, from); }));
    this.el.querySelectorAll('[data-u]').forEach((b) => (b.onclick = () => { if (this.cbs.buyUpgrade(b.dataset.u)) this.showShop(tab, from); else this.nope(b); }));
    this.el.querySelector('.card.look')?.scrollIntoView({ block: 'center' });
    this.bind({ back: () => (from === 'setup' ? this.cbs.setup() : this.showMenu()) });
  }
  nope(b) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }

  showStats() {
    const { save } = this.cbs, s = save.stats, c = career(save);
    const rows = [['Crashes', fmt(s.runs)], ['Total damage', fmt(s.damage)], ['Coins earned', fmt(s.coins)]];
    const miles = MILESTONES.map((m) => {
      const k = save.miles[m.id] || 0, full = k >= m.steps.length, to = m.steps[Math.min(k, m.steps.length - 1)], got = Math.min(c[m.id], to);
      return `<div class="mile ${full ? 'full' : ''}"><b>${esc(m.name)}</b><span class="boxes">${m.steps.map((_, i) => `<i class="tick ${i < k ? 'on' : ''}"></i>`).join('')}</span>
        <div class="bar"><i style="width:${Math.round(got / to * 100)}%"></i></div><small>${full ? `${fmt(c[m.id])} ${m.text}` : `${fmt(c[m.id])} of ${fmt(to)} ${m.text}`}</small>${full ? '' : `<em>${COIN}${fmt(m.pays[k])}</em>`}</div>`;
    }).join('');
    this.set(`<div class="stats sheet gold"><div class="shead"><h2>Claims history</h2></div>${rows.map(([k, v]) => `<div class="srow"><span>${k}</span><b>${v}</b></div>`).join('')}
      <div class="miles">${miles}</div>
      <div class="loghead"><h3>Incident log</h3><span>${save.log.length} of ${INCIDENTS.length}</span></div>
      <div class="log">${INCIDENTS.map((q) => save.log.includes(q.id) ? `<div class="goal done"><i class="tick on"></i>${esc(q.text)}</div>`
        : `<details name="incident"${q === INCIDENTS.find((x) => !save.log.includes(x.id)) ? ' open' : ''}><summary class="goal"><i class="tick"></i>${esc(q.text)}<b>${COIN}${fmt(q.pay)}</b></summary><p>${esc(q.how)}</p></details>`).join('')}</div>
      <div class="btns"><button class="btn" data-a="back">Back</button></div></div>`, 'screen stats-screen');
    this.bind({ back: () => this.showMenu() });
  }

  // bring the ringed ride and prop into view in their rows
  showPicked() { for (const e of this.el.querySelectorAll('.item.sel')) { const row = e.parentElement; row.scrollLeft = e.offsetLeft - row.offsetLeft - (row.clientWidth - e.offsetWidth) / 2; } }
  bind(map) {
    this.el.querySelectorAll('[data-a]').forEach((b) => { const f = map[b.dataset.a]; if (f) b.onclick = () => { this.cbs.audio.unlock(); this.cbs.audio.click(); f(b); }; });
  }
}
