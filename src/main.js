// Boot, loop, input and every screen. Poki flow: init -> gameLoadingFinished -> gameplayStart/Stop around play.
import { ROUTES, BIKES, COSMETICS, CHAOS, KMH, LINES, CARGO } from './data.js';
import { buildRoad } from './road.js';
import { createRun, update, resolveSave } from './game.js';
import * as Scene from './scene3d.js';
import { drawTrailPreview } from './art.js';
import { Audio } from './audio.js';
import { SDK } from './sdk.js';
import { Save } from './save.js';

const $ = id => document.getElementById(id);
const app = $('app'), canvas = $('game');
let W = 0, H = 0, dpr = 1;

// ---------------------------------------------------------------- local mock of the SDK (only offline on localhost)
if (!window.PokiSDK && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  window.PokiSDK = {
    init: () => Promise.resolve(), setDebug() {}, gameLoadingFinished() {}, gameplayStart() {}, gameplayStop() {},
    commercialBreak: async cb => { cb && cb(); await wait(500); },
    rewardedBreak: async cb => { cb && cb(); await wait(700); return true; },
  };
  console.info('[sdk] using local mock');
}

// ---------------------------------------------------------------- state
const roads = {};
const getRoad = r => roads[r] || (roads[r] = buildRoad(ROUTES[r]));
let mode = 'boot';         // boot | home | menu | play | paused | crash | result
let run = null;
let demo = null;
let adBusy = false;
let pendingTrial = null;   // bike id unlocked for one delivery by a rewarded ad
let sessionDeliveries = 0;
let lastAd = Date.now();
let tutorialT = -1;
let time = 0;

// ---------------------------------------------------------------- input
const keys = new Set();
const pointers = new Map();
let mouseButtons = 0, mouseX = 0;
const GAME_KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Space', 'KeyA', 'KeyD', 'KeyS', 'KeyW'];

addEventListener('keydown', e => {
  Audio.unlock();
  if (GAME_KEYS.includes(e.code)) {
    if (mode === 'play' || mode === 'crash' || e.code !== 'Space' || !(e.target instanceof HTMLButtonElement)) e.preventDefault();
    keys.add(e.code);
  }
  if ((e.code === 'Escape' || e.code === 'KeyP') && mode === 'play') pause();
  if ((e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyR') && mode === 'crash' && $('scrCrash').classList.contains('on')) { e.preventDefault(); retry(); }
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); pointers.clear(); mouseButtons = 0; });
canvas.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('pointerdown', e => {
  Audio.unlock();
  if (e.pointerType === 'mouse') { mouseButtons = e.buttons; mouseX = e.clientX; }
  else { app.classList.add('touch'); pointers.set(e.pointerId, e.clientX); }
  e.preventDefault();
});
canvas.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') { mouseButtons = e.buttons; mouseX = e.clientX; }
  else if (pointers.has(e.pointerId)) pointers.set(e.pointerId, e.clientX);
});
const up = e => { if (e.pointerType === 'mouse') mouseButtons = e.buttons || 0; else pointers.delete(e.pointerId); };
addEventListener('pointerup', up);
addEventListener('pointercancel', up);
document.addEventListener('touchmove', e => e.preventDefault(), { passive: false });

function readInput() {
  let left = keys.has('KeyA') || keys.has('ArrowLeft');
  let right = keys.has('KeyD') || keys.has('ArrowRight');
  let brake = keys.has('KeyS') || keys.has('ArrowDown') || keys.has('Space');
  let pl = false, pr = false;
  for (const x of pointers.values()) (x < W / 2 ? (pl = true) : (pr = true));
  if (mouseButtons & 1) (mouseX < W / 2 ? (pl = true) : (pr = true));
  if (mouseButtons & 2) brake = true;
  if (pl && pr) brake = true;
  else { if (pl) left = true; if (pr) right = true; }
  if (left && right) { brake = true; left = right = false; }
  return { steer: (right ? 1 : 0) - (left ? 1 : 0), brake };
}

// ---------------------------------------------------------------- screens
const screens = ['scrHome', 'scrRoutes', 'scrGarage', 'scrCrash', 'scrResult', 'scrPause'];
function show(id) {
  for (const s of screens) $(s).classList.toggle('on', s === id);
  const playing = id === null || id === 'scrCrash';
  $('hud').classList.toggle('hidden', !(mode === 'play' || mode === 'paused' || mode === 'crash'));
  app.classList.toggle('playing', playing);
  refreshWallet();
  if (id) { const f = $(id).querySelector('.btn-go, .btn'); if (f && !app.classList.contains('touch')) f.focus({ preventScroll: true }); }
}
function refreshWallet() {
  $('walletCoins').textContent = Save.d.coins;
  $('walletStars').textContent = Save.totalStars();
  app.classList.toggle('muted', Save.d.muted);
}
let toastTimer = 0;
function toast(msg, ms = 1800) {
  const t = $('toast'); t.textContent = msg; t.classList.remove('hidden');
  t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.add('hidden'), ms);
}
const click = fn => e => { Audio.unlock(); Audio.click(); fn(e); };

function nextDelivery() {
  const total = Save.totalStars();
  // first unfinished delivery on the highest open route, else the weakest one there
  for (let r = ROUTES.length - 1; r >= 0; r--) {
    const R = ROUTES[r];
    if (!R.available || total < R.unlock) continue;
    for (let d = 0; d < 6; d++) if (Save.starsFor(r, d) === 0) return { r, d };
    let best = 0;
    for (let d = 1; d < 6; d++) if (Save.starsFor(r, d) < Save.starsFor(r, best)) best = d;
    return { r, d: best };
  }
  return { r: 0, d: 0 };
}

function goHome() {
  SDK.gameplayStop();
  mode = 'home'; run = null; Audio.stopLoops();
  const n = nextDelivery();
  $('homeNext').textContent = `${ROUTES[n.r].name}, delivery ${n.d + 1}`;
  startDemo();
  show('scrHome');
}

function startDemo() {
  if (demo) return;
  demo = createRun({ road: getRoad(0), d: 3, demo: true, bikeId: Save.d.bike, helmet: Save.d.helmet });
}

// ---------------------------------------------------------------- deliveries
function canInterstitial() {
  if (Save.d.sessions === 1 && sessionDeliveries < 2) return false; // none in a new player's first 2 deliveries
  return Date.now() - lastAd >= 180000;                              // at most once every 3 minutes
}

async function startDelivery(r, d, { betweenDeliveries = false } = {}) {
  if (betweenDeliveries && canInterstitial()) {
    adBusy = true;
    await SDK.commercialBreak();
    adBusy = false;
    lastAd = Date.now();
  }
  const first = !Save.d.tutorialDone && r === 0 && d === 0;
  const bikeId = pendingTrial || Save.d.bike;
  run = createRun({
    road: getRoad(r), d, bikeId, helmet: Save.d.helmet, trail: Save.d.trail, adsReady: SDK.adsReady, first, cargo: window.__forceCargo,
    hooks: runHooks,
  });
  run.r = r; run.trial = !!pendingTrial; pendingTrial = null;
  demo = null;
  mode = 'play';
  show(null);
  hideHudBits();
  const ic = $('cargoIcon').getContext('2d'); ic.clearRect(0, 0, 64, 64); ic.drawImage(Scene.preview('cargo', run.cargo.type, 64, 64), 0, 0);
  setCargo(run.cargo.left, run.cargo.total);
  $('timeTarget').textContent = `/ ${fmt(run.del.target)}`;
  const c = CARGO[run.cargo.type];
  toast(`Deliver ${c.pieces > 1 ? c.pieces + ' ' : ''}${c.unit === 'chicken' ? 'a chicken' : c.unit} to ${run.cust.name}`, 2200);
  if (first) { tutorialT = 0; $('tutorial').classList.remove('hidden', 'brake'); }
  else { tutorialT = -1; $('tutorial').classList.add('hidden'); }
  SDK.gameplayStart();
}

function retry() {
  if (!run) return;
  startDelivery(run.r, run.d);
}

function hideHudBits() {
  ['chaosBanner', 'statusChip', 'btnSave', 'cornerSign'].forEach(id => $(id).classList.add('hidden'));
}
function setCargo(left, total) {
  $('cargoCount').textContent = total > 1 ? `${left}/${total}` : left ? '1' : '0';
}

const runHooks = {
  cargo(left, total) {
    setCargo(left, total);
    const c = $('cargoChip'); c.classList.remove('hit'); void c.offsetWidth; c.classList.add('hit');
  },
  savePrompt(on) { $('btnSave').classList.toggle('hidden', !on); },
  chaosWarn(type) {
    $('chaosIcon').textContent = CHAOS[type].icon; $('chaosText').textContent = CHAOS[type].text;
    const b = $('chaosBanner'); b.classList.remove('hidden'); b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
    setTimeout(() => b.classList.add('hidden'), 2600);
  },
  chaosStart() {},
  toast(msg) { toast(msg, 1400); },
  arrive() {},
  crash() {
    mode = 'crash';
    SDK.gameplayStop();
    $('btnSave').classList.add('hidden');
    $('tutorial').classList.add('hidden');
    setCargo(0, run.cargo.total);
    const pay = Math.ceil(run.route.pay * 0.25);   // a crash still pays 25%, so no run is wasted
    Save.addCoins(pay);
    $('crashPay').innerHTML = `<span class="coin"></span>+${pay} for trying`;
  },
  crashUI() { if (mode === 'crash') show('scrCrash'); },
  done(res) {
    SDK.gameplayStop();
    sessionDeliveries++;
    const R = ROUTES[run.r];
    const before = Save.totalStars();
    Save.setStars(run.r, run.d, res.stars);
    Save.addCoins(res.coins + res.tip);
    const after = Save.totalStars();
    const unlocked = ROUTES.find(x => x.unlock > before && x.unlock <= after);
    if (res.stars === 3) Audio.cheer(); else if (res.stars === 0) Audio.door(); else Audio.hmm();
    if (!Save.d.tutorialDone) { Save.d.tutorialDone = true; Save.write(); }
    setTimeout(() => {
      if (!run || run.phase !== 'done') return;
      mode = 'result';
      showResult(res, R);
      if (unlocked) setTimeout(() => toast(unlocked.available ? `${unlocked.name} unlocked!` : `${unlocked.name} is coming in an update`, 2600), 900);
    }, 900);
  },
};

// ---------------------------------------------------------------- result docket
function showResult(res, R) {
  $('resRoute').textContent = `${R.name}, delivery ${run.d + 1}`;
  $('custName').textContent = run.cust.name;
  const lines = LINES[res.stars];
  $('custSay').textContent = `"${lines[Math.floor(Math.random() * lines.length)]}"`;
  const c = CARGO[run.cargo.type];
  $('resCargo').textContent = c.pieces > 1 ? `${res.left} / ${res.total} ${c.unit}` : res.left ? 'One happy chicken' : 'No chicken';
  $('resTime').textContent = `${fmt(res.time)} (target ${fmt(res.target)})`;
  $('resCoins').textContent = `+${res.coins}`;
  $('resTip').textContent = res.tip ? `+${res.tip} tip` : '';
  const stamps = [...$('stamps').children];
  stamps.forEach(s => { s.classList.remove('got'); s.style.setProperty('--rot', `${(Math.random() * 24 - 12).toFixed(0)}deg`); });
  for (let i = 0; i < res.stars; i++) setTimeout(() => { stamps[i].classList.add('got'); Audio.stamp(); }, 350 + i * 300);
  setTimeout(() => Audio.coin(), 400 + res.stars * 300);
  const dbl = $('btnDouble');
  dbl.classList.toggle('hidden', !SDK.adsReady || res.coins + res.tip <= 0);
  dbl.disabled = false;
  dbl.dataset.amount = res.coins + res.tip;
  const nx = nextAfter(run.r, run.d);
  $('btnNext').textContent = nx ? 'Next delivery' : res.stars === 0 ? 'Try again' : 'Routes';
  $('btnResRetry').classList.toggle('hidden', !nx && res.stars === 0);
  show('scrResult');
}
function nextAfter(r, d) {
  if (d < 5 && Save.deliveryOpen(r, d + 1)) return { r, d: d + 1 };
  const nr = r + 1;
  if (d === 5 && ROUTES[nr] && ROUTES[nr].available && Save.totalStars() >= ROUTES[nr].unlock) return { r: nr, d: 0 };
  return null;
}

$('btnDouble').addEventListener('click', click(async () => {
  const b = $('btnDouble'); b.disabled = true;
  adBusy = true;
  const ok = await SDK.rewardedBreak();
  adBusy = false;
  if (ok) { const n = +b.dataset.amount; Save.addCoins(n); $('resCoins').textContent = `+${n * 2}`; Audio.coin(0); Audio.coin(1); refreshWallet(); b.classList.add('hidden'); }
  else b.disabled = false;
}));
$('btnNext').addEventListener('click', click(() => {
  const nx = nextAfter(run.r, run.d);
  if (nx) startDelivery(nx.r, nx.d, { betweenDeliveries: true });
  else if (run.result && run.result.stars === 0) startDelivery(run.r, run.d, { betweenDeliveries: true });
  else openRoutes();
}));
$('btnResRetry').addEventListener('click', click(() => startDelivery(run.r, run.d, { betweenDeliveries: true })));
$('btnResHome').addEventListener('click', click(goHome));

// ---------------------------------------------------------------- crash / pause
$('btnRetry').addEventListener('click', click(retry));
$('btnCrashHome').addEventListener('click', click(goHome));
function pause() {
  if (mode !== 'play') return;
  mode = 'paused'; SDK.gameplayStop(); Audio.stopLoops(); show('scrPause');
}
function resume() {
  if (mode !== 'paused') return;
  mode = 'play'; show(null); SDK.gameplayStart();
}
$('btnPause').addEventListener('click', click(pause));
$('btnResume').addEventListener('click', click(resume));
$('btnRestart').addEventListener('click', click(retry));
$('btnPauseHome').addEventListener('click', click(goHome));
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { pause(); Audio.suspend(); } else Audio.resume();
});

$('btnSave').addEventListener('click', click(async () => {
  if (!run || !run.savePrompt) return;
  run.savePrompt.waiting = true;
  $('btnSave').classList.add('hidden');
  adBusy = true;
  const ok = await SDK.rewardedBreak();
  adBusy = false;
  resolveSave(run, ok);
  if (ok) toast('Cargo saved!', 1200);
}));

$('btnSound').addEventListener('click', click(() => {
  Save.d.muted = !Save.d.muted; Save.write(); Audio.setMuted(Save.d.muted); refreshWallet();
}));

// ---------------------------------------------------------------- home / routes / garage
$('btnRide').addEventListener('click', click(() => { const n = nextDelivery(); startDelivery(n.r, n.d); }));
$('btnRoutes').addEventListener('click', click(openRoutes));
$('btnGarage').addEventListener('click', click(() => openGarage('bikes')));
document.querySelectorAll('[data-back]').forEach(b => b.addEventListener('click', click(goHome)));

function openRoutes() {
  SDK.gameplayStop();
  mode = 'menu'; run = null; startDemo();
  const total = Save.totalStars();
  const list = $('routeList'); list.innerHTML = '';
  const nx = nextDelivery();
  ROUTES.forEach((R, r) => {
    const open = R.available && total >= R.unlock;
    const el = document.createElement('div');
    el.className = 'route' + (open ? '' : ' locked');
    el.style.setProperty('--flag', R.flag);
    el.innerHTML = `<div class="route-top"><h3>${R.name}</h3><span class="route-stars"><span class="star"></span>${Save.routeStars(r)} / 18</span></div><p class="route-feel">${R.feel}</p>`;
    const stops = document.createElement('div'); stops.className = 'stops';
    for (let d = 0; d < 6; d++) {
      const s = Save.starsFor(r, d);
      const b = document.createElement('button');
      const playable = open && Save.deliveryOpen(r, d);
      b.className = 'stop' + (playable ? '' : ' locked') + (nx.r === r && nx.d === d && playable ? ' next' : '');
      b.setAttribute('aria-label', `Delivery ${d + 1}, ${s} stars`);
      b.innerHTML = `<span class="num">${d + 1}</span><span class="stop-stars">${[0, 1, 2].map(i => `<i class="${i < s ? 'got' : ''}"></i>`).join('')}</span>`;
      if (playable) b.addEventListener('click', click(() => startDelivery(r, d)));
      stops.appendChild(b);
    }
    el.appendChild(stops);
    if (!open) {
      const lock = document.createElement('div'); lock.className = 'route-lock';
      lock.innerHTML = R.available ? `<span class="star"></span>Unlocks at ${R.unlock} stars` : `Coming in an update, opens at ${R.unlock} stars`;
      el.appendChild(lock);
    }
    list.appendChild(el);
  });
  show('scrRoutes');
}

let garageTab = 'bikes';
document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', click(() => openGarage(t.dataset.tab))));
function openGarage(tab) {
  garageTab = tab; mode = 'menu'; run = null; startDemo();
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('on', t.dataset.tab === tab));
  const list = $('shopList'); list.innerHTML = '';
  const S = Save.d;
  const items = tab === 'bikes' ? BIKES : COSMETICS.filter(c => c.kind === tab);
  if (tab !== 'bikes') items.unshift({ id: null, kind: tab, name: tab === 'helmets' ? 'Red helmet' : 'No trail', price: 0, quirk: tab === 'helmets' ? 'Safety first.' : 'Keep it simple.' });
  for (const it of items) {
    const el = document.createElement('div');
    const owned = tab === 'bikes' ? S.bikes.includes(it.id) : it.id === null || S.owned.includes(it.id);
    const equipped = tab === 'bikes' ? S.bike === it.id : tab === 'helmets' ? S.helmet === it.id : S.trail === it.id;
    el.className = 'item' + (equipped ? ' equipped' : '');
    const cv = document.createElement('canvas'); cv.width = 240; cv.height = 180;
    const c2 = cv.getContext('2d');
    if (tab === 'bikes') { if (!it.soon) c2.drawImage(Scene.preview('bike', it), 0, 0); else { c2.fillStyle = '#E8F4E0'; c2.fillRect(0, 0, 240, 180); c2.fillStyle = '#B8A88E'; c2.font = '900 64px Trebuchet MS'; c2.textAlign = 'center'; c2.fillText('?', 120, 115); } }
    else if (tab === 'helmets') c2.drawImage(Scene.preview('helmet', it.id), 0, 0);
    else if (it.id) drawTrailPreview(c2, 240, 180, it.id); else { c2.fillStyle = '#837A82'; c2.fillRect(0, 0, 240, 180); }
    el.appendChild(cv);
    el.insertAdjacentHTML('beforeend', `<h4>${it.name}</h4><p>${it.quirk}</p>`);
    if (it.soon) el.insertAdjacentHTML('beforeend', '<span class="soon">Coming soon</span>');
    else if (equipped) el.insertAdjacentHTML('beforeend', '<span class="tag">Riding with it</span>');
    else if (owned) {
      const b = mkBtn('Use', 'btn btn-plain', () => {
        if (tab === 'bikes') S.bike = it.id; else if (tab === 'helmets') S.helmet = it.id; else S.trail = it.id;
        Save.write(); openGarage(tab);
      });
      el.appendChild(b);
    } else {
      const b = mkBtn(`<span class="coin"></span>${it.price}`, 'btn btn-buy', () => {
        if (S.coins < it.price) { toast(`You need ${it.price - S.coins} more coins`); return; }
        S.coins -= it.price;
        if (tab === 'bikes') { S.bikes.push(it.id); S.bike = it.id; } else { S.owned.push(it.id); if (tab === 'helmets') S.helmet = it.id; else S.trail = it.id; }
        Save.write(); Audio.buy(); toast(`${it.name} is yours!`); openGarage(tab); refreshWallet();
      });
      if (S.coins < it.price) b.classList.add('btn-plain'), b.classList.remove('btn-buy');
      el.appendChild(b);
      if (tab === 'bikes' && SDK.adsReady) {
        el.appendChild(mkBtn('<span class="tv"></span>Try once', 'btn btn-ad', async () => {
          adBusy = true;
          const ok = await SDK.rewardedBreak();
          adBusy = false;
          if (ok) { pendingTrial = it.id; const n = nextDelivery(); startDelivery(n.r, n.d); }
        }));
      }
    }
    list.appendChild(el);
  }
  show('scrGarage');
}
function mkBtn(html, cls, fn) { const b = document.createElement('button'); b.className = cls; b.innerHTML = html; b.addEventListener('click', click(fn)); return b; }

// ---------------------------------------------------------------- HUD
const fmt = s => { s = Math.max(0, s); const m = Math.floor(s / 60); const r = Math.floor(s % 60); return `${m}:${String(r).padStart(2, '0')}`; };
function updateHud() {
  if (!run) return;
  const b = run.bike, del = run.del;
  const prog = Math.max(0, Math.min(1, (b.s - del.s0) / (del.s1 - del.s0)));
  $('tripFill').style.width = `${prog * 100}%`;
  $('tripBike').style.left = `${prog * 100}%`;
  const tt = run.phase === 'ride' ? run.t : run.arriveT || run.t;
  $('timeNow').textContent = fmt(tt);
  $('timeNow').parentElement.classList.toggle('late', tt > del.target);
  const w = run.wobble;
  $('wobbleFill').style.width = `${w}%`;
  const wb = $('wobble'); wb.classList.toggle('warn', w > 45 && w <= 75); wb.classList.toggle('danger', w > 75);
  $('speedNum').textContent = Math.round(b.v * KMH);
  // the next corner that needs braking
  const cs = $('cornerSign');
  const c = run.phase === 'ride' && run.road.corners.find(c => c.s1 > b.s && c.s0 - b.s < Math.max(240, b.v * 2.2) && c.vsafe < run.route.top * 0.97);
  if (c) { cs.classList.remove('hidden'); $('cornerSpeed').textContent = Math.round(c.vsafe * KMH / 5) * 5; cs.classList.toggle('fast', b.v > c.vsafe * 1.03); }
  else cs.classList.add('hidden');
  const st = $('statusChip');
  let msg = '';
  if (run.brakeFail > 0) msg = `Brakes out ${run.brakeFail.toFixed(1)}`;
  else if (run.monkey) msg = 'Brake to shake off the monkey!';
  else if (run.tailwind > 0) msg = 'Tailwind!';
  else if (run.chicken && run.chicken.state !== 'flap' && run.phase === 'ride') msg = 'Catch the chicken!';
  else if (run.trial && run.t < 3) msg = 'Trial ride';
  st.textContent = msg; st.classList.toggle('hidden', !msg || run.phase !== 'ride');

  if (tutorialT >= 0) {
    tutorialT += 1 / 60;
    if (tutorialT > 5) $('tutorial').classList.add('brake');
    if (tutorialT > 10 || run.phase !== 'ride') { $('tutorial').classList.add('hidden'); tutorialT = -1; }
  }
}

// ---------------------------------------------------------------- loop
function resize() {
  W = window.innerWidth; H = window.innerHeight;
  Scene.resize(W, H);
}
addEventListener('resize', resize);

let last = performance.now();
let botInput = null; // debug: scripted input for automated playtests
function frame(now) {
  const realDt = Math.min(0.05, (now - last) / 1000);
  last = now;
  step(realDt);
  requestAnimationFrame(frame);
}
function step(realDt) {
  time += realDt;
  if (!adBusy) {
    if (run && (mode === 'play' || mode === 'crash' || mode === 'result')) {
      const dt = realDt * run.timeScale;
      update(run, dt, mode === 'play' ? (botInput ? botInput(run) : readInput()) : { steer: 0, brake: false }, realDt);
      Scene.draw(run, time, realDt);
      if (mode === 'play' || mode === 'crash') updateHud();
    } else if (run && mode === 'paused') {
      Scene.draw(run, time, 0);
    } else if (demo) {
      update(demo, realDt, { steer: 0, brake: false }, realDt);
      Scene.draw(demo, time, realDt);
    }
  }
}

// ---------------------------------------------------------------- boot
async function boot() {
  Scene.initRenderer(canvas);
  resize();
  Save.load();
  Audio.setMuted(Save.d.muted);
  refreshWallet();
  await SDK.init();
  Scene.prepareWorld(getRoad(0));
  SDK.loadingFinished();
  // build the next route's world while the player is busy with the first
  setTimeout(() => { try { Scene.prepareWorld(getRoad(1)); } catch (e) { console.warn(e); } }, 4000);
  requestAnimationFrame(frame);
  // New players go straight into the first delivery: no menu wall.
  if (!Save.d.tutorialDone) startDelivery(0, 0);
  else goHome();
  // debug handle for automated playtests: __bo.sim(seconds, bot) steps the game at 60 fps without needing the tab visible
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__bo = {
    get run() { return run; }, get mode() { return mode; }, Save, startDelivery, getRoad,
    sim(seconds, bot) { botInput = bot || null; const n = Math.round(seconds * 60); for (let i = 0; i < n; i++) step(1 / 60); botInput = null; },
    resume() { mode = 'play'; show(null); },
    Scene,
  };
}
boot();
