import { GamepadAdapter, type GamepadDiagnostics } from './gamepadAdapter';
import { KeyboardMouseAdapter } from './keyboardMouse';
import { TouchAdapter } from './touchAdapter';

export type InputDeviceKind = 'keyboard' | 'gamepad' | 'touch';

export interface InputFrame {
  moveX: number;
  moveY: number;
  /** Direct pixel delta from Pointer Lock mouse or touch drag (frame-rate independent) */
  mouseLookX: number;
  mouseLookY: number;
  /** Continuous stick rate from Xbox Right Stick (scaled by dt) */
  stickLookX: number;
  stickLookY: number;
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

export class InputManager {
  readonly gamepad = new GamepadAdapter();
  readonly kbMouse: KeyboardMouseAdapter;
  readonly touch: TouchAdapter;
  activeDevice: InputDeviceKind = 'keyboard';
  private onFirstGesture?: () => void;
  private gestureFired = false;

  constructor(canvas: HTMLCanvasElement, touchRoot: HTMLElement, onFirstGesture?: () => void) {
    this.onFirstGesture = onFirstGesture;
    this.kbMouse = new KeyboardMouseAdapter(canvas, () => this.markDevice('keyboard'));
    this.touch = new TouchAdapter(canvas, touchRoot, () => this.markDevice('touch'));

    if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
      this.touch.setVisible(true);
    }

    // Strict iOS Safari double-tap / pinch-zoom prevention on the game canvas
    const preventGesture = (e: Event) => e.preventDefault();
    canvas.addEventListener('gesturestart', preventGesture, { passive: false });
    canvas.addEventListener('gesturechange', preventGesture, { passive: false });
    canvas.addEventListener('dblclick', preventGesture, { passive: false });
  }

  private markDevice(device: InputDeviceKind): void {
    this.activeDevice = device;
    if (device === 'touch') {
      this.touch.setVisible(true);
    } else if (device === 'gamepad') {
      this.touch.setVisible(false);
    }
    if (!this.gestureFired && this.onFirstGesture) {
      this.gestureFired = true;
      this.onFirstGesture();
    }
  }

  setModalOpen(open: boolean): void {
    this.kbMouse.setModalOpen(open);
  }

  isPointerLocked(): boolean {
    return this.kbMouse.isPointerLocked();
  }

  poll(): InputFrame {
    const gp = this.gamepad.poll();
    if (gp.hadActivity) {
      this.markDevice('gamepad');
    }
    const km = this.kbMouse.poll();
    const tc = this.touch.poll();

    const clamp = (v: number) => Math.max(-1, Math.min(1, v));

    return {
      moveX: clamp(km.moveX + gp.moveX + tc.moveX),
      moveY: clamp(km.moveY + gp.moveY + tc.moveY),
      mouseLookX: km.lookX + tc.lookX,
      mouseLookY: km.lookY + tc.lookY,
      stickLookX: gp.lookX,
      stickLookY: gp.lookY,
      queueSlot: [
        km.queueSlot[0] || gp.queueSlot[0] || tc.queueSlot[0],
        km.queueSlot[1] || gp.queueSlot[1] || tc.queueSlot[1],
        km.queueSlot[2] || gp.queueSlot[2] || tc.queueSlot[2],
        km.queueSlot[3] || gp.queueSlot[3] || tc.queueSlot[3],
      ],
      blockHeld: km.blockHeld || gp.blockHeld || tc.blockHeld,
      castPressed: km.castPressed || gp.castPressed || tc.castPressed,
      clearPressed: km.clearPressed || gp.clearPressed || tc.clearPressed,
      jumpPressed: km.jumpPressed || gp.jumpPressed || tc.jumpPressed,
      dodgePressed: km.dodgePressed || gp.dodgePressed || tc.dodgePressed,
      lockOnPressed: km.lockOnPressed || gp.lockOnPressed || tc.lockOnPressed,
      interactPressed: km.interactPressed || gp.interactPressed || tc.interactPressed,
      menuPressed: km.menuPressed || gp.menuPressed || tc.menuPressed,
      fullscreenPressed: km.fullscreenPressed || gp.fullscreenPressed || tc.fullscreenPressed,
      navX: gp.navX || km.navX,
      navY: gp.navY || km.navY,
      confirmPressed: gp.confirmPressed || km.confirmPressed,
      cancelPressed: gp.cancelPressed || km.cancelPressed,
      tabLeftPressed: gp.tabLeftPressed || km.tabLeftPressed,
      tabRightPressed: gp.tabRightPressed || km.tabRightPressed,
    };
  }

  getGamepadDiagnostics(): GamepadDiagnostics {
    return this.gamepad.getDiagnostics();
  }
}
