export interface KbMousePollResult {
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
  navX: number;
  navY: number;
  confirmPressed: boolean;
  cancelPressed: boolean;
  tabLeftPressed: boolean;
  tabRightPressed: boolean;
}

export class KeyboardMouseAdapter {
  private keysDown = new Set<string>();
  private edgeQueue = new Set<string>();
  private mouseRightHeld = false;
  private mouseLeftPressed = false;
  private mouseMiddlePressed = false;
  private draggingLook = false;
  private lookDeltaX = 0;
  private lookDeltaY = 0;

  constructor(canvas: HTMLCanvasElement, onActivity: () => void) {
    window.addEventListener('keydown', (e) => {
      if ((e.target as HTMLElement)?.tagName === 'TEXTAREA' || (e.target as HTMLElement)?.tagName === 'INPUT') {
        return;
      }
      onActivity();
      if (!this.keysDown.has(e.code)) {
        this.edgeQueue.add(e.code);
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
      this.draggingLook = false;
    });

    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') return;
      onActivity();
      if (e.button === 0) {
        this.draggingLook = true;
        this.mouseLeftPressed = true;
      } else if (e.button === 2) {
        this.mouseRightHeld = true;
        this.draggingLook = true;
      } else if (e.button === 1) {
        e.preventDefault();
        this.mouseMiddlePressed = true;
      }
    });

    window.addEventListener('pointerup', (e) => {
      if (e.pointerType === 'touch') return;
      if (e.button === 0 || e.button === 2) {
        this.draggingLook = false;
      }
      if (e.button === 2) {
        this.mouseRightHeld = false;
      }
    });

    window.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      if (this.draggingLook || document.pointerLockElement === canvas) {
        this.lookDeltaX += e.movementX * 0.08;
        this.lookDeltaY += e.movementY * 0.06;
      }
    });
  }

  private consume(code: string): boolean {
    if (this.edgeQueue.has(code)) {
      this.edgeQueue.delete(code);
      return true;
    }
    return false;
  }

  poll(): KbMousePollResult {
    const moveX = (this.keysDown.has('KeyD') ? 1 : 0) - (this.keysDown.has('KeyA') ? 1 : 0);
    const moveY = (this.keysDown.has('KeyS') ? 1 : 0) - (this.keysDown.has('KeyW') ? 1 : 0);

    const lookX = this.lookDeltaX;
    const lookY = this.lookDeltaY;
    this.lookDeltaX = 0;
    this.lookDeltaY = 0;

    const castPressed = this.consume('Space') || this.mouseLeftPressed;
    const lockOnPressed = this.consume('Tab') || this.mouseMiddlePressed;
    this.mouseLeftPressed = false;
    this.mouseMiddlePressed = false;

    const navX = (this.consume('ArrowRight') ? 1 : 0) - (this.consume('ArrowLeft') ? 1 : 0);
    const navY = (this.consume('ArrowDown') ? 1 : 0) - (this.consume('ArrowUp') ? 1 : 0);

    return {
      moveX,
      moveY,
      lookX,
      lookY,
      queueSlot: [
        this.consume('Digit1'),
        this.consume('Digit2'),
        this.consume('Digit3'),
        this.consume('Digit4'),
      ],
      blockHeld: this.keysDown.has('ShiftLeft') || this.keysDown.has('ShiftRight') || this.mouseRightHeld,
      castPressed,
      clearPressed: this.consume('KeyQ') || this.consume('Backspace'),
      dodgePressed: this.consume('ControlLeft') || this.consume('KeyC'),
      lockOnPressed,
      interactPressed: this.consume('KeyE') || this.consume('KeyF'),
      menuPressed: this.consume('Escape') || this.consume('KeyG'),
      fullscreenPressed: this.consume('F11'),
      navX,
      navY,
      confirmPressed: this.consume('Enter'),
      cancelPressed: false,
      tabLeftPressed: this.consume('BracketLeft'),
      tabRightPressed: this.consume('BracketRight'),
    };
  }
}
