import { ELEMENTS, type ElementId } from '../sim/elements';

export interface TouchPollResult {
  moveX: number;
  moveY: number;
  lookX: number;
  lookY: number;
  queueSlot: [boolean, boolean, boolean, boolean];
  blockHeld: boolean;
  castPressed: boolean;
  clearPressed: boolean;
  jumpPressed: boolean;
  dodgePressed: boolean;
  lockOnPressed: boolean;
  interactPressed: boolean;
  menuPressed: boolean;
  fullscreenPressed: boolean;
}

/**
 * Mobile Touch Adapter with Slide-Friendly 8-Way D-Pad (▲ ▼ ◄ ►) on bottom-left,
 * right-side canvas drag to aim the FPS crosshair, and zero double-tap zoom.
 */
export class TouchAdapter {
  private root: HTMLElement;
  private dpadEl: HTMLElement;
  private dpadTouchId: number | null = null;
  private moveX = 0;
  private moveY = 0;

  private lookTouchId: number | null = null;
  private lookLast = { x: 0, y: 0 };
  private lookDeltaX = 0;
  private lookDeltaY = 0;

  private slotEdges: [boolean, boolean, boolean, boolean] = [false, false, false, false];
  private blockHeld = false;
  private castPressed = false;
  private clearPressed = false;
  private dodgePressed = false;
  private lockOnPressed = false;
  private slotButtons: HTMLButtonElement[] = [];

  constructor(canvas: HTMLCanvasElement, root: HTMLElement, onActivity: () => void) {
    this.root = root;
    this.root.className = 'touch-controls';
    this.root.innerHTML = `
      <div class="touch-dpad" id="touch-dpad" aria-label="Touch D-Pad">
        <div class="dpad-cell dpad-up" data-dir="up">▲</div>
        <div class="dpad-cell dpad-left" data-dir="left">◄</div>
        <div class="dpad-cell dpad-center"></div>
        <div class="dpad-cell dpad-right" data-dir="right">►</div>
        <div class="dpad-cell dpad-down" data-dir="down">▼</div>
      </div>
      <div class="touch-action-cluster">
        <button class="touch-btn" data-action="clear" type="button">CLR</button>
        <button class="touch-btn" data-slot="3" type="button">4</button>
        <button class="touch-btn" data-action="lock" type="button">LOCK</button>
        <button class="touch-btn" data-slot="2" type="button">3</button>
        <button class="touch-btn" data-action="cast" type="button" style="border-color:#fbbf24;color:#fef08a">CAST</button>
        <button class="touch-btn" data-slot="1" type="button">2</button>
        <button class="touch-btn" data-action="block" type="button" style="border-color:#38bdf8">BLK</button>
        <button class="touch-btn" data-slot="0" type="button">1</button>
        <button class="touch-btn" data-action="dodge" type="button">DDG</button>
      </div>
    `;

    this.dpadEl = this.root.querySelector('#touch-dpad') as HTMLElement;

    for (let i = 0; i < 4; i++) {
      const btn = this.root.querySelector(`[data-slot="${i}"]`) as HTMLButtonElement;
      this.slotButtons.push(btn);
      btn.addEventListener(
        'touchstart',
        (e) => {
          e.preventDefault();
          onActivity();
          this.slotEdges[i] = true;
        },
        { passive: false }
      );
    }

    const bindTap = (action: string, cb: () => void) => {
      const btn = this.root.querySelector(`[data-action="${action}"]`) as HTMLButtonElement;
      btn.addEventListener(
        'touchstart',
        (e) => {
          e.preventDefault();
          onActivity();
          cb();
        },
        { passive: false }
      );
    };

    bindTap('cast', () => (this.castPressed = true));
    bindTap('clear', () => (this.clearPressed = true));
    bindTap('dodge', () => (this.dodgePressed = true));
    bindTap('lock', () => (this.lockOnPressed = true));

    const blockBtn = this.root.querySelector('[data-action="block"]') as HTMLButtonElement;
    blockBtn.addEventListener(
      'touchstart',
      (e) => {
        e.preventDefault();
        onActivity();
        this.blockHeld = true;
        blockBtn.classList.add('pressed');
      },
      { passive: false }
    );
    const endBlock = (e: Event) => {
      e.preventDefault();
      this.blockHeld = false;
      blockBtn.classList.remove('pressed');
    };
    blockBtn.addEventListener('touchend', endBlock, { passive: false });
    blockBtn.addEventListener('touchcancel', endBlock, { passive: false });

    // Slide-Friendly 8-Way Touch D-Pad
    const updateDpadFromTouch = (clientX: number, clientY: number) => {
      const rect = this.dpadEl.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = clientX - cx;
      const dy = clientY - cy;
      const dead = rect.width * 0.14;

      this.moveX = Math.abs(dx) > dead ? Math.sign(dx) : 0;
      this.moveY = Math.abs(dy) > dead ? Math.sign(dy) : 0;
      this.updateDpadHighlights();
    };

    this.dpadEl.addEventListener(
      'touchstart',
      (e) => {
        e.preventDefault();
        onActivity();
        const t = e.changedTouches[0];
        if (!t) return;
        this.dpadTouchId = t.identifier;
        updateDpadFromTouch(t.clientX, t.clientY);
      },
      { passive: false }
    );

    this.dpadEl.addEventListener(
      'touchmove',
      (e) => {
        e.preventDefault();
        for (const t of Array.from(e.changedTouches)) {
          if (t.identifier === this.dpadTouchId) {
            updateDpadFromTouch(t.clientX, t.clientY);
          }
        }
      },
      { passive: false }
    );

    const endDpad = (e: TouchEvent) => {
      for (const t of Array.from(e.changedTouches)) {
        if (t.identifier === this.dpadTouchId) {
          this.dpadTouchId = null;
          this.moveX = 0;
          this.moveY = 0;
          this.updateDpadHighlights();
        }
      }
    };
    this.dpadEl.addEventListener('touchend', endDpad, { passive: false });
    this.dpadEl.addEventListener('touchcancel', endDpad, { passive: false });

    // Canvas Drag for FPS Crosshair Aim (zero double-tap zoom)
    canvas.addEventListener(
      'touchstart',
      (e) => {
        e.preventDefault();
        onActivity();
        const t = e.changedTouches[0];
        if (!t || this.lookTouchId !== null) return;
        this.lookTouchId = t.identifier;
        this.lookLast = { x: t.clientX, y: t.clientY };
      },
      { passive: false }
    );

    canvas.addEventListener(
      'touchmove',
      (e) => {
        e.preventDefault();
        for (const t of Array.from(e.changedTouches)) {
          if (t.identifier === this.lookTouchId) {
            this.lookDeltaX += (t.clientX - this.lookLast.x) * 1.4;
            this.lookDeltaY += (t.clientY - this.lookLast.y) * 1.1;
            this.lookLast = { x: t.clientX, y: t.clientY };
          }
        }
      },
      { passive: false }
    );

    const endLook = (e: TouchEvent) => {
      for (const t of Array.from(e.changedTouches)) {
        if (t.identifier === this.lookTouchId) {
          this.lookTouchId = null;
        }
      }
    };
    canvas.addEventListener('touchend', endLook, { passive: false });
    canvas.addEventListener('touchcancel', endLook, { passive: false });
  }

  private updateDpadHighlights(): void {
    this.dpadEl.querySelector('[data-dir="up"]')?.classList.toggle('active', this.moveY < 0);
    this.dpadEl.querySelector('[data-dir="down"]')?.classList.toggle('active', this.moveY > 0);
    this.dpadEl.querySelector('[data-dir="left"]')?.classList.toggle('active', this.moveX < 0);
    this.dpadEl.querySelector('[data-dir="right"]')?.classList.toggle('active', this.moveX > 0);
  }

  setVisible(visible: boolean): void {
    this.root.classList.toggle('active', visible);
  }

  updateLoadoutLabels(loadout: [ElementId, ElementId, ElementId, ElementId]): void {
    loadout.forEach((el, idx) => {
      const btn = this.slotButtons[idx];
      if (!btn) return;
      const def = ELEMENTS[el];
      btn.textContent = def.shortLabel;
      btn.style.borderColor = def.color;
    });
  }

  poll(): TouchPollResult {
    const res: TouchPollResult = {
      moveX: this.moveX,
      moveY: this.moveY,
      lookX: this.lookDeltaX,
      lookY: this.lookDeltaY,
      queueSlot: [...this.slotEdges] as [boolean, boolean, boolean, boolean],
      blockHeld: this.blockHeld,
      castPressed: this.castPressed,
      clearPressed: this.clearPressed,
      jumpPressed: false,
      dodgePressed: this.dodgePressed,
      lockOnPressed: this.lockOnPressed,
      interactPressed: false,
      menuPressed: false,
      fullscreenPressed: false,
    };

    this.lookDeltaX = 0;
    this.lookDeltaY = 0;
    this.slotEdges = [false, false, false, false];
    this.castPressed = false;
    this.clearPressed = false;
    this.dodgePressed = false;
    this.lockOnPressed = false;
    return res;
  }
}
