import {
  ARCHETYPE_PRESETS,
  ELEMENT_ORDER,
  ELEMENTS,
  type ElementId,
} from '../sim/elements';
import { SPELL_RECIPES } from '../sim/recipes';
import { decodeSaveCode, encodeSaveCode, type SaveData } from '../core/saveSystem';
import type { GamepadDiagnostics } from '../input/gamepadAdapter';
import type { QualityPreset } from '../render/sceneManager';

export type ModalTab = 'grimoire' | 'loadout' | 'settings';

export interface ModalCallbacks {
  onClose: () => void;
  onUpdateLoadout: (loadout: [ElementId, ElementId, ElementId, ElementId]) => void;
  onSetQuality: (quality: QualityPreset) => void;
  onSetVolume: (volume: number) => void;
  onSetSensitivity: (sensitivity: number) => void;
  onToggleFullscreen: () => void;
  onImportSave: (data: SaveData) => void;
}

/**
 * Controller-First Modal (Xbox D-Pad + LB/RB Tabs + A/B Confirm/Back, Keyboard, Mouse, Touch).
 */
export class GrimoireModal {
  private root: HTMLElement;
  private callbacks: ModalCallbacks;
  isOpen = false;
  activeTab: ModalTab = 'grimoire';
  private focusIndex = 0;

  constructor(root: HTMLElement, callbacks: ModalCallbacks) {
    this.root = root;
    this.callbacks = callbacks;
  }

  open(tab: ModalTab = 'grimoire', save: SaveData, diag: GamepadDiagnostics): void {
    this.isOpen = true;
    this.activeTab = tab;
    this.focusIndex = 0;
    this.render(save, diag);
  }

  close(): void {
    this.isOpen = false;
    this.root.innerHTML = '';
    this.callbacks.onClose();
  }

  handleGamepadNav(
    input: {
      navX: number;
      navY: number;
      confirmPressed: boolean;
      cancelPressed: boolean;
      tabLeftPressed: boolean;
      tabRightPressed: boolean;
    },
    save: SaveData,
    diag: GamepadDiagnostics
  ): void {
    if (!this.isOpen) return;

    if (input.cancelPressed) {
      this.close();
      return;
    }

    const tabs: ModalTab[] = ['grimoire', 'loadout', 'settings'];
    if (input.tabLeftPressed || input.tabRightPressed) {
      const idx = tabs.indexOf(this.activeTab);
      const next = (idx + (input.tabRightPressed ? 1 : -1) + tabs.length) % tabs.length;
      this.activeTab = tabs[next];
      this.focusIndex = 0;
      this.render(save, diag);
      return;
    }

    if (this.activeTab === 'loadout') {
      if (input.navX !== 0 || input.navY !== 0) {
        this.focusIndex = (this.focusIndex + input.navX + input.navY * 2 + ELEMENT_ORDER.length) % ELEMENT_ORDER.length;
        this.render(save, diag);
      }
      if (input.confirmPressed) {
        const el = ELEMENT_ORDER[this.focusIndex];
        this.toggleElementInLoadout(el, save);
        this.render(save, diag);
      }
    }
  }

  private toggleElementInLoadout(el: ElementId, save: SaveData): void {
    const current = [...save.loadout];
    const idx = current.indexOf(el);
    if (idx !== -1) return; // Already equipped; keep 4 equipped by rotating slot 0 out
    current.shift();
    current.push(el);
    this.callbacks.onUpdateLoadout(current as [ElementId, ElementId, ElementId, ElementId]);
  }

  render(save: SaveData, diag: GamepadDiagnostics): void {
    if (!this.isOpen) return;

    const discovered = new Set(save.discoveredSpells);
    let bodyHtml = '';

    if (this.activeTab === 'grimoire') {
      bodyHtml = `
        <div style="color:#cbd5e1;font-size:0.9rem">
          Discovered <strong>${discovered.size} / ${SPELL_RECIPES.length}</strong> Spells.
          Order matters! Combine elements in your Tactical Bar to unlock new entries and earn Discovery XP.
        </div>
        <div class="grimoire-grid">
          ${SPELL_RECIPES.map((r) => {
            const isFound = discovered.has(r.id);
            const seqLabel = isFound
              ? r.sequence.map((e) => ELEMENTS[e].name).join(' → ')
              : `${ELEMENTS[r.sequence[0]].name} → ${r.sequence.slice(1).map(() => '?').join(' → ')}`;
            return `
              <div class="spell-card ${isFound ? 'discovered' : ''}">
                <div class="spell-card-title">${isFound ? r.name : '??? (Undiscovered)'}</div>
                <div class="spell-card-seq">${seqLabel} · ${r.spaceCost} Space · ${r.manaCost} MP</div>
                <div class="spell-card-desc">
                  ${isFound ? `<strong>Combat:</strong> ${r.combatRole}<br/><strong>Puzzle:</strong> ${r.puzzleUse}` : `<em>Hint: ${r.hint}</em>`}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    } else if (this.activeTab === 'loadout') {
      bodyHtml = `
        <div style="color:#cbd5e1;font-size:0.9rem">
          Equip <strong>4 of 8 Elements</strong> (Active: ${save.loadout.map((e) => ELEMENTS[e].name).join(', ')}).
          Click or press <strong>A</strong> on any element to slot it in, or pick an Archetype Preset below:
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${ARCHETYPE_PRESETS.map(
            (p, idx) =>
              `<button class="tab-btn" data-preset="${idx}" type="button">${p.name}</button>`
          ).join('')}
        </div>
        <div class="loadout-grid">
          ${ELEMENT_ORDER.map((id, idx) => {
            const def = ELEMENTS[id];
            const slotIdx = save.loadout.indexOf(id);
            const equipped = slotIdx !== -1;
            const focused = idx === this.focusIndex;
            return `
              <button class="loadout-btn ${equipped ? 'equipped' : ''} ${focused ? 'focused' : ''}" data-el="${id}" type="button">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <strong style="color:${def.color}">${def.name}</strong>
                  <span style="font-size:0.75rem;opacity:0.8">${equipped ? `Slot ${slotIdx + 1}` : `${def.spaceCost} Space`}</span>
                </div>
                <div style="font-size:0.75rem;color:#94a3b8;margin-top:4px">${def.description}</div>
              </button>
            `;
          }).join('')}
        </div>
      `;
    } else {
      const saveCode = encodeSaveCode(save);
      bodyHtml = `
        <div class="setting-row">
          <div>
            <strong>4K / Display Quality</strong>
            <div style="font-size:0.8rem;color:#94a3b8">Auto caps DPR at 2x; Native 4K uses full display pixel ratio.</div>
          </div>
          <div style="display:flex;gap:6px">
            <button class="tab-btn ${save.quality === 'auto' ? 'active' : ''}" data-quality="auto" type="button">Auto</button>
            <button class="tab-btn ${save.quality === 'native4k' ? 'active' : ''}" data-quality="native4k" type="button">Native 4K</button>
            <button class="tab-btn ${save.quality === 'performance' ? 'active' : ''}" data-quality="performance" type="button">Performance</button>
          </div>
        </div>

        <div class="setting-row">
          <div>
            <strong>Audio Volume (Procedural Synth)</strong>
            <div style="font-size:0.8rem;color:#94a3b8">${Math.round(save.volume * 100)}%</div>
          </div>
          <input id="setting-volume" type="range" min="0" max="1" step="0.05" value="${save.volume}" />
        </div>

        <div class="setting-row">
          <div>
            <strong>Aim Sensitivity (Mouse &amp; Xbox Right Stick)</strong>
            <div style="font-size:0.8rem;color:#94a3b8">${save.sensitivity.toFixed(1)}x</div>
          </div>
          <input id="setting-sensitivity" type="range" min="0.3" max="2.5" step="0.1" value="${save.sensitivity}" />
        </div>

        <div class="setting-row">
          <div><strong>Fullscreen Mode</strong></div>
          <button class="tab-btn" id="setting-fullscreen" type="button">⛶ Toggle Fullscreen</button>
        </div>

        <div class="setting-row" style="flex-direction:column;align-items:flex-start">
          <strong>Xbox Controller / Steam Machine Diagnostics</strong>
          <div style="font-size:0.82rem;color:#cbd5e1">
            Status: <strong>${diag.connected ? 'Connected' : 'Not Detected (press any button)'}</strong><br/>
            Device: ${diag.id} (Mapping: ${diag.mapping})<br/>
            Axes: [${diag.axes.join(', ')}] · Pressed: [${diag.pressedButtons.join(', ')}]
          </div>
        </div>

        <div class="setting-row" style="flex-direction:column;align-items:stretch">
          <strong>Portable Save Code ($0 Cross-Device Sync)</strong>
          <div style="font-size:0.78rem;color:#94a3b8">Copy this code to move your Grimoire & Level between PC, Steam Machine, Mac, and Phone.</div>
          <textarea class="save-code-input" id="save-code-box">${saveCode}</textarea>
          <div style="display:flex;gap:8px">
            <button class="tab-btn" id="btn-copy-save" type="button">Copy Save Code</button>
            <button class="tab-btn" id="btn-import-save" type="button">Import Save Code</button>
          </div>
        </div>
      `;
    }

    this.root.innerHTML = `
      <div class="modal-backdrop" id="modal-backdrop">
        <div class="modal-panel">
          <div class="modal-header">
            <div class="modal-tabs">
              <button class="tab-btn ${this.activeTab === 'grimoire' ? 'active' : ''}" data-tab="grimoire" type="button">📖 Grimoire</button>
              <button class="tab-btn ${this.activeTab === 'loadout' ? 'active' : ''}" data-tab="loadout" type="button">✦ Loadout (4/8)</button>
              <button class="tab-btn ${this.activeTab === 'settings' ? 'active' : ''}" data-tab="settings" type="button">⚙ Settings & Save</button>
            </div>
            <button class="icon-btn" id="btn-close-modal" type="button">✕ Close</button>
          </div>
          <div class="modal-body">${bodyHtml}</div>
        </div>
      </div>
    `;

    this.root.querySelector('#btn-close-modal')?.addEventListener('click', () => this.close());
    this.root.querySelector('#modal-backdrop')?.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).id === 'modal-backdrop') this.close();
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((btn) => {
      btn.onclick = () => {
        this.activeTab = btn.dataset.tab as ModalTab;
        this.focusIndex = 0;
        this.render(save, diag);
      };
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-el]').forEach((btn) => {
      btn.onclick = () => {
        this.toggleElementInLoadout(btn.dataset.el as ElementId, save);
        this.render(save, diag);
      };
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach((btn) => {
      btn.onclick = () => {
        const preset = ARCHETYPE_PRESETS[Number(btn.dataset.preset)];
        if (preset) {
          this.callbacks.onUpdateLoadout([...preset.elements] as [ElementId, ElementId, ElementId, ElementId]);
          this.render(save, diag);
        }
      };
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-quality]').forEach((btn) => {
      btn.onclick = () => {
        this.callbacks.onSetQuality(btn.dataset.quality as QualityPreset);
        this.render(save, diag);
      };
    });

    const volSlider = this.root.querySelector('#setting-volume') as HTMLInputElement | null;
    if (volSlider) {
      volSlider.oninput = () => this.callbacks.onSetVolume(Number(volSlider.value));
    }

    const sensSlider = this.root.querySelector('#setting-sensitivity') as HTMLInputElement | null;
    if (sensSlider) {
      sensSlider.oninput = () => this.callbacks.onSetSensitivity(Number(sensSlider.value));
    }

    this.root.querySelector('#setting-fullscreen')?.addEventListener('click', () => {
      this.callbacks.onToggleFullscreen();
    });

    this.root.querySelector('#btn-copy-save')?.addEventListener('click', async () => {
      const box = this.root.querySelector('#save-code-box') as HTMLTextAreaElement;
      if (box && navigator.clipboard) {
        await navigator.clipboard.writeText(box.value);
      }
    });

    this.root.querySelector('#btn-import-save')?.addEventListener('click', () => {
      const box = this.root.querySelector('#save-code-box') as HTMLTextAreaElement;
      if (!box) return;
      const decoded = decodeSaveCode(box.value);
      if (decoded) {
        this.callbacks.onImportSave(decoded);
        this.render(decoded, diag);
      }
    });
  }
}
