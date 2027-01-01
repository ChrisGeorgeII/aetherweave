import * as THREE from 'three';
import { ELEMENTS, type ElementId } from '../sim/elements';
import type { CombatEntity } from '../sim/combat';
import { previewSequence } from '../sim/patternScanner';
import type { SpellDelivery } from '../sim/recipes';
import type { InputDeviceKind } from '../input/inputManager';
import { isFullscreenSupported } from '../render/sceneManager';

const DELIVERY_LABELS: Record<SpellDelivery, string> = {
  projectile: 'Projectile',
  wall: 'Wall',
  cone: 'Cone',
  dash: 'Dash',
  aoe: 'AoE',
  pillar: 'Pillar',
  beam: 'Beam',
  self_ward: 'Ward',
};

interface FloatingTextItem {
  el: HTMLElement;
  x: number;
  y: number;
  z: number;
  vy: number;
  ttl: number;
  maxTtl: number;
  offsetX: number;
}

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
  private hitmarkerEl: HTMLElement;
  private aimPromptEl: HTMLElement;
  private worldLayerEl: HTMLElement;
  private floatingTexts: FloatingTextItem[] = [];
  private enemyBars = new Map<string, HTMLElement>();
  private hitmarkerTimer = 0;
  private tempVec = new THREE.Vector3();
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

      <div class="world-overlay-layer" id="hud-world-layer" aria-hidden="true"></div>

      <div class="crosshair" id="hud-crosshair" aria-hidden="true">
        <div class="hitmarker" id="hud-hitmarker"></div>
      </div>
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
    this.hitmarkerEl = this.root.querySelector('#hud-hitmarker')!;
    this.aimPromptEl = this.root.querySelector('#hud-aim-prompt')!;
    this.worldLayerEl = this.root.querySelector('#hud-world-layer')!;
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

  triggerHitmarker(isBlocked = false): void {
    this.hitmarkerTimer = 0.16;
    this.hitmarkerEl.classList.add('active');
    this.hitmarkerEl.classList.toggle('blocked', isBlocked);
  }

  spawnFloatingText(
    x: number,
    y: number,
    z: number,
    text: string,
    color: string,
    variant: 'damage' | 'heal' | 'status' = 'damage'
  ): void {
    const el = document.createElement('div');
    el.className = `float-text float-${variant}`;
    el.textContent = text;
    el.style.color = color;
    this.worldLayerEl.appendChild(el);

    const maxTtl = variant === 'status' ? 1.15 : 0.95;
    this.floatingTexts.push({
      el,
      x,
      y,
      z,
      vy: variant === 'status' ? 1.5 : 2.1,
      ttl: maxTtl,
      maxTtl,
      offsetX: (Math.random() - 0.5) * 34,
    });
  }

  updateWorldOverlays(
    camera: THREE.PerspectiveCamera,
    enemies: CombatEntity[],
    dt: number
  ): void {
    const width = window.innerWidth;
    const height = window.innerHeight;

    // Crosshair hitmarker decay
    if (this.hitmarkerTimer > 0) {
      this.hitmarkerTimer = Math.max(0, this.hitmarkerTimer - dt);
      if (this.hitmarkerTimer <= 0) {
        this.hitmarkerEl.classList.remove('active', 'blocked');
      }
    }

    // Floating Damage / Heal / Status Popups
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const item = this.floatingTexts[i];
      item.ttl -= dt;
      if (item.ttl <= 0) {
        item.el.remove();
        this.floatingTexts.splice(i, 1);
        continue;
      }
      item.y += item.vy * dt;
      item.vy *= Math.max(0, 1 - 2.2 * dt);

      this.tempVec.set(item.x, item.y, item.z).project(camera);
      if (this.tempVec.z > 1) {
        item.el.style.display = 'none';
        continue;
      }
      const sx = (this.tempVec.x * 0.5 + 0.5) * width + item.offsetX;
      const sy = (-this.tempVec.y * 0.5 + 0.5) * height;
      const alpha = Math.min(1, item.ttl / (item.maxTtl * 0.35));
      item.el.style.display = 'block';
      item.el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%)`;
      item.el.style.opacity = alpha.toFixed(2);
    }

    // Overhead Enemy HP Bars
    const activeIds = new Set<string>();
    for (const enemy of enemies) {
      if (enemy.hp <= 0) continue;
      activeIds.add(enemy.id);

      let bar = this.enemyBars.get(enemy.id);
      if (!bar) {
        bar = document.createElement('div');
        bar.className = 'enemy-overhead';
        bar.innerHTML = `
          <div class="enemy-overhead-header">
            <span class="enemy-overhead-name"></span>
            <span class="enemy-overhead-hp"></span>
          </div>
          <div class="enemy-overhead-track">
            <div class="enemy-overhead-fill"></div>
          </div>
          <div class="enemy-overhead-statuses"></div>
        `;
        this.worldLayerEl.appendChild(bar);
        this.enemyBars.set(enemy.id, bar);
      }

      const dist = camera.position.distanceTo(this.tempVec.set(enemy.x, enemy.y + 1.5, enemy.z));
      this.tempVec.set(enemy.x, enemy.y + (enemy.isBoss ? 3.2 : 2.65), enemy.z).project(camera);

      if (this.tempVec.z > 1 || dist > 34) {
        bar.style.display = 'none';
        continue;
      }

      const sx = (this.tempVec.x * 0.5 + 0.5) * width;
      const sy = (-this.tempVec.y * 0.5 + 0.5) * height;
      const hpPct = Math.max(0, Math.min(100, (enemy.hp / enemy.maxHp) * 100));

      bar.style.display = 'block';
      bar.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;

      const nameEl = bar.querySelector('.enemy-overhead-name') as HTMLElement;
      const hpTextEl = bar.querySelector('.enemy-overhead-hp') as HTMLElement;
      const fillEl = bar.querySelector('.enemy-overhead-fill') as HTMLElement;
      const statusEl = bar.querySelector('.enemy-overhead-statuses') as HTMLElement;

      nameEl.textContent = enemy.name;
      hpTextEl.textContent = `${Math.ceil(enemy.hp)}/${enemy.maxHp}`;
      fillEl.style.width = `${hpPct}%`;

      const statuses: string[] = [];
      if (enemy.rootTimer > 0) statuses.push('<span class="status-pill root">ROOTED</span>');
      if (enemy.slowTimer > 0) statuses.push('<span class="status-pill slow">SLOWED</span>');
      if (enemy.guardBreakTimer > 0) statuses.push('<span class="status-pill guard">GUARD BROKEN</span>');
      statusEl.innerHTML = statuses.join('');
    }

    for (const [id, bar] of this.enemyBars.entries()) {
      if (!activeIds.has(id)) {
        bar.remove();
        this.enemyBars.delete(id);
      }
    }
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

    // Tactical Spell Bar + Rich Spell Effect Preview
    const { steps, matchedIndices } = previewSequence(player.queuedElements);
    if (steps.length === 0) {
      this.previewEl.innerHTML = '';
    } else {
      const chipsHtml = steps
        .map((step) => {
          if (step.kind === 'recipe') {
            const r = step.recipe;
            const delivery = DELIVERY_LABELS[r.delivery];
            const statParts: string[] = [];
            if (r.damage > 0) statParts.push(`${r.damage} DMG`);
            if (r.heal) statParts.push(`+${r.heal} HP`);
            const statText = statParts.length > 0 ? `<span class="preview-stat">${statParts.join(' · ')}</span>` : '';
            const prefix = step.isChainOverlap ? '⚡' : '';
            return `<span class="preview-chip recipe">
              <span class="preview-badge">${delivery}</span>
              <span class="preview-name">${prefix}${r.name}</span>
              ${statText}
            </span>`;
          } else {
            const def = ELEMENTS[step.element];
            return `<span class="preview-chip pulse">
              <span class="preview-badge">Pulse</span>
              <span class="preview-name" style="color:${def.color}">${def.name} Pulse</span>
              <span class="preview-stat">${step.damage} DMG</span>
            </span>`;
          }
        })
        .join('<span class="preview-arrow">→</span>');

      const lastStep = steps[steps.length - 1];
      const detailLine =
        lastStep.kind === 'recipe'
          ? lastStep.recipe.combatRole
          : 'Fast basic elemental bolt — queue another element to weave a combo Art!';

      this.previewEl.innerHTML = `
        <div class="preview-chips">${chipsHtml}</div>
        <div class="preview-desc">${detailLine}</div>
      `;
    }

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
          ? 'L-Stick: Move · L3/D-Down: Jump · RB: Dodge · R-Stick: Aim · A/B/X/Y: Spells · LT: Block · RT: Cast · LB: Clear · R3: Lock-On · Start: Grimoire'
          : 'WASD: Move · Space: Jump · Ctrl/C/2×Move: Dodge · Mouse: Aim · 1-4: Spells · LMB: Cast · RMB/Shift: Block · Q: Clear · Tab: Lock-On · G: Grimoire';
    }
  }
}
