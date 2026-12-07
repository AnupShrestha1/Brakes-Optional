// Thin wrapper around PokiSDK v2. Every call is safe when the SDK is missing or blocked.
// Docs: https://sdk.poki.com/html5
import { Audio } from './audio.js';

const P = () => window.PokiSDK;
let ready = false;
let inGameplay = false;
let adPlaying = false;

export const SDK = {
  async init() {
    if (!P()) { console.warn('[sdk] PokiSDK not loaded; ads disabled'); return; }
    try {
      await P().init();
      ready = true;
    } catch (e) {
      // Ad blocker: the game must keep working, just without ads.
      console.warn('[sdk] init failed, continuing without ads', e);
      ready = false;
    }
    try {
      if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) P().setDebug(true);
    } catch (e) { /* ignore */ }
  },

  loadingFinished() { try { P()?.gameLoadingFinished(); } catch (e) { /* ignore */ } },

  gameplayStart() {
    if (inGameplay) return;
    inGameplay = true;
    try { P()?.gameplayStart(); } catch (e) { /* ignore */ }
  },

  gameplayStop() {
    if (!inGameplay) return;
    inGameplay = false;
    try { P()?.gameplayStop(); } catch (e) { /* ignore */ }
  },

  get adsReady() { return ready; },
  get adPlaying() { return adPlaying; },

  // Interstitial at a natural break. Audio is muted while the ad plays.
  async commercialBreak() {
    if (!ready) return;
    this.gameplayStop();
    try {
      await P().commercialBreak(() => { adPlaying = true; Audio.adMute(true); });
    } catch (e) { /* ignore */ }
    adPlaying = false;
    Audio.adMute(false);
  },

  // Rewarded ad; resolves true only if the player watched it fully.
  async rewardedBreak() {
    if (!ready) return false;
    const wasPlaying = inGameplay;
    this.gameplayStop();
    let ok = false;
    try {
      ok = !!(await P().rewardedBreak(() => { adPlaying = true; Audio.adMute(true); }));
    } catch (e) { ok = false; }
    adPlaying = false;
    Audio.adMute(false);
    if (wasPlaying) this.gameplayStart();
    return ok;
  },
};
