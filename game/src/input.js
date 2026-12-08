// Keyboard (WASD + arrows) and touch (thumbs steer mid-left/mid-right, index fingers brake/pedal in the top corners).

export class Input {
  constructor() {
    this.keys = new Set();
    this.touch = { left: false, right: false, brake: false, pedal: false };
    this.override = null; // test bot
    this.onPause = null;
    addEventListener('keydown', (e) => {
      if (e.code === 'Escape' || e.code === 'KeyP') { this.onPause?.(); return; }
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
    const k = this.keys, t = this.touch;
    const left = k.has('KeyA') || k.has('ArrowLeft') || t.left;
    const right = k.has('KeyD') || k.has('ArrowRight') || t.right;
    const pedal = k.has('KeyW') || k.has('ArrowUp') || t.pedal;
    const brake = k.has('KeyS') || k.has('ArrowDown') || t.brake;
    return { steer: (right ? 1 : 0) - (left ? 1 : 0), pedal, brake };
  }
}
