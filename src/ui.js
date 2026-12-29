// Screens and HUD, as HTML over the canvas: title, setup (vehicle, props, power, launch), the run's damage
// counter and pop-ups, results, the shop and stats.

import { MILESTONES, career } from './milestones.js';
import { INCIDENTS } from './incidents.js';
import * as THREE from '../vendor/three.module.min.js';
import { thumb } from './thumbs.js';
import { MEDALS } from './medals.js';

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
// pictures for the upgrades, which have no model to photograph
const upArt = (k, v, crate) => k === 'power' ? `<div class="face">${dialSvg(v)}</div>` : k === 'bags' ? '<svg class="bagart" viewBox="0 0 120 100" aria-hidden="true"><g fill="#F7FAFC" stroke="#1B2333" stroke-width="4"><circle cx="37" cy="54" r="25"/><circle cx="83" cy="54" r="25"/><circle cx="60" cy="68" r="27"/><circle cx="60" cy="34" r="22" fill="#F28A2E"/></g><g transform="translate(48 22)">' + MARK + '</g></svg>' : k === 'slots' ? `<img class="c1" alt="" src="${crate}"><img class="c2" alt="" src="${crate}"><img class="c3" alt="" src="${crate}">` : `<b class="times">${COIN}×${v}</b>`;
const LOGO = `<h1 class="logo" aria-label="Brakes Optional"><i class="screw"></i><i class="screw"></i><i class="screw"></i><i class="screw"></i><span>Brakes<i class="tick"></i></span><span><svg viewBox="0 0 24 24" aria-hidden="true">${MARK}</svg>ptional</span><em>no thanks</em></h1>`;

const icon = (d) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const IC = {
  shop: icon('<path d="M2 4h3l3 11h10l3-8H7"/><circle cx="9.5" cy="19.5" r="1.8"/><circle cx="17" cy="19.5" r="1.8"/>'),
  stats: icon('<path d="M6 4h12v17H6z"/><path d="M9 2.5h6v3H9zM9 11h6M9 15.5h4"/>'),
  back: icon('<path d="M14.5 5l-7 7 7 7"/>'), next: icon('<path d="M9.5 5l7 7-7 7"/>'),
  again: icon('<path d="M19 12a7 7 0 1 1-2.4-5.3M17.5 2.5v4.8h-4.8"/>'),
  replay: icon('<path d="M3 6h18v12H3zM10 9.2v5.6l5-2.8z"/>'),
  setup: icon('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'),
  dare: icon('<path d="M5 21V4h13l-3 4.5 3 4.5H5"/>'),
  sound: icon('<path d="M4 9.5v5h4l5 4v-13l-5 4zM16.5 9a4 4 0 0 1 0 6"/>'), music: icon('<path d="M9 18V5l10-2v13"/><circle cx="6.8" cy="18" r="2.2"/><circle cx="16.8" cy="16" r="2.2"/>'),
  erase: icon('<path d="M6 6l12 12M18 6L6 18"/>'), undo: icon('<path d="M4.5 9.5H15a4.5 4.5 0 0 1 0 9H9M8.5 5l-4.5 4.5L8.5 14"/>'), clear: icon('<path d="M5 7h14M9 7V4h6v3M7 7l1 14h8l1-14"/>'),
};
// the speedometer: 0 to 160 across 260 degrees; the hatched part is what the launcher can't do yet
const TOP = 160, turnOf = (kmh) => -130 + Math.min(1, kmh / TOP) * 260;
const onDial = (kmh, rad) => { const a = (turnOf(kmh) - 90) * Math.PI / 180; return `${(100 + rad * Math.cos(a)).toFixed(1)} ${(100 + rad * Math.sin(a)).toFixed(1)}`; };
const arc = (a, b, rad) => `M${onDial(a, rad)}A${rad} ${rad} 0 ${turnOf(b) - turnOf(a) > 180 ? 1 : 0} 1 ${onDial(b, rad)}`;
function dialSvg(max) {
  let ticks = '';
  for (let k = 0; k <= TOP; k += 10) ticks += `<path d="M${onDial(k, 88)}L${onDial(k, k % 20 ? 81 : 76)}" stroke-width="${k % 20 ? 2 : 4}"/>`;
  let nums = '';
  for (let k = 0; k <= TOP; k += 40) { const [x, y] = onDial(k, 61).split(' '); nums += `<text x="${x}" y="${+y + 5}">${k}</text>`; }
  return `<svg viewBox="0 0 200 200" aria-hidden="true"><defs><pattern id="locked" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0h3.5v7H0z" fill="#D6202C"/></pattern></defs>
    ${max < TOP ? `<path class="lockarc" d="${arc(max, TOP, 82)}"/>` : ''}<g class="ticks">${ticks}</g><g class="nums">${nums}</g>
    <g class="needle"><path d="M96 112L98.6 26h2.8L104 112z"/><g transform="translate(87 87) scale(1.083)">${MARK}</g></g></svg>`;
}
// wheels of digits that roll; the damage counter and the career totals
const wheels = (n, len) => { const t = String(Math.round(n)).padStart(len, '0'), lead = t.length - String(Math.round(n)).length; return [...t].map((c, i) => `<i class="${i < lead ? 'dim' : ''}"><u style="transform:translateY(${-c * 10}%)">0123456789</u></i>`).join(''); };
const odometer = (n, len = 5) => `<div class="odo" role="img" aria-label="${fmt(n)}">${wheels(n, len)}</div>`;
function roll(el, n) {
  const t = String(Math.round(n)).padStart(5, '0');
  if (el.children.length !== t.length) { el.innerHTML = wheels(n, 5); return; }
  const lead = t.length - String(Math.round(n)).length;
  for (let i = 0; i < t.length; i++) { const w = el.children[i], y = `translateY(${-t[i] * 10}%)`; if (w.firstChild.style.transform !== y) w.firstChild.style.transform = y; w.classList.toggle('dim', i < lead); }
}

// three goals at a time: what's still to do first, topped up with finished ones
const showGoals = (gs) => [...gs.filter((g) => !g.done), ...gs.filter((g) => g.done).reverse()].slice(0, 3);
const goalCount = (gs) => gs.length > 3 ? `<span class="goalcount">${gs.filter((g) => g.done).length} of ${gs.length} goals done</span>` : '';
const AIM = new THREE.Vector3();
// a great run can finish a dozen things at once: the best few by name, the rest added up
function topRewards(goals, most = 5) {
  if (goals.length <= most) return goals;
  const rank = (g) => (g.medal >= 0 ? 0 : /^(Licence|Job|Daily)/.test(g.text) ? 1 : 2);
  const l = [...goals].sort((a, b) => rank(a) - rank(b) || b.pay - a.pay), rest = l.slice(most - 1);
  return [...l.slice(0, most - 1), { text: `${rest.length} more goals and firsts`, pay: rest.reduce((a, g) => a + g.pay, 0) }];
}
// the four medals of a map, the ones you hold in colour
const medalRow = (have) => `<span class="medals" role="img" aria-label="${have} of 4 medals">${MEDALS.map(([, c], k) => `<i ${k < have ? `class="has" style="--c:${c}"` : ''}></i>`).join('')}</span>`;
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
          <div class="pedals"><button class="pedal" data-a="play"><b>Play</b></button><div class="nobrake"><i class="screw"></i><i class="screw"></i><span>brake was here</span></div></div>
          <button class="ticket ${d.done ? 'done' : ''}" data-a="daily"><img alt="" src="${thumb('vehicle', this.cbs.VEHICLES.find((v) => v.name === d.vehicleName) || this.cbs.VEHICLES[0])}"><span><b>Daily challenge</b><em>${d.done ? `Done! ${d.streak} day${d.streak === 1 ? '' : 's'} in a row` : `${esc(d.vehicleName)}, ${esc(d.mapName)}`}</em>${d.done ? '' : `<small>Pays ${COIN}${fmt(d.pay)}</small>`}</span></button>
          <div class="pair"><button class="btn" data-a="shop">${IC.shop}Shop</button><button class="btn" data-a="stats">${IC.stats}Stats</button></div>
          <div class="pair foot">${this.wallet()}<button class="tog ${s.sound ? 'on' : ''}" data-a="snd" aria-label="Sound" title="Sound">${IC.sound}</button><button class="tog ${s.music ? 'on' : ''}" data-a="mus" aria-label="Music" title="Music">${IC.music}</button></div>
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
    const nextV = daily ? null : VEHICLES.filter((v) => !save.own.vehicles.includes(v.id)).sort((a, b) => a.price - b.price)[0];   // something to save up for
    const ownedP = PROPS.filter((p) => !p.hidden && save.own.props.includes(p.id));
    const ownedM = daily ? [map] : MAPS.filter((m) => save.own.maps.includes(m.id));
    const best = save.best[map.id] || 0, fixedRun = !!(daily && daily.friend), goals = this.cbs.goals(), jobs = this.cbs.jobs();
    // the jobs come to the front once a map's goals are done, or when you've asked for them
    const onJobs = !!jobs && (this.gtab ? this.gtab === 'jobs' : goals.every((g) => g.done));
    this.set(`
      <div class="top">
        <button class="btn sq" data-a="back" aria-label="Menu" title="Menu">${IC.back}</button>
        <div class="mapsel">${ownedM.length > 1 ? `<button class="arrow" data-a="prevmap" aria-label="Previous map">${IC.back}</button>` : ''}<div class="plate"><b>${esc(map.name)}</b><small>${daily ? (daily.friend ? 'Challenge from a friend' : 'Daily challenge') : best ? `Best ${fmt(best)}${medalRow(this.cbs.medals(map.id).have)}` : 'No crashes yet'}</small></div>${ownedM.length > 1 ? `<button class="arrow" data-a="nextmap" aria-label="Next map">${IC.next}</button>` : ''}</div>
        ${this.wallet()}
        <button class="btn sm" data-a="shop">${IC.shop}<span>Shop</span></button>
      </div>
      <div class="goals">${jobs ? `<div class="gtabs"><button class="${onJobs ? '' : 'sel'}" data-g="goals">Map goals <b>${goals.filter((g) => g.done).length}/${goals.length}</b></button><button class="${onJobs ? 'sel' : ''}" data-g="jobs">Jobs</button></div>` : ''}
        ${onJobs ? jobs.map((j, k) => `<span class="goal job"><button data-j="${k}" title="Set me up for this"><i class="lamp"></i><span>${esc(j.text)}${j.sum && j.got ? ` <em>${fmt(j.got)} so far</em>` : ''}</span><b>${COIN}${fmt(j.pay)}</b></button>${this.cbs.canSwap() ? `<button class="swap" data-s="${k}" aria-label="Swap this job" title="Swap for another job (one per crash)">${IC.again}</button>` : ''}</span>`).join('')
      : showGoals(goals).map((g) => `<span class="goal ${g.done ? 'done' : ''}"><i class="lamp"></i><span>${esc(g.text)}</span>${g.done || !g.pay ? '' : `<b>${COIN}${fmt(g.pay)}</b>`}</span>`).join('') + (jobs ? '' : goalCount(goals))}</div>
      <div class="dock">
        <div class="trays">
        <div class="row"><span class="lbl">Ride</span><div class="items">${ownedV.map((v) => `<button class="item ${st.vehicle === v.id ? 'sel' : ''}" data-v="${v.id}" title="${esc(v.name)}"><img alt="" src="${thumb('vehicle', v, save.gold.includes(v.id))}"><span>${esc(v.name)}</span></button>`).join('')}${nextV ? `<button class="item locked ${save.coins >= nextV.price ? 'can' : ''}" data-next="${esc(nextV.name)}" title="${esc(nextV.name)}, in the shop"><img alt="" src="${thumb('vehicle', nextV)}"><span>${save.coins >= nextV.price ? 'Buy it' : COIN + fmt(nextV.price)}</span></button>` : ''}</div></div>
        ${fixedRun ? '' : `<div class="row"><span class="lbl">Props <b class="slots">${st.props.length}/${this.cbs.upg('slots')}</b></span><div class="tools">
          <button class="tool ${tool.id === 'erase' ? 'sel' : ''}" data-p="erase" title="Remove a prop">${IC.erase}<span>Remove</span></button>
          <button class="tool" data-a="undo" title="Undo" ${this.cbs.canUndo() ? '' : 'disabled'}>${IC.undo}<span>Undo</span></button>
          <button class="tool" data-a="rotate" title="Turn the next prop"><svg class="ic" viewBox="0 0 24 24" style="transform:rotate(${-tool.yaw}deg)" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg><span>${tool.yaw}°</span></button>
          <button class="tool" data-a="clear" title="Clear all props" ${st.props.length ? '' : 'disabled'}>${IC.clear}<span>Clear</span></button></div>
          <div class="items">${ownedP.map((p) => `<button class="item ${tool.id === p.id ? 'sel' : ''}" data-p="${p.id}" title="${esc(p.name)}"><img alt="" src="${thumb('prop', p)}"><span>${esc(p.name)}</span></button>`).join('')}</div></div>`}
        <p class="hint">${daily && daily.friend ? 'Same course, same ride, same speed. Steer better and jump off at the right moment.' : st.props.length ? 'Drag a prop to move it, tap it to turn it.' : 'Tap the map to place a prop. Drag to look around.'}</p>
        </div>
        <div class="cluster">
          ${!save.stats.runs ? '<p class="scribble first">Just press Launch. It only hurts Buckle.</p>' : this.cbs.newTarget() ? '<p class="scribble first">Steer Buckle onto the target for a bonus.</p>' : ''}
          <label class="dial ${fixedRun ? 'fixed' : ''}"><input type="range" min="0" max="1" step="0.01" value="${st.power}" aria-label="Launch speed" ${fixedRun ? 'disabled' : ''}>${dialSvg(fixedRun ? TOP : this.cbs.upg('power'))}<span class="read"><b class="pv"></b>km/h</span></label>
          <button class="ignition" data-a="launch"><span>Launch</span></button>
        </div>
      </div>`, 'screen setup-screen');
    const pv = $('.pv', this.el), dial = $('.dial', this.el), range = $('input', dial), needle = $('.needle', dial), most = this.cbs.upg('power');
    const showP = () => { const k = fixedRun ? daily.kmh : most * (0.35 + 0.65 * +range.value); pv.textContent = Math.round(k); needle.style.transform = `rotate(${turnOf(k)}deg)`; };
    showP();
    range.oninput = () => { showP(); this.cbs.setPower(+range.value); };
    // take hold of the needle, or point anywhere on the dial
    const point = (e) => {
      const b = dial.getBoundingClientRect(), a = Math.atan2(e.clientX - b.left - b.width / 2, b.top + b.height / 2 - e.clientY) * 180 / Math.PI;
      const k = (Math.max(-130, Math.min(130, a)) + 130) / 260 * TOP;
      range.value = Math.max(0, Math.min(1, (k / most - 0.35) / 0.65)); range.oninput();
    };
    if (!fixedRun) {
      dial.onpointerdown = (e) => { dial.setPointerCapture(e.pointerId); dial.classList.add('held'); point(e); };
      dial.onpointermove = (e) => { if (dial.classList.contains('held')) point(e); };
      dial.onpointerup = dial.onpointercancel = () => dial.classList.remove('held');
      dial.onclick = (e) => { if (e.target !== range) e.preventDefault(); };
    }
    this.el.querySelectorAll('[data-next]').forEach((b) => (b.onclick = () => { this.cbs.audio.click(); this.showShop('vehicles', 'setup', b.dataset.next); }));
    this.el.querySelectorAll('[data-g]').forEach((b) => (b.onclick = () => { this.cbs.audio.click(); this.gtab = b.dataset.g; this.showSetup(); }));
    this.el.querySelectorAll('[data-j]').forEach((b) => (b.onclick = () => { this.cbs.audio.click(); this.cbs.takeJob(+b.dataset.j); }));
    this.el.querySelectorAll('[data-s]').forEach((b) => (b.onclick = () => { this.cbs.audio.click(); this.cbs.swapJob(+b.dataset.s); }));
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
    this.set(`<div class="dmg"><small>Damage</small>${odometer(0)}</div><div class="hurt">${bodySvg({ head: 0, torso: 0, armL: 0, armR: 0, legL: 0, legR: 0 }, {})}</div><div class="runbtns"><button class="btn sm" data-a="retry">${IC.again}Again</button><button class="btn sm" data-a="skip">Skip</button></div><div class="banners"></div>
      <button class="bail" data-a="bail"><b>Bail!</b><span class="left"></span><kbd>Space</kbd></button>${this.cbs.save.stats.runs < 3 ? `<p class="scribble tip">${matchMedia('(pointer: coarse)').matches ? 'Drag' : 'Arrow keys'} to turn. Jump off just before it hits!</p>` : ''}
      <div class="steer" hidden><span>${matchMedia('(pointer: coarse)').matches ? 'Drag to steer' : 'Steer: arrow keys or drag'}</span><div class="bar"><i></i></div></div>`, 'screen run-screen');
    this.dmgEl = $('.dmg .odo', this.el);
    this.mode = 'Bail!'; this.bags = 0;
    this.bailEl = $('.bail', this.el); this.steerEl = $('.steer', this.el);
    this.bind({ skip: () => this.cbs.skip(), retry: () => this.cbs.retry(), bail: () => this.cbs.bail() });
  }
  // Bail while riding; once off, the airbags and how much steering is left
  setControls(riding, left, bags = 0) {
    if (!this.bailEl) return;
    const tip = $('.tip:not(.again)', this.el); if (tip) tip.hidden = !riding;
    // the first airbags come with an explanation, until one has been used
    let note = $('.tip.again', this.el); const want = !riding && bags > 0 && !this.cbs.save.stats.bags;
    if (want && !note) { note = document.createElement('p'); note.className = 'scribble tip again'; note.textContent = 'Fire it to throw Buckle back up!'; this.el.appendChild(note); }
    if (note) note.hidden = !want;
    const mode = riding ? 'Bail!' : bags ? 'Airbag!' : '';
    if (mode !== this.mode) { this.mode = mode; this.bailEl.hidden = !mode; this.bailEl.classList.toggle('bag', mode === 'Airbag!'); if (mode) $('b', this.bailEl).textContent = mode; }
    if (bags !== this.bags) { this.bags = bags; $('.left', this.bailEl).innerHTML = bags > 1 ? '<i></i>'.repeat(bags) : ''; }
    this.steerEl.hidden = riding || left <= 0;
    $('i', this.steerEl).style.width = `${(left * 100).toFixed(0)}%`;
  }
  showReplay() {
    this.set(`<div class="dmg"><small>Damage</small>${odometer(0)}</div><div class="replaytag">The crash again</div><button class="btn sm skip" data-a="skip">Skip</button>`, 'screen run-screen replay-screen');
    this.dmgEl = $('.dmg .odo', this.el);
    this.bind({ skip: () => this.cbs.skip() });
  }
  setBody(dmg, broken) { const h = $('.hurt', this.el); if (h) h.innerHTML = bodySvg(dmg, broken); }
  setDamage(v, quiet) {
    if (!this.dmgEl) return;
    roll(this.dmgEl, v);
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
  // hits that keep coming: the count, and a fuse burning down to when it's over
  chain(n, gap) {
    let c = $('.chain', this.el);
    if (!c) { const d = $('.dmg', this.el); if (!d) return; c = document.createElement('div'); d.after(c); }
    c.className = 'chain' + (n >= 10 ? ' hot' : ''); c.innerHTML = `<b>${n}</b> hits<i style="animation-duration:${gap}s"></i>`;
    clearTimeout(this.chainT); this.chainT = setTimeout(() => c.remove(), gap * 1000 + 250);
  }
  // the insurer's view of a really big hit, stamped across the claim
  verdict(v, part) {
    this.el.querySelector('.verdict')?.remove();
    const say = v > 2500 ? ['Total loss', 'Policy cancelled', 'Beyond repair'] : part === 'head' ? ['Helmet not covered', 'No claims bonus: gone', 'Use your head less'] : ['Not covered', 'Act of gravity', 'See small print', 'Premium going up'];
    const el = document.createElement('div'); el.className = 'verdict stamp'; el.textContent = say[Math.floor(Math.random() * say.length)];
    this.el.appendChild(el); setTimeout(() => el.remove(), 1100);
  }
  // bones that go one after another share a label instead of stacking up
  broken(names) {
    const now = performance.now(), more = this.snap && now - this.snap.at < 1300 && this.snap.el.isConnected ? this.snap : null;
    const n = names.length + (more ? more.n : 0);
    if (more) more.el.remove();
    this.snap = { at: now, n, el: this.banner(n > 1 ? `${n} bones broken!` : `${names[0]} broken!`) };
  }
  // points from the edge of the screen to a target that's out of view; pos is null when there's none
  aim(pos, camera) {
    if (!this.aimEl || !this.aimEl.isConnected) {
      if (!pos || !this.el.classList.contains('run-screen')) return;
      this.aimEl = document.createElement('div'); this.aimEl.className = 'aim'; this.aimEl.hidden = true; this.aimEl.innerHTML = '<i></i>'; this.el.appendChild(this.aimEl);
    }
    if (!pos) { this.aimEl.hidden = true; return; }
    const w = window.innerWidth, h = window.innerHeight, v = AIM.set(...pos).project(camera), s = v.z > 1 ? -1 : 1, x = v.x * s, y = v.y * s;
    if (s > 0 && Math.abs(x) < 0.96 && Math.abs(y) < 0.92) { this.aimEl.hidden = true; return; }
    this.aimEl.hidden = false;
    const mx = 1 - 72 / w, my = 1 - Math.min(0.5, 280 / h), k = 1 / Math.max(Math.abs(x) / mx, Math.abs(y) / my, 1e-6);
    this.aimEl.style.transform = `translate(${(x * k + 1) / 2 * w}px, ${(1 - y * k) / 2 * h}px) rotate(${Math.atan2(x * w, y * h)}rad)`;
  }
  banner(text, cls = '') {
    const b = $('.banners', this.el) || this.el;
    const el = document.createElement('div'); el.className = 'banner ' + cls; el.textContent = text;
    b.appendChild(el); setTimeout(() => el.remove(), 2200);
    return el;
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
    const stamp = r.daily ? (r.daily.won ? (r.daily.friend ? 'You win' : 'Daily beaten') : r.daily.friend && r.total === r.daily.target ? 'Dead heat' : `Needs ${fmt(r.daily.target + (r.daily.friend ? 1 : 0))}`) : r.medal >= 0 ? `${MEDALS[r.medal][0]} medal` : r.record ? 'New record' : r.total < 100 ? 'Barely hurt' : r.bones >= 4 ? 'Write-off' : 'Paid';
    r.stamp = stamp;
    // everything the run earned, and where it came from
    const sum = (l, k) => l.reduce((n, x) => n + x[k], 0), tr = sum(r.tricks, 'coins'), go = sum(r.goals, 'pay'), paid = r.coins + tr + go;
    const times = [r.mapPay > 1 ? `×${r.mapPay} map` : '', r.mult > 1 ? `×${r.mult} insurance` : '', r.plated > 1 ? `×${r.plated} gold` : ''].filter(Boolean).join(', ');
    const split = [`${fmt(r.coins)} damage${times ? ` (${times})` : ''}`, tr ? `${fmt(tr)} tricks` : '', go ? `${fmt(go)} goals` : ''].filter(Boolean).join(' + ');
    const the = (name) => (/^(Rush|Quarry|Baggage|Quality)/.test(name) ? '' : 'the ') + name, where = the(r.map);
    r.cause = r.ride === 'Human Cannon' ? `Was fired out of a cannon at ${where}` : `Took ${/^[aeiou]/i.test(r.ride) ? 'an' : 'a'} ${r.ride.toLowerCase()} to ${where} at ${r.kmh} km/h`;
    this.set(`
      <div class="board"><i class="clip"></i><div class="results sheet pink">
        <div class="half"><div class="shead"><h2>Damage claim</h2><span class="stamp ${/Barely|Needs|Dead/.test(stamp) ? 'blue' : ''}">${esc(stamp)}</span></div>
        <p class="cause"><span>Cause of accident</span><b>${esc(r.cause)}</b></p>
        <div class="total"><b>${fmt(r.total)}</b><span>total damage</span></div>
        <div class="injuries">${bodySvg(dmg, broken)}
          <div class="parts">${r.parts.map((p) => `<div class="part ${p.broken ? 'broken' : ''}"><span>${esc(p.name)}</span><i>${p.broken ? 'broken' : ''}</i><b>${fmt(p.dmg)}</b><u><s style="width:${Math.min(100, p.dmg / Math.max(900, ...r.parts.map((q) => q.dmg)) * 100).toFixed(0)}%;background:${hurt(Math.max(p.dmg, 300))}"></s></u></div>`).join('')}</div>
        </div>${r.licence ? this.licenceStrip(r.licence) : ''}</div>
        <div class="half"><div class="proof">${r.photo ? `<button class="photo" data-a="replay" aria-label="Replay"><span>Exhibit A</span></button>` : ''}<div class="told"><div class="facts"><span>Biggest hit <b>${fmt(r.best)}</b></span>${r.daily ? '' : `<span>Map best <b>${fmt(Math.max(r.total, r.prevBest))}</b></span>`}${r.tricks.length ? `<span>${r.tricks.length > 1 ? `${r.tricks.length} tricks` : esc(r.tricks[0].name)} <b>+${fmt(r.tricks.reduce((a, t) => a + t.coins, 0))}</b></span>` : ''}</div>
        ${r.photo ? '<button class="link" data-a="keep">Save this claim</button>' : ''}</div></div>
        ${r.near ? `<p class="near"><span>${r.near.k > 0.8 ? 'So close' : 'Next goal'}</span><b>${esc(r.near.text)}</b><i>got ${r.near.got}</i><u><s style="width:${Math.min(100, r.near.k * 100).toFixed(0)}%"></s></u></p>` : ''}
        ${r.goals.length ? `<div class="newgoals">${topRewards(r.goals).map((g) => `<div class="goal done">${g.medal >= 0 ? `<i class="medal has" style="--c:${MEDALS[g.medal][1]}"></i>` : '<i class="tick"></i>'}${esc(g.text)} <b>${COIN}+${fmt(g.pay)}</b></div>`).join('')}</div>` : ''}
        <div class="payout"><div class="earn"><span>Payout</span><b>${COIN}<u class="${paid > 99999 ? 'long' : ''}">${fmt(paid)}</u></b>${split ? `<small>${split}</small>` : ''}</div>
          <div class="sign"><b class="${broken.armR ? 'x' : ''}">${broken.armR ? 'X' : 'Buckle'}</b><span>Signature</span></div></div>
        <div class="btns"><button class="btn big go" data-a="retry">${IC.again}Again <kbd>R</kbd></button>${r.replay ? `<button class="btn" data-a="replay">${IC.replay}Replay</button>` : ''}<button class="btn" data-a="setup">${IC.setup}${r.daily && r.daily.friend ? 'Back' : 'Edit setup'}</button>${r.daily && r.daily.friend ? '<button class="btn" data-a="home">My own game</button>' : `<button class="btn" data-a="shop">${IC.shop}Shop</button>`}${this.cbs.canChallenge() && r.total >= 100 && this.cbs.save.stats.runs > 3 ? `<button class="btn" data-a="dare">${IC.dare}<span>Challenge a friend</span></button>` : ''}</div>
        <div class="foot">${r.next ? r.wallet >= r.next.price ? `<button class="link next" data-a="next">You can afford ${esc(the(r.next.name))}</button>` : `<span class="next"><b>${esc(r.next.name)}</b> in ${COIN}${fmt(r.next.price - r.wallet)}</span>` : '<span class="next">You own every map, ride and prop</span>'}${this.wallet()}</div></div>
      </div></div>`, 'screen results-screen');
    // the canvas itself goes on the form: making a picture file of it held everything up for a tenth of a second
    if (r.photo) { r.photo.setAttribute('role', 'img'); r.photo.setAttribute('aria-label', 'Buckle at the moment of the worst hit'); this.el.querySelector('.photo').prepend(r.photo); }
    this.countUp(this.el.querySelector('.earn u'), paid);
    this.bind({ keep: async (b) => { b.textContent = (await this.cbs.keepClaim()) || 'Save this claim'; }, home: () => this.cbs.menu(), dare: async (b) => { const t = await this.cbs.challenge(); if (t) { const w = $('span', b); w.textContent = t; setTimeout(() => { w.textContent = 'Challenge a friend'; }, 2200); } },
      retry: () => this.cbs.retry(), setup: () => this.cbs.setup(), replay: () => this.cbs.replay(), shop: () => this.showShop(r.next && r.wallet >= r.next.price ? r.next.kind : 'vehicles', 'setup'), next: () => this.showShop(r.next.kind, 'setup', r.next.name) });
  }

  // the licence on the claim: this run's damage added on, and the promotion if there was one
  licenceStrip({ was, now, before, damage, up, seen }) {
    const pct = (d) => Math.max(0, Math.min(100, (d - now.from) / (now.to - now.from) * 100)).toFixed(1), fresh = up && !seen;
    return `<div class="lic ${fresh ? 'up' : ''}"><span class="n">${now.n}</span><div><b>${esc(now.name)}</b><u><s style="--a:${seen ? pct(damage) : was.n < now.n ? 0 : pct(before)}%;width:${pct(damage)}%"></s></u>
      <small>${fresh ? `Licence upgraded${up.items.length ? `. Yours to keep: ${esc(up.items.join(', '))}` : `, +${fmt(up.pay)} coins`}` : `${fmt(now.to - damage)} damage to the next licence`}</small></div></div>`;
  }
  countUp(el, n) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t0 = performance.now(), go = () => { const k = Math.max(0, Math.min(1, (performance.now() - t0) / 700)); el.textContent = fmt(Math.round(n * (1 - (1 - k) ** 3))); if (k < 1 && el.isConnected) requestAnimationFrame(go); };
    go();
  }

  // shop: tabs for maps, vehicles, props and upgrades; back returns to where you came from
  // look: the name of something to scroll to and point out
  showShop(tab = 'maps', from = 'menu', look = '') {
    const { save, MAPS, VEHICLES, PROPS, OUTFITS, UPGRADES } = this.cbs;
    const tabs = [['maps', 'Maps'], ['vehicles', 'Rides'], ['props', 'Props'], ['outfits', 'Outfits'], ['upgrades', 'Upgrades']];
    let cards = '';
    if (tab === 'upgrades') {
      cards = Object.entries(UPGRADES).map(([k, u]) => {
        const lv = save.upg[k], maxed = lv >= u.levels.length - 1, price = maxed ? 0 : u.prices[lv + 1];
        return `<div class="card up"><div class="pic ${k}">${upArt(k, u.levels[lv], thumb('prop', PROPS.find((p) => p.id === 'crate')))}</div><div class="ct"><b>${esc(u.name)}</b><small>${esc(u.blurb)}</small>
          <div class="pips">${u.levels.map((_, i) => `<i class="${i <= lv ? 'on' : ''}"></i>`).join('')}</div>
          <small class="now"><b>${u.levels[lv]} ${u.unit}</b>${maxed ? '' : `, next ${u.levels[lv + 1]} ${u.unit}`}</small></div>
          ${maxed ? '<span class="have">Maxed out</span>' : `<button class="btn buy ${save.coins < price ? 'poor' : ''}" data-u="${k}">${COIN}${fmt(price)}</button>`}</div>`;
      }).join('');
    } else {
      const list = { maps: MAPS, vehicles: VEHICLES, props: PROPS.filter((p) => !p.hidden).sort((a, b) => a.price - b.price), outfits: OUTFITS }[tab], kind = tab.slice(0, -1);
      cards = list.map((it) => {
        const own = save.own[tab].includes(it.id);
        const gold = kind === 'vehicle' && own ? this.cbs.goldFor(it) : null;
        const worn = kind === 'outfit' && save.outfit === it.id;
        return `<div class="card ${kind} ${own ? 'got' : ''} ${worn || gold === 0 ? 'worn' : ''} ${it.name === look ? 'look' : ''}"><div class="pic"><img alt="" src="${kind === 'map' ? this.cbs.mapThumb(it) : thumb(kind, it, gold === 0)}">${it.pay > 1 ? `<span class="pays">Pays ×${it.pay}</span>` : ''}${kind === 'map' && own ? medalRow(this.cbs.medals(it.id).have) : ''}</div>
          <div class="ct"><b>${esc(it.name)}</b><small>${esc(it.blurb)}</small></div>
          ${own && kind === 'outfit' && !worn ? `<button class="btn" data-w="${it.id}">Wear</button>` : gold ? `<button class="btn buy plate-it ${save.coins < gold ? 'poor' : ''}" data-gold="${it.id}" title="Gold-plate it: pays 25% more coins"><small>Gold-plate</small>${COIN}${fmt(gold)}</button>` : own ? `<span class="have">${worn ? 'Wearing' : gold === 0 ? 'Solid gold' : 'Owned'}</span>` : it.rank ? `<span class="have need">Licence rank ${it.rank}</span>` : `<button class="btn buy ${save.coins < it.price ? 'poor' : ''}" data-b="${it.id}">${COIN}${fmt(it.price)}</button>`}</div>`;
      }).join('');
    }
    this.set(`
      <div class="shop">
        <div class="shead"><button class="btn sq" data-a="back" aria-label="Back" title="Back">${IC.back}</button><h2>Shop</h2>${this.wallet()}</div>
        <div class="tabs">${tabs.map(([k, n]) => `<button class="tab ${k === tab ? 'sel' : ''}" data-t="${k}">${n}</button>`).join('')}</div>
        <div class="cards">${tab === 'vehicles' && save.rank >= 5 ? `<p class="shopnote">${save.rank < 8 ? 'Reach licence rank 8 and you can gold-plate your rides.' : 'A gold-plated ride pays 25% more coins.'}</p>` : ''}${cards}</div>
      </div>`, 'screen shop-screen');
    this.el.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { this.cbs.audio.click(); this.showShop(b.dataset.t, from); }));
    this.el.querySelectorAll('[data-b]').forEach((b) => (b.onclick = () => { if (this.cbs.buy(tab, b.dataset.b)) { if (tab === 'outfits') this.cbs.wear(b.dataset.b); this.showShop(tab, from); } else this.nope(b); }));
    this.el.querySelectorAll('[data-gold]').forEach((b) => (b.onclick = () => { if (this.cbs.goldPlate(b.dataset.gold)) { const y = $('.cards', this.el).scrollTop; this.showShop(tab, from); $('.cards', this.el).scrollTop = y; } else this.nope(b); }));
    this.el.querySelectorAll('[data-w]').forEach((b) => (b.onclick = () => { this.cbs.audio.click(); this.cbs.wear(b.dataset.w); this.showShop(tab, from); }));
    this.el.querySelectorAll('[data-u]').forEach((b) => (b.onclick = () => { if (this.cbs.buyUpgrade(b.dataset.u)) this.showShop(tab, from); else this.nope(b); }));
    this.el.querySelector('.card.look')?.scrollIntoView({ block: 'center' });
    this.bind({ back: () => (from === 'setup' ? this.cbs.setup() : this.showMenu()) });
  }
  nope(b) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }

  showStats() {
    const { save } = this.cbs, s = save.stats, c = career(save), L = this.cbs.licence();
    const rows = [['crashes', s.runs], ['total damage', s.damage], ['coins earned', s.coins]];
    const miles = MILESTONES.map((m) => {
      const k = save.miles[m.id] || 0, full = k >= m.steps.length, to = m.steps[Math.min(k, m.steps.length - 1)], got = Math.min(c[m.id], to);
      return `<div class="mile ${full ? 'full' : ''}"><i class="ring" style="--k:${full ? 100 : Math.round(got / to * 100)}"><b>${k}</b><span>of ${m.steps.length}</span></i><div><b>${esc(m.name)}</b><small>${full ? `${fmt(c[m.id])} ${m.text}` : `${fmt(c[m.id])} of ${fmt(to)} ${m.text}`}</small>${full ? '' : `<em>${COIN}${fmt(m.pays[k])}</em>`}</div></div>`;
    }).join('');
    this.set(`<div class="board"><i class="clip"></i><div class="stats sheet gold"><div class="shead"><button class="btn sq" data-a="back" aria-label="Back" title="Back">${IC.back}</button><h2>Claims history</h2></div>
      <div class="licence"><img alt="Buckle" src="${thumb('outfit', this.cbs.OUTFITS.find((o) => o.id === save.outfit))}"><div><span class="lt">Driving licence</span><b>${esc(L.name)}</b><u><s style="width:${((L.damage - L.from) / (L.to - L.from) * 100).toFixed(1)}%"></s></u>
        <small>${fmt(L.to - L.damage)} damage to rank ${L.n + 1}: ${COIN}${fmt(L.prize.pay)}${L.prize.outfit ? ` and the ${esc(L.prize.outfit.name)} outfit` : L.prize.gift ? ' and a free prop' : ''}</small></div><i class="n">${L.n}</i></div>
      <div class="career">${rows.map(([k, v]) => `<div class="srow">${odometer(v, 5)}<span>${k}</span></div>`).join('')}</div>
      <div class="miles">${miles}</div>
      <div class="loghead"><h3>Incident log</h3><span>${save.log.length} of ${INCIDENTS.length}</span></div>
      <div class="log">${INCIDENTS.map((q) => save.log.includes(q.id) ? `<div class="goal done"><i class="tick on"></i>${esc(q.text)}</div>`
        : `<details name="incident"${q === INCIDENTS.find((x) => !save.log.includes(x.id)) ? ' open' : ''}><summary class="goal"><i class="tick"></i>${esc(q.text)}<b>${COIN}${fmt(q.pay)}</b></summary><p>${esc(q.how)}</p></details>`).join('')}</div></div></div>`, 'screen stats-screen');
    this.bind({ back: () => this.showMenu() });
  }

  // bring the ringed ride and prop into view in their rows
  showPicked() { for (const e of this.el.querySelectorAll('.item.sel')) { const row = e.parentElement; row.scrollLeft = e.offsetLeft - row.offsetLeft - (row.clientWidth - e.offsetWidth) / 2; } }
  bind(map) {
    this.el.querySelectorAll('[data-a]').forEach((b) => { const f = map[b.dataset.a]; if (f) b.onclick = () => { this.cbs.audio.unlock(); this.cbs.audio.click(); f(b); }; });
  }
}
