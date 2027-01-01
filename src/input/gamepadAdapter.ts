export interface GamepadDiagnostics {
  connected: boolean;
  id: string;
  mapping: string;
  pressedButtons: number[];
  axes: number[];
}

export interface GamepadPollResult {
  hadActivity: boolean;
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
  navX: number;
  navY: number;
  confirmPressed: boolean;
  cancelPressed: boolean;
  tabLeftPressed: boolean;
  tabRightPressed: boolean;
}

const STICK_DEADZONE = 0.16;
const TRIGGER_THRESHOLD = 0.25;

function applyDeadzone(value: number): number {
  if (Math.abs(value) < STICK_DEADZONE) return 0;
  return (value - Math.sign(value) * STICK_DEADZONE) / (1 - STICK_DEADZONE);
}

/**
 * Standard W3C Xbox Controller Mapping (PC Chrome/Edge/Opera, Mac Safari, Steam Machine Chrome):
 * 0:A, 1:B, 2:X, 3:Y, 4:LB, 5:RB, 6:LT, 7:RT, 8:Select/View, 9:Start/Menu, 10:L3, 11:R3,
 * 12:DPad-Up, 13:DPad-Down, 14:DPad-Left, 15:DPad-Right
 */
export class GamepadAdapter {
  private prevButtons: boolean[] = [];
  private lastDiag: GamepadDiagnostics = {
    connected: false,
    id: 'No Controller Detected',
    mapping: 'none',
    pressedButtons: [],
    axes: [0, 0, 0, 0],
  };

  private getActiveGamepad(): Gamepad | null {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return null;
    const pads = navigator.getGamepads();
    for (const pad of pads) {
      if (pad && pad.connected) return pad;
    }
    return null;
  }

  poll(): GamepadPollResult {
    const empty: GamepadPollResult = {
      hadActivity: false,
      moveX: 0,
      moveY: 0,
      lookX: 0,
      lookY: 0,
      queueSlot: [false, false, false, false],
      blockHeld: false,
      castPressed: false,
      clearPressed: false,
      jumpPressed: false,
      dodgePressed: false,
      lockOnPressed: false,
      interactPressed: false,
      menuPressed: false,
      fullscreenPressed: false,
      navX: 0,
      navY: 0,
      confirmPressed: false,
      cancelPressed: false,
      tabLeftPressed: false,
      tabRightPressed: false,
    };

    const pad = this.getActiveGamepad();
    if (!pad) {
      this.lastDiag.connected = false;
      this.lastDiag.id = 'No Controller Detected';
      return empty;
    }

    const pressed = pad.buttons.map((b, idx) =>
      idx === 6 || idx === 7 ? b.value > TRIGGER_THRESHOLD || b.pressed : b.pressed
    );

    const edge = (idx: number) => Boolean(pressed[idx] && !this.prevButtons[idx]);

    const lx = applyDeadzone(pad.axes[0] ?? 0);
    const ly = applyDeadzone(pad.axes[1] ?? 0);
    const rx = applyDeadzone(pad.axes[2] ?? 0);
    const ry = applyDeadzone(pad.axes[3] ?? 0);

    const pressedIndices: number[] = [];
    pressed.forEach((isDown, i) => {
      if (isDown) pressedIndices.push(i);
    });

    this.lastDiag = {
      connected: true,
      id: pad.id,
      mapping: pad.mapping || 'non-standard',
      pressedButtons: pressedIndices,
      axes: [lx, ly, rx, ry].map((n) => Number(n.toFixed(2))),
    };

    const hadActivity =
      pressedIndices.length > 0 || Math.abs(lx) > 0 || Math.abs(ly) > 0 || Math.abs(rx) > 0 || Math.abs(ry) > 0;

    const navX = edge(15) ? 1 : edge(14) ? -1 : 0;
    const navY = edge(13) ? 1 : edge(12) ? -1 : 0;

    const result: GamepadPollResult = {
      hadActivity,
      moveX: lx,
      moveY: ly,
      lookX: rx * 2.6,
      lookY: ry * 1.9,
      queueSlot: [edge(0), edge(1), edge(2), edge(3)], // A, B, X, Y
      blockHeld: Boolean(pressed[6]), // LT
      castPressed: edge(7), // RT
      clearPressed: edge(4), // LB
      jumpPressed: edge(10) || edge(13), // L3 or D-Pad Down
      dodgePressed: edge(5), // RB
      lockOnPressed: edge(11), // R3
      interactPressed: edge(12), // D-Pad Up to interact with Shrines/Pedestals
      menuPressed: edge(9), // Start / Menu
      fullscreenPressed: edge(8), // Select / View
      navX,
      navY,
      confirmPressed: edge(0),
      cancelPressed: edge(1),
      tabLeftPressed: edge(4),
      tabRightPressed: edge(5),
    };

    this.prevButtons = pressed;
    return result;
  }

  getDiagnostics(): GamepadDiagnostics {
    return this.lastDiag;
  }
}
