// CrazyGames SDK v3 wrapper. Every call is safe without the SDK (offline, blocked, or any other
// host): the game then runs as a plain web page with localStorage saves and no ads.
// Docs: https://docs.crazygames.com/sdk/intro/

const sdk = () => window.CrazyGames && window.CrazyGames.SDK;

// Anywhere else the SDK only finds out it isn't wanted, and takes about seven seconds over it with the player
// watching the loading screen. CrazyGames always runs games in a frame; localhost is its test mode.
function onCrazyGames() {
  let framed = true;
  try { framed = window.top !== window; } catch { /* another site's frame */ }
  return framed || /(^|\.)crazygames\./.test(location.hostname) || ['localhost', '127.0.0.1'].includes(location.hostname);
}

export const platform = {
  env: 'none',      // 'crazygames' | 'local' (localhost) | 'disabled' | 'none' (SDK script missing)
  live: false,      // SDK usable
  muted: false,     // CrazyGames "mute audio" setting; must win over any in-game audio toggle
  device: null,     // 'desktop' | 'tablet' | 'mobile' from the SDK, null when unknown
  playing: false,
  adShowing: false,
  onMute: null,     // (muted) => void

  async init() {
    const s = sdk();
    if (!s || !onCrazyGames()) return;
    try {
      // it has been known never to answer: play without it then
      await Promise.race([s.init(), new Promise((_, no) => setTimeout(() => no(new Error('no answer in 10 s')), 10000))]);
      this.env = s.environment;
      this.live = this.env === 'crazygames' || this.env === 'local';
    } catch (e) {
      console.warn('[platform] SDK init failed', e);
      return;
    }
    if (!this.live) return;
    this.call((s) => {
      this.muted = !!s.game.settings.muteAudio;
      s.game.addSettingsChangeListener((next) => { this.muted = !!next.muteAudio; this.onMute?.(this.muted); });
    });
    this.call((s) => { this.device = s.user.systemInfo.device.type; });
  },

  call(fn) {
    if (!this.live) return undefined;
    try { return fn(sdk()); } catch (e) { console.warn('[platform]', e); return undefined; }
  },

  loadingStart() { this.call((s) => s.game.loadingStart()); },
  loadingStop() { this.call((s) => s.game.loadingStop()); },
  // riding starts or resumes / stops for menus, pause, crash, results (never for focus loss)
  gameplayStart() { if (this.playing) return; this.playing = true; this.call((s) => s.game.gameplayStart()); },
  gameplayStop() { if (!this.playing) return; this.playing = false; this.call((s) => s.game.gameplayStop()); },
  // only for rare, special moments
  happytime() { this.call((s) => s.game.happytime()); },

  // A midgame ad at a natural break (after a crash, between runs). `done` always runs exactly once,
  // whether the ad played, failed, was on cooldown, or there is no SDK at all.
  midgame(done) {
    let called = false;
    const finish = () => { if (called) return; called = true; this.adShowing = false; this.onMute?.(this.muted); done(); };
    if (!this.live) { finish(); return; }
    this.adShowing = true;
    const ok = this.call((s) => {
      s.ad.requestAd('midgame', {
        adStarted: () => { this.onMute?.(true); },
        adFinished: finish,
        adError: finish,
      });
      return true;
    });
    if (!ok) finish();
  },

  // Saves go through the SDK data module (synced to the player's CrazyGames account),
  // falling back to localStorage when it is unavailable.
  load(key) {
    let v = this.call((s) => s.data.getItem(key));
    if (v == null) { try { v = localStorage.getItem(key); } catch { v = null; } }
    return v;
  },
  store(key, value) {
    this.call((s) => s.data.setItem(key, value));
    // always keep a local copy too, so a save survives the SDK being unavailable next time
    try { localStorage.setItem(key, value); } catch { /* storage full or blocked */ }
  },
};
