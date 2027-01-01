export interface KbMousePollResult {
  moveX: number;
  moveY: number;
  lookX: number;
  lookY: number;
  /** True when lookX/lookY are direct mouse pixel deltas (frame-rate independent) */
  isDirectMouseLook: boolean;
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
  navX: number;
  navY: number;
  confirmPressed: boolean;
  cancelPressed: boolean;
  tabLeftPressed: boolean;
  tabRightPressed: boolean;
}

/**
 * FPS-Style Keyboard + Mouse Adapter:
 * - Click canvas to enter Pointer Lock (moving mouse immediately aims crosshair).
 * - Movement: WASD, Arrow Keys (Up/Down/Left/Right), AND Numpad 8/4/2/6.
 * - Spells: Top-row 1/2/3/4.
 * - Combat: Left Click = Cast, Right Click or Shift = Block/Parry, Space = Jump,
 *   Left Ctrl / C / Double-Tap WASD = Dodge, Q / Middle Click = Clear Bar,
 *   E = Interact, Tab = Lock-On, G = Grimoire/Menu.
 * - Esc cleanly releases Pointer Lock (or closes modal if open).
 */
export class KeyboardMouseAdapter {
  private canvas: HTMLCanvasElement;
  private keysDown = new Set<string>();
  private edgeQueue = new Set<string>();
  private mouseRightHeld = false;
  private mouseLeftPressed = false;
  private mouseMiddlePressed = false;
  private lookDeltaX = 0;
  private lookDeltaY = 0;
  private modalOpen = false;
  private lastMoveTapTime = new Map<string, number>();
  private doubleTapDodgeQueued = false;

  constructor(canvas: HTMLCanvasElement, onActivity: () => void) {
    this.canvas = canvas;

    window.addEventListener('keydown', (e) => {
      if ((e.target as HTMLElement)?.tagName === 'TEXTAREA' || (e.target as HTMLElement)?.tagName === 'INPUT') {
        return;
      }
      onActivity();
      if (!this.keysDown.has(e.code)) {
        this.edgeQueue.add(e.code);
        if (
          !this.modalOpen &&
          ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)
        ) {
          const now = performance.now();
          const prev = this.lastMoveTapTime.get(e.code) ?? 0;
          if (now - prev > 30 && now - prev <= 260) {
            this.doubleTapDodgeQueued = true;
            this.lastMoveTapTime.delete(e.code);
          } else {
            this.lastMoveTapTime.set(e.code, now);
          }
        }
      }
      this.keysDown.add(e.code);
      if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keysDown.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keysDown.clear();
      this.mouseRightHeld = false;
    });

    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') return;
      onActivity();

      // Request Pointer Lock on canvas click when modal is closed
      if (!this.modalOpen && document.pointerLockElement !== canvas) {
        if (canvas.requestPointerLock) {
          try {
            canvas.requestPointerLock();
          } catch {
            // Fallback gracefully if browser blocks pointer lock
          }
        }
        // First click locks the cursor without accidentally firing a spell
        if (e.button === 0) return;
      }

      if (e.button === 0) {
        this.mouseLeftPressed = true;
      } else if (e.button === 2) {
        this.mouseRightHeld = true;
      } else if (e.button === 1) {
        e.preventDefault();
        this.mouseMiddlePressed = true;
      }
    });

    window.addEventListener('pointerup', (e) => {
      if (e.pointerType === 'touch') return;
      if (e.button === 2) {
        this.mouseRightHeld = false;
      }
    });

    window.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement === canvas) {
        this.lookDeltaX += e.movementX;
        this.lookDeltaY += e.movementY;
      }
    });
  }

  setModalOpen(open: boolean): void {
    this.modalOpen = open;
    if (open && document.pointerLockElement === this.canvas) {
      document.exitPointerLock?.();
    }
  }

  isPointerLocked(): boolean {
    return document.pointerLockElement === this.canvas;
  }

  private consume(code: string): boolean {
    if (this.edgeQueue.has(code)) {
      this.edgeQueue.delete(code);
      return true;
    }
    return false;
  }

  private anyDown(codes: string[]): boolean {
    return codes.some((c) => this.keysDown.has(c));
  }

  poll(): KbMousePollResult {
    // WASD + Arrow Keys + Numpad 8/4/2/6
    const right = this.anyDown(['KeyD', 'ArrowRight', 'Numpad6']) ? 1 : 0;
    const left = this.anyDown(['KeyA', 'ArrowLeft', 'Numpad4']) ? 1 : 0;
    const back = this.anyDown(['KeyS', 'ArrowDown', 'Numpad2']) ? 1 : 0;
    const forward = this.anyDown(['KeyW', 'ArrowUp', 'Numpad8']) ? 1 : 0;

    const moveX = right - left;
    const moveY = back - forward;

    const lookX = this.lookDeltaX;
    const lookY = this.lookDeltaY;
    this.lookDeltaX = 0;
    this.lookDeltaY = 0;

    const castPressed = this.mouseLeftPressed || this.consume('Numpad0');
    const clearPressed = this.consume('KeyQ') || this.consume('Backspace') || this.mouseMiddlePressed;
    this.mouseLeftPressed = false;
    this.mouseMiddlePressed = false;

    const navX = (this.consume('ArrowRight') ? 1 : 0) - (this.consume('ArrowLeft') ? 1 : 0);
    const navY = (this.consume('ArrowDown') ? 1 : 0) - (this.consume('ArrowUp') ? 1 : 0);

    // Esc closes modal when modal is open; otherwise browser handles Esc to unlock Pointer Lock cleanly
    const escPressed = this.consume('Escape');
    const menuPressed = this.consume('KeyG') || this.consume('KeyM') || (this.modalOpen && escPressed);

    return {
      moveX,
      moveY,
      lookX,
      lookY,
      isDirectMouseLook: true,
      queueSlot: [
        this.consume('Digit1'),
        this.consume('Digit2'),
        this.consume('Digit3'),
        this.consume('Digit4'),
      ],
      blockHeld: this.keysDown.has('ShiftLeft') || this.keysDown.has('ShiftRight') || this.mouseRightHeld,
      castPressed,
      clearPressed,
      jumpPressed: this.consume('Space'),
      dodgePressed: (() => {
        const dtDodge = this.doubleTapDodgeQueued;
        this.doubleTapDodgeQueued = false;
        return this.consume('KeyC') || this.consume('ControlLeft') || this.consume('ControlRight') || dtDodge;
      })(),
      lockOnPressed: this.consume('Tab'),
      interactPressed: this.consume('KeyE') || this.consume('KeyF'),
      menuPressed,
      fullscreenPressed: this.consume('F11'),
      navX,
      navY,
      confirmPressed: this.consume('Enter'),
      cancelPressed: this.modalOpen && escPressed,
      tabLeftPressed: this.consume('BracketLeft'),
      tabRightPressed: this.consume('BracketRight'),
    };
  }
}
