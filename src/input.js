// Keyboard (WASD + arrows), touch (thumbs steer mid-left/mid-right, index fingers brake/pedal in the top corners)
// and gamepads (left stick or d-pad steers, right trigger or A pedals, left trigger or B brakes, Start pauses;
// in menus the d-pad moves between buttons, A presses, B goes back).

export class Input {
  constructor() {
    this.keys = new Set();
    this.touch = { left: false, right: false, brake: false, pedal: false };
    this.override = null; // test bot
    this.pad = { steer: 0, pedal: false, brake: false };
    this.padPrev = {};
    this.onPause = null;
    this.onRetry = null; // R / gamepad Y: restart the stretch you're on
    addEventListener('keydown', (e) => {
      if (e.code === 'Escape' || e.code === 'KeyP') { this.onPause?.(); return; }
      if (e.code === 'KeyR' && !e.repeat) { this.onRetry?.(); return; }
      this.keys.add(e.code);
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    // inside the CrazyGames page: no page scrolling from the wheel, no right-click menu over the game
    addEventListener('wheel', (e) => e.preventDefault(), { passive: false });
    document.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  bindTouch(root) {
    root.querySelectorAll('[data-touch]').forEach((el) => {
      const k = el.dataset.touch;
      const on = (e) => { e.preventDefault(); this.touch[k] = true; el.classList.add('down'); };
      const off = (e) => { e.preventDefault(); this.touch[k] = false; el.classList.remove('down'); };
      el.addEventListener('pointerdown', on);
      el.addEventListener('pointerup', off);
      el.addEventListener('pointercancel', off);
      el.addEventListener('pointerleave', off);
    });
  }

  read() {
    if (this.override) return this.override();
    const k = this.keys, t = this.touch, p = this.pad;
    const left = k.has('KeyA') || k.has('ArrowLeft') || t.left;
    const right = k.has('KeyD') || k.has('ArrowRight') || t.right;
    const pedal = k.has('KeyW') || k.has('ArrowUp') || t.pedal || p.pedal;
    const brake = k.has('KeyS') || k.has('ArrowDown') || t.brake || p.brake;
    let steer = (right ? 1 : 0) - (left ? 1 : 0);
    if (!steer && p.steer) steer = p.steer;
    return { steer, pedal, brake };
  }

  // read the first connected gamepad; call once a frame. menu = the open menu's element (or null while riding)
  poll(menu) {
    const p = this.pad;
    p.steer = 0; p.pedal = false; p.brake = false;
    const gp = navigator.getGamepads ? [...navigator.getGamepads()].find((g) => g && g.connected) : null;
    if (!gp) return;
    const b = (i) => !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.4));
    const x = gp.axes[0] || 0;
    p.steer = Math.abs(x) > 0.18 ? Math.sign(x) * Math.min(1, (Math.abs(x) - 0.18) / 0.7) : (b(15) ? 1 : 0) - (b(14) ? 1 : 0);
    p.pedal = b(7) || b(0);
    p.brake = b(6) || b(1);
    // buttons that act once per press
    const now = { y: b(3), start: b(9), a: b(0), b: b(1), up: b(12) || (gp.axes[1] || 0) < -0.6, down: b(13) || (gp.axes[1] || 0) > 0.6, left: b(14) || x < -0.6, right: b(15) || x > 0.6 };
    const hit = (k) => now[k] && !this.padPrev[k];
    if (hit('start')) this.onPause?.();
    if (hit('y') && !menu) this.onRetry?.();
    if (menu) {
      const btns = [...menu.querySelectorAll('button:not([disabled])')].filter((e) => e.offsetParent !== null);
      const i = btns.indexOf(document.activeElement);
      const move = hit('down') || hit('right') ? 1 : hit('up') || hit('left') ? -1 : 0;
      if (move && btns.length) btns[(i + move + btns.length) % btns.length].focus();
      else if (hit('a') && i >= 0) btns[i].click();
      else if (hit('b')) menu.querySelector('.back')?.click();
    }
    this.padPrev = now;
  }
}
