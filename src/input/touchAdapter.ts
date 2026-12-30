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
  dodgePressed: boolean;
  lockOnPressed: boolean;
  interactPressed: boolean;
  menuPressed: boolean;
  fullscreenPressed: boolean;
}

export class TouchAdapter {
  private root: HTMLElement;
  private knob: HTMLElement;
  private joyTouchId: number | null = null;
  private joyOrigin = { x: 0, y: 0 };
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
      <div class="touch-joystick-zone" id="touch-joy">
        <div class="touch-joystick-knob" id="touch-knob"></div>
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

    const joyZone = this.root.querySelector('#touch-joy') as HTMLElement;
    this.knob = this.root.querySelector('#touch-knob') as HTMLElement;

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

    // Virtual Left Thumbstick
    joyZone.addEventListener(
      'touchstart',
      (e) => {
        e.preventDefault();
        onActivity();
        const t = e.changedTouches[0];
        if (!t) return;
        this.joyTouchId = t.identifier;
        const rect = joyZone.getBoundingClientRect();
        this.joyOrigin = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      },
      { passive: false }
    );

    joyZone.addEventListener(
      'touchmove',
      (e) => {
        e.preventDefault();
        for (const t of Array.from(e.changedTouches)) {
          if (t.identifier === this.joyTouchId) {
            const dx = t.clientX - this.joyOrigin.x;
            const dy = t.clientY - this.joyOrigin.y;
            const maxR = 44;
            const dist = Math.hypot(dx, dy);
            const clamped = Math.min(dist, maxR);
            const ang = Math.atan2(dy, dx);
            const kx = Math.cos(ang) * clamped;
            const ky = Math.sin(ang) * clamped;
            this.knob.style.transform = `translate(${kx}px, ${ky}px)`;
            this.moveX = kx / maxR;
            this.moveY = ky / maxR;
          }
        }
      },
      { passive: false }
    );

    const endJoy = (e: TouchEvent) => {
      for (const t of Array.from(e.changedTouches)) {
        if (t.identifier === this.joyTouchId) {
          this.joyTouchId = null;
          this.moveX = 0;
          this.moveY = 0;
          this.knob.style.transform = 'translate(0px, 0px)';
        }
      }
    };
    joyZone.addEventListener('touchend', endJoy, { passive: false });
    joyZone.addEventListener('touchcancel', endJoy, { passive: false });

    // Right-side Canvas Drag for Camera Orbit (no double-tap zoom!)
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
            this.lookDeltaX += (t.clientX - this.lookLast.x) * 0.14;
            this.lookDeltaY += (t.clientY - this.lookLast.y) * 0.1;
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
