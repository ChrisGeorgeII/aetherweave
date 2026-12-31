import { ELEMENTS, type ElementId } from '../sim/elements';
import type { CombatEntity } from '../sim/combat';
import { previewSequence } from '../sim/patternScanner';
import type { InputDeviceKind } from '../input/inputManager';
import { isFullscreenSupported } from '../render/sceneManager';

export interface HudCallbacks {
  onOpenMenu: () => void;
  onToggleFullscreen: () => void;
  onInteractClick: () => void;
  onElementChipClick: (slotIndex: number) => void;
}

export class Hud {
  private root: HTMLElement;
  readonly touchContainer: HTMLElement;
  private zoneTitleEl: HTMLElement;
  private zoneSubEl: HTMLElement;
  private toastStackEl: HTMLElement;
  private interactEl: HTMLButtonElement;
  private targetWrapEl: HTMLElement;
  private targetNameEl: HTMLElement;
  private targetHpTextEl: HTMLElement;
  private targetHpFillEl: HTMLElement;
  private previewEl: HTMLElement;
  private barEl: HTMLElement;
  private hpFillEl: HTMLElement;
  private hpLabelEl: HTMLElement;
  private manaFillEl: HTMLElement;
  private manaLabelEl: HTMLElement;
  private stripEl: HTMLElement;
  private hintEl: HTMLElement;
  private crosshairEl: HTMLElement;
  private aimPromptEl: HTMLElement;
  private callbacks: HudCallbacks;

  constructor(root: HTMLElement, callbacks: HudCallbacks) {
    this.root = root;
    this.callbacks = callbacks;

    const fsBtnHtml = isFullscreenSupported()
      ? `<button class="icon-btn" id="btn-fullscreen" type="button">⛶ Fullscreen</button>`
      : '';

    this.root.innerHTML = `
      <div class="hud-top-row">
        <div class="zone-badge">
          <div class="zone-title" id="hud-zone-title">Center — The Nexus Courtyard</div>
          <div class="zone-sub" id="hud-zone-sub">Lv. 1 · Bar Space: 4 · Grimoire: 0/25</div>
        </div>
        <div class="top-actions">
          <button class="icon-btn" id="btn-menu" type="button">📖 Grimoire / Menu</button>
          ${fsBtnHtml}
        </div>
      </div>

      <div class="crosshair" id="hud-crosshair" aria-hidden="true"></div>
      <div class="aim-prompt" id="hud-aim-prompt">Click screen to aim (FPS Mode) · Esc to unlock cursor</div>

      <div class="toast-stack" id="hud-toasts"></div>

      <div class="target-bar-wrap" id="hud-target">
        <div class="target-name">
          <span id="hud-target-name">Target</span>
          <span id="hud-target-hp-text">100/100</span>
        </div>
        <div class="vital-box">
          <div class="vital-fill hp" id="hud-target-hp-fill" style="width:100%"></div>
        </div>
      </div>

      <button class="interact-prompt" id="hud-interact" type="button"></button>

      <div class="hud-bottom">
        <div class="spell-preview" id="hud-spell-preview"></div>
        <div class="tactical-bar" id="hud-tactical-bar"></div>
        <div class="vitals-row">
          <div class="vital-box">
            <div class="vital-fill hp" id="hud-hp-fill" style="width:100%"></div>
            <div class="vital-label" id="hud-hp-label">HP 100 / 100</div>
          </div>
          <div class="vital-box">
            <div class="vital-fill mana" id="hud-mana-fill" style="width:100%"></div>
            <div class="vital-label" id="hud-mana-label">MP 100 / 100</div>
          </div>
        </div>
        <div class="element-strip" id="hud-element-strip"></div>
        <div class="controls-hint" id="hud-controls-hint"></div>
      </div>
      <div id="touch-root"></div>
    `;

    this.zoneTitleEl = this.root.querySelector('#hud-zone-title')!;
    this.zoneSubEl = this.root.querySelector('#hud-zone-sub')!;
    this.toastStackEl = this.root.querySelector('#hud-toasts')!;
    this.interactEl = this.root.querySelector('#hud-interact')!;
    this.targetWrapEl = this.root.querySelector('#hud-target')!;
    this.targetNameEl = this.root.querySelector('#hud-target-name')!;
    this.targetHpTextEl = this.root.querySelector('#hud-target-hp-text')!;
    this.targetHpFillEl = this.root.querySelector('#hud-target-hp-fill')!;
    this.previewEl = this.root.querySelector('#hud-spell-preview')!;
    this.barEl = this.root.querySelector('#hud-tactical-bar')!;
    this.hpFillEl = this.root.querySelector('#hud-hp-fill')!;
    this.hpLabelEl = this.root.querySelector('#hud-hp-label')!;
    this.manaFillEl = this.root.querySelector('#hud-mana-fill')!;
    this.manaLabelEl = this.root.querySelector('#hud-mana-label')!;
    this.stripEl = this.root.querySelector('#hud-element-strip')!;
    this.hintEl = this.root.querySelector('#hud-controls-hint')!;
    this.crosshairEl = this.root.querySelector('#hud-crosshair')!;
    this.aimPromptEl = this.root.querySelector('#hud-aim-prompt')!;
    this.touchContainer = this.root.querySelector('#touch-root')!;

    this.root.querySelector('#btn-menu')?.addEventListener('click', () => this.callbacks.onOpenMenu());
    this.root.querySelector('#btn-fullscreen')?.addEventListener('click', () => this.callbacks.onToggleFullscreen());
    this.interactEl.addEventListener('click', () => this.callbacks.onInteractClick());
  }

  showToast(message: string, variant: 'default' | 'parry' = 'default'): void {
    const el = document.createElement('div');
    el.className = `toast ${variant === 'parry' ? 'parry' : ''}`;
    el.textContent = message;
    this.toastStackEl.appendChild(el);
    window.setTimeout(() => {
      el.remove();
    }, 3200);
  }

  update(params: {
    player: CombatEntity;
    zoneLabel: string;
    discoveredCount: number;
    solvedPuzzlesCount: number;
    totalPuzzles: number;
    lockTarget: CombatEntity | null;
    interactLabel: string | null;
    device: InputDeviceKind;
    isPointerLocked: boolean;
  }): void {
    const {
      player,
      zoneLabel,
      discoveredCount,
      solvedPuzzlesCount,
      totalPuzzles,
      lockTarget,
      interactLabel,
      device,
      isPointerLocked,
    } = params;

    this.zoneTitleEl.textContent = zoneLabel;
    this.zoneSubEl.textContent = `Lv. ${player.level} · Bar Space: ${player.maxBarSpace} · Grimoire: ${discoveredCount}/25 · Trials: ${solvedPuzzlesCount}/${totalPuzzles}`;

    // Vitals
    const hpPct = Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100));
    const mpPct = Math.max(0, Math.min(100, (player.mana / player.maxMana) * 100));
    this.hpFillEl.style.width = `${hpPct}%`;
    this.hpLabelEl.textContent = `HP ${Math.ceil(player.hp)} / ${player.maxHp}`;
    this.manaFillEl.style.width = `${mpPct}%`;
    this.manaLabelEl.textContent =
      player.guardBreakTimer > 0
        ? 'GUARD BROKEN!'
        : `MP ${Math.floor(player.mana)} / ${player.maxMana}${player.isBlocking ? ' [BLOCKING]' : ''}`;

    // Target Bar
    if (lockTarget && lockTarget.hp > 0) {
      this.targetWrapEl.classList.add('visible');
      this.targetNameEl.textContent = lockTarget.name;
      this.targetHpTextEl.textContent = `${Math.ceil(lockTarget.hp)}/${lockTarget.maxHp}`;
      this.targetHpFillEl.style.width = `${Math.max(0, (lockTarget.hp / lockTarget.maxHp) * 100)}%`;
    } else {
      this.targetWrapEl.classList.remove('visible');
    }

    // Interact Prompt
    if (interactLabel) {
      this.interactEl.classList.add('visible');
      const key = device === 'gamepad' ? '[D-Pad ↑]' : device === 'touch' ? '[Tap]' : '[E]';
      this.interactEl.textContent = `${key} ${interactLabel}`;
    } else {
      this.interactEl.classList.remove('visible');
    }

    // Tactical Spell Bar
    const { matchedIndices, previewText } = previewSequence(player.queuedElements);
    this.previewEl.textContent = previewText;

    // Crosshair & Click-to-Aim prompt
    this.crosshairEl.classList.toggle('active', matchedIndices.size > 0 || Boolean(lockTarget));
    this.aimPromptEl.classList.toggle('visible', device === 'keyboard' && !isPointerLocked);

    let usedSpaces = 0;
    const slotsHtml: string[] = [];
    player.queuedElements.forEach((el, idx) => {
      const def = ELEMENTS[el];
      usedSpaces += def.spaceCost;
      const cls = `bar-slot filled ${def.spaceCost === 2 ? 'wide' : ''} ${matchedIndices.has(idx) ? 'matched' : ''}`;
      slotsHtml.push(
        `<div class="${cls}" style="background:${def.color};color:#0f172a">${def.shortLabel}</div>`
      );
    });

    for (let s = usedSpaces; s < player.maxBarSpace; s++) {
      slotsHtml.push(`<div class="bar-slot"></div>`);
    }
    this.barEl.innerHTML = slotsHtml.join('');

    // Equipped Element Strip (hidden on touch since touch has dedicated buttons)
    if (device === 'touch') {
      this.stripEl.style.display = 'none';
      this.hintEl.textContent = 'D-Pad: Move · Drag Screen: Aim · Hold BLK to Defend / Perfect Block';
    } else {
      this.stripEl.style.display = 'flex';
      const labels = device === 'gamepad' ? ['A', 'B', 'X', 'Y'] : ['1', '2', '3', '4'];
      this.stripEl.innerHTML = player.loadout
        .map((el, idx) => {
          const def = ELEMENTS[el];
          return `<button class="el-chip" data-chip="${idx}" type="button" style="border-color:${def.color}">
            <span class="el-key">${labels[idx]}</span>
            <span style="color:${def.color}">${def.name}</span>
            <span style="opacity:0.65;font-size:0.8em">${def.spaceCost}sp</span>
          </button>`;
        })
        .join('');

      this.stripEl.querySelectorAll<HTMLButtonElement>('[data-chip]').forEach((btn) => {
        btn.onclick = () => this.callbacks.onElementChipClick(Number(btn.dataset.chip));
      });

      this.hintEl.textContent =
        device === 'gamepad'
          ? 'L-Stick: Move · R-Stick: Aim · A/B/X/Y: Spells · LT: Block/Parry · RT: Cast · LB: Clear · RB: Dodge · R3: Lock-On · Start: Grimoire'
          : 'WASD / Arrows / Numpad 8426: Move · Mouse: Aim · 1-4: Spells · LMB: Cast · RMB/Shift: Block · Space: Dodge · Q: Clear · Tab: Lock-On · G: Grimoire';
    }
  }
}
