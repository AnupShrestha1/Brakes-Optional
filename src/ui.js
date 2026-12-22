// Screens and HUD, as HTML over the canvas: title, setup (vehicle, props, power, launch), the run's damage
// counter and pop-ups, results, the shop and stats.

import * as THREE from '../vendor/three.module.min.js';
import { thumb } from './thumbs.js';

const $ = (s, el = document) => el.querySelector(s);
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const COIN = '<svg class="coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#F2C230" stroke="#9A6A10" stroke-width="2"/><path d="M12 6v12M9 9h4.5a2 2 0 0 1 0 4H10a2 2 0 0 0 0 4h5" fill="none" stroke="#9A6A10" stroke-width="2" stroke-linecap="round"/></svg>';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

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
        <h1><span>Brakes</span><span>Optional</span></h1>
        <p class="tag">Crash for cash. Every bruise pays.</p>
        <div class="menu">
          <button class="btn big go" data-a="play">Play</button>
          <button class="btn daily ${d.done ? 'done' : ''}" data-a="daily"><b>Daily challenge ${d.done ? '✓' : ''}</b><small>${d.done ? `Done. ${d.streak} day${d.streak === 1 ? '' : 's'} in a row` : `${esc(d.vehicleName)} on ${esc(d.mapName)} ${COIN}${fmt(d.pay)}`}</small></button>
          <button class="btn" data-a="shop">Shop</button>
          <button class="btn" data-a="stats">Stats</button>
        </div>
        ${this.wallet()}
        <div class="toggles"><button class="tog ${s.sound ? 'on' : ''}" data-a="snd">Sound</button><button class="tog ${s.music ? 'on' : ''}" data-a="mus">Music</button></div>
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
        <div class="mapsel">${ownedM.length > 1 ? '<button class="arrow" data-a="prevmap" aria-label="Previous map">‹</button>' : ''}<div><b>${esc(map.name)}</b><small>${daily ? 'Daily challenge' : `Best ${fmt(best)}`}</small></div>${ownedM.length > 1 ? '<button class="arrow" data-a="nextmap" aria-label="Next map">›</button>' : ''}</div>
        ${this.wallet()}
        <button class="btn sm" data-a="shop">Shop</button>
      </div>
      <div class="dock">
        <div class="goals">${this.cbs.goals().map((g) => `<span class="goal ${g.done ? 'done' : ''}"><i>${g.done ? '✓' : ''}</i>${esc(g.text)}${g.done ? '' : ` <b>${COIN}${fmt(g.pay)}</b>`}</span>`).join('')}</div>
        <div class="row"><span class="lbl">Ride</span><div class="items">${ownedV.map((v) => `<button class="item ${st.vehicle === v.id ? 'sel' : ''}" data-v="${v.id}" title="${esc(v.name)}"><img alt="" src="${thumb('vehicle', v)}"><span>${esc(v.name)}</span></button>`).join('')}</div></div>
        <div class="row"><span class="lbl">Props <b class="slots">${st.props.length}/${this.cbs.upg('slots')}</b></span><div class="items">
          <button class="item tool ${tool.id === 'erase' ? 'sel' : ''}" data-p="erase"><i>✕</i><span>Remove</span></button>
          <button class="item tool" data-a="rotate"><i style="transform:rotate(${-tool.yaw}deg)">➜</i><span>Turn ${tool.yaw}°</span></button>
          <button class="item tool" data-a="clear"><i>⟲</i><span>Clear all</span></button>
          ${ownedP.map((p) => `<button class="item ${tool.id === p.id ? 'sel' : ''}" data-p="${p.id}" title="${esc(p.name)}"><img alt="" src="${thumb('prop', p)}"><span>${esc(p.name)}</span></button>`).join('')}</div></div>
        <div class="launchrow">
          <label class="power"><span>Power <b class="pv"></b></span><input type="range" min="0" max="1" step="0.01" value="${st.power}" aria-label="Launch power"></label>
          <button class="btn big go launch" data-a="launch">Launch</button>
        </div>
        <p class="hint">Tap the map to place the selected prop · drag to look around</p>
      </div>`, 'screen setup-screen');
    const pv = $('.pv', this.el), range = $('.power input', this.el);
    const showP = () => { pv.textContent = `${Math.round(this.cbs.upg('power') * (0.35 + 0.65 * +range.value))} km/h`; };
    showP();
    range.oninput = () => { showP(); this.cbs.setPower(+range.value); };
    this.el.querySelectorAll('[data-v]').forEach((b) => (b.onclick = () => { this.cbs.audio.click(); this.cbs.pickVehicle(b.dataset.v); this.showSetup(); }));
    this.el.querySelectorAll('[data-p]').forEach((b) => (b.onclick = () => { this.cbs.audio.click(); tool.id = b.dataset.p; this.showSetup(); }));
    const cycle = (d) => { const i = ownedM.findIndex((m) => m.id === map.id); this.cbs.pickMap(ownedM[(i + d + ownedM.length) % ownedM.length].id); this.showSetup(); };
    this.bind({ back: () => this.cbs.menu(), shop: () => this.showShop('props', 'setup'), launch: () => this.cbs.launch(),
      rotate: () => { tool.yaw = (tool.yaw + 45) % 360; this.showSetup(); }, clear: () => { this.cbs.clearProps(); this.showSetup(); },
      prevmap: () => cycle(-1), nextmap: () => cycle(1) });
  }
  refreshSetup() { if (this.el.classList.contains('setup-screen')) this.showSetup(); }

  showRun() {
    this.set(`<div class="dmg"><small>Damage</small><b>0</b></div><button class="btn sm skip" data-a="skip">Skip</button><div class="banners"></div>
      <button class="btn big go bail" data-a="bail">Bail! <kbd>Space</kbd></button>
      <div class="steer" hidden><span>Steer: arrow keys or drag</span><div class="bar"><i></i></div></div>`, 'screen run-screen');
    this.dmgEl = $('.dmg b', this.el);
    this.bailEl = $('.bail', this.el); this.steerEl = $('.steer', this.el);
    this.bind({ skip: () => this.cbs.skip(), bail: () => this.cbs.bail() });
  }
  // Bail while riding; once off, how much steering is left
  setControls(riding, left) {
    if (!this.bailEl) return;
    this.bailEl.hidden = !riding; this.steerEl.hidden = riding || left <= 0;
    $('i', this.steerEl).style.width = `${(left * 100).toFixed(0)}%`;
  }
  showReplay() {
    this.set(`<div class="dmg"><small>Replay</small><b>0</b></div><div class="replaytag">● Replay · ½ speed</div><button class="btn sm skip" data-a="skip">Skip</button>`, 'screen run-screen replay-screen');
    this.dmgEl = $('.dmg b', this.el);
    this.bind({ skip: () => this.cbs.skip() });
  }
  setDamage(v, quiet) {
    if (!this.dmgEl) return;
    this.dmgEl.textContent = fmt(v);
    if (quiet) return;
    this.dmgEl.parentElement.classList.remove('bump'); void this.dmgEl.offsetWidth; this.dmgEl.parentElement.classList.add('bump');
  }
  // a damage number that floats up from where the hit landed
  popDamage(v, pos, part) {
    const el = document.createElement('div');
    const big = v > 150;
    el.className = 'pop' + (big ? ' big' : '');
    el.innerHTML = `<b>+${fmt(v)}</b>${big ? `<small>${esc(part)}</small>` : ''}`;
    this.layer.appendChild(el);
    this.pops.push({ el, pos: pos.clone(), t: 0, dx: (Math.random() - 0.5) * 40 });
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
    const max = Math.max(1, ...r.parts.map((p) => p.dmg));
    this.set(`
      <div class="results panel">
        <p class="kicker">${r.daily ? (r.daily.won ? 'Daily challenge beaten!' : `Daily target: ${fmt(r.daily.target)}`) : r.record ? 'New record!' : 'Run over'}</p>
        <div class="total"><small>Total damage</small><b>${fmt(r.total)}</b></div>
        <div class="earn">${COIN}<b>+${fmt(r.coins)}</b>${r.mapPay > 1 ? `<small>×${r.mapPay} map</small>` : ''}${r.mult > 1 ? `<small>×${r.mult} insurance</small>` : ''}</div>
        ${r.tricks.length ? `<div class="tricks">${r.tricks.map((t) => `<span>${esc(t.name)} <b>+${fmt(t.coins)}</b></span>`).join('')}</div>` : ''}
        ${r.goals.length ? `<div class="newgoals">${r.goals.map((g) => `<div class="ng"><i>✓</i><span>${esc(g.text)}</span><b>${COIN}+${fmt(g.pay)}</b></div>`).join('')}</div>` : ''}
        <div class="parts">${r.parts.map((p) => `<div class="part ${p.broken ? 'broken' : ''}"><span>${esc(p.name)}${p.broken ? ' <i>broken</i>' : ''}</span><div class="bar"><i style="width:${(p.dmg / max * 100).toFixed(0)}%"></i></div><b>${fmt(p.dmg)}</b></div>`).join('')}</div>
        <div class="facts"><span>Biggest hit <b>${fmt(r.best)}</b></span><span>Bones broken <b>${r.bones}</b></span>${r.daily ? '' : `<span>Map best <b>${fmt(Math.max(r.total, r.prevBest))}</b></span>`}</div>
        <div class="btns"><button class="btn big go" data-a="retry">Again <kbd>R</kbd></button>${r.replay ? '<button class="btn" data-a="replay">Replay</button>' : ''}<button class="btn" data-a="setup">Edit setup</button><button class="btn" data-a="shop">Shop</button></div>
        <div class="foot">${r.next ? `<span class="next">Next: <b>${esc(r.next.name)}</b> ${r.wallet >= r.next.price ? '<em>affordable now</em>' : `${COIN}${fmt(r.next.price - r.wallet)} to go`}</span>` : '<span class="next">You own everything!</span>'}${this.wallet()}</div>
      </div>`, 'screen results-screen');
    this.bind({ retry: () => this.cbs.retry(), setup: () => this.cbs.setup(), replay: () => this.cbs.replay(), shop: () => this.showShop('vehicles', 'setup') });
  }

  // shop: tabs for maps, vehicles, props and upgrades; back returns to where you came from
  showShop(tab = 'maps', from = 'menu') {
    const { save, MAPS, VEHICLES, PROPS, UPGRADES } = this.cbs;
    const tabs = [['maps', 'Maps'], ['vehicles', 'Vehicles'], ['props', 'Props'], ['upgrades', 'Upgrades']];
    let cards = '';
    if (tab === 'upgrades') {
      cards = Object.entries(UPGRADES).map(([k, u]) => {
        const lv = save.upg[k], maxed = lv >= u.levels.length - 1, price = maxed ? 0 : u.prices[lv + 1];
        return `<div class="card up"><div class="ct"><b>${esc(u.name)}</b><small>${esc(u.blurb)}</small>
          <div class="pips">${u.levels.map((_, i) => `<i class="${i <= lv ? 'on' : ''}"></i>`).join('')}</div>
          <small>${u.levels[lv]} ${u.unit}${maxed ? ' · max' : ` → ${u.levels[lv + 1]} ${u.unit}`}</small></div>
          ${maxed ? '<span class="owned">Maxed</span>' : `<button class="btn buy ${save.coins < price ? 'poor' : ''}" data-u="${k}">${COIN}${fmt(price)}</button>`}</div>`;
      }).join('');
    } else {
      const list = { maps: MAPS, vehicles: VEHICLES, props: PROPS.filter((p) => !p.hidden) }[tab], kind = tab === 'maps' ? 'map' : tab === 'vehicles' ? 'vehicle' : 'prop';
      cards = list.map((it) => {
        const own = save.own[tab].includes(it.id);
        return `<div class="card ${own ? 'got' : ''}">${kind !== 'map' ? `<img alt="" src="${thumb(kind, it)}">` : `<img class="mapchip" alt="" src="${this.cbs.mapThumb(it)}">`}
          <div class="ct"><b>${esc(it.name)}</b><small>${esc(it.blurb)}</small>${it.pay > 1 ? `<small class="paytag">Pays ×${it.pay} coins</small>` : ''}</div>
          ${own ? '<span class="owned">Owned</span>' : `<button class="btn buy ${save.coins < it.price ? 'poor' : ''}" data-b="${it.id}">${COIN}${fmt(it.price)}</button>`}</div>`;
      }).join('');
    }
    this.set(`
      <div class="shop panel">
        <div class="shead"><h2>Shop</h2>${this.wallet()}</div>
        <div class="tabs">${tabs.map(([k, n]) => `<button class="tab ${k === tab ? 'sel' : ''}" data-t="${k}">${n}</button>`).join('')}</div>
        <div class="cards">${cards}</div>
        <div class="btns"><button class="btn" data-a="back">Back</button></div>
      </div>`, 'screen shop-screen');
    this.el.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { this.cbs.audio.click(); this.showShop(b.dataset.t, from); }));
    this.el.querySelectorAll('[data-b]').forEach((b) => (b.onclick = () => { if (this.cbs.buy(tab, b.dataset.b)) this.showShop(tab, from); else this.nope(b); }));
    this.el.querySelectorAll('[data-u]').forEach((b) => (b.onclick = () => { if (this.cbs.buyUpgrade(b.dataset.u)) this.showShop(tab, from); else this.nope(b); }));
    this.bind({ back: () => (from === 'setup' ? this.cbs.setup() : this.showMenu()) });
  }
  nope(b) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }

  showStats() {
    const s = this.cbs.save.stats;
    const rows = [['Runs', fmt(s.runs)], ['Total damage', fmt(s.damage)], ['Biggest single hit', fmt(s.bestHit)], ['Bones broken', fmt(s.bones)], ['Coins earned', fmt(s.coins)]];
    this.set(`<div class="stats panel"><h2>Stats</h2>${rows.map(([k, v]) => `<div class="srow"><span>${k}</span><b>${v}</b></div>`).join('')}<div class="btns"><button class="btn" data-a="back">Back</button></div></div>`, 'screen stats-screen');
    this.bind({ back: () => this.showMenu() });
  }

  bind(map) {
    this.el.querySelectorAll('[data-a]').forEach((b) => { const f = map[b.dataset.a]; if (f) b.onclick = () => { this.cbs.audio.unlock(); this.cbs.audio.click(); f(b); }; });
  }
}
